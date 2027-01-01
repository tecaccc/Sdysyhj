// ChatPanel：WebviewViewProvider + postMessage 路由。
// 宿主侧中介：webview 消息 → PiBridge 操作 / vscode API；PiBridge 事件 → webview。
// TASK-011 批次 A 项（2026-11-27 人类指令「还原聊天界面为我们自己编写的版本，去掉外部引入
// 的框架」）：viewType 回迁 sdysyhj.chatView——本面板即唯一聊天面板（v0.1.6 时代形态，
// assistant-ui 新 UI 与 chatViewClassic 双轨注册随批次退役）；vscode 交互动作仍经
// hostActions.ts 同名委托（TASK-009 D3 机械提取，行为零变化）。

import * as childProcess from "child_process";
import * as fs from "fs";
import * as os from "os";
import * as crypto from "crypto";
import * as path from "path";
import * as vscode from "vscode";
import type { PiBridge, BridgeEvent } from "../bridge/piBridge";
import type { BridgePool } from "../bridge/bridgePool";
import { createHostActions, type HostActions, type StartupError } from "./hostActions";
import type { SdysyhjConfig } from "../util/config";
import type { Logger } from "../util/log";
import { SessionFileWatcher, defaultSessionsRoot, encodeSessionDirName, listSessions, mostRecentSession } from "../session/sessionStore";
import { firstLine, truncateToTail } from "../util/text";
import { isHostToWebview, type HostToWebview, type ModelSummary, type RunState, type SessionSidebarItem, type SettingsItemState, type SettingsScope, type SettingsValue, type WebviewToHost } from "./messages";
import type { ModelInfo } from "../bridge/protocol";

/**
 * Issue #78：pi Model 富信息拓宽面（bridge ModelInfo 未声明的 cost/input —— RPC 数据面
 * 亲证 = pi-ai types.d.ts BaseModel.cost/Model.input 模态；协议类型层 protocol.ts 不在本批
 * 写域，本地结构性拓宽承载透传，字段名与 pi 源同名对齐）。null/缺省 → 翻译层静默不携带。
 */
type RichModelInfo = ModelInfo & {
  cost?: { input?: number; output?: number } | null;
  input?: string[];
};

export type { StartupError } from "./hostActions";

/** Issue #58 C-⑩：! shell 直通执行超时上限（spec「如 30s」定值；超时 SIGTERM 终止）。 */
const SHELL_TIMEOUT_MS = 30_000;

// ---------- Issue #130：模型列表空态自动补推（request_models 退避重试 + 启动监视器） ----------

/** Issue #130：request_models 空结果请求内退避重试梯子（spec 定值 500/1500ms 两档；
 * 任一档非空即回发，梯子耗尽仍空则如实回空，不杜撞）。 */
const MODELS_RETRY_DELAYS_MS: readonly number[] = [500, 1500];
/** Issue #130：启动监视器轮询梯子（指数退避 750→8000ms 封顶，五档后一次性收尾；
 * 只读 RPC 不干扰运行中会话；观察到非空即补发 models_list 并停——防重复推送）。 */
const MODELS_MONITOR_DELAYS_MS: readonly number[] = [750, 1500, 3000, 5000, 8000];

// ---------- Issue #193：@ 文件补全文件系统 watcher 增量通道（file_list 工作区组新鲜度） ----------

/**
 * Issue #193：watcher 事件 debounce 定值（研发定夺留痕）：正文区间 200~500ms 取 300ms
 * 中值——①文件事件风暴（git checkout/build/npm install 批量变更）窗内合并恰一次重推
 * （300ms 足以覆盖批量落盘的事件突发簇；500ms 上限对单新文件的 @ 补全感知延迟偏大）；
 * ②单文件新建（终端 touch/模型 write 工具/外部进程落盘）→ @ 菜单可见延迟 ≤300ms，
 * 与人重开菜单的交互节奏同量级。复用既有 fileListPushInFlight 防重入（debounce 窗外
 * 在途吞并、下一事件自然补推——visibleTextEditors 通道同款语义留痕）。
 */
const FILE_WATCHER_DEBOUNCE_MS = 300;

/**
 * Issue #193：watcher glob（与 findFiles 同口径——hostActions.fileList 的全匹配通配
 * 串，值见常量定义行；块注释内不重复字面——通配串含注释终止子序列，留痕）。排除集
 * （node_modules/.git/out/dist 四目录段，findFiles 排除集同名同集）在事件处理面过滤
 * （createFileSystemWatcher 单 glob 形态无独立 exclude 参数——目录段级判据同语义兑底；
 * findFiles 2000 上限既有口径延续，数据面零变化——任务单 §1 留痕）。
 */
const FILE_WATCHER_GLOB = "**/*";

// ---------- Issue #136/#137：命令面板模型通道（cycleModel 组合逻辑 + models.json 路径解析） ----------

/**
 * Issue #136：cycleModel 定位/环绕组合逻辑（纯函数——单测锚定）——当前模型在可用列表
 * 定位（listModels 序，`${provider}/${id}` 全串精确比对，正文口径）→ 取下一项（尾环绕回首）；
 * 未命中 → 首项（研发定夺留痕：当前模型不在可用列表时取列表序起点，确定可判且与「循环
 * 推进」语义一致）；空列表 → null（调用面提示文案族承接）。
 */
export function pickNextCycleModel(
  models: ReadonlyArray<{ provider: string; id: string }>,
  currentRef: string
): { provider: string; id: string } | null {
  if (models.length === 0) return null;
  const idx = models.findIndex((m) => `${m.provider}/${m.id}` === currentRef);
  if (idx === -1) {
    const first = models[0];
    return first === undefined ? null : first;
  }
  const next = models[(idx + 1) % models.length];
  return next === undefined ? null : next;
}

/** Issue #136：cycleModelCommand 依赖面（纯函数化——单测以 fake deps 驱动定位/环绕/守卫）。 */
export interface CycleModelDeps {
  /** pi 侧可用模型（listModels 序——定位基准） */
  listModels(): Promise<Array<{ provider: string; id: string }>>;
  /** 当前模型 ref（`${provider}/${id}` 全串——getModelInfo().model 同源） */
  currentModelRef(): string;
  /** 当前运行态（#80 口径守卫判据） */
  runState(): RunState;
  /** 切换通道（命中项应用；成功后 piBridge 既有 toast「模型已切换：…」承接回显） */
  setModel(provider: string, modelId: string): Promise<void>;
  /** 提示通道（空列表文案族 / #80 运行中提示） */
  notify(text: string): void;
}

/**
 * Issue #136：命令面板 sdysyhj.cycleModel 主体（可用模型间循环切换）。守卫序 =
 * 运行态（#80 口径：运行中提示先停止，零 RPC 零切换）→ 空列表（沿用「没有可用模型」
 * 文案族）→ 定位/环绕（pickNextCycleModel 单源）→ setModel（失败上抛由命令面 guard
 * 承接，与 switchModel QuickPick 同族）。既有 QuickPick 通道零触碰（增量零破坏）；
 * 正文验收 1「底部钮回显」= setModel 成功后 model_info 既有路径（piBridge.refreshState 联动）。
 */
export async function cycleModelCommand(deps: CycleModelDeps): Promise<void> {
  const state = deps.runState();
  if (state === "starting" || state === "streaming") {
    deps.notify("Sdysyhj：运行中不可切换模型，请先停止。");
    return;
  }
  const models = await deps.listModels();
  if (models.length === 0) {
    deps.notify("Sdysyhj：没有可用模型，请先运行 pi config / pi auth 配置。");
    return;
  }
  const next = pickNextCycleModel(models, deps.currentModelRef());
  if (next === null) return;
  await deps.setModel(next.provider, next.id);
}

/**
 * Issue #137：pi models.json 路径解析（纯函数——单测锚定）。研发定夺留痕（正文「优先
 * pi 侧查询 / agentDir 推导」二选一）：取 agentDir 推导——$PI_CODING_AGENT_DIR 覆盖，
 * 否则 ~/.pi/agent（与 sessionStore.defaultSessionsRoot 同族口径、与 technical-design
 * 「会话/状态仅存 $HOME/.pi/agent/」一致）；零 RPC 依赖、离线可判、无凭证泄露面
 * （仅路径展示；models.json = pi 权威文档 docs/models-configuration.md agent 目录面）。
 */
export function resolvePiModelsJsonPath(env: { PI_CODING_AGENT_DIR?: string | undefined }, home: string): string {
  const agentDir =
    env.PI_CODING_AGENT_DIR && env.PI_CODING_AGENT_DIR.trim().length > 0
      ? path.resolve(env.PI_CODING_AGENT_DIR)
      : path.join(home, ".pi", "agent");
  return path.join(agentDir, "models.json");
}

// ---------- Issue #59：内置设置屏（settings 读写宿主面） ----------

/**
 * Issue #59：sdysyhj.* 设置屏键清单（与 package.json contributes.configuration 同源；
 * 集中单处 = 漏新增项时设置屏不静默缺行，键面断言在单测锚定）。
 * Issue #106（批 G2 裁决：走入屏路径——#102 豁免先例二选一的入屏侧）：字号两键
 * 进设置屏「外观」分组（rpcSessionOpTimeoutMs 豁免面维持不变，非本批对象）。
 */
const SETTINGS_KEYS = [
  "piRuntime",
  "piPath",
  "thinkingDefault",
  "outputTailLines",
  "pasteBadgeThreshold",
  "pinnedModels",
  "sendMode",
  "fontSize",
  "monospaceFontSize",
  // 批 M5（任务单 §0 宿主承接面）：#168 光标两键 + #170 键位两键 + #172 ghost 开关
  "caretStyle",
  "caretBlinkSpeed",
  "sendKeybinding",
  "steerKeybinding",
  "chat.promptSuggestions",
] as const;

/**
 * Issue #59：写后即时重推 config 的键集（config 消息承载的 webview 消费面；
 * 其余键写入仅持久化——激活期一次性消费点[piRuntime/piPath/thinkingDefault/tailLines]，
 * 变更须重载窗口后生效（与 VS Code 原生设置 UI 同款边界；新会话为同进程 RPC 零 respawn）。
 * Issue #106：字号两键入集——stepper 写入即热更（webview 收 config 重推后行内覆写基号）。
 */
const SETTINGS_CONFIG_PUSH_KEYS = new Set<string>([
  "outputTailLines",
  "sendMode",
  "pasteBadgeThreshold",
  "pinnedModels",
  "fontSize",
  "monospaceFontSize",
]);

/** Issue #58 C-⑩：shell 直通 spawn 函数（缺省 = child_process.spawn 直跑；测试注入 fake，
 *  rpcClient SpawnFn 注入缝先例同构）。 */
export type ShellSpawnFn = (command: string, options: childProcess.SpawnOptions) => childProcess.ChildProcess;

/**
 * Issue #200（批 P7·阶段一）：会话文件路径 → 会话 id（池主键口径：pi 会话 id = JSONL
 * 文件名去 .jsonl 后缀——sessionStore SessionSummary.id 同源；与 BridgePool 启动期
 * 主键推导同语义，池路由面单点留在面板侧（池侧不导出私有推导——两处同口径零漂移风险留痕任务单 §1）。
 */
function sessionPathId(sessionPath: string): string {
  const base = sessionPath.replace(/[\\/]+$/, "");
  const idx = Math.max(base.lastIndexOf("/"), base.lastIndexOf("\\"));
  return (idx >= 0 ? base.slice(idx + 1) : base).replace(/\.jsonl$/, "");
}

/**
 * 【批 P13/#208】步骤预览尾读窗口（末 64KB）：长会话免全量读——末条 user 消息几乎必然
 * 落在尾部；窗口内无 user 行 → 降级省略字段（不回退全量读，成本上界优先）。定夺留痕
 * docs/tasks/TASK-105-batchP13-sessionlist.md §1。
 */
const STEP_PREVIEW_TAIL_BYTES = 64 * 1024;
/** 【批 P13/#208】步骤预览截断档（80 字符 + 省略号——firstLine 同源口径）。 */
const STEP_PREVIEW_MAX_CHARS = 80;

/**
 * 【批 P13/#208】会话步骤预览（弹层行第三行文本）：末 64KB 尾读 + 反向扫描末条 user
 * 消息文本（空白折叠单行 + 80 字符截断）。降级：读失败/JSON 行损坏/窗口内无 user
 * 消息 → undefined（载荷字段缺省，webview 行渲染不造行）。数据面唯一增量载体。
 */
function readSessionStepPreview(sessionPath: string): string | undefined {
  let raw: string;
  try {
    const size = fs.statSync(sessionPath).size;
    const fd = fs.openSync(sessionPath, "r");
    try {
      const length = Math.min(size, STEP_PREVIEW_TAIL_BYTES);
      const buffer = Buffer.alloc(length);
      fs.readSync(fd, buffer, 0, length, size - length);
      raw = buffer.toString("utf8");
    } finally {
      fs.closeSync(fd);
    }
  } catch {
    return undefined;
  }
  const lines = raw.split("\n");
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i]!.trim();
    if (line.length === 0) continue;
    try {
      const entry = JSON.parse(line) as { type?: unknown; message?: { role?: unknown; content?: unknown } | null };
      if (entry.type !== "message" || entry.message?.role !== "user") continue;
      const content = entry.message.content;
      const text = typeof content === "string"
        ? content
        : Array.isArray(content)
          ? content.map((b) => (typeof b === "object" && b !== null && (b as { type?: unknown }).type === "text" && typeof (b as { text?: unknown }).text === "string" ? (b as { text: string }).text : "")).filter((s) => s.length > 0).join("\n")
          : "";
      const collapsed = text.replace(/\s+/g, " ").trim();
      if (collapsed.length === 0) continue; // 空 user 行（纯附件等）继续反向扫描
      return firstLine(collapsed, STEP_PREVIEW_MAX_CHARS);
    } catch {
      continue; // 损坏行（尾读窗首行半行截断同族）继续扫描
    }
  }
  return undefined;
}

export class ChatPanel implements vscode.WebviewViewProvider {
  public static readonly viewType = "sdysyhj.chatView";

  private view: vscode.WebviewView | null = null;
  private readonly disposables: vscode.Disposable[] = [];
  private readonly actions: HostActions;

  // ---------- Issue #53 阶段四：会话侧栏宿主侧数据源 ----------

  /**
   * 会话目录监视器（与桥内当前会话文件监视器同类型、不同目标）：track 面向整个工作区会话目录
   * ——目录 mtime/size 变化恰覆盖「外部创建/删除/重命名会话」（FR-SESS-02 列表实时更新的
   * 事件源）；单文件监视由桥内既有 watcher 保留（FR-SESS-07 外部修改提示，两者职责互不重叠）。
   * 资源面：单一 interval，dispose 随面板生命周期回收；触发面均为低频事件，推送不做去重
   * （快照须携最新 modifiedAt 供 webview 相邻帧差分，见 pushSessionsList）。
   */
  private readonly sessionsWatcher: SessionFileWatcher;
  /** 当前活动会话 id（侧栏高亮/状态点域）。 */
  private activeSessionId: string | null = null;
  /** 已从 session_reset 获权威活动会话 id（true 后停用启动续接推断）。 */
  private activeSessionAuthoritative = false;

  // ---------- Issue #76：@ 文件补全宿主供给面 ----------

  /** webview 已请求过文件列表（true 后 visibleTextEditors 变更才增量重推；未请求零推送）。 */
  private fileListPushed = false;
  /** 增量重推在途标志（防 visibleTextEditors 连续变更期间重入叠加；完成后复位）。 */
  private fileListPushInFlight = false;
  /** Issue #193：watcher 事件 debounce 定时器（null = 空闲；dispose 随面板回收零残留）。 */
  private fileWatcherDebounceTimer: ReturnType<typeof setTimeout> | null = null;

  // ---------- Issue #58 C-⑩：! Shell 直通宿主执行通道 ----------

  /** shell 在途标志（独立 in-flight——自主裁决留痕：不复用 #46 sessionOpInFlight，该守卫属会话
   * 重建域而 shell 独立于 pi 子进程（pi turn 运行中可并存执行）；仅防 shell 自身并发重入。
   * 在途重复触发吞并 + toast 提示（#46 吞并语义同构）。 */
  private shellInFlight = false;
  /** Issue #62/R-52 F-3（#58 核验报告非阻塞项承接）：shell 在途期间 session_reset 已达
   * （会话切换钩子置位）——迟达结果仅本地查看回发（runShell finish/error 处消费），
   * 旧会话的 shell 输出不随新会话消息入上下文（webview 侧 session_reset 清 shellOutputs
   * 的宿主侧兑底，原缺口 = 结果卡落新会话视图且 includeInContext 对新会话生效）。 */
  private shellSessionChanged = false;
  /** shell 执行序（宿主单源执行 id：shell-1…）。 */
  private shellSeq = 0;

  // ---------- Issue #130：模型列表空态自动补推宿主面 ----------

  /** 非空 models_list 已推送（request_models/监视器共源置位；监视器防重复推送停条件）。 */
  private modelsNonEmptyPushed = false;
  /** 启动监视器在途定时器（null = 空闲/已收尾；ready 重发防双启）。 */
  private modelsMonitorTimer: ReturnType<typeof setTimeout> | null = null;
  /** Issue #171/R-91（批 M5/第 60 轮）：图片暂存生命周期追踪集——dispose 随面板回收
   * （运行期不删:发送前 chip 引用与 imagePaths 组帧依赖文件在位;面板关闭即清零残留）。 */
  private readonly attachedImagePaths = new Set<string>();

  // ---------- Issue #138：新会话默认模型配置（sdysyhj.defaultModel）宿主面 ----------

  /** Issue #138：未命中一次性提示已发（面板生命周期内存态——不持久化：避免配置外新存储面；
   *  重载窗口后可再提示一次；正文「一次性提示（不重复打扰）」最小可判实现，留痕任务单 §1）。 */
  private defaultModelMissPrompted = false;

  constructor(
    private readonly context: vscode.ExtensionContext,
    /** Issue #200（批 P7·阶段一）：单实例（PiBridge——既有测试/单会话路径零变化）或桥池
     *  （BridgePool——多会话装配面）。所有消费点经 activeBridge() 访问器归一。 */
    private readonly bridge: PiBridge | BridgePool,
    private readonly logger: Logger,
    private readonly getConfig: () => SdysyhjConfig,
    /** 工作区绑定目录（FR-FILE-01） */
    private readonly cwd: string,
    /** 无工作区打开时为 true：允许聊天，提示文件工具受限 */
    private readonly noWorkspace: boolean,
    private readonly sessionsRoot?: string,
    private readonly getStartupError: () => StartupError | null = () => null,
    /** Issue #58 C-⑩：shell 直通 spawn 函数（测试注入用；缺省 = child_process.spawn 直跑） */
    private readonly shellSpawn: ShellSpawnFn = (command, options) => childProcess.spawn(command, options)
  ) {
    this.actions = createHostActions({
      bridge: this.activeBridge() ?? (undefined as unknown as PiBridge),
      logger: this.logger,
      cwd: this.cwd,
      ...(this.sessionsRoot ? { sessionsRoot: this.sessionsRoot } : {}),
      post: (message) => this.post(message),
      reveal: () => this.reveal(),
    });
    // Issue #200（批 P7·阶段一）：hostActions 桥面为构造期固定引用（hostActions.ts 不在本批
    // 写域）——池形态对桥引用敏感的入口（showHistory 内 switchSession / showRenameInput 内
    // getModelInfo+renameSession）以面板侧覆写承接：QuickPick/输入框呈现与 hostActions 同源
    // 口径（同文案同守卫），桥面改走活动实例/池路由；单实例形态零变化（覆写体仅在池形态挂接）。
    if (this.isPool) {
      const base = this.actions;
      this.actions = {
        ...base,
        showHistory: (): Promise<void> => this.poolShowHistory(),
        showRenameInput: (): Promise<void> => this.poolShowRenameInput(),
      };
    }
    // Issue #200（批 P7·阶段一）：桥池装配面——事件转发域不重构（阶段二 #201 域）。
    // 池形态 = 池统一事件流入面（onPoolBridgeEvent）逐事件门控（非活动实例事件静默——
    // 后台 run 不推 webview）；单实例形态 = 既有 onAny 直连（行为零变化，向下兼容）。
    // 权威活动桥引用在构造期固定（PiBridge）或随池活动指针活取（BridgePool——
    // hostActions 桥面同源经 activeBridge() 归一）。
    if (this.isPool) {
      // 池内事件转发：onActiveChange 时桥 pointer 变化，事件订阅面在池内已建（registerEntry
      // onAny）——本面板经 onPoolBridgeEvent 接收全部池实例事件并按 active 判据门控转发。
    } else {
      this.disposables.push(new vscode.Disposable(this.singleBridge.onAny((event) => this.post(event))));
      this.disposables.push(
        new vscode.Disposable(
          this.singleBridge.onAny((event) => this.handleSessionListEvent(event))
        )
      );
    }
    // 阶段四：会话目录监视器（复用既有 SessionFileWatcher 能力，零新建存储）；随扩展生命周期
    // 轮询（桥内当前会话文件 watcher 同款口径），dispose 随面板回收。activeSessionId 于 ready
    // 时以 mostRecentSession 启动续接推断（FR-SESS-03 续接最近会话；推断窗漂移面如实登记任务单
    // §断点），首个 session_reset 后由事件权威承接（activeSessionAuthoritative）。
    this.sessionsWatcher = new SessionFileWatcher({
      onExternalChange: () => this.pushSessionsList(),
    });
    this.sessionsWatcher.track(this.sessionsDir());
    this.sessionsWatcher.start();
    this.disposables.push(this.sessionsWatcher);
    // Issue #76：「打开」组增量推送——visibleTextEditors 变更即重推全帧 file_list
    // （单消息承载双组：打开组 = 事件新鲜度面，工作区组随帧重取；仅在 webview 首次
    // file_list_request 后激活，未请求过零推送）。事件低频（编辑器开/关/切换），
    // fileListPushInFlight 防连发重入叠加。
    this.disposables.push(
      vscode.window.onDidChangeVisibleTextEditors(() => {
        if (!this.fileListPushed) return; // webview 未请求过文件列表 → 零增量推送
        void this.pushFileList();
      })
    );
    // Issue #193：@ 文件补全文件系统 watcher 增量通道——新建/变更/删除文件（终端 touch/
    // 模型 write 工具/外部进程落盘）不在 visibleTextEditors 事件域（原增量通道盲区，报障
    // 根因）：createFileSystemWatcher 三事件（onDidCreate/onDidChange/onDidDelete）→
    // 300ms debounce 合并 → pushFileList 全帧重推（复用 fileListPushInFlight 防重入 +
    // fileListPushed 激活守卫——首帧请求前零推送，file_list_request 首帧语义零变化）。
    // 范围声明：仅工作区组数据源（打开组 visibleTextEditors 既有通道零变化）；无工作区
    // （noWorkspace）不注册——findFiles 空集零数据源，且免监听用户主目录全树（研发定夺
    // 留痕任务单 §1）。dispose 随 disposables 回收 + debounce 定时器显式清场（零残留）。
    if (!this.noWorkspace) {
      const fileWatcher = vscode.workspace.createFileSystemWatcher(FILE_WATCHER_GLOB);
      const onFsEvent = (uri: vscode.Uri): void => this.onFileListWatchEvent(uri.fsPath);
      this.disposables.push(
        fileWatcher,
        fileWatcher.onDidCreate(onFsEvent),
        fileWatcher.onDidChange(onFsEvent),
        fileWatcher.onDidDelete(onFsEvent)
      );
    }
    this.disposables.push(
      vscode.window.registerWebviewViewProvider(ChatPanel.viewType, this, {
        webviewOptions: { retainContextWhenHidden: true },
      })
    );
  }

  // ---------- WebviewViewProvider ----------

  resolveWebviewView(webviewView: vscode.WebviewView): void {
    this.view = webviewView;
    const webview = webviewView.webview;
    webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(this.context.extensionUri, "media")],
    };
    webview.html = this.getHtml(webview);
    webview.onDidReceiveMessage(
      (raw) => {
        void this.handleWebviewMessage(raw);
      },
      undefined,
      this.disposables
    );
  }

  // ---------- Issue #200（批 P7·阶段一）：桥池装配面（activeBridge 归一 + 池事件门控） ----------

  /** 池形态判定（构造期固定——单实例/池两形态零动态互转；BridgePool 结构性判据：
   *  activeBridge 只读属性为池独有成员（PiBridge 无同名成员——结构窄化零 instanceof
   *  依赖，两形态构造类型即权威）。 */
  private get isPool(): boolean {
    return typeof (this.bridge as BridgePool).activeBridge === "object";
  }

  /** 单实例形态窄化访问器（isPool = false 时构造类型即 PiBridge）。 */
  private get singleBridge(): PiBridge {
    return this.bridge as PiBridge;
  }

  /** 池形态窄化访问器（isPool = true 时构造类型即 BridgePool）。 */
  private get pool(): BridgePool {
    return this.bridge as BridgePool;
  }

  /**
   * 活动桥归一访问器（所有桥消费点单源）：
   * - 单实例：返回构造传入的 PiBridge（行为零变化——向下兼容验收 ⑥）。
   * - 池：返回池活动指针实例（非活动实例事件静默面由池事件门控独立承担，本访问器
   *   只服务操作面——sendPrompt/abort/listModels 等均应落在当前活动会话）。
   *   池无活动实例（activateInitial 启动失败——运行时不可用）：返回 null，
   *   调用面 ready 时已由 startupError 错误卡承接，操作面经 requireBridge 守卫归零。
   */
  private activeBridge(): PiBridge | null {
    return this.isPool ? (this.bridge as BridgePool).activeBridge : (this.bridge as PiBridge);
  }

  /** 操作面守卫：无活动桥（启动失败路径）时发可行动错误并返回 null（零未定义崩溃）。
   *  Issue #201（批 P8·阶段二）：归 requireRoutedBridge(undefined) 单源（行为零变化）。 */
  private requireBridge(): PiBridge | null {
    return this.requireRoutedBridge(undefined);
  }

  /**
   * Issue #201（批 P8·阶段二）：动作路由目标解析——WebviewToHost 动作消息可选 sessionId
   * 指定目标会话：池内命中 → 该实例（含非活动——可对非活动会话发起动作[Issue 正文③
   * 「多 tab 并行操作」同感]）；缺省 → 活动实例（正文④向下兼容——旧消息零破坏）；
   * 池内未命中 → 活动实例回退（陈旧/已驱逐引用兑底，不静默丢动作——日志留痕）。单实例
   * 形态恒单桥（sessionId 零路由效果）。路由动作族 = prompt/abort/set_model/
   * refresh_session/request_compact（会话作用域桥操作；数据拉取族[request_models 等]
   * 与会话管理族[new_session/switch_session]留活动/池路径——作用域定夺留痕任务单 §1）。
   */
  private resolveActionBridge(sessionId: string | undefined): PiBridge | null {
    if (!this.isPool || sessionId === undefined) return this.activeBridge();
    const targeted = this.pool.getBridge(sessionId);
    if (targeted !== null) return targeted;
    this.logger.info(`动作路由目标会话不在池内（回退活动会话）：sessionId=${sessionId}`);
    return this.activeBridge();
  }

  /** 操作面守卫（路由版单源）：resolveActionBridge 解析目标 → 无可用实例时发可行动
   *  错误并返回 null（requireBridge 既有错误面同文同源）。 */
  private requireRoutedBridge(sessionId: string | undefined): PiBridge | null {
    const bridge = this.resolveActionBridge(sessionId);
    if (bridge === null) {
      this.post({
        kind: "error",
        message: "pi 运行时尚未就绪（无活动会话实例）。",
        hint: "请检查 sdysyhj.piRuntime / sdysyhj.piPath 设置，或重载窗口。",
      });
      return null;
    }
    return bridge;
  }

  /**
   * Issue #200（批 P7·阶段一）：池事件流入面（池内全部实例事件逐个透传——非活动实例
   * 静默，Issue 验收 ③「事件流入池但不推 webview」）。
   * Issue #201（批 P8·阶段二）：转发按源分派升级——活动实例消息照推且携路由字段
   * sessionId（= 池活动指针会话键——webview 消息分区[接收域 #202]与动作路由回址的
   * 数据源；session_reset 成员自带权威 sessionId 载荷不覆写）；非活动实例事件聚合为
   * 侧栏运行态快照（pushBackgroundActivitySnapshot——不推全量消息流[带宽纪律]；
   * 阶段一「非活动静默」语义按 Issue #201 正文升级为「静默 → 聚合快照帧」）。
   * 调用方 = extension.ts 池 onBridgeEvent 回调（active 判据由池在事件到达时点取值——
   * active=true ⟺ 事件源 = 池活动指针实例，故路由字段值 = activeSessionId 零二次传递）。
   */
  onPoolBridgeEvent(event: BridgeEvent, active: boolean): void {
    if (!this.isPool) return; // 单实例形态零到达（构造面未接线）
    if (!active) {
      // 非活动实例事件 → 聚合快照（零消息帧转发——两会话事件流互不串扰的兑底面）
      this.pushBackgroundActivitySnapshot();
      return;
    }
    const sessionId = this.pool.activeSessionId ?? undefined;
    // session_reset 自带权威 sessionId（新会话键承接）——不覆写；其余成员附池键路由字段
    this.post(event.kind === "session_reset" ? event : { ...event, ...(sessionId !== undefined ? { sessionId } : {}) });
    this.handleSessionListEvent(event);
  }

  // ---------- Issue #201（批 P8·阶段二）：非活动会话事件聚合（侧栏运行态快照面） ----------

  /** 最近一次聚合快照帧指纹（JSON 串——帧内容零变化零推送[带宽纪律]）。 */
  private lastActivityFrameFingerprint = "";

  /**
   * Issue #201：非活动会话事件聚合快照推送（session_activity 全量替换帧）——池内全部
   * 非活动会话逐条聚合态（runState/messageCount 自实例内存权威快照读取，零 RPC——
   * 无逐事件 attribution 依赖：任意非活动事件到达即全量重算，快照恒权威）；帧内容未变
   * 零推送（去重——带宽纪律：非活动事件流不进 webview，仅聚合态变化成帧）。
   * 触发面：①非活动实例事件流入（onPoolBridgeEvent active=false）；②会话切换/新建后
   * 指针迁移（routeSwitchSession/newSessionWithDefaultModel——含 LRU 驱逐后帧同步重算：
   * 被驱逐会话退出快照帧）。消费面 = #202 侧栏运行态 UI 渲染（本批零预埋——webview
   * 对未知成员静默忽略）。
   */
  private pushBackgroundActivitySnapshot(): void {
    if (!this.isPool) return;
    const pool = this.pool;
    const activeId = pool.activeSessionId;
    const sessions = pool
      .sessionIds()
      .filter((id) => id !== activeId)
      .map((id) => {
        const bridge = pool.getBridge(id);
        return {
          sessionId: id,
          state: (bridge?.getRunState() ?? "idle") as RunState,
          messageCount: bridge?.getUiMessages().length ?? 0,
        };
      });
    const fingerprint = JSON.stringify(sessions);
    if (fingerprint === this.lastActivityFrameFingerprint) return; // 帧内容零变化 → 零推送
    this.lastActivityFrameFingerprint = fingerprint;
    this.post({ kind: "session_activity", sessions });
  }

  /** 桥事件驱动的会话列表刷新（阶段四既有逻辑提取单源——两装配形态共源消费）。 */
  private handleSessionListEvent(event: BridgeEvent): void {
    if (event.kind === "session_reset") {
      this.activeSessionAuthoritative = true; // 权威承接后停用启动续接推断
      // Issue #62/R-52 F-3：会话切换复位 shell 在途守卫——原无 session_reset 钩子，
      // 执行中切会话（≤30s 窗）新会话首条 shell 被旧在途吞并；复位后新会话可即时执行
      // （旧 child 照常收敛回发，迟达结果按 shellSessionChanged 仅本地查看）。
      if (this.shellInFlight) this.shellSessionChanged = true;
      this.shellInFlight = false;
    }
    if (event.kind === "session_reset" || event.kind === "session_name" || event.kind === "external_change") {
      this.pushSessionsList(event.kind === "session_reset" ? event.sessionId : undefined);
    }
  }

  /**
   * Issue #200（批 P7·阶段一）：会话切换路由（池形态入口）——
   * - 池内命中：指针换向零 RPC 零延迟（Issue 验收 ①），随后权威快照合成回推 webview
   *   （session_reset + history_loaded + model_info + run_state + usage_info——与冷启后
   *   webview ready 重建同源面；快照来自目标实例池内存量，零 RPC）。
   * - 池外冷启：pool.switchSession 起新实例（--session 目标入池，LRU 保上限）→ 指针换向
   *   → 快照回推（Issue 验收 ②）；冷启失败原样上抛（guard error 卡承接，指针不动）。
   * - 单实例形态：既有 bridge.switchSession 同一 RPC 通道（行为零变化——阶段四原路径）。
   */
  private async routeSwitchSession(sessionPath: string): Promise<void> {
    if (!this.isPool) {
      await this.singleBridge.switchSession(sessionPath);
      return;
    }
    const targetId = sessionPathId(sessionPath);
    const pool = this.pool;
    // 池外冷启先行（池内命中与否由池判定——两分支统一入口）
    const result = await pool.switchSession(sessionPath, targetId);
    this.pushActiveBridgeSnapshot(result.bridge);
    // Issue #201（批 P8·阶段二）：指针迁移后同步重算非活动聚合快照（被切离会话入帧 /
    // 新活动会话出帧 / LRU 驱逐会话退出帧——切换单点覆盖全部迁移面）
    this.pushBackgroundActivitySnapshot();
    if (result.kind === "in-pool") {
      this.logger.info(`池内会话切换零 RPC：${sessionPath}`);
    } else {
      this.logger.info(`池外会话冷启入池：${sessionPath}`);
    }
  }

  /** 活动桥权威快照合成回推（池内切换/冷启后统一兑底——webview 视图重建面）。 */
  private pushActiveBridgeSnapshot(bridge: PiBridge): void {
    const info = bridge.getModelInfo();
    this.post({ kind: "session_reset", sessionId: bridge.currentSessionId, name: info.sessionName });
    this.post({ kind: "model_info", model: info.model, thinkingLevel: info.thinkingLevel, sessionName: info.sessionName });
    this.post({ kind: "usage_info", ...bridge.getUsageInfo() });
    this.post({ kind: "run_state", state: bridge.getRunState() });
    this.post({ kind: "history_loaded", messages: bridge.getUiMessages() });
  }

  /**
   * Issue #200（批 P7·阶段一）：池形态会话历史 QuickPick（hostActions.showHistory 同源呈现，
   * 选中后改走池路由 routeSwitchSession——池内零 RPC / 池外冷启入池）。
   */
  private async poolShowHistory(): Promise<void> {
    const sessions = listSessions(this.cwd, this.sessionsRoot);
    if (sessions.length === 0) {
      void vscode.window.showInformationMessage("Sdysyhj：当前工作区暂无历史会话。");
      return;
    }
    const items = sessions.map((s) => ({
      label: `$(comment-discussion) ${s.title}`,
      description: `${new Date(s.modifiedAt).toLocaleString()} · ${s.messageCount} 条消息`,
      detail: s.name ? s.path : undefined,
      sessionPath: s.path,
    }));
    const picked = await vscode.window.showQuickPick(items, {
      placeHolder: "选择会话切换（上下文将完整恢复）",
      matchOnDescription: true,
      matchOnDetail: true,
    });
    if (!picked) return;
    await this.guard(() => this.routeSwitchSession(picked.sessionPath), "切换会话失败");
  }

  /** Issue #200（批 P7·阶段一）：池形态重命名（活动实例面——hostActions 固定引用指不到指针后续实例）。 */
  private async poolShowRenameInput(): Promise<void> {
    const active = this.activeBridge();
    if (!active) return;
    const current = active.getModelInfo().sessionName;
    const name = await vscode.window.showInputBox({
      prompt: "会话名称",
      value: current,
      placeHolder: "例如：重构鉴权模块",
    });
    if (name === undefined) return;
    await this.guard(async () => {
      await active.renameSession(name.trim());
    }, "重命名会话失败");
  }

  /** 供命令/菜单调用：聚焦并显示聊天面板。 */
  reveal(): void {
    void vscode.commands.executeCommand(`${ChatPanel.viewType}.focus`);
  }

  /** 右键“发送到 Pi”（FR-FILE-03）：hostActions 委托（行为零变化）。 */
  sendToPi(uri?: vscode.Uri): void {
    this.actions.sendToPi(uri);
  }

  // ---------- 面板操作（命令入口复用；hostActions 同名委托） ----------

  async showHistory(): Promise<void> {
    await this.actions.showHistory();
  }

  async showModelPicker(): Promise<void> {
    await this.actions.showModelPicker();
  }

  async showThinkingPicker(): Promise<void> {
    await this.actions.showThinkingPicker();
  }

  async showRenameInput(): Promise<void> {
    await this.actions.showRenameInput();
  }

  // ---------- 内部 ----------

  private async handleWebviewMessage(raw: unknown): Promise<void> {
    if (!isHostToWebview(raw)) return;
    const msg = raw as unknown as WebviewToHost;
    switch (msg.kind) {
      case "ready": {
        this.pushWebviewConfig();
        const startupError = this.getStartupError();
        if (startupError) {
          this.post({ kind: "error", message: startupError.message, hint: startupError.hint });
          this.post({ kind: "run_state", state: "error", detail: startupError.message });
        } else if (this.noWorkspace) {
          this.post({
            kind: "toast",
            text: "未打开工作区：仍可聊天，但文件工具受限（cwd = 用户主目录）。",
          });
        }
        const readyBridge = this.activeBridge();
        if (readyBridge) {
          const info = readyBridge.getModelInfo();
          this.post({ kind: "model_info", model: info.model, thinkingLevel: info.thinkingLevel, sessionName: info.sessionName });
          this.post({ kind: "usage_info", ...readyBridge.getUsageInfo() });
          this.post({ kind: "run_state", state: readyBridge.getRunState() });
          this.post({ kind: "history_loaded", messages: readyBridge.getUiMessages() });
        }
        // Issue #53 阶段四：ready 后主动推首帧会话列表（勿等 watcher 事件才填侧栏）；
        // activeSessionId 未获 session_reset 权威值前以 mostRecentSession 启动续接推断
        // （FR-SESS-03 续接最近会话；推断窗漂移面登记任务单 §断点）
        if (!this.activeSessionAuthoritative) {
          this.activeSessionId = mostRecentSession(this.cwd, this.sessionsRoot)?.id ?? null;
        }
        this.pushSessionsList();
        // Issue #130：panel ready 后启动一次性模型可用性监视器（指数退避轮 listModels，
        // 观察到非空即补发 models_list——auth 后补场景下用户无需重开菜单/重载窗口）。
        this.startModelsMonitor();
        break;
      }
      case "prompt":
        await this.guard(async () => {
          // Issue #171（批 M5）：图片附件通道②——imagePaths 非空时以 pi @file 引用语法
          // 拼入消息文本（pi CLI @path 语义：首提示携带图片；宿主侧消费裁决 §0 留痕）。
          const text = msg.imagePaths?.length
            ? `${msg.text}\n${msg.imagePaths.map((ip) => `@${ip}`).join(" ")}`
            : msg.text;
          // Issue #203（微批）：@dir/ 目录引用原文透传——#196 宿主展开组帧退役（人类口径
          // 「只需要在上下文中给文件夹路径」；pi read 对目录 EISDIR → 模型自转 bash ls，
          // 零宿主干预）；@dir/ chip 插入语义不变（#196 交互面零变化，仅发送语义改直发）。
          // Issue #201（批 P8·阶段二）：prompt 入路由动作族——requireRoutedBridge 按可选
          // sessionId 路由目标实例（缺省 = 活动[语义零变化]；可对非活动会话发起动作）。
          await this.requireRoutedBridge(msg.sessionId)?.sendPrompt(text, msg.mode);
        }, "发送失败");
        break;
      case "attach_image": {
        // Issue #171（批 M5）：图片附件通道①——dataUrl 暂存临时文件后 image_ref 回发
        // （webview 以 path 建 chip + imagePaths 组帧；失败回执 ok 面即 webview 静默
        // 丢弃——15s 待兑底同侧）。任务单 §0 宿主承接面。
        await this.saveImageAttachment(msg.requestId, msg.dataUrl, msg.name);
        break;
      }
      case "request_prompt_suggestion": {
        // Issue #172（批 M5）：空态 ghost 后续提示——宿主 one-shot pi 调用生成（模型 =
        // 当前会话模型 getModelInfo().model 透传 --model；上下文 = getMessages 最近一轮；
        // 失败静默不回发——webview requestId 竞态丢弃契约）。任务单 §0 宿主承接面。
        await this.generatePromptSuggestion(msg.requestId);
        break;
      }
      case "abort":
        // Issue #201（批 P8·阶段二）：abort 入路由动作族（sessionId 可选路由目标——
        // 缺省 = 活动实例，语义零变化）
        await this.guard(() => this.requireRoutedBridge(msg.sessionId)?.abort(), "中止失败");
        break;
      case "open_history":
        await this.showHistory();
        break;
      case "new_session":
        // Issue #138：新建会话两入口（webview 消息 + 命令面板 sdysyhj.newSession）收敛单源——
        // bridge.newSession 后按 sdysyhj.defaultModel 应用默认模型（空 = 不干预零行为变化）。
        await this.newSessionWithDefaultModel();
        break;
      // Issue #83：switch_model/switch_thinking 消息处理退役——webview 状态行 click/dblclick
      // 双派发源已删（状态行转纯展示）；协议成员保留作兼容窗口（WebviewToHost 联合成员在位，
      // 零路由命中即 default 静默忽略，禁改协议）。QuickPick 通道保留：sdysyhj.switchModel/
      // switchThinking 命令 → showModelPicker/showThinkingPicker（extension.ts 注册面不动）。
      case "rename_session":
        await this.showRenameInput();
        break;
      case "insert_file_ref":
        // Issue #76：insert_file_ref 语义收编（原「请求宿主弹 QuickPick」随 showFilePicker
        // 退役——@ 触发已改 webview 侧行内弹层）。现承载 = 拖拽投放跨源路径上报：工作区内 →
        // file_ref(source:"drop") 相对路径回发（仅入 att-chip）；工作区外 → toast。
        // 旧 webview 无 path 形态（协议兼容一版）：零动作留痕。
        if (typeof msg.path === "string" && msg.path.length > 0) {
          const rel = this.actions.resolveDroppedPath(msg.path);
          if (rel === null) {
            this.post({ kind: "toast", text: `仅支持工作区内文件：${firstLine(msg.path, 80)}` });
          } else {
            this.logger.info(`拖拽投放附件（Issue #76）：${rel}`);
            this.post({ kind: "file_ref", path: rel, source: "drop" });
          }
        } else {
          this.logger.info("忽略旧版无路径 insert_file_ref（Issue #76 兼容面：QuickPick 已退役）");
        }
        break;
      case "file_list_request": {
        // Issue #76：@ 文件补全首帧全量拉取（每 webview 会话恰一次；渐进过滤本地承担）。
        // 后续帧 = visibleTextEditors 变更增量重推（pushFileList 增量通道）。
        await this.guard(async () => {
          this.pushFileList();
        }, "读取文件列表失败");
        break;
      }
      case "request_commands": {
        // FR-CMD-03 ⑤：不可用/空 → 空列表回发，webview 不显示菜单
        const commands = (await this.requireBridge()?.listCommands()) ?? [];
        this.post({ kind: "commands", commands });
        break;
      }
      case "request_models": {
        // FR-MOD-01③：底部内联选择器的列表数据（与状态栏/命令面板入口同一通道 listModels）
        // Issue #130：空结果请求内退避重试（500/1500ms 两档，任一非空即回发；仍空如实回空）。
        // Issue #78：翻译层全量透传（pi Model → ModelSummary 一对一映射）——富信息四字段
        // （contextWindow/cost.input/output/input 模态）在此前被丢弃（chatPanel 翻译层丢弃面）；
        // cost/input 未入 bridge ModelInfo 类型面 → 本地结构性拓宽（protocol.ts 不在本批写域，
        // pi-ai types.d.ts 亲证字段名对齐），缺省静默不携带（旧 pi 不发 → webview chip 不渲染）。
        await this.requestModelsWithRetry();
        break;
      }
      case "set_model_pin": {
        // Issue #132：行内 pin/unpin —— 校验 → 更新 sdysyhj.pinnedModels（Global 作用域）
        // → 回发 model_pin_result + pushWebviewConfig 既有广播通道（零新建存储）。失败回发
        // ok:false（webview 即时回滚 + toast；30s 超时兑底）——不经 guard error 卡：回执通道
        // 自带失败面，避免双错误面叠加（裁决留痕：任务单 TASK-074 §2-#132）。
        await this.applyModelPin(msg);
        break;
      }
      case "render_diagnostics": {
        // Issue #144（批 M3a）：渲染性能诊断宿主消费（r28 VF-1 承接闭环——任务单 §6-1 声明性
        // 移交补齐）：debug 级 logger 留痕（stall 触发面升 warn 级便于诊断）——webview 侧纯
        // 上报通道，零回执零状态面。
        this.logger[msg.reason === "stall" ? "warn" : "debug"](
          `渲染诊断（Issue #144，${msg.reason}）：排干 rAF=${msg.counters.rafDrains}/兜底=${msg.counters.fallbackDrains} 慢帧=${msg.counters.slowFrames} 卡顿=${msg.counters.stalls} 合并=${msg.counters.mergedDeltas} 队列峰值=${msg.counters.maxQueueDepth}`
        );
        break;
      }
      case "open_workspace_file": {
        // Issue #153（批 M3b）：工作区路径链接点击——markdown 非白名单链接 → data-file-path
        // 可点 span → 本消息回宿主 → 解析工作区根打开文件（TASK-077 §6-1 宿主路由移交总调度
        // 承接：相对/绝对路径归一 → workspace.findFiles/文件系统探测 → showTextDocument；
        // 不存在/不可打开 → statusMessage 提示，零 guard error 卡（回执面 = VS Code 原生通知）。
        await this.openWorkspaceFileFromLink(msg.path);
        break;
      }
      case "set_model": {
        // Issue #135：乐观更新失败回滚通道——失败经 set_model_failed 回发（webview 回滚乐观态
        // + toast，文案沿用既有「切换模型失败」族），不再叠 guard error 卡（回执通道自带失败面，
        // #132 双错误面去重同构）；错误详情入日志留痕 + detail 携 toast 可行动面。
        // Issue #201（批 P8·阶段二）：set_model 入路由动作族（sessionId 可选路由目标——
        // 缺省 = 活动实例，语义零变化）。
        try {
          await this.requireRoutedBridge(msg.sessionId)?.setModel(msg.provider, msg.modelId);
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          this.logger.error(`切换模型失败（Issue #135）：${message}`);
          this.post({ kind: "set_model_failed", provider: msg.provider, modelId: msg.modelId, detail: message });
        }
        break;
      }
      case "open_settings":
      case "request_settings":
        // Issue #59：open_settings 语义升级——⚙ 入口不再跳转系统设置，webview 内置设置屏
        // 由 settings_state 权威快照填充（双轨同源：VS Code 原生设置 UI 保留为存储层，
        // 两轨读同一 vscode.workspace 配置面，零新建存储）；request_settings = 同一读取通道
        // （设置屏重开/手动刷新重取快照）。写入后亦经 pushSettingsState 回读闭环（读写即时生效）。
        this.pushSettingsState();
        break;
      case "update_setting":
      case "reset_setting": {
        // Issue #59：settings 写入面（作用域路由三规则：②写目标作用域按序未显式→明确指定；
        // ③无工作区 → workspace 目标降级 global；重读回推 settings_state 保证双轨一致）。
        await this.guard(async () => {
          const scope = this.resolveSettingsScope(msg.scope);
          const value = msg.kind === "update_setting" ? msg.value : undefined;
          await vscode.workspace
            .getConfiguration("sdysyhj")
            .update(msg.key, value, scope === "workspace" ? vscode.ConfigurationTarget.Workspace : vscode.ConfigurationTarget.Global);
          this.logger.info(
            `设置更新（Issue #59）：${msg.key} → ${value === undefined ? "（重置）" : typeof value === "string" ? value : JSON.stringify(value)} @${scope}`
          );
          this.pushSettingsState();
          // 读写即时生效（webview 消费面）：config 消息承载四字段重推，面板内行为面同步收敛
          if (SETTINGS_CONFIG_PUSH_KEYS.has(msg.key)) this.pushWebviewConfig();
        }, "设置更新失败");
        break;
      }
      case "request_thinking_levels": {
        // Issue #60：thinkingDefault 实拉 combobox 选项面 —— 桥层 listThinkingLevels（与状态栏/
        // 命令面板 thinking 选择器同一 RPC get_available_thinking_levels）；未就绪/空 → 空列表回发
        //（webview combobox 退化为纯文本输入，建议面缺席不阻塞自由输入）。失败经 guard error 卡承接。
        let levels: string[] = [];
        await this.guard(async () => {
          levels = await (await this.requireBridge()?.listThinkingLevels()) ?? [];
        }, "读取 thinking 等级失败");
        this.post({ kind: "thinking_levels", levels });
        break;
      }
      case "browse_setting_path": {
        // Issue #60：piPath 路径浏览 —— vscode.window.showOpenDialog 宿主通道（单文件选择）；
        // 结果经 settings_path_picked 回发，写入提交仍由 webview 走既有 update_setting 通道
        //（作用域路由三规则/回读闭环零新增语义）；取消 = path:null（零写入）。仅路径字段
        // piPath 在位（未知键零动作不杜撞）。
        await this.guard(async () => {
          if (msg.key !== "piPath") return;
          const picked = await vscode.window.showOpenDialog({
            canSelectMany: false,
            canSelectFiles: true,
            canSelectFolders: false,
            openLabel: "选择",
            title: "选择 pi 可执行文件",
          });
          this.post({ kind: "settings_path_picked", key: msg.key, path: picked?.[0]?.fsPath ?? null });
        }, "浏览选择失败");
        break;
      }
      case "open_external":
        void vscode.env.openExternal(vscode.Uri.parse(msg.url));
        break;
      case "refresh_session":
        // Issue #201（批 P8·阶段二）：refresh_session 入路由动作族（sessionId 可选路由目标）
        await this.guard(() => this.requireRoutedBridge(msg.sessionId)?.reloadHistory(), "刷新会话失败");
        break;
      case "copy_output": {
        await this.actions.copyOutput(msg.toolCallId);
        break;
      }
      case "switch_session":
        // 阶段四：侧栏点击切换 —— 既有 bridge.switchSession 同一 RPC 通道（QuickPick 同源；
        // #46 防重入由桥 sessionOpInFlight 覆盖三入口，宿主零新增守卫）；
        // Issue #200（批 P7·阶段一）：池形态改走 routeSwitchSession（池内零 RPC 换向 / 池外冷启
        // 入池），单实例形态保持原通道（行为零变化）
        await this.guard(() => this.routeSwitchSession(msg.sessionPath), "切换会话失败");
        break;
      case "request_compact":
        // Issue #58 B-⑧：一键压缩 —— 宿主路由桥层 compact 通道（#46 防重入由桥
        // sessionOpInFlight 覆盖，宿主零新增守卫；失败 = error 卡承接，成功 = compaction 事件 toast）
        // Issue #201（批 P8·阶段二）：request_compact 入路由动作族（sessionId 可选路由目标）
        await this.guard(() => this.requireRoutedBridge(msg.sessionId)?.compact(), "上下文压缩失败");
        break;
      case "run_shell":
        // Issue #58 C-⑩：! shell 直通 —— 宿主 child_process 工作区直跑（不入 pi 子进程；
        // 独立 shellInFlight 守卫与 pi turn 并存安全；结果经 shell_result 回发输出卡）
        this.runShell(msg.command, msg.includeInContext);
        break;
      default:
        break;
    }
  }

  // ---------- Issue #130：模型列表空态自动补推（request_models 重试 + 启动监视器宿主面） ----------

  /** listModels 安全包装：RPC 失败收敛为空列表 + 日志留痕（不炸消息循环；空与失败同走补推路径）。 */
  private async fetchModelsSafe(): Promise<RichModelInfo[]> {
    try {
      return (await this.requireBridge()?.listModels()) as RichModelInfo[];
    } catch (err) {
      this.logger.warn(`listModels 失败（Issue #130 补推面按空处理）：${err instanceof Error ? err.message : String(err)}`);
      return [];
    }
  }

  /** Issue #78 翻译层（RichModelInfo → ModelSummary 一对一映射；缺省字段静默不携带）。 */
  private toModelSummaries(models: RichModelInfo[]): ModelSummary[] {
    return models.map((m) => ({
      id: m.id,
      provider: m.provider,
      name: m.name,
      reasoning: m.reasoning,
      ...(typeof m.contextWindow === "number" ? { contextWindow: m.contextWindow } : {}),
      ...(typeof m.cost?.input === "number" ? { costInput: m.cost.input } : {}),
      ...(typeof m.cost?.output === "number" ? { costOutput: m.cost.output } : {}),
      ...(Array.isArray(m.input) ? { inputs: m.input } : {}),
    }));
  }

  /** Issue #130：models_list 组帧单源（request_models/监视器共源；非空置位防重推标志）。 */
  private postModelsList(models: RichModelInfo[]): void {
    const summaries = this.toModelSummaries(models);
    if (summaries.length > 0) this.modelsNonEmptyPushed = true;
    this.post({ kind: "models_list", models: summaries });
  }

  /** Issue #130：request_models 处理器主体——空结果退避重试梯子（首查 → +500ms → +1500ms；
   * 任一次非空即组帧回发，梯子耗尽仍空则如实回空，不杜撞）。 */
  /**
   * Issue #171（批 M5）：图片附件暂存（attach_image 宿主承接——任务单 §0）。
   * dataUrl → base64 解码 → os.tmpdir 唯一文件 → image_ref 回发（requestId 对账；
   * 失败回 ok:false 形态的 image_ref（path 空）→ webview 静默丢弃——15s 兑底同侧）。
   */
  private async saveImageAttachment(requestId: string, dataUrl: string, name: string): Promise<void> {
    try {
      const commaIdx = dataUrl.indexOf(",");
      const meta = commaIdx > 0 ? dataUrl.slice(0, commaIdx) : "";
      const b64 = commaIdx > 0 ? dataUrl.slice(commaIdx + 1) : "";
      if (!b64) {
        // 空载荷守卫（r30 F-2 承接轮补充）：0 字节图片无消费意义 → 失败面静默回发
        this.logger.warn("图片附件暂存失败（Issue #171）：空 base64 载荷");
        this.post({ kind: "image_ref", requestId, path: "", name: "" });
        return;
      }
      const mimeMatch = /data:(image\/(?:png|jpeg|jpg|gif|webp))/i.exec(meta);
      const ext = mimeMatch ? `.${mimeMatch[1].split("/")[1].replace("jpeg", "jpg")}` : ".png";
      const safeName = (name || "image").replace(/[^\w.-]+/g, "_").slice(0, 60) || "image";
      const fileName = `sdysyhj-img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}${ext}`;
      const filePath = path.join(os.tmpdir(), fileName);
      await fs.promises.writeFile(filePath, Buffer.from(b64, "base64"));
      this.attachedImagePaths.add(filePath); // R-91：生命周期追踪（dispose 回收）
      this.logger.info(`图片附件暂存（Issue #171）：${fileName}（${Buffer.byteLength(b64, "base64")} 字节）`);
      this.post({ kind: "image_ref", requestId, path: filePath, name: safeName });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.warn(`图片附件暂存失败（Issue #171）：${message}`);
      this.post({ kind: "image_ref", requestId, path: "", name: "" });
    }
  }

  /**
   * Issue #172（批 M5）：空态 ghost 后续提示生成（request_prompt_suggestion 宿主承接——
   * 任务单 §0）。one-shot `pi --print` 子进程（模型 = 当前会话模型透传 --model；上下文 =
   * getMessages 最近用户/助手一轮内嵌提示文本；15s 超时；失败静默不回发——webview
   * requestId 竞态丢弃契约同侧）。
   */
  private async generatePromptSuggestion(requestId: number): Promise<void> {
    try {
      const cfg = vscode.workspace.getConfiguration("sdysyhj");
      if (!cfg.get<boolean>("chat.promptSuggestions", false)) return; // 开关关 = 零请求零 token
      const msgs = this.activeBridge()?.getUiMessages() ?? [];
      const lastUser = [...msgs].reverse().find((m) => m.role === "user");
      const lastAssistant = [...msgs].reverse().find((m) => m.role === "assistant");
      const userText = lastUser
        ? lastUser.blocks
            .filter((b) => b.type === "text" && typeof b.text === "string")
            .map((b) => (b as { text: string }).text)
            .join("\n")
            .slice(0, 400)
        : "";
      const asstText = lastAssistant
        ? lastAssistant.blocks
            .filter((b) => b.type === "text" && typeof b.text === "string")
            .map((b) => (b as { text: string }).text)
            .join("\n")
            .slice(0, 600)
        : "";
      if (!userText && !asstText) return; // 空会话无上下文 → 不生成（首条建议无意义）
      const model = this.activeBridge()?.getModelInfo().model ?? "";
      const instruction =
        "你是输入框后续提示生成器。根据以下对话最近一轮,输出一条用户接下来最可能输入的简短后续提示(不超过 60 个字符,与对话同语言,直接可发送的形态)。只输出提示文本本身,不要引号、不要解释、不要前缀。\n\n用户: " +
        userText +
        "\n\n助手: " +
        asstText;
      const { command, baseArgs } = this.activeBridge()?.piRuntimeCommand ?? { command: "", baseArgs: [] as readonly string[] };
      const args = [...baseArgs];
      if (model) args.push("--model", model);
      args.push("--print", instruction);
      const result = await new Promise<string>((resolve, reject) => {
        childProcess.execFile(command, args, { timeout: 15_000, maxBuffer: 1024 * 256 }, (err, stdout) => {
          if (err) reject(err);
          else resolve(String(stdout ?? ""));
        });
      });
      const suggestion = result.trim().split("\n").filter(Boolean).pop()?.slice(0, 120) ?? "";
      if (!suggestion) return; // 空输出 = 失败静默
      this.post({ kind: "prompt_suggestion", requestId, text: suggestion });
      this.logger.info(`ghost 后续提示生成（Issue #172）：${suggestion.slice(0, 50)}…`);
    } catch (err) {
      // 失败静默（零提示噪音——正文方案 4 口径）；日志留痕诊断面
      const message = err instanceof Error ? err.message : String(err);
      this.logger.debug(`ghost 后续提示生成失败（Issue #172）：${message}`);
    }
  }

  /**
   * Issue #153（批 M3b）：工作区路径链接点击 → 打开文件（宿主路由，TASK-077 §6-1 移交承接）。
   * 形态归一：绝对路径直接用；相对路径 → 工作区根拼接（存在性探测亲验，不存在 → status 提示）。
   */
  private async openWorkspaceFileFromLink(rawPath: string): Promise<void> {
    try {
      const trimmed = rawPath.trim();
      if (!trimmed) return;
      const isAbsolute = trimmed.startsWith("/") || /^[a-zA-Z]:[\\\/]/.test(trimmed);
      const wsRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
      const candidate = isAbsolute || !wsRoot ? trimmed : `${wsRoot}${trimmed.startsWith("/") ? "" : "/"}${trimmed}`;
      const uri = vscode.Uri.file(candidate);
      const doc = await vscode.workspace.openTextDocument(uri);
      await vscode.window.showTextDocument(doc);
      this.logger.info(`链接打开文件（Issue #153）：${candidate}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.warn(`链接打开文件失败（Issue #153）：${rawPath} → ${message}`);
      void vscode.window.setStatusBarMessage(`文件不存在或无法打开：${rawPath}`, 4000);
    }
  }

  private async requestModelsWithRetry(): Promise<void> {
    let models = await this.fetchModelsSafe();
    for (const delay of MODELS_RETRY_DELAYS_MS) {
      if (models.length > 0) break;
      await new Promise((resolve) => setTimeout(resolve, delay));
      models = await this.fetchModelsSafe();
    }
    this.postModelsList(models);
  }

  /** Issue #130：启动监视器（ready 后一次性；ready 重发在途防双启）。 */
  private startModelsMonitor(): void {
    if (this.modelsMonitorTimer !== null) return;
    this.scheduleModelsMonitorPoll(0);
  }

  private scheduleModelsMonitorPoll(step: number): void {
    if (step >= MODELS_MONITOR_DELAYS_MS.length) return; // 一次性监视任务：梯子耗尽即收
    this.modelsMonitorTimer = setTimeout(() => {
      this.modelsMonitorTimer = null;
      void this.pollModelsMonitor(step);
    }, MODELS_MONITOR_DELAYS_MS[step]);
  }

  /** Issue #130：监视器单轮——已推过非空即停（防重复推送）；非空即补发后自停；
 * 仍空则续排下一档（只读 RPC，不干扰运行中会话）。 */
  private async pollModelsMonitor(step: number): Promise<void> {
    if (this.modelsNonEmptyPushed) return;
    const models = await this.fetchModelsSafe();
    if (models.length > 0) {
      this.postModelsList(models); // 置位 modelsNonEmptyPushed（组帧单源）
      return;
    }
    this.scheduleModelsMonitorPoll(step + 1);
  }

  // ---------- Issue #132：模型置顶行内管理宿主面 ----------

  /** sdysyhj.pinnedModels 配置读取（非法项静默剔除；与 package.json 声明同源键）。 */
  private readPinnedModelsConfig(): string[] {
    return (vscode.workspace.getConfiguration("sdysyhj").get<unknown[]>("pinnedModels", []) ?? []).filter(
      (p): p is string => typeof p === "string" && p.trim().length > 0
    );
  }

  /** Issue #132：set_model_pin 宿主处理——校验 → 更新 Global 配置 → 回执 + config 广播。 */
  private async applyModelPin(msg: { requestId: string; provider: string; modelId: string; pinned: boolean }): Promise<void> {
    const reply = (ok: boolean, pinnedModels?: string[]): void => {
      this.post({
        kind: "model_pin_result",
        requestId: msg.requestId,
        ok,
        ...(pinnedModels !== undefined ? { pinnedModels } : {}),
      });
    };
    if (
      typeof msg.provider !== "string" ||
      msg.provider.length === 0 ||
      typeof msg.modelId !== "string" ||
      msg.modelId.length === 0 ||
      typeof msg.pinned !== "boolean"
    ) {
      this.logger.warn(`模型置顶请求参数非法（Issue #132，零写入）：${String(msg.provider)}/${String(msg.modelId)}`);
      reply(false);
      return;
    }
    const ref = `${msg.provider}/${msg.modelId}`;
    try {
      const current = this.readPinnedModelsConfig();
      const next = msg.pinned
        ? [...current.filter((r) => r !== ref), ref] // 追加序 = 置顶优先级序末位；重复引用幂等
        : current.filter((r) => r !== ref);
      await vscode.workspace.getConfiguration("sdysyhj").update("pinnedModels", next, vscode.ConfigurationTarget.Global);
      this.logger.info(`模型置顶更新（Issue #132）：${msg.pinned ? "pin" : "unpin"} ${ref} → [${next.join(", ")}] @global`);
      reply(true, next);
      this.pushWebviewConfig(); // 既有广播通道（config.pinnedModels 权威快照）
    } catch (err) {
      this.logger.error(`模型置顶写入失败（Issue #132）：${err instanceof Error ? err.message : String(err)}`);
      reply(false);
    }
  }

  // ---------- Issue #138：新会话默认模型应用（新建会话两入口单源） ----------

  /** Issue #138：新建会话 + 默认模型应用单源（webview new_session 消息与命令面板
   *  sdysyhj.newSession 两入口共源）——会话建立成功方应用默认模型（失败/防重入吞并
   *  零应用）；错误面与既有 guard 同源（错误卡 + 宿主通知，两入口统一）。
   *  Issue #219（批 P14）：池形态分流——新建会话改走池路径（pool.newSession 起新实例
   *  入池 + 指针换向，旧活动实例转非活动后台继续）；单实例形态保持 requireBridge()
   *  .newSession 原路径（行为零变化）。
   *  配置归属纪律（§4.1）：sdysyhj.defaultModel 为插件 settings UI 项，模型应用走
   *  pi 侧 setModel 通道（与手选同源，不另建存储）。 */
  async newSessionWithDefaultModel(): Promise<void> {
    let sessionCreated = false;
    // 闭包内赋值零 narrowing 依赖（guard 回调赋值 → TS 控制流不可跨闭包追踪）：holder 对象承
    const created: { bridge: PiBridge | null } = { bridge: null };
    await this.guard(async () => {
      if (this.isPool) {
        // Issue #219（批 P14）：池形态分流——池路径新建会话（createBridge({}) 起新实例
        // 入池 + 指针换向，与池外冷启同构；旧活动实例转非活动，其 run 后台继续至自然
        // 结束——不复用活动桥 newSession+safeAbort 路径[新建不打断运行中会话]）。
        // #46 防重入由池级在途标志承接（吞并返回 null 零二次 spawn）；失败原样上抛
        //（guard error 卡承接，指针不动原会话保持可用——失败面不降级）。
        created.bridge = await this.pool.newSession();
      } else {
        await this.requireBridge()?.newSession();
      }
      sessionCreated = true;
    }, "新建会话失败");
    if (!sessionCreated) return; // RPC 失败/#46 防重入吞并——新会话未建立，默认模型零应用
    if (this.isPool) {
      // 新实例入池即以新会话号为主键（空号过渡 = 池级 __new-{ts} 临时键——与既有平移
      // 语义等价适配）——原 rekeyActive 平移面退役（新会话不再落在旧实例上）。
      if (created.bridge !== null) {
        const newPoolBridge = created.bridge;
        // webview 视图重建（冷启后同源五消息族——新会话即刻可用面）
        this.pushActiveBridgeSnapshot(newPoolBridge);
        // 旧路径经桥 session_reset 事件到达的面：host 侧会话重建副作用单源承接（侧栏
        // active 归位 + shell 在途守卫复位 + activeSessionAuthoritative 权威承接）
        this.handleSessionListEvent({
          kind: "session_reset",
          sessionId: newPoolBridge.currentSessionId,
          name: newPoolBridge.getModelInfo().sessionName,
        });
        this.post({ kind: "toast", text: "已新建会话（旧会话已保留）" });
      }
      // Issue #201：旧活动实例转非活动 → 运行态入非活动聚合快照（新建单点覆盖：旧会话
      // 后台进行态在侧栏快照可见[#219 验收①]；#46 吞并路径帧内容未变零推送[去重纪律]）
      this.pushBackgroundActivitySnapshot();
    }
    await this.applyDefaultModelAfterNewSession();
  }

  /** Issue #138：sdysyhj.defaultModel 读取（空/非字符串 = 不干预；「provider/modelId」全串）。 */
  private readDefaultModelConfig(): string {
    const raw = vscode.workspace.getConfiguration("sdysyhj").get<unknown>("defaultModel");
    return typeof raw === "string" ? raw.trim() : "";
  }

  /**
   * Issue #138：新会话默认模型应用——配置非空且在可用列表命中（`${provider}/${id}` 全串）
   * → setModel 应用；未命中 → 静默回退 pi 默认 + 一次性提示（不重复打扰）；空配置零动作
   * （行为与现状完全一致，零额外 RPC——正文验收 3）。RPC 失败静默回退 + 日志留痕
   * （新会话已建立，不因默认模型应用失败打扰会话面——正文「静默回退」口径）。
   * 提示通道 = webview toast（两入口均已 reveal 面板——文案可见性承接）。
   */
  private async applyDefaultModelAfterNewSession(): Promise<void> {
    const ref = this.readDefaultModelConfig();
    if (ref.length === 0) return; // 空 = 不干预（零配置行为与现状完全一致）
    try {
      const models = (await this.requireBridge()?.listModels()) as RichModelInfo[];
      const hit = models.find((m) => `${m.provider}/${m.id}` === ref);
      if (hit !== undefined) {
        await this.requireBridge()?.setModel(hit.provider, hit.id);
        this.logger.info(`新会话默认模型应用（Issue #138）：${ref}`);
        return;
      }
      if (!this.defaultModelMissPrompted) {
        this.defaultModelMissPrompted = true;
        this.logger.info(`新会话默认模型未命中可用列表（Issue #138）：${ref} → 回退 pi 默认`);
        this.post({ kind: "toast", text: `默认模型 ${ref} 当前不可用，已沿用 pi 默认模型` });
      }
    } catch (err) {
      this.logger.warn(
        `新会话默认模型应用失败（Issue #138，静默回退 pi 默认）：${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  /**
   * Issue #58 C-⑩：! shell 直通宿主执行 —— 工作区 cwd child_process 直跑（shell:true 平台 shell；
   * 不入 pi 子进程，pi turn 运行中可并存执行）。超时 30s（spawn timeout → SIGTERM 终止）；
   * stdout+stderr 合流后按 outputTailLines 语义截断保留尾部（FR-CHAT-04 工具卡同源口径）；
   * 结果经 shell_result 回发（webview 输出卡呈现 exit 状态色）。并发防护 = 独立 shellInFlight
   * 标志（自主裁决留痕：不复用 #46 sessionOpInFlight —— 该守卫属会话重建域，shell 与之正交；
   * 在途重复触发吞并 + toast 提示）。includeInContext = 会话内粘性「不发送给模型」开关态，
   * 宿主日志留痕面（标记块组帧在 webview 侧，宿主不另存 shell 执行台账）。
   */
  private runShell(command: string, includeInContext: boolean): void {
    const trimmed = command.trim();
    if (trimmed.length === 0) return; // 空命令零派发（webview 侧已拦，宿主兑底）
    if (this.shellInFlight) {
      this.logger.info(
        `忽略重复 shell 执行：${firstLine(trimmed, 80)}（已有命令在途，Issue #58 C-⑩ 并发守卫）`
      );
      this.post({ kind: "toast", text: "已有 shell 命令在执行，请等待其完成。" });
      return;
    }
    this.shellInFlight = true;
    const id = `shell-${++this.shellSeq}`;
    const startedAt = Date.now();
    this.logger.info(
      `shell 直通执行（${includeInContext ? "输出可随消息入上下文" : "仅本地查看"}）：${firstLine(trimmed, 80)}`
    );
    let child: childProcess.ChildProcess;
    try {
      child = this.shellSpawn(trimmed, { cwd: this.cwd, shell: true, timeout: SHELL_TIMEOUT_MS });
    } catch (err) {
      // 同步 spawn 抛出（异常参数等罕见面）：收敛为结果卡呈现，守卫复位
      this.shellInFlight = false;
      this.post({
        kind: "shell_result",
        id,
        command: trimmed,
        exitCode: null,
        output: `无法执行：${err instanceof Error ? err.message : String(err)}`,
        outputTruncated: false,
        durationMs: Date.now() - startedAt,
        timedOut: false,
        includeInContext,
      });
      return;
    }
    let combined = "";
    let finished = false;
    child.stdout?.setEncoding("utf8");
    child.stderr?.setEncoding("utf8");
    child.stdout?.on("data", (chunk: string) => {
      combined += chunk;
    });
    child.stderr?.on("data", (chunk: string) => {
      combined += chunk;
    });
    const finish = (exitCode: number | null, signal: NodeJS.Signals | null): void => {
      if (finished) return; // spawn 失败时 error 后 close 仍会到达 —— 首达收敛幂等
      finished = true;
      this.shellInFlight = false;
      // Issue #62/R-52 F-3：在途期间会话已切换 → 迟达结果仅本地查看（includeInContext 归 false，
      // 不随新会话消息入上下文）；命令/输出照常回发（webview 侧 session_reset 已清待发面）。
      const lateForOtherSession = this.shellSessionChanged;
      const timedOut = exitCode === null && signal === "SIGTERM"; // spawn timeout 以 SIGTERM 终止
      let full = combined;
      if (timedOut) {
        full += `${full.length > 0 ? "\n" : ""}（命令超过 ${SHELL_TIMEOUT_MS / 1000}s 上限，已强制终止）`;
      }
      if (lateForOtherSession) {
        full += `${full.length > 0 ? "\n" : ""}（会话已切换，本结果仅本地查看，不随消息发送）`;
        this.shellSessionChanged = false;
      }
      const { text, truncated } = truncateToTail(full, this.getConfig().outputTailLines);
      this.post({
        kind: "shell_result",
        id,
        command: trimmed,
        exitCode,
        output: text,
        outputTruncated: truncated,
        durationMs: Date.now() - startedAt,
        timedOut,
        includeInContext: includeInContext && !lateForOtherSession,
      });
    };
    child.on("close", (code: number | null, signal: NodeJS.Signals | null) => finish(code, signal));
    child.on("error", (err: Error) => {
      // spawn 失败（ENOENT 等）：close 不必达 —— 直接收敛为结果卡（exitCode null 呈现错误色）
      if (finished) return;
      finished = true;
      this.shellInFlight = false;
      // Issue #62/R-52 F-3：在途期间会话已切换 → 迟达错误结果同样仅本地查看
      const lateForOtherSession = this.shellSessionChanged;
      if (lateForOtherSession) this.shellSessionChanged = false;
      const message = `无法执行：${err.message}${lateForOtherSession ? "\n（会话已切换，本结果仅本地查看，不随消息发送）" : ""}`;
      const { text, truncated } = truncateToTail(message, this.getConfig().outputTailLines);
      this.post({
        kind: "shell_result",
        id,
        command: trimmed,
        exitCode: null,
        output: text,
        outputTruncated: truncated,
        durationMs: Date.now() - startedAt,
        timedOut: false,
        includeInContext: includeInContext && !lateForOtherSession,
      });
    });
  }

  /**
   * Issue #76：@ 文件补全列表推送（file_list_request 响应 + visibleTextEditors 变更增量重推
   * 共源）——hostActions.fileList 供给（打开组 visibleTextEditors + 工作区组 findFiles）→
   * file_list 组帧。fileListPushed 标志在此置位（增量通道激活判据）；在途重入吞并
   * （visibleTextEditors 连续变更时首帧在推即跳过，下一事件自然补推）。
   */
  private async pushFileList(): Promise<void> {
    if (this.fileListPushInFlight) return;
    this.fileListPushInFlight = true;
    try {
      const list = await this.actions.fileList();
      this.fileListPushed = true;
      this.post({ kind: "file_list", ...list });
    } finally {
      this.fileListPushInFlight = false;
    }
  }

  /**
   * Issue #193：watcher 单事件处理——激活守卫（未请求过零推送）→ 排除集过滤（findFiles
   * 同集同名目录段；工作区外路径一并忽略——数据源域内收敛）→ debounce 调度重推。事件
   * 风暴窗内后续事件并入同帧（在途 debounce 定时器在位即零动作——恰一次合并重推，
   * 不逐事件重推；性能红线：重推本身重取 findFiles 快照，不逐事件 diff）。
   */
  private onFileListWatchEvent(fsPath: string): void {
    if (!this.fileListPushed) return; // webview 未请求过文件列表 → 零增量推送（首帧语义保持）
    if (this.isExcludedFileWatchPath(fsPath)) return;
    if (this.fileWatcherDebounceTimer !== null) return; // 风暴窗内：并入同帧（恰一次合并）
    this.fileWatcherDebounceTimer = setTimeout(() => {
      this.fileWatcherDebounceTimer = null;
      void this.pushFileList();
    }, FILE_WATCHER_DEBOUNCE_MS);
  }

  /**
   * Issue #193：watcher 事件域排除判定（单点）——工作区基（workspaceFolders[0]，
   * hostActions.fileList 同源基）相对化后任一目录段命中排除集（node_modules/.git/
   * out/dist——findFiles 排除集同名同集）→ true；工作区外（rel 出界）或根本身 → true
   * （零动作面——findFiles 数据域同口径收敛）。
   */
  private isExcludedFileWatchPath(fsPath: string): boolean {
    const root = vscode.workspace.workspaceFolders?.[0];
    const base = root?.uri.fsPath ?? this.cwd;
    const rel = path.relative(base, fsPath);
    if (rel.length === 0 || rel.startsWith("..") || path.isAbsolute(rel)) return true;
    return rel.split(path.sep).some(
      (seg) => seg === "node_modules" || seg === ".git" || seg === "out" || seg === "dist"
    );
  }

  private async guard(fn: () => Promise<void> | void, label: string): Promise<void> {
    await this.actions.guard(fn, label);
  }

  private post(message: HostToWebview): void {
    void this.view?.webview.postMessage(message);
  }

  /** 工作区会话目录（listSessions 同源编码；watcher track 目标）。 */
  private sessionsDir(): string | null {
    try {
      const root = this.sessionsRoot ?? defaultSessionsRoot();
      return path.join(root, encodeSessionDirName(this.cwd));
    } catch {
      return null;
    }
  }

  /**
   * Issue #59：设置项单键快照（vscode.workspace 配置面 inspect 三层 → SettingsItemState；
   * 生效值 = 作用域路由规则①解析链 workspace > global > 默认，与 VS Code 原生设置 UI
   * 同源同口径；返回原值不归一——消费面 readConfig 独立兜底，设置屏展示与原生 UI 一致）。
   */
  private readSettingsItem(key: string): SettingsItemState {
    const inspected = vscode.workspace.getConfiguration("sdysyhj").inspect<SettingsValue>(key);
    const globalValue = inspected?.globalValue;
    const workspaceValue = inspected?.workspaceValue;
    const value = workspaceValue !== undefined ? workspaceValue : globalValue !== undefined ? globalValue : inspected?.defaultValue;
    const effectiveScope = workspaceValue !== undefined ? "workspace" : globalValue !== undefined ? "global" : "default";
    return { key, value, effectiveScope, globalValue, workspaceValue };
  }

  /** Issue #59：设置屏快照推送（open_settings/request_settings 读取面 + 写入后回读闭环共源）。 */
  private pushSettingsState(): void {
    const items = SETTINGS_KEYS.map((key) => this.readSettingsItem(key));
    this.post({ kind: "settings_state", items, workspaceScopeAvailable: !this.noWorkspace });
  }

  /**
   * Issue #59：config 消息组帧（ready 与写后即时生效重推共源；载荷面 = 既有四字段 + 阶段三/
   * B-⑨ 扩展字段，零新成员）。原 ready 内联体机械提取，行为零变化。
   * Issue #106：字号两基号入载荷（readConfig 归一后携带——null = 继承态；外部直改
   * VS Code settings 的热推送入口 = extension 激活监听 onDidChangeConfiguration →
   * 本方法公开化，双轨同源）。
   */
  public pushWebviewConfig(): void {
    const config = this.getConfig();
    // Issue #53 阶段三:粘贴徽标阈值(chatPanel 配置读取路径;SdysyhjConfig 未扩字段,直取工作区配置)
    const pasteBadge = vscode.workspace.getConfiguration("sdysyhj").get<number>("pasteBadgeThreshold", 15);
    // Issue #58 B-⑨:预置 pin 直取工作区配置(阶段三同构,SdysyhjConfig 不扩字段;非法项静默剔除)
    // Issue #132：读取收敛 readPinnedModelsConfig 单源（与 applyModelPin 同源，行为零变化）
    const pinnedModels = this.readPinnedModelsConfig();
    this.post({
      kind: "config",
      tailLines: config.outputTailLines,
      sendMode: config.sendMode,
      workspaceLabel: path.basename(this.cwd),
      pasteBadgeThreshold: pasteBadge,
      pinnedModels,
      // Issue #106：字号两基号（readConfig 钳制归一后携带；null = 继承态零覆写）
      fontSize: config.fontSize,
      monospaceFontSize: config.monospaceFontSize,
      // Issue #162（批 M4）：VS Code 界面语言原串（en* → en 包,其余 → zh-CN 缺省；
      // 旧 webview 忽略未知字段零兼容风险——任务单 §0 宿主推送点移交承接）
      locale: vscode.env.language,
      // 批 M5（TASK-079 §0 宿主承接）：#168 光标两键 + #170 键位两键 + #172 ghost 开关
      caretStyle: vscode.workspace.getConfiguration("sdysyhj").get<string>("caretStyle", "line"),
      caretBlinkSpeed: vscode.workspace.getConfiguration("sdysyhj").get<string>("caretBlinkSpeed", "medium"),
      sendKeybinding: vscode.workspace.getConfiguration("sdysyhj").get<string>("sendKeybinding", "enter"),
      steerKeybinding: vscode.workspace.getConfiguration("sdysyhj").get<string>("steerKeybinding", "auto"),
      promptSuggestions: vscode.workspace
        .getConfiguration("sdysyhj")
        .get<boolean>("chat.promptSuggestions", false),
      // Issue #157（批 M4）：宿主动效开关（workbench.reduceMotion=on → 全动效熄;
      // auto/off/缺省 = OS 偏好层单独生效——任务单 §0 移交承接同批）
      reduceMotion:
        vscode.workspace.getConfiguration("workbench").get<string>("reduceMotion") === "on",
    });
  }

  /**
   * Issue #59：作用域路由规则③——写入目标作用域解析：无工作区时 workspace 目标降级 global
   * （写入不失败不静默丢弃；webview 侧工作区档同面禁用，此处为宿主兑底）。
   */
  private resolveSettingsScope(scope: SettingsScope): SettingsScope {
    return scope === "workspace" && this.noWorkspace ? "global" : scope;
  }

  /**
   * 会话侧栏数据源（Issue #53 阶段四）：复用 listSessions（FR-SESS-02 零新建存储），全量重扫后
   * 推送 sessions_list。触发面均为低频事件（目录 mtime 变化 / session_reset / session_name /
   * external_change），不另做去重——快照须携最新 modifiedAt/path 供 webview 相邻帧差分（完成未读）。
   * activeSessionId 承接：session_reset 事件携带时直接采用（权威），否则保持当前值。
   * 【批 P13/#208】步骤预览供给：末 64KB 尾读提取末条 user 消息文本（空白折叠 + 80 字符
   * 截断；读失败/无 user 消息降级省略字段）。载体定夺 = JSONL 尾读（池内实例内存仅覆盖
   * ≤3 活跃实例非全集，弃用）——留痕 docs/tasks/TASK-105-batchP13-sessionlist.md §1。
   */
  private pushSessionsList(activeSessionIdFromReset?: string): void {
    if (activeSessionIdFromReset !== undefined) this.activeSessionId = activeSessionIdFromReset;
    const sessions: SessionSidebarItem[] = listSessions(this.cwd, this.sessionsRoot).map((s) => ({
      id: s.id,
      path: s.path,
      title: s.title,
      modifiedAt: s.modifiedAt,
      messageCount: s.messageCount,
      stepPreview: readSessionStepPreview(s.path),
    }));
    this.post({ kind: "sessions_list", sessions, activeSessionId: this.activeSessionId });
  }

  private getHtml(webview: vscode.Webview): string {
    const nonce = crypto.randomBytes(16).toString("base64");
    // Issue #183（U-12-3）：html lang 按 VS Code 界面语言注入（en* → en；其余含缺省 → zh-CN
    // ——webview i18n.ts setLocale 同一归一口径；热切换面由 webview setLocale 同步
    // document.documentElement.lang，本处仅首帧注入——模板静态域唯一写点）。
    const htmlLang = vscode.env.language.toLowerCase().startsWith("en") ? "en" : "zh-CN";
    const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, "media", "main.js"));
    const stylesUri = webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, "media", "main.css"));
    const cspSource = webview.cspSource;
    return `<!DOCTYPE html>
<html lang="${htmlLang}">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}'; img-src ${cspSource} https: data:;" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="stylesheet" href="${stylesUri}" />
  <title>Sdysyhj</title>
</head>
<body>
  <div id="app-shell">
    <div id="chat-main">
      <header id="header">
    <!-- Issue #107 头部内容列化：内层 .content-col（960px 同源，#header-col）——session-name/
         会话钮/新建/设置与消息列/输入列三列同基准对齐（面板更宽时两侧留白）；底边线保持全宽
         （分隔线是面板级视觉，内容对齐是列级视觉——#header 保留全宽 border-bottom 与 padding）。
         状态行第二行随整行退役（#107）：idle 态不再占行（纯占位噪音退役）；运行态由发送钮
         双态（#77）承载；实时 tok/s 并入用量指示 hover title（main.ts usageTitleText 聚合段）。 -->
    <div class="content-col" id="header-col">
    <div class="header-row">
      <!-- Issue #208（批 P13）：会话列表入口迁会话名称（Pendant 胶囊口径，人类明示）——
           #session-trigger = 名称 + ▾ + 徽标点（role=button/tabindex 键盘等价；aria-expanded
           随开合同步）；☰ #btn-sessions 退役（头部 = 名称触发器 + ✚ 新建 + ⚙ 设置）；
           重命名入口随迁弹层行内 ✎（选中该会话 → rename_session 既有通道）。
           徽标点（#86 载体迁移）：运行中脉动/未读实心，计数入触发器 aria-label，
           不打开弹层也能感知（sessionsMenu.ts 联动）。 -->
      <span id="session-trigger" class="session-trigger" title="会话列表" role="button" tabindex="0" aria-haspopup="listbox" aria-expanded="false">
        <span id="session-name" class="session-name">未命名会话</span>
        <span class="session-chevron" aria-hidden="true">▾</span>
        <span id="session-badge" class="session-badge" aria-hidden="true" hidden></span>
      </span>
      <span class="header-actions">
        <button id="btn-new" title="新建会话" aria-label="新建会话">
          <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" focusable="false"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" /></svg>
        </button>
        <button id="btn-settings" title="设置" aria-label="设置">
          <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" focusable="false"><path d="M8.15 1.33h-.29a1.33 1.33 0 0 0-1.33 1.33v.12a1.33 1.33 0 0 1-.67 1.15l-.29.17a1.33 1.33 0 0 1-1.33 0l-.1-.05a1.33 1.33 0 0 0-1.82.49l-.15.25a1.33 1.33 0 0 0 .49 1.82l.1.07a1.33 1.33 0 0 1 .67 1.15v.34a1.33 1.33 0 0 1-.67 1.16l-.1.06a1.33 1.33 0 0 0-.49 1.82l.15.25a1.33 1.33 0 0 0 1.82.49l.1-.05a1.33 1.33 0 0 1 1.33 0l.29.17a1.33 1.33 0 0 1 .67 1.15V13.33a1.33 1.33 0 0 0 1.33 1.33h.29a1.33 1.33 0 0 0 1.33-1.33v-.12a1.33 1.33 0 0 1 .67-1.15l.29-.17a1.33 1.33 0 0 1 1.33 0l.1.05a1.33 1.33 0 0 0 1.82-.49l.15-.26a1.33 1.33 0 0 0-.49-1.82l-.1-.05a1.33 1.33 0 0 1-.67-1.16v-.33a1.33 1.33 0 0 1 .67-1.16l.1-.06a1.33 1.33 0 0 0 .49-1.82l-.15-.25a1.33 1.33 0 0 0-1.82-.49l-.1.05a1.33 1.33 0 0 1-1.33 0l-.29-.17a1.33 1.33 0 0 1-.67-1.15V2.67a1.33 1.33 0 0 0-1.33-1.33z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" /><circle cx="8" cy="8" r="2" fill="none" stroke="currentColor" stroke-width="1.3" /></svg>
        </button>
      </span>
    </div>
    </div>
    <!-- Issue #208（批 P13）：#sessions-menu 弹层随入口迁移重锚 #header 直挂（殿后位，
         不参与行内序；position:fixed ICB 同公式几何——见 headerMenus.css；#183 三容器
         契约保持：容器 presentation + 渲染期内层 listbox） -->
    <div id="sessions-menu" class="sessions-menu" role="listbox" aria-label="历史会话" hidden></div>
  </header>
  <main id="messages" aria-live="polite"><div id="messages-col" class="content-col"></div></main>
  <!-- Issue #99（U-08）：#errors 容器 live region——role=log（隐式 aria-live=polite：错误卡非紧急
       侵入，不插断朗读；同 #messages polite 档）；三通道子元素各自 role=alert/status（main.ts） -->
  <div id="errors" role="log"><div id="errors-col" class="content-col"></div></div>
  <footer id="input-area">
    <div class="content-col" id="input-col">
      <div class="input-shell" id="input-shell">
        <div id="cmd-menu" class="cmd-menu" role="listbox" aria-label="命令补全" hidden></div>
        <textarea id="input" rows="2" placeholder="输入消息…（Enter 发送 / Shift+Enter 换行；输入 @ 引用文件、/ 呼出命令、! shell 直通）"></textarea>
      </div>
      <div class="input-bottom" id="input-bottom">
        <button id="model-selector" class="model-selector" title="切换模型（底部内联选择器）">
          <span id="model-selector-name">—</span><span id="model-selector-thinking" class="model-selector-thinking" aria-hidden="true"></span><span class="model-caret" aria-hidden="true">▾</span>
        </button>
        <span id="usage-line" class="usage-line" title="上下文用量：最近一条助手消息 token / 上下文窗口">—</span>
        <span class="input-bottom-spacer"></span>
        <!-- Issue #85：插话模式自绘下拉入族——#send-mode 裸 <select> 退役，改 combobox 触发钮
             （role=combobox + aria-haspopup/aria-expanded；FR-CHAT-06 change 路径零改动：value 载体
             与 change 派发语义原样，行选中后 main.ts 同源派发）；▾ 自绘箭头 = .model-caret 同规格
             （model-selector 同族）；title 承载完整插话语义（#48 口径保持）。 -->
        <button id="send-mode" type="button" class="steer-chip" role="combobox" aria-haspopup="listbox" aria-expanded="false" hidden value="steer" title="运行中插话模式（FR-CHAT-06）：steer = 运行中插话；follow-up = 本轮结束后处理">
          <span id="send-mode-label">插话 · steer</span><span class="model-caret" aria-hidden="true">▾</span>
        </button>
        <button id="btn-send" aria-label="发送" title="发送" disabled>
          <svg class="btn-send-icon-up" viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" focusable="false">
            <path d="M6.8 12.9V7.1H3.9L8 3.1l4.1 4H9.2v5.8Z" fill="currentColor" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" />
          </svg>
          <svg class="btn-send-icon-stop" viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" focusable="false">
            <rect x="4.5" y="4.5" width="7" height="7" rx="2" fill="currentColor" />
          </svg>
        </button>
        <div id="model-menu" class="model-menu" role="listbox" aria-label="可用模型" hidden></div>
        <!-- Issue #85：插话模式自绘弹层（弹层殿后——绝对定位不参与行内序，model-menu 同口径；
             行内容（两 option 行 + 语义说明小字）由 main.ts 渲染，并入选中态/键盘高亮） -->
        <div id="send-mode-menu" class="send-mode-menu" role="listbox" aria-label="插话模式" hidden></div>
      </div>
    </div>
  </footer>
    </div>
  </div>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
  }

  dispose(): void {
    // Issue #130：启动监视器定时器随面板生命周期回收（在途轮次天折，零残留）
    if (this.modelsMonitorTimer !== null) {
      clearTimeout(this.modelsMonitorTimer);
      this.modelsMonitorTimer = null;
    }
    // Issue #193：watcher debounce 定时器随面板回收（悬挂窗清场——定时器不再派发重推；
    // watcher 本体与三事件订阅随 disposables 统一回收）
    if (this.fileWatcherDebounceTimer !== null) {
      clearTimeout(this.fileWatcherDebounceTimer);
      this.fileWatcherDebounceTimer = null;
    }
    // R-91（第 60 轮处置）：图片暂存随面板生命周期回收（发送后 pi 已消费;面板关闭
    // 零残留——best-effort:失败仅日志不阻塞 dispose）
    for (const p of this.attachedImagePaths) {
      try {
        fs.rmSync(p, { force: true });
      } catch {
        /* Windows 文件锁等场景兜底——P-46 条款域留人类 */
      }
    }
    this.attachedImagePaths.clear();
    for (const d of this.disposables) {
      d.dispose();
    }
  }
}
