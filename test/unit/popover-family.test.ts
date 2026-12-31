// Issue #84 弹层背景实色化统一单测（TASK-057 批次 D：范式统一三连之②）：
//   ① token 锚——--sd-popover-bg 定义于 :root 恰一处 + fallback 实色链（主值 editorWidget-
//     background 延续 --sd-surface 既有 popover 口径；fallback 链 --sd-bg 实色，不再
//     transparent——浅色/部分主题下弹层浮于消息流无遮挡感的根源修）；
//   ② 弹层归位锚——.model-menu/.usage-card/.cmd-menu（含 #file-menu 载体复用）/
//     .send-mode-menu（#85 入族第五消费面）+ .sessions-menu（【#86】入族第六消费面）background
//     统一引用 --sd-popover-bg；全规则 --sd-surface 引用清零（transparent 兜底回归即红）；
//   ③ 投影口径锚——弹层家族 box-shadow 统一 var(--sd-shadow)（usage-card 补投影：B-⑧
//     「投影面不发——卡以 border-strong 分层」冻结例外随 Issue #84 裁决取消；投影面计数
//     口径 2 → 4，重锚归因 design-tokens.test.ts / file-menu.test.ts 双面）；
//   ④ 边界锚——弹层定位/锚定逻辑零触碰（bottom calc(100%+4px) 家族口径 + z-index 20 保持；
//     【#86】.sessions-menu 头部向下锚定 top calc(100%+4px) 变体入族——Issue #86 正文规格）；
//     --sd-surface 本体保留（.settings-row 既有消费不动——token 不孤儿化）。
// 断言方法学：css/源码文本为唯一被测输入（#D-10 静态源断言口径——判据字面独立锚定，
// 不 import 实现导出常量，R-40 判据解耦；jsdom 无布局/渲染引擎，实色性以 token 链静态判）。
// P-10 变异自证红点锚定（/tmp 备份→变异→定向跑→还原，逐轮 sha256 核证，留痕
//   docs/tasks/TASK-057-batchD-paradigm.md §4）：
//   变异 1「fallback 回退 transparent」= :root --sd-popover-bg fallback 改 transparent → ① 红；
//   变异 2「单弹层回退 --sd-surface」= .usage-card background 改 var(--sd-surface) → ②③红。

import * as fs from "fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const css = fs.readFileSync(path.join(root, "webview", "styles", "styles.css"), "utf8");
const mainSrc = fs.readFileSync(path.join(root, "webview", "main.ts"), "utf8");

/** :root token 定义块（首个块级域；--sd-* 全量定义区，design-tokens 同口径）。 */
const rootBlock = (css.match(/:root\s*\{[\s\S]*?\n\}/) ?? [""])[0];

/** 提取单条 CSS 规则块（选择器声明域 {...}；本文件断言面的选择器均单次出现）。 */
function cssRule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`${escaped}\\s*\\{[^}]*\\}`));
  return m ? m[0] : "";
}

/** 弹层家族规则清单（#file-menu 复用 .cmd-menu 不单列——载体断言见 ② 末用例）。
 * 【#86 重锚】四 → 五：.sessions-menu 入族（会话头部下拉——头部向下锚定 top calc(100%+4px)
 * 变体：底部弹层 bottom 锚的镜像，背景/投影/border-strong/z-index 家族口径全量复用）。 */
// 【批 P13/#208 重锚】.sessions-menu 投影改独立档 --sd-shadow-popover（Pendant 实测 0 18px 48px 26%——
// 与输入卡同宽后的重量级对齐）——出 --sd-shadow 统一锄域（本循环体），背景锄域保持（下同）。
const POPOVER_RULES = [".cmd-menu", ".model-menu", ".usage-card", ".send-mode-menu"] as const;
const POPOVER_BG_RULES = [...POPOVER_RULES, ".sessions-menu"] as const;
/** 底部锚定子集（输入区向上展开四弹层——头部向下锚定的 .sessions-menu 除外）。 */
const BOTTOM_ANCHORED = [".cmd-menu", ".model-menu", ".usage-card", ".send-mode-menu"] as const;

describe("Issue #84 ① --sd-popover-bg token 锚（定义恰一处 + fallback 实色链）", () => {
  it("定义于 :root 恰一处（重复定义 = 后值静默覆盖风险——design-tokens 同口径）", () => {
    const defs = css.match(/\n\s*--sd-popover-bg:/g) ?? [];
    expect(defs.length).toBe(1);
    expect(rootBlock).toMatch(/--sd-popover-bg:/);
  });

  it("fallback 实色链：主值 editorWidget-background + fallback --sd-bg（非 transparent）", () => {
    // Issue #84 正文字面定义：--sd-popover-bg: var(--vscode-editorWidget-background, var(--sd-bg))
    expect(rootBlock).toMatch(/--sd-popover-bg:\s*var\(--vscode-editorWidget-background,\s*var\(--sd-bg\)\)/);
    // 非透明判据：token 定义链不含 transparent 字面（--sd-surface 的 transparent 兜底是根因面）
    const def = (rootBlock.match(/--sd-popover-bg:[^;]+;/) ?? [""])[0];
    expect(def).not.toContain("transparent");
  });

  it("实色链兜底有据：--sd-bg 定义在位（sideBar-background → editor-background → #1e1e1e 三级实色链——【#126 重锚】链尾硬兜底补入，宿主变量全缺位不再 guaranteed-invalid 透明）", () => {
    expect(rootBlock).toMatch(/--sd-bg:\s*var\(--vscode-sideBar-background,\s*var\(--vscode-editor-background,\s*#1e1e1e\)\)/);
  });
});

describe("Issue #84 ② 弹层归位（background 统一 --sd-popover-bg；--sd-surface 引用清零）", () => {
  it("五弹层规则 background 均引 --sd-popover-bg（家族一致且永不透明；【#86】.sessions-menu 入族第五面；【批 P13】投影分档但底面同族——POPOVER_BG_RULES 域）", () => {
    for (const selector of POPOVER_BG_RULES) {
      const rule = cssRule(selector);
      expect(rule, `${selector} 规则缺失`).not.toBe("");
      expect(rule, `${selector} background 未归位 --sd-popover-bg`).toMatch(/background:\s*var\(--sd-popover-bg\)/);
    }
  });

  it("五弹层规则 --sd-surface 引用清零（transparent 兜底回退即红）", () => {
    for (const selector of POPOVER_BG_RULES) {
      expect(cssRule(selector), `${selector} 弹层不得回退 --sd-surface（transparent 兜底根因面）`).not.toMatch(
        /var\(--sd-surface\)/,
      );
    }
  });

  it("#file-menu 载体复用锚：className = cmd-menu（既有弹层规则整域复用，零新增弹层壳规则）", () => {
    expect(mainSrc).toContain('fileMenuEl.className = "cmd-menu"');
    // 载体零独立规则（styles.css 无 .file-menu 选择器——#76 交付口径保持）
    expect(css).not.toMatch(/\.file-menu\s*\{/);
  });
});

describe("Issue #84 ③ 投影口径锚（弹层家族统一 --sd-shadow；B-⑧ 冻结例外取消）", () => {
  it("四弹层规则 box-shadow 统一 var(--sd-shadow)（含 usage-card 补投影——border-strong 分层例外退役；【批 P13/#208 重锚】.sessions-menu 出族改独立档 --sd-shadow-popover——Pendant 实测 0 18px 48px 26%，design-tokens/file-menu 双锄同锚）", () => {
    for (const selector of POPOVER_RULES) {
      expect(cssRule(selector), `${selector} 投影未统一 --sd-shadow`).toMatch(/box-shadow:\s*var\(--sd-shadow\)/);
    }
    // 家族计数：【批 P13/#208 重锚】7 → 6：.sessions-menu 出族（--sd-shadow-popover 独立档）
    const shadows = css.match(/box-shadow:\s*var\(--sd-shadow\)/g) ?? [];
    expect(shadows.length).toBe(6); // 【批 P11 重锚】6 → 7：跳底钮浮层 .scroll-bottom-btn.visible 入弹层投影家族（#204 浮卡上方钮——--sd-shadow 同源消费）
  });

  it("弹层投影零硬编码回退（组件规则域 box-shadow 裸值清零——design-tokens 同口径双锄）", () => {
    // 投影族唯一合法形态 = var(--sd-shadow) 引用（:544/:667 硬编码收敛后口径保持）
    expect(css).not.toMatch(/box-shadow:\s*0 2px 8px/);
  });
});

describe("Issue #84 ④ 边界锚（定位/锚定零触碰 + --sd-surface 本体保留）", () => {
  it("弹层锚定家族口径保持：底部四弹层 bottom calc(100%+4px) + z-index 20（Issue 边界「不改弹层定位/锚定逻辑」；#86 头部变体见下用例）", () => {
    for (const selector of BOTTOM_ANCHORED) {
      const rule = cssRule(selector);
      expect(rule, `${selector} 弹层锚缺失`).toMatch(/bottom:\s*calc\(100% \+ 4px\)/);
      expect(rule, `${selector} z-index 缺失`).toMatch(/z-index:\s*20/);
    }
  });

  it("【批 P13/#208 重锚】会话弹层几何变体：position:fixed ICB + 同宽公式（与 #input-area 同 containing block——底部 bottom 锚族的头部镜像）+ 高 z 档 + y 锚定上下文在位（坑册①）", () => {
    const rule = cssRule(".sessions-menu");
    expect(rule, ".sessions-menu fixed 几何缺失").toMatch(/position:\s*fixed/);
    expect(rule).toMatch(/left:\s*calc\(50% - \(min\(100%,\s*var\(--sd-chat-max\)\) - 24px\) \/ 2\)/); // 同一公式同列（width 同字面——逐项重合构造面）
    expect(rule).toMatch(/width:\s*calc\(min\(100%,\s*var\(--sd-chat-max\)\)\s*-\s*24px\)/);
    expect(rule).toMatch(/z-index:\s*40/); // 高 z 档（Pendant z-95 同义）
    // y 锚定上下文在位（坑册①：定位祖先亲证——#header position:sticky 定位元素，JS rect.bottom+4px 测量面）
    expect(cssRule("#header")).toMatch(/position:\s*sticky/);
    // 弹层家族底面保持（--sd-popover-bg）
    expect(rule).toMatch(/background:\s*var\(--sd-popover-bg\)/);
  });

  it("--sd-surface 本体保留 + 既有非弹层消费不动（token 不孤儿化——.settings-row 既有面）", () => {
    expect(rootBlock).toMatch(/--sd-surface:\s*var\(--vscode-editorWidget-background,\s*transparent\)/);
    expect(cssRule(".settings-row")).toMatch(/background:\s*var\(--sd-surface\)/);
  });
});
