// 批 P10（Issue #209 + #210）单测：正文字排系统 + 工具卡卡身呼吸。
//   权威 = 两张 Issue 正文（12 项 delta 表 + 三处垂直内距）；容器口径/行高定夺等研发裁量面
//   留痕 = docs/tasks/TASK-102-batchP10-typography.md §0。
//   断言模式 = visual-typography / visual-spacing 既有 CSS 源码断言（css 源文本为唯一被测输入，
//   不 import 实现导出常量——P-18 判据解耦；判据值测试侧字面量独立锚定）。
//   P-10 变异自证红点（/tmp 备份 → 变异 → npm run build 重生成 → 定向跑 → sha256 核证还原，
//   留痕任务单 §1）三向：
//     变异 ①「正文档回退 13px」= --sd-font-body-xl 系数 1.08 → 1.0 → 方案 1 系数锚红；
//     变异 ②「行高/字距回退」= --sd-line-height-body 1.55 → 1.7 / --sd-letter-spacing-md
//       0.003em → 0.01em → 方案 2/3 字面锚红；
//     变异 ③「卡头内距回退 5px」= .toolcard-head 9px → 5px → #210 行盒 ≥33px 断言红。
//   红先留痕：本簿先于实现落库跑红（14px/1.55/9px 判据全缺位——任务单 §0 断点）。

import * as fs from "fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const cssRaw = fs.readFileSync(path.join(root, "webview", "styles", "styles.css"), "utf8");

/** 去注释（判据面 = 规则本体；注释性提及不计——inline-code-overflow execRules 同口径）。 */
const stripComments = (text: string): string => text.replace(/\/\*[\s\S]*?\*\//g, "");
const css = stripComments(cssRaw);

/** :root token 定义块（首个块级域；--sd-* 全量定义区，visual-typography 同口径）。 */
const rootBlock = (css.match(/:root\s*\{[\s\S]*?\n\}/) ?? [""])[0];

/** token 定义区 = :root 块 + 两套 hljs 调色板块（token 唯一合法定义区，三代面同口径）。 */
const tokenZones: string[] = [rootBlock];
for (const cls of ["vscode-dark", "vscode-high-contrast"]) {
  tokenZones.push((css.match(new RegExp(`body\\.${cls}\\s*\\{[\\s\\S]*?\\n\\}`)) ?? [""])[0]);
}

/** 组件规则域 = token 定义区之外的规则文本（token 引用区；裸值禁区）。 */
const componentRules = tokenZones.reduce((acc, zone) => acc.replace(zone, ""), css);

/** 行首独立规则提取（选择器以行首出现 + 紧随声明体——区别于同名复合/组块选择器首次出现面）。 */
function ruleAtLineStart(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`\\n${escaped}\\s*\\{[^}]*\\}`));
  return m ? m[0] : "";
}

/** 首次出现规则提取（选择器首次出现即目标规则——含组块选择器清单，visual-typography 同口径）。 */
function cssRule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`${escaped}\\s*(,\\s*\\n[^{]*)?\\{[^}]*\\}`));
  return m ? m[0] : "";
}

/** 批 P10 新 token 清单（Issue #209 方案 1/3/9/10 字面名）。 */
const P10_TOKENS = [
  "--sd-font-body-xl",
  "--sd-letter-spacing-md",
  "--sd-radius-code",
  "--sd-code-border",
  "--sd-link-underline",
] as const;

describe("Issue #209 方案 1/2/3：正文档（14px 档 / 1.55 行高 / .003em 字距）", () => {
  it("P10 新 token 逐名定义于 :root + 恰一处定义（重复定义 = 后值静默覆盖风险）", () => {
    for (const token of P10_TOKENS) {
      expect(rootBlock, `${token} 未定义`).toMatch(new RegExp(`${token}\\s*:`));
      const defs = css.match(new RegExp(`\\n\\s*${token}:`, "g")) ?? [];
      expect(defs.length, `${token} 定义 ${defs.length} 处`).toBe(1);
    }
  });

  it("token 档值字面锚：body-xl = 基号 ×1.08 圆整（#106 系数口径延续）/ md 字距 0.003em / radius-code 10px", () => {
    expect(rootBlock).toMatch(/--sd-font-body-xl:\s*round\(calc\(var\(--sd-font-size\) \* 1\.08\), 1px\)/);
    expect(rootBlock).toMatch(/--sd-letter-spacing-md:\s*0\.003em/);
    expect(rootBlock).toMatch(/--sd-radius-code:\s*10px/);
    expect(rootBlock).toMatch(/--sd-code-border:\s*color-mix\(in srgb, var\(--sd-border\) 78%, transparent\)/);
    expect(rootBlock).toMatch(/--sd-link-underline:\s*color-mix\(in srgb, currentColor 50%, transparent\)/);
  });

  it("行高定夺（token 值调整）：--sd-line-height-body 1.7 → 1.55（正文档收紧；.message-body 经 var 引用消费）", () => {
    expect(rootBlock).toMatch(/--sd-line-height-body:\s*1\.55/);
    const body = ruleAtLineStart(".message-body");
    expect(body, ".message-body 独立规则缺失").not.toBe("");
    expect(body).toMatch(/line-height:\s*var\(--sd-line-height-body\)/);
    expect(rootBlock).not.toMatch(/--sd-line-height-body:\s*1\.7/); // 旧值退役（回退即红）
  });

  it(".md 正文域三联消费：fontSize body-xl 档 + letterSpacing md 档（行高经 .message-body 继承 1.55）", () => {
    const md = ruleAtLineStart(".md");
    expect(md, ".md 正文域独立规则缺失").not.toBe("");
    expect(md).toMatch(/font-size:\s*var\(--sd-font-body-xl\)/);
    expect(md).toMatch(/letter-spacing:\s*var\(--sd-letter-spacing-md\)/);
  });

  it("零死 token：五新 token 均有组件消费（定义不消费 = 悬空面）", () => {
    for (const token of P10_TOKENS) {
      const refs = componentRules.match(new RegExp(`var\\(${token}\\)`, "g")) ?? [];
      expect(refs.length, `${token} 组件消费 ${refs.length} 处`).toBeGreaterThan(0);
    }
  });

  it("UI 13 基号保持：--sd-font-size 宿主基档引用 + body 基号消费不动（阅读档独立，UI 不等比联动）", () => {
    expect(rootBlock).toMatch(/--sd-font-size:\s*var\(--vscode-font-size\)/);
    expect(cssRule("body")).toMatch(/font-size:\s*var\(--sd-font-size\)/);
  });
});

describe("Issue #209 方案 4/5：字基（antialiased 第四件 + #87 基座零触碰）", () => {
  it("body -webkit-font-smoothing: antialiased 在位 + 恰一处（全站口径——#87 字基载体）", () => {
    expect(cssRule("body")).toMatch(/-webkit-font-smoothing:\s*antialiased/);
    const defs = css.match(/-webkit-font-smoothing:/g) ?? [];
    expect(defs.length).toBe(1);
  });

  it("#87 基座保持：font-size-adjust 0.5 + font-synthesis none 双锚（本批只调参数面）", () => {
    expect(cssRule("body")).toMatch(/font-size-adjust:\s*0\.5/);
    expect(cssRule("body")).toMatch(/font-synthesis:\s*none/);
  });
});

describe("Issue #209 方案 6：em 间距系统（正文档相对间距）", () => {
  it("p .7em / ul·ol .8em + 2em 缩进 / li .45em / 嵌套 .3em", () => {
    expect(ruleAtLineStart(".md p")).toMatch(/margin:\s*\.7em 0/);
    const lists = css.match(/\n\.md ul,\s*\.md ol\s*\{[^}]*\}/);
    expect(lists, ".md ul/.md ol 组规则缺失").not.toBeNull();
    const listRule = (lists ?? [""])[0];
    expect(listRule).toMatch(/margin:\s*\.8em 0/);
    expect(listRule).toMatch(/padding-inline-start:\s*2em/);
    expect(ruleAtLineStart(".md li")).toMatch(/margin:\s*\.45em 0/);
    const nested = css.match(/\.md li > ul,\s*\.md li > ol\s*\{[^}]*\}/);
    expect(nested, "嵌套列表规则缺失").not.toBeNull();
    expect((nested ?? [""])[0]).toMatch(/margin:\s*\.3em 0/);
  });

  it("首尾清零保持：.md > :first/:last-child（既有 #69 面零回退）", () => {
    expect(css).toMatch(/\.md > \*:first-child\s*\{\s*margin-top:\s*0/);
    expect(css).toMatch(/\.md > \*:last-child\s*\{\s*margin-bottom:\s*0/);
  });
});

describe("Issue #209 方案 7：标题阶梯（h1-h6）", () => {
  it("全 600（semibold token）+ 行高 1.3 + 1.5em 0 .7em 上下距", () => {
    const group = css.match(/\.md h1,\s*(?:\.md h[2-6],\s*)*\.md h6\s*\{[^}]*\}/);
    expect(group, "标题组规则缺失").not.toBeNull();
    const rule = (group ?? [""])[0];
    expect(rule).toMatch(/margin:\s*1\.5em 0 \.7em/);
    expect(rule).toMatch(/font-weight:\s*var\(--sd-font-semibold\)/);
    expect(rule).toMatch(/line-height:\s*1\.3/);
  });

  it("字号阶梯逐级：h1 1.4em / h2 1.25em / h3 1.1em / h4 1em / h5 1em·muted / h6 1em·400·斜体·muted", () => {
    expect(ruleAtLineStart(".md h1")).toMatch(/font-size:\s*1\.4em/);
    expect(ruleAtLineStart(".md h2")).toMatch(/font-size:\s*1\.25em/);
    expect(ruleAtLineStart(".md h3")).toMatch(/font-size:\s*1\.1em/);
    expect(ruleAtLineStart(".md h4")).toMatch(/font-size:\s*1em/);
    const h5 = ruleAtLineStart(".md h5");
    expect(h5).toMatch(/font-size:\s*1em/);
    expect(h5).toMatch(/color:\s*var\(--sd-fg-muted\)/);
    // h6 双命中（组规则末位选择器与独立规则同名）——取含 font-size 的独立规则
    const h6 = [...css.matchAll(/\n\.md h6\s*\{[^}]*\}/g)].map((m) => m[0]).find((r) => r.includes("font-size")) ?? "";
    expect(h6, ".md h6 独立规则缺失").not.toBe("");
    expect(h6).toMatch(/font-size:\s*1em/);
    expect(h6).toMatch(/font-weight:\s*normal/); // 400 = normal 关键词（裸数字 font-weight 禁区）
    expect(h6).toMatch(/font-style:\s*italic/);
    expect(h6).toMatch(/color:\s*var\(--sd-fg-muted\)/);
  });
});

describe("Issue #209 方案 8/9：行内 code 裸态 + pre 块面", () => {
  it("行内 code 裸态：零底色（无 background 声明）+ .1em 0 内距 + mono .9em + #192 断行防护保持", () => {
    const rule = ruleAtLineStart(".md code");
    expect(rule, ".md code 独立规则缺失").not.toBe("");
    expect(rule).not.toMatch(/background:/); // 裸态 = 零底色（回退 code-bg 即红）
    expect(rule).not.toMatch(/border-radius:/); // 裸态无描边圆角面
    expect(rule).toMatch(/padding:\s*\.1em 0/);
    expect(rule).toMatch(/font-family:\s*var\(--sd-font-mono\)/);
    expect(rule).toMatch(/font-size:\s*\.9em/);
    expect(rule).toMatch(/overflow-wrap:\s*anywhere/); // #192 断行防护（既有域零回退）
    expect(rule).toMatch(/max-width:\s*100%/);
  });

  it("pre 块面：radius-code 10px + 1px code-border（78%）+ 12 14 内距 + code-bg 保持 + mono 基号保持", () => {
    const rule = ruleAtLineStart(".md pre.code-block");
    expect(rule, ".md pre.code-block 独立规则缺失（组块拆分后独立形态）").not.toBe("");
    expect(rule).toMatch(/border-radius:\s*var\(--sd-radius-code\)/);
    expect(rule).toMatch(/border:\s*1px solid var\(--sd-code-border\)/);
    expect(rule).toMatch(/padding:\s*var\(--sd-space-md\) 14px/); // 12px 收编 md 档（横向 14 密度字面域）
    expect(rule).toMatch(/margin:\s*\.8em 0/);
    expect(rule).toMatch(/background:\s*var\(--sd-code-bg\)/);
    expect(rule).toMatch(/font-family:\s*var\(--sd-font-mono\)/);
    expect(rule).toMatch(/font-size:\s*var\(--sd-font-mono-size\)/); // #106 mono 基号独立可控面不脱钩
    expect(rule).toMatch(/white-space:\s*pre-wrap/); // #147 防护保持
    expect(rule).toMatch(/word-break:\s*break-word/);
  });

  it("内 code：零底零距 + 行高 1.5 + .9em 行内档隔离（pre 内容 = 块面字号本体）", () => {
    const rule = cssRule(".md pre.code-block code");
    expect(rule).not.toBe("");
    expect(rule).toMatch(/background:\s*transparent/);
    expect(rule).toMatch(/padding:\s*0/);
    expect(rule).toMatch(/line-height:\s*1\.5/);
    expect(rule).toMatch(/font-size:\s*1em/); // 行内 .9em 相对压缩隔离（渗透即 pre 内容缩小）
  });
});

describe("Issue #209 方案 10/11：链接 / 引用 / 表格", () => {
  it("链接：色 --sd-link 接线保持 + 1px 厚 / 2px offset / 50% 透明下划线 + hover 加深（currentColor 全实）", () => {
    expect(cssRule(".md a")).toMatch(/color:\s*var\(--sd-link\)/);
    const link = ruleAtLineStart(".md a[href]");
    expect(link, ".md a[href] 下划线规则缺失").not.toBe("");
    expect(link).toMatch(/text-decoration:\s*underline/);
    expect(link).toMatch(/text-decoration-thickness:\s*1px/);
    expect(link).toMatch(/text-underline-offset:\s*2px/);
    expect(link).toMatch(/text-decoration-color:\s*var\(--sd-link-underline\)/);
    const hover = css.match(/\.md a\[href\]:hover\s*\{[^}]*\}/);
    expect(hover, "链接 hover 加深规则缺失").not.toBeNull();
    expect((hover ?? [""])[0]).toMatch(/text-decoration-color:\s*currentColor/);
  });

  it("引用：3px 左线（border-strong）+ opacity .85 + .8em 0 / .2em .8em 间距", () => {
    const rule = ruleAtLineStart(".md blockquote");
    expect(rule).not.toBe("");
    expect(rule).toMatch(/border-left:\s*3px solid var\(--sd-border-strong\)/);
    expect(rule).toMatch(/opacity:\s*\.85/);
    expect(rule).toMatch(/margin:\s*\.8em 0/);
    expect(rule).toMatch(/padding:\s*\.2em \.8em/);
  });

  it("表格：compact .92em + 仅行底线（tbody td border-bottom；末行清零）+ th/td 零全框", () => {
    const table = ruleAtLineStart(".md table");
    expect(table).not.toBe("");
    expect(table).toMatch(/font-size:\s*\.92em/);
    expect(table).toMatch(/border-collapse:\s*separate/);
    expect(table).toMatch(/border-spacing:\s*0/);
    expect(table).toMatch(/margin:\s*1\.2em 0/);
    const cells = cssRule(".md th");
    expect(cells, ".md th/.md td 单元规则缺失").not.toBe("");
    expect(cells).toMatch(/border:\s*0/); // 全框退役（#152 全框现状 → 行底线）
    expect(cells).toMatch(/padding:\s*\.5em \.6em/);
    expect(cells).toMatch(/text-align:\s*left/);
    const rowLine = css.match(/\.md tbody td\s*\{[^}]*\}/);
    expect(rowLine, "行底线规则缺失").not.toBeNull();
    expect((rowLine ?? [""])[0]).toMatch(/border-bottom:\s*1px solid var\(--sd-border\)/);
    const lastRow = css.match(/\.md tbody tr:last-child > td\s*\{[^}]*\}/);
    expect(lastRow, "末行底线清零缺失").not.toBeNull();
    expect((lastRow ?? [""])[0]).toMatch(/border-bottom:\s*0/);
  });

  it("#152 对齐核保持：表格 colgroup 列宽规则在位（CJK 列宽单变量——零回退）", () => {
    expect(css).toMatch(/\.md table col\s*\{[^}]*min-width:\s*var\(--sd-col-min\)/);
  });
});

describe("Issue #209 方案 12：mono 归一决策点（默认保持 #87① 拦截）", () => {
  it("mono 载体 font-size-adjust: none 继承拦截保持（.md code / pre 块面）+ 零 .51 归一引入", () => {
    expect(ruleAtLineStart(".md code")).toMatch(/font-size-adjust:\s*none/);
    expect(ruleAtLineStart(".md pre.code-block")).toMatch(/font-size-adjust:\s*none/);
    expect(css).not.toMatch(/font-size-adjust:\s*\.51/); // Pendant mono 归一不采纳（决策点 12）
  });
});

describe("Issue #210：工具卡卡身呼吸（三处垂直内距 + 组卡头同构）", () => {
  it("卡头垂直内距 9px（横向 10px 不动）——.toolcard-head + .toolcard-group-head 同构同值", () => {
    expect(cssRule(".toolcard-head")).toMatch(/padding:\s*9px 10px/);
    expect(cssRule(".toolcard-group-head")).toMatch(/padding:\s*9px 10px/);
  });

  it("卡体垂直内距 12px（md 档收编；横向 10px 不动）", () => {
    expect(cssRule(".toolcard-body")).toMatch(/padding:\s*var\(--sd-space-md\) 10px/);
  });

  it("参数/输出域垂直内距 8px（sm 档收编；横向 sm 档不动）", () => {
    // 基底（thinking 共享，6px）与覆盖（#210 呼吸，8px）同名选择器两规则——后者为级联胜者
    const rules = [...css.matchAll(/\n\.toolcard-args,\s*\.toolcard-output\s*\{[^}]*\}/g)].map((m) => m[0]);
    expect(rules.length, "args/output 基底 + 内距覆盖两规则").toBe(2);
    expect(rules[1]).toMatch(/padding:\s*var\(--sd-space-sm\) var\(--sd-space-sm\)/); // 后位覆盖 = 级联胜者（8px 垂直，横向 sm 不动）
  });

  it("卡头行盒 ≥33px（垂直内距 9×2 + font-md 12px × 正文行高 1.55 = 36.6px；内距回退 5px 即红）", () => {
    const head = cssRule(".toolcard-head");
    const padTop = Number((head.match(/padding:\s*(\d+)px (\d+)px/) ?? ["", ""])[1]);
    const leading = Number((rootBlock.match(/--sd-line-height-body:\s*([\d.]+)/) ?? ["", ""])[1]);
    // font-md = round(基号 13px × 0.92) = 12px（VS Code 默认基号口径——系数锚于 token 区）
    const fontMdPx = Math.round(13 * 0.92);
    expect(padTop).toBe(9);
    expect(padTop * 2 + fontMdPx * leading).toBeGreaterThanOrEqual(33);
  });

  it("形态否决防回潮锚：Pendant 卡形态零引入（无 file-exploration-group / details 单卡形态规则）+ 本仓 toolcard 核心形态在位", () => {
    expect(componentRules).not.toContain("file-exploration-group");
    expect(componentRules).not.toMatch(/summary\s*tool-call|tool-call-summary/);
    for (const sel of [".toolcard-head", ".toolcard-body", ".toolcard-args", ".toolcard-output", ".toolcard-copy"]) {
      expect(cssRule(sel), `${sel} 本仓 toolcard 形态锚缺失`).not.toBe("");
    }
  });
});
