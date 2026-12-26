// 流式文本增量渲染器单测（Issue #146/#148，批 M3a）：稳定前缀+尾段增量 + 三档自适应节流 +
// 隐藏跳过强刷 + 三级降级链。
// 双层断言面：
//   A 层（基座直测，webview/render/streamText.ts）：注入式宿主（recording host + 可注入故障）
//     ——commitStable/renderTailText 调用契约、三档调度粒度、隐藏跳过/显形强刷、降级链
//     三档注入故障（#148 验收 1：增量炸→全量成功；全量炸→纯文本成功——in-suite 注入非变异）、
//     单帧重析量与累计长度无关（lastTailChars 结构代理，#39 口径）；
//   B 层（MessageView 真链路）：稳定前缀零重排（MutationObserver 计数）、半截围栏形态稳定
//     （合成闭合 ```/~~~）、尾段状态保持（details 展开态 + 代码块滚动位置回放）、thinking
//     同构消费面（实例族：纯文本钩子）。
// P-18 判据锚定：TEST_EXPECTED_* 测试侧独立字面量（Issue #146 正文三档 8192/32768/50/100）；
// 被测 TEXT_RENDER_* 常量零 import（判据/驱动分离——R-40 恒绿盲区口径）。
// P-10 变异自证（/tmp 副本演练，留痕任务单 TASK-076 §3）：
//   变异 ①「档位阈值上调」（8192→16384）→ ③ 阈值端点红；变异 ②「降档回跳退役」（单向粘滞
//   撤除）→ ⑥ 粘滞断言红；变异 ③「隐藏跳过撤除」→ ④ 显形前已渲染红；还原全绿。

// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MessageView } from "../../webview/render/messages";
import { StreamTextRenderer, type StreamTextHost } from "../../webview/render/streamText";
import type { UiMessage } from "../../src/panel/messages";

// ---------- P-18 测试侧独立锚定值（Issue #146 正文三档；不 import 被测常量） ----------
const TEST_EXPECTED_TIER1_RAF_LIMIT = 8192;
const TEST_EXPECTED_TIER2_LIMIT = 32768;
const TEST_EXPECTED_TIER2_THROTTLE_MS = 50;
const TEST_EXPECTED_TIER3_THROTTLE_MS = 100;

type FrameCallback = (t: number) => void;
interface TimerCallbackEntry {
  handle: number;
  cb: () => void;
  at: number;
}
interface FrameEntry {
  handle: number;
  cb: FrameCallback;
}

let frameQueue: FrameEntry[] = [];
let timerQueue: TimerCallbackEntry[] = [];
let cancelled = new Set<number>();
let nextHandle = 0;
let now = 0;
const realSetTimeout = window.setTimeout;
const realClearTimeout = window.clearTimeout;
const realHidden = Object.getOwnPropertyDescriptor(Document.prototype, "hidden");

function flushFrame(): void {
  const pending = frameQueue;
  frameQueue = [];
  for (const f of pending) if (!cancelled.has(f.handle)) f.cb(now);
}

function advance(ms: number): void {
  const target = now + ms;
  for (;;) {
    let due: TimerCallbackEntry | null = null;
    for (const t of timerQueue) {
      if (cancelled.has(t.handle)) continue;
      if (t.at <= target && (due === null || t.at < due.at)) due = t;
    }
    if (due === null) break;
    now = due.at;
    timerQueue = timerQueue.filter((t) => t !== due);
    due.cb();
  }
  now = target;
}

function setHidden(hidden: boolean): void {
  Object.defineProperty(document, "hidden", { value: hidden, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
}

/** 注入式宿主：调用记录 + 可注入故障（#148 三档故障注入面）。 */
class RecordingHost implements StreamTextHost {
  commits: string[] = [];
  tails: { text: string; closesFence: boolean }[] = [];
  fulls: string[] = [];
  plains: string[] = [];
  failCommit: Error | null = null;
  failFull: Error | null = null;
  commitStable(chunk: string): void {
    if (this.failCommit) throw this.failCommit;
    this.commits.push(chunk);
  }
  renderTailText(tail: string, closesFence: boolean): void {
    if (this.failCommit) throw this.failCommit;
    this.tails.push({ text: tail, closesFence });
  }
  renderFullFallback(text: string): void {
    if (this.failFull) throw this.failFull;
    this.fulls.push(text);
  }
  renderPlainText(text: string): void {
    this.plains.push(text);
  }
}

function mountRenderer(host: RecordingHost): StreamTextRenderer {
  return new StreamTextRenderer(host);
}

beforeEach(() => {
  frameQueue = [];
  timerQueue = [];
  cancelled = new Set();
  nextHandle = 0;
  now = 0;
  window.requestAnimationFrame = (cb: FrameCallback): number => {
    const handle = ++nextHandle;
    frameQueue.push({ handle, cb });
    return handle;
  };
  window.cancelAnimationFrame = (handle: number): void => {
    cancelled.add(handle);
  };
  const timerShim = (cb: () => void, delay?: number): number => {
    const handle = ++nextHandle;
    timerQueue.push({ handle, cb, at: now + (delay ?? 0) });
    return handle;
  };
  window.setTimeout = timerShim as unknown as typeof window.setTimeout;
  window.clearTimeout = ((handle?: number): void => {
    if (handle !== undefined) cancelled.add(handle);
  }) as unknown as typeof window.clearTimeout;
  if (!document.hidden) {
    // jsdom 默认可见（vitest pretendToBeVisual）；防御性归位
    Object.defineProperty(document, "hidden", { value: false, configurable: true });
  }
});

afterEach(() => {
  window.setTimeout = realSetTimeout;
  window.clearTimeout = realClearTimeout;
  // 先摘实例自有 hidden 覆盖（setHidden 的 defineProperty 产物——留置会永久遮蔽原型 getter
  // 毒化后续用例），再恢复原型描述符
  delete (document as { hidden?: boolean }).hidden;
  if (realHidden) Object.defineProperty(Document.prototype, "hidden", realHidden);
});

describe("Issue #146 A 层：增量 commit/尾段契约 + 单帧重析量", () => {
  it("① boundary 前缀 commit 一次 + 尾段每 tick 重渲染（closesFence 透传）", () => {
    const host = new RecordingHost();
    const renderer = mountRenderer(host);
    renderer.appendDelta("para1\n\n");
    renderer.appendDelta("para2 ");
    flushFrame();
    expect(host.commits).toEqual(["para1\n\n"]);
    expect(host.tails.length).toBe(1);
    expect(host.tails[0]).toEqual({ text: "para2 ", closesFence: false });
    // 尾段增长：boundary 不再推进（para2 未闭合）→ commit 零重触
    renderer.appendDelta("grows");
    flushFrame();
    expect(host.commits.length).toBe(1);
    expect(host.tails[1]).toEqual({ text: "para2 grows", closesFence: false });
    // 尾段出现未闭合围栏 → closesFence 透传（消费面补闭合再解析）
    renderer.appendDelta("\n\n```js\npar");
    flushFrame();
    expect(host.commits.length).toBe(2);
    expect(host.commits[1]).toBe("para2 grows\n\n");
    expect(host.tails[2]?.closesFence).toBe(true);
  });

  it("① 单帧重析量与累计长度无关：32KB 稳定前缀下每 tick 仅重析尾段（#39 口径结构代理）", () => {
    const host = new RecordingHost();
    const renderer = mountRenderer(host);
    // 36KB 已完成段落（尾随空行 ⇒ 整体一次 commit）+ 尾段持续增长
    const paragraphs = Array.from({ length: 512 }, () => `${"x".repeat(70)}\n\n`).join("");
    renderer.appendDelta(paragraphs);
    expect(renderer.currentText.length).toBeGreaterThan(TEST_EXPECTED_TIER2_LIMIT);
    advance(TEST_EXPECTED_TIER3_THROTTLE_MS); // >32KB 档定时器到期首渲染
    expect(host.commits.length).toBe(1); // 大段一次 commit（boundary 前缀一次进 DOM）
    expect(host.commits[0]?.length).toBeGreaterThan(TEST_EXPECTED_TIER2_LIMIT);
    // 尾段增长：每 tick 重析量 = 尾段长度（≪ 累计 36KB——单帧成本与累计长度无关）
    renderer.appendDelta("tail grows ");
    advance(TEST_EXPECTED_TIER3_THROTTLE_MS);
    // 尾段成新块 → boundary 仅推进其前分隔空行（1 字符增量 commit——前缀主体零重触）
    expect(host.commits.length).toBe(2);
    expect(host.commits[1]).toBe("\n");
    expect(renderer.lastTailChars).toBeLessThan(100);
    renderer.appendDelta("more");
    advance(TEST_EXPECTED_TIER3_THROTTLE_MS);
    expect(host.commits.length).toBe(2); // 尾段内增长零新 commit
    expect(renderer.lastTailChars).toBeLessThan(100);
    // 尾段被空行终止成完成段：boundary 再推进一次（commit 增量累积，非全文重 commit）
    renderer.appendDelta("\n\ntailend");
    advance(TEST_EXPECTED_TIER3_THROTTLE_MS);
    expect(host.commits.length).toBe(3);
    expect(host.commits[2]).toBe("tail grows more\n\n");
    expect(renderer.lastTailChars).toBeLessThan(100);
  });
});

describe("Issue #146 A 层：三档自适应节流（R37 两常量退役收敛）", () => {
  it("③ ≤ TEST_EXPECTED_TIER1_RAF_LIMIT：rAF 按帧合批（帧回调即渲染，不等定时器）", () => {
    const host = new RecordingHost();
    const renderer = mountRenderer(host);
    renderer.appendDelta("x".repeat(TEST_EXPECTED_TIER1_RAF_LIMIT));
    expect(frameQueue.length).toBe(1);
    expect(timerQueue.length).toBe(0);
    advance(TEST_EXPECTED_TIER3_THROTTLE_MS); // 任何定时器都不应已渲染
    expect(host.tails.length).toBe(0);
    flushFrame();
    expect(host.tails.length).toBe(1);
  });

  it("③ TEST_EXPECTED_TIER1_RAF_LIMIT < buffer ≤ TEST_EXPECTED_TIER2_LIMIT：50ms 档（79ms 不渲染，80ms 渲染）", () => {
    const host = new RecordingHost();
    const renderer = mountRenderer(host);
    renderer.appendDelta("y".repeat(TEST_EXPECTED_TIER1_RAF_LIMIT + 1));
    expect(frameQueue.length).toBe(0); // 大 buffer 档与帧回调解耦
    flushFrame();
    expect(host.tails.length).toBe(0);
    advance(TEST_EXPECTED_TIER2_THROTTLE_MS - 1);
    expect(host.tails.length).toBe(0);
    advance(1);
    expect(host.tails.length).toBe(1);
  });

  it("③ buffer > TEST_EXPECTED_TIER2_LIMIT：100ms 档", () => {
    const host = new RecordingHost();
    const renderer = mountRenderer(host);
    renderer.appendDelta("z".repeat(TEST_EXPECTED_TIER2_LIMIT + 1));
    advance(TEST_EXPECTED_TIER3_THROTTLE_MS - 1);
    expect(host.tails.length).toBe(0);
    advance(1);
    expect(host.tails.length).toBe(1);
  });

  it("③ 档位升级：悬挂 rAF 跨 8KB 阈值即取消改排定时器（帧冲刷不渲染已越阈 buffer）", () => {
    const host = new RecordingHost();
    const renderer = mountRenderer(host);
    renderer.appendDelta("small ");
    expect(frameQueue.length).toBe(1);
    renderer.appendDelta("x".repeat(TEST_EXPECTED_TIER1_RAF_LIMIT));
    flushFrame(); // 升档清理正确时此帧不得渲染
    expect(host.tails.length).toBe(0);
    advance(TEST_EXPECTED_TIER2_THROTTLE_MS - 1);
    expect(host.tails.length).toBe(0);
    advance(1);
    expect(host.tails.length).toBe(1);
  });
});

describe("Issue #146 A 层：隐藏跳过 + 显形强刷", () => {
  it("④ 隐藏期 tick 跳过渲染（挂起注册表），显形即强刷一次", () => {
    const host = new RecordingHost();
    const renderer = mountRenderer(host);
    setHidden(true);
    renderer.appendDelta("secret ");
    flushFrame();
    advance(TEST_EXPECTED_TIER3_THROTTLE_MS);
    expect(host.tails.length).toBe(0); // 隐藏跳过
    setHidden(false); // visibilitychange → 强刷
    expect(host.tails.length).toBe(1);
    expect(host.tails[0]?.text).toBe("secret ");
  });

  it("④ 隐藏期 finalize 恒强刷（完成权威终稿不受可见性门控）", () => {
    const host = new RecordingHost();
    const renderer = mountRenderer(host);
    setHidden(true);
    renderer.finalizeText("FINAL");
    expect(host.fulls).toEqual(["FINAL"]);
  });
});

describe("Issue #148 A 层：三级降级链（注入故障）", () => {
  it("⑥ 增量路径抛错 → legacy 全量成功（二档）+ warn 留痕 + 单向粘滞", () => {
    const host = new RecordingHost();
    const renderer = mountRenderer(host);
    host.failCommit = new Error("incremental boom");
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    renderer.appendDelta("para\n\npartial");
    flushFrame();
    expect(host.fulls).toEqual(["para\n\npartial"]); // 二档承接成功
    expect(host.tails.length).toBe(0);
    expect(renderer.level).toBe(2);
    expect(warnSpy).toHaveBeenCalled();
    // 粘滞：后续 tick 恒走全量（不回跳增量）
    renderer.appendDelta(" more");
    flushFrame();
    expect(host.fulls.length).toBe(2);
    expect(host.fulls[1]).toBe("para\n\npartial more");
    expect(host.tails.length).toBe(0);
    warnSpy.mockRestore();
  });

  it("⑥ 全量再抛错 → 纯文本兜底成功（三档）+ 完整文本在位", () => {
    const host = new RecordingHost();
    const renderer = mountRenderer(host);
    host.failCommit = new Error("incremental boom");
    host.failFull = new Error("legacy boom");
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    renderer.appendDelta("full content 覆盖中文与 <b>标记</b>");
    flushFrame();
    expect(renderer.level).toBe(3);
    expect(host.plains).toEqual(["full content 覆盖中文与 <b>标记</b>"]); // 三档纯文本完整承载
    expect(warnSpy).toHaveBeenCalledTimes(2); // 两级降档各一痕
    // 粘滞：三档恒纯文本
    renderer.appendDelta(" +tail");
    flushFrame();
    expect(host.plains[1]).toBe("full content 覆盖中文与 <b>标记</b> +tail");
    warnSpy.mockRestore();
  });

  it("⑥ 新实例回增量档（新一轮消息重置语义）+ finalize 链上兜底", () => {
    const degraded = new RecordingHost();
    const degradedRenderer = mountRenderer(degraded);
    degraded.failCommit = new Error("boom");
    degradedRenderer.appendDelta("x");
    flushFrame();
    expect(degradedRenderer.level).toBe(2);
    // 新一轮消息 = 新实例 → 回增量档
    const fresh = new RecordingHost();
    const freshRenderer = mountRenderer(fresh);
    freshRenderer.appendDelta("para\n\n");
    freshRenderer.appendDelta("x");
    flushFrame();
    expect(fresh.commits).toEqual(["para\n\n"]);
    expect(fresh.tails.map((t) => t.text)).toEqual(["x"]);
    expect(freshRenderer.level).toBe(1);
    // finalize 链：级别 ≤2 → 全量权威；全量抛错 → 纯文本
    const failing = new RecordingHost();
    failing.failFull = new Error("final boom");
    const failingRenderer = mountRenderer(failing);
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    failingRenderer.finalizeText("FINAL TEXT");
    expect(failing.plains).toEqual(["FINAL TEXT"]);
    expect(failingRenderer.level).toBe(3);
    warnSpy.mockRestore();
  });
});

// ---------- B 层：MessageView 真链路（webview/render/messages.ts 消费面） ----------

function mountAssistant(): MessageView {
  const view = new MessageView("msg-1", "assistant", () => {});
  document.body.appendChild(view.root);
  return view;
}

const mdEl = (view: MessageView): HTMLElement =>
  view.root.querySelector(".blk-text .md") as HTMLElement;

const mdText = (view: MessageView): string => mdEl(view)?.textContent ?? "";

const thinkingText = (view: MessageView): string =>
  (view.root.querySelector(".thinking-text") as HTMLElement | null)?.textContent ?? "";

describe("Issue #146 B 层：稳定前缀零重排 + 半截围栏 + 尾段状态保持", () => {
  it("⑦ 稳定段 DOM 零重排（MutationObserver 计数）+ 尾段增量重渲染", () => {
    const view = mountAssistant();
    view.textDelta(0, "para1\n\n");
    view.textDelta(0, "para2 partial");
    flushFrame();
    const md = mdEl(view);
    const stable = md.querySelector("p");
    expect(stable?.textContent).toBe("para1");
    // 稳定段观察器：此后流式全程零 mutation（#146 验收 1）
    const stableMutations: MutationRecord[] = [];
    const observer = new MutationObserver((records) => stableMutations.push(...records));
    observer.observe(stable as Node, { childList: true, subtree: true, characterData: true, attributes: true });
    for (let i = 0; i < 10; i++) {
      view.textDelta(0, `tail${i} `);
      flushFrame();
    }
    expect(stableMutations.length).toBe(0);
    expect(stable?.textContent).toBe("para1");
    expect(mdText(view)).toContain("tail9");
    // 尾段标记：增量只落在 data-md-tail 段（稳定/尾段分界观测面）
    const tailNodes = md.querySelectorAll("[data-md-tail]");
    expect(tailNodes.length).toBeGreaterThan(0);
    expect([...tailNodes].map((n) => n.textContent).join("")).toContain("para2 partial");
    observer.disconnect();
  });

  it("⑧ 半截围栏形态稳定：closesFence 补同定界符闭合再解析（``` 与 ~~~）——无段落闪烁", () => {
    const view = mountAssistant();
    view.textDelta(0, "```js\nconst a = 1;\n");
    flushFrame();
    const md = mdEl(view);
    let block = md.querySelector("pre.code-block");
    expect(block, "半截围栏即呈现 code-block 形态（非裸文本段落）").not.toBeNull();
    expect(block?.getAttribute("data-code-block-pending")).toBe(""); // 流中 pending 标记（#147 联动）
    expect(block?.getAttribute("data-code-sig")).toBeNull(); // 未完成零上色签名
    // 围栏内容继续增长：形态保持（不闪回段落）
    view.textDelta(0, "const b = 2;\n");
    flushFrame();
    block = mdEl(view).querySelector("pre.code-block");
    expect(block).not.toBeNull();
    expect(block?.textContent).toContain("const b = 2;");
    // 闭合：形态收敛为完整 code-block；完成块转「已完成待上色」签名形态（#147：data-code-sig
    // 在位、由独立 200ms 定时器一次性上色——流中 pending 与完成待上色同属 code-block 稳定形态）
    view.textDelta(0, "```");
    flushFrame();
    const closedBlock = mdEl(view).querySelector("pre.code-block");
    expect(closedBlock).not.toBeNull();
    expect(closedBlock?.getAttribute("data-code-sig")).not.toBeNull();
    // ~~~ 同构
    const view2 = mountAssistant();
    view2.textDelta(1, "~~~\nplain\n");
    flushFrame();
    const block2 = mdEl(view2).querySelector("pre.code-block");
    expect(block2).not.toBeNull();
    expect(block2?.textContent).toContain("plain");
  });

  it("⑨ 尾段状态保持：details 展开态与代码块滚动位置渲染后回放（用户正看的内容不跳变）", () => {
    const view = mountAssistant();
    view.textDelta(0, "para\n\n<details open><summary>head</summary>body</details>");
    flushFrame();
    const details = mdEl(view).querySelector("details");
    expect(details?.open).toBe(true);
    // 尾段重渲染：展开态保持
    view.textDelta(0, " plus");
    flushFrame();
    expect(mdEl(view).querySelector("details")?.open).toBe(true);
    // 尾段代码块滚动位置回放
    const view2 = mountAssistant();
    view2.textDelta(1, "para\n\n```js\nline1\nline2");
    flushFrame();
    const code = mdEl(view2).querySelector("pre.code-block") as HTMLElement;
    expect(code).not.toBeNull();
    code.scrollTop = 77;
    view2.textDelta(1, "\nline3");
    flushFrame();
    const codeAfter = mdEl(view2).querySelector("pre.code-block") as HTMLElement;
    expect(codeAfter?.scrollTop).toBe(77);
  });

  it("⑩ thinking 同构消费面（实例族）：纯文本稳定前缀 + 尾段单节点重写", () => {
    const view = mountAssistant();
    view.thinkingDelta(0, "line one\n\n");
    view.thinkingDelta(0, "line two partial");
    flushFrame();
    const pre = view.root.querySelector(".thinking-text") as HTMLElement;
    expect(thinkingText(view)).toBe("line one\n\nline two partial");
    // 稳定段 = 首文本节点（"line one\n\n"）；尾段 = 常驻尾节点
    expect(pre.childNodes[0]?.textContent).toBe("line one\n\n");
    const stableNode = pre.childNodes[0] as Text;
    view.thinkingDelta(0, " more");
    flushFrame();
    expect(stableNode.textContent).toBe("line one\n\n"); // 稳定前缀零重触
    expect(pre.lastChild?.textContent).toBe("line two partial more");
  });

  it("⑪ 权威终稿：finalize 全量重排承接（终态一致，既有 messages.test.ts ④ 同口径复证）", () => {
    const view = mountAssistant();
    view.textDelta(0, "partial stream ");
    const finalMessage: UiMessage = {
      id: "msg-1",
      role: "assistant",
      blocks: [{ type: "text", text: "FINAL authoritative" }],
      timestamp: 1_770_000_000_000,
    };
    view.finalize(finalMessage);
    expect(mdText(view)).toContain("FINAL authoritative");
    flushFrame();
    advance(TEST_EXPECTED_TIER3_THROTTLE_MS);
    expect(mdText(view)).toContain("FINAL authoritative");
    expect(mdText(view)).not.toContain("partial stream");
  });
});
