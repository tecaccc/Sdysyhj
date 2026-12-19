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
  createOutputChannel: () => ({ appendLine: () => {}, dispose: () => {} }),
  createStatusBarItem: () => ({ text: "", tooltip: "", command: "", show: () => {}, dispose: () => {} }),
  // Issue #60：piPath 路径浏览通道（browse_setting_path → settings_path_picked）测试缝；
  // 默认 = 用户取消（undefined）；调用参数记录入 __openDialogCalls（形态断言面）。
  showOpenDialog: async (options?: unknown): Promise<Array<{ fsPath: string }> | undefined> => {
    __openDialogCalls.push((options ?? {}) as Record<string, unknown>);
    return testOpenDialogPicks;
  },
};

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
  findFiles: async (): Promise<never[]> => [],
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
