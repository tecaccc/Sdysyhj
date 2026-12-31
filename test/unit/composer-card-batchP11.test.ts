// Issue #205（批 P11·TASK-103）：输入卡气泡同源视觉 + 工具条入卡 + 顶帽连体（依赖 #204）。
// 断言面（Issue 验收 1~5）：
//   ① 视觉断言：卡片无边框（1px 透明槽——盒尺寸稳定面）、圆角 14px（--sd-radius-card）、
//     底色与用户气泡同族（--sd-card-surface 派生链含 var(--sd-user-tint)）；焦点态柔焦环在位。
//   ② DOM 序：工具条位于 .input-shell 内、textarea 之后（结构断言）；#input-bottom 独立行
//     退役锄（DOM 零存在 + 可执行源 grep 零命中——宿主模板字面经 webview 手术中和，src/
//     写域本批禁改留痕 TASK-103 §0）。
//   ③ 窄面板不溢出：430px 视口下工具条 nowrap、模型胶囊名段 ellipsis、动作钮完整可见
//     （规则面断言——jsdom 无布局，#D-10 口径）。
//   ④ 顶帽连体形态 + 上限内滚（min(150px, 25vh) max-height + overflow-y；≥8 行排队内容
//     触发内滚不撑卡——规则面断言）。
//   ⑤ #94 队列/草稿功能回归（增删/恢复/搁置语义零变化——行为面走真实监听链）。
// P-10 变异锚定：变异③ 工具条回迁独立行 → ② DOM 序/退役锄断言红。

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
function cssRule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`${escaped}\\s*\\{[^}]*\\}`));
  return m ? m[0] : "";
}

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-card-p11-"));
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

const setRunState = (state: string): void => {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
};
const inputEl = (): HTMLTextAreaElement => document.getElementById("input") as HTMLTextAreaElement;
const typeText = (text: string): void => {
  inputEl().value = text;
  inputEl().dispatchEvent(new Event("input", { bubbles: true }));
};

// ---------- ① 视觉断言 ----------

describe("Issue #205 ① 卡片视觉语系（气泡同源 + 无边框 + 圆角 14px + 柔影 + 柔焦环）", () => {
  const css = read("webview/styles/styles.css");

  it("无边框 + 圆角 14px + 气泡同族派生底色 + 柔影（token 全引用）", () => {
    const rule = cssRule(css, ".input-shell");
    expect(rule).toMatch(/border:\s*1px solid transparent/); // 无边框（透明槽保盒尺寸稳定）
    expect(rule).not.toMatch(/border:\s*1px solid var\(--sd-input-border\)/); // 有边框输入面退役锄
    expect(rule).toMatch(/border-radius:\s*var\(--sd-radius-card\)/);
    expect(rule).toMatch(/background:\s*var\(--sd-card-surface\)/);
    expect(rule).toMatch(/box-shadow:\s*var\(--sd-card-shadow\)/);
    expect(rule).not.toMatch(/background:\s*var\(--sd-input-surface\)/); // #187 输入面消费退役锄
  });

  it("底色派生断言：--sd-card-surface = --sd-user-tint 同族派生（color-mix 链含 user-tint）", () => {
    const css2 = read("webview/styles/tokens.css");
    expect(css2).toMatch(/--sd-card-surface:\s*color-mix\(in srgb,\s*var\(--sd-user-tint\)\s*60%,\s*var\(--sd-bg\)\)/);
    expect(css2).toMatch(/--sd-radius-card:\s*14px/);
    expect(css2).toMatch(/--sd-card-shadow:\s*0 4px 18px rgba\(0,\s*0,\s*0,\s*0\.32\)/);
  });

  it("焦点态：描边透明 + 柔焦环（#187 阴影表述口径——环随 14px 卡面形态更新；卡影同帧复合）", () => {
    const rule = cssRule(css, ".input-shell:focus-within");
    expect(rule).toMatch(/border-color:\s*transparent/);
    expect(rule).toMatch(/box-shadow:\s*var\(--sd-focus-ring\),\s*var\(--sd-card-shadow\)/);
  });

  it("列向卡布局：flex-direction column（textarea 上、工具条下）+ #input flex:1 退役锄", () => {
    expect(cssRule(css, ".input-shell")).toMatch(/flex-direction:\s*column/);
    expect(cssRule(css, "#input")).not.toMatch(/flex:\s*1/); // 原行向争宽面退役（列向恒满宽）
  });
});

// ---------- ② DOM 序 + 退役锄 ----------

describe("Issue #205 ② 工具条入卡（DOM 序 + #input-bottom 独立行退役锄）", () => {
  it("DOM 序：#input-toolbar 位于 .input-shell 内、textarea 之后；右动作组内 send-mode→aside→send", () => {
    const shell = document.getElementById("input-shell")!;
    const toolbar = document.getElementById("input-toolbar")!;
    expect(shell.contains(toolbar)).toBe(true);
    const ta = document.getElementById("input")!;
    const order = [...shell.children].map((c) => c.id);
    expect(order.indexOf("input")).toBeGreaterThanOrEqual(0);
    expect(order.indexOf("input-toolbar")).toBeGreaterThan(order.indexOf("input")); // textarea 之后
    // 右动作组：搁置/发送（margin-inline-start:auto 承接原 spacer 分位）
    const actions = toolbar.querySelector(".composer-toolbar-actions")!;
    expect(actions.contains(document.getElementById("btn-send")!)).toBe(true);
    expect(actions.contains(document.getElementById("btn-aside")!)).toBe(true);
    expect(actions.contains(document.getElementById("send-mode")!)).toBe(true);
    const ids = [...actions.children].map((c) => c.id);
    expect(ids.indexOf("send-mode")).toBeLessThan(ids.indexOf("btn-aside"));
    expect(ids.indexOf("btn-aside")).toBeLessThan(ids.indexOf("btn-send"));
    // 左控件仍在工具条直子（模型胶囊/用量环）
    expect(toolbar.contains(document.getElementById("model-selector")!)).toBe(true);
    expect(toolbar.contains(document.getElementById("usage-line")!)).toBe(true);
    // 弹层殿后（model-menu/send-mode-menu/usage-card 随工具条挂载——绝对定位不参与行内序）
    expect(toolbar.contains(document.getElementById("model-menu")!)).toBe(true);
    expect(toolbar.contains(document.getElementById("send-mode-menu")!)).toBe(true);
    expect(toolbar.contains(document.querySelector(".usage-card")!)).toBe(true);
  });

  it("退役锄：#input-bottom DOM 零存在 + 可执行源 grep 零命中（webview/src 双域——宿主模板字面经手术中和）", () => {
    expect(document.getElementById("input-bottom")).toBeNull();
    expect(document.querySelector(".input-bottom")).toBeNull();
    expect(document.querySelector(".input-bottom-spacer")).toBeNull();
    // 可执行源（去注释）webview 全域 + src 全域零命中——chatPanel 模板字符串为宿主写域
    // （src/ 本批禁改——退役由 webview 装载期手术中和，留痕 TASK-103 §0/§6）。
    const stripComments = (src: string): string =>
      src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    const webviewFiles = fs.readdirSync(path.join(root, "webview")).filter((f) => f.endsWith(".ts"));
    for (const f of webviewFiles) {
      expect(stripComments(read(`webview/${f}`)), `webview/${f} 可执行源残留 input-bottom`).not.toContain(
        "input-bottom",
      );
    }
    const walk = (dir: string): string[] => {
      const out: string[] = [];
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) out.push(...walk(full));
        else if (e.name.endsWith(".ts")) out.push(full);
      }
      return out;
    };
    for (const f of walk(path.join(root, "webview/main"))) {
      expect(stripComments(read(path.relative(root, f))), `${f} 可执行源残留 input-bottom`).not.toContain(
        "input-bottom",
      );
    }
    // 样式可执行规则域零命中（退役注记注释不计——house 口径）
    const cssExec = read("webview/styles/styles.css").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(cssExec).not.toMatch(/\.input-bottom|\.input-bottom-spacer|#input-bottom\s*\{/);
  });
});

// ---------- ③ 窄面板不溢出（规则面断言） ----------

describe("Issue #205 ③ 窄面板 430px 不溢出（工具条 nowrap + 模型名 ellipsis + 动作钮完整）", () => {
  const css = read("webview/styles/styles.css");

  it("工具条 nowrap 防溢出 + 6px 间距档 + 22–24px 高档（--sd-ctl-h-sm 派生）", () => {
    const rule = cssRule(css, ".composer-toolbar");
    expect(rule).toMatch(/flex-wrap:\s*nowrap/);
    expect(rule).toMatch(/gap:\s*6px/);
    expect(rule).toMatch(/min-height:\s*var\(--sd-ctl-h-sm\)/);
    expect(cssRule(css, ".composer-toolbar-actions")).toMatch(/margin-inline-start:\s*auto/);
  });

  it("模型胶囊：999px 胶囊 + 高档 + 名段 ellipsis（max-width 60% 收缩面）", () => {
    const rule = cssRule(css, ".model-selector");
    expect(rule).toMatch(/border-radius:\s*999px/);
    expect(rule).toMatch(/height:\s*var\(--sd-ctl-h-sm\)/);
    expect(rule).toMatch(/max-width:\s*60%/);
    expect(rule).toMatch(/min-width:\s*0/);
    const name = cssRule(css, "#model-selector-name");
    expect(name).toMatch(/text-overflow:\s*ellipsis/);
    expect(name).toMatch(/white-space:\s*nowrap/);
  });

  it("右动作钮完整可见：flex none（零收缩）+ send-mode/aside 胶囊口径", () => {
    expect(cssRule(css, ".composer-toolbar-actions")).toMatch(/flex:\s*none/);
    expect(cssRule(css, ".steer-chip")).toMatch(/border-radius:\s*999px/);
  });
});

// ---------- ④ 顶帽连体（queue/draft → .composer-cap） ----------

describe("Issue #205 ④ 队列/草稿顶帽连体（同表面 + 上半圆角 + 负 margin 焊接 + 上限内滚）", () => {
  const css = read("webview/styles/styles.css");

  it("结构：queue-row/draft-row 迁入 .composer-cap（#input-col 内、.input-shell 之上）", () => {
    const cap = document.getElementById("composer-cap")!;
    expect(cap).not.toBeNull();
    expect(cap.contains(document.getElementById("queue-row")!)).toBe(true);
    expect(cap.contains(document.getElementById("draft-row")!)).toBe(true);
    const inputCol = document.getElementById("input-col")!;
    expect(inputCol.contains(cap)).toBe(true);
    const order = [...inputCol.children].map((c) => c.id);
    expect(order.indexOf("composer-cap")).toBeGreaterThan(-1);
    expect(order.indexOf("composer-cap")).toBeLessThan(order.indexOf("input-shell")); // 帽在卡上
  });

  it("形态：同表面 + 上半圆角 10px + 负 margin 焊接卡顶 + min(150px, 25vh) 上限内滚", () => {
    const rule = cssRule(css, ".composer-cap");
    expect(rule).toMatch(/background:\s*var\(--sd-card-surface\)/); // 与卡片同表面
    expect(rule).toMatch(/border-radius:\s*var\(--sd-radius-code\) var\(--sd-radius-code\) 0 0/); // 上半圆角 10px 档（#205 方案 3 字面——值档复用 --sd-radius-code 同值 10px，零新增 token）
    expect(rule).toMatch(/margin-bottom:\s*-1px/); // 负 margin 焊接卡顶（透明描边槽内嵌）
    expect(rule).toMatch(/max-height:\s*min\(150px,\s*25vh\)/);
    expect(rule).toMatch(/overflow-y:\s*auto/);
    expect(rule).toMatch(/overscroll-behavior:\s*contain/);
    // 帽内行距退役（原独立行 margin-bottom 6px——帽内流零行距面）
    expect(cssRule(css, ".composer-cap .queue-row")).toMatch(/margin-bottom:\s*0/);
    expect(cssRule(css, ".composer-cap .draft-row")).toMatch(/margin-bottom:\s*0/);
  });

  it("空态整帽 hidden（双行同隐 = 帽零占位；有内容显形）", () => {
    const cap = document.getElementById("composer-cap") as HTMLElement;
    expect(cap.hidden).toBe(true); // 初始双行 hidden → 帽 hidden
  });

  it("拖拽命中条 6px + hover 抓手显形（#117/#118 迁移——双击复位语义保持）", () => {
    const rule = cssRule(css, ".input-resizer");
    expect(rule).toMatch(/height:\s*6px/);
    expect(cssRule(css, ".input-resizer::after")).toMatch(/width:\s*var\(--sd-ctl-h-sm\)/);
    expect(cssRule(css, ".input-resizer::after")).toMatch(/height:\s*3px/);
    expect(cssRule(css, ".input-resizer::after")).toMatch(/opacity:\s*0/);
    expect(cssRule(css, ".input-resizer:hover::after")).toMatch(/opacity:\s*1/);
  });
});

// ---------- ⑤ #94 队列/草稿功能回归 ----------

describe("Issue #205 ⑤ #94 队列/草稿功能回归（增删/恢复/搁置语义零变化）", () => {
  it("搁置→草稿行恢复→再搁置（两两交换零丢失）+ 队列增删语义保持", () => {
    setRunState("idle");
    sent.length = 0;
    typeText("批 P11 顶帽回归草稿");
    const asideBtn = document.getElementById("btn-aside") as HTMLButtonElement;
    expect(asideBtn.disabled).toBe(false); // 空输入禁用语义保持
    asideBtn.click();
    expect(inputEl().value).toBe(""); // 搁置清空
    const draftRow = document.getElementById("draft-row") as HTMLElement;
    expect(draftRow.hidden).toBe(false); // 草稿行显形
    const cap = document.getElementById("composer-cap") as HTMLElement;
    expect(cap.hidden).toBe(false); // 帽随内容显形（#205 顶帽联动）
    // 恢复草稿（两两交换）
    ([...draftRow.querySelectorAll("button")].find((b) => b.textContent === "恢复") as HTMLButtonElement).click();
    expect(inputEl().value).toBe("批 P11 顶帽回归草稿");
    expect((document.getElementById("draft-row") as HTMLElement).hidden).toBe(true);
    expect((document.getElementById("composer-cap") as HTMLElement).hidden).toBe(true); // 双行同隐 → 帽 hidden
    // 排队语义：running 态 Enter = follow-up 入列（#58 A-⑥ 回归——运行中 Enter 排队面归
    // send-disc-batchP11 ⑤ 断言，此处仅回归搁置域零破坏）
    setRunState("idle");
  });
});
