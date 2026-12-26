// Markdown 渲染：marked + KaTeX 数学 + 渲染器定制包 + 链接/图片策略 + 高亮去耦 + DOMPurify 消毒。
// Issue #147（批 M3a）高亮与渲染去耦（保持）：
//   · 渲染时零同步高亮——完成代码块按「语言 + 分隔符 + 文本」签名查缓存：命中 → 复用已高亮
//     HTML（不重复调 hljs）；未命中 → 纯转义 pending 形态（data-code-block-pending +
//     data-code-sig 签名），由独立 200ms 定时器上色（高亮节拍与渲染节拍解耦）；
//   · 尾段未完成代码块（#146 closesFence 半截围栏）由消费面 TextBlockView 降格为纯
//     data-code-block-pending（去签名），本定时器对其零处理——完成前不高亮，闭合一次性上色；
//   · 缓存上限 512 条全清重建。armPendingHighlightFromDom（#149）：完成态零重放收养路径
//     为降格 pending 块恢复签名（Language 自 code class 探测）→ 交本定时器一次性上色。
// Issue #151（批 M3b）数学渲染：四形态数学 token（inline：$…$（关闭定界符后随数字拒绝——
//   货币对判据）+ \(…\)；display：$$…$$、\[…\]）→ KaTeX renderToString（output:"mathml"——
//   单一 MathML 输出面：零内联 style、零 webfont 依赖，Chromium 109+ 原生 MathML 渲染）；
//   消毒口径 = mathml 标签 + class 白名单精确最小放行（KATEX_MATHML_TAGS/ATTRS，0.19.2
//   dist 输出面实测枚举）；未完成数学表达式（无关闭定界符）不成 token → 纯文本呈现（流中
//   安全占位，完成态随块 commit 渲染——#146 完成块语义零新增分支）。
// Issue #152（批 M3b）渲染器定制包：表格 CJK 列宽（全角计 2ch、封顶 16ch → <col> 的
//   --sd-col-min 单变量——DOMPurify uponSanitizeAttribute 钩子对该「COL 元素 + 单变量
//   精确模式」最小放行，其余 style 一律摘除）+ 元素源回存（blockquote/li/table 原始
//   markdown 转义入 data-md-source）+ 块级 dir="auto"（RTL 自适应）+ 纯文本快速路径
//   （无 markdown 特征粗扫命中 → 跳过完整解析直出转义段落，与 marked 输出逐字节等价）。
// Issue #153（批 M3b）链接与图片：链接 href 白名单 http/https → target=_blank +
//   rel=noopener；非白名单按工作区路径渲染 data-file-path 可点 span（点击经 webview→宿主
//   open_workspace_file 协议消息）；图片一律「图片已省略」占位（零外链拉取——CSP img-src
//   收窄语义由渲染器承担，markdown 语法图片零 <img> 输出；原文内嵌原始 <img> 维持既有
//   消毒语义——事件属性剥除、元素惰性保留，NFR-03 V02/V09 探针口径不回退）。
// 降级链（#148）：renderMarkdown 本体 marked 抛错 → 转义 <pre> 纯文本（一档之外的既有兜底
// 保留；三级降级的二/三档在 streamText 基座）。

import DOMPurify from "dompurify";
import hljs from "highlight.js/lib/common";
import katex from "katex";
import { marked, type Tokens } from "marked";

marked.setOptions({ gfm: true, breaks: true });

/** 高亮缓存上限（全清重建；签名含代码全文，512 = 会话级量级上界）。 */
const CODE_HIGHLIGHT_CACHE_MAX = 512;

/** 签名 → 已高亮 <pre> HTML 缓存（Issue #147 签名去重——未变不高亮）。 */
const highlightCache = new Map<string, string>();

/** 高亮独立节拍（Issue #147 正文 200ms；渲染零 hljs，上色仅经本定时器批处理）。 */
export const CODE_HIGHLIGHT_FLUSH_MS = 200;

// ---------- Issue #152：表格 CJK 列宽（--sd-col-min 单变量精确放行口径） ----------

/** 全角/宽字符判据（CJK 表列宽计 2ch 的字符面：CJK 统表/扩展、假名、谚文、全角形式、
 *  CJK 标点——常见排版宽度近似口径，非 Unicode 完整东亚宽度枚举）。 */
function isWideCodePoint(cp: number): boolean {
  return (
    (cp >= 0x1100 && cp <= 0x115f) ||
    (cp >= 0x2e80 && cp <= 0xa4cf) ||
    (cp >= 0xac00 && cp <= 0xd7a3) ||
    (cp >= 0xf900 && cp <= 0xfaff) ||
    (cp >= 0xfe30 && cp <= 0xfe4f) ||
    (cp >= 0xff00 && cp <= 0xff60) ||
    (cp >= 0xffe0 && cp <= 0xffe6) ||
    (cp >= 0x3000 && cp <= 0x30ff) ||
    (cp >= 0x4e00 && cp <= 0x9fff) ||
    (cp >= 0x20000 && cp <= 0x3fffd)
  );
}

/** 单元格展示宽度（全角计 2、半角计 1——markdown 记号原样计入，宽度近似值）。 */
function cellDisplayWidth(text: string): number {
  let width = 0;
  for (const ch of text) width += isWideCodePoint(ch.codePointAt(0) ?? 0) ? 2 : 1;
  return width;
}

/** Issue #152：表格每列最小宽（全角计 2ch、封顶 16ch；表头与全体数据行取最大）。 */
const TABLE_COL_WIDTH_CAP_CH = 16;

function columnMinWidthsCh(token: Tokens.Table): number[] {
  const columns = token.header.length;
  const widths = token.header.map((cell) => cellDisplayWidth(cell.text));
  for (const row of token.rows) {
    row.forEach((cell, i) => {
      if (i >= columns) return;
      const w = cellDisplayWidth(cell.text);
      if (w > widths[i]!) widths[i] = w;
    });
  }
  return widths.map((w) => Math.min(Math.max(w, 1), TABLE_COL_WIDTH_CAP_CH));
}

/** #152 --sd-col-min 单变量精确模式（消毒钩子唯一放行形态；其他 style 一律摘除）。 */
const COL_MIN_STYLE_RE = /^--sd-col-min:\s*\d+(\.\d+)?ch\s*;?$/;

// DOMPurify 属性消毒钩子（模块级一次性注册；Issue #152 精确最小放行）：
//   · <col> 的 style 值恰为 --sd-col-min 单变量模式 → forceKeepAttr 放行（表格 CJK 列宽
//     唯一放行面——FORBID_ATTR style 对其余一切元素保持既有口径）；
//   · 其余 style 一律 keepAttr=false 摘除（含 KaTeX katex-error 的 color 内联——错误文案
//     保义降级为无色，NFR-03 V14 expression 向量口径不回退）。
DOMPurify.addHook("uponSanitizeAttribute", (node, data) => {
  if (data.attrName !== "style") return;
  if (node.nodeName === "COL" && COL_MIN_STYLE_RE.test(data.attrValue.trim())) {
    data.forceKeepAttr = true;
    return;
  }
  data.keepAttr = false;
});

// ---------- Issue #151：KaTeX 数学（mathml 输出面精确白名单——0.19.2 dist 实测枚举） ----------

/** KaTeX output:"mathml" 产出的 MathML 标签集（dist MathNode 构造面全枚举 + 根 span 的
 *  class 由默认 html profile 放行）。 */
const KATEX_MATHML_TAGS = [
  "annotation", "math", "menclose", "mfrac", "mglyph", "mi", "mn", "mo", "mover",
  "mpadded", "mphantom", "mroot", "mrow", "mspace", "msqrt", "mstyle", "msub",
  "msubsup", "msup", "mtable", "mtd", "mtext", "mtr", "munder", "munderover", "semantics",
];

/** KaTeX mathml 输出属性面（展示属性 inert：无执行/无引用语义；class/title 由默认面放行）。 */
const KATEX_MATHML_ATTRS = [
  "columnalign", "columnspacing", "display", "displaystyle", "encoding", "height", "lspace",
  "mathbackground", "mathcolor", "mathsize", "mathvariant", "notation", "rowspacing", "rspace",
  "scriptlevel", "stretchy", "voffset", "width", "xmlns",
];

/** Issue #151 数学 token（四形态；display = $$…$$ / \[…\]，inline = $…$ / \(…\)）。 */
interface SdMathToken extends Tokens.Generic {
  tex: string;
  display: boolean;
}

/** inline $…$ 关闭定界符后随数字拒绝（货币对判据：「$5–$10」不成 token 保字面）。 */
const INLINE_MATH_DOLLAR_RE = /^\$([^\n$]+?)\$(?!\d)/;
const DISPLAY_MATH_DOLLAR_RE = /^\$\$([\s\S]+?)\$\$/;
const DISPLAY_MATH_BRACKET_RE = /^\\\[([\s\S]+?)\\\]/;
const INLINE_MATH_PAREN_RE = /^\\\(([\s\S]+?)\\\)/;

/** 数学定界符首个候选位（marked 扩展 start 钩子——lexer 剪枝）。 */
function mathStart(src: string): number | undefined {
  let idx = -1;
  for (const probe of ["$$", "$", "\\[", "\\("]) {
    const at = src.indexOf(probe);
    if (at >= 0 && (idx < 0 || at < idx)) idx = at;
  }
  return idx < 0 ? undefined : idx;
}

/** 四形态数学 token 探测（未完成表达式——无关闭定界符——不成 token，纯文本呈现）。 */
function tokenizeMath(src: string): Pick<SdMathToken, "tex" | "display" | "raw"> | undefined {
  let m = DISPLAY_MATH_DOLLAR_RE.exec(src);
  if (m !== null) return { raw: m[0], tex: m[1], display: true };
  m = DISPLAY_MATH_BRACKET_RE.exec(src);
  if (m !== null) return { raw: m[0], tex: m[1], display: true };
  m = INLINE_MATH_PAREN_RE.exec(src);
  if (m !== null) return { raw: m[0], tex: m[1], display: false };
  m = INLINE_MATH_DOLLAR_RE.exec(src);
  if (m !== null) {
    const tex = m[1]!;
    // 开闭定界符紧邻空白不成数学（「$ x$」「$x $」保字面）；关闭后随数字已由 (?!\d) 拒绝
    if (/^[ \t]/.test(tex) || /[ \t]$/.test(tex)) return undefined;
    return { raw: m[0], tex, display: false };
  }
  return undefined;
}

/** KaTeX 渲染（output:"mathml"；失败 → 原文转义保义回退，数学面零崩流）。 */
function renderMathHtml(tex: string, display: boolean, raw: string): string {
  try {
    return katex.renderToString(tex, { output: "mathml", displayMode: display, throwOnError: false });
  } catch {
    return escapeHtml(raw);
  }
}

// ---------- Issue #152：纯文本快速路径（无 markdown 特征粗扫 → 零解析成本直出） ----------

/** markdown 特征粗扫（保守 bail：任一命中即走完整管线——bail 面宁宽勿窄，等价性测试锚定）。 */
const PLAIN_PROSE_BAIL_RE = /[\\`*_~[\]<>|#$\r]/;
const PLAIN_PROSE_AUTOLINK_RE = /https?:\/\/|\bwww\./i;
const PLAIN_PROSE_BULLET_RE = /^[ \t]*[-+*][ \t]/m;
const PLAIN_PROSE_ORDERED_RE = /^[ \t]*\d{1,9}[.)][ \t]/m;
const PLAIN_PROSE_SETEXT_HR_RE = /^[ \t]*([-=*_])[ \t]*\1[ \t]*\1[ \t]*$/m;

/** Issue #152：纯文本判定（无 markdown 特征 → 快速路径候选；保守 bail 矩阵见测试）。 */
export function isPlainProse(text: string): boolean {
  if (text.length === 0) return true;
  if (PLAIN_PROSE_BAIL_RE.test(text)) return false;
  if (PLAIN_PROSE_AUTOLINK_RE.test(text)) return false;
  if (PLAIN_PROSE_BULLET_RE.test(text)) return false;
  if (PLAIN_PROSE_ORDERED_RE.test(text)) return false;
  if (PLAIN_PROSE_SETEXT_HR_RE.test(text)) return false;
  // 续行行首空白（marked 的 br 前导空白归一语义）与制表符尾随面 → 交完整管线（等价性边界）
  if (/\n[ \t]/.test(text)) return false;
  return true;
}

/** marked 文本转义口径（' 亦转义——marked esc 输出面等价）。 */
function escapeProseChar(text: string): string {
  return escapeHtml(text).replace(/'/g, "&#39;");
}

/** 纯文本直出（与 marked.parse 输出逐字节等价：空行分段 + 段内 \n → <br> + 非末行
 *  尾随空格剥除——等价性由单测逐样例锚定）。 */
function plainProseHtml(text: string): string {
  const paragraphs: string[] = [];
  let current: string[] = [];
  for (const line of text.split("\n")) {
    if (line.trim() === "") {
      if (current.length > 0) {
        paragraphs.push(current.join("\n"));
        current = [];
      }
      continue;
    }
    current.push(line);
  }
  if (current.length > 0) paragraphs.push(current.join("\n"));
  return paragraphs
    .map((para) => {
      const lines = para.split("\n");
      const normalized = lines.map((line, i) =>
        i < lines.length - 1 ? line.replace(/[ ]+$/, "") : line
      );
      return `<p dir="auto">${escapeProseChar(normalized.join("\n")).replace(/\n/g, "<br>")}</p>\n`;
    })
    .join("");
}

/** 快速路径命中计数（观测面：长纯文本回复零解析成本的判据数据源）。 */
let plainProseFastPathHits = 0;

// ---------- 基础转义 ----------

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** 属性值转义（data-* 源回存面——引号/尖括号/& 零注入）。 */
function escapeAttrValue(text: string): string {
  return escapeHtml(text).replace(/'/g, "&#39;");
}

/** 完成代码块签名（语言 + 分隔符 \0 + 文本——同签名恒同高亮结果，去重判据）。 */
function codeSignature(lang: string, text: string): string {
  return `${lang}\u0000${text}`;
}

function storeHighlight(signature: string, html: string): void {
  if (highlightCache.size >= CODE_HIGHLIGHT_CACHE_MAX) highlightCache.clear();
  highlightCache.set(signature, html);
}

/** 已知语言完成块的高亮 HTML（同步 hljs——仅缓存未命中路径，由 200ms 定时器调用）。 */
function highlightedPreHtml(lang: string, text: string): string {
  const body = hljs.highlight(text, { language: lang }).value;
  return `<pre class="code-block"><code class="hljs language-${lang}">${body}</code></pre>\n`;
}

/** 独立 200ms 定时器：处理文档内挂起签名块（仅签名变化的完成块——渲染节拍零进入）。 */
function scheduleHighlightFlush(): void {
  if (highlightFlushHandle !== null) return;
  highlightFlushHandle = window.setTimeout(() => {
    highlightFlushHandle = null;
    flushPendingHighlights();
  }, CODE_HIGHLIGHT_FLUSH_MS);
}

/** 上色批处理：data-code-sig 挂起块 → 签名查缓存/同步高亮 → 原位替换已高亮形态。 */
function flushPendingHighlights(): void {
  const pending = document.querySelectorAll("pre.code-block[data-code-sig]");
  for (const el of pending) {
    if (!(el instanceof HTMLPreElement) || !el.isConnected) continue;
    const raw = el.getAttribute("data-code-sig") ?? "";
    // 属性承载 encodeURIComponent 形态（属性值零引号/尖括号注入面）——先解码再切分
    let signature: string;
    try {
      signature = decodeURIComponent(raw);
    } catch {
      el.removeAttribute("data-code-sig"); // 畸形签名（非本渲染器产物）：摘除防重扫
      continue;
    }
    const fenceSep = signature.indexOf("\u0000");
    if (fenceSep < 0) {
      el.removeAttribute("data-code-sig");
      continue;
    }
    const lang = signature.slice(0, fenceSep);
    const text = signature.slice(fenceSep + 1);
    let html: string;
    const cached = highlightCache.get(signature);
    if (cached !== undefined) {
      html = cached;
    } else {
      try {
        html = highlightedPreHtml(lang, text);
        storeHighlight(signature, html);
      } catch {
        // 高亮失败（语言探测异常等）：摘除签名留纯转义形态，不阻塞批处理与流式
        el.removeAttribute("data-code-sig");
        continue;
      }
    }
    el.outerHTML = html;
  }
}

/** Issue #149：降格 pending 块恢复上色签名（完成态零重放收养路径的收尾动作——尾段
 *  closesFence 半截围栏降格时摘除了签名；收养后 DOM 不重排，此处按 code 元素的语言
 *  class 与文本重建签名交独立定时器一次性上色）。非降格形态/未知语言零动作。 */
export function armPendingHighlightFromDom(pre: HTMLPreElement): void {
  if (pre.hasAttribute("data-code-sig")) return;
  const code = pre.querySelector("code");
  if (!(code instanceof HTMLElement)) return;
  const langMatch = /(?:^|\s)language-([\w-]+)/.exec(code.className);
  if (langMatch === null) return;
  const lang = langMatch[1]!;
  if (!hljs.getLanguage(lang)) return;
  const text = code.textContent ?? "";
  pre.setAttribute("data-code-sig", encodeURIComponent(codeSignature(lang, text)));
  scheduleHighlightFlush();
}

let highlightFlushHandle: number | null = null;

// ---------- 渲染器定制（marked renderer 扩展：#147 code / #152 定制包 / #153 链接图片） ----------

marked.use({
  extensions: [
    {
      name: "sdMath",
      level: "inline",
      start: mathStart,
      tokenizer(src: string): SdMathToken | undefined {
        const token = tokenizeMath(src);
        if (token === undefined) return undefined;
        return { type: "sdMath", raw: token.raw, tex: token.tex, display: token.display };
      },
      renderer(token: Tokens.Generic): string {
        const math = token as SdMathToken;
        return renderMathHtml(math.tex, math.display, math.raw);
      },
    },
  ],
  renderer: {
    // Issue #147：渲染时零同步高亮——缓存命中复用，未命中 pending 形态（data-code-sig 承载
    // encodeURIComponent 签名，属性值零引号/尖括号注入面）+ 200ms 定时器上色。
    code(token: { text: string; lang?: string }): string {
      const lang = (token.lang ?? "").split(/\s+/)[0];
      if (lang && hljs.getLanguage(lang)) {
        const signature = codeSignature(lang, token.text);
        const cached = highlightCache.get(signature);
        if (cached !== undefined) return cached;
        scheduleHighlightFlush();
        return `<pre class="code-block" data-code-block-pending="" data-code-sig="${encodeURIComponent(
          signature
        )}"><code class="hljs language-${lang}">${escapeHtml(token.text)}</code></pre>\n`;
      }
      return `<pre class="code-block"><code class="hljs${lang ? ` language-${lang}` : ""}">${escapeHtml(
        token.text
      )}</code></pre>\n`;
    },
    // Issue #153：URL 白名单 http/https → target=_blank；非白名单 → 工作区路径可点 span
    // （data-file-path——点击经 webview→宿主 open_workspace_file 协议消息打开，main.ts 委托）。
    link(token: { href: string; title?: string | null; text: string }): string {
      const href = token.href ?? "";
      const title = token.title ? ` title="${escapeHtml(token.title)}"` : "";
      if (/^https?:\/\//i.test(href)) {
        return `<a href="${escapeHtml(href)}"${title} target="_blank" rel="noopener noreferrer">${token.text}</a>`;
      }
      return `<span class="md-file-link" data-file-path="${escapeHtml(href)}"${title}>${token.text}</span>`;
    },
    // Issue #153：图片省略占位（markdown 语法图片零 <img> 输出——零外链拉取、零破图；
    // alt 入 title 供悬停/辅助语义）。
    image(token: { href?: string; title?: string | null; text: string }): string {
      const alt = token.text ?? "";
      const title = token.title ? ` title="${escapeHtml(token.title)}"` : ` title="${escapeHtml(alt)}"`;
      return `<span class="md-img-omitted" data-img-alt="${escapeAttrValue(alt)}"${title}>图片已省略</span>`;
    },
    // Issue #152：块级 dir="auto"（RTL 内容自适应对齐）。
    paragraph(token: Tokens.Paragraph): string {
      return `<p dir="auto">${this.parser.parseInline(token.tokens)}</p>\n`;
    },
    heading(token: Tokens.Heading): string {
      return `<h${token.depth} dir="auto">${this.parser.parseInline(token.tokens)}</h${token.depth}>\n`;
    },
    // Issue #152：元素源回存（blockquote 原始 markdown 转义入 data-md-source）+ dir=auto。
    blockquote(token: Tokens.Blockquote): string {
      const source = escapeAttrValue(token.raw);
      return `<blockquote dir="auto" data-md-source="${source}">\n${this.parser.parse(token.tokens)}</blockquote>\n`;
    },
    list(token: Tokens.List): string {
      const source = escapeAttrValue(token.raw);
      let body = "";
      for (const item of token.items) body += this.listitem(item);
      const tag = token.ordered ? "ol" : "ul";
      const startAttr = token.ordered && token.start !== 1 ? ` start="${token.start}"` : "";
      return `<${tag}${startAttr} dir="auto" data-md-source="${source}">\n${body}</${tag}>\n`;
    },
    // Issue #152：li 源回存（列表项原始 markdown——复制/导出可取回原始源）。
    listitem(item: Tokens.ListItem): string {
      const source = escapeAttrValue(item.raw);
      return `<li data-md-source="${source}">${this.parser.parse(item.tokens)}</li>\n`;
    },
    // Issue #152：表格 CJK 列宽（colgroup 每列最小宽 --sd-col-min 单变量）+ 源回存 + dir=auto。
    // 逐行结构与 marked 默认 table 逐字节同构（thead/tbody 形态保持）。
    table(token: Tokens.Table): string {
      const source = escapeAttrValue(token.raw);
      const colgroup =
        `<colgroup>` +
        columnMinWidthsCh(token)
          .map((w) => `<col style="--sd-col-min: ${w}ch">`)
          .join("") +
        `</colgroup>\n`;
      let headCells = "";
      for (const cell of token.header) headCells += this.tablecell(cell);
      const head = this.tablerow({ text: headCells });
      let bodyRows = "";
      for (const row of token.rows) {
        let cells = "";
        for (const cell of row) cells += this.tablecell(cell);
        bodyRows += this.tablerow({ text: cells });
      }
      if (bodyRows) bodyRows = `<tbody>\n${bodyRows}</tbody>\n`;
      return `<table dir="auto" data-md-source="${source}">\n${colgroup}<thead>\n${head}</thead>\n${bodyRows}</table>\n`;
    },
  },
});

/** 渲染并消毒 Markdown → 安全 HTML。 */
export function renderMarkdown(text: string): string {
  // Issue #152 纯文本快速路径：无 markdown 特征 → 零解析直出（与完整管线逐字节等价）
  if (isPlainProse(text)) {
    plainProseFastPathHits += 1;
    return sanitizeMarkdown(plainProseHtml(text));
  }
  let html: string;
  try {
    html = marked.parse(text, { async: false }) as string;
  } catch {
    html = `<pre>${escapeHtml(text)}</pre>`;
  }
  return sanitizeMarkdown(html);
}

/** 消毒（NFR-03 防 XSS）：KaTeX mathml 白名单 + 链接 target 面 + col 单变量钩子在位。 */
function sanitizeMarkdown(html: string): string {
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    ADD_TAGS: KATEX_MATHML_TAGS,
    ADD_ATTR: [...KATEX_MATHML_ATTRS, "target"],
    FORBID_TAGS: ["style", "form", "input", "button", "iframe", "object", "embed"],
    FORBID_ATTR: ["srcset"],
  });
}

export function escapeText(text: string): string {
  return escapeHtml(text);
}

/** 高亮缓存规模（#147 观测面：去重生效判据数据源）。 */
export function codeHighlightCacheSize(): number {
  return highlightCache.size;
}

/** 纯文本快速路径命中计数（#152 观测面）。 */
export function plainProseFastPathCount(): number {
  return plainProseFastPathHits;
}

/** 测试隔离钩子（仅 test 使用：清签名缓存与悬挂上色定时器——确定性门禁前提）。 */
export function clearCodeHighlightStateForTests(): void {
  highlightCache.clear();
  if (highlightFlushHandle !== null) {
    window.clearTimeout(highlightFlushHandle);
    highlightFlushHandle = null;
  }
  plainProseFastPathHits = 0;
}
