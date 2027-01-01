// Issue #216（TASK-110 批 P17）模型名称优先展示单测：model_info 协议扩容（name?/provider?
// 字段级增量）+ piBridge 透传（get_state 权威腿 + models_list 查表腿）+ 底部钮/菜单行
// 名称首段展示（三段回退链：名称首段 → id 末段 → id 全串）+ #95 title/aria 完整 ref 语义
// 保持 + 状态栏同步面双端单源对齐。
// 断言口径（Issue #216 验收 ①~⑤）：
//   ① 底部钮与菜单行展示名称首段（「Model X5.3 · Route · Relay」→「Model X5.3」）；
//      多段网关 id（relay-prefix/route-token/model-x5.3）不再整串直显；
//   ② 名称缺失回退链三段逐级断言（L1 名称首段 / L2 id 末段 / L3 id 全串）；
//   ③ title/aria-label 完整 ref 语义保持（#95 口径零触碰——底部钮与菜单行双面）；
//   ④ 协议面留痕：model_info 成员 name?/provider? 字段级增量（union 成员计数零变化——
//      protocol-members-batchP8 门禁另跑亲证）；
//   ⑤ 菜单纯展示面手术零行为回退：搜索域/匹配键 data-model-ref/勾选保持锚。
// 挂载口径：ChatPanel.getHtml 真实模板 → jsdom body → 冻结入口源码直载
// （model-rich-row 同链路）；bridge 面 = FakeRpcClient 注入（piBridge.test 同口径）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import { PiBridge, type BridgeEvent } from "../../src/bridge/piBridge";
import type { ResolvedRuntime } from "../../src/bridge/rpcTransport";
import type { ModelInfo } from "../../src/bridge/protocol";
import { FakeRpcClient } from "../helpers/fake-rpc-client";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";
import { modelDisplayText as extModelDisplayText } from "../../src/extension";

// jsdom 环境内 URL 构造器按 document base 解析、Node fileURLToPath 品牌检查不兼容——对
// import.meta.url（file://）做字符串归一（先例 = composer-batch-a.test.ts 同口径）。
function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-model-name-p17-"));
const sent: unknown[] = [];
let panel: ChatPanel | null = null;
/** webview 侧格式化单源（modelMenu.ts 导出——beforeAll 模板挂载后动态直载）。 */
let webviewDisplay: ((name: string | undefined, ref: string) => string) | undefined;

beforeAll(async () => {
  const fakeWebview = {
    cspSource: "https://test.vscode-cdn.net",
    asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
    options: {},
    html: "",
    postMessage: (): Promise<boolean> => Promise.resolve(true),
    onDidReceiveMessage: (): { dispose(): void } => ({ dispose(): void {} }),
  };
  const bridge = { onAny: (): (() => void) => () => {} } as never;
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
  const bodyHtml = fakeWebview.html
    .slice(fakeWebview.html.indexOf("<body"), fakeWebview.html.indexOf("</body>"))
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/^<body[^>]*>/, "");
  document.body.innerHTML = bodyHtml;
  (window.Element.prototype as unknown as Record<string, unknown>).scrollIntoView = () => {};
  (window as unknown as Record<string, unknown>).requestAnimationFrame = (cb: (t: number) => void) =>
    setTimeout(() => cb(Date.now()), 0);
  (window as unknown as Record<string, unknown>).acquireVsCodeApi = () => ({
    postMessage: (m: unknown): void => {
      sent.push(structuredClone(m));
    },
    getState: (): undefined => undefined,
    setState: (): void => {},
  });
  await import("../../webview/main");
  webviewDisplay = (await import("../../webview/main/modelMenu")).modelDisplayText;
});

afterAll(() => {
  panel?.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

// ---------- DOM 引用与驱动 ----------

const modelBtnEl = (): HTMLButtonElement => document.getElementById("model-selector") as HTMLButtonElement;
const modelNameEl = (): HTMLElement => document.getElementById("model-selector-name") as HTMLElement;
const modelMenuEl = (): HTMLElement => document.getElementById("model-menu") as HTMLElement;

function setRunState(state: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
}

function sendModelInfo(model: string, thinkingLevel = "off", name?: string): void {
  window.dispatchEvent(
    new MessageEvent("message", {
      data: { kind: "model_info", model, thinkingLevel, sessionName: "p17 锚会话", ...(name !== undefined ? { name } : {}) },
    })
  );
}

function sendModels(models: unknown[]): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "models_list", models } }));
}

function sendSetModelFailed(provider: string, modelId: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "set_model_failed", provider, modelId } }));
}

function openMenu(): void {
  setRunState("idle");
  if (!modelMenuEl().hidden) modelBtnEl().click(); // 已开则先关（防前置用例遗留开态——model-rich-row 同口径）
  modelBtnEl().click();
}

const rowNames = (): string[] => [...modelMenuEl().querySelectorAll(".model-item-name")].map((n) => n.textContent ?? "");
const rows = (): HTMLElement[] => [...modelMenuEl().querySelectorAll(".model-item")] as HTMLElement[];

/** Issue 正文示例口径：多段网关自定义中转形态（provider 下单 id 自带多段）。 */
const GATEWAY_REF = "relay/relay-prefix/route-token/model-x5.3";
/** Issue 正文示例名称构造格式（「·」分段——首段 = 展示面）。 */
const GATEWAY_NAME = "Model X5.3 · Route · Relay";

// ---------- ①② 底部钮：名称首段 + 三段回退链 + #95 保持 ----------

describe("Issue #216 ①② 底部钮名称首段展示 + 回退链三段逐级断言", () => {
  it("L1 名称首段：model_info.name 携名称 → 底部钮展示首段（「Model X5.3 · Route · Relay」→「Model X5.3」）", () => {
    sendModelInfo(GATEWAY_REF, "high", GATEWAY_NAME);
    expect(modelNameEl().textContent).toBe("Model X5.3");
  });

  it("L2 id 末段：名称缺失 + 多段网关 id → 末段直显（不再整串直显——正文验收①后半）", () => {
    sendModelInfo("relay/relay-prefix/route-token/model-z9", "off"); // 换 ref 无名（名称清洗后纯回退链面）
    expect(modelNameEl().textContent).toBe("model-z9");
    expect(modelNameEl().textContent).not.toContain("relay-prefix"); // 整串直显形态断红（变异③锚同款）
  });

  it("L2 单分隔常规 ref：名称缺失 → 首分隔位后段（既有 #179 行为面保持）", () => {
    sendModelInfo("anthropic/claude-opus", "off");
    expect(modelNameEl().textContent).toBe("claude-opus");
  });

  it("L3 id 全串：名称缺失 + 无分隔符自定义形态 → 整串显示（回退链终点）", () => {
    sendModelInfo("glm-4.7", "off");
    expect(modelNameEl().textContent).toBe("glm-4.7");
  });

  it("名称无「·」整串即首段；名称首段空白（「· Route」形态）→ 视同缺失落 L2", () => {
    sendModelInfo("prov/plain-model", "off", "Plain Model Name");
    expect(modelNameEl().textContent).toBe("Plain Model Name");
    sendModelInfo("prov/plain-model", "off", "· Route");
    expect(modelNameEl().textContent).toBe("plain-model");
  });

  it("③ #95 口径保持：title/aria-label 保完整 ref 全串（名称展示零触碰语义面）", () => {
    sendModelInfo(GATEWAY_REF, "high", GATEWAY_NAME);
    expect(modelBtnEl().getAttribute("title")).toBe(GATEWAY_REF);
    expect(modelBtnEl().getAttribute("aria-label")).toContain(GATEWAY_REF); // 「当前模型：{ref} · thinking …」全串在位
  });

  it("名称为 ref 键属性：同 ref 无名重发（chatPanel 快照合成面口径）不清洗既有名称", () => {
    sendModelInfo(GATEWAY_REF, "high", GATEWAY_NAME);
    sendModelInfo(GATEWAY_REF, "high"); // 无 name 重发（冷启重放面——禁写域 chatPanel 三字段形态）
    expect(modelNameEl().textContent).toBe("Model X5.3");
  });

  it("ref 变更无名 → 名称清洗（新 ref 名称未知 → 落回退链，不滞留旧 ref 名称）", () => {
    sendModelInfo(GATEWAY_REF, "off", GATEWAY_NAME);
    sendModelInfo("prov/other-model", "off"); // 换 ref 无名
    expect(modelNameEl().textContent).toBe("other-model");
  });

  it("乐观切换携名称（ModelSummary.name 源）：选中帧底部钮即显名称首段；失败回滚携回滚位名称", () => {
    sendModelInfo("prov/alpha", "off", "Alpha One");
    sendModels([
      { id: "alpha", provider: "prov", name: "Alpha One" },
      { id: "beta", provider: "prov", name: "Beta Two · Plus" },
    ]);
    openMenu();
    (modelMenuEl().querySelector('.model-item[data-model-ref="prov/beta"]') as HTMLElement).click();
    expect(modelNameEl().textContent).toBe("Beta Two"); // 乐观帧名称首段（#135 即时呈现语义承接）
    sendSetModelFailed("prov", "beta");
    expect(modelNameEl().textContent).toBe("Alpha One"); // 回滚恢复回滚位名称（回退位名称随链恢复）
  });

  it("「(未设置模型)」占位语义零变化（model 空串不落回退链）", () => {
    sendModelInfo("", "off");
    expect(modelNameEl().textContent).toBe("(未设置模型)");
  });
});

// ---------- ①③ 菜单行行名 name 口径（#179 修订）+ 纯展示面手术 ----------

describe("Issue #216 ①③⑤ 菜单行行名 name 优先（#179 口径修订——行名面纯展示手术）", () => {
  it("行名 = 名称首段（名称在位行）+ 多段网关 id 行无名落末段；title/aria/data-model-ref 完整 ref 三锚保持", () => {
    sendModels([
      { id: "model-x5.3", provider: "relay-prefix/route-token", name: GATEWAY_NAME }, // 多段网关 id（id 自带段）
      { id: "plain", provider: "prov", name: "Plain Model Name" }, // 单段 id + 名称
      { id: "bare", provider: "prov" }, // 无名称 → L2/L3
    ]);
    openMenu();
    expect(rowNames().sort()).toEqual(["Model X5.3", "Plain Model Name", "bare"].sort());
    for (const row of rows()) {
      const ref = row.getAttribute("data-model-ref") as string;
      expect(row.getAttribute("aria-label")).toBe(ref); // #95/#179 可达性语义面零触碰
      expect((row.querySelector(".model-item-name") as HTMLElement).title).toBe(ref); // 悬停兜底全名
    }
    document.body.click();
  });

  it("⑤ 搜索域零回退：provider/id/name 三域命中行为保持（label 命中行照常呈现——展示文本换名不换匹配）", () => {
    sendModels([
      { id: "gpt-x", provider: "openai", name: "GPT X" },
      { id: "sonnet", provider: "anthropic", name: "Claude Sonnet" },
    ]);
    openMenu();
    const search = modelMenuEl().querySelector("#model-search") as HTMLInputElement;
    search.value = "sonnet"; // label 域命中（id 子串）
    search.dispatchEvent(new Event("input", { bubbles: true }));
    expect(modelMenuEl().querySelectorAll(".model-item").length).toBe(1);
    expect(rowNames()[0]).toBe("Claude Sonnet"); // 命中行呈现（行名 = 名称口径——匹配域不动）
    search.value = "GPT X"; // name 域命中
    search.dispatchEvent(new Event("input", { bubbles: true }));
    expect(modelMenuEl().querySelectorAll(".model-item").length).toBe(1);
    search.value = ""; // 空 = 全量
    search.dispatchEvent(new Event("input", { bubbles: true }));
    expect(modelMenuEl().querySelectorAll(".model-item").length).toBe(2);
    document.body.click();
  });

  it("⑤ 勾选/选中派发零回退：行点击 set_model 通道载荷（provider/modelId 原始字段——非展示文本派生）", () => {
    sendModelInfo("prov/alpha", "off");
    sendModels([{ id: "alpha", provider: "prov", name: "Alpha One" }, { id: "beta", provider: "prov", name: "Beta Two" }]);
    openMenu();
    sent.length = 0;
    (modelMenuEl().querySelector('.model-item[data-model-ref="prov/beta"]') as HTMLElement).click();
    const setModel = sent.find((m) => (m as { kind?: string }).kind === "set_model") as { provider: string; modelId: string };
    expect(setModel).toEqual({ kind: "set_model", provider: "prov", modelId: "beta" });
    document.body.click();
  });

  it("警示行（不可用置顶引用）= 诊断面保完整 ref（#179 同构未触碰——非行名面）", () => {
    window.dispatchEvent(
      new MessageEvent("message", {
        data: { kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", pinnedModels: ["missing/ghost"] },
      })
    );
    sendModels([{ id: "alpha", provider: "prov", name: "Alpha One" }]);
    openMenu();
    const warns = [...modelMenuEl().querySelectorAll(".model-item-warn")].map((w) => w.textContent);
    expect(warns).toEqual(["missing/ghost · 当前不可用"]);
    document.body.click();
  });
});

// ---------- ④ piBridge 透传 + name 供给链双腿 ----------

const runtime: ResolvedRuntime = { source: "bundled", command: "node", baseArgs: ["/tmp/cli.js"], detail: "test" };

function makeBridge(initialModel?: ModelInfo): { bridge: PiBridge; fake: FakeRpcClient; events: BridgeEvent[] } {
  const events: BridgeEvent[] = [];
  const fake = new FakeRpcClient();
  if (initialModel !== undefined) fake.state.model = initialModel;
  const bridge = new PiBridge({
    cwd: "/tmp",
    runtime,
    createClient: () => fake,
    logger: new MemoryLogger(),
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
  bridge.onAny((event) => events.push(event));
  return { bridge, fake, events };
}

const lastModelInfo = (events: BridgeEvent[]): Record<string, unknown> | undefined =>
  (events.filter((e) => e.kind === "model_info").pop() as Record<string, unknown> | undefined) ?? undefined;

describe("Issue #216 ④ piBridge emitModelInfo 透传（供给链：get_state 权威腿 + models_list 查表腿）", () => {
  it("get_state 权威腿：state.model.name/provider 保留透传（拼接 ref 丢弃面复位承接）", async () => {
    const { bridge, events } = makeBridge({ id: "model-x5.3", provider: "relay-prefix/route-token", name: GATEWAY_NAME });
    await bridge.start();
    const info = lastModelInfo(events)!;
    expect(info.model).toBe("relay-prefix/route-token/model-x5.3");
    expect(info.name).toBe(GATEWAY_NAME);
    expect(info.provider).toBe("relay-prefix/route-token");
    expect(bridge.getModelInfo().name).toBe(GATEWAY_NAME); // 状态栏同步面消费（extension refreshStatusBar）
    await bridge.dispose();
  });

  it("字段缺省不虚构：get_state 无 name → 事件不携 name 字段（回退链消费面口径）", async () => {
    const { bridge, events } = makeBridge({ id: "mock-beta", provider: "mock" });
    await bridge.start();
    const info = lastModelInfo(events)!;
    expect(info.model).toBe("mock/mock-beta");
    expect(info).not.toHaveProperty("name");
    expect(bridge.getModelInfo().name).toBeUndefined();
    await bridge.dispose();
  });

  it("models_list 查表腿：listModels 拉取后当前 ref 命中 → 名称刷新 + 补发 model_info（冷启快照无名兜底通道）", async () => {
    const { bridge, fake, events } = makeBridge({ id: "mock-beta", provider: "mock" });
    await bridge.start();
    fake.availableModels = [{ id: "mock-beta", provider: "mock", name: "Beta Display" }];
    await bridge.listModels();
    const infos = events.filter((e) => e.kind === "model_info");
    expect(infos.length).toBe(2); // 启动 1 + 查表补发 1
    expect(lastModelInfo(events)!.name).toBe("Beta Display");
    await bridge.dispose();
  });

  it("查表未命中 = 字段缺省不虚构 + 零补发（ref 不在列表 → 事件计数不变）", async () => {
    const { bridge, fake, events } = makeBridge({ id: "mock-alpha", provider: "mock" });
    await bridge.start();
    const before = events.filter((e) => e.kind === "model_info").length;
    fake.availableModels = [{ id: "other", provider: "mock", name: "Unrelated" }]; // 当前 ref 未命中
    await bridge.listModels();
    expect(events.filter((e) => e.kind === "model_info").length).toBe(before); // 零补发
    expect(lastModelInfo(events)!).not.toHaveProperty("name");
    await bridge.dispose();
  });

  it("get_state 权威覆盖：换模型后 get_state 无名 → 名称清洗（不滞留旧模型名称）", async () => {
    const { bridge, fake, events } = makeBridge({ id: "mock-alpha", provider: "mock", name: "Alpha Display" });
    await bridge.start();
    fake.state.model = { id: "mock-alpha", provider: "mock" }; // 换向后 get_state 无名（权威覆盖面）
    await bridge.setModel("mock", "mock-beta");
    expect(lastModelInfo(events)!.model).toBe("mock/mock-beta");
    expect(lastModelInfo(events)!).not.toHaveProperty("name"); // 旧名称清洗
    await bridge.dispose();
  });
});

// ---------- ④ 协议面源锚 + 双端单源对齐（状态栏同步面） ----------

describe("Issue #216 ④ 协议面留痕 + 双端格式化单源对齐（状态栏同步面）", () => {
  it("协议字段级增量源锚：model_info 成员 name?/provider? 可选字段在位（union 成员零变化）", () => {
    const src = read("src/panel/messages.ts");
    const member = src.match(/kind: "model_info";[\s\S]*?\n    \}/)?.[0] ?? "";
    expect(member).not.toBe("");
    expect(member).toContain("name?: string;");
    expect(member).toContain("provider?: string;");
    expect(member).toContain("model: string;"); // 既有三必字段零变化
  });

  it("webview 单源导出在位：modelMenu.modelDisplayText（main.ts 底部钮与菜单行共源；旧函数退役零残留）", () => {
    expect(typeof webviewDisplay).toBe("function");
    const menuSrc = read("webview/main/modelMenu.ts");
    expect(menuSrc).toContain("export function modelDisplayText(");
    const mainSrc = read("webview/main.ts").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    expect(mainSrc).not.toContain("function modelIdFromRef("); // 旧首分隔切片函数退役（可执行源零残留——注记不计）
    expect(mainSrc).toContain("modelDisplayText(currentModelName"); // 底部钮消费面单源接线
  });

  it("extension 状态栏消费锚：refreshStatusBar 经 modelDisplayText(info.name, info.model) 同源展示", () => {
    const extSrc = read("src/extension.ts");
    expect(extSrc).toContain("modelDisplayText(info.name, info.model)");
  });

  it("双端单源对齐（任务单 §3 对表机械锚）：extension 与 webview 两实现回退链矩阵逐例一致", () => {
    expect(typeof extModelDisplayText).toBe("function");
    expect(typeof webviewDisplay).toBe("function");
    const matrix: Array<[string | undefined, string]> = [
      [GATEWAY_NAME, GATEWAY_REF], // L1 首段
      [undefined, GATEWAY_REF], // L2 多段末段
      [undefined, "anthropic/claude-opus"], // L2 单段
      [undefined, "glm-4.7"], // L3 无分隔全串
      [undefined, "prov/"], // 尾分隔空段 → 全串兜底
      ["Plain Name", "prov/plain"], // 无「·」名称整串
      ["· Route", "prov/plain"], // 首段空白落 L2
      [undefined, "ollama:llama3"], // 冒号分隔形态
      [undefined, ""], // 空串守卫
    ];
    for (const [name, ref] of matrix) {
      expect(extModelDisplayText(name, ref)).toBe(webviewDisplay!(name, ref));
    }
  });

  it("webview 单源链行为直证（L1→L2→L3 三段 + 分隔口径）", () => {
    expect(webviewDisplay!(GATEWAY_NAME, GATEWAY_REF)).toBe("Model X5.3");
    expect(webviewDisplay!(undefined, GATEWAY_REF)).toBe("model-x5.3");
    expect(webviewDisplay!(undefined, "glm-4.7")).toBe("glm-4.7");
    expect(webviewDisplay!(undefined, "prov/")).toBe("prov/");
    expect(webviewDisplay!("Compact·Name", "prov/x")).toBe("Compact"); // 紧凑「·」无空白同口径
    expect(webviewDisplay!(undefined, "")).toBe("");
  });
});
