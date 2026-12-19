// 宿主 ↔ Webview 消息协议（判别联合）与共享 UI 模型。
// 宿主（PiBridge/ChatPanel）与 webview 均只依赖此文件的类型与纯函数，不含 vscode 导入。

/** 工具调用卡片的执行状态 */
export type ToolCallStatus = "running" | "success" | "error" | "aborted";

/** UI 内容块：thinking / 正文 / 工具调用卡片 */
export type UiBlock =
  | { type: "text"; text: string }
  | { type: "thinking"; text: string }
  | {
      type: "toolcall";
      /** 工具调用 id（与 toolResult 关联） */
      id: string;
      /** 工具名 */
      tool: string;
      /** 完整入参 JSON（字符串化） */
      args: string;
      /** 单行关键参数摘要 */
      summary: string;
      status: ToolCallStatus;
      /** 输出文本（已按 tailLines 截断保留尾部；全量由宿主缓存） */
      output: string;
      outputTruncated: boolean;
    };

export interface UiMessage {
  id: string;
  role: "user" | "assistant";
  blocks: UiBlock[];
  timestamp: number;
  /** 中止标记（中止后历史保留） */
  aborted?: boolean;
  errorMessage?: string;
}

/** 运行状态（FR-CHAT-08） */
export type RunState = "idle" | "starting" | "streaming" | "aborted" | "error";

/** `/` 命令菜单项（FR-CMD-03；名称不含前导 `/`，源自 pi get_commands） */
export interface SlashCommandInfo {
  name: string;
  description?: string;
  source?: string;
}

/** 底部模型选择器列表项（FR-MOD-01③；ModelInfo 的可序列化子集） */
export interface ModelSummary {
  id: string;
  provider: string;
  name?: string;
  reasoning?: boolean;
}

/**
 * 会话侧栏条目（Issue #53 阶段四；SessionSummary 的可序列化展示子集）。
 * 数据源 = pi 原生会话存储 listSessions（FR-SESS-02，零新建存储）；path 为切换通道载荷
 * （宿主路由 bridge.switchSession，与 QuickPick 同一 RPC/#46 防重入通道）。
 */
export interface SessionSidebarItem {
  id: string;
  path: string;
  title: string;
  modifiedAt: number;
  messageCount: number;
}

/** 宿主 → Webview */
export type HostToWebview =
  | {
      kind: "config";
      tailLines: number;
      sendMode: "steer" | "followUp";
      workspaceLabel: string;
      pasteBadgeThreshold?: number;
      /** Issue #58 B-⑨ 预置 pin（阶段三 pasteBadgeThreshold 载荷扩展示先例，config 成员扩字段非新 union 成员）。
       * 格式 = 「provider/modelId」字符串数组；旧宿主不发 → webview 缺省空数组 = 无置顶分组。 */
      pinnedModels?: string[];
    }
  | { kind: "session_reset"; sessionId: string; name: string }
  | { kind: "history_loaded"; messages: UiMessage[] }
  | { kind: "user_message"; id: string; text: string }
  | { kind: "stream_start"; messageId: string }
  | { kind: "text_delta"; messageId: string; index: number; delta: string }
  | { kind: "thinking_delta"; messageId: string; index: number; delta: string }
  | { kind: "toolcall_start"; messageId: string; index: number; id: string; tool: string; args: string; summary: string }
  | { kind: "toolcall_delta"; messageId: string; index: number; delta: string }
  | { kind: "toolcall_status"; messageId: string; toolCallId: string; status: ToolCallStatus; summary?: string; output?: string; outputTruncated?: boolean }
  | { kind: "message_final"; messageId: string; message: UiMessage }
  | { kind: "run_state"; state: RunState; detail?: string }
  | { kind: "model_info"; model: string; thinkingLevel: string; sessionName: string }
  | { kind: "session_name"; name: string }
  | { kind: "error"; message: string; hint?: string }
  | { kind: "toast"; text: string }
  | { kind: "external_change"; detail: string }
  | { kind: "file_ref"; path: string }
  | { kind: "input_prefill"; text: string }
  | { kind: "commands"; commands: SlashCommandInfo[] }
  | { kind: "models_list"; models: ModelSummary[] }
  | { kind: "usage_info"; totalTokens: number | null; contextWindow: number | null }
  | { kind: "sessions_list"; sessions: SessionSidebarItem[]; activeSessionId: string | null }
  | {
      /** Issue #58 C-⑩：shell 直通执行结果（宿主 child_process 直跑回发；不入 pi 会话存储）。 */
      kind: "shell_result";
      /** 执行 id（宿主单源序号；webview 输出卡关联键） */
      id: string;
      /** 执行的命令原文（已去 ! 前缀） */
      command: string;
      /** 进程退出码（超时/无法启动 = null） */
      exitCode: number | null;
      /** stdout+stderr 合流输出（已按 outputTailLines 语义截断保留尾部） */
      output: string;
      outputTruncated: boolean;
      /** 执行时长（ms） */
      durationMs: number;
      /** 超时保护触发（30s 上限 SIGTERM 终止） */
      timedOut: boolean;
      /** 执行时「随下一条消息发送」开关态回显（run_shell.includeInContext 原值；卡片初始待附加态依据） */
      includeInContext: boolean;
    };

/** Webview → 宿主 */
export type WebviewToHost =
  | { kind: "ready" }
  | { kind: "prompt"; text: string; mode: "auto" | "steer" | "followUp" }
  | { kind: "abort" }
  | { kind: "open_history" }
  | { kind: "new_session" }
  | { kind: "switch_model" }
  | { kind: "switch_thinking" }
  | { kind: "rename_session" }
  | { kind: "insert_file_ref" }
  | { kind: "open_settings" }
  | { kind: "open_external"; url: string }
  | { kind: "refresh_session" }
  | { kind: "copy_output"; toolCallId: string }
  | { kind: "request_commands" }
  | { kind: "request_models" }
  | { kind: "set_model"; provider: string; modelId: string }
  | { kind: "switch_session"; sessionPath: string }
  | { kind: "request_compact" } // Issue #58 B-⑧：一键压缩入口（协议第三增，阶段四 sessions_list/switch_session 演进先例；恰一条新成员）
  | {
      /** Issue #58 C-⑩：! shell 直通执行入口（宿主 child_process 工作区直跑，不入 pi 子进程）。 */
      kind: "run_shell";
      /** shell 命令（已去 ! 变身前缀） */
      command: string;
      /** 会话内粘性「不发送给模型」开关态（宿主日志留痕面：输出是否可随消息入上下文） */
      includeInContext: boolean;
    };

export function isHostToWebview(msg: unknown): msg is HostToWebview {
  return typeof msg === "object" && msg !== null && typeof (msg as { kind?: unknown }).kind === "string";
}
