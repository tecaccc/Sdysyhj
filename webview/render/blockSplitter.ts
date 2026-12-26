// Markdown 块切分器（Issue #145，批 M3a）：流式累计文本的 commit boundary 纯函数模块。
//
// 使命：流式渲染期间判定「到哪个偏移为止的块已经完整闭合」——boundary 之前的全部块可一次性
// 定稿（稳定前缀，#146 消费面渲染一次永不重触），之后为未闭合尾段（每 tick 重渲染）。
//
// 判定语义（CommonMark/GFM 口径的保守正确性——宁可少 commit 不可错 commit）：
//   · 空行分块——段落/表格/闭合围栏等「非跨空行续接」族在尾随空行出现即完整（后续任何内容
//     只能开新块：setext 下划线须与文本行紧邻、表格分隔行须与表头紧邻，空行均已阻断重解释）；
//   · 列表/引用为「跨空行可续接」族（"- x" ␣␣ "- y" 为同一 loose list；"> q" ␣␣ "> r" 为同一
//     引用块）——尾段属该族时回退到「连续 list/quote 段链」起点，防把一个列表切成两半（切成
//     两个 <ul> 的视觉断裂 = 增量渲染结构性错误）；
//   · 未闭合代码围栏覆盖一切——boundary 回退到围栏开启行起点（围栏可中断段落，其上段落已
//     完整可 commit）；围栏开启行位于 list/quote 段内（嵌围栏）时保守回退段链起点（围栏作为
//     列表项内容解析与独立块解析结构不同，commit 拆分会产生 li 内/外结构分歧）；
//   · 同输入恒同输出——computeCommitBoundary 为纯函数（零 DOM/零全局态），流式 append 增量
//     喂入与整段一次喂入恒同输出（splitter 形态仅缓存累计串）。
//
// 升级位（Issue #145 正文「可替换 wasm 实现」形态）：消费面只依赖本模块导出的纯函数签名
// （string → CommitBoundaryResult），实现可整体替换为 native/wasm 版而不动消费面（#146 渲染器
// 仅消费 boundary/tailLength/closesFence 三字段）。

/** commit boundary 判定结果（纯数据契约，消费面 = #146 增量渲染器）。 */
export interface CommitBoundaryResult {
  /** 累计文本偏移：buffer[0..boundary) 内全部块已完整闭合，可一次性定稿不再重触。 */
  boundary: number;
  /** 未闭合尾段长度（= buffer.length - boundary；每 tick 重渲染的易变段）。 */
  tailLength: number;
  /** 尾段含未闭合代码围栏（消费面补 ```` ``` ```` 闭合再解析，防半截围栏形态闪烁）。 */
  closesFence: boolean;
}

/** 流式喂入接口（Issue #145 正文权威口径：append → takeCommitBoundaryAndTail）。 */
export interface MarkdownStreamSplitter {
  /** 流式喂入增量（等价于累计文本整段一次喂入——同输入恒同输出）。 */
  append(delta: string): void;
  /** 输出当前累计文本的 commit boundary 与尾段信息（纯计算，无副作用）。 */
  takeCommitBoundaryAndTail(): CommitBoundaryResult;
}

/** 空行（含纯空白行；\r\n 容忍）。 */
const BLANK_RE = /^\s*$/;
/** 代码围栏开启行（缩进 ≤3；``` info string 不得含反引号）。 */
const FENCE_OPEN_RE = /^ {0,3}(`{3,}|~{3,})(.*)$/;
/** 代码围栏闭合行（缩进 ≤3、同字符、长度 ≥ 开启、仅尾随空白）。 */
const FENCE_CLOSE_RE = /^ {0,3}(`{3,}|~{3,})\s*$/;
/** 列表项行（bullet − + * 或有序 1~9 位数字 + . 或 )，后随空白或行尾）。 */
const LIST_RE = /^ {0,3}(?:[-+*](?:\s|$)|\d{1,9}[.)](?:\s|$))/;
/** 引用块行（> 前缀）。 */
const QUOTE_RE = /^ {0,3}>/;

interface FenceInfo {
  marker: string;
  length: number;
}

/** 围栏开启行识别（失败 → null，该行按普通内容处理）。 */
function matchFenceOpen(line: string): FenceInfo | null {
  const m = FENCE_OPEN_RE.exec(line);
  if (m === null) return null;
  // CommonMark：``` 围栏 info string 不得含反引号（~~~ 无此限制）
  if (m[1].startsWith("`") && m[2].includes("`")) return null;
  return { marker: m[1][0], length: m[1].length };
}

/** 围栏闭合行识别（同字符族 + 长度 ≥ 开启 + 无 info string）。 */
function matchFenceClose(line: string, open: FenceInfo): boolean {
  const m = FENCE_CLOSE_RE.exec(line.replace(/\r$/, ""));
  return m !== null && m[1].startsWith(open.marker) && m[1].length >= open.length;
}

/** 空行分隔的段（segment：极大连续非空行序列；family 由首行分类）。 */
interface SegmentRec {
  /** 段首行起点偏移。 */
  start: number;
  /** 段末非空行末尾偏移（不含其 \n）。 */
  end: number;
  /** 首行分类：list / quote 为跨空行可续接族，other 为非续接族。 */
  family: "list" | "quote" | "other";
}

/** 单遍行扫描产物（围栏状态 + 段收集；computeCommitBoundary 与 openFenceMarkerOf 共源）。 */
interface LineScanResult {
  segments: SegmentRec[];
  openFence: (FenceInfo & { lineStart: number }) | null;
  lastLineBlank: boolean;
}

/** 单遍行扫描：围栏状态机（开/闭）+ 段收集（空行断段；围栏内空行为内容不断段）。 */
function scanLines(text: string): LineScanResult {
  const segments: SegmentRec[] = [];
  let openFence: (FenceInfo & { lineStart: number }) | null = null;
  let cur: SegmentRec | null = null;
  let lastLineBlank = false;
  let lineStart = 0;
  for (;;) {
    // 文本以 \n 结尾：无幻影尾行（"p1\n" 末尾空串非空行——setext 渐现窗口不得误判完整）
    if (lineStart >= text.length) break;
    const nl = text.indexOf("\n", lineStart);
    const lineEnd = nl === -1 ? text.length : nl;
    const line = text.slice(lineStart, lineEnd);
    lastLineBlank = BLANK_RE.test(line);
    if (openFence !== null) {
      // 围栏内：唯一可变事件 = 闭合行（空行与内容行均为围栏内容，段继续延伸）
      if (matchFenceClose(line, openFence)) openFence = null;
      if (cur !== null) cur.end = lineEnd;
    } else if (lastLineBlank) {
      cur = null; // 空行断段（段间分隔；纯空白尾行不入段）
    } else {
      const fence = matchFenceOpen(line);
      if (fence !== null) {
        // 围栏开启行本身非空行：延续或新开段（family 以段首行为准——嵌围栏段由首行族别决定保守面）
        if (cur !== null) {
          cur.end = lineEnd;
        } else {
          cur = { start: lineStart, end: lineEnd, family: "other" };
          segments.push(cur);
        }
        openFence = { ...fence, lineStart };
      } else if (cur === null) {
        cur = {
          start: lineStart,
          end: lineEnd,
          family: QUOTE_RE.test(line) ? "quote" : LIST_RE.test(line) ? "list" : "other",
        };
        segments.push(cur);
      } else {
        cur.end = lineEnd;
      }
    }
    if (nl === -1) break;
    lineStart = nl + 1;
  }
  return { segments, openFence, lastLineBlank };
}

/** 跨空行可续接族判定（list/quote 段链回溯用）。 */
function isRejoinableFamily(seg: SegmentRec): boolean {
  return seg.family === "list" || seg.family === "quote";
}

/** 尾段段链起点：末段向前回溯连续 list/quote 段（loose list/引用块跨空行续接面整体留尾）。 */
function runStartOf(segments: SegmentRec[], lastIndex: number): number {
  let i = lastIndex;
  while (i > 0 && isRejoinableFamily(segments[i]) && isRejoinableFamily(segments[i - 1])) i--;
  return segments[i].start;
}

/**
 * 纯函数：整段累计文本 → commit boundary（同输入恒同输出；单遍线性扫描，长文本毫秒级）。
 * 判定规则见文件头注释；空文本/全空白文本 → 全部可定稿（boundary = length）。
 */
export function computeCommitBoundary(text: string): CommitBoundaryResult {
  if (text.length === 0) return { boundary: 0, tailLength: 0, closesFence: false };
  const { segments, openFence, lastLineBlank } = scanLines(text);

  // ① EOF 落在未闭合围栏内：boundary = 围栏开启行起点（围栏可中断段落，其上内容已完整）；
  //    开启行所在段为 list/quote 族（缩进嵌围栏）→ 保守回退段链起点（围栏作列表项内容解析）。
  if (openFence !== null) {
    const hostIndex = segments.length - 1;
    const host = hostIndex >= 0 && segments[hostIndex].start <= openFence.lineStart ? segments[hostIndex] : null;
    const boundary =
      host !== null && isRejoinableFamily(host) ? runStartOf(segments, hostIndex) : openFence.lineStart;
    return { boundary, tailLength: text.length - boundary, closesFence: true };
  }

  const lastIndex = segments.length - 1;
  if (lastIndex < 0) {
    // 无非空段（全空白）：无未决内容，整体可定稿
    return { boundary: text.length, tailLength: 0, closesFence: false };
  }
  // ② 尾随空行在位：非续接族尾段即完整（后续内容只能开新块）——boundary 越过尾段至空行区起点；
  //    list/quote 族尾段仍可跨空行续接（loose list/引用续块）→ 回退段链起点。
  if (lastLineBlank) {
    if (isRejoinableFamily(segments[lastIndex])) {
      const boundary = runStartOf(segments, lastIndex);
      return { boundary, tailLength: text.length - boundary, closesFence: false };
    }
    const boundary = segments[lastIndex].end + 1;
    return { boundary, tailLength: text.length - boundary, closesFence: false };
  }
  // ③ 无尾随空行：末段（含其段链）为未决尾段——boundary = 段链起点。
  const boundary = runStartOf(segments, lastIndex);
  return { boundary, tailLength: text.length - boundary, closesFence: false };
}

/** 流式切分器（append 增量喂入；纯函数等价形态——消费面零 DOM 依赖）。 */
export function createMarkdownStreamSplitter(): MarkdownStreamSplitter {
  let buffer = "";
  return {
    append(delta: string): void {
      buffer += delta;
    },
    takeCommitBoundaryAndTail(): CommitBoundaryResult {
      return computeCommitBoundary(buffer);
    },
  };
}

/** 尾段未闭合围栏的定界符（"`" 或 "~"；无未闭合围栏 → null）——#146 消费面补闭合再解析用。 */
export function openFenceMarkerOf(text: string): string | null {
  return scanLines(text).openFence?.marker ?? null;
}
