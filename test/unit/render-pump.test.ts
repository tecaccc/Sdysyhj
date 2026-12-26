// 渲染事件泵单测（Issue #143/#144，批 M3a）：帧预算队列排干 + 同目标合并 + 可见性门控 +
// 诊断计数上报门禁。
// 可控时钟注入（rAF 帧队列 + setTimeout 定时器队列双 shim + 虚拟时钟 advance——messages-
// render-budget.test.ts 同口径）；now 注入驱动帧预算（dispatch 模拟耗时推时钟）。
// 断言面：
//   ① 帧预算：单帧处理条目数 ≤ 预算容许量（8ms / 5ms 模拟耗时 = 2 条），余量留到下一帧；
//   ② 同目标合并：同块连续 delta 合一（合并计数）+ 交错目标保序分离 + toolcall_status
//     尾项覆盖 + toolcall_start 恒首项；
//   ③ 125ms 具底：rAF 阻塞（不冲帧）时定时器保底推进；
//   ④ 可见性门控：隐藏暂停非关键排干；关键（message_final）经具底保序可达；显形恢复续排；
//   ⑤ 诊断（#144）：慢帧 ≥100ms / 卡顿 ≥2s 计数 + stall 上报 10s 节流 + 30s 周期打包 +
//     render_diagnostics 消息形态；
//   ⑥ 旁路结构门（main.ts 分派口）：渲染类恰七 case 经泵、错误/run_state 旁路直发
//     （源面结构断言——P-10 变异：删任一 enqueue 路由即红）。
// P-18 判据锚定：TEST_EXPECTED_* 为测试侧独立字面量（8ms/125ms/100ms/2s/10s/30s——Issue
// #143/#144 正文值）；被测 PUMP_*/RENDER_* 常量仅作驱动推进，不作判据输入。
// P-10 变异自证（/tmp 副本演练，留痕任务单 TASK-076 §3）：
//   变异 ①「帧预算放大 8→800」→ 断言①单帧条目数上限红；变异 ②「合并停用（每条目独立入队）」
//   → 断言②合并计数红；变异 ③「具底停用（不排定时器）」→ 断言③具底推进红；
//   变异 ④「stall 节流失效（恒 0）」→ 断言⑤节流红；还原全绿。

// @vitest-environment jsdom

import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createRenderPump, type RenderPumpAction, type RenderPump } from "../../webview/render/renderPump";
import type { RenderDiagnosticsCounters, UiMessage } from "../../src/panel/messages";

// ---------- P-18 测试侧独立锚定值（Issue 正文权威口径；不 import 被测常量） ----------
const TEST_EXPECTED_FRAME_BUDGET_MS = 8;
const TEST_EXPECTED_FALLBACK_DRAIN_MS = 125;
const TEST_EXPECTED_SLOW_FRAME_MS = 100;
const TEST_EXPECTED_STALL_FRAME_MS = 2000;
const TEST_EXPECTED_STALL_REPORT_THROTTLE_MS = 10_000;
const TEST_EXPECTED_DIAGNOSTICS_INTERVAL_MS = 30_000;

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
let cancelled = new Set<number>();
let nextHandle = 0;
let now = 0;
const realSetTimeout = window.setTimeout;
const realClearTimeout = window.clearTimeout;
const realHidden = Object.getOwnPropertyDescriptor(Document.prototype, "hidden");

/** 冲刷当前已排队帧（模拟一帧到期）。 */
function flushFrame(): void {
  const pending = frameQueue;
  frameQueue = [];
  for (const f of pending) if (!cancelled.has(f.handle)) f.cb(now);
}

/** 推进虚拟时钟：按到期序执行 ≤ now+ms 的未取消定时器回调（不自动冲帧——帧由 flushFrame 显式驱动）。 */
function advance(ms: number): void {
  const target = now + ms;
  for (;;) {
    let due: TimerEntry | null = null;
    for (const t of timerQueue) {
      if (cancelled.has(t.handle)) continue;
      if (t.at <= target && (due === null || t.at < due.at)) due = t;
    }
    if (due === null) break;
    now = due.at;
    timerQueue = timerQueue.filter((t) => t !== due);
    due.cb();
  }
  now = target;
}

function setHidden(hidden: boolean): void {
  Object.defineProperty(document, "hidden", { value: hidden, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
}

interface PumpHarness {
  pump: RenderPump;
  dispatched: RenderPumpAction[];
  posted: { kind: string; counters?: RenderDiagnosticsCounters; reason?: string }[];
  /** 模拟派发耗时可变（慢帧/卡顿夹具：单条目耗时推虚拟时钟制造队内等待）。 */
  setStep(ms: number): void;
}

/** 装配泵：dispatch 记录 + 每条目模拟耗时（推虚拟时钟，可变）；post 记录诊断上报。 */
function mountPump(stepMs = 0): PumpHarness {
  const dispatched: RenderPumpAction[] = [];
  const posted: { kind: string; counters?: RenderDiagnosticsCounters; reason?: string }[] = [];
  let step = stepMs;
  const pump = createRenderPump({
    dispatch: (action) => {
      dispatched.push(action);
      now += step; // 模拟派发耗时（帧预算判据驱动 + 慢帧/卡顿等待采样夹具）
    },
    post: (message) => {
      const m = message as { kind: string; counters?: RenderDiagnosticsCounters; reason?: string };
      posted.push({ kind: m.kind, counters: m.counters, reason: m.reason });
    },
    now: () => now,
  });
  return { pump, dispatched, posted, setStep: (ms: number): void => void (step = ms) };
}

const finalMessage = (id: string): UiMessage => ({
  id,
  role: "assistant",
  blocks: [{ type: "text", text: "final" }],
  timestamp: 1,
});

beforeEach(() => {
  frameQueue = [];
  timerQueue = [];
  cancelled = new Set();
  nextHandle = 0;
  now = 0;
  window.requestAnimationFrame = (cb: FrameCallback): number => {
    const handle = ++nextHandle;
    frameQueue.push({ handle, cb });
    return handle;
  };
  window.cancelAnimationFrame = (handle: number): void => {
    cancelled.add(handle);
  };
  const timerShim = (cb: () => void, delay?: number): number => {
    const handle = ++nextHandle;
    timerQueue.push({ handle, cb, at: now + (delay ?? 0) });
    return handle;
  };
  window.setTimeout = timerShim as unknown as typeof window.setTimeout;
  window.clearTimeout = ((handle?: number): void => {
    if (handle !== undefined) cancelled.add(handle);
  }) as unknown as typeof window.clearTimeout;
  setHidden(false);
});

afterEach(() => {
  window.setTimeout = realSetTimeout;
  window.clearTimeout = realClearTimeout;
  // 先摘实例自有 hidden 覆盖（setHidden 的 defineProperty 产物——留置会永久遮蔽原型 getter
  // 毒化后续用例），再恢复原型描述符
  delete (document as { hidden?: boolean }).hidden;
  if (realHidden) Object.defineProperty(Document.prototype, "hidden", realHidden);
});

describe("Issue #143：帧预算队列排干", () => {
  it("① 单帧处理条目数受帧预算约束：5ms 模拟耗时下每帧 ≤2 条，余量留到下一帧", () => {
    const h = mountPump(5);
    for (let i = 0; i < 10; i++) {
      h.pump.enqueue({ kind: "text_delta", messageId: "m1", index: i, delta: `d${i} ` });
    }
    // 第一帧：预算 8ms——首条 5ms 后仍 ≤8 再派一条（10 > 8 止步）
    flushFrame();
    expect(h.dispatched.length).toBe(2);
    // 第二帧续排余量
    flushFrame();
    expect(h.dispatched.length).toBe(4);
    // 连续冲帧直至排干：总数守恒（10 条不丢）
    for (let i = 0; i < 10; i++) flushFrame();
    expect(h.dispatched.length).toBe(10);
    expect(h.dispatched.map((a) => (a.kind === "text_delta" ? a.index : -1))).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it("① 零耗时条目单帧全排干（预算非限流瓶颈时不清账拖延）", () => {
    const h = mountPump(0);
    for (let i = 0; i < 6; i++) {
      h.pump.enqueue({ kind: "thinking_delta", messageId: "m1", index: i, delta: "t" });
    }
    flushFrame();
    expect(h.dispatched.length).toBe(6);
    expect(h.pump.counters().rafDrains).toBe(1);
  });
});

describe("Issue #143：同目标 delta 合并", () => {
  it("② 同块连续 delta 原地合一条（合并计数）；交错块各自独立保序", () => {
    const h = mountPump();
    h.pump.enqueue({ kind: "text_delta", messageId: "m1", index: 0, delta: "a" });
    h.pump.enqueue({ kind: "text_delta", messageId: "m1", index: 0, delta: "b" });
    h.pump.enqueue({ kind: "text_delta", messageId: "m1", index: 0, delta: "c" });
    h.pump.enqueue({ kind: "thinking_delta", messageId: "m1", index: 1, delta: "x" });
    h.pump.enqueue({ kind: "text_delta", messageId: "m1", index: 0, delta: "d" });
    expect(h.pump.counters().mergedDeltas).toBe(3);
    flushFrame();
    expect(h.dispatched.length).toBe(2); // 块 0 合一 + 块 1 独立
    const first = h.dispatched[0];
    const second = h.dispatched[1];
    expect(first && first.kind === "text_delta" ? first.delta : "").toBe("abcd");
    expect(second && second.kind === "thinking_delta" ? second.delta : "").toBe("x");
  });

  it("② toolcall_status 尾项覆盖（partial 快照后到者胜）+ toolcall_start 恒首项", () => {
    const h = mountPump();
    h.pump.enqueue({ kind: "toolcall_start", messageId: "m1", index: 2, id: "t1", tool: "bash", args: '{"a":1}', summary: "s" });
    h.pump.enqueue({ kind: "toolcall_status", messageId: "m1", toolCallId: "t1", status: "running", output: "partial-1" });
    h.pump.enqueue({ kind: "toolcall_status", messageId: "m1", toolCallId: "t1", status: "success", output: "final-out", outputTruncated: true });
    h.pump.enqueue({ kind: "toolcall_start", messageId: "m1", index: 2, id: "t1", tool: "bash", args: "dup", summary: "dup" });
    flushFrame();
    expect(h.dispatched.length).toBe(2);
    const status = h.dispatched[1];
    expect(status?.kind).toBe("toolcall_status");
    if (status?.kind === "toolcall_status") {
      expect(status.status).toBe("success");
      expect(status.output).toBe("final-out");
      expect(status.outputTruncated).toBe(true);
    }
    const start = h.dispatched[0];
    expect(start?.kind).toBe("toolcall_start");
    if (start?.kind === "toolcall_start") expect(start.args).toBe('{"a":1}'); // 恒首项（后到重复丢弃）
  });

  it("② message_final 后到达的 toolcall_status 不回并（#D-04 迟到状态契约——final 为扫描硬边界）", () => {
    const h = mountPump();
    h.pump.enqueue({ kind: "toolcall_status", messageId: "m1", toolCallId: "t1", status: "running", output: "partial" });
    h.pump.enqueue({ kind: "message_final", messageId: "m1", message: finalMessage("m1") });
    h.pump.enqueue({ kind: "toolcall_status", messageId: "m1", toolCallId: "t1", status: "success", output: "done" });
    // 迟到 success 不得并入 final 之前的 running 槽位（否则被终稿重建覆盖丢失）
    expect(h.pump.counters().mergedDeltas).toBe(0);
    flushFrame();
    expect(h.dispatched.map((a) => a.kind)).toEqual(["toolcall_status", "message_final", "toolcall_status"]);
    const late = h.dispatched[2];
    if (late?.kind === "toolcall_status") {
      expect(late.status).toBe("success");
      expect(late.output).toBe("done");
    }
    // 对照：无 final 隔断时同键 status 仍尾项覆盖合并
    const h2 = mountPump();
    h2.pump.enqueue({ kind: "toolcall_status", messageId: "m2", toolCallId: "t9", status: "running", output: "a" });
    h2.pump.enqueue({ kind: "toolcall_status", messageId: "m2", toolCallId: "t9", status: "success", output: "b" });
    expect(h2.pump.counters().mergedDeltas).toBe(1);
    flushFrame();
    expect(h2.dispatched.length).toBe(1);
    const merged = h2.dispatched[0];
    if (merged?.kind === "toolcall_status") expect(merged.output).toBe("b");
  });

  it("② message_final 尾项覆盖 + maxQueueDepth 采样", () => {
    const h = mountPump();
    h.pump.enqueue({ kind: "message_final", messageId: "m1", message: finalMessage("m1") });
    const second: UiMessage = { ...finalMessage("m1"), blocks: [{ type: "text", text: "v2" }] };
    h.pump.enqueue({ kind: "message_final", messageId: "m1", message: second });
    for (let i = 0; i < 4; i++) h.pump.enqueue({ kind: "text_delta", messageId: "m1", index: i, delta: "d" });
    expect(h.pump.counters().maxQueueDepth).toBe(5);
    flushFrame();
    const finals = h.dispatched.filter((a) => a.kind === "message_final");
    expect(finals.length).toBe(1);
    const f = finals[0];
    if (f?.kind === "message_final") expect(f.message.blocks[0]).toEqual({ type: "text", text: "v2" });
  });
});

describe("Issue #143：125ms 具底 + 可见性门控", () => {
  it("③ rAF 阻塞（不冲帧）时具底定时器保底推进（排干源计数分列）", () => {
    const h = mountPump();
    h.pump.enqueue({ kind: "text_delta", messageId: "m1", index: 0, delta: "d" });
    // 不冲帧（模拟 rAF 被长任务阻塞 125ms）
    advance(TEST_EXPECTED_FALLBACK_DRAIN_MS - 1);
    expect(h.dispatched.length).toBe(0);
    advance(1);
    expect(h.dispatched.length).toBe(1);
    const counters = h.pump.counters();
    expect(counters.fallbackDrains).toBe(1);
    expect(counters.rafDrains).toBe(0);
  });

  it("④ 隐藏暂停非关键排干；显形恢复续排干", () => {
    const h = mountPump();
    setHidden(true);
    h.pump.enqueue({ kind: "text_delta", messageId: "m1", index: 0, delta: "d" });
    advance(TEST_EXPECTED_FALLBACK_DRAIN_MS * 3); // 具底多次到期（浏览器节流形态）
    flushFrame(); // 帧回调即便到达也按隐藏门控暂停
    expect(h.dispatched.length).toBe(0); // 无关键事件 → 暂停
    setHidden(false); // 显形恢复：续排干
    flushFrame();
    expect(h.dispatched.length).toBe(1);
  });

  it("④ 隐藏期关键事件（message_final）保序可达不丢；其后新 delta 暂停", () => {
    const h = mountPump();
    h.pump.enqueue({ kind: "text_delta", messageId: "m1", index: 0, delta: "d1" });
    h.pump.enqueue({ kind: "text_delta", messageId: "m1", index: 0, delta: "d2" });
    h.pump.enqueue({ kind: "message_final", messageId: "m1", message: finalMessage("m1") });
    setHidden(true);
    advance(TEST_EXPECTED_FALLBACK_DRAIN_MS);
    // 关键地平线：先序 delta + final 保序投递可达
    expect(h.dispatched.map((a) => a.kind)).toEqual(["text_delta", "message_final"]);
    const merged = h.dispatched[0];
    if (merged?.kind === "text_delta") expect(merged.delta).toBe("d1d2");
    // final 后新一轮 delta：隐藏期暂停
    h.pump.enqueue({ kind: "text_delta", messageId: "m2", index: 0, delta: "late" });
    advance(TEST_EXPECTED_FALLBACK_DRAIN_MS * 2);
    expect(h.dispatched.length).toBe(2);
    setHidden(false);
    flushFrame();
    expect(h.dispatched.length).toBe(3);
  });
});

describe("Issue #144：诊断计数与上报（采样口径 = 队内等待时延：dispatch - 入队）", () => {
  it("⑤ 慢帧/卡顿计数：单条目耗时 120ms 制造队内等待 ≥100ms 计慢帧；3000ms 计卡顿并触发上报", () => {
    const h = mountPump();
    // 慢帧夹具：条目 A 派发耗时 120ms 推时钟 → 同帧第二条目 B 预算止步留队，下帧派发等待 120ms
    h.setStep(120);
    h.pump.enqueue({ kind: "text_delta", messageId: "m1", index: 0, delta: "A" });
    h.pump.enqueue({ kind: "text_delta", messageId: "m1", index: 1, delta: "B" });
    flushFrame(); // A 派发（等待 0）→ 时钟 120；B 超预算留队
    expect(h.dispatched.length).toBe(1);
    flushFrame(); // B 派发：等待 120ms ∈ [100, 2000) → 慢帧
    expect(h.dispatched.length).toBe(2);
    // 卡顿夹具：同构推进 3000ms 单条目耗时 → 下一帧等待 3000 ≥ 2s → 卡顿 + 上报
    h.setStep(3000);
    h.pump.enqueue({ kind: "text_delta", messageId: "m1", index: 2, delta: "C" });
    h.pump.enqueue({ kind: "text_delta", messageId: "m1", index: 3, delta: "D" });
    flushFrame(); // C 派发（等待 0）→ 时钟 +3000；D 留队
    flushFrame(); // D 派发：等待 3000 ≥ 2s → 卡顿（与慢帧分桶互斥）
    const counters = h.pump.counters();
    expect(counters.slowFrames).toBe(1);
    expect(counters.stalls).toBe(1);
    const stallReports = h.posted.filter((m) => m.reason === "stall");
    expect(stallReports.length).toBe(1); // 首报即时（节流窗自此起算）
    expect(stallReports[0]?.kind).toBe("render_diagnostics");
    expect(stallReports[0]?.counters?.stalls).toBe(1);
    expect(stallReports[0]?.counters?.slowFrames).toBe(1);
  });

  it("⑤ 卡顿 10s 节流：窗内连续卡顿不刷屏（单报），窗外再报", () => {
    const h = mountPump(3000);
    const stallCycle = (): void => {
      h.pump.enqueue({ kind: "text_delta", messageId: "m1", index: 0, delta: "x" });
      h.pump.enqueue({ kind: "text_delta", messageId: "m1", index: 1, delta: "y" });
      flushFrame(); // 首条派发（等待 0）+3s
      flushFrame(); // 次条派发：等待 3s ≥ 2s → 卡顿
    };
    stallCycle(); // 卡顿#1 @3s → 首报（lastStallReportAt = 3s）
    expect(h.posted.filter((m) => m.reason === "stall").length).toBe(1);
    stallCycle(); // 卡顿#2 @6s（距首报 3s < 10s → 节流不刷屏）
    expect(h.pump.counters().stalls).toBe(2);
    expect(h.posted.filter((m) => m.reason === "stall").length).toBe(1);
    advance(TEST_EXPECTED_STALL_REPORT_THROTTLE_MS); // 跨出节流窗（时钟 6s → 16s）
    stallCycle(); // 卡顿#3 @19s（距首报 16s ≥ 10s → 再报）
    expect(h.pump.counters().stalls).toBe(3);
    expect(h.posted.filter((m) => m.reason === "stall").length).toBe(2);
  });

  it("⑤ 30s 周期打包上报（计数面完整随消息携带；正常节奏零慢帧/卡顿）", () => {
    const h = mountPump();
    for (let i = 0; i < 5; i++) {
      h.pump.enqueue({ kind: "text_delta", messageId: "m1", index: i, delta: "d" });
      flushFrame();
      advance(8); // 正常帧节奏（等待 <100ms 零计数）
    }
    expect(h.posted.filter((m) => m.reason === "interval").length).toBe(0); // 30s 内零上报
    advance(TEST_EXPECTED_DIAGNOSTICS_INTERVAL_MS); // 时钟推至 30s+（队空零排干零误报）
    h.pump.enqueue({ kind: "text_delta", messageId: "m1", index: 9, delta: "d" });
    flushFrame();
    const intervals = h.posted.filter((m) => m.reason === "interval");
    expect(intervals.length).toBe(1);
    expect(intervals[0]?.kind).toBe("render_diagnostics");
    const counters = intervals[0]?.counters as RenderDiagnosticsCounters;
    expect(counters.mergedDeltas).toBe(0);
    expect(counters.maxQueueDepth).toBeGreaterThanOrEqual(1);
    expect(counters.rafDrains).toBeGreaterThanOrEqual(6);
    expect(counters.fallbackDrains).toBe(0);
    expect(counters.slowFrames).toBe(0);
    expect(counters.stalls).toBe(0);
  });

  it("⑤ 隐藏期派发不计慢帧/卡顿（后台 rAF 挂起为用户暂停非卡顿）；具底关键地平线可达", () => {
    const h = mountPump();
    setHidden(true);
    // 隐藏窗入队：具底 125ms 后关键地平线保序投递（delta 先序 + final 可达）——等待 125ms
    // 在可见窗计慢帧，隐藏期为用户暂停不计
    h.pump.enqueue({ kind: "text_delta", messageId: "m1", index: 0, delta: "d1" });
    h.pump.enqueue({ kind: "text_delta", messageId: "m1", index: 1, delta: "d2" });
    h.pump.enqueue({ kind: "message_final", messageId: "m1", message: finalMessage("m1") });
    advance(TEST_EXPECTED_FALLBACK_DRAIN_MS);
    expect(h.dispatched.map((a) => a.kind)).toEqual(["text_delta", "text_delta", "message_final"]);
    const counters = h.pump.counters();
    expect(counters.stalls).toBe(0);
    expect(counters.slowFrames).toBe(0); // 隐藏期等待不计数
    expect(counters.fallbackDrains).toBe(1);
    // 显形恢复：无残余条目零重派
    setHidden(false);
    flushFrame();
    expect(h.dispatched.length).toBe(3);
  });
});

describe("Issue #143：旁路结构门（main.ts 分派口——渲染类恰七 case 经泵）", () => {
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
  const mainSrc = (): string => fs.readFileSync(path.join(root, "webview/main.ts"), "utf8");

  it("⑥ 渲染类七成员经泵入队；错误/run_state 旁路直发不经泵", () => {
    const src = mainSrc();
    // 视图面恰八条 enqueue 路由（user_message/stream_start/text_delta/thinking_delta/
    // toolcall_start/toolcall_delta/toolcall_status/message_final——Issue #143 接入面；
    // user_message 随帧派发保 DOM 追加序 FIFO）
    expect(src.match(/renderPump\.enqueue\(/g)?.length).toBe(8);
    // 旁路直发：error / run_state case 体内零 enqueue（abort 确认/错误类不经队列）
    const armOf = (kind: string): string => {
      const start = src.indexOf(`case "${kind}"`);
      expect(start).toBeGreaterThan(-1);
      const next = src.indexOf("case ", start + 1);
      return src.slice(start, next === -1 ? undefined : next);
    };
    for (const bypass of ["error", "run_state"]) {
      expect(armOf(bypass).match(/renderPump\.enqueue\(/g)?.length ?? 0).toBe(0);
    }
  });
});
