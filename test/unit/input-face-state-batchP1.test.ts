// Issue #187 输入面状态规范单测（批 P1：CSS 规范域三连之二）。
//   人类确认口径四点（Issue 正文为权威——无 token 公共 GET 复核 2026-12-29 亲取）：
//   ① 中性纸面底：--sd-surface-subtle（fg 6% 灰底）→ 中性纸面 token（--sd-input-surface）
//     ——token 派生零字面色值（硬约束）；暗色主题 = 主题 elevated 底不炸白（人类确认
//     「纯白」按主题中性解）；② 焦点表述：蓝 outline → 灰阶描边 + 阴影焦点环
//     （box-shadow 0 0 0 3px fg 低透明柔焦环，「主要是阴影表述」人类口径）；③ 常态边
//     1px --sd-input-border 保持；④ 范围声明：输入壳唯一消费面 + 边界注记。
//   验收：双主题快照（暗色非字面白 token 派生断言）+ #117 高度/拖拽回归 + #168 光标
//   回归 + #126 popover 不牵连。
// 判据解耦（P-18）：全部断言以测试侧字面正则与 Issue #187 确认口径字面值锚定，不 import
//   任何实现导出常量；css 源文本（styles.css 生成物）为唯一被测输入（#D-10 静态源断言）。
//   双主题断言以「token 派生链源文本」承载（jsdom 无布局引擎，computed style 不可测——
//   #D-10 口径声明：主题派生链 = :root token 定义源文本静态锚，暗色不炸白 = 派生链零字面
//   白色值断言，非运行时取色）。
// P-10 变异自证红点锚定（/tmp 副本注入演练，零仓库污染，结果留任务单 §2）：
//   变异 1「灰底回退」= .input-shell background → var(--sd-surface-subtle) → ①中性纸面红
//     （visual-color-weight ② 重锚面同步红——双测试互锄）；
//   变异 2「蓝描边回退」= :focus-within 回 outline --sd-focus-border → ②焦点表述红；
//   变异 3「字面色值注入」= --sd-input-surface 定义改 #ffffff → ①零字面色值硬约束红。

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const css = readFileSync(resolve(__dirname, "../../webview/styles/styles.css"), "utf-8");
const rootBlock = (css.match(/:root\s*\{[\s\S]*?\n\}/) ?? [""])[0];
/** 剥注释（判据面 = 规则本体；注释性提及不计——design-tokens.test.ts 同口径） */
const execRules = css.replace(/\/\*[\s\S]*?\*\//g, "");

/** 提取单条 CSS 规则块（选择器首次出现即目标规则；input-area.test.ts 同口径） */
function cssRule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = execRules.match(new RegExp(`${escaped}\\s*(?:,\\s*\\n[^{]*)?\\{[^}]*\\}`));
  return m ? m[0] : "";
}

describe("Issue 187 ① 中性纸面底（token 派生零字面色值硬约束）", () => {
  it("--sd-input-surface 定义存在：--vscode-input-background 主值 + --sd-popover-bg 实色链兜底（零字面色值）", () => {
    // 硬约束：token 派生链零字面色值（#fff/#ffffff/rgba 白色字面零命中——暗色主题不炸白
    // 的结构性保证：值全由宿主主题变量派生，暗色主题 vscode-input-background 为深色实底）。
    expect(rootBlock).toMatch(
      /--sd-input-surface:\s*var\(--vscode-input-background, var\(--sd-popover-bg\)\)/,
    );
    const defLine = (rootBlock.match(/--sd-input-surface:[^;]+;/) ?? [""])[0];
    expect(defLine, "零字面色值硬约束（#ffffff 等白色字面禁止）").not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(defLine, "零字面色值硬约束（rgba 白色字面禁止）").not.toMatch(/rgba?\(\s*255/);
  });

  it("输入壳消费面【批 P11/#205 重锚】：.input-shell background = --sd-card-surface（【实测反馈重锚】纯白主链 input-surface——user-tint 派生退役）", () => {
    expect(cssRule(".input-shell")).toMatch(/background:\s*var\(--sd-card-surface\)/);
    expect(cssRule(".input-shell")).not.toMatch(/var\(--sd-surface-subtle\)/);
  });

  it("暗色主题不炸白（token 派生链断言）：--sd-input-surface 全链零字面白色值（浅深主题均由宿主变量派生）", () => {
    // 派生链闭环：--sd-input-surface → vscode-input-background / --sd-popover-bg →
    // --vscode-editorWidget-background / --sd-bg → --vscode-sideBar-background /
    // --vscode-editor-background / #1e1e1e（链尾硬兜底 = 深色实色，非白——暗色宿主变量
    // 全缺席时兜底仍为深色；正常暗色主题 vscode-input-background 为深色输入面实底）。
    // 判据 = 派生链上零白色字面（#fff/#ffffff/255 基色 rgba）——「暗色不炸白」的结构性
    // 静态锚（运行时取色 jsdom 不可测，#D-10 口径声明）。
    const chainTokens = ["--sd-input-surface", "--sd-popover-bg", "--sd-bg"];
    for (const token of chainTokens) {
      const def = (rootBlock.match(new RegExp(`${token}:[^;]+;`)) ?? [""])[0];
      expect(def, `${token} 定义应在 :root`).not.toBe("");
      expect(def, `${token} 派生链零字面白色（暗色不炸白）`).not.toMatch(/#f{3,8}\b|#fff\b/i);
      expect(def, `${token} 派生链零白色 rgb 基色`).not.toMatch(/rgba?\(\s*255\s*,\s*255/);
    }
    // 链尾硬兜底 = #1e1e1e 深色实色（#126 成因 A 口径延续——非报错态兜底不为 transparent/白）
    expect(rootBlock).toMatch(/--sd-bg:\s*var\(--vscode-sideBar-background, var\(--vscode-editor-background, #1e1e1e\)\)/);
  });
});

describe("Issue 187 ② 焦点表述（灰阶描边 + 阴影焦点环——「主要是阴影表述」人类口径）", () => {
  it("--sd-focus-ring token：0 0 0 1px fg 70% 黑细线（【实测反馈重锚】原 3px 18% 柔环→1px 70% 细线）", () => {
    expect(rootBlock).toMatch(
      /--sd-focus-ring:\s*0 0 0 1px color-mix\(in srgb, var\(--sd-fg\) 70%, transparent\)/,
    );
  });

  it(".input-shell:focus-within：灰阶描边 --sd-border-strong + box-shadow 焦点环（蓝 outline 退役镄）", () => {
    const rule = cssRule(".input-shell:focus-within");
    expect(rule).toMatch(/border-color:\s*transparent/); // 【批 P11/#205 重锚】描边透明（#187 灰阶描边口径随卡面语系翻案——柔焦环单源承载）
    expect(rule).toMatch(/box-shadow:\s*var\(--sd-focus-ring\)/);
    // 蓝 outline 退役（#187 方案 2：弃 --sd-focus-border 输入壳消费面——回退即红）
    expect(rule).not.toMatch(/--sd-focus-border/);
    expect(rule).not.toMatch(/outline:\s*1px solid/);
  });

  it("蓝描边退役完备性：输入壳域零 --sd-focus-border 消费（token 定义保留归设置屏/拖拽面）", () => {
    // .input-shell 主规则 + focus-within + 拖拽高亮三面零蓝描边
    for (const sel of [".input-shell", ".input-shell:focus-within"]) {
      expect(cssRule(sel), `${sel} 零 --sd-focus-border 消费`).not.toMatch(/--sd-focus-border/);
    }
    // token 定义保留（#187 方案 2 字面：--sd-focus-border 归设置屏 .settings-control:focus/
    // .settings-stepper-input:focus 与拖拽 .input-shell.drag-over 既有消费——非输入壳面）
    expect(rootBlock).toMatch(/--sd-focus-border:\s*var\(--vscode-focusBorder\)/);
    expect(cssRule(".settings-control:focus")).toMatch(/border-color:\s*var\(--sd-focus-border\)/);
    expect(cssRule(".input-shell.drag-over")).toMatch(/--sd-focus-border/);
  });
});

describe("Issue 187 ③④ 常态边保持 + 范围声明（输入壳唯一消费面 + 边界注记）", () => {
  it("常态边【批 P11/#205 重锚】：无边框（1px 透明槽——盒尺寸稳定面；#187 灰阶描边口径随卡面语系翻案）", () => {
    expect(cssRule(".input-shell")).toMatch(/border:\s*1px solid transparent/);
    expect(cssRule(".input-shell")).not.toMatch(/var\(--sd-input-border\)/); // 有边框输入面退役锄
  });

  it("范围声明【批 P11/#205 重锚】：--sd-input-surface 消费面归零（输入壳唯一消费面随卡面语系翻案退役——token 定义保留归历史锚）", () => {
    const consumers = execRules.match(/background:\s*var\(--sd-input-surface\)/g) ?? [];
    expect(consumers.length, "--sd-input-surface 消费面归零（#205 翻案）").toBe(0);
    const cardConsumers = execRules.match(/background:\s*var\(--sd-card-surface\)/g) ?? [];
    expect(cardConsumers.length, "--sd-card-surface 消费面（输入卡 + 顶帽两面）").toBe(2);
    // 边界注记：设置屏输入控件（.settings-control/.settings-stepper-input）保持
    // --sd-input-bg 既有口径（#186 ghost 域姊妹件边界，不随本 Issue 重复改造）
    expect(cssRule(".settings-control")).toMatch(/background:\s*var\(--sd-input-bg\)/);
    expect(cssRule(".settings-stepper-input")).toMatch(/background:\s*var\(--sd-input-bg\)/);
  });
});

describe("Issue 187 验收：#117/#168/#126 回归锚（零牵连——纯输入壳视觉手术边界）", () => {
  it("#117 高度模型/拖拽回归：#input 一行基线推导式 + max-height none + .input-resizer 命中条在位", () => {
    const input = cssRule("#input");
    expect(input).toMatch(/min-height:\s*calc\(var\(--sd-leading-ui\) \* 1em \+ 8px\)/);
    expect(input).toMatch(/max-height:\s*none/);
    expect(input).toMatch(/overflow-y:\s*auto/);
    expect(cssRule(".input-resizer")).toMatch(/cursor:\s*ns-resize/);
    // 壳几何面：padding/radius/布局零变化（视觉手术仅底色/焦点面）
    expect(cssRule(".input-shell")).toMatch(/border-radius:\s*var\(--sd-radius-card\)/); // 【批 P11/#205 重锚】卡面 14px 档
    expect(cssRule(".input-shell")).toMatch(/padding:\s*6px 6px 0/); // 【批 P11/#205 重锚】卡面密度字面（Pendant 非 remote 档——#70 组件内密度白名单域）
  });

  it("#168 光标回归：caret 三形态 data 属性面 + 自绘兜底 + #input caret-color 在位（底色手术零牵连）", () => {
    expect(cssRule('#input[data-caret-style="line"]')).toMatch(/caret-shape:\s*bar/);
    expect(cssRule('#input[data-caret-style="underline"]')).toMatch(/caret-shape:\s*underscore/);
    expect(cssRule("#input")).not.toMatch(/caret-color:\s*transparent/); // 原生光标不熄（shell 变身态除外）
    expect(cssRule(".input-shell.sd-caret-fallback #input")).toMatch(/caret-color:\s*transparent/);
    // 壳内 overlay/ghost 面在位（#169/#172 输入面族零牵连）
    expect(cssRule(".placeholder-overlay")).not.toBe("");
    expect(cssRule(".ghost-suggestion")).not.toBe("");
  });

  it("#126 popover 不牵连：--sd-popover-bg 主链原值在位（--sd-input-surface 引用兜底不改 popover 消费）", () => {
    // popover 族消费面零变化：--sd-popover-bg 定义原值 + 五弹层消费在位
    expect(rootBlock).toMatch(/--sd-popover-bg:\s*var\(--vscode-editorWidget-background, var\(--sd-bg\)\)/);
    for (const sel of [".cmd-menu", ".model-menu", ".sessions-menu", ".send-mode-menu", ".sd-context-menu"]) {
      expect(cssRule(sel), `${sel} 弹层背景应在位`).toMatch(/background:\s*var\(--sd-popover-bg\)/);
    }
  });
});
