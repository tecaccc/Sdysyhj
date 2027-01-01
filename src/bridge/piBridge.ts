// PiBridge：宿主侧唯一权威状态持有者。
// - 运行生命周期状态机：idle → starting → streaming → (idle | aborted | error)，子进程崩溃自动重启一次（NFR-02）
// - 事件翻译：message_update 等流式事件 → UI 增量消息；message_end 为权威终稿（message_final 覆盖）
// - 完成判定：以 agent_settled 为“运行结束”信号（agent_end 后仍可能有重试/压缩/排队）
// - 大输出截断保留尾部（tailLines），全量缓存供“复制全部”（FR-CHAT-04）

import type { HostToWebview, RunState, ToolCallStatus, UiBlock, UiMessage, UsageBreakdown } from "../panel/messages";
import { SessionFileWatcher } from "../session/sessionStore";
import { TypedEmitter } from "../util/emitter";
import type { Logger } from "../util/log";
import { summarizeToolArgs, truncateToTail, firstLine } from "../util/text";
import { RpcTimeoutError } from "./rpcClient";
import type { ResolvedRuntime } from "./rpcTransport";
import type {
  AgentMessage,
  ModelInfo,
  RpcEvent,
  RpcSessionState,
  RpcSlashCommand,
  ToolCallContent,
  ToolResultMessage,
  Usage,
  UserMessage,
} from "./protocol";

export type BridgeEvent = Extract<
  HostToWebview,
  {
    kind:
      | "session_reset"
      | "history_loaded"
      | "user_message"
      | "stream_start"
      | "text_delta"
      | "thinking_delta"
      | "thinking_end"
      | "toolcall_start"
      | "toolcall_delta"
      | "toolcall_status"
      | "message_final"
      | "run_state"
      | "model_info"
      | "session_name"
      | "usage_info"
      | "error"
      | "toast"
      | "external_change";
  }
>;
/** 事件负载映射（emit 时不含 kind，onAny 合成完整消息）。 */
export type BridgeEventMap = {
  [K in BridgeEvent["kind"]]: Omit<Extract<BridgeEvent, { kind: K }>, "kind">;
};

export interface PromptAcceptance {
  ok: boolean;
  disposition?: string;
  error?: string;
}
export interface QueueAcceptance {
  ok: boolean;
  disposition?: string;
  error?: string;
}

/** PiBridge 依赖的 RPC 客户端接口（RpcClient 结构满足；测试注入 fake）。 */
export interface PiRpcClient {
  readonly isRunning: boolean;
  start(): Promise<void>;
  stop(): Promise<void>;
  onEvent(listener: (event: RpcEvent) => void): () => void;
  onExit(listener: (info: { code: number | null; stderr: string; intentional: boolean }) => void): () => void;
  /** 子进程 stderr（按行原文），供日志排障（FR-CMD-02） */
  onStderr(listener: (line: string) => void): () => void;
  /** RPC 协议异常（解析失败等），供日志排障（FR-CMD-02） */
  onAnomaly(listener: (detail: string) => void): () => void;
  prompt(message: string, streamingBehavior?: "steer" | "followUp"): Promise<PromptAcceptance>;
  steer(message: string): Promise<QueueAcceptance>;
  followUp(message: string): Promise<QueueAcceptance>;
  abort(): Promise<void>;
  newSession(): Promise<{ cancelled: boolean }>;
  switchSession(sessionPath: string): Promise<{ cancelled: boolean }>;
  getState(): Promise<RpcSessionState>;
  getMessages(): Promise<AgentMessage[]>;
  setModel(provider: string, modelId: string): Promise<ModelInfo>;
  getAvailableModels(): Promise<ModelInfo[]>;
  getCommands(): Promise<RpcSlashCommand[]>;
  setThinkingLevel(level: string): Promise<void>;
  cycleThinkingLevel(): Promise<{ level: string } | null>;
  getAvailableThinkingLevels(): Promise<string[]>;
  setSessionName(name: string): Promise<void>;
  /** Issue #58 B-⑧：手动压缩当前会话上下文（RPC compact；success:false 由实现方抛 pi 错误原文）。 */
  compact(): Promise<void>;
}

export interface SessionWatcherLike {
  track(filePath: string | null): void;
  markSynced(): void;
  /**
   * 运行态门控（FR-SESS-07，#D-01）：true=挂起（轮询只吸收变化不报警）；
   * 恢复（false）时实现方须先 markSynced 再恢复正常检测。
   */
  setSuspended(suspended: boolean): void;
  start(): void;
  dispose(): void;
}

export interface PiBridgeOptions {
  /** 工作区根（pi 子进程 cwd，FR-FILE-01） */
  cwd: string;
  runtime: ResolvedRuntime;
  createClient: (args: { command: string; args: string[]; cwd: string }) => PiRpcClient;
  logger: Logger;
  /** 工具输出卡片保留尾部行数 */
  tailLines: number;
  /** 运行中默认插话模式 */
  sendMode: "steer" | "followUp";
  /** 新建会话默认 thinking 等级（自由字符串透传 pi，空=继承） */
  thinkingDefault?: string;
  /** 启动续接的会话文件（FR-SESS-03/FR-MOD-03） */
  resumeSessionPath?: string;
  /** 外部修改监视（FR-SESS-07）工厂，测试可注入 */
  createWatcher?: (onExternalChange: () => void) => SessionWatcherLike;
  /**
   * Issue #102：超时探针窗口（毫秒），默认 5s；测试注入小窗口换取确定性
   * （探针超时路径无时钟等待）。
   */
  sessionOpProbeTimeoutMs?: number;
}

/** #D-03（Issue #2）：extension_error 同键（extensionPath+error）toast 去重窗口 */
const EXTENSION_ERROR_TOAST_DEDUP_MS = 60_000;

/**
 * Issue #102：会话重建超时后的二次探针窗口（get_state 短超时探活）。探针通 = pi 存活
 * （慢拆除在途）；探针超时/失败 = wedged（无法证明命令通道存活即不可恢复态，归入 wedged）。
 * 测试可经 PiBridgeOptions.sessionOpProbeTimeoutMs 注入小窗口（确定性）。
 */
const SESSION_OP_PROBE_MS = 5_000;

/**
 * Issue #102：会话重建类命令超时（含探针分类结论）——携带行动指引（hint），
 * chatPanel guard 消息面透传到 error 卡（messages.ts error 既有 message/hint 双字段，
 * 零协议改动；hostActions.guard 结构化提取 hint 字段）。
 */
export class SessionOpTimeoutError extends Error {
  constructor(
    message: string,
    /** 行动指引（guard → error 卡 hint 字段） */
    readonly hint: string
  ) {
    super(message);
    this.name = "SessionOpTimeoutError";
  }
}

/** queue_update 快照 diff：返回 next 相对 prev 新增的文本（保留 next 顺序；同文本重复按出现次序一一对应）。 */
function addedTexts(prev: string[], next: string[]): string[] {
  const counts = new Map<string, number>();
  for (const text of prev) counts.set(text, (counts.get(text) ?? 0) + 1);
  const added: string[] = [];
  for (const text of next) {
    const remaining = counts.get(text) ?? 0;
    if (remaining > 0) counts.set(text, remaining - 1);
    else added.push(text);
  }
  return added;
}

/** Issue #79：Usage 明细去重比较（null 与 null 同；费用三维 NaN 不入卡面，去重按值比较）。 */
function usageSame(a: UsageBreakdown | null, b: UsageBreakdown | null): boolean {
  if (a === b) return true;
  if (a === null || b === null) return false;
  return (
    a.input === b.input &&
    a.output === b.output &&
    a.cacheRead === b.cacheRead &&
    a.cacheWrite === b.cacheWrite &&
    a.costInput === b.costInput &&
    a.costOutput === b.costOutput &&
    a.costTotal === b.costTotal
  );
}

/**
 * Issue #79：pi Usage → UsageBreakdown（四维 token 计数齐备方成卡；费用三维仅数字时携带）。
 * 四维缺任 → null（带宽面退化为既有两字段协议——不杜撞不闪 0）。
 */
function captureBreakdown(usage: Usage): UsageBreakdown | null {
  const four = [usage.input, usage.output, usage.cacheRead, usage.cacheWrite];
  if (four.some((n) => typeof n !== "number")) return null;
  return {
    input: usage.input,
    output: usage.output,
    cacheRead: usage.cacheRead,
    cacheWrite: usage.cacheWrite,
    ...(typeof usage.cost?.input === "number" ? { costInput: usage.cost.input } : {}),
    ...(typeof usage.cost?.output === "number" ? { costOutput: usage.cost.output } : {}),
    ...(typeof usage.cost?.total === "number" ? { costTotal: usage.cost.total } : {}),
  };
}

interface ToolLocation {
  messageId: string;
}

/** 待回声发送通道（§10.12 D2） */
type PendingEchoChannel = "prompt" | "steer" | "followUp";

/**
 * 待回声账本条目（§10.12 D2，FR-CHAT-11）：一次用户发送 → 期待一条 pi user 回声。
 * pi 回声不携带客户端关联键（json.md L30–46），关联只能由我方在发送侧建立；
 * 全部状态迁移由协议事件驱动（入账/queue_update 绑定/回声消账/settled 残留清理），零时间阈值。
 * 数组成员资格 = 在账（可参与匹配）；消费/拒绝/handled/settled 终结后即移除。
 */
interface PendingUserEcho {
  /** 全局发送序（入账顺序） */
  seq: number;
  /** 宿主单源消息 id（D1；回声终稿 message_final 复用该 id） */
  id: string;
  channel: PendingEchoChannel;
  /** 发送原文（乐观展示文本，澄清 #16：回声到达前展示） */
  sentText: string;
  /** 发送时刻（权威重建回填时的时间戳） */
  sentAt: number;
  /** 入队快照绑定的展开后文本（rpc-commands.md L24/L48/L72：skill/template 在发送/入队前展开，队列文本即回声将携带的文本） */
  queuedText?: string;
  /** disposition:"started" 的 prompt 条目：其回声是下一 run 的首条 user 回声（json.md L36–39 序列），精确匹配时优先 */
  runHead: boolean;
}

export class PiBridge extends TypedEmitter<BridgeEventMap> {
  private anyListeners = new Set<(event: BridgeEvent) => void>();

  /** Issue #172（批 M5）：宿主 one-shot pi 调用所需的运行时信息（command/baseArgs——
   * chatPanel 生成 ghost 后续提示 spawn 消费；不暴露 ResolvedRuntime 内部结构细节，
   * 只读快照口径）。 */
  get piRuntimeCommand(): { command: string; baseArgs: readonly string[] } {
    return { command: this.options.runtime.command, baseArgs: this.options.runtime.baseArgs };
  }

  /** 订阅全部桥接事件（面板转发到 webview 用）。 */
  onAny(listener: (event: BridgeEvent) => void): () => void {
    this.anyListeners.add(listener);
    return () => this.anyListeners.delete(listener);
  }

  override emit<E extends keyof BridgeEventMap>(event: E, payload: BridgeEventMap[E]): void {
    super.emit(event, payload);
    const full = { kind: event, ...payload } as unknown as BridgeEvent;
    for (const listener of [...this.anyListeners]) {
      try {
        listener(full);
      } catch {
        // 监听器异常不得影响事件循环
      }
    }
  }

  private client: PiRpcClient | null = null;
  private unsubs: Array<() => void> = [];
  private runState: RunState = "idle";
  private uiMessages: UiMessage[] = [];
  private messageIdSeq = 0;
  private streamingMessage: UiMessage | null = null;
  private streamingBlocks = new Map<number, UiBlock>();
  private toolLocations = new Map<string, ToolLocation>();
  private toolStatuses = new Map<string, ToolCallStatus>();
  private toolOutputs = new Map<string, string>();
  private pendingAbort = false;
  private crashStreak = 0;
  private disposed = false;
  /** 会话陈旧（外部修改待刷新）：拦截后续 prompt，直至刷新完成（FR-SESS-07） */
  private sessionStale = false;
  /**
   * 会话重建类操作（newSession/switchSession/reloadHistory）在途标志（Issue #46 防重入）：
   * pi 侧 new_session = 旧会话 teardown + runtime 整体重建（用户级远程 MCP 重连实测 10–12.5s），
   * 在途期间到达的重复触发一律吞并（debug 日志留痕、零二次 RPC 派发），操作结束（成功/
   * 失败）后复位——同一标志覆盖 new_session / switch_session / refresh_session 三入口。
   */
  private sessionOpInFlight = false;
  /** #D-03：extension_error toast 去重（key=extensionPath+\0+error → 上次 toast 时刻；仅抑制重复 toast，日志始终全量） */
  private extensionErrorToastAt = new Map<string, number>();

  private sessionId = "";
  private sessionName = "";
  private modelName = "";
  /** Issue #216：当前模型名称（pi Model.name 保留面——供给链① get_state 权威腿：refreshState
   *  拼 `${provider}/${id}` 时曾丢弃 name，此处复位承接；供给链② models_list 查表腿见
   *  resolveModelNameFromModels。undefined = 名称未知 → model_info 字段缺省不虚构）。 */
  private modelInfoName: string | undefined;
  /** Issue #216：当前模型 provider（get_state model.provider 保留面——model_info 可选字段透传）。 */
  private modelInfoProvider: string | undefined;
  private thinkingLevel = "";
  private sessionFile: string | null = null;

  /** Issue #200（批 P7）：当前会话 id 只读面（BridgePool 池主键/活动指针承接——
   *  refreshState 单源更新；get_state 未返回（启动中/全新会话未落盘）= 空串）。 */
  get currentSessionId(): string {
    return this.sessionId;
  }

  /** 待回声账本（§10.12 D2）：未消费/未出账的用户发送 */
  private pendingUserEchoes: PendingUserEcho[] = [];
  private pendingEchoSeq = 0;
  /** 最近一次 queue_update 快照（json.md「Queue and state events」L121–122：两字段含完整当前队列） */
  private lastQueueSnapshot: { steering: string[]; followUp: string[] } | null = null;

  /** FR-MOD-04：最近一条助手消息 usage.totalTokens（会话内权威取值；null = 尚无助手消息） */
  private lastUsageTokens: number | null = null;
  /** FR-MOD-04：get_state 返回的上下文窗口（state.model.contextWindow；null = 未知） */
  private contextWindow: number | null = null;
  /** Issue #79：最近一条助手消息的全量 Usage 明细（四维 token 计数；null = 尚无/本条缺四维）。
   *  与 lastUsageTokens 同源同寿命（captureUsage 单点更新），切会话/新建随 totalTokens 同步重置。 */
  private lastUsageBreakdown: UsageBreakdown | null = null;
  /** usage_info 去重快照（值未变化不重发，减少 postMessage 噪音；初值 = 空快照，避免启动时噪音事件）。
   *  Issue #79 扩容：usage 明细域一并入去重比较（usage 面变化即重发——值未变化不重发语义零改动）。 */
  private lastEmittedUsage: { totalTokens: number | null; contextWindow: number | null; usage: UsageBreakdown | null } = {
    totalTokens: null,
    contextWindow: null,
    usage: null,
  };

  private watcher: SessionWatcherLike;

  constructor(private readonly options: PiBridgeOptions) {
    super();
    this.watcher =
      options.createWatcher?.(() => {
        this.onExternalChange();
      }) ??
      new SessionFileWatcher({
        onExternalChange: () => {
          this.onExternalChange();
        },
      });
  }

  /** 外部修改：置陈旧标记（拦截后续交互）并提示刷新（FR-SESS-07，口径 C）。 */
  private onExternalChange(): void {
    this.sessionStale = true;
    this.emit("external_change", {
      detail: "当前会话在插件之外被修改（如终端 pi 写入同一会话）。",
    });
  }

  // ---------- 生命周期 ----------

  async start(): Promise<void> {
    if (this.disposed || this.client) return;
    await this.spawnClient();
    await this.refreshState();
    await this.refreshHistory();
    this.watcher.start();
    this.options.logger.info(`PiBridge 已启动（${this.options.runtime.detail}，cwd=${this.options.cwd}）`);
  }

  private buildArgs(): string[] {
    const args = [...this.options.runtime.baseArgs, "--mode", "rpc"];
    const resume = this.sessionFile ?? this.options.resumeSessionPath;
    if (resume) args.push("--session", resume);
    return args;
  }

  private async spawnClient(): Promise<void> {
    const client = this.options.createClient({
      command: this.options.runtime.command,
      args: this.buildArgs(),
      cwd: this.options.cwd,
    });
    this.client = client;
    this.attach(client);
    await client.start();
  }

  private attach(client: PiRpcClient): void {
    this.unsubs.push(client.onEvent((event) => void this.handleEvent(event)));
    this.unsubs.push(
      client.onExit((info) => {
        if (this.disposed || info.intentional) return;
        this.handleCrash(info);
      })
    );
    // stderr 原文与协议异常写入 Output Channel（FR-CMD-02 / NFR-05）；logger 统一脱敏（NFR-03）
    this.unsubs.push(client.onStderr((line) => this.options.logger.error(`pi 子进程 stderr：${line}`)));
    this.unsubs.push(client.onAnomaly((detail) => this.options.logger.warn(`RPC 协议异常：${detail}`)));
  }

  private detach(): void {
    for (const unsub of this.unsubs) {
      try {
        unsub();
      } catch {
        // 忽略
      }
    }
    this.unsubs = [];
  }

  async dispose(): Promise<void> {
    this.disposed = true;
    this.watcher.dispose();
    this.detach();
    const client = this.client;
    this.client = null;
    if (client) {
      try {
        await client.stop();
      } catch {
        // 忽略
      }
    }
    this.removeAllListeners();
  }

  private async handleCrash(info: { code: number | null; stderr: string }): Promise<void> {
    this.options.logger.error(`pi 子进程退出（code=${info.code}）：${info.stderr.trim().slice(0, 500)}`);
    this.crashStreak += 1;
    const wasRunning = this.runState === "starting" || this.runState === "streaming";
    if (this.crashStreak <= 1) {
      this.emit("error", {
        message: `Pi 子进程异常退出（code=${info.code}），已自动重启一次。`,
        hint: "若反复崩溃：请运行 `pi auth` 检查凭证、确认 sdysyhj.piPath 设置，并查看 Output「Sdysyhj」日志。",
      });
      this.emit("toast", { text: "Pi 子进程已自动重启" });
      try {
        // Issue #102：崩溃/wedged 共用重启体（原 handleCrash 内联体提取，行为零变化）
        await this.restartPiProcess();
        if (wasRunning) {
          // 同口径 A：崩溃致中止为瞬态，最终回 idle（提示经 toast/error 补充）
          this.setRunState("aborted", "子进程崩溃，本次运行已中止");
        }
        this.setRunState("idle");
      } catch (err) {
        this.setRunState("error", err instanceof Error ? err.message : String(err));
        this.emit("error", {
          message: "Pi 子进程重启失败。",
          hint: "请检查 sdysyhj.piRuntime / sdysyhj.piPath 设置与 pi 安装是否完整，然后重新打开面板。",
        });
      }
    } else {
      this.setRunState("error", `子进程退出（code=${info.code}）`);
      this.emit("error", {
        message: "Pi 子进程反复崩溃，已停止自动重启。",
        hint: "请运行 `pi auth` 检查凭证；检查 sdysyhj.piPath 是否指向有效 pi；查看 Output「Sdysyhj」日志中的 stderr 详情。",
      });
    }
  }

  /**
   * 崩溃/wedged 共用重启体（Issue #102 复用面）：卸载旧 client → 重拉子进程 →
   * get_state 校验（refreshState）→ 历史重建（refreshHistory）。
   * wedged 调用方须先停止旧 client（挂起态子进程防僵尸/泄漏）；崩溃路径子进程已退出无需停止。
   */
  private async restartPiProcess(): Promise<void> {
    this.detach();
    this.client = null;
    await this.spawnClient();
    await this.refreshState();
    await this.refreshHistory();
  }

  // ---------- 对外操作 ----------

  async sendPrompt(text: string, mode: "auto" | "steer" | "followUp" = "auto"): Promise<void> {
    const trimmed = text.trim();
    if (trimmed.length === 0) return;
    // FR-SESS-07 拦截语义（v0.2.2 口径 C）：外部修改未刷新前，阻止基于陈旧状态继续交互
    if (this.sessionStale) {
      this.options.logger.warn("prompt 发送被拦截：会话在插件之外被修改，待刷新");
      this.emit("error", {
        message: "会话已在插件之外被修改，本次发送已拦截（避免基于陈旧状态操作）。",
        hint: "请先点击『刷新』恢复最新会话状态（或重新选择会话）后再发送。",
      });
      return;
    }
    const client = this.client;
    if (!client) {
      this.emit("error", { message: "pi 运行时尚未就绪，无法发送。", hint: "请稍候或重新打开面板。" });
      return;
    }
    const running = this.runState === "starting" || this.runState === "streaming";
    if (running) {
      const effective = mode === "auto" ? this.options.sendMode : mode;
      // D1：宿主单源 id；D2：发送即入账（回声关联键在发送侧建立）
      const entry = this.openPendingEcho(effective === "steer" ? "steer" : "followUp", trimmed);
      this.options.logger.info(`prompt 发送（${effective} 插话排队）：${firstLine(trimmed, 80)}`);
      this.emit("user_message", { id: entry.id, text });
      this.pushUserMessage(entry.id, text);
      try {
        const result = effective === "steer" ? await client.steer(trimmed) : await client.followUp(trimmed);
        if (!result.ok) {
          this.closePendingEcho(entry); // D3：受理前拒绝即刻出账，不污染后续匹配
          this.emit("error", { message: `插话失败：${result.error ?? "未知错误"}`, hint: "可点击 Stop 中止本轮后重新发送。" });
        } else if (result.disposition === "handled") {
          this.closePendingEcho(entry); // D3：input handler 消费，无 run 无回声（rpc-commands.md L46–92）
        } else {
          this.emit("toast", { text: effective === "steer" ? "steer 消息已排队" : "follow-up 消息已排队" });
        }
      } catch (err) {
        this.closePendingEcho(entry);
        this.emit("error", { message: `插话失败：${err instanceof Error ? err.message : String(err)}` });
      }
      return;
    }

    // D1/D2：idle 发送同样入账；回声终稿将复用该 id 就地更新（澄清 #16）
    const entry = this.openPendingEcho("prompt", trimmed);
    this.options.logger.info(`prompt 发送：${firstLine(trimmed, 80)}`);
    this.emit("user_message", { id: entry.id, text });
    this.pushUserMessage(entry.id, text);
    this.setRunState("starting");
    try {
      const result = await client.prompt(trimmed);
      if (!result.ok) {
        this.closePendingEcho(entry); // D3：success:false 受理前拒绝，无后续事件（rpc-commands.md L34–42）
        this.setRunState("idle");
        this.emit("error", {
          message: `prompt 被拒绝：${result.error ?? "未知错误"}`,
          hint: "请检查模型/凭证配置（`pi auth`），或稍后重试。",
        });
        return;
      }
      if (result.disposition === "handled") {
        this.closePendingEcho(entry); // D3：扩展命令消费，无 run 不等 settled（rpc.md「Run lifecycle」）
        this.setRunState("idle");
      } else if (result.disposition === "started") {
        entry.runHead = true; // D2：其回声是下一 run 的首条 user 回声（json.md L36–39）
      }
      // disposition:"queued"（或未知）：留账，等待 queue_update 快照绑定 queuedText
    } catch (err) {
      this.closePendingEcho(entry);
      this.setRunState("idle");
      this.emit("error", {
        message: `发送失败：${err instanceof Error ? err.message : String(err)}`,
        hint: "请查看 Output「Sdysyhj」日志了解子进程 stderr 详情。",
      });
    }
  }

  async abort(): Promise<void> {
    const client = this.client;
    if (!client) return;
    if (this.runState !== "starting" && this.runState !== "streaming") return;
    this.options.logger.info("abort：请求中止当前运行（RPC abort）");
    this.pendingAbort = true;
    try {
      await client.abort();
    } catch (err) {
      this.pendingAbort = false;
      this.emit("error", { message: `中止失败：${err instanceof Error ? err.message : String(err)}` });
    }
  }

  async newSession(): Promise<void> {
    if (!this.beginSessionOp("新建会话")) return;
    try {
      const client = await this.requireClient();
      if (!client) return;
      await this.safeAbort();
      try {
        await client.newSession();
      } catch (err) {
        // Issue #102：RPC 超时 → 二次探针分类（探活不杀 / wedged 重启），其余错误原样上抛
        throw await this.classifySessionOpTimeout(err, "新建会话");
      }
      this.sessionStale = false;
      if (this.options.thinkingDefault && this.options.thinkingDefault.length > 0) {
        // 新会话默认 thinking 等级；枚举由 pi 校验（透传不固化）
        try {
          await client.setThinkingLevel(this.options.thinkingDefault);
        } catch (err) {
          this.options.logger.warn(`应用 thinkingDefault 失败：${err instanceof Error ? err.message : String(err)}`);
        }
      }
      // 失败恢复一致性（Issue #46 保守版②）：权威 uiMessages 仅在 new_session RPC 成功后清空
      // ——RPC 失败时错误原样上抛（chatPanel guard → error 卡片），宿主快照与 webview 视图
      // 均保持旧消息（消息区不空屏），webview 撤占位 + 复位按钮即收敛，无需重放 history_loaded。
      this.uiMessages = [];
      this.lastQueueSnapshot = null; // 新会话队列为空：旧快照不作数
      await this.refreshState(true);
      await this.refreshHistory();
      this.setRunState("idle");
      this.emit("toast", { text: "已新建会话（旧会话已保留）" });
      this.options.logger.info("新建会话");
    } finally {
      this.endSessionOp();
    }
  }

  /**
   * Issue #219（批 P14）：池路径新建会话的模型面等价承接——新实例（createBridge({})
   * 全新会话，零 --session 续接）起跑后应用 thinkingDefault（与 newSession 后置应用
   * 同语义：枚举由 pi 校验透传不固化；失败仅 warn 不阻断）；应用成功后 refreshState
   * 刷新本地快照（thinkingLevel 字段单源——快照合成面读值）。空配置零动作零额外 RPC
   * （与 #138 空配置口径同源）。调用方 = BridgePool.newSession（池路径单点；单实例
   * newSession 原路径零触碰——其后置应用内联保留）。sdysyhj.defaultModel 模型应用在
   * chatPanel 域走 setModel 通道（两域分工——本方法仅承担桥构造期 thinkingDefault 面）。
   */
  async applyNewSessionDefaults(): Promise<void> {
    const client = this.client;
    if (!client) return;
    if (!this.options.thinkingDefault || this.options.thinkingDefault.length === 0) return;
    try {
      await client.setThinkingLevel(this.options.thinkingDefault);
    } catch (err) {
      this.options.logger.warn(`应用 thinkingDefault 失败：${err instanceof Error ? err.message : String(err)}`);
      return; // 失败仅 warn（状态未变零刷新——与 newSession 同语义不阻断）
    }
    await this.refreshState();
  }

  async switchSession(sessionPath: string): Promise<void> {
    if (!this.beginSessionOp("切换会话")) return;
    try {
      const client = await this.requireClient();
      if (!client) return;
      await this.safeAbort();
      try {
        await client.switchSession(sessionPath);
      } catch (err) {
        // Issue #102：同 newSession 分类面（探活不杀 / wedged 重启），其余错误原样上抛
        throw await this.classifySessionOpTimeout(err, "切换会话");
      }
      this.sessionStale = false;
      // 同 newSession 保守版②：RPC 失败不清权威快照（视图保持旧消息）
      this.uiMessages = [];
      this.lastQueueSnapshot = null; // 切换后会话队列状态未知且与旧快照无关
      await this.refreshState(true);
      await this.refreshHistory();
      this.setRunState("idle");
      this.options.logger.info(`切换会话：${sessionPath}`);
    } finally {
      this.endSessionOp();
    }
  }

  async renameSession(name: string): Promise<void> {
    const client = await this.requireClient();
    if (!client) return;
    await client.setSessionName(name);
    this.sessionName = name;
    this.emit("session_name", { name });
    this.emitModelInfo();
    this.watcher.markSynced();
    this.options.logger.info(`会话命名：${name}`);
  }

  /** FR-SESS-07：用户确认后刷新，避免静默使用陈旧状态；刷新完成解除交互拦截。 */
  async reloadHistory(): Promise<void> {
    if (!this.beginSessionOp("刷新会话")) return;
    try {
      await this.refreshHistory();
      this.sessionStale = false;
      this.watcher.markSynced();
      this.emit("toast", { text: "会话已刷新" });
    } finally {
      this.endSessionOp();
    }
  }

  /**
   * Issue #58 B-⑧：一键压缩入口（宿主路由桥层 compact 通道）。
   * - #46 防重入守卫复用（零新建）：compact 在途期间重复 compact / new_session /
   *   switch_session / 刷新一律吞并（debug 留痕）；pi 侧 compact 先 abort 当前运行，
   *   属会话重建类操作，与既有三入口同标志覆盖。
   * - 完成反馈 = compaction_start/end 既有事件 toast 翻译（零新增协议事件）
   *   ＋压缩期间 watcher 挂起（compaction 条目落盘无 entry_appended 信号，
   *   #D-01 同族：吸收本插件 pi 子进程写入防外部修改误报；运行中自动压缩已由
   *   run 态挂起覆盖，此处幂等重复挂起零副作用）。
   * - 失败路径：RPC success:false → pi 错误原文上抛 → chatPanel guard error 卡承接。
   */
  async compact(): Promise<void> {
    if (!this.beginSessionOp("上下文压缩")) return;
    try {
      const client = await this.requireClient();
      if (!client) return;
      this.options.logger.info("手动压缩当前会话上下文（RPC compact）");
      await client.compact();
    } finally {
      this.endSessionOp();
    }
  }

  async listModels(): Promise<ModelInfo[]> {
    const client = await this.requireClient();
    if (!client) return [];
    const models = await client.getAvailableModels();
    this.resolveModelNameFromModels(models); // Issue #216：供给链② models_list 查表腿
    return models;
  }

  /** Issue #216：供给链② models_list 查表腿——listModels 拉取后按当前 ref 查表，命中即
   *  刷新缓存名称并补发 model_info（webview 冷启快照合成面[chatPanel 禁写域]不携名——
   *  #130 启动监视器/request_models 触达 listModels 即名称到达兑底通道）；查表未命中 =
   *  字段缺省不虚构（get_state 权威面保持，零清洗零补发；同名零补发去重）。 */
  private resolveModelNameFromModels(models: ModelInfo[]): void {
    const hit = models.find((m) => `${m.provider}/${m.id}` === this.modelName && typeof m.name === "string");
    if (!hit || hit.name === this.modelInfoName) return;
    this.modelInfoName = hit.name;
    this.emitModelInfo();
  }

  async setModel(provider: string, modelId: string): Promise<void> {
    const client = await this.requireClient();
    if (!client) return;
    await client.setModel(provider, modelId);
    await this.refreshState();
    this.emit("toast", { text: `模型已切换：${provider}/${modelId}` });
  }

  async listThinkingLevels(): Promise<string[]> {
    const client = await this.requireClient();
    if (!client) return [];
    return client.getAvailableThinkingLevels();
  }

  async setThinkingLevel(level: string): Promise<void> {
    const client = await this.requireClient();
    if (!client) return;
    await client.setThinkingLevel(level);
    await this.refreshState();
    this.emit("toast", { text: `thinking 等级：${level}` });
  }

  async cycleThinkingLevel(): Promise<void> {
    const client = await this.requireClient();
    if (!client) return;
    const result = await client.cycleThinkingLevel();
    if (result) {
      await this.refreshState();
      this.emit("toast", { text: `thinking 等级：${result.level}` });
    } else {
      this.emit("toast", { text: "当前模型不支持 thinking" });
    }
  }

  /** 供“复制全部”使用：宿主缓存的完整工具输出。 */
  getToolOutput(toolCallId: string): string | undefined {
    return this.toolOutputs.get(toolCallId);
  }

  /** webview 重放快照 */
  getUiMessages(): UiMessage[] {
    return this.uiMessages;
  }

  getRunState(): RunState {
    return this.runState;
  }

  getModelInfo(): { model: string; thinkingLevel: string; sessionName: string; name?: string } {
    return { model: this.modelName, thinkingLevel: this.thinkingLevel, sessionName: this.sessionName, name: this.modelInfoName };
  }

  /** FR-MOD-04：上下文用量快照（webview ready 重放用）。Issue #79：usage 明细一并携带（无则缺省）。 */
  getUsageInfo(): { totalTokens: number | null; contextWindow: number | null; usage?: UsageBreakdown } {
    return {
      totalTokens: this.lastUsageTokens,
      contextWindow: this.contextWindow,
      ...(this.lastUsageBreakdown !== null ? { usage: this.lastUsageBreakdown } : {}),
    };
  }

  /** FR-CMD-03：命令全集。不可用（运行时未就绪 / RPC 失败）时返回空——菜单不显示，`/` 文本仍可直接发送透传（⑤）。 */
  async listCommands(): Promise<RpcSlashCommand[]> {
    const client = await this.requireClient();
    if (!client) return [];
    try {
      return await client.getCommands();
    } catch (err) {
      this.options.logger.warn(`get_commands 失败：${err instanceof Error ? err.message : String(err)}`);
      return [];
    }
  }

  // ---------- 内部 ----------

  private async requireClient(): Promise<PiRpcClient | null> {
    if (this.client) return this.client;
    this.emit("error", { message: "pi 运行时尚未就绪。", hint: "请稍候或重新打开面板。" });
    return null;
  }

  /** Issue #46 防重入：会话重建类操作在途时吞并重复触发（debug 留痕），返回 false 不放行。 */
  private beginSessionOp(op: string): boolean {
    if (this.sessionOpInFlight) {
      this.options.logger.debug(`忽略重复${op}请求：会话重建操作在途（Issue #46 防重入）`);
      return false;
    }
    this.sessionOpInFlight = true;
    return true;
  }

  /** Issue #46 防重入：会话重建类操作结束（成功/失败均经 finally 到此）复位在途标志。 */
  private endSessionOp(): void {
    this.sessionOpInFlight = false;
  }

  /**
   * Issue #102：会话重建类命令（new_session/switch_session）RPC 超时的二次探针分类。
   * - 探针（get_state 短超时窗）通 → pi 存活、慢拆除在途（旧会话 teardown + runtime 整体
   *   重建，用户级远程 MCP 重连实测 10–12.5s 级；健康 pi 实测 new_session 0.1s——超时即
   *   异常态）→ 不杀进程，返回「请稍候重试」可行动错误（SessionOpTimeoutError.hint 随
   *   chatPanel guard error 卡透传）。
   * - 探针也超时（或快速失败——无法证明命令通道存活即不可恢复态）→ wedged → 复用崩溃
   *   重启路径（restartPiProcess）强制重启：「自动重启一次」预算（crashStreak）与崩溃面
   *   共用对齐（agent_settled 清零语义不变，防重启循环）；重启后 get_state 校验 +
   *   「请重试」错误。
   * - 非超时错误原样返回（分类面零侵入，Issue #46 失败复位语义不变）。
   */
  private async classifySessionOpTimeout(err: unknown, op: string): Promise<Error> {
    if (!(err instanceof RpcTimeoutError)) {
      return err instanceof Error ? err : new Error(String(err));
    }
    const alive = await this.probeRpcAlive();
    if (alive) {
      this.options.logger.warn(`${op}超时但探针存活：判定慢拆除在途，不杀进程（${err.message}）`);
      return new SessionOpTimeoutError(
        "会话重建超时——pi 仍在处理，请稍候重试",
        "pi 子进程存活（get_state 探针有响应），旧会话慢拆除仍在途（如远程 MCP 重连）；稍候后再次尝试即可，无需重启插件。"
      );
    }
    // wedged：探针亦无响应 → 复用崩溃重启路径；「自动重启一次」预算与崩溃面共用对齐
    this.crashStreak += 1;
    if (this.crashStreak > 1) {
      this.options.logger.error(`${op}超时且探针无响应：判定 pi wedged，自动重启预算已用尽（crashStreak=${this.crashStreak}）`);
      return new SessionOpTimeoutError(
        `pi 无响应（${op}超时后探针仍无响应），自动重启预算已用尽`,
        "请重载 VS Code 窗口后重试；若反复出现请查看 Output「Sdysyhj」日志（多为上游网络挂起导致 pi 长阻塞所致）。"
      );
    }
    const client = this.client;
    const wasRunning = this.runState === "starting" || this.runState === "streaming";
    this.options.logger.error(`${op}超时且探针无响应：判定 pi wedged，强制重启子进程（${err.message}）`);
    try {
      // 旧子进程仍在运行（挂起态）→ 有序停止（2s 兜底 SIGKILL），防僵尸/泄漏
      if (client) {
        try {
          await client.stop();
        } catch {
          // 旧子进程处置失败不阻断重启
        }
      }
      await this.restartPiProcess();
      if (wasRunning) {
        this.setRunState("aborted", "pi 无响应已自动重启，本次运行已中止");
      }
      this.setRunState("idle");
      return new SessionOpTimeoutError(
        `pi 无响应已自动重启，请重试${op}`,
        "已判定 pi 卡死（探针无响应）并自动重启子进程，重启后已完成 get_state 校验；请再次尝试。"
      );
    } catch (restartErr) {
      const detail = restartErr instanceof Error ? restartErr.message : String(restartErr);
      this.setRunState("error", detail);
      return new SessionOpTimeoutError(
        `pi 无响应，自动重启失败：${detail}`,
        "请检查 sdysyhj.piRuntime / sdysyhj.piPath 设置与 pi 安装是否完整，然后重载窗口重试。"
      );
    }
  }

  /**
   * Issue #102：短超时探针——get_state 在窗口内应答 = pi 命令通道存活。
   * 探针拒绝（快速失败）同样视为无响应（无法证明存活即不可恢复态）。
   * race 双臂均已挂接结果回调，探针迟归无未处理拒绝。
   */
  private async probeRpcAlive(): Promise<boolean> {
    const client = this.client;
    if (!client || !client.isRunning) return false;
    const probe = client.getState().then(
      () => true,
      () => false
    );
    const windowMs = this.options.sessionOpProbeTimeoutMs ?? SESSION_OP_PROBE_MS;
    const deadline = new Promise<boolean>((resolve) => {
      setTimeout(() => resolve(false), windowMs);
    });
    return Promise.race([probe, deadline]);
  }

  private async safeAbort(): Promise<void> {
    if (this.runState === "starting" || this.runState === "streaming") {
      this.pendingAbort = true;
      try {
        await this.client?.abort();
      } catch {
        // 忽略
      }
    }
  }

  private setRunState(state: RunState, detail?: string): void {
    this.runState = state;
    this.emit("run_state", detail !== undefined ? { state, detail } : { state });
    if (state === "starting") {
      // 运行态门控（#D-01）：starting/streaming 期间本插件 pi 子进程持续写会话文件，
      // watcher 只吸收变化（更新基线）不报警
      this.watcher.setSuspended(true);
    } else if (state === "idle" || state === "aborted") {
      // 恢复检测：解除挂起（内部先 markSynced 重置基线），再兑底同步一次
      this.watcher.setSuspended(false);
      this.watcher.markSynced();
    }
  }

  private async refreshState(sessionChanged = false): Promise<void> {
    const client = this.client;
    if (!client) return;
    try {
      const state = await client.getState();
      this.sessionId = state.sessionId ?? "";
      this.sessionName = state.sessionName ?? "";
      this.modelName = state.model ? `${state.model.provider}/${state.model.id}` : "";
      // Issue #216：供给链① get_state 权威腿——name/provider 随 ref 一同保留（换模型/换会话
      // 权威覆盖；无名 = undefined 清洗，不携旧模型名称）。FR-MOD-04 ② 上下文窗口同点。
      this.modelInfoName = state.model?.name;
      this.modelInfoProvider = state.model?.provider;
      this.thinkingLevel = state.thinkingLevel ?? "";
      this.sessionFile = state.sessionFile ?? null;
      // FR-MOD-04 ②：上下文窗口 = get_state 的 model.contextWindow
      this.contextWindow = typeof state.model?.contextWindow === "number" ? state.model.contextWindow : null;
      this.watcher.track(this.sessionFile);
      if (sessionChanged) {
        this.emit("session_reset", { sessionId: this.sessionId, name: this.sessionName });
      }
      this.emitModelInfo();
      this.emitUsageInfo();
    } catch (err) {
      this.options.logger.warn(`get_state 失败：${err instanceof Error ? err.message : String(err)}`);
    }
  }

  private emitModelInfo(): void {
    this.emit("model_info", {
      model: this.modelName,
      thinkingLevel: this.thinkingLevel,
      sessionName: this.sessionName,
      // Issue #216：name/provider 字段级透传（缺省不携带——协议可选字段口径，不虚构）
      ...(this.modelInfoName !== undefined ? { name: this.modelInfoName } : {}),
      ...(this.modelInfoProvider !== undefined ? { provider: this.modelInfoProvider } : {}),
    });
  }

  /** FR-MOD-04：值变化时透出 usage_info（去重：重复相同 usage 不重发）。
   *  Issue #79：快照扩容 usage 明细域（usage 变化即重发；值未变化不重发语义零改动）。 */
  private emitUsageInfo(): void {
    const snapshot = { totalTokens: this.lastUsageTokens, contextWindow: this.contextWindow, usage: this.lastUsageBreakdown };
    const same =
      this.lastEmittedUsage.totalTokens === snapshot.totalTokens &&
      this.lastEmittedUsage.contextWindow === snapshot.contextWindow &&
      usageSame(this.lastEmittedUsage.usage, snapshot.usage);
    if (same) {
      return;
    }
    this.lastEmittedUsage = snapshot;
    // 去重比较用本地可空面（usage: null），发射面收敏为协议可选形态（无 = 字段缺省不携带）
    const { usage, ...rest } = snapshot;
    this.emit("usage_info", usage !== null ? { ...rest, usage } : rest);
  }

  /**
   * FR-MOD-04 ① + Issue #79：捕获最近一条助手消息的全量 Usage（message_update 流式即时 +
   * message_end 权威终稿双源既有口径）。totalTokens 面门槛不变（无/非数 → 零捕获）；
   * Issue #79 扩容：四维 token 计数齐备（pi 全量上报方成卡）时全量捕获 UsageBreakdown
   * （费用三维可选，仅数字时携带），否则重置明细为 null（旧条目不残留）。无四维快照
   * （totalTokens 有而四维缺）= 带宽面退化为既有两字段（不杜撞不闪 0）。
   */
  private captureUsage(usage: Usage | undefined): void {
    if (!usage || typeof usage.totalTokens !== "number") return;
    this.lastUsageTokens = usage.totalTokens;
    this.lastUsageBreakdown = captureBreakdown(usage);
    this.emitUsageInfo();
  }

  private async refreshHistory(): Promise<void> {
    const client = this.client;
    if (!client) return;
    try {
      const messages = await client.getMessages();
      this.toolLocations.clear();
      this.toolStatuses.clear();
      this.uiMessages = [];
      for (const message of messages) {
        if (message.role === "toolResult") {
          // 先更新状态/输出，使后续消息（与卡片）看到权威结果
          this.handleToolResult(message);
          continue;
        }
        const ui = this.buildUiMessage(message);
        if (ui) this.upsertUiMessage(ui);
      }
      // 历史重建：未收到 toolResult 的工具调用（被中止等）收敛为终态
      for (const ui of this.uiMessages) {
        for (const block of ui.blocks) {
          if (block.type === "toolcall" && block.status === "running") {
            block.status = ui.aborted ? "aborted" : "success";
          }
        }
      }
      // §10.12 D5：权威重建后回填仍入队的待回声条目（按发送序追加尾部，乐观条目不丢、不重复）；
      // 已不在队列的未回声条目出账（JSONL 已权威或已失效，不再参与匹配）
      for (const entry of this.pendingUserEchoes.filter((e) => this.entryStillQueued(e))) {
        if (this.uiMessages.some((m) => m.id === entry.id)) continue;
        this.uiMessages.push({
          id: entry.id,
          role: "user",
          blocks: [{ type: "text", text: entry.sentText }],
          timestamp: entry.sentAt,
        });
      }
      this.pendingUserEchoes = this.pendingUserEchoes.filter((e) => this.entryStillQueued(e));
      // FR-MOD-04 ④：会话载入/切换后按新会话最近一条助手消息的 usage.totalTokens 取值刷新
      // Issue #79：全量明细同源同步重建（最近一条含四维的助手 usage；无则重置 null —— 旧会话明细不残留）
      this.lastUsageTokens = null;
      this.lastUsageBreakdown = null;
      for (let i = messages.length - 1; i >= 0; i -= 1) {
        const m = messages[i];
        if (m.role === "assistant" && m.usage && typeof m.usage.totalTokens === "number") {
          this.lastUsageTokens = m.usage.totalTokens;
          this.lastUsageBreakdown = captureBreakdown(m.usage);
          break;
        }
      }
      this.watcher.markSynced();
      this.emit("history_loaded", { messages: this.uiMessages });
      this.emitUsageInfo();
    } catch (err) {
      this.options.logger.warn(`get_messages 失败：${err instanceof Error ? err.message : String(err)}`);
    }
  }

  // ---------- 事件翻译 ----------

  private async handleEvent(event: RpcEvent): Promise<void> {
    switch (event.type) {
      case "agent_start":
        if (this.runState === "starting") this.setRunState("streaming");
        break;
      case "message_start": {
        const message = event.message;
        if (message && message.role === "assistant") {
          const id = `m${++this.messageIdSeq}`;
          this.streamingMessage = { id, role: "assistant", blocks: [], timestamp: Date.now() };
          this.streamingBlocks = new Map();
          this.emit("stream_start", { messageId: id });
        }
        break;
      }
      case "message_update":
        this.captureUsage(event.usage); // FR-MOD-04：流式期间收到用量即刷新
        this.handleMessageUpdate(event.assistantMessageEvent);
        break;
      case "message_end":
        if (event.message && event.message.role === "assistant") {
          this.captureUsage(event.message.usage); // 权威终稿用量
        }
        this.handleMessageEnd(event.message);
        break;
      case "tool_execution_start": {
        const location = this.toolLocations.get(event.toolCallId);
        const summary = event.args ? summarizeToolArgs(event.toolName, event.args) : undefined;
        this.toolStatuses.set(event.toolCallId, "running");
        if (location) {
          this.emit("toolcall_status", {
            messageId: location.messageId,
            toolCallId: event.toolCallId,
            status: "running",
            ...(summary !== undefined ? { summary } : {}),
          });
        }
        break;
      }
      case "tool_execution_update": {
        const location = this.toolLocations.get(event.toolCallId);
        const full = event.partialResult ? this.payloadText(event.partialResult.content) : "";
        if (full.length > 0) this.toolOutputs.set(event.toolCallId, full);
        if (location) {
          const tail = truncateToTail(full, this.options.tailLines);
          this.emit("toolcall_status", {
            messageId: location.messageId,
            toolCallId: event.toolCallId,
            status: "running",
            output: tail.text,
            outputTruncated: tail.truncated,
          });
        }
        break;
      }
      case "tool_execution_end": {
        const location = this.toolLocations.get(event.toolCallId);
        const full = event.result ? this.payloadText(event.result.content) : "";
        this.toolOutputs.set(event.toolCallId, full);
        const status: ToolCallStatus = event.isError ? "error" : "success";
        this.toolStatuses.set(event.toolCallId, status);
        if (location) {
          const tail = truncateToTail(full, this.options.tailLines);
          this.emit("toolcall_status", {
            messageId: location.messageId,
            toolCallId: event.toolCallId,
            status,
            output: tail.text,
            outputTruncated: tail.truncated,
          });
        }
        break;
      }
      case "agent_settled": {
        const aborted = event.aborted === true || this.pendingAbort;
        this.pendingAbort = false;
        this.streamingMessage = null;
        this.streamingBlocks = new Map();
        this.crashStreak = 0; // 正常跑完一轮，清零崩溃连击
        // §10.12 D2 残留清理（确定性事件点，零时间阈值）：未消费且 queuedText 仍在队列 → 保留
        // （abort 后队列保留、后续 prompt 继续投递，rpc-commands.md L126）；否则终结出账（保留单条乐观展示）
        this.settlePendingEchoes();
        // 运行状态口径（v0.2.2 口径 A）：settled 后必须回 idle；
        // “已中止”为消息级标记（message.aborted），aborted 仅为瞬态状态事件。
        if (aborted) {
          this.setRunState("aborted");
        }
        this.setRunState("idle");
        if (this.sessionFile === null) {
          // #D-02：全新会话首轮落盘后 get_state 才有文件路径——settled 补学使 watcher 进入跟踪；
          // 此时已回 idle，track→markSynced 只吸收本端已落盘内容，不会吞掉真实外部修改
          await this.refreshState();
        }
        break;
      }
      case "entry_appended":
        // 本插件 pi 子进程条目落盘的精确信号（#D-01）：即时同步基线，
        // 使轮询不会把 turn_start 边界的 user 条目写入误判为外部修改
        this.watcher.markSynced();
        break;
      case "queue_update": {
        // §10.12 D2：队列快照（steering/followUp 完整当前队列），diff 绑定新增文本为 queuedText
        const prev = this.lastQueueSnapshot;
        this.lastQueueSnapshot = {
          steering: Array.isArray(event.steering) ? [...event.steering] : [],
          followUp: Array.isArray(event.followUp) ? [...event.followUp] : [],
        };
        this.bindQueuedTexts(prev);
        break;
      }
      case "session_info_changed":
        this.sessionName = event.name ?? "";
        this.emit("session_name", { name: this.sessionName });
        this.emitModelInfo();
        break;
      case "thinking_level_changed":
        this.thinkingLevel = event.level;
        this.emitModelInfo();
        break;
      case "auto_retry_start":
        this.emit("toast", { text: `模型繁忙，自动重试（${event.attempt}/${event.maxAttempts}）…` });
        break;
      case "auto_retry_end":
        if (!event.success) {
          this.emit("error", { message: `自动重试失败：${event.finalError ?? "未知错误"}`, hint: "请稍后重试或检查 provider 状态。" });
        }
        break;
      case "compaction_start":
        // B-⑧：压缩期间挂起 watcher 吸收 pi 侧 compaction 条目落盘（idle 态手动压缩的
        // 防误报面；运行中自动压缩已被 run 态挂起，此处幂等）；webview 侧压缩钮 busy 态由本 toast 驱动
        this.watcher.setSuspended(true);
        this.emit("toast", { text: "上下文压缩中…" });
        break;
      case "compaction_end":
        // 恢复口径：仅在非运行态解除挂起（运行中自动压缩的解除由 run 态迁移接管，不得提前恢复检测）；
        // toast 文案随 #58 B-⑧ 演进：失败路径（errorMessage）不再误报「完成」，原文首行携带
        this.watcher.markSynced();
        if (this.runState !== "starting" && this.runState !== "streaming") this.watcher.setSuspended(false);
        this.emit("toast", {
          text: event.aborted
            ? "上下文压缩已中止"
            : event.errorMessage
              ? `上下文压缩失败：${firstLine(event.errorMessage, 80)}`
              : "上下文压缩完成",
        });
        break;
      case "extension_error":
        this.handleExtensionError(event);
        break;
      default: {
        // 未知/未处理事件：记录协议异常供排障（FR-CMD-02）
        const type = (event as { type: string }).type;
        if (type === "bash_execution_update") {
          this.options.logger.debug(`RPC 事件：${type}`);
        } else {
          this.options.logger.debug(`未处理 RPC 事件：${type}`);
        }
      }
    }
  }

  /**
   * #D-03（Issue #2，FR-CHAT-07 展示通道口径 / 需求基线澄清 #14）：上游 pi 扩展系统错误为
   * 非阻断通知——toast 一次性提示（60s 同键去重）+ Output 日志全字段；
   * 不进聊天区错误卡片（那是需用户行动的错误），也不输出指向本机目录的误导 hint。
   */
  private handleExtensionError(event: { extensionPath?: string; event?: string; error?: string }): void {
    const extensionPath = event.extensionPath ?? "";
    const errorText = event.error ?? "";
    // 日志全字段（不截断、不去重；经 logger 统一脱敏入 Output「Sdysyhj」，FR-CMD-02/NFR-05）
    this.options.logger.warn(
      `extension_error 事件：extensionPath=${extensionPath || "(无)"} event=${event.event ?? "(无)"} error=${errorText || "(无)"}`
    );
    const key = `${extensionPath}\u0000${errorText}`;
    const now = Date.now();
    for (const [k, at] of this.extensionErrorToastAt) {
      if (now - at >= EXTENSION_ERROR_TOAST_DEDUP_MS) this.extensionErrorToastAt.delete(k); // 清理过期键，防无界增长
    }
    const last = this.extensionErrorToastAt.get(key);
    if (last !== undefined && now - last < EXTENSION_ERROR_TOAST_DEDUP_MS) return; // 窗口内同键：只记日志不再 toast
    this.extensionErrorToastAt.set(key, now);
    this.emit("toast", {
      text: `扩展错误（${extensionPath || "未知扩展"}）：${firstLine(errorText || "未知错误", 120)}（详情见 Output「Sdysyhj」）`,
    });
  }

  private handleMessageUpdate(delta: import("./protocol").AssistantMessageEvent): void {
    const message = this.streamingMessage;
    if (!message) return;
    const index = delta.contentIndex;
    switch (delta.type) {
      case "text_start": {
        this.ensureBlock(message, index, { type: "text", text: "" });
        break;
      }
      case "text_delta": {
        const block = this.ensureBlock(message, index, { type: "text", text: "" });
        if (block.type === "text") block.text += delta.delta;
        this.emit("text_delta", { messageId: message.id, index, delta: delta.delta });
        break;
      }
      case "thinking_start": {
        this.ensureBlock(message, index, { type: "thinking", text: "" });
        break;
      }
      case "thinking_delta": {
        const block = this.ensureBlock(message, index, { type: "thinking", text: "" });
        if (block.type === "thinking") block.text += delta.delta;
        this.emit("thinking_delta", { messageId: message.id, index, delta: delta.delta });
        break;
      }
      case "thinking_end": {
        // Issue #194（批 P4）：pi thinking_end（AssistantMessageEvent——text_end 同族块终界
        // 事件）翻译转发：思考实际结束的单点信号 → webview 提前定格（计时停表 + 展开窗口
        // 收回，不等整条消息 message_final——思考后接工具执行的数分钟空窗为主受益窗）。
        // 仅 thinking 块索引转发（text 块终界不属本翻译面——范围严格限定任务单 §1）;
        // 终稿兑底保持：thinking_end 丢失/旧 pi 不发时 message_final 既有 finalize 路径
        // 原语义不变（webview freezeTiming 幂等——已 frozenMs 判据在位）。
        const endedBlock = this.streamingBlocks.get(delta.contentIndex);
        if (endedBlock && endedBlock.type === "thinking") {
          this.emit("thinking_end", { messageId: message.id, index: delta.contentIndex });
        }
        break;
      }
      case "toolcall_start": {
        const block = this.ensureBlock(message, index, {
          type: "toolcall",
          id: delta.id,
          tool: delta.toolName,
          args: "",
          summary: "",
          status: "running",
          output: "",
          outputTruncated: false,
        });
        if (block.type === "toolcall") {
          this.toolLocations.set(delta.id, { messageId: message.id });
          this.toolStatuses.set(delta.id, "running");
          this.emit("toolcall_start", {
            messageId: message.id,
            index,
            id: delta.id,
            tool: delta.toolName,
            args: "",
            summary: "",
          });
        }
        break;
      }
      case "toolcall_delta": {
        const block = this.streamingBlocks.get(index);
        if (block && block.type === "toolcall") {
          block.args += delta.delta;
          this.emit("toolcall_delta", { messageId: message.id, index, delta: delta.delta });
        }
        break;
      }
      case "toolcall_end": {
        const block = this.streamingBlocks.get(index);
        const toolCall: ToolCallContent | undefined = delta.toolCall;
        if (block && block.type === "toolcall") {
          const args = toolCall ? JSON.stringify(toolCall.arguments ?? {}) : block.args;
          block.args = args;
          block.summary = summarizeToolArgs(block.tool, toolCall?.arguments ?? {});
          this.emit("toolcall_status", {
            messageId: message.id,
            toolCallId: block.id,
            status: "running",
            summary: block.summary,
          });
        }
        break;
      }
      default:
        break;
    }
  }

  private ensureBlock(message: UiMessage, index: number, init: UiBlock): UiBlock {
    let block = this.streamingBlocks.get(index);
    if (!block) {
      block = init;
      this.streamingBlocks.set(index, block);
      message.blocks = [...this.streamingBlocks.entries()].sort((a, b) => a[0] - b[0]).map(([, b]) => b);
    }
    return block;
  }

  private handleMessageEnd(message: AgentMessage | undefined): void {
    if (!message) return;
    if (message.role === "toolResult") {
      this.handleToolResult(message);
      return;
    }
    if (message.role === "user") {
      // pi user 回声（json.md L30–46）：匹配账本 → 复用乐观条目 id 就地更新（D1/D2/澄清 #16）
      this.handleUserEcho(message);
      return;
    }
    const ui = this.buildUiMessage(message);
    if (!ui) return;
    if (message.role === "assistant") {
      const streaming = this.streamingMessage;
      if (streaming) {
        ui.id = streaming.id;
      }
      this.streamingMessage = null;
      this.streamingBlocks = new Map();
      if (message.stopReason === "aborted") ui.aborted = true;
      if (message.stopReason === "error") {
        ui.errorMessage = message.errorMessage ?? "模型返回错误";
        this.emit("error", {
          message: `模型返回错误：${ui.errorMessage}`,
          hint: "请检查 provider 配置与额度（`pi auth` / `pi config`），或更换模型后重试。",
        });
      }
    }
    this.upsertUiMessage(ui);
    this.emit("message_final", { messageId: ui.id, message: ui });
    if (message.role === "assistant") {
      this.watcher.markSynced();
    }
  }

  // ---------- 待回声账本（§10.12 D2/D3，FR-CHAT-11） ----------

  /** 入账：一次用户发送（prompt/steer/followUp）即建立回声关联候选。 */
  private openPendingEcho(channel: PendingEchoChannel, sentText: string): PendingUserEcho {
    const entry: PendingUserEcho = {
      seq: ++this.pendingEchoSeq,
      id: `u${++this.messageIdSeq}`,
      channel,
      sentText,
      sentAt: Date.now(),
      runHead: false,
    };
    this.pendingUserEchoes.push(entry);
    return entry;
  }

  /** 出账：已消费回声 / 拒绝 / handled / settled 终结——不再参与后续匹配。 */
  private closePendingEcho(entry: PendingUserEcho): void {
    const index = this.pendingUserEchoes.indexOf(entry);
    if (index >= 0) this.pendingUserEchoes.splice(index, 1);
  }

  /**
   * 回声消账匹配（D2）：① 精确匹配（sentText/queuedText === 回声文本；run-head 优先 → 全局发送序）；
   * ② 确定性兑底（快照未覆盖的发送后变换）：唯一未消费条目 → 绑定；全部同通道 → 通道内 FIFO；
   * ③ 多通道不可判定 → null（不重绑不追加，保留原文待权威重建）。
   */
  private matchPendingEcho(text: string): PendingUserEcho | null {
    const pending = this.pendingUserEchoes;
    if (pending.length === 0) return null;
    const exact = pending
      .filter((e) => e.sentText === text || e.queuedText === text)
      .sort((a, b) => (Number(b.runHead) - Number(a.runHead)) || a.seq - b.seq);
    if (exact.length > 0) return exact[0];
    if (pending.length === 1) return pending[0];
    const channels = new Set(pending.map((e) => e.channel));
    if (channels.size === 1) return [...pending].sort((a, b) => a.seq - b.seq)[0];
    return null;
  }

  /** user 回声终稿：匹配则复用乐观条目 id 合并更新（D5 绝不 push 第二条）并 message_final 就地 finalize（D6）。 */
  private handleUserEcho(message: UserMessage): void {
    const text = this.userContentToText(message.content);
    const timestamp = typeof message.timestamp === "number" ? message.timestamp : Date.now();
    const match = this.matchPendingEcho(text);
    if (match) {
      this.closePendingEcho(match);
      const ui: UiMessage = { id: match.id, role: "user", blocks: [{ type: "text", text }], timestamp };
      this.upsertUiMessage(ui);
      this.emit("message_final", { messageId: ui.id, message: ui });
      return;
    }
    if (this.pendingUserEchoes.length === 0) {
      // 账本空：本端从未发送的 user 消息（扩展 custom_message 等，extensions.md L752–770）
      // → 宿主新 id 建条目（D4 合法追加场景①）
      const ui: UiMessage = { id: `u${++this.messageIdSeq}`, role: "user", blocks: [{ type: "text", text }], timestamp };
      this.upsertUiMessage(ui);
      this.emit("message_final", { messageId: ui.id, message: ui });
      return;
    }
    // 多通道不可判定（D2.2 兑底）：不重绑、不追加；保留乐观条目原文，待权威重建收敛（宁保留不错换）
    this.options.logger.warn(
      `user 回声无法唯一关联（文本不匹配且未消费条目跨通道），保留乐观条目待权威重建：${firstLine(text, 80)}`
    );
  }

  /** queue_update 快照 diff：新增队列文本绑定为候选条目的 queuedText（多条按序对应；同文本重复按出现次序一一对应）。 */
  private bindQueuedTexts(prev: { steering: string[]; followUp: string[] } | null): void {
    const current = this.lastQueueSnapshot;
    if (!current) return;
    const queues: Array<["steering" | "followUp", PendingEchoChannel[]]> = [
      ["steering", ["steer", "prompt"]],
      ["followUp", ["followUp", "prompt"]],
    ];
    for (const [queue, channels] of queues) {
      const added = addedTexts(prev ? prev[queue] : [], current[queue]);
      if (added.length === 0) continue;
      // 候选 = 该队列通道的未绑定条目；prompt 通道仅 disposition:"queued"（非 run-head）
      // 的条目可入候选——run-head prompt（started）已进入运行流，不在任何队列，不得被快照 diff 绑定
      const candidates = (): PendingUserEcho[] =>
        this.pendingUserEchoes
          .filter((e) => channels.includes(e.channel) && (e.channel !== "prompt" || !e.runHead) && e.queuedText === undefined)
          .sort((a, b) => a.seq - b.seq);
      // ① 优先精确：队列文本 === 发送原文
      for (const text of added) {
        const hit = candidates().find((e) => e.sentText === text);
        if (hit) hit.queuedText = text;
      }
      // ② 变换文本（skill/template 入队前展开）：剩余新增按序对应剩余候选（发送序）
      const bound = new Set(this.pendingUserEchoes.filter((e) => e.queuedText !== undefined).map((e) => e.queuedText));
      const rest = added.filter((t) => !bound.has(t));
      const remaining = candidates();
      rest.forEach((text, i) => {
        if (remaining[i]) remaining[i].queuedText = text;
      });
    }
  }

  /** agent_settled 残留清理（D2）：仍入队 → 保留；已不在队列且从未回声 → 终结出账。 */
  private settlePendingEchoes(): void {
    this.pendingUserEchoes = this.pendingUserEchoes.filter((e) => this.entryStillQueued(e));
  }

  private entryStillQueued(entry: PendingUserEcho): boolean {
    const snapshot = this.lastQueueSnapshot;
    return (
      snapshot !== null &&
      entry.queuedText !== undefined &&
      (snapshot.steering.includes(entry.queuedText) || snapshot.followUp.includes(entry.queuedText))
    );
  }

  private handleToolResult(message: ToolResultMessage): void {
    const full = this.payloadText(message.content);
    this.toolOutputs.set(message.toolCallId, full);
    const status: ToolCallStatus = message.isError ? "error" : "success";
    this.toolStatuses.set(message.toolCallId, status);
    const location = this.toolLocations.get(message.toolCallId);
    if (location) {
      const tail = truncateToTail(full, this.options.tailLines);
      // 同步权威快照中的卡片
      const ui = this.uiMessages.find((m) => m.id === location.messageId);
      const block = ui?.blocks.find((b) => b.type === "toolcall" && b.id === message.toolCallId);
      if (block && block.type === "toolcall") {
        block.status = status;
        block.output = tail.text;
        block.outputTruncated = tail.truncated;
      }
      this.emit("toolcall_status", {
        messageId: location.messageId,
        toolCallId: message.toolCallId,
        status,
        output: tail.text,
        outputTruncated: tail.truncated,
      });
    }
  }

  private upsertUiMessage(ui: UiMessage): void {
    for (const block of ui.blocks) {
      if (block.type === "toolcall") {
        this.toolLocations.set(block.id, { messageId: ui.id });
      }
    }
    const index = this.uiMessages.findIndex((m) => m.id === ui.id);
    if (index >= 0) this.uiMessages[index] = ui;
    else this.uiMessages.push(ui);
  }

  private pushUserMessage(id: string, text: string): void {
    const ui: UiMessage = {
      id,
      role: "user",
      blocks: [{ type: "text", text }],
      timestamp: Date.now(),
    };
    this.uiMessages.push(ui);
  }

  private buildUiMessage(message: AgentMessage): UiMessage | null {
    const timestamp = typeof message.timestamp === "number" ? message.timestamp : Date.now();
    if (message.role === "user") {
      const text = this.userContentToText(message.content);
      return { id: `u${++this.messageIdSeq}`, role: "user", blocks: [{ type: "text", text }], timestamp };
    }
    if (message.role === "assistant") {
      const blocks: UiBlock[] = [];
      for (const item of message.content ?? []) {
        if (item.type === "text") {
          blocks.push({ type: "text", text: item.text });
        } else if (item.type === "thinking") {
          blocks.push({ type: "thinking", text: item.thinking });
        } else if (item.type === "toolCall") {
          const args = JSON.stringify(item.arguments ?? {});
          const status = this.toolStatuses.get(item.id) ?? "running";
          const fullOutput = this.toolOutputs.get(item.id) ?? "";
          const tail = truncateToTail(fullOutput, this.options.tailLines);
          const block: UiBlock = {
            type: "toolcall",
            id: item.id,
            tool: item.name,
            args,
            summary: summarizeToolArgs(item.name, item.arguments ?? {}),
            status,
            output: tail.text,
            outputTruncated: tail.truncated,
          };
          blocks.push(block);
        }
      }
      const ui: UiMessage = {
        id: `a${++this.messageIdSeq}`,
        role: "assistant",
        blocks,
        timestamp,
      };
      if (message.stopReason === "aborted") ui.aborted = true;
      // Issue #184（批 O1）：轮位翻译单点——stopReason=toolUse = agent 循环工具中间轮
      //（pi-ai StopReason 枚举；终轮唯一 stop/length/error/aborted）。翻译层单点 = 本函数
      //（handleMessageEnd 流式终稿与 refreshHistory 权威重建两消费路径同源）；消费面 =
      // webview/render/messages.ts finalize 的 is-settling 挂载判据（工具中间轮不挂收束线）。
      if (message.stopReason === "toolUse") ui.toolTurn = true;
      return ui;
    }
    return null;
  }

  private userContentToText(content: UserMessage["content"]): string {
    if (typeof content === "string") return content;
    if (Array.isArray(content)) {
      return content
        .map((block) => (block.type === "text" ? block.text : `[图片:${block.mimeType}]`))
        .join("\n");
    }
    return "";
  }

  private payloadText(content: Array<{ type: string; text?: string }> | undefined): string {
    if (!content) return "";
    return content
      .filter((block) => block.type === "text" && typeof block.text === "string")
      .map((block) => block.text as string)
      .join("\n");
  }
}
