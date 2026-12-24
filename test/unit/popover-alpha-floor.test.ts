// Issue #126（TASK-072 双连之二）：模型弹层背景近乎透明——两路成因双修单测。
//   ① 成因 A（token 链无终端硬兜底）：styles.css :root --sd-bg 链尾 #1e1e1e 字面实色锚
//     （宿主变量全缺位 → guaranteed-invalid 透明终结；正常主题零影响）；--sd-popover-bg
//     传递链口径不动锚（#84 单一真源延续）；
//   ② 成因 B（主题低 alpha 直通）：boot alpha 地板纯函数三件（parseCssColor /
//     compositeColorOver / popoverAlphaFloorValue）——玻璃主题低 alpha → 「合成于 --sd-bg」
//     实色覆写值；实色/近实色/不可解析 → null 零覆写；bg 不可解析 → 链尾硬兜底色承接；
//   ③ boot 接线锚：applyPopoverAlphaFloor() 调用在 main.ts boot 尾在位（撤接线即红）；
//     jsdom 无样式表宿主 computed 空值 → 不可解析 → 零覆写（正常通道零影响面亲证）。
// P-10 变异自证红点（/tmp 备份→变异→定向跑→还原，留痕 TASK-072 §4）：
//   变异「撤链尾」= --sd-bg 补尾回退 → ① 红；变异「撤 boot 接线」→ ③ 红。
// 弹层家族同口径核验（Issue 验收 ④）由 --sd-popover-bg 单一真源 + popover-family.test.ts
//   ② 六消费面锚既有覆盖（本批重锚 --sd-bg 链）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";
/** main 模块动态引用（beforeAll 建 DOM 后 import——模块顶层即取 DOM 锚，静态 import 会早于装配求值）。 */
let mainModule: typeof import("../../webview/main");

function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-popover-floor-"));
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
  mainModule = await import("../../webview/main");
});

afterAll(() => {
  panel?.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

const rootBlock = (): string => {
  const css = read("webview/styles/styles.css");
  return (css.match(/:root\s*\{[\s\S]*?\n\}/) ?? [""])[0];
};

describe("Issue #126 ① 成因 A：链尾硬兜底锚（styles.css :root 字面）", () => {
  it("--sd-bg 链尾 #1e1e1e 在位（三级实色链——宿主变量全缺位不再透明）", () => {
    expect(rootBlock()).toMatch(/--sd-bg:\s*var\(--vscode-sideBar-background,\s*var\(--vscode-editor-background,\s*#1e1e1e\)\)/);
  });

  it("--sd-popover-bg 传递链口径不动（#84 单一真源延续，成因 A 经 --sd-bg 传递生效）", () => {
    expect(rootBlock()).toMatch(/--sd-popover-bg:\s*var\(--vscode-editorWidget-background,\s*var\(--sd-bg\)\)/);
  });
});

describe("Issue #126 ② 成因 B：alpha 地板纯函数（parseCssColor 三形态）", () => {
  it("hex 3/4/6/8 + rgb()/rgba() 逗号与空格分隔 + 斜杠 alpha + transparent 全式解析", () => {
    expect(mainModule.parseCssColor("#1e1e1e")).toEqual({ r: 30, g: 30, b: 30, a: 1 });
    expect(mainModule.parseCssColor("#abc")).toEqual({ r: 170, g: 187, b: 204, a: 1 });
    expect(mainModule.parseCssColor("#fffa")).toEqual({ r: 255, g: 255, b: 255, a: 170 / 255 }); // aa = 170 → 0.6667
    expect(mainModule.parseCssColor("rgb(37, 37, 38)")).toEqual({ r: 37, g: 37, b: 38, a: 1 });
    expect(mainModule.parseCssColor("rgba(37, 37, 38, 0.15)")).toEqual({ r: 37, g: 37, b: 38, a: 0.15 });
    expect(mainModule.parseCssColor("rgb(30 30 30 / 0.5)")).toEqual({ r: 30, g: 30, b: 30, a: 0.5 });
    expect(mainModule.parseCssColor("rgba(37, 37, 38, 15%)")).toEqual({ r: 37, g: 37, b: 38, a: 0.15 }); // alpha 百分式；通道百分式不支持 → null（下组）
    expect(mainModule.parseCssColor("transparent")).toEqual({ r: 0, g: 0, b: 0, a: 0 });
  });

  it("空值/未知函数/越界通道 → null（boot 兜底保守不覆写）", () => {
    expect(mainModule.parseCssColor("")).toBeNull();
    expect(mainModule.parseCssColor("hsl(210, 10%, 20%)")).toBeNull();
    expect(mainModule.parseCssColor("color-mix(in srgb, #fff 10%, transparent)")).toBeNull();
    expect(mainModule.parseCssColor("rgb(300, 0, 0)")).toBeNull();
    expect(mainModule.parseCssColor("rgba(50%, 50%, 50%, 15%)")).toBeNull(); // 通道百分式不解析（VS Code 主题面 hex/rgb 两式外保守不覆写）
  });
});

describe("Issue #126 ②b alpha 地板裁决（Issue 五组对照表同构）", () => {
  it("场景⑤玻璃主题（alpha 0.15）→ 合成实色覆写值（alpha = 1 ≥ 0.9 验收口径）", () => {
    // rgba(37,37,38,0.15) 合成于 Dark+ --sd-bg rgb(30,30,30)：0.15·37 + 0.85·30 = 31.05 → rgb(31,31,31)
    expect(mainModule.popoverAlphaFloorValue("rgba(37, 37, 38, 0.15)", "rgb(30, 30, 30)")).toBe("rgb(31, 31, 31)");
  });

  it("场景②③正常主题实色 + 近实色（alpha ≥ 0.9）→ null 零覆写（正常主题零回退）", () => {
    expect(mainModule.popoverAlphaFloorValue("rgb(37, 37, 38)", "rgb(30, 30, 30)")).toBeNull();
    expect(mainModule.popoverAlphaFloorValue("rgba(37, 37, 38, 0.95)", "rgb(30, 30, 30)")).toBeNull();
  });

  it("场景①无变量宿主字面链尾（#1e1e1e 经 --sd-bg 传递）→ null 零覆写（成因 A 由 CSS 链担纲）", () => {
    expect(mainModule.popoverAlphaFloorValue("#1e1e1e", "#1e1e1e")).toBeNull();
  });

  it("popover 不可解析 → null；bg 不可解析 → 链尾硬兜底色承接合成", () => {
    expect(mainModule.popoverAlphaFloorValue("hsl(210, 10%, 20%)", "rgb(30, 30, 30)")).toBeNull();
    // rgba(255,255,255,0.1) 合成于硬兜底 rgb(30,30,30)：0.1·255+0.9·30 = 52.5 → rgb(53,53,53)
    expect(mainModule.popoverAlphaFloorValue("rgba(255, 255, 255, 0.1)", "")).toBe("rgb(53, 53, 53)");
  });

  it("半透明底（bg alpha < 1）：source-over 分级抬升（透明度单调改善，如实非强制 1）", () => {
    const out = mainModule.compositeColorOver({ r: 37, g: 37, b: 38, a: 0.5 }, { r: 30, g: 30, b: 30, a: 0.5 });
    expect(out.a).toBeCloseTo(0.75);
    expect(mainModule.popoverAlphaFloorValue("rgba(37, 37, 38, 0.5)", "rgba(30, 30, 30, 0.5)")).toBe(
      "rgba(35, 35, 35, 0.75)"
    );
  });
});

describe("Issue #126 ③ boot 接线锚", () => {
  it("applyPopoverAlphaFloor() 调用在 boot 尾在位（撤接线即红）", () => {
    expect(read("webview/main.ts")).toContain("applyPopoverAlphaFloor();");
  });

  it("jsdom 无样式表宿主（computed 空值 = 不可解析）→ 零覆写零污染", () => {
    expect(document.documentElement.style.getPropertyValue("--sd-popover-bg")).toBe("");
  });
});
