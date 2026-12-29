// Issue #193（批 P4）@ 文件菜单新文件不出现宿主面单测（TASK-091）：file_list 工作区组
// 文件系统 watcher 增量通道（createFileSystemWatcher 三事件 → debounce 合并重推）。
// 挂载口径 = host-file-list.test.ts 同链路（真实 ChatPanel.handleWebviewMessage × 桩
// vscode——findFiles/visibleTextEditors/createFileSystemWatcher 三测试缝注入，不加载
// webview bundle）。
// 断言面（Issue #193 正文验收 1~4 全映射）：
//   ① watcher 事件 → file_list 重推（create/change/delete 三族；新文件入帧——验收 1）；
//   ② 删除移除（delete 事件 → 重推帧不含已删文件——验收 2）；
//   ③ 批量 10 文件连发 → 恰一次 debounce 合并重推（验收 3 上半）+ inFlight 在途吞并
//      不叠加（findFiles 门缝悬住在途窗——验收 3 下半）；
//   ④ 既有通道回归（visibleTextEditors 变更照推——验收 4）+ 首帧请求前零推送（守卫）
//      + glob 与 findFiles 同口径锚；
//   ⑤ 排除集/工作区外过滤 + dispose 零残留 + 无工作区不注册（方案 ①③ + 验收 4 收尾）。
// P-18：debounce 判据 = 测试侧独立字面量（TEST_DEBOUNCE_MS = 300 + 100ms 观察余量），
//  不 import 被测常量作判据输入；实现定值漂移（如 500ms）→ 观察窗内零帧即红（漂移
//  可测向：上调越窗红；下调则「恰一帧」合并窗收窄——追发例 ③-2 兜住重推风暴面）。
// 实时针注记（P-23 口径留痕）：debounce 真定时器 + ~400ms 观察窗/例（本文件 13 例合计
//  ~4s 墙钟，净态可接受；无 CPU 压力面——负载窗按派发令跳过继承）。

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as vscodeStub from "../helpers/vscode-stub";
import {
  __emitTestFsEvent,
  __setTestFindFiles,
  __setTestFindFilesGate,
  __setTestVisibleTextEditors,
  __testFileSystemWatcherCalls,
  type StubTextEditor,
} from "../helpers/vscode-stub";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-host-file-watch-"));

// ---------- P-18 测试侧独立锚定值（不 import 被测常量作判据） ----------

/** Issue #193 正文 debounce 区间定值（300ms——研发定夺值同值独立锚，漂移即红）。 */
const TEST_DEBOUNCE_MS = 300;
/** 观察窗（debounce 到期 + 微任务/宏任务兑底余量）。 */
const TEST_WATCH_WINDOW_MS = TEST_DEBOUNCE_MS + 100;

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

/** watcher 事件后的观察窗等待（debounce 到期 + 帧出投递兑底）。 */
async function waitForDebounce(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, TEST_WATCH_WINDOW_MS));
  await new Promise((resolve) => setImmediate(resolve));
  await new Promise((resolve) => setImmediate(resolve));
}

const fileListFrames = (): Array<{ open: string[]; workspace: string[] }> =>
  hostPosts.filter((m) => (m as { kind?: string }).kind === "file_list") as Array<{ open: string[]; workspace: string[] }>;

/** 桩编辑器构造（workspace 内/外由调用侧拼路径）。 */
const editor = (fsPath: string): StubTextEditor => ({ document: { uri: { fsPath } } });

describe("Issue #193 宿主面：watcher 事件 → file_list 增量重推（三事件族）", () => {
  it("①-0 首帧请求前 watcher 事件零推送（fileListPushed 守卫——file_list_request 首帧语义零变化）", async () => {
    hostPosts.length = 0;
    __setTestFindFiles([{ fsPath: `${workDir}/README.md` }]);
    __emitTestFsEvent("create", `${workDir}/src/before-request.ts`);
    await waitForDebounce();
    expect(fileListFrames()).toEqual([]); // 守卫拦截（未请求零推送）
  });

  it("①-1 create 事件 → 重推恰一帧，新建文件入工作区组（验收 1：终端/外部进程新建 → 菜单可见）", async () => {
    __setTestFindFiles([{ fsPath: `${workDir}/README.md` }]);
    await dispatch({ kind: "file_list_request" });
    hostPosts.length = 0;
    __setTestFindFiles([
      { fsPath: `${workDir}/README.md` },
      { fsPath: `${workDir}/src/new-file.ts` }, // 新建文件（findFiles 快照同步）
    ]);
    __emitTestFsEvent("create", `${workDir}/src/new-file.ts`);
    await waitForDebounce();
    const frames = fileListFrames();
    expect(frames).toHaveLength(1); // 事件驱动恰一帧
    expect(frames[0].workspace).toContain("src/new-file.ts");
    expect(frames[0].open).toEqual([]); // 打开组不受 watcher 触碰（范围声明）
  });

  it("①-2 change 事件同通道重推（onDidChange 同族——修改既有文件后菜单快照新鲜）", async () => {
    __setTestFindFiles([{ fsPath: `${workDir}/README.md` }]);
    await dispatch({ kind: "file_list_request" });
    hostPosts.length = 0;
    __emitTestFsEvent("change", `${workDir}/README.md`);
    await waitForDebounce();
    expect(fileListFrames()).toHaveLength(1);
  });

  it("①-3 delete 事件 → 重推帧移除已删文件（验收 2：删除 → 菜单移除）", async () => {
    __setTestFindFiles([{ fsPath: `${workDir}/README.md` }, { fsPath: `${workDir}/src/doomed.ts` }]);
    await dispatch({ kind: "file_list_request" });
    hostPosts.length = 0;
    __setTestFindFiles([{ fsPath: `${workDir}/README.md` }]); // 删除后 findFiles 快照
    __emitTestFsEvent("delete", `${workDir}/src/doomed.ts`);
    await waitForDebounce();
    const frames = fileListFrames();
    expect(frames).toHaveLength(1);
    expect(frames[0].workspace).toEqual(["README.md"]);
    expect(frames[0].workspace).not.toContain("src/doomed.ts"); // 删除移除
  });
});

describe("Issue #193 宿主面：debounce 合并 + inFlight 防重入（验收 3）", () => {
  it("③-1 批量 10 文件连发 → 恰一次合并重推（事件风暴单帧合并不逐事件重推）", async () => {
    __setTestFindFiles([]);
    await dispatch({ kind: "file_list_request" });
    hostPosts.length = 0;
    const stormFiles: Array<{ fsPath: string }> = [];
    for (let i = 0; i < 10; i++) {
      stormFiles.push({ fsPath: `${workDir}/src/storm-${i}.ts` });
      __setTestFindFiles(stormFiles); // 快照累积（替换语义——逐次全量重建）
      __emitTestFsEvent("create", `${workDir}/src/storm-${i}.ts`); // 同窗 10 连发
    }
    await waitForDebounce();
    const frames = fileListFrames();
    expect(frames).toHaveLength(1); // 恰一帧（10 帧即红——逐事件重推回退面）
    expect(frames[0].workspace).toHaveLength(10); // 快照含全部新文件（重取面）
  });

  it("③-2 风暴窗内追发（半窗后再发）仍并入同帧（debounce 窗内持续合并）", async () => {
    __setTestFindFiles([]);
    await dispatch({ kind: "file_list_request" });
    hostPosts.length = 0;
    for (let i = 0; i < 5; i++) __emitTestFsEvent("create", `${workDir}/src/late-${i}.ts`);
    await new Promise((resolve) => setTimeout(resolve, TEST_DEBOUNCE_MS / 2)); // 半窗（150ms）
    for (let i = 5; i < 10; i++) __emitTestFsEvent("create", `${workDir}/src/late-${i}.ts`);
    await waitForDebounce();
    expect(fileListFrames()).toHaveLength(1); // 仍恰一帧（追发并入——150ms 间隔未破窗）
  });

  it("③-3 inFlight 在途吞并不叠加（findFiles 门缝悬住首推：在途窗内到期事件吞并，放行后恰一帧全量）", async () => {
    __setTestFindFiles([{ fsPath: `${workDir}/README.md` }]);
    await dispatch({ kind: "file_list_request" });
    hostPosts.length = 0;
    let releaseGate!: () => void;
    const gate = new Promise<void>((resolve) => {
      releaseGate = resolve;
    });
    __setTestFindFilesGate(gate); // 首推悬住在途（findFiles 不返回）
    __emitTestFsEvent("create", `${workDir}/src/gate-a.ts`);
    await waitForDebounce();
    expect(fileListFrames()).toHaveLength(0); // 在途未完成零帧
    __emitTestFsEvent("create", `${workDir}/src/gate-b.ts`); // 在途窗内二次事件
    await waitForDebounce();
    expect(fileListFrames()).toHaveLength(0); // 二次 debounce 到期 → pushFileList 重入吞并（零并发第二推）
    __setTestFindFiles([
      { fsPath: `${workDir}/README.md` },
      { fsPath: `${workDir}/src/gate-a.ts` },
      { fsPath: `${workDir}/src/gate-b.ts` },
    ]);
    releaseGate(); // 放行 → 首推完成出帧（findFiles 重取面含全部新文件）
    await new Promise((resolve) => setImmediate(resolve));
    await new Promise((resolve) => setImmediate(resolve));
    const frames = fileListFrames();
    expect(frames).toHaveLength(1); // 恰一帧（不叠加）
    expect(frames[0].workspace).toContain("src/gate-a.ts");
    expect(frames[0].workspace).toContain("src/gate-b.ts");
    __setTestFindFilesGate(null); // 门缝复位（后续例零扰动）
  });
});

describe("Issue #193 宿主面：既有通道回归 + 口径锚（验收 4）", () => {
  it("④-1 visibleTextEditors 变更照推（既有通道零变化——watcher 注册后零干扰）", async () => {
    __setTestFindFiles([{ fsPath: `${workDir}/README.md` }]);
    await dispatch({ kind: "file_list_request" });
    hostPosts.length = 0;
    __setTestVisibleTextEditors([editor(`${workDir}/src/main.ts`)]);
    await new Promise((resolve) => setImmediate(resolve));
    await new Promise((resolve) => setImmediate(resolve));
    const frames = fileListFrames();
    expect(frames).toHaveLength(1); // 既有通道照推（不经 debounce）
    expect(frames[0].open).toEqual(["src/main.ts"]);
  });

  it("④-2 glob 与 findFiles 同口径锚（createFileSystemWatcher 调用面 = \"**/*\"；恰一注册）", () => {
    const calls = __testFileSystemWatcherCalls();
    expect(calls).toHaveLength(1); // 面板构造恰一 watcher（重复注册即红）
    expect(calls[0].glob).toBe("**/*"); // findFiles include 同串（hostActions.fileList 口径）
    expect(calls[0].disposed).toBe(false);
  });
});

describe("Issue #193 宿主面：排除集过滤 + 生命周期（方案 ①③ + 验收 4 收尾）", () => {
  it("⑤-1 排除集段命中 + 工作区外路径零推送（findFiles 排除集同名同集——事件域收敛）", async () => {
    __setTestFindFiles([{ fsPath: `${workDir}/README.md` }]);
    await dispatch({ kind: "file_list_request" });
    hostPosts.length = 0;
    for (const seg of ["node_modules", ".git", "out", "dist"]) {
      __emitTestFsEvent("create", `${workDir}/${seg}/pkg/dep.ts`);
    }
    __emitTestFsEvent("create", "/elsewhere/outside.ts"); // 工作区外
    await waitForDebounce();
    expect(fileListFrames()).toEqual([]); // 全域过滤零推送
  });

  it("⑤-2 dispose 零残留（watcher 回收 + 在途 debounce 定时器清场——悬挂窗不再派发重推）", async () => {
    __setTestFindFiles([{ fsPath: `${workDir}/README.md` }]);
    await dispatch({ kind: "file_list_request" });
    hostPosts.length = 0;
    __emitTestFsEvent("create", `${workDir}/src/gone-soon.ts`); // 调度 debounce（300ms 窗内）
    panel?.dispose(); // 面板回收（watcher + 事件订阅 + 定时器一并清场）
    const watcherCalls = __testFileSystemWatcherCalls();
    expect(watcherCalls[0].disposed).toBe(true); // watcher 本体回收
    await waitForDebounce(); // 原定时器窗（若未清场 → 到期重推一帧即红）
    expect(fileListFrames()).toEqual([]); // 零残留：悬挂窗不再派发
    __emitTestFsEvent("create", `${workDir}/src/after-dispose.ts`); // 回收后事件派发零动作
    await waitForDebounce();
    expect(fileListFrames()).toEqual([]);
  });

  it("⑤-3 结构锚：watcher glob/排除集/debounce 定值源码面（chatPanel 源字面——与 hostActions 口径一致性）", () => {
    const src = fs.readFileSync(path.join(process.cwd(), "src/panel/chatPanel.ts"), "utf8");
    expect(src).toContain('createFileSystemWatcher(FILE_WATCHER_GLOB)');
    expect(src).toContain('const FILE_WATCHER_GLOB = "**/*"');
    expect(src).toContain("const FILE_WATCHER_DEBOUNCE_MS = 300"); // P-18 定值独立字面锚
    expect(src).not.toContain('findFiles("**/*"'); // chatPanel 侧无 findFiles 直调（数据供给单源 hostActions）
    const hostActions = fs.readFileSync(path.join(process.cwd(), "src/panel/hostActions.ts"), "utf8");
    expect(hostActions).toContain('findFiles("**/*", "**/{node_modules,.git,out,dist}/**", 2000)');
    for (const seg of ["node_modules", ".git", "out", "dist"]) {
      expect(src).toContain(`seg === "${seg}"`); // 事件面排除段与 findFiles 排除集同名同集
    }
  });

  it("⑤-4 无工作区不注册 watcher（noWorkspace 守卫——findFiles 空集零数据源，免监听主目录全树）", () => {
    const before = __testFileSystemWatcherCalls().length;
    const noWsPanel = new ChatPanel(
      { extensionUri: { fsPath: workDir, path: workDir } } as never,
      { onAny: (): (() => void) => () => {} } as unknown as PiBridge,
      new MemoryLogger(),
      (): SdysyhjConfig => ({ ...DEFAULT_CONFIG }),
      workDir,
      true, // noWorkspace = true（extension.ts：folder === undefined 形态）
      undefined,
      () => null
    );
    noWsPanel.dispose();
    expect(__testFileSystemWatcherCalls().length).toBe(before); // 零新增注册（守卫拦截）
  });
});
