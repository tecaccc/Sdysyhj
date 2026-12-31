// 队列/草稿域模块（Issue #58 批次 A A-⑥/A-⑦；【批 M5（TASK-079）域搬迁】原驻
// webview/main.ts :268-280（DOM）+ :348-370（状态）+ :1453-1718（域函数）纯搬运——
// R-65 阈值守卫线下治理（main.ts 输入面批 M5 增量回涨越线 → 队列/草稿域按 #113 拆分
// 纪律整体迁出；行数守恒算式扩五文件之和，重锚见任务单 TASK-079 §0）。
// 域内容：A-⑥ 队列状态机（running 态 follow-up 即时入列/回声出列/投递点）+ A-⑧ 草稿
// 搁置（两两交换零丢失 + 5s undo + 上限 20）+ 批 M5 #166 撤销历史随草稿持久化。
// 接线面：main.ts 导出的共享态/副作用通道（inputEl/post/attachChips/清空面/派生刷新）
// 经 import 消费——sessionsMenu/settingsScreen 同款循环 import 模式（模块顶层零
// main 绑定访问，调用面全部 boot 后运行时）。
import { isValidUndoState, type SerializedUndoState } from "../render/undoHistory";
import {
  attachChips,
  errorsEl,
  clearComposerAfterSend,
  composerSetState,
  inputRestHeightRef,
  inputUndoHistory,
  inputEl,
  isRunning,
  post,
  refreshInputDerived,
  renderAttChips,
  showToast,
  updatePlaceholderOverlay,
} from "../main";

// ---------- Issue #58 批次 A：本地队列 / 草稿 / 生成速度状态 ----------

/** A-⑥ 队列条目：running 态 follow-up 插话即时入列的本地状态（sent = 已投递待回声出列）。 */
interface QueuedMessage {
  id: string;
  /** 完整发送文本（含附件 chip 前缀，投递时原样作为 prompt 文本） */
  text: string;
  /** 已投递（正常收敛/下次运行投递点已 post），待消息流对应 user_message 回声出列 */
  sent: boolean;
}
const queuedMessages: QueuedMessage[] = [];
let queueSeq = 0;

/** A-⑦ 草稿：搁置的输入内容（文本 + chip 附件/粘贴原文 + 撤销历史），恢复时两两交换零丢失。
 *  批 M5（#166）：undo 面 = 搁置时撤销栈快照（搁置后拿回仍可 Z——草稿恢复连撤销历史
 *  一起还原；旧载荷无 undo 字段 → 恢复后采纳态不入栈，兼容一版）。 */
interface DraftEntry {
  id: string;
  text: string;
  chips: string[];
  undo?: SerializedUndoState;
}
const drafts: DraftEntry[] = [];
let draftSeq = 0;
/** 草稿上限（Issue #58 批次 A 定值；超限拒绝新搁置，不静默丢弃） */
const DRAFTS_MAX = 20;

/** 文本单行摘要（chip 形态展示）：首行 + 超长截断。 */
function summarizeText(text: string, max = 24): string {
  const line = text.split("\n")[0] ?? "";
  return line.length > max ? `${line.slice(0, max)}…` : line;
}

export function persistComposerState(): void {
  composerSetState({
    queue: queuedMessages.map((e) => ({ id: e.id, text: e.text, sent: e.sent })),
    drafts: drafts.map((e) => ({ id: e.id, text: e.text, chips: [...e.chips], undo: e.undo })),
    // Issue #117：输入框静止高度随队列/草稿同器持久化（null = 一行基线默认态）。
    inputRestHeight: inputRestHeightRef(),
  });
}

export function enqueueQueued(text: string): void {
  queuedMessages.push({ id: `q${++queueSeq}`, text, sent: false });
  renderQueueRow();
  persistComposerState();
}

/**
 * 投递点（A-⑥ 状态机）：正常收敛（running→idle）即时投递 / 新一轮 starting 补投
 * （停止后保留至下次运行——#46 语义对齐）。未投递（sent=false）条目逐条以 follow-up
 * 投递：idle 态首条经宿主 idle 分支成为新 run 的 run-head，其余入 pi follow-up 队列；
 * running 态（starting 补投）全部入 pi follow-up 队列。sent 标记防重投。
 */
export function drainQueuedMessages(): void {
  let dispatched = false;
  for (const entry of queuedMessages) {
    if (entry.sent) continue;
    post({ kind: "prompt", text: entry.text, mode: "followUp" });
    entry.sent = true;
    dispatched = true;
  }
  if (dispatched) {
    renderQueueRow();
    persistComposerState();
  }
}

/** 消息流对应 user_message 出列（A-⑥）：已投递（sent）条目按回声文本 FIFO 出列；
 * 未投递条目不入匹配面（防 steer 同文即发时误出列）。 */
export function dequeueByUserEcho(text: string): void {
  const idx = queuedMessages.findIndex((e) => e.sent && e.text === text);
  if (idx < 0) return;
  queuedMessages.splice(idx, 1);
  renderQueueRow();
  persistComposerState();
}

/** Issue #121（U-13）：已投递条目本地操作拒绝 toast 文案（禁用钮语义之外的反馈兑底面
 *  ——程序化 click / 键盘穿透路径不再静默 return）。 */
const QUEUED_SENT_TOAST = "已投递条目已进入 pi 队列，本地操作不再生效（等待消息流回声出列）";

function moveQueueEntry(index: number, delta: number): void {
  // Issue #121（U-13）：已投递条目拒绝本地移序（顺序已入 pi 队列不可达）；钮已 disabled，
  // 此处 toast 为程序化路径反馈兑底（与 #62 静默 return 缺口同族修法）。
  if (queuedMessages[index]?.sent) {
    showToast(QUEUED_SENT_TOAST);
    return;
  }
  const target = index + delta;
  if (target < 0 || target >= queuedMessages.length) return;
  const [entry] = queuedMessages.splice(index, 1);
  queuedMessages.splice(target, 0, entry);
  renderQueueRow();
  persistComposerState();
}

function removeQueueEntry(index: number): void {
  if (index < 0 || index >= queuedMessages.length) return;
  // Issue #121（U-13）：已投递条目拒绝本地移除（出列唯一通道 = 消息流回声 dequeueByUserEcho
  // ——本地 splice 对 pi 队列零效果，恒全亮钮为语义错位）。
  if (queuedMessages[index].sent) {
    showToast(QUEUED_SENT_TOAST);
    return;
  }
  queuedMessages.splice(index, 1);
  renderQueueRow();
  persistComposerState();
}

/** 转 steer 单发：未投递条目立即单发（running 态以 steer 即发；idle 态经宿主 idle 分支
 * 成新 run）并出列。已投递条目不允许改道（pi 队列无单条撤销通道，重发必双份——幂等拒绝；
 * Issue #121（U-13）：拒绝从静默 return 升级 toast 反馈，钮已 disabled 程序化路径兑底）。 */
function sendQueuedAsSteer(index: number): void {
  const entry = queuedMessages[index];
  if (!entry) return;
  if (entry.sent) {
    showToast("已投递条目不可转 steer：pi 队列无单条撤销通道，重发会产生双份消息");
    return;
  }
  post({ kind: "prompt", text: entry.text, mode: isRunning() ? "steer" : "auto" });
  queuedMessages.splice(index, 1);
  renderQueueRow();
  persistComposerState();
}

function buildQueueItem(entry: QueuedMessage, index: number): HTMLElement {
  const item = document.createElement("div");
  item.className = entry.sent ? "queue-item queue-item-sent" : "queue-item";
  item.title = entry.text;
  const textEl = document.createElement("span");
  textEl.className = "queue-item-text";
  textEl.textContent = summarizeText(entry.text);
  item.appendChild(textEl);
  const mkBtn = (label: string, cls: string, title: string, onClick: () => void): HTMLButtonElement => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = cls;
    btn.textContent = label;
    btn.title = title;
    btn.setAttribute("aria-label", `${title}（第 ${index + 1} 条）`);
    btn.disabled = entry.sent; // Issue #121（U-13）：已投递条目操作钮禁用（本地操作对 pi 队列零效果——恒全亮语义错位锄点）
    btn.addEventListener("click", onClick);
    return btn;
  };
  item.appendChild(mkBtn("↑", "queue-btn queue-up", "上移", () => moveQueueEntry(index, -1)));
  item.appendChild(mkBtn("↓", "queue-btn queue-down", "下移", () => moveQueueEntry(index, 1)));
  item.appendChild(mkBtn("转steer", "queue-btn queue-steer", "转 steer 单发", () => sendQueuedAsSteer(index)));
  item.appendChild(mkBtn("×", "queue-btn queue-remove", "移除", () => removeQueueEntry(index)));
  if (entry.sent) {
    const note = document.createElement("span");
    note.className = "queue-item-note";
    note.textContent = "已投递";
    note.title = "已在投递途中，等待消息流回声出列";
    item.appendChild(note);
  }
  return item;
}

/** 会话切换清空未投递插话（A-⑥：与旧会话语境绑定，防跨会话误投；main.ts session_reset 消费）。 */
export function clearQueuedMessages(): void {
  if (queuedMessages.length === 0) return;
  queuedMessages.length = 0;
  renderQueueRow();
  persistComposerState();
}

export function renderQueueRow(): void {
  queueRow.innerHTML = "";
  if (queuedMessages.length === 0) {
    queueRow.hidden = true;
    syncComposerCapHidden();
    return;
  }
  queueRow.hidden = false;
  const label = document.createElement("span");
  label.className = "queue-row-label";
  label.textContent = `排队 ${queuedMessages.length} 条 · 本轮结束后投递`;
  queueRow.appendChild(label);
  queuedMessages.forEach((entry, i) => queueRow.appendChild(buildQueueItem(entry, i)));
  syncComposerCapHidden();
}

// ---------- A-⑦ 草稿搁置 ----------

export function setAsideDraft(): void {
  const text = inputEl.value;
  if (text.trim().length === 0 && attachChips.length === 0) return; // 无物可搁
  if (drafts.length >= DRAFTS_MAX) {
    showToast(`草稿已达上限 ${DRAFTS_MAX} 份，请先恢复或删除部分草稿`); // 不静默丢弃
    return;
  }
  // Issue #166：撤销历史随草稿搁置（快照先于清空——clearComposerAfterSend 内 reset）
  const undoSnapshot = inputUndoHistory().saveState();
  drafts.push({ id: `d${++draftSeq}`, text, chips: attachChips.map((c) => c.text), undo: undoSnapshot });
  clearComposerAfterSend(); // 清空输入框（含 chip 附件与粘贴原文承载）
  renderDraftRow();
  persistComposerState();
}

/** 恢复 = 两两交换零丢失：草稿进输入框，当前输入内容（文本 + chip + 撤销历史）原样转为新草稿。 */
export function restoreDraft(index: number): void {
  const draft = drafts[index];
  if (!draft) return;
  const currentText = inputEl.value;
  const currentChips = attachChips.map((c) => c.text);
  // Issue #166：交换面的撤销历史快照（当前输入的栈转为新草稿载荷——双向保栈）
  const currentUndo = inputUndoHistory().saveState();
  drafts.splice(index, 1);
  if (currentText.trim().length > 0 || currentChips.length > 0) {
    // 交换不超上限：splice 已腾出一条位置，再 push 恒 ≤ DRAFTS_MAX
    drafts.push({ id: `d${++draftSeq}`, text: currentText, chips: currentChips, undo: currentUndo });
  }
  attachChips.length = 0;
  for (const chipText of draft.chips) attachChips.push({ text: chipText });
  renderAttChips();
  // Issue #166：草稿撤销历史还原（快照应用 = 值 + 选区 + 双栈；旧载荷无 undo → 采纳态）
  if (draft.undo !== undefined && isValidUndoState(draft.undo)) {
    inputUndoHistory().restoreDraftState(draft.undo);
  } else {
    inputEl.value = draft.text;
    inputUndoHistory().adopt();
    refreshInputDerived();
  }
  updatePlaceholderOverlay();
  renderDraftRow();
  persistComposerState();
}

function deleteDraft(index: number): void {
  const [removed] = drafts.splice(index, 1);
  if (!removed) return;
  renderDraftRow();
  persistComposerState();
  showUndoToast(`已删除草稿「${summarizeText(removed.text)}」`, () => {
    drafts.splice(Math.min(index, drafts.length), 0, removed); // 原位回插（其后删除则尾插）
    renderDraftRow();
    persistComposerState();
  });
}

/** 删除 5s undo toast：点击「撤销」原位恢复；5s 后自动消失（撤销窗口关闭）。 */
function showUndoToast(text: string, onUndo: () => void): void {
  const toast = document.createElement("div");
  toast.className = "toast undo-toast";
  const label = document.createElement("span");
  label.textContent = text;
  const undo = document.createElement("button");
  undo.type = "button";
  undo.className = "undo-toast-btn";
  undo.textContent = "撤销";
  undo.addEventListener("click", () => {
    onUndo();
    toast.remove();
  });
  toast.appendChild(label);
  toast.appendChild(undo);
  errorsEl.appendChild(toast);
  setTimeout(() => toast.remove(), 5000);
}

function buildDraftItem(draft: DraftEntry, index: number): HTMLElement {
  const item = document.createElement("div");
  item.className = "draft-item";
  const textEl = document.createElement("span");
  textEl.className = "draft-item-text";
  textEl.textContent = summarizeText(draft.text, 32);
  textEl.title = draft.chips.length > 0 ? `${draft.text}\n（含 ${draft.chips.length} 个附件/粘贴 chip）` : draft.text;
  item.appendChild(textEl);
  const mkBtn = (label: string, title: string, onClick: () => void): HTMLButtonElement => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "draft-btn";
    btn.textContent = label;
    btn.title = title;
    btn.setAttribute("aria-label", `${title}（第 ${index + 1} 份）`);
    btn.addEventListener("click", onClick);
    return btn;
  };
  item.appendChild(mkBtn("恢复", "恢复草稿（与当前输入内容交换）", () => restoreDraft(index)));
  item.appendChild(mkBtn("删除", "删除草稿（5 秒内可撤销）", () => deleteDraft(index)));
  return item;
}

export function renderDraftRow(): void {
  draftRow.innerHTML = "";
  if (drafts.length === 0) {
    draftRow.hidden = true;
    syncComposerCapHidden();
    return;
  }
  draftRow.hidden = false;
  const label = document.createElement("span");
  label.className = "draft-row-label";
  label.textContent = `${drafts.length} 份草稿`;
  draftRow.appendChild(label);
  drafts.forEach((draft, i) => draftRow.appendChild(buildDraftItem(draft, i)));
  syncComposerCapHidden();
}

// ---------- DOM（随域搬迁：A-⑥ 队列条目行 / A-⑦ 草稿行——#input-col 内、输入壳之前） ----------

const queueRow = document.createElement("div");
queueRow.id = "queue-row";
queueRow.className = "queue-row";
queueRow.hidden = true;
const draftRow = document.createElement("div");
draftRow.id = "draft-row";
draftRow.className = "draft-row";
draftRow.hidden = true;
// Issue #205（批 P11）顶帽连体：queue/draft 两行迁入 .composer-cap（与卡片同表面、上半
// 圆角 10px、负 margin 焊接卡顶——视觉连体；高度上限 min(150px, 25vh) 内部滚动）。
const composerCap = document.createElement("div");
composerCap.id = "composer-cap";
composerCap.className = "composer-cap";
composerCap.hidden = true; // 双行同隐 = 整帽零占位（#82 全局守卫）
{
  const inputCol = document.getElementById("input-col") as HTMLElement;
  const inputShell = document.getElementById("input-shell") as HTMLElement;
  composerCap.appendChild(queueRow);
  composerCap.appendChild(draftRow);
  inputCol.insertBefore(composerCap, inputShell); // 帽在卡上（#94 壳上族位序保持——两行整体上移一层）
}

/** 顶帽显隐单源：双行同隐 = 帽 hidden（renderQueueRow/renderDraftRow 两收敛点同步）。 */
function syncComposerCapHidden(): void {
  composerCap.hidden = queueRow.hidden && draftRow.hidden;
}

// ---------- getState 恢复（形状校验容错；#166 撤销历史随草稿恢复） ----------

/** 队列/草稿持久化恢复（main.ts boot 块调用；inputRestHeight 恢复面留 main.ts）。 */
export function restoreQueueDraftsFromSaved(saved: unknown): void {
  const s = saved as { queue?: unknown; drafts?: unknown } | null;
  if (s && Array.isArray(s.queue)) {
    for (const raw of s.queue) {
      const e = raw as { id?: unknown; text?: unknown; sent?: unknown };
      if (e && typeof e === "object" && typeof e.text === "string") {
        queuedMessages.push({
          id: typeof e.id === "string" ? e.id : `q${++queueSeq}`,
          text: e.text,
          sent: e.sent === true,
        });
      }
    }
  }
  if (s && Array.isArray(s.drafts)) {
    for (const raw of s.drafts) {
      const d = raw as { id?: unknown; text?: unknown; chips?: unknown; undo?: unknown };
      if (d && typeof d === "object" && typeof d.text === "string") {
        const chips = Array.isArray(d.chips) ? d.chips.filter((c): c is string => typeof c === "string") : [];
        // Issue #166：撤销历史随草稿恢复（形状校验容错——旧载荷/畸形零携带）
        const undo = isValidUndoState(d.undo) ? d.undo : undefined;
        drafts.push({ id: typeof d.id === "string" ? d.id : `d${++draftSeq}`, text: d.text, chips, undo });
      }
    }
  }
  renderQueueRow();
  renderDraftRow();
}
