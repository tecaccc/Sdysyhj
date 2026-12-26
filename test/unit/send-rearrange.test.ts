// Issue #74 发送框三钮照搬重排单测（TASK-047；#74 正文 = 完整规格，人类已确认照搬口径——
// 双题拆分②，与 #73（TASK-046 头部入口收敛）同批不互阻塞）：
//   ① 布局重排：#btn-send/#btn-aside 迁 #input-bottom 右端（DOM 序 spacer→steer-chip→aside→send）——
//     三处让位魔法数全灭（right 46 / margin 38 / padding 44→34）；
//   ② 发送钮单色反转盘：24×24 + --sd-radius-sm + :before 盘层 inset 2px + --sd-disc-bg=fg /
//     图标=--sd-disc-fg 反转 token 新增 + hover color-mix(fg 88%,bg) / pressed 78% /
//     disabled 盘消隐 + 图标 muted（弃 accent——#48 同槽蓝圆退役）；
//   ④ 搁置钮 ghost 归队：底部行右端 24×24 ghost + 空输入 disabled 语义保留（A-⑦ 零语义变更）；
//   ⑤ 既有语义零触碰回归锚：FR-CHAT-10② 壳层 lg 圆角 / ③ 图标钮无文字（aria）+ #48 空输入禁用。
// 【TASK-048（Issue #77）演进注记】合并单钮双态（#74 勘误增量）：停止并入 #btn-send
//   （running=停止恒态），③ #btn-stop ghost 壳内钮面整体退役（对位/让位机制随灭）；
//   ① 壳内按钮存量/让位锄禾面、⑤ running 空输入 hidden/running 点击插话面随合并改写；
//   #77 新域断言（双态语义/Enter 回归/呼吸迁移）在 merge-send-stop.test.ts。
// 挂载口径：input-area.test.ts 同链路（ChatPanel.getHtml 真实模板 → jsdom → 冻结入口直载，
// 不经 esbuild 子进程；测试文件隔离 = 每文件全新模块图）；P-18 判据解耦——全部字面锚，
// 不 import 实现常量；#D-10 jsdom 无布局引擎 → 几何/层压为静态源断言（先例 =
// input-area ④ / visual-spacing 三代面）。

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

/** 去注释可执行规则域（退役注记中的旧选择器提及不计——design-tokens 同口径）。 */
const cssExec = css.replace(/\/\*[\s\S]*?\*\//g, "");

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
const asideBtn = (): HTMLButtonElement => document.getElementById("btn-aside") as HTMLButtonElement;

/** 宿主 → webview run_state 投递（生产 postMessage 通道同构）。 */
function setRunState(state: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
}

function typeText(text: string): void {
  inputEl().value = text;
  inputEl().dispatchEvent(new Event("input", { bubbles: true }));
}

// ---------- ① 布局重排：壳内零操作钮；底部行右端四件套 ----------

describe("Issue #74 ① 布局重排：两行分置（textarea 行 + 底部行）", () => {
  it("#77 壳内零操作钮：#btn-stop 退役后唯一 button = #53 shell 变身开关；send/aside 均在底部行", () => {
    const shell = document.getElementById("input-shell")!;
    // 壳内按钮存量恰一枚：#shell-include-toggle（#53 阶段三 shell 变身开关，hidden 常驻既有面）
    // ——#77 合并单钮后独立 #btn-stop 随钮退役，壳内零操作钮（Issue #77 节交付物 ③）。
    const shellButtons = [...shell.querySelectorAll("button")].map((b) => b.id).sort();
    expect(shellButtons).toEqual(["shell-include-toggle"]);
    expect(shell.querySelector("#input")).not.toBeNull(); // textarea 唯一内容承载
    expect(shell.querySelector("#cmd-menu")).not.toBeNull(); // 命令菜单浮层（绝对定位非行内面）
    expect(document.getElementById("btn-stop")).toBeNull(); // 独立钮 DOM 零存在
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

  it("#77 让位几何全灭：三魔法数零残留 + stop-gutter 34px 退役（壳内零操作钮无让位面）", () => {
    expect(css).not.toMatch(/right:\s*46px/);
    expect(css).not.toMatch(/margin-right:\s*38px/);
    expect(css).not.toMatch(/padding-right:\s*44px/);
    // 让位规则体退役（send 邻接右移 / aside 并排让位两规则删除）
    expect(css).not.toContain("#btn-send:not([hidden]) + #btn-stop");
    expect(cssRule(".input-shell.stop-active #btn-aside")).toBe("");
    // #77：stop-gutter 34px 随 #btn-stop 退役（让位对象不存在——壳内零操作钮）
    expect(cssRule(".input-shell.stop-active #input")).toBe("");
    expect(css).not.toMatch(/padding-right:\s*34px/);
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
    expect(rule).toMatch(/width:\s*var\(--sd-ctl-h-sm\)/); // 【批 M4/#161 重锚】24px 字面 → 小钮派生档 --sd-ctl-h-sm（round(13px × 1.85) = 24px 零漂移）
    expect(rule).toMatch(/height:\s*var\(--sd-ctl-h-sm\)/);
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

// ---------- ③ #btn-stop 退役（#77 合并单钮：独立钮全灭，停止语义在 #btn-send.running） ----------

describe("Issue #77 ③ #btn-stop 整体退役（CSS 规则域全灭）", () => {
  it("独立钮规则域全灭：主规则/hover/disabled/对位/让位零命中（keyframes 键名除外）", () => {
    // 主规则 + hover 浮盘 + disabled 压暗 + data-stop-alignment 贴顶 + stop-gutter 让位全灭
    // （去注释可执行规则域——退役注记中的旧选择器提及不计）
    expect(cssExec).not.toMatch(/#btn-stop/);
    expect(cssExec).not.toContain(".input-shell[data-stop-alignment=");
    expect(cssExec).not.toContain(".input-shell.stop-active");
    // 唯一保留 = @keyframes btn-stop-pulse 键名（呼吸 1.6s 迁至 #btn-send.running，消费面唯一）
    expect(css).toContain("@keyframes btn-stop-pulse");
  });

  it("呼吸迁移锚：btn-stop-pulse 启用面在 #btn-send.running + 门控（详锚 merge-send-stop ③；【批 M4/#156/#157 重锚】）", () => {
    expect(cssRule("#btn-send.running:not(:disabled) svg")).toMatch(/animation:\s*btn-stop-pulse var\(--sd-motion-breathe-cycle\)/ /* 【批 M4/#156 重锚】1.6s 收敛 token */);
    expect(css.match(/@media \(prefers-reduced-motion: reduce\)/g) ?? []).toHaveLength(0); // 【批 M4/#157 重锚】reduce 块退役——门控 = 正向包裹缺位
  });
});

// ---------- ④ 搁置钮 ghost 归队 + 空输入语义 ----------

describe("Issue #74 ④ 搁置钮 ghost 归队（A-⑦ 零语义变更）", () => {
  it("ghost 归队：底部行 send 前邻 + 24×24 + radius-sm + 透明底 muted 图标 + hover 浮面 hover-fill", () => {
    const aside = asideBtn();
    expect(aside.nextElementSibling?.id).toBe("btn-send"); // DOM 序 aside|send（① 规格字面）
    const rule = cssRule("#btn-aside");
    expect(rule).toMatch(/width:\s*var\(--sd-ctl-h-sm\)/); // 【批 M4/#161 重锚】24px 字面 → 小钮派生档 --sd-ctl-h-sm（round(13px × 1.85) = 24px 零漂移）
    expect(rule).toMatch(/height:\s*var\(--sd-ctl-h-sm\)/);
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

// ---------- ⑤ 既有语义零触碰回归锚（FR-CHAT-10②③ / #48 / #74 反转盘零回退） ----------

describe("Issue #74 ⑤ 既有语义零触碰（#77 后：单钮双态下的反转盘交付面零回退）", () => {
  it("FR-CHAT-10②③ 零触碰（【#117 重锚】min-height 一行推导式）：壳层 --sd-radius-lg 圆角 + textarea 一行基线 + 图标钮无文字（aria 承载）", () => {
    expect(cssRule(".input-shell")).toMatch(/border-radius:\s*var\(--sd-radius-lg\)/);
    expect(cssRule("#input")).toMatch(/min-height:\s*calc\(var\(--sd-leading-ui\) \* 1em \+ 8px\)/); // 【#117 重锚】44px 两行基线 → 一行推导式（默认一行——拖拽调高批）
    for (const id of ["btn-send", "btn-aside"]) {
      const btn = document.getElementById(id) as HTMLButtonElement;
      expect(btn.textContent?.trim(), `${id} 图标钮零文字`).toBe("");
      expect(btn.getAttribute("aria-label"), `${id} aria 语义`).toBeTruthy();
      expect(btn.querySelectorAll("svg").length).toBeGreaterThanOrEqual(1); // send 双图标（up+stop）/ aside 单图标
    }
  });

  it("#48 空输入禁用 + #77 running 空输入恒显（停止恒态不隐藏）：双态语义回归", () => {
    setRunState("idle");
    typeText("");
    expect(sendBtn().disabled).toBe(true); // 空输入禁用（对齐 Enter 不发语义）
    typeText("x");
    expect(sendBtn().disabled).toBe(false);
    setRunState("streaming");
    typeText("");
    expect(sendBtn().hidden).toBe(false); // 停止恒态恒显（旧空隐藏面随合并退役）
    expect(sendBtn().disabled).toBe(false); // 仅停止在途禁用
    typeText("插话内容");
    expect(sendBtn().disabled).toBe(false); // 打字不改变停止可用性（Enter 承载插话）
    setRunState("idle");
    typeText("");
    expect(sendBtn().disabled).toBe(true);
  });

  it("点击行为：idle 发 prompt（mode=auto）；running 点击 = abort（插话/排队由 Enter 承载）", () => {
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
    sendBtn().click(); // #77：running 点击恒为停止（非插话发送）
    expect(sent).toEqual([{ kind: "abort" }]);
    setRunState("idle");
  });
});
