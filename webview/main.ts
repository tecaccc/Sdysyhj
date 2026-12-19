// Webview 入口：消息流状态、输入区交互、宿主消息路由。

import type {
  HostToWebview,
  ModelSummary,
  RunState,
  SessionSidebarItem,
  SlashCommandInfo,
  UiMessage,
  WebviewToHost,
} from "../src/panel/messages";
import { CommandMenuState } from "./render/commandMenu";
import { FollowState } from "./render/followState";
import { formatContextUsage } from "./render/format";
import { MessageView } from "./render/messages";
import "./styles/styles.css";

declare function acquireVsCodeApi(): {
  postMessage(message: WebviewToHost): void;
  getState(): unknown;
  setState(state: unknown): void;
};

const vscode = acquireVsCodeApi();

// ---------- DOM 引用 ----------

/** 滚动容器（FR-CHAT-09 度量与滚动执行在此层） */
const messagesScrollEl = document.getElementById("messages") as HTMLElement;
/** 消息内容列（FR-CHAT-10 ①：与输入区共享同一 960px 居中列；消息追加在此层） */
const messagesEl = document.getElementById("messages-col") as HTMLElement;
const errorsEl = document.getElementById("errors-col") as HTMLElement;
const inputEl = document.getElementById("input") as HTMLTextAreaElement;
const sendBtn = document.getElementById("btn-send") as HTMLButtonElement;
const newBtn = document.getElementById("btn-new") as HTMLButtonElement;
const historyBtn = document.getElementById("btn-history") as HTMLButtonElement;
const settingsBtn = document.getElementById("btn-settings") as HTMLButtonElement;
const statusLine = document.getElementById("status-line") as HTMLElement;
const sessionNameEl = document.getElementById("session-name") as HTMLElement;
const sendModeEl = document.getElementById("send-mode") as HTMLSelectElement;
// Issue #53 阶段三:粘贴徽标阈值(宿主 config 消息传入;默认 15,0=关闭)
let pasteBadgeThreshold = 15;
// Issue #53 阶段三:附件 chip 列表(@文件 → 可删 chip;发送时展开为正文文本)
interface AttachChip { text: string; }
const attachChips: AttachChip[] = [];
const attChipRow = document.createElement("div");
attChipRow.id = "att-chip-row";
attChipRow.className = "att-chip-row";
attChipRow.hidden = true;
document.getElementById("input-shell")!.insertBefore(attChipRow, document.getElementById("input")!);
const cmdMenuEl = document.getElementById("cmd-menu") as HTMLElement;
const modelBtn = document.getElementById("model-selector") as HTMLButtonElement;
const modelNameEl = document.getElementById("model-selector-name") as HTMLElement;
const modelMenuEl = document.getElementById("model-menu") as HTMLElement;
const usageEl = document.getElementById("usage-line") as HTMLElement;

// ---------- 会话侧栏（Issue #53 阶段四） ----------

const sidebarEl = document.getElementById("session-sidebar") as HTMLElement;
const sidebarToggleEl = document.getElementById("session-sidebar-toggle") as HTMLButtonElement;
const sidebarListEl = document.getElementById("session-sidebar-list") as HTMLElement;

/** 窄面板断点（折叠种子）：300px 窄面板 + 余量；jsdom 无 matchMedia → typeof 守卫，测试注入 stub。 */
const SIDEBAR_NARROW_QUERY = "(max-width: 420px)";
/** 用户已显式点击折叠钮（优先于种子断点，会话内锁定；不持久化——FR-CHAT-09 跟随态先例）。 */
let sidebarUserToggled = false;
let sidebarCollapsed = false;
/** 上帧快照（完成未读差分基准；首帧基线不整列标未读）。 */
let lastSessionsFrame: Map<string, number> | null = null;
/** 已知未读会话 id 集（点击切换即清除；宿主新帧不携带未读域，本地维护）。 */
const unreadSessionIds = new Set<string>();
let activeSessionId: string | null = null;

// ---------- 状态 ----------

const messageViews = new Map<string, MessageView>();
const streamingViews = new Map<string, MessageView>();
let runState: RunState = "idle";
let lastAtTrigger = 0;
/** 当前模型名（FR-MOD-01③ 底部选择器展示与当前项标记） */
let currentModel = "";

function isRunning(): boolean {
  return runState === "starting" || runState === "streaming";
}

function post(message: WebviewToHost): void {
  vscode.postMessage(message);
}

// ---------- 渲染：消息流 ----------

function requestCopy(toolCallId: string): void {
  post({ kind: "copy_output", toolCallId });
}

// ---------- 流式输出自动跟随（FR-CHAT-09） ----------
// 纯决策逻辑在 render/followState.ts；此处为接线薄层：滚动度量 + 滚动执行。
// 跟随为会话内瞬时 UI 状态：不持久化、不产生消息级标记（④）。

const follow = new FollowState();
/** 程序滚动自标记：跟随逻辑发起的滚动也会触发 scroll 事件，须与用户滚动区分，
 *  且内容增长瞬间距底可能短暂 >40px，不能仅凭距底值判定打断。 */
let selfScrollPending = false;

/** 视口底缘距滚动底端的像素距离（≥0）。 */
function distanceFromBottom(): number {
  return Math.max(0, messagesScrollEl.scrollHeight - messagesScrollEl.clientHeight - messagesScrollEl.scrollTop);
}

/** 滚到消息区底部（距底 0px）。已在底部时无位移不产生 scroll 事件，不自标记。 */
function scrollMessagesToBottom(): void {
  const target = messagesScrollEl.scrollHeight - messagesScrollEl.clientHeight;
  if (messagesScrollEl.scrollTop === target) return;
  selfScrollPending = true;
  messagesScrollEl.scrollTop = target;
}

/** 消息追加/增量渲染后的统一滚动决策：跟随则保持“在底部”，
 * 打断则不推动滚动位置（scrollTop 保持用户所选，②）。 */
function applyFollowScroll(): void {
  if (follow.shouldAutoScroll()) scrollMessagesToBottom();
}

// 增量渲染点 = 消息区 DOM 实际变化点（增量合并渲染：正文按 buffer 尺寸分档——小 buffer rAF
// 按帧合批、大 buffer（> 8KB）80ms setTimeout 节流（R-37/Issue #39）；thinking 恒 rAF 合批）。
// 在渲染点而非 delta 事件到达时做跟随决策：合批渲染真正改 DOM 后立刻回底，
// 视口在两次渲染之间始终距底 0px（① “每次增量渲染后保持底部”）；打断时决策为 false，不动滚动位置（②）。
const renderObserver = new MutationObserver(() => applyFollowScroll());
renderObserver.observe(messagesScrollEl, { childList: true, subtree: true, characterData: true });

messagesScrollEl.addEventListener("scroll", () => {
  if (selfScrollPending) {
    selfScrollPending = false; // 本次滚动由跟随逻辑发起，非用户操作
    return;
  }
  follow.onUserScroll(distanceFromBottom()); // >40px 打断（②）；≤40px 恢复（③）
});

function appendMessageView(view: MessageView): void {
  messageViews.set(view.id, view);
  messagesEl.appendChild(view.root);
  applyFollowScroll(); // 消息追加后的滚动决策统一走跟随模块（idle 不自动滚动，④）
}

function clearMessages(): void {
  messageViews.clear();
  streamingViews.clear();
  messagesEl.innerHTML = "";
}

function loadHistory(messages: UiMessage[]): void {
  clearMessages();
  for (const message of messages) {
    appendMessageView(MessageView.fromUiMessage(message, requestCopy));
  }
  // 会话载入/切换的一次性初始定位（滚到底部）：不属“自动跟随”范畴（④ 排除项），不走向量决策
  scrollMessagesToBottom();
}

// ---------- 渲染：错误与提示 ----------

function showError(message: string, hint?: string): void {
  const card = document.createElement("div");
  card.className = "error-card";
  const title = document.createElement("div");
  title.className = "error-title";
  title.textContent = `⚠ ${message}`;
  card.appendChild(title);
  if (hint) {
    const hintEl = document.createElement("div");
    hintEl.className = "error-hint";
    hintEl.textContent = hint;
    card.appendChild(hintEl);
  }
  const dismiss = document.createElement("button");
  dismiss.className = "error-dismiss";
  dismiss.textContent = "×";
  dismiss.addEventListener("click", () => card.remove());
  card.appendChild(dismiss);
  errorsEl.appendChild(card);
  card.scrollIntoView({ block: "nearest" });
}

function showToast(text: string): void {
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = text;
  errorsEl.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

function showExternalChangeBanner(detail: string): void {
  const existing = document.getElementById("external-change-banner");
  if (existing) return;
  const banner = document.createElement("div");
  banner.id = "external-change-banner";
  banner.className = "banner";
  const text = document.createElement("span");
  text.textContent = `⚠ ${detail} 当前显示可能为陈旧状态。`;
  const refreshBtn = document.createElement("button");
  refreshBtn.textContent = "刷新";
  refreshBtn.addEventListener("click", () => {
    banner.remove();
    post({ kind: "refresh_session" });
  });
  const dismiss = document.createElement("button");
  dismiss.textContent = "忽略";
  dismiss.addEventListener("click", () => banner.remove());
  banner.appendChild(text);
  banner.appendChild(refreshBtn);
  banner.appendChild(dismiss);
  errorsEl.appendChild(banner);
}

// ---------- 新建会话在途反馈（Issue #46：点击即时反馈 + 成败两路复位） ----------

/** 新建会话在途占位条（消息区「正在新建会话…」；在场 = 在途） */
let newSessionPendingEl: HTMLElement | null = null;

/**
 * btn-new 点击即时反馈（Issue #46 验收「点击 <100ms 可见」）：同步禁用按钮 + toast +
 * 消息区占位条（感知层治标——new_session RPC 在 pi 侧含 teardown+runtime 重建，远程 MCP
 * 时实测 10–12.5s，点击即给可见反馈）。占位为叠加不清场：旧消息保留到 session_reset
 * 权威 clearMessages 到达（成功路径天然覆盖占位条）；失败（error）仅撤占位 + 复位按钮、
 * 不清消息列表（保守版②：消息区不空屏）。占位条复用既有 .toast 条样式（styles.css
 * 属 #47/#48 域，本批不动）。防重入第一道在点击处（disabled 检查），宿主侧 in-flight
 * 标志（PiBridge.beginSessionOp）为权威兑底。
 */
function beginNewSessionFeedback(): void {
  if (newSessionPendingEl) return; // 已在途：不重复叠加反馈
  newBtn.disabled = true;
  showToast("正在新建会话…");
  const bar = document.createElement("div");
  bar.id = "new-session-pending";
  bar.className = "toast";
  bar.textContent = "正在新建会话…";
  messagesEl.appendChild(bar);
  newSessionPendingEl = bar;
}

/**
 * 反馈复位（成功/失败两路径收敛点）：按钮恢复 + 撤占位条。消息列表清理只由
 * session_reset/history_loaded 权威路径执行（成功路径 clearMessages 已清占位，此处撤引用
 * + 复位按钮；失败路径不清消息——Issue #46 验收「错误卡片可见 / 按钮复位 / 消息区不空屏」）。
 */
function endNewSessionFeedback(): void {
  newBtn.disabled = false;
  newSessionPendingEl?.remove();
  newSessionPendingEl = null;
}

// ---------- 状态展示 ----------

const STATE_TEXT: Record<RunState, string> = {
  idle: "空闲",
  starting: "启动中",
  streaming: "运行中",
  aborted: "已中止",
  error: "错误",
};

function refreshHeader(model: string, thinkingLevel: string, sessionName: string): void {
  statusLine.textContent = `${model || "(未设置模型)"} · ${thinkingLevel || "—"} · ${STATE_TEXT[runState]}`;
  sessionNameEl.textContent = sessionName || "未命名会话";
  // FR-MOD-01③/FR-MOD-03：底部内联选择器常显当前模型，与状态栏/命令面板入口同步
  currentModel = model;
  modelNameEl.textContent = model || "(未设置模型)";
}

function setRunState(state: RunState): void {
  runState = state;
  const running = isRunning();
  // Issue #48：发送/停止同槽——#btn-send 常驻输入壳右下，running 时切停止态
  // （aria-label/title「发送」→「停止」+ .running 驱动图标 crossfade），点击发 abort；#btn-stop 已退役。
  sendBtn.classList.toggle("running", running);
  sendBtn.setAttribute("aria-label", running ? "停止" : "发送");
  sendBtn.title = running ? "停止" : "发送";
  // Issue #48：插话模式降级为底部行右侧条件 chip（仅 running 显示，idle 零恒显行；
  // #send-mode 本体即 chip 载体，仍为 <select>，change 路径与 FR-CHAT-06 语义不变）
  sendModeEl.hidden = !running;
  inputEl.placeholder = running
    ? `运行中：输入消息以 ${sendModeEl.value === "followUp" ? "follow-up" : "steer"} 方式插话…（Enter 发送）`
    : "输入消息…（Enter 发送 / Shift+Enter 换行；@ 引用文件、/ 呼出命令）";
  statusLine.textContent = statusLine.textContent.replace(/· (空闲|启动中|运行中|已中止|错误)$/, `· ${STATE_TEXT[state]}`);
  refreshSendEnabled();
}

// ---------- 输入区 ----------

/** Issue #48：空输入时主钮禁用（对齐 Enter 空文本不发送语义；40% 透明由 CSS 承担）；
 * running 态恒可用——同槽停止语义永不禁用。 */
function refreshSendEnabled(): void {
  sendBtn.disabled = isRunning() ? false : inputEl.value.trim().length === 0;
}

/** Issue #48：textarea 自动增高——JS 只测内容高（scrollHeight），
 * 行数收口（min 2 行 / 上限 ~8 行内滚动）由 #input 的 CSS min/max-height 承担。 */
function autoGrowInput(): void {
  inputEl.style.height = "auto";
  const contentHeight = inputEl.scrollHeight;
  if (contentHeight > 0) inputEl.style.height = `${contentHeight}px`;
}

function sendInput(): void {
  const text = inputEl.value.trim();
  // Issue #53 阶段三:附件 chip 展开为正文前缀(协议零改动:chip 文本 = @文件名,内联展开)
  const chipPrefix = attachChips.length > 0 ? attachChips.map((c) => c.text).join(" ") + "\n" : "";
  const fullText = chipPrefix + text;
  if (fullText.trim().length === 0) return;
  post({ kind: "prompt", text: fullText, mode: isRunning() ? (sendModeEl.value as "steer" | "followUp") : "auto" });
  attachChips.length = 0;
  renderAttChips();
  inputEl.value = "";
  autoGrowInput();
  refreshSendEnabled();
}

// Issue #53 阶段三:粘贴折叠徽标(超阈值折叠为「[粘贴 N 行]」,点击展开预览;发送仍为全文)
inputEl.addEventListener("paste", (e: ClipboardEvent) => {
  if (pasteBadgeThreshold === 0) return; // 配置关闭
  const text = e.clipboardData?.getData("text/plain") ?? "";
  if (!text) return;
  const lines = text.split("\n").length;
  if (lines <= pasteBadgeThreshold) return; // 阈值内正常粘贴
  e.preventDefault();
  // 折叠:替换为徽标(原文暂存;发送时 chip 前缀+正文合并仍发全文)
  const stored = text;
  const badge = document.createElement("span");
  badge.className = "paste-badge";
  badge.textContent = `[粘贴 ${lines} 行]`;
  badge.title = "点击展开预览";
  badge.addEventListener("click", () => {
    // R-48/#54 修复:展开 = 恢复原文本入输入框 + 撤销 chip 承载(发送单源 = 输入框,零双份)
    insertAtCursor(stored);
    const idx = attachChips.findIndex((c) => c.text === stored);
    if (idx >= 0) attachChips.splice(idx, 1);
    badge.remove();
    renderAttChips();
  });
  attChipRow.hidden = false;
  attChipRow.appendChild(badge);
  // chip 展开语义:发送时需展开全文——把原文存入 attachChips(与附件 chip 同协议)
  attachChips.push({ text: stored });
});

sendBtn.addEventListener("click", () => {
  // Issue #48：同槽双态——running 时点击 = 中止（原 #btn-stop 行为），否则发送
  if (isRunning()) {
    post({ kind: "abort" });
    return;
  }
  sendInput();
});
newBtn.addEventListener("click", () => {
  if (newBtn.disabled) return; // 在途重复点击不发送（jsdom .click() 可穿透 disabled；生产浏览器 disabled 本身不激活，此处兼容兑底）
  beginNewSessionFeedback(); // Issue #46：点击即时反馈（<100ms 同步可见）
  post({ kind: "new_session" });
});
historyBtn.addEventListener("click", () => post({ kind: "open_history" }));
settingsBtn.addEventListener("click", () => post({ kind: "open_settings" }));
sessionNameEl.addEventListener("click", () => post({ kind: "rename_session" }));
statusLine.addEventListener("click", () => post({ kind: "switch_model" }));
statusLine.addEventListener("dblclick", () => post({ kind: "switch_thinking" }));
sendModeEl.addEventListener("change", () => setRunState(runState));

inputEl.addEventListener("keydown", (event) => {
  // FR-CMD-03 ③：菜单打开时 ↑/↓ 导航、Enter 选中插入、Esc 关闭，均不触发发送
  if (cmdMenu.isOpen) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      cmdMenu.moveDown();
      renderCommandMenu();
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      cmdMenu.moveUp();
      renderCommandMenu();
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      cmdMenu.close();
      renderCommandMenu();
      return;
    }
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      selectHighlightedCommand();
      return;
    }
  }
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    sendInput();
  }
});

inputEl.addEventListener("input", () => {
  // Issue #48：自动增高（内容高驱动）+ 空输入禁用态刷新（对齐 Enter 语义）
  autoGrowInput();
  refreshSendEnabled();
  // `/` 命令补全菜单（FR-CMD-03 ②）：随输入实时过滤
  updateCommandMenu(inputEl.value);
  // @file 触发（FR-FILE-02，唯一文件引用入口）：输入 @ 且前一字符为行首/空白时弹出文件选择器
  const pos = inputEl.selectionStart;
  const value = inputEl.value;
  if (pos > 0 && value[pos - 1] === "@") {
    const before = pos >= 2 ? value[pos - 2] : "";
    const now = Date.now();
    if ((before === "" || /\s/.test(before)) && now - lastAtTrigger > 1000) {
      lastAtTrigger = now;
      post({ kind: "insert_file_ref" });
    }
  }
});

/** 在光标处插入文本（file_ref / sendToPi 预填）。 */
function renderAttChips(): void {
  attChipRow.innerHTML = "";
  if (attachChips.length === 0) { attChipRow.hidden = true; return; }
  attChipRow.hidden = false;
  attachChips.forEach((chip, i) => {
    const el = document.createElement("span");
    el.className = "att-chip";
    const label = document.createElement("span");
    label.textContent = chip.text;
    const x = document.createElement("span");
    x.className = "att-chip-x";
    x.textContent = "×";
    x.title = "移除附件引用";
    x.addEventListener("click", () => { attachChips.splice(i, 1); renderAttChips(); });
    el.appendChild(label); el.appendChild(x);
    attChipRow.appendChild(el);
  });
}

function addAttachChip(text: string): void {
  if (!attachChips.some((c) => c.text === text)) {
    attachChips.push({ text });
    renderAttChips();
  }
}

function insertAtCursor(text: string, replaceAt = false): void {
  const start = inputEl.selectionStart;
  const end = inputEl.selectionEnd;
  const value = inputEl.value;
  if (replaceAt && start > 0 && value[start - 1] === "@") {
    inputEl.value = value.slice(0, start - 1) + text + value.slice(end);
    inputEl.selectionStart = inputEl.selectionEnd = start - 1 + text.length;
  } else {
    inputEl.value = value.slice(0, start) + text + value.slice(end);
    inputEl.selectionStart = inputEl.selectionEnd = start + text.length;
  }
  inputEl.focus();
}

// ---------- `/` 命令补全菜单（FR-CMD-03） ----------
// 纯逻辑在 render/commandMenu.ts；此处为接线：输入事件、键盘导航、菜单 DOM 渲染与选中插入。

const cmdMenu = new CommandMenuState();
/** 命令全集是否已请求（首次 `/` 触发时向宿主要求；会话切换后失效重取） */
let slashCommandsRequested = false;

/** 菜单 DOM 重渲染：按状态机快照重建（项数有限，全量重建确定性更高）。 */
function renderCommandMenu(): void {
  cmdMenuEl.innerHTML = "";
  if (!cmdMenu.isOpen) {
    cmdMenuEl.hidden = true;
    return;
  }
  const items = cmdMenu.items;
  items.forEach((item) => {
    const option = document.createElement("button");
    option.type = "button";
    const active = cmdMenu.highlightedItem === item;
    option.className = active ? "cmd-item cmd-item-active" : "cmd-item";
    option.setAttribute("role", "option");
    if (active) option.setAttribute("aria-selected", "true");
    const name = document.createElement("span");
    name.className = "cmd-name";
    name.textContent = `/${item.name}`;
    option.appendChild(name);
    if (item.description) {
      const desc = document.createElement("span");
      desc.className = "cmd-desc";
      desc.textContent = item.description;
      option.appendChild(desc);
    }
    // mousedown（先于 blur）+ preventDefault：保持焦点在输入框，等效键盘选中（③④）
    option.addEventListener("mousedown", (event) => {
      event.preventDefault();
      selectCommand(item);
    });
    cmdMenuEl.appendChild(option);
  });
  cmdMenuEl.hidden = false;
}

/** 输入变化 → 状态机更新；首次进入 `/` 前缀时向宿主请求命令全集。 */
function updateCommandMenu(text: string): void {
  if (text.startsWith("/") && !slashCommandsRequested) {
    slashCommandsRequested = true;
    post({ kind: "request_commands" }); // 响应前菜单不显示（无命令不显示，⑤）
  }
  cmdMenu.onInput(text);
  renderCommandMenu();
}

/** 选中插入（④）：`/` + 命令名写入输入框（替换 `/` 起始的过滤文本），关闭菜单，焦点保持输入框。 */
function selectCommand(item: SlashCommandInfo): void {
  inputEl.value = `/${item.name}`;
  inputEl.selectionStart = inputEl.selectionEnd = inputEl.value.length;
  cmdMenu.close();
  renderCommandMenu();
  inputEl.focus();
}

/** 键盘 Enter 选中当前高亮项。 */
function selectHighlightedCommand(): void {
  const item = cmdMenu.highlightedItem;
  if (item) selectCommand(item);
}

/** 会话切换：命令全集随会话（prompt 模板 / skills）失效，下次 `/` 触发重取。 */
function invalidateSlashCommands(): void {
  slashCommandsRequested = false;
  cmdMenu.setCommands([]);
}

// ---------- 底部内联模型选择器（FR-MOD-01③/FR-MOD-03） ----------

let modelsCache: ModelSummary[] | null = null;

function closeModelMenu(): void {
  modelMenuEl.hidden = true;
  modelMenuEl.innerHTML = "";
}

function renderModelMenu(models: ModelSummary[] | null): void {
  modelMenuEl.innerHTML = "";
  const note = (text: string): void => {
    const el = document.createElement("div");
    el.className = "model-note";
    el.textContent = text;
    modelMenuEl.appendChild(el);
  };
  if (models === null) {
    note("加载可用模型…");
    return;
  }
  if (models.length === 0) {
    note("没有可用模型（先运行 pi auth / pi config）");
    return;
  }
  models.forEach((model) => {
    const label = `${model.provider}/${model.id}`;
    const option = document.createElement("button");
    option.type = "button";
    option.className = `model-item${label === currentModel ? " model-item-current" : ""}`;
    option.setAttribute("role", "option");
    if (label === currentModel) option.setAttribute("aria-selected", "true");
    const name = document.createElement("span");
    name.className = "model-item-name";
    name.textContent = `${label === currentModel ? "✓ " : ""}${label}`;
    option.appendChild(name);
    const desc = document.createElement("span");
    desc.className = "model-item-desc";
    desc.textContent = [model.name, model.reasoning ? "reasoning" : ""].filter(Boolean).join(" · ");
    option.appendChild(desc);
    option.addEventListener("click", () => {
      post({ kind: "set_model", provider: model.provider, modelId: model.id }); // 切换经既有 setModel 通道，model_info 同步三入口
      closeModelMenu();
    });
    modelMenuEl.appendChild(option);
  });
}

modelBtn.addEventListener("click", () => {
  if (!modelMenuEl.hidden) {
    closeModelMenu();
    return;
  }
  modelMenuEl.hidden = false;
  renderModelMenu(modelsCache);
  post({ kind: "request_models" }); // 每次打开刷新列表（与状态栏/命令面板入口同源）
});

// 点击菜单外区域 / Esc 关闭模型列表
function handleModelMenuDismiss(target: EventTarget | null, key?: string): void {
  if (modelMenuEl.hidden) return;
  if (key === "Escape") {
    closeModelMenu();
    return;
  }
  if (target instanceof Node && !modelMenuEl.contains(target) && !modelBtn.contains(target)) {
    closeModelMenu();
  }
}

document.addEventListener("click", (event) => handleModelMenuDismiss(event.target));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") handleModelMenuDismiss(null, "Escape");
});

// ---------- 会话侧栏：渲染与交互（Issue #53 阶段四） ----------

/** 当前快照缓存（run_state 翻转/点击时重渲染用）。 */
let sessionsCache: SessionSidebarItem[] = [];

/** 折叠态应用：类 + 按钮语义/文案（折叠态条目收缩为状态点列，仍可点击切换）。 */
function applySidebarCollapsed(): void {
  sidebarEl.classList.toggle("collapsed", sidebarCollapsed);
  sidebarToggleEl.textContent = sidebarCollapsed ? "»" : "«";
  sidebarToggleEl.title = sidebarCollapsed ? "展开会话列表" : "折叠会话列表";
  sidebarToggleEl.setAttribute("aria-label", sidebarCollapsed ? "展开会话列表" : "折叠会话列表");
  sidebarToggleEl.setAttribute("aria-expanded", String(!sidebarCollapsed));
}

sidebarToggleEl.addEventListener("click", () => {
  sidebarUserToggled = true; // 用户显式选择锁定（不再随断点种子重估）
  sidebarCollapsed = !sidebarCollapsed;
  applySidebarCollapsed();
});

// 载入种子：窄面板（≤420px，300px 级窄面板含余量）默认折叠为图标条；matchMedia 缺席（jsdom）
// → 宽面板展开口径；不持久化（FR-CHAT-09 跟随态先例：会话内瞬时 UI 状态）
if (typeof window.matchMedia === "function" && window.matchMedia(SIDEBAR_NARROW_QUERY).matches) {
  sidebarCollapsed = true;
}
applySidebarCollapsed();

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

/** 单条目构建：名称 + 相对时间 + 状态点；点击发既有 switch_session 消息（宿主路由 bridge.switchSession）。 */
function buildSessionRow(item: SessionSidebarItem): HTMLButtonElement {
  const isActive = item.id === activeSessionId;
  const running = isActive && isRunning();
  const unread = !isActive && unreadSessionIds.has(item.id);
  const row = document.createElement("button");
  row.type = "button";
  row.className = isActive ? "sidebar-item sidebar-item-active" : "sidebar-item";
  row.setAttribute("role", "option");
  row.title = item.messageCount > 0 ? `${item.title} · ${item.messageCount} 条消息` : item.title;
  const dot = document.createElement("span");
  dot.className = running ? "sidebar-dot sidebar-dot-running" : unread ? "sidebar-dot sidebar-dot-unread" : "sidebar-dot";
  if (running) dot.title = "运行中";
  else if (unread) dot.title = "完成未读（点击切换后清除）";
  row.appendChild(dot);
  const main = document.createElement("span");
  main.className = "sidebar-item-main";
  const titleEl = document.createElement("span");
  titleEl.className = "sidebar-item-title";
  titleEl.textContent = item.title;
  const metaEl = document.createElement("span");
  metaEl.className = "sidebar-item-meta";
  metaEl.textContent = formatRelativeTime(item.modifiedAt, Date.now());
  main.appendChild(titleEl);
  main.appendChild(metaEl);
  row.appendChild(main);
  row.addEventListener("click", () => {
    unreadSessionIds.delete(item.id); // 切换即清除未读（点击意向即时生效；权威清除随切换后快照）
    post({ kind: "switch_session", sessionPath: item.path });
    renderSessions();
  });
  return row;
}

/** 全量重建（列表小，确定性高——renderCommandMenu 同口径）。 */
function renderSessions(): void {
  sidebarListEl.innerHTML = "";
  const items = sessionsCache;
  if (items.length === 0) {
    const empty = document.createElement("div");
    empty.className = "sidebar-empty";
    empty.textContent = "暂无历史会话";
    sidebarListEl.appendChild(empty);
    return;
  }
  // 运行中会话置顶分组：单活动会话（FR-SESS-06）下 = 当前会话且运行态；置顶重排 + 「运行中」分组标签
  if (isRunning() && activeSessionId !== null) {
    const idx = items.findIndex((s) => s.id === activeSessionId);
    const ordered = idx > 0 ? [items[idx], ...items.slice(0, idx), ...items.slice(idx + 1)] : items;
    const label = document.createElement("div");
    label.className = "sidebar-group-label";
    label.textContent = "运行中";
    sidebarListEl.appendChild(label);
    for (const item of ordered) sidebarListEl.appendChild(buildSessionRow(item));
    return;
  }
  for (const item of items) sidebarListEl.appendChild(buildSessionRow(item));
}

/**
 * sessions_list 快照接入（阶段四数据流终点）：
 * · 完成未读差分 = 相邻快照 modifiedAt 增长且非当前/上一帧活动会话（上一帧活动者的增长属
 *   用户正在阅读的内容，不标未读——防自家运行轮次被误标）；首帧基线不整列标未读；
 * · 切换到某会话（activeSessionId 承接）即清除其未读；离开列表的会话同步清未读集。
 */
function applySessionsSnapshot(sessions: SessionSidebarItem[], newActiveSessionId: string | null): void {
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

// ---------- 底部上下文用量行（FR-MOD-04） ----------

function refreshUsage(totalTokens: number | null, contextWindow: number | null): void {
  usageEl.textContent = formatContextUsage(totalTokens, contextWindow);
  const detail =
    totalTokens === null
      ? "当前会话尚无助手消息"
      : `最近一条助手消息 ${totalTokens.toLocaleString()} tokens${contextWindow ? ` / 窗口 ${contextWindow.toLocaleString()}` : ""}`;
  usageEl.title = `上下文用量：${detail}`;
}

function handleHostMessage(raw: unknown): void {
  const msg = raw as HostToWebview;
  if (!msg || typeof msg !== "object" || typeof (msg as { kind?: unknown }).kind !== "string") return;
  switch (msg.kind) {
    case "config": {
      sendModeEl.value = msg.sendMode;
      // Issue #53 阶段三:粘贴徽标阈值(宿主传入;旧 host 不发 → 默认 15)
      if (typeof msg.pasteBadgeThreshold === "number") pasteBadgeThreshold = msg.pasteBadgeThreshold;
      break;
    }
    case "session_reset": {
      clearMessages();
      sessionNameEl.textContent = msg.name || "未命名会话";
      invalidateSlashCommands(); // 会话切换后命令全集重取（prompt 模板/skills 随会话）
      endNewSessionFeedback(); // Issue #46：新建成功复位（占位条已被 clearMessages 权威清场，此处撤引用 + 复位按钮）
      break;
    }
    case "history_loaded": {
      loadHistory(msg.messages);
      invalidateSlashCommands();
      endNewSessionFeedback(); // Issue #46：权威重建到达即复位（成功路径兑底——含崩溃重启后的历史重放）
      break;
    }
    case "user_message": {
      // §10.12 D1：视图 id 直接取宿主单源 id——回声终稿 message_final 以同一 id 命中既有视图，
      // 走 finalize 就地更新（澄清 #16），不再产生第二个编号域
      const view = new MessageView(msg.id, "user", requestCopy);
      view.finalize({
        id: msg.id,
        role: "user",
        blocks: [{ type: "text", text: msg.text }],
        timestamp: Date.now(),
      });
      appendMessageView(view);
      break;
    }
    case "stream_start": {
      // 每轮流式开始默认置跟随态（FR-CHAT-09 ①）：先置态，后追加，追加后的滚动决策即走跟随模块
      follow.onStreamStart();
      const view = new MessageView(msg.messageId, "assistant", requestCopy);
      streamingViews.set(msg.messageId, view);
      appendMessageView(view);
      break;
    }
    case "text_delta": {
      streamingViews.get(msg.messageId)?.textDelta(msg.index, msg.delta);
      break; // 滚动决策在渲染点（renderObserver），delta 到达时 DOM 尚未变化
    }
    case "thinking_delta": {
      streamingViews.get(msg.messageId)?.thinkingDelta(msg.index, msg.delta);
      break;
    }
    case "toolcall_start": {
      streamingViews.get(msg.messageId)?.toolcallStart(msg.index, msg.id, msg.tool, msg.args, msg.summary);
      break;
    }
    case "toolcall_delta": {
      streamingViews.get(msg.messageId)?.toolcallDelta(msg.index, msg.delta);
      break;
    }
    case "toolcall_status": {
      const view = streamingViews.get(msg.messageId) ?? messageViews.get(msg.messageId);
      view?.toolcallStatus(msg.toolCallId, msg.status, msg.summary, msg.output, msg.outputTruncated);
      break; // 工具输出增量同属流式增量，渲染点统一走跟随决策（②：打断时不得推动滚动位置）
    }
    case "message_final": {
      // §10.12 D4：查视图顺序 streamingViews → messageViews；append 兑底收敛为两条合法场景
      // （①账本空的全新 user 回声，如扩展 custom_message；②重载/恢复后视图缺失的迟到终稿），
      // 幂等键 = 消息 id（appendMessageView 以 message.id 注册，同 id 重复 final → 就地 finalize 不再追加）
      const view = streamingViews.get(msg.messageId) ?? messageViews.get(msg.messageId);
      if (view) {
        view.finalize(msg.message);
        streamingViews.delete(msg.messageId);
        applyFollowScroll(); // 终稿重排后的滚动决策（此时仍在运行态，跟随则保持底部）
      } else {
        appendMessageView(MessageView.fromUiMessage(msg.message, requestCopy));
      }
      break;
    }
    case "run_state": {
      setRunState(msg.state);
      follow.onRunState(isRunning()); // idle 等非运行态不自动滚动（FR-CHAT-09 ④）
      if (msg.detail && (msg.state === "error" || msg.state === "aborted")) {
        showToast(msg.detail);
      }
      renderSessions(); // 阶段四：运行态翻转联动状态点/置顶分组（无快照时空重建零额外）
      break;
    }
    case "model_info": {
      refreshHeader(msg.model, msg.thinkingLevel, msg.sessionName);
      break;
    }
    case "session_name": {
      sessionNameEl.textContent = msg.name || "未命名会话";
      break;
    }
    case "error": {
      endNewSessionFeedback(); // Issue #46：失败路径复位按钮 + 撤占位；消息列表不动（保守版②不空屏）
      showError(msg.message, msg.hint);
      break;
    }
    case "toast": {
      showToast(msg.text);
      break;
    }
    case "external_change": {
      showExternalChangeBanner(msg.detail);
      break;
    }
    case "file_ref": {
      // Issue #53 阶段三:附件 chip 可视化(既有回填正文保留,chip 同步生成)
      addAttachChip(`@${msg.path}`);
      insertAtCursor(`@${msg.path} `, true);
      break;
    }
    case "input_prefill": {
      inputEl.value = msg.text;
      inputEl.focus();
      break;
    }
    case "commands": {
      // FR-CMD-03 ①：命令全集（空/不可用 → 状态机判定菜单不显示，⑤）
      cmdMenu.setCommands(msg.commands);
      renderCommandMenu();
      break;
    }
    case "models_list": {
      modelsCache = msg.models;
      if (!modelMenuEl.hidden) renderModelMenu(modelsCache);
      break;
    }
    case "usage_info": {
      refreshUsage(msg.totalTokens, msg.contextWindow);
      break;
    }
    case "sessions_list": {
      // 阶段四：宿主快照接入（未读差分/折叠态不受影响，全量重建列表）
      applySessionsSnapshot(msg.sessions, msg.activeSessionId);
      break;
    }
    default:
      break;
  }
}

window.addEventListener("message", (event: MessageEvent) => {
  handleHostMessage(event.data);
});

// 通知宿主就绪（宿主回放配置/状态/历史）
refreshSendEnabled(); // Issue #48：初始空输入即禁用（HTML disabled 属性同初值，双保险）
post({ kind: "ready" });
