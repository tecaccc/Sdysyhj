// Issue #53 阶段二单测（TASK-030 / #53「阶段二」节）：工具卡类型化渲染（五类分派表）+
// 活动分组 + 耗时显示。断言面五组：
//   ① 五类专用形态——bash（命令行 $ 前缀 + 输出尾部 + exit 状态色：非零 exit 解析自 pi 输出
//     尾行「Command exited with code N」、success 推断 exit 0、aborted 零杜撰）/ read（路径 chip +
//     行数徽标；输出首尾各 8 行折叠 + 展开）/ edit/write（路径 + 行数；输出侧行级 diff——args
//     单源重建（edits[].oldText/newText、content），+/- 行 --sd-diff-* 着色 + 行号列，超 40 行折叠）/
//     search 族（grep/find/ls：通用兜底 + 命中数徽标）；未知工具通用兜底；
//   ② 非法 args 兜底——JSON.parse 失败/非对象 → 通用卡（#47 形态零回归）；
//   ③ 活动分组（【#110 重锚】聚合 v2 后语义：连续 toolcall 块段（任意工具名混排均聚）+
//     success ≥ **2** 折叠为一行组卡「name × N」分布 chips——#89 同名限定被人类否决；组头
//     要素见批次 C test/unit/toolcards-batchC.test.ts + v2 专项
//     test/unit/toolcards-aggregation-v2.test.ts；此处重锚既有断言面（TASK-065 归因：
//     混合段聚卡反转/异名断段反转/组头 chips 拆段），零放宽——错误/中止/手动展开
//     断段语义不变；thinking 断段面随 #129 聚合 v3 反转为折入组卡（专项重锚在
//     toolcards-aggregation-v3.test.ts）；组内成员卡仍入 blocks 表（#D-04 迟到状态按
//     toolCallId 路由不因分组丢失）；
//   ④ 耗时显示——running 起 Date.now 计时 + 流动刷新（【批 M/#177 重锚】100ms 共乘单源
//     ticker——测试侧字面量 100；#53 500ms per-instance interval 退役）；终态定格 + ticker
//     停摆清理；跨终稿重建定格交接（finalize 采集→adopt）；历史重放无流式前驱
//     → 零耗时显示（宿主协议零改动，不杜撰）；
//   ⑤ 性能红线（验收 5）——流式期恒走通用骨架文本直写（零类型化 DOM、零分组），类型化/分组
//     仅在 finalize 与终稿后状态事件执行；R37 rAF/节流分档零触碰（既有
//     test/unit/messages-render-budget.test.ts 门禁独立守护，本文件零重述）；
//   ⑥ CSS 契约静态源断言——diff 着色走 --sd-diff-* token、阶段二新增段零裸色值零 --vscode- 直引、
//     组卡头部 flex 抑制原生 marker（#47 同机制）、exit 徽标零 color 声明（色由 status-* 类承担）。
// P-10 变异自证红点锚定（/tmp 副本注入演练，零仓库污染，结果留痕 docs/tasks/TASK-030）：
//   变异 1「去分组」= finalize 分组 pass 改恒不折（TOOL_GROUP_MIN_RUN 失效）→ ③ 红；
//   变异 2「去 diff 着色」= appendDiffRows 行类删 diff-add/diff-del → ① edit/write 红 + ⑥ token 断言红。
// 判据解耦（P-18）：全部阈值判据用测试侧独立字面量（3/2、16/17、40/41、500），不 import
//   被测导出常量（TOOL_* 仅存在于实现侧导出，供治理引用；本文件断言行为边界使常量漂移即红）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MessageView } from "../../webview/render/messages";
import type { UiBlock, UiMessage } from "../../src/panel/messages";

// jsdom 环境内 URL 构造器按 document base 解析、Node fileURLToPath 品牌检查不兼容——对
// import.meta.url（file://）做字符串归一（先例 = test/integration/ui-golden-dom.test.ts 同口径）。
function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^\/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");

/** 提取单条 CSS 规则块（选择器声明域 {...}；本文件断言面的选择器均单次出现）。 */
function cssRule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`${escaped}\\s*\\{[^}]*\\}`));
  return m ? m[0] : "";
}

// ---------- setInterval shim（jsdom 无可控原生 interval；驱动 elapsed 计时断言） ----------

type TickFn = () => void;
interface IntervalEntry {
  handle: number;
  cb: TickFn;
  delay: number;
}
let intervalQueue: IntervalEntry[] = [];
let clearedHandles: number[] = [];
let nextHandle = 0;
const realSetInterval = window.setInterval;
const realClearInterval = window.clearInterval;

/** 冲刷全部已注册 interval 回调（含已被 clearInterval 的条目——防御演练：实现须对迟到 tick 幂等）。 */
function runTicks(): void {
  for (const entry of intervalQueue) entry.cb();
}

beforeEach(() => {
  document.body.innerHTML = "";
  intervalQueue = [];
  clearedHandles = [];
  nextHandle = 0;
  window.setInterval = ((cb: TickFn, delay?: number): number => {
    const handle = ++nextHandle;
    intervalQueue.push({ handle, cb, delay: delay ?? 0 });
    return handle;
  }) as unknown as typeof window.setInterval;
  window.clearInterval = ((handle?: number): void => {
    if (handle !== undefined) clearedHandles.push(handle);
  }) as unknown as typeof window.clearInterval;
});

afterEach(() => {
  window.setInterval = realSetInterval;
  window.clearInterval = realClearInterval;
});

/** 轮询等待 DOM 断言成立（真实定时器小步进；details toggle 事件在 jsdom 内异步于宏任务触发）。 */
async function waitForDom(predicate: () => boolean, label: string, tries = 100): Promise<void> {
  for (let i = 0; i < tries; i++) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error(`waitFor 超时：${label}`);
}

// ---------- UiMessage 构造辅助 ----------

function toolBlock(
  tool: string,
  id: string,
  args: string,
  output: string,
  status: UiBlock extends { type: "toolcall" } ? never : string = "success",
  outputTruncated = false
): UiBlock {
  return { type: "toolcall", id, tool, args, summary: "", status: status as never, output, outputTruncated };
}

function asstMessage(blocks: UiBlock[]): UiMessage {
  return { id: "m1", role: "assistant", blocks, timestamp: 1_770_000_000_000 };
}

/** N 行文本（line-01..line-N；零填充保证子串断言不互含）。 */
function numberedLines(count: number): string {
  return Array.from({ length: count }, (_, i) => `line-${String(i + 1).padStart(2, "0")}`).join("\n");
}

// ---------- ① 五类工具卡形态（分派表） ----------

describe("Issue #53 阶段二 ① 五类工具卡形态（分派表）", () => {
  it("bash：命令行 $ 前缀 + 输出尾部 + exit 状态色（非零 exit 解析自输出尾行，失败标线 + 红徽标）", () => {
    const view = MessageView.fromUiMessage(
      asstMessage([
        toolBlock("bash", "c1", JSON.stringify({ command: "ls -la" }), "out-1\nCommand exited with code 2", "error"),
      ]),
      () => {}
    );
    document.body.appendChild(view.root);
    // 命令行：$ 前缀（aria-hidden 装饰符）+ 命令文本；类名保留 toolcard-args（输入域既有契约选择器）
    const cmdline = view.root.querySelector("pre.toolcard-args.toolcard-bash-cmdline") as HTMLElement;
    expect(cmdline).not.toBeNull();
    expect(cmdline.querySelector(".toolcard-bash-prompt")?.textContent).toBe("$");
    expect(cmdline.querySelector(".toolcard-bash-prompt")?.getAttribute("aria-hidden")).toBe("true");
    expect(cmdline.querySelector("code.toolcard-bash-command")?.textContent).toBe("ls -la");
    // 输出尾部（原文直出含 exit 行——保义优先）+ 失败标线
    const output = view.root.querySelector(".toolcard-bash-output") as HTMLElement;
    expect(output.textContent).toContain("out-1");
    expect(output.textContent).toContain("Command exited with code 2");
    expect(output.classList.contains("toolcard-bash-output-failed")).toBe(true);
    // exit 徽标：红（status-error 既有规则着色）
    const exit = view.root.querySelector(".toolcard-exit") as HTMLElement;
    expect(exit.textContent).toBe("exit 2");
    expect(exit.className).toContain("status-error");
    // 头部 #47 域零回归：状态文案失败
    expect((view.root.querySelector(".toolcard-status") as HTMLElement).textContent).toContain("失败");
  });

  it("bash：success 无 exit 行 → 推断 exit 0（绿徽标）；零失败标线", () => {
    const view = MessageView.fromUiMessage(
      asstMessage([toolBlock("bash", "c2", JSON.stringify({ command: "npm test" }), "all green", "success")]),
      () => {}
    );
    document.body.appendChild(view.root);
    const exit = view.root.querySelector(".toolcard-exit") as HTMLElement;
    expect(exit.textContent).toBe("exit 0");
    expect(exit.className).toContain("status-success");
    expect((view.root.querySelector(".toolcard-bash-output") as HTMLElement).classList.contains("toolcard-bash-output-failed")).toBe(false);
  });

  it("bash：aborted 无 exit 行 → 零 exit 徽标（不可知不杜撰）；命令行仍类型化", () => {
    const view = MessageView.fromUiMessage(
      asstMessage([toolBlock("bash", "c3", JSON.stringify({ command: "sleep 100" }), "Command aborted", "aborted")]),
      () => {}
    );
    document.body.appendChild(view.root);
    expect(view.root.querySelector(".toolcard-exit")).toBeNull();
    expect(view.root.querySelector(".toolcard-bash-command")?.textContent).toBe("sleep 100");
  });

  it("read：路径 chip + 行数徽标；短输出（≤16 行）全量直出零折叠", () => {
    const view = MessageView.fromUiMessage(
      asstMessage([toolBlock("read", "c4", JSON.stringify({ path: "src/a.ts" }), "l1\nl2\nl3")]),
      () => {}
    );
    document.body.appendChild(view.root);
    expect((view.root.querySelector(".toolcard-path-chip") as HTMLElement).textContent).toBe("src/a.ts");
    expect((view.root.querySelector(".toolcard-line-badge") as HTMLElement).textContent).toBe("3 行");
    const output = view.root.querySelector(".toolcard-output") as HTMLElement;
    expect(output.classList.contains("toolcard-read-preview")).toBe(false);
    expect(output.textContent).toContain("l2");
    expect(view.root.querySelector(".toolcard-fold-toggle")).toBeNull();
  });

  it("read：长输出首尾各 8 行折叠 + 中缝展开（25 行 → 首 8 + 展开 9 行 + 尾 8；展开后全量）", () => {
    const view = MessageView.fromUiMessage(
      asstMessage([toolBlock("read", "c5", JSON.stringify({ path: "big.ts" }), numberedLines(25))]),
      () => {}
    );
    document.body.appendChild(view.root);
    expect((view.root.querySelector(".toolcard-line-badge") as HTMLElement).textContent).toBe("25 行");
    const preview = view.root.querySelector(".toolcard-read-preview") as HTMLElement;
    expect(preview).not.toBeNull();
    // 首行/尾行可见，中缝行不可见
    expect(preview.textContent).toContain("line-01");
    expect(preview.textContent).toContain("line-25");
    expect(preview.textContent).not.toContain("line-15");
    expect((view.root.querySelector(".toolcard-fold-toggle") as HTMLElement).textContent).toBe("展开剩余 9 行");
    // 展开：全量替换（中缝行上屏、展开钮自移除、预览行结构退役）
    (view.root.querySelector(".toolcard-fold-toggle") as HTMLElement).click();
    const full = view.root.querySelector(".toolcard-read-preview") as HTMLElement;
    expect(full.textContent).toContain("line-15");
    expect(view.root.querySelector(".toolcard-fold-toggle")).toBeNull();
    expect(full.querySelectorAll(".toolcard-preview-line").length).toBe(0);
  });

  it("read 折叠阈值边界：16 行全量 / 17 行折叠（首尾各 8 的端点口径）", () => {
    for (const [count, folded] of [
      [16, false],
      [17, true],
    ] as const) {
      const view = MessageView.fromUiMessage(
        asstMessage([toolBlock("read", `c-${count}`, JSON.stringify({ path: "b.ts" }), numberedLines(count))]),
        () => {}
      );
      document.body.appendChild(view.root);
      expect(view.root.querySelector(".toolcard-read-preview") !== null).toBe(folded);
      view.root.remove();
    }
  });

  it("edit：路径 + 行数徽标；输出侧行级 diff（-/+ 行着色类 + 行号列 + 标记）+ 原始输出佐证行", () => {
    const view = MessageView.fromUiMessage(
      asstMessage([
        toolBlock(
          "edit",
          "c6",
          JSON.stringify({ path: "src/a.ts", edits: [{ oldText: "x\ny", newText: "z\nw" }] }),
          "Successfully replaced 1 block(s) in src/a.ts."
        ),
      ]),
      () => {}
    );
    document.body.appendChild(view.root);
    expect((view.root.querySelector(".toolcard-path-chip") as HTMLElement).textContent).toBe("src/a.ts");
    expect((view.root.querySelector(".toolcard-line-badge") as HTMLElement).textContent).toBe("4 行");
    // diff 行：del 2 + add 2；行号列 1..4；标记与文本
    const rows = [...view.root.querySelectorAll(".toolcard-diff .diff-row")] as HTMLElement[];
    expect(rows.length).toBe(4);
    expect(rows.filter((r) => r.classList.contains("diff-del")).length).toBe(2);
    expect(rows.filter((r) => r.classList.contains("diff-add")).length).toBe(2);
    expect(rows.map((r) => (r.querySelector(".diff-line-number") as HTMLElement).textContent.trim())).toEqual([
      "1",
      "2",
      "3",
      "4",
    ]);
    expect(rows.map((r) => (r.querySelector(".diff-line-text") as HTMLElement).textContent)).toEqual([
      "- x",
      "- y",
      "+ z",
      "+ w",
    ]);
    // 原始输出佐证行（工具真实文本保留）
    expect((view.root.querySelector(".toolcard-result-note") as HTMLElement).textContent).toContain(
      "Successfully replaced 1 block(s)"
    );
  });

  it("write：content 全 + 行 diff（零 del 行）+ 行数徽标 + 佐证行", () => {
    const view = MessageView.fromUiMessage(
      asstMessage([
        toolBlock("write", "c7", JSON.stringify({ path: "new.ts", content: "a\nb\nc" }), "Successfully wrote to new.ts."),
      ]),
      () => {}
    );
    document.body.appendChild(view.root);
    expect((view.root.querySelector(".toolcard-line-badge") as HTMLElement).textContent).toBe("3 行");
    const rows = [...view.root.querySelectorAll(".toolcard-diff .diff-row")] as HTMLElement[];
    expect(rows.length).toBe(3);
    expect(rows.every((r) => r.classList.contains("diff-add"))).toBe(true);
    expect(rows.map((r) => (r.querySelector(".diff-line-text") as HTMLElement).textContent)).toEqual([
      "+ a",
      "+ b",
      "+ c",
    ]);
    expect((view.root.querySelector(".toolcard-result-note") as HTMLElement).textContent).toContain(
      "Successfully wrote to new.ts."
    );
  });

  it("diff 折叠阈值边界：40 行全量 / 41 行折叠（首 40 + 展开剩余 1 行；展开后行号续接）", () => {
    const makeEdit = (count: number): UiBlock =>
      toolBlock(
        "edit",
        `c-${count}`,
        JSON.stringify({ path: "e.ts", edits: [{ oldText: numberedLines(count), newText: "" }] }),
        "ok"
      );
    // 40 行：全量零折叠
    const full = MessageView.fromUiMessage(asstMessage([makeEdit(40)]), () => {});
    document.body.appendChild(full.root);
    expect(full.root.querySelectorAll(".toolcard-diff .diff-row").length).toBe(40);
    expect(full.root.querySelector(".toolcard-fold-toggle")).toBeNull();
    full.root.remove();
    // 41 行：首 40 + 展开钮；展开后 41 行且行号 41 续接
    const collapsed = MessageView.fromUiMessage(asstMessage([makeEdit(41)]), () => {});
    document.body.appendChild(collapsed.root);
    expect(collapsed.root.querySelectorAll(".toolcard-diff .diff-row").length).toBe(40);
    expect((collapsed.root.querySelector(".toolcard-fold-toggle") as HTMLElement).textContent).toBe("展开剩余 1 行");
    (collapsed.root.querySelector(".toolcard-fold-toggle") as HTMLElement).click();
    const rows = [...collapsed.root.querySelectorAll(".toolcard-diff .diff-row")] as HTMLElement[];
    expect(rows.length).toBe(41);
    expect((rows[40].querySelector(".diff-line-number") as HTMLElement).textContent.trim()).toBe("41");
    expect((rows[40].querySelector(".diff-line-text") as HTMLElement).textContent).toBe("- line-41");
  });

  it("search 族（grep）：pattern/path chip + 命中数徽标 + 通用输出域；「No matches found」命中 0", () => {
    const view = MessageView.fromUiMessage(
      asstMessage([
        toolBlock("grep", "c8", JSON.stringify({ pattern: "foo", path: "." }), "a.ts:1: foo\nb.ts:2: foo"),
      ]),
      () => {}
    );
    document.body.appendChild(view.root);
    const chips = [...view.root.querySelectorAll(".toolcard-path-chip")] as HTMLElement[];
    expect(chips.map((c) => c.textContent)).toEqual(["foo", "."]);
    expect((view.root.querySelector(".toolcard-line-badge") as HTMLElement).textContent).toBe("命中 2");
    expect((view.root.querySelector(".toolcard-output") as HTMLElement).textContent).toContain("a.ts:1: foo");
    expect(view.root.querySelector(".toolcard-diff")).toBeNull();
    // grep 零命中契约文本 → 命中 0（不把「No matches found」计作命中行）
    const empty = MessageView.fromUiMessage(
      asstMessage([toolBlock("grep", "c9", JSON.stringify({ pattern: "zzz" }), "No matches found")]),
      () => {}
    );
    document.body.appendChild(empty.root);
    expect((empty.root.querySelector(".toolcard-line-badge") as HTMLElement).textContent).toBe("命中 0");
  });
});

// ---------- ② 非法 args 兜底 ----------

describe("Issue #53 阶段二 ② 非法 args 兜底（JSON.parse 失败/非对象/未知工具 → 通用卡）", () => {
  it("非法 JSON：原始 args 直出（#47 通用形态零回归），零类型化 DOM", () => {
    const view = MessageView.fromUiMessage(asstMessage([toolBlock("read", "c1", "{oops", "l1\nl2")]), () => {});
    document.body.appendChild(view.root);
    expect((view.root.querySelector(".toolcard-args") as HTMLElement).textContent).toBe("{oops");
    expect((view.root.querySelector(".toolcard-output") as HTMLElement).textContent).toContain("l1");
    expect(view.root.querySelector(".toolcard-arg-chips")).toBeNull();
    expect(view.root.querySelector(".toolcard-read-preview")).toBeNull();
    expect(view.root.querySelector(".toolcard-diff")).toBeNull();
  });

  it("args 非对象（数组/标量）：bash 命令行不成立 → 通用卡 + 零 exit 徽标", () => {
    for (const args of ["[1,2]", '"text"', "42"]) {
      const view = MessageView.fromUiMessage(asstMessage([toolBlock("bash", "c2", args, "out", "success")]), () => {});
      document.body.appendChild(view.root);
      expect(view.root.querySelector(".toolcard-bash-cmdline")).toBeNull();
      expect(view.root.querySelector(".toolcard-exit")).toBeNull();
      expect((view.root.querySelector(".toolcard-args") as HTMLElement).textContent).toBe(args);
      view.root.remove();
    }
  });

  it("未知工具：不推测语义，一律通用卡（args 可解析也不类型化）", () => {
    const view = MessageView.fromUiMessage(
      asstMessage([toolBlock("customThing", "c3", JSON.stringify({ path: "x", content: "y" }), "done")]),
      () => {}
    );
    document.body.appendChild(view.root);
    expect((view.root.querySelector(".toolcard-args") as HTMLElement).textContent).toContain('"path":"x"');
    expect(view.root.querySelector(".toolcard-arg-chips")).toBeNull();
    expect(view.root.querySelector(".toolcard-diff")).toBeNull();
  });

  it("终态后迟到 args 增量不污染已定型 body（定型标记闸）", () => {
    const view = MessageView.fromUiMessage(asstMessage([toolBlock("read", "c4", '{"path":"a.ts"}', "l1")]), () => {});
    document.body.appendChild(view.root);
    view.toolcallDelta(0, '{"late":"delta"}');
    expect(view.root.querySelector(".toolcard-arg-chips")).not.toBeNull();
    expect((view.root.querySelector(".toolcard-path-chip") as HTMLElement).textContent).toBe("a.ts");
  });
});

// ---------- ③ 活动分组 ----------

describe("Issue #89 ③ 活动分组 →【#110 重锚】聚合 v2：连续 toolcall 块段 ≥2 折叠为一行组卡（任意工具名混排均聚）", () => {
  const readOk = (id: string, output = "ok"): UiBlock => toolBlock("read", id, JSON.stringify({ path: `${id}.ts` }), output);

  it("阈值边界：2 连续折叠 / 1 张不折叠（组头 chips「read × 2」+ 展开段；字面量 2/1 边界锚——常量漂移即红）", () => {
    // TASK-056（#89）重锚：旧断言 3 折/2 不折（阈值 3）→ 新口径 2 折/1 不折（阈值 2，人类
    // 观感「多个即聚」）；组头文案【#110 重锚】单名「read × N」→ 分布 chips（单工具收敛单 chip）
    // + 独立展开/收起切换段（.toolcard-group-toggle）。
    for (const [count, grouped] of [
      [2, true],
      [1, false],
    ] as const) {
      const view = MessageView.fromUiMessage(
        asstMessage(Array.from({ length: count }, (_, i) => readOk(`c-${count}-${i}`))),
        () => {}
      );
      document.body.appendChild(view.root);
      expect(view.root.querySelectorAll(".toolcard-group").length).toBe(grouped ? 1 : 0);
      if (grouped) {
        const chips = [...view.root.querySelectorAll(".toolcard-group-chip")].map((c) => c.textContent);
        expect(chips).toEqual(["read × 2"]);
        expect((view.root.querySelector(".toolcard-group-toggle") as HTMLElement).textContent).toBe("展开");
        expect((view.root.querySelector("details.toolcard-group") as HTMLDetailsElement).open).toBe(false);
        expect(view.root.querySelectorAll(".toolcard-group-body .blk-toolcall").length).toBe(2);
        // 折叠态：成员卡不裸露在消息体直层
        expect(view.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(0);
        expect(view.root.querySelectorAll(".message-body > .blk-toolcall-group").length).toBe(1);
      } else {
        expect(view.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(1);
      }
      view.root.remove();
    }
  });

  it("组卡展开/收起：details open 切换 + 展开段文案切换（#47 flex 同机制抑制原生 marker；chips 恒不随 open 变）", async () => {
    const view = MessageView.fromUiMessage(asstMessage([readOk("c1"), readOk("c2"), readOk("c3"), readOk("c4")]), () => {});
    document.body.appendChild(view.root);
    const details = view.root.querySelector("details.toolcard-group") as HTMLDetailsElement;
    const chips = () => [...view.root.querySelectorAll(".toolcard-group-chip")].map((c) => c.textContent);
    const toggle = view.root.querySelector(".toolcard-group-toggle") as HTMLElement;
    expect(chips()).toEqual(["read × 4"]); // 【#110 重锚】单名 label → chips（与 open 态解耦）
    expect(toggle.textContent).toBe("展开");
    details.open = true;
    await waitForDom(() => toggle.textContent === "收起", "组卡展开段文案");
    expect(chips()).toEqual(["read × 4"]); // 分布 chips 与 open 态解耦（#89 拆段语义保持）
    details.open = false;
    await waitForDom(() => toggle.textContent === "展开", "组卡收起段文案复位");
  });

  it("错误卡不折：段中断开（success 段长 <2 零折叠，错误卡个体直出）", () => {
    const view = MessageView.fromUiMessage(
      asstMessage([
        readOk("c1"),
        toolBlock("read", "c2", JSON.stringify({ path: "b.ts" }), "read failed", "error"),
        readOk("c3"),
      ]),
      () => {}
    );
    document.body.appendChild(view.root);
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(0);
    expect(view.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(3);
    const statusTexts = [...view.root.querySelectorAll(".message-body > .blk-toolcall .toolcard-status")].map(
      (el) => el.textContent
    );
    expect(statusTexts.some((t) => (t ?? "").includes("失败"))).toBe(true);
  });

  it("中止卡不折：aborted 段中断开", () => {
    const view = MessageView.fromUiMessage(
      asstMessage([readOk("c1"), toolBlock("read", "c2", JSON.stringify({ path: "b.ts" }), "", "aborted"), readOk("c3")]),
      () => {}
    );
    document.body.appendChild(view.root);
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(0);
    expect(view.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(3);
  });

  it("【#110 重锚】混合工具名段聚卡（read + grep + find + ls 交错 → 一张组卡 4 成员——#89 边界「混合不聚」被人类否决）", () => {
    // TASK-056（#89）重锚后【#110 再重锚】：#89 保守边界（同名段才聚）被 Issue #110 显式
    // 否决——人类「多次进行工具执行的时候均能够进行聚合（包括 shell 命令、python 等等）」；
    // v3 判据 = 连续 {toolcall, thinking} 块段（任意工具名混排；thinking 不再断段——#129），
    // 仅模型正文/错误/中止/展开断段。
    const view = MessageView.fromUiMessage(
      asstMessage([
        readOk("c1"),
        toolBlock("grep", "c2", JSON.stringify({ pattern: "x" }), "a:1: x"),
        toolBlock("find", "c3", JSON.stringify({ pattern: "*.ts" }), "a.ts"),
        toolBlock("ls", "c4", JSON.stringify({ path: "." }), "a.ts\nb.ts"),
      ]),
      () => {}
    );
    document.body.appendChild(view.root);
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(1); // 混排均聚（v2 判据）
    expect(view.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(0);
    expect(view.root.querySelectorAll(".toolcard-group-body .blk-toolcall").length).toBe(4);
    expect([...view.root.querySelectorAll(".toolcard-group-chip")].map((c) => c.textContent)).toEqual([
      "read × 1",
      "grep × 1",
      "find × 1",
      "ls × 1",
    ]);
    view.root.remove();
  });

  it("【#110 重锚】异名混排不断段：read×2 + bash + read×3 连续六卡一张组卡（原 bash 断段判据退役——同名判据被否决）", () => {
    // TASK-056（#89）重锚后【#110 再重锚】：原「bash 异名断段、两侧同名段独立计数」随
    // 同名判据退役——v2 下连续六卡（任意名）一张组卡；分布 chips 按名计数（read × 5 + bash × 1）。
    const view = MessageView.fromUiMessage(
      asstMessage([
        readOk("c1"),
        readOk("c2"),
        toolBlock("bash", "c3", JSON.stringify({ command: "ls" }), "out"),
        readOk("c4"),
        readOk("c5"),
        readOk("c6"),
      ]),
      () => {}
    );
    document.body.appendChild(view.root);
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(1); // 六卡一张（异名不断段）
    expect(view.root.querySelectorAll(".toolcard-group-body .blk-toolcall").length).toBe(6);
    expect([...view.root.querySelectorAll(".toolcard-group-chip")].map((c) => c.textContent)).toEqual([
      "read × 5",
      "bash × 1",
    ]);
    expect(view.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(0);
    view.root.remove();
  });

  it("用户手动展开卡不折：流式期展开的卡 finalize 后个体直出（展开粘滞标记采集）", async () => {
    const view = new MessageView("m1", "assistant", () => {});
    document.body.appendChild(view.root);
    view.toolcallStart(0, "c1", "read", JSON.stringify({ path: "a.ts" }), "");
    view.toolcallStart(1, "c2", "read", JSON.stringify({ path: "b.ts" }), "");
    view.toolcallStart(2, "c3", "read", JSON.stringify({ path: "c.ts" }), "");
    const detailsList = [...view.root.querySelectorAll("details.toolcard-details")] as HTMLDetailsElement[];
    expect(detailsList.length).toBe(3);
    // 探测监听（后注册：同事件按注册序同步执行——探测可见即实现监听已执行，零私有面窥探）
    let toggled = false;
    detailsList[1].addEventListener("toggle", () => {
      toggled = true;
    }, { once: true });
    detailsList[1].open = true;
    await waitForDom(() => toggled, "用户展开 toggle 事件");
    view.finalize(asstMessage([readOk("c1"), readOk("c2"), readOk("c3")]));
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(0);
    expect(view.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(3);
  });

  it("组内成员卡仍入 blocks 表：#D-04 迟到状态按 toolCallId 路由不因分组丢失", () => {
    const view = MessageView.fromUiMessage(asstMessage([readOk("c1"), readOk("c2"), readOk("c3")]), () => {});
    document.body.appendChild(view.root);
    view.toolcallStatus("c2", "success", "src/b.ts 摘要回填");
    const groupBody = view.root.querySelector(".toolcard-group-body") as HTMLElement;
    expect(groupBody.textContent).toContain("src/b.ts 摘要回填");
  });
});

// ---------- ④ 耗时显示 ----------

describe("Issue #53 阶段二 ④ 耗时显示（running 起 Date.now 计时 + 100ms 共乘流动 ticker；终态定格）", () => {
  let nowMs = 1_000_000;
  let dateSpy: ReturnType<typeof vi.spyOn> | undefined;

  beforeEach(() => {
    nowMs = 1_000_000;
    dateSpy = vi.spyOn(Date, "now").mockImplementation(() => nowMs);
  });

  afterEach(() => {
    dateSpy?.mockRestore();
  });

  it("running 起计时：100ms 共乘 ticker 注册粒度 + 帧外计时推进（0.6s → 1.0s）", () => {
    const view = new MessageView("m1", "assistant", () => {});
    document.body.appendChild(view.root);
    view.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "ls" }), "");
    const elapsedEl = view.root.querySelector(".toolcard-elapsed") as HTMLElement;
    expect(elapsedEl.textContent).toBe("0.0s");
    // 流动粒度 = 100ms（测试侧锚定字面量；#177 刷频契约漂移即红——500ms 阶跳回退即被
    // 本断言拦截）；共乘单源：单卡 = 恒 1 个 interval 注册（实例级×N 形态即红）
    expect(intervalQueue.length).toBe(1);
    expect(intervalQueue[0].delay).toBe(100);
    nowMs += 600;
    runTicks();
    expect(elapsedEl.textContent).toBe("0.6s");
    nowMs += 400;
    runTicks();
    expect(elapsedEl.textContent).toBe("1.0s");
    // 【#177 订阅生命周期卫生】终态化收尾（后续例的 ticker 停摆断言零跨例残留——
    // 模块级订阅集跨例持久，在计视图不终态化会持续入册）
    view.toolcallStatus("c1", "success", "done");
    expect(elapsedEl.textContent).toBe("1.0s"); // 终态定格（零新增断言语义——同值兑底）
  });

  it("终态定格：interval 清理 + 迟到 tick 幂等 + 跨终稿重建定格交接（1.5s 存活）", () => {
    const view = new MessageView("m1", "assistant", () => {});
    document.body.appendChild(view.root);
    view.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "ls" }), "");
    const liveHandle = intervalQueue[0].handle;
    nowMs += 1500;
    view.toolcallStatus("c1", "success", "done");
    // 定格 + interval 清理
    const streamingElapsed = view.root.querySelector(".toolcard-elapsed") as HTMLElement;
    expect(streamingElapsed.textContent).toBe("1.5s");
    expect(clearedHandles).toContain(liveHandle);
    // 已清 interval 的迟到 tick（防御演练）：文本不得变化
    runTicks();
    expect(streamingElapsed.textContent).toBe("1.5s");
    // 跨终稿定格交接：finalize 整体重建后仍显示 1.5s（宿主协议零改动下的唯一时源交接）
    view.finalize(asstMessage([toolBlock("bash", "c1", JSON.stringify({ command: "ls" }), "done", "success")]));
    const finalElapsed = view.root.querySelector(".toolcard-elapsed") as HTMLElement;
    expect(finalElapsed.textContent).toBe("1.5s");
    // 定格后零新增 interval
    const handlesAtFinalize = intervalQueue.length;
    nowMs += 5_000;
    runTicks();
    expect(finalElapsed.textContent).toBe("1.5s");
    expect(intervalQueue.length).toBe(handlesAtFinalize);
  });

  it("历史重放无流式前驱 → 零耗时显示（不杜撰时源）", () => {
    const view = MessageView.fromUiMessage(
      asstMessage([toolBlock("bash", "h1", JSON.stringify({ command: "ls" }), "out", "success")]),
      () => {}
    );
    document.body.appendChild(view.root);
    const elapsedEl = view.root.querySelector(".toolcard-elapsed") as HTMLElement;
    expect(elapsedEl.textContent).toBe("");
    // 构造即起表（流式默认态 running）→ 终稿 adoptTiming(无时源) 同步停表：注册/清表同帧配对，零悬挂
    expect(intervalQueue.length).toBe(1);
    expect(clearedHandles).toContain(intervalQueue[0].handle);
  });

  it("#D-04 时序：终稿先行（状态仍 running）→ 续表；迟到 success 定格真值", () => {
    const view = new MessageView("m1", "assistant", () => {});
    document.body.appendChild(view.root);
    view.toolcallStart(0, "c1", "read", JSON.stringify({ path: "a.ts" }), "");
    view.finalize(asstMessage([toolBlock("read", "c1", JSON.stringify({ path: "a.ts" }), "", "running")]));
    const finalElapsed = view.root.querySelector(".toolcard-elapsed") as HTMLElement;
    // 续表：计时起点 = 流式视图起点交接（非终稿重建点）
    expect(finalElapsed.textContent).toBe("0.0s");
    nowMs += 700;
    runTicks();
    expect(finalElapsed.textContent).toBe("0.7s");
    // 迟到 toolcall_status success → 定格
    nowMs += 300;
    view.toolcallStatus("c1", "success", undefined, "file body");
    expect(finalElapsed.textContent).toBe("1.0s");
    expect(clearedHandles.length).toBeGreaterThan(0);
  });
});

// ---------- ⑤ 性能红线（验收 5：类型化/分组不进流式热路径） ----------

describe("Issue #53 阶段二 ⑤ 性能红线（流式期恒通用骨架直写；类型化/分组仅终态一次性执行）", () => {
  it("流式期（toolcallStart/Delta + running 状态事件）零类型化 DOM、零分组；finalize 后一次性类型化", () => {
    const view = new MessageView("m1", "assistant", () => {});
    document.body.appendChild(view.root);
    view.toolcallStart(0, "c1", "read", '{"pa', "");
    view.toolcallDelta(0, 'th":"a.ts"}');
    view.toolcallStatus("c1", "running", undefined, "partial output");
    // 流式期：通用骨架文本直写（args 增量 + 输出增量），零类型化/零折叠结构
    expect((view.root.querySelector(".toolcard-args") as HTMLElement).textContent).toBe('{"path":"a.ts"}');
    expect((view.root.querySelector(".toolcard-output") as HTMLElement).textContent).toBe("partial output");
    expect(view.root.querySelector(".toolcard-arg-chips")).toBeNull();
    expect(view.root.querySelector(".toolcard-read-preview")).toBeNull();
    expect(view.root.querySelector(".toolcard-diff")).toBeNull();
    expect(view.root.querySelector(".toolcard-bash-cmdline")).toBeNull();
    expect(view.root.querySelector(".toolcard-group")).toBeNull();
    // 终态：一次性类型化（body 分派表 + 分组 pass 均在 finalize 执行）
    view.finalize(asstMessage([toolBlock("read", "c1", JSON.stringify({ path: "a.ts" }), "l1\nl2", "success")]));
    expect(view.root.querySelector(".toolcard-arg-chips")).not.toBeNull();
    expect((view.root.querySelector(".toolcard-path-chip") as HTMLElement).textContent).toBe("a.ts");
    // 类型化 body 无原始 JSON 输入域（read 形态：chip 行替代 raw args）
    expect(view.root.querySelector(".toolcard-args")).toBeNull();
  });

  it("流式期连续 3 卡零分组（分组仅在 finalize 后执行）；finalize 后成组", () => {
    const view = new MessageView("m1", "assistant", () => {});
    document.body.appendChild(view.root);
    for (let i = 0; i < 3; i++) {
      view.toolcallStart(i, `c${i}`, "read", JSON.stringify({ path: `a${i}.ts` }), "");
    }
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(0);
    view.finalize(
      asstMessage(
        Array.from({ length: 3 }, (_, i) => toolBlock("read", `c${i}`, JSON.stringify({ path: `a${i}.ts` }), "ok"))
      )
    );
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(1);
  });
});

// ---------- ⑥ CSS 契约（静态源断言；jsdom 无布局引擎，#D-10 同口径） ----------

describe("Issue #53 阶段二 ⑥ CSS 契约（阶段二新增段）", () => {
  const css = read("webview/styles/styles.css");

  it("diff 着色走 --sd-diff-* token（阶段一铺路 token 进入消费态；去着色变异红点锚）", () => {
    const addRule = cssRule(css, ".diff-add");
    const delRule = cssRule(css, ".diff-del");
    expect(addRule).not.toBe("");
    expect(delRule).not.toBe("");
    expect(addRule).toMatch(/background:\s*var\(--sd-diff-add-bg\)/);
    expect(addRule).toMatch(/color:\s*var\(--sd-diff-add-fg\)/);
    expect(delRule).toMatch(/background:\s*var\(--sd-diff-del-bg\)/);
    expect(delRule).toMatch(/color:\s*var\(--sd-diff-del-fg\)/);
  });

  it("阶段二新增段零裸色值、零 --vscode- 直引（token 收敛层纪律延续）", () => {
    const section = css.slice(css.indexOf("工具卡类型化渲染 + 活动分组 + 耗时显示（Issue #53 阶段二）"));
    expect(section).not.toBe("");
    expect(section).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(section).not.toMatch(/--vscode-/);
  });

  it("组卡头部 flex 抑制原生 disclosure marker（#47 toolcard-head 同机制）+ elapsed 空态零占位", () => {
    const groupHead = cssRule(css, ".toolcard-group-head");
    expect(groupHead).toMatch(/display:\s*flex/);
    expect(groupHead).toMatch(/align-items:\s*center/);
    expect(cssRule(css, ".toolcard-elapsed:empty")).toMatch(/display:\s*none/);
  });

  it("exit 徽标零 color 声明（色由既有 .status-success/.status-error 规则承担，零级联覆盖）", () => {
    const exitRule = cssRule(css, ".toolcard-exit");
    expect(exitRule).not.toBe("");
    expect(exitRule).not.toMatch(/color\s*:/);
    // bash 失败标线走 --sd-error token
    expect(cssRule(css, ".toolcard-bash-output-failed")).toMatch(/border-left:\s*2px solid var\(--sd-error\)/);
  });

  it("折叠展开钮 + read 预览行规则齐备（折叠/展开交互样式载体）", () => {
    const toggle = cssRule(css, ".toolcard-fold-toggle");
    expect(toggle).not.toBe("");
    expect(toggle).toMatch(/cursor:\s*pointer/);
    expect(cssRule(css, ".toolcard-read-preview .toolcard-preview-line")).not.toBe("");
    expect(cssRule(css, ".toolcard-diff")).toMatch(/font-family:\s*var\(--sd-font-mono\)/);
  });
});
