// Issue #58 批次 B（TASK-034）宿主路由面单测——B-⑧ request_compact 路由 + #46 守卫吞并 +
// B-⑨ config.pinnedModels 透传（裁决义务 ④：request_compact 路由 + 守卫吞并在途重复点击单测、
// config.pinnedModels 透传断言含旧宿主缺省路径）。
// 链路口径：真实 ChatPanel.handleWebviewMessage（resolveWebviewView 挂接的 onDidReceiveMessage
// 路由全集）× 真实 PiBridge × FakeRpcClient——不加载 webview bundle（宿主路由面不依赖 DOM），
// jsdom 面的按钮/菜单行为断言在 test/unit/webview-batch-b.test.ts。

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import * as vscode from "vscode";
import { ChatPanel } from "../../src/panel/chatPanel";
import { PiBridge, type SessionWatcherLike } from "../../src/bridge/piBridge";
import type { ResolvedRuntime } from "../../src/bridge/rpcTransport";
import type { HostToWebview } from "../../src/panel/messages";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";
import { FakeRpcClient } from "../helpers/fake-rpc-client";

const runtime: ResolvedRuntime = { source: "bundled", command: "node", baseArgs: ["/tmp/cli.js"], detail: "test" };
const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-host-routing-b-"));

const flush = async () => {
  await new Promise((resolve) => setImmediate(resolve));
  await new Promise((resolve) => setTimeout(resolve, 10));
};

/** 仓库根内读源码（import.meta.url 字符串归一——jsdom 文件同款口径的 node 侧变体）。 */
const repoRoot = (() => {
  let p = decodeURIComponent(import.meta.url.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^\/]*$/, "").replace(/\/test\/unit$/, "");
})();
const readRepo = (rel: string): string => fs.readFileSync(path.join(repoRoot, rel), "utf8");

/** 宿主 → webview 已投递消息（fake webview.postMessage 捕获）。 */
const hostPosts: HostToWebview[] = [];
let hostHandler: ((raw: unknown) => void) | null = null;
let bridge: PiBridge;
let panel: ChatPanel;
let fake: FakeRpcClient;
let logger: MemoryLogger;

beforeAll(async () => {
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
  logger = new MemoryLogger();
  const suspends: boolean[] = [];
  bridge = new PiBridge({
    cwd: workDir,
    runtime,
    createClient: () => {
      fake = new FakeRpcClient();
      return fake;
    },
    logger,
    tailLines: 200,
    sendMode: "steer",
    createWatcher: () => {
      const impl: SessionWatcherLike = {
        track: () => undefined,
        markSynced: () => undefined,
        setSuspended: (s) => suspends.push(s),
        start: () => undefined,
        dispose: () => undefined,
      };
      return impl;
    },
  });
  panel = new ChatPanel(
    { extensionUri: { fsPath: workDir, path: workDir } } as never,
    bridge,
    logger,
    (): SdysyhjConfig => ({ ...DEFAULT_CONFIG }),
    workDir,
    false,
    undefined,
    () => null
  );
  panel.resolveWebviewView({ webview: fakeWebview } as never);
  await bridge.start(); // 桥就绪（compacts 派发需 client 在位）
});

afterAll(() => {
  void bridge.dispose();
  panel.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

const dispatch = async (raw: unknown): Promise<void> => {
  hostHandler?.(raw);
  await flush();
};

describe("B-⑧ request_compact 宿主路由（真实 handleWebviewMessage × PiBridge 链路）", () => {
  it("路由派发：request_compact → bridge.compact() → RPC 派发恰一次", async () => {
    expect(fake.compacts).toBe(0);
    await dispatch({ kind: "request_compact" });
    expect(fake.compacts).toBe(1);
    // 成功路径不产生 error 卡（反馈 = compaction 事件 toast 承接，宿主零重复提示）
    expect(hostPosts.filter((m) => m.kind === "error")).toHaveLength(0);
  });

  it("在途重复点击吞并（#46 守卫复用）：compact 悬挂窗口内二次路由零二次派发；复位后可再派发", async () => {
    let release!: () => void;
    fake.compactGate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const before = fake.compacts;
    await dispatch({ kind: "request_compact" });
    await dispatch({ kind: "request_compact" }); // 在途重复：桥 sessionOpInFlight 吞并
    expect(fake.compacts).toBe(before + 1);
    release();
    await flush();
    await dispatch({ kind: "request_compact" }); // finally 已复位 → 再派发成功
    expect(fake.compacts).toBe(before + 2);
  });

  it("失败路径：pi 错误原文进 error 卡（guard 标签 + 原文），守卫复位可重试", async () => {
    fake.compactError = new Error("Compaction failed: Nothing to compact (session too small)");
    await dispatch({ kind: "request_compact" });
    const errors = hostPosts.filter((m) => m.kind === "error") as Array<{ message: string; hint?: string }>;
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[errors.length - 1].message).toContain("上下文压缩失败");
    expect(errors[errors.length - 1].message).toContain("Nothing to compact (session too small)");
    // 守卫复位：失败后可再次派发（不残留 in-flight）
    fake.compactError = null;
    const before = fake.compacts;
    await dispatch({ kind: "request_compact" });
    expect(fake.compacts).toBe(before + 1);
  });
});

describe("B-⑨ config.pinnedModels 透传（宿主直取工作区配置下发）", () => {
  it("缺省路径（未配置 / 旧 vscode stub get 无返回）→ 空数组下发（webview 缺省 = 无置顶分组）", async () => {
    await dispatch({ kind: "ready" });
    const configs = hostPosts.filter((m) => m.kind === "config") as Array<{ pinnedModels?: string[] }>;
    expect(configs.length).toBeGreaterThan(0);
    expect(configs[configs.length - 1].pinnedModels).toEqual([]);
  });

  it("配置面：工作区 sdysyhj.pinnedModels → config 载荷逐项透传（非字符串项静默剔除）", async () => {
    const spy = vi.spyOn(vscode.workspace, "getConfiguration").mockImplementation(
      () =>
        ({
          get: (key: string, def: unknown) =>
            key === "pinnedModels" ? ["mock/mock-alpha", "ghost/missing", "", 42] : def,
        }) as never
    );
    try {
      await dispatch({ kind: "ready" });
      const configs = hostPosts.filter((m) => m.kind === "config") as Array<{ pinnedModels?: string[] }>;
      expect(configs[configs.length - 1].pinnedModels).toEqual(["mock/mock-alpha", "ghost/missing"]);
    } finally {
      spy.mockRestore();
    }
  });
});

describe("协议演进留痕（恰一条新成员 + config 载荷扩展示先例；源码锚）", () => {
  it("messages.ts：WebviewToHost 恰一条新成员 request_compact；config 成员增可选字段 pinnedModels", () => {
    const src = readRepo("src/panel/messages.ts");
    expect(src).toMatch(/kind: "request_compact";\s+sessionId\?: string;/); // 【批 P8 重锚】#201 成员扩字段后多行形态（正则锚，语义零变化）
    expect(src).toContain("pinnedModels?: string[]");
  });

  it("chatPanel.ts：request_compact 路由分支 + 桥层 compact 通道挂接（源码锚）", () => {
    const src = readRepo("src/panel/chatPanel.ts");
    expect(src).toContain('case "request_compact"');
    // 【批 P7（#200）重锚】this.bridge.compact() → this.requireBridge()?.compact()
    // （桥池活动指针归一——单实例/池两形态同源通道，挂接语义不变）
    expect(src).toContain("this.requireRoutedBridge(msg.sessionId)?.compact()"); // 【批 P8 重锚】#201 路由族归一 requireRoutedBridge（缺省 = 活动实例，行为零变化）
  });
});
