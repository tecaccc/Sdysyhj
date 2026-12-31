// webview 多会话视图域单测（Issue #202 架构 A 阶段三·批 P9 / TASK-098）：
//   ① 热会话切换 = 即时视图交换：点击点同步换显（<50ms 零 RPC 等待 + 零重载断言 +
//      指针换向 switch_session 照发）；冷会话走既有 #165 占位通道（占位条 + 权威重建）；
//   ② 侧栏运行态聚合：池内各实例运行态显示于会话行（后台运行点闪烁 + 活消息数 + 置顶组 +
//      badge 计数；完成收敛 = state→idle 帧到达行态收敛）；
//   ③ 消息分区缓存：非活动会话消息保留内存分区（切回节点同一性零重载；后台演进
//      [id 序列漂移/在途流式视图] → 权威重建兑底；驱逐退出帧成员消失 → 分区退役冷路径）；
//   ④ 运行中切换冻结：旧会话视图冻结于最后一帧（在途帧不落入新显示分区）+ 后台运行
//      侧栏运行点 + 乐观窗错误兜底回退。
// 挂载口径：webview-route-batchP8.test.ts 同链路（ChatPanel.getHtml 真实模板 → jsdom →
// 冻结入口直载；acquireVsCodeApi mock 捕获 sent；宿主帧经 MessageEvent 投递——池形态
// 快照/聚合帧全数据面模拟，零宿主进程）。红先义务：①/③ 判据（即时切换/切回零重载）实现前
// 先写先跑留红（任务单 §2 留痕）。
// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import type { RunState, SessionSidebarItem, UiMessage } from "../../src/panel/messages";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";

// jsdom 环境内 URL 构造器按 document base 解析、Node fileURLToPath 品牌检查不兼容——对
// import.meta.url（file://）做字符串归一（先例 = merge-send-stop/webview-route 同口径）。
function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-p9wv-"));
const sent: unknown[] = [];

/** 宿主 → webview 消息投递（生产 postMessage 通道同构）。 */
function hostMessage(data: unknown): void {
  window.dispatchEvent(new MessageEvent("message", { data }));
}

beforeAll(async () => {
  const fakeWebview = {
    cspSource: "https://test.vscode-cdn.net",
    asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
    options: {},
    html: "",
    postMessage: (): Promise<boolean> => Promise.resolve(true),
    onDidReceiveMessage: (): { dispose(): void } => ({ dispose(): void {} }),
  };
  const bridge = { onAny: (): (() => void) => () => {} } as unknown as PiBridge;
  const panel = new ChatPanel(
    { extensionUri: { fsPath: workDir, path: workDir } } as never,
    bridge,
    new MemoryLogger(),
    (): SdysyhjConfig => ({ ...DEFAULT_CONFIG }),
    workDir,
    false,
    undefined,
    () => null
  );
  panel.resolveWebviewView({ webview: fakeWebview } as never);
  const bodyHtml = fakeWebview.html
    .slice(fakeWebview.html.indexOf("<body"), fakeWebview.html.indexOf("</body>"))
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/^<body[^>]*>/, "");
  document.body.innerHTML = bodyHtml;
  (window as unknown as Record<string, unknown>).requestAnimationFrame = (cb: (t: number) => void) =>
    setTimeout(() => cb(Date.now()), 0);
  // jsdom 无 scrollIntoView（error-dual-channel 等同桶 polyfill 先例）
  (window.Element.prototype as unknown as Record<string, unknown>).scrollIntoView = () => {};
  (window as unknown as Record<string, unknown>).acquireVsCodeApi = () => ({
    postMessage: (m: unknown): void => {
      sent.push(structuredClone(m));
    },
    getState: (): undefined => undefined,
    setState: (): void => {},
  });
  await import("../../webview/main");
});

afterAll(() => {
  fs.rmSync(workDir, { recursive: true, force: true });
});

// ---------- 桩与探针 ----------

const sessionsBtn = (): HTMLElement => document.getElementById("session-trigger") as HTMLElement; // 【批 P13/#208 重锚】☰ 退役 → 会话名称触发器（aria-label 承载面同迁）
const menuEl = (): HTMLElement => document.getElementById("sessions-menu") as HTMLElement;
const messagesCol = (): HTMLElement => document.getElementById("messages-col") as HTMLElement;

/** 会话行集（不含新建入口行——选择器域排除殿后动作行；session-header-dropdown 同口径）。 */
const sessionRows = (): HTMLElement[] =>
  [...menuEl().querySelectorAll(".session-item:not(.session-new-row)")] as HTMLElement[];

function rowByTitle(title: string): HTMLElement {
  const row = sessionRows().find((r) => r.querySelector(".session-item-title")?.textContent === title);
  if (!row) throw new Error(`会话行不存在：${title}`);
  return row;
}

function openMenu(): void {
  if (menuEl().hidden) sessionsBtn().click();
}

const messageNodes = (): HTMLElement[] => [...messagesCol().querySelectorAll(".message")] as HTMLElement[];

/** 渲染事件泵排干（rAF mock = setTimeout 0——流式帧入 DOM 后再断言，测试确定性等待）。 */
async function flushAsync(): Promise<void> {
  for (let i = 0; i < 4; i++) await new Promise((resolve) => setTimeout(resolve, 0));
}

/** 流内全文（分区内容判据——重建与否的消息级证据）。 */
const messageTexts = (): string[] => messageNodes().map((n) => n.textContent ?? "");

/** 零重载判据：节点同一性（重建 = 新节点实例；分区保留 = 同一节点仍在位）。 */
function expectSameNodes(expected: HTMLElement[]): void {
  const now = messageNodes();
  expect(now.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++) expect(now[i], `第 ${i} 条消息节点应同一实例（零重载）`).toBe(expected[i]);
}

/** #165 切换在途占位条可见性（冷路径加载通道探针）。 */
const switchPendingVisible = (): boolean => {
  const el = document.getElementById("switch-session-pending");
  return el !== null && !el.hidden;
};

function histMsg(id: string, text: string): UiMessage {
  return { id, role: "user", blocks: [{ type: "text", text }], timestamp: Date.now() };
}

function activateSession(sessionId: string, name: string, messages: UiMessage[]): void {
  hostMessage({ kind: "session_reset", sessionId, name });
  hostMessage({ kind: "history_loaded", messages });
}

function pushSessions(sessions: SessionSidebarItem[], activeSessionId: string | null): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "sessions_list", sessions, activeSessionId } }));
}

function pushActivity(entries: Array<{ sessionId: string; state: RunState; messageCount: number }>): void {
  hostMessage({ kind: "session_activity", sessions: entries });
}

const rowTitles = (): string[] =>
  sessionRows().map((r) => r.querySelector(".session-item-title")?.textContent ?? "");

// 会话列表桩（池形态数据面：id = 池主键口径[JSONL 文件名去后缀]——session_reset/session_activity 同源）
function sidebarItem(id: string, title: string, messageCount: number): SessionSidebarItem {
  return { id, path: `/tmp/p9wv/${id}.jsonl`, title, modifiedAt: Date.now() - 65_000, messageCount };
}

const A = () => sidebarItem("sess-p9-a", "会话 A", 2);
const B = () => sidebarItem("sess-p9-b", "会话 B", 2);
const C = () => sidebarItem("sess-p9-c", "会话 C", 1);

// ---------- ① 热会话切换 = 即时视图交换（Issue #202 正文 1 / 验收 1） ----------

describe("Issue #202 ①：热会话切换即时视图交换（零等待零 RPC 零重载）", () => {
  it("池热分区命中：点击点同步换显（<50ms、点击后零宿主帧消费、节点同一性零重载）+ switch_session 指针换向照发 + 零 #165 占位", () => {
    // A 热身（分区建立 + 消息在位）
    activateSession("sess-p9-a", "会话 A", [histMsg("m-t1-a1", "A-第一条"), histMsg("m-t1-a2", "A-第二条")]);
    const aNodes = messageNodes();
    expect(aNodes.length).toBe(2);
    expect(messageTexts().join("|")).toContain("A-第一条");
    // B 首访冷启（分区建立——既有 #165 通道）
    pushSessions([A(), B()], "sess-p9-a");
    pushActivity([{ sessionId: "sess-p9-b", state: "idle", messageCount: 2 }]);
    openMenu();
    rowByTitle("会话 B").click();
    expect(switchPendingVisible()).toBe(true); // 冷路径：#165 占位条在途（Issue 正文「冷会话走占位」）
    activateSession("sess-p9-b", "会话 B", [histMsg("m-t1-b1", "B-第一条"), histMsg("m-t1-b2", "B-第二条")]);
    expect(switchPendingVisible()).toBe(false);
    expect(messageTexts().join("|")).toContain("B-第一条");
    // A 转入池内非活动（activity 帧成员 = 池热判据）+ 列表帧同步
    pushActivity([{ sessionId: "sess-p9-a", state: "idle", messageCount: 2 }]);
    pushSessions([A(), B()], "sess-p9-b");
    // 热切换：点击 A 行——即时性判据（<50ms 感知零延迟 + 同步任务内换显完成）
    openMenu();
    const t0 = performance.now();
    rowByTitle("会话 A").click();
    const elapsedMs = performance.now() - t0;
    const afterClick = messageNodes();
    expect(elapsedMs).toBeLessThan(50);
    expect(afterClick.length).toBe(2);
    expectSameNodes(aNodes); // 点击点即完成分区换显（本断言点尚未投递任何宿主权威帧——零等待）
    expect(messageTexts().join("|")).toContain("A-第一条");
    expect(messageTexts().join("|")).not.toContain("B-第一条"); // B 分区摘挂（非活动会话消息驻留内存分区不在流）
    // 指针换向照发（宿主侧池内零 RPC 指针换向——显示不等回程）
    expect(sent.some((m) => (m as { kind?: string; sessionPath?: string }).kind === "switch_session" && (m as { sessionPath?: string }).sessionPath === A().path)).toBe(true);
    expect(switchPendingVisible()).toBe(false); // 热路径零加载反馈
    // 权威快照回程（reset + 同内容 history）：缓存分区保持——切回零重载（验收 ③ 同判据）
    activateSession("sess-p9-a", "会话 A", [histMsg("m-t1-a1", "A-第一条"), histMsg("m-t1-a2", "A-第二条")]);
    expectSameNodes(aNodes);
  });
});

// ---------- ② 侧栏运行态聚合（Issue #202 正文 2 / 验收 2） ----------

describe("Issue #202 ②：侧栏运行态聚合（session_activity 快照消费）", () => {
  it("池内各实例运行态：后台运行点闪烁 + 活消息数（快照陈旧值→活值）+ 置顶组 + badge 计数", () => {
    activateSession("sess-p9-a", "会话 A", [histMsg("m-t2-a1", "A-第一条")]);
    pushSessions([A(), B(), C()], "sess-p9-a");
    pushActivity([
      { sessionId: "sess-p9-c", state: "streaming", messageCount: 5 },
      { sessionId: "sess-p9-b", state: "idle", messageCount: 2 },
    ]);
    openMenu();
    // C（池内非活动运行实例）：运行点闪烁 + 活消息数（列表快照 1 条 → 聚合活值 5 条）
    const cRow = rowByTitle("会话 C");
    expect(cRow.classList.contains("session-item-running")).toBe(true); // 【批 P13/#208 重锚】行级状态点退役 → 运行态行类 + spinner（trail 内）
    expect(cRow.querySelector(".session-item-spin")).not.toBeNull();
    expect(cRow.title).toContain("后台运行"); // 行 title 承载后台运行注记
    expect(cRow.querySelector(".session-item-count")!.textContent).toContain("5 条"); // trail 活计数（聚合帧活值覆写快照值）
    // B（池内非活动 idle）：运行点不亮（完成态聚合收敛）
    expect(rowByTitle("会话 B").classList.contains("session-item-running")).toBe(false);
    // 置顶：后台运行实例入「运行中」组排首（A 活动 idle 不置顶）
    expect(rowTitles()[0]).toBe("会话 C");
    // 徽标点聚合：1 运行中（后台实例计入 aria 计数）
    expect(sessionsBtn().getAttribute("aria-label")).toBe("会话列表（1 运行中）");
  });

  it("完成收敛：后台实例 state→idle 帧到达 → 运行点退役 + 行序复原 + 活计数收敛", () => {
    pushActivity([
      { sessionId: "sess-p9-c", state: "streaming", messageCount: 5 },
      { sessionId: "sess-p9-b", state: "idle", messageCount: 2 },
    ]);
    openMenu();
    expect(rowByTitle("会话 C").classList.contains("session-item-running")).toBe(true);
    // 后台完成帧（idle + 计数增长）——侧栏态收敛
    pushActivity([
      { sessionId: "sess-p9-c", state: "idle", messageCount: 7 },
      { sessionId: "sess-p9-b", state: "idle", messageCount: 2 },
    ]);
    const cRow = rowByTitle("会话 C");
    expect(cRow.classList.contains("session-item-running")).toBe(false);
    expect(cRow.querySelector(".session-item-count")!.textContent).toContain("7 条"); // trail 活计数随帧收敛
    expect(rowTitles()).toEqual(["会话 A", "会话 B", "会话 C"]); // 行序复原（置顶组解散）
    expect(sessionsBtn().getAttribute("aria-label")).toBe("会话列表");
  });
});

// ---------- ③ 消息分区缓存（Issue #202 正文 3 / 验收 3） ----------

describe("Issue #202 ③：消息分区缓存与驱逐同步", () => {
  it("后台演进会话切回：id 序列漂移 → 权威重建兑底（冻结不覆盖后台新消息）", async () => {
    // A 运行中（流式在途视图）→ 切离冻结
    activateSession("sess-p9-a", "会话 A", [histMsg("m-t3-a1", "A-第一条")]);
    hostMessage({ kind: "run_state", state: "streaming" });
    hostMessage({ kind: "stream_start", messageId: "m-t3-a2", sessionId: "sess-p9-a" });
    hostMessage({ kind: "text_delta", messageId: "m-t3-a2", index: 0, delta: "A-流式中", sessionId: "sess-p9-a" });
    await flushAsync(); // 渲染事件泵排干（流式半幅文本入分区 DOM——冻结面就位）
    expect(messageTexts().join("|")).toContain("A-流式中");
    pushSessions([A(), B()], "sess-p9-a");
    pushActivity([{ sessionId: "sess-p9-b", state: "idle", messageCount: 2 }]);
    // B 首访冷启（分区建立）
    openMenu();
    rowByTitle("会话 B").click();
    activateSession("sess-p9-b", "会话 B", [histMsg("m-t3-b1", "B-第一条")]);
    // A 在后台续跑（activity 帧：state=streaming）→ 侧栏 A 行后台运行点
    pushActivity([{ sessionId: "sess-p9-a", state: "streaming", messageCount: 2 }]);
    pushSessions([A(), B()], "sess-p9-b");
    openMenu();
    expect(rowByTitle("会话 A").classList.contains("session-item-running")).toBe(true);
    // 热切回 A：冻结分区即位（最后一帧——流式半幅文本在位）
    rowByTitle("会话 A").click();
    expect(messageTexts().join("|")).toContain("A-流式中");
    // 后台完成 + 权威快照（消息已演进——m-t3-a2 终稿全文）：id 序列漂移（在途流式视图）→ 权威重建
    hostMessage({ kind: "session_reset", sessionId: "sess-p9-a", name: "会话 A" });
    hostMessage({ kind: "history_loaded", messages: [histMsg("m-t3-a1", "A-第一条"), histMsg("m-t3-a2", "A-完成稿")] });
    expect(messageTexts().join("|")).toContain("A-完成稿");
    expect(messageTexts().join("|")).not.toContain("A-流式中"); // 冻结半幅退役——权威终稿覆盖
    hostMessage({ kind: "run_state", state: "idle" });
  });

  it("驱逐退出帧：activity 帧成员消失 → 分区退役 → 切回走冷路径（缓存 LRU 与池同步）", () => {
    // A/B/C 三分区轮转建立（各会话一次权威激活）
    activateSession("sess-p9-a", "会话 A", [histMsg("m-t4-a1", "A-第一条")]);
    activateSession("sess-p9-b", "会话 B", [histMsg("m-t4-b1", "B-第一条")]);
    activateSession("sess-p9-c", "会话 C", [histMsg("m-t4-c1", "C-第一条")]);
    pushSessions([A(), B(), C()], "sess-p9-c");
    pushActivity([
      { sessionId: "sess-p9-a", state: "idle", messageCount: 2 },
      { sessionId: "sess-p9-b", state: "idle", messageCount: 2 },
    ]); // 池内非活动 = A、B（C 活动）
    // A 被池驱逐（LRU 出池）——帧成员消失
    pushActivity([{ sessionId: "sess-p9-b", state: "idle", messageCount: 2 }]);
    openMenu();
    rowByTitle("会话 A").click();
    expect(switchPendingVisible()).toBe(true); // 分区已退役 → 冷路径（#165 占位既有通道）
    expect(messageTexts().join("|")).toContain("C-第一条"); // 显示未换（无乐观交换）
    hostMessage({ kind: "run_state", state: "idle" });
  });
});

// ---------- ④ 运行中切换冻结 + 乐观窗兜底（Issue #202 正文 4） ----------

describe("Issue #202 ④：运行中切换冻结 + 乐观窗错误兜底", () => {
  it("乐观窗错误兜底：切换失败征兆（error 帧）→ 显示回退权威活动分区（置前已确认会话）", () => {
    // A 权威活动 → B 冷启激活（B 成为权威活动会话）
    activateSession("sess-p9-a", "会话 A", [histMsg("m-t5-a1", "A-置前态")]);
    pushSessions([A(), B()], "sess-p9-a");
    pushActivity([{ sessionId: "sess-p9-b", state: "idle", messageCount: 2 }]);
    openMenu();
    rowByTitle("会话 B").click();
    activateSession("sess-p9-b", "会话 B", [histMsg("m-t5-b1", "B-权威在位")]);
    pushActivity([{ sessionId: "sess-p9-a", state: "idle", messageCount: 2 }]);
    pushSessions([A(), B()], "sess-p9-b");
    // 热切回 A（乐观交换在途——session_reset 未回程确认）
    openMenu();
    rowByTitle("会话 A").click();
    expect(messageTexts().join("|")).toContain("A-置前态");
    // 切换失败征兆：error 帧到达（宿主 guard 错误卡）→ 回退权威活动分区（B）
    hostMessage({ kind: "error", message: "切换会话失败：模拟池外冷启失败", hint: "请检查配置" });
    expect(messageTexts().join("|")).toContain("B-权威在位");
    expect(messageTexts().join("|")).not.toContain("A-置前态");
  });
});

// ---------- 单会话全回归（Issue #202 验收 4——冷路径/同会话重置既有语义保持） ----------

describe("Issue #202 验收 ④：单会话全回归（未收 activity 帧 = 单实例形态行为零变化）", () => {
  it("无池热判据的点击切换：既有冷路径（#165 占位 + 权威重建 + 未收帧零乐观交换）", () => {
    activateSession("sess-p9-a", "会话 A", [histMsg("m-t6-a1", "A-第一条")]);
    pushSessions([A(), B()], "sess-p9-a");
    openMenu();
    rowByTitle("会话 B").click();
    expect(switchPendingVisible()).toBe(true); // 冷路径加载反馈（既有 #165 行为）
    expect(messageTexts().join("|")).toContain("A-第一条"); // 显示未换（零乐观交换——B 无池热判据）
    activateSession("sess-p9-b", "会话 B", [histMsg("m-t6-b1", "B-第一条")]);
    expect(messageTexts().join("|")).toContain("B-第一条");
    expect(switchPendingVisible()).toBe(false);
    hostMessage({ kind: "run_state", state: "idle" });
  });

  it("同会话权威重置（刷新/崩溃重启重放）：清场重建既有语义保持（缓存分区不复用于同会话重置）", () => {
    activateSession("sess-p9-a", "会话 A", [histMsg("m-t7-a1", "A-第一条")]);
    const before = messageNodes();
    activateSession("sess-p9-a", "会话 A", [histMsg("m-t7-a1", "A-第一条")]); // 同 id 重放
    const after = messageNodes();
    expect(after.length).toBe(1);
    expect(after[0]).not.toBe(before[0]); // 重建（新节点实例）——同会话重置冷语义零漂移
  });
});
