// webview 动作路由构造面单测（Issue #201 架构 A 阶段二·批 P8 / TASK-096）：
//   ① 出站动作消息族附路由字段：session_reset 承接活动会话 id 后，prompt（Enter 发送链）
//      与 abort（running 态停钮）携 sessionId；非动作消息（new_session）零携带（构造面
//      家族范围锚——Issue 正文③「webview 侧仅动作消息构造面最小接线」）；
//   ② 向下兼容：未收 session_reset（会话未知）→ 出站零携带（宿主缺省归活动会话）+
//      ready 消息零路由字段（旧消息零破坏字面锚）；
//   ③ #202 域零预埋：session_activity 聚合帧到达零消费零崩溃（webview 未知成员静默
//      忽略——default:break 面）。
// 挂载口径：merge-send-stop.test.ts 同链路（ChatPanel.getHtml 真实模板 → jsdom → 冻结入口
// 直载，不经 esbuild 子进程；acquireVsCodeApi mock 捕获 sent）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";

// jsdom 环境内 URL 构造器按 document base 解析、Node fileURLToPath 品牌检查不兼容——对
// import.meta.url（file://）做字符串归一（先例 = merge-send-stop 同口径）。
function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-p8wv-"));
const sent: unknown[] = [];
let panel: ChatPanel | null = null;

/** 宿主 → webview 消息投递（生产 postMessage 通道同构）。 */
function hostMessage(data: unknown): void {
  window.dispatchEvent(new MessageEvent("message", { data }));
}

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
    postMessage: (m: unknown): void => {
      sent.push(structuredClone(m));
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

const inputEl = (): HTMLTextAreaElement => document.getElementById("input") as HTMLTextAreaElement;
const sendBtn = (): HTMLButtonElement => document.getElementById("btn-send") as HTMLButtonElement;

function typeText(text: string): void {
  inputEl().value = text;
  inputEl().dispatchEvent(new Event("input", { bubbles: true }));
}

function pressEnter(): void {
  inputEl().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
}

function setRunState(state: string): void {
  hostMessage({ kind: "run_state", state });
}

describe("Issue #201 webview 动作路由构造面（sessionRoute 最小接线）", () => {
  it("② 向下兼容：未收 session_reset → 出站动作零路由字段 + ready 消息零携带（旧消息零破坏字面锚）", () => {
    // boot 即发的 ready：零路由字段（deep equal 字面锚——sessionId 未知零携带）
    expect(sent[0]).toEqual({ kind: "ready" });
    // 会话未知窗的 prompt：零携带（宿主侧缺省归活动会话——正文④向下兼容）
    sent.length = 0;
    setRunState("idle");
    typeText("未知会话窗发送");
    pressEnter();
    expect(sent.at(-1)).toEqual({ kind: "prompt", text: "未知会话窗发送", mode: "auto" });
  });

  it("① 动作族附路由字段：session_reset 承接后 prompt/abort 携 sessionId；非动作消息（new_session）零携带", () => {
    sent.length = 0;
    hostMessage({ kind: "session_reset", sessionId: "sess-wv-route", name: "路由承接" });
    // prompt（Enter 发送链——动作消息构造面）携路由字段
    setRunState("idle");
    typeText("承接后发送");
    pressEnter();
    expect(sent.at(-1)).toEqual({ kind: "prompt", text: "承接后发送", mode: "auto", sessionId: "sess-wv-route" });
    // abort（running 态停钮——动作消息构造面）携路由字段
    sent.length = 0;
    setRunState("streaming");
    sendBtn().click();
    expect(sent.at(-1)).toEqual({ kind: "abort", sessionId: "sess-wv-route" });
    // 非动作消息（new_session 钮）零携带（构造面家族范围——仅动作族附路由字段）
    sent.length = 0;
    setRunState("idle");
    document.getElementById("btn-new")!.click();
    expect(sent.at(-1)).toEqual({ kind: "new_session" });
    setRunState("idle");
  });

  it("③ #202 域零预埋：session_activity 聚合帧到达零消费零崩溃（未知成员静默忽略）", () => {
    const before = sent.length;
    expect(() =>
      hostMessage({ kind: "session_activity", sessions: [{ sessionId: "sess-b", state: "streaming", messageCount: 2 }] })
    ).not.toThrow();
    expect(sent.length).toBe(before); // webview 出站零反应（消费面 = #202 侧栏渲染域）
  });
});
