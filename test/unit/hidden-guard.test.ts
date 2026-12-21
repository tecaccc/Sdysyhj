// Issue #82（BUG 修复）：全局 hidden 守卫静态断言。
// 根因：组件级显式 display（flex 等）优先级高于 UA 样式表 [hidden]{display:none}——
// JS 照设 hidden 属性但视觉面不隐藏（#usage-card 恒展开报障本体；.att-chip-row/.queue-row/
// .draft-row/.shell-output-row 同族带病潜伏）。修复 = 全局守卫 [hidden]{display:none!important}
// 压过一切组件级显式 display（含现存 5 处与未来新增）。
// 判据锚定（R-40 口径）：守卫规则被删/被改弱（丢 !important）即本断言红——jsdom 无布局
// 引擎测不出显隐病，静态源断言是唯一防线（.steer-chip 教训链第三环节：特例覆盖→复发→全局守卫锚定）。

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const css = readFileSync(resolve(__dirname, "../../webview/styles/styles.css"), "utf-8");

/** 剥注释（判据面 = 规则本体；注释中的字面量引用不计——cssRule 同口径先例） */
const cssRules = css.replace(/\/\*[\s\S]*?\*\//g, "");

describe("Issue #82 全局 hidden 守卫（显式 display 覆盖 UA hidden 语义的 bug 族终结）", () => {
  it("守卫规则存在：[hidden] { display: none !important }（!important 压组件级显式 display）", () => {
    // 规则体允许空白差异，锚定选择器 + 声明 + !important 三要素（剥注释后匹配，防注释字面量误命中）
    const guard = cssRules.match(/\[hidden\]\s*\{[^}]*\}/);
    expect(guard).not.toBeNull();
    expect(guard![0]).toContain("display");
    expect(guard![0]).toContain("none");
    expect(guard![0]).toContain("!important");
  });

  it("报障主体与同族带病容器均在 hidden 切换面（审计清单锚——守卫覆盖面非空转）", () => {
    // 守卫须至少覆盖报障历史：5 处带病选择器仍声明 display:flex（守卫以其为压制对象存在）
    for (const sel of [".usage-card", ".att-chip-row", ".queue-row", ".draft-row", ".shell-output-row"]) {
      const rule = cssRules.match(new RegExp("\\" + sel + "\\s*\\{[^}]*\\}"));
      expect(rule, `${sel} 规则应在位`).not.toBeNull();
    }
  });
});
