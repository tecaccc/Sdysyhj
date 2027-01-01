// Issue #176（TASK-082-batchL-smoothcount）增值计数显示线性插值平滑单测：
//   ① 共享工具纯逻辑（webview/render/smoothCounter.ts——目标/显示分离 + 有界线性追赶
//     clamp(|Δ|/rate, min 400ms, max) 三档合一 + 首值 snap + 定格 snap + reset）；
//   ② 消费面 1 thinking.chars（MessageView.snippet 插值显示——突发 +230 到达后多步线性
//     逼近非一步跳达；小增量短爬升即达 = #164 既有终值回归零回退；
//     【批 P16/#217 改锚】驱动面 500ms 节流采样 → onFlowTick 100ms 流动拍采样（#164
//     THINKING_COUNT_REFRESH_MS 节流退役）——改锚语义核留痕：多步线性逼近/一步跳达红/
//     终值权威零漂移/snap 零滞留语义核零变化，断言取 500ms 观察位（拍位 5 拍）与旧口径
//     同时刻显示值同值；采样步长 500 → 100ms（观察位间 4 拍中间拍在屏——#217 流动感本体）；
//     finalize 定格后计数面随首行摘要覆盖、追赶中途值零滞留）；
//   ③ 消费面 2 usage 环形弧（running 增值面 rAF 帧驱动追赶——dashoffset/aria-valuenow/tier
//     随显示值、title/aria-valuetext 恒权威；运行结束（idle/aborted）定格 snap 权威终值
//     零漂移；回落/非运行态/空态即达）。
// P-18 纪律：判据值 = 本文件字面量独立锚定（TEST_EXPECTED_* / 期望文案与 dashoffset 字面），
//   不 import 被测实现常量作判据输入——实现常量漂移（追赶档/速率）即红；实现常量仅可作
//   驱动输入（推进观察窗）。
// 数值插值 ≠ 装饰动效（#176 方案 4）：本文件零 matchMedia 桩——jsdom 默认无 matchMedia =
//   #157 门控判「关」态下数值仍线性追赶（门控不适用口径的行为锚）。
// P-10 变异自证（/tmp 备份→变异→定向跑→还原，零仓库污染；演练结果留任务单
//   docs/tasks/TASK-082-batchL-smoothcount.md §4）：
//   变异 A「插值速率摘除」（THINKING_CHARS_SMOOTH_MAX_MS → 0 直跳）→ ② +230 多步断言红；
//   变异 B「定格 snap 摘除」（setRunState 去 refreshUsage 挂点）→ ③ 零漂移断言红；
//   变异 C「弧追赶档下调」（main.ts maxChaseMs 400 → 40）→ ③ 中途字面红；
//   变异 D「字符速率上调」（RATE 0.2 → 2.0）→ ② 多步断言红（115ms 窗 < 500ms 采样 = 单步）。
//   【批 P16 增补】变异面扩展见 docs/tasks/TASK-109-batchP16-thinkcount.md §3（#217 ①②③）。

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
import { createSmoothCounter, SMOOTH_CHASE_MIN_MS } from "../../webview/render/smoothCounter";
import { MessageView } from "../../webview/render/messages";

// ---------- P-18：判据字面量（测试侧独立锚定——与实现常量解耦，漂移即红） ----------

/** 追赶时长下限判据（Issue #176 方案节「~400ms」字面）：小增量固定档。 */
const TEST_EXPECTED_CHASE_MIN_MS = 400;
/** usage 弧固定追赶档判据（研发定夺留痕口径：弧面恒 min 档线性逼近；rAF 采样 16ms 帧对齐）。 */
const TEST_EXPECTED_RING_CHASE_MS = 400;
/** rAF 帧对齐推进步长（fake timers rAF 16ms 帧——步长 = 帧整数倍，帧边界采样确定性）。 */
const TEST_FRAME_STEP_MS = 80;

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const mainSrc = fs.readFileSync(path.join(root, "webview", "main.ts"), "utf8");
// 【批 N 重锚归因（TASK-084）】#176 弧域函数族随用量计量域纯搬运至 ./main/usageMeter.ts
// （结构锚路径替换式机械重锚，断言语义零放宽；setRunState 挂点锚改锁钩调用点+钩体双面）。
const usageMeterSrc = fs.readFileSync(path.join(root, "webview", "main", "usageMeter.ts"), "utf8");
/** 剥注释（// 与块注两形）——#107 轮 D 教训：grep 判据不得被注释文本救活（假阴性）。 */
const stripComments = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/[^\n]*/g, "$1");

// ---------- ① 共享工具纯逻辑（注入时钟——零 DOM 零定时器面） ----------

describe("Issue #176 ① smoothCounter 纯逻辑：目标/显示分离 + 有界线性追赶三档合一", () => {
  it("突发 +230 速率封顶档：1150ms 追赶窗内按 0.2 字符/ms 恒速多步线性逼近（非一步跳达）", () => {
    let t = 0;
    const c = createSmoothCounter({ maxRatePerMs: 0.2, maxChaseMs: 2400, now: () => t });
    c.setTarget(8); // 首值即达（无前驱显示值）
    expect(c.display).toBe(8);
    t = 600;
    c.setTarget(238); // +230 突发（Issue 正文诊断形态）：|230|/0.2 = 1150ms 追赶窗
    const step1 = c.advance(); // t=600：追赶起点，显示值仍 8（零瞬时跳变）
    expect(step1).toBe(8);
    t = 1100;
    const step2 = c.advance(); // 追赶 500ms → 8 + 230×(500/1150) = 108
    expect(step2).toBe(108);
    t = 1600;
    const step3 = c.advance(); // 追赶 1000ms → 208
    expect(step3).toBe(208);
    expect(c.isSettled()).toBe(false); // 追赶在途
    t = 1750;
    const step4 = c.advance(); // 追赶 1150ms → 精确落值权威目标（赋值口径零浮点残差）
    expect(step4).toBe(238);
    expect(c.isSettled()).toBe(true);
    // 多步判定：+230 未一步跳达（中途两采样点均 ≠ 权威终值且单调递增）
    expect(step2).not.toBe(238);
    expect(step3).not.toBe(238);
    expect(step3).toBeGreaterThan(step2);
  });

  it("小增量固定时长档：|Δ|/rate < 400ms 落 min 档（Issue 方案节 ~400ms 字面）——半程 50%、全程精确", () => {
    let t = 0;
    const c = createSmoothCounter({ maxRatePerMs: 0.2, maxChaseMs: 2400, now: () => t });
    c.setTarget(8);
    t = 100;
    c.setTarget(10); // |Δ|=2 → 10ms < min 档 → 恒 400ms 线性逼近
    t = 300;
    expect(c.advance()).toBe(9); // 追赶 200/400 = 半程
    t = 500;
    expect(c.advance()).toBe(10); // 追赶完成：精确 = 权威
    expect(c.isSettled()).toBe(true);
  });

  it("特大增量上限封顶档：|Δ|/rate > maxChaseMs → 时长封顶（追赶窗有界，不随增量无限拉长）", () => {
    let t = 0;
    const c = createSmoothCounter({ maxRatePerMs: 0.2, maxChaseMs: 2400, now: () => t });
    c.setTarget(0);
    t = 1000;
    c.setTarget(10_000); // 50000ms → 封顶 2400ms
    t = 2200;
    const mid = c.advance(); // 封顶窗半程 → 5000
    expect(mid).toBe(5000);
    t = 3400;
    expect(c.advance()).toBe(10_000); // 封顶窗全程精确落值
    expect(c.isSettled()).toBe(true);
  });

  it("定格 snap：追赶中途 snap → 显示值立即 = 权威目标（零漂移）", () => {
    let t = 0;
    const c = createSmoothCounter({ maxRatePerMs: 0.2, maxChaseMs: 2400, now: () => t });
    c.setTarget(8);
    t = 1000;
    c.setTarget(238);
    t = 1500;
    c.advance(); // 追赶中途（显示值 108）
    expect(c.display).toBe(108);
    c.snap(); // 定格路径
    expect(c.display).toBe(238); // 立即权威终值（非追赶中途值）
    expect(c.isSettled()).toBe(true);
  });

  it("中途重定目标：自「最近已显示值」续追（屏上值锚——无双计已显示进度）+ 同刻 advance 幂等", () => {
    let t = 0;
    const c = createSmoothCounter({ maxRatePerMs: 0.2, maxChaseMs: 2400, now: () => t });
    c.setTarget(8);
    t = 1000;
    c.setTarget(238); // 追赶 1150ms：1000 → 2150
    t = 1500;
    expect(c.advance()).toBe(108);
    expect(c.advance()).toBe(108); // 同刻幂等
    t = 1600;
    c.setTarget(288); // 中途重定目标：自显示值 108 续追，|180|/0.2 = 900ms → 2500 落值
    t = 2050;
    expect(c.advance()).toBe(108 + 180 * (450 / 900)); // = 198
    t = 2500;
    expect(c.advance()).toBe(288);
    expect(c.isSettled()).toBe(true);
  });

  it("reset 空态：显示值语义清空（下一已知值按首值即达——不杜撰 0 起点追赶）+ 同值 setTarget 幂等", () => {
    let t = 0;
    const c = createSmoothCounter({ maxRatePerMs: 0.2, maxChaseMs: 2400, now: () => t });
    c.setTarget(238);
    c.reset();
    expect(c.display).toBe(0);
    expect(c.isSettled()).toBe(false); // 空态 ≠ 已达 0（无数据不杜撰）
    t = 1000;
    c.setTarget(50);
    expect(c.display).toBe(50); // 首值即达（reset 后非 0→50 追赶）
    c.setTarget(50); // 同值幂等零动作
    expect(c.isSettled()).toBe(true);
    expect(c.advance()).toBe(50); // 幂等推进不回退
  });

  it("追赶时长下限 = Issue 方案节 ~400ms 字面（实现常量与判据一致性——漂移即红）", () => {
    expect(SMOOTH_CHASE_MIN_MS).toBe(TEST_EXPECTED_CHASE_MIN_MS);
  });
});

// ---------- ② 消费面 1：thinking.chars snippet 插值显示 ----------

describe("Issue #176 ② thinking.chars 突发增量插值（【批 P16/#217 改锚】流动拍采样多步线性逼近 + 定格零滞留）", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const snippetOf = (view: MessageView): string =>
    (view.root.querySelector(".thinking-snippet") as HTMLElement).textContent ?? "";

  it("突发 +230：流动拍采样分多步线性逼近（108 → 208 → 238，非一步跳达）+ 终值 = 权威零漂移", () => {
    const view = new MessageView("sc1", "assistant", () => {});
    view.thinkingDelta(0, "12345678"); // 首批 8 字符（首值即达）
    vi.advanceTimersByTime(100); // 首流动拍（10Hz——#217 同拍驱动）
    expect(snippetOf(view)).toBe("8 字符");
    view.thinkingDelta(0, "x".repeat(230)); // +230 突发（Issue 正文诊断形态）
    expect(snippetOf(view)).toBe("8 字符"); // 到达瞬间零跳变（显示值分离——拍点前不刷）
    vi.advanceTimersByTime(500); // t=600：追赶 500/1150 → 108（拍位 5 拍均在屏——10Hz 流动）
    expect(snippetOf(view)).toBe("108 字符");
    vi.advanceTimersByTime(500); // t=1100：追赶 1000/1150 → 208
    expect(snippetOf(view)).toBe("208 字符");
    expect(snippetOf(view)).not.toBe("238 字符"); // 多步判定：未一步跳达
    vi.advanceTimersByTime(500); // t=1600：追赶完成（t=1250 精确落值）→ 权威
    expect(snippetOf(view)).toBe("238 字符");
    expect(snippetOf(view)).not.toContain("208"); // 终值 = 权威 charCount（零漂移）
  });

  it("小增量回归：短爬升后即达终值（#164 既有终值语义零回退——插值层不滞后小增量的终值）", () => {
    const view = new MessageView("sc2", "assistant", () => {});
    view.thinkingDelta(0, "12345678");
    vi.advanceTimersByTime(100); // 首流动拍
    expect(snippetOf(view)).toBe("8 字符");
    view.thinkingDelta(0, "90"); // +2（小增量——既有用例口径同源）
    vi.advanceTimersByTime(500); // min 档 400ms = 4 拍短爬升：观察位 500ms 即达终值
    expect(snippetOf(view)).toBe("10 字符");
  });

  it("定格 snap：追赶中途 finalize → snippet 即切首行摘要、计数中途值零滞留（推进 2s 不复活）", () => {
    const view = new MessageView("sc3", "assistant", () => {});
    view.thinkingDelta(0, "12345678");
    vi.advanceTimersByTime(100); // 首流动拍
    expect(snippetOf(view)).toBe("8 字符");
    view.thinkingDelta(0, "y".repeat(230)); // 追赶在途（权威 238）
    vi.advanceTimersByTime(500); // t=600：显示 108（追赶中途——拍位流动）
    expect(snippetOf(view)).toBe("108 字符");
    // finalize 定格：freezeTiming snap + snippet 切权威首行摘要（计数面随终稿覆盖）
    view.finalize({
      id: "sc3",
      role: "assistant",
      blocks: [{ type: "thinking", text: "first line of final thought\nsecond line" }],
      timestamp: 1_770_000_000_000,
    });
    expect(snippetOf(view)).toBe("first line of final thought"); // 首行摘要（非任何中途计数值）
    vi.advanceTimersByTime(2000); // 定格后推进：计数不复活、中途值不滞留
    expect(snippetOf(view)).toBe("first line of final thought");
    expect(snippetOf(view)).not.toMatch(/\d+ 字符/);
  });
});

// ---------- ③ 消费面 2：usage 环形弧 percent 插值 ----------

describe("Issue #176 ③ usage 弧插值（running 增值面 rAF 帧追赶 + 定格 snap 权威零漂移）", () => {
  let panel: ChatPanel | null = null;

  let workDir = "";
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
    workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-smoothcount-"));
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
    (window as unknown as Record<string, unknown>).acquireVsCodeApi = () => ({
      postMessage: (): void => {},
      getState: (): undefined => undefined,
      setState: (): void => {},
    });
    await import("../../webview/main");
  });
  afterAll(() => {
    panel?.dispose();
    // R-84 处置（第 58 轮）：mkdtemp 工作目录清理（R-57 同族——/tmp sdysyhj-smoothcount
    // ×47 泄漏;P-41 卫生条款先于人类裁决先行兑现）
    try {
      fs.rmSync(workDir, { recursive: true, force: true });
    } catch {
      /* 清理失败不影响测试结果（Windows 文件锁等场景兜底） */
    }
  });
  beforeEach(() => {
    vi.useFakeTimers();
    // 计量态基线复位：空态（counter reset + 空弧）→ 每例首值为首值即达口径。
    // 【#178（批 O3）重锚归因】新增 run 起始基线复位序（starting → idle）——生产链每轮
    // run_state 必经 starting（resetUsageSpeedBaseline：lastUsageSample/liveSpeed 归零）；
    // 补入后跨例残留样本不再泄入速率面（旧 fixture 直发 streaming/idle 跳过 starting，
    // 前例 lastUsageSample 残留 + fake 时钟逐例重基 → 假 elapsed → 幻速率 → #178 外推面
    // 被污染；断言语义零改动，仅隔离性修复——#176 既有断言面不变）。
    window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state: "starting" } }));
    window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state: "idle" } }));
    window.dispatchEvent(new MessageEvent("message", { data: { kind: "usage_info", totalTokens: null, contextWindow: 200_000 } }));
  });
  afterEach(() => {
    vi.useRealTimers();
    window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state: "idle" } }));
  });

  const usageEl = (): HTMLElement => document.getElementById("usage-line") as HTMLElement;
  const ringEl = (): HTMLElement => usageEl().querySelector("svg.usage-ring") as unknown as HTMLElement;
  const fillEl = (): HTMLElement => usageEl().querySelector("circle.usage-ring-fill") as unknown as HTMLElement;
  const sendUsage = (tokens: number | null, contextWindow: number | null = 200_000): void => {
    window.dispatchEvent(
      new MessageEvent("message", { data: { kind: "usage_info", totalTokens: tokens, contextWindow } })
    );
  };
  const setRunState = (state: string): void => {
    window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
  };

  it("突发增值追赶：running 5% → 25% 经 ~400ms 固定档分多步线性逼近（rAF 帧采样 5 步非一步跳达）", () => {
    sendUsage(10_000); // idle 首值即达（初值 snap——无前驱显示值）
    expect(fillEl().getAttribute("stroke-dashoffset")).toBe("95");
    setRunState("starting");
    sendUsage(50_000); // 25%（running 增值面——Issue 正文「宿主推送到达即跳」修向面）
    expect(fillEl().getAttribute("stroke-dashoffset")).toBe("95"); // 到达瞬间零跳变（显示值分离）
    // rAF 帧对齐推进（80ms = 5 帧整数倍）：5→25 线性插值 → dashoffset 95→75 分 5 步
    for (const expected of ["91", "87", "83", "79"]) { // 显示值 9% / 13% / 17% / 21%
      vi.advanceTimersByTime(TEST_FRAME_STEP_MS);
      expect(fillEl().getAttribute("stroke-dashoffset")).toBe(expected);
      expect(fillEl().getAttribute("stroke-dashoffset")).not.toBe("75"); // 多步判定：未一步跳达
    }
    vi.advanceTimersByTime(TEST_FRAME_STEP_MS); // t=400：追赶完成
    expect(fillEl().getAttribute("stroke-dashoffset")).toBe("75"); // 终值 = 权威 25%（零漂移）
    expect(ringEl().getAttribute("aria-valuenow")).toBe("25");
  });

  it("aria-valuenow / tier 随显示值驱动（弧视觉三属性同源显示值）：中途 valuenow = 中途值 + tier 随显示值跨档", () => {
    sendUsage(140_000); // 70%（idle 首值即达——tier 基档）
    expect(fillEl().getAttribute("class")).toBe("usage-ring-fill");
    setRunState("streaming");
    sendUsage(190_000); // 95% 权威目标（70→95 追赶 400ms——中途跨 75 档）
    vi.advanceTimersByTime(TEST_FRAME_STEP_MS * 2); // t=160：显示值 80%（tier warn 随显示值）
    expect(ringEl().getAttribute("aria-valuenow")).toBe("80"); // valuenow = 显示值（非权威 95）
    expect(fillEl().getAttribute("class")).toBe("usage-ring-fill usage-tier-warn");
    expect(fillEl().getAttribute("stroke-dashoffset")).toBe("20");
    vi.advanceTimersByTime(TEST_FRAME_STEP_MS * 3); // t=400：显示值 95%（tier error）
    expect(ringEl().getAttribute("aria-valuenow")).toBe("95");
    expect(fillEl().getAttribute("class")).toBe("usage-ring-fill usage-tier-error");
    expect(fillEl().getAttribute("stroke-dashoffset")).toBe("5");
  });

  it("title / aria-valuetext 恒权威口径（研发定夺留痕）：追赶中途即呈权威数值（插值仅为弧视觉面）", () => {
    sendUsage(10_000);
    setRunState("starting");
    sendUsage(50_000); // 25% 目标，追赶在途
    vi.advanceTimersByTime(TEST_FRAME_STEP_MS); // t=80：显示值 9%（追赶中途）
    expect(ringEl().getAttribute("aria-valuetext")).toContain("50k / 200k (25%)"); // 权威 25%（非 9%）
    expect(ringEl().getAttribute("aria-valuetext")).toContain("剩 150k");
    expect(usageEl().title).toContain("50,000"); // hover title = 权威 tokens
    expect(usageEl().title).not.toContain("9,000");
  });

  it("定格 snap：追赶中途 run_state 离开 running（idle）→ 弧立即落权威终值（零漂移，零定时推进）", () => {
    sendUsage(10_000); // 5%
    setRunState("streaming");
    sendUsage(190_000); // 95% 权威目标（追赶在途）
    vi.advanceTimersByTime(TEST_FRAME_STEP_MS * 2); // t=160：显示值 41%（5 + 90×160/400，追赶中途）
    expect(fillEl().getAttribute("stroke-dashoffset")).not.toBe("5");
    setRunState("idle"); // 运行结束 = 弧面 finalize（freeze 路径）
    expect(fillEl().getAttribute("stroke-dashoffset")).toBe("5"); // 立即权威 95%（零漂移）
    expect(ringEl().getAttribute("aria-valuenow")).toBe("95");
    vi.advanceTimersByTime(2000); // 定格后推进零变化（snap 后静止）
    expect(fillEl().getAttribute("stroke-dashoffset")).toBe("5");
  });

  it("非运行态到达即达（idle snap——既有终值语义零回退）+ 回落 snap（权威上下文切换非增值流）", () => {
    sendUsage(50_000); // idle：25% 立即权威（零追赶）
    expect(fillEl().getAttribute("stroke-dashoffset")).toBe("75");
    expect(ringEl().getAttribute("aria-valuenow")).toBe("25");
    setRunState("starting");
    sendUsage(5_000); // 回落 3%（压缩/会话切换类——回落即达，插值域 = 增长面留痕）
    expect(fillEl().getAttribute("stroke-dashoffset")).toBe("97");
    vi.advanceTimersByTime(1000); // 无追赶帧（回落零插值）
    expect(fillEl().getAttribute("stroke-dashoffset")).toBe("97");
  });

  it("空态撤销在途追赶（无数据不杜撰 0——挂起帧不渲染中途值）", () => {
    sendUsage(10_000);
    setRunState("streaming");
    sendUsage(190_000); // 追赶在途
    vi.advanceTimersByTime(TEST_FRAME_STEP_MS); // t=80：显示值 24%
    sendUsage(null, 200_000); // 空态到达（tokens 未知）
    expect(fillEl().getAttribute("stroke-dashoffset")).toBe("100"); // 空弧（零进度弧语义保持）
    expect(ringEl().getAttribute("aria-valuenow")).toBeNull(); // 不闪 0 不杜撰
    vi.advanceTimersByTime(1000); // 在途追赶帧已撤销：空态面不被中途值覆盖
    expect(fillEl().getAttribute("stroke-dashoffset")).toBe("100");
    expect(ringEl().getAttribute("aria-valuenow")).toBeNull();
    // 空态后下一已知值：首值即达口径（不杜撰 0 起点追赶）
    setRunState("starting");
    sendUsage(100_000); // 50%
    expect(fillEl().getAttribute("stroke-dashoffset")).toBe("50");
  });

  it("结构锚：弧视觉三属性随显示值单源（renderUsageArc）+ 定格挂点在 setRunState（snap 摘除即红面）", () => {
    // P-10 变异 B 面：setRunState 定格挂点存在性（refreshUsage 单源重渲染——非运行态即 snap 路径）。
    // 【批 N 重锚】双面锚：main.ts 锁钩调用点（snapUsageMeterOnRunEnd——批 N 域搬迁后 setRunState
    // 的 snap 挂点），usageMeter.ts 锁钩体（refreshUsage 调用——单源重渲染零变更）。
    expect(mainSrc).toContain("snapUsageMeterOnRunEnd();");
    expect(usageMeterSrc).toContain("refreshUsage(lastUsageTokens, lastUsageContextWindow)");
    // 消费面驱动共乘留痕锚：零新增 setInterval/setTimeout（rAF 帧设施自续 + 节流自续——#155 先例）。
    // 判据剥注释口径（#107 轮 D：注释文本不救活判据）。
    const usageZone = stripComments(
      usageMeterSrc.slice(usageMeterSrc.indexOf("const usageArcCounter"), usageMeterSrc.indexOf("function handleUsageInfo"))
    );
    expect(usageZone).not.toMatch(/setInterval|setTimeout/); // 弧追赶域零定时器（rAF 帧设施）
    expect(usageZone).toContain("requestAnimationFrame");
  });
});
