// Issue #99（U-08，TASK-055 批次 B）#errors 反馈区 live region 补全单测——三通道 aria 语义：
//   ① #errors 容器：role=log（chatPanel 模板静态属性——隐式 aria-live=polite，非紧急侵入档，
//      对照 #messages aria-live=polite 先例）；
//   ② 错误卡（showError）：role=alert（需用户行动的错误即时宣告——VS Code 自身通知同基准）；
//   ③ toast（showToast）：role=status（polite 状态变化）；
//   ④ banner（showExternalChangeBanner）：role=status（持久状态横幅）。
// 通道驱动：宿主 error/toast/external_change 三消息（生产 postMessage 通道同构——
//   model-menu-guard 同链路）。aria 断言 = getAttribute（结构化属性断言，非样式判据）。
// P-10 变异自证（/tmp 备份→变异→定向跑→还原，结果留痕 TASK-055 §4）：
//   变异「撤 role=log」→ ① 红；变异「撤 error-card role=alert」→ ② 红；
//   变异「撤 toast role=status」→ ③④ 红。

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
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-errors-live-"));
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
  (window as unknown as Record<string, unknown>).requestAnimationFrame = (cb: (t: number) => void) =>
    setTimeout(() => cb(Date.now()), 0);
  (window as unknown as Record<string, unknown>).acquireVsCodeApi = () => ({
    postMessage: (): void => {},
    getState: (): undefined => undefined,
    setState: (): void => {},
  });
  await import("../../webview/main");
});

afterAll(() => {
  panel?.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

const errorsWrapEl = (): HTMLElement => document.getElementById("errors") as HTMLElement;

/** 宿主 → webview 消息（生产 postMessage 通道同构）。 */
function hostMessage(data: unknown): void {
  window.dispatchEvent(new MessageEvent("message", { data: structuredClone(data) }));
}

describe("Issue #99 ① #errors 容器 live region（chatPanel 模板静态属性）", () => {
  it("role=log 在位（隐式 aria-live=polite；#messages aria-live=polite 先例同档——非紧急侵入）", () => {
    expect(errorsWrapEl().getAttribute("role")).toBe("log");
    // 对照锚：#messages polite 档在位（#99 与消息区同档——错误卡非紧急侵入）
    const messages = document.getElementById("messages") as HTMLElement;
    expect(messages.getAttribute("aria-live")).toBe("polite");
    // 模板源码锚（#81 先例同口径——chatPanel 模板写域授权面）
    const src = read("src/panel/chatPanel.ts");
    expect(src).toContain('<div id="errors" role="log">');
  });
});

describe("Issue #99 ② 错误卡 role=alert（showError）", () => {
  it("error 消息 → .error-card role=alert（需用户行动的错误即时宣告）", () => {
    hostMessage({ kind: "error", message: "模拟错误", hint: "检查网络" });
    const card = errorsWrapEl().querySelector(".error-card") as HTMLElement;
    expect(card).not.toBeNull();
    expect(card.getAttribute("role")).toBe("alert");
    expect(card.textContent).toContain("模拟错误");
    (card.querySelector(".error-dismiss") as HTMLElement).click(); // 清场（用例间隔离）
  });
});

describe("Issue #99 ③ toast role=status（showToast）", () => {
  it("toast 消息 → .toast role=status（polite 状态变化）", () => {
    hostMessage({ kind: "toast", text: "操作完成" });
    const toasts = [...errorsWrapEl().querySelectorAll(".toast")] as HTMLElement[];
    const target = toasts.find((t) => t.textContent === "操作完成");
    expect(target?.getAttribute("role")).toBe("status");
  });
});

describe("Issue #99 ④ banner role=status（showExternalChangeBanner）", () => {
  it("external_change 消息 → #external-change-banner role=status（持久状态横幅非紧急）", () => {
    hostMessage({ kind: "external_change", detail: "会话文件被插件之外修改" });
    const banner = document.getElementById("external-change-banner") as HTMLElement;
    expect(banner).not.toBeNull();
    expect(banner.getAttribute("role")).toBe("status");
    expect(banner.textContent).toContain("插件之外修改");
  });
});

describe("Issue #99 ⑤ 三通道断言面完备性（零静默防回归源码锚）", () => {
  it("showError/showToast/showExternalChangeBanner 三函数各自挂 role（源码锚——任一撤除断言即红）", () => {
    const src = read("webview/main.ts");
    expect(src).toContain('card.setAttribute("role", "alert")');
    expect(src).toContain('toast.setAttribute("role", "status")');
    expect(src).toContain('banner.setAttribute("role", "status")');
  });
});
