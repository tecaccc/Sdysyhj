// 批 K（Issue #173）流式跟随滚动增量补偿全链路单测（fresh context，TASK-080）。
// 根因面（Issue #173 正文疑点域逐条亲证）：
//   ① renderObserver 每 mutation → scrollMessagesToBottom 硬设 scrollTop——任何渲染类高度
//     变化（增长/收缩）均瞬时转换为视口位移；
//   ② 尾段占位 --sd-tail-lines 换行数代理与实渲染内容双重计入：逐帧随换行步进膨胀、块提交
//     整体塌缩——①把该振荡放大为视口反复上跳；
//   ③ 块提交/收养路径高度突变（尾段占位切换 + KaTeX 成形 + 游标清除）同被①硬设放大。
// 修向断言面（研发定夺留痕，TASK-080 §2）：
//   · 增长推进：内容高度增长帧 → scrollTop = 新底（= 旧底 + 增量，视口底缘随内容底缘下移）；
//   · 收缩保持：内容高度收缩帧（占位切换/收养定型/KaTeX 成形仿真）→ scrollTop 逐字不变
//     （连续帧 scrollTop 差 = 0 ≤ 阈值——#173 断言锚点的可判定等价式）；
//   · 打断零回退（#85 红线）：手动上滚后内容增长不推进；滚回底部恢复推进；
//   · 尾段占位退役（render-content-batchM3b ① 例同锚）。
// 高度仿真口径：jsdom 无布局引擎（scrollHeight 恒 0，#D-10/#14 同族盲区——既有测试对容器
//   scrollTop 零断言即此盲区实证）——本文件以 Object.defineProperty 在 #app-shell 上仿真
//   scrollHeight/clientHeight（可控高度序列驱动真实 MutationObserver/跟随策略/滚动执行链），
//   scrollTop 为 jsdom 真实可读写值。真机连续帧流畅度（渲染节拍/帧率）= jsdom 不可见残差，
//   MANUAL 面留核验/真机通道（TASK-080 §5 同 TASK-077 §2 口径）。
// 时序口径（P-23 ②）：真实定时器 + 有界等待（30ms/步 ≥ rAF stub setTimeout(0) 链 + 微任务
//   排空，input-face-batchM5 150ms 兑底同族）；负载窗闪红按净态/负载两窗判读，非门禁语义。
// P-18：判据 = 测试侧独立字面量（FAKE_VIEWPORT/高度序列），零被测常量 import。
// P-10：变异自证 ≥1/项（/tmp 副本注入演练，结果留 TASK-080 §3）——
//   变异 #173a「applyFollowScroll 回退无条件硬设」→ 收缩保持例红；
//   变异 #173b「renderTailText 复活 --sd-tail-lines 占位」→ render-content ① 例红（本文件
//   联动锚：占位退役为收缩保持面的结构前提）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";

function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-follow-scroll-"));
const sent: unknown[] = [];
let panel: ChatPanel | null = null;

/** 宿主 → webview 消息（生产 postMessage 通道同构）。 */
function hostMessage(data: unknown): void {
  window.dispatchEvent(new MessageEvent("message", { data: structuredClone(data) }));
}

/** 有界等待：排空 rAF stub（setTimeout(0) 链）+ 泵/增量渲染 + MutationObserver 微任务。 */
function settle(ms = 30): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** P-18 测试侧独立锚定值（高度仿真序列与视口高；零被测常量 import）。 */
const FAKE_VIEWPORT = 200;

/** 高度仿真载体（defineProperty getter 读取面）。 */
const layout = { scrollHeight: 0 };
let shellEl: HTMLElement;

beforeAll(async () => {
  const fakeWebview = {
    cspSource: "https://test.vscode-cdn.net",
    asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
    options: {},
    html: "",
    postMessage(): Promise<boolean> { return Promise.resolve(true); },
    onDidReceiveMessage(): { dispose(): void } { return { dispose(): void {} }; },
  };
  const bridge = { onAny: (): (() => void) => () => {} } as unknown as PiBridge;
  panel = new ChatPanel(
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
  shellEl = document.getElementById("app-shell") as HTMLElement;
  // 高度仿真（jsdom 无布局引擎）：滚动度量三读取面接可控序列
  Object.defineProperty(shellEl, "scrollHeight", { configurable: true, get: () => layout.scrollHeight });
  Object.defineProperty(shellEl, "clientHeight", { configurable: true, get: () => FAKE_VIEWPORT });
  (window as unknown as Record<string, unknown>).requestAnimationFrame = (cb: (t: number) => void) =>
    setTimeout(() => cb(Date.now()), 0);
  (window as unknown as Record<string, unknown>).acquireVsCodeApi = () => ({
    postMessage: (m: unknown): void => { sent.push(structuredClone(m)); },
    getState: (): undefined => undefined,
    setState: (): void => {},
  });
  await import("../../webview/main");
});

afterAll(() => {
  panel?.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

describe("Issue #173：流式跟随滚动增量补偿（增长推进 / 收缩保持 / 打断零回退）", () => {
  // 编舞口径：仿真高度与 DOM mutation 解耦——每步先 settle 排干上一拍观察回调（基线在旧高度
  // 兑现），再设新高度、派发渲染事件（本拍 mutation 读数 = 新高度），杜绝跨拍提前消费基线。
  it("① 增长推进：内容高度增长帧滚到新底（视口底缘随内容底缘增量下移——保持底部锚定）", async () => {
    hostMessage({ kind: "run_state", state: "streaming" });
    await settle(); // run_state 联动 mutation（renderSessions）在旧高度兑现基线
    layout.scrollHeight = 800;
    hostMessage({ kind: "stream_start", messageId: "m1" });
    await settle();
    expect(shellEl.scrollTop).toBe(800 - FAKE_VIEWPORT); // 新消息追加（增长）→ 推进至新底
    layout.scrollHeight = 850; // 正文增量渲染（增长 +50）
    hostMessage({ kind: "text_delta", messageId: "m1", index: 0, delta: "Hello world" });
    await settle();
    expect(shellEl.scrollTop).toBe(850 - FAKE_VIEWPORT); // 增量推进（新底 = 旧底 + 50）
  });

  it("② 收缩保持：渲染高度收缩帧（占位切换/收养定型/KaTeX 成形仿真）scrollTop 逐字不变——零上跳", async () => {
    const before = shellEl.scrollTop;
    expect(before).toBe(850 - FAKE_VIEWPORT);
    layout.scrollHeight = 820; // 高度收缩 −30（尾段占位塌缩/数学成形紧凑化仿真）
    hostMessage({ kind: "text_delta", messageId: "m1", index: 0, delta: " more" });
    await settle();
    expect(shellEl.scrollTop).toBe(before); // #173 核心：收缩帧不反拉视口（连续帧 scrollTop 差 = 0）
    // 收缩后恢复增长 → 重新推进至新底（增量补偿闭环）
    layout.scrollHeight = 880;
    hostMessage({ kind: "text_delta", messageId: "m1", index: 0, delta: " tail" });
    await settle();
    expect(shellEl.scrollTop).toBe(880 - FAKE_VIEWPORT);
  });

  it("③ 收养路径 delta 补偿：message_final 收养（游标清除等收尾高度变化）不反拉视口", async () => {
    const before = shellEl.scrollTop;
    layout.scrollHeight = 860; // 收养收尾高度变化（游标/三点清除收缩仿真）
    hostMessage({
      kind: "message_final",
      messageId: "m1",
      message: { id: "m1", role: "assistant", blocks: [{ type: "text", text: "Hello world more tail" }], timestamp: 1_770_000_000_000 },
    });
    await settle();
    expect(shellEl.scrollTop).toBe(before); // 收养路径收缩保持（不因收尾动作上跳）
    layout.scrollHeight = 870; // 下一助手消息开始（增长）
    hostMessage({ kind: "stream_start", messageId: "m2" });
    await settle();
    expect(shellEl.scrollTop).toBe(870 - FAKE_VIEWPORT); // 收缩后增长恢复推进（#149 收养语义不回退）
  });

  it("④ 打断零回退（#85 红线）：手动上滚后内容增长不推进；滚回底部恢复跟随", async () => {
    // jsdom 程序化置 scrollTop 不派发 scroll 事件——上一轮跟随推进的 selfScrollPending
    // 先以一次 discard scroll 事件兑底（与真实浏览器语义等价：跟随推进的滚动不判用户滚动）
    shellEl.dispatchEvent(new Event("scroll"));
    shellEl.scrollTop = 100; // 手动上滚（距底 870-200-100 = 570 > 40 → 打断）
    shellEl.dispatchEvent(new Event("scroll"));
    layout.scrollHeight = 950; // 打断后内容继续增长
    hostMessage({ kind: "text_delta", messageId: "m2", index: 0, delta: " growing" });
    await settle();
    expect(shellEl.scrollTop).toBe(100); // ② 尊重用户意图：打断态增长不推动滚动位置
    shellEl.scrollTop = 950 - FAKE_VIEWPORT - 10; // 滚回底部（距底 10 ≤ 40 → 恢复）
    shellEl.dispatchEvent(new Event("scroll"));
    layout.scrollHeight = 1000;
    hostMessage({ kind: "text_delta", messageId: "m2", index: 0, delta: " again" });
    await settle();
    expect(shellEl.scrollTop).toBe(1000 - FAKE_VIEWPORT); // ③ 恢复跟随：增长推进至新底
  });

  it("⑤ idle 零推进（④ FR-CHAT-09 红线）：运行结束后的内容增长不自动滚动（增长在位、门控阻断的孤立判据）", async () => {
    hostMessage({ kind: "run_state", state: "idle" });
    await settle(); // idle 联动 mutation 在旧高度兑现基线
    const before = shellEl.scrollTop;
    layout.scrollHeight = 1200; // idle 期内容增长（增长条件在位）
    hostMessage({ kind: "stream_start", messageId: "m3" }); // 真实 mutation 驱动决策点
    await settle();
    expect(shellEl.scrollTop).toBe(before); // 增长在位仍零推进——idle 门控（④ 既有语义零回退）
  });
});

// ---------- Issue #180（批 O1）：直发锚底（FR-CHAT-09 ④ 例外条款，requirements v0.13/澄清 #24） ----------
// 人类确认口径四条：① idle 直发 = 发送瞬间滚底 + 跟随态置位 + 一次性回声滚动标记；
// ② 回声消费标记（无标记回声不滚）；③ 排队/插话发送零打扰（running 态）；④ stream_start
// 既有行为保持。回归义务：FR-CHAT-09 ①②③ 既有用例零触碰（同文件上方既有 describe 全保留），
// selfScrollPending 不误判回归 = 上方 ④ 例既有锚。
describe("Issue #180：直发锚底（发送即时回底 / 回声标记消费 / 插话排队零打扰）", () => {
  it("① idle 直发：视口不在底部发送 → 发送瞬间回底；回声保底滚底（标记消费）+ 回声可见；stream_start 零跳变", async () => {
    // 前置归一：兑底丢弃历史用例残留的程序滚动自标记 + 模拟「上翻阅读历史」态（非底部）
    layout.scrollHeight = 1500;
    shellEl.dispatchEvent(new Event("scroll"));
    shellEl.scrollTop = 100;
    shellEl.dispatchEvent(new Event("scroll")); // 用户滚动（距底 1200 >40 → 非跟随态）
    const input = document.getElementById("input") as HTMLTextAreaElement;
    input.value = "帮我看看这段代码";
    input.dispatchEvent(new Event("input", { bubbles: true })); // refreshSendEnabled 单读面（boot 禁用态解锁）
    (document.getElementById("btn-send") as HTMLButtonElement).click();
    await settle();
    expect(shellEl.scrollTop).toBe(1500 - FAKE_VIEWPORT); // 发送动作瞬间回底（④ 例外条款）
    expect((sent[sent.length - 1] as { kind: string; mode: string }).mode).toBe("auto"); // idle 直发分支
    // 回声追加推底仿真 → 一次性回声滚动标记保底（回声可见性兑底）
    layout.scrollHeight = 1540;
    hostMessage({ kind: "user_message", id: "echo-o1", text: "帮我看看这段代码" });
    await settle();
    expect(shellEl.scrollTop).toBe(1540 - FAKE_VIEWPORT); // 标记保底滚底（idle 门控不拦标记路径）
    expect(document.querySelectorAll(".message-user").length).toBeGreaterThanOrEqual(1); // 回声可见
    // 流式开始零跳变：已在底，增量自然跟随（报障「突然跳」消失）
    hostMessage({ kind: "run_state", state: "starting" });
    await settle();
    layout.scrollHeight = 1600;
    hostMessage({ kind: "stream_start", messageId: "m-o1" });
    await settle();
    expect(shellEl.scrollTop).toBe(1600 - FAKE_VIEWPORT); // 跟随推进（增量补偿，零远处跳变）
  });

  it("② running 态插话（steer）零打扰：发送与回声均零视口位移（阅读完全保持）", async () => {
    // 运行态 + 跟随在位（承接上例末态：跟随推进至 1600 新底）
    hostMessage({ kind: "run_state", state: "streaming" });
    hostMessage({ kind: "stream_start", messageId: "m-o1b" });
    await settle();
    expect(shellEl.scrollTop).toBe(1600 - FAKE_VIEWPORT);
    // 用户上翻打断（模拟阅读历史；先兑底丢弃程序滚动标记再报告用户滚动）
    shellEl.dispatchEvent(new Event("scroll"));
    shellEl.scrollTop = 900;
    shellEl.dispatchEvent(new Event("scroll")); // 距底 500 >40 → 打断
    // running 态 #btn-send = 停止恒态（#77 合并单钮双态）——插话发送由 Enter 承载（FR-CHAT-06）
    const input = document.getElementById("input") as HTMLTextAreaElement;
    input.value = "插一句话";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    await settle();
    expect(shellEl.scrollTop).toBe(900); // 插话发送零视口位移（不滚/不置标记）
    expect((sent[sent.length - 1] as { kind: string; mode: string }).mode).toBe("steer"); // running 直发分支
    // steer 回声（无标记路径）：零位移
    hostMessage({ kind: "user_message", id: "steer-echo-o1", text: "插一句话" });
    await settle();
    expect(shellEl.scrollTop).toBe(900); // 插话回声不滚
  });

  it("③ running 态排队（followUp）零打扰：入列零视口位移；无标记回声不滚（队列投递回声同判）", async () => {
    // 承接上例：打断态 + running；切 followUp 模式入列
    const sendMode = document.getElementById("send-mode") as HTMLButtonElement;
    sendMode.value = "followUp";
    const input = document.getElementById("input") as HTMLTextAreaElement;
    input.value = "排队一句话";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    const sentCountBefore = sent.length;
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); // running 发送 = Enter 承载
    await settle();
    expect(shellEl.scrollTop).toBe(900); // 排队发送零视口位移
    expect(sent.length).toBe(sentCountBefore); // 本地入列零派发（A-⑥ followUp 即时入列不 post）
    expect(document.getElementById("queue-row")?.hidden).toBe(false); // 队列行在位
    // 运行结束回 idle + 无标记回声（队列投递回声形态）：零滚动
    hostMessage({ kind: "run_state", state: "idle" });
    await settle();
    layout.scrollHeight = 1700;
    shellEl.dispatchEvent(new Event("scroll"));
    shellEl.scrollTop = 700;
    shellEl.dispatchEvent(new Event("scroll"));
    hostMessage({ kind: "user_message", id: "queue-echo-o1", text: "排队一句话" });
    await settle();
    expect(shellEl.scrollTop).toBe(700); // 无标记回声零滚动（直发标记未在位）
    sendMode.value = "steer"; // 归一还原（后续用例/文件内其他 describe 零残留）
  });
});
