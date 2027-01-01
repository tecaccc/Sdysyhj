// 批 M1（TASK-074）webview 面单测——模型菜单核心四连消费面（#131 分组 / #132 行内 pin /
// #133 通配搜索 / #134 Home/End + 渐进渲染；#130 宿主面在 host-models-backfill.test.ts）。
//   · #131 归组稳定性（组间首次出现序、组内 pi 序）+ 组头品牌图标（.model-group-icon > svg；
//     置顶组头纯文本）+ 键盘导航跨组只落模型行（组头非可选集成员——↑/↓/End 序 = 展示序）+ 置顶去重；
//   · #132 乐观重排（点击即置顶区首行 + .is-pinned/aria-pressed）→ 协议往返（set_model_pin
//     requestId 非空 UUID）→ ok/false/30s 超时三收敛 + 队列串行（双 pin 单在途）+ 运行态锁
//     （aria-disabled + 零派发）；
//   · #133 `*` 通配（qwen*/*8b/gpt*mini）+ 转义不炸 + 命中分片高亮（.model-item-name-hl、
//     title 兜底保持）+ 非通配路径行为零变化（name 域命中零 label 高亮；#78 模态域不动）
//     + 缓存上限 64 源码锚；
//   · #134 Home/End 直达 + 焦点保持 + 520 夹具渐进渲染（首帧 ≤40 + rAF 分批 + 越界先扩展
//     再高亮 + 过滤重置渐进计数）。
// 挂载口径：model-menu-keyboard 同链路（ChatPanel.getHtml 真实模板 → jsdom body → 冻结入口
// 源码直载；测试文件隔离 = 每文件全新模块图——模型菜单域已拆至 webview/main/modelMenu.ts，
// 经 main.ts import 链装载）。rAF = 手动队列（渐进渲染确定性驱动——drain 帧数即测试侧步进）。
// P-18 判据解耦：首帧批量/超时/缓存上限全部测试侧字面量（40/30_000/64），不 import 实现常量。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, afterEach, describe, expect, it, vi } from "vitest";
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

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-model-m1-"));
const sent: unknown[] = [];
let panel: ChatPanel | null = null;

/** rAF 手动队列（#134 渐进渲染确定性驱动；cancel 按柄移除——closeModelMenu 天折面可判）。 */
const rafHandles = new Map<number, (t: number) => void>();
let rafSeq = 0;
const drainRaf = (frames = 1): void => {
  for (let i = 0; i < frames; i += 1) {
    const entries = [...rafHandles.entries()];
    rafHandles.clear();
    for (const [, cb] of entries) cb(performance.now());
  }
};

beforeAll(async () => {
  const fakeWebview = {
    cspSource: "https://test.vscode-ccdn.net",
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
  (window as unknown as Record<string, unknown>).requestAnimationFrame = (cb: (t: number) => void): number => {
    rafSeq += 1;
    rafHandles.set(rafSeq, cb);
    return rafSeq;
  };
  (window as unknown as Record<string, unknown>).cancelAnimationFrame = (handle: number): void => {
    rafHandles.delete(handle);
  };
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
  vi.useRealTimers();
  if (!modelMenuEl().hidden) document.body.click(); // 关菜单复位（含渐进 rAF 天折）
  rafHandles.clear();
  setRunState("idle");
});

const modelBtnEl = (): HTMLButtonElement => document.getElementById("model-selector") as HTMLButtonElement;
const modelMenuEl = (): HTMLElement => document.getElementById("model-menu") as HTMLElement;
const searchEl = (): HTMLInputElement => document.getElementById("model-search") as HTMLInputElement;
const rows = (): HTMLElement[] => [...modelMenuEl().querySelectorAll(".model-item")] as HTMLElement[];
const activeRow = (): HTMLElement | null => modelMenuEl().querySelector(".model-item-active");
const groupLabels = (): string[] =>
    // 【批 M2 重锚（#141）】组头 textContent 混入兜底图标文本（未收录 provider 组头现渲染
    // .provider-icon-letter 首字母 span）——显示名断言语义保持：剥 .model-group-icon 装饰段取文本。
    [...modelMenuEl().querySelectorAll(".model-group-label")].map((n) =>
      [...n.childNodes]
        .filter((ch) => !(ch instanceof Element && ch.classList.contains("model-group-icon")))
        .map((ch) => ch.textContent ?? "")
        .join("")
    );
const rowByRef = (ref: string): HTMLElement | null => modelMenuEl().querySelector(`.model-item[data-model-ref="${ref}"]`);

function sendConfig(pinnedModels?: string[]): void {
  window.dispatchEvent(
    new MessageEvent("message", {
      data: { kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", ...(pinnedModels !== undefined ? { pinnedModels } : {}) },
    })
  );
}
function sendModels(models: unknown[]): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "models_list", models } }));
}
function setRunState(state: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
}
function sendPinResult(requestId: string, ok: boolean, pinnedModels?: string[]): void {
  window.dispatchEvent(
    new MessageEvent("message", { data: { kind: "model_pin_result", requestId, ok, ...(pinnedModels !== undefined ? { pinnedModels } : {}) } })
  );
}
const pinSent = (): Array<{ requestId: string; provider: string; modelId: string; pinned: boolean }> =>
  sent.filter((m): m is { requestId: string; provider: string; modelId: string; pinned: boolean } => (m as { kind?: string }).kind === "set_model_pin");
const toasts = (): string[] => [...document.querySelectorAll(".toast")].map((t) => t.textContent ?? "");

function openMenu(): void {
  if (!modelMenuEl().hidden) modelBtnEl().click();
  modelBtnEl().click();
}
function pressSearchKey(key: string): boolean {
  return searchEl().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
}

/** #131 归组夹具（B/A 交错——组间首次出现序 + 组内 pi 序双可判）。 */
const MIXED = [
  { id: "x", provider: "provB", name: "B X" },
  { id: "y", provider: "provA", name: "A Y" },
  { id: "z", provider: "provB", name: "B Z" },
  { id: "w", provider: "provA", name: "A W" },
];

describe("Issue #131 按 provider 分组（组头品牌图标 + 显示名；键盘跨组只落模型行）", () => {
  it("归组稳定性：组间首次出现序（B 先于 A）+ 组内保持 pi 返回序；组头带品牌图标", () => {
    setRunState("idle");
    sendConfig();
    sendModels(MIXED);
    openMenu();
    expect(groupLabels()).toEqual(["provB", "provA"]);
    // 组内 pi 序（B 组 x→z；A 组 y→w）
    expect(rows().map((r) => r.getAttribute("data-model-ref"))).toEqual(["provB/x", "provB/z", "provA/y", "provA/w"]);
    // 组头 = 品牌图标 + 显示名（.model-group-icon > svg；#128 providerIconNode 消费面）
    const icons = [...modelMenuEl().querySelectorAll(".model-group-icon")] as HTMLElement[];
    expect(icons).toHaveLength(2);
    // 【批 M2 重锚（#141）】未知 provider fixture（provB/provA 未收录）组头装饰根 = 兜底三态
    // 首字母 span（芯片 glyph 降驻纯符号/空串态）；已知 provider 组头品牌 glyph 断言在
    // provider-icon-chain.test.ts「三消费位尺寸一致」（组头位 svg width=13）。
    for (const icon of icons) expect(icon.firstElementChild).toBeTruthy();
    expect(groupLabels()[0]).toBe("provB"); // 显示名 = provider 原文
  });

  it("置顶分组保持前置：置顶组头纯文本（无品牌图标）+ 命中项不重复出现在分组段", () => {
    sendConfig(["provA/w"]);
    sendModels(MIXED);
    openMenu();
    expect(groupLabels()).toEqual(["置顶", "provB", "provA"]);
    const pinnedHeader = modelMenuEl().querySelector(".model-group-label") as HTMLElement;
    expect(pinnedHeader.querySelector(".model-group-icon")).toBeNull(); // 置顶组头无品牌图标
    expect(modelMenuEl().querySelectorAll('.model-item[data-model-ref="provA/w"]').length).toBe(1); // 置顶去重（不重复入组）
    expect(rows().map((r) => r.getAttribute("data-model-ref"))).toEqual(["provA/w", "provB/x", "provB/z", "provA/y"]);
  });

  it("键盘导航跨组：↑/↓ 序 = 展示序（置顶段行 → 全部段行），组头永不高亮、Enter 选中模型行", () => {
    sendConfig(["provA/w"]);
    sendModels(MIXED);
    openMenu();
    const seq: string[] = [];
    for (let i = 0; i < 4; i += 1) {
      seq.push(activeRow()?.getAttribute("data-model-ref") ?? "");
      if (i < 3) pressSearchKey("ArrowDown");
    }
    expect(seq).toEqual(["provA/w", "provB/x", "provB/z", "provA/y"]); // 跨组序 = 视觉序（组头跳过）
    sent.length = 0;
    pressSearchKey("Enter");
    const setModel = sent.find((m) => (m as { kind?: string }).kind === "set_model") as { provider: string; modelId: string } | undefined;
    expect(setModel).toMatchObject({ provider: "provA", modelId: "y" }); // Enter 选中 = 高亮模型行（非组头）
    expect(modelMenuEl().hidden).toBe(true);
    setRunState("idle");
  });
});

describe("Issue #132 行内 pin（乐观重排 + 协议往返 + 失败/超时回滚 + 队列串行 + 运行态锁）", () => {
  it("pin 点击 → 乐观重排（置顶区首行 + is-pinned/aria-pressed）+ set_model_pin 派发（requestId 非空 UUID）", () => {
    setRunState("idle");
    sendConfig();
    sendModels(MIXED);
    openMenu();
    sent.length = 0;
    (rowByRef("provA/y")?.querySelector(".model-item-pin") as HTMLElement).click();
    const pins = pinSent();
    expect(pins).toHaveLength(1);
    expect(pins[0]).toMatchObject({ provider: "provA", modelId: "y", pinned: true });
    expect(typeof pins[0].requestId).toBe("string");
    expect(pins[0].requestId.length).toBeGreaterThan(0); // crypto.randomUUID 非空对账键
    // 乐观重排：y 即时入置顶区首行（未待宿主回执）
    expect(rows()[0].getAttribute("data-model-ref")).toBe("provA/y");
    const pinEl = rows()[0].querySelector(".model-item-pin") as HTMLElement;
    expect(pinEl.classList.contains("is-pinned")).toBe(true);
    expect(pinEl.getAttribute("aria-pressed")).toBe("true");
    // 回执 ok → 权威收敛（置顶态保持）+ 队列兑付（零追加派发）
    sendPinResult(pins[0].requestId, true, ["provA/y"]);
    expect(rows()[0].getAttribute("data-model-ref")).toBe("provA/y");
    expect(pinSent()).toHaveLength(1);
  });

  it("结果失败 → 逆操作回滚 + toast（置顶态撤回）", () => {
    setRunState("idle");
    sendConfig();
    sendModels(MIXED);
    openMenu();
    sent.length = 0;
    (rowByRef("provA/y")?.querySelector(".model-item-pin") as HTMLElement).click();
    const requestId = pinSent()[0].requestId;
    sendPinResult(requestId, false);
    // 回滚：y 撤出置顶区（provider 组内原位）+ pin 钮态复位
    expect(rows()[0].getAttribute("data-model-ref")).toBe("provB/x");
    const yRow = rowByRef("provA/y") as HTMLElement;
    const pinEl = yRow.querySelector(".model-item-pin") as HTMLElement;
    expect(pinEl.getAttribute("aria-pressed")).toBe("false");
    expect(toasts().some((t) => t.includes("模型置顶更新失败，已回滚"))).toBe(true);
  });

  it("30s 超时按失败回滚 + toast（回执不达兑底）", async () => {
    vi.useFakeTimers();
    setRunState("idle");
    sendConfig();
    sendModels(MIXED);
    openMenu();
    sent.length = 0;
    (rowByRef("provA/y")?.querySelector(".model-item-pin") as HTMLElement).click();
    expect(pinSent()).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(29_999);
    expect(rows()[0].getAttribute("data-model-ref")).toBe("provA/y"); // 超时窗内置顶态保持（乐观面）
    await vi.advanceTimersByTimeAsync(1);
    expect(rows()[0].getAttribute("data-model-ref")).toBe("provB/x"); // 30s 整——按失败回滚
    expect(pinElOf("provA/y").getAttribute("aria-pressed")).toBe("false");
    expect(toasts().some((t) => t.includes("模型置顶更新超时，已回滚"))).toBe(true);
  });

  it("队列串行：双 pin 单在途（第二条待首条回执兑付方派发）", () => {
    setRunState("idle");
    sendConfig();
    sendModels(MIXED);
    openMenu();
    sent.length = 0;
    (rowByRef("provA/y")?.querySelector(".model-item-pin") as HTMLElement).click();
    (rowByRef("provB/x")?.querySelector(".model-item-pin") as HTMLElement).click();
    expect(pinSent()).toHaveLength(1); // 串行：仅首条在途
    const first = pinSent()[0];
    expect(first).toMatchObject({ modelId: "y", pinned: true });
    sendPinResult(first.requestId, true, ["provA/y", "provB/x"]);
    expect(pinSent()).toHaveLength(2); // 兑付后派发第二条
    expect(pinSent()[1]).toMatchObject({ modelId: "x", pinned: true });
    expect(pinSent()[1].requestId).not.toBe(first.requestId); // 独立对账键
  });

  it("运行态随行锁定（#80 口径：可看不可选）——pin 钮 aria-disabled + 点击零派发", () => {
    sendConfig();
    sendModels(MIXED);
    setRunState("streaming");
    openMenu();
    for (const pin of [...modelMenuEl().querySelectorAll(".model-item-pin")] as HTMLElement[]) {
      expect(pin.getAttribute("aria-disabled")).toBe("true");
    }
    sent.length = 0;
    (rowByRef("provA/y")?.querySelector(".model-item-pin") as HTMLElement).click();
    expect(pinSent()).toHaveLength(0); // 零派发（守卫同源 #80）
    setRunState("idle");
    expect((rowByRef("provA/y")?.querySelector(".model-item-pin") as HTMLElement).getAttribute("aria-disabled")).toBeNull(); // 回 idle 解锁
  });
});

const pinElOf = (ref: string): HTMLElement => rowByRef(ref)?.querySelector(".model-item-pin") as HTMLElement;

describe("Issue #133 通配符搜索（`*` glob 正则 + 命中片段高亮 + 非通配路径零变化）", () => {
  const WILD = [
    { id: "qwen3", provider: "qwen", name: "Qwen3 Coder" },
    { id: "gpt-4o-mini", provider: "openai", name: "GPT 4o mini" },
    { id: "llama-3-8b", provider: "meta", name: "Llama 3 8B" },
    { id: "x.y(v1)", provider: "re+pro", name: "Weird Meta" },
    { id: "visionless", provider: "acme", name: "Plain Model", inputs: ["image"] },
  ];
  /** 【批 P17/#216 重锚】分片契约 fixture：名称缺省行（展示 = id 尾段——命中区间 clip 至展示文本，
   *  分片行为与 #179 同构零变化；名称在位行的零分片退化形态锚定在 model-name-batchP17 /
   *  model-menu-batchO2 ⑤——本套例专注 #133 契约面）。 */
  const WILD_NO_NAME = [
    { id: "qwen3", provider: "qwen" },
    { id: "gpt-4o-mini", provider: "openai" },
    { id: "llama-3-8b", provider: "meta" },
    { id: "x.y(v1)", provider: "re+pro" },
  ];

  it("qwen* / *8b / gpt*mini 类查询命中正确（^…$ 全串锚；分片契约经无名 fixture 锚定）", () => {
    setRunState("idle");
    sendConfig();
    sendModels(WILD_NO_NAME);
    openMenu();
    typeFilter("qwen*");
    expect(rows().map((r) => r.getAttribute("data-model-ref"))).toEqual(["qwen/qwen3"]);
    typeFilter("*8b");
    expect(rows().map((r) => r.getAttribute("data-model-ref"))).toEqual(["meta/llama-3-8b"]);
    typeFilter("openai*mini"); // ^openai.*mini$——label 全串命中
    const hlWild = [...(rows()[0].querySelector(".model-item-name") as HTMLElement).querySelectorAll(".model-item-name-hl")];
    expect(hlWild).toHaveLength(1);
    // 【批 P17/#216 重锚】无名行展示 = id 尾段——label 整串命中区间 clip 至展示段（分片 = 整 id，#179 同构）
    expect(hlWild[0].textContent).toBe("gpt-4o-mini");
    // 通配 name 域命中（label 未匹配 ^gpt）——行呈现零 label 高亮段（区间仅随 label 命中携带）
    typeFilter("gpt*mini");
    expect(rows()).toHaveLength(0); // 无名 fixture 无 name 域——零命中（name 域命中面在下块 WILD 锚）
    document.body.click();
    // 通配 name 域命中（label 未匹配 ^gpt——WILD 名称域正则承接；【批 P17/#216 重锚】
    // 名称在位行展示 = 名称首段零 label 分片——行可见性/匹配行为零变化）
    sendModels(WILD);
    openMenu();
    typeFilter("gpt*mini");
    expect(rows()).toHaveLength(1);
    expect(rows()[0].querySelector(".model-item-name")?.textContent).toBe("GPT 4o mini");
    expect(modelMenuEl().querySelectorAll(".model-item-name-hl").length).toBe(0);
    });

  it("正则元字符转义不炸且按字面匹配（. ( ) + 域）", () => {
    sendModels(WILD);
    openMenu();
    typeFilter("re+pro/x.y*"); // 字面 + 与 . ——非正则量词/任意符（^…$ 全串锚）
    expect(rows().map((r) => r.getAttribute("data-model-ref"))).toEqual(["re+pro/x.y(v1)"]);
    typeFilter("*x.y(v1)"); // 尾段字面（( ) 转义不炸）
    expect(rows().map((r) => r.getAttribute("data-model-ref"))).toEqual(["re+pro/x.y(v1)"]);
    typeFilter("re-pro/x.y*"); // 非字面（+ 为字面非「一或多」）——零命中
    expect(rows()).toHaveLength(0);
    expect(modelMenuEl().textContent).toContain("无匹配模型");
  });

  it("命中片段高亮：label 域命中分片渲染（无名 fixture——展示 = id 尾段分片同构 #179）+ title 兜底保持 + 零 innerHTML 面", () => {
    sendModels(WILD_NO_NAME);
    openMenu();
    typeFilter("gpt");
    const nameEl = rows()[0].querySelector(".model-item-name") as HTMLElement;
    const hl = [...nameEl.querySelectorAll(".model-item-name-hl")] as HTMLElement[];
    expect(hl).toHaveLength(1);
    expect(hl[0].textContent).toBe("gpt");
    // 【批 P17/#216 重锚】无名行主名 = id 尾段（provider 前缀退役——分段拼接全量还原落展示段）
    expect(nameEl.textContent).toBe("gpt-4o-mini");
    expect(nameEl.title).toBe("openai/gpt-4o-mini"); // #95 title 兜底保全完整 ref（悬停显全名）
    // 通配 label 域命中 = 整串单区间（^…$ 全串锚——clip 至展示段：分片 = 整 id）
    typeFilter("openai*mini");
    const hlWild = [...(rows()[0].querySelector(".model-item-name") as HTMLElement).querySelectorAll(".model-item-name-hl")];
    expect(hlWild).toHaveLength(1);
    expect(hlWild[0].textContent).toBe("gpt-4o-mini");
    // 通配 name 域命中（label 未匹配 ^gpt）——无名 fixture 零命中（name 域零分片面在上块 WILD 锚）
    typeFilter("gpt*mini");
    expect(rows()).toHaveLength(0);
  });

  it("非通配路径行为零变化：name 域命中零 label 高亮 + #78 模态域保持 + 通配域不含模态", () => {
    sendModels(WILD);
    openMenu();
    typeFilter("plain"); // name 域命中（大小写不敏感；label 无该词——id/provider 零交叠）
    expect(rows().map((r) => r.getAttribute("data-model-ref"))).toEqual(["acme/visionless"]);
    expect(modelMenuEl().querySelectorAll(".model-item-name-hl").length).toBe(0); // label 未命中——零高亮段（回归面）
    typeFilter("image"); // #78 模态域（inputs）——非通配路径保持命中
    expect(rows().map((r) => r.getAttribute("data-model-ref"))).toEqual(["acme/visionless"]);
    typeFilter("imag*"); // 通配域 = provider/id 与 name（spec 明示；模态域不动）——零命中
    expect(rows()).toHaveLength(0);
  });

  it("正则缓存上限 64 全清（源码锚——P-18：测试侧字面量，不 import 实现常量）", () => {
    const src = read("webview/main/modelMenu.ts");
    expect(src).toMatch(/MODEL_SEARCH_REGEX_CACHE_MAX = 64/);
    expect(src).toMatch(/modelSearchRegexCache\.size >= MODEL_SEARCH_REGEX_CACHE_MAX[\s\S]{0,80}modelSearchRegexCache\.clear\(\)/); // 上限全清（非逐出）
  });
});

function typeFilter(text: string): void {
  const search = searchEl();
  search.value = text;
  search.dispatchEvent(new Event("input", { bubbles: true }));
}

describe("Issue #134 Home/End 直达 + 长列表渐进渲染（首帧批量 + rAF 分批 + 越界扩展 + 过滤重置）", () => {
  const THREE = [
    { id: "a", provider: "mock", name: "A" },
    { id: "b", provider: "mock", name: "B" },
    { id: "c", provider: "mock", name: "C" },
  ];
  /** 520 夹具（Issue 验收 1「大列表 500+」口径）。 */
  const bigModels = (): unknown[] => Array.from({ length: 520 }, (_, i) => ({ id: `m${i}`, provider: "mock", name: `Mock ${i}` }));
  const ref = (i: number): string => `mock/m${i}`;

  it("Home/End 直达首末 + 焦点保持（#97 键盘协议同源扩展）", () => {
    setRunState("idle");
    sendConfig();
    sendModels(THREE);
    openMenu();
    pressSearchKey("ArrowDown"); // 高亮次项
    expect(activeRow()?.getAttribute("data-model-ref")).toBe("mock/b");
    expect(pressSearchKey("Home")).toBe(false); // preventDefault（与 ↑/↓ 同源让位）
    expect(activeRow()?.getAttribute("data-model-ref")).toBe("mock/a"); // 直达首项
    pressSearchKey("End");
    expect(activeRow()?.getAttribute("data-model-ref")).toBe("mock/c"); // 直达末项
    expect(document.activeElement === searchEl()).toBe(true); // 焦点保持口径不变（搜索框节点不重建）
  });

  it("520 夹具：首帧 DOM 行数 ≤ 首帧批量（40）；余量 rAF 分批到达；关闭天折在途分批", () => {
    setRunState("idle");
    sendConfig();
    sendModels(bigModels());
    openMenu();
    expect(rows().length).toBeLessThanOrEqual(40); // 验收 1：首帧 ≤ 首帧批量（测试侧字面量 P-18）
    expect(rows().length).toBeGreaterThan(0);
    const afterFirst = rows().length;
    drainRaf(1);
    expect(rows().length).toBeGreaterThan(afterFirst); // 后续分批到达
    drainRaf(60); // 520/自适应步长——足量帧后全量
    expect(rows()).toHaveLength(520);
    // 关闭即天折：重开首帧回到批量内（渐进计数随重渲染重置）
    document.body.click();
    openMenu();
    expect(rows().length).toBeLessThanOrEqual(40);
  });

  it("键盘越过已渲染边界：先扩展到目标行再高亮（End 直达末行——零 rAF 帧消耗同步扩展）", () => {
    sendModels(bigModels());
    openMenu();
    expect(rows().length).toBeLessThanOrEqual(40);
    pressSearchKey("End");
    expect(activeRow()?.getAttribute("data-model-ref")).toBe(ref(519)); // 末行高亮（已同步扩展）
    expect(rows()).toHaveLength(520); // 越界即扩展至目标（不待 rAF 分批）
    pressSearchKey("Home");
    expect(activeRow()?.getAttribute("data-model-ref")).toBe(ref(0));
  });

  it("搜索过滤后渐进计数重置（重渲染面首帧重归批量内）", () => {
    sendModels(bigModels());
    openMenu();
    drainRaf(60);
    expect(rows()).toHaveLength(520); // 全量在位
    typeFilter("m"); // 全量命中 → 重渲染
    expect(rows().length).toBeLessThanOrEqual(40); // 渐进计数重置（spec 口径）
    drainRaf(60);
    expect(rows()).toHaveLength(520);
    typeFilter("m51"); // 11 命中（m51 + m510..m519）——批量内即时全量
    expect(rows()).toHaveLength(11);
    expect(rafHandles.size).toBe(0); // 批量内完成——零分批在途
  });
});
