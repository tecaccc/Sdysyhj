// Issue #58 批次 A（TASK-033）setState→getState 恢复面单测（独立文件：模块图按文件隔离，
// getState 种子须在 webview/main 动态 import 之前注入——session-sidebar-narrow.test.ts 同款先例）。
//   A-⑥ 队列：重载恢复未投递/已投递条目（sent 标记随快照保真——已投递不重投、待回声出列）；
//   A-⑦ 草稿：重载恢复草稿册（文本 + chip 附件），恢复/删除操作面对重载后条目照常可用；
//   形状容错：非法条目（text 非字符串）静默丢弃，不抛错不入册。
// 挂载口径与 composer-batch-a.test.ts 同链路（getHtml 真实模板 + 冻结入口源码直载）。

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

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-composer-restore-"));
const sent: unknown[] = [];
const stateSnapshots: unknown[] = [];
let panel: ChatPanel | null = null;

/** getState 种子：一条未投递队列 + 一条已投递 + 两份草稿（其中一份带 chip） + 一条非法形状。 */
const seededState = {
  queue: [
    { id: "q1", text: "重载恢复的未投递插话", sent: false },
    { id: "q2", text: "重载恢复的已投递插话", sent: true },
    { id: "q3", text: 123, sent: false }, // 形状非法 → 容错丢弃
  ],
  drafts: [
    { id: "d1", text: "重载恢复的草稿甲", chips: ["@src/x.ts"] },
    { id: "d2", text: "重载恢复的草稿乙", chips: [] },
    { id: "d3", text: null, chips: [] }, // 形状非法 → 容错丢弃
  ],
};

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
    getState: (): unknown => structuredClone(seededState), // 重载恢复种子（生产：webview 重载时 VS Code 回放 state）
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

const queueRowEl = (): HTMLElement => document.getElementById("queue-row") as HTMLElement;
const draftRowEl = (): HTMLElement => document.getElementById("draft-row") as HTMLElement;

function setRunState(state: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
}

describe("A-⑥/A-⑦ getState 恢复（setState 持久化闭环）", () => {
  it("队列恢复：合法条目回册（sent 标记保真），非法形状静默丢弃", () => {
    expect(queueRowEl().hidden).toBe(false);
    expect(queueRowEl().textContent).toContain("排队 2 条");
    expect(queueRowEl().textContent).toContain("重载恢复的未投递插话");
    expect(queueRowEl().textContent).toContain("重载恢复的已投递插话");
    expect(queueRowEl().textContent).toContain("已投递"); // sent=true 条目标记在册
    expect(queueRowEl().textContent).not.toContain("q3"); // 非法形状不入册
  });

  it("草稿恢复：合法草稿回册（含 chip 附件），非法形状静默丢弃", () => {
    expect(draftRowEl().hidden).toBe(false);
    expect(draftRowEl().textContent).toContain("2 份草稿");
    expect(draftRowEl().textContent).toContain("重载恢复的草稿甲");
    expect(draftRowEl().textContent).toContain("重载恢复的草稿乙");
  });

  it("恢复态即活：sent 条目回声出列 / 未投递条目正常收敛投递不重投 sent", async () => {
    sent.length = 0;
    // 已投递条目回声 → 出列（批 M3a #143 重锚：user_message 经泵帧派发——出列断言前让
    // 泵帧回调落地；生产语义：至迟下一帧/125ms 具底可达）
    window.dispatchEvent(
      new MessageEvent("message", { data: { kind: "user_message", id: "u1", text: "重载恢复的已投递插话" } })
    );
    const start = Date.now();
    while (queueRowEl().textContent.includes("重载恢复的已投递插话")) {
      if (Date.now() - start > 2000) throw new Error("泵排干等待超时：user_message 回声出列未收敛");
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    expect(queueRowEl().textContent).not.toContain("重载恢复的已投递插话");
    expect(queueRowEl().textContent).toContain("重载恢复的未投递插话");
    // 未投递条目：正常收敛投递（running→idle）→ 补投恰一条
    setRunState("streaming");
    setRunState("idle");
    const prompts = sent.filter((m): m is { kind: string; text: string; mode: string } => (m as { kind?: string }).kind === "prompt");
    expect(prompts).toEqual([{ kind: "prompt", text: "重载恢复的未投递插话", mode: "followUp" }]);
    // sent 标记不重投（幂等）
    sent.length = 0;
    setRunState("idle");
    const prompts2 = sent.filter((m): m is { kind: string; mode: string } => (m as { kind?: string }).kind === "prompt");
    expect(prompts2).toHaveLength(0);
  });

  it("恢复草稿可继续操作：恢复交换面照常（chip 附件回输入面）", () => {
    const items = draftRowEl().querySelectorAll(".draft-item");
    expect(items.length).toBe(2);
    (items[0].querySelectorAll(".draft-btn")[0] as HTMLElement).click(); // 恢复草稿甲（含 chip）
    const inputEl = document.getElementById("input") as HTMLTextAreaElement;
    expect(inputEl.value).toBe("重载恢复的草稿甲");
    const chipRow = document.getElementById("att-chip-row") as HTMLElement;
    expect(chipRow.hidden).toBe(false);
    expect(chipRow.textContent).toContain("@src/x.ts");
  });
});
