// 插件 settings 解析（仅 UI 相关项；纯函数，便于单测）。

export type PiRuntimeMode = "auto" | "path" | "bundled";
export type SendMode = "steer" | "followUp";

export interface SdysyhjConfig {
  piRuntime: PiRuntimeMode;
  piPath: string;
  /** 新建会话默认 thinking 等级：自由字符串透传给 pi（枚举以 pi 侧返回为准，不固化），空 = 继承 */
  thinkingDefault: string;
  outputTailLines: number;
  sendMode: SendMode;
  /**
   * Issue #102：会话重建类命令（new_session/switch_session）RPC 超时档（毫秒），
   * 默认 90_000；普通命令档不由此项控制（保持实现内置档不动）。
   */
  rpcSessionOpTimeoutMs: number;
}

export const DEFAULT_CONFIG: SdysyhjConfig = {
  piRuntime: "auto",
  piPath: "",
  thinkingDefault: "",
  outputTailLines: 200,
  sendMode: "steer",
  rpcSessionOpTimeoutMs: 90_000,
};

const TAIL_MIN = 10;
const TAIL_MAX = 5000;
/** Issue #102：会话重建超时下限（防止 0/极小值使超时面失效变成立即失败） */
const SESSION_OP_TIMEOUT_MIN = 1_000;

/**
 * 从 key→value 读取器解析配置；非法值一律回退默认（不抛异常）。
 */
export function readConfig(get: (key: string) => unknown): SdysyhjConfig {
  const piRuntimeRaw = get("piRuntime");
  const piRuntime: PiRuntimeMode =
    piRuntimeRaw === "path" || piRuntimeRaw === "bundled" ? piRuntimeRaw : "auto";

  const piPathRaw = get("piPath");
  const piPath = typeof piPathRaw === "string" ? piPathRaw.trim() : "";

  const thinkingRaw = get("thinkingDefault");
  // 透传不固化：等级枚举以 pi 侧（get_available_thinking_levels）返回为准
  const thinkingDefault = typeof thinkingRaw === "string" ? thinkingRaw.trim() : "";

  const tailRaw = get("outputTailLines");
  let outputTailLines = DEFAULT_CONFIG.outputTailLines;
  if (typeof tailRaw === "number" && Number.isFinite(tailRaw)) {
    outputTailLines = Math.min(TAIL_MAX, Math.max(TAIL_MIN, Math.round(tailRaw)));
  }

  const sendModeRaw = get("sendMode");
  const sendMode: SendMode = sendModeRaw === "followUp" ? "followUp" : "steer";

  // Issue #102：会话重建类命令独立超时档；非法/非正值回退默认，下限 1s 钳制
  const sessionTimeoutRaw = get("rpcSessionOpTimeoutMs");
  let rpcSessionOpTimeoutMs = DEFAULT_CONFIG.rpcSessionOpTimeoutMs;
  if (typeof sessionTimeoutRaw === "number" && Number.isFinite(sessionTimeoutRaw) && sessionTimeoutRaw > 0) {
    rpcSessionOpTimeoutMs = Math.max(SESSION_OP_TIMEOUT_MIN, Math.round(sessionTimeoutRaw));
  }

  return { piRuntime, piPath, thinkingDefault, outputTailLines, sendMode, rpcSessionOpTimeoutMs };
}
