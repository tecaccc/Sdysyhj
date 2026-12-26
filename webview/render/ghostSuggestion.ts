// 空态 ghost 后续提示渲染层（Issue #172，批 M5）：弱化样式 overlay + Tab 接受。
// DOM 单例（#ghost-suggestion）：建议文本（弱化色）+「Tab」提示徽章 + 生成中态
// （「正在生成…」muted，不打扰）；aria 语义 = input aria-describedby 指向本节点
// （AT 描述链——建议文本可达），节点本体 aria-hidden（视觉装饰面）。
import type { WebviewToHost } from "../../src/panel/messages";

// 状态机/竞态/节流在 main.ts（requestId 丢弃 + epoch 会话作废 + N 秒去抖）；
// 本模块仅承载显隐/文本/生成态与 describedby 接线（纯渲染层）。

export interface GhostSuggestionController {
  /** 建议文本显形（清生成态；空文本零动作）。 */
  show(text: string): void;
  /** 生成中态显形（「正在生成…」——不打扰的 muted 面）。 */
  showGenerating(label: string): void;
  /** 隐形（清文本与生成态；describedby 摘除）。 */
  hide(): void;
  /** 建议文本在位（生成中 = false——Tab 仅接受已就绪建议）。 */
  readonly visible: boolean;
  /** 生成中在位。 */
  readonly generating: boolean;
  /** 当前建议文本（不可接受态 = null）。 */
  readonly text: string | null;
}

/**
 * 创建 ghost 控制器（main.ts 唯一实例；inputShell 内绝对定位于输入内容原点——
 * 空态光标即起点，高度随 textarea 行高对齐见 styles.css 批 M5 ghost 节）。
 */
export function createGhostSuggestion(inputEl: HTMLTextAreaElement, inputShell: HTMLElement): GhostSuggestionController {
  const el = document.createElement("div");
  el.id = "ghost-suggestion";
  el.className = "ghost-suggestion";
  el.setAttribute("aria-hidden", "true"); // 视觉装饰面；语义经 input aria-describedby
  el.hidden = true;
  const textEl = document.createElement("span");
  textEl.className = "ghost-suggestion-text";
  const badgeEl = document.createElement("span");
  badgeEl.className = "ghost-suggestion-badge";
  badgeEl.textContent = "Tab"; // 键位徽章（字面——与 #170 Tab 接受语义同锚）
  const genEl = document.createElement("span");
  genEl.className = "ghost-generating";
  genEl.hidden = true;
  el.append(genEl, textEl, badgeEl);
  inputShell.appendChild(el);

  let visible = false;
  let generating = false;
  let currentText: string | null = null;

  const applyDescribedBy = (on: boolean): void => {
    if (on) inputEl.setAttribute("aria-describedby", "ghost-suggestion");
    else if (inputEl.getAttribute("aria-describedby") === "ghost-suggestion") inputEl.removeAttribute("aria-describedby");
  };

  const setVisible = (on: boolean, ghostOn: boolean): void => {
    el.hidden = !on;
    inputShell.classList.toggle("ghost-on", ghostOn);
    applyDescribedBy(on);
  };

  return {
    show(text: string): void {
      if (text.trim().length === 0) return;
      currentText = text;
      visible = true;
      generating = false;
      genEl.hidden = true;
      textEl.textContent = text;
      badgeEl.hidden = false;
      setVisible(true, false);
    },
    showGenerating(label: string): void {
      currentText = null;
      visible = false;
      generating = true;
      textEl.textContent = "";
      badgeEl.hidden = true;
      genEl.textContent = label;
      genEl.hidden = false;
      setVisible(true, true);
    },
    hide(): void {
      visible = false;
      generating = false;
      currentText = null;
      textEl.textContent = "";
      genEl.hidden = true;
      setVisible(false, false);
    },
    get visible(): boolean {
      return visible;
    },
    get generating(): boolean {
      return generating;
    },
    get text(): string | null {
      return currentText;
    },
  };
}

// ---------- Issue #172（批 M5）：ghost 调度器（状态机/节流/竞态丢弃——main.ts 注入面） ----------
// 触发面：回复结束（wasRunning→idle）后 N 秒去抖 + 输入空 + 开关开（config 载荷，缺省
// false = opt-in——主动消耗 token 的功能不默认开，研发定夺留痕任务单 §0）；竞态丢弃 =
// requestId 对账（切换会话/新轮/开始输入作废旧请求）；失败静默（空 text/无回发——
// 空态零噪音，正文口径）。


/** 「回复结束后 N 秒」去抖窗定值（研发定夺：短去抖窗不抢输入节奏）。 */
export const GHOST_SUGGESTION_DELAY_MS = 1500;

/** 调度器注入面（main.ts 单实例注入；副作用通道全部显式化——测试/接线单源）。 */
export interface GhostSchedulerDeps {
  inputEl: HTMLTextAreaElement;
  post: (message: WebviewToHost) => void;
  isRunning: () => boolean;
  /** 生成中态文案（d() 单源出口——i18n 键 input.ghostGenerating）。 */
  generatingLabel: () => string;
  /** Tab 接受后的入框派生（值/撤销记录/占位符收敛由 main.ts 承接）。 */
  onAccepted: (text: string) => void;
  /** 显隐翻转通知（占位符 overlay 让位反转）。 */
  onVisibilityChanged: () => void;
}

export interface GhostScheduler {
  /** 回复结束后去抖调度（条件不满足零动作）。 */
  schedule(): void;
  /** 取消单源（Esc/开始输入/会话切换/新轮）。 */
  cancel(reason: "esc" | "input" | "session" | "run"): void;
  /** prompt_suggestion 接入（requestId 对账 + 条件重验 + 失败静默）。 */
  applySuggestion(requestId: number, text: string | undefined): void;
  /** Tab 接受（建议在位时；main.ts keydown 判定后调用）。 */
  accept(): void;
  /** 开关热更（config 载荷；关即取消在位建议）。 */
  setEnabled(on: boolean): void;
  /** 开关在位态（调度门槛判据）。 */
  readonly enabled: boolean;
}

export function createGhostScheduler(controller: GhostSuggestionController, deps: GhostSchedulerDeps): GhostScheduler {
  let enabled = false;
  let requestSeq = 0;
  let activeRequestId = 0; // 0 = 无在途/在位请求
  let timer: ReturnType<typeof setTimeout> | null = null;

  const cancel = (reason: "esc" | "input" | "session" | "run"): void => {
    void reason; // 取消缘由（诊断面；行为等价——全路径同收敛）
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    activeRequestId = 0; // 在途请求到达即丢弃（requestId 对账失效）
    controller.hide();
    deps.onVisibilityChanged();
  };

  return {
    schedule(): void {
      if (!enabled) return;
      if (deps.inputEl.value.length > 0 || deps.isRunning()) return;
      cancel("run");
      timer = setTimeout(() => {
        timer = null;
        if (!enabled || deps.inputEl.value.length > 0 || deps.isRunning()) return; // 条件重验
        const requestId = ++requestSeq;
        activeRequestId = requestId;
        controller.showGenerating(deps.generatingLabel());
        deps.post({ kind: "request_prompt_suggestion", requestId });
      }, GHOST_SUGGESTION_DELAY_MS);
    },
    cancel,
    applySuggestion(requestId: number, text: string | undefined): void {
      if (requestId !== activeRequestId) return; // 竞态丢弃（陈旧/已取消请求）
      activeRequestId = 0;
      const suggestion = typeof text === "string" ? text.trim() : "";
      if (suggestion.length === 0) {
        controller.hide(); // 失败/无建议：静默清生成态（零提示噪音）
      } else if (deps.inputEl.value.length === 0 && !deps.isRunning()) {
        controller.show(suggestion); // 条件重验：非空/运行中不落建议（直接丢弃非缓存）
      } else {
        controller.hide();
      }
      deps.onVisibilityChanged();
    },
    accept(): void {
      const text = controller.text;
      cancel("input");
      if (text === null) return;
      deps.onAccepted(text);
    },
    setEnabled(on: boolean): void {
      if (on === enabled) return;
      enabled = on;
      if (!on) cancel("session"); // 关即取消在位/在途面
    },
    get enabled(): boolean {
      return enabled;
    },
  };
}
