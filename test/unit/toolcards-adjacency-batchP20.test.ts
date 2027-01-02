// Issue #223（批 P20，TASK-113）思考块折入邻接判据单测：#191/#221 折入判据自消息级收窄为
// 块级邻接——用户澄清口径（Issue #223 正文权威）：思考后直接接工具（thinking 紧邻 toolcall
// member）→ 折入组卡；思考后是正文（thinking 后随 text 块）→ 独立折叠态窗口渲染于正文上方
// （不折入）。同消息内连串思考视为一体（串尾紧邻 toolcall → 整串折入；串后随 text → 整串
// 独立）。两入口（终稿面 flowAppendToolTurn / 提前收拢面 flowCollectToolTurnEarly）单源
// 判定（toolTurnThinkingMembers）；组卡「思考 × N」计数面零变化（仅 member 资格收窄）；
// 块序保持（flat 思考按原始块序位于其正文上方；折入思考置组卡内工具上方——#191 上置语义
// 保持）；#221 前言 text 判据零触碰；历史/实时同构。断言口径（Issue #223 验收 1~5）：
//   ① [thinking,text,toolcall]×2（边叙述边调工具——用户实测复现形态）：两枚思考独立于
//     正文上方（组外折叠态 .thinking-details 在位）+ 组卡仅含工具卡（红先：修前消息级
//     整批折入组内 = 2——诊断锚计数）；连串思考 [thinking,thinking,text,toolcall] 同口径
//     （串后随 text 整串独立——红先）；早收面（#191 tool_execution_start 通道）同判据；
//   ② [thinking,toolcall]×2 直连形态：思考折入 + 「思考 × N」计数在位（既有 #129/#191
//     语义回归锚——修前绿、修后仍绿防漂移）；早收面同构；
//   ③ [text,thinking,toolcall] 中位直连：折入（紧邻 toolcall——前言 text 平铺保持）；
//     连串 [thinking,thinking,toolcall] 整串折入（串尾邻接传递——变异 ② 锚）；
//   ④ 终轮 [thinking,text]：思考在正文上方（终轮排除零变化）+ run 边界收口（终轮 finalize
//     复位——后续 run 不并段；变异 ③ 锚；修前绿、修后仍绿）；
//   ⑤ #181/#194 思考块自身行为零回退（独立窗折叠 details 形态 open=false / 文本面在位）
//     + 既有族零回退（折入断言改锚留痕：toolcards-inmessage-text ①/④ · crossmessage ③
//     思考计数例随本批语义修订改锚）。
// 挂载口径：MessageView 直挂（toolcards-inmessage-text / earlyfold-batchP3 同链路；jsdom
//   环境直 import render 层）；跨消息协调器模块态经 resetToolFlowAggregation() 每例复位
//   （确定性——模块级单例不跨例泄漏）。
// P-10 变异自证红点锚定（/tmp 备份→变异→定向跑→还原，sha256 前后核证；结果留任务单 §3）：
//   变异 1「邻接豁免摘除回消息级」（toolTurnThinkingMembers 恒 true——thinking 无条件
//   member）→ ① 红；变异 2「连串思考一体摘除」（逆序传递项摘除——仅紧邻块直判）→ ③ 连串
//   红；变异 3「终轮排除破坏」（finalize 非工具轮分支 run 边界复位摘除）→ ④ 红（后续 run
//   并段）。

// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from "vitest";
import { MessageView, resetToolFlowAggregation } from "../../webview/render/messages";
import type { UiBlock, UiMessage } from "../../src/panel/messages";

// ---------- UiMessage 构造辅助（toolcards-inmessage-text / earlyfold-batchP3 同口径） ----------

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

/** run 终轮（stopReason 非 toolUse——终轮排除聚合，#185 既有口径）。 */
function finalMessage(id: string, blocks: UiBlock[]): UiMessage {
  return { id, role: "assistant", blocks, timestamp: 1_770_000_000_000 };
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

const allGroups = (): HTMLDetailsElement[] => [...document.querySelectorAll(".toolcard-group")] as HTMLDetailsElement[];
const chipsTexts = (root: ParentNode): string[] =>
  [...root.querySelectorAll(".toolcard-group-chips .toolcard-group-chip")].map((c) => c.textContent ?? "");
const bodyMemberKinds = (root: ParentNode): string[] =>
  [...root.querySelectorAll(".toolcard-group-body > .blk")].map((el) => el.className);
/** 消息 body 直系子块类名序（flat 渲染位保序断言面——独立思考窗与其正文上方交错序）。 */
const bodyChildClasses = (root: ParentNode): string[] =>
  [...(root.querySelector(".message-body") as HTMLElement).children].map((el) => el.className);
/** 思考窗全量（.thinking-details 实例——#223 诊断锚计数面）。 */
const allThinkingWindows = (): HTMLDetailsElement[] =>
  [...document.querySelectorAll(".thinking-details")] as HTMLDetailsElement[];
/** 组外独立思考窗（不在任何 .toolcard-group 内——独立折叠态在位断言）。 */
const thinkingWindowsOutsideGroups = (): HTMLDetailsElement[] =>
  allThinkingWindows().filter((d) => d.closest(".toolcard-group") === null);
/** 组内折入思考窗（member 面——修前消息级整批折入诊断对照）。 */
const thinkingWindowsInsideGroups = (): HTMLDetailsElement[] =>
  allThinkingWindows().filter((d) => d.closest(".toolcard-group") !== null);

beforeEach(() => {
  resetToolFlowAggregation();
  document.body.innerHTML = "";
});

// ---------- ① 非邻接思考独立窗（[thinking,text,toolcall]×2——红先诊断锚，Issue #223 验收 1） ----------

describe("Issue #223 ① 非邻接思考独立窗（[thinking,text,toolcall]——前言思考不折入）", () => {
  it("早收面：双轮 [thinking,text,toolcall(running)] + 执行开始事件 → 思考组外=2/组内=0 + 组卡仅含工具卡", () => {
    // 诊断锚形态（任务单口径）：每消息 blocks=[thinking,text,toolcall(running)]、
    // toolcall_start index=2、message_final 后 toolcall_status(running)（#191 早收通道）
    const s1 = mountStreaming("t1");
    s1.thinkingDelta(0, "前言思考一");
    s1.textDelta(1, "边叙述一");
    s1.toolcallStart(2, "c1", "bash", JSON.stringify({ command: "ls" }), "");
    s1.finalize(toolTurnMessage("t1", [thinkingBlock("前言思考一"), textBlock("边叙述一"), running("c1", "bash")]));
    s1.toolcallStatus("c1", "running"); // tool_execution_start → 提前收拢（#221 前言豁免保持）
    const s2 = mountStreaming("t2");
    s2.thinkingDelta(0, "前言思考二");
    s2.textDelta(1, "边叙述二");
    s2.toolcallStart(2, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    s2.finalize(toolTurnMessage("t2", [thinkingBlock("前言思考二"), textBlock("边叙述二"), running("c2", "read")]));
    s2.toolcallStatus("c2", "running");
    // 【验收 1】组卡在位（#221 前言豁免——跨消息聚合保持）且仅含工具卡
    expect(allGroups().length).toBe(1);
    const card = allGroups()[0]!;
    expect(card.querySelectorAll(".blk-toolcall").length).toBe(2);
    expect(card.querySelectorAll(".blk-thinking").length).toBe(0); // 组内 = 0（修前消息级整批折入 = 2）
    expect(chipsTexts(card)).toEqual(["bash × 1", "read × 1"]); // 「思考 × N」零渲染（N = 0）
    expect(card.textContent).toContain("进行中"); // running 态组内呈现（#191 语义零变化）
    // 独立窗：两枚思考组外折叠态在位（组外 = 2——修前 = 0）+ 文本面零回退（#181/#194 口径）
    expect(thinkingWindowsOutsideGroups().length).toBe(2);
    expect(thinkingWindowsInsideGroups().length).toBe(0);
    for (const win of thinkingWindowsOutsideGroups()) expect(win.open).toBe(false); // 独立折叠态窗口
    const texts = [...document.querySelectorAll(".thinking-text")].map((t) => t.textContent ?? "");
    expect(texts).toContain("前言思考一");
    expect(texts).toContain("前言思考二");
    // 块序保持：flat 思考按原始块序位于其正文上方（卡 = 段首成员 tc1 块位殿后；贡献壳恒显）
    expect(bodyChildClasses(s1.root)).toEqual(["blk blk-thinking", "blk blk-text", "blk blk-toolcall-group"]);
    expect(bodyChildClasses(s2.root)).toEqual(["blk blk-thinking", "blk blk-text"]);
    expect(s1.root.classList.contains("flow-aggregated")).toBe(false);
    expect(s2.root.classList.contains("flow-aggregated")).toBe(false);
  });

  it("终稿面（历史重放序）：[thinking,text,toolcall]×2 → 同构（组外=2/组内=0 + 卡仅工具）", () => {
    const m1 = mountFinal(toolTurnMessage("h1", [thinkingBlock("前言思考一"), textBlock("边叙述一"), ok("c1", "bash", "跑测试")]));
    expect(allGroups().length).toBe(0); // 单消息 1 工具段平铺（阈值语义保持——thinking 不计数）
    const m2 = mountFinal(toolTurnMessage("h2", [thinkingBlock("前言思考二"), textBlock("边叙述二"), ok("c2", "read", "读 a.ts")]));
    expect(allGroups().length).toBe(1); // 前言豁免 → 跨消息连段成卡（#221 面零回退）
    const card = allGroups()[0]!;
    expect(m1.root.contains(card)).toBe(true); // 卡宿 = 段首成员消息 m1（tc1 块位）
    expect(bodyMemberKinds(card)).toEqual(["blk blk-toolcall", "blk blk-toolcall"]); // 卡仅工具
    expect(chipsTexts(card)).toEqual(["bash × 1", "read × 1"]);
    expect(card.querySelectorAll(".blk-thinking").length).toBe(0);
    expect(thinkingWindowsOutsideGroups().length).toBe(2); // 组外独立窗（修前 = 0）
    expect(thinkingWindowsInsideGroups().length).toBe(0);
    expect(bodyChildClasses(m1.root)).toEqual(["blk blk-thinking", "blk blk-text", "blk blk-toolcall-group"]);
    expect(bodyChildClasses(m2.root)).toEqual(["blk blk-thinking", "blk blk-text"]);
    expect(m1.root.classList.contains("flow-aggregated")).toBe(false);
    expect(m2.root.classList.contains("flow-aggregated")).toBe(false);
  });

  it("连串思考串后随 text：整串独立（[thinking,thinking,text,toolcall]×2——串不折入，红先）", () => {
    const m1 = mountFinal(toolTurnMessage("t1", [thinkingBlock("串思考一甲"), thinkingBlock("串思考一乙"), textBlock("叙述一"), ok("c1", "bash", "跑测试")]));
    const m2 = mountFinal(toolTurnMessage("t2", [thinkingBlock("串思考二甲"), thinkingBlock("串思考二乙"), textBlock("叙述二"), ok("c2", "read", "读 a.ts")]));
    expect(allGroups().length).toBe(1); // 前言豁免（text 前言位）→ 跨消息连段成卡
    const card = allGroups()[0]!;
    expect(bodyMemberKinds(card)).toEqual(["blk blk-toolcall", "blk blk-toolcall"]); // 整串不折入
    expect(card.querySelectorAll(".blk-thinking").length).toBe(0);
    expect(chipsTexts(card)).toEqual(["bash × 1", "read × 1"]);
    expect(thinkingWindowsOutsideGroups().length).toBe(4); // 整串独立（修前消息级整批折入 = 0）
    expect(thinkingWindowsInsideGroups().length).toBe(0);
    // 块序保持：串内思考按原始块序位于其正文上方
    expect(bodyChildClasses(m1.root)).toEqual(["blk blk-thinking", "blk blk-thinking", "blk blk-text", "blk blk-toolcall-group"]);
    expect(bodyChildClasses(m2.root)).toEqual(["blk blk-thinking", "blk blk-thinking", "blk blk-text"]);
  });
});

// ---------- ② 直连形态折入保持（[thinking,toolcall]——修前绿锚防漂移，Issue #223 验收 2） ----------

describe("Issue #223 ② 直连形态折入保持（[thinking,toolcall]×2——既有 #129/#191 语义回归锚）", () => {
  it("终稿面：[thinking,toolcall]×2 → 思考折入组卡 + 「思考 × 2」计数在位", () => {
    const m1 = mountFinal(toolTurnMessage("t1", [thinkingBlock("直连思考一"), ok("c1", "bash", "跑测试")]));
    expect(allGroups().length).toBe(0); // 1 工具段平铺（阈值）
    const m2 = mountFinal(toolTurnMessage("t2", [thinkingBlock("直连思考二"), ok("c2", "read", "读 a.ts")]));
    expect(allGroups().length).toBe(1); // 跨消息连段成卡
    const card = allGroups()[0]!;
    expect(bodyMemberKinds(card)).toEqual(["blk blk-thinking", "blk blk-toolcall", "blk blk-thinking", "blk blk-toolcall"]); // 原始块序（首位 = 上置）
    expect(chipsTexts(card)).toEqual(["bash × 1", "read × 1", "思考 × 2"]); // 计数在位（折入面零变化）
    expect(thinkingWindowsOutsideGroups().length).toBe(0); // 组外零独立窗（直连折入口径）
    expect(thinkingWindowsInsideGroups().length).toBe(2);
    expect(m2.root.classList.contains("flow-aggregated")).toBe(true); // 全块入组贡献壳收隐
  });

  it("早收面：流式 [thinking,toolcall(running)]×2 + 执行开始事件 → 同构折入 + 计数在位", () => {
    const s1 = mountStreaming("t1");
    s1.thinkingDelta(0, "直连思考一");
    s1.toolcallStart(1, "c1", "bash", JSON.stringify({ command: "ls" }), "");
    s1.finalize(toolTurnMessage("t1", [thinkingBlock("直连思考一"), running("c1", "bash")]));
    s1.toolcallStatus("c1", "running"); // 执行开始 → 紧邻折入随收拢
    const s2 = mountStreaming("t2");
    s2.thinkingDelta(0, "直连思考二");
    s2.toolcallStart(1, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    s2.finalize(toolTurnMessage("t2", [thinkingBlock("直连思考二"), running("c2", "read")]));
    s2.toolcallStatus("c2", "running");
    expect(allGroups().length).toBe(1);
    const card = allGroups()[0]!;
    expect(bodyMemberKinds(card)).toEqual(["blk blk-thinking", "blk blk-toolcall", "blk blk-thinking", "blk blk-toolcall"]);
    expect(chipsTexts(card)).toEqual(["bash × 1", "read × 1", "思考 × 2"]);
    expect(thinkingWindowsOutsideGroups().length).toBe(0);
    expect(thinkingWindowsInsideGroups().length).toBe(2);
  });
});

// ---------- ③ 中位直连 + 连串一体折入（Issue #223 验收 3） ----------

describe("Issue #223 ③ 中位直连折入（[text,thinking,toolcall] + 连串一体传递）", () => {
  it("终稿面：[text,thinking,toolcall]×2 → 中位思考折入（紧邻 toolcall）+ 前言 text 平铺", () => {
    const m1 = mountFinal(toolTurnMessage("t1", [textBlock("开场叙述"), thinkingBlock("中位思考一"), ok("c1", "bash", "跑测试")]));
    expect(allGroups().length).toBe(0); // 1 工具段平铺（阈值）
    const m2 = mountFinal(toolTurnMessage("t2", [textBlock("续接叙述"), thinkingBlock("中位思考二"), ok("c2", "read", "读 a.ts")]));
    expect(allGroups().length).toBe(1); // 前言豁免 + 中位思考折入 → 跨消息连段
    const card = allGroups()[0]!;
    expect(bodyMemberKinds(card)).toEqual(["blk blk-thinking", "blk blk-toolcall", "blk blk-thinking", "blk blk-toolcall"]); // 折入思考置工具上方（#191 上置语义保持）
    expect(chipsTexts(card)).toEqual(["bash × 1", "read × 1", "思考 × 2"]);
    expect(thinkingWindowsOutsideGroups().length).toBe(0); // 中位直连折入（组外零独立窗）
    expect(thinkingWindowsInsideGroups().length).toBe(2);
    expect(bodyChildClasses(m1.root)).toEqual(["blk blk-text", "blk blk-toolcall-group"]); // 前言 text 在卡前（卡 = 段首成员 thinking 块位）
    expect(bodyChildClasses(m2.root)).toEqual(["blk blk-text"]);
  });

  it("早收面：[text,thinking,toolcall(running)]×2 + 执行开始 → 中位思考折入同构", () => {
    const s1 = mountStreaming("t1");
    s1.textDelta(0, "开场叙述");
    s1.thinkingDelta(1, "中位思考一");
    s1.toolcallStart(2, "c1", "bash", JSON.stringify({ command: "ls" }), "");
    s1.finalize(toolTurnMessage("t1", [textBlock("开场叙述"), thinkingBlock("中位思考一"), running("c1", "bash")]));
    s1.toolcallStatus("c1", "running"); // 早收：中位思考紧邻 toolcall → 随收拢折入
    const s2 = mountStreaming("t2");
    s2.textDelta(0, "续接叙述");
    s2.thinkingDelta(1, "中位思考二");
    s2.toolcallStart(2, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    s2.finalize(toolTurnMessage("t2", [textBlock("续接叙述"), thinkingBlock("中位思考二"), running("c2", "read")]));
    s2.toolcallStatus("c2", "running");
    expect(allGroups().length).toBe(1);
    const card = allGroups()[0]!;
    expect(bodyMemberKinds(card)).toEqual(["blk blk-thinking", "blk blk-toolcall", "blk blk-thinking", "blk blk-toolcall"]);
    expect(chipsTexts(card)).toEqual(["bash × 1", "read × 1", "思考 × 2"]);
    expect(thinkingWindowsOutsideGroups().length).toBe(0);
    expect(bodyChildClasses(s1.root)).toEqual(["blk blk-text", "blk blk-toolcall-group"]);
    expect(bodyChildClasses(s2.root)).toEqual(["blk blk-text"]);
  });

  it("连串思考紧邻 toolcall 整串折入（[thinking,thinking,toolcall]×2 → 思考 × 4——变异 ② 锚）", () => {
    const m1 = mountFinal(toolTurnMessage("t1", [thinkingBlock("串甲一"), thinkingBlock("串乙一"), ok("c1", "bash", "跑测试")]));
    const m2 = mountFinal(toolTurnMessage("t2", [thinkingBlock("串甲二"), thinkingBlock("串乙二"), ok("c2", "read", "读 a.ts")]));
    expect(allGroups().length).toBe(1);
    const card = allGroups()[0]!;
    // 整串折入（串尾邻接传递——串内各思考一体；原始块序）
    expect(bodyMemberKinds(card)).toEqual([
      "blk blk-thinking",
      "blk blk-thinking",
      "blk blk-toolcall",
      "blk blk-thinking",
      "blk blk-thinking",
      "blk blk-toolcall",
    ]);
    expect(chipsTexts(card)).toEqual(["bash × 1", "read × 1", "思考 × 4"]);
    expect(thinkingWindowsOutsideGroups().length).toBe(0); // 组外零独立窗（整串折入口径）
    expect(thinkingWindowsInsideGroups().length).toBe(4);
  });
});

// ---------- ④ 终轮排除零变化（[thinking,text] 终轮——修前绿锚防漂移，Issue #223 验收 4） ----------

describe("Issue #223 ④ 终轮排除零变化（终轮 [thinking,text]——思考在正文上方 + run 边界收口）", () => {
  it("终轮 [thinking,text]：思考独立于正文上方 + 不入组卡 + 终轮 finalize 复位（后续 run 不并段）", () => {
    // run 内两工具轮成卡（段在途）
    const m1 = mountFinal(toolTurnMessage("t1", [ok("c1", "bash", "跑测试")]));
    const m2 = mountFinal(toolTurnMessage("t2", [ok("c2", "read", "读 a.ts")]));
    expect(allGroups().length).toBe(1);
    // 终轮（stopReason 非 toolUse——终轮排除聚合，#185 既有口径）：[thinking, text]
    const fin = mountFinal(finalMessage("fin", [thinkingBlock("终轮思考"), textBlock("最终回复")]));
    expect(bodyChildClasses(fin.root)).toEqual(["blk blk-thinking", "blk blk-text"]); // 思考在正文上方（零变化）
    expect(fin.root.querySelectorAll(".message-body > .blk-thinking").length).toBe(1); // 独立展示
    expect(fin.root.classList.contains("flow-aggregated")).toBe(false);
    expect(allGroups().length).toBe(1); // 终轮不入任何卡
    expect(allGroups()[0]!.querySelectorAll(".blk-thinking").length).toBe(0); // 组内零终轮思考
    expect(thinkingWindowsOutsideGroups().length).toBe(1); // 终轮思考组外独立窗
    expect((fin.root.querySelector(".thinking-text") as HTMLElement).textContent).toContain("终轮思考");
    // run 边界收口（终轮 finalize 复位——#185 既有语义；无 user 边界直证终轮复位面）：后续 run
    // 不并段（变异 ③ 锚——复位摘除则 r2 工具并入旧段 4 工具一卡）
    mountFinal(toolTurnMessage("r2a", [ok("c3", "bash", "次轮一")]));
    mountFinal(toolTurnMessage("r2b", [ok("c4", "read", "次轮二")]));
    expect(allGroups().length).toBe(2); // 两 run 各一张（不并段）
    const [run1Card, run2Card] = allGroups();
    expect(run1Card!.querySelectorAll(".blk-toolcall").length).toBe(2);
    expect(run2Card!.querySelectorAll(".blk-toolcall").length).toBe(2);
    expect(run1Card!.textContent).not.toContain("次轮一"); // 零跨 run 混入
  });
});
