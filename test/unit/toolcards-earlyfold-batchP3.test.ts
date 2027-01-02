// Issue #191（批 P3）流式聚合时机前移单测：中间轮组卡收拢点自轮 finalize（message_end）
// 前移至 tool_execution_start（人类定夺 B——事件即事实，执行已经开始不存在预测错，收拢后
// 永不回退平铺）。断言口径（Issue #191 验收 1~7，正文权威——无 token 公共 GET 复核全文
// 留任务单 TASK-090 §0）：
//   ① 双工具同轮夹具：final 时（running 终态未定）平铺保持 → **首个工具执行开始事件
//     （宿主翻译链 final 后 toolcall_status(running)——#D-04 既有路由）时刻起组卡形态**
//     （时序断言，对比改造前「执行期数秒~几十秒平铺窗口」）；
//   ② 提前收拢的卡 status running → 终态在组内就地刷新（#D-04 路由按 toolCallId 命中组内
//     成员卡；chips/摘要/状态面零重排闪烁——卡实例同一性断言）；
//   ③ 单工具轮提前收拢后平铺（阈值 ≥2 语义保持——thinking 不计数；预测兜底：收拢时刻段内
//     成员数判据天然兜底，无「回退平铺」面，研发定夺留痕任务单 §1）；
//   ④ 手动展开豁免（#89 粘滞前移面）/ #D-04 迟到 status / #149 收养路径回归全绿；
//   ⑤ 流式 delta 热路径零聚合（红线回归——收拢触发点仅在 final 后 status 事件消费点，
//     delta 期零组卡）；
//   ⑥ thinking 归属语境：中间轮 thinking 随 tool_execution_start 提前折入、置工具卡上方
//     （在途思考执行期组内可见——折叠 details 形态零改动）；终轮 thinking 不折入独立展示
//     （既有语义回归）；「思考 × N」随折入增量正确；防御性注记兑现：[toolCall, thinking]
//     未来形态（协议允许、pi 当前不产生）仍按上方置（归属 = 该轮工具段）；
//   ⑦ #185 历史重放聚合回归（终态面零变化——fromUiMessage 静态序 success 判据照旧成卡，
//     重放组内 thinking 真实块序首位 = 上置口径同构）。
// 挂载口径：MessageView 直挂（toolcards-crossmessage-batchO3 同链路；jsdom 环境直 import
//   render 层）；跨消息协调器模块态经 resetToolFlowAggregation() 每例复位（确定性——
//   模块级单例不跨例泄漏）。
// 事件注入形态：tool_execution_start 的 webview 可观测特征 = 宿主既有翻译链（piBridge
//   tool_execution_start case → toolcall_status(running)）在工具中间轮 message_final 之后
//   到达（pi 真实序 message_end → tool_execution_start——消费点内聚 render 层
//   MessageView.toolcallStatus，main.ts 路由零改动）。流式挂载走 toolcallStart → finalize
//   （running 终态未定——#D-04 时序契约）→ toolcallStatus 注入（final 后 status 事件）。
// P-10 变异自证红点锚定（/tmp 备份→变异→定向跑→还原，零仓库污染；结果留任务单 §2）：
//   变异 1「收拢触发点退役」（toolcallStatus 提前收拢分支删除）→ ① 红；
//   变异 2「提前收拢判据回退终态面」（flowCollectToolTurnEarly 用 status==="success"）→ ① 红；
//   变异 3「thinking 上置分区退役」→ ⑥ 防御形态红；变异 4「幂等标记退役」（去重删除）→ ② 红。

// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from "vitest";
import { MessageView, resetToolFlowAggregation } from "../../webview/render/messages";
import type { UiBlock, UiMessage } from "../../src/panel/messages";

// ---------- UiMessage 构造辅助（toolcards-crossmessage-batchO3 同口径） ----------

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

/** #191 流式实时路径核心夹具：中间轮终稿块 status = running（pi 真实序——final 时工具
 *  执行结果未到，#D-04 时序契约；终态后到经 status 事件路由刷新）。 */
const running = (id: string, tool = "bash"): UiBlock => toolBlock(tool, id, "running");

const ok = (id: string, tool = "bash", summary = ""): UiBlock => toolBlock(tool, id, "success", summary);

/** #185 工具中间轮（stopReason=toolUse 翻译字段 toolTurn=true——#184 轮位标记）。 */
function toolTurnMessage(id: string, blocks: UiBlock[]): UiMessage {
  return { id, role: "assistant", blocks, timestamp: 1_770_000_000_000, toolTurn: true };
}

/** run 终轮（stopReason 非 toolUse——终轮排除聚合，#185 既有口径）。 */
function finalMessage(id: string, blocks: UiBlock[]): UiMessage {
  return { id, role: "assistant", blocks, timestamp: 1_770_000_000_000 };
}

/** 流式挂载（实时运行路径：stream_start 形态先 append，流式块后 finalize）。 */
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
const chipsTexts = (root: ParentNode): string[] =>
  [...root.querySelectorAll(".toolcard-group-chips .toolcard-group-chip")].map((c) => c.textContent ?? "");
const bodyMemberKinds = (root: ParentNode): string[] =>
  [...root.querySelectorAll(".toolcard-group-body > .blk")].map((el) => el.className);

beforeEach(() => {
  resetToolFlowAggregation();
  document.body.innerHTML = "";
});

// ---------- ① 聚合时机前移（验收 1：首个工具执行开始事件时刻起组卡形态） ----------

describe("Issue #191 ① 聚合时机前移：tool_execution_start 消费点起组卡（执行期不平铺）", () => {
  it("双工具同轮夹具：final（running 未定）平铺 → 首个 status 事件（执行开始）即组卡——时序对比断言", () => {
    // 流式真实序：toolcall_start × 2 → message_final（终态未定，#D-04 契约——改造前与改造后
    // 此刻均为平铺）→ tool_execution_start（宿主翻译 = final 后 toolcall_status(running)）
    const s1 = mountStreaming("t1");
    s1.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "ls" }), "");
    s1.toolcallStart(1, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    s1.finalize(toolTurnMessage("t1", [running("c1", "bash"), running("c2", "read")]));
    // final 时刻：终态未定（running）→ 终稿面判据不收拢（人类定夺 B：收拢点 = 执行开始事件，
    // 不做执行预测——final→start 的毫秒级间隙平铺为既有形态）
    expect(allGroups().length).toBe(0);
    expect(s1.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(2);
    // 首个工具执行开始（c1 的 tool_execution_start → final 后 status 事件）
    s1.toolcallStatus("c1", "running");
    // 【验收 1】执行开始时刻起组卡形态（改造前：整个执行期平铺数秒~几十秒）
    expect(allGroups().length).toBe(1);
    expect(s1.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(0); // 散卡归组
    expect(allGroups()[0]!.querySelectorAll(".blk-toolcall").length).toBe(2);
    // 第二工具执行开始（同键 status 事件）→ 幂等（已收拢仅组内刷新，无第二张卡）
    s1.toolcallStatus("c2", "running");
    expect(allGroups().length).toBe(1);
  });

  it("跨消息生长：第一轮 1 工具平铺（阈值）→ 第二轮执行开始事件起跨消息一张组卡", () => {
    const s1 = mountStreaming("t1");
    s1.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "ls" }), "");
    s1.finalize(toolTurnMessage("t1", [running("c1")]));
    s1.toolcallStatus("c1", "running");
    expect(allGroups().length).toBe(0); // 1 工具段平铺（阈值语义保持）
    // 第二轮（pi 一消息一工具形态）：thinking + 工具
    const s2 = mountStreaming("t2");
    s2.thinkingDelta(0, "中间思考");
    s2.toolcallStart(1, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    s2.finalize(toolTurnMessage("t2", [thinkingBlock("中间思考"), running("c2", "read")]));
    s2.toolcallStatus("c2", "running"); // 第二工具执行开始 → 跨消息段成卡
    expect(allGroups().length).toBe(1);
    const card = allGroups()[0]!;
    expect(s1.root.contains(card)).toBe(true); // 卡宿 = 段首成员消息
    expect(card.querySelectorAll(".blk-toolcall").length).toBe(2);
    expect(card.querySelectorAll(".blk-thinking").length).toBe(1); // thinking 随折入
    expect(s2.root.classList.contains("flow-aggregated")).toBe(true); // 贡献壳收隐
    expect(chipsTexts(s1.root)).toEqual(["bash × 1", "read × 1", "思考 × 1"]); // 「思考 × N」随折入增量
  });

  it("终态直达也收拢（泵尾项覆盖合并完备性兑底——快工具 running 被合并成 success 场景）", () => {
    const s1 = mountStreaming("t1");
    s1.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "ls" }), "");
    s1.toolcallStart(1, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    s1.finalize(toolTurnMessage("t1", [running("c1", "bash"), running("c2", "read")]));
    // 泵同键尾项覆盖合并形态：running（start）+ success（end）合并后仅派发终态——
    // 终态到达同样证明执行已开始（事件即事实完备性）
    s1.toolcallStatus("c1", "success", "跑完");
    expect(allGroups().length).toBe(1);
    expect(allGroups()[0]!.textContent).toContain("跑完");
  });
});

// ---------- ② status 后到组内就地刷新（验收 2：零重排闪烁） ----------

describe("Issue #191 ② 提前收拢卡 status running → 终态组内就地刷新（零重排闪烁）", () => {
  it("终态到达组内成员卡就地更新：卡实例同一（零重建）+ 状态面刷新（#D-04 路由）", () => {
    const s1 = mountStreaming("t1");
    s1.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "npm test" }), "");
    s1.toolcallStart(1, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    s1.finalize(toolTurnMessage("t1", [running("c1", "bash"), running("c2", "read")]));
    s1.toolcallStatus("c1", "running");
    const card = allGroups()[0]!;
    const memberRoot = card.querySelector(".blk-toolcall") as HTMLElement;
    memberRoot.dataset.probe = "in-group-identity"; // 组内成员根身份探针（就地刷新零重建）
    // 执行期：running 态成员卡在组内（状态面自述进行中）
    expect(card.textContent).toContain("进行中");
    // 终态后到（tool_execution_end → status(success)）：组内就地刷新
    s1.toolcallStatus("c1", "success", "跑测试", "ok");
    expect(allGroups()[0]).toBe(card); // 卡实例同一（零重排——收拢后仅状态刷新）
    const probe = card.querySelector('.blk-toolcall[data-probe="in-group-identity"]');
    expect(probe).not.toBeNull(); // 成员卡根同一（零重渲染）
    expect(card.textContent).toContain("成功"); // 状态面刷新
    expect(card.textContent).toContain("跑测试"); // 摘要面刷新（chips/摘要既有通道）
    expect(card.textContent).toContain("ok"); // 输出面回填
  });

  it("错误终态同口径组内就地刷新（收拢后永不回退平铺——事件即事实）", () => {
    const s1 = mountStreaming("t1");
    s1.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "ls" }), "");
    s1.toolcallStart(1, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    s1.finalize(toolTurnMessage("t1", [running("c1", "bash"), running("c2", "read")]));
    s1.toolcallStatus("c1", "running");
    const card = allGroups()[0]!;
    s1.toolcallStatus("c2", "error", undefined, "boom");
    expect(allGroups()[0]).toBe(card); // 卡不散（收拢后永不回退平铺——人类定夺 B）
    expect(card.textContent).toContain("失败"); // 错误态组内呈现（信息在组内可见）
    expect(card.textContent).toContain("boom");
  });
});

// ---------- ③ 单工具轮阈值语义（验收 3：预测兜底夹具） ----------

describe("Issue #191 ③ 单工具轮提前收拢平铺（阈值 ≥2 语义保持——预测兜底）", () => {
  it("单工具轮：执行开始收拢后平铺保持（无回退面——收拢时刻段内成员数判据天然兜底）", () => {
    const s1 = mountStreaming("t1");
    s1.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "ls" }), "");
    s1.finalize(toolTurnMessage("t1", [running("c1")]));
    s1.toolcallStatus("c1", "running"); // 收拢（基础面）
    expect(allGroups().length).toBe(0); // 1 工具段平铺（阈值不满足）
    expect(s1.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(1);
    s1.toolcallStatus("c1", "success", "跑完"); // 终态到达仍平铺（无降级回退面）
    expect(allGroups().length).toBe(0);
    expect(s1.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(1);
    expect(s1.root.textContent).toContain("跑完");
  });

  it("thinking + 单工具零聚合（thinking 不计数——阈值语义保持）", () => {
    const s1 = mountStreaming("t1");
    s1.thinkingDelta(0, "思考");
    s1.toolcallStart(1, "c1", "bash", JSON.stringify({ command: "ls" }), "");
    s1.finalize(toolTurnMessage("t1", [thinkingBlock("思考"), running("c1")]));
    s1.toolcallStatus("c1", "running");
    expect(allGroups().length).toBe(0); // thinking 不计数（阈值只计 toolcall）
    expect(s1.root.querySelectorAll(".message-body > .blk-thinking").length).toBe(1); // 平铺可见
    expect(s1.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(1);
  });
});

// ---------- ④ 既有语义回归（验收 4：展开豁免 / #D-04 / #149 收养） ----------

describe("Issue #191 ④ 手动展开豁免 / #D-04 迟到 status / #149 收养路径回归", () => {
  it("final 后执行期手动展开的卡不折入（#89 粘滞豁免前移面）", () => {
    const s1 = mountStreaming("t1");
    s1.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "ls" }), "");
    s1.toolcallStart(1, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    s1.finalize(toolTurnMessage("t1", [running("c1", "bash"), running("c2", "read")]));
    // final 后、执行开始事件前：用户展开 c1（工具执行期平铺在位可交互）
    const details = s1.root.querySelector("details.toolcard-details") as HTMLDetailsElement;
    details.open = true;
    details.dispatchEvent(new Event("toggle"));
    // 执行开始（c2 的 status——c1 已展开豁免）
    s1.toolcallStatus("c2", "running");
    // c1 展开豁免断段个体直出；c2 单成员段平铺（豁免只及展开卡自身）
    expect(allGroups().length).toBe(0);
    expect(s1.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(2);
    expect(s1.root.classList.contains("flow-aggregated")).toBe(false);
  });

  it("run 边界收口：终轮 finalize 复位 + 后续 run 不并段（#185 既有语义）", () => {
    const s1 = mountStreaming("t1");
    s1.toolcallStart(0, "c1", "bash", "", "");
    s1.finalize(toolTurnMessage("t1", [running("c1")]));
    s1.toolcallStatus("c1", "running");
    // 终轮（stopReason 非 toolUse）：run 边界收口复位
    const fin = mountFinal(finalMessage("fin1", [textBlock("最终回复")]));
    expect(fin.root.classList.contains("flow-aggregated")).toBe(false);
    expect(fin.root.querySelectorAll(".message-body > .blk-text").length).toBe(1);
    // 新 run 两轮工具 → 新段成卡（零旧成员混入）
    const r2a = mountStreaming("r2a");
    r2a.toolcallStart(0, "b1", "bash", "", "");
    r2a.finalize(toolTurnMessage("r2a", [running("b1")]));
    r2a.toolcallStatus("b1", "running");
    const r2b = mountStreaming("r2b");
    r2b.toolcallStart(0, "b2", "read", "", "");
    r2b.finalize(toolTurnMessage("r2b", [running("b2")]));
    r2b.toolcallStatus("b2", "running");
    expect(allGroups().length).toBe(1);
    expect(allGroups()[0]!.textContent).not.toContain("c1");
  });

  it("#149 收养路径：收养组卡在位 + 迟到 status 幂等零重建（提前收拢触发后仅组内刷新）", () => {
    // #185 收养夹具同构（流式期间终态已到：toolcall_status 先于 message_final——收养
    // 判据全字段命中）；#191 增量断言 = 收养组卡后迟到 status 事件（#D-04 路由）触发提前
    // 收拢入口 → 幂等兑底：dispositions 覆写（成员同视图）+ relayout 复用既有卡（零重建）。
    const s1 = mountStreaming("t1");
    s1.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "npm test" }), "");
    s1.toolcallStart(1, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    const c1Root = s1.root.querySelector(".blk-toolcall") as HTMLElement;
    c1Root.dataset.probe = "adopted-root";
    s1.toolcallStatus("c1", "success", "跑测试");
    s1.toolcallStatus("c2", "success", "读 a.ts");
    // 终稿块与流式卡全字段一致（#149 收养判据：args 逐字对齐）
    s1.finalize(
      toolTurnMessage("t1", [
        toolBlock("bash", "c1", "success", "跑测试", JSON.stringify({ command: "npm test" })),
        toolBlock("read", "c2", "success", "读 a.ts", JSON.stringify({ path: "a.ts" })),
      ])
    );
    const card = allGroups()[0]!;
    expect(card.querySelectorAll(".blk-toolcall").length).toBe(2);
    expect(card.querySelector('.blk-toolcall[data-probe="adopted-root"]')).not.toBeNull(); // 收养原根随卡
    // 迟到 status（终稿后执行域事件——#D-04 路由）：提前收拢触发 → 幂等（卡零重建 + 成员零虚增）
    s1.toolcallStatus("c1", "success", "跑测试", "c1 输出回填");
    expect(allGroups()[0]).toBe(card); // 卡实例同一（收拢入口幂等兑底）
    expect(card.querySelectorAll(".blk-toolcall").length).toBe(2); // 成员零虚增
    expect(card.textContent).toContain("c1 输出回填"); // 组内成员卡就地更新
    expect(s1.root.classList.contains("flow-aggregated")).toBe(false); // 宿主壳恒显
  });
});

// ---------- ⑤ 流式热路径零聚合（验收 5：红线回归） ----------

describe("Issue #191 ⑤ 流式 delta 热路径零聚合（红线——收拢触发点仅事件消费点）", () => {
  it("delta 期零组卡：thinking_delta / toolcall_start / toolcall_delta 均不触发收拢", () => {
    const s1 = mountStreaming("t1");
    s1.thinkingDelta(0, "流式思考");
    s1.toolcallStart(1, "c1", "bash", JSON.stringify({ command: "a" }), "");
    s1.toolcallDelta(1, " more");
    s1.toolcallStart(2, "c2", "read", JSON.stringify({ path: "b" }), "");
    expect(allGroups().length).toBe(0); // 流式热路径零分组（delta 族不进协调器）
    // final 前 status 事件（message_update toolcall_end 同键 running——宿主流内翻译）：
    // 视图未 finalized → 不触发（收拢点 = final 后执行开始事件）
    s1.toolcallStatus("c1", "running");
    expect(allGroups().length).toBe(0);
    s1.finalize(toolTurnMessage("t1", [thinkingBlock("流式思考"), running("c1", "bash"), running("c2", "read")]));
    expect(allGroups().length).toBe(0); // final（running 未定）零收拢
    s1.toolcallStatus("c1", "running"); // final 后执行开始事件 → 收拢
    expect(allGroups().length).toBe(1);
  });
});

// ---------- ⑥ thinking 归属语境分界（验收 6） ----------

describe("Issue #191 ⑥ thinking 归属语境：中间轮折入上置 / 终轮不折入 / 「思考 × N」增量", () => {
  it("中间轮 thinking 随执行开始事件提前折入、置工具卡上方（折叠 details 形态零改动）", () => {
    const s1 = mountStreaming("t1");
    s1.thinkingDelta(0, "先想后做");
    s1.toolcallStart(1, "c1", "bash", JSON.stringify({ command: "ls" }), "");
    s1.toolcallStart(2, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    s1.finalize(toolTurnMessage("t1", [thinkingBlock("先想后做"), running("c1", "bash"), running("c2", "read")]));
    s1.toolcallStatus("c1", "running");
    const card = allGroups()[0]!;
    // 真实数据形态（thinking 块序首位 151/151）：原始块序即上置
    expect(bodyMemberKinds(card)).toEqual(["blk blk-thinking", "blk blk-toolcall", "blk blk-toolcall"]);
    const thinkingDetails = card.querySelector(".blk-thinking details.thinking-details") as HTMLDetailsElement;
    expect(thinkingDetails.open).toBe(false); // 既有折叠 details 形态零改动
    expect((card.querySelector(".thinking-text") as HTMLElement).textContent).toContain("先想后做");
    expect(chipsTexts(card)).toEqual(["bash × 1", "read × 1", "思考 × 1"]);
  });

  it("防御性上置兑现：[toolCall, thinking] 未来中间轮形态（协议允许、pi 当前不产生）仍按上方置", () => {
    // 防御夹具：thinking 块序后置（真实数据不出现——留痕研发定夺的防御面）
    const s1 = mountStreaming("t1");
    s1.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "ls" }), "");
    s1.thinkingDelta(1, "后置思考");
    s1.toolcallStart(2, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    s1.finalize(toolTurnMessage("t1", [running("c1", "bash"), thinkingBlock("后置思考"), running("c2", "read")]));
    s1.toolcallStatus("c1", "running");
    const card = allGroups()[0]!;
    // thinking 稳定前置（上方置语义——归属 = 该轮工具段，防御性注记兑现）
    expect(bodyMemberKinds(card)).toEqual(["blk blk-thinking", "blk blk-toolcall", "blk blk-toolcall"]);
    expect(chipsTexts(card)).toEqual(["bash × 1", "read × 1", "思考 × 1"]);
  });

  it("终轮 thinking 不折入独立展示（#185 终轮排除条款既有语义——零新规则）", () => {
    // run 内一中间轮成卡后终轮（stopReason 非 toolUse）[thinking, text]：终轮独立展示
    const s1 = mountStreaming("t1");
    s1.toolcallStart(0, "c1", "bash", "", "");
    s1.finalize(toolTurnMessage("t1", [running("c1")]));
    s1.toolcallStatus("c1", "running");
    const s2 = mountStreaming("t2");
    s2.toolcallStart(0, "c2", "read", "", "");
    s2.finalize(toolTurnMessage("t2", [running("c2")]));
    s2.toolcallStatus("c2", "running");
    expect(allGroups().length).toBe(1);
    // 终轮：thinking + text（真实数据 26 条 [thinking, text] 形态）——不入组
    const fin = mountFinal(finalMessage("fin", [thinkingBlock("终轮思考"), textBlock("正文回复")]));
    expect(fin.root.querySelectorAll(".message-body > .blk-thinking").length).toBe(1); // 独立展示
    expect(fin.root.querySelectorAll(".message-body > .blk-text").length).toBe(1);
    expect(fin.root.classList.contains("flow-aggregated")).toBe(false);
    expect(allGroups().length).toBe(1); // 终轮不并入任何卡
    expect(allGroups()[0]!.querySelectorAll(".blk-thinking").length).toBe(0); // 组内零终轮 thinking
  });

  it("text 轮打断 B 口径保持（#221 改锚 text-only 轮）：text 平铺可见 + 前后工具各成段（提前收拢语境）", () => {
    // 【#221 改锚留痕】原夹具 [text, running c1]（text 先于本消息 toolcall）= 本批前言形态
    // ——修后不断段（前言覆盖随迁 toolcards-inmessage-text 早收面例）；本例改锚 text-only
    // 轮（消息级叙述——#185 ②「前后各成段」口径在提前收拢语境的锚）。
    const m1 = mountStreaming("t1");
    m1.toolcallStart(0, "a1", "bash", "", "");
    m1.toolcallStart(1, "a2", "read", "", "");
    m1.finalize(toolTurnMessage("t1", [running("a1", "bash"), running("a2", "read")]));
    m1.toolcallStatus("a1", "running");
    expect(allGroups().length).toBe(1); // 前段成卡
    const m2 = mountStreaming("t2");
    m2.finalize(toolTurnMessage("t2", [textBlock("先说明一下进度。")]));
    expect(m2.root.querySelectorAll(".message-body > .blk-text").length).toBe(1); // text 平铺可见
    expect(allGroups().length).toBe(1); // text 后新段未起（未误开新卡）
    const m3 = mountStreaming("t3");
    m3.toolcallStart(0, "c1", "bash", "", "");
    m3.finalize(toolTurnMessage("t3", [running("c1")]));
    m3.toolcallStatus("c1", "running");
    expect(allGroups().length).toBe(1); // 新段 1 工具平铺（阈值语义保持）
    const m4 = mountStreaming("t4");
    m4.toolcallStart(0, "c2", "read", "", "");
    m4.finalize(toolTurnMessage("t4", [running("c2", "read")]));
    m4.toolcallStatus("c2", "running");
    expect(allGroups().length).toBe(2); // 后段 {c1, c2} 成卡（text 打断语义保持）
    expect(m3.root.contains(allGroups()[1]!)).toBe(true); // 后段卡宿 = 段首成员消息 m3（c1 块位）
    expect(m2.root.classList.contains("flow-aggregated")).toBe(false); // text 在位壳恒显
    expect(m4.root.classList.contains("flow-aggregated")).toBe(true); // 后段贡献壳收隐
  });
});

// ---------- ⑦ #185 历史重放聚合回归（验收 7：终态面零变化） ----------

describe("Issue #191 ⑦ 历史重放聚合回归（fromUiMessage 静态序 success 判据零变化）", () => {
  it("历史重放照旧成卡：success 终态 + thinking 块序首位（上置口径同构）", () => {
    const m1 = mountFinal(toolTurnMessage("h1", [ok("c1", "bash", "跑测试")]));
    const m2 = mountFinal(toolTurnMessage("h2", [thinkingBlock("中间思考"), ok("c2", "read", "读 a.ts")]));
    expect(allGroups().length).toBe(1); // 历史面终稿判据（success）照旧
    const card = allGroups()[0]!;
    expect(bodyMemberKinds(card)).toEqual(["blk blk-toolcall", "blk blk-thinking", "blk blk-toolcall"]); // 原始块序（thinking 首位 = 上置）
    expect(chipsTexts(card)).toEqual(["bash × 1", "read × 1", "思考 × 1"]);
    expect(m2.root.classList.contains("flow-aggregated")).toBe(true);
    // 历史重放零收拢触发（无 status 事件——toolcallStatus 不被调用）
    expect(m1.root.classList.contains("flow-aggregated")).toBe(false);
  });

  it("历史重放错误/中止卡不折入（#89 既有语义——终稿面判据零变化）", () => {
    const view = mountFinal(toolTurnMessage("h1", [ok("c1", "bash", "甲"), toolBlock("read", "c2", "error"), ok("c3", "bash", "乙")]));
    // 错误卡断段（#89 信息优先级不折入——历史面 success 判据保持）；前后各 1 工具段平铺
    expect(allGroups().length).toBe(0);
    expect(view.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(3);
  });
});
