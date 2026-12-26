// 动效门控与出入场编排（Issue #157 三层门控 + #158 出入场编排协议，批 M4）。
// 供弹层家族（model-menu/usage-card/sessions-menu/send-mode-menu——#156 落地面）、
// 状态「活着」动效族（#159）与跳转命中 flash 消费；CSS 面分档 token 见 styles.css
// 批 M4 动效 token 节（JS/CSS 双面同口径——判据单源 = 本模块 + styles.css 正向包裹区）。
// jsdom 无 matchMedia → OS 正向查询不可得 → 门控判「关」（零延迟降级路径——既有
// hidden 同步断言面零破坏；动效开路径测试以 matchMedia 桩驱动）。

/** Issue #160：词分区 reveal 参数（导出可测常量，R37 先例口径——驱动行为用；
 * 门禁判据一律测试侧字面量独立锚定，P-18 判据/驱动分离）。 */
export const REVEAL_ZONE_WORDS = 48;
/** Issue #160：区间错峰步长（6ms——正文「区间间隔 6ms」字面）。 */
export const REVEAL_STAGGER_STEP_MS = 6;
/** Issue #160：错峰封顶（48ms——正文「封顶 48ms」字面）。 */
export const REVEAL_STAGGER_CAP_MS = 48;

/** Issue #158：出场超时兜底（+80ms——transitionend 未达时的移除兑底）。 */
export const MOTION_EXIT_FALLBACK_MS = 80;

/** Issue #159：跳转命中 flash 消隐时长（0.9s——与完成收束同档 token 化时长）。 */
export const HIT_FLASH_MS = 900;

/** Issue #164：thinking 进行态计时刷新粒度（1s——正文「1s 定时刷新」；TOOL_ELAPSED_TICK_MS
 * 500ms 先例同构：粗粒度刻意，不入流式渲染热路径）。 */
export const THINKING_TICK_MS = 1000;

/** Issue #164：thinking 头部字符计数节流刷新粒度（增量计数不重扫全量；节流面）。 */
export const THINKING_COUNT_REFRESH_MS = 500;

// ---------- Issue #157 三层动效门控（单源判据） ----------

/** 第二层：宿主动效开关（config 载荷 reduceMotion——旧宿主不发 → false = OS 层单独生效）。 */
let hostMotionOff = false;

/** 第一层：OS 偏好正向查询（no-preference 才动；matchMedia 不可得 = 判关安全降级）。 */
function osMotionPreferred(): boolean {
  try {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
    return window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
  } catch {
    return false;
  }
}

/** JS 门控单源（CSS/JS 双面同口径）：关 = 命令式动效直接终态（零延迟路径）。 */
export function motionEnabled(): boolean {
  return !hostMotionOff && osMotionPreferred();
}

/** 在播出场登记项（切换瞬间抑制的收敛钩子载体）。 */
interface PendingExit {
  finish: () => void;
}

/** 在播出场集（宿主开关切换到关 → 逐项即时收敛至终态回调——「正在播的动效直接跳终态」）。 */
const pendingExits = new Set<PendingExit>();

/**
 * 第二层消费点 + 第三层切换瞬间抑制（main.ts config 载荷驱动）：
 * 开 → 关：body 类即时挂（CSS 面全动效熄）+ 在播出场即时收敛（JS 面）；
 * 关 → 开：body 类摘除（全熄态无在播动效——无半截动画面）。
 */
export function applyHostMotionConfig(reduceMotion: boolean | undefined): void {
  const next = reduceMotion === true;
  if (next === hostMotionOff) return;
  hostMotionOff = next;
  document.body.classList.toggle("sd-motion-off", next);
  if (next) {
    for (const pending of [...pendingExits]) pending.finish(); // 切换瞬间抑制：直跳终态
  }
}

// ---------- Issue #158 出入场编排协议 ----------

/** 入场队列（同帧多元素单 rAF 批——防逐帧布局抖动）。 */
const enterQueue: HTMLElement[] = [];
let enterScheduled = false;

/**
 * 入场（#158 方案 1）：挂起始态类（sd-motion-in）→ 入队 → rAF 批量 →
 * getBoundingClientRect() 强制布局 → 摘起始态类（元素自然态即终态——单一过渡收敛）。
 * 门控关 = 零动作（元素直呈自然态，零起始类残留）。
 */
export function motionEnter(els: HTMLElement | readonly HTMLElement[]): void {
  if (!motionEnabled()) return;
  const list = Array.isArray(els) ? els : [els];
  if (list.length === 0) return;
  for (const el of list) el.classList.add("sd-motion-in");
  enterQueue.push(...list);
  if (enterScheduled) return;
  enterScheduled = true;
  requestAnimationFrame(() => {
    enterScheduled = false;
    const batch = enterQueue.splice(0, enterQueue.length);
    for (const el of batch) void el.getBoundingClientRect(); // 强制布局（同帧批量共享）
    for (const el of batch) el.classList.remove("sd-motion-in");
  });
}

/**
 * 出场（#158 方案 2）：挂出场类 + aria-hidden → transitionend（校验 target 与属性名，
 * 防冒泡误判）→ +80ms 超时兜底 → 回调内才移除 DOM / 置 hidden。
 * 门控关 = 零延迟直调 done（#158 方案 3——不因门控变慢）；重复出场幂等（在途零重挂）。
 */
export function motionExit(el: HTMLElement, done: () => void, property = "opacity"): void {
  if (!motionEnabled()) {
    done();
    return;
  }
  if (el.classList.contains("sd-motion-out")) return; // 出场在途：幂等不叠加
  el.setAttribute("aria-hidden", "true");
  el.classList.add("sd-motion-out");
  let finished = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const pending: PendingExit = {
    finish: () => {
      if (finished) return;
      finished = true;
      if (timer !== undefined) clearTimeout(timer);
      el.removeEventListener("transitionend", onEnd);
      pendingExits.delete(pending);
      el.classList.remove("sd-motion-out");
      done();
    },
  };
  const onEnd = (event: TransitionEvent): void => {
    // 校验 target 与属性名（冒泡自子元素的无关过渡不误判收尾）
    if (event.target !== el || event.propertyName !== property) return;
    pending.finish();
  };
  el.addEventListener("transitionend", onEnd);
  pendingExits.add(pending);
  timer = setTimeout(() => pending.finish(), MOTION_EXIT_FALLBACK_MS);
}

/**
 * Issue #159 方案 4：跳转命中 flash（0.9s 背景淡出——「闪你一下」定向反馈）。
 * 门控关 = 零动作；动画一次即收尾（类随定时器摘除，重复命中重挂零叠加）。
 */
export function flashHit(el: HTMLElement): void {
  if (!motionEnabled()) return;
  el.classList.remove("sd-hit-flash");
  void el.getBoundingClientRect(); // 重挂强制布局（动画重启起点确定性）
  el.classList.add("sd-hit-flash");
  setTimeout(() => el.classList.remove("sd-hit-flash"), HIT_FLASH_MS);
}

/**
 * Issue #160 方案 2：reveal 词分区错峰延迟（增量水位线口径）。
 * 判据 = 区间序号（累计词位 / 48 词区）× 6ms，封顶 48ms——瀑布感来自参数而非手调；
 * watermark 为调用方维护的累计已 reveal 词数（已 reveal 段落零重复动画：commit 一次性
 * 进 DOM 不重挂，水位线只前进）。
 */
export function revealStaggerDelay(zoneIndex: number): number {
  if (zoneIndex <= 0) return 0;
  return Math.min(zoneIndex * REVEAL_STAGGER_STEP_MS, REVEAL_STAGGER_CAP_MS);
}

/** Issue #160：词数计量（空白分隔 token 计数——CJK 无空格整体计 1 词的保守口径）。 */
export function countWords(text: string): number {
  const trimmed = text.trim();
  if (trimmed.length === 0) return 0;
  return trimmed.split(/\s+/).length;
}
