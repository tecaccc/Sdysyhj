// Issue #77 合并单钮双态单测（TASK-048；#74 勘误评论增量——决策链锚 = #74 勘误留痕 +
// docs/tasks/TASK-046 §1/#7 勘误链在案；#74 首版分置已随 v0.1.23 闭环 46 分钟后勘误，
// 增量走新号不重开）。Issue #77 正文 = 完整规格（合并单钮 + 出壳 + 机制退役），交付物断言面：
//   ① #btn-stop 零命中（DOM 注入 :105-116 / 壳内绝对定位 / hidden 切换 / stop-active 联动全灭）；
//   ② 单钮双态语义：idle=发送（#74 反转盘规格零回退：24×24/disabled 盘消隐/aria「发送」）/
//     running=停止恒态（盘色 --sd-error + 停止图标 12px + aria/title「停止」+ 点击幂等 abort +
//     在途 disabled + 失败恢复 aborted/error/starting 复位）；
//   ③ 呼吸迁移：1.6s 从 #btn-stop 迁至 send 停止态（reduced-motion 口径——同形选择器降级，
//     原 #btn-stop 降级规则比特异性低一档的隐性失效随迁移修正）；
//   ④ Enter 行为回归：running + steer/followUp 插话/排队由 Enter 承载（FR-CHAT-06 零改动）；
//   ⑤ 壳内零操作钮 + #btn-aside 不动（#74 交付面保持：DOM 序 aside|send + 空输入 disabled）。
// 挂载口径：input-area.test.ts 同链路（ChatPanel.getHtml 真实模板 → jsdom → 冻结入口直载，
// 不经 esbuild 子进程；测试文件隔离 = 每文件全新模块图）；P-18 判据解耦全字面锚；
// #D-10 jsdom 无布局引擎 → 几何/层压为静态源断言（先例 = input-area ④ / visual-spacing 三代面）。
// P-10 变异自证红点锚定（/tmp 备份→变异→跑→还原，零仓库污染，留痕 docs/tasks/TASK-048 §7）：
//   变异 1「btn-stop 复活」= main.ts 回退独立钮注入 → ① 退役例红（DOM 零存在失败）；
//   变异 2「running 点击回插话」= sendBtn click 分支删 abort 路由 → ② 停止恒态例红；
//   变异 3「呼吸规则删」= styles.css 删 #btn-send.running 呼吸规则 → ③ 迁移例红。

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
// import.meta.url（file://）做字符串归一（先例 = input-area / composer-batch-a 同口径）。
function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");
const css = read("webview/styles/styles.css");

/** 提取单条 CSS 规则块（选择器声明域；选择器首次出现即目标规则，input-area 同口径）。 */
function cssRule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`${escaped}\\s*\\{[^}]*\\}`));
  return m ? m[0] : "";
}

// ---------- 挂载：真实 getHtml 模板 + 冻结入口源码直载（input-area 同链路） ----------

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-merge-send-stop-"));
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

const inputEl = (): HTMLTextAreaElement => document.getElementById("input") as HTMLTextAreaElement;
const sendBtn = (): HTMLButtonElement => document.getElementById("btn-send") as HTMLButtonElement;
const asideBtn = (): HTMLButtonElement => document.getElementById("btn-aside") as HTMLButtonElement;
const sendModeEl = (): HTMLSelectElement => document.getElementById("send-mode") as HTMLSelectElement;

/** 宿主 → webview run_state 投递（生产 postMessage 通道同构）。 */
function setRunState(state: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
}

function typeText(text: string): void {
  inputEl().value = text;
  inputEl().dispatchEvent(new Event("input", { bubbles: true }));
}

/** Enter 承载通道（#77 后 running 态插话/排队的按钮外唯一发送路径；FR-CHAT-06 零改动）。 */
function pressEnter(): void {
  inputEl().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
}

// ---------- ① #btn-stop 零命中（DOM/hidden/壳类联动全灭） ----------

describe("Issue #77 ① #btn-stop 整体退役", () => {
  it("DOM 零存在 + 壳内零操作钮 + hidden 切换/stop-active 联动面零挂载", () => {
    expect(document.getElementById("btn-stop")).toBeNull(); // DOM 注入退役（原 main.ts :105-116）
    const shell = document.getElementById("input-shell")!;
    expect([...shell.querySelectorAll("button")].map((b) => b.id)).toContain("shell-include-toggle"); // 【批 P11/#205 重锚】工具条入卡（壳内按钮族扩容——#77「壳内零操作钮」口径随 #205 翻案）
    // 壳类/属性联动面零挂载（running 翻转不驱动——机制退役，非仅当前态零值）
    setRunState("streaming");
    typeText("");
    expect(shell.classList.contains("stop-active")).toBe(false);
    expect(shell.hasAttribute("data-stop-alignment")).toBe(false);
    setRunState("idle");
    expect(shell.classList.contains("stop-active")).toBe(false);
  });

  it("源码零残留：main.ts stopBtn/hidden 切换/applyStopAlignment 全灭 + styles.css #btn-stop 规则域全灭", () => {
    // 去注释可执行源（退役注记中的旧机制提及不计——design-tokens 同口径）
    const mainSrc = read("webview/main.ts").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    expect(mainSrc).not.toMatch(/\bstopBtn\b/);
    expect(mainSrc).not.toMatch(/applyStopAlignment|INPUT_MIN_HEIGHT_PX/);
    expect(mainSrc).not.toMatch(/stop-active|stopAlignment/);
    expect(mainSrc).not.toMatch(/getElementById\("btn-stop"\)/);
    // CSS：独立钮主规则/hover/disabled/对位/让位全灭（keyframes 键名保留——呼吸迁移消费面唯一）
    expect(css.match(/#btn-stop\s*\{/g) ?? []).toHaveLength(0);
    expect(css).not.toContain(".input-shell[data-stop-alignment=");
    expect(css).not.toContain(".input-shell.stop-active");
    // 停止图标不随钮退役——迁入 #btn-send 同槽（模板既有 .btn-send-icon-stop 复用）
    expect(read("src/panel/chatPanel.ts")).toContain("btn-send-icon-stop");
  });
});

// ---------- ② 单钮双态语义（idle=发送 / running=停止恒态） ----------

describe("Issue #77 ② 单钮双态语义", () => {
  it("idle=发送：【#186 重锚】盘层退役规格零回退（透明底+fg 图标/disabled muted）+ aria/title「发送」+ 空输入禁用", () => {
    setRunState("idle");
    typeText("");
    expect(sendBtn().getAttribute("aria-label")).toBe("发送");
    expect(sendBtn().title).toBe("发送");
    expect(sendBtn().disabled).toBe(true); // 空输入禁用（#48 口径零回退）
    expect(sendBtn().classList.contains("running")).toBe(false);
    typeText("x");
    expect(sendBtn().disabled).toBe(false);
    // 【Issue #186（批 P1）重锚】盘层退役：透明底 + fg 图标（hover/pressed 单色阶梯/disabled muted）。
    // 【批 M4/#161 重锚】24×24 字面 → 小钮派生档 --sd-ctl-h-sm（round(13px × 1.85) = 24px 零漂移）。
    expect(cssRule("#btn-send")).toMatch(/width:\s*var\(--sd-ctl-h-sm\)/);
    expect(cssRule("#btn-send:not(:disabled):hover")).toMatch(/color-mix\(in srgb,\s*var\(--sd-fg\) 88%,\s*var\(--sd-bg\)\)/); // 【批 P11/#206】反转盘 fg↔bg mix 阶梯
    expect(cssRule("#btn-send:disabled")).toMatch(/color:\s*var\(--sd-fg-muted\)/);
    expect(cssRule("#btn-send")).not.toMatch(/--sd-accent/);
    typeText("");
  });

  it("running=停止恒态：【#186 重锚】图标 error 红无盘 + 停止图标 12px + aria/title「停止」+ 恒显（空输入不隐藏）", () => {
    setRunState("streaming");
    typeText("");
    expect(sendBtn().hidden).toBe(false); // 停止恒态恒显
    expect(sendBtn().disabled).toBe(false); // 未在途可停
    expect(sendBtn().classList.contains("running")).toBe(true); // 双态单源类
    expect(sendBtn().getAttribute("aria-label")).toBe("停止");
    expect(sendBtn().title).toBe("停止");
    // 【Issue #186（批 P1）重锚】盘层退役：停止态 = 图标 error 红（color 面，无盘）
    expect(cssRule("#btn-send.running")).toMatch(/background:\s*color-mix\(in srgb,\s*var\(--sd-error\) 86%,\s*var\(--sd-bg\)\)/); // 【批 P11/#206】红盘派生底
    expect(cssRule("#btn-send.running")).toMatch(/color:\s*var\(--sd-error-on\)/); // 白图标
    // 停止图标 12px（Issue #77 字面规格；模板 15px 经 main.ts 手术覆写）
    const stopIcon = sendBtn().querySelector("svg.btn-send-icon-stop")!;
    expect(stopIcon.getAttribute("width")).toBe("12");
    expect(stopIcon.getAttribute("height")).toBe("12");
    typeText("");
    setRunState("idle");
  });

  it("点击幂等 abort：第一击 abort + 在途 disabled「正在停止…」；再击零追加；aborted/error/idle/starting 复位", () => {
    sent.length = 0;
    typeText("");
    // aborted 失败恢复：停止后 run_state 回 aborted → 复位为 idle 发送语义（待发送状态）
    setRunState("streaming");
    sendBtn().click();
    expect(sent).toEqual([{ kind: "abort" }]);
    expect(sendBtn().disabled).toBe(true);
    expect(sendBtn().title).toBe("正在停止…");
    sendBtn().click(); // 幂等：第二击零追加（jsdom .click() 可穿透 disabled，guard 兑底）
    expect(sent).toHaveLength(1);
    setRunState("aborted"); // 失败/中止恢复路径
    expect(sendBtn().classList.contains("running")).toBe(false);
    expect(sendBtn().title).toBe("发送"); // 复位发送语义
    expect(sendBtn().disabled).toBe(true); // 空输入禁用（发送语义复位）
    // error 失败恢复同链
    sent.length = 0;
    setRunState("streaming");
    sendBtn().click();
    expect(sent).toEqual([{ kind: "abort" }]);
    setRunState("error");
    expect(sendBtn().title).toBe("发送");
    // starting 直启：旧在途标记归零（新轮停止钮重新可用）
    setRunState("streaming");
    sendBtn().click();
    setRunState("starting"); // 新运行轮直启（在途标记跨轮归零）
    expect(sendBtn().title).toBe("停止");
    expect(sendBtn().disabled).toBe(false);
    setRunState("idle");
  });
});

// ---------- ③ 呼吸迁移（1.6s 从 #btn-stop 迁至 send 停止态） ----------

describe("Issue #77 ③ 呼吸迁移断言", () => {
  it("启用面【批 P11/#206 重锚】：#btn-send.running:not(:disabled) .btn-send-icon-stop = btn-send-dot-breathe 1.6s（白点呼吸灯——disabled 停止呼吸）", () => {
    expect(cssRule("#btn-send.running:not(:disabled) .btn-send-icon-stop")).toMatch(
      /animation:\s*btn-send-dot-breathe var\(--sd-motion-breathe-cycle\) ease-in-out infinite/ /* 【批 M4/#156 重锚】1.6s 收敛 token——【批 P11/#206 重锚】白点呼吸灯（盘内停止图标） */,
    );
    expect(css).toContain("@keyframes btn-send-dot-breathe"); // 【批 P11/#206 重锚】白点键名（全钮 pulse 键名退役锄）
    expect(css.replace(/\/\*[\s\S]*?\*\//g, "")).not.toContain("@keyframes btn-stop-pulse");
    // 在途 disabled 不呼吸（「正在停止…」静止反馈，A-⑤ 口径迁移）
    expect(css).not.toMatch(/#btn-send\.running:disabled[^{]*\{[^}]*animation:\s*btn-send-dot-breathe/);
    // idle 发送态不呼吸（呼吸随 .running 停止态限定）
    expect(css).not.toMatch(/#btn-send:not\(:disabled\)\s+svg/);
  });

  it("动效门控口径（【批 M4/#157 重锚】reduce 块退役 → no-preference 正向包裹缺位即熄）", () => {
    // 门控：呼吸声明驻正向包裹（OS/宿主关动效 = 包裹不适用 = 零动画）；reduce 块全量退役。
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: no-preference\) \{\s*\n\s*#btn-send\.running:not\(:disabled\) \.btn-send-icon-stop\s*\{[\s\S]*?animation:\s*btn-send-dot-breathe var\(--sd-motion-breathe-cycle\)/,
    );
    expect(css.match(/@media \(prefers-reduced-motion: reduce\)/g) ?? []).toHaveLength(0);
    // 宿主开关第二层（body.sd-motion-off 全动效熄——#157 方案 2）
    expect(css).toMatch(/body\.sd-motion-off \*\s*\{[\s\S]*?animation:\s*none !important/);
    // 【批 P11/#206 重锚】白点呼吸 keyframes：opacity 1↔0.4 相位字面（红盘静止——零 scale/辉光）
    const keyframes = (css.match(/@keyframes btn-send-dot-breathe\s*\{[\s\S]*?\n\}/) ?? [""])[0];
    expect(keyframes).toMatch(/opacity:\s*1/);
    expect(keyframes).toMatch(/opacity:\s*0\.4/);
    expect(keyframes).not.toMatch(/transform|scale|box-shadow/);
  });
});

// ---------- ④ Enter 行为回归（插话/排队由 Enter 承载，FR-CHAT-06 零改动） ----------

describe("Issue #77 ④ Enter 行为回归（按钮停止态后插话/排队唯一发送路径）", () => {
  it("running + steer：Enter 发插话 prompt（mode=steer）；按钮点击=abort 非插话", () => {
    sent.length = 0;
    setRunState("streaming");
    sendModeEl().value = "steer";
    sendModeEl().dispatchEvent(new Event("change", { bubbles: true }));
    typeText("运行中插话文本");
    sendBtn().click(); // 停止恒态：点击 = abort
    expect(sent).toEqual([{ kind: "abort" }]);
    setRunState("idle");
    sent.length = 0;
    setRunState("streaming");
    sendModeEl().value = "steer";
    sendModeEl().dispatchEvent(new Event("change", { bubbles: true }));
    typeText("运行中插话文本");
    pressEnter(); // Enter 承载插话（FR-CHAT-06 零改动）
    expect(sent).toEqual([{ kind: "prompt", text: "运行中插话文本", mode: "steer" }]);
    expect(inputEl().value).toBe(""); // 发送后清空
    setRunState("idle");
  });

  it("running + followUp：Enter 入列零即时发送（A-⑥ 队列面零改动）；空文本 Enter 零发送", () => {
    sent.length = 0;
    setRunState("streaming");
    sendModeEl().value = "followUp";
    sendModeEl().dispatchEvent(new Event("change", { bubbles: true }));
    typeText("排队插话文本");
    pressEnter();
    expect(sent.filter((m) => (m as { kind?: string }).kind === "prompt")).toHaveLength(0); // 入列非即发
    const queueRow = document.getElementById("queue-row")!;
    expect(queueRow.textContent).toContain("排队插话文本");
    // 空文本 Enter 零发送（既有语义）
    typeText("");
    pressEnter();
    expect(sent.filter((m) => (m as { kind?: string }).kind === "prompt")).toHaveLength(0);
    setRunState("idle");
  });

  it("idle Enter 发送（mode=auto）零回退（双态后唯一 idle 发送路径之一，按钮/Enter 同分派链）", () => {
    sent.length = 0;
    setRunState("idle");
    typeText("普通发送文本");
    pressEnter();
    expect(sent).toEqual([{ kind: "prompt", text: "普通发送文本", mode: "auto" }]);
    expect(inputEl().value).toBe("");
    typeText("");
  });
});

// ---------- ⑤ #btn-aside 不动（#74 交付面保持） ----------

describe("Issue #77 ⑤ #btn-aside 不动（#74 交付面零回退）", () => {
  it("DOM 序 aside|send 相邻链保持 + 空输入 disabled 语义保持 + hover-fill 交互族保持", () => {
    const aside = asideBtn();
    expect(aside.nextElementSibling?.id).toBe("btn-send"); // 底部行序 spacer→steer-chip→aside→send
    expect(cssRule("#btn-aside")).toMatch(/width:\s*var\(--sd-ctl-h-sm\)/); // 【批 M4/#161 重锚】24px → --sd-ctl-h-sm
    expect(cssRule("#btn-aside:not(:disabled):hover")).toMatch(/background:\s*var\(--sd-hover-fill\)/);
    // 空输入 disabled 语义（A-⑦ 零语义变更）
    setRunState("idle");
    typeText("");
    expect(asideBtn().disabled).toBe(true);
    typeText("可搁置内容");
    expect(asideBtn().disabled).toBe(false);
    typeText("");
    expect(asideBtn().disabled).toBe(true);
  });
});
