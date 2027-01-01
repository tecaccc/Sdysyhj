// Issue #78（TASK-051）模型富信息行单测：ModelSummary 协议扩容四字段（contextWindow/costInput/
// costOutput/inputs）→ 模型行三区结构（名/勾选标记、元信息 chip 组、provider 次行）+ chip 格式化
// （k/M 缩写 + 单价两位小数）+ 缺省静默不渲染 + 搜索域扩 inputs（image/vision/图片命中多模态）。
// 断言口径（Issue #78 验收 1~5）：
//   ① 行结构：.model-item-main（name + check）+ .model-item-chips（【批 O2/#179 重锚】desc 次行退役——reasoning 迁第 4 chip）；
//      勾选标记替换原「✓ 」文字前缀（标记样式类 + 主题色，aria-hidden）；
//   ② chip 渲染：128k（k/M 缩写）/$0.80/$2.00（两位小数）/图片图标（title 接受图片输入）；
//      含/不含可选字段两路径（缺省 chip 零渲染不占位）；
//   ③ 搜索域：搜 image/vision/图片 命中 inputs 含 image 的模型（filterModels 匹配域追加）；
//   ④ B-⑨ 回归：set_model 通道零改动 + 置顶分组/pinned 逻辑零改动（idle 路径重锚）；
//   ⑤ 源码锚：翻译层全量透传（chatPanel map 四字段条件携带）。
// 挂载口径：ChatPanel.getHtml 真实模板 → jsdom body → 冻结入口源码直载（webview-batch-b 同链路）。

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
// import.meta.url（file://）做字符串归一（先例 = composer-batch-a.test.ts 同口径）。
function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-model-rich-"));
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

const modelBtnEl = (): HTMLButtonElement => document.getElementById("model-selector") as HTMLButtonElement;
const modelMenuEl = (): HTMLElement => document.getElementById("model-menu") as HTMLElement;

function setRunState(state: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
}

function sendModels(models: unknown[]): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "models_list", models } }));
}

function sendConfig(pinnedModels?: string[]): void {
  window.dispatchEvent(
    new MessageEvent("message", {
      data: { kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", ...(pinnedModels !== undefined ? { pinnedModels } : {}) },
    })
  );
}

function sendModelInfo(model: string, thinkingLevel: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "model_info", model, thinkingLevel, sessionName: "s" } }));
}

function messageKinds(): string[] {
  return sent.map((m) => (m as { kind?: string }).kind ?? "");
}

/** 富信息 fixture：全字段模型 + 旧宿主四字段模型（可选字段缺省路径）。 */
const RICH_FULL = [
  {
    id: "sonnet",
    provider: "anthropic",
    name: "Claude Sonnet",
    reasoning: true,
    contextWindow: 200_000,
    costInput: 3,
    costOutput: 15,
    inputs: ["text", "image"],
  },
  {
    id: "flash",
    provider: "google",
    name: "Gemini Flash",
    reasoning: false,
    contextWindow: 1_000_000,
    costInput: 0.8,
    costOutput: 2,
    inputs: ["text", "image"],
  },
  { id: "mini", provider: "openai", name: "GPT Mini", reasoning: false }, // 旧宿主缺省路径
];

const chipTexts = (): string[] => [...modelMenuEl().querySelectorAll(".model-item-chip")].map((c) => c.textContent ?? "");
const items = (): HTMLElement[] => [...modelMenuEl().querySelectorAll(".model-item")] as HTMLElement[];

function openMenu(): void {
  setRunState("idle");
  if (!modelMenuEl().hidden) modelBtnEl().click(); // 关闭再开（防前置用例失败遗留开态）
  modelBtnEl().click();
}

describe("Issue #78 ①② 模型行三区结构 + 元信息 chip 渲染", () => {
  it("【批 P17/#216 重锚】主行结构（name 名称首段 + 勾选标记 + chip 组）+ desc 次行退役 + reasoning ④ chip", () => {
    sendModelInfo("anthropic/sonnet", "high"); // 当前模型锚（勾选标记）
    sendModels(RICH_FULL);
    openMenu();
    const first = items()[0];
    expect(first.className).toContain("model-item-current");
    // 主行结构：main > name + check + chips；desc 次行整行退役（#179——provider 组头已示）
    const main = first.querySelector(".model-item-main") as HTMLElement;
    expect(main).not.toBeNull();
    expect(main.querySelector(".model-item-name")?.textContent).toBe("Claude Sonnet"); // 【批 P17/#216 重锚】行主名 = 名称首段（name 优先）
    expect(main.querySelector(".model-item-chips")).not.toBeNull();
    expect(first.querySelector(".model-item-desc")).toBeNull(); // desc 次行退役（零节点不占位）
    // 可达性语义保全：行 aria-label 承完整 ref（AT 读全名——视觉聚焦与读屏全量不冲突）
    expect(first.getAttribute("aria-label")).toBe("anthropic/sonnet");
    expect(first.getAttribute("data-model-ref")).toBe("anthropic/sonnet"); // 内部匹配键零改动
    // reasoning 迁第 4 chip（仅 reasoning === true 渲染；sonnet true / flash false 两路径）
    const sonnetChips = [...first.querySelectorAll(".model-item-chip")] as HTMLElement[];
    expect(sonnetChips.map((c) => c.textContent).join("|")).toContain("推理");
    expect(first.querySelector(".model-item-chip-reasoning")).not.toBeNull();
    expect(items()[1].querySelector(".model-item-chip-reasoning")).toBeNull(); // flash reasoning=false 零渲染
    // 勾选标记：独立元素（替换原「✓ 」文字前缀——名称不再内嵌前缀）
    const check = main.querySelector(".model-item-check") as HTMLElement;
    expect(check.textContent).toBe("✓");
    expect(check.getAttribute("aria-hidden")).toBe("true");
    expect(main.querySelector(".model-item-name")?.textContent).not.toContain("✓");
    // 非当前模型零勾选元素
    const second = items()[1];
    expect(second.querySelector(".model-item-check")).toBeNull();
    document.body.click();
  });

  it("chip 格式化：128k 级 k/M 缩写 + $0.80/$2.00 两位小数单价对 + 图片图标 title", () => {
    sendModels(RICH_FULL);
    openMenu();
    const first = items()[0];
    const chips = [...first.querySelectorAll(".model-item-chip")] as HTMLElement[];
    const texts = chips.map((c) => c.textContent ?? "");
    // 上下文窗口 chip：k/M 缩写（200_000 → 200k；1_000_000 → 1M）
    expect(texts).toContain("200k");
    expect((items()[1].querySelectorAll(".model-item-chip")[0] as HTMLElement).textContent).toBe("1M");
    // 单价对 chip：两位小数（3/15 → $3.00/$15.00；0.8/2 → $0.80/$2.00 Issue 原文例值）
    expect(texts).toContain("$3.00/$15.00");
    expect([...items()[1].querySelectorAll(".model-item-chip")].map((c) => c.textContent)).toContain("$0.80/$2.00");
    // 图片图标 chip：title「接受图片输入」+ 内联 SVG（emoji 四罪口径零 emoji）
    const vision = chips.find((c) => c.classList.contains("model-item-chip-vision")) as HTMLElement;
    expect(vision).not.toBeNull();
    expect(vision.title).toBe("接受图片输入");
    expect(vision.querySelectorAll("svg").length).toBe(1);
    expect(vision.textContent?.trim()).toBe(""); // 纯图标零文字
    // 上下文 chip title 全量数字（缩写可达面）
    expect(chips[0].title).toContain("200,000");
    document.body.click();
  });

  it("缺省静默不渲染：旧宿主四字段模型零 chip 零占位（不杜撞不闪 0）", () => {
    sendModels(RICH_FULL);
    openMenu();
    const third = items()[2]; // mini：无 contextWindow/cost/inputs
    expect(third.querySelectorAll(".model-item-chip")).toHaveLength(0);
    expect(third.querySelector(".model-item-chips")).toBeNull(); // 零 chip 时组不挂
    document.body.click();
  });

  it("CSS 契约【#186 重锚】：chip 细描边形态（透明底 + 1px border-subtle）+ 勾选标记主题色（【批 O2/#179 重锚】desc 次行规则退役）", () => {
    const css = read("webview/styles/styles.css");
    const chipRule = (css.match(/\.model-item-chip\s*\{[^}]*\}/) ?? [""])[0];
    // 【Issue #186（批 P1）重锚】文字 chips 细描边形态：--sd-chip-bg 实底退役 → 透明底 +
    // 1px --sd-border-subtle 细描边（人类确认口径）；文字色 --sd-chip-fg 保持。
    expect(chipRule).toMatch(/background:\s*transparent/);
    expect(chipRule).toMatch(/color:\s*var\(--sd-chip-fg\)/);
    expect(chipRule).toMatch(/border:\s*1px solid var\(--sd-border-subtle\)/);
    expect(chipRule).toMatch(/font-size:\s*var\(--sd-font-xs\)/);
    expect((css.match(/\.model-item-check\s*\{[^}]*\}/) ?? [""])[0]).toMatch(/color:\s*var\(--sd-accent\)/);
    // 主行布局基座保持；desc 次行规则退役完备性（#179——选择器零命中即退役到位）
    expect((css.match(/\.model-item\s*\{[^}]*\}/) ?? [""])[0]).toMatch(/flex-wrap:\s*wrap/);
    expect((css.match(/\.model-item-desc\s*\{[^}]*\}/) ?? [""])[0]).toBe("");
  });
});

describe("Issue #78 ③ 搜索域扩 inputs（搜 image/vision/图片 命中多模态）", () => {
  it("搜「image」命中 inputs 含 image 的模型（mini 排除）", () => {
    sendModels(RICH_FULL);
    openMenu();
    const search = modelMenuEl().querySelector("#model-search") as HTMLInputElement;
    search.value = "image";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    const names = [...modelMenuEl().querySelectorAll(".model-item-name")].map((n) => n.textContent);
    expect(names).toHaveLength(2); // sonnet + flash（text 模态串命中 image 检索词）
    // 【批 P17/#216 重锚】行主名 = 名称首段（搜索域 inputs 模态零变化）
    expect(names).toContain("Claude Sonnet");
    expect(names).toContain("Gemini Flash");
    expect(names).not.toContain("GPT Mini");
    document.body.click();
  });

  it("搜「vision」/「图片」命中多模态（同义词检索域追加）；「text」命中全量（text 模态域）", () => {
    sendModels(RICH_FULL);
    openMenu();
    const search = modelMenuEl().querySelector("#model-search") as HTMLInputElement;
    search.value = "vision";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    expect(modelMenuEl().querySelectorAll(".model-item").length).toBe(2);
    search.value = "图片";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    expect(modelMenuEl().querySelectorAll(".model-item").length).toBe(2);
    search.value = "text";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    expect(modelMenuEl().querySelectorAll(".model-item").length).toBe(2); // 携 text 模态域的两条（mini 无 inputs 不入模态域）
    document.body.click();
  });
});

describe("Issue #78 ④ B-⑨ 回归（set_model 通道 + pin 置顶零改动）", () => {
  it("idle 点击行仍走既有 set_model 通道（零新增语义）+ 选择即关闭", () => {
    sendModels(RICH_FULL);
    openMenu();
    sent.length = 0;
    (items()[0] as HTMLElement).click();
    const setModel = sent.find((m) => (m as { kind?: string }).kind === "set_model") as { provider: string; modelId: string } | undefined;
    expect(setModel).toEqual({ kind: "set_model", provider: "anthropic", modelId: "sonnet" });
    expect(modelMenuEl().hidden).toBe(true);
  });

  it("置顶分组逻辑零改动（pinned 命中置顶 + 富信息行同构渲染）", () => {
    sendConfig(["google/flash"]);
    sendModels(RICH_FULL);
    openMenu();
    const labels = [...modelMenuEl().querySelectorAll(".model-group-label")].map((n) => n.textContent);
    // 【批 M1 重锚（#131）】「全部模型」平铺头退役 → provider 分组头（置顶 google/flash 外
    // 余项 anthropic/sonnet + openai/mini → 双组头，组间首次出现序）。
    expect(labels).toEqual(["置顶", "anthropic", "openai"]);
    expect([...modelMenuEl().querySelectorAll(".model-item-name")][0].textContent).toBe("Gemini Flash"); // 【批 P17/#216 重锚】主名 = 名称首段（置顶行同源）
    expect([...modelMenuEl().querySelectorAll(".model-item")][0].querySelectorAll(".model-item-chip").length).toBeGreaterThan(0); // 置顶行富信息同构
    document.body.click();
  });
});

describe("Issue #78 ⑤ 协议/翻译层源码锚", () => {
  it("ModelSummary 四可选字段 + chatPanel 翻译层全量透传（条件携带）", () => {
    const messages = read("src/panel/messages.ts");
    expect(messages).toMatch(/contextWindow\?: number/);
    expect(messages).toMatch(/costInput\?: number/);
    expect(messages).toMatch(/costOutput\?: number/);
    expect(messages).toMatch(/inputs\?: string\[\]/);
    const panelSrc = read("src/panel/chatPanel.ts");
    expect(panelSrc).toContain("...(typeof m.contextWindow === \"number\" ? { contextWindow: m.contextWindow } : {})");
    expect(panelSrc).toContain("...(typeof m.cost?.input === \"number\" ? { costInput: m.cost.input } : {})");
    expect(panelSrc).toContain("...(typeof m.cost?.output === \"number\" ? { costOutput: m.cost.output } : {})");
    expect(panelSrc).toContain("...(Array.isArray(m.input) ? { inputs: m.input } : {})");
  });

  it("协议演进纪律：HostToWebview/WebviewToHost 零新 union 成员（成员扩字段非新成员）", () => {
    const src = read("src/panel/messages.ts");
    const hostMembers = src.match(/export type HostToWebview[\s\S]*?export type WebviewToHost/)?.[0].match(/^\s+\| \{/gm)?.length ?? 0;
    const webviewMembers = src.match(/export type WebviewToHost[\s\S]*?export function isHostToWebview/)?.[0].match(/^\s+\| \{/gm)?.length ?? 0;
    expect(hostMembers).toBe(34); // config…file_list 28 +【批 P4（TASK-091 §0 协议扩容声明）】thinking_end 1（#194 思考结束提前定格——HostToWebview 流式事件族新成员；原 32 基线随授权扩容升 33） +【批 M1（TASK-074 §0）】model_pin_result 1 +【批 M2（TASK-075 §0）】set_model_failed 1（#135 乐观更新失败回滚回执）+【批 M5（TASK-079 §0）】image_ref 1（#171 图片暂存回发）+ prompt_suggestion 1（#172 ghost 建议回发）+【批 P8（TASK-096 §0 协议扩容声明）】session_activity 1（#201 非活动会话事件聚合快照——33 → 34；另全量成员扩字段 sessionId 非新成员，Issue #201 正文授权）
    expect(webviewMembers).toBe(30); // ready…run_shell 25 +【批 M1】set_model_pin 1（#132 行内 pin 往返）+【批 M3a】render_diagnostics 1（#144 渲染诊断上报——任务单 TASK-076 §0）+【批 M3b】open_workspace_file 1（#153 工作区路径链接点击——任务单 TASK-077 §0 协议扩容声明）+【批 M5（TASK-079 §0）】attach_image 1（#171 图片粘贴暂存）+ request_prompt_suggestion 1（#172 ghost 建议请求）；另 config 成员扩字段 5（caretStyle/caretBlinkSpeed/sendKeybinding/steerKeybinding/promptSuggestions）+ prompt 成员扩字段 1（imagePaths）——扩字段非新成员，与 #78 先例同口径；【批 P8（TASK-096）】全量成员扩字段 sessionId（#201 路由字段）——扩字段非新成员，成员数零变化
    // 【批 P8 重锚】#201 成员扩字段后 usage_info 单行形态转多行（正则容空白锚，语义零变化）
    expect(src).toMatch(/kind: "usage_info";\s+sessionId\?: string;\s+totalTokens: number \| null;\s+contextWindow: number \| null;\s+usage\?: UsageBreakdown;/);
  });
});
