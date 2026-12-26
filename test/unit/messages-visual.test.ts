// Issue #47 消息流视觉优化单测（TASK-026 批次，人类裁决「逐一解决」UI 批次第 2 项）：
//   ① 思考块头部工具卡同构——summary 三段 span（icon+label+snippet）结构、流式态 label
//     「思考中…」（status-running 黄）、头部零字面 ▸/💭/🔧 与英文「thinking」残留；
//   ② finalize 终稿态——label 切「思考过程」（撤 status-running）+ snippet 首行摘要
//     （空白折叠 + ~40 字符截断 + 不含次行），展开正文（pre）仍全量；createFinalBlock
//     历史重建（MessageView.fromUiMessage 静态构造）同走终稿态；
//   ③ 图标 SVG 化——thinking/toolcard 头部内联 SVG 节点存在性与统一规格（13×13 /
//     opacity 0.85 / stroke=currentColor / fill:none），emoji 载体清零；
//   ④ CSS 契约静态断言——.thinking-summary display:flex（与 toolcard-head 同机制抑制原生
//     <summary> disclosure marker）+ snippet 截断机制对齐 .toolcard-summary + 图标容器
//     inline-flex 垂直居中。jsdom 无布局引擎（#D-10 同口径），flex/ellipsis 不可运行时
//     判定，静态源断言为唯一可判定面（先例 = test/unit/ui-isolation.test.ts 源码冻结断言）。
// P-10 变异自证红点锚定（/tmp 演练，零仓库污染，结果留痕 docs/tasks/TASK-026）：
//   变异 1「去 flex」= styles.css .thinking-summary 删 display:flex（原生 marker 复现）→ ④ 红；
//   变异 2「去 finalize 切换」= ThinkingBlockView.finalize 删 label/snippet 切换 → ② 红。
// 既有断言零触碰：test/unit/messages.test.ts（#D-09 帧合批）与 messages-render-budget.test.ts
//   （R-37 分档）均无 summary 文本/图标断言（已核对，零既有红）；thinking rAF 合批路径
//   （NFR-01）不在本文件断言面内（仅借帧 shim 驱动流式态构造，不对帧时序断言）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as path from "path";
import { beforeEach, describe, expect, it } from "vitest";
import { MessageView } from "../../webview/render/messages";
import type { UiMessage } from "../../src/panel/messages";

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

// rAF 帧队列 shim（与 messages.test.ts 同构；jsdom 无原生 rAF）：流式态构造需要
// thinkingDelta 驱动，本文件只构造状态、不对帧时序断言（NFR-01 断言面零触碰）。
type FrameCallback = (t: number) => void;
let frameQueue: Array<{ handle: number; cb: FrameCallback }> = [];
let cancelledHandles = new Set<number>();
let nextHandle = 0;

function flushFrame(): void {
  const pending = frameQueue;
  frameQueue = [];
  for (const f of pending) if (!cancelledHandles.has(f.handle)) f.cb(Date.now());
}

beforeEach(() => {
  frameQueue = [];
  cancelledHandles = new Set();
  nextHandle = 0;
  window.requestAnimationFrame = (cb: FrameCallback): number => {
    const handle = ++nextHandle;
    frameQueue.push({ handle, cb });
    return handle;
  };
  window.cancelAnimationFrame = (handle: number): void => {
    cancelledHandles.add(handle);
  };
});

function mountAssistant(): MessageView {
  const view = new MessageView("msg-1", "assistant", () => {});
  document.body.appendChild(view.root);
  return view;
}

/** 头部段结构（主类名 token 序列——状态修饰类（status-running 等）为叠加态，不入结构面）。 */
const headSpans = (view: MessageView, selector: string): string[] =>
  [...(view.root.querySelector(selector) as HTMLElement).children].map((c) => c.className.split(" ")[0]);

const labelEl = (view: MessageView): HTMLElement =>
  view.root.querySelector(".thinking-label") as HTMLElement;
const snippetEl = (view: MessageView): HTMLElement =>
  view.root.querySelector(".thinking-snippet") as HTMLElement;
const headSvg = (view: MessageView, iconSelector: string): SVGSVGElement | null =>
  view.root.querySelector(`${iconSelector} svg`) as SVGSVGElement | null;

describe("Issue #47 ① 思考块头部：流式态（工具卡同构三段 span）", () => {
  it("summary 三段 span 结构 + label「思考中…」（status-running 黄）+ snippet 空 + 零字面箭头/emoji/英文残留", () => {
    const view = mountAssistant();
    view.thinkingDelta(0, "流式思考增量");
    flushFrame(); // 帧冲刷仅驱动 pre（正文流式），头部状态在构造时已定
    const summary = view.root.querySelector("summary.thinking-summary") as HTMLElement;

    // 三段 span 同构 toolcard-head 基干（icon+label+snippet，与工具卡 icon+name+summary+status 同构机制）
    expect(headSpans(view, "summary.thinking-summary")).toEqual([
      "thinking-icon",
      "thinking-label",
      "thinking-snippet",
    ]);
    // 流式态：中文标签 + status-running 黄（.status-running 复用工具卡运行态黄规则）
    expect(labelEl(view).textContent).toBe("思考中…");
    expect(labelEl(view).classList.contains("status-running")).toBe(true);
    // snippet 流式态为空（终稿才填摘要）
    expect(snippetEl(view).textContent).toBe("");
    // 头部零字面 ▸ / 💭 / 🔧 与英文「thinking」残留（Issue #47 视觉契约：箭头与 emoji 双清零）
    expect(summary.textContent).not.toContain("▸");
    expect(summary.textContent).not.toContain("💭");
    expect(summary.textContent).not.toContain("🔧");
    expect(summary.textContent).not.toContain("thinking");
    // 展开正文流式不受头部改造影响（rAF 合批路径原样）
    expect((view.root.querySelector(".thinking-text") as HTMLElement).textContent).toContain("流式思考增量");
  });
});

describe("Issue #47 ② 思考块头部：finalize 终稿态", () => {
  it("finalize：label 切「思考过程」（撤 status-running）+ snippet 首行摘要（~40 截断、不含次行）+ pre 全量", () => {
    const view = mountAssistant();
    view.thinkingDelta(0, "流式中间态");
    const finalMessage: UiMessage = {
      id: "msg-1",
      role: "assistant",
      blocks: [
        {
          type: "thinking",
          text: `${"结论先行。".repeat(15)}\n第二行内容仅入展开正文\n第三行同样不入摘要`,
        },
      ],
      timestamp: 1_770_000_000_000,
    };
    view.finalize(finalMessage);

    // 终稿态标签切换 + 流式黄撤除（去 finalize 切换变异在此必红）。
    // 【批 M4/#163/#164 重锚】流式前驱在位 → 完成定格词形「思考了 N 秒」（fake timers 未推进 → 0 秒）；
    // 历史重放路径（fromUiMessage）无时源 → 「思考过程」回退形态（③ 组用例锚定不变）。
    expect(labelEl(view).textContent).toMatch(/^思考了 \d+ 秒$/);
    expect(labelEl(view).classList.contains("status-running")).toBe(false);
    // snippet = 首行摘要：空白折叠 + ~40 字符截断（40 + 省略号 = 41），次行不入摘要
    const snippet = snippetEl(view).textContent ?? "";
    expect(snippet.startsWith("结论先行。")).toBe(true);
    expect(snippet.length).toBeLessThanOrEqual(41);
    expect(snippet).not.toContain("第二行");
    expect(snippet).not.toContain("第三行");
    // 展开正文（pre）仍为全量权威终稿
    expect((view.root.querySelector(".thinking-text") as HTMLElement).textContent).toContain("第二行内容仅入展开正文");
    expect((view.root.querySelector(".thinking-text") as HTMLElement).textContent).toContain("第三行同样不入摘要");
  });

  it("首行空白折叠入摘要（compact 语义）+ 短首行（≤40 字符）零省略号追加", () => {
    const view = mountAssistant();
    view.finalize({
      id: "msg-1",
      role: "assistant",
      blocks: [{ type: "thinking", text: "   首行  含  多余空格\n次行" }],
      timestamp: 1_770_000_000_000,
    });
    expect(snippetEl(view).textContent).toBe("首行 含 多余空格");
  });
});

describe("Issue #47 ③ createFinalBlock 历史重建走终稿态（fromUiMessage 静态构造）", () => {
  it("历史消息头部恒终稿态：label「思考过程」+ 首行摘要，零「思考中…」残留", () => {
    const message: UiMessage = {
      id: "hist-1",
      role: "assistant",
      blocks: [{ type: "thinking", text: "历史思考首行内容\n历史次行" }],
      timestamp: 1_770_000_000_000,
    };
    const view = MessageView.fromUiMessage(message, () => {});
    document.body.appendChild(view.root);

    expect(labelEl(view).textContent).toBe("思考过程");
    expect(labelEl(view).classList.contains("status-running")).toBe(false);
    // 短首行（≤40 字符）：逐字保留零截断
    expect(snippetEl(view).textContent).toBe("历史思考首行内容");
    // 流式态标签零残留（构造恒流式态 → finalize 切换，历史重建不得停在选择前的流式态）
    expect(view.root.querySelector("summary.thinking-summary")?.textContent ?? "").not.toContain("思考中…");
  });
});

describe("Issue #47 ④ 图标 SVG 化（内联 SVG 节点存在性与统一规格）", () => {
  it("思考块：.thinking-icon 内 13×13 内联 SVG（stroke=currentColor / opacity 0.85 / fill none），💭 emoji 清零", () => {
    const view = mountAssistant();
    view.thinkingDelta(0, "x");
    const svg = headSvg(view, ".thinking-icon");
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute("width")).toBe("13");
    expect(svg?.getAttribute("height")).toBe("13");
    expect(svg?.getAttribute("opacity")).toBe("0.85");
    expect(svg?.getAttribute("fill")).toBe("none");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    const path = svg?.querySelector("path");
    expect(path?.getAttribute("stroke")).toBe("currentColor");
    expect((path?.getAttribute("d") ?? "").startsWith("M")).toBe(true); // 轮廓路径非空
    // emoji 载体清零（视觉语言 = 发送按钮先例：currentColor stroke，主题自适应）
    expect((view.root.querySelector(".thinking-icon") as HTMLElement).textContent).not.toContain("💭");
  });

  it("工具卡：.toolcard-icon 内同规格内联 SVG，🔧 emoji 清零；head 基干结构（#53 阶段二右端新增 elapsed 段）", () => {
    const view = mountAssistant();
    view.toolcallStart(0, "call-1", "bash", '{"cmd":"ls"}', "");
    const svg = headSvg(view, ".toolcard-icon");
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute("width")).toBe("13");
    expect(svg?.getAttribute("height")).toBe("13");
    expect(svg?.getAttribute("opacity")).toBe("0.85");
    expect(svg?.getAttribute("fill")).toBe("none");
    expect(svg?.querySelector("path")?.getAttribute("stroke")).toBe("currentColor");
    expect((view.root.querySelector(".toolcard-icon") as HTMLElement).textContent).not.toContain("🔧");
    // 工具卡头部结构（#47 基干 icon+name+summary+status 零变更；Issue #53 阶段二耗时显示在
    // 最右端追加 elapsed 段——规格交付物 3「头部右侧 elapsed」，基干零重排）
    expect(headSpans(view, "summary.toolcard-head")).toEqual([
      "toolcard-icon",
      "toolcard-name",
      "toolcard-summary",
      "toolcard-status",
      "toolcard-elapsed",
    ]);
  });
});

describe("Issue #47 ⑤ CSS 契约（静态源断言；jsdom 无布局引擎，#D-10 同口径）", () => {
  const css = read("webview/styles/styles.css");

  it(".thinking-summary 规则 display:flex + align-items:center——toolcard-head 同机制抑制原生 disclosure marker（去 flex 变异即红）", () => {
    const rule = cssRule(css, ".thinking-summary");
    expect(rule).not.toBe("");
    expect(rule).toMatch(/display:\s*flex/);
    expect(rule).toMatch(/align-items:\s*center/);
    // 原容器级 opacity 已拆解到 label/snippet 段（头部整体不再是单一暗文本节点）
    expect(rule).not.toMatch(/opacity/);
  });

  it(".thinking-snippet 截断机制对齐 .toolcard-summary（overflow hidden + ellipsis + nowrap + flex:1）", () => {
    const rule = cssRule(css, ".thinking-snippet");
    const baseline = cssRule(css, ".toolcard-summary");
    for (const decl of ["overflow:\\s*hidden", "text-overflow:\\s*ellipsis", "white-space:\\s*nowrap", "flex:\\s*1"]) {
      expect(rule, `声明 ${decl} 未命中`).toMatch(new RegExp(decl));
      expect(baseline).toMatch(new RegExp(decl));
    }
  });

  it(".thinking-icon / .toolcard-icon 容器 inline-flex 垂直居中（13×13 图标 flex 对齐机制）", () => {
    for (const selector of [".thinking-icon", ".toolcard-icon"]) {
      const rule = cssRule(css, selector);
      expect(rule, `${selector} 规则缺失`).not.toBe("");
      expect(rule).toMatch(/display:\s*inline-flex/);
      expect(rule).toMatch(/align-items:\s*center/);
    }
  });
});
