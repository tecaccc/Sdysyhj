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
  UsageBreakdown,
  WebviewToHost,
} from "../src/panel/messages";
import hljs from "highlight.js/lib/common";
import { CommandMenuState } from "./render/commandMenu";
import { FollowState } from "./render/followState";
import { formatContextUsage } from "./render/format";
import { MessageView, svgIcon, TERMINAL_ICON_D, WARNING_ICON_D } from "./render/messages";
import "./styles/styles.css";

declare function acquireVsCodeApi(): {
  postMessage(message: WebviewToHost): void;
  getState(): unknown;
  setState(state: unknown): void;
};

const vscode = acquireVsCodeApi();

// ---------- DOM 引用 ----------

/** 消息流容器（设置路由隐藏面——#chat-main 内三节点之一；Issue #103 后非滚动容器，内容自然高度） */
const messagesWrapEl = document.getElementById("messages") as HTMLElement;
/** 唯一滚动容器（FR-CHAT-09 度量与滚动执行在此层）——Issue #103 统一滚动容器：
 *  #app-shell 承接滚动（原 #messages 内层滚动退役）；距底判定自然含输入区高度
 *  （拉到底 = 输入框完整可见为流末元素），阈值 40px 语义零改动（仅容器锄点迁移）。 */
const shellScrollEl = document.getElementById("app-shell") as HTMLElement;
/** 消息内容列（FR-CHAT-10 ①：与输入区共享同一 960px 居中列；消息追加在此层） */
const messagesEl = document.getElementById("messages-col") as HTMLElement;
const errorsEl = document.getElementById("errors-col") as HTMLElement;
const inputEl = document.getElementById("input") as HTMLTextAreaElement;
const sendBtn = document.getElementById("btn-send") as HTMLButtonElement;
const newBtn = document.getElementById("btn-new") as HTMLButtonElement;
const settingsBtn = document.getElementById("btn-settings") as HTMLButtonElement;
const sessionNameEl = document.getElementById("session-name") as HTMLElement;
// Issue #85：#send-mode 裸 <select> → combobox 触发钮（value 属性承载当前模式，初值 steer =
// 旧 select 首选项默认面；config 载荷/行选中两挂点赋值——FR-CHAT-06 读值面零改动）。
const sendModeEl = document.getElementById("send-mode") as HTMLButtonElement;
/** Issue #85：插话模式自绘弹层与触发钮标签（模板字面在位——chatPanel 写域授权面，#81 先例同族）。 */
const sendModeMenuEl = document.getElementById("send-mode-menu") as HTMLElement;
const sendModeLabelEl = document.getElementById("send-mode-label") as HTMLElement;
// Issue #53 阶段三:粘贴徽标阈值(宿主 config 消息传入;默认 15,0=关闭)
let pasteBadgeThreshold = 15;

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
}
// Issue #53 阶段三:附件 chip 列表(@文件 → 可删 chip;发送时展开为正文文本)
interface AttachChip { text: string; }
const attachChips: AttachChip[] = [];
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
/** Issue #81：模型钮 thinking 次文本（模板字面在位——chatPanel 写域授权面；空 = 不占位）。 */
const modelThinkingEl = document.getElementById("model-selector-thinking") as HTMLElement;
const modelMenuEl = document.getElementById("model-menu") as HTMLElement;

// ---------- Issue #58 批次 A：Composer 交互深化（纯 webview 层） ----------
// chatPanel 模板本批仅 placeholder 写域授权 → 计量表升级与新节点全部在 webview 层手术创建。

const inputShell = document.getElementById("input-shell") as HTMLElement;

// A-③ 上下文计量表：形态链 Issue #58（线性填充条）→ #81（微文本对）→ #98（U-07 角色修正）
// → #109（圆形进度指示器照搬——参考实现 1.3.0 源取证：conic 28×28 圆 / SVG 双 circle
// pathLength=100 同源口径）。线性条 + 常驻微文本对整体退役（数值收进 hover title/信息卡，
// 窄面板净收益：恒 28px 零文本占宽）；数据源 = 既有 usage_info，零协议改动。
// Issue #79：计量表升级可交互展开钮（tabindex + aria-expanded + click/Enter/Space 开合信息卡）。
// Issue #98（U-07）：交互载体 role=button（WAI-ARIA 1.2 meter 为非交互角色、不支持
// aria-expanded；button 支持）——valuenow 族语义保留：valuemin/valuenow/valuemax 挂内层
// 量值元素（#109：role=meter 于 .usage-ring 环本体，量值语义载体不随视觉形态迁移），
// aria-valuetext 全量描述保留在可交互元素（button）上（AT 焦点达钮即宣告全量状态）。
const usageSpan = document.getElementById("usage-line") as HTMLElement;
const usageEl = document.createElement("div");
usageEl.id = "usage-line";
usageEl.className = "usage-line";
usageEl.setAttribute("role", "button"); // Issue #98（U-07）：可展开交互控件挂 button 角色（meter 不支持 aria-expanded）
usageEl.title = usageSpan.title;
usageEl.setAttribute("tabindex", "0"); // Issue #79：键盘可达（Enter/Space 开合 + Esc 收起后焦点归位）
usageEl.setAttribute("aria-expanded", "false"); // Issue #79：卡展开态于计量表（点击展开/收起）
// Issue #109：28×28 SVG 双环（照搬口径）——底环（muted 12%）+ 进度环
// （pathLength="100" stroke-dasharray="100"、stroke-dashoffset = (1-percent)*100、
// rotate(-90) 十二点起点；severity 三档变色走描边色切换，见 usageTier/refreshUsage）。
// SVG 命名空间手工建元（svgIcon 为 path 形 16 视框单源，环为 circle 形独立构造）。
const svgNS = "http://www.w3.org/2000/svg";
const usageRingEl = document.createElementNS(svgNS, "svg");
usageRingEl.setAttribute("class", "usage-ring");
usageRingEl.setAttribute("viewBox", "0 0 16 16");
usageRingEl.setAttribute("width", "28"); // 恒 28px（窄面板零收缩，#109 验收 4）
usageRingEl.setAttribute("height", "28");
usageRingEl.setAttribute("role", "meter"); // Issue #98（U-07）：量值语义归环本体（#109 前挂内层量条）
usageRingEl.setAttribute("aria-valuemin", "0");
usageRingEl.setAttribute("aria-valuemax", "100");
usageRingEl.setAttribute("aria-label", "上下文窗口用量百分比");
const usageRingTrackEl = document.createElementNS(svgNS, "circle");
usageRingTrackEl.setAttribute("class", "usage-ring-track");
usageRingTrackEl.setAttribute("cx", "8");
usageRingTrackEl.setAttribute("cy", "8");
usageRingTrackEl.setAttribute("r", "7");
const usageRingFillEl = document.createElementNS(svgNS, "circle");
usageRingFillEl.setAttribute("class", "usage-ring-fill");
usageRingFillEl.setAttribute("cx", "8");
usageRingFillEl.setAttribute("cy", "8");
usageRingFillEl.setAttribute("r", "7");
usageRingFillEl.setAttribute("pathLength", "100"); // 周长归一 100：dashoffset 即百分比直读
usageRingFillEl.setAttribute("stroke-dasharray", "100");
usageRingFillEl.setAttribute("stroke-dashoffset", "100"); // 构造即空态：零弧（底环满环示无数据）
usageRingFillEl.setAttribute("transform", "rotate(-90 8 8)"); // 起点自三点钟转十二点（参考同源）
usageRingEl.append(usageRingTrackEl, usageRingFillEl);
usageEl.appendChild(usageRingEl);
usageSpan.replaceWith(usageEl);

// Issue #79：用量信息卡（计量表点击展开；#input-bottom 内绝对定位置于行上方——model-menu
// 同口径弹层锚；webview 层手术创建，chatPanel 模板零改动。行式明细（label+value 两列）按数据
// 有无增减，缺省静默不渲染；卡容器 role=dialog，Esc/外点收起 + 焦点归位计量表）。
const usageCardEl = document.createElement("div");
usageCardEl.id = "usage-card";
usageCardEl.className = "usage-card";
usageCardEl.setAttribute("role", "dialog");
usageCardEl.setAttribute("aria-label", "用量明细");
usageCardEl.hidden = true;
document.getElementById("input-bottom")!.appendChild(usageCardEl); // 弹层殿后（绝对定位不参与行内序——model-menu 同口径）

// Issue #79：计量表开合接线（click + Enter/Space 键盘路径；焦点保持计量表——控制件即焦点面）
usageEl.addEventListener("click", () => setUsageCardOpen(!usageCardOpen));
usageEl.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    setUsageCardOpen(!usageCardOpen);
  }
});

// Issue #58 B-⑧ 一键压缩入口（计量表旁按钮形态；webview 层手术创建——批次 A 同口径，chatPanel 模板零改动）。
// 核验结论 = pi RPC compact 支持 → 全功能路径：点击 post request_compact → 宿主桥层手动压缩；
// busy/禁用态由 compaction_start/end 既有事件驱动的 toast 文本联动（与 piBridge 翻译同文契约，单测双面锚定）；
// running 态禁用（pi 侧 compact 会先 abort 当前运行轮，误触即中断）。降级路径（建议新开会话）核验不支持故未启用。
const compactBtn = document.createElement("button");
compactBtn.id = "btn-compact";
compactBtn.type = "button";
compactBtn.title = "压缩上下文（生成前情摘要释放窗口）";
compactBtn.setAttribute("aria-label", "压缩上下文");
compactBtn.innerHTML =
  '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M2.5 4.5h11M2.5 11.5h11" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><path d="M6.3 6.9 8 8.6l1.7-1.7M6.3 9.1 8 7.4l1.7 1.7" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
usageEl.after(compactBtn);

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

// A-⑥ 队列条目行 / A-⑦ 草稿行（输入区上方：#input-col 内、输入壳之前）。
const inputCol = document.getElementById("input-col") as HTMLElement;
const queueRow = document.createElement("div");
queueRow.id = "queue-row";
queueRow.className = "queue-row";
queueRow.hidden = true;
const draftRow = document.createElement("div");
draftRow.id = "draft-row";
draftRow.className = "draft-row";
draftRow.hidden = true;
inputCol.insertBefore(queueRow, inputShell);
inputCol.insertBefore(draftRow, queueRow.nextSibling);

// ---------- 会话头部下拉（Issue #86：#session-sidebar 侧栏退役，导航收敛头部） ----------

/** 会话钮（触发钮）+ 会话面板（弹层）+ 徽标点（侧栏常驻状态点可见性补偿，main.ts 联动计数入 aria-label）。 */
const sessionsBtnEl = document.getElementById("btn-sessions") as HTMLButtonElement;
const sessionsMenuEl = document.getElementById("sessions-menu") as HTMLElement;
const sessionBadgeEl = document.getElementById("session-badge") as HTMLElement;

/** 上帧快照（完成未读差分基准；首帧基线不整列标未读）。 */
let lastSessionsFrame: Map<string, number> | null = null;
/** 已知未读会话 id 集（点击切换即清除；宿主新帧不携带未读域，本地维护）。 */
const unreadSessionIds = new Set<string>();
let activeSessionId: string | null = null;

// ---------- 状态 ----------

const messageViews = new Map<string, MessageView>();
const streamingViews = new Map<string, MessageView>();
let runState: RunState = "idle";
/** Issue #77 合并单钮双态：停止在途（已 post abort、等待 run_state 回置）——在途 disabled
 * +「正在停止…」；回非运行态/新轮 starting 归零（失败恢复；#58 A-⑤ 停止钮同口径迁移）。 */
let stopAbortInFlight = false;
let lastAtTrigger = 0;
/** 当前模型名（FR-MOD-01③ 底部选择器展示与当前项标记） */
let currentModel = "";
/** 当前 thinking 等级（A-④ 状态行分段重组需要，与 currentModel 同源同寿命） */
let currentThinkingLevel = "";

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

/** A-⑦ 草稿：搁置的输入内容（文本 + chip 附件/粘贴原文），恢复时两两交换零丢失。 */
interface DraftEntry {
  id: string;
  text: string;
  chips: string[];
}
const drafts: DraftEntry[] = [];
let draftSeq = 0;
/** 草稿上限（Issue #58 批次 A 定值；超限拒绝新搁置，不静默丢弃） */
const DRAFTS_MAX = 20;

/** A-④ 生成速度：usage_info 相邻样本差值（tokens/秒）实测。null = 无增量不展示（不闪 0）。 */
let lastUsageSample: { tokens: number; at: number } | null = null;
let liveSpeed: number | null = null;
/** 完成定格「上轮 N tok/s」（settled 后保留至被下一轮新测量替换）。
 *  Issue #107：状态行载体退役后定格段唯一消费面 = #79 信息卡「上轮速度」行（renderUsageCard）
 *  ——hover title 只附实时段（running + liveSpeed 非空），idle 后不留段。 */
let frozenSpeed: number | null = null;

/** Issue #79：最近一条助手消息全量 Usage 明细（usage_info.usage 携带；null = 无四维快照）。 */
let lastUsageBreakdown: UsageBreakdown | null = null;
/** Issue #79：信息卡展开态（计量表点击展开 / 外点/Esc 收起；默认收起）。 */
let usageCardOpen = false;
/** FR-MOD-04 既有两字段镜像（#79 卡标题/明细与 #81 title 聚合的本地消费面）。 */
let lastUsageTokens: number | null = null;
let lastUsageContextWindow: number | null = null;

/** C-⑩ shell 变身态（输入以 ! 开头 = 在位；refreshShellMode 单源切换）。 */
let shellMode = false;

/** A-① idle 占位符：! 直通 shell 提示行（C-⑩ 已落地 → 实际提示，不再「（规划中）」；与 chatPanel 模板同文）。 */
const IDLE_PLACEHOLDER = "输入消息…（Enter 发送 / Shift+Enter 换行；输入 @ 引用文件、/ 呼出命令、! shell 直通）";

// ---------- Issue #58 批次 C：! Shell 直通（textarea 变身 + 宿主执行通道 + 标记块） ----------

/** shell 模式占位符（变身态 placeholder，切 shell 语义）。 */
const SHELL_PLACEHOLDER = "输入 shell 命令…（Enter 在工作区执行；删掉行首 ! 退出 shell 模式）";
/** 标记块定界符（Issue #58 C-⑩ spec 字面）：随下一条消息附加的 shell 输出块。 */
const SHELL_MARKER_BEGIN = "--- sdysyhj-shell-output ---";
const SHELL_MARKER_END = SHELL_MARKER_BEGIN;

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
  inputEl.placeholder = active
    ? SHELL_PLACEHOLDER
    : isRunning()
      ? `运行中：输入消息以 ${sendModeEl.value === "followUp" ? "follow-up" : "steer"} 方式插话…（Enter 发送）`
      : IDLE_PLACEHOLDER;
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
  messagesEl.appendChild(card);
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

// Issue #58 B-⑧：压缩在途本地标志（busy 态单源）。驱动源 = compaction_start/end 事件翻译的
// toast 文本（宿主零新增协议事件 → webview 侧在 toast 接入点同文联动，双面同源收敛）。
let compactionInFlight = false;

/** B-⑧ 压缩钮态收敛单源：busy（压缩中…）/ running（禁用：pi compact 先 abort 当前运行）/ 常态。 */
function refreshCompactBtn(): void {
  if (compactionInFlight) {
    compactBtn.disabled = true;
    compactBtn.title = "上下文压缩中…";
    compactBtn.setAttribute("aria-label", "上下文压缩中");
    compactBtn.classList.add("compacting");
  } else if (isRunning()) {
    compactBtn.disabled = true;
    compactBtn.title = "运行中不可压缩（会中断本轮，结束后再试）";
    compactBtn.setAttribute("aria-label", "压缩上下文（运行中不可用）");
    compactBtn.classList.remove("compacting");
  } else {
    compactBtn.disabled = false;
    compactBtn.title = "压缩上下文（生成前情摘要释放窗口）";
    compactBtn.setAttribute("aria-label", "压缩上下文");
    compactBtn.classList.remove("compacting");
  }
}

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

/** 消息追加/增量渲染后的统一滚动决策：跟随则保持“在底部”，
 * 打断则不推动滚动位置（scrollTop 保持用户所选，②）。 */
function applyFollowScroll(): void {
  if (follow.shouldAutoScroll()) scrollMessagesToBottom();
}

// 增量渲染点 = 消息区 DOM 实际变化点（增量合并渲染：正文按 buffer 尺寸分档——小 buffer rAF
// 按帧合批、大 buffer（> 8KB）80ms setTimeout 节流（R-37/Issue #39）；thinking 恒 rAF 合批）。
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

function showToast(text: string): void {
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
  text.appendChild(document.createTextNode(`${detail} 当前显示可能为陈旧状态。`));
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

// Issue #107：状态行整行退役——STATE_TEXT 拼段面与 refreshStatusLine() 随 #status-line DOM
// 全删（idle 态「空闲」占行噪音退役）；运行态由发送钮双态（#77）承载，实时 tok/s 并入
// 用量指示 hover title（usageTitleText 聚合段）。宿主侧 VS Code 状态栏（extension.ts
// refreshStatusBar）不在本退役面——webview 内头部状态行唯一载体退役。

function refreshHeader(model: string, thinkingLevel: string, sessionName: string): void {
  sessionNameEl.textContent = sessionName || "未命名会话";
  // FR-MOD-01③/FR-MOD-03：底部内联选择器常显当前模型（Issue #104 后模型展示唯一常驻位），与命令面板入口同步
  currentModel = model;
  currentThinkingLevel = thinkingLevel;
  modelNameEl.textContent = model || "(未设置模型)";
  // Issue #81：模型钮 thinking 次文本（model_info 既有数据零新增协议；空/off = 空次文本不占位）
  modelThinkingEl.textContent = thinkingLevel && thinkingLevel !== "off" ? `· ${thinkingLevel}` : "";
  // Issue #104：状态行拼段退役——refreshHeader（model_info 双写点）不再重聚状态行，
  // 按钮消费保持（模型名/thinking 唯一常驻位 = 底部模型钮）；运行态/速度消费在
  // setRunState/usage_info 路径不变。
  // Issue #81：计量表 title 会话名行随 model_info 联动重聚（三行聚合单源）
  usageEl.title = usageTitleText(lastUsageTokens);
}

/** A-④ 生成速度文本：<10 一位小数（"8.3"），≥10 取整（"43"）。 */
function formatSpeed(v: number): string {
  return v < 10 ? v.toFixed(1) : String(Math.round(v));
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
  if (state === "starting") {
    // A-④：新一轮速度基线重置（定格值保留至被新测量替换）
    lastUsageSample = null;
    liveSpeed = null;
  }
  if (wasRunning && !running) {
    // A-④ 完成定格「上轮 N tok/s」：定格 = 本轮最后实测（无测量轮 → null → 无段，不杜撰）
    frozenSpeed = liveSpeed;
    liveSpeed = null;
  }
  // A-②：模型按钮运行中 wait 态（仅样式：cursor:wait + opacity .62；点击行为不变）
  modelBtn.classList.toggle("running", running);
  // Issue #58 B-⑨：运行中菜单整体 wait 态（仅样式，A-② 同口径——点击路由不动，切模型仍走既有 set_model）
  modelMenuEl.classList.toggle("running", running);
  // Issue #80：运行态翻转联动在开菜单的行锁定态（就地更新 aria-disabled/视觉 62%——不重渲染防
  // 搜索框焦点丢失；行构建时同源挂锁，此处覆盖开菜单后状态翻转的滞后面）
  if (!modelMenuEl.hidden) applyModelMenuLockState(running);
  // Issue #79：卡在开时运行态翻转重聚（「上轮速度」定格行即时收敛——卡内容快照重建）
  if (usageCardOpen) renderUsageCard();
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
  usageEl.title = usageTitleText(lastUsageTokens);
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
  sendBtn.classList.toggle("running", running); // 双态单源：盘色/图标/呼吸随类切换（CSS 域）
  if (running) {
    sendBtn.disabled = stopAbortInFlight; // 停止恒态：仅在途禁用（空输入不影响可停止性）
    const label = stopAbortInFlight ? "正在停止…" : "停止";
    sendBtn.setAttribute("aria-label", label);
    sendBtn.title = label;
  } else {
    sendBtn.disabled = nothingToCompose; // Issue #92：并入 chip 面（与 asideBtn 单源）
    sendBtn.setAttribute("aria-label", "发送");
    sendBtn.title = "发送";
  }
  // A-⑦：搁置钮可用性 = 输入框或 chip 行有内容（空输入无物可搁；#92 共源判据同读）
  asideBtn.disabled = nothingToCompose;
}

/** Issue #48：textarea 自动增高——JS 只测内容高（scrollHeight），
 * 行数收口（min 2 行 / 上限 ~8 行内滚动）由 #input 的 CSS min/max-height 承担。 */
function autoGrowInput(): void {
  inputEl.style.height = "auto";
  const contentHeight = inputEl.scrollHeight;
  if (contentHeight > 0) inputEl.style.height = `${contentHeight}px`;
}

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
  const chipPrefix = attachChips.length > 0 ? attachChips.map((c) => c.text).join(" ") + "\n" : "";
  // Issue #58 C-⑩：待发送 shell 输出以标记块前缀附加（@文件引用同机制——正文文本组帧，发送后清除）
  const shellPayload = composeShellMarkerBlocks();
  const fullText = chipPrefix + (shellPayload ? shellPayload + "\n\n" : "") + text;
  if (fullText.trim().length === 0) return;
  // A-⑥：running 态 follow-up 插话即时入列本地状态（本轮结束后投递；steer 即发不占列）
  if (isRunning() && sendModeEl.value === "followUp") {
    enqueueQueued(fullText);
    clearComposerAfterSend();
    return;
  }
  post({ kind: "prompt", text: fullText, mode: isRunning() ? (sendModeEl.value as "steer" | "followUp") : "auto" });
  clearComposerAfterSend();
}

/** 发送/入列后统一清空输入面（正文 + 附件 chip + 高度复位 + 钮态刷新）。 */
function clearComposerAfterSend(): void {
  attachChips.length = 0;
  renderAttChips();
  inputEl.value = "";
  autoGrowInput();
  refreshShellMode();
  refreshSendEnabled();
}

/**
 * C-⑩ shell 命令执行：去 ! 前缀 → post run_shell（宿主 child_process 工作区直跑）。
 * 空命令零派发；执行不消耗待发送输出条目（标记块随下一条普通消息附加，与执行独立）。
 */
function sendShellCommand(): void {
  const command = inputEl.value.slice(1).trim();
  if (command.length === 0) return; // 仅 ! 无命令：零派发（placeholder 保持教学）
  post({ kind: "run_shell", command, includeInContext: shellIncludeInContext });
  shellFeatureUsed = true;
  inputEl.value = "";
  refreshShellMode();
  autoGrowInput();
  refreshSendEnabled();
}

// ---------- Issue #58 批次 A：队列状态机（A-⑥） + 草稿搁置（A-⑦） + 计量表（A-③） + 生成速度（A-④） ----------

/** 文本单行摘要（chip 形态展示）：首行 + 超长截断。 */
function summarizeText(text: string, max = 24): string {
  const line = text.split("\n")[0] ?? "";
  return line.length > max ? `${line.slice(0, max)}…` : line;
}

/** token 缩写（format.ts 同口径：k/M 一位小数去尾 0；本地副本——format.ts 不在本批写域）。 */
function compactTokenCount(n: number): string {
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
}

function persistComposerState(): void {
  vscode.setState({
    queue: queuedMessages.map((e) => ({ id: e.id, text: e.text, sent: e.sent })),
    drafts: drafts.map((d) => ({ id: d.id, text: d.text, chips: [...d.chips] })),
  });
}

function enqueueQueued(text: string): void {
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
function drainQueuedMessages(): void {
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
function dequeueByUserEcho(text: string): void {
  const idx = queuedMessages.findIndex((e) => e.sent && e.text === text);
  if (idx < 0) return;
  queuedMessages.splice(idx, 1);
  renderQueueRow();
  persistComposerState();
}

function moveQueueEntry(index: number, delta: number): void {
  const target = index + delta;
  if (target < 0 || target >= queuedMessages.length) return;
  const [entry] = queuedMessages.splice(index, 1);
  queuedMessages.splice(target, 0, entry);
  renderQueueRow();
  persistComposerState();
}

function removeQueueEntry(index: number): void {
  if (index < 0 || index >= queuedMessages.length) return;
  queuedMessages.splice(index, 1);
  renderQueueRow();
  persistComposerState();
}

/** 转 steer 单发：未投递条目立即单发（running 态以 steer 即发；idle 态经宿主 idle 分支
 * 成新 run）并出列。已投递条目不允许改道（pi 队列无单条撤销通道，重发必双份——幂等拒绝）。 */
function sendQueuedAsSteer(index: number): void {
  const entry = queuedMessages[index];
  if (!entry || entry.sent) return;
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

function renderQueueRow(): void {
  queueRow.innerHTML = "";
  if (queuedMessages.length === 0) {
    queueRow.hidden = true;
    return;
  }
  queueRow.hidden = false;
  const label = document.createElement("span");
  label.className = "queue-row-label";
  label.textContent = `排队 ${queuedMessages.length} 条 · 本轮结束后投递`;
  queueRow.appendChild(label);
  queuedMessages.forEach((entry, i) => queueRow.appendChild(buildQueueItem(entry, i)));
}

// ---------- A-⑦ 草稿搁置 ----------

function setAsideDraft(): void {
  const text = inputEl.value;
  if (text.trim().length === 0 && attachChips.length === 0) return; // 无物可搁
  if (drafts.length >= DRAFTS_MAX) {
    showToast(`草稿已达上限 ${DRAFTS_MAX} 份，请先恢复或删除部分草稿`); // 不静默丢弃
    return;
  }
  drafts.push({ id: `d${++draftSeq}`, text, chips: attachChips.map((c) => c.text) });
  clearComposerAfterSend(); // 清空输入框（含 chip 附件与粘贴原文承载）
  renderDraftRow();
  persistComposerState();
}

/** 恢复 = 两两交换零丢失：草稿进输入框，当前输入内容（文本 + chip）原样转为新草稿。 */
function restoreDraft(index: number): void {
  const draft = drafts[index];
  if (!draft) return;
  const currentText = inputEl.value;
  const currentChips = attachChips.map((c) => c.text);
  drafts.splice(index, 1);
  if (currentText.trim().length > 0 || currentChips.length > 0) {
    // 交换不超上限：splice 已腾出一条位置，再 push 恒 ≤ DRAFTS_MAX
    drafts.push({ id: `d${++draftSeq}`, text: currentText, chips: currentChips });
  }
  attachChips.length = 0;
  for (const chipText of draft.chips) attachChips.push({ text: chipText });
  renderAttChips();
  inputEl.value = draft.text;
  autoGrowInput();
  refreshShellMode();
  refreshSendEnabled();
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

function renderDraftRow(): void {
  draftRow.innerHTML = "";
  if (drafts.length === 0) {
    draftRow.hidden = true;
    return;
  }
  draftRow.hidden = false;
  const label = document.createElement("span");
  label.className = "draft-row-label";
  label.textContent = `${drafts.length} 份草稿`;
  draftRow.appendChild(label);
  drafts.forEach((draft, i) => draftRow.appendChild(buildDraftItem(draft, i)));
}

// ---------- A-③ 上下文计量表（usage_info 数据源；Issue #79 卡 + #81 微文本重排） ----------

/** 进度环三档变色（#109 描边色切换，severity 语义沿用 A-③）：<75 --sd-accent / ≥75 --sd-warning / ≥90 --sd-error。 */
function usageTier(percent: number): string {
  if (percent >= 90) return "usage-ring-fill usage-tier-error";
  if (percent >= 75) return "usage-ring-fill usage-tier-warn";
  return "usage-ring-fill";
}

/** Issue #81：计量表 hover 三行聚合 title（当前模型 / thinking / 会话名——model_info/session_name
 *  既有状态数据聚合，零协议新增）。refreshHeader / session_name 到达即重聚（单一聚合函数单源）。
 *  Issue #107：状态行退役后实时 tok/s 承接入此（追加段，running + liveSpeed 非空才附——
 *  无测量不附段不闪 0；idle 后不留段）。Issue #109：常驻文本退役后数值面唯一即时可视口之一
 *  （另一口 = #79 信息卡）；空态首行 = 「暂无用量数据」（不闪 0 不杜撰）。 */
function usageTitleText(totalTokens: number | null): string {
  const tokensLine =
    totalTokens === null
      ? "上下文用量：暂无用量数据（当前会话尚无助手消息）"
      : `上下文用量：最近一条助手消息 ${totalTokens.toLocaleString()} tokens`;
  const lines = [
    tokensLine,
    `当前模型：${currentModel || "(未设置)"} · thinking ${currentThinkingLevel || "—"}`,
    `会话：${sessionNameEl.textContent || "未命名会话"}`,
  ];
  if (isRunning() && liveSpeed !== null) lines.push(`生成速度：${formatSpeed(liveSpeed)} tok/s`);
  return lines.join("\n");
}

/** Issue #79：缓存命中率（cacheRead/(input+cacheRead+cacheWrite)；仅分母 >0 时渲染）。 */
function cacheHitPercent(u: UsageBreakdown): number | null {
  const denom = u.input + u.cacheRead + u.cacheWrite;
  if (denom <= 0) return null;
  return Math.round((u.cacheRead / denom) * 100);
}

/** Issue #79：信息卡明细行渲染（label + value 两列；缺省静默不渲染——不闪 0 不占位）。 */
function buildUsageDetailRow(label: string, value: string): HTMLDivElement {
  const row = document.createElement("div");
  row.className = "usage-detail-row";
  const l = document.createElement("span");
  l.className = "usage-detail-label";
  l.textContent = label;
  const v = document.createElement("span");
  v.className = "usage-detail-value";
  v.textContent = value;
  row.append(l, v);
  return row;
}

/** Issue #79：信息卡重建（每次 usage_info 到达全量重建——明细行按数据有无增减，快照重建确定性高）。 */
function renderUsageCard(): void {
  usageCardEl.innerHTML = "";
  const title = document.createElement("div");
  title.className = "usage-card-title";
  title.textContent =
    lastUsageTokens === null
      ? "上下文用量：当前会话尚无助手消息"
      : `已用 ${compactTokenCount(lastUsageTokens)} / ${lastUsageContextWindow !== null ? compactTokenCount(lastUsageContextWindow) : "未知窗口"}`;
  usageCardEl.appendChild(title);
  const u = lastUsageBreakdown;
  if (u === null) {
    const note = document.createElement("div");
    note.className = "usage-detail-row";
    note.textContent = "本条消息无明细（旧 pi 未上报四维用量）";
    usageCardEl.appendChild(note);
    return;
  }
  usageCardEl.appendChild(buildUsageDetailRow("输入 / 输出", `${compactTokenCount(u.input)} / ${compactTokenCount(u.output)}`));
  if (u.cacheRead > 0 || u.cacheWrite > 0) {
    usageCardEl.appendChild(buildUsageDetailRow("缓存读取 / 写入", `${compactTokenCount(u.cacheRead)} / ${compactTokenCount(u.cacheWrite)}`));
  }
  const hit = cacheHitPercent(u);
  if (hit !== null) usageCardEl.appendChild(buildUsageDetailRow("缓存命中率", `${hit}%`));
  if (typeof u.costTotal === "number") {
    usageCardEl.appendChild(buildUsageDetailRow("费用", `$${u.costTotal.toFixed(4)}`));
  }
  if (frozenSpeed !== null || liveSpeed !== null) {
    const speed = isRunning() ? liveSpeed : frozenSpeed;
    if (speed !== null) usageCardEl.appendChild(buildUsageDetailRow("上轮速度", `${formatSpeed(speed)} tok/s`));
  }
}

/** Issue #79：卡展开收起单源（aria-expanded 于计量表 + 卡 hidden 切换）。
 *  展开即重聚（renderUsageCard）——开卡时内容恒新（快照重建，置底快照语义与双 A-③/④ 同源）。 */
function setUsageCardOpen(open: boolean): void {
  usageCardOpen = open;
  if (open) renderUsageCard();
  usageCardEl.hidden = !open;
  usageEl.setAttribute("aria-expanded", open ? "true" : "false");
}

/** Issue #79：卡外点击收起（全局 click 接线；卡内/计量表内点击不收）。 */
function handleUsageCardDismiss(target: EventTarget | null): void {
  if (!usageCardOpen) return;
  if (target instanceof Node && (usageCardEl.contains(target) || usageEl.contains(target))) return;
  setUsageCardOpen(false);
}

function refreshUsage(totalTokens: number | null, contextWindow: number | null): void {
  // Issue #109：常驻微文本对退役（可见文本面 = 环形进度弧；数值收进 hover title +
  // aria-valuetext + #79 信息卡三口）。空态 = 底环 muted 满环零进度弧（不闪 0 不杜撰）。
  const tokensKnown = totalTokens !== null && typeof totalTokens === "number";
  const windowKnown = contextWindow !== null && typeof contextWindow === "number" && contextWindow > 0;
  if (!tokensKnown || !windowKnown) {
    usageEl.removeAttribute("aria-valuetext");
    usageRingEl.removeAttribute("aria-valuenow"); // 空数据态不杜擒值（不闪 0）
    usageRingFillEl.setAttribute("class", "usage-ring-fill");
    usageRingFillEl.setAttribute("stroke-dashoffset", "100"); // (1-0)*100 → 零弧：底环满环即空态语义
    usageEl.title = usageTitleText(totalTokens);
    return;
  }
  const percent = Math.round((totalTokens / contextWindow) * 100);
  const remaining = Math.max(0, contextWindow - totalTokens);
  const remainingText = `剩 ${compactTokenCount(remaining)}`;
  usageRingEl.setAttribute("aria-valuenow", String(percent)); // Issue #98（U-07）：量值语义归环本体（#109 形态迁移）
  // Issue #81：余量/百分比收敛入 aria-valuetext（无障碍面保留全量描述；#109 可见文本退役后唯一全量文本口）
  // Issue #98：aria-valuetext 保留在可交互元素（button）上——AT 焦点达钮即宣告全量状态
  usageEl.setAttribute("aria-valuetext", `${formatContextUsage(totalTokens, contextWindow)} · ${remainingText}`);
  usageRingFillEl.setAttribute("class", usageTier(percent));
  // Issue #109 dashoffset 计算式：(1-percent)*100 ≡ 100-percent（percent 为整数百分比；
  // 裁 0..100——超窗用量弧满环不外溢）
  usageRingFillEl.setAttribute("stroke-dashoffset", String(100 - Math.min(100, Math.max(0, percent))));
  // Issue #81/#107：hover title 三行聚合（tokens / 模型+thinking / 会话名 [+ 实时 tok/s]）
  usageEl.title = usageTitleText(totalTokens);
}

// ---------- A-④ 生成速度（usage_info 相邻样本差值算 tok/s，webview 侧零协议改动） ----------

function handleUsageInfo(totalTokens: number | null, contextWindow: number | null, usage: UsageBreakdown | undefined): void {
  lastUsageTokens = totalTokens;
  lastUsageContextWindow = contextWindow;
  // Issue #79：全量明细镜像（信息卡渲染面；undefined → null 归一——旧宿主无明细零渲染）
  lastUsageBreakdown = usage ?? null;
  refreshUsage(totalTokens, contextWindow);
  renderUsageCard();
  if (!isRunning() || totalTokens === null) return;
  const now = Date.now();
  if (lastUsageSample !== null && totalTokens > lastUsageSample.tokens) {
    const elapsedSec = (now - lastUsageSample.at) / 1000;
    // 无增量（≤0）静默保持原显示，不闪 0；时钟同拍（elapsed≤0）不更新
    if (elapsedSec > 0) liveSpeed = (totalTokens - lastUsageSample.tokens) / elapsedSec;
  }
  lastUsageSample = { tokens: totalTokens, at: now };
  // Issue #107：状态行退役后 tok/s 段随用量 title 重聚（liveSpeed 已更新——段值取当拍实测；
  // refreshUsage 先行重聚的是旧值，此处覆盖为当拍值）。
  usageEl.title = usageTitleText(totalTokens);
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
  refreshSendEnabled(); // A-⑦：粘贴承载入 chip 行后搁置钮可用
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
// Issue #58 B-⑧：一键压缩点击（宿主 #46 守卫吞并在途重复；webview 侧 disabled 兑底幂等）
compactBtn.addEventListener("click", () => {
  if (compactBtn.disabled) return;
  post({ kind: "request_compact" });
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
  sendModeMenuEl.hidden = true;
  sendModeMenuEl.innerHTML = "";
  sendModeEl.setAttribute("aria-expanded", "false");
  sendModeMenu.close();
}

/** 行渲染（开菜单/高亮移动全量重建——两行零性能面；model-menu renderModelMenu 同构）。 */
function renderSendModeMenu(): void {
  sendModeMenuEl.innerHTML = "";
  for (const mode of SEND_MODES) {
    const option = document.createElement("button");
    option.type = "button";
    const isCurrent = sendModeEl.value === mode;
    const isHighlighted = sendModeMenu.highlightedItem?.name === mode;
    option.className = `send-mode-item${isHighlighted ? " send-mode-item-active" : ""}`;
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", isCurrent ? "true" : "false");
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
    desc.textContent = mode === "followUp" ? "本轮结束后作为下一条消息处理" : "运行中插话，本轮立即送达";
    option.appendChild(desc);
    option.addEventListener("click", () => selectSendMode(mode));
    sendModeMenuEl.appendChild(option);
  }
}

function openSendModeMenu(): void {
  sendModeMenuEl.hidden = false;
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
    if (event.key === "Escape") {
      event.preventDefault();
      fileMenu.close();
      renderFileMenu();
      return;
    }
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      const picked = fileMenu.highlightedItem;
      const node = picked ? fileMenuNodes.find((n) => fileMenuEntryName(n) === picked.name) : undefined;
      if (node) {
        event.preventDefault();
        selectFileMenuItem(node);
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
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    sendInput();
  }
});

inputEl.addEventListener("input", () => {
  // Issue #48：自动增高（内容高驱动）+ 空输入禁用态刷新（对齐 Enter 语义）
  autoGrowInput();
  // Issue #58 C-⑩：! 前缀触发/退出 shell 变身（类切换 + 高亮同步 + placeholder）
  refreshShellMode();
  refreshSendEnabled();
  // `/` 命令补全菜单（FR-CMD-03 ②）：随输入实时过滤
  updateCommandMenu(inputEl.value);
  // Issue #76：@ 行内补全弹层（#file-menu；原「@ 触发 → insert_file_ref → 宿主
  // QuickPick 跳出」整链退役）。触发既有判别不变（@ 前字符行首/空白 + 1000ms 防抖 +
  // C-⑩ shell 模式抑制）；载体 = 渐进过滤（mentionWord 实时本地重算，首帧全量一次拉取）。
  updateFileMenu();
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

/** 菜单渲染节点：分组文件项（label = 打开/工作区）或目录子项（尾 / 浏览态）。 */
type FileMenuNode = { type: "group"; label: string; entry: FileEntry } | { type: "dir"; path: string };

/** file_list 双组快照（宿主首帧一次拉取 + visibleTextEditors 变更增量重推共源缓存）。 */
let fileOpenList: FileEntry[] = [];
let fileWorkspaceList: FileEntry[] = [];
/** 文件列表是否已请求（首帧全量一次拉取——file_list_request 恰发一次，渐进过滤本地承担）。 */
let fileListRequested = false;
/** 当前 mentionWord（光标前最近有效 @ token；null = 无 token，菜单隐藏）。 */
let mentionWord: string | null = null;
/** 当前菜单节点序列（与 CommandMenuState 条目同序对齐；高亮回查键 = 条目 name）。 */
let fileMenuNodes: FileMenuNode[] = [];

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

/** 菜单条目 name（选中插入文本；目录项 = 尾 / 路径，文件项 = 相对路径——高亮回查键）。 */
function fileMenuEntryName(node: FileMenuNode): string {
  return node.type === "dir" ? node.path : node.entry.path;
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
 * 分组帧节点（渐进过滤态）：「打开」组置顶 +「工作区」组随后（首帧分组序）；重复 path
 * 只留首组（open ⊆ workspace 重叠去重）；组内评分降序、同分路径短者优先（稳定展示序）。
 */
function buildGroupNodes(query: string): FileMenuNode[] {
  const seen = new Set<string>();
  const nodes: FileMenuNode[] = [];
  const pushGroup = (label: string, entries: FileEntry[]): void => {
    const scored = entries
      .map((entry) => ({ entry, score: fuzzyScoreFile(entry.path, query) }))
      .filter((s) => s.score > 0 && !seen.has(s.entry.path))
      .sort((a, b) => b.score - a.score || a.entry.path.length - b.entry.path.length);
    for (const s of scored) {
      seen.add(s.entry.path);
      nodes.push({ type: "group", label, entry: s.entry });
    }
  };
  pushGroup("打开", fileOpenList);
  pushGroup("工作区", fileWorkspaceList);
  return nodes;
}

/** 当前菜单节点序列（mentionWord 驱动：含 / = 目录浏览态；纯词 = 分组渐进过滤态）。 */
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
    fileMenu.close();
    renderFileMenu();
    return;
  }
  const pos = inputEl.selectionStart ?? 0;
  const value = inputEl.value;
  const word = extractMentionWord(value, pos);
  if (word === null) {
    mentionWord = null;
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

/** 菜单 DOM 重渲染（cmd-menu 全量重建同构；分组标签 = .model-group-label 既有类复用）。 */
function renderFileMenu(): void {
  fileMenuEl.innerHTML = "";
  if (!fileMenu.isOpen) {
    fileMenuEl.hidden = true;
    return;
  }
  const highlightedName = fileMenu.highlightedItem?.name ?? null;
  let lastLabel = "";
  for (const node of fileMenuNodes) {
    if (node.type === "group" && node.label !== lastLabel) {
      lastLabel = node.label;
      const group = document.createElement("div");
      group.className = "model-group-label";
      group.textContent = node.label;
      fileMenuEl.appendChild(group);
    }
    const path = fileMenuEntryName(node);
    const option = document.createElement("button");
    option.type = "button";
    const active = path === highlightedName;
    option.className = active ? "cmd-item cmd-item-active" : "cmd-item";
    option.setAttribute("role", "option");
    if (active) option.setAttribute("aria-selected", "true");
    const name = document.createElement("span");
    name.className = "cmd-name";
    name.textContent =
      node.type === "dir" ? `${path.slice(0, -1).split("/").pop() ?? path}/` : (path.split("/").pop() ?? path);
    option.appendChild(name);
    const desc = document.createElement("span");
    desc.className = "cmd-desc";
    desc.textContent = path;
    option.appendChild(desc);
    option.title = path;
    // mousedown（先于 blur）+ preventDefault：保持焦点在输入框，等效键盘选中（cmd-menu 同构）
    option.addEventListener("mousedown", (event) => {
      event.preventDefault();
      selectFileMenuItem(node);
    });
    fileMenuEl.appendChild(option);
  }
  fileMenuEl.hidden = false;
}

/**
 * 选中插入（@token 整段替换，行内引用单载体）：文件项 → token 替换为
 * `@` + 相对路径 + 空格（光标归位尾后，与既有插入终态同形）；目录项 → token 替换为
 * `@` + 目录路径（尾 /，不闭合——续浏览态）。选中后经 updateFileMenu 自源重算
 * （文件项 token 闭合 → 菜单关；目录项 → 子项列取）。
 * Issue #93（U-02）：行内替换后不再 addAttachChip——sendInput chipPrefix 会把同串再拼
 * 一份（2N 行双载）。@ 选中正文即为载体，与粘贴展开先例（展开 = 原文回输入框 + 撤 chip）
 * 同构单载体；chip 通道保留给无光标语语境（拖放 file_ref(source:"drop")/粘贴折叠/草稿恢复）。
 */
function selectFileMenuItem(node: FileMenuNode): void {
  const value = inputEl.value;
  const cursor = inputEl.selectionStart ?? value.length;
  const at = value.slice(0, cursor).lastIndexOf("@");
  if (at < 0 || mentionWord === null) {
    renderFileMenu();
    return;
  }
  const insertText = fileMenuEntryName(node);
  const closing = node.type === "group" ? " " : ""; // 文件项闭合空格；目录项续浏览不闭合
  // 替换面 = 追踪 token 整段 [at, at+1+word)（光标漂移兑底：点击重定位不改 token 追踪面）
  const tokenEnd = Math.min(at + 1 + mentionWord.length, value.length);
  inputEl.value = value.slice(0, at) + "@" + insertText + closing + value.slice(tokenEnd);
  inputEl.selectionStart = inputEl.selectionEnd = at + 1 + insertText.length + closing.length;
  // Issue #93（U-02）：行内引用单载体——不加 chip（chipPrefix 同串双载修复；裁决注记见
  // docs/tasks/TASK-054-batchA-behavior.md §1，方向 a）
  refreshShellMode(); // 程序化改值同源刷新变身态（insertAtCursor 同口径）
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
function renderAttChips(): void {
  attChipRow.innerHTML = "";
  if (attachChips.length === 0) {
    attChipRow.hidden = true;
  } else {
    attChipRow.hidden = false;
    attachChips.forEach((chip, i) => {
      const el = document.createElement("span");
      el.className = "att-chip";
      const label = document.createElement("span");
      label.className = "att-chip-label"; // A-⑦：恢复自草稿的长粘贴原文以 ellipsis 收口
      label.title = chip.text;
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
  refreshShellMode(); // C-⑩：程序化改值同源刷新变身态（input 事件不派发的编程路径）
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

// ---------- 底部内联模型选择器（FR-MOD-01③/FR-MOD-03；#58 B-⑨ 搜索 + pin） ----------

let modelsCache: ModelSummary[] | null = null;
/** Issue #58 B-⑨ 预置 pin（宿主 config 载荷下发，「provider/modelId」数组；旧 host 缺省 = 空 = 无置顶分组）。 */
let pinnedModels: string[] = [];
/** B-⑨ 菜单内搜索过滤词（即时过滤 modelsCache；空 = 全量）。 */
let modelSearchText = "";

/** Issue #97（U-06）：model-menu 键盘协议状态机——cmd-menu/file-menu 同源 CommandMenuState
 *  第三实例（↑/↓ 环绕导航 + 高亮位语义单源复用，pinned-query 契约 = 恒 "/" 空过滤 + 层前置过滤）。
 *  开合面仍由 modelMenuEl.hidden 承载（模型菜单含「加载中/无匹配」注记开态，可见性语义与
 *  输入框前缀菜单不同，不与状态机 isOpen 绑定）。 */
const modelMenu = new CommandMenuState();

function closeModelMenu(): void {
  modelMenuEl.hidden = true;
  modelMenuEl.innerHTML = "";
  modelSearchText = ""; // 关闭即复位（下次打开全新过滤面）
  modelMenu.close(); // Issue #97：键盘态随关复位（高亮清零——highlightedItem 关态恒 null）
}

/** Issue #97（U-06）：键盘导航面同步（file-menu syncFileMenuEntries 同构）：空集复位归零
 *  高亮后重估（过滤/数据刷新后高亮重置首项——cmd-menu ③ 同构口径）；行 name = 「provider/id」
 *  与 buildItem 行 label 同源。开菜单 / 搜索过滤 / models_list 晚到三挂点同调。 */
function syncModelMenuEntries(): void {
  modelMenu.onInput("/");
  modelMenu.setCommands([]);
  const filtered = modelsCache === null ? [] : filterModels(modelsCache);
  modelMenu.setCommands(filtered.map((model) => ({ name: `${model.provider}/${model.id}` })));
}

/** Issue #97（U-06）：重渲染后搜索框焦点保持（B-⑨ 既有口径提取单源：重建节点重聚焦 +
 *  光标归位尾部——键盘导航/过滤重渲染后键盘链不断链）。 */
function refocusModelMenuSearch(): void {
  const fresh = document.getElementById("model-search") as HTMLInputElement | null;
  if (fresh) {
    fresh.focus();
    fresh.setSelectionRange(fresh.value.length, fresh.value.length);
  }
}

/** Issue #97（U-06）：模型行选中单源（click 与键盘 Enter 同路径）——#80 运行态守卫原样
 *  保留（toast + set_model 零派发 + 菜单不关，「可看不可选」双通道同判）；idle 派发
 *  set_model（B-⑨ 通道零改动）+ 关菜单。 */
function selectModelItem(model: ModelSummary): void {
  if (isRunning()) {
    showToast("运行中不可切换模型，请先停止");
    return;
  }
  post({ kind: "set_model", provider: model.provider, modelId: model.id });
  closeModelMenu();
}

/** B-⑨ 即时过滤：按名称（provider/modelId/name）大小写不敏感子串匹配；空过滤词 = 全量。
 *  Issue #78：匹配域扩 inputs 模态（搜「image/vision/图片」命中多模态模型——含 image 模态的
 *  行追加同义检索词，B-⑨ 搜索框零结构改动，仅 filterModels 匹配域追加）。 */
function filterModels(models: ModelSummary[]): ModelSummary[] {
  const q = modelSearchText.trim().toLowerCase();
  if (q.length === 0) return models;
  return models.filter(
    (m) =>
      `${m.provider}/${m.id}`.toLowerCase().includes(q) ||
      (typeof m.name === "string" && m.name.toLowerCase().includes(q)) ||
      // Issue #78：模态域（原始 inputs 数组 + image 同义检索词 vision/图片；纯 text 模态零追加）
      (Array.isArray(m.inputs) &&
        (m.inputs.join(" ").toLowerCase().includes(q) ||
          (m.inputs.includes("image") && ["vision", "图片"].some((w) => w.includes(q)))))
  );
}

/** Issue #78：单价 chip 文本（两位小数；「$0.80/$2.00」输入/输出对——两价齐备方成对，缺省不渲染）。 */
function formatPricePair(costInput: number, costOutput: number): string {
  return `$${costInput.toFixed(2)}/$${costOutput.toFixed(2)}`;
}

/**
 * Issue #80：菜单内行可看不可选——运行态行锁定态就地同步（aria-disabled + 视觉 62% 类）。
 * 行构建（buildItem）与 setRunState 翻转（在开菜单）两挂点同源；点击拦截在 click 守卫
 * （运行时零 set_model 派发 + toast），本函数仅 a11y/视觉面。
 */
function applyModelMenuLockState(running: boolean): void {
  for (const item of modelMenuEl.querySelectorAll<HTMLButtonElement>(".model-item")) {
    if (running) {
      item.setAttribute("aria-disabled", "true");
      item.classList.add("model-item-locked");
    } else {
      item.removeAttribute("aria-disabled");
      item.classList.remove("model-item-locked");
    }
  }
}

function renderModelMenu(models: ModelSummary[] | null): void {
  modelMenuEl.innerHTML = "";
  const note = (text: string): void => {
    const el = document.createElement("div");
    el.className = "model-note";
    el.textContent = text;
    modelMenuEl.appendChild(el);
  };
  // B-⑨ 菜单顶部搜索框（即时过滤；输入不进入消息流，Enter 不选中不发送）
  const search = document.createElement("input");
  search.id = "model-search";
  search.type = "search";
  search.className = "model-search";
  search.placeholder = "搜索模型（名称 / provider）…";
  search.setAttribute("aria-label", "搜索模型");
  search.autocomplete = "off";
  search.spellcheck = false;
  search.value = modelSearchText;
  search.addEventListener("input", () => {
    modelSearchText = search.value;
    syncModelMenuEntries(); // Issue #97：过滤变化重估键盘导航面（高亮重置首项）
    renderModelMenu(modelsCache);
    refocusModelMenuSearch();
  });
  search.addEventListener("keydown", (event) => {
    // Issue #97（U-06）键盘协议全套（cmd-menu/file-menu 的 CommandMenuState 先例同构）：
    // ↑/↓ 高亮环绕导航 / Enter 选中派发（无高亮 = 无操作；有高亮 = 与 click 同源选中）/ Esc
    // 关闭并还焦模型钮（usage 卡 Esc 还焦先例同构）；均止传播防全局路径双触发。
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault(); // 搜索框内 ↑/↓ 默认光标移动语义让位菜单导航（输入框菜单同口径）
      event.stopPropagation();
      if (event.key === "ArrowDown") modelMenu.moveDown();
      else modelMenu.moveUp();
      renderModelMenu(modelsCache);
      refocusModelMenuSearch(); // 重渲染重建搜索框——焦点保持（键盘链不断链）
      return;
    }
    if (event.key === "Escape") {
      event.stopPropagation();
      closeModelMenu();
      modelBtn.focus(); // U-06：关闭后还焦模型钮（开合触发钮——usage 卡 Esc 还焦同构）
      return;
    }
    if (event.key === "Enter" && !event.isComposing) {
      event.stopPropagation();
      const picked = modelMenu.highlightedItem;
      if (picked === null) return; // 无高亮（加载中/无匹配/空集）：无操作（仅止传播防误触外层链）
      const model = (modelsCache ?? []).find((m) => `${m.provider}/${m.id}` === picked.name);
      if (model) selectModelItem(model); // 有高亮：选中派发（与 click 路径同源，含 #80 守卫）
      return;
    }
  });
  modelMenuEl.appendChild(search);
  if (models === null) {
    note("加载可用模型…");
    return;
  }
  if (models.length === 0) {
    note("没有可用模型（先运行 pi auth / pi config）");
    return;
  }
  const filtered = filterModels(models);
  if (filtered.length === 0) {
    note("无匹配模型");
    return;
  }
  const buildItem = (model: ModelSummary): HTMLButtonElement => {
    const label = `${model.provider}/${model.id}`;
    const isCurrent = label === currentModel;
    const isHighlighted = modelMenu.highlightedItem?.name === label; // Issue #97（U-06）：键盘高亮行（开菜单默认首项）
    const option = document.createElement("button");
    option.type = "button";
    option.className = `model-item${isCurrent ? " model-item-current" : ""}${isHighlighted ? " model-item-active" : ""}${isRunning() ? " model-item-locked" : ""}`;
    option.setAttribute("role", "option");
    if (isCurrent) option.setAttribute("aria-selected", "true");
    // Issue #80：运行中行可看不可选（aria-disabled + 点击拦截零派发 + toast；见下方 click 守卫）
    if (isRunning()) option.setAttribute("aria-disabled", "true");
    // Issue #78：模型行三区重排（名/勾选标记 + 元信息 chip 组 / provider 次行）
    const main = document.createElement("span");
    main.className = "model-item-main";
    const name = document.createElement("span");
    name.className = "model-item-name";
    name.textContent = label;
    // Issue #95（U-04）：长 id 截断后的全名兜底——title 与 textContent 同源全 label（静态
    // 属性挂载即达，无需事件层；hover 全名可达性与 chip title 同口径）
    name.title = label;
    main.appendChild(name);
    if (isCurrent) {
      // 当前模型实心勾选标记（替换原 ✓ 文字前缀——标记样式类，主题色）
      const check = document.createElement("span");
      check.className = "model-item-check";
      check.setAttribute("aria-hidden", "true");
      check.textContent = "✓";
      main.appendChild(check);
    }
    const chips = document.createElement("span");
    chips.className = "model-item-chips";
    // ① 上下文窗口 chip（k/M 缩写）——缺省静默不渲染（不杜撞不占位）
    if (typeof model.contextWindow === "number" && model.contextWindow > 0) {
      const cw = document.createElement("span");
      cw.className = "model-item-chip";
      cw.textContent = compactTokenCount(model.contextWindow);
      cw.title = `上下文窗口 ${model.contextWindow.toLocaleString()}`;
      chips.appendChild(cw);
    }
    // ② 输入/输出单价对 chip（两位小数）——两价齐备方渲染，缺任不渲染
    if (typeof model.costInput === "number" && typeof model.costOutput === "number") {
      const price = document.createElement("span");
      price.className = "model-item-chip";
      price.textContent = formatPricePair(model.costInput, model.costOutput);
      price.title = `输入 $${model.costInput}/M tokens · 输出 $${model.costOutput}/M tokens`;
      chips.appendChild(price);
    }
    // ③ 图片输入标记 chip（仅 inputs 含 image）——title 承载可达语义；内联 SVG 承载图标
    // （#73 emoji 四罪口径：零 emoji 面，同模板头部/压缩钮内联 SVG 范式）
    if (Array.isArray(model.inputs) && model.inputs.includes("image")) {
      const img = document.createElement("span");
      img.className = "model-item-chip model-item-chip-vision";
      img.title = "接受图片输入";
      img.setAttribute("aria-label", "接受图片输入");
      img.innerHTML =
        '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true" focusable="false"><rect x="1.5" y="2.5" width="13" height="11" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="5.5" cy="6.5" r="1.4" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M2.8 12.2l3.4-3.4 2.5 2.5 2.3-2.3 2.2 2.2" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      chips.appendChild(img);
    }
    if (chips.childElementCount > 0) main.appendChild(chips);
    option.appendChild(main);
    // 次行：provider（muted 小字）+ name/reasoning 简注（既有 desc 面收敛）
    const desc = document.createElement("span");
    desc.className = "model-item-desc";
    desc.textContent = [model.provider, model.name, model.reasoning ? "reasoning" : ""].filter(Boolean).join(" · ");
    option.appendChild(desc);
    option.addEventListener("click", () => {
      // Issue #97（U-06）：选中单源化（selectModelItem）——click 与键盘 Enter 同路径，
      // #80 运行中可看不可选守卫内聚单源（双通道同判：运行时零 set_model 派发 + toast，
      // 菜单开合/搜索/浏览不受影响）；idle 切换走 B-⑨ 既有 set_model 通道零改动。
      selectModelItem(model);
    });
    return option;
  };
  // B-⑨ 置顶分组：pinned 命中项按配置序置顶（用户优先级序；重复引用去重；搜索过滤后仍按
  // 命中归组；未配置/未命中 = 空分组零渲染——未在 modelsCache 的引用静默忽略不杜撰）
  const pinnedRefs = [...new Set(pinnedModels)];
  const pinnedSet = new Set(pinnedRefs);
  const pinnedHits = pinnedRefs
    .map((ref) => filtered.find((m) => `${m.provider}/${m.id}` === ref))
    .filter((m): m is ModelSummary => m !== undefined);
  const rest = filtered.filter((m) => !pinnedSet.has(`${m.provider}/${m.id}`));
  if (pinnedHits.length > 0) {
    const groupLabel = document.createElement("div");
    groupLabel.className = "model-group-label";
    groupLabel.textContent = "置顶";
    modelMenuEl.appendChild(groupLabel);
    for (const model of pinnedHits) modelMenuEl.appendChild(buildItem(model));
    if (rest.length > 0) {
      const allLabel = document.createElement("div");
      allLabel.className = "model-group-label";
      allLabel.textContent = "全部模型";
      modelMenuEl.appendChild(allLabel);
    }
  }
  for (const model of rest) modelMenuEl.appendChild(buildItem(model));
}

modelBtn.addEventListener("click", () => {
  if (!modelMenuEl.hidden) {
    closeModelMenu();
    return;
  }
  modelMenuEl.hidden = false;
  modelSearchText = ""; // 每次打开全新过滤面
  syncModelMenuEntries(); // Issue #97（U-06）：开菜单即估键盘导航面（空集重估 → 默认高亮首项）
  renderModelMenu(modelsCache);
  post({ kind: "request_models" }); // 每次打开刷新列表（与状态栏/命令面板入口同源）
  const search = document.getElementById("model-search") as HTMLInputElement | null;
  search?.focus(); // 搜索框随打开即聚焦（键盘直达）；焦点回流由 Esc（#97 还焦模型钮）与外点关闭承接
});

// 点击菜单外区域 / Esc 关闭模型列表
function handleModelMenuDismiss(target: EventTarget | null, key?: string): void {
  if (modelMenuEl.hidden) return;
  if (key === "Escape") {
    closeModelMenu();
    modelBtn.focus(); // Issue #97（U-06）：Esc 关闭后还焦模型钮（usage 卡 Esc 还焦先例同构——任意焦点位 Esc 同判）
    return;
  }
  if (target instanceof Node && !modelMenuEl.contains(target) && !modelBtn.contains(target)) {
    closeModelMenu();
  }
}

document.addEventListener("click", (event) => handleModelMenuDismiss(event.target));
// Issue #79：信息卡外点收起接线（与 model-menu dismiss 独立——卡与菜单非互斥开合）
document.addEventListener("click", (event) => handleUsageCardDismiss(event.target));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") handleModelMenuDismiss(null, "Escape");
  // Issue #79：Esc 收起信息卡（焦点归位计量表——键盘可达链闭合；菜单在开时菜单优先收，不互斥）
  if (event.key === "Escape" && usageCardOpen) {
    setUsageCardOpen(false);
    usageEl.focus();
  }
});

// ---------- Issue #59：聊天面板内置设置屏（webview 路由页 + settings 读写通道） ----------
// ⚙ 既有 open_settings 语义升级：不再跳转 VS Code 系统设置，面板内路由到内置设置屏
// （双轨同源：存储层 = VS Code 配置面，原生设置 UI 保留可继续直接编辑同一存储；本屏「↻」
// 经 request_settings 重取快照同步）。节点全部 webview 层手术创建（#58 批次 A/C 同口径，
// chatPanel 模板零改动）；路由 = 隐藏聊天列（消息/错误/输入区）+ 显示设置屏，头部与侧栏保留。

/** 路由隐藏面（#chat-main 内三节点；hidden 属性 UA display:none 生效——无 display 覆盖规则）。 */
const errorsWrapEl = document.getElementById("errors") as HTMLElement;
const inputAreaEl = document.getElementById("input-area") as HTMLElement;

/**
 * Issue #59：设置屏静态文案/控件表（sdysyhj.* 全部 9 键——Issue #106 字号两键入屏后；分组呈现）。
 * 控件形态 = Issue #60 升级面：enum → 分段按钮组（选中态 accent）；number → 步进器
 * （−/＋按钮 + 数值域，下界/上界与 package.json minimum/maximum 同源）；piPath → 文本框 +
 * 「浏览…」（vscode showOpenDialog 宿主通道）；thinkingDefault → 实拉 combobox（datalist
 * 建议面 = pi thinking 级别实拉，自由输入保留）；stringArray（pinnedModels）保留 #59
 * textarea 原生形态。Issue #106 新增「外观」分组两行 stepper（界面字号 12~18 / 代码字号
 * 10~16；空值继承态呈现 = placeholder「自动（跟随 VS Code）」，重置钮删档即回继承态）。
 */
interface SettingsFieldDef {
  key: string;
  group: string;
  label: string;
  desc: string;
  type: "enum" | "string" | "number" | "stringArray";
  /** Issue #60 控件形态（缺省 = #59 原生形态；enum 类型面缺省即分段——枚举类一律分段呈现）。 */
  control?: "segmented" | "stepper" | "path" | "combobox";
  options?: Array<{ value: string; label: string; short?: string }>;
  minimum?: number;
  /** Issue #106：数值上界（stepper 上界铡止 + input[max] 属性；与 package.json maximum 同源）。 */
  maximum?: number;
  placeholder?: string;
}

const SETTINGS_FIELDS: SettingsFieldDef[] = [
  {
    key: "piRuntime",
    group: "运行时",
    label: "pi 运行时来源",
    desc: "auto = 优先 PATH 回退内置；path = 固定用下方路径；bundled = 恒用内置运行时。",
    type: "enum",
    control: "segmented",
    options: [
      { value: "auto", label: "auto · PATH 优先", short: "auto" },
      { value: "path", label: "path · 指定路径", short: "path" },
      { value: "bundled", label: "bundled · 内置", short: "bundled" },
    ],
  },
  {
    key: "piPath",
    group: "运行时",
    label: "pi 可执行路径",
    desc: "显式 pi 可执行文件路径；piRuntime = auto 时作为首选候选。",
    type: "string",
    control: "path",
    placeholder: "如 /usr/local/bin/pi",
  },
  {
    key: "thinkingDefault",
    group: "会话与生成",
    label: "新建会话 thinking 等级",
    desc: "新建会话应用的 thinking 等级，原样透传给 pi；可从当前模型可用等级中选择；空 = 继承 pi 自身设置。",
    type: "string",
    control: "combobox",
  },
  {
    key: "sendMode",
    group: "会话与生成",
    label: "运行中插话模式",
    desc: "运行中发送消息的缺省模式：steer = 运行中插话；follow-up = 本轮结束后处理。",
    type: "enum",
    control: "segmented",
    options: [
      { value: "steer", label: "steer · 插话", short: "插话" },
      { value: "followUp", label: "follow-up · 排队", short: "排队" },
    ],
  },
  {
    key: "outputTailLines",
    group: "输入与输出",
    label: "工具输出保留尾部行数",
    desc: "工具输出卡与 shell 输出卡保留的尾部行数；「复制全部」始终取完整输出。",
    type: "number",
    control: "stepper",
    minimum: 10,
  },
  {
    key: "pasteBadgeThreshold",
    group: "输入与输出",
    label: "粘贴折叠阈值（行数）",
    desc: "输入框粘贴超过该行数折叠为「[粘贴 N 行]」徽标（可展开，发送仍全文）；步进器减到下界 0 = 关闭。",
    type: "number",
    control: "stepper",
    minimum: 0,
  },
  {
    key: "fontSize",
    group: "外观",
    label: "界面字号",
    desc: "聊天界面全局字号（px，12~18）：基号一动全 UI 等比缩放（消息/输入框/菜单/工具卡/设置屏）。重置或留空 = 自动（跟随 VS Code 字号）。",
    type: "number",
    control: "stepper",
    minimum: 12,
    maximum: 18,
    placeholder: "自动（跟随 VS Code）",
  },
  {
    key: "monospaceFontSize",
    group: "外观",
    label: "代码字号",
    desc: "代码与等宽文本字号（px，10~16）：消息代码块、工具卡参数/输出、shell 输出、diff。重置或留空 = 自动（跟随界面字阶）。",
    type: "number",
    control: "stepper",
    minimum: 10,
    maximum: 16,
    placeholder: "自动（跟随 VS Code）",
  },
  {
    key: "pinnedModels",
    group: "模型选择器",
    label: "置顶模型",
    desc: "每行一条「provider/modelId」（如 anthropic/claude-sonnet-4-5）；底部选择器置顶分组；空 = 无置顶。",
    type: "stringArray",
  },
];

// ---------- 设置屏状态 ----------

/** 路由态（true = 设置屏在位，聊天列隐藏；会话内瞬时 UI 状态，不持久化——FR-CHAT-09 跟随态先例）。 */
let settingsRouteActive = false;
/** 工作区写入档可用（宿主 settings_state.workspaceScopeAvailable 同面；false → 选择器锁定全局）。 */
let settingsWorkspaceScopeAvailable = false;
/** 写入目标作用域（三规则②的 webview 面：屏级选择器，缺省工作区档）。 */
let settingsWriteScope: SettingsScope = "workspace";
/** 用户已显式选档（true 后缺省工作区档不再随可用性校正——用户选择优先）。 */
let settingsScopeUserPicked = false;
/** 在途写入键（settings_state 到达时「已保存」反馈的判别；写后回读闭环）。 */
let settingsPendingWriteKey: string | null = null;

// ---------- 设置屏 DOM（手术创建） ----------

const settingsScreenEl = document.createElement("section");
settingsScreenEl.id = "settings-screen";
settingsScreenEl.setAttribute("aria-label", "设置");
settingsScreenEl.hidden = true;

const settingsColEl = document.createElement("div");
settingsColEl.className = "content-col settings-col";
settingsScreenEl.appendChild(settingsColEl);

// 头部：标题 + 刷新（request_settings 读取通道）+ 返回
const settingsHeadEl = document.createElement("div");
settingsHeadEl.className = "settings-head";
const settingsTitleEl = document.createElement("span");
settingsTitleEl.className = "settings-title";
settingsTitleEl.textContent = "设置";
const settingsHeadActionsEl = document.createElement("span");
settingsHeadActionsEl.className = "settings-head-actions";
const settingsRefreshBtn = document.createElement("button");
settingsRefreshBtn.type = "button";
settingsRefreshBtn.id = "settings-refresh";
settingsRefreshBtn.className = "settings-head-btn";
settingsRefreshBtn.textContent = "↻ 刷新";
settingsRefreshBtn.title = "重新读取设置（在 VS Code 原生设置中改动后同步——双轨同源）";
settingsRefreshBtn.setAttribute("aria-label", "重新读取设置");
settingsRefreshBtn.addEventListener("click", () => {
  setSettingsStatus("读取中…");
  post({ kind: "request_settings" });
  post({ kind: "request_thinking_levels" }); // Issue #60：刷新重拉全部（设置快照 + combobox 建议面）
});
const settingsBackBtn = document.createElement("button");
settingsBackBtn.type = "button";
settingsBackBtn.id = "settings-back";
settingsBackBtn.className = "settings-head-btn";
settingsBackBtn.textContent = "← 返回聊天";
settingsBackBtn.title = "返回聊天（Esc）";
settingsBackBtn.setAttribute("aria-label", "返回聊天");
settingsBackBtn.addEventListener("click", () => exitSettingsRoute());
settingsHeadActionsEl.append(settingsRefreshBtn, settingsBackBtn);
settingsHeadEl.append(settingsTitleEl, settingsHeadActionsEl);
settingsColEl.appendChild(settingsHeadEl);

// 作用域选择行（三规则②：屏级写入目标；三规则③：无工作区锁定全局）
const settingsScopeRowEl = document.createElement("div");
settingsScopeRowEl.className = "settings-scope-row";
const settingsScopeLabelEl = document.createElement("span");
settingsScopeLabelEl.className = "settings-scope-label";
settingsScopeLabelEl.textContent = "写入作用域";
const settingsScopeWorkspaceBtn = document.createElement("button");
settingsScopeWorkspaceBtn.type = "button";
settingsScopeWorkspaceBtn.id = "settings-scope-workspace";
settingsScopeWorkspaceBtn.className = "settings-scope-btn";
settingsScopeWorkspaceBtn.textContent = "工作区";
settingsScopeWorkspaceBtn.setAttribute("aria-pressed", "false");
settingsScopeWorkspaceBtn.title = "写入工作区设置（随项目存储；优先于全局生效）";
settingsScopeWorkspaceBtn.addEventListener("click", () => {
  settingsWriteScope = "workspace";
  settingsScopeUserPicked = true;
  applySettingsScopeSelector();
});
const settingsScopeGlobalBtn = document.createElement("button");
settingsScopeGlobalBtn.type = "button";
settingsScopeGlobalBtn.id = "settings-scope-global";
settingsScopeGlobalBtn.className = "settings-scope-btn";
settingsScopeGlobalBtn.textContent = "全局";
settingsScopeGlobalBtn.setAttribute("aria-pressed", "false");
settingsScopeGlobalBtn.title = "写入用户（全局）设置（所有工作区生效）";
settingsScopeGlobalBtn.addEventListener("click", () => {
  settingsWriteScope = "global";
  settingsScopeUserPicked = true;
  applySettingsScopeSelector();
});
const settingsScopeNoteEl = document.createElement("span");
settingsScopeNoteEl.className = "settings-scope-note";
settingsScopeRowEl.append(settingsScopeLabelEl, settingsScopeWorkspaceBtn, settingsScopeGlobalBtn, settingsScopeNoteEl);
settingsColEl.appendChild(settingsScopeRowEl);

// 状态行（写入反馈/错误镜像面：设置屏在位时 error 卡镜像首行于此——聊天错误列已被路由隐藏）
const settingsStatusEl = document.createElement("div");
settingsStatusEl.className = "settings-status";
settingsStatusEl.textContent = "未读取";
settingsColEl.appendChild(settingsStatusEl);

// 分组行容器
const settingsGroupsEl = document.createElement("div");
settingsGroupsEl.className = "settings-groups";
settingsColEl.appendChild(settingsGroupsEl);

// 尾注（双轨同源说明 + 生效边界）
const settingsFootnoteEl = document.createElement("div");
settingsFootnoteEl.className = "settings-footnote";
settingsFootnoteEl.textContent =
  "改动经 VS Code 配置存储即时写入（与原生设置 UI 同源双轨，重开/刷新即同步）；字号/粘贴/插话/置顶即时生效；输出截断在重载窗口后生效（! Shell 输出卡除外，为即时活读）；piRuntime / piPath / thinkingDefault 为激活期一次性取值，变更须重载窗口后生效。";
settingsColEl.appendChild(settingsFootnoteEl);

/** Issue #60：thinkingDefault 实拉 combobox 建议面（datalist 节点；thinking_levels 消息接入重建；挂屏内随路由可见）。 */
const thinkingLevelsDatalistEl = document.createElement("datalist");
thinkingLevelsDatalistEl.id = "thinking-levels-list";
settingsColEl.appendChild(thinkingLevelsDatalistEl);

/** 行引用（渲染/回写面；Issue #60 控件升级后容器/字段混合——值收敛统一经 applySettingsControlValue）。 */
interface SettingsRowRefs {
  row: HTMLElement;
  control: HTMLElement;
  badge: HTMLElement;
}
const settingsRows = new Map<string, SettingsRowRefs>();

/** Issue #60：分段组值收敛（选中段 aria-checked=true + 其余段清除；空值 = 全不选中——非法存量值如实呈现）。 */
function applySegmentedValue(group: HTMLElement, value: string): void {
  for (const seg of Array.from(group.querySelectorAll(".settings-segment"))) {
    seg.setAttribute("aria-checked", String(value !== "" && (seg as HTMLElement).dataset.value === value));
  }
}

/** 控件值写入（类型面分派；undefined → 各控件空值呈现；容器型控件（步进器/路径行）收敛其内输入域）。 */
function applySettingsControlValue(control: HTMLElement, value: SettingsValue | undefined): void {
  if (control instanceof HTMLSelectElement) {
    control.value = typeof value === "string" ? value : "";
  } else if (control instanceof HTMLTextAreaElement) {
    control.value = Array.isArray(value) ? value.filter((v): v is string => typeof v === "string").join("\n") : "";
  } else if (control instanceof HTMLInputElement) {
    control.value = typeof value === "number" ? String(value) : typeof value === "string" ? value : "";
  } else if (control.classList.contains("settings-stepper") || control.classList.contains("settings-path-wrap")) {
    const input = control.querySelector("input");
    if (input instanceof HTMLInputElement) applySettingsControlValue(input, value);
  } else {
    applySegmentedValue(control, typeof value === "string" ? value : "");
  }
}

/**
 * Issue #60：分段按钮组构造（enum 类）——选中态 accent（与作用域选择器同一选中色系）。
 * 分段钮 role=radio（单选组语义，键盘可达）；空值（重置后 = undefined → 快照回推）全不选中。
 * 点击即发 update_setting（读写即时生效，零确认面）；已选中段零重复写入。
 */
function buildSegmentedControl(field: SettingsFieldDef): HTMLElement {
  const group = document.createElement("div");
  group.className = "settings-segmented";
  group.setAttribute("role", "radiogroup");
  group.setAttribute("aria-label", field.label);
  for (const opt of field.options ?? []) {
    const seg = document.createElement("button");
    seg.type = "button";
    seg.className = "settings-segment";
    seg.dataset.value = opt.value;
    seg.textContent = opt.short ?? opt.value; // 段钮短标签（完整文案入 title——行内空间有限）
    seg.title = opt.label;
    seg.setAttribute("role", "radio");
    seg.setAttribute("aria-checked", "false");
    seg.addEventListener("click", () => {
      if (seg.getAttribute("aria-checked") === "true") return;
      applySegmentedValue(group, opt.value);
      postSettingUpdate(field, opt.value);
    });
    group.appendChild(seg);
  }
  return group;
}

/** Issue #60：步进器构造（number 类）——−/＋ 按钮 + 数值域；下界/上界与 package.json
 *  minimum/maximum 同源（Issue #106 增上界铡止与 input.max；空值继承态以 placeholder 呈现）。 */
function buildStepperControl(field: SettingsFieldDef): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "settings-stepper";
  const decBtn = document.createElement("button");
  decBtn.type = "button";
  decBtn.className = "settings-stepper-btn";
  decBtn.textContent = "−";
  decBtn.title = "减 1";
  decBtn.setAttribute("aria-label", `减小 ${field.label}`);
  const input = document.createElement("input");
  input.type = "number";
  input.className = "settings-stepper-input";
  input.spellcheck = false;
  if (field.minimum !== undefined) input.min = String(field.minimum);
  if (field.maximum !== undefined) input.max = String(field.maximum);
  if (field.placeholder) input.placeholder = field.placeholder;
  const incBtn = document.createElement("button");
  incBtn.type = "button";
  incBtn.className = "settings-stepper-btn";
  incBtn.textContent = "＋";
  incBtn.title = "加 1";
  incBtn.setAttribute("aria-label", `增大 ${field.label}`);
  /** 当前值解析（空/非法 = 下界缺省 0）。 */
  const current = (): number => {
    const parsed = Number(input.value);
    if (!Number.isFinite(parsed)) return field.minimum ?? 0;
    return parsed;
  };
  /** 步进提交：下界/上界铡止（floor/ceil 处零重复派发）+ 走既有 postSettingUpdate 归一面。 */
  const step = (direction: -1 | 1): void => {
    const next = Math.max(field.minimum ?? 0, Math.min(field.maximum ?? Number.MAX_SAFE_INTEGER, current() + direction));
    if (next === current()) return; // 已在界内极值/值未变 → 零派发（防重复写入噪声）
    input.value = String(next);
    postSettingUpdate(field, input.value);
  };
  decBtn.addEventListener("click", () => step(-1));
  incBtn.addEventListener("click", () => step(1));
  input.addEventListener("change", () => postSettingUpdate(field, input.value));
  wrap.append(decBtn, input, incBtn);
  return wrap;
}

/** Issue #60：路径行构造（piPath）——文本框 + 「浏览…」按钮（vscode showOpenDialog 宿主通道）。 */
function buildPathControl(field: SettingsFieldDef): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "settings-path-wrap";
  const input = document.createElement("input");
  input.type = "text";
  input.className = "settings-control settings-path-input";
  input.spellcheck = false;
  if (field.placeholder) input.placeholder = field.placeholder;
  input.addEventListener("change", () => postSettingUpdate(field, input.value));
  const browseBtn = document.createElement("button");
  browseBtn.type = "button";
  browseBtn.className = "settings-browse-btn";
  browseBtn.textContent = "浏览…";
  browseBtn.title = "打开文件选择器（vscode 原生浏览；选择后回填文本框并提交）";
  browseBtn.setAttribute("aria-label", `浏览选择 ${field.label}`);
  browseBtn.addEventListener("click", () => post({ kind: "browse_setting_path", key: field.key }));
  wrap.append(input, browseBtn);
  return wrap;
}

/**
 * 控件行控件构造（按字段类型/形态面；change 提交 = 读写即时生效，无保存按钮——VS Code 设置同源模型）。
 * Issue #60 形态分派：enum → 分段组（容器入 refs.control）；number → 步进器（wrap）；
 * piPath → 文本框+浏览；thinkingDefault → combobox（datalist 建议面实拉）；其余 #59 原生形态。
 */
function buildSettingsControl(field: SettingsFieldDef): HTMLElement {
  if (field.type === "enum" || field.control === "segmented") {
    return buildSegmentedControl(field);
  }
  if (field.type === "number" || field.control === "stepper") {
    return buildStepperControl(field);
  }
  if (field.control === "path") {
    return buildPathControl(field);
  }
  if (field.control === "combobox") {
    const input = document.createElement("input");
    input.type = "text";
    input.className = "settings-control";
    input.setAttribute("list", thinkingLevelsDatalistEl.id); // combobox：自由输入 + 实拉建议面
    input.spellcheck = false;
    input.placeholder = "如 high；空 = 继承 pi 设置";
    input.addEventListener("change", () => postSettingUpdate(field, input.value));
    return input;
  }
  if (field.type === "stringArray") {
    const area = document.createElement("textarea");
    area.className = "settings-control settings-control-area";
    area.rows = 3;
    area.placeholder = "每行一条 provider/modelId";
    area.spellcheck = false;
    area.addEventListener("change", () => postSettingUpdate(field, area.value));
    return area;
  }
  const input = document.createElement("input");
  input.className = "settings-control";
  input.type = "text";
  input.spellcheck = false;
  if (field.placeholder) input.placeholder = field.placeholder;
  input.addEventListener("change", () => postSettingUpdate(field, input.value));
  return input;
}

/** 单行构造：主行（标签 + 来源徽标）+ 描述 + 控件 + 重置钮。 */
function buildSettingsRow(field: SettingsFieldDef): SettingsRowRefs {
  const row = document.createElement("div");
  row.className = "settings-row";
  row.dataset.settingsKey = field.key;
  const main = document.createElement("div");
  main.className = "settings-row-main";
  const labelEl = document.createElement("span");
  labelEl.className = "settings-row-label";
  labelEl.textContent = field.label;
  const badge = document.createElement("span");
  badge.className = "settings-scope-badge";
  badge.dataset.scope = "default";
  badge.textContent = "默认值";
  badge.title = "生效值来源（工作区 > 全局 > 默认）";
  main.append(labelEl, badge);
  const descEl = document.createElement("div");
  descEl.className = "settings-row-desc";
  descEl.textContent = field.desc;
  const controlRow = document.createElement("div");
  controlRow.className = "settings-row-controls";
  const control = buildSettingsControl(field);
  controlRow.appendChild(control);
  const resetBtn = document.createElement("button");
  resetBtn.type = "button";
  resetBtn.className = "settings-reset";
  resetBtn.textContent = "重置";
  resetBtn.title = "清除该作用域已存值（update(key, undefined)：恢复上层/默认值）";
  resetBtn.setAttribute("aria-label", `重置 ${field.label}`);
  resetBtn.addEventListener("click", () => postSettingReset(field));
  controlRow.appendChild(resetBtn);
  row.append(main, descEl, controlRow);
  return { row, control, badge };
}

// 行按分组顺序入列（组界即分组标签插入点；静态文案表单源）
{
  let currentGroup = "";
  for (const field of SETTINGS_FIELDS) {
    if (field.group !== currentGroup) {
      currentGroup = field.group;
      const groupLabel = document.createElement("div");
      groupLabel.className = "settings-group-label";
      groupLabel.textContent = field.group;
      settingsGroupsEl.appendChild(groupLabel);
    }
    settingsRows.set(field.key, buildSettingsRow(field));
    settingsGroupsEl.appendChild(settingsRows.get(field.key)!.row);
  }
}

document.getElementById("chat-main")!.appendChild(settingsScreenEl);

// ---------- 设置屏交互 ----------

/** 状态行写入（错误态变色 + #96 警示图标前缀；写入反馈/同步反馈/错误镜像三源共用）。 */
function setSettingsStatus(text: string, isError = false): void {
  // Issue #96（U-05）：错误态镜像的警示 emoji 前缀 → 内联 SVG（WARNING_ICON_D 单源；
  //  调用方只传纯文本，图标决策内聚本函数单源）。
  settingsStatusEl.textContent = "";
  if (isError) settingsStatusEl.appendChild(svgIcon(WARNING_ICON_D));
  settingsStatusEl.appendChild(document.createTextNode(text));
  settingsStatusEl.classList.toggle("settings-status-error", isError);
}

/** 作用域选择器收敛（三规则③：工作区档不可用 → 锁定全局 + 注记；可用且未显式选档 → 缺省工作区档）。 */
function applySettingsScopeSelector(): void {
  if (!settingsWorkspaceScopeAvailable) settingsWriteScope = "global"; // 锁定（宿主降级兑底同面）
  else if (!settingsScopeUserPicked) settingsWriteScope = "workspace"; // 缺省工作区档（首次快照前与不可用态校正后均归位）
  settingsScopeWorkspaceBtn.disabled = !settingsWorkspaceScopeAvailable;
  settingsScopeWorkspaceBtn.setAttribute("aria-pressed", String(settingsWriteScope === "workspace"));
  settingsScopeGlobalBtn.setAttribute("aria-pressed", String(settingsWriteScope === "global"));
  settingsScopeNoteEl.textContent = settingsWorkspaceScopeAvailable
    ? "生效值 = 工作区覆盖全局；未选时缺省写入工作区档。"
    : "未打开工作区：仅可写全局档（宿主作用域路由规则③降级同面）。";
}

/** 值文本化（徽标 title 双轨原始值呈现；Issue #106：null = 继承语义，与未设置同星「（未设置）」——字号键声明默认 null 的显式呈现面）。 */
function settingsValueText(value: SettingsValue | undefined): string {
  if (value === undefined || value === null) return "（未设置）";
  if (Array.isArray(value)) return value.length > 0 ? value.join(", ") : "（空）";
  return String(value);
}

/**
 * settings_state 接入（读取面终点 + 写后回读闭环）：行值收敛（打字面焦点不覆写——防回显打断
 * 打字；#60 控件容器化后判据 = 焦点元素为输入面且在该行控件内）+ 来源徽标（双轨原始值入
 * title）+ 作用域选择器可用性 + 写入反馈「已保存」。
 */
function applySettingsState(items: SettingsItemState[], workspaceScopeAvailable: boolean): void {
  settingsWorkspaceScopeAvailable = workspaceScopeAvailable;
  applySettingsScopeSelector();
  for (const item of items) {
    const refs = settingsRows.get(item.key);
    if (!refs) continue; // 未知键零渲染（静态表为 UI 单源）
    const active = document.activeElement;
    const typingFocused =
      active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement || active instanceof HTMLSelectElement;
    if (!(typingFocused && refs.control.contains(active))) applySettingsControlValue(refs.control, item.value);
    refs.badge.dataset.scope = item.effectiveScope;
    refs.badge.textContent =
      item.effectiveScope === "workspace" ? "工作区" : item.effectiveScope === "global" ? "全局" : "默认值";
    refs.badge.title = `生效值来源（工作区 > 全局 > 默认）｜全局侧：${settingsValueText(item.globalValue)}｜工作区侧：${settingsValueText(item.workspaceValue)}`;
  }
  if (settingsPendingWriteKey !== null) {
    setSettingsStatus(`已保存：sdysyhj.${settingsPendingWriteKey}`);
    settingsPendingWriteKey = null;
  } else {
    setSettingsStatus("已同步");
  }
}

/** 写入提交（读写即时生效：change 即发；类型面归一——字符串 trim / 数值空串零派发）。 */
function postSettingUpdate(field: SettingsFieldDef, raw: string): void {
  let value: SettingsValue;
  if (field.type === "number") {
    if (raw.trim() === "") return; // 空输入零派发（防误清）；待下次权威快照回填
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return;
    value = parsed;
  } else if (field.type === "stringArray") {
    value = raw.split("\n").map((line) => line.trim()).filter((line) => line.length > 0);
  } else {
    value = raw.trim();
  }
  post({ kind: "update_setting", key: field.key, value, scope: settingsWriteScope });
  settingsPendingWriteKey = field.key;
  setSettingsStatus(`保存中：sdysyhj.${field.key}…`);
}

/** 重置提交（清除该作用域已存值；恢复上层默认/全局值）。 */
function postSettingReset(field: SettingsFieldDef): void {
  post({ kind: "reset_setting", key: field.key, scope: settingsWriteScope });
  settingsPendingWriteKey = field.key;
  setSettingsStatus(`重置中：sdysyhj.${field.key}…`);
}

// ---------- 路由切换 ----------

/**
 * Issue #60：路径浏览结果接入（settings_path_picked）——选中路径回填文本框并走既有
 * postSettingUpdate 提交（作用域选择器/回读闭环/「保存中→已保存」反馈链零新增语义）；
 * 取消（path=null）零写入，状态行注记即回。
 */
function applySettingsPathPicked(key: string, path: string | null): void {
  const refs = settingsRows.get(key);
  const field = SETTINGS_FIELDS.find((f) => f.key === key);
  if (!refs || !field || field.control !== "path") return; // 仅路径行回填（未知键/非路径行零动作）
  if (path === null) {
    setSettingsStatus("已取消浏览");
    return;
  }
  const input = refs.control.querySelector(".settings-path-input");
  if (!(input instanceof HTMLInputElement)) return;
  input.value = path;
  postSettingUpdate(field, input.value);
}

/** Issue #60：thinking 级别实拉接入（thinking_levels）——combobox 建议面重建（空 = 建议面缺席，自由输入不阻塞）。 */
function applyThinkingLevels(levels: string[]): void {
  thinkingLevelsDatalistEl.textContent = "";
  for (const level of levels) {
    if (typeof level !== "string" || level.length === 0) continue;
    const option = document.createElement("option");
    option.value = level;
    thinkingLevelsDatalistEl.appendChild(option);
  }
}

/** 路由应用（会话内瞬时 UI 状态，不持久化：头部/侧栏保留导航，聊天三列隐藏）。 */
function applySettingsRoute(active: boolean): void {
  settingsRouteActive = active;
  settingsScreenEl.hidden = !active;
  messagesWrapEl.hidden = active;
  errorsWrapEl.hidden = active;
  inputAreaEl.hidden = active;
}

/** 进入设置屏（⚙ 语义升级入口：本地即时路由 + open_settings 请求权威快照）。 */
function enterSettingsRoute(): void {
  if (settingsRouteActive) return;
  applySettingsRoute(true);
  setSettingsStatus("读取中…");
  post({ kind: "open_settings" });
  post({ kind: "request_thinking_levels" }); // Issue #60：实拉 combobox 建议面（每次进入刷新——request_models 同口径）
  settingsBackBtn.focus(); // 键盘可达（Esc 同路返回）
}

/** 退出设置屏（返回聊天；焦点回流输入框）。 */
function exitSettingsRoute(): void {
  if (!settingsRouteActive) return;
  applySettingsRoute(false);
  inputEl.focus();
}

// Esc 返回聊天（设置屏在位时；模型菜单关闭监听同键独立不冲突——菜单在设置路由下不可开）
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && settingsRouteActive) exitSettingsRoute();
});

applySettingsScopeSelector(); // 初值（可用性待首次 settings_state 权威校正）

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
 *  复用 #btn-new 同一 click 路径（disabled 守卫/反馈/派发单源，零旁路）。 */
function selectSessionRow(name: string): void {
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
  renderSessions();
}

/** 收起（幂等）；键盘态随关复位（高亮清零——highlightedItem 关态恒 null）。 */
function closeSessionsMenu(): void {
  if (sessionsMenuEl.hidden) return;
  sessionsMenuEl.hidden = true;
  sessionsMenuEl.innerHTML = "";
  sessionsBtnEl.setAttribute("aria-expanded", "false");
  sessionsMenu.close();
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
  row.addEventListener("click", () => selectSessionRow(item.id));
  return row;
}

/** 行全量重建（列表小，确定性高——renderCommandMenu 同口径）；纯视觉面——不触碰键盘
 *  导航条目集（↑/↓ 移动后重渲染保持高亮位，model-menu renderModelMenu 同构）。 */
function renderSessionRows(): void {
  sessionsMenuEl.innerHTML = "";
  const items = sessionsCache;
  if (items.length === 0) {
    const empty = document.createElement("div");
    empty.className = "session-empty";
    empty.textContent = "暂无历史会话";
    sessionsMenuEl.appendChild(empty);
  } else {
    // 运行中会话置顶分组：单活动会话（FR-SESS-06）下 = 当前会话且运行态；置顶重排 + 「运行中」分组标签
    if (isRunning() && activeSessionId !== null) {
      const label = document.createElement("div");
      label.className = "session-group-label";
      label.textContent = "运行中";
      sessionsMenuEl.appendChild(label);
    }
    for (const item of orderedSessions()) sessionsMenuEl.appendChild(buildSessionRow(item));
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
  sessionsMenuEl.appendChild(newRow);
}

function openSessionsMenu(): void {
  sessionsMenuEl.hidden = false;
  sessionsBtnEl.setAttribute("aria-expanded", "true");
  syncSessionsMenuEntries(); // 开菜单即重估键盘导航面（高亮默认首项——model-menu 同口径）
  renderSessionRows();
}

/** 数据刷新挂点（sessions_list 快照 / run_state 翻转两挂点）：开态同步键盘条目集（高亮重置
 *  首项——models_list 晚到同构）+ 重渲染；关态仅徽标点联动（面板内容开时全量重建）。 */
function renderSessions(): void {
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

function handleHostMessage(raw: unknown): void {
  const msg = raw as HostToWebview;
  if (!msg || typeof msg !== "object" || typeof (msg as { kind?: unknown }).kind !== "string") return;
  switch (msg.kind) {
    case "config": {
      sendModeEl.value = msg.sendMode;
      refreshSendModeLabel(); // Issue #85：载体标签同步（config 权威快照 → 按钮文案；#48 时代由 select option 原生承接）
      // Issue #53 阶段三:粘贴徽标阈值(宿主传入;旧 host 不发 → 默认 15)
      if (typeof msg.pasteBadgeThreshold === "number") pasteBadgeThreshold = msg.pasteBadgeThreshold;
      // Issue #58 B-⑨ 预置 pin：宿主 config 载荷传入（阶段三同构）；旧 host 不发 → 缺省空数组 = 无置顶分组
      pinnedModels = Array.isArray(msg.pinnedModels)
        ? msg.pinnedModels.filter((p): p is string => typeof p === "string")
        : [];
      // Issue #106：字号两基号热更（null/缺省 = 继承态；设置屏 stepper 写入与外部直改同源双轨）
      applyFontScaleConfig(msg.fontSize, msg.monospaceFontSize);
      break;
    }
    case "session_reset": {
      clearMessages();
      sessionNameEl.textContent = msg.name || "未命名会话";
      invalidateSlashCommands(); // 会话切换后命令全集重取（prompt 模板/skills 随会话）
      endNewSessionFeedback(); // Issue #46：新建成功复位（占位条已被 clearMessages 权威清场，此处撤引用 + 复位按钮）
      // Issue #58 A-⑥：会话切换清空未投递插话（与旧会话语境绑定，防跨会话误投）；
      // history_loaded 不清（启动回放/刷新重建同会话，state 恢复面不被启动序列冲掉）
      if (queuedMessages.length > 0) {
        queuedMessages.length = 0;
        renderQueueRow();
        persistComposerState();
      }
      // Issue #58 C-⑩：会话切换清空待发送 shell 输出（与旧会话消息流绑定，防跨会话误附加；
      // 输出卡随 clearMessages 一并清场——shell 执行为本地视图态不入 pi 会话存储）
      if (shellOutputs.length > 0) {
        shellOutputs.length = 0;
        refreshShellOutputRow();
      }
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
      // A-⑥ 队列状态机：消息流对应 user_message 出列（已投递条目按回声文本 FIFO）
      dequeueByUserEcho(msg.text);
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
      // Issue #81：计量表 title 会话名行随 session_name 联动重聚（三行聚合单源）
      usageEl.title = usageTitleText(lastUsageTokens);
      break;
    }
    case "error": {
      endNewSessionFeedback(); // Issue #46：失败路径复位按钮 + 撤占位；消息列表不动（保守版②不空屏）
      // Issue #58 B-⑧：压缩失败（RPC 拒绝——Already compacted / Nothing to compact / 未知错误）
      // → error 卡到达即收敛 busy 态（compaction_end 非必达：请求失败时 pi 侧不补发事件）
      if (compactionInFlight) {
        compactionInFlight = false;
        refreshCompactBtn();
      }
      // Issue #59：设置路由在位时错误列被路由隐藏——设置写入失败（guard error 卡）镜像
      // 首行于屏内状态行，屏内可见；聊天错误列仍照常入卡（退出设置后可见）。
      // pendingWriteKey 同步撤销：失败后到达的下一帧快照不再误报「已保存」
      if (settingsRouteActive) {
        settingsPendingWriteKey = null;
        setSettingsStatus(msg.message, true);
      }
      showError(msg.message, msg.hint);
      break;
    }
    case "toast": {
      // Issue #58 B-⑧：压缩钮 busy 态与宿主 compaction_start/end toast 翻译同文联动
      // （宿主零新增协议事件；文本契约双面锚定于单测，同源收敛零漂移）
      if (msg.text === "上下文压缩中…") {
        compactionInFlight = true;
        refreshCompactBtn();
      } else if (msg.text === "上下文压缩完成" || msg.text === "上下文压缩已中止" || msg.text.startsWith("上下文压缩失败：")) {
        compactionInFlight = false;
        refreshCompactBtn();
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
      refreshShellMode(); // C-⑩：宿主预填同源刷新（! 开头文本即入变身态）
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
      syncModelMenuEntries(); // Issue #97（U-06）：晚到/刷新重估键盘导航面（空集复位重估，高亮重置首项）
      if (!modelMenuEl.hidden) {
        // Issue #97：重渲染重建搜索框——焦点在菜单内则复位搜索框（键盘链不因数据刷新断链；
        // B-⑨ 输入过滤面同款焦点保持口径。打开即 request_models → 每次开菜单必经此路径）
        const focusInMenu = modelMenuEl.contains(document.activeElement);
        renderModelMenu(modelsCache);
        if (focusInMenu) refocusModelMenuSearch();
      }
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
    default:
      break;
  }
}

window.addEventListener("message", (event: MessageEvent) => {
  handleHostMessage(event.data);
});

// ---------- Issue #58 A-⑥/A-⑦：getState 恢复（setState 持久化对端；形状校验容错） ----------

{
  const saved = vscode.getState() as { queue?: unknown; drafts?: unknown } | null;
  if (saved && Array.isArray(saved.queue)) {
    for (const raw of saved.queue) {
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
  if (saved && Array.isArray(saved.drafts)) {
    for (const raw of saved.drafts) {
      const d = raw as { id?: unknown; text?: unknown; chips?: unknown };
      if (d && typeof d === "object" && typeof d.text === "string") {
        const chips = Array.isArray(d.chips) ? d.chips.filter((c): c is string => typeof c === "string") : [];
        drafts.push({ id: typeof d.id === "string" ? d.id : `d${++draftSeq}`, text: d.text, chips });
      }
    }
  }
  renderQueueRow();
  renderDraftRow();
}

// 通知宿主就绪（宿主回放配置/状态/历史）
refreshSendEnabled(); // Issue #48：初始空输入即禁用（HTML disabled 属性同初值，双保险；#77 双态初始 idle=发送）
post({ kind: "ready" });
