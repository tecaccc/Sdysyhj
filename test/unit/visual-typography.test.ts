// Issue #69 ②排版体系单测（TASK-042 视觉精修四连第 2 项）：五档字阶 token + 全量采用 +
// 字重 500/600 两档语义 + 字距微调 .01em + 正文行高 1.7。人类指令「全部解决」视觉四连第 2 项，
// Issue #69 正文为权威规格（五档字阶/字重两档/字距/行高 1.7）。
//   ① 五档字阶 token 定义存在 + 字面值锚定（10/11/12/13/14——R-40 判据解耦）：五 token 逐名
//     定义于 :root、恰一处定义（重复定义 = 后值静默覆盖风险）；档值以 Issue #69 规格字面值锚定
//     （xs 10 / sm 11 / md 12 / lg 13 / xl 14），字重两档（semibold 600 / medium 500）、
//     字距 0.01em、行高 1.7 同口径字面锚——不 import 实现导出常量，css 源文本为唯一被测输入
//     （#D-10 同口径静态源断言，先例 = design-tokens.test.ts / visual-color-weight.test.ts）。
//   ② 全量采用：组件规则域 font-size 硬编码清零（71 处全量分派：xs 12 / sm 35 / md 21 /
//     lg 1 / xl 2）；宿主基档 var(--sd-font-size) 四处保留（body/#input/.shell-gutter/
//     .shell-overlay——基础映射层零改动口径，非本批收敛面）。
//   ③ 字重语义 + 正文行高字面锚：600 恒等锚定（semibold token 值 = 600 字面，7 强调面走 token，
//     组件规则域 font-weight 裸数字清零）；500 = 正文强调档（.settings-row-label 落点）；
//     .message-body 行高 1.7 + 字距 .01em 双联；hljs bold（.hljs-section/.hljs-strong）与
//     .att-chip-x、.stream-pulse-dots 字距 2px 为非本批收敛面（hljs 官方主题结构 + 装饰动效）。
//   ④ 收口哨兵：组件规则域 font-size 裸 px 清零（回退散写即红）；四 token（--sd-font-* 五档 +
//     semibold/medium/letter-spacing/line-height）恰一处定义；token 未被引用 = 死 token 禁。
// P-10 变异自证红点锚定（/tmp 演练 + git checkout 回退，零仓库污染，结果留痕
//   docs/tasks/TASK-042-visual2-typography.md §4）：
//   变异 1「去 token 回退散写」= styles.css 回退 #69 全部改动（71 处硬编码字号全量复活）→
//     ①②③④全红（token 缺失 / 硬编码清零哨兵破裂 / 字重裸数字复活 / 行高字面锚断裂）；
//   变异 2「档值漂移」= :root --sd-font-sm 11px → 12px（单值篡改）→ ① 红（字面量锚定捕获，
//     R-40 判据解耦实证：档值漂移零依赖实现常量恒真面）。

import * as fs from "fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const css = fs.readFileSync(path.join(root, "webview", "styles", "styles.css"), "utf8");

/** :root token 定义块（首个块级域；--sd-* 全量定义区，design-tokens.test.ts 同口径）。 */
const rootBlock = (css.match(/:root\s*\{[\s\S]*?\n\}/) ?? [""])[0];

/** token 定义区 = :root 块 + 两套 hljs 调色板块（裸字面值的唯一合法出现区）。 */
const tokenZones: string[] = [rootBlock];
for (const cls of ["vscode-dark", "vscode-high-contrast"]) {
  const block = (css.match(new RegExp(`body\\.${cls}\\s*\\{[\\s\\S]*?\\n\\}`)) ?? [""])[0];
  tokenZones.push(block);
}

/** 去注释（可执行引用口径：注释性提及不计——design-tokens.test.ts 同口径）。 */
const stripComments = (text: string): string => text.replace(/\/\*[\s\S]*?\*\//g, "");

/** 组件规则域 = token 定义区之外、去注释后的规则文本（字阶 token 引用区；裸 px 字号禁区）。 */
const componentRules = stripComments(tokenZones.reduce((acc, zone) => acc.replace(zone, ""), css));

/** Issue #69 五档字阶 + 排版语义 token 清单（权威 = Issue #69 交付物 ① 字面名）。 */
const TYPO_TOKENS = [
  "--sd-font-xs",
  "--sd-font-sm",
  "--sd-font-md",
  "--sd-font-lg",
  "--sd-font-xl",
  "--sd-font-semibold",
  "--sd-font-medium",
  "--sd-letter-spacing",
  "--sd-line-height-body",
] as const;

/** 提取单条 CSS 规则块（选择器声明域；本文件断言面的选择器首次出现即目标规则）。 */
function cssRule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`${escaped}\\s*(?:,\\s*\\n[^{]*)?\\{[^}]*\\}`));
  return m ? m[0] : "";
}

describe("Issue #69 ① 排版 token 定义存在 + 档值字面量锚定（R-40 判据解耦）", () => {
  it("九 token 逐名定义于 :root（清单字面锚定）", () => {
    for (const token of TYPO_TOKENS) {
      expect(rootBlock, `${token} 未定义`).toMatch(new RegExp(`${token}\\s*:`));
    }
  });

  it("每 token 恰一处定义（重复定义 = 后值静默覆盖风险）", () => {
    for (const token of TYPO_TOKENS) {
      const defs = css.match(new RegExp(`\\n\\s*${token}:`, "g")) ?? [];
      expect(defs.length, `${token} 定义 ${defs.length} 处`).toBe(1);
    }
  });

  it("五档字阶字面值锚定：xs 10 / sm 11 / md 12 / lg 13 / xl 14", () => {
    expect(rootBlock).toMatch(/--sd-font-xs:\s*10px/);
    expect(rootBlock).toMatch(/--sd-font-sm:\s*11px/);
    expect(rootBlock).toMatch(/--sd-font-md:\s*12px/);
    expect(rootBlock).toMatch(/--sd-font-lg:\s*13px/);
    expect(rootBlock).toMatch(/--sd-font-xl:\s*14px/);
  });

  it("字重两档 + 字距 + 行高字面锚：semibold 600 / medium 500 / .01em / 1.7", () => {
    expect(rootBlock).toMatch(/--sd-font-semibold:\s*600/);
    expect(rootBlock).toMatch(/--sd-font-medium:\s*500/);
    expect(rootBlock).toMatch(/--sd-letter-spacing:\s*0\.01em/);
    expect(rootBlock).toMatch(/--sd-line-height-body:\s*1\.7/);
  });

  it("每 token 均有组件消费（零死 token；定义不消费 = 悬空面）", () => {
    for (const token of TYPO_TOKENS) {
      const refs = componentRules.match(new RegExp(`var\\(${token}\\)`, "g")) ?? [];
      expect(refs.length, `${token} 组件消费 ${refs.length} 处`).toBeGreaterThan(0);
    }
  });
});

describe("Issue #69 ② 五档全量采用（71 处硬编码收敛）", () => {
  it("组件规则域 font-size 裸 px 清零（回退散写即红；宿主基档零硬编码）", () => {
    expect(componentRules).not.toMatch(/font-size:\s*\d+px/);
  });

  it("五档消费算术自洽：xs 15 / sm 37 / md 22 / lg 1 / xl 1 = 75（#73 头部钮 SVG 化：字符钮 font-size 面退役，xl 消费 2→1；#78 模型行元信息 chip 新增 xs 一处；TASK-056 #89：组头计数徽标 xs +1 + 总耗时/展开段 sm +2；TASK-057 #85：插话自绘行 .send-mode-item md +1 + .send-mode-item-desc xs +1）", () => {
    const count = (token: string): number =>
      (componentRules.match(new RegExp(`font-size:\\s*var\\(${token}\\)`, "g")) ?? []).length;
    expect(count("--sd-font-xs")).toBe(15);
    expect(count("--sd-font-sm")).toBe(37);
    expect(count("--sd-font-md")).toBe(22);
    expect(count("--sd-font-lg")).toBe(1);
    // Issue #73：.header-actions button 由字符钮改图标钮（去文字性），font-size 消费面退役
    // 一处——xl 现余唯一消费 .error-dismiss（保留不变）。#69 的 71 处收敛为历史口径。
    expect(count("--sd-font-xl")).toBe(1);
    // Issue #78（TASK-051 富信息批）：.model-item-chip 新增 xs 消费 1 处（12→13）；
    // 思考次文本/信息卡字号继承父档（.model-selector sm / #input-bottom sm）零新增。
    // TASK-056（#89，批次 C）：组头信息密度新增三处档值消费——.toolcard-group-count 计数
    // 徽标 xs（13→14）+ .toolcard-group-elapsed 总耗时 / .toolcard-group-toggle 展开段
    // sm（35→37，与 .toolcard-elapsed / .toolcard-status 同档对齐）。
    // TASK-057（#85，批次 D）：插话模式自绘弹层行两档新增——.send-mode-item 主行文本
    // md（21→22）+ .send-mode-item-desc 语义说明小字 xs（14→15；.sidebar-item-meta 同口径）。
  });

  it("宿主基档 --sd-font-size 保留四处（body/#input/.shell-gutter/.shell-overlay；基础层不动）", () => {
    const base = componentRules.match(/font-size:\s*var\(--sd-font-size\)/g) ?? [];
    expect(base.length).toBe(4);
    expect(cssRule("body")).toMatch(/font-size:\s*var\(--sd-font-size\)/);
    expect(cssRule("#input")).toMatch(/font-size:\s*var\(--sd-font-size\)/);
    expect(cssRule(".shell-gutter")).toMatch(/font-size:\s*var\(--sd-font-size\)/);
    expect(cssRule(".shell-overlay")).toMatch(/font-size:\s*var\(--sd-font-size\)/);
  });
});

describe("Issue #69 ③ 字重两档语义 + 正文行高字面锚", () => {
  it("semibold 600 恒等锚 + 八强调面走 token（组件规则域 font-weight 裸数字清零；#79 信息卡标题 +1）", () => {
    expect(rootBlock).toMatch(/--sd-font-semibold:\s*600/);
    expect(componentRules).not.toMatch(/font-weight:\s*\d+/);
    const semibold = componentRules.match(/font-weight:\s*var\(--sd-font-semibold\)/g) ?? [];
    expect(semibold.length).toBe(8);
    // Issue #79（TASK-051）：.usage-card-title 新增 semibold 消费 1 处（7→8）。
  });

  it("medium 500 落点 = .settings-row-label（正文强调档唯一定点）", () => {
    expect(cssRule(".settings-row-label")).toMatch(/font-weight:\s*var\(--sd-font-medium\)/);
    const medium = componentRules.match(/font-weight:\s*var\(--sd-font-medium\)/g) ?? [];
    expect(medium.length).toBe(1);
  });

  it("正文行高 1.7 + 字距 .01em 双联于 .message-body（正文可读性载体）", () => {
    // 独立规则域锚定（行首锚，区别于 .message-user .message-body 复合选择器首次出现面）。
    const body = (css.match(/\n\.message-body\s*\{[^}]*\}/) ?? [""])[0];
    expect(body, ".message-body 独立规则缺失").not.toBe("");
    expect(body).toMatch(/line-height:\s*var\(--sd-line-height-body\)/);
    expect(body).toMatch(/letter-spacing:\s*var\(--sd-letter-spacing\)/);
  });

  it("非收敛面白名单：hljs bold 三处 + .att-chip-x bold + 流点字距 2px（原值在位）", () => {
    expect(cssRule(".hljs-section")).toMatch(/font-weight:\s*bold/);
    expect(cssRule(".hljs-strong")).toMatch(/font-weight:\s*bold/);
    expect(cssRule(".att-chip .att-chip-x")).toMatch(/font-weight:\s*bold/);
    expect(cssRule(".stream-pulse-dots")).toMatch(/letter-spacing:\s*2px/);
  });
});
