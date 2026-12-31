// ChatPanel 协议路由层单测（Issue #201 架构 A 阶段二·批 P8 / TASK-096）：
//   ① 双实例并行 run 互不串扰（验收 ①）：两会话事件流各归各分区——活动会话 A 消息帧
//      携路由字段 sessionId=A（流式/终稿/用户帧族全量断言）；非活动会话 B 事件零消息帧
//      （B 的私有增量/终稿不进 A 的消息流——「不推全量消息流」带宽纪律）；
//   ② 对非活动会话发起动作（验收 ②）：prompt/abort/set_model/request_compact/refresh_session
//      动作消息带 sessionId=B → 池内 B 实例收到（A 零串扰）；
//   ③ 非活动事件聚合：session_activity 全量替换快照帧（state/messageCount 自池内实例
//      权威内存快照读）+ 帧内容零变化零推送（去重）+ 活动会话不入帧；
//   ④ 向下兼容：sessionId 缺省 → 活动实例；池内未命中 → 活动实例回退（陈旧引用兑底）；
//      单实例形态（池零介入）桥事件载荷零变化（旧消息零破坏字面锚）+ 动作路由零效果。
// 红先义务留痕：①② 两判据先于实现写跑红（输出留痕任务单 §2——分步实现形态），③ 同批
// 红（聚合面未实现）、④ 兼容判据实现前后均绿（回归守卫非红先对象）。
// 依据：需求基线 = Issue #201 正文（四点方案/四验收）；mock = FakeRpcClient（宿主侧 fake
// 注入缝——外部契约锚点见 fake-rpc-client.ts 文件头）；池事件流入 = 池 onBridgeEvent →
// panel.onPoolBridgeEvent（extension.ts 装配同构——active 判据由池在事件到达时点取值）。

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

/** 池形态路由 harness：池 + 面板 + 事件流入接线（extension.ts 装配同构）。 */
interface RoutingHarness {
  pool: BridgePool;
  panel: PanelHarness;
  fakes: FakeRpcClient[];
  bridges: PiBridge[];
  events: Array<{ event: BridgeEvent; source: { sessionId: string; active: boolean } }>;
}

const spathA = "/tmp/sdysyhj-p8/sess-a.jsonl";
const spathB = "/tmp/sdysyhj-p8/sess-b.jsonl";
const ID_A = "sess-a";
const ID_B = "sess-b";

async function makeRoutingHarness(): Promise<RoutingHarness> {
  const fakes: FakeRpcClient[] = [];
  const bridges: PiBridge[] = [];
  const events: RoutingHarness["events"] = [];
  let panelRef: ChatPanel | null = null;
  let nextSessionFile: string | null = null;
  const pool = new BridgePool({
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
    // 池事件流入面（extension.ts 装配同构）：面板经 onPoolBridgeEvent 接收 + 按 active 判据分派
    onBridgeEvent: (event, source) => {
      events.push({ event, source });
      panelRef?.onPoolBridgeEvent(event, source.active);
    },
    logger: new MemoryLogger(),
  });
  await pool.activateInitial();
  const panel = mountPanel(pool);
  panelRef = panel.panel;
  await panel.dispatch({ kind: "ready" });
  // 池装配：冷启 A → 冷启 B → 池内切回 A（终态：A 活动；B 与占位实例非活动）
  await panel.dispatch({ kind: "switch_session", sessionPath: spathA });
  await panel.dispatch({ kind: "switch_session", sessionPath: spathB });
  await panel.dispatch({ kind: "switch_session", sessionPath: spathA });
  return { pool, panel, fakes, bridges, events };
}

/** 池内某会话实例（getBridge 既有只读面——路由目标解析单源）。 */
const bridgeOf = (h: RoutingHarness, sessionId: string): PiBridge => {
  const bridge = h.pool.getBridge(sessionId);
  if (!bridge) throw new Error(`池内无会话 ${sessionId}`);
  return bridge;
};

/** 池内某会话实例的 fake（spawn 序 = 池内实例序）。 */
const fakeOf = (h: RoutingHarness, sessionId: string): FakeRpcClient => {
  const idx = h.bridges.indexOf(bridgeOf(h, sessionId));
  const fake = h.fakes[idx];
  if (!fake) throw new Error(`无 fake：${sessionId}`);
  return fake;
};

describe("Issue #201 ①②：池形态协议路由（消息分区 + 非活动动作路由）", () => {
  let h: RoutingHarness;

  beforeAll(async () => {
    workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-p8route-"));
    h = await makeRoutingHarness();
  });

  afterAll(async () => {
    await h.pool.dispose();
    h.panel.panel.dispose();
    fs.rmSync(workDir, { recursive: true, force: true });
  });

  it("验收 ①：双实例并行 run 互不串扰——A（活动）消息帧携路由字段 sessionId=A；B（非活动）事件零消息帧", async () => {
    h.panel.hostPosts.length = 0;
    // B（非活动）后台 run：完整事件链流入池（active=false 判据面）
    const bridgeB = bridgeOf(h, ID_B);
    const fakeB = fakeOf(h, ID_B);
    await bridgeB.sendPrompt("b-background-run");
    fakeB.emit({ type: "agent_start" });
    fakeB.emit({ type: "message_start", message: { role: "assistant", content: [], stopReason: "pending" } });
    fakeB.emit({
      type: "message_update",
      usage: undefined,
      assistantMessageEvent: { type: "text_delta", contentIndex: 0, delta: "B 的私有增量文本" },
    });
    fakeB.emit({
      type: "message_end",
      message: { role: "assistant", content: [{ type: "text", text: "B 的终稿" }], stopReason: "stop", timestamp: 1 },
    });
    fakeB.emit({ type: "agent_settled", aborted: false });
    await flush();
    // A（活动）run：事件直达 webview
    const bridgeA = bridgeOf(h, ID_A);
    const fakeA = fakeOf(h, ID_A);
    await bridgeA.sendPrompt("a-active-run");
    fakeA.emit({ type: "agent_start" });
    fakeA.emit({ type: "message_start", message: { role: "assistant", content: [], stopReason: "pending" } });
    fakeA.emit({
      type: "message_update",
      usage: undefined,
      assistantMessageEvent: { type: "text_delta", contentIndex: 0, delta: "A 的公开增量" },
    });
    fakeA.emit({
      type: "message_end",
      message: { role: "assistant", content: [{ type: "text", text: "A 的终稿" }], stopReason: "stop", timestamp: 1 },
    });
    fakeA.emit({ type: "agent_settled", aborted: false });
    await flush();

    // 互不串扰正面断言：B 的事件流零消息帧（私有增量/终稿不进 webview 消息流）
    expect(h.panel.hostPosts.some((m) => JSON.stringify(m).includes("B 的私有增量文本"))).toBe(false);
    expect(h.panel.hostPosts.some((m) => JSON.stringify(m).includes("B 的终稿"))).toBe(false);
    // A 消息分区断言：流式/终稿/用户帧族全部携路由字段 sessionId=A（零 B 帧混入）
    const messageFrames = h.panel.hostPosts.filter(
      (m) => m.kind === "user_message" || m.kind === "stream_start" || m.kind === "text_delta" || m.kind === "message_final"
    );
    expect(messageFrames.length).toBeGreaterThan(0);
    for (const frame of messageFrames) {
      expect((frame as { sessionId?: string }).sessionId, `消息帧 ${frame.kind} 应携路由字段 ${ID_A}`).toBe(ID_A);
    }
  });

  it("验收 ②：对非活动会话发起动作——prompt/abort/set_model/request_compact/refresh_session 带 sessionId=B → 池内 B 实例收到（A 零串扰）", async () => {
    const fakeA = fakeOf(h, ID_A);
    const fakeB = fakeOf(h, ID_B);
    fakeA.prompts.length = 0;
    fakeB.prompts.length = 0;
    fakeA.aborts = 0;
    fakeB.aborts = 0;
    fakeA.setModels.length = 0;
    fakeB.setModels.length = 0;
    fakeA.compacts = 0;
    fakeB.compacts = 0;
    const bStatesBefore = fakeB.getStates;

    // prompt → B（B 非活动：动作路由到池内 B 实例——「可对非活动会话发起动作」）
    await h.panel.dispatch({ kind: "prompt", text: "发给非活动会话 B 的消息", mode: "auto", sessionId: ID_B });
    expect(fakeB.prompts.map((p) => p.message)).toEqual(["发给非活动会话 B 的消息"]);
    expect(fakeA.prompts).toEqual([]);
    // set_model → B
    await h.panel.dispatch({ kind: "set_model", provider: "mock", modelId: "mock-beta", sessionId: ID_B });
    expect(fakeB.setModels).toEqual([{ provider: "mock", modelId: "mock-beta" }]);
    expect(fakeA.setModels).toEqual([]);
    // abort → B（B 处 starting 态——prompt 受理后运行窗口内，RPC abort 派发判据成立）
    await h.panel.dispatch({ kind: "abort", sessionId: ID_B });
    expect(fakeB.aborts).toBe(1);
    expect(fakeA.aborts).toBe(0);
    // request_compact → B
    await h.panel.dispatch({ kind: "request_compact", sessionId: ID_B });
    expect(fakeB.compacts).toBe(1);
    expect(fakeA.compacts).toBe(0);
    // refresh_session → B（reloadHistory → get_state/get_messages 派发在 B 实例）
    await h.panel.dispatch({ kind: "refresh_session", sessionId: ID_B });
    expect(fakeB.getStates).toBeGreaterThan(bStatesBefore);
    expect(fakeA.prompts).toEqual([]); // A 全程零串扰（终态复断言）
  });
});

describe("Issue #201 ③：非活动事件聚合为侧栏运行态快照（session_activity 帧）", () => {
  let h: RoutingHarness;

  beforeAll(async () => {
    workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-p8agg-"));
    h = await makeRoutingHarness();
  });

  afterAll(async () => {
    await h.pool.dispose();
    h.panel.panel.dispose();
    fs.rmSync(workDir, { recursive: true, force: true });
  });

  /** 全部 session_activity 帧（验收 ③ 判据载体）。 */
  const activityFrames = (): Array<{ sessions: Array<{ sessionId: string; state: string; messageCount: number }> }> =>
    h.panel.hostPosts.filter((m) => m.kind === "session_activity") as Array<{
      sessions: Array<{ sessionId: string; state: string; messageCount: number }>;
    }>;

  const bEntry = (frame: { sessions: Array<{ sessionId: string; state: string; messageCount: number }> }) =>
    frame.sessions.find((s) => s.sessionId === ID_B);

  it("非活动会话运行态变化 → 聚合快照帧逐态更新（state/messageCount 池内实例权威读）", async () => {
    h.panel.hostPosts.length = 0;
    const bridgeB = bridgeOf(h, ID_B);
    const fakeB = fakeOf(h, ID_B);
    // B idle → starting（sendPrompt：run_state starting + user_message 入账 → messageCount +1）
    await bridgeB.sendPrompt("b-agg-run");
    await flush();
    const afterStart = activityFrames().at(-1);
    expect(afterStart, "非活动事件到达即聚合帧").toBeTruthy();
    expect(bEntry(afterStart!)?.state).toBe("starting");
    // B streaming
    fakeB.emit({ type: "agent_start" });
    await flush();
    expect(bEntry(activityFrames().at(-1)!)?.state).toBe("streaming");
    // B 消息增长（message_end 终稿入 uiMessages → messageCount +1）
    fakeB.emit({ type: "message_start", message: { role: "assistant", content: [], stopReason: "pending" } });
    fakeB.emit({
      type: "message_end",
      message: { role: "assistant", content: [{ type: "text", text: "B 聚合轮终稿" }], stopReason: "stop", timestamp: 1 },
    });
    await flush();
    const afterFinal = activityFrames().at(-1)!;
    expect(bEntry(afterFinal)?.state).toBe("streaming");
    expect(bEntry(afterFinal)?.messageCount).toBe(2); // user prompt + assistant 终稿
    // B 收敛 idle
    fakeB.emit({ type: "agent_settled", aborted: false });
    await flush();
    expect(bEntry(activityFrames().at(-1)!)?.state).toBe("idle");
  });

  it("带宽纪律：帧内容零变化零推送（去重）+ B 消息流零转发 + 活动会话不入帧", async () => {
    h.panel.hostPosts.length = 0;
    const bridgeB = bridgeOf(h, ID_B);
    const fakeB = fakeOf(h, ID_B);
    // 态变化 → 新帧（去重对照基线）
    await bridgeB.sendPrompt("b-agg-run-2");
    await flush();
    const framesAfterChange = activityFrames();
    expect(framesAfterChange.length).toBeGreaterThan(0);
    // 活动会话 A 不入快照帧（其运行态经既有消息族直达）
    expect(framesAfterChange.at(-1)!.sessions.every((s) => s.sessionId !== ID_A)).toBe(true);
    expect(framesAfterChange.at(-1)!.sessions.some((s) => s.sessionId === ID_B)).toBe(true);
    // 聚合零变化事件（session_info_changed → session_name 桥事件流入，state/messageCount 不变）
    const framesBefore = activityFrames().length;
    fakeB.emit({ type: "session_info_changed", name: "B 改名" });
    await flush();
    expect(activityFrames().length).toBe(framesBefore); // 帧内容零变化 → 零推送（去重）
    // B 消息流零转发（聚合面不推全量消息流——① 判据的同域复锚）
    expect(h.panel.hostPosts.some((m) => m.kind === "text_delta" || m.kind === "message_final")).toBe(false);
  });
});

describe("Issue #201 ④：向下兼容（sessionId 缺省 = 活动会话；单实例形态零变化）", () => {
  let h: RoutingHarness;
  let single: { panel: PanelHarness; fake: FakeRpcClient; bridge: PiBridge };

  beforeAll(async () => {
    workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-p8compat-"));
    h = await makeRoutingHarness();
    // 单实例形态（TASK-095 ⑥ 向下兼容面）：直构造 PiBridge + 面板（池零介入）
    const fake = new FakeRpcClient();
    const bridge = new PiBridge({
      cwd: workDir,
      runtime,
      createClient: () => fake,
      logger: new MemoryLogger(),
      tailLines: 200,
      sendMode: "steer",
      createWatcher: () => fakeWatcher(),
    });
    await bridge.start();
    const panel = mountPanel(bridge);
    await panel.dispatch({ kind: "ready" });
    single = { panel, fake, bridge };
  });

  afterAll(async () => {
    await h.pool.dispose();
    h.panel.panel.dispose();
    await single.bridge.dispose();
    single.panel.panel.dispose();
    fs.rmSync(workDir, { recursive: true, force: true });
  });

  it("池形态：sessionId 缺省 → 活动实例（既有语义零变化）；池内未命中 → 活动实例回退（陈旧引用兑底）", async () => {
    const fakeA = fakeOf(h, ID_A);
    const fakeB = fakeOf(h, ID_B);
    fakeA.prompts.length = 0;
    fakeB.prompts.length = 0;
    // 缺省 = 活动会话（Issue 正文④：旧消息零破坏——不带 sessionId 的 prompt 语义不变）
    await h.panel.dispatch({ kind: "prompt", text: "缺省路由目标", mode: "auto" });
    expect(fakeA.prompts.map((p) => p.message)).toEqual(["缺省路由目标"]);
    expect(fakeB.prompts).toEqual([]);
    // 首轮收敛 idle 后再测回退路径（prompt 受理后 A 处 starting——settled 收敛防 steer 通道分流）
    fakeA.emit({ type: "agent_settled", aborted: false });
    await flush();
    fakeA.prompts.length = 0;
    // 池内未命中（陈旧/已驱逐引用）→ 回退活动实例（不静默丢动作）
    await h.panel.dispatch({ kind: "prompt", text: "陈旧引用回退", mode: "auto", sessionId: "sess-evicted-gone" });
    expect(fakeA.prompts.map((p) => p.message)).toEqual(["陈旧引用回退"]);
    expect(fakeB.prompts).toEqual([]);
  });

  it("单实例形态：动作消息带 sessionId 零路由效果（恒单桥）+ 桥事件载荷零变化（旧消息零破坏字面锚）", async () => {
    // 动作路由零效果：prompt 带 sessionId → 仍单桥收到（无池可路由）
    single.fake.prompts.length = 0;
    await single.panel.dispatch({ kind: "prompt", text: "单实例带路由字段", mode: "auto", sessionId: "whatever" });
    expect(single.fake.prompts.map((p) => p.message)).toEqual(["单实例带路由字段"]);
    // 桥事件载荷零变化：run_state 事件原样转发（零 sessionId 字段——deep equal 字面锚）
    single.panel.hostPosts.length = 0;
    single.fake.emit({ type: "agent_settled", aborted: false });
    await flush();
    const runStateFrames = single.panel.hostPosts.filter((m) => m.kind === "run_state");
    expect(runStateFrames.length).toBeGreaterThan(0);
    expect(runStateFrames[0]).toEqual({ kind: "run_state", state: "idle" }); // 零路由字段混入
  });
});
