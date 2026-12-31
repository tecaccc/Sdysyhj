// Issue #201（批 P8·阶段二·架构 A）：webview 侧动作路由构造面（消息路由字段 sessionId 单源）。
// 职责边界（阶段二最小接线——Issue 正文③「webview 侧仅动作消息构造面最小接线」）：
//   ①活动会话 id 承接（session_reset 权威载荷——与消息流重建同一收敛点，#202 视图交换/
//     消息分区缓存零预埋：本模块只持单值不持分区）；
//   ②出站动作消息族构造面附路由字段（prompt/abort/set_model/refresh_session/
//     request_compact——与宿主 requireRoutedBridge 路由族一一对应；未知会话[未收
//     session_reset]零携带——宿主缺省归活动会话[向下兼容]）。
// 形态留痕：post 函数体自 main.ts 迁入（main.ts 2999/3000 R-65 余量 1——零净增红线，
// 批 N runElapsed 域拆分先例同构；acquireVsCodeApi 单实例约束[二次调用抛错] →
// bindSessionRoute 注入 main.ts 既有句柄，本模块零二次 acquire）。
// 非动作消息（switch_session/settings/file_list_request 等）字段在位值缺省——webview
// 出站携带面仅动作族（Issue 正文③口径；非动作族目标恒活动会话无需路由字段）。
import type { WebviewToHost } from "../../src/panel/messages";

/** webview API 句柄形态（main.ts acquireVsCodeApi 返回值的 postMessage 面）。 */
type WebviewApi = { postMessage(message: WebviewToHost): void };

/** API 句柄（main.ts 装载期注入——单次绑定）。 */
let api: WebviewApi | null = null;
/** 当前活动会话 id（session_reset 承接；null = 未知 → 出站零附路由字段）。 */
let routedSessionId: string | null = null;

/** 动作消息族（与宿主 requireRoutedBridge 路由族一一对应——构造面附路由字段的目标集）。 */
const ROUTED_ACTION_KINDS: ReadonlySet<WebviewToHost["kind"]> = new Set([
  "prompt",
  "abort",
  "set_model",
  "refresh_session",
  "request_compact",
]);

/** main.ts 装载期注入 API 句柄（acquireVsCodeApi 单源——本模块零二次 acquire）。 */
export function bindSessionRoute(target: WebviewApi): void {
  api = target;
}

/** 活动会话权威承接（session_reset 到达点——消息流重建与路由字段同步收敛）。 */
export function setRoutedSessionId(sessionId: string): void {
  routedSessionId = sessionId;
}

/** 出站消息派发单源（main.ts 原函数体迁入 + 路由字段附着）：动作消息族且已知活动会话 →
 *  附 sessionId；其余原样派发（非动作族/未知会话零携带——宿主缺省归活动会话）。 */
export function post(message: WebviewToHost): void {
  const routed = routedSessionId !== null && ROUTED_ACTION_KINDS.has(message.kind);
  api?.postMessage(routed ? { ...message, sessionId: routedSessionId! } : message);
}
