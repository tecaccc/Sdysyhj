// Issue #206（批 P11·TASK-103）：发送钮盘形态恢复 + 运行态原位红盘双态 + 白点呼吸灯
//（翻案 #186；#77 保持强化）。断言面（Issue 验收 1~5）：
//   ① 盘几何/配色：24px（--sd-ctl-h-sm 派生档零漂移 + tokens 字面锚）、单色反转（fg 底/
//     bg 图标）、图标 12px、运行态红盘 --sd-error 派生底 + --sd-error-on 图标。
//   ② 双态联动：运行开始 → 图标/配色/语义（title=停止）三联动；停止 → 全复位（#77 机制
//     零触碰——aria/title/幂等 abort 行为回归）。
//   ③ 位置零移动：四态（idle/输入/运行/运行中打字）矩形恒等——jsdom 无布局（#D-10），
//     断言落在规则面/类面：.running 规则域零布局位声明（width/height/margin/padding/
//     position/inset/transform）+ #btn-send 零 transition/transform + 结构恒等（零 DOM 增删）。
//   ④ 呼吸：animationName/时长/iteration（规则面）+ 相位关键帧字面（1↔0.4）+ reduce 静止
//     （no-preference 正向包裹）+ 停止即熄灭（选择器域随 .running/disabled 收窄）。
//   ⑤ 运行中 Enter = 排队回归（#58/#74 插话域零触碰——follow-up 入列 + 输入清空）。
// 退役面：btn-stop-pulse 旧键名退役锄 + --stop-gutter/浮动停止钮零残留（#77 已锄负锚兜底）。
// P-10 变异锚定：变异③同域红（DOM 面）+ 本文件 ①/④ 规则面独立红（键名/几何回退即红）。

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

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-disc-p11-"));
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
const sendBtn = (): HTMLButtonElement => document.getElementById("btn-send") as HTMLButtonElement;
const inputEl = (): HTMLTextAreaElement => document.getElementById("input") as HTMLTextAreaElement;
const sendModeEl = (): HTMLButtonElement => document.getElementById("send-mode") as HTMLButtonElement;
const typeText = (text: string): void => {
  inputEl().value = text;
  inputEl().dispatchEvent(new Event("input", { bubbles: true }));
};
const pressEnter = (): void => {
  inputEl().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
};
const prompts = (): unknown[] => sent.filter((m) => (m as { kind?: string }).kind === "prompt");

// ---------- ① 盘几何/配色 ----------

describe("Issue #206 ① 盘几何/配色（24px 单色反转盘 + 幽灵态 + 阶梯）", () => {
  const css = read("webview/styles/styles.css");

  it("几何：24×24（--sd-ctl-h-sm 派生档零漂移——tokens 字面锚）+ 盘圆 50% + grid 居中", () => {
    const rule = cssRule(css, "#btn-send");
    expect(rule).toMatch(/width:\s*var\(--sd-ctl-h-sm\)/);
    expect(rule).toMatch(/height:\s*var\(--sd-ctl-h-sm\)/);
    expect(rule).toMatch(/border-radius:\s*50%/); // 盘圆（#186 值域批 P11 扩容——50% 圆点档消费面）
    expect(rule).toMatch(/display:\s*grid/);
    expect(rule).toMatch(/place-items:\s*center/);
    expect(rule).toMatch(/padding:\s*0/);
    // 24px 字面锚（tokens 派生档——13px 基号 × 1.85 = 24.05 → 24px 圆整零漂移）
    expect(read("webview/styles/tokens.css")).toMatch(
      /--sd-ctl-h-sm:\s*round\(calc\(var\(--sd-font-size\) \* 1\.85\),\s*1px\)/,
    );
  });

  it("反转配色：idle = fg 底 / bg 图标（单色反转盘字面）", () => {
    const rule = cssRule(css, "#btn-send");
    expect(rule).toMatch(/background:\s*var\(--sd-fg\)/);
    expect(rule).toMatch(/color:\s*var\(--sd-bg\)/);
  });

  it("disabled 幽灵态：透明底 + muted 图标（盘消隐面）+ hover/pressed 单色阶梯（fg↔bg mix）", () => {
    expect(cssRule(css, "#btn-send:disabled")).toMatch(/background:\s*transparent/);
    expect(cssRule(css, "#btn-send:disabled")).toMatch(/color:\s*var\(--sd-fg-muted\)/);
    expect(cssRule(css, "#btn-send:not(:disabled):hover")).toMatch(
      /background:\s*color-mix\(in srgb,\s*var\(--sd-fg\) 88%,\s*var\(--sd-bg\)\)/,
    );
    expect(cssRule(css, "#btn-send:not(:disabled):active")).toMatch(
      /background:\s*color-mix\(in srgb,\s*var\(--sd-fg\) 78%,\s*var\(--sd-bg\)\)/,
    );
  });

  it("图标 12px：#77 既有手术覆写保持（DOM 属性面——模板 15px 覆写）", () => {
    const stopIcon = sendBtn().querySelector("svg.btn-send-icon-stop")!;
    expect(stopIcon.getAttribute("width")).toBe("12");
    expect(stopIcon.getAttribute("height")).toBe("12");
    const rect = stopIcon.querySelector("rect")!;
    expect(rect.getAttribute("width")).toBe("7");
    expect(rect.getAttribute("rx")).toBe("2");
  });

  it("运行态红盘：--sd-error 派生底（86% 混 bg）+ 白图标 --sd-error-on + error 阶梯", () => {
    expect(cssRule(css, "#btn-send.running")).toMatch(
      /background:\s*color-mix\(in srgb,\s*var\(--sd-error\) 86%,\s*var\(--sd-bg\)\)/,
    );
    expect(cssRule(css, "#btn-send.running")).toMatch(/color:\s*var\(--sd-error-on\)/);
    expect(read("webview/styles/tokens.css")).toMatch(/--sd-error-on:\s*#ffffff/);
    expect(cssRule(css, "#btn-send.running:not(:disabled):hover")).toMatch(
      /background:\s*color-mix\(in srgb,\s*var\(--sd-error\) 96%,\s*var\(--sd-bg\)\)/,
    );
    expect(cssRule(css, "#btn-send.running:not(:disabled):active")).toMatch(/background:\s*var\(--sd-error\)/);
  });
});

// ---------- ②③ 双态联动 + 位置零移动 ----------

describe("Issue #206 ② 双态联动（#77 机制零触碰——行为回归）", () => {
  it("idle：aria/title=发送 + 图标 up 显/stop 隐；运行开始：停止图标/红盘类/语义三联动", () => {
    setRunState("idle");
    expect(sendBtn().getAttribute("aria-label")).toBe("发送");
    expect(sendBtn().title).toBe("发送");
    expect(sendBtn().classList.contains("running")).toBe(false);
    expect(cssRule(read("webview/styles/styles.css"), "#btn-send .btn-send-icon-stop")).toMatch(
      /display:\s*none/,
    );
    // 运行开始：三联动（类单源——图标/配色/呼吸全随 .running）
    setRunState("streaming");
    expect(sendBtn().classList.contains("running")).toBe(true);
    expect(sendBtn().getAttribute("aria-label")).toBe("停止");
    expect(sendBtn().title).toBe("停止");
    expect(sendBtn().disabled).toBe(false); // 停止恒态：空输入不禁用
    // 停止 → 全复位
    setRunState("idle");
    expect(sendBtn().classList.contains("running")).toBe(false);
    expect(sendBtn().title).toBe("发送");
  });

  it("点击行为：running 点击 = abort（幂等 + 在途「正在停止…」）——#77 回归", () => {
    sent.length = 0;
    setRunState("streaming");
    sendBtn().click();
    expect(sent).toEqual([{ kind: "abort" }]);
    expect(sendBtn().disabled).toBe(true);
    expect(sendBtn().title).toBe("正在停止…");
    sendBtn().click(); // 幂等
    expect(sent).toHaveLength(1);
    setRunState("idle");
    expect(sendBtn().title).toBe("发送");
  });
});

describe("Issue #206 ③ 位置零移动（四态矩形恒等——规则面/类面断言；jsdom 无布局 #D-10）", () => {
  it(".running 规则域零布局位声明（形变不入布局——width/height/margin/padding/position/inset/transform 全灭）", () => {
    const css = read("webview/styles/styles.css");
    for (const sel of [
      "#btn-send.running",
      "#btn-send.running:not(:disabled):hover",
      "#btn-send.running:not(:disabled):active",
      "#btn-send.running:disabled",
    ]) {
      const rule = cssRule(css, sel);
      expect(rule, `${sel} 规则缺失`).not.toBe("");
      expect(rule, `${sel} 不得含布局位声明（位置零移动口径）`).not.toMatch(
        /\b(width|height|min-width|min-height|margin|padding|position|inset|left|right|top|bottom|transform|flex-basis)\s*:/,
      );
    }
    // 基态零 transition/transform（四态切换零位形/零渐变面——#58 A-⑤ crossfade 零回归保持）
    const base = cssRule(css, "#btn-send");
    expect(base).not.toMatch(/transition:/);
    expect(base).not.toMatch(/transform:/);
  });

  it("四态结构恒等（idle/输入/运行/运行中打字——DOM 节点零增删、盒模型类面零变化）", () => {
    const structureSnapshot = (): string => {
      const b = sendBtn();
      return `${b.outerHTML.split(" aria-")[0]}|${b.className}|${b.tagName}`;
    };
    setRunState("idle");
    typeText("");
    const idle = structureSnapshot();
    typeText("四态恒等输入");
    const typing = structureSnapshot();
    setRunState("streaming");
    const running = structureSnapshot();
    typeText("运行中打字");
    const runningTyping = structureSnapshot();
    // 结构面（DOM 子树/元素类面）四态恒等：.running 类为唯一变量——位形属性零参与者
    expect(idle).toBe(typing);
    expect(typing.split("|")[1]).not.toContain("running");
    expect(running.split("|")[1]).toContain("running"); // 唯一变量 = 配色/图标/呼吸单源类
    expect(runningTyping).toBe(running);
    // .running 类切换仅入配色/图标域（布局类零挂载）
    expect(sendBtn().style.length).toBe(0); // 行内样式零（布局零干预）
    setRunState("idle");
  });
});

// ---------- ④ 白点呼吸灯 ----------

describe("Issue #206 ④ 白点呼吸灯（红盘静止 + 盘内图标 opacity 呼吸）", () => {
  const css = read("webview/styles/styles.css");

  it("animationName/duration/iteration：btn-send-dot-breathe + 1.6s token + ease-in-out infinite（目标 = 盘内停止图标）", () => {
    const rule = cssRule(css, "#btn-send.running:not(:disabled) .btn-send-icon-stop");
    expect(rule).toMatch(
      /animation:\s*btn-send-dot-breathe var\(--sd-motion-breathe-cycle\) ease-in-out infinite/,
    );
    expect(css).toMatch(/--sd-motion-breathe-cycle:\s*1\.6s/); // #159 thinking 呼吸同曲线同档
    // 旧全钮 pulse 退役锄（键名/规则双零——回退即红）
    const cssExec = css.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(cssExec).not.toContain("@keyframes btn-stop-pulse");
    expect(cssExec).not.toMatch(/animation:\s*btn-stop-pulse/);
  });

  it("相位关键帧字面：opacity 1↔0.4（0/100% = 1；50% = 0.4——盘体零缩放零辉光）", () => {
    const kf = (css.match(/@keyframes btn-send-dot-breathe\s*\{[\s\S]*?\n\}/) ?? [""])[0];
    expect(kf).toMatch(/opacity:\s*1/);
    expect(kf).toMatch(/opacity:\s*0\.4/);
    expect(kf).not.toMatch(/transform|scale|box-shadow/); // 红盘完全静止（零缩放零辉光——位形零参与）
  });

  it("reduce 静止：no-preference 正向包裹（reduce 块零回潮）+ body.sd-motion-off 全熄承接", () => {
    expect(
      css.match(
        /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*\n\s*#btn-send\.running:not\(:disabled\) \.btn-send-icon-stop\s*\{/,
      ),
    ).not.toBeNull();
    expect(css.match(/@media \(prefers-reduced-motion: reduce\)/g) ?? []).toHaveLength(0);
    expect(css).toMatch(/body\.sd-motion-off \*\s*\{[\s\S]*?animation:\s*none !important/);
  });

  it("停止即熄灭 + disabled 停止呼吸：选择器域收窄（.running + :not(:disabled) 双门）", () => {
    const cssExec = css.replace(/\/\*[\s\S]*?\*\//g, "");
    // 非 .running 态零动画挂载（idle 图标面零动画——熄灭面 = 选择器域单源）
    expect(cssExec).not.toMatch(/#btn-send(?!\.running)[^{]*\{[^}]*animation:/);
    // disabled 停止呼吸（「正在停止…」静止反馈口径保持）
    expect(cssExec).not.toMatch(/#btn-send\.running:disabled[^{]*\.btn-send-icon-stop\s*\{[^}]*animation:/);
  });
});

// ---------- ⑤ 运行中 Enter 排队回归 ----------

describe("Issue #206 ⑤ 运行中 Enter = 排队语义（#58/#74 插话域零触碰）", () => {
  it("running + followUp + Enter：排队行入列 + 输入清空 + 零即时 prompt（批 P11 顶帽域联动回归）", () => {
    sent.length = 0;
    setRunState("streaming");
    sendModeEl().value = "followUp";
    sendModeEl().dispatchEvent(new Event("change", { bubbles: true }));
    typeText("批 P11 盘形态排队回归");
    pressEnter();
    expect(prompts()).toHaveLength(0); // 入列而非即时发送（follow-up 语义）
    const queueRow = document.getElementById("queue-row") as HTMLElement;
    expect(queueRow.hidden).toBe(false);
    expect(queueRow.textContent).toContain("批 P11 盘形态排队回归");
    expect(inputEl().value).toBe(""); // 输入清空
    // 顶帽联动：入列内容触发帽显形（#205 顶帽域同帧回归）
    expect((document.getElementById("composer-cap") as HTMLElement).hidden).toBe(false);
    setRunState("idle");
  });
});

// ---------- 退役面 ----------

describe("Issue #206 退役面（浮动停止钮/沟槽族零残留 + 旧键名退役）", () => {
  it("--stop-gutter/让位沟槽族零残留（#77 已锄——负锚兜底）；Pendant 浮动停止钮零 DOM/CSS/JS 残留", () => {
    const cssExec = read("webview/styles/styles.css").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(cssExec).not.toContain("stop-gutter");
    expect(cssExec).not.toMatch(/padding-right:\s*34px/);
    expect(document.getElementById("btn-stop")).toBeNull();
    const stripComments = (src: string): string =>
      src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    expect(stripComments(read("webview/main.ts"))).not.toMatch(/btn-stop|stopBtn/);
  });
});
