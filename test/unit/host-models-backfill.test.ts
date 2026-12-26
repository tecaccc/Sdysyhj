// 批 M1（TASK-074）宿主面单测——Issue #130 模型列表空态自动补推 + Issue #132 行内 pin 宿主 case：
//   · #130-① request_models 请求内退避重试梯子（500/1500ms 两档；任一非空即回发；全空如实回空
//     不杜撰）——vi fake timers 时序判据（499/500 与 1499/1500 双沿锚定，测试侧字面量 P-18 口径）；
//   · #130-② ready 后一次性启动监视器：指数退避 750/1500/3000/5000/8000ms 五档（观察点 =
//     累计 750/2250/5250/10250/18250），观察到非空即补发 models_list 并停；
//   · #130-③ 监视器停止条件：已推过非空即停（防重复推送——request_models 已推非空后监视器
//     零 RPC 零推送）；梯子耗尽即收（恒空恰 5 轮）；ready 重发防双启。
//   · #132-④ set_model_pin 宿主 case：校验 → sdysyhj.pinnedModels Global 写入（vscode-stub
//     内存配置仓 __getTestConfigurationValue 断言）→ model_pin_result 回执（requestId 回携 +
//     ok + 更新后全量 pinnedModels）+ pushWebviewConfig 既有广播；非法载荷 ok:false 零写入。
// 链路口径：真实 ChatPanel.handleWebviewMessage（resolveWebviewView 挂接）× 桩 PiBridge
// （listModels 可编程序列）× fake webview postMessage 捕获——不加载 webview bundle。
// 判据解耦（P-18）：时序/批量判据全部测试侧字面量（500/1500/750/2250/5250/10250/18250/5），
// 不 import 实现侧 MODELS_* 常量（被测常量漂移即红——变异演练锚）。

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";
import { __getTestConfigurationValue, __setTestConfiguration } from "../helpers/vscode-stub";

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-host-backfill-"));
const hostPosts: unknown[] = [];
let hostHandler: ((raw: unknown) => void) | null = null;
let panel: ChatPanel | null = null;
/** 可编程 listModels 序列面（每测试自设；调用计数 = 重试梯/监视器梯判据基元）。 */
let listModelsImpl: () => Promise<unknown[]> = async () => [];
let listModelsCalls = 0;

/** 每测试全新面板（监视器防重推标志为面板生命周期态——跨用例残留即污染：#130 停止条件
 *  用例与 #130-① 非空短路用例互为前置污染源，实例隔离为确定性前提）。 */
function makePanel(): void {
  const fakeWebview = {
    cspSource: "https://test.vscode-cdn.net",
    asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
    options: {},
    html: "",
    postMessage: (message: unknown): Promise<boolean> => {
      hostPosts.push(structuredClone(message));
      return Promise.resolve(true);
    },
    onDidReceiveMessage: (cb: (raw: unknown) => void): { dispose(): void } => {
      hostHandler = cb;
      return { dispose(): void {} };
    },
  };
  const bridge = {
    onAny: (): (() => void) => () => {},
    getModelInfo: () => ({ model: "mock/alpha", thinkingLevel: "high", sessionName: "mock-session" }),
    getUsageInfo: () => ({ totalTokens: null, contextWindow: null }),
    getRunState: () => "idle",
    getUiMessages: () => [],
    listModels: async (): Promise<unknown[]> => {
      listModelsCalls++;
      return listModelsImpl();
    },
  } as unknown as PiBridge;
  panel = new ChatPanel(
    { extensionUri: { fsPath: workDir, path: workDir } } as never,
    bridge,
    new MemoryLogger(),
    (): SdysyhjConfig => ({ ...DEFAULT_CONFIG }),
    workDir,
    false,
    undefined,
    () => null
  );
  panel.resolveWebviewView({ webview: fakeWebview } as never);
}

beforeAll(() => {
  // 面板构造已收敛至 makePanel()（每测试实例隔离）；此处仅保留工作目录生命周期。
});

afterAll(() => {
  fs.rmSync(workDir, { recursive: true, force: true });
});

beforeEach(() => {
  hostPosts.length = 0;
  listModelsCalls = 0;
  listModelsImpl = async () => [];
  makePanel();
});

afterEach(() => {
  vi.useRealTimers();
  panel?.dispose();
  panel = null;
});

const dispatch = (raw: unknown): void => {
  hostHandler?.(raw);
};
const modelsListFrames = (): Array<{ models: unknown[] }> =>
  hostPosts.filter((m) => (m as { kind?: string }).kind === "models_list") as Array<{ models: unknown[] }>;
const pinResultFrames = (): Array<{ requestId: string; ok: boolean; pinnedModels?: string[] }> =>
  hostPosts.filter((m) => (m as { kind?: string }).kind === "model_pin_result") as Array<{
    requestId: string;
    ok: boolean;
    pinnedModels?: string[];
  }>;
const configFrames = (): Array<{ pinnedModels?: string[] }> =>
  hostPosts.filter((m) => (m as { kind?: string }).kind === "config") as Array<{ pinnedModels?: string[] }>;
const flush = async (): Promise<void> => {
  await new Promise((resolve) => setImmediate(resolve));
};
/** fake-timer 推进 + 微任务排空（监视器/重试梯的 async 续体为未 await 回调——advance 不追踪，
 *  三跳 microtask 排空兑底；净态复跑口径 #D-12 同族）。 */
const tick = async (ms: number): Promise<void> => {
  await vi.advanceTimersByTimeAsync(ms);
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
};

const NON_EMPTY = [{ id: "alpha", provider: "mock", name: "Mock Alpha" }];

describe("Issue #130 ① request_models 空结果退避重试梯子（500/1500ms 两档）", () => {
  it("首查非空 → 单帧即回（零重试零延迟）", async () => {
    vi.useFakeTimers();
    listModelsImpl = async () => NON_EMPTY;
    dispatch({ kind: "request_models" });
    await tick(0);
    expect(modelsListFrames()).toHaveLength(1);
    expect(modelsListFrames()[0].models).toHaveLength(1);
    expect(listModelsCalls).toBe(1); // 非空短路——重试梯零进入
  });

  it("空→空→非空：+500ms 第二查 / +1500ms 第三查，任一非空即回发（双沿时序锚）", async () => {
    vi.useFakeTimers();
    const seq: unknown[][] = [[], [], NON_EMPTY];
    let at = 0;
    listModelsImpl = async () => seq[Math.min(at++, seq.length - 1)];
    dispatch({ kind: "request_models" });
    await tick(0);
    expect(listModelsCalls).toBe(1); // 首查空 → 入梯
    expect(modelsListFrames()).toHaveLength(0); // 空档不回发（不杜撰空帧）
    await tick(499);
    expect(listModelsCalls).toBe(1); // 499ms：500ms 档未到——零重试
    await tick(1);
    expect(listModelsCalls).toBe(2); // 500ms 档到——第二查（仍空）
    expect(modelsListFrames()).toHaveLength(0);
    await tick(1499);
    expect(listModelsCalls).toBe(2); // 1499ms：1500ms 档未到
    await tick(1);
    expect(listModelsCalls).toBe(3); // 1500ms 档到——第三查非空
    await tick(0);
    expect(modelsListFrames()).toHaveLength(1); // 恰一帧回发（重试合并单帧，非逐查逐发）
    expect(modelsListFrames()[0].models).toHaveLength(1);
  });

  it("梯子耗尽仍空 → 如实回空 models_list（不杜撰不吞帧）", async () => {
    vi.useFakeTimers();
    listModelsImpl = async () => [];
    dispatch({ kind: "request_models" });
    await tick(2000);
    expect(listModelsCalls).toBe(3); // 首查 + 两档重试
    expect(modelsListFrames()).toHaveLength(1);
    expect(modelsListFrames()[0].models).toHaveLength(0); // 如实回空
  });
});

describe("Issue #130 ② ready 后一次性监视器（指数退避 750→8000ms 五档，非空即推即停）", () => {
  it("750ms 首档观察到非空 → 补发 models_list 即停（后续零轮询）", async () => {
    vi.useFakeTimers();
    listModelsImpl = async () => NON_EMPTY;
    dispatch({ kind: "ready" });
    await tick(749);
    expect(listModelsCalls).toBe(0); // 首档未到零 RPC
    expect(modelsListFrames()).toHaveLength(0);
    await tick(1);
    await tick(0);
    expect(listModelsCalls).toBe(1); // 750ms 首档轮询
    expect(modelsListFrames()).toHaveLength(1); // 非空补发（菜单未开同样送达——webview 侧缓存收敛）
    await tick(60000);
    expect(listModelsCalls).toBe(1); // 非空即停——后续档零轮询
    expect(modelsListFrames()).toHaveLength(1); // 防重复推送
  });

  it("恒空 → 梯子耗尽即收（恰 5 轮：750/2250/5250/10250/18250 累计观察点）", async () => {
    vi.useFakeTimers();
    listModelsImpl = async () => [];
    dispatch({ kind: "ready" });
    await tick(750);
    expect(listModelsCalls).toBe(1);
    await tick(1500);
    expect(listModelsCalls).toBe(2);
    await tick(3000);
    expect(listModelsCalls).toBe(3);
    await tick(5000);
    expect(listModelsCalls).toBe(4);
    await tick(8000);
    expect(listModelsCalls).toBe(5); // 五档耗尽
    await tick(60000);
    expect(listModelsCalls).toBe(5); // 一次性任务收尾——不再轮询
    expect(modelsListFrames()).toHaveLength(0); // 恒空零推送（不杜撰）
  });

  it("防重复推送：request_models 已推非空 → 监视器零 RPC 零补推", async () => {
    vi.useFakeTimers();
    listModelsImpl = async () => NON_EMPTY;
    dispatch({ kind: "ready" }); // 监视器入梯（750ms 首档）
    dispatch({ kind: "request_models" }); // 用户开菜单：非空即推
    await tick(2000);
    expect(modelsListFrames()).toHaveLength(1); // 恰 request_models 一帧
    expect(listModelsCalls).toBe(1); // 监视器首档判「已推过非空」即停——零追加 RPC
    await tick(60000);
    expect(listModelsCalls).toBe(1);
    expect(modelsListFrames()).toHaveLength(1);
  });

  it("ready 重发防双启（单梯单链）", async () => {
    vi.useFakeTimers();
    listModelsImpl = async () => [];
    dispatch({ kind: "ready" });
    dispatch({ kind: "ready" }); // webview 重发 ready（retainContextWhenHidden 下重挂场景）
    await tick(60000);
    expect(listModelsCalls).toBe(5); // 双 ready 单梯——恰五轮（双梯即 10 轮红）
  });
});

describe("Issue #132 ④ set_model_pin 宿主 case（校验 → Global 写入 → 回执 + config 广播）", () => {
  beforeEach(() => {
    __setTestConfiguration({ "sdysyhj.pinnedModels": { global: [] } });
  });

  it("合法 pin → Global 写入 + 回执 ok（requestId 回携 + 更新后全量）+ config 广播", async () => {
    dispatch({ kind: "set_model_pin", requestId: "req-1", provider: "mock", modelId: "alpha", pinned: true });
    await flush();
    expect(pinResultFrames()).toHaveLength(1);
    expect(pinResultFrames()[0]).toMatchObject({ requestId: "req-1", ok: true, pinnedModels: ["mock/alpha"] });
    expect(__getTestConfigurationValue("sdysyhj.pinnedModels", "global")).toEqual(["mock/alpha"]); // Global 作用域落盘
    const cfg = configFrames().at(-1);
    expect(cfg?.pinnedModels).toEqual(["mock/alpha"]); // pushWebviewConfig 既有广播通道
  });

  it("重复 pin 幂等 + unpin 移除（追加序 = 优先级序末位）", async () => {
    __setTestConfiguration({ "sdysyhj.pinnedModels": { global: ["mock/alpha"] } });
    dispatch({ kind: "set_model_pin", requestId: "req-2", provider: "mock", modelId: "alpha", pinned: true });
    await flush();
    expect(pinResultFrames()[0].pinnedModels).toEqual(["mock/alpha"]); // 重复引用幂等（零重复）
    dispatch({ kind: "set_model_pin", requestId: "req-3", provider: "mock", modelId: "alpha", pinned: false });
    await flush();
    expect(pinResultFrames()[1]).toMatchObject({ requestId: "req-3", ok: true, pinnedModels: [] });
    expect(__getTestConfigurationValue("sdysyhj.pinnedModels", "global")).toEqual([]);
  });

  it("pin 追加置优先级序末位（既有引用保持序）", async () => {
    __setTestConfiguration({ "sdysyhj.pinnedModels": { global: ["mock/alpha"] } });
    dispatch({ kind: "set_model_pin", requestId: "req-4", provider: "openai", modelId: "mini", pinned: true });
    await flush();
    expect(pinResultFrames()[0].pinnedModels).toEqual(["mock/alpha", "openai/mini"]); // 既有序保持，新 pin 殿后
  });

  it("非法载荷（空 provider）→ ok:false 零写入零广播", async () => {
    dispatch({ kind: "set_model_pin", requestId: "req-5", provider: "", modelId: "alpha", pinned: true });
    await flush();
    expect(pinResultFrames()).toHaveLength(1);
    expect(pinResultFrames()[0]).toMatchObject({ requestId: "req-5", ok: false }); // 失败回执不带 pinnedModels
    expect("pinnedModels" in (pinResultFrames()[0] as object)).toBe(false);
    expect(__getTestConfigurationValue("sdysyhj.pinnedModels", "global")).toEqual([]); // 零写入
    expect(configFrames()).toHaveLength(0); // 零广播
  });
});
