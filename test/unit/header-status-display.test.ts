// Issue #107 头部内容列化 + 状态行整行退役单测（TASK-064 批 G3；#107 正文 = 权威规格——
// 建号方根因分析在案：头部从未纳入 content-col 体系 + #104 瘦身后状态行仅剩「空闲 · tok/s」
// 纯占位噪音）。
//   ① 状态行整行退役——#status-line DOM 零存在 + 头部恰一 .header-row（idle 态不占行，
//     无空占行）+ 全源退役 grep 零命中（chatPanel 模板 / main.ts 可执行源 / styles.css
//     规则本体：status-line / refreshStatusLine / STATE_TEXT——注释性退役注记不计，
//     #D-10 去注释口径）；#83 零监听面随元素整体消解（无元素即无监听面——原「click/dblclick
//     零派发」用例随载体退役，非语义放宽：可交互面归零判据 = DOM 零存在）。
//   ② 头部内容列化——#header-col = .content-col 同源第四消费面：三列基准对齐静态锚
//     （.content-col 同 max-width 960px + margin auto 居中链 + width 100%——#messages-col/
//     #input-col 同规则单源；#header 与 #messages 同 padding var(--sd-gap) → 左缘同基准）
//     + 挂载 DOM 三 col 同类链 + #header 全宽底边线保持（面板级视觉——列化不铺满面板）。
//   ③ 命令通道保留锚——sdysyhj.switchModel/switchThinking 命令 + hostActions QuickPick +
//     协议兼容窗（#83 交付面；#107 未触碰——原样保持锚）。
//   ④ 行盒 28px 校准——.header-row min-height 28px + 双钮 28×28 恒等 + .header-actions
//     inline-flex + .session-name line-height 28px（#83 交付面；【#107 重锚】双行 → 单行
//     ——行韵律口径保持，列化零行高改动）。
//   ⑤ tok/s 承接锚——running 态用量指示 hover title 含「生成速度：N tok/s」追加段
//     （usage_info 相邻样本差值，首样本无段不闪 0）；idle 翻转段即撤（状态行退役后唯一
//     可见面；同源④ #109 圆环 hover title 联动位）；底部模型钮零回退锚保持（#81/#104
//     交付面：模型名/thinking 唯一常驻位）。
// 挂载口径：ChatPanel.getHtml 真实模板（resolveWebviewView 提取，vscode 模块经 vitest alias 桩）
// → jsdom body → 动态 import webview/main.ts（冻结入口源码直载，header-convergence 同链路）。
// 历史归因：本文件前身 = #83 状态行纯展示单测（TASK-057 批次 D）+ #104 拼段退役增量
// （TASK-062 批 G1）；#107 状态行整行退役后 ①② 面重写为退役判据 + 列化锚，③④ 原样保持，
// ⑤ 重锚 tok/s 承接位（composer-batch-a A-④ 同面）。
// P-10 变异自证红点锚定（/tmp 备份→变异→定向跑→还原，逐轮 sha256 核证，留痕
//   docs/tasks/TASK-064-batchG3-header.md §3）：
//   变异 A「状态行复活」= chatPanel.ts 模板恢复 #status-line 行 → ① 退役锚红（DOM 零存在断裂）；
//   变异 B「列化回退」= chatPanel.ts #header-col content-col 类摘除 → ② 三列同类链锚红；
//   变异 C「tok/s 断链」= main.ts usageTitleText 去 running 段 → ⑤ 承接锚红。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";

// jsdom 环境内 URL 构造器按 document base 解析、Node fileURLToPath 品牌检查不兼容——对
// import.meta.url（file://）做字符串归一（先例 = test/unit/input-area.test.ts 同口径）。
function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");
/** 去注释可执行源（注释性提及不计——design-tokens 同口径；退役注记含旧字面不计）。 */
const execSource = (rel: string): string =>
  read(rel).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/<!--[\s\S]*?-->/g, "");

/** 提取单条 CSS 规则块（选择器声明域 {...}；本文件断言面的选择器均单次出现）。 */
function cssRule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`${escaped}\\s*\\{[^}]*\\}`));
  return m ? m[0] : "";
}

// ---------- 挂载：真实 getHtml 模板 + 冻结入口源码直载（header-convergence 同链路） ----------

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-header-status-"));
/** webview → 宿主协议消息（acquireVsCodeApi stub 捕获——零派发计数判据） */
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
  // 桩桥仅供给构造面（onAny 事件转发注册）；本测试不路由宿主侧操作，零子进程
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
    setState: (): void => {},
  });

  await import("../../webview/main");
});

afterAll(() => {
  panel?.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

// ---------- DOM 引用与驱动 ----------

const headerEl = (): HTMLElement => document.getElementById("header") as HTMLElement;
const headerCol = (): HTMLElement => document.getElementById("header-col") as HTMLElement;
const usageEl = (): HTMLElement => document.getElementById("usage-line") as HTMLElement;
const modelNameEl = (): HTMLElement => document.getElementById("model-selector-name") as HTMLElement;
const modelThinkingEl = (): HTMLElement => document.getElementById("model-selector-thinking") as HTMLElement;

/** 宿主 → webview 投递（生产 postMessage 通道同构；usage-row-rich / composer-batch-a 同口径）。 */
function sendModelInfo(model: string, thinkingLevel: string, sessionName: string): void {
  window.dispatchEvent(
    new MessageEvent("message", { data: { kind: "model_info", model, thinkingLevel, sessionName } })
  );
}

/** 宿主 → webview usage_info 投递（A-④ 速度测量输入；composer-batch-a 同口径）。 */
function sendUsage(tokens: number, windowTokens: number): void {
  window.dispatchEvent(
    new MessageEvent("message", { data: { kind: "usage_info", totalTokens: tokens, contextWindow: windowTokens } })
  );
}

/** 宿主 → webview run_state 投递（生产 postMessage 通道同构）。 */
function setRunState(state: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
}

// ---------- ① 状态行整行退役（#107） ----------

describe("Issue #107 ① 状态行整行退役（idle 态不占行；全源零命中）", () => {
  it("DOM 零存在：#status-line 无节点 + 头部恰一 .header-row（idle 态无空占行——单行头部）", () => {
    expect(document.getElementById("status-line")).toBeNull();
    const rows = headerEl().querySelectorAll(".header-row");
    expect(rows.length).toBe(1); // 第二行（状态行占行）整行退役——头部单行
  });

  it("宿主模板源零命中：chatPanel.ts 可执行源无 status-line/statusLine 字面（模板写域退役判据）", () => {
    const src = execSource("src/panel/chatPanel.ts");
    expect(src).not.toContain("status-line");
    expect(src).not.toContain("statusLine");
  });

  it("webview 消费链退役：main.ts 可执行源零 statusLine 引用/监听 + refreshStatusLine/STATE_TEXT 全灭（无死接线悬空面）", () => {
    const src = execSource("webview/main.ts");
    expect(src).not.toMatch(/statusLine/);
    expect(src).not.toContain("refreshStatusLine");
    expect(src).not.toContain("STATE_TEXT");
    // 派发字面零命中（switch_model/switch_thinking 全仓 webview 侧退役——见 ③ 协议兼容窗）
    expect(src).not.toContain('post({ kind: "switch_model" })');
    expect(src).not.toContain('post({ kind: "switch_thinking" })');
  });

  it("CSS 规则本体退役：styles.css 剥注释后零 .status-line 规则（#83 纯展示面随整行退役；退役注记含旧字面不计——#D-10 口径）", () => {
    const css = read("webview/styles/styles.css").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).not.toMatch(/\.status-line\s*[,{]/);
    expect(css).not.toMatch(/\.status-line:hover\s*\{/); // hover 交互规则不复活
    expect(css).not.toMatch(/#status-line/);
  });
});

// ---------- ② 头部内容列化（三列同基准对齐——不铺满面板） ----------

describe("Issue #107 ② 头部内容列化（#header-col 同源 .content-col——与消息列/输入列同基准；底边线全宽保持）", () => {
  it(".content-col 同源规则静态锚：max-width 960px + margin auto 居中链 + width 100%（三列单源——FR-CHAT-10① 口径）", () => {
    const rule = cssRule(read("webview/styles/styles.css"), ".content-col");
    expect(rule).not.toBe("");
    expect(rule).toMatch(/max-width:\s*var\(--sd-chat-max\)/); // 【批 P11/#204 重锚】960px 字面 → var(--sd-chat-max)（900px）——悬浮卡宽度单源三列对齐
    expect(rule).toMatch(/margin-left:\s*auto/);
    expect(rule).toMatch(/margin-right:\s*auto/);
    expect(rule).toMatch(/width:\s*100%/);
  });

  it("挂载 DOM 三 col 同类链：#header-col / #messages-col / #input-col 均持 content-col 类（同规则同基准）", () => {
    for (const id of ["header-col", "messages-col", "input-col"]) {
      const el = document.getElementById(id) as HTMLElement | null;
      expect(el, `#${id} 应在位`).not.toBeNull();
      expect(el!.classList.contains("content-col"), `#${id} 应持 content-col 类`).toBe(true);
    }
    // 列化容器位次：#header-col 为 #header 唯一内容子节点（列化内层——不铺满面板）
    expect(headerCol().parentElement).toBe(headerEl());
    expect(headerEl().querySelectorAll(".content-col").length).toBe(1);
  });

  it("头部行入列：.header-row 为 #header-col 子节点（列内单行——session-name/会话/新建/设置四元素与消息列同左缘基准）", () => {
    const row = headerEl().querySelector(".header-row") as HTMLElement;
    expect(row.parentElement).toBe(headerCol());
    expect(row.querySelector("#session-name")).not.toBeNull();
    expect(row.querySelectorAll(".header-actions button").length).toBe(2); // 新建/设置（【批 P13/#208 重锚】会话钮 ☰ 随入口迁名称触发器退役）
  });

  it("左缘同基准推导锚：#header 与 #messages 同 padding var(--sd-gap)（列容器等内边距 → 同 max-width + 同 margin auto = 左缘恒重合）", () => {
    const css = read("webview/styles/styles.css");
    expect(cssRule(css, "#header")).toMatch(/padding:\s*var\(--sd-gap\)/);
    expect(cssRule(css, "#messages")).toMatch(/padding:\s*var\(--sd-gap\)/);
  });

  it("底边线全宽保持：#header 规则保留 border-bottom 面板级分隔线（列级对齐不吞并面板级视觉——列化不铺满面板判据）", () => {
    const rule = cssRule(read("webview/styles/styles.css"), "#header");
    expect(rule).toMatch(/border-bottom:\s*1px solid var\(--sd-border\)/);
    expect(rule).not.toMatch(/max-width/); // 宽度收口在内层 col——#header 本体不设宽度上限
  });
});

// ---------- ③ 命令通道保留锚（QuickPick 通道不删；#83 交付面零改动） ----------

describe("Issue #83 ③ 命令通道保留（sdysyhj.switchModel/switchThinking；#73 历史钮退役口径同族）", () => {
  it("命令面三锚：package.json contributes + extension.ts 注册 + chatPanel 委托成员", () => {
    const pkg = read("package.json");
    expect(pkg).toContain("sdysyhj.switchModel");
    expect(pkg).toContain("sdysyhj.switchThinking");
    const extension = read("src/extension.ts");
    expect(extension).toContain('vscode.commands.registerCommand("sdysyhj.switchModel", () => panel.showModelPicker())');
    expect(extension).toContain('vscode.commands.registerCommand("sdysyhj.switchThinking", () => panel.showThinkingPicker())');
    const chatPanelSrc = read("src/panel/chatPanel.ts");
    expect(chatPanelSrc).toContain("async showModelPicker(): Promise<void>");
    expect(chatPanelSrc).toContain("async showThinkingPicker(): Promise<void>");
  });

  it("hostActions QuickPick 实现保留（函数本体零改动——命令面板唯一调用面）", () => {
    const hostActions = execSource("src/panel/hostActions.ts");
    expect(hostActions).toContain("async showModelPicker(): Promise<void>");
    expect(hostActions).toContain("async showThinkingPicker(): Promise<void>");
    expect(hostActions).toContain("showQuickPick"); // QuickPick 载体在位（函数级保留，边界「不删」）
  });

  it("宿主消息路由退役锚：chatPanel case 分支删除 + 协议成员保留作兼容窗口（禁改协议）", () => {
    const chatPanelExec = execSource("src/panel/chatPanel.ts");
    expect(chatPanelExec).not.toContain('case "switch_model"');
    expect(chatPanelExec).not.toContain('case "switch_thinking"');
    // 协议成员（WebviewToHost 联合成员在位——零路由命中即 default 静默忽略；【批 P8 重锚】
    // #201 成员扩字段 sessionId 后单行形态转多行——正则容空白锚，语义零变化）
    const messages = read("src/panel/messages.ts");
    expect(messages).toMatch(/kind: "switch_model";\s+sessionId\?: string;/);
    expect(messages).toMatch(/kind: "switch_thinking";\s+sessionId\?: string;/);
  });
});

// ---------- ④ 行盒 28px 校准（双钮水平对齐；【#107 重锚】双行 → 单行——口径保持） ----------

describe("Issue #83 ④ 行盒 28px 校准（.header-row 行盒 = 按钮高；双钮水平排布 + 中线共线）", () => {
  const css = read("webview/styles/styles.css");

  it(".header-row min-height 28px（24px 字符钮时代遗留值重校——行盒/按钮高度差消除；#107 列化单行独用，口径保持）", () => {
    const rule = cssRule(css, ".header-row");
    expect(rule).toMatch(/min-height:\s*var\(--sd-ctl-h\)/); // 【批 M4/#161 重锚】28px 字面 → 字号派生档 --sd-ctl-h（round(13px × 2.15) = 28px 零漂移）
    expect(rule).not.toMatch(/min-height:\s*24px/);
    expect(rule).toMatch(/align-items:\s*center/); // 行盒居中口径（既有保持）
  });

  it("双钮 28×28 恒等（#73 图标钮规格——.header-actions > button 单规则双钮同几何；【#119 重锚】后代 → 子组合器收窄）", () => {
    const rule = cssRule(css, ".header-actions > button");
    expect(rule).toMatch(/width:\s*var\(--sd-ctl-h\)/);
    expect(rule).toMatch(/height:\s*var\(--sd-ctl-h\)/);
    // 挂载 DOM 三钮在位（header-convergence 同锚——#86 会话钮入首位）
    const buttons = [...document.querySelectorAll(".header-actions > button")];
    expect(buttons.map((b) => b.id)).toEqual(["btn-new", "btn-settings"]); // 【批 P13/#208 重锚】☰ 退役锄（入口迁名称触发器）
  });

  it(".header-actions 显式行向容器：inline-flex + align-items center + gap xs（display:grid 钮块级堆叠根因修——双钮恒水平并列）", () => {
    const rule = cssRule(css, ".header-actions");
    expect(rule).toMatch(/display:\s*inline-flex/);
    expect(rule).toMatch(/align-items:\s*center/);
    expect(rule).toMatch(/gap:\s*var\(--sd-space-xs\)/);
  });

  it(".session-name line-height 28px 校准（13px/600 行内文字与 28px 行盒/按钮中线视觉共线）", () => {
    const rule = cssRule(css, ".session-name");
    expect(rule).toMatch(/line-height:\s*var\(--sd-ctl-h\)/); // 【批 M4/#161 重锚】同 .header-row 派生档
  });
});

// ---------- ⑤ tok/s 承接锚（#107：状态行退役后 running 态速度唯一可见面 = 用量指示 title） ----------

describe("Issue #107 ⑤ 实时 tok/s 并入用量指示 hover title（④ #109 联动位；A-④ 测量面语义原样）", () => {
  it("running 态样本差值入 title 追加段（+2000 tok / 2s = 1000 tok/s）；首样本无段不闪 0", () => {
    let now = 7_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    try {
      setRunState("starting");
      sendUsage(1_000, 200_000);
      expect(usageEl().title).not.toContain("tok/s"); // 首样本无差值 → 无段
      now += 2000;
      sendUsage(3_000, 200_000); // +2000 tok / 2s = 1000 tok/s（样本差 / 时间差）
      expect(usageEl().title).toContain("生成速度：1000 tok/s");
      // 三行聚合基线保持（#81 交付面）——tok/s 为追加段不吞并原三行
      const lines = usageEl().title.split("\n");
      expect(lines[0]).toContain("上下文用量");
      expect(lines[1]).toContain("当前模型");
      expect(lines[2]).toContain("会话");
      setRunState("idle");
      expect(usageEl().title).not.toContain("tok/s"); // idle 翻转段即撤（不留「上轮」段）
    } finally {
      vi.restoreAllMocks();
    }
  });

  it("底部模型钮零回退（#81/#104 交付面 = 模型名/thinking 唯一常驻位）：model_info 按钮消费保持", () => {
    sendModelInfo("glm-4.7", "high", "按钮锚会话");
    expect(modelNameEl().textContent).toBe("glm-4.7");
    expect(modelThinkingEl().textContent).toBe("· high");
    // 模型名/thinking 零状态行回潮：头部单行内无模型字面（状态行载体已退役）
    expect(headerEl().textContent ?? "").not.toContain("glm-4.7");
  });

  it("「(未设置模型)」占位唯一承载位 = 底部模型钮（#104 拼段退役口径随 #107 载体退役保持）", () => {
    sendModelInfo("", "off", "未设置锚会话");
    setRunState("idle");
    expect(modelNameEl().textContent).toBe("(未设置模型)");
    expect(modelThinkingEl().textContent).toBe("");
    expect(headerEl().textContent ?? "").not.toContain("(未设置模型)");
    expect(headerEl().textContent ?? "").not.toContain("空闲"); // idle 占行字面零回潮
  });
});
