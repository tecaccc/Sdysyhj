// Issue 207（批 P12·TASK-104）：全站滚动条药丸统一 + 转录悬停显形——断言面（Issue 验收 1~6）。
//   ① 全局药丸规则锚：全局（零前缀）::-webkit-scrollbar 6px 占宽 + 透明轨道 + inset 描边
//     （border 1px solid transparent + background-clip:padding-box）+ 全圆角 + thumb 三档色
//     （fg color-mix 26%→44%[hover]→58%[active]）——jsdom 无渲染，断言 = 规则源码锚；
//   ② 12 滚动面覆盖论证：全局选择器零元素前缀 = 逐面天然覆盖（语义论证入注释）——本簿
//     逐面断言 overflow auto/scroll（滚动面前提在位）+ 发现①互斥红线扫描（webkit 路线
//     激活的反向判据：scrollbar-width/color 非 auto 值按元素禁用 webkit 自定义）；
//   ③ 转录三态（#app-shell 类切换机制）：未悬停无 sb-show → mouseenter 加类 → mouseleave
//     摘类复隐（jsdom 事件驱动断言）+ 默认 thumb 透明/类下三档色规则锚；
//   ④ gutter 回归：#app-shell overflow-y:auto + scrollbar-gutter:stable 原值在位
//     （既有回归面新簿重锄——layout-chain-guard/inline-code-overflow/composer-float 三簿保持绿）；
//   ⑤ 原生按钮组不复现：::-webkit-scrollbar-button 显式归零规则锚（验收 6）；
//   ⑥ P11 残差②：进度行目标胶囊随 model_info 即时重聚（run_state starting 后 model_info
//     后达——refreshHeader 增 updateComposerRunVisuals 调用）。
// 三条技术发现防回潮锚（验收 5，TASK-101 实测入册——本簿注释即规范注记面）：
//   发现①（互斥红线）：Chromium 标准属性 scrollbar-width/color 非 auto 值按元素禁用
//     webkit 自定义滚动条——任何元素不得混设两路线。落法：scrollbar-width 仅驻
//     @supports not selector(::-webkit-scrollbar) 兜底分支（Chromium 恒假不入层叠）——
//     本簿 ② 扫描断言其唯一出现区（分支外零出现即互斥保持；分支外出现即回潮红）。
//   发现②（宿主 :hover 不重算）：webkit 伪元素样式不随宿主 :hover 状态重算——静默/显形
//     必须走类切换（纯 CSS :not(:hover) 负向规则失效）。
//   发现③（纯 CSS :hover 正向亦失效）：el:hover::-webkit-scrollbar-thumb 同样不重算
//     （TASK-101 §0 双实验双向失效）——JS 类切换 = 悬停显形唯一可行机制（Demo 实测加类
//     318 亮像素显形 / 摘类归零）。故本簿不测任何 :hover 联动 thumb 的纯 CSS 形态（该
//     形态机制性失效——防后人误走回头路）。
// 真机像素面（Issue 验收 2 三态亮像素扫描——TASK-097/101 实测方法）= MANUAL 项：jsdom 无
//   渲染引擎，本簿以类切换机制断言 + 规则锚承载（任务单留痕口径）。
// P-10 变异锚定（/tmp 备份→变异→build→定向跑→还原 sha256 核证，留痕任务单 §4）：
//   变异①「摘全局药丸」= scrollbars.css 删 ::-webkit-scrollbar 6px 规则 → ① 红；
//   变异②「摘 sb-show 接线」= composerLayout 删 mouseenter/leave 两行 → ③ 三态红；
//   变异③「摘 gutter」= headerMenus #app-shell 删 scrollbar-gutter → ④ 回归红。
// 挂载口径 = composer-float-batchP11 同链（真实 getHtml 模板 + 冻结入口源码直载 + rAF shim）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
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

  it("thumb 药丸本体：三档色 26%→44%[hover]→58%[active] + inset 描边（1px 透明边 + background-clip:padding-box）+ 全圆角", () => {
    const thumb = cssRule("::-webkit-scrollbar-thumb");
    expect(thumb, "全局 thumb 规则缺失").not.toBe("");
    expect(thumb).toMatch(/background:\s*color-mix\(in srgb, var\(--sd-fg\) 26%, transparent\)/);
    expect(thumb).toMatch(/border:\s*1px solid transparent/); // inset 描边（视觉宽 4px 居 6px 泳道内）
    expect(thumb).toMatch(/background-clip:\s*padding-box/);
    expect(thumb).toMatch(/border-radius:\s*999px/); // 全圆角（药丸）
    expect(cssRule("::-webkit-scrollbar-thumb:hover")).toMatch(
      /background:\s*color-mix\(in srgb, var\(--sd-fg\) 44%, transparent\)/,
    );
    expect(cssRule("::-webkit-scrollbar-thumb:active")).toMatch(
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

  it("【发现①互斥红线】scrollbar-width/color 唯一出现区 = Firefox 兜底分支（分支外零出现——Chromium webkit 路线全激活；分支内 thin 兜底在位）", () => {
    // Firefox 兜底分支在位（@supports not selector(::-webkit-scrollbar)——Chromium 恒假
    // 不入层叠，Firefox 走标准 thin；分支内外按环境互斥 = 发现①的工程落法）。
    const supports = css.match(/@supports not selector\(::-webkit-scrollbar\)\s*\{[^}]*\{[^}]*\}[^}]*\}/) ?? [""];
    expect(supports[0], "Firefox 兜底 @supports 分支缺失").not.toBe("");
    expect(supports[0]).toMatch(/scrollbar-width:\s*thin/);
    // 分支外零 scrollbar-width/scrollbar-color 出现（发现①：非 auto 值按元素禁用 webkit
    // 自定义——任何元素混设两路线即红）。扫描面 = 剥注释后全文减兜底分支体。
    const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(supports[0], "");
    expect(stripped).not.toMatch(/scrollbar-width\s*:/);
    expect(stripped).not.toMatch(/scrollbar-color\s*:/);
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
      expect(src, `${name} 不得含 scrollbar-width（单驻 scrollbars.css 兜底分支）`).not.toContain("scrollbar-width");
      expect(src, `${name} 不得含 scrollbar-color（单驻 scrollbars.css 兜底分支）`).not.toContain("scrollbar-color");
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

describe("Issue 207 ③ 转录区悬停显形三态（#app-shell 类切换——发现②③唯一可行机制）", () => {
  it("规则锚：默认 thumb 透明（隐身）→ sb-show 类下三档色（26%/44%[hover]/58%[active]）——纯 CSS :hover 形态零存在（发现③防回潮）", () => {
    expect(cssRule("#app-shell::-webkit-scrollbar-thumb")).toMatch(/background:\s*transparent/);
    expect(cssRule("#app-shell.sb-show::-webkit-scrollbar-thumb")).toMatch(
      /background:\s*color-mix\(in srgb, var\(--sd-fg\) 26%, transparent\)/,
    );
    expect(cssRule("#app-shell.sb-show::-webkit-scrollbar-thumb:hover")).toMatch(
      /background:\s*color-mix\(in srgb, var\(--sd-fg\) 44%, transparent\)/,
    );
    expect(cssRule("#app-shell.sb-show::-webkit-scrollbar-thumb:active")).toMatch(
      /background:\s*color-mix\(in srgb, var\(--sd-fg\) 58%, transparent\)/,
    );
    // 发现②③防回潮锄：规则面不得出现宿主 :hover 直联 thumb 伪元素的形态（该机制双向
    // 失效——TASK-101 §0 双实验入册；规则面出现 = 后人误走回头路即红；注释面的机制
    // 注记性提及不计——剥注释口径）。
    expect(cssRules).not.toMatch(/:hover\s*::-webkit-scrollbar-thumb/);
  });

  it("三态机制断言（事件驱动）：未悬停无 sb-show → mouseenter 加类（显形）→ mouseleave 摘类（复隐）", () => {
    const shell = appShell();
    // 状态一：未悬停——无 sb-show（thumb 规则透明侧）。
    expect(shell.classList.contains("sb-show")).toBe(false);
    // 状态二：mouseenter → 加 sb-show（类变更触发滚动条部件重算——显形）。
    shell.dispatchEvent(new MouseEvent("mouseenter"));
    expect(shell.classList.contains("sb-show")).toBe(true);
    // 状态三：mouseleave → 摘 sb-show（复隐）。
    shell.dispatchEvent(new MouseEvent("mouseleave"));
    expect(shell.classList.contains("sb-show")).toBe(false);
  });

  it("接线源锚：composerLayout（转录滚动 UX 同域——跳底钮先例）持 mouseenter/mouseleave 切类接线", () => {
    const src = read("webview/main/composerLayout.ts");
    expect(src).toMatch(/mouseenter/);
    expect(src).toMatch(/mouseleave/);
    expect(src).toMatch(/classList\.add\("sb-show"\)/);
    expect(src).toMatch(/classList\.remove\("sb-show"\)/);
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
