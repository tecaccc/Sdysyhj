// Issue 224（批 P21·TASK-114）：滚动条双轨化 + 滚动活动显形——断言面（Issue 验收 1~4）。
//   ① 标准轨基座（computed 样式矩阵——jsdom 真实 styles.css 注入 + getComputedStyle）：
//     全局 scrollbar-width = thin（无箭头无框基线——12 面逐面 + 无关元素）+ 默认
//     scrollbar-color = 透明对（静止隐身）+ sb-show 类下主题色对（显形）→ 摘类复隐
//     （标准属性随状态实时重算——Pendant :not(:hover) 静默先例实证口径）；@supports not
//     兜底分支退役锄（标准轨升全局基座——分支语义被吸收；@supports 包裹回潮即红）；
//   ② 主题色档：--sd-scrollbar-thumb 三板块（:root 浅档 / body.vscode-dark 深档 /
//     body.vscode-high-contrast 提亮档）——static 派生色 + CSS 变量间接定夺（色值不写
//     color-mix：scrollbar-color 支持先于 color-mix 的引擎色值解析失败即弃 → auto 原生
//     色常显，静止隐藏口径破——任务单 §2 留痕）；body 主题类切换实时重算（jsdom 联动）；
//   ③ webkit 轨同步（规则锚）：默认 thumb 透明 → .sb-show 类下三档色（26% → 44%[hover]
//     → 58%[active]）——与标准轨同 sb-show 单类源（类切换双轨同改锄——变异②摘任一轨
//     即红）；纯 CSS :hover 直联 thumb 形态零存在（发现③防回潮，双簿同锄）；
//   ④ 滚动活动触发（行为——jsdom 事件驱动 + fake timers）：静止（含悬停未滚动）不可见 /
//     滚动中显形 / 停止 ~400ms 隐藏（共享 idle 定时器单源 + 目标面类切换单源——12 滚动面
//     经 document 级 scroll capture 统一接管，scroll 事件不冒泡可捕获）。
// 红先留痕（开工先跑红，任务单 §0）：①默认 scrollbar-color 透明对（修前零基座）+
//   sb-show 类下非透明（修前无类规则）+ 兜底分支退役（修前分支在位）+ ③④ scroll 触发
//   行为族（修前 mouseenter 显形——悬停未滚动断言先红）。注：scrollbar-width = thin 在
//   jsdom 修前经 @supports 兜底分支已计算为 thin（jsdom 判 @supports not selector 为真
//   ——亲证），故宽面断言为回归/变异锚（变异①摘基座即红）而非红先锚——宽度红先面由
//   兜底分支退役锄 + 透明对断言承载，如实留痕。
// sb-show 语义（批 P21 触发源换轨留痕）：类名沿用 P12（断言改锚非改名——语义自「悬停
//   显形」演进为「滚动活动显形」：scroll capture 加类 / 共享 idle 摘类；#207 评审期悬停
//   口径废止，演进链见工程札记 002 §3）。
// 挂载口径 = scrollbar-pill-batchP12 同链（真实 getHtml 模板 + 冻结入口源码直载 + rAF
//   shim）+ inline-code-overflow styles.css 注入先例（jsdom 不自动载入外部样式表——注入
//   后 getComputedStyle 解析 CSSOM，标准属性断言可达计算面）。
// P-10 变异锚定（/tmp 备份→变异→build→定向跑红→还原 sha256 核证，留痕任务单 §4）：
//   变异①「摘标准基座」= scrollbars.css 删 * 基座规则 → ① 红（thin + 透明对）；
//   变异②「摘类切换双轨之一」= 删 .sb-show 标准轨规则（webkit 轨保）→ ① 类下非透明红
//     （轨同步断裂——另一轨单独摘除同理）；
//   变异③「触发源回退悬停」= composerLayout scroll capture 换回 mouseenter/leave →
//     ④ 悬停未滚动断言红 + 滚动显形断言红。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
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
/** 剥注释（判据面 = 规则本体——注释中的字面量提及不计；scrollbar-pill 同口径）。 */
const stripComments = (text: string): string => text.replace(/\/\*[\s\S]*?\*\//g, "");
const cssRules = stripComments(css);

/** 提取单条 CSS 规则块（选择器首次出现即目标规则；scrollbar-pill 同口径）。 */
function cssRule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = cssRules.match(new RegExp(`${escaped}\\s*\\{[^}]*\\}`));
  return m ? m[0] : "";
}

/** 全局 * 规则族中含指定声明的块（tokens.css 的 * { box-sizing } 在拼接首——* 选择器
 *  首次出现锚不可用，按声明内容定位标准基座块）。 */
function starRuleWith(fragment: string): string {
  const rules = cssRules.match(/\*\s*\{[^}]*\}/g) ?? [];
  return rules.find((r) => r.includes(fragment)) ?? "";
}

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-scrollbar-p21-"));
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
  // styles.css 注入（inline-code-overflow 先例——jsdom 不载入外部样式表；注入后
  // getComputedStyle 解析 CSSOM，scrollbar-width/color 标准属性可达计算面）。
  const styleEl = document.createElement("style");
  styleEl.textContent = cssRules;
  document.head.appendChild(styleEl);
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

/** 12 滚动面清单（Issue 207 审计表逐面——Issue 224 范围口径：全 12 面统一）。 */
const SURFACES: string[] = [
  "#app-shell", // 转录主容器（103 唯一滚动容器）
  "#input", // 输入框 textarea
  ".cmd-menu", // 命令补全弹层
  ".model-menu", // 模型菜单弹层
  ".sessions-menu", // 会话列表弹层
  ".thinking-text", // 思考块正文（320px 上限内滚）
  ".toolcard-args", // 工具卡参数域
  ".toolcard-output", // 工具卡输出域
  ".toolcard-diff", // diff 域
  "pre code.hljs", // 代码块
  ".shell-result-output", // shell 直通输出
  "#errors", // 错误容器
];

/** 滚动面元素解析：真实模板节点优先（装载期在位面）；未在位面以同 selector 合成节点
 *  代（选择器匹配语义 = CSS 断言不受 DOM 来源影响——CSSOM 求值仅看选择器命中）。 */
function surfaceEl(selector: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(selector);
  if (found) return found;
  let el: HTMLElement;
  if (selector === "pre code.hljs") {
    const pre = document.createElement("pre");
    el = document.createElement("code");
    el.className = "hljs";
    pre.appendChild(el);
    document.body.appendChild(pre);
  } else if (selector.startsWith("#")) {
    el = document.createElement("div");
    el.id = selector.slice(1);
    document.body.appendChild(el);
  } else {
    el = document.createElement("div");
    el.className = selector.replace(/\./g, "");
    document.body.appendChild(el);
  }
  return el;
}

// ---------- ① 标准轨基座（computed 样式矩阵 + 基座规则锚 + 兜底分支退役锄） ----------

describe("Issue 224 ① 标准属性基座（全局 thin + 透明对默认 + sb-show 类下主题色对）", () => {
  it("基座规则锚：* { scrollbar-width: thin; scrollbar-color: transparent transparent } + .sb-show { scrollbar-color: var(--sd-scrollbar-thumb) transparent }（变异①摘基座即红）", () => {
    const base = starRuleWith("scrollbar-width");
    expect(base, "全局 * 标准基座规则缺失").not.toBe("");
    expect(base).toMatch(/scrollbar-width:\s*thin/);
    expect(base).toMatch(/scrollbar-color:\s*transparent transparent/); // 静止隐身（显形走类切换）
    expect(cssRule(".sb-show")).toMatch(/scrollbar-color:\s*var\(--sd-scrollbar-thumb\) transparent/);
  });

  it("全局 thin（无箭头无框基线——Issue 验收 2）：12 滚动面逐面 + 无关元素 scrollbar-width = thin 非 auto", () => {
    for (const sel of SURFACES) {
      expect(getComputedStyle(surfaceEl(sel)).getPropertyValue("scrollbar-width"), `${sel} 应为 thin`).toBe("thin");
    }
    const plain = document.createElement("div");
    document.body.appendChild(plain);
    expect(getComputedStyle(plain).getPropertyValue("scrollbar-width")).toBe("thin"); // 全局 * 语义（零前缀）
  });

  it("12 面默认 scrollbar-color = 透明对（静止隐身——Issue 验收 1 静止态；红先锚：修前无基座）", () => {
    for (const sel of SURFACES) {
      expect(
        getComputedStyle(surfaceEl(sel)).getPropertyValue("scrollbar-color"),
        `${sel} 默认应为透明对`,
      ).toBe("rgba(0, 0, 0, 0) rgba(0, 0, 0, 0)");
    }
  });

  it("sb-show 类下 scrollbar-color 首色非透明（浅主题默认档）→ 摘类复隐（标准轨实时重算——Pendant 先例口径）", () => {
    const shell = appShell();
    shell.classList.add("sb-show");
    expect(getComputedStyle(shell).getPropertyValue("scrollbar-color")).toBe(
      "rgba(59, 59, 59, 0.26) rgba(0, 0, 0, 0)",
    );
    shell.classList.remove("sb-show");
    expect(getComputedStyle(shell).getPropertyValue("scrollbar-color")).toBe(
      "rgba(0, 0, 0, 0) rgba(0, 0, 0, 0)",
    );
  });

  it("Firefox 兜底分支退役锄：@supports not selector(::-webkit-scrollbar) 零出现（标准轨升全局基座——分支语义被基座吸收；双轨回退 @supports 包裹即红）", () => {
    expect(cssRules).not.toMatch(/@supports not selector\(::-webkit-scrollbar\)/);
  });
});

// ---------- ② 主题色档（static 派生色 + CSS 变量间接——浅/深/高对比度三板块） ----------

describe("Issue 224 ② 主题色档 token（--sd-scrollbar-thumb 三板块 + body 主题类实时重算）", () => {
  it("三板块规则锚（scrollbars.css 模块内单驻）：:root 浅档 26% 档 + body.vscode-dark 深档 26% 档 + body.vscode-high-contrast 提亮档 58% 档（rgba 字面——非 hex 非色标）", () => {
    const moduleCss = read("webview/styles/scrollbars.css");
    expect(moduleCss).toMatch(/:root\s*\{[^}]*--sd-scrollbar-thumb:\s*rgba\(59, 59, 59, 0\.26\)/);
    expect(moduleCss).toMatch(/body\.vscode-dark\s*\{[^}]*--sd-scrollbar-thumb:\s*rgba\(204, 204, 204, 0\.26\)/);
    expect(moduleCss).toMatch(
      /body\.vscode-high-contrast\s*\{[^}]*--sd-scrollbar-thumb:\s*rgba\(230, 230, 230, 0\.58\)/,
    );
    // 消费单源：唯一消费面 = .sb-show 标准轨显形规则（类下主题色对）。
    expect(cssRule(".sb-show")).toMatch(/scrollbar-color:\s*var\(--sd-scrollbar-thumb\) transparent/);
  });

  it("body 主题类切换实时重算（jsdom 联动）：浅默认 → vscode-dark 深档 → 叠加高对比度档（后者序胜）→ 摘类回浅档", () => {
    const el = surfaceEl(".cmd-menu");
    el.classList.add("sb-show");
    const color = (): string => getComputedStyle(el).getPropertyValue("scrollbar-color");
    expect(color()).toBe("rgba(59, 59, 59, 0.26) rgba(0, 0, 0, 0)"); // 浅档（无主题类默认）
    document.body.classList.add("vscode-dark");
    expect(color()).toBe("rgba(204, 204, 204, 0.26) rgba(0, 0, 0, 0)"); // 深档重算
    document.body.classList.add("vscode-high-contrast");
    expect(color()).toBe("rgba(230, 230, 230, 0.58) rgba(0, 0, 0, 0)"); // 高对比度档重算（同特异度后序胜）
    document.body.classList.remove("vscode-dark", "vscode-high-contrast");
    expect(color()).toBe("rgba(59, 59, 59, 0.26) rgba(0, 0, 0, 0)"); // 复位（零泄漏到后续断言）
    el.classList.remove("sb-show");
  });
});

// ---------- ③ webkit 轨同步（规则锚——类切换双轨同改） ----------

describe("Issue 224 ③ webkit 轨类切换同步（.sb-show 单类源——兼容环境 6px 药丸三档色）", () => {
  it("默认 thumb 透明 → .sb-show 类下三档色 26%/44%[hover]/58%[active]（与标准轨同 sb-show 单类源——变异②摘任一轨即红）", () => {
    expect(cssRule("::-webkit-scrollbar-thumb")).toMatch(/background:\s*transparent/);
    expect(cssRule(".sb-show::-webkit-scrollbar-thumb")).toMatch(
      /background:\s*color-mix\(in srgb, var\(--sd-fg\) 26%, transparent\)/,
    );
    expect(cssRule(".sb-show::-webkit-scrollbar-thumb:hover")).toMatch(
      /background:\s*color-mix\(in srgb, var\(--sd-fg\) 44%, transparent\)/,
    );
    expect(cssRule(".sb-show::-webkit-scrollbar-thumb:active")).toMatch(
      /background:\s*color-mix\(in srgb, var\(--sd-fg\) 58%, transparent\)/,
    );
    // 发现③防回潮锄（规则面零宿主 :hover 直联 thumb 形态——机制双向失效）。
    expect(cssRules).not.toMatch(/:hover\s*::-webkit-scrollbar-thumb/);
  });
});

// ---------- ④ 滚动活动触发（行为——document 级 scroll capture + 共享 idle 定时器） ----------

describe("Issue 224 ④ 滚动活动显形（12 面统一——静止含悬停不可见 / 滚动显形 / 停止 ~400ms 隐藏）", () => {
  beforeEach(() => {
    // 状态隔离（变异演练实测：前序断言中断可残留 sb-show 类/主题类——逐项清零后再驱动，
    // 断言链自带状态转移不受影响）。
    document.querySelectorAll(".sb-show").forEach((el) => el.classList.remove("sb-show"));
    document.body.classList.remove("vscode-dark", "vscode-high-contrast");
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it("静止不可见 + 悬停未滚动不加类（红先锚——#207 悬停显形口径废止：旧形态在修前代码即红）", () => {
    const shell = appShell();
    expect(shell.classList.contains("sb-show")).toBe(false); // 静止隐身
    shell.dispatchEvent(new MouseEvent("mouseenter")); // 悬停未滚动：不加类（口径 1 本质区别锚）
    expect(shell.classList.contains("sb-show")).toBe(false);
    shell.dispatchEvent(new MouseEvent("mouseleave"));
    expect(shell.classList.contains("sb-show")).toBe(false);
  });

  it("滚动事件（document 级 capture 通道——scroll 不冒泡）→ sb-show 加类（显形）→ 静止 ~400ms 摘类（复隐）", () => {
    const shell = appShell();
    shell.dispatchEvent(new Event("scroll"));
    expect(shell.classList.contains("sb-show")).toBe(true);
    vi.advanceTimersByTime(399);
    expect(shell.classList.contains("sb-show")).toBe(true); // 延时窗口内保持显形
    vi.advanceTimersByTime(1);
    expect(shell.classList.contains("sb-show")).toBe(false); // ~400ms 静止即隐
  });

  it("目标面类切换单源 + 共享 idle 定时器：A 滚显形 → B 滚 A 即摘 B 在位 → 400ms 后 B 摘（12 面单定时器语义——免逐面各自定时器）", () => {
    const shell = appShell();
    const other = surfaceEl(".thinking-text");
    shell.dispatchEvent(new Event("scroll"));
    expect(shell.classList.contains("sb-show")).toBe(true);
    other.dispatchEvent(new Event("scroll"));
    expect(shell.classList.contains("sb-show")).toBe(false); // 前目标面即摘（单源单目标）
    expect(other.classList.contains("sb-show")).toBe(true);
    vi.advanceTimersByTime(400);
    expect(other.classList.contains("sb-show")).toBe(false);
  });

  it("同面续滚刷新 idle 窗（触摸板惯性滚动 debounce 自然覆盖口径）：滚 → 200ms → 续滚 → 200ms 仍在位 → 满 400ms 才隐", () => {
    const shell = appShell();
    shell.dispatchEvent(new Event("scroll"));
    vi.advanceTimersByTime(200);
    shell.dispatchEvent(new Event("scroll")); // 续滚刷新
    vi.advanceTimersByTime(200);
    expect(shell.classList.contains("sb-show")).toBe(true); // 自末次滚动未满 400ms
    vi.advanceTimersByTime(400);
    expect(shell.classList.contains("sb-show")).toBe(false);
  });

  it("idle 复滚再显形（定时器态机复用——非一次性）", () => {
    const shell = appShell();
    shell.dispatchEvent(new Event("scroll"));
    vi.advanceTimersByTime(400);
    expect(shell.classList.contains("sb-show")).toBe(false);
    shell.dispatchEvent(new Event("scroll"));
    expect(shell.classList.contains("sb-show")).toBe(true);
    vi.advanceTimersByTime(400);
    expect(shell.classList.contains("sb-show")).toBe(false);
  });

  it("接线源锚（composerLayout——12 面单源接线域）：document scroll capture（capture: true）+ 类切换 + 共享 idle 定时器 400 单源；悬停 mouseenter/mouseleave 接线零存在（退役锄）", () => {
    const src = stripComments(read("webview/main/composerLayout.ts"));
    expect(src).toMatch(/document\.addEventListener\(\s*"scroll"/); // document 级统一接管（免逐面接线）
    expect(src).toMatch(/capture:\s*true/); // scroll 不冒泡可捕获
    expect(src).toMatch(/classList\.add\("sb-show"\)/);
    expect(src).toMatch(/classList\.remove\("sb-show"\)/);
    expect(src).toMatch(/SB_IDLE_HIDE_MS = 400/); // 共享 idle 定时器单源（~400ms 字面锚）
    expect(src).not.toMatch(/mouseenter/); // #207 悬停接线退役（触发源回退悬停即红——变异③）
    expect(src).not.toMatch(/mouseleave/);
  });
});
