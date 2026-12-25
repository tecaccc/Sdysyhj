// Issue #110（TASK-065 批 G4）工具聚合 v2 单测：连续工具流聚卡（跨工具名混排均聚）+
// 组头工具分布 chips + 末成员摘要。判据自 #89「同名连续段」升级为「连续 toolcall 块段」
// （#89 边界「跨工具混合段不聚」被人类显式否决——「多次进行工具执行的时候均能够进行
// 聚合（包括 shell 命令、python 等等），只有在模型进行回复了才会打断这个聚合」）。
// 断言口径（Issue #110 验收 1~5；Issue 正文为权威——GET 复核全文留 /tmp/g4/issue110.md）：
//   ① 跨名混合段聚卡：bash→read→edit→bash 连续四卡聚一张组卡 + 组头分布 chips 计数
//     （bash × 2 · read × 1 · edit × 1——首现序 + 结构化逐 chip 断言）；
//   ② 模型正文打断边界：text 块两侧工具流分属两组；单工具调用零聚合（阈值 2 保持——
//     测试侧字面量 1/2 边界锚，P-18 口径：判据不 import 被测导出常量）；
//   ③ v1 判据回归锚（防回退）：同名段聚（v2 判据的子集保持）；错误/中止卡断段（#89
//     既有语义）；用户手动展开断段（#89 展开粘滞豁免）；thinking 断段面随 #129 聚合 v3
//     反转为跨 thinking 聚卡（断言重锚归因 #129，专项 = toolcards-aggregation-v3.test.ts）；
//   ④ 组头 v2 要素：末成员摘要（连续流的意义在「最后跑到哪」——v1 首成员改末成员）、
//     图标集合前 3 去重并列 + 超出 +N 溢出段、总耗时求和保持（#89 交付面）、组内成员
//     details 平铺（#89 交付面）；
//   ⑤ #D-04 路由与 toggle 交互（组内成员卡仍入 blocks 表——迟到状态按 toolCallId 路由）；
//   ⑥ CSS 契约：chips 族规则（容器 wrap 容错 + chip xs 小字面）+ v2 段零裸色零 --vscode-。
// 挂载口径：MessageView 直挂（toolcards-batchC 同链路；jsdom 环境直 import render 层）。
// P-10 变异自证红点锚定（/tmp 备份→变异→定向跑→还原，逐轮 sha256 核证；结果留痕
//   docs/tasks/TASK-065-batchG4-final.md §3）：变异 1「v1 同名判据回潮」（runTool 恢复）→ ① 红；
//   变异 2「去正文打断」（非可聚块不 flushRun）→ ② 红；变异 3「末摘要回首成员」→ ④ 红。
//   判据剥注释口径（#107 轮 D 假阴性教训——行为断言不涉源码字面，天然免疫）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { MessageView } from "../../webview/render/messages";
import type { UiBlock, UiMessage } from "../../src/panel/messages";

function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^\/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");

// ---------- UiMessage 构造辅助 ----------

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

const chipsTexts = (view: MessageView): string[] =>
  [...view.root.querySelectorAll(".toolcard-group-chips .toolcard-group-chip")].map((c) => c.textContent ?? "");

// ---------- ① 跨名混合段聚卡（v2 判据核心） ----------

describe("Issue #110 ① 跨工具名混排段聚卡（同名判据退役——连续 toolcall 块段均聚）", () => {
  it("bash→read→edit→bash 连续四卡聚一张组卡（混合段——#89 边界「不聚」被否决）", () => {
    const view = mount(
      asstMessage([
        toolBlock("bash", "c1", JSON.stringify({ command: "npm test" }), "ok", "success", "npm test"),
        toolBlock("read", "c2", JSON.stringify({ path: "out.txt" }), "l1", "success", "读取 out.txt"),
        toolBlock("edit", "c3", JSON.stringify({ path: "a.ts", edits: [{ oldText: "x", newText: "y" }] }), "ok", "success", "编辑 a.ts"),
        toolBlock("bash", "c4", JSON.stringify({ command: "npm test" }), "ok", "success", "再跑 npm test"),
      ])
    );
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(1); // 一张组卡（散卡零）
    expect(view.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(0);
    expect(view.root.querySelectorAll(".toolcard-group-body .blk-toolcall").length).toBe(4); // 全员入组
  });

  it("组头分布 chips 计数正确：bash × 2 · read × 1 · edit × 1（首现序逐 chip 结构化断言）", () => {
    const view = mount(
      asstMessage([
        toolBlock("bash", "c1", "{}", "ok"),
        toolBlock("read", "c2", "{}", "l1"),
        toolBlock("edit", "c3", "{}", "ok"),
        toolBlock("bash", "c4", "{}", "ok"),
      ])
    );
    expect(chipsTexts(view)).toEqual(["bash × 2", "read × 1", "edit × 1"]); // 验收 1 字面断言（结构化解析）
    // v1 单名计数面退役：名称×N 单段 + 计数徽标零存在（分布 chips 升级承载）
    expect(view.root.querySelector(".toolcard-group-label")).toBeNull();
    expect(view.root.querySelector(".toolcard-group-count")).toBeNull();
  });

  it("同名段同构可聚（v1 语义子集保持——bash×3 → 单 chip「bash × 3」）", () => {
    const view = mount(
      asstMessage([
        toolBlock("bash", "c1", "{}", "ok"),
        toolBlock("bash", "c2", "{}", "ok"),
        toolBlock("bash", "c3", "{}", "ok"),
      ])
    );
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(1);
    expect(chipsTexts(view)).toEqual(["bash × 3"]);
  });

  it("流式热路径零分组保持（聚合仅 finalize 后执行——#53 阶段二性能红线零回退）", () => {
    const view = new MessageView("m1", "assistant", () => {});
    document.body.appendChild(view.root);
    view.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "npm test" }), "");
    view.toolcallStart(1, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    view.toolcallStart(2, "c3", "bash", JSON.stringify({ command: "vitest" }), "");
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(0);
    view.finalize(
      asstMessage([
        toolBlock("bash", "c1", "{}", "ok"),
        toolBlock("read", "c2", "{}", "l1"),
        toolBlock("bash", "c3", "{}", "ok"),
      ])
    );
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(1);
  });
});

// ---------- ② 模型正文打断边界（人类明示的唯一语义打断面） ----------

describe("Issue #110 ② 正文打断：text 块两侧工具流分属两组；单工具调用零聚合", () => {
  const bash = (id: string, summary = ""): UiBlock => toolBlock("bash", id, JSON.stringify({ command: id }), "ok", "success", summary);

  it("text 块两侧分属两组（正文打断——两侧各自成段计数）", () => {
    const view = mount(
      asstMessage([
        bash("c1", "第一轮测试"),
        bash("c2", "第一轮再测"),
        textBlock("模型正文回复打断工具流"),
        bash("c3", "第二轮测试"),
        bash("c4", "第二轮再测"),
      ])
    );
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(2); // 两张组卡（段边界 = text）
    const groups = [...view.root.querySelectorAll(".toolcard-group-body")] as HTMLElement[];
    expect(groups.map((g) => g.querySelectorAll(".blk-toolcall").length)).toEqual([2, 2]);
    // text 块本体随正文流展示（不折入组卡）
    expect(view.root.querySelectorAll(".message-body > .blk-text").length).toBe(1);
  });

  it("正文打断零聚合侧保持：段长 1（< 阈值 2）不折——单工具调用永不折（字面量 1/2 边界锚）", () => {
    const view = mount(
      asstMessage([
        bash("c1"),
        textBlock("回复"),
        bash("c2"),
      ])
    );
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(0);
    expect(view.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(2);
  });

  it("阈值边界字面量锚：混合段 2 卡聚 / 1 卡不聚（测试侧字面量——常量漂移即红，P-18 判据解耦）", () => {
    for (const [count, grouped] of [
      [2, true],
      [1, false],
    ] as const) {
      const blocks = Array.from({ length: count }, (_, i) =>
        i === 0
          ? toolBlock("bash", `c-${count}-${i}`, "{}", "ok")
          : toolBlock("edit", `c-${count}-${i}`, "{}", "ok")
      );
      const view = mount(asstMessage(blocks));
      expect(view.root.querySelectorAll(".toolcard-group").length).toBe(grouped ? 1 : 0);
      view.root.remove();
    }
  });
});

// ---------- ③ v1 判据回归锚（防回退——错误/中止/展开断段语义保持；thinking 面 #129 反转） ----------

describe("Issue #110 ③ 断段语义回归锚（#89 既有语义保持；thinking 面 #129 v3 重锚反转）", () => {
  const ok = (id: string, tool = "bash"): UiBlock => toolBlock(tool, id, "{}", "ok", "success");

  it("错误卡断段：error 卡个体直出（错误具信息优先级不折入聚合——两侧段独立计数）", () => {
    const view = mount(
      asstMessage([
        ok("c1"),
        ok("c2"),
        toolBlock("bash", "c3", "{}", "read failed", "error"),
        ok("c4"),
        ok("c5"),
      ])
    );
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(2); // 两侧各聚（段中断于错误卡）
    expect(view.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(1); // 错误卡直出
    const statusTexts = [...view.root.querySelectorAll(".message-body > .blk-toolcall .toolcard-status")].map(
      (el) => el.textContent
    );
    expect(statusTexts.some((t) => (t ?? "").includes("失败"))).toBe(true);
  });

  it("中止卡断段：aborted 卡断段不折（#89 语义零回退）", () => {
    const view = mount(asstMessage([ok("c1"), ok("c2"), toolBlock("bash", "c3", "{}", "", "aborted"), ok("c4"), ok("c5")]));
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(2); // 两侧各聚（段中断于中止卡）
    expect(view.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(1); // 中止卡个体直出
  });

  it("【#129 重锚反转】thinking 不再断段：两侧跨聚一张组卡（#110 边界被人类推翻——穿插思考折入组卡）", () => {
    const view = mount(
      asstMessage([
        ok("c1"),
        ok("c2"),
        thinkingBlock("先想想再继续"),
        ok("c3"),
        ok("c4"),
      ])
    );
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(1); // 跨 thinking 合并（段 = {toolcall, thinking} 极大序列）
    expect(view.root.querySelectorAll(".message-body > .blk-thinking").length).toBe(0); // thinking 本体折入组卡（组内路径）
    expect(view.root.querySelectorAll(".toolcard-group-body .blk-thinking").length).toBe(1);
    expect(view.root.querySelectorAll(".toolcard-group-body .blk-toolcall").length).toBe(4); // 四工具成员入组
    expect(chipsTexts(view)).toEqual(["bash × 4", "思考 × 1"]); // 分布计数 + 思考计数 chip（#129）
  });

  it("用户手动展开卡断段：流式期展开的卡 finalize 后个体直出（#89 展开粘滞豁免保持）", () => {
    const view = new MessageView("m1", "assistant", () => {});
    document.body.appendChild(view.root);
    view.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "npm test" }), "");
    view.toolcallStart(1, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    const detailsList = [...view.root.querySelectorAll("details.toolcard-details")] as HTMLDetailsElement[];
    detailsList[1].open = true; // 用户展开第二张（混合段成员）
    return waitForToggle(detailsList[1]).then(() => {
      view.finalize(asstMessage([ok("c1", "bash"), ok("c2", "read")]));
      // 展开过的成员断段：c1 单卡（<2）+ c2 单卡散出
      expect(view.root.querySelectorAll(".toolcard-group").length).toBe(0);
      expect(view.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(2);
    });
  });
});

/** 轮询等待 details toggle 事件（jsdom 异步宏任务；探针监听法——toolcards-batchC 同口径）。 */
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

// ---------- ④ 组头 v2 要素（末成员摘要 + 图标集合 +N + 总耗时保持） ----------

describe("Issue #110 ④ 组头 v2 要素（末成员摘要 + 图标集合前 3 去重 + 超出 +N + 总耗时保持）", () => {
  it("末成员摘要预览（v1 首成员 → v2 末成员——「最后跑到哪」）：混合段摘要 = 末成员", () => {
    const view = mount(
      asstMessage([
        toolBlock("bash", "c1", "{}", "ok", "success", "首跑 npm test"),
        toolBlock("read", "c2", "{}", "l1", "success", "读取 out.txt"),
        toolBlock("edit", "c3", "{}", "ok", "success", "改 a.ts"),
      ])
    );
    expect((view.root.querySelector(".toolcard-group-summary") as HTMLElement).textContent).toBe("改 a.ts");
    expect((view.root.querySelector(".toolcard-group-summary") as HTMLElement).textContent).not.toBe("首跑 npm test");
  });

  it("图标集合：前 3 去重并列（混合段 4 类型 → 3 枚图标 + +1 溢出段）", () => {
    const view = mount(
      asstMessage([
        toolBlock("bash", "c1", "{}", "ok"),
        toolBlock("read", "c2", "{}", "l1"),
        toolBlock("edit", "c3", "{}", "ok"),
        toolBlock("grep", "c4", "{}", "m1"),
      ])
    );
    const icons = view.root.querySelectorAll(".toolcard-group-icons .toolcard-icon svg");
    expect(icons.length).toBe(3); // 前 3 去重（#88 集合口径保持）
    const more = view.root.querySelector(".toolcard-group-icons-more") as HTMLElement;
    expect(more.textContent).toBe("+1"); // 超出 +N（4 - 3 = 1）
  });

  it("图标集合零溢出路径：≤3 类型零 +N 段", () => {
    const view = mount(
      asstMessage([
        toolBlock("bash", "c1", "{}", "ok"),
        toolBlock("read", "c2", "{}", "l1"),
        toolBlock("edit", "c3", "{}", "ok"),
        toolBlock("bash", "c4", "{}", "ok"),
      ])
    );
    expect(view.root.querySelectorAll(".toolcard-group-icons .toolcard-icon svg").length).toBe(3);
    expect(view.root.querySelector(".toolcard-group-icons-more")).toBeNull();
  });

  it("总耗时求和保持（#89 交付面——成员定格耗时求和，跨名成员同样计入）", () => {
    let nowMs = 1_000_000;
    const dateSpy = vi.spyOn(Date, "now").mockImplementation(() => nowMs);
    try {
      const view = new MessageView("m1", "assistant", () => {});
      document.body.appendChild(view.root);
      view.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "npm test" }), "");
      view.toolcallStart(1, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
      nowMs += 700;
      view.toolcallStatus("c1", "success", "npm test");
      nowMs += 500;
      view.toolcallStatus("c2", "success", "读 a.ts");
      view.finalize(
        asstMessage([
          toolBlock("bash", "c1", "{}", "ok", "success", "npm test"),
          toolBlock("read", "c2", "{}", "l1", "success", "读 a.ts"),
        ])
      );
      expect((view.root.querySelector(".toolcard-group-elapsed") as HTMLElement).textContent).toBe("1.9s"); // 0.7 + 1.2
    } finally {
      dateSpy.mockRestore();
    }
  });

  it("组内成员 details 平铺（#89 交付面——展开后成员卡个体可见）", () => {
    const view = mount(
      asstMessage([
        toolBlock("bash", "c1", JSON.stringify({ command: "npm test" }), "ok"),
        toolBlock("read", "c2", JSON.stringify({ path: "a.ts" }), "l1"),
      ])
    );
    const details = view.root.querySelector("details.toolcard-group") as HTMLDetailsElement;
    expect(details.open).toBe(false);
    details.open = true;
    expect(view.root.querySelectorAll(".toolcard-group-body .blk-toolcall").length).toBe(2);
    expect((view.root.querySelector(".toolcard-group-toggle") as HTMLElement).textContent).toBeDefined();
  });
});

// ---------- ⑤ #D-04 迟到状态路由（组内成员卡仍入 blocks 表） ----------

describe("Issue #110 ⑤ #D-04 路由 + toggle 交互（组卡化不丢成员路由面）", () => {
  it("组内成员卡仍入 blocks 表：迟到状态按 toolCallId 路由不因分组丢失（混合段成员）", () => {
    const view = mount(
      asstMessage([
        toolBlock("bash", "c1", "{}", "ok"),
        toolBlock("read", "c2", "{}", "l1"),
        toolBlock("bash", "c3", "{}", "ok"),
      ])
    );
    view.toolcallStatus("c2", "success", "src/a.ts 摘要回填");
    const groupBody = view.root.querySelector(".toolcard-group-body") as HTMLElement;
    expect(groupBody.textContent).toContain("src/a.ts 摘要回填");
  });
});

// ---------- ⑥ CSS 契约（chips 族 + v2 段零裸色零 --vscode-） ----------

describe("Issue #110 ⑥ CSS 契约（静态源断言；jsdom 无布局引擎，#D-10 同口径）", () => {
  const css = read("webview/styles/styles.css");

  it("chips 族规则：容器 inline-flex + wrap 容错（多类型长段头部不溢出）+ chip xs 小字标签面", () => {
    const chipsRule = (css.match(/\.toolcard-group-chips\s*\{[^}]*\}/) ?? [""])[0];
    expect(chipsRule).not.toBe("");
    expect(chipsRule).toMatch(/display:\s*inline-flex/);
    expect(chipsRule).toMatch(/flex-wrap:\s*wrap/);
    const chipRule = (css.match(/\.toolcard-group-chip\s*\{[^}]*\}/) ?? [""])[0];
    expect(chipRule).not.toBe("");
    expect(chipRule).toMatch(/font-family:\s*var\(--sd-font-mono\)/);
    expect(chipRule).toMatch(/font-size:\s*var\(--sd-font-xs\)/);
    expect(chipRule).toMatch(/letter-spacing:\s*var\(--sd-letter-spacing\)/); // #87 ③ 计数徽标承接面
    const moreRule = (css.match(/\.toolcard-group-icons-more\s*\{[^}]*\}/) ?? [""])[0];
    expect(moreRule).not.toBe("");
    expect(moreRule).toMatch(/font-size:\s*var\(--sd-font-xs\)/);
  });

  it("v1 单名计数面退役（规则本体零定义）+ v2 段零裸色零 --vscode- 直引（token 纪律延续）", () => {
    expect(css.match(/\.toolcard-group-label\s*\{/g) ?? []).toHaveLength(0);
    expect(css.match(/\.toolcard-group-count\s*\{/g) ?? []).toHaveLength(0);
    // 扫描锄点 = 聚合 v2 段（styles.css 注释裸号书写——messages-toolcards/toolcards-batchC
    // 未剥注释 hex 扫描段同域同口径，三位 issue 号并号会被误作 hex 色值）
    const section = css.slice(css.indexOf("Issue 110 聚合 v2"));
    expect(section).not.toBe("");
    expect(section).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(section).not.toMatch(/--vscode-/);
  });
});
