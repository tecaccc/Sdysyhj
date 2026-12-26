// 批 M5 粘贴路由增强（#171）+ 空态 ghost 后续提示（#172）单测：
//   · #171 四路优先级（图片 > 路径列表 > 长文 #53 > 文本）：图片粘贴 → attach_image
//     通道（requestId 往返 + dataUrl）→ image_ref 回发 → 图片 chip（缩略图）→ 发送
//     链路 imagePaths + 非 vision 引导；多行路径列表逐行 @file chip（非法行整体回退；
//     单行不劫持）；长文折叠回归；
//   · #172 空态 idle 后 ghost 建议出现 + Tab 接受 + Esc/输入取消 + 竞态丢弃
//     （requestId 陈旧不落）+ 失败静默 + 配置开关。
// 挂载口径：ChatPanel.getHtml 真实模板 + 冻结入口源码直载（paste-badge.test.ts 同链路；
// 去抖窗 1500ms 真实等待——确定性时序）。
// P-10 变异自证红点（演练留痕任务单 TASK-079 §4）：
//   变异 #171「去图片路」= classifyPaste 去 image 分支 → 图片用例红；
//   变异 #172「去 requestId 对账」= applySuggestion 去 requestId 判定 → 竞态用例红。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";
import { classifyPaste, isPathLikeLine } from "../../webview/render/pasteRoute";

function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-paste-ghost-m5-"));
const sent: unknown[] = [];
let panel: ChatPanel | null = null;

beforeAll(async () => {
  const fakeWebview = {
    cspSource: "https://test.vscode-cdn.net",
    asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
    options: {},
    html: "",
    postMessage: (): Promise<boolean> => Promise.resolve(true),
    onDidReceiveMessage: (): { dispose(): void } => ({ dispose: () => {} }),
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
  // 粘贴阈值默认 15（不注入 config——默认面）；会话名/模型基线注入
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "model_info", model: "prov/m1", thinkingLevel: "", sessionName: "s" } }));
});

afterAll(() => {
  panel?.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

const inputEl = (): HTMLTextAreaElement => document.getElementById("input") as HTMLTextAreaElement;
const attChipRow = (): HTMLElement => document.getElementById("att-chip-row") as HTMLElement;
const ghostEl = (): HTMLElement => document.getElementById("ghost-suggestion") as HTMLElement;
const hostMessage = (data: unknown): void => {
  window.dispatchEvent(new MessageEvent("message", { data }));
};
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/** 粘贴事件（clipboardData 桩：文本 + 可选 items——jsdom 无 DataTransfer 构造器）。 */
function pastePayload(opts: { text?: string; imageFile?: File }): { ev: Event; defaultPrevented: () => boolean } {
  const ev = new Event("paste", { bubbles: true, cancelable: true });
  const items = opts.imageFile
    ? [{ kind: "file", type: opts.imageFile.type, getAsFile: (): File => opts.imageFile! }]
    : [];
  Object.defineProperty(ev, "clipboardData", {
    value: {
      getData: (mime: string): string => (mime === "text/plain" ? (opts.text ?? "") : ""),
      items,
    },
  });
  inputEl().dispatchEvent(ev);
  return { ev, defaultPrevented: (): boolean => ev.defaultPrevented };
}

const attachImages = (): Array<{ kind: string; requestId: string; dataUrl: string; name: string }> =>
  sent.filter((m): m is { kind: string; requestId: string; dataUrl: string; name: string } => (m as { kind?: string }).kind === "attach_image");
const prompts = (): Array<{ kind: string; text: string; mode: string; imagePaths?: string[] }> =>
  sent.filter((m): m is { kind: string; text: string; mode: string; imagePaths?: string[] } => (m as { kind?: string }).kind === "prompt");
const suggestions = (): Array<{ kind: string; requestId: number }> =>
  sent.filter((m): m is { kind: string; requestId: number } => (m as { kind?: string }).kind === "request_prompt_suggestion");

// ---------- #171 ①：图片粘贴附件通道 ----------

describe("Issue #171 ① 图片粘贴 → 附件通道（attach_image 往返 + chip + imagePaths 组帧）", () => {
  it("粘贴截图 → attach_image（requestId + dataUrl + name）→ image_ref 回发 → 缩略图 chip 落位", async () => {
    sent.length = 0;
    const file = new File([new Uint8Array([137, 80, 78, 71])], "shot.png", { type: "image/png" });
    const { defaultPrevented } = pastePayload({ imageFile: file });
    expect(defaultPrevented(), "图片路劫持（preventDefault）").toBe(true);
    await sleep(30); // FileReader 异步链路
    const attach = attachImages();
    expect(attach).toHaveLength(1);
    expect(attach[0]!.requestId).toMatch(/^img/);
    expect(attach[0]!.dataUrl.startsWith("data:image/png;base64,")).toBe(true);
    expect(attach[0]!.name).toBe("shot.png");
    // 宿主回发 → 图片 chip（缩略图 + 名称）
    hostMessage({ kind: "image_ref", requestId: attach[0]!.requestId, path: "/tmp/sdysyhj-img-1.png", name: "shot.png" });
    expect(attChipRow().hidden).toBe(false);
    const chip = attChipRow().querySelector(".att-chip-image") as HTMLElement;
    expect(chip).not.toBeNull();
    const thumb = chip.querySelector("img.att-chip-thumb") as HTMLImageElement;
    expect(thumb.src.startsWith("data:image/png;base64,")).toBe(true); // 缩略预览（dataUrl）
    expect(chip.textContent).toContain("@shot.png");
    // vision 判定：当前模型 prov/m1 未见 models_list（无证据宽容档）→ 零引导
    expect(document.getElementById("errors-col")!.textContent).not.toContain("不支持图片输入");
  });

  it("发送链路：imagePaths 承载图片路径（chip 文本不入正文——零双载）", () => {
    sent.length = 0;
    inputEl().value = "看这张图";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    (document.getElementById("btn-send") as HTMLButtonElement).click();
    const p = prompts();
    expect(p).toHaveLength(1);
    expect(p[0]!.imagePaths).toEqual(["/tmp/sdysyhj-img-1.png"]);
    expect(p[0]!.text).not.toContain("/tmp/sdysyhj-img-1.png"); // 零文本双载
    expect(inputEl().value).toBe(""); // 发送清空
  });

  it("非 vision 模型引导断言（models_list 显式 text-only 模态 → toast 引导）", () => {
    hostMessage({ kind: "models_list", models: [{ id: "m1", provider: "prov", inputs: ["text"] }] });
    sent.length = 0;
    const errorsBefore = document.getElementById("errors-col")!.children.length;
    const file = new File([new Uint8Array([1])], "shot2.png", { type: "image/png" });
    pastePayload({ imageFile: file });
    return sleep(30).then(() => {
      const attach = attachImages();
      hostMessage({ kind: "image_ref", requestId: attach[0]!.requestId, path: "/tmp/img2.png", name: "shot2.png" });
      // 发送链路 vision 判定 → 引导 toast（消息照发——消费裁决留宿主侧）
      inputEl().value = "second";
      inputEl().dispatchEvent(new Event("input", { bubbles: true }));
      (document.getElementById("btn-send") as HTMLButtonElement).click();
      expect(prompts()).toHaveLength(1);
      expect(document.getElementById("errors-col")!.textContent).toContain("不支持图片输入");
      expect(document.getElementById("errors-col")!.children.length).toBeGreaterThan(errorsBefore);
    });
  });
});

// ---------- #171 ②：路径列表粘贴 + 优先级 + #53 回归 ----------

describe("Issue #171 ② 路径列表批量转 @file chip（非法行回退 + 单行不劫持）", () => {
  it("多行路径列表 → 逐行 chip；preventDefault 劫持", () => {
    attChipRow().innerHTML = "";
    const { defaultPrevented } = pastePayload({ text: "/abs/a.ts\n./rel/b.ts\n../up/c.ts" });
    expect(defaultPrevented()).toBe(true);
    const chips = Array.from(attChipRow().querySelectorAll(".att-chip .att-chip-label")) as HTMLElement[];
    expect(chips.map((c) => c.textContent)).toEqual(["@/abs/a.ts", "@./rel/b.ts", "@../up/c.ts"]);
    expect(inputEl().value).toBe(""); // 输入框零注入（chip 单载体）
  });

  it("非法行整体回退纯文本（混合行集不劫持）；单行路径保持文本语义", () => {
    attChipRow().innerHTML = "";
    const mixed = pastePayload({ text: "/abs/a.ts\nplain line" });
    expect(mixed.defaultPrevented(), "混合行集 → 整体回退（零劫持）").toBe(false);
    expect(attChipRow().querySelectorAll(".att-chip")).toHaveLength(0);
    const single = pastePayload({ text: "/abs/single.ts" });
    expect(single.defaultPrevented(), "单行路径不劫持（文本语义）").toBe(false);
  });

  it("四路优先级：图片 > 路径列表 > 长文（#53）> 文本；长文折叠回归", () => {
    // 长文（非路径形态、超阈值 15）→ #53 徽标回归
    attChipRow().innerHTML = "";
    const longText = Array.from({ length: 20 }, (_, i) => `plain text line ${i}`).join("\n");
    const long = pastePayload({ text: longText });
    expect(long.defaultPrevented()).toBe(true);
    expect(attChipRow().querySelector(".paste-badge")?.textContent).toContain("20 行");
    // 图片 + 文本混合剪贴板：图片优先（图片项即走附件通道，文本不插入）
    attChipRow().innerHTML = "";
    sent.length = 0;
    const file = new File([new Uint8Array([2])], "mix.png", { type: "image/png" });
    pastePayload({ text: "mixed text", imageFile: file });
    return sleep(30).then(() => {
      expect(attachImages()).toHaveLength(1); // 图片优先（正文行为定义留痕：附件为先）
      expect(attChipRow().querySelector(".paste-badge")).toBeNull(); // 长文路未触发
      expect(inputEl().value).toBe(""); // 文本未插入（附件优先——混合剪贴板行为留痕）
    });
  });

  it("路径形态判定纯逻辑（posix/相对/盘符；空行与普通文本非法）", () => {
    expect(isPathLikeLine("/a/b")).toBe(true);
    expect(isPathLikeLine("./a")).toBe(true);
    expect(isPathLikeLine("../a")).toBe(true);
    expect(isPathLikeLine("C:\\Users\\x")).toBe(true);
    expect(isPathLikeLine("D:/work")).toBe(true);
    expect(isPathLikeLine("plain")).toBe(false);
    expect(isPathLikeLine("")).toBe(false);
    expect(classifyPaste(null, "/a\n/b", 15).kind).toBe("pathList");
    expect(classifyPaste(null, "/a", 15).kind).toBe("text");
    expect(classifyPaste(null, "x\ny", 15).kind).toBe("text");
  });
});

// ---------- #172：空态 ghost 后续提示 ----------

describe("Issue #172 空态 ghost 后续提示（生成 + Tab 接受 + 竞态丢弃 + 失败静默）", () => {
  it("空态 idle 回复结束后 → 去抖请求（requestId）→ 回发建议显形（弱化 + Tab 徽章 + aria）", async () => {
    hostMessage({ kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", promptSuggestions: true });
    inputEl().value = "";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    sent.length = 0;
    hostMessage({ kind: "run_state", state: "streaming" });
    hostMessage({ kind: "run_state", state: "idle" }); // 回复结束（wasRunning→idle 去抖触发）
    await sleep(1700); // 1500ms 去抖窗（真实等待——确定性时序）
    const req = suggestions();
    expect(req).toHaveLength(1);
    expect(typeof req[0]!.requestId).toBe("number");
    expect(ghostEl().hidden).toBe(false); // 生成中态（不打扰）
    expect(ghostEl().textContent).toContain("正在生成");
    // 回发建议 → ghost 文本 + Tab 徽章 + aria-describedby
    hostMessage({ kind: "prompt_suggestion", requestId: req[0]!.requestId, text: "接着运行测试看看？" });
    expect(ghostEl().hidden).toBe(false);
    expect(ghostEl().textContent).toContain("接着运行测试看看？");
    expect(ghostEl().textContent).toContain("Tab");
    expect(inputEl().getAttribute("aria-describedby")).toBe("ghost-suggestion");
    // Tab 接受：建议入框 + ghost 隐形
    inputEl().dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }));
    expect(inputEl().value).toBe("接着运行测试看看？");
    expect(ghostEl().hidden).toBe(true);
    expect(inputEl().getAttribute("aria-describedby")).toBe(null);
    inputEl().value = "";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
  });

  it("竞态丢弃：陈旧 requestId 不落（切换会话后旧建议零生效）", async () => {
    inputEl().value = "";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    sent.length = 0;
    hostMessage({ kind: "run_state", state: "streaming" });
    hostMessage({ kind: "run_state", state: "idle" });
    await sleep(1700);
    const req = suggestions();
    expect(req).toHaveLength(1);
    hostMessage({ kind: "session_reset", sessionId: "next", name: "next" }); // 会话切换作废
    hostMessage({ kind: "prompt_suggestion", requestId: req[0]!.requestId, text: "旧会话建议" });
    expect(ghostEl().hidden, "陈旧 requestId 丢弃（竞态断言）").toBe(true);
    expect(inputEl().value).toBe("");
  });

  it("失败静默：空 text → 零提示噪音（无 toast 无 ghost）；Esc 取消", async () => {
    inputEl().value = "";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    sent.length = 0;
    hostMessage({ kind: "run_state", state: "streaming" });
    hostMessage({ kind: "run_state", state: "idle" });
    await sleep(1700);
    const req = suggestions();
    expect(req).toHaveLength(1);
    const errorsBefore = document.getElementById("errors-col")!.children.length;
    hostMessage({ kind: "prompt_suggestion", requestId: req[0]!.requestId, text: "" });
    expect(ghostEl().hidden).toBe(true); // 失败静默
    expect(document.getElementById("errors-col")!.children.length).toBe(errorsBefore); // 零噪音
    // Esc 取消路径：建议在位 → Esc 即隐
    hostMessage({ kind: "run_state", state: "streaming" });
    hostMessage({ kind: "run_state", state: "idle" });
    await sleep(1700);
    const req2 = suggestions();
    hostMessage({ kind: "prompt_suggestion", requestId: req2[req2.length - 1]!.requestId, text: "建议 Esc 取消" });
    expect(ghostEl().hidden).toBe(false);
    inputEl().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    expect(ghostEl().hidden).toBe(true);
  });

  it("开始输入即取消（去抖期内键入 → 零请求）；开关关闭零发起", async () => {
    inputEl().value = "";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    sent.length = 0;
    hostMessage({ kind: "run_state", state: "streaming" });
    hostMessage({ kind: "run_state", state: "idle" });
    await sleep(300); // 去抖期内（< 1500ms）
    inputEl().value = "typing during debounce";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    await sleep(1500);
    expect(suggestions(), "去抖期内输入 → 请求作废").toHaveLength(0);
    // 开关关闭：零发起
    hostMessage({ kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", promptSuggestions: false });
    inputEl().value = "";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    hostMessage({ kind: "run_state", state: "streaming" });
    hostMessage({ kind: "run_state", state: "idle" });
    await sleep(1700);
    expect(suggestions(), "配置关闭零发起").toHaveLength(0);
  });
});
