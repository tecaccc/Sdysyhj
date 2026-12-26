// Issue #109（TASK-065 批 G4）用量圆形进度指示器照搬单测：线性条+文本 → 28×28 SVG 双环。
// 断言口径（Issue #109 验收 1~5；Issue 正文为权威——GET 复核全文留 /tmp/g4/issue109.md）：
//   ① 圆环结构锚：输入框底部行为 28×28 SVG 双环（viewBox 16 盒 28×28 渲染、底环 muted 12%
//     + 进度环 pathLength="100" stroke-dasharray="100"、rotate(-90) 十二点起点——参考实现
//     同源取证口径：conic 28×28 圆 / SVG circle r=7 pathLength=100 双形）；
//   ② dashoffset 计算式 + 进度弧语义：stroke-dashoffset = (1-percent)*100 ≡ 100-percent
//     （整数百分比直算；percent 裁 0..100）；值增弧增（offset 递减）；
//   ③ 三档描边色（severity 沿 A-③：<75 accent / ≥75 warn / ≥90 error——描边色类切换 +
//     CSS token stroke 源断言）；
//   ④ 常驻文本零残留（验收 2 grep 判据）：#usage-label DOM 零存在 + 实现源零命中
//     （main.ts/styles.css 剥注释口径——注释文本不救活判据）；
//   ⑤ 空态（验收 3）：底环 muted 满环零进度弧（dashoffset 100）+ aria-valuenow/valuetext
//     撤除（不闪 0 不杜撰）+ title「暂无用量数据」；
//   ⑥ 通道零改动锚（#81/#79/#107 交付面）：hover title 三行聚合含数值 + running 实时 tok/s
//     段；aria-valuetext 全量描述；role=meter/valuenow 族全保留（#98 迁移归因——环本体承载）；
//     点击展开 #79 信息卡（圆环即展开钮）；B-⑧ compact 钮旁挂零语义改动；
//   ⑦ 窄面板净收益（验收 4）：恒 28px 零文本占宽（svg width/height=28 + .usage-line
//     flex-shrink:0 + 零文本节点——对线性条 min 24px + 微文本对的净收益断言）。
// 挂载口径：ChatPanel.getHtml 真实模板 → jsdom body → 冻结入口源码直载（usage-row-rich 同链路）。
// P-10 变异自证红点锚定（/tmp 备份→变异→定向跑→还原，逐轮 sha256 核证；结果留痕
//   docs/tasks/TASK-065-batchG4-final.md §3）：变异 1「去双环」（底环 circle 删除）→ ① 红；
//   变异 2「公式回退」（dashoffset = percent，(1-p)*100 反向）→ ② 红；变异 3「常驻文本复活」
//   （#usage-label 重建）→ ④ 红。判据剥注释口径（#107 轮 D 假阴性教训）。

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

/** 剥注释（// 与 /* *‌/ 两形）——#107 轮 D 教训：grep 判据不得被注释文本救活（假阴性）。 */
function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/[^\n]*/g, "$1");
}

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-usage-ring-"));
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
    postMessage: (): void => {},
    getState: (): undefined => undefined,
    setState: (): void => {},
  });
  await import("../../webview/main");
});

afterAll(() => {
  panel?.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

const usageEl = (): HTMLElement => document.getElementById("usage-line") as HTMLElement;
const ringEl = (): SVGSVGElement => usageEl().querySelector("svg.usage-ring") as unknown as SVGSVGElement;
const trackEl = (): SVGCircleElement => usageEl().querySelector("circle.usage-ring-track") as unknown as SVGCircleElement;
const fillEl = (): SVGCircleElement => usageEl().querySelector("circle.usage-ring-fill") as unknown as SVGCircleElement;
const usageCardEl = (): HTMLElement => document.getElementById("usage-card") as HTMLElement;

function sendUsage(tokens: number | null, contextWindow: number | null): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "usage_info", totalTokens: tokens, contextWindow } }));
}

function sendModelInfo(model: string, thinkingLevel: string, sessionName = "圆环会话"): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "model_info", model, thinkingLevel, sessionName } }));
}

function setRunState(state: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
}

/** 全字段快照（#79 信息卡回归用——信息卡内容零改动锚）。 */
const FULL = { input: 12_300, output: 4_500, cacheRead: 8_100, cacheWrite: 0, costInput: 0.01, costOutput: 0.02, costTotal: 0.0123 };

// ---------- ① 圆环结构锚（【#116 重锚】16×16 SVG 双环——缩制口径） ----------

describe("Issue #109 ① 圆环结构锚：【#116 重锚】16×16 SVG 双环（底环 + 进度环；TUI 直搬 28×28 → 13px 字阶行内缩制）", () => {
  it("svg.usage-ring 16×16 渲染（width/height 属性字面锚——1:1 缩放描边有效 2px）+ viewBox 16 盒（r=7 双 circle 几何同参考源）", () => {
    sendUsage(45_000, 200_000);
    const svg = ringEl();
    expect(svg).not.toBeNull();
    expect(svg.tagName).toBe("svg");
    expect(svg.getAttribute("width")).toBe("16"); // 【#116】缩制恒 16px（窄面板零收缩口径保持）
    expect(svg.getAttribute("height")).toBe("16");
    expect(svg.getAttribute("viewBox")).toBe("0 0 16 16");
  });

  it("双 circle 结构：底环（muted 轨道）+ 进度环（pathLength=100 + stroke-dasharray=100）", () => {
    sendUsage(45_000, 200_000);
    const circles = [...usageEl().querySelectorAll("circle")];
    expect(circles.length).toBe(2); // SVG 双环（双 circle——单环/三环即红）
    const track = trackEl();
    expect(track.getAttribute("class")).toBe("usage-ring-track");
    expect(track.getAttribute("r")).toBe("7");
    expect(track.getAttribute("pathLength")).toBeNull(); // 底环满环无需归一
    const fill = fillEl();
    expect(fill.getAttribute("class")).toContain("usage-ring-fill");
    expect(fill.getAttribute("r")).toBe("7");
    expect(fill.getAttribute("pathLength")).toBe("100"); // 周长归一 100：offset 即百分比直读
    expect(fill.getAttribute("stroke-dasharray")).toBe("100");
  });

  it("十二点起点：进度环 rotate(-90)（三点钟自然起点转十二点——参考源同源口径）", () => {
    sendUsage(45_000, 200_000);
    expect(fillEl().getAttribute("transform")).toBe("rotate(-90 8 8)");
  });
});

// ---------- ② dashoffset 计算式 + 进度弧语义 ----------

describe("Issue #109 ② dashoffset 计算式：(1-percent)*100 ≡ 100-percent（整数直算）+ 进度弧语义", () => {
  it("计算式锚：5%→95 / 25%→75 / 95%→5（(1-percent)*100；值增弧增——offset 递减）", () => {
    sendUsage(10_000, 200_000); // 5%
    expect(fillEl().getAttribute("stroke-dashoffset")).toBe("95");
    sendUsage(50_000, 200_000); // 25%
    expect(fillEl().getAttribute("stroke-dashoffset")).toBe("75");
    sendUsage(190_000, 200_000); // 95%
    expect(fillEl().getAttribute("stroke-dashoffset")).toBe("5");
    // 进度弧语义：值增弧增（5% → 25%：offset 95 → 75 单调递减）
    sendUsage(10_000, 200_000);
    const at5 = fillEl().getAttribute("stroke-dashoffset");
    sendUsage(50_000, 200_000);
    const at25 = fillEl().getAttribute("stroke-dashoffset");
    expect(Number(at25)).toBeLessThan(Number(at5));
  });

  it("端点：0%→100（零弧）/ ≥100% 裁满环（offset 0——超窗用量弧不外溢）", () => {
    sendUsage(0, 200_000);
    expect(fillEl().getAttribute("stroke-dashoffset")).toBe("100");
    sendUsage(250_000, 200_000); // 125% → 裁 100
    expect(fillEl().getAttribute("stroke-dashoffset")).toBe("0");
  });
});

// ---------- ③ 三档描边色 ----------

describe("Issue #109 ③ 三档描边色（severity 沿 A-③：描边色类切换；<75 / ≥75 / ≥90）", () => {
  it("类切换判据：74% 基档 / 75% warn / 90% error（回落降档非单调锁定）", () => {
    sendUsage(148_000, 200_000); // 74%
    expect(fillEl().getAttribute("class")).toBe("usage-ring-fill");
    sendUsage(150_000, 200_000); // 75%
    expect(fillEl().getAttribute("class")).toBe("usage-ring-fill usage-tier-warn");
    sendUsage(180_000, 200_000); // 90%
    expect(fillEl().getAttribute("class")).toBe("usage-ring-fill usage-tier-error");
    sendUsage(100_000, 200_000); // 回落
    expect(fillEl().getAttribute("class")).toBe("usage-ring-fill");
  });

  it("CSS token stroke 源：track muted 12% + fill 三档 var(--sd-accent/warning/error)", () => {
    const css = read("webview/styles/styles.css");
    const rule = (sel: string): string => (css.match(new RegExp(`${sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{[^}]*\\}`)) ?? [""])[0];
    expect(rule(".usage-ring-track")).toMatch(/stroke:\s*var\(--sd-fg\)/);
    expect(rule(".usage-ring-track")).toMatch(/stroke-opacity:\s*0\.12/); // 底环 muted 12%
    // .usage-ring-fill 首次出现面 = reduce 降级块（transition: none）——取全部块并集锚定（visual-motion 同口径）
    const fillRules = (css.match(/\.usage-ring-fill\s*\{[^}]*\}/g) ?? []).join("\n");
    expect(fillRules).toMatch(/stroke:\s*var\(--sd-accent\)/);
    expect(rule(".usage-ring-fill.usage-tier-warn")).toMatch(/stroke:\s*var\(--sd-warning\)/);
    expect(rule(".usage-ring-fill.usage-tier-error")).toMatch(/stroke:\s*var\(--sd-error\)/);
    // 弧长过渡 token 化（#71 ④ fast 档属性随形态迁移：width → stroke-dashoffset）。
    // 【批 M4/#157 重锚】过渡声明迁入 no-preference 正向包裹（reduce 块退役——门控 = 包裹缺位）。
    expect(fillRules).toMatch(/transition:\s*stroke-dashoffset var\(--sd-transition-fast\)/);
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: no-preference\) \{\s*\n\s*\.usage-ring-fill\s*\{[\s\S]*?transition:\s*stroke-dashoffset var\(--sd-transition-fast\)/,
    );
  });
});

// ---------- ④ 常驻文本零残留（验收 2 grep 判据——剥注释口径） ----------

describe("Issue #109 ④ 常驻文本零残留（#81 微文本对退役 grep 判据）", () => {
  it("DOM 零存在：#usage-label / .usage-label 不在计量表内（常驻文本退役）", () => {
    sendUsage(45_000, 200_000);
    expect(document.getElementById("usage-label")).toBeNull();
    expect(usageEl().querySelector(".usage-label")).toBeNull();
    expect(usageEl().querySelector(".usage-remaining")).toBeNull(); // #81 既有退役面不回潮
  });

  it("源码零命中（剥注释）：webview/main.ts + webview/styles/css 全零 usage-label 字面", () => {
    for (const rel of ["webview/main.ts", "webview/styles/styles.css"]) {
      const stripped = stripComments(read(rel));
      expect(stripped.includes("usage-label"), `${rel} 含 usage-label 残留（常驻文本未退役净）`).toBe(false);
    }
    // 旧线性条类名同步零残留（形态替换退役面——非验收字面，同族收紧）
    for (const rel of ["webview/main.ts", "webview/styles/styles.css"]) {
      const stripped = stripComments(read(rel));
      expect(stripped.includes("usage-bar"), `${rel} 含 usage-bar 残留`).toBe(false);
    }
  });

  it("计量表零文本节点（数值面 = hover title/aria-valuetext/信息卡三口，可见文本零占宽）", () => {
    sendUsage(45_000, 200_000);
    expect(usageEl().textContent).toBe(""); // 圆环中心不留数字/文字槽（Issue 边界：零文字形态）
  });
});

// ---------- ⑤ 空态（验收 3：底环满环灰 + 提示 title——不闪 0 不杜撰） ----------

describe("Issue #109 ⑤ 空态：tokens 未知 → 底环 muted 满环零弧 + title 提示", () => {
  it("空数据：dashoffset 100（零弧——底环满环示无数据）+ valuenow/valuetext 撤除 + title 暂无用量数据", () => {
    sendUsage(null, 200_000);
    expect(ringEl()).not.toBeNull(); // 环不隐藏（空态满环灰）
    expect(fillEl().getAttribute("stroke-dashoffset")).toBe("100");
    expect(ringEl().getAttribute("aria-valuenow")).toBeNull(); // 不闪 0
    expect(ringEl().getAttribute("aria-valuetext")).toBeNull(); // 【#122 重锚】空态撤除面随载体迁环
    expect(usageEl().getAttribute("aria-valuetext")).toBeNull(); // 【#122 重锚】钮恒零 valuetext
    expect(usageEl().title).toContain("暂无用量数据");
    expect(usageEl().title).toContain("尚无助手消息"); // #81 空态语义面保留（title 聚合首行）
  });

  it("窗口未知同空态（45k/？ 不杜撰弧）；已知后弧恢复", () => {
    sendUsage(45_000, null);
    expect(fillEl().getAttribute("stroke-dashoffset")).toBe("100");
    expect(ringEl().getAttribute("aria-valuenow")).toBeNull();
    sendUsage(50_000, 200_000); // 25%
    expect(fillEl().getAttribute("stroke-dashoffset")).toBe("75");
    expect(ringEl().getAttribute("aria-valuenow")).toBe("25");
  });
});

// ---------- ⑥ 通道零改动锚（#81/#79/#107/#98 交付面保持） ----------

describe("Issue #109 ⑥ 通道零改动：hover title 数值+tok/s / aria 全保留 / meter 角色 / 卡展开 / compact 旁挂", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    setRunState("idle");
    document.body.click();
  });

  it("hover title 三行聚合含数值（#81 面保持——常驻文本退役后数值即时可视口）", () => {
    sendModelInfo("anthropic/sonnet", "high", "圆环会话");
    sendUsage(45_000, 200_000);
    const lines = usageEl().title.split("\n");
    expect(lines).toHaveLength(3); // idle 恒三行（#81 基线零回退）
    expect(lines[0]).toContain("45,000");
    expect(lines[1]).toContain("anthropic/sonnet");
    expect(lines[2]).toContain("圆环会话");
  });

  it("running 实时 tok/s 段入 title（#107 承接位保持——差值样本 1000 tok/s）；idle 段撤", () => {
    let now = 1_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    setRunState("starting");
    sendUsage(1_000, 200_000);
    now += 2000;
    sendUsage(3_000, 200_000); // +2000 tok / 2s
    expect(usageEl().title.split("\n")).toHaveLength(4);
    expect(usageEl().title).toContain("生成速度：1000 tok/s");
    setRunState("idle");
    expect(usageEl().title).not.toContain("tok/s");
  });

  it("无障碍面全保留：role=meter 挂环本体（【#98/#109 迁移归因】原内层量条→环）+ valuenow/min/max/valuetext（【#122 重锚】valuetext 随环——meter ∈ 支持角色）", () => {
    sendUsage(50_000, 200_000);
    const svg = ringEl();
    expect(svg.getAttribute("role")).toBe("meter");
    expect(svg.getAttribute("aria-valuemin")).toBe("0");
    expect(svg.getAttribute("aria-valuemax")).toBe("100");
    expect(svg.getAttribute("aria-valuenow")).toBe("25");
    expect(svg.getAttribute("aria-label")).toContain("上下文窗口用量百分比");
    expect(svg.getAttribute("aria-valuetext")).toContain("50k / 200k (25%)"); // 【#122 重锚】全量描述随环迁移
    expect(svg.getAttribute("aria-valuetext")).toContain("剩 150k");
    // button 本体：交互面保持 + 零 valuenow 族/valuetext（【#122 重锚】钮上 valuetext 复活即红）
    expect(usageEl().getAttribute("role")).toBe("button");
    expect(usageEl().getAttribute("aria-valuetext")).toBeNull();
    expect(usageEl().getAttribute("aria-valuenow")).toBeNull();
  });

  it("圆环即展开钮：点击开合 #79 信息卡（内容零改动——全字段快照行）+ Esc 收起", () => {
    sendUsage(45_000, 200_000, );
    window.dispatchEvent(new MessageEvent("message", { data: { kind: "usage_info", totalTokens: 45_000, contextWindow: 200_000, usage: FULL } }));
    usageEl().click();
    expect(usageCardEl().hidden).toBe(false);
    expect(usageEl().getAttribute("aria-expanded")).toBe("true");
    expect(usageCardEl().querySelector(".usage-card-title")?.textContent).toContain("已用 45k / 200k");
    const rowValue = (label: string): string => {
      const row = [...usageCardEl().querySelectorAll(".usage-detail-row")].find(
        (r) => (r.querySelector(".usage-detail-label")?.textContent ?? "") === label
      );
      return row?.querySelector(".usage-detail-value")?.textContent ?? "";
    };
    expect(rowValue("输入 / 输出")).toBe("12.3k / 4.5k"); // 信息卡内容零改动（#79 边界）
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(usageCardEl().hidden).toBe(true);
    expect(usageEl().getAttribute("aria-expanded")).toBe("false");
  });

  it("【#116 重锚】B-⑧ compact 钮迁卡（#usage-card 卡尾动作行——旁挂位退役；钮宿卡非宿行）", () => {
    sendUsage(45_000, 200_000);
    usageEl().click(); // 开卡（renderUsageCard 重建 → 动作行殿后挂载单例钮）
    const inCard = document.getElementById("btn-compact") as HTMLElement;
    expect(inCard).not.toBeNull();
    expect(inCard.closest("#usage-card")).not.toBeNull();
    expect(inCard.closest(".usage-card-actions")).not.toBeNull(); // 卡尾动作行（border-subtle 分隔线域）
    // 旁挂退役锚：钮不再宿 #input-bottom 行内（usage-line 兄弟位退役——人类裁决迁入用量信息页）
    expect(usageEl().nextElementSibling?.id).not.toBe("btn-compact");
    expect(inCard.parentElement?.parentElement?.id).toBe("usage-card");
    usageEl().click(); // 收卡（钮随卡 hidden——非销毁，单例节点随下次开卡重挂复用）
    expect((document.getElementById("usage-card") as HTMLElement).hidden).toBe(true);
  });
});

// ---------- ⑦ 窄面板净收益（验收 4） ----------

describe("Issue #109 ⑦ 窄面板净收益：圆环恒 28px 零文本占宽", () => {
  it("CSS 契约：.usage-line flex-shrink:0（零收缩面）+ 环规则无文本占宽声明；旧可收缩 ellipsis 守卫退役", () => {
    const css = read("webview/styles/styles.css");
    const lineRule = (css.match(/\.usage-line\s*\{[^}]*\}/) ?? [""])[0];
    expect(lineRule).toMatch(/flex-shrink:\s*0/); // 恒 28px（验收 4：零文本占宽的净收益断言）
    expect(lineRule).not.toMatch(/text-overflow:\s*ellipsis/); // 文本守卫无对象退役（#48 面收口）
    expect(lineRule).not.toMatch(/min-width:\s*0/);
    expect(lineRule).toMatch(/display:\s*flex/); // meter 行布局保持
  });
});
