// Issue #59（TASK-036）webview 层单测——内置设置屏三面：
//   · 路由：⚙ 语义升级（本地路由内置屏，open_settings 仅进入时请求快照——不再跳转系统
//     设置）；聊天三列隐藏/恢复；Esc 与「← 返回聊天」同路返回；再点 ⚙ 切回。
//   · 设置项分组呈现：现有 sdysyhj.* 全部 7 键（4 分组）+ 类型面控件（enum select /
//     number input（minimum 同源）/ stringArray textarea / string input）+ 生效值回填
//     与来源徽标（工作区/全局/默认值；双轨原始值入 title）。
//   · 读写即时生效：change 即发 update_setting（默认工作区档——作用域路由规则② webview 面）；
//     settings_state 回推 → 控件值收敛 + 「已保存」反馈；reset_setting 删档入口；
//     规则③ webview 面：无工作区（workspaceScopeAvailable=false）→ 工作区钮禁用 +
//     锁定全局档 + 注记；错误镜像（设置路由在位时宿主 error 卡首行镜像屏内状态行）。
// 宿主路由/作用域落点/回读闭环在 test/unit/host-settings.test.ts（vscode-stub 双档配置仓）。
// R-48 教训锚定：交互行为判据 = 消息载荷（open_settings/request_settings/update_setting/
//   reset_setting objects）+ DOM 状态（hidden/aria-pressed/data-*/节点文本）双面；
//   CSS 契约静态断言（#D-10 口径：token 引用零裸色）。
// P-10 变异自证红点（/tmp 备份→变异→跑→还原，零仓库污染，留痕 docs/tasks/TASK-036-settings-screen.md）：
//   变异 1「去路由隐藏」= applySettingsRoute 不隐藏聊天三列 → 路由用例红；
//   变异 2「去默认工作区档」= postSettingUpdate 恒发 global → 作用域路由 webview 面用例红。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import type { SettingsItemState } from "../../src/panel/messages";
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

/** 提取全部同名选择器规则块合并文本（多块选择器断言面）。 */
function cssRules(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return (css.match(new RegExp(`${escaped}\\s*\\{[^}]*\\}`, "g")) ?? []).join("\n");
}

// ---------- 挂载：真实 getHtml 模板 + 冻结入口源码直载 ----------

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-webview-settings-"));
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
  // jsdom 无 scrollIntoView（showError 接线用；先例 = session-sidebar.test.ts 同款 polyfill）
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

const settingsScreenEl = (): HTMLElement => document.getElementById("settings-screen") as HTMLElement;
const messagesEl = (): HTMLElement => document.getElementById("messages") as HTMLElement;
const errorsEl = (): HTMLElement => document.getElementById("errors") as HTMLElement;
const inputAreaEl = (): HTMLElement => document.getElementById("input-area") as HTMLElement;
const statusEl = (): HTMLElement => document.getElementById("settings-screen")!.querySelector(".settings-status") as HTMLElement;
const scopeWorkspaceBtn = (): HTMLButtonElement => document.getElementById("settings-scope-workspace") as HTMLButtonElement;
const scopeGlobalBtn = (): HTMLButtonElement => document.getElementById("settings-scope-global") as HTMLButtonElement;

const row = (key: string): HTMLElement => document.querySelector(`[data-settings-key="${key}"]`) as HTMLElement;
const control = (key: string): HTMLSelectElement | HTMLInputElement | HTMLTextAreaElement =>
  row(key).querySelector(".settings-control") as HTMLSelectElement | HTMLInputElement | HTMLTextAreaElement;
const badge = (key: string): HTMLElement => row(key).querySelector(".settings-scope-badge") as HTMLElement;
const resetBtn = (key: string): HTMLButtonElement => row(key).querySelector(".settings-reset") as HTMLButtonElement;

/** 步进器输入域（number 行控件升级后值承载面）。 */
const stepperInput = (key: string): HTMLInputElement =>
  row(key).querySelector(".settings-stepper-input") as HTMLInputElement;
/** 分段钮（enum 行控件升级后取值面；data-value = 选项值）。 */
const segment = (key: string, value: string): HTMLElement =>
  row(key).querySelector(`.settings-segment[data-value="${value}"]`) as HTMLElement;

function clickSettingsBtn(): void {
  (document.getElementById("btn-settings") as HTMLButtonElement).click();
}

function pressEscape(): void {
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
}

function fireChange(el: HTMLSelectElement | HTMLInputElement | HTMLTextAreaElement): void {
  el.dispatchEvent(new Event("change", { bubbles: true }));
}

function messageKinds(): string[] {
  return sent.map((m) => (m as { kind?: string }).kind ?? "");
}

interface UpdatePayload {
  kind: string;
  key: string;
  value: unknown;
  scope: string;
}

const updatePayloads = (): UpdatePayload[] =>
  sent.filter((m): m is UpdatePayload => (m as { kind?: string }).kind === "update_setting");
const resetPayloads = (): Array<{ kind: string; key: string; scope: string }> =>
  sent.filter((m): m is { kind: string; key: string; scope: string } => (m as { kind?: string }).kind === "reset_setting");

/** 权威快照注入（宿主 settings_state 模拟）。 */
function dispatchState(items: SettingsItemState[], workspaceScopeAvailable = true): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "settings_state", items, workspaceScopeAvailable } }));
}

/** 三档形态快照（工作区覆盖/仅全局/全默认——规则①三面）+ 四类型面控件覆盖。 */
const STATE_ITEMS: SettingsItemState[] = [
  { key: "piRuntime", value: "bundled", effectiveScope: "workspace", globalValue: "path", workspaceValue: "bundled" },
  { key: "piPath", value: "/usr/bin/pi", effectiveScope: "global", globalValue: "/usr/bin/pi", workspaceValue: undefined },
  { key: "thinkingDefault", value: "", effectiveScope: "default", globalValue: undefined, workspaceValue: undefined },
  { key: "outputTailLines", value: 200, effectiveScope: "default", globalValue: undefined, workspaceValue: undefined },
  { key: "pasteBadgeThreshold", value: 15, effectiveScope: "default", globalValue: undefined, workspaceValue: undefined },
  { key: "pinnedModels", value: ["anthropic/claude-sonnet-4-5"], effectiveScope: "global", globalValue: ["anthropic/claude-sonnet-4-5"], workspaceValue: undefined },
  { key: "sendMode", value: "steer", effectiveScope: "default", globalValue: undefined, workspaceValue: undefined },
];

/** 用例间复位：返回聊天路由 + 作用域选择器归零（可用态重注入 + 显式选档回归缺省工作区档）+ 清空捕获。 */
function resetSettingsFixtures(): void {
  if (!settingsScreenEl().hidden) pressEscape();
  dispatchState(STATE_ITEMS, true); // 可用态重注入（上一用例的不可用锁定解除）
  if (scopeGlobalBtn().getAttribute("aria-pressed") === "true" && !scopeWorkspaceBtn().disabled) {
    scopeWorkspaceBtn().click(); // 显式选档复位 → 缺省工作区档
  }
  sent.length = 0;
}

// ---------- ① 路由（⚙ 语义升级 → 内置设置屏） ----------

describe("Issue #59 路由：⚙ 语义升级（内置设置屏替代跳转系统设置）", () => {
  it("⚙ 点击 → 设置屏在位 + 聊天三列隐藏 + open_settings + request_thinking_levels（#60 实拉建议面）", () => {
    resetSettingsFixtures();
    clickSettingsBtn();
    expect(settingsScreenEl().hidden).toBe(false);
    expect(messagesEl().hidden).toBe(true);
    expect(errorsEl().hidden).toBe(true);
    expect(inputAreaEl().hidden).toBe(true);
    expect(messageKinds()).toEqual(["open_settings", "request_thinking_levels"]);
  });

  it("Esc → 返回聊天（屏隐藏 + 三列恢复 + 零新消息）", () => {
    resetSettingsFixtures();
    clickSettingsBtn();
    pressEscape();
    expect(settingsScreenEl().hidden).toBe(true);
    expect(messagesEl().hidden).toBe(false);
    expect(inputAreaEl().hidden).toBe(false);
    sent.length = 0;
    expect(messageKinds()).toHaveLength(0);
  });

  it("「← 返回聊天」按钮同路返回（键鼠双入口）", () => {
    resetSettingsFixtures();
    clickSettingsBtn();
    (document.getElementById("settings-back") as HTMLButtonElement).click();
    expect(settingsScreenEl().hidden).toBe(true);
    expect(messagesEl().hidden).toBe(false);
  });

  it("再点 ⚙ → 切回聊天（切换语义）；重进再次请求快照与建议面", () => {
    resetSettingsFixtures();
    clickSettingsBtn();
    clickSettingsBtn();
    expect(settingsScreenEl().hidden).toBe(true);
    clickSettingsBtn();
    expect(settingsScreenEl().hidden).toBe(false);
    expect(messageKinds().filter((k) => k === "open_settings")).toHaveLength(2);
    expect(messageKinds().filter((k) => k === "request_thinking_levels")).toHaveLength(2);
  });

  it("「↻ 刷新」→ request_settings + request_thinking_levels（双轨重同步 + #60 建议面重拉）", () => {
    resetSettingsFixtures();
    clickSettingsBtn();
    (document.getElementById("settings-refresh") as HTMLButtonElement).click();
    expect(messageKinds()).toContain("request_settings");
    expect(messageKinds()).toContain("request_thinking_levels");
    expect(statusEl().textContent).toContain("读取中");
  });

  it("chatPanel 模板零改动（写域纪律）：设置屏节点全部 webview 层手术创建", () => {
    const template = read("src/panel/chatPanel.ts");
    expect(template).not.toContain('id="settings-screen"');
    expect(template).not.toContain('id="settings-scope-workspace"');
    expect(template).not.toContain('id="settings-back"');
    expect(template).not.toContain("settings-row");
  });
});

// ---------- ② 设置项分组呈现（UI 行面 7 键 + 类型面控件 + 徽标） ----------
// Issue #102 注记：package.json contributes 现为 8 键——第 8 键 rpcSessionOpTimeoutMs 为
// 高级宿主档豁免面（总调度裁决选项 A，具名常量见 host-settings.test.ts
// ADVANCED_HOST_ONLY_KEYS），不进内置设置屏；本屏键面 = contributes UI 行面。

describe("Issue #59 设置项分组呈现：UI 行面 12 键（6 分组；【Issue #106 重锚】字号两键 + 【批 M5 重锚】光标两键/ghost 开关入屏）", () => {
  it("settings_state 注入 → 5 分组标签在场 + 9 行齐备（键面 = package.json contributes UI 行面）", () => {
    resetSettingsFixtures();
    dispatchState(STATE_ITEMS);
    const groups = Array.from(document.querySelectorAll(".settings-group-label")).map((el) => el.textContent);
    // 【Issue #106 重锚】4 → 5 分组：「外观」插于「输入与输出」与「模型选择器」之间（字号两行）。
    // 【批 M5 重锚（TASK-079）】5 → 6 分组 + 9 → 12 键：#168 caretStyle/caretBlinkSpeed 两行入
    // 「外观」；#172 chat.promptSuggestions 一行新「对话」分组（插「外观」与「模型选择器」之间）。
    expect(groups).toEqual(["运行时", "会话与生成", "输入与输出", "外观", "对话", "模型选择器"]);
    const keys = Array.from(document.querySelectorAll("[data-settings-key]")).map((el) => (el as HTMLElement).dataset.settingsKey);
    expect(keys.sort()).toEqual(
      ["piRuntime", "piPath", "thinkingDefault", "outputTailLines", "pasteBadgeThreshold", "pinnedModels", "sendMode", "fontSize", "monospaceFontSize", "caretStyle", "caretBlinkSpeed", "chat.promptSuggestions"].sort()
    );
  });

  it("类型面控件（#60 形态）：enum → 分段组；number → 步进器（input[min] 同源）；piPath → 文本框+浏览钮；thinkingDefault → combobox(datalist)；stringArray → textarea", () => {
    resetSettingsFixtures();
    dispatchState(STATE_ITEMS);
    // enum → 分段按钮组（段钮短标签 + 选中段 aria-checked；选项集与 SETTINGS_FIELDS 同源）
    const piRuntimeSegs = Array.from(row("piRuntime").querySelectorAll(".settings-segment")) as HTMLElement[];
    expect(piRuntimeSegs).toHaveLength(3);
    expect(piRuntimeSegs.map((s) => s.dataset.value)).toEqual(["auto", "path", "bundled"]);
    expect(piRuntimeSegs[2].getAttribute("aria-checked")).toBe("true"); // 生效值 bundled 选中
    expect(piRuntimeSegs[2].textContent).toBe("bundled");
    // number → 步进器（−/＋ + 数值域；min 与 package.json minimum 同源）
    const tailWrap = row("outputTailLines").querySelector(".settings-stepper") as HTMLElement;
    expect(tailWrap).not.toBeNull();
    const tail = tailWrap.querySelector(".settings-stepper-input") as HTMLInputElement;
    expect(tail.type).toBe("number");
    expect(tail.min).toBe("10");
    expect(tail.value).toBe("200");
    expect((row("pasteBadgeThreshold").querySelector(".settings-stepper-input") as HTMLInputElement).min).toBe("0");
    // piPath → 文本框 + 「浏览…」钮
    const piPathInput = row("piPath").querySelector(".settings-path-input") as HTMLInputElement;
    expect(piPathInput.type).toBe("text");
    expect(piPathInput.value).toBe("/usr/bin/pi");
    const browse = row("piPath").querySelector(".settings-browse-btn") as HTMLButtonElement;
    expect(browse.textContent).toContain("浏览");
    // thinkingDefault → combobox（datalist 建议面接线）
    const thinking = control("thinkingDefault") as HTMLInputElement;
    expect(thinking.getAttribute("list")).toBe("thinking-levels-list");
    expect(document.getElementById("thinking-levels-list")).not.toBeNull();
    // stringArray → textarea（#59 原生形态保留）
    expect(control("pinnedModels").tagName).toBe("TEXTAREA");
    expect(control("pinnedModels").value).toBe("anthropic/claude-sonnet-4-5");
  });

  it("来源徽标：workspace → 「工作区」+ data-scope；global → 「全局」；default → 「默认值」+ 双轨原始值入 title", () => {
    resetSettingsFixtures();
    dispatchState(STATE_ITEMS);
    expect(badge("piRuntime").textContent).toBe("工作区");
    expect(badge("piRuntime").dataset.scope).toBe("workspace");
    expect(badge("piRuntime").title).toContain("path");
    expect(badge("piRuntime").title).toContain("bundled");
    expect(badge("piPath").textContent).toBe("全局");
    expect(badge("piPath").dataset.scope).toBe("global");
    expect(badge("sendMode").textContent).toBe("默认值");
    expect(badge("sendMode").dataset.scope).toBe("default");
    expect(badge("sendMode").title).toContain("（未设置）");
  });
});

// ---------- ③ 读写即时生效（写入通道 + 回读闭环 + 作用域路由 webview 面） ----------

describe("Issue #59 读写即时生效：change 即发 update_setting + 回推收敛", () => {
  it("作用域缺省（工作区可用）→ scope=workspace（规则② webview 面：屏级选择器缺省工作区档）", () => {
    resetSettingsFixtures();
    dispatchState(STATE_ITEMS);
    segment("piRuntime", "path").click();
    const payloads = updatePayloads();
    expect(payloads).toHaveLength(1);
    expect(payloads[0]).toMatchObject({ key: "piRuntime", value: "path", scope: "workspace" });
    expect(statusEl().textContent).toContain("保存中");
  });

  it("settings_state 回推 → 控件值收敛（回读生效值）+「已保存」反馈（写后闭环）", () => {
    resetSettingsFixtures();
    dispatchState(STATE_ITEMS);
    segment("piRuntime", "path").click();
    dispatchState(STATE_ITEMS.map((i) => (i.key === "piRuntime" ? { ...i, value: "path", effectiveScope: "workspace" as const, workspaceValue: "path" } : i)));
    expect(segment("piRuntime", "path").getAttribute("aria-checked")).toBe("true");
    expect(segment("piRuntime", "bundled").getAttribute("aria-checked")).toBe("false");
    expect(badge("piRuntime").textContent).toBe("工作区");
    expect(statusEl().textContent).toContain("已保存：sdysyhj.piRuntime");
    expect(statusEl().classList.contains("settings-status-error")).toBe(false);
  });

  it("显式选「全局」档 → 后续写入 scope=global（规则②显式目标优先）", () => {
    resetSettingsFixtures();
    dispatchState(STATE_ITEMS);
    scopeGlobalBtn().click();
    expect(scopeGlobalBtn().getAttribute("aria-pressed")).toBe("true");
    expect(scopeWorkspaceBtn().getAttribute("aria-pressed")).toBe("false");
    segment("sendMode", "followUp").click();
    expect(updatePayloads()[0]).toMatchObject({ key: "sendMode", value: "followUp", scope: "global" });
  });

  it("number：数值载荷（非字符串）；空输入零派发（防误清）", () => {
    resetSettingsFixtures();
    dispatchState(STATE_ITEMS);
    const tail = stepperInput("outputTailLines");
    tail.value = "120";
    fireChange(tail);
    expect(updatePayloads()[0]).toMatchObject({ key: "outputTailLines", value: 120 });
    tail.value = "";
    fireChange(tail);
    expect(updatePayloads()).toHaveLength(1); // 空输入零派发
  });

  it("stringArray：逐行拆分 + trim + 去空行（pinnedModels 清单语义）", () => {
    resetSettingsFixtures();
    dispatchState(STATE_ITEMS);
    const area = control("pinnedModels") as HTMLTextAreaElement;
    area.value = "anthropic/claude-sonnet-4-5\n\n  openai/gpt-5  \n";
    fireChange(area);
    expect(updatePayloads()[0]).toMatchObject({
      key: "pinnedModels",
      value: ["anthropic/claude-sonnet-4-5", "openai/gpt-5"],
      scope: "workspace",
    });
  });

  it("string：trim 后提交（piPath 尾随空白不落档）", () => {
    resetSettingsFixtures();
    dispatchState(STATE_ITEMS);
    const input = control("piPath") as HTMLInputElement;
    input.value = "  /usr/local/bin/pi  ";
    fireChange(input);
    expect(updatePayloads()[0]).toMatchObject({ key: "piPath", value: "/usr/local/bin/pi" });
  });

  it("重置钮 → reset_setting（key + 当前目标作用域；删档语义）", () => {
    resetSettingsFixtures();
    dispatchState(STATE_ITEMS);
    resetBtn("piRuntime").click();
    expect(resetPayloads()).toHaveLength(1);
    expect(resetPayloads()[0]).toMatchObject({ key: "piRuntime", scope: "workspace" });
    expect(statusEl().textContent).toContain("重置中");
  });
});

// ---------- ④ 作用域路由规则③ webview 面（无工作区锁定全局） ----------

describe("Issue #59 规则③ webview 面：workspaceScopeAvailable=false → 工作区档禁用 + 锁定全局", () => {
  it("工作区钮 disabled + 全局档 aria-pressed + 注记「未打开工作区」+ 写入恒 scope=global", () => {
    resetSettingsFixtures();
    dispatchState(STATE_ITEMS, false);
    expect(scopeWorkspaceBtn().disabled).toBe(true);
    expect(scopeGlobalBtn().getAttribute("aria-pressed")).toBe("true");
    expect(scopeWorkspaceBtn().getAttribute("aria-pressed")).toBe("false");
    const note = document.querySelector(".settings-scope-note")?.textContent ?? "";
    expect(note).toContain("未打开工作区");
    (control("piPath") as HTMLInputElement).value = "/x/pi";
    fireChange(control("piPath"));
    expect(updatePayloads()[0]).toMatchObject({ key: "piPath", scope: "global" });
  });
});

// ---------- ⑤ 错误镜像（设置路由在位时宿主 error 卡首行镜像屏内） ----------

describe("Issue #59 错误镜像：写入失败（宿主 error 卡）→ 屏内状态行可见", () => {
  it("设置路由在位 + error 消息 → 状态行含错误首行 + error 变色类", () => {
    resetSettingsFixtures();
    clickSettingsBtn();
    window.dispatchEvent(
      new MessageEvent("message", { data: { kind: "error", message: "设置更新失败：EACCES" } })
    );
    expect(statusEl().textContent).toContain("设置更新失败");
    expect(statusEl().classList.contains("settings-status-error")).toBe(true);
  });
});

// ---------- ⑤-b toast 镜像（Issue #63/R-53：设置路由在位期间 toast 通知全盲修复） ----------

describe("Issue #63 toast 镜像：路由在位期间宿主 toast → 屏内状态行可见（R-53 修复）", () => {
  it("路由在位 + 宿主 toast（auto-compaction 完成/中止面）→ 状态行镜像文本 + 零 error 变色类", () => {
    resetSettingsFixtures();
    clickSettingsBtn();
    dispatchState(STATE_ITEMS, true); // 屏内基线「已同步」
    // 宿主 toast 到达（piBridge compaction_start/end 翻译同文——上下文压缩完成）
    window.dispatchEvent(new MessageEvent("message", { data: { kind: "toast", text: "上下文压缩完成" } }));
    expect(statusEl().textContent).toContain("上下文压缩完成");
    expect(statusEl().classList.contains("settings-status-error")).toBe(false); // 非错误态零变色
    // 同面第二样本：已中止（abort 通道翻译）镜像覆盖前一条（状态行单行语义）
    window.dispatchEvent(new MessageEvent("message", { data: { kind: "toast", text: "上下文压缩已中止" } }));
    expect(statusEl().textContent).toContain("上下文压缩已中止");
    expect(statusEl().textContent).not.toContain("上下文压缩完成"); // 单行镜像 = 后达覆盖
  });

  it("run_state error detail toast 面同镜像（「已中止/出错」宿主推送）+ 不挂 error 变色类（镜像非写入失败）", () => {
    resetSettingsFixtures();
    clickSettingsBtn();
    dispatchState(STATE_ITEMS, true);
    window.dispatchEvent(
      new MessageEvent("message", { data: { kind: "run_state", state: "error", detail: "pi 进程异常退出" } })
    );
    expect(statusEl().textContent).toContain("pi 进程异常退出");
    expect(statusEl().classList.contains("settings-status-error")).toBe(false);
  });

  it("退出路由后 toast 主落点照常（errors-col 4s 瞬态）；重进设置屏镜像随下一条 toast 到达", () => {
    resetSettingsFixtures();
    clickSettingsBtn();
    dispatchState(STATE_ITEMS, true);
    pressEscape();
    const errorsCol = document.getElementById("errors-col") as HTMLElement;
    const before = errorsCol.querySelectorAll(".toast").length;
    window.dispatchEvent(new MessageEvent("message", { data: { kind: "toast", text: "已复制全部输出" } }));
    const toasts = errorsCol.querySelectorAll(".toast");
    expect(toasts.length).toBe(before + 1); // 主落点照常（修复零改动）
    expect(toasts[toasts.length - 1].textContent).toContain("已复制全部输出");
    clickSettingsBtn(); // 重进：状态行不携带历史镜像（镜像仅路由在位期间到达的 toast）
    dispatchState(STATE_ITEMS, true); // 重进快照回推收敛状态行
    expect(statusEl().textContent).not.toContain("已复制全部输出");
  });

  it("写入失败镜像通道不受影响（#59 既有 error 卡镜像仍优先：error 变色类保持）", () => {
    resetSettingsFixtures();
    clickSettingsBtn();
    dispatchState(STATE_ITEMS, true);
    window.dispatchEvent(
      new MessageEvent("message", { data: { kind: "error", message: "设置更新失败：EACCES" } })
    );
    expect(statusEl().textContent).toContain("设置更新失败");
    expect(statusEl().classList.contains("settings-status-error")).toBe(true); // 写入失败仍 error 态
  });
});

// ---------- ⑥ CSS 契约（token 纪律静态断言） ----------

describe("Issue #59 CSS 契约：#53 token 体系复用零裸色", () => {
  it("设置屏规则全量走 --sd-* token（背景/边框/输入面/作用域/错误色）", () => {
    const css = read("webview/styles/styles.css");
    expect(cssRules(css, "#settings-screen")).toMatch(/background:\s*var\(--sd-bg\)/);
    expect(cssRules(css, "#settings-screen[hidden]")).toMatch(/display:\s*none/); // display 覆盖恢复 hidden 语义
    expect(cssRules(css, ".settings-control")).toMatch(/background:\s*var\(--sd-input-bg\)/);
    expect(cssRules(css, ".settings-control")).toMatch(/color:\s*var\(--sd-input-fg\)/);
    expect(cssRules(css, ".settings-control:focus")).toMatch(/border-color:\s*var\(--sd-focus-border\)/);
    expect(cssRules(css, ".settings-scope-badge[data-scope=\"workspace\"]")).toMatch(/color:\s*var\(--sd-accent\)/);
    expect(cssRules(css, ".settings-status-error")).toMatch(/color:\s*var\(--sd-error\)/);
    // token 纪律零裸色：设置屏区段（#59 起）零 hex 色值
    const section = css.slice(css.indexOf("Issue #59：聊天面板内置设置屏"));
    expect(section).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(section).not.toMatch(/--vscode-/);
  });
});
