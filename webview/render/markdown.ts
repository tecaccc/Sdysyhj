// Markdown 渲染：marked + highlight.js 语言高亮 + DOMPurify 消毒（NFR-03 防 XSS）。
// Issue #147（批 M3a）高亮与渲染去耦：
//   · 渲染时零同步高亮——完成代码块按「语言 + 分隔符 + 文本」签名查缓存：命中 → 复用已高亮
//     HTML（不重复调 hljs）；未命中 → 纯转义 pending 形态（data-code-block-pending +
//     data-code-sig 签名），由独立 200ms 定时器上色（高亮节拍与渲染节拍解耦——增量渲染下
//     稳定段天然不变，尾段完成块签名变化才上色）；
//   · 尾段未完成代码块（#146 closesFence 半截围栏）由消费面 TextBlockView 降格为纯
//     data-code-block-pending（去签名），本定时器对其零处理——完成前不高亮，闭合一次性上色；
//   · 缓存上限 512 条全清重建（会话级上界：签名含全文，防长会话无界增长）。
// 降级链（#148）：renderMarkdown 本体 marked 抛错 → 转义 <pre> 纯文本（一档之外的既有兜底
// 保留；三级降级的二/三档在 streamText 基座）。

import DOMPurify from "dompurify";
import hljs from "highlight.js/lib/common";
import { marked } from "marked";

marked.setOptions({ gfm: true, breaks: true });

/** 高亮缓存上限（全清重建；签名含代码全文，512 = 会话级量级上界）。 */
const CODE_HIGHLIGHT_CACHE_MAX = 512;

/** 签名 → 已高亮 <pre> HTML 缓存（Issue #147 签名去重——未变不高亮）。 */
const highlightCache = new Map<string, string>();

/** 高亮独立节拍（Issue #147 正文 200ms；渲染零 hljs，上色仅经本定时器批处理）。 */
export const CODE_HIGHLIGHT_FLUSH_MS = 200;

let highlightFlushHandle: number | null = null;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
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

marked.use({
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
    link(token: { href: string; title?: string | null; text: string }): string {
      const href = token.href ?? "";
      const title = token.title ? ` title="${escapeHtml(token.title)}"` : "";
      return `<a href="${escapeHtml(href)}"${title} rel="noopener noreferrer">${token.text}</a>`;
    },
  },
});

/** 渲染并消毒 Markdown → 安全 HTML。 */
export function renderMarkdown(text: string): string {
  let html: string;
  try {
    html = marked.parse(text, { async: false }) as string;
  } catch {
    html = `<pre>${escapeHtml(text)}</pre>`;
  }
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ["style", "form", "input", "button", "iframe", "object", "embed"],
    FORBID_ATTR: ["style", "srcset"],
  });
}

export function escapeText(text: string): string {
  return escapeHtml(text);
}

/** 高亮缓存规模（#147 观测面：去重生效判据数据源）。 */
export function codeHighlightCacheSize(): number {
  return highlightCache.size;
}

/** 测试隔离钩子（仅 test 使用：清签名缓存与悬挂上色定时器——确定性门禁前提）。 */
export function clearCodeHighlightStateForTests(): void {
  highlightCache.clear();
  if (highlightFlushHandle !== null) {
    window.clearTimeout(highlightFlushHandle);
    highlightFlushHandle = null;
  }
}
