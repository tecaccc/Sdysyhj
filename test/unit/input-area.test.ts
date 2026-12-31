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
// 【TASK-033 批次 A（Issue #58 A-⑤）演进注记】同槽双态退役 → 双钮分离：#btn-send 恒发送语义
// （idle 常显 / running 空输入隐藏 / 打字重现变「插话/排队」aria 联动 sendMode chip），
// 独立 #btn-stop 行内化（textarea 右端绝对定位、红色系 --sd-error、点击幂等、呼吸口径迁移）。
// 本文件 ①~④ 中 #48 同槽面断言随批次 A 规格改写；批次 A 新域断言在 composer-batch-a.test.ts。
// 【TASK-048（Issue #77）演进注记】合并单钮双态：停止并入 #btn-send（running=停止恒态，
// 盘色 --sd-error + 停止图标 + 点击幂等 abort），独立 #btn-stop 整体退役；壳内零操作钮
// （stop-active/data-stop-alignment/stop-gutter 让位机制全套退役）；插话/排队由 Enter
// 承载（FR-CHAT-06 零改动）。本文件 ②双钮拆分面/④让位对齐面断言随合并改写（
// #74 反转盘几何断言零回退），#77 新域断言在 merge-send-stop.test.ts。

// 【TASK-057（Issue #85）演进注记】插话模式自绘下拉入族：#send-mode 裸 <select> 退役 →
// combobox 触发钮（role=combobox + 自绘 #send-mode-menu 弹层）；FR-CHAT-06 change 路径零改动
// （sendModeEl value/change 语义原样，行选中后同源派发——①chip 载体断言随载体改写为
// combobox 结构面，②FR-CHAT-06 联动用例与 ④药丸化 CSS 契约随断言语义重锄归因，行为断言零改动）。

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
/** 去注释可执行源（注释性提及不计——design-tokens 同口径；#77 退役注记含旧选择器字面）。 */
const execSource = (rel: string): string =>
  read(rel).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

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
const sendModeEl = (): HTMLButtonElement => document.getElementById("send-mode") as HTMLButtonElement;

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
  it("恒显行退役：.input-toolbar / .mode-label 节点零存在（#48 拆除面不受批次 A 演进影响；【批 P11/#205 注记】新卡内工具条类名避撞 = .composer-toolbar——#48 退役面零回潮）", () => {
    expect(document.querySelector(".input-toolbar")).toBeNull();
    expect(document.querySelector(".mode-label")).toBeNull();
    expect(read("webview/styles/styles.css")).not.toContain(".input-toolbar");
    expect(read("webview/styles/styles.css")).not.toContain(".mode-label");
  });

  it("Issue #77 #btn-stop 退役：DOM 零存在（合并入 #btn-send 同槽双态；壳内零操作钮）", () => {
    expect(document.getElementById("btn-stop")).toBeNull();
    // 写域纪律：宿主模板/webview 手术双源均零 btn-stop 字面（去注释可执行源——退役注记提及不计）
    expect(execSource("src/panel/chatPanel.ts")).not.toMatch(/btn-stop|stopBtn/);
    expect(execSource("webview/main.ts")).not.toMatch(/stopBtn|btn-stop/);
    // 【批 P11/#205 重锚】工具条入卡：壳内按钮 = #53 shell 变身 hidden 开关（非操作钮面）+
    // 卡内工具条族（model-selector/send-mode/btn-aside/btn-send——#205 DOM 序）；#77 「壳内
    // 零操作钮」口径随 #205 工具条入卡翻案（操作钮归卡内工具条，独立行退役）。
    const shell = document.getElementById("input-shell")!;
    expect([...shell.querySelectorAll("button")].map((b) => b.id)).toContain("shell-include-toggle");
    expect((document.getElementById("shell-include-toggle") as HTMLButtonElement).hidden).toBe(true);
    for (const id of ["model-selector", "send-mode", "btn-aside", "btn-send"]) {
      expect(shell.querySelector(`#${id}`)).not.toBeNull(); // 工具条入卡（#205）
    }
  });

  it("插话 chip 在卡内工具条右动作组（【批 P11/#205 重锚】#input-bottom 独立行退役——工具条入卡）；Issue #74 后 #btn-send 同在右动作组", () => {
    const toolbar = document.getElementById("input-toolbar")!;
    const chip = document.getElementById("send-mode")!;
    expect(toolbar.contains(chip)).toBe(true);
    // chip 在右动作组内（搁置/发送同组——margin-inline-start:auto 右锚，spacer 退役）
    const actions = toolbar.querySelector(".composer-toolbar-actions")!;
    expect(actions.contains(chip)).toBe(true);
    // 【批 P11/#205 翻案】工具条入卡：chip/send 均在输入壳内（卡内列向布局——textarea 下方）
    expect(document.querySelector("#input-shell #send-mode")).not.toBeNull();
    expect(document.querySelector("#input-shell #btn-send")).not.toBeNull();
  });

  it("chip 载体 = combobox 触发钮（Issue #85 裸 select 退役）：role/aria + value 初值 + title 完整语义 + 自绘 ▾（model-caret 同规格）+ 弹层殿后", () => {
    const chip = sendModeEl();
    expect(chip.tagName).toBe("BUTTON"); // select 退役（select#send-mode 零命中断归 send-mode-combobox.test.ts）
    expect(chip.getAttribute("role")).toBe("combobox");
    expect(chip.getAttribute("aria-haspopup")).toBe("listbox");
    expect(chip.getAttribute("aria-expanded")).toBe("false");
    expect(chip.value).toBe("steer"); // value 属性初值 = 旧 select 首选项默认面（config 载荷权威覆盖）
    expect(chip.title).toContain("FR-CHAT-06"); // title 完整插话语义（#48 口径保持）
    expect(chip.title).toContain("steer");
    expect(chip.title).toContain("follow-up");
    expect(chip.querySelector("#send-mode-label")?.textContent).toBe("插话 · steer"); // 药丸文案「插话 ·」保持
    expect(chip.querySelector(".model-caret")?.getAttribute("aria-hidden")).toBe("true"); // 自绘 ▾ 同规格（model-selector 同族）
    // 自绘弹层在位（弹层殿后——#input-bottom 末尾，model-menu 同口径；行内容由 send-mode-combobox.test.ts 断言）
    const menu = document.getElementById("send-mode-menu")!;
    // 【批 O2/#183 重锚】容器降 presentation（行内 desc 语义并入 option aria-label）——
    // 语义真体 = 开面内层 listbox（send-mode-combobox/batchO2 断言面）。
    expect(menu.getAttribute("role")).toBe("presentation");
    expect((menu as HTMLElement).hidden).toBe(true);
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

  it("FR-CHAT-06 change 路径不变（Issue #85 载体替换后 value+change 同源）：切 follow-up/steer → running 占位符反映当前模式（既有联动）", () => {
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

describe("Issue #77 ② #btn-send 单钮双态（idle=发送 / running=停止恒态）", () => {
  it("idle：aria-label/title 恒「发送」+ 常显 + .running 态不挂（#74 发送面零回退）", () => {
    setRunState("idle");
    expect(sendBtn().getAttribute("aria-label")).toBe("发送");
    expect(sendBtn().title).toBe("发送");
    expect(sendBtn().classList.contains("running")).toBe(false);
    expect(sendBtn().hidden).toBe(false);
  });

  it("running：停止恒态——恒显（空输入不隐藏）+ aria/title=「停止」+ 打字不切插话语义（Enter 承载）", () => {
    setRunState("streaming");
    typeText("");
    expect(sendBtn().hidden).toBe(false); // 停止恒态：空输入不隐藏（A-⑤ 空隐藏面随合并退役）
    expect(sendBtn().classList.contains("running")).toBe(true); // 盘色/图标/呼吸切换单源类
    expect(sendBtn().getAttribute("aria-label")).toBe("停止");
    expect(sendBtn().title).toBe("停止");
    expect(sendBtn().disabled).toBe(false);
    // 打字不切「插话/排队」aria（旧联动面退役——插话/排队由 Enter 承载，FR-CHAT-06 零改动）
    typeText("插话内容");
    expect(sendBtn().getAttribute("aria-label")).toBe("停止");
    const chip = sendModeEl();
    chip.value = "followUp";
    chip.dispatchEvent(new Event("change", { bubbles: true }));
    expect(sendBtn().getAttribute("aria-label")).toBe("停止");
    setRunState("idle");
    typeText("");
    expect(sendBtn().hidden).toBe(false);
  });

  it("点击行为：idle 发 prompt（mode=auto）；running 点击=abort（停止恒态，非插话发送）", () => {
    sent.length = 0;
    setRunState("idle");
    typeText("普通发送文本");
    sendBtn().click();
    expect(sent).toEqual([{ kind: "prompt", text: "普通发送文本", mode: "auto" }]);
    expect(inputEl().value).toBe(""); // 发送后清空
    // running：点击恒为停止（插话/排队走 Enter——merge-send-stop.test.ts ④ 行为回归）
    sent.length = 0;
    setRunState("streaming");
    sendModeEl().value = "steer";
    typeText("运行中插话文本");
    sendBtn().click();
    expect(sent).toEqual([{ kind: "abort" }]);
    setRunState("idle");
  });

  it("停止点击幂等（A-⑤ 口径迁移）：立即 disabled +「正在停止…」；再点零追加；回 idle 复位发送态", () => {
    sent.length = 0;
    typeText(""); // 前用例遗留输入清零（回归锄禾面：断言依赖空输入态）
    setRunState("streaming");
    sendBtn().click();
    expect(sent).toEqual([{ kind: "abort" }]);
    expect(sendBtn().disabled).toBe(true);
    expect(sendBtn().title).toBe("正在停止…");
    expect(sendBtn().getAttribute("aria-label")).toBe("正在停止…");
    sendBtn().click(); // 幂等：第二击零追加 abort（jsdom .click() 可穿透 disabled，guard 兑底）
    expect(sent).toHaveLength(1);
    setRunState("idle"); // 状态回置复位（失败恢复——aborted/error 同链 merge-send-stop ②）
    expect(sendBtn().disabled).toBe(true); // 复位为 idle 空输入禁用（发送语义）
    expect(sendBtn().title).toBe("发送");
    expect(sendBtn().getAttribute("aria-label")).toBe("发送");
    expect(sendBtn().classList.contains("running")).toBe(false);
    setRunState("streaming"); // 新轮停止钮重新可用
    expect(sendBtn().disabled).toBe(false);
    expect(sendBtn().title).toBe("停止");
    setRunState("idle");
  });

  it("双图标同槽：up 15px（idle）+ stop 12px（running，#77 手术覆写）+ display 切换 CSS 契约", () => {
    const svgs = sendBtn().querySelectorAll("svg");
    expect(svgs.length).toBe(2); // 同槽双 SVG 回归（#58 A-⑤ 死图标摘除面退役）
    const up = sendBtn().querySelector("svg.btn-send-icon-up")!;
    expect(up.getAttribute("width")).toBe("15");
    expect(up.getAttribute("aria-hidden")).toBe("true");
    expect(up.getAttribute("focusable")).toBe("false");
    const stopIcon = sendBtn().querySelector("svg.btn-send-icon-stop")!;
    expect(stopIcon.getAttribute("width")).toBe("12"); // Issue #77 字面规格（模板 15px 覆写）
    expect(stopIcon.getAttribute("height")).toBe("12");
    expect(stopIcon.getAttribute("aria-hidden")).toBe("true");
    const rect = stopIcon.querySelector("rect")!; // 停止图标：圆角方块 currentColor
    expect(rect.getAttribute("width")).toBe("7");
    expect(rect.getAttribute("height")).toBe("7");
    expect(rect.getAttribute("rx")).toBe("2");
    expect(rect.getAttribute("fill")).toBe("currentColor");
    // 显隐切换（同格叠放 grid-area 1/1，display 二选一；.running 单源）
    const css = read("webview/styles/styles.css");
    expect(cssRule(css, "#btn-send .btn-send-icon-stop")).toMatch(/display:\s*none/);
    expect(cssRule(css, "#btn-send.running .btn-send-icon-stop")).not.toBe("");
    expect(cssRule(css, "#btn-send.running .btn-send-icon-up")).toMatch(/display:\s*none/);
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

  it("A-⑤→#77 running 空输入：停止恒态恒显（空隐藏面退役），disabled 仅停止在途；idle 回空禁用", () => {
    setRunState("streaming");
    typeText("");
    expect(sendBtn().hidden).toBe(false); // 停止恒态：空输入不隐藏（点击 abort 通道保持可达）
    expect(sendBtn().disabled).toBe(false); // 仅停止在途禁用（在途 = 点击后）
    typeText("x");
    expect(sendBtn().disabled).toBe(false); // 打字不改变停止可用性
    setRunState("idle");
    typeText("");
    expect(sendBtn().disabled).toBe(true); // idle 空输入回禁用（发送语义，#48 口径）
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

describe("Issue #48 ③ textarea 自动增高接线（【#117 重锚】静止高度地板模型：JS 测内容高 max(内容, 静止高)，收口在 JS clamp——CSS min/max 随上限单源迁 JS 退役）", () => {
  it("【#117 重锚】input 事件驱动 height = clamp(max(scrollHeight, 静止高))；清空/发送后复位静止高（boot 高自参照锚——jsdom 无布局口径下地板值环境确定）", () => {
    setRunState("idle");
    // boot 归一锚：模块载入即一行基线（模板 rows=2 初值已归一；#D-10 jsdom 无布局——地板值 =
    // computed 兜底链落点，以 boot 高自参照锚定，不与实现常量耦合）
    const bootHeight = inputEl().style.height;
    expect(bootHeight, "boot 归一应为显式 px 地板").toMatch(/^\d+(\.\d+)?px$/);
    // jsdom scrollHeight 恒 0（无布局引擎）——实例级 mock 注入内容高度（#D-10 口径声明）
    Object.defineProperty(inputEl(), "scrollHeight", { value: 120, configurable: true });
    typeText("多行内容");
    expect(inputEl().style.height).toBe("120px"); // 内容 120 > 静止地板 → 随内容增高（#48 语义保持）
    Object.defineProperty(inputEl(), "scrollHeight", { value: 0, configurable: true });
    typeText("更高内容");
    expect(inputEl().style.height).toBe(bootHeight); // 内容 0（jsdom 基线）→ 回静止高地板（#117：默认一行）
    Object.defineProperty(inputEl(), "scrollHeight", { value: 90, configurable: true });
    typeText("再增高");
    expect(inputEl().style.height).toBe("90px");
    // 发送后清空 → autoGrow 复位（scrollHeight 0 → 静止高地板）
    Object.defineProperty(inputEl(), "scrollHeight", { value: 0, configurable: true });
    sendBtn().click();
    expect(inputEl().value).toBe("");
    expect(inputEl().style.height).toBe(bootHeight);
  });
});

// ---------- ④ CSS 契约（静态源断言；jsdom 无布局引擎，#D-10 / messages-visual ⑤ 同口径） ----------

describe("Issue #48 ④ CSS 契约：主操作钮现代化", () => {
  const css = read("webview/styles/styles.css");

  it("A-⑤/#74 发送钮：【批 P11/#206 重锚（翻案 #186）】盘形态恢复：24×24 + 50% 盘圆 + fg 底/bg 图标（单色反转盘）", () => {
    const rule = cssRule(css, "#btn-send");
    expect(rule).not.toBe("");
    expect(rule).toMatch(/width:\s*var\(--sd-ctl-h-sm\)/); // 【批 M4/#161 重锚】24px 字面 → 小钮派生档 --sd-ctl-h-sm（round(13px × 1.85) = 24px 零漂移）
    expect(rule).toMatch(/height:\s*var\(--sd-ctl-h-sm\)/);
    expect(rule).toMatch(/border-radius:\s*50%/); // 【批 P11/#206】盘圆（#186 值域随 #206 翻案扩容）
    expect(rule).toMatch(/display:\s*grid/); // 双图标同格叠放机制（双态切换载体保持）
    // 【批 P11/#206 重锚】#74 反转盘恢复：idle = fg 底 + bg 图标（Issue 方案 1 字面）。
    // 盘层 ::before 机制不回潮（主规则直接承载——去注释可执行规则域零命中）。
    expect(rule).toMatch(/background:\s*var\(--sd-fg\)/);
    expect(rule).toMatch(/color:\s*var\(--sd-bg\)/);
    const execCss = css.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(execCss).not.toMatch(/#btn-send::before\s*\{/); // ::before 盘层机制不回潮（回退即红）
    expect(execCss).not.toMatch(/var\(--sd-disc-(bg|fg)\)/); // --sd-disc-* token 消费归零（退役镄保持）
    // token 收敛回归锚：组件规则零裸 --vscode-*（去 token 定义变异的独立红点，同锚 message ⑤ 口径）
    expect(cssRule(css, "#btn-send")).not.toMatch(/--vscode-/);
  });

  it("#74 三态【批 P11/#206 重锚】：hover/pressed 反转盘 fg↔bg mix 阶梯（#68 同档语义——透明 fill 在实底盘面不可见）+ disabled 幽灵态（透明底 + muted 图标）", () => {
    expect(cssRule(css, "#btn-send:not(:disabled):hover")).toMatch(
      /background:\s*color-mix\(in srgb,\s*var\(--sd-fg\) 88%,\s*var\(--sd-bg\)\)/,
    );
    expect(cssRule(css, "#btn-send:not(:disabled):active")).toMatch(
      /background:\s*color-mix\(in srgb,\s*var\(--sd-fg\) 78%,\s*var\(--sd-bg\)\)/,
    );
    const disabled = cssRule(css, "#btn-send:disabled");
    expect(disabled).toMatch(/background:\s*transparent/); // 幽灵态（盘消隐）
    expect(disabled).toMatch(/color:\s*var\(--sd-fg-muted\)/); // 图标 muted
    // 弃 accent 面：accent/accent-hover 引用清零（#48 实底圆形退役）
    for (const sel of ["#btn-send", "#btn-send:disabled"]) {
      expect(cssRule(css, sel)).not.toMatch(/--sd-accent/);
    }
  });

  it("Issue #77 同槽双图标回归（死图标摘除面退役）：双 SVG 同格静态叠放；crossfade 零回归（#58 口径维持）", () => {
    const svgRule = cssRule(css, "#btn-send svg");
    expect(svgRule).toMatch(/grid-area:\s*1\s*\/\s*1/);
    expect(svgRule).not.toMatch(/transition:/); // crossfade 零回归（display 二选一切换，无渐变面）
    // #48 死键名与旧同槽呼吸退役面维持：btn-send-pulse/#btn-send.running 旧交叉域不复活
    // （#77 的 .running 域为同槽双态单源，与旧 crossfade 域零继承）。
    expect(css).not.toContain("@keyframes btn-send-pulse");
    expect(css).not.toMatch(/#btn-send\.running\s+\.btn-send-icon-(up|stop)\s*\{[^}]*transition/);
  });

  it("Issue #77 停止态【#186 重锚】盘层退役：#btn-send.running 图标 error 红（无盘）+ hover/pressed 单色阶梯 + 在途 disabled 压暗 45%", () => {
    // 独立 #btn-stop 规则域整体退役（负锚；去注释规则域——退役注记中的提及不计）
    const cssExec = css.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css.match(/#btn-stop\s*\{/g) ?? []).toHaveLength(0);
    expect(cssExec).not.toContain(".input-shell.stop-active");
    expect(cssExec).not.toContain("data-stop-alignment");
    // 【批 P11/#206 重锚】停止态 = 红盘 --sd-error 派生底 + 白色停止图标（--sd-error-on）。
    expect(cssRule(css, "#btn-send.running")).toMatch(
      /background:\s*color-mix\(in srgb,\s*var\(--sd-error\) 86%,\s*var\(--sd-bg\)\)/,
    );
    expect(cssRule(css, "#btn-send.running")).toMatch(/color:\s*var\(--sd-error-on\)/);
    // hover/pressed error 阶梯（与 idle 盘面对称——fg↔bg mix 同档语义）
    expect(cssRule(css, "#btn-send.running:not(:disabled):hover")).toMatch(
      /background:\s*color-mix\(in srgb,\s*var\(--sd-error\) 96%,\s*var\(--sd-bg\)\)/,
    );
    expect(cssRule(css, "#btn-send.running:not(:disabled):active")).toMatch(
      /background:\s*var\(--sd-error\)/,
    );
    // 在途 disabled：45% 压暗（A-⑤ 停止钮在途口径迁移）保持
    const inflight = cssRule(css, "#btn-send.running:disabled");
    expect(inflight).toMatch(/opacity:\s*0\.45/);
    // 盘层规则域全灭（去注释可执行域——#186 退役镄）
    expect(cssExec).not.toMatch(/#btn-send\.(running)?(::before|:disabled::before|\.running::before)/);
  });

  it("Issue #77 呼吸迁移【批 P11/#206 重锚】：白点呼吸灯 btn-send-dot-breathe（盘内停止图标——红盘静止；disabled 停止呼吸）+ 门控（1.6s 收敛 token + reduce 正向包裹）", () => {
    expect(cssRule(css, "#btn-send.running:not(:disabled) .btn-send-icon-stop")).toMatch(
      /animation:\s*btn-send-dot-breathe var\(--sd-motion-breathe-cycle\)/,
    );
    expect(css).toContain("--sd-motion-breathe-cycle: 1.6s"); // token 零漂移锚（#71 值收敛）
    expect(css).toContain("@keyframes btn-send-dot-breathe"); // 【批 P11/#206】白点键名（全钮 pulse 键名退役）
    // 门控 = no-preference 正向包裹缺位（#157 方案 1）；独立钮降级块随退役保持清零
    expect(css.match(/@media \(prefers-reduced-motion: reduce\)/g) ?? []).toHaveLength(0);
    expect(css.match(/#btn-stop\s*\{/g) ?? []).toHaveLength(0);
  });

  it("Issue #77 防遮挡机制全套退役：data-stop-alignment/stop-gutter 34px/让位三魔法数零残留（壳内零操作钮）", () => {
    const cssExec = css.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(cssExec).not.toContain("data-stop-alignment");
    expect(cssRule(css, ".input-shell.stop-active #input")).toBe(""); // stop-gutter 规则体退役
    expect(cssExec).not.toMatch(/padding-right:\s*34px/);
    // 三处让位魔法数零残留（#74 验收判据随 #77 扩展：右缘让位 34 同灭）
    expect(css).not.toMatch(/right:\s*46px/);
    expect(css).not.toMatch(/margin-right:\s*38px/);
    expect(css).not.toMatch(/padding-right:\s*44px/);
    expect(css).not.toContain("#btn-send:not([hidden]) + #btn-stop");
  });
});

describe("Issue #48 ④ CSS 契约：输入壳 / textarea / chip / 溢出守卫", () => {
  const css = read("webview/styles/styles.css");

  it(".input-shell：【批 P11/#205 重锚】卡面语系：圆角 14px（--sd-radius-card 新档）+ 无边框（透明描边槽）+ 气泡同族底色 + 柔影 + 密度字面内距", () => {
    const rule = cssRule(css, ".input-shell");
    expect(rule).toMatch(/border-radius:\s*var\(--sd-radius-card\)/); // 【批 P11/#205】lg 8px → card 14px 档
    expect(rule).toMatch(/border:\s*1px solid transparent/); // 无边框（盒尺寸稳定槽）
    expect(rule).toMatch(/background:\s*var\(--sd-card-surface\)/); // 气泡同族派生
    expect(rule).toMatch(/box-shadow:\s*var\(--sd-card-shadow\)/);
  });

  it("【#117 重锚】#input：一行基线 min-height 推导式（1.4 行高 + 8px 内距字面——脚本未跑前兜底）+ max-height: none（CSS 上限随拖拽调高退役——上限单源迁 JS）+ overflow-y:auto 内滚保持 + 去 resize 把手", () => {
    const rule = cssRule(css, "#input");
    expect(rule).toMatch(/resize:\s*none/);
    expect(rule).toMatch(/min-height:\s*calc\(var\(--sd-leading-ui\) \* 1em \+ 8px\)/); // 【#117】一行基线（44px 两行基线退役）
    expect(rule).not.toMatch(/min-height:\s*44px/); // 旧两行基线退役锄（回退即红）
    expect(rule).toMatch(/max-height:\s*none/); // 【#117】CSS 上限退役（拖拽高与 176px 截顶冲突——上限单源 JS inputMaxHeightPx）
    expect(rule).not.toMatch(/max-height:\s*176px/); // 旧上限退役锄（回退即红）
    expect(rule).toMatch(/overflow-y:\s*auto/); // 内滚语义保持（内容超当前高即滚，拖高即释放）
  });

  it("chip 细描边形态【批 P11/#205 重锚】：.steer-chip 999px 胶囊全圆回潮 + 透明底 + 1px border-subtle + hover + inline-flex 触发钮排布（Issue #85 载体替换）；hidden 语义经 #82 全局守卫保持", () => {
    const rule = cssRule(css, ".steer-chip");
    // 【批 P11/#205 重锚】统一胶囊全圆 999px 回潮（#186 形状统一随 #205 翻案——工具条控件口径）；
    // chip 实底 --sd-chip-bg → 透明底 + 1px --sd-border-subtle 细描边维持识别（人类确认口径保持）。
    expect(rule).toMatch(/border-radius:\s*999px/);
    expect(rule).toMatch(/background:\s*transparent/);
    expect(rule).toMatch(/border:\s*1px solid var\(--sd-border-subtle\)/);
    // 【Issue #85 重锄归因】原「零 display 覆盖」断言随载体替换失效：button 触发钮需
    // display:inline-flex（label/caret 行向排布）；hidden 语义由 #82 全局守卫承接
    // （[hidden]{display:none!important}——作者域 UA display 覆盖面的制度化解，hidden-guard.test.ts 锚），
    // 断言语义重锄非放宽：display 锚由「无」改「inline-flex」+ 守卫规则在位双锄。
    expect(rule).toMatch(/display:\s*inline-flex/);
    expect(css).toMatch(/\[hidden\]\s*\{\s*display:\s*none\s*!important;\s*\}/);
    const hover = cssRule(css, ".steer-chip:hover");
    // Issue #68 ①色彩重量级：hover 底重色引用 --sd-surface-hover → 派生层 --sd-hover-fill（只换值不换结构）
    expect(hover).toMatch(/background:\s*var\(--sd-hover-fill\)/);
  });

  it("model-selector 胶囊全圆回潮【批 P11/#205 重锚】+ 弹性上限（max-width 60% + min-width 0 收缩面，名称段 ellipsis）", () => {
    const rule = cssRule(css, ".model-selector");
    // 【批 P11/#205 重锚】统一胶囊全圆 999px 回潮（#186 形状统一随 #205 翻案——工具条控件口径）。
    expect(rule).toMatch(/border-radius:\s*999px/);
    expect(rule).toMatch(/max-width:\s*60%/);
    expect(rule).toMatch(/min-width:\s*0/);
    const name = cssRule(css, "#model-selector-name");
    expect(name).toMatch(/overflow:\s*hidden/);
    expect(name).toMatch(/text-overflow:\s*ellipsis/);
    expect(name).toMatch(/min-width:\s*0/);
  });

  it("溢出守卫 →【#109 重锚】零文本占宽收口：.usage-line 零收缩面（flex-shrink:0，恒 28px 圆环——文本守卫无对象退役）", () => {
    const rule = cssRule(css, ".usage-line");
    expect(rule).toMatch(/flex-shrink:\s*0/); // 【#109 重锚】圆环恒 28px（窄面板净收益——验收 4）
    expect(rule).not.toMatch(/overflow:\s*hidden/); // 【#109 重锚】原 ellipsis 守卫随常驻文本退役无对象
    expect(rule).not.toMatch(/text-overflow:\s*ellipsis/);
    expect(rule).not.toMatch(/min-width:\s*0/);
  });
});

// ---------- ⑤ 头部钮收敛（Issue #73 / TASK-046：#btn-history 退役 + ＋/⚙ SVG 化 + 图标钮规格） ----------
// 同挂载口径（getHtml 真实模板 + 冻结入口直载）：头部钮在宿主模板写域（chatPanel getHtml，
// 与 #btn-stop 的 webview 手术创建写域互补）——结构/aria/零 emoji 字面在挂载面断言，
// 图标几何与 CSS 图标钮规格在静态源面断言（jsdom 无布局引擎，#D-10 同口径）。

describe("Issue #73 头部钮收敛：结构 + 通道 + 图标钮规格", () => {
  it("头部钮结构：三钮（会话/新建/设置）+ #btn-history 退役（DOM 零存在）+ 去文字性（单 SVG 无字面）", () => {
    const actions = document.querySelector(".header-actions")!;
    const buttons = [...actions.querySelectorAll("button")];
    // 【批 P13/#208 重锚】三钮 → 两钮：☰ 随入口迁会话名称触发器退役；会话导航承载 = #session-trigger：
    // 会话钮徽标点 span 非文字载体（textContent 仍空——去文字性口径不破）。
    expect(buttons.map((b) => b.id)).toEqual(["btn-new", "btn-settings"]); // 【批 P13/#208 重锚】☰ #btn-sessions 随入口迁会话名称触发器退役（Issue 208）
    expect(document.getElementById("btn-history")).toBeNull();
    // 图标钮口径（FR-CHAT-10③ 同源）：每钮恰一 SVG + 零文字字面（去字符钮 emoji/字符残留）
    for (const btn of buttons) {
      expect(btn.querySelectorAll("svg").length).toBe(1);
      expect(btn.textContent?.trim()).toBe("");
    }
    // aria 承载语义（图标无文字 → 读屏语义走 aria-label）；会话列表语义随入口迁 #session-trigger（批 P13）
    expect(buttons[0].getAttribute("aria-label")).toBe("新建会话");
    expect(buttons[1].getAttribute("aria-label")).toBe("设置");
    const trigger = document.getElementById("session-trigger")!;
    expect(trigger.getAttribute("aria-label")).toBe("会话列表"); // 触发器基线（徽标计数联动面见 session-header-dropdown）
  });

  it("两钮 SVG 规格：16 视框 + 13×13 渲染 + currentColor 描边 + 零 emoji 字面（＋/⚙/🕘 全清）", () => {
    const svgOf = (id: string): SVGSVGElement =>
      document.getElementById(id)!.querySelector("svg") as SVGSVGElement;
    for (const id of ["btn-new", "btn-settings"]) {
      const svg = svgOf(id);
      expect(svg.getAttribute("viewBox")).toBe("0 0 16 16");
      expect(svg.getAttribute("width")).toBe("13");
      expect(svg.getAttribute("height")).toBe("13");
      expect(svg.getAttribute("aria-hidden")).toBe("true");
      expect(svg.getAttribute("focusable")).toBe("false");
      for (const shape of [...svg.querySelectorAll("path, circle")]) {
        expect(shape.getAttribute("stroke")).toBe("currentColor");
      }
    }
    // ＋ 加号线条：十字双段 + 圆端点（stroke-linecap=round；无 fill 面）
    const plus = svgOf("btn-new").querySelector("path")!;
    expect(plus.getAttribute("stroke-linecap")).toBe("round");
    expect(plus.getAttribute("fill")).toBe("none");
    // ⚙ 齿轮：Lucide 齿形（外齿 path + 内孔 circle）
    const gearSvg = svgOf("btn-settings");
    expect(gearSvg.querySelectorAll("path").length).toBe(1);
    expect(gearSvg.querySelector("circle")).not.toBeNull();
    // emoji 字面清零（Issue #47 视觉契约向头部覆盖：主题自适应单色，字符钮退役）
    const actions = document.querySelector(".header-actions")!;
    expect(actions.textContent).not.toContain("＋");
    expect(actions.textContent).not.toContain("⚙");
    expect(actions.textContent).not.toContain("🕘");
    expect(read("src/panel/chatPanel.ts")).not.toContain("🕘");
  });

  it("点击行为不变：新建发 new_session、设置切内置设置屏路由（既有语义零触碰）", () => {
    sent.length = 0;
    (document.getElementById("btn-new") as HTMLButtonElement).click();
    expect(sent).toContainEqual({ kind: "new_session" });
    (document.getElementById("btn-settings") as HTMLButtonElement).click();
    expect(document.getElementById("settings-screen")!.hidden).toBe(false);
    (document.getElementById("btn-settings") as HTMLButtonElement).click(); // 再点切回聊天（#59 切换语义）
    expect(document.getElementById("settings-screen")!.hidden).toBe(true);
  });

  it("CSS 图标钮规格：28×28 命中区 + grid 居中 + --sd-radius-sm + hover --sd-hover-fill + 交互族过渡（#68/#71 同源；【#119 重锚】选择器后代 → 子组合器收窄——合并块成员零变动）", () => {
    const headerCss = read("webview/styles/styles.css");
    const rule = cssRule(headerCss, ".header-actions > button");
    // 【批 M4/#161 重锚】28×28 字面 → 字号派生档 --sd-ctl-h（round(13px × 2.15) = 28px 零漂移）
    expect(rule).toMatch(/width:\s*var\(--sd-ctl-h\)/);
    expect(rule).toMatch(/height:\s*var\(--sd-ctl-h\)/);
    expect(rule).toMatch(/display:\s*grid/);
    expect(rule).toMatch(/place-items:\s*center/);
    expect(rule).toMatch(/border-radius:\s*var\(--sd-radius-sm\)/);
    expect(rule).toMatch(/padding:\s*0/);
    // 字符钮字面退役：font-size/padding 面收敛为图标钮几何（去 font-size 即去字符渲染基座）
    expect(rule).not.toMatch(/font-size/);
    expect(cssRule(headerCss, ".header-actions > button:hover")).toMatch(/background:\s*var\(--sd-hover-fill\)/);
    // 交互族过渡统一（#71 合并块成员零变动）：fast 档 fill/color 双属性
    expect(headerCss).toMatch(
      // 【批 M4/#157 重锚】交互族过渡合并块迁入 no-preference 正向包裹。
      /@media \(prefers-reduced-motion: no-preference\) \{\s*\n\s*\.header-actions button,\s*\n\s*\.att-chip,[\s\S]*?transition:\s*background-color var\(--sd-transition-fast\), color var\(--sd-transition-fast\)/,
    );
  });
});
