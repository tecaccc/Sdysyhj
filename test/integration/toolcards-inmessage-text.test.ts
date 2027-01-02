// Issue #221（批 P18，TASK-111）工具轮消息内叙述文本分段判据细化——集成簿（确定性全链）。
// 链路：ChatPanel 真实 resolveWebviewView（HTML 模板 + onDidReceiveMessage 路由）→ 冻结
// bundle（media/main.js——beforeAll 经仓库 esbuild.mjs 子进程同参重建，携带本批修向）→
// jsdom window MessageEvent（宿主 → webview 投递通道同构）→ DOM 断言。
// 断言口径（Issue #221 验收 1~3；正文权威——匿名 REST 亲取复核全文）：
//   ① [thinking,text,toolcall]×2 连续工具轮（消息内叙述前言形态——真实 pi 全链实测形态）
//     经真实 bundle 全链 → 一张跨消息组卡 + 叙述前言 text 平铺可见（红先 = 修前零组卡）；
//   ② [tc,text,tc] 消息内后置 text 断段保持（零卡 + 三卡平铺原始序——B 口径回归锚）；
//   ③ 真实 pi 全链（非确定性——依模型消息构成）保留为环境门控 opt-in 形态
//     （SDYSYHJ_REAL_PI_E2E=1 显式开启；缺省 skip——网络/模型依赖不入常规门禁）。
// 来源与收编定夺（任务单 TASK-111 §2 留痕）：诊断复现件 test/integration/agg-regression-repro
// .test.ts（未提交工作树诊断载体）收编——确定性面（场景 G 机制验证：消息内 text 前言 →
// 零组卡）转正式断言（断言向 = 修后形态——组卡形成）；诊断噪声面随载体退役：A/B/C/D/E
// 嫌疑排除矩阵（池路由/分区/快照重推/宿主链——排除结论已在 Issue #221 正文留痕，其全链
// 覆盖由本文件确定性场景 + 既有 golden 族承接）、每例重挂 ChatPanel 重复 eval/teardown
// 不一致（收敛为单一 boot 辅助 + 统一 afterEach 清场）、console.log 诊断打印（正式簿零
// 诊断噪声）。真实 pi 场景 F 保留（门控形态——诊断能力留续）。
// P-10 变异自证：见 test/unit/toolcards-inmessage-text.test.ts 头注（判据红点单测锚定；
// 本簿为全链同向红点——变异 1 下场景①红）。

// @vitest-environment jsdom

import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import type { SdysyhjConfig } from "../../src/util/config";
import { DEFAULT_CONFIG } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";

const REPO_ROOT = path.join(__dirname, "..", "..");
const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-inmsg-text-"));

// 冻结 bundle 构建（仓库 esbuild.mjs 同参产出 media/main.js——本批修向在 render 层，重建
// 使集成面恒测当前源（ui-golden-dom 同口径先例）。
beforeAll(() => {
  execFileSync(process.execPath, [path.join(REPO_ROOT, "esbuild.mjs")], { cwd: REPO_ROOT, timeout: 120000, stdio: "pipe" });
}, 180000);

afterAll(() => {
  fs.rmSync(workDir, { recursive: true, force: true });
});

// ---------- 挂载辅助（单一 boot：ChatPanel 真实模板 + 冻结 bundle 原样 eval） ----------

interface WebviewBoot {
  panel: ChatPanel;
  send: (frame: Record<string, unknown>) => void;
}

function bootWebview(): WebviewBoot {
  const win = globalThis.window;
  const hostHandler: { cb: ((raw: unknown) => void) | null } = { cb: null };
  const api = {
    postMessage: (m: unknown) => { hostHandler.cb?.(m); },
    getState: (): undefined => undefined,
    setState: (): void => {},
  };
  (win as unknown as Record<string, unknown>).acquireVsCodeApi = () => api;
  const fakeWebview = {
    cspSource: "https://test.vscode-cdn.net",
    asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
    options: {},
    html: "",
    postMessage: (message: unknown) => {
      win.dispatchEvent(new win.MessageEvent("message", { data: JSON.parse(JSON.stringify(message)) }));
      return Promise.resolve(true);
    },
    onDidReceiveMessage: (cb: (raw: unknown) => void) => { hostHandler.cb = cb; return { dispose(): void {} }; },
  };
  const fakeBridge = {
    onAny: (): (() => void) => () => {}, // 返回退订函数（PiBridge 契约——chatPanel 经 vscode.Disposable 包裹消费）
    onExit: (): (() => void) => () => {},
    dispose: (): Promise<void> => Promise.resolve(),
    // ready 帧消费面（chatPanel handleWebviewMessage ready 分支——诊断件的 boot 未处理拒绝
    // 噪声面收敛：补齐四读方法，boot 零未处理拒绝）
    getModelInfo: () => ({ model: "p/m", thinkingLevel: "", sessionName: "inmsg-text" }),
    getRunState: () => "idle",
    getUsageInfo: () => ({ usedTokens: 0, totalTokens: 0 }),
    getUiMessages: () => [],
  } as unknown as PiBridge; // 仅取 HTML 模板——事件经 webview 帧直投（确定性面）
  const panel = new ChatPanel(
    { extensionUri: { fsPath: workDir, path: workDir } } as never,
    fakeBridge,
    new MemoryLogger(),
    (): SdysyhjConfig => ({ ...DEFAULT_CONFIG, outputTailLines: 200, sendMode: "steer" } as SdysyhjConfig),
    workDir,
    false,
    undefined,
    () => null,
  );
  panel.resolveWebviewView({ webview: fakeWebview } as never);
  const bodyHtml = fakeWebview.html
    .slice(fakeWebview.html.indexOf("<body"), fakeWebview.html.indexOf("</body>"))
    .replace(/<script[\s\S]*?<\/script>/g, "");
  win.document.body.innerHTML = bodyHtml.replace(/^<body[^>]*>/, "");
  // rAF polyfill（jsdom 无 pretendToBeVisual——bundle 流式按帧合批需要）+ scrollIntoView 桩
  (win as unknown as Record<string, unknown>).requestAnimationFrame = (cb: (t: number) => void) => setTimeout(() => cb(Date.now()), 0);
  (win.Element.prototype as unknown as Record<string, unknown>).scrollIntoView = () => {};
  const code = fs.readFileSync(path.join(REPO_ROOT, "media", "main.js"), "utf8");
  (win as unknown as { eval(src: string): unknown }).eval(code);
  return {
    panel,
    send: (frame: Record<string, unknown>) =>
      win.dispatchEvent(new win.MessageEvent("message", { data: JSON.parse(JSON.stringify(frame)) })),
  };
}

const pumpWait = () => new Promise((r) => setTimeout(r, 60)); // 渲染泵 8ms 预算 + 兜底窗

function toolBlock(tool: string, id: string, status = "success"): Record<string, unknown> {
  return { type: "toolcall", id, tool, args: JSON.stringify({ command: id }), summary: "", status, output: "ok", outputTruncated: false };
}
/** 工具中间轮消息构造（toolTurn=true；withText = 消息内叙述块位——thinking 后 toolcall 前）。 */
function toolTurnMessage(id: string, tcIds: string[], status = "running", withText = false, withThinking = true): Record<string, unknown> {
  const blocks: Record<string, unknown>[] = [];
  if (withThinking) blocks.push({ type: "thinking", text: `思考 ${id}` }); // 真实中间轮形态：thinking 块序首位（151/151 亲证口径）
  if (withText) blocks.push({ type: "text", text: `叙述 ${id}` }); // 消息内叙述（前言位——Issue #221 形态）
  for (const t of tcIds) blocks.push(toolBlock("bash", t, status));
  return { id, role: "assistant", blocks, timestamp: 1_770_000_000_000, toolTurn: true };
}

afterEach(() => {
  document.body.innerHTML = "";
});

// ---------- ① 消息内叙述前言形态全链 → 跨消息组卡（Issue #221 验收 1） ----------

describe("Issue #221 ① 消息内叙述前言全链：[thinking,text,toolcall]×2 → 跨消息组卡", () => {
  it("真实 bundle 全链：双工具轮消息内叙述前言 → 一张组卡 + 叙述平铺可见（红先 = 修前零组卡）", async () => {
    const { panel, send } = bootWebview();
    await new Promise((r) => setTimeout(r, 50)); // bundle 自举
    send({ kind: "session_reset", sessionId: "s1", name: "前言形态" });
    send({ kind: "history_loaded", messages: [] });
    await pumpWait();
    send({ kind: "user_message", id: "u1", text: "跑两个工具" });
    // 每工具轮消息 = [thinking, text, toolcall]（真实模型边叙述边调工具——Issue #221 报障形态）
    for (const [mid, tc] of [["m1", "tc1"], ["m2", "tc2"]] as const) {
      send({ kind: "stream_start", messageId: mid });
      send({ kind: "thinking_delta", messageId: mid, index: 0, delta: `思考 ${mid}` });
      send({ kind: "text_delta", messageId: mid, index: 1, delta: `叙述 ${mid}` });
      send({ kind: "toolcall_start", messageId: mid, index: 2, id: tc, tool: "bash", args: "{}", summary: "" });
      send({ kind: "message_final", messageId: mid, message: toolTurnMessage(mid, [tc], "running", true) });
      send({ kind: "toolcall_status", messageId: mid, toolCallId: tc, status: "running" });
      await pumpWait();
    }
    const groups = window.document.querySelectorAll(".toolcard-group");
    expect(groups.length, "消息内叙述前言形态应成跨消息组卡（修前 = 零组卡——诊断件场景 G 锚）").toBe(1);
    // 叙述前言平铺可见（B 口径原意——可见性保持）：两轮前言 text 各留宿主消息壳
    //（选择域限定 assistant 消息——user 回声气泡同为 blk-text 不入断言面）
    const texts = [...window.document.querySelectorAll(".message-assistant .message-body > .blk-text")].map((el) => el.textContent);
    expect(texts.some((t) => t?.includes("叙述 m1"))).toBe(true);
    expect(texts.some((t) => t?.includes("叙述 m2"))).toBe(true);
    panel.dispose();
  }, 30000);
});

// ---------- ② 消息内后置 text 断段保持（Issue #221 验收 3——B 口径回归锚） ----------

describe("Issue #221 ② 消息内后置 text 断段保持全链：[tc,text,tc] → 零组卡平铺", () => {
  it("真实 bundle 全链：单轮 [tc,text,tc]（后置叙述收束）→ 零组卡 + 三卡原始序平铺", async () => {
    const { panel, send } = bootWebview();
    await new Promise((r) => setTimeout(r, 50));
    send({ kind: "session_reset", sessionId: "s1", name: "后置形态" });
    send({ kind: "history_loaded", messages: [] });
    await pumpWait();
    send({ kind: "user_message", id: "u1", text: "跑两个工具" });
    send({ kind: "stream_start", messageId: "m1" });
    send({ kind: "toolcall_start", messageId: "m1", index: 0, id: "tc1", tool: "bash", args: "{}", summary: "" });
    send({ kind: "text_delta", messageId: "m1", index: 1, delta: "这一步完成，继续下一步。" });
    send({ kind: "toolcall_start", messageId: "m1", index: 2, id: "tc2", tool: "bash", args: "{}", summary: "" });
    const blocks = [toolBlock("bash", "tc1"), { type: "text", text: "这一步完成，继续下一步。" }, toolBlock("bash", "tc2")];
    send({ kind: "message_final", messageId: "m1", message: { id: "m1", role: "assistant", blocks, timestamp: 1_770_000_000_000, toolTurn: true } });
    send({ kind: "toolcall_status", messageId: "m1", toolCallId: "tc1", status: "running" });
    await pumpWait();
    expect(window.document.querySelectorAll(".toolcard-group").length, "后置 text 断段保持（零组卡）").toBe(0);
    const bodyChildren = [...window.document.querySelectorAll(".message-assistant .message-body > .blk")].map((el) => el.className);
    expect(bodyChildren).toEqual(["blk blk-toolcall", "blk blk-text", "blk blk-toolcall"]); // 原始块序平铺
    panel.dispose();
  }, 30000);
});

// ---------- ③ 真实 pi 全链（环境门控 opt-in——非确定性依模型构成，缺省 skip） ----------

const REAL_PI_E2E = process.env.SDYSYHJ_REAL_PI_E2E === "1";

describe.skipIf(!REAL_PI_E2E)("Issue #221 ③ 真实 pi 全链（SDYSYHJ_REAL_PI_E2E=1 opt-in）", () => {
  it("真实双工具轮 prompt → webview 组卡（诊断件场景 F 收编——门控形态）", async () => {
    const { resolvePiRuntime } = await import("../../src/bridge/rpcTransport");
    const { PiBridge: PiBridgeCtor } = await import("../../src/bridge/piBridge");
    const { RpcClient: RpcClientCtor } = await import("../../src/bridge/rpcClient");
    const runtime = await resolvePiRuntime({ piRuntime: "auto", piPath: "" });
    const win = globalThis.window;
    const hostHandler: { cb: ((raw: unknown) => void) | null } = { cb: null };
    const api = {
      postMessage: (m: unknown) => { hostHandler.cb?.(m); },
      getState: (): undefined => undefined,
      setState: (): void => {},
    };
    (win as unknown as Record<string, unknown>).acquireVsCodeApi = () => api;
    const fakeWebview = {
      cspSource: "https://test.vscode-cdn.net",
      asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
      options: {},
      html: "",
      postMessage: (message: unknown) => {
        win.dispatchEvent(new win.MessageEvent("message", { data: JSON.parse(JSON.stringify(message)) }));
        return Promise.resolve(true);
      },
      onDidReceiveMessage: (cb: (raw: unknown) => void) => { hostHandler.cb = cb; return { dispose(): void {} }; },
    };
    const realDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-real-e2e-"));
    const bridge = new PiBridgeCtor({
      cwd: realDir,
      runtime,
      createClient: ({ command, args: clientArgs, cwd: clientCwd }) =>
        new RpcClientCtor({ command, args: clientArgs, cwd: clientCwd, env: process.env }),
      logger: new MemoryLogger(),
      tailLines: 200,
      sendMode: "steer",
    });
    const panel = new ChatPanel(
      { extensionUri: { fsPath: realDir, path: realDir } } as never,
      bridge as PiBridge,
      new MemoryLogger(),
      (): SdysyhjConfig => ({ ...DEFAULT_CONFIG, outputTailLines: 200, sendMode: "steer" } as SdysyhjConfig),
      realDir,
      false,
      undefined,
      () => null,
    );
    panel.resolveWebviewView({ webview: fakeWebview } as never);
    const bodyHtml = fakeWebview.html
      .slice(fakeWebview.html.indexOf("<body"), fakeWebview.html.indexOf("</body>"))
      .replace(/<script[\s\S]*?<\/script>/g, "");
    win.document.body.innerHTML = bodyHtml.replace(/^<body[^>]*>/, "");
    const code = fs.readFileSync(path.join(REPO_ROOT, "media", "main.js"), "utf8");
    (win as unknown as { eval(src: string): unknown }).eval(code);
    await new Promise((r) => setTimeout(r, 80));
    await (bridge as PiBridge).start();
    await new Promise((r) => setTimeout(r, 200));
    api.postMessage({ kind: "prompt", text: "请依次运行两次 bash：先执行 echo one，完成后再执行 echo two。必须分两次工具调用。", mode: "send" });
    // 等待 run 结束（组卡形成或超时 150s——非确定性依模型消息构成）
    const t0 = Date.now();
    let sawRunning = false;
    while (Date.now() - t0 < 150_000) {
      await new Promise((r) => setTimeout(r, 500));
      const running = win.document.querySelector("#run-elapsed") !== null;
      if (running) sawRunning = true;
      if (win.document.querySelectorAll(".toolcard-group").length >= 1) break;
      if (sawRunning && !running && win.document.querySelectorAll(".toolcard-details").length >= 2) break;
    }
    const cards = win.document.querySelectorAll(".toolcard-details").length;
    const groups = win.document.querySelectorAll(".toolcard-group").length;
    expect(cards, "真实 run 应产出 ≥2 工具卡").toBeGreaterThanOrEqual(2);
    expect(groups, "真实双工具轮应形成组卡（消息内叙述前言不再打断——Issue #221 修复面）").toBeGreaterThanOrEqual(1);
    panel.dispose();
    await (bridge as PiBridge).dispose();
    fs.rmSync(realDir, { recursive: true, force: true });
  }, 200000);
});
