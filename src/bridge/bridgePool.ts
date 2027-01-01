// BridgePool（Issue #200 架构 A 阶段一·桥层多进程池）：宿主侧多 PiBridge 实例容器。
// - 池内切换（会话已在池）：活动指针换向，零 RPC 零子进程 spawn——目标会话历史经
//   池内实例既有权威快照（getUiMessages 等）合成回推，不触碰 pi。
// - 池外冷启（会话不在池）：起 PiBridge 子进程（spawn 参数带 --session 目标会话）入池，
//   活动指针指向新实例。
// - LRU 上限（MAX_ACTIVE_BRIDGES 缺省 3，sdysyhj.maxSessionProcesses 可调）：入池超限时
//   回收最久未活动的**空闲**实例（Issue #220 批 P14：运行中实例[starting/streaming]
//   驱逐豁免——后台 run 继续至自然结束；LRU 令牌随后台运行事件刷新[run 进行中视作
//   持续活跃——驱逐推迟至 run 自然结束后]；全部候选在跑时软界突破放行 + 警示日志
//   ——宁超限不打断后台 run，run 结束后入池数向 ≤limit 收敛）。
// - 旧会话后台继续跑：切换不 abort 非活动实例——其 run 继续至自然结束；事件流入池
//   （onAny 订阅在位）但不推 webview（chatPanel 转发面以活动指针门控，非活动静默）。
// - 池路径新建会话（Issue #219 批 P14）：createBridge({}) 起新实例入池 + 指针换向
//   （与池外冷启同构；旧活动实例转非活动，后台 run 继续至自然结束——不复用活动桥
//   newSession+safeAbort 路径）；新实例主键 = 新会话号（空号过渡 = __new-{ts} 临时键）。
// - 崩溃隔离：每实例独立 PiBridge（handleCrash 实例域私有状态机），单实例崩溃不影响池内
//   其他实例（crashStreak/重启预算均为实例域字段）。
// 阶段边界（#201/#202 域零触碰）：协议 sessionId 路由不在本层；webview 多会话视图不在本层。

import type { PiBridge, BridgeEvent } from "./piBridge";
import type { Logger } from "../util/log";

/** LRU 驱逐上限缺省（Issue #200 正文：池内恒 ≤3）。222MB/实例实测（调研链）——3 = 资源上界。 */
export const MAX_ACTIVE_BRIDGES = 3;

/** 池内实例条目（LRU 令牌 = lastActiveAt 单调时钟毫秒）。 */
interface PoolEntry {
  bridge: PiBridge;
  /** 池主键（会话 id——session_reset 权威承接值）。 */
  sessionId: string;
  /** 最近活动时刻（池内切换/入池/运行事件刷新[Issue #220 ②：run 进行中视作持续活跃]；
   *  LRU 驱逐取最小者回收——运行中实例经豁免不入候选）。 */
  lastActiveAt: number;
}

/** BridgePool 依赖注入面（extension.ts 装配；测试注入 fake 工厂）。 */
export interface BridgePoolOptions {
  /** 起池外新会话实例（spawn 参数含 --session 目标；测试注入 fake）。 */
  createBridge: (args: { resumeSessionPath?: string }) => PiBridge;
  /** 活动指针变化时通知装配面（chatPanel 事件转发门控 / 状态栏刷新面接线）。 */
  onActiveChange: (info: { bridge: PiBridge; sessionId: string }) => void;
  /** 池内任意实例（含非活动）事件流入面（阶段一：装配面自行按活动指针门控转发）。 */
  onBridgeEvent?: (event: BridgeEvent, source: { sessionId: string; active: boolean }) => void;
  logger: Logger;
  /** LRU 上限（缺省 MAX_ACTIVE_BRIDGES=3；sdysyhj.maxSessionProcesses 配置项可调）。 */
  maxActive?: number;
  /** 时钟注入（LRU 令牌刷新；测试确定性）。 */
  now?: () => number;
}

/**
 * Issue #200 阶段一：多会话桥池。
 * 单一职责 = 实例生命周期（创建/索引/指针/LRU 回收/dispose 全池）；会话内行为全部
 * 委托 PiBridge 既有域（防重入/探针分类/崩溃重启均实例域私有，池零代理零复制）。
 */
export class BridgePool {
  private readonly entries = new Map<string, PoolEntry>();
  private active: PoolEntry | null = null;
  private disposed = false;
  /** #46 防重入池域承接（Issue #219 批 P14）：池路径新建在途标志——在途期间重复触发
   *  吞并（零二次 spawn；成功/失败均经 finally 复位——与 piBridge sessionOpInFlight
   *  同语义，作用域 = 池级新建会话单入口）。 */
  private newSessionInFlight = false;
  private readonly activeListeners = new Set<(info: { bridge: PiBridge; sessionId: string }) => void>();

  constructor(private readonly options: BridgePoolOptions) {}

  /** 活动指针变更订阅（状态栏随动等装配面;dispose 时自动失效——监听器集随实例回收）。 */
  onActiveChangeSub(listener: (info: { bridge: PiBridge; sessionId: string }) => void): () => void {
    this.activeListeners.add(listener);
    return () => this.activeListeners.delete(listener);
  }

  /** 当前活动实例（装配面唯一交互面——池外查询零日志零 RPC）。 */
  get activeBridge(): PiBridge | null {
    return this.active?.bridge ?? null;
  }

  /** 活动会话 id（未启动 = null）。 */
  get activeSessionId(): string | null {
    return this.active?.sessionId ?? null;
  }

  /** 池内实例数（含活动；LRU 上限验收判据）。 */
  get size(): number {
    return this.entries.size;
  }

  /** 池内会话 id 快照（测试/诊断面；不驱动行为）。 */
  sessionIds(): string[] {
    return [...this.entries.keys()];
  }

  /** 池内是否已有该会话（池内切换判据）。 */
  has(sessionId: string): boolean {
    return this.entries.has(sessionId);
  }

  /** 池内实例查找（sessionId 路由 #201 域的只读基础面；本层零路由派发）。 */
  getBridge(sessionId: string): PiBridge | null {
    return this.entries.get(sessionId)?.bridge ?? null;
  }

  /**
   * 首个（也是启动期唯一）实例入池 + 设为活动（extension.ts activate 路径）。
   * resumeSessionPath 缺省 = 全新会话（pi 自行建号）。
   */
  async activateInitial(resumeSessionPath?: string): Promise<PiBridge> {
    if (this.disposed) throw new Error("BridgePool 已 dispose");
    const bridge = this.options.createBridge({ ...(resumeSessionPath ? { resumeSessionPath } : {}) });
    await bridge.start();
    await this.registerEntry(bridge, sessionIdOf(bridge, resumeSessionPath));
    return bridge;
  }

  /**
   * 切换活动会话（池内/池外统一入口，Issue #200 验收 ①②）：
   * - 池内命中：指针换向（refresh LRU 令牌），零 RPC 零 spawn——返回 {kind:"in-pool"}。
   * - 池外：createBridge 起新实例（--session 目标入池）→ start → 指针换向；入池前先执行
   *   LRU 驱逐保上限。冷启失败 = 原样上抛（指针不动，原活动实例保持可用——失败面不降级）。
   */
  async switchSession(sessionPath: string, sessionId: string): Promise<{ kind: "in-pool"; bridge: PiBridge } | { kind: "spawned"; bridge: PiBridge }> {
    if (this.disposed) throw new Error("BridgePool 已 dispose");
    const hit = this.entries.get(sessionId);
    if (hit) {
      hit.lastActiveAt = this.tick();
      this.setActive(hit);
      this.options.logger.info(`池内会话切换（零 RPC）：sessionId=${sessionId}（池规模=${this.entries.size}）`);
      return { kind: "in-pool", bridge: hit.bridge };
    }
    // 池外冷启：起新实例（--session 目标）→ start → 入池设活动 → LRU 驱逐保上限
    // （驱逐在指针换向后：旧活动实例已转非活动，方可入候选——上限含刚入池新实例）
    const bridge = this.options.createBridge({ resumeSessionPath: sessionPath });
    await bridge.start();
    await this.registerEntry(bridge, sessionId);
    this.evictIfNeeded();
    this.options.logger.info(
      `池外会话冷启入池（--session）：sessionId=${sessionId}（池规模=${this.entries.size}/${this.limit()}）`
    );
    return { kind: "spawned", bridge };
  }

  /**
   * Issue #219（批 P14）：池路径新建会话——createBridge({}) 起新实例（全新会话 pi 自行建号）
   * 入池 + 指针换向（与池外冷启同构；与 activateInitial 缺省 resume 同源形态）。
   * **不复用活动桥 newSession+safeAbort 路径**——旧活动实例转非活动，其 run 后台继续
   * 至自然结束（新建不打断运行中会话；事件照常流入池 active:false）；新实例入池后
   * LRU 驱逐保上限（运行态豁免同批耦合——Issue #220）。
   * 主键 = 新会话号（start 内首 refreshState 已写 currentSessionId；全新会话未落盘空号
   * 过渡 = __new-{ts} 临时键——与既有平移语义等价适配，后续权威承接归位）。
   * 新会话模型面等价承接 = applyNewSessionDefaults（thinkingDefault 应用——与 piBridge
   * newSession 后置应用同语义；sdysyhj.defaultModel 模型应用在 chatPanel 域走 setModel
   * 通道，两域分工留痕）。
   * 返回：新实例（已设活动）；**null = #46 防重入池域承接**（新建在途期间重复触发吞并
   * ——debug 留痕零二次 spawn，与 piBridge sessionOpInFlight 同语义的池级形态）。
   * 失败原样上抛（指针不动，原活动实例保持——与 switchSession 失败面同语义）。 */
  async newSession(): Promise<PiBridge | null> {
    if (this.disposed) throw new Error("BridgePool 已 dispose");
    if (this.newSessionInFlight) {
      this.options.logger.debug("忽略重复新建会话请求：池路径新建在途（Issue #46 防重入·池域承接）");
      return null;
    }
    this.newSessionInFlight = true;
    try {
      const bridge = this.options.createBridge({});
      await bridge.start();
      await bridge.applyNewSessionDefaults();
      const sessionId =
        bridge.currentSessionId.length > 0 ? bridge.currentSessionId : `__new-${this.tick()}`;
      await this.registerEntry(bridge, sessionId);
      this.evictIfNeeded();
      this.options.logger.info(
        `池路径新建会话入池：sessionId=${sessionId}（池规模=${this.entries.size}/${this.limit()}）`
      );
      return bridge;
    } finally {
      this.newSessionInFlight = false;
    }
  }

  /** 全池 dispose（deactivate 面）：abort 既有 run + 停子进程（停子进程防僵尸/泄漏）。 */
  async dispose(): Promise<void> {
    if (this.disposed) return;
    this.disposed = true;
    const entries = [...this.entries.values()];
    this.entries.clear();
    this.active = null;
    for (const entry of entries) {
      await disposeEntry(entry, this.options.logger);
    }
  }

  // ---------- 内部 ----------

  private limit(): number {
    const max = this.options.maxActive ?? MAX_ACTIVE_BRIDGES;
    return Math.max(1, Math.floor(max));
  }

  private tick(): number {
    return (this.options.now ?? Date.now)();
  }

  /** 实例入池：注册条目 + 事件订阅 + 设为活动。 */
  private async registerEntry(bridge: PiBridge, sessionId: string): Promise<void> {
    const entry: PoolEntry = { bridge, sessionId, lastActiveAt: this.tick() };
    this.entries.set(sessionId, entry);
    if (this.options.onBridgeEvent) {
      const listener = (event: BridgeEvent): void => {
        // Issue #220 ②（批 P14）：LRU 令牌随运行事件刷新——事件到达时实例运行中
        //（starting/streaming，含非活动后台 run）即视作持续活跃（tick 令牌；run_state:idle
        // 终帧时已非运行态零刷新——老化随 run 自然结束恢复，驱逐不提前）。
        if (isRunning(entry.bridge)) {
          entry.lastActiveAt = this.tick();
        }
        // 事件流入池（含非活动实例——后台 run 继续跑的事件面）；active 判据随事件到达时点取值
        this.options.onBridgeEvent?.(event, { sessionId: entry.sessionId, active: this.active === entry });
      };
      bridge.onAny(listener);
    }
    this.setActive(entry);
  }

  private setActive(entry: PoolEntry): void {
    if (this.active === entry) return;
    this.active = entry;
    entry.lastActiveAt = this.tick();
    const info = { bridge: entry.bridge, sessionId: entry.sessionId };
    this.options.onActiveChange(info);
    for (const listener of [...this.activeListeners]) {
      try {
        listener(info);
      } catch {
        // 监听器异常不得影响指针迁移
      }
    }
  }

  /**
   * LRU 驱逐（Issue #200 验收 ④ + Issue #220 批 P14 修订）：池超上限（> limit）时回收
   * 最久未活动的**空闲非活动**实例——候选集排除运行中实例（starting/streaming，#220 ①
   * 运行态豁免：后台 run 继续至自然结束，宁超限不打断——#200 验收③反面口径随 #220
   * 修订，驱动 = 池头注释「切换不 abort 非活动实例」架构核心意图[会话留痕实测]）。
   * 全部候选在跑（无候选）时保活动优先放行语义延伸（软界突破：warn 警示留痕在位，
   * 入池数向 ≤limit 收敛推迟至 run 自然结束/实例空闲）。
   * 调用时机 = 新实例入池设活动后（旧活动已转非活动可入候选；池内恒 ≤ limit[软界窗口除外]）。
   */
  private evictIfNeeded(): void {
    while (this.entries.size > this.limit()) {
      const candidates = [...this.entries.values()].filter((e) => e !== this.active && !isRunning(e.bridge));
      if (candidates.length === 0) {
        this.options.logger.warn(
          `池超上限且无可驱逐候选（全部非活动实例运行中——软界突破放行，宁超限不打断后台 run）：池规模=${this.entries.size}/${this.limit()}`
        );
        break;
      }
      let oldest = candidates[0]!;
      for (const c of candidates) {
        if (c.lastActiveAt < oldest.lastActiveAt) oldest = c;
      }
      this.entries.delete(oldest.sessionId);
      this.options.logger.info(
        `LRU 驱逐最旧空闲实例（运行中实例豁免[Issue #220]）：sessionId=${oldest.sessionId}（池规模=${this.entries.size}/${this.limit()}）`
      );
      void disposeEntry(oldest, this.options.logger);
    }
  }
}

/** 实例运行态判据（Issue #220 批 P14）：starting/streaming = run 进行中——驱逐豁免
 *  候选过滤与 LRU 令牌刷新共源判据（getRunState 实例内存读，零 RPC 零抛）。 */
function isRunning(bridge: PiBridge): boolean {
  const state = bridge.getRunState();
  return state === "starting" || state === "streaming";
}

/** 全池 dispose（deactivate 面）单实例停链：运行中实例先 abort（停子进程防僵尸/泄漏
 *  ——deactivate 停链语义保持）→ dispose。LRU 驱逐路径经 evictIfNeeded 运行态豁免
 *（Issue #220）后候选恒空闲——本函数 abort 分支仅全池 dispose 面达。 */
async function disposeEntry(entry: PoolEntry, logger: Logger): Promise<void> {
  try {
    const state = entry.bridge.getRunState();
    if (state === "starting" || state === "streaming") {
      try {
        await entry.bridge.abort();
      } catch {
        // abort 失败不阻断 dispose（dispose 内 stop 为兜底）
      }
    }
  } catch {
    // getRunState 不抛（防御面）
  }
  try {
    await entry.bridge.dispose();
  } catch (err) {
    logger.warn(`桥实例 dispose 失败（sessionId=${entry.sessionId}）：${err instanceof Error ? err.message : String(err)}`);
  }
}

/**
 * 启动期主键推导：resumeSessionPath 在位 = 会话文件基名去 .jsonl 后缀（pi 会话 id 与
 * sessionStore SessionSummary.id 同源口径）；缺省 = 启动占位键（首个 session_reset 后由
 * 面板侧权威承接归位——池路径新建会话主键见 newSession，平移面 rekeyActive 已随
 * Issue #219 池路径化退役）。
 */
function sessionIdOf(bridge: PiBridge, resumeSessionPath?: string): string {
  void bridge;
  if (resumeSessionPath) {
    const base = resumeSessionPath.replace(/[\\/]+$/, "");
    const idx = Math.max(base.lastIndexOf("/"), base.lastIndexOf("\\"));
    return (idx >= 0 ? base.slice(idx + 1) : base).replace(/\.jsonl$/, "");
  }
  return "__initial__";
}
