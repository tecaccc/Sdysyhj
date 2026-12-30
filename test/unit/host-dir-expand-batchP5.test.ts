// Issue #203（微批快验通道）@ 文件树文件夹引用发送面单测：@dir/ 目录引用发送时
// **原文透传**（零展开——pi 收到原文 token）。#196 批 P5 的宿主展开组帧（方案①）被
// 人类口径修正退役：实测支撑 = pi read 对目录 EISDIR（真进程亲证）→ 模型可自转
// bash ls，路径直发即可闭环，宿主零干预。
// 断言面（Issue #203 正文验收映射）：
//   ① 发送链路：prompt 文本 @dir/ 引用 → sendPrompt 收到**原文** token（FakeRpcClient
//      .prompts 断言缝——含 @dir/ 字面，零展开零吞）；
//   ② 语义边界：普通文件 @a.ts 零干扰；imagePaths 拼接链（Issue #171 既有）与
//      直发透传叠加序；插话（running 态）路径同透传；
//   ③ 退役锄（源码面负锚）：chatPanel 可执行源零 expandDirectoryReferencesInText /
//      DIRECTORY_EXPAND_BINARY_EXTENSIONS / DIRECTORY_EXPAND_MAX_FILE_BYTES /
//      DIRECTORY_REFERENCE_PATTERN 命中——#196 展开面全退役（回退即红）。
// P-10 变异自证红点锚定（/tmp 备份→变异→定向跑→还原，结果留痕
//   docs/tasks/TASK-092-batchP5-brandfix.md §2 与本单 TASK-093-micro203-dirpass.md）：
//   #203 变异「展开复活（透传改回展开）」→ ① 例红。
// 【#203 重锚归因】本文件原锚 #196 展开语义（① 纯函数六例 + ② 展开断言四例）——
//   Issue #203 人类口径最小修正后全部改锚透传语义：纯函数已随实现面退役，① 组
//   退役锄锚（源码零命中）承接死代码零残留判据，② 组断言原文含 @dir/。

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import { PiBridge } from "../../src/bridge/piBridge";
import type { HostToWebview } from "../../src/panel/messages";
import { FakeRpcClient } from "../helpers/fake-rpc-client";
import type { ResolvedRuntime } from "../../src/bridge/rpcTransport";
import type { SdysyhjConfig } from "../../src/util/config";
import { readConfig } from "../../src/util/config";
import * as vscodeStub from "../helpers/vscode-stub";

const runtime: ResolvedRuntime = { source: "bundled", command: "node", baseArgs: ["/tmp/cli.js"], detail: "test" };
const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-dir-expand-"));

const flush = async () => {
  await new Promise((resolve) => setImmediate(resolve));
  await new Promise((resolve) => setTimeout(resolve, 15));
};

// ---------- ③ 退役锄（#196 展开面源码零命中——死代码零残留判据） ----------

/** import.meta.url 字符串归一（fileURLToPath 品牌检查不兼容先例——file-menu 同口径）。 */
function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const rootDir = path.join(fileUrlToDir(import.meta.url), "..", "..");
const readSource = (rel: string): string => fs.readFileSync(path.join(rootDir, rel), "utf8");

describe("Issue #203 ③ 退役锄：#196 宿主展开面全退役（源码零命中——回退即红）", () => {
  it("③-1 chatPanel 源码零展开面：纯函数 + 常量族 + fs 注入面全零命中", () => {
    const src = readSource("src/panel/chatPanel.ts");
    expect(src).not.toContain("expandDirectoryReferencesInText");
    expect(src).not.toContain("DIRECTORY_REFERENCE_PATTERN");
    expect(src).not.toContain("DIRECTORY_EXPAND_BINARY_EXTENSIONS");
    expect(src).not.toContain("DIRECTORY_EXPAND_MAX_FILE_BYTES");
    expect(src).not.toContain("expandDirectoryReferences");
  });

  it("③-2 发送链路直发回归：\"prompt\" 无展开调用（sendPrompt 直传 text）", () => {
    const src = readSource("src/panel/chatPanel.ts");
    // 展开调用退役 + 直传形态在位（锚点：sendPrompt(text) 直发——imagePaths 拼接后零展开）；
    // 【批 P7（#200）重锚】this.bridge.sendPrompt → this.requireBridge()?.sendPrompt
    // （桥池活动指针归一——单实例/池两形态同源直发，零展开语义不变）
    expect(src).toContain("sendPrompt(text, msg.mode)");
    expect(src).not.toContain("await this.bridge.sendPrompt(expanded");
  });
});

// ---------- ② ChatPanel 发送链路（真实临时工作区 + FakeRpcClient 断言缝） ----------

const hostPosts: HostToWebview[] = [];
let hostHandler: ((raw: unknown) => void) | null = null;
let client: FakeRpcClient;
let bridge: PiBridge;
let panel: ChatPanel;

beforeAll(() => {
  (vscodeStub.workspace as { workspaceFolders?: Array<{ uri: { fsPath: string } }> }).workspaceFolders = [
    { uri: { fsPath: workDir } },
  ];
  // 真实目录文件面（若展开复活，这些文件即为展开产物——断言「未出现」即红）
  fs.mkdirSync(path.join(workDir, "src"), { recursive: true });
  fs.mkdirSync(path.join(workDir, "src", "nested"), { recursive: true });
  fs.writeFileSync(path.join(workDir, "src", "main.ts"), "export {};\n");
  fs.writeFileSync(path.join(workDir, "src", "util.ts"), "export const x = 1;\n");
  fs.writeFileSync(path.join(workDir, "src", "logo.png"), Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  fs.writeFileSync(path.join(workDir, "src", "nested", "deep.ts"), "export {};\n");

  client = new FakeRpcClient();
  bridge = new PiBridge({
    cwd: workDir,
    runtime,
    createClient: () => client,
    logger: { info: () => undefined, warn: () => undefined, error: () => undefined, debug: () => undefined },
    tailLines: 200,
    sendMode: "steer",
    createWatcher: () => ({
      track: () => undefined,
      markSynced: () => undefined,
      setSuspended: () => undefined,
      start: () => undefined,
      dispose: () => undefined,
    }),
  });
  panel = new ChatPanel(
    { extensionUri: { fsPath: workDir, path: workDir } } as never,
    bridge,
    { info: () => undefined, warn: () => undefined, error: () => undefined, debug: () => undefined },
    (): SdysyhjConfig => readConfig((key) => undefined),
    workDir,
    false,
    undefined,
    () => null
  );
  const fakeWebview = {
    cspSource: "https://test.vscode-cdn.net",
    asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
    options: {},
    html: "",
    postMessage: (message: unknown): Promise<boolean> => {
      hostPosts.push(structuredClone(message) as HostToWebview);
      return Promise.resolve(true);
    },
    onDidReceiveMessage: (cb: (raw: unknown) => void): { dispose(): void } => {
      hostHandler = cb;
      return { dispose: () => undefined };
    },
  };
  panel.resolveWebviewView({ webview: fakeWebview } as never);
  return bridge.start();
});

afterAll(() => {
  panel.dispose();
  bridge.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

afterEach(() => {
  client.prompts.length = 0;
  client.steers.length = 0;
  client.followUps.length = 0;
});

const dispatch = async (raw: unknown): Promise<void> => {
  hostHandler?.(raw);
  await flush();
};

/** 每轮 prompt 后注入 settled（runState 归 idle——后续 prompt 走正常链路非插话队列）。 */
const settleRun = async (): Promise<void> => {
  client.emit({ type: "agent_settled" });
  await flush();
};

describe("Issue #203 ② 发送链路：@dir/ 引用 → 原文透传（FakeRpcClient 断言缝）", () => {
  it("②-1 @src/ 引用 → sendPrompt 收到原文 token（零展开——含 @dir/ 字面，直属文件名零混入）", async () => {
    await dispatch({ kind: "prompt", text: "帮我审 @src/ ", mode: "auto" });
    await settleRun();
    expect(client.prompts.length).toBeGreaterThanOrEqual(1);
    const last = client.prompts[client.prompts.length - 1];
    // 原文透传：token 原样在位（尾空格经 piBridge sendPrompt trim——既有语义）
    expect(last.message).toBe("帮我审 @src/");
    // 零展开：直属文件名/子目录/二进制排除面全部零混入（展开复活即红）
    expect(last.message).not.toContain("@src/main.ts");
    expect(last.message).not.toContain("@src/util.ts");
    expect(last.message).not.toContain("nested");
    expect(last.message).not.toContain("logo.png");
  });

  it("②-2 普通文件引用零干扰（@src/main.ts 单文件引用原样直达——既有 @file 语义保持）", async () => {
    await dispatch({ kind: "prompt", text: "看 @src/main.ts 细节", mode: "auto" });
    await settleRun();
    const last = client.prompts[client.prompts.length - 1];
    expect(last.message).toBe("看 @src/main.ts 细节"); // 原样直达（零处理——直发语义统一）
  });

  it("②-3 不存在目录引用 → 原样透传（零吞零展开——模型收到原 token 自行兜底）", async () => {
    await dispatch({ kind: "prompt", text: "查 @ghost/ ", mode: "auto" });
    await settleRun();
    const last = client.prompts[client.prompts.length - 1];
    expect(last.message).toBe("查 @ghost/"); // 尾空格 trim（原 token 原样透传零吞）
  });

  it("②-4 imagePaths 拼接链叠加（Issue #171 既有通道 + 透传共存序）", async () => {
    await dispatch({
      kind: "prompt",
      text: "分析 @src/ ",
      mode: "auto",
      imagePaths: ["/tmp/img-a.png"],
    });
    const last = client.prompts[client.prompts.length - 1];
    // 原文 token 原样 + imagePaths 尾拼（case prompt 内序：text 组装 → imagePaths 尾拼 → 直发）
    expect(last.message).toBe("分析 @src/ \n@/tmp/img-a.png"); // trim 后拼接形态（imagePaths 尾拼保持）
  });

  it("②-5 多目录引用并存 → 全部原文透传（@a/ 与 @b/ 序保持零重组）", async () => {
    await settleRun(); // 前例②-4 未 settle（running 态）——归位后走正常链路
    await dispatch({ kind: "prompt", text: "对比 @a/ 和 @b/ 两个目录", mode: "auto" });
    await settleRun();
    const last = client.prompts[client.prompts.length - 1];
    expect(last.message).toBe("对比 @a/ 和 @b/ 两个目录"); // 双 token 原序原位（零重组零展开）
  });

  it("②-6 running 态插话路径同透传（steer 队列收到原文——展开退役不分支路径）", async () => {
    await dispatch({ kind: "prompt", text: "首轮运行中 @src/ 待插话", mode: "auto" });
    // 未 settle：runState 保持 running → 后续 prompt 走插话队列（steer）
    await dispatch({ kind: "prompt", text: "插话 @src/ 补充", mode: "auto" });
    await flush();
    // 直发与插话两路径文本必须都原文透传（展开面退役 = 全路径退役）
    expect(client.steers).toContain("插话 @src/ 补充");
    expect(client.steers.some((t) => t.includes("@src/main.ts"))).toBe(false); // 零展开
    await settleRun();
  });

  it("②-7 webview chip 交互产物直发（@dir/ chip 插入形态 `@src/ ` 发送——语义回归 #196 交互面）", async () => {
    // chip 交互零变化（#196 交互面保持）：Enter 选中目录 → 插入 `@src/ ` 闭合空格形态；
    // 发送该形态 → 原文透传（闭合空格经 trim——交互产物直发闭环）
    await dispatch({ kind: "prompt", text: "看下 @src/ 这个目录", mode: "auto" });
    await settleRun();
    const last = client.prompts[client.prompts.length - 1];
    expect(last.message).toBe("看下 @src/ 这个目录"); // 串中 @dir/ token 原样（零替换）
  });
});
