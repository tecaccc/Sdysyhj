// 富占位符 overlay 渲染层（Issue #169，批 M5）：textarea 上叠占位 div（aria-hidden
// 装饰，pointer-events 透传——与输入零冲突）；markdown 强调段（**@**）→ 加粗 span
// （renderEmphasisInto——零 innerHTML 消毒口径）；原生 placeholder 保留为无 overlay
// 兜底（属性面 = stripEmphasis 后纯文本；overlay 在位时 CSS 熄 ::placeholder 防双显
// ——styles.css 批 M5 占位符节）。自适应重排：宽度变化（ResizeObserver）+ 字体加载
// （document.fonts.ready）后重渲染（单行/两行形态判定随实际宽度；jsdom 无两 API →
// 零接线零动作——测试经 update() 直驱）。状态族文本（shell/running/未就绪/正常）
// 由 main.ts 状态机注入（stateText 单源回调）。

import { renderEmphasisInto, stripEmphasis } from "./richText";

/** 渲染层注入面（状态机与 ghost 态在 main.ts——渲染层零状态依赖）。 */
export interface PlaceholderOverlayDeps {
  inputEl: HTMLTextAreaElement;
  inputShell: HTMLElement;
  /** 占位符状态族源文本（markdown 强调形态；原生属性面 = stripEmphasis 派生）。 */
  stateText: () => string;
  /** ghost 在位判定（生成中/已就绪两态——overlay 让位）。 */
  ghostActive: () => boolean;
}

export interface PlaceholderOverlay {
  /** 双面收敛（状态文本 → overlay 富渲染 + 原生属性纯文本；空态/ghost 态显隐）。 */
  update(): void;
  /** 空态占位两行形态的高度地板（overlay 实测高；jsdom 零布局 → 0 兑底）。 */
  floorHeightPx(): number;
  /** overlay 元素（测试锚点）。 */
  readonly el: HTMLElement;
}

export function createPlaceholderOverlay(deps: PlaceholderOverlayDeps): PlaceholderOverlay {
  const el = document.createElement("div");
  el.id = "placeholder-overlay";
  el.className = "placeholder-overlay";
  el.setAttribute("aria-hidden", "true");
  deps.inputShell.insertBefore(el, document.getElementById("input")!);

  const update = (): void => {
    const rich = deps.stateText();
    deps.inputEl.placeholder = stripEmphasis(rich);
    const show = deps.inputEl.value.length === 0 && !deps.ghostActive();
    deps.inputShell.classList.toggle("ph-overlay-on", show);
    if (show) renderEmphasisInto(el, rich);
    el.hidden = !show;
  };

  // 自适应重排接线（宽度/字体加载变化 → 重渲染；特性检测缺席环境零接线零动作）
  if (typeof ResizeObserver === "function") new ResizeObserver(() => update()).observe(deps.inputEl);
  if (typeof document.fonts?.ready?.then === "function") void document.fonts.ready.then(() => update());

  return {
    update,
    floorHeightPx(): number {
      if (el.hidden) return 0;
      return el.offsetHeight;
    },
    get el(): HTMLElement {
      return el;
    },
  };
}
