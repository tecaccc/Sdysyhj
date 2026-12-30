// 会话轮耗时秒表域模块（Issue #198，批 P6）。
// 【批 P6 域拆分】main.ts R-65 阈值余量不足（2997 + #198 域 ~65 行 = 3062 越线 3000 阈值）
// → 按批 N usageMeter / 批 M1 modelMenu / 批 M5 composerQueueDraft 拆分纪律整体迁出
// （新模块入守恒算式——webview-split-guard 同构升基）。本模块 = run 级计时域体单驻：
// DOM 载体构造 + 计时态 + 起表/定格状态机 + 读值/格式化 + 附段句柄。
// 接线面：setRunState（main.ts）starting 起表 / wasRunning→非 running 定格两点调用
// 本模块导出的 runElapsedStart / runElapsedFreeze（状态机内聚，main.ts 零域体驻留）。
// 流动机制 = webview/render/messages.ts createFlowElapsed 公共底座（#177 flowTicker
// 家族共乘单源——零新增 setInterval；隐藏窗间隔驱动浏览器原生节流 + 每拍 Date.now
// 差值重算非累计增量 = 显形首拍权威值零漂移自愈）。
import { createFlowElapsed, formatElapsed, type FlowElapsedRead } from "../render/messages";

/** Issue #198 载体研发定夺留痕（正文方案 2 两候选二选一）：取 **b) 用量行 usage-line 内部
 *  附段** span#run-elapsed（环后追加——usage-line 子元素非 #input-bottom 直接子项，
 *  usage-row-rich 行序断言零破坏），弃 a) 发送钮旁 chip（操作域 spacer→steer-chip→aside→
 *  send 次序零占据——#74/#77 布局交付面零触碰）。理由：① 与 tok/s 同族信息密度（Issue
 *  正文字面——时间/速率属同一「本轮运行状况」语义域，收敛同一可视口）；② #107 退役口径
 *  零回潮：独立附段非 STATE_TEXT 拼段复辟（usage-line 为 #104/#109 后仅存的底部状态可视口，
 *  与已退役 #status-line 零同构）；③ 硬编码 zh「本轮 Ns」与 usage 域先例同族（usageTitleText
 *  中文文案族——usage 域文案不入 i18n 键表，与 tok/s 段同口径）。
 *  元素永驻 DOM（isConnected 恒真——生命周期唯一驱动点 = setRunState 状态翻转，不依赖
 *  isConnected 自清理；组卡域 #199 消费同一底座但依赖 isConnected 自清理，两消费面口径
 *  各自适配）。 */
const runElapsedEl = document.createElement("span");
runElapsedEl.id = "run-elapsed";
runElapsedEl.className = "usage-run-elapsed";
runElapsedEl.hidden = true; // 空态零占位（起表前/定格后下一轮清零窗口零显示）
document.getElementById("usage-line")!.appendChild(runElapsedEl);

/** Issue #198：run 级计时态——startAt = 本轮起表时刻（starting 置位）；frozenMs = 终态定格
 *  值（idle/aborted/error 置位；下一轮 starting 清零重启——多轮独立计时，run 粒度）。 */
const runTiming: { startAt: number | null; frozenMs: number | null } = { startAt: null, frozenMs: null };

/** Issue #198：读值（createFlowElapsed 消费面——每拍重算非累计增量）。 */
function runElapsedRead(): FlowElapsedRead | null {
  if (runTiming.startAt !== null) return { ms: Math.max(0, Date.now() - runTiming.startAt), live: true };
  if (runTiming.frozenMs !== null) return { ms: runTiming.frozenMs, live: false };
  return null; // 无计时面（从未起表）——清空退订
}

/** Issue #198：显示面单源——流动态 `Ns`（秒表口径 0.1s 位）/定格态 `本轮 Ns`（与
 *  frozenSpeed「上轮 N tok/s」词形同族）。 */
function runElapsedFormat(ms: number, live: boolean): string {
  return live ? formatElapsed(ms) : `本轮 ${formatElapsed(ms)}`;
}

/** Issue #198：附段句柄（hidden 切换与文本写入同源——setRunState 状态机唯一驱动面）。 */
const runElapsedView = createFlowElapsed(runElapsedEl, runElapsedRead, runElapsedFormat);
function runElapsedRefresh(): void {
  runElapsedView.refresh();
  runElapsedEl.hidden = runElapsedEl.textContent === ""; // 空文本即隐藏（零占位）
}

/** Issue #198：起表（starting 单一置位点；定格残留清零重启——多轮独立计时）。 */
export function runElapsedStart(): void {
  runTiming.startAt = Date.now();
  runTiming.frozenMs = null;
  runElapsedRefresh();
}

/** Issue #198：终态定格（wasRunning→非 running 转变点；aborted/error 同定格——正文
 *  「区分文案可留痕」为可选面，本批不区分）。无 startAt（starting 未达即终态的窄路径）零
 *  定格不杜撰。 */
export function runElapsedFreeze(): void {
  if (runTiming.startAt === null) return;
  runTiming.frozenMs = Math.max(0, Date.now() - runTiming.startAt);
  runTiming.startAt = null;
  runElapsedRefresh();
}
