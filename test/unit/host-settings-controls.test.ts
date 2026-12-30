// Issue #60（TASK-037）宿主面单测——行控件形态升级两条新宿主通道：
//   · request_thinking_levels：thinkingDefault 实拉 combobox 选项面 —— 桥层 listThinkingLevels
//     （与状态栏/命令面板 thinking 选择器同一 RPC get_available_thinking_levels）；成功 →
//     thinking_levels 回推（选项集原样）；失败 → guard error 卡 + thinking_levels 空列表回发
//     （webview 建议面缺席不阻塞自由输入）。
//   · browse_setting_path：piPath 路径浏览 —— vscode.window.showOpenDialog（单文件选择形态：
//     canSelectMany:false/canSelectFiles:true/canSelectFolders:false）；选中 → settings_path_picked
//     回推（fsPath）；取消 → path:null；非 piPath 键零动作零回推（不杜撰）。写入提交仍由 webview
//     走既有 update_setting 通道（作用域路由三规则/回读闭环零新增语义——host-settings.test.ts 面）。
// 链路口径：真实 ChatPanel.handleWebviewMessage × 真实 PiBridge × FakeRpcClient × vscode-stub
//   （showOpenDialog 注入缝 = __setTestOpenDialogResult；调用记录 = __openDialogCalls——#59
//   配置仓注入缝同款模式）。

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import { PiBridge, type SessionWatcherLike } from "../../src/bridge/piBridge";
import type { ResolvedRuntime } from "../../src/bridge/rpcTransport";
import type { HostToWebview } from "../../src/panel/messages";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";
import { FakeRpcClient } from "../helpers/fake-rpc-client";
import { __openDialogCalls, __setTestConfiguration, __setTestOpenDialogResult } from "../helpers/vscode-stub";

const runtime: ResolvedRuntime = { source: "bundled", command: "node", baseArgs: ["/tmp/cli.js"], detail: "test" };
const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-host-settings-controls-"));

const flush = async () => {
  await new Promise((resolve) => setImmediate(resolve));
  await new Promise((resolve) => setTimeout(resolve, 10));
};

/** 仓库根内读源码（import.meta.url 字符串归一——host-settings.test.ts 同口径）。 */
const repoRoot = (() => {
  let p = decodeURIComponent(import.meta.url.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "").replace(/\/test\/unit$/, "");
})();
const readRepo = (rel: string): string => fs.readFileSync(path.join(repoRoot, rel), "utf8");

interface Harness {
  panel: ChatPanel;
  bridge: PiBridge;
  logger: MemoryLogger;
  hostPosts: HostToWebview[];
  dispatch(raw: unknown): Promise<void>;
}

function makePanel(): Harness {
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
  );
  panel.resolveWebviewView({ webview: fakeWebview } as never);
  return {
    panel,
    bridge,
    logger,
    hostPosts,
    dispatch: async (raw) => {
      hostHandler?.(raw);
      await flush();
    },
  };
}

type ThinkingLevelsMsg = Extract<HostToWebview, { kind: "thinking_levels" }>;
type PathPickedMsg = Extract<HostToWebview, { kind: "settings_path_picked" }>;

let h: ReturnType<typeof makePanel>;

beforeAll(async () => {
  h = makePanel();
  await h.bridge.start(); // 桥就绪（实拉通道需 client 在位——host-routing-batch-b 同款）
});

afterAll(async () => {
  await h.bridge.dispose();
  h.panel.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

/** 用例间复位（消息捕获清零 + 浏览结果归零 = 取消态 + 配置仓复位）。 */
const resetHarness = (): void => {
  h.hostPosts.length = 0;
  __setTestOpenDialogResult();
  __setTestConfiguration({});
};

// ---------- ① request_thinking_levels（实拉 combobox 选项面） ----------

describe("Issue #60 request_thinking_levels：thinkingDefault combobox 选项实拉通道", () => {
  it("请求 → thinking_levels 回推（桥层 listThinkingLevels 同源 = pi RPC get_available_thinking_levels）", async () => {
    resetHarness();
    await h.dispatch({ kind: "request_thinking_levels" });
    const frames = h.hostPosts.filter((m): m is ThinkingLevelsMsg => m.kind === "thinking_levels");
    expect(frames).toHaveLength(1);
    expect(frames[0].levels).toEqual(["off", "low", "medium", "high"]); // FakeRpcClient 默认级别集
  });

  it("桥未就绪（client 未起）→ 空列表回推 + error 卡承接（建议面缺席不阻塞 webview 自由输入）", async () => {
    resetHarness();
    // 独立未启动桥面板（requireClient 短路 → error 卡；空列表仍回发——降级不阻塞）
    const unstarted = makePanel();
    try {
      unstarted.hostPosts.length = 0;
      await unstarted.dispatch({ kind: "request_thinking_levels" });
      const frames = unstarted.hostPosts.filter((m): m is ThinkingLevelsMsg => m.kind === "thinking_levels");
      expect(frames).toHaveLength(1);
      expect(frames[0].levels).toEqual([]);
      expect(unstarted.hostPosts.some((m) => m.kind === "error")).toBe(true);
    } finally {
      unstarted.panel.dispose();
    }
  });

  it("与状态栏/命令面板 thinking 选择器同一数据面（chatPanel 路由 → bridge.listThinkingLevels 源码锚）", () => {
    const src = readRepo("src/panel/chatPanel.ts");
    // 【批 P7（#200）重锚】this.bridge.listThinkingLevels() → requireBridge 归一
    // （桥池活动指针——单实例/池两形态同源数据面）
    expect(src).toContain("this.requireBridge()?.listThinkingLevels()");
    expect(src).toContain("thinking_levels"); // 宿主回推面
  });
});

// ---------- ② browse_setting_path（piPath 路径浏览） ----------

describe("Issue #60 browse_setting_path：piPath 路径浏览（vscode showOpenDialog 通道）", () => {
  it("浏览请求 → showOpenDialog 单文件选择形态（canSelectMany/Files/folders false/true/false）", async () => {
    resetHarness();
    await h.dispatch({ kind: "browse_setting_path", key: "piPath" });
    expect(__openDialogCalls).toHaveLength(1);
    expect(__openDialogCalls[0]).toMatchObject({ canSelectMany: false, canSelectFiles: true, canSelectFolders: false });
  });

  it("选中文件 → settings_path_picked { key, path: fsPath } 回推（写入提交留 webview 侧 update_setting）", async () => {
    resetHarness();
    __setTestOpenDialogResult([{ fsPath: "/opt/pi/bin/pi" }]);
    await h.dispatch({ kind: "browse_setting_path", key: "piPath" });
    const frames = h.hostPosts.filter((m): m is PathPickedMsg => m.kind === "settings_path_picked");
    expect(frames).toHaveLength(1);
    expect(frames[0]).toMatchObject({ key: "piPath", path: "/opt/pi/bin/pi" });
    // 浏览通道不直接写入配置仓（提交面 = webview 收到回填后走既有 update_setting）
    expect(h.hostPosts.some((m) => m.kind === "settings_state")).toBe(false);
  });

  it("用户取消（showOpenDialog = undefined）→ settings_path_picked path=null（零写入）", async () => {
    resetHarness();
    __setTestOpenDialogResult(undefined);
    await h.dispatch({ kind: "browse_setting_path", key: "piPath" });
    const frames = h.hostPosts.filter((m): m is PathPickedMsg => m.kind === "settings_path_picked");
    expect(frames).toHaveLength(1);
    expect(frames[0].path).toBeNull();
  });

  it("非 piPath 键 → 零 showOpenDialog 调用零回推（未知键不杜撰）", async () => {
    resetHarness();
    await h.dispatch({ kind: "browse_setting_path", key: "sendMode" });
    expect(__openDialogCalls).toHaveLength(0);
    expect(h.hostPosts.filter((m): m is PathPickedMsg => m.kind === "settings_path_picked")).toHaveLength(0);
  });

  it("浏览面与作用域路由正交（browse 通道零 settings_state 扰动）；写入落点仍由 update_setting 承担", async () => {
    resetHarness();
    __setTestOpenDialogResult([{ fsPath: "/x/pi" }]);
    await h.dispatch({ kind: "browse_setting_path", key: "piPath" });
    await h.dispatch({ kind: "update_setting", key: "piPath", value: "/x/pi", scope: "workspace" });
    expect(h.hostPosts.some((m) => m.kind === "settings_state")).toBe(true); // 仅写入闭环回推
  });
});

// ---------- ③ 协议演进源码锚（恰两条 webview→宿主 + 恰两条宿主→webview） ----------

describe("Issue #60 协议演进源码锚（四新成员恰各一条 + #59 四成员不动摇）", () => {
  it("messages.ts：#60 四新成员各恰一条；#59 四成员计数不变（叠加不替换）", () => {
    const src = readRepo("src/panel/messages.ts");
    for (const kind of ["request_thinking_levels", "browse_setting_path", "thinking_levels", "settings_path_picked"]) {
      const defs = src.match(new RegExp(`kind: "${kind}"`, "g")) ?? [];
      expect(defs.length, `${kind} 定义 ${defs.length} 处`).toBe(1);
    }
    for (const kind of ["settings_state", "request_settings", "update_setting", "reset_setting"]) {
      const defs = src.match(new RegExp(`kind: "${kind}"`, "g")) ?? [];
      expect(defs.length, `${kind}（#59）定义 ${defs.length} 处`).toBe(1);
    }
  });

  it("#59 设置屏结构兼容锚（分组/作用域/读写闭环不动）：SETTINGS_KEYS 七键 + CONFIG_PUSH 四键清单不变", () => {
    const src = readRepo("src/panel/chatPanel.ts");
    for (const key of ["piRuntime", "piPath", "thinkingDefault", "outputTailLines", "pasteBadgeThreshold", "pinnedModels", "sendMode"]) {
      expect(src).toContain(`"${key}"`);
    }
    expect(src).toContain('"outputTailLines"');
    expect(src).toContain('"pinnedModels"');
    // 作用域路由与回读闭环在位（规则②③宿主面零改动锚）
    expect(src).toContain("resolveSettingsScope(msg.scope)");
    expect(src).toContain("this.pushSettingsState()");
  });
});
