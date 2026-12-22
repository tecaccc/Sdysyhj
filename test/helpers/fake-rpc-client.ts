// 单测用 FakeRpcClient：实现 PiRpcClient 接口，脚本化响应 + 手动事件注入。

import type { PiRpcClient, PromptAcceptance, QueueAcceptance } from "../../src/bridge/piBridge";
import type { AgentMessage, ModelInfo, RpcEvent, RpcSessionState, RpcSlashCommand } from "../../src/bridge/protocol";

export class FakeRpcClient implements PiRpcClient {
  isRunning = true;
  started = false;
  stopped = false;
  startCount = 0;

  /** 记录的调用 */
  prompts: Array<{ message: string; behavior?: "steer" | "followUp" }> = [];
  steers: string[] = [];
  followUps: string[] = [];
  aborts = 0;
  newSessions = 0;
  switchSessions: string[] = [];
  setModels: Array<{ provider: string; modelId: string }> = [];
  setThinkingLevels: string[] = [];
  cycleThinkingCalls = 0;
  setSessionNames: string[] = [];
  /** Issue #46 防重入单测：非 null 时 newSession 悬挂至该 Promise resolve（在途窗口注入）。 */
  newSessionGate: Promise<void> | null = null;
  /** Issue #46 失败复位单测：非 null 时 newSession 以该错误拒绝（失败路径注入）。 */
  newSessionError: Error | null = null;
  /** Issue #46 防重入单测：非 null 时 switchSession 悬挂至该 Promise resolve（在途窗口注入）。 */
  switchSessionGate: Promise<void> | null = null;
  /** Issue #102：非 null 时 switchSession 以该错误拒绝（超时分类注入面）。 */
  switchSessionError: Error | null = null;
  /** Issue #102：getState 调用计数（探针派发 / 重启后 get_state 校验判据）。 */
  getStates = 0;
  /** Issue #102：非 null 时 getState 悬挂至该 Promise resolve（探针超时注入面——悬挂即窗口内无应答）。 */
  stateGate: Promise<void> | null = null;
  /** Issue #102：非 null 时 getState 以该错误拒绝（探针快速失败注入面）。 */
  stateError: Error | null = null;

  /** 可配置响应 */
  promptResult: PromptAcceptance = { ok: true, disposition: "started" };
  promptDelayMs = 0;
  state: RpcSessionState = {
    model: { id: "mock-alpha", provider: "mock", name: "Mock Alpha", reasoning: true },
    thinkingLevel: "high",
    isStreaming: false,
    sessionFile: "/tmp/fake-session.jsonl",
    sessionId: "fake-session",
    sessionName: "mock-session",
    messageCount: 0,
    pendingMessageCount: 0,
  };
  messages: AgentMessage[] = [];
  availableModels: ModelInfo[] = [
    { id: "mock-alpha", provider: "mock" },
    { id: "mock-beta", provider: "mock" },
  ];
  availableThinkingLevels = ["off", "low", "medium", "high"];
  /** get_commands 返回的命令全集（FR-CMD-03） */
  commands: RpcSlashCommand[] = [];
  /** 非空时 getCommands 抛出（模拟不可用，⑤） */
  commandsError: Error | null = null;

  private eventListeners = new Set<(event: RpcEvent) => void>();
  private exitListeners = new Set<(info: { code: number | null; stderr: string; intentional: boolean }) => void>();
  private stderrListeners = new Set<(line: string) => void>();
  private anomalyListeners = new Set<(detail: string) => void>();

  async start(): Promise<void> {
    this.started = true;
    this.startCount += 1;
    this.isRunning = true;
  }

  async stop(): Promise<void> {
    this.stopped = true;
    this.isRunning = false;
  }

  onEvent(listener: (event: RpcEvent) => void): () => void {
    this.eventListeners.add(listener);
    return () => this.eventListeners.delete(listener);
  }

  onExit(listener: (info: { code: number | null; stderr: string; intentional: boolean }) => void): () => void {
    this.exitListeners.add(listener);
    return () => this.exitListeners.delete(listener);
  }

  onStderr(listener: (line: string) => void): () => void {
    this.stderrListeners.add(listener);
    return () => this.stderrListeners.delete(listener);
  }

  onAnomaly(listener: (detail: string) => void): () => void {
    this.anomalyListeners.add(listener);
    return () => this.anomalyListeners.delete(listener);
  }

  /** 注入 stderr 行（模拟子进程 stderr）。 */
  emitStderr(line: string): void {
    for (const listener of [...this.stderrListeners]) listener(line);
  }

  /** 注入协议异常（模拟非法 JSONL 等）。 */
  emitAnomaly(detail: string): void {
    for (const listener of [...this.anomalyListeners]) listener(detail);
  }

  /** 注入事件（模拟子进程事件流）。 */
  emit(event: RpcEvent): void {
    for (const listener of [...this.eventListeners]) listener(event);
  }

  /** 模拟子进程异常退出。 */
  crash(code = 3, stderr = "fake crash"): void {
    this.isRunning = false;
    for (const listener of [...this.exitListeners]) listener({ code, stderr, intentional: false });
  }

  async prompt(message: string, behavior?: "steer" | "followUp"): Promise<PromptAcceptance> {
    this.prompts.push({ message, behavior });
    if (this.promptDelayMs > 0) await new Promise((r) => setTimeout(r, this.promptDelayMs));
    return this.promptResult;
  }

  async steer(message: string): Promise<QueueAcceptance> {
    this.steers.push(message);
    return { ok: true, disposition: "queued" };
  }

  async followUp(message: string): Promise<QueueAcceptance> {
    this.followUps.push(message);
    return { ok: true, disposition: "queued" };
  }

  async abort(): Promise<void> {
    this.aborts += 1;
  }

  async newSession(): Promise<{ cancelled: boolean }> {
    this.newSessions += 1; // 派发即计数（Issue #46 防重入判据：在途二次调用不派发 = 计数不增）
    if (this.newSessionGate) await this.newSessionGate;
    if (this.newSessionError) throw this.newSessionError;
    this.messages = [];
    return { cancelled: false };
  }

  async switchSession(sessionPath: string): Promise<{ cancelled: boolean }> {
    this.switchSessions.push(sessionPath);
    if (this.switchSessionGate) await this.switchSessionGate;
    if (this.switchSessionError) throw this.switchSessionError;
    return { cancelled: false };
  }

  async getState(): Promise<RpcSessionState> {
    this.getStates += 1;
    if (this.stateGate) await this.stateGate;
    if (this.stateError) throw this.stateError;
    return this.state;
  }

  async getMessages(): Promise<AgentMessage[]> {
    return this.messages;
  }

  async setModel(provider: string, modelId: string): Promise<ModelInfo> {
    this.setModels.push({ provider, modelId });
    // 保留既有字段（如 contextWindow）：与真实 pi set_model 返回完整 ModelInfo 一致
    this.state.model = { ...this.state.model, id: modelId, provider };
    return this.state.model;
  }

  async getAvailableModels(): Promise<ModelInfo[]> {
    return this.availableModels;
  }

  async getCommands(): Promise<RpcSlashCommand[]> {
    if (this.commandsError) throw this.commandsError;
    return this.commands;
  }

  async setThinkingLevel(level: string): Promise<void> {
    this.setThinkingLevels.push(level);
    this.state.thinkingLevel = level;
  }

  async cycleThinkingLevel(): Promise<{ level: string } | null> {
    this.cycleThinkingCalls += 1;
    return { level: "medium" };
  }

  async getAvailableThinkingLevels(): Promise<string[]> {
    return this.availableThinkingLevels;
  }

  async setSessionName(name: string): Promise<void> {
    this.setSessionNames.push(name);
    this.state.sessionName = name;
  }

  /** Issue #58 B-⑧：手动压缩调用记录；非 null 时以该错误拒绝（失败路径注入）。 */
  compacts = 0;
  compactError: Error | null = null;
  /** Issue #58 B-⑧ 防重入单测：非 null 时 compact 悬挂至该 Promise resolve（在途窗口注入）。 */
  compactGate: Promise<void> | null = null;

  async compact(): Promise<void> {
    this.compacts += 1; // 派发即计数（防重入判据：在途二次调用不派发 = 计数不增）
    if (this.compactGate) await this.compactGate;
    if (this.compactError) throw this.compactError;
  }
}

/** 等待条件成立（轮询），超时抛错。 */
export async function waitFor(predicate: () => boolean, timeoutMs = 2000, label = "condition"): Promise<void> {
  const start = Date.now();
  for (;;) {
    if (predicate()) return;
    if (Date.now() - start > timeoutMs) throw new Error(`waitFor 超时：${label}`);
    await new Promise((r) => setTimeout(r, 5));
  }
}
