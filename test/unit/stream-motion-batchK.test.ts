// 批 K（Issue #174）流式中模型菜单透明态修复单测（fresh context，TASK-080）。
// 根因面（Issue #174 正文疑点域逐条亲证，研发定夺留痕见 TASK-080 §2）：
//   ① sd-motion-in 类残留：原摘类走 rAF——流式渲染长任务饱和下 rAF 依赖渲染机会被饿死，
//     类滞留期间元素停留在类内声明 opacity:0 = 弹层呈透明态；
//   ② 过渡中断：原入场 transition 属性声明在被摘除的 sd-motion-in 类内——按 CSS Transitions
//     起始规则（after-change 态须含 transition-*）摘类方向过渡不发生，入场从未真正成形；
//   ③ 流中菜单重渲染（models_list 到达 → innerHTML 重建）为容器子级面，与容器级编排类
//     天然互斥——亲证不构成中断源（正文疑点域第三条的排除性结论）。
// 修向断言面（Issue #174 建议方向「改 animation fill-mode 自管终态 + 摘类兜底超时」）：
//   · 入场终态 computed opacity 回归：类滞留 ≠ 透明态（类规则零常驻 opacity 声明——起始态
//     迁入 sd-pop-in 关键帧 from，fill-mode none 终态即元素自然态）；
//   · 连续开合零 sd-motion-in 残留：animationend 校验摘类为主 + 200ms 兜底定时器为辅；
//   · 出场在途先摘入场类（animation 运行期级联压过出场 transition——编排互斥）。
// jsdom 口径：无动画引擎（animationend 不自燃——兜底定时器即 jsdom 判据路径；真实浏览器
//   animationend 由关键帧时长自达）；无 matchMedia → 门控判关——本文件 matchMedia 桩驱动
//   动效开路径（motion-batchM4 同口径）。真机动画观感 = MANUAL 面留核验（TASK-080 §5）。
// P-18：判据 = 测试侧独立字面量（TEST_EXPECTED_*），零被测常量 import（被测常量仅驱动）。
// P-10：变异自证 ≥1/项（/tmp 副本注入演练，结果留 TASK-080 §3）——
//   变异 #174a「.sd-motion-in 回退 opacity:0 常驻声明」→ computed opacity 例红；
//   变异 #174b「motionEnter 摘类兜底定时器撤除」→ 兜底路径例红。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";
import {
  MOTION_ENTER_CLASS_FALLBACK_MS,
  MOTION_EXIT_FALLBACK_MS,
  motionEnter,
  motionExit,
} from "../../webview/render/motion";

function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");
const css = fs.readFileSync(path.join(root, "webview", "styles", "styles.css"), "utf8");

/** P-18 测试侧独立锚定值（零被测常量 import；被测常量仅驱动行为）。 */
const TEST_EXPECTED_ENTER_FALLBACK_MS = 200; // Issue #174 修向定值（120ms 入场 + 80ms 余量）
const TEST_EXPECTED_EXIT_FALLBACK_MS = 80; // Issue #158 既有定值（出场兜底）
const TEST_EXPECTED_POP_IN_NAME = "sd-pop-in"; // 关键帧名（styles.css 契约）

/** matchMedia 桩：no-preference 命中 = OS 动效开（motion-batchM4 同口径）。 */
function stubMatchMedia(noPreference: boolean): void {
  vi.stubGlobal(
    "matchMedia",
    (query: string) =>
      ({
        matches: query.includes("no-preference") ? noPreference : !noPreference,
        media: query,
        onchange: null,
        addEventListener: (): void => {},
        removeEventListener: (): void => {},
        addListener: (): void => {},
        removeListener: (): void => {},
        dispatchEvent: (): boolean => false,
      }) as unknown as MediaQueryList,
  );
}

/** styles.css 真实规则注入（motion-batchM4 宿主开关系例同构——真实级联判据面）。 */
function injectMotionRules(): HTMLStyleElement {
  const enterRule = (css.match(/\.sd-motion-in\s*\{[^}]*\}/) ?? [""])[0];
  const keyframes = (css.match(/@keyframes sd-pop-in\s*\{[\s\S]*?\n  \}/) ?? [""])[0];
  expect(enterRule).not.toBe("");
  expect(keyframes).not.toBe("");
  const style = document.createElement("style");
  style.textContent = `${enterRule}\n${keyframes}`;
  document.head.appendChild(style);
  return style;
}

/** 派发本体 sd-pop-in animationend（jsdom 无动画引擎——真实浏览器由关键帧时长自达）。 */
function firePopInEnd(el: HTMLElement): void {
  const event = new Event("animationend");
  Object.defineProperty(event, "animationName", { value: TEST_EXPECTED_POP_IN_NAME });
  el.dispatchEvent(event);
}

// ---------- 组 1：motion 模块编排（fake timers——animationend 校验 + 兜底双路径） ----------

describe("Issue #174 组 1：入场 animation 自管终态（类滞留 ≠ 透明态 + 摘类双路径）", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    stubMatchMedia(true);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("① 入场终态 computed opacity 回归：sd-motion-in 类规则零常驻 opacity 声明（起始态迁入关键帧 from——类滞留不呈现透明态）", () => {
    const style = injectMotionRules();
    // 源面结构锚：类规则本体零 opacity/零 transition 声明（transition 形态退役）
    const enterRule = (css.match(/\.sd-motion-in\s*\{[^}]*\}/) ?? [""])[0];
    expect(enterRule).toMatch(/animation:\s*sd-pop-in var\(--sd-motion-enter-duration-fast\)/);
    expect(enterRule).not.toMatch(/opacity\s*:/);
    expect(enterRule).not.toMatch(/transition\s*:/);
    // 真实级联判据：类挂载在位（摘类 rAF 饿死等价态）computed opacity 回归自然态
    const el = document.createElement("div");
    document.body.appendChild(el);
    motionEnter(el);
    expect(el.classList.contains("sd-motion-in")).toBe(true);
    expect(getComputedStyle(el).opacity).not.toBe("0"); // #174 验收锚：入场终态非透明
    // 关键帧承载起始态（from 段 opacity 0 + 位移）——fill-mode 默认 none 终态即自然态
    const keyframes = (css.match(/@keyframes sd-pop-in\s*\{[\s\S]*?\n  \}/) ?? [""])[0];
    expect(keyframes).toMatch(/from\s*\{[^}]*opacity:\s*0/);
    expect(keyframes).toMatch(/transform:\s*translateY\(var\(--sd-motion-enter-from/);
    expect(keyframes).not.toMatch(/fill-mode/);
    style.remove();
    el.remove();
  });

  it("② 摘类双路径：animationend 校验（本体 sd-pop-in → 摘类；子级冒泡/异动画名忽略）+ 兜底定时器", () => {
    const a = document.createElement("div");
    const b = document.createElement("div");
    document.body.append(a, b);
    motionEnter([a, b]);
    expect(a.classList.contains("sd-motion-in")).toBe(true);
    // 子级冒泡 animationend（无 animationName 面）→ 忽略
    const child = document.createElement("span");
    a.appendChild(child);
    child.dispatchEvent(new Event("animationend", { bubbles: true }));
    expect(a.classList.contains("sd-motion-in")).toBe(true);
    // 本体 sd-pop-in 完成 → 摘类
    firePopInEnd(a);
    expect(a.classList.contains("sd-motion-in")).toBe(false);
    // 兜底路径：animationend 未达（无动画引擎环境）→ +200ms 摘类
    vi.advanceTimersByTime(TEST_EXPECTED_ENTER_FALLBACK_MS);
    expect(b.classList.contains("sd-motion-in")).toBe(false);
    expect(MOTION_ENTER_CLASS_FALLBACK_MS).toBe(TEST_EXPECTED_ENTER_FALLBACK_MS); // P-18 锚定核对
  });

  it("③ 连续开合零 sd-motion-in 残留（入场 × 出场交替 10 轮——r31 注记重锚 Issue #174 验收②字面口径;兜底定时器全程排空）", () => {
    const el = document.createElement("div");
    document.body.appendChild(el);
    for (let i = 0; i < 10; i++) {
      motionEnter(el);
      expect(el.classList.contains("sd-motion-in")).toBe(true);
      let closed = false;
      motionExit(el, () => {
        closed = true;
      });
      expect(el.classList.contains("sd-motion-in")).toBe(false); // 出场在途先摘入场类（编排互斥）
      vi.advanceTimersByTime(TEST_EXPECTED_EXIT_FALLBACK_MS);
      expect(closed).toBe(true);
    }
    vi.advanceTimersByTime(TEST_EXPECTED_ENTER_FALLBACK_MS); // 全部兜底定时器排空
    expect(el.classList.contains("sd-motion-in")).toBe(false);
    expect(el.classList.contains("sd-motion-out")).toBe(false);
    expect(document.querySelectorAll(".sd-motion-in").length).toBe(0); // 全树零残留
  });

  it("④ 门控关零动作（#157/#158 三档门控红线回归）：关动效路径零类挂载零兜底定时器", () => {
    stubMatchMedia(false);
    const el = document.createElement("div");
    document.body.appendChild(el);
    motionEnter(el);
    expect(el.classList.contains("sd-motion-in")).toBe(false); // 直呈自然态
    vi.advanceTimersByTime(TEST_EXPECTED_ENTER_FALLBACK_MS);
    expect(el.classList.contains("sd-motion-in")).toBe(false);
    expect(document.querySelectorAll(".sd-motion-in").length).toBe(0);
  });
});

// ---------- 组 2：模型菜单全链路（流中开合——ChatPanel 真实模板 + 冻结入口源码直载） ----------

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-stream-motion-"));
const sent: unknown[] = [];
let panel: ChatPanel | null = null;
let styleEl: HTMLStyleElement | null = null;

/** 宿主 → webview 消息（生产 postMessage 通道同构）。 */
function hostMessage(data: unknown): void {
  window.dispatchEvent(new MessageEvent("message", { data: structuredClone(data) }));
}

/** 有界等待：排空 rAF stub（setTimeout(0) 链）+ 出/入场兜底定时器（真实定时器，#D-12 同族口径）。 */
function settle(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const modelBtnEl = (): HTMLButtonElement => document.getElementById("model-selector") as HTMLButtonElement;
const modelMenuEl = (): HTMLElement => document.getElementById("model-menu") as HTMLElement;

beforeAll(async () => {
  stubMatchMedia(true); // 动效开路径（jsdom 默认无 matchMedia = 判关——本组被测面为开路径）
  const fakeWebview = {
    cspSource: "https://test.vscode-cdn.net",
    asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
    options: {},
    html: "",
    postMessage(): Promise<boolean> { return Promise.resolve(true); },
    onDidReceiveMessage(): { dispose(): void } { return { dispose(): void {} }; },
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
    postMessage: (m: unknown): void => { sent.push(structuredClone(m)); },
    getState: (): undefined => undefined,
    setState: (): void => {},
  });
  styleEl = injectMotionRules(); // 真实入场规则入级联（computed 判据面）
  await import("../../webview/main");
});

afterAll(() => {
  styleEl?.remove();
  panel?.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
  vi.unstubAllGlobals();
});

describe("Issue #174 组 2：流式中模型菜单开合全链路（透明态修复 + 编排/重渲染互斥）", () => {
  beforeEach(() => {
    // 组 1 afterEach unstubAllGlobals 会卸除 beforeAll 装的 matchMedia 桩（顶层 beforeAll
    // 先于组 1 用例运行）——本组点击时点重装（motionEnabled 点击时读取）
    stubMatchMedia(true);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("① 流中弹出非透明态：运行中开菜单——sd-motion-in 挂载在位 computed opacity 回归自然态（rAF 饿死等价态判据）", async () => {
    hostMessage({ kind: "run_state", state: "streaming" });
    modelBtnEl().click();
    expect(modelMenuEl().hidden).toBe(false); // 菜单开
    expect(modelMenuEl().classList.contains("sd-motion-in")).toBe(true); // 入场编排挂载
    expect(getComputedStyle(modelMenuEl()).opacity).not.toBe("0"); // #174 验收锚：类滞留不透明
    firePopInEnd(modelMenuEl()); // 动画完成（真实浏览器由关键帧时长自达）
    expect(modelMenuEl().classList.contains("sd-motion-in")).toBe(false);
    expect(getComputedStyle(modelMenuEl()).opacity).not.toBe("0"); // 终态回归
    modelBtnEl().click(); // 关（用例自洁——后续用例从关态起）
    await settle(TEST_EXPECTED_EXIT_FALLBACK_MS + 30);
    expect(modelMenuEl().hidden).toBe(true);
  });

  it("② 流中菜单重渲染与入场编排互斥：models_list 到达重渲染（容器子级重建）不触容器编排类", async () => {
    modelBtnEl().click(); // 重新打开（已关态）
    expect(modelMenuEl().classList.contains("sd-motion-in")).toBe(true);
    hostMessage({
      kind: "models_list",
      models: [
        { id: "alpha", provider: "mock", name: "Mock Alpha" },
        { id: "beta", provider: "mock", name: "Mock Beta" },
      ],
    });
    await settle(30); // 重渲染排空（innerHTML 重建 + 渐进 rAF 分批）
    expect(modelMenuEl().hidden).toBe(false); // 菜单保持开
    expect(modelMenuEl().classList.contains("sd-motion-in")).toBe(true); // 容器编排类不受子级重渲染
    expect(modelMenuEl().querySelectorAll(".model-item").length).toBe(2); // 重渲染确实发生
    expect(getComputedStyle(modelMenuEl()).opacity).not.toBe("0"); // 入场在途非透明
    firePopInEnd(modelMenuEl());
    expect(modelMenuEl().classList.contains("sd-motion-in")).toBe(false);
    modelBtnEl().click(); // 关（用例自洁）
    await settle(TEST_EXPECTED_EXIT_FALLBACK_MS + 30);
    expect(modelMenuEl().hidden).toBe(true);
  });

  it("③ 连续开合零 sd-motion-in 残留（10 轮——r31 注记重锚字面口径;出场兜底 80ms + 入场兜底 200ms 全程排空）", async () => {
    for (let i = 0; i < 10; i++) {
      modelBtnEl().click(); // 开
      expect(modelMenuEl().classList.contains("sd-motion-in")).toBe(true);
      if (i === 0) {
        // 首轮保留类在位直接关——出场路径摘入场类（animation 运行期不压过出场过渡）
      } else {
        firePopInEnd(modelMenuEl());
      }
      modelBtnEl().click(); // 关（出场编排——在途先摘入场类）
      expect(modelMenuEl().classList.contains("sd-motion-in")).toBe(false); // 双路径殊途同归
      await settle(TEST_EXPECTED_EXIT_FALLBACK_MS + 30); // 出场兜底排空 → hidden
      expect(modelMenuEl().hidden).toBe(true);
    }
    await settle(TEST_EXPECTED_ENTER_FALLBACK_MS + 30); // 入场兜底定时器全程排空
    expect(document.querySelectorAll(".sd-motion-in").length).toBe(0); // 全树零残留
    expect(document.querySelectorAll(".sd-motion-out").length).toBe(0);
    // 开合功能面不回归：再开仍可用（行渲染 + 键盘可选集）
    modelBtnEl().click();
    await settle(30);
    expect(modelMenuEl().hidden).toBe(false);
    expect(modelMenuEl().querySelectorAll(".model-item").length).toBe(2);
    firePopInEnd(modelMenuEl());
    modelBtnEl().click();
    await settle(TEST_EXPECTED_EXIT_FALLBACK_MS + 30);
    expect(modelMenuEl().hidden).toBe(true);
  });
});
