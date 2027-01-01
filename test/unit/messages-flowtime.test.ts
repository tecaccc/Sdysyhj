// Issue #177（TASK-083-batchM-flowtime）计时显示秒表式连续流动验收单测：
//   ① 流动断言（Issue 验收 1）——running 态 100ms 拍每拍必变位（0.1s 精度 × 100ms 刷新 =
//     秒表丝滑判据）：工具卡 elapsed + thinking 标签两消费面，500ms 观察窗 ≥3 次变化
//     （500ms 阶跳回退形态 = 窗内 ≤1 变化即红）；
//   ② 单源驱动断言（Issue 验收 2）——N 并发卡（夹具 4 卡 / 5 卡 + thinking 实例）共享
//     一个 setInterval 驱动：注册计数（spy）+ 定时器计数（vi.getTimerCount）双锚——
//     实例级独立 setInterval×N 形态即红；部分定格不停表 / 全员定格停表 / 新卡复活重起表；
//   ③ 定格 snap 回归（Issue 验收 3）——flowing 中途终态化 → frozenMs 权威终值零漂移
//     （后续拍不复活；thinking 定格 Math.round 整数秒 = #163 口径零变化）；
//   ④ stalled 回归（Issue 验收 4）——TOOL_STALLED_AFTER_MS 30s 阈值语义零变化
//     （挂点随迁流动 ticker 拍：同拍双驱动 elapsed 流动 + stalled 判定；恢复自清保持）；
//   ⑤ 结构锚（源面）——messages.ts 可执行源恰一处 setInterval（共乘单源）+ stalled
//     挂点驻 tick 体 + 频率定值 ELAPSED_FLOW_TICK_MS = 100（motion.ts 字面）+ 旧阶跳
//     常量（TOOL_ELAPSED_TICK_MS / THINKING_TICK_MS）退役零残留 + thinking i18n 十进制
//     参数兼容（elapsedLive 为纯字符串模板键——无 CLDR 复数选形，小数参数安全）。
// P-18 纪律：判据值 = 本文件字面量（TEST_EXPECTED_* / 期望文案字面），不 import 被测实现
//   常量作判据输入——实现常量漂移（刷频/阈值）即红。
// P-10 变异自证（/tmp 备份→变异→定向跑→还原，零仓库污染；演练结果留痕
//   docs/tasks/TASK-083-batchM-flowtime.md §3）：
//   变异 A「刷频回退」ELAPSED_FLOW_TICK_MS 100→500 → ① 红（窗内 1 变化 < 3）；
//   变异 B「单源摘除」flowSubscribe 改实例级 setInterval → ② 红（注册数 4 ≠ 1）；
//   变异 C「thinking 流动摘除」toFixed(1)→Math.floor 整数回退 → ① thinking 红。
// 订阅生命周期卫生（模块级 ticker 跨例持久）：每例 afterEach 终态化在册视图（空 blocks
//   终稿触发 captureTiming/freezeTiming 停摆路径）——跨例订阅归零（messages-toolcards ④
//   测试 1 收尾行同款纪律）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fileURLToPath } from "node:url";
import { d, setLocale } from "../../webview/i18n";
import { MessageView } from "../../webview/render/messages";
import type { UiBlock, UiMessage } from "../../src/panel/messages";

// ---------- P-18 测试侧独立锚定值（不 import 被测常量作判据） ----------

/** Issue #177 方案节「~100ms 连续流动」字面（频率判据）。 */
const TEST_EXPECTED_FLOW_TICK_MS = 100;
/** Issue #155 既有 30s 阈值字面（语义零变化判据）。 */
const TEST_EXPECTED_STALLED_MS = 30_000;
/** 验收 1 字面：500ms 观察窗。 */
const TEST_FLOW_WINDOW_MS = 500;
/** 验收 1 字面：窗内 ≥3 次变化（500ms 阶跳 = 1 变化即红）。 */
const TEST_MIN_FLOW_CHANGES = 3;

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");
const messagesSrc = read("webview/render/messages.ts");
const motionSrc = read("webview/render/motion.ts");
/** 剥注释（// 与块注两形）——#107 轮 D 教训：grep 判据不得被注释文本救活（假阴性）。 */
const stripComments = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/[^\n]*/g, "$1");

/** 挂载在册视图（afterEach 统一终态化——订阅归零纪律）。 */
const liveViews: MessageView[] = [];
function mount(id: string): MessageView {
  const view = new MessageView(id, "assistant", () => {});
  document.body.appendChild(view.root);
  liveViews.push(view);
  return view;
}

function toolBlock(id: string, status: string, output = ""): UiBlock {
  return { type: "toolcall", id, tool: "bash", args: JSON.stringify({ command: "ls" }), summary: "", status: status as never, output, outputTruncated: false };
}

function asstMessage(id: string, blocks: UiBlock[]): UiMessage {
  return { id, role: "assistant", blocks, timestamp: 1_770_000_000_000 };
}

afterEach(() => {
  // 订阅归零纪律：模块级 ticker 订阅集跨例持久——每例终态化在册视图（不一致重放路径
  // 逐块 captureTiming → freezeTiming/stopTick → 退订），跨例零残留（后续例的停表断言
  // 零污染）。已终态化视图二次 finalize 幂等零副作用。
  for (const view of liveViews) {
    try {
      view.finalize(asstMessage(view.id, []));
    } catch {
      // 收尾兜底：断言失败的视图可能处于任何中间态——吞错保后续清理不中断
    }
  }
  liveViews.length = 0;
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// ---------- ① 流动断言（验收 1：100ms 拍每拍必变位——非 500ms 阶跳） ----------

describe("Issue #177 ① 流动断言（running 态秒表式连续流动）", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("工具卡 elapsed：500ms 观察窗 ≥3 次变化（0.1s 精度 × 100ms 拍 = 每拍必变位）", () => {
    const view = mount("f-tool");
    view.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "ls" }), "");
    const elapsedEl = view.root.querySelector(".toolcard-elapsed") as HTMLElement;
    expect(elapsedEl.textContent).toBe("0.0s");
    let changes = 0;
    let last = elapsedEl.textContent ?? "";
    for (let i = 0; i < TEST_FLOW_WINDOW_MS / TEST_EXPECTED_FLOW_TICK_MS; i++) {
      vi.advanceTimersByTime(TEST_EXPECTED_FLOW_TICK_MS);
      if ((elapsedEl.textContent ?? "") !== last) changes++;
      last = elapsedEl.textContent ?? "";
    }
    // 验收 1 字面判据：窗内 ≥3 次变化（500ms 阶跳回退形态 = 1 次即红）
    expect(changes).toBeGreaterThanOrEqual(TEST_MIN_FLOW_CHANGES);
    // 强断言：每拍必变位（0.1 → 0.2 → … → 0.5 逐拍递进——秒表连续判据）
    expect(changes).toBe(5);
    expect(elapsedEl.textContent).toBe("0.5s");
  });

  it("thinking 标签：首秒「思考中…」→ 1s 起 0.1s 位流动「已思考 N.N 秒」（窗 ≥3 变化）", () => {
    const view = mount("f-think");
    view.thinkingDelta(0, "thought content");
    const label = view.root.querySelector(".thinking-label") as HTMLElement;
    expect(label.textContent).toBe("思考中…");
    vi.advanceTimersByTime(900);
    expect(label.textContent).toBe("思考中…"); // 首秒内保持初始词形（#163 语义零变化）
    vi.advanceTimersByTime(100); // t=1000 → 起始流动位
    expect(label.textContent).toBe("已思考 1.0 秒");
    let changes = 0;
    let last = label.textContent ?? "";
    for (let i = 0; i < TEST_FLOW_WINDOW_MS / TEST_EXPECTED_FLOW_TICK_MS; i++) {
      vi.advanceTimersByTime(TEST_EXPECTED_FLOW_TICK_MS);
      if ((label.textContent ?? "") !== last) changes++;
      last = label.textContent ?? "";
    }
    expect(changes).toBeGreaterThanOrEqual(TEST_MIN_FLOW_CHANGES);
    expect(changes).toBe(5); // 1.1 → 1.2 → … → 1.5 每拍必变位
    expect(label.textContent).toBe("已思考 1.5 秒");
  });
});

// ---------- ② 单源驱动断言（验收 2：N 并发卡共享一个 ticker） ----------

describe("Issue #177 ② 单源驱动（N 并发卡 + thinking 实例共享一个 setInterval）", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("定时器计数：4 并发 running 卡 = 恰 1 个定时器（实例级×N 即红）；全员定格 → 0", () => {
    const view = mount("f-multi");
    for (let i = 0; i < 4; i++) {
      view.toolcallStart(i, `c${i}`, "bash", JSON.stringify({ command: "ls" }), "");
    }
    expect(vi.getTimerCount()).toBe(1); // 共乘单源：4 卡 1 ticker（每卡独立 interval = 4 即红）
    vi.advanceTimersByTime(300);
    for (let i = 0; i < 4; i++) {
      const elapsedEl = view.root.querySelectorAll(".toolcard-elapsed")[i] as HTMLElement;
      expect(elapsedEl.textContent).toBe("0.3s"); // 全部随共乘拍流动（同拍同步驱动）
    }
    view.toolcallStatus("c0", "success", undefined, "done", false); // 部分定格
    expect(vi.getTimerCount()).toBe(1); // 仍有活订阅：ticker 不停
    for (const id of ["c1", "c2", "c3"]) view.toolcallStatus(id, "success", undefined, "done", false);
    expect(vi.getTimerCount()).toBe(0); // 末订阅停表（idle 零悬挂——既有定格停摆语义）
  });

  it("注册计数（真实定时器域 spy）：3 卡 + thinking + 扩容 2 卡 = 恰 1 次流动 ticker 注册；停表后复活重起表", () => {
    vi.useRealTimers(); // spy 域锚：注册计数走真实 setInterval（身份随 spy 安装变化——域重挂亲证）
    // jsdom 环境噪声隔离：jsdom 的 requestAnimationFrame 内部以 setInterval(16.67ms) 实现
    // （jsdom Window.js rAF 实测亲证）——本断言面为「计时驱动 setInterval」非 rAF 帧设施，
    // 桩隔离（真实浏览器 rAF ≠ setInterval，桩后计数面 = 真实浏览器口径）。
    vi.stubGlobal("requestAnimationFrame", (): number => 0);
    const intervalSpy = vi.spyOn(window, "setInterval");
    const clearSpy = vi.spyOn(window, "clearInterval");
    const view = mount("f-reg");
    view.thinkingDelta(0, "t"); // thinking 实例入册
    view.toolcallStart(1, "c1", "bash", JSON.stringify({ command: "ls" }), "");
    view.toolcallStart(2, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    view.toolcallStart(3, "c3", "grep", JSON.stringify({ pattern: "x" }), "");
    expect(intervalSpy).toHaveBeenCalledTimes(1); // 3 卡 + thinking = 1 注册（4 即红）
    expect(intervalSpy.mock.calls[0]?.[1]).toBe(TEST_EXPECTED_FLOW_TICK_MS); // 流动粒度（P-18 字面）
    // 并发扩容：+2 卡零新增注册（共乘不随订阅数扩定时器）
    view.toolcallStart(4, "c4", "find", JSON.stringify({ pattern: "y" }), "");
    view.toolcallStart(5, "c5", "ls", JSON.stringify({ path: "." }), "");
    expect(intervalSpy).toHaveBeenCalledTimes(1);
    // 部分定格（thinking 冻结 + 1 卡终态）：仍有活订阅零停表
    view.toolcallStatus("c1", "success", undefined, "done", false);
    expect(intervalSpy).toHaveBeenCalledTimes(1);
    expect(clearSpy).not.toHaveBeenCalled();
    // 全员终态化：末订阅停表（clear 兑底）——【批 P16/#217】计数面已随迁 onFlowTick，退订即全清场
    for (const id of ["c2", "c3", "c4", "c5"]) view.toolcallStatus(id, "success", undefined, "done", false);
    view.finalize(asstMessage("f-reg", [{ type: "thinking", text: "t" }]));
    expect(clearSpy).toHaveBeenCalled();
    // 复活：新 running 卡重起表（惰性起停生命周期——第 2 次注册）
    view.toolcallStart(6, "c6", "bash", JSON.stringify({ command: "ls" }), "");
    expect(intervalSpy).toHaveBeenCalledTimes(2);
  });
});

// ---------- ③ 定格 snap 回归（验收 3：frozenMs 权威终值零漂移） ----------

describe("Issue #177 ③ 定格 snap 回归（flowing 中途终态化 → 权威终值零漂移）", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("工具卡：flowing 1.2s 中途 success 定格 →「1.2s」常驻（后续拍零漂移零复活）", () => {
    const view = mount("f-snap");
    view.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "ls" }), "");
    vi.advanceTimersByTime(1_230); // 流动态（末拍 t=1200 → 1.2s；拍间 t=1230 无拍）
    const elapsedEl = view.root.querySelector(".toolcard-elapsed") as HTMLElement;
    expect(elapsedEl.textContent).toBe("1.2s");
    view.toolcallStatus("c1", "success", undefined, "done", false); // 拍间终态化（frozenMs = 1230）
    expect(elapsedEl.textContent).toBe("1.2s"); // frozenMs 权威终值（拍间定格 = 终值零漂移）
    vi.advanceTimersByTime(5_000); // 定格后推进：零漂移（停摆语义——既有 #53 面零回退）
    expect(elapsedEl.textContent).toBe("1.2s");
    expect(vi.getTimerCount()).toBe(0);
    // 跨终稿重建定格交接（既有语义零回退）：流式视图一致收养路径冻结值随终稿保持
    view.finalize(asstMessage("f-snap", [toolBlock("c1", "success", "done")]));
    const finalElapsed = view.root.querySelector(".toolcard-elapsed") as HTMLElement;
    expect(finalElapsed.textContent).toBe("1.2s");
  });

  it("thinking：flowing「已思考 1.2 秒」→ finalize 定格「思考了 1 秒」（#163 Math.round 口径）零漂移", () => {
    const view = mount("f-snap-think");
    view.thinkingDelta(0, "thought");
    vi.advanceTimersByTime(1_230);
    const label = view.root.querySelector(".thinking-label") as HTMLElement;
    expect(label.textContent).toBe("已思考 1.2 秒"); // 流动态（末拍 t=1200）
    view.finalize(asstMessage("f-snap-think", [{ type: "thinking", text: "thought" }]));
    expect(label.textContent).toBe("思考了 1 秒"); // frozenMs 1230 → Math.round(1.23) = 1（#163 口径零变化）
    vi.advanceTimersByTime(10_000); // 定格后推进零变化（停摆 + 标签不复活）
    expect(label.textContent).toBe("思考了 1 秒");
    expect(vi.getTimerCount()).toBe(0); // 退订停摆（【批 P16/#217】计数写点随迁 onFlowTick——退订即停零悬挂）
  });
});

// ---------- ④ stalled 回归（验收 4：30s 阈值语义零变化——挂点随迁流动 ticker） ----------

describe("Issue #177 ④ stalled 回归（挂点随迁共乘拍；TOOL_STALLED_AFTER_MS 语义零变化）", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("30s 无输出 → stalled「无响应」（elapsed 流动不停——同拍双驱动）；新输出自清", () => {
    const view = mount("f-stall");
    view.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "long" }), "");
    vi.advanceTimersByTime(TEST_EXPECTED_STALLED_MS); // 30s 无输出（100ms 拍逐拍检测）
    const statusEl = view.root.querySelector(".toolcard-status") as HTMLElement;
    expect(statusEl.textContent).toContain("无响应");
    expect(statusEl.classList.contains("toolcard-status-stalled")).toBe(true);
    const elapsedEl = view.root.querySelector(".toolcard-elapsed") as HTMLElement;
    expect(elapsedEl.textContent).toBe("30.0s"); // stalled 判定与 elapsed 流动同拍共乘（不互斥）
    vi.advanceTimersByTime(5_000);
    expect(statusEl.textContent).toContain("无响应"); // 持续无输出保持 stalled
    expect(elapsedEl.textContent).toBe("35.0s"); // 计时继续流动（stalled ≠ 停表）
    view.toolcallStatus("c1", "running", undefined, "partial output arrived", false);
    expect(statusEl.textContent).toContain("进行中"); // 新活动自清（#155 既有语义零回退）
    expect(statusEl.classList.contains("toolcard-status-stalled")).toBe(false);
    expect(elapsedEl.textContent).toBe("35.0s"); // 活动到达拍重置基准后继续流动
  });
});

// ---------- ⑤ 结构锚 + i18n 兼容（源面静态断言——共乘/挂点/定值/退役留痕） ----------

describe("Issue #177 ⑤ 结构锚（共乘单源 + 挂点随迁 + 频率定值 + 旧常量退役）", () => {
  it("共乘单源：messages.ts 可执行源恰一处 setInterval / 一处 clearInterval（ticker 单源）", () => {
    const exec = stripComments(messagesSrc);
    expect(exec.match(/setInterval\(/g) ?? []).toHaveLength(1); // 实例级×N 回归即红（N 处注册）
    expect(exec.match(/clearInterval\(/g) ?? []).toHaveLength(1);
  });

  it("stalled 挂点随迁：驻流动 ticker 拍回调体（tick 内 refreshElapsed + refreshStalled 双驱动）", () => {
    const exec = stripComments(messagesSrc);
    const tickStart = exec.indexOf("private tick(): void {");
    expect(tickStart).toBeGreaterThanOrEqual(0);
    const tickBody = exec.slice(tickStart, exec.indexOf("onFlowTick(): void {", tickStart));
    expect(tickBody).toContain("this.refreshElapsed();");
    expect(tickBody).toContain("this.refreshStalled();"); // 挂点随迁锚（摘除即红）
    expect(exec).toContain("subscriber.onFlowTick();"); // 订阅回调单源（共乘拍分发）
  });

  it("频率定值锚：ELAPSED_FLOW_TICK_MS = 100（motion.ts 字面）+ 旧阶跳常量退役零残留", () => {
    expect(motionSrc).toMatch(/export const ELAPSED_FLOW_TICK_MS = 100;/); // 频率定值留痕锚
    expect(stripComments(motionSrc)).not.toContain("THINKING_TICK_MS"); // #164 1s 整数跳退役
    expect(stripComments(messagesSrc)).not.toContain("TOOL_ELAPSED_TICK_MS"); // #53 500ms 阶跳退役
  });

  it("thinking i18n 十进制参数兼容：elapsedLive 纯字符串模板键（无 CLDR 复数选形——小数 {n} 安全）", () => {
    // zh-CN：{n} 直插十进制字符串（「已思考 12.3 秒」——Issue 方案 3 流动形态字面）
    expect(d("thinking.elapsedLive", { n: "12.3" })).toBe("已思考 12.3 秒");
    // en：同键纯字符串模板（Thinking for 12.3s——无 one/other 选形，小数不破复数域）
    setLocale("en");
    expect(d("thinking.elapsedLive", { n: "12.3" })).toBe("Thinking for 12.3s");
    // CLDR 复数键（thinking.chars）仍整数 count 选形不受影响——插值层零触碰（#162 语义）
    expect(d("thinking.chars", { n: 12, count: 12 })).toBe("12 chars");
    setLocale("zh-CN"); // locale 复位（跨例 i18n 模块态零污染）
    expect(d("thinking.chars", { n: 12, count: 12 })).toBe("12 字符");
  });
});
