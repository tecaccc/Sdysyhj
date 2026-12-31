// Issue #186 交互控件形态统一规范单测（批 P1：CSS 规范域三连之一）。
//   人类确认口径三条规范（Issue 正文为权威——无 token 公共 GET 复核 2026-12-29 亲取）：
//   ① 形状统一：全交互面 border-radius 统一 --sd-radius-sm（唯二例外 = 状态点/徽标 6/8px
//     圆点 50% 保留）；② 静态填充退役：#btn-send 盘层退役（--sd-disc-* token 退役）+
//     次级钮 ghost 化（--sd-btn-secondary 族退役）+ 文字 chips 细描边形态（--sd-chip-bg
//     退役）；③ 菜单行补圆角（四类行 hover 直角块消除）；④ token 治理（退役留痕）；
//   ⑤ 回归红线：交互语义零变化（aria/键盘/禁用/运行态在 merge-send-stop 等既有测试全绿）。
// 判据解耦（P-18）：全部断言以测试侧字面正则与 Issue #186 确认口径字面值锚定，不 import
//   任何实现导出常量；css 源文本（styles.css 生成物）为唯一被测输入（#D-10 静态源断言，
//   先例 = design-tokens.test.ts / input-area.test.ts ④ / visual-spacing.test.ts）。
// P-10 变异自证红点锚定（/tmp 副本注入演练，零仓库污染，结果留任务单 §2）：
//   变异 1「盘层回退」= composer.css #btn-send::before 规则回拼 → ②盘层退役锄红；
//   变异 2「胶囊回退」= .steer-chip radius-sm → 999px → ①值域哨兵红 + ④胶囊清单红；
//   变异 3「chips 实底回退」= .steer-chip background → var(--sd-chip-bg) → ③细描边红；
//   变异 4「次级钮实底回退」= #btn-compact background → --sd-btn-secondary → ③红（token
//     未定义即空引用面同锄）。

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const css = readFileSync(resolve(__dirname, "../../webview/styles/styles.css"), "utf-8");
const rootBlock = (css.match(/:root\s*\{[\s\S]*?\n\}/) ?? [""])[0];
/** 剥注释（判据面 = 规则本体；退役注记中的旧选择器/字面量提及不计） */
const execRules = css.replace(/\/\*[\s\S]*?\*\//g, "");

/** 提取单条 CSS 规则块（选择器首次出现即目标规则；input-area.test.ts 同口径） */
function cssRule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = execRules.match(new RegExp(`${escaped}\\s*(?:,\\s*\\n[^{]*)?\\{[^}]*\\}`));
  return m ? m[0] : "";
}

/** Issue #186 现状审计清单：零圆角 9 处 + 胶囊 6 族 + 静态填充面（Issue 正文「现状」节字面） */
const MENU_ROWS = [".model-item", ".cmd-item", ".session-item", ".send-mode-item"] as const;
const CAPSULE_SELECTORS = [
  ".model-selector",
  ".steer-chip",
  ".shell-include-toggle",
  ".settings-scope-btn",
  ".queue-item",
  ".draft-item-text",
  ".att-chip",
  ".paste-badge",
  ".settings-scope-badge",
  ".toolcard-path-chip",
  ".toolcard-line-badge",
  ".sd-progress-indeterminate",
] as const;
/** Issue #186 静态填充退役面：次级钮实底消费清单（ghost 化后 token 消费归零） */
const GHOST_BUTTONS = [
  "#btn-compact",
  ".toolcard-fold-toggle",
  ".toolcard-copy",
  ".settings-head-btn",
  ".settings-stepper-btn",
  ".settings-browse-btn",
  ".banner button",
  ".undo-toast-btn",
] as const;
/** Issue #186 文字 chips 细描边形态消费清单（--sd-chip-bg 退役面；.settings-segment 为
 *  分段组复合面——描边由容器 .settings-segmented 整体承载，不入独立 chip 清单） */
const CHIPS = [".steer-chip", ".model-item-chip", ".settings-scope-btn", ".shell-include-toggle", ".toolcard-path-chip"] as const;

describe("Issue 186 ① 形状统一：全交互面 border-radius 值域断言（验收标准 ①）", () => {
  it("全 UI border-radius 值域 = 仅 --sd-radius-sm / --sd-radius / --sd-radius-lg / 50% 圆点四种合法值 + 【批 P10/#209 入册】代码块面 --sd-radius-code 第五档（999px 药 pill / 裸 px 全灭）", () => {
    const radii = execRules.match(/border(?:-(?:top|right|bottom|left))?-radius:\s*([^;]+);/g) ?? [];
    expect(radii.length).toBeGreaterThan(50);
    for (const decl of radii) {
      const value = decl.replace(/^border(?:-(?:top|right|bottom|left))?-radius:\s*/, "").replace(/;$/, "").trim();
      expect(
        ["var(--sd-radius-sm)", "var(--sd-radius)", "var(--sd-radius-lg)", "var(--sd-radius-code)", "50%", "999px", "var(--sd-radius-card)", "var(--sd-radius-card) var(--sd-radius-card) 0 0", "var(--sd-radius-code) var(--sd-radius-code) 0 0", "var(--sd-radius-popover)"], // 【批 P13/#208 入册】会话弹层 12px 档（Pendant 实测 radius(6)+6——第六合法档随批入册）// 【批 P11】#input-area 地面上沿多值字面（#204 卡圆角地面形态） // 【批 P11/#205/#206 重锚】三值扩容：999px 胶囊全圆回潮（#205 统一胶囊字面）/ var(--sd-radius-card) 卡面 14px 新档（#205 方案 1）
        `非法圆角值「${value}」（值域断言：Issue #186 验收标准 ①）`,
      ).toContain(value);
    }
    // 【批 P11/#205 重锚】999px 胶囊全圆回潮 ×7（model-selector/steer-chip 工具条控件 +
    // 进度行两胶囊 + 命中条抓手药丸 + 顶帽域零——#186 形状统一随 #205 翻案；回退清零即红）
    expect(execRules.match(/border-radius:\s*999px/g) ?? []).toHaveLength(6); // 【批 P12/#207 重锚】5 → 6：滚动条 thumb 药丸入族（scrollbars.css 全局 thumb 全圆角——Issue 207 形态定稿；归因任务单 TASK-104 §3） // 【批 P11/#205】model-selector/steer-chip + 进度行两胶囊 + 命中条抓手药丸 ×5
  });

  it("胶囊族形态面【批 P11/#205 重锚】：工具条控件两员（model-selector/steer-chip）999px 全圆回潮；其余 chip 族保持 --sd-radius-sm", () => {
    // #205 工具条入卡「统一胶囊全圆角（999px）」字面——迁回全圆（#186 形状统一随 #205 翻案）
    for (const sel of [".model-selector", ".steer-chip"]) {
      expect(cssRule(sel), `${sel} 应为 999px（#205 统一胶囊全圆）`).toMatch(/border-radius:\s*999px/);
    }
    for (const sel of CAPSULE_SELECTORS) {
      if (sel === ".model-selector" || sel === ".steer-chip") continue;
      const rule = cssRule(sel);
      expect(rule, `${sel} 规则缺失`).not.toBe("");
      expect(rule, `${sel} 应为 --sd-radius-sm（胶囊族保持矩形圆角）`).toMatch(
        /border-radius:\s*var\(--sd-radius-sm\)/,
      );
    }
  });

  it("唯二例外口径：状态点/徽标 6/8px 圆点 50% 保留（【批 P13/#208 重锚】.session-dot 随行形态重定退役 → .session-item-spin 承接 + .session-badge）", () => {
    expect(cssRule(".session-item-spin")).toMatch(/border-radius:\s*50%/); // 运行态 spinner 9px 圆（#208）
    expect(cssRule(".session-badge")).toMatch(/border-radius:\s*50%/);
    // 【批 P11/#206 重锚】50% 圆四处：状态点/徽标两面 + #btn-send 盘圆（盘形态恢复——
    // #186 值域随 #206 翻案）+ .composer-progress-spin 进度环（#204 ⑤）；第五处即越权扩散
    expect(execRules.match(/border-radius:\s*50%/g) ?? []).toHaveLength(4);
  });
});

describe("Issue 186 ②③ 静态填充退役 + 菜单行补圆角（人类确认口径）", () => {
  it("#btn-send【批 P11/#206 重锚（翻案 #186）】盘形态恢复：24px 单色反转盘（fg 底/bg 图标/50% 盘圆）+ 幽灵态 + fg↔bg mix 阶梯 + disabled muted", () => {
    expect(execRules).not.toMatch(/#btn-send[^{]*::before\s*\{/); // ::before 盘层机制不回潮（#206 直接主规则面）
    const rule = cssRule("#btn-send");
    expect(rule).toMatch(/background:\s*var\(--sd-fg\)/); // 反转盘：fg 底
    expect(rule).toMatch(/color:\s*var\(--sd-bg\)/); // bg 图标（单色反转字面）
    expect(rule).toMatch(/border-radius:\s*50%/);
    // 反转盘面阶梯 = fg↔bg color-mix（#68 同档语义——透明 fill 在实底盘面不可见，Demo 实测口径）
    expect(cssRule("#btn-send:not(:disabled):hover")).toMatch(/color-mix\(in srgb,\s*var\(--sd-fg\) 88%/);
    expect(cssRule("#btn-send:not(:disabled):active")).toMatch(/color-mix\(in srgb,\s*var\(--sd-fg\) 78%/);
    expect(cssRule("#btn-send:disabled")).toMatch(/background:\s*transparent/); // 幽灵态（盘消隐）
    expect(cssRule("#btn-send:disabled")).toMatch(/color:\s*var\(--sd-fg-muted\)/);
  });

  it("running 停止态【批 P11/#206 重锚】：红盘 --sd-error 派生底 + 白图标 --sd-error-on + 白点呼吸灯（#77 双态语义零变化）", () => {
    expect(cssRule("#btn-send.running")).toMatch(/background:\s*color-mix\(in srgb,\s*var\(--sd-error\) 86%/);
    expect(cssRule("#btn-send.running")).toMatch(/color:\s*var\(--sd-error-on\)/);
    expect(execRules).not.toMatch(/#btn-send\.running[^{]*::before\s*\{/);
    expect(cssRule("#btn-send.running:disabled")).toMatch(/opacity:\s*0\.45/);
    // 白点呼吸灯（盘内停止图标 opacity 1↔0.4——红盘静止；btn-stop-pulse 全钮键名退役锄）
    expect(execRules).toContain("@keyframes btn-send-dot-breathe");
    expect(execRules).not.toContain("@keyframes btn-stop-pulse");
    expect(cssRule("#btn-send.running:not(:disabled) .btn-send-icon-stop")).toMatch(
      /animation:\s*btn-send-dot-breathe var\(--sd-motion-breathe-cycle\)/,
    );
  });

  it("次级钮 ghost 化：实底族 8 面全量透明底 + fg + hover 单色阶梯（--sd-btn-secondary 消费归零）", () => {
    for (const sel of GHOST_BUTTONS) {
      const rule = cssRule(sel);
      expect(rule, `${sel} 规则缺失`).not.toBe("");
      expect(rule, `${sel} 应为透明底（实底退役）`).toMatch(/background:\s*transparent/);
      expect(rule, `${sel} 应为 fg 前景`).toMatch(/color:\s*var\(--sd-fg\)/);
    }
    // hover 阶梯逐面在位（.banner button 与 .undo-toast-btn / .settings-browse-btn 等族成员）
    for (const sel of ["#btn-compact:hover:not(:disabled)", ".toolcard-fold-toggle:hover", ".toolcard-copy:hover", ".settings-head-btn:hover", ".settings-stepper-btn:hover", ".settings-browse-btn:hover", ".undo-toast-btn:hover", ".banner button:hover"]) {
      expect(cssRule(sel), `${sel} hover 面缺失`).not.toBe("");
      expect(cssRule(sel)).toMatch(/background:\s*var\(--sd-hover-fill\)/);
    }
  });

  it("文字 chips 细描边形态：透明底 + 1px --sd-border-subtle + hover 单色阶梯（人类确认口径）", () => {
    for (const sel of CHIPS) {
      const rule = cssRule(sel);
      expect(rule, `${sel} 规则缺失`).not.toBe("");
      expect(rule, `${sel} 应为透明底（chip 实底退役）`).toMatch(/background:\s*transparent/);
      expect(rule, `${sel} 应为 1px 细描边（细描边形态维持识别）`).toMatch(
        /border:\s*1px solid var\(--sd-border-subtle\)/,
      );
    }
    // 分段组复合面：段透明底 + 容器 1px border-subtle 整体描边 + 段间分隔线 border-subtle
    const segment = cssRule(".settings-segment");
    expect(segment).toMatch(/background:\s*transparent/);
    expect(cssRule(".settings-segmented")).toMatch(/border:\s*1px solid var\(--sd-border-subtle\)/);
    expect(cssRule(".settings-segment + .settings-segment")).toMatch(
      /border-left:\s*1px solid var\(--sd-border-subtle\)/,
    );
  });

  it("菜单行补圆角（修向 ③）：四类行 + .usage-line hover 直角块消除（--sd-radius-sm）", () => {
    for (const sel of [...MENU_ROWS, ".usage-line"]) {
      const rule = cssRule(sel);
      expect(rule, `${sel} 规则缺失`).not.toBe("");
      expect(rule, `${sel} 应补 --sd-radius-sm（hover 直角块消除）`).toMatch(
        /border-radius:\s*var\(--sd-radius-sm\)/,
      );
    }
  });
});

describe("Issue 186 ④ token 治理（退役完备性——退役注记在 tokens.css 留痕）", () => {
  it("--sd-disc-* 退役：全仓（含 :root）零定义零消费", () => {
    for (const token of ["--sd-disc-bg", "--sd-disc-fg"]) {
      const defs = execRules.match(new RegExp(`\\n\\s*${token}:`, "g")) ?? [];
      expect(defs, `${token} 应已退役（定义 ${defs.length} 处）`).toHaveLength(0);
      expect(execRules, `${token} 消费面应归零`).not.toContain(`var(${token})`);
    }
    // 退役留痕在位（token 治理注记——注释面，Issue 方案 4「退役留痕」字面）
    expect(css).toContain("--sd-disc-bg / --sd-disc-fg 两 token 随唯一消费面归零同步退役");
  });

  it("--sd-btn-secondary 族退役：全仓零定义零消费（ghost 化后消费面归零）", () => {
    for (const token of ["--sd-btn-secondary", "--sd-btn-secondary-fg", "--sd-btn-secondary-hover"]) {
      const defs = execRules.match(new RegExp(`\\n\\s*${token}:`, "g")) ?? [];
      expect(defs, `${token} 应已退役`).toHaveLength(0);
      // 前缀陷阱防护：--sd-btn-secondary-hover 匹配须为整 token（负向断言用 var( 完整消费形态）
      expect(execRules, `${token} 消费面应归零`).not.toMatch(new RegExp(`var\\(${token}\\)`));
    }
  });

  it("--sd-chip-bg / --sd-chip-border 退役：全仓零定义零消费（细描边形态化 + 描边 token 统一 border-subtle）；--sd-chip-fg 保留（豁免留痕）", () => {
    expect(execRules).not.toMatch(/\n\s*--sd-chip-bg:/);
    expect(execRules).not.toMatch(/var\(--sd-chip-bg\)/);
    // 【批 P1 域内定夺留痕】--sd-chip-border 消费面随细描边 token 统一（border-subtle）
    // 全量迁移归零——按方案 4「消费面归零后退役」同步退役（描边形态最小集 = 单 token）。
    expect(execRules).not.toMatch(/\n\s*--sd-chip-border:/);
    expect(execRules).not.toMatch(/var\(--sd-chip-border\)/);
    // 豁免留痕：--sd-chip-fg（chip 文字色——消费 6 面在位，chip fg 与正文 fg 同源可
    // 独立调优，token 治理豁免项，Issue 方案 4 字面）。
    expect(rootBlock).toMatch(/--sd-chip-fg:\s*var\(--vscode-dropdown-foreground\)/);
    expect((execRules.match(/var\(--sd-chip-fg\)/g) ?? []).length).toBeGreaterThan(0);
  });
});

describe("Issue 186 ⑤ 回归红线：既有交互语义面（零变化锚——纯视觉层手术边界）", () => {
  it("交互族过渡/focus-visible/active 单色梯度载体在位（#68/#71/#100 面不随形态手术灭失）", () => {
    // 过渡统一合并块（.steer-chip/.settings-segment 族成员在位——成员灭失即断链）
    const block = (execRules.match(
      /@media \(prefers-reduced-motion: no-preference\) \{\s*\n\s*\.header-actions button,\s*\n\s*\.att-chip,[\s\S]*?\.settings-segment\s*\{[^}]*\}/,
    ) ?? [""])[0];
    expect(block).not.toBe("");
    expect(block).toMatch(/transition:\s*background-color var\(--sd-transition-fast\), color var\(--sd-transition-fast\)/);
    // :focus-visible 单色焦点档（.steer-chip/.settings-segment 等键盘面）
    expect(execRules).toMatch(/\.steer-chip:focus-visible/);
    expect(execRules).toMatch(/\.settings-segment:focus-visible/);
    expect(execRules).toMatch(/#btn-send:focus-visible/);
    // :active 按压档（含 #btn-send 双态新成员）
    expect(execRules).toMatch(/#btn-send:not\(:disabled\):active/);
  });

  it("选中态语义保持：selection-bg 白名单面不随 ghost 化劫持（#68 ④ 口径延续）", () => {
    expect(cssRule(".cmd-item:hover")).toMatch(/background:\s*var\(--sd-selection-bg\)/);
    expect(cssRule(".model-item:hover")).toMatch(/background:\s*var\(--sd-selection-bg\)/);
    expect(cssRule(".session-item:hover")).toMatch(/background:\s*var\(--sd-selection-bg\)/);
    expect(cssRule('.settings-segment[aria-checked="true"]')).toMatch(/background:\s*var\(--sd-selection-bg\)/);
    expect(cssRule('.settings-scope-btn[aria-pressed="true"]')).toMatch(/background:\s*var\(--sd-selection-bg\)/);
  });
});
