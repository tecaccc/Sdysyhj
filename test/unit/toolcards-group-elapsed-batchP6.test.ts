// Issue #199（批 P6）组卡聚合运行期耗时流动展示单测：成卡时 elapsed 空窗（成员全 running）
// + 无 tick 更新链恒不刷新——#191 前移聚合暴露的缺口（成卡时刻成员全 running（frozenMs=null）
// → 旧一次性渲染 elapsedEl 恒空文本；成员逐个完成也无 relayout 触发永不刷新）。
// 断言口径（Issue #199 正文验收 1~4，正文权威——无 token 公共 GET 复核全文留任务单 §1）：
//   ① 聚合运行期间组卡头耗时流动显示（秒表式——含混合态：1 成员完成 2 在途 = frozen+live
//     求和；每拍 0.1s 位必变——#177 秒表口径）；
//   ② 全成员终态后定格终值（与逐块求和一致断言；定格后退订零跳动）；
//   ③ 共乘 ticker 断言（零新增 setInterval——messages.ts 源面恰一处 + 定时器计数单锚）；
//     组卡销毁退订断言（resetToolFlowAggregation / clearMessages 离线自退订——#177
//     isConnected 同构）；
//   ④ #110/#129/#185/#191 既有组卡语义零回归（历史重放冻结求和面零变化 / 段生长重建 /
//     #D-04 迟到 status 组内就地刷新后求和面自然刷新）。
// 挂载口径：MessageView 直挂（toolcards-earlyfold-batchP3 / crossmessage-batchO3 同链路——
//   jsdom 环境直 import render 层）；跨消息协调器模块态经 resetToolFlowAggregation() 每例
//   复位（确定性）；计时驱动 = vi.useFakeTimers 定步推进（messages-flowtime 同口径）。
//   流式路径走 toolcallStart → finalize(running 终态未定) → toolcallStatus 执行开始事件
//   （#191 提前收拢真实序）；历史路径走 fromUiMessage 静态序（success 终态快照）。
// P-18 纪律：判据值 = 本文件字面量（TEST_*——不 import 被测实现常量作判据输入）。
// P-10 变异自证红点锚定（/tmp 备份→变异→定向跑→还原，零仓库污染；结果留任务单 §2）：
//   变异 1「组卡 tick 链退役」（buildToolGroupCard 去订阅——回退一次性渲染）→ ①④ 红；
//   变异 2「live 求和读值退役」（memberLiveMs 恒 null——只有 frozen 计入）→ ① 红；
//   变异 3「销毁退订摘除」（onFlowTick isConnected 分支删除）→ ③ 红。

// @vitest-environment jsdom

import * as fs from "fs";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fileURLToPath } from "node:url";
import { MessageView, resetToolFlowAggregation } from "../../webview/render/messages";
import type { UiBlock, UiMessage } from "../../src/panel/messages";

// ---------- P-18 测试侧独立锚定值（不 import 被测常量作判据） ----------

/** Issue #177 方案节「~100ms 连续流动」字面（#199 流动拍判据——组卡头同为 flowTicker 家族）。 */
const TEST_FLOW_TICK_MS = 100;

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");
const messagesSrc = read("webview/render/messages.ts");
/** 剥注释（判据 = 可执行源——#D-10 去注释口径）。 */
const stripComments = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/[^\n]*/g, "$1");

// ---------- UiMessage 构造辅助（toolcards-earlyfold-batchP3 同口径） ----------

function toolBlock(
  tool: string,
  id: string,
  status: string = "success",
  summary = "",
  args?: string
): UiBlock {
  return { type: "toolcall", id, tool, args: args ?? JSON.stringify({ command: id }), summary, status: status as never, output: "", outputTruncated: false };
}

const ok = (id: string, tool = "bash", summary = ""): UiBlock => toolBlock(tool, id, "success", summary);
const running = (id: string, tool = "bash"): UiBlock => toolBlock(tool, id, "running");

/** #185 工具中间轮（toolTurn=true——#184 轮位标记）。 */
function toolTurnMessage(id: string, blocks: UiBlock[]): UiMessage {
  return { id, role: "assistant", blocks, timestamp: 1_770_000_000_000, toolTurn: true };
}

/** 流式挂载（实时运行路径：流式块后 finalize）。 */
function mountStreaming(id: string): MessageView {
  const view = new MessageView(id, "assistant", () => {});
  document.body.appendChild(view.root);
  return view;
}

/** 静态挂载（历史重放路径：fromUiMessage 内部 finalize → append）。 */
function mountFinal(message: UiMessage): MessageView {
  const view = MessageView.fromUiMessage(message, () => {});
  document.body.appendChild(view.root);
  return view;
}

const allGroups = (): HTMLDetailsElement[] => [...document.querySelectorAll(".toolcard-group")] as HTMLDetailsElement[];
const groupElapsedEl = (): HTMLElement => document.querySelector(".toolcard-group-elapsed") as HTMLElement;

beforeEach(() => {
  vi.useFakeTimers();
  resetToolFlowAggregation();
  document.body.innerHTML = "";
});

afterEach(() => {
  // 订阅归零纪律（messages-flowtime 同款）：模块级 flowSubscribers 跨例持久——组卡销毁面
  // 依赖 isConnected 自退订（下一拍），例尾先清 DOM 再推一拍兑底自清（顺序敏感：先清场后推
  // 拍——孤儿订阅脱离文档即自退订；反序会让在位视图拍内重订阅残留）。
  document.body.innerHTML = "";
  vi.advanceTimersByTime(TEST_FLOW_TICK_MS);
  vi.useRealTimers();
  resetToolFlowAggregation();
});

// ---------- ① 聚合运行期间组卡头耗时流动显示（成卡空窗缺口闭合——本 Issue 主修向） ----------

describe("Issue #199 ① 聚合运行期组卡头耗时流动（成卡时成员全 running → 求和流动显示非空窗）", () => {
  it("成卡即流动：双工具执行开始事件收拢成卡 → 组头 elapsed 起表流动（旧形态恒空文本即红）", () => {
    // #191 流式真实序：toolcall_start × 2 → message_final（running 未定）→ 首个执行开始事件成卡
    const view = mountStreaming("t1");
    view.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "a" }), "");
    view.toolcallStart(1, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    view.finalize(toolTurnMessage("t1", [running("c1", "bash"), running("c2", "read")]));
    view.toolcallStatus("c1", "running"); // 执行开始（提前收拢）→ 组卡成型
    expect(allGroups().length).toBe(1);
    // 【主修向断言】成卡时刻组头 elapsed 已有流动求和显示（改造前：成员全 running →
    // frozenMs=null 恒空文本——「聚合工具耗时看不到」报障本体）
    expect(groupElapsedEl().textContent).toBe("0.0s");
    // 秒表流动（#177 口径）：500ms 窗 5 拍每拍必变位（0.0 → 0.5）
    let changes = 0;
    let last = groupElapsedEl().textContent ?? "";
    for (let i = 0; i < 5; i++) {
      vi.advanceTimersByTime(TEST_FLOW_TICK_MS);
      if ((groupElapsedEl().textContent ?? "") !== last) changes++;
      last = groupElapsedEl().textContent ?? "";
    }
    expect(changes).toBe(5);
    expect(groupElapsedEl().textContent).toBe("1.0s"); // 双成员并发求和（now-startAt 同拍同基）
  });

  it("混合态求和：1 成员终态定格 + 2 成员在途 = Σ(frozenMs + live)（正文验收 1 混合态字面）", () => {
    const view = mountStreaming("t2");
    view.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "a" }), "");
    view.toolcallStart(1, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    view.toolcallStart(2, "c3", "grep", JSON.stringify({ pattern: "x" }), "");
    view.finalize(
      toolTurnMessage("t2", [running("c1", "bash"), running("c2", "read"), running("c3", "grep")])
    );
    view.toolcallStatus("c1", "running"); // 成卡
    // c1 流转 700ms 后终态（frozenMs = 700）；c2/c3 继续在途（startAt = 0 起）
    vi.advanceTimersByTime(700);
    view.toolcallStatus("c1", "success", undefined, "done", false);
    vi.advanceTimersByTime(300);
    // 【混合态断言】求和 = 终态成员 0.7s + 在途成员各 1.0s（startAt 同基 t=0——frozen
    // 成员与 live 成员同拍求和，非仅 frozen 子集）：组头 0.7 + 1.0 + 1.0 = 2.7s
    expect(groupElapsedEl().textContent).toBe("2.7s");
    // 继续流动（在途成员驱动——每拍必变位）
    vi.advanceTimersByTime(TEST_FLOW_TICK_MS);
    expect(groupElapsedEl().textContent).toBe("2.9s"); // 0.7 + 1.1 + 1.1
  });

  it("在途成员冻结转流：c2 也终态（+500ms）→ 求和转入 0.7 + 1.2 + 在途 c3 流动", () => {
    const view = mountStreaming("t3");
    view.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "a" }), "");
    view.toolcallStart(1, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    view.toolcallStart(2, "c3", "grep", JSON.stringify({ pattern: "x" }), "");
    view.finalize(
      toolTurnMessage("t3", [running("c1", "bash"), running("c2", "read"), running("c3", "grep")])
    );
    view.toolcallStatus("c1", "running");
    vi.advanceTimersByTime(700);
    view.toolcallStatus("c1", "success", undefined, "done", false);
    vi.advanceTimersByTime(500);
    view.toolcallStatus("c2", "success", undefined, "done", false); // c2 frozenMs = 1200
    // 求和 = 0.7 + 1.2 + c3 在途 1.2 = 3.1s
    expect(groupElapsedEl().textContent).toBe("3.1s");
  });
});

// ---------- ② 全成员终态定格（验收 2：终值与逐块求和一致 + 定格退订零跳动） ----------

describe("Issue #199 ② 全成员终态定格：组头终值 = 逐块求和（定格后停摆零漂移）", () => {
  it("三成员依次终态 → 组头定格 Σ(0.7 + 1.2 + 1.8) = 3.7s；定格后 5s 推进零漂移", () => {
    const view = mountStreaming("t4");
    view.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "a" }), "");
    view.toolcallStart(1, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    view.toolcallStart(2, "c3", "grep", JSON.stringify({ pattern: "x" }), "");
    view.finalize(
      toolTurnMessage("t4", [running("c1", "bash"), running("c2", "read"), running("c3", "grep")])
    );
    view.toolcallStatus("c1", "running");
    vi.advanceTimersByTime(700);
    view.toolcallStatus("c1", "success", undefined, "done", false);
    vi.advanceTimersByTime(500);
    view.toolcallStatus("c2", "success", undefined, "done", false);
    vi.advanceTimersByTime(600);
    view.toolcallStatus("c3", "success", undefined, "done", false); // c3 frozenMs = 1800
    // 【验收 2】定格终值 = 逐块求和一致（0.7 + 1.2 + 1.8）
    expect(groupElapsedEl().textContent).toBe("3.7s");
    // 与逐块求和交叉验证：组内各成员单卡 elapsed 文本恰为 0.7/1.2/1.8（组头 = Σ 逐块）
    const memberElapsed = [...allGroups()[0]!.querySelectorAll(".toolcard-elapsed")].map(
      (el) => el.textContent
    );
    expect(memberElapsed).toEqual(["0.7s", "1.2s", "1.8s"]);
    // 定格后停摆：后续拍零漂移（退订——组头不复活不跳动）
    vi.advanceTimersByTime(5_000);
    expect(groupElapsedEl().textContent).toBe("3.7s");
  });

  it("全成员终态 → 组级订阅退订（末活订阅停表口径：定时器计数归零）", () => {
    const view = mountStreaming("t5");
    view.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "a" }), "");
    view.toolcallStart(1, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    view.finalize(toolTurnMessage("t5", [running("c1", "bash"), running("c2", "read")]));
    view.toolcallStatus("c1", "running");
    expect(vi.getTimerCount()).toBe(1); // 共乘单源：组级订阅 + 成员卡订阅同表（一 setInterval）
    vi.advanceTimersByTime(400);
    view.toolcallStatus("c1", "success", undefined, "done", false);
    view.toolcallStatus("c2", "success", undefined, "done", false);
    vi.advanceTimersByTime(TEST_FLOW_TICK_MS); // 拍内自清（成员卡 refreshElapsed 定格 + 组头定格退订）
    expect(vi.getTimerCount()).toBe(0); // 全员定格 → 停表（idle 零悬挂 interval）
  });
});

// ---------- ③ 共乘 ticker 断言 + 组卡销毁退订（验收 3） ----------

describe("Issue #199 ③ 共乘单源 + 组卡销毁退订（isConnected 自退订——#177 同构）", () => {
  it("共乘单源：组卡 + 成员卡并发 = 恰 1 个 interval（组卡独立 setInterval 即红）；源面恰一处 setInterval", () => {
    const view = mountStreaming("t6");
    view.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "a" }), "");
    view.toolcallStart(1, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    view.finalize(
      toolTurnMessage("t6", [running("c1", "bash"), running("c2", "read")])
    );
    view.toolcallStatus("c1", "running"); // 成卡（组级订阅入册）
    expect(allGroups().length).toBe(1);
    // 组级 + 成员卡 ×2 = 3 订阅 1 interval（组级独立 setInterval 形态 = 2 即红；thinking
    // 域另有 500ms 节流 setTimeout 不计入本断言面——计数口径 = 间隔单源判据）
    expect(vi.getTimerCount()).toBe(1);
    // 源面结构锚：messages.ts 可执行源恰一处 setInterval / 一处 clearInterval（#177 单源族
    // 扩容 #199 后保持——组级订阅零新计时器）
    const exec = stripComments(messagesSrc);
    expect(exec.match(/setInterval\(/g) ?? []).toHaveLength(1);
    expect(exec.match(/clearInterval\(/g) ?? []).toHaveLength(1);
    expect(exec).toContain("subscriber.onFlowTick();"); // 订阅回调单源（共乘拍分发）
  });

  it("组卡销毁退订（resetToolFlowAggregation）：run 边界丢段后下一拍自清——定时器归零（悬挂长鸣防线）", () => {
    const view = mountStreaming("t7");
    view.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "a" }), "");
    view.toolcallStart(1, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    view.finalize(toolTurnMessage("t7", [running("c1", "bash"), running("c2", "read")]));
    view.toolcallStatus("c1", "running");
    expect(vi.getTimerCount()).toBe(1);
    // 组卡销毁（run 边界——段链丢弃）：旧卡脱离文档 + 视图整链移除
    view.root.remove();
    resetToolFlowAggregation();
    // isConnected 自退订（#177 同构）：至多一拍自清（悬挂订阅不驱表）
    vi.advanceTimersByTime(TEST_FLOW_TICK_MS);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("段生长重建：成员并入 → 新卡重建 → 新订阅随新卡流动（旧订阅者 isConnected 自清），求和面含新成员", () => {
    // 轮 1：单工具（平铺——阈值语义保持 #185）
    const s1 = mountStreaming("s1");
    s1.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "a" }), "");
    s1.finalize(toolTurnMessage("s1", [running("c1", "bash")]));
    s1.toolcallStatus("c1", "running");
    expect(allGroups().length).toBe(0); // 1 工具段平铺
    vi.advanceTimersByTime(500);
    s1.toolcallStatus("c1", "success", undefined, "done", false); // c1 frozen 0.5s
    // 轮 2：第二工具执行开始 → 跨消息生长成卡（重建——新订阅者）
    const s2 = mountStreaming("s2");
    s2.toolcallStart(0, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    s2.finalize(toolTurnMessage("s2", [running("c2", "read")]));
    s2.toolcallStatus("c2", "running");
    expect(allGroups().length).toBe(1);
    vi.advanceTimersByTime(300);
    // 生长卡求和 = c1 frozen 0.5 + c2 live 0.3 = 0.8s（重建卡的新订阅者照常流动）
    expect(groupElapsedEl().textContent).toBe("0.8s");
    expect(vi.getTimerCount()).toBe(1); // 仍一表（重建卡订阅 + c2 成员卡订阅共乘）
  });
});

// ---------- ④ 既有组卡语义零回归（#110/#129/#185/#191——验收 4） ----------

describe("Issue #199 ④ 既有组卡语义零回归（历史冻结求和面 / #D-04 迟到 status / 阈值与收拢判据）", () => {
  it("历史重放（fromUiMessage 静态序 success）：组头 = 既有终态求和面零变化（无订阅——历史面恒静）", () => {
    mountFinal(
      toolTurnMessage("h1", [ok("c1", "bash", "跑测试"), ok("c2", "read", "读 a.ts")])
    );
    expect(allGroups().length).toBe(1);
    // 历史重放无流式时源 → 全员 frozenMs=null → 组头零显示（既有「不可知不杜撰」语义）
    expect(groupElapsedEl().textContent).toBe("");
    // 历史面零订阅（createFlowElapsed 构造点首评 null → 清空退订）
    expect(vi.getTimerCount()).toBe(0);
  });

  it("#D-04 迟到终态事件组内就地刷新：收拢后 status(success) 到达 → 求和面下一拍自然刷新（无 relayout 也刷新）", () => {
    // 成卡（全员 running 流动中）→ 迟到终态事件（无 relayout 触发）→ 组头下一拍定格
    const view = mountStreaming("t8");
    view.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "a" }), "");
    view.toolcallStart(1, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    view.finalize(toolTurnMessage("t8", [running("c1", "bash"), running("c2", "read")]));
    view.toolcallStatus("c1", "running");
    vi.advanceTimersByTime(600); // 流动至 c1+c2 各 0.6s → 求和 1.2s
    expect(groupElapsedEl().textContent).toBe("1.2s");
    // 双迟到终态（#D-04 路由——组内就地刷新，零重排）：各自 frozenMs = 600 → 求和 = 1.2s
    view.toolcallStatus("c1", "success", undefined, "done", false);
    view.toolcallStatus("c2", "success", undefined, "done", false);
    expect(groupElapsedEl().textContent).toBe("1.2s"); // 拍间事件零直写（组头随拍刷新）；值恰好同前（live→frozen 等值交接）
    vi.advanceTimersByTime(TEST_FLOW_TICK_MS);
    expect(groupElapsedEl().textContent).toBe("1.2s"); // 下一拍：frozen 求和 0.6 + 0.6（#D-04 刷新路径到位）
    vi.advanceTimersByTime(2_000);
    expect(groupElapsedEl().textContent).toBe("1.2s"); // 定格零漂移
    expect(vi.getTimerCount()).toBe(0); // 全员终态 → 停表（#D-04 迟到终态后零悬挂）
  });

  it("组头求和仅计 toolcall 成员（thinking 折入零计时贡献——#129 语义保持）", () => {
    const view = mountStreaming("t9");
    view.thinkingDelta(0, "中间思考");
    view.toolcallStart(1, "c1", "bash", JSON.stringify({ command: "a" }), "");
    view.toolcallStart(2, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    view.finalize(
      toolTurnMessage("t9", [{ type: "thinking", text: "中间思考" } as UiBlock, running("c1"), running("c2")])
    );
    view.toolcallStatus("c1", "running"); // 收拢（thinking 折入 + 双工具成卡）
    expect(allGroups().length).toBe(1);
    expect(groupElapsedEl().textContent).toBe("0.0s"); // 起表（thinking 零贡献——双工具成员计时）
    vi.advanceTimersByTime(500);
    expect(groupElapsedEl().textContent).toBe("1.0s"); // 求和 = 双 toolcall 成员各 0.5s（thinking 不计入）
  });

  it("阈值/收拢判据零回归：单工具轮平铺（组头零面）；手动展开豁免卡断段（#89/#191 语义）", () => {
    // 单工具轮：1 工具段平铺——无组卡无组头（#185 阈值语义）
    const s1 = mountStreaming("u1");
    s1.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "a" }), "");
    s1.finalize(toolTurnMessage("u1", [running("c1")]));
    s1.toolcallStatus("c1", "running");
    expect(allGroups().length).toBe(0);
    expect(document.querySelectorAll(".toolcard-group-elapsed").length).toBe(0);
  });
});
