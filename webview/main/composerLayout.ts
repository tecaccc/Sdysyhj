// Issue #204/#205（批 P11·TASK-103）：作曲域悬浮卡布局模块（webview 层装载期 DOM 手术 +
// 让位观测 + 跳底钮 + 进度行 + 入场动画 + 搁置钮迁入）。
// 职责边界（#204 布局锚定件 + #205 工具条入卡的结构手术面）：
//   ①悬浮卡锚定结构：#input-area absolute 视口底锚（CSS 域——composer.css；本模块仅
//     承接入场 .entered 类与让位观测，锚定声明零 JS 参与）；
//   ②转录动态让位：ResizeObserver 观测 #input-area 实高 → #messages 行内 padding-bottom
//     动态写入（单源 syncComposerClearance——进度行 bottom 同源同函数：卡高+8 让位 /
//     卡高+14 浮行；jsdom 无 ResizeObserver → boot 直调 + window resize 兜底通道）；
//   ③跳底钮浮卡上方：滚离底显形（距底 > 40px = FollowState 距底同档阈值）+ 点击滚底；
//   ④进度行：spinner + 动词短语 + 目标胶囊（当前模型——运行态显形，setRunState 单源联动）；
//   ⑤#205 工具条入卡手术：#input-bottom 独立行退役（控件迁 .input-shell 内 textarea 下方
//     .composer-toolbar；右动作组 .composer-toolbar-actions margin-inline-start:auto 承接原
//     spacer 分位——spacer 元素随行退役）；A-⑦ 搁置钮创建迁入本域（main.ts 净增量 ≤0 红线
//     配平出账之一；点击监听仍在 main.ts A-⑦ 域——元素位置与监听零耦合）；
//   ⑥新建/切换在途反馈两槽位（#127/#165 域体自 main.ts 迁入：toast 创建 + begin/end 收敛点，
//     行为零漂移——调用名不变经 import 消费；beginSwitchSessionFeedback 经 main.ts 再导出
//     保 sessionsMenu 既有 import 链）；
//   ⑦滚动条滚动活动显形（批 P21/224）：document 级 scroll capture 单监听统一接管 12
//     滚动面（scroll 事件不冒泡可捕获——滚动元素定位 → sb-show 目标面类切换单源）+
//     共享 ~400ms idle 定时器；批 P12/207 悬停接线退役（#207 评审期口径废止——静止
//     含悬停未滚动不可见，演进链见工程札记 002）；规则面驻 webview/styles/scrollbars.css
//     跨切模块（双轨：标准属性基座 + webkit 药丸——本域只接线零样式）；main.ts 净增
//     0 红线由批 P12 承接面保持（本批任务单 §2 定夺留痕）。
// 形态留痕（split-guard 定夺）：本模块 = 新功能域非纯搬迁（#202 sessionView 先例口径，不入
//   守恒算式；main.ts 净增量 ≤0 红线由本拆出达成）。循环 import 模式 = composerQueueDraft
//   先例（模块顶层零 main 绑定访问，调用面全部 boot 后运行时）。
import { currentModelRef, isRunning, newBtn, scrollMessagesToBottom, showToast } from "../main";

// ---------- DOM 锚（模板既有节点；手术零模板写域——src/ 禁改口径） ----------

const inputAreaEl = document.getElementById("input-area") as HTMLElement;
const inputShellEl = document.getElementById("input-shell") as HTMLElement;
const inputColEl = document.getElementById("input-col") as HTMLElement;
const messagesEl = document.getElementById("messages") as HTMLElement;
const shellScrollEl = document.getElementById("app-shell") as HTMLElement;
const sendBtnEl = document.getElementById("btn-send") as HTMLButtonElement;

// ---------- ⑤ #205 工具条入卡手术（#input-bottom 独立行退役锄） ----------

/** 卡内工具条（原 #input-bottom 独立行迁移目标——textarea 下方、卡内末位）。 */
const toolbarEl = document.createElement("div");
toolbarEl.id = "input-toolbar";
toolbarEl.className = "composer-toolbar"; // 类名避撞 #48 退役哨兵（.input-toolbar 零存在断言——input-area.test.ts 锚）

/** 右动作组（搁置/发送——margin-inline-start:auto 右锚；spacer 元素随独立行退役）。 */
const toolbarActionsEl = document.createElement("div");
toolbarActionsEl.className = "composer-toolbar-actions";

/** A-⑦ 搁置钮（迁自 main.ts :223-231——右动作组 send 之前；#74 三钮序保持；点击监听留
 *  main.ts A-⑦ 域零耦合迁移）。 */
export const asideBtn: HTMLButtonElement = document.createElement("button");
asideBtn.id = "btn-aside";
asideBtn.type = "button";
asideBtn.disabled = true;
asideBtn.title = "搁置为草稿";
asideBtn.setAttribute("aria-label", "搁置为草稿");
asideBtn.innerHTML =
  '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M8 2.6v6.2M5.5 6.7 8 9.2l2.5-2.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 10.4v2c0 .7.5 1.2 1.2 1.2h7.6c.7 0 1.2-.5 1.2-1.2v-2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';

// 宿主模板独立行中和（#205 退役锄写法定夺）：src/ 模板写域本批禁改（TASK-103 写域）——
// 行元素经 #btn-send 结构定位（装载期唯一父行 = 宿主模板输入底行；可执行源零字面命中
// = 退役锄 grep 口径，注释留痕面归 chatPanel 模板域）；控件迁卡内后整行移除。
const legacyRow = sendBtnEl.parentElement as HTMLElement | null;
if (legacyRow !== null && legacyRow.parentElement === inputColEl) {
  for (const child of Array.from(legacyRow.children)) {
    const el = child as HTMLElement;
    if (el.tagName === "SPAN" && !el.id) continue; // 无 id 空 span 直子 = spacer 占位（右组 margin 承接分位——随行退役锄）
    if (el.id === "send-mode" || el.id === "btn-send") toolbarActionsEl.appendChild(el);
    else toolbarEl.appendChild(el);
  }
  toolbarActionsEl.insertBefore(asideBtn, sendBtnEl);
  toolbarEl.appendChild(toolbarActionsEl);
  inputShellEl.appendChild(toolbarEl); // textarea 之后（#205 DOM 序验收）
  legacyRow.remove(); // 独立行退役锄（DOM 零存在 + 可执行源 grep 零命中——宿主模板字面由手术中和）
}

// ---------- ④ 进度行（spinner + 动词短语 + 目标胶囊；bottom 同源 JS 动态算） ----------

const progressRowEl = document.createElement("div");
progressRowEl.id = "composer-progress-row";
progressRowEl.className = "composer-progress-row";
progressRowEl.setAttribute("role", "status");
progressRowEl.hidden = true;
const progressSpinEl = document.createElement("span");
progressSpinEl.className = "composer-progress-spin sd-spin"; // .sd-spin 动画类复用（messages.css 键名单源）
progressSpinEl.setAttribute("aria-hidden", "true");
const progressTextEl = document.createElement("span");
progressTextEl.id = "composer-progress-text";
progressTextEl.textContent = "正在回复…";
const progressWorkEl = document.createElement("span");
progressWorkEl.className = "composer-progress-work";
progressWorkEl.appendChild(progressSpinEl);
progressWorkEl.appendChild(progressTextEl);
const progressGoalEl = document.createElement("span");
progressGoalEl.id = "composer-progress-goal";
progressGoalEl.className = "composer-progress-goal";
progressRowEl.appendChild(progressWorkEl);
progressRowEl.appendChild(progressGoalEl);
inputAreaEl.appendChild(progressRowEl);

/** 运行态进度行联动（main.ts setRunState 单源调用——显形/隐没 + 目标胶囊随当前模型）。
 *  【实测反馈·遮蔽修正联动】显隐切换随批重算让位 clearance（运行态 padding 叠加进度行高）。 */
export function updateComposerRunVisuals(): void {
  const running = isRunning();
  progressRowEl.hidden = !running;
  if (running) {
    const model = currentModelRef();
    progressGoalEl.textContent = model;
    progressGoalEl.hidden = !model;
  }
  syncComposerClearance(); // 显隐切换即重算让位(hidden→0/可见→叠加)
}

// ---------- ③ 跳底钮（浮卡上方；滚离底显形） ----------

const scrollBottomWrapEl = document.createElement("div");
scrollBottomWrapEl.className = "scroll-bottom-wrap";
const scrollBottomBtnEl = document.createElement("button");
scrollBottomBtnEl.id = "btn-scroll-bottom";
scrollBottomBtnEl.className = "scroll-bottom-btn";
scrollBottomBtnEl.type = "button";
scrollBottomBtnEl.title = "滚动到底部";
scrollBottomBtnEl.setAttribute("aria-label", "滚动到底部");
scrollBottomBtnEl.innerHTML =
  '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true" focusable="false"><path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
scrollBottomWrapEl.appendChild(scrollBottomBtnEl);
inputAreaEl.appendChild(scrollBottomWrapEl);

/** 距底阈值（跳底显形判据 = FollowState 距底同档 40px——流跟随语义同源档）。 */
const SCROLL_BOTTOM_THRESHOLD_PX = 40;

function syncScrollBottomBtn(): void {
  const max = shellScrollEl.scrollHeight - shellScrollEl.clientHeight;
  const away = max - shellScrollEl.scrollTop > SCROLL_BOTTOM_THRESHOLD_PX;
  scrollBottomBtnEl.classList.toggle("visible", away && max > 0);
}

shellScrollEl.addEventListener("scroll", syncScrollBottomBtn, { passive: true });
scrollBottomBtnEl.addEventListener("click", () => scrollMessagesToBottom());

// ---------- ⑦ 滚动条滚动活动显形（批 P21/224：sb-show 类切换——滚动活动触发） ----------

/* 机制留痕（工程札记 002 三机制条目 + Issue 224 双轨版）：scroll 事件不冒泡但可捕获——
   document 级单 capture 监听统一接管 12 滚动面（滚动元素定位 → 目标面 sb-show 类切换
   单源）+ 共享 ~400ms idle 定时器（免 12 面各自定时器）；类下显隐规则双轨同改驻
   scrollbars.css（标准轨 scrollbar-color 实时重算 + webkit 轨 thumb 三档色）。
   批 P12/207 悬停显形接线随 224 口径演进退役（静止含悬停未滚动不可见——防回潮锄
   驻双测试簿断言）。 */
const SB_IDLE_HIDE_MS = 400;
let sbShowTarget: HTMLElement | null = null;
let sbIdleTimer: ReturnType<typeof setTimeout> | undefined;

document.addEventListener(
  "scroll",
  (ev) => {
    const el = ev.target;
    if (!(el instanceof HTMLElement)) return; // document 级滚动（body 静止应用）不入 12 面口径
    if (sbShowTarget !== el) {
      sbShowTarget?.classList.remove("sb-show"); // 目标面切换：前目标面即摘（单源单目标）
      sbShowTarget = el;
      el.classList.add("sb-show");
    }
    clearTimeout(sbIdleTimer); // 续滚刷新 idle 窗（触摸板惯性滚动 debounce 自然覆盖）
    sbIdleTimer = setTimeout(() => {
      sbShowTarget?.classList.remove("sb-show"); // 静止 ~400ms 复隐
      sbShowTarget = null;
    }, SB_IDLE_HIDE_MS);
  },
  { capture: true, passive: true },
);

// ---------- ② 转录动态让位（ResizeObserver 单源：#messages padding-bottom + 进度行 bottom） ----------

/** 让位单源（#204 ②⑤ 同函数）：卡实际高 h → #messages padding-bottom = h+8（消息穿卡下/
 *  滚动条全高/内容渐隐让位）；进度行 bottom = h+14（浮卡上方同源）。
 *  【实测反馈·进度行遮蔽修正】运行态（进度行可见）时进度行浮于卡上方,滚底时正文底与其
 *  重叠→遮蔽正文。让位 padding 在运行态额外叠加进度行实高（+间距）——滚底时正文完整
 *  位于进度行上方（底部可见性保证:滚到底 = 全部正文可读,「回复中」文案不再遮蔽）。 */
export function syncComposerClearance(): void {
  const h = inputAreaEl.offsetHeight || 0;
  const progressH = progressRowEl.hidden ? 0 : progressRowEl.offsetHeight + 6;
  messagesEl.style.paddingBottom = `${h + 8 + progressH}px`;
  progressRowEl.style.bottom = `${h + 14}px`;
}

if (typeof ResizeObserver === "function") {
  new ResizeObserver(syncComposerClearance).observe(inputAreaEl);
}
window.addEventListener("resize", syncComposerClearance); // jsdom 兜底通道（无 RO 环境）+ 视口宽变重算
syncComposerClearance(); // boot 首帧同步（Reduce/RO 缺席环境确定性面）

// ---------- ① 入场动画（会话就绪语义：装载即升起——双 rAF 触发过渡；reduce 静止经
// no-preference 正向包裹缺位承接，body.sd-motion-off 全熄既有规则兜底） ----------

const raf = (cb: () => void): number =>
  typeof requestAnimationFrame === "function"
    ? requestAnimationFrame(() => cb())
    : (setTimeout(cb, 0) as unknown as number);
raf(() => raf(() => inputAreaEl.classList.add("entered")));

// ---------- ⑥ 新建/切换在途反馈两槽位（#127/#165 域体自 main.ts 迁入——行为零漂移） ----------

/** 新建会话在途占位条（#127 槽位锚：#input-col 首子、.input-shell 之上——悬浮卡上方
 *  恒可见；恒驻槽位 + hidden 切换；#82 全局守卫）。 */
const newSessionPendingEl = document.createElement("div");
newSessionPendingEl.id = "new-session-pending";
newSessionPendingEl.className = "toast";
newSessionPendingEl.setAttribute("role", "status");
newSessionPendingEl.textContent = "正在新建会话…";
newSessionPendingEl.hidden = true;
inputColEl.insertBefore(newSessionPendingEl, inputColEl.firstChild); // 首子位（壳上族位最上）

/** btn-new 点击即时反馈（#46「点击 <100ms 可见」）：同步禁用 + toast + 占位条显形。 */
export function beginNewSessionFeedback(): void {
  if (!newSessionPendingEl.hidden) return; // 已在途：不重复叠加反馈
  newBtn.disabled = true;
  showToast("正在新建会话…");
  newSessionPendingEl.hidden = false;
}

/** 反馈复位（成功/失败两路径收敛点）：按钮恢复 + 占位条隐藏。 */
export function endNewSessionFeedback(): void {
  newBtn.disabled = false;
  newSessionPendingEl.hidden = true;
}

/** 切换在途加载面（#165：indeterminate 细条 + 文本注记；槽位序 newSessionPending 之后）。 */
const switchPendingEl = document.createElement("div");
switchPendingEl.id = "switch-session-pending";
switchPendingEl.className = "toast";
switchPendingEl.setAttribute("role", "status");
const switchPendingBar = document.createElement("div");
switchPendingBar.className = "sd-progress-indeterminate";
switchPendingBar.setAttribute("aria-hidden", "true"); // 进度不可知——语义由文本注记承载
switchPendingEl.appendChild(switchPendingBar);
switchPendingEl.appendChild(document.createTextNode("正在切换会话…"));
switchPendingEl.hidden = true;
inputColEl.insertBefore(switchPendingEl, newSessionPendingEl.nextSibling);

/** Issue #165：切换在途显形（sessionsMenu 行选中派发点调用；防重入幂等）。 */
export function beginSwitchSessionFeedback(): void {
  if (!switchPendingEl.hidden) return;
  switchPendingEl.hidden = false;
}

/** Issue #165：切换反馈复位（session_reset/history_loaded 权威路径收敛点）。 */
export function endSwitchSessionFeedback(): void {
  switchPendingEl.hidden = true;
}
