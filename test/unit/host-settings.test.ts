// Issue #59（TASK-036）宿主面单测——设置屏 settings 读写协议 × 作用域路由三规则：
//   · 读取通道：open_settings 语义升级（快照回发，零系统设置跳转——源码锚）+ request_settings
//     同源（屏内刷新/双轨重同步入口）；写入后恒回推 settings_state（读写即时生效闭环）。
//   · 规则①（读取解析）：生效值 = workspaceValue > globalValue > 默认；items 携生效值/
//     来源作用域/双侧原始值（徽标与双轨展示的数据面）。
//   · 规则②（写入路由）：update_setting 显式 target → ConfigurationTarget 档位落点
//     （workspace / global 双档各自落点断言）。
//   · 规则③（无工作区降级）：workspace 目标在无工作区面板上降级全局落点 +
//     settings_state.workspaceScopeAvailable = false（webview 工作区档禁用同面）。
//   · 重置通道：reset_setting = update(key, undefined) 删档（恢复上层/默认值）。
//   · 即时生效面：SETTINGS_CONFIG_PUSH_KEYS 键写后 config 消息重推（webview 消费四字段），
//     非消费键（启动期取值类）零重推零扰动。
// 链路口径：真实 ChatPanel.handleWebviewMessage（resolveWebviewView 挂接路由全集）× 真实
//   PiBridge × FakeRpcClient × vscode-stub 双档内存配置仓（注入/断言缝：
//   __setTestConfiguration / __getTestConfigurationValue——不加载 webview bundle，webview
//   路由/行渲染/写入提交行为在 test/unit/webview-settings-screen.test.ts）。

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import { PiBridge, type SessionWatcherLike } from "../../src/bridge/piBridge";
import type { ResolvedRuntime } from "../../src/bridge/rpcTransport";
import type { HostToWebview, SettingsItemState } from "../../src/panel/messages";
import { type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";
import { FakeRpcClient } from "../helpers/fake-rpc-client";
import { __getTestConfigurationValue, __setTestConfiguration } from "../helpers/vscode-stub";
import { readConfig } from "../../src/util/config";

const runtime: ResolvedRuntime = { source: "bundled", command: "node", baseArgs: ["/tmp/cli.js"], detail: "test" };
const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-host-settings-"));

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

type SettingsStateMsg = Extract<HostToWebview, { kind: "settings_state" }>;
type ConfigMsg = Extract<HostToWebview, { kind: "config" }>;

interface Harness {
  panel: ChatPanel;
  logger: MemoryLogger;
  hostPosts: HostToWebview[];
  dispatch(raw: unknown): Promise<void>;
  states(): SettingsStateMsg[];
  configs(): ConfigMsg[];
}

function makePanel(noWorkspace: boolean): Harness {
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
    // getConfig 同生产语义：活读 vscode 配置面（即时生效断言面 —— readConfig 归一后消费）
    (): SdysyhjConfig => readConfig((key) => __getTestConfigurationValue(`sdysyhj.${key}`, "workspace") ?? __getTestConfigurationValue(`sdysyhj.${key}`, "global")),
    workDir,
    noWorkspace,
    undefined,
    () => null
  );
  panel.resolveWebviewView({ webview: fakeWebview } as never);
  return {
    panel,
    logger,
    hostPosts,
    dispatch: async (raw) => {
      hostHandler?.(raw);
      await flush();
    },
    states: () => hostPosts.filter((m): m is SettingsStateMsg => m.kind === "settings_state"),
    configs: () => hostPosts.filter((m): m is ConfigMsg => m.kind === "config"),
  };
}

let ws: Harness; // 有工作区面板（noWorkspace = false）
let nw: Harness; // 无工作区面板（noWorkspace = true，规则③降级面）

beforeAll(() => {
  ws = makePanel(false);
  nw = makePanel(true);
});

afterAll(() => {
  ws.panel.dispose();
  nw.panel.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

const KEY_ORDER = ["piRuntime", "piPath", "thinkingDefault", "outputTailLines", "pasteBadgeThreshold", "pinnedModels", "sendMode"];

/**
 * Issue #102/TASK-059（总调度裁决 2026-12-22 选项 A）：高级宿主档旋钮豁免面（具名常量）——
 * rpcSessionOpTimeoutMs 为宿主技术档（会话重建 RPC 超时），VS Code 原生设置编辑器完整可见可编辑；
 * 本批 webview UI 域禁改纪律维持（内置设置屏不加第 8 行），后续若需 UI 化走新 Issue。
 * 政策语义保持收紧：任何新增键必须进 KEY_ORDER（设置屏行）或显式加入本常量，二选一零静默通道
 * （豁免具名化后，后续键再入豁免须显式改本常量——可审计、可 grep，非一锤子暗门）。
 */
const ADVANCED_HOST_ONLY_KEYS: string[] = ["rpcSessionOpTimeoutMs"];

/** 快照断言基线：注入三档形态（workspace 覆盖 / 仅全局 / 全默认）——规则①三面全覆盖。 */
const SEED = {
  "sdysyhj.piRuntime": { global: "path", workspace: "bundled" },
  "sdysyhj.piPath": { global: "/usr/bin/pi" },
  "sdysyhj.pinnedModels": { global: ["anthropic/claude-sonnet-4-5"] },
};

const resetWs = (): void => {
  ws.hostPosts.length = 0;
  __setTestConfiguration(SEED);
};

// ---------- 读取通道（open_settings 语义升级 + request_settings 同源） ----------

describe("Issue #59 读取通道：open_settings 语义升级（快照回发，零系统设置跳转）", () => {
  it("open_settings → settings_state 回推：7 键齐备（package.json contributes 同序）+ workspaceScopeAvailable=true", async () => {
    resetWs();
    await ws.dispatch({ kind: "open_settings" });
    const states = ws.states();
    expect(states).toHaveLength(1);
    expect(states[0].items.map((i) => i.key)).toEqual(KEY_ORDER);
    expect(states[0].workspaceScopeAvailable).toBe(true);
    // 语义升级源码锚：⚙ 不再跳转 workbench 系统设置（内置屏替代跳转；原生 UI 保留为存储层）。
    // Issue #66/R-56 升级：chatPanel 单文件锚 → 全仓锚（死代码 openSettings 已删，
    // workbench.action.openSettings 全仓零命中 = 源码锚可升级全仓 grep）
    expect(readRepo("src/panel/chatPanel.ts")).not.toContain("workbench.action.openSettings");
    expect(readRepo("src/panel/chatPanel.ts")).toContain('case "open_settings":');
    expect(readRepo("src/panel/hostActions.ts")).not.toContain("openSettings");
  });

  it("request_settings → 同源快照（屏内刷新/双轨重同步入口，同一切换面回推）", async () => {
    resetWs();
    await ws.dispatch({ kind: "request_settings" });
    expect(ws.states()).toHaveLength(1);
    expect(ws.states()[0].items).toHaveLength(7);
  });
});

// ---------- 规则①：读取解析（workspace > global > 默认） ----------

describe("Issue #59 规则①（读取解析：生效值/来源/双侧原始值三面）", () => {
  it("workspaceValue 在场 → 生效值 = 工作区值 + 来源 workspace；globalValue/原始值两侧随行", async () => {
    resetWs();
    await ws.dispatch({ kind: "request_settings" });
    const item = ws.states()[0].items.find((i) => i.key === "piRuntime") as SettingsItemState;
    expect(item.value).toBe("bundled"); // 工作区覆盖全局
    expect(item.effectiveScope).toBe("workspace");
    expect(item.globalValue).toBe("path");
    expect(item.workspaceValue).toBe("bundled");
  });

  it("仅 globalValue → 生效值 = 全局值 + 来源 global；两侧均未设 → value=undefined + 来源 default", async () => {
    resetWs();
    await ws.dispatch({ kind: "request_settings" });
    const piPath = ws.states()[0].items.find((i) => i.key === "piPath") as SettingsItemState;
    expect(piPath.value).toBe("/usr/bin/pi");
    expect(piPath.effectiveScope).toBe("global");
    expect(piPath.workspaceValue).toBeUndefined();
    const sendMode = ws.states()[0].items.find((i) => i.key === "sendMode") as SettingsItemState;
    expect(sendMode.value).toBeUndefined();
    expect(sendMode.effectiveScope).toBe("default");
    expect(sendMode.globalValue).toBeUndefined();
    expect(sendMode.workspaceValue).toBeUndefined();
  });

  it("数组型（pinnedModels）原样透传（消费侧过滤归一独立承担，读取面零改写——双轨同源显示原值）", async () => {
    resetWs();
    await ws.dispatch({ kind: "request_settings" });
    const pinned = ws.states()[0].items.find((i) => i.key === "pinnedModels") as SettingsItemState;
    expect(pinned.value).toEqual(["anthropic/claude-sonnet-4-5"]);
    expect(pinned.effectiveScope).toBe("global");
  });
});

// ---------- 规则②：写入路由（显式作用域 → 档位落点） ----------

describe("Issue #59 规则②（写入路由：update_setting 显式 target → ConfigurationTarget 档位落点）", () => {
  it("target=workspace → 工作区档落点 + 写后回读闭环（settings_state 恒回推 + 日志留痕）", async () => {
    resetWs();
    await ws.dispatch({ kind: "update_setting", key: "sendMode", value: "followUp", scope: "workspace" });
    expect(__getTestConfigurationValue("sdysyhj.sendMode", "workspace")).toBe("followUp");
    expect(__getTestConfigurationValue("sdysyhj.sendMode", "global")).toBeUndefined(); // 零跨档污染
    expect(ws.states()).toHaveLength(1); // 写后回读（读写即时生效闭环）
    const item = ws.states()[0].items.find((i) => i.key === "sendMode") as SettingsItemState;
    expect(item.value).toBe("followUp");
    expect(item.effectiveScope).toBe("workspace");
    expect(ws.logger.lines.some((l) => l.includes("设置更新") && l.includes("sendMode") && l.includes("workspace"))).toBe(true);
  });

  it("target=global → 全局档落点；工作区覆盖在场时生效值仍 = 工作区值（规则①读取链不动摇）", async () => {
    resetWs();
    await ws.dispatch({ kind: "update_setting", key: "piRuntime", value: "auto", scope: "global" });
    expect(__getTestConfigurationValue("sdysyhj.piRuntime", "global")).toBe("auto");
    expect(__getTestConfigurationValue("sdysyhj.piRuntime", "workspace")).toBe("bundled"); // 工作区值不被写穿
    const item = ws.states()[0].items.find((i) => i.key === "piRuntime") as SettingsItemState;
    expect(item.value).toBe("bundled"); // 生效值 = 工作区覆盖（写入全局档不改变生效值——与原生 UI 同源语义）
  });

  it("数组值写入原样落档（pinnedModels 逐行清单）", async () => {
    resetWs();
    await ws.dispatch({ kind: "update_setting", key: "pinnedModels", value: ["openai/gpt-5", "anthropic/claude-sonnet-4-5"], scope: "global" });
    expect(__getTestConfigurationValue("sdysyhj.pinnedModels", "global")).toEqual(["openai/gpt-5", "anthropic/claude-sonnet-4-5"]);
  });
});

// ---------- 规则③：无工作区降级 ----------

describe("Issue #59 规则③（无工作区 → workspace 目标降级全局 + 可写性回发）", () => {
  it("无工作区面板 + target=workspace → 全局档落点（工作区档零写入）+ workspaceScopeAvailable=false", async () => {
    __setTestConfiguration({});
    nw.hostPosts.length = 0;
    await nw.dispatch({ kind: "update_setting", key: "piPath", value: "/usr/local/bin/pi", scope: "workspace" });
    expect(__getTestConfigurationValue("sdysyhj.piPath", "global")).toBe("/usr/local/bin/pi"); // 降级落点
    expect(__getTestConfigurationValue("sdysyhj.piPath", "workspace")).toBeUndefined();
    expect(nw.states()[0].workspaceScopeAvailable).toBe(false); // webview 工作区档禁用同面
    expect(nw.logger.lines.some((l) => l.includes("设置更新") && l.includes("piPath") && l.includes("global"))).toBe(true); // 落点留痕
  });

  it("有工作区面板 workspaceScopeAvailable=true（降级面与常规面互斥锚）", async () => {
    resetWs();
    await ws.dispatch({ kind: "request_settings" });
    expect(ws.states()[0].workspaceScopeAvailable).toBe(true);
  });
});

// ---------- 重置通道（reset_setting = update(key, undefined)） ----------

describe("Issue #59 重置通道：reset_setting 删档恢复上层值", () => {
  it("工作区档删除 → 生效回落全局值（规则①链重解析）", async () => {
    resetWs();
    await ws.dispatch({ kind: "reset_setting", key: "piRuntime", scope: "workspace" });
    expect(__getTestConfigurationValue("sdysyhj.piRuntime", "workspace")).toBeUndefined();
    expect(__getTestConfigurationValue("sdysyhj.piRuntime", "global")).toBe("path");
    const item = ws.states()[0].items.find((i) => i.key === "piRuntime") as SettingsItemState;
    expect(item.value).toBe("path");
    expect(item.effectiveScope).toBe("global");
  });

  it("全局档删除 → 回落默认档（value=undefined + 来源 default）", async () => {
    resetWs();
    await ws.dispatch({ kind: "reset_setting", key: "pinnedModels", scope: "global" });
    expect(__getTestConfigurationValue("sdysyhj.pinnedModels", "global")).toBeUndefined();
    const item = ws.states()[0].items.find((i) => i.key === "pinnedModels") as SettingsItemState;
    expect(item.value).toBeUndefined();
    expect(item.effectiveScope).toBe("default");
  });
});

// ---------- 即时生效（config 重推面） ----------

describe("Issue #59 即时生效：webview 消费面键写后 config 重推（非消费键零扰动）", () => {
  it("pasteBadgeThreshold（消费键）写入 → settings_state + config 双回推，config 载荷携带新值", async () => {
    resetWs();
    await ws.dispatch({ kind: "update_setting", key: "pasteBadgeThreshold", value: 30, scope: "workspace" });
    expect(ws.states()).toHaveLength(1);
    const configs = ws.configs();
    expect(configs).toHaveLength(1);
    expect(configs[0].pasteBadgeThreshold).toBe(30);
  });

  it("sendMode（消费键）写入 → config 重推携带新 sendMode（插话模式缺省即时同步）", async () => {
    resetWs();
    await ws.dispatch({ kind: "update_setting", key: "sendMode", value: "followUp", scope: "global" });
    expect(ws.configs()[0].sendMode).toBe("followUp");
  });

  it("piPath（启动期取值键）写入 → 仅 settings_state 回推，config 零重推零扰动", async () => {
    resetWs();
    await ws.dispatch({ kind: "update_setting", key: "piPath", value: "/usr/local/bin/pi", scope: "global" });
    expect(ws.states()).toHaveLength(1);
    expect(ws.configs()).toHaveLength(0);
  });
});

// ---------- 协议演进源码锚（恰四条新成员 + 禁改 bridge/render 域） ----------

describe("Issue #59 协议演进源码锚（settings 读写协议恰四条新成员 + 域纪律）", () => {
  it("messages.ts：settings_state / request_settings / update_setting / reset_setting 各恰一条", () => {
    const src = readRepo("src/panel/messages.ts");
    for (const kind of ["settings_state", "request_settings", "update_setting", "reset_setting"]) {
      const defs = src.match(new RegExp(`kind: "${kind}"`, "g")) ?? [];
      expect(defs.length, `${kind} 定义 ${defs.length} 处`).toBe(1);
    }
  });

  it("bridge/render 域零污染（写域纪律）：设置读写通道不进 pi 链路与渲染子模块", () => {
    for (const rel of ["src/bridge/piBridge.ts", "src/bridge/rpcClient.ts", "webview/render/messages.ts"]) {
      const src = readRepo(rel);
      for (const kind of ["settings_state", "request_settings", "update_setting", "reset_setting"]) {
        expect(src, `${rel} 不应含 ${kind}`).not.toContain(`"${kind}"`);
      }
    }
  });

  it("键清单与 package.json contributes 同源（7 键零漏 + 高级宿主档显式豁免——设置屏不静默缺行）", () => {
    const pkg = JSON.parse(readRepo("package.json")) as { contributes: { configuration: { properties: Record<string, unknown> } } };
    const declared = Object.keys(pkg.contributes.configuration.properties).map((k) => k.replace(/^sdysyhj\./, "")).sort();
    expect(declared).toEqual([...KEY_ORDER, ...ADVANCED_HOST_ONLY_KEYS].sort());
    const chatPanelSrc = readRepo("src/panel/chatPanel.ts");
    for (const key of KEY_ORDER) {
      expect(chatPanelSrc).toContain(`"${key}"`);
    }
    // 豁免键不进内置设置屏（webview UI 域本批禁改，#102 裁决选项 A）；
    // VS Code 原生设置编辑器完整可见可编辑（contributes 声明面）。
    expect(chatPanelSrc).not.toContain('"rpcSessionOpTimeoutMs"');
  });
});
