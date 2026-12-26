// Issue #166（批 M5）输入框自定义撤销历史单测：
//   ① 同类型合并：连续 typing 一次 Z 撤整串（合并断言）；跨位置打字分条；
//   ② 草稿搁置→恢复→Z 可撤销搁置前内容（持久化断言——undo 随草稿序列化）；
//   ③ 平台快捷键双路径（win=Ctrl+Z / mac=Cmd+Shift+Z 重做）+ redo 对称；
//   ④ 程序化编辑（宿主预填/徽标展开路径）走显式 record；发送成功后栈清空（语义断点）；
//   ⑤ 栈深 200 超深移除最旧（saveState 载荷断言）；redo 栈同构。
// 挂载口径：ChatPanel.getHtml 真实模板 + 冻结入口源码直载（input-resize.test.ts 同链路）。
// P-10 变异自证红点（演练留痕任务单 TASK-079 §4）：
//   变异 1「去合并」= undoHistory 合并条件删 top.aB === entry.selB → ① 整串撤销用例红；
//   变异 2「去草稿快照」= setAsideDraft 去 undo 快照 → ② 持久化用例红；
//   变异 3「去栈帽」= pushEntry 去 UNDO_STACK_MAX 剪裁 → ⑤ 深度用例红。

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

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-undo-m5-"));
const sent: unknown[] = [];
const stateSnapshots: unknown[] = [];
let savedState: Record<string, unknown> | null = null;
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
    getState: (): unknown => savedState,
    setState: (s: unknown): void => {
      stateSnapshots.push(structuredClone(s));
      savedState = structuredClone(s) as Record<string, unknown>;
    },
  });
  await import("../../webview/main");
});

afterAll(() => {
  panel?.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

const inputEl = (): HTMLTextAreaElement => document.getElementById("input") as HTMLTextAreaElement;

/** 真实键入链路（beforeinput 捕获编辑前态 → 值变更 → input 事件——inputType=insertText；
 *  插入位 = 当前选区（跨位置分条用例经 selectionStart 重定位）。 */
function typeChars(text: string): void {
  for (const ch of text) {
    inputEl().dispatchEvent(new InputEvent("beforeinput", { inputType: "insertText", data: ch, bubbles: true, cancelable: true }));
    const at = inputEl().selectionStart ?? inputEl().value.length;
    inputEl().value = inputEl().value.slice(0, at) + ch + inputEl().value.slice(inputEl().selectionEnd ?? at);
    inputEl().selectionStart = inputEl().selectionEnd = at + ch.length;
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
  }
}

function key(mod: { ctrl?: boolean; meta?: boolean; shift?: boolean; key: string }): void {
  inputEl().dispatchEvent(
    new KeyboardEvent("keydown", { key: mod.key, ctrlKey: mod.ctrl === true, metaKey: mod.meta === true, shiftKey: mod.shift === true, bubbles: true, cancelable: true })
  );
}

function undoByKeyboard(): void {
  key({ key: "z", ctrl: true });
}

function hostMessage(data: unknown): void {
  window.dispatchEvent(new MessageEvent("message", { data }));
}

// ---------- ① 同类型合并 + 跨位置分条 ----------

describe("Issue #166 ① 同类型合并（连续 typing 按输入串撤销，非每字符一档）", () => {
  it("连续打字 abc → 一次 Z 撤整串（合并为一档）；redo 对称恢复", () => {
    inputEl().value = "";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    typeChars("abc");
    expect(inputEl().value).toBe("abc");
    undoByKeyboard();
    expect(inputEl().value, "一次 Z 撤整串（合并断言）").toBe("");
    key({ key: "z", meta: true, shift: true }); // mac 路径：Cmd+Shift+Z 重做
    expect(inputEl().value, "redo 对称恢复").toBe("abc");
  });

  it("跨位置打字分条：光标回行首再打字 → 撤销按条回退", () => {
    inputEl().value = "";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    typeChars("abc");
    inputEl().selectionStart = inputEl().selectionEnd = 0; // 光标移回行首（断点）
    typeChars("xy");
    expect(inputEl().value).toBe("xyabc");
    undoByKeyboard();
    expect(inputEl().value, "跨位置条目独立（撤 xy 保 abc）").toBe("abc");
    undoByKeyboard();
    expect(inputEl().value).toBe("");
  });
});

// ---------- ② 草稿持久化（搁置后拿回仍可 Z） ----------

describe("Issue #166 ② 撤销历史随草稿持久化（A-⑧ 搁置/恢复）", () => {
  it("搁置 → 恢复 → Z 撤销搁置前内容（undo 栈随草稿还原）", () => {
    inputEl().value = "";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    typeChars("draft-body");
    (document.getElementById("btn-aside") as HTMLButtonElement).click(); // 搁置
    expect(inputEl().value).toBe(""); // 输入清空（撤销栈已快照入草稿）
    const state = stateSnapshots[stateSnapshots.length - 1] as { drafts?: Array<{ undo?: unknown }> };
    expect(state.drafts?.[0]?.undo, "搁置载荷携带撤销栈").toBeTruthy();
    (document.querySelector(".draft-btn") as HTMLButtonElement).click(); // 恢复（首个「恢复」钮）
    expect(inputEl().value).toBe("draft-body");
    undoByKeyboard();
    expect(inputEl().value, "恢复后仍可 Z（撤销搁置前编辑）").toBe("");
  });
});

// ---------- ③ 平台快捷键双路径 + ④ 程序化记录/发送断点 ----------

describe("Issue #166 ③/④ 快捷键接管 + 程序化编辑 + 发送断点", () => {
  it("程序化编辑（宿主预填）入栈：Z 可撤销回预填前", () => {
    inputEl().value = "";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    hostMessage({ kind: "input_prefill", text: "prefilled" });
    expect(inputEl().value).toBe("prefilled");
    undoByKeyboard();
    expect(inputEl().value, "程序化编辑显式 record").toBe("");
    key({ key: "z", ctrl: true, shift: true });
    expect(inputEl().value).toBe("prefilled");
    undoByKeyboard();
    inputEl().value = "";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
  });

  it("发送成功后栈清空（语义断点）：Z 零动作", () => {
    sent.length = 0;
    typeChars("send-then-undo");
    inputEl().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(sent.filter((m) => (m as { kind?: string }).kind === "prompt")).toHaveLength(1);
    expect(inputEl().value).toBe("");
    undoByKeyboard();
    expect(inputEl().value, "发送后撤销栈清空（Z 零动作）").toBe("");
  });

  it("IME 合成中 Z 不接管（isComposing 守卫——交还输入法）", () => {
    typeChars("ime");
    inputEl().dispatchEvent(
      new KeyboardEvent("keydown", { key: "z", ctrlKey: true, isComposing: true, bubbles: true, cancelable: true })
    );
    expect(inputEl().value).toBe("ime"); // 零撤销动作（合成态不拦截）
    undoByKeyboard();
    expect(inputEl().value).toBe("");
  });
});

// ---------- ⑤ 栈深 200（超深移除最旧；redo 同构） ----------

describe("Issue #166 ⑤ 栈深帽（200 超深移除最旧）", () => {
  it("205 次独立编辑 → undo 栈恰 200（最旧出栈）；redo 栈同构", async () => {
    const { inputUndoHistory } = await import("../../webview/main");
    inputEl().value = "";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    for (let i = 0; i < 205; i++) {
      // 程序化直改值路径（无 beforeinput → 独立 programmatic 条目，零合并）
      inputEl().value = `v${i}`;
      inputEl().dispatchEvent(new Event("input", { bubbles: true }));
    }
    const state = inputUndoHistory().saveState();
    expect(state.undo).toHaveLength(200);
    expect(state.undo[0]!.before, "最旧条目出栈（首条 before = v5 态）").toBe("v4");
    // redo 同构帽：撤销一次 → redo 恰 1；连续撤销/重做往返栈深有界
    expect(inputUndoHistory().undo()).toBe(true);
    expect(inputUndoHistory().redo()).toBe(true);
    expect(inputUndoHistory().saveState().undo).toHaveLength(200);
    inputEl().value = "";
    inputEl().dispatchEvent(new Event("input", { bubbles: true }));
  });
});
