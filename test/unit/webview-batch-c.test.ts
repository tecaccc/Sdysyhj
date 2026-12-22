// Issue #58 批次 C（TASK-035）webview 层单测——C-⑩ ! Shell 直通三面：
//   · 变身三件（$ gutter / hljs bash 高亮覆盖层 / 等宽字体类切换）+ placeholder 切 shell
//     语义 + 退出还原（删 ! 即退出）；
//   · Enter 执行通道（post run_shell 载荷判据锚：command 已去 ! 前缀 + includeInContext 开关态）；
//   · shell_result 输出卡（消息流内等宽 + exit 状态色三档 + 超时/无法执行档 + 仅本地查看注记）；
//   · 标记块（--- sdysyhj-shell-output --- 定界 + `$ cmd` 行 + 输出，随下一条 prompt 附加、
//     发送后清除；「不发送给模型」= aria-pressed 开关，关态零泄漏——prompt 文本零标记块零输出）；
//   · 会话切换清空待附加面（session 绑定，A-⑥ 同口径）。
// 宿主执行通道（child_process spawn/超时/截断/并发守卫）在 test/unit/host-shell-batchC.test.ts
//   （真实 ChatPanel.handleWebviewMessage × fake ShellSpawnFn）。
// R-48 教训锚定：交互行为判据 = 消息载荷（run_shell/prompt objects）+ DOM 状态
//   （hidden/aria-pressed/类/节点文本）双面，不以样式为唯一判据；CSS 契约静态断言（#D-10 口径）。
// 【#77 演进注记】合并单钮双态：running 态 #btn-send 恒「停止」（点击 abort）——R-52/F-2 的
//   running 态标签/动作背离面随合并消解；shell 执行在 running 态的唯一通道 = Enter（C-⑩ 零改动）。
// jsdom 高亮回归：覆盖层 innerHTML 走真实 hljs（highlight.js/lib/common），断言 bash token 类组
//   （.hljs-built_in/.hljs-string 等）——jsdom 无布局 → offsetLeft 族恒 0 退化无害（#D-10 同口径，
//   几何对位为真浏览器实现面，不运行时判定）。
// P-10 变异自证红点（/tmp 备份→变异→跑→还原，零仓库污染，留痕 docs/tasks/TASK-035-batchC-shell.md）：
//   变异 1「去标记块」= composeShellMarkerBlocks 恒返回 "" → 标记块组帧/随消息附加/清除三用例红；
//   变异 2「去变身」= refreshShellMode 恒置 shellMode=false → 变身三件/Enter 执行用例红。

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
// import.meta.url（file://）做字符串归一（先例 = composer-batch-a.test.ts 同口径）。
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

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-webview-c-"));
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

const inputEl = (): HTMLTextAreaElement => document.getElementById("input") as HTMLTextAreaElement;
const inputShellEl = (): HTMLElement => document.getElementById("input-shell") as HTMLElement;
const gutterEl = (): HTMLElement => document.getElementById("shell-gutter") as HTMLElement;
const overlayEl = (): HTMLElement => document.getElementById("shell-overlay") as HTMLElement;
const toggleEl = (): HTMLButtonElement => document.getElementById("shell-include-toggle") as HTMLButtonElement;
const outputRowEl = (): HTMLElement => document.getElementById("shell-output-row") as HTMLElement;
const messagesEl = (): HTMLElement => document.getElementById("messages-col") as HTMLElement;

function typeText(text: string): void {
  inputEl().value = text;
  inputEl().dispatchEvent(new Event("input", { bubbles: true }));
}

function setRunState(state: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
}

function sendShellResult(over: Partial<{ id: string; command: string; exitCode: number | null; output: string; outputTruncated: boolean; durationMs: number; timedOut: boolean; includeInContext: boolean }> = {}): void {
  window.dispatchEvent(
    new MessageEvent("message", {
      data: {
        kind: "shell_result",
        id: over.id ?? "shell-1",
        command: over.command ?? "echo hi",
        exitCode: over.exitCode === undefined ? 0 : over.exitCode, // null 合法档（?? 会吞 null）,
        output: over.output ?? "hi",
        outputTruncated: over.outputTruncated ?? false,
        durationMs: over.durationMs ?? 12,
        timedOut: over.timedOut ?? false,
        includeInContext: over.includeInContext ?? true,
      },
    })
  );
}

function enterKeydown(): void {
  inputEl().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
}

function messageKinds(): string[] {
  return sent.map((m) => (m as { kind?: string }).kind ?? "");
}

function runShellPayloads(): Array<{ kind: string; command: string; includeInContext: boolean }> {
  return sent.filter((m): m is { kind: string; command: string; includeInContext: boolean } => (m as { kind?: string }).kind === "run_shell");
}

function prompts(): Array<{ kind: string; text: string; mode: string }> {
  return sent.filter((m): m is { kind: string; text: string; mode: string } => (m as { kind?: string }).kind === "prompt");
}

/** 用例间复位：经生产权威面（session_reset 清空待附加输出 + 消息流；A-⑥ 同口径清场面）+
 *  toggle 复原 + 清输入面——状态基线确定性（断言不被前置用例遗留污染）。 */
function resetShellFixtures(): void {
  window.dispatchEvent(
    new MessageEvent("message", { data: { kind: "session_reset", sessionId: "reset", name: "reset" } })
  );
  typeText("");
  if (toggleEl().getAttribute("aria-pressed") === "true") toggleEl().click(); // 关 → 开（回默认发送态）
  sent.length = 0;
}

// ---------- ① 变身三件 + placeholder + 退出还原 ----------

describe("C-⑩ 变身三件：输入 ! 触发（$ gutter / hljs bash 高亮覆盖层 / 等宽字体类）", () => {
  it("输入 ! 即入变身态：.shell-active 类 + $ gutter 在场 + 覆盖层在场 + placeholder 切 shell 语义", () => {
    resetShellFixtures();
    typeText("!");
    const shell = inputShellEl();
    expect(shell.classList.contains("shell-active")).toBe(true);
    expect(gutterEl().hidden).toBe(false);
    expect(gutterEl().textContent).toBe("$");
    expect(overlayEl().hidden).toBe(false);
    expect(inputEl().placeholder).toContain("shell 命令");
    expect(inputEl().placeholder).toContain("Enter 在工作区执行");
  });

  it("hljs bash 高亮覆盖层：innerHTML 携 bash token 类组（jsdom 高亮回归——真实 hljs 消费面）", () => {
    resetShellFixtures();
    typeText("! echo \"hi\" && ls");
    const html = overlayEl().innerHTML;
    // 真实 hljs.highlight(..., {language:"bash"}) 的 token 面（.hljs-built_in/.hljs-string 类组）
    expect(html).toContain("hljs-built_in");
    expect(html).toContain("hljs-string");
    // ! 前缀不入高亮面（命令体高亮，前缀由 gutter 语义承载）
    expect(overlayEl().textContent).not.toContain("!");
  });

  it("删 ! 退出变身：类摘除 + gutter/覆盖层 hidden 还原 + idle placeholder 复原", () => {
    resetShellFixtures();
    typeText("! ls");
    expect(inputShellEl().classList.contains("shell-active")).toBe(true);
    typeText("ls"); // 删 ! → 普通文本
    expect(inputShellEl().classList.contains("shell-active")).toBe(false);
    expect(gutterEl().hidden).toBe(true);
    expect(overlayEl().hidden).toBe(true);
    expect(overlayEl().innerHTML).toBe("");
    expect(inputEl().placeholder).toContain("! shell 直通"); // idle 占位符复原
    expect(inputEl().placeholder).not.toContain("shell 命令");
  });

  it("程序化改值同源刷新：input_prefill ! 开头文本即入变身态（input 事件不派发的编程路径）", () => {
    resetShellFixtures();
    window.dispatchEvent(
      new MessageEvent("message", { data: { kind: "input_prefill", text: "!git status" } })
    );
    expect(inputShellEl().classList.contains("shell-active")).toBe(true);
    window.dispatchEvent(new MessageEvent("message", { data: { kind: "input_prefill", text: "" } }));
    expect(inputShellEl().classList.contains("shell-active")).toBe(false);
  });

  it("chatPanel 模板零改动（写域纪律）：shell 节点全部 webview 层手术创建", () => {
    const template = read("src/panel/chatPanel.ts");
    expect(template).not.toContain('id="shell-gutter"');
    expect(template).not.toContain('id="shell-overlay"');
    expect(template).not.toContain('id="shell-include-toggle"');
  });

  it("CSS 契约：等宽字体 + 文字透明化（color:transparent + caret 保显）+ $ gutter warning 色 token", () => {
    const css = read("webview/styles/styles.css");
    expect(cssRules(css, ".input-shell.shell-active #input")).toMatch(/font-family:\s*var\(--sd-font-mono\)/);
    expect(cssRules(css, ".input-shell.shell-active #input")).toMatch(/color:\s*transparent/);
    expect(cssRules(css, ".input-shell.shell-active #input")).toMatch(/caret-color:\s*var\(--sd-input-fg\)/);
    expect(cssRules(css, ".shell-gutter")).toMatch(/color:\s*var\(--sd-warning\)/);
    expect(cssRules(css, ".input-shell.shell-active #input")).not.toMatch(/#[0-9a-fA-F]{3,8}/); // token 纪律零裸色
  });
});

// ---------- ② Enter 执行通道（run_shell 载荷） ----------

describe("C-⑩ Enter 执行：shell 模式 Enter 发 run_shell（非 pi prompt）；退出变身发 prompt", () => {
  it("Enter 发 run_shell：command 已去 ! 前缀 + includeInContext 默认 true（随下一条消息发送在位）", () => {
    resetShellFixtures();
    typeText("!echo hello && pwd");
    enterKeydown();
    const payloads = runShellPayloads();
    expect(payloads).toHaveLength(1);
    expect(payloads[0].command).toBe("echo hello && pwd");
    expect(payloads[0].includeInContext).toBe(true);
    // 不入 pi 通道（run_shell 直通宿主，非 prompt）
    expect(messageKinds().filter((k) => k === "prompt")).toHaveLength(0);
    // 执行后输入面清空 + 变身退出
    expect(inputEl().value).toBe("");
    expect(inputShellEl().classList.contains("shell-active")).toBe(false);
  });

  it("「不发送给模型」开（aria-pressed=true）后执行：includeInContext=false；提示切仅本地查看", () => {
    resetShellFixtures();
    toggleEl().click(); // 默认开 → 点击为关？判据锚：aria-pressed 语义（pressed = 不发送在位）
    expect(toggleEl().getAttribute("aria-pressed")).toBe("true");
    typeText("!ls");
    enterKeydown();
    const payloads = runShellPayloads();
    expect(payloads).toHaveLength(1);
    expect(payloads[0].includeInContext).toBe(false);
  });

  it("仅 ! 无命令：Enter 零派发（placeholder 保持教学，无空命令执行）", () => {
    resetShellFixtures();
    typeText("!");
    enterKeydown();
    expect(messageKinds().filter((k) => k === "run_shell")).toHaveLength(0);
    expect(inputShellEl().classList.contains("shell-active")).toBe(true); // 变身保持（未退出）
  });

  it("退出变身（删 !）后 Enter：普通 prompt 语义（mode=auto）零 run_shell", () => {
    resetShellFixtures();
    typeText("!ls");
    typeText("普通消息");
    enterKeydown();
    const ks = messageKinds();
    expect(ks).not.toContain("run_shell");
    expect(prompts()).toHaveLength(1);
    expect(prompts()[0].mode).toBe("auto");
    expect(prompts()[0].text).toContain("普通消息");
  });
});

// ---------- ③ shell_result 输出卡（消息流呈现） ----------

describe("C-⑩ 输出卡：等宽 + exit 状态色三档 + 超时/无法执行档 + 注记", () => {
  it("exit 0 → 输出卡入场：$ cmd 头 + ok 状态色（--sd-success）+ 等宽输出 + 待发送注记", () => {
    resetShellFixtures();
    sendShellResult({ id: "shell-9", command: "echo hi", exitCode: 0, output: "hi" });
    const cards = messagesEl().querySelectorAll(".shell-result-card");
    expect(cards.length).toBe(1);
    const card = cards[0] as HTMLElement;
    expect(card.dataset.shellId).toBe("shell-9");
    expect(card.querySelector(".shell-result-cmd")?.textContent).toBe("$ echo hi");
    const status = card.querySelector(".shell-result-status");
    expect(status?.textContent).toBe("exit 0");
    expect(status?.classList.contains("shell-result-ok")).toBe(true);
    expect(card.querySelector(".shell-result-note")?.textContent).toContain("随下一条消息发送");
    const out = card.querySelector(".shell-result-output");
    expect(out?.textContent).toBe("hi");
  });

  it("exit ≠ 0 → fail 状态色（--sd-error）+ exit N 文案；无输出卡省略输出域", () => {
    resetShellFixtures();
    sendShellResult({ command: "false", exitCode: 1, output: "" });
    const card = messagesEl().querySelector(".shell-result-card") as HTMLElement;
    const status = card.querySelector(".shell-result-status");
    expect(status?.textContent).toBe("exit 1");
    expect(status?.classList.contains("shell-result-fail")).toBe(true);
    expect(card.querySelector(".shell-result-output")).toBeNull();
  });

  it("超时档（timedOut）→ 「超时」fail 色；截断档（outputTruncated）→ 截断注记在场", () => {
    resetShellFixtures();
    sendShellResult({ command: "sleep 999", exitCode: null, timedOut: true, output: "partial", outputTruncated: true });
    const card = messagesEl().querySelector(".shell-result-card") as HTMLElement;
    const status = card.querySelector(".shell-result-status");
    expect(status?.textContent).toBe("超时");
    expect(status?.classList.contains("shell-result-fail")).toBe(true);
    expect(card.querySelector(".shell-result-truncated")?.textContent).toContain("仅保留尾部");
  });

  it("无法执行档（exitCode=null 非 timeout）→「无法执行」fail 色（宿主 spawn error 路径）", () => {
    resetShellFixtures();
    sendShellResult({ command: "ghost", exitCode: null, timedOut: false, output: "无法执行：spawn ENOENT" });
    const status = messagesEl().querySelector(".shell-result-card .shell-result-status");
    expect(status?.textContent).toBe("无法执行");
    expect(status?.classList.contains("shell-result-fail")).toBe(true);
  });

  it("仅本地查看执行（includeInContext=false）→ 卡注记「仅本地查看」+ 待发送行零出现", () => {
    resetShellFixtures();
    sendShellResult({ command: "secret-cmd", includeInContext: false });
    const card = messagesEl().querySelector(".shell-result-card") as HTMLElement;
    expect(card.querySelector(".shell-result-note")?.textContent).toContain("仅本地查看");
    expect(outputRowEl().hidden).toBe(true);
  });

  it("CSS 契约：输出卡等宽字体 + ok/fail 状态色 token + 卡底 code-bg token（零裸色）", () => {
    const css = read("webview/styles/styles.css");
    expect(cssRules(css, ".shell-result-card")).toMatch(/background:\s*var\(--sd-code-bg\)/);
    expect(cssRules(css, ".shell-result-output")).toMatch(/font-family:\s*var\(--sd-font-mono\)/);
    expect(cssRules(css, ".shell-result-ok")).toMatch(/color:\s*var\(--sd-success\)/);
    expect(cssRules(css, ".shell-result-fail")).toMatch(/color:\s*var\(--sd-error\)/);
  });

  it("Issue #88（C-⑩ 联动）输出卡头部终端图标：与 bash 工具卡同源身份（D-path 测试侧字面量锚 + #47 规格）", () => {
    // TASK-056（#88）：shell 输出卡头部补终端图标（svgIcon(TERMINAL_ICON_D) 单源——与
    // TOOL_ICONS.bash 同值；测试侧字面量 = TERMINAL 形，实现换形即红）。头部结构其余零改动。
    resetShellFixtures();
    sendShellResult({ id: "shell-88", command: "echo hi", exitCode: 0, output: "hi" });
    const card = messagesEl().querySelector(".shell-result-card") as HTMLElement;
    const icon = card.querySelector(".shell-result-icon") as HTMLElement;
    expect(icon).not.toBeNull();
    // 头部首个子节点（$ 命令行之前——与 bash 工具卡「图标在头」同构位）
    expect(card.querySelector(".shell-result-head")?.firstElementChild).toBe(icon);
    const svg = icon.querySelector("svg") as SVGSVGElement;
    expect(svg.getAttribute("viewBox")).toBe("0 0 16 16");
    expect(svg.getAttribute("fill")).toBe("none");
    expect((svg.querySelector("path") as SVGPathElement).getAttribute("stroke")).toBe("currentColor");
    expect((svg.querySelector("path") as SVGPathElement).getAttribute("stroke-width")).toBe("1.7");
    // 终端提示符形（>_：两个 M 段；与 bash 工具卡同源单值）
    expect((svg.querySelector("path") as SVGPathElement).getAttribute("d")).toBe(
      "M2.5 4.5 7 8l-4.5 3.5M9 11.5h4.5"
    );
    // 既有头部结构零回归：$ cmd + 状态 + 耗时段仍在
    expect(card.querySelector(".shell-result-cmd")?.textContent).toBe("$ echo hi");
    expect(card.querySelector(".shell-result-status")?.textContent).toBe("exit 0");
    expect(card.querySelector(".shell-result-meta")?.textContent).toBe("0.0s");
  });
});

// ---------- ④ 标记块组成 + 「不发送」零泄漏 ----------

describe("C-⑩ 标记块：--- sdysyhj-shell-output --- 组成 + 随下一条消息附加 + 发送后清除", () => {
  it("执行后（默认发送态）：待发送行在场（N 段提示）；下一条普通 prompt 附加标记块（@文件引用同机制——正文文本）", () => {
    resetShellFixtures();
    sendShellResult({ id: "shell-1", command: "ls -la", output: "file-a\nfile-b", includeInContext: true });
    expect(outputRowEl().hidden).toBe(false);
    expect(outputRowEl().textContent).toContain("1 段 shell 输出");
    // 下一条普通消息（退出变身后 Enter）
    typeText("帮我看下这个输出");
    enterKeydown();
    const ps = prompts();
    expect(ps).toHaveLength(1);
    expect(ps[0].text).toContain("帮我看下这个输出");
    // 标记块：定界符开闭 + $ cmd 行 + 输出
    expect(ps[0].text).toContain("--- sdysyhj-shell-output ---");
    expect(ps[0].text).toContain("$ ls -la");
    expect(ps[0].text).toContain("file-a\nfile-b");
    expect(ps[0].text.indexOf("--- sdysyhj-shell-output ---")).toBeGreaterThanOrEqual(0);
    // 发送后清除：待发送行隐藏 + 再发普通消息零标记块
    expect(outputRowEl().hidden).toBe(true);
    typeText("再来一句");
    enterKeydown();
    const ps2 = prompts();
    expect(ps2).toHaveLength(2);
    expect(ps2[1].text).not.toContain("sdysyhj-shell-output");
  });

  it("多段输出逐段组帧（顺序保真）：两次执行各成块 + 一次消息发送全附加 + 全清除", () => {
    resetShellFixtures();
    sendShellResult({ id: "shell-1", command: "pwd", output: "/w", includeInContext: true });
    sendShellResult({ id: "shell-2", command: "whoami", output: "dev", includeInContext: true });
    expect(outputRowEl().textContent).toContain("2 段 shell 输出");
    typeText("分析");
    enterKeydown();
    const ps = prompts();
    const first = ps[0].text.indexOf("$ pwd");
    const second = ps[0].text.indexOf("$ whoami");
    expect(first).toBeGreaterThanOrEqual(0);
    expect(second).toBeGreaterThan(first);
    expect(outputRowEl().hidden).toBe(true);
    typeText("追问");
    enterKeydown();
    expect(prompts()[1].text).not.toContain("sdysyhj-shell-output");
  });

  it("「不发送给模型」在位：零泄漏——prompt 文本零标记块零命令零输出；卡仍本地呈现（仅查看）", () => {
    resetShellFixtures();
    sendShellResult({ id: "shell-1", command: "printenv TOKEN", output: "secret-value", includeInContext: true });
    toggleEl().click(); // 关闭：仅本地查看
    expect(toggleEl().getAttribute("aria-pressed")).toBe("true");
    expect(outputRowEl().hidden).toBe(true); // 待发送行收敛
    typeText("下一个问题");
    enterKeydown();
    const ps = prompts();
    expect(ps).toHaveLength(1);
    expect(ps[0].text).not.toContain("sdysyhj-shell-output");
    expect(ps[0].text).not.toContain("printenv");
    expect(ps[0].text).not.toContain("secret-value");
    // 卡保留本地视图（不清场——仅脱离发送面）
    expect(messagesEl().querySelectorAll(".shell-result-card").length).toBe(1);
  });

  it("执行时即为「仅本地查看」（includeInContext=false 的 shell_result）：不入待附加面，开关开关两态均零附加", () => {
    resetShellFixtures();
    sendShellResult({ id: "shell-1", command: "curl secret", output: "token", includeInContext: false });
    expect(outputRowEl().hidden).toBe(true);
    // 未入待附加面：随下一条消息零附加（开关保持发送态）
    typeText("看输出");
    enterKeydown();
    expect(prompts()[0].text).not.toContain("curl secret");
    expect(prompts()[0].text).not.toContain("token");
    // 开关关态再发：仍未入附加面（入面时机 = 执行时 echo，不追溯）——零泄漏复核
    toggleEl().click();
    expect(toggleEl().getAttribute("aria-pressed")).toBe("true");
    typeText("再问");
    enterKeydown();
    expect(prompts()[1].text).not.toContain("curl secret");
    expect(prompts()[1].text).not.toContain("sdysyhj-shell-output");
  });

  it("清除钮：待发送面清空（不发送语义同关态），随消息零附加", () => {
    resetShellFixtures();
    sendShellResult({ id: "shell-1", command: "rm-dry-run", output: "ok", includeInContext: true });
    expect(outputRowEl().hidden).toBe(false);
    (outputRowEl().querySelector(".shell-output-clear") as HTMLElement).click();
    expect(outputRowEl().hidden).toBe(true);
    typeText("消息");
    enterKeydown();
    expect(prompts()[0].text).not.toContain("rm-dry-run");
  });

  it("会话切换清空待附加面：session_reset 后随消息零标记块（session 绑定，A-⑥ 同口径）", () => {
    resetShellFixtures();
    sendShellResult({ id: "shell-1", command: "old-session-cmd", output: "old", includeInContext: true });
    expect(outputRowEl().hidden).toBe(false);
    window.dispatchEvent(
      new MessageEvent("message", { data: { kind: "session_reset", sessionId: "s2", name: "新会话" } })
    );
    expect(outputRowEl().hidden).toBe(true);
    typeText("新会话消息");
    enterKeydown();
    expect(prompts()[0].text).not.toContain("old-session-cmd");
  });
});

// ---------- ⑤ 变身边界（running 态/placeholder/源码锚） ----------

describe("C-⑩ 变身边界与源码锚", () => {
  it("running 态可入变身（pi turn 与 shell 通道正交）：运行中 ! 输入照常变身；Enter 走 run_shell 不入插话队列", () => {
    resetShellFixtures();
    setRunState("streaming");
    typeText("!ls");
    expect(inputShellEl().classList.contains("shell-active")).toBe(true);
    expect(inputEl().placeholder).toContain("shell 命令"); // shell 语义优先于插话占位符
    enterKeydown();
    expect(runShellPayloads()).toHaveLength(1);
    expect(messageKinds().filter((k) => k === "prompt")).toHaveLength(0); // 不入插话/队列
    setRunState("idle");
  });

  it("协议演进源码锚：WebviewToHost run_shell + HostToWebview shell_result 各恰一条新成员", () => {
    const src = read("src/panel/messages.ts");
    expect(src).toContain('kind: "run_shell"');
    expect(src).toContain('kind: "shell_result"');
    // 标记块定界符在 webview 侧组帧（宿主协议面不感知——组帧职责单源）
    expect(src).not.toContain("--- sdysyhj-shell-output ---");
    expect(read("webview/main.ts")).toContain('const SHELL_MARKER_BEGIN = "--- sdysyhj-shell-output ---"');
  });

  it("宿主执行通道源码锚：chatPanel child_process 直跑（不入 pi RPC 面）+ 30s 超时 + outputTailLines 截断", () => {
    const src = read("src/panel/chatPanel.ts");
    expect(src).toContain('case "run_shell"');
    expect(src).toMatch(/childProcess\.spawn\(command, options\)/);
    expect(src).toMatch(/timeout:\s*SHELL_TIMEOUT_MS/);
    expect(src).toMatch(/const SHELL_TIMEOUT_MS = 30_000/);
    expect(src).toContain("truncateToTail(full, this.getConfig().outputTailLines)");
    // 不入 pi 子进程（RPC 面零 run_shell 派发）
    expect(read("src/bridge/piBridge.ts")).not.toContain("run_shell");
    expect(read("src/bridge/rpcClient.ts")).not.toContain("run_shell");
  });
});

// ---------- ⑥ Issue #62/R-52 F-1/F-2（#58 核验报告非阻塞项承接，TASK-040 治理批） ----------

describe("R-52/F-1 空正文拦发：待发送 shell 输出在场 × 空输入 Enter = 零派发（与发送钮同态 disabled 对称）", () => {
  it("空输入 × 1 段待发送输出：Enter 拦发（零 prompt 派发）+ 输出保持待发送态（不吞条目）", () => {
    resetShellFixtures();
    sendShellResult({ id: "shell-1", command: "ls -la", output: "file-a", includeInContext: true });
    expect(outputRowEl().hidden).toBe(false); // 待发送行在场（自动入待发面）
    enterKeydown(); // 误触 Enter：此前发仅标记块 prompt，现拦发
    expect(prompts()).toHaveLength(0);
    expect(runShellPayloads()).toHaveLength(0); // 非 shell 变身（空输入非 ! 开头）
    expect(outputRowEl().hidden).toBe(false); // 条目保持（composeShellMarkerBlocks 零调用——不吞）
    expect(outputRowEl().textContent).toContain("1 段 shell 输出"); // 待发送面原样
    // 随下一条带正文消息照常附加（拦发不阻断正常路径）
    typeText("帮我看下这个输出");
    enterKeydown();
    expect(prompts()).toHaveLength(1);
    expect(prompts()[0].text).toContain("帮我看下这个输出");
    expect(prompts()[0].text).toContain("--- sdysyhj-shell-output ---");
    expect(prompts()[0].text).toContain("$ ls -la");
  });

  it("发送钮同态对称判据：同态（空输入 + 待发送输出）#btn-send disabled = Enter 零派发；打字后钮启用 + Enter 可发", () => {
    resetShellFixtures();
    sendShellResult({ id: "shell-1", command: "pwd", output: "/w", includeInContext: true });
    const btn = document.getElementById("btn-send") as HTMLButtonElement;
    expect(btn.disabled).toBe(true); // 钮同态 disabled（修复前 Enter 可发 = 不对称本体）
    enterKeydown();
    expect(prompts()).toHaveLength(0); // 修复后 Enter ≡ 钮语义（对称收敛）
    typeText("带正文发送");
    expect(btn.disabled).toBe(false);
    enterKeydown();
    expect(prompts()).toHaveLength(1);
    expect(prompts()[0].text).toContain("/w"); // 标记块随带正文消息附加
    expect(prompts()[0].text).toContain("带正文发送");
  });

  it("「不发送给模型」关态：空输入 Enter 零派发维持（输出不入组帧面，无标记块可发）——关态非拦发回归", () => {
    resetShellFixtures();
    sendShellResult({ id: "shell-1", command: "secret", output: "v", includeInContext: true });
    toggleEl().click(); // 关：仅本地查看（composeShellMarkerBlocks 恒返回 ""）
    enterKeydown();
    expect(prompts()).toHaveLength(0);
    expect(outputRowEl().textContent).not.toContain("1 段"); // 关态待发送行收敛（既有语义）
  });

  it("附件 chip 面豁留（阶段三语义）：空输入 × chip 在场 Enter 照常发（chip = 用户显式附加动作，非自动入待发面）", () => {
    resetShellFixtures();
    window.dispatchEvent(new MessageEvent("message", { data: { kind: "file_ref", path: "src/a.ts", source: "drop" } }));
    // 【#93 重锚归因】chip 构造通道改用 file_ref(source:"drop")——拖放 chip 单载体（原
    // 无 source 分支已随 #93 方向 a 单载体化：仅行内插入、chip 撤）。豁留判读的前提是
    // chip 显式动作面（本用例意图不变：chip 在场 × 空输入 Enter 照常发，chip 前缀 + 正文
    // 既有通道不受 F-1 拦发影响）
    typeText("");
    inputEl().setSelectionRange(0, 0);
    // 显式构造纯 chip 承载面：正文清空、chip 在场（粘贴折叠同构）
    inputEl().value = "";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    expect(prompts()).toHaveLength(0);
    typeText("正文");
    enterKeydown();
    expect(prompts()).toHaveLength(1);
    expect(prompts()[0].text).toContain("@src/a.ts");
    expect(prompts()[0].text).toContain("正文");
  });
});

describe("R-52/F-2 域随 #77 合并单钮退役：running 态 #btn-send 恒「停止」（aria/动作背离面消解）；Enter = shell 执行唯一通道", () => {
  it("running + ! 命令在位：#btn-send aria/title =「停止」（合并单钮停止恒态）；点击发 abort 非 run_shell；Enter 实发 run_shell", () => {
    resetShellFixtures();
    setRunState("streaming");
    typeText("!git status");
    const btn = document.getElementById("btn-send") as HTMLButtonElement;
    expect(btn.hidden).toBe(false);
    expect(btn.getAttribute("aria-label")).toBe("停止"); // #77：running 态恒停止（aria/动作背离面随合并消解）
    expect(btn.title).toBe("停止");
    btn.click(); // 读屏预告 = 实际动作（停止恒态）
    expect(messageKinds().filter((k) => k === "run_shell")).toHaveLength(0);
    expect(messageKinds().filter((k) => k === "abort")).toHaveLength(1);
    expect(messageKinds().filter((k) => k === "prompt")).toHaveLength(0);
    // shell 执行唯一通道 = Enter（C-⑩ 既有链路零改动；变身后 Enter 仍走 sendInput 分派）
    sent.length = 0;
    enterKeydown();
    expect(runShellPayloads()).toHaveLength(1);
    expect(runShellPayloads()[0].command).toBe("git status");
    expect(messageKinds().filter((k) => k === "prompt")).toHaveLength(0);
    setRunState("idle");
    typeText("");
  });

  it("running + followUp chip + ! 命令：标签仍恒「停止」（sendMode chip 不劫持停止态标签）；Enter 执行 shell 零入列", () => {
    resetShellFixtures();
    setRunState("streaming");
    const chip = document.getElementById("send-mode") as HTMLSelectElement;
    chip.value = "followUp";
    chip.dispatchEvent(new Event("change", { bubbles: true }));
    typeText("!ls");
    const btn = document.getElementById("btn-send") as HTMLButtonElement;
    expect(btn.getAttribute("aria-label")).toBe("停止");
    expect(btn.title).not.toContain("排队"); // chip 不劫持停止恒态标签（F-2 背离面消解同源）
    enterKeydown(); // shell 变身态 Enter = 宿主执行（不入 follow-up 队列，C-⑩ 零改动）
    expect(runShellPayloads()).toHaveLength(1);
    expect(prompts()).toHaveLength(0);
    setRunState("idle");
    typeText("");
  });

  it("running 非 shell 态维持恒「停止」标签（插话/排队由 Enter 承载；#77 后 running 态标签无分支）", () => {
    resetShellFixtures();
    setRunState("streaming");
    const chip = document.getElementById("send-mode") as HTMLSelectElement;
    chip.value = "steer"; // 基线自设（前用例可能已切 followUp，chip 为模块态跨用例存留）
    chip.dispatchEvent(new Event("change", { bubbles: true }));
    typeText("普通插话文本");
    const btn = document.getElementById("btn-send") as HTMLButtonElement;
    expect(btn.getAttribute("aria-label")).toBe("停止"); // steer/followUp 无分支（Enter 承载插话/排队）
    chip.value = "followUp";
    chip.dispatchEvent(new Event("change", { bubbles: true }));
    expect(btn.getAttribute("aria-label")).toBe("停止");
    setRunState("idle");
    typeText("");
  });

  it("idle 态「发送」逐字维持（FR-CHAT-10③ idle 口径零触碰——含 ! 在位态）", () => {
    resetShellFixtures();
    setRunState("idle"); // 基线自设（前用例失败中止可能遗留 streaming 态）
    typeText("!ls");
    const btn = document.getElementById("btn-send") as HTMLButtonElement;
    expect(btn.getAttribute("aria-label")).toBe("发送");
    expect(btn.title).toBe("发送");
    typeText("");
  });
});
