// Issue #60（TASK-037）webview 层单测——设置屏行控件形态升级四面：
//   · enum 分段按钮组（piRuntime/sendMode）：段钮选项集/选中态 aria-checked/点击即发
//     update_setting；快照回推选中段收敛；空值（重置后）全不选中；已选中段零重复写入。
//   · 数字 stepper（outputTailLines/pasteBadgeThreshold）：−/＋ 步进载荷；下界铡止
//     （outputTailLines 10 / pasteBadgeThreshold 0——粘贴阈值关闭态经 stepper 下界直达）；
//     数值域手改仍走归一面（trim/空串零派发继承 #59 面）。
//   · 路径浏览（piPath）：「浏览…」→ browse_setting_path 消息（vscode window.showOpenDialog
//     宿主通道）；settings_path_picked 选中 → 文本框回填 + update_setting 提交（既有作用域
//     选择器/回读闭环零新增语义）；取消（path=null）零写入 + 状态行注记。
//   · thinkingDefault 实拉 combobox：request_thinking_levels 请求面（设置屏进入/刷新）+
//     thinking_levels 回推 → datalist 建议面重建（空列表 = 建议面缺席不阻塞自由输入）。
// 控件升级不改 #59 读写闭环：宿主路由/作用域落点/回读闭环在 test/unit/host-settings.test.ts，
//   路由/分组/徽标/错误镜像面在 test/unit/webview-settings-screen.test.ts（本文件零重复）。
// R-48 教训锚定：交互行为判据 = 消息载荷（browse_setting_path/update_setting objects）+
//   DOM 状态（aria-checked/datalist option 集/输入域值）双面；CSS token 契约静态断言
//   （#D-10 口径：#60 区段零裸色零 --vscode- 直引）。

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
// import.meta.url（file://）做字符串归一（先例 = webview-settings-screen.test.ts 同口径）。
function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");

/** 提取全部同名选择器规则块合并文本（多块选择器断言面；#59 测试同款）。 */
function cssRules(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return (css.match(new RegExp(`${escaped}\\s*\\{[^}]*\\}`, "g")) ?? []).join("\n");
}

// ---------- 挂载（真实 getHtml 模板 + 冻结入口源码直载；#59 webview 测试同款） ----------

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-settings-controls-"));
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

const statusEl = (): HTMLElement => document.getElementById("settings-screen")!.querySelector(".settings-status") as HTMLElement;
const scopeGlobalBtn = (): HTMLButtonElement => document.getElementById("settings-scope-global") as HTMLButtonElement;
const scopeWorkspaceBtn = (): HTMLButtonElement => document.getElementById("settings-scope-workspace") as HTMLButtonElement;
const row = (key: string): HTMLElement => document.querySelector(`[data-settings-key="${key}"]`) as HTMLElement;
const segment = (key: string, value: string): HTMLElement =>
  row(key).querySelector(`.settings-segment[data-value="${value}"]`) as HTMLElement;
const stepperInput = (key: string): HTMLInputElement => row(key).querySelector(".settings-stepper-input") as HTMLInputElement;
const stepperBtn = (key: string, dir: "dec" | "inc"): HTMLButtonElement =>
  row(key).querySelector(dir === "dec" ? ".settings-stepper-btn:first-child" : ".settings-stepper-btn:last-child") as HTMLButtonElement;
const pathInput = (): HTMLInputElement => row("piPath").querySelector(".settings-path-input") as HTMLInputElement;
const browseBtn = (): HTMLButtonElement => row("piPath").querySelector(".settings-browse-btn") as HTMLButtonElement;
const thinkingInput = (): HTMLInputElement => row("thinkingDefault").querySelector("input") as HTMLInputElement;

function clickSettingsBtn(): void {
  (document.getElementById("btn-settings") as HTMLButtonElement).click();
}

function pressEscape(): void {
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
}

function fireChange(el: HTMLInputElement): void {
  el.dispatchEvent(new Event("change", { bubbles: true }));
}

interface UpdatePayload {
  kind: string;
  key: string;
  value: unknown;
  scope: string;
}

const updatePayloads = (): UpdatePayload[] =>
  sent.filter((m): m is UpdatePayload => (m as { kind?: string }).kind === "update_setting");
const browsePayloads = (): Array<{ kind: string; key: string }> =>
  sent.filter((m): m is { kind: string; key: string } => (m as { kind?: string }).kind === "browse_setting_path");
const messageKinds = (): string[] => sent.map((m) => (m as { kind?: string }).kind ?? "");

/** 权威快照注入（宿主 settings_state 模拟）。 */
function dispatchState(items: SettingsItemState[], workspaceScopeAvailable = true): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "settings_state", items, workspaceScopeAvailable } }));
}

/** thinking 级别实拉注入（宿主 thinking_levels 模拟）。 */
function dispatchLevels(levels: string[]): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "thinking_levels", levels } }));
}

/** 路径浏览结果注入（宿主 settings_path_picked 模拟）。 */
function dispatchPicked(pickedPath: string | null): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "settings_path_picked", key: "piPath", path: pickedPath } }));
}

const STATE_ITEMS: SettingsItemState[] = [
  { key: "piRuntime", value: "bundled", effectiveScope: "workspace", globalValue: "path", workspaceValue: "bundled" },
  { key: "piPath", value: "/usr/bin/pi", effectiveScope: "global", globalValue: "/usr/bin/pi", workspaceValue: undefined },
  { key: "thinkingDefault", value: "", effectiveScope: "default", globalValue: undefined, workspaceValue: undefined },
  { key: "outputTailLines", value: 200, effectiveScope: "default", globalValue: undefined, workspaceValue: undefined },
  { key: "pasteBadgeThreshold", value: 15, effectiveScope: "default", globalValue: undefined, workspaceValue: undefined },
  { key: "pinnedModels", value: [], effectiveScope: "default", globalValue: undefined, workspaceValue: undefined },
  { key: "sendMode", value: "steer", effectiveScope: "default", globalValue: undefined, workspaceValue: undefined },
];

/** 用例间复位：返回聊天路由 + 作用域归零（可用态 + 缺省工作区档）+ 清空捕获。 */
function resetFixtures(): void {
  if (!document.getElementById("settings-screen")!.hidden) pressEscape();
  dispatchState(STATE_ITEMS, true);
  if (scopeGlobalBtn().getAttribute("aria-pressed") === "true" && !scopeWorkspaceBtn().disabled) {
    scopeWorkspaceBtn().click();
  }
  sent.length = 0;
}

// ---------- ① enum 分段按钮组 ----------

describe("Issue #60 enum 分段按钮组（piRuntime/sendMode）", () => {
  it("快照回推 → 选中段 aria-checked=true + 其余段 false（sendMode 短标签「插话/排队」）", () => {
    resetFixtures();
    dispatchState(STATE_ITEMS);
    expect(segment("piRuntime", "bundled").getAttribute("aria-checked")).toBe("true");
    expect(segment("piRuntime", "auto").getAttribute("aria-checked")).toBe("false");
    expect(segment("piRuntime", "path").getAttribute("aria-checked")).toBe("false");
    expect(segment("sendMode", "steer").textContent).toBe("插话");
    expect(segment("sendMode", "followUp").textContent).toBe("排队");
    expect(segment("sendMode", "steer").getAttribute("aria-checked")).toBe("true");
  });

  it("点击段 → update_setting 即发 + 选中态本地即时切换（读写即时生效面零确认）", () => {
    resetFixtures();
    dispatchState(STATE_ITEMS);
    segment("piRuntime", "auto").click();
    expect(updatePayloads()[0]).toMatchObject({ key: "piRuntime", value: "auto", scope: "workspace" });
    expect(segment("piRuntime", "auto").getAttribute("aria-checked")).toBe("true");
    expect(segment("piRuntime", "bundled").getAttribute("aria-checked")).toBe("false");
    expect(statusEl().textContent).toContain("保存中");
  });

  it("已选中段再点 → 零重复写入（幂等面）", () => {
    resetFixtures();
    dispatchState(STATE_ITEMS);
    segment("piRuntime", "bundled").click(); // 已选中段（快照回推 bundled）
    expect(updatePayloads()).toHaveLength(0);
  });

  it("空值快照（重置后 value=undefined）→ 全段不选中（非法存量值如实呈现零杜撰）", () => {
    resetFixtures();
    dispatchState(STATE_ITEMS.map((i) => (i.key === "piRuntime" ? { ...i, value: undefined, workspaceValue: undefined, globalValue: undefined, effectiveScope: "default" as const } : i)));
    for (const value of ["auto", "path", "bundled"]) {
      expect(segment("piRuntime", value).getAttribute("aria-checked")).toBe("false");
    }
  });

  it("分段组语义（role=radiogroup/子段 role=radio + 完整文案入 title）", () => {
    resetFixtures();
    dispatchState(STATE_ITEMS);
    const group = row("piRuntime").querySelector(".settings-segmented") as HTMLElement;
    expect(group.getAttribute("role")).toBe("radiogroup");
    expect(segment("piRuntime", "auto").getAttribute("role")).toBe("radio");
    expect(segment("piRuntime", "auto").title).toContain("PATH 优先");
  });
});

// ---------- ② 数字 stepper ----------

describe("Issue #60 数字 stepper（outputTailLines/pasteBadgeThreshold）", () => {
  it("＋ 步进 → 数值 +1 载荷（update_setting 数值面非字符串）；− 步进 → -1", () => {
    resetFixtures();
    dispatchState(STATE_ITEMS);
    stepperBtn("outputTailLines", "inc").click();
    stepperBtn("outputTailLines", "dec").click();
    const payloads = updatePayloads();
    expect(payloads[0]).toMatchObject({ key: "outputTailLines", value: 201, scope: "workspace" });
    expect(payloads[1]).toMatchObject({ key: "outputTailLines", value: 200 });
  });

  it("下界铡止：outputTailLines 减至 10 为止（package.json minimum 同源）；下界再点零派发", () => {
    resetFixtures();
    dispatchState(STATE_ITEMS.map((i) => (i.key === "outputTailLines" ? { ...i, value: 10, effectiveScope: "workspace" as const, workspaceValue: 10 } : i)));
    stepperBtn("outputTailLines", "dec").click();
    expect(updatePayloads()).toHaveLength(0); // 已在下界 → 值不变零派发
    expect(stepperInput("outputTailLines").value).toBe("10");
  });

  it("pasteBadgeThreshold 减到 0 = 关闭态（粘贴阈值枚举关闭面经 stepper 下界直达）", () => {
    resetFixtures();
    dispatchState(STATE_ITEMS);
    stepperBtn("pasteBadgeThreshold", "dec").click();
    expect(updatePayloads()[0]).toMatchObject({ key: "pasteBadgeThreshold", value: 14 });
    dispatchState(STATE_ITEMS.map((i) => (i.key === "pasteBadgeThreshold" ? { ...i, value: 14, effectiveScope: "workspace" as const, workspaceValue: 14 } : i)));
    stepperInput("pasteBadgeThreshold").value = "1";
    stepperBtn("pasteBadgeThreshold", "dec").click();
    expect(updatePayloads()[1]).toMatchObject({ key: "pasteBadgeThreshold", value: 0 }); // 0 = 关闭
    expect(stepperInput("pasteBadgeThreshold").min).toBe("0");
  });

  it("数值域手改仍走归一面（空串零派发——#59 防误清继承）", () => {
    resetFixtures();
    dispatchState(STATE_ITEMS);
    const input = stepperInput("pasteBadgeThreshold");
    input.value = "  ";
    fireChange(input);
    expect(updatePayloads()).toHaveLength(0);
    input.value = "30";
    fireChange(input);
    expect(updatePayloads()[0]).toMatchObject({ key: "pasteBadgeThreshold", value: 30 });
  });
});

// ---------- Issue #106（批 G2）：外观分组字号 stepper（上界铡止 + 继承态 placeholder + input[max]） ----------

describe("Issue #106 字号 stepper（fontSize 12~18 / monospaceFontSize 10~16；上界铡止新面）", () => {
  const FONT_STATE: SettingsItemState[] = [
    ...STATE_ITEMS,
    { key: "fontSize", value: 15, effectiveScope: "workspace", globalValue: undefined, workspaceValue: 15 },
    { key: "monospaceFontSize", value: 13, effectiveScope: "workspace", globalValue: undefined, workspaceValue: 13 },
  ];

  it("input[min]/input[max] 与 package.json minimum/maximum 同源（12/18、10/16）+ placeholder 继承态文案", () => {
    resetFixtures();
    dispatchState(FONT_STATE);
    const ui = stepperInput("fontSize");
    expect(ui.min).toBe("12"); // Issue #106 方案节合法域字面量（P-18 测试侧独立锚）
    expect(ui.max).toBe("18");
    expect(ui.placeholder).toBe("自动（跟随 VS Code）");
    const mono = stepperInput("monospaceFontSize");
    expect(mono.min).toBe("10");
    expect(mono.max).toBe("16");
    expect(mono.placeholder).toBe("自动（跟随 VS Code）");
  });

  it("＋/− 步进 → update_setting 数值载荷（读写即时生效通道复用；scope 缺省工作区档）", () => {
    resetFixtures();
    dispatchState(FONT_STATE);
    stepperBtn("fontSize", "inc").click();
    stepperBtn("fontSize", "dec").click();
    const payloads = updatePayloads();
    // 期望值推导：快照生效值 15 → ＋ 步进 16 → − 步进回落 15（本地输入域即时收敛，非快照回推）
    expect(payloads[0]).toMatchObject({ key: "fontSize", value: 16, scope: "workspace" });
    expect(payloads[1]).toMatchObject({ key: "fontSize", value: 15 });
  });

  it("上界铡止（Issue #106 新面）：fontSize 18 再点 ＋ 零派发；monospaceFontSize 16 同面", () => {
    resetFixtures();
    dispatchState(FONT_STATE.map((i) => (i.key === "fontSize" ? { ...i, value: 18, workspaceValue: 18 } : i.key === "monospaceFontSize" ? { ...i, value: 16, workspaceValue: 16 } : i)));
    stepperBtn("fontSize", "inc").click();
    stepperBtn("monospaceFontSize", "inc").click();
    expect(updatePayloads()).toHaveLength(0); // 已在上界 → 值不变零派发
    expect(stepperInput("fontSize").value).toBe("18");
    expect(stepperInput("monospaceFontSize").value).toBe("16");
  });

  it("继承态（value=undefined）首次步进 = 进入合法域下界（12/10——与 input[min] 同源语义）", () => {
    resetFixtures();
    dispatchState([
      ...STATE_ITEMS,
      { key: "fontSize", value: undefined, effectiveScope: "default", globalValue: undefined, workspaceValue: undefined },
      { key: "monospaceFontSize", value: undefined, effectiveScope: "default", globalValue: undefined, workspaceValue: undefined },
    ]);
    stepperBtn("fontSize", "inc").click();
    stepperBtn("monospaceFontSize", "dec").click();
    const payloads = updatePayloads();
    expect(payloads[0]).toMatchObject({ key: "fontSize", value: 12 });
    expect(payloads[1]).toMatchObject({ key: "monospaceFontSize", value: 10 });
  });

  it("重置钮 → reset_setting 删档（继承态恢复通道——update(key, undefined) 语义复用）", () => {
    resetFixtures();
    dispatchState(FONT_STATE);
    (row("fontSize").querySelector(".settings-reset") as HTMLButtonElement).click();
    const resets = sent.filter((m): m is { kind: string; key: string; scope: string } => (m as { kind?: string }).kind === "reset_setting");
    expect(resets[0]).toMatchObject({ key: "fontSize", scope: "workspace" });
  });
});

// ---------- ③ 路径浏览按钮（piPath） ----------

describe("Issue #60 路径浏览按钮（piPath 文本框 + 「浏览…」）", () => {
  it("「浏览…」点击 → browse_setting_path { key: piPath }（vscode showOpenDialog 宿主通道入口）", () => {
    resetFixtures();
    browseBtn().click();
    expect(browsePayloads()).toEqual([{ kind: "browse_setting_path", key: "piPath" }]);
  });

  it("settings_path_picked（选中路径）→ 文本框回填 + update_setting 提交（作用域选择器共源）", () => {
    resetFixtures();
    browseBtn().click();
    sent.length = 0; // 浏览请求不计入提交判据
    dispatchPicked("/opt/pi/bin/pi");
    expect(pathInput().value).toBe("/opt/pi/bin/pi");
    expect(updatePayloads()[0]).toMatchObject({ key: "piPath", value: "/opt/pi/bin/pi", scope: "workspace" });
    expect(statusEl().textContent).toContain("保存中");
  });

  it("显式「全局」档 + 浏览选中 → scope=global（作用域路由三规则与浏览面正交）", () => {
    resetFixtures();
    scopeGlobalBtn().click();
    dispatchPicked("/x/global-pi");
    expect(updatePayloads()[0]).toMatchObject({ key: "piPath", value: "/x/global-pi", scope: "global" });
  });

  it("取消（path=null）→ 零写入 + 状态行「已取消浏览」注记", () => {
    resetFixtures();
    browseBtn().click();
    sent.length = 0;
    dispatchPicked(null);
    expect(updatePayloads()).toHaveLength(0);
    expect(statusEl().textContent).toContain("已取消浏览");
  });

  it("非 piPath 键的 settings_path_picked → 零动作（未知键不杜撰回填）", () => {
    resetFixtures();
    window.dispatchEvent(new MessageEvent("message", { data: { kind: "settings_path_picked", key: "sendMode", path: "/x" } }));
    expect(updatePayloads()).toHaveLength(0);
  });

  it("手输文本框仍可直改提交（浏览面不取代手输——双入口并存）", () => {
    resetFixtures();
    pathInput().value = "/manual/pi";
    fireChange(pathInput());
    expect(updatePayloads()[0]).toMatchObject({ key: "piPath", value: "/manual/pi" });
  });
});

// ---------- ④ thinkingDefault 实拉 combobox ----------

describe("Issue #60 thinkingDefault 实拉 combobox（datalist 建议面）", () => {
  it("设置屏进入 → request_thinking_levels 请求（request_models 每开必拉同口径）", () => {
    resetFixtures();
    clickSettingsBtn();
    expect(messageKinds()).toContain("request_thinking_levels");
  });

  it("thinking_levels 回推 → datalist 建议面重建（选项集 = pi 实拉级别）", () => {
    resetFixtures();
    dispatchLevels(["off", "low", "medium", "high"]);
    const options = Array.from(document.querySelectorAll("#thinking-levels-list option")).map((o) => (o as HTMLOptionElement).value);
    expect(options).toEqual(["off", "low", "medium", "high"]);
    expect(thinkingInput().getAttribute("list")).toBe("thinking-levels-list");
  });

  it("空级别列表 → 建议面清零不报错（pi 未就绪 = 建议面缺席，自由输入不阻塞）", () => {
    resetFixtures();
    dispatchLevels(["off", "high"]);
    dispatchLevels([]);
    expect(document.querySelectorAll("#thinking-levels-list option")).toHaveLength(0);
  });

  it("combobox 手输自由值 → update_setting 提交（thinkingDefault 本为自由字符串，建议非强制）", () => {
    resetFixtures();
    dispatchLevels(["high"]);
    thinkingInput().value = "ultra";
    fireChange(thinkingInput());
    expect(updatePayloads()[0]).toMatchObject({ key: "thinkingDefault", value: "ultra" });
  });
});

// ---------- ⑤ CSS token 契约（#60 区段） ----------

describe("Issue #60 CSS 契约：控件升级区段全量 --sd-* token（零裸色零 --vscode- 直引）", () => {
  it("分段组/步进器/路径行规则走 token（【#186 重锚】chips 细描边 + 次级钮 ghost 化 + 选中态/输入面）", () => {
    const css = read("webview/styles/styles.css");
    // 【Issue #186（批 P1）重锚】文字 chips 细描边形态：--sd-chip-bg 实底退役 → 透明底 +
    // 1px --sd-border-subtle（人类确认口径）；选中态 selection 语义保持。
    expect(cssRules(css, ".settings-segment")).toMatch(/background:\s*transparent/);
    expect(cssRules(css, ".settings-segment")).toMatch(/border:\s*1px solid var\(--sd-border-subtle\)|border-radius:\s*var\(--sd-radius-sm\)/);
    expect(cssRules(css, ".settings-segment[aria-checked=\"true\"]")).toMatch(/background:\s*var\(--sd-selection-bg\)/);
    expect(cssRules(css, ".settings-segment[aria-checked=\"true\"]")).toMatch(/color:\s*var\(--sd-selection-fg\)/);
    // 【Issue #186（批 P1）重锚】次级钮 ghost 化：--sd-btn-secondary 实底退役 → 透明底 +
    // fg（hover --sd-hover-fill 单色阶梯）。
    expect(cssRules(css, ".settings-stepper-btn")).toMatch(/background:\s*transparent/);
    expect(cssRules(css, ".settings-stepper-btn:hover")).toMatch(/background:\s*var\(--sd-hover-fill\)/);
    expect(cssRules(css, ".settings-stepper-input")).toMatch(/background:\s*var\(--sd-input-bg\)/);
    expect(cssRules(css, ".settings-stepper-input:focus")).toMatch(/border-color:\s*var\(--sd-focus-border\)/);
    expect(cssRules(css, ".settings-browse-btn")).toMatch(/background:\s*transparent/);
    expect(cssRules(css, ".settings-browse-btn:hover")).toMatch(/background:\s*var\(--sd-hover-fill\)/);
    // #60 区段（分段组规则起）零 hex 色值零 --vscode- 直引（token 纪律继承 #59 面）
    const section = css.slice(css.indexOf("Issue #60：设置屏行控件形态升级"));
    expect(section).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(section).not.toMatch(/--vscode-/);
  });
});

// ---------- ⑥ 协议/结构源码锚 ----------

describe("Issue #60 协议与结构源码锚（恰两条 webview→宿主 + 恰两条宿主→webview + 写域纪律）", () => {
  it("messages.ts：request_thinking_levels / browse_setting_path / thinking_levels / settings_path_picked 各恰一条定义", () => {
    const src = read("src/panel/messages.ts");
    for (const kind of ["request_thinking_levels", "browse_setting_path", "thinking_levels", "settings_path_picked"]) {
      const defs = src.match(new RegExp(`kind: "${kind}"`, "g")) ?? [];
      expect(defs.length, `${kind} 定义 ${defs.length} 处`).toBe(1);
    }
  });

  it("bridge/render 域零污染（写域纪律）：#60 四成员不进 pi 链路与渲染子模块", () => {
    for (const rel of ["src/bridge/piBridge.ts", "src/bridge/rpcClient.ts", "webview/render/messages.ts"]) {
      const src = read(rel);
      for (const kind of ["request_thinking_levels", "browse_setting_path", "thinking_levels", "settings_path_picked"]) {
        expect(src, `${rel} 不应含 ${kind}`).not.toContain(`"${kind}"`);
      }
    }
  });

  it("chatPanel 模板零改动（#59 锚继承）：#60 控件节点全部 webview 层手术创建", () => {
    const template = read("src/panel/chatPanel.ts");
    expect(template).not.toContain("settings-segment");
    expect(template).not.toContain("settings-stepper");
    expect(template).not.toContain("settings-browse-btn");
    expect(template).not.toContain("thinking-levels-list");
  });
});
