// Issue #129（批 J 人类反馈③）工具聚合 v3 单测：thinking 块不再断段——穿插思考折入组卡
// （跨 thinking 聚合）+ 组头「思考 × N」计数 chip。判据自 #110 聚合 v2「连续 toolcall 块段」
// 升级为「连续 {可聚 toolcall, thinking} 块的极大序列」（#110 边界「不聚 thinking 块两侧」被
// 人类显式推翻——「工具调用之间如果穿插了模型思考，我认为也可以合并」；thinking 是思考流
// 非回复，不属正文打断面）。断言口径（Issue #129 验收 1~5）：
//   ① 跨 thinking 聚卡：tool1 → thinking → tool2 一张组卡（toolcall 成员 2 + 思考 1）；展开
//     组卡按原始块序平铺 tool 卡 + thinking（thinking 折叠 details 形态保持——FR-CHAT-03 面
//     零改动）；首尾 thinking 随段折入（裁决注记：引导性思考与执行流同语境）；
//   ② 保持面：text 块断段（人类明示唯一打断面）；错误/中止卡断段（#89 既有）；手动展开
//     粘滞豁免（#89）；阈值 2 保持——thinking + tool1 零聚合（thinking 不计数，测试侧字面量
//     1/2 边界锚，P-18 口径：判据不 import 被测导出常量）；
//   ③ 组头「思考 × N」chip：N > 0 渲染（与 #110 分布 chips 同构）、N = 0 零渲染；分布 chips
//     /末成员摘要（恒末 toolcall 成员——thinking 不充当摘要源）/总耗时求和（thinking 无计时
//     面）/图标集合（#110 交付面）回归；
//   ④ #D-04 迟到 toolcall_status 按 toolCallId 路由（组内成员卡仍入 blocks 表——thinking
//     折入不丢路由面）；流式零分组红线保持（聚合仅 finalize 执行）。
// 挂载口径：MessageView 直挂（toolcards-aggregation-v2 同链路；jsdom 环境直 import render 层）。
// P-10 变异自证红点锚定（/tmp 备份→变异→定向跑→还原，结果留痕
//   docs/tasks/TASK-073-batchJ-feedback.md §3）：变异 1「thinking 断段回潮」（v2 判据恢复）
//   → ① 红；变异 2「thinking 计入阈值」（toolCount 误用段长）→ ② 阈值红；变异 3「去思考
//   chip」→ ③ 红。判据剥注释口径（行为断言不涉源码字面，天然免疫）。

// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import { MessageView } from "../../webview/render/messages";
import type { UiBlock, UiMessage } from "../../src/panel/messages";

// ---------- UiMessage 构造辅助（toolcards-aggregation-v2 同口径） ----------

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

function asstMessage(blocks: UiBlock[]): UiMessage {
  return { id: "m1", role: "assistant", blocks, timestamp: 1_770_000_000_000 };
}

function mount(message: UiMessage): MessageView {
  const view = MessageView.fromUiMessage(message, () => {});
  document.body.appendChild(view.root);
  return view;
}

const ok = (id: string, tool = "bash", summary = ""): UiBlock =>
  toolBlock(tool, id, JSON.stringify({ command: id }), "ok", "success", summary);

const chipsTexts = (view: MessageView): string[] =>
  [...view.root.querySelectorAll(".toolcard-group-chips .toolcard-group-chip")].map((c) => c.textContent ?? "");

/** 组体成员块类序（原始块序断言数据源：.blk-toolcall / .blk-thinking 交替形态）。 */
const bodyMemberKinds = (view: MessageView): string[] =>
  [...view.root.querySelectorAll(".toolcard-group-body > .blk")].map((el) => el.className);

// ---------- ① 跨 thinking 聚卡（v3 判据核心） ----------

describe("Issue #129 ① 跨 thinking 聚卡（穿插思考折入组卡——段 = {toolcall, thinking} 极大序列）", () => {
  it("tool1 → thinking → tool2 聚一张组卡（toolcall 成员 2 + 思考 1；散卡/thinking 直出零）", () => {
    const view = mount(
      asstMessage([
        ok("c1", "bash", "先跑测试"),
        thinkingBlock("先想想再继续"),
        ok("c2", "read", "读取 a.ts"),
      ])
    );
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(1); // 跨 thinking 一张组卡
    expect(view.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(0);
    expect(view.root.querySelectorAll(".message-body > .blk-thinking").length).toBe(0); // thinking 折入（组内路径）
    expect(view.root.querySelectorAll(".toolcard-group-body .blk-toolcall").length).toBe(2);
    expect(view.root.querySelectorAll(".toolcard-group-body .blk-thinking").length).toBe(1);
  });

  it("展开组卡按原始块序平铺 tool 卡 + thinking（thinking 折叠态保持——FR-CHAT-03 面零改动）", () => {
    const view = mount(
      asstMessage([
        ok("c1", "bash", "先跑测试"),
        thinkingBlock("中间思考"),
        ok("c2", "read", "读取 a.ts"),
      ])
    );
    const details = view.root.querySelector("details.toolcard-group") as HTMLDetailsElement;
    expect(details.open).toBe(false); // 组卡默认折叠
    details.open = true;
    // 原始块序：tool → thinking → tool（穿插位置保持，非全 thinking 前置/后置重排）
    expect(bodyMemberKinds(view)).toEqual(["blk blk-toolcall", "blk blk-thinking", "blk blk-toolcall"]);
    const thinkingDetails = view.root.querySelector(".toolcard-group-body .blk-thinking details.thinking-details") as HTMLDetailsElement;
    expect(thinkingDetails.open).toBe(false); // 折入的 thinking 保持既有折叠 details 形态
    expect((view.root.querySelector(".toolcard-group-body .thinking-text") as HTMLElement).textContent).toContain("中间思考");
  });

  it("首尾 thinking 随段折入（裁决注记：引导性思考与执行流同语境——think → tool → tool → think）", () => {
    const view = mount(
      asstMessage([
        thinkingBlock("引导思考"),
        ok("c1", "bash", "跑测试"),
        ok("c2", "read", "读取 a.ts"),
        thinkingBlock("收尾思考"),
      ])
    );
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(1);
    expect(view.root.querySelectorAll(".message-body > .blk-thinking").length).toBe(0); // 首尾均折入
    expect(bodyMemberKinds(view)).toEqual([
      "blk blk-thinking",
      "blk blk-toolcall",
      "blk blk-toolcall",
      "blk blk-thinking",
    ]);
    expect(chipsTexts(view)).toEqual(["bash × 1", "read × 1", "思考 × 2"]); // 段内 thinking 块数计数
  });

  it("多 thinking 穿插（tool → think → think → tool → think）→ 一张组卡 + 思考 × 3", () => {
    const view = mount(
      asstMessage([
        ok("c1"),
        thinkingBlock("思考一"),
        thinkingBlock("思考二"),
        ok("c2"),
        thinkingBlock("思考三"),
      ])
    );
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(1);
    expect(chipsTexts(view)).toEqual(["bash × 2", "思考 × 3"]);
  });
});

// ---------- ② 保持面（断段语义回归锚——阈值 2 / text / 错误 / 中止 / 展开） ----------

describe("Issue #129 ② 保持面：阈值 2 保持（thinking 不计数）+ text/错误/中止/展开断段", () => {
  it("阈值边界字面量锚：thinking + tool1 零聚合（段 toolcall 成员 1 < 2——整段原样平铺且序保持）", () => {
    const view = mount(
      asstMessage([
        thinkingBlock("先想想"),
        ok("c1", "bash", "单个工具"),
      ])
    );
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(0); // thinking 不计数 → 不折
    // 整段原样平铺：thinking + tool1 按原序直出消息流
    const kinds = [...view.root.querySelectorAll(".message-body > .blk")].map((el) => el.className);
    expect(kinds).toEqual(["blk blk-thinking", "blk blk-toolcall"]);
  });

  it("text 块断段保持：两侧 {tool,thinking} 段各自成组 + text 本体随正文流（人类明示唯一打断面）", () => {
    const view = mount(
      asstMessage([
        ok("c1", "bash", "第一轮"),
        ok("c2", "read", "第一轮读"),
        thinkingBlock("正文前思考"),
        textBlock("模型正文回复打断"),
        thinkingBlock("正文后思考"),
        ok("c3", "bash", "第二轮"),
        ok("c4", "read", "第二轮读"),
      ])
    );
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(2); // text 断段
    expect(view.root.querySelectorAll(".message-body > .blk-text").length).toBe(1); // text 本体不入组
    const groups = [...view.root.querySelectorAll(".toolcard-group-body")] as HTMLElement[];
    expect(groups.map((g) => g.querySelectorAll(".blk-toolcall").length)).toEqual([2, 2]);
    expect(groups.map((g) => g.querySelectorAll(".blk-thinking").length)).toEqual([1, 1]); // 两侧各折入 1 思考
    // 逐组 chips（两组同构：分布 + 思考计数）
    const groupChips = [...view.root.querySelectorAll(".toolcard-group")].map((g) =>
      [...g.querySelectorAll(".toolcard-group-chip")].map((c) => c.textContent ?? "")
    );
    expect(groupChips).toEqual([
      ["bash × 1", "read × 1", "思考 × 1"],
      ["bash × 1", "read × 1", "思考 × 1"],
    ]);
  });

  it("错误卡断段保持（#89）：thinking 邻段被错误卡切开——错误卡个体直出", () => {
    const view = mount(
      asstMessage([
        ok("c1"),
        ok("c2"),
        thinkingBlock("准备下一步"),
        toolBlock("bash", "c3", "{}", "read failed", "error"),
        ok("c4"),
        ok("c5"),
      ])
    );
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(2); // 错误卡断段（两侧各聚）
    expect(view.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(1); // 错误卡直出
    // 首组含折入 thinking；末组纯工具
    const groups = [...view.root.querySelectorAll(".toolcard-group-body")] as HTMLElement[];
    expect(groups[0]!.querySelectorAll(".blk-thinking").length).toBe(1);
    expect(groups[1]!.querySelectorAll(".blk-thinking").length).toBe(0);
  });

  it("中止卡断段保持（#89）：aborted 卡不折入", () => {
    const view = mount(
      asstMessage([
        ok("c1"),
        thinkingBlock("想想"),
        ok("c2"),
        toolBlock("bash", "c3", "{}", "", "aborted"),
        ok("c4"),
        ok("c5"),
      ])
    );
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(2);
    expect(view.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(1); // 中止卡直出
    expect(view.root.querySelectorAll(".toolcard-group-body .blk-thinking").length).toBe(1); // 首段折入
  });

  it("手动展开粘滞豁免保持（#89）：流式期展开的成员卡 finalize 后个体直出（邻 thinking 随段平铺）", () => {
    const view = new MessageView("m1", "assistant", () => {});
    document.body.appendChild(view.root);
    view.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "npm test" }), "");
    view.toolcallStart(1, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    const detailsList = [...view.root.querySelectorAll("details.toolcard-details")] as HTMLDetailsElement[];
    detailsList[1].open = true; // 用户展开第二张（段成员）
    return waitForToggle(detailsList[1]).then(() => {
      view.finalize(
        asstMessage([
          ok("c1", "bash", "跑测试"),
          thinkingBlock("思考"),
          ok("c2", "read", "读 a.ts"),
        ])
      );
      // 展开过的成员断段：整段不聚（c1 计数 1 < 2 + c2 断段）——thinking + 两卡原样平铺
      expect(view.root.querySelectorAll(".toolcard-group").length).toBe(0);
      expect(view.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(2);
      expect(view.root.querySelectorAll(".message-body > .blk-thinking").length).toBe(1);
      view.root.remove();
    });
  });
});

// ---------- ③ 组头「思考 × N」chip + #110 交付面回归 ----------

describe("Issue #129 ③ 组头「思考 × N」chip（N > 0 渲染 / N = 0 零渲染）+ #110 交付面", () => {
  it("纯工具段（N = 0）零思考 chip（既有分布 chips 面零扰动）", () => {
    const view = mount(asstMessage([ok("c1", "bash", "跑"), ok("c2", "read", "读")]));
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(1);
    expect(chipsTexts(view)).toEqual(["bash × 1", "read × 1"]);
    expect(chipsTexts(view).some((t) => t.includes("思考"))).toBe(false); // N = 0 零渲染
  });

  it("末成员摘要恒取末 toolcall 成员（thinking 尾随不充当摘要源——「最后跑到哪」语义保持）", () => {
    const view = mount(
      asstMessage([
        ok("c1", "bash", "跑测试"),
        ok("c2", "read", "读 a.ts"),
        thinkingBlock("收尾思考"),
      ])
    );
    expect((view.root.querySelector(".toolcard-group-summary") as HTMLElement).textContent).toBe("读 a.ts");
  });

  it("总耗时求和仅计 toolcall 成员（thinking 无计时面；#110 交付面）+ 图标集合来自工具成员", () => {
    let nowMs = 1_000_000;
    const dateSpy = Date.now;
    Date.now = () => nowMs; // vi.spyOn 等价定步进（jsdom 环境内直接替换，用后还原）
    try {
      const view = new MessageView("m1", "assistant", () => {});
      document.body.appendChild(view.root);
      view.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "npm test" }), "");
      nowMs += 700;
      view.toolcallStatus("c1", "success", "npm test");
      view.finalize(
        asstMessage([
          ok("c1", "bash", "跑测试"),
          thinkingBlock("穿插思考"),
          ok("c2", "read", "读 a.ts"),
        ])
      );
      expect((view.root.querySelector(".toolcard-group-elapsed") as HTMLElement).textContent).toBe("0.7s"); // c1 流式计时 0.7 计入；c2 无流式前驱零时源不计入（历史重放口径）；thinking 无计时面
      // 图标集合 = 工具成员图标（thinking 零图标贡献）
      expect(view.root.querySelectorAll(".toolcard-group-icons .toolcard-icon svg").length).toBe(2);
    } finally {
      Date.now = dateSpy;
    }
  });
});

// ---------- ④ #D-04 路由 + 流式零分组红线 ----------

describe("Issue #129 ④ #D-04 路由 + 流式零分组（thinking 折入不丢成员路由面）", () => {
  it("组内成员卡仍入 blocks 表：迟到状态按 toolCallId 路由（thinking 穿插段成员）", () => {
    const view = mount(
      asstMessage([
        ok("c1", "bash", "跑测试"),
        thinkingBlock("穿插思考"),
        ok("c2", "read", "读 a.ts"),
      ])
    );
    view.toolcallStatus("c2", "success", "src/a.ts 摘要回填");
    const groupBody = view.root.querySelector(".toolcard-group-body") as HTMLElement;
    expect(groupBody.textContent).toContain("src/a.ts 摘要回填");
  });

  it("流式零分组红线保持（thinking/toolcall 流式期零组卡——聚合仅 finalize 终稿执行）", () => {
    const view = new MessageView("m1", "assistant", () => {});
    document.body.appendChild(view.root);
    view.thinkingDelta(0, "流式思考");
    view.toolcallStart(1, "c1", "bash", JSON.stringify({ command: "npm test" }), "");
    view.toolcallStart(2, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(0); // 流式热路径零分组
    view.finalize(
      asstMessage([
        thinkingBlock("思考"),
        ok("c1", "bash", "跑测试"),
        ok("c2", "read", "读 a.ts"),
      ])
    );
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(1); // finalize 后聚卡
    view.root.remove();
  });
});

/** 轮询等待 details toggle 事件（jsdom 异步宏任务；探针监听法——toolcards-aggregation-v2 同口径）。 */
function waitForToggle(details: HTMLDetailsElement, tries = 100): Promise<void> {
  return new Promise((resolve, reject) => {
    let toggled = false;
    details.addEventListener("toggle", () => {
      toggled = true;
    }, { once: true });
    const poll = (i: number): void => {
      if (toggled) return resolve();
      if (i >= tries) return reject(new Error("waitFor toggle 超时"));
      setTimeout(() => poll(i + 1), 5);
    };
    poll(0);
  });
}
