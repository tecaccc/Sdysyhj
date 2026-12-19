// Issue #53 阶段四窄面板折叠默认单测（TASK-032 交付物：300px 窄面板默认折叠为图标条）。
// 独立文件缘由：折叠种子在 webview/main.ts 模块载入时一次性求值（matchMedia.matches），jsdom
// 无 matchMedia（typeof undefined，主文件口径 = 宽面板展开）——本文件在 import 前注入
// matches=true 的 matchMedia stub，验证载入即折叠分支；测试文件隔离 = 每文件全新模块图
// （先例注见 test/unit/input-area.test.ts 头注）。
// P-10 变异锚定：去折叠种子（删 matchMedia 守卫块）→ 本文件两用例红。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";

// jsdom fileURL 归一（先例 = test/unit/input-area.test.ts 同口径）。
function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-sidebar-narrow-"));
let panel: ChatPanel | null = null;

beforeAll(async () => {
  // 窄面板 matchMedia stub：载入即命中断点（420px 内 = 300px 级窄面板含余量）
  (window as unknown as Record<string, unknown>).matchMedia = (query: string) => ({
    matches: query === "(max-width: 420px)",
    media: query,
    onchange: null,
    addListener: (): void => {},
    removeListener: (): void => {},
    addEventListener: (): void => {},
    removeEventListener: (): void => {},
    dispatchEvent: (): boolean => false,
  });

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

describe("窄面板折叠默认（300px 级窄面板默认折叠为图标条）", () => {
  it("载入即折叠：matchMedia 命中断点 → .collapsed 类 + aria-expanded=false + 展开钮文案", () => {
    const sidebar = document.getElementById("session-sidebar")!;
    expect(sidebar.classList.contains("collapsed")).toBe(true);
    const toggle = document.getElementById("session-sidebar-toggle") as HTMLButtonElement;
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(toggle.title).toBe("展开会话列表");
    expect(toggle.textContent).toBe("»");
  });

  it("用户点击展开：显式选择翻转（折叠类移除 + aria-expanded=true）；再点复折叠", () => {
    const sidebar = document.getElementById("session-sidebar")!;
    const toggle = document.getElementById("session-sidebar-toggle") as HTMLButtonElement;
    toggle.click();
    expect(sidebar.classList.contains("collapsed")).toBe(false);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(toggle.textContent).toBe("«");
    toggle.click();
    expect(sidebar.classList.contains("collapsed")).toBe(true);
  });
});
