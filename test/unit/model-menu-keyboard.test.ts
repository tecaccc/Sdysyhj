// Issue #97（U-06，TASK-055 批次 B）model-menu 键盘可达单测——模型弹层键盘协议 0/3 → 3/3：
//   ① ↑/↓ 高亮导航（首尾环绕 + 重渲染后搜索框焦点保持——键盘链不断链）；
//   ② Enter 选中派发：有高亮 → set_model 派发 + 菜单关（与 click 路径同源单源 selectModelItem）；
//      无高亮（加载中/无匹配过滤面）→ 无操作（零派发、菜单保持开）；
//   ③ Esc 关闭后还焦模型钮（usage 卡 Esc 还焦先例同构——搜索框位与任意焦点位双路径）；
//   ④ #80 aria-disabled 锁定行键盘不可选（裁决：Enter 走与 click 同源的运行态守卫——
//      聚焦/高亮不跳锁定行，Enter = toast + set_model 零派发 + 菜单不关，「可看不可选」
//      双通道同判；裁决注记 docs/tasks/TASK-055-batchB-a11y.md §1-#97）。
// 挂载口径：model-menu-guard 同链路（ChatPanel.getHtml 真实模板 → jsdom body → 冻结入口
// 源码直载；测试文件隔离 = 每文件全新模块图）。键盘事件 = jsdom dispatchEvent(KeyboardEvent)。
// P-10 变异自证（/tmp 备份→变异→定向跑→还原，结果留痕 TASK-055 §4）：
//   变异「撤 ↑/↓ 导航接线」→ ① 红；变异「Enter 回退无选中」→ ② 红；
//   变异「撤 Esc 还焦」→ ③ 红；变异「撤 #80 键盘守卫」→ ④ 红。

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

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-model-kbd-"));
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

const modelBtnEl = (): HTMLButtonElement => document.getElementById("model-selector") as HTMLButtonElement;
const modelMenuEl = (): HTMLElement => document.getElementById("model-menu") as HTMLElement;
const searchEl = (): HTMLInputElement => document.getElementById("model-search") as HTMLInputElement;
const rows = (): HTMLElement[] => [...modelMenuEl().querySelectorAll(".model-item")] as HTMLElement[];
const activeRow = (): HTMLElement | null => modelMenuEl().querySelector(".model-item-active");

function setRunState(state: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
}

function sendModels(models: unknown[]): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "models_list", models } }));
}

/** 三行 fixture（环绕导航需 ≥3 行：末→首、首→末双向环绕可判）。 */
const FIXTURE = [
  { id: "alpha", provider: "mock", name: "Mock Alpha" },
  { id: "beta", provider: "mock", name: "Mock Beta" },
  { id: "gamma", provider: "mock", name: "Mock Gamma" },
];

function openMenu(): void {
  if (!modelMenuEl().hidden) modelBtnEl().click(); // 先关（幂等开）
  modelBtnEl().click();
}

/** 搜索框键盘事件（cancelable：断言 defaultPrevented——箭头键默认光标语义让位菜单导航）。 */
function pressSearchKey(key: string): boolean {
  return searchEl().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
}

function setModelMessages(): Array<{ kind: string; provider: string; modelId: string }> {
  return sent.filter((m): m is { kind: string; provider: string; modelId: string } => (m as { kind?: string }).kind === "set_model");
}

describe("Issue #97 ① ↑/↓ 高亮导航（首尾环绕 + 焦点保持）", () => {
  it("开菜单默认高亮首项；↓ 逐项下移、末项环绕回首项；↑ 首项环绕回末项；焦点保持在搜索框", () => {
    setRunState("idle");
    sendModels(FIXTURE);
    openMenu();
    // 开菜单即同步键盘导航面（默认高亮首项——cmd-menu 开面同口径）
    expect(activeRow()).toBe(rows()[0]);
    // ↓：首 → 次 → 末 → 环绕回首
    expect(pressSearchKey("ArrowDown")).toBe(false); // preventDefault（箭头键让位菜单导航）
    expect(activeRow()).toBe(rows()[1]);
    pressSearchKey("ArrowDown");
    expect(activeRow()).toBe(rows()[2]);
    pressSearchKey("ArrowDown");
    expect(activeRow()).toBe(rows()[0]); // 末项环绕回首项
    // ↑：首项环绕回末项
    pressSearchKey("ArrowUp");
    expect(activeRow()).toBe(rows()[2]);
    // 重渲染后搜索框焦点保持（键盘链不断链——B-⑨ 输入过滤面同款口径）
    expect(document.activeElement === searchEl()).toBe(true);
    expect(searchEl().id).toBe("model-search"); // 重建后的新节点（非脱落旧引用）
    document.body.click();
    setRunState("idle");
  });

  it("搜索过滤后高亮重置首项（过滤面与导航面同源重估）", () => {
    setRunState("idle");
    sendModels(FIXTURE);
    openMenu();
    pressSearchKey("ArrowDown");
    expect(activeRow()).toBe(rows()[1]);
    searchEl().value = "gam";
    searchEl().dispatchEvent(new Event("input", { bubbles: true }));
    expect(rows()).toHaveLength(1);
    expect(activeRow()).toBe(rows()[0]); // 过滤变化 → 高亮重置首项
    document.body.click();
    setRunState("idle");
  });

  it("CSS 锚：.model-item-active selection 底色（cmd-item-active 同档）", () => {
    const css = read("webview/styles/styles.css");
    expect(css).toMatch(/\.model-item-active\s*\{[^}]*background:\s*var\(--sd-selection-bg\)/);
    expect(css).toMatch(/\.model-item-active\s*\{[^}]*color:\s*var\(--sd-selection-fg\)/);
  });
});

describe("Issue #97 ② Enter 选中派发（与 click 路径同源）", () => {
  it("有高亮：Enter 派发 set_model（provider/modelId 与高亮行同源）+ 菜单关闭", () => {
    setRunState("idle");
    sendModels(FIXTURE);
    openMenu();
    pressSearchKey("ArrowDown"); // 高亮第二行（mock/beta）
    sent.length = 0;
    pressSearchKey("Enter");
    const setModel = setModelMessages()[0];
    expect(setModel).toMatchObject({ provider: "mock", modelId: "beta" }); // 载荷同源高亮行
    expect(modelMenuEl().hidden).toBe(true);
    setRunState("idle");
  });

  it("无高亮（无匹配过滤面）：Enter 无操作——零派发、菜单保持开、零 prompt 误发", () => {
    setRunState("idle");
    sendModels(FIXTURE);
    openMenu();
    searchEl().value = "不存在的模型xyz";
    searchEl().dispatchEvent(new Event("input", { bubbles: true }));
    expect(rows()).toHaveLength(0); // 无匹配 → 无高亮
    sent.length = 0;
    pressSearchKey("Enter");
    expect(setModelMessages()).toHaveLength(0);
    expect(sent.filter((m) => (m as { kind?: string }).kind === "prompt")).toHaveLength(0);
    expect(modelMenuEl().hidden).toBe(false); // 菜单不关（继续过滤交互）
    document.body.click();
    setRunState("idle");
  });

  it("选中单源源码锚：click 与键盘 Enter 共用 selectModelItem（守卫内聚单源）【M1 拆分重锚：模型菜单域迁 webview/main/modelMenu.ts——锚文本不变，扫描面随迁】", () => {
    const src = read("webview/main/modelMenu.ts");
    expect(src).toContain("function selectModelItem(model: ModelSummary): void");
    // click 接线与键盘 Enter 接线均指向单源（双通道同判——#80 守卫零复制粘贴分叉）
    expect(src).toContain("selectModelItem(model);");
    expect(src).toContain("if (model) selectModelItem(model);");
  });
});

describe("Issue #97 ③ Esc 关闭后还焦模型钮", () => {
  it("搜索框位 Esc：菜单关闭 + 焦点归位模型钮（usage 卡 Esc 还焦先例同构）", () => {
    setRunState("idle");
    sendModels(FIXTURE);
    openMenu();
    expect(document.activeElement === searchEl()).toBe(true); // 前置：打开即聚焦搜索框
    pressSearchKey("Escape");
    expect(modelMenuEl().hidden).toBe(true);
    expect(document.activeElement === modelBtnEl()).toBe(true); // 还焦模型钮（开合触发钮）
    setRunState("idle");
  });

  it("任意焦点位 Esc（焦点在行按钮时冒泡至 document 路径）：同样关菜单 + 还焦模型钮", () => {
    setRunState("idle");
    sendModels(FIXTURE);
    openMenu();
    rows()[1].focus(); // 焦点行按钮（Tab 可达位）——Esc 冒泡至 document 层统一处理
    expect(document.activeElement === rows()[1]).toBe(true);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(modelMenuEl().hidden).toBe(true);
    expect(document.activeElement === modelBtnEl()).toBe(true);
    setRunState("idle");
  });
});

describe("Issue #97 ④ #80 锁定行键盘不可选（Enter 走与 click 同源的运行态守卫）", () => {
  it("运行中：↑↓ 导照常（可看），Enter 零 set_model 派发 + toast 提示 + 菜单不关", () => {
    sendModels(FIXTURE);
    setRunState("streaming");
    openMenu();
    const locked = rows();
    for (const row of locked) {
      expect(row.getAttribute("aria-disabled")).toBe("true"); // #80 锁定态在位（键盘面同判）
    }
    pressSearchKey("ArrowDown"); // 锁定行可高亮（可看）
    expect(activeRow()).toBe(rows()[1]);
    sent.length = 0;
    pressSearchKey("Enter"); // 键盘选中锁定行 → 守卫同源拦截
    expect(setModelMessages()).toHaveLength(0); // 零派发
    expect(modelMenuEl().hidden).toBe(false); // 菜单不关（可看不可选）
    const toastTexts = [...document.querySelectorAll(".toast")].map((t) => t.textContent ?? "");
    expect(toastTexts.some((t) => t.includes("运行中不可切换模型，请先停止"))).toBe(true);
    document.body.click();
    setRunState("idle");
  });

  it("回 idle 后键盘 Enter 照常可选（守卫仅运行态拦截——与 click 守卫同步释放）", () => {
    sendModels(FIXTURE);
    setRunState("streaming");
    openMenu();
    setRunState("idle"); // 在开菜单回 idle（#80 就地解锁）
    expect(rows()[0].getAttribute("aria-disabled")).toBeNull();
    sent.length = 0;
    pressSearchKey("Enter");
    expect(setModelMessages()[0]).toMatchObject({ provider: "mock", modelId: "alpha" });
    expect(modelMenuEl().hidden).toBe(true);
    setRunState("idle");
  });
});

describe("Issue #97 ⑤ models_list 晚到/刷新（键盘导航面同步 + 焦点保持）", () => {
  it("菜单在开时列表晚到：导航面重估（高亮首项）+ 搜索框焦点保持不丢", () => {
    setRunState("idle");
    document.body.click(); // 关残留菜单（前序用例可能的残留——晚到场景需 modelsCache 菜单开态起点）
    sendModels([]); // 清缓存后重开：modelsCache = 空 →「没有可用模型」注记开态
    openMenu();
    expect(rows()).toHaveLength(0);
    expect(activeRow()).toBeNull();
    sent.length = 0;
    pressSearchKey("Enter"); // 空集无高亮：无操作（零派发）
    expect(setModelMessages()).toHaveLength(0);
    sendModels(FIXTURE); // 晚到列表（宿主 models_list 响应）
    expect(rows()).toHaveLength(3);
    expect(activeRow()).toBe(rows()[0]); // 晚到重估 → 默认高亮首项
    expect(document.activeElement === searchEl()).toBe(true); // 焦点保持在搜索框（重渲染不断链）
    document.body.click();
    setRunState("idle");
  });
});
