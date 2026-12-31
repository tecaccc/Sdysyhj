// Webview 入口：消息流状态、输入区交互、宿主消息路由。

import type {
  HostToWebview,
  ModelSummary,
  RunState,
  SessionSidebarItem,
  SettingsItemState,
  SettingsScope,
  SettingsValue,
  SlashCommandInfo,
  UiMessage,
  WebviewToHost,
} from "../src/panel/messages";
import hljs from "highlight.js/lib/common";
import { CommandMenuState } from "./render/commandMenu";
import { FollowState } from "./render/followState";
import { MessageView, svgIcon, TERMINAL_ICON_D, WARNING_ICON_D } from "./render/messages";
import { d, setLocale } from "./i18n";
import {
  applyHostMotionConfig,
  DETAILS_HEIGHT_ANIM_MS,
  MOTION_EXIT_FALLBACK_MS,
  motionEnabled,
  motionEnter,
  motionExit,
} from "./render/motion";
import { createUndoHistory, isValidUndoState, type SerializedUndoState, type UndoHistoryController } from "./render/undoHistory";
import { createCaretController, normalizeCaretBlinkSpeed, normalizeCaretStyle } from "./render/caret";
import { createPlaceholderOverlay } from "./render/placeholder";
import { createComposerPasteRouter, type ImageChipData } from "./render/composerPaste";
import { createGhostScheduler, createGhostSuggestion } from "./render/ghostSuggestion";
import { createComposerContextMenu, type SendKeybinding, type SteerKeybinding } from "./render/composerContextMenu";
import { createRenderPump, type RenderPumpAction } from "./render/renderPump";
import {
  applySettingsPathPicked,
  applySettingsState,
  applyThinkingLevels,
  enterSettingsRoute,
  exitSettingsRoute,
  revokeSettingsPendingWriteKey,
  setSettingsStatus,
  settingsRouteActive,
} from "./main/settingsScreen";
import { applySessionsSnapshot, renderSessions } from "./main/sessionsMenu";
import { applyModelMenuRunState, applyModelsList, applyModelPinResult, applyPinnedModelsConfig, handleModelMenuDismiss } from "./main/modelMenu";
import { providerIconNodeFromRef } from "./main/providerIconView";
import {
  DEFAULT_FILE_ICON,
  DEFAULT_FOLDER_ICON,
  DEFAULT_FOLDER_OPEN_ICON,
  FILE_EXTENSION_ICONS,
  FILE_NAME_ICONS,
  FOLDER_NAME_ICONS,
  type FileIcon,
} from "./main/fileIcons";
import {
  clearQueuedMessages,
  enqueueQueued,
  dequeueByUserEcho,
  drainQueuedMessages,
  persistComposerState,
  renderDraftRow,
  renderQueueRow,
  restoreQueueDraftsFromSaved,
  setAsideDraft,
} from "./main/composerQueueDraft";
import {
  applyCompactionBusy,
  clearCompactionIfInFlight,
  closeUsageCardOnEscape,
  freezeUsageSpeedOnRunEnd,
  handleUsageCardDismiss,
  handleUsageInfo,
  refreshCompactBtn,
  refreshUsageMeterTitle,
  resetUsageSpeedBaseline,
  rerenderUsageCardIfOpen,
  snapUsageMeterOnRunEnd,
} from "./main/usageMeter";
import { runElapsedFreeze, runElapsedStart } from "./main/runElapsed"; // Issue #198（批 P6）：会话轮耗时秒表域体
import { bindSessionRoute, post, setRoutedSessionId } from "./main/sessionRoute"; // Issue #201（批 P8）：动作路由构造面（post 函数体迁出——路由字段附着）
import {
  activeMessageViews, activePartitionRoot, activeStreamingViews, appendMessageView, applySessionActivity,
  attachSessionPartition, bindSessionView, clearMessages, dropNonDisplayedSessionFrame, loadHistory,
  revertProvisionalSwap, shouldSkipHistoryReload,
} from "./main/sessionView"; // Issue #202（批 P9）：多会话视图域（消息分区/缓存/LRU/活动快照——三函数体迁入，调用名零变化）
export { compactTokenCount } from "./main/usageMeter"; // 【批 N 接线】原 main.ts 导出面——modelMenu ../main 消费链保持（再导出零改名）
export { post }; // Issue #201（批 P8）：sessionRoute post 再导出保 ../main 消费链（compactTokenCount 同构）
import "./styles/styles.css";
// Issue #151（批 M3b）：KaTeX 样式随 esbuild 入库（media/main.css 同名输出——离线纪律：
// 零 CDN/零运行时拉取；output:"mathml" 渲染面不消费 webfont，字体 url() 以 esbuild
// empty loader 剔除，见 esbuild.mjs webviewOptions loader 注记）。
import "katex/dist/katex.min.css";

declare function acquireVsCodeApi(): {
  postMessage(message: WebviewToHost): void;
  getState(): unknown;
  setState(state: unknown): void;
};

const vscode = acquireVsCodeApi();
bindSessionRoute(vscode); // Issue #201（批 P8）：动作路由构造面 API 句柄注入（sessionRoute 零二次 acquire）

// ---------- DOM 引用 ----------

/** 消息流容器（设置路由隐藏面——#chat-main 内三节点之一；Issue #103 后非滚动容器，内容自然高度） */
export const messagesWrapEl = document.getElementById("messages") as HTMLElement;
/** 唯一滚动容器（FR-CHAT-09 度量与滚动执行在此层）——Issue #103 统一滚动容器：
 *  #app-shell 承接滚动（原 #messages 内层滚动退役）；距底判定自然含输入区高度
 *  （拉到底 = 输入框完整可见为流末元素），阈值 40px 语义零改动（仅容器锄点迁移）。 */
const shellScrollEl = document.getElementById("app-shell") as HTMLElement;
export const errorsEl = document.getElementById("errors-col") as HTMLElement;
export const inputEl = document.getElementById("input") as HTMLTextAreaElement;
const sendBtn = document.getElementById("btn-send") as HTMLButtonElement;
export const newBtn = document.getElementById("btn-new") as HTMLButtonElement;
const settingsBtn = document.getElementById("btn-settings") as HTMLButtonElement;
export const sessionNameEl = document.getElementById("session-name") as HTMLElement; // 【批 N 接线】usageMeter 域 title 聚合消费（DOM 常量导出先例：messagesWrapEl/errorsEl/inputEl）
// Issue #85：#send-mode 裸 <select> → combobox 触发钮（value 属性承载当前模式，初值 steer =
// 旧 select 首选项默认面；config 载荷/行选中两挂点赋值——FR-CHAT-06 读值面零改动）。
const sendModeEl = document.getElementById("send-mode") as HTMLButtonElement;
/** Issue #85：插话模式自绘弹层与触发钮标签（模板字面在位——chatPanel 写域授权面，#81 先例同族）。 */
const sendModeMenuEl = document.getElementById("send-mode-menu") as HTMLElement;
// Issue #183（U-12-4）三容器 listbox 契约修（send-mode-menu 面）：行内 desc 子段使 option 名计算混入
// 说明文本 → 容器降 presentation + 渲染期重建内层 listbox（desc 语义并入 option aria-label、
// desc 转装饰面 aria-hidden——研发定夺留痕任务单 TASK-086；模板写域外，装载期 DOM 手术为
// 唯一落点；aria-label 同步摘除——presentation + 全局 aria 属性按冲突解算回退语义面）。
sendModeMenuEl.setAttribute("role", "presentation");
sendModeMenuEl.removeAttribute("aria-label");
const sendModeLabelEl = document.getElementById("send-mode-label") as HTMLElement;
// Issue #53 阶段三:粘贴徽标阈值(宿主 config 消息传入;默认 15,0=关闭)
let pasteBadgeThreshold = 15;
// 批 M5（#167）：高度缓动一次性立即路径（粘贴/拖放触发的重排不缓动——正文口径；
// 消费点 = autoGrowInput，被消费后即复位）。
let heightEaseSuppressed = false;
// 批 M5（#168/#170/#172）：输入面配置（宿主 config 载荷可选字段；旧宿主不发 = 缺省档）。
// 发送键位 enter = 既有 Enter 语义（Shift+Enter 换行）；插话键位 auto = 跟随发送键位。
let sendKeybinding: "enter" | "shiftEnter" | "ctrlEnter" = "enter";
let steerKeybinding: "auto" | "enter" | "shiftEnter" | "ctrlEnter" = "auto";
// 批 M5（#169）：占位符状态族证据面（model_info 已达且模型空 / models_list 已达且空 →
// 未就绪态；无证据不切——测试环境无 model_info 时保持正常态零误切）。
let modelInfoReceived = false;
let modelsEmptyKnown = false;
// 批 M5（#171）：模型可用性快照（models_list 同帧镜像——vision 判定消费面；
// modelMenu 域内聚不入双驻，此镜像为 main.ts 发送链路单源）。
let knownModels: ModelSummary[] = [];

/**
 * Issue #106：字号基号热更（config 载荷可选字段——旧宿主不发 = 继承态零动作）。
 * 有值 → documentElement 行内覆写基号（全阶字阶随 var() 计算链即时联动，零重载）；
 * null/缺省 → 移除行内覆写回退 :root 基号（界面 = 宿主 --vscode-font-size、代码 = 界面
 * md 档）——继承态与现状渲染一致（回归零漂移）。
 */
function applyFontScaleConfig(fontSize: number | null | undefined, monoFontSize: number | null | undefined): void {
  if (typeof fontSize === "number") {
    document.documentElement.style.setProperty("--sd-font-size", `${fontSize}px`);
  } else {
    document.documentElement.style.removeProperty("--sd-font-size");
  }
  if (typeof monoFontSize === "number") {
    document.documentElement.style.setProperty("--sd-font-mono-size", `${monoFontSize}px`);
  } else {
    document.documentElement.style.removeProperty("--sd-font-mono-size");
  }
  // Issue #117：字阶热更后输入框高度随新行高重排（一行基线/静止高均 computed 即时读）。
  autoGrowInput();
  // Issue #124（U-18）：字阶热更路径的 shell 高亮覆盖层几何同步（此前缺口：唯一同步点 =
  // 键入路径——高度变更×零键入时覆盖层 left/top/width/height 冻结旧值，至下次键入自愈）。
  if (shellModeActive()) syncShellOverlay();
}
/** Issue #117：输入框静止高度（用户拖拽偏好 px；null = 一行基线默认）。原值收存，
 *  clamp 在 inputRestHeightPx 消费面统一执行（字号热更后自动重校）。 */
let inputRestHeight: number | null = null;
// Issue #53 阶段三:附件 chip 列表(@文件 → 可删 chip;发送时展开为正文文本)
// 批 M5（#171）：可选 image 面（图片附件 chip——缩略图 + 暂存 path；文本前缀组帧排除）
// 【批 M5 域搬迁导出面】队列/草稿域（./main/composerQueueDraft.ts）消费（循环 import
// 接线先例 = sessionsMenu/settingsScreen）。
interface AttachChip {
  text: string;
  image?: ImageChipData;
}
export const attachChips: AttachChip[] = [];
const attChipRow = document.createElement("div");
attChipRow.id = "att-chip-row";
attChipRow.className = "att-chip-row";
attChipRow.hidden = true;
// Issue #94（U-03）：注入位迁「壳之上」族位（#input-col 内、.input-shell 之前）——原注
// 入行在 .input-shell 内 #input 之前（行向 flex 无 wrap：chip 与 textarea 争宽溢出）。
// 实际挂载在下方 shell-output-row 注入之后（壳上族位殿后行，保持与旧位紧邻输入框的
// 视觉邻接）；此处仅声明，见 main.ts 壳上族位注入处（带 #94 归因）。
const cmdMenuEl = document.getElementById("cmd-menu") as HTMLElement;
const modelBtn = document.getElementById("model-selector") as HTMLButtonElement;
const modelNameEl = document.getElementById("model-selector-name") as HTMLElement;
// Issue #128：模型钮 provider 品牌图标段（#model-selector-name 之前——chatPanel 模板写域外，
// webview 层手术注入先例 = A-③ 计量表替换 / #94 壳上族位同族）。品牌 glyph 源
// PROVIDER_ICONS（生成产物 webview/main/providerIcons.ts，@lobehub mono 变体提取）；
// 派生面 = webview/main/providerIconView.ts）；未命中 provider → 通用芯片 glyph 兜底。aria-hidden
// 装饰面（模型名语义由 #model-selector-name / modelBtn aria-label 承载——#123 口径）。
const modelIconEl = document.createElement("span");
modelIconEl.className = "model-selector-icon";
modelIconEl.setAttribute("aria-hidden", "true");
modelNameEl.parentElement!.insertBefore(modelIconEl, modelNameEl);
/** Issue #81：模型钮 thinking 次文本（模板字面在位——chatPanel 写域授权面；空 = 不占位）。 */
const modelThinkingEl = document.getElementById("model-selector-thinking") as HTMLElement;

// ---------- Issue #58 批次 A：Composer 交互深化（纯 webview 层） ----------
// chatPanel 模板本批仅 placeholder 写域授权 → 计量表升级与新节点全部在 webview 层手术创建。

const inputShell = document.getElementById("input-shell") as HTMLElement;

// Issue #77 合并单钮双态（#74 勘误增量，#58 A-⑤ 双钮拆分随之回归同槽）：停止并入
// #btn-send——running=停止恒态（盘色 --sd-error + 停止图标 12px + 点击幂等 abort），
// idle=发送；独立 #btn-stop（DOM 注入/壳内绝对定位/hidden 切换）整体退役。模板内建
// up/stop 双 SVG 同格叠放（grid-area 1/1），显隐由 CSS .running 单源切换；停止图标
// 12px 为 Issue #77 字面规格（模板 15px 经手术覆写——宿主模板写域禁改，main.ts 注入面）。
const sendStopIcon = sendBtn.querySelector(".btn-send-icon-stop");
sendStopIcon?.setAttribute("width", "12");
sendStopIcon?.setAttribute("height", "12");

// A-⑦ 草稿搁置按钮（清空输入框 → 「N 份草稿」行恢复/删除；两两交换零丢失；上限 20；删除 5s undo）。
// Issue #74 三钮重排：#btn-send 已在宿主模板迁 #input-bottom 右端（spacer→steer-chip→aside→send），
// 搁置钮同迁归队（壳内 margin 38 让位随迁出退役）；空输入 disabled 语义不变（A-⑦ 零语义变更）。
const asideBtn = document.createElement("button");
asideBtn.id = "btn-aside";
asideBtn.type = "button";
asideBtn.disabled = true;
asideBtn.title = "搁置为草稿";
asideBtn.setAttribute("aria-label", "搁置为草稿");
asideBtn.innerHTML =
  '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M8 2.6v6.2M5.5 6.7 8 9.2l2.5-2.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 10.4v2c0 .7.5 1.2 1.2 1.2h7.6c.7 0 1.2-.5 1.2-1.2v-2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
document.getElementById("input-bottom")!.insertBefore(asideBtn, sendBtn);

// A-⑥ 队列条目行 / A-⑦ 草稿行（输入区上方：#input-col 内、输入壳之前）——【批 M5 域搬迁】
// DOM 创建随队列/草稿域归 ./main/composerQueueDraft.ts（#94 壳上族位 insertBefore 序保持）。
const inputCol = document.getElementById("input-col") as HTMLElement;

// 【#113 凝聚域拆分】会话头部下拉域（DOM 引用 + 未读差分状态 + 渲染交互全套）已纯搬运至
// ./main/sessionsMenu.ts（原 :214-226 + :2942-3199；逐字节零行为变更）。

// ---------- 状态 ----------

// 【#202 批 P9 迁出】消息视图册（messageViews/streamingViews）与 appendMessageView/clearMessages/loadHistory 三函数体归 ./main/sessionView.ts（分区化——活动分区面；调用名零变化经 import 消费）
let runState: RunState = "idle";
/** Issue #77 合并单钮双态：停止在途（已 post abort、等待 run_state 回置）——在途 disabled
 * +「正在停止…」；回非运行态/新轮 starting 归零（失败恢复；#58 A-⑤ 停止钮同口径迁移）。 */
let stopAbortInFlight = false;
let lastAtTrigger = 0;
/** 当前模型名（FR-MOD-01③ 底部选择器展示与当前项标记） */
let currentModel = "";
/** 【M1 拆分】模型菜单域读取面（./main/modelMenu.ts 消费：当前模型行锚定）——写入仅限本文件（ESM 单向写权）。 */
export function currentModelRef(): string {
  return currentModel;
}
/** 【批 N 接线】thinking 档域内引用（./main/usageMeter.ts usageTitleText 聚合行消费——currentModelRef 同构先例）。 */
export function currentThinkingLevelRef(): string {
  return currentThinkingLevel;
}
/** Issue #135：在途乐观切换链（ref + 回滚位）——选中即改本地态；失败回滚 = 链条目逆恢复；
 *  权威 model_info 到达整链清空（覆盖语义，正文「保持面」口径）。 */
interface OptimisticModelSwitch {
  ref: string;
  previousModel: string;
}
const optimisticModelSwitches: OptimisticModelSwitch[] = [];

/** Issue #135：模型切换乐观更新——选中即本地改 currentModel + 底部钮就地刷新（无网络等待感；
 *  菜单勾选标记随 currentModelRef 单源同步）；同一模型重选 = 无操作（零链条目）。
 *  modelMenu.selectModelItem 在 post set_model 后调用（失败回滚经 set_model_failed 回执）。 */
export function applyOptimisticModel(provider: string, modelId: string): void {
  const ref = `${provider}/${modelId}`;
  if (currentModel === ref) return;
  optimisticModelSwitches.push({ ref, previousModel: currentModel });
  currentModel = ref;
  renderModelDisplay(ref, currentThinkingLevel);
}

/** Issue #135：切换失败回滚（set_model_failed 回执）——链条目按 ref 对账摘除 + 链压缩
 *  （R-79：失败项摘除后，以失败态为回滚位的后续条目改指失败项的前位——双失败交错
 *  [选中 B → 覆盖选 C → B 失败 → C 失败] 的回滚终点恒为真实在位态，不错标已失败乐观态）；
 *  仅当失败项仍为当前展示态时回滚（被后续选中/权威回推覆盖则不动覆盖态）；toast 沿用
 *  既有「切换模型失败」文案族（detail 携宿主错误详情，缺省纯回滚提示）。 */
export function applySetModelFailed(provider: string, modelId: string, detail?: string): void {
  const ref = `${provider}/${modelId}`;
  const idx = optimisticModelSwitches.findIndex((s) => s.ref === ref);
  if (idx === -1) return; // 无在途记录（非本面板乐观路径，如宿主侧 QuickPick 通道失败）——本地态未被乐观改，零动作
  const entry = optimisticModelSwitches[idx]!;
  optimisticModelSwitches.splice(idx, 1);
  // R-79 链压缩：失败态从未真实在位——以之为回滚位的在途条目改指失败项前位（交错回滚终点正确性）
  for (const later of optimisticModelSwitches) {
    if (later.previousModel === ref) later.previousModel = entry.previousModel;
  }
  if (currentModel !== ref) return; // 已被更新乐观态/权威 model_info 覆盖——不回滚覆盖态
  currentModel = entry.previousModel;
  renderModelDisplay(entry.previousModel, currentThinkingLevel);
  // Issue #162（批 M4）：错误域经 d() 键表单源（error.switchModelFailed；detail 为宿主错误
  // 原文透传不入键表——宿主侧文案面不在 webview 键表域）。
  const failedBase = d("error.switchModelFailed");
  showToast(detail ? `${failedBase}：${detail}` : failedBase);
}
/** 当前 thinking 等级（A-④ 状态行分段重组需要，与 currentModel 同源同寿命） */
let currentThinkingLevel = "";

// ---------- Issue #58 批次 A：本地队列 / 草稿状态（【批 M5 域搬迁】归 ./main/composerQueueDraft.ts——导出消费面接线见 import 块） ----------

/** C-⑩ shell 变身态（输入以 ! 开头 = 在位；refreshShellMode 单源切换）。 */
let shellMode = false;

// 批 M5（#169）：占位符状态族与富渲染层接管 A-①/C-⑩ 既有两常量（i18n 键表单源
// d() 派生；chatPanel 模板初值保留为无 JS 兑底——双源同步面注记任务单 §1-#169）。

// ---------- Issue #58 批次 C：! Shell 直通（textarea 变身 + 宿主执行通道 + 标记块） ----------

/** 标记块定界符（Issue #58 C-⑩ spec 字面）：随下一条消息附加的 shell 输出块。 */
const SHELL_MARKER_BEGIN = "--- sdysyhj-shell-output ---";
const SHELL_MARKER_END = SHELL_MARKER_BEGIN;

// ---------- 批 M5（#169）：富占位符状态机（渲染层 render/placeholder.ts 注入） ----------
// 状态族：shell（既有语义收编）/ running（既有）/ 未就绪（模型空或未认证引导）/
// 正常（教学默认）——证据面见 modelInfoReceived/modelsEmptyKnown（无证据不切，
// 测试环境无 model_info/models_list 时保持正常态零误切）。
/** 占位符未就绪态判定（正向证据面：model_info 已达且模型空，或 models_list 已达且空）。 */
function placeholderUnready(): boolean {
  return (modelInfoReceived && currentModel === "") || modelsEmptyKnown;
}

/** 当前发送键位展示名（占位符 {send} 插值 + 右键菜单勾选文案共源）。 */
function sendKeyLabel(): string {
  if (sendKeybinding === "shiftEnter") return "Shift+Enter";
  if (sendKeybinding === "ctrlEnter") return "Ctrl+Enter";
  return "Enter";
}

/** 占位符状态族源文本（d() 单源；富源 → 原生属性 = stripEmphasis）。 */
function placeholderRichText(): string {
  if (shellModeActive()) return d("input.placeholder.shell");
  if (isRunning())
    return d("input.placeholder.running", { mode: sendModeEl.value === "followUp" ? "follow-up" : "steer" });
  if (placeholderUnready()) return d("input.placeholder.unready");
  return d("input.placeholder.default", { send: sendKeyLabel() });
}

const placeholderOverlay = createPlaceholderOverlay({
  inputEl,
  inputShell,
  stateText: placeholderRichText,
  ghostActive: (): boolean => ghostController.visible || ghostController.generating,
});

/** 双面收敛单源（refreshShellMode/输入/程序化路径共调；导出面 = 自适应重排测试直驱）。 */
export function updatePlaceholderOverlay(): void {
  placeholderOverlay.update();
}

/** 输入是否处于 shell 模式：文本以 ! 开头（前导空白容忍）。 */
function shellModeActive(): boolean {
  return inputEl.value.startsWith("!");
}

/** 尚未执行的 shell 输出条目（id = 宿主 shell_result 执行 id；随下一条消息以标记块附加）。 */
interface ShellOutputEntry {
  id: string;
  command: string;
  output: string;
  exitCode: number | null;
}
const shellOutputs: ShellOutputEntry[] = [];
/** 「不发送给模型」开关（会话内粘性，默认发送；toggle 钮 aria-pressed 承载）。 */
let shellIncludeInContext = true;

/** shell 变身三件套（webview 层手术创建——批次 A 同口径，chatPanel 模板零改动）：
 * · $ gutter（行首 warning accent 色，宽 14px 与 #input padding 同步）；
 * · hljs bash 高亮覆盖层（文字透明化：#input 变身态 color:transparent + 覆盖层
 *   innerHTML = hljs.highlight(...bash).value，复用 #53 阶段一 --sd-hljs token 面）；
 * · 「不发送给模型」toggle 钮（aria-pressed；仅本地查看语义开关）。 */
const shellGutter = document.createElement("div");
shellGutter.id = "shell-gutter";
shellGutter.className = "shell-gutter";
shellGutter.setAttribute("aria-hidden", "true");
shellGutter.textContent = "$";
shellGutter.hidden = true;
inputShell.insertBefore(shellGutter, document.getElementById("cmd-menu")!);

const shellOverlay = document.createElement("pre");
shellOverlay.id = "shell-overlay";
shellOverlay.className = "shell-overlay";
shellOverlay.setAttribute("aria-hidden", "true");
shellOverlay.hidden = true;
inputShell.insertBefore(shellOverlay, document.getElementById("input")!);

const shellToggle = document.createElement("button");
shellToggle.id = "shell-include-toggle";
shellToggle.type = "button";
shellToggle.className = "shell-include-toggle";
shellToggle.textContent = "不发送给模型";
shellToggle.hidden = true;
shellToggle.setAttribute("aria-pressed", "false"); // 默认「随下一条消息发送」在位
shellToggle.title = "shell 输出将随下一条消息以标记块附加给模型（点击切换为仅本地查看）";
shellToggle.addEventListener("click", () => {
  shellIncludeInContext = !shellIncludeInContext;
  applyShellIncludeToggle();
});
inputShell.appendChild(shellToggle);

/** 「不发送给模型」开关状态面（aria-pressed 承载；pressed = 仅本地查看零泄漏）。
 *  开 = 输出将随下一条消息以标记块附加（spec「随下一条消息发送」默认）；关 = 仅本地查看。 */
function applyShellIncludeToggle(): void {
  shellToggle.setAttribute("aria-pressed", String(!shellIncludeInContext));
  shellToggle.title = shellIncludeInContext
    ? "shell 输出将随下一条消息以标记块附加给模型（点击切换为仅本地查看）"
    : "shell 输出仅本地查看，不随消息发送给模型（点击恢复随下一条消息发送）";
  refreshShellOutputRow();
}

/** 首次 shell 执行后开关常驻（可随时切回发送；不吸附进 shell 模式防「关后不可再开」死角）。 */
let shellFeatureUsed = false;

/** shell 模式开合单源：类切换 + 高亮同步 + placeholder（shell 语义优先）+ 开关可见性。 */
function refreshShellMode(): void {
  const active = shellModeActive();
  if (active !== shellMode) {
    shellMode = active;
    inputShell.classList.toggle("shell-active", active);
    if (!active) shellOverlay.innerHTML = "";
  }
  shellGutter.hidden = !active;
  shellOverlay.hidden = !active;
  // 批 M5（#169）：占位符状态族经 d() 单源 + overlay 双面收敛（富渲染 + 原生属性兕底）
  updatePlaceholderOverlay();
  if (active) syncShellOverlay();
  shellToggle.hidden = !(active || shellFeatureUsed);
  refreshShellOutputRow();
}

/** 高亮覆盖层同步：几何对位（offsetLeft/Top/Width/Height 相对壳层——真浏览器逐字对齐；
 *  jsdom 无布局恒 0 退化无害，#D-10 同口径）+ hljs bash 高亮（语言不可用 → 纯文本兑底）；
 *  文字透明化（textarea color:transparent）与 token 着色（--sd-hljs 面）由 CSS 承担。 */
function syncShellOverlay(): void {
  shellOverlay.style.left = `${inputEl.offsetLeft}px`;
  shellOverlay.style.top = `${inputEl.offsetTop}px`;
  shellOverlay.style.width = `${inputEl.offsetWidth}px`;
  shellOverlay.style.height = `${inputEl.offsetHeight}px`;
  shellOverlay.scrollTop = inputEl.scrollTop; // 多行超限内滚随动（真浏览器生效）
  const body = inputEl.value.slice(1); // 去 ! 前缀高亮命令体
  try {
    shellOverlay.innerHTML = hljs.highlight(body, { language: "bash" }).value;
  } catch {
    shellOverlay.textContent = body;
  }
}

/** shell 输出卡（消息流内；等宽 + exit 状态色 + 随消息发送/仅本地查看注记）。 */
function appendShellResultCard(entry: {
  id: string;
  command: string;
  exitCode: number | null;
  output: string;
  outputTruncated: boolean;
  durationMs: number;
  timedOut: boolean;
  includeInContext: boolean;
}): void {
  const card = document.createElement("div");
  card.className = "shell-result-card";
  card.dataset.shellId = entry.id;
  const head = document.createElement("div");
  head.className = "shell-result-head";
  // Issue #88（C-⑩ 联动）：头部终端图标与 bash 工具卡同源身份（TERMINAL_ICON_D 与
  // TOOL_ICONS.bash 同值单源——messages.ts 注册表导出复用，零第二实现体）。
  const icon = document.createElement("span");
  icon.className = "shell-result-icon";
  icon.appendChild(svgIcon(TERMINAL_ICON_D));
  head.appendChild(icon);
  const cmdEl = document.createElement("code");
  cmdEl.className = "shell-result-cmd";
  cmdEl.textContent = `$ ${entry.command}`;
  head.appendChild(cmdEl);
  const statusEl = document.createElement("span");
  const statusText = entry.timedOut
    ? "超时"
    : entry.exitCode === null
      ? "无法执行"
      : entry.exitCode === 0
        ? "exit 0"
        : `exit ${entry.exitCode}`;
  statusEl.className =
    entry.exitCode === 0 && !entry.timedOut ? "shell-result-status shell-result-ok" : "shell-result-status shell-result-fail";
  statusEl.textContent = statusText;
  head.appendChild(statusEl);
  const metaEl = document.createElement("span");
  metaEl.className = "shell-result-meta";
  metaEl.textContent = `${(entry.durationMs / 1000).toFixed(1)}s`;
  head.appendChild(metaEl);
  card.appendChild(head);
  if (entry.output.length > 0) {
    const outEl = document.createElement("pre");
    outEl.className = "shell-result-output";
    outEl.textContent = entry.output;
    card.appendChild(outEl);
    if (entry.outputTruncated) {
      const noteEl = document.createElement("div");
      noteEl.className = "shell-result-truncated";
      noteEl.textContent = "输出过长，仅保留尾部（截断同工具卡口径）";
      card.appendChild(noteEl);
    }
  }
  const note = document.createElement("div");
  note.className = "shell-result-note";
  note.textContent = entry.includeInContext
    ? "将随下一条消息发送（标记块附加，发送后清除）"
    : "仅本地查看（不发送给模型）";
  card.appendChild(note);
  activePartitionRoot().appendChild(card); // 【#202 批 P9】shell 输出卡入活动分区根（分区化——切离随分区冻结/清场随分区 wipe）
  applyFollowScroll();
}

/** 待发送 shell 输出行（输入区上方；随下一条消息附加，提醒用户输出将进模型上下文）。 */
const shellOutputRow = document.createElement("div");
shellOutputRow.id = "shell-output-row";
shellOutputRow.className = "shell-output-row";
shellOutputRow.hidden = true;
inputCol.insertBefore(shellOutputRow, inputShell);

// Issue #94（U-03）：附件 chip 行迁出输入壳——「壳之上」族位注入（#input-col 内、
// .input-shell 之前；queue-row/draft-row/shell-output-row 同域先例见上方 insertBefore 链）。
// 原注入位在 .input-shell 内 #input 之前：壳为行向 flex 无 wrap，窄面板下 .att-chip
// （max-width 帽）与 #input min-content 行向争宽溢出（U-03 量化：300px 面板溢出 ≈202px
// 被 body overflow:hidden 裁切）。迁出后壳内仅余 textarea + 弹层（cmd-menu/file-menu），
// 行向争宽面退役；族内殿后行（shell-output-row 之后、壳之前）保持与旧位紧邻输入框的视觉
// 邻接。载体 id/类不变——paste-badge/file-menu/merge-send-stop 域断言面零回退（DOM 序
// 重锚归因 #94，新位锚在 test/unit/webview-batchA-behavior.test.ts ①）。
inputCol.insertBefore(attChipRow, inputShell);

function refreshShellOutputRow(): void {
  shellOutputRow.innerHTML = "";
  if (!shellIncludeInContext || shellOutputs.length === 0) {
    shellOutputRow.hidden = true;
    return;
  }
  shellOutputRow.hidden = false;
  const label = document.createElement("span");
  label.className = "shell-output-row-label";
  label.textContent = `将随下一条消息发送：${shellOutputs.length} 段 shell 输出`;
  shellOutputRow.appendChild(label);
  const clearBtn = document.createElement("button");
  clearBtn.type = "button";
  clearBtn.className = "shell-output-clear";
  clearBtn.textContent = "×";
  clearBtn.title = "清除待发送 shell 输出（不发送）";
  clearBtn.setAttribute("aria-label", "清除待发送 shell 输出");
  clearBtn.addEventListener("click", () => {
    shellOutputs.length = 0;
    refreshShellMode();
  });
  shellOutputRow.appendChild(clearBtn);
}

/** 标记块组帧：\`! cmd\` 行 + 定界符 + 输出（尾随截断注记）—— 以 @文件引用同机制附加到 prompt 文本。 */
function composeShellMarkerBlocks(): string {
  // 「不发送给模型」在位 = 零泄漏（条目保留，恢复开关后随下一条消息可再附加）
  if (shellOutputs.length === 0 || !shellIncludeInContext) return "";
  const blocks = shellOutputs.map((e) => {
    const clipped = e.output.length > 0 ? e.output : "（无输出）";
    return [SHELL_MARKER_BEGIN, `$ ${e.command}`, clipped, SHELL_MARKER_END].join("\n");
  });
  const payload = blocks.join("\n\n");
  shellOutputs.length = 0; // 发送后清除（spec）
  return payload;
}

export function isRunning(): boolean {
  return runState === "starting" || runState === "streaming";
}

/** 【批 M5 域搬迁导出面】队列/草稿域持久化通道（vscode.setState 单源保持 main.ts）。 */
export function composerSetState(state: unknown): void {
  vscode.setState(state);
}

/** 【批 M5 域搬迁导出面】静止高度读取（persistComposerState 载荷面）。 */
export function inputRestHeightRef(): number | null {
  return inputRestHeight;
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

/** Issue #180（批 O1）：直发锚底一次性回声滚动标记（idle 态直发挂，回声消费即清）。
 *  ④ 例外条款：发送点滚底后回声追加仍会推底（视口距底 = 回声高度 >40px）——标记在位时
 *  user_message 回声追加保底滚底 + 即清（回声可见性兑底）；无标记回声（队列投递/steer/
 *  其他来源）不滚（发送点未挂标记）；会话权威重建点随 clearMessages 撤销（跨会话不残留）。 */
let directSendEchoScrollPending = false;

/** 视口底缘距滚动底端的像素距离（≥0；容器锄点 = #app-shell，Issue #103 唯一滚动容器——
 *  距底判定自然含输入区高度，跟随 = 滚到流底 = 输入框完整可见）。 */
function distanceFromBottom(): number {
  return Math.max(0, shellScrollEl.scrollHeight - shellScrollEl.clientHeight - shellScrollEl.scrollTop);
}

/** 滚到流底（距底 0px；输入区为滚动流末元素——拉到底即输入框完整可见）。
 *  已在底部时无位移不产生 scroll 事件，不自标记。 */
function scrollMessagesToBottom(): void {
  const target = shellScrollEl.scrollHeight - shellScrollEl.clientHeight;
  if (shellScrollEl.scrollTop === target) return;
  selfScrollPending = true;
  shellScrollEl.scrollTop = target;
}

/** 消息追加/增量渲染后的统一滚动决策：跟随则保持“在底部”，打断则不推动滚动位置
 *  （scrollTop 保持用户所选，②）。
 *  【批 K/#173】增量补偿：仅内容增长时推进（滚到新底 = 旧底 + 增量，视口底缘随内容底缘
 *  下移）；内容收缩（占位切换/收养定型/重排紧凑化——KaTeX 成形等）保持视口不动，跟随滚动
 *  零上跳（渲染类高度变化不再逐 mutation 硬设 scrollTop——#173 根因一）。基线随每次渲染点
 *  刷新（打断/idle 亦刷新，恢复跟随时增量自当前点起算）。 */
let followBaseHeight = 0;

function applyFollowScroll(): void {
  const height = shellScrollEl.scrollHeight;
  const grew = height > followBaseHeight;
  followBaseHeight = height;
  if (follow.shouldAdvanceFollowOnRender(grew)) scrollMessagesToBottom();
}

/** Issue #180（批 O1）直发锚底（FR-CHAT-09 ④ 例外条款）：发送动作瞬间滚底 + 跟随态置位 +
 *  挂一次性回声滚动标记。仅 idle 态直发进入本路径（sendInput 直发分支判定隔离）——running
 *  态插话/排队发送与队列投递不滚不置标记（阅读零打扰，Issue 人类确认口径 ③）。 */
function anchorBottomForDirectSend(): void {
  follow.onDirectSendAnchor();
  directSendEchoScrollPending = true;
  scrollMessagesToBottom();
}

// 增量渲染点 = 消息区 DOM 实际变化点（增量合并渲染：正文稳定前缀+尾段增量，三档节流
// ≤8KB rAF / 8–32KB 50ms / >32KB 100ms，Issue #146；delta 事件经渲染事件泵合批，Issue #143）。
// 在渲染点而非 delta 事件到达时做跟随决策：合批渲染真正改 DOM 后立刻回底，
// 视口在两次渲染之间始终距底 0px（① “每次增量渲染后保持底部”）；打断时决策为 false，不动滚动位置（②）。
// Issue #103：观察面随唯一滚动容器上移至 #app-shell 子树（队列/草稿/shell 行位于流内
// 同触跟随重估——原 #messages 子树观察面扩展；设置屏在路由下不可见不参与流）。
const renderObserver = new MutationObserver(() => applyFollowScroll());
renderObserver.observe(shellScrollEl, { childList: true, subtree: true, characterData: true });

shellScrollEl.addEventListener("scroll", () => {
  if (selfScrollPending) {
    selfScrollPending = false; // 本次滚动由跟随逻辑发起，非用户操作
    return;
  }
  follow.onUserScroll(distanceFromBottom()); // >40px 打断（②）；≤40px 恢复（③）
});

// ---------- 渲染：错误与提示 ----------
// Issue #99（U-08）：三通道动态反馈补齐 aria 语义（对 AT 零静默）——错误卡 role=alert（即时
// 宣告，VS Code 自身通知同基准）/ toast role=status（polite 状态变化）/ banner role=status；
// 容器 #errors role=log（chatPanel 模板，隐式 aria-live=polite）兜底非紧急侵入档。

function showError(message: string, hint?: string): void {
  const card = document.createElement("div");
  card.className = "error-card";
  card.setAttribute("role", "alert"); // Issue #99（U-08）：需用户行动的错误即时宣告（assertive）
  const title = document.createElement("div");
  title.className = "error-title";
  // Issue #96（U-05）：警示 emoji 前缀 → 内联 SVG（WARNING_ICON_D 单源；随 .error-card 错误色
  //  currentColor 变色，#47 口径）；textContent 纯文案零 emoji 残留。
  title.appendChild(svgIcon(WARNING_ICON_D));
  title.appendChild(document.createTextNode(message));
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

export function showToast(text: string): void {
  // Issue #63/R-53：toast 落点在 errors-col，设置路由在位期间被路由隐藏且 4s 自删零回看
  // （auto-compaction 完成/已中止、run_state error detail、新建会话在途等宿主推送全盲）。
  // 修复（Issue 规格最小面 = 屏内状态行镜像通道，#59 guard error 卡镜像同款）：路由在位时
  // 镜像非错误态文本至 settingsStatus 行（不挂 error 变色类），屏内可见；后续 settings_state /
  // 写入反馈/新镜像自然覆盖（状态行单行语义）；退出路由后主落点照常（4s 自删不变）。
  if (settingsRouteActive) setSettingsStatus(text);
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status"); // Issue #99（U-08）：瞬态提示 polite 状态宣告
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
  banner.setAttribute("role", "status"); // Issue #99（U-08）：持久状态横幅 polite 宣告（非紧急侵入）
  const text = document.createElement("span");
  // Issue #96（U-05）：警示 emoji 前缀 → 内联 SVG（WARNING_ICON_D 同源单源）。
  text.className = "banner-text";
  text.appendChild(svgIcon(WARNING_ICON_D));
  // Issue #162（批 M4）：错误/警示域尾句经 d() 键表单源（error.staleViewSuffix；detail 为宿主载荷透传）。
  text.appendChild(document.createTextNode(`${detail} ${d("error.staleViewSuffix")}`));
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

// ---------- 新建会话在途反馈（Issue #46：点击即时反馈 + 成败两路复位；Issue #127：sticky 可见性收口） ----------

/** 新建会话在途占位条（「正在新建会话…」；在场 = 在途 = hidden 撤除）。Issue #127 迁位：
 *  原落 #messages-col 流末——长会话视口滚至流上方时 10s+ 不可见（「点了没反应」）；迁入
 *  #input-col 首子（.input-shell 之上 = 文本框正上方）随 #input-area sticky bottom（#115
 *  先例锚）恒可见——零滚动动作、零流内 append 触底。恒驻槽位 + hidden 属性切换可见性
 *  （#82 全局守卫；footer 为 sticky bottom 锚，显形增高向上生长、输入框零顶动）；.toast
 *  视觉族复用 + role=status（#99/U-08 三通道口径补课）。迁出消息流后不再依赖
 *  clearMessages() 清场——复位唯一收敛点 = endNewSessionFeedback；壳上族位先例同构
 *  （queue-row/draft-row/shell-output-row/att-chip-row 的 hidden 槽位 + insertBefore 链）。 */
const newSessionPendingEl = document.createElement("div");
newSessionPendingEl.id = "new-session-pending";
newSessionPendingEl.className = "toast";
newSessionPendingEl.setAttribute("role", "status");
newSessionPendingEl.textContent = "正在新建会话…";
newSessionPendingEl.hidden = true;
inputCol.insertBefore(newSessionPendingEl, inputCol.firstChild); // 首子位（壳上族位最上）

/** btn-new 点击即时反馈（Issue #46「点击 <100ms 可见」）：同步禁用按钮 + toast + 占位条
 *  显形（输入区 sticky 层恒可见——不依赖滚动位置；new_session RPC 含 pi 侧 teardown +
 *  runtime 重建，实测 10–12.5s，感知层治标）。占位叠加不清场：旧消息保留到 session_reset
 *  权威 clearMessages；失败（error）仅复位 + 隐藏占位、不清消息列表（保守版②）。设置路由
 *  期间 #input-area 被路由 hidden 但头部新建钮不随路由隐藏——屏内可见性由 showToast 内
 *  #63/R-53 守卫镜像设置屏状态行承载（toast 落点不动——#errors-col 盲区为独立面，Issue
 *  #127 边界明示不做）。防重入第一道在点击处（disabled），宿主 in-flight 标志为权威兑底。 */
function beginNewSessionFeedback(): void {
  if (!newSessionPendingEl.hidden) return; // 已在途：不重复叠加反馈
  newBtn.disabled = true;
  showToast("正在新建会话…");
  newSessionPendingEl.hidden = false;
}

/** 反馈复位（成功/失败两路径收敛点）：按钮恢复 + 占位条隐藏。消息列表清理只由
 *  session_reset/history_loaded 权威路径执行（占位条恒驻输入区槽位、不随 clearMessages
 *  清场）；失败路径不清消息——Issue #46 验收「错误卡片可见 / 按钮复位 / 消息区不空屏」。 */
function endNewSessionFeedback(): void {
  newBtn.disabled = false;
  newSessionPendingEl.hidden = true;
}

/** Issue #165（批 M4）：会话切换在途加载面——不可知进度场景（pi 侧会话 teardown + 历史
 *  重建，进度不可知）→ 细条 indeterminate 滑动（.sd-progress-indeterminate——样式随
 *  styles.css 批 M4 节；关动效 = 静态条仍可见结构）+ 文本注记保留可访问语义（role=status，
 *  a11y 兜底口径——动效仅视觉层）。恒驻输入区槽位（#127 newSessionPending 同构壳上族位）；
 *  复位收敛点 = session_reset/history_loaded 两权威路径（endSwitchSessionFeedback）。 */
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
// 槽位序：newSessionPending 首子位保持（#127 锚——切换槽位插其后，DOM 序断言零回退）。
inputCol.insertBefore(switchPendingEl, newSessionPendingEl.nextSibling);

/** Issue #165：切换在途显形（sessionsMenu 行选中派发点调用；防重入幂等）。 */
export function beginSwitchSessionFeedback(): void {
  if (!switchPendingEl.hidden) return;
  switchPendingEl.hidden = false;
}

/** Issue #165：切换反馈复位（session_reset/history_loaded 权威路径收敛点）。 */
function endSwitchSessionFeedback(): void {
  switchPendingEl.hidden = true;
}

// ---------- Issue #125：模型运行错误双通道去重（弹出卡退役面） ----------
// 根因（Issue #125 正文）：piBridge.ts handleMessageEnd stopReason=error 双写——①ui.errorMessage
// 随 message_final 渲染为消息内 .message-error 行；②emit("error") 经 chatPanel 全量转发弹出
// .error-card，同一错误两份并存。FR-CHAT-07 基线「异常在聊天区展示可读信息与修复指引」聊天区
// 单通道即满足；#D-03 分层口径下模型运行错误（重试/换模型即可化解）不属需消除卡的用户行动面。
// 修向（webview 消费侧去重——桥接/协议/hostActions 零改动，桥接侧建议方案在研发写域外，
// 同效达成验收口径）：模型运行错误的弹出卡退役（上方 endNewSessionFeedback/compaction 复位/
// 设置镜像三面不受影响照常执行——无需移入 message_final）；其余错误源（压缩/设置写/新建会话
// RPC 失败、子进程崩溃等）无消息流内对应物 → 照常入卡。卡上修复指引 hint 不随卡退役丢失：
// 暂存后随相邻 message_final 并入消息内错误行 muted 次行（正文实施要点授权选项，经终稿后
// 处理实现——render/messages.ts 零触碰）。

/** 运行错误事件文本契约前缀（piBridge.ts handleMessageEnd `模型返回错误：${ui.errorMessage}`
 * 字面——case "toast" 压缩文案同源锚定口径，单测双面锚定防漂移）。 */
const RUN_ERROR_PREFIX = "模型返回错误：";

/** Issue #125：运行错误 hint 暂存（error 事件先行到达，相邻 message_final 消费并入）。 */
let pendingRunErrorHint: string | undefined;

/** Issue #125：hint 承接——暂存 hint 随错误终稿并入消息内错误行 muted 次行（FR-CHAT-07
 * 修复指引不随卡退役静默弱化）。暂存一次性消费：error → message_final 为桥接同函数相邻
 * 事件对；无 errorMessage 的终稿亦清场（陈旧防御——后续无关错误行不得误挂）。历史重放
 * （history_loaded）无 error 前驱 → 不挂 hint（消息流内错误行本体照常在位）。 */
function applyRunErrorHint(view: MessageView, message: UiMessage): void {
  if (pendingRunErrorHint === undefined) return;
  const hint = pendingRunErrorHint;
  pendingRunErrorHint = undefined;
  if (!message.errorMessage) return;
  const errorRow = view.root.querySelector<HTMLElement>(".message-error");
  if (!errorRow) return;
  const hintEl = document.createElement("div");
  hintEl.className = "message-error-hint";
  hintEl.textContent = hint;
  errorRow.after(hintEl);
}

// ---------- Issue #126：弹层背景 alpha 地板（boot 一次性行动面） ----------
// 成因 B（主题低 alpha 直通）：玻璃/透明类主题 editorWidget.background 自带低 alpha——token 链
// 只治「值缺席」（成因 A = styles.css :root --sd-bg 链尾 #1e1e1e 硬兜底）不治「值存在但透明」。
// boot 读 computed --sd-popover-bg，alpha < 0.9 时以「该色合成于 --sd-bg」的实色覆写该 var
// （inline :root 样式；弹层家族经 --sd-popover-bg 单一真源消费 → 一次覆写全族生效：model/cmd/
// file/send-mode/sessions 菜单 + usage 卡）。正常主题（alpha ≥ 0.9）与不可解析形态零覆写。

/** #126：RGBA 色四元组（0–255 通道 + 0–1 alpha）。 */
export interface CssColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

/** #126：alpha 地板阈值（Issue 正文建议值 0.9）。 */
const POPOVER_ALPHA_FLOOR = 0.9;

/** #126：链尾硬兜底色（styles.css :root --sd-bg 链尾 #1e1e1e 同值——单源注释互指；
 * computed --sd-bg 不可解析时承接合成底）。 */
const POPOVER_BG_HARD_FALLBACK: CssColor = { r: 30, g: 30, b: 30, a: 1 };

/** #126：CSS 色值解析（computed var 已解引用；hex #rgb/#rgba/#rrggbb/#rrggbbaa + rgb()/rgba()
 * 逗号或空格分隔（斜杠 alpha 现代式兼容）+ transparent）。空值/百分位通道/hsl()/color() 等
 * 罕见形态 → null：boot 兜底保守不覆写（VS Code 主题面 hex/rgb 两式实测口径）。 */
export function parseCssColor(value: string): CssColor | null {
  const v = value.trim().toLowerCase();
  if (v === "" || v === "none") return null;
  if (v === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
  const fn = v.match(/^(rgba?)\(([^)]*)\)$/);
  if (fn) {
    const parts = fn[2].split(/[\s,/]+/).filter((p) => p !== "");
    if (parts.length === 3 || parts.length === 4) {
      const ch = parts.slice(0, 3).map(Number);
      if (!ch.every((n) => Number.isFinite(n) && n >= 0 && n <= 255)) return null;
      let a = 1;
      if (parts.length === 4) {
        const raw = parts[3];
        a = raw.endsWith("%") ? Number(raw.slice(0, -1)) / 100 : Number(raw);
        if (!Number.isFinite(a) || a < 0 || a > 1) return null;
      }
      return { r: Math.round(ch[0]), g: Math.round(ch[1]), b: Math.round(ch[2]), a };
    }
    return null;
  }
  const hex = v.match(/^#([0-9a-f]+)$/);
  if (hex && [3, 4, 6, 8].includes(hex[1].length)) {
    const h = hex[1];
    if (h.length === 3 || h.length === 4) {
      const byte = (c: string): number => parseInt(c + c, 16);
      return {
        r: byte(h[0]),
        g: byte(h[1]),
        b: byte(h[2]),
        a: h.length === 4 ? parseInt(h[3] + h[3], 16) / 255 : 1,
      };
    }
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1,
    };
  }
  return null;
}

/** #126：source-over 合成（「该色合成于 --sd-bg」——标准 alpha 合成式）。 */
export function compositeColorOver(source: CssColor, base: CssColor): CssColor {
  const outA = source.a + base.a * (1 - source.a);
  if (outA <= 0) return { r: 0, g: 0, b: 0, a: 0 };
  const mix = (s: number, d: number): number => Math.round((s * source.a + d * base.a * (1 - source.a)) / outA);
  return { r: mix(source.r, base.r), g: mix(source.g, base.g), b: mix(source.b, base.b), a: outA };
}

/** #126：alpha 地板裁决——popover 值不可解析 → null 不覆写；alpha ≥ 阈值 → null（正常主题
 * 零影响）；低 alpha → 返回「合成于 bg 的实色」覆写值（bg 不可解析 → 链尾硬兜底色承接）。 */
export function popoverAlphaFloorValue(
  popoverValue: string,
  bgValue: string,
  threshold: number = POPOVER_ALPHA_FLOOR
): string | null {
  const source = parseCssColor(popoverValue);
  if (source === null || source.a >= threshold) return null;
  const base = parseCssColor(bgValue) ?? POPOVER_BG_HARD_FALLBACK;
  const out = compositeColorOver(source, base);
  const a = Math.round(out.a * 100) / 100;
  return a < 1 ? `rgba(${out.r}, ${out.g}, ${out.b}, ${a})` : `rgb(${out.r}, ${out.g}, ${out.b})`;
}

/** #126：boot 行动面——读 computed 双 token，按裁决覆写 --sd-popover-bg（inline :root 样式）。
 * jsdom 无样式表宿主 computed 空值 → 不可解析 → 零覆写（成因 A 由 CSS 链字面兜底担纲）。 */
function applyPopoverAlphaFloor(): void {
  const computed = getComputedStyle(document.documentElement);
  const override = popoverAlphaFloorValue(
    computed.getPropertyValue("--sd-popover-bg"),
    computed.getPropertyValue("--sd-bg")
  );
  if (override) document.documentElement.style.setProperty("--sd-popover-bg", override);
}

// ---------- 状态展示 ----------

// Issue #107：状态行整行退役——STATE_TEXT 拼段面与 refreshStatusLine() 随 #status-line DOM
// 全删（idle 态「空闲」占行噪音退役）；运行态由发送钮双态（#77）承载，实时 tok/s 并入
// 用量指示 hover title（usageTitleText 聚合段）。宿主侧 VS Code 状态栏（extension.ts
// refreshStatusBar）不在本退役面——webview 内头部状态行唯一载体退役。

function refreshHeader(model: string, thinkingLevel: string, sessionName: string): void {
  sessionNameEl.textContent = sessionName || "未命名会话";
  // FR-MOD-01③/FR-MOD-03：底部内联选择器常显当前模型（Issue #104 后模型展示唯一常驻位），与命令面板入口同步
  currentModel = model;
  currentThinkingLevel = thinkingLevel;
  modelInfoReceived = true; // 批 M5（#169）：未就绪占位证据面（model_info 已达——模型空即正向证据）
  updatePlaceholderOverlay();
  // Issue #135：权威 model_info 到达 → 在途乐观切换链清空（权威态覆盖本地态——正文保持面口径）
  optimisticModelSwitches.length = 0;
  renderModelDisplay(model, thinkingLevel);
}

/** Issue #179：底部钮显示 ref 的 id 段派生（/ 或 : 分隔位后段——providerFromModelRef
 *  反向语义，providerIconView.ts refSeparatorIndex 同一分隔口径；无分隔符自定义形态
 *  整串显示）。 */
function modelIdFromRef(ref: string): string {
  const slash = ref.indexOf("/");
  const colon = ref.indexOf(":");
  const sep = slash === -1 ? colon : colon === -1 ? slash : Math.min(slash, colon);
  return sep > 0 ? ref.slice(sep + 1) : ref;
}

/** FR-MOD-01③/Issue #135：底部模型钮模型段渲染单源（品牌图标 + 名称 + thinking 次文本 +
 *  aria-label + 用量 title 聚合段）——model_info 权威路径与 #135 乐观更新/回滚路径共源
 *  （会话名不属本段：乐观路径不动会话名）。Issue #140：图标消费 = ref 串双参面
 *  （providerIconNodeFromRef——聚合上游/模型名级解析链两数据面之一）。 */
function renderModelDisplay(model: string, thinkingLevel: string): void {
  // Issue #128/#140：provider 品牌图标随模型联动刷新（ref 串解析链派生——协议零改动；
  // 未命中 → #141 兑底三态：首字母 span / 纯符号中性芯片，槽位恒在零布局跳变）。
  modelIconEl.textContent = "";
  modelIconEl.appendChild(providerIconNodeFromRef(model));
  // Issue #179：钮名 = ref 的 id 段（与菜单行主名统一聚焦面）；title 挂完整 ref（窄面板
  // 截断悬停兜底 #95 口径同源；未设置态保持模板动作提示文案零新硬编码）。aria-label 既有
  // 全串不动（title/aria 保 ref 全串——issue 正文第 3 点）。
  modelNameEl.textContent = model ? modelIdFromRef(model) : "(未设置模型)";
  modelBtn.setAttribute("title", model || "切换模型（底部内联选择器）");
  // Issue #81：模型钮 thinking 次文本（model_info 既有数据零新增协议；空/off = 空次文本不占位）
  modelThinkingEl.textContent = thinkingLevel && thinkingLevel !== "off" ? `· ${thinkingLevel}` : "";
  // Issue #123（U-15）：模型钮 aria-label 双承载——次文本 span aria-hidden 为 chatPanel
  // 模板字面（写域不可及，本批修向 = aria-label 双承载非去 hidden），按钮 name 计算对
  // thinking 可达 1/2（澄清 #22「模型名+thinking 唯一常驻展示位」对 AT 缺半）；aria-label
  // 覆盖 name-from-content 后模型名+thinking 双字段入 name。文案词汇与 usageTitleText
  // 模型行同源（当前模型：… · thinking …）。
  modelBtn.setAttribute(
    "aria-label",
    thinkingLevel && thinkingLevel !== "off"
      ? `当前模型：${model || "(未设置模型)"} · thinking ${thinkingLevel}`
      : `当前模型：${model || "(未设置模型)"}`
  );
  // Issue #81：计量表 title 会话名行随 model_info 联动重聚（三行聚合单源）
  refreshUsageMeterTitle(); // 【批 N 域搬迁】usageTitleText 三行聚合单源归 ./main/usageMeter.ts
}

function setRunState(state: RunState): void {
  const wasRunning = isRunning();
  runState = state;
  const running = isRunning();
  // Issue #77 合并单钮双态（#74 勘误增量）：running=#btn-send 停止恒态，idle=发送——
  // 独立 #btn-stop（hidden 切换）/stop-active 壳类/data-stop-alignment 全套退役
  // （按钮出壳后壳内让位面不复存在）；停止在途标记随状态回置归零（失败恢复：
  // aborted/error/idle 均复位；新轮 starting 直启时旧在途标记亦归零，停止钮重新可用）。
  if ((!running || state === "starting") && stopAbortInFlight) {
    stopAbortInFlight = false;
  }
  if (state === "starting") { resetUsageSpeedBaseline(); runElapsedStart(); } // 【批 N 域搬迁】A-④ 速度基线重置归 usageMeter.ts；Issue #198（批 P6）起表（定格清零重启——域体驻 ./main/runElapsed.ts）
  if (wasRunning && !running) {
    runElapsedFreeze(); // Issue #198：终态定格「本轮 Ns」（aborted/error 同定格）
    // A-④ 完成定格「上轮 N tok/s」：定格 = 本轮最后实测（无测量轮 → null → 无段，不杜撰）
    freezeUsageSpeedOnRunEnd(); // 【批 N 域搬迁】A-④ 完成定格两行归 ./main/usageMeter.ts（值语义零变更）
    // 批 M5（#172）：回复结束后 N 秒去抖调度 ghost 建议（条件面在调度内重验：空输入 + 开关）
    ghostScheduler.schedule();
    // Issue #176（批 L）定格 snap：运行结束（idle/aborted/error 终态）usage 弧立即落权威终值
    // （零漂移——追赶中途值不滞留；经 refreshUsage 单源重渲染：非运行态分支即 snap 路径）。
    snapUsageMeterOnRunEnd(); // 【批 N 域搬迁】#176 定格 snap 调用归 ./main/usageMeter.ts
  }
  // A-②/B-⑨/#80：模型钮 wait 态 + 菜单 wait 态 + 在开菜单行锁定（含 #132 pin 钮）——【M1 拆分】
  // 模型菜单域面统一由 ./main/modelMenu.ts 承接（applyModelMenuRunState 单源）。
  applyModelMenuRunState(running);
  // Issue #79：卡在开时运行态翻转重聚（「上轮速度」定格行即时收敛——卡内容快照重建）
  rerenderUsageCardIfOpen(); // 【批 N 域搬迁】#79 卡运行态重聚归 ./main/usageMeter.ts
  // Issue #58 B-⑧：压缩钮随运行态联动（running 禁用；压缩在途优先）
  refreshCompactBtn();
  // Issue #48：插话模式降级为底部行右侧条件 chip（仅 running 显示，idle 零恒显行）；
  // Issue #85：载体改 combobox 触发钮（裸 select 退役）——显隐语义原样（hidden 属性），
  // 触发钮随运行态收隐时自绘弹层一并收起（防孤儿浮层：#82 守卫隐藏触发钮后弹层不可再
  // 关闭，故收隐即收起）。
  sendModeEl.hidden = !running;
  if (!running) closeSendModeMenu();
  // C-⑩：shell 变身在位时占位符保持 shell 语义（refreshShellMode 单源分派；运行态翻转不打断变身教学）
  refreshShellMode();
  // A-⑥ 队列状态机：正常收敛（running→idle）即时投递；新一轮 starting 时补投（停止后保留的条目随新轮投递）。
  // aborted/error 不入投递点：用户已表达中断，保留至下次运行（#46 语义对齐）。
  if ((wasRunning && state === "idle") || state === "starting") drainQueuedMessages();
  // Issue #107：状态行退役后运行态翻转的 tok/s 段可见性随用量 title 重聚（running 段附/离场段
  // 撤——usageTitleText 聚合段单源；idle 后不留段，定格值消费面 = #79 信息卡）。
  refreshUsageMeterTitle(); // 【批 N 域搬迁】usageTitleText 三行聚合单源归 ./main/usageMeter.ts
  refreshSendEnabled();
}

// ---------- 输入区 ----------

/** Issue #77 合并单钮双态（#74 勘误增量）：#btn-send 同槽双态——idle=发送（空输入禁用
 * +盘消隐，#74 反转盘交付面零回退）；running=停止恒态（盘色 --sd-error + 停止图标 +
 * 点击幂等 abort；空输入不隐藏不禁用——恒可停止，插话/排队由 Enter 承载，FR-CHAT-06
 * 零改动）。aria/title 随态切换；停止在途 disabled（「正在停止…」），run_state 回置/新轮
 * starting 归零（失败恢复，#58 A-⑤ 停止钮同口径迁移）。shell 变身在位时点击实发
 * run_shell 的分派保留于 idle 态（sendInput 单源）；#62/R-52 F-2 的 running 态 aria/动作
 * 背离面随合并消解（按钮在 running 态的动作即 aria 预告的 abort）。 */
function refreshSendEnabled(): void {
  const running = isRunning();
  const empty = inputEl.value.trim().length === 0;
  // Issue #92（U-01）：发送/搁置钮共源判据「无物可组帧」= 空正文且零 chip。此前双标：
  // sendBtn 仅看正文、一行之下 asideBtn 兼看 chip 面——「idle×空正文×chip>0」钮死而 Enter
  // 可发（sendInput chipPrefix 组帧照发）。提取共享判据单源同读（防再漂移）；钮亮后点击
  // 与 Enter 行为一致。#48 反向语义不回潮：空正文且零 chip 仍 disabled。
  const nothingToCompose = empty && attachChips.length === 0;
  // Issue #120（U-12）：shell 变身空命令态（! / !␣）发送判据收窄——sendShellCommand 对
  // 空命令体零派发（slice(1).trim() 空 return），钮恒亮 = 可点态 1 × 实际派发 0 的语义
  // 错位；此判据与派发判据同源单读（钮亮 ⇔ 点击/Enter 双路径均有实际派发）。chip 面
  // 不并入：shell 派发不消费 chip（撞置钮 A-⑦ 语义保持，! 草稿仍可撞置）。
  const shellCommandEmpty = shellModeActive() && inputEl.value.slice(1).trim().length === 0;
  sendBtn.classList.toggle("running", running); // 双态单源：盘色/图标/呼吸随类切换（CSS 域）
  if (running) {
    sendBtn.disabled = stopAbortInFlight; // 停止恒态：仅在途禁用（空输入不影响可停止性）
    const label = stopAbortInFlight ? "正在停止…" : "停止";
    sendBtn.setAttribute("aria-label", label);
    sendBtn.title = label;
  } else {
    sendBtn.disabled = nothingToCompose || shellCommandEmpty; // Issue #92/#120：chip 面 + shell 空命令态（判据与派发对齐）
    sendBtn.setAttribute("aria-label", "发送");
    sendBtn.title = "发送";
  }
  // A-⑦：搁置钮可用性 = 输入框或 chip 行有内容（空输入无物可搁；#92 共源判据同读）
  asideBtn.disabled = nothingToCompose;
}

// ---------- 批 M5：输入面控制器（#166 撤销 / #167 高度缓动 / #168 光标 / #172 ghost） ----------

/** 撤销/程序化编辑后派生刷新单源（输入事件监听体/undo 恢复/程序化插入三路共源；
 *  #124 覆盖层同步由 refreshShellMode 内联承担）。 */
export function refreshInputDerived(): void {
  autoGrowInput();
  refreshShellMode();
  refreshSendEnabled();
  updateCommandMenu(inputEl.value);
  updateFileMenu();
}

/** Issue #166：自定义撤销历史实例（键盘接管 + 草稿持久化 + 程序化记录；导出测试面）。 */
const inputUndo = createUndoHistory(inputEl, (value) => {
  void value;
  refreshInputDerived(); // 撤销应用后的派生刷新（变身态/高度/钮态/补全菜单）
});
export function inputUndoHistory(): UndoHistoryController {
  return inputUndo;
}

/** Issue #168：光标形态控制器（config 载荷驱动；原生优先零 JS 消费）。 */
const caretController = createCaretController(inputEl, inputShell);
caretController.applyConfig("line", "medium"); // 缺省档（boot 即落 data 属性——CSS 消费面在位）

/** Issue #172：ghost 建议控制器（状态机在下方 ghost 域；导出测试面）。 */
const ghostController = createGhostSuggestion(inputEl, inputShell);

/** Issue #167：增高缓动时长 token（--sd-motion-input-grow-duration；不可解析 → 180 兑底）。 */
const INPUT_GROW_DURATION_FALLBACK_MS = 180;
const INPUT_GROW_MIN_DELTA_PX = 2; // 位移 < 2px 跳过（正文口径）

function inputGrowDurationMs(): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--sd-motion-input-grow-duration");
  const parsed = parseFloat(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : INPUT_GROW_DURATION_FALLBACK_MS;
}

/** 缓动曲线 token 消费（--sd-ease-out；不可解析 → ease-out 兑底）。 */
function inputGrowEasing(): string {
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--sd-ease-out").trim();
  return raw.length > 0 ? raw : "ease-out";
}

/** Issue #167：WAAPI 高度缓动（增高/收起「长出来」；门控关/位移<2px/无 animate → 跳过；
 *  样式终态先行（布局即时正确——jsdom 断言面），动画为视觉层叠加）。 */
function maybeEaseInputHeight(fromPx: number, toPx: number): void {
  if (heightEaseSuppressed) {
    heightEaseSuppressed = false; // 一次性立即路径（粘贴/拖放）
    return;
  }
  if (Math.abs(toPx - fromPx) < INPUT_GROW_MIN_DELTA_PX) return;
  if (!motionEnabled()) return; // 动效关闭 → 直达终态
  if (typeof inputEl.animate !== "function") return; // 环境兑底（jsdom 无 WAAPI）
  inputEl.animate([{ height: `${fromPx}px` }, { height: `${toPx}px` }], {
    duration: inputGrowDurationMs(),
    easing: inputGrowEasing(),
  });
}

/** Issue #169：空态占位两行形态的高度地板（render/placeholder.ts 实测面）。 */
function placeholderFloorHeightPx(): number {
  return placeholderOverlay.floorHeightPx();
}

/** Issue #117：输入框高度模型——静止高度（resting height）地板 + 内容驱动增高：
 *  ①一行基线 oneLineHeightPx（computed 行高 + 垂直内距即时读——字号热更（#106）后自动重测）；
 *  ②静止高度 = 用户拖拽偏好（inputRestHeight，getState 持久化；null = 一行基线默认）；
 *  ③上限 inputMaxHeightPx（#48 的 176px 语义保留为下限档 + 视口 60% 动态档——CSS max-height
 *    随迁卡退役，上限单源在 JS）；
 *  ④目标高 = clamp(max(内容高, 静止高), 一行基线, 上限)——内容超静止高随内容增高（#48 自动
 *    增高语义保持），内容回落后回落静止高（默认一行——人类裁决「默认只有一行」），超上限
 *    由 #input overflow-y:auto 内滚（#48 内滚语义保持）。
 *  Issue #48 的「行数收口由 CSS min/max-height 承担」分工随 #117 上限单源迁 JS 而收编
 *  （CSS min-height 保留为脚本未跑前的一行基线兕底）。 */
function autoGrowInput(): void {
  const fromPx = currentInputHeightPx(); // Issue #167：缓动起点（改版前高）
  inputEl.style.height = "auto";
  const contentHeight = inputEl.scrollHeight;
  // Issue #169：空态最小高度联动（占位 overlay 两行形态 → 地板；jsdom 零布局 → 0 兑底）
  const target = clampInputHeight(Math.max(contentHeight, inputRestHeightPx(), placeholderFloorHeightPx()));
  inputEl.style.height = `${target}px`;
  maybeEaseInputHeight(fromPx, target); // Issue #167：增高/收起 WAAPI 缓动（门控/周立即路径分派）
}

/** Issue #117：一行基线像素（行高 + 垂直内距；jsdom 无布局口径下的兕底档 20px——
 *  真浏览器 computed 恒有限值，兕底仅为测试环境确定性面）。 */
function oneLineHeightPx(): number {
  const cs = getComputedStyle(inputEl);
  const fontSize = parseFloat(cs.fontSize);
  const lineHeightRaw = parseFloat(cs.lineHeight);
  const lineHeight =
    Number.isFinite(lineHeightRaw) && lineHeightRaw > 0
      ? lineHeightRaw
      : Number.isFinite(fontSize) && fontSize > 0
        ? fontSize * 1.4
        : 20;
  const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
  return Math.ceil(lineHeight + padY);
}

/** Issue #117：高度上限（#48 176px 语义保留为下限档 + 视口 60% 动态档——窄面板不越界）。 */
function inputMaxHeightPx(): number {
  return Math.max(176, Math.round(shellScrollEl.clientHeight * 0.6));
}

/** Issue #117：高度收口（一行基线 ≤ 目标 ≤ 上限；取整防拖拽亚像素抖动）。 */
function clampInputHeight(px: number): number {
  return Math.min(Math.max(Math.round(px), oneLineHeightPx()), inputMaxHeightPx());
}

/** Issue #117：静止高度消费面（拖拽偏好为原值收存，clamp 在此统一执行——字号热更后自动重校）。 */
function inputRestHeightPx(): number {
  return clampInputHeight(inputRestHeight ?? oneLineHeightPx());
}

/** Issue #117：当前渲染高（computed 优先——style 未设/热更后面兕底一行基线）。 */
function currentInputHeightPx(): number {
  const raw = parseFloat(getComputedStyle(inputEl).height);
  if (Number.isFinite(raw) && raw > 0) return raw;
  const inline = parseFloat(inputEl.style.height);
  return Number.isFinite(inline) && inline > 0 ? inline : oneLineHeightPx();
}

// ---------- Issue #117：输入框拖拽调高（壳顶命中条 + window 级 move/up 接线） ----------

/** 拖拽命中条（.input-resizer 壳顶 8px 全宽；webview 层手术创建——chatPanel 模板零改动，
 *  #58 批次 A 同口径）。window 级 pointermove/pointerup 接线（不依赖 setPointerCapture——
 *  jsdom 无 PointerEvent 构造器，测试以 MouseEvent 载体同型触发；生产 Chromium 原生指针事件）。
 *  上拽增高 / 下拽收低；双击复位一行基线；拖拽期 body.input-resizing 全局禁选区。
 *  Issue #118：三横条把手 DOM 退役（纯装饰面 pointer-events:none 零功能）——可发现性
 *  转边界 hover cursor:ns-resize 通道（styles.css .input-resizer）+ title 教学承载；
 *  拖拽逻辑/监听零改动（观感修订，非行为修订）。 */
const inputResizerEl = document.createElement("div");
inputResizerEl.id = "input-resizer";
inputResizerEl.className = "input-resizer";
inputResizerEl.title = "拖拽调整输入框高度 · 双击复位";
inputShell.prepend(inputResizerEl); // 绝对定位命中条不参与行内序（cmd/file 弹层同壳共存）

/** 拖拽起点（pointerdown 快照；move 期目标高 = 起点 + 位移，实时应答直接操纵感）。 */
let inputDragStartY = 0;
let inputDragStartHeight = 0;

function onInputResizeMove(event: PointerEvent): void {
  const target = clampInputHeight(inputDragStartHeight + (inputDragStartY - event.clientY));
  inputEl.style.height = `${target}px`;
  // Issue #124（U-18）：拖拽调高路径的覆盖层几何同步（此前缺口：收缩拖拽时覆盖层按旧高
  // 超界渲染——textarea 透明文字 + 覆盖层溢出壳底，至下次键入自愈；变身在位×改高×零键入
  // 的同步面与键入路径同源 syncShellOverlay 单读）。
  if (shellModeActive()) syncShellOverlay();
}

function onInputResizeEnd(): void {
  window.removeEventListener("pointermove", onInputResizeMove);
  document.body.classList.remove("input-resizing");
  // 松手落定：静止高 = 终值（低于一行基线/超上限已在 move 期 clamp——此处幂等收口），
  // 持久化随队列/草稿同器（getState/setState）——面板重载后偏好保持。
  inputRestHeight = clampInputHeight(currentInputHeightPx());
  persistComposerState();
}

inputResizerEl.addEventListener("pointerdown", (event) => {
  event.preventDefault(); // 拖拽起点不聚焦 textarea / 不启动文本选择（命中条非文本面）
  // 命令/文件弹层随壳顶锚浮动，拖高期间锚随壳动观感漂浮——拖拽前收起（零漂移面）
  if (cmdMenu.isOpen) {
    cmdMenu.close();
    renderCommandMenu();
  }
  if (fileMenu.isOpen) {
    fileMenu.close();
    renderFileMenu();
  }
  inputDragStartY = event.clientY;
  inputDragStartHeight = currentInputHeightPx();
  document.body.classList.add("input-resizing");
  window.addEventListener("pointermove", onInputResizeMove);
  window.addEventListener("pointerup", onInputResizeEnd, { once: true });
});

inputResizerEl.addEventListener("dblclick", () => {
  // 双击复位一行基线（title 教学承载；静止高回默认并即时重排 + 持久化）
  inputRestHeight = null;
  autoGrowInput();
  // Issue #124（U-18）：复位重排同族路径同步（高度变更×零键入——拖拽调高同缺口补齐）。
  if (shellModeActive()) syncShellOverlay();
  persistComposerState();
});

function sendInput(): void {
  // Issue #58 C-⑩：shell 模式 Enter = 宿主执行（不走 pi prompt 通道；发消息需退出变身）
  if (shellModeActive()) {
    sendShellCommand();
    return;
  }
  const text = inputEl.value.trim();
  // Issue #62/R-52 F-1（#58 核验报告非阻塞项承接）：空正文 × 待发送 shell 输出在场 = 拦发。
  // 此前误触 Enter 会把仅标记块（零正文）prompt 单独发给模型——shell 输出为执行后自动入
  // 待发面（无显式附加动作），与发送钮同态 disabled 不对称；拦发后输出保持待发送态，随
  // 下一条带正文消息附加（清除钮/「不发送」开关缓解面不变）。判定须在 composeShellMarkerBlocks
  // 之前——其发送即清除，拦发路径不可吞条目。附件 chip 面豁留（阶段三语义）：chip 为用户
  // 显式附加动作，非自动入待发面（核验报告「非 C 新引入回归」判读维持）。
  if (text.length === 0 && attachChips.length === 0 && shellOutputs.length > 0 && shellIncludeInContext) {
    return;
  }
  // Issue #53 阶段三:附件 chip 展开为正文前缀(协议零改动:chip 文本 = @文件名,内联展开)
  // 批 M5（#171）：图片 chip 不入文本前缀（path 对模型无文本语义；imagePaths 成员单载体）
  const textChips = attachChips.filter((c) => !c.image);
  const chipPrefix = textChips.length > 0 ? textChips.map((c) => c.text).join(" ") + "\n" : "";
  // Issue #58 C-⑩：待发送 shell 输出以标记块前缀附加（@文件引用同机制——正文文本组帧，发送后清除）
  const shellPayload = composeShellMarkerBlocks();
  const fullText = chipPrefix + (shellPayload ? shellPayload + "\n\n" : "") + text;
  if (fullText.trim().length === 0) return;
  // 批 M5（#171）：已暂存图片集合（attach_image→image_ref 往返所得）随发；vision 判定
  // 降级提示——非 vision 模型 toast 引导（消息照发：消费裁决留宿主侧，§0 移交留痕）
  const imagePaths = attachChips.filter((c) => c.image).map((c) => c.image!.path);
  if (imagePaths.length > 0 && !currentModelAcceptsImage()) showToast(d("input.imageNotSupported"));
  // A-⑥：running 态 follow-up 插话即时入列本地状态（本轮结束后投递；steer 即发不占列）
  if (isRunning() && sendModeEl.value === "followUp") {
    enqueueQueued(fullText);
    clearComposerAfterSend();
    return;
  }
  const promptMsg: WebviewToHost = { kind: "prompt", text: fullText, mode: isRunning() ? (sendModeEl.value as "steer" | "followUp") : "auto" };
  if (imagePaths.length > 0) promptMsg.imagePaths = imagePaths; // 成员扩字段（§0 声明面）
  // Issue #180（批 O1）：直发锚底判定先于 post（isRunning 判定与发送动作同拍——回声先到的
  // 竞态窗由一次性回声滚动标记兑底）。idle 态直发 = ④ 例外条款路径（发送瞬间滚底 + 跟随态
  // 置位 + 回声标记）；running 态插话（steer）/排队（followUp）零打扰不进入。
  const idleDirectSend = !isRunning();
  post(promptMsg);
  clearComposerAfterSend();
  if (idleDirectSend) anchorBottomForDirectSend();
}

/** Issue #171：当前模型 vision 判定（models_list.inputs 含 image；未知模型/未拉取 → true
 *  宽容档——仅在有明确非 vision 证据时引导）。 */
function currentModelAcceptsImage(): boolean {
  const model = knownModels.find((m) => `${m.provider}/${m.id}` === currentModel);
  if (!model || !Array.isArray(model.inputs)) return true; // 无证据不误报（宽容档）
  return model.inputs.includes("image");
}

/** 发送/入列后统一清空输入面（正文 + 附件 chip + 高度复位 + 钮态刷新；导出面 = 队列/草稿域搁置路径）。 */
export function clearComposerAfterSend(): void {
  attachChips.length = 0;
  renderAttChips();
  inputEl.value = "";
  inputUndo.reset(); // Issue #166：发送语义断点——撤销/重做栈清空（搁置草稿已在 setAsideDraft 先行快照）
  autoGrowInput();
  refreshShellMode();
  refreshSendEnabled();
  updatePlaceholderOverlay(); // 批 M5（#169）：清空后 overlay 复显
}

/**
 * C-⑩ shell 命令执行：去 ! 前缀 → post run_shell（宿主 child_process 工作区直跑）。
 * 空命令零派发；执行不消耗待发送输出条目（标记块随下一条普通消息附加，与执行独立）。
 * Issue #120（U-12）：空命令零派发判据与 refreshSendEnabled 钮禁用同源单读（可点态 ⇔ 实际派发）。
 */
function sendShellCommand(): void {
  const command = inputEl.value.slice(1).trim();
  if (command.length === 0) return; // 仅 ! 无命令：零派发（placeholder 保持教学）
  post({ kind: "run_shell", command, includeInContext: shellIncludeInContext });
  shellFeatureUsed = true;
  inputEl.value = "";
  inputUndo.reset(); // Issue #166：shell 命令执行同为发送语义断点（变身进出保栈不受影响——
  // 栈随命令提交清空，零残留跨轮撤销）
  refreshShellMode();
  autoGrowInput();
  refreshSendEnabled();
  updatePlaceholderOverlay();
}

// ---------- Issue #58 批次 A：队列状态机（A-⑥） + 草稿搁置（A-⑦） + 计量表（A-③） + 生成速度（A-④） ----------

// ---------- A-⑥ 队列状态机 + A-⑦ 草稿搁置（【批 M5 域搬迁】纯搬运归 ./main/composerQueueDraft.ts
// ——域函数/状态/DOM 全套随迁；接线面 = import 导出消费；行数守恒重锚见任务单 §0） ----------


// ---------- A-③ 计量表 + A-④ 生成速度 + #79 信息卡 + #116 压缩钮 + #176 弧（【批 N 域搬迁】纯搬运归 ./main/usageMeter.ts
// ——域函数/状态/DOM 全套随迁；接线面 = import 导出消费；行数守恒重锚见任务单 §0） ----------

// Issue #53 阶段三 + 批 M5 #171：粘贴四路路由接线（域体 = render/composerPaste.ts；
// 焦点面判定 = 输入框监听面；chip 列表/光标插入/立即路径标记经注入通道）。
/** Issue #171：图片附件 chip 追加（缩略图 + 暂存 path；chip 文本不入组帧前缀——
 *  imagePaths 成员单载体，零文本双载）。 */
function addImageChip(data: ImageChipData): void {
  if (attachChips.some((c) => c.image?.path === data.path)) return; // 去重（path 唯一锄点）
  attachChips.push({ text: `@${data.name}`, image: data });
  renderAttChips();
  refreshSendEnabled(); // A-⑦：图片 chip 入行后搁置/发送钮可用性
}

const composerPasteRouter = createComposerPasteRouter({
  inputEl,
  attChipRow,
  post,
  threshold: (): number => pasteBadgeThreshold,
  pushTextChip: (text: string): void => {
    attachChips.push({ text });
  },
  removeTextChip: (text: string): void => {
    const idx = attachChips.findIndex((c) => c.text === text);
    if (idx >= 0) attachChips.splice(idx, 1);
  },
  renderAttChips,
  refreshSendEnabled,
  insertAtCursor,
  addImageChip,
  showToast,
  imageReadFailedLabel: (): string => d("input.imageReadFailed"),
  suppressNextHeightEase: (): void => {
    heightEaseSuppressed = true; // #167：粘贴即时路径（一次性——autoGrowInput 消费复位）
  },
});

sendBtn.addEventListener("click", () => {
  // Issue #77 合并单钮双态：running=停止恒态——点击幂等 abort（立即在途 disabled +
  // 「正在停止…」，run_state 回置复位；jsdom .click() 可穿透 disabled，guard 兑底同
  // newBtn 口径）；idle=发送（sendInput 单源分派：shell 变身 run_shell / 附件组帧 / prompt）。
  // 插话/排队走 Enter（FR-CHAT-06 零改动）。
  if (isRunning()) {
    if (stopAbortInFlight) return;
    post({ kind: "abort" });
    stopAbortInFlight = true;
    sendBtn.disabled = true;
    sendBtn.title = "正在停止…";
    sendBtn.setAttribute("aria-label", "正在停止…");
    return;
  }
  sendInput();
});
// A-⑦：搁置草稿（清空输入框 + 草稿行展开）
asideBtn.addEventListener("click", () => {
  if (asideBtn.disabled) return;
  setAsideDraft();
});
newBtn.addEventListener("click", () => {
  if (newBtn.disabled) return; // 在途重复点击不发送（jsdom .click() 可穿透 disabled；生产浏览器 disabled 本身不激活，此处兼容兑底）
  beginNewSessionFeedback(); // Issue #46：点击即时反馈（<100ms 同步可见）
  post({ kind: "new_session" });
});
settingsBtn.addEventListener("click", () => {
  // Issue #59：⚙ 语义升级——本地路由设置屏（再点返回聊天）；open_settings 仅在进入时
  // 请求权威快照（不再跳转 VS Code 系统设置；原生 UI 保留为存储层双轨）
  if (settingsRouteActive) exitSettingsRoute();
  else enterSettingsRoute();
});
sessionNameEl.addEventListener("click", () => post({ kind: "rename_session" }));
// Issue #83：状态行转纯展示——click→switch_model / dblclick→switch_thinking 双监听退役
// （宿主 QuickPick 路由同步删除，chatPanel case 分支见彼处注记；模型切换行内唯一入口 =
// 底部模型菜单，命令面板 sdysyhj.switchModel/switchThinking 通道保留——#73 历史钮退役口径同族）。
sendModeEl.addEventListener("change", () => {
  // Issue #85：UI 载体文案同步（select 载体的 option 文字原生同步面随载体替换显式化——
  // value → 按钮标签/菜单当前项）；FR-CHAT-06 语义零改动：setRunState 回调体原样保留
  // （占位符/发送模式读值面均经 sendModeEl.value，与 select 时代同源）。行选中同源派发
  // 见 selectSendMode（change 事件同链，非旁路）。
  refreshSendModeLabel();
  setRunState(runState);
});

// ---------- Issue #85：插话模式自绘下拉（#send-mode combobox → #send-mode-menu 弹层族） ----------
// 裸 <select> 退役（原生下拉面板/系统箭头与自绘弹层族观感割裂的根因）；触发钮
// （role=combobox + aria-haspopup/aria-expanded）+ 自绘两行面板（steer/follow-up 各配语义
// 说明小字）。弹层家族规格全量复用（#84 归位后单一真源）：--sd-popover-bg 实色背景 +
// --sd-shadow 投影 + bottom calc(100%+4px) 锚 + #82 [hidden] 守卫；键盘协议 =
// CommandMenuState 复用（#97 先例第四实例：pinned-query 契约恒 "/" 空过滤 + 两行前置全集，
// model-menu 键盘处理器同构——↑/↓ 环绕高亮 / Enter 选中 / Esc 收起，焦点保持触发钮）。
// FR-CHAT-06 change 路径零改动：行选中 → value 赋值 + change 事件同源派发（上邻监听体
// 原样承接，非旁路直调）；插话语义（steer/followUp 协议）零触碰。

/** 两 option 行全集（顺序 = 菜单行序；值域与协议成员一致）。 */
const SEND_MODES: ReadonlyArray<"steer" | "followUp"> = ["steer", "followUp"];

/** 模式展示文案（触发钮标签与菜单行共用单源；followUp 展示为 follow-up——#48 chip 文案口径）。 */
function sendModeLabelText(mode: string): string {
  return `插话 · ${mode === "followUp" ? "follow-up" : "steer"}`;
}

/** Issue #85：触发钮标签同步（config 载荷与行选中两挂点同源调用的兑底面）。 */
function refreshSendModeLabel(): void {
  sendModeLabelEl.textContent = sendModeLabelText(sendModeEl.value);
}

/** #97 键盘状态机第四实例（cmd/file/model 同源复用；开菜单即估，高亮默认首项）。 */
const sendModeMenu = new CommandMenuState();

function syncSendModeMenuEntries(): void {
  sendModeMenu.onInput("/");
  // 高亮归零（重开/数据刷新后重置首项——cmd-menu ③ / file-menu syncFileMenuEntries 同构口径）：
  // 状态机 reevaluate 空面必归 0（highlighted >= 0 恒真），先空集复位再实集重估——防重开菜单
  // 后旧高亮位（仍在界内）残留误选。
  sendModeMenu.setCommands([]);
  sendModeMenu.setCommands(SEND_MODES.map((mode) => ({ name: mode })));
}

/** 选中单源（click 与键盘 Enter 同路径）：value 赋值 + change 同源派发 + 收起 + 还焦触发钮。 */
function selectSendMode(mode: "steer" | "followUp"): void {
  closeSendModeMenu();
  sendModeEl.value = mode;
  sendModeEl.dispatchEvent(new Event("change", { bubbles: true })); // 同源派发：上邻 change 监听体（FR-CHAT-06 语义零改动）
  sendModeEl.focus(); // 焦点归位 chip（#97 Esc 还焦同构）
}

/** 收起（幂等——setRunState 收隐路径高频调用）；键盘态随关复位（高亮清零）。 */
function closeSendModeMenu(): void {
  if (sendModeMenuEl.hidden) return;
  if (sendModeMenuEl.classList.contains("sd-motion-out")) return; // 出场在途幂等（#158 编排类守卫）
  sendModeEl.setAttribute("aria-expanded", "false"); // 语义先行收口（出场过渡仅视觉层）
  sendModeMenu.close();
  // Issue #158（批 M4）：出场编排——DOM 保留至过渡完成或超时兜底，回调内才置 hidden/清场。
  motionExit(sendModeMenuEl, () => {
    sendModeMenuEl.hidden = true;
    sendModeMenuEl.innerHTML = "";
  });
}

/** 行渲染（开菜单/高亮移动全量重建——两行零性能面；model-menu renderModelMenu 同构）。 */
function renderSendModeMenu(): void {
  sendModeMenuEl.innerHTML = "";
  // Issue #183（U-12-4）：容器降 presentation → 渲染期重建内层 listbox（语义真体承
  // role=listbox + label；模板原 aria-label 随迁——插话域文案未收编 i18n，#162 分期
  // 清单 docs/tasks/TASK-078 留痕面保持硬编码 zh）。
  const list = document.createElement("div");
  list.className = "send-mode-menu-list";
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", "插话模式");
  sendModeMenuEl.appendChild(list);
  for (const mode of SEND_MODES) {
    const option = document.createElement("button");
    option.type = "button";
    const isCurrent = sendModeEl.value === mode;
    const isHighlighted = sendModeMenu.highlightedItem?.name === mode;
    option.className = `send-mode-item${isHighlighted ? " send-mode-item-active" : ""}`;
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", isCurrent ? "true" : "false");
    const descText = mode === "followUp" ? "本轮结束后作为下一条消息处理" : "运行中插话，本轮立即送达";
    // Issue #183（U-12-4）：desc 语义并入 option aria-label（AT 单读全义）+ desc 转装饰面
    // aria-hidden——option 名不再混入说明文本（研发定夺留痕 TASK-086）。
    option.setAttribute("aria-label", `${sendModeLabelText(mode)} · ${descText}`);
    const label = document.createElement("span");
    label.className = "send-mode-item-label";
    label.textContent = sendModeLabelText(mode);
    if (isCurrent) {
      const check = document.createElement("span");
      check.className = "model-item-check"; // model-menu 家族当前项标记规格复用
      check.setAttribute("aria-hidden", "true");
      check.textContent = "✓";
      label.appendChild(check);
    }
    option.appendChild(label);
    const desc = document.createElement("span");
    desc.className = "send-mode-item-desc";
    desc.textContent = descText;
    desc.setAttribute("aria-hidden", "true");
    option.appendChild(desc);
    option.addEventListener("click", () => selectSendMode(mode));
    list.appendChild(option);
  }
}

function openSendModeMenu(): void {
  sendModeMenuEl.hidden = false;
  motionEnter(sendModeMenuEl); // Issue #156/#158（批 M4）：弹层家族入场编排
  sendModeEl.setAttribute("aria-expanded", "true");
  syncSendModeMenuEntries(); // 开菜单即估键盘导航面（默认高亮首项——model-menu 同口径）
  renderSendModeMenu();
}

// 触发钮开合（点击切换；焦点本在钮上——键盘链起点）
sendModeEl.addEventListener("click", () => {
  if (sendModeMenuEl.hidden) openSendModeMenu();
  else closeSendModeMenu();
});

// 键盘协议（model-menu 键盘处理器同构，焦点保持在触发钮）：↑/↓ 环绕高亮 / Enter 选中
// （止默认防钮原生 click 再开合）/ Esc 就地收起；收态零拦截（Enter/Space 走原生 click 开菜单）。
sendModeEl.addEventListener("keydown", (event) => {
  if (sendModeMenuEl.hidden) return;
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    if (event.key === "ArrowDown") sendModeMenu.moveDown();
    else sendModeMenu.moveUp();
    renderSendModeMenu();
    return;
  }
  if (event.key === "Escape") {
    event.preventDefault();
    closeSendModeMenu(); // 焦点原在触发钮——收起零迁移（还焦面天然在位）
    return;
  }
  if (event.key === "Enter" && !event.isComposing) {
    event.preventDefault();
    const picked = sendModeMenu.highlightedItem;
    if (picked !== null) selectSendMode(picked.name as "steer" | "followUp");
  }
});

// 外点收起（model-menu dismiss 同构：菜单与触发钮外任一点收起）
function handleSendModeMenuDismiss(target: EventTarget | null): void {
  if (sendModeMenuEl.hidden) return;
  if (target instanceof Node && !sendModeMenuEl.contains(target) && !sendModeEl.contains(target)) {
    closeSendModeMenu();
  }
}

document.addEventListener("click", (event) => handleSendModeMenuDismiss(event.target));

inputEl.addEventListener("keydown", (event) => {
  // 批 M5（#172）：ghost 建议双键——Tab 接受（建议在位时优先于补全导航/制表符）；
  // Esc 取消（空态建议在位 → 无菜单冲突）。开始输入即取消由 input 监听承担。
  if (event.key === "Tab" && !event.isComposing) {
    if (ghostController.visible) {
      event.preventDefault();
      ghostScheduler.accept();
      return;
    }
    if (fileMenu.isOpen || cmdMenu.isOpen) return; // 补全弹层在位：Tab 归弹层导航域（既有）
    // Issue #170：无补全弹层时 Tab 插入制表符（编辑语义；默认焦点迁移让位）
    event.preventDefault();
    insertAtCursor("\t");
    return;
  }
  if (event.key === "Escape" && ghostController.visible) {
    event.preventDefault();
    cancelGhostSuggestion("esc");
    return;
  }
  // Issue #76：#file-menu 键盘导航（cmd-menu 同构：↑/↓ 环绕、Enter 选中、Esc 关闭；
  // 均不触发发送。菜单互斥面：/ 与 @ 前缀不可能同时在位，两块先后判定零冲突）。
  if (fileMenu.isOpen) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      fileMenu.moveDown();
      renderFileMenu();
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      fileMenu.moveUp();
      renderFileMenu();
      return;
    }
    // Issue #189（批 P2）：树行键盘协议 →/←（与 #97/#134 同源状态机消费——↑/↓ 可见行序
    // 由 fileMenuNodes 序列承担（树展开/折叠即行序重算，状态机零感知）；→ = 展开高亮
    // 目录行 / ← = 折叠高亮目录行；非目录行零动作（浏览语义同 mousedown 展开/折叠）。
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      const picked = fileMenu.highlightedItem;
      const node = picked ? fileMenuNodes.find((n) => fileMenuEntryName(n) === picked.name) : undefined;
      if (node?.type === "tree-dir") {
        event.preventDefault();
        toggleTreeDir(node.path, event.key === "ArrowRight");
      }
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      expandedDirs = new Set<string>(); // Issue #189：关闭即回归默认全折叠（重开根层态）
      fileMenu.close();
      renderFileMenu();
      return;
    }
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      const picked = fileMenu.highlightedItem;
      const node = picked ? fileMenuNodes.find((n) => fileMenuEntryName(n) === picked.name) : undefined;
      if (node) {
        event.preventDefault();
        // Issue #196（批 P5）：目录行 Enter = 选中为引用（@dir/ 闭合 + 菜单关；总调度代答
        // 裁决 2026-12-30 人类确认待补）。续浏览由单击承担——browsing/selecting 双通道。
        selectFileMenuItem(node, true);
      }
      return; // 菜单在开：Enter 恒不发送（高亮空面不可达——状态机 open ⇔ 条目非空）
    }
  }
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
  // 批 M5（#170）：发送/插话键位可配——发送组合（idle）或插话组合（running；auto =
  // 跟随发送键位）命中即发送，其余 Enter 形态走默认换行；IME isComposing 守卫全路径
  // 保持（既有口径零触碰）。
  if (event.key === "Enter" && !event.isComposing) {
    const steerKb = steerKeybinding === "auto" ? sendKeybinding : steerKeybinding;
    if (comboMatchesEnter(event, sendKeybinding) || (isRunning() && comboMatchesEnter(event, steerKb))) {
      event.preventDefault();
      sendInput();
    }
  }
});

/** Issue #170：Enter 组合判定（键位三选；修饰键全量精确匹配——缺省 enter = 既有
 *  「无修饰 Enter 发送 / Shift+Enter 换行」语义）。 */
function comboMatchesEnter(
  event: KeyboardEvent,
  keybinding: "enter" | "shiftEnter" | "ctrlEnter"
): boolean {
  if (event.key !== "Enter") return false;
  const ctrlLike = event.ctrlKey || event.metaKey;
  switch (keybinding) {
    case "enter":
      return !event.shiftKey && !ctrlLike;
    case "shiftEnter":
      return event.shiftKey && !ctrlLike;
    case "ctrlEnter":
      return ctrlLike && !event.shiftKey;
  }
}

/** Issue #170：键位本地态 setter（就地生效；持久化/占位符收敛经菜单域模块——单一改键入口）。 */
function setSendKeybinding(value: SendKeybinding): void {
  sendKeybinding = value;
}

function setSteerKeybinding(value: SteerKeybinding): void {
  steerKeybinding = value;
}

inputEl.addEventListener("input", () => {
  // 批 M5（#172）：开始输入即取消 ghost（生成中/已就绪两态；竞态丢弃面之一）
  if (ghostController.visible || ghostController.generating) cancelGhostSuggestion("input");
  // Issue #48：自动增高（内容高驱动）+ 空输入禁用态刷新（对齐 Enter 语义）+ #58 C-⑩
  // 变身态 + 补全菜单两过滤重算——批 M5 提取 refreshInputDerived 单源（undo/程序化同路）
  refreshInputDerived();
  updatePlaceholderOverlay(); // 批 M5（#169）：空⇄非空 overlay 显隐
});

// ---------- 批 M5（#172/#170）：ghost 调度器 + 输入框右键菜单注入（域体在 render/ 模块） ----------
const ghostScheduler = createGhostScheduler(ghostController, {
  inputEl,
  post,
  isRunning,
  generatingLabel: (): string => d("input.ghostGenerating"),
  onAccepted: (text: string): void => {
    inputEl.value = text;
    inputUndo.recordProgrammatic(); // Issue #166：接受建议为显式程序化编辑
    refreshInputDerived();
    updatePlaceholderOverlay();
    inputEl.focus();
  },
  onVisibilityChanged: (): void => {
    updatePlaceholderOverlay(); // overlay 让位/复显反转单源
  },
});

/** ghost 取消单源（Esc/开始输入/会话切换/新轮共用；状态机在 render/ghostSuggestion.ts）。 */
function cancelGhostSuggestion(reason: "esc" | "input" | "session" | "run"): void {
  ghostScheduler.cancel(reason);
}

createComposerContextMenu({
  inputEl,
  post,
  sendModeEl,
  sendKeybinding: (): SendKeybinding => sendKeybinding,
  steerKeybinding: (): SteerKeybinding => steerKeybinding,
  setSendKeybinding,
  setSteerKeybinding,
  onKeybindingChanged: (): void => {
    updatePlaceholderOverlay(); // 占位符 {send} 插值即时收敛
  },
  afterProgrammaticEdit: (): void => {
    inputUndo.recordProgrammatic();
    refreshInputDerived();
    updatePlaceholderOverlay();
  },
  insertAtCursor: (text: string): void => {
    insertAtCursor(text);
  },
  showToast,
});

// ---------- Issue #76：`@` 文件补全菜单（#file-menu；FR-FILE-02 载体升级） ----------
// cmd-menu 载体模式照搬（FR-CMD-03 基建复用：.cmd-menu 弹层壳/条目/高亮渲染链 +
// CommandMenuState 键盘状态机复用——pinned-query 契约见 syncFileMenuEntries）。差异面：
// 数据源 = file_list 双组（打开 = visibleTextEditors，工作区 = findFiles 既有口径）、
// 渐进过滤（mentionWord 实时本地）、首帧分组（打开/工作区）、目录语义（尾 / 列子项 +
// ./ 根语义）。光标锚定降级壳锚（弹层贴壳顶部整行宽，同 cmd-menu；真机光标锚定留
// 总调度真机走查批）。行号提及 / MRU / wasm fuzzy 边界不做（任务单 §4 注记）。

/** 文件菜单条目（file_list 消息成员；path = 工作区内相对路径，"/" 分隔）。 */
interface FileEntry {
  path: string;
}

/** 菜单渲染节点：分组文件项（label = 打开/工作区）或目录子项（尾 / 浏览态）。
 *  【Issue #189（批 P2）】新增树行两形态（工作区组建树——B 口径）：tree-dir = 树内目录行
 *  （可展开/折叠，展开态由 expandedDirs 集合驱动）；tree-file = 树内文件行（与 group 文件
 *  项同为选中即插入 @相对路径——选中语义既有 @file chip 通道零改动）。 */
type FileMenuNode =
  | { type: "group"; label: string; entry: FileEntry }
  | { type: "dir"; path: string }
  | { type: "tree-dir"; path: string }
  | { type: "tree-file"; path: string };

/** file_list 双组快照（宿主首帧一次拉取 + visibleTextEditors 变更增量重推共源缓存）。 */
let fileOpenList: FileEntry[] = [];
let fileWorkspaceList: FileEntry[] = [];
/** 文件列表是否已请求（首帧全量一次拉取——file_list_request 恰发一次，渐进过滤本地承担）。 */
let fileListRequested = false;
/** 当前 mentionWord（光标前最近有效 @ token；null = 无 token，菜单隐藏）。 */
let mentionWord: string | null = null;
/** 当前菜单节点序列（与 CommandMenuState 条目同序对齐；高亮回查键 = 条目 name）。 */
let fileMenuNodes: FileMenuNode[] = [];

// ---------- Issue #189（批 P2）：工作区组建树（B 口径）状态面 ----------

/** 树展开目录集（相对路径尾 / 归一键；默认空 = 全折叠仅根层可见——正文「默认全折叠
 *  仅根层」）。菜单关闭即清（重开回归默认折叠态；树过滤态清空回树见 buildWorkspaceTree）。 */
let expandedDirs = new Set<string>();
/** 当前是否树过滤态（query 非空——祖先链自动展开/非匹配目录隐藏语义在位）。 */
let treeFiltering = false;
/** 在途树行高度动画标记集（展开/折叠行目标行集合——renderFileMenu 重建后清）。 */
let treeAnimTargets = new Set<string>();

/** #file-menu 弹层节点（webview 层手术创建——设置屏/队列行同口径，模板零改动；壳内
 *  cmd-menu 前插位；class = cmd-menu 载体复用：弹层壳 CSS 整域既有规则零新增）。 */
const fileMenuEl = document.createElement("div");
fileMenuEl.id = "file-menu";
fileMenuEl.className = "cmd-menu";
fileMenuEl.setAttribute("role", "listbox");
fileMenuEl.setAttribute("aria-label", "文件补全");
fileMenuEl.hidden = true;
inputShell.insertBefore(fileMenuEl, document.getElementById("cmd-menu")!);

/** CommandMenuState 键盘状态机复用（cmd-menu 第二实例；开合/高亮/环绕导航走其内聚面）。 */
const fileMenu = new CommandMenuState();

// ---------- Issue #190（批 P2）：文件 Material 图标节点（#189 树行消费面） ----------

/** Issue #190：文件/目录路径 → Material 图标解析（Material 匹配规则——Material Icon Theme
 *  语义：特殊文件名表精确 basename 命中优先于扩展名表；目录名表独立命中；未命中 →
 *  默认图标三态：文件 file / 目录 folder / 目录展开 folder-open）。查询面小写归一
 *  （Material 主题引擎大小写不敏感语义）。 */
function resolveFileIcon(path: string, isDir: boolean, expanded: boolean): FileIcon {
  const lower = path.toLowerCase();
  if (isDir) {
    const base = lower.slice(0, -1).split("/").pop() ?? lower;
    return FOLDER_NAME_ICONS[base] ?? (expanded ? DEFAULT_FOLDER_OPEN_ICON : DEFAULT_FOLDER_ICON);
  }
  const base = lower.split("/").pop() ?? lower;
  return FILE_NAME_ICONS[base] ?? FILE_EXTENSION_ICONS[base.split(".").pop() ?? ""] ?? DEFAULT_FILE_ICON;
}

/** Issue #190（#195 彩色形态修正）：文件图标节点（path 级 fill 品牌色上色——注册表
 *  色值内嵌（生成产物），退役 currentColor 统一注入；Material 色板兼顾双主题不派生）；
 *  三档 16/24/32 零归一；尺寸 13——#128 同档；aria-hidden 装饰面；数据分离仅重生成。 */
export function fileIconNode(path: string, isDir: boolean, expanded: boolean): Element {
  const icon = resolveFileIcon(path, isDir, expanded);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", icon.viewBox);
  svg.setAttribute("width", "13");
  svg.setAttribute("height", "13");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  for (const p of icon.paths) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", "path");
    el.setAttribute("d", p.d);
    el.setAttribute("fill", p.fill); // Issue #195：path 级品牌色（源料色直存——非 currentColor）
    svg.appendChild(el);
  }
  return svg;
}

/**
 * 渐进过滤词提取：光标前最近 `@` token（@ 到光标的文本）。无有效 @ → null（菜单隐藏）；
 * token 含空白 = token 已终止（普通文本/邮箱语境不弹）。@ 前字符须为行首/空白
 * （触发既有判别口径——非空白前缀的 @ 不弹，判别面与原触发块同源）。
 */
function extractMentionWord(text: string, cursor: number): string | null {
  if (cursor < 0 || cursor > text.length) return null;
  const before = text.slice(0, cursor);
  const at = before.lastIndexOf("@");
  if (at < 0) return null;
  const beforeAt = at > 0 ? before[at - 1] : "";
  if (beforeAt !== "" && !/\s/.test(beforeAt)) return null;
  const token = before.slice(at + 1);
  if (/\s/.test(token)) return null;
  return token;
}

/**
 * 本地 subsequence 评分（渐进过滤判据；wasm fuzzy 不引——任务单边界纪律）。
 * query 逐字符按序为 candidate 子序列（大小写不敏感）→ 命中；否则 0（出列）。
 * 文件名优先：basename 含 query +100、起始 +10（文件名命中恒列路径段命中前）；
 * 连续命中 +2/字符（防碎片命中虚高）。空查询 = 1（全量；首帧分组序承担排序）。
 */
function fuzzyScoreFile(candidate: string, query: string): number {
  if (query.length === 0) return 1;
  const lower = candidate.toLowerCase();
  const q = query.toLowerCase();
  let score = 0;
  let searchFrom = 0;
  let runLength = 0;
  for (const ch of q) {
    const found = lower.indexOf(ch, searchFrom);
    if (found < 0) return 0;
    runLength = found === searchFrom ? runLength + 1 : 1;
    score += 1 + (runLength > 1 ? 2 : 0);
    searchFrom = found + 1;
  }
  const slash = candidate.lastIndexOf("/");
  const basename = slash >= 0 ? candidate.slice(slash + 1) : candidate;
  const lowerBase = basename.toLowerCase();
  if (lowerBase.includes(q)) score += 100;
  if (lowerBase.startsWith(q)) score += 10;
  return score;
}

/** 菜单条目 name（选中插入文本；目录项 = 尾 / 路径，文件项 = 相对路径——高亮回查键；
 *  Issue #189 树行同键域：tree-dir = 尾 / 目录路径、tree-file = 文件相对路径）。 */
function fileMenuEntryName(node: FileMenuNode): string {
  switch (node.type) {
    case "dir":
    case "tree-dir":
      return node.path;
    case "tree-file":
      return node.path;
    default:
      return node.entry.path;
  }
}

/**
 * 目录子项列取（尾 `/` 浏览态）：dirPath 形如 `src/` 或 `./`（根语义归一 = 空前缀）。
 * 子项 = 第一层子目录（尾 "/"，选中续浏览）与文件；本地路径段过滤（query 只滤子项
 * 名段不整路径——`src/ma` 只列 src/ 下名含 ma 的子项）；目录优先文件、各自评分降序。
 */
function listDirChildren(dirPath: string, query: string): FileMenuNode[] {
  // `./` 根语义归一：`./` 与 `./x/` 前缀均映射为根相对形态（`./` → 空前缀）
  const prefix = dirPath === "./" ? "" : dirPath.startsWith("./") ? dirPath.slice(2) : dirPath;
  const nodes: Array<{ node: FileMenuNode; score: number; isDir: boolean }> = [];
  const seenDirs = new Set<string>();
  const seenFiles = new Set<string>();
  for (const entry of [...fileOpenList, ...fileWorkspaceList]) {
    const rel = entry.path.startsWith(prefix) ? entry.path.slice(prefix.length) : null;
    if (rel === null || rel.length === 0) continue;
    const slash = rel.indexOf("/");
    if (slash < 0) {
      if (seenFiles.has(rel)) continue;
      seenFiles.add(rel);
      const score = fuzzyScoreFile(rel, query);
      if (score > 0) nodes.push({ node: { type: "group", label: "工作区", entry }, score, isDir: false });
    } else {
      const dir = rel.slice(0, slash + 1);
      if (seenDirs.has(dir)) continue;
      seenDirs.add(dir);
      const score = fuzzyScoreFile(dir.slice(0, -1), query);
      if (score > 0) nodes.push({ node: { type: "dir", path: `${prefix}${dir}` }, score, isDir: true });
    }
  }
  nodes.sort((a, b) => (a.isDir === b.isDir ? b.score - a.score : a.isDir ? -1 : 1));
  return nodes.map((n) => n.node);
}

/**
 * Issue #189（批 P2）：工作区组目录树构建（B 口径——相对路径集 → 目录树 webview 本地
 * 单源）。结构面：workspace 文件集按路径段展开为「目录链 + 叶文件」树；可见行序列 =
 * 展开目录集（expandedDirs）驱动——目录行恒列（展开/折叠双态在位），子级仅展开时列出；
 * 默认全折叠仅根层可见（expandedDirs 空——正文口径）。
 *
 * 树过滤（C 口径——VS Code Explorer 搜索语义）：query 非空 → ① 匹配文件保留
 * （fuzzyScoreFile 子序列评分同源判据）；② 祖先链自动展开（匹配文件的全部目录祖先强制
 * 可见——与手动展开位并集）；③ 非匹配目录隐藏（无匹配后代的目录行出列）；④ 清空回树
 * （query 归空 → 恢复 expandedDirs 手动展开位驱动的树形态——「清空回树」字面口径）。
 * 树内排序：目录优先文件（VS Code Explorer 同序）、各自字典序（树形态确定性——
 * 打开组评分序与树序分轨：打开组扁平保持既有评分序）。
 */
function buildWorkspaceTree(query: string): FileMenuNode[] {
  const filtering = query.length > 0;
  treeFiltering = filtering;
  // ① 目录链收集（workspace 全集路径段展开——父目录（尾 / 归一键）→ 子名集；子名含
  // 目录（尾 / 标记）与文件（渲染/递归按尾 / 分流）。
  const dirChildren = new Map<string, Set<string>>();
  const addParent = (dir: string): Set<string> => {
    let set = dirChildren.get(dir);
    if (set === undefined) {
      set = new Set<string>();
      dirChildren.set(dir, set);
    }
    return set;
  };
  for (const entry of fileWorkspaceList) {
    const segments = entry.path.split("/");
    for (let i = 1; i < segments.length; i++) {
      const parent = i === 1 ? "" : segments.slice(0, i - 1).join("/") + "/";
      addParent(parent).add(segments[i - 1]! + "/"); // 祖先链段 = 子目录名（尾 / 标记）
    }
    const last = segments[segments.length - 1]!;
    const parent = segments.length === 1 ? "" : segments.slice(0, -1).join("/") + "/";
    addParent(parent).add(last);
  }
  // ② 匹配面（树过滤态）：匹配文件集 + 祖先链自动展开集
  const matchedFiles = new Set<string>();
  const autoExpanded = new Set<string>();
  if (filtering) {
    for (const entry of fileWorkspaceList) {
      if (fuzzyScoreFile(entry.path, query) <= 0) continue;
      matchedFiles.add(entry.path);
      const segments = entry.path.split("/");
      for (let i = 1; i < segments.length; i++) {
        autoExpanded.add(segments.slice(0, i).join("/") + "/");
      }
    }
  }
  // ③ 可见目录集 = 手动展开位 ∪ 祖先链（树过滤态并集；清空回树时归手动位——C 口径④）
  const visibleDirs = filtering ? new Set([...expandedDirs, ...autoExpanded]) : expandedDirs;
  // ④ 递归展开可见行序列（根 "" 起步；目录优先 + 字典序；非匹配目录隐藏 = 无匹配后代
  //  即不入序列——可见性判定随递归自带）
  const dirHasMatch = (dir: string): boolean => {
    if (!filtering) return true;
    for (const child of dirChildren.get(dir) ?? []) {
      const childPath = dir + child;
      if (child.endsWith("/")) {
        if (dirHasMatch(childPath)) return true;
      } else if (matchedFiles.has(childPath)) {
        return true;
      }
    }
    return false;
  };
  const nodes: FileMenuNode[] = [];
  const walk = (dir: string): void => {
    const children = [...(dirChildren.get(dir) ?? [])].sort((a, b) => {
      const aDir = a.endsWith("/");
      const bDir = b.endsWith("/");
      if (aDir !== bDir) return aDir ? -1 : 1; // 目录优先（Explorer 同序）
      return a < b ? -1 : a > b ? 1 : 0; // 字典序（确定性）
    });
    for (const child of children) {
      if (child.endsWith("/")) {
        const dirPath = dir + child;
        if (!dirHasMatch(dirPath)) continue; // 非匹配目录隐藏（C 口径③）
        nodes.push({ type: "tree-dir", path: dirPath });
        if (visibleDirs.has(dirPath)) walk(dirPath); // 展开位在位：子级列出
      } else {
        const filePath = dir + child;
        if (filtering && !matchedFiles.has(filePath)) continue; // 非匹配文件隐藏
        nodes.push({ type: "tree-file", path: filePath });
      }
    }
  };
  walk("");
  return nodes;
}

/**
 * 分组帧节点（渐进过滤态）：「打开」组置顶扁平（Issue #189 B 口径①——保持既有评分序
 * 零变化）+ 工作区组树形化（B 口径②——buildWorkspaceTree 单源；打开组已见 path 去重，
 * open ⊆ workspace 重叠去重语义保持——打开组文件不再重复列树内）。
 */
function buildGroupNodes(query: string): FileMenuNode[] {
  const seen = new Set<string>();
  const nodes: FileMenuNode[] = [];
  const openScored = fileOpenList
    .map((entry) => ({ entry, score: fuzzyScoreFile(entry.path, query) }))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || a.entry.path.length - b.entry.path.length);
  for (const s of openScored) {
    seen.add(s.entry.path);
    nodes.push({ type: "group", label: "打开", entry: s.entry });
  }
  // Issue #189：工作区组树行（打开组已见文件去重；目录行恒保留——仅文件行参与去重）
  const treeNodes = buildWorkspaceTree(query).filter(
    (node) => node.type !== "tree-file" || !seen.has(node.path)
  );
  nodes.push(...treeNodes);
  return nodes;
}

/** 当前菜单节点序列（mentionWord 驱动：含 / = 目录浏览态（既有）；纯词 = 分组渐进过滤
 *  态——Issue #189：工作区组树形化消费面，树行序列由 buildGroupNodes → buildWorkspaceTree
 *  单源供给）。 */
function fileMenuItems(): FileMenuNode[] {
  if (mentionWord === null) return [];
  const slash = mentionWord.lastIndexOf("/");
  if (slash < 0) return buildGroupNodes(mentionWord);
  // 目录浏览态（词含 /——尾 / 全量子项；`src/ma` = src/ 下段过滤 ma；`./` 根语义归一）
  return listDirChildren(mentionWord.slice(0, slash + 1), mentionWord.slice(slash + 1));
}

/**
 * 菜单条目重算单源：节点 → CommandMenuState 输入面（pinned-query 契约——query 恒 "/"
 * 令空过滤词全量直通，过滤/排序由本层前置收敛；状态机只承担开合/高亮/环绕导航）。
 * 渐进过滤/数据刷新后高亮重置首项（cmd-menu ③ 同构口径：filterCommands 变化重置）——
 * 状态机 reevaluate 仅收敛越界不重置位，本层以「close → 重开」归零位（开合面重新判定）。
 */
function syncFileMenuEntries(): void {
  fileMenu.onInput("/");
  // 高亮归零（渐进过滤变化后重置首项——cmd-menu ③ 同构口径）：状态机 reevaluate 空面
  // 必归 0（highlighted >= 0 恒真），先空集复位再实集重估。
  fileMenu.setCommands([]);
  fileMenuNodes = fileMenuItems();
  fileMenu.setCommands(fileMenuNodes.map((node) => ({ name: fileMenuEntryName(node) })));
}

/**
 * 输入变化 → mentionWord 实时更新（渐进过滤本地重算）；首帧全量一次拉取请求
 * （触发判别 = 既有口径逐字保留：光标前字符 @ + 更前行首/空白 + 1000ms 防抖）。
 */
function updateFileMenu(): void {
  // C-⑩ shell 模式抑制（@ 属命令语法不弹——既有自主裁决口径维持）
  if (shellMode) {
    mentionWord = null;
    expandedDirs = new Set<string>(); // Issue #189：菜单收口回归默认全折叠
    fileMenu.close();
    renderFileMenu();
    return;
  }
  const pos = inputEl.selectionStart ?? 0;
  const value = inputEl.value;
  const word = extractMentionWord(value, pos);
  if (word === null) {
    mentionWord = null;
    expandedDirs = new Set<string>(); // Issue #189：菜单收口回归默认全折叠（重开根层态）
    fileMenu.close();
    renderFileMenu();
    return;
  }
  if (!fileListRequested && pos > 0 && value[pos - 1] === "@") {
    const before = pos >= 2 ? value[pos - 2] : "";
    const now = Date.now();
    if ((before === "" || /\s/.test(before)) && now - lastAtTrigger > 1000) {
      lastAtTrigger = now;
      fileListRequested = true;
      post({ kind: "file_list_request" });
    }
  }
  mentionWord = word;
  syncFileMenuEntries();
  renderFileMenu();
}

/** Issue #189（批 P2）：树行缩进深度（目录层数 × 12px——视觉层级，VS Code Explorer
 *  同档口径；CSS 变体类 sd-tree-depth-N 单源 styles.css 批 P2 节，深度帽 = 8 层防类爆炸
 *  ——超深路径统一 8 层缩进观感（menu 行宽有限，9+ 层罕见面）。 */
function treeDepthClass(path: string): string {
  const depth = Math.min(path.split("/").length - 2, 8);
  return depth > 0 ? ` sd-tree-depth-${depth}` : "";
}

/** Issue #189：树目录行展开/折叠单源（键盘 →/← 与行点击共源消费）。
 *  展开 = expandedDirs 增尾 / 目录键 + 重算重渲染（子级出现——#188 animateDetailsHeight
 *  家族同构消费：展开子行容器挂 sd-tree-anim 过渡，子行从 max-height 0 展开）；折叠 =
 *  expandedDirs 删键 + 重算重渲染（子级出列——高度动画在新树上反向播，行为对称）。
 *  树过滤态（treeFiltering）下手动展开位照常登记（清空回树后保持手动展开位——C 口径④）。
 *  高亮位保持（#134 键盘协议与树协议接缝）：重算后行序变化，高亮键（条目 name = 目录
 *  路径）重定位到新序列同键行——键盘 →/← 连击不跳首项（展开目录行恒在位——键恒命中）。 */
function toggleTreeDir(path: string, expand: boolean): void {
  if (expand) {
    if (expandedDirs.has(path)) return;
    expandedDirs.add(path);
    treeAnimTargets.add(path);
  } else {
    if (!expandedDirs.has(path)) return;
    expandedDirs.delete(path);
  }
  syncFileMenuEntries(); // 树形态重算（可见行序列变化）
  // 高亮位恢复（重算重置面后重锚——展开/折叠操作行保持高亮，键盘连击语境不丢失；
  // CommandMenuState.setHighlighted = #134 纯追加同族公开方法）
  const targetIndex = fileMenuNodes.findIndex((n) => fileMenuEntryName(n) === path);
  if (targetIndex >= 0) fileMenu.setHighlighted(targetIndex);
  renderFileMenu();
}

/** 菜单 DOM 重渲染（cmd-menu 全量重建同构；分组标签 = .model-group-label 既有类复用
 *  ——#131 先例同源；Issue #189：工作区组树行渲染——行首 Material 文件图标（#190 生成
 *  产物 fileIconNode 消费）+ 目录行展开指示符（aria-expanded 驱动）+ 缩进深度类）。 */
function renderFileMenu(): void {
  const prevAnimTargets = treeAnimTargets;
  treeAnimTargets = new Set<string>();
  fileMenuEl.innerHTML = "";
  if (!fileMenu.isOpen) {
    fileMenuEl.hidden = true;
    return;
  }
  const highlightedName = fileMenu.highlightedItem?.name ?? null;
  let lastLabel = "";
  // Issue #189：树行容器分组——工作区组树行入独立子容器（.sd-tree-group：高度动画
  // 载体 + aria role=group 语义块；展开/折叠动画对容器整块播而非逐行）。
  let treeGroupEl: HTMLDivElement | null = null;
  for (const node of fileMenuNodes) {
    if (node.type === "group" && node.label !== lastLabel) {
      lastLabel = node.label;
      const group = document.createElement("div");
      group.className = "model-group-label";
      group.textContent = node.label;
      fileMenuEl.appendChild(group);
    }
    const isTreeRow = node.type === "tree-dir" || node.type === "tree-file";
    if (isTreeRow && treeGroupEl === null) {
      // 工作区组头（⑥ 分组组头复用 #131 先例——.model-group-label 既有类同源）
      const groupLabel = document.createElement("div");
      groupLabel.className = "model-group-label";
      groupLabel.textContent = "工作区";
      fileMenuEl.appendChild(groupLabel);
      treeGroupEl = document.createElement("div");
      treeGroupEl.className = "sd-tree-group";
      treeGroupEl.setAttribute("role", "group");
      treeGroupEl.setAttribute("aria-label", "工作区文件树");
      fileMenuEl.appendChild(treeGroupEl);
    }
    if (!isTreeRow) treeGroupEl = null; // 目录浏览态混排面：树容器收口（既有 dir/group 行回弹层直挂）
    const path = fileMenuEntryName(node);
    const option = document.createElement("button");
    option.type = "button";
    const active = path === highlightedName;
    const depthClass = isTreeRow ? treeDepthClass(path) : "";
    option.className = active ? `cmd-item cmd-item-active${depthClass}` : `cmd-item${depthClass}`;
    option.setAttribute("role", "option");
    if (active) option.setAttribute("aria-selected", "true");
    // Issue #190/#195：行首 Material 文件图标（#189 树行消费面——path 级源料品牌色上色；
    // aria-hidden 装饰面——行语义由 name 文本承载）。
    const icon = document.createElement("span");
    icon.className = "sd-file-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.appendChild(
      node.type === "tree-dir" || node.type === "dir"
        ? fileIconNode(path, true, expandedDirs.has(path))
        : node.type === "tree-file"
          ? fileIconNode(path, false, false)
          : fileIconNode(node.entry.path, false, false)
    );
    option.appendChild(icon);
    const name = document.createElement("span");
    name.className = "cmd-name";
    name.textContent =
      node.type === "dir" || node.type === "tree-dir"
        ? `${path.slice(0, -1).split("/").pop() ?? path}/`
        : (path.split("/").pop() ?? path);
    option.appendChild(name);
    if (node.type === "tree-dir") {
      // 展开/折叠指示（aria-expanded = 展开态语义；视觉 = 展开三角字形，CSS ::after 承载）
      option.setAttribute("aria-expanded", expandedDirs.has(path) ? "true" : "false");
    }
    const desc = document.createElement("span");
    desc.className = "cmd-desc";
    desc.textContent = path;
    option.appendChild(desc);
    option.title = path;
    // mousedown（先于 blur）+ preventDefault：保持焦点在输入框，等效键盘选中（cmd-menu 同构）；
    // Issue #189：树目录行 mousedown = 展开/折叠（非选中插入——浏览语义，Enter 才选中）。
    option.addEventListener("mousedown", (event) => {
      event.preventDefault();
      if (node.type === "tree-dir") {
        toggleTreeDir(path, !expandedDirs.has(path));
        return;
      }
      selectFileMenuItem(node);
    });
    (treeGroupEl ?? fileMenuEl).appendChild(option);
  }
  // Issue #188/#189：树行展开高度动画（animateDetailsHeight 家族消费面——展开子行
  // 从 0 过渡到内容高；prevAnimTargets = 本帧展开位集合，重渲染后对新容器播）。
  if (treeGroupEl !== null && prevAnimTargets.size > 0) {
    animateTreeExpand(treeGroupEl, prevAnimTargets);
  }
  fileMenuEl.hidden = false;
}

/** Issue #188/#189：树展开高度动画（animateDetailsHeight 家族消费——#181 机制同构：
 *  展开瞬间的子行块自 max-height 0 过渡到内容高；门控关 = 瞬间到位零动作（jsdom 缺省
 *  路径）；folded 载体 = 树容器内子行集合（本帧新增的展开子行），起始 max-height 0 →
 *  reflow → 过渡 scrollHeight；完成摘除 inline（重渲染全量重建零残留）。折叠反向：
 *  子行出列新树直呈（出列动画以同容器播放——折叠位子行已不在 DOM，出列即收）。 */
function animateTreeExpand(treeGroup: HTMLElement, targets: ReadonlySet<string>): void {
  if (!motionEnabled()) return; // 门控关 = 零动作（#157 三层门控消费——#158 方案 3）
  // 目标行 = 展开位目录的直接子行块（展开目录行自身 + 其后同级首个收口前的子级行）
  const rows = [...treeGroup.querySelectorAll<HTMLElement>("button.cmd-item")];
  let started = false;
  for (const row of rows) {
    const title = row.getAttribute("title") ?? "";
    const depth = row.className.match(/sd-tree-depth-(\d+)/);
    if (!started && !targets.has(title)) continue;
    if (targets.has(title)) {
      started = true; // 展开目录行起点：其后子行序列动画块起点
      continue;
    }
    if (started && depth) {
      // 子行起始 0 → reflow → scrollHeight（#181 起始态确定性同构）；sd-tree-anim 类
      // = CSS 过渡规则挂类（composer.css 批 P2 节——#188 家族时长 token 消费）
      row.classList.add("sd-tree-anim");
      row.style.setProperty("max-height", "0px");
      row.style.setProperty("overflow", "hidden");
      void row.getBoundingClientRect();
      row.style.removeProperty("max-height");
      row.style.setProperty("max-height", `${row.scrollHeight}px`);
      // transitionend 摘除 inline（+兜底定时器——#158 编排协议；行级监听同 motion 家族）
      const finish = (): void => {
        row.removeEventListener("transitionend", onEnd);
        row.classList.remove("sd-tree-anim");
        row.style.removeProperty("max-height");
        row.style.removeProperty("overflow");
      };
      const onEnd = (event: TransitionEvent): void => {
        if (event.target !== row || event.propertyName !== "max-height") return;
        finish();
      };
      row.addEventListener("transitionend", onEnd);
      window.setTimeout(finish, DETAILS_HEIGHT_ANIM_MS + MOTION_EXIT_FALLBACK_MS);
      continue;
    }
    if (started && !depth) break; // 同级收口（回到展开目录同级/树外行）——动画块结束
  }
}

/**
 * 选中插入（@token 整段替换，行内引用单载体）：文件项（group 既有 + Issue #189 tree-file
 * 同语义）→ token 替换为 `@` + 相对路径 + 空格（光标归位尾后，与既有插入终态同形）；
 * 目录项（dir 既有浏览态 + tree-dir 树行）→ Issue #196 批 P5 语义分双轨：asReference
 * = true（Enter 通道）→ `@` + 目录路径（尾 /）+ 闭合空格（菜单关——#203 人类口径：发送侧
 * 原样透传 @dir/ token 零展开——宿主展开组帧已随微批 TASK-094 退役）；asReference = false（mousedown 缺省）→ 续浏览不闭合（tree-dir
 * 的 mousedown = 展开/折叠独立路径不经本函数；缺省形态仅旧目录浏览态 dir 行命中）。
 * Issue #189：选中语义既有 @file chip 通道零改动（树行同走本单源）。
 * Issue #93（U-02）：行内替换后不再 addAttachChip——sendInput chipPrefix 会把同串再拼
 * 一份（2N 行双载）。@ 选中正文即为载体，与粘贴展开先例（展开 = 原文回输入框 + 撤 chip）
 * 同构单载体；chip 通道保留给无光标语语境（拖放 file_ref(source:"drop")/粘贴折叠/草稿恢复）。
 */
function selectFileMenuItem(node: FileMenuNode, asReference = false): void {
  const value = inputEl.value;
  const cursor = inputEl.selectionStart ?? value.length;
  const at = value.slice(0, cursor).lastIndexOf("@");
  if (at < 0 || mentionWord === null) {
    renderFileMenu();
    return;
  }
  const insertText = fileMenuEntryName(node);
  // 文件项闭合空格（group + tree-file 同判）；目录项（dir + tree-dir）：Enter 选中为引用
  // 闭合（Issue #196），mousedown 续浏览不闭合（既有语义）
  const closing = node.type === "group" || node.type === "tree-file" || asReference ? " " : "";
  // 替换面 = 追踪 token 整段 [at, at+1+word)（光标漂移兑底：点击重定位不改 token 追踪面）
  const tokenEnd = Math.min(at + 1 + mentionWord.length, value.length);
  inputEl.value = value.slice(0, at) + "@" + insertText + closing + value.slice(tokenEnd);
  inputEl.selectionStart = inputEl.selectionEnd = at + 1 + insertText.length + closing.length;
  // Issue #93（U-02）：行内引用单载体——不加 chip（chipPrefix 同串双载修复；裁决注记见
  // docs/tasks/TASK-054-batchA-behavior.md §1，方向 a）
  inputUndo.recordProgrammatic(); // Issue #166：程序化选中插入显式记录
  refreshInputDerived(); // 程序化改值同源刷新（变身态 + 高度 + 补全重算）
  updateFileMenu();
  inputEl.focus();
}

// ---------- Issue #76 ⑥：拖拽投放（input-shell drop 目标） ----------
// webview 侧 = 薄层：dragover 高亮（.drag-over 壳类）+ drop 提取路径形态文本 →
// insert_file_ref(path) 上报宿主解析（工作区内相对化 → file_ref(source:"drop")
// 回发 → att-chip 去重复用；工作区外 → 宿主 toast）。无路径可读 → 本地 toast 止损
// （Pendant 式 name+size+mtime 定位 = 边界不做，任务单注记）。

/** jsdom 无 DataTransfer 构造器（单测 stub 口径，paste-badge 同判）；getData 缺席防御。 */
function dropGetData(dt: DataTransfer, mime: string): string | null {
  try {
    return typeof dt.getData === "function" ? dt.getData(mime) : null;
  } catch {
    return null;
  }
}

/** file:// URI → 宿主可解析路径形态（win 盘符 /posix；非 file 协议或解析失败原样回传，
 *  宿主 path.relative 兑底判定）。 */
function fileUriToPath(uri: string): string {
  try {
    const parsed = new URL(uri);
    if (parsed.protocol !== "file:") return uri;
    return decodeURIComponent(parsed.pathname.replace(/^\/(?:([A-Za-z]):)/, "$1:"));
  } catch {
    return uri;
  }
}

/**
 * drop 载荷路径提取（优先级）：① Electron File.path（桌面 OS 拖入；非标准但 VS Code
 * 桌面域可用）→ ② text/uri-list（资源管理器/浏览器拖入）→ ③ text/plain（仅绝对路径样
 * 文本——相对/纯名称不可靠宿主判外）。均无 → null（本地 toast）。
 */
function extractDroppedPath(dt: DataTransfer | null): string | null {
  if (!dt) return null;
  const file = dt.files?.[0] as { path?: unknown } | undefined;
  if (file && typeof file.path === "string" && file.path.length > 0) return file.path;
  const uriList = dropGetData(dt, "text/uri-list");
  if (uriList) {
    const first = uriList.split("\n").map((line) => line.trim()).find((line) => line.length > 0 && !line.startsWith("#"));
    if (first) return fileUriToPath(first);
  }
  const text = dropGetData(dt, "text/plain");
  if (text && /^[A-Za-z]:[\\/]|^\//.test(text.trim())) return text.trim();
  return null;
}

inputShell.addEventListener("dragover", (event) => {
  event.preventDefault(); // drop 目标激活（不阻默认则 drop 不派发）
  inputShell.classList.add("drag-over");
});
inputShell.addEventListener("dragleave", () => inputShell.classList.remove("drag-over"));
inputShell.addEventListener("drop", (event) => {
  event.preventDefault();
  inputShell.classList.remove("drag-over");
  const raw = extractDroppedPath(event.dataTransfer);
  if (raw === null) {
    showToast("拖入项无可引用的文件路径（仅支持工作区内文件拖入）");
    return;
  }
  post({ kind: "insert_file_ref", path: raw });
});

// C-⑩：textarea 内滚（多行超限）时覆盖层随动对位
inputEl.addEventListener("scroll", () => {
  if (shellMode) shellOverlay.scrollTop = inputEl.scrollTop;
});

/** 在光标处插入文本（file_ref / sendToPi 预填）。 */
export function renderAttChips(): void {
  attChipRow.innerHTML = "";
  if (attachChips.length === 0) {
    attChipRow.hidden = true;
  } else {
    attChipRow.hidden = false;
    attachChips.forEach((chip, i) => {
      const el = document.createElement("span");
      el.className = chip.image ? "att-chip att-chip-image" : "att-chip";
      const label = document.createElement("span");
      label.className = "att-chip-label"; // A-⑦：恢复自草稿的长粘贴原文以 ellipsis 收口
      label.title = chip.image ? `${chip.image.name}（图片附件：${chip.image.path}）` : chip.text;
      label.textContent = chip.text;
      el.appendChild(label);
      if (chip.image) {
        // Issue #171：chip 缩略预览（48×48 约束——styles.css 批 M5 节；dataUrl 缺席 →
        // 占位图标零杜撰）
        if (chip.image.dataUrl) {
          const thumb = document.createElement("img");
          thumb.className = "att-chip-thumb";
          thumb.src = chip.image.dataUrl;
          thumb.alt = ""; // 装饰（名称语义由 label/title 承载）
          thumb.setAttribute("aria-hidden", "true");
          el.prepend(thumb);
        } else {
          const icon = document.createElement("span");
          icon.className = "att-chip-image-mark";
          icon.textContent = "图";
          icon.setAttribute("aria-hidden", "true");
          el.prepend(icon);
        }
      }
      const x = document.createElement("span");
      x.className = "att-chip-x";
      x.textContent = "×";
      x.title = "移除附件引用";
      x.addEventListener("click", () => { attachChips.splice(i, 1); renderAttChips(); });
      el.appendChild(x); 
      attChipRow.appendChild(el);
    });
  }
  refreshSendEnabled(); // A-⑦：chip 行增删联动搁置/发送钮可用性（file_ref 注入与恢复均覆盖）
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
  inputUndo.recordProgrammatic(); // Issue #166：程序化编辑显式记录（chip 插入/预填同路）
  refreshInputDerived(); // C-⑩：程序化改值同源刷新（input 事件不派发的编程路径；批 M5 提取单源）
  updatePlaceholderOverlay();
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
  inputUndo.recordProgrammatic(); // Issue #166：程序化选命令显式记录
  refreshInputDerived();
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

document.addEventListener("click", (event) => handleUsageCardDismiss(event.target));

// Issue #153（批 M3b）：工作区路径链接点击——markdown 非白名单链接渲染为 data-file-path
// 可点 span（markdown.ts link renderer），消息流增量重渲染不重绑监听——document 级事件委托
// 恒驻；点击经 open_workspace_file 协议消息回宿主打开文件（宿主路由写域外移交，任务单
// TASK-077 §0；路径解析失败由宿主侧兑底，webview 不杜撰可用性判断）。
document.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const fileLink = target.closest("[data-file-path]");
  if (!(fileLink instanceof HTMLElement)) return;
  const path = fileLink.getAttribute("data-file-path");
  if (path === null || path.length === 0) return;
  event.preventDefault();
  post({ kind: "open_workspace_file", path });
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") handleModelMenuDismiss(null, "Escape");
  // Issue #79：Esc 收起信息卡（焦点归位计量表——键盘可达链闭合；菜单在开时菜单优先收，不互斥）
  if (event.key === "Escape") closeUsageCardOnEscape(); // 【批 N 域搬迁】#79 Esc 收卡归 ./main/usageMeter.ts
});

// 【#113 凝聚域拆分】设置屏域（状态/DOM/交互/路由全套）已纯搬运至 ./main/settingsScreen.ts
// （原 :2332-2941）；会话头部下拉渲染交互见上方 seam 注记（./main/sessionsMenu.ts）。

// ---------- Issue #143/#144：渲染事件泵（帧预算队列排干 + 同目标合并 + 可见性门控 + 诊断上报） ----------

/** 泵条目派发（下游视图零改动——原各 case 体纯搬运至本分派口）。 */
function dispatchRenderAction(action: RenderPumpAction): void {
  switch (action.kind) {
    case "user_message": {
      // §10.12 D1：视图 id 直接取宿主单源 id——回声终稿 message_final 以同一 id 命中既有视图，
      // 走 finalize 就地更新（澄清 #16），不再产生第二个编号域
      const view = new MessageView(action.id, "user", requestCopy);
      view.finalize({
        id: action.id,
        role: "user",
        blocks: [{ type: "text", text: action.text }],
        timestamp: Date.now(),
      });
      appendMessageView(view);
      // Issue #180（批 O1）：直发回声消费一次性滚动标记 → 保底滚底（回声可见性兑底）+ 即清；
      // 无标记 user_message（队列投递回声/steer 回声/其他来源）不滚——发送点未挂标记。
      if (directSendEchoScrollPending) {
        directSendEchoScrollPending = false;
        scrollMessagesToBottom();
      }
      // A-⑥ 队列状态机：消息流对应 user_message 出列（已投递条目按回声文本 FIFO）
      dequeueByUserEcho(action.text);
      break;
    }
    case "stream_start": {
      // 每轮流式开始默认置跟随态（FR-CHAT-09 ①）：先置态，后追加，追加后的滚动决策即走跟随模块
      follow.onStreamStart();
      const view = new MessageView(action.messageId, "assistant", requestCopy);
      activeStreamingViews().set(action.messageId, view); // 【#202 批 P9】活动分区流式册（分区化——迁出册访问器）
      appendMessageView(view);
      break;
    }
    case "text_delta": {
      activeStreamingViews().get(action.messageId)?.textDelta(action.index, action.delta);
      break; // 滚动决策在渲染点（renderObserver），delta 到达时 DOM 尚未变化
    }
    case "thinking_delta": {
      activeStreamingViews().get(action.messageId)?.thinkingDelta(action.index, action.delta);
      break;
    }
    case "toolcall_start": {
      activeStreamingViews().get(action.messageId)?.toolcallStart(action.index, action.id, action.tool, action.args, action.summary);
      break;
    }
    case "toolcall_delta": {
      activeStreamingViews().get(action.messageId)?.toolcallDelta(action.index, action.delta);
      break;
    }
    case "toolcall_status": {
      const view = activeStreamingViews().get(action.messageId) ?? activeMessageViews().get(action.messageId);
      view?.toolcallStatus(action.toolCallId, action.status, action.summary, action.output, action.outputTruncated);
      break; // 工具输出增量同属流式增量，渲染点统一走跟随决策（②：打断时不得推动滚动位置）
    }
    case "message_final": {
      // §10.12 D4：查视图顺序 streamingViews → messageViews；append 兑底收敛为两条合法场景
      // （①账本空的全新 user 回声，如扩展 custom_message；②重载/恢复后视图缺失的迟到终稿），
      // 幂等键 = 消息 id（appendMessageView 以 message.id 注册，同 id 重复 final → 就地 finalize 不再追加）
      let view = activeStreamingViews().get(action.messageId) ?? activeMessageViews().get(action.messageId);
      if (view) {
        view.finalize(action.message);
        activeStreamingViews().delete(action.messageId);
        applyRunErrorHint(view, action.message); // Issue #125：hint 并入消息内错误行（先于滚动决策——次行高度计入跟随面）
        applyFollowScroll(); // 终稿重排后的滚动决策（此时仍在运行态，跟随则保持底部）
      } else {
        // fromUiMessage 内部已 finalize（错误行随终稿在位）→ hint 先于 append 注入，滚动决策同计高度
        view = MessageView.fromUiMessage(action.message, requestCopy);
        applyRunErrorHint(view, action.message);
        appendMessageView(view);
      }
      break;
    }
  }
}

/** 渲染事件泵单例：帧预算 8ms 排干 + 同目标 delta 合并 + 125ms 具底 + 可见性门控（Issue #143）；
 *  计数器经 render_diagnostics 周期/卡顿双路径上报宿主（Issue #144）。 */
const renderPump = createRenderPump({
  dispatch: dispatchRenderAction,
  post,
  now: (): number => performance.now(),
});

function handleHostMessage(raw: unknown): void {
  const msg = raw as HostToWebview;
  if (!msg || typeof msg !== "object" || typeof (msg as { kind?: unknown }).kind !== "string") return;
  if (dropNonDisplayedSessionFrame(msg)) return; // Issue #202（批 P9）：非显示会话在途帧丢弃（分区冻结语义；未知会话帧照旧渲染，session_reset 恒放行）
  switch (msg.kind) {
    case "config": {
      sendModeEl.value = msg.sendMode;
      refreshSendModeLabel(); // Issue #85：载体标签同步（config 权威快照 → 按钮文案；#48 时代由 select option 原生承接）
      // Issue #53 阶段三:粘贴徽标阈值(宿主传入;旧 host 不发 → 默认 15)
      if (typeof msg.pasteBadgeThreshold === "number") pasteBadgeThreshold = msg.pasteBadgeThreshold;
      // Issue #58 B-⑨ 预置 pin：宿主 config 载荷传入（阶段三同构）；旧 host 不发 → 缺省空数组 = 无置顶分组
      // 【M1 拆分】置顶态归属 ./main/modelMenu.ts（applyPinnedModelsConfig 单源）
      applyPinnedModelsConfig(msg.pinnedModels);
      // Issue #106：字号两基号热更（null/缺省 = 继承态；设置屏 stepper 写入与外部直改同源双轨）
      applyFontScaleConfig(msg.fontSize, msg.monospaceFontSize);
      // Issue #162（批 M4）：界面语言热更（宿主 vscode.env.language；旧宿主不发 → zh-CN 缺省零漂移）
      setLocale(msg.locale);
      // Issue #157（批 M4）：宿主动效开关热更（workbench.reduceMotion=on → 全动效熄 +
      // 切换瞬间在播动效直跳终态；旧宿主不发 → OS 偏好层单独生效）
      applyHostMotionConfig(msg.reduceMotion);
      // 批 M5（#168）：光标形态/闪烁速度热更（旧宿主不发 = 缺省档零漂移）
      caretController.applyConfig(normalizeCaretStyle(msg.caretStyle), normalizeCaretBlinkSpeed(msg.caretBlinkSpeed));
      // 批 M5（#170）：发送/插话键位热更（旧宿主不发 = enter/auto 缺省档——既有语义零漂移）
      if (msg.sendKeybinding === "enter" || msg.sendKeybinding === "shiftEnter" || msg.sendKeybinding === "ctrlEnter") {
        sendKeybinding = msg.sendKeybinding;
      }
      if (msg.steerKeybinding === "auto" || msg.steerKeybinding === "enter" || msg.steerKeybinding === "shiftEnter" || msg.steerKeybinding === "ctrlEnter") {
        steerKeybinding = msg.steerKeybinding;
      }
      // 批 M5（#172）：ghost 开关热更（缺省 false = opt-in；关即取消在位建议——调度器内聚）
      ghostScheduler.setEnabled(msg.promptSuggestions === true);
      updatePlaceholderOverlay(); // #170：{send} 插值随键位热更即时收敛
      break;
    }
    case "session_reset": {
      if (!attachSessionPartition(msg.sessionId)) clearMessages(); // Issue #202（批 P9）：分区权威承接——缓存命中=即时交换零清场；冷建/同会话重置=清场重建（边界语义恒随 attach）
      setRoutedSessionId(msg.sessionId); // Issue #201（批 P8）：活动会话权威承接（动作路由字段单源更新——sessionReset 后出站动作携目标）
      sessionNameEl.textContent = msg.name || "未命名会话";
      invalidateSlashCommands(); // 会话切换后命令全集重取（prompt 模板/skills 随会话）
      cancelGhostSuggestion("session"); // 批 M5（#172）：会话切换作废 ghost（在位建议/在途请求/去抖定时器）
      endNewSessionFeedback(); // Issue #46/#127：新建成功复位（占位条恒驻输入区槽位，clearMessages 不再涉清场——复位唯一收敛点在此，撤 hidden）
      endSwitchSessionFeedback(); // Issue #165（批 M4）：切换在途加载面复位（权威重建到达）
      // Issue #58 A-⑥：会话切换清空未投递插话（与旧会话语境绑定，防跨会话误投）；
      // history_loaded 不清（启动回放/刷新重建同会话，state 恢复面不被启动序列冲掉）
      clearQueuedMessages();
      // Issue #58 C-⑩：会话切换清空待发送 shell 输出（与旧会话消息流绑定，防跨会话误附加；
      // 输出卡随 clearMessages 一并清场——shell 执行为本地视图态不入 pi 会话存储）
      if (shellOutputs.length > 0) {
        shellOutputs.length = 0;
        refreshShellOutputRow();
      }
      break;
    }
    case "history_loaded": {
      if (!shouldSkipHistoryReload(msg.messages, msg.sessionId)) loadHistory(msg.messages); // Issue #202（批 P9）：切回缓存会话零重载（id 序列一致且无在途流式视图；漂移→权威重建）
      invalidateSlashCommands();
      endNewSessionFeedback(); // Issue #46：权威重建到达即复位（成功路径兑底——含崩溃重启后的历史重放）
      endSwitchSessionFeedback(); // Issue #165（批 M4）：切换在途加载面复位
      break;
    }
    case "user_message": {
      // Issue #143：用户回声属视图面消息（DOM 追加序与流式 final 保 FIFO——直发会在 final
      // 尚在泵队时插入错序）；回声渲染体在 dispatchRenderAction（dequeueByUserEcho 随帧联办）
      renderPump.enqueue({ kind: "user_message", id: msg.id, text: msg.text });
      break;
    }
    // Issue #143（批 M3a）：渲染类消息改经渲染事件泵（帧预算 8ms 排干 + 同目标 delta 合并 +
    // 125ms 具底 + 可见性门控 + 诊断上报）；旁路类消息（错误/run_state/配置等）不经泵直接
    // 派发（下方各 case 原路径零变化）——分派体纯迁移 dispatchRenderAction，下游视图零改动。
    case "stream_start": {
      renderPump.enqueue({ kind: "stream_start", messageId: msg.messageId });
      break;
    }
    case "text_delta": {
      renderPump.enqueue({ kind: "text_delta", messageId: msg.messageId, index: msg.index, delta: msg.delta });
      break;
    }
    case "thinking_delta": {
      renderPump.enqueue({ kind: "thinking_delta", messageId: msg.messageId, index: msg.index, delta: msg.delta });
      break;
    }
    case "thinking_end": {
      // Issue #194（批 P4）：thinking_end 流式事件接入（宿主翻译转发）——直达流式视图
      // 消费面（低频块级事件：每思考块恰一次，非 delta 热路径；不经渲染事件泵——泵
      // RenderPumpAction 面零扩容[renderPump.ts 写域外，事件泵零感知]，先序 delta 泵内
      // FIFO 后至零破坏[appendDelta 与定格面正交]）。视图查序 streamingViews → messageViews
      // 【#202 批 P9】经活动分区访问器（分区化——非显示会话在途帧由 handleHostMessage 守卫先丢弃）。
      // 迟到（message_final 已派发 → 流式册已出册）零动作——终稿路径已定格，兑底语义幂等；旧宿主不发
      // 本事件时 finalize 既有路径原语义保持（验收 4 兑底面）。
      activeStreamingViews().get(msg.messageId)?.thinkingEnd(msg.index);
      break;
    }
    case "toolcall_start": {
      renderPump.enqueue({ kind: "toolcall_start", messageId: msg.messageId, index: msg.index, id: msg.id, tool: msg.tool, args: msg.args, summary: msg.summary });
      break;
    }
    case "toolcall_delta": {
      renderPump.enqueue({ kind: "toolcall_delta", messageId: msg.messageId, index: msg.index, delta: msg.delta });
      break;
    }
    case "toolcall_status": {
      renderPump.enqueue({ kind: "toolcall_status", messageId: msg.messageId, toolCallId: msg.toolCallId, status: msg.status, summary: msg.summary, output: msg.output, outputTruncated: msg.outputTruncated });
      break;
    }
    case "message_final": {
      renderPump.enqueue({ kind: "message_final", messageId: msg.messageId, message: msg.message });
      break;
    }
    case "run_state": {
      // 批 M5（#172）：新轮启动即取消在位/在途 ghost（新消息作废旧请求）；回复结束的去抖
      // 调度在 setRunState（wasRunning→idle 转变点，下方统一处理）
      if (msg.state === "starting") cancelGhostSuggestion("run");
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
    case "set_model_failed": {
      // Issue #135：切换失败回滚通道（宿主 set_model 失败回执——乐观态回滚 + toast，
      // 文案沿用既有「切换模型失败」族）。
      applySetModelFailed(msg.provider, msg.modelId, msg.detail);
      break;
    }
    case "session_name": {
      sessionNameEl.textContent = msg.name || "未命名会话";
      // Issue #81：计量表 title 会话名行随 session_name 联动重聚（三行聚合单源）
      refreshUsageMeterTitle(); // 【批 N 域搬迁】title 聚合单源归 ./main/usageMeter.ts
      break;
    }
    case "error": {
      revertProvisionalSwap(); // Issue #202（批 P9）：乐观切换窗内错误 = 切换失败征兆——显示回退权威活动分区
      endNewSessionFeedback(); // Issue #46/#127：失败路径复位按钮 + 隐藏占位条（sticky 槽位恒驻）；消息列表不动（保守版②不空屏）
      // Issue #58 B-⑧：压缩失败（RPC 拒绝——Already compacted / Nothing to compact / 未知错误）
      // → error 卡到达即收敛 busy 态（compaction_end 非必达：请求失败时 pi 侧不补发事件）
      clearCompactionIfInFlight(); // 【批 N 域搬迁】B-⑧ 压缩失败 busy 收敛归 ./main/usageMeter.ts
      // Issue #59：设置路由在位时错误列被路由隐藏——设置写入失败（guard error 卡）镜像
      // 首行于屏内状态行，屏内可见；聊天错误列仍照常入卡（退出设置后可见）。
      // pendingWriteKey 同步撤销：失败后到达的下一帧快照不再误报「已保存」
      if (settingsRouteActive) {
        revokeSettingsPendingWriteKey(); // 【#113 拆分接线】原直写 settingsPendingWriteKey = null；ES 导入绑定不可写，经模块单源转发（语义零变更）
        setSettingsStatus(msg.message, true);
      }
      // Issue #125：模型运行错误双通道去重——该事件与 message_final 的 .message-error 行同源
      // 同文本（piBridge stopReason=error 双写；弹出卡为超基线冗余第二通道）：卡退役 + hint 暂存
      // 随相邻终稿并入消息内错误行（上方三面复位/镜像不受影响照常执行）。其余错误源（压缩/设置
      // 写/新建会话 RPC 失败、子进程崩溃等）无消息流内对应物 → 不命中前缀照常入卡。
      if (msg.message.startsWith(RUN_ERROR_PREFIX)) {
        pendingRunErrorHint = msg.hint;
        break;
      }
      showError(msg.message, msg.hint);
      break;
    }
    case "toast": {
      // Issue #58 B-⑧：压缩钮 busy 态与宿主 compaction_start/end toast 翻译同文联动
      // （宿主零新增协议事件；文本契约双面锚定于单测，同源收敛零漂移）
      if (msg.text === "上下文压缩中…") {
        applyCompactionBusy(true);
      } else if (msg.text === "上下文压缩完成" || msg.text === "上下文压缩已中止" || msg.text.startsWith("上下文压缩失败：")) {
        applyCompactionBusy(false);
      }
      showToast(msg.text);
      break;
    }
    case "external_change": {
      showExternalChangeBanner(msg.detail);
      break;
    }
    case "file_list": {
      // Issue #76：@ 文件补全数据源接入（首帧响应 + visibleTextEditors 增量重推共源；
      // 非法项防御剔除 + 相对路径归一——去前导 ./ 与尾 /）
      const norm = (list: unknown): string[] =>
        (Array.isArray(list) ? (list as unknown[]) : []).filter(
          (p): p is string => typeof p === "string" && p.length > 0 && !p.endsWith("/")
        ).map((p) => (p.startsWith("./") ? p.slice(2) : p));
      fileOpenList = norm(msg.open).map((path) => ({ path }));
      fileWorkspaceList = norm(msg.workspace).map((path) => ({ path }));
      if (mentionWord !== null) {
        syncFileMenuEntries(); // 菜单在开（或晚到首帧）→ 本地重算（渐进过滤本地承担）
        renderFileMenu();
      }
      break;
    }
    case "file_ref": {
      const isDrop = msg.source === "drop";
      if (isDrop) {
        // Issue #76：拖拽投放回发面——仅入 att-chip（去重复用；免行内光标插入——拖放无光标
        // 选择语义）；addAttachChip 内建 renderAttChips + refreshSendEnabled 联动零改动。
        addAttachChip(`@${msg.path}`);
        break;
      }
      // Issue #93（U-02）：无 source 的 file_ref 同为「chip + 行内」同串双载注入点（旧宿主
      // 机制，#76 后宿主仅回发 source:"drop"，本分支防御性保持）——行内引用单载体化：仅
      // insertAtCursor（chipPrefix 同串双载撤）；chip 通道保留给拖放分支（source:"drop"）。
      // 亲读裁决注记：docs/tasks/TASK-054-batchA-behavior.md §1（TASK-031-stage3:12 规格句
      // 随批澄清方向同步在档）。
      insertAtCursor(`@${msg.path} `, true); // insertAtCursor 内刷新 C-⑩ 变身态
      break;
    }
    case "input_prefill": {
      inputEl.value = msg.text;
      inputUndo.recordProgrammatic(); // Issue #166：宿主预填显式记录
      refreshInputDerived();
      updatePlaceholderOverlay();
      inputEl.focus(); // C-⑩：宿主预填同源刷新（! 开头文本即入变身态）
      break;
    }
    case "commands": {
      // FR-CMD-03 ①：命令全集（空/不可用 → 状态机判定菜单不显示，⑤）
      cmdMenu.setCommands(msg.commands);
      renderCommandMenu();
      break;
    }
    case "models_list": {
      // Issue #97/#130：域面归 ./main/modelMenu.ts（applyModelsList 单源——晚到/刷新/#130 监视器补推共源；
      // 重渲染重建搜索框——焦点在菜单内则复位搜索框，键盘链不因数据刷新断链）
      knownModels = Array.isArray(msg.models) ? msg.models : []; // 批 M5（#171）：vision 判定镜像
      modelsEmptyKnown = knownModels.length === 0; // 批 M5（#169）：未就绪占位证据面（空列表 = 未认证/未就绪引导）
      updatePlaceholderOverlay();
      applyModelsList(msg.models);
      break;
    }
    case "image_ref": {
      // 批 M5（#171）：图片暂存回发——requestId 对账后建图片附件 chip（缩略图消费本地
      // dataUrl；陈旧/超时请求零动作）；vision 引导 = 非支持模型 toast（宽容量见
      // currentModelAcceptsImage）
      if (composerPasteRouter.applyImageRef(msg.requestId, msg.path, msg.name) && !currentModelAcceptsImage()) {
        showToast(d("input.imageNotSupported"));
      }
      break;
    }
    case "prompt_suggestion": {
      // 批 M5（#172）：建议回发接入（requestId 竞态丢弃 + 失败静默）
      ghostScheduler.applySuggestion(msg.requestId, msg.text);
      break;
    }
    case "model_pin_result": {
      // Issue #132：域面归 ./main/modelMenu.ts（applyModelPinResult 单源：requestId 对账 + 权威态收敛/失败回滚 + 队列串行续派）
      applyModelPinResult(msg);
      break;
    }
    case "usage_info": {
      // A-③ 计量表 + A-④ 生成速度 + #79 信息卡（同一条既有消息三消费，成员扩字段非新成员）
      handleUsageInfo(msg.totalTokens, msg.contextWindow, msg.usage);
      break;
    }
    case "shell_result": {
      // Issue #58 C-⑩：宿主直跑结果 → 消息流输出卡 + 待附加条目（默认「随下一条消息发送」；
      // 「不发送给模型」在位（或执行时关） = 仅本地查看，不入待附加面）
      appendShellResultCard(msg);
      shellFeatureUsed = true;
      if (msg.includeInContext) {
        shellOutputs.push({ id: msg.id, command: msg.command, exitCode: msg.exitCode, output: msg.output });
      }
      refreshShellMode();
      break;
    }
    case "sessions_list": {
      // 阶段四：宿主快照接入（未读差分/折叠态不受影响，全量重建列表）
      applySessionsSnapshot(msg.sessions, msg.activeSessionId);
      break;
    }
    case "settings_state": {
      // Issue #59：设置屏快照接入（读取面 + 写后回读闭环；路由不在位也收敛缓存——
      // 写入后宿主恒回推，屏重开零额外请求即呈现已同步态）
      applySettingsState(msg.items, msg.workspaceScopeAvailable);
      break;
    }
    case "thinking_levels": {
      // Issue #60：实拉 combobox 建议面（路由不在位也重建——datalist 常驻，重进零额外请求即最新）
      applyThinkingLevels(msg.levels);
      break;
    }
    case "settings_path_picked": {
      // Issue #60：路径浏览结果接入（选中 → 回填+提交；取消 → 状态行注记零写入）
      applySettingsPathPicked(msg.key, msg.path);
      break;
    }
    case "session_activity": {
      applySessionActivity(msg.sessions); // Issue #202（批 P9）：非活动聚合快照——分区缓存驱逐同步 + 侧栏运行态联动（sessionsMenu 监听）
      break;
    }
    default:
      break;
  }
}

window.addEventListener("message", (event: MessageEvent) => {
  handleHostMessage(event.data);
});

// ---------- Issue #58 A-⑥/A-⑦：getState 恢复（setState 持久化对端；形状校验容错） ----------

{
  const saved = vscode.getState() as { inputRestHeight?: unknown } | null;
  // Issue #117：拖拽偏好恢复（正数形状校验；clamp 在消费面执行——旧值/字号变更后自动重校）
  if (saved && typeof saved.inputRestHeight === "number" && saved.inputRestHeight > 0) {
    inputRestHeight = saved.inputRestHeight;
  }
  // 队列/草稿恢复（含 #166 撤销历史随草稿）——【批 M5 域搬迁】归 composerQueueDraft.ts
  restoreQueueDraftsFromSaved(vscode.getState());
}

// 通知宿主就绪（宿主回放配置/状态/历史）
refreshShellMode(); // 批 M5（#169）：占位符状态族 + overlay 初始收敛（d() 单源派生）
autoGrowInput(); // Issue #117：初始高度归一（模板 rows=2 两行初值 → 一行基线/拖拽偏好，首帧即正确高）
refreshSendEnabled(); // Issue #48：初始空输入即禁用（HTML disabled 属性同初值，双保险；#77 双态初始 idle=发送）
applyPopoverAlphaFloor(); // Issue #126：弹层背景 alpha 地板（boot 一次性——玻璃/透明主题低 alpha 实色覆写）
// Issue #202（批 P9）：多会话视图域接线（./main/sessionView——迁入函数依赖注入；会话边界钩子：#143 清泵 + #180 标记撤销）
bindSessionView({
  requestCopy, applyFollowScroll, scrollMessagesToBottom,
  onSessionBoundary: () => { directSendEchoScrollPending = false; renderPump.reset(); },
});
post({ kind: "ready" });
