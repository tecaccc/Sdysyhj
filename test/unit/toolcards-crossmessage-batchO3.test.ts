// Issue #185（批 O3，TASK-087）工具组卡跨消息聚合单测：run 内虚拟块序列分段（text 打断语义
// B 口径——人类定夺）——一消息一工具形态（pi agent 循环）组卡复活。
// 断言口径（Issue #185 验收 1~6；正文权威——无 token 公共 GET 复核全文留任务单 §1）：
//   ① 顺序工具轮（无 text 间隔）≥ 2 → 一张跨消息组卡（JSONL 真实形态夹具：
//     [tool][thinking,tool][tool] 三轮一卡）；运行中组卡随轮增量生长（1 工具段平铺 →
//     2 成卡 → 3 生长）；贡献消息壳收隐（.flow-aggregated——纯展示层聚合，消息语义边界
//     零改动：视图 id/blocks 表/#D-04 路由/计时交接均在既有 finalize 路径）；
//   ② text 轮打断：text 平铺可见（B 口径），前后工具各成段（各自 ≥ 2 方成卡；1 工具段
//     平铺）；
//   ③ 「思考 × N」跨消息计数正确（阈值只计 toolcall——thinking 折入含首尾段 #129 语义
//     跨消息延续；【#223 改锚】折入资格收窄为块级邻接——纯思考轮（thinking 串尽消息尾）
//     不作 member 独立窗，思考计数随 member 面修订）；展开按原始块序平铺（含折入
//     thinking 既有折叠 details 形态）；
//   ④ 消息 id 语义回归：回声终稿 run 边界（user 后新 run 不并段）/ 终轮排除（终轮独立
//     展示）/ 迟到 toolcall_status 按 toolCallId 路由（组内成员卡就地更新）/ #149 收养
//     路径（流式视图收养原根随卡——零重渲染 + 计时交接跨消息求和）；
//   ⑤ 历史重放同口径（fromUiMessage 静态序重建 = 实时流式终稿序同构断言）；流式热路径
//     零分组（delta 期零组卡——聚合仅 finalize 事件驱动点）；
//   ⑥ #129 既有单消息内多工具（并行工具调用轮）聚合回归（toolTurn 退化形态 + 非 toolTurn
//     既有 buildFinalNodes 通道对照）；
//   ⑦ 会话切换自愈（clearMessages 离线视图整链丢弃——新会话段零旧成员混入）；
//   ⑧ 手动展开粘滞豁免跨消息延续（#89：流式期展开过的成员卡断段——个体直出不折入）。
// 挂载口径：MessageView 直挂（toolcards-aggregation-v2/v3 同链路；jsdom 环境直 import
//   render 层）；跨消息协调器模块态经 resetToolFlowAggregation() 每例复位（确定性——
//   模块级单例不跨例泄漏）。
// P-10 变异自证红点锚定（/tmp 备份→变异→定向跑→还原，零仓库污染；结果留任务单 §5）：
//   变异 1「分段判据退化为消息内」（协调器每消息独立分段）→ ① 跨消息一卡红；
//   变异 2「text 断段摘除」→ ② 打断红；变异 3「壳收隐摘除」（flow-aggregated 恒不挂）→
//   ① 收隐断言红；变异 4「停更超窗摘除」面 = #178 域（该域变异锚见 usage-meter-stopwatch）。

// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from "vitest";
import { MessageView, resetToolFlowAggregation } from "../../webview/render/messages";
import type { UiBlock, UiMessage } from "../../src/panel/messages";

// ---------- UiMessage 构造辅助（toolcards-aggregation-v3 同口径 + toolTurn 域） ----------

function toolBlock(
  tool: string,
  id: string,
  args: string,
  output: string,
  status: string = "success",
  summary = ""
): UiBlock {
  return { type: "toolcall", id, tool, args, summary, status: status as never, output, outputTruncated: false };
}

function textBlock(text: string): UiBlock {
  return { type: "text", text } as UiBlock;
}

function thinkingBlock(text: string): UiBlock {
  return { type: "thinking", text } as UiBlock;
}

const ok = (id: string, tool = "bash", summary = ""): UiBlock =>
  toolBlock(tool, id, JSON.stringify({ command: id }), "ok", "success", summary);

/** #185 工具中间轮（stopReason=toolUse 翻译字段 toolTurn=true——#184 轮位标记）。 */
function toolTurnMessage(id: string, blocks: UiBlock[]): UiMessage {
  return { id, role: "assistant", blocks, timestamp: 1_770_000_000_000, toolTurn: true };
}

/** run 终轮（stopReason 非 toolUse——toolTurn 缺省 = 终轮/旧宿主口径）。 */
function finalMessage(id: string, blocks: UiBlock[]): UiMessage {
  return { id, role: "assistant", blocks, timestamp: 1_770_000_000_000 };
}

/** user 回声终稿（run 边界判据——#185 方案 6 字面）。 */
function userMessage(id: string, text: string): UiMessage {
  return { id, role: "user", blocks: [textBlock(text)], timestamp: 1_770_000_000_000 };
}

/** 静态挂载（历史重放路径：fromUiMessage 内部 finalize → append）。 */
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

beforeEach(() => {
  resetToolFlowAggregation();
  document.body.innerHTML = "";
});

// ---------- ① 跨消息聚卡 + 增量生长（JSONL 真实形态：[tool][thinking,tool][tool]） ----------

describe("Issue #185 ① 顺序工具轮跨消息聚卡（run 内虚拟块序——组卡随轮增量生长）", () => {
  it("JSONL 真实形态三轮一卡：[tool][thinking,tool][tool] → 一张跨消息组卡；壳收隐 + 宿主恒显", () => {
    // 增量生长步 1：m1 单工具段平铺（阈值 2 不满足——1 工具段平铺）
    const m1 = mountFinal(toolTurnMessage("t1", [ok("c1", "bash", "跑测试")]));
    expect(allGroups().length).toBe(0); // 未成卡
    expect(m1.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(1); // 平铺直出
    expect(m1.root.classList.contains("flow-aggregated")).toBe(false); // 宿主壳恒显
    // 增量生长步 2：m2 [thinking, tool] → 成员 2 → 跨消息一张组卡（宿主 = 段首成员消息 m1）
    const m2 = mountFinal(toolTurnMessage("t2", [thinkingBlock("中间思考"), ok("c2", "read", "读取 a.ts")]));
    expect(allGroups().length).toBe(1);
    expect(m1.root.querySelectorAll(".toolcard-group").length).toBe(1); // 组卡宿 m1（段首成员块位）
    expect(m1.root.classList.contains("flow-aggregated")).toBe(false); // 宿主恒显（时间戳 + 组卡）
    expect(m2.root.classList.contains("flow-aggregated")).toBe(true); // 贡献壳收隐（全块入组）
    expect(m2.root.isConnected).toBe(true); // 收隐非删除（视图 id/路由面仍在——纯展示层）
    expect(bodyMemberKinds(m1.root)).toEqual(["blk blk-toolcall", "blk blk-thinking", "blk blk-toolcall"]);
    expect(chipsTexts(m1.root)).toEqual(["bash × 1", "read × 1", "思考 × 1"]); // 思考 × N 跨消息计数
    // 增量生长步 3：m3 [tool] → 成员 3（组卡随轮生长——chips/成员序增量）
    const m3 = mountFinal(toolTurnMessage("t3", [ok("c3", "bash", "再跑一步")]));
    expect(allGroups().length).toBe(1); // 仍一张卡（生长非新开）
    expect(m3.root.classList.contains("flow-aggregated")).toBe(true);
    expect(m1.root.querySelectorAll(".toolcard-group-body .blk-toolcall").length).toBe(3);
    expect(m1.root.querySelectorAll(".toolcard-group-body .blk-thinking").length).toBe(1);
    expect(chipsTexts(m1.root)).toEqual(["bash × 2", "read × 1", "思考 × 1"]); // 分布 chips 跨消息计数
    expect((m1.root.querySelector(".toolcard-group-summary") as HTMLElement).textContent).toBe("再跑一步"); // 末成员摘要 = 末 toolcall
  });

  it("r37-O2 守卫（微批快验）：重 finalize 窄路径幂等——同视图重复入册去重，chips 计数零虚增", () => {
    // 核验探针形态复现：三轮成卡后同消息重复 finalize（重放/重复事件窄路径）——
    // 守卫前「bash × 2」会虚增「× 3」;守卫后同视图去重,计数/成员/摘要零漂移。
    const m1 = mountFinal(toolTurnMessage("t1", [ok("c1", "bash", "跑测试")]));
    const m2 = mountFinal(toolTurnMessage("t2", [thinkingBlock("中间思考"), ok("c2", "read", "读取 a.ts")]));
    const m3 = mountFinal(toolTurnMessage("t3", [ok("c3", "bash", "再跑一步")]));
    expect(chipsTexts(m1.root)).toEqual(["bash × 2", "read × 1", "思考 × 1"]); // 基线
    m2.finalize(toolTurnMessage("t2", [thinkingBlock("中间思考"), ok("c2", "read", "读取 a.ts")])); // 重 finalize（同消息同块）
    m3.finalize(toolTurnMessage("t3", [ok("c3", "bash", "再跑一步")])); // 再一次（双重复）
    expect(allGroups().length).toBe(1); // 仍一张卡
    expect(m1.root.querySelectorAll(".toolcard-group-body .blk-toolcall").length).toBe(3); // 成员零虚增
    expect(chipsTexts(m1.root)).toEqual(["bash × 2", "read × 1", "思考 × 1"]); // r37-O2：计数零虚增（守卫前形态:× 3）
  });

  it("CSS 收隐规则锚：.message.flow-aggregated display:none（模块 + 生成物双面）", async () => {
    const { readFile } = await import("node:fs/promises");
    const moduleCss = await readFile("webview/styles/messages.css", "utf8");
    expect(moduleCss).toMatch(/\.message\.flow-aggregated\s*\{\s*display:\s*none/); // 模块规则在位
    const generatedCss = await readFile("webview/styles/styles.css", "utf8"); // 生成物同步（改模块必重跑 build）
    expect(generatedCss).toMatch(/\.message\.flow-aggregated\s*\{\s*display:\s*none/);
  });
});

// ---------- ② text 轮打断（B 口径——模型叙述平铺可见，其后工具另起新段） ----------

describe("Issue #185 ② text 打断：text 平铺可见 + 前后工具各成段（1 工具段平铺）", () => {
  it("text 轮打断分段：前段成卡 / text 本体可见 / 后段随轮生长成卡（宿主 = 后段段首消息）", () => {
    // m1 单消息双工具（并行轮形态）→ 段 1 = 消息内退化段（成卡）；m2 [text] 打断
    const m1 = mountFinal(toolTurnMessage("t1", [ok("a1", "bash", "第一工具"), ok("a2", "read", "第二工具")]));
    expect(allGroups().length).toBe(1); // 消息内退化段成卡（#129 语义在 toolTurn 通道延续）
    // m2 text 轮：B 口径——模型叙述平铺展示（可见性保留），其后工具另起新段
    const m2 = mountFinal(toolTurnMessage("t2", [textBlock("先说明一下进度，然后继续。")]));
    expect(m2.root.querySelectorAll(".message-body > .blk-text").length).toBe(1); // text 本体不入组
    expect(m2.root.classList.contains("flow-aggregated")).toBe(false); // text 轮壳恒显
    expect(allGroups().length).toBe(1); // text 后零成员（新段未起——未误开新卡）
    // m3 单工具：新段成员 1 → 平铺（阈值不满足）
    const m3 = mountFinal(toolTurnMessage("t3", [ok("c1", "bash", "新段第一工具")]));
    expect(allGroups().length).toBe(1); // 1 工具段平铺不成卡
    expect(m3.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(1);
    expect(m3.root.classList.contains("flow-aggregated")).toBe(false);
    // m4 第二工具：新段成员 2 → 新段成卡（宿主 = 新段段首消息 m3）
    const m4 = mountFinal(toolTurnMessage("t4", [ok("c2", "read", "新段第二工具")]));
    expect(allGroups().length).toBe(2); // 前后各成段各成卡
    const groups = allGroups();
    expect(groups[0]!.querySelectorAll(".blk-toolcall").length).toBe(2); // 前段 {a1, a2}
    expect(groups[1]!.querySelectorAll(".blk-toolcall").length).toBe(2); // 后段 {c1, c2}
    expect(m3.root.contains(groups[1]!)).toBe(true); // 后段卡宿 m3（段首成员块位）
    expect(m4.root.classList.contains("flow-aggregated")).toBe(true); // 后段贡献壳收隐
    expect(m2.root.querySelectorAll(".blk-text").length).toBe(1); // text 恒平铺可见
  });
});

// ---------- ③ 「思考 × N」跨消息计数 + 展开原始块序 ----------

describe("Issue #185 ③ 思考跨消息折入：邻接 thinking 入段计数 + 独立思考窗（#223 改锚）+ 展开原始块序", () => {
  it("跨消息思考计数：[tool][thinking][thinking,tool] → 直连折入计数 1 + 纯思考轮独立窗（#223 改锚）", () => {
    const m1 = mountFinal(toolTurnMessage("t1", [ok("c1", "bash", "先动手")]));
    const m2 = mountFinal(toolTurnMessage("t2", [thinkingBlock("穿插思考一")]));
    const m3 = mountFinal(toolTurnMessage("t3", [thinkingBlock("穿插思考二"), ok("c2", "read", "读取结果")]));
    expect(allGroups().length).toBe(1); // 直连 thinking 折入含段（#129 邻接面跨消息延续）
    // 【#223 改锚】m2 纯思考轮（thinking 串尽消息尾——无邻接 toolcall）不作 member：消息级
    // 整批折入退役 → 独立窗平铺（修前：折入计数 2 / m2 壳收隐）；m3 [thinking,tool] 直连照旧折入
    expect(chipsTexts(m1.root)).toEqual(["bash × 1", "read × 1", "思考 × 1"]); // 直连思考计数 1
    expect(bodyMemberKinds(m1.root)).toEqual([
      "blk blk-toolcall",
      "blk blk-thinking",
      "blk blk-toolcall",
    ]);
    expect(m2.root.querySelectorAll(".message-body > .blk-thinking").length).toBe(1); // 纯思考轮独立窗（组外）
    expect(m2.root.classList.contains("flow-aggregated")).toBe(false); // 独立窗在位壳恒显（修前：收隐）
    expect(m3.root.classList.contains("flow-aggregated")).toBe(true);
    expect(m1.root.classList.contains("flow-aggregated")).toBe(false); // 宿主恒显
  });

  it("展开按原始块序平铺（thinking 既有折叠 details 形态零改动）+ 组卡展开态跨重建记忆", () => {
    const m1 = mountFinal(toolTurnMessage("t1", [ok("c1", "bash", "跑测试")]));
    const m2 = mountFinal(toolTurnMessage("t2", [thinkingBlock("中间思考"), ok("c2", "read", "读 a.ts")]));
    const card = allGroups()[0]! as HTMLDetailsElement;
    expect(card.open).toBe(false); // 组卡默认折叠
    // 手动展开（toggle 事件驱动记忆——jsdom 异步事件以手动派发定步）
    card.open = true;
    card.dispatchEvent(new Event("toggle"));
    expect(card.open).toBe(true);
    const thinkingDetails = card.querySelector(".blk-thinking details.thinking-details") as HTMLDetailsElement;
    expect(thinkingDetails.open).toBe(false); // 折入的 thinking 保持既有折叠 details 形态
    expect((card.querySelector(".toolcard-group-body .thinking-text") as HTMLElement).textContent).toContain("中间思考");
    // 增量生长（m3 并入 → 卡重建）：展开态经段首成员记忆延续（不因生长丢展开位）
    const m3 = mountFinal(toolTurnMessage("t3", [ok("c3", "bash", "收尾工具")]));
    const regrown = allGroups()[0]! as HTMLDetailsElement;
    expect(regrown.open).toBe(true); // 重建后展开位延续
    expect((regrown.querySelector(".toolcard-group-toggle") as HTMLElement).textContent).toContain("收起"); // 展开态标签一致
    expect(bodyMemberKinds(regrown)).toEqual([
      "blk blk-toolcall",
      "blk blk-thinking",
      "blk blk-toolcall",
      "blk blk-toolcall",
    ]); // 原始块序（跨消息块序拼接）
  });
});

// ---------- ④ 消息 id 语义回归（边界 / 路由 / 收养 / 计时） ----------

describe("Issue #185 ④ 消息语义边界：回声终稿 run 边界 / 终轮排除 / 迟到 status 路由 / 收养 + 计时交接", () => {
  it("user 回声终稿 = run 边界：前后两 run 工具各成卡（不跨 run 并段）+ 终轮排除独立展示", () => {
    // run 1：两轮工具 → 一卡
    mountFinal(toolTurnMessage("r1a", [ok("a1", "bash", "轮一甲")]));
    mountFinal(toolTurnMessage("r1b", [ok("a2", "read", "轮一乙")]));
    expect(allGroups().length).toBe(1);
    // 终轮（stopReason 非 toolUse——最终 text 回复）：独立展示不参与聚合
    const fin1 = mountFinal(finalMessage("r1fin", [textBlock("这是最终回复。")]));
    expect(fin1.root.classList.contains("flow-aggregated")).toBe(false); // 终轮独立展示
    expect(fin1.root.querySelectorAll(".message-body > .blk-text").length).toBe(1);
    expect(allGroups().length).toBe(1); // 终轮不入任何卡
    // user 回声终稿：run 边界（#185 方案 6 字面——user 后连续 toolUse 中间轮为一段）
    mountUser(userMessage("u1", "下一轮问题"));
    // run 2：两轮工具 → 新卡（与 run 1 不并段）
    mountFinal(toolTurnMessage("r2a", [ok("b1", "bash", "轮二甲")]));
    mountFinal(toolTurnMessage("r2b", [ok("b2", "read", "轮二乙")]));
    expect(allGroups().length).toBe(2); // 两 run 各一张（不并 4 工具卡）
    expect(allGroups()[0]!.querySelectorAll(".blk-toolcall").length).toBe(2);
    expect(allGroups()[1]!.querySelectorAll(".blk-toolcall").length).toBe(2);
    expect(allGroups()[1]!.textContent).toContain("轮二甲"); // run 2 卡成员正确（零 run 1 混入）
  });

  it("迟到 toolcall_status 按 toolCallId 路由：组内成员卡（跨消息贡献）就地更新不丢路由面", () => {
    const m1 = mountFinal(toolTurnMessage("t1", [ok("c1", "bash", "跑测试")]));
    const m2 = mountFinal(toolTurnMessage("t2", [thinkingBlock("思考"), ok("c2", "read", "读 a.ts")]));
    expect(allGroups().length).toBe(1);
    // #D-04：终稿后状态事件按 toolCallId 路由（m2 贡献成员——blocks 表在 m2 视图上）
    m2.toolcallStatus("c2", "success", "读取完成摘要回填");
    const card = allGroups()[0]!;
    expect(card.textContent).toContain("读取完成摘要回填"); // 组内成员卡就地更新
    m1.toolcallStatus("c1", "success", undefined, "c1 输出回填");
    expect(card.textContent).toContain("c1 输出回填"); // 宿主消息成员同口径路由
  });

  it("#149 收养路径：流式视图收养原根随卡并入（零重渲染）+ 计时交接跨消息求和入组头", () => {
    let nowMs = 1_000_000;
    const dateSpy = Date.now;
    Date.now = () => nowMs; // 定步进（toolcards-aggregation-v3 同口径，用后还原）
    try {
      // 流式两轮（pi 真实序：toolcall_start → toolcall_status → message_final）
      const s1 = mountStreaming("t1");
      s1.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "npm test" }), "");
      const c1Root = s1.root.querySelector(".blk-toolcall") as HTMLElement;
      c1Root.dataset.probe = "adopted-root-identity"; // 根身份探针（收养 = 同一节点随卡）
      nowMs += 700;
      s1.toolcallStatus("c1", "success", "跑测试");
      // 终稿块与流式卡全字段一致（#149 收养判据：args/output/summary/status 逐字段命中）
      s1.finalize(toolTurnMessage("t1", [toolBlock("bash", "c1", JSON.stringify({ command: "npm test" }), "", "success", "跑测试")]));
      const s2 = mountStreaming("t2");
      s2.toolcallStart(0, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
      nowMs += 300;
      s2.toolcallStatus("c2", "success", "读 a.ts");
      s2.finalize(toolTurnMessage("t2", [toolBlock("read", "c2", JSON.stringify({ path: "a.ts" }), "", "success", "读 a.ts")]));
      // 收养路径跨消息成卡：c1 原根（探针节点）随卡并入——零重渲染收尾语义保持
      const card = allGroups()[0]!;
      expect(card.querySelectorAll(".blk-toolcall").length).toBe(2);
      const probe = card.querySelector('.blk-toolcall[data-probe="adopted-root-identity"]');
      expect(probe).not.toBeNull(); // 收养视图原根在卡内（非重建新根）
      expect((card.querySelector(".toolcard-group-elapsed") as HTMLElement).textContent).toBe("1.0s"); // 计时交接跨消息求和（0.7s + 0.3s——#53 定格值随终稿交接）
      expect(s1.root.classList.contains("flow-aggregated")).toBe(false); // 宿主壳恒显
      expect(s2.root.classList.contains("flow-aggregated")).toBe(true);
    } finally {
      Date.now = dateSpy;
    }
  });
});

// ---------- ⑤ 历史重放同口径 + 流式热路径零分组 ----------

describe("Issue #185 ⑤ 历史重放组卡一致 + 流式热路径零分组", () => {
  it("重放同口径：fromUiMessage 静态序重建 = 实时终稿序同构（一卡/成员序/chips/收隐面全等）", () => {
    // 实时路径（流式 → 收养/重建 → finalize 增量成卡）
    const live1 = mountFinal(toolTurnMessage("L1", [ok("c1", "bash", "跑测试")]));
    const live2 = mountFinal(toolTurnMessage("L2", [thinkingBlock("中间思考"), ok("c2", "read", "读 a.ts")]));
    const live3 = mountFinal(toolTurnMessage("L3", [ok("c3", "bash", "再一步")]));
    // 历史重放路径：run 边界后同消息序列 fromUiMessage 静态重建（零动画风暴面）
    mountUser(userMessage("u-boundary", "边界"));
    const replay1 = mountFinal(toolTurnMessage("R1", [ok("d1", "bash", "跑测试")]));
    const replay2 = mountFinal(toolTurnMessage("R2", [thinkingBlock("中间思考"), ok("d2", "read", "读 a.ts")]));
    const replay3 = mountFinal(toolTurnMessage("R3", [ok("d3", "bash", "再一步")]));
    // 同构断言：两路径各一张跨消息卡，成员序 / chips / 收隐面全等（静态重放零动画风暴——
    // fromUiMessage 无 is-entering，组卡构造零动画类）
    expect(allGroups().length).toBe(2);
    const liveCard = allGroups()[0]!;
    const replayCard = allGroups()[1]!;
    expect(bodyMemberKinds(liveCard)).toEqual(bodyMemberKinds(replayCard));
    expect(chipsTexts(liveCard)).toEqual(chipsTexts(replayCard));
    expect(live2.root.classList.contains("flow-aggregated")).toBe(replay2.root.classList.contains("flow-aggregated"));
    expect(live3.root.classList.contains("flow-aggregated")).toBe(replay3.root.classList.contains("flow-aggregated"));
    expect(live1.root.classList.contains("flow-aggregated")).toBe(false);
    expect(replay1.root.classList.contains("flow-aggregated")).toBe(false);
  });

  it("流式热路径零分组红线保持：delta 期零组卡（聚合仅 finalize 事件驱动点）", () => {
    const view = mountStreaming("t1");
    view.thinkingDelta(0, "流式思考");
    view.toolcallStart(1, "c1", "bash", JSON.stringify({ command: "npm test" }), "");
    view.toolcallStart(2, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    expect(allGroups().length).toBe(0); // 流式热路径零分组
    view.finalize(
      toolTurnMessage("t1", [thinkingBlock("流式思考"), ok("c1", "bash", "跑测试"), ok("c2", "read", "读 a.ts")])
    );
    expect(allGroups().length).toBe(1); // finalize 后聚卡（事件驱动点）
    expect(view.root.classList.contains("flow-aggregated")).toBe(false); // 宿主壳恒显
  });
});

// ---------- ⑥ #129 单消息内多工具聚合回归（toolTurn 退化 + 既有通道对照） ----------

describe("Issue #185 ⑥ #129 单消息内多工具聚合回归（并行工具调用轮——两通道各成卡）", () => {
  it("toolTurn 消息内双工具（虚拟段退化 = 消息内段）→ 一卡自宿", () => {
    const view = mountFinal(toolTurnMessage("t1", [ok("c1", "bash", "并行甲"), ok("c2", "read", "并行乙")]));
    expect(allGroups().length).toBe(1);
    expect(view.root.contains(allGroups()[0]!)).toBe(true); // 自宿（段首成员在本消息）
    expect(view.root.classList.contains("flow-aggregated")).toBe(false);
    expect(allGroups()[0]!.querySelectorAll(".blk-toolcall").length).toBe(2);
  });

  it("非 toolTurn 消息（旧宿主/终轮形态）双工具 → 既有 buildFinalNodes 通道成卡（#129 零回退）", () => {
    const view = mountFinal(finalMessage("m1", [ok("c1", "bash", "旧形态甲"), ok("c2", "read", "旧形态乙")]));
    expect(allGroups().length).toBe(1); // 既有单消息聚合路径零回退
    expect(view.root.contains(allGroups()[0]!)).toBe(true);
    expect(allGroups()[0]!.querySelectorAll(".blk-toolcall").length).toBe(2);
    expect(view.root.classList.contains("flow-aggregated")).toBe(false);
  });
});

// ---------- ⑦ 会话切换自愈（clearMessages 离线视图整链丢弃） ----------

describe("Issue #185 ⑦ 会话切换自愈：离线残留视图整链丢弃（新会话段零旧成员混入）", () => {
  it("clearMessages 形态（全视图离线）后新会话工具段不含旧成员", () => {
    mountFinal(toolTurnMessage("old1", [ok("c-old", "bash", "旧会话工具")]));
    document.body.innerHTML = ""; // 会话切换清场（clearMessages 等效——旧视图 root 全离线）
    // 新会话 run：两轮工具 → 新段成卡，旧离线视图自愈丢弃（零混入）
    const n1 = mountFinal(toolTurnMessage("new1", [ok("c-n1", "bash", "新会话一")]));
    const n2 = mountFinal(toolTurnMessage("new2", [ok("c-n2", "read", "新会话二")]));
    expect(allGroups().length).toBe(1);
    const card = allGroups()[0]!;
    expect(card.querySelectorAll(".blk-toolcall").length).toBe(2); // 恰 2 新成员（旧 c-old 零混入）
    expect(card.textContent).not.toContain("旧会话工具");
    expect(n1.root.contains(card)).toBe(true); // 新段宿 = 新会话段首消息
    expect(n2.root.classList.contains("flow-aggregated")).toBe(true);
  });
});

// ---------- ⑧ 手动展开粘滞豁免跨消息延续（#89） ----------

describe("Issue #185 ⑧ 手动展开粘滞豁免跨消息延续：流式期展开过的成员卡断段个体直出", () => {
  it("展开成员卡断段：前轮展开卡平铺 + 后续工具另起新段成卡（展开卡不折入）", () => {
    // 轮一流式：用户展开 c1 成员卡 → finalize 后 c1 断段个体直出（#89 粘滞豁免）
    const s1 = mountStreaming("t1");
    s1.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "ls" }), "");
    const details = s1.root.querySelector("details.toolcard-details") as HTMLDetailsElement;
    details.open = true;
    details.dispatchEvent(new Event("toggle"));
    s1.toolcallStatus("c1", "success", "展开过的工具");
    s1.finalize(toolTurnMessage("t1", [ok("c1", "bash", "展开过的工具")]));
    expect(allGroups().length).toBe(0); // 展开卡断段（段空）
    expect(s1.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(1); // 个体直出
    expect(s1.root.classList.contains("flow-aggregated")).toBe(false); // 展开卡所在壳恒显
    // 轮二/轮三工具：展开卡后的新段照常成卡（豁免只及展开卡自身）
    const s2 = mountStreaming("t2");
    s2.toolcallStart(0, "c2", "bash", JSON.stringify({ command: "pwd" }), "");
    s2.toolcallStatus("c2", "success", "新段工具一");
    s2.finalize(toolTurnMessage("t2", [ok("c2", "bash", "新段工具一")]));
    expect(allGroups().length).toBe(0); // 新段成员 1 平铺
    const s3 = mountStreaming("t3");
    s3.toolcallStart(0, "c3", "read", JSON.stringify({ path: "b.ts" }), "");
    s3.toolcallStatus("c3", "success", "新段工具二");
    s3.finalize(toolTurnMessage("t3", [ok("c3", "read", "新段工具二")]));
    expect(allGroups().length).toBe(1); // 新段 {c2, c3} 成卡（展开豁免不传染）
    expect(allGroups()[0]!.querySelectorAll(".blk-toolcall").length).toBe(2);
    expect(allGroups()[0]!.textContent).not.toContain("展开过的工具"); // 展开卡不入新段卡
  });
});
