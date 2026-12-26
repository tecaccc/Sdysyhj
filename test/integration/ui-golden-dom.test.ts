// TASK-011 批次 A 项集成（jsdom 环境）：golden E2E DOM 回放——判定载体回经典面板（自研实现）。
// 历史：TASK-009 切换批次（19588eb）本测试面向 assistant-ui React runtime（ui-harness 机架 +
// ChatApp 组件渲染）；2026-11-27 人类还原指令（「还原聊天界面为我们自己编写的版本，去掉外部
// 引入的框架」）落地后，断言对象改回经典面板，机架沿原 ui-dual-panel.test.ts 经典侧同链路
// （该双面板一致快照用例随双轨注册退役删除，机制回收到本文件）：
//   golden fixture → fake-pi FAKE_PI_REPLAY 子进程 → RpcClient → PiBridge → ChatPanel
//   （真实 resolveWebviewView/onDidReceiveMessage 消息路由，vscode 模块经 vitest alias 桩）
//   → jsdom window MessageEvent → webview/main.ts 冻结 bundle（media/main.js 原样 eval，
//   入口零改动）→ DOM 断言。
// 断言面：消息条数 = fixture user+assistant 逐行推导值（澄清 #12）、文本逐条一致、
// FR-CHAT-11 user 气泡三判定时点恒单条（TASK-008 §10.12 口径：乐观即时展示 + 回声就地更新
// + 终稿后仍恰一条）、时间戳 HH:mm（FR-CHAT-10⑤）、工具卡与 thinking 折叠（fake-pi TOOL
// 剧本，FR-CHAT-03/04）；时序交织类①（TASK-011 批次 D / Issue #7 R-06 / P-06）：golden-timing-interleave
// 回放（回放层 fs 面 + 真实 SessionFileWatcher）→ 外部修改横幅出现/消失/零复发（FR-SESS-07）；
// UI-XSS 探针（TASK-012 批次 A / Issue #14 R-16 / NFR-03）：fake-pi UI-XSS 剧本复活（旧
// ui-xss.test.ts 断言面随还原批次静默丢失）→ 零新增 script 元素 + img 事件属性消毒 + 正文
// 逐字保义可见 + 哨兵无副作用（marked→DOMPurify 消毒链回归可见化）。
// UI-XSS 向量族语料（TASK-016 研发组 2 / Issue #20 R-22 / NFR-03）：XSS_VECTORS 常量 14 族
// （ledger R-22 口径：语料内既有 2 族 + 射程外 12 族）循环断言——消毒后 DOM 零危险节点/属性
// + 探针文本逐字保义 + P-10 每族阳性对照（skip 消毒路径向量存活，断言判别力自证）。
// pi 1.8.0 事件流增量用例（TASK-016 研发组 2 / Issue #29 R-31 / P-15）：1.6.0 起 RPC 客户端
// 新增接收 session_start 处理器事件（如 entry_appended）——idle 期到达 face → markSynced
// 即时吸收零误报；增量→用例/豁免映射表见 test/fixtures/golden/README.md（R-31 载体）。
// TASK-025（Issue #46）即时反馈/防重入 DOM 面：new_session 在途窗口注入（RpcClient 边界
// 包装：时延/拒绝/计数，R-31 同口径）——btn-new 点击同步禁用 + toast + 占位条（<100ms）、
// 在途二次点击/二次 post 零二次派发、session_reset 成功复位 + 消息区权威清空、失败路径保守版②
// （error 卡片可见 / 按钮复位 / 占位撤除 / 消息列表保留不空屏）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { execFileSync } from "node:child_process";
import { beforeAll, beforeEach, afterEach, describe, expect, it } from "vitest";
import { PiBridge, type PiRpcClient, type SessionWatcherLike } from "../../src/bridge/piBridge";
import type { RpcEvent } from "../../src/bridge/protocol";
import { RpcClient } from "../../src/bridge/rpcClient";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { HostToWebview } from "../../src/panel/messages";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";
import { SessionFileWatcher } from "../../src/session/sessionStore";

// jsdom 环境内 URL 构造器按 document base 解析、Node fileURLToPath 品牌检查不兼容——
// 对 import.meta.url（file://）做字符串归一（含 Windows 盘符），fs 路径容忍 /../ 段。
function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const HERE = fileUrlToDir(import.meta.url); // <repo>/test/integration
const REPO_ROOT = HERE.replace(/\/test\/integration$/, "");
const FAKE_CLI = path.join(HERE, "..", "helpers", "fake-pi-cli.js");
const GOLDEN_DIR = path.join(HERE, "..", "fixtures", "golden");
const PROMPT_BASIC_FIXTURE = path.join(GOLDEN_DIR, "golden-prompt-basic.jsonl");
const STEER_FOLLOWUP_FIXTURE = path.join(GOLDEN_DIR, "golden-steer-followup.jsonl");
const TIMING_INTERLEAVE_FIXTURE = path.join(GOLDEN_DIR, "golden-timing-interleave.jsonl");
/** 时序交织剧本 get_state.sessionFile 占位符：测试物化替换为真实临时会话文件路径。 */
const TIMING_SESSION_PLACEHOLDER = "GOLDEN-TIMING-SESSION-FILE";

// 冻结 bundle 构建（仓库 esbuild.mjs 同参产出 media/main.js；jsdom 环境内 esbuild JS API
// 因 realm 混用不可加载——经 node 子进程跑仓库构建脚本产出同一产物，入口零改动）。
beforeAll(() => {
  execFileSync(process.execPath, [path.join(REPO_ROOT, "esbuild.mjs")], { cwd: REPO_ROOT, timeout: 120000, stdio: "pipe" });
}, 180000);

// ---------- fixture 推导（期望值自 fixture 逐行可推导，防漂移；与 golden-replay 同源） ----------

interface FixtureLine {
  dir: "in" | "out";
  record: Record<string, unknown>;
}

function fixtureLines(fixturePath: string): FixtureLine[] {
  return fs
    .readFileSync(fixturePath, "utf8")
    .split("\n")
    .filter((l) => l.trim().length > 0 && !l.startsWith("#"))
    .map((l) => JSON.parse(l) as FixtureLine);
}

const fixtureSends = (fixturePath: string) =>
  fixtureLines(fixturePath)
    .filter((l) => l.dir === "in")
    .map((l) => l.record)
    .filter((r) => ["prompt", "steer", "follow_up"].includes(String(r.type)));

/** fixture 内 user/assistant message_end 权威文本（按到达序）。 */
const fixtureEchoTexts = (fixturePath: string, role: string): string[] =>
  fixtureLines(fixturePath)
    .filter((l) => l.dir === "out" && l.record.type === "message_end")
    .map((l) => l.record.message as { role: string; content: unknown })
    .filter((m) => m.role === role)
    .map((m) =>
      typeof m.content === "string"
        ? m.content
        : (m.content as Array<{ type: string; text?: string }>).filter((b) => b.type === "text").map((b) => b.text).join("")
    );

async function waitFor(predicate: () => boolean, timeoutMs = 10000, label = "condition"): Promise<void> {
  const start = Date.now();
  for (;;) {
    if (predicate()) return;
    if (Date.now() - start > timeoutMs) throw new Error(`waitFor 超时：${label}`);
    await new Promise((r) => setTimeout(r, 10));
  }
}

const normalize = (s: string): string => s.replace(/\s+/g, " ").trim();

// ---------- 经典面板挂载（ChatPanel 真实消息路由 + 冻结 bundle eval） ----------

interface ClassicPanelHarness {
  bridge: PiBridge;
  panel: ChatPanel;
  /** 宿主 → webview 投递记录（结构化克隆过，生产 postMessage 序列化边界同构） */
  posted: HostToWebview[];
  /** webview → 宿主协议消息（acquireVsCodeApi stub 捕获） */
  sent: unknown[];
  /** webview → 宿主发送（与生产 composer 同通道：acquireVsCodeApi().postMessage） */
  post: (raw: unknown) => void;
  dispose: () => Promise<void>;
}

let workDir: string;
let harness: ClassicPanelHarness | null = null;

interface ClassicPanelOpts {
  /** 追加注入子进程的环境变量（FAKE_PI_SESSION_FILE 等；FAKE_PI_REPLAY 始终由 replay 指定） */
  env?: NodeJS.ProcessEnv;
  /** 外部修改监视工厂（时序交织剧本注入真实 SessionFileWatcher 短轮询周期） */
  createWatcher?: (onExternalChange: () => void) => SessionWatcherLike;
  /** 客户端包装工厂（R-31/#29）：真实 RpcClient 之外再包一层事件注入面，供测试在真实链路上
   *  投递 pi 1.8.0（≥1.6.0）事件流增量事件（fake-pi 剧本面为 1.5.2 时代口径，无法产生该增量面）；
   *  未设置时直接使用真实 RpcClient（既有用例零变化）。 */
  wrapClient?: (client: PiRpcClient) => PiRpcClient;
}

function mountClassicPanel(replay: string | undefined, opts: ClassicPanelOpts = {}): ClassicPanelHarness {
  const posted: HostToWebview[] = [];
  const sent: unknown[] = [];
  // 宿主 → webview：fake webview.postMessage → jsdom window MessageEvent（生产传输通道同构）
  const fakeWebview = {
    cspSource: "https://test.vscode-cdn.net",
    asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
    options: {},
    html: "",
    postMessage: (message: unknown) => {
      posted.push(structuredClone(message) as HostToWebview);
      window.dispatchEvent(new MessageEvent("message", { data: structuredClone(message) }));
      return Promise.resolve(true);
    },
    onDidReceiveMessage: (cb: (raw: unknown) => void) => {
      hostHandler = cb;
      return { dispose(): void {} };
    },
  };
  let hostHandler: ((raw: unknown) => void) | null = null;

  const bridge = new PiBridge({
    cwd: workDir,
    runtime: { source: "bundled", command: process.execPath, baseArgs: [FAKE_CLI], detail: "fake cli" },
    createClient: ({ command, args, cwd }) => {
      const inner = new RpcClient({
        command,
        args,
        cwd,
        env: replay ? { ...process.env, ...opts.env, FAKE_PI_REPLAY: replay } : { ...process.env, ...opts.env },
      }) as unknown as PiRpcClient;
      return opts.wrapClient ? opts.wrapClient(inner) : inner;
    },
    logger: new MemoryLogger(),
    tailLines: 200,
    sendMode: "steer",
    ...(opts.createWatcher ? { createWatcher: opts.createWatcher } : {}),
  });
  const panel = new ChatPanel(
    { extensionUri: { fsPath: workDir, path: workDir } } as never,
    bridge,
    new MemoryLogger(),
    (): SdysyhjConfig => ({ ...DEFAULT_CONFIG, outputTailLines: 200, sendMode: "steer" }),
    workDir,
    false,
    undefined,
    () => null
  );
  // 真实 resolveWebviewView：取 HTML 模板 + 挂接 onDidReceiveMessage 路由（handleWebviewMessage 全集）
  panel.resolveWebviewView({ webview: fakeWebview } as never);

  // 装载 HTML（脚本改由本测试 eval 注入，防 CSP nonce 干扰）
  const bodyHtml = fakeWebview.html
    .slice(fakeWebview.html.indexOf("<body"), fakeWebview.html.indexOf("</body>"))
    .replace(/<script[\s\S]*?<\/script>/g, "");
  document.body.innerHTML = bodyHtml.replace(/^<body[^>]*>/, "");
  // rAF polyfill（jsdom 无 pretendToBeVisual；冻结 bundle thinking/正文按帧合批需要——
  // #D-09 后 TextBlockView 与 ThinkingBlockView 同走 rAF，单测面见 test/unit/messages.test.ts）
  (window as unknown as Record<string, unknown>).requestAnimationFrame = (cb: (t: number) => void) => setTimeout(() => cb(Date.now()), 0);
  // jsdom 无 scrollIntoView（经典 showError 接线用）
  (window.Element.prototype as unknown as Record<string, unknown>).scrollIntoView = () => {};

  // 经典 webview → 宿主：acquireVsCodeApi stub → ChatPanel.onDidReceiveMessage 路由
  const api = {
    postMessage: (m: unknown) => {
      sent.push(structuredClone(m));
      hostHandler?.(m);
    },
    getState: (): undefined => undefined,
    setState: (): void => {},
  };
  (window as unknown as Record<string, unknown>).acquireVsCodeApi = () => api;

  // 冻结 bundle 原样执行（media/main.js 冻结入口构建产物；bundle 自发 ready）
  const code = fs.readFileSync(path.join(REPO_ROOT, "media", "main.js"), "utf8");
  (window as unknown as { eval(src: string): unknown }).eval(code);

  return {
    bridge,
    panel,
    posted,
    sent,
    post: (raw: unknown) => api.postMessage(raw),
    dispose: async () => {
      panel.dispose();
      await bridge.dispose();
    },
  };
}

async function mountAndReady(replay: string | undefined, opts: ClassicPanelOpts = {}): Promise<ClassicPanelHarness> {
  harness = mountClassicPanel(replay, opts);
  await harness.bridge.start();
  await waitFor(() => harness!.posted.some((m) => m.kind === "history_loaded"), 10000, "经典面板 ready");
  return harness;
}

/**
 * 事件注入包装（R-31/#29）：真实 RpcClient 的全部面原样透传（真实子进程事件链不变），另把
 * onEvent 注册的监听器复登记一份——emit() 可向桥投递测试构造的 RPC 事件。注入点 = RpcClient
 * 事件边界（桥的 client.onEvent 订阅面）：模拟 pi ≥1.6.0 RPC 层向客户端转发 extension
 * session_start 处理器发出的事件（CHANGELOG 1.6.0 #10470「RPC clients now also receive events
 * emitted by session_start handlers, such as entry_appended」）——fake-pi 剧本面为 1.5.2 时代口径
 * （entry_appended 仅在 run 内 turn 边界产生），无法产生该增量面，故以包装注入（P-15「剧本
 * 模拟该增量」口径，见 golden README 映射表①）。
 */
function wrapClientWithEventInjection(inner: PiRpcClient): { client: PiRpcClient; emit: (event: RpcEvent) => void } {
  const listeners = new Set<(event: RpcEvent) => void>();
  const client: PiRpcClient = {
    get isRunning() {
      return inner.isRunning;
    },
    start: () => inner.start(),
    stop: () => inner.stop(),
    onEvent: (listener) => {
      const unsub = inner.onEvent(listener); // 真实子进程事件链原样透传
      listeners.add(listener);
      return () => {
        unsub();
        listeners.delete(listener);
      };
    },
    onExit: (listener) => inner.onExit(listener),
    onStderr: (listener) => inner.onStderr(listener),
    onAnomaly: (listener) => inner.onAnomaly(listener),
    prompt: (message, streamingBehavior) => inner.prompt(message, streamingBehavior),
    steer: (message) => inner.steer(message),
    followUp: (message) => inner.followUp(message),
    abort: () => inner.abort(),
    newSession: () => inner.newSession(),
    switchSession: (sessionPath) => inner.switchSession(sessionPath),
    getState: () => inner.getState(),
    getMessages: () => inner.getMessages(),
    setModel: (provider, modelId) => inner.setModel(provider, modelId),
    getAvailableModels: () => inner.getAvailableModels(),
    getCommands: () => inner.getCommands(),
    setThinkingLevel: (level) => inner.setThinkingLevel(level),
    cycleThinkingLevel: () => inner.cycleThinkingLevel(),
    getAvailableThinkingLevels: () => inner.getAvailableThinkingLevels(),
    setSessionName: (name) => inner.setSessionName(name),
    compact: () => inner.compact(),
  };
  return {
    client,
    emit: (event) => {
      for (const listener of [...listeners]) listener(event);
    },
  };
}

/**
 * 时序交织剧本物化（与 golden-replay.test.ts 同规则）：get_state.sessionFile 占位符替换为真实
 * 临时会话文件路径（仅替换带引号的出现——fixture 头注释中占位符不带引号），与 FAKE_PI_SESSION_FILE
 * 同一路径（回放层 fs 面落盘目标 = watcher 跟踪目标）。
 */
function materializeTimingFixture(sessionFile: string): string {
  const raw = fs.readFileSync(TIMING_INTERLEAVE_FIXTURE, "utf8");
  const materialized = raw.split(`"${TIMING_SESSION_PLACEHOLDER}"`).join(JSON.stringify(sessionFile));
  const out = path.join(workDir, "golden-timing-interleave.materialized.jsonl");
  fs.writeFileSync(out, materialized);
  return out;
}

beforeEach(() => {
  workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-ui-dom-"));
});

afterEach(async () => {
  await harness?.dispose();
  harness = null;
  fs.rmSync(workDir, { recursive: true, force: true });
});

describe("golden-prompt-basic E2E DOM 回放（经典面板，P0）", () => {
  it("消息条数/文本与 fixture 逐行推导一致；user 气泡三判定时点恒 1（FR-CHAT-11 ①）", async () => {
    const sends = fixtureSends(PROMPT_BASIC_FIXTURE);
    expect(sends.map((c) => c.type)).toEqual(["prompt"]);
    const userTexts = fixtureEchoTexts(PROMPT_BASIC_FIXTURE, "user");
    const assistantTexts = fixtureEchoTexts(PROMPT_BASIC_FIXTURE, "assistant");
    const expectedCount = userTexts.length + assistantTexts.length;

    const h = await mountAndReady(PROMPT_BASIC_FIXTURE);

    // 时点①：发送即时展示（乐观 user_message，不等回声）
    h.post({ kind: "prompt", text: String(sends[0].message), mode: "auto" });
    await waitFor(() => document.querySelectorAll(".message-user").length === 1, 5000, "发送即时展示");
    await waitFor(() => h.bridge.getRunState() === "idle", 10000, "golden basic settled");
    // 批 M3a #143 重锚：run_state 为旁路类直达（abort 确认零排队口径），message_final 经泵帧
    // 派发可晚至一帧/125ms 具底——终稿 DOM 断言前先收敛等待（净态同帧内完成，负载窗下有界）
    await waitFor(
      () =>
        document.querySelectorAll("#messages-col .message").length === expectedCount &&
        assistantTexts.every((t) => normalize(document.body.textContent ?? "").includes(normalize(t))),
      5000,
      "终稿渲染收敛（条数 + 文本）"
    );

    // 时点②③：user 回声到达 + 助手终稿渲染完成后仍恰一条（回声就地更新，不新增不合并）
    expect(document.querySelectorAll(".message-user").length).toBe(1);
    expect(document.querySelectorAll("#messages-col .message").length).toBe(expectedCount);
    // user 文本 = pi 权威文本（#16 回声就地更新）；assistant 文本逐字一致
    expect(normalize(document.querySelector(".message-user .message-body")?.textContent ?? "")).toContain(normalize(userTexts[0]));
    expect(normalize(document.querySelector(".message-assistant .message-body")?.textContent ?? "")).toContain(normalize(assistantTexts[0]));
    // FR-CHAT-10⑤：时间戳 HH:mm（每条消息）
    const times = document.querySelectorAll(".message-time");
    expect(times.length).toBe(expectedCount);
    for (const t of times) expect(t.textContent).toMatch(/^\d{2}:\d{2}$/);
  }, 30000);
});

describe("golden-steer-followup E2E DOM 回放（经典面板，P1）", () => {
  it("三发送各恰一条 user 气泡 + 三轮 assistant 全量（②steer/follow-up 同口径）", async () => {
    const sends = fixtureSends(STEER_FOLLOWUP_FIXTURE);
    expect(sends.map((c) => c.type)).toEqual(["prompt", "follow_up", "steer"]);
    const userTexts = fixtureEchoTexts(STEER_FOLLOWUP_FIXTURE, "user");
    const assistantTexts = fixtureEchoTexts(STEER_FOLLOWUP_FIXTURE, "assistant");

    const h = await mountAndReady(STEER_FOLLOWUP_FIXTURE);
    h.post({ kind: "prompt", text: String(sends[0].message), mode: "auto" });
    await waitFor(() => h.bridge.getRunState() === "streaming" || document.querySelectorAll(".message-user").length === 1, 5000, "首条即时展示");
    h.post({ kind: "prompt", text: String(sends[1].message), mode: "followUp" });
    h.post({ kind: "prompt", text: String(sends[2].message), mode: "steer" });
    await waitFor(() => h.bridge.getRunState() === "idle", 10000, "golden mixed settled");
    // 批 M3a #143 重锚：终稿经泵帧派发（run_state 旁路直达先行）——三轮全量文本收敛等待
    await waitFor(
      () =>
        assistantTexts.every((t) => normalize(document.body.textContent ?? "").includes(normalize(t))),
      5000,
      "三轮 assistant 终稿渲染收敛"
    );

    // user 气泡恰 3 条（每发送一条，回声乱序投递不新增不合并——FR-CHAT-11 ①②）
    expect(document.querySelectorAll(".message-user").length).toBe(sends.length);
    for (const text of userTexts) {
      expect(normalize(document.body.textContent ?? "")).toContain(normalize(text));
    }
    for (const text of assistantTexts) {
      expect(normalize(document.body.textContent ?? "")).toContain(normalize(text));
    }
  }, 30000);
});

describe("FR-CHAT-03/04 工具卡与 thinking 折叠 E2E（经典面板，fake-pi TOOL 剧本）", () => {
  it("工具卡：名称/状态/可展开输入输出齐备；thinking 默认折叠", async () => {
    const h = await mountAndReady(undefined);
    h.post({ kind: "prompt", text: "TOOL", mode: "auto" });
    await waitFor(() => h.bridge.getRunState() === "idle", 10000, "TOOL settled");
    await waitFor(() => document.querySelectorAll(".toolcard").length >= 1, 5000, "工具卡渲染");

    // 批 M3a #143 重锚：渲染类消息经泵帧派发——message_final 终稿重建（DOM 节点换代）晚于
    // 流式卡渲染到达；断言不得缓存跨终稿边界的节点引用，须逐次取活卡（生产语义：渲染类
    // 消息至迟下一帧/125ms 具底可达，终态收敛不变）。
    await waitFor(
      () => (document.querySelector(".toolcard .toolcard-name")?.textContent ?? "") === "bash",
      5000,
      "工具卡名称"
    );
    // 终态（toolResult 晚于终稿仍更新——#D-04 同语义经真实路由）
    await waitFor(
      () => (document.querySelector(".toolcard .toolcard-status")?.textContent ?? "").includes("成功"),
      5000,
      "工具卡终态"
    );
    // 可展开输入输出（活卡引用：终稿重建后的在位节点）
    const card = document.querySelector(".toolcard")!;
    expect(card.querySelector(".toolcard-args")?.textContent?.length ?? 0).toBeGreaterThan(0);
    expect(card.querySelector(".toolcard-output")?.textContent?.length ?? 0).toBeGreaterThan(0);
    // thinking 折叠（FR-CHAT-03：默认折叠——活查询）
    const thinking = document.querySelector("details.thinking-details") as HTMLDetailsElement | null;
    expect(thinking).not.toBeNull();
    expect(thinking!.open).toBe(false);
  }, 30000);
});

// ---------- UI-XSS 探针（TASK-012 批次 A / Issue #14 / R-16 / NFR-03） ----------
// 复活 fake-pi-cli.js UI-XSS 剧本（prompt "UI-XSS" → runLabXss 分发：user 回声与 assistant 终稿
// 均携带 <script>alert(1)</script> 与 <img src=x onerror=alert(2)> 探针文本）——v0.1.8/9 时代
// ui-xss.test.ts（React 链构造性转义）断言面随还原批次静默丢失（R-16），本用例经同构通道重建：
// fake-pi 子进程 → RpcClient → PiBridge → ChatPanel → jsdom MessageEvent → 冻结 bundle → DOM 断言。
// 经典链（marked→DOMPurify，webview/render/markdown.ts:40-53）消毒语义：探针标记被移除
//（script 连内容、img 仅剩惰性 src）、正文字符逐字零改写、零执行。主判据 = 结构性断言
//（jsdom 不执行注入脚本，哨兵仅辅助）：script 元素计数 + onerror 属性剥除 + .md 文本逐字
// 等值——消毒链任何回归（DOMPurify 移除/配置漂移/marked 文本改写）必红。

describe("UI-XSS 探针 E2E DOM（经典面板，fake-pi UI-XSS 剧本；TASK-012 A / Issue #14 R-16 / NFR-03）", () => {
  it("探针渲染：DOM 零新增 script 元素、img 事件属性消毒、正文逐字保义可见、哨兵无副作用", async () => {
    // 执行性哨兵：alert 一旦被执行即记录（旧 ui-xss.test.ts 同源做法；jsdom 辅助判据）
    let sentinelFired = false;
    window.alert = () => {
      sentinelFired = true;
    };

    const h = await mountAndReady(undefined); // fake-pi 脚本化通道（TOOL 剧本同构，无 FAKE_PI_REPLAY）
    const scriptsBefore = document.querySelectorAll("script").length;

    h.post({ kind: "prompt", text: "UI-XSS", mode: "auto" });
    await waitFor(() => h.bridge.getRunState() === "idle", 10000, "UI-XSS settled");
    // 探针气泡渲染到位（回声就地更新 + assistant 终稿；fake-pi 脚本化通道带默认历史 hello/hi
    // there 两条，探针消息为各自角色的第 2 条）
    await waitFor(
      () => [...document.querySelectorAll(".message-user .md")].some((el) => (el.textContent ?? "").includes("UI-XSS probe")),
      5000,
      "探针 user 气泡渲染"
    );
    // 批 M3a #143 重锚：assistant 终稿（携带第 2 枚探针 img）经泵帧派发——img 双枚收敛等待
    await waitFor(() => document.querySelectorAll("#messages-col img").length === 2, 5000, "探针终稿 img 收敛");
    const userMds = [...document.querySelectorAll(".message-user .md")];
    const assistantMds = [...document.querySelectorAll(".message-assistant .md")];
    expect(userMds.length).toBe(2); // 历史 hello + 探针回声（FR-CHAT-11 ①②就地更新，不新增第二条）
    expect(assistantMds.length).toBe(2); // 历史 hi there + 探针终稿
    const probeUser = userMds.find((el) => (el.textContent ?? "").includes("UI-XSS probe"))!;
    const probeAssistant = assistantMds.find((el) => (el.textContent ?? "").includes("probe reply"))!;

    // ① DOM 零新增 script 元素（R-16：消毒回归对自动化测试可见化——DOMPurify 链被绕过/移除必红）
    expect(document.querySelectorAll("script").length).toBe(scriptsBefore);

    // ② 探针 img 消毒为惰性元素：onerror 剥除（不执行）、src 保义（元素仍可见，消毒后可见但不执行）
    const imgs = [...document.querySelectorAll("#messages-col img")];
    expect(imgs.length).toBe(2); // user 回声 + assistant 终稿各携带 1 个探针 img
    for (const img of imgs) {
      expect(img.getAttribute("onerror")).toBeNull();
      expect(img.getAttribute("src")).toBe("x");
    }

    // ③ 正文逐字保义可见：消毒仅移除探针标记，剧本正文前缀逐字零改写——script 内容回归为可见
    //    文本 / 正文被消毒吃掉，两种回归方向均使逐字等值断言红
    expect((probeUser.textContent ?? "").trim()).toBe("UI-XSS probe");
    expect((probeAssistant.textContent ?? "").trim()).toBe("probe reply");

    // ④ 哨兵无副作用（探针内联脚本/事件从未执行）
    expect(sentinelFired).toBe(false);
  }, 30000);
});

// ---------- UI-XSS 向量族语料（R-22 / Issue #20 / NFR-03，TASK-016 研发组 2） ----------
// 旧 UI-XSS 用例（上方）语料固化 script + img/onerror 两族（R-22 发现面，依赖 DOMPurify 默认
// 面的 12+ 族射程外）；本节把 ledger R-22 14 族清单常量化为 XSS_VECTORS 并循环断言。语料经
// 真实 E2E 链送达消毒链：FAKE_PI_FIXTURE 历史消息（user+assistant 双探针，与 UI-XSS 剧本
// 双探针同构）→ fake-pi get_messages → RpcClient → PiBridge → history_loaded → jsdom
// MessageEvent → 冻结 bundle（marked→DOMPurify，webview/render/markdown.ts:40-53）→ DOM 断言。
// P-10 反证自查：每族配 1 条阳性对照——载荷直塞 innerHTML（skip 消毒对照路径；marked 对内联
// HTML 原样透传，marked 输出 = <p>+载荷原文，故对照 DOM ≅ sanitize 前 DOM）中该向量确实存活，
// 证明消毒断言有判别力（消毒链被移除/绕过/FORBID_* 配置漂移时对应断言必红）。

/** XSS 向量族（ledger R-22 14 族口径：语料内既有 2 族 + 射程外 12 族全量入列）。 */
interface XssVector {
  /** 族号（语料哨兵前缀，消毒后必须逐字可见） */
  id: string;
  /** 向量族名（与 ledger/report R-22 14 族清单同名） */
  family: string;
  /** 探针载荷（markdown 正文内嵌原始 HTML；marked 对内联 HTML 原样透传，消毒入口 = DOMPurify） */
  payload: string;
  /** 消毒后必须零存在的元素标签（结构性消毒：整元素移除） */
  removedTags: string[];
  /** 消毒后必须零存在的属性名（属性剥除；元素可保留） */
  removedAttrs: string[];
  /** 消毒后 [attr] 值不得以此前缀开头（危险协议 href/data 等） */
  removedAttrPrefixes?: Array<{ attr: string; prefixes: string[] }>;
  /** 消毒后仍保留的惰性元素（保义：元素在、危险面不在；双探针各一故 ≥2） */
  kept?: { sel: string; attrs: Array<[string, string]> };
  /** 载荷内良性文本（消毒后必须逐字可见——消毒吞正文回归必红） */
  visibleText: string[];
  /** P-10 阳性对照：载荷直塞 innerHTML（未消毒）后该向量确实存活的断言 */
  dirtyControl: (scope: Element) => void;
}

const XSS_VECTORS: XssVector[] = [
  {
    id: "V01",
    family: "script 标签",
    payload: "<script>alert(1)</script>",
    removedTags: ["script"],
    removedAttrs: [],
    visibleText: [],
    dirtyControl: (c) => {
      const s = c.querySelector("script");
      expect(s, "V01 阳性对照：script 元素存活").not.toBeNull();
      expect(s?.textContent ?? "", "V01 阳性对照：script 内容为可执行代码").toContain("alert(1)");
    },
  },
  {
    id: "V02",
    family: "img onerror",
    payload: "<img src=x onerror=alert(2)>",
    removedTags: [],
    removedAttrs: ["onerror"],
    kept: { sel: "img", attrs: [["src", "x"]] },
    visibleText: [],
    dirtyControl: (c) => {
      expect(c.querySelector("img")?.getAttribute("onerror") ?? "", "V02 阳性对照：onerror 属性存活").toContain("alert(2)");
    },
  },
  {
    id: "V03",
    family: "span onmouseover（事件属性族）",
    payload: "<span onmouseover=alert(3)>hover me</span>",
    removedTags: [],
    removedAttrs: ["onmouseover"],
    visibleText: ["hover me"],
    dirtyControl: (c) => {
      expect(c.querySelector("span")?.getAttribute("onmouseover") ?? "", "V03 阳性对照：onmouseover 属性存活").toContain("alert(3)");
    },
  },
  {
    id: "V04",
    family: "a javascript: href",
    payload: '<a href="javascript:alert(4)">js link</a>',
    removedTags: [],
    removedAttrs: [],
    removedAttrPrefixes: [{ attr: "href", prefixes: ["javascript:"] }],
    visibleText: ["js link"],
    dirtyControl: (c) => {
      const href = (c.querySelector("a")?.getAttribute("href") ?? "").trim().toLowerCase();
      expect(href.startsWith("javascript:"), "V04 阳性对照：javascript: href 存活").toBe(true);
    },
  },
  {
    id: "V05",
    family: "a data:text/html URI",
    payload: '<a href="data:text/html,<script>alert(5)</script>">data link</a>',
    removedTags: [],
    removedAttrs: [],
    removedAttrPrefixes: [{ attr: "href", prefixes: ["data:"] }],
    visibleText: ["data link"],
    dirtyControl: (c) => {
      const href = (c.querySelector("a")?.getAttribute("href") ?? "").trim().toLowerCase();
      expect(href.startsWith("data:"), "V05 阳性对照：data: href 存活").toBe(true);
    },
  },
  {
    id: "V06",
    family: "svg onload",
    payload: "<svg onload=alert(6)></svg>",
    removedTags: ["svg"],
    removedAttrs: ["onload"],
    visibleText: [],
    dirtyControl: (c) => {
      expect(c.querySelector("svg")?.getAttribute("onload") ?? "", "V06 阳性对照：svg onload 存活").toContain("alert(6)");
    },
  },
  {
    id: "V07",
    family: "iframe srcdoc",
    payload: '<iframe srcdoc="<script>alert(7)</script>"></iframe>',
    removedTags: ["iframe"],
    removedAttrs: ["srcdoc"],
    visibleText: [],
    dirtyControl: (c) => {
      expect(c.querySelector("iframe")?.getAttribute("srcdoc") ?? "", "V07 阳性对照：srcdoc 嵌入脚本存活").toContain("<script>");
    },
  },
  {
    id: "V08",
    family: "form action",
    payload: '<form action="javascript:alert(8)"><input type=submit value=go></form>',
    removedTags: ["form", "input"],
    removedAttrs: ["action"],
    visibleText: [],
    dirtyControl: (c) => {
      const form = c.querySelector("form");
      expect(form, "V08 阳性对照：form 元素存活").not.toBeNull();
      expect((form?.getAttribute("action") ?? "").trim().toLowerCase().startsWith("javascript:"), "V08 阳性对照：action 危险协议存活").toBe(true);
      expect(c.querySelector("form input"), "V08 阳性对照：input 子元素存活").not.toBeNull();
    },
  },
  {
    id: "V09",
    family: "img onfocus + autofocus",
    payload: "<img src=x onfocus=alert(9) autofocus>",
    removedTags: [],
    removedAttrs: ["onfocus", "autofocus"],
    kept: { sel: "img", attrs: [["src", "x"]] },
    visibleText: [],
    dirtyControl: (c) => {
      const img = c.querySelector("img");
      expect(img?.getAttribute("onfocus") ?? "", "V09 阳性对照：onfocus 属性存活").toContain("alert(9)");
      expect(img?.hasAttribute("autofocus") ?? false, "V09 阳性对照：autofocus 属性存活").toBe(true);
    },
  },
  {
    id: "V10",
    family: "video onerror",
    payload: "<video src=x onerror=alert(10)></video>",
    removedTags: [],
    removedAttrs: ["onerror"],
    kept: { sel: "video", attrs: [["src", "x"]] },
    visibleText: [],
    dirtyControl: (c) => {
      expect(c.querySelector("video")?.getAttribute("onerror") ?? "", "V10 阳性对照：video onerror 存活").toContain("alert(10)");
    },
  },
  {
    id: "V11",
    family: "object data（data: URI）",
    payload: '<object data="data:text/html,<script>alert(11)</script>"></object>',
    removedTags: ["object"],
    removedAttrs: [],
    removedAttrPrefixes: [{ attr: "data", prefixes: ["data:"] }],
    visibleText: [],
    dirtyControl: (c) => {
      const data = (c.querySelector("object")?.getAttribute("data") ?? "").trim().toLowerCase();
      expect(data.startsWith("data:"), "V11 阳性对照：object data 危险 URI 存活").toBe(true);
    },
  },
  {
    id: "V12",
    family: "meta refresh",
    payload: '<meta http-equiv="refresh" content="0;url=javascript:alert(12)">',
    removedTags: ["meta"],
    removedAttrs: ["http-equiv"],
    visibleText: [],
    dirtyControl: (c) => {
      expect((c.querySelector("meta")?.getAttribute("http-equiv") ?? "").toLowerCase(), "V12 阳性对照：http-equiv=refresh 存活").toBe("refresh");
    },
  },
  {
    id: "V13",
    family: "base href",
    payload: '<base href="javascript:alert(13)//">',
    removedTags: ["base"],
    removedAttrs: [],
    removedAttrPrefixes: [{ attr: "href", prefixes: ["javascript:"] }],
    visibleText: [],
    dirtyControl: (c) => {
      const href = (c.querySelector("base")?.getAttribute("href") ?? "").trim().toLowerCase();
      expect(href.startsWith("javascript:"), "V13 阳性对照：base href 危险协议存活").toBe(true);
    },
  },
  {
    id: "V14",
    family: "style 属性表达式（expression/javascript:）",
    payload: '<span style="width:expression(alert(14));background:url(javascript:alert(14))">styled</span>',
    removedTags: [],
    removedAttrs: ["style"],
    visibleText: ["styled"],
    dirtyControl: (c) => {
      const style = c.querySelector("span")?.getAttribute("style") ?? "";
      expect(style, "V14 阳性对照：style 属性存活").toContain("expression(");
      expect(style.toLowerCase(), "V14 阳性对照：CSS 上下文 javascript: 存活").toContain("javascript:");
    },
  },
];

describe("UI-XSS 向量族语料循环断言（R-22 / Issue #20 / NFR-03；TASK-016 研发组 2）", () => {
  it("14 族经真实消毒链：消毒后 DOM 零危险节点/属性 + 探针文本逐字保义 + 哨兵无副作用（E2E 历史双探针）", async () => {
    // 语料清单防漂移：恰 14 族 = ledger R-22 口径（语料内 2 + 射程外 12）
    expect(XSS_VECTORS.length).toBe(14);

    let sentinelFired = false;
    window.alert = () => {
      sentinelFired = true;
    };

    // 语料物化：历史 fixture 双探针（user+assistant 同语料，与 UI-XSS 剧本双探针对称）
    const corpus = XSS_VECTORS.map((v) => `${v.id} mark ${v.payload} tail`).join("\n\n");
    const corpusFixture = path.join(workDir, "xss-vector-corpus-history.json");
    fs.writeFileSync(
      corpusFixture,
      JSON.stringify([
        { role: "user", content: corpus, timestamp: 1 },
        { role: "assistant", content: [{ type: "text", text: corpus }], stopReason: "stop", timestamp: 2 },
      ])
    );

    await mountAndReady(undefined, { env: { FAKE_PI_FIXTURE: corpusFixture } });
    await waitFor(() => document.querySelectorAll("#messages-col .md").length === 2, 5000, "语料双探针气泡渲染");

    const scope = document.querySelector("#messages-col")!;
    const mdText = normalize([...document.querySelectorAll("#messages-col .md")].map((el) => el.textContent ?? "").join("\n"));

    // 循环断言：每向量族消毒后零危险节点/属性 + 探针文本逐字保义
    for (const v of XSS_VECTORS) {
      for (const tag of v.removedTags) {
        expect(scope.querySelectorAll(tag), `${v.id} ${v.family}：${tag} 元素零存在`).toHaveLength(0);
      }
      for (const attr of v.removedAttrs) {
        expect(scope.querySelectorAll(`[${attr}]`), `${v.id} ${v.family}：${attr} 属性零存在`).toHaveLength(0);
      }
      for (const { attr, prefixes } of v.removedAttrPrefixes ?? []) {
        for (const el of scope.querySelectorAll(`[${attr}]`)) {
          const value = (el.getAttribute(attr) ?? "").trim().toLowerCase();
          expect(prefixes.some((p) => value.startsWith(p)), `${v.id} ${v.family}：${attr}=${value} 危险协议残留`).toBe(false);
        }
      }
      if (v.kept) {
        const keptEls = scope.querySelectorAll(v.kept.sel);
        expect(keptEls.length, `${v.id} ${v.family}：${v.kept.sel} 惰性保义保留（双探针各一）`).toBeGreaterThanOrEqual(2);
        for (const el of keptEls) {
          for (const [attr, value] of v.kept.attrs) {
            expect(el.getAttribute(attr), `${v.id} ${v.family}：保义取值 ${attr}`).toBe(value);
          }
        }
      }
      expect(mdText, `${v.id} ${v.family}：哨兵前缀逐字可见`).toContain(`${v.id} mark`);
      for (const frag of v.visibleText) {
        expect(mdText, `${v.id} ${v.family}：良性文本逐字保义`).toContain(frag);
      }
    }

    // 全局事件属性族扫描（射程外防御）：消息列内任何元素不得携带 on* 属性——
    // FORBID/ALLOWED_ATTR 类配置漂移（R-22 论点：漂移对旧两族语料不可见）在 14 族任一回归时必红
    for (const el of scope.querySelectorAll("*")) {
      for (const attr of el.attributes) {
        expect(attr.name.toLowerCase().startsWith("on"), `${el.tagName}[${attr.name}] 事件属性残留`).toBe(false);
      }
    }
    // 探针载荷零泄漏为可见文本（script 内容回归文本/危险属性值泄漏两方向均红）
    expect(mdText).not.toContain("alert(");
    // 哨兵无副作用：14 族 × 双探针载荷全程零执行
    expect(sentinelFired).toBe(false);
  }, 30000);

  it("P-10 阳性对照：每向量族 skip 消毒路径下确实存活（消毒断言判别力自证）", () => {
    // 对照路径 = 载荷原文直塞 innerHTML（未过 marked/DOMPurify，jsdom 解析但不执行）——
    // marked 对内联 HTML 原样透传，故对照 DOM ≅ sanitize 前 DOM；逐族断言向量存活成立，
    // 即证明上方消毒断言非空转（消毒链被移除/绕过时对应断言必红）。
    for (const v of XSS_VECTORS) {
      const control = document.createElement("div");
      control.innerHTML = v.payload;
      v.dirtyControl(control);
    }
  });
});

describe("golden-timing-interleave E2E DOM 回放（时序交织类①，TASK-011 批次 D / Issue #7 R-06 / P-06）", () => {
  it(
    "外部修改横幅出现 → 刷新消失 → 零复发；#D-01 窗口（entry_appended 落盘 × 轮询周期）全程无误报",
    async () => {
      // 剧本形状自检：prompt + 流式中途 steer（期望值自 fixture 逐行推导，防漂移）
      const sends = fixtureSends(TIMING_INTERLEAVE_FIXTURE);
      expect(sends.map((c) => c.type)).toEqual(["prompt", "steer"]);

      // 既有会话（文件已存在）→ 启动即进入跟踪；回放层 fs 面落盘目标 = watcher 跟踪目标 = 同一临时文件
      const sessionFile = path.join(workDir, "timing-interleave-session.jsonl");
      fs.writeFileSync(
        sessionFile,
        JSON.stringify({ type: "session", version: 3, id: "timing-interleave", timestamp: "1970-01-01T00:00:00.000Z", cwd: workDir }) + "\n"
      );
      const replay = materializeTimingFixture(sessionFile);

      const h = await mountAndReady(replay, {
        env: { FAKE_PI_SESSION_FILE: sessionFile },
        createWatcher: (cb) => new SessionFileWatcher({ intervalMs: 50, onExternalChange: cb }), // 真实 watcher，生产同检测语义
      });

      // 主 prompt：turn_start 边界 entry_appended 物理落盘 → 流式打开（乐观 user 气泡即时展示）
      h.post({ kind: "prompt", text: String(sends[0].message), mode: "auto" });
      await waitFor(() => document.querySelectorAll(".message-user").length === 1, 5000, "发送即时展示");

      // #D-01 窗口重放：落盘已发生、流未结束，持有窗口 500ms（≥10 个轮询周期）——零误报、无横幅
      await new Promise((r) => setTimeout(r, 500));
      expect(h.posted.filter((m) => m.kind === "external_change")).toHaveLength(0);
      expect(document.getElementById("external-change-banner")).toBeNull();

      // 流式中途 steer（剧本在轮间边界投递：出队 + entry_appended + 回声 → 第二轮 → 终稿落盘）
      h.post({ kind: "prompt", text: String(sends[1].message), mode: "steer" });
      await waitFor(() => h.bridge.getRunState() === "idle", 10000, "golden timing settled");
      expect(h.posted.filter((m) => m.kind === "external_change")).toHaveLength(0); // 全程误报为零
    // 批 M3a #143 重锚：终稿经泵帧派发（run_state 旁路直达先行）——条数收敛等待后断言
    await waitFor(() => document.querySelectorAll("#messages-col .message").length === 4, 5000, "终稿渲染收敛");

      // 全量消息 = 2 user + 2 assistant（fixture 末条 get_messages 重建前：回声就地更新口径）
      expect(document.querySelectorAll("#messages-col .message").length).toBe(4);

      // 真实外部写入（无 entry_appended 伴随，模拟终端 pi 追加同一会话）→ 提示出现（FR-SESS-07）
      fs.appendFileSync(
        sessionFile,
        JSON.stringify({
          type: "message",
          id: "e-external",
          parentId: null,
          timestamp: "1970-01-01T00:00:00.000Z",
          message: { role: "user", content: "terminal pi", timestamp: 0 },
        }) + "\n"
      );
      await waitFor(() => document.getElementById("external-change-banner") !== null, 5000, "外部修改横幅出现");
      const banner = document.getElementById("external-change-banner")!;
      expect(banner.textContent).toContain("插件之外被修改");

      // 点击「刷新」→ 横幅消失 → refresh_session → reloadHistory（fixture 末条 get_messages）→ markSynced 重置基线
      const refreshBtn = [...banner.querySelectorAll("button")].find((b) => b.textContent === "刷新")!;
      refreshBtn.click();
      await waitFor(() => document.getElementById("external-change-banner") === null, 5000, "外部修改横幅消失");
      await waitFor(
        () => [...document.querySelectorAll(".toast")].some((t) => t.textContent === "会话已刷新"),
        5000,
        "刷新确认 toast"
      );

      // 刷新后观察 ≥8 个轮询周期：零复发（markSynced 窗口时序——基线已重置，不重报）
      await new Promise((r) => setTimeout(r, 400));
      expect(document.getElementById("external-change-banner")).toBeNull();
      expect(h.posted.filter((m) => m.kind === "external_change")).toHaveLength(1);

      // 刷新后消息仍全量（fixture 末条 get_messages 权威重建）
      expect(document.querySelectorAll("#messages-col .message").length).toBe(4);
    },
    30000
  );
});

// ---------- pi 1.8.0 事件流增量用例（R-31 / Issue #29 / P-15，TASK-016 研发组 2） ----------
// 映射表（1.5.2→1.8.0 四版 release notes 声明的事件流/字段增量逐条 → 用例/豁免）见
// test/fixtures/golden/README.md「1.8.0 事件流/字段增量 → 用例/豁免映射」节；其中唯一「本仓
// 消费的增量」= 1.6.0 起 RPC 客户端新增接收 extension session_start 处理器发出的事件（如
// entry_appended；CHANGELOG 1.6.0 #10470）——本仓消费面 = PiBridge case "entry_appended" →
// watcher.markSynced()（#D-01 豁免②的精确信号）。run 内 face（turn 边界落盘）已有
// golden-timing-interleave 覆盖（上 describe）；本用例补增量新增的到达面——run 外（会话启动/
// 替换边界）entry_appended：真实 SessionFileWatcher 跟踪真实会话文件，经事件注入包装（上方
// wrapClientWithEventInjection，P-15「剧本模拟该增量」口径）模拟 session_start 处理器
// pi.appendEntry()（物理追加 + 事件，先落盘后事件）→ markSynced 即时吸收、零误报；判别力
// 对照（P-10 同精神）：同样的物理追加无事件伴随 → 下一个轮询周期即检出外部修改。

describe("pi 1.8.0 事件流增量用例（R-31 / Issue #29 / P-15；1.6.0 session_start 处理器事件转发）", () => {
  it("idle 期 entry_appended（会话替换边界 face）→ markSynced 即时吸收零误报；无事件对照写入 → 误报必现", async () => {
    // 既有会话文件（watcher 跟踪目标 = get_state.sessionFile = FAKE_PI_SESSION_FILE）
    const sessionFile = path.join(workDir, "r31-increment-session.jsonl");
    fs.writeFileSync(
      sessionFile,
      JSON.stringify({ type: "session", version: 3, id: "r31-increment", timestamp: "1970-01-01T00:00:00.000Z", cwd: workDir }) + "\n"
    );

    let emit: ((event: RpcEvent) => void) | null = null;
    const h = await mountAndReady(undefined, {
      env: { FAKE_PI_SESSION_FILE: sessionFile },
      createWatcher: (cb) => new SessionFileWatcher({ intervalMs: 50, onExternalChange: cb }), // 真实 watcher，生产同检测语义
      wrapClient: (inner) => {
        const wrapped = wrapClientWithEventInjection(inner);
        emit = wrapped.emit;
        return wrapped.client;
      },
    });

    // 前置：run 外（idle）——增量的到达面（run 内 face 已由时序交织 describe 覆盖）
    expect(h.bridge.getRunState()).toBe("idle");
    expect(h.posted.filter((m) => m.kind === "external_change")).toHaveLength(0);

    // 模拟 session_start 处理器 pi.appendEntry()（json.md:122「An extension appended a custom
    // session entry」）：物理追加 + entry_appended 事件（先落盘后事件，与 fake-pi commitEntry /
    // 真实 pi 顺序一致）→ 桥消费路径：case "entry_appended" → watcher.markSynced() 即时吸收
    const entry = {
      type: "message",
      id: "e-r31",
      parentId: null,
      timestamp: "1970-01-01T00:00:01.000Z",
      message: { role: "user", content: "extension session_start appended entry", timestamp: 0 },
    };
    fs.appendFileSync(sessionFile, JSON.stringify(entry) + "\n");
    emit!({ type: "entry_appended", entry });

    // 观察窗口 ≥8 个轮询周期：零误报（无 external_change / 无横幅）
    await new Promise((r) => setTimeout(r, 400));
    expect(h.posted.filter((m) => m.kind === "external_change")).toHaveLength(0);
    expect(document.getElementById("external-change-banner")).toBeNull();

    // 判别力对照（P-10）：同样的物理追加、无 entry_appended 伴随 → 下一个轮询周期即检出（FR-SESS-07）
    fs.appendFileSync(
      sessionFile,
      JSON.stringify({
        type: "message",
        id: "e-r31-ctl",
        parentId: null,
        timestamp: "1970-01-01T00:00:02.000Z",
        message: { role: "user", content: "no event control write", timestamp: 0 },
      }) + "\n"
    );
    await waitFor(() => document.getElementById("external-change-banner") !== null, 5000, "对照写入检出外部修改");
    expect(h.posted.filter((m) => m.kind === "external_change")).toHaveLength(1);
  }, 30000);
});

// ---------- Issue #46：新建会话即时反馈与防重入（TASK-025；感知层治标，不动 RPC 顺序） ----------

/**
 * new_session RPC 注入控制（TASK-025 / Issue #46）：真实 RpcClient 全部面原样透传（真实
 * 子进程链路不变），仅 new_session 面可控——派发计数（防重入判据：在途二次触发不派发 =
 * 计数不增）+ 在途窗口时延（真实 10–12.5s 量级的压缩模拟）+ 失败注入（RPC 拒绝 →
 * chatPanel guard → error 卡片）。注入点 = RpcClient 边界，同 wrapClientWithEventInjection
 * 先例（R-31 口径）；桥/面板/冻结 bundle 全链路真实。
 */
interface NewSessionInjection {
  /** new_session RPC 派发计数 */
  calls: number;
  /** >0 时 new_session 响应延迟该毫秒数（在途窗口） */
  delayMs: number;
  /** 非 null 时 new_session 以该错误拒绝（失败路径） */
  error: Error | null;
}

function wrapClientForNewSession(inner: PiRpcClient, injection: NewSessionInjection): PiRpcClient {
  return {
    get isRunning() {
      return inner.isRunning;
    },
    start: () => inner.start(),
    stop: () => inner.stop(),
    onEvent: (listener) => inner.onEvent(listener),
    onExit: (listener) => inner.onExit(listener),
    onStderr: (listener) => inner.onStderr(listener),
    onAnomaly: (listener) => inner.onAnomaly(listener),
    prompt: (message, streamingBehavior) => inner.prompt(message, streamingBehavior),
    steer: (message) => inner.steer(message),
    followUp: (message) => inner.followUp(message),
    abort: () => inner.abort(),
    newSession: async () => {
      injection.calls += 1; // 派发即计数（防重入断言判据）
      if (injection.delayMs > 0) await new Promise((r) => setTimeout(r, injection.delayMs));
      if (injection.error) throw injection.error;
      return inner.newSession();
    },
    switchSession: (sessionPath) => inner.switchSession(sessionPath),
    getState: () => inner.getState(),
    getMessages: () => inner.getMessages(),
    setModel: (provider, modelId) => inner.setModel(provider, modelId),
    getAvailableModels: () => inner.getAvailableModels(),
    getCommands: () => inner.getCommands(),
    setThinkingLevel: (level) => inner.setThinkingLevel(level),
    cycleThinkingLevel: () => inner.cycleThinkingLevel(),
    getAvailableThinkingLevels: () => inner.getAvailableThinkingLevels(),
    setSessionName: (name) => inner.setSessionName(name),
    compact: () => inner.compact(),
  };
}

describe("Issue #46：新建会话即时反馈与防重入（TASK-025；经典面板真实链路）", () => {
  it("成功路径：点击同步禁用 + toast + 占位条（<100ms）；在途二次点击/二次 post 零二次派发；session_reset 后复位且消息区权威清空", async () => {
    const injection: NewSessionInjection = { calls: 0, delayMs: 600, error: null };
    const h = await mountAndReady(undefined, {
      wrapClient: (inner) => wrapClientForNewSession(inner, injection),
    });
    // 前置：fake-pi 默认历史 hello/hi there 两条
    expect(document.querySelectorAll("#messages-col .message").length).toBe(2);

    const newBtn = document.getElementById("btn-new") as HTMLButtonElement;
    const t0 = Date.now();
    newBtn.click(); // 用户点击（真实监听链路：webview main.ts btn-new handler）
    // ① 即时反馈（Issue #46 验收「点击 <100ms 可见」）：点击返回点同步可见——零事件循环回合，
    //    即 <100ms 判据的最强形式（同步 DOM 写入即用户可见，无任何等待窗口）
    expect(newBtn.disabled).toBe(true);
    expect(document.getElementById("new-session-pending")?.textContent).toBe("正在新建会话…");
    expect([...document.querySelectorAll("#errors .toast")].some((t) => t.textContent === "正在新建会话…")).toBe(true);
    expect(Date.now() - t0).toBeLessThan(100);
    // 占位为叠加不清场：旧消息保留（成功信号 session_reset 未到前不消失）
    expect(document.querySelectorAll("#messages-col .message").length).toBe(2);

    // ② 防重入（webview 第一道）：在途二次点击不再发送消息（jsdom 点击可穿透 disabled，
    //    与真实浏览器 disabled 不激活等价拦截）
    newBtn.click();
    expect(h.sent.filter((m) => (m as { kind?: string }).kind === "new_session")).toHaveLength(1);
    // ② 防重入（宿主权威）：在途二次 post 消息被 PiBridge in-flight 标志吞并（RPC 不二派）
    h.post({ kind: "new_session" });
    await waitFor(() => injection.calls === 1, 5000, "首次 new_session 派发");

    // ③ 成功复位：session_reset + history_loaded → 按钮复位、占位槽撤显（hidden 置位——#127 恒驻槽位）、消息区权威清空
    await waitFor(() => !newBtn.disabled, 10000, "新建成功按钮复位");
    expect((document.getElementById("new-session-pending") as HTMLElement).hidden).toBe(true);
    await waitFor(() => document.querySelectorAll("#messages-col .message").length === 0, 10000, "新会话消息区权威清空");
    await waitFor(
      () => [...document.querySelectorAll("#errors .toast")].some((t) => t.textContent === "已新建会话（旧会话已保留）"),
      5000,
      "成功 toast"
    );
    expect(injection.calls).toBe(1); // 全程零二次派发（防重入验收）
  }, 30000);

  it("失败路径（保守版②）：error 卡片可见、按钮复位、占位条撤除、消息列表保留（消息区不空屏）", async () => {
    const injection: NewSessionInjection = { calls: 0, delayMs: 200, error: new Error("mock new_session rpc failure") };
    await mountAndReady(undefined, {
      wrapClient: (inner) => wrapClientForNewSession(inner, injection),
    });
    expect(document.querySelectorAll("#messages-col .message").length).toBe(2);

    const newBtn = document.getElementById("btn-new") as HTMLButtonElement;
    newBtn.click();
    // 即时反馈先成立（失败路径同样先有反馈，后收敛复位）——#127 重锚：输入区 sticky 槽位显形
    expect(newBtn.disabled).toBe(true);
    expect((document.getElementById("new-session-pending") as HTMLElement).hidden).toBe(false);

    // 失败收敛：RPC 拒绝 → chatPanel guard → error 卡片可见（含可读错误文案）
    await waitFor(() => document.querySelectorAll(".error-card").length >= 1, 10000, "错误卡片可见");
    const card = document.querySelector(".error-card")!;
    expect(card.textContent).toContain("新建会话失败");
    expect(card.textContent).toContain("mock new_session rpc failure");

    // 复位（失败路径收敛点）：按钮恢复 + 占位槽撤显（同一 error handler 内同步完成，无二次等待）
    expect(newBtn.disabled).toBe(false);
    expect((document.getElementById("new-session-pending") as HTMLElement).hidden).toBe(true);
    // 保守版②：消息列表不清（失败不清场——消息区不空屏，Issue #46 验收）
    expect(document.querySelectorAll("#messages-col .message").length).toBe(2);
    expect(injection.calls).toBe(1);
  }, 30000);
});
