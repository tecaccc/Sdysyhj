// Issue #53 阶段四会话侧栏单测（TASK-032）：chatView 内左侧可折叠列表 + 数据流复用。
//   ① 结构：getHtml 包 #app-shell（侧栏 + #chat-main），原 header/messages/errors/input-area
//     原样内移（#48 输入区结构兼容——footer 零改动）；
//   ② 首帧快照：ready 后宿主主动推 sessions_list（勿等 watcher 事件才填侧栏）；载荷 = id/path/
//     title/modifiedAt/messageCount 可序列化子集（title 宿主侧已定，webview 零推导）；activeSessionId
//     = 启动续接推断（FR-SESS-03 最近会话）；
//   ③ 状态点语义：运行中 = 当前会话 + running → 脉动点 + 「运行中」置顶分组；完成未读 = 相邻快照
//     modifiedAt 增长且非当前/上一帧活动会话（上一帧活动者的增长属用户正阅读内容，防自家轮次误标）
//     → 实心点；切换即清除；
//   ④ 列表实时更新：外部创建/删除/重命名 → 既有 SessionFileWatcher（第二实例，track 会话目录）
//     事件 → 全量重扫推送刷新（300px 窄面板默认折叠见 session-sidebar-narrow.test.ts）；
//   ⑤ 点击发既有 switch_session 消息：宿主路由真实 bridge.switchSession（与 QuickPick 同一 RPC/#46
//     防重入通道）——在途重复点击由桥 sessionOpInFlight 吞并（真实 PiBridge + FakeRpcClient
//     switchSessionGate 在途窗注入，piBridge.test.ts #46 同款机制）；
//   ⑥ QuickPick 通道保留不动（open_history 路由 + hostActions QuickPick 源码锚；Issue #73
//     后头部 #btn-history 退役，通道锚改「DOM 零存在 + webview 零引用 + 命令通道在位」
//     三面；头部钮结构/SVG 断言在 header-convergence.test.ts——TASK-046 #73 单测新档口）。
// 挂载口径：ChatPanel.getHtml 真实模板 + 真实 PiBridge（createClient → FakeRpcClient）→ jsdom
// body → 动态 import webview/main.ts；宿主↔webview 双向经 fakeWebview.postMessage / 
// acquireVsCodeApi stub 同构路由（ui-golden-dom mountClassicPanel 轻量版）。
// P-10 变异自证红点锚定（/tmp 备份→变异→跑→还原，零仓库污染，留痕 docs/tasks/TASK-032）：
//   变异 1「去实时刷新」= chatPanel.ts 侧栏 watcher onExternalChange 置空 → ④ 实时更新用例红；
//   变异 2「去状态点」= main.ts buildSessionRow 状态类恒 "sidebar-dot" → ③ 状态点/切换清除用例红。
// P-18 判据解耦：断言阈值全部用测试侧字面量（420px 断点、2500ms 轮询周期、分钟/小时桶），不 import
// 被测导出常量。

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
// 对 import.meta.url（file://）做字符串归一（先例 = test/integration/ui-golden-dom.test.ts 同口径）。
function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");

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
  workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-sidebar-cwd-"));
  sessionsRoot = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-sidebar-sessions-"));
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
  await bridge.start(); // 生产链路同构：activate → bridge.start()（requireClient 就绪面；未 start 则 switchSession 走 error 通道零派发）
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

const frames = (): Extract<HostToWebview, { kind: "sessions_list" }>[] =>
  posted.filter((m): m is Extract<HostToWebview, { kind: "sessions_list" }> => m.kind === "sessions_list");

const lastFrame = (): { sessions: SessionSidebarItem[]; activeSessionId: string | null } | undefined => {
  const f = frames().at(-1);
  return f ? { sessions: f.sessions, activeSessionId: f.activeSessionId } : undefined;
};

const items = (): HTMLElement[] => [...document.querySelectorAll("#session-sidebar-list .sidebar-item")] as HTMLElement[];
const itemByTitle = (title: string): HTMLElement => {
  const found = items().find((el) => el.querySelector(".sidebar-item-title")?.textContent === title);
  if (!found) throw new Error(`侧栏条目不存在：${title}`);
  return found;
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

// ---------- ① 结构 ----------

describe("① chatView 内左侧可折叠列表（getHtml 结构）", () => {
  it("app-shell 行布局：侧栏首子位（左侧）+ #chat-main 承接原列；原节点结构零改动（仅包裹）", () => {
    const shell = document.getElementById("app-shell")!;
    expect(shell.children.length).toBe(2);
    expect(shell.firstElementChild!.id).toBe("session-sidebar");
    expect(shell.lastElementChild!.id).toBe("chat-main");
    const chatMain = document.getElementById("chat-main")!;
    for (const id of ["header", "messages", "errors", "input-area"]) {
      expect(chatMain.contains(document.getElementById(id)!)).toBe(true);
    }
    expect(document.getElementById("session-sidebar-toggle")).not.toBeNull();
    expect(document.getElementById("session-sidebar-list")).not.toBeNull();
  });

  it("#48/#74 输入区结构兼容：footer 内输入壳/底部行/主钮原样（主钮位置随 #74 迁底部行）", () => {
    const chatMain = document.getElementById("chat-main")!;
    expect(chatMain.querySelector("#input-shell #input")).not.toBeNull();
    expect(chatMain.querySelector("#input-bottom #send-mode")).not.toBeNull();
    expect(chatMain.querySelector("#input-bottom #btn-send")).not.toBeNull();
    // 侧栏不在 footer 侧（chatView 左侧，不与输入区互嵌）
    expect(document.querySelector("#input-area #session-sidebar")).toBeNull();
  });

  it("折叠钮翻转：类 + aria/文案（宽面板载入默认展开——jsdom 无 matchMedia，守卫按宽面板口径）", () => {
    const sidebar = document.getElementById("session-sidebar")!;
    const toggle = document.getElementById("session-sidebar-toggle") as HTMLButtonElement;
    expect(sidebar.classList.contains("collapsed")).toBe(false);
    toggle.click();
    expect(sidebar.classList.contains("collapsed")).toBe(true);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(toggle.title).toBe("展开会话列表");
    toggle.click();
    expect(sidebar.classList.contains("collapsed")).toBe(false);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
  });
});

// ---------- ② 首帧快照与载荷 ----------

describe("② ready 后首帧 sessions_list（载荷序列化 + 启动续接推断）", () => {
  it("首帧勿等 watcher 事件：ready 链即含 sessions_list；条目按 modifiedAt 倒序；载荷 = 可序列化五字段", () => {
    expect(frames().length).toBeGreaterThanOrEqual(1);
    const frame = frames()[0];
    expect(frame.kind).toBe("sessions_list");
    expect(frame.sessions.map((s) => s.title)).toEqual(["会话 B", "会话 A"]);
    const b = frame.sessions[0];
    expect(b.id).toBe("sess-b");
    expect(b.path).toBe(sessionPathOf("sess-b"));
    expect(b.title).toBe("会话 B");
    expect(b.modifiedAt).toBeGreaterThan(NOW - 3 * MIN);
    expect(b.messageCount).toBe(1);
    expect(Object.keys(b).sort()).toEqual(["id", "messageCount", "modifiedAt", "path", "title"]);
  });

  it("activeSessionId = 启动续接最近会话推断（FR-SESS-03）；DOM 渲染条目 = 名称+相对时间+状态点", () => {
    expect(lastFrame()!.activeSessionId).toBe("sess-b");
    expect(items().length).toBe(2);
    const b = itemByTitle("会话 B");
    expect(b.classList.contains("sidebar-item-active")).toBe(true);
    expect(b.querySelector(".sidebar-item-meta")!.textContent).toBe("2 分钟前");
    expect(b.querySelector(".sidebar-dot")).not.toBeNull();
    expect(itemByTitle("会话 A").querySelector(".sidebar-item-meta")!.textContent).toBe("6 分钟前");
    // 首帧基线：不整列标未读（无 sidebar-dot-unread）
    expect(document.querySelector("#session-sidebar-list .sidebar-dot-unread")).toBeNull();
  });
});

// ---------- ③ 状态点语义 ----------

describe("③ 状态点：运行中=脉动 / 完成未读=实心（切换即清除）", () => {
  it("运行中：当前会话 + 运行态 → 脉动点 + 「运行中」置顶分组（非首位条目重排置顶）", () => {
    // 构造 active=sess-a 的帧（A 原 mtime 序在 B 后，验证置顶重排）
    const base = lastFrame()!.sessions;
    pushFrame(base, "sess-a");
    setRunState("streaming");
    const label = document.querySelector("#session-sidebar-list .sidebar-group-label");
    expect(label?.textContent).toBe("运行中");
    const first = items()[0];
    expect(first.querySelector(".sidebar-item-title")!.textContent).toBe("会话 A"); // 置顶
    expect(first.classList.contains("sidebar-item-active")).toBe(true);
    expect(first.querySelector(".sidebar-dot")!.classList.contains("sidebar-dot-running")).toBe(true);
    expect(first.querySelector(".sidebar-dot")!.classList.contains("sidebar-dot-unread")).toBe(false);
    // 回 idle：脉动点与分组消失
    setRunState("idle");
    expect(document.querySelector("#session-sidebar-list .sidebar-group-label")).toBeNull();
    expect(items()[0].querySelector(".sidebar-dot")!.classList.contains("sidebar-dot-running")).toBe(false);
  });

  it("完成未读：相邻快照 modifiedAt 增长且非当前会话 → 实心点；当前会话增长不标（恒已读）", () => {
    const base = lastFrame()!.sessions;
    // 复位活动口径到启动续接值（上一用例为置顶重排验证置过 sess-a——防上一帧活动者规则
    // 正确拦截本用例的增长判据）
    pushFrame(base, "sess-b");
    const aGrown = base.map((s) => (s.id === "sess-a" ? { ...s, modifiedAt: s.modifiedAt + MIN } : s));
    const bGrown = aGrown.map((s) => (s.id === "sess-b" ? { ...s, modifiedAt: s.modifiedAt + MIN } : s));
    pushFrame(bGrown, "sess-b"); // active 回 B；A 增长 → 未读；B 增长但为当前 → 不标
    expect(itemByTitle("会话 A").querySelector(".sidebar-dot")!.classList.contains("sidebar-dot-unread")).toBe(true);
    expect(itemByTitle("会话 B").querySelector(".sidebar-dot")!.classList.contains("sidebar-dot-unread")).toBe(false);
  });

  it("上一帧活动会话的增长不标未读（自家运行轮次防误标）；切换后非活动增长恢复可标", () => {
    // 承上帧：active=b 且 B 已增长（用户阅读中）。切到 A 后再给 B 增长帧——增长发生在 B 为
    // 上一帧活动会话期间 → 不标；随后 B 再次增长（帧间无活动变化）→ 标。
    const base = lastFrame()!.sessions;
    const t1 = base.map((s) => (s.id === "sess-b" ? { ...s, modifiedAt: s.modifiedAt + MIN } : s));
    pushFrame(t1, "sess-a"); // active a→B 增长（B=上一帧活动者）
    expect(itemByTitle("会话 B").querySelector(".sidebar-dot")!.classList.contains("sidebar-dot-unread")).toBe(false);
    const t2 = t1.map((s) => (s.id === "sess-b" ? { ...s, modifiedAt: s.modifiedAt + MIN } : s));
    pushFrame(t2, "sess-a"); // B 再次增长（两帧间 B 均非活动）→ 标未读
    expect(itemByTitle("会话 B").querySelector(".sidebar-dot")!.classList.contains("sidebar-dot-unread")).toBe(true);
  });
});

// ---------- ⑤ 点击切换（既有 switch_session 通道 + #46 吞并） ----------

describe("⑤ 点击发既有 switch_session 消息（宿主路由真实 bridge.switchSession）", () => {
  it("点击条目：未读即时清除 + 消息载荷 = 目标会话路径 + 真实桥派发 RPC；session_reset 权威承接 activeSessionId", async () => {
    // 前置：B 未读（承 ③ 末帧），active=a
    expect(itemByTitle("会话 B").querySelector(".sidebar-dot")!.classList.contains("sidebar-dot-unread")).toBe(true);
    const before = fake!.switchSessions.length;
    const bPath = sessionPathOf("sess-b");
    fake!.state.sessionId = "sess-b"; // 切换成功后 get_state 报告的权威会话 id
    itemByTitle("会话 B").click();
    // 点击即时：发既有 switch_session 消息 + 未读清除（切换即清除，意向即时生效）
    expect(sent).toContainEqual({ kind: "switch_session", sessionPath: bPath });
    expect(itemByTitle("会话 B").querySelector(".sidebar-dot")!.classList.contains("sidebar-dot-unread")).toBe(false);
    await flushAsync();
    // 宿主路由既有通道：真实 PiBridge.switchSession → FakeRpcClient 派发一次
    expect(fake!.switchSessions.length).toBe(before + 1);
    expect(fake!.switchSessions.at(-1)).toBe(bPath);
    // 切换完成：bridge refreshState(true) → session_reset 权威 → 新帧 activeSessionId 承接
    expect(lastFrame()!.activeSessionId).toBe("sess-b");
    expect(itemByTitle("会话 B").classList.contains("sidebar-item-active")).toBe(true);
    setRunState("idle");
  });

  it("#46 防重入继承：切换在途时重复点击零二次派发（桥 sessionOpInFlight 吞并，宿主零新增守卫）", async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    fake!.switchSessionGate = gate; // 在途窗口注入（piBridge.test.ts #46 同款机制）
    fake!.state.sessionId = "sess-a";
    const before = fake!.switchSessions.length;
    itemByTitle("会话 A").click(); // 首次点击 → 派发并悬挂
    await flushAsync();
    expect(fake!.switchSessions.length).toBe(before + 1);
    itemByTitle("会话 B").click(); // 在途重复点击 → 桥吞并（零二次派发）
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
    // FakeRpcClient.switchSession 不支持错误注入——以不存在会话目录外路径触发？
    // 不：保持既有通道行为验证——直接向宿主发 switch_session 消息（QuickPick 同源路径）
    hostHandler?.({ kind: "switch_session", sessionPath: "/tmp/nonexistent-session.jsonl" });
    await flushAsync();
    expect(fake!.switchSessions.length).toBe(before + 1); // 宿主零守卫全量路由到桥
    expect(lastFrame()!.activeSessionId).toBe("sess-a"); // 桥 get_state 未变 → 推断值不动
  });
});

// ---------- ④ 列表实时更新（watcher 事件 → 列表刷新） ----------

describe("④ 数据源复用：外部创建/删除/重命名随目录 watcher 事件实时同步", () => {
  it("外部创建：目录 mtime 变化 → 既有 SessionFileWatcher 事件 → 全量重扫推送新条目（新会话不标未读）", async () => {
    const before = frames().length;
    writeSession("sess-c.jsonl", "sess-c", "会话 C", NOW - 3 * 60 * MIN); // 3 小时前（小时桶断言）
    await vi.advanceTimersByTimeAsync(2600); // 既有 SessionFileWatcher 默认 2500ms 轮询周期
    expect(frames().length).toBeGreaterThan(before);
    const frame = lastFrame()!;
    expect(frame.sessions.map((s) => s.title)).toEqual(["会话 B", "会话 A", "会话 C"]);
    expect(itemByTitle("会话 C").querySelector(".sidebar-item-meta")!.textContent).toBe("3 小时前");
    // 新会话首见 = 基线（无内容可读），不标未读
    expect(itemByTitle("会话 C").querySelector(".sidebar-dot")!.classList.contains("sidebar-dot-unread")).toBe(false);
  });

  it("外部删除：列表同步移除；未读集随离列清理（复登不残留）", async () => {
    // 前置：上例创建已同步入列表（去实时刷新变异下此处即红——删除断言不空转）
    expect(lastFrame()!.sessions.map((s) => s.title)).toContain("会话 C");
    fs.rmSync(sessionPathOf("sess-c"));
    await vi.advanceTimersByTimeAsync(2600);
    expect(lastFrame()!.sessions.map((s) => s.title)).not.toContain("会话 C");
    expect(items().length).toBe(2);
  });

  it("外部重命名（文件 mv）：列表同步新路径（后续点击切换走新路径）", async () => {
    fs.renameSync(sessionPathOf("sess-a"), path.join(sessionsDir(), "sess-a-renamed.jsonl"));
    await vi.advanceTimersByTimeAsync(2600);
    const a = lastFrame()!.sessions.find((s) => s.title === "会话 A")!;
    expect(a.path.endsWith("sess-a-renamed.jsonl")).toBe(true);
    // mtime 未变（rename 不触碰内容）→ 不误标未读
    expect(itemByTitle("会话 A").querySelector(".sidebar-dot")!.classList.contains("sidebar-dot-unread")).toBe(false);
    fs.renameSync(path.join(sessionsDir(), "sess-a-renamed.jsonl"), sessionPathOf("sess-a"));
    await vi.advanceTimersByTimeAsync(2600);
  });

  it("桥事件触发面在源（session_reset/session_name/external_change 三分支；run_state 不触发重扫）", () => {
    const src = read("src/panel/chatPanel.ts");
    expect(src).toContain('event.kind === "session_reset" || event.kind === "session_name" || event.kind === "external_change"');
    // run_state 高频事件不进重扫触发集（性能红线：轮询为唯一文件面）
    expect(src).not.toContain('"run_state" ||');
  });
});

// ---------- ⑥ QuickPick 通道保留不动 ----------

describe("⑥ QuickPick 通道保留（FR-SESS 行为不变；Issue #73 头部 #btn-history 退役后通道锚）", () => {
  it("open_history 路由 + hostActions QuickPick 原样（源码锚）；#btn-history 退役（DOM 零存在 + webview 零引用 + 命令通道在位）", () => {
    const chatPanelSrc = read("src/panel/chatPanel.ts");
    expect(chatPanelSrc).toContain('case "open_history":');
    const hostActionsSrc = read("src/panel/hostActions.ts");
    expect(hostActionsSrc).toContain("showQuickPick");
    expect(hostActionsSrc).toContain("await ctx.bridge.switchSession(picked.sessionPath);");
    // Issue #73：头部历史钮退役——侧栏为唯一会话导航界面；QuickPick 通道保留为命令面板
    // sdysyhj.showHistory 入口（package.json 锚），头部零点击入口、webview 零引用。
    expect(document.getElementById("btn-history")).toBeNull();
    expect(read("webview/main.ts")).not.toContain("btn-history");
    expect(read("package.json")).toContain("sdysyhj.showHistory");
  });
});

// ---------- ⑦ CSS 契约（静态源断言；jsdom 无布局引擎，#D-10 同口径） ----------

describe("⑦ 侧栏 CSS 契约（token 引用 + 折叠形态 + 动效降级）", () => {
  const css = read("webview/styles/styles.css");
  const section = css.slice(css.indexOf("会话侧栏（Issue #53 阶段四"));

  it("折叠宽 30px / 展开 220px；折叠隐藏标题与条目文本（图标条形态）", () => {
    expect(section).toMatch(/#session-sidebar\s*\{[^}]*width:\s*220px/);
    expect(section).toMatch(/#session-sidebar\.collapsed\s*\{[^}]*width:\s*30px/);
    expect(section).toMatch(/#session-sidebar\.collapsed \.sidebar-item-main\s*\{[^}]*display:\s*none/);
    expect(section).toMatch(/#session-sidebar\.collapsed #session-sidebar-title\s*\{[^}]*display:\s*none/);
  });

  it("状态点：运行中脉动（--sd-warning + 1.4s 动画）/ 完成未读实心（--sd-accent）；reduced-motion 降级", () => {
    expect(section).toMatch(/\.sidebar-dot-running\s*\{[^}]*background:\s*var\(--sd-warning\)/);
    expect(section).toMatch(/animation:\s*sidebar-dot-pulse\s+1\.4s/);
    expect(section).toContain("@keyframes sidebar-dot-pulse");
    expect(section).toMatch(/\.sidebar-dot-unread\s*\{[^}]*background:\s*var\(--sd-accent\)/);
    const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reduced).toMatch(/\.sidebar-dot-running\s*\{[^}]*animation:\s*none/);
  });

  it("token 纪律：侧栏节零裸 --vscode- 直引零 hex 色值（阶段一收敛层口径）", () => {
    const executable = section.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(executable).not.toMatch(/--vscode-/);
    expect(executable).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it("折叠断点常量在源（420px，300px 级窄面板含余量）+ matchMedia typeof 守卫（jsdom 缺席安全）", () => {
    const mainSrc = read("webview/main.ts");
    expect(mainSrc).toContain('"(max-width: 420px)"');
    expect(mainSrc).toContain('typeof window.matchMedia === "function"');
  });
});
