// 批 M3b 渲染内容面单测（Issue #151/#152/#153——webview/render/markdown.ts 管线）。
// 断言面（Issue 正文为权威——无 token 公共 GET 复核全文在案）：
//   #151 数学渲染：四形态标准用例（$…$ / $$…$$ / \(…\) / \[…\] → KaTeX mathml）；
//     货币对（关闭定界符后随数字拒绝）/\$ 转义/表格内 $ 三路不误判；流中未完成表达式纯文本；
//     XSS 探针（数学内嵌 script/img 向量 → 消毒后零危险节点；KaTeX 输出面 mathml 白名单过）。
//   #152 渲染器定制包：表格 CJK 列宽（全角 2ch/封顶 16ch → col --sd-col-min 单变量）；
//     元素源回存（blockquote/li/table data-md-source）；块级 dir="auto"；纯文本快速路径
//     （命中计数 + 与完整管线逐字节等价 + bail 矩阵）；消毒链回归（任意 style 摘除 + col
//     单变量唯一放行）。
//   #153 链接与图片：http/https 白名单（target=_blank + rel）；非白名单 → data-file-path
//     可点 span；图片一律「图片已省略」占位（markdown 语法零 <img>）；javascript: 向量
//     原文内嵌 <a> 消毒口径不回退（DOMPurify 原生拦截面）。
// P-10 变异自证（/tmp 副本演练，留痕任务单 TASK-077 §3）：判据剥注释口径——变异锚均为
//   可执行源行/正则（结果见任务单逐轮表）。

// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from "vitest";
import {
  clearCodeHighlightStateForTests,
  isPlainProse,
  plainProseFastPathCount,
  renderMarkdown,
} from "../../webview/render/markdown";

/** 渲染宿主（消毒后 DOM 断言面）。 */
function renderHost(text: string): HTMLElement {
  const host = document.createElement("div");
  host.innerHTML = renderMarkdown(text);
  return host;
}

/** 测试侧独立锚定（P-18：列宽封顶字面量，不 import 被测 TABLE_COL_WIDTH_CAP_CH）。 */
const TEST_EXPECTED_COL_CAP = 16;

beforeEach(() => {
  clearCodeHighlightStateForTests();
});

describe("Issue #151：四形态数学渲染（KaTeX mathml 输出面）", () => {
  it("① 四形态标准用例：inline $…$ / \\(…\\) 与 display $$…$$ / \\[…\\] 渲染为 math", () => {
    for (const [src, probe] of [
      ["$c = \\sqrt{a^2 + b^2}$", "c"],
      ["\\(x^2 + y^2\\)", "x"],
    ] as const) {
      const host = renderHost(src);
      const math = host.querySelector(".katex math");
      expect(math, `${src} → .katex math`).not.toBeNull();
      expect(math?.getAttribute("display")).toBe(null); // inline 形态无 display="block"
      expect(host.textContent).toContain(probe); // 保义（TeX 源经 annotation 逐字在位）
    }
    for (const src of ["$$E = mc^2$$", "\\[\\frac{a}{b}\\]"]) {
      const host = renderHost(src);
      expect(host.querySelector(".katex math")?.getAttribute("display")).toBe("block");
    }
  });

  it("① display 数学跨行内容渲染（多行公式不因换行失效）", () => {
    expect(renderMarkdown("$$a = 1\nb = 2$$").includes("katex")).toBe(true);
  });

  it("② 货币对不误判：「$5–$10」关闭定界符后随数字 → 拒绝（纯文本呈现）", () => {
    const host = renderHost("价格在 $5–$10 之间");
    expect(host.querySelectorAll(".katex").length).toBe(0);
    expect(host.textContent).toContain("$5–$10");
  });

  it("② 转义审计：\\$ 转义不误判（escaped dollar 字面呈现，零数学）", () => {
    const host = renderHost("\\$5 与 \\$6 的花销");
    expect(host.querySelectorAll(".katex").length).toBe(0);
    expect(host.textContent).toContain("$5 与 $6");
  });

  it("② 表格内 $ 不误判：货币单元零数学；成对数学单元正常渲染（语义边界）", () => {
    expect(renderHost("| a | b |\n|---|---|\n| $5 | $6 |").querySelectorAll(".katex").length).toBe(0);
    expect(renderHost("| a | b |\n|---|---|\n| $x^2$ | $y_1$ |").querySelectorAll(".katex").length).toBe(2); // 恰两格数学
  });

  it("③ 流中安全占位：未完成数学表达式（无关闭定界符）纯文本呈现", () => {
    const host = renderHost("公式 $x^2 + ");
    expect(host.querySelectorAll(".katex").length).toBe(0);
    expect(host.textContent).toContain("$x^2 +");
    // 关闭后成 token（完成态随块 commit 渲染——#146 完成块语义零新增分支）
    const done = renderHost("公式 $x^2 + 1$");
    expect(done.querySelectorAll(".katex").length).toBe(1);
  });

  it("③ 代码面零数学：code span 与围栏内的 $ 保持字面（position 驱动词法天然保护）", () => {
    expect(renderMarkdown("use `$x^2$` here").includes("katex")).toBe(false);
    expect(renderMarkdown("```\n$a$ + $b$\n```").includes("katex")).toBe(false);
  });

  it("④ NFR-03 XSS 探针（KaTeX 面新增向量）：数学内嵌 script/img 向量 → 消毒后零危险节点", () => {
    for (const payload of [
      "$<script>alert(1)</script>$",
      "$<img src=x onerror=alert(2)>$",
      "$$<svg onload=alert(3)></svg>$$",
    ]) {
      const host = renderHost(payload);
      expect(host.querySelectorAll("script, svg, img").length, `${payload} → 零危险元素`).toBe(0);
      // KaTeX 输出面仍为 math 白名单形态（mathml 白名单消毒通过）
      expect(host.querySelectorAll(".katex").length).toBe(1);
      for (const el of host.querySelectorAll("*")) {
        for (const attr of el.attributes) {
          expect(attr.name.toLowerCase().startsWith("on"), `${el.tagName}[${attr.name}] 事件属性残留`).toBe(false);
        }
      }
    }
  });

  it("④ 消毒白名单精确性：KaTeX 输出面 mathml 元素在位、非白名单面剔除", () => {
    const host = renderHost("$\\sqrt{\\frac{a}{b}}$");
    expect(host.querySelectorAll("math, semantics, mrow, mfrac, msqrt, mi, mn, mo").length).toBeGreaterThan(4);
    // katex-error 路径（throwOnError:false）：错误文案保义降级为无色 span（style 摘除口径）
    const errHost = renderHost("$\\notacommand{x}");
    expect(errHost.textContent).toContain("$\\notacommand{x}");
  });
});

describe("Issue #152：表格 CJK 列宽 + 元素源回存 + dir=auto + 纯文本快速路径", () => {
  it("① 表格 CJK 列宽：全角计 2ch/半角计 1ch/封顶 16ch → col --sd-col-min 单变量", () => {
    const host = renderHost("| 中文名列 | a |\n|---|---|\n| 值 | b |");
    const cols = [...host.querySelectorAll("col")];
    expect(cols.length).toBe(2);
    expect(cols[0]?.getAttribute("style")).toBe("--sd-col-min: 8ch"); // 「中文名列」4 全角 = 8
    expect(cols[1]?.getAttribute("style")).toBe("--sd-col-min: 1ch");
    // 封顶：超长内容列宽封顶 16ch（测试侧字面锚，P-18）
    const cappedCol = renderHost("| 列 |\n|---|\n| aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa |").querySelector("col");
    expect(Number((cappedCol?.getAttribute("style") ?? "").match(/--sd-col-min: (\d+)ch/)?.[1])).toBe(TEST_EXPECTED_COL_CAP);
  });

  it("① 消毒链回归：任意 style 摘除 + <col> --sd-col-min 单变量唯一放行（精确最小口径）", () => {
    const host = renderHost('<span style="width:expression(alert(1));color:red">styled</span>\n\n| t |\n|---|\n| v |');
    const styled = host.querySelector("span");
    expect(styled?.getAttribute("style")).toBeNull(); // NFR-03 V14 口径不回退
    expect(host.querySelector("col")?.getAttribute("style")).toBe("--sd-col-min: 1ch"); // 唯一放行面
    // 非单变量模式（col 上携带其他声明）同摘除
    const evasive = renderHost('<table><colgroup><col style="--sd-col-min: 2ch; width:100%"></colgroup><tr><td>x</td></tr></table>');
    expect(evasive.querySelector("col")?.getAttribute("style")).toBeNull();
  });

  it("② 元素源回存：blockquote / li / table 原始 markdown 入 data-md-source", () => {
    const host = renderHost("> 引用一行\n\n- 列表项甲\n- 列表项乙\n\n| h |\n|---|\n| v |");
    expect(host.querySelector("blockquote")?.getAttribute("data-md-source")).toBe("> 引用一行");
    const lis = [...host.querySelectorAll("li")];
    // marked ListItem.raw = 项原始源行（含 bullet 标记——复制可取回原始 markdown 的完整口径）
    expect(lis.map((li) => li.getAttribute("data-md-source"))).toEqual(["- 列表项甲", "- 列表项乙"]);
    expect(host.querySelector("table")?.getAttribute("data-md-source")).toContain("|---|");
  });

  it("② 源回存零注入：含引号/尖括号/换行的原始源转义入属性（零属性逃逸）", () => {
    const host = renderHost('> 引用 "quoted" <b> & bold');
    const attr = host.querySelector("blockquote")?.getAttribute("data-md-source") ?? "";
    expect(attr).toContain('"quoted"');
    expect(attr).toContain("<b>");
    const probe = document.createElement("div");
    probe.innerHTML = `<blockquote data-md-source="${attr}"></blockquote>`;
    expect(probe.querySelectorAll("*").length).toBe(1); // 属性内容零逃逸为元素
  });

  it("③ 块级 dir=\"auto\"：p/heading/blockquote/list/table 注入（RTL 自适应对齐）", () => {
    const host = renderHost(
      "# 标题\n\n段落。\n\n> 引用\n\n- 项\n\n| h |\n|---|\n| v |"
    );
    expect(host.querySelector("p")?.getAttribute("dir")).toBe("auto");
    expect(host.querySelector("h1")?.getAttribute("dir")).toBe("auto");
    expect(host.querySelector("blockquote")?.getAttribute("dir")).toBe("auto");
    expect(host.querySelector("ul")?.getAttribute("dir")).toBe("auto");
    expect(host.querySelector("table")?.getAttribute("dir")).toBe("auto");
  });

  it("④ 纯文本快速路径：命中计数 + 与完整管线逐字节等价（marked 输出对照锚）", () => {
    const samples = [
      "hello world",
      "line one\nline two",
      "para one\n\npara two",
      "中文段落，标点测试。",
      "  leading spaces line\nsecond line  ",
      "a  \nb",
      "para one\n\npara two\n\npara three",
    ];
    for (const src of samples) {
      expect(isPlainProse(src), `判定面：${JSON.stringify(src)}`).toBe(true);
      const before = plainProseFastPathCount();
      const html = renderMarkdown(src);
      expect(plainProseFastPathCount()).toBe(before + 1); // 快速路径命中
      // 等价锚：完整管线（强制 bail 前缀空格行首形态走 marked）对同文本产出同形态
      expect(html).toBe(markedReferenceOutput(src));
    }
  });

  it("④ 快速路径 bail 矩阵：任一 markdown 特征 → 完整管线（保守宁宽勿窄）", () => {
    for (const src of [
      "*em*", "_under_", "# head", "`code`", "[link](x)", "![img](x)", "| a | b |",
      "> quote", "- item", "+ item", "* item", "1. first",
      "---", "***", "===", "$x$", "\\(x\\)", "\\[x\\]", "\\$5", "a<b", "see https://x.com",
      "see www.x.com", "a\r\nb", "a\n b", "~~del~~",
    ]) {
      expect(isPlainProse(src), `bail 面：${JSON.stringify(src)}`).toBe(false);
    }
    // bail 走完整管线：计数零增长（观测面）
    const before = plainProseFastPathCount();
    renderMarkdown("*em*");
    expect(plainProseFastPathCount()).toBe(before);
  });
});

/** 完整管线对照输出（marked 直调——等价性锚的独立基准，非被测快速路径自证）。 */
import { marked } from "marked";
marked.setOptions({ gfm: true, breaks: true });
function markedReferenceOutput(text: string): string {
  const html = marked.parse(text, { async: false }) as string;
  // 完整管线的段落 renderer 同注入 dir="auto"——对照口径与被测管线渲染器面一致
  return html.replace(/<p>/g, '<p dir="auto">');
}

describe("Issue #153：链接白名单 + 工作区路径可点 + 图片省略占位", () => {
  it("① http/https 白名单：<a target=_blank rel=noopener noreferrer>", () => {
    for (const url of ["https://example.com/a", "http://example.com/b"]) {
      const host = renderHost(`[外链](${url})`);
      const anchor = host.querySelector("a");
      expect(anchor?.getAttribute("href")).toBe(url);
      expect(anchor?.getAttribute("target")).toBe("_blank");
      expect(anchor?.getAttribute("rel")).toBe("noopener noreferrer");
    }
  });

  it("② 非白名单 → 工作区路径可点 span（data-file-path 承载 href 原文）", () => {
    for (const href of ["src/a.ts", "./docs/readme.md", "ftp://x/y", "mailto:a@b.c"]) {
      const host = renderHost(`[点我](${href})`);
      expect(host.querySelectorAll("a").length, `${href} 零 <a>`).toBe(0);
      const span = host.querySelector(".md-file-link");
      expect(span?.getAttribute("data-file-path")).toBe(href);
      expect(span?.textContent).toBe("点我");
    }
  });

  it("③ 图片省略占位：markdown 语法图片零 <img> 输出（零外链拉取/零破图）", () => {
    const host = renderHost("前文 ![alt text](https://i.example/x.png) 后文");
    expect(host.querySelectorAll("img").length).toBe(0);
    const placeholder = host.querySelector(".md-img-omitted");
    expect(placeholder?.textContent).toBe("图片已省略");
    expect(placeholder?.getAttribute("title")).toContain("alt text");
  });

  it("④ XSS 回归：javascript: 原文内嵌 <a> 向量仍被拦（消毒口径不回退）", () => {
    const host = renderHost('<a href="javascript:alert(1)">js</a>');
    const anchors = [...host.querySelectorAll("a")];
    expect(anchors.length).toBe(1); // 元素惰性保留（V04 口径）
    expect((anchors[0]?.getAttribute("href") ?? "").trim().toLowerCase().startsWith("javascript:")).toBe(false);
    expect(host.textContent).toContain("js");
  });

  it("④ 路径 span 点击通道：data-file-path 属性面就绪（main.ts document 级委托消费）", () => {
    // 委托面在 webview/main.ts（结构断言归 render-content-batchM3b 集成侧）；此处锚定
    // 属性面稳定：消毒后 data-file-path 保义保留（零剥除）。
    const host = renderHost("[路径](webview/render/markdown.ts)");
    expect(host.querySelector(".md-file-link")?.getAttribute("data-file-path")).toBe("webview/render/markdown.ts");
  });
});
