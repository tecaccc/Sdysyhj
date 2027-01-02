// Issue #221（批 P18，TASK-111）工具轮消息内叙述文本分段判据细化单测：#185 B 口径
// 「平铺即断段」细化为「前言豁免」——消息内位于首个 toolcall member 之前的 text（叙述前言：
// 模型边叙述边调工具——真实 pi 全链实测形态 [thinking, text, toolcall]）不再终结在途段
// （平铺渲染保持——B 口径原意），本消息 toolcall 与前段连成同段 → 跨消息聚合恢复。
// 既有断段语义保持（回归红线）：①text-only 消息（消息级叙述——#185 ②「前后各成段」口径）
// ②消息内 toolcall 后置 text（收束叙述）③1 工具段平铺阈值 ④非 text flat（错误/中止卡
// ——#89 信息优先级）照旧断段。
// 断言口径（Issue #221 验收 1~4；正文权威——匿名 REST 亲取复核全文）：
//   ① [thinking,text,toolcall]×2 连续工具轮 → 一张跨消息组卡（红先 = 修前每段 1 toolcall
//     恒 < TOOL_GROUP_MIN_RUN(2) 零组卡——诊断复现件场景 G 锚）；[text,toolcall]×2 无
//     thinking 变体同口径（前言渲染于卡前）；前言豁免接续既有生长段；早收面（#191
//     tool_execution_start 通道）同判据；
//     【#223 改锚】前言思考（后随 text）不再折入：组卡仅含工具卡、前言思考独立于正文上方
//     （折入断言随批 P20 邻接判据修订改锚——本文件 ① 断言面已同步，语义留痕）；
//   ② [tc,text,tc] 消息内后置 text 断段保持（终稿面 + 早收面双跑）+ [tc,text]/[text,tc]
//     位次 A/B 对照（同消息形态位次定聚合——判据差异直证）；
//   ③ text-only 轮断段保持（#185 ② 语义回归：前言判据 = 同消息内 toolcall 前置——text-only
//     消息无 toolcall member 永不豁免；[thinking,text] 无工具中间轮同口径）；
//   ④ 阈值语义保持（前言 + 1 工具段平铺——豁免不改计数）；非文本 flat 不豁免（错误卡照旧
//     断段）；段内 flat 节点渲染位保序（卡渲染位 = 段首成员块位——text 本体块位不动、节点
//     同一零重建：[thinking,text,tc] 宿主 = [卡,text] / [text,tc] 宿主 = [text,卡]）；
//   ⑤ 历史/实时同构（fromUiMessage 静态终稿序 = 流式早收序——一卡/成员序/chips/渲染位/
//     壳态全等断言）。
// 挂载口径：MessageView 直挂（toolcards-crossmessage-batchO3 / earlyfold-batchP3 同链路；
// jsdom 环境直 import render 层）；跨消息协调器模块态经 resetToolFlowAggregation() 每例
// 复位（确定性——模块级单例不跨例泄漏）。
// 【既有族改锚】toolcards-earlyfold-batchP3「text 轮打断 B 口径保持」原夹具 [text, running tc]
// = 本批前言形态（修后不断段——前言覆盖随迁本文件早收面例）；该例改锚 text-only 轮（消息级
// 叙述锚——#185 ② 口径在早收语境的延续）。
// P-10 变异自证红点锚定（/tmp 备份→变异→定向跑→还原，零仓库污染；结果留任务单 §3）：
//   变异 1「前言豁免摘除」（分段器 flat 恒断段——回退 #185 原口径）→ ① 红；
//   变异 2「后置断段摘除」（前言判据退化为消息内任意 text 豁免）→ ② 红；
//   变异 3「text-only 断段摘除」（无 toolcall member 消息的 text 误豁免）→ ③ 红。

// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from "vitest";
import { MessageView, resetToolFlowAggregation } from "../../webview/render/messages";
import type { UiBlock, UiMessage } from "../../src/panel/messages";

// ---------- UiMessage 构造辅助（toolcards-crossmessage-batchO3 / earlyfold-batchP3 同口径） ----------

function toolBlock(
  tool: string,
  id: string,
  status: string = "success",
  summary = "",
  args?: string
): UiBlock {
  return { type: "toolcall", id, tool, args: args ?? JSON.stringify({ command: id }), summary, status: status as never, output: "", outputTruncated: false };
}

function textBlock(text: string): UiBlock {
  return { type: "text", text } as UiBlock;
}

function thinkingBlock(text: string): UiBlock {
  return { type: "thinking", text } as UiBlock;
}

const ok = (id: string, tool = "bash", summary = ""): UiBlock => toolBlock(tool, id, "success", summary);

/** #191 流式实时路径夹具：中间轮终稿块 status = running（pi 真实序——final 时终态未到，
 *  执行开始事件后到经 #D-04 路由组内刷新）。 */
const running = (id: string, tool = "bash"): UiBlock => toolBlock(tool, id, "running");

/** #185 工具中间轮（stopReason=toolUse 翻译字段 toolTurn=true——#184 轮位标记）。 */
function toolTurnMessage(id: string, blocks: UiBlock[]): UiMessage {
  return { id, role: "assistant", blocks, timestamp: 1_770_000_000_000, toolTurn: true };
}

/** user 回声终稿（run 边界判据——#185 方案 6 字面）。 */
function userMessage(id: string, text: string): UiMessage {
  return { id, role: "user", blocks: [textBlock(text)], timestamp: 1_770_000_000_000 };
}

/** 静态挂载（历史重放/终稿面路径：fromUiMessage 内部 finalize → append）。 */
function mountFinal(message: UiMessage): MessageView {
  const view = MessageView.fromUiMessage(message, () => {});
  document.body.appendChild(view.root);
  return view;
}

/** 流式挂载（实时运行路径：stream_start 形态先 append，流式块后 finalize）。 */
function mountStreaming(id: string): MessageView {
  const view = new MessageView(id, "assistant", () => {});
  document.body.appendChild(view.root);
  return view;
}

/** user 挂载（回声终稿 finalize = run 边界收口）。 */
function mountUser(message: UiMessage): MessageView {
  const view = new MessageView(message.id, "user", () => {});
  view.finalize(message);
  document.body.appendChild(view.root);
  return view;
}

const allGroups = (): HTMLDetailsElement[] => [...document.querySelectorAll(".toolcard-group")] as HTMLDetailsElement[];
const chipsTexts = (root: ParentNode): string[] =>
  [...root.querySelectorAll(".toolcard-group-chips .toolcard-group-chip")].map((c) => c.textContent ?? "");
const bodyMemberKinds = (root: ParentNode): string[] =>
  [...root.querySelectorAll(".toolcard-group-body > .blk")].map((el) => el.className);
/** 消息 body 直系子块类名序（flat 渲染位保序断言面——组卡与前言/后置 text 交错序）。 */
const bodyChildClasses = (root: ParentNode): string[] =>
  [...(root.querySelector(".message-body") as HTMLElement).children].map((el) => el.className);

beforeEach(() => {
  resetToolFlowAggregation();
  document.body.innerHTML = "";
});

// ---------- ① 前言聚合恢复（红先 = 修前零组卡形态——Issue #221 验收 1） ----------

describe("Issue #221 ① 消息内叙述前言聚合恢复（[thinking,text,toolcall] 前言形态）", () => {
  it("终稿面：[thinking,text,toolcall]×2 → 一张跨消息组卡（前言思考独立 + 平铺可见 + 节点同一零重建 + 渲染位保序）", () => {
    // 步 1：m1 单独在位——段 [tc] 1 工具平铺（阈值语义保持；【#223 改锚】前言思考不作
    // member——flat 独立窗原序直出），原始块序直出
    const m1 = mountFinal(toolTurnMessage("t1", [thinkingBlock("先想一下"), textBlock("先说明再动手"), ok("c1", "bash", "跑测试")]));
    expect(allGroups().length).toBe(0);
    expect(bodyChildClasses(m1.root)).toEqual(["blk blk-thinking", "blk blk-text", "blk blk-toolcall"]);
    const textNode1 = m1.root.querySelector(".message-body > .blk-text");
    expect(textNode1).not.toBeNull();
    // 步 2：m2 同形态 → 前言不收口 → 跨消息连段 [tc,tc] → 一张组卡（【#223 改锚】组卡仅
    // 含工具卡——前言思考独立于正文上方；修前消息级整批折入 [thinking,tc,thinking,tc]
    // （#221 修前：每 toolcall 被自身消息 text 前言隔断成单例段——恒零组卡）
    const m2 = mountFinal(toolTurnMessage("t2", [thinkingBlock("再想一下"), textBlock("再说明继续"), ok("c2", "read", "读 a.ts")]));
    expect(allGroups().length).toBe(1);
    const card = allGroups()[0]!;
    expect(m1.root.contains(card)).toBe(true); // 卡宿 = 段首成员消息 m1（tc1 块位）
    expect(bodyMemberKinds(card)).toEqual(["blk blk-toolcall", "blk blk-toolcall"]); // 卡仅工具（text/thinking 留消息体平铺）
    expect(chipsTexts(card)).toEqual(["bash × 1", "read × 1"]); // 「思考 × N」零渲染（N = 0）
    // 渲染位保序：卡 = 段首成员（m1 tc1）块位；前言思考/前言 text 本体块位不动（节点同一零
    // 重建——成员折入卡的位移不波及 flat 节点；思考窗按原始块序位于其正文上方）
    expect(m1.root.querySelector(".message-body > .blk-text")).toBe(textNode1);
    expect(bodyChildClasses(m1.root)).toEqual(["blk blk-thinking", "blk blk-text", "blk blk-toolcall-group"]);
    expect((m1.root.querySelector(".message-body > .blk-text") as HTMLElement).textContent).toContain("先说明再动手"); // B 口径原意：叙述可见
    // m2：工具尽入卡、前言思考/前言 text 留壳平铺（壳恒显——可见性保持）
    expect(bodyChildClasses(m2.root)).toEqual(["blk blk-thinking", "blk blk-text"]);
    expect(m1.root.classList.contains("flow-aggregated")).toBe(false);
    expect(m2.root.classList.contains("flow-aggregated")).toBe(false);
  });

  it("终稿面：[text,toolcall]×2（无 thinking 变体）→ 一卡；前言 text 渲染于卡前（块位保序）", () => {
    const m1 = mountFinal(toolTurnMessage("t1", [textBlock("开场叙述"), ok("c1", "bash", "跑测试")]));
    expect(allGroups().length).toBe(0); // 1 工具段平铺（阈值）
    const m2 = mountFinal(toolTurnMessage("t2", [textBlock("续接叙述"), ok("c2", "read", "读 a.ts")]));
    expect(allGroups().length).toBe(1); // 前言豁免 → 跨消息连段成卡
    expect(bodyChildClasses(m1.root)).toEqual(["blk blk-text", "blk blk-toolcall-group"]); // 前言 text 在卡前（卡 = 段首成员 c1 块位）
    expect(bodyChildClasses(m2.root)).toEqual(["blk blk-text"]);
    expect(chipsTexts(m1.root)).toEqual(["bash × 1", "read × 1"]);
  });

  it("前言豁免接续既有段：[tc,tc] 成卡后 [text,tc] 不收段 → 生长一卡 4 工具", () => {
    const m1 = mountFinal(toolTurnMessage("t1", [ok("a1", "bash", "一"), ok("a2", "read", "二")]));
    expect(allGroups().length).toBe(1); // 前段两工具成卡
    const m2 = mountFinal(toolTurnMessage("t2", [textBlock("边说边做"), ok("a3", "bash", "三")]));
    const m3 = mountFinal(toolTurnMessage("t3", [ok("a4", "read", "四")]));
    expect(allGroups().length).toBe(1); // 仍一卡（前言豁免不打断生长段——修前 m2 text 收段 = 两卡）
    const card = allGroups()[0]!;
    expect(card.querySelectorAll(".blk-toolcall").length).toBe(4);
    expect(chipsTexts(card)).toEqual(["bash × 2", "read × 2"]);
    expect(bodyChildClasses(m2.root)).toEqual(["blk blk-text"]); // m2 前言留壳平铺
    expect(m3.root.classList.contains("flow-aggregated")).toBe(true); // 全成员贡献壳收隐
  });

  it("早收面（#191 通道）：流式 [thinking,text,toolcall]×2 running + 执行开始事件 → 一张跨消息组卡", () => {
    const s1 = mountStreaming("t1");
    s1.thinkingDelta(0, "先想一下");
    s1.textDelta(1, "先说明再动手");
    s1.toolcallStart(2, "c1", "bash", JSON.stringify({ command: "npm test" }), "");
    s1.finalize(toolTurnMessage("t1", [thinkingBlock("先想一下"), textBlock("先说明再动手"), running("c1", "bash")]));
    expect(allGroups().length).toBe(0); // final（running 终态未定）零收拢（#191 终稿面判据）
    s1.toolcallStatus("c1", "running"); // tool_execution_start → 提前收拢（前言判据随早收面 member 判据同源推导）
    const s2 = mountStreaming("t2");
    s2.thinkingDelta(0, "再想一下");
    s2.textDelta(1, "再说明继续");
    s2.toolcallStart(2, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    s2.finalize(toolTurnMessage("t2", [thinkingBlock("再想一下"), textBlock("再说明继续"), running("c2", "read")]));
    s2.toolcallStatus("c2", "running");
    expect(allGroups().length).toBe(1); // 【#221】前言豁免 → 跨消息一卡（修前：早收面同样零卡）
    const card = allGroups()[0]!;
    expect(s1.root.contains(card)).toBe(true);
    // 【#223 改锚】前言思考（后随 text）不作 member——卡仅工具（修前消息级整批折入组内 2）
    expect(bodyMemberKinds(card)).toEqual(["blk blk-toolcall", "blk blk-toolcall"]);
    expect(chipsTexts(card)).toEqual(["bash × 1", "read × 1"]); // 思考 chip 零渲染（N = 0）
    expect(bodyChildClasses(s1.root)).toEqual(["blk blk-thinking", "blk blk-text", "blk blk-toolcall-group"]); // 思考窗 + 前言 text 平铺可见（卡 = tc1 块位）
    expect(bodyChildClasses(s2.root)).toEqual(["blk blk-thinking", "blk blk-text"]);
    expect(card.textContent).toContain("进行中"); // running 态组内呈现（#191 语义零变化）
  });
});

// ---------- ② 消息内后置 text 断段保持（收束叙述——绿锚防漂移，Issue #221 验收 3） ----------

describe("Issue #221 ② 消息内后置 text 断段保持（[tc,text,tc] 收束形态——修前绿锚）", () => {
  it("终稿面：[tc,text,tc] 单消息 → 后置 text 断段两 1 工具段平铺（零卡 + 原始块序直出）", () => {
    const view = mountFinal(toolTurnMessage("t1", [ok("c1", "bash", "跑测试"), textBlock("这一步完成，继续下一步。"), ok("c2", "read", "读 a.ts")]));
    expect(allGroups().length).toBe(0); // 后置 text 断段（段 [c1] / [c2] 各 1 工具平铺）
    expect(bodyChildClasses(view.root)).toEqual(["blk blk-toolcall", "blk blk-text", "blk blk-toolcall"]); // 原始块序
    expect(view.root.classList.contains("flow-aggregated")).toBe(false);
  });

  it("终稿面 A：[tc,text] + [tc] → 后置 text 收段（零卡——位次对照基线）", () => {
    const a1 = mountFinal(toolTurnMessage("a1", [ok("c1", "bash", "跑测试"), textBlock("做完这步说明一下")]));
    const a2 = mountFinal(toolTurnMessage("a2", [ok("c2", "read", "读 a.ts")]));
    expect(allGroups().length).toBe(0); // c1 段被后置 text 收口（1 工具平铺）+ c2 新段（1 工具平铺）
    expect(bodyChildClasses(a1.root)).toEqual(["blk blk-toolcall", "blk blk-text"]);
    expect(a1.root.classList.contains("flow-aggregated")).toBe(false);
  });

  it("终稿面 B：[text,tc] + [tc] → 前言连段成卡（同两轮消息形态、text 位次前移——判据差异直证）", () => {
    const b1 = mountFinal(toolTurnMessage("b1", [textBlock("先说明再动手"), ok("c1", "bash", "跑测试")]));
    const b2 = mountFinal(toolTurnMessage("b2", [ok("c2", "read", "读 a.ts")]));
    expect(allGroups().length).toBe(1); // 【#221】前言不收段 → 跨消息连段成卡
    expect(bodyChildClasses(b1.root)).toEqual(["blk blk-text", "blk blk-toolcall-group"]);
    expect(b2.root.classList.contains("flow-aggregated")).toBe(true);
  });

  it("早收面：[tc,text,tc] running + 执行开始事件 → 后置 text 断段保持（零卡 + 平铺原始序）", () => {
    const s1 = mountStreaming("t1");
    s1.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "ls" }), "");
    s1.textDelta(1, "这一步完成，继续。");
    s1.toolcallStart(2, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    s1.finalize(toolTurnMessage("t1", [running("c1", "bash"), textBlock("这一步完成，继续。"), running("c2", "read")]));
    s1.toolcallStatus("c1", "running"); // 早收：text 后置（c1 member 在前）恒非前言 → 断段
    expect(allGroups().length).toBe(0); // 段 [c1] / [c2] 各 1 工具平铺（断段 + 阈值语义保持）
    expect(bodyChildClasses(s1.root)).toEqual(["blk blk-toolcall", "blk blk-text", "blk blk-toolcall"]);
  });
});

// ---------- ③ text-only 轮断段保持（#185 ② 语义回归——绿锚防漂移，Issue #221 验收 2） ----------

describe("Issue #221 ③ text-only 轮断段保持（消息级叙述——前言判据 = 同消息内 toolcall 前置）", () => {
  it("text-only 轮间隔：前后工具各成段（text-only 消息无 toolcall member 永不豁免）", () => {
    const m1 = mountFinal(toolTurnMessage("t1", [ok("c1", "bash", "跑测试")]));
    expect(allGroups().length).toBe(0); // 1 工具段平铺
    const m2 = mountFinal(toolTurnMessage("t2", [textBlock("说明一下当前进度。")]));
    expect(m2.root.querySelectorAll(".message-body > .blk-text").length).toBe(1); // text 平铺可见
    expect(allGroups().length).toBe(0); // text-only 轮收段（若误豁免——m3 工具将并入 m1 段）
    const m3 = mountFinal(toolTurnMessage("t3", [ok("c2", "read", "读 a.ts")]));
    const m4 = mountFinal(toolTurnMessage("t4", [ok("c3", "bash", "再一步")]));
    expect(allGroups().length).toBe(1); // 后段 {c2, c3} 成卡（前段 [c1] 独立平铺——#185 ② 口径）
    const card = allGroups()[0]!;
    expect(card.querySelectorAll(".blk-toolcall").length).toBe(2);
    expect(m3.root.contains(card)).toBe(true); // 后段卡宿 = 段首成员消息 m3
    expect(card.textContent).not.toContain("跑测试"); // m1 前段成员零混入（text-only 轮收段直证）
  });

  it("[thinking,text] 中间轮（无 toolcall member）照旧断段——同消息无工具前言零豁免", () => {
    const m1 = mountFinal(toolTurnMessage("t1", [ok("c1", "bash", "跑测试")]));
    const m2 = mountFinal(toolTurnMessage("t2", [thinkingBlock("想一下"), textBlock("说明进度")]));
    const m3 = mountFinal(toolTurnMessage("t3", [ok("c2", "read", "读 a.ts")]));
    expect(allGroups().length).toBe(0); // m2 无 toolcall member → text 收段（thinking 亦不跨 m2 连段）
    expect(bodyChildClasses(m2.root)).toEqual(["blk blk-thinking", "blk blk-text"]);
  });
});

// ---------- ④ 阈值语义 + 非文本 flat 断段 + flat 渲染位保序（行为面走查锚） ----------

describe("Issue #221 ④ 阈值语义 / 非文本 flat / 渲染位保序边界", () => {
  it("前言 + 1 工具段平铺（阈值 ≥2 语义保持——前言豁免不改计数）", () => {
    const view = mountFinal(toolTurnMessage("t1", [thinkingBlock("想一下"), textBlock("说明"), ok("c1", "bash", "跑测试")]));
    expect(allGroups().length).toBe(0); // 段 [thinking, c1] 1 工具 → 平铺（thinking 不计数）
    expect(bodyChildClasses(view.root)).toEqual(["blk blk-thinking", "blk blk-text", "blk blk-toolcall"]);
  });

  it("非文本 flat 不豁免：消息内错误卡（首个 member 位前）照旧断段（#89 语义零触碰）", () => {
    const m1 = mountFinal(toolTurnMessage("t1", [ok("c1", "bash", "跑测试")]));
    // m2：text（前言位）+ 错误卡（位于本消息唯一 member 之前——若误按位次豁免将并入 m1 段成卡）
    const m2 = mountFinal(toolTurnMessage("t2", [textBlock("先说明"), toolBlock("read", "c-err", "error"), ok("c2", "bash", "正常工具")]));
    expect(allGroups().length).toBe(0); // 错误卡收段（段 [c1] 收口 / [c2] 单工具）——非 text flat 恒不豁免
    expect(m2.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(2); // 错误卡 + 正常卡平铺直出
    expect(m2.root.classList.contains("flow-aggregated")).toBe(false);
  });
});

// ---------- ⑤ 历史/实时同构（Issue #221 验收 4） ----------

describe("Issue #221 ⑤ 历史/实时同构（fromUiMessage 静态终稿序 = 流式早收序）", () => {
  it("前言形态两路径同构：一卡 / 成员序 / chips / 渲染位 / 壳态全等（早收 running 面 vs 静态 success 面）", () => {
    // 实时路径（流式 → final running → tool_execution_start 早收——前言判据随早收面 member 判据推导）
    const s1 = mountStreaming("L1");
    s1.thinkingDelta(0, "同构思考一");
    s1.textDelta(1, "同构叙述一");
    s1.toolcallStart(2, "c1", "bash", JSON.stringify({ command: "npm test" }), "");
    s1.finalize(toolTurnMessage("L1", [thinkingBlock("同构思考一"), textBlock("同构叙述一"), running("c1", "bash")]));
    s1.toolcallStatus("c1", "running");
    const s2 = mountStreaming("L2");
    s2.thinkingDelta(0, "同构思考二");
    s2.textDelta(1, "同构叙述二");
    s2.toolcallStart(2, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    s2.finalize(toolTurnMessage("L2", [thinkingBlock("同构思考二"), textBlock("同构叙述二"), running("c2", "read")]));
    s2.toolcallStatus("c2", "running");
    // 历史重放路径（run 边界后同消息形态静态序重建——success 终态面判据）
    mountUser(userMessage("u-boundary", "边界"));
    const r1 = mountFinal(toolTurnMessage("R1", [thinkingBlock("同构思考一"), textBlock("同构叙述一"), ok("c1", "bash", "跑测试")]));
    const r2 = mountFinal(toolTurnMessage("R2", [thinkingBlock("同构思考二"), textBlock("同构叙述二"), ok("c2", "read", "读 a.ts")]));
    expect(allGroups().length).toBe(2);
    const [liveCard, replayCard] = allGroups();
    expect(bodyMemberKinds(liveCard!)).toEqual(bodyMemberKinds(replayCard!)); // 成员序同构
    expect(chipsTexts(liveCard!)).toEqual(chipsTexts(replayCard!)); // chips 同构
    expect(bodyChildClasses(s1.root)).toEqual(bodyChildClasses(r1.root)); // 宿主消息渲染位同构（组卡 + 前言 text）
    expect(bodyChildClasses(s2.root)).toEqual(bodyChildClasses(r2.root)); // 贡献消息（前言 text 留壳）
    expect(s1.root.classList.contains("flow-aggregated")).toBe(r1.root.classList.contains("flow-aggregated"));
    expect(s2.root.classList.contains("flow-aggregated")).toBe(r2.root.classList.contains("flow-aggregated"));
  });
});
