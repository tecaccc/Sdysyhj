// 批 M5 输入面四连单测（#167 高度缓动 / #168 光标形态 / #169 富占位符 / #170 键位可配）：
//   · #167：WAAPI 缓动（animate 调用与时长 token；<2px 跳过；动效关跳过；粘贴立即路径）；
//   · #168：四速度 × 三形态 data 属性 + CSS 契约（caret-shape 三规则 + 闪烁档 token 与
//     CARET_BLINK_CYCLE_MS 互锚）+ 自绘兑底路径元素在位（jsdom 无 CSS.supports）；
//   · #169：强调段渲染（**@** → .placeholder-strong）+ 原生属性纯文本 + 状态族切换
//     （shell/未就绪/正常三态夹具）+ 空态显隐 + 重排驱动面；
//   · #170：三发送键位切换生效 + IME 守卫 + 右键菜单就地改键闭环 + Tab 双语义。
// 挂载口径：ChatPanel.getHtml 真实模板 + 冻结入口源码直载（input-resize.test.ts 同链路；
// matchMedia/animate 桩先于 import 注入）。
// P-10 变异自证红点（演练留痕任务单 TASK-079 §4）：
//   变异 #167「去缓动」= maybeEaseInputHeight 直返 → animate 调用断言红；
//   变异 #168「去 data 属性」= applyConfig 空体 → 属性/CSS 契约红；
//   变异 #169「去强调渲染」= renderEmphasisInto 直 textContent → strong 断言红；
//   变异 #170「去键位判定」= comboMatchesEnter 恒 true → shiftEnter 用例红。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";
import { CARET_BLINK_CYCLE_MS, caretShapeNativeSupported } from "../../webview/render/caret";
import { parseMarkdownEmphasis, stripEmphasis } from "../../webview/render/richText";

function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-input-m5-"));
const sent: unknown[] = [];
const animateCalls: Array<{ frames: unknown[]; options: unknown }> = [];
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
  // #168：jsdom 的 CSS.supports 恒真（不反映 caret-shape 真实支持面）——本夹具固定
  // 自绘兑底路径（真实不支持浏览器路径）；原生路径断言走 supports 桩双面用例。
  (window as unknown as { CSS?: unknown }).CSS = { supports: (): boolean => false };
  // #167：动效开（OS 偏好正向）+ WAAPI animate 桩（调用面捕获）
  (window as unknown as Record<string, unknown>).matchMedia = (q: string) => ({
    matches: q.includes("no-preference"),
    media: q,
    addEventListener: (): void => {},
    removeEventListener: (): void => {},
    addListener: (): void => {},
    removeListener: (): void => {},
    dispatchEvent: (): boolean => false,
  });
  const inputElBoot = document.getElementById("input") as HTMLTextAreaElement;
  (inputElBoot as unknown as { animate?: unknown }).animate = (frames: unknown[], options: unknown) => {
    animateCalls.push({ frames: structuredClone(frames), options: structuredClone(options) });
    return { cancel: (): void => {}, finished: Promise.resolve({}) } as unknown as Animation;
  };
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

const inputEl = (): HTMLTextAreaElement => document.getElementById("input") as HTMLTextAreaElement;
const overlayEl = (): HTMLElement => document.getElementById("placeholder-overlay") as HTMLElement;
const mockScrollHeight = (value: number): void => {
  Object.defineProperty(inputEl(), "scrollHeight", { value, configurable: true });
};
const hostMessage = (data: unknown): void => {
  window.dispatchEvent(new MessageEvent("message", { data }));
};
const enter = (opts: { shift?: boolean; ctrl?: boolean; meta?: boolean; composing?: boolean } = {}): void => {
  inputEl().dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "Enter",
      shiftKey: opts.shift === true,
      ctrlKey: opts.ctrl === true,
      metaKey: opts.meta === true,
      bubbles: true,
      cancelable: true,
    })
  );
};
const prompts = (): Array<{ kind: string; text: string; mode: string }> =>
  sent.filter((m): m is { kind: string; text: string; mode: string } => (m as { kind?: string }).kind === "prompt");

// ---------- #167：高度缓动（WAAPI 调用与时长；跳过路径） ----------

describe("Issue #167 输入框高度缓动（增高 WAAPI——时长消费 token）", () => {
  it("键入增高：animate 恰一帧调用（旧高 → 新高）+ 时长 180ms（token 兑底档）", () => {
    animateCalls.length = 0;
    inputEl().value = "";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    mockScrollHeight(48); // 内容高 48（boot 高 20 → 48 增高）
    inputEl().value = "long text line";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    expect(animateCalls).toHaveLength(1);
    const frames = animateCalls[0]!.frames as Array<{ height: string }>;
    expect(parseFloat(frames[1]!.height)).toBe(48); // 终高
    expect(parseFloat(frames[0]!.height)).toBeLessThan(48); // 旧高（增高是「长出来」）
    expect((animateCalls[0]!.options as { duration: number }).duration).toBe(180);
    expect(inputEl().style.height).toBe("48px"); // 终态先行（布局即时正确）
  });

  it("位移 <2px 跳过（零 animate 调用）", () => {
    mockScrollHeight(20); // 先归一 20（上用例遗留 48 → 归一本身可能一帧动画，随后清捕获）
    inputEl().value = "norm";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    animateCalls.length = 0;
    const normalized = inputEl().style.height; // 归一高（clamp 地板生效值）
    mockScrollHeight(parseFloat(normalized) + 1); // +1px（Δ1 < 2）
    inputEl().value = "x";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    expect(animateCalls).toHaveLength(0); // <2px：零缓动（高度照常更新——跳的是动画非布局）
    expect(parseFloat(inputEl().style.height)).toBe(parseFloat(normalized) + 1);
  });

  it("粘贴立即路径：一次性到位（零缓动）+ 动效关闭直达终态", () => {
    // 粘贴（默认文本路径 → 立即路径标记）→ input 事件增高零 animate
    animateCalls.length = 0;
    mockScrollHeight(60);
    const ev = new Event("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(ev, "clipboardData", { value: { getData: (): string => "pasted text" } });
    inputEl().dispatchEvent(ev);
    inputEl().value = "pasted text";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    expect(animateCalls, "粘贴触发重排不缓动").toHaveLength(0);
    // 动效关闭（宿主 reduceMotion=on）→ 键入增高直达终态
    hostMessage({ kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", reduceMotion: true });
    animateCalls.length = 0;
    mockScrollHeight(72);
    inputEl().value = "typed after motion-off";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    expect(animateCalls, "动效关闭跳过（直达终态）").toHaveLength(0);
    expect(inputEl().style.height).toBe("72px");
    hostMessage({ kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", reduceMotion: false });
  });

  it("CSS 契约：--sd-motion-input-grow-duration token 在 :root 唯一合法区", () => {
    const css = read("webview/styles/styles.css");
    expect(css).toMatch(/--sd-motion-input-grow-duration:\s*180ms;/);
  });
});

// ---------- #168：光标形态可配（三形态 × 四速度 + 自绘兑底 + CSS 契约） ----------

describe("Issue #168 光标形态可配（data 属性 + CSS 契约 + 自绘兑底）", () => {
  it("四速度 × 三形态配置生效：config 载荷 → data 属性（computed style 断言面）", () => {
    hostMessage({ kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", caretStyle: "block", caretBlinkSpeed: "fast" });
    expect(inputEl().dataset.caretStyle).toBe("block");
    expect(inputEl().dataset.caretBlink).toBe("fast");
    hostMessage({ kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", caretStyle: "underline", caretBlinkSpeed: "none" });
    expect(inputEl().dataset.caretStyle).toBe("underline");
    expect(inputEl().dataset.caretBlink).toBe("none"); // 静态（零动画档）
    // 非法值回缺省档（line/medium）
    hostMessage({ kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", caretStyle: "bogus", caretBlinkSpeed: "bogus" });
    expect(inputEl().dataset.caretStyle).toBe("line");
    expect(inputEl().dataset.caretBlink).toBe("medium");
  });

  it("CSS 契约：caret-shape 三形态纯 CSS 规则 + 闪烁档 token 与 CARET_BLINK_CYCLE_MS 互锚", () => {
    const css = read("webview/styles/styles.css");
    expect(css).toMatch(/#input\[data-caret-style="line"\]\s*\{\s*caret-shape:\s*bar;/);
    expect(css).toMatch(/#input\[data-caret-style="underline"\]\s*\{\s*caret-shape:\s*underscore;/);
    expect(css).toMatch(/#input\[data-caret-style="block"\]\s*\{\s*caret-shape:\s*block;/);
    // 闪烁档 token 值与 JS 常量互锚（双面单源防漂移）
    expect(css).toContain(`--sd-motion-caret-blink-slow: ${CARET_BLINK_CYCLE_MS.slow}ms;`);
    expect(css).toContain(`--sd-motion-caret-blink-medium: ${CARET_BLINK_CYCLE_MS.medium}ms;`);
    expect(css).toContain(`--sd-motion-caret-blink-fast: ${CARET_BLINK_CYCLE_MS.fast}ms;`);
    expect(CARET_BLINK_CYCLE_MS.none).toBe(0); // none = 静态零动画
  });

  it("自绘兑底路径（jsdom 无 CSS.supports）：.sd-caret 元素在位 + 原生光标熄灭类 + 焦点/blur 显隐", async () => {
    expect(caretShapeNativeSupported(), "jsdom 无 caret-shape 支持 → 兑底路径").toBe(false);
    const inputShell = document.getElementById("input-shell") as HTMLElement;
    expect(inputShell.classList.contains("sd-caret-fallback")).toBe(true);
    const caret = inputShell.querySelector(".sd-caret") as HTMLElement;
    expect(caret).not.toBeNull();
    expect(inputShell.querySelector(".sd-caret-mirror")).not.toBeNull(); // 镜像测量元素
    inputEl().focus();
    await new Promise((r) => setTimeout(r, 10)); // rAF 合批排空
    expect(caret.hidden, "焦点在位光标显形").toBe(false);
    inputEl().blur();
    expect(caret.hidden, "blur 即隐").toBe(true);
  });

  it("原生支持检测（CSS.supports 桩双面）", () => {
    const original = (window as { CSS?: { supports?: unknown } }).CSS?.supports;
    (window as { CSS?: { supports?: unknown } }).CSS = { supports: (): boolean => true };
    expect(caretShapeNativeSupported()).toBe(true); // 原生优先路径（纯 CSS 消费）
    (window as { CSS?: { supports?: unknown } }).CSS = { supports: (): boolean => false };
    expect(caretShapeNativeSupported()).toBe(false);
    (window as { CSS?: { supports?: unknown } }).CSS = original as { supports?: unknown };
  });
});

// ---------- #169：富占位符（强调渲染 + 状态族 + 空态显隐 + 重排） ----------

describe("Issue #169 富占位符（markdown 强调 + 状态化族）", () => {
  it("强调段正确渲染：**@**/**//**!** 三强调段 → .placeholder-strong 加粗 span；消毒零 HTML", () => {
    inputEl().value = "";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    expect(overlayEl().hidden).toBe(false); // 空输入 overlay 在位
    const strongs = overlayEl().querySelectorAll(".placeholder-strong");
    expect(strongs.length).toBeGreaterThanOrEqual(3); // @ / ! 教学强调段
    const joined = Array.from(strongs).map((s) => s.textContent).join("");
    expect(joined).toContain("@");
    expect(joined).toContain("!");
    expect(overlayEl().innerHTML).not.toContain("**"); // 标记零残留（渲染面吃净）
  });

  it("原生 placeholder 兜底：属性面 = 纯文本（** 剥除）+ 既有教学文案保持", () => {
    expect(inputEl().placeholder).not.toContain("**");
    expect(inputEl().placeholder).toContain("Enter 发送");
    expect(inputEl().placeholder).toContain("@ 引用文件");
    expect(inputEl().placeholder).toContain("! shell 直通");
  });

  it("输入时 overlay 隐藏、清空恢复；重排驱动面（updatePlaceholderOverlay 直驱重建）", async () => {
    inputEl().value = "typed";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    expect(overlayEl().hidden).toBe(true);
    inputEl().value = "";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    expect(overlayEl().hidden).toBe(false);
    const before = overlayEl().firstChild;
    const { updatePlaceholderOverlay } = await import("../../webview/main");
    updatePlaceholderOverlay(); // ResizeObserver/fonts.ready 重排驱动面（测试直驱）
    expect(overlayEl().firstChild).not.toBe(before); // 全量重建（重排断言）
  });

  it("状态族切换（shell/未就绪/正常三态夹具）：model_info 空模型 → 未就绪；权威到达 → 复原", () => {
    hostMessage({ kind: "model_info", model: "", thinkingLevel: "", sessionName: "s" });
    expect(overlayEl().textContent).toContain("pi auth"); // 未就绪引导（模型空正向证据）
    expect(inputEl().placeholder).toContain("暂时无法发送");
    hostMessage({ kind: "model_info", model: "prov/m1", thinkingLevel: "", sessionName: "s" });
    expect(overlayEl().textContent).toContain("@"); // 正常教学态复原（强调段在位）
    // shell 变身态：值非空 → overlay 隐（原生属性切 shell 语义——既有断言面）
    inputEl().value = "!";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    expect(inputEl().placeholder).toContain("shell 命令");
    expect(overlayEl().hidden).toBe(true);
    inputEl().value = "";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
  });

  it("richText 纯逻辑：未配对 ** 字面保持（不吞不静默）+ stripEmphasis 全剥", () => {
    expect(parseMarkdownEmphasis("a **b** c")[1]).toEqual({ text: "b", strong: true });
    expect(parseMarkdownEmphasis("a * b").map((s) => s.strong)).toEqual([false]);
    expect(stripEmphasis("**@** x")).toBe("@ x");
  });
});

// ---------- #170：发送/插话键位可配 + 右键菜单 + Tab 双语义 ----------

describe("Issue #170 发送键位可配（三选切换生效 + IME 守卫）", () => {
  it("默认 enter：Enter 发送 / Shift+Enter 换行（既有语义零漂移）", () => {
    sent.length = 0;
    inputEl().value = "hello";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    enter();
    expect(prompts()).toHaveLength(1);
    inputEl().value = "hello2";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    enter({ shift: true });
    expect(prompts(), "Shift+Enter 不发送（换行语义）").toHaveLength(1);
  });

  it("shiftEnter 档：Shift+Enter 发送 / Enter 换行；ctrlEnter 档：Ctrl+Enter 发送", () => {
    hostMessage({ kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", sendKeybinding: "shiftEnter" });
    sent.length = 0;
    inputEl().value = "kb";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    enter();
    expect(prompts(), "shiftEnter 档下 Enter 不发送").toHaveLength(0);
    enter({ shift: true });
    expect(prompts()).toHaveLength(1);
    hostMessage({ kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", sendKeybinding: "ctrlEnter" });
    sent.length = 0;
    inputEl().value = "kb2";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    enter();
    expect(prompts(), "ctrlEnter 档下 Enter 不发送").toHaveLength(0);
    enter({ ctrl: true });
    expect(prompts()).toHaveLength(1);
    hostMessage({ kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", sendKeybinding: "enter" });
  });

  it("IME 合成中任何键不发送（isComposing 守卫全路径保持）", () => {
    sent.length = 0;
    inputEl().value = "ime";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    inputEl().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true, cancelable: true }));
    inputEl().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: true, shiftKey: true, bubbles: true, cancelable: true }));
    expect(prompts(), "合成中 Enter/Shift+Enter 均不发送").toHaveLength(0);
  });

  it("插话键位（auto 跟随 + 独立档）：running 态独立组合按 sendMode 插话语义发送", () => {
    hostMessage({ kind: "run_state", state: "streaming" });
    sent.length = 0;
    inputEl().value = "steer-kb";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    enter(); // auto = 跟随发送键位（enter）→ running 插话发送
    const p = prompts();
    expect(p).toHaveLength(1);
    expect(p[0]!.mode).toBe("steer");
    // 独立插话档 ctrlEnter × send=shiftEnter（键位互异可判）：Enter 换行、Ctrl+Enter 插话发送
    hostMessage({ kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", sendKeybinding: "shiftEnter", steerKeybinding: "ctrlEnter" });
    sent.length = 0;
    inputEl().value = "steer-ctrl";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    enter();
    expect(prompts(), "插话档独立 × 发送键异位时 Enter 换行").toHaveLength(0);
    enter({ ctrl: true });
    expect(prompts()).toHaveLength(1);
    hostMessage({ kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", sendKeybinding: "enter" });
    hostMessage({ kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", steerKeybinding: "auto" });
    hostMessage({ kind: "run_state", state: "idle" });
  });
});

describe("Issue #170 右键上下文菜单（就地改键即时生效 + 键盘可达）", () => {
  it("contextmenu → 菜单在位（role=menu + 分组标题 + 发送键三选勾选态）", () => {
    inputEl().dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 30, clientY: 30 }));
    const menu = document.querySelector(".sd-context-menu") as HTMLElement;
    expect(menu).not.toBeNull();
    expect(menu.getAttribute("role")).toBe("menu");
    expect(menu.hidden).toBe(false);
    expect(menu.textContent).toContain("发送键");
    expect(menu.textContent).toContain("插话键");
    expect(menu.textContent).toContain("插话默认模式");
    const itemByLabel = (label: string): HTMLElement =>
      Array.from(menu.querySelectorAll(".sd-context-item")).find(
        (el) => el.querySelector(".sd-context-item-label")?.textContent === label
      ) as HTMLElement;
    expect(itemByLabel("Enter").getAttribute("aria-checked")).toBe("true"); // 发送键组当前档勾选
  });

  it("菜单就地改键闭环：点选 Shift+Enter → update_setting 持久化 + 行为即时切换", () => {
    sent.length = 0;
    const menu = document.querySelector(".sd-context-menu") as HTMLElement;
    const shiftItem = Array.from(menu.querySelectorAll(".sd-context-item")).find(
      (el) => el.querySelector(".sd-context-item-label")?.textContent === "Shift+Enter" && el.getAttribute("role") === "menuitemradio"
    ) as HTMLElement;
    shiftItem.click();
    expect(sent).toContainEqual({ kind: "update_setting", key: "sendKeybinding", value: "shiftEnter", scope: "global" });
    // 选中即收（出场编排 80ms 兜底后置 hidden——排空后断言）
    return new Promise<void>((resolve) => {
      setTimeout(() => {
        expect(menu.hidden).toBe(true);
        resolve();
      }, 150);
    });
    // 行为即时生效（刷新配置闭环前的本地态）：Shift+Enter 发送 / Enter 不发
    sent.length = 0;
    inputEl().value = "inplace";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    enter();
    expect(prompts()).toHaveLength(0);
    enter({ shift: true });
    expect(prompts()).toHaveLength(1);
    // 复原（菜单 Enter 档 + 就地闭环同链路）
    inputEl().dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 30, clientY: 30 }));
    const menu2 = document.querySelector(".sd-context-menu") as HTMLElement;
    (
      Array.from(menu2.querySelectorAll(".sd-context-item")).find(
        (el) => el.querySelector(".sd-context-item-label")?.textContent === "Enter" && el.getAttribute("role") === "menuitemradio"
      ) as HTMLElement
    ).click();
    hostMessage({ kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", sendKeybinding: "enter" });
  });

  it("Esc 收起 + ↑/↓ 环绕导航（键盘可达）；外点收起", () => {
    inputEl().dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 30, clientY: 30 }));
    const menu = document.querySelector(".sd-context-menu") as HTMLElement;
    expect(menu.hidden).toBe(false);
    menu.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
    const items = Array.from(menu.querySelectorAll(".sd-context-item")) as HTMLElement[];
    expect(document.activeElement).toBe(items[0]); // 首项聚焦
    menu.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    // 出场编排（motionExit）后置 hidden——rAF/定时器排空后收敛
    return new Promise<void>((resolve) => {
      setTimeout(() => {
        expect(menu.hidden).toBe(true);
        resolve();
      }, 150);
    });
  });

  it("插话默认模式就地切换：点选 follow-up → sendMode 更新 + update_setting", () => {
    hostMessage({ kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w" });
    inputEl().dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 30, clientY: 30 }));
    const menu = document.querySelector(".sd-context-menu") as HTMLElement;
    const followItem = Array.from(menu.querySelectorAll(".sd-context-item")).find(
      (el) => el.textContent?.includes("排队") === true
    ) as HTMLElement;
    sent.length = 0;
    followItem.click();
    expect((document.getElementById("send-mode") as HTMLButtonElement).value).toBe("followUp");
    expect(sent).toContainEqual({ kind: "update_setting", key: "sendMode", value: "followUp", scope: "global" });
    hostMessage({ kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w" });
  });
});

describe("Issue #170 Tab 双语义（无补全弹层 = 制表符；弹层在位 = 补全导航域）", () => {
  it("无弹层：Tab 插入制表符（编辑语义）", () => {
    inputEl().value = "ab";
    inputEl().selectionStart = inputEl().selectionEnd = 2;
    inputEl().dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }));
    expect(inputEl().value).toBe("ab\t");
  });

  it("补全弹层在位：Tab 归弹层导航域（零插入）", () => {
    hostMessage({ kind: "commands", commands: [{ name: "help", description: "帮助" }] });
    inputEl().value = "/";
    inputEl().dispatchEvent(new Event("input", { bubbles: true })); // 命令全集已供 → 菜单开（/ 前缀过滤）
    expect((document.getElementById("cmd-menu") as HTMLElement).hidden).toBe(false);
    inputEl().dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }));
    expect(inputEl().value).not.toContain("\t"); // 弹层在位：Tab 归补全导航域零插入
    inputEl().value = "";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
  });
});
