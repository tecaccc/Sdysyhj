// TASK-071 批 I（UI 审计 P2 五连）webview 面单测——#120/#121/#122/#123/#124：
//   · U-12（#120）shell 变身「!」空命令态发送钮禁用：判据收窄与 sendShellCommand 派发
//     判据同源（! / !␣ → disabled；! cmd → enabled；搁置钮 A-⑦ 语义不动；running 停止恒态
//     不受 shell 空命令影响——恒可停止）。
//   · U-13（#121）follow-up 队列「已投递」条目 4 操作钮禁用 + 拒绝路径 toast 反馈：
//     sent 条目 ↑/↓/转steer/× 全 disabled；程序化 click（dispatchEvent 载体——jsdom
//     .click() 对 disabled 钮零派发，dispatchEvent 可穿透同型断言）→ toast 在场 + 零派发
//     + 队列不变；未投递条目四钮可用性零回退。
//   · U-14（#122）aria-valuetext 迁环本体：meter（.usage-ring）承载全量描述；按钮本体
//     valuetext 清零（ARIA 1.2 支持角色错位锄点——挂 button 复活即红）；空态双撤除。
//   · U-15（#123）模型钮 aria-label 双承载：模型名+thinking 双字段入 name（chatPanel 模板
//     次文本 aria-hidden 写域不可及——aria-label 双承载修向）；off/空 = 仅模型名。
//   · U-18（#124）shell 高亮覆盖层几何同步双路径补齐：字号热更（config → autoGrowInput）/
//     拖拽调高（pointerdown×move / dblclick 复位）× 变身在位 × 零键入 → overlay 几何即时
//     收敛（jsdom 无布局 → offsetHeight 实例 mock 承载布局值判据，#D-10 同口径退化面规避）。
// 挂载口径 = webview-batch-c.test.ts 同链路（getHtml 真实模板 + 冻结入口源码直载 +
//   acquireVsCodeApi stub 捕获 + MessageEvent 注入）。
// P-10 变异自证红点（/tmp 备份→变异→定向跑→还原，留痕 docs/tasks/TASK-071-batchI-uiaudit.md）：
//   变异 U12「去判据」= refreshSendEnabled 去 shellCommandEmpty → U-12 首用例红；
//   变异 U13a「去禁用」= mkBtn 去 btn.disabled = entry.sent → U-13 禁用面用例红；
//   变异 U13b「去守卫」= 三 handler 去 sent 守卫（回复静默 return）→ U-13 toast 用例红；
//   变异 U14「回迁按钮」= valuetext 回挂 usageEl → U-14 载体用例红（环 null + 钮非 null双面）；
//   变异 U15「去 label」= refreshHeader 去 modelBtn aria-label → U-15 用例红；
//   变异 U18「去同步」= 两路径去 syncShellOverlay 调用 → U-18 双路径用例红。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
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

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-uiaudit-batchI-"));
const sent: unknown[] = [];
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

const inputEl = (): HTMLTextAreaElement => document.getElementById("input") as HTMLTextAreaElement;
const sendBtn = (): HTMLButtonElement => document.getElementById("btn-send") as HTMLButtonElement;
const asideBtn = (): HTMLButtonElement => document.getElementById("btn-aside") as HTMLButtonElement;
const sendModeEl = (): HTMLButtonElement => document.getElementById("send-mode") as HTMLButtonElement;
const modelBtn = (): HTMLButtonElement => document.getElementById("model-selector") as HTMLButtonElement;
const modelThinkingEl = (): HTMLElement => document.getElementById("model-selector-thinking") as HTMLElement;
const usageEl = (): HTMLElement => document.getElementById("usage-line") as HTMLElement;
const ringEl = (): HTMLElement => usageEl().querySelector(".usage-ring") as unknown as HTMLElement;
const overlayEl = (): HTMLElement => document.getElementById("shell-overlay") as HTMLElement;
const resizerEl = (): HTMLElement => document.getElementById("input-resizer") as HTMLElement;
const queueRowEl = (): HTMLElement => document.getElementById("queue-row") as HTMLElement;
const errorsColEl = (): HTMLElement => document.getElementById("errors-col") as HTMLElement;

function typeText(text: string): void {
  inputEl().value = text;
  inputEl().dispatchEvent(new Event("input", { bubbles: true }));
}

function setRunState(state: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
}

function pressEnter(): void {
  inputEl().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
}

function sendModelInfo(model: string, thinkingLevel: string, sessionName = "会话"): void {
  window.dispatchEvent(
    new MessageEvent("message", { data: { kind: "model_info", model, thinkingLevel, sessionName } })
  );
}

function sendUsage(tokens: number | null, windowTokens: number | null): void {
  window.dispatchEvent(
    new MessageEvent("message", { data: { kind: "usage_info", totalTokens: tokens, contextWindow: windowTokens } })
  );
}

function dispatchConfig(fields: { fontSize?: number | null; monospaceFontSize?: number | null } = {}): void {
  window.dispatchEvent(
    new MessageEvent("message", {
      data: { kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", ...fields },
    })
  );
}

function prompts(): Array<{ kind: string; text: string; mode: string }> {
  return sent.filter((m): m is { kind: string; text: string; mode: string } => (m as { kind?: string }).kind === "prompt");
}

/** 程序化 click（dispatchEvent 载体——jsdom .click() 对 disabled 钮零派发，本载体可穿透
 *  disabled 断言守卫反馈面；真实浏览器 disabled 钮不激活，守卫为兜底面）。 */
function forceClick(el: HTMLElement): void {
  el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
}

/** 实例级布局值 mock（jsdom 无布局 → offsetHeight 恒 0；几何判据经实例覆写承载）。 */
function mockOffsetHeight(px: number): void {
  Object.defineProperty(inputEl(), "offsetHeight", { value: px, configurable: true });
}

/** 在场 toast 文本集（showToast 落 #errors-col；4s 自删计时器不等待）。 */
const toastTexts = (): string[] =>
  [...errorsColEl().querySelectorAll(".toast")].map((t) => t.textContent ?? "");

/** 用例间复位：toast 节点清场 + 输入面清空 + 状态回 idle。 */
afterEach(() => {
  for (const toast of [...errorsColEl().querySelectorAll(".toast")]) toast.remove();
  typeText("");
  setRunState("idle");
});

// ---------- U-12（#120）：shell 变身空命令态发送钮判据收窄 ----------

describe("U-12（#120）shell 变身空命令态：发送钮禁用 ⇔ 零派发（判据与派发同源）", () => {
  it("「!」与「!  」空命令态：发送钮 disabled（可点态 1 × 派发 0 的语义错位锄点）", () => {
    setRunState("idle");
    typeText("!");
    expect(sendBtn().disabled, "仅 ! 无命令 → 禁用").toBe(true);
    typeText("!  ");
    expect(sendBtn().disabled, "! + 空白 → 空命令同禁用").toBe(true);
    expect(sendBtn().getAttribute("aria-label")).toBe("发送");
  });

  it("「! cmd」有效命令态：发送钮 enabled（点击实发 run_shell——判据与派发一致）", () => {
    setRunState("idle");
    typeText("!ls -la");
    expect(sendBtn().disabled).toBe(false);
    sendBtn().click();
    const runShells = sent.filter((m) => (m as { kind?: string }).kind === "run_shell");
    expect(runShells).toHaveLength(1); // 钮亮 ⇔ 点击有实际派发
  });

  it("搁置钮 A-⑦ 语义不动：! 草稿仍可搁置（shell 判据只收发送钮，不并入 chip 面）", () => {
    setRunState("idle");
    typeText("!");
    expect(asideBtn().disabled).toBe(false); // 「!」非空正文 → 可搁置
  });

  it("running 态不受 shell 空命令影响：发送钮 = 停止恒态恒可用（恒可停止语义保持）", () => {
    setRunState("streaming");
    typeText("!");
    expect(sendBtn().disabled).toBe(false);
    expect(sendBtn().getAttribute("aria-label")).toBe("停止");
    setRunState("idle");
  });

  it("非 shell 空输入判据零回退：空文本/空 chip 仍 disabled（#92/#48 口径保持）", () => {
    setRunState("idle");
    typeText("");
    expect(sendBtn().disabled).toBe(true);
    typeText("普通消息");
    expect(sendBtn().disabled).toBe(false);
  });
});

// ---------- U-13（#121）：已投递条目操作钮禁用 + 拒绝 toast 反馈 ----------

describe("U-13（#121）follow-up 队列「已投递」条目：4 操作钮禁用 + 程序化拒绝路径 toast", () => {
  /** 造单个已投递条目（streaming 入列 → idle 收敛投递 → sent）。 */
  function makeSentEntry(text: string): void {
    sent.length = 0;
    setRunState("streaming");
    sendModeEl().value = "followUp";
    sendModeEl().dispatchEvent(new Event("change", { bubbles: true }));
    typeText(text);
    pressEnter();
    setRunState("idle"); // 正常收敛投递 → sent
    sent.length = 0;
  }

  it("sent 条目 4 操作钮全 disabled（恒全亮语义错位锄点）；「已投递」注记在位", () => {
    makeSentEntry("已投递条目甲");
    const item = queueRowEl().querySelector(".queue-item") as HTMLElement;
    expect(item.classList.contains("queue-item-sent")).toBe(true);
    for (const cls of ["queue-up", "queue-down", "queue-steer", "queue-remove"]) {
      const btn = item.querySelector(`.queue-btn.${cls}`) as HTMLButtonElement;
      expect(btn.disabled, `${cls} 应禁用`).toBe(true);
    }
    expect(item.querySelector(".queue-item-note")?.textContent).toBe("已投递");
    // 收尾清队列（sent 条目本地移除被拒 → session_reset 权威路径清场）
    window.dispatchEvent(new MessageEvent("message", { data: { kind: "session_reset", sessionId: "s", name: "n" } }));
  });

  it("程序化点转steer（穿透 disabled）：toast 反馈在场 + 零派发 + 条目保持（幂等拒绝非静默）", () => {
    makeSentEntry("已投递转steer条目");
    const item = queueRowEl().querySelector(".queue-item") as HTMLElement;
    forceClick(item.querySelector(".queue-btn.queue-steer") as HTMLButtonElement);
    expect(prompts()).toHaveLength(0); // 零派发（重发必双份 → 幂等拒绝保持）
    expect(queueRowEl().textContent).toContain("已投递转steer条目"); // 条目不被本地出列
    const toasts = toastTexts();
    expect(toasts.some((t) => t.includes("不可转 steer")), "toast 反馈（非静默 return）").toBe(true);
    window.dispatchEvent(new MessageEvent("message", { data: { kind: "session_reset", sessionId: "s", name: "n" } }));
  });

  it("程序化点 ↑/×（穿透 disabled）：toast 反馈 + 队列原样（本地数组零变更）", () => {
    makeSentEntry("已投递本地操作条目");
    const item = queueRowEl().querySelector(".queue-item") as HTMLElement;
    forceClick(item.querySelector(".queue-btn.queue-up") as HTMLButtonElement);
    forceClick(item.querySelector(".queue-btn.queue-remove") as HTMLButtonElement);
    expect(queueRowEl().textContent).toContain("已投递本地操作条目");
    expect(toastTexts().length).toBeGreaterThan(0);
    window.dispatchEvent(new MessageEvent("message", { data: { kind: "session_reset", sessionId: "s", name: "n" } }));
  });

  it("未投递条目四钮可用性零回退（enabled + 转 steer 实发 + 移除实删）", () => {
    sent.length = 0;
    setRunState("streaming");
    sendModeEl().value = "followUp";
    sendModeEl().dispatchEvent(new Event("change", { bubbles: true }));
    typeText("未投递条目");
    pressEnter();
    const item = queueRowEl().querySelector(".queue-item") as HTMLElement;
    for (const cls of ["queue-up", "queue-down", "queue-steer", "queue-remove"]) {
      expect((item.querySelector(`.queue-btn.${cls}`) as HTMLButtonElement).disabled, `${cls} 未投递态可用`).toBe(false);
    }
    (item.querySelector(".queue-btn.queue-steer") as HTMLButtonElement).click();
    expect(prompts()).toMatchObject([{ kind: "prompt", text: "未投递条目", mode: "steer" }]); // 【批 P8 重锚】#201 动作消息附路由字段 sessionId（session_reset 后）——toEqual→toMatchObject 容差，载荷语义零变化
    expect(queueRowEl().hidden).toBe(true); // 单发出列
    setRunState("idle");
  });

  it("CSS 契约：.queue-btn:disabled cursor:default + hover 反馈停供（:not(:disabled) 守卫）", () => {
    const css = read("webview/styles/styles.css");
    const disabledRule = (css.match(/\.queue-btn:disabled\s*\{[^}]*\}/) ?? [""])[0];
    expect(disabledRule).not.toBe("");
    expect(disabledRule).toMatch(/cursor:\s*default/);
    expect(css).toMatch(/\.queue-btn:not\(:disabled\):hover/);
    expect(css).toMatch(/\.queue-btn\.queue-remove:not\(:disabled\):hover/);
    // 源锚（剥注释口径）：禁用判据在 mkBtn 可执行源在位【批 M5 重锚】队列/草稿域搬迁
    // webview/main/composerQueueDraft.ts（TASK-079 §0——R-65 阈值守卫线下治理）
    const queueDomainExec = execSource("webview/main/composerQueueDraft.ts");
    expect(queueDomainExec).toContain("btn.disabled = entry.sent;");
  });
});

// ---------- U-14（#122）：aria-valuetext 迁环本体（meter ∈ 支持角色） ----------

describe("U-14（#122）aria-valuetext 挂 role=meter 环本体；按钮本体清零（支持角色错位锄点）", () => {
  it("常规用量：全量描述挂 .usage-ring（meter 载体）+ valuenow 同载体；按钮 valuetext 为 null", () => {
    sendUsage(45_000, 200_000);
    const ring = ringEl();
    expect(ring.getAttribute("role")).toBe("meter");
    expect(ring.getAttribute("aria-valuenow")).toBe("23");
    expect(ring.getAttribute("aria-valuetext")).toContain("45k / 200k (23%)");
    expect(ring.getAttribute("aria-valuetext")).toContain("剩 155k");
    // 错位锄点：ARIA 1.2 aria-valuetext 支持角色不含 button——挂钮复活即红
    expect(usageEl().getAttribute("aria-valuetext")).toBeNull();
  });

  it("空态：环 valuetext/valuenow 双撤除（不闪 0 不杜撰）；按钮 valuetext 保持 null", () => {
    sendUsage(null, 200_000);
    expect(ringEl().getAttribute("aria-valuetext")).toBeNull();
    expect(ringEl().getAttribute("aria-valuenow")).toBeNull();
    expect(usageEl().getAttribute("aria-valuetext")).toBeNull();
    sendUsage(45_000, null);
    expect(ringEl().getAttribute("aria-valuetext")).toBeNull();
    expect(usageEl().getAttribute("aria-valuetext")).toBeNull();
  });

  it("按钮交互面零回退：role=button + aria-expanded + title 聚合保持（#79/#98 面不动）", () => {
    sendUsage(45_000, 200_000);
    expect(usageEl().getAttribute("role")).toBe("button");
    expect(usageEl().getAttribute("aria-expanded")).toBe("false");
    expect(usageEl().title).toContain("45,000");
  });
});

// ---------- U-15（#123）：模型钮 aria-label 双承载 ----------

describe("U-15（#123）模型钮 aria-label 双承载：模型名 + thinking 双字段入 AT name", () => {
  it("model_info → aria-label 含模型名与 thinking 等级（aria-hidden 次文本的字段补偿面）", () => {
    sendModelInfo("anthropic/sonnet", "high");
    expect(modelBtn().getAttribute("aria-label")).toBe("当前模型：anthropic/sonnet · thinking high");
    sendModelInfo("openai/gpt-5", "medium");
    expect(modelBtn().getAttribute("aria-label")).toBe("当前模型：openai/gpt-5 · thinking medium");
  });

  it("off/空 thinking → aria-label 仅模型名（不杜撰 off 字面）；次文本空占位保持", () => {
    sendModelInfo("mock/small", "off");
    expect(modelBtn().getAttribute("aria-label")).toBe("当前模型：mock/small");
    expect(modelThinkingEl().textContent).toBe("");
    sendModelInfo("mock/small", "");
    expect(modelBtn().getAttribute("aria-label")).toBe("当前模型：mock/small");
  });

  it("模型未设置 → aria-label 占位语义与可见名同源（(未设置模型)）；可见次文本面不动", () => {
    sendModelInfo("", "high");
    expect(modelBtn().getAttribute("aria-label")).toBe("当前模型：(未设置模型) · thinking high");
    expect(modelThinkingEl().textContent).toBe("· high"); // 可见面保持（#81 交付面零回退）
  });
});

// ---------- U-18（#124）：覆盖层几何同步双路径（字号热更 / 拖拽调高） ----------

describe("U-18（#124）shell 高亮覆盖层几何同步：字号热更与拖拽调高路径（零键入面）", () => {
  it("字号热更路径（config → autoGrowInput 重排）：变身在位 → overlay 高度即时收敛", () => {
    typeText("!echo hi");
    expect(overlayEl().hidden).toBe(false);
    expect(overlayEl().style.height).toBe("0px"); // jsdom 基线（无布局）
    mockOffsetHeight(91); // 布局值载体（真浏览器 = 重排后实测高）
    dispatchConfig({ fontSize: 15 });
    expect(overlayEl().style.height).toBe("91px"); // 同步即时（冻结旧值缺口锄点）
  });

  it("拖拽调高路径（pointerdown×move）：变身在位 → overlay 高度随拖拽即时收敛", () => {
    typeText("!ls");
    mockOffsetHeight(110);
    resizerEl().dispatchEvent(new MouseEvent("pointerdown", { clientY: 300, bubbles: true, cancelable: true }));
    window.dispatchEvent(new MouseEvent("pointermove", { clientY: 250, bubbles: true, cancelable: true }));
    window.dispatchEvent(new MouseEvent("pointerup", { clientY: 250, bubbles: true, cancelable: true }));
    expect(overlayEl().style.height).toBe("110px"); // 拖拽改高零键入 → 几何不冻结
  });

  it("双击复位路径（autoGrowInput 回一行基线）：变身在位 → overlay 高度同步", () => {
    typeText("!pwd");
    mockOffsetHeight(70);
    resizerEl().dispatchEvent(new MouseEvent("dblclick", { bubbles: true, cancelable: true }));
    expect(overlayEl().style.height).toBe("70px");
  });

  it("非变身态守卫：热更/拖拽不回灌覆盖层（退出变身 innerHTML 已清场 + hidden 保持）", () => {
    typeText("!x");
    typeText("普通文本"); // 退出变身
    expect(overlayEl().hidden).toBe(true);
    expect(overlayEl().innerHTML).toBe("");
    mockOffsetHeight(120);
    dispatchConfig({ fontSize: 16 });
    resizerEl().dispatchEvent(new MouseEvent("pointerdown", { clientY: 300, bubbles: true, cancelable: true }));
    window.dispatchEvent(new MouseEvent("pointermove", { clientY: 200, bubbles: true, cancelable: true }));
    window.dispatchEvent(new MouseEvent("pointerup", { clientY: 200, bubbles: true, cancelable: true }));
    expect(overlayEl().innerHTML).toBe(""); // 守卫在位：非 shell 态零回灌
    expect(overlayEl().style.height).not.toBe("120px"); // 几何零同步（冻结旧值而非新 mock 值）
  });

  it("源锚（剥注释口径）：三路径同步调用在可执行源在位（键入路径之外的同源单读）", () => {
    const mainExec = execSource("webview/main.ts");
    const syncGuards = mainExec.match(/if \(shellModeActive\(\)\) syncShellOverlay\(\);/g) ?? [];
    expect(syncGuards.length, "热更/拖拽/双击复位三守卫调用在位").toBe(3);
  });
});
