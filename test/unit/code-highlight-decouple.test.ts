// 语法高亮与渲染去耦单测（Issue #147，批 M3a）：完成块签名去重 + 流中 pending 标记 +
// 独立 200ms 定时器。
// 机制：vi.mock("highlight.js/lib/common") 注入调用计数 mock（高亮调用计数 = 门禁判据——
// 「流式过程高亮调用计数与完成块数一致」的无重复高亮断言面）；renderMarkdown 走真实
// marked/DOMPurify 链。fake timers（vi.useFakeTimers）驱动 200ms 独立节拍。
// 断言面：
//   ① 渲染时零同步高亮：首次解析产出 pending 形态（data-code-block-pending + data-code-sig
//     签名），hljs 调用计数 0；
//   ② 200ms 定时器一次性上色：完成块恰一次 hljs 调用，DOM 原位替换为高亮形态；
//   ③ 签名去重：同签名块重复重渲染零新增 hljs 调用（缓存复用）；新签名完成块各恰一次；
//   ④ 流中（未闭合围栏尾段）保持纯 pending（零签名零上色）——TextBlockView 降格路径联动；
//   ⑤ 语言探测/降级转义回归：未知语言纯转义零调用；语言面（js/python）正常探测。
// P-10 变异自证（/tmp 副本演练，留痕任务单 TASK-076 §3）：
//   变异 ①「缓存查询撤除」（恒 miss）→ ③ 去重断言红；变异 ②「pending 标记撤除」→ ①④ 红；
//   变异 ③「定时器停排」（scheduleHighlightFlush 恒 return）→ ② 上色断言红；还原全绿。

// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// 计数 mock：getLanguage 白名单（js/javascript/python）+ highlight 调用记录
vi.mock("highlight.js/lib/common", () => {
  const calls: { language: string; text: string }[] = [];
  return {
    default: {
      getLanguage: (lang: string): unknown => (["js", "javascript", "python"].includes(lang) ? { name: lang } : undefined),
      highlight: (text: string, opts: { language: string }): { value: string } => {
        calls.push({ language: opts.language, text });
        return { value: `<span data-mock-hl>${text}</span>` };
      },
      __calls: calls,
    },
  };
});

import hljs from "highlight.js/lib/common";
import { MessageView } from "../../webview/render/messages";
import {
  clearCodeHighlightStateForTests,
  codeHighlightCacheSize,
  CODE_HIGHLIGHT_FLUSH_MS,
  renderMarkdown,
} from "../../webview/render/markdown";

/** mock 调用记录（vi.mock 工厂内联收集）。 */
const hljsCalls = (): { language: string; text: string }[] =>
  (hljs as unknown as { __calls: { language: string; text: string }[] }).__calls;

/** 测试侧独立锚定（P-18：不 import 被测 CODE_HIGHLIGHT_FLUSH_MS 作判据；被测常量仅驱动推进）。 */
const TEST_EXPECTED_HIGHLIGHT_FLUSH_MS = 200;

function flushHighlightTimer(): void {
  vi.advanceTimersByTime(TEST_EXPECTED_HIGHLIGHT_FLUSH_MS);
}

beforeEach(() => {
  // vitest jsdom 环境 window === globalThis：useFakeTimers 即覆盖 window.setTimeout 与 rAF
  // （亲证：window.setTimeout 句柄为 fake 对象、advanceTimersByTime 可触发）
  vi.useFakeTimers();
  clearCodeHighlightStateForTests();
  hljsCalls().length = 0; // mock 调用记录随用例清零（模块级数组跨用例存留）
});

afterEach(() => {
  clearCodeHighlightStateForTests();
  vi.useRealTimers();
});

describe("Issue #147：渲染时零同步高亮 + 独立 200ms 定时器上色", () => {
  it("① 首次解析产出 pending 形态（签名承载 + 纯转义内容），hljs 零调用", () => {
    const html = renderMarkdown("```js\nconst a = 1;\n```");
    expect(hljsCalls().length).toBe(0); // 渲染时零同步高亮
    const host = document.createElement("div");
    host.innerHTML = html;
    const block = host.querySelector("pre.code-block");
    expect(block?.getAttribute("data-code-block-pending")).toBe("");
    expect(block?.getAttribute("data-code-sig")).not.toBeNull(); // 签名在位（encodeURIComponent）
    expect(block?.textContent).toContain("const a = 1;"); // 纯转义形态保义
  });

  it("② 200ms 定时器一次性上色：完成块恰一次 hljs 调用 + DOM 原位高亮 + 缓存在位", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    host.innerHTML = renderMarkdown("```js\nconst b = 2;\n```");
    expect(hljsCalls().length).toBe(0);
    flushHighlightTimer();
    expect(hljsCalls().length).toBe(1); // 恰一次
    expect(hljsCalls()[0]).toEqual({ language: "js", text: "const b = 2;" });
    const colored = host.querySelector("pre.code-block");
    expect(colored?.getAttribute("data-code-sig")).toBeNull(); // 签名摘除（上色完成）
    expect(colored?.querySelector("code.hljs.language-js [data-mock-hl]")?.textContent).toBe("const b = 2;");
    expect(codeHighlightCacheSize()).toBe(1);
  });

  it("③ 签名去重：同签名块反复重渲染零新增 hljs 调用；新签名各恰一次", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    // 完成块 A 上色入缓存
    host.innerHTML = renderMarkdown("```js\nsame();\n```");
    flushHighlightTimer();
    expect(hljsCalls().length).toBe(1);
    // 同签名重渲染（增量尾段稳态重排/终稿重建同构）：缓存命中直出高亮形态
    const again = document.createElement("div");
    again.innerHTML = renderMarkdown("```js\nsame();\n```");
    expect(again.querySelector("[data-mock-hl]")?.textContent).toBe("same();");
    expect(hljsCalls().length).toBe(1); // 零新增调用
    expect(again.querySelector("[data-code-block-pending]")).toBeNull(); // 缓存命中非 pending
    // 新签名完成块：各恰一次
    host.innerHTML = renderMarkdown("```js\nsame();\n```\n\n```js\nother();\n```");
    flushHighlightTimer();
    expect(hljsCalls().length).toBe(2); // 仅新块一次
    expect(hljsCalls()[1]).toEqual({ language: "js", text: "other();" });
  });
});

describe("Issue #147：流中 pending 标记（未闭合围栏尾段零上色）", () => {
  it("④ 半截围栏尾段保持纯 pending（零签名零上色）——TextBlockView 降格路径联动", async () => {
    const { StreamTextRenderer } = await import("../../webview/render/streamText");
    const view = new MessageView("m1", "assistant", () => {});
    document.body.appendChild(view.root);
    view.textDelta(0, "```js\nhalf code");
    // 渲染 tick（rAF 假定时器驱动）
    await vi.advanceTimersByTimeAsync(0);
    await vi.runAllTimersAsync();
    const md = view.root.querySelector(".blk-text .md") as HTMLElement;
    const block = md.querySelector("pre.code-block");
    expect(block, "半截围栏补闭合呈现 code-block 形态（#146 联动）").not.toBeNull();
    expect(block?.getAttribute("data-code-block-pending")).toBe("");
    expect(block?.getAttribute("data-code-sig")).toBeNull(); // 未完成零签名
    // 独立 200ms 定时器对纯 pending 零处理（完成前不上色）
    flushHighlightTimer();
    expect(hljsCalls().length).toBe(0);
    // 闭合完成：转「已完成待上色」签名形态 → 独立 200ms 定时器一次性上色（runAllTimers
    // 驱动 rAF 渲染 + 200ms 上色定时器全链）
    view.textDelta(0, "\n```");
    await vi.runAllTimersAsync();
    const closedBlock = (view.root.querySelector(".blk-text .md") as HTMLElement).querySelector("pre.code-block");
    expect(closedBlock?.querySelector("[data-mock-hl]")?.textContent).toContain("half code");
    expect(hljsCalls().length).toBe(1); // 完成一次性上色（恰一次）
    expect(hljsCalls()[0]?.text).toContain("half code");
    void StreamTextRenderer;
  });
});

describe("Issue #147：语言探测与降级转义回归", () => {
  it("⑤ 已知语言（python）经定时器上色；未知语言纯转义零调用零定时器排程负担", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    host.innerHTML = renderMarkdown("```python\nx = 1\n```\n\n```\nno-lang\n```");
    const blocks = host.querySelectorAll("pre.code-block");
    expect(blocks.length).toBe(2);
    // 未知语言：纯转义无签名（永不入上色队列）
    expect(blocks[1]?.getAttribute("data-code-sig")).toBeNull();
    flushHighlightTimer();
    expect(hljsCalls().length).toBe(1); // 仅 python 一次
    expect(hljsCalls()[0]?.language).toBe("python");
    // 高亮后 DOM：python 块上色、无语言块保持转义形态
    const after = host.querySelectorAll("pre.code-block");
    expect(after[0]?.querySelector("[data-mock-hl]")?.textContent).toBe("x = 1");
    expect(after[1]?.textContent).toContain("no-lang");
  });
});
