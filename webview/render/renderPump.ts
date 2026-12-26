// 渲染事件泵（Issue #143/#144，批 M3a）：宿主→webview 渲染类消息的队列化派发层。
//
// 现状问题（#143 正文）：渲染类消息逐条直达渲染层——每个流式 delta 立即触发渲染调度，高频
// delta 与 UI 交互争抢主线程。本泵为纯 webview 内部模块（零协议改动——#144 诊断上报除外）：
//   1. 入队 + rAF 排干：每帧最多 PUMP_FRAME_BUDGET_MS（8ms）预算处理，超预算留到下一帧；
//   2. 同目标 delta 合并：同文本块连续 delta 原地合并为一条；同工具卡 partial 结果尾项覆盖
//      （toolcall_status/message_final 尾项胜）——突发网络包摊平为均匀视觉节拍，同目标合并
//      同时天然限界队列深度（每目标至多一条悬挂 delta）；
//   3. 125ms setTimeout 具底：rAF 被长任务阻塞时保底推进（排干源计数分列 rAF/具底两源）；
//   4. 队列卫生：head 指针推进（免 shift O(n)）+ 1024 阈值整体压缩（具 Key 索引随压重建）；
//   5. 旁路直发：非渲染类消息（中止确认 run_state / 错误类等）不经队列直接派发（main.ts
//      分派口路由——本泵零感知）；
//   6. 可见性门控：document.hidden 暂停非关键排干；标记型关键事件（message_final 完成）经
//      具底定时器仍可达不丢——隐藏期按「关键地平线」保序投递（先序非关键 delta 必须先于
//      final 落地，防迟到 delta 污染权威终稿）；错误类不经队列（旁路直达恒可达）；
//      失焦与隐藏同通道语义取 document.hidden（窗口可见但失焦仍排干——防可见面板冻结，
//      研发定夺留痕任务单 TASK-076 §2）。
//
// Issue #144 诊断计数器内嵌泵内：合并数 / 最大队列深度 / 排干次数（rAF/具底两源）/ 慢帧
// （等待 ≥100ms）/ 卡顿（等待 ≥2s，10s 节流上报一次）；render_diagnostics 消息回宿主
// （周期 30s 打包 + 卡顿触发双上报路径；计数为会话累计值）。
// 「帧间隔」口径落定（研发定夺留痕，任务单 TASK-076 §2）：慢帧/卡顿采样 = 队内等待时延
// （dispatch 时点 - 入队时点，帧合并条目取首入队时点；隐藏期派发不计——后台 rAF 挂起为
// 用户暂停非卡顿）。空窗重启（idle 30s 后首 delta）等待 ≈1 帧不误报；rAF/具底双阻塞的
// 真卡顿才达 2s 级。慢帧/卡顿分桶互斥（≥2s 归卡顿桶不重复入慢帧桶）。
//
// P-18 注记：帧预算/具底/阈值常量导出仅为行为描述面；门禁判据一律测试侧独立字面量锚定
// （test/unit/render-pump.test.ts TEST_EXPECTED_*，R-40 恒绿盲区口径）。

import type { RenderDiagnosticsCounters, ToolCallStatus, UiMessage, WebviewToHost } from "../../src/panel/messages";

/** 渲染类泵动作（视图面消息经泵——含 user_message 回声：DOM 追加序与流式 final 保 FIFO；
 * 非渲染类（abort 确认/错误/配置等）不经泵直接派发）。 */
export type RenderPumpAction =
  | { kind: "stream_start"; messageId: string }
  | { kind: "user_message"; id: string; text: string }
  | { kind: "text_delta"; messageId: string; index: number; delta: string }
  | { kind: "thinking_delta"; messageId: string; index: number; delta: string }
  | { kind: "toolcall_delta"; messageId: string; index: number; delta: string }
  | { kind: "toolcall_start"; messageId: string; index: number; id: string; tool: string; args: string; summary: string }
  | {
      kind: "toolcall_status";
      messageId: string;
      toolCallId: string;
      status: ToolCallStatus;
      summary?: string;
      output?: string;
      outputTruncated?: boolean;
    }
  | { kind: "message_final"; messageId: string; message: UiMessage };

/** 帧预算（Issue #143 正文 8ms/帧）。 */
export const PUMP_FRAME_BUDGET_MS = 8;
/** 具底排干定时器（Issue #143 正文 125ms——rAF 被长任务阻塞时保底推进；隐藏期由浏览器节流至 ~1s）。 */
export const PUMP_FALLBACK_DRAIN_MS = 125;
/** 队列整体压缩阈值（head 指针越过即压缩，防长会话数组无界增长）。 */
export const PUMP_QUEUE_COMPACT_THRESHOLD = 1024;
/** 慢帧判定阈值（Issue #144 正文：帧间隔 ≥100ms；采样口径 = 队内等待时延，见文件头注）。 */
export const RENDER_SLOW_FRAME_MS = 100;
/** 卡顿判定阈值（Issue #144 正文：帧间隔 ≥2s；与慢帧分桶互斥）。 */
export const RENDER_STALL_FRAME_MS = 2000;
/** 卡顿上报节流（Issue #144 正文：10s 节流上报一次，连续卡顿不刷屏）。 */
export const RENDER_STALL_REPORT_THROTTLE_MS = 10_000;
/** 周期打包上报间隔（研发定夺留痕：无负载静默期无排干即无上报触发点，30s 活动窗打包）。 */
export const RENDER_DIAGNOSTICS_INTERVAL_MS = 30_000;

/** 队列条目（merge 键 + 关键标记 + 入队时点；head 推进后槽位置空）。 */
interface PumpEntry {
  key: string;
  action: RenderPumpAction;
  /** 标记型关键事件（完成）：隐藏期仍经具底投递不丢（FIFO 关键地平线）。 */
  critical: boolean;
  /** 入队时点（合并条目取首入队——慢帧/卡顿等待采样基点，#144）。 */
  enqueuedAt: number;
}

export interface RenderPumpOptions {
  /** 条目派发回调（main.ts 视图接线——下游视图零改动）。 */
  dispatch: (action: RenderPumpAction) => void;
  /** 诊断上报通道（#144 render_diagnostics）。 */
  post: (message: WebviewToHost) => void;
  /** 时钟注入（默认 performance.now；测试可控时钟——P-18：仅驱动，不作判据）。 */
  now?: () => number;
}

export interface RenderPump {
  /** 渲染类消息入队（同目标合并；关键事件标记）。 */
  enqueue(action: RenderPumpAction): void;
  /** 会话切换清场（session_reset/history_loaded 权威重建点）：丢弃陈旧条目 + 撤销悬挂调度。 */
  reset(): void;
  /** 诊断计数面快照（会话累计值）。 */
  counters(): RenderDiagnosticsCounters;
}

/** 泵内建诊断计数器（#144 计数面）。 */
interface PumpCountersState extends RenderDiagnosticsCounters {
  lastReportAt: number;
  lastStallReportAt: number;
}

/** 合并键（同目标判据）：消息内块索引 / 工具卡 id 三族。 */
function actionKey(action: RenderPumpAction): string {
  switch (action.kind) {
    case "stream_start":
    case "message_final":
      return `${action.kind}:${action.messageId}`;
    case "user_message":
      return `user_message:${action.id}`;
    case "text_delta":
    case "thinking_delta":
    case "toolcall_delta":
    case "toolcall_start":
      return `${action.kind}:${action.messageId}:${action.index}`;
    case "toolcall_status":
      return `${action.kind}:${action.messageId}:${action.toolCallId}`;
  }
}

/** 同目标合并策略（#143 正文）：delta 族原地拼接 / partial 结果尾项覆盖；返回 null =
 *  start 族首项恒胜（后到重复丢弃不入队）。 */
function mergeInto(existing: RenderPumpAction, incoming: RenderPumpAction): RenderPumpAction | null {
  if (existing.kind !== incoming.kind) return null;
  switch (incoming.kind) {
    case "text_delta":
    case "thinking_delta":
    case "toolcall_delta": {
      if (existing.kind !== incoming.kind) return null;
      return { ...existing, delta: existing.delta + incoming.delta };
    }
    case "toolcall_status":
    case "message_final":
      return incoming; // 尾项覆盖（partial 快照/权威终稿——后到者胜）
    default:
      return null; // stream_start / toolcall_start：恒首项（后到重复丢弃）
  }
}

/**
 * 创建渲染事件泵（webview 单例；jsdom/测试以可控时钟注入驱动）。
 * 计数器上报双路径：周期打包（30s 活动窗）+ 卡顿触发（10s 节流）——见 RENDER_* 常量注。
 */
export function createRenderPump(options: RenderPumpOptions): RenderPump {
  const dispatch = options.dispatch;
  const post = options.post;
  const now = options.now ?? ((): number => performance.now());

  let entries: PumpEntry[] = [];
  let head = 0;
  let rafHandle: number | null = null;
  let fallbackHandle: number | null = null;
  const state: PumpCountersState = {
    mergedDeltas: 0,
    maxQueueDepth: 0,
    rafDrains: 0,
    fallbackDrains: 0,
    slowFrames: 0,
    stalls: 0,
    lastReportAt: 0,
    lastStallReportAt: Number.NEGATIVE_INFINITY,
  };

  const depth = (): number => entries.length - head;

  const ensureScheduled = (): void => {
    if (rafHandle === null) {
      rafHandle = requestAnimationFrame(() => {
        rafHandle = null;
        drain("raf");
      });
    }
    if (fallbackHandle === null) {
      fallbackHandle = window.setTimeout(() => {
        fallbackHandle = null;
        drain("fallback");
      }, PUMP_FALLBACK_DRAIN_MS);
    }
  };

  /** 诊断上报（#144）：stall 路径 10s 节流；interval 路径 30s 活动窗打包。 */
  const maybeReport = (reason: "interval" | "stall", at: number): void => {
    if (reason === "stall") {
      if (at - state.lastStallReportAt < RENDER_STALL_REPORT_THROTTLE_MS) return;
      state.lastStallReportAt = at;
    } else {
      if (at - state.lastReportAt < RENDER_DIAGNOSTICS_INTERVAL_MS) return;
      state.lastReportAt = at;
    }
    post({
      kind: "render_diagnostics",
      counters: {
        mergedDeltas: state.mergedDeltas,
        maxQueueDepth: state.maxQueueDepth,
        rafDrains: state.rafDrains,
        fallbackDrains: state.fallbackDrains,
        slowFrames: state.slowFrames,
        stalls: state.stalls,
      },
      reason,
    });
  };

  function drain(source: "raf" | "fallback"): void {
    if (head >= entries.length) return; // 空队回调不计数（排干次数 = 有效排干调用）
    if (source === "raf") {
      state.rafDrains += 1;
      if (fallbackHandle !== null) {
        // rAF 正常运转：具底定时器撤销（防双排干；具底排干计数只在真阻塞路径增长）
        window.clearTimeout(fallbackHandle);
        fallbackHandle = null;
      }
    } else {
      state.fallbackDrains += 1;
    }
    maybeReport("interval", now());

    const hidden = document.hidden;
    // 可见性门控（#143⑥）：隐藏期无关键事件在队 → 非关键排干暂停（具底/显形恢复续排干）
    if (hidden) {
      let hasCritical = false;
      for (let i = head; i < entries.length; i++) {
        if (entries[i]!.critical) {
          hasCritical = true;
          break;
        }
      }
      if (!hasCritical) return;
    }
    const deadline = now() + PUMP_FRAME_BUDGET_MS;
    let deliveredCritical = false;
    while (head < entries.length) {
      const entry = entries[head]!;
      // 隐藏期关键地平线：关键条目（含其先序非关键 delta）保序投递可达，其后非关键暂停
      if (hidden && deliveredCritical && !entry.critical) break;
      if (now() > deadline) break; // 帧预算（#143①）：超预算留到下一帧
      entries[head] = null as unknown as PumpEntry; // 槽位释放（条目引用不阻 GC）
      head += 1;
      if (entry.critical) deliveredCritical = true;
      // 慢帧/卡顿采样（#144，口径见文件头注）：可见窗内队内等待时延；隐藏期派发不计
      if (!document.hidden) {
        const waited = now() - entry.enqueuedAt;
        if (waited >= RENDER_STALL_FRAME_MS) {
          state.stalls += 1;
          maybeReport("stall", now());
        } else if (waited >= RENDER_SLOW_FRAME_MS) {
          state.slowFrames += 1;
        }
      }
      dispatch(entry.action);
    }
    // 队列卫生（#143④）：head 指针越过阈值整体压缩
    if (head > PUMP_QUEUE_COMPACT_THRESHOLD) {
      entries.splice(0, head);
      head = 0;
    }
    if (depth() > 0) ensureScheduled();
  }

  // 显形恢复（#143⑥ 恢复继续）：visibilitychange 即时续排干
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    if (depth() > 0) ensureScheduled();
  });

  return {
    enqueue(action: RenderPumpAction): void {
      const key = actionKey(action);
      // 同目标合并：自尾向首扫描（同目标连续突发 = O(1)；深度受同目标合并天然限界）。
      // message_final 为扫描硬边界（#D-04 迟到 toolcall_status 契约）：final 之后到达的同键
      // 条目并入 final 之前的槽位 = 以早到序生效、随后被终稿重建覆盖丢失——final 落队后即
      // 停止回扫，后到条目按到达序入队（终稿后状态修正路径保持原语义）。
      for (let i = entries.length - 1; i >= head; i--) {
        const entry = entries[i]!;
        if (entry === null) continue;
        if (entry.key !== key) {
          if (entry.action.kind === "message_final") break;
          continue;
        }
        const merged = mergeInto(entry.action, action);
        if (merged === null) return; // 首项恒胜（stream_start/toolcall_start/user_message 族：后到重复丢弃）
        entry.action = merged;
        state.mergedDeltas += 1;
        return;
      }
      entries.push({ key, action, critical: action.kind === "message_final", enqueuedAt: now() });
      const d = depth();
      if (d > state.maxQueueDepth) state.maxQueueDepth = d;
      ensureScheduled();
    },

    reset(): void {
      entries = [];
      head = 0;
      if (rafHandle !== null) {
        cancelAnimationFrame(rafHandle);
        rafHandle = null;
      }
      if (fallbackHandle !== null) {
        window.clearTimeout(fallbackHandle);
        fallbackHandle = null;
      }
    },

    counters(): RenderDiagnosticsCounters {
      return {
        mergedDeltas: state.mergedDeltas,
        maxQueueDepth: state.maxQueueDepth,
        rafDrains: state.rafDrains,
        fallbackDrains: state.fallbackDrains,
        slowFrames: state.slowFrames,
        stalls: state.stalls,
      };
    },
  };
}
