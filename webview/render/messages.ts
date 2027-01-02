// 消息流渲染：Markdown 正文 / thinking 折叠 / 工具调用卡片。
// 渲染策略（Issue #146 批 M3a 升级）：*_delta 追加到对应内容块（流式）；正文与 thinking 共用
// 同一增量渲染器实例族（webview/render/streamText.ts——稳定前缀 + 尾段增量）：块切分器
// （blockSplitter.ts，#145）boundary 之前渲染一次进 DOM 永不重触，仅尾段每 tick 重渲染——
// 单帧重析量 = 尾段长度，告别全文重析（#39/R-05 根治闭环）；三档自适应节流（≤8KB rAF 按帧
// 合批（#D-09 平滑域保持）/ 8–32KB 50ms / >32KB 100ms）；隐藏跳过 + 完成强刷；三级降级
// （#148：增量→全量→纯文本，流式永不崩 UI）；高亮去耦（#147：markdown.ts 签名缓存 +
// pending 标记 + 独立 200ms 定时器）。
// message_final 整体替换该消息 DOM（权威终稿，全量重排兜底，终态一致）；大输出仅保留尾部
// （outputTruncated 标记）。
// Issue #53 阶段二（工具卡类型化渲染 + 活动分组 + 耗时显示）：类型化 body 分派 / 连续工具流
// 分段（#89 同名段 → #110 聚合 v2 跨名混排段）/ elapsed 定格交接仅在 finalize 与终稿后状态事件（#D-04 迟到 toolcall_status）
// 执行——一次性、事件驱动低频，流式热路径零进入；R37 rAF/节流分档与 thinking rAF 合批域
// 零触碰（验收 5 性能红线）。
// Issue #177（批 M）：计时显示秒表式连续流动——工具卡 elapsed + thinking 标签两在计面
// 共乘单源 flowTicker（100ms 拍，0.1s 显示位每拍必变；#53 500ms / #164 1s 阶跳退役；
// stalled 检测挂点随迁；定格 snap / 跨终稿交接 / 无时源零显示语义零变化）。
// Issue #199（批 P6）：组卡聚合耗时流动——flowTicker 家族第四消费面（组头 elapsed 段经
// createFlowElapsed 公共底座订阅：运行期成卡空窗与无 tick 链恒不刷新缺口闭合；求和口径 =
// 终态成员 frozenMs + 在途成员 now−startAt；#110/#129/#185/#191 既有组卡语义零改动）。
// Issue #217（批 P16）：thinking 字符计数刷新并入 onFlowTick 同拍（与计时 label 同拍 10Hz
// 连续变化——#164 500ms 节流随批退役；charSmooth 追赶斜率口径不变）+ Issue #218：计数大数
// 缩写（≥1 万 k / ≥100 万 M 一位小数去尾 0——formatThinkingCharCount 单源，流式计数面）。
// 批次 C 工具卡视觉三连（Issue #96/#88/#89，TASK-056）：#96 状态图标 SVG 化（emoji 六字符
// 残留全清）、#88 工具身份图标注册表 TOOL_ICONS（按 toolName 分派 + 扳手兜底）、#89 聚合升级
// （同名连续段 + 阈值 2 + 组头信息密度四要素）→ #110 聚合 v2（跨工具名混排均聚 + 分布
// chips + 末成员摘要，TASK-065）→ #129 聚合 v3（thinking 不再断段——折入组卡 + 组头「思考 × N"
// 计数 chip，批 J）。

import type { UiBlock, UiMessage } from "../../src/panel/messages";
import { d } from "../i18n";
import { openFenceMarkerOf } from "./blockSplitter";
import { formatHHmm } from "./format";
import {
  animateThinkingHeight,
  animateToolcardHeight,
  countWords,
  ELAPSED_FLOW_TICK_MS,
  REVEAL_STAGGER_CAP_MS,
  REVEAL_STAGGER_STEP_MS,
  REVEAL_ZONE_WORDS,
  THINKING_CHARS_SMOOTH_MAX_MS,
  THINKING_CHARS_SMOOTH_RATE_PER_MS,
} from "./motion";
import { FOLLOW_THRESHOLD_PX } from "./followState";
import { armPendingHighlightFromDom, escapeText, renderMarkdown } from "./markdown";
import { createSmoothCounter, type SmoothCounter } from "./smoothCounter";
import { StreamTextRenderer, type StreamTextHost } from "./streamText";

/** Issue #162（批 M4）：工具卡状态文案经 d() 单源（未知 status 回退原值——旧
 *  STATUS_LABELS ?? status 兑底口径保持；键表见 webview/i18n.ts 状态域）。 */
function statusLabel(status: string): string {
  const key = `tool.status.${status}`;
  const resolved = d(key);
  return resolved === key ? status : resolved;
}

/** Issue #96（U-05）：警示图标（三角+叹号）——消息级 errorMessage 行（messages.ts）与
 *  main.ts 错误卡标题/外部修改横幅/设置状态行错误态（警示字形三容）共用单源导出。 */
export const WARNING_ICON_D = "M8 2.5 13.5 13h-11zM8 6.5v3.5M8 12.2h.01";

/** Issue #96（U-05）：停止图标（方框）——消息级「已中止」标记行（aborted-marker）与
 *  toolcall aborted 态状态图标共用。 */
export const STOP_ICON_D = "M3.5 3.5h9v9h-9z";

/** Issue #96（U-05）状态图标族 D-path（emoji 四字符全清 → 内联 SVG；#47 视觉语言口径同源：
 *  16 视框 + stroke currentColor 1.7px + round cap/join，随 VS Code 主题变色）。四态形：
 *  running = 旋转盘（315° 弧，CSS 动画 .sd-spin；reduced-motion 静态降级——圆盘轮廓 + 文案
 *  仍自述进行中语义，#48 口径）、success = 对勾、error = 叉、aborted = 停止方框。 */
const STATUS_ICON_D: Record<string, string> = {
  running: "M13.5 8a5.5 5.5 0 1 1-1.61-3.89",
  success: "M3 8.5l3.5 3.5L13 4.5",
  error: "M4 4l8 8M12 4l-8 8",
  aborted: STOP_ICON_D,
};

/** Issue #47 工具卡图标路径：扳手轮廓（🔧 emoji → 内联 SVG）。几何沿 Lucide（ISC License，
 *  与本仓 MIT 兼容）wrench 24 基准 2/3 缩放至 16 视框。 */
const WRENCH_ICON_D =
  "M9.8 4.2a0.7 0.7 0 0 0 0 0.9l1.1 1.1a0.7 0.7 0 0 0 0.9 0l2.5-2.5a4 4 0 0 1-5.3 5.3l-4.6 4.6a1.4 1.4 0 0 1-2-2l4.6-4.6a4 4 0 0 1 5.3-5.3l-2.5 2.5z";

/** Issue #47 思考块图标路径：气泡轮廓（emoji → 内联 SVG，与扳手同规格——单一视觉体系）。
 *  几何沿 Lucide message-circle 24 基准 2/3 缩放至 16 视框。 */
const THINKING_ICON_D = "M5.3 13.3A6 6 0 1 0 2.7 10.7L1.3 14.7z";

// ---------- Issue #88 工具身份图标注册表（bash/read/edit/write/grep/find/ls + 扳手兜底） ----------

/** Issue #88：终端提示符图标（bash 卡 + shell 输出卡联动同源，main.ts 消费）。 */
export const TERMINAL_ICON_D = "M2.5 4.5 7 8l-4.5 3.5M9 11.5h4.5";
/** Issue #88：文档轮廓 + 文字行（read 只读语义）。 */
const FILE_TEXT_ICON_D = "M3.5 2h6l3 3v8.5h-9zM9.5 2v3h3M5.5 8h5M5.5 10.5h3.5";
/** Issue #88：笔（edit 修改语义：斜笔身 + 笔尖三角）。 */
const PENCIL_ICON_D = "M3.5 12.5l.8-3L11 2.8l2.2 2.2-6.7 6.7-3 .8z";
/** Issue #88：文档 + 加号（write 新建/写入语义）。 */
const FILE_PLUS_ICON_D = "M3.5 2h6l3 3v8.5h-9zM9.5 2v3h3M8 6.8v4.4M5.8 9h4.4";
/** Issue #88：放大镜（grep/find 检索语义：圆 + 柄）。 */
const SEARCH_ICON_D = "M2.2 7a4.8 4.8 0 1 0 9.6 0 4.8 4.8 0 1 0-9.6 0M10.4 10.4 13.8 13.8";
/** Issue #88：文件夹（ls 目录列举语义）。 */
const FOLDER_ICON_D = "M2 3.5h4l1.5 2H14v8H2z";

/** Issue #88 工具身份图标注册表：按 toolName 分派 D-path（规格沿 #47 口径：16 视框 +
 *  stroke currentColor 1.7px + Lucide ISC License 几何基准）。查表失败 → 扳手兜底
 *  （WRENCH_ICON_D 保留为 default，#47 交付面零回退）。边界（Issue #88「不做」节，正文权威）：
 *  文件语言图标（read .py → Python 语言角标）独立立项不实现——注册表键 = 工具名，与文件
 *  扩展名零耦合（TASK-056 边界豁留注记）。 */
export const TOOL_ICONS: Record<string, string> = {
  bash: TERMINAL_ICON_D,
  read: FILE_TEXT_ICON_D,
  edit: PENCIL_ICON_D,
  write: FILE_PLUS_ICON_D,
  grep: SEARCH_ICON_D,
  find: SEARCH_ICON_D,
  ls: FOLDER_ICON_D,
};

/** Issue #88：工具身份图标查表（查表失败 → 扳手兜底，静默零报错——Issue 验收 2）。 */
export function toolIconD(toolName: string): string {
  return TOOL_ICONS[toolName] ?? WRENCH_ICON_D;
}

/** Issue #88：组头成员工具图标集合（成员 toolName 序去重 + 前 3 个并列，超出由 buildToolGroup
 *  追加 +N 溢出段——#110 v2 混合段口径）。同名段恒收敛 1 枚；混合段（#110 聚合 v2 放开）
 *  按首次出现序去重前 3 并列。 */
export function toolGroupIconDs(toolNames: string[]): string[] {
  const seen = new Set<string>();
  const ds: string[] = [];
  for (const name of toolNames) {
    if (seen.has(name)) continue;
    seen.add(name);
    ds.push(toolIconD(name));
    if (ds.length === 3) break;
  }
  return ds;
}

// Issue #146（批 M3a）：R37 两常量（8KB rAF 线 / 80ms 单档节流）退役——收敛为三档节流参数
// （≤8KB rAF 按帧合批 / 8–32KB 50ms / >32KB 100ms），导出面迁 webview/render/streamText.ts
// TEXT_RENDER_* 四常量；正文渲染改稳定前缀+尾段增量（块切分器 #145 消费点），单帧重析量 =
// 尾段长度（与累计长度无关，#39 帧预算根治口径）；三级降级链 #148 在 streamText 基座。

// ---------- Issue #53 阶段二：工具卡类型化渲染 + 活动分组 + 耗时显示 ----------

/** Issue #53 阶段二 → Issue #89 → Issue #110 聚合 v2 → Issue #129 聚合 v3：连续工具流折叠
 *  为一行组卡的最小连续 toolcall 成员数（导出可测常量，R37 先例）。连续 {可聚 toolcall,
 *  thinking} 块的极大序列内 toolcall 成员（任意工具名混排）+ success 终态 + 用户未手动展开
 *  的卡 ≥ 此值才折叠；错误/中止卡与展开过的卡断段（错误具信息优先级不折入聚合，#89
 *  既有语义保持）；模型正文（text 块）为人类明示的唯一语义打断面（#110）；thinking 不再
 *  断段（#129 v3：think → tool → think → tool 为 agent 循环典型形态，穿插思考折入组卡
 *  ——thinking 不计数，阈值语义保持）。人类观感口径 = #89「多个工具调用会聚合到一个里面
 *  进行显示」（保守值 3 → 2 下调）+ #110「多次进行工具执行的时候均能够进行聚合（跨工具
 *  名混排），只有在模型回复了才会打断」+ #129「工具调用之间如果穿插了模型思考，我认为
 *  也可以合并」（thinking 是思考流非回复，不断段）。 */
export const TOOL_GROUP_MIN_RUN = 2;

/** Issue #53 阶段二：read 输出首尾预览行数 N（导出可测常量）。输出行数 > 2N → 折叠为
 *  首 N 行 + 展开钮 + 尾 N 行（点击展开全量）；≤ 2N 全量直出（折叠零收益不折叠）。 */
export const TOOL_READ_PREVIEW_LINES = 8;

/** Issue #53 阶段二：edit/write 行级 diff 折叠阈值（导出可测常量）。diff 行数超此值 →
 *  仅渲染首阈值行 + 展开钮（点击展开全量）；≤ 阈值全量直出。 */
export const TOOL_DIFF_COLLAPSE_LINES = 40;

/** Issue #155：工具卡卡顿诚实标记阈值（30s 无输出 delta → stalled 视觉态「无响应」；
 *  导出可测常量（#53 TOOL_ELAPSED_TICK_MS 先例形态——该常量已随 #177 流动化退役），
 *  门禁判据一律测试侧字面量独立锚定（P-18）。 */
export const TOOL_STALLED_AFTER_MS = 30_000;

// ---------- Issue #177（批 M）：计时显示秒表式连续流动——共乘单源 ticker ----------

/** Issue #177：流动 tick 订阅者（在计工具卡 / thinking 实例——onFlowTick 每拍回调）。
 *  全部订阅者共享一个 setInterval 驱动（#155 共乘先例的实例间升级）：N 卡并发 =
 *  1 ticker + N 订阅，卡片增删零新定时器（禁实例级独立 setInterval×N 并发爆炸面，
 *  Issue 方案 2「驱动必须共乘单源」）。 */
interface FlowTickSubscriber {
  /** 每流动拍回调（工具卡：elapsed 重算 + stalled 检测；thinking：标签流动重写）。 */
  onFlowTick(): void;
}

/** 在计订阅集（视图实例级生命周期：入册 = running 起表，退订 = 定格/无时源停摆）。 */
const flowSubscribers = new Set<FlowTickSubscriber>();

/** ticker 句柄 + 起表时全局 setInterval 引用（计时域锚——见 flowTickerEnsure 域校验）。 */
let flowTickerHandle: ReturnType<typeof setInterval> | null = null;
let flowTickerArmedWith: typeof setInterval | null = null;

/** 起表（惰性：首订阅起；域校验跨计时域重挂）。 */
function flowTickerEnsure(): void {
  // 域锚：句柄属「起表时点的全局 setInterval」——测试环境 fake timers / interval shim
  // 逐例切换计时域，旧域句柄随旧时钟死亡（永不再触发）；域引用变更即作废重挂（跨例
  // 模块级订阅集残留在零重启态下自恢复——不同域零误判）。同域句柄在表则零动作（幂等）。
  if (flowTickerHandle !== null && flowTickerArmedWith === setInterval) return;
  flowTickerHandle = setInterval(() => {
    // 快照遍历：拍内退订/定格（终态停摆/脱离文档自停）不扰动本拍迭代
    for (const subscriber of [...flowSubscribers]) subscriber.onFlowTick();
  }, ELAPSED_FLOW_TICK_MS);
  flowTickerArmedWith = setInterval;
}

/** 末订阅停表（idle 零悬挂 interval——既有「终态定格停摆」语义的 ticker 化）；
 *  跨域旧句柄跳过 clear（死亡时钟句柄不可清，盲清可误伤同号活定时器）。 */
function flowTickerStopIfIdle(): void {
  if (flowSubscribers.size > 0 || flowTickerHandle === null) return;
  if (flowTickerArmedWith === setInterval) clearInterval(flowTickerHandle);
  flowTickerHandle = null;
  flowTickerArmedWith = null;
}

/** 订阅（幂等）：入册 + 惰性起表。 */
function flowSubscribe(subscriber: FlowTickSubscriber): void {
  flowSubscribers.add(subscriber);
  flowTickerEnsure();
}

/** 退订：末订阅停表。 */
function flowUnsubscribe(subscriber: FlowTickSubscriber): void {
  flowSubscribers.delete(subscriber);
  flowTickerStopIfIdle();
}

/** Issue #155：stalled 态文案（Issue #162 重锚：消费点直查 d() 键表单源——键 tool.status.stalled；
 *  不作模块级常量快照（locale 热切换随查随生效）。 */

/** 工具卡计时态（Issue #53 阶段二耗时显示）：流式视图在终稿整体重建（message_final 替换 DOM）
 *  时经 captureTiming/adoptTiming 跨视图交接——终稿块不带时间戳（宿主协议零改动），唯一
 *  时源 = 流式视图的 Date.now 计时；历史重放无流式前驱 → 零耗时显示（不可知不杜撰）。 */
interface ToolTimingState {
  /** 计时起点（running 态有效；null = 无可信时源） */
  startAt: number | null;
  /** 终态定格耗时（null = 未定格） */
  frozenMs: number | null;
}

/** Issue #164（批 M4）：thinking 计时态（ToolTimingState 同构：跨终稿重建交接——终稿块不带
 *  时间戳（宿主协议零改动），唯一时源 = 流式视图 Date.now 计时；历史重放无流式前驱 →
 *  零耗时显示，不可知不杜撰）。 */
interface ThinkingTimingState {
  /** 计时起点（流式创建路径有效；null = 无可信时源） */
  startAt: number | null;
  /** 完成定格耗时（null = 未定格/无时源） */
  frozenMs: number | null;
}

/** Issue #53 阶段二终态判定（running 之外均为终态 = elapsed 定格触发点）。 */
function isTerminalToolStatus(status: string): boolean {
  return status !== "running";
}

/** Issue #53 阶段二耗时格式：秒一位小数（#177：0.1s 精度显示位 + 100ms 流动刷新 = 每拍必变位，
 *  秒表连续判据；精度格式零变化，仅刷频升级）。【批 P6/#198/#199 导出单源】run 级秒表
 *  （main.ts 载体）与组卡聚合求和（本模块 buildToolGroupCard）共同消费——格式单源防漂移
 *  （一处改动两消费面同漂）。 */
export function formatElapsed(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

/** Issue #198/#199（批 P6）：flowTicker 家族公共流动底座读值——ms = 当前应显毫秒数，
 *  live = 是否仍有在计成员（true = 保持订阅流动；false = 全员终态定格，退订停摆）；
 *  null = 零计时面（清空显示 + 退订）。 */
export interface FlowElapsedRead {
  ms: number;
  live: boolean;
}

/** Issue #198/#199（批 P6）：flowTicker 家族第三/四消费面公共底座（#177 共乘纪律零新
 *  计时器——订阅 flowSubscribers 单源，实例仅持读函数 + 显示元素）。
 *  · read() 每拍重算（非累计增量——显形后首拍即权威值，#177 降级面口径延续）；
 *  · isConnected 自清理（#177 ToolCardView.tick 同构：脱离文档自退订防悬挂长鸣——组卡
 *    销毁路径 resetToolFlowAggregation/clearMessages 旧卡整链丢弃后至多 100ms 自清）；
 *  · live=false 终态定格：终值常驻 + 退订（末订阅停表）；
 *  · null：零计时面清空（历史重放无时源不杜撰语义——#53 口径延续）。 */
class FlowElapsedView implements FlowTickSubscriber {
  constructor(
    private readonly target: HTMLElement,
    private readonly read: () => FlowElapsedRead | null,
    private readonly format: (ms: number, live: boolean) => string
  ) {}

  /** 评估一次 + 按需挂/退订（构造点与状态翻转点直调——start/freeze 两态单源入口）。 */
  refresh(): void {
    const value = this.read();
    if (value === null) {
      this.stop();
      this.target.textContent = "";
      return;
    }
    this.target.textContent = this.format(value.ms, value.live);
    if (value.live) flowSubscribe(this);
    else this.stop();
  }

  /** 流动拍回调（共乘 ticker 驱动——elapsed 重算 + 脱离文档自退订）。 */
  onFlowTick(): void {
    if (!this.target.isConnected) {
      this.stop(); // 组卡销毁/会话清场：脱离文档即停（#177 同构——悬挂长鸣防线）
      return;
    }
    this.refresh();
  }

  private stop(): void {
    flowUnsubscribe(this);
  }
}

/** Issue #198/#199（批 P6）：流动 elapsed 视图工厂——返回 refresh 句柄（调用方生命周期
 *  单源：#198 = setRunState 起表/定格；#199 = buildToolGroupCard 构造点 + 每拍自续）。 */
export function createFlowElapsed(
  target: HTMLElement,
  read: () => FlowElapsedRead | null,
  format: (ms: number, live: boolean) => string
): { refresh(): void } {
  const view = new FlowElapsedView(target, read, format);
  return { refresh: (): void => view.refresh() };
}

/** Issue #129 聚合 v3 混排段成员条目（原始块序）：toolcall 成员（组头计数/摘要/耗时/图标
 *  的数据源）+ 折入的 thinking 成员（组头仅计数入「思考 × N」，不计数阈值、不充当摘要/
 *  耗时/图标源）。 */
interface ToolGroupToolMember {
  kind: "toolcall";
  view: ToolCardView;
}

interface ToolGroupThinkingMember {
  kind: "thinking";
  view: ThinkingBlockView;
}

type ToolGroupMember = ToolGroupToolMember | ToolGroupThinkingMember;

// ---------- Issue #110/#129 组卡构造单源 + Issue #185（批 O3）跨消息段协调器 ----------

/** Issue #185：组卡展开态跨重建记忆（段随轮增量生长 → 卡逐轮重建；展开位以段首成员视图
 *  锚定——#53/#89 手动展开尊重口径的组卡面延续：展开不因成员并入丢失）。 */
const toolGroupOpenByFirstMember = new WeakMap<ToolGroupMember["view"], boolean>();

/** Issue #110 聚合 v2 组头（#89 形态升级——单名计数面退役）→ Issue #129 v3 混排段：
 *  工具分布 chips（toolcall 成员按工具名首现序计数——「bash × 2 · read × 1」）+ 「思考 × N」
 *  计数 chip（与分布 chips 同构——N = 段内折入 thinking 块数，N = 0 零渲染）+ 图标集合
 *  （#88 注册表前 3 去重并列 + 超出 +N 溢出段）+ 末成员摘要预览（恒取末 toolcall 成员）+
 *  总耗时求和（#89 交付面保持，无计时成员不计入）+ 展开/收起切换段；展开仍 details 平铺
 *  成员卡 + 折入的 thinking（原始块序，既有折叠 details 形态保持——FR-CHAT-03 面零改动）。
 *  【#185 重锚归因】自 MessageView 私有方法升模块单源——跨消息段协调器与单消息
 *  buildFinalNodes 两布局通道共源消费（头部语义跨消息延续：分布 chips / 思考×N（跨消息
 *  计数）/ 末成员摘要 / 总耗时求和均自成员全集导出，成员跨消息时语义自延续）；展开态随
 *  段首成员视图经 WeakMap 记忆（增量生长重建时延续手动展开位）。 */
function buildToolGroupCard(members: ToolGroupMember[]): HTMLElement {
  const toolMembers = members.filter((m): m is ToolGroupToolMember => m.kind === "toolcall");
  const thinkingCount = members.length - toolMembers.length;
  const wrap = el("div", "blk blk-toolcall-group");
  const details = el("details", "toolcard-group");
  // 【#185】展开态记忆恢复（增量生长重建卡——手动展开位跨重建延续）
  const firstMemberView = members[0]!.view;
  details.open = toolGroupOpenByFirstMember.get(firstMemberView) ?? false;
  const head = el("summary", "toolcard-group-head");
  // Issue #110：成员工具分布（首现序计数——分布 chips 数据源；#129：仅 toolcall 成员计数）
  const counts = new Map<string, number>();
  for (const member of toolMembers) {
    counts.set(member.view.memberToolName, (counts.get(member.view.memberToolName) ?? 0) + 1);
  }
  const distinctNames = [...counts.keys()];
  const icons = el("span", "toolcard-group-icons");
  for (const dpath of toolGroupIconDs(distinctNames)) {
    const icon = el("span", "toolcard-icon");
    icon.appendChild(svgIcon(dpath));
    icons.appendChild(icon);
  }
  if (distinctNames.length > 3) {
    icons.appendChild(el("span", "toolcard-group-icons-more", `+${distinctNames.length - 3}`));
  }
  head.appendChild(icons);
  const chips = el("span", "toolcard-group-chips");
  for (const name of distinctNames) {
    chips.appendChild(el("span", "toolcard-group-chip", `${name} × ${counts.get(name)}`));
  }
  // Issue #129：「思考 × N」计数 chip（与 #110 分布 chips 同构；N = 0 零渲染）
  if (thinkingCount > 0) {
    chips.appendChild(el("span", "toolcard-group-chip", d("tool.group.thinking", { n: thinkingCount })));
  }
  head.appendChild(chips);
  head.appendChild(el("span", "toolcard-group-summary", toolMembers[toolMembers.length - 1]!.view.memberSummary));
  // 【#199（批 P6）重锚】组卡 elapsed 接 flowTicker 家族（共乘单源零新计时器）：
  // 修向 = 运行期成卡 elapsed 空窗 + 无 tick 链恒不刷新（#191 前移聚合暴露的缺口——
  //  成卡时成员全 running（frozenMs=null）旧一次性渲染恒空文本，成员逐个完成也无 relayout
  //  触发永不刷新）。新口径：running 成员在位 = Σ(终态成员 frozenMs + 在途成员 now−startAt)
  //  流动求和（每拍 0.1s 位必变——#177 秒表口径）；全成员终态定格终值退订；无计时成员
  //  （历史重放）零显示不杜撞（#53 口径零变化）。求和面读成员视图实时读取器
  //  （memberFrozenMs/memberLiveMs——#D-04 迟到 status 经组内就地刷新后下一拍自然重算）；
  //  段生长重建卡 = 新订阅者随新卡（旧卡脱离文档 isConnected 自退订——#177 同构）；
  //  卡复用（成员序列全等）= 同一订阅者持续在表（成员视图恒等——实时读取器照常新鮮）。
  const elapsedEl = el("span", "toolcard-group-elapsed");
  const groupElapsed = createFlowElapsed(
    elapsedEl,
    (): FlowElapsedRead | null => {
      let sum = 0;
      let hasTiming = false;
      let anyLive = false;
      for (const member of toolMembers) {
        const frozen = member.view.memberFrozenMs;
        if (frozen !== null) {
          sum += frozen;
          hasTiming = true;
          continue;
        }
        const liveMs = member.view.memberLiveMs;
        if (liveMs !== null) {
          sum += liveMs;
          hasTiming = true;
          anyLive = true;
        }
      }
      return hasTiming ? { ms: sum, live: anyLive } : null;
    },
    (ms: number): string => formatElapsed(ms)
  );
  groupElapsed.refresh(); // 构造点首评（终态/无时源面恒零订阅；运行期成卡即起表流动）
  head.appendChild(elapsedEl);
  const toggle = el("span", "toolcard-group-toggle");
  const setToggle = (): void => {
    toggle.textContent = details.open ? d("tool.group.collapse") : d("tool.group.expand");
  };
  details.addEventListener("toggle", () => {
    toolGroupOpenByFirstMember.set(firstMemberView, details.open); // 【#185】展开态记忆（重建延续）
    setToggle();
  });
  setToggle();
  head.appendChild(toggle);
  const body = el("div", "toolcard-group-body");
  // #129：原始块序平铺 tool 卡 + 折入的 thinking（thinking 既有折叠 details 形态零改动）
  for (const member of members) body.appendChild(member.view.root);
  details.appendChild(head);
  details.appendChild(body);
  wrap.appendChild(details);
  // Issue #188（批 P2）：组卡展开/收回高度动画（animateDetailsHeight 家族消费面②——
  // .toolcard-group body）。#181 拦截协议同构：summary click → preventDefault（取消原生
  // 瞬时切换）→ 高度插值动画（门控关瞬间到位）→ 完成后置 open。真实浏览器 summary 键盘
  // 激活（Enter/Space）同为 summary click 派发同被覆盖——ARIA disclosure 语义保持（open
  // 程序化切换）。#185 展开态记忆/组头 toggle 语义零变化（toggle 事件仍随程序化 open 翻转
  // 派发）；在途幂等（sd-toolcard-anim 类在位零重入——半截反转防叠加）。
  let groupAnimInFlight = false;
  head.addEventListener("click", (e) => {
    e.preventDefault();
    if (groupAnimInFlight) return; // 在途幂等（#181 heightAnimInFlight 同构）
    if (details.open) {
      groupAnimInFlight = true;
      animateToolcardHeight(body, "closed", () => {
        groupAnimInFlight = false;
        details.open = false;
      });
    } else {
      details.open = true; // 先置 open（内容在位）再动画（#181 调用契约）
      groupAnimInFlight = true;
      animateToolcardHeight(body, "open", () => {
        groupAnimInFlight = false;
      });
    }
  });
  return wrap;
}

/** Issue #185（批 O3）：单消息终稿块处置快照（finalize 时冻结——#129 语义一致：迟到
 *  toolcall_status 不改判不触发重排）。member = 可聚成员（success toolcall / thinking——
 *  折入段不计数）；flat = 打断面（text（B 口径：模型叙述平铺可见，其后工具另起新段）/
 *  错误/中止卡（#89 信息优先级不折入）/ 展开豁免卡（#89 粘滞）/ 未知块——node null 零渲染）。
 *  【#191（批 P3）】冻结基础面分双通道：终稿面（finalize——success 终态判据保持，历史
 *  重放/既有回归零变化）+ 提前收拢面（flowCollectToolTurnEarly——「块类型 + 未手动展开」
 *  基础面，status 无关：收拢时恒 running、status 后到经 #D-04 路由组内就地刷新，收拢后
 *  永不回退平铺——人类定夺 B「事件即事实」口径）。
 *  【#221（批 P18）】flat 增 preamble 位（消息内叙述前言判据——本消息内位于首个 toolcall
 *  member 之前的 text：叙述可见性保持（平铺渲染位保序），但不终结在途段——本消息
 *  toolcall 与前段连成同段，跨消息聚合恢复；text-only 消息（无 toolcall member）与
 *  toolcall 后置 text 恒 false 照旧断段；非 text flat（错误/中止卡/展开豁免/未知块）恒
 *  false——#89 断段语义零触碰。判据推导见 toolTurnTextPreambles（两入口共源单源）。
 *  【#223（批 P20）】preamble 位语义扩展为「段中立 flat」：非邻接 thinking（后随 text /
 *  连串串尽消息尾——不作 member，见 toolTurnThinkingMembers）以 preamble=true 独立渲染于
 *  其正文上方（#181/#194 折叠 details 形态零改动），同前言 text 不终结在途段（独立思考窗
 *  与组卡共存——聚合面不因思考窗在位漂移）。#221 前言判据面零触碰（text 位计算不变）。 */
type ToolTurnBlockDisposition =
  | { kind: "member"; member: ToolGroupMember }
  | { kind: "flat"; node: HTMLElement | null; preamble: boolean };

/** Issue #185：段布局缓存（上一次重排的段清单——成员序列全等即复用既有卡实例，防已收口
 *  段逐轮 finalize 重建 DOM churn；生长段（末成员新增）重建）。 */
interface FlowToolSegmentLayout {
  host: MessageView;
  members: ToolGroupMember[];
  card: HTMLElement | null;
}

/** Issue #185：run 内工具中间轮视图序（跨消息虚拟块序列数据源——每轮 finalize 追加；
 *  模块级单例 = 当前会话当前 run 在途段）。 */
let flowToolTurnViews: MessageView[] = [];
/** Issue #185：段布局缓存（见 FlowToolSegmentLayout 注）。 */
let flowPreviousSegments: FlowToolSegmentLayout[] = [];

/** Issue #185：跨消息段聚合复位（run 边界单源——user 消息 finalize / 终轮 finalize 内调；
 *  导出面 = 会话切换/测试基线显式复位钩子——clearMessages 后旧视图离线由 relayout 自愈
 *  兜底，宿主无需接线）。 */
export function resetToolFlowAggregation(): void {
  flowToolTurnViews = [];
  flowPreviousSegments = [];
}

/** Issue #221（批 P18）：消息内叙述前言判据单源（终稿面 flowAppendToolTurn 与提前收拢面
 *  flowCollectToolTurnEarly 共源消费——勿双轨漂移）。判据：本消息存在 toolcall member 且
 *  text 块位于其前 → 前言（B 口径细化：叙述可见性保持——text 平铺渲染位保序；不断段——
 *  本消息 toolcall 与前段连成同段，跨消息聚合恢复）。text-only 消息（无 toolcall member——
 *  #185 ② 消息级叙述「前后各成段」口径）与 toolcall 后置 text（收束叙述——其后工具另起
 *  新段）恒非前言照旧断段；非 text 块恒非前言（错误/中止卡 #89 断段语义零触碰）。
 *  isToolcallMemberAt = 各入口自身 toolcall member 判据（终稿面 success 判据 / 提前收拢面
 *  status 无关——#191 既有设计差异，前言边界随各自 member 判据同面推导）。 */
function toolTurnTextPreambles(blocks: UiBlock[], isToolcallMemberAt: (index: number) => boolean): boolean[] {
  let firstToolcallMember = -1;
  for (let index = 0; index < blocks.length && firstToolcallMember < 0; index++) {
    if (isToolcallMemberAt(index)) firstToolcallMember = index;
  }
  return blocks.map((block, index) => block.type === "text" && index < firstToolcallMember);
}

/** Issue #223（批 P20）：thinking member 资格判据单源（终稿面 flowAppendToolTurn 与提前
 *  收拢面 flowCollectToolTurnEarly 共源消费——勿双轨漂移）。#191 折入判据自消息级收窄为
 *  块级邻接（用户澄清口径，Issue #223 权威）：thinking 后紧邻块为 toolcall member → 折入；
 *  thinking 后随正文（text 块——前言或收束）→ 不作 member（独立折叠态窗口渲染于其正文
 *  上方，#181/#194 自动收回口径）。同消息内连串思考视为一体（逆序走查传递）：串尾紧邻
 *  toolcall member → 整串折入；串后随 text / 错误中止卡 / 展开豁免卡 / 串尽消息尾 →
 *  整串独立平铺。isToolcallMemberAt = 各入口自身 toolcall member 判据（终稿面 success
 *  判据 / 提前收拢面 status 无关——#191 既有设计差异，邻接判定随各自 member 判据同面
 *  推导）。 */
function toolTurnThinkingMembers(blocks: UiBlock[], isToolcallMemberAt: (index: number) => boolean): boolean[] {
  const memberAt = new Array<boolean>(blocks.length).fill(false);
  for (let index = blocks.length - 1; index >= 0; index--) {
    if (blocks[index]!.type !== "thinking") continue;
    const next = index + 1;
    memberAt[index] =
      next < blocks.length && (isToolcallMemberAt(next) || (blocks[next]!.type === "thinking" && memberAt[next]!));
  }
  return memberAt;
}

/** Issue #185：工具中间轮 finalize 处置入口——块序走查成 disposition 快照冻结于消息视图，
 *  追加 run 视图序后全量重排。聚合时机红线保持：仅 finalize 事件驱动点进入（流式热路径
 *  零分组）；消息语义边界零改动：视图 id/blocks 表/计时交接均在 finalize 既有路径完成，
 *  本层纯展示聚合。
 *  【#191（批 P3）聚合时机前移——人类定夺 B】：本入口保持为「终稿面收拢」（success 终态
 *  判据零变化——历史重放 loadHistory → fromUiMessage 静态序、与流式实时序同构断言面零漂移）；
 *  流式实时路径的收拢点前移至 tool_execution_start 消费点（flowCollectToolTurnEarly ——
 *  宿主既有事件翻译链 final 后 status 事件，见 MessageView.toolcallStatus 接线注释）；
 *  两者共享入册幂等守卫与 relayout 单源。
 *  【#221（批 P18）】flat 位增前言标记（toolTurnTextPreambles 共源判据——终稿面 member
 *  判据下推导）：消息内首个 toolcall member 前的 text 不断段（跨消息聚合恢复），text-only /
 *  后置 text / 非 text flat 照旧断段。
 *  【#223（批 P20）】thinking member 资格自消息级收窄为块级邻接（toolTurnThinkingMembers
 *  共源判据——与前言边界同随本入口 member 判据推导，零双轨）：紧邻 toolcall member 的
 *  thinking 照旧折入（连串思考一体——串尾邻接整串折入）；后随 text / 串尽消息尾的
 *  thinking 不作 member（段中立 flat 独立渲染于其正文上方）。折入面（组卡「思考 × N」
 *  计数 / 上置块序）零变化——仅判定面收窄。 */
function flowAppendToolTurn(view: MessageView, message: UiMessage, views: Array<BlockView | null>, expandedToolCallIds: Set<string>): void {
  // #221：终稿面 toolcall member 判据（单源闭包——member 分类与前言边界共指，零双轨）
  const isToolcallMemberAt = (index: number): boolean => {
    const block = message.blocks[index]!;
    const v = views[index];
    return v instanceof ToolCardView && block.type === "toolcall" && block.status === "success" && !expandedToolCallIds.has(block.id);
  };
  const preambleAt = toolTurnTextPreambles(message.blocks, isToolcallMemberAt);
  // #223：邻接判定单源（thinking member 资格——终稿面 success member 判据下推导，零双轨）
  const thinkingMemberAt = toolTurnThinkingMembers(message.blocks, isToolcallMemberAt);
  const dispositions: ToolTurnBlockDisposition[] = [];
  message.blocks.forEach((block, index) => {
    const v = views[index];
    if (v instanceof ToolCardView && isToolcallMemberAt(index)) {
      dispositions.push({ kind: "member", member: { kind: "toolcall", view: v } });
      return;
    }
    if (v instanceof ThinkingBlockView && block.type === "thinking") {
      if (thinkingMemberAt[index]) {
        dispositions.push({ kind: "member", member: { kind: "thinking", view: v } }); // #129/#191：紧邻 toolcall 折入（跨消息延续）
        return;
      }
      // #223：非邻接思考 → 段中立 flat 独立窗（正文上方——#181/#194 折叠 details 形态零改动）
      dispositions.push({ kind: "flat", node: v.root, preamble: true });
      return;
    }
    dispositions.push({ kind: "flat", node: v ? v.root : null, preamble: preambleAt[index] });
  });
  flowRegisterToolTurn(view, dispositions);
}

/** Issue #191（批 P3）：工具中间轮提前收拢入口——tool_execution_start 消费点驱动（人类
 *  定夺 B：事件即事实，执行已经开始不存在预测错；收拢后永不回退平铺）。判据 = 「块类型 +
 *  未手动展开」基础面（status 无关：该时刻 status 尚未定、恒 running；status 后到经 #D-04
 *  既有路由在组卡内就地刷新——chips/摘要/状态面随 relayout 复用既有卡刷新通道，零重排闪烁）；
 *  text 块照常平铺断段（B 口径——模型叙述可见性保留，其后工具另起新段）；【#221（批 P18）
 *  细化】消息内首个 toolcall member 前的 text（叙述前言）不断段（前言标记随早收面 member
 *  判据同源推导——判据单源 toolTurnTextPreambles，与终稿面零双轨）；text-only / 后置 text /
 *  非 text flat 照旧断段。
 *  thinking 归属语境分界（人类两轮追加指令 + 数据亲证消歧）：工具中间轮 thinking 随本收拢
 *  点一并折入组卡、置工具卡上方——真实数据下中间轮 thinking 100% 块序首位（151/151），
 *  与原始块序恒重合；防御性注记：若未来出现 [toolCall, thinking] 中间轮形态（协议允许、
 *  pi 当前不产生），仍按上方置（归属 = 该轮工具段）——本入口对同消息内 member 序做稳定
 *  分区（thinking 前置于 toolcall，各自相对序保持）兑现；终轮 thinking 不折入（终轮非
 *  toolTurn 不入协调器——#185 终轮排除条款既有语义，零新规则）。
 *  【#223（批 P20）】折入资格 = 块级邻接（toolTurnThinkingMembers 共源——与终稿面零双轨）：
 *  紧邻 toolcall member 的 thinking（含连串一体）随收拢折入；后随 text / 串尽消息尾的
 *  thinking 不折入（段中立 flat 独立窗——#191 消歧的「中间轮 thinking 随段折入」收窄至
 *  邻接面：前言思考（后随正文）独立于正文上方，折入面计数/上置零变化）。 */
function flowCollectToolTurnEarly(view: MessageView): void {
  const message = view["finalToolTurnMessage"] as UiMessage | null;
  if (!message) return;
  // 手动展开豁免集（#89 粘滞语义前移面：final 后执行期展开过的卡不折入）
  const expandedToolCallIds = new Set<string>();
  for (const v of view["blocks"].values()) {
    if (v instanceof ToolCardView && v["userExpanded"]) expandedToolCallIds.add(v["toolCallId"]);
  }
  // #221：提前收拢面 toolcall member 判据（status 无关——#191 既有基础面；前言边界同源推导）
  const isToolcallMemberAt = (index: number): boolean => {
    const block = message.blocks[index]!;
    const v = view["blocks"].get(index);
    return v instanceof ToolCardView && block.type === "toolcall" && !expandedToolCallIds.has(block.id);
  };
  const preambleAt = toolTurnTextPreambles(message.blocks, isToolcallMemberAt);
  // #223：邻接判定单源（thinking member 资格——提前收拢面 status 无关 member 判据下推导）
  const thinkingMemberAt = toolTurnThinkingMembers(message.blocks, isToolcallMemberAt);
  // 块序走查（flat 位保序——text 断段语义保持；flat 节点 = 该块视图 root 原序直出）
  const memberAt: Array<ToolGroupMember | null> = [];
  const flatNodes: Array<HTMLElement | null> = [];
  // #223：非邻接思考 flat 标记（段中立位——快照重建按原块序索引消费，与前言位同或合并）
  const thinkingFlatAt: boolean[] = new Array<boolean>(message.blocks.length).fill(false);
  message.blocks.forEach((block, index) => {
    const v = view["blocks"].get(index);
    if (v instanceof ToolCardView && isToolcallMemberAt(index)) {
      memberAt.push({ kind: "toolcall", view: v }); // 基础面：块类型 + 未手动展开（status 无关）
      return;
    }
    if (v instanceof ThinkingBlockView && block.type === "thinking") {
      if (thinkingMemberAt[index]) {
        memberAt.push({ kind: "thinking", view: v }); // 提前收拢语境：紧邻 toolcall 随 tool_execution_start 一并折入
        return;
      }
      memberAt.push(null); // #223：非邻接思考 → 独立窗（不折入）
      flatNodes.push(v.root);
      thinkingFlatAt[index] = true;
      return;
    }
    memberAt.push(null);
    flatNodes.push(v ? v.root : null);
  });
  // 防御性上置（见函数注）：thinking 稳定前置到 toolcall 之前（各自相对序保持）——真实数据
  // 块序首位形态下与原始块序恒重合（零重排），[toolCall, thinking] 未来形态按上方置
  const ordered = [
    ...memberAt.filter((m): m is ToolGroupMember => m !== null && m.kind === "thinking"),
    ...memberAt.filter((m): m is ToolGroupMember => m !== null && m.kind === "toolcall"),
  ];
  // 快照重建：member 位消费上置后序、flat 位按原块序（#221：前言标记按原块序索引——flat
  // 位置不因 member 上置漂移；#223：非邻接思考同原块序索引合并段中立位）
  const dispositions: ToolTurnBlockDisposition[] = [];
  let memberIdx = 0;
  let flatIdx = 0;
  message.blocks.forEach((_block, index) => {
    if (memberAt[index] !== null) {
      dispositions.push({ kind: "member", member: ordered[memberIdx]! });
      memberIdx += 1;
      return;
    }
    dispositions.push({ kind: "flat", node: flatNodes[flatIdx] ?? null, preamble: preambleAt[index] || thinkingFlatAt[index] });
    flatIdx += 1;
  });
  flowRegisterToolTurn(view, dispositions);
}

/** 【#191（批 P3）】收拢入册单源（终稿面 finalize 与提前收拢 tool_execution_start 两入口
 *  共源）：快照冻结 + 自愈 + r37-O2 幂等守卫 + 全量重排——两入口仅判据面不同，入册/重排
 *  语义完全同构（幂等键 = 消息视图：同视图重复入册去重，dispositions 覆写幂等）。 */
function flowRegisterToolTurn(view: MessageView, dispositions: ToolTurnBlockDisposition[]): void {
  view["toolTurnDispositions"] = dispositions;
  // 自愈：离线残留视图整链丢弃（clearMessages 会话切换——旧视图 root 已离线即全链失效；
  // 本轮视图重放路径 finalize 先于 append，不在册不参与判定）。
  if (flowToolTurnViews.some((v) => !v.root.isConnected)) {
    flowToolTurnViews = [];
    flowPreviousSegments = [];
  }
  // r37-O2 守卫（微批快验）：重 finalize 窄路径幂等——同视图重复入册去重（chips 计数
  // 虚增防线：核验探针「bash × 2」→「× 3」形态;dispositions 覆写幂等,入册须同口径）。
  if (!flowToolTurnViews.includes(view)) flowToolTurnViews.push(view);
  flowRelayoutToolRun();
}

/** Issue #185：run 段全量重排（确定性重导出——每轮中间轮 finalize 一次）：①跨消息虚拟块序
 *  分段（成员/平铺交替，平铺即断段——【#221（批 P18）细化】消息内叙述前言 flat（首个
 *  toolcall member 前的 text）豁免断段：不终结在途段，本消息 toolcall 与前段连成同段 →
 *  跨消息聚合恢复；前言平铺渲染位保序——flat 节点按块序直出，卡渲染位 = 段首成员块位
 *  既有语义零变化；【#223（批 P20）】非邻接思考 flat 同豁免断段（段中立 preamble 位语义
 *  扩展——独立思考窗与组卡共存，聚合面不因思考窗在位漂移）；②段内 toolcall ≥
 *  TOOL_GROUP_MIN_RUN 建卡（跨消息组卡
 *  ——buildToolGroupCard 头部语义跨消息延续；1 工具段平铺阈值语义保持）；③各消息 body 重排
 *  （段宿主 = 段首成员所在消息：卡渲染位 = 段首成员块位；其余贡献消息全块入组零平铺节点 →
 *  壳收隐 .flow-aggregated；尾标随节点序殿后不因重排丢失；同节点序零 DOM 触碰——收养零闪烁
 *  语义保持）。
 *  【#191（批 P3）】重排驱动点双化：轮 finalize（既有）+ tool_execution_start 提前收拢
 *  （新增）——均为事件驱动低频点，流式 delta 热路径零进入（红线保持）。 */
function flowRelayoutToolRun(): void {
  // ① 分段（虚拟块序 = run 内中间轮消息序 × 各消息块序）
  const segments: FlowToolSegmentLayout[] = [];
  const memberSegment = new Map<ToolGroupMember, FlowToolSegmentLayout>();
  let open: FlowToolSegmentLayout | null = null;
  for (const view of flowToolTurnViews) {
    for (const disp of view["toolTurnDispositions"]!) {
      if (disp.kind === "member") {
        if (!open) {
          open = { host: view, members: [], card: null };
          segments.push(open);
        }
        open.members.push(disp.member);
        memberSegment.set(disp.member, open);
      } else if (!disp.preamble) {
        open = null; // 打断面收口在途段（text B 口径 / 错误中止卡 / 展开豁免卡 / 未知块）
      }
      // #221 前言 flat：零动作——不终结在途段（本消息 toolcall 与前段连成同段）；
      // 平铺渲染位保序（步 ③ flat 节点按块序直出——text 可见性与位置不因聚合漂移）
      // #223 非邻接思考 flat：同段中立零动作（独立思考窗不终结在途段）；渲染位保序
      // （flat 思考按原始块序位于其正文上方）
    }
  }
  // ② 卡成型/复用：成员序列与上轮全等 → 复用既有卡（收口段零 churn）；生长段重建（展开态记忆）
  for (const seg of segments) {
    const toolCount = seg.members.filter((m) => m.kind === "toolcall").length;
    if (toolCount < TOOL_GROUP_MIN_RUN) {
      seg.card = null; // 1 工具段平铺（阈值语义保持——thinking 不计数）
      continue;
    }
    const prev = flowPreviousSegments.find(
      (p) => p.card !== null && p.members.length === seg.members.length && p.members.every((m, i) => m.view === seg.members[i]!.view)
    );
    seg.card = prev ? prev.card : buildToolGroupCard(seg.members);
  }
  flowPreviousSegments = segments;
  // ③ 各消息 body 重排（节点序 = 块序；段卡于段首成员块位渲染一次；尾标殿后）
  for (const view of flowToolTurnViews) {
    const nodes: HTMLElement[] = [];
    for (const disp of view["toolTurnDispositions"]!) {
      if (disp.kind === "flat") {
        if (disp.node) nodes.push(disp.node);
        continue;
      }
      const seg = memberSegment.get(disp.member)!;
      if (seg.card === null) {
        nodes.push(disp.member.view.root); // 未成段平铺（随段生长后并入卡）
        continue;
      }
      if (disp.member === seg.members[0]) {
        nodes.push(seg.card); // 段首成员 = 卡渲染位（宿主消息 body 内块序位）
      }
      // 其余成员节点随卡 body（不入本消息 body）
    }
    nodes.push(...view["tailMarkerEls"]);
    const bodyEl = view["bodyEl"] as HTMLElement;
    const current = [...bodyEl.children];
    if (nodes.length !== current.length || nodes.some((n, i) => n !== current[i])) {
      bodyEl.replaceChildren(...nodes);
    }
    // 壳收隐：全块入组（零平铺节点 + 零尾标）→ 壳不参与流（组卡即该轮视觉载体）；
    // 平铺块/尾标在位壳恒显（text 可见性保留 / 中止错误行不丢）
    view.root.classList.toggle("flow-aggregated", nodes.length === 0);
  }
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Issue #47 内联 SVG 图标节点（视觉语言 = 发送按钮先例 chatPanel.ts：stroke=currentColor，
 *  随 VS Code 主题前景色自适应；零 emoji/图标字体依赖——emoji 在 12px 下跨平台渲染差、不随主题
 *  变色、基线不齐，CSP 不动）。统一规格：13×13 渲染 + opacity 0.85 + fill:none 描边（1.7px/16
 *  视框，round cap/join）；容器 span 以 inline-flex 垂直居中（styles.css .toolcard-icon/
 *  .thinking-icon）。#96/#88（TASK-056）升为导出单源——main.ts 错误卡/横幅/状态行/shell
 *  输出卡图标联动消费，零第二实现体。 */
export function svgIcon(d: string): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("width", "13");
  svg.setAttribute("height", "13");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.setAttribute("fill", "none");
  svg.setAttribute("opacity", "0.85");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", d);
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.7");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  svg.appendChild(path);
  return svg;
}

/** Issue #96（U-05）：状态图标节点（toolcard-status 内嵌；running 态挂 .sd-spin 旋转类
 *  ——styles.css reduce 块静态降级；未知状态零图标，沿用旧「查不到 → 空图标」口径仅出文案）。 */
function statusIcon(status: string): SVGSVGElement | null {
  const d = STATUS_ICON_D[status];
  if (d === undefined) return null;
  const svg = svgIcon(d);
  if (status === "running") svg.classList.add("sd-spin");
  return svg;
}

abstract class BlockView {
  readonly root: HTMLElement;
  constructor(className: string) {
    this.root = el("div", className);
  }
  abstract finalize(block: UiBlock): void;
  /** Issue #149：权威完成态比对（一致 → true = 就地收养零重渲染；比对异常面由调用方
   *  try/catch 承接——任一比对路径抛错按不一致处理，宁可重放不丢内容）。 */
  abstract matchesFinalBlock(block: UiBlock): boolean;
  /** Issue #149：收养收尾动作（零重渲染路径的完成态触达——pending 恢复/展示态切换/占位
   *  清场；与 finalize 全量重排互斥，仅收尾不重排内容）。 */
  abstract completeForAdoption(): void;
}

/** Issue #150：块行数占位估计（data-lines 承载；表格行×2 行内边距近似、列表项数、其余
 *  textContent 换行数——低估形态零副作用（min-height 为下限不生效），高估形态预留生效）。 */
function estimateBlockLines(node: HTMLElement): number {
  if (node instanceof HTMLTableElement) return Math.max(node.rows.length * 2, 1);
  if (node instanceof HTMLUListElement || node instanceof HTMLOListElement) {
    return Math.max(node.children.length, 1);
  }
  const text = node.textContent ?? "";
  return Math.max(1, (text.match(/\n/g)?.length ?? 0) + 1);
}

/** Issue #53 阶段二：args 安全解析（webview 侧 JSON.parse，失败返 null → 通用兜底卡）。
 *  宿主协议零改动：args 仍为字符串化 JSON，解析职责下沉到展示侧。 */
function parseToolArgs(args: string): Record<string, unknown> | null {
  if (typeof args !== "string" || args.length === 0) return null;
  try {
    const parsed: unknown = JSON.parse(args);
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // 流式中间态（args 不完整）与非法 JSON 同路：通用兜底卡
  }
  return null;
}

/** Issue #53 阶段二：命中数徽标口径（search 族）——非空输出行数（grep 每命中一行、
 *  find/ls 每路径一行的输出形态下即命中数；尾部「[...]」截断提示行不入数）。 */
function countMatchLines(output: string): number {
  if (output.length === 0) return 0;
  // grep 零命中契约文本（pi grep 工具 0 匹配时的全文输出）→ 命中 0
  if (output.trim() === "No matches found") return 0;
  let count = 0;
  for (const line of output.split("\n")) {
    const trimmed = line.trim();
    if (trimmed.length > 0 && !trimmed.startsWith("[")) count += 1;
  }
  return count;
}

/** Issue #53 阶段二：bash exit 状态色判定——pi bash 工具输出尾部行「Command exited with
 *  code N」（非零退出时 isError 文本末行；成功路径无此行 → 由 status success 推断 exit 0）。 */
function bashExitCode(output: string): number | null {
  const m = output.match(/Command exited with code (-?\d+)\s*$/);
  return m ? Number(m[1]) : null;
}

/** Issue #53 阶段二：行级 diff 行集单元（edit = args 单源重建；write = content 全 + 行）。 */
interface DiffRow {
  kind: "del" | "add";
  text: string;
}

function splitDiffLines(text: string): string[] {
  return text === "" ? [] : text.split("\n");
}


class TextBlockView extends BlockView implements StreamTextHost {
  /** 增量渲染基座（#146/#148 行为；本类四钩子承担 markdown DOM 形态）。 */
  private readonly stream: StreamTextRenderer;
  /** 稳定前缀子节点数（mdEl 前缀段长——尾段重渲染只动 [stableCount, end) 区间）。 */
  private stableCount = 0;
  /** Issue #160（批 M4）：reveal 增量水位线（累计已 reveal 词数——只进不退；
   *  commit 一次性进 DOM 永不重挂 → 已 reveal 段落零重复动画；重放重建视图归零重入场）。 */
  private revealWatermarkWords = 0;

  constructor() {
    super("blk blk-text");
    this.root.appendChild(el("div", "md"));
    this.stream = new StreamTextRenderer(this);
  }

  private get mdEl(): HTMLElement {
    return this.root.querySelector(".md") as HTMLElement;
  }

  appendDelta(delta: string): void {
    this.stream.appendDelta(delta);
  }

  /** Issue #146 稳定前缀 commit：boundary 前缀块一次性进 DOM（此后永不重触）。
   *  平铺结构保持（无包裹层——styles.css .md > *:first/last-child 间距链零回退）。
   *  【批 M4/#160 重锚】词分区错峰：逐块按累计词位定区（约 48 词/区）——区序 × 6ms
   *  封顶 48ms 注入 --sd-reveal-delay（styles.css .md-reveal animation-delay 消费；
   *  backwards 填充延迟期间起始态生效）；瀑布感来自参数而非手调（导出常量 REVEAL_*）。 */
  commitStable(chunk: string): void {
    const template = document.createElement("template");
    template.innerHTML = renderMarkdown(chunk);
    const added = template.content.childNodes.length;
    const anchor = this.mdEl.childNodes[this.stableCount] ?? null;
    this.mdEl.insertBefore(template.content, anchor);
    // Issue #150：新提交块行数占位（data-lines 同构 + --sd-lines 驱动 min-height）+ reveal
    // 入场类（opacity+translateY 微动效，styles.css 单一缓动；门控关 = 正向包裹缺位零动效）。
    let wordsSoFar = this.revealWatermarkWords;
    for (let i = this.stableCount; i < this.stableCount + added; i++) {
      const node = this.mdEl.childNodes[i]!;
      if (node instanceof HTMLElement) {
        const lines = estimateBlockLines(node);
        node.dataset.lines = String(lines);
        node.style.setProperty("--sd-lines", String(lines));
        node.classList.add("md-reveal");
        // Issue #160：词分区错峰延迟（水位线只进——已 reveal 块零重复动画）。
        const zone = Math.floor(wordsSoFar / REVEAL_ZONE_WORDS);
        const delayMs = Math.min(zone * REVEAL_STAGGER_STEP_MS, REVEAL_STAGGER_CAP_MS);
        node.style.setProperty("--sd-reveal-delay", `${delayMs}ms`);
        wordsSoFar += countWords(node.textContent ?? "");
      }
    }
    this.stableCount += added;
    this.revealWatermarkWords = wordsSoFar;
  }

  /** Issue #146 尾段增量：仅尾段每 tick 重渲染（closesFence 补同定界符闭合再解析——半截
   *  代码围栏不闪烁）；尾段状态保持：重渲染前收集代码块滚动位置/展开态，渲染后回放。 */
  renderTailText(tail: string, closesFence: boolean): void {
    const mdEl = this.mdEl;
    // 尾段状态采集（#146 正文：代码块滚动位置 + details 展开态 + 焦点元素——重渲染不跳变）
    const codeScrollTops: number[] = [];
    for (const pre of mdEl.querySelectorAll("pre.code-block")) codeScrollTops.push(pre.scrollTop);
    const detailsOpen: boolean[] = [];
    for (const details of mdEl.querySelectorAll("details")) detailsOpen.push(details.open);
    this.preserveFocusDuring(() => {
      // closesFence：补同定界符（``` / ~~~，openFenceMarkerOf 探测）闭合再解析——半截围栏
      // 不闪烁（marked 以闭合围栏产出稳定 code-block 形态）
      const text = closesFence
        ? `${tail}\n${openFenceMarkerOf(tail) === "~" ? "~~~" : "```"}`
        : tail;
      const html = renderMarkdown(text);
      // 尾段替换：仅移除 [stableCount, ∞) 子节点（稳定前缀零触碰）
      while (mdEl.childNodes.length > this.stableCount) mdEl.removeChild(mdEl.lastChild!);
      mdEl.insertAdjacentHTML("beforeend", html);
      // 平铺标记：新增子节点挂 data-md-tail（稳定/尾段分界观测面）
      for (let i = this.stableCount; i < mdEl.childNodes.length; i++) {
        const node = mdEl.childNodes[i]!;
        if (node instanceof HTMLElement) node.setAttribute("data-md-tail", "");
      }
      if (closesFence) {
        // Issue #147：尾段未完成代码块降格纯 pending（去签名零上色；缓存命中形态摘高亮回纯转义）
        const blocks = mdEl.querySelectorAll("pre.code-block");
        const last = blocks.length > 0 ? blocks[blocks.length - 1] : null;
        if (last) {
          last.removeAttribute("data-code-sig");
          last.setAttribute("data-code-block-pending", "");
          const code = last.querySelector("code");
          if (code) code.textContent = code.textContent;
        }
      }
    });
    // 尾段状态回放（#146：用户正看的内容不跳变）
    const codeBlocks = mdEl.querySelectorAll("pre.code-block");
    codeScrollTops.forEach((top, i) => {
      if (i < codeBlocks.length) codeBlocks[i].scrollTop = top;
    });
    const detailsList = mdEl.querySelectorAll("details");
    detailsOpen.forEach((open, i) => {
      if (i < detailsList.length) detailsList[i].open = open;
    });
    // Issue #173（批 K）：尾段行数占位（data-tail-lines + --sd-tail-lines 容器级 ::after 预留）
    // 退役——换行数代理 ≠ 视觉高度且与尾段实渲染内容双重计入：逐帧随换行步进膨胀、块提交
    // 时整体塌缩，跟随滚动硬设 scrollTop 即把该振荡放大为视口反复上跳（#173 根因二）。
    // 收紧后占位语义 = 尾段以实渲染内容承载自身高度（commitStable 对同文本重解析高度等价，
    // 提交点零高度断崖）；稳定块 data-lines 下限占位（#150 提交锚）保持不动。
  }

  /** Issue #148 二档 legacy 全量重渲染（现有全量重排路径保留为降级二档），
   *  焦点/交互态元素经 preserveFocusDuring 不被重建打断。【批 K/#173】尾段占位已退役
   *  （renderTailText 注）——本路径零占位清场动作。 */
  renderFullFallback(text: string): void {
    this.preserveFocusDuring(() => {
      this.mdEl.innerHTML = renderMarkdown(text);
      this.stableCount = this.mdEl.childNodes.length;
    });
  }

  /** Issue #148 三档纯文本兜底：textContent 形态 + <wbr> 逐段拼接（零 HTML 解析——
   *  任何解析器缺陷不致白屏；长词/长 URL 仍可换行）。 */
  renderPlainText(text: string): void {
    this.mdEl.replaceChildren();
    const CHUNK = 30;
    for (let i = 0; i < text.length; i += CHUNK) {
      if (i > 0) this.mdEl.appendChild(document.createElement("wbr"));
      this.mdEl.appendChild(document.createTextNode(text.slice(i, i + CHUNK)));
    }
    this.stableCount = this.mdEl.childNodes.length;
  }

  /** Issue #149：权威完成态比对（trim 归一；挂起尾段渲染先落地——收养判据 = DOM 现时
   *  呈现全文）。流式累计与终态一致 → true（就地收养零重渲染）。 */
  matchesFinalBlock(block: UiBlock): boolean {
    if (block.type !== "text") return false;
    this.stream.forceFlush();
    return this.stream.currentText.trim() === block.text.trim();
  }

  /** Issue #149 收养收尾：降格 pending 代码块恢复上色签名（独立 200ms 定时器一次性上色
   *  ——收养路径零重排，上色复用 #147 基础设施）。【批 K/#173】尾段占位已退役（renderTailText
   *  注）——本路径零占位清场动作，收养收尾面随之收敛。 */
  completeForAdoption(): void {
    for (const block of this.mdEl.querySelectorAll("pre.code-block[data-code-block-pending]")) {
      if (block instanceof HTMLPreElement) armPendingHighlightFromDom(block);
    }
  }

  private preserveFocusDuring(render: () => void): void {
    const FOCUSABLE = "a[href], button, summary, details, [tabindex]";
    const active = document.activeElement;
    let restoreIndex = -1;
    if (active instanceof HTMLElement && this.mdEl.contains(active)) {
      restoreIndex = [...this.mdEl.querySelectorAll(FOCUSABLE)].indexOf(active);
    }
    render();
    if (restoreIndex >= 0) {
      const target = this.mdEl.querySelectorAll(FOCUSABLE)[restoreIndex];
      if (target instanceof HTMLElement) target.focus();
    }
  }

  finalize(block: UiBlock): void {
    this.stream.finalizeText(block.type === "text" ? block.text : this.stream.currentText);
  }

  get currentText(): string {
    return this.stream.currentText;
  }
}

class ThinkingBlockView extends BlockView implements StreamTextHost, FlowTickSubscriber {
  /** 增量渲染基座同构消费面（#146 正文：正文与 thinking 共用同一渲染器实例族——纯文本
   *  钩子：稳定前缀文本节点一次进 DOM + 尾段单文本节点重写）。 */
  private readonly stream: StreamTextRenderer;
  /** 尾段文本节点（常驻：renderTailText 直写 textContent，稳定前缀节点插其前）。 */
  private readonly tailNode: Text;
  /** Issue #164（批 M4）：计时态（ThinkingTimingState——流式创建路径起表，跨终稿重建交接）。 */
  private timing: ThinkingTimingState = { startAt: null, frozenMs: null };
  /** Issue #164：流式增量字符计数（appendDelta 累加——不重扫全量）。 */
  private charCount = 0;
  /** Issue #176（批 L）：字符计数显示值追赶器（目标 = charCount 权威突发；驱动 = 共乘
   *  flowTicker onFlowTick 流动拍自续——#217 重锚：#164 500ms 节流句柄退役，追赶窗内每
   *  100ms 一拍推进（≤20 字/拍——200 字/s 封顶，逐字爬升观感）；零新增定时器，#155 共乘
   *  先例；速率/上限口径见 motion.ts THINKING_CHARS_SMOOTH_* 注）。 */
  private readonly charSmooth: SmoothCounter = createSmoothCounter({
    maxRatePerMs: THINKING_CHARS_SMOOTH_RATE_PER_MS,
    maxChaseMs: THINKING_CHARS_SMOOTH_MAX_MS,
  });
  /** Issue #181（批 O1）：details 元素引用（展开/收回编排 + 完成自动收回消费面）。 */
  private readonly detailsEl: HTMLDetailsElement;
  /** Issue #181：userExpandedLive 标记（流式在位 × 手动展开——ToolCardView userExpanded
   *  #53 先例同构）：finalize/收养路径标记在位 → 完成自动收回（带动画；无条件——人类定夺
   *  不加块内阅读守卫）；历史块零置位零收回；用户完成前自收即清（已收态零动作）。 */
  private userExpandedLive = false;
  /** Issue #181：块内 mini-follow 跟随态（流式在位期展开语义——判据与外层 FR-CHAT-09 同构：
   *  ≤40px 恢复 / >40px 打断，阈值单源 FOLLOW_THRESHOLD_PX；只属「展开 + 流式在位」期）。 */
  private blockFollow = false;
  /** Issue #181：块内程序滚动自标记（块内滚动事件区分跟随发起/用户操作——外层
   *  selfScrollPending 同构；块内 scroll 事件不冒泡，与外层视口跟随天然正交）。 */
  private blockSelfScrollPending = false;
  /** Issue #181：高度动画在途标记（在途幂等 + 动画期 mini-follow 暂停——落位归动画完成回调）。 */
  private heightAnimInFlight = false;

  constructor() {
    super("blk blk-thinking");
    const details = el("details", "thinking-details"); // 默认折叠（FR-CHAT-03）
    // Issue #47：头部三段 span 与 toolcard-head 同构（icon+label+snippet；styles.css
    // .thinking-summary display:flex 同机制抑制原生 disclosure marker），删除字面 ▸/💭 emoji，
    // 标签中文；流式态 label「思考中…」（status-running 黄），finalize() 切终稿态。
    // 【批 M4 重锚】#159 呼吸：流式态 summary 挂 thinking-live（图标+标签 opacity 1↔.45
    // 无限脉冲——完成即摘）；#163 词形：完成态切「思考了 N 秒」定格（无时源回退「思考过程」）；
    // #162：文案经 d() 键表单源（thinking.running）。
    const summary = el("summary", "thinking-summary");
    summary.classList.add("thinking-live");
    const icon = el("span", "thinking-icon");
    icon.appendChild(svgIcon(THINKING_ICON_D));
    const label = el("span", "thinking-label", d("thinking.running"));
    label.classList.add("status-running");
    summary.appendChild(icon);
    summary.appendChild(label);
    summary.appendChild(el("span", "thinking-snippet"));
    const pre = el("pre", "thinking-text");
    this.tailNode = document.createTextNode("");
    pre.appendChild(this.tailNode);
    details.appendChild(summary);
    details.appendChild(pre);
    this.root.appendChild(details);
    this.detailsEl = details;
    // Issue #181：块内 mini-follow 滚动监听（scroll 事件不冒泡——与外层视口跟随正交的天然
    // 屏障：块内滚动零外层打断、外层视口滚动零块内打断；距底判据与外层 FR-CHAT-09 同构）。
    pre.addEventListener("scroll", () => {
      if (this.blockSelfScrollPending) {
        this.blockSelfScrollPending = false; // 跟随发起的滚动非用户操作（外层 selfScrollPending 同构）
        return;
      }
      const distance = Math.max(0, pre.scrollHeight - pre.clientHeight - pre.scrollTop);
      this.blockFollow = distance <= FOLLOW_THRESHOLD_PX; // ≤40px 恢复（③） / >40px 打断（②）判据同构
    });
    // Issue #181：summary 点击拦截 → preventDefault（取消原生瞬时切换）→ 高度插值动画
    // （门控关瞬间到位）→ 完成后置 open。真实浏览器 summary 键盘激活（聚焦 Enter/Space）
    // 同为 summary click 派发，同被本拦截覆盖——ARIA disclosure 语义保持（open 仍程序化切换）。
    summary.addEventListener("click", (e) => {
      e.preventDefault();
      this.toggleWithMotion();
    });
    this.stream = new StreamTextRenderer(this);
  }

  private get preEl(): HTMLElement {
    return this.root.querySelector(".thinking-text") as HTMLElement;
  }

  private get labelEl(): HTMLElement {
    return this.root.querySelector(".thinking-label") as HTMLElement;
  }

  private get snippetEl(): HTMLElement {
    return this.root.querySelector(".thinking-snippet") as HTMLElement;
  }

  /** Issue #164：流式创建即起表（thinkingDelta 工厂路径单源；createFinalBlock 历史重建
   *  不起表——无流式前驱不杜撞时源，ToolTimingState 前驱先例同构）。
   *  【批 M/#177 重锚】驱动改共乘单源流动 ticker（1s 整数跳 THINKING_TICK_MS 退役——
   *  订阅共享 100ms flowTicker，标签 0.1s 位流动）；幂等/停摆语义零变化。 */
  startLiveTimer(): void {
    if (this.timing.startAt !== null) return; // 幂等（重复 delta 不重置起点）
    this.timing.startAt = Date.now();
    flowSubscribe(this);
  }

  /** Issue #177：流动拍回调（共乘 ticker 驱动——每 100ms 重写标签 0.1s 显示位）。
   *  【批 P16/#217 重锚】字符计数刷新并入本拍（与计时 label 同拍 10Hz——2Hz 阶跳观感
   *  根治；#164 500ms 节流随批退役：常量/句柄/stopTiming 清场同步收口，零新增定时器
   *  ——flowTicker 现成通路）。 */
  onFlowTick(): void {
    this.refreshLiveElapsed();
    this.refreshLiveCharCount();
  }

  /** Issue #163/#164（【批 M/#177 重锚】流动化）：进行态词形「已思考 N.N 秒」——共乘
   *  ticker 每拍单点文本更新（不入渲染热路径；0.1s 位参数化流动，整数秒阶跳退役）。
   *  首秒内保持「思考中…」初始词形（#163 语义零变化）；定格后幂等零写（frozenMs 权威）。 */
  private refreshLiveElapsed(): void {
    if (this.timing.startAt === null || this.timing.frozenMs !== null) return;
    const seconds = (Date.now() - this.timing.startAt) / 1000;
    if (seconds < 1) return; // 首秒内保持「思考中…」初始词形
    // 0.1s 位字符串参数（i18n {n} 插值；toFixed(1) 恒一位小数位——数值直传会丢 .0 尾零）
    this.labelEl.textContent = d("thinking.elapsedLive", { n: seconds.toFixed(1) });
  }

  /** Issue #164/#217（【批 P16/#217 重锚】流动化）：字符计数刷新（增量口径：appendDelta
   *  累加不重扫全量；终稿随首行摘要覆盖——定格后不再刷计数）。
   *  【批 L/#176】刷新体 = 显示值线性追赶渲染（插值层与驱动机制分置）；【批 P16/#217】驱动
   *  = onFlowTick 共乘流动拍（500ms 节流句柄退役——追赶窗内每 100ms 一拍推进 ≤20 字
   *  [200 字/s 封顶]，逐字爬升观感）；【批 P16/#218】显示值经 formatThinkingCharCount 缩写
   *  后整体插值（n 携带单位；count 保持整数 CLDR 选形）；单点 textContent 更新（R37 渲染
   *  热路径零进入——节流面退役后拍频 10Hz，流量预算 = 单节点 10Hz 同计时 label）。 */
  private refreshLiveCharCount(): void {
    if (this.timing.frozenMs !== null) return; // 已定格：snippet = 首行摘要面
    const shown = Math.floor(this.charSmooth.advance()); // #176：显示值（floor——字符计数整数语义，不超前权威值）
    this.snippetEl.textContent = d("thinking.chars", { n: formatThinkingCharCount(shown), count: shown });
  }

  /** 计时面收口（定格/采集两路径共源）：停表 + 冻结值一次性结算。【批 M/#177 重锚】
   *  停表 = 退订共乘流动 ticker（末订阅即停 ticker）。【批 P16/#217】计数节流句柄随节流
   *  机制退役——本面清场项只剩退订（计数写点已随迁 onFlowTick，退订即停零悬挂）。 */
  private stopTiming(): void {
    flowUnsubscribe(this);
  }

  /** Issue #163/#164：完成定格——有计时源冻结「思考了 N 秒」常驻（随终稿重建交接不丢）；
   *  无时源（历史重放）零耗时显示不杜撞。【批 L/#176】定格 snap：计数器显示值立即 =
   *  权威 charCount（零漂移——定格后任何读取面不经追赶中途值）。 */
  private freezeTiming(): void {
    this.stopTiming();
    this.charSmooth.setTarget(this.charCount);
    this.charSmooth.snap(); // #176 定格 snap（freezeTiming 族单源：finalize/收养/采集三路径共源）
    if (this.timing.frozenMs === null && this.timing.startAt !== null) {
      this.timing.frozenMs = Date.now() - this.timing.startAt;
    }
  }

  // ---------- Issue #181（批 O1）：思考块窗口体验三连（块内 mini-follow / 完成自动收回 / 展开收回动画） ----------

  /** 流式在位判定（Issue #181）：计时源在位且未定格 = 流式进行中；finalize/收养定格后、
   *  历史重放（无时源）均为否——块内跟随/置位/自动收回语义只属流式在位期（Issue 正文口径）。 */
  private isLive(): boolean {
    return this.timing.startAt !== null && this.timing.frozenMs === null;
  }

  /** Issue #181：展开/收回编排入口（summary 点击拦截路径——preventDefault 已取消原生切换）。
   *  在途幂等（heightAnimInFlight——半截反转防叠加）；门控关 = 动画函数直调 done 瞬间到位
   *  （#158 方案 3 口径，三层门控消费）。 */
  private toggleWithMotion(): void {
    if (this.heightAnimInFlight) return;
    if (this.detailsEl.open) this.collapseWithMotion();
    else this.expandWithMotion();
  }

  /** Issue #181：展开（带高度动画）——先置 open（内容在位）再动画；流式在位期手动展开置
   *  userExpandedLive（完成自动收回判据源）；落位滚动延迟到动画完成回调（Issue 正文
   *  「动画完成后按 1/3 滚动语义落位」）。 */
  private expandWithMotion(): void {
    const details = this.detailsEl;
    if (details.open || this.heightAnimInFlight) return;
    details.open = true;
    if (this.isLive()) this.userExpandedLive = true;
    this.heightAnimInFlight = true;
    animateThinkingHeight(this.preEl, "open", () => {
      this.heightAnimInFlight = false;
      this.applyExpandScrollPlacement();
    });
  }

  /** Issue #181：收回（带高度动画）——动画完成后置 open=false；手动收回即清块内跟随与
   *  userExpandedLive（「展开在位」前提不再成立）；完成自动收回共用本路径（无条件收回）。 */
  private collapseWithMotion(): void {
    const details = this.detailsEl;
    if (!details.open || this.heightAnimInFlight) return;
    this.blockFollow = false;
    this.userExpandedLive = false;
    this.heightAnimInFlight = true;
    animateThinkingHeight(this.preEl, "closed", () => {
      this.heightAnimInFlight = false;
      details.open = false;
    });
  }

  /** Issue #181：展开落位滚动语义（动画完成后执行）——流式在位 = 锚块底 + 块内跟随置位
   *  （mini-follow 起点）；已完成/历史块 = scrollTop 置 0（从头读——人类定夺「重展开置顶」）。 */
  private applyExpandScrollPlacement(): void {
    if (this.isLive()) {
      this.blockFollow = true;
      this.scrollBlockToBottom();
    } else {
      this.preEl.scrollTop = 0;
    }
  }

  /** Issue #181：块内滚底（程序滚动自标记先行——块内 scroll 监听不误判用户打断）。 */
  private scrollBlockToBottom(): void {
    this.blockSelfScrollPending = true;
    this.preEl.scrollTop = this.preEl.scrollHeight;
  }

  /** Issue #181：流式增量渲染后的块内 mini-follow 决策（展开在位 × 跟随在位 × 非动画期）。
   *  与外层 applyFollowScroll 正交：本方法只动 pre.scrollTop，零外层滚动位置触碰。 */
  private afterBlockRender(): void {
    if (!this.detailsEl.open || !this.blockFollow || this.heightAnimInFlight) return;
    this.scrollBlockToBottom();
  }

  /** Issue #164：计时态采集（跨终稿重建交接——MessageView.finalize 重放路径消费；采集即冻结）。 */
  captureTiming(): ThinkingTimingState {
    this.freezeTiming();
    return this.timing;
  }

  /** Issue #164：计时态回填（重放路径新建视图接交流式时源；定格值在位即重放词形）。 */
  adoptTiming(timing: ThinkingTimingState): void {
    this.timing = { startAt: timing.startAt, frozenMs: timing.frozenMs };
    if (this.timing.frozenMs !== null) {
      this.labelEl.textContent = d("thinking.elapsedDone", { n: Math.round(this.timing.frozenMs / 1000) });
    }
  }

  /**
   * Issue #194（批 P4）：思考结束提前定格（thinking_end 流式事件直达——pi 思考实际结束时
   * 即收口，不等整条消息 message_final；主受益窗 = 思考后接工具执行的数分钟空窗）。定格
   * 三面：①计时停表 + frozenMs 结算（freezeTiming 幂等：已 frozenMs 判据在位——终稿
   * finalize/收养路径再调零副作用；旧宿主不发 thinking_end 时终稿兑底原语义保持）；
   * ②完成词形「思考了 N 秒」常驻 + 呼吸/流式黄摘除 + snippet 首行摘要（applyFinalPresentation
   * 终稿面共源——文本面取流式累计，终稿 message_final 权威覆盖/#149 收养比对零重放）；
   * ③#181 自动收回提前兑现（userExpandedLive 在位 → 无条件收回[带动画]；未展开零动作；
   * isLive 随定格翻 false——块内跟随/置位面自然停止，完成后重展开 = 历史语义置顶）。
   * 无时源（历史重放——isLive 恒否）零动作零词形；重复调用幂等。
   */
  endThinkingEarly(): void {
    if (!this.isLive()) return; // 幂等：已定格/无时源（历史重放）零动作
    this.freezeTiming();
    this.stream.forceFlush(); // 尾段悬挂渲染落地（收养路径 matchesFinalBlock 同款纪律）
    this.applyFinalPresentation(this.stream.currentText);
  }

  appendDelta(delta: string): void {
    this.charCount += delta.length; // Issue #164：流式增量计数（不重扫全量）
    this.charSmooth.setTarget(this.charCount); // Issue #176：权威目标到达（突发增量——显示值分窝追赶；
    // #217：刷新由订阅中流动拍拾起——拍点驱动，到达瞬间零直写[#176 到达零跳变判据保持]）
    this.stream.appendDelta(delta);
  }

  /** 纯文本稳定前缀：一次进 DOM 永不重触（thinking 无解析成本，实例族同构共享调度/隐藏/降档基座）。 */
  commitStable(chunk: string): void {
    this.preEl.insertBefore(document.createTextNode(chunk), this.tailNode);
    this.afterBlockRender(); // Issue #181：块内 mini-follow（增量渲染点决策，外层 applyFollowScroll 同构位）
  }

  renderTailText(tail: string, _closesFence: boolean): void {
    this.tailNode.textContent = tail; // 展开后流式显示（按帧合批）
    this.afterBlockRender(); // Issue #181：块内 mini-follow
  }

  /** 二档/三档同构（纯文本无解析：全量即整体 textContent，链上永不抛错）。 */
  renderFullFallback(text: string): void {
    this.preEl.textContent = text;
    this.afterBlockRender(); // Issue #181：块内 mini-follow（降档路径同判据）
  }

  renderPlainText(text: string): void {
    this.preEl.textContent = text;
    this.afterBlockRender(); // Issue #181：块内 mini-follow（降档路径同判据）
  }

  finalize(block: UiBlock): void {
    const text = block.type === "thinking" ? block.text : this.stream.currentText;
    this.stream.finalizeText(text);
    // Issue #47 终稿态：label 切完成词形（撤流式黄 + 呼吸摘除），snippet 填首行摘要（~40 字符截断）；
    // createFinalBlock 历史重建同走此路径（构造恒流式态 → finalize 切换），历史头部零「思考中…」残留。
    // 【批 M4 重锚】#163/#164：有计时源 → 定格「思考了 N 秒」常驻；无时源（历史重放）→
    // 「思考过程」既有形态（零耗时显示不杜撞）；#159：thinking-live 摘除 = 呼吸完成即停。
    this.freezeTiming();
    this.applyFinalPresentation(text);
  }

  /** Issue #149：流式累计与终态一致（trim 归一；挂起渲染先落地）→ true（就地收养）。 */
  matchesFinalBlock(block: UiBlock): boolean {
    if (block.type !== "thinking") return false;
    this.stream.forceFlush();
    return this.stream.currentText.trim() === block.text.trim();
  }

  /** Issue #149 收养收尾：展示态切换（label/snippet）同 finalize 终稿面——内容零重排；
   *  【批 M4 重锚】#163/#164 定格词形随收养路径兑底（计时态为本视图自行冻结）。 */
  completeForAdoption(): void {
    this.freezeTiming();
    this.applyFinalPresentation(this.stream.currentText);
  }

  /** Issue #47/#163 终稿展示态：完成词形 + snippet 首行摘要（finalize/收养两路径共源）。 */
  private applyFinalPresentation(text: string): void {
    const frozenSeconds = this.timing.frozenMs !== null ? Math.round(this.timing.frozenMs / 1000) : null;
    this.labelEl.textContent = frozenSeconds !== null ? d("thinking.elapsedDone", { n: frozenSeconds }) : d("thinking.done");
    this.labelEl.classList.remove("status-running");
    this.root.querySelector("summary")?.classList.remove("thinking-live"); // #159 呼吸完成即停
    this.snippetEl.textContent = thinkingSnippet(text);
    // Issue #181（批 O1）：完成自动收回——userExpandedLive（流式在位 × 手动展开）在位 →
    // 无条件收回（人类定夺：不加块内上翻阅读守卫；用户完成前自收 → 已收态零动作）；带动画
    // （门控关瞬间到位）；标记消费即清——完成后重展开 = 历史语义（scrollTop 置 0）。
    // 历史重放/已完成块零置位（isLive 恒否）零动作——「已完成思考的窗口无这个动作」。
    // 终稿重放路径（finalize 全量重建）旧视图整体替换为新视图（closed 默认折叠），零动作等价。
    if (this.userExpandedLive && this.detailsEl.open) this.collapseWithMotion();
    this.userExpandedLive = false;
  }
}

class ToolCardView extends BlockView implements FlowTickSubscriber {
  private argsBuffer = "";
  private outputText = "";
  private outputTruncated = false;
  private status = "running";
  private summary = "";
  /** Issue #53 阶段二：头部右侧耗时段（#47 三段基干 icon+name+summary 与状态段不动，仅右端追加）。 */
  private readonly elapsedEl: HTMLElement;
  /** Issue #53 阶段二：计时态（跨终稿重建交接；语义见 ToolTimingState 定义注）。 */
  private timing: ToolTimingState = { startAt: Date.now(), frozenMs: null };
  /** Issue #53 阶段二：用户手动展开标记（details toggle 驱动；粘滞——再折叠不回清，分组恒豁免）。 */
  private userExpanded = false;
  /** Issue #53 阶段二：body 定型标记（终态一次性类型化重建后置位；running 流式期恒 false——
   *  热路径红线：类型化重排不进流式 delta 路径）。 */
  private bodyFinalized = false;
  /** Issue #155：最近活动时刻（args/output delta 或状态翻转刷新；stalled 检测基准）。 */
  private lastActivityAt = Date.now();
  /** Issue #155：stalled 子态标记（running 专属——status 面零变化，状态机兼容）。 */
  private stalled = false;

  /** Issue #89/#110 组头信息密度读取面（MessageView.buildToolGroup 只读消费）：工具名（
   *  #110 分布 chips 计数 + 成员图标集合分派）、单行摘要（#110 起末成员预览——连续流
   *  语义「最后跑到哪」）、定格耗时（总耗时求和；null = 无计时成员不计入——历史重放
   *  零时源不杜撞）。 */
  get memberToolName(): string {
    return this.toolName;
  }

  get memberSummary(): string {
    return this.summary;
  }

  get memberFrozenMs(): number | null {
    return this.timing.frozenMs;
  }

  /** Issue #199（批 P6）组头流动求和读取面：在计成员实时毫秒（running × 有时源 × 未定格 →
   *  now−startAt；否则 null——终态成员走 memberFrozenMs、无时源成员两读零值）。与单卡
   *  refreshElapsed 流动分支同源判据（三重判据逐项对齐——组头求和面与单卡面零分叉）。 */
  get memberLiveMs(): number | null {
    if (this.status !== "running") return null;
    if (this.timing.startAt === null || this.timing.frozenMs !== null) return null;
    return Math.max(0, Date.now() - this.timing.startAt);
  }

  /** Issue #188（批 P2）：单卡高度动画在途标记（在途幂等——半截反转防叠加；
   *  #181 heightAnimInFlight 同构）。 */
  private heightAnimInFlight = false;

  constructor(
    private readonly toolCallId: string,
    private readonly toolName: string,
    private readonly onCopy: (toolCallId: string) => void
  ) {
    super("blk blk-toolcall");
    const card = el("div", "toolcard");
    const details = el("details", "toolcard-details");
    const summaryEl = el("summary", "toolcard-head");
    // Issue #88 工具身份图标：按 toolName 查表分派（查表失败 → 扳手兜底，#47 视觉语言不变）；
    // 状态段（#96 SVG 化）与 #D-10 定宽布局不动。
    const icon = el("span", "toolcard-icon");
    icon.appendChild(svgIcon(toolIconD(toolName)));
    summaryEl.appendChild(icon);
    summaryEl.appendChild(el("span", "toolcard-name", toolName));
    summaryEl.appendChild(el("span", "toolcard-summary"));
    summaryEl.appendChild(el("span", "toolcard-status"));
    // Issue #53 阶段二耗时显示：头部右侧 elapsed（running 起 Date.now 计时，终态定格）。
    this.elapsedEl = el("span", "toolcard-elapsed");
    summaryEl.appendChild(this.elapsedEl);
    const body = el("div", "toolcard-body");
    body.appendChild(el("div", "toolcard-section-label", d("tool.section.args")));
    body.appendChild(el("pre", "toolcard-args"));
    body.appendChild(el("div", "toolcard-section-label", d("tool.section.output")));
    body.appendChild(el("pre", "toolcard-output"));
    const copyBtn = el("button", "toolcard-copy", d("tool.copyAll"));
    copyBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.onCopy(this.toolCallId);
    });
    body.appendChild(copyBtn);
    details.appendChild(summaryEl);
    details.appendChild(body);
    card.appendChild(details);
    this.root.appendChild(card);
    // Issue #53 阶段二：用户展开粘滞标记（原生 disclosure toggle 事件驱动；程序化 open
    // 翻转仍派发本事件——#188 动画路径不改变标记语义）。
    details.addEventListener("toggle", () => {
      if (details.open) this.userExpanded = true;
    });
    // Issue #188（批 P2）：单卡展开/收回高度动画（animateDetailsHeight 家族消费面①——
    // .toolcard-details 的 body）。#181 拦截协议同构：summary click → preventDefault
    // （取消原生瞬时切换）→ 高度插值（门控关瞬间到位）→ 完成后置 open；键盘激活（Enter/
    // Space）同为 summary click 派发同被覆盖——ARIA disclosure 语义保持。userExpanded
    // 粘滞语义零变化（toggle 事件随程序化 open 翻转派发，展开置位路径保持）；分组豁免
    // （#53）与 #185 记忆面零触碰（组卡独立消费面②见 buildToolGroupCard）。
    // body 时点查询（终态 typed 重建兼容——rebuildBody 会 replaceWith 类型化 body，
    // 构造期闭包引用会指向离线节点；点击时实时查询 = 当前 body 始终在位）。
    const bodyAt = (): HTMLElement => this.root.querySelector(".toolcard-body") as HTMLElement;
    summaryEl.addEventListener("click", (e) => {
      e.preventDefault();
      if (this.heightAnimInFlight) return; // 在途幂等（#181 同构）
      if (details.open) {
        this.heightAnimInFlight = true;
        animateToolcardHeight(bodyAt(), "closed", () => {
          this.heightAnimInFlight = false;
          details.open = false;
        });
      } else {
        details.open = true; // 先置 open（内容在位）再动画（#181 调用契约；toggle 派发 userExpanded）
        this.heightAnimInFlight = true;
        animateToolcardHeight(bodyAt(), "open", () => {
          this.heightAnimInFlight = false;
        });
      }
    });
    this.refresh();
  }

  setSummary(summary: string): void {
    this.summary = summary;
    this.refresh();
  }

  appendArgsDelta(delta: string): void {
    this.argsBuffer += delta;
    // Issue #155：任一新活动（args 流式增量）恢复计时基准；stalled 态自动清除回 running。
    this.lastActivityAt = Date.now();
    if (this.stalled) {
      this.stalled = false;
      this.refresh();
    }
    if (this.bodyFinalized) return; // 终态后迟到 delta 不污染已定型的类型化 body
    const argsEl = this.root.querySelector(".toolcard-args");
    if (argsEl) argsEl.textContent = this.argsBuffer;
  }

  setStatus(status: string, output?: string, outputTruncated?: boolean): void {
    const hasNewActivity = output !== undefined || status !== this.status;
    this.status = status;
    if (output !== undefined) this.outputText = output;
    if (outputTruncated !== undefined) this.outputTruncated = outputTruncated;
    // Issue #155：新输出/状态翻转恢复计时基准；stalled 态自动清除（恢复自清）。
    if (hasNewActivity) {
      this.lastActivityAt = Date.now();
      this.stalled = false;
    }
    this.refresh();
    // #D-04 迟到 toolcall_status（终稿后状态事件）：单事件级重排（事件驱动低频，非流式热路径）。
    if (this.bodyFinalized) this.rebuildBody();
  }

  /** Issue #53 阶段二：跨视图计时交接（流式视图 → 终稿重建视图；耗时显示唯一时源）。 */
  adoptTiming(timing: ToolTimingState): void {
    this.timing = timing;
    this.refreshElapsed();
  }

  /** Issue #53 阶段二：跨视图计时态采集（终稿重建前由 MessageView 统一回收——同时停表）。 */
  captureTiming(): ToolTimingState {
    this.stopTick();
    return this.timing;
  }

  /** Issue #53 阶段二：body 类型化分派（终态一次性执行；分派表 = buildTypedToolBody）。
   *  幂等全量重建：finalize 与终稿后状态事件两处调用，形态恒由当前态单源决定。 */
  private rebuildBody(): void {
    if (!isTerminalToolStatus(this.status)) return; // running 流式期保持通用骨架直写形态
    const body = this.root.querySelector(".toolcard-body");
    if (!body) return;
    const typed = buildTypedToolBody(this.toolName, this.argsBuffer, this.outputText, this.status, this.outputTruncated, this.toolCallId, this.onCopy);
    if (typed !== null) {
      typed.classList.add("toolcard-body");
      body.replaceWith(typed);
      this.bodyFinalized = true;
      return;
    }
    // Issue #154（适用面收敛，研发定夺留痕）：未知工具（args 可解析但分派表未覆盖）输出域接
    // markdown 全管线（表格/代码高亮——复用正文渲染器零分叉；代码块沿 #147 pending+签名 →
    // 独立 200ms 定时器上色，流中 defer）；已知工具（bash/read/edit/write/grep/find/ls）保持
    // 类型化原始输出语义（bash 原始终端、文件内容/命中列表排版保真）；args 不可解析（流式
    // 中间态/非法 JSON）保持 #47 通用骨架直写形态零回归。尾部折叠 + 复制全量语义零变化
    // （复制钮仍在位，仅输出域富化）。
    if (parseToolArgs(this.argsBuffer) !== null) {
      const richOutput = el("div", "toolcard-output-md");
      if (this.outputText.length > 0) richOutput.innerHTML = renderMarkdown(this.outputText);
      const rawOutput = body.querySelector(".toolcard-output");
      if (rawOutput !== null) rawOutput.replaceWith(richOutput);
      else body.insertBefore(richOutput, body.querySelector(".toolcard-copy"));
    }
    this.bodyFinalized = true;
  }

  /** Issue #53 阶段二：耗时显示——running 起计时，终态定格停摆；无时源（历史重放）零显示。
   *  【批 M/#177 重锚】驱动改共乘单源流动 ticker（500ms 阶跳 TOOL_ELAPSED_TICK_MS 退役
   *  ——订阅共享 100ms flowTicker，每拍 0.1s 位必变位秒表流动）；入册/退订状态机与
   *  既有 interval 挂摘面同构（running 入册幂等 / 三停摆分支退订）。 */
  private refreshElapsed(): void {
    if (this.timing.startAt === null) {
      this.stopTick();
      this.elapsedEl.textContent = "";
      return;
    }
    if (this.timing.frozenMs !== null) {
      this.stopTick();
      this.elapsedEl.textContent = formatElapsed(this.timing.frozenMs);
      return;
    }
    if (isTerminalToolStatus(this.status)) {
      this.timing.frozenMs = Math.max(0, Date.now() - this.timing.startAt);
      this.stopTick();
      this.elapsedEl.textContent = formatElapsed(this.timing.frozenMs);
      return;
    }
    this.elapsedEl.textContent = formatElapsed(Math.max(0, Date.now() - this.timing.startAt));
    flowSubscribe(this); // Issue #177：running 态入册共乘 ticker（幂等；首订阅起表）
  }

  /** Issue #177：流动拍回调（共乘 ticker 驱动——elapsed 重算 + #155 stalled 检测挂点随迁）。 */
  private tick(): void {
    // 脱离文档（会话清场丢弃视图）：自退订防悬挂长鸣（既有「唯一运行期泄漏面」语义保持）。
    if (!this.root.isConnected) {
      this.stopTick();
      return;
    }
    this.refreshElapsed();
    this.refreshStalled(); // Issue #155（【批 M/#177】挂点随迁）：stalled 检测共乘流动 ticker 拍（零独立计时器）
  }

  onFlowTick(): void {
    this.tick();
  }

  /** Issue #155：卡内 30s 无输出/活动 delta → stalled 视觉态（running 的子态——status 面
   *  零变化，状态机兼容）；任一新活动到达自清（appendArgsDelta/setStatus 恢复基准）。 */
  private refreshStalled(): void {
    if (isTerminalToolStatus(this.status)) return; // 终态无 stalled 面（既有状态机正交）
    const stalledNow = Date.now() - this.lastActivityAt >= TOOL_STALLED_AFTER_MS;
    if (stalledNow === this.stalled) return;
    this.stalled = stalledNow;
    this.refresh();
  }

  /** 停摆：退订共乘 ticker（末订阅即停——【批 M/#177】原 per-instance interval 挂摘面随迁）。 */
  private stopTick(): void {
    flowUnsubscribe(this);
  }

  private refresh(): void {
    const summaryEl = this.root.querySelector(".toolcard-head");
    const summaryTextEl = this.root.querySelector(".toolcard-summary");
    const statusEl = this.root.querySelector(".toolcard-status");
    const argsEl = this.root.querySelector(".toolcard-args");
    const outputEl = this.root.querySelector(".toolcard-output");
    const copyBtn = this.root.querySelector(".toolcard-copy") as HTMLElement | null;
    if (summaryTextEl) summaryTextEl.textContent = this.summary || compact(this.argsBuffer);
    if (statusEl) {
      // Issue #96（U-05）：状态图标 SVG 化——图标段（statusIcon，随 status-* 色系 currentColor
      //  变色；running 携 .sd-spin 旋转）+ 文案段（STATUS_LABELS）行内排布（CSS gap 代偿原
      // 字面空格；textContent 纯文案零 emoji 残留）。
      // Issue #155：stalled 子态（running 专属）覆盖文案「无响应」+ 警示图标 + 降调色类
      //  （.toolcard-status-stalled——旋转盘换静态警示，诚实信号「跑了但没响应」）。
      statusEl.textContent = "";
      const icon = this.stalled ? svgIcon(WARNING_ICON_D) : statusIcon(this.status);
      if (icon) statusEl.appendChild(icon);
      statusEl.appendChild(
        document.createTextNode(this.stalled ? d("tool.status.stalled") : statusLabel(this.status))
      );
      statusEl.className = `toolcard-status status-${this.status}${this.stalled ? " toolcard-status-stalled" : ""}`;
    }
    if (argsEl) argsEl.textContent = this.argsBuffer;
    if (outputEl) outputEl.textContent = this.outputText;
    if (copyBtn) copyBtn.hidden = !this.outputTruncated;
    if (summaryEl) summaryEl.setAttribute("title", statusLabel(this.status));
    this.refreshElapsed();
  }

  finalize(block: UiBlock): void {
    if (block.type !== "toolcall") return;
    this.argsBuffer = block.args;
    this.summary = block.summary;
    this.status = block.status;
    this.outputText = block.output;
    this.outputTruncated = block.outputTruncated;
    this.lastActivityAt = Date.now();
    this.stalled = false; // 终稿恒清 stalled 面（既有状态机回归零干扰）
    this.refresh();
    this.rebuildBody();
  }

  /** Issue #149：工具卡全字段权威比对（id/tool/args/summary/status/output/outputTruncated
   *  逐项一致 → true——终态事件已到位的卡才可与终稿对账收养）。 */
  matchesFinalBlock(block: UiBlock): boolean {
    if (block.type !== "toolcall") return false;
    return (
      block.id === this.toolCallId &&
      block.tool === this.toolName &&
      block.args === this.argsBuffer &&
      block.summary === this.summary &&
      block.status === this.status &&
      block.output === this.outputText &&
      block.outputTruncated === this.outputTruncated
    );
  }

  /** Issue #149 收养收尾：body 定型触达（类型化/富渲染与重放路径同构——matchesFinalBlock
   *  前置 = 终态在位，rebuildBody 终态一次性执行；流式骨架直写形态就此定型为终稿形态，
   *  head（状态段/耗时定格）已由 toolcall_status 事件先行定型零重触）。 */
  completeForAdoption(): void {
    this.rebuildBody();
  }
}


// ---------- Issue #53 阶段二：终态 body 类型化分派表（五类专用形态 + 通用兜底） ----------
// 语义：head（#47 三段基干 + 状态 + elapsed）不动，body 按 toolName 分派；args 在 webview 侧
// JSON.parse（失败/非对象 → 通用兜底卡，#47 形态零回归）；宿主协议零改动。仅在终态执行
// （性能红线验收 5：不进流式热路径——running 期间恒走通用骨架文本直写）。

function toolSectionLabel(text: string): HTMLElement {
  return el("div", "toolcard-section-label", text);
}

/** 复制全部按钮（FR-CHAT-04 大输出截断语义保留；仅截断卡显示）。 */
function appendCopyButton(body: HTMLElement, outputTruncated: boolean, toolCallId: string, onCopy: (id: string) => void): void {
  if (!outputTruncated) return;
  const copyBtn = el("button", "toolcard-copy", d("tool.copyAll"));
  copyBtn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    onCopy(toolCallId);
  });
  body.appendChild(copyBtn);
}

/** 折叠展开钮（read 预览 / diff 折叠共用控件：展开剩余 N 行，展开后自移除）。 */
function buildFoldToggle(hiddenLineCount: number, onExpand: () => void): HTMLElement {
  const btn = el("button", "toolcard-fold-toggle", d("tool.foldExpand", { n: hiddenLineCount, count: hiddenLineCount }));
  btn.type = "button";
  btn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    onExpand();
    btn.remove();
  });
  return btn;
}

/** 分派表：bash —— 命令行 $ 前缀 + 输出尾部 + exit 状态色。
 *  exit 行解析自 pi bash 工具输出尾部「Command exited with code N」（非零退出时 isError 文本
 *  末行）；success 且无该行 → 推断 exit 0（bash 工具契约：非零退出必 isError）；aborted/timeout
 *  等非 success 终态 → 零 exit 徽标（不可知不杜撰）。 */
function buildBashBody(
  parsed: Record<string, unknown>,
  output: string,
  status: string,
  outputTruncated: boolean,
  toolCallId: string,
  onCopy: (id: string) => void,
  rawArgs: string
): HTMLElement {
  const body = el("div");
  const command = typeof parsed.command === "string" && parsed.command.length > 0 ? parsed.command : rawArgs;
  // 类名保留 toolcard-args（输入域既有契约选择器；FR-CHAT-04 集成回归锚点）——命令行即输入形态。
  const cmdline = el("pre", "toolcard-args toolcard-bash-cmdline");
  const prompt = el("span", "toolcard-bash-prompt", "$");
  prompt.setAttribute("aria-hidden", "true");
  cmdline.appendChild(prompt);
  cmdline.appendChild(el("code", "toolcard-bash-command", command));
  body.appendChild(cmdline);
  body.appendChild(toolSectionLabel(d("tool.section.output")));
  const exit = bashExitCode(output) ?? (status === "success" && parsed.command !== undefined ? 0 : null);
  const failed = exit !== null && exit !== 0;
  const outputPre = el("pre", `toolcard-output toolcard-bash-output${failed ? " toolcard-bash-output-failed" : ""}`);
  outputPre.textContent = output;
  body.appendChild(outputPre);
  if (exit !== null) {
    body.appendChild(el("span", `toolcard-exit status-${exit === 0 ? "success" : "error"}`, `exit ${exit}`));
  }
  appendCopyButton(body, outputTruncated, toolCallId, onCopy);
  return body;
}

/** 分派表：read —— 路径 chip + 行数徽标；输出首尾各 N 行折叠 + 展开。 */
function buildReadBody(parsed: Record<string, unknown>, output: string): HTMLElement {
  const body = el("div");
  const chips = el("div", "toolcard-arg-chips");
  const path = typeof parsed.path === "string" ? parsed.path : "";
  chips.appendChild(el("span", "toolcard-path-chip", path));
  const lines = output.length === 0 ? [] : output.replace(/\n$/, "").split("\n");
  chips.appendChild(el("span", "toolcard-line-badge", `${lines.length} 行`));
  body.appendChild(chips);
  body.appendChild(toolSectionLabel(d("tool.section.output")));
  if (lines.length > TOOL_READ_PREVIEW_LINES * 2) {
    const pre = el("pre", "toolcard-output toolcard-read-preview");
    const head = lines.slice(0, TOOL_READ_PREVIEW_LINES);
    const tail = lines.slice(lines.length - TOOL_READ_PREVIEW_LINES);
    for (const [i, line] of head.entries()) {
      const row = el("div", "toolcard-preview-line", line);
      if (i === head.length - 1) row.classList.add("toolcard-preview-edge");
      pre.appendChild(row);
    }
    pre.appendChild(buildFoldToggle(lines.length - TOOL_READ_PREVIEW_LINES * 2, () => {
      pre.textContent = lines.join("\n");
    }));
    for (const line of tail) {
      pre.appendChild(el("div", "toolcard-preview-line", line));
    }
    body.appendChild(pre);
  } else {
    const pre = el("pre", "toolcard-output");
    pre.textContent = output;
    body.appendChild(pre);
  }
  return body;
}

/** 行级 diff 行集（edit）：edits[] 逐对 oldText（- 行）/newText（+ 行）——args 单源重建
 *  （宿主协议零改动：edit 工具输出的 diff details 不入协议，仅 content 一行文本；webview 侧
 *  以入参重建展示语义）。形态不符（edits 非法/空）→ null（调用方走通用兜底）。 */
function collectEditDiffRows(parsed: Record<string, unknown>): DiffRow[] | null {
  if (!Array.isArray(parsed.edits) || parsed.edits.length === 0) return null;
  const rows: DiffRow[] = [];
  let valid = false;
  for (const entry of parsed.edits) {
    if (typeof entry !== "object" || entry === null) continue;
    const record = entry as Record<string, unknown>;
    if (typeof record.oldText !== "string" || typeof record.newText !== "string") continue;
    valid = true;
    for (const text of splitDiffLines(record.oldText)) rows.push({ kind: "del", text });
    for (const text of splitDiffLines(record.newText)) rows.push({ kind: "add", text });
  }
  return valid ? rows : null;
}

/** 行级 diff 行集（write）：content 全 + 行（新文件全文即新增行）。 */
function collectWriteDiffRows(parsed: Record<string, unknown>): DiffRow[] | null {
  if (typeof parsed.content !== "string") return null;
  return splitDiffLines(parsed.content).map((text) => ({ kind: "add" as const, text }));
}

/** 分派表：edit/write —— 路径 chip + 行数徽标；输出侧行级 diff（+/- 行 --sd-diff-* 着色 +
 *  行号列，超阈值折叠）。行号列 = diff 渲染行序（文件内偏移协议不携带——诚实口径不杜撰）。 */
function buildEditWriteBody(toolName: string, parsed: Record<string, unknown>, output: string): HTMLElement {
  const body = el("div");
  const rows = toolName === "write" ? collectWriteDiffRows(parsed) : collectEditDiffRows(parsed);
  const path = typeof parsed.path === "string" ? parsed.path : "";
  const chips = el("div", "toolcard-arg-chips");
  chips.appendChild(el("span", "toolcard-path-chip", path));
  chips.appendChild(el("span", "toolcard-line-badge", `${rows === null ? 0 : rows.length} 行`));
  body.appendChild(chips);
  body.appendChild(toolSectionLabel(d("tool.section.output")));
  if (rows === null) return body; // 形态不符：字段壳直出（分派入口已兜底通用卡，此处不达）
  const box = el("div", "toolcard-diff");
  if (rows.length > TOOL_DIFF_COLLAPSE_LINES) {
    appendDiffRows(box, rows.slice(0, TOOL_DIFF_COLLAPSE_LINES), 1);
    box.appendChild(buildFoldToggle(rows.length - TOOL_DIFF_COLLAPSE_LINES, () => {
      appendDiffRows(box, rows.slice(TOOL_DIFF_COLLAPSE_LINES), TOOL_DIFF_COLLAPSE_LINES + 1);
    }));
  } else {
    appendDiffRows(box, rows, 1);
  }
  body.appendChild(box);
  // 工具原始输出（如 "Successfully replaced N block(s) in …"）保留为终态佐证行。
  if (output.length > 0) {
    const pre = el("pre", "toolcard-output toolcard-result-note");
    pre.textContent = output;
    body.appendChild(pre);
  }
  return body;
}

/** 行级 diff 行渲染：+/- 行着 --sd-diff-add/del（阶段一 token，styles.css 类组消费）+
 *  行号列（2 档宽：总行数 ≤99 窄档 / 其余宽档，右对齐）。 */
function appendDiffRows(container: HTMLElement, rows: DiffRow[], startNumber: number): void {
  const width = rows.length + startNumber - 1 > 99 ? 4 : 2;
  for (const [i, row] of rows.entries()) {
    const rowEl = el("div", `diff-row diff-${row.kind}`);
    const num = el("span", "diff-line-number", String(startNumber + i).padStart(width, " "));
    const text = el("span", "diff-line-text", `${row.kind === "del" ? "-" : "+"} ${row.text}`);
    rowEl.appendChild(num);
    rowEl.appendChild(text);
    container.appendChild(rowEl);
  }
}

/** 分派表：search 族（grep/find/ls）—— 通用兜底 + 命中数徽标（非空输出行数）。
 *  pattern/glob 与路径入 chip 行；输出域保持通用直出形态。 */
function buildSearchBody(parsed: Record<string, unknown>, output: string): HTMLElement {
  const body = el("div");
  const chips = el("div", "toolcard-arg-chips");
  const pattern = typeof parsed.pattern === "string" ? parsed.pattern : typeof parsed.glob === "string" ? parsed.glob : "";
  if (pattern) chips.appendChild(el("span", "toolcard-path-chip", pattern));
  const path = typeof parsed.path === "string" ? parsed.path : "";
  if (path) chips.appendChild(el("span", "toolcard-path-chip", path));
  chips.appendChild(el("span", "toolcard-line-badge", `命中 ${countMatchLines(output)}`));
  body.appendChild(chips);
  body.appendChild(toolSectionLabel(d("tool.section.output")));
  const pre = el("pre", "toolcard-output");
  pre.textContent = output;
  body.appendChild(pre);
  return body;
}

/** Issue #53 阶段二分派表入口：args webview 侧 JSON.parse（失败/非对象 → null → 通用兜底卡，
 *  #47 形态零回归）；未知工具不推测语义，一律通用兜底。返回元素不带 toolcard-body 类
 *  （rebuildBody 统一补挂）。 */
function buildTypedToolBody(
  toolName: string,
  args: string,
  output: string,
  status: string,
  outputTruncated: boolean,
  toolCallId: string,
  onCopy: (id: string) => void
): HTMLElement | null {
  const parsed = parseToolArgs(args);
  if (parsed === null) return null;
  switch (toolName) {
    case "bash":
      return buildBashBody(parsed, output, status, outputTruncated, toolCallId, onCopy, args);
    case "read":
      return buildReadBody(parsed, output);
    case "edit":
    case "write":
      return buildEditWriteBody(toolName, parsed, output);
    case "grep":
    case "find":
    case "ls":
      return buildSearchBody(parsed, output);
    default:
      return null;
  }
}

function compact(text: string, max = 80): string {
  const collapsed = text.replace(/\s+/g, " ").trim();
  return collapsed.length > max ? `${collapsed.slice(0, max)}…` : collapsed;
}

/** Issue #47：思考终稿头部摘要（snippet 段文案）：取首行（首个换行前）、空白折叠后截 ~40 字符。 */
function thinkingSnippet(text: string, max = 40): string {
  return compact(text.split("\n")[0] ?? "", max);
}

/** Issue #218（批 P16）：thinking 字符计数大数缩写——<10,000 原值整数；≥10,000 → k
 *  一位小数去尾 0（10,000 →「10k」/10,100 →「10.1k」）；≥1,000,000 → M（1,000,000 →「1M」/
 *  1,500,000 →「1.5M」——compactTokenCount k/M 全口径对齐：同生成式一位小数去尾 0）。
 *  与 compactTokenCount（webview/main/usageMeter.ts，阈值 1k）分轨定夺留珠：①阈值分轨——
 *  本面取 1 万（会话留痕示例口径 10k/10.1k：思考块 snippet 为行内短摘要面，万内原值整数
 *  位数可读性尚可；compactTokenCount 1k 阈值属用量计量紧凑面——两域阈值各自定夺）；②零复用
 *  分置——阈值不同无法直接复用同一导出，且 messages.ts（render 域）不引入 ../main 链
 *  （main.ts 模块级 DOM 副作用），本地副本先例 = usageMeter.ts compactTokenCount 对
 *  render/format.ts 的同构分置。floor 消费点口径：输入已 floor（显示值整数语义——缩写
 *  不超前权威值；缩写一位小数为呈现舍入，compactTokenCount 同 toFixed 口径）。导出 =
 *  单测边界断言面（formatElapsed 同构先例）。 */
export function formatThinkingCharCount(n: number): string {
  if (n < 10_000) return String(n);
  if (n < 1_000_000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
}

/** 单条消息视图：负责流式增量与权威终稿渲染。 */
export class MessageView {
  readonly root: HTMLElement;
  private readonly timeEl: HTMLElement;
  private readonly bodyEl: HTMLElement;
  private readonly blocks = new Map<number, BlockView>();
  private cursorEl: HTMLElement | null = null;
  private pulseDotsEl: HTMLElement | null = null;
  private finalized = false;
  /** Issue #159（批 M4）：流式块创建路径标记（is-settling 判据——fromUiMessage 静态构造恒 false）。 */
  private liveStreamed = false;
  /** Issue #185（批 O3）：工具中间轮终稿块处置快照（finalize 冻结——跨消息段协调器重排数据源）。
   *  块访问 view["toolTurnDispositions"] = 同模块协调器跨实例访问先例（view["toolCallId"] 同族）。 */
  private toolTurnDispositions: ToolTurnBlockDisposition[] | null = null;
  /** Issue #191（批 P3）：工具中间轮终稿消息引用（提前收拢冻结面数据源——final 后
   *  tool_execution_start 消费点按块序重建 disposition 快照；块访问 view["finalToolTurnMessage"]
   *  = view["toolTurnDispositions"] 同族跨实例访问先例）。 */
  private finalToolTurnMessage: UiMessage | null = null;
  /** Issue #191（批 P3）：提前收拢标记（final 后 tool_execution_start 消费点已收拢 →
   *  后续 status 事件仅组内就地刷新；与 flowToolTurnViews 入册位分离——终稿面 finalize
   *  平铺入册（running 卡不收拢）后收拢点仍需一次触发，幂等键独立成面）。 */
  private flowEarlyCollected = false;
  /** Issue #185：消息尾标节点（跨消息重排时随节点序殿后——中止/错误行不因组卡重排丢失）。 */
  private tailMarkerEls: HTMLElement[] = [];

  constructor(
    readonly id: string,
    readonly role: "user" | "assistant",
    private readonly onCopy: (toolCallId: string) => void
  ) {
    this.root = el("div", `message message-${role}`);
    this.root.dataset.messageId = id;
    // Issue #71 ④：实时到达消息挂 is-entering 入场类（user_message/stream_start 构造路径；
    // 静态构造（fromUiMessage，历史批量/终稿补建）构造后移除——避免整屏动画风暴，#71 验收①）。
    // JS 仅挂类（原文口径）：动画一次即收尾（CSS 终态即元素自然态，类留存零视觉残留）；
    // 挂载仅构造瞬间一次，delta 重排仅重建 bodyEl 内块视图不触碰根节点不触发重播（R-37 零新增）。
    this.root.classList.add("is-entering");
    // FR-CHAT-10 ⑤：无 User/Assistant 角色前缀，改为 HH:mm 时间戳；
    // 流式期间先以创建时刻占位，终稿（message.finalize）以权威 timestamp 覆盖。
    this.timeEl = el("div", "message-time", formatHHmm(Date.now()));
    this.root.appendChild(this.timeEl);
    this.bodyEl = el("div", "message-body");
    this.root.appendChild(this.bodyEl);
    if (role === "assistant") {
      this.cursorEl = el("span", "stream-cursor", "▍");
      // Issue #53 阶段三:assistant 流式尾部三点 pulse(工作指示动效)
      this.pulseDotsEl = el("span", "stream-pulse-dots", "···");
    }
  }

  /** 静态构造：从权威 UiMessage 渲染（历史/终稿）。 */
  static fromUiMessage(message: UiMessage, onCopy: (toolCallId: string) => void): MessageView {
    const view = new MessageView(message.id, message.role, onCopy);
    // Issue #71 ④：静态构造零动画（历史批量加载零动画风暴，#71 验收①）——入场类不参与本路径。
    view.root.classList.remove("is-entering");
    view.finalize(message);
    return view;
  }

  private blockView(index: number, init: () => BlockView): BlockView {
    let view = this.blocks.get(index);
    if (!view) {
      this.liveStreamed = true; // Issue #159（批 M4）：流式块创建路径标记（is-settling 挂载判据）
      view = init();
      this.blocks.set(index, view);
      const ordered = [...this.blocks.entries()].sort((a, b) => a[0] - b[0]);
      this.bodyEl.innerHTML = "";
      for (const [, v] of ordered) this.bodyEl.appendChild(v.root);
      if (this.cursorEl && this.role === "assistant" && !this.finalized) {
        this.bodyEl.appendChild(this.cursorEl);
        if (this.pulseDotsEl) this.bodyEl.appendChild(this.pulseDotsEl);
      }
    }
    return view;
  }

  textDelta(index: number, delta: string): void {
    const view = this.blockView(index, () => new TextBlockView());
    if (view instanceof TextBlockView) view.appendDelta(delta);
  }

  thinkingDelta(index: number, delta: string): void {
    const view = this.blockView(index, () => {
      const created = new ThinkingBlockView();
      created.startLiveTimer(); // Issue #164：流式创建即起表（工厂单源；历史重建路径不起表）
      return created;
    });
    if (view instanceof ThinkingBlockView) view.appendDelta(delta);
  }

  /**
   * Issue #194（批 P4）：thinking_end 流式消费入口（宿主翻译转发——pi 思考实际结束信号）：
   * 定位既有 ThinkingBlockView 提前定格（endThinkingEarly：freezeTiming 幂等[已 frozenMs
   * 判据] + #181 自动收回提前兑现——不等整条消息 message_final）。视图缺席（迟到/乱序/
   * index 未建/已终稿重放重建）零动作——message_final 终稿兑底路径保持（旧宿主零回退）；
   * 迟到 delta 泵内 FIFO 后至零破坏（appendDelta 与定格面正交——文本照常落）。历史重放
   * 无流式时源不触发本入口（isLive 恒否零动作）。
   */
  thinkingEnd(index: number): void {
    const view = this.blocks.get(index);
    if (view instanceof ThinkingBlockView) view.endThinkingEarly();
  }

  toolcallStart(index: number, toolCallId: string, toolName: string, args: string, summary: string): void {
    const view = this.blockView(index, () => new ToolCardView(toolCallId, toolName, this.onCopy));
    if (view instanceof ToolCardView) {
      if (args) view.appendArgsDelta(args);
      if (summary) view.setSummary(summary);
    }
  }

  toolcallDelta(index: number, delta: string): void {
    const view = this.blocks.get(index);
    if (view instanceof ToolCardView) view.appendArgsDelta(delta);
  }

  toolcallStatus(toolCallId: string, status: string, summary?: string, output?: string, outputTruncated?: boolean): void {
    for (const view of this.blocks.values()) {
      if (view instanceof ToolCardView && view["toolCallId"] === toolCallId) {
        if (summary !== undefined) view.setSummary(summary);
        view.setStatus(status, output, outputTruncated);
      }
    }
    // 【#191（批 P3）聚合时机前移——人类定夺 B】tool_execution_start 消费点：宿主既有翻译链
    // （piBridge tool_execution_start → toolcall_status(running)）在工具中间轮 message_final
    // 之后到达（pi 真实序：message_end → tool_execution_start——事件即事实，执行已经开始）。
    // webview 侧可观测特征 = final 后首次该 toolCallId 的 status 事件（宿主在 final 后发
    // status 的唯一源 = 工具执行域事件；final 前的 toolcall_end 同键 running 事件在本视图
    // finalized=false 时不触发）。判定：本消息为工具中间轮（#184 toolTurn 轮位标记）+ 已
    // finalize + 尚未收拢 → 提前收拢（基础面判据，收拢后永不回退平铺）；已收拢则跳过（幂等
    // ——后续 update/end 的 status 事件仅组内就地刷新，零重排闪烁）。status 任意值均作收拢
    // 触发（事件即事实；快工具下泵尾项覆盖合并可能将 running 合并成 success，终态到达同样
    // 证明执行已开始——完备性兑底，泵合并语义 #D-04 同源留痕）。幂等键 = flowEarlyCollected
    // 标记（与 flowToolTurnViews 入册位分离——终稿面 finalize 平铺入册后收拢点仍需一次触发）。
    // main.ts 事件路由零改动（消费点内聚 render 层）；流式 delta 热路径零进入（事件驱动低频，
    // 红线保持）。
    if (
      this.finalized &&
      this.finalToolTurnMessage !== null &&
      !this.flowEarlyCollected &&
      this.root.isConnected
    ) {
      this.flowEarlyCollected = true;
      flowCollectToolTurnEarly(this);
    }
  }

  /** message_final：整体替换该消息 DOM（权威终稿）。Issue #53 阶段二：终稿一次性执行——
   *  ①旧流式视图计时态/展开态采集（耗时交接 + 分组豁免）；②类型化 body（分派表）；
   *  ③活动分组（连续 toolcall 块段 ≥ TOOL_GROUP_MIN_RUN 折叠为一行组卡，#110 聚合 v2 语义）。均不进流式热路径。
   *  Issue #149（批 M3b）完成态权威比对零重放：流式视图与权威终稿全量一致（trim 归一文本 +
   *  工具卡全字段）→ 就地收养既有视图（零重渲染——收尾零闪烁，仅收尾动作：流式游标已清 +
   *  pending 上色恢复 + 尾段占位清场）；不一致/比对异常 → 既有整体重放路径（宁可重放不丢内容）。 */
  finalize(message: UiMessage): void {
    const wasFinal = this.finalized;
    this.finalized = true;
    // Issue #159（批 M4）：完成收束——实时完成的 assistant 回复挂 is-settling（末段分隔线
    // scaleX 展开 0.9s 定格）；历史重放零动画风暴——fromUiMessage 静态构造不经流式块工厂
    // （liveStreamed 恒 false），#71 验收①口径同构。【批 O1/#184 重锚】轮位豁免：
    // stopReason=toolUse 工具中间轮不挂（agent 循环一消息一工具形态下原判据每消息误挂
    // 「会话结束」线——#159「回复完成收束」run 粒度语义的消息粒度落点修正；翻译单点 =
    // PiBridge.buildUiMessage toolTurn；终轮 stop/length/error/aborted 照挂——自然完成/
    // 截断/异常中止均保留收束语义；#149 收养路径同判据统一生效）。
    if (!wasFinal && message.role === "assistant" && this.liveStreamed && !message.toolTurn) this.root.classList.add("is-settling");
    // Issue #53 阶段三:终态清除流式指示(stream-cursor + pulse dots)
    if (this.cursorEl) { this.cursorEl.remove(); this.cursorEl = null; }
    if (this.pulseDotsEl) { this.pulseDotsEl.remove(); this.pulseDotsEl = null; }
    this.timeEl.textContent = formatHHmm(message.timestamp);
    // Issue #149：流式 → 终稿一次性转换优先收养（一致零重放；已 finalize 的二次终稿恒重放）。
    if (!wasFinal && this.tryAdoptStreamedViews(message)) return;
    // Issue #53 阶段二：旧视图态采集——耗时计时跨终稿重建交接（宿主协议零改动，唯一时源 =
    // 流式视图 Date.now 计时）；用户手动展开过的卡记入分组豁免集（展开卡不折叠）。采集即停表，
    // 旧视图统一回收不再悬挂 interval。【批 M4/#164 重锚】thinking 计时同构采集（定格值随终稿
    // 重建不丢——#163 验收「含终稿重建路径」）。
    const timingByTool = new Map<string, ToolTimingState>();
    const timingByThinking = new Map<number, ThinkingTimingState>();
    const expandedToolCallIds = new Set<string>();
    for (const [index, view] of this.blocks) {
      if (view instanceof ToolCardView) {
        timingByTool.set(view["toolCallId"], view.captureTiming());
        if (view["userExpanded"]) expandedToolCallIds.add(view["toolCallId"]);
      }
      if (view instanceof ThinkingBlockView) timingByThinking.set(index, view.captureTiming());
    }
    this.blocks.clear();
    this.bodyEl.innerHTML = "";
    const views: Array<BlockView | null> = message.blocks.map((block) => this.createFinalBlock(block));
    // #D-04：终稿块视图回填 this.blocks（含组内成员卡——迟到 toolcall_status 按 toolCallId 匹配
    // 路由，不因分组丢失）；同批耗时交接（历史重放无流式前驱 → 零耗时显示，不杜撰）；
    // 【批 M4/#164】thinking 计时交接同构（无前驱 → 零耗时回退「思考过程」形态不杜撰）。
    message.blocks.forEach((block, index) => {
      const view = views[index];
      if (!view) return;
      this.blocks.set(index, view);
      if (view instanceof ToolCardView && block.type === "toolcall") {
        view.adoptTiming(timingByTool.get(block.id) ?? { startAt: null, frozenMs: null });
      }
      if (view instanceof ThinkingBlockView && block.type === "thinking") {
        view.adoptTiming(timingByThinking.get(index) ?? { startAt: null, frozenMs: null });
      }
    });
    // 终稿布局（重放路径）：分组折叠 + 平铺 + 中止/错误尾标（收养路径同构共源）。
    // 【#185（批 O3）】双通道分派：工具中间轮（toolTurn——agent 循环一消息一工具形态）→
    // 跨消息虚拟段协调器接管布局（run 内连续可聚块跨消息成卡；消息语义边界零改动：
    // id/blocks 表/计时交接已在上方既有路径完成，聚合为纯展示层）；其余（user 回声终稿 /
    // 终轮——终轮排除聚合，独立展示）→ 既有单消息 buildFinalNodes + run 边界收口复位。
    // 【#191（批 P3）】工具中间轮终稿引用留存（提前收拢数据源——流式实时序 final 先于
    // tool_execution_start，收拢点后移至事件消费点；终稿面 finalize 判据零变化）。
    if (message.role === "assistant" && message.toolTurn === true) {
      this.finalToolTurnMessage = message;
      flowAppendToolTurn(this, message, views, expandedToolCallIds);
    } else {
      this.finalToolTurnMessage = null;
      resetToolFlowAggregation(); // 【#185】run 边界（user / 终轮）：在途段收口定格
      const replayNodes = this.buildFinalNodes(views, message, expandedToolCallIds);
      for (const node of replayNodes) this.bodyEl.appendChild(node);
    }
    this.appendMessageTailMarkers(message);
    this.root.classList.toggle("message-aborted", message.aborted === true);
    this.root.classList.toggle("message-error-message", Boolean(message.errorMessage));
  }

  /** Issue #149：流式视图收养（零重渲染路径）——全量比对命中后既有视图就地承接终稿
   *  （收尾动作见各 completeForAdoption）；布局通道与重放路径同构（聚合分组 + 尾标），
   *  布局序列与现时 DOM 同序同引时零 DOM 变更（收尾零闪烁的完整语义——分组折叠触发时
   *  仅重组包裹层，成员内容零重渲染）。 */
  private tryAdoptStreamedViews(message: UiMessage): boolean {
    let views: Array<BlockView | null>;
    try {
      if (this.blocks.size !== message.blocks.length) return false;
      views = message.blocks.map((block, index) => {
        const view = this.blocks.get(index);
        return view !== undefined && view.matchesFinalBlock(block) ? view : null;
      });
      if (views.some((v) => v === null)) return false;
    } catch {
      return false; // 比对失败安全降级（Issue #149 方案 3：任何异常按不一致处理）
    }
    for (const view of views) view!.completeForAdoption();
    const expandedToolCallIds = new Set<string>();
    for (const view of views) {
      if (view instanceof ToolCardView && view["userExpanded"]) expandedToolCallIds.add(view["toolCallId"]);
    }
    // 【#185（批 O3）】收养路径同判据双通道（#184 收束线豁免同构）：工具中间轮 → 跨消息段
    // 协调器（收养视图原根随重排并入组卡——零重渲染收尾语义保持：单工具段节点序不变零 DOM
    // 触碰）；其余 → 既有单消息布局 + run 边界收口复位（user 回声终稿 / 终轮排除聚合）。
    // 【#191（批 P3）】终稿引用留存同构（收养路径同判据统一生效——收养面 final 后收拢触发
    // 同口径；非 toolTurn 清位，重 finalize 守卫同源）。
    if (message.role === "assistant" && message.toolTurn === true) {
      this.finalToolTurnMessage = message;
      flowAppendToolTurn(this, message, views, expandedToolCallIds);
    } else {
      this.finalToolTurnMessage = null;
      resetToolFlowAggregation();
      const nodes = this.buildFinalNodes(views, message, expandedToolCallIds);
      const current = [...this.bodyEl.children];
      if (nodes.length !== current.length || nodes.some((n, i) => n !== current[i])) {
        this.bodyEl.replaceChildren(...nodes);
      }
    }
    this.appendMessageTailMarkers(message);
    this.root.classList.toggle("message-aborted", message.aborted === true);
    this.root.classList.toggle("message-error-message", Boolean(message.errorMessage));
    return true;
  }

  /** 终稿布局通道（重放/收养共源）：Issue #110 聚合 v2 → Issue #129 聚合 v3——判据自「连续
   *  toolcall 块段」升级为「连续 {可聚 toolcall, thinking} 块的极大序列」——thinking 不再断段
   *  （#110 边界「不聚 thinking 块两侧」被人类显式推翻：think → tool → think → tool 为 agent
   *  循环典型形态，思考流打碎工具组卡视觉噪音大；thinking 是思考流非回复，不属人类明示的正文
   *  打断面）。段中断条件：①模型正文（text 块——人类明示的唯一语义打断面）；②错误/中止卡
   *  （#89 既有语义：错误具信息优先级不折入）；③用户手动展开过的卡（#89 展开粘滞豁免）。段内
   *  toolcall 成员数 ≥ TOOL_GROUP_MIN_RUN 折叠为一张组卡（段内 thinking 一并折入含首尾——「引导
   *  性思考与执行流同语境」）；toolcall 成员 < 2 整段原样平铺（thinking + tool1 零聚合——阈值
   *  语义保持，thinking 不计数）；单工具调用永不折。 */
  private buildFinalNodes(views: Array<BlockView | null>, message: UiMessage, expandedToolCallIds: Set<string>): HTMLElement[] {
    const appendNodes: HTMLElement[] = [];
    let run: ToolGroupMember[] = [];
    const flushRun = (): void => {
      const toolCount = run.filter((m) => m.kind === "toolcall").length;
      if (toolCount >= TOOL_GROUP_MIN_RUN) {
        appendNodes.push(buildToolGroupCard(run)); // 【#185 重锚归因】组卡构造升模块单源（跨消息段协调器共源）
      } else {
        for (const member of run) appendNodes.push(member.view.root);
      }
      run = [];
    };
    message.blocks.forEach((block, index) => {
      const view = views[index];
      if (view instanceof ToolCardView && block.type === "toolcall" && block.status === "success" && !expandedToolCallIds.has(block.id)) {
        run.push({ kind: "toolcall", view }); // 任意工具名入段（同名判据随 #110 退役）
        return;
      }
      if (view instanceof ThinkingBlockView && block.type === "thinking") {
        run.push({ kind: "thinking", view }); // #129 v3：thinking 折入段（不断段、不计数）
        return;
      }
      flushRun(); // 非可聚块（text/错误中止/展开过）断段
      if (view) appendNodes.push(view.root);
    });
    flushRun();
    return appendNodes;
  }

  /** 消息尾标（重放/收养共源）：中止标记 + 错误行（仅存在时追加——零存在面零 DOM 变更）。
   *  【#185（批 O3）】节点随建随记（tailMarkerEls）——跨消息段重排时随节点序殿后重排
   *  （节点位移不重建——中止/错误行不因组卡重排丢失）。 */
  private appendMessageTailMarkers(message: UiMessage): void {
    this.tailMarkerEls = [];
    if (message.aborted) {
      // Issue #96（U-05）：停止图标 SVG 化（STOP_ICON_D，随 .status-aborted 同系降调色）。
      const marker = el("div", "aborted-marker");
      marker.appendChild(svgIcon(STOP_ICON_D));
      marker.appendChild(document.createTextNode("已中止"));
      this.bodyEl.appendChild(marker);
      this.tailMarkerEls.push(marker);
    }
    if (message.errorMessage) {
      // Issue #96（U-05）：警示图标 SVG 化（WARNING_ICON_D，随 .message-error 错误色 currentColor）。
      const errorRow = el("div", "message-error");
      errorRow.appendChild(svgIcon(WARNING_ICON_D));
      errorRow.appendChild(document.createTextNode(message.errorMessage));
      this.bodyEl.appendChild(errorRow);
      this.tailMarkerEls.push(errorRow);
    }
  }

  private createFinalBlock(block: UiBlock): BlockView | null {
    switch (block.type) {
      case "text": {
        const view = new TextBlockView();
        view.finalize(block);
        return view;
      }
      case "thinking": {
        const view = new ThinkingBlockView();
        view.finalize(block);
        return view;
      }
      case "toolcall": {
        const view = new ToolCardView(block.id, block.tool, this.onCopy);
        view.finalize(block);
        return view;
      }
      default:
        return null;
    }
  }
}

export function escapePlainText(text: string): string {
  return escapeText(text);
}
