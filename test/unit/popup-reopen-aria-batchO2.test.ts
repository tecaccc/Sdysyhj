// 批 O2（TASK-086-batchO2-menu）弹层域单测：
//   · #182 [BUG] 弹层重开 AT 不可见——motionExit aria-hidden 永驻修（批 M4 出场编排回归）：
//     出场终态摘除（transitionend/80ms 兜底双校验同点）+ 重开路径守卫（motionEnter 入口摘除
//     残留——四弹层 show* 共乘单源）；matchMedia mock 动效开路径（test/helpers/webview-motion.ts
//     本批新建基建——WHATWG CSSOM View §4.2 契约锚）；关→开→关→开循环 aria-hidden 恒 null
//     （AT 可见性恢复）；门控关路径行为零变化（#158 既有语义回归）；
//   · #183 U-12-3 html lang：chatPanel.getHtml 按界面语言首帧注入（en* → en）+ setLocale
//     热切换同步 document.documentElement.lang（webview i18n 单源）。
// 挂载口径：model-menu-m1 同链路（ChatPanel.getHtml 真实模板 → jsdom body → 冻结入口源码直载）。
// P-18 判据解耦：80ms 兜底 = 测试侧字面量（不 import MOTION_EXIT_FALLBACK_MS 作判据）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";
import * as vscodeStub from "../helpers/vscode-stub";
import { stubMatchMediaMotion } from "../helpers/webview-motion";

function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-batchO2-aria-"));
const sent: unknown[] = [];
let panel: ChatPanel | null = null;

function makeFakeWebview(): Record<string, unknown> & { html: string } {
  return {
    cspSource: "https://test.vscode-ccdn.net",
    asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
    options: {},
    html: "",
    postMessage: (): Promise<boolean> => Promise.resolve(true),
    onDidReceiveMessage: (): { dispose(): void } => ({ dispose(): void {} }),
  };
}
function mountPanel(): { fakeWebview: Record<string, unknown> & { html: string } } {
  const fakeWebview = makeFakeWebview();
  const bridge = { onAny: (): (() => void) => () => {} } as unknown as PiBridge;
  const p = new ChatPanel(
    { extensionUri: { fsPath: workDir, path: workDir } } as never,
    bridge,
    new MemoryLogger(),
    (): SdysyhjConfig => ({ ...DEFAULT_CONFIG }),
    workDir,
    false,
    undefined,
    () => null
  );
  p.resolveWebviewView({ webview: fakeWebview } as never);
  panels.push(p);
  return { fakeWebview };
}
const panels: ChatPanel[] = [];

function mountBody(fakeWebview: Record<string, unknown> & { html: string }): void {
  const bodyHtml = fakeWebview.html
    .slice(fakeWebview.html.indexOf("<body"), fakeWebview.html.indexOf("</body>"))
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/^<body[^>]*>/, "");
  document.body.innerHTML = bodyHtml;
}

beforeAll(async () => {
  const { fakeWebview } = mountPanel();
  panel = panels[0];
  mountBody(fakeWebview);
  (window.Element.prototype as unknown as Record<string, unknown>).scrollIntoView = () => {};
  (window as unknown as Record<string, unknown>).requestAnimationFrame = (cb: (t: number) => void): number => {
    // 直调形态（本文件零渐进渲染断言——menu 开面 ≤ 首帧批量）
    cb(performance.now());
    return 0;
  };
  (window as unknown as Record<string, unknown>).cancelAnimationFrame = (): void => {};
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
  for (const p of panels) p.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  // 动效出场在途幂等守卫下 body 点击可能撞在途窗——先推进兜底再复位
  document.body.click();
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state: "idle" } }));
});

// ---------- DOM 引用与驱动 ----------

const modelBtnEl = (): HTMLButtonElement => document.getElementById("model-selector") as HTMLButtonElement;
const modelMenuEl = (): HTMLElement => document.getElementById("model-menu") as HTMLElement;
const sessionsBtnEl = (): HTMLElement => document.getElementById("session-trigger") as HTMLElement; // 【批 P13/#208 重锚】☰ 退役 → 会话名称触发器
const sessionsMenuEl = (): HTMLElement => document.getElementById("sessions-menu") as HTMLElement;
const sendModeChipEl = (): HTMLButtonElement => document.getElementById("send-mode") as HTMLButtonElement;
const sendModeMenuEl = (): HTMLElement => document.getElementById("send-mode-menu") as HTMLElement;
const usageLineEl = (): HTMLElement => document.getElementById("usage-line") as HTMLElement;
const usageCardEl = (): HTMLElement | null => document.getElementById("usage-card");

function sendModels(models: unknown[]): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "models_list", models } }));
}
function sendUsage(totalTokens: number, contextWindow: number): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "usage_info", totalTokens, contextWindow } }));
}
function setRunState(state: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
}

describe("Issue #182 弹层重开 AT 不可见（motionExit aria-hidden 永驻修——批 M4 回归）", () => {
  it("① 模型菜单 关→开→关→开 循环：出场终态摘除 aria-hidden（80ms 兜底路径）+ 重开恒 null", () => {
    stubMatchMediaMotion(true); // 动效开路径（jsdom 无 matchMedia——桩驱动）
    vi.useFakeTimers();
    sendModels([{ id: "m1", provider: "p", name: "M1" }]);
    modelBtnEl().click(); // 开
    expect(modelMenuEl().hidden).toBe(false);
    expect(modelMenuEl().getAttribute("aria-hidden")).toBeNull(); // 入场零挂载
    document.body.click(); // 关（出场编排起）
    expect(modelMenuEl().classList.contains("sd-motion-out")).toBe(true);
    expect(modelMenuEl().getAttribute("aria-hidden")).toBe("true"); // 出场过渡期在位（#158 既有语义零回退）
    vi.advanceTimersByTime(80); // MOTION_EXIT_FALLBACK_MS 兜底（测试侧字面量 P-18）
    expect(modelMenuEl().hidden).toBe(true);
    expect(modelMenuEl().getAttribute("aria-hidden")).toBeNull(); // #182 出场终态摘除（旧形态永驻即红）
    // 重开：AT 可见性恢复（hidden 翻 false 且 aria-hidden 无残留）
    modelBtnEl().click();
    expect(modelMenuEl().hidden).toBe(false);
    expect(modelMenuEl().getAttribute("aria-hidden")).toBeNull();
    // 第二轮关→开（循环恒 false 断言——Issue 验收 1）
    document.body.click();
    vi.advanceTimersByTime(80);
    modelBtnEl().click();
    expect(modelMenuEl().hidden).toBe(false);
    expect(modelMenuEl().getAttribute("aria-hidden")).toBeNull();
    document.body.click();
    vi.advanceTimersByTime(80);
  });

  it("② transitionend 主路径同点摘除（双校验路径同点——propertyName 校验面）", () => {
    stubMatchMediaMotion(true);
    vi.useFakeTimers();
    modelBtnEl().click();
    document.body.click();
    expect(modelMenuEl().getAttribute("aria-hidden")).toBe("true");
    // 本体 opacity 过渡完成事件 → 立即收尾（target + 属性名双校验通过）
    modelMenuEl().dispatchEvent(new TransitionEvent("transitionend", { propertyName: "opacity", bubbles: true }));
    expect(modelMenuEl().hidden).toBe(true);
    expect(modelMenuEl().getAttribute("aria-hidden")).toBeNull(); // transitionend 路径同点摘除
  });

  it("③ 重开路径守卫：aria-hidden 残留先摘除再入场（motionEnter 单源——四弹层 show* 共乘）", () => {
    stubMatchMediaMotion(true);
    vi.useFakeTimers();
    sendModels([{ id: "m1", provider: "p", name: "M1" }]);
    modelBtnEl().click(); // 开
    document.body.click(); // 关
    vi.advanceTimersByTime(80); // 出场完成（终态摘除已验——见 ①）
    // 关态人工注入残留（旧形态回归面等价：出场后未摘除的遗留/外部遗留）——守卫独立可判
    //（P-10：注入位须在出场终态之后，防 ① 的终态摘除先行化解守卫断言面）
    modelMenuEl().setAttribute("aria-hidden", "true");
    modelBtnEl().click(); // 重开（守卫面：残留先摘除再入场）
    expect(modelMenuEl().hidden).toBe(false);
    expect(modelMenuEl().getAttribute("aria-hidden")).toBeNull();
    document.body.click();
    vi.advanceTimersByTime(80);
  });

  it("④ 四弹层族循环：sessions-menu / send-mode-menu / usage-card 关→开后 aria-hidden 恒 null", () => {
    stubMatchMediaMotion(true);
    vi.useFakeTimers();
    sendUsage(10, 100);
    // 会话菜单
    sessionsBtnEl().click();
    expect(sessionsMenuEl().hidden).toBe(false);
    sessionsBtnEl().click(); // 触发钮再点击 = 收起（出场编排起）
    vi.advanceTimersByTime(80);
    expect(sessionsMenuEl().hidden).toBe(true);
    expect(sessionsMenuEl().getAttribute("aria-hidden")).toBeNull();
    sessionsBtnEl().click();
    expect(sessionsMenuEl().hidden).toBe(false);
    expect(sessionsMenuEl().getAttribute("aria-hidden")).toBeNull();
    sessionsBtnEl().click();
    vi.advanceTimersByTime(80);
    // 发送模式菜单
    sendModeChipEl().click();
    expect(sendModeMenuEl().hidden).toBe(false);
    sendModeChipEl().click();
    vi.advanceTimersByTime(80);
    expect(sendModeMenuEl().hidden).toBe(true);
    expect(sendModeMenuEl().getAttribute("aria-hidden")).toBeNull();
    sendModeChipEl().click();
    expect(sendModeMenuEl().hidden).toBe(false);
    expect(sendModeMenuEl().getAttribute("aria-hidden")).toBeNull();
    sendModeChipEl().click();
    vi.advanceTimersByTime(80);
    // 用量计量卡（第四弹层——域外文件经 motionEnter/motionExit 单源同覆盖）
    usageLineEl().click();
    expect(usageCardEl()?.hidden).toBe(false);
    usageLineEl().click();
    vi.advanceTimersByTime(80);
    expect(usageCardEl()?.hidden).toBe(true);
    expect(usageCardEl()?.getAttribute("aria-hidden")).toBeNull();
    usageLineEl().click();
    expect(usageCardEl()?.hidden).toBe(false);
    expect(usageCardEl()?.getAttribute("aria-hidden")).toBeNull();
    usageLineEl().click();
    vi.advanceTimersByTime(80);
  });

  it("⑤ 门控关路径行为零变化：出场零延迟直调（aria-hidden 零挂载 + 同步 hidden 置位）", () => {
    stubMatchMediaMotion(false); // OS 关动效（门控关 = #158 方案 3 零延迟路径——既有语义）
    vi.useFakeTimers();
    sendModels([{ id: "m1", provider: "p", name: "M1" }]);
    modelBtnEl().click();
    document.body.click();
    expect(modelMenuEl().hidden).toBe(true); // 同步直调（零定时器等待）
    expect(modelMenuEl().getAttribute("aria-hidden")).toBeNull(); // 门控关零挂载（行为零变化）
    expect(modelMenuEl().classList.contains("sd-motion-out")).toBe(false);
  });
});

describe("Issue #183 U-12-3 html lang（getHtml 首帧注入 + setLocale 热切换同步）", () => {
  const setStubLanguage = (lang: string): void => {
    (vscodeStub.env as unknown as { language: string }).language = lang;
  };

  afterEach(() => {
    setStubLanguage("zh-CN"); // 桩复位（缺省口径——跨例零污染）
  });

  it("① getHtml 首帧注入：en-US 界面语言 → <html lang=\"en\">；zh-CN 缺省 → zh-CN", () => {
    setStubLanguage("en-US");
    const { fakeWebview } = mountPanel();
    expect(fakeWebview.html).toContain('<html lang="en">'); // en* 归一 en（webview i18n 同口径）
    setStubLanguage("zh-CN");
    const zh = mountPanel();
    expect(zh.fakeWebview.html).toContain('<html lang="zh-CN">');
  });

  it("② setLocale 热切换同步 document.documentElement.lang（webview 单源——config 载荷驱动）", () => {
    window.dispatchEvent(
      new MessageEvent("message", { data: { kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", locale: "en-US" } })
    );
    expect(document.documentElement.getAttribute("lang")).toBe("en");
    window.dispatchEvent(
      new MessageEvent("message", { data: { kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", locale: "zh-CN" } })
    );
    expect(document.documentElement.getAttribute("lang")).toBe("zh-CN");
  });

  it("③ 源码锚：getHtml lang 注入行 + setLocale 同步行（防静默回退）", () => {
    const chatPanelSrc = fs.readFileSync(path.join(root, "src", "panel", "chatPanel.ts"), "utf8");
    expect(chatPanelSrc).toContain('const htmlLang = vscode.env.language.toLowerCase().startsWith("en") ? "en" : "zh-CN";');
    expect(chatPanelSrc).toContain('<html lang="${htmlLang}">');
    const i18nSrc = fs.readFileSync(path.join(root, "webview", "i18n.ts"), "utf8");
    expect(i18nSrc).toContain('document.documentElement.setAttribute("lang", currentPack);');
  });
});
