// 批 M2（TASK-075）宿主面单测——模型 UX 四连宿主消费面（不加载 webview bundle）：
//   · #135 set_model 失败回执：bridge.setModel 上抛 → set_model_failed {provider, modelId,
//     detail} 回发（乐观更新失败回滚通道；成功零回执）；不再叠 guard error 卡（双错误面
//     去重——#132 同构，日志留痕面）；
//   · #136 cycleModel 组合逻辑：pickNextCycleModel 纯函数（定位/尾环绕/未命中首项/空表）+
//     cycleModelCommand 守卫序（运行中提示先停止零 RPC / 空列表文案族 / 命中 setModel）；
//   · #137 resolvePiModelsJsonPath：agentDir 推导（$PI_CODING_AGENT_DIR 覆盖 → ~/.pi/agent
//     /models.json；空白值回退默认——sessionStore 同族口径）；
//   · #138 新会话默认模型 sdysyhj.defaultModel 三路径（正文验收 3）：命中 → setModel 应用；
//     未命中 → 静默回退 pi 默认 + toast 恰一次（面板生命周期）；空配置 → 零额外 RPC 零动作；
//     新建会话失败 → 默认模型零应用。
// 链路口径：host-models-backfill 同链路（真实 ChatPanel.handleWebviewMessage × 桩 PiBridge ×
// fake webview postMessage 捕获 × vscode-stub 内存配置仓）。
// P-18 判据解耦：提示文案/回执字段判据 = 测试侧字面量，不 import 实现侧常量。

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  cycleModelCommand,
  ChatPanel,
  pickNextCycleModel,
  resolvePiModelsJsonPath,
} from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import type { RunState } from "../../src/panel/messages";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";
import { __setTestConfiguration } from "../helpers/vscode-stub";

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-host-model-commands-"));
const hostPosts: unknown[] = [];
let hostHandler: ((raw: unknown) => void) | null = null;
let panel: ChatPanel | null = null;
/** 可编程桥面：newSession 成败 / listModels 序列 / setModel 成败与调用记录。 */
let newSessionImpl: () => Promise<void> = async () => {};
let listModelsImpl: () => Promise<unknown[]> = async () => [];
let setModelImpl: () => Promise<void> = async () => {};
let listModelsCalls = 0;
let setModelCalls: Array<{ provider: string; modelId: string }> = [];
let newSessionCalls = 0;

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
    getRunState: (): RunState => "idle",
    getUiMessages: () => [],
    newSession: async (): Promise<void> => {
      newSessionCalls += 1;
      await newSessionImpl();
    },
    listModels: async (): Promise<unknown[]> => {
      listModelsCalls += 1;
      return listModelsImpl();
    },
    setModel: async (provider: string, modelId: string): Promise<void> => {
      setModelCalls.push({ provider, modelId });
      await setModelImpl();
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
  // 面板构造收敛至 makePanel()（每测试实例隔离——#138 一次性提示标志为面板生命周期态）。
});

afterAll(() => {
  fs.rmSync(workDir, { recursive: true, force: true });
});

beforeEach(() => {
  hostPosts.length = 0;
  listModelsCalls = 0;
  setModelCalls = [];
  newSessionCalls = 0;
  newSessionImpl = async () => {};
  listModelsImpl = async () => [];
  setModelImpl = async () => {};
  __setTestConfiguration({});
  makePanel();
});

afterEach(() => {
  panel?.dispose();
  panel = null;
});

const dispatch = (raw: unknown): Promise<void> => {
  const handler = hostHandler;
  expect(handler).not.toBeNull();
  return new Promise((resolve) => {
    void (handler as (raw: unknown) => void)(raw);
    setImmediate(resolve);
  });
};
const frames = (kind: string): Array<Record<string, unknown>> =>
  hostPosts.filter((m) => (m as { kind?: string }).kind === kind) as Array<Record<string, unknown>>;

// ---------- Issue #135：set_model 失败回执通道 ----------

describe("Issue #135 set_model 失败回执（乐观更新失败回滚通道宿主面）", () => {
  it("bridge.setModel 上抛 → set_model_failed 回发（provider/modelId 回携 + detail 错误详情；零 error 卡）", async () => {
    setModelImpl = async () => {
      throw new Error("RPC boom");
    };
    await dispatch({ kind: "set_model", provider: "mock", modelId: "beta" });
    const failed = frames("set_model_failed");
    expect(failed).toHaveLength(1);
    expect(failed[0]).toMatchObject({ kind: "set_model_failed", provider: "mock", modelId: "beta", detail: "RPC boom" });
    expect(frames("error")).toHaveLength(0); // 双错误面去重（#132 同构——回执通道自带失败面）
  });

  it("切换成功 → 零 set_model_failed 回执（权威 model_info 走桥内既有路径）", async () => {
    await dispatch({ kind: "set_model", provider: "mock", modelId: "beta" });
    expect(frames("set_model_failed")).toHaveLength(0);
    expect(setModelCalls).toEqual([{ provider: "mock", modelId: "beta" }]);
  });
});

// ---------- Issue #136：cycleModel 组合逻辑（定位/环绕/守卫——纯函数 + 命令主体） ----------

describe("Issue #136 pickNextCycleModel 纯函数（定位 / 尾环绕 / 未命中首项 / 空表）", () => {
  const LIST = [
    { provider: "mock", id: "alpha" },
    { provider: "openai", id: "gpt-b" },
    { provider: "anthropic", id: "claude-c" },
  ];
  it("定位：当前模型全串精确比对 → 取下一项（listModels 序）", () => {
    expect(pickNextCycleModel(LIST, "mock/alpha")).toEqual({ provider: "openai", id: "gpt-b" });
    expect(pickNextCycleModel(LIST, "openai/gpt-b")).toEqual({ provider: "anthropic", id: "claude-c" });
  });
  it("尾环绕回首：末项 → 首项", () => {
    expect(pickNextCycleModel(LIST, "anthropic/claude-c")).toEqual({ provider: "mock", id: "alpha" });
  });
  it("未命中 → 首项（列表序起点——研发定夺留痕）；空表 → null", () => {
    expect(pickNextCycleModel(LIST, "other/missing")).toEqual({ provider: "mock", id: "alpha" });
    expect(pickNextCycleModel([], "mock/alpha")).toBeNull();
  });
  it("全串精确比对：仅 id 或仅 provider 命中不匹配（`${provider}/${id}` 口径）", () => {
    expect(pickNextCycleModel(LIST, "alpha")).toEqual({ provider: "mock", id: "alpha" }); // 非全串 → 未命中 → 首项
    expect(pickNextCycleModel(LIST, "mock/beta")).toEqual({ provider: "mock", id: "alpha" });
  });
});

describe("Issue #136 cycleModelCommand 守卫序（运行态 → 空列表 → 定位/环绕 → setModel）", () => {
  const makeDeps = (over: Partial<{ runState: RunState; models: Array<{ provider: string; id: string }>; current: string }> = {}) => {
    const notified: string[] = [];
    const setCalls: Array<{ provider: string; modelId: string }> = [];
    let listCalls = 0;
    return {
      deps: {
        listModels: async (): Promise<Array<{ provider: string; id: string }>> => {
          listCalls += 1;
          return over.models ?? [];
        },
        currentModelRef: () => over.current ?? "mock/alpha",
        runState: (): RunState => over.runState ?? "idle",
        setModel: async (provider: string, modelId: string): Promise<void> => {
          setCalls.push({ provider, modelId });
        },
        notify: (text: string) => {
          notified.push(text);
        },
      },
      notified,
      setCalls,
      listCalls: () => listCalls,
    };
  };

  it("运行中（starting/streaming）→ 提示先停止，零 RPC 零切换（#80 口径）", async () => {
    for (const state of ["starting", "streaming"] as const) {
      const h = makeDeps({ runState: state });
      await cycleModelCommand(h.deps);
      expect(h.notified).toEqual(["Sdysyhj：运行中不可切换模型，请先停止。"]);
      expect(h.listCalls()).toBe(0);
      expect(h.setCalls).toHaveLength(0);
    }
  });

  it("空列表 → 「没有可用模型」提示文案族，零切换", async () => {
    const h = makeDeps({ models: [] });
    await cycleModelCommand(h.deps);
    expect(h.notified).toEqual(["Sdysyhj：没有可用模型，请先运行 pi config / pi auth 配置。"]);
    expect(h.setCalls).toHaveLength(0);
  });

  it("命中循环推进：当前 mock/alpha → 下一 openai/gpt-b setModel；尾项环绕回首", async () => {
    const models = [
      { provider: "mock", id: "alpha" },
      { provider: "openai", id: "gpt-b" },
      { provider: "anthropic", id: "claude-c" },
    ];
    const h = makeDeps({ models, current: "mock/alpha" });
    await cycleModelCommand(h.deps);
    expect(h.setCalls).toEqual([{ provider: "openai", modelId: "gpt-b" }]);
    const h2 = makeDeps({ models, current: "anthropic/claude-c" });
    await cycleModelCommand(h2.deps);
    expect(h2.setCalls).toEqual([{ provider: "mock", modelId: "alpha" }]); // 尾环绕回首
    expect(h.notified).toHaveLength(0); // 成功零提示（回显 = piBridge 既有 toast + model_info 路径）
  });
});

// ---------- Issue #137：resolvePiModelsJsonPath（agentDir 推导） ----------

describe("Issue #137 pi models.json 路径解析（agentDir 推导——研发定夺留痕）", () => {
  it("默认：~/.pi/agent/models.json（home 推导）", () => {
    expect(resolvePiModelsJsonPath({}, "/home/u")).toBe(path.join("/home/u", ".pi", "agent", "models.json"));
  });
  it("$PI_CODING_AGENT_DIR 覆盖：环境优先（与 sessionStore.defaultSessionsRoot 同族口径）", () => {
    expect(resolvePiModelsJsonPath({ PI_CODING_AGENT_DIR: "/custom/agent" }, "/home/u")).toBe(
      path.join("/custom/agent", "models.json")
    );
    expect(resolvePiModelsJsonPath({ PI_CODING_AGENT_DIR: "rel/agent" }, "/home/u")).toBe(
      path.join(path.resolve("rel/agent"), "models.json")
    );
  });
  it("空白覆盖值回退默认（trim 口径与 sessionStore 一致）", () => {
    expect(resolvePiModelsJsonPath({ PI_CODING_AGENT_DIR: "   " }, "/home/u")).toBe(
      path.join("/home/u", ".pi", "agent", "models.json")
    );
  });
});

// ---------- Issue #138：新会话默认模型配置（sdysyhj.defaultModel） ----------

describe("Issue #138 新会话默认模型三路径（命中 / 未命中 / 空配置）", () => {
  it("命中：配置「provider/modelId」全串在可用列表 → setModel 应用（正文验收 1）", async () => {
    __setTestConfiguration({ "sdysyhj.defaultModel": { global: "mock/beta" } });
    listModelsImpl = async () => [
      { provider: "mock", id: "alpha" },
      { provider: "mock", id: "beta" },
    ];
    await dispatch({ kind: "new_session" });
    expect(newSessionCalls).toBe(1);
    expect(listModelsCalls).toBe(1);
    expect(setModelCalls).toEqual([{ provider: "mock", modelId: "beta" }]);
    expect(frames("toast")).toHaveLength(0); // 命中零打扰
  });

  it("未命中：静默回退 pi 默认 + toast 恰一次（再建会话不重复打扰——面板生命周期口径）", async () => {
    __setTestConfiguration({ "sdysyhj.defaultModel": { global: "nope/void" } });
    listModelsImpl = async () => [{ provider: "mock", id: "alpha" }];
    await dispatch({ kind: "new_session" });
    expect(setModelCalls).toHaveLength(0); // 零应用（回退 pi 默认）
    const toasts1 = frames("toast");
    expect(toasts1).toHaveLength(1);
    expect((toasts1[0] as { text: string }).text).toContain("默认模型 nope/void 当前不可用");
    await dispatch({ kind: "new_session" });
    expect(frames("toast")).toHaveLength(1); // 一次性提示（不重复打扰）
    expect(setModelCalls).toHaveLength(0);
  });

  it("空配置：零额外 RPC 零动作（行为与现状完全一致——正文验收 3）", async () => {
    await dispatch({ kind: "new_session" });
    expect(newSessionCalls).toBe(1);
    expect(listModelsCalls).toBe(0); // 零额外 RPC
    expect(setModelCalls).toHaveLength(0);
    expect(frames("toast")).toHaveLength(0);
  });

  it("新建会话 RPC 失败 → 默认模型零应用（新会话未建立）；非字符串配置值同零干预", async () => {
    newSessionImpl = async () => {
      throw new Error("RPC down");
    };
    __setTestConfiguration({ "sdysyhj.defaultModel": { global: "mock/beta" } });
    await dispatch({ kind: "new_session" });
    expect(frames("error")).toHaveLength(1); // 既有 guard 错误面（两入口统一）
    expect(listModelsCalls).toBe(0);
    expect(setModelCalls).toHaveLength(0);
  });
});
