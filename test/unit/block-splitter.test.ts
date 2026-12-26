// Markdown 块切分器单测（Issue #145，批 M3a）：commit boundary 纯函数表驱动门禁。
// 三断言面：
//   ① 边界判定表驱动（数十例——含流式中途形态：半截围栏/表格渐成/setext 渐现/列表跨空行
//     续接/引用续块/缩进嵌围栏保守回退等；期望 boundary = 逐例手算偏移字面量）；
//   ② 纯度双面：源面零 DOM 依赖（剥注释后源码零 document/window/DOM 全局——jsdom 看不出
//     的结构性断言）+ 行为面确定性（append 增量喂入与整段一次喂入恒同输出）；
//   ③ 性能面：256KB 语料单次切分毫秒级（P-23 注记：时长阈值非门禁语义，负载敏感窗闪红按
//     P-23① 口径处置——阈值取 500ms = 量级回归绊网，非帧预算口径）。
// P-10 变异自证（/tmp 副本演练，零仓库污染，留痕任务单 TASK-076 §3）：
//   变异 ①「段族分类反转」（list/quote 判定恒 other）→ 列表续接用例红；变异 ②「空行完成
//   判定撤除」（尾随空行不再推 boundary）→ 尾随空行族用例红；还原全绿。

import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
import { describe, expect, it } from "vitest";
import {
  computeCommitBoundary,
  createMarkdownStreamSplitter,
  openFenceMarkerOf,
} from "../../webview/render/blockSplitter";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

describe("Issue #145：computeCommitBoundary 表驱动边界判定", () => {
  interface Case {
    name: string;
    text: string;
    boundary: number;
    closesFence: boolean;
  }
  const cases: Case[] = [
    // —— 空文本/全空白 ——
    { name: "空文本整体可定稿", text: "", boundary: 0, closesFence: false },
    { name: "全空白文本整体可定稿", text: "\n\n\n", boundary: 3, closesFence: false },
    { name: "纯空白行含缩进空格", text: "  \n\t\n", boundary: 5, closesFence: false },
    // —— 段落（无尾随空行 = 未决；有尾随空行 = 完整） ——
    { name: "单段无空行未决（可能继续长）", text: "hello", boundary: 0, closesFence: false },
    { name: "单段带尾随换行仍未决（可成 setext）", text: "p1\n", boundary: 0, closesFence: false },
    { name: "段后空行即完整", text: "p1\n\n", boundary: 3, closesFence: false },
    { name: "两段流式：前段定稿后段未决", text: "p1\n\np2", boundary: 4, closesFence: false },
    { name: "三段流式：前两段定稿", text: "p1\n\np2\n\np3", boundary: 8, closesFence: false },
    { name: "多空行分隔同语义", text: "p1\n\n\n\np2", boundary: 6, closesFence: false },
    { name: "纯空白行（含空白字符）为分隔", text: "p1\n   \np2", boundary: 7, closesFence: false },
    // —— setext 标题（下划线须与文本行紧邻——同段保守；空行阻断后为 hr 可定稿） ——
    { name: "文本+紧邻下划线未决（渐现 setext）", text: "p1\n---", boundary: 0, closesFence: false },
    { name: "文本+紧邻 === 未决（渐现 setext H1）", text: "p1\n===", boundary: 0, closesFence: false },
    { name: "空行后的 --- 为 hr：其上段落定稿", text: "p1\n\n---", boundary: 4, closesFence: false },
    { name: "hr 段（尾随换行无空行）仍保守未决", text: "p1\n\n---\n", boundary: 4, closesFence: false },
    { name: "setext 成段后整体未决（无尾随空行）", text: "p1\n\nH\n---", boundary: 4, closesFence: false },
    // —— ATX 标题 ——
    { name: "标题无尾随空行未决", text: "# H", boundary: 0, closesFence: false },
    { name: "标题+尾随换行仍保守未决（无空行）", text: "# H\n", boundary: 0, closesFence: false },
    // —— 代码围栏（开/闭/缩进嵌围栏） ——
    { name: "未闭合围栏：boundary 回退开启行", text: "```js\ncode", boundary: 0, closesFence: true },
    { name: "段后未闭合围栏：其上段落先序完整", text: "p1\n\n```js\ncode", boundary: 4, closesFence: true },
    { name: "段内围栏开启（围栏中断段落）：段落可定稿", text: "p1\n```js\ncode", boundary: 3, closesFence: true },
    { name: "已闭合围栏无尾随空行保守未决", text: "```js\ncode\n```", boundary: 0, closesFence: false },
    { name: "已闭合围栏+尾随换行仍保守未决（无空行）", text: "```js\ncode\n```\n", boundary: 0, closesFence: false },
    { name: "~~~ 围栏未闭合", text: "~~~\ncode", boundary: 0, closesFence: true },
    { name: "``` 不能闭合 ~~~ 围栏", text: "~~~\ncode\n```", boundary: 0, closesFence: true },
    { name: "同字符更长闭合串可闭合", text: "````\ncode\n``````", boundary: 0, closesFence: false },
    { name: "info 含反引号非围栏（段处理）", text: "``` js `x`\ncode", boundary: 0, closesFence: false },
    { name: "缩进 4 空格围栏不识别（缩进代码块）", text: "    ```js\n    code", boundary: 0, closesFence: false },
    { name: "列表内缩进嵌围栏：保守回退段链起点", text: "- x\n  ```js\n  code", boundary: 0, closesFence: true },
    // —— 列表（跨空行续接族） ——
    { name: "跨空行同族列表续接（loose list 未决）", text: "- x\n\n- y", boundary: 0, closesFence: false },
    { name: "有序列表跨空行续接", text: "1. a\n\n2. b", boundary: 0, closesFence: false },
    { name: "列表+空行+非列表文本：列表定稿", text: "- x\n\ntext", boundary: 5, closesFence: false },
    { name: "列表链后接段落：链整体定稿", text: "- x\n\n- y\n\npara", boundary: 10, closesFence: false },
    { name: "列表族尾段带尾随空行仍续接未决（其上段落定稿）", text: "para\n\n- x\n\n", boundary: 6, closesFence: false },
    { name: "非族尾段带尾随空行定稿", text: "para\n\nplain\n\n", boundary: 12, closesFence: false },
    { name: "列表项连续行未决", text: "- x\n  continuation", boundary: 0, closesFence: false },
    // —— 引用块（跨空行续接族） ——
    { name: "引用跨空行续接未决", text: "> q\n\n> r", boundary: 0, closesFence: false },
    { name: "引用+空行+普通文本：引用定稿", text: "> q\n\nplain", boundary: 5, closesFence: false },
    { name: "引用+空行+列表：保守链未决", text: "> q\n\n- x", boundary: 0, closesFence: false },
    // —— 表格（渐成：表头+分隔行同段未决） ——
    { name: "表头渐成（未决）", text: "h1 | h2", boundary: 0, closesFence: false },
    { name: "表格渐成中（分隔行到达仍未决）", text: "h1 | h2\n|---|---|\n| a |", boundary: 0, closesFence: false },
    { name: "表格+空行后新内容：表格定稿", text: "h | h\n|---|\n\nnext", boundary: 13, closesFence: false },
    { name: "分隔行紧邻段首文本（同段未决）", text: "h | h\n|---|", boundary: 0, closesFence: false },
    // —— 分隔线 ——
    { name: "独立 hr 带尾随换行仍保守未决", text: "---\n", boundary: 0, closesFence: false },
    { name: "hr 三态字符 ***（尾随换行保守未决）", text: "***\n", boundary: 0, closesFence: false },
    // —— 混合流式收尾 ——
    { name: "流式中途：已完成段定稿+尾段未决", text: "para1\n\npara2 partial", boundary: 7, closesFence: false },
    { name: "围栏闭合后紧跟新段（无空行）整段未决", text: "```js\nx\n```\ntext", boundary: 0, closesFence: false },
    { name: "\r\n 容忍：段后空行完整", text: "p1\r\n\r\n", boundary: 4, closesFence: false },
  ];

  it.each(cases)("$name", ({ text, boundary, closesFence }) => {
    const result = computeCommitBoundary(text);
    expect(result.boundary, JSON.stringify(text)).toBe(boundary);
    expect(result.closesFence, JSON.stringify(text)).toBe(closesFence);
    expect(result.tailLength, JSON.stringify(text)).toBe(text.length - boundary);
  });
});

describe("Issue #145：纯度与确定性", () => {
  it("append 增量喂入与整段一次喂入恒同输出（数十种切分粒度）", () => {
    const corpus = [
      "p1\n\n```js\nconst x = 1;\n```\n\n- a\n- b\n\n> q\n\n| h | g |\n|---|---|\n\n结尾段",
      "```ts\n半截围栏无闭合\n```js 嵌套样\n尾行",
      "- 一\n\n- 二\n\n文本打断\n\n1. o\n\n2. p\n",
    ].join("\n\n");
    const whole = computeCommitBoundary(corpus);
    // 逐字符 / 逐 3 字符 / 逐 7 字符三粒度切分喂入——同输入恒同输出
    for (const size of [1, 3, 7]) {
      const splitter = createMarkdownStreamSplitter();
      for (let i = 0; i < corpus.length; i += size) {
        splitter.append(corpus.slice(i, i + size));
      }
      expect(splitter.takeCommitBoundaryAndTail()).toEqual(whole);
    }
  });

  it("纯字符串模块：源面零 DOM 依赖（剥注释后零 document/window/DOM 全局引用）", () => {
    const source = fs
      .readFileSync(path.join(root, "webview/render/blockSplitter.ts"), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");
    expect(source).not.toMatch(/\b(document|window|HTMLElement|MutationObserver|DOMPurify)\b/);
  });

  it("性能面：256KB 语料单次切分毫秒级（P-23 注记：阈值 500ms = 量级回归绊网，非帧预算口径，负载敏感）", () => {
    const blocks = ["段落文字 ".repeat(220), "```js\ncode();\n```", "- 列表项 ".repeat(20), "> 引用 ".repeat(20), "| a | b |\n| c | d |", "tail ".repeat(40)];
    const bigText = Array.from({ length: 1400 }, (_, i) => `${blocks[i % blocks.length]}\n\n`).join("");
    expect(bigText.length).toBeGreaterThan(256 * 1024);
    const started = performance.now();
    const result = computeCommitBoundary(bigText);
    const elapsed = performance.now() - started;
    expect(result.boundary).toBeGreaterThan(0);
    expect(result.closesFence).toBe(false);
    expect(elapsed, `单次切分 ${elapsed}ms 超量级绊网`).toBeLessThan(500);
  });

  it("openFenceMarkerOf：未闭合围栏定界符探测（``` / ~~~ / 无）", () => {
    expect(openFenceMarkerOf("```js\ncode")).toBe("`");
    expect(openFenceMarkerOf("~~~\ncode")).toBe("~");
    expect(openFenceMarkerOf("```\ncode\n```")).toBeNull();
    expect(openFenceMarkerOf("plain text")).toBeNull();
  });
});
