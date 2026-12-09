// 首个运行时性能门禁（R-37 / Issue #39，TASK-019 交付物 2；P-01/P-02 语义在本仓首个载体）。
// 对象 = TextBlockView 节流分档的调度粒度：v0.1.15 纯 rAF 形态下，大 buffer 每帧全量重排
// （整 buffer marked.parse + DOMPurify + innerHTML）成本随尺寸线性增长，长/代码重回复单帧
// 即超 16.67ms 帧预算 → 流式主线程饱和（R-05 机制类 ×18 频率复现）。
// 门禁形态 = 可控时钟注入（rAF 帧队列 + setTimeout 定时器队列双 shim + 虚拟时钟 advance），
// 断言确定性可判定，三面：
//   ① 大 buffer（> R37_RAF_LIMIT_BYTES）渲染调度间隔 ≥ R37_RENDER_THROTTLE_MS（80ms，非每帧）
//     ——纯 rAF（每帧渲染）回退时间隔 ≈16ms，此处必红；
//   ② 小 buffer（≤ 阈值）rAF 路径生效：帧回调即渲染，不等任何定时器（#D-09 平滑域不回退，
//     阈值端点 ≤ 含）；
//   ③ 分档切换句柄清理：升档（悬挂 rAF 跨阈值 → 取消，改由节流定时器接管）+ finalize
//     （buffer 重置/降档点，悬挂定时器与帧回调均不得污染权威终稿——全量重排兜底）。
// 既有 test/unit/messages.test.ts 四断言（小 buffer 域 rAF 行为契约）零改动、不受分档影响。
//
// 同负载对比数字（量级代表性口径：node v24.19.0 + jsdom 31.0.1、生产 markdown.ts 同参 esbuild
// bundle、marked 18.2.1/dompurify 3.5.1/hljs 11.12.0 与 lock 一致、帧预算 16.67ms；
// 来源 = docs/review/report-2026-12-09b.md §1.2 第 25 轮 b 会话独立剖析，三源互证见
// docs/review/report-2026-12-09c.md §1.2 c 会话独立复测）：
//   散文   2KB 4.57ms/帧（27%）｜ 8KB  9.21ms（55%）｜ 32KB 32.29ms（194%）｜ 64KB 54.23ms（325%）
//   代码重 8KB 55.29ms（332%，三轮收敛 54.71/55.29/55.85）｜ 32KB 220.64ms（1324%）
//   32KB 流程全程 CPU 模拟：结构化语料主线程独占 128%（饱和）；rAF vs 300ms 节流 CPU 放大恒 18.0×
// 本门禁取「节流粒度分档生效」为可判定断言面（TASK-019 §1.2：单帧成本 < 预算 或 分档生效，
// 二者其一即门禁成立）——渲染耗时数字属环境敏感量（jsdom DOM 相偏慢、浏览器未计），
// 留注释口径不进断言；32KB 大 buffer 负载与本门禁 ① 同量级。

// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MessageView, R37_RAF_LIMIT_BYTES, R37_RENDER_THROTTLE_MS } from "../../webview/render/messages";
import type { UiMessage } from "../../src/panel/messages";

type FrameCallback = (t: number) => void;
type TimerCallback = () => void;
interface FrameEntry {
  handle: number;
  cb: FrameCallback;
}
interface TimerEntry {
  handle: number;
  cb: TimerCallback;
  at: number;
}

let frameQueue: FrameEntry[] = [];
let timerQueue: TimerEntry[] = [];
let cancelledHandles = new Set<number>();
let nextHandle = 0;
/** 虚拟时钟（ms）：仅由 advance() 与定时器到期推进，全整数步进（消除浮点边界）。 */
let now = 0;
const realSetTimeout = window.setTimeout;
const realClearTimeout = window.clearTimeout;

/** 冲刷当前已排队帧（模拟一帧到期）：执行未被 cancelAnimationFrame 取消的回调。 */
function flushFrame(): void {
  const pending = frameQueue;
  frameQueue = [];
  for (const f of pending) if (!cancelledHandles.has(f.handle)) f.cb(now);
}

/** 推进虚拟时钟：按到期序执行 ≤ now+ms 的未取消定时器回调。帧不随时钟自动到期——由
 *  flushFrame() 显式驱动，用以证明大 buffer 域渲染与帧回调解耦（纯 rAF 回退在帧冲刷即渲染）。 */
function advance(ms: number): void {
  const target = now + ms;
  for (;;) {
    let due: TimerEntry | null = null;
    for (const t of timerQueue) {
      if (cancelledHandles.has(t.handle)) continue;
      if (t.at <= target && (due === null || t.at < due.at)) due = t;
    }
    if (due === null) break;
    now = due.at;
    timerQueue = timerQueue.filter((t) => t !== due);
    due.cb();
  }
  now = target;
}

beforeEach(() => {
  frameQueue = [];
  timerQueue = [];
  cancelledHandles = new Set();
  nextHandle = 0;
  now = 0;
  window.requestAnimationFrame = (cb: FrameCallback): number => {
    const handle = ++nextHandle;
    frameQueue.push({ handle, cb });
    return handle;
  };
  window.cancelAnimationFrame = (handle: number): void => {
    cancelledHandles.add(handle);
  };
  // setTimeout/clearTimeout shim：回调入队挂虚拟时钟，不经真实事件循环（可控时钟注入）。
  const timerShim = (cb: TimerCallback, delay?: number): number => {
    const handle = ++nextHandle;
    timerQueue.push({ handle, cb, at: now + (delay ?? 0) });
    return handle;
  };
  window.setTimeout = timerShim as unknown as typeof window.setTimeout;
  window.clearTimeout = ((handle?: number): void => {
    if (handle !== undefined) cancelledHandles.add(handle);
  }) as unknown as typeof window.clearTimeout;
});

afterEach(() => {
  // 恢复 jsdom 原生定时器（jsdom 内部计时行为不受本文件 shim 影响）
  window.setTimeout = realSetTimeout;
  window.clearTimeout = realClearTimeout;
});

function mountAssistant(): MessageView {
  const view = new MessageView("msg-1", "assistant", () => {});
  document.body.appendChild(view.root);
  return view;
}

const mdText = (view: MessageView): string =>
  (view.root.querySelector(".blk-text .md") as HTMLElement | null)?.textContent ?? "";

/** 散文形态大 buffer 语料（重复段；码元数 ≥ bytes 传入值，量级对齐剖析 32KB 负载档）。 */
const largeProse = (units: number): string => "word ".repeat(Math.ceil(units / 5));

describe("TextBlockView 分档节流（R-37 / Issue #39 首个运行时性能门禁）", () => {
  it("① 大 buffer（> R37_RAF_LIMIT_BYTES）渲染调度间隔 ≥ R37_RENDER_THROTTLE_MS（非每帧）", () => {
    const view = mountAssistant();
    // 32KB 量级首块（同负载对比：第 25 轮 b 剖析 = 32.29ms/帧 = 帧预算 194%，纯 rAF 主线程饱和；
    // 80ms 节流将该负载 CPU 占空比压至 ~40% = 32.29/80）
    view.textDelta(0, largeProse(32 * 1024));
    // 首块即大 buffer 档：帧冲刷不得渲染（渲染与帧回调必须解耦）
    flushFrame();
    expect(mdText(view)).toBe("");

    // 流式负载：每帧（16ms，60fps 帧间隔整数化）到达一次 delta，同时冲帧 + 推进虚拟时钟，
    // 按 DOM 内容变化采样渲染时刻（全量重排含全部已到 delta，内容逐次不同 → 可采样）。
    const renderTimes: number[] = [];
    let lastText = "";
    const pollRender = (): void => {
      const text = mdText(view);
      if (text !== lastText) {
        lastText = text;
        renderTimes.push(now);
      }
    };
    const FRAME_MS = 16;
    const STEPS = 30; // 480ms 流式窗
    for (let i = 0; i < STEPS; i++) {
      view.textDelta(0, "tail ");
      flushFrame(); // 纯 rAF（每帧渲染）回退在此即渲染 → 下方间隔断言必红
      advance(FRAME_MS);
      pollRender();
    }

    // 负载确被渲染（分档 ≠ 永不渲染：流式中间态须可见，finalize 兜底之外不得丢帧级可见性）
    expect(renderTimes.length, "480ms 流式窗内大 buffer 须有中间渲染").toBeGreaterThan(0);
    // 首次渲染不早于节流值（大 buffer 首渲染同样走 80ms 定时器，非首帧即时）
    expect(renderTimes[0]).toBeGreaterThanOrEqual(R37_RENDER_THROTTLE_MS);
    // 核心断言：相邻渲染调度间隔 ≥ 80ms（非每帧）——纯 rAF 回退间隔 ≈16ms，必红
    for (let i = 1; i < renderTimes.length; i++) {
      expect(
        renderTimes[i] - renderTimes[i - 1],
        `第 ${i} 次渲染间隔 ${renderTimes[i] - renderTimes[i - 1]}ms < 节流值 ${R37_RENDER_THROTTLE_MS}ms`
      ).toBeGreaterThanOrEqual(R37_RENDER_THROTTLE_MS);
    }
    // “非每帧”量化对照：~30 帧流式窗内渲染次数 ≤ 时窗/节流值 + 1（纯 rAF = ~30 次）
    expect(renderTimes.length).toBeLessThanOrEqual(
      Math.floor((STEPS * FRAME_MS) / R37_RENDER_THROTTLE_MS) + 1
    );
  });

  it("② 小 buffer（≤ R37_RAF_LIMIT_BYTES）rAF 路径生效：帧回调即渲染，不等任何定时器", () => {
    const view = mountAssistant();
    view.textDelta(0, "hello ");
    // 未冲帧、未推进时钟：任何定时器路径（80ms/300ms）此刻都不应已渲染
    expect(mdText(view)).toBe("");
    // 帧回调即上屏——大 buffer 退让不得波及小 buffer 平滑域（#D-09 行为契约）
    flushFrame();
    expect(mdText(view)).toContain("hello ");
    // 帧内合批 + 帧后再调度（既有 messages.test.ts ①②③ 契约在分档后的再证）
    view.textDelta(0, "world");
    flushFrame();
    expect(mdText(view)).toContain("hello world");
    // 阈值端点：恰在 R37_RAF_LIMIT_BYTES（≤ 含端点）仍走 rAF 档（判据 = buffer.length > 阈值）
    const boundary = mountAssistant();
    boundary.textDelta(0, "x".repeat(R37_RAF_LIMIT_BYTES));
    expect(mdText(boundary)).toBe("");
    flushFrame();
    expect(mdText(boundary).length).toBeGreaterThanOrEqual(R37_RAF_LIMIT_BYTES);
  });

  it("③ 分档升档切换：悬挂 rAF 句柄清理，跨阈值后由节流定时器接管（非帧回调）", () => {
    const view = mountAssistant();
    // 小 buffer → rAF 档句柄悬挂
    view.textDelta(0, "small ");
    // 追加跨阈值 delta（6 + 8192 = 8198 码元 > 8192）→ 升档
    view.textDelta(0, "x".repeat(R37_RAF_LIMIT_BYTES));
    // 帧到期：升档清理正确时此帧不得渲染（悬挂 rAF 未清则此处按帧渲染已越阈 buffer）
    flushFrame();
    expect(mdText(view)).toBe("");
    // 节流定时器接管：79ms 不渲染，80ms 到期渲染
    advance(R37_RENDER_THROTTLE_MS - 1);
    expect(mdText(view)).toBe("");
    advance(1);
    expect(mdText(view)).toContain("small ");
    expect(mdText(view).length).toBeGreaterThan(R37_RAF_LIMIT_BYTES);
  });

  it("③ finalize 兜底（buffer 重置/降档点）：大 buffer 悬挂定时器到期不污染权威终稿", () => {
    const view = mountAssistant();
    view.textDelta(0, "streaming partial ");
    // 大 buffer 档：80ms 定时器悬挂中（未到期）
    view.textDelta(0, largeProse(32 * 1024));
    // message_final 抢在定时器到期前到达：整体替换 + 权威终稿（全量重排兜底，终态一致）
    const finalMessage: UiMessage = {
      id: "msg-1",
      role: "assistant",
      blocks: [{ type: "text", text: "FINAL authoritative text" }],
      timestamp: 1_770_000_000_000,
    };
    view.finalize(finalMessage);
    expect(mdText(view)).toContain("FINAL authoritative text");
    // 悬挂句柄到期（时钟推进 80ms + 帧冲刷）：迟到回调不得把终稿改回流式中间态
    advance(R37_RENDER_THROTTLE_MS);
    flushFrame();
    expect(mdText(view)).toContain("FINAL authoritative text");
    expect(mdText(view)).not.toContain("streaming partial");
  });
});
