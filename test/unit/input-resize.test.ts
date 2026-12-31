// Issue #117 输入框一行基线 + 拖拽调高单测（人类裁决「手动拖拽高度，默认只有一行」）：
//   ① 一行基线：boot 归一（模板 rows=2 初值 → 显式地板 px）、autoGrow 地板语义
//     （内容低于静止高回落、超上限内滚）；#48「CSS min/max 收口」分工收编 JS 单源。
//   ② 拖拽调高：壳顶命中条 pointerdown → window 级 move（MouseEvent 载体——jsdom 无
//     PointerEvent 构造器，监听面按键型触发零依赖）→ up 落定静止高 + setState 持久化；
//     clamp 双向（一行基线地板 / 视口 60% 上限——jsdom clientHeight 0 → 176 下限档确定值）；
//     双击复位一行基线；拖拽期 body.input-resizing 禁选区类开合。
//   ③ 持久化闭环：setState 载荷 inputRestHeight 字段 + getState 恢复（形状校验）。
//   ④ CSS 契约：.input-resizer 命中条 token 全引用 + #input 一行基线推导式与
//     max-height:none（上限单源 JS 锚——剥注释可执行源）。
// 【#118 重锚（人类观感修订：三横条常显丑）】把手退役：④ 把手存在断言重锚为退役断言
//   （CSS 规则零残留 + DOM 零注入）；边界 hover ns-resize 通道保持锚定（隐形化后唯一
//   可发现性通道——命中条 cursor 即拖拽通道，拖拽逻辑零改动）。
// 挂载口径：ChatPanel.getHtml 真实模板 + 冻结入口源码直载（input-area.test.ts 同链路）。
// P-10 变异自证红点（演练留痕任务单）：
//   变异 1「去地板」= autoGrowInput 去 max(content, rest) → ① 地板复位用例红；
//   变异 2「去 clamp」= clampInputHeight 恒返入参 → ② 上限/地板夹逼用例红；
//   变异 3「去持久化」= persistComposerState 去 inputRestHeight → ③ 载荷用例红。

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
/** 去注释可执行源（变异口径与存量哨兵同链——注释性提及不计）。 */
const execSource = (rel: string): string =>
  read(rel).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-input-resize-"));
const sent: unknown[] = [];
/** setState 捕获面（拖拽落定/双击复位的持久化判据）。 */
const stateSnapshots: unknown[] = [];
let savedState: Record<string, unknown> | null = null;
let panel: ChatPanel | null = null;

beforeAll(async () => {
  const fakeWebview = {
    cspSource: "https://test.vscode-cdn.net",
    asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
    options: {},
    html: "",
    postMessage: (): Promise<boolean> => Promise.resolve(true),
    onDidReceiveMessage: (): { dispose(): void } => ({ dispose: () => {} }),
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
    getState: (): unknown => savedState,
    setState: (s: unknown): void => {
      stateSnapshots.push(structuredClone(s));
      savedState = structuredClone(s) as Record<string, unknown>;
    },
  });
  await import("../../webview/main");
});

afterAll(() => {
  panel?.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

const inputEl = (): HTMLTextAreaElement => document.getElementById("input") as HTMLTextAreaElement;
const resizerEl = (): HTMLElement => document.getElementById("input-resizer") as HTMLElement;
const pxOf = (style: string): number => Number.parseFloat(style);
const typeText = (text: string): void => {
  inputEl().value = text;
  inputEl().dispatchEvent(new Event("input", { bubbles: true }));
};
const mockScrollHeight = (value: number): void => {
  Object.defineProperty(inputEl(), "scrollHeight", { value, configurable: true });
};
function drag(clientFrom: number, clientTo: number): void {
  resizerEl().dispatchEvent(new MouseEvent("pointerdown", { clientY: clientFrom, bubbles: true, cancelable: true }));
  window.dispatchEvent(new MouseEvent("pointermove", { clientY: clientTo, bubbles: true, cancelable: true }));
  window.dispatchEvent(new MouseEvent("pointerup", { bubbles: true, cancelable: true }));
}

// ---------- ① 一行基线（boot 归一 + autoGrow 地板语义） ----------

describe("Issue #117 ① 一行基线 + autoGrow 地板语义", () => {
  it("boot 归一：模块载入即显式地板 px（模板 rows=2 初值收敛）+ 拖拽命中条在位（壳内首位）", () => {
    const bootHeight = inputEl().style.height;
    expect(bootHeight, "boot 应为显式地板 px").toMatch(/^\d+(\.\d+)?px$/);
    expect(resizerEl(), "拖拽命中条应在位（#118 隐形把手——逻辑面零改动）").not.toBeNull();
    expect(resizerEl().parentElement?.id).toBe("input-shell"); // 壳顶命中条
    expect(inputShellFirst()).toBe("input-resizer"); // 壳内首位（绝对定位命中条不参与行内序）
  });

  it("autoGrow 地板：内容低于静止高回落静止高（默认一行）；内容超上限 = 上限内滚语义（style 恒 clamp 值）", () => {
    const bootHeight = pxOf(inputEl().style.height);
    mockScrollHeight(0);
    typeText("空内容基线");
    expect(pxOf(inputEl().style.height)).toBe(bootHeight); // 内容 0（jsdom 基线）→ 静止高地板
    mockScrollHeight(500); // 远超上限（jsdom clientHeight 0 → 上限 = 176 下限档确定值）
    typeText("超长内容");
    expect(pxOf(inputEl().style.height)).toBe(176); // 上限 clamp（#48 的 176 语义保留为下限档；内滚语义面见 input-area.test ④ overflow-y:auto 契约锚）
    mockScrollHeight(0);
    typeText("");
    expect(pxOf(inputEl().style.height)).toBe(bootHeight); // 回落静止高
  });
});

function inputShellFirst(): string {
  return (document.getElementById("input-shell") as HTMLElement).firstElementChild?.id ?? "";
}

// ---------- ② 拖拽调高（clamp 双向 + 持久化 + 双击复位） ----------

describe("Issue #117 ② 拖拽调高", () => {
  it("上拽增高：move 期实时应答（起点高 + 位移）；up 落定静止高 + setState 持久化 inputRestHeight", () => {
    // 用例自足：先归一已知地板（前用例可能把高度留在 176/拖拽偏好态）
    mockScrollHeight(0);
    typeText("");
    const startHeight = pxOf(inputEl().style.height);
    stateSnapshots.length = 0;
    drag(300, 250); // 上拽 50px
    const afterUp = pxOf(inputEl().style.height);
    expect(afterUp).toBe(startHeight + 50); // 位移直接应答
    const last = stateSnapshots[stateSnapshots.length - 1] as { inputRestHeight?: unknown };
    expect(last?.inputRestHeight).toBe(startHeight + 50); // 落定即持久化（静止高 = 终值）
    // 静止高地板保持：内容回落后不跌破拖拽偏好（autoGrow 地板语义的 rest ≠ null 面——
    // 变异 1「去地板」= autoGrowInput 去 max(content, rest) 时此处红：clamp(0) 回一行基线）
    mockScrollHeight(0);
    typeText("内容回落校验");
    expect(pxOf(inputEl().style.height)).toBe(afterUp); // 内容 0 → 静止高地板（= 落定值）
  });

  it("move 期 clamp 夹逼：上拽越顶 = 上限（176 下限档）；下拽过底 = 一行基线地板", () => {
    mockScrollHeight(0); // 用例自足：归一已知地板
    typeText("");
    const floor = pxOf(inputEl().style.height);
    drag(300, -5000); // 越顶
    expect(pxOf(inputEl().style.height)).toBe(176);
    drag(300, 5000); // 过底
    expect(pxOf(inputEl().style.height)).toBeLessThanOrEqual(floor + 1); // 回地板（一行基线）
  });

  it("拖拽期 body.input-resizing 禁选区类开合（down 开 / up 关）", () => {
    resizerEl().dispatchEvent(new MouseEvent("pointerdown", { clientY: 300, bubbles: true, cancelable: true }));
    expect(document.body.classList.contains("input-resizing")).toBe(true);
    window.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
    expect(document.body.classList.contains("input-resizing")).toBe(false);
  });

  it("双击复位：静止高回一行基线（默认态）+ 持久化 null", () => {
    drag(300, 150); // 先设一个非默认静止高（上拽 150px，floor+150 恒 < 上限 176？——floor ≈ 23 → 173 < 176 ✓）
    const raised = pxOf(inputEl().style.height);
    expect(raised).toBeGreaterThan(0);
    stateSnapshots.length = 0;
    resizerEl().dispatchEvent(new MouseEvent("dblclick", { bubbles: true, cancelable: true }));
    const reset = pxOf(inputEl().style.height);
    expect(reset).toBeLessThan(raised); // 复位 = 回落（非默认静止高撤销）
    mockScrollHeight(0);
    typeText(""); // 复位后 = 地板（双击复位面与 autoGrow 地板同源）
    expect(pxOf(inputEl().style.height)).toBe(reset);
    const last = stateSnapshots[stateSnapshots.length - 1] as { inputRestHeight?: unknown };
    expect(last?.inputRestHeight).toBeNull(); // 默认态持久化 = null
  });
});

// ---------- ③ 持久化闭环（setState 载荷 / getState 恢复） ----------

describe("Issue #117 ③ 持久化闭环", () => {
  it("getState 恢复：inputRestHeight 形状校验（正数收存 / 非法零值忽略回默认）", async () => {
    // 恢复面经模块底 boot 块执行——隔离驱动：动态重载不可行（模块图隔离 = 每文件一次），
    // 以拖拽路径 + setState 载荷闭环 + boot 恢复块源锚三面覆盖：
    //   ① setState 载荷含 inputRestHeight（上拽用例已锚）；
    //   ② boot 恢复块可执行源锚（正数收存判据在位）；
    //   ③ 非法值（0/负数）走 null 默认（clamp 消费面兜底）。
    const mainExec = execSource("webview/main.ts");
    expect(mainExec).toContain("typeof saved.inputRestHeight === \"number\" && saved.inputRestHeight > 0");
    // 【批 M5 重锚】persistComposerState 随队列/草稿域搬迁 webview/main/composerQueueDraft.ts
    // （载荷字段经 inputRestHeightRef() 注入——TASK-079 §0 域搬迁注记）
    const queueDomainExec = execSource("webview/main/composerQueueDraft.ts");
    expect(queueDomainExec).toContain("inputRestHeight: inputRestHeightRef(),"); // persistComposerState 载荷字段
  });
});

// ---------- ④ CSS 契约（命中条 / 把手 / 一行基线推导式 / 上限单源 JS 锚） ----------

describe("Issue #117 ④ CSS 契约 + 上限单源锚", () => {
  it(".input-resizer 命中条：【批 P11/#205 重锚】壳顶 6px 全宽 + ns-resize + touch-action none + hover 抓手显形（#118 三横条把手退役——#205 ④ 6px 命中条迁移）", () => {
    const css = read("webview/styles/styles.css");
    const rule = (css.match(/\.input-resizer\s*\{[^}]*\}/) ?? [""])[0];
    expect(rule).not.toBe("");
    expect(rule).toMatch(/position:\s*absolute/);
    expect(rule).toMatch(/top:\s*0/);
    expect(rule).toMatch(/cursor:\s*ns-resize/);
    expect(rule).toMatch(/touch-action:\s*none/);
    const resizing = (css.match(/body\.input-resizing\s*\{[^}]*\}/) ?? [""])[0];
    expect(resizing).toMatch(/user-select:\s*none/); // 拖拽期禁选区
  });

  it("Issue #118 把手退役：三横条 DOM/CSS 双退役锄 + 边界 hover ns-resize 通道保持", () => {
    // DOM 退役锄：命中条在位但零把手子节点（变异「把手复活」= 重新注入 grip DOM 即红）
    expect(resizerEl().querySelector(".input-resizer-grip"), "#118 三横条把手 DOM 退役").toBeNull();
    expect(resizerEl().firstElementChild, "#118 命中条零子节点").toBeNull();
    // CSS 退役锄：把手规则零残留（常显三横条 + hover 变色规则同步退役——复活即红）
    const css = read("webview/styles/styles.css");
    expect(css.match(/\.input-resizer-grip/), "#118 把手 CSS 规则零残留").toBeNull();
    // 边界 hover 通道：壳顶 6px 命中条保持 ns-resize（【批 P11/#205】8px → 6px；把手显形后二次可发现性通道）
    const rule = (css.match(/\.input-resizer\s*\{[^}]*\}/) ?? [""])[0];
    expect(rule).toMatch(/height:\s*6px/); // 【批 P11/#205】8px → 6px // 边界边缘带几何（top:0 锚见上例）
    expect(rule).toMatch(/cursor:\s*ns-resize/); // 输入壳顶部边缘 hover 即拖拽通道
  });

  it("上限单源 JS 锚：inputMaxHeightPx = max(176, 视口 60%)（#48 上限语义保留为下限档）+ #input max-height:none", () => {
    const mainExec = execSource("webview/main.ts");
    expect(mainExec).toMatch(/function inputMaxHeightPx\(\): number \{\s*return Math\.max\(176, Math\.round\(shellScrollEl\.clientHeight \* 0\.6\)\);/);
    const css = read("webview/styles/styles.css");
    const inputRule = (css.match(/\n#input\s*\{[^}]*\}/) ?? [""])[0];
    expect(inputRule).toMatch(/max-height:\s*none/); // CSS 上限退役（拖拽高与 176 截顶冲突）
    expect(inputRule).toMatch(/min-height:\s*calc\(var\(--sd-leading-ui\) \* 1em \+ 8px\)/); // 一行基线兜底（脚本未跑前）
  });
});
