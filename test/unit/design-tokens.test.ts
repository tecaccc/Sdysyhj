// Issue #53 阶段一 token 层断言（TASK-029）：--sd-* 语义 token 收敛层 + hljs 明暗双主题桥。
//   ① token 定义存在：Issue #53 阶段一 token 清单逐名定义（基础映射层 + --sd-diff-* 铺路 +
//     派生层 color-mix + --sd-shadow）；每 token 恰一处定义（重复定义 = 后值静默覆盖风险）。
//   ② 组件规则引用 token 而非裸 --vscode-*：69 处散写收敛后，--vscode-* 引用与裸色值
//     fallback 的唯一出现区 = :root / body.vscode-* 调色板（验收标准 ③ grep 级口径）。
//   ③ hljs 桥：github.css import 退役、三主题调色板齐备、桥接规则类组与 hljs 官方
//     github 主题结构一致（.hljs-keyword 等类组平移）。
// P-10 变异自证红点锚定（/tmp 演练，零仓库污染，结果留痕 docs/tasks/TASK-029-stage1-tokens.md）：
//   变异 1「去 body.vscode-dark 调色板」= 删深色板块 → ③ 红（深色断裂哨兵）；
//   变异 2「去 token 定义」= 删 :root 内 --sd-* 块 → ① 红 + ② 红（组件规则回退散写或定义缺失）。
// 判据解耦（P-18）：本文件全部断言以 grep 级正则与 Issue #53 token 清单字面名锚定，
//   不 import 任何实现导出常量；css 源文本为唯一被测输入（#D-10 同口径静态源断言，
//   先例 = test/unit/messages-visual.test.ts ⑤ / input-area.test.ts ④）。

import * as fs from "fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const css = fs.readFileSync(path.join(root, "webview", "styles", "styles.css"), "utf8");
const mainTs = fs.readFileSync(path.join(root, "webview", "main.ts"), "utf8");

/** :root token 定义块（首个块级域；--sd-* 全量定义区）。 */
const rootBlock = (css.match(/:root\s*\{[\s\S]*?\n\}/) ?? [""])[0];

/** Issue #53 阶段一 token 清单（权威 = Issue 方案节字面名）。 */
const TOKEN_LIST = [
  "--sd-gap",
  "--sd-bg",
  "--sd-surface",
  "--sd-surface-hover",
  "--sd-fg",
  "--sd-fg-muted",
  "--sd-border",
  "--sd-border-strong",
  "--sd-accent",
  "--sd-warning",
  "--sd-success",
  "--sd-error",
  "--sd-code-bg",
  "--sd-diff-add-fg",
  "--sd-diff-del-fg",
  "--sd-diff-add-bg",
  "--sd-diff-del-bg",
  "--sd-border-subtle",
  "--sd-fg-faint",
  "--sd-shadow",
  // Issue #84：弹层专用背景 token（弹层家族实色化单一真源，#85 亦入消费面）
  "--sd-popover-bg",
] as const;

/** token 定义区 = :root 块 + 两套 hljs 调色板块（body.vscode-dark / body.vscode-high-contrast；
 *  --vscode-* 引用与裸色值字面量的唯一合法出现区，验收标准 ③ 的 grep 白名单域）。 */
const tokenZones: string[] = [rootBlock];
for (const cls of ["vscode-dark", "vscode-high-contrast"]) {
  const block = (css.match(new RegExp(`body\\.${cls}\\s*\\{[\\s\\S]*?\\n\\}`)) ?? [""])[0];
  tokenZones.push(block);
}

/** 去注释（可执行引用口径：注释性提及不计——先例 input-area.test.ts #btn-stop 退役判据）。 */
const stripComments = (text: string): string => text.replace(/\/\*[\s\S]*?\*\//g, "");

/** 组件规则域 = token 定义区之外、去注释后的规则文本（token 引用区；裸 vscode 变量与裸色值禁区）。 */
const componentRules = stripComments(tokenZones.reduce((acc, zone) => acc.replace(zone, ""), css));

/** hljs 调色板变量（桥接三面板）。 */
const HLJS_TOKENS = [
  "--sd-hljs-fg",
  "--sd-hljs-comment",
  "--sd-hljs-keyword",
  "--sd-hljs-title",
  "--sd-hljs-attr",
  "--sd-hljs-string",
  "--sd-hljs-builtin",
  "--sd-hljs-name",
  "--sd-hljs-section",
  "--sd-hljs-bullet",
  "--sd-hljs-addition-fg",
  "--sd-hljs-addition-bg",
  "--sd-hljs-deletion-fg",
  "--sd-hljs-deletion-bg",
] as const;

const paletteBlock = (cls: string): string =>
  (css.match(new RegExp(`body\\.${cls}\\s*\\{[\\s\\S]*?\\n\\}`)) ?? [""])[0];

describe("Issue #53 阶段一 ① token 定义存在（清单逐名 + 恰一处 + 派生层机制）", () => {
  it("token 清单逐名定义于 :root", () => {
    for (const token of TOKEN_LIST) {
      expect(rootBlock, `${token} 未定义`).toMatch(new RegExp(`${token}\\s*:`));
    }
  });

  it("每 token 恰一处定义（重复定义 = 后值静默覆盖风险）", () => {
    for (const token of TOKEN_LIST) {
      const defs = css.match(new RegExp(`\\n\\s*${token}:`, "g")) ?? [];
      expect(defs.length, `${token} 定义 ${defs.length} 处`).toBe(1);
    }
  });

  it("基础映射层 fallback 收敛：:root 内 --vscode-* 引用存在（一处一链）", () => {
    expect(rootBlock).toMatch(/--sd-bg:\s*var\(--vscode-sideBar-background/);
    expect(rootBlock).toMatch(/--sd-fg:\s*var\(--vscode-foreground\)/);
    expect(rootBlock).toMatch(/--sd-border:\s*var\(--vscode-panel-border,/);
    expect(rootBlock).toMatch(/--sd-surface-hover:\s*var\(--vscode-toolbar-hoverBackground,/);
    expect(rootBlock).toMatch(/--sd-code-bg:\s*var\(--vscode-textCodeBlock-background,/);
  });

  it("派生层 color-mix 一处定义 + --sd-shadow 收敛投影（含 color-mix 通道）", () => {
    expect(rootBlock).toMatch(/--sd-border-subtle:\s*color-mix\(in srgb, var\(--sd-border\) 64%, transparent\)/);
    expect(rootBlock).toMatch(/--sd-fg-faint:\s*color-mix\(in srgb, var\(--sd-fg\) 60%, transparent\)/);
    expect(rootBlock).toMatch(/--sd-shadow:\s*0 2px 8px color-mix\(in srgb, #000 35%, transparent\)/);
  });

  it("--sd-diff-* 阶段二铺路四 token 齐备（本期仅定义不消费）", () => {
    expect(rootBlock).toMatch(/--sd-diff-add-fg:\s*var\(--vscode-charts-green,/);
    expect(rootBlock).toMatch(/--sd-diff-del-fg:\s*var\(--vscode-errorForeground,/);
    expect(rootBlock).toMatch(/--sd-diff-add-bg:\s*color-mix\(in srgb, var\(--sd-diff-add-fg\) 14%, transparent\)/);
    expect(rootBlock).toMatch(/--sd-diff-del-bg:\s*color-mix\(in srgb, var\(--sd-diff-del-fg\) 14%, transparent\)/);
  });
});

describe("Issue #53 阶段一 ② 组件规则引用 token 而非裸 --vscode-*（69 处散写收敛）", () => {
  it("组件规则域零裸 --vscode-* 引用（验收标准 ③）", () => {
    expect(componentRules).not.toMatch(/--vscode-/);
  });

  it("组件规则域零裸 hex 色值（裸色值仅剩 token 定义与 fallback 字面量）", () => {
    expect(componentRules).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it("组件规则域零硬编码投影（:544/:667 两处收敛为 --sd-shadow）", () => {
    expect(componentRules).not.toMatch(/box-shadow:\s*0 2px 8px/);
    const shadows = css.match(/box-shadow:\s*var\(--sd-shadow\)/g) ?? [];
    // 【TASK-057 重锄归因】#84 弹层投影家族统一：usage-card 补投影（B-⑧ 冻结面 2 取消——
    // 「卡以 border-strong 分层」例外随 Issue #84 裁决退役）+ #85 send-mode-menu 入族，
    // 投影计数 2 → 4（四规则载体五弹层：#file-menu 复用 .cmd-menu 不新增）。归因注记
    // docs/tasks/TASK-057-batchD-paradigm.md。
    // 【#86 重锚】4 → 5：.sessions-menu 入弹层家族（会话头部下拉——popover-family 同锚双锄）
    expect(shadows.length).toBe(7); // 【批 P11 重锚】6 → 7：跳底钮浮层 .scroll-bottom-btn.visible 入弹层投影家族（#204 浮卡上方钮——--sd-shadow 同源消费） // .cmd-menu（含 #file-menu 载体复用）/ .model-menu / .usage-card / .send-mode-menu / .sessions-menu 【批 M5 重锚】5 → 6：.sd-context-menu 入弹层家族（#170 右键上下文菜单——--sd-shadow 同源消费）
  });

  it("状态色三类走 token（status-running 黄既有口径收敛）", () => {
    for (const [selector, token] of [
      [".status-running", "--sd-warning"],
      [".status-success", "--sd-success"],
      [".status-error", "--sd-error"],
    ] as const) {
      const rule = (css.match(new RegExp(`${selector.replace(/\./g, "\\.")}\\s*\\{[^}]*\\}`)) ?? [""])[0];
      expect(rule, `${selector} 规则缺失`).not.toBe("");
      expect(rule).toMatch(new RegExp(`color:\\s*var\\(${token}\\)`));
    }
  });
});

describe("Issue #53 阶段一 ③ hljs 明暗双主题桥", () => {
  it("github.css 固定亮色 import 退役（深色断裂根因拔除）", () => {
    expect(mainTs).not.toContain('import "highlight.js/styles/github.css"');
    expect(mainTs).not.toMatch(/highlight\.js\/styles\//);
  });

  it("三主题调色板齐备：浅色（:root 默认）/ vscode-dark / vscode-high-contrast 逐 token 定义", () => {
    for (const token of HLJS_TOKENS) {
      expect(rootBlock, `:root ${token} 未定义`).toMatch(new RegExp(`${token}\\s*:`));
    }
    for (const cls of ["vscode-dark", "vscode-high-contrast"]) {
      const block = paletteBlock(cls);
      expect(block, `body.${cls} 调色板缺失`).not.toBe("");
      for (const token of HLJS_TOKENS) {
        expect(block, `body.${cls} ${token} 未定义`).toMatch(new RegExp(`${token}\\s*:`));
      }
    }
  });

  it("高对比度板 = dark 板全量 + 前景提亮（全量定义不依赖类共挂）", () => {
    const dark = paletteBlock("vscode-dark");
    const hc = paletteBlock("vscode-high-contrast");
    expect(hc).toMatch(/--sd-hljs-fg:\s*#ffffff/);
    for (const token of HLJS_TOKENS) {
      if (token === "--sd-hljs-fg") continue;
      const dv = (dark.match(new RegExp(`${token}:\\s*([^;]+);`)) ?? ["", ""])[1].trim();
      const hv = (hc.match(new RegExp(`${token}:\\s*([^;]+);`)) ?? ["", ""])[1].trim();
      expect(hv, `body.vscode-high-contrast ${token} ≠ dark 板值`).toBe(dv);
    }
  });

  it("深浅两板至少一组 token 值相异（主题联动生效；深色断裂哨兵）", () => {
    const dark = paletteBlock("vscode-dark");
    // 深色板与浅色默认板 keyword/string 取值相异（去 vscode-dark 板变异即红）
    const pairs: Array<[string, RegExp, RegExp]> = [
      ["--sd-hljs-keyword", /--sd-hljs-keyword:\s*#cf222e/, /--sd-hljs-keyword:\s*#ff7b72/],
      ["--sd-hljs-string", /--sd-hljs-string:\s*#0a3069/, /--sd-hljs-string:\s*#a5d6ff/],
    ];
    for (const [token, lightRe, darkRe] of pairs) {
      expect(rootBlock, `${token} 浅色默认值漂移`).toMatch(lightRe);
      expect(dark, `${token} 深色板值漂移`).toMatch(darkRe);
    }
  });

  it("桥接规则存在：.hljs 基色 + keyword/string/title 三代表类走 token（hljs 官方类组桥接）", () => {
    expect(css).toMatch(/\.hljs\s*\{[^}]*color:\s*var\(--sd-hljs-fg\)/);
    expect(css).toMatch(/\.hljs-keyword,\s*\n[^}]*color:\s*var\(--sd-hljs-keyword\)/);
    expect(css).toMatch(/\.hljs-string,\s*\n\.hljs-meta \.hljs-string\s*\{\s*\n\s*color:\s*var\(--sd-hljs-string\)/);
    expect(css).toMatch(/\.hljs-title,\s*\n\.hljs-title\.class_,/);
    // hljs 高亮 DOM 入口（markdown.ts 产出 code.hljs）在桥接域内：块级 + 横向滚动承接
    expect(css).toMatch(/pre code\.hljs\s*\{[^}]*display:\s*block/);
  });

  it("桥接规则零裸色值（--sd-hljs-* 为唯一色源；hljs 类组不含 --vscode- 直引）", () => {
    const hljsSection = css.slice(css.indexOf("hljs 语法高亮明暗双主题桥"));
    expect(hljsSection).toMatch(/\.hljs-keyword,\s*\n[^}]*color:\s*var\(--sd-hljs-keyword\)/);
    for (const m of hljsSection.matchAll(/\.\S+\s*(?:,\s*\n\.\S+\s*)*\{[^}]*\}/g)) {
      const rule = m[0];
      if (/^\s*(pre code|code)?\.?hljs/.test(rule)) continue;
      expect(rule).not.toMatch(/--vscode-/);
    }
  });
});
