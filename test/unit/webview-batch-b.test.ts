// Issue #58 批次 B（TASK-034）webview 层单测——B-⑧ 一键压缩入口（按钮形态）+ B-⑨ 模型选择器增强：
//   B-⑧（核验结论 = pi RPC compact 支持 → 全功能按钮形态）：
//     · #btn-compact 迁卡（【#116 重锚】usage-line 旁挂 → #usage-card 卡尾动作行；chatPanel 模板零改动——webview 层手术创建，
//       批次 A 同口径）；
//     · 点击 post request_compact（非 new_session——核验结论形态判据）；disabled 兑底幂等；
//     · busy 态 = compaction_start/end 事件翻译的 toast 文本联动（宿主零新增协议事件 →
//       webview 侧 toast 接入点同文判定，与 piBridge 翻译双面同源收敛）；
//     · running 态禁用（pi compact 先 abort 当前运行，误触即中断）；失败路径（error 卡）busy 收敛。
//   B-⑨：
//     · 菜单顶部搜索框（按名称/provider 即时过滤 modelsCache；空 = 全量；无匹配注记；
//       Enter 不选中不发送，Esc 就地关闭）；
//     · 预设 pin 置顶分组：宿主 config.pinnedModels 载荷透传（旧 host 不发 → 缺省 = 无置顶分组）；
//       命中按配置序置顶；未命中/重复引用不杜撰不重复；切换仍走既有 set_model 零新增语义；
//     · 运行中菜单整体 wait 态（.running 类切换——A-② #model-selector.running 同口径仅样式）。
// R-48 教训锚定：交互行为判据 = 消息载荷（request_compact/set_model objects）+ DOM 状态
//   （hidden/disabled/aria/类）双面，不以样式为唯一判据；CSS 契约静态断言（#D-10 口径）。
// 挂载口径：ChatPanel.getHtml 真实模板 → jsdom body → 冻结入口源码直载（composer-batch-a.test.ts 同链路）。
// P-10 变异自证红点（/tmp 备份→变异→跑→还原，零仓库污染，留痕 docs/tasks/TASK-034-batchB-host.md）：
//   变异 3「去搜索过滤」= filterModels 恒返回全量 → B-⑨ 过滤用例红；
//   变异 4「去 pin 置顶」= renderModelMenu 删 pinnedHits 分组 → B-⑨ pin 置顶用例红。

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
// import.meta.url（file://）做字符串归一（先例 = test/unit/composer-batch-a.test.ts 同口径）。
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

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-webview-b-"));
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

const usageEl = (): HTMLElement => document.getElementById("usage-line") as HTMLElement;
const compactBtn = (): HTMLButtonElement => document.getElementById("btn-compact") as HTMLButtonElement;
/** 【#116 重锚】迁卡后钮宿 #usage-card——DOM 挂载以卡渲染（renderUsageCard）为前提；开卡幂等。 */
function ensureUsageCardOpen(): HTMLButtonElement {
  const card = document.getElementById("usage-card") as HTMLElement;
  if (card.hidden) usageEl().click();
  return compactBtn();
}
const modelBtnEl = (): HTMLButtonElement => document.getElementById("model-selector") as HTMLButtonElement;
const modelMenuEl = (): HTMLElement => document.getElementById("model-menu") as HTMLElement;

function setRunState(state: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
}

function sendToast(text: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "toast", text } }));
}

function sendConfig(pinnedModels?: string[]): void {
  window.dispatchEvent(
    new MessageEvent("message", {
      data: {
        kind: "config",
        tailLines: 200,
        sendMode: "steer",
        workspaceLabel: "w",
        ...(pinnedModels !== undefined ? { pinnedModels } : {}),
      },
    })
  );
}

function sendModels(models: Array<{ id: string; provider: string; name?: string; reasoning?: boolean }>): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "models_list", models } }));
}

function messageKinds(): string[] {
  return sent.map((m) => (m as { kind?: string }).kind ?? "");
}

const MODELS_FIXTURE = [
  { id: "alpha", provider: "mock", name: "Mock Alpha" },
  { id: "beta", provider: "mock", name: "Mock Beta" },
  { id: "sonnet", provider: "anthropic", name: "Claude Sonnet" },
];

// ---------- B-⑧ 一键压缩入口 ----------

describe("B-⑧ 一键压缩：【#116 重锚】卡尾动作行形态（全功能路径——核验结论支持；钮迁 #usage-card）", () => {
  it("【#116 重锚】#btn-compact 迁卡尾动作行（.usage-card-actions 整宽殿后）；chatPanel 模板零改动（写域纪律）；图标 + 文字标签双承载", () => {
    const btn = ensureUsageCardOpen();
    expect(btn).not.toBeNull();
    expect(btn.closest("#usage-card")).not.toBeNull(); // 宿卡非宿行（旁挂退役）
    expect(btn.closest(".usage-card-actions")).not.toBeNull(); // 卡尾动作行
    expect(usageEl().nextElementSibling?.id).not.toBe("btn-compact"); // 旁挂位退役锄
    expect(read("src/panel/chatPanel.ts")).not.toContain('id="btn-compact"');
    // 【#116】卡内整宽动作行恢复文字标签（旁挂时代行内空间紧故图标单源）；单 SVG 承载图形面
    expect(btn.querySelectorAll("svg").length).toBe(1);
    expect(btn.querySelector(".btn-compact-label")?.textContent).toBe("压缩上下文");
    expect(btn.getAttribute("aria-label")).toBe("压缩上下文");
    expect(btn.disabled).toBe(false); // idle 常态可用
  });

  it("点击 post request_compact（核验结论形态判据——非 new_session 降级路径）；在途 disabled 兑底幂等", () => {
    sent.length = 0;
    ensureUsageCardOpen().click();
    const kinds = messageKinds();
    expect(kinds).toContain("request_compact");
    expect(kinds).not.toContain("new_session"); // 降级路径未启用（核验 = 支持）
    // disabled 兑底：jsdom .click() 可穿透 disabled，此处兼容断言（生产浏览器 disabled 本身不激活）
    const btn = compactBtn();
    btn.disabled = true;
    btn.click();
    expect(messageKinds().filter((k) => k === "request_compact")).toHaveLength(1);
    btn.disabled = false;
  });

  it("busy 态：compaction_start toast（宿主翻译同文）→ 压缩中… 禁用 +【#116】标签同步；compaction_end 完成 toast → 复位", () => {
    ensureUsageCardOpen();
    sendToast("上下文压缩中…");
    const btn = compactBtn();
    expect(btn.disabled).toBe(true);
    expect(btn.title).toBe("上下文压缩中…");
    expect(btn.querySelector(".btn-compact-label")?.textContent).toBe("上下文压缩中…"); // 【#116】标签三态同步
    expect(btn.classList.contains("compacting")).toBe(true);
    sendToast("上下文压缩完成");
    expect(btn.disabled).toBe(false);
    expect(btn.title).toBe("压缩上下文（生成前情摘要释放窗口）");
    expect(btn.querySelector(".btn-compact-label")?.textContent).toBe("压缩上下文"); // 【#116】复位标签
    expect(btn.classList.contains("compacting")).toBe(false);
  });

  it("失败/中止路径：compaction_end 失败 toast（原文首行）/已中止/宿主 error 卡均收敛 busy 态", () => {
    ensureUsageCardOpen();
    sendToast("上下文压缩中…");
    expect(compactBtn().disabled).toBe(true);
    sendToast("上下文压缩失败：Compaction failed: Already compacted");
    expect(compactBtn().disabled).toBe(false);
    // error 卡到达即收敛（RPC 拒绝时 pi 不补发 compaction_end）
    sendToast("上下文压缩中…");
    expect(compactBtn().disabled).toBe(true);
    window.dispatchEvent(
      new MessageEvent("message", { data: { kind: "error", message: "上下文压缩失败：Nothing to compact" } })
    );
    expect(compactBtn().disabled).toBe(false);
    // 已中止（abort 通道）
    sendToast("上下文压缩中…");
    sendToast("上下文压缩已中止");
    expect(compactBtn().disabled).toBe(false);
  });

  it("running 态禁用（pi compact 先 abort 当前运行——误触即中断）+【#116】标签同步；回 idle 复位", () => {
    sent.length = 0; // 用例隔离：清此前用例的载荷残留
    ensureUsageCardOpen();
    setRunState("streaming");
    expect(compactBtn().disabled).toBe(true);
    expect(compactBtn().title).toContain("运行中不可压缩");
    expect(compactBtn().querySelector(".btn-compact-label")?.textContent).toBe("运行中不可压缩"); // 【#116】标签三态同步
    compactBtn().click(); // 禁用面零派发
    expect(messageKinds().filter((k) => k === "request_compact")).toHaveLength(0);
    setRunState("idle");
    expect(compactBtn().disabled).toBe(false);
    expect(compactBtn().title).toBe("压缩上下文（生成前情摘要释放窗口）");
  });

  it("【#116/#186 重锚】CSS 契约：次级钮族 ghost 化形态（透明底 + fg 图标/文字 + hover hover-fill + busy 提示色 + 禁用降权；--sd-* 引用零裸色）", () => {
    const css = read("webview/styles/styles.css");
    // 【Issue #186（批 P1）重锚】次级钮族实底退役：--sd-btn-secondary(-fg/-hover) →
    // 透明底 + fg 图标/文字 + hover --sd-hover-fill（#68 单色阶梯；token 随消费归零退役）。
    expect(cssRules(css, "#btn-compact")).toMatch(/background:\s*transparent/); // 次级钮族 ghost 化（.settings-head-btn 同源）
    expect(cssRules(css, "#btn-compact")).toMatch(/color:\s*var\(--sd-fg\)/);
    expect(cssRules(css, "#btn-compact:hover:not(:disabled)")).toMatch(/background:\s*var\(--sd-hover-fill\)/); // hover 面随族回归单色阶梯
    expect(cssRules(css, ".usage-card-actions")).toMatch(/border-top:\s*1px solid var\(--sd-border-subtle\)/); // 动作行分隔线
    expect(cssRules(css, "#btn-compact.compacting")).toMatch(/color:\s*var\(--sd-accent\)/); // busy 提示色保持
    expect(cssRules(css, "#btn-compact:disabled")).toMatch(/opacity:\s*0\.45/); // 禁用降权保持
  });
});

// ---------- B-⑨ 模型选择器增强 ----------

describe("B-⑨ 菜单搜索：顶部搜索框 + 即时过滤", () => {
  it("菜单打开即渲染搜索框（顶部首位）；打开即聚焦；关闭即复位过滤词", () => {
    setRunState("idle");
    modelBtnEl().click();
    const menu = modelMenuEl();
    expect(menu.hidden).toBe(false);
    const search = menu.querySelector("#model-search") as HTMLInputElement;
    expect(menu.firstElementChild?.id).toBe("model-search"); // 菜单顶部
    expect(search).not.toBeNull();
    expect(search.getAttribute("aria-label")).toBe("搜索模型");
    expect(document.activeElement === search).toBe(true); // 打开即聚焦（键盘直达）
    // 关闭即复位：再打开过滤词清零
    search.value = "beta";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    document.body.click(); // 菜单外点关闭
    expect(modelMenuEl().hidden).toBe(true);
    modelBtnEl().click();
    const fresh = modelMenuEl().querySelector("#model-search") as HTMLInputElement;
    expect(fresh.value).toBe(""); // 复位（下次打开全新过滤面）
    document.body.click();
  });

  it("即时过滤：按名称/provider 过滤 modelsCache；空 = 全量；大小写不敏感；无匹配注记", () => {
    sendModels(MODELS_FIXTURE);
    modelBtnEl().click();
    const search = modelMenuEl().querySelector("#model-search") as HTMLInputElement;
    // 空 = 全量（三 fixture 全在场）
    expect(modelMenuEl().querySelectorAll(".model-item").length).toBe(3);
    // provider/id 子串过滤
    search.value = "sonnet";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    const items = [...modelMenuEl().querySelectorAll(".model-item-name")].map((n) => n.textContent);
    expect(items.length).toBe(1);
    expect(items[0]).toBe("Claude Sonnet"); // 【批 P17/#216 重锚】行主名 = 名称首段（provider/id 过滤域不动）
    // name 字段过滤 + 大小写不敏感
    search.value = "MOCK ALPHA";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    expect([...modelMenuEl().querySelectorAll(".model-item")].length).toBe(1);
    // 无匹配 → 注记（不杜撰条目）
    search.value = "不存在的模型xyz";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    expect(modelMenuEl().querySelectorAll(".model-item").length).toBe(0);
    expect(modelMenuEl().textContent).toContain("无匹配模型");
    // 清空 → 全量恢复
    search.value = "";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    expect(modelMenuEl().querySelectorAll(".model-item").length).toBe(3);
    document.body.click();
  });

  it("键盘语义【#97/U-06 重锚】：无高亮面（无匹配过滤）Enter 无操作零派发；Esc 就地关闭", () => {
    // 【#97 重锚归因】原断言锚定「Enter 不选中不发送（零 prompt/set_model 派发）」——该行为
    // 本体即 Issue #97 修复面（原注释自认「Enter 在搜索框无选中语义」）；#97 后 Enter 语义 =
    // 无高亮无操作 / 有高亮选中派发（与 click 同源——定向断言在 model-menu-keyboard.test.ts
    // ②-1/②-2）。重锚断言语义不减：零派发判据改锚无高亮面（无匹配过滤），prompt 误发零判据保留。
    sendModels(MODELS_FIXTURE);
    modelBtnEl().click();
    const search = modelMenuEl().querySelector("#model-search") as HTMLInputElement;
    // 无匹配过滤 → 无高亮（Enter 无操作面）
    search.value = "不存在的模型xyz";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    expect(modelMenuEl().querySelectorAll(".model-item").length).toBe(0);
    sent.length = 0;
    search.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(messageKinds().filter((k) => k === "prompt" || k === "set_model")).toHaveLength(0);
    expect(modelMenuEl().hidden).toBe(false); // Enter 不关闭（继续过滤交互）
    // 清空过滤恢复全量后 Enter 有高亮 → 选中派发（#97 新语义回归锚——与 click 同源）
    search.value = "";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    sent.length = 0;
    search.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    const setModel = sent.find((m) => (m as { kind?: string }).kind === "set_model") as
      | { provider: string; modelId: string }
      | undefined;
    expect(setModel).toMatchObject({ kind: "set_model", provider: "mock", modelId: "alpha" }); // 默认高亮首项（fixture 序）
    expect(modelMenuEl().hidden).toBe(true); // 选中即关闭（与 click 路径同源）
    // Esc 就地关闭（#97 后新增还焦模型钮——定向断言在 model-menu-keyboard.test.ts ③）
    modelBtnEl().click();
    search.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(modelMenuEl().hidden).toBe(true);
    setRunState("idle");
  });
});

describe("B-⑨ 预设 pin：置顶分组（config.pinnedModels 载荷透传）", () => {
  it("宿主 config 携带 pinnedModels → 命中项按配置序置顶「置顶」分组，其余归「全部模型」", () => {
    sendConfig(["anthropic/sonnet", "mock/beta"]);
    sendModels(MODELS_FIXTURE);
    modelBtnEl().click();
    const labels = [...modelMenuEl().querySelectorAll(".model-group-label")].map((n) =>
      // 【批 M2 重锚（#141）】剥 .model-group-icon 装饰段（未收录 provider 组头现渲染首字母
      // 兜底 span，textContent 混入字母文本）——显示名断言语义保持。
      [...n.childNodes].filter((ch) => !(ch instanceof Element && ch.classList.contains("model-group-icon"))).map((ch) => ch.textContent ?? "").join("")
    );
    // 【批 M1 重锚（#131）】「全部模型」平铺头退役 → provider 分组头（品牌图标 + 显示名）；
    // pin 命中外唯一余项 mock/alpha → 单 mock 组头。
    expect(labels).toEqual(["置顶", "mock"]);
    const items = [...modelMenuEl().querySelectorAll(".model-item-name")].map((n) => n.textContent);
    // 配置序置顶（sonnet 先于 beta，非 modelsCache 序）；【批 P17/#216 重锚】行主名 = 名称首段
    expect(items[0]).toBe("Claude Sonnet");
    expect(items[1]).toBe("Mock Beta");
    expect(items[2]).toBe("Mock Alpha"); // 非命中归全部
    // 切换仍走既有 set_model 通道（零新增语义）：置顶项点击同路由
    sent.length = 0;
    (modelMenuEl().querySelectorAll(".model-item")[0] as HTMLElement).click();
    const setModel = sent.find((m) => (m as { kind?: string }).kind === "set_model") as
      | { provider: string; modelId: string }
      | undefined;
    expect(setModel).toEqual({ kind: "set_model", provider: "anthropic", modelId: "sonnet" });
    expect(modelMenuEl().hidden).toBe(true); // 选择即关闭（既有行为不变）
  });

  it("旧 host 不发 pinnedModels（载荷缺省）→ 无置顶分组（空缺省 = 平铺全量）", () => {
    sendConfig(); // 不携带 pinnedModels 字段
    sendModels(MODELS_FIXTURE);
    modelBtnEl().click();
    // 【批 M1 重锚（#131）】无置顶时不再平铺——全部段按 provider 归组（mock → anthropic，
    // 组间首次出现序）；「无置顶分组」语义 = 「置顶」组头零渲染（pin 语义面零变化）。
    const labels = [...modelMenuEl().querySelectorAll(".model-group-label")].map((n) =>
      // 【批 M2 重锚（#141）】剥 .model-group-icon 装饰段（未收录 provider 组头现渲染首字母
      // 兜底 span，textContent 混入字母文本）——显示名断言语义保持。
      [...n.childNodes].filter((ch) => !(ch instanceof Element && ch.classList.contains("model-group-icon"))).map((ch) => ch.textContent ?? "").join("")
    );
    expect(labels).toEqual(["mock", "anthropic"]);
    expect(labels).not.toContain("置顶");
    expect(modelMenuEl().querySelectorAll(".model-item").length).toBe(3);
    document.body.click();
  });

  it("【批 M1 重锚（#132）】不可用引用警示行呈现 + 重复引用去重（静默忽略 → 警示行可见）", () => {
    sendConfig(["mock/alpha", "不存在/provider", "mock/alpha"]);
    sendModels(MODELS_FIXTURE);
    modelBtnEl().click();
    const labels = [...modelMenuEl().querySelectorAll(".model-group-label")].map((n) =>
      // 【批 M2 重锚（#141）】剥 .model-group-icon 装饰段（未收录 provider 组头现渲染首字母
      // 兜底 span，textContent 混入字母文本）——显示名断言语义保持。
      [...n.childNodes].filter((ch) => !(ch instanceof Element && ch.classList.contains("model-group-icon"))).map((ch) => ch.textContent ?? "").join("")
    );
    // 【批 M1 重锚（#131/#132）】全部段 provider 归组 + 不可用置顶引用不再静默忽略——
    // 置顶区警示行（.model-item-warn，「ref · 当前不可用」）呈现（Issue 132 验收 2）。
    expect(labels).toEqual(["置顶", "mock", "anthropic"]);
    const pinnedNames = [...modelMenuEl().querySelectorAll(".model-item-name")].map((n) => n.textContent);
    expect(pinnedNames.filter((t) => t === "Mock Alpha").length).toBe(1); // 重复去重（【批 P17/#216 重锚】主名 = 名称首段——data-model-ref 键不动，行去重断言语义保持）
    expect(modelMenuEl().querySelectorAll(".model-item").length).toBe(3); // 命中行三（警示行非 .model-item）
    const warns = [...modelMenuEl().querySelectorAll(".model-item-warn")].map((w) => w.textContent);
    expect(warns).toEqual(["不存在/provider · 当前不可用"]); // 警示行（零 emoji——SVG 警示三角）
    document.body.click();
  });

  it("搜索过滤与 pin 归组正交：过滤后命中项仍置顶", () => {
    sendConfig(["mock/beta"]);
    sendModels(MODELS_FIXTURE);
    modelBtnEl().click();
    const search = modelMenuEl().querySelector("#model-search") as HTMLInputElement;
    search.value = "mock";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    // 过滤后 beta（pin 命中）置顶，alpha 归全部
    const labels = [...modelMenuEl().querySelectorAll(".model-group-label")].map((n) =>
      // 【批 M2 重锚（#141）】剥 .model-group-icon 装饰段（未收录 provider 组头现渲染首字母
      // 兜底 span，textContent 混入字母文本）——显示名断言语义保持。
      [...n.childNodes].filter((ch) => !(ch instanceof Element && ch.classList.contains("model-group-icon"))).map((ch) => ch.textContent ?? "").join("")
    );
    // 【批 M1 重锚（#131）】「全部模型」头 → provider 组头（余项 mock/alpha → mock 组）。
    expect(labels).toEqual(["置顶", "mock"]);
    expect([...modelMenuEl().querySelectorAll(".model-item-name")][0].textContent).toBe("Mock Beta"); // 【批 P17/#216 重锚】主名 = 名称首段
    // 过滤掉全部 pin 命中 → 「置顶」组头零渲染（空分组不杜撰；provider 组头随命中项保留——
    // 【批 M1 重锚（#131）】平铺时代零组头判定退役，组头存在性 = 命中行存在性）。
    search.value = "alpha";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    const labels2 = [...modelMenuEl().querySelectorAll(".model-group-label")].map((n) =>
      [...n.childNodes].filter((ch) => !(ch instanceof Element && ch.classList.contains("model-group-icon"))).map((ch) => ch.textContent ?? "").join("")
    );
    expect(labels2).toEqual(["mock"]);
    expect(labels2).not.toContain("置顶");
    document.body.click();
  });

  it("package.json 配置声明：sdysyhj.pinnedModels 数组类型（contributes 合法新增）", () => {
    const pkg = JSON.parse(read("package.json")) as {
      contributes: { configuration: { properties: Record<string, { type: string; default: unknown }> } };
    };
    const prop = pkg.contributes.configuration.properties["sdysyhj.pinnedModels"];
    expect(prop).toBeTruthy();
    expect(prop.type).toBe("array");
    expect(prop.default).toEqual([]);
  });
});

describe("B-⑨ 运行中菜单整体 wait 态（仅样式）", () => {
  it(".running 类切换：starting/streaming 挂载；回 idle/aborted 摘除；CSS 契约 = cursor wait（【批 L 重锚 #175】容器压暗退役）", () => {
    setRunState("idle");
    expect(modelMenuEl().classList.contains("running")).toBe(false);
    setRunState("streaming");
    expect(modelMenuEl().classList.contains("running")).toBe(true);
    setRunState("aborted");
    expect(modelMenuEl().classList.contains("running")).toBe(false);
    setRunState("starting");
    expect(modelMenuEl().classList.contains("running")).toBe(true);
    setRunState("idle");
    expect(modelMenuEl().classList.contains("running")).toBe(false);
    const css = read("webview/styles/styles.css");
    expect(cssRules(css, ".model-menu.running")).toMatch(/cursor:\s*wait/);
    // 【批 L 重锚（Issue #175 信令重设计）】容器整体压暗（opacity .62）退役——运行中打开菜单
    // 整体 62% 半透明被读作「渲染坏了」；锁定信令 = 顶部显式提示行 + 行级压暗组合承载
    // （组合面详断言 = model-menu-running-note.test.ts）。判据剥注释口径：注块先剥离再提取
    // 规则块——注释内提及 opacity 不构成命中/误判。
    const exec = css.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(cssRules(exec, ".model-menu.running")).not.toMatch(/opacity/);
  });
});
