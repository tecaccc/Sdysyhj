// Issue #196（批 P5 人类反馈②）@ 文件树文件夹选择宿主面单测：@dir/ 目录引用发送时
// 宿主展开为直属文本文件集组帧（方案①——pi RPC 不扩展 @token 亲证在案）。
// 断言面（Issue #196 正文验收 2/3 映射 + 纯函数单测锚定）：
//   ① 纯函数 expandDirectoryReferencesInText：直属一层展开（非递归）+ 二进制排除 +
//      尺寸上限 + 空集/不存在原样保留 + 多引用并存 + 字典序确定性；
//   ② ChatPanel 发送链路：prompt 文本 @dir/ 引用 → 展开后 sendPrompt（FakeRpcClient
//      .prompts 断言缝——真实临时工作区目录文件面）；
//   ③ 语义边界：非引用目录 token（无闭合空格——浏览态）零展开；普通文件 @a.ts 零
//      干扰；imagePaths 拼接链（Issue #171 既有）与目录展开叠加序。
// P-10 变异自证红点锚定（/tmp 备份→变异→定向跑→还原，结果留痕
//   docs/tasks/TASK-092-batchP5-brandfix.md §2）：变异 1「展开退役（原样透传）」→ ①② 红；
//   变异 2「深度改递归」→ ① 递归例红。

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { ChatPanel, expandDirectoryReferencesInText } from "../../src/panel/chatPanel";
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

/** 纯函数目录读取注入缝（in-memory 目录模型——确定性零 fs 依赖）。 */
interface Entry {
  name: string;
  /** 缺省 = true（文件条目简写）；目录条目显式 false。 */
  isFile?: boolean;
  size?: number;
}
const dirModel = (dirs: Record<string, Entry[] | null>): ((dir: string) => ReadonlyArray<Entry> | null) => {
  const read = (dir: string): ReadonlyArray<Entry> | null => {
    const entries = dirs[dir];
    if (entries === undefined || entries === null) return null;
    // 缺省 isFile = true（文件条目简写形态；目录条目显式 isFile: false）
    return entries.map((e) => ({ name: e.name, isFile: e.isFile ?? true, size: e.size ?? 100 }));
  };
  return read;
};

describe("Issue #196 ① 纯函数：目录引用展开（直属一层 + 文本过滤 + 兑底保留）", () => {
  it("①-1 直属一层展开（非递归）：@src/ → 直属文件集引用序列（子目录不展开）", () => {
    const read = dirModel({
      "src/": [
        { name: "b.ts" },
        { name: "a.md" },
        { name: "sub", isFile: false }, // 子目录（一层外——不展开不引用）
      ],
    });
    const out = expandDirectoryReferencesInText("帮我看 @src/ ", read);
    // 字典序确定性（a.md < b.ts）；子目录 sub 不入集（深度 = 一层）
    expect(out).toBe("帮我看 @src/a.md @src/b.ts ");
  });

  it("①-2 二进制排除 + 尺寸上限：图像/压缩/字体成员出列 + 超限跳过", () => {
    const read = dirModel({
      "assets/": [
        { name: "logo.png", size: 1024 }, // 图像二进制 → 排除
        { name: "doc.md", size: 100 }, // 文本 → 收
        { name: "big.txt", size: 600 * 1024 }, // 超过 512KB 上限 → 跳过
        { name: "no-ext", size: 50 }, // 无扩展名未知面 → 按文本收（保守白名单判定）
      ],
    });
    const out = expandDirectoryReferencesInText("@assets/ ", read);
    expect(out).toBe("@assets/doc.md @assets/no-ext ");
  });

  it("①-3 空集/不存在/不可读 → 原样保留 token（零静默丢失——模型可自行浏览）", () => {
    const read = dirModel({ "empty/": [], "gone/": null });
    expect(expandDirectoryReferencesInText("看 @empty/ ", read)).toBe("看 @empty/ ");
    expect(expandDirectoryReferencesInText("看 @gone/ ", read)).toBe("看 @gone/ ");
  });

  it("①-4 全二进制目录 → 空集同兑底（原样保留）", () => {
    const read = dirModel({ "imgs/": [{ name: "a.png" }, { name: "b.jpg" }] });
    expect(expandDirectoryReferencesInText("@imgs/ ", read)).toBe("@imgs/ ");
  });

  it("①-5 多引用并存 + 普通文件引用零干扰 + 非引用目录 token（无闭合空格）零展开", () => {
    const read = dirModel({
      "a/": [{ name: "x.ts" }],
      "b/": [{ name: "y.md" }],
    });
    const out = expandDirectoryReferencesInText("@a/ 和 @b/ 与 @a/x.ts 直达", read);
    expect(out).toBe("@a/x.ts 和 @b/y.md 与 @a/x.ts 直达");
    // 浏览态目录 token（尾 / 后无空格定界——串中非引用形态）不误展开
    const browse = expandDirectoryReferencesInText("@src/pa", read); // @src/pa 无尾 / 定界
    expect(browse).toBe("@src/pa"); // 零展开（非目录引用形态）
  });

  it("①-6 串尾/行首定界（@dir/ 在串尾也命中——选中插入后即发送的常见形态）", () => {
    const read = dirModel({ "src/": [{ name: "main.ts" }] });
    expect(expandDirectoryReferencesInText("@src/", read)).toBe("@src/main.ts ");
    expect(expandDirectoryReferencesInText("前文 @src/", read)).toBe("前文 @src/main.ts ");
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
  // 真实目录文件面（宿主 fs 读取路径——与纯函数 in-memory 面互补）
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
      return { dispose(): void {} };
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

describe("Issue #196 ② 发送链路：@dir/ 引用 → 直属文本文件集组帧（FakeRpcClient 断言缝）", () => {
  it("②-1 @src/ 引用 → sendPrompt 收到展开后的直属文本文件序列（二进制排除 + 一层深度）", async () => {
    await dispatch({ kind: "prompt", text: "帮我审 @src/ ", mode: "auto" });
    await settleRun();
    expect(client.prompts.length).toBeGreaterThanOrEqual(1);
    const last = client.prompts[client.prompts.length - 1];
    // 直属一层：main.ts + util.ts（字典序）；nested/ 子目录不展开（深度一层）；logo.png
    // 二进制排除（「仅收文本可读」保守口径——总调度代答裁决留痕）
    expect(last.message).toBe("帮我审 @src/main.ts @src/util.ts"); // 尾空格经 piBridge sendPrompt trim（既有语义）
    expect(last.message).not.toContain("nested");
    expect(last.message).not.toContain("logo.png");
  });

  it("②-2 普通文件引用零干扰（@a.ts 单文件引用不经目录展开——既有 @file 语义保持）", async () => {
    await dispatch({ kind: "prompt", text: "看 @src/main.ts 细节", mode: "auto" });
    await settleRun();
    const last = client.prompts[client.prompts.length - 1];
    expect(last.message).toBe("看 @src/main.ts 细节"); // 零展开（无尾 / 目录形态）
  });

  it("②-3 不存在目录 → 原样保留（发送链路零吞——模型可见原引用自行兜底）", async () => {
    await dispatch({ kind: "prompt", text: "查 @ghost/ ", mode: "auto" });
    await settleRun();
    const last = client.prompts[client.prompts.length - 1];
    expect(last.message).toBe("查 @ghost/"); // 尾空格 trim（原 token 原样保留零吞）
  });

  it("②-4 imagePaths 拼接链叠加（Issue #171 既有通道 + 目录展开共存序）", async () => {
    await dispatch({
      kind: "prompt",
      text: "分析 @src/ ",
      mode: "auto",
      imagePaths: ["/tmp/img-a.png"],
    });
    const last = client.prompts[client.prompts.length - 1];
    // 目录展开先于 imagePaths 拼接（case prompt 内序：text 展开 → imagePaths 尾拼）
    expect(last.message).toBe("分析 @src/main.ts @src/util.ts \n@/tmp/img-a.png"); // trim 后拼接形态（imagePaths 尾拼保持）
  });
});
