// Issue #78/#79（TASK-051）宿主面单测：models_list 翻译层全量透传（ModelSummary 扩容四字段
// 恰按需携带）+ usage_info ready 重放（getUsageInfo 全量快照 spread 透传）。
// 链路口径：真实 ChatPanel.handleWebviewMessage × 桩 bridge（host-file-list.test.ts 同款——
// 不加载 webview bundle）。断言面：
//   ① request_models → listModels → models_list 映射（富字段全量透传；缺省静默不携带）；
//   ② ready → getUsageInfo 快照 spread 透传（usage 明细随行——getHtml ready 路径）；
//   ③ 翻译层零丢弃源码锚（chatPanel 恰四字段条件携带）。

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-host-models-rich-"));
/** 宿主 → webview 已投递消息（fake webview.postMessage 捕获）。 */
const hostPosts: unknown[] = [];
let hostHandler: ((raw: unknown) => void) | null = null;
let panel: ChatPanel | null = null;

/** 桩 bridge：listModels 返回富信息 Model（pi Model 形态——cost/input 未入 bridge ModelInfo
 *  类型面，宿主翻译层本地结构性拓宽承载）；getUsageInfo 返回全量快照（#79）。 */
const richModels = [
  {
    id: "sonnet",
    provider: "anthropic",
    name: "Claude Sonnet",
    reasoning: true,
    contextWindow: 200_000,
    maxTokens: 16_384,
    cost: { input: 3, output: 15, cacheRead: 0.3, cacheWrite: 3.75 },
    input: ["text", "image"],
  },
  { id: "mini", provider: "openai", name: "GPT Mini", reasoning: false }, // 旧 pi 缺省路径
];

const usageSnapshot = {
  totalTokens: 45_000,
  contextWindow: 200_000,
  usage: { input: 12_300, output: 4_500, cacheRead: 8_100, cacheWrite: 0, costInput: 0.01, costOutput: 0.02, costTotal: 0.0123 },
};

const bridgeStub = {
  onAny: (): (() => void) => () => {},
  listModels: async () => richModels,
  getModelInfo: () => ({ model: "anthropic/sonnet", thinkingLevel: "high", sessionName: "s" }),
  getUsageInfo: () => usageSnapshot,
  getRunState: () => "idle",
  getUiMessages: () => [],
} as unknown as PiBridge;

beforeAll(() => {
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
  panel = new ChatPanel(
    { extensionUri: { fsPath: workDir, path: workDir } } as never,
    bridgeStub,
    new MemoryLogger(),
    (): SdysyhjConfig => ({ ...DEFAULT_CONFIG }),
    workDir,
    false,
    undefined,
    () => null
  );
  panel.resolveWebviewView({ webview: fakeWebview } as never);
});

afterAll(() => {
  panel?.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

/** webview → 宿主消息派发（flush 兑底 listModels 异步供给）。 */
async function dispatch(raw: unknown): Promise<void> {
  hostHandler?.(raw);
  await new Promise((resolve) => setImmediate(resolve));
  await new Promise((resolve) => setImmediate(resolve));
}

const modelsListFrames = (): Array<{ models: Array<Record<string, unknown>> }> =>
  hostPosts.filter((m) => (m as { kind?: string }).kind === "models_list") as Array<{ models: Array<Record<string, unknown>> }>;
const usageInfoFrames = (): Array<Record<string, unknown>> =>
  hostPosts.filter((m) => (m as { kind?: string }).kind === "usage_info") as Array<Record<string, unknown>>;

describe("Issue #78 宿主面：request_models → models_list 翻译层全量透传", () => {
  it("①-1 富信息 Model 全量映射（contextWindow/costInput/costOutput/inputs 一对一透传）", async () => {
    hostPosts.length = 0;
    await dispatch({ kind: "request_models" });
    const frames = modelsListFrames();
    expect(frames).toHaveLength(1);
    const sonnet = frames[0].models[0];
    expect(sonnet).toEqual({
      id: "sonnet",
      provider: "anthropic",
      name: "Claude Sonnet",
      reasoning: true,
      contextWindow: 200_000,
      costInput: 3,
      costOutput: 15,
      inputs: ["text", "image"],
    });
    // cacheRead/cacheWrite（单价对未消费面）不透传——恰按需字段（#78 正文四字段面）
    expect("cost" in sonnet).toBe(false);
    expect("maxTokens" in sonnet).toBe(false);
  });

  it("①-2 旧 pi 缺省路径：可选字段缺省静默不携带（不杜撞 null/0 占位）", async () => {
    hostPosts.length = 0;
    await dispatch({ kind: "request_models" });
    const mini = modelsListFrames()[0].models[1];
    expect(mini).toEqual({ id: "mini", provider: "openai", name: "GPT Mini", reasoning: false });
    expect("contextWindow" in mini).toBe(false);
    expect("costInput" in mini).toBe(false);
    expect("costOutput" in mini).toBe(false);
    expect("inputs" in mini).toBe(false);
  });

  it("③ 翻译层零丢弃源码锚（四字段条件携带字面）", () => {
    const src = fs.readFileSync(path.join(process.cwd(), "src/panel/chatPanel.ts"), "utf8");
    expect(src).toContain("...(typeof m.contextWindow === \"number\" ? { contextWindow: m.contextWindow } : {})");
    expect(src).toContain("...(typeof m.cost?.input === \"number\" ? { costInput: m.cost.input } : {})");
    expect(src).toContain("...(typeof m.cost?.output === \"number\" ? { costOutput: m.cost.output } : {})");
    expect(src).toContain("...(Array.isArray(m.input) ? { inputs: m.input } : {})");
  });
});

describe("Issue #79 宿主面：ready 重放 usage_info 全量快照（getUsageInfo spread 透传）", () => {
  it("② ready → usage_info 携带 usage 明细（成员扩字段 spread 透传——既有路径零改动兑底）", async () => {
    hostPosts.length = 0;
    await dispatch({ kind: "ready" });
    const frames = usageInfoFrames();
    expect(frames).toHaveLength(1);
    // 帧含 kind 合成字段（postMessage 面）；负载三域 = 快照 spread 全量（kind 剥除后 deep equal）
    const { kind: _kind, ...payload } = frames[0] as { kind: string };
    expect(payload).toEqual(usageSnapshot);
  });
});
