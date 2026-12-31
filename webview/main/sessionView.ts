// Issue #202（批 P9·架构 A 阶段三）：webview 多会话视图域模块（消息分区/缓存/LRU/侧栏
// 运行态聚合快照）。职责边界（#202 正文四点 → 本域四面）：
//   ① 热会话即时视图交换（tryInstantSessionSwap——会话行点击点同步分区换显，零等待零
//     重载；池热判据 = session_activity 最新帧成员[池内非活动会话集，#201 阶段二聚合
//     帧数据面]；冷会话零介入——sessionsMenu 既有 #165 占位→history_loaded 通道承接）；
//   ② 消息分区缓存（attachSessionPartition——session_reset 权威承接点：缓存分区命中 =
//     分区即位零清场；同会话重置/无分区 = 冷语义[清场+权威重建]。切离分区自 #messages-col
//     摘挂、视图册与 DOM 子树整体驻留内存——切回零重载；LRU 上限 3 与池同步[池
//     MAX_ACTIVE_BRIDGES 缺省同源；驱逐退出信号 = activity 帧成员消失]）；
//   ③ 切回零重载判据（shouldSkipHistoryReload——分区消息 id 序列与权威 history 逐位相等
//     且无在途流式视图[冻结分区含半幅消息 = 后台已演进 → 权威重建兑底]）；
//   ④ 运行中切换冻结（切离分区自然冻结于最后一帧[#201 阶段二非活动事件不转发，本域对
//     在途旧会话帧丢弃兑现；后台续跑指示/完成收敛消费面 = sessionsMenu 经
//     onSessionActivityChange 联动行渲染]）。
// 形态留痕（split-guard 定夺）：appendMessageView/clearMessages/loadHistory 三函数体自
//   main.ts 迁入（25 行——分区化后本域函数，依赖经 bindSessionView 注入）；模块主体为
//   新增功能域（分区/缓存/LRU/activity 快照/乐观交换）。providerIconView #128 / sessionRoute
//   #201 先例口径：新功能域非纯搬迁，不入守恒算式（迁出 25 行静默丢失由 tsc 编译 + 渲染
//   回归测试咬住——补偿面在位）；main.ts 净增量 ≤0 红线由本拆出达成（2999 → 净减）。
import type { HostToWebview, RunState, UiMessage } from "../../src/panel/messages";
import { MessageView } from "../render/messages";

/** 分区缓存上限（池 LRU=3 同步——池 MAX_ACTIVE_BRIDGES 缺省同源；驱动行为值，判据字面 pin 于测试侧）。 */
const MAX_SESSION_PARTITIONS = 3;

/** 装载前哨兵分区键（首帧 session_reset 前的宿主帧渲染落点——正常时序 bind 先于任何宿主帧）。 */
const BOOT_PARTITION_ID = "__boot__";

/** 单会话视图分区（DOM 载体 + 视图册；切离 = 自 #messages-col 摘挂，子树与册驻留内存）。 */
interface SessionPartition {
  sessionId: string;
  root: HTMLElement;
  messageViews: Map<string, MessageView>;
  streamingViews: Map<string, MessageView>;
}

/** activity 聚合帧成员形态（#201 阶段二载荷——sessionsMenu 行渲染共源消费面）。 */
export interface SessionActivityEntry {
  sessionId: string;
  state: RunState;
  messageCount: number;
}

/** main.ts 装载期注入句柄（迁入函数体的依赖面 + 会话边界既有语义钩子）。 */
export interface SessionViewHost {
  /** 工具输出复制回调（MessageView 构造面——main.ts requestCopy 单源）。 */
  requestCopy: (toolCallId: string) => void;
  /** 消息追加后跟随滚动决策（main.ts applyFollowScroll 单源）。 */
  applyFollowScroll: () => void;
  /** 滚到流底（分区换显/历史载入的一次性定位——main.ts scrollMessagesToBottom 单源）。 */
  scrollMessagesToBottom: () => void;
  /** 会话边界语义钩子（#143 清泵 + #180 直发回声滚动标记撤销——main.ts 既有收敛点）。 */
  onSessionBoundary: () => void;
}

let host: SessionViewHost | null = null;
const messagesEl = document.getElementById("messages-col") as HTMLElement;
/** 分区注册表（Map 迭代序 = LRU 序——访问即重排至末位[最新]；显示分区永在册）。 */
const partitions = new Map<string, SessionPartition>();
/** 当前显示分区（null = 首帧 session_reset 前）。 */
let displayed: SessionPartition | null = null;
/** 乐观交换在途目标（session_reset 权威确认[attach 关窗] / error 兜底回退面）。 */
let provisionalTo: string | null = null;
/** 乐观交换前置显示会话（error 兜底回退目标 = 权威活动分区）。 */
let provisionalFrom: string | null = null;
/** activity 聚合快照（null = 未收帧[单实例形态/池未建立]——池热判据与驱逐同步零生效）。 */
let activityFrame: ReadonlyMap<string, { state: RunState; messageCount: number }> | null = null;
/** activity 变化监听集（sessionsMenu 侧栏行重渲染联动——main.ts 零接线面）。 */
const activityListeners = new Set<() => void>();

/** main.ts 装载期注入（单次绑定——首帧宿主消息到达前完成）。 */
export function bindSessionView(target: SessionViewHost): void {
  host = target;
}

// ---------- 迁入函数体（main.ts 原语义零漂移——分区化：活动分区面） ----------

/** 显示分区（无则惰性建哨兵分区并即位——首帧 session_reset 前宿主帧照旧渲染入流）。 */
function safePartition(): SessionPartition {
  if (displayed === null) {
    displayed = createPartition(BOOT_PARTITION_ID);
    partitions.set(BOOT_PARTITION_ID, displayed);
    messagesEl.appendChild(displayed.root); // 即位挂载（启动窗消息流渲染面——原直挂 messagesEl 语义承接）
  }
  return displayed;
}

/** 消息追加（main.ts 原函数体迁入——活动分区根承载 + 跟随滚动决策）。 */
export function appendMessageView(view: MessageView): void {
  const p = safePartition();
  p.messageViews.set(view.id, view);
  p.root.appendChild(view.root);
  host?.applyFollowScroll();
}

/** 消息清场（main.ts 原函数体迁入——活动分区清空；会话边界语义经 host 钩子保持）。 */
export function clearMessages(): void {
  const p = safePartition();
  p.messageViews.clear();
  p.streamingViews.clear();
  p.root.innerHTML = "";
  host?.onSessionBoundary();
}

/** 历史载入（main.ts 原函数体迁入——清场 + 权威重建 + 一次性滚底定位）。 */
export function loadHistory(messages: UiMessage[]): void {
  clearMessages();
  const onCopy = host?.requestCopy ?? (() => undefined);
  for (const message of messages) {
    appendMessageView(MessageView.fromUiMessage(message, onCopy));
  }
  host?.scrollMessagesToBottom();
}

// ---------- 活动分区访问面（main.ts dispatchRenderAction/壳卡消费） ----------

/** 活动分区终稿视图册（dispatchRenderAction message_final/toolcall_status 消费面）。 */
export function activeMessageViews(): Map<string, MessageView> {
  return safePartition().messageViews;
}

/** 活动分区流式视图册（dispatchRenderAction 流式族消费面）。 */
export function activeStreamingViews(): Map<string, MessageView> {
  return safePartition().streamingViews;
}

/** 活动分区 DOM 根（main.ts shell 输出卡追加面——分区化后消息流元素统一入分区根）。 */
export function activePartitionRoot(): HTMLElement {
  return safePartition().root;
}

// ---------- 分区生命周期（换显/缓存/LRU/驱逐） ----------

function createPartition(sessionId: string): SessionPartition {
  const root = document.createElement("div");
  root.className = "session-partition";
  return { sessionId, root, messageViews: new Map(), streamingViews: new Map() };
}

/** LRU 重排（访问即最新位；显示分区与缓存分区同册同序）。 */
function lruTouch(p: SessionPartition): void {
  partitions.delete(p.sessionId);
  partitions.set(p.sessionId, p);
}

/** 缓存上限（池 LRU=3 同步——迭代序首 = 最久未访问；显示分区免淘汰）。 */
function enforcePartitionCap(): void {
  while (partitions.size > MAX_SESSION_PARTITIONS) {
    const oldest = partitions.keys().next().value;
    if (oldest === undefined || oldest === displayed?.sessionId) break;
    partitions.delete(oldest);
  }
}

/** 换显单源：旧显示分区摘挂驻留（缓存语义）+ 目标即位 + 会话边界钩子 + 滚底定位。 */
function swapDisplayTo(target: SessionPartition): void {
  if (displayed !== null && displayed !== target && displayed.root.parentElement === messagesEl) {
    messagesEl.removeChild(displayed.root); // 摘挂不销毁（#202 正文③：非活动会话消息驻留内存分区）
  }
  if (target.root.parentElement !== messagesEl) messagesEl.appendChild(target.root);
  displayed = target;
  lruTouch(target);
  host?.onSessionBoundary();
  host?.scrollMessagesToBottom();
}

/**
 * session_reset 权威承接（#202 正文①/③收口点）：
 * - 缓存分区命中且非当前显示 → 即时视图交换（true——main 侧跳过 clearMessages，
 *   history 重建由 id 序列判据短路）；
 * - 当前显示 = 目标会话：点击乐观交换的权威确认 → true（分区即位即权威，零清场）；
 * - 同会话重置（刷新/崩溃重启重放/压缩）→ false（既有冷语义：清场 + 权威重建）；
 * - 无缓存分区 → false（冷建空分区 + 切离分区缓存化——main 侧 clearMessages 幂等 +
 *   history_loaded 权威重建；冷会话 #165 占位通道在 sessionsMenu 点击路径，与本点无关）。
 */
export function attachSessionPartition(sessionId: string): boolean {
  const current = displayed;
  if (current !== null && current.sessionId === sessionId) {
    // 点击乐观交换的权威确认：分区即位即权威（零清场——history 重建由 id 序列判据短路）；
    // 其余同会话重置（刷新/崩溃重启重放/压缩）= 既有冷语义（清场 + 权威重建）
    if (provisionalTo === sessionId) {
      provisionalTo = null;
      provisionalFrom = null;
      return true;
    }
    return false;
  }
  provisionalTo = null; // 权威到达（不同目标）——乐观窗关闭，权威态接管显示
  provisionalFrom = null;
  const existing = partitions.get(sessionId);
  if (existing !== undefined) {
    swapDisplayTo(existing);
    return true;
  }
  const fresh = createPartition(sessionId);
  partitions.set(sessionId, fresh);
  enforcePartitionCap();
  swapDisplayTo(fresh);
  return false;
}

/**
 * 点击点乐观视图交换（#202 正文①——Pendant 换 tab 同感）：池热[activity 帧成员]且分区
 * 缓存命中 → 同步换显（零等待——switch_session 照发指针换向，显示不等回程；池内命中
 * 换向零 RPC 零失败面）。未命中/非池热/活动行自点 → false（冷路径 #165 占位既有通道）。
 * 乐观窗兜底：session_reset 权威确认（attach 关窗）；error 帧到达 = 切换失败征兆 →
 * revertProvisionalSwap 回退权威活动分区。
 */
export function tryInstantSessionSwap(sessionId: string): boolean {
  if (displayed === null || displayed.sessionId === sessionId) return false;
  const target = partitions.get(sessionId);
  if (target === undefined) return false;
  if (activityFrame === null || !activityFrame.has(sessionId)) return false;
  provisionalFrom = displayed.sessionId;
  provisionalTo = sessionId;
  swapDisplayTo(target);
  return true;
}

/** error 帧兜底回退（乐观窗内切换失败征兆——显示回退权威活动分区[置前显示者]）。 */
export function revertProvisionalSwap(): void {
  if (provisionalTo === null || provisionalFrom === null) return;
  const from = provisionalFrom;
  provisionalTo = null;
  provisionalFrom = null;
  const back = partitions.get(from);
  if (back !== undefined) swapDisplayTo(back); // 回退目标分区被 LRU 淘汰（乐观窗内多跳边缘）→ 保持现显示（权威帧收敛兑底）
}

/**
 * 切回零重载判据（#202 正文③/验收 3）：归因会话 = 显示会话（sessionId 缺省归活动
 * [session_reset 后到达序——池快照帧不带路由字段]）且分区消息 id 序列与权威 history
 * 逐位相等且无在途流式视图（冻结分区半幅消息 = 后台已演进 → 权威重建兑底）。
 */
export function shouldSkipHistoryReload(messages: UiMessage[], sessionId: string | undefined): boolean {
  const p = displayed;
  if (p === null) return false;
  if (sessionId !== undefined && sessionId !== p.sessionId) return false;
  if (p.streamingViews.size > 0) return false;
  if (p.messageViews.size !== messages.length) return false;
  let i = 0;
  for (const id of p.messageViews.keys()) {
    if (id !== messages[i].id) return false;
    i++;
  }
  return true;
}

// ---------- activity 聚合快照（侧栏运行态数据面 + 分区驱逐同步） ----------

function frameEquals(
  a: ReadonlyMap<string, { state: RunState; messageCount: number }>,
  b: ReadonlyMap<string, { state: RunState; messageCount: number }>,
): boolean {
  if (a.size !== b.size) return false;
  for (const [id, v] of a) {
    const o = b.get(id);
    if (o === undefined || o.state !== v.state || o.messageCount !== v.messageCount) return false;
  }
  return true;
}

/**
 * session_activity 帧消费（#201 数据面 → #202 消费面）：全量替换快照 + 驱逐退出信号
 * （帧成员消失 = 出池——缓存分区同步退役[显示分区豁免：活动会话不在帧内]）+ 侧栏
 * 联动监听触发。帧内容零变化零联动（宿主已去重——防御性二次去重）。
 */
export function applySessionActivity(entries: SessionActivityEntry[]): void {
  const next = new Map(entries.map((e) => [e.sessionId, { state: e.state, messageCount: e.messageCount }]));
  if (activityFrame !== null && frameEquals(activityFrame, next)) return;
  activityFrame = next;
  for (const id of [...partitions.keys()]) {
    if (id !== displayed?.sessionId && !next.has(id)) partitions.delete(id);
  }
  enforcePartitionCap();
  for (const listener of activityListeners) listener();
}

/** 聚合快照读取面（sessionsMenu 行渲染/badge/置顶序共源；null = 未收帧恒非运行）。 */
export function getSessionActivity(): ReadonlyMap<string, { state: RunState; messageCount: number }> | null {
  return activityFrame;
}

/** activity 变化监听（sessionsMenu 侧栏行重渲染联动注册——main.ts 零接线面）。 */
export function onSessionActivityChange(listener: () => void): void {
  activityListeners.add(listener);
}

// ---------- 帧路由判据（main.ts handleHostMessage 守卫消费） ----------

/** 显示分区会话 id（帧路由判据面；null = 首帧前）。 */
export function displayedSessionId(): string | null {
  return displayed?.sessionId ?? null;
}

/**
 * 非显示会话帧守卫（#202 正文④冻结语义）：携带路由字段的旧会话在途帧（点击乐观交换
 * 窗内毫秒竞速窗——#201 阶段二非活动事件本就不转发，到达面极窄）且该会话有冻结分区
 * 在册 → 丢弃（分区冻结于最后一帧，切回由权威 history 重建兑底）。未知会话帧（启动窗
 * /池活动会话未收 reset）照旧渲染——单实例形态与启动序零回归。session_reset 权威承接
 * 帧恒放行（attach 触发器）。
 */
export function dropNonDisplayedSessionFrame(msg: HostToWebview): boolean {
  if (msg.kind === "session_reset") return false;
  const sid = (msg as { sessionId?: string }).sessionId;
  if (typeof sid !== "string" || sid === displayed?.sessionId) return false;
  const frozen = partitions.get(sid);
  return frozen !== undefined && frozen !== displayed;
}
