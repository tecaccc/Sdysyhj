// 运行时性能门禁（R-37 / Issue #39 历史锚 → Issue #146 批 M3a 三档重锚）。
// 对象 = 流式正文自适应节流档位：v0.1.15 纯 rAF 形态下，大 buffer 每帧全量重排成本随尺寸
// 线性增长 → 主线程饱和（R-05 机制类 ×18 频率复现）；R-37 两常量（8KB rAF 线 / 80ms 单档）
// 随 #146 增量渲染升级退役，收敛为三档参数（webview/render/streamText.ts TEXT_RENDER_*）：
//   ≤8KB → rAF 按帧合批（#D-09/Issue #35 平滑域保持——帧回调即渲染，不等任何定时器）；
//   8–32KB → 50ms setTimeout；>32KB → 100ms setTimeout。
// 门禁形态 = 可控时钟注入（rAF 帧队列 + setTimeout 定时器队列双 shim + 虚拟时钟 advance），
// 断言确定性可判定，四面：
//   ① 8–32KB 档：渲染调度间隔 ≥ TEST_EXPECTED_TIER2_THROTTLE_MS（50ms，非每帧）——纯 rAF
//     （每帧渲染）回退时间隔 ≈16ms，此处必红；
//   ② >32KB 档：调度间隔 ≥ TEST_EXPECTED_TIER3_THROTTLE_MS（100ms）；
//   ③ 小 buffer 域 + 阈值端点：≤8192 恒 rAF 档（帧回调即渲染，不等定时器——#D-09 行为
//     契约；端点判据锚定测试侧值：被测阈值上调即红）；
//   ④ 升档切换 + finalize 兜底：悬挂 rAF 跨 8KB 阈值即取消改排定时器（帧冲刷不渲染已越阈
//     buffer）；message_final 权威终稿不受悬挂定时器迟到回调污染（buffer 重置点，全量重排兜底）。
// 同负载对比数字（量级代表性口径：node v24.19.0 + jsdom 31.0.1、生产 markdown.ts 同参 esbuild
// bundle、marked 18.2.1/dompurify 3.5.1/hljs 11.12.0 与 lock 一致、帧预算 16.67ms；
// 来源 = docs/review/report-2026-12-09b.md §1.2 第 25 轮 b 会话独立剖析）：
//   散文 2KB 4.57ms/帧（27%）｜ 8KB 9.21ms（55%）｜ 32KB 32.29ms（194%）｜ 64KB 54.23ms（325%）
//   代码重 8KB 55.29ms（332%）｜ 32KB 220.64ms（1324%）
// #146 增量重析后单帧成本与累计长度无关（稳定前缀零重触 + 尾段重析，#39 根治口径——行为
// 门禁在 test/unit/stream-text-incremental.test.ts ①/⑦；本门禁保持「节流档位生效」可判定面，
// TASK-019 §1.2 二者其一即门禁成立的口径随迁）。无空行长尾段（boundary 无法推进）时单帧
// 重析量仍随累计增长——三档节流为该负载域的成本上限器（50/100ms 档即本门禁断言面）。
//
// P-18 契约锚定（Issue #42/R-40，TASK-023）：断言判据一律测试侧独立字面量（TEST_EXPECTED_*
// = Issue #146 正文三档值），不 import 被测 TEXT_RENDER_* 常量（判据/驱动分离——被测常量
// 漂移即红；本文件零被测常量 import，advance 全用测试侧值驱动）。
// P-10 变异自证（/tmp 副本注入演练，零仓库污染用后即清；结果留 TEST_EXPECTED_* 定义注）：
//   ① TEXT_RENDER_TIER1_RAF_LIMIT_BYTES 8192→16384（上调）→ 红：断言③ 阈值端点 8192 码元
//     被误判入定时器档、帧冲刷不渲染；
//   ② TEXT_RENDER_TIER2_LIMIT_BYTES 32768→8192（下调）→ 红：断言① 8KB+1 码元被误判
//     100ms 档，50ms 步进不渲染；
//   ③ TEXT_RENDER_TIER2_THROTTLE_MS 50→10（下调）→ 红：断言① 首渲染 10ms < 50 + 间隔 < 50；
//   ④ TEXT_RENDER_TIER3_THROTTLE_MS 100→300（上调）→ 红：断言② 100ms 步进未到期不渲染；
//   还原后 4/4 全绿（对照腿 = 改造前 R37 门禁同变异口径 4 向红，TASK-024-p18-anchor.md）。

// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MessageView } from "../../webview/render/messages";
import type { UiMessage } from "../../src/panel/messages";

/** P-18 测试侧独立锚定值（Issue #146 正文三档权威口径；零被测常量 import）。 */
const TEST_EXPECTED_TIER1_RAF_LIMIT = 8192;
const TEST_EXPECTED_TIER2_LIMIT = 32768;
const TEST_EXPECTED_TIER2_THROTTLE_MS = 50;
const TEST_EXPECTED_TIER3_THROTTLE_MS = 100;

type FrameCallback = (t: number) => void;
interface FrameEntry {
  handle: number;
  cb: FrameCallback;
}
interface TimerEntry {
  handle: number;
  cb: () => void;
  at: number;
}

let frameQueue: FrameEntry[] = [];
let timerQueue: TimerEntry[] = [];
let cancelledHandles = new Set<number>();
let nextHandle = 0;
let now = 0;
const realSetTimeout = window.setTimeout;
const realClearTimeout = window.clearTimeout;

function flushFrame(): void {
  const pending = frameQueue;
  frameQueue = [];
  for (const f of pending) if (!cancelledHandles.has(f.handle)) f.cb(now);
}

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
  const timerShim = (cb: () => void, delay?: number): number => {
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

/** 无空行散文语料（boundary 不可推进的尾段负载域——三档节流为其成本上限器）。 */
const unbrokenProse = (units: number): string => "word ".repeat(Math.ceil(units / 5));

describe("TextBlockView 三档自适应节流（Issue #146 重锚——首个运行时性能门禁后继）", () => {
  it("① 8–32KB 档：渲染调度间隔 ≥ TEST_EXPECTED_TIER2_THROTTLE_MS（非每帧）", () => {
    const view = mountAssistant();
    // 16KB 量级首块（档内：>8KB 且 ≤32KB）
    view.textDelta(0, unbrokenProse(16 * 1024));
    flushFrame();
    expect(mdText(view)).toBe(""); // 帧回调与渲染解耦（纯 rAF 回退在此即渲染 → 必红）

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
    const STEPS = 40; // 640ms 流式窗
    for (let i = 0; i < STEPS; i++) {
      view.textDelta(0, "tail ");
      flushFrame();
      advance(FRAME_MS);
      pollRender();
    }
    expect(renderTimes.length, "流式窗内 8–32KB 档须有中间渲染").toBeGreaterThan(0);
    expect(renderTimes[0]).toBeGreaterThanOrEqual(TEST_EXPECTED_TIER2_THROTTLE_MS);
    for (let i = 1; i < renderTimes.length; i++) {
      expect(
        renderTimes[i] - renderTimes[i - 1],
        `第 ${i} 次渲染间隔 ${renderTimes[i] - renderTimes[i - 1]}ms < 50ms 档值`
      ).toBeGreaterThanOrEqual(TEST_EXPECTED_TIER2_THROTTLE_MS);
    }
    expect(renderTimes.length).toBeLessThanOrEqual(
      Math.floor((STEPS * FRAME_MS) / TEST_EXPECTED_TIER2_THROTTLE_MS) + 1
    );
  });

  it("② >32KB 档：渲染调度间隔 ≥ TEST_EXPECTED_TIER3_THROTTLE_MS（100ms）", () => {
    const view = mountAssistant();
    view.textDelta(0, unbrokenProse(TEST_EXPECTED_TIER2_LIMIT + 1024));
    flushFrame();
    expect(mdText(view)).toBe("");
    const renderTimes: number[] = [];
    let lastText = "";
    const FRAME_MS = 16;
    const STEPS = 50; // 800ms 流式窗
    for (let i = 0; i < STEPS; i++) {
      view.textDelta(0, "tail ");
      flushFrame();
      advance(FRAME_MS);
      const text = mdText(view);
      if (text !== lastText) {
        lastText = text;
        renderTimes.push(now);
      }
    }
    expect(renderTimes.length).toBeGreaterThan(0);
    expect(renderTimes[0]).toBeGreaterThanOrEqual(TEST_EXPECTED_TIER3_THROTTLE_MS);
    for (let i = 1; i < renderTimes.length; i++) {
      expect(renderTimes[i] - renderTimes[i - 1]).toBeGreaterThanOrEqual(TEST_EXPECTED_TIER3_THROTTLE_MS);
    }
    expect(renderTimes.length).toBeLessThanOrEqual(
      Math.floor((STEPS * FRAME_MS) / TEST_EXPECTED_TIER3_THROTTLE_MS) + 1
    );
  });

  it("③ ≤ TEST_EXPECTED_TIER1_RAF_LIMIT：rAF 路径生效（帧回调即渲染，阈值端点含）", () => {
    const view = mountAssistant();
    view.textDelta(0, "hello ");
    expect(mdText(view)).toBe(""); // 未冲帧不渲染（任何定时器路径此刻都不应已渲染）
    flushFrame();
    expect(mdText(view)).toContain("hello "); // 帧回调即上屏（大 buffer 退让不波及平滑域）
    view.textDelta(0, "world");
    flushFrame();
    expect(mdText(view)).toContain("hello world");
    // 阈值端点：恰 8192 码元仍走 rAF 档（判据 = 测试侧值——被测阈值上调即红）
    const boundary = mountAssistant();
    boundary.textDelta(0, "x".repeat(TEST_EXPECTED_TIER1_RAF_LIMIT));
    expect(mdText(boundary)).toBe("");
    flushFrame();
    expect(mdText(boundary).length).toBeGreaterThanOrEqual(TEST_EXPECTED_TIER1_RAF_LIMIT);
  });

  it("④ 升档切换：悬挂 rAF 跨 8KB 阈值即取消改排 50ms 定时器（帧冲刷不渲染越阈 buffer）", () => {
    const view = mountAssistant();
    view.textDelta(0, "small ");
    // 追加跨阈值 delta（6 + 8192 码元 > 阈值）→ 升档（跨阈值驱动锚定测试侧值）
    view.textDelta(0, "x".repeat(TEST_EXPECTED_TIER1_RAF_LIMIT));
    flushFrame(); // 升档清理正确时此帧不得渲染（悬挂 rAF 未清则按帧渲染越阈 buffer）
    expect(mdText(view)).toBe("");
    advance(TEST_EXPECTED_TIER2_THROTTLE_MS - 1);
    expect(mdText(view)).toBe("");
    advance(1);
    expect(mdText(view)).toContain("small ");
    expect(mdText(view).length).toBeGreaterThan(TEST_EXPECTED_TIER1_RAF_LIMIT);
  });

  it("④ finalize 兜底：悬挂定时器到期不污染权威终稿（buffer 重置点全量重排）", () => {
    const view = mountAssistant();
    view.textDelta(0, "streaming partial ");
    view.textDelta(0, unbrokenProse(TEST_EXPECTED_TIER2_LIMIT + 1024)); // 100ms 档悬挂中
    const finalMessage: UiMessage = {
      id: "msg-1",
      role: "assistant",
      blocks: [{ type: "text", text: "FINAL authoritative text" }],
      timestamp: 1_770_000_000_000,
    };
    view.finalize(finalMessage);
    expect(mdText(view)).toContain("FINAL authoritative text");
    // 悬挂句柄到期 + 帧冲刷：迟到回调不得把终稿改回流式中间态（advance = 测试侧档值驱动，
    // 跨被测任何节流值窗使迟到回调真正执行）
    advance(TEST_EXPECTED_TIER3_THROTTLE_MS);
    flushFrame();
    expect(mdText(view)).toContain("FINAL authoritative text");
    expect(mdText(view)).not.toContain("streaming partial");
  });
});
