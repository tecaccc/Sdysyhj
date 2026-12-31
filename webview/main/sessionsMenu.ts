// 会话头部下拉域模块（Issue #208 批 P13 + #86/#97/#108/#183/#202 历史层）。
// 【#113 凝聚域拆分】原 webview/main.ts 会话域纯搬运（台账 = TASK-066）；本批 P13 随
// Issue #208 整体换形：入口迁会话名称触发器（#session-trigger = 名称+▾+徽标——Pendant
// 胶囊口径）+ 弹层与底部输入卡同源同宽（position:fixed ICB 同 containing block 同一公式）
// + Pendant 行形态（搜索行/时间分组/标题+工作区+步骤预览+trail 悬停动作/运行 spinner）。
// 接线面：isRunning/newBtn/post/sessionNameEl 自 ../main 导入；renderSessions/
// applySessionsSnapshot/applySessionsWorkspaceLabel 为 main.ts 消费导出（run_state 翻转
// 联动 + sessions_list 快照接入 + config.workspaceLabel 捕获）。
import { CommandMenuState } from "../render/commandMenu";
import { flashHit, motionEnter, motionExit } from "../render/motion";
import type { RunState, SessionSidebarItem } from "../../src/panel/messages";
import { beginSwitchSessionFeedback, isRunning, newBtn, post, sessionNameEl } from "../main";
import { getSessionActivity, onSessionActivityChange, tryInstantSessionSwap } from "./sessionView"; // Issue #202（批 P9）：多会话视图域（池热分区即时交换 + activity 快照侧栏消费）

// ---------- 会话头部下拉（Issue #208：入口迁会话名称——☰ #btn-sessions 退役） ----------

/** 会话名称触发器（名称 + ▾ chevron + 徽标点）+ 会话面板（弹层）+ 锚定头部。 */
const sessionsTriggerEl = document.getElementById("session-trigger") as HTMLElement;
const sessionsMenuEl = document.getElementById("sessions-menu") as HTMLElement;
const sessionBadgeEl = document.getElementById("session-badge") as HTMLElement;
/** y 锚定对象（坑册①：定位祖先亲证在位——#header position:sticky 定位元素在位即锚定上下文存活）。 */
const headerAnchorEl = document.getElementById("header") as HTMLElement;

/** 工作区次行数据源（config.workspaceLabel 既有载荷——零新协议；main.ts config 分支捕获）。 */
let sessionsWorkspaceLabel = "";

/** 【批 P13/#208】config.workspaceLabel 捕获入口（main.ts config 分支单点接线）。 */
export function applySessionsWorkspaceLabel(label: string): void {
  sessionsWorkspaceLabel = label;
}

// Issue #183（U-12-4）三容器 listbox 契约修（sessions-menu 面）：容器直持搜索行/组头/
// 空态注记等非 option 子元素 → 容器降 presentation + 渲染期重建内层 listbox（运行组/
// 时间组入 role=group 分节；空态注记留容器层；模板原 aria-label 随迁内层——sessions 域
// 文案未收编 i18n，#162 分期清单 docs/tasks/TASK-078 留痕面保持硬编码 zh；研发定夺留痕
// TASK-086；模板 chatPanel 写域外，装载期 DOM 手术为唯一落点）。
sessionsMenuEl.setAttribute("role", "presentation");
sessionsMenuEl.removeAttribute("aria-label");

/** 上帧快照（完成未读差分基准；首帧基线不整列标未读）。 */
let lastSessionsFrame: Map<string, number> | null = null;
/** 已知未读会话 id 集（点击切换即清除；宿主新帧不携带未读域，本地维护）。 */
const unreadSessionIds = new Set<string>();
let activeSessionId: string | null = null;

// ---------- 渲染与交互（Issue #208：弹层换形 + #97 键盘协议 + 嫁接能力层保留） ----------
// 几何定夺（Issue #208 方案 2 + TASK-105 §1）：position:fixed（Pendant 实测 z-95 档同构）
// ——与底部输入卡 #input-area 同 ICB containing block + 同一公式 width/left（逐项重合由
// 构造保证，窄/宽双口径）；居中平移不走 transform（弹层家族出入场动效 sd-motion-in/out
// 的 transform 声明与 translateX(-50%) 同属性互斥——margin-left 面等价居中）；y = 开面板
// JS 测 #header rect.bottom + 4px 内联定位（坑册①：y 位置入验证清单）。键盘协议 =
// CommandMenuState 复用（#97 第六实例；焦点链 = 开面板搜索框聚焦，Esc 还焦触发器）。

/** 当前快照缓存（run_state 翻转/点击时重渲染用）。 */
let sessionsCache: SessionSidebarItem[] = [];

/** 新建入口行命令哨兵（CommandMenuState 条目 name 域；会话 id 域之外的合成键，双下划线隔离）。 */
const SESSION_NEW_COMMAND = "__new__";

/** 搜索行文本（跨开合保持——model-menu modelSearchText 同口径）。 */
let sessionSearchText = "";

/** #97 键盘状态机第六实例（cmd/file/model/send-mode 同源复用；开菜单即估，高亮默认首项）。 */
const sessionsMenu = new CommandMenuState();

/** 搜索行输入框（弹层骨架成员——close 清场后 open 重建）。 */
const searchInputEl = (): HTMLInputElement => document.getElementById("session-search-input") as HTMLInputElement;
/** 内层 listbox（语义真体——#183 契约；弹层骨架成员）。 */
const sessionsListEl = (): HTMLElement => document.querySelector("#sessions-menu .sessions-menu-list") as HTMLElement;

/** 键盘导航面同步（model-menu syncModelMenuEntries 同构）：空集复位归零后重估（重开/搜索
 *  过滤/数据刷新后高亮重置首项）；行 name = 过滤后会话 id + 新建哨兵（与渲染行序同源对齐）。 */
function syncSessionsMenuEntries(): void {
  sessionsMenu.onInput("/");
  sessionsMenu.setCommands([]);
  sessionsMenu.setCommands([...filteredSessions().map((s) => ({ name: s.id })), { name: SESSION_NEW_COMMAND }]);
}

/** 运行中置顶排序（单活动会话 FR-SESS-06 +【#202 批 P9】池内后台运行实例同入置顶组；
 *  渲染与键盘条目同源对齐）。 */
function orderedSessions(): SessionSidebarItem[] {
  const items = sessionsCache;
  const activeRunning = isRunning() && activeSessionId !== null;
  const bgRunning = backgroundRunningIds();
  if (!activeRunning && bgRunning.length === 0) return items; // 无运行实例：原序（既有行为零变化）
  // 置顶组序：活动运行会话首位（既有序）→ 后台运行实例（快照序）→ 其余平铺
  const top: SessionSidebarItem[] = [];
  const used = new Set<string>();
  if (activeRunning && activeSessionId !== null) {
    const idx = items.findIndex((s) => s.id === activeSessionId);
    if (idx >= 0) {
      top.push(items[idx]);
      used.add(items[idx].id);
    }
  }
  for (const id of bgRunning) {
    if (used.has(id)) continue;
    const item = items.find((s) => s.id === id);
    if (item) {
      top.push(item);
      used.add(item.id);
    }
  }
  if (top.length === 0) return items;
  return [...top, ...items.filter((s) => !used.has(s.id))];
}

/** 搜索过滤（标题 + 步骤预览子串、不区分大小写；query 空 = 全量——filterCommands 同口径）。 */
function filteredSessions(): SessionSidebarItem[] {
  const q = sessionSearchText.trim().toLowerCase();
  if (q.length === 0) return orderedSessions();
  return orderedSessions().filter(
    (s) => s.title.toLowerCase().includes(q) || (s.stepPreview ?? "").toLowerCase().includes(q)
  );
}

/** 【#202 批 P9】池内后台运行实例 id 集（activity 聚合帧——运行态成员且非活动会话）。 */
function backgroundRunningIds(): string[] {
  const frame = getSessionActivity();
  if (frame === null) return [];
  const ids: string[] = [];
  for (const item of sessionsCache) {
    const entry = frame.get(item.id);
    if (entry !== undefined && isRunningState(entry.state) && item.id !== activeSessionId) ids.push(item.id);
  }
  return ids;
}

/** 【#202 批 P9】运行态判定（run_state 同族枚举——starting/streaming 为运行中）。 */
function isRunningState(state: RunState): boolean {
  return state === "starting" || state === "streaming";
}

/** 徽标点补偿（Issue #86 载体迁名称触发器行 +【#202 批 P9】运行计数聚合）：运行中脉动 /
 *  完成未读实心（运行优先）；计数入触发器 aria-label（「会话列表（N 运行中，M 未读）」
 *  口径）——不打开弹层也能感知多会话状态（#86 语义保持，载体迁移）。 */
function updateSessionsBadge(): void {
  const activeRunning = isRunning() && activeSessionId !== null;
  const runningCount = (activeRunning ? 1 : 0) + backgroundRunningIds().length;
  const unread = unreadSessionIds.size;
  sessionBadgeEl.hidden = runningCount === 0 && unread === 0;
  sessionBadgeEl.className = runningCount > 0
    ? "session-badge session-badge-running"
    : unread > 0
      ? "session-badge session-badge-unread"
      : "session-badge";
  const parts: string[] = [];
  if (runningCount > 0) parts.push(`${runningCount} 运行中`);
  if (unread > 0) parts.push(`${unread} 未读`);
  sessionsTriggerEl.setAttribute("aria-label", parts.length > 0 ? `会话列表（${parts.join("，")}）` : "会话列表");
}

/** 时间分组标签（Issue #208：由既有 modifiedAt 派生，零新协议——今天/昨天/7 天内/更早）。 */
function sessionTimeGroupLabel(modifiedAt: number, now: number): string {
  const d = new Date(modifiedAt);
  const n = new Date(now);
  const sameDay = (a: Date, b: Date): boolean =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  if (sameDay(d, n)) return "今天";
  const yesterday = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 1);
  if (sameDay(d, yesterday)) return "昨天";
  if (now - modifiedAt < 7 * 86_400_000) return "7 天内";
  return "更早";
}

/** 选中单源（click 与键盘 Enter 同路径）：切会话发既有 switch_session + 收起 + 还焦触发器；
 *  新建入口复用 #btn-new 同一 click 路径（disabled 守卫/反馈/派发单源，零旁路）。
 *  【批 M4】#159 跳转命中 flash：行命中背景 0.9s 淡出；#165 切换在途加载面
 *  （beginSwitchSessionFeedback）。【批 P13】after 钩子 = 行内 ✎ 重命名链（选中该会话
 *  → rename_session 宿主 QuickInput 既有通道——Issue #208 口径）。 */
function selectSessionRow(name: string, hitRow?: HTMLElement, after?: () => void): void {
  if (hitRow !== undefined) flashHit(hitRow);
  closeSessionsMenu();
  sessionsTriggerEl.focus(); // 焦点归位触发器（#97 Esc 还焦同构——selectSendMode 同款）
  if (name === SESSION_NEW_COMMAND) {
    newBtn.click(); // 单源派发：newBtn click 监听体（beginNewSessionFeedback + post new_session）
    return;
  }
  const item = sessionsCache.find((s) => s.id === name);
  if (!item) return; // 快照已刷新的晚到选中（防御性丢弃）
  unreadSessionIds.delete(item.id); // 切换即清除未读（点击意向即时生效；权威清除随切换后快照）
  // Issue #202（批 P9）：池热分区命中 → 即时视图交换（零等待零 RPC——Pendant 换 tab 同感；
  // switch_session 照发指针换向，显示不等回程；头部名即时随切，权威名随 session_reset 收敛）；
  // 未命中 → 冷路径既有 #165 占位通道（占位条 + history_loaded 权威重建）
  if (tryInstantSessionSwap(item.id)) {
    sessionNameEl.textContent = item.title;
  } else {
    beginSwitchSessionFeedback(); // Issue #165（批 M4）：切换在途反馈（session_reset/history_loaded 复位）
  }
  post({ kind: "switch_session", sessionPath: item.path });
  after?.(); // 行内 ✎ 链：选中后派发 rename_session（顺序锚——先 switch 后 rename）
  renderSessions();
}

/** 行内 ✎ 重命名（Issue #208：弹层行内入口——选中该会话 → 宿主 rename_session QuickInput
 *  既有通道）。当前会话短路（零 switch 派发直达重命名——选中语义已满足）。 */
function renameSessionRow(name: string, hitRow: HTMLElement): void {
  if (name === activeSessionId) {
    flashHit(hitRow);
    closeSessionsMenu();
    sessionsTriggerEl.focus();
    post({ kind: "rename_session" });
    return;
  }
  selectSessionRow(name, hitRow, () => post({ kind: "rename_session" }));
}

/** 收起（幂等）；键盘态随关复位（高亮清零——highlightedItem 关态恒 null）。 */
function closeSessionsMenu(): void {
  if (sessionsMenuEl.hidden) return;
  if (sessionsMenuEl.classList.contains("sd-motion-out")) return; // 出场在途幂等（#158 编排类守卫）
  sessionsTriggerEl.setAttribute("aria-expanded", "false"); // 语义先行收口（出场过渡仅视觉层）
  sessionsMenu.close();
  // Issue #158（批 M4）：出场编排——DOM 保留至过渡完成或 80ms 兜底，回调内才置 hidden/清场；
  // 门控关 = 零延迟同步置位（既有语义）。
  motionExit(sessionsMenuEl, () => {
    sessionsMenuEl.hidden = true;
    sessionsMenuEl.innerHTML = "";
  });
}

/** 单条目构建（Issue #208 Pendant 行形态）：main 列（title-col[标题+工作区] + 步骤预览行）
 *  + 行尾 trail（spinner + 条数 + ✎ 悬停显现）。运行态 = 行级 session-item-running +
 *  9px spinner（sd-spin 键名单源 + steps(36) 步进——#208 明示）；激活行选中底；键盘
 *  高亮行（#97：↑/↓ 环绕位——selection 视觉档，与 :hover 同块）。行尾 ✎ = span[role=button]
 *  载体（不嵌套交互元素——model-menu .model-item-pin 同构）。 */
function buildSessionRow(item: SessionSidebarItem): HTMLButtonElement {
  const isActive = item.id === activeSessionId;
  const activity = getSessionActivity()?.get(item.id);
  const bgRunning = !isActive && activity !== undefined && isRunningState(activity.state);
  const running = (isActive && isRunning()) || bgRunning;
  const count = activity?.messageCount ?? item.messageCount; // 池内实例活计数（未收帧/非池成员 = 快照值）
  const row = document.createElement("button");
  row.type = "button";
  row.className = isActive ? "session-item session-item-active" : "session-item";
  if (running) row.classList.add("session-item-running");
  row.setAttribute("role", "option");
  row.setAttribute("aria-selected", isActive ? "true" : "false");
  const titleSuffix = count > 0 ? ` · ${count} 条消息` : "";
  row.title = bgRunning ? `${item.title}${titleSuffix}（后台运行中）` : `${item.title}${titleSuffix}`;
  if (sessionsMenu.highlightedItem?.name === item.id) row.classList.add("session-item-highlight");
  // 主列：title-col（标题 + 工作区次行）+ 步骤预览行（缩进 15px——末条 user 消息截断文本）
  const main = document.createElement("span");
  main.className = "session-item-main";
  const titleCol = document.createElement("span");
  titleCol.className = "session-item-title-col";
  const titleEl = document.createElement("span");
  titleEl.className = "session-item-title";
  titleEl.textContent = item.title;
  titleCol.appendChild(titleEl);
  const wsEl = document.createElement("span");
  wsEl.className = "session-item-ws";
  wsEl.textContent = sessionsWorkspaceLabel; // config.workspaceLabel 档（全路径未入协议——TASK-105 §1 留痕）
  titleCol.appendChild(wsEl);
  main.appendChild(titleCol);
  if (item.stepPreview !== undefined && item.stepPreview.length > 0) {
    const stepEl = document.createElement("span");
    stepEl.className = "session-item-step";
    stepEl.textContent = item.stepPreview;
    main.appendChild(stepEl);
  }
  row.appendChild(main);
  // 行尾 trail：运行 spinner + 条数 + ✎（悬停/高亮/激活显现——demo .sp-trail 同构）
  const trail = document.createElement("span");
  trail.className = "session-item-trail";
  const spin = document.createElement("span");
  spin.className = "session-item-spin";
  spin.setAttribute("aria-hidden", "true");
  trail.appendChild(spin);
  const countEl = document.createElement("span");
  countEl.className = "session-item-count";
  countEl.textContent = `${count} 条`;
  trail.appendChild(countEl);
  const rename = document.createElement("span");
  rename.className = "session-item-rename";
  rename.setAttribute("role", "button");
  rename.title = "重命名";
  rename.textContent = "✎";
  trail.appendChild(rename);
  row.appendChild(trail);
  row.addEventListener("click", (event) => {
    // ✎ 命中分路（冒泡面单监听分派——demo closest 同构）；其余 = 行选中单源
    if (event.target instanceof Element && event.target.closest(".session-item-rename") !== null) {
      renameSessionRow(item.id, row);
      return;
    }
    selectSessionRow(item.id, row); // Issue #159：行命中 flash
  });
  return row;
}

/** 弹层骨架（Issue #208：搜索行 + 内层 listbox）：open 重建（close 清场），行渲染仅
 *  重建 listbox 本体——搜索框节点/焦点跨数据刷新稳定（model-menu refocus 同问题免解）。 */
function buildPanelSkeleton(): void {
  sessionsMenuEl.innerHTML = "";
  const search = document.createElement("div");
  search.className = "session-search";
  const icon = document.createElement("span");
  icon.className = "session-search-icon";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = "⌕";
  search.appendChild(icon);
  const input = document.createElement("input");
  input.id = "session-search-input";
  input.type = "search";
  input.className = "session-search-input";
  input.placeholder = "搜索会话…";
  input.autocomplete = "off";
  input.spellcheck = false;
  input.value = sessionSearchText; // 跨开合保持
  input.setAttribute("aria-label", "搜索会话");
  input.addEventListener("input", () => {
    sessionSearchText = input.value;
    syncSessionsMenuEntries(); // 过滤变化重估键盘导航面（高亮重置首项——#97 口径）
    renderSessionRows();
  });
  input.addEventListener("keydown", (event) => {
    // #97 协议（搜索框焦点链——model-menu 同构）：↑/↓ 环绕 / Enter 选中 / Esc 收起还焦
    // 触发器；均止传播防全局路径双触发（坑册②口径——main.ts document Esc 消费面防串扰）。
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault(); // 输入框内箭头默认光标移动语义让位菜单导航
      event.stopPropagation();
      if (event.key === "ArrowDown") sessionsMenu.moveDown();
      else sessionsMenu.moveUp();
      renderSessionRows();
      return;
    }
    if (event.key === "Escape") {
      event.stopPropagation();
      closeSessionsMenu();
      sessionsTriggerEl.focus(); // #97：Esc 收起还焦触发器
      return;
    }
    if (event.key === "Enter" && !event.isComposing) {
      event.stopPropagation();
      const picked = sessionsMenu.highlightedItem;
      if (picked !== null) selectSessionRow(picked.name);
      return;
    }
  });
  search.appendChild(input);
  sessionsMenuEl.appendChild(search);
  const list = document.createElement("div");
  list.className = "sessions-menu-list";
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", "历史会话");
  sessionsMenuEl.appendChild(list);
}

/** 行全量重建（列表小，确定性高——renderCommandMenu 同口径）；纯视觉面——不触碰键盘
 *  导航条目集（↑/↓ 移动后重渲染保持高亮位，model-menu renderModelMenu 同构）。
 *  Issue #183（U-12-4）：内层 listbox 重建（容器降 presentation——组头随组入 role=group
 *  分节、空态注记归容器层；wrapper display:contents 布局透明，视觉序不变）。
 *  Issue #208：时间分组（今天/昨天/7 天内/更早——modifiedAt 派生）+ 运行中置顶组（#86/#202
 *  置顶语义保持）+ 搜索过滤行集。 */
function renderSessionRows(): void {
  const list = sessionsListEl();
  list.innerHTML = "";
  sessionsMenuEl.querySelector(".session-empty")?.remove(); // 容器层空态注记幂等管理
  const filtered = filteredSessions();
  if (sessionsCache.length === 0) {
    mountEmptyNote("暂无历史会话");
  } else if (filtered.length === 0) {
    mountEmptyNote("无匹配会话");
  } else {
    const runningIds = new Set<string>(backgroundRunningIds());
    if (isRunning() && activeSessionId !== null) runningIds.add(activeSessionId);
    if (runningIds.size > 0) {
      // 运行中置顶分组（#86 FR-SESS-06 + #202 聚合扩容：组序 = orderedSessions 活动运行首位 → 后台运行）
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
      for (const item of filtered) {
        if (runningIds.has(item.id)) section.appendChild(buildSessionRow(item));
      }
    }
    // 时间分组（今天/昨天/7 天内/更早——组序恒定；过滤后行集按 modifiedAt 倒序入桶）
    const buckets = new Map<string, HTMLDivElement>();
    for (const item of filtered) {
      if (runningIds.has(item.id)) continue; // 运行组成员已渲染
      const groupLabel = sessionTimeGroupLabel(item.modifiedAt, Date.now());
      let group = buckets.get(groupLabel);
      if (group === undefined) {
        group = document.createElement("div");
        group.className = "sessions-menu-group";
        group.setAttribute("role", "group");
        const label = document.createElement("div");
        label.className = "session-group-label";
        label.textContent = groupLabel;
        group.appendChild(label);
        buckets.set(groupLabel, group);
        list.appendChild(group);
      }
      group.appendChild(buildSessionRow(item));
    }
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

/** 空态注记（容器层——#183 presentation 下非 option 子元素合规位）。 */
function mountEmptyNote(text: string): void {
  const empty = document.createElement("div");
  empty.className = "session-empty";
  empty.textContent = text;
  sessionsMenuEl.appendChild(empty);
}

/** y 定位（Issue #208 坑册①：y 位置入验证清单）：开面板时测 #header（sticky 定位祖先
 *  在位）rect.bottom + 4px 内联定位——头部恒在视口顶（sticky top:0 + 首流内位），测值
 *  即终值；宽度/居中公式面为纯 CSS（重开必重测，开态数据刷新不位移）。 */
function positionSessionsMenu(): void {
  const rect = headerAnchorEl.getBoundingClientRect();
  sessionsMenuEl.style.top = `${Math.round(rect.bottom + 4)}px`;
}

function openSessionsMenu(): void {
  sessionsMenuEl.hidden = false;
  positionSessionsMenu(); // y 内联定位先行（动效位移基面就位）
  motionEnter(sessionsMenuEl); // Issue #156/#158（批 M4）：弹层家族入场编排（顶部锚 origin top）
  sessionsTriggerEl.setAttribute("aria-expanded", "true");
  buildPanelSkeleton(); // 搜索行 + 内层 listbox（close 清场后重建）
  syncSessionsMenuEntries(); // 开菜单即重估键盘导航面（高亮默认首项——model-menu 同口径）
  renderSessionRows();
  searchInputEl().focus(); // 键盘链起点 = 搜索框（model-menu 开即聚焦同口径；Esc 还焦触发器）
}

/** 数据刷新挂点（sessions_list 快照 / run_state 翻转两挂点）：开态同步键盘条目集（高亮重置
 *  首项——models_list 晚到同构）+ 重渲染；关态仅徽标点联动（面板内容开时全量重建）。 */
export function renderSessions(): void {
  updateSessionsBadge();
  if (sessionsMenuEl.hidden) return;
  if (sessionsMenuEl.querySelector(".sessions-menu-list") === null) return; // 出场清场窗口幂等守卫
  syncSessionsMenuEntries();
  renderSessionRows();
}

// 触发器开合（点击切换——名称/▾/徽标全域命中；焦点链起点）
sessionsTriggerEl.addEventListener("click", () => {
  if (sessionsMenuEl.hidden) openSessionsMenu();
  else closeSessionsMenu();
});

// 键盘协议（#97 第六实例）：收态 Enter/空格键盘等价开合（span 非原生 button——显式承载）；
// 开态 ↑/↓ 环绕 / Enter 选中（高亮位即选中位）/ Esc 就地收起。触发器层恒 stopPropagation
// （坑册②：双层级键盘监听并存时冒泡面显式中断——防 document 级协议二次处理「开了立刻
// 又选中关掉」）；高亮索引时序恒定序（坑册③：清高亮[不动索引]→计算环绕位→应用——
// CommandMenuState.move 内环计算 + 渲染期类应用，两相分离零清丢）。
sessionsTriggerEl.addEventListener("keydown", (event) => {
  if (event.key === " " || (event.key === "Enter" && !event.isComposing)) {
    event.preventDefault();
    event.stopPropagation(); // 坑册②：触发器层显式中断冒泡
    if (event.key === " ") {
      // 空格 = 纯开合等价（原生 button 激活语义）；Enter 开态 = 选中高亮行（#97）
      if (sessionsMenuEl.hidden) openSessionsMenu();
      else closeSessionsMenu();
      return;
    }
    if (sessionsMenuEl.hidden) {
      openSessionsMenu();
      return;
    }
    const picked = sessionsMenu.highlightedItem;
    if (picked !== null) selectSessionRow(picked.name);
    return;
  }
  if (sessionsMenuEl.hidden) return;
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "ArrowDown") sessionsMenu.moveDown();
    else sessionsMenu.moveUp();
    renderSessionRows();
    return;
  }
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    closeSessionsMenu();
    sessionsTriggerEl.focus(); // #97：Esc 收起还焦触发器（开面板焦点在搜索框——显式归位）
  }
});

// 外点收起（send-mode-menu dismiss 同构：菜单与触发器外任一点收起）
function handleSessionsMenuDismiss(target: EventTarget | null): void {
  if (sessionsMenuEl.hidden) return;
  if (target instanceof Node && !sessionsMenuEl.contains(target) && !sessionsTriggerEl.contains(target)) {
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

// Issue #202（批 P9）：activity 聚合帧变化联动侧栏重渲染（池内后台实例 spinner/完成收敛/
// 活计数随帧收敛——快照帧与运行态帧两触发面共源 renderSessions 幂等重建；main.ts 零接线）。
onSessionActivityChange(renderSessions);
