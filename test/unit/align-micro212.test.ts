// Issue #212（微批快验·TASK-106）：消息正文/输入区两侧未对齐——双因叠加修正的验收簿。
// 双因：①居中基准不一致（#input-area absolute 锚 ICB 全宽基准 vs 消息列流内空间基准，
//   常驻滚动条泳道差半宽）；②正文块内距缺失（助手正文定宽无水平内距，文本有效宽恒宽于
//   输入区文本链）。修法：①left 基准补偿 calc(50% − var(--sd-sb-center-comp))（a 方案
//   最小修，b 流内化弃选留痕任务单 §2）；②.message-assistant .message-body 增
//   padding: 0 14px（与用户气泡水平 14px 同口径——#D-10 定宽方案内距补课）。
// 断言面（Issue #212 正文验收 1~5）。jsdom 无布局引擎——本簿口径 = CSS 源码锚 + 计算链
//   算术断言（#207/#208 先例口径）；真机像素观感 = MANUAL 项（任务单 §6 留痕）。
//   ① 中心重合 ≤1px：卡中心（left 解析 50% − comp + translateX(−50%) 卡宽自平移）≡
//     消息列流内居中轴（50% − 滚动条半宽）——comp 与 6px 药丸宽两字面测试侧算术互锚；
//   ② 三面文本有效宽同值 832px（Issue 212 正文两式口径）：助手正文 = 内容列宽 − 消息区
//     水平内距 − 正文块内距；输入 = 卡宽 − 卡内距 − 输入域内距；气泡 = 水平内距同口径；
//   ③ 展开态左缘同基 + 定宽内容自然收口：左缘 inset 算术（两式口径）+ 真实 styles.css
//     注入夹具（computed padding/width/box-sizing——border-box 下 width:100% 盒宽不变、
//     内容区收口 28px，定宽子元素相对内容区自然收口的声明级前提）；
//   ④ #207 回归：#app-shell scrollbar-gutter:stable + overflow-y:auto + 全局 6px 药丸
//     原值在位（常驻滚动条空间语义零触碰——补偿恰以该常驻泳道为前提）；
//   ⑤ token 单源回归：--sd-chat-max 单点定义 + 消息列/头部/输入卡三面消费在位（同源
//     口径不变）；新概念 --sd-sb-center-comp 单点定义单点消费（composer.css 模块内局部
//     token——写域定夺留痕任务单 §2，不入 tokens.css :root 全局面）。
// 公式口径注记（诚实条款——测试注释即规范注记面）：②③ 采用 Issue 212 正文原文两式——
//   #messages 水平内距（8×2）按「列内收」计入正文侧、卡面 1px 透明描边槽（#205 盒稳定槽，
//   实占布局 2px）不计入输入侧，为 Issue 原口径两处模型简化；真机渲染两式残差 = 9px/侧
//   （对称：正文 848 vs 输入 830——1px 描边槽 ×2 + #messages padding 位列外）——jsdom 无
//   布局引擎不可见，真机观感处置留 MANUAL（任务单 §6）。
// P-10 变异锚定（/tmp 备份→变异→build→定向跑→还原，sha256 核证，留痕任务单 §7）：
//   变异①（因一·居中基准）= composer.css #input-area left 回退 bare 50%（摘补偿）→
//     ① 红 + 既有三簿 left 锚（composer-float/layout-chain/sessionlist）同步红；
//   变异②（因二·内距）= messages.css .message-assistant .message-body 摘 padding 行 →
//     ②③ 红（含夹具 computed padding 红）。
// 挂载口径 = layout-chain-guard ② 同链（真实 styles.css <style> 注入 + 消息列 DOM 夹具；
//   212 为纯 CSS 修正，零 JS 面——不引入 ChatPanel 装载链）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");
const css = read("webview/styles/styles.css");

/** 剥注释（判据面 = 规则本体；注释中的字面量提及不计——layout-chain-guard 同口径，
 *  门禁防「规则删而注释存」假绿）。 */
const stripComments = (text: string): string => text.replace(/\/\*[\s\S]*?\*\//g, "");
const cssRules = stripComments(css);

/** 提取单条 CSS 规则块（剥注释后规则本体；本簿断言面的选择器均单次出现于目标规则）。 */
function cssRule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = cssRules.match(new RegExp(`${escaped}\\s*\\{[^}]*\\}`));
  return m ? m[0] : "";
}

/** 规则内「数值 px 字面」提取（判据 = 源码字面，P-18 口径——不 import 实现常量；
 *  字面缺失即抛红——摘声明类变异的红点路径：模块装载失败 = 文件红，断言不空转）。 */
function rulePx(rule: string, prop: string): number {
  const m = rule.match(new RegExp(`${prop.replace(/[-]/g, "\\-")}:\\s*[^;{}]*?(-?[\\d.]+)px`));
  if (!m) throw new Error(`${prop} 的 px 字面缺失（摘声明/回退即红；规则：${rule.slice(0, 80)}…）`);
  return parseFloat(m[1]);
}

/** 全源数值字面提取（token 定义/规则首现——同 P-18 口径）。 */
function sourcePx(pattern: RegExp, what: string): number {
  const m = css.match(pattern);
  if (!m) throw new Error(`${what} 源码字面缺失`);
  return parseFloat(m[1]);
}

/** padding 简写水平档提取（槽位映射：1 值=全侧 / 2 值=[垂直, 水平] / 3 值=[上, 水平, 下]；
 *  字面缺失/改档即抛红——摘声明类变异红点）。 */
function paddingH(rule: string, selector: string): number {
  const decl = rule.match(/padding:\s*([^;]+)/)?.[1] ?? "";
  const parts = decl.trim().split(/\s+/);
  if (parts.length === 0 || decl === "") {
    throw new Error(`${selector} padding 声明缺失（摘声明即红）`);
  }
  const hTok = parts.length >= 2 ? parts[1] : parts[0];
  const m = hTok.match(/^([\d.]+)px$/);
  if (!m) throw new Error(`${selector} padding 水平槽非 px 字面（${decl.trim()}）`);
  return parseFloat(m[1]);
}

// ---------- 源码字面链（②③ 算术的输入基元——全部自源码提取，期望值测试侧独立锚定） ----------

const inputArea = cssRule("#input-area");
const inputShell = cssRule(".input-shell");
const inputRule = cssRule("#input");
const messagesRule = cssRule("#messages");
const assistantBody = cssRule(".message-assistant .message-body");
const userBody = cssRule(".message-user .message-body");
const pillRule = cssRule("::-webkit-scrollbar");

/** 居中补偿量（composer.css #input-area 规则内局部 token）。 */
const COMP = rulePx(inputArea, "--sd-sb-center-comp");
/** 常驻滚动条宽（scrollbars.css 全局药丸 ::-webkit-scrollbar width——流内空间扣减量）。 */
const SB = rulePx(pillRule, "width");
/** 内容列单源宽（tokens.css --sd-chat-max）。 */
const CHAT_MAX = sourcePx(/--sd-chat-max:\s*([\d.]+)px/, "--sd-chat-max");
/** 悬浮卡让位 24px（#input-area width calc 字面——卡宽 = chat-max − 24）。 */
const CARD_TRIM = rulePx(inputArea, "width");
/** 输入卡内距（.input-shell padding 水平档 = 6px 字面）。 */
const SHELL_PAD = paddingH(inputShell, ".input-shell");
/** 输入域内距（#input padding var(--sd-space-xs) → tokens xs 档 4px）。 */
const INPUT_PAD = sourcePx(/--sd-space-xs:\s*([\d.]+)px/, "--sd-space-xs");
/** 消息区水平内距（#messages padding var(--sd-gap) → tokens 8px）。 */
const MESSAGES_PAD = sourcePx(/--sd-gap:\s*([\d.]+)px/, "--sd-gap");
/** 正文块水平内距（.message-assistant .message-body padding 0 14px 水平档）。 */
const BODY_PAD = paddingH(assistantBody, ".message-assistant .message-body");

/** P-18 测试侧判据字面（数字可 grep——与实现源码解耦，实现字面漂移即红）。 */
const TEST_EXPECTED_TEXT_W = 832; // Issue 212 任务书口径：三面文本有效宽同值 832px
const TEST_EXPECTED_INSET = 22; // Issue 212 口径：正文/输入两文本左缘自列缘 inset（=8+14=12+6+4）

// ---------- ① 中心重合 ≤1px（验收 1——算术断言） ----------

describe("Issue 212 ① 中心重合 ≤1px：left 基准补偿 ≡ 流内居中轴", () => {
  it("补偿形态锚：left = calc(50% − var(--sd-sb-center-comp))（bare 50% 回退锄——回退即居中基准回 ICB 全宽，错位复发）", () => {
    expect(inputArea).not.toBe("");
    expect(inputArea).toMatch(/left:\s*calc\(50%\s*-\s*var\(--sd-sb-center-comp\)\)/);
    expect(inputArea).not.toMatch(/left:\s*50%/);
    // 补偿量以规则内局部 token 承载（可 grep 单源概念——单点定义/单点消费断言见 ⑤）
    expect(inputArea).toMatch(/--sd-sb-center-comp:\s*3px/);
  });

  it("补偿量 = 滚动条宽之半（|comp − sb/2| ≤ 1px 验收字面 + 2×comp = 6px 药丸精确构造锚）", () => {
    // 计算链（CSS 口径算术——jsdom 无布局引擎）：
    //   卡中心 = left 解析值 + translateX(−50%)（平移相对卡自身宽，与 left 基准正交）
    //          = 50%·ICB宽 − comp；
    //   消息列流内居中轴 = #app-shell scrollbar-gutter:stable 常驻泳道内内容流中心
    //          = 50%·ICB宽 − sb/2（gutter 恒扣滚动条宽——stable 语义）。
    //   两轴差 = |comp − sb/2|（px 数值断言，非像素测量）。
    expect(Math.abs(COMP - SB / 2)).toBeLessThanOrEqual(1); // 验收 ① 字面（≤1px）
    expect(2 * COMP).toBe(SB); // 构造精确锚：3 = 6/2（补偿/药丸两字面任一漂移即红）
  });

  it("居中机制其余面零触碰：transform translateX(−50%) 双态在位 + 宽公式原值（#204 单源链不因 212 漂移）", () => {
    expect(inputArea).toMatch(/transform:\s*translate\(-50%,\s*12px\)\s*scale\(0\.985\)/);
    expect(cssRule("#input-area.entered")).toMatch(/transform:\s*translate\(-50%,\s*0\)/);
    expect(inputArea).toMatch(/width:\s*calc\(min\(100%,\s*var\(--sd-chat-max\)\)\s*-\s*24px\)/);
    expect(CARD_TRIM).toBe(24);
  });
});

// ---------- ② 三面文本有效宽同值 832px（验收 2——Issue 正文两式口径算术） ----------

describe("Issue 212 ② 三面文本有效宽同值 832px（正文两式口径——源码字面链算术）", () => {
  it("输入面：卡宽 − 卡内距 − 输入域内距 = 832（卡宽 = --sd-chat-max − 24；卡内距 = 6×2；输入域内距 = 4×2）", () => {
    expect(inputShell).toMatch(/padding:\s*6px 6px 0/); // 卡内距水平档字面锚（Issue #205 实测密度域）
    expect(inputRule).toMatch(/padding:\s*var\(--sd-space-xs\)\s+var\(--sd-space-xs\)/); // 输入域内距档锚
    const inputTextW = CHAT_MAX - CARD_TRIM - 2 * SHELL_PAD - 2 * INPUT_PAD; // 876−24−12−8
    expect(inputTextW).toBe(TEST_EXPECTED_TEXT_W);
  });

  it("正文面：内容列宽 − 消息区水平内距 − 正文块内距 = 832（列宽 = --sd-chat-max；消息区 = 8×2；正文块 = 14×2）", () => {
    expect(messagesRule).toMatch(/padding:\s*var\(--sd-gap\)/); // 消息区水平内距档锚
    expect(assistantBody).toMatch(/padding:\s*0\s+14px/); // 212 内距补课本体（摘除即红）
    const assistantTextW = CHAT_MAX - 2 * MESSAGES_PAD - 2 * BODY_PAD; // 876−16−28
    expect(assistantTextW).toBe(TEST_EXPECTED_TEXT_W);
  });

  it("两式同值 + 气泡面水平内距 14px 同口径（.message-user/.message-assistant 同字面——#D-10 内距补课口径）", () => {
    const inputTextW = CHAT_MAX - CARD_TRIM - 2 * SHELL_PAD - 2 * INPUT_PAD;
    const assistantTextW = CHAT_MAX - 2 * MESSAGES_PAD - 2 * BODY_PAD;
    expect(inputTextW).toBe(assistantTextW); // 验收 ② 同值断言（832 = 832）
    expect(userBody).toMatch(/padding:\s*10px 14px/); // 用户气泡内距原值（#70 密度字面）
    expect(paddingH(userBody, ".message-user .message-body")).toBe(BODY_PAD); // 气泡水平 14 = 正文水平 14（同口径）
  });
});

// ---------- ③ 展开态左缘同基 + 定宽内容自然收口（验收 3——算术 + 真实 CSS 夹具） ----------

describe("Issue 212 ③ 展开态左缘同基 + 定宽内容自然收口", () => {
  it("左缘同基（Issue 口径算术）：正文 inset（消息区 8 + 正文块 14）= 输入 inset（卡位差 12 + 卡内距 6 + 输入域 4）= 22", () => {
    // 计算链：① 修后卡中心 ≡ 列中心（验收 ①）→ 卡缘自列缘内收 = (列宽 − 卡宽)/2 = 24/2 = 12；
    //   正文文本左缘自列缘 inset = 消息区水平内距 + 正文块内距（Issue「列内收」口径）；
    //   输入文本左缘自列缘 inset = 卡位差 + 卡内距 + 输入域内距（Issue「卡内距」口径——
    //   1px 透明描边槽不计，口径注记见文件头）。两 inset 相等 = 展开态左缘对齐。
    const assistantInset = MESSAGES_PAD + BODY_PAD; // 8 + 14
    const inputInset = (CHAT_MAX - (CHAT_MAX - CARD_TRIM)) / 2 + SHELL_PAD + INPUT_PAD; // 12+6+4
    expect(assistantInset).toBe(TEST_EXPECTED_INSET);
    expect(inputInset).toBe(TEST_EXPECTED_INSET);
    expect(assistantInset).toBe(inputInset); // 验收 ③ 左缘对齐断言（22 = 22）
  });

  it("夹具（真实 styles.css 注入）：.message-assistant .message-body computed padding 14px×2 + width 100% + border-box", () => {
    const body = document.querySelector(".message-assistant .message-body") as HTMLElement;
    expect(body).not.toBeNull();
    const cs = getComputedStyle(body);
    // border-box（tokens.css * 全局）+ width:100% + padding → 盒宽不变、内容区两侧收口
    // 14px——展开态满宽子元素（pre 代码块/工具卡/md 表格）相对内容区自然收口（验收 ③）。
    expect(cs.boxSizing).toBe("border-box");
    expect(cs.width).toBe("100%");
    expect(cs.paddingLeft).toBe("14px");
    expect(cs.paddingRight).toBe("14px");
  });

  it("定宽子元素零逐元素改锚：pre 代码块/工具卡/md 表格规则原值在位（自然收口 = 声明级继承，无负 margin 等补丁面）", () => {
    expect(cssRule(".md pre.code-block")).toMatch(/padding:\s*var\(--sd-space-md\) 14px/);
    expect(cssRule(".toolcard")).toMatch(/border:\s*1px solid var\(--sd-border-subtle\)/);
    expect(cssRule(".md table")).toMatch(/width:\s*100%/);
    // 零补丁锄：正文域无负 margin 收口补丁（212 收口 = padding 机制，非 margin 技巧）
    expect(assistantBody).not.toMatch(/margin/);
  });
});

// ---------- ④ #207 常驻滚动条回归（验收 4——补偿前提面零触碰） ----------

describe("Issue 212 ④ #207 scrollbar-gutter:stable 回归（常驻滚动条空间语义零触碰）", () => {
  it("#app-shell 三件套原值：scrollbar-gutter:stable + overflow-y:auto + height:100vh（剥注释规则本体）", () => {
    const shell = cssRule("#app-shell");
    expect(shell).not.toBe("");
    expect(shell).toMatch(/scrollbar-gutter:\s*stable/); // 常驻滚动条空间（零宽度跳变——#207 域）
    expect(shell).toMatch(/overflow-y:\s*auto/); // 唯一滚动容器（#103 口径）
    expect(shell).toMatch(/height:\s*100vh/);
  });

  it("全局 6px 药丸原值在位（补偿量单源链——药丸宽漂移即 ① 精确锚红）", () => {
    expect(pillRule).not.toBe("");
    expect(pillRule).toMatch(/width:\s*6px/);
    expect(pillRule).toMatch(/height:\s*6px/);
  });
});

// ---------- ⑤ token 单源回归（验收 5——三面同源口径不变 + 新概念单源入册） ----------

describe("Issue 212 ⑤ token 单源回归（--sd-chat-max 三面同源不变 + --sd-sb-center-comp 单源入册）", () => {
  it("--sd-chat-max 单点定义 + 三面消费在位（消息列/头部 .content-col + 输入卡 + 会话弹层同公式）", () => {
    expect((css.match(/--sd-chat-max:\s*[\d.]+px/g) ?? []).length).toBe(1); // 单点定义（tokens.css）
    expect(cssRule(".content-col")).toMatch(/max-width:\s*var\(--sd-chat-max\)/); // 消息列/头部（同规则承载）
    expect(inputArea).toMatch(/width:\s*calc\(min\(100%,\s*var\(--sd-chat-max\)\)\s*-\s*24px\)/); // 输入卡
    expect(cssRule(".sessions-menu")).toMatch(/width:\s*calc\(min\(100%,\s*var\(--sd-chat-max\)\)\s*-\s*24px\)/); // 同公式域
  });

  it("--sd-sb-center-comp 单点定义单点消费（composer.css 模块内局部 token——写域定夺，tokens.css 零入册）", () => {
    expect((cssRules.match(/--sd-sb-center-comp:\s*3px/g) ?? []).length).toBe(1); // 单点定义
    expect((css.match(/var\(--sd-sb-center-comp\)/g) ?? []).length).toBe(1); // 单点消费（left calc）
    expect(read("webview/styles/tokens.css")).not.toContain("--sd-sb-center-comp"); // 不入 :root 全局面
    expect(read("webview/styles/composer.css")).toMatch(/--sd-sb-center-comp:\s*3px/); // 驻 composer 模块
  });
});

// ---------- 夹具装载（③ 用——真实 styles.css <style> 注入 + 消息列 DOM，layout-chain ② 同链） ----------

beforeAll(() => {
  const style = document.createElement("style");
  style.textContent = css; // 真实生成物注入（webview <link> 在 jsdom 不拉取——声明级联生效）
  document.head.appendChild(style);
  // 消息列链夹具（真实 DOM 形态：#messages > #messages-col.content-col > .message >
  // .message-body > 块级子；展开态满宽子 = pre 代码块 + 工具卡）
  const messages = document.createElement("main");
  messages.id = "messages";
  const col = document.createElement("div");
  col.id = "messages-col";
  col.className = "content-col";
  const msg = document.createElement("div");
  msg.className = "message message-assistant";
  const body = document.createElement("div");
  body.className = "message-body";
  const text = document.createElement("div");
  text.className = "blk blk-text";
  const md = document.createElement("div");
  md.className = "md";
  const pre = document.createElement("pre");
  pre.className = "code-block";
  pre.innerHTML = "<code>展开态满宽子</code>";
  md.appendChild(pre);
  text.appendChild(md);
  const tool = document.createElement("div");
  tool.className = "blk blk-toolcall";
  tool.innerHTML = '<div class="toolcard"><div class="toolcard-head"></div></div>';
  body.append(text, tool);
  msg.appendChild(body);
  col.appendChild(msg);
  messages.appendChild(col);
  document.body.appendChild(messages);
});
