// Issue #80（TASK-051）模型钮运行态补全单测：运行中菜单行「可看不可选」守卫
// （aria-disabled + 视觉 62% + 点击 set_model 零派发 + toast 前置拦截）+ wait 态挂类联动
// （setRunState .running 挂/摘——正文「CSS 孤儿规则」亲证注记：A-②/B-⑨ 挂类已在位
// （main.ts setRunState 674/676 行，composer-batch-a/webview-batch-b 断言在案），本张实际
// 增量 = 菜单内行守卫；挂类/菜单整体 wait 态随本批回归锚再钉）。
// 断言口径（Issue #80 验收 1~4）：
//   ① running 挂 .running（#model-selector + .model-menu 双面）+ idle 摘除；
//   ② 运行中菜单可开、行可看不可选：点击行零 set_model 派发 + toast 提示（post 计数）+
//      aria-disabled 在位 + 视觉 62% 类；菜单保持开（可看）；
//   ③ idle 切换回归（B-⑨ set_model 通道零改动）+ 运行态翻转在开菜单行内就地同步锁定态；
//   ④ CSS 契约：[aria-disabled] 视觉 62% + cursor default。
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

function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-model-guard-"));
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

function setRunState(state: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
}

function sendModels(models: unknown[]): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "models_list", models } }));
}

const FIXTURE = [
  { id: "alpha", provider: "mock", name: "Mock Alpha" },
  { id: "beta", provider: "mock", name: "Mock Beta" },
];

function openMenu(): void {
  if (!modelMenuEl().hidden) modelBtnEl().click();
  modelBtnEl().click();
}

function setModelCount(): number {
  return sent.filter((m) => (m as { kind?: string }).kind === "set_model").length;
}

describe("Issue #80 ① wait 态挂类联动（A-②/B-⑨ 已交付面回归再钉）", () => {
  it("running 挂 .running（钮 + 菜单双面）；idle/aborted 摘除", () => {
    setRunState("idle");
    expect(modelBtnEl().classList.contains("running")).toBe(false);
    expect(modelMenuEl().classList.contains("running")).toBe(false);
    setRunState("streaming");
    expect(modelBtnEl().classList.contains("running")).toBe(true);
    expect(modelMenuEl().classList.contains("running")).toBe(true);
    setRunState("aborted");
    expect(modelBtnEl().classList.contains("running")).toBe(false);
    setRunState("starting");
    expect(modelBtnEl().classList.contains("running")).toBe(true);
    setRunState("idle");
    expect(modelBtnEl().classList.contains("running")).toBe(false);
    const css = read("webview/styles/styles.css");
    expect(css).toMatch(/#model-selector\.running\s*\{[^}]*cursor:\s*wait/);
    expect(css).toMatch(/#model-selector\.running\s*\{[^}]*opacity:\s*0\.62/);
  });
});

describe("Issue #80 ② 运行中菜单行可看不可选守卫", () => {
  it("运行中菜单可开、行 aria-disabled + 锁定类在位；点击行零 set_model 派发 + toast 提示", () => {
    sendModels(FIXTURE);
    setRunState("idle");
    openMenu();
    // 转入运行态（在开菜单）：行就地同步锁定态（不重渲染防搜索框焦点丢失）
    setRunState("streaming");
    expect(modelMenuEl().hidden).toBe(false); // 菜单保持开（可看）
    const rows = [...modelMenuEl().querySelectorAll(".model-item")] as HTMLElement[];
    expect(rows.length).toBe(2);
    for (const row of rows) {
      expect(row.getAttribute("aria-disabled")).toBe("true");
      expect(row.className).toContain("model-item-locked");
    }
    // 点击行：set_model 零派发 + toast（jsdom 断言 post 调用计数）
    sent.length = 0;
    rows[0].click();
    expect(setModelCount()).toBe(0);
    expect(modelMenuEl().hidden).toBe(false); // 菜单不关（可看不可选）
    const toastTexts = [...document.querySelectorAll(".toast")].map((t) => t.textContent ?? "");
    expect(toastTexts.some((t) => t.includes("运行中不可切换模型，请先停止"))).toBe(true);
    setRunState("idle");
    document.body.click();
  });

  it("running 中新开菜单：行构建即挂锁（aria-disabled 在位）；回 idle 就地解锁", () => {
    sendModels(FIXTURE);
    setRunState("streaming");
    openMenu();
    const row = modelMenuEl().querySelector(".model-item") as HTMLElement;
    expect(row.getAttribute("aria-disabled")).toBe("true");
    expect(row.className).toContain("model-item-locked");
    // 回 idle：在开菜单行就地解锁（aria-disabled 撤除 + 类移除）
    setRunState("idle");
    const unlocked = modelMenuEl().querySelector(".model-item") as HTMLElement;
    expect(unlocked.getAttribute("aria-disabled")).toBeNull();
    expect(unlocked.className).not.toContain("model-item-locked");
    document.body.click();
    setRunState("idle");
  });
});

describe("Issue #80 ③ idle 切换回归（B-⑨ set_model 通道零改动）", () => {
  it("idle 点击行照常派发 set_model + 菜单关闭（守卫仅运行态拦截）", () => {
    sendModels(FIXTURE);
    setRunState("idle");
    openMenu();
    sent.length = 0;
    (modelMenuEl().querySelector(".model-item") as HTMLElement).click();
    expect(setModelCount()).toBe(1);
    const setModel = sent.find((m) => (m as { kind?: string }).kind === "set_model") as { provider: string; modelId: string };
    expect(setModel).toEqual({ kind: "set_model", provider: "mock", modelId: "alpha" });
    expect(modelMenuEl().hidden).toBe(true);
    setRunState("idle");
  });
});

describe("Issue #80 ④ CSS 契约 + 源码锚", () => {
  it("行锁定视觉 62% + cursor default（wait 态同口径）", () => {
    const css = read("webview/styles/styles.css");
    const locked = (css.match(/\.model-item\[aria-disabled="true"\]\s*\{[^}]*\}/) ?? [""])[0];
    expect(locked).toMatch(/opacity:\s*0\.62/);
    expect(locked).toMatch(/cursor:\s*default/);
  });

  it("守卫源码锚【#97/U-06 重锚】：选中单源 selectModelItem（click 与键盘 Enter 同路径）内聚 #80 运行态拦截", () => {
    // 【#97 重锚归因】原断言锚定内联 click 守卫字面（isRunning 分支在 buildItem 内联处）——
    // #97 选中单源化后守卫内聚 selectModelItem（click/键盘双通道同判，无复制粘贴分叉）；
    // 重锚判据不减反严：单源函数体含完整守卫序列（运行时 toast + return），且双接线面
    // （click 监听器与键盘 Enter 分支）均指向单源——分叉回退即红。
    // 【批 M1 拆分重锚（TASK-074）】模型菜单域纯搬运至 webview/main/modelMenu.ts——
    // 锚文本零变化，扫描面随迁（main.ts 回拼即红由 webview-split-guard ③ 承接）。
    const src = read("webview/main/modelMenu.ts");
    expect(src).toContain(
      // 【批 M4/#162 重锚】toast 文案经 d() 键表单源（model.menu.lockedToast——守卫语义零变化）。
      'function selectModelItem(model: ModelSummary): void {\n  if (isRunning()) {\n    showToast(d("model.menu.lockedToast"));\n    return;\n  }',
    );
    expect(src).toContain("selectModelItem(model);"); // click 接线 → 单源
    expect(src).toContain("if (model) selectModelItem(model);"); // 键盘 Enter 接线 → 单源
    expect(src).toContain("applyModelMenuLockState(running)"); // #80 在开菜单就地同步锁定态（回归锚）
  });
});
