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
  /**
   * Issue #106：聊天界面字号基号（px，合法域 12~18）；null = 继承 VS Code 默认
   * （webview 基号 --sd-font-size 保持宿主 --vscode-font-size 引用，五档字阶随基号
   * 系数联动）。越界值在读取面钳制入合法域（宿主校验面；stepper 边界为 webview 面）。
   */
  fontSize: number | null;
  /**
   * Issue #106：代码/等宽文本字号基号（px，合法域 10~16）；null = 继承
   * （默认 = 界面字阶 md 档——现状继承口径）。越界钳制同上。
   */
  monospaceFontSize: number | null;
  /**
   * Issue #200（批 P7）：桥池同时在位的会话实例上限（LRU 驱逐阈值）。默认 3
   * （MAX_ACTIVE_BRIDGES 同源）；非法/越界回退/钳制入合法域 [1, 16]。
   * 激活期一次性读取（重载窗口后生效——与 piRuntime 同档）。
   */
  maxSessionProcesses: number;
}

export const DEFAULT_CONFIG: SdysyhjConfig = {
  piRuntime: "auto",
  piPath: "",
  thinkingDefault: "",
  outputTailLines: 200,
  sendMode: "steer",
  rpcSessionOpTimeoutMs: 90_000,
  fontSize: null,
  monospaceFontSize: null,
  maxSessionProcesses: 3,
};

const TAIL_MIN = 10;
const TAIL_MAX = 5000;
/** Issue #102：会话重建超时下限（防止 0/极小值使超时面失效变成立即失败） */
const SESSION_OP_TIMEOUT_MIN = 1_000;
/** Issue #106：字号合法域（Issue 方案节字面值；与 package.json minimum/maximum 同源）。 */
const FONT_SIZE_MIN = 12;
const FONT_SIZE_MAX = 18;
const MONO_FONT_SIZE_MIN = 10;
const MONO_FONT_SIZE_MAX = 16;
/** Issue #200（批 P7）：桥池实例上限合法域（下限 1 = 池不可空转；上限 16 = 资源护栏——
 * 222MB/实例实测调研链，16 实例 ≈ 3.5GB 宿主内存占用红线）。 */
const MAX_SESSION_PROCESSES_MIN = 1;
const MAX_SESSION_PROCESSES_MAX = 16;

/**
 * Issue #106：字号读取归一——非数值 = null（继承态）；越界钳制入合法域（宿主校验面）。
 */
function readFontSize(raw: unknown, min: number, max: number): number | null {
  if (typeof raw !== "number" || !Number.isFinite(raw)) return null;
  return Math.min(max, Math.max(min, Math.round(raw)));
}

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

  // Issue #106：字号两基号（null = 继承态；越界钳制入合法域——宿主校验面）
  const fontSize = readFontSize(get("fontSize"), FONT_SIZE_MIN, FONT_SIZE_MAX);
  const monospaceFontSize = readFontSize(get("monospaceFontSize"), MONO_FONT_SIZE_MIN, MONO_FONT_SIZE_MAX);

  // Issue #200（批 P7）：桥池实例上限；非法/非正值回退默认，钳制入 [1, 16]
  const maxProcessesRaw = get("maxSessionProcesses");
  let maxSessionProcesses = DEFAULT_CONFIG.maxSessionProcesses;
  if (typeof maxProcessesRaw === "number" && Number.isFinite(maxProcessesRaw) && maxProcessesRaw > 0) {
    maxSessionProcesses = Math.min(
      MAX_SESSION_PROCESSES_MAX,
      Math.max(MAX_SESSION_PROCESSES_MIN, Math.round(maxProcessesRaw))
    );
  }

  return {
    piRuntime,
    piPath,
    thinkingDefault,
    outputTailLines,
    sendMode,
    rpcSessionOpTimeoutMs,
    fontSize,
    monospaceFontSize,
    maxSessionProcesses,
  };
}
