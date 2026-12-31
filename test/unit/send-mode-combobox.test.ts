// Issue #85 插话模式自绘下拉入族单测（TASK-057 批次 D：范式统一三连之③）：
//   ① combobox 结构锚——#send-mode 裸 <select> 退役（select#send-mode 零命中 + 模板/main
//     源零 select 字面 + HTMLSelectElement 零 cast）→ 触发钮（role=combobox + aria-haspopup/
//     aria-expanded 随开合同步）+ 自绘 ▾（.model-caret 同规格）+ #send-mode-menu 弹层
//     （role=listbox 两行 role=option：插话 · steer / 插话 · follow-up + 语义说明小字 +
//     当前项 ✓ 标记）；
//   ② 两行选中同源 change 派发锚（FR-CHAT-06 零改动）——行 click → sendModeEl.value 赋值 +
//     change 事件同源派发（上邻监听体承接：标签同步 + running 占位符反映模式 + Enter 发送
//     按所选模式派发 prompt mode=steer/followUp——与 select 时代行为等价回归）；
//   ③ 键盘可达锚（#97 协议复用）——CommandMenuState 第四实例：↑/↓ 环绕高亮（两行首尾双向
//     环绕）+ Enter 选中派发（与 click 同源）+ Esc 就地收起（焦点保持触发钮）；外点收起；
//   ④ 显隐语义保持（#48 条件 chip 口径）——仅 running 显示（idle/aborted/error 隐藏）；
//     触发钮收隐时弹层一并收起（防孤儿浮层）。
// 挂载口径：ChatPanel.getHtml 真实模板（resolveWebviewView 提取）→ jsdom body → 动态
// import webview/main.ts（model-menu-keyboard 同链路；测试文件隔离 = 每文件全新模块图）。
// P-10 变异自证红点锚定（/tmp 备份→变异→定向跑→还原，逐轮 sha256 核证，留痕
//   docs/tasks/TASK-057-batchD-paradigm.md §4）：
//   变异 1「同源派发改旁路」= selectSendMode 直调 setRunState（去 change 派发）→ ② 红
//     （监听体文案同步面断裂——旁路直调绕过 change 语义回调）；
//   变异 2「撤键盘导航」= 触发钮 keydown 去 ↑/↓ 接线 → ③ 红；
//   变异 3「select 复活」= 模板恢复 <select> → ① 退役零命中锚红。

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
// import.meta.url（file://）做字符串归一（先例 = test/unit/input-area.test.ts 同口径）。
function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");
/** 去注释可执行源（注释性提及不计——design-tokens 同口径）。 */
const execSource = (rel: string): string =>
  read(rel).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

/** 提取单条 CSS 规则块（选择器声明域 {...}；本文件断言面的选择器均单次出现）。 */
function cssRule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`${escaped}\\s*(?:,\\s*\\n[^{]*)?\\{[^}]*\\}`));
  return m ? m[0] : "";
}

// ---------- 挂载：真实 getHtml 模板 + 冻结入口源码直载（model-menu-keyboard 同链路） ----------

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-send-mode-"));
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

// ---------- DOM 引用与驱动 ----------

const chip = (): HTMLButtonElement => document.getElementById("send-mode") as HTMLButtonElement;
const menuEl = (): HTMLElement => document.getElementById("send-mode-menu") as HTMLElement;
const labelEl = (): HTMLElement => document.getElementById("send-mode-label") as HTMLElement;
const rows = (): HTMLElement[] => [...menuEl().querySelectorAll(".send-mode-item")] as HTMLElement[];
const activeRow = (): HTMLElement | null => menuEl().querySelector(".send-mode-item-active");
const inputEl = (): HTMLTextAreaElement => document.getElementById("input") as HTMLTextAreaElement;

function setRunState(state: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
}

function typeText(text: string): void {
  inputEl().value = text;
  inputEl().dispatchEvent(new Event("input", { bubbles: true }));
}

function pressChipKey(key: string): boolean {
  return chip().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
}

function prompts(): Array<{ kind: string; text: string; mode: string }> {
  return sent.filter((m): m is { kind: string; text: string; mode: string } =>
    (m as { kind?: string }).kind === "prompt"
  );
}

function openMenu(): void {
  if (!menuEl().hidden) chip().click(); // 先关（幂等开——model-menu-keyboard 同口径）
  chip().click();
}

// ---------- ① combobox 结构锚（裸 select 退役） ----------

describe("Issue #85 ① combobox 结构锚：裸 <select> 退役 + 自绘触发钮/弹层在位", () => {
  it("select 退役零命中：DOM select#send-mode 零存在 + 模板/webview 源零 select 字面与 cast", () => {
    expect(document.querySelector("select#send-mode")).toBeNull();
    expect(document.querySelector("#send-mode")).not.toBeNull();
    // 宿主模板写域（chatPanel getHtml——去 HTML/JS 注释后可执行模板零 <select 字面：
    // 零命中锚扫可执行面，退役注记中的旧载体提及不计——#D-10 去注释口径同族）
    const templateExec = read("src/panel/chatPanel.ts")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/\/[\s\S]*?\*\//g, "");
    expect(templateExec).not.toContain("<select");
    expect(templateExec).not.toContain("</select>");
    // webview 入口源零 select cast（sendModeEl 载体断言面随替换迁移）
    expect(execSource("webview/main.ts")).not.toMatch(/getElementById\("send-mode"\) as HTMLSelectElement/);
  });

  it("触发钮 combobox 语义：role/aria-haspopup + aria-expanded 随开合同步 + 自绘 ▾（model-caret 同规格）", () => {
    setRunState("streaming");
    expect(chip().getAttribute("role")).toBe("combobox");
    expect(chip().getAttribute("aria-haspopup")).toBe("listbox");
    expect(chip().getAttribute("aria-expanded")).toBe("false"); // 收态
    expect(chip().querySelector(".model-caret")?.getAttribute("aria-hidden")).toBe("true"); // 自绘箭头（模型钮同族规格）
    openMenu();
    expect(chip().getAttribute("aria-expanded")).toBe("true"); // 开态同步
    document.body.click(); // 外点收起（③ 域详测）
    expect(chip().getAttribute("aria-expanded")).toBe("false");
    setRunState("idle");
  });

  it("自绘两行结构：role=option 两行（steer/followUp）+ 语义说明小字 + 当前项 ✓ 标记（aria-selected）", () => {
    setRunState("streaming");
    openMenu();
    const list = rows();
    expect(list).toHaveLength(2);
    expect(list.map((r) => r.getAttribute("role"))).toEqual(["option", "option"]);
    // 行 label（#48 药丸文案口径保持）
    expect(list[0].querySelector(".send-mode-item-label")?.textContent).toContain("插话 · steer");
    expect(list[1].querySelector(".send-mode-item-label")?.textContent).toContain("插话 · follow-up");
    // 语义说明小字（Issue #85 正文字面）
    expect(list[0].querySelector(".send-mode-item-desc")?.textContent).toContain("运行中插话，本轮立即送达");
    expect(list[1].querySelector(".send-mode-item-desc")?.textContent).toContain("本轮结束后作为下一条消息处理");
    // 当前项标记：aria-selected + ✓（model-menu 家族标记规格）
    expect(list[0].getAttribute("aria-selected")).toBe("true"); // 初值 steer（模板 value 属性）
    expect(list[0].querySelector(".model-item-check")).not.toBeNull();
    expect(list[1].getAttribute("aria-selected")).toBe("false");
    expect(list[1].querySelector(".model-item-check")).toBeNull();
    document.body.click();
    setRunState("idle");
  });

  it("触发钮标签单源：label span 文案随 value（初始/config 载荷/行选中三挂点同源）", () => {
    setRunState("streaming");
    expect(labelEl().textContent).toBe("插话 · steer"); // 模板初值（value="steer"）
    // config 权威快照挂点（宿主载荷 → value + 标签同步）
    window.dispatchEvent(new MessageEvent("message", { data: { kind: "config", sendMode: "followUp", pasteBadgeThreshold: 15 } }));
    expect(chip().value).toBe("followUp");
    expect(labelEl().textContent).toBe("插话 · follow-up");
    setRunState("idle");
  });

  it("弹层家族规格锚：--sd-popover-bg 实色 + --sd-shadow 投影 + 家族锚定（#84 单一真源消费面）", () => {
    const css = read("webview/styles/styles.css");
    const rule = cssRule(css, ".send-mode-menu");
    expect(rule).toMatch(/background:\s*var\(--sd-popover-bg\)/);
    expect(rule).toMatch(/box-shadow:\s*var\(--sd-shadow\)/);
    expect(rule).toMatch(/bottom:\s*calc\(100% \+ 4px\)/);
    expect(rule).toMatch(/z-index:\s*20/);
    // 触发钮外观归零原生（appearance:none）+ 行向排布 + UA 字体不继承对齐（select 时代文字观感）
    const chipRule = cssRule(css, ".steer-chip");
    expect(chipRule).toMatch(/appearance:\s*none/);
    expect(chipRule).toMatch(/display:\s*inline-flex/);
    expect(chipRule).toMatch(/font-family:\s*var\(--sd-font\)/);
    // hover/focus-visible 规范化：单色交互族清单成员（#68/#71/#100 既有面——原样在位即规范）
    expect(css).toMatch(/\.steer-chip:focus-visible/);
    expect(cssRule(css, ".steer-chip:hover")).toMatch(/background:\s*var\(--sd-hover-fill\)/);
    // 弹层殿后（.input-toolbar 末尾区——【批 P11/#205 重锚】#input-bottom 退役随迁；model-menu 同口径，绝对定位不参与行内序）
    expect(menuEl().parentElement?.id).toBe("input-toolbar");
  });
});

// ---------- ② 两行选中同源 change 派发（FR-CHAT-06 零改动） ----------

describe("Issue #85 ② 两行选中同源 change 派发（FR-CHAT-06 change 路径零改动）", () => {
  it("行 click → value 赋值 + change 同源派发（标签同步 + running 占位符反映模式——监听体承接非旁路）", () => {
    setRunState("streaming");
    openMenu();
    rows()[1].click(); // 选中 follow-up 行
    expect(menuEl().hidden).toBe(true); // 选中即收起
    expect(chip().value).toBe("followUp");
    expect(labelEl().textContent).toBe("插话 · follow-up"); // change 监听体文案同步（同源派发判据）
    expect(inputEl().placeholder).toContain("follow-up"); // 既有占位符联动（FR-CHAT-06 语义零改动）
    // 切回 steer 行（双向回归）
    openMenu();
    rows()[0].click();
    expect(chip().value).toBe("steer");
    expect(labelEl().textContent).toBe("插话 · steer");
    expect(inputEl().placeholder).toContain("steer");
    setRunState("idle");
  });

  it("选中后 Enter 发送按所选模式派发（FR-CHAT-06 行为等价回归：steer 即发 / followUp 入列零即发）", () => {
    sent.length = 0;
    setRunState("streaming");
    openMenu();
    rows()[1].click(); // follow-up
    typeText("combobox 排队文本");
    inputEl().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(prompts()).toHaveLength(0); // followUp 入列非即发（A-⑥ 队列面零改动）
    expect(document.getElementById("queue-row")?.textContent).toContain("combobox 排队文本");
    setRunState("idle");
    sent.length = 0;
    setRunState("streaming");
    openMenu();
    rows()[0].click(); // steer
    typeText("combobox 插话文本");
    inputEl().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(prompts()).toEqual([{ kind: "prompt", text: "combobox 插话文本", mode: "steer" }]);
    setRunState("idle");
    typeText("");
  });

  it("同源派发源码锚：selectSendMode 走 change 事件派发（非旁路直调——监听体单源承接）", () => {
    const src = execSource("webview/main.ts");
    expect(src).toContain('sendModeEl.dispatchEvent(new Event("change", { bubbles: true }))');
    // change 监听体在位（FR-CHAT-06 语义回调：setRunState 原样保留）
    expect(src).toMatch(/sendModeEl\.addEventListener\("change", \(\) => \{\s*\n[\s\S]*?setRunState\(runState\);\s*\n\}\)/);
  });
});

// ---------- ③ 键盘可达锚（#97 协议复用） ----------

describe("Issue #85 ③ 键盘可达（CommandMenuState 第四实例：↑/↓ 环绕 / Enter 选中 / Esc 收起）", () => {
  it("开菜单默认高亮首项；↓/↑ 两行首尾双向环绕；焦点保持触发钮（键盘链不断链）", () => {
    setRunState("streaming");
    openMenu();
    expect(activeRow()).toBe(rows()[0]); // 开菜单默认高亮首项（model-menu 同口径）
    expect(pressChipKey("ArrowDown")).toBe(false); // preventDefault（箭头键让位菜单导航）
    expect(activeRow()).toBe(rows()[1]);
    pressChipKey("ArrowDown");
    expect(activeRow()).toBe(rows()[0]); // 末项环绕回首项
    pressChipKey("ArrowUp");
    expect(activeRow()).toBe(rows()[1]); // 首项环绕回末项
    expect(document.activeElement === chip()).toBe(true); // 焦点保持触发钮（combobox 键盘链起点）
    document.body.click();
    setRunState("idle");
  });

  it("Enter 选中派发（与行 click 同源单源）——高亮位即选中位，选中后收起 + 焦点归位 chip", () => {
    setRunState("streaming");
    openMenu();
    pressChipKey("ArrowDown"); // 高亮第二行（follow-up）
    pressChipKey("Enter");
    expect(chip().value).toBe("followUp"); // 键盘选中 = 高亮位（与 click 路径同源）
    expect(labelEl().textContent).toBe("插话 · follow-up");
    expect(menuEl().hidden).toBe(true);
    expect(document.activeElement === chip()).toBe(true); // 焦点归位 chip
    // 键盘选中后行为回归（Enter 发送按所选模式——FR-CHAT-06 零改动）
    sent.length = 0;
    typeText("键盘选中插话");
    inputEl().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(prompts()).toEqual([]);
    setRunState("idle");
    typeText("");
    // 切回 steer（键盘路径双向）
    sent.length = 0;
    setRunState("streaming");
    openMenu();
    pressChipKey("Enter"); // 默认高亮首项（steer）
    expect(chip().value).toBe("steer");
    typeText("键盘选中插话");
    inputEl().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(prompts()).toEqual([{ kind: "prompt", text: "键盘选中插话", mode: "steer" }]);
    setRunState("idle");
    typeText("");
  });

  it("Esc 就地收起（焦点保持触发钮）；收态 Enter 走原生 click 开菜单（零拦截）", () => {
    setRunState("streaming");
    openMenu();
    pressChipKey("Escape");
    expect(menuEl().hidden).toBe(true);
    expect(chip().getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement === chip()).toBe(true); // 焦点原在触发钮——收起零迁移
    // 收态 Enter：触发钮原生激活（keydown 未拦截 → click 开菜单）
    expect(pressChipKey("Enter")).toBe(true); // 未 preventDefault（收态零拦截锚）
    chip().click(); // jsdom KeyboardEvent 不触发原生激活——显式补 click（真机由键原生派发）
    expect(menuEl().hidden).toBe(false);
    document.body.click();
    setRunState("idle");
  });

  it("外点收起（菜单与触发钮外任一点）；行 click 不触发外点误关（contained 判定）", () => {
    setRunState("streaming");
    openMenu();
    document.body.click(); // 外点（body = 菜单/触发钮外）
    expect(menuEl().hidden).toBe(true);
    // 触发钮点击不误关（开合切换面）：
    chip().click();
    expect(menuEl().hidden).toBe(false);
    rows()[1].click(); // 行选中（菜单内点——contained，选中链正常收敛）
    expect(chip().value).toBe("followUp");
    setRunState("idle");
    // 复位基线（跨用例模块态——value 漂移不外溢）
    openMenu();
    rows()[0].click();
    setRunState("idle");
  });
});

// ---------- ④ 显隐语义保持（#48 条件 chip 口径） ----------

describe("Issue #85 ④ 显隐语义保持（仅 running 显示；触发钮收隐弹层一并收起）", () => {
  it("idle/aborted/error 隐藏；starting/streaming 显示；回 idle 再隐藏（hidden 属性语义原样）", () => {
    setRunState("idle");
    expect(chip().hidden).toBe(true);
    setRunState("aborted");
    expect(chip().hidden).toBe(true);
    setRunState("error");
    expect(chip().hidden).toBe(true);
    setRunState("starting");
    expect(chip().hidden).toBe(false);
    setRunState("streaming");
    expect(chip().hidden).toBe(false);
    setRunState("idle");
    expect(chip().hidden).toBe(true);
  });

  it("运行中开菜单 → 回 idle 触发钮收隐时弹层一并收起（防孤儿浮层——#82 守卫隐藏触发钮后不可再关）", () => {
    setRunState("streaming");
    openMenu();
    expect(menuEl().hidden).toBe(false);
    setRunState("idle"); // 触发钮收隐（chip.hidden = true）
    expect(chip().hidden).toBe(true);
    expect(menuEl().hidden).toBe(true); // 弹层随载体收隐联动收起
    expect(chip().getAttribute("aria-expanded")).toBe("false");
  });
});
