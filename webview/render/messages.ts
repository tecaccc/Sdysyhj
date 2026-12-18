// 消息流渲染：Markdown 正文 / thinking 折叠 / 工具调用卡片。
// 渲染策略：*_delta 追加到对应内容块（流式）；thinking 恒 rAF 按帧合批（textContent 直写，无解析），
// 正文 TextBlockView 按 buffer 尺寸分档节流——#D-09/Issue #35：小 buffer（≤ R37_RAF_LIMIT_BYTES）
// rAF 按帧合批（与 thinking 同粒度，消除两处节流粒度不一致导致的 delta 攒批整块上屏顿挫）；
// R-37/Issue #39：大 buffer（> 阈值）退让 R37_RENDER_THROTTLE_MS setTimeout 节流——正文每次重排
// 为整个 buffer 的全量 marked.parse+DOMPurify+innerHTML，成本随尺寸线性增长，长/代码重回复
// 每帧全量重排单帧即超 16.67ms 帧预算（R-05 机制类 ×18 频率复现，须退让重排粒度）；
// message_final 整体替换该消息 DOM（权威终稿，全量重排兜底，终态一致）；大输出仅保留尾部
// （outputTruncated 标记）。

import type { UiBlock, UiMessage } from "../../src/panel/messages";
import { formatHHmm } from "./format";
import { escapeText, renderMarkdown } from "./markdown";

const STATUS_ICONS: Record<string, string> = {
  running: "⏳",
  success: "✔",
  error: "✘",
  aborted: "⊘",
};
const STATUS_LABELS: Record<string, string> = {
  running: "进行中",
  success: "成功",
  error: "失败",
  aborted: "已中止",
};

/** Issue #47 工具卡图标路径：扳手轮廓（🔧 emoji → 内联 SVG）。几何沿 Lucide（ISC License，
 *  与本仓 MIT 兼容）wrench 24 基准 2/3 缩放至 16 视框。 */
const WRENCH_ICON_D =
  "M9.8 4.2a0.7 0.7 0 0 0 0 0.9l1.1 1.1a0.7 0.7 0 0 0 0.9 0l2.5-2.5a4 4 0 0 1-5.3 5.3l-4.6 4.6a1.4 1.4 0 0 1-2-2l4.6-4.6a4 4 0 0 1 5.3-5.3l-2.5 2.5z";

/** Issue #47 思考块图标路径：气泡轮廓（💭 emoji → 内联 SVG，与扳手同规格——单一视觉体系）。
 *  几何沿 Lucide message-circle 24 基准 2/3 缩放至 16 视框。 */
const THINKING_ICON_D = "M5.3 13.3A6 6 0 1 0 2.7 10.7L1.3 14.7z";

/** R-37/Issue #39 大 buffer 分档阈值（导出可测常量，门禁 test/unit/messages-render-budget.test.ts 断言）。
 *  量纲 = buffer.length（UTF-16 码元数）：全量重排成本（marked 词法 token / DOM 节点数）随码元而非
 *  UTF-8 字节增长——ASCII 域两口径一致；与第 25 轮剖析口径对齐（docs/review/report-2026-12-09b.md
 *  §1.2：散文 ≥8KB 单帧即超帧预算，代码重 8KB ≈332%）。≤ 阈值（含端点）保留 rAF。 */
export const R37_RAF_LIMIT_BYTES = 8 * 1024;

/** R-37/Issue #39 大 buffer 档节流值（导出可测常量）：人类裁决区间 50~100ms（TASK-019 §1）的自定
 *  落定值。取 80ms（区间中值偏保守）：32KB 散文单帧重排实测 32.29ms（帧预算 194%，jsdom 口径），
 *  80ms 粒度把重排频率压至 ≤12.5 次/s，该负载 CPU 占空比 194%→~40%；亦为 rAF（≈16.7ms）与
 *  历史 300ms 之间的中间档（平滑感与主线程成本的折中）。终稿 finalize 全量重排兜底，终态一致。 */
export const R37_RENDER_THROTTLE_MS = 80;

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Issue #47 内联 SVG 图标节点（视觉语言 = 发送按钮先例 chatPanel.ts：stroke=currentColor，
 *  随 VS Code 主题前景色自适应；零 emoji/图标字体依赖——emoji 在 12px 下跨平台渲染差、不随主题
 *  变色、基线不齐，CSP 不动）。统一规格：13×13 渲染 + opacity 0.85 + fill:none 描边（1.7px/16
 *  视框，round cap/join）；容器 span 以 inline-flex 垂直居中（styles.css .toolcard-icon/
 *  .thinking-icon）。 */
function svgIcon(d: string): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("width", "13");
  svg.setAttribute("height", "13");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.setAttribute("fill", "none");
  svg.setAttribute("opacity", "0.85");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", d);
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.7");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  svg.appendChild(path);
  return svg;
}

abstract class BlockView {
  readonly root: HTMLElement;
  constructor(className: string) {
    this.root = el("div", className);
  }
  abstract finalize(block: UiBlock): void;
}

class TextBlockView extends BlockView {
  private buffer = "";
  /** 节流分档（#D-09/Issue #35 小 buffer rAF 合批 + R-37/Issue #39 大 buffer 退让）：
   *  - ≤ R37_RAF_LIMIT_BYTES：rAF 合批（与 ThinkingBlockView 同粒度，≈16ms/帧）——连续帧内 delta
   *    天然合批、首帧即时；buffer 有新 delta 必调度（回调空转时跳过渲染）；
   *  - > R37_RAF_LIMIT_BYTES：R37_RENDER_THROTTLE_MS setTimeout 节流——全量重排成本随 buffer 线性
   *    增长（第 25 轮剖析：散文 8KB 55%/32KB 194% 帧预算，代码重 8KB 即 332%），rAF 粒度主线程饱和；
   *  - 档位以调度时 buffer 尺寸判定：升档（悬挂 rAF 跨阈值）取消悬挂 rAF 句柄改排定时器；流式
   *    契约内 buffer 只增不降，降档点 = finalize（buffer 重置处，统一清两类句柄后全量重排）。 */
  private rafHandle: number | null = null;
  private timerHandle: number | null = null;
  private dirty = false;

  constructor() {
    super("blk blk-text");
    this.root.appendChild(el("div", "md"));
  }

  private get mdEl(): HTMLElement {
    return this.root.querySelector(".md") as HTMLElement;
  }

  appendDelta(delta: string): void {
    this.buffer += delta;
    this.dirty = true;
    this.scheduleRender();
  }

  private scheduleRender(): void {
    if (this.rafHandle !== null) {
      // 小 buffer 档悬挂中：重判档位（流式 delta 只增 buffer，跨阈值即升档——取消悬挂 rAF 句柄，
      // 防其按帧渲染已越阈的 buffer）；未越阈则合批等待帧回调。
      if (this.buffer.length > R37_RAF_LIMIT_BYTES) {
        cancelAnimationFrame(this.rafHandle);
        this.rafHandle = null;
      } else {
        return;
      }
    } else if (this.timerHandle !== null) {
      // 大 buffer 档悬挂中：buffer 只增不降，档位不可降（降档点 = finalize，彼处清句柄），等待到期。
      return;
    }
    if (this.buffer.length > R37_RAF_LIMIT_BYTES) {
      this.timerHandle = window.setTimeout(() => {
        this.timerHandle = null;
        this.flushDirty();
      }, R37_RENDER_THROTTLE_MS);
      return;
    }
    this.rafHandle = requestAnimationFrame(() => {
      this.rafHandle = null;
      this.flushDirty();
    });
  }

  private flushDirty(): void {
    if (!this.dirty) return; // 回调空转（无新 delta）跳过渲染
    this.dirty = false;
    this.render();
  }

  private render(): void {
    this.mdEl.innerHTML = renderMarkdown(this.buffer);
  }

  finalize(block: UiBlock): void {
    this.clearPendingRender();
    this.buffer = block.type === "text" ? block.text : this.buffer;
    this.render();
  }

  /** 清理两类悬挂调度句柄：finalize = buffer 重置/降档点，终稿全量重排兜底，不留迟到回调。 */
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

  get currentText(): string {
    return this.buffer;
  }
}

class ThinkingBlockView extends BlockView {
  private buffer = "";
  /** 增量合并批处理：rAF 节流，避免逐 delta 刷 DOM（NFR-01） */
  private rafHandle: number | null = null;

  constructor() {
    super("blk blk-thinking");
    const details = el("details", "thinking-details"); // 默认折叠（FR-CHAT-03）
    // Issue #47：头部三段 span 与 toolcard-head 同构（icon+label+snippet；styles.css
    // .thinking-summary display:flex 同机制抑制原生 disclosure marker），删除字面 ▸/💭 emoji，
    // 标签中文；流式态 label「思考中…」（status-running 黄），finalize() 切终稿态。
    const summary = el("summary", "thinking-summary");
    const icon = el("span", "thinking-icon");
    icon.appendChild(svgIcon(THINKING_ICON_D));
    const label = el("span", "thinking-label", "思考中…");
    label.classList.add("status-running");
    summary.appendChild(icon);
    summary.appendChild(label);
    summary.appendChild(el("span", "thinking-snippet"));
    const pre = el("pre", "thinking-text");
    details.appendChild(summary);
    details.appendChild(pre);
    this.root.appendChild(details);
  }

  private get preEl(): HTMLElement {
    return this.root.querySelector(".thinking-text") as HTMLElement;
  }

  private get labelEl(): HTMLElement {
    return this.root.querySelector(".thinking-label") as HTMLElement;
  }

  private get snippetEl(): HTMLElement {
    return this.root.querySelector(".thinking-snippet") as HTMLElement;
  }

  appendDelta(delta: string): void {
    this.buffer += delta;
    if (this.rafHandle === null) {
      this.rafHandle = requestAnimationFrame(() => {
        this.rafHandle = null;
        this.preEl.textContent = this.buffer; // 展开后流式显示（按帧合批）
      });
    }
  }

  finalize(block: UiBlock): void {
    if (this.rafHandle !== null) {
      cancelAnimationFrame(this.rafHandle);
      this.rafHandle = null;
    }
    this.buffer = block.type === "thinking" ? block.text : this.buffer;
    this.preEl.textContent = this.buffer;
    // Issue #47 终稿态：label 切「思考过程」（撤流式黄），snippet 填首行摘要（~40 字符截断）；
    // createFinalBlock 历史重建同走此路径（构造恒流式态 → finalize 切换），历史头部零「思考中…」残留。
    this.labelEl.textContent = "思考过程";
    this.labelEl.classList.remove("status-running");
    this.snippetEl.textContent = thinkingSnippet(this.buffer);
  }
}

class ToolCardView extends BlockView {
  private argsBuffer = "";
  private outputText = "";
  private outputTruncated = false;
  private status = "running";
  private summary = "";

  constructor(
    private readonly toolCallId: string,
    private readonly toolName: string,
    private readonly onCopy: (toolCallId: string) => void
  ) {
    super("blk blk-toolcall");
    const card = el("div", "toolcard");
    const details = el("details", "toolcard-details");
    const summaryEl = el("summary", "toolcard-head");
    // Issue #47：🔧 emoji → 内联 SVG 扳手（svgIcon 规格注见上）；状态图标与 #D-10 定宽布局不动。
    const icon = el("span", "toolcard-icon");
    icon.appendChild(svgIcon(WRENCH_ICON_D));
    summaryEl.appendChild(icon);
    summaryEl.appendChild(el("span", "toolcard-name", toolName));
    summaryEl.appendChild(el("span", "toolcard-summary"));
    summaryEl.appendChild(el("span", "toolcard-status"));
    const body = el("div", "toolcard-body");
    body.appendChild(el("div", "toolcard-section-label", "输入"));
    body.appendChild(el("pre", "toolcard-args"));
    body.appendChild(el("div", "toolcard-section-label", "输出"));
    body.appendChild(el("pre", "toolcard-output"));
    const copyBtn = el("button", "toolcard-copy", "复制全部");
    copyBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.onCopy(this.toolCallId);
    });
    body.appendChild(copyBtn);
    details.appendChild(summaryEl);
    details.appendChild(body);
    card.appendChild(details);
    this.root.appendChild(card);
    this.refresh();
  }

  setSummary(summary: string): void {
    this.summary = summary;
    this.refresh();
  }

  appendArgsDelta(delta: string): void {
    this.argsBuffer += delta;
    const argsEl = this.root.querySelector(".toolcard-args");
    if (argsEl) argsEl.textContent = this.argsBuffer;
  }

  setStatus(status: string, output?: string, outputTruncated?: boolean): void {
    this.status = status;
    if (output !== undefined) this.outputText = output;
    if (outputTruncated !== undefined) this.outputTruncated = outputTruncated;
    this.refresh();
  }

  private refresh(): void {
    const summaryEl = this.root.querySelector(".toolcard-head");
    const summaryTextEl = this.root.querySelector(".toolcard-summary");
    const statusEl = this.root.querySelector(".toolcard-status");
    const argsEl = this.root.querySelector(".toolcard-args");
    const outputEl = this.root.querySelector(".toolcard-output");
    const copyBtn = this.root.querySelector(".toolcard-copy") as HTMLElement | null;
    if (summaryTextEl) summaryTextEl.textContent = this.summary || compact(this.argsBuffer);
    if (statusEl) {
      statusEl.textContent = `${STATUS_ICONS[this.status] ?? ""} ${STATUS_LABELS[this.status] ?? this.status}`;
      statusEl.className = `toolcard-status status-${this.status}`;
    }
    if (argsEl) argsEl.textContent = this.argsBuffer;
    if (outputEl) outputEl.textContent = this.outputText;
    if (copyBtn) copyBtn.hidden = !this.outputTruncated;
    if (summaryEl) summaryEl.setAttribute("title", STATUS_LABELS[this.status] ?? this.status);
  }

  finalize(block: UiBlock): void {
    if (block.type !== "toolcall") return;
    this.argsBuffer = block.args;
    this.summary = block.summary;
    this.status = block.status;
    this.outputText = block.output;
    this.outputTruncated = block.outputTruncated;
    this.refresh();
  }
}

function compact(text: string, max = 80): string {
  const collapsed = text.replace(/\s+/g, " ").trim();
  return collapsed.length > max ? `${collapsed.slice(0, max)}…` : collapsed;
}

/** Issue #47：思考终稿头部摘要（snippet 段文案）：取首行（首个换行前）、空白折叠后截 ~40 字符。 */
function thinkingSnippet(text: string, max = 40): string {
  return compact(text.split("\n")[0] ?? "", max);
}

/** 单条消息视图：负责流式增量与权威终稿渲染。 */
export class MessageView {
  readonly root: HTMLElement;
  private readonly timeEl: HTMLElement;
  private readonly bodyEl: HTMLElement;
  private readonly blocks = new Map<number, BlockView>();
  private cursorEl: HTMLElement | null = null;
  private finalized = false;

  constructor(
    readonly id: string,
    readonly role: "user" | "assistant",
    private readonly onCopy: (toolCallId: string) => void
  ) {
    this.root = el("div", `message message-${role}`);
    this.root.dataset.messageId = id;
    // FR-CHAT-10 ⑤：无 User/Assistant 角色前缀，改为 HH:mm 时间戳；
    // 流式期间先以创建时刻占位，终稿（message.finalize）以权威 timestamp 覆盖。
    this.timeEl = el("div", "message-time", formatHHmm(Date.now()));
    this.root.appendChild(this.timeEl);
    this.bodyEl = el("div", "message-body");
    this.root.appendChild(this.bodyEl);
    if (role === "assistant") {
      this.cursorEl = el("span", "stream-cursor", "▍");
    }
  }

  /** 静态构造：从权威 UiMessage 渲染（历史/终稿）。 */
  static fromUiMessage(message: UiMessage, onCopy: (toolCallId: string) => void): MessageView {
    const view = new MessageView(message.id, message.role, onCopy);
    view.finalize(message);
    return view;
  }

  private blockView(index: number, init: () => BlockView): BlockView {
    let view = this.blocks.get(index);
    if (!view) {
      view = init();
      this.blocks.set(index, view);
      const ordered = [...this.blocks.entries()].sort((a, b) => a[0] - b[0]);
      this.bodyEl.innerHTML = "";
      for (const [, v] of ordered) this.bodyEl.appendChild(v.root);
      if (this.cursorEl && this.role === "assistant" && !this.finalized) {
        this.bodyEl.appendChild(this.cursorEl);
      }
    }
    return view;
  }

  textDelta(index: number, delta: string): void {
    const view = this.blockView(index, () => new TextBlockView());
    if (view instanceof TextBlockView) view.appendDelta(delta);
  }

  thinkingDelta(index: number, delta: string): void {
    const view = this.blockView(index, () => new ThinkingBlockView());
    if (view instanceof ThinkingBlockView) view.appendDelta(delta);
  }

  toolcallStart(index: number, toolCallId: string, toolName: string, args: string, summary: string): void {
    const view = this.blockView(index, () => new ToolCardView(toolCallId, toolName, this.onCopy));
    if (view instanceof ToolCardView) {
      if (args) view.appendArgsDelta(args);
      if (summary) view.setSummary(summary);
    }
  }

  toolcallDelta(index: number, delta: string): void {
    const view = this.blocks.get(index);
    if (view instanceof ToolCardView) view.appendArgsDelta(delta);
  }

  toolcallStatus(toolCallId: string, status: string, summary?: string, output?: string, outputTruncated?: boolean): void {
    for (const view of this.blocks.values()) {
      if (view instanceof ToolCardView && view["toolCallId"] === toolCallId) {
        if (summary !== undefined) view.setSummary(summary);
        view.setStatus(status, output, outputTruncated);
      }
    }
  }

  /** message_final：整体替换该消息 DOM（权威终稿）。 */
  finalize(message: UiMessage): void {
    this.finalized = true;
    if (this.cursorEl) this.cursorEl.remove();
    this.timeEl.textContent = formatHHmm(message.timestamp);
    this.blocks.clear();
    this.bodyEl.innerHTML = "";
    message.blocks.forEach((block, index) => {
      const view = this.createFinalBlock(block);
      if (view) {
        this.bodyEl.appendChild(view.root);
        // #D-04：终稿块视图回填 this.blocks。toolcallStatus() 遍历此表按 toolCallId 匹配，
        // agent 循环时序上 toolResult（toolcall_status）必然晚于含工具卡的 message_final 到达，
        // 不回填则 final 后状态更新必然丢失（卡片恒“进行中”）。键取终稿块数组下标——
        // toolcallStatus 匹配只看 toolCallId，与键无关；流式期间行为不变。
        this.blocks.set(index, view);
      }
    });
    if (message.aborted) {
      this.bodyEl.appendChild(el("div", "aborted-marker", "⏹ 已中止"));
    }
    if (message.errorMessage) {
      this.bodyEl.appendChild(el("div", "message-error", `⚠ ${message.errorMessage}`));
    }
    this.root.classList.toggle("message-aborted", message.aborted === true);
    this.root.classList.toggle("message-error-message", Boolean(message.errorMessage));
  }

  private createFinalBlock(block: UiBlock): BlockView | null {
    switch (block.type) {
      case "text": {
        const view = new TextBlockView();
        view.finalize(block);
        return view;
      }
      case "thinking": {
        const view = new ThinkingBlockView();
        view.finalize(block);
        return view;
      }
      case "toolcall": {
        const view = new ToolCardView(block.id, block.tool, this.onCopy);
        view.finalize(block);
        return view;
      }
      default:
        return null;
    }
  }
}

export function escapePlainText(text: string): string {
  return escapeText(text);
}
