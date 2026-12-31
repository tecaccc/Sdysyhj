// Issue #81（TASK-051）用量行富文本重排单测：模型钮 thinking 次文本 + hover 三行聚合 title
// + 计量表微文本对。【#109 重锚】（TASK-065）：微文本对随圆环照搬退役——③ 改常驻文本零
// 残留断言（数值收进 title/aria-valuetext/信息卡）；⑤ 改恒 28px 零文本占宽净收益断言。
// 断言口径（Issue #81 验收 1~5，【#109 重锚】③⑤）：
//   ① 行序与成员正确（model-btn → usage-line → spacer → steer-chip → aside → send；
//      #74/#77 布局序保持——本批仅模型钮内加次文本与计量表文本改造）；
//   ② 模型钮次文本 `· {thinkingLevel}` 随 model_info 更新；off/空 = 空次文本不占位；
//   ③ 【#109 重锚】常驻文本退役（原微文本对 45k/200k）；数值收进 title/valuetext；
//   ④ hover title 三行聚合（模型/thinking/会话名——session_name 联动重聚）；
//   ⑤ 【#109 重锚】窄面板净收益：圆环恒 28px 零文本占宽（次文本 ellipsis 保持）。
// 挂载口径：ChatPanel.getHtml 真实模板 → jsdom body → 冻结入口源码直载（send-rearrange 同链路）。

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

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-usage-rich-"));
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

const modelBtnEl = (): HTMLButtonElement => document.getElementById("model-selector") as HTMLButtonElement;
const modelThinkingEl = (): HTMLElement => document.getElementById("model-selector-thinking") as HTMLElement;
const usageEl = (): HTMLElement => document.getElementById("usage-line") as HTMLElement;
/** 【#122 重锚】valuetext/valuenow 族载体 = 环本体（role=meter）。 */
const usageRing = (): SVGElement => usageEl().querySelector(".usage-ring") as unknown as SVGElement;

function sendModelInfo(model: string, thinkingLevel: string, sessionName = "重构会话"): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "model_info", model, thinkingLevel, sessionName } }));
}

function sendSessionName(name: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "session_name", name } }));
}

function sendUsage(tokens: number | null, contextWindow: number | null): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "usage_info", totalTokens: tokens, contextWindow } }));
}

describe("Issue #81 ① 行序与成员（#74/#77 布局序保持；本批仅成员内改造）", () => {
  it("【批 P11/#205 重锚】卡内工具条 DOM 序：model-selector → usage-line →（弹层殿后）→ 右动作组（send-mode → aside → send，margin-inline-start:auto 承接 spacer 分位）；压缩钮迁卡后工具条零 btn-compact", () => {
    const toolbar = document.getElementById("input-toolbar")!;
    const ids = [...toolbar.children].map((c) => c.id || c.className);
    const idx = (mark: string): number => ids.indexOf(mark);
    // 左控件相对序（Issue 原文「模型钮 → 计量表」保持——#205 工具条入卡迁位）
    expect(idx("model-selector")).toBe(0); // 模型钮首位（既有）
    expect(idx("usage-line")).toBe(1); // 计量表紧随模型钮右侧（Issue 原文「位置微调至模型钮右侧」）
    // 右动作组 = .composer-toolbar-actions（spacer 退役——margin-inline-start:auto 承接分位）
    const actions = toolbar.querySelector(".composer-toolbar-actions")!;
    const actionIds = [...actions.children].map((c) => c.id);
    expect(actionIds.indexOf("send-mode")).toBeGreaterThan(-1);
    expect(actionIds.indexOf("btn-aside")).toBeGreaterThan(actionIds.indexOf("send-mode"));
    expect(actionIds.indexOf("btn-send")).toBeGreaterThan(actionIds.indexOf("btn-aside"));
    expect(idx("composer-toolbar-actions")).toBeGreaterThan(idx("usage-line")); // 右组殿后（左右分位）
    expect(ids).not.toContain("input-bottom-spacer"); // spacer 退役锄（回退即红）
    // 【#116 重锚】B-⑧ 压缩钮迁卡（#79 边界冻结面随人类裁决「移入用量信息页」解除）：
    // 工具条零 btn-compact 直驻（旁挂位退役锄）
    expect(idx("btn-compact")).toBe(-1); // 直驻退役锚（回退旁挂即红）
    expect(ids[idx("usage-line") + 1]).not.toBe("btn-compact"); // usage-line 紧邻位非压缩钮（旁挂退役面）
    // 两弹层（model-menu/usage-card）绝对定位随工具条挂载、不参与行内序
    expect(toolbar.contains(document.getElementById("model-menu")!)).toBe(true);
    expect(idx("usage-card")).toBeGreaterThan(idx("input-toolbar-actions")); // usage-card 殿后（装载序末位）
    expect((document.getElementById("usage-card") as HTMLElement).hidden).toBe(true); // 默认收起
  });

  it("模型钮内次文本节点在位（#model-selector-thinking；模板字面——chatPanel 写域面）", () => {
    expect(modelThinkingEl()).not.toBeNull();
    expect(modelBtnEl().contains(modelThinkingEl())).toBe(true);
    // 模板源锚：chatPanel getHtml 字面在位（写域授权面）
    expect(read("src/panel/chatPanel.ts")).toContain('id="model-selector-thinking"');
  });
});

describe("Issue #81 ② 模型钮 thinking 次文本（model_info 既有数据零新增协议）", () => {
  it("model_info 到达 → 次文本 `· {level}`；随更新刷新", () => {
    sendModelInfo("anthropic/sonnet", "high");
    expect(modelThinkingEl().textContent).toBe("· high");
    sendModelInfo("openai/gpt-5", "medium");
    expect(modelThinkingEl().textContent).toBe("· medium");
  });

  it("off/空 = 空次文本不占位（零宽不杜撰「off」字面）", () => {
    sendModelInfo("mock/small", "off");
    expect(modelThinkingEl().textContent).toBe("");
    sendModelInfo("mock/small", "");
    expect(modelThinkingEl().textContent).toBe("");
    // CSS：零内容零占位面
    expect((read("webview/styles/styles.css").match(/\.model-selector-thinking\s*\{[^}]*\}/) ?? [""])[0]).not.toMatch(/min-width:\s*[1-9]/);
  });
});

describe("Issue #81 ③ 计量表微文本对 →【#109 重锚】常驻文本退役（数值收进 title/valuetext/信息卡）", () => {
  it("【#109 重锚】微文本对退役：#usage-label 零存在（常驻文本零残留）；数值入 hover title 与 aria-valuetext", () => {
    sendUsage(45_000, 200_000);
    expect(document.getElementById("usage-label")).toBeNull(); // 【#109 重锚】微文本对删除（验收 2 grep 判据的 DOM 面）
    expect(usageEl().querySelector(".usage-label")).toBeNull();
    expect(usageEl().textContent).toBe(""); // 零文本节点（圆环中心不留文字槽）
    // 数值承接口：title 首行含 tokens 数值 + aria-valuetext 全量描述（#81/#122 面保持——【#122 重锚】载体迁环本体 meter）
    expect(usageEl().title.split("\n")[0]).toContain("45,000");
    expect(usageRing().getAttribute("aria-valuetext")).toContain("45k / 200k (23%)");
    expect(usageEl().getAttribute("aria-valuetext")).toBeNull(); // 【#122 重锚】按钮载体锄点（支持角色错位零回潮）
  });

  it("【#109 重锚】空态占位：— / ? 微文本不再存在；空态 = 底环满环 + title 暂无用量数据（不杜撰）", () => {
    sendUsage(null, 200_000);
    expect(usageEl().textContent).toBe(""); // 【#109 重锚】原「—」占位文本随常驻文本退役
    expect(usageEl().title).toContain("暂无用量数据");
    expect((usageEl().querySelector(".usage-ring-fill") as unknown as SVGElement).getAttribute("stroke-dashoffset")).toBe("100");
    sendUsage(45_000, null); // 窗口未知：原「45k/?」微文本退役 → 零弧空态同口径
    expect(usageEl().textContent).toBe("");
    expect((usageEl().querySelector(".usage-ring-fill") as unknown as SVGElement).getAttribute("stroke-dashoffset")).toBe("100");
  });

  it("原长句文本退役：usage-remaining 元素零存在（余量入 aria-valuetext——#81 面保持；【#122 重锚】载体 = 环本体）", () => {
    sendUsage(45_000, 200_000);
    expect(document.querySelector(".usage-remaining")).toBeNull();
    expect(usageRing().getAttribute("aria-valuetext")).toContain("45k / 200k (23%)");
    expect(usageRing().getAttribute("aria-valuetext")).toContain("剩 155k");
    expect(usageEl().textContent).not.toContain("%"); // 百分比不在可见文本（【#109 重锚】可见文本面 = 环形进度弧）
  });
});

describe("Issue #81 ④ hover title 三行聚合（模型/thinking/会话名）", () => {
  it("model_info + usage → 三行 title（tokens / 模型·thinking / 会话）", () => {
    sendModelInfo("anthropic/sonnet", "high", "重构会话");
    sendUsage(45_000, 200_000);
    const title = usageEl().title;
    const lines = title.split("\n");
    expect(lines).toHaveLength(3);
    expect(lines[0]).toContain("45,000");
    expect(lines[1]).toContain("anthropic/sonnet");
    expect(lines[1]).toContain("high");
    expect(lines[2]).toContain("重构会话");
  });

  it("session_name 到达 → title 第三行联动重聚（零协议新增）", () => {
    sendModelInfo("anthropic/sonnet", "high", "旧名");
    sendUsage(45_000, 200_000);
    sendSessionName("新会话名");
    const lines = usageEl().title.split("\n");
    expect(lines[2]).toContain("新会话名");
    expect(lines[2]).not.toContain("旧名");
  });

  it("无助手消息路径 title 首行占位语义（【#109 重锚】空态首行 = 暂无用量数据 + 尚无助手消息双语义并存）", () => {
    sendModelInfo("anthropic/sonnet", "high");
    sendUsage(null, 200_000);
    expect(usageEl().title.split("\n")[0]).toContain("尚无助手消息"); // #81 空态语义保持
    expect(usageEl().title.split("\n")[0]).toContain("暂无用量数据"); // 【#109】空态提示 title（验收 3）
  });
});

describe("Issue #81 ⑤ 窄面板截断 CSS →【#109/#116 重锚】恒 16px 环 + padding 命中区零文本占宽净收益", () => {
  it("【#116 重锚】圆环缩制恒 16px：svg width/height=16 + .usage-line flex-shrink:0（零收缩面）+ padding 4px 命中区 24px；原计量条 min-width 24px 退役", () => {
    const ring = usageEl().querySelector("svg.usage-ring") as unknown as SVGElement;
    expect(ring.getAttribute("width")).toBe("16"); // 【#116】缩制恒 16px（窄面板零收缩口径保持）
    expect(ring.getAttribute("height")).toBe("16");
    const css = read("webview/styles/styles.css");
    const line = (css.match(/\.usage-line\s*\{[^}]*\}/) ?? [""])[0];
    expect(line).toMatch(/flex-shrink:\s*0/); // 【#109 重锚】零文本占宽（原 min-width 24px 计量条 + 微文本对占宽退役）
    expect(line).not.toMatch(/min-width:\s*24px/);
    // 次文本可收缩面（#48 守卫保持——次文本仍为文本面）
    const thinking = (css.match(/\.model-selector-thinking\s*\{[^}]*\}/) ?? [""])[0];
    expect(thinking).toMatch(/overflow:\s*hidden/);
    expect(thinking).toMatch(/text-overflow:\s*ellipsis/);
    expect(thinking).toMatch(/white-space:\s*nowrap/);
  });

  it("steer-chip/aside/send 行为零触碰（#74/#77 交付面——回归锚）", () => {
    // 本批零改 DOM 序/行为：模型钮仍切换菜单开合
    expect(modelBtnEl().tagName).toBe("BUTTON");
    modelBtnEl().click();
    expect((document.getElementById("model-menu") as HTMLElement).hidden).toBe(false);
    document.body.click();
    expect((document.getElementById("model-menu") as HTMLElement).hidden).toBe(true);
  });
});
