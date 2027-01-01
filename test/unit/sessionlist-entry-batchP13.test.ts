// Issue #208（批 P13 / TASK-105）：会话列表入口迁移 + 弹层与输入列同宽——验收断言族。
// 规格权威 = Issue #208 正文七条验收；调研载体 = TASK-099（Pendant session-list-popover
// 实测规格 + Demo 坑册 ①~④）。断言口径（坑册④环境面）：jsdom 无布局引擎/color-mix
// 不解析——几何断言落在规则源码（styles.css 生成物）/类名/内联样式面。
//   ① 入口迁移：#session-trigger（名称+▾+徽标）触发器（role=button/tabindex/aria 三件套
//     + Enter/空格键盘等价 + keydown stopPropagation 防双处理[坑册②]）；#btn-sessions ☰
//     退役锄（DOM + 可执行源全仓零残留）；
//   ② 弹层几何：顶 = #header rect.bottom + 4px（坑册① y 位置入清单——内联 top 断言）；
//     宽/x 与 #input-area 同 ICB containing block 同一公式逐项重合（position:fixed +
//     left:50% + 同一 width calc——窄/宽双口径由同构造保证）；面板规格逐值（radius 12 /
//     max-height min(360px,100vh-64px) / 影 0 18px 48px 26% / overscroll contain / 高 z 档）；
//   ③ 行结构：标题 + 工作区次行 + 步骤预览行（缩进 15px）+ trail（条数+✎）悬停显现；
//     激活行选中底 + 运行态 9px spinner（steps(36)）；
//   ④ 键盘协议（#97 保留）：开即高亮首行 / ↑↓ 环绕 / Enter 选中 / Esc 收起还焦触发器；
//   ⑤ 嫁接面：#86 徽标迁名称触发器行（运行脉动/未读实心 + aria 计数）；行内 ✎ → 选中 +
//     rename_session 宿主既有通道；
//   ⑥ 搜索行过滤（CommandMenuState 查询面）；
//   ⑦ 数据面唯一增量：sessions_list 载荷 stepPreview 字段（最后一条用户消息截断文本，
//     字段级增量——union 成员计数不变，protocol-members 门禁保持绿）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import { PiBridge } from "../../src/bridge/piBridge";
import type { HostToWebview, SessionSidebarItem } from "../../src/panel/messages";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";
import { FakeRpcClient } from "../helpers/fake-rpc-client";
import { encodeSessionDirName } from "../../src/session/sessionStore";

// jsdom 环境内 URL 构造器按 document base 解析（session-header-dropdown 同口径）。
function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");
/** 去注释可执行源（退役零命中锚——注释性退役注记不计，#D-10 同口径）。 */
const execSource = (rel: string): string =>
  read(rel).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/<!--[\s\S]*?-->/g, "");

// ---------- 固定时基与 fixture ----------

const NOW = Date.UTC(2026, 11, 20, 12, 0, 0); // 2026-12-20T12:00:00.000Z
const MIN = 60_000;

const LONG_TEXT = "长消息".repeat(80); // 320 字符（> 80 截断档）

interface FixtureMessage {
  role: "user" | "assistant";
  content: string;
}

let workDir: string;
let sessionsRoot: string;
const sessionsDir = (): string => path.join(sessionsRoot, encodeSessionDirName(workDir));

/** fixture 写盘（消息序列可定制——步骤预览 = 最后一条 user 消息截断）。 */
function writeSession(
  fileName: string,
  id: string,
  name: string,
  mtimeMs: number,
  messages: FixtureMessage[] = [{ role: "user", content: `首条 ${name}` }],
): string {
  fs.mkdirSync(sessionsDir(), { recursive: true });
  const filePath = path.join(sessionsDir(), fileName);
  const lines = [
    { type: "session", version: 3, id, timestamp: new Date(mtimeMs).toISOString(), cwd: workDir },
    ...messages.map((m, i) => ({
      type: "message",
      id: `${id}-e${i + 1}`,
      parentId: null,
      timestamp: "t",
      message: { role: m.role, content: m.content, timestamp: 1 },
    })),
    { type: "session_info", id: `${id}-info`, parentId: null, timestamp: "t", name },
  ];
  fs.writeFileSync(filePath, lines.map((l) => JSON.stringify(l)).join("\n") + "\n");
  fs.utimesSync(filePath, new Date(mtimeMs), new Date(mtimeMs));
  return filePath;
}

// ---------- 挂载（真实 getHtml + 真实 PiBridge + FakeRpcClient + 直载 webview/main） ----------

const posted: HostToWebview[] = [];
const sent: unknown[] = [];
let hostHandler: ((raw: unknown) => void) | null = null;
let panel: ChatPanel | null = null;
let bridge: PiBridge | null = null;
let fake: FakeRpcClient | null = null;
const sessionPathOf = (id: string): string => path.join(sessionsDir(), `${id}.jsonl`);

beforeAll(async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(NOW));
  workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-p13-cwd-"));
  sessionsRoot = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-p13-root-"));
  // A：两条 user 消息（步骤预览 = 末条）；B：单条（分钟桶）；L：超长（截断档）；E：零 user 消息（降级档）
  writeSession("sess-a.jsonl", "sess-a", "会话 A", NOW - 6 * MIN, [
    { role: "user", content: "A 首条用户消息" },
    { role: "assistant", content: "A 助手回复" },
    { role: "user", content: "A 末条用户消息" },
  ]);
  writeSession("sess-b.jsonl", "sess-b", "会话 B", NOW - 2 * MIN);
  writeSession("sess-l.jsonl", "sess-l", "会话 L", NOW - 30 * MIN, [
    { role: "user", content: LONG_TEXT },
  ]);
  writeSession("sess-e.jsonl", "sess-e", "会话 E", NOW - 40 * MIN, [
    { role: "assistant", content: "仅助手" },
  ]);

  fake = new FakeRpcClient();
  bridge = new PiBridge({
    cwd: workDir,
    runtime: { source: "explicit", command: process.execPath, baseArgs: [], detail: "fake client" },
    createClient: () => fake as never,
    logger: new MemoryLogger(),
    tailLines: 200,
    sendMode: "steer",
  });
  await bridge.start();
  panel = new ChatPanel(
    { extensionUri: { fsPath: workDir, path: workDir } } as never,
    bridge,
    new MemoryLogger(),
    (): SdysyhjConfig => ({ ...DEFAULT_CONFIG }),
    workDir,
    false,
    sessionsRoot,
    () => null
  );

  const fakeWebview = {
    cspSource: "https://test.vscode-cdn.net",
    asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
    options: {},
    html: "",
    postMessage: (message: unknown) => {
      posted.push(structuredClone(message) as HostToWebview);
      window.dispatchEvent(new MessageEvent("message", { data: structuredClone(message) }));
      return Promise.resolve(true);
    },
    onDidReceiveMessage: (cb: (raw: unknown) => void) => {
      hostHandler = cb;
      return { dispose(): void {} };
    },
  };
  panel.resolveWebviewView({ webview: fakeWebview } as never);

  const bodyHtml = fakeWebview.html
    .slice(fakeWebview.html.indexOf("<body"), fakeWebview.html.indexOf("</body>"))
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/^<body[^>]*>/, "");
  document.body.innerHTML = bodyHtml;
  (window as unknown as Record<string, unknown>).requestAnimationFrame = (cb: (t: number) => void) =>
    setTimeout(() => cb(Date.now()), 0);
  (window.Element.prototype as unknown as Record<string, unknown>).scrollIntoView = () => {};
  (window as unknown as Record<string, unknown>).acquireVsCodeApi = () => ({
    postMessage: (m: unknown): void => {
      sent.push(structuredClone(m));
      hostHandler?.(m);
    },
    getState: (): undefined => undefined,
    setState: (): void => {},
  });

  await import("../../webview/main");
  await flushAsync();
});

afterAll(async () => {
  panel?.dispose();
  await bridge?.dispose();
  vi.useRealTimers();
  fs.rmSync(workDir, { recursive: true, force: true });
  fs.rmSync(sessionsRoot, { recursive: true, force: true });
});

async function flushAsync(): Promise<void> {
  for (let i = 0; i < 30; i++) await Promise.resolve();
}

// ---------- 驱动助手 ----------

const trigger = (): HTMLElement => document.getElementById("session-trigger") as HTMLElement;
const menuEl = (): HTMLElement => document.getElementById("sessions-menu") as HTMLElement;
const badge = (): HTMLElement => document.getElementById("session-badge") as HTMLElement;
const headerEl = (): HTMLElement => document.getElementById("header") as HTMLElement;
const searchInput = (): HTMLInputElement => document.getElementById("session-search-input") as HTMLInputElement;

const items = (): HTMLElement[] =>
  [...menuEl().querySelectorAll(".session-item:not(.session-new-row)")] as HTMLElement[];
const itemByTitle = (title: string): HTMLElement => {
  const found = items().find((el) => el.querySelector(".session-item-title")?.textContent === title);
  if (!found) throw new Error(`会话行不存在：${title}`);
  return found;
};
const newRow = (): HTMLElement => menuEl().querySelector(".session-new-row") as HTMLElement;
const highlight = (): HTMLElement | null => menuEl().querySelector(".session-item-highlight");

function openMenu(): void {
  if (menuEl().hidden) trigger().click();
}
function closeMenuByOutsideClick(): void {
  document.body.click();
}
const frames = (): Extract<HostToWebview, { kind: "sessions_list" }>[] =>
  posted.filter((m): m is Extract<HostToWebview, { kind: "sessions_list" }> => m.kind === "sessions_list");
function pushFrame(sessions: SessionSidebarItem[], activeSessionId: string | null): void {
  window.dispatchEvent(
    new MessageEvent("message", { data: { kind: "sessions_list", sessions, activeSessionId } })
  );
}
function setRunState(state: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
}
function pressKey(el: HTMLElement, key: string): boolean {
  return el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
}
function typeSearch(text: string): void {
  const input = searchInput();
  input.value = text;
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

/** 弹层几何规则源（styles.css 生成物——剥注释单规则提取）。 */
const css = read("webview/styles/styles.css");
const cssRules = css.replace(/\/\*[\s\S]*?\*\//g, "");
function rule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = cssRules.match(new RegExp(`${escaped}\\s*\\{[^}]*\\}`));
  return m ? m[0] : "";
}

// ---------- ① 入口迁移 ----------

describe("① 入口迁移：名称触发器开合 + ☰ 退役锄", () => {
  it("触发器结构：#session-trigger（role=button/tabindex=0/aria-haspopup=listbox）承载 #session-name + ▾ chevron + #session-badge", () => {
    const t = trigger();
    expect(t.getAttribute("role")).toBe("button");
    expect(t.getAttribute("tabindex")).toBe("0");
    expect(t.getAttribute("aria-haspopup")).toBe("listbox");
    expect(t.getAttribute("aria-expanded")).toBe("false"); // 收态基线
    expect(t.querySelector("#session-name")).not.toBeNull(); // 名称（main.ts sessionNameEl 同锚）
    expect(t.querySelector(".session-chevron")?.textContent).toBe("▾");
    expect(t.querySelector("#session-badge")).not.toBeNull(); // 徽标迁名称行（#86 载体迁移）
    expect(t.getAttribute("title")).toBe("会话列表");
  });

  it("点名称开合：click 触发器 → 弹层开 + aria-expanded=true；再点收起 + false", () => {
    trigger().click();
    expect(menuEl().hidden).toBe(false);
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
    trigger().click();
    expect(menuEl().hidden).toBe(true);
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
  });

  it("触发器 Enter 键盘等价开合（收态 Enter → 开；开态不双处理[坑册②：stopPropagation + 零选中派发]）", () => {
    const docKeys: string[] = [];
    const spy = (e: KeyboardEvent): void => {
      docKeys.push(e.key);
    };
    document.addEventListener("keydown", spy);
    pressKey(trigger(), "Enter"); // 收态 Enter → 开
    expect(menuEl().hidden).toBe(false);
    expect(sent.filter((m) => (m as { kind?: string }).kind === "switch_session")).toHaveLength(0); // 开即不被 Enter 二次选中
    document.removeEventListener("keydown", spy);
    expect(docKeys).not.toContain("Enter"); // stopPropagation 亲证（冒泡面显式中断——坑册②）
    pressKey(trigger(), "Escape");
    expect(menuEl().hidden).toBe(true);
  });

  it("触发器空格键盘等价开合（Space keydown → 开；非原生 button 面显式承载）", () => {
    pressKey(trigger(), " ");
    expect(menuEl().hidden).toBe(false);
    pressKey(trigger(), "Escape");
  });

  it("☰ 退役锄：DOM 零 #btn-sessions + 头部动作区 = 新建/设置两钮", () => {
    expect(document.getElementById("btn-sessions")).toBeNull();
    const buttons = [...document.querySelectorAll(".header-actions button")];
    expect(buttons.map((b) => b.id)).toEqual(["btn-new", "btn-settings"]);
  });

  it("☰ 退役锄：可执行源全仓零残留（模板/接线/样式/生成物）", () => {
    for (const rel of [
      "src/panel/chatPanel.ts",
      "webview/main.ts",
      "webview/main/sessionsMenu.ts",
      "webview/styles/headerMenus.css",
      "webview/styles/styles.css",
    ]) {
      expect(execSource(rel), `${rel} 可执行源残留 btn-sessions`).not.toContain("btn-sessions");
    }
  });
});

// ---------- ② 弹层几何 ----------

describe("② 弹层几何：y=头部下缘+4px + 宽/x 与输入卡同公式同列 + 面板规格逐值", () => {
  it("y 位置（坑册①入清单）：弹层顶 = #header rect.bottom + 4px（开面板 JS 内联定位）", () => {
    headerEl().getBoundingClientRect = () => ({ bottom: 33 }) as DOMRect;
    openMenu();
    expect(menuEl().style.top).toBe("37px"); // 33 + 4（下缘 4px 偏移）
    closeMenuByOutsideClick();
  });

  it("宽/x 与底部输入卡逐项重合：同一公式字面（position:fixed ICB 同 containing block + 同一 width calc + margin 居中等价面【212 重锚：输入卡 left 基准补偿，弹层 ICB 基准保持】）", () => {
    const menu = rule(".sessions-menu");
    const input = rule("#input-area");
    // 同一公式断言：两规则 width 声明逐字符相等（min(100%, --sd-chat-max) - 24px）
    const widthOf = (r: string): string | undefined => r.match(/width:\s*([^;]+);/)?.[1]?.trim();
    expect(widthOf(menu)).toBeDefined();
    expect(widthOf(input)).toBeDefined();
    expect(widthOf(menu)).toBe(widthOf(input)); // 同源同一公式（双口径由同构造保证）
    // 同列居中机制：left 直接解析 50% − 卡宽/2（卡宽 = 同一公式 width）≡ 输入卡 left:50% +
    // translateX(-50%) 同值域（定夺留痕：transform 让位弹层家族出入场动效 sd-motion-in/out）
    // 【212 重锚】输入卡 left 基准加流内补偿（50% − 滚动条半宽 var --sd-sb-center-comp）；
    //   弹层保持 ICB 全宽基准（#208 同公式域不在 212 单件范围：与补偿后输入卡中心差 3px，
    //   弹层基准收口归后续批次裁决——留痕 TASK-106 §5）；同公式 width 构造面不变（上锄）
    expect(menu).toMatch(/position:\s*fixed/);
    expect(menu).toMatch(/left:\s*calc\(50% - \(min\(100%,\s*var\(--sd-chat-max\)\) - 24px\) \/ 2\)/);
    expect(input).toMatch(/left:\s*calc\(50%\s*-\s*var\(--sd-sb-center-comp\)\)/);
    expect(input).not.toMatch(/left:\s*50%;/); // bare 50% 回退锄（212 补偿复发四锄）
    expect(input).toMatch(/transform:\s*translate\(-50%/); // 输入卡 transform 居中（补偿后中心 = 流内居中轴；弹层中心 − 3px）
  });

  it("面板规格逐值（Pendant 实测）：radius 12 / max-height min(360px,100vh-64px) / 投影 0 18px 48px 26% / overscroll contain / 高 z 档", () => {
    const menu = rule(".sessions-menu");
    expect(menu).toMatch(/border-radius:\s*var\(--sd-radius-popover\)/);
    expect(read("webview/styles/tokens.css")).toMatch(/--sd-radius-popover:\s*12px/);
    expect(menu).toMatch(/max-height:\s*min\(360px,\s*calc\(100vh - 64px\)\)/);
    expect(menu).toMatch(/box-shadow:\s*var\(--sd-shadow-popover\)/);
    expect(read("webview/styles/tokens.css")).toMatch(/--sd-shadow-popover:\s*0 18px 48px/);
    expect(read("webview/styles/tokens.css")).toMatch(/--sd-shadow-popover:[^;]*26%/);
    expect(menu).toMatch(/overscroll-behavior:\s*contain/);
    expect(menu).toMatch(/z-index:\s*40/); // 高 z 档（Pendant z-95 同义；头部层叠上下文内）
    // 弹层家族底面保持（--sd-popover-bg 实色）
    expect(menu).toMatch(/background:\s*var\(--sd-popover-bg\)/);
  });
});

// ---------- ③ 行结构（Pendant 形态） ----------

describe("③ 行结构：标题+工作区+步骤预览+trail 悬停显现 + 激活底 + 运行 spinner", () => {
  it("行四件结构：main（title-col[title+ws] + step）+ trail（count + ✎）", () => {
    openMenu();
    const b = itemByTitle("会话 B");
    expect([...b.children].map((c) => c.className.split(" ")[0])).toEqual([
      "session-item-main",
      "session-item-trail",
    ]);
    const main = b.querySelector(".session-item-main")!;
    expect([...main.children].map((c) => c.className)).toEqual([
      "session-item-title-col",
      "session-item-step",
    ]);
    const col = main.querySelector(".session-item-title-col")!;
    expect(col.querySelector(".session-item-title")!.textContent).toBe("会话 B");
    expect(col.querySelector(".session-item-ws")!.textContent).toBe(path.basename(workDir)); // config.workspaceLabel 档
    expect(main.querySelector(".session-item-step")!.textContent).toBe("首条 会话 B"); // 步骤预览（末条 user 消息）
    const trail = b.querySelector(".session-item-trail")!;
    expect(trail.querySelector(".session-item-count")!.textContent).toBe("1 条");
    expect(trail.querySelector(".session-item-rename")).not.toBeNull(); // 行内 ✎（重命名入口）
    closeMenuByOutsideClick();
  });

  it("trail 悬停显现：基态 opacity 0 → hover/active/高亮三态 opacity 1（规则源锚——jsdom 无 hover 面）", () => {
    expect(rule(".session-item-trail")).toMatch(/opacity:\s*0/);
    expect(cssRules).toMatch(/\.session-item:hover \.session-item-trail,\s*\n\.session-item-highlight \.session-item-trail,\s*\n\.session-item-active \.session-item-trail\s*\{[^}]*opacity:\s*1/);
  });

  it("激活行选中底 + 运行态 9px spinner（steps(36) 步进）显形", () => {
    pushFrame(frames()[0].sessions, "sess-b");
    setRunState("streaming");
    openMenu();
    const b = itemByTitle("会话 B");
    expect(b.classList.contains("session-item-active")).toBe(true);
    expect(b.classList.contains("session-item-running")).toBe(true);
    const spin = b.querySelector(".session-item-spin");
    expect(spin).not.toBeNull(); // 运行态 spinner 在行内
    // 步进动画（steps(36)——#208 明示口径；键名 sd-spin 单源）
    expect(cssRules).toMatch(/\.session-item-running \.session-item-spin\s*\{[^}]*animation:\s*sd-spin var\(--sd-motion-spin-cycle\) steps\(36\) infinite/);
    const size = rule(".session-item-spin");
    expect(size).toMatch(/width:\s*9px/);
    expect(size).toMatch(/height:\s*9px/);
    // idle 收敛：running 类退役（spinner 隐）
    setRunState("idle");
    expect(itemByTitle("会话 B").classList.contains("session-item-running")).toBe(false);
    closeMenuByOutsideClick();
  });

  it("时间分组（modifiedAt 派生）：今天/昨天/7 天内/更早组标签 + 小字 650 字重 .035em 字距", () => {
    pushFrame(frames()[0].sessions, "sess-b");
    openMenu();
    const labels = [...menuEl().querySelectorAll(".session-group-label")].map((el) => el.textContent);
    expect(labels).toContain("今天"); // A/B/L/E（分钟级差）均今天桶
    // 规格锚：650 字重 + .035em 字距（Issue #208 明示——Pendant 实测）
    expect(rule(".session-group-label")).toMatch(/font-weight:\s*var\(--sd-font-label\)/);
    expect(rule(".session-group-label")).toMatch(/letter-spacing:\s*var\(--sd-letter-spacing-label\)/);
    expect(read("webview/styles/tokens.css")).toMatch(/--sd-font-label:\s*650/); // 实测字面档 token 锚
    expect(read("webview/styles/tokens.css")).toMatch(/--sd-letter-spacing-label:\s*0\.035em/);
    // 分组语义（#183 三容器契约保持）：组容器 role=group + aria-labelledby
    const group = menuEl().querySelector(".sessions-menu-group")!;
    expect(group.getAttribute("role")).toBe("group");
    closeMenuByOutsideClick();
  });
});

// ---------- ④ 键盘协议（#97 保留） ----------

describe("④ 键盘协议：开即高亮首行 / ↑↓ 环绕 / Enter 选中 / Esc 收起还焦", () => {
  it("开即高亮首行；↓ 遍历会话行→新建入口→环绕回首；↑ 回退环绕（搜索框焦点链）", () => {
    pushFrame(frames()[0].sessions, "sess-b");
    openMenu();
    expect(document.activeElement === searchInput()).toBe(true); // 开面板搜索框聚焦（键盘链起点）
    expect(highlight()).toBe(items()[0]); // 开即高亮首行
    pressKey(searchInput(), "ArrowDown");
    expect(highlight()).toBe(items()[1]);
    pressKey(searchInput(), "ArrowDown");
    pressKey(searchInput(), "ArrowDown");
    pressKey(searchInput(), "ArrowDown"); // 4 行会话 → 新建入口
    expect(highlight()).toBe(newRow());
    pressKey(searchInput(), "ArrowDown");
    expect(highlight()).toBe(items()[0]); // 末项环绕回首项（坑册③恒序：清高亮不动索引→算环绕位→应用）
    pressKey(searchInput(), "ArrowUp");
    expect(highlight()).toBe(newRow()); // 首项环绕回末项
    pressKey(searchInput(), "Escape");
    expect(menuEl().hidden).toBe(true);
    expect(document.activeElement === trigger()).toBe(true); // Esc 还焦触发器（#97）
  });

  it("触发器焦点链等价（点击开合后焦点在触发器——↑↓/Enter/Esc 同协议）", () => {
    pushFrame(frames()[0].sessions, "sess-b");
    openMenu();
    trigger().focus();
    pressKey(trigger(), "ArrowDown");
    expect(highlight()).toBe(items()[1]);
    pressKey(trigger(), "ArrowUp");
    expect(highlight()).toBe(items()[0]);
    pressKey(trigger(), "Escape");
    expect(menuEl().hidden).toBe(true);
    expect(document.activeElement === trigger()).toBe(true);
  });

  it("Enter 选中（与行 click 同源）：switch_session 派发 + 收起 + 还焦触发器", async () => {
    const before = sent.filter((m) => (m as { kind?: string }).kind === "switch_session").length;
    fake!.state.sessionId = "sess-b";
    pushFrame(frames()[0].sessions, "sess-b");
    openMenu();
    pressKey(searchInput(), "ArrowDown"); // 高亮第二行（会话 A？行序 = modifiedAt 倒序 B 首）
    pressKey(searchInput(), "Enter");
    expect(menuEl().hidden).toBe(true);
    expect(document.activeElement === trigger()).toBe(true);
    await flushAsync();
    const switches = sent.filter((m) => (m as { kind?: string }).kind === "switch_session");
    expect(switches.length).toBe(before + 1);
    expect(switches.at(-1)).toEqual({ kind: "switch_session", sessionPath: sessionPathOf("sess-a") });
  });
});

// ---------- ⑤ 嫁接面（#86 徽标迁移 + 行内 ✎ 重命名通道） ----------

describe("⑤ 嫁接面：徽标迁触发器行 + 行内 ✎ rename_session 既有通道", () => {
  it("徽标：运行中 6px 琥珀点脉动类（不打开弹层可感知）+ 计数入触发器 aria-label", () => {
    setRunState("streaming");
    expect(badge().hidden).toBe(false);
    expect(badge().classList.contains("session-badge-running")).toBe(true);
    expect(trigger().getAttribute("aria-label")).toBe("会话列表（1 运行中）");
    setRunState("idle");
    expect(badge().hidden).toBe(true);
    expect(trigger().getAttribute("aria-label")).toBe("会话列表");
  });

  it("徽标：完成未读实心 + 双段计数（快照差分联动保持）", () => {
    const base = frames()[0].sessions;
    const aGrown = base.map((s) => (s.id === "sess-a" ? { ...s, modifiedAt: s.modifiedAt + MIN } : s));
    pushFrame(aGrown, "sess-b");
    expect(badge().hidden).toBe(false);
    expect(badge().classList.contains("session-badge-unread")).toBe(true);
    expect(trigger().getAttribute("aria-label")).toBe("会话列表（1 未读）");
    pushFrame(base, "sess-b"); // 复位
  });

  it("行内 ✎（非当前行）：选中该会话（switch_session 派发）+ rename_session 宿主通道（顺序锚）", async () => {
    fake!.state.sessionId = "sess-b";
    pushFrame(frames()[0].sessions, "sess-b");
    openMenu();
    sent.length = 0;
    itemByTitle("会话 A").querySelector(".session-item-rename")!.dispatchEvent(
      new MouseEvent("click", { bubbles: true })
    );
    expect(menuEl().hidden).toBe(true); // 选中即收起
    expect(document.activeElement === trigger()).toBe(true); // 还焦
    const kinds = sent.map((m) => (m as { kind?: string }).kind);
    expect(kinds.indexOf("switch_session")).toBeGreaterThanOrEqual(0);
    expect(kinds.indexOf("rename_session")).toBeGreaterThan(kinds.indexOf("switch_session")); // 先选中后重命名（Issue #208 口径）
    expect(sent).toContainEqual({ kind: "switch_session", sessionPath: sessionPathOf("sess-a") });
    await flushAsync();
  });

  it("行内 ✎（当前行）：零 switch 派发直达 rename_session（选中语义短路）", () => {
    fake!.state.sessionId = "sess-a";
    pushFrame(frames()[0].sessions, "sess-a");
    openMenu();
    sent.length = 0;
    itemByTitle("会话 A").querySelector(".session-item-rename")!.dispatchEvent(
      new MouseEvent("click", { bubbles: true })
    );
    const kinds = sent.map((m) => (m as { kind?: string }).kind);
    expect(kinds).toContain("rename_session");
    expect(kinds).not.toContain("switch_session");
    pushFrame(frames()[0].sessions, "sess-b");
    fake!.state.sessionId = "sess-b";
  });
});

// ---------- ⑥ 搜索行过滤 ----------

describe("⑥ 搜索行过滤：⌕ 搜索行 + 即时过滤 + 高亮重置", () => {
  it("搜索行结构：⌕ 图标 + 输入框（透明边框 hover 显填充——规则源锚）", () => {
    openMenu();
    const row = menuEl().querySelector(".session-search")!;
    expect(row.querySelector(".session-search-icon")?.textContent).toBe("⌕");
    expect(searchInput()).not.toBeNull();
    expect(rule(".session-search")).toMatch(/border:\s*1px solid transparent/);
    expect(cssRules).toMatch(/\.session-search:hover\s*\{[^}]*background:\s*var\(--sd-hover-fill\)/);
    closeMenuByOutsideClick();
  });

  it("即时过滤：命中标题 → 仅命中行渲染 + 高亮重置首行；清空复原", () => {
    pushFrame(frames()[0].sessions, "sess-b");
    openMenu();
    typeSearch("会话 A");
    expect(items().map((r) => r.querySelector(".session-item-title")?.textContent)).toEqual(["会话 A"]);
    expect(highlight()).toBe(items()[0]); // 过滤变化高亮重置首项（#97 口径）
    typeSearch("");
    expect(items().length).toBe(4);
    closeMenuByOutsideClick();
  });

  it("步骤预览文本同入过滤域；零匹配注记", () => {
    pushFrame(frames()[0].sessions, "sess-b");
    openMenu();
    typeSearch("A 末条用户消息"); // sess-a 的 stepPreview 命中
    expect(items().map((r) => r.querySelector(".session-item-title")?.textContent)).toEqual(["会话 A"]);
    typeSearch("不存在的会话");
    expect(items().length).toBe(0);
    expect(menuEl().querySelector(".session-empty")?.textContent).toBe("无匹配会话");
    typeSearch("");
    closeMenuByOutsideClick();
  });
});

// ---------- ⑦ 数据面唯一增量（stepPreview 字段） ----------

describe("⑦ sessions_list 载荷 stepPreview 字段（最后一条用户消息截断——宿主侧供给）", () => {
  it("载荷字段：末条 user 消息文本（assistant 之后仍有 user → 取末条）", () => {
    const a = frames()[0].sessions.find((s) => s.id === "sess-a")!;
    expect(a.stepPreview).toBe("A 末条用户消息");
    const b = frames()[0].sessions.find((s) => s.id === "sess-b")!;
    expect(b.stepPreview).toBe("首条 会话 B");
  });

  it("截断档：超长末条消息折叠 + 80 字符截断 + 省略号；零 user 消息降级省略字段", () => {
    const l = frames()[0].sessions.find((s) => s.id === "sess-l")!;
    expect(l.stepPreview!.length).toBe(81); // 80 + …
    expect(l.stepPreview!.endsWith("…")).toBe(true);
    const e = frames()[0].sessions.find((s) => s.id === "sess-e")!;
    expect(e.stepPreview).toBeUndefined(); // 降级路径：无 user 消息 → 字段缺省
  });

  it("字段级增量（协议成员计数不变）：union 成员数零漂移 + stepPreview 接口字段声明在位", () => {
    const messagesSrc = read("src/panel/messages.ts");
    expect(messagesSrc).toMatch(/stepPreview\?: string;/); // SessionSidebarItem 扩字段
    // 字段级增量 = 非 union 新成员（protocol-members-batchP8 计数门禁同批保持绿——双锄）
    const hostKinds = [...(messagesSrc.match(/export type HostToWebview =[\s\S]*?(?=\/\*\*\n \* Issue #201)/)?.[0] ?? "").matchAll(/^\s+(?:\| \{ )?kind: "(\w+)";/gm)].length;
    const webviewKinds = [...(messagesSrc.match(/export type WebviewToHost =[\s\S]*?(?=export function isHostToWebview)/)?.[0] ?? "").matchAll(/^\s+(?:\| \{ )?kind: "(\w+)";/gm)].length;
    expect(hostKinds).toBe(34); // 批 P8 基线（本批零新成员）
    expect(webviewKinds).toBe(30);
  });
});
