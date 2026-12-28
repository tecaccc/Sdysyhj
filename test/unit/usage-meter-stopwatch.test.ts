// Issue #178（批 O3，TASK-087）计量表秒表化单测：运行期按实测速率（A-④ liveSpeed）连续走秒。
// 断言口径（Issue #178 验收 1~5；正文权威——无 token 公共 GET 复核全文留任务单 §1）：
//   ① 速率外推走秒：running 期间弧显示值 += liveSpeed × 帧间隔（帧级时序断言：显示值增量
//     ≈ liveSpeed × elapsed——百分比域换算 liveSpeed × 100 / 窗口）；秒表式连续爬升（多步
//     单调递增非跳格）；rAF 自续环（#176 同构：静止零开销、隐藏窗冻结显形恢复）；
//   ② 权威校正两路：低估 → 既有 chase 平滑收敛至权威；外推超 Shoot（显示值 > 权威目标）→
//     回落 snap（#176 增长面留痕口径的补充面——回落本就 snap 零冲突）；
//   ③ 防虚增三纪律零外推：liveSpeed === null（无测量不杜撰——「无测量轮不显速度」同构）/
//     样本停更超窗停摆（30s 研发定夺留痕）/ idle（非运行）三路径零走秒；外推上界 =
//     权威值 + 速度 × 超窗（封顶包络断言）；
//   ④ 语义纪律抽查：外推仅驱动弧视觉三属性（dashoffset/aria-valuenow/tier）；
//     aria-valuetext / hover title 恒权威数字（#176 方案 4 口径延续）；
//   ⑤ #176 插值全量回归由 smooth-counter.test.ts ③ 既有 7 例承接（本文件零重复断言面，
//     仅补基线复位隔离序——断言语义零改动）。
// P-18 纪律：停摆窗判据 = 本文件字面量 TEST_EXPECTED_STALE_MS = 30_000（不 import 被测
//   实现常量作判据输入——USAGE_EXTRAP_STALE_MS 漂移即红）。
// 帧对齐口径：样本间隔与推进步长均为 16ms 整数倍（sinon rAF 以 fake 时钟原点 16ms 栅格
//   连发——离栅格采样时刻会落栅格前帧，帧级精确断言需样本/推进栅格对齐；#176 既有 80ms
//   步长同族口径）。
// P-10 变异自证红点锚定（/tmp 备份→变异→定向跑→还原，零仓库污染；结果留任务单 §4）：
//   变异 1「外推增量摘除」（增量函数返 0）→ ① 走秒断言红；变异 2「停摆窗摘除」（帧环
//   walking 判据去超窗项）→ ③ 停摆断言红；变异 3「基点重定摘除」（refreshUsage rebase
//   块删除）→ ② 回落 snap 断言红（外推在途时回落误入 chase 路径）。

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

// ---------- P-18：判据字面量（测试侧独立锚定——与实现常量解耦，漂移即红） ----------

/** 样本停更停摆窗判据（Issue 方案 3「建议 30s 研发定夺留痕」——测试侧字面锚）。 */
const TEST_EXPECTED_STALE_MS = 30_000;
/** rAF 帧对齐推进步长（smooth-counter ③ 同口径：80ms = 16ms 栅格整数倍，帧边界采样确定性）。 */
const TEST_FRAME_STEP_MS = 80;
/** #176 追赶档判据（既有 min 档 400ms——追赶收敛窗推进用；16ms 栅格整数倍）。 */
const TEST_CHASE_SETTLE_MS = 400;
/** 走秒速率样本间隔（16ms 栅格整数倍——样本时刻落栅格，帧级断言确定性）。 */
const TEST_SAMPLE_INTERVAL_MS = 4_096;
/** 走秒速率 2000 tok/s 的样本对差值（interval × 2 tok/ms → Δ = 8_192）。 */
const TEST_DELTA_TOKENS_AT_2K_TPS = 2 * TEST_SAMPLE_INTERVAL_MS;

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const usageMeterSrc = fs.readFileSync(path.join(root, "webview", "main", "usageMeter.ts"), "utf8");
/** 剥注释（// 与块注两形）——#107 轮 D 教训：grep 判据不得被注释文本救活（假阴性）。 */
const stripComments = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/[^\n]*/g, "$1");

let workDir = "";
let panel: ChatPanel | null = null;

beforeAll(async () => {
  const fakeWebview = {
    cspSource: "https://test.vscode-cdn.net",
    asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
    options: {},
    html: "",
    postMessage: (): Promise<boolean> => Promise.resolve(true),
    onDidReceiveMessage: (): { dispose(): void } => ({ dispose: () => {} }),
  };
  const bridge = { onAny: (): (() => void) => () => {} } as unknown as PiBridge;
  workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-usage-stopwatch-"));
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
  try {
    fs.rmSync(workDir, { recursive: true, force: true });
  } catch {
    /* 清理失败不影响测试结果（Windows 文件锁等场景兜底） */
  }
});

beforeEach(() => {
  vi.useFakeTimers();
  // 计量态基线复位（生产 run 起始序：starting 基线归零 → idle → 空态弧）——跨例样本/速率
  // 残留零泄漏（fake 时钟逐例重基，残留样本会伪造 elapsed → 幻速率污染外推面）。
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
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "usage_info", totalTokens: tokens, contextWindow } }));
};
const setRunState = (state: string): void => {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
};
/** 弧显示值（自 dashoffset 反解：display = 100 - dashoffset；Number 域消除浮点串噪音）。 */
const displayPercent = (): number => 100 - Number(fillEl().getAttribute("stroke-dashoffset"));

/** 速率样本对注入（intervalMs 须为 16ms 栅格整数倍）：起 running → 首样本 → 推进 → 次样本
 *  （差值建立 liveSpeed = Δ / interval；百分比速率 = liveSpeed × 100 / 200k 窗口）。 */
function armLiveSpeed(firstTokens: number, secondTokens: number, intervalMs: number): void {
  setRunState("streaming");
  sendUsage(firstTokens);
  vi.advanceTimersByTime(intervalMs);
  sendUsage(secondTokens);
}

// ---------- ① 速率外推走秒（帧级时序断言——显示值增量 ≈ liveSpeed × elapsed） ----------

describe("Issue #178 ① 速率外推走秒：running 期间弧按实测速率连续爬升（秒表式非跳格）", () => {
  it("走秒帧级断言：显示值增量 ≈ liveSpeed × elapsed（2000 tok/s → 1%/s → 80ms 帧 0.08%）；多步单调连续", () => {
    // 样本对：20_000 →（4.096s）→ 28_192 = 2000 tok/s（窗口 200k → 1%/s）；权威 14%
    armLiveSpeed(20_000, 20_000 + TEST_DELTA_TOKENS_AT_2K_TPS, TEST_SAMPLE_INTERVAL_MS);
    vi.advanceTimersByTime(TEST_CHASE_SETTLE_MS); // 追赶收敛（10 → 14，400ms 档）+ 外推同帧叠加
    const atSettle = displayPercent();
    expect(atSettle).toBeGreaterThan(14); // 收敛点已叠加外推增量（> 权威 14%——走秒在途）
    // 连续 3 步（80ms 帧）：增量 ≈ 2000 tok/s × 0.08s → 百分比域 0.08%（1%/s × 80ms）
    let prev = atSettle;
    for (let i = 0; i < 3; i++) {
      vi.advanceTimersByTime(TEST_FRAME_STEP_MS);
      const cur = displayPercent();
      expect(cur).toBeGreaterThan(prev); // 连续爬升（秒表式——非整秒跳格）
      expect(cur - prev).toBeCloseTo(0.08, 5); // 帧级增量 ≈ liveSpeed × elapsed（百分比域换算）
      prev = cur;
    }
    // 总外推 = 速率 × 自次样本起真实墙钟（400 + 3×80 = 640ms → 0.64%）
    expect(prev - 14).toBeCloseTo(1 * ((TEST_CHASE_SETTLE_MS + 3 * TEST_FRAME_STEP_MS) / 1000), 5);
  });

  it("走秒域 rAF 自续环结构锚（#176 同构保持）：弧驱动域零 setInterval/setTimeout + 停摆窗在位", () => {
    const zone = stripComments(
      usageMeterSrc.slice(usageMeterSrc.indexOf("const usageArcCounter"), usageMeterSrc.indexOf("function handleUsageInfo"))
    );
    expect(zone).toContain("requestAnimationFrame"); // rAF 帧设施自续（非定时器族）
    expect(zone).not.toMatch(/setInterval|setTimeout/); // 弧驱动域零定时器（#155 反面形态防线）
    expect(zone).toContain("USAGE_EXTRAP_STALE_MS"); // 停摆窗在弧驱动域（判据字面由测试侧锚）
  });
});

// ---------- ② 权威校正（usage_info 到达收敛至权威——超 Shoot 回落 / 低估爬升两路） ----------

describe("Issue #178 ② 权威校正：样本到达弧收敛权威值（回落 snap / 低估 chase 两路）", () => {
  it("低估爬升：外推显示值 < 新权威 → 既有 chase 平滑收敛（基点重定不回跳 + 收敛窗外推续行）", () => {
    // 样本对 20_000 →（1.024s）→ 22_048 = 2000 tok/s（外推低估）；1.024s 后权威跳 40_000 → 20%
    armLiveSpeed(20_000, 20_000 + 2 * 1_024, 1_024);
    vi.advanceTimersByTime(1_024); // 外推在途：11% + 1%/s × 1.024s ≈ 12.024%
    const before = displayPercent();
    expect(before).toBeGreaterThan(11); // 外推叠加面在位（> 权威 11%）
    sendUsage(40_000); // 权威 20%（外推低估 → chase）
    const atArrival = displayPercent();
    expect(atArrival).toBeCloseTo(before, 5); // 基点重定：追赶起点 = 屏上有效显示值（校正不回跳）
    expect(atArrival).toBeLessThan(20); // 未一步跳达权威（chase 在途）
    vi.advanceTimersByTime(TEST_CHASE_SETTLE_MS);
    // 收敛至权威（20% + 收敛窗外推增量——权威校正后走秒自新样本基线续行；校正样本对同步
    // 更新 liveSpeed（A-④ 逐样本对实测语义）——续行速率 = 新测量速率，测试侧第一性原理直算）
    const correctionRatePerSec = ((40_000 - 22_048) / (1_024 / 1000)) * (100 / 200_000);
    expect(displayPercent() - 20).toBeCloseTo(correctionRatePerSec * (TEST_CHASE_SETTLE_MS / 1000), 5);
  });

  it("外推超 Shoot 回落：外推显示值 > 新权威 → 立即 snap 权威（回落零追赶——#176 回落面零冲突）", () => {
    // 样本对 20_000 →（1.024s）→ 40_480 = 20_000 tok/s（10%/s 高估外推）；2.048s 后权威 42_000 → 21%
    armLiveSpeed(20_000, 40_480, 1_024);
    vi.advanceTimersByTime(2_048);
    expect(displayPercent()).toBeGreaterThan(20 + 20); // 外推显示 ≈ 20% + 10%/s × 2.048s = 40.48%（超 Shoot 在位）
    sendUsage(42_000); // 权威 21% < 显示 40.48% → 回落 snap
    expect(displayPercent()).toBe(21); // 立即落权威（零追赶帧——#176 回落 snap 语义）
    vi.advanceTimersByTime(TEST_FRAME_STEP_MS);
    // snap 后走秒自权威基线续行（校正样本对同步更新 liveSpeed——续行速率 = 新测量速率）
    const snapRatePerSec = ((42_000 - 40_480) / (2_048 / 1000)) * (100 / 200_000);
    expect(displayPercent() - 21).toBeCloseTo(snapRatePerSec * (TEST_FRAME_STEP_MS / 1000), 5);
  });
});

// ---------- ③ 防虚增纪律（null 不外推 / 停更超窗停摆 / idle 三路径零外推 + 封顶包络） ----------

describe("Issue #178 ③ 防虚增：liveSpeed null / 样本停超窗 / idle 三路径零外推 + 封顶包络", () => {
  it("liveSpeed === null 零外推（无测量不杜撰——单样本无速率，推进零走秒）", () => {
    setRunState("streaming");
    sendUsage(50_000); // 首样本（无前驱差值——liveSpeed null）
    const at = displayPercent();
    expect(at).toBe(25); // 首值即达权威
    vi.advanceTimersByTime(2_000);
    expect(displayPercent()).toBe(at); // 零走秒（无速率不杜撰增量）
  });

  it("样本停更超窗停摆：跨停摆窗后走秒停（增量冻结）；封顶包络 = 权威 + 速度 × 超窗不越界", () => {
    armLiveSpeed(20_000, 20_000 + TEST_DELTA_TOKENS_AT_2K_TPS, TEST_SAMPLE_INTERVAL_MS); // 2000 tok/s → 1%/s；权威 14%
    vi.advanceTimersByTime(TEST_EXPECTED_STALE_MS - 1_000); // 停摆窗内走秒（≈29s 增量在途）
    expect(displayPercent()).toBeGreaterThan(14 + 28); // 走秒累计 ≈ 42.99%（窗内增量几乎满程）
    vi.advanceTimersByTime(1_500); // 跨停摆窗（样本停更 ≈30.5s）：末帧走满窗内增量后停摆
    const frozenAt = displayPercent();
    expect(frozenAt).toBeLessThanOrEqual(14 + 1 * (TEST_EXPECTED_STALE_MS / 1000)); // 封顶包络：权威 + 速度 × 超窗（≤ 44%）
    vi.advanceTimersByTime(10_000); // 停更 40s+：停摆后零新走秒
    expect(displayPercent()).toBe(frozenAt); // 停摆：增量冻结（样本停更超窗不杜撰）
  });

  it("idle 零外推（非运行态走秒停——定格 snap 权威后推进零变化）", () => {
    armLiveSpeed(20_000, 20_000 + TEST_DELTA_TOKENS_AT_2K_TPS, TEST_SAMPLE_INTERVAL_MS);
    vi.advanceTimersByTime(1_000); // 走秒在途
    expect(displayPercent()).toBeGreaterThan(14);
    setRunState("idle"); // 运行结束：定格 snap 权威（#176 既有面）
    expect(displayPercent()).toBe(14); // 立即落权威终值（外推增量不滞留——零漂移）
    vi.advanceTimersByTime(5_000);
    expect(displayPercent()).toBe(14); // idle 零走秒（推进零变化）
  });
});

// ---------- ④ 隐藏窗冻结显形恢复 + 语义纪律抽查（三属性外推 / 双通道恒权威） ----------

describe("Issue #178 ④ 隐藏窗冻结显形恢复（rAF 停摆语义）+ 弧视觉三属性外推 / 双通道恒权威", () => {
  it("显形恢复追平真实墙钟：长帧间隔（隐藏窗恢复形态）后增量 = 速率 × 真实经过（< 停摆窗）", () => {
    armLiveSpeed(20_000, 20_000 + TEST_DELTA_TOKENS_AT_2K_TPS, TEST_SAMPLE_INTERVAL_MS); // 1%/s
    vi.advanceTimersByTime(TEST_CHASE_SETTLE_MS); // 追赶收敛 + 外推 0.4%
    const hiddenGapMs = 9_984; // 单步长帧（隐藏窗冻结 → 显形恢复形态；16ms 栅格整数倍）
    vi.advanceTimersByTime(hiddenGapMs);
    // 恢复帧按真实墙钟追平：14% + 1%/s ×（400 + 9984）ms ≈ 24.384%（非冻结前值——秒表墙钟在途）
    expect(displayPercent() - 14).toBeCloseTo(1 * ((TEST_CHASE_SETTLE_MS + hiddenGapMs) / 1000), 5);
  });

  it("弧视觉三属性随外推显示值驱动：valuenow 连续爬升 + tier 随显示值跨档（74 基档 → 75+ warn）", () => {
    // 权威 74%（140_000 → 148_192，2000 tok/s → 1%/s）——外推走秒跨 75 tier 档
    armLiveSpeed(140_000, 140_000 + TEST_DELTA_TOKENS_AT_2K_TPS, TEST_SAMPLE_INTERVAL_MS);
    vi.advanceTimersByTime(TEST_CHASE_SETTLE_MS); // 收敛 74% + 外推 0.4%（tier 基档）
    expect(fillEl().getAttribute("class")).toBe("usage-ring-fill"); // 74.4% 基档（< 75）
    const vnowBefore = Number(ringEl().getAttribute("aria-valuenow"));
    vi.advanceTimersByTime(1_600); // 走秒 74.4 → 76.0（跨 75 档）
    const vnowAfter = Number(ringEl().getAttribute("aria-valuenow"));
    expect(vnowAfter).toBeGreaterThan(vnowBefore); // valuenow 随外推显示值连续爬升（外推驱动面）
    expect(fillEl().getAttribute("class")).toBe("usage-ring-fill usage-tier-warn"); // tier 随显示值跨档（外推驱动面）
    expect(fillEl().getAttribute("stroke-dashoffset")).not.toBeNull(); // dashoffset 外推驱动面在写
  });

  it("aria-valuetext / hover title 恒权威（外推不模糊数据事实——#176 方案 4 口径延续）", () => {
    armLiveSpeed(20_000, 20_000 + TEST_DELTA_TOKENS_AT_2K_TPS, TEST_SAMPLE_INTERVAL_MS);
    vi.advanceTimersByTime(TEST_CHASE_SETTLE_MS + TEST_FRAME_STEP_MS); // 走秒在途（显示值 > 权威 14%）
    expect(displayPercent()).toBeGreaterThan(14);
    expect(ringEl().getAttribute("aria-valuetext")).toContain("28.2k / 200k (14%)"); // 权威 14%（非外推显示值）
    expect(usageEl().title).toContain("28,192"); // hover title = 权威 tokens
  });
});
