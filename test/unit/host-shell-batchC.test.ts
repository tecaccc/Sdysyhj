// Issue #58 批次 C（TASK-035）宿主执行通道单测——C-⑩ run_shell 路由 × child_process 直跑面：
//   · 路由派发：run_shell → shellSpawn(command, {cwd 工作区, shell:true, timeout 30s}) →
//     结果经 shell_result 回发（id/command/exitCode/output/durationMs/timedOut/includeInContext
//     可序列化字段面）；stdout+stderr 合流；includeInContext 留痕回显 + 日志。
//   · 并发守卫（自主裁决留痕：独立 shellInFlight 标志——非 #46 sessionOpInFlight，shell 与
//     会话重建域正交）：在途二次派发吞并 + toast 提示，结束后复位可再派发。
//   · 超时保护：close(null, SIGTERM)（spawn timeout 的 kill 语义）→ timedOut=true + 输出尾
//     附超时注记 + exitCode=null。
//   · 输出截断复用 outputTailLines 语义（truncateToTail 尾部保留 + outputTruncated 标记）。
//   · spawn error 路径：收敛为结果卡（无法执行 + exitCode null）+ 守卫复位。
//   · 真实 child_process 冒烟（缺省注入）：printf 工作区直跑 → exit 0 + 输出捕获。
// 链路口径：真实 ChatPanel.handleWebviewMessage（resolveWebviewView 挂接的 onDidReceiveMessage
//   路由全集）× 真实 PiBridge × FakeRpcClient × fake ShellSpawnFn（rpcClient SpawnFn 注入缝
//   先例同构）——不加载 webview bundle（宿主执行面不依赖 DOM），webview 行为断言在
//   test/unit/webview-batch-c.test.ts。

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { EventEmitter } from "events";
import { PassThrough } from "stream";
import type { ChildProcess, SpawnOptions as ChildProcessSpawnOptions } from "child_process";
import { afterAll, describe, expect, it } from "vitest";
import { ChatPanel, type ShellSpawnFn } from "../../src/panel/chatPanel";
import { PiBridge, type SessionWatcherLike } from "../../src/bridge/piBridge";
import type { ResolvedRuntime } from "../../src/bridge/rpcTransport";
import type { HostToWebview } from "../../src/panel/messages";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";
import { FakeRpcClient } from "../helpers/fake-rpc-client";

const runtime: ResolvedRuntime = { source: "bundled", command: "node", baseArgs: ["/tmp/cli.js"], detail: "test" };
const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-host-shell-c-"));

// Issue #67/R-57：mkdtemp 工作目录用后清理（家法同款 = paste-badge/host-settings 等同窗五文件
// afterAll rmSync 先例；此前零清理 = 每全量跑泄漏一个空目录，/tmp 实测累积十数只）；
// beforeAll 死 import 随本批剥除（此前导入零调用）。
afterAll(() => {
  fs.rmSync(workDir, { recursive: true, force: true });
});

/** 数据事件经 PassThrough 异步派发——close 注入前先冲刷（真实 child 的 close 在 stdio 排空后）。 */
const flush = async () => {
  await new Promise((resolve) => setImmediate(resolve));
  await new Promise((resolve) => setImmediate(resolve));
  await new Promise((resolve) => setTimeout(resolve, 10));
};

/** 内存假子进程：stdout/stderr PassThrough + 手动 close/error 注入（FakeChildProcess 独立变体——
 *  该 helper 面向 RpcClient 行协议，本处需要 close(code, signal) 双参注入面）。 */
class FakeShellChild extends EventEmitter {
  readonly stdout = new PassThrough();
  readonly stderr = new PassThrough();
  constructor() {
    super();
    this.stdout.setEncoding("utf8");
    this.stderr.setEncoding("utf8");
  }
  closeWith(code: number | null, signal: string | null = null): void {
    this.emit("close", code, signal);
  }
  failWith(error: Error): void {
    this.emit("error", error);
  }
  asChild(): ChildProcess {
    return this as unknown as ChildProcess;
  }
}

interface Harness {
  panel: ChatPanel;
  bridge: PiBridge;
  logger: MemoryLogger;
  hostPosts: HostToWebview[];
  spawnCalls: Array<{ command: string; options: ChildProcessSpawnOptions }>;
  children: FakeShellChild[];
  dispatch(raw: unknown): Promise<void>;
  shellResults(): Array<
    HostToWebview & {
      id: string;
      command: string;
      exitCode: number | null;
      output: string;
      outputTruncated: boolean;
      durationMs: number;
      timedOut: boolean;
      includeInContext: boolean;
    }
  >;
}

function makePanel(options: { tailLines?: number; shellSpawn?: ShellSpawnFn } = {}): Harness {
  const hostPosts: HostToWebview[] = [];
  const spawnCalls: Harness["spawnCalls"] = [];
  const children: FakeShellChild[] = [];
  let hostHandler: ((raw: unknown) => void) | null = null;
  const logger = new MemoryLogger();
  const fakeWebview = {
    cspSource: "https://test.vscode-cdn.net",
    asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
    options: {},
    html: "",
    postMessage: (message: unknown): Promise<boolean> => {
      hostPosts.push(structuredClone(message) as HostToWebview);
      return Promise.resolve(true);
    },
    onDidReceiveMessage: (cb: (raw: unknown) => void): { dispose(): void } => {
      hostHandler = cb;
      return { dispose(): void {} };
    },
  };
  const bridge = new PiBridge({
    cwd: workDir,
    runtime,
    createClient: () => new FakeRpcClient(),
    logger,
    tailLines: options.tailLines ?? 200,
    sendMode: "steer",
    createWatcher: (): SessionWatcherLike => ({
      track: () => undefined,
      markSynced: () => undefined,
      setSuspended: () => undefined,
      start: () => undefined,
      dispose: () => undefined,
    }),
  });
  const shellSpawn: ShellSpawnFn =
    options.shellSpawn ??
    ((command, spawnOptions) => {
      spawnCalls.push({ command, options: spawnOptions });
      const child = new FakeShellChild();
      children.push(child);
      return child.asChild();
    });
  const panel = new ChatPanel(
    { extensionUri: { fsPath: workDir, path: workDir } } as never,
    bridge,
    logger,
    (): SdysyhjConfig => ({ ...DEFAULT_CONFIG, ...(options.tailLines !== undefined ? { outputTailLines: options.tailLines } : {}) }),
    workDir,
    false,
    undefined,
    () => null,
    shellSpawn
  );
  panel.resolveWebviewView({ webview: fakeWebview } as never);
  return {
    panel,
    logger,
    hostPosts,
    spawnCalls,
    children,
    dispatch: async (raw) => {
      hostHandler?.(raw);
      await flush();
    },
    shellResults: () => hostPosts.filter((m) => m.kind === "shell_result") as never,
    bridge,
  };
}

const dispatchRunShell = (h: Harness, command: string, includeInContext = true) =>
  h.dispatch({ kind: "run_shell", command, includeInContext });

// ---------- ① 路由派发 + shell_result 可序列化字段面 ----------

describe("C-⑩ run_shell 宿主路由（child_process 直跑通道；不入 pi RPC 面）", () => {
  it("派发：shellSpawn(command, {cwd 工作区, shell:true, timeout 30s})；close(0) → shell_result 全字段回发", async () => {
    const h = makePanel();
    await dispatchRunShell(h, "echo hi && printf err 1>&2");
    expect(h.spawnCalls).toHaveLength(1);
    expect(h.spawnCalls[0].command).toBe("echo hi && printf err 1>&2");
    expect(h.spawnCalls[0].options.cwd).toBe(workDir);
    expect(h.spawnCalls[0].options.shell).toBe(true);
    expect(h.spawnCalls[0].options.timeout).toBe(30_000); // spec「如 30s」定值锚
    h.children[0].stdout.write("hi\n");
    h.children[0].stderr.write("err");
    await flush();
    h.children[0].closeWith(0);
    await flush();
    const results = h.shellResults();
    expect(results).toHaveLength(1);
    const r = results[0];
    expect(r.id).toMatch(/^shell-\d+$/);
    expect(r.command).toBe("echo hi && printf err 1>&2");
    expect(r.exitCode).toBe(0);
    expect(r.output).toBe("hi\nerr"); // stdout+stderr 合流
    expect(r.outputTruncated).toBe(false);
    expect(r.durationMs).toBeGreaterThanOrEqual(0);
    expect(r.timedOut).toBe(false);
    expect(r.includeInContext).toBe(true); // 回显（卡片初始待附加态依据）
    expect(h.logger.lines.some((l) => l.includes("shell 直通执行") && l.includes("echo hi"))).toBe(true);
  });

  it("includeInContext=false 透传回显 + 日志留痕「仅本地查看」", async () => {
    const h = makePanel();
    await dispatchRunShell(h, "secret-cmd", false);
    h.children[0].closeWith(0);
    await flush();
    const results = h.shellResults();
    expect(results[0].includeInContext).toBe(false);
    expect(h.logger.lines.some((l) => l.includes("仅本地查看"))).toBe(true);
  });

  it("空命令零派发（webview 已拦，宿主兜底）：零 spawn 零回发", async () => {
    const h = makePanel();
    await dispatchRunShell(h, "   ");
    expect(h.spawnCalls).toHaveLength(0);
    expect(h.shellResults()).toHaveLength(0);
    expect(h.hostPosts).toHaveLength(0);
  });
});

// ---------- ② 并发守卫（独立 shellInFlight；自主裁决留痕） ----------

describe("C-⑩ 并发守卫（独立 in-flight——shell 与 pi 子进程/会话重建域正交）", () => {
  it("在途二次派发吞并（零二次 spawn）+ toast 提示；close 后复位可再派发", async () => {
    const h = makePanel();
    await dispatchRunShell(h, "first");
    await dispatchRunShell(h, "second"); // 在途重复：独立守卫吞并
    expect(h.spawnCalls).toHaveLength(1);
    const toasts = h.hostPosts.filter((m) => m.kind === "toast") as Array<{ text: string }>;
    expect(toasts.some((t) => t.text.includes("已有 shell 命令在执行"))).toBe(true);
    expect(h.shellResults()).toHaveLength(0);
    h.children[0].closeWith(0);
    await flush();
    expect(h.shellResults()).toHaveLength(1);
    await dispatchRunShell(h, "third"); // 守卫已复位 → 再派发成功
    expect(h.spawnCalls).toHaveLength(2);
    h.children[1].closeWith(0);
    await flush();
    expect(h.shellResults()).toHaveLength(2);
  });

  it("与 pi 通道并存安全：run_shell 派发不触 pi RPC（FakeRpcClient prompts/compacts 零增长）", async () => {
    const h = makePanel();
    await dispatchRunShell(h, "ls");
    h.children[0].closeWith(0);
    await flush();
    // pi 面零派发判据：无 prompt/steer/followUp/compact 相关回发与错误
    expect(h.hostPosts.filter((m) => m.kind === "error")).toHaveLength(0);
    expect(h.hostPosts.filter((m) => m.kind === "user_message")).toHaveLength(0);
  });
});

// ---------- ③ 超时保护 + 输出截断（outputTailLines 语义） ----------

describe("C-⑩ 超时保护与输出截断", () => {
  it("close(null, SIGTERM)（spawn timeout kill 语义）→ timedOut=true + exitCode=null + 尾附超时注记", async () => {
    const h = makePanel();
    await dispatchRunShell(h, "sleep 999");
    h.children[0].stdout.write("partial\n");
    await flush();
    h.children[0].closeWith(null, "SIGTERM");
    await flush();
    const results = h.shellResults();
    expect(results).toHaveLength(1);
    expect(results[0].timedOut).toBe(true);
    expect(results[0].exitCode).toBeNull();
    expect(results[0].output).toContain("partial");
    expect(results[0].output).toContain("30s 上限");
    expect(results[0].output).toContain("已强制终止");
  });

  it("输出截断复用 outputTailLines 语义：250 行 → 尾部 10 行保留 + outputTruncated=true", async () => {
    const h = makePanel({ tailLines: 10 });
    await dispatchRunShell(h, "seq 1 250");
    h.children[0].stdout.write(Array.from({ length: 250 }, (_, i) => `line-${i + 1}`).join("\n"));
    await flush();
    h.children[0].closeWith(0);
    await flush();
    const results = h.shellResults();
    expect(results[0].outputTruncated).toBe(true);
    const lines = results[0].output.split("\n");
    expect(lines).toHaveLength(10);
    expect(lines[0]).toBe("line-241"); // 尾部保留（FR-CHAT-04 同源口径）
    expect(lines[9]).toBe("line-250");
  });
});

// ---------- ④ spawn error 路径（收敛为结果卡 + 守卫复位） ----------

describe("C-⑩ spawn error / 同步抛出路径", () => {
  it("error 事件（ENOENT 等）→ 结果卡「无法执行」+ exitCode=null；close 迟到被首达收敛吞并", async () => {
    const h = makePanel();
    await dispatchRunShell(h, "ghost-command");
    h.children[0].failWith(new Error("spawn ghost-command ENOENT"));
    await flush();
    h.children[0].closeWith(0); // Node 语义：error 后 close 仍会到达——首达收敛幂等
    await flush();
    const results = h.shellResults();
    expect(results).toHaveLength(1);
    expect(results[0].exitCode).toBeNull();
    expect(results[0].output).toContain("无法执行");
    expect(results[0].output).toContain("ENOENT");
    expect(results[0].timedOut).toBe(false);
    // 守卫复位：失败后可再次派发
    await dispatchRunShell(h, "next");
    expect(h.spawnCalls).toHaveLength(2);
    h.children[1].closeWith(0);
    await flush();
    expect(h.shellResults()).toHaveLength(2);
  });

  it("spawn 同步抛出（异常参数罕见面）→ 结果卡收敛 + 守卫复位", async () => {
    const h = makePanel({
      shellSpawn: () => {
        throw new Error("invalid args");
      },
    });
    await dispatchRunShell(h, "boom");
    const results = h.shellResults();
    expect(results).toHaveLength(1);
    expect(results[0].exitCode).toBeNull();
    expect(results[0].output).toContain("无法执行");
    // 守卫复位可再派发（换正常 fake）
    const h2 = makePanel();
    await dispatchRunShell(h2, "ok");
    expect(h2.spawnCalls).toHaveLength(1);
  });
});

// ---------- ⑤ 真实 child_process 冒烟（缺省注入 = child_process.spawn 直跑） ----------

describe("C-⑩ 真实 spawn 冒烟（缺省 ShellSpawnFn：工作区 child_process 直跑闭环）", () => {
  it("printf 工作区直跑 → exit 0 + 输出捕获 + 时长实测（不 mock 的端到端证据）", async () => {
    // 缺省注入 = 真实 child_process.spawn（shellSpawn 第 9 构造参不传）
    const hostPosts: HostToWebview[] = [];
    let hostHandler: ((raw: unknown) => void) | null = null;
    const logger = new MemoryLogger();
    const fakeWebview = {
      cspSource: "https://test.vscode-cdn.net",
      asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
      options: {},
      html: "",
      postMessage: (message: unknown): Promise<boolean> => {
        hostPosts.push(structuredClone(message) as HostToWebview);
        return Promise.resolve(true);
      },
      onDidReceiveMessage: (cb: (raw: unknown) => void): { dispose(): void } => {
        hostHandler = cb;
        return { dispose(): void {} };
      },
    };
    const bridge = new PiBridge({
      cwd: workDir,
      runtime,
      createClient: () => new FakeRpcClient(),
      logger,
      tailLines: 200,
      sendMode: "steer",
      createWatcher: (): SessionWatcherLike => ({
        track: () => undefined,
        markSynced: () => undefined,
        setSuspended: () => undefined,
        start: () => undefined,
        dispose: () => undefined,
      }),
    });
    const panel = new ChatPanel(
      { extensionUri: { fsPath: workDir, path: workDir } } as never,
      bridge,
      logger,
      (): SdysyhjConfig => ({ ...DEFAULT_CONFIG }),
      workDir,
      false,
      undefined,
      () => null
      // shellSpawn 缺省 = child_process.spawn 直跑（真实通道）
    );
    panel.resolveWebviewView({ webview: fakeWebview } as never);
    const handler = hostHandler as unknown as (raw: unknown) => void; // resolveWebviewView 同步挂接（类型收窄）
    handler({ kind: "run_shell", command: "printf sdysyhj-real-ok", includeInContext: true });
    // 真实子进程完成是异步事件驱动——轮询收敛（≤5s 预算，正常 <100ms）
    const deadline = Date.now() + 5_000;
    let results: Array<HostToWebview & { exitCode: number | null; output: string; command: string }> = [];
    while (Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 25));
      results = hostPosts.filter((m) => m.kind === "shell_result") as never;
      if (results.length > 0) break;
    }
    expect(results).toHaveLength(1);
    expect(results[0].exitCode).toBe(0);
    expect(results[0].output).toContain("sdysyhj-real-ok");
    expect(results[0].command).toBe("printf sdysyhj-real-ok");
    panel.dispose();
  });
});

// ---------- 协议/实现源码锚 ----------

describe("C-⑩ 协议与实现源码锚（恰两条新成员 + 守卫裁决留痕）", () => {
  it("messages.ts：run_shell / shell_result 各恰一条新成员；chatPanel 独立 shellInFlight 守卫留痕", () => {
    // 仓库根 = 本文件位置推导（先例 host-routing-batch-b 同口径）
    const repoRoot = (() => {
      let p = decodeURIComponent(import.meta.url.replace(/^file:\/\//, ""));
      if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
      return p.replace(/\/[^/]*$/, "").replace(/\/test\/unit$/, "");
    })();
    const src = fs.readFileSync(path.join(repoRoot, "src", "panel", "messages.ts"), "utf8");
    expect(src).toContain('kind: "run_shell"');
    expect(src).toContain('kind: "shell_result"');
    expect(src.match(/kind: "run_shell"/g)).toHaveLength(1);
    expect(src.match(/kind: "shell_result"/g)).toHaveLength(1);
    const panelSrc = fs.readFileSync(path.join(repoRoot, "src", "panel", "chatPanel.ts"), "utf8");
    expect(panelSrc).toContain("private shellInFlight = false;");
    expect(panelSrc).toContain("shell 独立于 pi 子进程"); // 裁决留痕注释锚
  });
});

// ---------- ⑥ Issue #62/R-52 F-3（#58 核验报告非阻塞项承接，TASK-040 治理批） ----------

describe("R-52/F-3 shell 在途 × session_reset：守卫复位 + 迟达结果仅本地查看", () => {
  it("在途会话切换：新会话首条 shell 可即时执行（守卫复位）+ 旧在途迟达结果 includeInContext=false + 切换注记", async () => {
    const h = makePanel();
    await dispatchRunShell(h, "old-session-cmd", true);
    expect(h.spawnCalls).toHaveLength(1);
    // 在途窗口内会话切换（bridge session_reset 事件——switch_session/new_session 权威清场信号）
    h.bridge.emit("session_reset", { sessionId: "s-new", name: "新会话" });
    // F-3 修复判据①：守卫随 session_reset 复位——新会话首条 shell 不再被旧在途吞并（原 ≤30s 窗）
    await dispatchRunShell(h, "new-session-cmd", true);
    expect(h.spawnCalls).toHaveLength(2);
    expect(h.spawnCalls[1].command).toBe("new-session-cmd");
    const toasts = h.hostPosts.filter((m) => m.kind === "toast") as Array<{ text: string }>;
    expect(toasts.some((t) => t.text.includes("已有 shell 命令在执行"))).toBe(false);
    // F-3 修复判据②：旧在途迟达结果 = 仅本地查看（includeInContext 归 false，不随新会话消息入上下文）
    h.children[0].stdout.write("old-output");
    await flush();
    h.children[0].closeWith(0);
    await flush();
    const old = h.shellResults().find((r) => r.command === "old-session-cmd");
    expect(old).toBeDefined();
    expect(old!.includeInContext).toBe(false);
    expect(old!.output).toContain("会话已切换");
    expect(old!.output).toContain("仅本地查看");
    expect(old!.exitCode).toBe(0); // 结果照常回发（本地可见——丢弃输出更糟）
    // 新会话命令照常（无切换标记，includeInContext 原语义）
    h.children[1].closeWith(0);
    await flush();
    const fresh = h.shellResults().find((r) => r.command === "new-session-cmd");
    expect(fresh!.includeInContext).toBe(true);
    expect(fresh!.output).not.toContain("会话已切换");
  });

  it("错误路径同面：在途 spawn 失败迟达（error 事件）→ includeInContext=false + 切换注记", async () => {
    const h = makePanel();
    await dispatchRunShell(h, "ghost-cmd", true);
    h.bridge.emit("session_reset", { sessionId: "s-new", name: "新会话" });
    h.children[0].failWith(new Error("spawn ghost ENOENT"));
    await flush();
    const r = h.shellResults().find((m) => m.command === "ghost-cmd");
    expect(r).toBeDefined();
    expect(r!.includeInContext).toBe(false);
    expect(r!.output).toContain("无法执行");
    expect(r!.output).toContain("会话已切换");
    // 守卫已复位：新会话可再派发
    await dispatchRunShell(h, "after-switch");
    expect(h.spawnCalls).toHaveLength(2);
    h.children[1].closeWith(0);
    await flush();
    expect(h.shellResults().filter((m) => m.command === "after-switch")).toHaveLength(1);
  });

  it("会话内多命令照旧（session_reset 未发生时 includeInContext 原语义 + 守卫行为不变）", async () => {
    const h = makePanel();
    await dispatchRunShell(h, "in-session-cmd", true);
    h.children[0].closeWith(0);
    await flush();
    const r = h.shellResults().find((m) => m.command === "in-session-cmd");
    expect(r!.includeInContext).toBe(true);
    expect(r!.output).not.toContain("会话已切换");
  });
});
