// Issue #58 批次 A（TASK-033）Composer 交互深化单测——纯 webview 层七项（A-①~A-⑦）：
//   A-① placeholder 教学补全：idle 占位符含「! shell 直通」——C-⑩ 落地后实际提示（批次 C
//     随落地去「（规划中）」注记，spec §5）；与 chatPanel 模板 HTML 同文（宿主初始值）+
//     setRunState 运行态复位同文；
//   A-② 模型按钮运行中 wait 态：.running 类切换（cursor:wait + opacity .62 仅样式）；
//   A-③ 上下文计量表：usage-line 升级 <div> 计量表（【#109 重锚】圆形进度指示器照搬——
//     28×28 SVG 双环 + 描边色三档 75/90 --sd-accent/warning/error；线性条/微文本对退役；
//     【#98/U-07 重锚】交互载体 role=button（原 meter 不支持 aria-expanded）、valuenow 族
//     迁环本体 .usage-ring）；数据源 = 既有 usage_info 零协议改动；
//   A-④ 生成速度：usage_info 时间戳差值算 tok/s（running 实时 / 完成定格「上轮 N tok/s」；
//     <10 一位小数；无增量静默隐藏不闪 0）；
//   A-⑤ 停止钮行内化 → Issue #77 合并单钮双态：停止并入 #btn-send（running=停止恒态，
//     幂等 abort + 在途复位）；独立 #btn-stop/对位/让位机制退役——细粒度断言在
//     input-area.test.ts + merge-send-stop.test.ts；
//   A-⑥ 队列条目可视化：running follow-up 发送即时入列本地状态（chip 形态 + 上移/下移/移除/
//     转 steer 单发）；消息流 user_message 出列；正常收敛即时投递；停止后保留至下次运行
//     （#46 语义对齐）；steer 即发不占列；setState 持久化；
//   A-⑦ 草稿搁置：搁置（清空输入框 + 草稿行）+ 恢复两两交换零丢失（含 chip 附件与粘贴原文）
//     + 上限 20 + 删除 5s undo toast。
// R-48 教训：交互行为均设判据锚（消息载荷 / DOM 状态 / state 快照三面），不以样式为唯一判据。
// P-10 变异自证红点（/tmp 备份→变异→跑→还原，零仓库污染，结果留痕 docs/tasks/TASK-033-batchA-composer.md）：
//   变异 1「去队列入列」= sendInput 删 followUp 入列分支 → A-⑥ 用例红；
//   变异 2「去草稿交换」= restoreDraft 恢复前不保存当前输入 → A-⑦ 交换零丢失用例红。
// 挂载口径：ChatPanel.getHtml 真实模板（placeholder 域双源）→ jsdom body → 冻结入口源码直载
// （input-area.test.ts 同链路；测试文件隔离 = 每文件全新模块图）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

/** 提取全部同名选择器规则块合并文本（多块选择器断言面；cssRule 单块局限先例见 input-area ④）。 */
function cssRules(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return (css.match(new RegExp(`${escaped}\\s*\\{[^}]*\\}`, "g")) ?? []).join("\n");
}

// ---------- 挂载：真实 getHtml 模板 + 冻结入口源码直载 ----------

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-composer-a-"));
/** webview → 宿主协议消息（acquireVsCodeApi stub 捕获） */
const sent: unknown[] = [];
/** setState 快照（A-⑥/A-⑦ 持久化断言面） */
const stateSnapshots: unknown[] = [];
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
  (window as unknown as Record<string, unknown>).requestAnimationFrame = (cb: (t: number) => void) =>
    setTimeout(() => cb(Date.now()), 0);
  (window as unknown as Record<string, unknown>).acquireVsCodeApi = () => ({
    postMessage: (m: unknown): void => {
      sent.push(structuredClone(m));
    },
    getState: (): undefined => undefined,
    setState: (s: unknown): void => {
      stateSnapshots.push(structuredClone(s));
    },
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
const sendModeEl = (): HTMLSelectElement => document.getElementById("send-mode") as HTMLSelectElement;
// Issue #107：状态行整行退役——A-④ 速度可见面重锚至用量指示 hover title（usageTitleText
// 聚合段「生成速度：N tok/s」；usage-line 元素在 main.ts A-③ 手术由 span 升级 div，id 原样）。
const usageTitle = (): string => (document.getElementById("usage-line") as HTMLElement).title;
const modelBtnEl = (): HTMLButtonElement => document.getElementById("model-selector") as HTMLButtonElement;
const usageElm = (): HTMLElement => document.getElementById("usage-line") as HTMLElement;
const queueRowEl = (): HTMLElement => document.getElementById("queue-row") as HTMLElement;
const draftRowEl = (): HTMLElement => document.getElementById("draft-row") as HTMLElement;
const attChipRowEl = (): HTMLElement => document.getElementById("att-chip-row") as HTMLElement;

function setRunState(state: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
}

function typeText(text: string): void {
  inputEl().value = text;
  inputEl().dispatchEvent(new Event("input", { bubbles: true }));
}

/** Issue #77 后 running 态插话/排队唯一按钮外通道：#btn-send 在 running 为停止恒态
 *  （点击 abort），插话/排队由 Enter 承载（FR-CHAT-06 零改动）——A-⑥ 队列面驱动入口。 */
function pressEnter(): void {
  inputEl().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
}

function sendUsage(tokens: number | null, windowTokens: number | null): void {
  window.dispatchEvent(
    new MessageEvent("message", { data: { kind: "usage_info", totalTokens: tokens, contextWindow: windowTokens } })
  );
}

function prompts(): Array<{ kind: string; text: string; mode: string }> {
  return sent.filter((m): m is { kind: string; text: string; mode: string } => (m as { kind?: string }).kind === "prompt");
}

function lastState(): { queue?: Array<{ id: string; text: string; sent: boolean }>; drafts?: Array<{ id: string; text: string; chips: string[] }> } {
  return (stateSnapshots[stateSnapshots.length - 1] ?? {}) as ReturnType<typeof lastState>;
}

/**
 * 队列/草稿复位（A-⑥/A-⑦ 用例间隔离）：队列经 session_reset 权威清空（#121 后已投递
 * 条目本地移除钮 disabled/拒绝——remove click 循环对 sent 条目失效，清队列唯一生产
 * 路径 = 会话切换 reset）、草稿逐条删除（不点撤销，undo toast 由真实 5s 计时器自消；
 * 复位时同步摘除在场 toast 节点防误查）、输入面清空。状态基线确定性 = 断言不被前置用例遗留污染。
 */
function resetComposerFixtures(): void {
  setRunState("idle");
  // Issue #121（U-13）：已投递条目本地移除被拒 → session_reset 权威清队列（生产语义面）
  window.dispatchEvent(
    new MessageEvent("message", { data: { kind: "session_reset", sessionId: "reset-fixture", name: "reset" } })
  );
  for (let guard = 0; guard < 40; guard++) {
    const items = queueRowEl().querySelectorAll(".queue-item");
    if (items.length === 0) break;
    (items[0].querySelector(".queue-remove") as HTMLElement).click();
  }
  for (let guard = 0; guard < 60; guard++) {
    const items = draftRowEl().querySelectorAll(".draft-item");
    if (items.length === 0) break;
    (items[items.length - 1].querySelectorAll(".draft-btn")[1] as HTMLElement).click();
  }
  for (const toast of [...document.querySelectorAll(".undo-toast")]) toast.remove();
  // 输入面清空（chip 行经生产删除钮逐一移除）
  typeText("");
  for (let guard = 0; guard < 40; guard++) {
    const chips = attChipRowEl().querySelectorAll(".att-chip-x");
    if (chips.length === 0) break;
    (chips[0] as HTMLElement).click();
  }
  typeText("");
}

// ---------- A-① placeholder 教学补全 ----------

describe("A-① placeholder 教学补全（! shell 直通提示行；不空指不误导）", () => {
  it("宿主模板初始 placeholder 含「! shell 直通」实际提示（C-⑩ 落地后「规划中」注记清零）", () => {
    expect(inputEl().placeholder).toContain("! shell 直通");
    expect(inputEl().placeholder).not.toContain("规划中"); // 批次 C 随落地更新为实际提示（spec §5）
    // 不空指：@ / / / ! 三入口提示齐备
    expect(inputEl().placeholder).toContain("@ 引用文件");
    expect(inputEl().placeholder).toContain("/ 呼出命令");
  });

  it("宿主模板源与运行态复位同文（双源一致性——setRunState 回 idle 后模板原文恢复）", () => {
    const template = read("src/panel/chatPanel.ts");
    expect(template).toContain("! shell 直通）");
    setRunState("streaming");
    expect(inputEl().placeholder).toContain("插话");
    setRunState("idle");
    expect(inputEl().placeholder).toContain("! shell 直通");
    expect(inputEl().placeholder).not.toContain("规划中");
  });
});

// ---------- A-② 模型按钮运行中 wait 态 ----------

describe("A-② 模型按钮运行中 wait 态（仅样式：cursor:wait + opacity .62）", () => {
  it("idle 无 .running；starting/streaming 挂载；回 idle/aborted 摘除", () => {
    setRunState("idle");
    expect(modelBtnEl().classList.contains("running")).toBe(false);
    setRunState("streaming");
    expect(modelBtnEl().classList.contains("running")).toBe(true);
    setRunState("aborted");
    expect(modelBtnEl().classList.contains("running")).toBe(false);
    setRunState("starting");
    expect(modelBtnEl().classList.contains("running")).toBe(true);
    setRunState("idle");
    expect(modelBtnEl().classList.contains("running")).toBe(false);
  });

  it("CSS 契约：#model-selector.running cursor:wait + opacity .62（零行为改动——点击路由不动）", () => {
    const rule = cssRules(read("webview/styles/styles.css"), "#model-selector.running");
    expect(rule).toMatch(/cursor:\s*wait/);
    expect(rule).toMatch(/opacity:\s*0\.62/);
  });
});

// ---------- A-③ 上下文计量表 ----------

describe("A-③ 上下文计量表（【#109 重锚】圆形进度指示器照搬——线性条+微文本对退役，28×28 SVG 双环；【#98/U-07 重锚】交互载体 role=button；valuenow 族随 #109 迁环本体 .usage-ring）", () => {
  it("usage-line 升级 <div role=button>（【#98/U-07 重锚】原 role=meter——可展开控件挂错角色：meter 不支持 aria-expanded；【#109 重锚】环本体挂 role=meter；零协议改动数据源）", () => {
    const el = usageElm();
    expect(el.tagName).toBe("DIV");
    // Issue #98（U-07）：role=meter → role=button（原断言锚 meter——重锚归因 = Issue #98
    // 裁决：WAI-ARIA 1.2 meter 非交互角色，aria-expanded 不为该角色支持态；AT 不宣告展开语义）
    expect(el.getAttribute("role")).toBe("button");
    // Issue #109：valuenow 族随双环迁 svg.usage-ring（原 .usage-bar-fill 量条——形态替换，
    // #98 语义面保持：meter 语义归内层量值元素）
    const ring = el.querySelector(".usage-ring") as unknown as SVGElement;
    expect(ring.getAttribute("role")).toBe("meter");
    expect(ring.getAttribute("aria-valuemin")).toBe("0");
    expect(ring.getAttribute("aria-valuemax")).toBe("100");
    expect(el.getAttribute("aria-valuemin")).toBeNull(); // 按钮本体不再挂 valuenow 族
    expect(el.getAttribute("aria-valuemax")).toBeNull();
    // Issue #79：可交互展开钮（aria-expanded 承载卡开合态；tabindex 键盘可达）——#98/#109 保留面
    expect(el.getAttribute("aria-expanded")).toBe("false");
    expect(el.getAttribute("tabindex")).toBe("0");
  });

  it("无数据/窗口未知：aria-valuenow 撤除（环本体）+ 底环满环零弧（【#109 重锚】原填充条隐藏 → 空态满环灰；空计量不杜撰）", () => {
    sendUsage(null, 200_000);
    const el = usageElm();
    expect(el.getAttribute("aria-valuetext")).toBeNull(); // 【#122 重锚】按钮本体恒零 valuetext（载体迁环）
    const ring = el.querySelector(".usage-ring") as unknown as SVGElement;
    const fill = el.querySelector(".usage-ring-fill") as unknown as SVGElement;
    expect(ring.getAttribute("aria-valuenow")).toBeNull(); // 【#109 重锚】valuenow 族随环迁移
    expect(ring.getAttribute("aria-valuetext")).toBeNull(); // 【#122 重锚】空态双撤除面随环迁移
    expect(fill.getAttribute("stroke-dashoffset")).toBe("100"); // 零弧（底环满环示空态）
    expect(el.title).toContain("暂无用量数据"); // 【#109 重锚】空态提示 title（不闪 0）
    sendUsage(12_345, null);
    expect(el.getAttribute("aria-valuetext")).toBeNull();
    expect((el.querySelector(".usage-ring") as unknown as SVGElement).getAttribute("aria-valuenow")).toBeNull();
    expect((el.querySelector(".usage-ring") as unknown as SVGElement).getAttribute("aria-valuetext")).toBeNull();
    expect((el.querySelector(".usage-ring-fill") as unknown as SVGElement).getAttribute("stroke-dashoffset")).toBe("100");
  });

  it("常规用量：valuenow 在环本体 + aria-valuetext 全量描述随 #122 迁环本体（meter ∈ 支持角色；按钮载体锄点） + 【#109 重锚】微文本对退役（数值收进 title/valuetext/信息卡）+ dashoffset 95", () => {
    sendUsage(10_000, 200_000);
    const el = usageElm();
    expect((el.querySelector(".usage-ring") as unknown as SVGElement).getAttribute("aria-valuenow")).toBe("5"); // 【#109 重锚】随环迁移
    expect(el.getAttribute("aria-valuenow")).toBeNull(); // 按钮本体零 valuenow 族
    expect((el.querySelector(".usage-ring") as unknown as SVGElement).getAttribute("aria-valuetext")).toContain("10k / 200k (5%)"); // 【#122 重锚】全量描述随环迁移（meter 支持 valuetext；断言语义不变——载体更新）
    expect((el.querySelector(".usage-ring") as unknown as SVGElement).getAttribute("aria-valuetext")).toContain("剩 190k");
    expect(el.getAttribute("aria-valuetext")).toBeNull(); // 【#122 重锚】ARIA 1.2 button ∉ valuetext 支持角色——钮上复活即红
    // Issue #109：可见文本退役（原微文本对 10k/200k 删除——零文本节点；数值入 title）
    // 【批 P6 重锚（TASK-093/#198）】断言面收紧至环本体：usage-line 内新增 #run-elapsed 附段
    // （会话轮耗时秒表——流动态/定格态短窗在位，非 #109 微文本对回潮）；环本体零文本节点
    // = 原判据意图（常驻文本退役）零变化。
    expect(el.querySelector(".usage-label")).toBeNull(); // 【#109 重锚】常驻文本退役
    expect(el.querySelector(".usage-remaining")).toBeNull(); // 元素退役（余量入 aria-valuetext）
    expect((el.querySelector(".usage-ring") as unknown as SVGElement).textContent).toBe(""); // 环本体零文本（原 el.textContent 断言面随 #198 附段收紧至此——intent 不变）
    expect(el.title).toContain("10,000");
    const fill = el.querySelector(".usage-ring-fill") as unknown as SVGElement;
    expect(fill.getAttribute("class")).toBe("usage-ring-fill"); // <75：accent 基档（描边色）
    expect(fill.getAttribute("stroke-dashoffset")).toBe("95"); // (1-5%)*100——【#109 重锚】原 width 5%
  });

  it("三档变色：74% accent / 75% warning / 90% error（描边色类切换判据——【#109 重锚】原背景色）", () => {
    sendUsage(148_000, 200_000); // 74% → accent
    const el = usageElm();
    const fill = el.querySelector(".usage-ring-fill") as unknown as SVGElement;
    expect(fill.getAttribute("class")).toBe("usage-ring-fill");
    sendUsage(160_000, 200_000); // 80% → warning
    expect((el.querySelector(".usage-ring-fill") as unknown as SVGElement).getAttribute("class")).toBe("usage-ring-fill usage-tier-warn");
    sendUsage(190_000, 200_000); // 95% → error
    expect((el.querySelector(".usage-ring-fill") as unknown as SVGElement).getAttribute("class")).toBe("usage-ring-fill usage-tier-error");
    expect((el.querySelector(".usage-ring-fill") as unknown as SVGElement).getAttribute("stroke-dashoffset")).toBe("5");
    // 回落降档（非单调锁定）
    sendUsage(100_000, 200_000);
    expect((el.querySelector(".usage-ring-fill") as unknown as SVGElement).getAttribute("class")).toBe("usage-ring-fill");
  });

  it("CSS 契约：三档 token 描边色源（--sd-accent/warning/error——【#109 重锚】原 background）+ meter 行布局", () => {
    const css = read("webview/styles/styles.css");
    const fillRules = (css.match(/\.usage-ring-fill\s*\{[^}]*\}/g) ?? []).join("\n");
    expect(fillRules).toMatch(/stroke:\s*var\(--sd-accent\)/);
    expect((css.match(/\.usage-ring-fill\.usage-tier-warn\s*\{[^}]*\}/) ?? [""])[0]).toMatch(/stroke:\s*var\(--sd-warning\)/);
    expect((css.match(/\.usage-ring-fill\.usage-tier-error\s*\{[^}]*\}/) ?? [""])[0]).toMatch(/stroke:\s*var\(--sd-error\)/);
    expect((css.match(/\.usage-line\s*\{[^}]*\}/) ?? [""])[0]).toMatch(/display:\s*flex/);
  });
});

// ---------- Issue #98（U-07）：计量表交互载体角色修正（role=meter → button + valuenow 族移位） ----------

describe("Issue #98（U-07）usage 计量表：role=button 承载交互 + valuenow 族移位内层 + aria-expanded 保留", () => {
  it("角色协议：button 挂 aria-expanded/tabindex；环本体 .usage-ring 挂 role=meter + valuenow/min/max/valuetext（【#109 重锚】量条 → 双环；按钮本体零 valuenow 族；【#122 重锚】valuetext 随环）", () => {
    sendUsage(50_000, 200_000);
    const el = usageElm();
    expect(el.getAttribute("role")).toBe("button"); // 【#98】可展开交互控件 → button
    expect(el.getAttribute("aria-expanded")).toBe("false"); // 【#98】button 支持 aria-expanded——#79 开合态保留
    expect(el.getAttribute("tabindex")).toBe("0"); // #79 键盘可达面保留
    const ring = el.querySelector(".usage-ring") as unknown as SVGElement;
    expect(ring.getAttribute("role")).toBe("meter"); // 【#98/#109】计量语义内层量值元素承载（双环）
    expect(ring.getAttribute("aria-valuemin")).toBe("0");
    expect(ring.getAttribute("aria-valuemax")).toBe("100");
    expect(ring.getAttribute("aria-valuenow")).toBe("25"); // 50k/200k = 25%
    expect(el.getAttribute("aria-valuenow")).toBeNull(); // 按钮本体零 valuenow 族
    expect(el.getAttribute("aria-valuemin")).toBeNull();
    expect(el.getAttribute("aria-valuemax")).toBeNull();
    expect(ring.getAttribute("aria-valuetext")).toContain("50k / 200k (25%)"); // 【#122 重锚】全量描述随环迁移（meter ∈ 支持角色）
    expect(el.getAttribute("aria-valuetext")).toBeNull(); // 【#122 重锚】按钮载体锄点（支持角色错位零回潮）
  });

  it("交互面零回退：Enter 开合信息卡照常（#79 键盘路径，角色修正不改行为）", () => {
    sendUsage(50_000, 200_000);
    const el = usageElm();
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(el.getAttribute("aria-expanded")).toBe("true");
    expect((document.getElementById("usage-card") as HTMLElement).hidden).toBe(false);
    document.body.click(); // 外点收起（测试间复位）
    expect(el.getAttribute("aria-expanded")).toBe("false");
  });
});

// ---------- A-④ 生成速度 ----------
// 时钟口径：vi.spyOn(Date, "now") 定步进（样本间 elapsed = 测试字面量，tok/s 数值可精确锚定）。
// 【#107 重锚】状态行整行退役：A-④ 速度消费面自 status-line 文本迁移至用量指示 hover title
// （「生成速度：N tok/s」追加段——running + liveSpeed 非空才附）；idle 翻转段即撤（定格段
// 「上轮」随状态行载体退役——定格值唯一消费面 = #79 信息卡「上轮速度」行，usage-detail-card
// 零改动全绿为证）；不闪 0 / 无测量不附段 / 历史重放零污染语义原样（载体迁移非语义放宽）。

describe("A-④ 生成速度（usage_info 差值 tok/s → 用量指示 hover title 承接段；【#107 重锚】）", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("running 实时段：增量样本差值入 title（+2000 tok / 2s = 1000 tok/s）；首样本无段", () => {
    let now = 1_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    setRunState("starting");
    sendUsage(1_000, 200_000);
    expect(usageTitle()).not.toContain("tok/s"); // 首样本无差值 → 不闪 0
    now += 2000;
    sendUsage(3_000, 200_000);
    expect(usageTitle()).toContain("生成速度：1000 tok/s");
    setRunState("idle");
  });

  it("无增量静默隐藏不闪 0：首两样本同值（零增量）恒无段；有段后零增量保持原段不变", () => {
    let now = 2_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    setRunState("starting");
    sendUsage(5_000, 200_000);
    now += 1000;
    sendUsage(5_000, 200_000); // 零增量 → 静默保持无段
    expect(usageTitle()).not.toContain("tok/s");
    now += 1000;
    sendUsage(9_000, 200_000); // +4000 / 1s
    expect(usageTitle()).toContain("生成速度：4000 tok/s");
    now += 1000;
    sendUsage(9_000, 200_000); // 再零增量 → 保持原段（不闪 0）
    expect(usageTitle()).toContain("生成速度：4000 tok/s");
    setRunState("idle");
  });

  it("【#107 重锚】running→idle 段即撤（「上轮」定格段随状态行载体退役——定格值消费面 = #79 信息卡）；新一轮 starting 重置基线无段", () => {
    let now = 3_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    setRunState("starting");
    sendUsage(1_000, 200_000);
    now += 4000;
    sendUsage(5_000, 200_000); // +4000 / 4s = 1000 tok/s
    expect(usageTitle()).toContain("生成速度：1000 tok/s");
    setRunState("idle");
    expect(usageTitle()).not.toContain("tok/s"); // 段随载体退役即撤（不留「上轮」段）
    // 新一轮：starting 重置（下一轮测量前无段）
    setRunState("starting");
    expect(usageTitle()).not.toContain("tok/s");
    setRunState("idle");
    expect(usageTitle()).not.toContain("tok/s"); // 无测量轮完成：不杜撰段
  });

  it("格式契约：<10 一位小数（源码锚）；≥10 取整（运行时可锚 1830）", () => {
    // 【批 N 重锚归因（TASK-084）】formatSpeed 随用量计量域纯搬运至 ./main/usageMeter.ts（路径替换式机械重锚，断言语义零放宽，#113 先例同构）。
    const src = read("webview/main/usageMeter.ts");
    expect(src).toMatch(/v < 10 \? v\.toFixed\(1\) : String\(Math\.round\(v\)\)/);
    let now = 4_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    setRunState("starting");
    sendUsage(1_000, 200_000);
    now += 4000;
    sendUsage(8_320, 200_000); // +7320 / 4s = 1830 tok/s → 取整
    expect(usageTitle()).toContain("生成速度：1830 tok/s");
    // 小值一位小数：<10 → 2.1（+830 / 400s = 2.075 tok/s；载体迁移后格式契约面不变）
    now += 400_000;
    sendUsage(9_150, 200_000);
    expect(usageTitle()).toContain("生成速度：2.1 tok/s");
    setRunState("idle");
  });

  it("idle 态 usage_info 不入速度测量面（历史重放零污染）", () => {
    let now = 5_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    // 基线清零：无测量轮 starting→idle（防前用例遗留段污染判据）
    setRunState("starting");
    setRunState("idle");
    expect(usageTitle()).not.toContain("tok/s");
    sendUsage(1_000, 200_000);
    now += 1000;
    sendUsage(5_000, 200_000);
    expect(usageTitle()).not.toMatch(/生成速度：\d+(\.\d+)? tok\/s/); // 无实时段
    expect(usageTitle()).not.toContain("上轮"); // 无定格污染
  });
});

// ---------- A-⑤ 停止钮域（#77 合并单钮：独立钮/对位/让位退役） ----------

describe("A-⑤ 停止钮域随 #77 合并退役（data-stop-alignment/stop-active 全灭）", () => {
  it("对位机制零挂载：多行输入不写 data-stop-alignment（属性不存在）；stop-active 壳类零挂载", () => {
    const shell = document.getElementById("input-shell") as HTMLElement;
    setRunState("streaming");
    Object.defineProperty(inputEl(), "scrollHeight", { value: 120, configurable: true });
    typeText("多行内容");
    expect(shell.dataset.stopAlignment).toBeUndefined(); // 对位机制退役：不随内容高写入
    expect(shell.hasAttribute("data-stop-alignment")).toBe(false);
    expect(shell.classList.contains("stop-active")).toBe(false); // 让位驱动面全灭
    Object.defineProperty(inputEl(), "scrollHeight", { value: 0, configurable: true });
    typeText("");
    setRunState("idle");
    // 壳内零操作钮回归（唯一 button = shell 变身开关）
    expect([...shell.querySelectorAll("button")].map((b) => b.id)).toContain("shell-include-toggle"); // 【批 P11/#205 重锚】工具条入卡（壳内按钮族扩容——#77「壳内零操作钮」口径随 #205 翻案）
  });
});

// ---------- A-⑥ 队列条目可视化 ----------

describe("A-⑥ 队列状态机（running follow-up 即时入列；消息流出列；投递点）", () => {
  beforeEach(() => {
    resetComposerFixtures();
  });

  it("running + followUp 发送：即时入列本地状态（零 prompt 即时发送），chip 行可见带摘要", () => {
    sent.length = 0;
    setRunState("streaming");
    sendModeEl().value = "followUp";
    sendModeEl().dispatchEvent(new Event("change", { bubbles: true }));
    typeText("排队插话第一条");
    pressEnter();
    // 判据锚：零即时 prompt（入列而非发送）
    expect(prompts()).toHaveLength(0);
    expect(queueRowEl().hidden).toBe(false);
    expect(queueRowEl().textContent).toContain("排队 1 条");
    expect(queueRowEl().textContent).toContain("排队插话第一条");
    // 输入框清空
    expect(inputEl().value).toBe("");
    // setState 持久化：队列入快照
    expect(lastState().queue?.length).toBe(1);
    expect(lastState().queue?.[0]?.text).toBe("排队插话第一条");
    expect(lastState().queue?.[0]?.sent).toBe(false);
    // 入列条目带操作钮（上移/下移/转steer/移除）
    for (const cls of ["queue-up", "queue-down", "queue-steer", "queue-remove"]) {
      expect(queueRowEl().querySelector(`.queue-btn.${cls}`)).not.toBeNull();
    }
    setRunState("idle");
  });

  it("steer 即发不占列：running + steer 直接发 prompt（mode=steer），队列零增长", () => {
    sent.length = 0;
    setRunState("streaming");
    sendModeEl().value = "steer";
    sendModeEl().dispatchEvent(new Event("change", { bubbles: true }));
    typeText("steer 即发文本");
    pressEnter();
    expect(prompts()).toMatchObject([{ kind: "prompt", text: "steer 即发文本", mode: "steer" }]); // 【批 P8 重锚】#201 动作消息附路由字段 sessionId（session_reset 后）——toEqual→toMatchObject 容差，载荷语义零变化
    expect(queueRowEl().textContent).not.toContain("steer 即发文本");
    setRunState("idle");
  });

  it("正常收敛投递：running→idle 即时以 followUp 投递 + sent 标记 + 状态行可见", () => {
    sent.length = 0;
    setRunState("streaming");
    sendModeEl().value = "followUp";
    sendModeEl().dispatchEvent(new Event("change", { bubbles: true }));
    typeText("收敛投递文本");
    pressEnter();
    expect(prompts()).toHaveLength(0);
    setRunState("idle"); // 收敛点 → 投递
    expect(prompts()).toMatchObject([{ kind: "prompt", text: "收敛投递文本", mode: "followUp" }]); // 【批 P8 重锚】#201 动作消息附路由字段 sessionId（session_reset 后）——toEqual→toMatchObject 容差，载荷语义零变化
    expect(queueRowEl().textContent).toContain("已投递");
    expect(lastState().queue?.[0]?.sent).toBe(true);
    // 幂等：再次 idle 翻转不重投
    sent.length = 0;
    setRunState("idle");
    expect(prompts()).toHaveLength(0);
  });

  it("停止后保留至下次运行：aborted/error 不投递；starting 补投（#46 语义对齐）", () => {
    sent.length = 0;
    setRunState("streaming");
    sendModeEl().value = "followUp";
    sendModeEl().dispatchEvent(new Event("change", { bubbles: true }));
    typeText("停止后保留文本");
    pressEnter();
    setRunState("aborted"); // 停止路径：不入投递点
    expect(prompts()).toHaveLength(0);
    expect(queueRowEl().hidden).toBe(false); // 保留可见
    setRunState("idle");
    expect(prompts()).toHaveLength(0); // aborted→idle 亦非正常收敛路径（wasRunning=false 时 drain 由 starting 补投）
    // 下次运行 starting：补投
    setRunState("starting");
    expect(prompts()).toMatchObject([{ kind: "prompt", text: "停止后保留文本", mode: "followUp" }]); // 【批 P8 重锚】#201 动作消息附路由字段 sessionId（session_reset 后）——toEqual→toMatchObject 容差，载荷语义零变化
    expect(queueRowEl().textContent).toContain("已投递");
    setRunState("idle");
  });

  it("消息流 user_message 出列：已投递条目按回声文本移除；未投递同文本不入匹配面", async () => {
    sent.length = 0;
    setRunState("streaming");
    sendModeEl().value = "followUp";
    sendModeEl().dispatchEvent(new Event("change", { bubbles: true }));
    typeText("出列判据文本");
    pressEnter();
    setRunState("idle"); // 投递 → sent
    expect(prompts()).toHaveLength(1);
    expect(queueRowEl().textContent).toContain("出列判据文本");
    // 未投递第二条（同文本前先造一条未投递同文，验证 FIFO 不误出）
    window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state: "streaming" } }));
    sendModeEl().value = "followUp";
    sendModeEl().dispatchEvent(new Event("change", { bubbles: true }));
    typeText("未投递同文文本");
    pressEnter();
    // 回声未投递文本：不出列（未投递不入匹配面）
    window.dispatchEvent(
      new MessageEvent("message", { data: { kind: "user_message", id: "u-echo-1", text: "未投递同文文本" } })
    );
    expect(queueRowEl().textContent).toContain("未投递同文文本");
    // 回声已投递文本：出列（批 M3a #143 重锚：user_message 经泵帧派发 + 帧预算 8ms 排干——
    // 单条派发超预算时下一条顺延一帧；有界确定性等待收敛（golden waitFor 同口径，非 flaky：
    // jsdom 单线程帧回调必达））
    window.dispatchEvent(
      new MessageEvent("message", { data: { kind: "user_message", id: "u-echo-2", text: "出列判据文本" } })
    );
    const start = Date.now();
    while (queueRowEl().textContent.includes("出列判据文本")) {
      if (Date.now() - start > 2000) throw new Error("泵排干等待超时：user_message 回声出列未收敛");
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    expect(queueRowEl().textContent).not.toContain("出列判据文本");
    setRunState("idle");
  });

  it("条目操作：上移/下移重排 + 移除 + 转 steer 单发（running 态即发）并出列", () => {
    sent.length = 0;
    setRunState("streaming");
    sendModeEl().value = "followUp";
    sendModeEl().dispatchEvent(new Event("change", { bubbles: true }));
    typeText("甲");
    pressEnter();
    typeText("乙");
    pressEnter();
    typeText("丙");
    pressEnter();
    expect(queueRowEl().textContent).toContain("排队 3 条");
    // 下移首条（甲 → 位 2）
    (queueRowEl().querySelectorAll(".queue-item")[0].querySelector(".queue-down") as HTMLElement).click();
    const texts = () => [...queueRowEl().querySelectorAll(".queue-item-text")].map((e) => e.textContent);
    expect(texts()).toEqual(["乙", "甲", "丙"]);
    // 上移回原位
    (queueRowEl().querySelectorAll(".queue-item")[1].querySelector(".queue-up") as HTMLElement).click();
    expect(texts()).toEqual(["甲", "乙", "丙"]);
    // 转 steer 单发：running 态以 steer 即发并出列（判据锚 = prompt 消息 + 队列收缩）
    (queueRowEl().querySelectorAll(".queue-item")[1].querySelector(".queue-steer") as HTMLElement).click();
    expect(prompts()).toMatchObject([{ kind: "prompt", text: "乙", mode: "steer" }]); // 【批 P8 重锚】#201 动作消息附路由字段 sessionId（session_reset 后）——toEqual→toMatchObject 容差，载荷语义零变化
    expect(texts()).toEqual(["甲", "丙"]);
    // 已投递条目转 steer 幂等拒绝：投递后点转steer零追加
    setRunState("idle"); // 正常收敛投递（甲/丙 → sent）
    expect(prompts().length).toBe(3);
    (queueRowEl().querySelectorAll(".queue-item")[0].querySelector(".queue-steer") as HTMLElement).click();
    expect(prompts().length).toBe(3); // 零追加
    // 移除未投递条目
    window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state: "streaming" } }));
    sendModeEl().value = "followUp";
    sendModeEl().dispatchEvent(new Event("change", { bubbles: true }));
    typeText("待移除");
    pressEnter();
    (queueRowEl().querySelectorAll(".queue-item")[2].querySelector(".queue-remove") as HTMLElement).click();
    expect(queueRowEl().textContent).not.toContain("待移除");
    setRunState("idle");
  });

  it("会话切换清空未投递插话（跨会话语境不误投；history 回放不清）", () => {
    setRunState("streaming");
    sendModeEl().value = "followUp";
    sendModeEl().dispatchEvent(new Event("change", { bubbles: true }));
    typeText("会话绑定文本");
    pressEnter();
    setRunState("aborted"); // 停止后保留
    expect(queueRowEl().textContent).toContain("会话绑定文本");
    window.dispatchEvent(
      new MessageEvent("message", { data: { kind: "session_reset", sessionId: "s2", name: "新会话" } })
    );
    expect(queueRowEl().hidden).toBe(true);
    expect(lastState().queue?.length).toBe(0);
    setRunState("idle");
  });
});

// ---------- A-⑦ 草稿搁置 ----------

describe("A-⑦ 草稿搁置（清空输入框 + 草稿行 + 交换零丢失 + 上限 + undo）", () => {
  beforeEach(() => {
    resetComposerFixtures();
  });

  it("搁置：输入内容（含 chip 附件承载）转入草稿，输入框清空，草稿行「N 份草稿」", () => {
    setRunState("idle");
    sent.length = 0;
    // chip 附件承载走真实生产链路：粘贴徽标（超阈值折叠 → chip 暂存原文）
    window.dispatchEvent(
      new MessageEvent("message", { data: { kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", pasteBadgeThreshold: 3 } })
    );
    const ev = new Event("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(ev, "clipboardData", {
      value: { getData: (mime: string): string => (mime === "text/plain" ? "l1\nl2\nl3\nl4" : "") },
    });
    inputEl().dispatchEvent(ev);
    typeText("搁置的正文");
    expect(asideBtn().disabled).toBe(false);
    asideBtn().click();
    expect(inputEl().value).toBe("");
    expect(attChipRowEl().hidden).toBe(true); // chip 随正文入草稿
    expect(draftRowEl().hidden).toBe(false);
    expect(draftRowEl().textContent).toContain("1 份草稿");
    expect(draftRowEl().textContent).toContain("搁置的正文");
    expect(lastState().drafts?.length).toBe(1);
    expect(lastState().drafts?.[0]?.text).toBe("搁置的正文");
    expect(lastState().drafts?.[0]?.chips).toEqual(["l1\nl2\nl3\nl4"]); // 粘贴原文完整保留
  });

  it("恢复 = 两两交换零丢失：草稿进输入框，当前内容原样转新草稿（含 chip）", () => {
    setRunState("idle");
    // 自备基线：先搁置一份带 chip 承载的草稿
    const ev = new Event("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(ev, "clipboardData", {
      value: { getData: (mime: string): string => (mime === "text/plain" ? "l1\nl2\nl3\nl4" : "") },
    });
    inputEl().dispatchEvent(ev);
    typeText("搁置的正文");
    asideBtn().click();
    expect(draftRowEl().textContent).toContain("1 份草稿");
    // 输入框已有新内容（再写新内容）
    typeText("正在写的新内容");
    // 恢复草稿（首个恢复钮）
    (draftRowEl().querySelector(".draft-btn") as HTMLElement).click();
    // 交换判据：草稿文本回输入框，新内容入草稿（零丢失）
    expect(inputEl().value).toBe("搁置的正文");
    expect(draftRowEl().textContent).toContain("1 份草稿");
    expect(draftRowEl().textContent).toContain("正在写的新内容");
    // chip 附件随草稿回输入面（粘贴原文完整还原）
    expect(attChipRowEl().hidden).toBe(false);
    expect(attChipRowEl().textContent).toContain("l1");
    expect(lastState().drafts?.[0]?.text).toBe("正在写的新内容");
    // 再搁置回去 → 双草稿在场（对称交换可无限往复）
    asideBtn().click();
    expect(draftRowEl().textContent).toContain("2 份草稿");
    setRunState("idle");
  });

  it("上限 20：第 21 份拒绝入册（不静默丢弃——现有 20 份保留 + 输入不丢）", () => {
    setRunState("idle");
    for (let i = 1; i <= 20; i++) {
      typeText(`草稿 ${i}`);
      asideBtn().click();
    }
    expect(draftRowEl().textContent).toContain("20 份草稿");
    typeText("超限草稿");
    asideBtn().click();
    expect(draftRowEl().textContent).toContain("20 份草稿");
    expect(draftRowEl().textContent).not.toContain("超限草稿");
    // 拒绝不丢输入（未入册内容保留在输入框）
    expect(inputEl().value).toBe("超限草稿");
    // 删除一份腾位（不点撤销）→ 再搁置成功
    (draftRowEl().querySelectorAll(".draft-item")[0].querySelectorAll(".draft-btn")[1] as HTMLElement).click();
    for (const toast of [...document.querySelectorAll(".undo-toast")]) toast.remove();
    typeText(`${inputEl().value} 补写`);
    asideBtn().click();
    expect(draftRowEl().textContent).toContain("20 份草稿");
    expect(inputEl().value).toBe("");
    setRunState("idle");
  });

  it("删除 5s undo toast：删除即出册 + 撤销原位恢复（零丢失兜底）", () => {
    setRunState("idle");
    typeText("待删除草稿");
    asideBtn().click();
    expect(draftRowEl().querySelectorAll(".draft-item").length).toBe(1);
    (draftRowEl().querySelectorAll(".draft-item")[0].querySelectorAll(".draft-btn")[1] as HTMLElement).click();
    expect(draftRowEl().querySelectorAll(".draft-item").length).toBe(0);
    const toast = document.querySelector(".undo-toast") as HTMLElement;
    expect(toast).not.toBeNull();
    expect(toast.textContent).toContain("待删除草稿");
    expect(toast.textContent).toContain("撤销");
    // 撤销恢复原位（零丢失兜底）
    (toast.querySelector(".undo-toast-btn") as HTMLElement).click();
    expect(draftRowEl().querySelectorAll(".draft-item").length).toBe(1);
    expect(draftRowEl().textContent).toContain("待删除草稿");
    expect(lastState().drafts?.length).toBe(1);
    setRunState("idle");
  });

  it("粘贴原文经 chip 承载可入草稿并完整还原（R-48 粘贴徽标域兼容）", () => {
    setRunState("idle");
    const ev = new Event("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(ev, "clipboardData", {
      value: { getData: (mime: string): string => (mime === "text/plain" ? "p1\np2\np3\np4" : "") },
    });
    inputEl().dispatchEvent(ev);
    typeText("粘贴后手打");
    asideBtn().click();
    expect(inputEl().value).toBe("");
    const items = draftRowEl().querySelectorAll(".draft-item");
    expect(items.length).toBeGreaterThan(0);
    // 恢复最后一份草稿：粘贴原文 chip 完整还原（chip 承载零丢失）
    (items[items.length - 1].querySelectorAll(".draft-btn")[0] as HTMLElement).click();
    expect(inputEl().value).toBe("粘贴后手打");
    expect(attChipRowEl().hidden).toBe(false);
    expect(attChipRowEl().textContent).toContain("p1");
    // 输入框恢复时为空 → 无交换面（草稿直进输入框，不产生新草稿）
    expect(lastState().drafts?.length).toBe(0);
    setRunState("idle");
  });
});

// ---------- A-⑤/A-⑦ 域交叉：停止在位时搁置钮可用性与让位 ----------

describe("A-⑤×A-⑦ 交叉：running 搁置仍可用（插话与搁置不互斥）", () => {
  beforeEach(() => {
    resetComposerFixtures();
  });

  it("running 态输入内容 → 搁置钮可用；搁置后清空 → 回禁用", () => {
    setRunState("idle");
    typeText("");
    expect(asideBtn().disabled).toBe(true);
    setRunState("streaming");
    typeText("运行中搁置内容");
    expect(asideBtn().disabled).toBe(false);
    asideBtn().click();
    expect(inputEl().value).toBe("");
    expect(asideBtn().disabled).toBe(true);
    expect(draftRowEl().textContent).toContain("运行中搁置内容");
    setRunState("idle");
  });
});

// ---------- setState/getState 恢复（A-⑥/A-⑦ 持久化闭环源锚） ----------

describe("setState 持久化与 getState 恢复（webview 重载恢复面）", () => {
  it("源码锚：启动序列读 getState 恢复队列与草稿（形状校验容错）", () => {
    // 【批 M5 重锚】队列/草稿域搬迁 webview/main/composerQueueDraft.ts（TASK-079 §0——
    // R-65 阈值守卫线下治理；恢复块随域迁移，main.ts 保留 boot 调用点）
    const src = read("webview/main.ts");
    expect(src).toMatch(/const saved = vscode\.getState\(\)/);
    expect(src).toMatch(/restoreQueueDraftsFromSaved\(vscode\.getState\(\)\)/);
    const domainSrc = read("webview/main/composerQueueDraft.ts");
    expect(domainSrc).toMatch(/Array\.isArray\(s\.queue\)/);
    expect(domainSrc).toMatch(/Array\.isArray\(s\.drafts\)/);
  });
});
