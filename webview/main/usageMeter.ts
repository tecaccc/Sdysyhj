// 用量计量域模块（A-③ 上下文计量表 + A-④ 生成速度 + #79 用量信息卡 + #116 卡尾压缩钮 + #176 弧插值
// + #178 计量表秒表化）。
// 【批 N 凝聚域拆分（TASK-084-batchN-split，R-68/R-65 处置载体）】本文件 = webview/main.ts 用量
// 计量域纯搬运零行为变更（原 main.ts :171-259 DOM 构造与监听 / :352-366 域状态 / :633-661 压缩
// 钮态 / :1093-1096 速度文本 / :1457-1690 域函数 / :1747-1751 压缩点击；模块内语句序与 main 时代
// 逐位一致——构造→状态→arc 计数器→监听）。main.ts R-65 拆分阈值（3000 行）线下守卫承接
// （#113 settingsScreen / 批 M1 modelMenu / 批 M5 composerQueueDraft 先例同构）。
// 接线面：isRunning/post/currentModelRef/currentThinkingLevelRef/sessionNameEl 自 ../main 导入
// （main.ts 保留宿主消息路由与共享态；usageTitleText 的 currentModel/currentThinkingLevel 直读改经
// getter 调用——ES 活绑定同值同时点零行为变更；sessionNameEl 同名导入直读）。本文件导出消费面：
// handleUsageInfo（handleHostMessage usage_info 分支）/ refreshUsageMeterTitle（renderModelDisplay ·
// setRunState · session_name 三点 title 聚合单源）/ resetUsageSpeedBaseline · freezeUsageSpeedOnRunEnd ·
// snapUsageMeterOnRunEnd · rerenderUsageCardIfOpen · refreshCompactBtn（setRunState 运行态联动）/
// applyCompactionBusy · clearCompactionIfInFlight（toast/error 分支压缩 busy 联动）/
// handleUsageCardDismiss（全局 click 收卡）/ closeUsageCardOnEscape（Esc 收卡）/ compactTokenCount
// （经 main 再导出——modelMenu.ts 既有 ../main 消费链保持零改名）。
// 【#178（批 O3）】运行期秒表化：usage_info 按消息完成粒度上报 → 长消息生成期弧纹丝不动（Issue
// 正文现状诊断）；修向 = 复用 A-④ liveSpeed 速率外推——rAF 自续帧环内弧显示值按实测速率连续爬升
// （dashoffset/aria-valuenow/tier 三视觉属性；valuetext/title/信息卡恒权威——#176 方案 4 口径延续），
// 权威样本到达校正（基点重定 + 既有 chase/snap 语义零冲突），防虚增三纪律（null 不外推/停更超窗
// 停摆/速度×超窗封顶包络）。
import type { UsageBreakdown } from "../../src/panel/messages";
import { formatContextUsage } from "../render/format";
import { motionEnter, motionExit } from "../render/motion";
import { createSmoothCounter } from "../render/smoothCounter";
import { currentModelRef, currentThinkingLevelRef, isRunning, post, sessionNameEl } from "../main";

// A-③ 上下文计量表：形态链 Issue #58（线性填充条）→ #81（微文本对）→ #98（U-07 角色修正）
// → #109（圆形进度指示器照搬——参考实现 1.3.0 源取证：conic 28×28 圆 / SVG 双 circle
// pathLength=100 同源口径）。线性条 + 常驻微文本对整体退役（数值收进 hover title/信息卡，
// 窄面板净收益：恒 28px 零文本占宽）；数据源 = 既有 usage_info，零协议改动。
// Issue #79：计量表升级可交互展开钮（tabindex + aria-expanded + click/Enter/Space 开合信息卡）。
// Issue #98（U-07）：交互载体 role=button（WAI-ARIA 1.2 meter 为非交互角色、不支持
// aria-expanded；button 支持）——valuenow 族语义保留：valuemin/valuenow/valuemax 挂内层
// 量值元素（#109：role=meter 于 .usage-ring 环本体，量值语义载体不随视觉形态迁移）。
// Issue #122（U-14）：aria-valuetext 全量描述同迁环本体（ARIA 1.2 aria-valuetext 支持
// 角色不含 button——原挂可交互元素 = 支持角色错位；meter ∈ 支持角色，环为钮内容子树
// AT 达钮时依序宣告环 meter 值语义）。
const usageSpan = document.getElementById("usage-line") as HTMLElement;
const usageEl = document.createElement("div");
usageEl.id = "usage-line";
usageEl.className = "usage-line";
usageEl.setAttribute("role", "button"); // Issue #98（U-07）：可展开交互控件挂 button 角色（meter 不支持 aria-expanded）
usageEl.title = usageSpan.title;
usageEl.setAttribute("tabindex", "0"); // Issue #79：键盘可达（Enter/Space 开合 + Esc 收起后焦点归位）
usageEl.setAttribute("aria-expanded", "false"); // Issue #79：卡展开态于计量表（点击展开/收起）
// Issue #109：SVG 双环 → Issue #116 缩制 16×16（28×28 TUI 终端字符网格语境直搬口径在
// 13px 字阶 webview 行内过大过重——人类观感反馈；16 盒 1:1 渲染 = codicon 同尺寸坐标系，
// stroke-width 2 有效像素即 2px，命中区由 .usage-line padding 4px 拉回 24px）——底环（muted 12%）+ 进度环
// （pathLength="100" stroke-dasharray="100"、stroke-dashoffset = (1-percent)*100、
// rotate(-90) 十二点起点；severity 三档变色走描边色切换，见 usageTier/refreshUsage）。
// SVG 命名空间手工建元（svgIcon 为 path 形 16 视框单源，环为 circle 形独立构造）。
const svgNS = "http://www.w3.org/2000/svg";
const usageRingEl = document.createElementNS(svgNS, "svg");
usageRingEl.setAttribute("class", "usage-ring");
usageRingEl.setAttribute("viewBox", "0 0 16 16");
usageRingEl.setAttribute("width", "16"); // #116 缩制恒 16px（窄面板零收缩口径保持）
usageRingEl.setAttribute("height", "16");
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

// Issue #79：用量信息卡（计量表点击展开；卡内工具条 .input-toolbar 内绝对定位置于行上方——model-menu
// 同口径弹层锚；webview 层手术创建，chatPanel 模板零改动。行式明细（label+value 两列）按数据
// 有无增减，缺省静默不渲染；卡容器 role=dialog，Esc/外点收起 + 焦点归位计量表）。
const usageCardEl = document.createElement("div");
usageCardEl.id = "usage-card";
usageCardEl.className = "usage-card";
usageCardEl.setAttribute("role", "dialog");
usageCardEl.setAttribute("aria-label", "用量明细");
usageCardEl.hidden = true;
document.getElementById("input-toolbar")!.appendChild(usageCardEl); // 弹层殿后（绝对定位不参与行内序——model-menu 同口径；#205 手术建位后挂载，装载序 = composerLayout 先于本模块）

// Issue #79：计量表开合接线（click + Enter/Space 键盘路径；焦点保持计量表——控制件即焦点面）
usageEl.addEventListener("click", () => setUsageCardOpen(!usageCardOpen));
usageEl.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    setUsageCardOpen(!usageCardOpen);
  }
});

// Issue #58 B-⑧ 一键压缩入口 → Issue #116 迁卡改版（人类裁决「重新设计符合 UI 且移入用量
// 信息页」）：钮从底部行 usage-line 旁挂迁入 #usage-card 卡尾动作行（renderUsageCard 每次
// 重建后重挂本单例节点——监听器/禁用态/类随节点存活零重建，innerHTML 清场仅解挂不灭活）；
// 形态对齐 .settings-head-btn 次级钮族（--sd-btn-secondary 实底），图标 12px + 文字标签
// （旁挂时代行内空间紧故图标单源，卡内整宽动作行恢复文字面——refreshCompactBtn 同步标签
// 文案，aria/title 语义链保持）；webview 层手术创建口径不变，chatPanel 模板零改动。
// 核验结论 = pi RPC compact 支持 → 全功能路径：点击 post request_compact → 宿主桥层手动压缩；
// busy/禁用态由 compaction_start/end 既有事件驱动的 toast 文本联动（与 piBridge 翻译同文契约，单测双面锚定）；
// running 态禁用（pi 侧 compact 会先 abort 当前运行轮，误触即中断）。降级路径（建议新开会话）核验不支持故未启用。
const compactBtn = document.createElement("button");
compactBtn.id = "btn-compact";
compactBtn.type = "button";
compactBtn.title = "压缩上下文（生成前情摘要释放窗口）";
compactBtn.setAttribute("aria-label", "压缩上下文");
compactBtn.innerHTML =
  '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" focusable="false"><path d="M2.5 4.5h11M2.5 11.5h11" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><path d="M6.3 6.9 8 8.6l1.7-1.7M6.3 9.1 8 7.4l1.7 1.7" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="btn-compact-label">压缩上下文</span>';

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

// Issue #58 B-⑧：压缩在途本地标志（busy 态单源）。驱动源 = compaction_start/end 事件翻译的
// toast 文本（宿主零新增协议事件 → webview 侧在 toast 接入点同文联动，双面同源收敛）。
let compactionInFlight = false;

/** B-⑧ 压缩钮态收敛单源：busy（压缩中…）/ running（禁用：pi compact 先 abort 当前运行）/ 常态。
 *  Issue #116：卡内动作行带文字标签——三态文案随 title/aria 同源同步（旁挂图标单源时代的
 *  textContent 空面锚随迁卡退役，标签面 = .btn-compact-label 单点）。 */
export function refreshCompactBtn(): void {
  const labelEl = compactBtn.querySelector(".btn-compact-label");
  if (compactionInFlight) {
    compactBtn.disabled = true;
    compactBtn.title = "上下文压缩中…";
    compactBtn.setAttribute("aria-label", "上下文压缩中");
    compactBtn.classList.add("compacting");
    if (labelEl) labelEl.textContent = "上下文压缩中…";
  } else if (isRunning()) {
    compactBtn.disabled = true;
    compactBtn.title = "运行中不可压缩（会中断本轮，结束后再试）";
    compactBtn.setAttribute("aria-label", "压缩上下文（运行中不可用）");
    compactBtn.classList.remove("compacting");
    if (labelEl) labelEl.textContent = "运行中不可压缩";
  } else {
    compactBtn.disabled = false;
    compactBtn.title = "压缩上下文（生成前情摘要释放窗口）";
    compactBtn.setAttribute("aria-label", "压缩上下文");
    compactBtn.classList.remove("compacting");
    if (labelEl) labelEl.textContent = "压缩上下文";
  }
}

/** A-④ 生成速度文本：<10 一位小数（"8.3"），≥10 取整（"43"）。 */
function formatSpeed(v: number): string {
  return v < 10 ? v.toFixed(1) : String(Math.round(v));
}

/** token 缩写（format.ts 同口径：k/M 一位小数去尾 0；本地副本——format.ts 消费域留在 main）。 */
export function compactTokenCount(n: number): string {
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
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
    `当前模型：${currentModelRef() || "(未设置)"} · thinking ${currentThinkingLevelRef() || "—"}`,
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

/** Issue #116：卡尾动作行（.usage-card-actions = 分隔线 + 压缩钮殿后整宽）——两路径恒挂
 *  （有明细/无明细两分支同源殿后）；compactBtn 为模块级单例，innerHTML 清场仅解挂不
 *  灭活（监听器/禁用态/busy 类随节点存活），每次重建后重挂即复用。 */
function appendUsageCardActions(): void {
  const actions = document.createElement("div");
  actions.className = "usage-card-actions";
  actions.appendChild(compactBtn);
  usageCardEl.appendChild(actions);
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
    appendUsageCardActions(); // Issue #116：无明细路径动作行恒挂（两分支同源殿后）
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
  appendUsageCardActions(); // Issue #116：有明细路径动作行殿后（明细行全量渲染后收尾）
}

/** Issue #79：卡展开收起单源（aria-expanded 于计量表 + 卡 hidden 切换）。
 *  展开即重聚（renderUsageCard）——开卡时内容恒新（快照重建，置底快照语义与双 A-③/④ 同源）。 */
function setUsageCardOpen(open: boolean): void {
  usageCardOpen = open;
  usageEl.setAttribute("aria-expanded", open ? "true" : "false");
  if (open) {
    renderUsageCard();
    usageCardEl.hidden = false;
    motionEnter(usageCardEl); // Issue #156/#158（批 M4）：弹层家族入场编排（rAF 批 + 强制布局）
  } else {
    // Issue #158（批 M4）：出场编排——过渡完成（transitionend 校验 + 80ms 兜底）才置 hidden；
    // 门控关 = 零延迟直置（既有同步语义）。usageCardOpen 已先行置 false：在途窗口外点/收起幂等。
    motionExit(usageCardEl, () => {
      usageCardEl.hidden = true;
    });
  }
}

/** Issue #79：卡外点击收起（全局 click 接线；卡内/计量表内点击不收）。 */
export function handleUsageCardDismiss(target: EventTarget | null): void {
  if (!usageCardOpen) return;
  if (target instanceof Node && (usageCardEl.contains(target) || usageEl.contains(target))) return;
  setUsageCardOpen(false);
}

/** Issue #176（批 L）：usage 弧显示值追赶器（目标 = 权威整数百分比；弧视觉面插值）。
 *  研发定夺留痕（追赶档）：速率 0.5 百分点/ms 高于弧值域（0..100 → |Δ|/rate ≤ 200ms 恒落
 *  SMOOTH_CHASE_MIN_MS 400ms 档之下）= 固定追赶时长档 ~400ms（Issue 方案节字面锚；rAF
 *  60fps ≈ 24 步线性逼近）；maxChaseMs = 400 = 界内恒 400ms（回落/定格走 snap 路径不经此界）。 */
const usageArcCounter = createSmoothCounter({ maxRatePerMs: 0.5, maxChaseMs: 400 });

/** Issue #176：usage 弧显示值自续 rAF 句柄（caret.ts pending+rAF 同构先例；静止即自停）。
 *  【#178 重锚归因】句柄升格为追赶 + 外推双职责共用（单帧环单源——追赶（#176）与速率外推
 *  （#178）同为弧显示值驱动面，共乘同帧设施零第二环）。 */
let usageArcRaf: number | null = null;

/** Issue #178（批 O3）：样本停更停摆窗（研发定夺留痕：Issue 方案 3「建议 30s」字面采纳）。
 *  语义双联：①样本停更超窗 = 无增量证据 → 停摆走秒（不杜撰）；②外推封顶包络——外推增量恒
 *  ≤ 速度 × 超窗（显示值上界 = 权威值 + 速度 × 超窗，Issue 方案 3「封顶包络」字面）。
 *  导出可测常量（#155 TOOL_STALLED_AFTER_MS 先例形态）；门禁判据一律测试侧字面量独立锚定（P-18）。 */
export const USAGE_EXTRAP_STALE_MS = 30_000;

/** Issue #178（批 O3）：外推增量（百分比）单源纯函数——显示值 = 追赶基值 + 本增量。
 *  增量 = 实测速率（liveSpeed tok/s → 每秒窗口百分比：liveSpeed × 100 / 窗口）×
 *  自最近权威样本经过时长（裁停摆窗——封顶包络；帧间隔尖峰/隐藏窗恢复尖峰同被包络接住）。
 *  零外推三路径（Issue 验收 3 字面）：非 running / liveSpeed === null（无测量不杜撰——A-④
 *  「无测量轮不显速度」同构）/ 无样本基线；样本同拍（elapsed ≤ 0）零增量。样本到达即自然
 *  归零重计（基线随 lastUsageSample 更新——校正后无双重计数）。 */
function usageExtrapIncrementPercent(at: number): number {
  if (!isRunning() || liveSpeed === null || lastUsageSample === null) return 0;
  if (lastUsageContextWindow === null || lastUsageContextWindow <= 0) return 0;
  const sinceSampleMs = at - lastUsageSample.at;
  if (sinceSampleMs <= 0) return 0;
  const cappedMs = Math.min(sinceSampleMs, USAGE_EXTRAP_STALE_MS);
  return ((liveSpeed * 100) / lastUsageContextWindow) * (cappedMs / 1000);
}

/** Issue #176：弧视觉面单源渲染（dashoffset/aria-valuenow/tier 随显示值驱动——#176 方案 2②；
 *  定格/回落路径传入整数权威值时与既有计算式逐字节一致：valuenow = String(round(v))、
 *  dashoffset = 100-clamp(v)、tier = usageTier(v)）。【#178 重锚归因】外推在途传入追赶基值 +
 *  外推增量的合成显示值（外推仅驱动弧视觉三属性——本函数即三属性单源；valuetext/title/
 *  信息卡恒权威数字不经此，Issue 方案 4 语义纪律）。 */
function renderUsageArc(displayPercent: number): void {
  usageRingEl.setAttribute("aria-valuenow", String(Math.round(displayPercent)));
  usageRingFillEl.setAttribute("class", usageTier(displayPercent));
  // Issue #109 dashoffset 计算式保持：(1-percent)*100 ≡ 100-percent（裁 0..100——超窗满环不外溢；
  // #176 追赶中传显示浮点值——弧长连续线性增长）
  usageRingFillEl.setAttribute("stroke-dashoffset", String(100 - Math.min(100, Math.max(0, displayPercent))));
}

/** Issue #176 追赶 + #178 速率外推：弧显示值驱动帧环（rAF 帧设施自续——非 setInterval/timeout
 *  定时器；每计数面零新开定时器，#155 共乘先例同族；#177 计时面 setInterval ticker 为异质
 *  驱动面——本域保持 rAF（#176 同构字面））。帧内 advance 线性推进追赶显示值；外推在途
 *  （running + liveSpeed 非空 + 样本未停更超窗）叠加外推增量重渲染弧（秒表式连续爬升——
 *  非整秒跳格）；两驱动面皆静止即停（静止零开销）；隐藏窗 rAF 停摆时显示值冻结于中途，显形
 *  恢复后追赶 elapsed 超窗 → p=1 精确落值权威目标（#176 语义回归），外推增量按真实墙钟
 *  追平（停更超窗则停摆冻结——不杜撰）。 */
function scheduleUsageArcFrame(): void {
  if (usageArcRaf !== null) return;
  usageArcRaf = requestAnimationFrame(() => {
    usageArcRaf = null;
    const now = Date.now();
    const chasing = !usageArcCounter.isSettled(); // #176：权威追赶在途
    const walking =
      isRunning() &&
      liveSpeed !== null &&
      lastUsageSample !== null &&
      now - lastUsageSample.at < USAGE_EXTRAP_STALE_MS; // #178：速率外推在途（停更超窗停摆）
    if (!chasing && !walking) return; // 静止零开销：非追赶非外推零帧（挂起帧零动作）
    renderUsageArc(usageArcCounter.advance(now) + (walking ? usageExtrapIncrementPercent(now) : 0));
    scheduleUsageArcFrame(); // 任一驱动面在途：帧自续
  });
}

/** Issue #176：空态撤销在途帧环（无数据不杜撞 0——挂起帧不再渲染中途值）；【#178 重锚】
 *  追赶 + 外推双驱动同撤（空态弧面零中途值覆盖）。 */
function cancelUsageArcFrame(): void {
  if (usageArcRaf !== null) {
    cancelAnimationFrame(usageArcRaf);
    usageArcRaf = null;
  }
}

function refreshUsage(totalTokens: number | null, contextWindow: number | null): void {
  // Issue #109：常驻微文本对退役（可见文本面 = 环形进度弧；数值收进 hover title +
  // aria-valuetext + #79 信息卡三口）。空态 = 底环 muted 满环零进度弧（不闪 0 不杜撰）。
  const tokensKnown = totalTokens !== null && typeof totalTokens === "number";
  const windowKnown = contextWindow !== null && typeof contextWindow === "number" && contextWindow > 0;
  if (!tokensKnown || !windowKnown) {
    usageArcCounter.reset(); // Issue #176：空态重置（下一已知值按首值 snap——不杜撞 0 起点）
    cancelUsageArcFrame(); // Issue #176：在途帧环撤销（空态面不被中途值覆盖；【#178 重锚】追赶+外推双撤）
    usageRingEl.removeAttribute("aria-valuetext"); // Issue #122（U-14）：valuetext 迁环本体后的空态撤除面
    usageRingEl.removeAttribute("aria-valuenow"); // 空数据态不杜擒值（不闪 0）
    usageRingFillEl.setAttribute("class", "usage-ring-fill");
    usageRingFillEl.setAttribute("stroke-dashoffset", "100"); // (1-0)*100 → 零弧：底环满环即空态语义
    usageEl.title = usageTitleText(totalTokens);
    return;
  }
  const percent = Math.round((totalTokens / contextWindow) * 100);
  const remaining = Math.max(0, contextWindow - totalTokens);
  const remainingText = `剩 ${compactTokenCount(remaining)}`;
  // Issue #81：余量/百分比收敛入 aria-valuetext（无障碍面保留全量描述；#109 可见文本退役后唯一全量文本口）
  // Issue #122（U-14）：valuetext 自可交互元素（button）迁环本体——ARIA 1.2 aria-valuetext
  // 支持角色不含 button（仅 meter/progressbar/scrollbar/separator/slider/spinbutton），
  // 挂 button = AT 宣告链失效风险；meter ∈ 支持角色且环在位（valuemin/max/now 族同载体，
  // 环为钮内容子树——AT 达钮时依序宣告环 meter 值语义，全量描述不丢）。
  // 【批 L/#176 定夺留痕】aria-valuetext 与 hover title 恒权威口径：悬停/AT 读值通道呈真实数
  // （插值仅为弧视觉面，不模糊数据事实——#81/#122 全量描述语义零改动）；仅弧视觉三属性
  // （dashoffset/aria-valuenow/tier）随显示值驱动（#176 方案 2② 字面）。【#178 重锚归因】该恒
  // 权威口径跨外推面延续：速率外推仅驱动弧视觉三属性（renderUsageArc 单源），本两通道与
  // #79 信息卡恒权威数字——外推增量不模糊数据事实（Issue 方案 4 字面）。
  usageRingEl.setAttribute("aria-valuetext", `${formatContextUsage(totalTokens, contextWindow)} · ${remainingText}`);
  // 【#178（批 O3）】外推基点重定：样本到达瞬间屏上弧值 = 追赶基值 + 外推增量（增量以旧样本
  // 基线计——正是屏上在显值）——以该有效显示值为新追赶/snap 起点（秒表连续性：样本校正不
  // 回跳；随后 lastUsageSample 更新 → 增量归零重计，权威校正无双重计数）。在途判据 = 帧环在续
  // （usageArcRaf 非空——外推帧自续时恒真）：空态重置（帧环已撤）后首值仍按首值 snap 口径，
  // 不被重定路径劫持为「0+增量」起点（#176 空态后首值即达语义保持）。
  if (usageArcRaf !== null) {
    const extrapInc = usageExtrapIncrementPercent(Date.now());
    if (extrapInc > 0) {
      usageArcCounter.setTarget(usageArcCounter.display + extrapInc);
      usageArcCounter.snap();
    }
  }
  // Issue #176（批 L）数值插值消费面 ②：增值面（running 且权威值增长）走显示值线性追赶
  // （rAF 帧驱动 + 首值/在途起点即刻上屏）；回落（压缩后回落/会话切换）、非运行态、同值幂等
  // → 立即 snap 权威值（零漂移——回落/上下文重置为权威切换非增值流，插值域 = 增长面留痕；
  // 定格路径：run_state 离开 running 时经本函数单源重渲染，见 setRunState）。【#178 重锚归因】
  // 外推在途时上方基点重定已把屏上有效显示值并入基值——本分支判据/渲染零改动即得「外推超
  // Shoot（显示值 > 权威目标）走回落 snap」语义（Issue 方案 2 字面：回落本就 snap——零冲突）；
  // 数值插值属信息可读性域非装饰动效——#157 三层门控不适用（门控关数值仍线性追赶，#176 方案 4 留痕）。
  if (isRunning() && percent > usageArcCounter.display) {
    usageArcCounter.setTarget(percent);
    renderUsageArc(usageArcCounter.display); // 首值即达/在途起点即刻上屏（追赶帧续推；【#178】外推增量随帧环叠加）
    scheduleUsageArcFrame();
  } else {
    usageArcCounter.setTarget(percent);
    usageArcCounter.snap();
    renderUsageArc(usageArcCounter.display);
  }
  // Issue #81/#107：hover title 三行聚合（tokens / 模型+thinking / 会话名 [+ 实时 tok/s]）
  usageEl.title = usageTitleText(totalTokens);
}

// ---------- A-④ 生成速度（usage_info 相邻样本差值算 tok/s，webview 侧零协议改动） ----------

export function handleUsageInfo(totalTokens: number | null, contextWindow: number | null, usage: UsageBreakdown | undefined): void {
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
  // 【#178（批 O3）】速率外推帧环起表（幂等——在途帧零新开；liveSpeed 非空 = 有实测速率）。
  // 追赶面已由 refreshUsage 分支自行起表；本挂点覆盖 snap 分支后的纯外推续走（校正定格后
  // 弧继续按实测速率爬升——秒表式连续走秒主路径）。
  if (liveSpeed !== null) scheduleUsageArcFrame();
  // Issue #107：状态行退役后 tok/s 段随用量 title 重聚（liveSpeed 已更新——段值取当拍实测；
  // refreshUsage 先行重聚的是旧值，此处覆盖为当拍值）。
  usageEl.title = usageTitleText(totalTokens);
}

// ---------- 【批 N 域搬迁】main.ts 消费面钩子（体 = 原 main.ts 语句逐字；零逻辑改动） ----------

/** A-④：新一轮速度基线重置（setRunState starting 分支原 body——定格值保留至被新测量替换）。 */
export function resetUsageSpeedBaseline(): void {
  lastUsageSample = null;
  liveSpeed = null;
}

/** A-④ 完成定格（setRunState wasRunning&&!running 块原前两行——原位逐字）。 */
export function freezeUsageSpeedOnRunEnd(): void {
  frozenSpeed = liveSpeed;
  liveSpeed = null;
}

/** Issue #176（批 L）定格 snap（同块原 refreshUsage 调用行——原位逐字）。 */
export function snapUsageMeterOnRunEnd(): void {
  refreshUsage(lastUsageTokens, lastUsageContextWindow);
}

/** Issue #79：卡在开时运行态翻转重聚（setRunState 原条件调用逐字）。 */
export function rerenderUsageCardIfOpen(): void {
  if (usageCardOpen) renderUsageCard();
}

/** title 三行聚合收敛单源（原 main.ts :1090/:1144/:2794 三点直写 usageEl.title 逐字）。 */
export function refreshUsageMeterTitle(): void {
  usageEl.title = usageTitleText(lastUsageTokens);
}

/** toast 分支压缩 busy 联动（原 compactionInFlight 赋值 + refreshCompactBtn 两行逐字）。 */
export function applyCompactionBusy(busy: boolean): void {
  compactionInFlight = busy;
  refreshCompactBtn();
}

/** error 分支压缩失败 busy 收敛（原条件块逐字——非在途零动作）。 */
export function clearCompactionIfInFlight(): void {
  if (compactionInFlight) {
    compactionInFlight = false;
    refreshCompactBtn();
  }
}

/** Issue #79：Esc 收卡（原 keydown Escape 条件块逐字——菜单在开时菜单优先收，不互斥）。 */
export function closeUsageCardOnEscape(): void {
  if (usageCardOpen) {
    setUsageCardOpen(false);
    usageEl.focus();
  }
}


// ---------- 压缩点击接线（原 main.ts :1747-1751 搬迁——compactBtn/post 域内单源） ----------
// Issue #58 B-⑧：一键压缩点击（宿主 #46 守卫吞并在途重复；webview 侧 disabled 兑底幂等）
compactBtn.addEventListener("click", () => {
  if (compactBtn.disabled) return;
  post({ kind: "request_compact" });
});
