// Issue #76 @ 文件选择照搬宿主面单测（TASK-050）：file_list 供给 + insert_file_ref 拖拽解析
// 路由 + visibleTextEditors 增量重推（hostActions.hostShell-batchC/host-routing 同链路口径：
// 真实 ChatPanel.handleWebviewMessage × 桩 vscode（visibleTextEditors/findFiles 测试缝注入），
// 不加载 webview bundle）。
// 断言面：
//   ① file_list_request → hostActions.fileList → file_list 双组帧（打开 = visibleTextEditors
//      工作区内去重；工作区 = findFiles 既有口径相对化）；
//   ② insert_file_ref(path) 拖拽解析：工作区内 → file_ref(source:"drop") 相对路径；
//      工作区外 → toast（零 file_ref）；无 path 旧形态 → 零动作（兼容一版留痕）；
//   ③ visibleTextEditors 变更增量重推（首帧请求前零推送；请求后随事件重推）；
//   ④ QuickPick showFilePicker 退役负锚（可执行源零命中）。

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as vscodeStub from "../helpers/vscode-stub";
import { __setTestFindFiles, __setTestVisibleTextEditors, type StubTextEditor } from "../helpers/vscode-stub";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-host-file-list-"));
/** 宿主 → webview 已投递消息（fake webview.postMessage 捕获）。 */
const hostPosts: unknown[] = [];
let hostHandler: ((raw: unknown) => void) | null = null;
let panel: ChatPanel | null = null;

beforeAll(() => {
  (vscodeStub.workspace as { workspaceFolders?: Array<{ uri: { fsPath: string } }> }).workspaceFolders = [
    { uri: { fsPath: workDir } },
  ];
  const fakeWebview = {
    cspSource: "https://test.vscode-cdn.net",
    asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
    options: {},
    html: "",
    postMessage: (message: unknown): Promise<boolean> => {
      hostPosts.push(structuredClone(message));
      return Promise.resolve(true);
    },
    onDidReceiveMessage: (cb: (raw: unknown) => void): { dispose(): void } => {
      hostHandler = cb;
      return { dispose(): void {} };
    },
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
});

afterAll(() => {
  panel?.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

/** webview → 宿主消息派发（flush 兑底 pushFileList 异步供给）。 */
async function dispatch(raw: unknown): Promise<void> {
  hostHandler?.(raw);
  await new Promise((resolve) => setImmediate(resolve));
  await new Promise((resolve) => setImmediate(resolve));
}

const fileListFrames = (): Array<{ open: string[]; workspace: string[] }> =>
  hostPosts.filter((m) => (m as { kind?: string }).kind === "file_list") as Array<{ open: string[]; workspace: string[] }>;
/** fileRef 帧提纯（去 kind 字段——deep equal 面收敛 path/source）。 */
const fileRefFrames = (): Array<{ path: string; source?: string }> =>
  hostPosts
    .filter((m) => (m as { kind?: string }).kind === "file_ref")
    .map((m) => ({ path: (m as { path: string }).path, source: (m as { source?: string }).source }));
const toastTexts = (): string[] =>
  hostPosts.filter((m) => (m as { kind?: string }).kind === "toast").map((m) => (m as { text?: string }).text ?? "");

/** 桩编辑器构造（workspace 内/外由调用侧拼路径）。 */
const editor = (fsPath: string): StubTextEditor => ({ document: { uri: { fsPath } } });

describe("Issue #76 宿主面：file_list 供给路由（file_list_request → file_list 双组帧）", () => {
  it("①-0 首帧请求前零增量推送（fileListPushed 守卫：未请求 webview 不接收任何帧）", async () => {
    hostPosts.length = 0;
    __setTestFindFiles([]);
    __setTestVisibleTextEditors([editor(`${workDir}/src/before-request.ts`)]);
    await new Promise((resolve) => setImmediate(resolve));
    expect(fileListFrames()).toEqual([]); // 守卫拦截（未请求零推送）
  });

  it("①-1 双组帧：打开组 = visibleTextEditors 工作区内（去重）+ 工作区组 = findFiles 相对化", async () => {
    __setTestFindFiles([
      { fsPath: `${workDir}/README.md` },
      { fsPath: `${workDir}/src/main.ts` },
      { fsPath: `${workDir}/src/panel/chatPanel.ts` },
      { fsPath: "/outside-workspace/other.ts`" }, // 工作区外 → 过滤
    ]);
    __setTestVisibleTextEditors([editor(`${workDir}/src/main.ts`), editor(`${workDir}/src/main.ts`), editor("/outside-workspace/x.ts")]);
    await dispatch({ kind: "file_list_request" });
    const frames = fileListFrames();
    expect(frames.length).toBe(1);
    expect(frames[0].open).toEqual(["src/main.ts"]); // 工作区内去重；区外剔除
    expect(frames[0].workspace).toEqual(["README.md", "src/main.ts", "src/panel/chatPanel.ts"]); // 区外剔除 + 相对化
  });

  it("①-2 findFiles 口径迁移锚：排除集/上限字面原样（源码锚）", () => {
    const src = fs.readFileSync(path.join(process.cwd(), "src/panel/hostActions.ts"), "utf8");
    expect(src).toContain('findFiles("**/*", "**/{node_modules,.git,out,dist}/**", 2000)');
  });
});

describe("Issue #76 宿主面：insert_file_ref 拖拽解析路由（工作区内相对化 / 外 toast）", () => {
  it("②-1 工作区内 → file_ref(source:\"drop\") 相对路径回发", async () => {
    hostPosts.length = 0;
    await dispatch({ kind: "insert_file_ref", path: `${workDir}/docs/guide.md` });
    expect(fileRefFrames()).toEqual([{ path: "docs/guide.md", source: "drop" }]);
    expect(toastTexts()).toEqual([]); // 无外 toast
  });

  it("②-2 工作区外 → toast 止损（零 file_ref）", async () => {
    hostPosts.length = 0;
    await dispatch({ kind: "insert_file_ref", path: "/elsewhere/outside.ts" });
    expect(fileRefFrames()).toEqual([]);
    expect(toastTexts()[0]).toContain("仅支持工作区内文件");
  });

  it("②-3 旧版无 path 形态 → 零动作（兼容一版留痕：QuickPick 已退役，宿主不弹任何面）", async () => {
    hostPosts.length = 0;
    await dispatch({ kind: "insert_file_ref" }); // 旧 webview 形态（无 path）
    expect(fileRefFrames()).toEqual([]);
    expect(toastTexts()).toEqual([]);
  });
});

describe("Issue #76 宿主面：visibleTextEditors 增量重推（事件驱动）", () => {
  it("③-1 请求后随事件增量重推（visibleTextEditors 变更 → file_list 新帧；守卫拦截面在 ①-0）", async () => {
    __setTestFindFiles([{ fsPath: `${workDir}/README.md` }, { fsPath: `${workDir}/src/new-file.ts` }]);
    await dispatch({ kind: "file_list_request" });
    hostPosts.length = 0;
    __setTestVisibleTextEditors([editor(`${workDir}/src/new-file.ts`)]);
    await new Promise((resolve) => setImmediate(resolve));
    await new Promise((resolve) => setImmediate(resolve));
    const frames = fileListFrames();
    expect(frames.length).toBe(1); // 事件驱动恰一帧（在途守卫防连发叠加）
    expect(frames[0].open).toEqual(["src/new-file.ts"]); // 新鲜度
  });
});

describe("Issue #76 宿主面：QuickPick 退役负锚", () => {
  it("④-1 showFilePicker 可执行源零命中（接口/实现/委托/路由四面）", () => {
    const root = path.join(process.cwd());
    const execSource = (rel: string): string => {
      const text = fs.readFileSync(path.join(root, rel), "utf8");
      return text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    };
    for (const rel of ["src/panel/hostActions.ts", "src/panel/chatPanel.ts", "webview/main.ts"]) {
      expect(execSource(rel), `${rel} showFilePicker 残留`).not.toContain("showFilePicker");
    }
  });
});
