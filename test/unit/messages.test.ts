// MessageView 流式渲染单测（#D-09/Issue #35 回归守护）：TextBlockView 节流粒度
// 300ms setTimeout → rAF 对齐 ThinkingBlockView 的修复契约。
// jsdom 无原生 rAF（无 pretendToBeVisual），注入可控帧队列 shim：flushFrame() 模拟一帧
// 到期（不推进真实时钟——若回退为 300ms setTimeout，帧冲刷不触发渲染，断言必红，无需
// 假时钟/真实等待）。断言面四条：
//   ① 首帧即时：delta 后首帧即上屏（不等 300ms）；渲染不早于帧回调（保持合批前提）；
//   ② 同帧合批：帧内连续多 delta 合为一次帧渲染（增量渲染后 = 尾段一次重渲染，#146 重锚）；
//   ③ 帧后新 delta 必再调度（禁跳过渲染——空转帧可无渲染，buffer 有新 delta 不可丢）；
//   ④ 权威终稿免疫：finalize 后冲刷残留帧不污染终稿 DOM（MessageView.finalize 整体替换，
//     TextBlockView.finalize 取消未决帧防迟到重排）。
// #D-10（CSS 定宽）无布局断言面（jsdom 无布局引擎），人工核验声明见 docs/tasks/TASK-018。

// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from "vitest";
import { MessageView } from "../../webview/render/messages";
import type { UiMessage } from "../../src/panel/messages";

type FrameCallback = (t: number) => void;
interface Frame {
  handle: number;
  cb: FrameCallback;
}
let frameQueue: Frame[] = [];
let cancelledHandles = new Set<number>();
let nextHandle = 0;

/** 冲刷当前已排队帧（模拟一帧到期）：执行未被 cancelAnimationFrame 取消的回调。 */
function flushFrame(): void {
  const pending = frameQueue;
  frameQueue = [];
  for (const f of pending) if (!cancelledHandles.has(f.handle)) f.cb(Date.now());
}

beforeEach(() => {
  frameQueue = [];
  cancelledHandles = new Set();
  nextHandle = 0;
  window.requestAnimationFrame = (cb: FrameCallback): number => {
    const handle = ++nextHandle;
    frameQueue.push({ handle, cb });
    return handle;
  };
  window.cancelAnimationFrame = (handle: number): void => {
    cancelledHandles.add(handle);
  };
});

function mountAssistant(): MessageView {
  const view = new MessageView("msg-1", "assistant", () => {});
  document.body.appendChild(view.root);
  return view;
}

const mdText = (view: MessageView): string =>
  (view.root.querySelector(".blk-text .md") as HTMLElement | null)?.textContent ?? "";

describe("TextBlockView rAF 合批（#D-09 / Issue #35 流式正文平滑）", () => {
  it("① 首帧即时：delta 在首个 rAF 帧上屏，渲染不早于帧回调（无 300ms 定时器等待）", () => {
    const view = mountAssistant();
    view.textDelta(0, "hello ");

    // 帧回调前不渲染（合批前提：delta 只入 buffer + 排帧）
    expect(mdText(view)).toBe("");
    flushFrame();
    // 首帧即上屏——300ms setTimeout 节流回退时此处必红（帧冲刷不触发任何渲染）
    expect(mdText(view)).toContain("hello ");
  });

  it("② 同帧合批：帧内连续多 delta 合为一次帧渲染（整 buffer 全量重排）", () => {
    const view = mountAssistant();
    view.textDelta(0, "hello ");
    view.textDelta(0, "wor");
    view.textDelta(0, "ld");
    flushFrame();
    expect(mdText(view)).toContain("hello world");
    // 同批 delta 恰一帧：此后无新 delta，再冲刷为空转帧（无渲染、内容不变）
    flushFrame();
    expect(mdText(view)).toContain("hello world");
  });

  it("③ 帧后新 delta 必再调度：上一帧已冲刷，新到 delta 仍获下一帧渲染（禁跳过渲染）", () => {
    const view = mountAssistant();
    view.textDelta(0, "first ");
    flushFrame();
    expect(mdText(view)).toContain("first ");

    view.textDelta(0, "second");
    // 若调度在冲刷后丢失（跳过渲染），此帧后 buffer 增量永不上屏
    flushFrame();
    expect(mdText(view)).toContain("first second");
  });

  it("④ 权威终稿免疫：message_final 后冲刷残留帧，终稿 DOM 不被迟到重排污染", () => {
    const view = mountAssistant();
    view.textDelta(0, "partial del");
    // 不冲刷（模拟 message_final 抢在帧回调前到达）：finalize 整体替换 + 取消未决帧
    const finalMessage: UiMessage = {
      id: "msg-1",
      role: "assistant",
      blocks: [{ type: "text", text: "FINAL authoritative text" }],
      timestamp: 1_770_000_000_000,
    };
    view.finalize(finalMessage);
    expect(mdText(view)).toContain("FINAL authoritative text");

    // 残留帧到期：迟到回调不得把终稿改回流式中间态
    flushFrame();
    expect(mdText(view)).toContain("FINAL authoritative text");
    expect(mdText(view)).not.toContain("partial del");
  });
});
