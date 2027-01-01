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

/** Issue #181（批 O1）：思考块展开/收回高度插值动画时长（200ms——Issue 正文「~200ms」字面档）。
 *  CSS 同值 token = --sd-motion-thinking-height-duration（tokens.css 批 O1 注记节）——双面互锚
 *  防漂移（#168 CARET_BLINK_CYCLE_MS 先例）；门禁判据一律测试侧字面量独立锚定
 *  （P-18 判据/驱动分离——本常量仅驱动兑底定时器）。
 *  【Issue #188（批 P2）】升格为工具卡高度动画共用时长（工具卡 body 内容高可变无 320px
 *  封顶——时长档沿用同值 200ms；CSS 侧共用 token --sd-motion-details-height-duration
 *  同值别名，见 tokens.css 批 P2 注记节——思考/工具卡两域时长双字面互锚）。 */
export const THINKING_HEIGHT_ANIM_MS = 200;

/** Issue #188（批 P2）：工具卡展开/收回高度动画时长（= 200ms——#181 同档沿用；
 *  CSS token --sd-motion-details-height-duration 同值互锚，JS/CSS 双面防漂移）。 */
export const DETAILS_HEIGHT_ANIM_MS = THINKING_HEIGHT_ANIM_MS;

/** Issue #174（批 K）：入场类清除兜底（animationend 未达时的摘类兜底）。动画 fill-mode
 *  none 自管终态（类滞留 ≠ 透明态）——本兜底仅收敛类残留面（重触发就绪）；值 = 入场时长
 *  120ms + 80ms 余量（与出场兜底同档口径）。jsdom/隐藏窗等无动画推进环境下即本路径生效。 */
export const MOTION_ENTER_CLASS_FALLBACK_MS = 200;

/** Issue #159：跳转命中 flash 消隐时长（0.9s——与完成收束同档 token 化时长）。 */
export const HIT_FLASH_MS = 900;

/** Issue #177（批 M）：running 态计时显示秒表式连续流动刷新粒度（100ms）。
 *  频率定值研发留痕：显示精度 0.1s（工具卡 formatElapsed 一位小数 / thinking 标签
 *  0.1s 位参数化）下 100ms 刷新 = 每次刷新显示位必变（Issue 正文「0.1s 精度下 10Hz
 *  更新 = 每次刷新数字必变 = 秒表丝滑感」判据）；#53 TOOL_ELAPSED_TICK_MS=500 与
 *  #164 THINKING_TICK_MS=1000 阶跳定值随本 Issue 退役（升频率不升精度——显示位数
 *  零变化，仅刷频；#53 正文「本 Issue 升频率,精度格式零变化」）；【批 P16/#217】#164
 *  计数面 500ms 节流（THINKING_COUNT_REFRESH_MS）亦随批退役并入本拍（计数与计时同拍
 *  10Hz——阶跳根活面收口，退役留痕见 THINKING_CHARS_SMOOTH_RATE_PER_MS 注）。
 *  驱动共乘单源：全部在计工具卡 + thinking 实例共享一个 ticker（messages.ts
 *  flowTicker——#155 共乘先例的实例间升级，禁每实例独立 setInterval×N）；更新体 =
 *  单 textContent 写（#53「不进流式渲染热路径」约束保持——多卡并发流量预算 =
 *  N 节点 × 10Hz textContent，远低于 60fps 帧预算）。
 *  降级面定夺（Issue 方案 6）研发留痕：隐藏 tab 流动继续、不挂 #143 式可见性门控
 *  ——时间流动属信息显示域（#157 装饰动效门控不适用，口径同 #176 数值插值）；interval
 *  驱动在后台 tab 由浏览器原生节流（≥1Hz）即天然降档（不可见期零白耗），且每拍
 *  显示值 = Date.now() 差值重算（非累计增量）——显形后首拍即权威值零漂移自愈，
 *  无需 #146/#143 的显形强刷挂点。 */
export const ELAPSED_FLOW_TICK_MS = 100;

/** Issue #176（批 L）：thinking 字符计数显示值追赶速率封顶（0.2 字符/ms = 200 字符/s）。
 *  研发定夺留痕：速率档原与 #164 500ms 节流采样面耦合取值；【批 P16/#217 重锚】采样面迁
 *  flowTicker 100ms 流动拍（#164 THINKING_COUNT_REFRESH_MS=500 节流随 Issue #217 退役——
 *  常量/节流句柄/stopTiming 清场同步收口，零新增定时器），速率档口径不变：+230 突发
 *  ≈ 1.15s 追赶窗 = 流动拍 11~12 步线性逼近（10Hz 每步 ≤20 字——逐字爬升观感，Issue 正文
 *  判据）；小增量（≤80 字符）落 SMOOTH_CHASE_MIN_MS 400ms 档 = 4 拍短爬升（10Hz 下可见的
 *  终值回归——观察位 500ms 即达权威终值，#164 终值回归零回退）。 */
export const THINKING_CHARS_SMOOTH_RATE_PER_MS = 0.2;

/** Issue #176（批 L）：thinking 字符计数追赶时长上限（特大单批增量追赶窗有界——显示值滞后
 *  不随增量无限拉长；thinking 长批常见数千字符，无界窗会累计成秒级滞后）。 */
export const THINKING_CHARS_SMOOTH_MAX_MS = 2400;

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

// ---------- Issue #158 出入场编排协议（【批 K/#174 重锚】入场 = animation 自管终态） ----------

/**
 * 入场（#158 方案 1 → Issue #174 批 K 重锚）：挂起始态类（sd-motion-in——styles.css
 * sd-pop-in 关键帧 from 即起始态、终态 = 元素自然态，fill-mode none 自管）→ animationend
 * 摘类（+200ms 兜底定时器双保险，MOTION_ENTER_CLASS_FALLBACK_MS）。门控关 = 零动作
 * （元素直呈自然态，零起始类残留）。
 *
 * 【#174 根因留痕】原形态「挂类 → rAF 强制布局 → 摘类」依赖 transition 且过渡属性声明在
 * 被摘除的类内（摘类后 after-change 态无 transition——按 CSS Transitions 起始规则入场过渡
 * 不发生）；摘类 rAF 依赖渲染机会——流式长任务饱和下被饿死，类滞留期间元素停留在类内声明
 * opacity:0 = 弹层呈透明态。animation 形态：动画自行推进至终态（opacity/transform 可合成器
 * 推进，主线程饱和不冻结）——类滞留无害、摘类提前亦无害（自然态即终态）；类清除仅保留
 * 重触发就绪语义，animationend 主路径 + 兜底定时器不再依赖 rAF 渲染机会。
 */
export function motionEnter(els: HTMLElement | readonly HTMLElement[]): void {
  if (!motionEnabled()) return;
  const list = Array.isArray(els) ? els : [els];
  if (list.length === 0) return;
  for (const el of list) {
    // Issue #182（弹层重开 AT 不可见）重开路径守卫单源：出场编排残留的 aria-hidden 先摘除
    // 再入场（四弹层 show* 入口共乘本编排——usageMeter 域外经此单源覆盖，任务单 TASK-086
    // 留痕；门控关路径出场零 aria-hidden 挂载 → 此处零操作）。
    if (el.hasAttribute("aria-hidden")) el.removeAttribute("aria-hidden");
    // 幂等重挂（flashHit 重挂同构）：在位类先摘 + 强制布局再挂——快速重开入场动画重启起点确定。
    if (el.classList.contains("sd-motion-in")) {
      el.classList.remove("sd-motion-in");
      void el.getBoundingClientRect();
    }
    el.classList.add("sd-motion-in");
    armEnterClassRemoval(el);
  }
}

/** 入场类清除单源（#174）：animationend 校验（target/动画名，防子元素冒泡误判）为主，
 *  MOTION_ENTER_CLASS_FALLBACK_MS 兜底定时器为辅——无渲染机会环境类残留有界。 */
function armEnterClassRemoval(el: HTMLElement): void {
  let settled = false;
  const finish = (): void => {
    if (settled) return;
    settled = true;
    el.removeEventListener("animationend", onEnd);
    el.classList.remove("sd-motion-in");
  };
  const onEnd = (event: AnimationEvent): void => {
    if (event.target !== el || event.animationName !== "sd-pop-in") return;
    finish();
  };
  el.addEventListener("animationend", onEnd);
  window.setTimeout(finish, MOTION_ENTER_CLASS_FALLBACK_MS);
}

/**
 * 出场（#158 方案 2）：挂出场类 + aria-hidden → transitionend（校验 target 与属性名，
 * 防冒泡误判）→ +80ms 超时兜底 → 回调内才移除 DOM / 置 hidden。
 * 门控关 = 零延迟直调 done（#158 方案 3——不因门控变慢）；重复出场幂等（在途零重挂）。
 * Issue #182（出场终态摘除）：aria-hidden 仅出场过渡期在位，pending.finish 为 transitionend/
 * 80ms 兑底双路径同点——终态摘除即重开预备（AT 可见性恢复；旧形态出场后 aria-hidden
 * 永驻 → 四弹层重开 hidden 翻 false 而内容对 AT 整体不可见，批 M4 回归）。
 */
export function motionExit(el: HTMLElement, done: () => void, property = "opacity"): void {
  if (!motionEnabled()) {
    done();
    return;
  }
  if (el.classList.contains("sd-motion-out")) return; // 出场在途：幂等不叠加
  // 【批 K/#174】入场在途先摘：入场 animation 运行期级联压过出场 transition（animation 优先
  // 于 transition）——先终止入场再挂出场，出场淡出可见性不被入场动画覆盖（重开快速关菜单面）。
  if (el.classList.contains("sd-motion-in")) el.classList.remove("sd-motion-in");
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
      el.removeAttribute("aria-hidden"); // Issue #182：出场终态摘除（双校验路径同点——重开 AT 可见性预备）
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
/**
 * Issue #181 方案 4（批 O1）：思考块展开/收回高度插值动画（max-height 0 ↔ 开启上限 var）。
 * 高度载体 = .thinking-text 的 max-height 本体——其 CSS 语义即「min(内容高, 320px 封顶)」：
 * transition 驱动 max-height，视觉高度 = min(内容高, 上限)，目标值常驻 CSS token
 * （--sd-thinking-max-height）零 JS 双字面；open 端自 0 起步、closed 端归 0，双端值均可计算。
 * #158 编排协议消费：门控关 = 瞬间到位直调 done（#158 方案 3 口径）；transitionend 校验
 * target/property（冒泡误判防，motionExit 同构）+ 兑底定时器（jsdom/无渲染机会环境收敛——
 * THINKING_HEIGHT_ANIM_MS + MOTION_EXIT_FALLBACK_MS）；切换瞬间在播动效直跳终态 =
 * pendingExits 登记（applyHostMotionConfig 关开关即时收敛——半截高度动画不留痕）。
 * 调用契约：open = 调用方先置 open=true（内容在位）再调；closed = done() 内置 open=false。
 * 在途幂等：sd-thinking-anim 类在位直接忽略（调用方拦截重复触发——半截反转防叠加）。
 * 【Issue #188（批 P2）】泛化底座：本函数成为 animateDetailsHeight 家族的 thinking 形态
 * 薄包装（家族接口见下）——高度目标 = var(--sd-thinking-max-height)（CSS token 单源）、
 * 在途类 = sd-thinking-anim；行为语义零变化（既有 thinking-block-window 断言面零重锚）。
 */
export function animateThinkingHeight(
  content: HTMLElement,
  direction: "open" | "closed",
  done: () => void
): void {
  animateDetailsHeight(content, direction, "var(--sd-thinking-max-height)", "sd-thinking-anim", done);
}

/**
 * Issue #188（批 P2）：展开/收回高度插值动画家族泛化（#181 机制向工具卡两消费面泛化——
 * 单卡 .toolcard-details 的 body + 组卡 .toolcard-group 的 body；「参照思考的伸展收缩」
 * 人类指令）。消费面 = messages.ts ToolCardView 单卡 + buildToolGroupCard 组卡。
 *
 * 高度载体研发定夺留痕（正文方案域二选一）：**max-height 0 ↔ 实测内容高过渡**（弃
 * grid-template-rows 0fr↔1fr 形态——fr 插值兼容面不均且与 #181 已验证实现异构；
 * max-height 形态全量复用 #158 编排协议的 transitionend 校验/兑底/幂等面）。「双端值
 * 可计算」契约：open 端 = `${el.scrollHeight}px`（内容实高——工具卡内容高可变无 thinking
 * 式 320px 封顶，展开即全量）；closed 端 = 0。openTarget 参数即此目标值单源注入
 * （thinking 形态 = var token；toolcard 形态 = scrollHeight 实测）。overflow 由 JS 动画期
 * inline hidden 承担（完成回调摘除还原），与 #181 同构。
 *
 * #158 编排协议全套同构：门控关 = 瞬间到位直调 done（方案 3 口径）；transitionend 校验
 * target/property=max-height（冒泡误判防，motionExit 同构）+ 兑底定时器
 * DETAILS_HEIGHT_ANIM_MS + MOTION_EXIT_FALLBACK_MS；pendingExits 登记（宿主动效开关
 * 切换在播动效直跳终态）；在途幂等（cls 在位零重入——半截反转防叠加）。
 * 调用契约：open = 调用方先置 open=true（内容在位）再调；closed = done() 内置 open=false
 * （调用方承担）。jsdom 无布局引擎（scrollHeight 恒 0）——测试侧 Object.defineProperty
 * 仿真（stubPreLayout 同口径）。
 */
export function animateDetailsHeight(
  content: HTMLElement,
  direction: "open" | "closed",
  openTarget: string,
  cls: string,
  done: () => void
): void {
  if (!motionEnabled()) {
    done();
    return;
  }
  if (content.classList.contains(cls)) return; // 在途幂等
  content.classList.add(cls);
  content.style.setProperty("overflow", "hidden"); // 动画期内容不外溢（完成回调摘除还原 CSS overflow-y）
  // 起始态确定性（motionEnter 强制布局同构）：先落起始值 → reflow → 过渡至目标值。
  content.style.setProperty("max-height", direction === "open" ? "0px" : openTarget);
  void content.getBoundingClientRect();
  content.style.setProperty("max-height", direction === "open" ? openTarget : "0px");
  let finished = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const pending: PendingExit = {
    finish: () => {
      if (finished) return;
      finished = true;
      if (timer !== undefined) clearTimeout(timer);
      content.removeEventListener("transitionend", onEnd);
      content.classList.remove(cls);
      content.style.removeProperty("max-height");
      content.style.removeProperty("overflow");
      pendingExits.delete(pending);
      done();
    },
  };
  const onEnd = (event: TransitionEvent): void => {
    // 校验 target 与属性名（冒泡自子元素的无关过渡不误判收尾——motionExit 同构）
    if (event.target !== content || event.propertyName !== "max-height") return;
    pending.finish();
  };
  content.addEventListener("transitionend", onEnd);
  pendingExits.add(pending);
  timer = setTimeout(() => pending.finish(), DETAILS_HEIGHT_ANIM_MS + MOTION_EXIT_FALLBACK_MS);
}

/**
 * Issue #188（批 P2）：工具卡展开/收回高度动画（animateDetailsHeight 家族 toolcard 形态
 * 薄包装）。高度目标 = `${body.scrollHeight}px`（内容实高——工具卡内容高可变无固定封顶；
 * open 端可计算 = 实测、closed 端 = 0，#181 契约同构）；在途类 = sd-toolcard-anim
 * （CSS 过渡规则 = toolcardsTyped.css 批 P2 节）。调用契约同 #181：open = 先置
 * details.open=true 再调；closed = done() 内置 open=false（调用方承担）。
 */
export function animateToolcardHeight(body: HTMLElement, direction: "open" | "closed", done: () => void): void {
  animateDetailsHeight(body, direction, `${body.scrollHeight}px`, "sd-toolcard-anim", done);
}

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
