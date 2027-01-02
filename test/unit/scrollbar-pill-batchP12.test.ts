// Issue 207（批 P12·TASK-104）：全站滚动条药丸统一 + 转录显形——断言面（Issue 验收 1~6）。
// 【批 P21 重锚（Issue 224/TASK-114——双轨 + 滚动活动显形）】本簿随口径演进改锚（既有
//   族零回退改锚留痕）：① thumb 默认透明 + 三档色移 .sb-show 类下（12 面静止隐身——
//   P12 常显形态退役，#app-shell 专属隐身规则升全局）；② 发现①互斥红线双轨重释（标准
//   属性升全局 * 基座，@supports not 兜底分支退役——环境实证用户 webkit 伪元素不渲染，
//   Pendant 双轨参照）；③ 三态触发源换轨：悬停 → 滚动活动（document 级 scroll capture +
//   共享 idle 定时器——悬停未滚动不加类 = 防回潮红锚；sb-show 类名沿用，语义随触发源
//   换轨）；④⑤ 形态面/残差面零触碰。双轨/触发行为全量断言 = scrollbar-dualroute-
//   batchP21 新簿（本簿保持 P12 形态族 + 机制注记防回潮载体）。
//   ① 全局药丸规则锚：全局（零前缀）::-webkit-scrollbar 6px 占宽 + 透明轨道 + inset 描边
//     （border 1px solid transparent + background-clip:padding-box）+ 全圆角 + thumb 三档色
//     （fg color-mix 26%→44%[hover]→58%[active]）——jsdom 无渲染，断言 = 规则源码锚；
//   ② 12 滚动面覆盖论证：全局选择器零元素前缀 = 逐面天然覆盖（语义论证入注释）——本簿
//     逐面断言 overflow auto/scroll（滚动面前提在位）+ 发现①互斥红线双轨重锚（标准
//     属性基座 + webkit 规则按环境路由——详见下）；
//   ③ 转录三态（#app-shell 类切换机制）【批 P21 触发源换轨】：静止无 sb-show → 滚动事件
//     加类（document 级 capture）→ 静止 ~400ms 摘类复隐（jsdom 事件 + fake timers 驱动断言）
//     + 默认 thumb 透明/类下三档色规则锚 + 悬停未滚动不加类（#207 悬停口径废止锄）；
//   ④ gutter 回归：#app-shell overflow-y:auto + scrollbar-gutter:stable 原值在位
//     （既有回归面新簿重锄——layout-chain-guard/inline-code-overflow/composer-float 三簿保持绿）；
//   ⑤ 原生按钮组不复现：::-webkit-scrollbar-button 显式归零规则锚（验收 6）；
//   ⑥ P11 残差②：进度行目标胶囊随 model_info 即时重聚（run_state starting 后 model_info
//     后达——refreshHeader 增 updateComposerRunVisuals 调用）。
// 三条技术发现防回潮锚（验收 5，TASK-101 实测入册——本簿注释即规范注记面；批 P21
//   发现①随双轨重构重释，发现②③机制面零演进）：
//   发现①（互斥红线·批 P21 双轨重释）：Chromium 标准属性 scrollbar-width/color 非 auto
//     值按元素禁用 webkit 自定义滚动条——原 P12 落法（scrollbar-width 仅驻 @supports not
//     分支保 Chromium webkit 激活）随 Issue 224 环境实证退役（用户桌面 webview webkit
//     伪元素不渲染而标准属性有效——Pendant 双轨参照实测）：标准属性升全局 * 基座，互斥
//     重释为按环境正向路由（Chromium 标准轨接管 webkit 失活——形态退 thin 为环境差异
//     接受面；Safari 类引擎标准属性不解析 → webkit 药丸路线接管）；@supports not 兜底
//     分支退役（Firefox 由全局基座直覆盖）。
//   发现②（宿主 :hover 不重算）：webkit 伪元素样式不随宿主 :hover 状态重算——静默/显形
//     必须走类切换（纯 CSS :not(:hover) 负向规则失效）。
//   发现③（纯 CSS :hover 正向亦失效）：el:hover::-webkit-scrollbar-thumb 同样不重算
//     （TASK-101 §0 双实验双向失效）——JS 类切换 = 悬停显形唯一可行机制（Demo 实测加类
//     318 亮像素显形 / 摘类归零）。故本簿不测任何 :hover 联动 thumb 的纯 CSS 形态（该
//     形态机制性失效——防后人误走回头路）。
// 真机像素面（Issue 验收 2 三态亮像素扫描——TASK-097/101 实测方法）= MANUAL 项：jsdom 无
//   渲染引擎，本簿以类切换机制断言 + 规则锚承载（任务单留痕口径）。
// P-10 变异锚定（/tmp 备份→变异→build→定向跑红→还原 sha256 核证，留痕任务单 §4；
//   批 P21 变异计划重锚——见 scrollbar-dualroute-batchP21 头注三向）：
//   变异①「摘全局药丸」= scrollbars.css 删 ::-webkit-scrollbar 6px 规则 → ① 红；
//   变异②「摘 sb-show 类切换接线」= composerLayout 删 document scroll capture 监听
//   （批 P21 前为 mouseenter/leave 两行）→ ③ 三态红；
//   变异③「摘 gutter」= headerMenus #app-shell 删 scrollbar-gutter → ④ 回归红。
// 挂载口径 = composer-float-batchP11 同链（真实 getHtml 模板 + 冻结入口源码直载 + rAF shim）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";

function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");
const css = read("webview/styles/styles.css");
/** 剥注释（判据面 = 规则本体——注释中的字面量提及不计；layout-chain-guard 同口径：
 *  本簿防回潮锄扫描注释面时，模块头对发现②③的注记性提及（含被禁形态的文档化引用）
 *  不得误伤）。 */
const stripComments = (text: string): string => text.replace(/\/\*[\s\S]*?\*\//g, "");
const cssRules = stripComments(css);

/** 提取单条 CSS 规则块（选择器声明域；判据面 = 剥注释后规则本体——注释性提及不计，
 *  layout-chain-guard 同口径：本簿 ④ gutter 锚曾验证注释面误伤[块内注释含
 *  scrollbar-gutter:stable 字面——规则删而注释存时假绿]，故全簿统一剥注释面）。 */
function cssRule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = cssRules.match(new RegExp(`${escaped}\\s*\\{[^}]*\\}`));
  return m ? m[0] : "";
}

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-scrollbar-p12-"));
let panel: ChatPanel | null = null;

beforeAll(async () => {
  const fakeWebview = {
    cspSource: "https://test.vscode-cdn.net",
    asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
    options: {},
    html: "",
    postMessage: (): Promise<boolean> => Promise.resolve(true),
    onDidReceiveMessage: (): { dispose(): void } => ({ dispose(): void {} }),
  };
  const bridge = { onAny: (): (() => void) => () => {} } as unknown as PiBridge;
  panel = new ChatPanel(
    { extensionUri: { fsPath: workDir, path: workDir } } as never,
    bridge,
    new MemoryLogger(),
    (): SdysyhjConfig => ({ ...DEFAULT_CONFIG }),
    workDir,
    false,
    undefined,
    () => null
  );
  panel.resolveWebviewView({ webview: fakeWebview } as never);
  const bodyHtml = fakeWebview.html
    .slice(fakeWebview.html.indexOf("<body"), fakeWebview.html.indexOf("</body>"))
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/^<body[^>]*>/, "");
  document.body.innerHTML = bodyHtml;
  (window as unknown as Record<string, unknown>).requestAnimationFrame = (cb: (t: number) => void) =>
    setTimeout(() => cb(Date.now()), 0);
  (window as unknown as Record<string, unknown>).acquireVsCodeApi = () => ({
    postMessage: (): void => {},
    getState: (): undefined => undefined,
    setState: (): void => {},
  });
  await import("../../webview/main");
});

afterAll(() => {
  panel?.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

const appShell = (): HTMLElement => document.getElementById("app-shell") as HTMLElement;

/** 12 滚动面清单（Issue 207 审计表逐面——本簿覆盖论证的滚动面前提断言面）。 */
const SCROLL_SURFACES: Array<[string, string]> = [
  ["#app-shell", "overflow-y:\\s*auto"], // 转录主容器（103 唯一滚动容器）
  ["#input", "overflow-y:\\s*auto"], // 输入框 textarea
  [".cmd-menu", "overflow-y:\\s*auto"], // 命令补全弹层
  [".model-menu", "overflow-y:\\s*auto"], // 模型菜单弹层
  [".sessions-menu", "overflow-y:\\s*auto"], // 会话列表弹层
  [".thinking-text", "overflow-y:\\s*auto"], // 思考块正文（320px 上限内滚）
  [".toolcard-diff", "overflow-x:\\s*auto"], // diff 域
  ["pre code.hljs", "overflow-x:\\s*auto"], // 代码块
  [".shell-result-output", "overflow-x:\\s*auto"], // shell 直通输出
  ["#errors", "overflow-y:\\s*auto"], // 错误容器
];

// ---------- ① 全局药丸规则锚（验收 1/3/6——规则源码锚） ----------

describe("Issue 207 ① 全局药丸（6px + 透明轨道 + inset 描边 + 全圆角 + 三档色）", () => {
  it("全局 ::-webkit-scrollbar（零元素前缀）6px 双轴占宽——药丸宽度单源", () => {
    const rule = cssRule("::-webkit-scrollbar");
    expect(rule, "全局 ::-webkit-scrollbar 规则缺失").not.toBe("");
    // 零前缀语义论证：规则选择器恰为全局伪元素（非 #id/.class 前缀形态）——对仓内全部
    // 滚动面（12 面逐面前提见 ②）无一例外生效；6px = y 轴 width / x 轴 height 双轴同源。
    expect(rule).toMatch(/^::-webkit-scrollbar\s*\{/);
    expect(rule).toMatch(/width:\s*6px/);
    expect(rule).toMatch(/height:\s*6px/);
  });

  it("透明轨道 + corner 透明（药丸浮空观感——双轴交汇零脏块）", () => {
    expect(cssRule("::-webkit-scrollbar-track")).toMatch(/background:\s*transparent/);
    expect(cssRule("::-webkit-scrollbar-corner")).toMatch(/background:\s*transparent/);
  });

  it("thumb 药丸本体【批 P21 重锚】：默认透明（静止隐身——12 面）+ .sb-show 类下三档色 26%→44%[hover]→58%[active] + inset 描边（1px 透明边 + background-clip:padding-box）+ 全圆角", () => {
    const thumb = cssRule("::-webkit-scrollbar-thumb");
    expect(thumb, "全局 thumb 规则缺失").not.toBe("");
    expect(thumb).toMatch(/background:\s*transparent/); // 批 P21：默认透明（静止隐身——Issue 224 口径 1）
    expect(thumb).toMatch(/border:\s*1px solid transparent/); // inset 描边（视觉宽 4px 居 6px 泳道内）
    expect(thumb).toMatch(/background-clip:\s*padding-box/);
    expect(thumb).toMatch(/border-radius:\s*999px/); // 全圆角（药丸）
    expect(cssRule(".sb-show::-webkit-scrollbar-thumb")).toMatch(
      /background:\s*color-mix\(in srgb, var\(--sd-fg\) 26%, transparent\)/,
    );
    expect(cssRule(".sb-show::-webkit-scrollbar-thumb:hover")).toMatch(
      /background:\s*color-mix\(in srgb, var\(--sd-fg\) 44%, transparent\)/,
    );
    expect(cssRule(".sb-show::-webkit-scrollbar-thumb:active")).toMatch(
      /background:\s*color-mix\(in srgb, var\(--sd-fg\) 58%, transparent\)/,
    );
  });

  it("【验收 6】原生按钮组淘汰锄：::-webkit-scrollbar-button 显式归零（display:none + 零占位——「带上下箭头的框」不复现的规则锚）", () => {
    const button = cssRule("::-webkit-scrollbar-button");
    expect(button, "button 部件归零规则缺失").not.toBe("");
    expect(button).toMatch(/display:\s*none/);
    expect(button).toMatch(/width:\s*0/);
    expect(button).toMatch(/height:\s*0/);
  });
});

// ---------- ② 12 滚动面覆盖论证 + 发现①互斥红线（验收 1/5） ----------

describe("Issue 207 ② 12 滚动面覆盖论证（全局选择器语义 + 逐面滚动前提 + 互斥红线扫描）", () => {
  it("逐面滚动前提在位：10 个独立选择器规则均含 overflow auto（工具卡 args/output 共享组块另锄）", () => {
    for (const [selector, overflow] of SCROLL_SURFACES) {
      const rule = cssRule(selector);
      expect(rule, `${selector} 规则缺失（滚动面前提断裂）`).not.toBe("");
      expect(rule, `${selector} 应含 ${overflow}（滚动面前提）`).toMatch(new RegExp(overflow));
    }
    // .toolcard-args/.toolcard-output 无独立规则（共享选择器组块 = mono 代码面基底）——组块锚：
    const group = cssRules.match(/\.thinking-text,\s*\.toolcard-args,\s*\.toolcard-output\s*\{[^}]*\}/) ?? [""];
    expect(group[0], ".thinking-text/.toolcard-args/.toolcard-output 共享组块缺失").not.toBe("");
    expect(group[0]).toMatch(/overflow-x:\s*auto/);
  });

  it("【发现①互斥红线·批 P21 双轨重锚】标准属性升全局 * 基座（thin + 透明对）——scrollbar-width/color 单驻 scrollbars.css 基座与 .sb-show 类切换；@supports not 兜底分支退役（分支零存在锄）", () => {
    // 双轨版互斥重释（Issue 224 修法 1/2 + 任务单 §2 定夺留痕）：原 P12 落法（scrollbar-
    // width 仅驻 @supports not 分支保 Chromium webkit 激活）随环境实证退役——用户桌面
    // webview webkit 伪元素不渲染而标准属性有效（Pendant 1.10.0 双轨参照实测），标准属性
    // 升全局基座；Chromium 下两路线同设按互斥由标准路线接管（形态退 thin = 环境差异
    // 接受面）；Safari 类引擎标准属性不解析 → webkit 药丸路线接管。@supports not 分支
    // 语义被基座吸收（Firefox 由全局 * 直覆盖——分支存在即回潮红）。
    const starRules = cssRules.match(/\*\s*\{[^}]*\}/g) ?? [];
    const base = starRules.find((r) => r.includes("scrollbar-width")) ?? "";
    expect(base, "全局 * 标准基座规则缺失").not.toBe("");
    expect(base).toMatch(/scrollbar-width:\s*thin/);
    expect(base).toMatch(/scrollbar-color:\s*transparent transparent/);
    expect(cssRule(".sb-show")).toMatch(/scrollbar-color:\s*var\(--sd-scrollbar-thumb\) transparent/);
    expect(cssRules).not.toMatch(/@supports not selector\(::-webkit-scrollbar\)/);
    // 标准属性与 webkit 规则均单驻 scrollbars.css 跨切模块（其余 11 模块零 scrollbar
    // 规则——下条单驻守卫锄；两路线同设非混设红绿——按环境路由为正向机制，重释留痕）。
  });

  it("【单驻守卫】滚动条规则单驻 scrollbars.css 跨切模块——其余 11 模块零 scrollbar 规则（逐模块改形态回潮即红）", () => {
    const modules = [
      "tokens.css", "messages.css", "composer.css", "composerInteractions.css",
      "syntaxTheme.css", "toolcardsTyped.css", "headerMenus.css", "shellPassthrough.css",
      "settingsScreen.css", "visualPolish.css", "inputFace.css",
    ];
    for (const name of modules) {
      const src = read(`webview/styles/${name}`);
      expect(src, `${name} 不得含 ::-webkit-scrollbar（单驻 scrollbars.css）`).not.toContain("::-webkit-scrollbar");
      expect(src, `${name} 不得含 scrollbar-width（单驻 scrollbars.css 标准基座）`).not.toContain("scrollbar-width");
      expect(src, `${name} 不得含 scrollbar-color（单驻 scrollbars.css 标准基座）`).not.toContain("scrollbar-color");
    }
    // 跨切模块本体在位（模块被摘除即红——拼接面另由 split-guard ④ 锚）。
    const scrollers = read("webview/styles/scrollbars.css");
    expect(scrollers).toContain("::-webkit-scrollbar {");
    // 三发现注记锚在模块头（防回潮——摘注即红）。
    expect(scrollers).toContain("发现①");
    expect(scrollers).toContain("发现②");
    expect(scrollers).toContain("发现③");
  });
});

// ---------- ③ 转录三态类切换机制（验收 2/3——jsdom 事件驱动） ----------

describe("Issue 207 ③ 转录区显形三态【批 P21 触发源换轨：滚动活动触发——sb-show 类切换】", () => {
  it("规则锚【批 P21 重锚】：默认 thumb 透明（12 面静止隐身）→ .sb-show 类下三档色（26%/44%[hover]/58%[active]）——纯 CSS :hover 形态零存在（发现③防回潮）", () => {
    expect(cssRule("::-webkit-scrollbar-thumb")).toMatch(/background:\s*transparent/); // #app-shell 专属隐身规则退役，默认透明升全局
    expect(cssRule(".sb-show::-webkit-scrollbar-thumb")).toMatch(
      /background:\s*color-mix\(in srgb, var\(--sd-fg\) 26%, transparent\)/,
    );
    expect(cssRule(".sb-show::-webkit-scrollbar-thumb:hover")).toMatch(
      /background:\s*color-mix\(in srgb, var\(--sd-fg\) 44%, transparent\)/,
    );
    expect(cssRule(".sb-show::-webkit-scrollbar-thumb:active")).toMatch(
      /background:\s*color-mix\(in srgb, var\(--sd-fg\) 58%, transparent\)/,
    );
    // 发现②③防回潮锄：规则面不得出现宿主 :hover 直联 thumb 伪元素的形态（该机制双向
    // 失效——TASK-101 §0 双实验入册；规则面出现 = 后人误走回头路即红；注释面的机制
    // 注记性提及不计——剥注释口径）。
    expect(cssRules).not.toMatch(/:hover\s*::-webkit-scrollbar-thumb/);
  });

  it("三态机制断言（事件驱动 + fake timers；批 P21 触发源换轨）：静止无 sb-show → 悬停未滚动不加类（#207 悬停口径废止锄）→ 滚动事件加类（显形）→ 静止 ~400ms 摘类（复隐）", () => {
    vi.useFakeTimers();
    const shell = appShell();
    // 状态一：静止——无 sb-show（thumb 规则透明侧）。
    expect(shell.classList.contains("sb-show")).toBe(false);
    // 状态二【批 P21 换轨】：悬停未滚动——不加类（滚动活动显形口径：静止含悬停不可见；
    // 旧悬停显形形态在此即红——防回潮红锚）。
    shell.dispatchEvent(new MouseEvent("mouseenter"));
    expect(shell.classList.contains("sb-show")).toBe(false);
    // 状态三：滚动事件（document 级 capture 通道——scroll 不冒泡）→ 加 sb-show（类变更
    // 触发滚动条部件重算——显形）。
    shell.dispatchEvent(new Event("scroll"));
    expect(shell.classList.contains("sb-show")).toBe(true);
    // 状态四：静止 ~400ms（共享 idle 定时器）→ 摘 sb-show（复隐）。
    vi.advanceTimersByTime(400);
    expect(shell.classList.contains("sb-show")).toBe(false);
    vi.useRealTimers();
  });

  it("接线源锚【批 P21 重锚】：composerLayout（转录滚动 UX 同域——跳底钮先例）持 document 级 scroll capture 类切换接线；悬停 mouseenter/mouseleave 接线零存在（退役锄）", () => {
    const src = stripComments(read("webview/main/composerLayout.ts"));
    expect(src).toMatch(/document\.addEventListener\(\s*"scroll"/); // 12 面统一接管（scroll 不冒泡可捕获）
    expect(src).toMatch(/capture:\s*true/);
    expect(src).toMatch(/classList\.add\("sb-show"\)/);
    expect(src).toMatch(/classList\.remove\("sb-show"\)/);
    expect(src).not.toMatch(/mouseenter/); // 批 P21：悬停接线退役（#207 评审期口径废止——触发源回退即红）
    expect(src).not.toMatch(/mouseleave/);
  });
});

// ---------- ④ gutter 回归（验收 4——#204 弹层常驻空间/文本列零跳变口径零改动） ----------

describe("Issue 207 ④ scrollbar-gutter:stable 语义回归（既有口径零改动 + 跨切模块零 gutter 面）", () => {
  it("#app-shell overflow-y:auto + scrollbar-gutter:stable 原值在位（唯一滚动容器口径不动）", () => {
    const rule = cssRule("#app-shell");
    expect(rule, "#app-shell 规则应在位").not.toBe("");
    expect(rule).toMatch(/overflow-y:\s*auto/);
    expect(rule).toMatch(/scrollbar-gutter:\s*stable/);
  });

  it("跨切模块零 scrollbar-gutter 声明（规则面——gutter 语义仍单驻既有模块；本批零扰动锄）", () => {
    expect(stripComments(read("webview/styles/scrollbars.css"))).not.toContain("scrollbar-gutter");
  });
});

// ---------- ⑤ P11 残差②收口：进度行目标胶囊即时重聚（事件驱动） ----------

describe("Issue 207 ⑤ 残差② 目标胶囊弱时效收口（model_info 运行中后达 → 即时重聚）", () => {
  it("run_state starting（胶囊隐——无模型）→ model_info 后达 → 胶囊即时显形模型名（不等下一 run_state）", () => {
    window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state: "starting" } }));
    const row = document.getElementById("composer-progress-row") as HTMLElement;
    const goal = document.getElementById("composer-progress-goal") as HTMLElement;
    expect(row.hidden).toBe(false); // 运行态进度行显形（204 既有面保持）
    expect(goal.hidden).toBe(true); // 胶囊隐（当前模型空——弱时效起点态）
    // model_info 后达（运行首帧前）：胶囊应即时重聚（本批收口面——修复前红）。
    window.dispatchEvent(
      new MessageEvent("message", { data: { kind: "model_info", model: "prov/echo-x", thinkingLevel: "", sessionName: "残差验证会话" } }),
    );
    expect(goal.textContent).toBe("prov/echo-x");
    expect(goal.hidden).toBe(false);
    // 复位（回归态零泄漏到后续簿内断言）。
    window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state: "idle" } }));
    expect(row.hidden).toBe(true);
  });
});
