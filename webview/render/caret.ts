// 输入框光标形态可配（Issue #168，批 M5）：line/underline/block × 闪烁速度。
// 原生优先：CSS.supports("caret-shape", ...) 检测——支持则纯 CSS 消费零 JS
// （data 属性 + styles.css 批 M5 光标节的 caret-shape 规则；JS 仅落属性）。
// 自绘兑底：不支持时镜像测量（mirror 元素同排版约束复算光标位）+ 自绘光标元素
// （rAF 合批更新——同帧多事件一更；输入/选择/滚动/焦点/resize 全事件挂调度，blur 即隐）；
// 原生光标以 caret-color:transparent 熄灭（选区可见性不受影响）。
// 闪烁速度：自绘光标动画时长分档（none = 静态零动画）；动效关闭（body.sd-motion-off /
// prefers-reduced-motion）由全局门控熄动画 = 静态光标（CSS 面单源）。
// shell 变身态自绘光标配色对齐 token 着色层基色（--sd-input-fg——覆盖层基文字同源色）。
// jsdom 口径：无 CSS.supports → 自绘路径（元素在位可断言）；布局恒 0 → 光标归位原点
// 无害（#D-10 同口径）；rAF 由测试窗口桩驱动。

/** 光标形态（Issue #168 正文三值）。 */
export type CaretStyle = "line" | "underline" | "block";
/** 闪烁速度（Issue #168 正文四值；none = 静态）。 */
export type CaretBlinkSpeed = "none" | "slow" | "medium" | "fast";

/** 合法值域（config 载荷校验消费面；非法/缺省回 line/medium 缺省档）。 */
export const CARET_STYLES: readonly CaretStyle[] = ["line", "underline", "block"];
export const CARET_BLINK_SPEEDS: readonly CaretBlinkSpeed[] = ["none", "slow", "medium", "fast"];

/** 闪烁周期分档（ms；none = 0 零动画静态——时长分档不入 CSS token 域：分档为可测常量面）。 */
export const CARET_BLINK_CYCLE_MS: Record<CaretBlinkSpeed, number> = {
  none: 0,
  slow: 1500,
  medium: 900,
  fast: 500,
};

/** caret-shape 原生支持检测（CSS.supports 不可得 = 不支持 → 自绘兑底）。 */
export function caretShapeNativeSupported(): boolean {
  try {
    return typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("caret-shape", "block");
  } catch {
    return false;
  }
}

/** 归一（未知/缺省回缺省档——config 载荷容错）。 */
export function normalizeCaretStyle(raw: string | undefined): CaretStyle {
  return CARET_STYLES.includes(raw as CaretStyle) ? (raw as CaretStyle) : "line";
}

export function normalizeCaretBlinkSpeed(raw: string | undefined): CaretBlinkSpeed {
  return CARET_BLINK_SPEEDS.includes(raw as CaretBlinkSpeed) ? (raw as CaretBlinkSpeed) : "medium";
}

export interface CaretController {
  /** 配置应用（形态 + 闪烁速度；原生路径零 JS 消费——仅落 data 属性）。 */
  applyConfig(style: CaretStyle, blink: CaretBlinkSpeed): void;
  /** 自绘路径在位判定（原生路径 = false——无自绘元素）。 */
  isFallback(): boolean;
}

/**
 * 创建光标控制器（main.ts 唯一实例）。自绘元素 = .sd-caret（壳内绝对定位）+
 * .sd-caret-mirror（测量镜像，visibility:hidden 不参与视觉）；rAF 合批调度
 * （pending 标志 + 单帧排空）。
 */
export function createCaretController(inputEl: HTMLTextAreaElement, inputShell: HTMLElement): CaretController {
  const native = caretShapeNativeSupported();
  const mirrorEl = document.createElement("pre");
  mirrorEl.className = "sd-caret-mirror";
  mirrorEl.setAttribute("aria-hidden", "true");
  const caretEl = document.createElement("span");
  caretEl.className = "sd-caret";
  caretEl.setAttribute("aria-hidden", "true");

  let scheduled = false;

  const scheduleUpdate = (): void => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      update();
    });
  };

  /** 镜像排版对齐（字号热更/宽度变化后即时重读——font 族/padding/width 三面）。 */
  const syncMirrorStyles = (): void => {
    const cs = getComputedStyle(inputEl);
    mirrorEl.style.font = cs.font;
    mirrorEl.style.letterSpacing = cs.letterSpacing;
    mirrorEl.style.padding = "0"; // 镜像坐标系 = 内容盒原点（padding 由外层定位补）
    mirrorEl.style.width = `${Math.max(0, inputEl.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0))}px`;
  };

  /** 测量 + 定位（rAF 批内单次执行；blur 态直接隐）。 */
  const update = (): void => {
    if (native) return;
    if (document.activeElement !== inputEl) {
      caretEl.hidden = true;
      return;
    }
    syncMirrorStyles();
    mirrorEl.textContent = "";
    const pos = inputEl.selectionStart ?? 0;
    mirrorEl.appendChild(document.createTextNode(inputEl.value.slice(0, pos)));
    const marker = document.createElement("span");
    marker.textContent = "\u200b"; // 零宽标记（光标位锚点）
    mirrorEl.appendChild(marker);
    const cs = getComputedStyle(inputEl);
    const originX = inputEl.offsetLeft + (parseFloat(cs.paddingLeft) || 0);
    const originY = inputEl.offsetTop + (parseFloat(cs.paddingTop) || 0);
    caretEl.hidden = false;
    caretEl.style.left = `${originX + marker.offsetLeft - inputEl.scrollLeft}px`;
    caretEl.style.top = `${originY + marker.offsetTop - inputEl.scrollTop}px`;
  };

  if (!native) {
    inputShell.insertBefore(mirrorEl, inputShell.firstChild);
    inputShell.appendChild(caretEl);
    caretEl.hidden = true;
    inputShell.classList.add("sd-caret-fallback");
    for (const type of ["input", "click", "keyup", "select", "focus", "scroll"] as const) {
      inputEl.addEventListener(type, scheduleUpdate);
    }
    window.addEventListener("resize", scheduleUpdate);
    inputEl.addEventListener("blur", () => {
      caretEl.hidden = true;
    });
    scheduleUpdate();
  }

  return {
    applyConfig(style: CaretStyle, blink: CaretBlinkSpeed): void {
      inputEl.dataset.caretStyle = style;
      inputEl.dataset.caretBlink = blink;
    },
    isFallback(): boolean {
      return !native;
    },
  };
}
