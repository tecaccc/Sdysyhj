// 富占位符强调渲染（Issue #169，批 M5）：markdown 有限子集——粗体（**…**）。
// 占位符 overlay 消费：`**@**` 等强调段渲染为加粗 span（视觉层级），消毒口径保持
// 零 HTML（DOM 构造 = createElement + textContent，无 innerHTML 直插）；未配对
// `**` 按字面文本处理（不吞不静默）。原生 placeholder 兜底文本 = stripEmphasis
// （同一 d() 键单源派生——模板初值（chatPanel 域）与键表同步面见任务单注记）。

/** 强调段（**…** 内 = strong；解析结果保持原文全量——拼接零丢失）。 */
export interface RichSpan {
  text: string;
  strong: boolean;
}

/**
 * 解析 `**…**` 强调段（有限子集：仅粗体；跨行配对按字面——占位符文本单行为主面）。
 * 形如 "输入 **@** 引用" → [{输入 },{@,strong},{ 引用}]（含空白原样保留）。
 */
export function parseMarkdownEmphasis(text: string): RichSpan[] {
  const spans: RichSpan[] = [];
  let rest = text;
  let strong = false;
  while (rest.length > 0) {
    const idx = rest.indexOf("**");
    if (idx < 0) {
      spans.push({ text: rest, strong });
      break;
    }
    if (idx > 0 || strong) spans.push({ text: rest.slice(0, idx), strong });
    rest = rest.slice(idx + 2);
    strong = !strong; // 配对翻转；结尾未闭合 → 余量按当前档字面输出
  }
  if (spans.length === 0) spans.push({ text: "", strong: false });
  return spans;
}

/** 原生 placeholder 兜底文本（** 剥除——属性面纯文本零标记）。 */
export function stripEmphasis(text: string): string {
  return text.replace(/\*\*/g, "");
}

/** 强调段 DOM 渲染（加粗 span 类 = .placeholder-strong；容器清场后全量重建）。 */
export function renderEmphasisInto(container: HTMLElement, text: string): void {
  container.textContent = "";
  for (const span of parseMarkdownEmphasis(text)) {
    if (span.strong) {
      const el = document.createElement("strong");
      el.className = "placeholder-strong";
      el.textContent = span.text;
      container.appendChild(el);
    } else {
      container.appendChild(document.createTextNode(span.text));
    }
  }
}
