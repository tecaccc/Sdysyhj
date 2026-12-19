// R-48/#54 粘贴徽标行为单测（#53 阶段三交付面核验补锚,report-t53-fourstage F-1）：
//   粘贴超阈值文本 → 折叠为徽标 + chip 承载原文 → 展开点击 = 原文回输入框 + 撤销 chip
//   → 发送载荷 = 单份原文（零双份,修复判据）。
// 挂载口径与 input-area.test.ts 同链路（getHtml 真实模板 + 冻结入口源码直载 + stub 桥）。
// P-10 变异自证（核验报告 F-1 演练复跑口径）:回退 R-48 修复(展开不撤 chip)→「发送载荷单份」用例必红。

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

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-paste-badge-"));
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
  (window as unknown as Record<string, unknown>).requestAnimationFrame = (cb: (t: number) => void) =>
    setTimeout(() => cb(Date.now()), 0);
  (window as unknown as Record<string, unknown>).acquireVsCodeApi = () => ({
    postMessage: (m: unknown): void => { sent.push(structuredClone(m)); },
    getState: (): undefined => undefined,
    setState: (): void => {},
  });
  // 粘贴阈值配置（默认 15;本测试用宿主 config 消息注入同生产通道）
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", pasteBadgeThreshold: 3 } }));
  await import("../../webview/main");
  // main.ts 模块级副作用在 import 时已执行;config 消息需在其后再次投递(入口 ready 注册先于本行)
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", pasteBadgeThreshold: 3 } }));
});

afterAll(() => {
  panel?.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

const inputEl = (): HTMLTextAreaElement => document.getElementById("input") as HTMLTextAreaElement;

// jsdom 无 DataTransfer/ClipboardEvent 构造器 —— 手工最小事件对象（clipboardData 接口按 getData 调用面）
function pasteText(text: string): void {
  const ev = new Event("paste", { bubbles: true, cancelable: true });
  Object.defineProperty(ev, "clipboardData", {
    value: { getData: (mime: string): string => (mime === "text/plain" ? text : "") },
  });
  inputEl().dispatchEvent(ev);
}

function prompts(): { text: string }[] {
  return sent.filter((m): m is { kind: string; text: string } => (m as { kind?: string }).kind === "prompt") as { text: string }[];
}

describe("R-48/#54 粘贴徽标行为（#53 阶段三 + 修复判据）", () => {
  it("超阈值粘贴 → 折叠徽标出现（attach-chip-row 可见）", () => {
    pasteText("l1\nl2\nl3\nl4\nl5");
    const row = document.getElementById("att-chip-row") as HTMLElement;
    expect(row.hidden).toBe(false);
    expect(row.querySelector(".paste-badge")?.textContent).toContain("5 行");
  });

  it("展开徽标 → 原文单份回输入框 + chip 撤销（R-48 修复判据）", () => {
    const badge = document.querySelector(".paste-badge") as HTMLElement;
    badge.click();
    // 原文回输入框（单份）
    expect(inputEl().value).toBe("l1\nl2\nl3\nl4\nl5");
    // 徽标已移除
    expect(document.querySelector(".paste-badge")).toBeNull();
    // chip 行随空列表隐藏
    expect((document.getElementById("att-chip-row") as HTMLElement).hidden).toBe(true);
  });

  it("展开后发送 → 载荷 = 单份原文（零双份,R-48 核心断言）", () => {
    sent.length = 0;
    inputEl().value = "l1\nl2\nl3\nl4\nl5";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    (document.getElementById("btn-send") as HTMLButtonElement).click();
    const p = prompts();
    expect(p).toHaveLength(1);
    expect(p[0].text).toBe("l1\nl2\nl3\nl4\nl5");
  });

  it("不展开直接发送 → 载荷 = 单份原文（chip 承载通道,零双份）", () => {
    sent.length = 0;
    pasteText("a\nb\nc\nd");
    inputEl().value = "尾部手打";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    (document.getElementById("btn-send") as HTMLButtonElement).click();
    const p = prompts();
    expect(p).toHaveLength(1);
    // chip 前缀原文 + 正文,单份
    expect(p[0].text).toBe("a\nb\nc\nd\n尾部手打");
  });

  it("阈值内粘贴 → 不折叠（正常粘贴路径）", () => {
    pasteText("短\n文\n本");
    expect(document.querySelector(".paste-badge")).toBeNull();
  });
});
