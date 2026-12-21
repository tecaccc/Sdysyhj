// Issue #81（TASK-051）用量行富文本重排单测：模型钮 thinking 次文本 + 计量表旁 45k/200k
// 微文本 + hover 三行聚合 title。
// 断言口径（Issue #81 验收 1~5）：
//   ① 行序与成员正确（model-btn → usage-line → spacer → steer-chip → aside → send；
//      #74/#77 布局序保持——本批仅模型钮内加次文本与计量表文本改造）；
//   ② 模型钮次文本 `· {thinkingLevel}` 随 model_info 更新；off/空 = 空次文本不占位；
//   ③ 微文本对 45k/200k（复用 k/M 缩写）；原长句文本退役（usage-remaining 元素零存在）；
//   ④ hover title 三行聚合（模型/thinking/会话名——session_name 联动重聚）；
//   ⑤ 窄面板截断 CSS（次文本 ellipsis / 微文本保留 / 计量条 min-width 24px）。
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
  it("底部行 DOM 序：model-selector → usage-line → (btn-compact B-⑧ 冻结面) → spacer → steer-chip → aside → send（弹层殿后）", () => {
    const bottom = document.getElementById("input-bottom")!;
    const ids = [...bottom.children].map((c) => c.id || c.className);
    const idx = (mark: string): number => ids.indexOf(mark);
    // 六核心成员相对序（Issue 原文行结构：模型钮 → 计量表 → spacer → steer-chip → aside → send）
    expect(idx("model-selector")).toBe(0); // 模型钮首位（既有）
    expect(idx("usage-line")).toBe(1); // 计量表紧随模型钮右侧（Issue 原文「位置微调至模型钮右侧」）
    expect(idx("input-bottom-spacer")).toBeGreaterThan(idx("usage-line"));
    expect(idx("send-mode")).toBeGreaterThan(idx("input-bottom-spacer"));
    expect(idx("btn-aside")).toBeGreaterThan(idx("send-mode"));
    expect(idx("btn-send")).toBeGreaterThan(idx("btn-aside"));
    // B-⑧ 压缩钮 = #79 边界「不动 compact 按钮」冻结面（usage 与 spacer 之间既有位）
    expect(idx("btn-compact")).toBeGreaterThan(idx("usage-line"));
    expect(idx("btn-compact")).toBeLessThan(idx("input-bottom-spacer"));
    // 两弹层（model-menu/usage-card）绝对定位殿后、不参与行内序
    expect(idx("model-menu")).toBeGreaterThan(idx("btn-send"));
    expect(idx("usage-card")).toBeGreaterThan(idx("btn-send"));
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

describe("Issue #81 ③ 计量表旁微文本对（45k/200k；原长句退役）", () => {
  it("微文本对格式：45k/200k（k/M 缩写对——已用/窗口紧贴条）", () => {
    sendUsage(45_000, 200_000);
    expect(usageEl().querySelector(".usage-label")?.textContent).toBe("45k/200k");
    sendUsage(1_500_000, 2_000_000);
    expect(usageEl().querySelector(".usage-label")?.textContent).toBe("1.5M/2M");
    sendUsage(45, 1_000);
    expect(usageEl().querySelector(".usage-label")?.textContent).toBe("45/1k");
  });

  it("无数据/窗口未知路径：— / ? 占位（不杜撰缩写）", () => {
    sendUsage(null, 200_000);
    expect(usageEl().querySelector(".usage-label")?.textContent).toBe("—");
    sendUsage(45_000, null);
    expect(usageEl().querySelector(".usage-label")?.textContent).toBe("45k/?");
  });

  it("原长句文本退役：usage-remaining 元素零存在（余量入 aria-valuetext）", () => {
    sendUsage(45_000, 200_000);
    expect(document.querySelector(".usage-remaining")).toBeNull();
    expect(usageEl().getAttribute("aria-valuetext")).toContain("45k / 200k (23%)");
    expect(usageEl().getAttribute("aria-valuetext")).toContain("剩 155k");
    expect(usageEl().querySelector(".usage-label")?.textContent).not.toContain("%"); // 百分比不在可见文本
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

  it("无助手消息路径 title 首行占位语义", () => {
    sendModelInfo("anthropic/sonnet", "high");
    sendUsage(null, 200_000);
    expect(usageEl().title.split("\n")[0]).toContain("尚无助手消息");
  });
});

describe("Issue #81 ⑤ 窄面板截断 CSS（300px 三成员规则）", () => {
  it("次文本 ellipsis + 微文本保留 + 计量条 min-width 24px（CSS 契约静态断言）", () => {
    const css = read("webview/styles/styles.css");
    const thinking = (css.match(/\.model-selector-thinking\s*\{[^}]*\}/) ?? [""])[0];
    expect(thinking).toMatch(/overflow:\s*hidden/);
    expect(thinking).toMatch(/text-overflow:\s*ellipsis/);
    expect(thinking).toMatch(/white-space:\s*nowrap/);
    const bar = (css.match(/\.usage-bar\s*\{[^}]*\}/) ?? [""])[0];
    expect(bar).toMatch(/min-width:\s*24px/); // 窄面板计量条最小 24px（原 40px 收窄）
    // 微文本/计量表可收缩面（#48 溢出守卫保持）
    expect((css.match(/\.usage-line\s*\{[^}]*\}/) ?? [""])[0]).toMatch(/min-width:\s*0/);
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
