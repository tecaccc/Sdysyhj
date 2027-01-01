// Issue #217 + #218（TASK-109-batchP16-thinkcount）思考块字符计数两连 单测：
//   ① #217 流动断言（Issue 验收 1）——计数显示值与计时 label 同频 10Hz 连续变化
//     （onFlowTick 回调驱动计数写 DOM：计数写点与计时写点同拍亲证）——500ms 观察窗
//     ≥3 次变化（500ms 节流 2Hz 阶跳形态窗内 ≤1 变化即红）；
//   ② #217 节流退役零残留（Issue 验收 2）——THINKING_COUNT_REFRESH_MS / countRefreshHandle /
//     scheduleCountRefresh 源面（messages.ts + motion.ts 双面剥注释）零命中 + onFlowTick
//     挂点锚（计数写点随迁共乘拍）+ 全域 setInterval 恰 1 处（零新增定时器纪律——
//     flowTicker 现成通路单源保持）；
//   ③ #217 定格 snap 回归（Issue 验收 3）——追赶中途 finalize → freezeTiming snap 零漂移 +
//     snippet 首行摘要（终稿既有口径）+ 定格后推进零复活 + 定时器归零（退订停摆）；
//   ④ #218 边界形态（Issue 验收 1）——10,000 →「10k」/ 10,100 →「10.1k」/ 9,999 原值 /
//     1,000,000 →「1M」/ 1,500,000 →「1.5M」（M 形态 = compactTokenCount 口径亲读对齐：
//     同形生成式交叉断言 + 1 万前分轨亲证）；
//   ⑤ #218 i18n 双语形态（Issue 验收 2）——zh「10.1k 字符」/ en「10.1k chars」（n 携带单位
//     整体插值；count 整数 CLDR 选形不受影响）+ 流式 DOM 面同格式（首值 snap 边界直证 +
//     追赶中途跨阈值 + 追赶完成精确落值——流式追赶/落值两态同格式化单源）。
// 【批 P16 改锚语义核留痕（motion-batchM4 / smooth-counter 两文件 500ms 断言改锚）】改锚面 =
//   驱动粒度（#164 500ms 节流 → #217 onFlowTick 100ms 流动拍）：计数首写时点由「节流窗
//   兑底（500ms 后）」迁「首流动拍（≤100ms）」、追赶采样步长 500ms → 100ms；语义核零变化
//   （增量口径不重扫全量 / #176 多步线性逼近非一步跳达 / floor 不超前权威值 / 定格 snap
//   零漂移 / 终稿 snippet 首行摘要覆盖）。本文件为新例面，既有两文件改锚见各自文件内注记。
// P-18 纪律：判据值 = 本文件字面量（TEST_EXPECTED_* / 期望文案字面），不 import 被测实现
//   常量作判据输入——实现常量漂移（拍频/阈值/速率）即红。
// P-10 变异自证（/tmp 备份→变异→定向跑→还原，sha256 前后核证零仓库污染；演练结果留痕
//   docs/tasks/TASK-109-batchP16-thinkcount.md §3）：
//   变异 A「计数写点摘除」（onFlowTick 去 refreshLiveCharCount 调用）→ ① 红 + ② 挂点锚红；
//   变异 B「500ms 节流复活」（countRefreshHandle + setTimeout 节流形态回插）→ ② 退役断言红；
//   变异 C「缩写阈值摘除」（formatThinkingCharCount 回退原值整数）→ ④ 红 + ⑤ DOM 面红。
// 订阅生命周期卫生（模块级 ticker 跨例持久）：每例 afterEach 终态化在册视图（空 blocks
//   终稿触发 captureTiming/freezeTiming 停摆路径）——跨例订阅归零（messages-flowtime 同款纪律）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fileURLToPath } from "node:url";
import { d, setLocale } from "../../webview/i18n";
import { MessageView, formatThinkingCharCount } from "../../webview/render/messages";
import type { UiMessage } from "../../src/panel/messages";

/** compactTokenCount 口径亲读转录参考（webview/main/usageMeter.ts:170 亲读——k/M 一位小数
 *  去尾 0、阈值 1k；测试侧独立锚定，P-18）。直接 import 该模块经 ../main 链引入 main.ts
 *  模块级 DOM 副作用（settingsScreen 挂载）不可入 jsdom 单测——转录参考即口径对齐判据面。 */
function compactTokenCountRef(n: number): string {
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
}

// ---------- P-18 测试侧独立锚定值（不 import 被测常量作判据） ----------

/** Issue #217 方案节「与计时 label 同拍 100ms 流动」字面（频率判据）。 */
const TEST_EXPECTED_FLOW_TICK_MS = 100;
/** Issue #217 验收观察窗字面：500ms（#217 正文「每半秒写一次 DOM」回退形态即红）。 */
const TEST_FLOW_WINDOW_MS = 500;
/** Issue #217 验收字面：窗内 ≥3 次变化（500ms 节流 = 窗内 ≤1 变化即红）。 */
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

function asstMessage(id: string, blocks: UiMessage["blocks"]): UiMessage {
  return { id, role: "assistant", blocks, timestamp: 1_770_000_000_000 };
}

const snippetOf = (view: MessageView): string =>
  (view.root.querySelector(".thinking-snippet") as HTMLElement).textContent ?? "";

afterEach(() => {
  // 订阅归零纪律：模块级 ticker 订阅集跨例持久——每例终态化在册视图（不一致重放路径
  // 逐块 captureTiming → freezeTiming/stopTiming → 退订），跨例零残留（后续例的停表断言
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
  setLocale("zh-CN"); // i18n 模块态复位（⑤ 例 en 切换零跨例污染）
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// ---------- ① #217 流动断言（计数与计时同频 10Hz——onFlowTick 单回调同拍双写） ----------

describe("Issue #217 ① 计数流动断言（onFlowTick 驱动计数写 DOM——与计时同拍）", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("计数与计时同拍：+230 突发追赶期 500ms 观察窗内计数 ≥3 次变化（实测每拍必变 5 次——500ms 节流阶跳 ≤1 即红）", () => {
    const view = mount("tc-flow");
    view.thinkingDelta(0, "12345678"); // 首批 8 字符（首值 snap——到达拍位即写）
    vi.advanceTimersByTime(1_000); // 越首秒：label 进入流动位 + 计数首写（首流动拍 t=100）
    const label = view.root.querySelector(".thinking-label") as HTMLElement;
    const snippet = view.root.querySelector(".thinking-snippet") as HTMLElement;
    expect(label.textContent).toBe("已思考 1.0 秒"); // 计时既有流动面（#177）——对照拍锚
    expect(snippet.textContent).toBe("8 字符"); // 计数首写（10Hz 拍驱动——500ms 节流形态此位仍空）
    view.thinkingDelta(0, "x".repeat(230)); // +230 突发（#217/#176 正文诊断形态；追赶窗 1150ms）
    let countChanges = 0;
    let labelChanges = 0;
    let lastCount = snippet.textContent ?? "";
    let lastLabel = label.textContent ?? "";
    for (let i = 0; i < TEST_FLOW_WINDOW_MS / TEST_EXPECTED_FLOW_TICK_MS; i++) {
      vi.advanceTimersByTime(TEST_EXPECTED_FLOW_TICK_MS);
      if ((snippet.textContent ?? "") !== lastCount) countChanges++;
      if ((label.textContent ?? "") !== lastLabel) labelChanges++;
      lastCount = snippet.textContent ?? "";
      lastLabel = label.textContent ?? "";
    }
    // 验收 1 字面判据：窗内 ≥3 次变化（500ms 节流回退形态 = 窗内 1 次即红）
    expect(countChanges).toBeGreaterThanOrEqual(TEST_MIN_FLOW_CHANGES);
    expect(labelChanges).toBeGreaterThanOrEqual(TEST_MIN_FLOW_CHANGES);
    // 强断言：每拍必变位（28 → 48 → 68 → 88 → 108——每拍 +20 字 = 200 字/s 封顶 ÷ 10Hz）
    expect(countChanges).toBe(5);
    expect(labelChanges).toBe(5); // 同拍亲证：同一 100ms 拍内计时与计数双双变位（1.1 → … → 1.5）
    expect(snippet.textContent).toBe("108 字符");
    expect(label.textContent).toBe("已思考 1.5 秒");
  });
});

// ---------- ② #217 节流退役零残留（常量/句柄/调度 + 挂点锚 + 单源定时器纪律） ----------

describe("Issue #217 ② 500ms 节流退役零残留（源面双面零命中 + 挂点随迁锚）", () => {
  it("退役零残留：THINKING_COUNT_REFRESH_MS / countRefreshHandle / scheduleCountRefresh 剥注释源面零命中（messages.ts + motion.ts）", () => {
    for (const [name, src] of [
      ["messages.ts", stripComments(messagesSrc)],
      ["motion.ts", stripComments(motionSrc)],
    ] as const) {
      expect(src, `${name} 常量退役`).not.toContain("THINKING_COUNT_REFRESH_MS"); // #164 常量退役
      expect(src, `${name} 句柄退役`).not.toContain("countRefreshHandle"); // 节流句柄退役
      expect(src, `${name} 调度退役`).not.toContain("scheduleCountRefresh"); // 节流调度退役
    }
  });

  it("挂点锚：ThinkingBlockView.onFlowTick 体 = 计时 + 计数双写（计数写点随迁共乘拍——摘除即红）", () => {
    const exec = stripComments(messagesSrc);
    const cls = exec.indexOf("class ThinkingBlockView");
    expect(cls).toBeGreaterThanOrEqual(0);
    const tickStart = exec.indexOf("onFlowTick(): void {", cls);
    expect(tickStart).toBeGreaterThanOrEqual(0);
    const body = exec.slice(tickStart, exec.indexOf("}", tickStart));
    expect(body).toContain("this.refreshLiveElapsed();"); // 计时写点（#177 既有）
    expect(body).toContain("this.refreshLiveCharCount();"); // #217 计数写点（同拍挂点随迁锚）
  });

  it("零新增定时器纪律：messages.ts 全域 setInterval 剥注释恰 1 处（flowTicker 现成通路单源保持）", () => {
    const exec = stripComments(messagesSrc);
    expect(exec.match(/setInterval\(/g) ?? []).toHaveLength(1); // 计数并入共乘拍——零新增注册
    expect(exec.match(/clearInterval\(/g) ?? []).toHaveLength(1); // 停表单源保持
  });
});

// ---------- ③ #217 定格 snap 回归（freezeTiming 零漂移 + 终稿 snippet 既有口径） ----------

describe("Issue #217 ③ 定格 snap 回归（追赶中途终稿化 → 权威零滞留零复活）", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("定格 snap 零漂移：追赶中途 finalize → snippet 即切首行摘要（终稿既有口径）+ 推进 2s 零复活 + 定时器归零", () => {
    const view = mount("tc-freeze");
    view.thinkingDelta(0, "12345678");
    vi.advanceTimersByTime(TEST_EXPECTED_FLOW_TICK_MS); // 首流动拍 →「8 字符」
    expect(snippetOf(view)).toBe("8 字符");
    view.thinkingDelta(0, "y".repeat(230)); // 追赶在途（权威 238——显示值分窝追赶）
    vi.advanceTimersByTime(500); // t=600：追赶 500/1150 → 108（中途值在屏）
    expect(snippetOf(view)).toBe("108 字符");
    view.finalize(asstMessage("tc-freeze", [{ type: "thinking", text: "first line of final thought\nsecond line" }]));
    expect(snippetOf(view)).toBe("first line of final thought"); // freezeTiming snap（零漂移）+ 终稿 snippet 既有口径
    vi.advanceTimersByTime(2_000); // 定格后推进：计数不复活、中途值不滞留
    expect(snippetOf(view)).toBe("first line of final thought");
    expect(snippetOf(view)).not.toMatch(/\d+ 字符/);
    expect(vi.getTimerCount()).toBe(0); // 退订停摆（末订阅停表——计数写点随退订即停，零悬挂定时器）
  });
});

// ---------- ④ #218 边界形态（k / M 缩写 + compactTokenCount 口径对齐） ----------

describe("Issue #218 ④ 大数缩写边界形态（纯函数面）", () => {
  it("k 形态边界：10,000 →「10k」/ 10,100 →「10.1k」/ 9,999 → 原值整数（1 万阈值——Issue 正文边界字面）", () => {
    expect(formatThinkingCharCount(9_999)).toBe("9999"); // <1 万：原值（9,999 位长可读）
    expect(formatThinkingCharCount(10_000)).toBe("10k"); // ≥1 万起缩写（10.0k 去尾 0）
    expect(formatThinkingCharCount(10_100)).toBe("10.1k"); // 一位小数（Issue 正文字面）
    expect(formatThinkingCharCount(0)).toBe("0");
    expect(formatThinkingCharCount(999)).toBe("999"); // 与 compactTokenCount 1k 阈值分轨面（<1k 同形）
    expect(formatThinkingCharCount(10_900)).toBe("10.9k");
    expect(formatThinkingCharCount(999_999)).toBe("1000k"); // M 阈前极限（1000.0k 去尾 0——分轨形态亲证）
  });

  it("M 形态边界（≥100 万，compactTokenCount 全口径对齐）：1,000,000 →「1M」/ 1,500,000 →「1.5M」", () => {
    expect(formatThinkingCharCount(1_000_000)).toBe("1M");
    expect(formatThinkingCharCount(1_500_000)).toBe("1.5M");
    expect(formatThinkingCharCount(1_100_000)).toBe("1.1M");
  });

  it("compactTokenCount 口径亲读对齐：M 档 + k 生成式同形交叉（分轨阈值 = 1 万 vs 1k 亲证）", () => {
    // 同形面：≥1 万（两函数均缩写区间）生成式一致——k/M 一位小数去尾 0 全口径对齐
    for (const n of [10_000, 10_100, 25_500, 999_999, 1_000_000, 1_500_000, 1_234_500, 99_999_999]) {
      expect(formatThinkingCharCount(n)).toBe(compactTokenCountRef(n));
    }
    // 分轨面：1k~1 万区间 thinking 原值整数 / compactTokenCount 缩写（阈值分轨理由见 messages.ts 注）
    expect(formatThinkingCharCount(1_500)).toBe("1500");
    expect(compactTokenCountRef(1_500)).toBe("1.5k");
    expect(formatThinkingCharCount(9_999)).toBe("9999");
    expect(compactTokenCountRef(9_999)).toBe("10k");
  });
});

// ---------- ⑤ #218 流式 DOM 面 + i18n 双语形态 ----------

describe("Issue #218 ⑤ 流式 DOM 面同格式 + i18n 双语形态", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("流式 DOM 面边界：首值 snap 直达（9,999 →「9999 字符」/ 10,000 →「10k 字符」/ 10,100 →「10.1k 字符」）", () => {
    const cases: Array<[id: string, batch: string, expected: string]> = [
      ["tc-dom-a", "x".repeat(9_999), "9999 字符"],
      ["tc-dom-b", "x".repeat(10_000), "10k 字符"],
      ["tc-dom-c", "x".repeat(10_100), "10.1k 字符"],
    ];
    for (const [id, batch, expected] of cases) {
      const view = mount(id);
      view.thinkingDelta(0, batch); // 首批（首值 snap → 权威值直达）
      expect(snippetOf(view)).toBe(""); // 到达瞬间零跳变（#176 显示值分离——拍点前不刷）
      vi.advanceTimersByTime(TEST_EXPECTED_FLOW_TICK_MS); // 首流动拍（10Hz——首拍即达权威显示值）
      expect(snippetOf(view)).toBe(expected);
    }
  });

  it("追赶中途跨阈值 + 追赶完成落值：9,900 +200 追赶逐拍爬升——恰跨 10,000 拍位「10k」→ 落值 10,100「10.1k」（追赶/落值两态同格式化单源）", () => {
    const view = mount("tc-cross");
    view.thinkingDelta(0, "x".repeat(9_900)); // 首值 snap 9,900（<1 万原值形态）
    vi.advanceTimersByTime(TEST_EXPECTED_FLOW_TICK_MS);
    expect(snippetOf(view)).toBe("9900 字符");
    view.thinkingDelta(0, "y".repeat(200)); // +200 突发（chase 1000ms——10Hz 每拍 +20）
    vi.advanceTimersByTime(500); // t=600：显示值恰跨 10,000（floor 边界）
    expect(snippetOf(view)).toBe("10k 字符"); // 跨界即缩写（10.0k 去尾 0）
    vi.advanceTimersByTime(500); // t=1100：追赶完成精确落值 10,100（p≥1 赋值口径）
    expect(snippetOf(view)).toBe("10.1k 字符"); // 落值与中途同格式（floor 权威 → 同缩写函数）
  });

  it("流式 DOM 面（en locale）：「10k chars」——n 携带单位整体插值双语形态在位", () => {
    setLocale("en");
    const view = mount("tc-en");
    view.thinkingDelta(0, "x".repeat(10_000));
    vi.advanceTimersByTime(TEST_EXPECTED_FLOW_TICK_MS);
    expect(snippetOf(view)).toBe("10k chars");
  });

  it("i18n 模板双语 + CLDR 选形：zh「10.1k 字符」/ en「10.1k chars」（缩写值整体插值；count 整数选形零回退）", () => {
    expect(d("thinking.chars", { n: "10.1k", count: 10_100 })).toBe("10.1k 字符"); // zh 恒 other
    setLocale("en");
    expect(d("thinking.chars", { n: "10.1k", count: 10_100 })).toBe("10.1k chars"); // 缩写面恒 other（count ≥ 2）
    expect(d("thinking.chars", { n: "1", count: 1 })).toBe("1 char"); // one 形态回归（整数选形零触碰）
    expect(d("thinking.chars", { n: "1M", count: 1_000_000 })).toBe("1M chars"); // M 形态 en 模板嵌入
    setLocale("zh-CN");
    expect(d("thinking.chars", { n: 12, count: 12 })).toBe("12 字符"); // 原值整数双语回归（<1 万既有形态）
  });
});
