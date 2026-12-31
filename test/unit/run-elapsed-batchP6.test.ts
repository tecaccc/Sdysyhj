// Issue #198（批 P6）会话轮耗时秒表单测：run 级计时展示（starting 起表 → running 流动 →
// 终态定格「本轮 Ns」→ 下一轮 starting 清零重启）。
// 断言口径（Issue #198 正文验收 1~4，正文权威——无 token 公共 GET 复核全文留任务单 §1）：
//   ① starting 起表 → running（streaming）流动（秒表式连续——#177 口径每拍 0.1s 位必变位）
//     → 终态定格「本轮 Ns」；
//   ② 下一轮 starting 清零重启（多轮独立计时——run 粒度；第二轮从 0.0s 重新起表）；
//   ③ flowTicker 共乘断言（零新增 setInterval——main.ts/runElapsed.ts 源面零 setInterval
//     + 定时器计数单锚：running 期间恰 1 个 interval 驱动）；
//   ④ #107 退役口径零回潮（STATE_TEXT 零复辟——#status-line DOM 零存在 + main.ts 可执行源
//     零 STATE_TEXT/refreshStatusLine + run-elapsed 独立附段非状态行载体）；aborted/error
//     同定格；空态零占位（hidden）；载体锚（usage-line 内部环后 span#run-elapsed）。
// 挂载口径：ChatPanel.getHtml 真实模板（resolveWebviewView 提取，vscode 模块经 vitest alias 桩）
//   → jsdom body → 动态 import webview/main.ts（header-status-display / usage-meter-stopwatch
//   同链路）；run_state 经 window MessageEvent 投递（生产 postMessage 通道同构）。
// P-18 纪律：判据值 = 本文件字面量（TEST_FLOW_TICK_MS = 100——不 import 被测实现常量）。
// P-10 变异自证红点锚定（/tmp 备份→变异→定向跑→还原，零仓库污染；结果留任务单 §2）：
//   变异 1「状态机退役」（runElapsedStart/Freeze 置空体）→ ①② 红；
//   变异 2「流动订阅摘除」（runElapsedRead live 恒 false——只首评不订阅）→ ① 红；
//   变异 3「载体回退」（#198 域改 STATE_TEXT 形态回拼状态行）→ ④ 红（零回潮断言）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { fileURLToPath } from "node:url";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";

// ---------- P-18 测试侧独立锚定值（不 import 被测常量作判据） ----------

/** Issue #177/#198 方案节「~100ms 连续流动」字面（流动拍判据——run 级同为 flowTicker 家族）。 */
const TEST_FLOW_TICK_MS = 100;

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");
/** 剥注释（// 与块注两形）——#107 轮 D 教训：grep 判据不得被注释文本救活（假阴性）。 */
const stripComments = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/[^\n]*/g, "$1");
const mainSrc = read("webview/main.ts");
const runElapsedSrc = read("webview/main/runElapsed.ts");

/** jsdom 环境内 URL 构造器品牌检查不兼容（header-status-display 同口径归一）。 */
function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const repoRoot = fileUrlToDir(import.meta.url) === path.join(root, "test", "unit") ? root : root;

let workDir = "";
let panel: ChatPanel | null = null;

beforeAll(async () => {
  const fakeWebview = {
    cspSource: "https://test.vscode-cdn.net",
    asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
    options: {},
    html: "",
    postMessage: (): Promise<boolean> => Promise.resolve(true),
    onDidReceiveMessage: (): { dispose: () => void } => ({ dispose: () => {} }),
  };
  const bridge = { onAny: (): (() => void) => () => {} } as unknown as PiBridge;
  workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-run-elapsed-"));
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
  (window.Element.prototype as unknown as Record<string, unknown>).scrollIntoView = () => {};
  // jsdom rAF 内部为 setInterval(16ms) 实现的噪音隔离（flowtime ② 同口径：计数面 = 计时
  // 驱动 setInterval 非 rAF 帧设施——真实浏览器 rAF ≠ setInterval，桩后计数 = 浏览器口径）。
  vi.stubGlobal("requestAnimationFrame", (): number => 0);
  (window as unknown as Record<string, unknown>).acquireVsCodeApi = () => ({
    postMessage: (): void => {},
    getState: (): undefined => undefined,
    setState: (): void => {},
  });
  await import("../../webview/main");
});
afterAll(() => {
  panel?.dispose();
  try {
    fs.rmSync(workDir, { recursive: true, force: true });
  } catch {
    /* 清理失败不影响测试结果 */
  }
  vi.unstubAllGlobals();
});

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  // 计时域复位（run 级计时态随 setRunState 回 idle 收口；fake 时钟逐例重基）
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state: "idle" } }));
  vi.useRealTimers();
  vi.restoreAllMocks();
});

// ---------- DOM 引用与驱动 ----------

const usageEl = (): HTMLElement => document.getElementById("usage-line") as HTMLElement;
const runElapsedEl = (): HTMLElement => document.getElementById("run-elapsed") as HTMLElement;

/** 宿主 → webview run_state 投递（生产 postMessage 通道同构）。 */
function setRunState(state: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
}

// ---------- ① starting 起表 → running 流动 → 终态定格「本轮 Ns」 ----------

describe("Issue #198 ① run 级秒表（starting 起表 → running 流动 → idle 定格「本轮 Ns」）", () => {
  it("完整生命周期：starting 起表 0.0s → streaming 逐拍流动（每拍必变位）→ idle 定格「本轮 Ns」常驻", () => {
    expect(runElapsedEl().hidden).toBe(true); // 起表前空态零占位
    setRunState("starting");
    expect(runElapsedEl().hidden).toBe(false); // 起表即显
    expect(runElapsedEl().textContent).toBe("0.0s"); // 起表基准
    // running 流动（streaming——秒表式连续：500ms 窗 5 拍每拍必变位）
    setRunState("streaming");
    let changes = 0;
    let last = runElapsedEl().textContent ?? "";
    for (let i = 0; i < 5; i++) {
      vi.advanceTimersByTime(TEST_FLOW_TICK_MS);
      if ((runElapsedEl().textContent ?? "") !== last) changes++;
      last = runElapsedEl().textContent ?? "";
    }
    expect(changes).toBe(5); // 每拍必变位（0.1 → 0.5 逐拍递进——#177 秒表口径）
    expect(runElapsedEl().textContent).toBe("0.5s");
    // 终态定格（正文验收 1 字面「本轮 Ns」）
    setRunState("idle");
    expect(runElapsedEl().textContent).toBe("本轮 0.5s");
    // 定格常驻（后续推进零跳动——保留展示至下一轮 starting）
    vi.advanceTimersByTime(5_000);
    expect(runElapsedEl().textContent).toBe("本轮 0.5s");
    expect(runElapsedEl().hidden).toBe(false); // 定格期恒显（保留展示）
  });

  it("starting→streaming→aborted/error 终态同定格（正文「aborted/error 同定格」验收）", () => {
    setRunState("starting");
    vi.advanceTimersByTime(1_200);
    expect(runElapsedEl().textContent).toBe("1.2s");
    setRunState("streaming");
    vi.advanceTimersByTime(300);
    expect(runElapsedEl().textContent).toBe("1.5s");
    setRunState("aborted");
    expect(runElapsedEl().textContent).toBe("本轮 1.5s"); // aborted 同定格（区分文案为可选面——本批不区分）
    // 下一轮：error 路径独立计时
    setRunState("starting");
    expect(runElapsedEl().textContent).toBe("0.0s"); // 清零重启
    vi.advanceTimersByTime(800);
    setRunState("streaming");
    setRunState("error");
    expect(runElapsedEl().textContent).toBe("本轮 0.8s"); // error 同定格
  });
});

// ---------- ② 多轮独立计时（下一轮 starting 清零重启——run 粒度） ----------

describe("Issue #198 ② 多轮独立计时（下一轮 starting 清零重启）", () => {
  it("两轮连续会话：轮一定格 1.2s → 轮二 starting 清零 → 独立起表 0.0s → 轮二定格独立终值", () => {
    // 轮一
    setRunState("starting");
    setRunState("streaming");
    vi.advanceTimersByTime(1_200);
    setRunState("idle");
    expect(runElapsedEl().textContent).toBe("本轮 1.2s");
    // 轮二（清零重启——run 粒度独立）
    setRunState("starting");
    expect(runElapsedEl().textContent).toBe("0.0s"); // 上一轮定格残留清零
    setRunState("streaming");
    vi.advanceTimersByTime(700);
    setRunState("idle");
    expect(runElapsedEl().textContent).toBe("本轮 0.7s"); // 轮二独立终值（非累计 1.9s）
  });

  it("idle 后无新轮（连续 idle 事件）零重置零复活：定格值恒驻不因重复 idle 抖动", () => {
    setRunState("starting");
    vi.advanceTimersByTime(900);
    setRunState("streaming");
    setRunState("idle");
    expect(runElapsedEl().textContent).toBe("本轮 0.9s");
    setRunState("idle"); // 重复 idle（幂等——非转变点零动作）
    expect(runElapsedEl().textContent).toBe("本轮 0.9s");
    vi.advanceTimersByTime(1_000);
    expect(runElapsedEl().textContent).toBe("本轮 0.9s"); // 恒驻（终态后保留至下一轮 starting）
  });
});

// ---------- ③ flowTicker 共乘（零新增 setInterval——验收 3） ----------

describe("Issue #198 ③ flowTicker 共乘断言（零新增 setInterval）", () => {
  it("源面：main.ts / runElapsed.ts 可执行源零 setInterval / 零 clearInterval（驱动驻 render/messages.ts 单源）", () => {
    // #198 域体经 createFlowElapsed 订阅 flowSubscribers（render/messages.ts flowTicker 单源）——
    // run 级域自建 setInterval 即红（共乘纪律：#177 方案 2「驱动必须共乘单源」第三消费面延续）
    for (const src of [stripComments(mainSrc), stripComments(runElapsedSrc)]) {
      expect(src.match(/setInterval\(/g) ?? []).toHaveLength(0);
      expect(src.match(/clearInterval\(/g) ?? []).toHaveLength(0);
    }
    // 底座接线锚：runElapsed.ts 消费 createFlowElapsed + formatElapsed（messages.ts 单源导出）
    expect(stripComments(runElapsedSrc)).toContain("createFlowElapsed(");
    expect(stripComments(runElapsedSrc)).toContain("formatElapsed");
  });

  it("定时器计数：starting 起表后恰 1 个 interval（run 级域体独立 setInterval 即红）；idle 定格归零", () => {
    // jsdom rAF 已桩（beforeAll——interval 计数面 = 计时驱动 setInterval 恰 1 = flowTicker）
    expect(vi.getTimerCount()).toBe(0); // 空态零 interval（静止零开销）
    setRunState("starting");
    setRunState("streaming");
    expect(vi.getTimerCount()).toBe(1); // 恰 1 interval（run 级 + 块级卡域全订阅共享同一 ticker）
    vi.advanceTimersByTime(400);
    expect(vi.getTimerCount()).toBe(1); // 流动期恒 1（不随订阅数扩定时器）
    setRunState("idle");
    vi.advanceTimersByTime(TEST_FLOW_TICK_MS); // 末拍退订自清
    expect(vi.getTimerCount()).toBe(0); // 定格停表（idle 零悬挂 interval）
  });
});

// ---------- ④ #107 退役口径零回潮 + 载体锚（验收 4） ----------

describe("Issue #198 ④ #107 退役口径零回潮（STATE_TEXT 零复辟）+ 载体锚（usage-line 内部附段）", () => {
  it("STATE_TEXT 零复辟：#status-line DOM 零存在 + main.ts 可执行源零 STATE_TEXT/refreshStatusLine/statusLine", () => {
    expect(document.getElementById("status-line")).toBeNull(); // #107 退役载体零复活
    const exec = stripComments(mainSrc);
    expect(exec).not.toContain("STATE_TEXT");
    expect(exec).not.toContain("refreshStatusLine");
    expect(exec).not.toMatch(/statusLine/);
    // run-elapsed 独立附段非状态行复辟：载体 = usage-line 内部 span（非头部行/非 STATE_TEXT 拼段）
    expect(runElapsedEl().tagName).toBe("SPAN");
    expect(runElapsedEl().parentElement).toBe(usageEl()); // 附段载体锚（usage-line 内部）
  });

  it("载体锚：usage-line 环后追加 + 工具条行序零破坏（usage-line 子元素非直接子项——【批 P11/#205 重锚】#input-bottom 退役随迁 .input-toolbar）", () => {
    const bottom = document.getElementById("input-toolbar")!;
    const ids = [...bottom.children].map((c) => c.id || c.className);
    const idx = ids.indexOf("usage-line");
    expect(idx).toBe(1); // 既有行序（model-selector → usage-line → …——usage-row-rich 同锚）
    expect(ids[idx + 1]).not.toBe("btn-compact"); // 紧邻位非压缩钮（#198 附段零占行——子元素面）
    // 环后追加（usage-line 内：usage-ring 之前无其他——环首、附段次）
    const children = [...usageEl().children].map((c) => c.tagName);
    expect(children).toContain("svg"); // 环在位（#109/#116 缩制 16px 环）
    expect(children[children.length - 1]).toBe("SPAN"); // 附段殿后（环后）
    expect(children.indexOf("SPAN")).toBeGreaterThan(children.indexOf("svg"));
    // 交互面零触碰（#79 可展开语义保持：role/aria-expanded/t tabindex 不动）
    expect(usageEl().getAttribute("role")).toBe("button");
    expect(usageEl().getAttribute("aria-expanded")).toBe("false");
  });

  it("空态零占位（首生命周期前）：附段 hidden 零占位（① 首测前置同面；#116 恒 16px 环零文本占宽口径延续）", () => {
    // 本用例不驱动状态机（模块级计时态由同文件先序用例的定格残留面（保留至下一轮 starting
    // ——正文口径）——「从未起表」空态断言由 ① 首测前置亲证 hidden = true）；本用例收敛
    // 环本体零文本面（#109 常驻文本退役零回潮——附段独立于环）。
    // 环本体零文本（#109 常驻文本退役面零回潮——附段独立于环）
    expect((usageEl().querySelector(".usage-ring") as unknown as SVGElement).textContent).toBe("");
    // 附段若在位（定格残留态）文本仅计耗时域（无其他文本面混入）
    expect(runElapsedEl().textContent).toMatch(/^(?:|\d+\.\ds|本轮 \d+\.\ds)$/);
  });

  it("CSS 契约：.usage-run-elapsed mono/sm/降调（计时显示族三面同档——.toolcard-elapsed 同口径）+ hidden 零占位", () => {
    const css = read("webview/styles/styles.css");
    const rule = (css.match(/\.usage-run-elapsed\s*\{[^}]*\}/) ?? [""])[0];
    expect(rule).not.toBe("");
    expect(rule).toMatch(/font-family:\s*var\(--sd-font-mono\)/);
    expect(rule).toMatch(/font-size:\s*var\(--sd-font-sm\)/);
    expect(rule).toMatch(/opacity:\s*0\.75/);
    // [hidden] 全局守卫承接（#82）：display:none !important 压组件级显式 display——附段
    // hidden 切换视觉面生效（css 源锚）
    expect(css.replace(/\/\*[\s\S]*?\*\//g, "")).toMatch(/\[hidden\]\s*\{[^}]*display:\s*none\s*!important/);
  });
});
