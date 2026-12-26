// 流式文本增量渲染器基座（Issue #146 稳定前缀+尾段增量 / #148 三级降级，批 M3a）。
//
// 消费面（实例族，#146 正文「正文与 thinking 两个消费面共用同一渲染器」）：webview/render/
// messages.ts 的 TextBlockView（markdown 尾段）与 ThinkingBlockView（纯文本尾段）经 host 接口
// 注入四钩子（commitStable / renderTailText / renderFullFallback / renderPlainText），本基座承担：
//   · 累计 buffer + 块切分器（blockSplitter，#145）：boundary 之前 commit 一次永不重触，
//     尾段每 tick 重渲染——单帧重析量 = 尾段长度（与累计长度无关，#39 帧预算根治口径）；
//   · 自适应节流档位（#146 正文）：≤8KB rAF 按帧合批（#D-09 平滑域不回退）；8–32KB 50ms；
//     >32KB 100ms——R37 两常量（8KB rAF 线 / 80ms 单档）退役收敛为三档参数；
//   · 隐藏跳过 + flush 强刷（#146 正文）：document.hidden 期间 tick 跳过渲染挂起注册表，
//     visibilitychange 显形即强刷一次 + finalize（完成）恒强刷；
//   · 三级降级链（#148）：增量抛错 → legacy 全量（二档）→ 纯文本 <wbr>（三档），降档
//     console.warn 留痕；单消息内单向粘滞不回跳（新一轮消息 = 新实例 = 回增量档）。
//
// P-18 注记：下方档位常量导出仅为行为描述/驱动面；门禁判据一律测试侧独立字面量锚定
// （test/unit/messages-render-budget.test.ts TEST_EXPECTED_*，R-40 恒绿盲区口径）。

import { computeCommitBoundary } from "./blockSplitter";

/** 节流档位参数（#146 正文三档；量纲 = buffer.length UTF-16 码元，R37 8KB 剖析口径沿用）。 */
export const TEXT_RENDER_TIER1_RAF_LIMIT_BYTES = 8 * 1024;
/** 8–32KB 档节流值（#146 正文 50ms）。 */
export const TEXT_RENDER_TIER2_LIMIT_BYTES = 32 * 1024;
export const TEXT_RENDER_TIER2_THROTTLE_MS = 50;
/** >32KB 档节流值（#146 正文 100ms）。 */
export const TEXT_RENDER_TIER3_THROTTLE_MS = 100;

/** 降档级别（#148）：1 增量 / 2 legacy 全量 / 3 纯文本兜底。 */
export type RenderDegradeLevel = 1 | 2 | 3;

/** 实例族宿主契约：两个消费面（markdown / 纯文本）各自实现的四渲染钩子。 */
export interface StreamTextHost {
  /** 稳定前缀 commit（一次进 DOM，此后永不重触——本基座保证只对未 commit 区间调用）。 */
  commitStable(chunk: string): void;
  /** 尾段重渲染（每 tick；closesFence = 尾段含未闭合围栏，消费面补闭合再解析）。 */
  renderTailText(tail: string, closesFence: boolean): void;
  /** 二档 legacy 全量重渲染（现有全量重排路径保留为降级二档）。 */
  renderFullFallback(text: string): void;
  /** 三档纯文本兜底（textContent 形态，零 HTML 解析——任何解析器缺陷不致白屏）。 */
  renderPlainText(text: string): void;
}

/** #146：显形强刷注册表（hidden 期跳过渲染的挂起实例；visibilitychange 到达即强刷一次）。 */
const pendingVisibleFlush = new Set<StreamTextRenderer>();
let visibilityListenerInstalled = false;

function ensureVisibilityListener(): void {
  if (visibilityListenerInstalled) return;
  visibilityListenerInstalled = true;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    const pending = [...pendingVisibleFlush];
    pendingVisibleFlush.clear();
    for (const renderer of pending) renderer.forceFlush();
  });
}

/** 流式文本增量渲染器（实例族单源；#146/#148 行为基座，DOM 形态由 host 钩子承担）。 */
export class StreamTextRenderer {
  protected buffer = "";
  protected committedLength = 0;
  private dirty = false;
  private rafHandle: number | null = null;
  private timerHandle: number | null = null;
  /** 悬挂定时器档位（2 = 50ms / 3 = 100ms；重排升档判据）。 */
  private pendingTimerTier: 2 | 3 = 2;
  /** #148 降档级别（单消息内单向粘滞；新实例 = 新一轮消息 = 回增量档）。 */
  private degradeLevel: RenderDegradeLevel = 1;
  /** 最近一次尾段渲染字符量（观测面：#39 口径「单帧成本与累计长度无关」的判据数据源）。 */
  lastTailChars = 0;

  constructor(private readonly host: StreamTextHost) {}

  appendDelta(delta: string): void {
    this.buffer += delta;
    this.dirty = true;
    this.scheduleRender();
  }

  /** 权威终稿（完成时强刷，隐藏亦强刷）：全量重排在档链上兜底（粘滞 3 档 → 纯文本）。 */
  finalizeText(text: string): void {
    this.clearPendingRender();
    pendingVisibleFlush.delete(this);
    this.buffer = text;
    this.dirty = false;
    if (this.degradeLevel === 3) {
      this.host.renderPlainText(this.buffer);
      return;
    }
    try {
      this.host.renderFullFallback(this.buffer);
    } catch (err) {
      this.degradeTo(3, err);
      this.host.renderPlainText(this.buffer);
    }
  }

  /** 强刷（显形/完成时点）：挂起的脏渲染立即落地（非脏零动作）。 */
  forceFlush(): void {
    pendingVisibleFlush.delete(this);
    if (!this.dirty) return;
    this.dirty = false;
    this.renderNow();
  }

  get currentText(): string {
    return this.buffer;
  }

  /** 降档别（#148 观测/断言面）。 */
  get level(): RenderDegradeLevel {
    return this.degradeLevel;
  }

  private scheduleRender(): void {
    if (this.rafHandle !== null) {
      // 小 buffer 档悬挂中：重判档位（流式 delta 只增 buffer，跨阈值即升档——取消悬挂 rAF
      // 句柄防其按帧渲染已越阈 buffer）；未越阈则合批等待帧回调。
      if (this.buffer.length > TEXT_RENDER_TIER1_RAF_LIMIT_BYTES) {
        cancelAnimationFrame(this.rafHandle);
        this.rafHandle = null;
      } else {
        return;
      }
    } else if (this.timerHandle !== null) {
      // 大 buffer 档悬挂中：档位只升不降（50ms 档跨 32KB → 重排 100ms；已 100ms 档等待到期）。
      if (this.pendingTimerTier === 3) return;
      if (this.buffer.length <= TEXT_RENDER_TIER2_LIMIT_BYTES) return;
      window.clearTimeout(this.timerHandle);
      this.timerHandle = null;
    }
    if (this.buffer.length > TEXT_RENDER_TIER2_LIMIT_BYTES) {
      this.pendingTimerTier = 3;
      this.timerHandle = window.setTimeout(() => {
        this.timerHandle = null;
        this.flushDirty();
      }, TEXT_RENDER_TIER3_THROTTLE_MS);
      return;
    }
    if (this.buffer.length > TEXT_RENDER_TIER1_RAF_LIMIT_BYTES) {
      this.pendingTimerTier = 2;
      this.timerHandle = window.setTimeout(() => {
        this.timerHandle = null;
        this.flushDirty();
      }, TEXT_RENDER_TIER2_THROTTLE_MS);
      return;
    }
    this.rafHandle = requestAnimationFrame(() => {
      this.rafHandle = null;
      this.flushDirty();
    });
  }

  private flushDirty(): void {
    if (!this.dirty) return;
    // #146 隐藏跳过：不可见期间不渲染（挂起注册表，显形/完成强刷）；等待链 = 后续 delta 调度
    // + visibilitychange 强刷 + finalize 权威重排，三者任一到达即恢复。
    if (document.hidden) {
      ensureVisibilityListener();
      pendingVisibleFlush.add(this);
      return;
    }
    this.dirty = false;
    this.renderNow();
  }

  /** 渲染主入口：档链降级（#148——任一路径异常不中断流式）。 */
  private renderNow(): void {
    if (this.degradeLevel === 3) {
      this.host.renderPlainText(this.buffer);
      return;
    }
    if (this.degradeLevel === 2) {
      this.renderLegacyOrPlain();
      return;
    }
    try {
      this.renderIncremental();
    } catch (err) {
      this.degradeTo(2, err);
      this.renderLegacyOrPlain();
    }
  }

  private renderLegacyOrPlain(): void {
    if (this.degradeLevel === 3) {
      this.host.renderPlainText(this.buffer);
      return;
    }
    try {
      this.host.renderFullFallback(this.buffer);
    } catch (err) {
      this.degradeTo(3, err);
      this.host.renderPlainText(this.buffer);
    }
  }

  /** 增量路径（一档）：boundary 前 commit 一次 + 尾段重渲染（#145 切分器消费点）。 */
  private renderIncremental(): void {
    const result = computeCommitBoundary(this.buffer);
    if (result.boundary > this.committedLength) {
      this.host.commitStable(this.buffer.slice(this.committedLength, result.boundary));
      this.committedLength = result.boundary;
    }
    const tail = this.buffer.slice(this.committedLength);
    this.lastTailChars = tail.length;
    this.host.renderTailText(tail, result.closesFence);
  }

  /** 降档留痕（#148 正文：console.warn；单向粘滞——只升不回）。 */
  private degradeTo(level: RenderDegradeLevel, err: unknown): void {
    if (level <= this.degradeLevel) return;
    this.degradeLevel = level;
    const detail = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    const target = level === 2 ? "增量 → 全量（二档）" : "全量 → 纯文本（三档）";
    console.warn(`[sdysyhj] 渲染降档（Issue #148）：${target}——增量渲染路径异常已兜底，流式不中断。原因：${detail}`);
  }

  /** 清理悬挂调度句柄（finalize = 权威重排点，不留迟到回调）。 */
  private clearPendingRender(): void {
    if (this.rafHandle !== null) {
      cancelAnimationFrame(this.rafHandle);
      this.rafHandle = null;
    }
    if (this.timerHandle !== null) {
      window.clearTimeout(this.timerHandle);
      this.timerHandle = null;
    }
  }
}
