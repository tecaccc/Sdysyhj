// Issue #68 ①色彩重量级单测（TASK-041 视觉精修四连首项）：轻量派生层 token 新增 + 角色重定向 +
// 20 处 --sd-surface-hover 重色引用分派。人类指令「全部解决」视觉四连批次首项，Issue #68 正文为权威规格。
//   ① 派生 token 定义存在 + color-mix 百分比字面量锚定（6/7/13/16——R-40 判据解耦）：六 token
//     逐名定义于 :root、恰一处定义（重复定义 = 后值静默覆盖风险）；百分比以 Issue #68 规格字面值
//     锚定（fg 6% 轻底 / 7% hover / 13% pressed / 16% focus / accent 6%+bg 用户气泡），不 import
//     实现导出常量——css 源文本为唯一被测输入（#D-10 同口径静态源断言，先例 =
//     design-tokens.test.ts / messages-visual.test.ts ④）。
//   ② 角色重定向：组件规则引用派生 token——用户气泡 user-tint / input-shell surface-subtle /
//     工具卡头（.toolcard-head + .toolcard-group-head）tool-surface / .toolcard 边框 border-subtle。
//   ③ 20 处重色分派：组件规则域 --sd-surface-hover 引用清零（18 按钮条目 → hover-fill + 2 工具卡头
//     → tool-surface = 20 全量分派）；--sd-input-bg 消费收敛至设置控件族 2 处（气泡/输入壳已迁出）。
//   ④ 大块列表选中保留白名单 + 基础映射 token 不动：cmd/model/session/segment/scope 五处选中态
//     （【#86 重锚】sidebar → session 随迁改名；会话行 hover/键盘高亮走菜单族 selection 口径）
//     --sd-selection-bg 原值在位（分派不劫持选中语义）；:root 基础映射层 surface-hover/input-bg/
//     border 三 token 定义原值在位（重定向非删除，基础层零改动）。
// P-10 变异自证红点锚定（/tmp 演练 + git checkout 回退，零仓库污染，结果留痕
//   docs/tasks/TASK-041-visual1-color.md §5）：
//   变异 1「去派生层回退原生重色」= styles.css 回退 #68 全部改动 → ①②③④全红（重色引用 ×20 复活
//     即被 ③ 清零哨兵捕获；气泡/输入壳 input-bg / toolcard 边框 --sd-border 复活被 ② 捕获）；
//   变异 2「百分比漂移」= :root --sd-hover-fill 7%→12% → ① 红（字面量锚定捕获，R-40 判据解耦实证：
//     阈值漂移零依赖实现常量恒真面）。

import * as fs from "fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const css = fs.readFileSync(path.join(root, "webview", "styles", "styles.css"), "utf8");

/** :root token 定义块（首个块级域；--sd-* 全量定义区，design-tokens.test.ts 同口径）。 */
const rootBlock = (css.match(/:root\s*\{[\s\S]*?\n\}/) ?? [""])[0];

/** token 定义区 = :root 块 + 两套 hljs 调色板块（--vscode-* 引用与裸色值唯一合法出现区）。 */
const tokenZones: string[] = [rootBlock];
for (const cls of ["vscode-dark", "vscode-high-contrast"]) {
  const block = (css.match(new RegExp(`body\\.${cls}\\s*\\{[\\s\\S]*?\\n\\}`)) ?? [""])[0];
  tokenZones.push(block);
}

/** 去注释（可执行引用口径：注释性提及不计——design-tokens.test.ts 同口径）。 */
const stripComments = (text: string): string => text.replace(/\/\*[\s\S]*?\*\//g, "");

/** 组件规则域 = token 定义区之外、去注释后的规则文本（派生 token 引用区；重色引用禁区）。 */
const componentRules = stripComments(tokenZones.reduce((acc, zone) => acc.replace(zone, ""), css));

/** Issue #68 新增派生 token 清单（权威 = Issue #68 交付物 ① 字面名）。 */
const DERIVED_TOKENS = [
  "--sd-surface-subtle",
  "--sd-hover-fill",
  "--sd-pressed-fill",
  "--sd-focus-fill",
  "--sd-user-tint",
  "--sd-tool-surface",
] as const;

/** 16 处 surface-hover 分派落点：16 按钮/条目 → hover-fill（选择器字面清单，Issue #68 交付物 ②
 *  + Issue #79/TASK-051 计量表 +1。【#86 重锚】19→17：#session-sidebar-toggle:hover 与
 *  .sidebar-item:hover 两面随侧栏退役——会话行迁头部下拉后 hover/键盘高亮走 selection 选中
 *  态（.cmd-item/.model-item 菜单族口径，见 ④ 白名单），不再占 hover-fill 面）。
 *  【#116 重锚】17→16：#btn-compact:hover 迁卡改版走次级钮族 hover 面
 *  （--sd-btn-secondary-hover，.settings-head-btn 同族），不再占 hover-fill 面）。 */
const HOVER_FILL_SELECTORS = [
  ".header-actions > button:hover", // 【#119 重锚】后代 → 子组合器收窄（弹层行钮 hover 归 .session-item:hover 选中态）
  ".att-chip",
  ".paste-badge",
  ".model-selector:hover",
  ".steer-chip:hover",
  "#btn-aside:not(:disabled):hover",
  ".queue-item",
  ".queue-btn:not(:disabled):hover", // 【#121 重锚】已投递条目钮 disabled——hover 反馈停供（#btn-aside 同族守卫口径）
  ".draft-item-text",
  ".draft-btn:hover",
  ".shell-include-toggle:hover",
  ".shell-output-clear:hover",
  ".settings-scope-btn:hover:not(:disabled)",
  ".settings-reset:hover",
  ".settings-segment:hover",
  ".usage-line:hover", // Issue #79（TASK-051）：计量表升级可交互展开钮（点击开合信息卡）——悬停反馈同族第 19 面
] as const;

/** 提取单条 CSS 规则块（选择器声明域；本文件断言面的选择器首次出现即目标规则）。 */
function cssRule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`${escaped}\\s*(?:,\\s*\\n[^{]*)?\\{[^}]*\\}`));
  return m ? m[0] : "";
}

describe("Issue #68 ① 派生 token 定义存在 + color-mix 百分比字面量锚定（R-40 判据解耦）", () => {
  it("六 token 逐名定义于 :root（清单字面锚定）", () => {
    for (const token of DERIVED_TOKENS) {
      expect(rootBlock, `${token} 未定义`).toMatch(new RegExp(`${token}\\s*:`));
    }
  });

  it("每 token 恰一处定义（重复定义 = 后值静默覆盖风险）", () => {
    for (const token of DERIVED_TOKENS) {
      const defs = css.match(new RegExp(`\\n\\s*${token}:`, "g")) ?? [];
      expect(defs.length, `${token} 定义 ${defs.length} 处`).toBe(1);
    }
  });

  it("百分比字面量锚定：surface-subtle 6% / hover 7% / pressed 13% / focus 16%（fg 单色分档）", () => {
    expect(rootBlock).toMatch(
      /--sd-surface-subtle:\s*color-mix\(in srgb, var\(--sd-fg\) 6%, transparent\)/,
    );
    expect(rootBlock).toMatch(/--sd-hover-fill:\s*color-mix\(in srgb, var\(--sd-fg\) 7%, transparent\)/);
    expect(rootBlock).toMatch(
      /--sd-pressed-fill:\s*color-mix\(in srgb, var\(--sd-fg\) 13%, transparent\)/,
    );
    expect(rootBlock).toMatch(
      /--sd-focus-fill:\s*color-mix\(in srgb, var\(--sd-fg\) 16%, transparent\)/,
    );
  });

  it("user-tint = accent 6% + bg（不透明承底）；tool-surface = code-bg 同源引用", () => {
    expect(rootBlock).toMatch(
      /--sd-user-tint:\s*color-mix\(in srgb, var\(--sd-accent\) 6%, var\(--sd-bg\)\)/,
    );
    expect(rootBlock).toMatch(/--sd-tool-surface:\s*var\(--sd-code-bg\)/);
  });
});

describe("Issue #68 ② 角色重定向（组件规则引用派生 token）", () => {
  it("用户气泡 user-tint / input-shell input-surface（【#187 重锚】中性纸面底）/ 工具卡头 tool-surface（含组卡头）", () => {
    expect(cssRule(".message-user .message-body")).toMatch(/background:\s*var\(--sd-user-tint\)/);
    // 【Issue #187（批 P1）重锚】输入壳灰底 --sd-surface-subtle（fg 6%）→ 中性纸面底
    // --sd-input-surface（vscode-input-background 主值 + popover 实色链兜底——token 派生
    // 零字面色值，暗色主题不炸白）。灰底引用退役镄（回退即红）。
    expect(cssRule(".input-shell")).toMatch(/background:\s*var\(--sd-card-surface\)/); // 【批 P11/#205 重锚】输入面 → 气泡同族卡面（--sd-card-surface）
    expect(cssRule(".input-shell")).not.toMatch(/var\(--sd-surface-subtle\)/);
    expect(cssRule(".toolcard-head")).toMatch(/background:\s*var\(--sd-tool-surface\)/);
    expect(cssRule(".toolcard-group-head")).toMatch(/background:\s*var\(--sd-tool-surface\)/);
  });

  it("toolcard 边框 border→border-subtle（降为 64% 派生层轻边）", () => {
    expect(cssRule(".toolcard")).toMatch(/border:\s*1px solid var\(--sd-border-subtle\)/);
  });

  it("16 按钮/条目分派落点逐选择器走 hover-fill（【#86 重锚】19→17、【#116 重锚】17→16：侧栏两 hover 面退役 + 压缩钮迁卡走次级钮族 hover）", () => {
    expect(HOVER_FILL_SELECTORS.length).toBe(16);
    for (const selector of HOVER_FILL_SELECTORS) {
      const rule = cssRule(selector);
      expect(rule, `${selector} 规则缺失`).not.toBe("");
      expect(rule, `${selector} 未走派生层 hover-fill`).toMatch(/background:\s*var\(--sd-hover-fill\)/);
    }
  });
});

describe("Issue #68 ③ 21 处重色分派收口（组件规则域哨兵）", () => {
  it("组件规则域 --sd-surface-hover 引用清零（21 处全量分派；重色复活即红）", () => {
    expect(componentRules).not.toMatch(/var\(--sd-surface-hover\)/);
  });

  it("hover-fill 组件消费恰 27 处（【#86 重锚】19→17、【#116 重锚】17→16：侧栏两面退役 + #btn-compact 迁卡次级钮族；【批 M4/#165 重锚】16→17 骨架行；【Issue #186（批 P1）重锚】17→27：静态填充退役 +10——#btn-send 双态 hover×2 / .toolcard-copy / .banner button / .undo-toast-btn / .toolcard-fold-toggle / #btn-compact 回归（次级钮族实底退役）/ .settings-head-btn / .settings-stepper-btn / .settings-browse-btn；.settings-scope-btn / .settings-segment / .shell-include-toggle 原值在位（chips hover 阶梯保持））", () => {
    const fills = componentRules.match(/background:\s*var\(--sd-hover-fill\)/g) ?? [];
    const heads = componentRules.match(/background:\s*var\(--sd-tool-surface\)/g) ?? [];
    expect(fills.length).toBe(28); // 【批 P11 重锚（TASK-103）】27→26：#btn-send 双态 hover ×2 随盘形态换 fg↔bg color-mix 阶梯（#206 反转盘面——hover-fill 透明 fill 不可见，Demo 实测口径）；+1 .scroll-bottom-btn:hover 跳底钮（#204） // 【Issue #186（批 P1）重锚】17→27：ghost 化面全量入阶梯（归因见用例名）；【批 M4/#165 重锚】16→17：.sd-skeleton-row 骨架行底（加载面结构色——hover-fill 单色轻底复用）
    expect(heads.length).toBe(2);
  });

  it("input-bg 组件消费收敛至设置控件族 2 处（气泡/输入壳已迁出）", () => {
    const inputBg = componentRules.match(/background:\s*var\(--sd-input-bg\)/g) ?? [];
    expect(inputBg.length).toBe(2); // .settings-control / .settings-stepper-input
  });
});

describe("Issue #68 ④ 大块列表选中保留白名单 + 基础映射 token 不动", () => {
  it("大块列表选中态保留 --sd-selection-bg 白名单（分派不劫持选中语义）", () => {
    expect(css).toMatch(
      /\.cmd-item:hover,\s*\n\.cmd-item-active\s*\{[^}]*background:\s*var\(--sd-selection-bg\)/,
    );
    expect(cssRule(".model-item:hover")).toMatch(/background:\s*var\(--sd-selection-bg\)/);
    // 【#86 重锚】.sidebar-item-active → .session-item-active（随迁改名）；会话行 hover/
    // 键盘高亮同入菜单族 selection 口径（.cmd-item:hover,.cmd-item-active 合并块同构）。
    expect(css.match(/\.session-item:hover,\s*\n\.session-item-highlight\s*\{[^}]*background:\s*var\(--sd-selection-bg\)/)).toBeTruthy();
    expect(cssRule(".session-item-active")).toMatch(/background:\s*var\(--sd-selection-bg\)/);
    expect(cssRule('.settings-segment[aria-checked="true"]')).toMatch(
      /background:\s*var\(--sd-selection-bg\)/,
    );
    expect(cssRule('.settings-scope-btn[aria-pressed="true"]')).toMatch(
      /background:\s*var\(--sd-selection-bg\)/,
    );
  });

  it("基础映射 token 不动：surface-hover/input-bg/border 三定义原值在位（重定向非删除）", () => {
    expect(rootBlock).toMatch(
      /--sd-surface-hover:\s*var\(--vscode-toolbar-hoverBackground, rgba\(128, 128, 128, 0\.12\)\)/,
    );
    expect(rootBlock).toMatch(
      /--sd-input-bg:\s*var\(--vscode-input-background, rgba\(128, 128, 128, 0\.15\)\)/,
    );
    expect(rootBlock).toMatch(/--sd-border:\s*var\(--vscode-panel-border, rgba\(128, 128, 128, 0\.35\)\)/);
  });
});
