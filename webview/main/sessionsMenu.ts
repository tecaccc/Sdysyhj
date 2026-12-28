// 会话头部下拉域模块（Issue #86 侧栏退役收敛头部 + #97 键盘协议 + #108 两行卡式）。
// 【#113 凝聚域拆分】本文件 = webview/main.ts 会话域纯搬运（原 :214-226 DOM 引用/未读差分
// 状态 + :2942-3199 渲染交互体，逐字节零行为变更；台账 = docs/tasks/TASK-066-batch113-refactor.md）。
// 接线面：isRunning/newBtn/post 自 ../main 导入；renderSessions/applySessionsSnapshot 为
// main.ts 消费导出（run_state 翻转联动 + sessions_list 快照接入）。
import { CommandMenuState } from "../render/commandMenu";
import { flashHit, motionEnter, motionExit } from "../render/motion";
import type { SessionSidebarItem } from "../../src/panel/messages";
import { beginSwitchSessionFeedback, isRunning, newBtn, post } from "../main";

// ---------- 会话头部下拉（Issue #86：#session-sidebar 侧栏退役，导航收敛头部） ----------

/** 会话钮（触发钮）+ 会话面板（弹层）+ 徽标点（侧栏常驻状态点可见性补偿，main.ts 联动计数入 aria-label）。 */
const sessionsBtnEl = document.getElementById("btn-sessions") as HTMLButtonElement;
const sessionsMenuEl = document.getElementById("sessions-menu") as HTMLElement;
const sessionBadgeEl = document.getElementById("session-badge") as HTMLElement;

// Issue #183（U-12-4）三容器 listbox 契约修（sessions-menu 面）：容器直持「运行中」组头/
// 空态注记 div 等非 option 子元素 → 容器降 presentation + 渲染期重建内层 listbox（运行组
// 入 role=group 分节；空态注记留容器层；模板原 aria-label 随迁内层——sessions 域文案未收编
// i18n，#162 分期清单 docs/tasks/TASK-078 留痕面保持硬编码 zh；研发定夺留痕 TASK-086；
// 模板 chatPanel 写域外，装载期 DOM 手术为唯一落点）。
sessionsMenuEl.setAttribute("role", "presentation");
sessionsMenuEl.removeAttribute("aria-label");

/** 上帧快照（完成未读差分基准；首帧基线不整列标未读）。 */
let lastSessionsFrame: Map<string, number> | null = null;
/** 已知未读会话 id 集（点击切换即清除；宿主新帧不携带未读域，本地维护）。 */
const unreadSessionIds = new Set<string>();
let activeSessionId: string | null = null;

// ---------- 会话头部下拉：渲染与交互（Issue #86：侧栏形态退役，弹层族 + #97 键盘协议） ----------
// 弹层家族规格全量复用（#84 归位后单一真源）：--sd-popover-bg 实色背景 + --sd-shadow 投影
// + 头部向下锚定 top: calc(100%+4px)（底部弹层 bottom 锚的镜像变体）+ #82 [hidden] 守卫；
// 键盘协议 = CommandMenuState 复用（#97 先例第五实例：#85 send-mode-menu 同构——触发钮
// 焦点保持型 ↑/↓ 环绕高亮 / Enter 选中 / Esc 收起；pinned-query 契约恒 "/" 空过滤）。
// 数据面零改动：sessions_list/switch_session/new_session 协议与 SessionFileWatcher 原样。

/** 当前快照缓存（run_state 翻转/点击时重渲染用）。 */
let sessionsCache: SessionSidebarItem[] = [];

/** 新建入口行命令哨兵（CommandMenuState 条目 name 域；会话 id 域之外的合成键，双下划线隔离）。 */
const SESSION_NEW_COMMAND = "__new__";

/** #97 键盘状态机第五实例（cmd/file/model/send-mode 同源复用；开菜单即估，高亮默认首项）。 */
const sessionsMenu = new CommandMenuState();

/** 键盘导航面同步（model-menu syncModelMenuEntries 同构）：空集复位归零后重估（重开/数据
 *  刷新后高亮重置首项）；行 name = 会话 id + 新建哨兵（与 renderSessions 行序同源对齐）。 */
function syncSessionsMenuEntries(): void {
  sessionsMenu.onInput("/");
  sessionsMenu.setCommands([]);
  sessionsMenu.setCommands([...orderedSessions().map((s) => ({ name: s.id })), { name: SESSION_NEW_COMMAND }]);
}

/** 运行中置顶排序（单活动会话 FR-SESS-06：当前会话且运行态置顶；渲染与键盘条目同源）。 */
function orderedSessions(): SessionSidebarItem[] {
  const items = sessionsCache;
  if (isRunning() && activeSessionId !== null) {
    const idx = items.findIndex((s) => s.id === activeSessionId);
    if (idx > 0) return [items[idx], ...items.slice(0, idx), ...items.slice(idx + 1)];
  }
  return items;
}

/** 徽标点补偿（Issue #86）：运行中脉动 / 完成未读实心（运行优先）；计数入 aria-label
 *  （「会话列表（1 运行中，2 未读）」口径）——不打开面板也能感知多会话状态。 */
function updateSessionsBadge(): void {
  const running = isRunning() && activeSessionId !== null;
  const unread = unreadSessionIds.size;
  sessionBadgeEl.hidden = !running && unread === 0;
  sessionBadgeEl.className = running
    ? "session-badge session-badge-running"
    : unread > 0
      ? "session-badge session-badge-unread"
      : "session-badge";
  const parts: string[] = [];
  if (running) parts.push("1 运行中");
  if (unread > 0) parts.push(`${unread} 未读`);
  sessionsBtnEl.setAttribute("aria-label", parts.length > 0 ? `会话列表（${parts.join("，")}）` : "会话列表");
}

/** 相对时间（条目第二段）：刚刚 / N 分钟前 / N 小时前 / N 天前 / 日期。 */
function formatRelativeTime(modifiedAt: number, now: number): string {
  const diff = Math.max(0, now - modifiedAt);
  if (diff < 60_000) return "刚刚";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} 分钟前`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} 小时前`;
  if (diff < 7 * 86_400_000) return `${Math.floor(diff / 86_400_000)} 天前`;
  const d = new Date(modifiedAt);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** 选中单源（click 与键盘 Enter 同路径）：切会话发既有 switch_session + 收起；新建入口
 *  复用 #btn-new 同一 click 路径（disabled 守卫/反馈/派发单源，零旁路）。
 *  【批 M4】#159 跳转命中 flash：行命中背景 0.9s 淡出（flashHit 编排单源——「闪你一下」
 *  定向反馈；会话查找定位面未建仓，flash API 单源在位待接驳——任务单 TASK-078 §2 留痕）；
 *  #165 切换在途加载面：beginSwitchSessionFeedback（indeterminate 细条 + 文本注记）。 */
function selectSessionRow(name: string, hitRow?: HTMLElement): void {
  if (hitRow !== undefined) flashHit(hitRow);
  closeSessionsMenu();
  sessionsBtnEl.focus(); // 焦点归位会话钮（#97 Esc 还焦同构——selectSendMode 同款）
  if (name === SESSION_NEW_COMMAND) {
    newBtn.click(); // 单源派发：newBtn click 监听体（beginNewSessionFeedback + post new_session）
    return;
  }
  const item = sessionsCache.find((s) => s.id === name);
  if (!item) return; // 快照已刷新的晚到选中（防御性丢弃）
  unreadSessionIds.delete(item.id); // 切换即清除未读（点击意向即时生效；权威清除随切换后快照）
  post({ kind: "switch_session", sessionPath: item.path });
  beginSwitchSessionFeedback(); // Issue #165（批 M4）：切换在途反馈（session_reset/history_loaded 复位）
  renderSessions();
}

/** 收起（幂等）；键盘态随关复位（高亮清零——highlightedItem 关态恒 null）。 */
function closeSessionsMenu(): void {
  if (sessionsMenuEl.hidden) return;
  if (sessionsMenuEl.classList.contains("sd-motion-out")) return; // 出场在途幂等（#158 编排类守卫）
  sessionsBtnEl.setAttribute("aria-expanded", "false"); // 语义先行收口（出场过渡仅视觉层）
  sessionsMenu.close();
  // Issue #158（批 M4）：出场编排——DOM 保留至过渡完成或 80ms 兜底，回调内才置 hidden/清场；
  // 门控关 = 零延迟同步置位（既有语义）。
  motionExit(sessionsMenuEl, () => {
    sessionsMenuEl.hidden = true;
    sessionsMenuEl.innerHTML = "";
  });
}

/** 单条目构建：两行卡式结构（Issue #108 参考对齐）——主行（状态点 + 会话名 ellipsis +
 *  当前态 ✓ 同行）+ 次行（相对时间 + 消息数 muted 小字）；键盘高亮行（#97：↑/↓ 环绕位——
 *  selection 视觉档，与 :hover 同块）；点击发既有 switch_session 消息（数据面零改动）。 */
function buildSessionRow(item: SessionSidebarItem): HTMLButtonElement {
  const isActive = item.id === activeSessionId;
  const running = isActive && isRunning();
  const unread = !isActive && unreadSessionIds.has(item.id);
  const row = document.createElement("button");
  row.type = "button";
  row.className = isActive
    ? "session-item session-item-active"
    : "session-item";
  row.setAttribute("role", "option");
  row.setAttribute("aria-selected", isActive ? "true" : "false");
  row.title = item.messageCount > 0 ? `${item.title} · ${item.messageCount} 条消息` : item.title;
  const dot = document.createElement("span");
  dot.className = running ? "session-dot session-dot-running" : unread ? "session-dot session-dot-unread" : "session-dot";
  if (running) dot.title = "运行中";
  else if (unread) dot.title = "完成未读（点击切换后清除）";
  if (sessionsMenu.highlightedItem?.name === item.id) row.classList.add("session-item-highlight");
  row.appendChild(dot);
  const main = document.createElement("span");
  main.className = "session-item-main";
  // Issue #108：主行容器（title 行——名称与当前 ✓ 同行；flex 收口守卫见 .session-item-title-row）
  const titleRow = document.createElement("span");
  titleRow.className = "session-item-title-row";
  const titleEl = document.createElement("span");
  titleEl.className = "session-item-title";
  titleEl.textContent = item.title;
  titleRow.appendChild(titleEl);
  if (isActive) {
    // 当前会话勾选标记（Issue #86：当前态勾选——model-menu 家族标记规格复用；
    // Issue #108：随主行（名称行同行右侧，参考两行卡式形态））
    const check = document.createElement("span");
    check.className = "model-item-check";
    check.setAttribute("aria-hidden", "true");
    check.textContent = "✓";
    titleRow.appendChild(check);
  }
  main.appendChild(titleRow);
  const metaEl = document.createElement("span");
  metaEl.className = "session-item-meta";
  // Issue #108：次行 = 相对时间 + 消息数（muted 小字——条目内信息密度补强；0 条不杜撰段）
  metaEl.textContent =
    item.messageCount > 0
      ? `${formatRelativeTime(item.modifiedAt, Date.now())} · ${item.messageCount} 条消息`
      : formatRelativeTime(item.modifiedAt, Date.now());
  main.appendChild(metaEl);
  row.appendChild(main);
  row.addEventListener("click", () => selectSessionRow(item.id, row)); // Issue #159：行命中 flash
  return row;
}

/** 行全量重建（列表小，确定性高——renderCommandMenu 同口径）；纯视觉面——不触碰键盘
 *  导航条目集（↑/↓ 移动后重渲染保持高亮位，model-menu renderModelMenu 同构）。
 *  Issue #183（U-12-4）：内层 listbox 重建（容器降 presentation——组头随组入 role=group
 *  分节、空态注记/新建入口归位语义成员；wrapper display:contents 布局透明，视觉序不变）。 */
function renderSessionRows(): void {
  sessionsMenuEl.innerHTML = "";
  // Issue #183：内层 listbox（语义真体——模板原 label 随迁；空态/无会话均有新建入口
  // option 成员在位，实体恒建）。
  const list = document.createElement("div");
  list.className = "sessions-menu-list";
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", "历史会话");
  sessionsMenuEl.appendChild(list);
  const items = sessionsCache;
  if (items.length === 0) {
    // 空态注记直接挂容器（presentation 下非 option 子元素合规——零 option 成员时段位）
    const empty = document.createElement("div");
    empty.className = "session-empty";
    empty.textContent = "暂无历史会话";
    sessionsMenuEl.appendChild(empty);
  } else if (isRunning() && activeSessionId !== null) {
    // 运行中会话置顶分组：单活动会话（FR-SESS-06）下 = 当前会话且运行态；置顶重排 +
    // 「运行中」分组标签（Issue #183：组头随组入 role=group 分节——listbox 持 group/option
    // 合规成员；wrapper display:contents 布局透明）。
    const ordered = orderedSessions();
    const section = document.createElement("div");
    section.className = "sessions-menu-group";
    section.setAttribute("role", "group");
    const label = document.createElement("div");
    label.className = "session-group-label";
    label.id = "sessions-menu-group-running";
    label.textContent = "运行中";
    section.setAttribute("aria-labelledby", label.id);
    section.appendChild(label);
    list.appendChild(section);
    // 既有视觉序保真：运行组恒示标签；活动会话在列表内（orderedSessions 置顶口径）→ 入组，
    // 不在列表（快照空窗边缘）→ 标签照示而行平铺（原平铺渲染形态不变）。
    if (ordered.length > 0 && ordered[0].id === activeSessionId) {
      section.appendChild(buildSessionRow(ordered[0]));
      for (const item of ordered.slice(1)) list.appendChild(buildSessionRow(item));
    } else {
      for (const item of ordered) list.appendChild(buildSessionRow(item));
    }
  } else {
    for (const item of orderedSessions()) list.appendChild(buildSessionRow(item));
  }
  // 新建入口（Issue #86：面板内新建——#btn-new 同源 click 路径；分隔线殿后位）
  const newRow = document.createElement("button");
  newRow.type = "button";
  newRow.className = "session-item session-new-row";
  newRow.setAttribute("role", "option");
  newRow.setAttribute("aria-selected", "false");
  newRow.title = "新建会话";
  if (sessionsMenu.highlightedItem?.name === SESSION_NEW_COMMAND) newRow.classList.add("session-item-highlight");
  const newLabel = document.createElement("span");
  newLabel.className = "session-new-label";
  newLabel.textContent = "新建会话";
  newRow.appendChild(newLabel);
  newRow.addEventListener("click", () => selectSessionRow(SESSION_NEW_COMMAND));
  list.appendChild(newRow);
}

function openSessionsMenu(): void {
  sessionsMenuEl.hidden = false;
  motionEnter(sessionsMenuEl); // Issue #156/#158（批 M4）：弹层家族入场编排（顶部锚 origin top）
  sessionsBtnEl.setAttribute("aria-expanded", "true");
  syncSessionsMenuEntries(); // 开菜单即重估键盘导航面（高亮默认首项——model-menu 同口径）
  renderSessionRows();
}

/** 数据刷新挂点（sessions_list 快照 / run_state 翻转两挂点）：开态同步键盘条目集（高亮重置
 *  首项——models_list 晚到同构）+ 重渲染；关态仅徽标点联动（面板内容开时全量重建）。 */
export function renderSessions(): void {
  updateSessionsBadge();
  if (sessionsMenuEl.hidden) return;
  syncSessionsMenuEntries();
  renderSessionRows();
}

// 触发钮开合（点击切换；焦点本在钮上——键盘链起点）
sessionsBtnEl.addEventListener("click", () => {
  if (sessionsMenuEl.hidden) openSessionsMenu();
  else closeSessionsMenu();
});

// 键盘协议（#85 send-mode-menu 同构，焦点保持在触发钮）：↑/↓ 环绕高亮 / Enter 选中（止默认
// 防钮原生 click 再开合）/ Esc 就地收起；收态零拦截（Enter/Space 走原生 click 开菜单）。
sessionsBtnEl.addEventListener("keydown", (event) => {
  if (sessionsMenuEl.hidden) return;
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    if (event.key === "ArrowDown") sessionsMenu.moveDown();
    else sessionsMenu.moveUp();
    renderSessionRows();
    return;
  }
  if (event.key === "Escape") {
    event.preventDefault();
    closeSessionsMenu(); // 焦点原在触发钮——收起零迁移（还焦面天然在位）
    return;
  }
  if (event.key === "Enter" && !event.isComposing) {
    event.preventDefault();
    const picked = sessionsMenu.highlightedItem;
    if (picked !== null) selectSessionRow(picked.name);
  }
});

// 外点收起（send-mode-menu dismiss 同构：菜单与触发钮外任一点收起）
function handleSessionsMenuDismiss(target: EventTarget | null): void {
  if (sessionsMenuEl.hidden) return;
  if (target instanceof Node && !sessionsMenuEl.contains(target) && !sessionsBtnEl.contains(target)) {
    closeSessionsMenu();
  }
}

document.addEventListener("click", (event) => handleSessionsMenuDismiss(event.target));

/**
 * sessions_list 快照接入（阶段四数据流终点）：
 * · 完成未读差分 = 相邻快照 modifiedAt 增长且非当前/上一帧活动会话（上一帧活动者的增长属
 *   用户正在阅读的内容，不标未读——防自家运行轮次被误标）；首帧基线不整列标未读；
 * · 切换到某会话（activeSessionId 承接）即清除其未读；离开列表的会话同步清未读集。
 */
export function applySessionsSnapshot(sessions: SessionSidebarItem[], newActiveSessionId: string | null): void {
  const prevFrame = lastSessionsFrame;
  const prevActive = activeSessionId;
  activeSessionId = newActiveSessionId;
  if (prevFrame) {
    for (const s of sessions) {
      const before = prevFrame.get(s.id);
      if (before !== undefined && s.modifiedAt > before && s.id !== activeSessionId && s.id !== prevActive) {
        unreadSessionIds.add(s.id);
      }
    }
  }
  if (activeSessionId !== null) unreadSessionIds.delete(activeSessionId);
  const live = new Set(sessions.map((s) => s.id));
  for (const id of [...unreadSessionIds]) {
    if (!live.has(id)) unreadSessionIds.delete(id);
  }
  lastSessionsFrame = new Map(sessions.map((s) => [s.id, s.modifiedAt]));
  sessionsCache = sessions;
  renderSessions();
}
