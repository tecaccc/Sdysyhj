// Issue #204（批 P11·TASK-103）：输入区悬浮卡化——absolute 居中浮动输入卡替代 sticky 全宽
// footer（翻案 #115，Pendant 同构）。断言面（Issue 验收 1~4）：
//   ① 布局断言：#input-area absolute 底锚 + left:50%−补偿(212)/translateX(-50%) 居中；宽 =
//     calc(min(100%, var(--sd-chat-max)) - 24px)（与消息列 .content-col 同源单源——实测反馈 876px 收窄对齐卡宽）；
//     #messages padding-bottom 随卡高动态写入（ResizeObserver 单源——jsdom 无 RO → 兜底
//     直调同函数，行内值断言）。
//   ② 功能等价：恒可见（视口底锚 + 零滚走——absolute 锚 ICB，#app-shell 100vh 唯一滚动容器
//     口径零触碰断言）；滚动条贯穿全高（#app-shell overflow-y:auto 原值在位）；窄面板
//     100%-24px 自适应（宽公式字面）。
//   ③ 入场动画 reduce 静止（no-preference 正向包裹 + reduce 块零回潮）+ 跳底钮/进度行浮卡上。
//   ④ #117/#118 拖拽兼容（命中条仍在壳顶 + .input-resizer 规则在位——行为面归
//     input-resize.test.ts 家族）。
// 挂载口径 = input-area.test.ts 同链（真实 getHtml 模板 + 冻结入口源码直载 + rAF polyfill）。
// P-10 变异锚定：变异① absolute 回退 sticky → ①布局断言红；变异② ResizeObserver 让位摘除
// → ① padding 动态断言红；变异③ 工具条回迁独立行 → composer-card-batchP11 DOM 序红。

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

/** 提取单条 CSS 规则块（选择器声明域；本文件断言面的选择器均单次出现）。 */
function cssRule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`${escaped}\\s*\\{[^}]*\\}`));
  return m ? m[0] : "";
}

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-float-p11-"));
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

const inputArea = (): HTMLElement => document.getElementById("input-area") as HTMLElement;
const messagesEl = (): HTMLElement => document.getElementById("messages") as HTMLElement;
const shellScroll = (): HTMLElement => document.getElementById("app-shell") as HTMLElement;

function setRunState(state: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
}
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

// ---------- ① 布局断言（absolute 锚定 + 同源宽度 + 动态让位） ----------

describe("Issue #204 ① 悬浮卡锚定（absolute 居中 + 不透明地面 + 壳关子开）", () => {
  const css = read("webview/styles/styles.css");

  it("absolute 底锚 + left 补偿居中（【212 重锚】流内空间基准 50%−滚动条半宽；sticky 退役锄——回退即红）", () => {
    const rule = cssRule(css, "#input-area");
    expect(rule).not.toBe("");
    expect(rule).toMatch(/position:\s*absolute/);
    expect(rule).not.toMatch(/position:\s*sticky/);
    expect(rule).toMatch(/bottom:\s*0/);
    // 【212 重锚】left 基准补偿：ICB 全宽基准 → 流内空间基准（50% − 滚动条半宽 var
    //   --sd-sb-center-comp）；bare left:50% 回退 = 居中基准回视口全宽即错位复发（回退锄）。
    //   详断言面（算术 ≤1px / 6px 药丸互锚）归 align-micro212.test.ts（212 验收簿）。
    expect(rule).toMatch(/left:\s*calc\(50%\s*-\s*var\(--sd-sb-center-comp\)\)/);
    expect(rule).not.toMatch(/left:\s*50%/);
    expect(rule).toMatch(/--sd-sb-center-comp:\s*3px/);
    // 入场态含居中平移（transform 单源同帧承载居中 + 入场位移——entered 终态字面）
    expect(cssRule(css, "#input-area.entered")).toMatch(/transform:\s*translate\(-50%,\s*0\)/);
    // 布局位面独立声明（transform 声明域承载平移）
    expect(rule).toMatch(/transform:\s*translate\(-50%,\s*12px\)\s*scale\(0\.985\)/);
  });

  it("宽度 = calc(min(100%, --sd-chat-max) - 24px)（≤900px 单源 + 窄面板 100%-24px 自适应不溢出）", () => {
    const rule = cssRule(css, "#input-area");
    expect(rule).toMatch(/width:\s*calc\(min\(100%,\s*var\(--sd-chat-max\)\)\s*-\s*24px\)/);
    // token 入册（【实测反馈重锚】876px = 900-24 与卡宽同值对齐）
    expect(css).toMatch(/--sd-chat-max:\s*876px/);
    // 消息列同源单源化：.content-col max-width 960px 字面 → var(--sd-chat-max)（三列同基准）
    expect(cssRule(css, ".content-col")).toMatch(/max-width:\s*var\(--sd-chat-max\)/);
    expect(cssRule(css, ".content-col")).not.toMatch(/max-width:\s*960px/);
  });

  it("不透明地面 + 壳关子开（pointer-events 双层）+ 上沿圆角地面形态", () => {
    const rule = cssRule(css, "#input-area");
    expect(rule).toMatch(/background:\s*var\(--sd-bg\)/); // 聊天背景实色（悬浮不透底）
    expect(rule).toMatch(/pointer-events:\s*none/); // 壳关
    expect(cssRule(css, "#input-area > *")).toMatch(/pointer-events:\s*auto/); // 子开
    expect(rule).toMatch(/border-radius:\s*var\(--sd-radius-card\)\s*var\(--sd-radius-card\)\s*0\s*0/);
  });

  it("z-index 30 保持（头部同档——弹层随卡整体浮起不争层）", () => {
    expect(cssRule(css, "#input-area")).toMatch(/z-index:\s*30/);
  });
});

describe("Issue #204 ① 动态让位（ResizeObserver 单源 → #messages padding-bottom 行内写入）", () => {
  it("boot 即写入 padding-bottom（px 字面；jsdom 无 RO → 兜底直调同函数——动态面断言）", async () => {
    await sleep(30); // 入场双 rAF + 首帧同步（兜底路径同函数直调）
    expect(messagesEl().style.paddingBottom).toMatch(/^\d+(\.\d+)?px$/);
  });

  it("让位过渡 ~0.26s：#messages padding-bottom 过渡规则（no-preference 正向包裹内）", () => {
    const css = read("webview/styles/styles.css");
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: no-preference\)[\s\S]{0,200}?#messages[\s\S]{0,120}?transition:\s*padding-bottom var\(--sd-motion-card-settle\)/,
    );
    expect(css).toMatch(/--sd-motion-card-settle:\s*260ms/);
    // 转录让位过渡落点定夺：composer.css 域（messages.css 795/800 红线 5 行余量不扩域——
    // 邻域模块落点留痕 TASK-103 §0）——规则面仍以 #messages 选择器单源锚定
    expect(read("webview/styles/composer.css")).toMatch(/#messages\s*\{[^}]*transition:\s*padding-bottom/);
  });

  it("卡高变化驱动重写（resize 兜底通道再调——单源关系 padding = 卡高 + 8 / 进度行 bottom = 卡高 + 14）", async () => {
    // jsdom 无布局引擎：offsetHeight 经 defineProperty 注入实例级布局值（#D-10 口径声明）
    const area = inputArea();
    Object.defineProperty(area, "offsetHeight", { value: 300, configurable: true });
    window.dispatchEvent(new Event("resize")); // 聚合触发面（生产 = ResizeObserver 回调同源单函数）
    await sleep(10);
    expect(messagesEl().style.paddingBottom).toBe("308px"); // 卡高 300 → 让位 308（h+8 单源字面）
    const row = document.getElementById("composer-progress-row") as HTMLElement;
    expect(row.style.bottom).toBe("314px"); // h+14 同源（同函数单源断言）
    Object.defineProperty(area, "offsetHeight", { value: 520, configurable: true });
    window.dispatchEvent(new Event("resize"));
    await sleep(10);
    expect(messagesEl().style.paddingBottom).toBe("528px"); // 随卡高变化（动态面）
  });
});

// ---------- ② 功能等价（恒可见 + 滚动条全高 + 入场） ----------

describe("Issue #204 ② 功能等价（#115/#103 等价性论证的结构面）", () => {
  const css = read("webview/styles/styles.css");

  it("恒可见：absolute 视口底锚（#app-shell 100vh 唯一滚动容器口径零触碰——文档零滚动面）", () => {
    // 等价性论证结构锚：滚动容器不变（overflow-y:auto + scrollbar-gutter:stable 原值在位）
    // 【批 P12 改锄（TASK-104）】判据面剥注释（规则本体）——原 raw 匹配被 #app-shell 块内
    //   注释 scrollbar-gutter:stable 字面掩护（规则删而注释存时假绿；变异③实测改锄后咬合）。
    const shellRule = cssRule(css.replace(/\/\*[\s\S]*?\*\//g, ""), "#app-shell");
    expect(shellRule).toMatch(/overflow-y:\s*auto/);
    expect(shellRule).toMatch(/scrollbar-gutter:\s*stable/);
    expect(shellRule).toMatch(/height:\s*100vh/);
    // 卡锚不随滚动位移：无 positioned 祖先链（#chat-main/#app-shell 零 position 声明——
    // absolute 锚 ICB = 视口底，Playwright 实测留痕 TASK-103 §0.1）
    expect(cssRule(css, "#chat-main")).not.toMatch(/position:\s*(relative|absolute|fixed|sticky)/);
    expect(shellRule).not.toMatch(/position:\s*(relative|absolute|fixed|sticky)/);
  });

  it("入场动画：entered 类挂载（双 rAF 后终态类）+ reduce 正向包裹（reduce 块零回潮）", async () => {
    await sleep(60);
    expect(inputArea().classList.contains("entered")).toBe(true);
    const css = read("webview/styles/styles.css");
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: no-preference\)[\s\S]{0,400}?#input-area\s*\{[\s\S]{0,400}?transition:\s*opacity var\(--sd-motion-card-settle\) ease, transform var\(--sd-motion-card-settle\) var\(--sd-ease-out\)/,
    );
    expect(css.match(/@media \(prefers-reduced-motion: reduce\)/g) ?? []).toHaveLength(0);
  });

  it("跳底钮浮卡上方：bottom calc(100% + 10px) + 滚离底显形（opacity/translateY 过渡）+ 点击滚底", async () => {
    const btn = document.getElementById("btn-scroll-bottom") as HTMLButtonElement;
    expect(btn).not.toBeNull();
    const wrap = btn.parentElement!;
    expect(wrap.parentElement!.id).toBe("input-area"); // 卡内浮层（卡为定位上下文）
    const css = read("webview/styles/styles.css");
    const btnRule = cssRule(css, ".scroll-bottom-btn");
    expect(btnRule).toMatch(/opacity:\s*0/);
    expect(btnRule).toMatch(/transform:\s*translateY\(4px\)/);
    expect(cssRule(css, ".scroll-bottom-wrap")).toMatch(/bottom:\s*calc\(100%\s*\+\s*10px\)/);
    expect(cssRule(css, ".scroll-bottom-btn.visible")).toMatch(/opacity:\s*1/);
    // 滚离底显形：scrollTop 上移 → visible；回底 → 摘除（jsdom scrollTop 可写；布局值实例注入）
    const scroller = shellScroll();
    Object.defineProperty(scroller, "scrollHeight", { value: 1000, configurable: true });
    Object.defineProperty(scroller, "clientHeight", { value: 300, configurable: true });
    scroller.scrollTop = 0;
    scroller.dispatchEvent(new Event("scroll"));
    expect(btn.classList.contains("visible")).toBe(true);
    scroller.scrollTop = 700; // 距底 0（1000-300-700 = 0 ≤ 阈值）
    scroller.dispatchEvent(new Event("scroll"));
    expect(btn.classList.contains("visible")).toBe(false);
    // 点击滚底（scrollMessagesToBottom 通道——scrollTop 落底）
    scroller.scrollTop = 0;
    scroller.dispatchEvent(new Event("scroll"));
    btn.click();
    expect(scroller.scrollTop).toBe(700); // scrollHeight - clientHeight
  });
});

// ---------- ③ 进度行（spinner + 动词短语 + 目标胶囊；bottom 同源 JS 动态算） ----------

describe("Issue #204 ⑤ 进度行浮卡上方（bottom 按卡高 JS 动态算——ResizeObserver 单源）", () => {
  it("结构：spinner + 动词短语 + 目标胶囊（右对齐族位）", () => {
    const row = document.getElementById("composer-progress-row");
    expect(row).not.toBeNull();
    expect(row!.querySelector(".composer-progress-spin")).not.toBeNull();
    expect(row!.querySelector("#composer-progress-text")).not.toBeNull();
    expect(row!.querySelector("#composer-progress-goal")).not.toBeNull();
    const css = read("webview/styles/styles.css");
    expect(cssRule(css, ".composer-progress-row")).toMatch(/position:\s*absolute/);
    expect(cssRule(css, ".composer-progress-goal")).not.toBe("");
  });

  it("bottom 行内值与让位 padding 同源（bottom = 卡高 + 14；padding = 卡高 + 8——差 6 恒定）", async () => {
    await sleep(20);
    const row = document.getElementById("composer-progress-row") as HTMLElement;
    expect(row.style.bottom).toMatch(/^\d+(\.\d+)?px$/);
    const bottom = parseFloat(row.style.bottom);
    const pad = parseFloat(messagesEl().style.paddingBottom);
    expect(bottom - pad).toBeCloseTo(6, 1); // (h+14) − (h+8) = 6（同源单 ResizeObserver）
  });

  it("运行态显形 / idle 隐没（spinner + 动词短语随双态）", () => {
    const row = document.getElementById("composer-progress-row") as HTMLElement;
    expect(row.hidden).toBe(true);
    setRunState("streaming");
    expect(row.hidden).toBe(false);
    expect((document.getElementById("composer-progress-text") as HTMLElement).textContent).not.toBe("");
    setRunState("idle");
    expect(row.hidden).toBe(true);
  });
});

// ---------- ④ #117/#118 拖拽兼容 ----------

describe("Issue #204 ④ 拖拽调高兼容（卡顶命中条机制保持）", () => {
  it(".input-resizer 仍驻 .input-shell 顶（绝对定位命中条不参与行内序）+ cursor 通道在位", () => {
    const shell = document.getElementById("input-shell")!;
    const resizer = document.getElementById("input-resizer")!;
    expect(shell.contains(resizer)).toBe(true);
    const css = read("webview/styles/styles.css");
    const rule = cssRule(css, ".input-resizer");
    expect(rule).toMatch(/position:\s*absolute/);
    expect(rule).toMatch(/top:\s*0/);
    expect(rule).toMatch(/cursor:\s*ns-resize/);
    expect(rule).toMatch(/touch-action:\s*none/);
  });
});
