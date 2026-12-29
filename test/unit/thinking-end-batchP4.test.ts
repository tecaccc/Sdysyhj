// Issue #194（批 P4）思考停止后计时不停+窗口不收回单测（TASK-091）：thinking_end 提前
// 定格全链——piBridge 翻译转发（src/bridge/piBridge.ts 单点）+ webview 消费
// （MessageView.thinkingEnd → ThinkingBlockView.endThinkingEarly：freezeTiming 幂等提前
// 调 + #181 自动收回提前兑现）+ main.ts 路由入口（thinking_end 宿主消息直达流式视图）。
// 断言面（Issue #194 正文验收 1~5 全映射）：
//   ① 计时定格常驻（thinkingEnd →「思考了 N 秒」常驻——不再持续跳动 + ticker 停摆；
//      呼吸/流式黄摘除——验收 1）；
//   ② 自动收回提前触发（userExpandedLive 在位 → 收回[门控关瞬间到位]；未展开零动作；
//      isLive 翻 false——完成后重展开 = 历史语义置顶——验收 2）；
//   ③ 终稿幂等回归（thinkingEnd 后 message_final 再 finalize：收养/重放两路径 frozenMs
//      不变、词形同值零副作用——验收 3）；
//   ④ 旧宿主兼容面（零 thinkingEnd 调用 → finalize 兜底原语义——验收 4）；
//   ⑤ 历史重放/收养路径回归零变化（无时源零词形零收回——验收 5）；
//   ⑥ main.ts 路由入口（thinking_end 宿主消息 → 流式视图消费面；先序 delta 经渲染泵
//      FIFO 后至零破坏；未知 messageId 迟到零动作）。
// 挂载口径 = file-menu.test.ts 同链路（ChatPanel.getHtml 真实模板 → jsdom → 冻结入口
//   直载 webview/main，不经 esbuild 子进程；rAF stub = setTimeout(0)——渲染泵排干面）；
//   直挂 MessageView 用例与路由用例共域（file-menu/messages-flowtime 双先例合流）。
// P-18：判据 = 本文件字面量（期望文案字面「思考了 N 秒」/「已思考 N.N 秒」/定格时点
//   1230ms→round 1——与 messages-flowtime ③ 同口径），零被测常量 import 作判据输入。
// 订阅生命周期卫生（messages-flowtime 同款）：afterEach 终态化在册视图 + 路由用例以
//   message_final 收口（streamingViews 出册 + 定格退订——跨例零残留）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import * as vscodeStub from "../helpers/vscode-stub";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";
import { MessageView } from "../../webview/render/messages";
import type { UiMessage } from "../../src/panel/messages";

// jsdom 环境内 URL 构造器按 document base 解析（ui-golden-dom 同口径字符串归一）。
function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-thinking-end-"));
let panel: ChatPanel | null = null;

/** 直挂视图在册集（afterEach 统一终态化——订阅归零纪律，messages-flowtime 同款）。 */
const liveViews: MessageView[] = [];

function mount(id: string): MessageView {
  const view = new MessageView(id, "assistant", () => {});
  document.body.appendChild(view.root);
  liveViews.push(view);
  return view;
}

function asstMessage(id: string, blocks: UiMessage["blocks"]): UiMessage {
  return { id, role: "assistant", blocks, timestamp: 1_770_000_000_000 };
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
  (vscodeStub.workspace as { workspaceFolders?: Array<{ uri: { fsPath: string } }> }).workspaceFolders = [
    { uri: { fsPath: workDir } },
  ];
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
  // rAF stub = setTimeout(0)（file-menu 同款——渲染泵排干面；假时钟下随 advanceTimers 驱动）
  (window as unknown as Record<string, unknown>).requestAnimationFrame = (cb: (t: number) => void) =>
    setTimeout(() => cb(Date.now()), 0) as unknown as number;
  (window as unknown as Record<string, unknown>).acquireVsCodeApi = () => ({
    postMessage: (): void => {},
    getState: (): undefined => undefined,
    setState: (): void => {},
  });
  await import("../../webview/main");
});

afterAll(() => {
  panel?.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

afterEach(() => {
  for (const view of liveViews) {
    try {
      view.finalize(asstMessage(view.id, []));
    } catch {
      // 收尾兜底（断言失败态视图吞错保清理不中断）
    }
    view.root.remove();
  }
  liveViews.length = 0;
  vi.useRealTimers();
});

const labelOf = (view: MessageView): HTMLElement =>
  view.root.querySelector(".thinking-label") as HTMLElement;
const summaryOf = (view: MessageView): HTMLElement =>
  view.root.querySelector("summary.thinking-summary") as HTMLElement;
const snippetOf = (view: MessageView): HTMLElement =>
  view.root.querySelector(".thinking-snippet") as HTMLElement;
const detailsOf = (view: MessageView): HTMLDetailsElement =>
  view.root.querySelector("details.thinking-details") as HTMLDetailsElement;
const preOf = (view: MessageView): HTMLElement =>
  view.root.querySelector(".thinking-text") as HTMLElement;

/** 点击 summary（拦截路径入口——thinking-block-window 同款）。 */
function clickSummary(el: HTMLElement): void {
  el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
}

describe("Issue #194 ① 计时定格常驻（thinkingEnd → 停表 + 完成词形 + 呼吸摘除）", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("①-1 thinkingEnd →「思考了 N 秒」定格常驻：后续拍零跳动 + ticker 停摆 + 呼吸/流式黄摘除 + snippet 首行摘要", async () => {
    const view = mount("t1");
    view.thinkingDelta(0, "思考内容第一段。");
    await vi.advanceTimersByTimeAsync(1_230);
    expect(labelOf(view).textContent).toBe("已思考 1.2 秒"); // 流动态在位（改造前形态亲证——报障面）
    expect(summaryOf(view).classList.contains("thinking-live")).toBe(true); // 呼吸在位
    view.thinkingEnd(0); // Issue #194 消费入口（提前定格——不等 message_final）
    expect(labelOf(view).textContent).toBe("思考了 1 秒"); // frozenMs=1230 → Math.round(1.23)=1（#163 口径零变化）
    expect(labelOf(view).classList.contains("status-running")).toBe(false); // 流式黄摘除（终稿面共源）
    expect(summaryOf(view).classList.contains("thinking-live")).toBe(false); // 呼吸完成即停（#159 面共源）
    expect(snippetOf(view).textContent).toBe("思考内容第一段。"); // snippet 首行摘要（终稿面共源）
    await vi.advanceTimersByTimeAsync(10_000);
    expect(labelOf(view).textContent).toBe("思考了 1 秒"); // 不再持续跳动（定格常驻——验收 1）
    expect(vi.getTimerCount()).toBe(0); // 停表：ticker 退订 + 计数节流句柄清场（零悬挂定时器）
  });

  it("①-2 幂等：重复 thinkingEnd 零副作用（已 frozenMs 判据——词形/定格值稳定）", async () => {
    const view = mount("t2");
    view.thinkingDelta(0, "内容。");
    await vi.advanceTimersByTimeAsync(1_230);
    view.thinkingEnd(0);
    expect(labelOf(view).textContent).toBe("思考了 1 秒");
    view.thinkingEnd(0); // 重复到达（协议外防御面）
    expect(labelOf(view).textContent).toBe("思考了 1 秒"); // frozenMs 在位零副作用
  });

  it("①-3 视图缺席零动作（index 未建/非 thinking 块——thinkingEnd 无目标时零异常零词形）", () => {
    const view = mount("t3");
    view.thinkingEnd(0); // 无块在位（未建 index）
    view.thinkingDelta(0, "目标块。");
    view.thinkingEnd(7); // 越界 index
    expect(labelOf(view).textContent).toBe("思考中…"); // 零词形变化（初始流式态保持）
  });
});

describe("Issue #194 ② 自动收回提前触发（#181 语义提前兑现——不等终稿）", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("②-1 流式期展开（userExpandedLive 在位）→ thinkingEnd → 自动收回（门控关瞬间到位——带动画语义）", async () => {
    const view = mount("t4");
    view.thinkingDelta(0, "流式思考。");
    await vi.advanceTimersByTimeAsync(1_230);
    clickSummary(summaryOf(view)); // 流式在位手动展开 → userExpandedLive 置位
    expect(detailsOf(view).open).toBe(true);
    view.thinkingEnd(0);
    expect(detailsOf(view).open).toBe(false); // 自动收回提前兑现（#181 无条件语义——验收 2）
    expect(labelOf(view).textContent).toBe("思考了 1 秒"); // 收回与定格同点（提前面）
  });

  it("②-2 未展开零动作（collapsed 态 thinkingEnd → 仍折叠——「未展开零动作」验收 2）", async () => {
    const view = mount("t5");
    view.thinkingDelta(0, "未展开思考。");
    await vi.advanceTimersByTimeAsync(1_230);
    expect(detailsOf(view).open).toBe(false); // FR-CHAT-03 默认折叠
    view.thinkingEnd(0);
    expect(detailsOf(view).open).toBe(false); // 未展开零动作（无收回误伤）
  });

  it("②-3 isLive 随定格翻 false：完成后重展开 = 历史语义置顶（scrollTop 置 0 从头读）", async () => {
    const view = mount("t6");
    view.thinkingDelta(0, "重展开语义。");
    await vi.advanceTimersByTimeAsync(1_230);
    const pre = preOf(view);
    Object.defineProperty(pre, "scrollHeight", { configurable: true, get: () => 900 });
    Object.defineProperty(pre, "clientHeight", { configurable: true, get: () => 320 });
    view.thinkingEnd(0);
    clickSummary(summaryOf(view)); // 定格后重展开（历史语义）
    expect(detailsOf(view).open).toBe(true);
    expect(pre.scrollTop).toBe(0); // 置顶（isLive 否——applyExpandScrollPlacement 历史分支）
  });
});

describe("Issue #194 ③ 终稿幂等回归（thinkingEnd 后 message_final 再 finalize 零副作用——验收 3）", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("③-1 收养路径（文本一致 → completeForAdoption）：frozenMs 不变、词形同值、收回零重复", async () => {
    const view = mount("t7");
    view.thinkingDelta(0, "一致文本。");
    await vi.advanceTimersByTimeAsync(1_230);
    view.thinkingEnd(0);
    const frozenLabel = labelOf(view).textContent;
    expect(frozenLabel).toBe("思考了 1 秒");
    await vi.advanceTimersByTimeAsync(5_000); // 定格后时距拉开（幂等严判：重冻结不得重算 frozenMs）
    clickSummary(summaryOf(view)); // 完成后重展开（userExpandedLive 不置位——历史语义）
    view.finalize(asstMessage("t7", [{ type: "thinking", text: "一致文本。" }])); // #149 收养路径
    expect(labelOf(view).textContent).toBe("思考了 1 秒"); // frozenMs 不变（幂等——验收 3）
    expect(detailsOf(view).open).toBe(true); // 重展开态不被 finalize 误收回（历史语义保持）
    await vi.advanceTimersByTimeAsync(5_000);
    expect(labelOf(view).textContent).toBe("思考了 1 秒"); // 零复活零漂移
  });

  it("③-2 重放路径（文本不一致 → 全量重放）：frozenMs 交接保持（adoptTiming 定格值在位即重放词形）", async () => {
    const view = mount("t8");
    view.thinkingDelta(0, "流式中间态。");
    await vi.advanceTimersByTimeAsync(1_230);
    view.thinkingEnd(0);
    await vi.advanceTimersByTimeAsync(5_000); // 定格后时距拉开（幂等严判：采集交接不得重算 frozenMs）
    view.finalize(asstMessage("t8", [{ type: "thinking", text: "权威终稿文本（不一致 → 重放）" }]));
    const replayLabel = view.root.querySelector(".thinking-label") as HTMLElement; // 重放重建的新视图
    expect(replayLabel.textContent).toBe("思考了 1 秒"); // 计时交接定格值不变（幂等——验收 3）
  });
});

describe("Issue #194 ④/⑤ 兼容兜底与历史重放回归（验收 4/5）", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("④-1 旧宿主零 thinking_end：finalize 兜底原语义（定格词形/停表——既有路径零回退）", async () => {
    const view = mount("t9");
    view.thinkingDelta(0, "兜底路径。");
    await vi.advanceTimersByTimeAsync(1_230);
    expect(labelOf(view).textContent).toBe("已思考 1.2 秒"); // thinkingEnd 缺席 → 流动态持续（改造前形态）
    view.finalize(asstMessage("t9", [{ type: "thinking", text: "兜底路径。" }])); // 终稿兜底（验收 4）
    expect(labelOf(view).textContent).toBe("思考了 1 秒");
    await vi.advanceTimersByTimeAsync(5_000);
    expect(labelOf(view).textContent).toBe("思考了 1 秒");
    expect(vi.getTimerCount()).toBe(0);
  });

  it("⑤-1 历史重放零影响：fromUiMessage 静态构造无时源零词形（「思考过程」形态）+ 展开零收回", async () => {
    const view = MessageView.fromUiMessage(
      { id: "t10", role: "assistant", blocks: [{ type: "thinking", text: "历史思考内容" }], timestamp: 1 },
      () => {}
    );
    document.body.appendChild(view.root);
    liveViews.push(view);
    clickSummary(summaryOf(view)); // 历史块展开
    expect(detailsOf(view).open).toBe(true);
    expect(labelOf(view).textContent).toBe("思考过程"); // 无时源回退词形（零杜撰）
    view.thinkingEnd(0); // 防御面：历史视图误触（isLive 恒否）
    expect(detailsOf(view).open).toBe(true); // 零收回（历史语义保持——验收 5）
    expect(labelOf(view).textContent).toBe("思考过程"); // 零词形变化
  });
});

describe("Issue #194 ⑥ main.ts 路由入口（thinking_end 宿主消息 → 流式视图消费面）", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  /** 宿主 → webview 消息（生产 postMessage 通道同构）。 */
  function hostMessage(data: unknown): void {
    window.dispatchEvent(new MessageEvent("message", { data: structuredClone(data) }));
  }

  it("⑥-1 stream_start + thinking_delta（渲染泵 FIFO）→ thinking_end 宿主消息 → 计时定格常驻 + 迟到 delta 文本照常落", async () => {
    const messagesCol = document.getElementById("messages-col") as HTMLElement;
    hostMessage({ kind: "stream_start", messageId: "m-r1" });
    hostMessage({ kind: "thinking_delta", messageId: "m-r1", index: 0, delta: "路由链思考内容。" });
    await vi.advanceTimersByTimeAsync(50); // 渵排干（rAF stub = setTimeout 0）→ 流式块在位
    await vi.advanceTimersByTimeAsync(1_180); // 计时推进（flowTicker 逐拍——末拍 t=1200 → 1.2s 位）
    const messageRoot = messagesCol.querySelector('.message[data-message-id="m-r1"]') as HTMLElement;
    const label = messageRoot.querySelector(".thinking-label") as HTMLElement;
    expect(label.textContent).toBe("已思考 1.2 秒"); // 流动态在位（路由链真形态——末拍 t=1200）
    hostMessage({ kind: "thinking_end", messageId: "m-r1", index: 0 }); // Issue #194 路由入口
    expect(label.textContent).toBe("思考了 1 秒"); // 定格（frozenMs=1180 → round 1）
    await vi.advanceTimersByTimeAsync(5_000);
    expect(label.textContent).toBe("思考了 1 秒"); // 不再持续跳动（验收 1 路由链）
    // 先序 delta 泵内 FIFO 后至零破坏（appendDelta 与定格面正交——文本照常落）：
    hostMessage({ kind: "thinking_delta", messageId: "m-r1", index: 0, delta: "迟至增量。" });
    await vi.advanceTimersByTimeAsync(50);
    const pre = messageRoot.querySelector(".thinking-text") as HTMLElement;
    expect(pre.textContent).toContain("路由链思考内容。"); // 原文在位
    // 终稿收口（跨例零残留：streamingViews 出册 + 定格退订）
    hostMessage({
      kind: "message_final",
      messageId: "m-r1",
      message: asstMessage("m-r1", [{ type: "thinking", text: "路由链思考内容。迟至增量。" }]),
    });
    await vi.advanceTimersByTimeAsync(50);
    expect(label.textContent).toBe("思考了 1 秒"); // 终稿幂等（词形不变——验收 3 路由链）
  });

  it("⑥-2 未知 messageId（迟到/已终稿）→ 零动作零异常（兜底语义幂等）", () => {
    hostMessage({ kind: "thinking_end", messageId: "m-unknown", index: 0 }); // 视图缺席
    const messagesCol = document.getElementById("messages-col") as HTMLElement;
    expect(messagesCol.querySelector('.message[data-message-id="m-unknown"]')).toBeNull(); // 零新建零异常
  });
});
