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

const btn = (): HTMLButtonElement => document.getElementById("btn-sessions") as HTMLButtonElement;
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

  it("头部会话钮：aria-haspopup/aria-expanded + SVG 列表形 + 徽标点 span；三钮同排（会话/新建/设置序）", () => {
    const button = btn();
    expect(button.getAttribute("aria-haspopup")).toBe("listbox");
    expect(button.getAttribute("aria-expanded")).toBe("false"); // 收态
    expect(button.getAttribute("aria-label")).toBe("会话列表");
    const svg = button.querySelector("svg")!;
    expect(svg.getAttribute("viewBox")).toBe("0 0 16 16");
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(button.querySelector(".session-badge")).not.toBeNull(); // 徽标点（补偿面结构锚）
    const buttons = [...document.querySelectorAll(".header-actions button")];
    expect(buttons.map((b) => b.id)).toEqual(["btn-sessions", "btn-new", "btn-settings"]);
  });

  it("会话面板：容器降 presentation + hidden 初值 + 弹层殿后挂 .header-actions 末位（#183 U-12-4；语义真体 = 开面内层 listbox——model-menu 同口径）", () => {
    const menu = menuEl();
    // 【批 O2/#183 重锚】模板 role=listbox 容器直持组头/空态注记等非 option 子元素 → 容器降
    // presentation（aria-label 摘除防冲突解算回退）+ 渲染期重建内层 listbox（label 随迁）。
    expect(menu.getAttribute("role")).toBe("presentation");
    expect(menu.getAttribute("aria-label")).toBeNull(); // label 随迁内层（打开面断言见 ②）
    expect(menu.hidden).toBe(true);
    expect(menu.parentElement?.className).toBe("header-actions");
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
    expect(Object.keys(b).sort()).toEqual(["id", "messageCount", "modifiedAt", "path", "title"]);
  });

  it("activeSessionId = 启动续接最近会话推断（FR-SESS-03）；行 = 名称+相对时间+状态点；当前态勾选（【#108 重锚】次行 = 相对时间 + 消息数）", () => {
    expect(lastFrame()!.activeSessionId).toBe("sess-b");
    openMenu();
    expect(items().length).toBe(2);
    const b = itemByTitle("会话 B");
    expect(b.classList.contains("session-item-active")).toBe(true);
    expect(b.getAttribute("aria-selected")).toBe("true");
    expect(b.querySelector(".model-item-check")?.textContent).toBe("✓"); // 当前态勾选（model-menu 家族标记）
    expect(b.querySelector(".session-item-meta")!.textContent).toBe("2 分钟前 · 1 条消息"); // 【#108 重锚】次行补消息数（fixture 1 条 user 消息）
    expect(b.querySelector(".session-dot")).not.toBeNull();
    const a = itemByTitle("会话 A");
    expect(a.getAttribute("aria-selected")).toBe("false");
    expect(a.querySelector(".model-item-check")).toBeNull();
    expect(a.querySelector(".session-item-meta")!.textContent).toBe("6 分钟前 · 1 条消息"); // 【#108 重锚】
    // 首帧基线：不整列标未读（无 session-dot-unread）
    expect(menuEl().querySelector(".session-dot-unread")).toBeNull();
    closeMenuByOutsideClick();
  });

  it("新建入口殿后：分隔位 + 「新建会话」行结构（点击行为面见 ⑩ 末批——真实 new_session 会改变宿主会话态，殿后隔离状态污染）", () => {
    openMenu();
    const row = newRow();
    expect(row.textContent).toContain("新建会话");
    expect(row.getAttribute("role")).toBe("option");
    // 【批 O2/#183 重锚】殿后位随容器降 presentation 重锚：新建入口 = 内层 listbox 末位 option
    //（容器末子 = 内层 listbox 本体——display:contents 布局透明，视觉殿后位不变）。
    const list = menuEl()!.lastElementChild as HTMLElement;
    expect(list.getAttribute("role")).toBe("listbox"); // 语义真体（label 随迁）
    expect(list.getAttribute("aria-label")).toBe("历史会话");
    expect(list.lastElementChild).toBe(row); // 殿后位（listbox 末位 option）
    closeMenuByOutsideClick();
  });
});

// ---------- ③ 状态点语义（完整迁移） ----------

describe("③ 状态点：运行中=脉动 / 完成未读=实心（切换即清除）", () => {
  it("运行中：当前会话 + 运行态 → 脉动点 + 「运行中」置顶分组（非首位条目重排置顶）", () => {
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
    expect(first.querySelector(".session-dot")!.classList.contains("session-dot-running")).toBe(true);
    expect(first.querySelector(".session-dot")!.classList.contains("session-dot-unread")).toBe(false);
    // 回 idle：脉动点与分组消失
    setRunState("idle");
    expect(menuEl().querySelector(".session-group-label")).toBeNull();
    expect(items()[0].querySelector(".session-dot")!.classList.contains("session-dot-running")).toBe(false);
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
    expect(itemByTitle("会话 A").querySelector(".session-dot")!.classList.contains("session-dot-unread")).toBe(true);
    expect(itemByTitle("会话 B").querySelector(".session-dot")!.classList.contains("session-dot-unread")).toBe(false);
    closeMenuByOutsideClick();
  });

  it("上一帧活动会话的增长不标未读（自家运行轮次防误标）；切换后非活动增长恢复可标", () => {
    // 承上帧：active=b 且 B 已增长（用户阅读中）。切到 A 后再给 B 增长帧——增长发生在 B 为
    // 上一帧活动会话期间 → 不标；随后 B 再次增长（帧间无活动变化）→ 标。
    const base = lastFrame()!.sessions;
    const t1 = base.map((s) => (s.id === "sess-b" ? { ...s, modifiedAt: s.modifiedAt + MIN } : s));
    pushFrame(t1, "sess-a"); // active a→B 增长（B=上一帧活动者）
    openMenu();
    expect(itemByTitle("会话 B").querySelector(".session-dot")!.classList.contains("session-dot-unread")).toBe(false);
    const t2 = t1.map((s) => (s.id === "sess-b" ? { ...s, modifiedAt: s.modifiedAt + MIN } : s));
    pushFrame(t2, "sess-a"); // B 再次增长（两帧间 B 均非活动）→ 标未读（开态数据刷新重渲染）
    expect(itemByTitle("会话 B").querySelector(".session-dot")!.classList.contains("session-dot-unread")).toBe(true);
    closeMenuByOutsideClick();
  });
});

// ---------- ⑤ 点击切换（既有 switch_session 通道 + #46 吞并继承） ----------

describe("⑤ 点击发既有 switch_session 消息（宿主路由真实 bridge.switchSession）", () => {
  it("点击条目：未读即时清除 + 消息载荷 = 目标会话路径 + 真实桥派发 RPC；session_reset 权威承接 activeSessionId", async () => {
    // 前置：B 未读（承 ③ 末帧），active=a
    openMenu();
    expect(itemByTitle("会话 B").querySelector(".session-dot")!.classList.contains("session-dot-unread")).toBe(true);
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
  it("开面板默认高亮首行；↓/↑ 首尾双向环绕（含新建入口行）；焦点保持触发钮（键盘链不断链）", () => {
    openMenu();
    const highlight = (): HTMLElement | null => menuEl().querySelector(".session-item-highlight");
    expect(highlight()).toBe(items()[0]); // 开面板默认高亮首行（model-menu 同口径）
    expect(pressBtnKey("ArrowDown")).toBe(false); // preventDefault（箭头键让位菜单导航）
    expect(highlight()).toBe(items()[1]);
    pressBtnKey("ArrowDown");
    expect(highlight()).toBe(newRow()); // 会话行末 → 新建入口行（键盘序含动作行）
    pressBtnKey("ArrowDown");
    expect(highlight()).toBe(items()[0]); // 末项环绕回首项
    pressBtnKey("ArrowUp");
    expect(highlight()).toBe(newRow()); // 首项环绕回末项
    expect(document.activeElement === btn()).toBe(true); // 焦点保持触发钮（键盘链起点）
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

  it("Esc 就地收起（焦点保持触发钮 + aria-expanded 回落）；外点收起；触发钮点击开合切换不误关", () => {
    openMenu();
    expect(btn().getAttribute("aria-expanded")).toBe("true"); // 开态同步
    pressBtnKey("Escape");
    expect(menuEl().hidden).toBe(true);
    expect(btn().getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement === btn()).toBe(true); // 焦点原在触发钮——收起零迁移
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
    expect(itemByTitle("会话 C").querySelector(".session-item-meta")!.textContent).toBe("3 小时前 · 1 条消息"); // 【#108 重锚】
    // 新会话首见 = 基线（无内容可读），不标未读
    expect(itemByTitle("会话 C").querySelector(".session-dot")!.classList.contains("session-dot-unread")).toBe(false);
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
    expect(itemByTitle("会话 A").querySelector(".session-dot")!.classList.contains("session-dot-unread")).toBe(false);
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

  it("弹层家族第五成员：--sd-popover-bg 实色 + --sd-shadow 投影 + 头部向下锚 top calc(100%+4px) + z-index 20", () => {
    const rule = cssRule(".sessions-menu");
    expect(rule).toMatch(/background:\s*var\(--sd-popover-bg\)/);
    expect(rule).toMatch(/box-shadow:\s*var\(--sd-shadow\)/);
    expect(rule).toMatch(/top:\s*calc\(100% \+ 4px\)/); // 头部向下锚定（底部弹层 bottom 锚镜像变体）
    expect(rule).toMatch(/z-index:\s*20/);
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

  it("状态点：运行中脉动（--sd-warning + pulse token 动画）/ 完成未读实心（--sd-accent）；徽标点同色系；门控（【批 M4/#156/#157 重锚】1.4s 收敛 token + reduce 块退役）", () => {
    // 严格单选择器规则形态（主规则；正向包裹为逐选择器独立块——.usage-bar-fill
    // 并集锚同口径的镜像：主规则唯一命中）
    const dotRunning = (css.match(/\.session-dot-running\s*\{[^}]*\}/g) ?? []).join("\n");
    const badgeRunning = (css.match(/\.session-badge-running\s*\{[^}]*\}/g) ?? []).join("\n");
    expect(dotRunning).toMatch(/background:\s*var\(--sd-warning\)/);
    expect(css).toMatch(/animation:\s*session-dot-pulse var\(--sd-motion-pulse-cycle\)/);
    expect(css).toContain("--sd-motion-pulse-cycle: 1.4s"); // token 零漂移锚
    expect(css).toContain("@keyframes session-dot-pulse");
    expect(cssRule(".session-dot-unread")).toMatch(/background:\s*var\(--sd-accent\)/);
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

  it("两行卡式结构锚（参考对齐）：主行 = 状态点 + 会话名 + 当前 ✓ 同行；次行 = 相对时间 + 消息数", () => {
    // 状态基线自定（不承前块 ambient 活动态）：首帧数据 + active=sess-b（⑤/⑪ 切换后复位）
    pushFrame(frames()[0].sessions, "sess-b");
    openMenu();
    const b = itemByTitle("会话 B");
    // 行级两子（dot + main 列）；main 列两行（title-row + meta）——结构升级点
    expect([...b.children].map((c) => c.className.split(" ")[0])).toEqual(["session-dot", "session-item-main"]);
    const main = b.querySelector(".session-item-main")!;
    expect([...main.children].map((c) => c.className)).toEqual(["session-item-title-row", "session-item-meta"]);
    // 主行：会话名 + 当前 ✓ 同行（✓ 不再行级居中跨两行——随主行右侧）
    const titleRow = main.querySelector(".session-item-title-row")!;
    expect(titleRow.querySelector(".session-item-title")!.textContent).toBe("会话 B");
    expect(titleRow.querySelector(".model-item-check")!.textContent).toBe("✓");
    // 次行：相对时间 + 消息数 muted 小字
    expect(main.querySelector(".session-item-meta")!.textContent).toBe("2 分钟前 · 1 条消息");
    // 非当前条目：主行零 ✓（勾选仅当前态）
    const a = itemByTitle("会话 A");
    expect(a.querySelector(".session-item-title-row")!.querySelector(".model-item-check")).toBeNull();
    closeMenuByOutsideClick();
  });

  it("min 宽守卫族锚（Issue 108 方案 1——105 双轴守卫同款纪律；jsdom 布局盲区静态兜底）：行/列/主行/次行四级收口", () => {
    // 行级：min-width:0 + overflow:hidden（长内容撞不开行盒）
    const item = rule(".session-item");
    expect(item).toMatch(/min-width:\s*0/);
    expect(item).toMatch(/overflow:\s*hidden/);
    // 列级：min-width:0 + overflow:hidden（title/meta 溢出面归零）
    const main = rule(".session-item-main");
    expect(main).toMatch(/min-width:\s*0/);
    expect(main).toMatch(/overflow:\s*hidden/);
    // 主行容器：min-width:0（行内 flex 收口）
    expect(rule(".session-item-title-row")).toMatch(/min-width:\s*0/);
    // 主行名列：flex:1 + min-width:0 + 截断三件套（长会话名 ellipsis——长名溢出静态锚）
    const title = rule(".session-item-title");
    expect(title).toMatch(/flex:\s*1/);
    expect(title).toMatch(/min-width:\s*0/);
    expect(title).toMatch(/overflow:\s*hidden/);
    expect(title).toMatch(/text-overflow:\s*ellipsis/);
    expect(title).toMatch(/white-space:\s*nowrap/);
    // 次行：截断双件（相对时间 + 消息数超长不撞行）
    const meta = rule(".session-item-meta");
    expect(meta).toMatch(/overflow:\s*hidden/);
    expect(meta).toMatch(/text-overflow:\s*ellipsis/);
  });

  it("条目间分隔线锚（两行卡式视觉分层）：.session-item + .session-item border-top --sd-border-subtle", () => {
    const sep = cssRules.match(/\.session-item \+ \.session-item\s*\{[^}]*\}/) ?? [""];
    expect(sep[0]).toMatch(/border-top:\s*1px solid var\(--sd-border-subtle\)/);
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

  it("状态点对齐归族锚（与工具卡状态色系统一——同行首行文字带）：align-self flex-start + 光学居中 margin-top", () => {
    const dot = rule(".session-dot");
    expect(dot).toMatch(/align-self:\s*flex-start/);
    expect(dot).toMatch(/margin-top:\s*5px/);
    // 既有语义保持（#86 交付面零回退）：运行脉动 --sd-warning / 未读实心 --sd-accent
    expect((cssRules.match(/\.session-dot-running\s*\{[^}]*\}/g) ?? []).join("\n")).toMatch(/background:\s*var\(--sd-warning\)/);
    expect(rule(".session-dot-unread")).toMatch(/background:\s*var\(--sd-accent\)/);
  });

  it("弹层定位祖先联动复核（Issue 108 根因 2——同源① 头部列化后 containing block 不变）：.header-actions 保持 position:relative 且弹层仍殿后挂其内", () => {
    expect(rule(".header-actions")).toMatch(/position:\s*relative/);
    openMenu();
    expect(menuEl().parentElement?.className).toBe("header-actions");
    expect(menuEl()!.parentElement!.lastElementChild).toBe(menuEl()); // 殿后位保持（① 同锚复证）
    closeMenuByOutsideClick();
  });

  it("次行消息数守卫：0 条消息不杜撰段（时间独占次行）；正数条目随首帧计数入行", () => {
    const base = frames()[0].sessions; // 原始首帧（A=6 分钟前 / B=2 分钟前，各 1 条）
    pushFrame(base.map((s) => ({ ...s, messageCount: 0 })), "sess-b"); // 计数清零帧
    openMenu();
    expect(itemByTitle("会话 A").querySelector(".session-item-meta")!.textContent).toBe("6 分钟前"); // 0 条无段
    pushFrame(base, "sess-b"); // 复位（后续块不承污染）
    openMenu();
    expect(itemByTitle("会话 B").querySelector(".session-item-meta")!.textContent).toBe("2 分钟前 · 1 条消息");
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
    expect(items().length).toBe(2); // 行钮在位（后代面真实存在——回归前提）
    const childButtons = [...document.querySelectorAll(".header-actions > button")];
    expect(childButtons.map((b) => b.id)).toEqual(["btn-sessions", "btn-new", "btn-settings"]);
    // 后代面 ⊃ 子面：三图标钮 + 两会话行 + 新建入口行（后代形态规则若复活即以此 6 钮命中）
    const descendantButtons = [...document.querySelectorAll(".header-actions button")];
    expect(descendantButtons.length).toBe(childButtons.length + items().length + 1);
    expect(descendantButtons.filter((b) => b.classList.contains("session-item")).length).toBe(3);
    closeMenuByOutsideClick();
  });
});
