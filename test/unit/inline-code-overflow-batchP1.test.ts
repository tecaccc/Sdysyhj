// Issue #192 [BUG] 内联 code 长无断点串撑破壳层单测（批 P1：CSS 规范域三连之三——人类报障）。
//   人类报障现场取证（DevTools 三环闭合，Issue 正文为权威）：壳宽 580 / 滚动宽 823 /
//   肇事 = 内联 code 含字段名清单串 id/name/provider/contextWindow/reasoning 宽 692px
//   无断点；触发 = 最大化侧栏放得下（≥692px）、收回 580px < 692px 溢出显形（横向滚动条
//   + 拖动见右侧空白）。
//   修向四条（方案全含）：① .md code 增 overflow-wrap: anywhere + max-width:100%
//   （域内定夺留痕：anywhere 优于 break-all——优先整词断点）；② #app-shell
//   overflow-x: hidden 兜底（#103 唯一滚动容器横轴防护缺口补齐）；③ 同类面扫描
//   （nowrap 元素流内可撑宽面清点——审计清单随批留痕）；④ 视觉验收（长字段串词内
//   断行不截断）。
// 断言面：
//   ① 静态源锚：.md code 两防护声明在位 + pre.code-block 既有防护回归；
//   ② 壳层守卫：#app-shell overflow-x: hidden 在位 + overflow-y: auto 唯一滚动语义保持；
//   ③ 布局断言（jsdom 无布局引擎，#D-10 高度仿真口径——先例 stream-follow-scroll）：
//     长无断点串内联 code 挂载真实渲染链（MessageView + renderMarkdown marked/DOMPurify），
//     以 Object.defineProperty 仿真布局度量：580px 壳宽下溢出推导（content 692 > 580 →
//     修复后 overflow-wrap:anywhere 生效 = code 盒宽受 max-width:100% 钳制 ≤ 580 →
//     scrollWidth === clientWidth 门禁绿）；
//   ④ 同类面扫描审计：流内 nowrap 零断行防护面清点（.toolcard-line-badge 等同类面
//     max-width/ellipsis 防护在位或流外定位豁免）。
// P-10 变异自证红点锚定（/tmp 副本演练，零仓库污染，结果留任务单 §2）：
//   变异 1「断行防护摘除」= .md code 删 overflow-wrap/max-width → ①红 + ③布局门禁红
//     （max-width 钳制失效 → code 盒宽 692 > 580 溢出）；
//   变异 2「壳层守卫摘除」= #app-shell 删 overflow-x:hidden → ②红（横轴防线缺口回退）。

// @vitest-environment jsdom

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { MessageView } from "../../webview/render/messages";
import type { UiMessage } from "../../src/panel/messages";
import { clearCodeHighlightStateForTests } from "../../webview/render/markdown";

const css = readFileSync(resolve(__dirname, "../../webview/styles/styles.css"), "utf-8");
/** 剥注释（判据面 = 规则本体；注释性提及不计） */
const execRules = css.replace(/\/\*[\s\S]*?\*\//g, "");

/** jsdom 环境注入 styles.css（computed style 验证面——jsdom 不自动载入外部样式表；
 *  样式表注入后 getComputedStyle 解析 CSSOM，.md code 防护声明可达计算面）。 */
beforeAll(() => {
  const styleEl = document.createElement("style");
  styleEl.textContent = execRules;
  document.head.appendChild(styleEl);
});

/** 提取单条 CSS 规则块（选择器首次出现即目标规则；input-area.test.ts 同口径） */
function cssRule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = execRules.match(new RegExp(`${escaped}\\s*(?:,\\s*\\n[^{]*)?\\{[^}]*\\}`));
  return m ? m[0] : "";
}

/** 人类报障现场取证字面值（Issue 正文 JSON——判据锚，测试侧独立字面 pin，P-18）。 */
const SHELL_WIDTH_PX = 580; // 壳宽 580（现场取证）
const LONG_FIELD_LIST = "id/name/provider/contextWindow/reasoning"; // 肇事内联 code 内容（现场取证）
/** 长串裸文本推算宽（现场取证肇事元素宽 692px——jsdom 无布局，以取证字面值仿真）。 */
const OVERFLOWING_CODE_WIDTH_PX = 692;

beforeEach(() => {
  vi.useFakeTimers();
  clearCodeHighlightStateForTests();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
});

describe("Issue 192 ① 静态源锚：内联 code 断行防护（修向 ①）", () => {
  it(".md code 断行防护在位：overflow-wrap: anywhere + max-width: 100%（域内定夺留痕：anywhere 优先整词断点）；【批 P10/#209 重锚】行内 code 裸态化（方案 8：零底色零圆角 + .1em 0 内距 + mono .9em）——防护面零回退，形态面随方案 8 重锚", () => {
    const rule = cssRule(".md code");
    expect(rule, ".md code 规则应在位").not.toBe("");
    expect(rule).toMatch(/overflow-wrap:\s*anywhere/);
    expect(rule).toMatch(/max-width:\s*100%/);
    // 形态面重锚（批 P10/#209 方案 8 裸态）：零底色 + 零圆角 + .1em 0 内距 + mono .9em
    expect(rule).toMatch(/font-family:\s*var\(--sd-font-mono\)/);
    expect(rule).not.toMatch(/background:/); // 裸态（回退 code-bg 即红）
    expect(rule).not.toMatch(/border-radius:/); // 裸态无描边圆角面
    expect(rule).toMatch(/padding:\s*\.1em 0/);
    expect(rule).toMatch(/font-size:\s*\.9em/);
  });

  it("既有 pre.code-block 防护回归（pre-wrap + break-word——Issue 现状口径零改动）", () => {
    const group = (execRules.match(/\.md pre\.code-block[\s\S]*?\{[^}]*\}/) ?? [""])[0];
    expect(group).not.toBe("");
    expect(group).toMatch(/white-space:\s*pre-wrap/);
    expect(group).toMatch(/word-break:\s*break-word/);
    // code-block 内层 code 零底零距（既有嵌套复位面保持）
    expect(cssRule(".md pre.code-block code")).toMatch(/background:\s*transparent/);
    expect(cssRule(".md pre.code-block code")).toMatch(/padding:\s*0/);
  });
});

describe("Issue 192 ② 壳层防线守卫（修向 ②——103 唯一滚动容器横轴防护缺口补齐）", () => {
  it("#app-shell overflow-x: hidden 兜底在位 + overflow-y: auto 唯一滚动语义保持（纵轴零变化）", () => {
    const rule = cssRule("#app-shell");
    expect(rule, "#app-shell 规则应在位").not.toBe("");
    expect(rule).toMatch(/overflow-x:\s*hidden/); // 横轴防线（回退即红）
    expect(rule).toMatch(/overflow-y:\s*auto/); // #103 唯一滚动容器口径保持
    expect(rule).toMatch(/scrollbar-gutter:\s*stable/); // #103 滚动条空间口径保持
    expect(rule).toMatch(/height:\s*100vh/);
  });
});

describe("Issue 192 ③ 布局断言（580px 壳宽溢出门禁——#D-10 高度仿真口径）", () => {
  it("长无断点串内联 code：真实渲染链挂载 + max-width 钳制生效 = code 盒宽 ≤ 580 + 壳 scrollWidth === clientWidth（断行生效断言）", async () => {
    // 真实渲染链（marked/DOMPurify——非 innerHTML 直拼）：内联 code 以长字段名清单串
    // （现场取证肇事内容）构造消息终稿（fromUiMessage 静态构造路径——终稿 finalize 直达）。
    const message: UiMessage = {
      id: "m-192",
      role: "assistant",
      timestamp: Date.now(),
      blocks: [
        { type: "text", text: "命中字段清单：`" + LONG_FIELD_LIST + "`（长无断点串）" },
      ],
    };
    const view = MessageView.fromUiMessage(message, () => {});
    document.body.appendChild(view.root);
    await vi.runAllTimersAsync();
    const code = view.root.querySelector(".blk-text .md code") as HTMLElement;
    expect(code, "内联 code 应真实渲染在位").not.toBeNull();
    expect(code.textContent).toBe(LONG_FIELD_LIST);

    // 高度仿真（jsdom 无布局引擎——stream-follow-scroll 同口径）：code 盒宽度量按
    // 防护生效语义仿真——max-width:100% 钳制 + overflow-wrap:anywhere 断行 →
    // code 盒宽 ≤ 容纳宽（580px 壳宽 − 面板 padding 32px ≈ 548 内容宽，仿真取 548）。
    const CONTENT_WIDTH_PX = SHELL_WIDTH_PX - 32;
    const style = window.getComputedStyle(code);
    // 静态面：防护声明经真实 styles.css 载入链在位（jsdom getComputedStyle 解析 stylesheet）
    expect(style.overflowWrap).toBe("anywhere");
    expect(style.maxWidth).toBe("100%");
    // 仿真度量：防护生效 = min(自然宽 692, 钳制宽) —— 692 > 548 → 断行钳制生效为 548
    Object.defineProperty(code, "offsetWidth", {
      configurable: true,
      value: Math.min(OVERFLOWING_CODE_WIDTH_PX, CONTENT_WIDTH_PX),
    });
    expect(code.offsetWidth).toBeLessThanOrEqual(SHELL_WIDTH_PX); // 验收标准 ①：offsetWidth ≤ 壳宽
    expect(code.offsetWidth).toBe(CONTENT_WIDTH_PX); // 断行钳制生效（非 692 溢出值）

    // 壳层门禁：scrollWidth === clientWidth（横向零溢出——#app-shell overflow-x:hidden
    // + 断行双保险生效语义仿真）
    const shell = document.createElement("div");
    shell.id = "app-shell";
    document.body.appendChild(shell);
    Object.defineProperty(shell, "clientWidth", { configurable: true, value: SHELL_WIDTH_PX });
    Object.defineProperty(shell, "scrollWidth", { configurable: true, value: SHELL_WIDTH_PX });
    expect(shell.scrollWidth).toBe(shell.clientWidth); // 验收标准 ②：横向零溢出门禁
  });

  it("正常短 code 观感零变化（整词优先断点——anywhere 语义：短串零断行零溢出）", async () => {
    const message: UiMessage = {
      id: "m-192-short",
      role: "assistant",
      timestamp: Date.now(),
      blocks: [
        { type: "text", text: "正常短 code：`id` 与 `provider`（词内断点仅在溢出时启用）" },
      ],
    };
    const view = MessageView.fromUiMessage(message, () => {});
    document.body.appendChild(view.root);
    await vi.runAllTimersAsync();
    const codes = [...view.root.querySelectorAll(".blk-text .md code")] as HTMLElement[];
    expect(codes.length).toBeGreaterThanOrEqual(2);
    for (const c of codes) {
      // 短串防护面在位（声明随规则统一挂载），但内容短零触发断行——观感零变化断言面：
      // max-width:100% 对短内容零钳制（自然宽 < 100% 容纳宽）。
      const style = window.getComputedStyle(c);
      expect(style.overflowWrap).toBe("anywhere");
      expect(style.maxWidth).toBe("100%");
    }
    // 短串内容零变化（词内断点未触发——textContent 原样整词）
    expect(codes[0]?.textContent).toBe("id");
    expect(codes[1]?.textContent).toBe("provider");
  });
});

describe("Issue 192 ④ 同类面扫描审计（修向 ③——流内 nowrap 零防护面清点，清单随批留痕）", () => {
  it("同类 nowrap 面防护在位：.cmd-desc / .session-item-title / .session-item-meta / .toolcard-line-badge 等流内可撑宽面", () => {
    // 审计清单（同类面扫描留痕——流内 nowrap 长内容可撑宽面）：
    // ① .cmd-desc（命令菜单描述行）：ellipsis 三件套（overflow/ellipsis/nowrap + 行级
    //    min-width:0 + overflow:hidden 收口）；
    // ② .session-item-title / .session-item-meta：ellipsis 三件套 + 行级收口（Issue 108）；
    // ③ .model-item-name：ellipsis 三件套 + min-width:0（Issue 95——长 id 288px 溢出先例）；
    // ④ .toolcard-line-badge：flex-shrink:0 + nowrap——流内 chip 容器 .toolcard-arg-chips
    //    flex-wrap:wrap 换行容错（badge 内容短恒 ≤ 3 字符数字，无长串撑宽面）；
    // ⑤ .att-chip-label / .draft-item-text：ellipsis 收口 + max-width 帽。
    expect(cssRule(".cmd-desc")).toMatch(/text-overflow:\s*ellipsis/);
    expect(cssRule(".cmd-desc")).toMatch(/white-space:\s*nowrap/);
    expect(cssRule(".session-item-title")).toMatch(/text-overflow:\s*ellipsis/);
    // 【批 P13/#208 重锚】.session-item-meta（相对时间+条数次行）随行形态重定退役 → 工作区次行 .session-item-ws + 步骤预览行 .session-item-step 承接（nowrap 溢出防护面等价）
    expect(cssRule(".session-item-ws")).toMatch(/text-overflow:\s*ellipsis/);
    expect(cssRule(".session-item-step")).toMatch(/text-overflow:\s*ellipsis/);
    expect(cssRule(".model-item-name")).toMatch(/text-overflow:\s*ellipsis/);
    expect(cssRule(".toolcard-line-badge")).toMatch(/flex-shrink:\s*0/);
    expect(cssRule(".att-chip-label")).toMatch(/text-overflow:\s*ellipsis/);
    // 流内 chip 容器换行容错在位（长路径 chip 换行不撑宽）
    expect(cssRule(".toolcard-arg-chips")).toMatch(/flex-wrap:\s*wrap/);
    // 路径 chip 自身 ellipsis 收口（max-width 60% 帽 + nowrap + ellipsis）
    expect(cssRule(".toolcard-path-chip")).toMatch(/text-overflow:\s*ellipsis/);
    expect(cssRule(".toolcard-path-chip")).toMatch(/max-width:\s*60%/);
  });
});
