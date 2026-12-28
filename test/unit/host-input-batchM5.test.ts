// 批 M5 宿主承接面单测（r30 F-2 回补——TASK-079 §6 断点移交「宿主缝零用例」补齐）。
//
// 覆盖面：
//   ① attach_image → image_ref 往返（临时文件落盘 + 失败空 path 静默回发）；
//   ② prompt.imagePaths → @file 引用拼接（FakeRpcClient.prompts 断言缝）；
//   ③ request_prompt_suggestion → opt-in 短路（开关关 = 零 post 零 token 消耗）；
//   ④ F-1 回归锚：extension.ts 热推送监听器含批 M5 五键（源码级锚——host-settings readRepo 同款口径）。
//
// 缝模式：PiBridge × FakeRpcClient（实例直持——prompts 断言缝）× vscode-stub 双档配置仓
// （host-settings.test.ts 同构;不加载 webview bundle——宿主面独立可测）。

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterEach, beforeAll, afterAll, describe, expect, it } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import { PiBridge } from "../../src/bridge/piBridge";
import type { HostToWebview } from "../../src/panel/messages";
import { FakeRpcClient } from "../helpers/fake-rpc-client";
import { __setTestConfiguration } from "../helpers/vscode-stub";
import type { ResolvedRuntime } from "../../src/bridge/rpcTransport";
import type { SdysyhjConfig } from "../../src/util/config";
import { readConfig } from "../../src/util/config";

const runtime: ResolvedRuntime = { source: "bundled", command: "node", baseArgs: ["/tmp/cli.js"], detail: "test" };
const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-host-input-m5-"));

const flush = async () => {
  await new Promise((resolve) => setImmediate(resolve));
  await new Promise((resolve) => setTimeout(resolve, 15));
};

const repoRoot = (() => {
  let p = decodeURIComponent(import.meta.url.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^\/]*$/, "").replace(/\/test\/unit$/, "");
})();
const readRepo = (rel: string): string => fs.readFileSync(path.join(repoRoot, rel), "utf8");

type ImageRefMsg = Extract<HostToWebview, { kind: "image_ref" }>;
type SuggestionMsg = Extract<HostToWebview, { kind: "prompt_suggestion" }>;

interface Harness {
  hostPosts: HostToWebview[];
  client: FakeRpcClient;
  bridge: PiBridge;
  dispatch(raw: unknown): Promise<void>;
  dispose(): void;
  imageRefs(): ImageRefMsg[];
  suggestions(): SuggestionMsg[];
}

function makeHarness(): Harness {
  const hostPosts: HostToWebview[] = [];
  let hostHandler: ((raw: unknown) => void) | null = null;
  const client = new FakeRpcClient();
  const bridge = new PiBridge({
    cwd: workDir,
    runtime,
    createClient: () => client,
    logger: { info: () => undefined, warn: () => undefined, error: () => undefined, debug: () => undefined },
    tailLines: 200,
    sendMode: "steer",
    createWatcher: () => ({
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
    { info: () => undefined, warn: () => undefined, error: () => undefined, debug: () => undefined },
    (): SdysyhjConfig => readConfig((key) => undefined),
    workDir,
    false,
    undefined,
    () => null
  );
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
  panel.resolveWebviewView({ webview: fakeWebview } as never);
  return {
    hostPosts,
    client,
    bridge,
    dispatch: async (raw) => {
      hostHandler?.(raw);
      await flush();
    },
    dispose: () => {
      panel.dispose();
      bridge.dispose();
    },
    imageRefs: () => hostPosts.filter((m): m is ImageRefMsg => m.kind === "image_ref"),
    suggestions: () => hostPosts.filter((m): m is SuggestionMsg => m.kind === "prompt_suggestion"),
  };
}

let h: Harness;

beforeAll(async () => {
  __setTestConfiguration({}); // 基准复位（promptSuggestions 缺省 false——opt-in 语义）
  h = makeHarness();
  await h.bridge.start(); // sendPrompt 需 client 在位（spawnClient → FakeRpcClient）
});

afterAll(() => {
  h.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

afterEach(() => {
  __setTestConfiguration({}); // 用例隔离复位
  h.client.prompts.length = 0;
});

describe("批 M5 宿主承接①：attach_image → image_ref 往返（Issue #171）", () => {
  it("合法 dataUrl → 临时文件落盘 + image_ref 回发非空 path（requestId 对账）", async () => {
    // 1×1 PNG 最小合法 dataUrl
    const dataUrl = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
    await h.dispatch({ kind: "attach_image", requestId: "req-1", dataUrl, name: "screenshot.png" });
    const refs = h.imageRefs();
    expect(refs).toHaveLength(1);
    expect(refs[0].requestId).toBe("req-1");
    expect(refs[0].path).toBeTruthy();
    expect(refs[0].path).toContain("sdysyhj-img-");
    expect(fs.existsSync(refs[0].path)).toBe(true); // 临时文件真实落盘
    expect(refs[0].name).toBe("screenshot.png");
  });

  it("R-91（第 60 轮处置）：面板 dispose → 图片暂存文件随生命周期回收（零残留）——自包含 harness", async () => {
    const local = makeHarness(); // 独立实例:dispose 为终结性操作,不复用共享 harness
    try {
      const dataUrl = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
      await local.dispatch({ kind: "attach_image", requestId: "req-r91", dataUrl, name: "lifecycle.png" });
      const refs = local.hostPosts.filter((m): m is ImageRefMsg => m.kind === "image_ref");
      expect(refs).toHaveLength(1);
      expect(fs.existsSync(refs[0].path)).toBe(true); // 落盘在位
    } finally {
      local.dispose(); // 面板生命周期终结（含 bridge）
    }
    const pathAfter = local.hostPosts.find((m): m is ImageRefMsg => m.kind === "image_ref")?.path ?? "";
    expect(fs.existsSync(pathAfter)).toBe(false); // R-91：dispose 回收零残留
  });

  it("非法 dataUrl（空 base64）→ image_ref 空 path 静默回发（webview 兑底丢弃契约）", async () => {
    await h.dispatch({ kind: "attach_image", requestId: "req-2", dataUrl: "data:image/png;base64,", name: "bad.png" });
    const refs = h.imageRefs().filter((r) => r.requestId === "req-2");
    expect(refs).toHaveLength(1);
    expect(refs[0].path).toBe(""); // 失败面 = 空 path（非零 post 静默——15s 兑底同侧）
  });
});

describe("批 M5 宿主承接③：prompt.imagePaths → @file 引用拼接（Issue #171 通道②）", () => {
  it("imagePaths 非空 → 消息文本以 pi @file 语法拼入（FakeRpcClient.prompts 断言缝）", async () => {
    await h.dispatch({
      kind: "prompt",
      text: "分析这张图",
      mode: "auto",
      imagePaths: ["/tmp/img-a.png", "/tmp/img-b.png"],
    });
    await flush();
    expect(h.client.prompts.length).toBeGreaterThanOrEqual(1);
    const last = h.client.prompts[h.client.prompts.length - 1];
    expect(last.message).toContain("分析这张图");
    expect(last.message).toContain("@/tmp/img-a.png");
    expect(last.message).toContain("@/tmp/img-b.png");
  });

  it("imagePaths 缺省 → 文本原样（既有语义零变化）", async () => {
    await h.dispatch({ kind: "prompt", text: "普通消息", mode: "auto" });
    await flush();
    // run-state 无关断言（首测 prompt 已置 running——本条走插话路径;两路径文本必须都原样）
    const received = [
      ...h.client.prompts.map((p) => p.message),
      ...h.client.steers,
      ...h.client.followUps,
    ];
    expect(received).toContain("普通消息");
    expect(received.some((t) => t.includes("@"))).toBe(false); // 无 imagePaths = 零 @ 拼接
  });
});

describe("批 M5 宿主承接②：request_prompt_suggestion → opt-in 短路（Issue #172）", () => {
  it("开关关（缺省 false）→ 零 prompt_suggestion post（零 token 消耗口径）", async () => {
    await h.dispatch({ kind: "request_prompt_suggestion", requestId: 1 });
    await flush();
    expect(h.suggestions()).toHaveLength(0);
  });
});

describe("r30 F-1 回归锚：extension.ts 热推送监听器含批 M5 五键（源码级）", () => {
  it("onDidChangeConfiguration 五键全在场（caretStyle/caretBlinkSpeed/sendKeybinding/steerKeybinding/chat.promptSuggestions）", () => {
    const src = readRepo("src/extension.ts");
    const start = src.indexOf("onDidChangeConfiguration");
    const listener = src.slice(start, src.indexOf("状态栏", start));
    expect(listener).toContain('"sdysyhj.caretStyle"');
    expect(listener).toContain('"sdysyhj.caretBlinkSpeed"');
    expect(listener).toContain('"sdysyhj.sendKeybinding"');
    expect(listener).toContain('"sdysyhj.steerKeybinding"');
    expect(listener).toContain('"sdysyhj.chat.promptSuggestions"');
    // 既有两键不回退
    expect(listener).toContain('"sdysyhj.fontSize"');
    expect(listener).toContain('"sdysyhj.monospaceFontSize"');
  });
});
