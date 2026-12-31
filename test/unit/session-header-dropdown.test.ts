// Issue #86 会话头部下拉单测（TASK-058 批次 E）：#session-sidebar 侧栏整体退役 + 头部下拉
// 迁移 + 会话钮徽标点补偿。Issue #86 正文为权威规格（形态学迭代：窄宿主侧栏否决）。
//   ① 退役完备性：#session-sidebar 模板/CSS/JS 可执行源零命中（DOM/CSS/JS 全源退役判据）+
//     420px 断点种子/matchMedia 守卫/折叠态状态机零残留（P-09 双清单之删除完备性面）；
//     #app-shell 单列回归（jsdom 结构断言）；
//   ② 头部下拉结构锚：#btn-sessions（aria-haspopup/aria-expanded 随开合同步 + SVG 列表形
//     + 徽标点 span）+ #sessions-menu（role=listbox + 弹层殿后挂 .header-actions 末位）；
//   ③ 行结构完整迁移（侧栏时代口径保持）：名称 + 相对时间 + 状态点（运行中脉动/完成未读
//     实心）+ 当前态勾选（✓ model-menu 家族标记）+ 置顶 Running 分组 + 新建入口殿后；
//   ④ 键盘可达锚（#97 协议第五实例，#85 send-mode-menu 同构）：↑/↓ 环绕高亮 + Enter 选中
//     （click 同源）+ Esc 就地收起（焦点保持触发钮）+ 外点收起；
//   ⑤ 徽标点补偿：运行中=脉动点/完成未读=实心点（运行优先），计数入 aria-label
//     （「会话列表（1 运行中，N 未读）」——sessions_list/run_state 双挂点联动 stub 断言）；
//   ⑥ 数据面零改动（协议回归锚）：sessions_list/switch_session/new_session 既有通道原样
//     （真实 PiBridge + FakeRpcClient switchSessionGate 在途注入，#46 吞并继承）；QuickPick
//     通道保留（#73 口径）；SessionFileWatcher 实时更新继承（外部创建/删除/重命名）。
// 挂载口径：ChatPanel.getHtml 真实模板 + 真实 PiBridge（createClient → FakeRpcClient）→ jsdom
// body → 动态 import webview/main.ts（session-sidebar.test.ts 迁移改写——Issue #86 验收 7
// 「断言面迁移改写为面板口径」）。
// P-10 变异自证红点锚定（/tmp 备份→变异→定向跑→还原，逐轮 sha256 核证，零仓库污染，留痕
//   docs/tasks/TASK-058-batchE-final.md §5）：
//   变异 1「侧栏复活」= chatPanel.ts 模板恢复 <aside id="session-sidebar"> → ① 退役零命中锚红；
//   变异 2「撤键盘导航」= sessionsBtnEl keydown 去 ↑/↓ 接线 → ④ 键盘锚红；
//   变异 3「去徽标联动」= updateSessionsBadge 去运行分支（恒空点）→ ⑤ 徽标锚红。
// P-18 判据解耦：断言阈值全部用测试侧字面量（2500ms 轮询周期、分钟/小时桶），不 import 被测
//   导出常量（#session-sidebar-narrow.test.ts 断点种子用例随能力退役整体删除——420px 折叠
//   形态不复存在，能力去向声明见任务单 §2 双清单）。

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

// jsdom 环境内 URL 构造器按 document base 解析、Node fileURLToPath 品牌检查不兼容——
// 对 import.meta.url（file://）做字符串归一（先例 = ui-golden-dom mountClassicPanel 同口径）。
function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");
/** 去注释可执行源（退役零命中锚扫可执行面——注释性退役注记不计，#D-10 去注释口径同族）。 */
const execSource = (rel: string): string =>
  read(rel).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/<!--[\s\S]*?-->/g, "");

// ---------- 固定时基与 fixture（fake timers 同源；mtime 显式落定，相对时间桶可断言） ----------

const NOW = Date.UTC(2026, 11, 20, 12, 0, 0); // 2026-12-20T12:00:00.000Z
const MIN = 60_000;

let workDir: string;
let sessionsRoot: string;
/** 工作区会话目录（encodeSessionDirName(workDir)）。 */
const sessionsDir = (): string => path.join(sessionsRoot, encodeSessionDirName(workDir));

function writeSession(fileName: string, id: string, name: string, mtimeMs: number): string {
  fs.mkdirSync(sessionsDir(), { recursive: true });
  const filePath = path.join(sessionsDir(), fileName);
  const lines = [
    { type: "session", version: 3, id, timestamp: new Date(mtimeMs).toISOString(), cwd: workDir },
    { type: "message", id: `${id}-e1`, parentId: null, timestamp: "t", message: { role: "user", content: `首条 ${name}`, timestamp: 1 } },
    { type: "session_info", id: `${id}-e2`, parentId: null, timestamp: "t", name },
  ];
  fs.writeFileSync(filePath, lines.map((l) => JSON.stringify(l)).join("\n") + "\n");
  fs.utimesSync(filePath, new Date(mtimeMs), new Date(mtimeMs));
  return filePath;
}

// ---------- 挂载：真实 getHtml 模板 + 真实 PiBridge（FakeRpcClient）+ 冻结入口直载 ----------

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
  workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-sessions-cwd-"));
  sessionsRoot = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-sessions-root-"));
  writeSession("sess-a.jsonl", "sess-a", "会话 A", NOW - 6 * MIN);
  writeSession("sess-b.jsonl", "sess-b", "会话 B", NOW - 2 * MIN);

  fake = new FakeRpcClient();
  bridge = new PiBridge({
    cwd: workDir,
    runtime: { source: "explicit", command: process.execPath, baseArgs: [], detail: "fake client" },
    createClient: () => fake as never,
    logger: new MemoryLogger(),
    tailLines: 200,
    sendMode: "steer",
  });
  await bridge.start(); // 生产链路同构：activate → bridge.start()（requireClient 就绪面）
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
  // jsdom 无 scrollIntoView（showError 接线用；先例 = ui-golden-dom 同款 polyfill）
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
  await flushAsync(); // ready 重放链（含首帧 sessions_list）
});

afterAll(async () => {
  panel?.dispose();
  await bridge?.dispose();
  vi.useRealTimers();
  fs.rmSync(workDir, { recursive: true, force: true });
  fs.rmSync(sessionsRoot, { recursive: true, force: true });
});

// ---------- 驱动助手 ----------

/** 微任务链冲刷（handleWebviewMessage/guard/桥 promise 链均无真定时器依赖）。 */
async function flushAsync(): Promise<void> {
  for (let i = 0; i < 30; i++) await Promise.resolve();
}

const btn = (): HTMLElement => document.getElementById("session-trigger") as HTMLElement; // 【批 P13/#208 重锚】☰ #btn-sessions 退役 → 会话名称触发器（开合/aria API 等价）
const menuEl = (): HTMLElement => document.getElementById("sessions-menu") as HTMLElement;
const badge = (): HTMLElement => document.getElementById("session-badge") as HTMLElement;

/** 会话行（不含新建入口——选择器域排除殿后动作行）。 */
const items = (): HTMLElement[] =>
  [...menuEl().querySelectorAll(".session-item:not(.session-new-row)")] as HTMLElement[];
const itemByTitle = (title: string): HTMLElement => {
  const found = items().find((el) => el.querySelector(".session-item-title")?.textContent === title);
  if (!found) throw new Error(`会话行不存在：${title}`);
  return found;
};
const newRow = (): HTMLElement => menuEl().querySelector(".session-new-row") as HTMLElement;

/** 开面板（幂等开——send-mode-combobox openMenu 同口径）。 */
function openMenu(): void {
  if (menuEl().hidden) btn().click();
}
/** 关面板（外点路径——dismiss 判定同链）。 */
function closeMenuByOutsideClick(): void {
  document.body.click();
}

const frames = (): Extract<HostToWebview, { kind: "sessions_list" }>[] =>
  posted.filter((m): m is Extract<HostToWebview, { kind: "sessions_list" }> => m.kind === "sessions_list");

const lastFrame = (): { sessions: SessionSidebarItem[]; activeSessionId: string | null } | undefined => {
  const f = frames().at(-1);
  return f ? { sessions: f.sessions, activeSessionId: f.activeSessionId } : undefined;
};

/** 宿主 → webview 快照注入（webview 侧状态点语义差分判据）。 */
function pushFrame(sessions: SessionSidebarItem[], activeSessionId: string | null): void {
  window.dispatchEvent(
    new MessageEvent("message", { data: { kind: "sessions_list", sessions, activeSessionId } })
  );
}

function setRunState(state: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
}

function pressBtnKey(key: string): boolean {
  return btn().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
}

// ---------- ① 退役完备性 + 头部下拉结构 ----------

describe("① #session-sidebar 整体退役 + 头部下拉结构（形态学迭代）", () => {
  it("app-shell 单列回归：#chat-main 独占（唯一子节点）；原列结构零改动（header/messages/errors/input-area 内位）", () => {
    const shell = document.getElementById("app-shell")!;
    expect(shell.children.length).toBe(1);
    expect(shell.firstElementChild!.id).toBe("chat-main");
    const chatMain = document.getElementById("chat-main")!;
    for (const id of ["header", "messages", "errors", "input-area"]) {
      expect(chatMain.contains(document.getElementById(id)!)).toBe(true);
    }
  });

  it("DOM 零存在：#session-sidebar 及 head/list/toggle 节点零命中", () => {
    for (const id of ["session-sidebar", "session-sidebar-head", "session-sidebar-list", "session-sidebar-toggle"]) {
      expect(document.getElementById(id)).toBeNull();
    }
  });

  it("可执行源零命中（DOM/CSS/JS 全源退役判据；注释性退役注记不计——#D-10 去注释口径）", () => {
    // 【#113 重锚归因】会话域纯搬运后新增两模块源同入扫描面（零放宽：扫描面只增不减）
    for (const rel of [
      "src/panel/chatPanel.ts",
      "webview/main.ts",
      "webview/main/sessionsMenu.ts",
      "webview/main/settingsScreen.ts",
      "webview/styles/styles.css",
    ]) {
      expect(execSource(rel), `${rel} 可执行源残留 session-sidebar`).not.toContain("session-sidebar");
    }
  });

  it("420px 断点种子 + matchMedia 守卫 + 折叠态状态机退役（可执行源零命中）", () => {
    // 【#113 重锚归因】会话域纯搬运至 ./main/sessionsMenu.ts 后退役面同入模块源（零放宽）
    for (const rel of ["webview/main.ts", "webview/main/sessionsMenu.ts", "webview/main/settingsScreen.ts"]) {
      const domainExec = execSource(rel);
      expect(domainExec).not.toContain("(max-width: 420px)");
      expect(domainExec).not.toContain("matchMedia");
      expect(domainExec).not.toContain("sidebarCollapsed");
      expect(domainExec).not.toContain("sidebarUserToggled");
    }
    // 折叠图标条形态（CSS .collapsed 双态）退役
    expect(execSource("webview/styles/styles.css")).not.toMatch(/session-sidebar\.collapsed/);
  });

  it("会话名称触发器（批 P13 重锚）：role=button/tabindex + aria-haspopup/aria-expanded + ▾ chevron + 徽标点；动作区两钮（新建/设置）", () => {
    const trigger = btn();
    expect(trigger.getAttribute("role")).toBe("button");
    expect(trigger.getAttribute("tabindex")).toBe("0");
    expect(trigger.getAttribute("aria-haspopup")).toBe("listbox");
    expect(trigger.getAttribute("aria-expanded")).toBe("false"); // 收态
    expect(trigger.getAttribute("aria-label")).toBe("会话列表");
    expect(trigger.querySelector("#session-name")).not.toBeNull(); // 名称（main.ts sessionNameEl 同锚）
    expect(trigger.querySelector(".session-chevron")).not.toBeNull(); // ▾ 开合指示
    expect(trigger.querySelector(".session-badge")).not.toBeNull(); // 徽标点（补偿面结构锚——载体迁名称行）
    expect(document.getElementById("btn-sessions")).toBeNull(); // ☰ 退役锄（DOM 零存在）
    const buttons = [...document.querySelectorAll(".header-actions button")];
    expect(buttons.map((b) => b.id)).toEqual(["btn-new", "btn-settings"]); // 头部 = 名称触发器 + ✚ + ⚙
  });

  it("会话面板：容器降 presentation + hidden 初值 + 弹层殿后挂 .header-actions 末位（#183 U-12-4；语义真体 = 开面内层 listbox——model-menu 同口径）", () => {
    const menu = menuEl();
    // 【批 O2/#183 重锚】模板 role=listbox 容器直持组头/空态注记等非 option 子元素 → 容器降
    // presentation（aria-label 摘除防冲突解算回退）+ 渲染期重建内层 listbox（label 随迁）。
    expect(menu.getAttribute("role")).toBe("presentation");
    expect(menu.getAttribute("aria-label")).toBeNull(); // label 随迁内层（打开面断言见 ②）
    expect(menu.hidden).toBe(true);
    // 【批 P13/#208 重锚】弹层随入口迁移重锚 #header 直挂（殿后位——position:fixed 几何见 ⑩）
    expect(menu.parentElement!.id).toBe("header");
    expect(menu.parentElement!.lastElementChild).toBe(menu);
  });
});

// ---------- ② 面板行结构（首帧快照 + 完整迁移） ----------

describe("② 面板打开：条目结构完整迁移（名称/相对时间/状态点/当前态勾选）+ 新建入口", () => {
  it("首帧勿等 watcher 事件：ready 链即含 sessions_list；条目按 modifiedAt 倒序；载荷 = 可序列化五字段", () => {
    expect(frames().length).toBeGreaterThanOrEqual(1);
    const frame = frames()[0];
    expect(frame.kind).toBe("sessions_list");
    expect(frame.sessions.map((s) => s.title)).toEqual(["会话 B", "会话 A"]);
    const b = frame.sessions[0];
    expect(b.id).toBe("sess-b");
    expect(b.path).toBe(sessionPathOf("sess-b"));
    expect(Object.keys(b).sort()).toEqual(["id", "messageCount", "modifiedAt", "path", "stepPreview", "title"]); // 【批 P13/#208】可序列化六字段（stepPreview 步骤预览——数据面唯一增量）
  });

  it("activeSessionId = 启动续接最近会话推断（FR-SESS-03）；行 = 名称+相对时间+状态点；当前态勾选（【#108 重锚】次行 = 相对时间 + 消息数）", () => {
    expect(lastFrame()!.activeSessionId).toBe("sess-b");
    openMenu();
    expect(items().length).toBe(2);
    const b = itemByTitle("会话 B");
    expect(b.classList.contains("session-item-active")).toBe(true);
    expect(b.getAttribute("aria-selected")).toBe("true");
    // 【批 P13/#208 重锚】Pendant 行形态：✓ 勾选/状态点/相对时间次行退役 → 选中底承载当前态
    expect(b.querySelector(".model-item-check")).toBeNull();
    expect(b.querySelector(".session-item-step")!.textContent).toBe("首条 会话 B"); // 步骤预览（末条 user 消息）
    expect(b.querySelector(".session-item-count")!.textContent).toBe("1 条"); // trail 条数
    const a = itemByTitle("会话 A");
    expect(a.getAttribute("aria-selected")).toBe("false");
    expect(a.querySelector(".session-item-count")!.textContent).toBe("1 条");
    // 首帧基线：不整列标未读（徽标面零未读——行级状态点随行形态重定退役）
    expect(document.getElementById("session-badge")!.hidden).toBe(true);
    closeMenuByOutsideClick();
  });

  it("新建入口殿后：分隔位 + 「新建会话」行结构（点击行为面见 ⑩ 末批——真实 new_session 会改变宿主会话态，殿后隔离状态污染）", () => {
    openMenu();
    const row = newRow();
    expect(row.textContent).toContain("新建会话");
    expect(row.getAttribute("role")).toBe("option");
    // 【批 O2/#183 重锚】殿后位随容器降 presentation 重锚：新建入口 = 内层 listbox 末位 option
    //（容器末子 = 内层 listbox 本体——display:contents 布局透明，视觉殿后位不变）。
    const list = menuEl()!.querySelector(".sessions-menu-list") as HTMLElement; // 【批 P13/#208 重锚】搜索行入面板——内层 listbox 语义真体保持（querySelector 锚）
    expect(list.getAttribute("role")).toBe("listbox"); // 语义真体（label 随迁）
    expect(list.getAttribute("aria-label")).toBe("历史会话");
    expect(list.lastElementChild).toBe(row); // 殿后位（listbox 末位 option）
    closeMenuByOutsideClick();
  });
});

// ---------- ③ 状态点语义（完整迁移） ----------

describe("③ 状态点：运行中=脉动 / 完成未读=实心（切换即清除）", () => {
  it("运行中：当前会话 + 运行态 → 行 running 类 + spinner + 「运行中」置顶分组（非首位条目重排置顶）", () => {
    // 构造 active=sess-a 的帧（A 原 mtime 序在 B 后，验证置顶重排）
    const base = lastFrame()!.sessions;
    pushFrame(base, "sess-a");
    setRunState("streaming");
    openMenu();
    const label = menuEl().querySelector(".session-group-label");
    expect(label?.textContent).toBe("运行中");
    const first = items()[0];
    expect(first.querySelector(".session-item-title")!.textContent).toBe("会话 A"); // 置顶
    expect(first.classList.contains("session-item-active")).toBe(true);
    // 【批 P13/#208 重锚】运行态承载 = 行 running 类 + 行内 spinner（状态点脉动随行形态退役；徽标补偿面见 ⑦）
    expect(first.classList.contains("session-item-running")).toBe(true);
    expect(first.querySelector(".session-item-spin")).not.toBeNull();
    // 回 idle：running 类与「运行中」分组消失（时间分组标签共享类名——文本定位锚）
    setRunState("idle");
    expect([...menuEl().querySelectorAll(".session-group-label")].map((el) => el.textContent)).not.toContain("运行中");
    expect(items()[0].classList.contains("session-item-running")).toBe(false);
    closeMenuByOutsideClick();
  });

  it("完成未读：相邻快照 modifiedAt 增长且非当前会话 → 实心点；当前会话增长不标（恒已读）", () => {
    const base = lastFrame()!.sessions;
    // 复位活动口径到启动续接值（上一用例置顶验证置过 sess-a——防上一帧活动者规则误拦截）
    pushFrame(base, "sess-b");
    const aGrown = base.map((s) => (s.id === "sess-a" ? { ...s, modifiedAt: s.modifiedAt + MIN } : s));
    const bGrown = aGrown.map((s) => (s.id === "sess-b" ? { ...s, modifiedAt: s.modifiedAt + MIN } : s));
    pushFrame(bGrown, "sess-b"); // active 回 B；A 增长 → 未读；B 增长但为当前 → 不标
    openMenu();
    // 【批 P13/#208 重锚】行级未读点随行形态重定退役 → 徽标点承载（触发器行——不打开弹层也能感知）
    const badge = document.getElementById("session-badge")!;
    expect(badge.hidden).toBe(false);
    expect(badge.classList.contains("session-badge-unread")).toBe(true);
    closeMenuByOutsideClick();
  });

  it("上一帧活动会话的增长不标未读（自家运行轮次防误标）；切换后非活动增长恢复可标", () => {
    // 承上帧：active=b 且 B 已增长（用户阅读中）。切到 A 后再给 B 增长帧——增长发生在 B 为
    // 上一帧活动会话期间 → 不标；随后 B 再次增长（帧间无活动变化）→ 标。
    const base = lastFrame()!.sessions;
    const t1 = base.map((s) => (s.id === "sess-b" ? { ...s, modifiedAt: s.modifiedAt + MIN } : s));
    pushFrame(t1, "sess-a"); // active a→B 增长（B=上一帧活动者）
    openMenu();
    const badge = document.getElementById("session-badge")!;
    expect(badge.classList.contains("session-badge-unread")).toBe(false); // 上一帧活动者增长不标
    const t2 = t1.map((s) => (s.id === "sess-b" ? { ...s, modifiedAt: s.modifiedAt + MIN } : s));
    pushFrame(t2, "sess-a"); // B 再次增长（两帧间 B 均非活动）→ 标未读（开态数据刷新重渲染）
    expect(badge.classList.contains("session-badge-unread")).toBe(true);
    closeMenuByOutsideClick();
  });
});

// ---------- ⑤ 点击切换（既有 switch_session 通道 + #46 吞并继承） ----------

describe("⑤ 点击发既有 switch_session 消息（宿主路由真实 bridge.switchSession）", () => {
  it("点击条目：未读即时清除 + 消息载荷 = 目标会话路径 + 真实桥派发 RPC；session_reset 权威承接 activeSessionId", async () => {
    // 前置：B 未读（承 ③ 末帧徽标态），active=a
    openMenu();
    const before = fake!.switchSessions.length;
    const bPath = sessionPathOf("sess-b");
    fake!.state.sessionId = "sess-b"; // 切换成功后 get_state 报告的权威会话 id
    itemByTitle("会话 B").click();
    // 点击即时：发既有 switch_session 消息 + 未读清除（切换即清除，意向即时生效）+ 面板收起
    expect(sent).toContainEqual({ kind: "switch_session", sessionPath: bPath });
    expect(menuEl().hidden).toBe(true);
    expect(document.activeElement === btn()).toBe(true); // 焦点归位触发钮
    await flushAsync();
    // 宿主路由既有通道：真实 PiBridge.switchSession → FakeRpcClient 派发一次
    expect(fake!.switchSessions.length).toBe(before + 1);
    expect(fake!.switchSessions.at(-1)).toBe(bPath);
    // 切换完成：bridge refreshState(true) → session_reset 权威 → 新帧 activeSessionId 承接
    expect(lastFrame()!.activeSessionId).toBe("sess-b");
    openMenu();
    expect(itemByTitle("会话 B").classList.contains("session-item-active")).toBe(true);
    closeMenuByOutsideClick();
    setRunState("idle");
  });

  it("#46 防重入继承：切换在途时重复点击零二次派发（桥 sessionOpInFlight 吞并，宿主零新增守卫）", async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    fake!.switchSessionGate = gate; // 在途窗口注入（piBridge.test.ts #46 同款机制）
    fake!.state.sessionId = "sess-a";
    const before = fake!.switchSessions.length;
    openMenu();
    itemByTitle("会话 A").click(); // 首次点击 → 派发并悬挂
    await flushAsync();
    expect(fake!.switchSessions.length).toBe(before + 1);
    openMenu();
    itemByTitle("会话 B").click(); // 在途重复点击 → 桥吞并（零二次派发）
    openMenu();
    itemByTitle("会话 A").click();
    await flushAsync();
    expect(fake!.switchSessions.length).toBe(before + 1); // 仍一次派发
    release();
    await flushAsync();
    expect(fake!.switchSessions.length).toBe(before + 1); // 吞并不补派（丢弃非排队）
    expect(lastFrame()!.activeSessionId).toBe("sess-a"); // 首次切换完成后的权威承接
    fake!.switchSessionGate = null;
  });

  it("点击失败路径：桥错误 → 宿主 guard 错误卡（既有通道行为）；不误清目标之外状态", async () => {
    const before = fake!.switchSessions.length;
    // 保持既有通道行为验证——直接向宿主发 switch_session 消息（QuickPick 同源路径）
    hostHandler?.({ kind: "switch_session", sessionPath: "/tmp/nonexistent-session.jsonl" });
    await flushAsync();
    expect(fake!.switchSessions.length).toBe(before + 1); // 宿主零守卫全量路由到桥
    expect(lastFrame()!.activeSessionId).toBe("sess-a"); // 桥 get_state 未变 → 推断值不动
  });
});

// ---------- ④ 键盘可达锚（#97 协议第五实例） ----------

describe("④ 键盘可达（CommandMenuState 第五实例：↑/↓ 环绕 / Enter 选中 / Esc 收起）", () => {
  it("开面板默认高亮首行 + 搜索框聚焦（批 P13 重锚：键盘链起点）；↓/↑ 首尾双向环绕（含新建入口行）", () => {
    openMenu();
    const highlight = (): HTMLElement | null => menuEl().querySelector(".session-item-highlight");
    expect(highlight()).toBe(items()[0]); // 开面板默认高亮首行（model-menu 同口径）
    // 【批 P13/#208 重锚】开面板焦点 = 搜索行输入框（model-menu 开即聚焦同口径；Esc 还焦触发器）
    const searchInput = document.getElementById("session-search-input") as HTMLInputElement;
    expect(document.activeElement === searchInput).toBe(true);
    expect(pressBtnKey("ArrowDown")).toBe(false); // preventDefault（箭头键让位菜单导航）
    expect(highlight()).toBe(items()[1]);
    pressBtnKey("ArrowDown");
    expect(highlight()).toBe(newRow()); // 会话行末 → 新建入口行（键盘序含动作行）
    pressBtnKey("ArrowDown");
    expect(highlight()).toBe(items()[0]); // 末项环绕回首项
    pressBtnKey("ArrowUp");
    expect(highlight()).toBe(newRow()); // 首项环绕回末项
    expect(document.activeElement === searchInput).toBe(true); // 键盘链不断链（搜索框焦点保持）
    closeMenuByOutsideClick();
  });

  it("Enter 选中派发（与行 click 同源单源）——高亮位即选中位，选中后收起 + 焦点归位会话钮", async () => {
    const before = fake!.switchSessions.length;
    fake!.state.sessionId = "sess-b"; // 切换成功后 get_state 报告的权威会话 id
    openMenu();
    pressBtnKey("Enter"); // 默认高亮首行（会话行）→ switch_session 与 click 同源
    expect(menuEl().hidden).toBe(true);
    expect(document.activeElement === btn()).toBe(true);
    expect(sent.at(-1)).toEqual({ kind: "switch_session", sessionPath: sessionPathOf("sess-b") });
    await flushAsync();
    expect(fake!.switchSessions.length).toBe(before + 1); // 真实桥派发（与 click 路径同源）
    setRunState("idle");
  });

  it("Esc 就地收起（#97 还焦触发器 + aria-expanded 回落）；外点收起；触发器点击开合切换不误关", () => {
    openMenu();
    expect(btn().getAttribute("aria-expanded")).toBe("true"); // 开态同步
    // 【批 P13/#208 重锚】触发器层 Esc（焦点在触发器形态——收起还焦显式归位；搜索框层 Esc 同焦终态见下）
    pressBtnKey("Escape");
    expect(menuEl().hidden).toBe(true);
    expect(btn().getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement === btn()).toBe(true); // #97：Esc 收起还焦触发器
    // 搜索框层 Esc 同链（开面板焦点在搜索框——键盘链主路径）
    openMenu();
    const searchInput = document.getElementById("session-search-input") as HTMLInputElement;
    searchInput.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    expect(menuEl().hidden).toBe(true);
    expect(document.activeElement === btn()).toBe(true); // 搜索框 Esc 还焦触发器（#97）
    // 外点收起（菜单与触发钮外任一点）
    openMenu();
    closeMenuByOutsideClick();
    expect(menuEl().hidden).toBe(true);
    // 触发钮点击 = 开合切换（contained，不触发外点误关）
    btn().click();
    expect(menuEl().hidden).toBe(false);
    btn().click();
    expect(menuEl().hidden).toBe(true);
    // 开态数据刷新：面板保持开（sessions_list 晚到重渲染——models_list 同构）
    openMenu();
    pushFrame(lastFrame()!.sessions, lastFrame()!.activeSessionId);
    expect(menuEl().hidden).toBe(false);
    expect(items().length).toBe(2);
    closeMenuByOutsideClick();
  });
});

// ---------- ⑦ 徽标点补偿（状态点可见性——不打开面板也能感知） ----------

describe("⑦ 会话钮徽标点：运行中/未读联动 + 计数入 aria-label", () => {
  it("空闲零运行零未读：徽标点隐藏 + aria-label 基线文案", () => {
    setRunState("idle");
    // 重建已知基线：首帧原始 mtime 重推（零增长 → 零未读；active=b 即 b 恒已读）
    const base = frames()[0].sessions;
    pushFrame(base, "sess-b");
    expect(badge().hidden).toBe(true);
    expect(btn().getAttribute("aria-label")).toBe("会话列表");
  });

  it("运行中：徽标点脉动类 + aria 计数「1 运行中」（run_state 翻转联动）", () => {
    setRunState("streaming");
    expect(badge().hidden).toBe(false);
    expect(badge().classList.contains("session-badge-running")).toBe(true);
    expect(btn().getAttribute("aria-label")).toBe("会话列表（1 运行中）");
    setRunState("idle");
    expect(badge().hidden).toBe(true);
    expect(btn().getAttribute("aria-label")).toBe("会话列表");
  });

  it("完成未读：徽标点实心类 + aria 计数「N 未读」（快照差分联动；切换即清除）", () => {
    const base = frames()[0].sessions;
    const aGrown = base.map((s) => (s.id === "sess-a" ? { ...s, modifiedAt: s.modifiedAt + MIN } : s));
    pushFrame(aGrown, "sess-b"); // A 增长 → 未读
    expect(badge().hidden).toBe(false);
    expect(badge().classList.contains("session-badge-unread")).toBe(true);
    expect(btn().getAttribute("aria-label")).toBe("会话列表（1 未读）");
    // 未读 + 运行并存：运行优先（单点脉动 + 双段 aria）
    setRunState("streaming");
    expect(badge().classList.contains("session-badge-running")).toBe(true);
    expect(btn().getAttribute("aria-label")).toBe("会话列表（1 运行中，1 未读）");
    // 切到 A：未读清除 → 仅运行段
    fake!.state.sessionId = "sess-a";
    pushFrame(aGrown, "sess-a");
    expect(btn().getAttribute("aria-label")).toBe("会话列表（1 运行中）");
    setRunState("idle");
    expect(badge().hidden).toBe(true);
    expect(btn().getAttribute("aria-label")).toBe("会话列表");
  });
});

// ---------- ⑧ 数据面零改动（watcher 实时更新 + QuickPick 通道 + 协议锚） ----------

describe("⑧ 数据源复用：外部创建/删除/重命名随目录 watcher 事件实时同步", () => {
  it("外部创建：目录 mtime 变化 → 既有 SessionFileWatcher 事件 → 全量重扫推送新条目（新会话不标未读）", async () => {
    const before = frames().length;
    writeSession("sess-c.jsonl", "sess-c", "会话 C", NOW - 3 * 60 * MIN); // 3 小时前（小时桶断言）
    await vi.advanceTimersByTimeAsync(2600); // 既有 SessionFileWatcher 默认 2500ms 轮询周期
    expect(frames().length).toBeGreaterThan(before);
    const frame = lastFrame()!;
    expect(frame.sessions.map((s) => s.title)).toEqual(["会话 B", "会话 A", "会话 C"]);
    openMenu();
    expect(itemByTitle("会话 C").querySelector(".session-item-count")!.textContent).toBe("1 条"); // 【批 P13/#208 重锚】trail 条数（次行相对时间随行形态重定退役）
    // 新会话首见 = 基线（无内容可读），不标未读（徽标面保持零未读）
    expect(document.getElementById("session-badge")!.hidden).toBe(true);
    closeMenuByOutsideClick();
  });

  it("外部删除：列表同步移除；未读集随离列清理（复登不残留）", async () => {
    // 前置：上例创建已同步入列表（去实时刷新变异下此处即红——删除断言不空转）
    expect(lastFrame()!.sessions.map((s) => s.title)).toContain("会话 C");
    fs.rmSync(sessionPathOf("sess-c"));
    await vi.advanceTimersByTimeAsync(2600);
    expect(lastFrame()!.sessions.map((s) => s.title)).not.toContain("会话 C");
    openMenu();
    expect(items().length).toBe(2);
    closeMenuByOutsideClick();
  });

  it("外部重命名（文件 mv）：列表同步新路径（后续点击切换走新路径）", async () => {
    fs.renameSync(sessionPathOf("sess-a"), path.join(sessionsDir(), "sess-a-renamed.jsonl"));
    await vi.advanceTimersByTimeAsync(2600);
    const a = lastFrame()!.sessions.find((s) => s.title === "会话 A")!;
    expect(a.path.endsWith("sess-a-renamed.jsonl")).toBe(true);
    // mtime 未变（rename 不触碰内容）→ 不误标未读
    openMenu();
    expect(document.getElementById("session-badge")!.classList.contains("session-badge-unread")).toBe(false); // mtime 未变不误标未读（徽标面）
    closeMenuByOutsideClick();
    fs.renameSync(path.join(sessionsDir(), "sess-a-renamed.jsonl"), sessionPathOf("sess-a"));
    await vi.advanceTimersByTimeAsync(2600);
  });
});

// ---------- ⑪ 新建入口行为面（殿后隔离：真实 new_session 改变宿主会话态） ----------

describe("⑪ 新建入口：面板内新建与 #btn-new 同源（既有 new_session 通道）", () => {
  it("行 click → newBtn 同源 click 路径（beginNewSessionFeedback + post new_session）+ 面板收起 + 还焦", async () => {
    const before = fake!.newSessions;
    sent.length = 0;
    openMenu();
    newRow().click();
    expect(sent).toContainEqual({ kind: "new_session" }); // 既有协议通道原样（btn-new 同源单源）
    expect(menuEl().hidden).toBe(true); // 选中即收起
    expect(document.activeElement === btn()).toBe(true); // 焦点归位会话钮
    await flushAsync();
    expect(fake!.newSessions).toBe(before + 1); // 真实桥派发（既有 host 路由原样）
  });

  it("键盘 Enter 选中新建入口（↑ 环绕至末项）——与行 click 同源派发", async () => {
    const before = fake!.newSessions;
    sent.length = 0;
    openMenu();
    pressBtnKey("ArrowUp"); // 高亮末项（新建入口行）
    pressBtnKey("Enter");
    expect(sent).toContainEqual({ kind: "new_session" }); // 键盘选中 = 与 click 路径同源
    expect(menuEl().hidden).toBe(true);
    await flushAsync();
    expect(fake!.newSessions).toBe(before + 1);
  });
});

describe("⑨ 协议零改动锚 + QuickPick 通道保留（FR-SESS 行为不变）", () => {
  it("sessions 协议三通道源码锚：messages.ts 成员 + 宿主路由分支 + 双向派发路径（零改动域）", () => {
    // 协议域（禁改面——存在性锚即零改动判据；【批 P8 重锚】#201 成员扩字段 sessionId 后
    // 单行形态转多行——正则容空白锚，语义零变化；session_activity 新成员属批 P8 授权扩容
    // ——TASK-096 §0 协议扩容声明在案，非零改动域破坏）
    const messagesSrc = read("src/panel/messages.ts");
    expect(messagesSrc).toMatch(/kind: "sessions_list";\s+sessionId\?: string;\s+sessions: SessionSidebarItem\[\];\s+activeSessionId: string \| null;/);
    expect(messagesSrc).toMatch(/kind: "switch_session";\s+sessionId\?: string;\s+sessionPath: string;/);
    expect(messagesSrc).toMatch(/kind: "new_session";\s+sessionId\?: string;/);
    // 宿主路由分支原样（chatPanel 写域仅模板——case 分支零改动；sessions_list 为宿主→webview
    // 单向推送非路由分支，锚 pushSessionsList 派发行）
    const chatPanelSrc = read("src/panel/chatPanel.ts");
    expect(chatPanelSrc).toContain('case "switch_session"');
    expect(chatPanelSrc).toContain('case "new_session"');
    expect(chatPanelSrc).toContain('this.post({ kind: "sessions_list", sessions, activeSessionId: this.activeSessionId });');
    // webview 既有派发路径原样（switch_session 行选中单源 + new_session 钮单源）
    // 【#113 重锚归因】switch_session 派发行随会话域纯搬运至 ./main/sessionsMenu.ts（路径替换式机械重锚，断言语义零放宽）；new_session 钮单源仍在 main.ts（newBtn 监听体）。
    const mainSrc = read("webview/main.ts");
    const sessionsMenuSrc = read("webview/main/sessionsMenu.ts");
    expect(sessionsMenuSrc).toContain('post({ kind: "switch_session", sessionPath: item.path })');
    expect(mainSrc).toContain('post({ kind: "new_session" });');
  });

  it("open_history 路由 + hostActions QuickPick 原样（源码锚）；sdysyhj.showHistory 命令保持可达", () => {
    expect(read("src/panel/chatPanel.ts")).toContain('case "open_history":');
    expect(read("src/panel/hostActions.ts")).toContain("showQuickPick");
    expect(read("src/panel/hostActions.ts")).toContain("await ctx.bridge.switchSession(picked.sessionPath);");
    expect(read("package.json")).toContain("sdysyhj.showHistory");
  });

  it("桥事件触发面在源（session_reset/session_name/external_change 三分支；run_state 不触发重扫）", () => {
    const src = read("src/panel/chatPanel.ts");
    expect(src).toContain('event.kind === "session_reset" || event.kind === "session_name" || event.kind === "external_change"');
    expect(src).not.toContain('"run_state" ||');
  });
});

// ---------- ⑩ CSS 契约（静态源断言；jsdom 无布局引擎，#D-10 同口径） ----------

describe("⑩ 头部下拉 CSS 契约（弹层家族规格 + 状态点 + 徽标 + 动效降级）", () => {
  const css = read("webview/styles/styles.css");
  /** 提取单条 CSS 规则块（选择器首次出现即目标规则）。 */
  function cssRule(selector: string): string {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const m = css.match(new RegExp(`${escaped}\\s*(?:,\\s*\\n[^{]*)?\\{[^}]*\\}`));
    return m ? m[0] : "";
  }

  it("【批 P13/#208 重锚】弹层几何：fixed ICB 同宽公式 + y=JS 内联（头部下 4px）+ Pendant 面板规格逐值 + 高 z 档", () => {
    const rule = cssRule(".sessions-menu");
    expect(rule).toMatch(/background:\s*var\(--sd-popover-bg\)/); // 家族底面保持
    expect(rule).toMatch(/box-shadow:\s*var\(--sd-shadow-popover\)/); // Pendant 实测独立档（0 18px 48px 26%）
    expect(rule).toMatch(/position:\s*fixed/); // ICB 同 containing block（与 #input-area 同公式构造面）
    expect(rule).toMatch(/width:\s*calc\(min\(100%,\s*var\(--sd-chat-max\)\)\s*-\s*24px\)/); // 同一公式字面
    expect(rule).toMatch(/max-height:\s*min\(360px,\s*calc\(100vh - 64px\)\)/);
    expect(rule).toMatch(/overscroll-behavior:\s*contain/);
    expect(rule).toMatch(/border-radius:\s*var\(--sd-radius-popover\)/); // 12px 档
    expect(rule).toMatch(/z-index:\s*40/); // 高 z 档（Pendant z-95 同义）
    // y 锚定机制：开面板 JS 测 #header rect.bottom + 4px（坑册①——y 位置入清单）
    const sessionsMenuSrc = read("webview/main/sessionsMenu.ts");
    expect(sessionsMenuSrc).toContain("Math.round(rect.bottom + 4)");
    // 锚定上下文在位：#header sticky 定位元素（positioned 祖先亲证）
    expect(cssRule("#header")).toMatch(/position:\s*sticky/);
  });

  it("行/状态点/分组/空态样式随迁移保持（密度值 + 选中态 + token 纪律）", () => {
    expect(cssRule(".session-item")).toMatch(/padding:\s*6px 10px/);
    expect(cssRule(".session-item:hover,\n.session-item-highlight")).toMatch(/background:\s*var\(--sd-selection-bg\)/);
    expect(cssRule(".session-item-active")).toMatch(/background:\s*var\(--sd-selection-bg\)/);
    expect(cssRule(".session-new-row")).toMatch(/border-top:\s*1px solid var\(--sd-border-subtle\)/);
    // token 纪律：下拉节零裸 --vscode- 直引零 hex 色值（阶段一收敛层口径）
    const section = css.slice(css.indexOf("会话头部下拉（Issue #86"));
    const executable = section.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(executable).not.toMatch(/--vscode-/);
    expect(executable).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it("【批 P13/#208 重锚】徽标点同色系 + 行内运行态 spinner（steps(36)）；门控（批 M4/156/157 口径保持——1.4s 收敛 token + reduce 块退役）", () => {
    // 行级状态点随行形态重定退役——运行态承载 = 行内 spinner + 徽标点脉动（同 keyframes 单源）
    const badgeRunning = (css.match(/\.session-badge-running\s*\{[^}]*\}/g) ?? []).join("\n");
    expect(css).toMatch(/\.session-item-running \.session-item-spin\s*\{[^}]*animation:\s*sd-spin var\(--sd-motion-spin-cycle\) steps\(36\) infinite/);
    expect(cssRule(".session-item-spin")).toMatch(/width:\s*9px/); // 9px spinner（Issue 208 明示）
    expect(css).toMatch(/animation:\s*session-dot-pulse var\(--sd-motion-pulse-cycle\)/);
    expect(css).toContain("--sd-motion-pulse-cycle: 1.4s"); // token 零漂移锚
    expect(css).toContain("@keyframes session-dot-pulse");
    expect(badgeRunning).toMatch(/background:\s*var\(--sd-warning\)/);
    expect(css.match(/@media \(prefers-reduced-motion: reduce\)/g) ?? []).toHaveLength(0); // reduce 块退役——门控 = 正向包裹缺位
  });
});

// ---------- ⑫ Issue #108：条目布局收口 + 两行卡式结构 + hover/级联复核 ----------

describe("⑫ Issue #108 条目布局收口 + 两行卡式结构（min 宽守卫族 + 参考对齐 + 级联复核）", () => {
  // 判据面 = 剥注释规则本体（P-10 变异 D 实证锚定：守卫字面若从注释取判据则删声明
  // 不红——min-width:0/overflow:hidden 实为注释文本命中，变异演练捕出后收敛为剥注释口径）。
  const cssRules = read("webview/styles/styles.css").replace(/\/\*[\s\S]*?\*\//g, "");
  /** 提取单条 CSS 规则块（剥注释后选择器首次出现即目标规则；layout-chain-guard 同口径）。 */
  function rule(selector: string): string {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const m = cssRules.match(new RegExp(`${escaped}\\s*\\{[^}]*\\}`));
    return m ? m[0] : "";
  }

  it("【批 P13/#208 重锚】Pendant 行形态锚：main（title-col[标题+工作区] + 步骤预览）+ trail（spinner+条数+✎）；✓/状态点/相对时间次行退役", () => {
    // 状态基线自定（不承前块 ambient 活动态）：首帧数据 + active=sess-b（⑤/⑪ 切换后复位）
    pushFrame(frames()[0].sessions, "sess-b");
    openMenu();
    const b = itemByTitle("会话 B");
    // 行级两子（main 主列 + trail 行尾）；main 列两件（title-col + step）——Issue 208 形态
    expect([...b.children].map((c) => c.className.split(" ")[0])).toEqual(["session-item-main", "session-item-trail"]);
    const main = b.querySelector(".session-item-main")!;
    expect([...main.children].map((c) => c.className)).toEqual(["session-item-title-col", "session-item-step"]);
    // 标题列：会话名 + 工作区次行（config.workspaceLabel 档）
    const titleCol = main.querySelector(".session-item-title-col")!;
    expect(titleCol.querySelector(".session-item-title")!.textContent).toBe("会话 B");
    expect(titleCol.querySelector(".session-item-ws")!.textContent).toBe(path.basename(workDir)); // basename 档（config.workspaceLabel 捕获）
    // 步骤预览行（末条 user 消息文本——fixture 首条）
    expect(main.querySelector(".session-item-step")!.textContent).toBe("首条 会话 B");
    // trail：spinner + 条数 + 行内 ✎（悬停显现）
    const trail = b.querySelector(".session-item-trail")!;
    expect(trail.querySelector(".session-item-spin")).not.toBeNull();
    expect(trail.querySelector(".session-item-count")!.textContent).toBe("1 条");
    expect(trail.querySelector(".session-item-rename")!.getAttribute("role")).toBe("button");
    // 当前态承载 = 选中底类（✓ 勾选随行形态重定退役）
    expect(b.classList.contains("session-item-active")).toBe(true);
    const a = itemByTitle("会话 A");
    expect(a.classList.contains("session-item-active")).toBe(false);
    closeMenuByOutsideClick();
  });

  it("min 宽守卫族锚（批 P13 重锚：行/主列/标题列/工作区/步骤预览五级收口——jsdom 布局盲区静态兜底）", () => {
    // 行级：min-width:0 + overflow:hidden（长内容撞不开行盒）
    const item = rule(".session-item");
    expect(item).toMatch(/min-width:\s*0/);
    expect(item).toMatch(/overflow:\s*hidden/);
    // 主列：min-width:0 + overflow:hidden（title-col/step 溢出面归零）
    const main = rule(".session-item-main");
    expect(main).toMatch(/min-width:\s*0/);
    expect(main).toMatch(/overflow:\s*hidden/);
    // 标题列容器：flex:1 + min-width:0（列内收口）
    const titleCol = rule(".session-item-title-col");
    expect(titleCol).toMatch(/flex:\s*1/);
    expect(titleCol).toMatch(/min-width:\s*0/);
    // 标题：min-width:0 + 截断三件套（长会话名 ellipsis——长名溢出静态锚）
    const title = rule(".session-item-title");
    expect(title).toMatch(/min-width:\s*0/);
    expect(title).toMatch(/overflow:\s*hidden/);
    expect(title).toMatch(/text-overflow:\s*ellipsis/);
    expect(title).toMatch(/white-space:\s*nowrap/);
    // 工作区/步骤预览行：截断双件（超长不撞行）+ 步骤预览缩进 15px（Issue 208 明示）
    expect(rule(".session-item-ws")).toMatch(/text-overflow:\s*ellipsis/);
    const step = rule(".session-item-step");
    expect(step).toMatch(/text-overflow:\s*ellipsis/);
    expect(step).toMatch(/padding-inline-start:\s*15px/);
  });

  it("【批 P13/#208 重锚】行间分隔线退役（Pendant 实测：组内行零分隔线）+ 分组间分层（margin+padding 5px）+ 新建入口分隔位保持", () => {
    // 行间分隔线形态退役（负锚：规则零定义——回潮即红）
    expect(cssRules).not.toMatch(/\.session-item \+ \.session-item\s*\{/);
    // 分组间分层（.sessions-menu-group + .sessions-menu-group）
    const group = cssRules.match(/\.sessions-menu-group \+ \.sessions-menu-group\s*\{[^}]*\}/) ?? [""];
    expect(group[0]).toMatch(/margin-top:\s*5px/);
    expect(group[0]).toMatch(/padding-top:\s*5px/);
    // 新建入口自带分隔位（殿后动作行——同值域收敛不叠加）
    expect(rule(".session-new-row")).toMatch(/border-top:\s*1px solid var\(--sd-border-subtle\)/);
  });

  it("hover/键盘高亮级联复核（Issue 108 方案 4）：合并块同域同档（:hover 与 .session-item-highlight 顺序敏感防级联错乱）", () => {
    const merged = cssRules.match(/\.session-item:hover,\s*\n\.session-item-highlight\s*\{[^}]*\}/) ?? [""];
    expect(merged[0]).toMatch(/background:\s*var\(--sd-selection-bg\)/);
    expect(merged[0]).toMatch(/color:\s*var\(--sd-selection-fg\)/);
    // 零分裂块（合并写法保持——分号分裂即红；剥注释面判据）
    expect(cssRules).not.toMatch(/\.session-item-highlight\s*\{[^}]*\}[^{]*\.session-item:hover/);
  });

  it("【批 P13/#208 重锚】行级状态点族退役（负锚）+ 徽标点色系保持（#86 交付面零回退：运行脉动 --sd-warning / 未读实心 --sd-accent）", () => {
    // 行级状态点随行形态重定退役（规则零定义——回潮即红；运行态承载 = 行内 spinner）
    expect(cssRules).not.toMatch(/\.session-dot\s*\{/);
    expect(cssRules).not.toMatch(/\.session-dot-running\s*\{/);
    expect(cssRules).not.toMatch(/\.session-dot-unread\s*\{/);
    // 徽标点（触发器行）色系保持
    expect((cssRules.match(/\.session-badge-running\s*\{[^}]*\}/g) ?? []).join("\n")).toMatch(/background:\s*var\(--sd-warning\)/);
    expect(rule(".session-badge")).toMatch(/background:\s*var\(--sd-accent\)/);
  });

  it("【批 P13/#208 重锚】弹层锚定面复核：#header 直挂殿后位（fixed ICB 几何——.header-actions 锚随 ☰ 退役）+ #header 定位上下文在位（坑册①）", () => {
    expect(rule("#header")).toMatch(/position:\s*sticky/); // 定位元素在位（y 测量锚定上下文）
    openMenu();
    expect(menuEl().parentElement!.id).toBe("header");
    expect(menuEl()!.parentElement!.lastElementChild).toBe(menuEl()); // 殿后位保持（① 同锚复证）
    closeMenuByOutsideClick();
  });

  it("【批 P13/#208 重锚】trail 条数 + 步骤预览守卫：0 条如实呈现（零杜撰）；步骤预览缺省不造行（字段降级路径）", () => {
    const base = frames()[0].sessions; // 原始首帧（A/B 各 1 条）
    pushFrame(base.map((s) => ({ ...s, messageCount: 0 })), "sess-b"); // 计数清零帧
    openMenu();
    expect(itemByTitle("会话 A").querySelector(".session-item-count")!.textContent).toBe("0 条"); // 0 条如实（无消息段面）
    closeMenuByOutsideClick();
    // 步骤预览缺省（字段省略——降级路径）：行内不造空行
    pushFrame(base.map((s) => ({ ...s, stepPreview: undefined })), "sess-b");
    openMenu();
    expect(itemByTitle("会话 A").querySelector(".session-item-step")).toBeNull(); // 缺省不造行
    pushFrame(base, "sess-b"); // 复位（后续块不承污染）
    closeMenuByOutsideClick();
  });
});

// ---------- ⑬ Issue #119：图标钮几何规则命中面收窄（后代 → 子组合器） ----------

describe("⑬ Issue #119 选择器命中面（.session-item 行钮被 .header-actions button 后代形态波及的根因修）", () => {
  // 判据面 = 剥注释规则本体（⑫ 同口径——注释性提及不入判据，P-10 变异 D 实证锚定）
  const cssRules = read("webview/styles/styles.css").replace(/\/\*[\s\S]*?\*\//g, "");
  /** 提取单条 CSS 规则块（剥注释后选择器首次出现即目标规则；⑫ 同口径）。 */
  function rule(selector: string): string {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const m = cssRules.match(new RegExp(`${escaped}\\s*\\{[^}]*\\}`));
    return m ? m[0] : "";
  }

  it("静态面：几何/hover 规则 = 子组合器 .header-actions > button（后代字面独立规则块清零；行钮几何自声明在位）", () => {
    const geometry = rule(".header-actions > button");
    expect(geometry, ".header-actions > button 规则缺失").not.toBe("");
    expect(geometry).toMatch(/display:\s*grid/);
    // 【批 M4/#161 重锚】28×28 字面 → 字号派生档 --sd-ctl-h（round(13px × 2.15) = 28px 零漂移）。
    expect(geometry).toMatch(/width:\s*var\(--sd-ctl-h\)/);
    expect(geometry).toMatch(/height:\s*var\(--sd-ctl-h\)/);
    expect(geometry).toMatch(/padding:\s*0/);
    expect(rule(".header-actions > button:hover")).toMatch(/background:\s*var\(--sd-hover-fill\)/);
    // 负锚（修复前几何根因面）：后代形态独立规则块零命中（0,1,1 特异性波及 .session-item 行钮
    // 0,1.0——grid/28×28/padding:0 压塌 flex/width:100%/6px 10px；交互族合并块为逗号形态不入此正则）
    expect(cssRules).not.toMatch(/\.header-actions button\s*\{/);
    // 负锚（修复前 hover 根因面）：后代 hover 形态零命中（0,2,1 覆盖 .session-item:hover 选中态）
    expect(cssRules).not.toMatch(/\.header-actions button:hover\s*\{/);
    // 修复受益面在位：行钮几何自声明（被压塌三件套复原判据——几何归 .session-item 域）
    const item = rule(".session-item");
    expect(item).toMatch(/display:\s*flex/);
    expect(item).toMatch(/width:\s*100%/);
    expect(item).toMatch(/padding:\s*6px 10px/);
  });

  it("挂载 DOM 命中面：> 组合器恒三图标钮；开态行钮 = 后代非子钮（修复前 .header-actions button 几何规则即以此面波及行钮）", () => {
    pushFrame(frames()[0].sessions, "sess-b"); // 状态基线自定（不承前块 ambient 活动态）
    openMenu();
    expect(items().length).toBe(2); // 行钮在位（弹层内——不在 .header-actions 域，几何隔离面）
    // 【批 P13/#208 重锚】两图标钮（☰ 退役）；弹层迁 #header 直挂——行钮脱离 .header-actions 后代域
    const childButtons = [...document.querySelectorAll(".header-actions > button")];
    expect(childButtons.map((b) => b.id)).toEqual(["btn-new", "btn-settings"]);
    const descendantButtons = [...document.querySelectorAll(".header-actions button")];
    expect(descendantButtons.length).toBe(childButtons.length); // 后代面 = 子面（弹层出域——#119 波及面根因不复存）
    closeMenuByOutsideClick();
  });
});
