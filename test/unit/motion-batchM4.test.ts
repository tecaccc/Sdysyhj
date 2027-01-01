// 批 M4（打磨面十连 #156~#165）动效门控/编排/状态活文案/i18n/密度 单测：
//   ① #157 三层动效门控——OS 正向查询（matchMedia 桩双态）+ 宿主开关（body.sd-motion-off）
//     + 切换瞬间抑制（在播出场登记项即时收敛）；
//   ② #158 出入场编排协议——出场 transitionend 校验（target/属性名，冒泡误判防）+ 80ms 超时
//     兜底 + 门控关零延迟回调 +【批 K/#174 重锚】入场 animation 自管终态（animationend
//     校验摘类 + 200ms 兜底定时器——rAF 批量/强制布局随 transition 形态退役）；
//   ③ #156 动效 token 族——入/出场时长与位移 token 定义恰一处 + 弹层家族 origin/位移分档 +
//     时长字面收敛（token 单一真源）；
//   ④ #159 状态活着动效族——光标非对称眨眼关键帧 + thinking 呼吸/完成收束/命中 flash（0.9s）；
//   ⑤ #160 词分区 stagger 参数（48 词/区 + 6ms + 48ms 封顶——P-18 判据/驱动分离：判据 = 本文件
//     字面量，驱动 = 实现导出常量仅构造输入）+ 增量水位线（旧段零重复动画）；
//   ⑥ #161 密度派生——控件高/行高 calc(字号×系数) + 13px 基号零漂移锚 + 豁免清单哨兵；
//   ⑦ #162 i18n——d() 单源查询 + zh-CN 缺省/en 切换 + CLDR 复数（en one/other 各一）+ 包长度对齐；
//   ⑧ #163/#164 thinking 时态词形族——进行态「思考中…」→ 活计时「已思考 N.N 秒」（【批
//     M/#177 重锚】0.1s 位流动——共乘 100ms ticker 驱动）→ 完成定格「思考了 N 秒」（终稿重建
//     交接不丢）+ 字符计数（增量口径——【批 P16/#217 改锚】随流动拍驱动：#164 500ms 节流
//     退役，改锚语义核留痕见用例内注）+ 无时源回退；
//   ⑨ #165 加载态——模型菜单骨架行（role=status 文本注记 + shimmer 门控）+ 切换在途不确定进度
//     细条（源锚）。
// 断言方法学：CSS/源码文本为静态被测输入（#D-10 口径）；JS 行为面 = jsdom + fake timers
// （既有 44 用例重锚口径同源）。P-10 变异自证：/tmp 备份→变异→定向跑→还原（演练结果留痕
// docs/tasks/TASK-078-batchM4-polish.md §4——预算内断点：抽样变异 3 轮红，逐项全梯移交）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fileURLToPath } from "node:url";
import { d, currentLocale, setLocale } from "../../webview/i18n";
import {
  applyHostMotionConfig,
  countWords,
  flashHit,
  HIT_FLASH_MS,
  MOTION_ENTER_CLASS_FALLBACK_MS,
  MOTION_EXIT_FALLBACK_MS,
  motionEnabled,
  motionEnter,
  motionExit,
  REVEAL_STAGGER_CAP_MS,
  REVEAL_STAGGER_STEP_MS,
  REVEAL_ZONE_WORDS,
  revealStaggerDelay,
} from "../../webview/render/motion";
import { MessageView } from "../../webview/render/messages";
import type { UiMessage } from "../../src/panel/messages";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const css = fs.readFileSync(path.join(root, "webview", "styles", "styles.css"), "utf8");
const rootBlock = (css.match(/:root\s*\{[\s\S]*?\n\}/) ?? [""])[0];
const stripComments = (text: string): string => text.replace(/\/\*[\s\S]*?\*\//g, "");
const componentRules = stripComments(css);
const mainSrc = fs.readFileSync(path.join(root, "webview", "main.ts"), "utf8");
const composerLayoutSrc = fs.readFileSync(path.join(root, "webview", "main", "composerLayout.ts"), "utf8"); // 【批 P11】作曲域布局模块源锚（#127/#165 槽位迁入）
// 【批 N 重锚归因（TASK-084）】用量卡开合编排随用量计量域纯搬运至 ./main/usageMeter.ts（机械重锚，断言语义零放宽）。
const usageMeterSrc = fs.readFileSync(path.join(root, "webview", "main", "usageMeter.ts"), "utf8");
const modelMenuSrc = fs.readFileSync(path.join(root, "webview", "main", "modelMenu.ts"), "utf8");
const sessionsSrc = fs.readFileSync(path.join(root, "webview", "main", "sessionsMenu.ts"), "utf8");
const messagesSrc = fs.readFileSync(path.join(root, "webview", "render", "messages.ts"), "utf8");

/** matchMedia 桩：no-preference 命中 = OS 动效开。 */
function stubMatchMedia(noPreference: boolean): void {
  vi.stubGlobal(
    "matchMedia",
    (query: string) =>
      ({
        matches: query.includes("no-preference") ? noPreference : !noPreference,
        media: query,
        onchange: null,
        addEventListener: (): void => {},
        removeEventListener: (): void => {},
        addListener: (): void => {},
        removeListener: (): void => {},
        dispatchEvent: (): boolean => false,
      }) as unknown as MediaQueryList,
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  applyHostMotionConfig(undefined); // 每例复位宿主开关（undefined = false 幂等）
  document.body.classList.remove("sd-motion-off");
});

afterEach(() => {
  applyHostMotionConfig(undefined);
  document.body.classList.remove("sd-motion-off");
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("Issue #157 三层动效门控（JS 面；CSS 面锚定见 #156/#159 组）", () => {
  it("第一层 OS 正向查询：matchMedia 缺席（jsdom 默认）= 判关安全降级；no-preference 命中 = 开", () => {
    expect((window as unknown as { matchMedia?: unknown }).matchMedia).toBeUndefined();
    expect(motionEnabled()).toBe(false); // 缺席 = 关（零延迟降级路径——既有同步语义）
    stubMatchMedia(true);
    expect(motionEnabled()).toBe(true);
    stubMatchMedia(false); // OS 关动效（reduce）→ 全熄
    expect(motionEnabled()).toBe(false);
  });

  it("第二层宿主开关：config 载荷 true = body.sd-motion-off 挂 + 门控关；undefined/false = 摘除", () => {
    stubMatchMedia(true);
    expect(motionEnabled()).toBe(true);
    applyHostMotionConfig(true);
    expect(document.body.classList.contains("sd-motion-off")).toBe(true);
    expect(motionEnabled()).toBe(false);
    applyHostMotionConfig(undefined);
    expect(document.body.classList.contains("sd-motion-off")).toBe(false);
    expect(motionEnabled()).toBe(true);
  });

  it("第三层切换瞬间抑制：在播出场随开关切换即时收敛（直跳终态回调——零等待）", () => {
    stubMatchMedia(true);
    const el = document.createElement("div");
    document.body.appendChild(el);
    let closed = false;
    motionExit(el, () => {
      closed = true;
    });
    expect(closed).toBe(false); // 出场在途（80ms 兜底窗内）
    applyHostMotionConfig(true); // 切换瞬间：在播动效直跳终态
    expect(closed).toBe(true);
    expect(el.classList.contains("sd-motion-out")).toBe(false); // 编排类清场
  });
});

describe("Issue #158 出入场编排协议", () => {
  it("门控短路：动效关 = 出场零延迟回调（不因门控变慢——时序断言）", () => {
    stubMatchMedia(false);
    const el = document.createElement("div");
    let closed = false;
    motionExit(el, () => {
      closed = true;
    });
    expect(closed).toBe(true); // 同步直调（零 rAF/零定时器等待）
    expect(el.classList.contains("sd-motion-out")).toBe(false); // 零编排类残留
  });

  it("出场编排：挂出场类 + aria-hidden → 超时兜底（+80ms）后回调清场（jsdom 无 transition 引擎，兜底路径即判据面）", () => {
    stubMatchMedia(true);
    const el = document.createElement("div");
    let closed = false;
    motionExit(el, () => {
      closed = true;
    });
    expect(el.classList.contains("sd-motion-out")).toBe(true); // DOM 保留至过渡完成
    expect(el.getAttribute("aria-hidden")).toBe("true");
    expect(closed).toBe(false);
    vi.advanceTimersByTime(MOTION_EXIT_FALLBACK_MS);
    expect(closed).toBe(true);
    expect(el.classList.contains("sd-motion-out")).toBe(false);
  });

  it("transitionend 校验：target/属性名不匹配（子元素冒泡/异属性）不误判收尾——兜底窗内保持出场", () => {
    stubMatchMedia(true);
    const el = document.createElement("div");
    const child = document.createElement("span");
    el.appendChild(child);
    let closed = false;
    motionExit(el, () => {
      closed = true;
    }, "opacity");
    // 子元素冒泡的 transform 过渡：target ≠ el 且属性 ≠ opacity → 忽略
    child.dispatchEvent(new TransitionEvent("transitionend", { propertyName: "transform", bubbles: true }));
    expect(closed).toBe(false);
    // 本体 opacity 过渡：target = el + 属性匹配 → 立即收尾
    el.dispatchEvent(new TransitionEvent("transitionend", { propertyName: "opacity" }));
    expect(closed).toBe(true);
  });

  it("出场幂等：出场在途重复调用零叠加（编排类单挂 + 单回调）", () => {
    stubMatchMedia(true);
    const el = document.createElement("div");
    let count = 0;
    motionExit(el, () => {
      count += 1;
    });
    motionExit(el, () => {
      count += 1;
    }); // 在途重复：幂等丢弃
    vi.advanceTimersByTime(MOTION_EXIT_FALLBACK_MS);
    expect(count).toBe(1);
  });

  it("【批 K/#174 重锚】入场编排：animation 自管终态——起始类挂载 + animationend 校验摘类 + 兜底定时器双路径", () => {
    stubMatchMedia(true);
    const a = document.createElement("div");
    const b = document.createElement("div");
    document.body.append(a, b);
    motionEnter([a, b]);
    expect(a.classList.contains("sd-motion-in")).toBe(true); // 起始态类在位（动画在途）
    expect(b.classList.contains("sd-motion-in")).toBe(true);
    // animationend 校验：子元素冒泡 / 异动画名不误判摘类
    const child = document.createElement("span");
    a.appendChild(child);
    child.dispatchEvent(new Event("animationend", { bubbles: true }));
    expect(a.classList.contains("sd-motion-in")).toBe(true);
    a.dispatchEvent(new Event("animationend")); // jsdom Event 无 animationName 面 → 非 sd-pop-in 摘类不触发
    expect(a.classList.contains("sd-motion-in")).toBe(true);
    // 本体 sd-pop-in 动画完成 → 摘类（重触发就绪）
    const endEvent = new Event("animationend");
    Object.defineProperty(endEvent, "animationName", { value: "sd-pop-in" });
    a.dispatchEvent(endEvent);
    expect(a.classList.contains("sd-motion-in")).toBe(false);
    // 兜底定时器路径：animationend 未达（jsdom/隐藏窗无动画推进）→ +200ms 兜底摘类
    vi.advanceTimersByTime(MOTION_ENTER_CLASS_FALLBACK_MS);
    expect(b.classList.contains("sd-motion-in")).toBe(false);
  });

  it("【批 K/#174】入场幂等重挂：在位类先摘 + 强制布局再挂（快速重开动画重启起点确定）", () => {
    stubMatchMedia(true);
    const el = document.createElement("div");
    document.body.appendChild(el);
    motionEnter(el);
    expect(el.classList.contains("sd-motion-in")).toBe(true);
    const track = vi.spyOn(Element.prototype, "getBoundingClientRect");
    motionEnter(el); // 类在位重挂：摘 + 强制布局 + 复挂（flashHit 重挂同构）
    expect(track.mock.calls.length).toBe(1);
    expect(el.classList.contains("sd-motion-in")).toBe(true); // 复挂在位（重启就绪）
    vi.advanceTimersByTime(MOTION_ENTER_CLASS_FALLBACK_MS);
    expect(el.classList.contains("sd-motion-in")).toBe(false); // 兜底摘类收敛
  });

  it("门控关入场 = 零动作（元素直呈自然态，零起始类零 rAF）", () => {
    stubMatchMedia(false);
    const raf = vi.fn();
    vi.stubGlobal("requestAnimationFrame", raf);
    const el = document.createElement("div");
    motionEnter(el);
    expect(el.classList.contains("sd-motion-in")).toBe(false);
    expect(raf).not.toHaveBeenCalled();
  });
});

describe("Issue #156 动效 token 族补全（静态源断言——token 单一真源）", () => {
  const MOTION_TOKENS = [
    "--sd-motion-enter-duration",
    "--sd-motion-enter-duration-fast",
    "--sd-motion-exit-duration",
    "--sd-motion-pop-enter-y",
    "--sd-motion-pop-exit-y",
    "--sd-motion-msg-enter-duration",
    "--sd-motion-reveal-duration",
  ] as const;

  it("token 族逐名定义于 :root 恰一处（重复定义 = 后值静默覆盖风险）", () => {
    for (const token of MOTION_TOKENS) {
      const defs = css.match(new RegExp(`\\n\\s*${token.replace(/-/g, "\\-")}:`, "g")) ?? [];
      expect(defs.length, `${token} 应恰一处定义`).toBe(1);
    }
    // 两档分档（侧栏快档 120ms / 编辑器档 170ms——铺路档先例）
    expect(rootBlock).toMatch(/--sd-motion-enter-duration-fast:\s*120ms/);
    expect(rootBlock).toMatch(/--sd-motion-enter-duration:\s*170ms/);
  });

  it("时长字面收敛：组件规则域 animation/transition 声明零裸 ms 时长（全量 var() 引用——散落归零）", () => {
    // 判据 = 组件规则域（剥注释）内 animation/transition 声明的时长段不出现裸数字 ms。
    const decls = componentRules.match(/^\s*(?:animation|transition):[^;]+;/gm) ?? [];
    expect(decls.length).toBeGreaterThan(0);
    for (const decl of decls) {
      expect(decl, `裸时长字面残留：${decl}`).not.toMatch(/\d+m?s(?!.*var\()/);
    }
  });

  it("弹层家族出入场：四弹层 origin/位移分档（底锚 +y/bottom；顶部锚镜像 -y/top）+ 编排类契约", () => {
    expect(css).toMatch(/\.model-menu,\s*\n\s*\.usage-card,\s*\n\s*\.send-mode-menu\s*\{[^}]*transform-origin:\s*bottom center/);
    expect(css).toMatch(/\.sessions-menu\s*\{[^}]*transform-origin:\s*top center/);
    // 【批 K/#174 重锚】入场 = animation 自管终态（位移入 sd-pop-in 关键帧 from——类内零
    // 常驻 opacity 声明，类滞留 ≠ 透明态）；出场过渡形态保持（挂类即 after-change 态）。
    expect(css).toMatch(/\.sd-motion-in\s*\{[^}]*animation:\s*sd-pop-in var\(--sd-motion-enter-duration-fast\) var\(--sd-ease-out\)/);
    expect(css).toMatch(/@keyframes sd-pop-in\s*\{[\s\S]*?from\s*\{[^}]*opacity:\s*0[^}]*transform:\s*translateY\(var\(--sd-motion-enter-from/);
    expect(css).toMatch(/\.sd-motion-out\s*\{[^}]*transform:\s*translateY\(var\(--sd-motion-exit-to/);
    // 编排消费面：四弹层开合经 motionEnter/motionExit（源锚——弹层家族为 #158 首个消费面）
    expect(modelMenuSrc).toContain("motionEnter(modelMenuEl)");
    expect(modelMenuSrc).toContain("motionExit(modelMenuEl");
    expect(sessionsSrc).toContain("motionEnter(sessionsMenuEl)");
    expect(sessionsSrc).toContain("motionExit(sessionsMenuEl");
    expect(usageMeterSrc).toContain("motionEnter(usageCardEl)");
    expect(usageMeterSrc).toContain("motionExit(usageCardEl"); // 【批 N 重锚】用量卡两行随域归 usageMeter.ts
    expect(mainSrc).toContain("motionEnter(sendModeMenuEl)");
    expect(mainSrc).toContain("motionExit(sendModeMenuEl");
  });
});

describe("Issue #159 状态「活着」动效族", () => {
  it("光标非对称眨眼：关键帧快熄慢亮（非 50/50 对称——熄 0.4% / 慢亮 10% 周期）", () => {
    const keyframes = (css.match(/@keyframes sd-cursor-blink\s*\{[\s\S]*?\n\}/) ?? [""])[0];
    expect(keyframes).not.toBe("");
    expect(keyframes).toMatch(/0%,\s*50%\s*\{\s*opacity:\s*1/);
    expect(keyframes).toMatch(/50\.4%\s*\{\s*opacity:\s*0/); // 快熄（50 → 50.4% = 0.4% 周期）
    expect(keyframes).toMatch(/90%\s*\{\s*opacity:\s*0/);
    expect(keyframes).toMatch(/100%\s*\{\s*opacity:\s*1/); // 慢亮（90 → 100% = 10% 周期）
    expect(css).toMatch(/\.stream-cursor\s*\{[^}]*animation:\s*sd-cursor-blink var\(--sd-motion-cursor-cycle\) linear infinite/);
  });

  it("thinking 呼吸：流式态 thinking-live（1↔.45 脉冲）+ 完成即摘（messages.ts 源锚 + CSS 锚）", () => {
    expect(css).toMatch(/\.thinking-live \.thinking-icon,\s*\n\s*\.thinking-live \.thinking-label\s*\{[^}]*animation:\s*sd-thinking-breathe var\(--sd-motion-breathe-cycle\)/);
    expect(css).toMatch(/@keyframes sd-thinking-breathe\s*\{[\s\S]*?50%\s*\{\s*\n\s*opacity:\s*0\.45/);
    expect(messagesSrc).toContain('summary.classList.add("thinking-live")');
    expect(messagesSrc).toContain('classList.remove("thinking-live")');
  });

  it("完成收束：is-settling 仅实时完成路径挂（assistant + 非重放 + 非工具中间轮）——历史批量零动画风暴", () => {
    expect(css).toMatch(/\.message-assistant\.is-settling \.message-body::after\s*\{[^}]*animation:\s*sd-settle-line var\(--sd-motion-settle\)/);
    // 【批 O1/#184 重锚】轮位豁免：stopReason=toolUse 工具中间轮不挂（翻译单点 =
    // PiBridge.buildUiMessage toolTurn）——agent 循环一消息一工具形态下每消息 finalize
    // 曾误挂「会话结束」线（#159 run 粒度语义的消息粒度落点修正）。
    expect(messagesSrc).toContain('if (!wasFinal && message.role === "assistant" && this.liveStreamed && !message.toolTurn) this.root.classList.add("is-settling")');
    // 流式块工厂路径置位（fromUiMessage 静态构造不经此——历史重放零动画风暴）
    expect(messagesSrc).toContain("this.liveStreamed = true;");
    // 静态构造（历史重放）不挂：fromUiMessage 路径零 is-settling 挂载
    const view = MessageView.fromUiMessage(
      { id: "h1", role: "assistant", blocks: [{ type: "text", text: "历史" }], timestamp: 1 },
      () => {},
    );
    expect(view.root.classList.contains("is-settling")).toBe(false);
  });

  it("【批 O1/#184】工具中间轮（toolTurn）豁免 is-settling；终轮照挂（#159 消息粒度→轮位化修正）", () => {
    // 流式块工厂路径（liveStreamed 置位）——消息粒度判据的轮位豁免面
    const liveTurn = new MessageView("tt1", "assistant", () => {});
    liveTurn.textDelta(0, "中间轮正文");
    liveTurn.finalize({ id: "tt1", role: "assistant", blocks: [{ type: "text", text: "中间轮正文" }], timestamp: 1, toolTurn: true });
    expect(liveTurn.root.classList.contains("is-settling")).toBe(false); // 工具中间轮零收束线
    const finalTurn = new MessageView("tt2", "assistant", () => {});
    finalTurn.textDelta(0, "终轮正文");
    finalTurn.finalize({ id: "tt2", role: "assistant", blocks: [{ type: "text", text: "终轮正文" }], timestamp: 2 });
    expect(finalTurn.root.classList.contains("is-settling")).toBe(true); // 终轮（零 toolTurn 携带）照挂
  });

  it("跳转命中 flash：命中背景 0.9s 淡出（fake timers 时序——类挂载/消隐 + 重挂零叠加）", () => {
    stubMatchMedia(true);
    const el = document.createElement("div");
    document.body.appendChild(el);
    flashHit(el);
    expect(el.classList.contains("sd-hit-flash")).toBe(true);
    vi.advanceTimersByTime(HIT_FLASH_MS - 1);
    expect(el.classList.contains("sd-hit-flash")).toBe(true); // 0.9s 内可见
    vi.advanceTimersByTime(1);
    expect(el.classList.contains("sd-hit-flash")).toBe(false); // 消隐
    expect(css).toMatch(/\.sd-hit-flash\s*\{[^}]*animation:\s*sd-hit-flash var\(--sd-motion-settle\)/);
    // 门控关 = 零动作
    stubMatchMedia(false);
    const off = document.createElement("div");
    flashHit(off);
    expect(off.classList.contains("sd-hit-flash")).toBe(false);
    // 会话行命中接线（源锚）：click 路径携行元素
    expect(sessionsSrc).toContain("flashHit(hitRow)");
  });
});

describe("Issue #160 词分区 stagger 参数化 + 增量水位线", () => {
  it("参数导出面（R37 先例口径）：48 词/区 + 6ms 步长 + 48ms 封顶（驱动常量；判据 = 本文件字面量，P-18 分离）", () => {
    expect(REVEAL_ZONE_WORDS).toBe(48);
    expect(REVEAL_STAGGER_STEP_MS).toBe(6);
    expect(REVEAL_STAGGER_CAP_MS).toBe(48);
  });

  it("错峰延迟算术：区序 × 6ms 封顶 48ms（0 区零延迟——瀑布感来自参数而非手调）", () => {
    expect(revealStaggerDelay(0)).toBe(0);
    expect(revealStaggerDelay(1)).toBe(6);
    expect(revealStaggerDelay(2)).toBe(12);
    expect(revealStaggerDelay(7)).toBe(42);
    expect(revealStaggerDelay(8)).toBe(48); // 封顶
    expect(revealStaggerDelay(100)).toBe(48); // 超界恒封顶
  });

  it("词数计量：空白分隔 token 计数（空文本 0；CJK 无空格整体计 1——保守口径）", () => {
    expect(countWords("")).toBe(0);
    expect(countWords("   ")).toBe(0);
    expect(countWords("one two three")).toBe(3);
    expect(countWords("中文整段无空格")).toBe(1);
  });

  it("水位线注入：commitStable 逐块按累计词位定区写 --sd-reveal-delay（增量水位线——已 reveal 零重复）", () => {
    stubMatchMedia(false); // 文本渲染面零动效依赖（reveal 类挂载与门控独立）
    const queue: Array<(t: number) => void> = [];
    vi.stubGlobal("requestAnimationFrame", (cb: (t: number) => void) => {
      queue.push(cb);
      return queue.length;
    });
    const view = new MessageView("m1", "assistant", () => {});
    view.textDelta(0, "alpha words here\n\nbeta words follow soon\n\ngamma words finish the zone crossing");
    // 流式渲染泵冲刷：rAF 帧逐批排干（commitStable 随帧执行）
    for (let i = 0; i < 6 && queue.length > 0; i++) {
      const batch = queue.splice(0);
      for (const cb of batch) cb(0);
    }
    vi.advanceTimersByTime(150); // 节流档兑底（>8KB 100ms 档之下默认 rAF 路径）
    const md = view.root.querySelector(".md") as HTMLElement;
    const blocks = [...md.children].filter((c): c is HTMLElement => c instanceof HTMLElement && c.classList.contains("md-reveal"));
    expect(blocks.length).toBeGreaterThanOrEqual(2); // 多稳定块（逐块独立 delay 注入）
    for (const block of blocks) {
      expect(block.style.getPropertyValue("--sd-reveal-delay")).toMatch(/^(\d+)ms$/);
    }
    // 源锚：水位线只进（revealWatermarkWords 累计）+ 消费 --sd-reveal-delay 注入
    expect(messagesSrc).toContain("revealWatermarkWords");
    expect(messagesSrc).toContain('--sd-reveal-delay", `${delayMs}ms`');
    expect(css).toMatch(/animation-delay:\s*var\(--sd-reveal-delay, 0ms\)/);
  });
});

describe("Issue #161 控件密度从字号派生", () => {
  it("密度派生 token：字号 × 系数（13px 基号零漂移锚——标准档 28px / 小钮档 24px）", () => {
    expect(rootBlock).toMatch(/--sd-ctl-h:\s*round\(calc\(var\(--sd-font-size\) \* 2\.15\), 1px\)/);
    expect(rootBlock).toMatch(/--sd-ctl-h-sm:\s*round\(calc\(var\(--sd-font-size\) \* 1\.85\), 1px\)/);
    // 13px 基号算术：round(13 × 2.15) = 28 / round(13 × 1.85) = 24（期望值可推导口径）
    expect(Math.round(13 * 2.15)).toBe(28);
    expect(Math.round(13 * 1.85)).toBe(24);
  });

  it("消费面：行盒/行高/图标钮走标准档；底部双小钮走小钮档（字号联动等比）", () => {
    expect(css).toMatch(/\.header-row\s*\{[^}]*min-height:\s*var\(--sd-ctl-h\)/);
    expect(css).toMatch(/\.session-name\s*\{[^}]*line-height:\s*var\(--sd-ctl-h\)/);
    expect(css).toMatch(/\.header-actions > button\s*\{[^}]*width:\s*var\(--sd-ctl-h\)[^}]*height:\s*var\(--sd-ctl-h\)/);
    expect(css).toMatch(/#btn-send\s*\{[^}]*width:\s*var\(--sd-ctl-h-sm\)[^}]*height:\s*var\(--sd-ctl-h-sm\)/);
    expect(css).toMatch(/#btn-aside\s*\{[^}]*width:\s*var\(--sd-ctl-h-sm\)[^}]*height:\s*var\(--sd-ctl-h-sm\)/);
  });

  it("豁免清单哨兵：控件密度裸 px 清零（28px/24px 控件字面仅存派生档 token 定义注释外零命中）", () => {
    const exec = stripComments(css);
    expect(exec).not.toMatch(/(?:width|height|min-height|line-height):\s*28px/);
    expect(exec).not.toMatch(/(?:width|height|min-height):\s*24px/);
  });
});

describe("Issue #162 webview 文案 i18n 化（d() 单源 + 双语包 + CLDR 复数）", () => {
  afterEach(() => {
    setLocale(undefined); // 复位缺省包
  });

  it("zh-CN 缺省包：d() 查询命中中文文案；未知键返键名自身（开发期可见不静默）", () => {
    setLocale(undefined);
    expect(currentLocale()).toBe("zh-CN");
    expect(d("tool.status.running")).toBe("进行中");
    expect(d("thinking.running")).toBe("思考中…");
    expect(d("model.menu.loading")).toBe("加载可用模型…");
    expect(d("error.switchModelFailed")).toBe("切换模型失败，已回滚");
    expect(d("nonexistent.key")).toBe("nonexistent.key");
  });

  it("locale 推送切换：en* → en 包；其余/未知 → zh-CN 缺省（旧宿主不发零漂移）", () => {
    setLocale("en");
    expect(d("tool.status.running")).toBe("Running");
    setLocale("en-GB");
    expect(currentLocale()).toBe("en");
    setLocale("zh-cn");
    expect(currentLocale()).toBe("zh-CN");
    setLocale("fr");
    expect(currentLocale()).toBe("zh-CN"); // 未知 locale 回缺省包
  });

  it("CLDR 复数：en one/other 各一（zh 恒 other）——计数文案永远语法正确", () => {
    setLocale("en");
    expect(d("tool.foldExpand", { n: 1, count: 1 })).toBe("Show 1 more line"); // one
    expect(d("tool.foldExpand", { n: 5, count: 5 })).toBe("Show 5 more lines"); // other
    expect(d("thinking.chars", { n: 1, count: 1 })).toBe("1 char");
    expect(d("thinking.chars", { n: 42, count: 42 })).toBe("42 chars");
    setLocale("zh-CN");
    expect(d("tool.foldExpand", { n: 1, count: 1 })).toBe("展开剩余 1 行"); // zh 恒 other
    expect(d("tool.foldExpand", { n: 5, count: 5 })).toBe("展开剩余 5 行");
  });

  it("占位插值：{n} 参数替换；缺参保留原文占位（可诊断）", () => {
    expect(d("thinking.elapsedLive", { n: 7 })).toBe("已思考 7 秒");
    expect(d("tool.group.thinking", { n: 3 })).toBe("思考 × 3");
    expect(d("thinking.elapsedLive")).toContain("{n}");
  });

  it("构建分发口径：键表一份 + 两包同序等长（按序数组——缺项回退缺省包判据面）", () => {
    const zhPack = (fs.readFileSync(path.join(root, "webview", "i18n.ts"), "utf8").match(/const PACK_ZH_CN: I18nPackEntry\[\] = \[([\s\S]*?)\n\];/) ?? ["", ""])[1];
    const enPack = (fs.readFileSync(path.join(root, "webview", "i18n.ts"), "utf8").match(/const PACK_EN: I18nPackEntry\[\] = \[([\s\S]*?)\n\];/) ?? ["", ""])[1];
    const zhEntries = (zhPack.match(/^\s*(?:"|{)/gm) ?? []).length;
    const enEntries = (enPack.match(/^\s*(?:"|{)/gm) ?? []).length;
    expect(zhEntries).toBeGreaterThan(0);
    expect(enEntries).toBe(zhEntries); // 两包同序同长（序号即语言包下标）
    // 消费面接线：main.ts config 载荷驱动 setLocale（locale 热更单源）
    expect(mainSrc).toContain("setLocale(msg.locale)");
  });
});

describe("Issue #163/#164 thinking 时态词形族 + 运行活文案", () => {
  const flushFrame = (): void => {
    vi.advanceTimersByTime(120);
  };

  // 【批 M/#177 重锚】驱动字面量：thinking 计时面随 #177 改共乘流动 ticker（100ms 拍，
  // 0.1s 位参数化）——1s THINKING_TICK_MS 整数跳退役；推进量 = 测试侧字面量（P-18 驱动面），
  // 期望文案字面锚定流动语义（「已思考 1.1 秒」= 1120ms 起表 + 120ms flushFrame 后首拍）。
  it("进行态：起表即「思考中…」→ 1s 起 0.1s 位流动「已思考 N.N 秒」（单点文本更新，fake timers）", () => {
    stubMatchMedia(false); // 门控关——纯文案面零动效依赖
    const view = new MessageView("t1", "assistant", () => {});
    view.thinkingDelta(0, "thinking content");
    flushFrame();
    const label = view.root.querySelector(".thinking-label") as HTMLElement;
    expect(label.textContent).toBe("思考中…");
    vi.advanceTimersByTime(1000);
    expect(label.textContent).toBe("已思考 1.1 秒"); // t=1120（120 flushFrame + 1000）
    vi.advanceTimersByTime(2000);
    expect(label.textContent).toBe("已思考 3.1 秒"); // t=3120——0.1s 位随推进流动
  });

  it("完成定格：finalize 冻结「思考了 N 秒」常驻 + 呼吸摘除（完成即停）", () => {
    stubMatchMedia(false);
    const view = new MessageView("t2", "assistant", () => {});
    view.thinkingDelta(0, "thought");
    flushFrame();
    vi.advanceTimersByTime(5000); // 已思考 5.1 秒（流动态）
    view.finalize({
      id: "t2",
      role: "assistant",
      blocks: [{ type: "thinking", text: "thought" }],
      timestamp: 1_770_000_000_000,
    });
    const label = view.root.querySelector(".thinking-label") as HTMLElement;
    expect(label.textContent).toMatch(/^思考了 5 秒$/); // 定格（Math.round(5.12) = 5——#163 口径零变化）
    expect(label.classList.contains("status-running")).toBe(false);
    expect((view.root.querySelector("summary") as HTMLElement).classList.contains("thinking-live")).toBe(false);
    // 冻结后计时器停：再推进零变化
    vi.advanceTimersByTime(10_000);
    expect(label.textContent).toMatch(/^思考了 5 秒$/);
  });

  it("定格交接：终稿重建（不一致重放路径）携带冻结值——「思考了 N 秒」随重建不丢", () => {
    stubMatchMedia(false);
    const view = new MessageView("t3", "assistant", () => {});
    view.thinkingDelta(0, "streamed thought prefix");
    flushFrame();
    vi.advanceTimersByTime(2000);
    // 不一致终稿 → 重放路径：新视图 adoptTiming 交接冻结值
    view.finalize({
      id: "t3",
      role: "assistant",
      blocks: [{ type: "thinking", text: "streamed thought prefix plus final tail" }],
      timestamp: 1_770_000_000_000,
    });
    const label = view.root.querySelector(".thinking-label") as HTMLElement;
    expect(label.textContent).toMatch(/^思考了 2 秒$/); // 冻结值跨重建交接（不杜撰不丢失）
  });

  it("无时源回退：历史重放（fromUiMessage 静态构造）零耗时显示——「思考过程」形态不杜撰", () => {
    const view = MessageView.fromUiMessage(
      {
        id: "h2",
        role: "assistant",
        blocks: [{ type: "thinking", text: "历史思考内容" }],
        timestamp: 1_770_000_000_000,
      } satisfies UiMessage,
      () => {},
    );
    expect((view.root.querySelector(".thinking-label") as HTMLElement).textContent).toBe("思考过程");
  });

  // 【批 P16/#217 改锚】原「500ms trailing 节流刷新」断言改锚 10Hz 流动拍口径（#217：计数
  // 刷新并入 onFlowTick 与计时同拍；节流句柄退役）——改锚语义核留痕：①首写时点由节流窗兑底
  // （500ms 后）迁首流动拍（≤100ms）——「不重扫全量」增量口径不变；②源锚（appendDelta 累加
  // charCount）不变；③终稿随摘要覆盖/定格后不刷计数语义不变（smooth-counter ② 例锚定）。
  it("字符计数：流式增量计数随流动拍刷新（onFlowTick 10Hz 同拍——不重扫全量）", () => {
    stubMatchMedia(false);
    const view = new MessageView("t4", "assistant", () => {});
    view.thinkingDelta(0, "12345678"); // 8 字符
    const snippet = view.root.querySelector(".thinking-snippet") as HTMLElement;
    expect(snippet.textContent).toBe(""); // 拍点前不刷（到达瞬间零跳变——#176 显示值分离）
    flushFrame(); // 120ms → 首流动拍（t=100）
    expect(snippet.textContent).toBe("8 字符");
    view.thinkingDelta(0, "90"); // 增量 +2（不重扫全量）
    expect(snippet.textContent).toBe("8 字符"); // 拍点前保持（拍点驱动）
    vi.advanceTimersByTime(500); // +2 小增量：400ms min 档 4 拍短爬升 → 观察位 500ms 即达终值
    expect(snippet.textContent).toBe("10 字符");
    // 源锚：增量口径（appendDelta 累加 charCount——零全量重扫）
    expect(messagesSrc).toContain("this.charCount += delta.length");
  });

  it("刷新不进渲染热路径：thinking 计时面零 rAF 调度（R37/elapsed 先例口径——源面结构断言）", () => {
    const src = messagesSrc;
    const start = src.indexOf("private refreshLiveElapsed(): void {");
    const end = src.indexOf("}", src.indexOf("this.labelEl.textContent = d(\"thinking.elapsedLive\"", start));
    const body = src.slice(start, end);
    expect(body).not.toMatch(/requestAnimationFrame|renderMarkdown|renderTailText/); // 单点 textContent 更新
  });
});

describe("Issue #165 加载态动效（骨架脉冲 + 不确定进度）", () => {
  it("模型菜单骨架：加载面 = 占位行 shimmer + 文本注记保留可访问语义（role=status；数据到达零残留——renderModelMenu 全量重建单源）", () => {
    expect(modelMenuSrc).toContain('box.setAttribute("role", "status")');
    expect(modelMenuSrc).toContain('row.className = "sd-skeleton-row"');
    expect(modelMenuSrc).toContain('note(d("model.menu.loading"))');
    expect(css).toMatch(/\.sd-skeleton-row\s*\{[^}]*height:\s*var\(--sd-ctl-h\)/); // 密度派生联动
    expect(css).toMatch(/\.sd-skeleton-row::after\s*\{[^}]*animation:\s*sd-skeleton-shimmer var\(--sd-motion-skeleton-cycle\)/);
    expect(css).toMatch(/\.sd-skeleton-row\s*\{[^}]*background:\s*var\(--sd-hover-fill\)/); // 静态结构面（关动效仍可见）
  });

  it("不确定进度：会话切换在途细条 indeterminate 滑动 + 文本注记 role=status（源锚——恒驻槽位 + 权威复位）", () => {
    expect(composerLayoutSrc).toContain('switchPendingEl.id = "switch-session-pending"'); // 【批 P11 迁出重锚】槽位源锚随域体归 composerLayout.ts（main.ts 调用面不变）
    expect(composerLayoutSrc).toContain('switchPendingEl.setAttribute("role", "status")');
    expect(composerLayoutSrc).toContain('switchPendingBar.className = "sd-progress-indeterminate"');
    expect(composerLayoutSrc).toContain("正在切换会话…");
    expect(sessionsSrc).toContain("beginSwitchSessionFeedback()"); // 行选中派发点
    expect(mainSrc).toContain("endSwitchSessionFeedback(); // Issue #165（批 M4）：切换在途加载面复位（权威重建到达）");
    expect(css).toMatch(/\.sd-progress-indeterminate::after\s*\{[^}]*animation:\s*sd-progress-slide var\(--sd-motion-progress-cycle\)/);
  });

  it("门控：骨架/进度动效驻 no-preference 正向包裹（关动效 = 静态呈现结构——基底规则独立于包裹）", () => {
    const positive = css.slice(css.indexOf("@media (prefers-reduced-motion: no-preference)"));
    expect(positive).toMatch(/\.sd-skeleton-row::after\s*\{/);
    expect(positive).toMatch(/\.sd-progress-indeterminate::after\s*\{/);
    // 基底结构规则独立于任何正向包裹（静态可见性不随门控消失——逐包裹区间核验）
    const exec = stripComments(css);
    const wrapped: string[] = [];
    const re = /@media \(prefers-reduced-motion: no-preference\) \{/g;
    for (let m = re.exec(exec); m !== null; m = re.exec(exec)) {
      let depth = 1;
      let i = m.index + m[0].length;
      while (i < exec.length && depth > 0) {
        if (exec[i] === "{") depth += 1;
        else if (exec[i] === "}") depth -= 1;
        i += 1;
      }
      wrapped.push(exec.slice(m.index, i));
    }
    expect(wrapped.length).toBeGreaterThan(0);
    for (const block of wrapped) {
      expect(block, "基底规则不得驻正向包裹（静态面）").not.toMatch(/\.sd-skeleton-row\s*\{(?!:)/);
      expect(block).not.toMatch(/\.sd-progress-indeterminate\s*\{(?!:)/);
    }
    expect(exec).toMatch(/\.sd-skeleton-row\s*\{[^}]*background:\s*var\(--sd-hover-fill\)/);
  });
});

describe("Issue #157 CSS 面：正向包裹收编 + 宿主开关全熄（computed style 断言）", () => {
  it("宿主开关 computed style：body.sd-motion-off 下 animation/transition 零执行（真实级联断言）", () => {
    // 以 styles.css 宿主开关节规则原文注入 jsdom 级联（jsdom 支持简单类选择器 computed 面；
    // @media 包裹层 jsdom 不忠实模拟——OS 层以静态源断言锚定，本例锚宿主层）。
    const ruleText = (css.match(/body\.sd-motion-off,\s*\nbody\.sd-motion-off \*\s*\{[\s\S]*?\n\}/) ?? [""])[0];
    expect(ruleText).not.toBe("");
    document.body.classList.add("sd-motion-off");
    const style = document.createElement("style");
    style.textContent = `${ruleText}\n.probe { animation: sd-spin 1s linear infinite; transition: opacity 60ms; }`;
    document.head.appendChild(style);
    const probe = document.createElement("div");
    probe.className = "probe";
    document.body.appendChild(probe);
    const cs = getComputedStyle(probe);
    expect(cs.animationName).toBe("none"); // 全动效熄（宿主开关层）
    expect(cs.animationDuration).toBe("0s");
    expect(cs.transitionDuration).toBe("0s");
    style.remove();
    probe.remove();
    document.body.classList.remove("sd-motion-off");
  });

  it("OS 正向包裹：全部非必要动效声明驻 no-preference（reduce 块零残留——静态源断言）", () => {
    expect(css.match(/@media \(prefers-reduced-motion: reduce\)/g) ?? []).toHaveLength(0);
    expect((css.match(/@media \(prefers-reduced-motion: no-preference\)/g) ?? []).length).toBeGreaterThanOrEqual(11);
  });
});
