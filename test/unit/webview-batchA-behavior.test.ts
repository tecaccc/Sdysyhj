// 批次 A：行为缺陷修正四连单测（Issue #92/#93/#94/#95 = U-01~U-04；TASK-054）。
//   ① #92（U-01）发送钮判据并入 chip 面：chip>0 × 空正文 → 钮亮 + 点击与 Enter 双发一致 +
//      空且零 chip 钮死（#48「空输入满亮」反向语义不回潮）+ chip 删后回禁用 + 共源判据源码锚；
//   ② #93（U-02）@ 文件选中组帧单载体（双载去重）：选中后 prompt 中该路径恰一份 + N 文件各
//      恰一份 + 选中零 chip（单载体锚）+ file_ref 无 source 分支同向 + 粘贴路径回归零改动域
//      （折叠 chip 承载 + 发送单份——R-48 修复路径不回退）；
//   ③ #94（U-03）att-chip 行迁「壳之上」族位：DOM 位新锚（#input-col 内、.input-shell 之前、
//      壳内不含、族域对照）+ 窄面板无行向争宽静态锚（.att-chip max-width min(280px, 50%) +
//      行 min-width:0 + label ellipsis 回归——jsdom 无布局引擎，#D-10 静态源断言口径）；
//   ④ #95（U-04）模型行 name ellipsis 三件套：CSS 锚（overflow/ellipsis/min-width 与同卡 desc
//      同标对照）+ .model-item-chips flex-shrink:0 维持 + 长 id title 兜底 DOM 锚。
// 挂载口径：paste-badge / file-menu 同链路（ChatPanel.getHtml 真实模板 → jsdom body → 冻结入口
//   源码直载，window MessageEvent 驱动宿主帧 + DOM 事件驱动交互）。
// P-10 变异自证（/tmp 备份→变异→定向跑→还原，零仓库污染，留痕 docs/tasks/TASK-054 §4）：
//   变异 1（#92）= refreshSendEnabled 回退 sendBtn.disabled = empty → ①钮亮/双发一致例红；
//   变异 2（#93）= selectFileMenuItem 恢复 addAttachChip → ②零 chip/恰一份例红；
//   变异 3（#94）= attChipRow 注入回退壳内 → ③DOM 位新锚红；
//   变异 4（#95）= .model-item-name 撤 overflow:hidden → ④三件套 CSS 锚红。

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

/** 提取单条 CSS 规则块（input-area.test.ts 同口径；断言面选择器均单次出现——亲证）。 */
function cssRule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`${escaped}\\s*\\{[^}]*\\}`));
  return m ? m[0] : "";
}

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-batcha-behavior-"));
/** webview → 宿主协议消息（acquireVsCodeApi stub 捕获）。 */
const sent: unknown[] = [];
let panel: ChatPanel | null = null;

/** 宿主 → webview 消息（生产 postMessage 通道同构）。 */
function hostMessage(data: unknown): void {
  window.dispatchEvent(new MessageEvent("message", { data: structuredClone(data) }));
}

beforeAll(async () => {
  const fakeWebview = {
    cspSource: "https://test.vscode-cdn.net",
    asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
    options: {},
    html: "",
    postMessage(): Promise<boolean> { return Promise.resolve(true); },
    onDidReceiveMessage(): { dispose(): void } { return { dispose(): void {} }; },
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
    postMessage: (m: unknown): void => { sent.push(structuredClone(m)); },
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
const attChipRow = (): HTMLElement => document.getElementById("att-chip-row") as HTMLElement;

function setRunState(state: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
}

function typeText(text: string): void {
  inputEl().value = text;
  inputEl().dispatchEvent(new Event("input", { bubbles: true }));
}

/** 类型至光标尾（@ 菜单触发链路同 file-menu.test.ts typeTo）。 */
function typeTo(text: string, cursor = text.length): void {
  inputEl().value = text;
  inputEl().setSelectionRange(cursor, cursor);
  inputEl().dispatchEvent(new Event("input", { bubbles: true }));
}

function enterKeydown(): void {
  inputEl().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
}

function pressKey(key: string): void {
  inputEl().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
}

function prompts(): { text: string; mode: string }[] {
  return sent.filter((m): m is { kind: string; text: string; mode: string } =>
    (m as { kind?: string }).kind === "prompt") as { text: string; mode: string }[];
}

/** chip 基线清零（生产删除钮逐一移除——composer-batch-a resetComposerFixtures 同口径）。 */
function clearChips(): void {
  for (let guard = 0; guard < 40; guard++) {
    const xs = attChipRow().querySelectorAll(".att-chip-x");
    if (xs.length === 0) break;
    (xs[0] as HTMLElement).click();
  }
}

/** file_list 注入 + 标准 @ 选中驱动（#93 共用面）。 */
const OPEN = ["src/main.ts", "docs/guide.md"];
const WORKSPACE = [
  "README.md",
  "package.json",
  "src/main.ts",
  "src/panel/chatPanel.ts",
  "docs/other.md",
];

function pushFileList(open: string[], workspace: string[]): void {
  hostMessage({ kind: "file_list", open, workspace });
}

// ---------- ① #92（U-01）发送钮判据并入 chip 面 ----------

describe("Issue #92（U-01）发送钮判据并入 chip 面（共源判据；钮/Enter 行为一致）", () => {
  it("①-1 chip>0 × 空正文 → 钮亮（修复前 disabled——同函数双标本体）+ Enter 照发（chip 单载组帧）", () => {
    setRunState("idle");
    sent.length = 0;
    clearChips();
    typeText("");
    // chip 构造走拖放通道（source:"drop"——chip 单载体；@ 选择面已随 #93 单载体化）
    hostMessage({ kind: "file_ref", path: "src/x.ts", source: "drop" });
    expect(document.querySelectorAll(".att-chip").length).toBeGreaterThan(0);
    expect(inputEl().value).toBe(""); // 正文空（拖放无行内插入）
    expect(sendBtn().disabled).toBe(false); // 修复面：chip 面并入判据 → 钮亮
    enterKeydown();
    expect(prompts()).toHaveLength(1);
    expect(prompts()[0].text).toContain("@src/x.ts");
    clearChips();
  });

  it("①-2 点击与 Enter 双发一致（修复面：钮亮后点击实发 chip 组帧——同 sendInput 单源）", () => {
    sent.length = 0;
    clearChips();
    typeText("");
    hostMessage({ kind: "file_ref", path: "src/y.ts", source: "drop" });
    sendBtn().click();
    expect(prompts()).toHaveLength(1);
    expect(prompts()[0].text).toContain("@src/y.ts");
    // 发送后组帧面清空（clearComposerAfterSend：chip 撤 + 钮回禁用）
    expect(document.querySelectorAll(".att-chip")).toHaveLength(0);
    expect(sendBtn().disabled).toBe(true);
    expect(inputEl().value).toBe("");
  });

  it("①-3 空正文 × 零 chip → 钮死（#48「空输入满亮」反向语义不回潮）+ Enter 零发", () => {
    sent.length = 0;
    clearChips();
    typeText("");
    expect(sendBtn().disabled).toBe(true); // 空且零 chip：disabled 维持
    enterKeydown();
    expect(prompts()).toHaveLength(0);
    // 纯空白正文同判空（trim 口径不变）
    typeText("   ");
    expect(sendBtn().disabled).toBe(true);
  });

  it("①-4 chip 删后回禁用（chip 面联动）；正文非空恒亮（chip 无关面不回退）", () => {
    setRunState("idle");
    clearChips();
    typeText("");
    hostMessage({ kind: "file_ref", path: "src/z.ts", source: "drop" });
    expect(sendBtn().disabled).toBe(false);
    (attChipRow().querySelector(".att-chip-x") as HTMLElement).click(); // 生产删除钮
    expect(sendBtn().disabled).toBe(true); // chip 撤 → 判据回空
    typeText("正文在场");
    expect(sendBtn().disabled).toBe(false); // 正文判据面不变
    typeText("");
  });

  it("①-5 共源判据源码锚：发送与搁置钮同读 nothingToCompose（防再漂移；双标准字面退役）", () => {
    const src = read("webview/main.ts");
    expect(src).toContain("const nothingToCompose = empty && attachChips.length === 0;");
    expect(src).toContain("sendBtn.disabled = nothingToCompose || shellCommandEmpty;"); // 【#120 重锚】判据并入 shell 空命令面（#92 共源口径不宽：撞置钮仍单读 nothingToCompose）
    expect(src).toContain("asideBtn.disabled = nothingToCompose;");
    // 双标本体退役：旧判据字面（sendBtn 独看正文）不再出现于可执行源
    const exec = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    expect(exec).not.toMatch(/sendBtn\.disabled\s*=\s*empty\s*;/);
    // 搁置钮同读面维持（A-⑦ 语义零回退）
    expect(exec).toContain("asideBtn.disabled = nothingToCompose;");
  });
});

// ---------- ② #93（U-02）@ 文件选中组帧单载体（双载去重） ----------

describe("Issue #93（U-02）@ 文件选中组帧单载体（R-48 不变量：prompt 中恰一份）", () => {
  it("②-1 选中后发送 → prompt 中该路径恰一份（修复前 chip 前缀 + 行内正文 = 双份）", () => {
    sent.length = 0;
    clearChips();
    setRunState("idle");
    typeTo("帮我看 @ma");
    pushFileList(OPEN, WORKSPACE);
    pressKey("Enter"); // 选中（token 整段替换 + 行内引用单载体）
    expect(inputEl().value).toBe("帮我看 @src/main.ts ");
    expect(document.querySelectorAll(".att-chip")).toHaveLength(0); // 单载体锚：选中零 chip
    enterKeydown(); // 发送
    expect(prompts()).toHaveLength(1);
    // 恰一份判据：该路径串在 prompt 全文中出现次数 = 1（双载 = 2）
    expect(prompts()[0].text.split("@src/main.ts").length - 1).toBe(1);
    expect(prompts()[0].text).toContain("@src/main.ts");
  });

  it("②-2 N 文件各恰一份（N 选中 → prompt 共 N 份路径行；修复前 = 2N）", () => {
    sent.length = 0;
    clearChips();
    typeTo("看 @ma");
    pushFileList(OPEN, WORKSPACE);
    pressKey("Enter");
    typeTo("看 @src/main.ts 和 @gu");
    pushFileList(OPEN, WORKSPACE);
    pressKey("Enter");
    expect(inputEl().value).toBe("看 @src/main.ts 和 @docs/guide.md ");
    enterKeydown();
    expect(prompts()).toHaveLength(1);
    const text = prompts()[0].text;
    expect(text.split("@src/main.ts").length - 1).toBe(1);
    expect(text.split("@docs/guide.md").length - 1).toBe(1);
    // 总路径行数恰 2（每文件一行）——2N 双载修复面
    expect((text.match(/@(src\/main\.ts|docs\/guide\.md)/g) ?? []).length).toBe(2);
  });

  it("②-3 file_ref 无 source 分支同向：行内插入在位 + 零 chip（同族第二注入点单载体化）", () => {
    sent.length = 0;
    clearChips();
    inputEl().value = "";
    inputEl().setSelectionRange(0, 0);
    hostMessage({ kind: "file_ref", path: "src/a.ts" }); // 无 source（旧宿主防御面）
    expect(inputEl().value).toContain("@src/a.ts "); // 行内光标插入保持
    expect(document.querySelectorAll(".att-chip")).toHaveLength(0); // chip 撤（双载修复）
    enterKeydown();
    expect(prompts()).toHaveLength(1);
    expect(prompts()[0].text.split("@src/a.ts").length - 1).toBe(1); // 恰一份
    typeText("");
  });

  it("②-4 粘贴路径回归（零改动域）：超阈值折叠 → chip 承载原文 + 发送单份（R-48 修复不回退）", () => {
    sent.length = 0;
    clearChips();
    // 阈值经生产 config 通道注入（paste-badge.test.ts 同口径；4 行 > 阈值 3 → 折叠）
    window.dispatchEvent(
      new MessageEvent("message", { data: { kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", pasteBadgeThreshold: 3 } })
    );
    // 粘贴折叠（paste-badge 通道零改动）
    const ev = new Event("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(ev, "clipboardData", {
      value: { getData: (mime: string): string => (mime === "text/plain" ? "l1\nl2\nl3\nl4" : "") },
    });
    inputEl().dispatchEvent(ev);
    // 折叠态 = 徽标行可见 + 正文零回填（原文存 attachChips 待组帧——不渲染 .att-chip 元素，
    // 徽标即行内可见载体；paste-badge 通道零改动）
    expect(attChipRow().hidden).toBe(false);
    expect(attChipRow().querySelector(".paste-badge")).not.toBeNull();
    expect(inputEl().value).toBe("");
    typeText("尾部");
    enterKeydown();
    expect(prompts()).toHaveLength(1);
    expect(prompts()[0].text).toBe("l1\nl2\nl3\nl4\n尾部"); // chip 前缀 + 正文，单份
    clearChips();
  });

  it("②-5 双载注入源码锚：@ 选中两注入点零 chip 注入；拖放 chip 通道保留（重载判据解耦）", () => {
    // 判据与被测解耦：可执行源（剥注释）行级锚——字符串字面独立可 grep
    const src = read("webview/main.ts").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    // 注入点 1：selectFileMenuItem 函数体零 addAttachChip（@ 菜单选中面 chip 注入退役）
    const fn = src.slice(src.indexOf("function selectFileMenuItem"), src.indexOf("function dropGetData"));
    expect(fn).not.toContain("addAttachChip");
    // 注入点 2：file_ref 无 source 分支仅行内插入——insertAtCursor 之后至分支尾零 chip 注入
    const branch = src.slice(src.indexOf('case "file_ref"'), src.indexOf('case "input_prefill"'));
    expect(branch).toContain("insertAtCursor(`@${msg.path} `, true)"); // 行内插入在位
    const afterInsert = branch.slice(branch.indexOf("insertAtCursor("));
    expect(afterInsert).not.toContain("addAttachChip"); // 无 source 分支 chip 注入退役
    // 拖放分支 chip 通道保留（source:"drop" 单载体在位——chip 注入恰一处且在 isDrop 块内）
    expect((branch.match(/addAttachChip\(`@\$\{msg\.path\}`\)/g) ?? []).length).toBe(1);
    expect(branch.indexOf("addAttachChip")).toBeLessThan(branch.indexOf("insertAtCursor")); // chip 注入在拖放块（isDrop）内
  });
});

// ---------- ③ #94（U-03）att-chip 行迁「壳之上」族位 ----------

describe("Issue #94（U-03）att-chip 行迁「壳之上」族位（DOM 位新锚 + 窄面板静态锚）", () => {
  it("③-1 DOM 位新锚：#input-col 内、.input-shell 之前、壳内不含（原位 = 壳内 #input 前）", () => {
    const col = document.getElementById("input-col") as HTMLElement;
    const shell = document.getElementById("input-shell") as HTMLElement;
    const row = attChipRow();
    expect(col.contains(row)).toBe(true); // 壳之上族位（queue-row/draft-row 同域）
    expect(row.parentElement?.id).toBe("input-col");
    expect(shell.contains(row)).toBe(false); // 壳内退役（行向争宽面消解）
    // 族内序（#input-col 子女）：【#127 重锚】new-session-pending（首子——输入区 sticky 槽位，
    // 批 J 迁入）→ queue-row → draft-row → shell-output-row → att-chip-row →
    // .input-shell（att-chip-row 紧邻壳前 = 族位殿后行，保持旧位紧邻输入框邻接；【批 P11/#205 重锚】#input-bottom 退役——壳内工具条 .input-toolbar 承接）
    const ids = [...col.children].map((c) => c.id).filter(Boolean);
    // 【批 M4/#165 重锚】switch-session-pending 随会话切换加载面入族位（new-session-pending 之后——
    // #127 首子锚保持不动，切换槽位插其右；hidden 槽位零占行，布局序零影响）。
    // 【批 P11/#205 重锚】queue-row/draft-row 迁入 .composer-cap（顶帽连体）+ #input-bottom
    // 独立行退役（工具条入卡 .input-shell 内 .input-toolbar）——#94 壳上族位序保持
    // （cap = queue/draft 两行的整体容器，帽在卡上）。
    expect(ids).toEqual([
      "new-session-pending",
      "switch-session-pending",
      "composer-cap",
      "shell-output-row",
      "att-chip-row",
      "input-shell",
    ]);
    const capIds = [...(document.getElementById("composer-cap") as HTMLElement).children].map((c) => c.id);
    expect(capIds).toEqual(["queue-row", "draft-row"]);
    expect(document.getElementById("input-toolbar")!.parentElement!.id).toBe("input-shell");
    expect(row.nextElementSibling?.id).toBe("input-shell"); // 紧邻壳前（【批 P11】顶帽之上族位保持）
    expect(ids.indexOf("shell-output-row")).toBe(ids.indexOf("att-chip-row") - 1);
    // 壳内不含 chip 行（迁移判据面）；壳内其余子面 = 弹层/变身件（cmd-menu/file-menu/
    // shell-gutter/shell-overlay/shell-include-toggle/input——模块级注入集，与 #94 无关）
    const shellIds = [...shell.children].map((c) => c.id).filter(Boolean);
    expect(shellIds).not.toContain("att-chip-row");
    expect(shellIds).toContain("input"); // textarea 主体在位
  });

  it("③-2 族域同域对照：与 queue-row/draft-row/shell-output-row 同父（「壳之上」族判据）", () => {
    const col = document.getElementById("input-col") as HTMLElement;
    // 【批 P11/#205 重锚】queue-row/draft-row 迁入 .composer-cap（顶帽连体）——族域判据
    // 重锚为「帽域（cap 内）+ 帽上族位（col 内）」双层：att-chip-row/shell-output-row 与
    // composer-cap 同父（col）；queue/draft 与帽同父（cap）。迁移前 att-chip-row 异域 = 壳内。
    const cap = document.getElementById("composer-cap") as HTMLElement;
    expect(cap.parentElement).toBe(col);
    for (const id of ["shell-output-row", "att-chip-row", "composer-cap"]) {
      const el = document.getElementById(id) as HTMLElement;
      expect(el.parentElement).toBe(col); // 三行同域（壳之上族位保持）
    }
    for (const id of ["queue-row", "draft-row"]) {
      const el = document.getElementById(id) as HTMLElement;
      expect(el.parentElement).toBe(cap); // 两行入帽（顶帽连体域）
    }
  });

  it("③-3 窄面板无行向争宽静态锚（#D-10 口径）：max-width min(280px, 50%) + 行 min-width:0", () => {
    const css = read("webview/styles/styles.css");
    // .att-chip 两条规则体（主规则 + A-⑦ 收口规则）；max-width 仅落在 A-⑦ 规则面
    const chipRules = css.match(/\.att-chip\s*\{[^}]*\}/g) ?? [];
    expect(chipRules.length).toBe(2); // 主规则 + A-⑦ max-width 规则（计数不变防规则域漂移）
    const widthRules = chipRules.filter((r) => /max-width/.test(r));
    expect(widthRules).toHaveLength(1);
    // 宽面板 280px 帽不放宽（min() 前段 = 280px 字面）+ 窄面板随列宽 50% 收缩
    expect(widthRules[0]).toMatch(/max-width:\s*min\(280px,\s*50%\)/);
    expect(widthRules[0]).not.toMatch(/max-width:\s*280px\s*;/); // 旧固定 280px 退役（窄面板溢出本体）
    const row = cssRule(css, ".att-chip-row");
    expect(row).toMatch(/min-width:\s*0/); // 行收缩面（窄面板可收不推溢）
    // label ellipsis 收口回归（A-⑦ 既有面零回退）
    const label = cssRule(css, ".att-chip-label");
    expect(label).toMatch(/overflow:\s*hidden/);
    expect(label).toMatch(/text-overflow:\s*ellipsis/);
    expect(label).toMatch(/min-width:\s*0/);
    expect(label).toMatch(/white-space:\s*nowrap/);
  });

  it("③-4 注入源码锚（DOM 序重锚归因 #94）：壳内注入行退役 + 壳上族位注入在位", () => {
    const src = read("webview/main.ts");
    // 壳上族位注入（带 #94 归因注释）
    expect(src).toContain("inputCol.insertBefore(attChipRow, inputShell);");
    // 旧壳内注入字面退役（可执行源——归因注释里的「原注入位」描述不计）
    const exec = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    expect(exec).not.toMatch(/insertBefore\(attChipRow,\s*document\.getElementById\("input"\)\)/);
  });
});

// ---------- ④ #95（U-04）模型行 name ellipsis 三件套 ----------

describe("Issue #95（U-04）模型行 name ellipsis 三件套（同卡 desc 同标）", () => {
  it("④-1 CSS 锚：.model-item-name 补 overflow:hidden + text-overflow:ellipsis + min-width:0", () => {
    const css = read("webview/styles/styles.css");
    const rule = cssRule(css, ".model-item-name");
    expect(rule).toMatch(/white-space:\s*nowrap/); // 既有面维持
    expect(rule).toMatch(/overflow:\s*hidden/); // 三件套补齐（修复面）
    expect(rule).toMatch(/text-overflow:\s*ellipsis/);
    expect(rule).toMatch(/min-width:\s*0/);
  });

  it("④-2【批 O2/#179 重锚】name ellipsis 三件套自锚 + .model-item-desc 规则退役锚（desc 次行整行退役——同卡对照面随退役拆除，退休完备性 grep 判据）", () => {
    const css = read("webview/styles/styles.css");
    const name = cssRule(css, ".model-item-name");
    for (const prop of [/overflow:\s*hidden/, /text-overflow:\s*ellipsis/, /white-space:\s*nowrap/, /min-width:\s*0/]) {
      expect(name).toMatch(prop); // #95 三件套保持（截断压力仍落 name 列——#179 后行名短化但长 id 仍可截断）
    }
    // desc 规则退役完备性：选择器零命中（#179 desc 次行整行退役——reasoning 迁 ④ chip）
    expect(cssRule(css, ".model-item-desc")).toBe("");
  });

  it("④-3 .model-item-chips flex-shrink:0 维持（右侧 chip 组不收缩——截断压力全落 name 列）", () => {
    const css = read("webview/styles/styles.css");
    expect(cssRule(css, ".model-item-chips")).toMatch(/flex-shrink:\s*0/);
  });

  it("④-4 长 id title 兜底 DOM 锚：name.title = 全 label（截断后 hover 全名可达）", () => {
    const longId = "a".repeat(40); // 40 字符长 id ≈288px > 菜单净宽 244px（U-04 量化面）
    window.dispatchEvent(
      new MessageEvent("message", {
        data: { kind: "models_list", models: [{ id: longId, provider: "prov", name: "长名模型", reasoning: false }] },
      })
    );
    setRunState("idle");
    const modelBtn = document.getElementById("model-selector") as HTMLButtonElement;
    const menu = document.getElementById("model-menu") as HTMLElement;
    if (!menu.hidden) modelBtn.click(); // 已开则先关（防前置用例遗留开态——model-rich-row 同口径）
    modelBtn.click();
    expect(menu.hidden).toBe(false);
    const name = menu.querySelector(".model-item-name") as HTMLElement;
    // 【批 P17/#216 重锚】行主名 = 名称首段（#95 面重锚：截断压力落名称列——长 id 场景经
    // 无名行同构覆盖，title 兑底仍保全完整 ref）；title 兜底保全完整 provider/id
    expect(name.textContent).toBe("长名模型");
    expect(name.title).toBe(`prov/${longId}`); // title 全名兜底（buildItem 静态挂载——截断悬停显完整 provider/id）
    document.body.click(); // 关菜单
    expect(menu.hidden).toBe(true);
  });
});
