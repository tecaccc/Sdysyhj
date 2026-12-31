// Issue #79（TASK-051）用量信息卡单测：计量表可展开明细（captureUsage 全量捕获 → usage_info.usage
// 扩容 → 信息卡行式明细）。
// 断言口径（Issue #79 验收 1~5）：
//   ① 点击计量表展开卡、外点/Esc 收起（展开态 aria-expanded + role=dialog + 焦点管理）；
//   ② 五行明细按数据有无渲染（全字段/缺省两路径；缓存行仅非零；命中率分母 0 零渲染；费用 4 位小数）；
//   ③ usage_info 到达卡在开即重聚（流式刷新面）；A-③ 三档变色/A-④ tok/s 行为零改动（回归）；
//   ④ CSS 契约：--sd-* token 全走 + max-width 100%（300px 窄面板自适应）；
//   ⑤ 键盘可达：Enter/Space 开合 + Esc 收起焦点归位计量表。
// 挂载口径：ChatPanel.getHtml 真实模板 → jsdom body → 冻结入口源码直载（composer-batch-a 同链路）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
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

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-usage-card-"));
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

const usageEl = (): HTMLElement => document.getElementById("usage-line") as HTMLElement;
const usageCardEl = (): HTMLElement => document.getElementById("usage-card") as HTMLElement;

function setRunState(state: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
}

function sendUsage(
  totalTokens: number | null,
  contextWindow: number | null,
  usage?: { input: number; output: number; cacheRead: number; cacheWrite: number; costInput?: number; costOutput?: number; costTotal?: number }
): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "usage_info", totalTokens, contextWindow, ...(usage !== undefined ? { usage } : {}) } }));
}

const rowTexts = (): string[] =>
  [...usageCardEl().querySelectorAll(".usage-detail-row")].map((r) => (r.textContent ?? "").replace(/\s+/g, " ").trim());
const rowValue = (label: string): string => {
  const row = [...usageCardEl().querySelectorAll(".usage-detail-row")].find((r) => (r.querySelector(".usage-detail-label")?.textContent ?? "") === label);
  return row?.querySelector(".usage-detail-value")?.textContent ?? "";
};

/** 全字段快照（命中率 8100/(12300+8100) = 39.7% → 40%）。 */
const FULL = { input: 12_300, output: 4_500, cacheRead: 8_100, cacheWrite: 0, costInput: 0.01, costOutput: 0.02, costTotal: 0.0123 };

describe("Issue #79 ① 计量表点击展开/收起（外点 + Esc）", () => {
  it("点击计量表展开卡（aria-expanded=true + role=dialog + hidden 撤除）；再点收起", () => {
    sendUsage(45_000, 200_000, FULL);
    const meter = usageEl();
    expect(usageCardEl().hidden).toBe(true);
    expect(meter.getAttribute("aria-expanded")).toBe("false");
    meter.click();
    expect(usageCardEl().hidden).toBe(false);
    expect(meter.getAttribute("aria-expanded")).toBe("true");
    expect(usageCardEl().getAttribute("role")).toBe("dialog");
    expect(usageCardEl().getAttribute("aria-label")).toBe("用量明细");
    meter.click();
    expect(usageCardEl().hidden).toBe(true);
    expect(meter.getAttribute("aria-expanded")).toBe("false");
  });

  it("外点收起：卡开时点卡外元素收起；点卡内/计量表不收", () => {
    sendUsage(45_000, 200_000, FULL);
    usageEl().click();
    expect(usageCardEl().hidden).toBe(false);
    (document.getElementById("input") as HTMLElement).click(); // 卡外点击
    expect(usageCardEl().hidden).toBe(true);
    // 卡内点击不收
    usageEl().click();
    usageCardEl().querySelector(".usage-detail-row")?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(usageCardEl().hidden).toBe(false);
    document.body.click();
  });

  it("Esc 收起 + 焦点归位计量表（键盘可达链闭合）", () => {
    sendUsage(45_000, 200_000, FULL);
    usageEl().focus();
    usageEl().click();
    expect(usageCardEl().hidden).toBe(false);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(usageCardEl().hidden).toBe(true);
    expect(document.activeElement === usageEl()).toBe(true); // 焦点归位（焦点管理）
  });
});

describe("Issue #79 ② 五行明细按数据有无渲染（缺省静默不渲染）", () => {
  it("全字段：标题行已用/窗口 + 输入/输出 + 缓存行 + 命中率 + 费用 4 位小数 + 速度缺省零行", () => {
    setRunState("idle");
    sendUsage(45_000, 200_000, FULL);
    usageEl().click();
    expect(usageCardEl().querySelector(".usage-card-title")?.textContent).toContain("已用 45k / 200k");
    expect(rowValue("输入 / 输出")).toBe("12.3k / 4.5k");
    expect(rowValue("缓存读取 / 写入")).toBe("8.1k / 0");
    expect(rowValue("缓存命中率")).toBe("40%"); // 8100/(12300+8100+0)=39.7% → round 40
    expect(rowValue("费用")).toBe("$0.0123"); // 4 位小数
    expect(rowTexts().some((t) => t.startsWith("上轮速度"))).toBe(false); // 无测量不杜撰
    document.body.click();
  });

  it("旧宿主无 usage（字段缺省）→ 明细行静默零渲染（不闪 0 不占位）；标题行照常", () => {
    setRunState("idle");
    sendUsage(45_000, 200_000);
    usageEl().click();
    expect(usageCardEl().querySelector(".usage-card-title")?.textContent).toContain("已用 45k / 200k");
    expect(usageCardEl().querySelectorAll(".usage-detail-row").length).toBe(1); // 仅「无明细」注记行
    expect(rowTexts()[0]).toContain("无明细");
    document.body.click();
  });

  it("缓存全零 → 缓存行零渲染；命中率分母 >0 恒渲染（0% 如实）；费用缺 → 零渲染", () => {
    setRunState("idle");
    sendUsage(45_000, 200_000, { input: 1_000, output: 500, cacheRead: 0, cacheWrite: 0 });
    usageEl().click();
    expect(rowTexts().some((t) => t.startsWith("缓存读取"))).toBe(false); // 仅非零时渲染
    // 分母 = input+cacheRead+cacheWrite > 0（正文口径：仅分母 0 零渲染——0% 命中如实呈现）
    expect(rowValue("缓存命中率")).toBe("0%");
    expect(rowTexts().some((t) => t.startsWith("费用"))).toBe(false); // costTotal 缺省
    expect(rowValue("输入 / 输出")).toBe("1k / 500");
    document.body.click();
    // 真分母 0（四维全 0）→ 命中率零渲染（不闪 NaN）
    sendUsage(45_000, 200_000, { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 });
    usageEl().click();
    expect(rowTexts().some((t) => t.startsWith("缓存命中率"))).toBe(false);
    document.body.click();
  });

  it("上轮速度行：frozenSpeed 定格渲染（A-④ 定格聚合入卡——Date.now 定步进防同拍闪断）", () => {
    const now = vi.spyOn(Date, "now");
    try {
      now.mockReturnValue(1_000);
      setRunState("idle");
      sendUsage(45_000, 200_000, FULL);
      // 一轮测量：running 样本 +2000 tok / 2s = 1000 tok/s → idle 定格
      setRunState("starting");
      now.mockReturnValue(2_000);
      sendUsage(45_000, 200_000, FULL);
      now.mockReturnValue(4_000);
      sendUsage(47_000, 200_000, FULL);
      setRunState("idle");
      usageEl().click();
      expect(rowValue("上轮速度")).toContain("tok/s");
      document.body.click();
      // 新一轮 starting 重置基线 → 无新测量零行（不杜撰）
      setRunState("starting");
      sendUsage(47_000, 200_000, FULL);
      setRunState("idle");
      usageEl().click();
      expect(rowTexts().some((t) => t.startsWith("上轮速度"))).toBe(false);
      document.body.click();
    } finally {
      now.mockRestore();
    }
  });
});

describe("Issue #79 ③ 卡在开时 usage_info 到达即重聚 + A-③/A-④ 回归", () => {
  it("卡在开时新 usage_info 到达 → 明细即时收敛（流式刷新面）", () => {
    setRunState("idle");
    sendUsage(45_000, 200_000, { input: 1, output: 1, cacheRead: 0, cacheWrite: 0 });
    usageEl().click();
    expect(rowValue("输入 / 输出")).toBe("1 / 1");
    sendUsage(45_000, 200_000, { input: 2_000, output: 1_000, cacheRead: 0, cacheWrite: 0 });
    expect(rowValue("输入 / 输出")).toBe("2k / 1k"); // 开态重聚（免重开）
    document.body.click();
  });

  it("A-③ 三档变色回归：75% warn / 90% error（卡展开不影响计量面；【#109 重锚】描边色类切换）", () => {
    setRunState("idle");
    sendUsage(160_000, 200_000, FULL);
    usageEl().click();
    expect((usageEl().querySelector(".usage-ring-fill") as unknown as SVGElement).getAttribute("class")).toContain("usage-tier-warn");
    sendUsage(190_000, 200_000, FULL);
    expect((usageEl().querySelector(".usage-ring-fill") as unknown as SVGElement).getAttribute("class")).toContain("usage-tier-error");
    // 【#98/U-07 + #109 重锚】valuenow 随环迁移（原断言在内层量条 .usage-bar-fill——重锚归因 =
    // Issue #109 形态替换：button 不支持 valuenow 族，量值语义归环本体 .usage-ring；断言语义不减）
    expect((usageEl().querySelector(".usage-ring") as unknown as SVGElement).getAttribute("aria-valuenow")).toBe("95");
    expect(usageEl().getAttribute("aria-valuenow")).toBeNull();
    document.body.click();
  });
});

describe("Issue #79 ④⑤ CSS 契约 + 键盘开合（Enter/Space）", () => {
  it("Enter/Space 开合（tabindex=0 键盘可达）", () => {
    setRunState("idle");
    sendUsage(45_000, 200_000, FULL);
    const meter = usageEl();
    meter.focus();
    meter.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(usageCardEl().hidden).toBe(false);
    meter.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }));
    expect(usageCardEl().hidden).toBe(true);
  });

  it("CSS 契约：token 全走 --sd-*（卡面/行面/值面）+ max-width 100% 窄面板自适应 + 弹层锚", () => {
    const css = read("webview/styles/styles.css");
    const card = (css.match(/\.usage-card\s*\{[^}]*\}/) ?? [""])[0];
    expect(card).toMatch(/max-width:\s*100%/);
    // 【Issue #84 重锄归因】弹层家族实色化：--sd-surface（transparent 兑底）→ --sd-popover-bg
    // （fallback 实色链）；投影面 B-⑧ 冻结例外随弹层家族统一取消（+box-shadow，归因注记
    // styles.css .usage-card 注释 + TASK-057）。断言语义重锄非放宽：背景/投影双重锚。
    expect(card).toMatch(/background:\s*var\(--sd-popover-bg\)/);
    expect(card).toMatch(/box-shadow:\s*var\(--sd-shadow\)/);
    expect(card).toMatch(/border:\s*1px solid var\(--sd-border-strong\)/);
    expect(card).toMatch(/position:\s*absolute/);
    expect(card).toMatch(/bottom:\s*calc\(100% \+ 4px\)/); // model-menu 同口径弹层锚
    expect((css.match(/\.usage-detail-label\s*\{[^}]*\}/) ?? [""])[0]).toMatch(/color:\s*var\(--sd-fg-muted\)/);
    expect((css.match(/\.usage-detail-value\s*\{[^}]*\}/) ?? [""])[0]).toMatch(/font-family:\s*var\(--sd-font-mono\)/);
    // .input-toolbar 内挂载（【批 P11/#205 重锚】原 #input-bottom 独立行退役随迁——chatPanel 模板零改动，webview 层手术创建）
    expect(usageCardEl().parentElement?.id).toBe("input-toolbar");
    expect(read("src/panel/chatPanel.ts")).not.toContain('id="usage-card"');
  });
});
