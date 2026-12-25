// Issue #127（批 J 人类反馈①）新建会话在途占位条可见性收口单测：迁入输入区 sticky 层。
// 根因：占位条 #new-session-pending 原追加在 #messages-col 流末——长会话视口滚至流上方时
// 10s+ 不可见（new_session RPC 含 pi 侧 teardown + runtime 重建），观感「点了没反应」；
// followState 只在 running 期间自动滚底（idle 不滚）→ 无任何滚动兜底。
// 修向（人类定向，Issue 正文权威）：迁入 #input-col 首子（.input-shell 之上 = 文本框正上方）
// 随 #input-area sticky bottom（#115）恒可见。断言口径（Issue 验收 1~5）：
//   ① 槽位锚：#input-col 首子恒驻 + hidden 属性切换（非流内 append/margin 折叠）+ role=status
//     （#99/U-08 三通道口径补课）+ .toast 视觉族复用；
//   ② 点击显形：同步可见（<100ms 最强形式 = 同步 DOM 写入）+ 钮禁用（#46 防重入第一道）+
//     流内 append 退役（bar 不入 #messages-col——视口在上方亦恒可见，零滚动动作依赖）；
//   ③ 成功/失败两路复位回归：session_reset / error → hidden 置位 + 按钮复位（复位唯一
//     收敛点 = endNewSessionFeedback，迁出消息流后不再依赖 clearMessages 清场）；
//   ④ 设置路由镜像：路由期间 #input-area 被路由 hidden（头部新建钮不随路由隐藏）→
//     showToast 内 #63/R-53 守卫镜像文案至设置屏状态行（屏内可见）；退出路由后镜像面
//     随设置屏 hidden 不残留（主 UI 零镜像文本泄漏）。
// 挂载口径：ChatPanel.getHtml 真实模板 → jsdom body → 冻结入口源码直载（model-rich-row
// 同链路）。#127 验收 2「零布局跳动」= jsdom 无布局引擎不可见面（#D-10 口径）——静态机制
// 锚（sticky 底锚 + hidden 切换零高度占位）由本文件槽位断言承载，真机观感留真机复核。
// P-10 变异自证红点锚定（/tmp 副本注入演练，零仓库污染，结果留痕
//   docs/tasks/TASK-073-batchJ-feedback.md §3）：变异 1「占位回流消息流底」（beginNewSession
//   恢复 messagesEl.appendChild + remove 复位）→ ①②③ 红；变异 2「去 role=status」→ ① 红。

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
// import.meta.url（file://）做字符串归一（先例 = model-rich-row.test.ts 同口径）。
function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^\/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-pending-slot-"));
let panel: ChatPanel | null = null;

beforeAll(async () => {
  const fakeWebview = {
    cspSource: "https://test.vscode-ccdn.net".replace("ccdn", "cdn"),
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

// ---------- DOM 引用与驱动 ----------

const pendingEl = (): HTMLElement => document.getElementById("new-session-pending") as HTMLElement;
const inputColEl = (): HTMLElement => document.getElementById("input-col") as HTMLElement;
const messagesColEl = (): HTMLElement => document.getElementById("messages-col") as HTMLElement;
const newBtnEl = (): HTMLButtonElement => document.getElementById("btn-new") as HTMLButtonElement;
const settingsBtnEl = (): HTMLButtonElement => document.getElementById("btn-settings") as HTMLButtonElement;

function hostMessage(data: unknown): void {
  window.dispatchEvent(new MessageEvent("message", { data: structuredClone(data) }));
}

describe("Issue #127 ① 槽位锚（输入区 sticky 层恒驻——模块装载即建）", () => {
  it("#new-session-pending = #input-col 首子（.input-shell 之上 = 文本框正上方）+ hidden 初值 + role=status + .toast 视觉族", () => {
    const bar = pendingEl();
    // 首子断言（Issue 验收 1 jsdom 锚点原文）：#input-col.firstElementChild = 占位条
    expect(inputColEl().firstElementChild).toBe(bar);
    expect(bar.hidden).toBe(true); // 恒驻槽位 hidden 属性切换（非 margin 折叠/显隐类）
    expect(bar.getAttribute("role")).toBe("status"); // #99/U-08：在途反馈 polite 状态宣告
    expect(bar.className).toContain("toast"); // .toast 视觉族复用（同瞬态提示视觉语言）
    expect(bar.textContent).toBe("正在新建会话…");
    // 槽位在 .input-shell 之上（#input-area sticky 层内——#115 锚链）；兄弟序判据（children 索引比较，免 compareDocumentPosition 方向歧义）
    const shellIdx = [...inputColEl().children].indexOf(document.getElementById("input-shell") as HTMLElement);
    expect(shellIdx).toBeGreaterThan(0);
    expect([...inputColEl().children].indexOf(bar)).toBeLessThan(shellIdx);
  });
});

describe("Issue #127 ② 点击显形（同步可见 + 流内 append 退役）", () => {
  it("btn-new 点击 → hidden 同步撤除 + 钮禁用 + 占位条不入消息流（视口在上方恒可见，零滚动依赖）", () => {
    const before = messagesColEl().childElementCount;
    newBtnEl().click(); // 真实监听链路（webview main.ts btn-new handler → beginNewSessionFeedback）
    expect(pendingEl().hidden).toBe(false); // 同步 DOM 写入即用户可见（<100ms 最强形式）
    expect(newBtnEl().disabled).toBe(true); // #46 防重入第一道
    // 流内 append 退役：占位条父节点 = #input-col（原缺陷面 = #messages-col 流末不可见）
    expect(pendingEl().parentElement).toBe(inputColEl());
    expect(messagesColEl().contains(pendingEl())).toBe(false);
    expect(messagesColEl().childElementCount).toBe(before); // 消息流零扰动（零触底滚动诱因）
    hostMessage({ kind: "error", message: "新建会话失败（测试驱动）" }); // 复位清场（用例间隔离）
    expect(pendingEl().hidden).toBe(true);
  });
});

describe("Issue #127 ③ 成败两路复位（复位唯一收敛点 = endNewSessionFeedback）", () => {
  it("成功路径 session_reset → hidden 置位 + 按钮复位（迁出消息流后不再依赖 clearMessages 清场）", () => {
    newBtnEl().click();
    expect(pendingEl().hidden).toBe(false);
    hostMessage({ kind: "session_reset", name: "新会话" });
    expect(pendingEl().hidden).toBe(true); // 槽位恒驻（非撤 DOM）——hidden 承载在场语义
    expect(newBtnEl().disabled).toBe(false);
  });

  it("失败路径 error → hidden 置位 + 按钮复位（#46 保守版②：消息列表不动）", () => {
    const before = messagesColEl().childElementCount;
    newBtnEl().click();
    hostMessage({ kind: "error", message: "新建会话失败（测试驱动）" });
    expect(pendingEl().hidden).toBe(true);
    expect(newBtnEl().disabled).toBe(false);
    expect(messagesColEl().childElementCount).toBe(before); // 不空屏
  });
});

describe("Issue #127 ④ 设置路由镜像（路由期间 #input-area 被路由 hidden——屏内可见性由镜像通道承载）", () => {
  it("路由期间头部新建 → 设置屏状态行镜像「正在新建会话…」；退出路由后镜像面随设置屏 hidden 不残留", () => {
    settingsBtnEl().click(); // 进入设置路由（头部钮不随路由隐藏）
    expect((document.getElementById("input-area") as HTMLElement).hidden).toBe(true); // 路由隐藏面（镜像触发条件）
    const status = document.querySelector(".settings-status") as HTMLElement;
    expect(status.hidden).toBe(false); // 设置屏在位（镜像目标可达）
    newBtnEl().click(); // 头部新建钮点击（期间唯一可达入口）
    expect(pendingEl().hidden).toBe(false); // 槽位显形（屏内不可见——由镜像承载可见性）
    expect(status.textContent).toContain("正在新建会话…"); // #63/R-53 同款守卫镜像（屏内可见）
    // 复位 + 退出路由：镜像面随设置屏 hidden（主 UI 零镜像文本泄漏——退出路由后不残留）
    hostMessage({ kind: "session_reset", name: "新会话" });
    expect(pendingEl().hidden).toBe(true);
    settingsBtnEl().click(); // 退出设置路由
    expect((document.getElementById("settings-screen") as HTMLElement).hidden).toBe(true); // 镜像载体随屏隐藏
    expect(messagesColEl().textContent).not.toContain("正在新建会话…"); // 消息流零镜像残留
  });
});
