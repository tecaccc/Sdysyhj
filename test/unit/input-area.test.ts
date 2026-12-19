// Issue #48 输入区布局与主操作钮现代化单测（TASK-027 批次，人类裁决「逐一解决」UI 批次第 3 项）：
//   ① 布局重排——toolbar 恒显行删除（省 ~26px）、插话模式降级为底部行右侧条件 chip（仅 running
//     显示；#send-mode 本体即 chip，仍为 <select>，change 路径与 FR-CHAT-06 语义不变）；
//   ② 发送/停止同槽——#btn-send 常驻输入壳右下，running 时 ↑→■ + aria-label/title 切换 + 点击
//     发 abort；#btn-stop 退役（删除非隐藏）；Enter 逻辑不变；
//   ③ textarea 自动增高（min 2 行 / 上限 ~8 行内滚动，去 resize 把手）+ 空输入禁用态（对齐
//     Enter 不发语义；running 永不禁用）；
//   ④ CSS 契约静态断言（#D-10 同口径——jsdom 无布局引擎，flex/ellipsis/动效不可运行时判定，
//     先例 = test/unit/messages-visual.test.ts ⑤ / ui-isolation.test.ts 源码冻结断言）。
// 挂载口径：ChatPanel.getHtml 真实模板（resolveWebviewView 提取，vscode 模块经 vitest alias 桩，
// ui-golden-dom 同链路轻量版）→ jsdom body → 动态 import webview/main.ts（冻结入口源码直载，
// 不经 esbuild 子进程）→ window MessageEvent 驱动 run_state / DOM 事件驱动交互。
// P-10 变异自证红点锚定（/tmp 备份→变异→跑→还原，零仓库污染，留痕 docs/tasks/TASK-027）：
//   变异 1「去条件 chip 显隐」= main.ts 删 sendModeEl.hidden 切换 → chip 条件显隐用例红；
//   变异 2「去禁用态」= refreshSendEnabled 恒 false → 空输入禁用态用例红。
// 既有断言零触碰：grep btn-send|btn-stop|setRunState|input-toolbar|send-mode 于 test/ 零命中
// （已核）——setRunState 结构变化（stopBtn 拆除 + 同槽切换）无既有断言需调整。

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
// import.meta.url（file://）做字符串归一（先例 = test/integration/ui-golden-dom.test.ts 同口径）。
function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");

/** 提取单条 CSS 规则块（选择器声明域 {...}；本文件断言面的选择器均单次出现）。 */
function cssRule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`${escaped}\\s*\\{[^}]*\\}`));
  return m ? m[0] : "";
}

// ---------- 挂载：真实 getHtml 模板 + 冻结入口源码直载 ----------

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-input-area-"));
/** webview → 宿主协议消息（acquireVsCodeApi stub 捕获） */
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
  // 桩桥仅供给构造面（onAny 事件转发注册）；本测试不路由宿主侧操作，零子进程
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

  // 装载 HTML（script 剥离，入口由动态 import 直载源码）
  const bodyHtml = fakeWebview.html
    .slice(fakeWebview.html.indexOf("<body"), fakeWebview.html.indexOf("</body>"))
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/^<body[^>]*>/, "");
  document.body.innerHTML = bodyHtml;

  // rAF polyfill（jsdom 无 pretendToBeVisual；消息渲染器构造面兼容兑底）
  (window as unknown as Record<string, unknown>).requestAnimationFrame = (cb: (t: number) => void) =>
    setTimeout(() => cb(Date.now()), 0);
  // acquireVsCodeApi stub：捕获 webview → 宿主协议消息（点击/Enter 行为判据）
  (window as unknown as Record<string, unknown>).acquireVsCodeApi = () => ({
    postMessage: (m: unknown): void => {
      sent.push(structuredClone(m));
    },
    getState: (): undefined => undefined,
    setState: (): void => {},
  });

  // 冻结入口源码直载（模块级副作用：DOM 引用/监听注册/ready 投递；测试文件隔离 = 每文件全新模块图）
  await import("../../webview/main");
});

afterAll(() => {
  panel?.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

// ---------- DOM 引用与驱动 ----------

const sendBtn = (): HTMLButtonElement => document.getElementById("btn-send") as HTMLButtonElement;
const inputEl = (): HTMLTextAreaElement => document.getElementById("input") as HTMLTextAreaElement;
const sendModeEl = (): HTMLSelectElement => document.getElementById("send-mode") as HTMLSelectElement;

/** 宿主 → webview run_state 投递（生产 postMessage 通道同构）。 */
function setRunState(state: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
}

function typeText(text: string): void {
  inputEl().value = text;
  inputEl().dispatchEvent(new Event("input", { bubbles: true }));
}

// ---------- ① 布局重排 ----------

describe("Issue #48 ① 布局重排：toolbar 恒显行删除 + 插话模式条件 chip", () => {
  it("恒显行退役：.input-toolbar / .mode-label / #btn-stop 节点零存在（源码可执行引用同步清零）", () => {
    expect(document.querySelector(".input-toolbar")).toBeNull();
    expect(document.querySelector(".mode-label")).toBeNull();
    expect(document.getElementById("btn-stop")).toBeNull();
    // 退役判据 = 可执行引用（HTML id 接线 / JS 标识符 / CSS 选择器）；注释性提及（留痕说明）不计
    expect(read("src/panel/chatPanel.ts")).not.toContain(`id="btn-stop"`);
    expect(read("webview/main.ts")).not.toContain("stopBtn");
    expect(read("webview/main.ts")).not.toContain(`getElementById("btn-stop")`);
    expect(read("webview/styles/styles.css")).not.toContain("#btn-stop");
  });

  it("插话 chip 在底部行右侧（#input-bottom 内、spacer 之后），输入壳内无第二行；#btn-send 常驻输入壳右下", () => {
    const bottom = document.getElementById("input-bottom")!;
    const chip = document.getElementById("send-mode")!;
    expect(bottom.contains(chip)).toBe(true);
    // spacer 在 chip 之前（chip 靠右）
    const children = [...bottom.children];
    expect(children.indexOf(children.find((c) => c.classList.contains("input-bottom-spacer"))!)).toBeLessThan(
      children.indexOf(chip)
    );
    // chip 不在输入壳内（壳内只有 textarea/主钮/命令菜单——chip 出现不推挤输入框的结构前提）
    expect(document.querySelector("#input-shell #send-mode")).toBeNull();
    expect(document.querySelector("#input-shell #btn-send")).not.toBeNull();
  });

  it("chip 载体仍为 <select>：选项值 steer/followUp 不变 + title 完整语义 + 药丸文案「插话 ·」", () => {
    const chip = sendModeEl();
    expect(chip.tagName).toBe("SELECT");
    expect([...chip.options].map((o) => o.value)).toEqual(["steer", "followUp"]);
    expect(chip.title).toContain("FR-CHAT-06");
    expect(chip.title).toContain("steer");
    expect(chip.title).toContain("follow-up");
    for (const option of [...chip.options]) expect(option.textContent).toContain("插话 ·");
  });
});

describe("Issue #48 ① chip 条件显隐（仅 running 显示；去显隐变异红点锚定）", () => {
  it("idle/aborted/error 隐藏；starting/streaming 显示；回 idle 再隐藏", () => {
    setRunState("idle");
    expect(sendModeEl().hidden).toBe(true);
    setRunState("aborted");
    expect(sendModeEl().hidden).toBe(true);
    setRunState("error");
    expect(sendModeEl().hidden).toBe(true);
    setRunState("starting");
    expect(sendModeEl().hidden).toBe(false);
    setRunState("streaming");
    expect(sendModeEl().hidden).toBe(false);
    setRunState("idle");
    expect(sendModeEl().hidden).toBe(true);
  });

  it("FR-CHAT-06 change 路径不变：chip 内切 follow-up/steer → running 占位符反映当前模式（既有联动）", () => {
    setRunState("streaming");
    const chip = sendModeEl();
    chip.value = "followUp";
    chip.dispatchEvent(new Event("change", { bubbles: true }));
    expect(inputEl().placeholder).toContain("follow-up");
    chip.value = "steer";
    chip.dispatchEvent(new Event("change", { bubbles: true }));
    expect(inputEl().placeholder).toContain("steer");
    setRunState("idle");
  });
});

// ---------- ② 发送/停止同槽 ----------

describe("Issue #48 ② 主操作同槽：#btn-send 两态切换与行为", () => {
  it("idle↔running：aria-label/title「发送」↔「停止」+ .running 态切换；恒可见（不再 hidden 互斥）", () => {
    setRunState("idle");
    expect(sendBtn().getAttribute("aria-label")).toBe("发送");
    expect(sendBtn().title).toBe("发送");
    expect(sendBtn().classList.contains("running")).toBe(false);
    expect(sendBtn().hidden).toBe(false);
    setRunState("streaming");
    expect(sendBtn().getAttribute("aria-label")).toBe("停止");
    expect(sendBtn().title).toBe("停止");
    expect(sendBtn().classList.contains("running")).toBe(true);
    expect(sendBtn().hidden).toBe(false);
    setRunState("idle");
    expect(sendBtn().getAttribute("aria-label")).toBe("发送");
    expect(sendBtn().classList.contains("running")).toBe(false);
  });

  it("点击行为同槽双态：running 时发 abort（零 prompt）；idle 时发 prompt（mode=auto，Enter 同通道）", () => {
    sent.length = 0;
    setRunState("streaming");
    typeText("运行中插话文本");
    sendBtn().click();
    expect(sent).toEqual([{ kind: "abort" }]);
    setRunState("idle");
    sent.length = 0;
    typeText("普通发送文本");
    sendBtn().click();
    expect(sent).toEqual([{ kind: "prompt", text: "普通发送文本", mode: "auto" }]);
    expect(inputEl().value).toBe(""); // 发送后清空
  });

  it("同槽双 SVG 叠放：上箭头实心（fill currentColor）与停止方块（7×7 / rx=2 / fill currentColor），aria-hidden", () => {
    const svgs = sendBtn().querySelectorAll("svg");
    expect(svgs.length).toBe(2);
    const up = sendBtn().querySelector("svg.btn-send-icon-up")!;
    const stop = sendBtn().querySelector("svg.btn-send-icon-stop")!;
    for (const s of [up, stop]) {
      expect(s.getAttribute("aria-hidden")).toBe("true");
      expect(s.getAttribute("focusable")).toBe("false");
    }
    // 实心上箭头：填充路径（替代 1.7px 描边三线），round join 圆角
    const upPath = up.querySelector("path")!;
    expect(upPath.getAttribute("fill")).toBe("currentColor");
    expect(upPath.getAttribute("stroke")).toBe("currentColor");
    expect(upPath.getAttribute("stroke-linejoin")).toBe("round");
    expect((upPath.getAttribute("d") ?? "").startsWith("M")).toBe(true);
    // 停止态实心圆角方块 7×7、2px 圆角（Issue #48 CSS 规格钉值）
    const rect = stop.querySelector("rect")!;
    expect(rect.getAttribute("width")).toBe("7");
    expect(rect.getAttribute("height")).toBe("7");
    expect(rect.getAttribute("rx")).toBe("2");
    expect(rect.getAttribute("fill")).toBe("currentColor");
  });
});

describe("Issue #48 ② Enter 逻辑不变（边界：Enter 路径零触碰）", () => {
  it("Enter 发送 / 发送后清空；空文本 Enter 零发送（既有语义）", () => {
    setRunState("idle");
    sent.length = 0;
    typeText("enter 发送文本");
    inputEl().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(sent).toEqual([{ kind: "prompt", text: "enter 发送文本", mode: "auto" }]);
    expect(inputEl().value).toBe("");
    // 空文本 Enter：零发送（Enter 不发空消息语义）
    inputEl().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(sent).toHaveLength(1);
  });
});

// ---------- ③ 空输入禁用态 + 自动增高 ----------

describe("Issue #48 ③ 空输入禁用态（对齐 Enter 语义；running 永不禁用；去禁用变异红点锚定）", () => {
  it("初始空输入即禁用（HTML disabled 同初值）；空↔非空随 input 切换", () => {
    setRunState("idle");
    typeText("");
    expect(sendBtn().disabled).toBe(true);
    typeText("有内容");
    expect(sendBtn().disabled).toBe(false);
    typeText("   "); // 纯空白 trim 后为空
    expect(sendBtn().disabled).toBe(true);
    typeText("x");
    expect(sendBtn().disabled).toBe(false);
  });

  it("running 态永不禁用（同槽停止语义，空输入也保持可用）", () => {
    setRunState("streaming");
    typeText("");
    expect(sendBtn().disabled).toBe(false);
    setRunState("idle");
    typeText("");
    expect(sendBtn().disabled).toBe(true);
  });

  it("发送后清空回禁用；空输入点击零发送（禁用与 Enter 双拦截面同语义）", () => {
    setRunState("idle");
    sent.length = 0;
    typeText("发送后回禁用");
    expect(sendBtn().disabled).toBe(false);
    sendBtn().click();
    expect(sent.filter((m) => (m as { kind?: string }).kind === "prompt")).toHaveLength(1);
    expect(sendBtn().disabled).toBe(true);
    sendBtn().click(); // 空输入再点击：零追加发送
    expect(sent.filter((m) => (m as { kind?: string }).kind === "prompt")).toHaveLength(1);
  });
});

describe("Issue #48 ③ textarea 自动增高接线（JS 测内容高；行数收口在 CSS min/max-height）", () => {
  it("input 事件驱动 height = scrollHeight；清空/发送后复位", () => {
    setRunState("idle");
    // jsdom scrollHeight 恒 0（无布局引擎）——实例级 mock 注入内容高度（#D-10 口径声明）
    Object.defineProperty(inputEl(), "scrollHeight", { value: 120, configurable: true });
    typeText("多行内容");
    expect(inputEl().style.height).toBe("120px");
    Object.defineProperty(inputEl(), "scrollHeight", { value: 0, configurable: true });
    typeText("更高内容");
    expect(inputEl().style.height).toBe("auto"); // 内容高 0（jsdom 基线）→ 复位 auto，由 CSS min-height 兜底
    Object.defineProperty(inputEl(), "scrollHeight", { value: 90, configurable: true });
    typeText("再增高");
    expect(inputEl().style.height).toBe("90px");
    // 发送后清空 → autoGrow 复位（scrollHeight 0 → auto）
    Object.defineProperty(inputEl(), "scrollHeight", { value: 0, configurable: true });
    sendBtn().click();
    expect(inputEl().value).toBe("");
    expect(inputEl().style.height).toBe("auto");
  });
});

// ---------- ④ CSS 契约（静态源断言；jsdom 无布局引擎，#D-10 / messages-visual ⑤ 同口径） ----------

describe("Issue #48 ④ CSS 契约：主操作钮现代化", () => {
  const css = read("webview/styles/styles.css");

  it("#btn-send 同槽圆钮：30×30 + border-radius 50%；disabled 40% 透明 + 非 disabled 才 hover", () => {
    const rule = cssRule(css, "#btn-send");
    expect(rule).not.toBe("");
    expect(rule).toMatch(/width:\s*30px/);
    expect(rule).toMatch(/height:\s*30px/);
    expect(rule).toMatch(/border-radius:\s*50%/);
    expect(rule).toMatch(/display:\s*grid/); // 双 SVG 同格叠放机制
    const disabled = cssRule(css, "#btn-send:disabled");
    expect(disabled).toMatch(/opacity:\s*0\.4/);
    const hover = cssRule(css, "#btn-send:not(:disabled):hover");
    // Issue #53 阶段一 token 收敛：裸 --vscode-* 引用收敛进 :root --sd-accent-hover，此处改锚 token
    expect(hover).toMatch(/background:\s*var\(--sd-accent-hover\)/);
    // token 收敛回归锚：组件规则零裸 --vscode-*（去 token 定义变异的独立红点，同锚 message ⑤ 口径）
    expect(cssRule(css, "#btn-send")).not.toMatch(/--vscode-/);
  });

  it("crossfade：双 SVG 同格（grid-area 1/1）+ opacity 120ms 互切（.running 翻转两态）", () => {
    const svgRule = cssRule(css, "#btn-send svg");
    expect(svgRule).toMatch(/grid-area:\s*1\s*\/\s*1/);
    expect(svgRule).toMatch(/transition:\s*opacity\s*120ms/);
    expect(cssRule(css, "#btn-send .btn-send-icon-stop")).toMatch(/opacity:\s*0/);
    expect(cssRule(css, "#btn-send.running .btn-send-icon-up")).toMatch(/opacity:\s*0/);
    const runningStop = cssRule(css, "#btn-send.running .btn-send-icon-stop");
    expect(runningStop).toMatch(/opacity:\s*1/);
  });

  it("停止态呼吸动效：pulse 1.6s + prefers-reduced-motion 关闭（动画与过渡双禁）", () => {
    expect(cssRule(css, "#btn-send.running .btn-send-icon-stop")).toMatch(/animation:\s*btn-send-pulse\s*1\.6s/);
    expect(css).toContain("@keyframes btn-send-pulse");
    const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reduced).toMatch(/animation:\s*none/);
    expect(reduced).toMatch(/transition:\s*none/);
  });

  it("停止态保持强调色同槽同色（安全操作不用红）：#btn-stop 规则退役、零 inputValidation-error 载体；旧 toolbar/mode-label 规则同步退役", () => {
    expect(css).not.toContain("#btn-stop");
    expect(css).not.toContain(".input-toolbar");
    expect(css).not.toContain(".mode-label");
    expect(cssRule(css, "#btn-send")).not.toMatch(/errorBackground/);
  });
});

describe("Issue #48 ④ CSS 契约：输入壳 / textarea / chip / 溢出守卫", () => {
  const css = read("webview/styles/styles.css");

  it(".input-shell：圆角 8px 冻结（FR-CHAT-10②）+ padding 6→8", () => {
    const rule = cssRule(css, ".input-shell");
    expect(rule).toMatch(/border-radius:\s*8px/);
    expect(rule).toMatch(/padding:\s*8px/);
  });

  it("#input：自动增高行数收口（min 2 行 ~44px / 上限 ~8 行 ~176px 内滚动）+ 去 resize 把手", () => {
    const rule = cssRule(css, "#input");
    expect(rule).toMatch(/resize:\s*none/);
    expect(rule).toMatch(/min-height:\s*44px/);
    expect(rule).toMatch(/max-height:\s*176px/);
    expect(rule).toMatch(/overflow-y:\s*auto/);
  });

  it("chip 药丸化：.steer-chip 999px + hover；零 display 覆盖（hidden 属性语义保持）", () => {
    const rule = cssRule(css, ".steer-chip");
    expect(rule).toMatch(/border-radius:\s*999px/);
    expect(rule).not.toMatch(/display:/); // hidden 属性的 UA display:none 不被类规则覆盖
    const hover = cssRule(css, ".steer-chip:hover");
    // Issue #53 阶段一 token 收敛：hover 底收敛进 --sd-surface-hover
    expect(hover).toMatch(/background:\s*var\(--sd-surface-hover\)/);
  });

  it("model-selector 药丸化 + 弹性上限（max-width 60% + min-width 0 收缩面，名称段 ellipsis）", () => {
    const rule = cssRule(css, ".model-selector");
    expect(rule).toMatch(/border-radius:\s*999px/);
    expect(rule).toMatch(/max-width:\s*60%/);
    expect(rule).toMatch(/min-width:\s*0/);
    const name = cssRule(css, "#model-selector-name");
    expect(name).toMatch(/overflow:\s*hidden/);
    expect(name).toMatch(/text-overflow:\s*ellipsis/);
    expect(name).toMatch(/min-width:\s*0/);
  });

  it("溢出守卫：.usage-line 可收缩 ellipsis（overflow hidden + ellipsis + min-width 0）", () => {
    const rule = cssRule(css, ".usage-line");
    expect(rule).toMatch(/overflow:\s*hidden/);
    expect(rule).toMatch(/text-overflow:\s*ellipsis/);
    expect(rule).toMatch(/min-width:\s*0/);
  });
});
