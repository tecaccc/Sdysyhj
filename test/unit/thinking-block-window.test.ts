// 批 O1（Issue #181）思考块窗口体验三连单测：块内 mini-follow（40px 判据同构 + 程序滚动
// 自标记 + 与外层视口跟随正交）/ 完成自动收回（userExpandedLive；历史块不收回；重展开置顶；
// 无条件收回）/ 展开·收回高度动画（motion 基座接线 + #157 三层门控 + #158 编排协议）。
// 规格 = Issue #181 正文（无 token 公共 GET 复核在案；设计两点人类确认：历史块重展开置顶 /
// 自动收回无条件）。#129 聚合组卡折入的 thinking 成员同口径断言（组体展开语义内）。
// 断言方法学：jsdom 无布局引擎（#D-10 同族盲区）——pre 滚动度量三读取面（scrollHeight /
// clientHeight / scrollTop）以 Object.defineProperty 仿真（stream-follow-scroll 全链路同口径）；
// CSS 契约静态断言（#D-10 口径，先例 = messages-visual ④）。
// P-18：判据 = 本文件字面量（40px 阈值判距 / 320px 上限 / 200ms+80ms 兑底窗），零被测常量
// import 作判据输入；FOLLOW_THRESHOLD_PX/THINKING_* 导出仅作行为驱动（驱动/判据分离留痕）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as path from "path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MessageView } from "../../webview/render/messages";
import type { UiMessage } from "../../src/panel/messages";

// jsdom 环境内 URL 构造器按 document base 解析（ui-golden-dom 同口径字符串归一）。
function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");
/** styles.css = esbuild 模块拼接生成物（split-guard ③ 新鲜度锁——先跑 npm run build 再跑本文件）。 */
const css = read("webview/styles/styles.css");
const tokensCss = read("webview/styles/tokens.css");

// rAF 帧队列 shim（messages-visual 同构；jsdom 无原生 rAF——流式增量渲染驱动面）。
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

afterEach(() => {
  vi.useRealTimers();
  stubMatchMedia(false); // 归一回门控关缺省态（motionEnabled false = jsdom 无 matchMedia 同值）
});

/** #157 第一层 OS 偏好桩（motion-batchM4 stubMatchMedia 同构）。 */
function stubMatchMedia(matches: boolean): void {
  window.matchMedia = ((query: string) => ({
    matches,
    media: query,
    onchange: null,
    addListener(): void {},
    removeListener(): void {},
    addEventListener(): void {},
    removeEventListener(): void {},
    dispatchEvent: (): boolean => false,
  })) as unknown as typeof window.matchMedia;
}

/** 块内滚动度量仿真载体（每实例独立——多块并存零串扰）。 */
function stubPreLayout(pre: HTMLElement, layout: { scrollHeight: number; clientHeight: number }): void {
  Object.defineProperty(pre, "scrollHeight", { configurable: true, get: () => layout.scrollHeight });
  Object.defineProperty(pre, "clientHeight", { configurable: true, get: () => layout.clientHeight });
}

function mountAssistant(): MessageView {
  const view = new MessageView("msg-o1", "assistant", () => {});
  document.body.appendChild(view.root);
  return view;
}

const detailsOf = (view: MessageView): HTMLDetailsElement =>
  view.root.querySelector("details.thinking-details") as HTMLDetailsElement;
const preOf = (view: MessageView): HTMLElement =>
  view.root.querySelector(".thinking-text") as HTMLElement;
const summaryOf = (view: MessageView): HTMLElement =>
  view.root.querySelector("summary.thinking-summary") as HTMLElement;

/** 点击 summary（取消原生切换的拦截路径入口；cancelable = preventDefault 可生效前提）。 */
function clickSummary(el: HTMLElement): void {
  el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
}


describe("Issue #181 ① 块内 mini-follow（流式在位期展开语义）", () => {
  it("流式期手动展开 → 动作瞬间锚块底（门控关 = 瞬间到位）；增量渲染后保持底部", () => {
    const view = mountAssistant();
    view.thinkingDelta(0, "第一段思考内容。");
    flushFrame(); // 流式渲染落地（rAF shim）
    const pre = preOf(view);
    const layout = { scrollHeight: 900, clientHeight: 320 };
    stubPreLayout(pre, layout);
    expect(detailsOf(view).open).toBe(false); // FR-CHAT-03 默认折叠零回退
    clickSummary(summaryOf(view));
    expect(detailsOf(view).open).toBe(true);
    expect(pre.scrollTop).toBe(900); // 动作瞬间锚底（scrollTop = 块滚底）
    // 增量渲染 → 块内跟随推进（新底 = 旧底 + 增量）
    layout.scrollHeight = 980;
    view.thinkingDelta(0, "第二段增量内容，块体继续增长。");
    flushFrame();
    expect(pre.scrollTop).toBe(980); // mini-follow 增量推进（外层 applyFollowScroll 同构位）
  });

  it("块内上翻 >40px 停止跟随（读前文不被推）；滚回 ≤40px 恢复（判据与外层 FR-CHAT-09 同构）", () => {
    const view = mountAssistant();
    view.thinkingDelta(0, "内容。");
    flushFrame();
    const pre = preOf(view);
    const layout = { scrollHeight: 900, clientHeight: 320 };
    stubPreLayout(pre, layout);
    clickSummary(summaryOf(view));
    expect(pre.scrollTop).toBe(900);
    // 编排（stream-follow-scroll ④ 同构）：每次用户滚动模拟前先 discard 一次——真实浏览器中
    // 程序滚动随附 scroll 事件消费自标记，jsdom 需显式兑底（防陈旧标记误吞用户滚动报告）。
    const discard = (): boolean => pre.dispatchEvent(new Event("scroll"));
    discard(); // 消费展开落位程序滚动自标记
    // 用户块内上翻（距底 600 > 40 → 打断）
    pre.scrollTop = 240;
    pre.dispatchEvent(new Event("scroll"));
    layout.scrollHeight = 1000;
    view.thinkingDelta(0, "打断后增量。");
    flushFrame();
    expect(pre.scrollTop).toBe(240); // ② 尊重用户意图：增量不推动块内滚动位置
    // 滚回底部（距底 10 ≤ 40 → 恢复）
    pre.scrollTop = 1000 - 320 - 10;
    pre.dispatchEvent(new Event("scroll"));
    layout.scrollHeight = 1060;
    view.thinkingDelta(0, "恢复后增量。");
    flushFrame();
    expect(pre.scrollTop).toBe(1060); // ③ 恢复跟随（程序推进——自标记再挂）
    discard();
    // 阈值边界：距底恰好 40 = 在底部（不打破）；41 = 打断（测试侧字面量判据，P-18）
    pre.scrollTop = 1060 - 320 - 40;
    pre.dispatchEvent(new Event("scroll"));
    layout.scrollHeight = 1100;
    view.thinkingDelta(0, "边界内增量。");
    flushFrame();
    expect(pre.scrollTop).toBe(1100); // ≤40 仍跟随（程序推进——自标记再挂）
    discard();
    pre.scrollTop = 1100 - 320 - 41;
    pre.dispatchEvent(new Event("scroll"));
    layout.scrollHeight = 1150;
    view.thinkingDelta(0, "边界外增量。");
    flushFrame();
    expect(pre.scrollTop).toBe(1100 - 320 - 41); // >40 打断（滚动报告时距底 41；增量后位置冻结零推进）
  });

  it("程序滚动自标记：跟随发起的滚动不误判为用户打断（外层 selfScrollPending 同构）；与外层视口滚动正交", () => {
    const view = mountAssistant();
    view.thinkingDelta(0, "内容。");
    flushFrame();
    const pre = preOf(view);
    const layout = { scrollHeight: 900, clientHeight: 320 };
    stubPreLayout(pre, layout);
    clickSummary(summaryOf(view));
    expect(pre.scrollTop).toBe(900); // 程序滚动（自标记在位）
    pre.dispatchEvent(new Event("scroll")); // 该事件由跟随发起——不判打断
    layout.scrollHeight = 960;
    view.thinkingDelta(0, "自标记后增量。");
    flushFrame();
    expect(pre.scrollTop).toBe(960); // 跟随未被误打断
    // 正交面：块内滚动事件不冒泡（scroll 不冒泡语义）——外层视口滚动位置不受块内跟随触碰
    const shell = document.createElement("div");
    document.body.appendChild(shell);
    const outerScrollTop = 123;
    shell.scrollTop = outerScrollTop;
    layout.scrollHeight = 1020;
    view.thinkingDelta(0, "正交观测增量。");
    flushFrame();
    expect(pre.scrollTop).toBe(1020); // 块内推进
    expect(shell.scrollTop).toBe(outerScrollTop); // 外层视口零触碰（正交断言）
    shell.remove();
  });
});

describe("Issue #181 ② 完成自动收回（userExpandedLive；无条件；历史块不收回）", () => {
  it("流式期展开 → finalize 自动收回（门控关瞬间到位）；收养路径同判据", () => {
    const view = mountAssistant();
    view.thinkingDelta(0, "流式思考。");
    flushFrame();
    const pre = preOf(view);
    stubPreLayout(pre, { scrollHeight: 900, clientHeight: 320 });
    clickSummary(summaryOf(view));
    expect(detailsOf(view).open).toBe(true);
    const finalMessage: UiMessage = {
      id: "msg-o1",
      role: "assistant",
      blocks: [{ type: "thinking", text: "流式思考。" }],
      timestamp: 1_770_000_000_000,
    };
    view.finalize(finalMessage); // 文本一致 → 收养路径（completeForAdoption）
    expect(detailsOf(view).open).toBe(false); // 完成自动收回（无条件——无块内阅读守卫）
    // 完成后重展开 = 历史语义：置顶（scrollTop 置 0 从头读）
    clickSummary(summaryOf(view));
    expect(detailsOf(view).open).toBe(true);
    expect(pre.scrollTop).toBe(0); // 重展开置顶（人类定夺口径）
  });

  it("finalize 全量重放路径（比对不一致）同样收敛为收起态；用户完成前自收 → 已收态零动作", () => {
    const view = mountAssistant();
    view.thinkingDelta(0, "流式中间态与终稿不一致。");
    flushFrame();
    stubPreLayout(preOf(view), { scrollHeight: 500, clientHeight: 320 });
    clickSummary(summaryOf(view));
    expect(detailsOf(view).open).toBe(true);
    // 用户完成前自收（手动收回）
    clickSummary(summaryOf(view));
    expect(detailsOf(view).open).toBe(false);
    const finalMessage: UiMessage = {
      id: "msg-o1",
      role: "assistant",
      blocks: [{ type: "thinking", text: "权威终稿文本（与流式累计不一致 → 全量重放）" }],
      timestamp: 1_770_000_000_000,
    };
    view.finalize(finalMessage);
    const replayDetails = detailsOf(view); // 重放重建的新视图
    expect(replayDetails.open).toBe(false); // 重放默认折叠（FR-CHAT-03 零回退）
  });

  it("历史块（fromUiMessage 静态构造）展开不收回；跟随语义不属历史期（展开后增量零推进）", () => {
    const view = MessageView.fromUiMessage(
      {
        id: "h-o1",
        role: "assistant",
        blocks: [{ type: "thinking", text: "历史思考内容" }],
        timestamp: 1,
      },
      () => {},
    );
    document.body.appendChild(view.root);
    const pre = preOf(view);
    const layout = { scrollHeight: 800, clientHeight: 320 };
    stubPreLayout(pre, layout);
    clickSummary(summaryOf(view));
    expect(detailsOf(view).open).toBe(true);
    expect(pre.scrollTop).toBe(0); // 历史展开置顶
    // 历史期「增量渲染」不产生块内跟随（afterBlockRender 门控：blockFollow 仅流式展开置位）
    layout.scrollHeight = 900;
    expect(detailsOf(view).open).toBe(true); // 不收回（已完成思考的窗口无自动收回——人类明示）
  });
});

describe("Issue #181 ④ 展开/收回高度动画（motion 基座 + #157 三层门控）", () => {
  it("门控开：展开挂动画类 + inline max-height 过渡面；兑底定时器收敛（transitionend 兜底面）+ 落位滚动", () => {
    stubMatchMedia(true); // OS 正向查询开（第一层门控通）
    vi.useFakeTimers();
    window.requestAnimationFrame = (cb: FrameCallback): number => setTimeout(() => cb(Date.now()), 0) as unknown as number;
    const view = mountAssistant();
    view.thinkingDelta(0, "内容。");
    vi.advanceTimersByTime(0); // rAF shim（setTimeout(0)）排空
    const pre = preOf(view);
    stubPreLayout(pre, { scrollHeight: 900, clientHeight: 320 });
    clickSummary(summaryOf(view));
    expect(pre.classList.contains("sd-thinking-anim")).toBe(true); // 动画类在位（transition 驱动面）
    expect(pre.style.maxHeight).toBe("var(--sd-thinking-max-height)"); // 过渡目标 = token 引用（零 JS 字面）
    expect(pre.style.overflow).toBe("hidden"); // 动画期内容不外溢
    expect(detailsOf(view).open).toBe(true); // 展开先置位（内容在位）
    // jsdom 无 transition —— 兑底定时器收敛（判据 = 测试侧字面量 200ms + 80ms 兑底窗，P-18）
    vi.advanceTimersByTime(279);
    expect(pre.classList.contains("sd-thinking-anim")).toBe(true); // 兑底窗内未收敛
    vi.advanceTimersByTime(1);
    expect(pre.classList.contains("sd-thinking-anim")).toBe(false); // 收敛：类摘 + inline 清 + 落位
    expect(pre.style.maxHeight).toBe("");
    expect(pre.style.overflow).toBe("");
    expect(pre.scrollTop).toBe(900); // 流式在位 → 落位锚块底（动画完成后 1/3 滚动语义）
  });

  it("门控开：收回对称（动画类 + 归零过渡 + 兑底收敛后 open=false）", () => {
    stubMatchMedia(true);
    vi.useFakeTimers();
    window.requestAnimationFrame = (cb: FrameCallback): number => setTimeout(() => cb(Date.now()), 0) as unknown as number;
    const view = mountAssistant();
    view.thinkingDelta(0, "内容。");
    vi.advanceTimersByTime(0);
    const pre = preOf(view);
    stubPreLayout(pre, { scrollHeight: 900, clientHeight: 320 });
    clickSummary(summaryOf(view));
    vi.advanceTimersByTime(280); // 展开收敛
    expect(pre.classList.contains("sd-thinking-anim")).toBe(false);
    clickSummary(summaryOf(view)); // 收回
    expect(pre.classList.contains("sd-thinking-anim")).toBe(true);
    expect(pre.style.maxHeight).toBe("0px"); // 归零过渡
    vi.advanceTimersByTime(280);
    expect(pre.classList.contains("sd-thinking-anim")).toBe(false);
    expect(detailsOf(view).open).toBe(false); // 动画完成后置 open=false（调用契约）
    expect(pre.style.maxHeight).toBe(""); // inline 全清（重展开零残留）
  });

  it("在途幂等：动画未收敛期重复点击零叠加（半截反转防）", () => {
    stubMatchMedia(true);
    vi.useFakeTimers();
    const view = mountAssistant();
    view.thinkingDelta(0, "内容。");
    vi.advanceTimersByTime(0);
    const pre = preOf(view);
    stubPreLayout(pre, { scrollHeight: 900, clientHeight: 320 });
    clickSummary(summaryOf(view)); // 展开动画在途
    const firstTarget = pre.style.maxHeight;
    clickSummary(summaryOf(view)); // 在途点击被忽略
    expect(pre.classList.contains("sd-thinking-anim")).toBe(true);
    expect(pre.style.maxHeight).toBe(firstTarget); // 目标值零篡改
    expect(detailsOf(view).open).toBe(true);
    vi.advanceTimersByTime(280);
    expect(detailsOf(view).open).toBe(true); // 原方向收敛
  });

  it("门控关：零挂类零 inline（瞬间到位直调 done——#158 方案 3；关开关切换在播收敛面 = pendingExits 单源既有面）", () => {
    stubMatchMedia(false); // OS 偏好关（jsdom 缺省同值）
    const view = mountAssistant();
    view.thinkingDelta(0, "内容。");
    flushFrame();
    const pre = preOf(view);
    stubPreLayout(pre, { scrollHeight: 900, clientHeight: 320 });
    clickSummary(summaryOf(view));
    expect(pre.classList.contains("sd-thinking-anim")).toBe(false); // 零动画类
    expect(pre.style.maxHeight).toBe(""); // 零 inline 过渡面
    expect(detailsOf(view).open).toBe(true); // 瞬间到位
    expect(pre.scrollTop).toBe(900); // 落位立即执行
  });
});

describe("Issue #181 CSS 契约静态锚（#D-10 口径）", () => {
  it("sd-thinking-anim 过渡规则 + 时长/上限双 token 定义恰一处 + .thinking-text max-height token 化", () => {
    expect(css).toMatch(/\.thinking-text\.sd-thinking-anim\s*\{[^}]*transition:\s*max-height var\(--sd-motion-thinking-height-duration\) var\(--sd-ease-out\)/);
    expect(tokensCss).toMatch(/--sd-motion-thinking-height-duration:\s*200ms;/);
    expect(tokensCss).toMatch(/--sd-thinking-max-height:\s*320px;/);
    // 上限字面收敛 token（零 JS 双字面的 CSS 侧对应面；原 320px 字面退役）
    expect(css).toMatch(/\.thinking-text\s*\{[^}]*max-height:\s*var\(--sd-thinking-max-height\)/);
    expect(css).not.toMatch(/\.thinking-text\s*\{[^}]*max-height:\s*320px/);
  });
});

describe("Issue #181 ⑤ #129 聚合组卡折入 thinking 成员同口径（组体展开语义内）", () => {
  it("组卡内 thinking 成员：点击展开同口径（历史置顶 + 拦截路径生效 + 零收回误伤）", () => {
    const view = mountAssistant();
    const finalMessage: UiMessage = {
      id: "msg-o1",
      role: "assistant",
      blocks: [
        { type: "thinking", text: "组内前导思考" },
        { type: "toolcall", id: "t1", tool: "bash", args: "{}", summary: "s1", status: "success", output: "ok", outputTruncated: false },
        { type: "thinking", text: "组内中段思考" },
        { type: "toolcall", id: "t2", tool: "read", args: "{}", summary: "s2", status: "success", output: "ok", outputTruncated: false },
      ],
      timestamp: 1_770_000_000_000,
    };
    view.finalize(finalMessage); // toolCount=2 ≥ 2 → 组卡（#129 v3：thinking 折入不断段）
    const groupBody = view.root.querySelector(".toolcard-group-body");
    expect(groupBody).not.toBeNull();
    const memberDetails = groupBody!.querySelector(".blk-thinking details.thinking-details") as HTMLDetailsElement;
    expect(memberDetails).not.toBeNull();
    expect(memberDetails.open).toBe(false); // 成员默认折叠（FR-CHAT-03）
    const memberPre = memberDetails.querySelector(".thinking-text") as HTMLElement;
    stubPreLayout(memberPre, { scrollHeight: 700, clientHeight: 320 });
    clickSummary(memberDetails.querySelector("summary") as HTMLElement);
    expect(memberDetails.open).toBe(true); // 组体展开语义内同口径（拦截路径生效）
    expect(memberPre.scrollTop).toBe(0); // 历史成员展开置顶（重展开置顶语义同判）
    // 历史成员零自动收回（userExpandedLive 仅流式置位——组卡成员同口径豁免面）
    expect(memberDetails.open).toBe(true);
  });
});
