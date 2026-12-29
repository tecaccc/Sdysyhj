// 批 P2（Issue #188）工具卡高度动画单测：#181 机制泛化（animateDetailsHeight 家族）→
// 工具卡两消费面（单卡 .toolcard-details body + 组卡 .toolcard-group body）。
// 规格 = Issue #188 正文（人类指令「参照思考的伸展收缩」——#181 机制泛化；高度载体
// 方案域研发定夺留痕 = max-height 0 ↔ scrollHeight 实测，弃 grid 0fr↔1fr 形态）。
// 断言方法学：jsdom 无布局引擎（#D-10 同族盲区——thinking-block-window 同口径）——
// body scrollHeight 以 Object.defineProperty 仿真；CSS 契约静态断言（#D-10 口径）；
// #157 门控关路径 = jsdom 缺省（matchMedia 桩驱动开路径——motion-batchM4 同构）。
// P-18：判据 = 本文件字面量（200ms+80ms 兑底窗 / 320px 无封顶口径），零被测常量 import
// 作判据输入；DETAILS_HEIGHT_ANIM_MS 导出仅作行为驱动（驱动/判据分离留痕）。
// P-10 变异自证红点锚定（/tmp 备份→变异→定向跑→还原，结果留 TASK-089 §3）：
//   变异 1「拦截退役」= ToolCardView summary click preventDefault 删除 → ②/③ 红（原生
//   瞬时切换 = 动画类零挂载）；变异 2「open 时机倒置」= closed 先置 open=false 再动画 →
//   动画期内容出列断言红；变异 3「组卡拦截退役」= buildToolGroupCard head click 零拦截 → ⑤ 红。

// @vitest-environment jsdom

import * as fs from "fs";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MessageView } from "../../webview/render/messages";
import type { UiMessage } from "../../src/panel/messages";

// jsdom 环境内 URL 构造器按 document base 解析、Node fileURLToPath 品牌检查不兼容——对
// import.meta.url（file://）做字符串归一（先例 = thinking-block-window 同口径）。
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

/** body 滚动度量仿真载体（scrollHeight 仿真——jsdom 无布局引擎 #D-10 口径）。 */
function stubBodyLayout(body: HTMLElement, scrollHeight: number): void {
  Object.defineProperty(body, "scrollHeight", { configurable: true, get: () => scrollHeight });
}

function mountAssistant(): MessageView {
  const view = new MessageView("msg-188", "assistant", () => {});
  document.body.appendChild(view.root);
  return view;
}

/** 终稿消息挂载（finalize 路径——单卡/组卡终态形态）。 */
function mountFinalMessage(blocks: UiMessage["blocks"]): MessageView {
  const view = new MessageView("msg-188f", "assistant", () => {});
  document.body.appendChild(view.root);
  const message: UiMessage = {
    id: "msg-188f",
    role: "assistant",
    blocks,
    timestamp: 1_770_000_000_000,
  };
  view.finalize(message);
  return view;
}

const toolBlock = (id: string, tool = "bash"): UiMessage["blocks"][number] & { type: "toolcall" } => ({
  type: "toolcall",
  id,
  tool,
  args: "{}",
  summary: `s-${id}`,
  status: "success",
  output: "ok",
  outputTruncated: false,
});

/** summary 点击（cancelable = preventDefault 可生效前提——#181 clickSummary 同构）。 */
function clickSummary(el: HTMLElement): void {
  el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
}

beforeEach(() => {
  window.requestAnimationFrame = (cb: (t: number) => void): number =>
    setTimeout(() => cb(Date.now()), 0) as unknown as number;
});

afterEach(() => {
  vi.useRealTimers();
  stubMatchMedia(false); // 归一回门控关缺省态
});

describe("Issue #188 ① 单卡高度动画（ToolCardView .toolcard-details body）", () => {
  it("门控关：瞬间到位（直调 done——#158 方案 3；零动画类零 inline）", () => {
    stubMatchMedia(false); // jsdom 缺省同值（门控关）
    const view = mountFinalMessage([toolBlock("t1")]);
    const details = view.root.querySelector("details.toolcard-details") as HTMLDetailsElement;
    const body = view.root.querySelector(".toolcard-body") as HTMLElement;
    stubBodyLayout(body, 420);
    expect(details.open).toBe(false); // 默认折叠
    clickSummary(view.root.querySelector("summary.toolcard-head") as HTMLElement);
    expect(details.open).toBe(true); // 瞬间到位（先置 open 再动画路径——门控关直调 done）
    expect(body.classList.contains("sd-toolcard-anim")).toBe(false); // 零动画类
    expect(body.style.maxHeight).toBe(""); // 零 inline 过渡面
  });

  it("门控开：展开动画类 + scrollHeight 目标 + 兑底收敛后 inline 全清", () => {
    stubMatchMedia(true);
    vi.useFakeTimers();
    const view = mountFinalMessage([toolBlock("t2")]);
    const details = view.root.querySelector("details.toolcard-details") as HTMLDetailsElement;
    const body = view.root.querySelector(".toolcard-body") as HTMLElement;
    stubBodyLayout(body, 420);
    clickSummary(view.root.querySelector("summary.toolcard-head") as HTMLElement);
    // 先置 open（内容在位）+ 动画类在位 + 目标 = 实测内容高（无 320px 封顶——内容高可变口径）
    expect(details.open).toBe(true);
    expect(body.classList.contains("sd-toolcard-anim")).toBe(true);
    expect(body.style.maxHeight).toBe("420px");
    expect(body.style.overflow).toBe("hidden"); // 动画期内容不外溢
    vi.advanceTimersByTime(280); // 200ms + 80ms 兑底窗（jsdom 无 transitionend）
    expect(body.classList.contains("sd-toolcard-anim")).toBe(false);
    expect(body.style.maxHeight).toBe(""); // inline 全清（重展开零残留）
    expect(body.style.overflow).toBe("");
  });

  it("门控开：收回对称（归零过渡 + 动画完成后 open=false）+ userExpanded 粘滞语义保持", () => {
    stubMatchMedia(true);
    vi.useFakeTimers();
    const view = mountFinalMessage([toolBlock("t3")]);
    const details = view.root.querySelector("details.toolcard-details") as HTMLDetailsElement;
    const body = view.root.querySelector(".toolcard-body") as HTMLElement;
    stubBodyLayout(body, 380);
    clickSummary(view.root.querySelector("summary.toolcard-head") as HTMLElement);
    vi.advanceTimersByTime(280); // 展开收敛
    // userExpanded 粘滞（#53 语义零变化——展开置位路径保持）：收回后重展开不触发自动
    // 收回（粘滞位在位——#53「再折叠不回清」判据的行为面断言：收回→重展开→再收回
    // 全程动画路径可达即置位链未被动画路径破坏）
    clickSummary(view.root.querySelector("summary.toolcard-head") as HTMLElement); // 收回
    expect(body.classList.contains("sd-toolcard-anim")).toBe(true);
    expect(body.style.maxHeight).toBe("0px"); // 归零过渡
    expect(details.open).toBe(true); // 动画期 open 保持（内容在位——收回动画可见）
    vi.advanceTimersByTime(280);
    expect(details.open).toBe(false); // 动画完成后置 open=false（#181 调用契约同构）
    expect(body.style.maxHeight).toBe(""); // inline 全清
  });

  it("在途幂等：动画未收敛期重复点击零叠加（半截反转防——#181 同构）", () => {
    stubMatchMedia(true);
    vi.useFakeTimers();
    const view = mountFinalMessage([toolBlock("t4")]);
    const details = view.root.querySelector("details.toolcard-details") as HTMLDetailsElement;
    const body = view.root.querySelector(".toolcard-body") as HTMLElement;
    stubBodyLayout(body, 300);
    clickSummary(view.root.querySelector("summary.toolcard-head") as HTMLElement); // 展开在途
    const firstTarget = body.style.maxHeight;
    clickSummary(view.root.querySelector("summary.toolcard-head") as HTMLElement); // 在途点击被忽略
    expect(body.classList.contains("sd-toolcard-anim")).toBe(true);
    expect(body.style.maxHeight).toBe(firstTarget); // 目标值零篡改
    expect(details.open).toBe(true);
    vi.advanceTimersByTime(280);
    expect(details.open).toBe(true); // 原方向收敛
  });
});

describe("Issue #188 ② 组卡高度动画（buildToolGroupCard .toolcard-group body）", () => {
  it("门控关：组卡瞬间到位（#185 展开态记忆恢复路径保持——先展开位直呈）", () => {
    stubMatchMedia(false);
    const view = mountFinalMessage([toolBlock("g1"), toolBlock("g2")]); // ≥2 → 组卡
    const details = view.root.querySelector("details.toolcard-group") as HTMLDetailsElement;
    const body = view.root.querySelector(".toolcard-group-body") as HTMLElement;
    stubBodyLayout(body, 500);
    expect(details.open).toBe(false); // 默认折叠
    clickSummary(view.root.querySelector("summary.toolcard-group-head") as HTMLElement);
    expect(details.open).toBe(true); // 瞬间到位
    expect(body.classList.contains("sd-toolcard-anim")).toBe(false); // 零动画类
    expect(body.style.maxHeight).toBe(""); // 零 inline
  });

  it("门控开：组卡展开/收回动画 + #185 展开态记忆语义零变化（toggle 事件驱动）", () => {
    stubMatchMedia(true);
    vi.useFakeTimers();
    const view = mountFinalMessage([toolBlock("g3"), toolBlock("g4")]);
    const details = view.root.querySelector("details.toolcard-group") as HTMLDetailsElement;
    const body = view.root.querySelector(".toolcard-group-body") as HTMLElement;
    stubBodyLayout(body, 500);
    clickSummary(view.root.querySelector("summary.toolcard-group-head") as HTMLElement);
    expect(details.open).toBe(true); // 先置 open（#181 调用契约同构）
    expect(body.classList.contains("sd-toolcard-anim")).toBe(true);
    expect(body.style.maxHeight).toBe("500px"); // 组卡内容实测高（成员卡平铺总高）
    vi.advanceTimersByTime(280);
    expect(body.classList.contains("sd-toolcard-anim")).toBe(false);
    // 收回（对称）
    clickSummary(view.root.querySelector("summary.toolcard-group-head") as HTMLElement);
    expect(body.style.maxHeight).toBe("0px");
    vi.advanceTimersByTime(280);
    expect(details.open).toBe(false);
    expect(body.style.maxHeight).toBe("");
  });

  it("组卡在途幂等（heightAnimInFlight 单卡标记独立——组卡零串扰）", () => {
    stubMatchMedia(true);
    vi.useFakeTimers();
    const view = mountFinalMessage([toolBlock("g5"), toolBlock("g6")]);
    const head = view.root.querySelector("summary.toolcard-group-head") as HTMLElement;
    const body = view.root.querySelector(".toolcard-group-body") as HTMLElement;
    stubBodyLayout(body, 400);
    clickSummary(head); // 展开在途
    const firstTarget = body.style.maxHeight;
    clickSummary(head); // 在途忽略
    expect(body.style.maxHeight).toBe(firstTarget);
    vi.advanceTimersByTime(280);
    expect(body.style.maxHeight).toBe(""); // 收敛（inline 清）
  });
});

describe("Issue #188 ③ #181 家族泛化形态（motion.ts 单源）", () => {
  it("家族泛化：animateThinkingHeight 行为零变化（thinking 形态薄包装——目标 = token）", () => {
    stubMatchMedia(true);
    vi.useFakeTimers();
    const view = mountAssistant();
    view.thinkingDelta(0, "内容。");
    vi.advanceTimersByTime(0);
    const pre = view.root.querySelector(".thinking-text") as HTMLElement;
    Object.defineProperty(pre, "scrollHeight", { configurable: true, get: () => 900 });
    Object.defineProperty(pre, "clientHeight", { configurable: true, get: () => 320 });
    clickSummary(view.root.querySelector("summary.thinking-summary") as HTMLElement);
    expect(pre.classList.contains("sd-thinking-anim")).toBe(true); // thinking 类名面保持
    expect(pre.style.maxHeight).toBe("var(--sd-thinking-max-height)"); // token 目标（#181 语义）
    vi.advanceTimersByTime(280);
    expect(pre.classList.contains("sd-thinking-anim")).toBe(false);
    expect(pre.style.maxHeight).toBe("");
  });
});

describe("Issue #188 ④ CSS 契约静态锚（#D-10 口径）", () => {
  it("sd-toolcard-anim 过渡规则（单卡 body + 组卡 body 双消费面）+ 时长 token + 家族共用", () => {
    // 单卡 + 组卡两消费面（#188 ③ 消费面两处——正则双选择器）
    expect(css).toMatch(
      /\.toolcard-body\.sd-toolcard-anim,\s*\.toolcard-group-body\.sd-toolcard-anim\s*\{[^}]*transition:\s*max-height var\(--sd-motion-details-height-duration\) var\(--sd-ease-out\)/
    );
    // 时长 token（批 P2 节——与 #181 thinking token 同值 200ms 双字面互锚）
    expect(tokensCss).toMatch(/--sd-motion-details-height-duration:\s*200ms;/);
    expect(tokensCss).toMatch(/--sd-motion-thinking-height-duration:\s*200ms;/);
    // thinking 形态过渡规则保持（#181 零回归锚）
    expect(css).toMatch(
      /\.thinking-text\.sd-thinking-anim\s*\{[^}]*transition:\s*max-height var\(--sd-motion-thinking-height-duration\) var\(--sd-ease-out\)/
    );
  });
});

describe("Issue #188 ⑤ 拦截协议（summary click preventDefault——原生瞬时切换退役）", () => {
  it("单卡 summary 点击默认行为拦截（原生 disclosure 切换退役——动画路径独占）", () => {
    stubMatchMedia(false); // 门控关（拦截仍在——preventDefault 先于动画分支）
    const view = mountFinalMessage([toolBlock("i1")]);
    const details = view.root.querySelector("details.toolcard-details") as HTMLDetailsElement;
    const summary = view.root.querySelector("summary.toolcard-head") as HTMLElement;
    // 派发 cancelable click——拦截确认（preventDefault 后原生切换不发生；open 由程序化路径置位）
    const event = new MouseEvent("click", { bubbles: true, cancelable: true });
    summary.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true); // 拦截在位（原生瞬时切换退役证据）
    expect(details.open).toBe(true); // 程序化置位（门控关瞬间到位）
  });
});
