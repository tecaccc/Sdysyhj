// Issue #83 头部状态行纯展示单测（TASK-057 批次 D：范式统一三连之①）：
//   ① 状态行零监听——click/dblclick 零派发亲测（jsdom 事件驱动 + postMessage 捕获计数）+
//     源码锚（main.ts 可执行源零 statusLine 监听）；
//   ② 纯展示锚——title 语义更新（「点击切换模型」退役 → 状态语义说明）+ CSS 纯展示面
//     （cursor 归位 default、:hover 下划线规则退役）+ 状态内容功能保持（refreshStatusLine
//     拼段随 run_state 联动——运行状态 · 模型文本在位）；
//   ③ 命令通道保留锚——sdysyhj.switchModel/switchThinking 命令（package.json contributes +
//     extension.ts 注册面）+ hostActions showModelPicker/showThinkingPicker QuickPick 实现 +
//     chatPanel 委托成员；宿主消息路由退役锚（chatPanel case 分支删除——协议成员保留作
//     兼容窗口，#73 历史钮退役口径同族：UI 派发退役、命令通道保留）；
//   ④ 行盒 28px 校准——.header-row min-height 28px（#73 图标钮 28×28 行盒重校）+ 双钮
//     28×28 恒等（静态断言）+ .header-actions 显式 inline-flex/align-items center（双钮
//     水平排布——display:grid 钮无容器规则时纵向堆叠的根因修）+ .session-name line-height
//     28px（13px 文字与 28px 行盒/按钮中线视觉共线）。
//
// Issue #104（批 G1 勘误增量，TASK-062）：#83 规格「内容功能保持」经人类意图澄清勘误为
// 「拼段退役」——模型名/thinking 唯一常驻位 = 底部模型钮（#81 交付面），状态行 = 运行状态 +
// tok/s（A-④ 交付面）；② 块断言同步改写：title 模型段退役 + model_info 后零拼段 +
// 底部模型钮零回退 + 退役面源码锚（refreshStatusLine 函数域 grep 零命中）+ tok/s 段回归。
// 挂载口径：ChatPanel.getHtml 真实模板（resolveWebviewView 提取，vscode 模块经 vitest alias 桩）
// → jsdom body → 动态 import webview/main.ts（冻结入口源码直载，header-convergence 同链路）。
// P-10 变异自证红点锚定（/tmp 备份→变异→定向跑→还原，逐轮 sha256 核证，留痕
//   docs/tasks/TASK-057-batchD-paradigm.md §4）：
//   变异 1「监听复活」= main.ts 恢复 statusLine click 派发 → ① 零派发计数用例红；
//   变异 2「行盒回退」= styles.css .header-row min-height 28px → 24px → ④ 静态锚红。
//   变异 3「拼段复活」（Issue #104）= main.ts refreshStatusLine 恢复 currentModel/thinking
//   前缀拼段 → ② 瘦身断言红（/tmp 变异→还原，sha256 核证，TASK-062-batchG1-fix.md 留痕）。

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
/** 去注释可执行源（注释性提及不计——design-tokens 同口径；退役注记含旧派发字面不计）。 */
const execSource = (rel: string): string =>
  read(rel).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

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

const statusLineEl = (): HTMLElement => document.getElementById("status-line") as HTMLElement;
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

// ---------- ① 状态行零监听（零派发亲测） ----------

describe("Issue #83 ① 状态行转纯展示：click/dblclick 零监听零派发", () => {
  it("click/dblclick 亲测零派发（postMessage 计数零——无 QuickPick 触发链；#48 时代 click→switch_model/dblclick→switch_thinking 双残留退役）", () => {
    sent.length = 0;
    setRunState("idle"); // 事件驱动前先稳定态（ready 后 run_state 联动不误计——计数归零在投递后）
    sent.length = 0;
    statusLineEl().click();
    statusLineEl().dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    expect(sent).toHaveLength(0); // 零派发（任一协议消息均不应产生）
    setRunState("idle");
  });

  it("webview/main.ts 可执行源零 statusLine 监听（无死接线悬空面；注释退役注记不计）", () => {
    const src = execSource("webview/main.ts");
    expect(src).not.toMatch(/statusLine\.addEventListener/);
    // 派发字面零命中（switch_model/switch_thinking 全仓 webview 侧退役——见 ③ 协议兼容窗）
    expect(src).not.toContain('post({ kind: "switch_model" })');
    expect(src).not.toContain('post({ kind: "switch_thinking" })');
  });
});

// ---------- ② 纯展示锚（#83）+ 信息瘦身锚（#104 勘误） ----------

describe("Issue #83 ②/#104 状态行：纯展示锚 + 信息瘦身（模型名/thinking 拼段退役）", () => {
  it("title 语义：纯状态语义说明（运行状态 · 速度）——点击语义与模型段字面双退役", () => {
    const title = statusLineEl().getAttribute("title") ?? "";
    expect(title).not.toContain("点击"); // 交互语义字面退役（#83）
    expect(title).not.toContain("模型"); // 模型段随拼段退役——title 收敛状态语义（#104）
    expect(title).toContain("会话状态");
    // 模板源码锚（宿主模板写域——title 字面唯一合法源）
    expect(read("src/panel/chatPanel.ts")).not.toContain('title="点击切换模型"');
    expect(read("src/panel/chatPanel.ts")).toContain('title="会话状态（运行状态 · 速度）"');
  });

  it("CSS 纯展示面：cursor 归位 default + .status-line:hover 下划线规则退役（源码锚）", () => {
    const css = read("webview/styles/styles.css");
    const rule = cssRule(css, ".status-line");
    expect(rule).toMatch(/cursor:\s*default/);
    expect(rule).not.toMatch(/cursor:\s*pointer/);
    expect(css).not.toMatch(/\.status-line:hover\s*\{/); // hover 交互规则整体退役
  });

  it("信息瘦身（#104，#83 勘误）：model_info 后状态行零模型名/thinking 拼段；run_state 联动运行状态在位", () => {
    sendModelInfo("glm-4.7", "high", "瘦身锚会话");
    setRunState("streaming");
    const text = statusLineEl().textContent ?? "";
    expect(text).toContain("运行中"); // 运行状态单源在位（保留面）
    expect(text).not.toContain("glm-4.7"); // 模型名拼段退役
    expect(text).not.toContain("high"); // thinking 拼段退役
    setRunState("aborted");
    expect(statusLineEl().textContent).toContain("已中止");
    setRunState("idle");
  });

  it("「(未设置模型)」占位随拼段退役：空 model_info 后状态行零占位字面（未设置态由底部模型钮承载）", () => {
    sendModelInfo("", "off", "未设置锚会话");
    setRunState("idle");
    expect(statusLineEl().textContent).not.toContain("(未设置模型)");
    expect(statusLineEl().textContent).toContain("空闲");
    // 未设置态唯一承载位 = 底部模型钮占位文本（#81 交付面语义不动）
    expect(modelNameEl().textContent).toBe("(未设置模型)");
    expect(modelThinkingEl().textContent).toBe("");
  });

  it("底部模型钮零回退（#81 交付面 = 模型名/thinking 唯一常驻位）：model_info 按钮消费保持", () => {
    sendModelInfo("glm-4.7", "high", "按钮锚会话");
    expect(modelNameEl().textContent).toBe("glm-4.7");
    expect(modelThinkingEl().textContent).toBe("· high");
  });

  it("退役面源码锚：refreshStatusLine 函数域零 currentModel/currentThinkingLevel/占位字面 + refreshHeader 状态行消费删除（按钮消费保持）", () => {
    const src = execSource("webview/main.ts");
    const fn = src.slice(src.indexOf("function refreshStatusLine"), src.indexOf("function setRunState"));
    expect(fn).toContain("function refreshStatusLine"); // 切片完整性（函数在位）
    expect(fn).not.toContain("currentModel"); // 退役面 grep 零命中（函数域）
    expect(fn).not.toContain("currentThinkingLevel");
    expect(fn).not.toContain("(未设置模型)"); // 占位随拼段退役
    expect(fn).toContain("STATE_TEXT[runState]"); // 运行状态单源在位
    // model_info 双写点：状态行消费删除 + 按钮消费保持（协议零改动）
    const header = src.slice(src.indexOf("function refreshHeader"), src.indexOf("function formatSpeed"));
    expect(header).toContain("function refreshHeader"); // 切片完整性（函数在位）
    expect(header).not.toContain("refreshStatusLine()"); // 状态行消费退役（不随 model_info 重聚）
    expect(header).toContain('modelNameEl.textContent = model || "(未设置模型)"'); // 按钮消费保持
    expect(header).toContain("modelThinkingEl.textContent"); // #81 次文本消费保持
  });

  it("运行态 tok/s 段回归（A-④ 交付面随瘦身保持——状态行仍含实时速度段；composer-batch-a A-④ 同面）", () => {
    let now = 7_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    try {
      setRunState("starting");
      sendUsage(1_000, 200_000);
      expect(statusLineEl().textContent).not.toContain("tok/s"); // 首样本无差值不闪 0
      now += 2000;
      sendUsage(3_000, 200_000); // +2000 tok / 2s = 1000 tok/s（期望值推导：样本差 / 时间差）
      expect(statusLineEl().textContent).toMatch(/1000 tok\/s$/);
      setRunState("idle");
    } finally {
      vi.restoreAllMocks();
    }
  });
});

// ---------- ③ 命令通道保留锚（QuickPick 通道不删） ----------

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
    // 协议成员（WebviewToHost 联合成员在位——零路由命中即 default 静默忽略）
    const messages = read("src/panel/messages.ts");
    expect(messages).toContain('| { kind: "switch_model" }');
    expect(messages).toContain('| { kind: "switch_thinking" }');
  });
});

// ---------- ④ 行盒 28px 校准（双钮水平对齐） ----------

describe("Issue #83 ④ 行盒 28px 校准（.header-row 行盒 = 按钮高；双钮水平排布 + 中线共线）", () => {
  const css = read("webview/styles/styles.css");

  it(".header-row min-height 28px（24px 字符钮时代遗留值重校——行盒/按钮高度差消除）", () => {
    const rule = cssRule(css, ".header-row");
    expect(rule).toMatch(/min-height:\s*28px/);
    expect(rule).not.toMatch(/min-height:\s*24px/);
    expect(rule).toMatch(/align-items:\s*center/); // 行盒居中口径（既有保持）
  });

  it("双钮 28×28 恒等（#73 图标钮规格——.header-actions button 单规则双钮同几何）", () => {
    const rule = cssRule(css, ".header-actions button");
    expect(rule).toMatch(/width:\s*28px/);
    expect(rule).toMatch(/height:\s*28px/);
    // 挂载 DOM 三钮在位（header-convergence 同锚——【#86 重锚】两钮 → 三钮：会话钮入首位）
    const buttons = [...document.querySelectorAll(".header-actions button")];
    expect(buttons.map((b) => b.id)).toEqual(["btn-sessions", "btn-new", "btn-settings"]); // 【#86 重锚】会话钮入首位（头部全局导航三钮）
  });

  it(".header-actions 显式行向容器：inline-flex + align-items center + gap xs（display:grid 钮块级堆叠根因修——双钮恒水平并列）", () => {
    const rule = cssRule(css, ".header-actions");
    expect(rule).toMatch(/display:\s*inline-flex/);
    expect(rule).toMatch(/align-items:\s*center/);
    expect(rule).toMatch(/gap:\s*var\(--sd-space-xs\)/);
  });

  it(".session-name line-height 28px 校准（13px/600 行内文字与 28px 行盒/按钮中线视觉共线）", () => {
    const rule = cssRule(css, ".session-name");
    expect(rule).toMatch(/line-height:\s*28px/);
  });
});
