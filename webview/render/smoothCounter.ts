// 增值计数显示线性插值平滑（Issue #176，批 L）：目标值/显示值分离的共享计数器。
//
// 现状问题（#176 正文诊断）：增值显示面直接消费到达即渲染的突发数据——thinking.chars
// 网络批 +230 直渲、usage 弧值变整弧跳变。本模块把「权威目标值」（突发到达）与「显示值」
// （追赶）分离，显示值以有界线性速率逼近目标——追赶时长 = clamp(|Δ|/maxRatePerMs,
// SMOOTH_CHASE_MIN_MS, maxChaseMs) 三档合一：
//   · 速率封顶档（|Δ|/rate 落界内）：恒速线性逼近——大增量追赶时长随增量线性放大；
//   · 固定时长档（min 下限主导）：小增量恒 ~SMOOTH_CHASE_MIN_MS 线性逼近（视觉节奏稳定，
//     Issue 方案节「~400ms 固定追赶时长档」字面锚）；
//   · 上限封顶（maxChaseMs）：特大单批增量追赶窗有界（显示值滞后不随增量无限拉长）。
//
// 定格权威零漂移（#176 方案 3）：snap() 后显示值立即 = 权威目标（finalize/freeze 路径消费，
// 显示值永不滞留追赶中途值）；追赶完成（p ≥ 1）亦直接赋值目标（非算术合成——IEEE754
// a+(b-a) 不保证 === b，赋值口径根除终值浮点残差）。
//
// 驱动共乘（#176 方案 1，#155 共乘先例）：本模块纯逻辑零 DOM 零定时器——驱动由消费面共乘
// 各自既有 rAF/interval 单源：thinking.chars = #164 既有 500ms 节流自续（messages.ts
// scheduleCountRefresh——追赶未达即重挂同一节流句柄）；usage 弧 = rAF 帧设施自续环
// （main.ts scheduleUsageArcChase——caret.ts pending+rAF 同构先例，静止即自停；非
// setInterval/timeout 定时器）。本批全仓零新增 setInterval/setTimeout（勿每计数面新开
// 定时器——#155 反面形态）。
//
// 数值插值 ≠ 装饰动效（#176 方案 4）：本插值属信息可读性域（计数进度语义——数值为信息），
// #157 三层动效门控不适用——门控关（prefers-reduced-motion）时数值仍线性追赶（reduce
// 用户同样需要可读的线性计数进度；装饰动效关停不携带信息，数值追赶承载信息故不可关）。
// 本模块零 motionEnabled() 消费即该口径的结构锚。
//
// P-18 注记：SMOOTH_CHASE_MIN_MS 导出仅为行为描述面；门禁判据一律测试侧独立字面量锚定
// （test/unit/smooth-counter.test.ts TEST_EXPECTED_*——实现常量漂移即红）。

/** 追赶时长下限（Issue #176 方案节「~400ms」字面锚）：小增量固定 ~400ms 线性逼近。 */
export const SMOOTH_CHASE_MIN_MS = 400;

/** 追赶选项（值单位由消费面定义：thinking = 字符数，usage 弧 = 百分比整数）。 */
export interface SmoothCounterOptions {
  /** 追赶速率封顶（值单位/ms）：|Δ|/rate 落界内 = 恒速线性逼近（研发定夺留痕见消费点注释）。 */
  maxRatePerMs: number;
  /** 追赶时长上限（特大增量有界；≤0 = 禁插值——追赶窗坍缩为直跳，变异探针面）。 */
  maxChaseMs: number;
  /** 时钟注入（默认 Date.now；测试可控时钟——P-18：仅驱动行为，不作门禁判据输入）。 */
  now?: () => number;
}

/** 平滑计数器实例（单消费面单实例；无 DOM 依赖，jsdom 纯逻辑可测）。 */
export interface SmoothCounter {
  /** 权威目标到达（突发增量）。首个目标（无前驱显示值）直接 snap——初值/会话切换不闪
   *  不杜撰（无连续性可插值）；同值幂等零动作。 */
  setTarget(value: number): void;
  /** 推进显示值（有界线性追赶；同刻重复调用幂等）。返回推进后显示值。 */
  advance(now?: number): number;
  /** 定格 snap：显示值立即 = 权威目标（零漂移）。 */
  snap(): void;
  /** 空态重置（无数据不杜撰 0——usage 空态路径；下一已知值按首值 snap）。 */
  reset(): void;
  /** 现时显示值（无首值 = 0——空态语义）。 */
  readonly display: number;
  /** 权威目标值（无目标 = 0）。 */
  readonly target: number;
  /** 显示值已达权威目标（无首值/无目标 = false）。 */
  isSettled(): boolean;
}

/**
 * 创建平滑计数器（Issue #176 共享工具——两消费面同构：目标/显示分离 + 有界线性追赶）。
 * 追赶语义：setTarget 自「最近已显示值」起算（显示值 = 屏上实际呈现数——中途重定目标
 * 从屏上值续追，无双计已显示进度）；advance 按时钟线性推进，p ≥ 1 精确落值目标。
 */
export function createSmoothCounter(options: SmoothCounterOptions): SmoothCounter {
  // 时钟解取时机 = 调用时动态解析（非模块装载时绑定 Date.now 函数引用——测试 fake timers
  // 替换全局 Date 后动态解析方指向 mock；函数引用绑定会直读真实时钟，追赶窗全部失真）。
  const clock = options.now ?? ((): number => Date.now());
  let shown: number | null = null;
  let target: number | null = null;
  let chaseFrom = 0;
  let chaseStartAt = 0;
  let chaseMs = 0;

  const counter: SmoothCounter = {
    setTarget(value: number): void {
      target = value;
      if (shown === null) {
        shown = value; // 首值即达（无前驱显示值——初值/会话切换 snap 口径）
        chaseMs = 0;
        return;
      }
      const delta = Math.abs(value - shown);
      if (delta === 0) {
        chaseMs = 0;
        return;
      }
      chaseFrom = shown;
      chaseStartAt = clock();
      chaseMs = Math.min(Math.max(delta / options.maxRatePerMs, SMOOTH_CHASE_MIN_MS), options.maxChaseMs);
      if (chaseMs <= 0) shown = value; // 禁插值档（maxChaseMs ≤ 0）：直跳（变异探针面）
    },

    advance(at?: number): number {
      const now = at ?? clock();
      if (shown === null || target === null || chaseMs <= 0) return shown ?? 0;
      const elapsed = now - chaseStartAt;
      if (elapsed <= 0) return shown;
      const p = Math.min(1, elapsed / chaseMs);
      if (p >= 1) {
        shown = target; // 赋值口径（非算术合成）：终值精确 = 权威目标（零浮点残差）
        chaseMs = 0;
      } else {
        shown = chaseFrom + (target - chaseFrom) * p;
      }
      return shown;
    },

    snap(): void {
      if (target !== null) shown = target;
      chaseMs = 0;
    },

    reset(): void {
      shown = null;
      target = null;
      chaseMs = 0;
    },

    get display(): number {
      return shown ?? 0;
    },

    get target(): number {
      return target ?? 0;
    },

    isSettled(): boolean {
      return shown !== null && target !== null && shown === target;
    },
  };
  return counter;
}
