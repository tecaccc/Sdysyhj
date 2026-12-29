// vscode API 测试桩（vitest alias：'vscode' → 本文件；沿 test/helpers/prod-vscode-stub.js 模式）。
// 仅支撑 chatPanel.ts 可加载与 ui-dual-panel 的 HTML 模板提取；不模拟任何行为语义。

export class Disposable {
  constructor(private readonly fn?: () => void) {}
  dispose(): void {
    this.fn?.();
  }
}

export const window = {
  registerWebviewViewProvider: (): Disposable => new Disposable(),
  showQuickPick: async () => undefined,
  showInputBox: async () => undefined,
  showInformationMessage: async () => undefined,
  showWarningMessage: async () => undefined,
  showErrorMessage: async () => undefined,
  activeTextEditor: undefined,
  // Issue #76：@ 文件补全供给测试缝——visibleTextEditors（「打开」组数据源）+ 变更事件
  // （增量重推通道；真 API 同名）。默认空集 = 既有测试零扰动；注入/断言面见
  // __setTestVisibleTextEditors。
  visibleTextEditors: [] as StubTextEditor[],
  onDidChangeVisibleTextEditors: (listener: VisibleEditorsListener): Disposable => {
    visibleEditorsListeners.add(listener);
    return new Disposable(() => {
      visibleEditorsListeners.delete(listener);
    });
  },
  createOutputChannel: () => ({ appendLine: () => {}, dispose: () => {} }),
  createStatusBarItem: () => ({ text: "", tooltip: "", command: "", show: () => {}, dispose: () => {} }),
  // Issue #60：piPath 路径浏览通道（browse_setting_path → settings_path_picked）测试缝；
  // 默认 = 用户取消（undefined）；调用参数记录入 __openDialogCalls（形态断言面）。
  showOpenDialog: async (options?: unknown): Promise<Array<{ fsPath: string }> | undefined> => {
    __openDialogCalls.push((options ?? {}) as Record<string, unknown>);
    return testOpenDialogPicks;
  },
};

// ---------- Issue #76：@ 文件补全供给测试缝（visibleTextEditors 注入/变更事件派发） ----------

// ---------- Issue #193：文件系统 watcher 测试缝（createFileSystemWatcher 注册 + 事件派发） ----------

/** watcher 事件监听器形态（chatPanel 消费面仅 uri.fsPath——真 API Uri 结构子集）。 */
type FsEventListener = (uri: { fsPath: string }) => void;

/** 桩 watcher 实例（真 API FileSystemWatcher 同名三事件面 + dispose；glob 记录入册）。 */
interface StubFileSystemWatcher {
  onDidCreate(listener: FsEventListener): Disposable;
  onDidChange(listener: FsEventListener): Disposable;
  onDidDelete(listener: FsEventListener): Disposable;
  dispose(): void;
}

/** 已创建 watcher 台账（glob 断言面 + dispose 状态 + 事件派发目标）。 */
const fileSystemWatchers: Array<{
  glob: unknown;
  disposed: boolean;
  listeners: { create: Set<FsEventListener>; change: Set<FsEventListener>; delete: Set<FsEventListener> };
}> = [];

/** createFileSystemWatcher 调用记录（glob 断言面——与 findFiles 同口径锚）。 */
export function __testFileSystemWatcherCalls(): Array<{ glob: unknown; disposed: boolean }> {
  return fileSystemWatchers.map((w) => ({ glob: w.glob, disposed: w.disposed }));
}

/** 派发 watcher 事件（create/change/delete；已 dispose 的 watcher 零派发）。 */
export function __emitTestFsEvent(kind: "create" | "change" | "delete", fsPath: string): void {
  for (const w of [...fileSystemWatchers]) {
    if (w.disposed) continue;
    for (const listener of [...w.listeners[kind]]) listener({ fsPath });
  }
}

// ---------- Issue #76：@ 文件补全供给测试缝（visibleTextEditors 注入/变更事件派发） ----------

/** 桩编辑器形态（hostActions.fileList 只消费 document.uri.fsPath）。 */
export interface StubTextEditor {
  document: { uri: { fsPath: string } };
}

type VisibleEditorsListener = (editors: StubTextEditor[]) => void;

/** 变更监听注册面（每测试文件独立模块图；Disposable 撤销随面板 dispose）。 */
const visibleEditorsListeners = new Set<VisibleEditorsListener>();

/** 注入可见编辑器集并派发变更事件（打开组供给 + visibleTextEditors 增量重推断言面）。 */
export function __setTestVisibleTextEditors(editors: StubTextEditor[]): void {
  window.visibleTextEditors = editors;
  for (const listener of [...visibleEditorsListeners]) listener(editors);
}

// ---------- Issue #60：路径浏览测试缝（showOpenDialog 注入/断言面；默认 = 取消） ----------

let testOpenDialogPicks: Array<{ fsPath: string }> | undefined;

/** showOpenDialog 调用参数记录（断言面：单文件选择形态等）。 */
export const __openDialogCalls: Array<Record<string, unknown>> = [];

/** 注入 showOpenDialog 返回（undefined = 模拟用户取消；重置清零记录面）。 */
export function __setTestOpenDialogResult(picks?: Array<{ fsPath: string }>): void {
  testOpenDialogPicks = picks;
  __openDialogCalls.length = 0;
}

export const workspace = {
  workspaceFolders: undefined,
  // Issue #76：file_list 供给测试缝（「工作区」组数据源；默认空 = 既有测试零扰动）。
  // Issue #193：findFiles 悬挂门缝（in-flight 亲证用）+ createFileSystemWatcher 注入面
  // （watcher 增量通道；默认零事件派发 = 既有测试零扰动）。
  findFiles: async (): Promise<Array<{ fsPath: string }>> => {
    if (testFindFilesGate !== null) await testFindFilesGate;
    return testFindFiles.slice();
  },
  createFileSystemWatcher: (glob: unknown): StubFileSystemWatcher => {
    const entry = {
      glob,
      disposed: false,
      listeners: {
        create: new Set<FsEventListener>(),
        change: new Set<FsEventListener>(),
        delete: new Set<FsEventListener>(),
      },
    };
    fileSystemWatchers.push(entry);
    const subscribe = (kind: "create" | "change" | "delete", listener: FsEventListener): Disposable => {
      const set = entry.listeners[kind];
      set.add(listener);
      return new Disposable(() => {
        set.delete(listener);
      });
    };
    return {
      onDidCreate: (listener) => subscribe("create", listener),
      onDidChange: (listener) => subscribe("change", listener),
      onDidDelete: (listener) => subscribe("delete", listener),
      dispose: () => {
        entry.disposed = true;
        entry.listeners.create.clear();
        entry.listeners.change.clear();
        entry.listeners.delete.clear();
      },
    };
  },
  getConfiguration: (section?: string) => ({
    // Issue #59：设置屏宿主面测试缝 —— get/inspect/update 三面与真实 WorkspaceConfiguration
    // 同构（workspaceValue 优先 globalValue；update 第三参 ConfigurationTarget/bool 映射档位；
    // value=undefined = 删除该档值）。存储 = 内存双档 Map（测试注入/断言，见 __setTestConfiguration）。
    get: (key: string, fallback?: unknown) => {
      const entry = testConfigurationStore.get(configurationKey(section, key));
      const value = entry?.workspace !== undefined ? entry.workspace : entry?.global;
      return value !== undefined ? value : fallback;
    },
    inspect: (key: string) => {
      const id = configurationKey(section, key);
      const entry = testConfigurationStore.get(id);
      return {
        key: id,
        ...(entry?.global !== undefined ? { globalValue: entry.global } : {}),
        ...(entry?.workspace !== undefined ? { workspaceValue: entry.workspace } : {}),
      };
    },
    update: (key: string, value: unknown, target?: unknown) => {
      const id = configurationKey(section, key);
      const scope: StubConfigurationScope = target === ConfigurationTarget.Workspace ? "workspace" : "global";
      const entry = testConfigurationStore.get(id) ?? {};
      if (value === undefined) delete entry[scope];
      else entry[scope] = value;
      testConfigurationStore.set(id, entry);
      return Promise.resolve();
    },
  }),
};

// ---------- Issue #59：配置存储注入/断言面（test 专用导出；默认空仓 = 旧只读行为兼容） ----------

export type StubConfigurationScope = "global" | "workspace";

// ---------- Issue #76：findFiles 注入面（「工作区」组供给断言用；默认空集） ----------

let testFindFiles: Array<{ fsPath: string }> = [];

/** 注入 findFiles 返回集（Uri.fsPath 形态；替换语义）。 */
export function __setTestFindFiles(uris: Array<{ fsPath: string }>): void {
  testFindFiles = uris;
}

/** Issue #193：findFiles 悬挂门缝（in-flight 亲证用）——非 null 时 findFiles 悬挂至该
 *  Promise resolve（pushFileList 在途窗注入；默认 null = 既有零等待行为，既有测试零扰动）。 */
let testFindFilesGate: Promise<void> | null = null;

/** 注入/清除 findFiles 门（null = 清除）。 */
export function __setTestFindFilesGate(gate: Promise<void> | null): void {
  testFindFilesGate = gate;
}

const testConfigurationStore = new Map<string, { global?: unknown; workspace?: unknown }>();

const configurationKey = (section: string | undefined, key: string): string => (section ? `${section}.${key}` : key);

/** 注入双档配置（键 = 「sdysyhj.短键」全名；替换语义——先清后注，用例隔离基准兼复位面）。 */
export function __setTestConfiguration(entries: Record<string, { global?: unknown; workspace?: unknown }>): void {
  testConfigurationStore.clear();
  for (const [key, entry] of Object.entries(entries)) testConfigurationStore.set(key, { ...entry });
}

/** 读取双档存储（写入落点断言面；未设置 = undefined）。 */
export function __getTestConfigurationValue(key: string, scope: StubConfigurationScope): unknown {
  return testConfigurationStore.get(key)?.[scope];
}

export const commands = {
  executeCommand: async () => undefined,
  registerCommand: () => new Disposable(),
};

export const env = {
  openExternal: async () => undefined,
  clipboard: { writeText: async () => undefined },
  // Issue #183（U-12-3）测试基建：VS Code 界面语言桩（chatPanel.getHtml html lang 注入与
  // config locale 载荷同源消费；缺省 zh-CN 与真实 VS Code 中文环境缺省口径一致——测试可
  // 就地改写本字段驱动 en 路径，例间复位防跨例污染）。
  language: "zh-CN",
};

export const Uri = {
  joinPath: (...parts: Array<{ path?: string } | string>): { path: string; fsPath: string; toString: () => string } => {
    const path = parts.map((p) => (typeof p === "string" ? p : (p.path ?? ""))).join("/");
    return { path, fsPath: path, toString: () => path };
  },
  parse: (s: string): { path: string; fsPath: string } => ({ path: s, fsPath: s }),
  file: (s: string): { path: string; fsPath: string } => ({ path: s, fsPath: s }),
};

export const StatusBarAlignment = { Left: 1, Right: 2 };

/** Issue #59：ConfigurationTarget 枚举（真实 vscode 数值同源；设置写入档位路由消费）。 */
export const ConfigurationTarget = {
  Global: 1,
  Workspace: 2,
  WorkspaceFolder: 3,
};

export default undefined;
