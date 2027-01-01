// 批 M2（TASK-075）webview 面单测——Issue #135 模型切换乐观更新三路径（正文验收 3）：
//   · 乐观改：选中即本地改 currentModel + 底部钮图标/名称就地刷新（无网络等待感——点击
//     同步帧断言，零 RPC 往返依赖）+ 菜单勾选标记随 currentModelRef 单源同步（重开菜单即
//     新勾选行 .model-item-current/aria-selected）；
//   · 失败回滚：set_model_failed 回执 → 回滚旧态 + toast（文案沿用既有「切换模型失败」族，
//     detail 携宿主错误详情）；权威 model_info 覆盖后的迟到失败零回滚（覆盖态保护）+ 无在途
//     记录的失败零动作；
//   · 守卫：运行中（#80 口径）选中被拦截——toast + 零 set_model 派发 + 底部钮不动。
// 挂载口径：model-menu-m1/provider-brand-icons 同链路（ChatPanel.getHtml 真实模板 → jsdom
// body → 冻结入口源码直载）；消息驱动 = window MessageEvent（model_info/run_state/models_list/
// set_model_failed 皆真实 handleHostMessage 路由）。
// P-18 判据解耦：断言全部 DOM/message 载荷字面量，不 import 实现侧状态。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";

function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-model-optimistic-"));
const sent: unknown[] = [];
let panel: ChatPanel | null = null;

beforeAll(async () => {
  const fakeWebview = {
    cspSource: "https://test.vscode-cdn.net",
    asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
    options: {},
    html: "",
    postMessage: (): Promise<boolean> => Promise.resolve(true),
    onDidReceiveMessage: (): { dispose(): void } => ({ dispose(): void {} }),
  };
  const bridge = { onAny: (): (() => void) => () => {} } as unknown as PiBridge;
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
  (window as unknown as Record<string, unknown>).requestAnimationFrame = (cb: (t: number) => void): number =>
    setTimeout(() => cb(Date.now()), 0) as unknown as number;
  (window as unknown as Record<string, unknown>).acquireVsCodeApi = () => ({
    postMessage: (message: unknown): void => {
      sent.push(message);
    },
    getState: (): undefined => undefined,
    setState: (): void => {},
  });
  await import("../../webview/main");
});

afterAll(() => {
  panel?.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

// ---------- DOM 引用与消息驱动 ----------

const modelBtnEl = (): HTMLButtonElement => document.getElementById("model-selector") as HTMLButtonElement;
const modelNameEl = (): HTMLElement => document.getElementById("model-selector-name") as HTMLElement;
const modelMenuEl = (): HTMLElement => document.getElementById("model-menu") as HTMLElement;
const toastTexts = (): string[] => [...document.querySelectorAll("#errors-col .toast")].map((n) => n.textContent ?? "");
/** 4s 自删 toast 跨用例残留清场（jsdom 真实定时器——用例间不等 4s，显式清零判据面）。 */
const clearToasts = (): void => {
  document.getElementById("errors-col")!.innerHTML = "";
};

const send = (data: unknown): void => {
  window.dispatchEvent(new MessageEvent("message", { data }));
};
const sendModelInfo = (model: string): void => {
  send({ kind: "model_info", model, thinkingLevel: "off", sessionName: "乐观更新锚会话" });
};
const sendRunState = (state: string): void => {
  send({ kind: "run_state", state });
};
const sendModels = (models: unknown[]): void => {
  send({ kind: "models_list", models });
};
const menuRow = (ref: string): HTMLButtonElement =>
  modelMenuEl().querySelector(`.model-item[data-model-ref="${ref}"]`) as HTMLButtonElement;

const MODELS_FIXTURE = [
  { provider: "anthropic", id: "claude-a", name: "Claude A" },
  { provider: "openai", id: "gpt-b", name: "GPT B" },
  { provider: "deepseek", id: "chat-c", name: "Chat C" },
];

describe("Issue #135 模型切换乐观更新（选中即改本地态 + 失败回滚通道）", () => {
  it("乐观改：选中即底部钮名称/图标就地刷新（点击同步帧，零 RPC 等待）+ 菜单勾选随本地态同步", () => {
    clearToasts();
    sendModelInfo("anthropic/claude-a");
    sendModels(MODELS_FIXTURE);
    sent.length = 0;
    modelBtnEl().click();
    // 选中 gpt-b（非当前模型）：点击帧内即改本地态（无 model_info 往返——sent 只有 set_model）
    menuRow("openai/gpt-b").click();
    const setModel = sent.find((m) => (m as { kind?: string }).kind === "set_model") as
      | { provider: string; modelId: string }
      | undefined;
    expect(setModel).toEqual({ kind: "set_model", provider: "openai", modelId: "gpt-b" });
    expect((sent.filter((m) => (m as { kind?: string }).kind === "model_info") as unknown[]).length).toBe(0); // 无权威回推参与乐观帧
    expect(modelMenuEl().hidden).toBe(true); // 选中即关闭（既有行为）
    expect(modelNameEl().textContent).toBe("GPT B"); // 乐观态即时呈现（【批 P17/#216 重锚】钮名 = 乐观帧名称首段——title/aria 保 ref 全串断言面在 model-menu-batchO2.test.ts）
    // 图标段随乐观态刷新（#140 双参面 ref 解析链——openai 品牌 glyph + #142 调试属性）
    const iconSvg = document.querySelector("#model-selector .model-selector-icon svg") as SVGSVGElement;
    expect(iconSvg.getAttribute("data-provider-icon")).toBe("openai");
    // 菜单勾选标记同步：重开菜单 → gpt-b 行勾选（.model-item-current + aria-selected）
    modelBtnEl().click();
    expect(menuRow("openai/gpt-b").classList.contains("model-item-current")).toBe(true);
    expect(menuRow("openai/gpt-b").getAttribute("aria-selected")).toBe("true");
    expect(menuRow("anthropic/claude-a").classList.contains("model-item-current")).toBe(false);
    document.body.click();
  });

  it("失败回滚：set_model_failed 回执 → 回滚旧态 + toast（「切换模型失败」文案族 + detail）", () => {
    clearToasts();
    sendModelInfo("anthropic/claude-a"); // 权威基线复位（清在途链）
    sendModels(MODELS_FIXTURE);
    sent.length = 0;
    modelBtnEl().click();
    menuRow("openai/gpt-b").click();
    expect(modelNameEl().textContent).toBe("GPT B"); // 乐观态在位（【批 P17/#216 重锚】乐观帧名称）
    send({ kind: "set_model_failed", provider: "openai", modelId: "gpt-b", detail: "RPC boom" });
    expect(modelNameEl().textContent).toBe("claude-a"); // 回滚旧态
    expect(toastTexts().some((t) => t.includes("切换模型失败") && t.includes("RPC boom") && t.includes("已回滚"))).toBe(true);
    // 图标段随回滚回落（anthropic 品牌 glyph）
    const iconSvg = document.querySelector("#model-selector .model-selector-icon svg") as SVGSVGElement;
    expect(iconSvg.getAttribute("data-provider-icon")).toBe("anthropic");
  });

  it("失败回滚·覆盖态保护：权威 model_info 到达后的迟到失败零回滚 + 无在途记录失败零动作", () => {
    clearToasts();
    sendModelInfo("anthropic/claude-a");
    sendModels(MODELS_FIXTURE);
    modelBtnEl().click();
    menuRow("openai/gpt-b").click();
    // 权威回推先到（乐观态被覆盖——正文「保持面」：model_info 权威回推覆盖本地态）
    sendModelInfo("openai/gpt-b");
    sent.length = 0;
    send({ kind: "set_model_failed", provider: "openai", modelId: "gpt-b", detail: "late" });
    expect(modelNameEl().textContent).toBe("GPT B"); // 覆盖态不回滚（【批 P17/#216 重锚】同 ref 无名权威重发不清洗名称——ref 键属性口径）
    expect(toastTexts().some((t) => t.includes("切换模型失败"))).toBe(false); // 零误报 toast
    // 无在途记录的失败（宿主 QuickPick 通道等）→ 本地面零动作
    send({ kind: "set_model_failed", provider: "deepseek", modelId: "chat-x", detail: "alien" });
    expect(modelNameEl().textContent).toBe("GPT B"); // 本地面零动作（【批 P17/#216 重锚】展示名口径）
    expect(toastTexts().some((t) => t.includes("切换模型失败"))).toBe(false);
  });

  it("R-79 双失败交错链压缩：选中 B → 覆盖选 C → B 失败（覆盖态零动作）→ C 失败 → 回滚终点 = 真实旧态 A", () => {
    clearToasts();
    sendModelInfo("anthropic/claude-a");
    sendModels(MODELS_FIXTURE);
    modelBtnEl().click();
    menuRow("openai/gpt-b").click(); // 选中 B（链 [{B, prev:A}]，展示 B）
    modelBtnEl().click();
    menuRow("deepseek/chat-c").click(); // 覆盖选 C（链 [{B, prev:A}, {C, prev:B}]，展示 C）
    expect(modelNameEl().textContent).toBe("Chat C"); // 【批 P17/#216 重锚】乐观帧名称首段
    send({ kind: "set_model_failed", provider: "openai", modelId: "gpt-b", detail: "first" });
    expect(modelNameEl().textContent).toBe("Chat C"); // 【批 P17/#216 重锚】乐观帧名称首段 // 覆盖态保护：B 失败不动 C 展示
    expect(toastTexts().some((t) => t.includes("切换模型失败"))).toBe(false); // 覆盖态失败零误报
    send({ kind: "set_model_failed", provider: "deepseek", modelId: "chat-c", detail: "second" });
    // 链压缩：C 的回滚位已由失败态 B 改指 B 前位 → 回滚终点 = 真实旧态 A（非已失败乐观态 B）
    expect(modelNameEl().textContent).toBe("claude-a");
    const iconSvg = document.querySelector("#model-selector .model-selector-icon svg") as SVGSVGElement;
    expect(iconSvg.getAttribute("data-provider-icon")).toBe("anthropic");
    expect(toastTexts().some((t) => t.includes("切换模型失败") && t.includes("second"))).toBe(true);
  });

  it("守卫：运行中（#80 口径）选中被拦截——toast + 零 set_model 派发 + 底部钮不动", () => {
    clearToasts();
    sendRunState("streaming");
    sendModelInfo("anthropic/claude-a");
    sendModels(MODELS_FIXTURE);
    sent.length = 0;
    modelBtnEl().click();
    menuRow("openai/gpt-b").click();
    expect((sent.filter((m) => (m as { kind?: string }).kind === "set_model") as unknown[]).length).toBe(0); // 零派发
    expect(modelNameEl().textContent).toBe("claude-a"); // 本地态不动
    expect(toastTexts().some((t) => t.includes("运行中不可切换模型"))).toBe(true); // #80 文案
    document.body.click();
    sendRunState("idle");
  });
});
