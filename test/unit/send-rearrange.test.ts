// Issue #74 发送框三钮照搬重排单测（TASK-047；#74 正文 = 完整规格，人类已确认照搬口径——
// 双题拆分②，与 #73（TASK-046 头部入口收敛）同批不互阻塞）：
//   ① 布局重排：#btn-send/#btn-aside 迁 #input-bottom 右端（DOM 序 spacer→steer-chip→aside→send）、
//     壳内只余 textarea + #btn-stop（+#53 阶段三 shell-include-toggle hidden 常驻既有面）——
//     三处让位魔法数全灭（right 46 / margin 38 / padding 44→34）；
//   ② 发送钮单色反转盘：24×24 + --sd-radius-sm + :before 盘层 inset 2px + --sd-disc-bg=fg /
//     图标=--sd-disc-fg 反转 token 新增 + hover color-mix(fg 88%,bg) / pressed 78% /
//     disabled 盘消隐 + 图标 muted（弃 accent——#48 同槽蓝圆退役）；
//   ③ 停止钮 ghost 红系：壳内 right:6 / top:50% + data-stop-alignment 保留 + 透明底 error 图标 +
//     hover 浮盘 error 18% + 呼吸动效维持（reduced-motion 口径不动）；
//   ④ 搁置钮 ghost 归队：底部行右端 24×24 ghost + 空输入 disabled 语义保留（A-⑦ 零语义变更）；
//   ⑤ 既有语义零触碰回归锚：FR-CHAT-10② 壳层 lg 圆角 / ③ 三钮图标钮无文字（aria）+
//     #48 空输入禁用 + #58-A⑤ running 空输入 hidden（仅位置迁移判据）。
// 挂载口径：input-area.test.ts 同链路（ChatPanel.getHtml 真实模板 → jsdom → 冻结入口直载，
// 不经 esbuild 子进程；测试文件隔离 = 每文件全新模块图）；P-18 判据解耦——全部字面锚，
// 不 import 实现常量；#D-10 jsdom 无布局引擎 → 几何/层压为静态源断言（先例 =
// input-area ④ / visual-spacing 三代面）。
// P-10 变异自证红点锚定（/tmp 备份→变异→跑→还原，零仓库污染，留痕 docs/tasks/TASK-047 §5）：
//   变异 1「send 回壳」= chatPanel.ts #btn-send 回迁 input-shell → ① 双例红（壳零 send + 底部行 DOM 序）；
//   变异 2「去反转盘回 accent」= styles.css #btn-send 域回退 accent 圆 → ② 三例红（token/三态/弃 accent）；
//   变异 3「stop 回实底红圆」= styles.css #btn-stop 回退实底 → ③ 双例红（ghost 几何/浮盘）。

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
// import.meta.url（file://）做字符串归一（先例 = input-area / composer-batch-a 同口径）。
function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");
const css = read("webview/styles/styles.css");

/** :root token 定义块（首个块级域；design-tokens / visual-spacing 同口径）。 */
const rootBlock = (css.match(/:root\s*\{[\s\S]*?\n\}/) ?? [""])[0];

/** 提取单条 CSS 规则块（选择器声明域；选择器首次出现即目标规则，input-area 同口径）。 */
function cssRule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`${escaped}\\s*\\{[^}]*\\}`));
  return m ? m[0] : "";
}

/** 多块同名选择器规则合并文本（#btn-stop 主规则 + reduced-motion 降级块并集，先例 input-area ④）。 */
const stopRules = (): string => (css.match(/#btn-stop\s*\{[^}]*\}/g) ?? []).join("\n");

// ---------- 挂载：真实 getHtml 模板 + 冻结入口源码直载（input-area 同链路） ----------

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-send-rearrange-"));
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

// ---------- DOM 引用与驱动 ----------

const inputEl = (): HTMLTextAreaElement => document.getElementById("input") as HTMLTextAreaElement;
const sendBtn = (): HTMLButtonElement => document.getElementById("btn-send") as HTMLButtonElement;
const stopBtn = (): HTMLButtonElement => document.getElementById("btn-stop") as HTMLButtonElement;
const asideBtn = (): HTMLButtonElement => document.getElementById("btn-aside") as HTMLButtonElement;

/** 宿主 → webview run_state 投递（生产 postMessage 通道同构）。 */
function setRunState(state: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
}

function typeText(text: string): void {
  inputEl().value = text;
  inputEl().dispatchEvent(new Event("input", { bubbles: true }));
}

// ---------- ① 布局重排：壳内只余 textarea + stop；底部行右端四件套 ----------

describe("Issue #74 ① 布局重排：两行分置（textarea 行 + 底部行）", () => {
  it("壳内只余 textarea + #btn-stop：send/aside 退役出壳（JS 手术 stop 在位 + cmd-menu 浮层原位）", () => {
    const shell = document.getElementById("input-shell")!;
    // 壳内按钮存量恰两枚：#btn-stop（A-⑤ webview 手术创建，壳内右缘 ghost）+
    // #shell-include-toggle（#53 阶段三 shell 变身开关，hidden 常驻既有面——非本批迁移面）
    const shellButtons = [...shell.querySelectorAll("button")].map((b) => b.id).sort();
    expect(shellButtons).toEqual(["btn-stop", "shell-include-toggle"]);
    expect(shell.querySelector("#input")).not.toBeNull(); // textarea 唯一内容承载
    expect(shell.querySelector("#cmd-menu")).not.toBeNull(); // 命令菜单浮层（绝对定位非行内面）
    // 迁出亲证：壳内零 send/aside；两者均在底部行
    expect(document.querySelector("#input-shell #btn-send")).toBeNull();
    expect(document.querySelector("#input-shell #btn-aside")).toBeNull();
    expect(document.querySelector("#input-bottom #btn-send")).not.toBeNull();
    expect(document.querySelector("#input-bottom #btn-aside")).not.toBeNull();
  });

  it("底部行右端 DOM 序：spacer → steer-chip(#send-mode) → aside → send（model-menu 弹层殿后）", () => {
    const bottom = document.getElementById("input-bottom")!;
    const ids = [...bottom.children].map((c) => c.id || c.className);
    const idx = (mark: string): number => ids.indexOf(mark);
    // 规格字面 DOM 序（#74 交付物 ①）：spacer|steer-chip|aside|send 相邻成链
    expect(idx("input-bottom-spacer")).toBeGreaterThanOrEqual(0);
    expect(idx("send-mode")).toBe(idx("input-bottom-spacer") + 1);
    expect(idx("btn-aside")).toBe(idx("send-mode") + 1);
    expect(idx("btn-send")).toBe(idx("btn-aside") + 1);
    // 弹层殿后（绝对定位 hidden 菜单，不参与行内序）
    expect(idx("model-menu")).toBeGreaterThan(idx("btn-send"));
    // webview 手术面：aside 仍由 webview 层创建（chatPanel 模板零 aside 字面，写域纪律承袭）
    expect(read("src/panel/chatPanel.ts")).not.toContain(`id="btn-aside"`);
  });

  it("三处让位魔法数全灭：right 46 / margin 38 / padding 44 字面零残留 + stop-gutter 34px 在位", () => {
    expect(css).not.toMatch(/right:\s*46px/);
    expect(css).not.toMatch(/margin-right:\s*38px/);
    expect(css).not.toMatch(/padding-right:\s*44px/);
    // 让位规则体退役（send 邻接右移 / aside 并排让位两规则删除）
    expect(css).not.toContain("#btn-send:not([hidden]) + #btn-stop");
    expect(cssRule(".input-shell.stop-active #btn-aside")).toBe("");
    // stop-gutter 收敛在位（44→34：#input 内测钮身 2–26px + 文字余量 8px）
    expect(cssRule(".input-shell.stop-active #input")).toMatch(/padding-right:\s*34px/);
  });
});

// ---------- ② 发送钮单色反转盘 ----------

describe("Issue #74 ② 发送钮单色反转盘（弃 accent）", () => {
  it("反转色对 token 新增：--sd-disc-bg=fg / --sd-disc-fg=bg，各恰一处定义于 :root", () => {
    expect(rootBlock).toMatch(/--sd-disc-bg:\s*var\(--sd-fg\)/);
    expect(rootBlock).toMatch(/--sd-disc-fg:\s*var\(--sd-bg\)/);
    for (const token of ["--sd-disc-bg", "--sd-disc-fg"]) {
      const defs = css.match(new RegExp(`\\n\\s*${token}:`, "g")) ?? [];
      expect(defs.length, `${token} 定义 ${defs.length} 处`).toBe(1);
    }
  });

  it("几何与层压：24×24 + --sd-radius-sm + :before 盘层 inset 2px + 图标层定位居上（svg 同格）", () => {
    const rule = cssRule("#btn-send");
    expect(rule).toMatch(/width:\s*24px/);
    expect(rule).toMatch(/height:\s*24px/);
    expect(rule).toMatch(/border-radius:\s*var\(--sd-radius-sm\)/);
    expect(rule).toMatch(/position:\s*relative/); // 盘层定位锚（::before 含块）
    expect(rule).toMatch(/display:\s*grid/);
    expect(rule).toMatch(/background:\s*transparent/); // 透明钮身——盘由 ::before 承载
    expect(rule).toMatch(/color:\s*var\(--sd-disc-fg\)/);
    const disc = cssRule("#btn-send::before");
    expect(disc).toMatch(/content:\s*""/);
    expect(disc).toMatch(/position:\s*absolute/);
    expect(disc).toMatch(/inset:\s*2px/);
    expect(disc).toMatch(/background:\s*var\(--sd-disc-bg\)/);
    // 图标层压盘层：::before 定位元素树序在前，svg 同为定位元素（树序在后）居上
    const svgRule = cssRule("#btn-send svg");
    expect(svgRule).toMatch(/position:\s*relative/);
    expect(svgRule).toMatch(/grid-area:\s*1\s*\/\s*1/);
  });

  it("三态：hover 盘底 color-mix(fg 88%,bg) / pressed 78% / disabled 盘消隐 + 图标 muted", () => {
    expect(cssRule("#btn-send:not(:disabled):hover::before")).toMatch(
      /background:\s*color-mix\(in srgb, var\(--sd-fg\) 88%, var\(--sd-bg\)\)/,
    );
    expect(cssRule("#btn-send:not(:disabled):active::before")).toMatch(
      /background:\s*color-mix\(in srgb, var\(--sd-fg\) 78%, var\(--sd-bg\)\)/,
    );
    expect(cssRule("#btn-send:disabled")).toMatch(/color:\s*var\(--sd-fg-muted\)/);
    expect(cssRule("#btn-send:disabled::before")).toMatch(/background:\s*transparent/);
  });

  it("弃 accent 亲证：#btn-send 规则域（主/盘/三态）零 accent 系引用（#48 实底蓝圆全退役）", () => {
    const sendDomain = (css.match(/#btn-send[^{]*\{[^}]*\}/g) ?? []).join("\n");
    expect(sendDomain).not.toMatch(/--sd-accent/);
  });
});

// ---------- ③ 停止钮 ghost 红系（回归锚：data-stop-alignment / 呼吸 / reduced-motion） ----------

describe("Issue #74 ③ 停止钮 ghost 红系", () => {
  it("ghost 几何：壳内 right:6 / top:50%（translateY 居中）+ 24×24 + radius-sm + 透明底 error 图标", () => {
    const rule = stopRules();
    expect(rule).toMatch(/position:\s*absolute/);
    expect(rule).toMatch(/right:\s*6px/);
    expect(rule).toMatch(/top:\s*50%/);
    expect(rule).toMatch(/transform:\s*translateY\(-50%\)/);
    expect(rule).toMatch(/width:\s*24px/);
    expect(rule).toMatch(/height:\s*24px/);
    expect(rule).toMatch(/border-radius:\s*var\(--sd-radius-sm\)/);
    expect(rule).toMatch(/background:\s*transparent/); // 透明底（#48 实底红圆退役）
    expect(rule).toMatch(/color:\s*var\(--sd-error\)/); // 红系走图标
    expect(rule).toMatch(/z-index:\s*4/);
    // disabled 压暗维持（A-⑤ 口径零变更）
    expect(cssRule("#btn-stop:disabled")).toMatch(/opacity:\s*0\.45/);
  });

  it("hover 浮盘 error 18% + disabled 压暗：ghost 交互族（提亮 filter 退役）", () => {
    expect(cssRule("#btn-stop:not(:disabled):hover")).toMatch(
      /background:\s*color-mix\(in srgb, var\(--sd-error\) 18%, transparent\)/,
    );
    expect(cssRule("#btn-stop:not(:disabled):hover")).not.toMatch(/filter/);
  });

  it("data-stop-alignment 回归：scrollHeight 超 44 贴顶（top 6 + transform 复位）；回落随壳高复位", () => {
    const shell = document.getElementById("input-shell")!;
    setRunState("streaming");
    expect(shell.dataset.stopAlignment).toBeUndefined(); // jsdom 基线 0 → 居中不贴顶
    Object.defineProperty(inputEl(), "scrollHeight", { value: 120, configurable: true });
    typeText("多行内容");
    expect(shell.dataset.stopAlignment).toBe("top");
    const top = cssRule('.input-shell[data-stop-alignment="top"] #btn-stop');
    expect(top).toMatch(/top:\s*6px/);
    expect(top).toMatch(/transform:\s*none/); // 贴顶解除垂直居中偏移
    Object.defineProperty(inputEl(), "scrollHeight", { value: 44, configurable: true });
    typeText("回到两行内");
    expect(shell.dataset.stopAlignment).toBeUndefined();
    Object.defineProperty(inputEl(), "scrollHeight", { value: 0, configurable: true });
    typeText("");
    setRunState("idle");
  });

  it("呼吸维持：running 显示 + stop-active 壳类 + btn-stop-pulse 1.6s + reduced-motion 降级口径不动", () => {
    const shell = document.getElementById("input-shell")!;
    setRunState("idle");
    expect(stopBtn().hidden).toBe(true);
    expect(shell.classList.contains("stop-active")).toBe(false);
    setRunState("streaming");
    expect(stopBtn().hidden).toBe(false);
    expect(shell.classList.contains("stop-active")).toBe(true); // stop-gutter 34px 驱动面
    setRunState("idle");
    expect(stopBtn().hidden).toBe(true);
    expect(shell.classList.contains("stop-active")).toBe(false);
    // 呼吸口径（#48 迁移面，#74 显式保留项）+ reduced-motion 双降级在位
    expect(cssRule("#btn-stop:not(:disabled) svg")).toMatch(/animation:\s*btn-stop-pulse\s*1\.6s/);
    expect(css).toContain("@keyframes btn-stop-pulse");
    const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reduced).toMatch(/#btn-stop svg\s*\{[\s\S]*?animation:\s*none/);
    expect(reduced).toMatch(/#btn-stop\s*\{[\s\S]*?transition:\s*none/);
  });
});

// ---------- ④ 搁置钮 ghost 归队 + 空输入语义 ----------

describe("Issue #74 ④ 搁置钮 ghost 归队（A-⑦ 零语义变更）", () => {
  it("ghost 归队：底部行 send 前邻 + 24×24 + radius-sm + 透明底 muted 图标 + hover 浮面 hover-fill", () => {
    const aside = asideBtn();
    expect(aside.nextElementSibling?.id).toBe("btn-send"); // DOM 序 aside|send（① 规格字面）
    const rule = cssRule("#btn-aside");
    expect(rule).toMatch(/width:\s*24px/);
    expect(rule).toMatch(/height:\s*24px/);
    expect(rule).toMatch(/border-radius:\s*var\(--sd-radius-sm\)/);
    expect(rule).toMatch(/background:\s*transparent/);
    expect(rule).toMatch(/color:\s*var\(--sd-fg-muted\)/);
    // hover 浮面 = #68 派生层 hover-fill（ghost 交互族同源，非新 token）
    expect(cssRule("#btn-aside:not(:disabled):hover")).toMatch(/background:\s*var\(--sd-hover-fill\)/);
    expect(cssRule("#btn-aside:disabled")).toMatch(/opacity:\s*0\.4/);
  });

  it("空输入 disabled 语义保留：空→禁用 / 有内容→启用 / 清空→回禁用（位置迁移零语义变更）", () => {
    setRunState("idle");
    typeText("");
    expect(asideBtn().disabled).toBe(true);
    typeText("可搁置内容");
    expect(asideBtn().disabled).toBe(false);
    typeText("");
    expect(asideBtn().disabled).toBe(true);
  });
});

// ---------- ⑤ 既有语义零触碰回归锚（FR-CHAT-10②③ / #48 / #58-A⑤） ----------

describe("Issue #74 ⑤ 既有语义零触碰（仅位置迁移判据）", () => {
  it("FR-CHAT-10②③ 零触碰：壳层 --sd-radius-lg 圆角 + textarea min-height 44 + 三钮图标钮无文字（aria 承载）", () => {
    expect(cssRule(".input-shell")).toMatch(/border-radius:\s*var\(--sd-radius-lg\)/);
    expect(cssRule("#input")).toMatch(/min-height:\s*44px/);
    for (const id of ["btn-send", "btn-aside", "btn-stop"]) {
      const btn = document.getElementById(id) as HTMLButtonElement;
      expect(btn.textContent?.trim(), `${id} 图标钮零文字`).toBe("");
      expect(btn.getAttribute("aria-label"), `${id} aria 语义`).toBeTruthy();
      expect(btn.querySelectorAll("svg").length).toBe(1);
    }
  });

  it("#48 空输入禁用 + #58-A⑤ running 空输入 hidden：发送语义零变更（打字重现同链）", () => {
    setRunState("idle");
    typeText("");
    expect(sendBtn().disabled).toBe(true); // 空输入禁用（对齐 Enter 不发语义）
    typeText("x");
    expect(sendBtn().disabled).toBe(false);
    setRunState("streaming");
    typeText("");
    expect(sendBtn().hidden).toBe(true); // running 空输入隐藏（停止钮承接中止）
    typeText("插话内容");
    expect(sendBtn().hidden).toBe(false);
    setRunState("idle");
    typeText("");
    expect(sendBtn().disabled).toBe(true);
  });

  it("点击行为零变更：idle 点击发 prompt（mode=auto）+ running 点击发插话（steer）", () => {
    sent.length = 0;
    setRunState("idle");
    typeText("底部行发送文本");
    sendBtn().click();
    expect(sent).toEqual([{ kind: "prompt", text: "底部行发送文本", mode: "auto" }]);
    expect(inputEl().value).toBe(""); // 发送后清空（autoGrow 复位链同源）
    sent.length = 0;
    setRunState("streaming");
    (document.getElementById("send-mode") as HTMLSelectElement).value = "steer";
    typeText("运行中插话文本");
    sendBtn().click();
    expect(sent).toEqual([{ kind: "prompt", text: "运行中插话文本", mode: "steer" }]);
    setRunState("idle");
  });
});
