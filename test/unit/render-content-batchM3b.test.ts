// 批 M3b 渲染内容面单测（Issue #149/#150/#154/#155——webview/render/messages.ts 消费面）。
// 断言面（Issue 正文为权威——无 token 公共 GET 复核全文在案）：
//   #149 完成态权威比对零重放：一致路径零 DOM 变更（mutation 断言——除 Issue 明示的
//     「流式游标清除」记录外零 mutation）；不一致路径正确重放（末 token 差异夹具）；
//     trim 归一比对；closesFence 尾段降格 pending 恢复上色（#147 定时器复用）；工具卡
//     全字段匹配收养 + 聚合分组同构保持 + 计时面保留；已 finalize 二次终稿恒重放。
//   #150 流式布局稳定与入场动效：稳定段提交块 data-lines + --sd-lines 占位 + md-reveal
//     入场类；【批 K/#173 重锚】尾段容器级 ::after 行数占位退役（换行数代理与实渲染内容
//     双重计入 = 跟随视口振荡源）——收紧语义 = 尾段实渲染内容自持高度；CSS 源断言
//     （reveal 动画 80–120ms 单一缓动 + data-lines min-height + 尾段占位规则退役）。
//   #154 工具卡输出富渲染：未知工具输出 markdown 全管线（表格/代码高亮，流中 defer）；
//     bash 原始终端语义不破坏；已知工具原始输出语义保持；复制钮语义保持。
//   #155 工具卡卡顿诚实标记：30s 无输出 stalled 态（label 无响应 + 降调类）；新输出到达
//     自清回 running；终态零 stalled 面；计时器卫生（finalize 后零悬挂 interval）。
// P-18 判据锚定：30s/200ms 均测试侧独立字面量（TEST_EXPECTED_*）；被测常量仅驱动行为
//   （【批 M/#177 重锚】计时驱动步长 500 → 100——#177 流动化，stalled 判据 30_000 零变化）。
// P-10 变异自证（/tmp 副本演练，留痕任务单 TASK-077 §3）。

// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MessageView } from "../../webview/render/messages";
import type { UiBlock, UiMessage } from "../../src/panel/messages";

// ---------- P-18 测试侧独立锚定值（不 import 被测常量作判据） ----------
const TEST_EXPECTED_STALLED_MS = 30_000;
const TEST_EXPECTED_HIGHLIGHT_FLUSH_MS = 200;
/** 【批 M/#177 重锚】计时驱动步长 = 流动刷新粒度 100（原 500ms 阶跳随 #177 退役；
 *  驱动面字面——stalled 判据 30_000 语义零变化）。 */
const TEST_EXPECTED_ELAPSED_TICK_MS = 100;

function mountAssistant(): MessageView {
  const view = new MessageView("msg-1", "assistant", () => {});
  document.body.appendChild(view.root);
  return view;
}

const mdText = (view: MessageView): string =>
  [...view.root.querySelectorAll(".blk-text .md")].map((el) => el.textContent ?? "").join("\u0000");

/** 完成块流式文本（boundary 落定形态——空行分段）。 */
const FINAL_TEXT = "para one\n\npara two\n\n";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.replaceChildren();
});

function asstMessage(blocks: UiBlock[], id = "msg-1"): UiMessage {
  return { id, role: "assistant", blocks, timestamp: 1_770_000_000_000 };
}

describe("Issue #149：完成态权威比对零重放（一致收养 / 不一致重放）", () => {
  it("① 一致路径零 DOM 变更（除 Issue 明示的流式游标清除外零 mutation）——收尾零闪烁", () => {
    const view = mountAssistant();
    view.textDelta(0, FINAL_TEXT);
    vi.advanceTimersByTime(50); // 帧冲刷 + 尾段渲染落地
    expect(mdText(view)).toContain("para two");
    const bodyEl = view.root.querySelector(".message-body") as HTMLElement;
    const parasBefore = [...bodyEl.querySelectorAll(".md p")];
    const textBefore = mdText(view);
    const mutations: MutationRecord[] = [];
    const observer = new MutationObserver((records) => mutations.push(...records));
    observer.observe(bodyEl, { childList: true, subtree: true, characterData: true, attributes: true });
    view.finalize(asstMessage([{ type: "text", text: FINAL_TEXT }]));
    // 一致路径零重渲染：零 childList（除 Issue 明示的流式游标/pulse 清除）+ 零 characterData +
    // 零内容属性变更（尾段占位清场 = Issue「清除 pending 标记」面，data-tail-lines/--sd-tail-lines）
    const sanctioned = (r: MutationRecord): boolean => {
      if (r.type === "childList") {
        return [...r.removedNodes].some(
          (n) =>
            n instanceof HTMLElement &&
            (n.classList.contains("stream-cursor") || n.classList.contains("stream-pulse-dots"))
        );
      }
      if (r.type === "attributes") {
        return (
          r.target instanceof HTMLElement &&
          r.target.classList.contains("md") &&
          (r.attributeName === "data-tail-lines" || r.attributeName === "style")
        );
      }
      return false;
    };
    expect(mutations.filter((r) => !sanctioned(r))).toEqual([]);
    // 内容零重排：段落节点同一性 + 文本不变（重放会重建节点/重写文本）
    expect([...bodyEl.querySelectorAll(".md p")]).toEqual(parasBefore);
    expect(mdText(view)).toBe(textBefore);
    // 收尾动作：时间戳切权威值（finalize 既有语义）
    expect(view.root.querySelector(".message-time")?.textContent).not.toBe("");
    observer.disconnect();
  });

  it("② 不一致路径正确重放：夹具构造末 token 差异 → 权威终稿全量重排", () => {
    const view = mountAssistant();
    view.textDelta(0, FINAL_TEXT);
    vi.advanceTimersByTime(50);
    view.finalize(asstMessage([{ type: "text", text: "para one\n\npara two CHANGED\n\n" }]));
    expect(mdText(view)).toContain("para two CHANGED");
    expect(mdText(view)).not.toContain("para two\n\npara two CHANGED"); // 非叠加（重放非追加）
  });

  it("② 比对失败安全降级：流式块数与终稿块数不一致 → 整体重放", () => {
    const view = mountAssistant();
    view.textDelta(0, FINAL_TEXT);
    vi.advanceTimersByTime(50);
    view.finalize(asstMessage([{ type: "text", text: FINAL_TEXT }, { type: "text", text: "second" }]));
    expect(mdText(view)).toContain("second"); // 重放路径覆盖全部块
  });

  it("③ trim 归一比对：流式累计尾随空白差异不触发重放（零重放口径放宽至归一面）", () => {
    const view = mountAssistant();
    view.textDelta(0, "para one\n\npara two");
    vi.advanceTimersByTime(50);
    const bodyEl = view.root.querySelector(".message-body") as HTMLElement;
    const stable = bodyEl.querySelector(".md p");
    view.finalize(asstMessage([{ type: "text", text: "para one\n\npara two  " }]));
    // 收养路径：原 <p> 节点引用保持（重放会重建节点）
    expect(bodyEl.querySelector(".md p")).toBe(stable);
  });

  it("③ closesFence 尾段收养：降格 pending 代码块恢复上色签名 → 独立定时器一次性上色", () => {
    const view = mountAssistant();
    view.textDelta(0, "```js\nconst a = 1;\n");
    vi.advanceTimersByTime(50);
    const pre = view.root.querySelector("pre.code-block") as HTMLElement;
    expect(pre.getAttribute("data-code-sig")).toBeNull(); // 流中降格（#147 联动）
    view.finalize(asstMessage([{ type: "text", text: "```js\nconst a = 1;\n" }]));
    // 收养收尾：签名恢复 + 尾段占位清场
    const adopted = view.root.querySelector("pre.code-block") as HTMLElement;
    expect(adopted.getAttribute("data-code-sig")).not.toBeNull();
    const mdEl = view.root.querySelector(".md") as HTMLElement;
    expect(mdEl.hasAttribute("data-tail-lines")).toBe(false);
    vi.advanceTimersByTime(TEST_EXPECTED_HIGHLIGHT_FLUSH_MS);
    expect(mdText(view)).toContain("const a = 1;");
    // 上色完成：pending 形态摘除（原位替换为已高亮形态）
    expect(view.root.querySelector("pre.code-block[data-code-block-pending]")).toBeNull();
    expect(view.root.querySelector("pre.code-block code span")).not.toBeNull(); // hljs 已上色
  });

  it("④ 工具卡全字段匹配收养 + 聚合分组同构保持（收养路径零分叉）", () => {
    let nowMs = 1_000_000;
    const dateSpy = vi.spyOn(Date, "now").mockImplementation(() => nowMs);
    try {
      const view = mountAssistant();
      const args1 = JSON.stringify({ command: "npm test" });
      const args2 = JSON.stringify({ path: "a.ts" });
      view.toolcallStart(0, "c1", "bash", args1, "");
      view.toolcallStart(1, "c2", "read", args2, "");
      nowMs += 700;
      view.toolcallStatus("c1", "success", "npm test", "ok1", false);
      nowMs += 500;
      view.toolcallStatus("c2", "success", "读 a.ts", "ok2", false);
      // 收养判别哨兵：流式视图根节点上打标（重放会重建根节点 → 标记丢失）
      const cardRoots = [...view.root.querySelectorAll(".blk-toolcall")];
      cardRoots[0]?.setAttribute("data-adopt-probe", "c1");
      cardRoots[1]?.setAttribute("data-adopt-probe", "c2");
      view.finalize(
        asstMessage([
          { type: "toolcall", id: "c1", tool: "bash", args: args1, summary: "npm test", status: "success", output: "ok1", outputTruncated: false },
          { type: "toolcall", id: "c2", tool: "read", args: args2, summary: "读 a.ts", status: "success", output: "ok2", outputTruncated: false },
        ])
      );
      // 聚合同构：连续 ≥2 成功卡折叠组卡（收养路径聚合语义保持——零分叉）
      expect(view.root.querySelector("details.toolcard-group")).not.toBeNull();
      // 计时面保留：收养视图自带计时（0.7 + 1.2 = 1.9s——收养不丢失流式计时）
      expect((view.root.querySelector(".toolcard-group-elapsed") as HTMLElement).textContent).toBe("1.9s");
      // 同节点收养：哨兵标记在位（视图根零重建）
      const after = [...view.root.querySelectorAll("[data-adopt-probe]")];
      expect(after.map((el) => el.getAttribute("data-adopt-probe"))).toEqual(["c1", "c2"]);
    } finally {
      dateSpy.mockRestore();
    }
  });

  it("④ 工具卡字段不一致 → 整体重放（末 token 输出差异夹具）", () => {
    const view = mountAssistant();
    const args = JSON.stringify({ command: "npm test" });
    view.toolcallStart(0, "c1", "bash", args, "");
    view.toolcallStatus("c1", "success", "npm test", "partial out", false);
    view.toolcallStart(1, "c2", "read", JSON.stringify({ path: "a.ts" }), "");
    view.toolcallStatus("c2", "success", "读 a.ts", "ok2", false);
    view.finalize(
      asstMessage([
        { type: "toolcall", id: "c1", tool: "bash", args, summary: "npm test", status: "success", output: "DIFFERENT final output", outputTruncated: false },
        { type: "toolcall", id: "c2", tool: "read", args: JSON.stringify({ path: "a.ts" }), summary: "读 a.ts", status: "success", output: "ok2", outputTruncated: false },
      ])
    );
    // 重放路径：权威输出在位
    expect((view.root.textContent ?? "")).toContain("DIFFERENT final output");
  });

  it("⑤ 已 finalize 的二次终稿恒重放（幂等键 = 同 id 重复 final）", () => {
    const view = mountAssistant();
    view.textDelta(0, FINAL_TEXT);
    vi.advanceTimersByTime(50);
    view.finalize(asstMessage([{ type: "text", text: FINAL_TEXT }]));
    const stable = view.root.querySelector(".md p");
    view.finalize(asstMessage([{ type: "text", text: "replayed final\n\n" }]));
    expect(mdText(view)).toContain("replayed final");
    expect(view.root.querySelector(".md p")).not.toBe(stable); // 二次终稿重放重建
  });

  it("⑥ thinking 收养：label 切「思考过程」+ snippet 摘要（内容零重排）", () => {
    const view = mountAssistant();
    view.thinkingDelta(0, "first line of thought\n\n");
    vi.advanceTimersByTime(50);
    const pre = view.root.querySelector(".thinking-text") as HTMLElement;
    view.finalize(asstMessage([{ type: "thinking", text: "first line of thought\n\n" }]));
    expect(pre.textContent).toContain("first line of thought"); // 同节点保义
    // 【批 M4/#163/#164 重锚】流式收养 = 完成定格词形「思考了 N 秒」（时源 = 流式视图起表；
    // 历史重放无时源回退「思考过程」——messages-visual ③ 锚定该形态）。
    expect((view.root.querySelector(".thinking-label") as HTMLElement).textContent).toMatch(/^思考了 \d+ 秒$/);
    expect((view.root.querySelector(".thinking-snippet") as HTMLElement).textContent).toContain("first line");
  });
});

describe("Issue #150：流式布局稳定（行数占位 + reveal 入场 + reduced-motion）", () => {
  it("① 稳定段提交块行数占位：data-lines + --sd-lines 承载（表格行×2 / 列表项数 / 段落行数）", () => {
    const view = mountAssistant();
    view.textDelta(0, "para line\n\n- one\n- two\n\n| h1 | h2 |\n|---|---|\n| a | b |\n\n");
    vi.advanceTimersByTime(50);
    const mdEl = view.root.querySelector(".md") as HTMLElement;
    const para = mdEl.querySelector("p") as HTMLElement;
    const table = mdEl.querySelector("table") as HTMLElement;
    const list = mdEl.querySelector("ul") as HTMLElement;
    expect(para.getAttribute("data-lines")).toBe("1");
    expect(table.getAttribute("data-lines")).toBe("4"); // 表头+数据行 = 2 行 ×2 近似
    expect(list.getAttribute("data-lines")).toBe("2"); // 项数
    for (const el of [para, table, list]) {
      expect(el.style.getPropertyValue("--sd-lines")).toBe(el.getAttribute("data-lines"));
      expect(el.classList.contains("md-reveal")).toBe(true); // 入场类
    }
  });

  it("① 【批 K/#173 重锚】尾段行数占位退役：流式全程零 data-tail-lines/--sd-tail-lines 承载（换行数代理与实渲染内容双重计入 = 跟随视口振荡源）；收养/全量重排零清场面", () => {
    const view = mountAssistant();
    view.textDelta(0, "para\n\ntail line1\ntail line2");
    vi.advanceTimersByTime(50);
    const mdEl = view.root.querySelector(".md") as HTMLElement;
    // 退役断言：尾段实渲染内容自持高度（子节点在位 = 真实高度承载），容器级占位零承载
    expect(mdEl.hasAttribute("data-tail-lines")).toBe(false);
    expect(mdEl.style.getPropertyValue("--sd-tail-lines")).toBe("");
    expect(mdEl.children.length).toBeGreaterThan(0); // 尾段实渲染在位（自持高度面）
    view.finalize(asstMessage([{ type: "text", text: "para\n\ntail line1\ntail line2" }]));
    expect(mdEl.hasAttribute("data-tail-lines")).toBe(false); // 收养清场面随机制退役收敛
    expect(mdEl.style.getPropertyValue("--sd-tail-lines")).toBe("");
  });

  it("② CSS 源断言：reveal 动画 80–120ms 单一缓动 + data-lines min-height + reduced-motion 零动效", () => {
    // CSS 静态源断言（visual-motion.test.ts 同族口径——jsdom 无动画引擎，源面锚定）
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const css = require("fs").readFileSync("webview/styles/styles.css", "utf8") as string;
    // 【批 M4/#156/#157/#160 重锚】时长收敛 token（:root 100ms 零漂移锚）+ 正向包裹（reduce 块
    // 退役——门控 = 包裹缺位）+ 词分区错峰参数面（animation-delay 携 --sd-reveal-delay +
    // backwards 填充——延迟期间起始态生效）。
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: no-preference\) \{\s*\n\s*\.md-reveal \{\s*\n\s*animation: sd-md-reveal var\(--sd-motion-reveal-duration\) var\(--sd-ease-out\) backwards;\s*\n\s*animation-delay: var\(--sd-reveal-delay, 0ms\);/,
    );
    expect(css).toMatch(/--sd-motion-reveal-duration:\s*100ms/);
    expect(css).toMatch(/@keyframes sd-md-reveal/);
    expect(css).toMatch(/\.md > \[data-lines\] \{\s*min-height: calc\(var\(--sd-lines, 1\) \* var\(--sd-line-height-body\) \* 1em\);/);
    // 【批 K/#173 重锚】尾段容器级 ::after 占位规则退役（换行数代理 ≠ 视觉高度 + 双重计入）
    // ——判据域 = 剥注释可执行规则（退役注记在案、可执行面零残留）
    const cssExec = css.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(cssExec).not.toMatch(/\.md\[data-tail-lines\]::after/);
    expect(cssExec).not.toMatch(/--sd-tail-lines/);
  });

  it("③ 动效不进帧预算：commitStable 零 rAF/定时器调度（纯 CSS 动画——源面结构断言）", () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const src = require("fs").readFileSync("webview/render/messages.ts", "utf8") as string;
    const body = src.slice(src.indexOf("commitStable(chunk: string): void {"), src.indexOf("renderTailText(tail: string"));
    expect(body).not.toMatch(/requestAnimationFrame|setTimeout|setInterval/); // 占位/入场零 JS 节拍
  });
});

describe("Issue #154：工具卡输出富渲染（markdown 全管线，流中 defer）", () => {
  function toolBlock(tool: string, args: string, output: string, summary = "", status = "success"): UiBlock {
    return { type: "toolcall", id: "c1", tool, args, summary, status: status as never, output, outputTruncated: false };
  }

  it("① 未知工具输出 markdown 全管线：表格渲染 + 代码块沿 #147 签名 defer 上色（流中 defer → 终态收养定型）", () => {
    const output = "| 命令 | 说明 |\n|---|---|\n| ls | 列目录 |\n\n```js\nconst x = 1;\n```";
    const view = mountAssistant();
    view.toolcallStart(0, "c1", "report", "{}", "");
    view.toolcallStatus("c1", "running", undefined, "partial", false);
    // 流中 defer：running 态保持通用骨架直写（无富渲染）
    expect(view.root.querySelector(".toolcard-output-md")).toBeNull();
    view.toolcallStatus("c1", "success", undefined, output, false);
    // 终态事件先行 + 终稿收养（真实流式时序）：body 定型为富渲染（rebuildBody 终态一次性）
    view.finalize(asstMessage([toolBlock("report", "{}", output)]));
    const rich = view.root.querySelector(".toolcard-output-md") as HTMLElement;
    expect(rich, "终态富渲染").not.toBeNull();
    expect(rich.querySelectorAll("table").length).toBe(1);
    const pre = rich.querySelector("pre.code-block") as HTMLElement;
    expect(pre.getAttribute("data-code-sig")).not.toBeNull(); // defer 形态（pending+签名）
    vi.advanceTimersByTime(TEST_EXPECTED_HIGHLIGHT_FLUSH_MS);
    expect(view.root.querySelector("pre.code-block[data-code-block-pending]")).toBeNull(); // 完成上色
    // 复制全量语义保持：非截断卡零复制钮（既有语义）
    expect(view.root.querySelector(".toolcard-copy")?.hasAttribute("hidden")).toBe(true);
  });

  it("② bash 原始终端语义不破坏：输出域纯文本 pre（markdown 记号零解释）", () => {
    const output = "# 这不是标题\n*这不是斜体*\n$ echo done\nCommand exited with code 0";
    const args = JSON.stringify({ command: "x" });
    const view = mountAssistant();
    view.toolcallStart(0, "c1", "bash", args, "");
    view.toolcallStatus("c1", "success", undefined, output, false);
    view.finalize(asstMessage([toolBlock("bash", args, output)]));
    expect(view.root.querySelector(".toolcard-output-md")).toBeNull();
    const bashOut = view.root.querySelector(".toolcard-bash-output") as HTMLElement;
    expect(bashOut.textContent).toContain("# 这不是标题");
    expect(bashOut.querySelectorAll("h1, em, table").length).toBe(0); // 原始语义
  });

  it("③ 已知工具类型化形态保持：read 输出仍走预览折叠（无 markdown 化）", () => {
    const args = JSON.stringify({ path: "a.ts" });
    const output = Array.from({ length: 40 }, (_, i) => `line ${i}`).join("\n");
    const view = mountAssistant();
    view.toolcallStart(0, "c1", "read", args, "");
    view.toolcallStatus("c1", "success", undefined, output, false);
    view.finalize(asstMessage([toolBlock("read", args, output)]));
    expect(view.root.querySelector(".toolcard-read-preview")).not.toBeNull(); // 既有折叠路径
    expect(view.root.querySelector(".toolcard-output-md")).toBeNull();
  });

  it("④ 大输出截断 + 复制全量语义：未知工具截断卡复制钮在位（尾部折叠语义零变化）", () => {
    const view = mountAssistant();
    view.toolcallStart(0, "c1", "report", "{}", "");
    view.toolcallStatus("c1", "success", undefined, "big output", true);
    view.finalize(asstMessage([{ type: "toolcall", id: "c1", tool: "report", args: "{}", summary: "", status: "success", output: "big output", outputTruncated: true }]));
    expect(view.root.querySelector(".toolcard-output-md")).not.toBeNull();
    const copyBtn = view.root.querySelector(".toolcard-copy") as HTMLElement;
    expect(copyBtn.hasAttribute("hidden")).toBe(false); // 截断卡显示复制钮（语义保持）
  });
});

describe("Issue #155：工具卡卡顿诚实标记（30s stalled / 恢复自清 / 计时器卫生）", () => {
  it("① 30s 无输出 → stalled 态（文案「无响应」+ 降调类 + 静态警示图标）", () => {
    const view = mountAssistant();
    view.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "long" }), "");
    vi.advanceTimersByTime(TEST_EXPECTED_ELAPSED_TICK_MS * 20); // 2s——正常运行态（100ms 拍×20）
    const statusEl = view.root.querySelector(".toolcard-status") as HTMLElement;
    expect(statusEl.textContent).toContain("进行中");
    expect(statusEl.classList.contains("toolcard-status-stalled")).toBe(false);
    vi.advanceTimersByTime(TEST_EXPECTED_STALLED_MS); // 30s 无输出
    const stalledEl = view.root.querySelector(".toolcard-status") as HTMLElement;
    expect(stalledEl.textContent).toContain("无响应");
    expect(stalledEl.classList.contains("toolcard-status-stalled")).toBe(true);
    expect(stalledEl.querySelector("svg")).not.toBeNull(); // 静态警示图标（旋转盘撤场）
  });

  it("② 恢复自清：任一新输出到达自动回 running 态", () => {
    const view = mountAssistant();
    view.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "long" }), "");
    vi.advanceTimersByTime(TEST_EXPECTED_STALLED_MS + TEST_EXPECTED_ELAPSED_TICK_MS);
    expect((view.root.querySelector(".toolcard-status") as HTMLElement).textContent).toContain("无响应");
    view.toolcallStatus("c1", "running", undefined, "partial output arrived", false);
    const statusEl = view.root.querySelector(".toolcard-status") as HTMLElement;
    expect(statusEl.textContent).toContain("进行中");
    expect(statusEl.classList.contains("toolcard-status-stalled")).toBe(false);
  });

  it("③ 状态机兼容：stalled 为 running 子态——status 面不变，终态零 stalled 面", () => {
    const view = mountAssistant();
    view.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "x" }), "");
    vi.advanceTimersByTime(TEST_EXPECTED_STALLED_MS);
    expect((view.root.querySelector(".toolcard-status") as HTMLElement).classList.contains("status-running")).toBe(true); // 子态不换档
    view.toolcallStatus("c1", "success", undefined, "done", false);
    const statusEl = view.root.querySelector(".toolcard-status") as HTMLElement;
    expect(statusEl.textContent).toContain("成功");
    expect(statusEl.classList.contains("toolcard-status-stalled")).toBe(false);
    // 终态后 40s 零 stalled 复现
    vi.advanceTimersByTime(TEST_EXPECTED_STALLED_MS + 10_000);
    expect((view.root.querySelector(".toolcard-status") as HTMLElement).textContent).toContain("成功");
  });

  it("④ 计时器卫生：终稿 finalize 后零悬挂 interval（句柄计数断言）", () => {
    const view = mountAssistant();
    view.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "x" }), "");
    view.toolcallStatus("c1", "success", undefined, "done", false);
    view.finalize(asstMessage([{ type: "toolcall", id: "c1", tool: "bash", args: JSON.stringify({ command: "x" }), summary: "", status: "success", output: "done", outputTruncated: false }]));
    // 终态定格停摆：无代码块输出的卡零悬挂定时器（elapsed interval 停 + stalled 共乘面零残留）
    expect(vi.getTimerCount()).toBe(0);
  });
});
