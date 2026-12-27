// Issue #175（批 L，TASK-081-batchL-menusignal）运行中模型菜单锁定信令重设计单测。
// 人类报障：流式中打开模型菜单整体 62% 半透明读作「渲染坏了」——总调度诊断亲证：根因 =
// B-⑨ 设计故意 `.model-menu.running { opacity: .62 }`（信令设计缺陷非渲染 bug）；功能面
// 锁定真实（selectModelItem 守卫 + toast + 行级 aria-disabled）。修向（正文方案节权威）：
//   ① 容器恢复全不透明（摘 opacity、保留 cursor:wait）；
//   ② 顶部显式提示行「回复进行中，暂不能切换模型」（i18n zh-CN/en 两包新键、d() 单源；
//      挂载位 = #model-search 后一槽——.model-note 族同槽，研发定夺、任务单留痕）；
//   ③ 行级锁定保持（.model-item-locked 行级压暗 + pin 钮 aria-disabled 同锁）；
//   ④ 点击守卫与 toast 零变化（功能面本 Issue 零触碰——功能断言由 model-menu-guard /
//      model-menu-keyboard 既有套件承载，本批全量绿即回归证）。
// 断言口径（Issue #175 验收 1~4）：
//   ① 流式中开菜单：容器无压暗声明 + 提示行可见文案正确（zh/en）——jsdom 无布局引擎
//      （#D-14/#82 同族盲区注记）：计算值不可直读，源契约（基座/运行态皆零 opacity 声明 →
//      计算值 1）= 门禁判据代理面；
//   ② 提示行随 run_state 翻转挂/摘（idle 零提示行——非运行态零变化回归）；
//   ③ 行级锁定/点击守卫/toast 既有测试零回退（guard/keyboard 套件承载，全量绿即证）；
//   ④ 变异 ≥1 红（P-10；判据剥注释口径——注块先剥离再提取规则块，注释内提及 opacity/
//      函数名不构成命中/误判；四向变异演练留任务单）。
// 挂载口径：model-menu-guard 同链路（ChatPanel.getHtml 真实模板 → jsdom body → 冻结入口
// 源码直载；测试文件隔离 = 每文件全新模块图）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";
import { setLocale } from "../../webview/i18n";

function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-model-note-"));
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

afterEach(() => {
  setLocale(undefined); // 复位缺省包（en 用例后归位 zh-CN——文件级模块图内复位，零跨文件泄漏）
});

const modelBtnEl = (): HTMLButtonElement => document.getElementById("model-selector") as HTMLButtonElement;
const modelMenuEl = (): HTMLElement => document.getElementById("model-menu") as HTMLElement;
const notes = (): HTMLElement[] => [...modelMenuEl().querySelectorAll(".model-menu-locknote")] as HTMLElement[];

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

function closeMenu(): void {
  if (!modelMenuEl().hidden) document.body.click();
}

/** 剥注释（判据剥注释口径——Issue #175 验收 4/P-10：注块先剥离再提取规则块，注释内提及
 *  opacity/文案不构成命中或误判；styles.css 注块无嵌套形态，非贪婪全剥即可）。 */
const stripCssComments = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, "");

/** 提取全部同名选择器规则块合并文本（webview-batch-b cssRules 同构——本文件自持口径）。 */
function cssRules(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return (css.match(new RegExp(`${escaped}\\s*\\{[^}]*\\}`, "g")) ?? []).join("\n");
}

describe("Issue #175 ① 容器信令契约（CSS——剥注释口径）", () => {
  it(".model-menu.running 仅 cursor:wait；容器基座/运行态皆零 opacity 声明（计算值 = 1 的源契约代理判据）", () => {
    const exec = stripCssComments(read("webview/styles/styles.css"));
    const running = cssRules(exec, ".model-menu.running");
    expect(running).toMatch(/cursor:\s*wait/); // wait 态保留（修向①「保留 cursor: wait」）
    expect(running).not.toMatch(/opacity/); // 容器整体压暗退役（B-⑨ .62 摘除即修向①本体）
    expect(cssRules(exec, ".model-menu")).not.toMatch(/opacity/); // 基座零压暗 → 运行中计算值 = 1
  });

  it(".model-menu-locknote 全不透明 + 警示色（提示行 = 行级压暗的唯一原因解释源，完整可读）", () => {
    const exec = stripCssComments(read("webview/styles/styles.css"));
    const note = cssRules(exec, ".model-menu-locknote");
    expect(note).toMatch(/opacity:\s*1/); // 全不透明（.model-note 族 0.7 压暗不入本类——正文「全不透明完整可读」）
    expect(note).toMatch(/color:\s*var\(--sd-warning\)/); // 警示色承「有意锁定」信号（非「渲染坏了」）
  });
});

describe("Issue #175 ② 渲染挂点：运行中开菜单提示行在位（zh 缺省文案 + .model-note 族同槽）", () => {
  it("streaming 中开菜单：提示行注入且文案正确；槽位 = #model-search 后一槽；行级锁定组合在位", () => {
    sendModels(FIXTURE);
    setRunState("streaming");
    openMenu();
    const note = modelMenuEl().querySelector(".model-menu-locknote") as HTMLElement | null;
    expect(note).not.toBeNull();
    expect(note?.textContent).toBe("回复进行中，暂不能切换模型"); // d() 单源（zh-CN 缺省包）
    // 挂载位（研发定夺，任务单留痕）：搜索框后一槽 = .model-note 族同槽——原因解释紧贴其下被锁定的列表
    const children = modelMenuEl().children;
    expect((children[0] as HTMLElement).id).toBe("model-search"); // 搜索框保持首子（键盘直达口径不动）
    expect(children[1]).toBe(note);
    // 组合信令（修向③）：行级压暗 + pin 钮同锁保持——提示行解释原因，行级锁定承载语义
    const row = modelMenuEl().querySelector(".model-item") as HTMLElement;
    expect(row.getAttribute("aria-disabled")).toBe("true");
    expect(row.className).toContain("model-item-locked");
    expect((row.querySelector(".model-item-pin") as HTMLElement).getAttribute("aria-disabled")).toBe("true");
    closeMenu();
    setRunState("idle");
  });
});

describe("Issue #175 ② 翻转挂点：提示行随 run_state 翻转挂/摘（在开菜单就地同步）", () => {
  it("idle 开菜单零提示行 → streaming 就地挂（零重渲染：搜索框节点同一性）→ starting 幂等单行 → aborted 摘零残留", () => {
    sendModels(FIXTURE);
    setRunState("idle");
    openMenu();
    expect(notes()).toHaveLength(0); // idle 零提示行（非运行态零变化回归）
    const searchBefore = document.getElementById("model-search");
    setRunState("streaming");
    expect(notes()).toHaveLength(1); // 翻转挂点就地挂载（applyModelMenuLockState 单源——勿第三挂点分叉）
    expect(notes()[0].textContent).toBe("回复进行中，暂不能切换模型");
    expect(modelMenuEl().children[1]).toBe(notes()[0]); // 槽位与渲染挂点一致（双挂点零分叉）
    expect(document.getElementById("model-search")).toBe(searchBefore); // 零重渲染（#80 焦点保持口径同源）
    expect((modelMenuEl().querySelector(".model-item") as HTMLElement).getAttribute("aria-disabled")).toBe("true"); // 行锁同步挂
    setRunState("starting"); // running 态内再翻转
    expect(notes()).toHaveLength(1); // 幂等：running 态内翻转零叠加
    setRunState("aborted");
    expect(notes()).toHaveLength(0); // 回非运行态摘除
    expect((modelMenuEl().querySelector(".model-item") as HTMLElement).getAttribute("aria-disabled")).toBeNull(); // 行锁同步摘
    setRunState("idle");
    closeMenu();
  });
});

describe("Issue #175 ② en 包文案（d() 单源——两包同键）", () => {
  it("en locale 下运行中开菜单：提示行文案 = en 包对应键", () => {
    setLocale("en");
    sendModels(FIXTURE);
    setRunState("streaming");
    openMenu();
    const note = modelMenuEl().querySelector(".model-menu-locknote") as HTMLElement;
    expect(note.textContent).toBe("A reply is in progress — models can't be switched right now");
    closeMenu();
    setRunState("idle");
  });
});

describe("Issue #175 ② idle 零变化回归（非运行态零提示行）", () => {
  it("idle 开菜单：零 locknote 节点 + 开面结构零变化 + 在开重渲染（models_list 刷新）仍零注入", () => {
    sendModels(FIXTURE);
    setRunState("idle");
    openMenu();
    expect(notes()).toHaveLength(0);
    expect((modelMenuEl().children[0] as HTMLElement).id).toBe("model-search"); // 开面结构零变化（搜索框首子）
    sendModels(FIXTURE); // 在开菜单重渲染（applyModelsList → renderModelMenu 渲染挂点——idle 路径零注入）
    expect(notes()).toHaveLength(0);
    closeMenu();
  });
});

describe("Issue #175 ④ 源码锚：挂/摘同源双挂点零分叉（勿第三挂点）+ d() 单源消费", () => {
  it("modelMenu.ts：mount 调用恰 2 处（渲染 + 翻转挂点各一）/ unmount 恰 1 处；i18n 键与两包文本在位", () => {
    const src = read("webview/main/modelMenu.ts");
    // 调用形锚（含 `();` 的调用点——定义签名与注释不携带该形态，第三挂点分叉/挂点丢失即红）
    // \b 词界锚：unmount 调用内含 mount 子串——词界隔离后 mount 计数不受 unmount 污染
    expect((src.match(/\bmountModelMenuRunningNote\(\);/g) ?? []).length).toBe(2);
    expect((src.match(/\bunmountModelMenuRunningNote\(\);/g) ?? []).length).toBe(1);
    expect(src).toContain('note.textContent = d("model.menu.lockedNote");'); // d() 单源消费点
    const i18nSrc = read("webview/i18n.ts");
    expect(i18nSrc).toContain('"model.menu.lockedNote",'); // 键表新键
    expect(i18nSrc).toContain('"回复进行中，暂不能切换模型",'); // zh-CN 缺省包
    expect(i18nSrc).toContain('"A reply is in progress — models can\'t be switched right now",'); // en 包
  });
});
