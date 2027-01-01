// ChatPanel 桥池装配面单测（Issue #200 架构 A 阶段一·批 P7 / TASK-095）：
//   覆盖池形态 ChatPanel（构造传 BridgePool）三面：
//   ① 池内切换零 RPC：routeSwitchSession 池命中 → 指针换向 + 权威快照合成回推
//      （session_reset + history_loaded + model_info + run_state + usage_info），零 switch_session RPC；
//   ② 池外冷启：池不命中 → createBridge 冷启入池（--session 目标）；
//   ③ 非活动事件静默：onPoolBridgeEvent(active=false) 零 postMessage 推送（后台 run
//      事件流入池但不进 webview——验收 ③「事件流入池但不推 webview」）；
//   ⑥ 向下兼容：单 PiBridge 构造路径（池零介入）行为与既有面板域一致
//      （switch_session 走 bridge.switchSession 既有 RPC 通道）。
// 批 P14 增补（Issue #219 / TASK-107）：新建会话池路径分流（newSessionWithDefaultModel
//   池形态改走 pool.newSession——createBridge({}) 起新实例 + 指针换向；旧活动实例转非
//   活动后台继续，非活动活动快照可见其进行态；单实例形态 new_session 原路径零变化）。
// 依据：需求基线 = Issue #200/#219 正文；mock = FakeRpcClient（宿主侧 fake 注入缝——外部契约
// 锚点见 fake-rpc-client.ts 文件头）；FakeRpcClient 多实例 = createClient 工厂逐 spawn
// 新实例（池多实例夹具面——任务单 §2）。

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import { PiBridge, type BridgeEvent, type SessionWatcherLike } from "../../src/bridge/piBridge";
import { BridgePool } from "../../src/bridge/bridgePool";
import type { ResolvedRuntime } from "../../src/bridge/rpcTransport";
import type { HostToWebview } from "../../src/panel/messages";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";
import { FakeRpcClient } from "../helpers/fake-rpc-client";

const runtime: ResolvedRuntime = { source: "bundled", command: "node", baseArgs: ["/tmp/cli.js"], detail: "test" };
let workDir: string;

const fakeWatcher = (): SessionWatcherLike => ({
  track: () => undefined,
  markSynced: () => undefined,
  setSuspended: () => undefined,
  start: () => undefined,
  dispose: () => undefined,
});

const flush = async () => {
  await new Promise((r) => setImmediate(r));
  await new Promise((r) => setTimeout(r, 10));
};

interface PanelHarness {
  panel: ChatPanel;
  hostPosts: HostToWebview[];
  dispatch(raw: unknown): Promise<void>;
}

function makeWebviewStub(hostPosts: HostToWebview[]): {
  webview: unknown;
  handler(): (raw: unknown) => void;
} {
  let hostHandler: ((raw: unknown) => void) | null = null;
  const webview = {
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
  return { webview, handler: () => hostHandler as (raw: unknown) => void };
}

function mountPanel(bridge: PiBridge | BridgePool): PanelHarness {
  const hostPosts: HostToWebview[] = [];
  const { webview, handler } = makeWebviewStub(hostPosts);
  const panel = new ChatPanel(
    { extensionUri: { fsPath: workDir, path: workDir } } as never,
    bridge,
    new MemoryLogger(),
    (): SdysyhjConfig => ({ ...DEFAULT_CONFIG }),
    workDir,
    false,
    undefined,
    () => null
  );
  panel.resolveWebviewView({ webview: webview as never } as never);
  return {
    panel,
    hostPosts,
    dispatch: async (raw) => {
      handler()?.(raw);
      await flush();
    },
  };
}

describe("Issue #200 ⑥：向下兼容（单 PiBridge 构造路径——池零介入）", () => {
  let panel: PanelHarness;
  let fake: FakeRpcClient;
  let bridge: PiBridge;

  beforeAll(async () => {
    workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-poolpanel-"));
    fake = new FakeRpcClient();
    bridge = new PiBridge({
      cwd: workDir,
      runtime,
      createClient: () => fake,
      logger: new MemoryLogger(),
      tailLines: 200,
      sendMode: "steer",
      createWatcher: () => fakeWatcher(),
    });
    await bridge.start();
    panel = mountPanel(bridge);
    await panel.dispatch({ kind: "ready" });
  });

  afterAll(async () => {
    await bridge.dispose();
    panel.panel.dispose();
    fs.rmSync(workDir, { recursive: true, force: true });
  });

  it("单实例 switch_session → 既有 bridge.switchSession RPC 通道（池路由零介入）", async () => {
    panel.hostPosts.length = 0;
    fake.switchSessions.length = 0;
    await panel.dispatch({ kind: "switch_session", sessionPath: "/tmp/x.jsonl" });
    expect(fake.switchSessions).toEqual(["/tmp/x.jsonl"]); // 既有 RPC 通道在位（行为零变化）
    // 事件转发既有路径：switchSession 后 session_reset/history_loaded 经桥事件回推
    const kinds = panel.hostPosts.map((m) => m.kind);
    expect(kinds).toContain("session_reset");
    expect(kinds).toContain("history_loaded");
  });

  it("批 P14（#219 验收③）：单实例形态 new_session 原路径零变化——requireBridge().newSession RPC + 运行中 safeAbort 先止当前 run（池分流零介入）", async () => {
    // 运行中新建（单实例语义：safeAbort 先杀当前 run 再同进程建新会话——零变化守护）
    await bridge.sendPrompt("single-instance-run");
    fake.emit({ type: "agent_start" });
    expect(bridge.getRunState()).toBe("streaming");
    fake.newSessions = 0;
    fake.aborts = 0;
    await panel.dispatch({ kind: "new_session" });
    expect(fake.newSessions).toBe(1); // 既有 newSession RPC 通道在位（池路径零介入）
    expect(fake.aborts).toBeGreaterThanOrEqual(1); // safeAbort 先止当前 run（单实例原路径保持）
    const kinds = panel.hostPosts.map((m) => m.kind);
    expect(kinds).toContain("session_reset"); // 既有视图重建事件链（桥事件转发原路径）
  });
});

describe("Issue #200 ①②③：池形态 ChatPanel（routeSwitchSession + 非活动事件静默）", () => {
  let panel: PanelHarness;
  let fakes: FakeRpcClient[];
  let bridges: PiBridge[];
  let pool: BridgePool;
  let activeEvents: BridgeEvent[];

  beforeAll(async () => {
    workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-poolpanel2-"));
    fakes = [];
    bridges = [];
    activeEvents = [];
    let nextSessionFile: string | null = null;
    pool = new BridgePool({
      createBridge: (args) => {
        if (args.resumeSessionPath) nextSessionFile = args.resumeSessionPath;
        const bridge = new PiBridge({
          cwd: workDir,
          runtime,
          createClient: () => {
            const fake = new FakeRpcClient();
            if (nextSessionFile) {
              fake.state.sessionFile = nextSessionFile;
              fake.state.sessionId = (nextSessionFile.split(/[\\/]/).pop() ?? "unknown").replace(/\.jsonl$/, "");
            }
            fakes.push(fake);
            return fake;
          },
          logger: new MemoryLogger(),
          tailLines: 200,
          sendMode: "steer",
          createWatcher: () => fakeWatcher(),
        });
        bridges.push(bridge);
        return bridge;
      },
      onActiveChange: () => undefined,
      onBridgeEvent: (event) => activeEvents.push(event),
      logger: new MemoryLogger(),
    });
    await pool.activateInitial();
    panel = mountPanel(pool);
    await panel.dispatch({ kind: "ready" });
  });

  afterAll(async () => {
    await pool.dispose();
    panel.panel.dispose();
    fs.rmSync(workDir, { recursive: true, force: true });
  });

  it("② 池外冷启：switch_session 池不命中 → 冷启实例入池 + 快照回推（验收 ②）", async () => {
    panel.hostPosts.length = 0;
    await panel.dispatch({ kind: "switch_session", sessionPath: "/tmp/pool-s1.jsonl" });
    // 池外冷启：新实例 spawn（fakes 增长），零 switch_session RPC（--session 即目标）
    expect(fakes.length).toBe(2);
    expect(fakes[1]!.switchSessions).toEqual([]);
    expect(pool.has("pool-s1")).toBe(true);
    // 快照合成回推（冷启后同 ready 重建面）
    const kinds = panel.hostPosts.map((m) => m.kind);
    expect(kinds).toContain("session_reset");
    expect(kinds).toContain("history_loaded");
    expect(kinds).toContain("model_info");
    expect(kinds).toContain("run_state");
  });

  it("① 池内切换零 RPC：再切池内会话 → 零 RPC + 指针换向 + 快照回推", async () => {
    // 先再冷启一个会话（池内 3 实例：占位/s1/s2）
    await panel.dispatch({ kind: "switch_session", sessionPath: "/tmp/pool-s2.jsonl" });
    const rpcBefore = fakes.map((f) => ({ switch: f.switchSessions.length, prompt: f.prompts.length, state: f.getStates }));
    panel.hostPosts.length = 0;

    // 池内切回 s1（零 RPC——指针换向）
    await panel.dispatch({ kind: "switch_session", sessionPath: "/tmp/pool-s1.jsonl" });
    const rpcAfter = fakes.map((f) => ({ switch: f.switchSessions.length, prompt: f.prompts.length, state: f.getStates }));
    expect(rpcAfter).toEqual(rpcBefore); // 全实例全命令面零 RPC（验收 ①）
    expect(pool.activeSessionId).toBe("pool-s1");
    // 快照合成回推：webview 视图重建面（五消息族）
    const kinds = panel.hostPosts.map((m) => m.kind);
    expect(kinds).toContain("session_reset");
    expect(kinds).toContain("history_loaded");
    expect(kinds).toContain("model_info");
    expect(kinds).toContain("run_state");
    expect(kinds).toContain("usage_info");
    // session_reset 载荷 = 池主键（sessionId 与会话文件名同源）
    const reset = panel.hostPosts.find((m) => m.kind === "session_reset") as { sessionId: string } | undefined;
    expect(reset?.sessionId).toBe("pool-s1");
  });

  it("③ 非活动事件静默：onPoolBridgeEvent(active=false) 零 postMessage（后台 run 不推 webview）", async () => {
    // s2 为非活动实例（当前活动 = s1）——注入池事件回调面（active=false）断言零推送
    const postsBefore = panel.hostPosts.length;
    const bgEvent: BridgeEvent = { kind: "toast", text: "后台实例事件" };
    panel.panel.onPoolBridgeEvent(bgEvent, false);
    expect(panel.hostPosts.length).toBe(postsBefore); // 非活动静默（零推送）
    // 活动判据 true 时照常转发
    panel.panel.onPoolBridgeEvent(bgEvent, true);
    expect(panel.hostPosts.length).toBe(postsBefore + 1);
    const last = panel.hostPosts[panel.hostPosts.length - 1] as { kind: string; text: string };
    expect(last.kind).toBe("toast");
    expect(last.text).toBe("后台实例事件");
  });
});

// ---------- 批 P14（Issue #219 / TASK-107）：新建会话池路径分流 ----------

describe("Issue #219：池形态新建会话池路径分流（newSessionWithDefaultModel）", () => {
  let panel: PanelHarness;
  let fakes: FakeRpcClient[];
  let pool: BridgePool;
  let freshSeq = 0;

  beforeAll(async () => {
    workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-p14-newsession-"));
    fakes = [];
    freshSeq = 0;
    let nextSessionFile: string | null = null;
    pool = new BridgePool({
      createBridge: (args) => {
        if (args.resumeSessionPath) {
          nextSessionFile = args.resumeSessionPath;
        } else {
          // #219 池路径新建会话 = 全新会话（零 --session 续接——fake 状态零残留）；
          // 新会话号 = new-sess-{n}（freshSeq 递增——主键承接判据）
          nextSessionFile = null;
          freshSeq += 1;
        }
        const bridge = new PiBridge({
          cwd: workDir,
          runtime,
          createClient: () => {
            const fake = new FakeRpcClient();
            if (nextSessionFile) {
              fake.state.sessionFile = nextSessionFile;
              fake.state.sessionId = (nextSessionFile.split(/[\\/]/).pop() ?? "unknown").replace(/\.jsonl$/, "");
            } else if (!args.resumeSessionPath) {
              fake.state.sessionId = `new-sess-${freshSeq}`;
            }
            fakes.push(fake);
            return fake;
          },
          logger: new MemoryLogger(),
          tailLines: 200,
          sendMode: "steer",
          createWatcher: () => fakeWatcher(),
        });
        return bridge;
      },
      onActiveChange: () => undefined,
      onBridgeEvent: (event, source) => panel?.panel.onPoolBridgeEvent(event, source.active),
      logger: new MemoryLogger(),
    });
    await pool.activateInitial();
    panel = mountPanel(pool);
    await panel.dispatch({ kind: "ready" });
  });

  afterAll(async () => {
    await pool.dispose();
    panel.panel.dispose();
    fs.rmSync(workDir, { recursive: true, force: true });
  });

  it("复现场景（#219 验收①）：运行中新建会话 → 旧会话 run 不中断（零 abort + 非活动快照可见进行态）+ 新会话即刻可用（新实例 + 五消息族回推）", async () => {
    // 冷启会话 A 并起 run（运行中）
    await panel.dispatch({ kind: "switch_session", sessionPath: "/tmp/p14-a.jsonl" });
    const fakeA = fakes[fakes.length - 1]!;
    await pool.getBridge("p14-a")!.sendPrompt("A-run");
    fakeA.emit({ type: "agent_start" });
    expect(pool.getBridge("p14-a")!.getRunState()).toBe("streaming");
    panel.hostPosts.length = 0;

    // 运行中新建会话（webview「新建会话」钮与命令面板两入口单源）
    await panel.dispatch({ kind: "new_session" });

    // 旧会话 run 不中断：零 abort RPC + 旧实例池内存活（非活动）+ run 仍在跑
    expect(fakeA.aborts).toBe(0); // 【红先断言】现状 = safeAbort 先杀 run（aborts ≥ 1）
    expect(pool.has("p14-a")).toBe(true);
    expect(pool.getBridge("p14-a")!.getRunState()).toBe("streaming");
    // 全实例零 newSession RPC（池路径非 RPC 重建——不复用活动桥 newSession+safeAbort）
    for (const f of fakes) expect(f.newSessions).toBe(0);
    // 新会话即刻可用：新实例入池（fakes 增长）+ 活动指针换向 + 新会话号主键
    expect(fakes.length).toBe(3); // 初始 + A + 新实例
    const newBridge = pool.activeBridge!;
    expect(newBridge).not.toBe(pool.getBridge("p14-a"));
    expect(pool.activeSessionId).toBe("new-sess-2"); // 主键 = 新会话号（freshSeq 续接初始实例后的第 2 个全新实例）
    // 快照回推：冷启后同源五消息族（视图重建——新会话即刻可用面）
    const kinds = panel.hostPosts.map((m) => m.kind);
    for (const k of ["session_reset", "model_info", "usage_info", "run_state", "history_loaded"]) {
      expect(kinds).toContain(k);
    }
    const reset = panel.hostPosts.find((m) => m.kind === "session_reset") as { sessionId: string } | undefined;
    expect(reset?.sessionId).toBe("new-sess-2"); // 快照携新会话号
    // 非活动活动快照可见旧会话进行态（#201 承接：state=streaming 入帧）
    const act = panel.hostPosts.find((m) => m.kind === "session_activity") as
      | { sessions: Array<{ sessionId: string; state: string }> }
      | undefined;
    expect(act).toBeTruthy();
    expect(act!.sessions.some((s) => s.sessionId === "p14-a" && s.state === "streaming")).toBe(true);
    // 会话列表刷新（旧路径经 session_reset 事件面——池路径面板直接承接）+ toast 同文案
    expect(kinds).toContain("sessions_list");
    expect(kinds).toContain("toast");

    // 旧 run 后台继续至自然结束：settled 后非活动快照收敛 idle（事件驱动重算——取末帧）
    panel.hostPosts.length = 0;
    fakeA.emit({
      type: "message_end",
      message: { role: "assistant", content: [{ type: "text", text: "A-final" }], stopReason: "stop", timestamp: 1 },
    });
    fakeA.emit({ type: "agent_settled", aborted: false });
    await flush();
    expect(pool.getBridge("p14-a")!.getRunState()).toBe("idle");
    const actFrames = panel.hostPosts.filter((m) => m.kind === "session_activity") as Array<
      { sessions: Array<{ sessionId: string; state: string }> }
    >;
    expect(actFrames.length).toBeGreaterThan(0); // 非活动事件驱动快照重算在位
    const actAfter = actFrames[actFrames.length - 1]!; // 末帧（settled 后权威态）
    expect(actAfter.sessions.some((s) => s.sessionId === "p14-a" && s.state === "idle")).toBe(true);
  });

  it("旧实例后台事件零消息帧串扰（非活动静默面保持）：新建后旧实例流式事件仅入聚合快照，零消息流转发", async () => {
    // 新建后的旧实例（p14-a，非活动）再起一个 run：消息流零转发（非活动静默门控不因新建分流破坏）
    const fakeA = fakes[1]!;
    const postsBefore = panel.hostPosts.length;
    const streamKinds = (posts: HostToWebview[]): number =>
      posts.filter((m) => m.kind === "message_final" || m.kind === "stream_start" || m.kind === "text_delta").length;
    const streamKindsBefore = streamKinds(panel.hostPosts);
    await pool.getBridge("p14-a")!.sendPrompt("A-second-run");
    fakeA.emit({ type: "agent_start" });
    fakeA.emit({ type: "message_start", message: { role: "assistant", content: [], stopReason: "pending" } });
    await flush();
    expect(streamKinds(panel.hostPosts)).toBe(streamKindsBefore); // 零消息帧转发（非活动静默）
    // 池事件回调透传在位（active:false 门控到达面板）
    expect(panel.hostPosts.length).toBeGreaterThan(postsBefore); // 聚合快照帧推送（运行态入帧）
    fakeA.emit({ type: "agent_settled", aborted: false });
    await flush();
  });
});
