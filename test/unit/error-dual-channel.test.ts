// Issue #125（TASK-072 双连之一）：报错双通道去重单测——模型运行错误收口为消息内单通道。
//   ① 收口面：stopReason=error 双写（piBridge errorMessage + error 事件）→ webview 消费侧
//     去重——弹出 .error-card 退役（恰 0 张），.message-error 消息内错误行恰 1 行承载体；
//   ② hint 承接面（FR-CHAT-07 修复指引不随卡退役弱化）：卡上 hint 经暂存随相邻
//     message_final 并入错误行 muted 次行（.message-error-hint）；
//   ③ 回归面（Issue 验收 ②）：其余错误源（无消息流内对应物）照常入卡 role=alert +
//     卡内 .error-hint；#46 新建会话反馈复位 / #58 B-⑧ 压缩 busy 收敛两复位面在运行错误
//     路径照常执行（退役面只撤卡，不动 case "error" 其余语义）；
//   ④ 防御面：暂存一次性消费——无 errorMessage 的终稿清场，后续无关错误行不误挂 hint；
//   ⑤ 源码锚：文本契约「模型返回错误：」双面锚定（piBridge 发射字面 + main.ts 前缀守卫
//     ——case "toast" 压缩文案同源锚定口径）。
// P-10 变异自证红点（/tmp 备份→变异→定向跑→还原，留痕 TASK-072 §4）：
//   变异「撤前缀守卫」（case "error" 守卫块整撤）→ ① 红（错误卡复活）+ ② 红（hint 次行缺失）。
// 通道驱动：宿主 error/message_final/toast 消息（生产 postMessage 通道同构——errors-live-region 同链路）。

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

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-err-dual-"));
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

const errorsWrapEl = (): HTMLElement => document.getElementById("errors") as HTMLElement;
const messagesColEl = (): HTMLElement => document.getElementById("messages-col") as HTMLElement;

/** 宿主 → webview 消息（生产 postMessage 通道同构）。 */
function hostMessage(data: unknown): void {
  window.dispatchEvent(new MessageEvent("message", { data: structuredClone(data) }));
}

/** 渲染事件泵排干节拍（批 M3a #143 重锚）：渲染类消息（stream_start/message_final）经泵
 *  rAF 帧排干派发——rAF shim 为真实 setTimeout(0)，断言前须让帧回调落地（生产语义：
 *  渲染类消息至迟下一帧/125ms 具底可达；旁路类 error 等仍同步直达零等待）。 */
const drainPumpFrame = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

/** Issue #125 真实序列（Playwright 取证同构）：stopReason=error 双写对——error 事件 +
 *  message_final（errorMessage 同文本）。streamId 给定即走 finalize 路径，缺省走 append 兑底。 */
function driveRunError(streamId?: string): void {
  const messageId = streamId ?? "err-final-1";
  if (streamId) hostMessage({ kind: "stream_start", messageId });
  hostMessage({
    kind: "error",
    message: "模型返回错误：API 错误：401 无效的 API Key（示例）",
    hint: "请检查 provider 配置与额度（`pi auth` / `pi config`），或更换模型后重试。",
  });
  hostMessage({
    kind: "message_final",
    messageId,
    message: {
      id: messageId,
      role: "assistant",
      blocks: [{ type: "text", text: "部分回复" }],
      timestamp: 1700000000000,
      errorMessage: "API 错误：401 无效的 API Key（示例）",
    },
  });
}

describe("Issue #125 ① 运行错误单通道收口（弹出卡退役——append 兑底路径）", () => {
  it("错误行恰 1 行 + 弹出卡恰 0 张（同错误两份并存终结）", async () => {
    driveRunError();
    await drainPumpFrame(); // message_final 经泵帧派发（#143 重锚）
    const view = messagesColEl().querySelector('[data-message-id="err-final-1"]') as HTMLElement;
    expect(view.querySelectorAll(".message-error").length).toBe(1);
    expect(view.querySelectorAll(".error-card").length).toBe(0);
    expect(errorsWrapEl().querySelectorAll(".error-card").length).toBe(0);
    expect(view.querySelector(".message-error")?.textContent).toContain("API 错误：401");
  });
});

describe("Issue #125 ② hint 承接面（修复指引不随卡退役丢失）", () => {
  it("hint 并入消息内错误行 muted 次行（.message-error-hint 恰 1 + 全文在位）", async () => {
    driveRunError("err-hint-1");
    await drainPumpFrame();
    const view = messagesColEl().querySelector('[data-message-id="err-hint-1"]') as HTMLElement;
    const hints = view.querySelectorAll(".message-error-hint");
    expect(hints.length).toBe(1);
    expect((hints[0] as HTMLElement).textContent).toContain("请检查 provider 配置与额度");
    expect((hints[0] as HTMLElement).textContent).toContain("更换模型后重试");
    // 次行紧随错误行（DOM 序：.message-error 的下一兄弟）
    const errorRow = view.querySelector(".message-error") as HTMLElement;
    expect((errorRow.nextElementSibling as HTMLElement).className).toBe("message-error-hint");
  });
});

describe("Issue #125 ②b 流式 finalize 路径同口径（stream_start 前驱的运行错误）", () => {
  it("finalize 就地更新路径：错误行 1 + 卡 0 + hint 次行 1", async () => {
    driveRunError("err-stream-1");
    await drainPumpFrame();
    const view = messagesColEl().querySelector('[data-message-id="err-stream-1"]') as HTMLElement;
    expect(view.querySelectorAll(".message-error").length).toBe(1);
    expect(view.querySelectorAll(".error-card").length).toBe(0);
    expect(view.querySelectorAll(".message-error-hint").length).toBe(1);
  });
});

describe("Issue #125 ③ 回归面（其余错误源照常入卡——Issue 验收 ②）", () => {
  it("非运行错误源（插话失败）→ .error-card 照常在位 + role=alert + 卡内 .error-hint", () => {
    hostMessage({ kind: "error", message: "插话失败：未知错误", hint: "可点击 Stop 中止本轮后重新发送。" });
    const card = errorsWrapEl().querySelector(".error-card") as HTMLElement;
    expect(card).not.toBeNull();
    expect(card.getAttribute("role")).toBe("alert");
    expect(card.textContent).toContain("插话失败");
    expect(card.querySelector(".error-hint")).not.toBeNull();
    (card.querySelector(".error-dismiss") as HTMLElement).click(); // 清场（用例间隔离）
  });

  it("#46/#127 新建会话反馈复位在运行错误路径照常执行（隐藏占位槽 + 复位钮，不空屏）", () => {
    const newBtn = document.getElementById("btn-new") as HTMLButtonElement;
    newBtn.click(); // beginNewSessionFeedback：占位槽显形 + 钮禁用
    // Issue #127 重锚：占位条迁 #input-col 首子恒驻槽位（hidden 属性切换）——在途 = hidden 撤除
    const pending = document.getElementById("new-session-pending") as HTMLElement;
    expect(pending).not.toBeNull();
    expect(pending.hidden).toBe(false);
    expect(newBtn.disabled).toBe(true);
    hostMessage({ kind: "error", message: "模型返回错误：超时", hint: "请稍后重试。" });
    expect(pending.hidden).toBe(true); // 复位 = 撤显（槽位恒驻，非撤 DOM）
    expect(newBtn.disabled).toBe(false);
    expect(messagesColEl().children.length).toBeGreaterThan(0); // 消息列表不空屏（保守版②）
  });

  it("#58 B-⑧ 压缩 busy 收敛在运行错误路径照常执行（源序锚——守卫置于复位面之后）", () => {
    // compactBtn 为用量卡动态建元素（无 usage_info 前驱不在 DOM）——判据走源序静态锚：
    // case "error" 内 compactionInFlight 复位块必须先于前缀守卫（退役面只撤卡，复位语义零触碰）。
    // 【批 N 重锚归因（TASK-084）】复位块体随用量计量域归 ./main/usageMeter.ts
    // （clearCompactionIfInFlight 单源钩——体 = 原条件块逐字）；本锚改锁调用点在 case "error"
    // 内的原序位置（调用点位 = 原块位，零语义放宽）。
    const src = read("webview/main.ts");
    const caseError = src.slice(src.indexOf('case "error":'), src.indexOf('case "', src.indexOf('case "error":') + 12));
    expect(caseError).toContain("clearCompactionIfInFlight()");
    expect(caseError.indexOf("clearCompactionIfInFlight()")).toBeLessThan(
      caseError.indexOf("msg.message.startsWith(RUN_ERROR_PREFIX)")
    );
  });
});

describe("Issue #125 ④ 暂存防御面（陈旧 hint 不外溢）", () => {
  it("无 errorMessage 的终稿清场暂存——后续无关错误行不误挂 hint", () => {
    hostMessage({ kind: "error", message: "模型返回错误：A", hint: "hint-A" });
    hostMessage({
      kind: "message_final",
      messageId: "plain-1",
      message: { id: "plain-1", role: "assistant", blocks: [{ type: "text", text: "正常终稿" }], timestamp: 1 },
    });
    expect(messagesColEl().querySelector('[data-message-id="plain-1"] .message-error-hint')).toBeNull();
    // 后续无关错误终稿（无 error 前驱）不得吃到陈旧 hint
    hostMessage({
      kind: "message_final",
      messageId: "late-1",
      message: {
        id: "late-1",
        role: "assistant",
        blocks: [],
        timestamp: 2,
        errorMessage: "迟到错误",
      },
    });
    expect(messagesColEl().querySelector('[data-message-id="late-1"] .message-error-hint')).toBeNull();
  });
});

describe("Issue #125 ⑤ 文本契约双面源码锚（同源锚定防漂移——case \"toast\" 口径）", () => {
  it("piBridge 发射字面 + main.ts 前缀守卫接线在位", () => {
    expect(read("src/bridge/piBridge.ts")).toContain("message: `模型返回错误：${ui.errorMessage}`");
    const src = read("webview/main.ts");
    expect(src).toContain('const RUN_ERROR_PREFIX = "模型返回错误："');
    expect(src).toContain("msg.message.startsWith(RUN_ERROR_PREFIX)");
    expect(src).toContain("pendingRunErrorHint = msg.hint");
  });
});
