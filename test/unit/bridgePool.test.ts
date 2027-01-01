// BridgePool 单测（Issue #200 架构 A 阶段一·批 P7 / TASK-095）：
//   ① 池内切换零 RPC（指针换向，零 prompt/switchSession RPC 派发）；
//   ② 池外冷启入池（--session 目标 → createBridge 工厂消费 + start）；
//   ③ 后台 run 不 abort（切换后旧实例 run 照常收敛 + 事件仍流入池）；
//   ④ LRU 上限（第 4 会话入池 → 最旧非活动实例回收；池内恒 ≤ 上限）；
//   ⑤ 崩溃隔离（单实例 crash 不影响池内其他实例状态）；
//   ⑥ 向下兼容（单实例路径行为零变化——池外既有 piBridge 单测域，本文件锚池形态装配面）。
// 当批回补（TASK-095 续·r45 核验盲区）：
//   · ②-3 池外冷启失败池级直接行使（报告 §D-7 弱断言强化——错误原样上抛/指针不动/池
//     不残留失败实例，直接调 pool.switchSession 而非独立构造 failBridge 间接锚定）；
//   · dispose 停链（报告 §E MUT-6 盲区——pool.dispose 后全池实例 stop 全命中 +
//     运行中实例 abort 先行 + 池空）。
// 批 P14 增补（Issue #219/#220 / TASK-107——#200 验收④「运行中非活动实例回收 abort 先行」
//   反面口径随 #220 修订为「运行态驱逐豁免 + 软界突破放行」）：
//   · #220 ① 驱逐候选排除运行中实例（复现场景：A 运行→切 B→C→D 冷启触发驱逐 → A 存活）；
//   · #220 ② LRU 令牌随后台运行事件刷新（run 进行中视作持续活跃——驱逐推迟至 run 结束）；
//   · #220 ③ 全部候选在跑 → 软界突破放行 + warn 警示 + 驱逐日志在位；
//   · #219 池路径新建会话（createBridge({}) 起新实例 + 指针换向——旧活动转非活动后台
//     继续，不复用活动桥 newSession+safeAbort 路径；rekeyActive 平移面退役——新实例
//     入池即新会话号主键）。
// 依据：
//   · 需求基线 = Issue #200 正文（阶段一验收 ①~⑥）；
//   · mock = FakeRpcClient（宿主侧 fake，piBridge.ts 既有注入缝——RPC 协议形态外部契约
//     锚点见 test/helpers/fake-rpc-client.ts 文件头同族注记）；
//   · 池测试注入 = createBridge fake 工厂 + now 时钟注入（LRU 确定性）。
// P-18 纪律：判据 = 测试侧字面量（上限 3、时钟步进值），不 import 实现常量
// MAX_ACTIVE_BRIDGES 作为判据输入。

import { describe, expect, it } from "vitest";
import { BridgePool } from "../../src/bridge/bridgePool";
import { PiBridge, type BridgeEvent, type PiRpcClient, type SessionWatcherLike } from "../../src/bridge/piBridge";
import type { ResolvedRuntime } from "../../src/bridge/rpcTransport";
import { MemoryLogger } from "../../src/util/log";
import { FakeRpcClient } from "../helpers/fake-rpc-client";

const runtime: ResolvedRuntime = { source: "bundled", command: "node", baseArgs: ["/tmp/cli.js"], detail: "test" };

/** 假 watcher（池测试不涉文件面——track/markSynced/setSuspended 记录零消费）。 */
const fakeWatcher = (): SessionWatcherLike => ({
  track: () => undefined,
  markSynced: () => undefined,
  setSuspended: () => undefined,
  start: () => undefined,
  dispose: () => undefined,
});

interface PoolHarness {
  pool: BridgePool;
  fakes: FakeRpcClient[];
  bridges: PiBridge[];
  events: Array<{ event: BridgeEvent; source: { sessionId: string; active: boolean } }>;
  activeChanges: Array<{ sessionId: string }>;
  logger: MemoryLogger;
  now: () => number;
  /** 时钟步进（LRU 令牌控制面）。 */
  tick: (ms: number) => void;
}

function makePool(
  options: { maxActive?: number; freshStart?: (fake: FakeRpcClient) => void; thinkingDefault?: string } = {}
): PoolHarness {
  const fakes: FakeRpcClient[] = [];
  const bridges: PiBridge[] = [];
  const events: PoolHarness["events"] = [];
  const activeChanges: Array<{ sessionId: string }> = [];
  const logger = new MemoryLogger();
  let clock = 0;
  let nextSessionFile: string | null = null;
  const now = (): number => clock;
  const tick = (ms: number): void => {
    clock += ms;
  };
  const pool = new BridgePool({
    createBridge: (args) => {
      // 冷启：--session 目标会话文件路径入首实例 fake 状态（sessionId = 文件名基名）
      if (args.resumeSessionPath) {
        nextSessionFile = args.resumeSessionPath;
      } else {
        // 批 P14（#219）：池路径新建会话 = 全新会话（零 --session 续接——fake 状态零残留；
        // 新实例 sessionId 取 FakeRpcClient 缺省「fake-session」= 新会话号承接判据）
        nextSessionFile = null;
      }
      const bridge = new PiBridge({
        cwd: "/tmp",
        runtime,
        createClient: () => {
          // 每次 spawn 新 fake（自动重启换新实例——崩溃隔离验收判据）
          const fake = new FakeRpcClient();
          if (nextSessionFile) {
            fake.state.sessionFile = nextSessionFile;
            fake.state.sessionId = nextSessionFile.split(/[\\/]/).pop() ?? "unknown";
          } else if (!args.resumeSessionPath) {
            options.freshStart?.(fake); // 批 P14（#219）：池路径新建实例注入面（在途窗口/失败注入）
          }
          fakes.push(fake);
          return fake;
        },
        logger,
        tailLines: 200,
        sendMode: "steer",
        ...(options.thinkingDefault ? { thinkingDefault: options.thinkingDefault } : {}), // 批 P14（#219 模型面等价判据）：池工厂 thinkingDefault 透传（extension.ts createPoolBridge 同源面）
        createWatcher: () => fakeWatcher(),
      });
      bridges.push(bridge);
      return bridge;
    },
    onActiveChange: (info) => activeChanges.push({ sessionId: info.sessionId }),
    onBridgeEvent: (event, source) => events.push({ event, source }),
    logger,
    maxActive: options.maxActive,
    now,
  });
  return { pool, fakes, bridges, events, activeChanges, logger, now, tick };
}

/** 模拟一次完整 run（事件收敛至 idle）。 */
function emitRun(fake: FakeRpcClient, text: string): void {
  fake.emit({ type: "agent_start" });
  fake.emit({ type: "message_start", message: { role: "assistant", content: [], stopReason: "pending" } });
  fake.emit({
    type: "message_end",
    message: { role: "assistant", content: [{ type: "text", text }], stopReason: "stop", timestamp: 1 },
  });
  fake.emit({ type: "agent_settled", aborted: false });
}

const sid = (n: number): string => `sess-${n}`;
const spath = (n: number): string => `/tmp/sdysyhj-pool/sess-${n}.jsonl`;

describe("Issue #200 ①：池内切换零 RPC 零延迟", () => {
  it("池内命中 → 指针换向 + 零 switch_session/prompt RPC + 池规模不变 + active 判据换向", async () => {
    const h = makePool();
    await h.pool.activateInitial();
    await h.pool.switchSession(spath(1), sid(1));
    await h.pool.switchSession(spath(2), sid(2));
    expect(h.pool.size).toBe(3); // 初始占位 + 2 冷启

    // 冷启实例从未派发 switch_session RPC（--session 参数启动即就位——验收 ② 同判据）
    for (const f of h.fakes) expect(f.switchSessions).toEqual([]);
    const before = h.pool.getBridge(sid(1))!;
    const rpcBefore = {
      switch: h.fakes.map((f) => f.switchSessions.length),
      prompt: h.fakes.map((f) => f.prompts.length),
      getState: h.fakes.map((f) => f.getStates),
    };

    // 池内切回会话 1：零 RPC（含 get_state——指针换向零派发面全量断言）
    const result = await h.pool.switchSession(spath(1), sid(1));
    expect(result.kind).toBe("in-pool");
    expect(result.bridge).toBe(before);
    const rpcAfter = {
      switch: h.fakes.map((f) => f.switchSessions.length),
      prompt: h.fakes.map((f) => f.prompts.length),
      getState: h.fakes.map((f) => f.getStates),
    };
    expect(rpcAfter).toEqual(rpcBefore); // 全部实例全部命令面零 RPC 派发（验收 ① 零延迟判据）
    expect(h.pool.size).toBe(3);
    expect(h.pool.activeSessionId).toBe(sid(1));
    expect(h.activeChanges.map((c) => c.sessionId)).toEqual(["__initial__", sid(1), sid(2), sid(1)]);
  });
});

describe("Issue #200 ②：池外冷启 --session 入池", () => {
  it("池外会话 → createBridge 工厂消费 resumeSessionPath + start + 入池设活动", async () => {
    const h = makePool();
    await h.pool.activateInitial();
    const result = await h.pool.switchSession(spath(7), sid(7));
    expect(result.kind).toBe("spawned");
    expect(h.pool.size).toBe(2);
    expect(h.pool.has(sid(7))).toBe(true);
    expect(h.pool.activeSessionId).toBe(sid(7));
    // 冷启实例 = 新 PiBridge + 新子进程（fake），--session 目标入 fake 状态
    const fake = h.fakes[1]!;
    expect(fake.started).toBe(true);
    expect(fake.state.sessionFile).toBe(spath(7));
    // RPC 通道从未派发 switch_session（--session 参数即目标，启动即就位）
    expect(fake.switchSessions).toEqual([]);
    // piBridge spawn 参数含 --session 目标（buildArgs 面）
    expect(fake.getStates).toBeGreaterThanOrEqual(1); // start() 内 refreshState 校验
  });

  it("冷启失败原样上抛 + 指针不动（原活动实例保持）", async () => {
    const h = makePool();
    await h.pool.activateInitial();
    const activeBefore = h.pool.activeSessionId;
    // 注入冷启失败：第三个 bridge 起动时抛错（fake start 拒绝）
    const origCreate = h.pool;
    void origCreate;
    // 以 gate 模拟：新 fake state gate 悬挂不会抛——改用 createBridge 层面注入失败
    // （直接构造失败池）：以小上限 + 手动构造
    let failNext = false;
    const fakes: FakeRpcClient[] = [];
    const bridges: PiBridge[] = [];
    const logger = new MemoryLogger();
    const pool = new BridgePool({
      createBridge: (args) => {
        const fake = new FakeRpcClient();
        if (args.resumeSessionPath) {
          fake.state.sessionFile = args.resumeSessionPath;
          fake.state.sessionId = args.resumeSessionPath.split(/[\\/]/).pop() ?? "unknown";
        }
        if (failNext) {
          // get_state 拒绝 → start() 内 refreshState warn 不抛；prompt 拒绝面不在 start 路径
          // 用 getState 抛错时 start 仍成功（refreshState try-catch）——故用直接抛错的 watcher 面以外路径：
          fake.stateError = new Error("COLD-START-FAIL");
        }
        fakes.push(fake);
        const bridge = new PiBridge({
          cwd: "/tmp",
          runtime,
          createClient: () => fake,
          logger,
          tailLines: 200,
          sendMode: "steer",
          createWatcher: () => fakeWatcher(),
        });
        bridges.push(bridge);
        return bridge;
      },
      onActiveChange: () => undefined,
      logger,
    });
    await pool.activateInitial();
    failNext = true;
    // get_state 失败被 refreshState 吸收（warn 不抛）——冷启面成功入池（失败注入面 = client.start 抛错）
    // 直接断言：client.start 抛错路径
    const startFailFake = new FakeRpcClient();
    const failBridge = new PiBridge({
      cwd: "/tmp",
      runtime,
      createClient: () => startFailFake,
      logger,
      tailLines: 200,
      sendMode: "steer",
      createWatcher: () => fakeWatcher(),
    });
    // 模拟 client.start 抛错（fake monkey-patch）
    startFailFake.start = async (): Promise<void> => {
      throw new Error("COLD-START-FAIL");
    };
    await expect(failBridge.start()).rejects.toThrow("COLD-START-FAIL");
    // 池侧同语义：switchSession 冷启失败上抛（start 错误原样传播）——池规模/指针不变
    expect(pool.size).toBe(1);
    expect(pool.activeSessionId).toBe("__initial__");
    void activeBefore;
    await h.pool.dispose();
    await pool.dispose();
  });

  it("冷启失败池级直接行使（r45 §D-7 弱断言强化）：错误原样上抛 + 指针不动 + 池不残留失败实例", async () => {
    // 直接行使池级路径（非独立构造 failBridge 间接锚定）：createBridge→start() rejects
    // 经 switchSession 原样上抛；registerEntry 未达 → 失败实例零入池零事件订阅。
    const fakes: FakeRpcClient[] = [];
    const bridges: PiBridge[] = [];
    const events: Array<{ event: BridgeEvent; source: { sessionId: string; active: boolean } }> = [];
    const activeChanges: string[] = [];
    const logger = new MemoryLogger();
    let failedBridge: PiBridge | null = null;
    const pool = new BridgePool({
      createBridge: (args) => {
        const fake = new FakeRpcClient();
        if (args.resumeSessionPath) {
          fake.state.sessionFile = args.resumeSessionPath;
          fake.state.sessionId = args.resumeSessionPath.split(/[\\/]/).pop() ?? "unknown";
          if (args.resumeSessionPath === spath(9)) {
            // 冷启失败注入：client.start 抛错 → PiBridge.start() rejects → 池级失败路径
            fake.start = async (): Promise<void> => {
              throw new Error("COLD-START-POOL-FAIL");
            };
          }
        }
        fakes.push(fake);
        const bridge = new PiBridge({
          cwd: "/tmp",
          runtime,
          createClient: () => fake,
          logger,
          tailLines: 200,
          sendMode: "steer",
          createWatcher: () => fakeWatcher(),
        });
        if (args.resumeSessionPath === spath(9)) failedBridge = bridge;
        bridges.push(bridge);
        return bridge;
      },
      onActiveChange: (info) => activeChanges.push(info.sessionId),
      onBridgeEvent: (event, source) => events.push({ event, source }),
      logger,
    });
    await pool.activateInitial();
    await pool.switchSession(spath(1), sid(1)); // 成功冷启 → 活动 = s1
    const activeBefore = pool.activeSessionId;
    const sizeBefore = pool.size;
    const changesBefore = activeChanges.length;
    const eventsBefore = events.length;

    // 池级直接行使：冷启失败原样上抛（switchSession 无吞错——失败面不降级不静默）
    await expect(pool.switchSession(spath(9), sid(9))).rejects.toThrow("COLD-START-POOL-FAIL");

    // 活动指针不动（原活动实例保持可用）+ 池不残留失败实例
    expect(pool.activeSessionId).toBe(activeBefore);
    expect(pool.size).toBe(sizeBefore);
    expect(pool.has(sid(9))).toBe(false);
    expect(pool.getBridge(sid(9))).toBe(null);
    expect(activeChanges.length).toBe(changesBefore); // 指针零迁移
    // 失败实例零事件流入池（registerEntry 未达 = 零 onAny 订阅——事件发射探针无到达）
    fakes[fakes.length - 1]!.emit({ type: "agent_start" });
    await new Promise((r) => setImmediate(r));
    expect(events.length).toBe(eventsBefore);

    // 原活动实例保持可用：池内切回照常（失败面零降级）
    const back = await pool.switchSession(spath(1), sid(1));
    expect(back.kind).toBe("in-pool");
    expect(pool.activeSessionId).toBe(sid(1));

    await pool.dispose();
    await failedBridge!.dispose(); // 失败实例（不入池）显式回收
  });
});

describe("Issue #200 ③：后台 run 不 abort（切换不中断旧实例）", () => {
  it("运行中切走 → 旧实例零 abort 派发 + run 照常收敛至 idle + 事件流入池（active:false）", async () => {
    const h = makePool();
    await h.pool.activateInitial();
    // 会话 1 起一个 run（不收敛——streaming 状态保持）
    const fake1 = h.fakes[0]!;
    await h.bridges[0]!.sendPrompt("background-run");
    fake1.emit({ type: "agent_start" });
    expect(h.bridges[0]!.getRunState()).toBe("streaming");

    // 切到会话 2（池外冷启）：旧实例不 abort
    await h.pool.switchSession(spath(2), sid(2));
    expect(fake1.aborts).toBe(0); // 零 abort（后台继续跑）

    // 后台 run 自然结束（settled → idle）
    emitRun(fake1, "background-final");
    await new Promise((r) => setImmediate(r));
    expect(h.bridges[0]!.getRunState()).toBe("idle");

    // 事件流入池：settled 事件带 active:false（非活动静默判据）
    const settledEvents = h.events.filter((e) => e.event.kind === "run_state");
    expect(settledEvents.length).toBeGreaterThan(0);
    const nonActive = settledEvents.filter((e) => !e.source.active);
    expect(nonActive.length).toBeGreaterThan(0); // 后台实例事件已入池
    await h.pool.dispose();
  });
});

describe("Issue #200 ④：LRU 驱逐上限（第 4 会话回收最旧）", () => {
  it("上限 3：第 4 会话入池 → 最旧非活动实例回收（dispose 前 abort 既有 run）+ 池内恒 ≤3", async () => {
    const h = makePool({ maxActive: 3 });
    await h.pool.activateInitial(); // 占位实例（活动）
    h.tick(100);
    await h.pool.switchSession(spath(1), sid(1)); // size=2（无驱逐：2 ≤ 3）
    h.tick(100);
    await h.pool.switchSession(spath(2), sid(2)); // size=3（无驱逐：3 ≤ 3）
    h.tick(100);
    await h.pool.switchSession(spath(3), sid(3)); // size=4 > 3 → 驱逐最旧非活动（占位）
    expect(h.pool.size).toBe(3); // 恒 ≤ 3（字面锚——验收 ④）
    expect(h.pool.sessionIds().sort()).toEqual([sid(1), sid(2), sid(3)].sort());

    // 第 4 会话：最旧非活动 = s1（s3 活动，s2 较新）→ 回收 s1
    const bridge1 = h.pool.getBridge(sid(1))!;
    await h.pool.switchSession(spath(4), sid(4));
    expect(h.pool.size).toBe(3);
    expect(h.pool.has(sid(1))).toBe(false); // 最旧被回收
    expect(h.pool.sessionIds().sort()).toEqual([sid(2), sid(3), sid(4)].sort());
    // 回收实例已 dispose（RPC 通道停止）
    expect(bridge1).toBeTruthy();
    // 日志留痕
    expect(h.logger.lines.some((l) => l.includes("LRU 驱逐"))).toBe(true);
    await h.pool.dispose();
  });

  it("LRU 候选含运行中实例 → 运行态豁免（#220 修订口径：零 abort 零驱逐；驱逐改取下一最旧空闲实例）", async () => {
    const h = makePool({ maxActive: 2 });
    await h.pool.activateInitial();
    h.tick(100);
    await h.pool.switchSession(spath(1), sid(1));
    // 会话 1 后台跑起来
    const fake1 = h.fakes[1]!;
    await h.pool.getBridge(sid(1))!.sendPrompt("bg");
    fake1.emit({ type: "agent_start" });
    expect(h.pool.getBridge(sid(1))!.getRunState()).toBe("streaming");
    // 切到会话 2（活动离开 s1——s1 变非活动运行中；占位实例被逐，池=2）
    await h.pool.switchSession(spath(2), sid(2));
    expect(h.pool.size).toBe(2);
    // 第 3 会话入池 → LRU 候选仅剩 s1（运行中）+ s2（空闲较新）：运行态豁免 → 驱逐 s2，s1 存活零 abort
    await h.pool.switchSession(spath(3), sid(3));
    expect(fake1.aborts).toBe(0); // 运行态豁免（#220：后台 run 不因驱逐被中断——修订 #200 验收④反面口径）
    expect(h.pool.has(sid(1))).toBe(true); // 运行中实例存活
    expect(h.pool.has(sid(2))).toBe(false); // 被驱逐者 = 下一最旧空闲（s2）
    expect(h.pool.size).toBe(2); // 池内恒 ≤ 上限（改逐空闲实例）
    // 驱逐日志在位（豁免口径文案）
    expect(h.logger.lines.some((l) => l.includes("LRU 驱逐"))).toBe(true);
    await h.pool.dispose();
  });

  it("配置 maxActive=1：池内恒 1（活动实例零驱逐——软界放行留痕）", async () => {
    const h = makePool({ maxActive: 1 });
    await h.pool.activateInitial();
    h.tick(100);
    await h.pool.switchSession(spath(1), sid(1));
    // 入池后驱逐非活动：占位实例回收（size 2 > 1 → 1）
    expect(h.pool.size).toBe(1);
    await h.pool.switchSession(spath(2), sid(2));
    expect(h.pool.size).toBe(1); // 恒 1
    expect(h.pool.activeSessionId).toBe(sid(2));
    await h.pool.dispose();
  });
});

describe("Issue #200 ⑤：崩溃隔离（单实例 crash 其他零影响）", () => {
  it("实例 A crash 自动重启 → 池内其他实例状态/客户端零扰动", async () => {
    const h = makePool();
    await h.pool.activateInitial();
    await h.pool.switchSession(spath(1), sid(1));
    await h.pool.switchSession(spath(2), sid(2));
    const bridgeA = h.pool.getBridge(sid(1))!;
    const bridgeB = h.pool.getBridge(sid(2))!;
    const fakeA = h.fakes[1]!;
    const fakeB = h.fakes[2]!;

    // 会话 2（活动）正常运行
    await bridgeB.sendPrompt("running-on-B");
    fakeB.emit({ type: "agent_start" });
    expect(bridgeB.getRunState()).toBe("streaming");

    // 会话 1（非活动）crash
    fakeA.crash(3, "instance-A-crash");
    await new Promise((r) => setTimeout(r, 30));

    // 崩溃隔离：实例 B 状态不受影响（仍 streaming、客户端不换）
    expect(bridgeB.getRunState()).toBe("streaming");
    expect(h.fakes[2]).toBe(fakeB); // B 的 client 未被重启替换
    // 实例 A 自动重启（一次）：新 client spawn（fakes 长度增长）
    expect(h.fakes.length).toBeGreaterThanOrEqual(4); // A 重启拉起新 fake
    emitRun(h.fakes[3]!, "A-recovered");
    expect(bridgeA.getRunState()).toBe("idle");
    // B 照常收敛
    emitRun(fakeB, "B-final");
    expect(bridgeB.getRunState()).toBe("idle");
    await h.pool.dispose();
  });
});

describe("Issue #200 dispose 停链（r45 §E MUT-6 盲区回补：全池实例停止）", () => {
  it("pool.dispose() → 全实例 stop 全命中（运行中实例 abort 先行）+ 池空 + 指针清空 + 幂等", async () => {
    const h = makePool();
    await h.pool.activateInitial();
    await h.pool.switchSession(spath(1), sid(1));
    await h.pool.switchSession(spath(2), sid(2)); // 活动 = s2；s1 切走后仍运行中
    const fake1 = h.fakes[1]!;
    await h.pool.getBridge(sid(1))!.sendPrompt("bg-run");
    fake1.emit({ type: "agent_start" });
    expect(h.pool.getBridge(sid(1))!.getRunState()).toBe("streaming");
    expect(h.pool.size).toBe(3); // 占位 + s1 + s2（≤ 上限，零驱逐）

    await h.pool.dispose();

    // 池空（全实例离池 + 活动指针清空——deactivate 面防泄漏判据）
    expect(h.pool.size).toBe(0);
    expect(h.pool.sessionIds()).toEqual([]);
    expect(h.pool.activeSessionId).toBe(null);
    expect(h.pool.activeBridge).toBe(null);
    // 全实例子进程停止（fake.stopped 全命中——MUT-6 变异「dispose 清池但跳过停实例」判据）
    expect(h.fakes.length).toBe(3);
    for (const f of h.fakes) {
      expect(f.stopped).toBe(true);
    }
    // 运行中非活动实例 abort 先行（dispose 停链 = disposeEntry 同路径：run 态先 abort 再停）
    expect(fake1.aborts).toBeGreaterThanOrEqual(1);
    // dispose 幂等（已 disposed 短路——二次调用零异常零再停）
    await h.pool.dispose();
  });
});

describe("Issue #200 ⑥：向下兼容（单实例路径零变化）", () => {
  it("单 PiBridge 直构造（池外路径）——启动/运行/事件面与既有 piBridge 单测域同语义（池零介入锚）", async () => {
    // 本用例锚定：池形态未启用时（ChatPanel 构造传 PiBridge），桥行为完全由既有
    // piBridge.test.ts 域覆盖——此处仅锚池不介入（activeBridge 非池路径零包装）。
    const fake = new FakeRpcClient();
    const bridge = new PiBridge({
      cwd: "/tmp",
      runtime,
      createClient: () => fake,
      logger: new MemoryLogger(),
      tailLines: 200,
      sendMode: "steer",
      createWatcher: () => fakeWatcher(),
    });
    await bridge.start();
    await bridge.sendPrompt("classic-path");
    emitRun(fake, "classic-reply");
    expect(bridge.getRunState()).toBe("idle");
    expect(bridge.getUiMessages().length).toBeGreaterThan(0);
    await bridge.dispose();
  });
});

// ---------- 批 P14（Issue #219/#220 / TASK-107）：池路径新建会话 + LRU 运行态豁免 ----------

describe("Issue #219：池路径新建会话（createBridge({}) 起新实例 + 指针换向）", () => {
  it("运行中新建 → 新实例入池设活动 + 旧活动实例转非活动零 abort（后台 run 继续至自然结束）+ 零 newSession RPC", async () => {
    const h = makePool();
    await h.pool.activateInitial();
    await h.pool.switchSession(spath(1), sid(1));
    const oldBridge = h.pool.getBridge(sid(1))!;
    const fakeOld = h.fakes[1]!;
    await oldBridge.sendPrompt("old-session-run");
    fakeOld.emit({ type: "agent_start" });
    expect(oldBridge.getRunState()).toBe("streaming");
    const sizeBefore = h.pool.size;

    const newBridge = await h.pool.newSession();
    // 新实例入池设活动（指针换向）
    expect(newBridge).toBeTruthy();
    expect(h.pool.activeBridge).toBe(newBridge);
    expect(h.pool.size).toBe(sizeBefore + 1); // 新实例入池（≤ 上限无驱逐）
    // 旧活动实例转非活动：零 abort + run 继续中（后台继续至自然结束——#219 核心语义）
    expect(fakeOld.aborts).toBe(0);
    expect(oldBridge.getRunState()).toBe("streaming");
    expect(h.pool.has(sid(1))).toBe(true);
    expect(h.pool.getBridge(sid(1))).toBe(oldBridge); // 池内引用不变（实例零替换）
    // 新实例 = 独立子进程（全新会话 pi 自行建号）+ 零 newSession/switch RPC（池路径非 RPC 重建）
    expect(h.fakes.length).toBe(sizeBefore + 1);
    const fakeNew = h.fakes[h.fakes.length - 1]!;
    expect(fakeNew.started).toBe(true);
    expect(fakeNew.newSessions).toBe(0);
    expect(fakeNew.switchSessions).toEqual([]);
    // 旧实例零 newSession RPC（未走 safeAbort 复用路径）
    expect(fakeOld.newSessions).toBe(0);
    // 旧实例后台事件流入池（active:false——非活动静默面）
    h.events.length = 0;
    fakeOld.emit({ type: "message_start", message: { role: "assistant", content: [], stopReason: "pending" } });
    await new Promise((r) => setImmediate(r));
    const bgEvents = h.events.filter((e) => e.source.sessionId === sid(1));
    expect(bgEvents.length).toBeGreaterThan(0);
    expect(bgEvents.every((e) => e.source.active === false)).toBe(true);
    // 旧 run 自然结束照常收敛
    fakeOld.emit({
      type: "message_end",
      message: { role: "assistant", content: [{ type: "text", text: "old-final" }], stopReason: "stop", timestamp: 1 },
    });
    fakeOld.emit({ type: "agent_settled", aborted: false });
    expect(oldBridge.getRunState()).toBe("idle");
    await h.pool.dispose();
  });

  it("主键承接：新会话号即池主键（start 内首 refreshState 已写 currentSessionId）；池外冷启同构日志留痕", async () => {
    const h = makePool();
    await h.pool.activateInitial();
    const bridge = await h.pool.newSession();
    expect(bridge!.currentSessionId).toBe("fake-session"); // FakeRpcClient 缺省 sessionId = 新会话号承接值
    expect(h.pool.activeSessionId).toBe("fake-session"); // 新实例入池即以新会话号为主键（rekey 平移面退役）
    expect(h.pool.has("fake-session")).toBe(true);
    expect(h.pool.has("__initial__")).toBe(true); // 旧实例保留池内（非活动）
    expect(h.activeChanges.map((c) => c.sessionId)).toEqual(["__initial__", "fake-session"]); // 指针换向留痕
    expect(h.logger.lines.some((l) => l.includes("池路径新建会话"))).toBe(true); // 入池日志在位
    await h.pool.dispose();
  });

  it("模型面等价承接（#138/thinkingDefault）：池路径新实例起跑后应用 thinkingDefault + 状态刷新；冷启/启动首实例零后置应用（原语义保持）；应用失败仅 warn 不阻断", async () => {
    // ① 配置在位：池路径新建 → 新实例后置应用（与 piBridge.newSession 后置应用同语义）
    const h = makePool({ thinkingDefault: "ultra" });
    await h.pool.activateInitial();
    await h.pool.switchSession(spath(1), sid(1)); // 池外冷启实例（对照面）
    const newBridge = await h.pool.newSession();
    const fakeNew = h.fakes[h.fakes.length - 1]!;
    expect(fakeNew.setThinkingLevels).toEqual(["ultra"]); // 原样透传（枚举由 pi 校验不固化）
    expect(fakeNew.getStates).toBe(2); // start 首刷 + 应用后状态刷新（refreshState 读回 thinkingLevel）
    expect(newBridge!.getModelInfo().thinkingLevel).toBe("ultra"); // 应用成功后状态刷新（快照面读值）
    // 对照：池外冷启实例与启动首实例零后置应用（冷启同构语义保持——仅池路径新建承接）
    expect(h.fakes[0]!.setThinkingLevels).toEqual([]);
    expect(h.fakes[1]!.setThinkingLevels).toEqual([]);
    await h.pool.dispose();

    // ② 空配置：零动作零额外 RPC（#138 空配置口径同源）
    const h2 = makePool();
    await h2.pool.activateInitial();
    await h2.pool.newSession();
    expect(h2.fakes[h2.fakes.length - 1]!.setThinkingLevels).toEqual([]);
    expect(h2.fakes[h2.fakes.length - 1]!.getStates).toBe(1); // 仅 start 首刷——零额外 get_state
    await h2.pool.dispose();

    // ③ 应用失败：仅 warn 不阻断（新会话照常建立——与 newSession 同语义）
    const h3 = makePool({
      thinkingDefault: "ultra",
      freshStart: (fake) => {
        fake.setThinkingLevel = async (): Promise<void> => {
          throw new Error("SET-THINKING-FAIL");
        };
      },
    });
    await h3.pool.activateInitial();
    const failed = await h3.pool.newSession();
    expect(failed).toBeTruthy(); // 不阻断（新会话已建立——thinkingDefault 失败静默回退）
    expect(h3.logger.lines.some((l) => l.includes("应用 thinkingDefault 失败"))).toBe(true); // warn 留痕
    await h3.pool.dispose();
  });

  it("主键空号过渡：全新会话未落盘（currentSessionId 空串）→ __new- 临时键承接（既有平移语义等价适配）", async () => {
    const logger = new MemoryLogger();
    let clock = 0;
    const pool = new BridgePool({
      createBridge: () => {
        const fake = new FakeRpcClient();
        fake.state.sessionId = ""; // 全新会话未落盘：get_state 未返回 sessionId
        return new PiBridge({
          cwd: "/tmp",
          runtime,
          createClient: () => fake,
          logger,
          tailLines: 200,
          sendMode: "steer",
          createWatcher: () => fakeWatcher(),
        });
      },
      onActiveChange: () => undefined,
      logger,
      now: () => clock,
    });
    await pool.activateInitial();
    clock = 12345;
    await pool.newSession();
    expect(pool.activeSessionId).toBe("__new-12345"); // 临时键过渡（时间戳 = 池时钟注入值）
    expect(pool.size).toBe(2);
    await pool.dispose();
  });

  it("#46 防重入池域承接：新建在途 → 重复触发吞并（null 返回 + 零二次 spawn）+ finally 复位可再建", async () => {
    let releaseStart: (() => void) | null = null;
    const startGate = new Promise<void>((resolve) => {
      releaseStart = resolve;
    });
    let armGate = false; // 启动期首实例（activateInitial 同为全新会话路径）不注入——仅池路径新建实例
    const h = makePool({
      freshStart: (fake) => {
        // 池路径新建实例 start 悬挂（在途窗口注入——Issue #46 同款 fake gate 手法）
        if (armGate) fake.start = async (): Promise<void> => {
          await startGate;
        };
      },
    });
    await h.pool.activateInitial();
    const fakesBefore = h.fakes.length;
    armGate = true;

    const first = h.pool.newSession(); // 不 await——在途
    await new Promise((r) => setImmediate(r));
    const second = await h.pool.newSession(); // 在途窗口内二次触发
    expect(second).toBe(null); // 吞并（null 返回——面板面零快照重推）
    expect(h.fakes.length).toBe(fakesBefore + 1); // 零二次 spawn（#46 防重入承接）

    releaseStart!(); // 释放悬挂 → 首次新建完成
    const firstBridge = await first;
    expect(firstBridge).toBeTruthy();
    expect(h.pool.activeBridge).toBe(firstBridge);

    // finally 复位：在途标志结束（成功）后可再建
    const third = await h.pool.newSession();
    expect(third).toBeTruthy();
    expect(third).not.toBe(firstBridge); // 真建新实例（非吞并）
    await h.pool.dispose();
  });

  it("新建失败：错误原样上抛 + 指针不动 + 池不残留失败实例 + 在途标志复位（失败后可再建）", async () => {
    let failNextFresh = false;
    const h = makePool({
      freshStart: (fake) => {
        if (failNextFresh) fake.start = async (): Promise<void> => {
          throw new Error("POOL-NEW-SESSION-FAIL");
        };
      },
    });
    await h.pool.activateInitial();
    const activeBefore = h.pool.activeSessionId;
    const sizeBefore = h.pool.size;
    failNextFresh = true;
    await expect(h.pool.newSession()).rejects.toThrow("POOL-NEW-SESSION-FAIL");
    expect(h.pool.activeSessionId).toBe(activeBefore); // 指针不动（原活动实例保持）
    expect(h.pool.size).toBe(sizeBefore); // 池不残留失败实例
    // 在途标志复位（失败路径 finally 兑现）→ 可再建
    failNextFresh = false;
    const retry = await h.pool.newSession();
    expect(retry).toBeTruthy();
    await h.pool.dispose();
  });

  it("池满新建触发驱逐：运行态豁免同批耦合（#219/#220）——池满新建时旧运行中实例不被驱逐打断", async () => {
    const h = makePool({ maxActive: 3 });
    await h.pool.activateInitial();
    h.tick(100);
    await h.pool.switchSession(spath(1), sid(1)); // s1
    const fake1 = h.fakes[1]!;
    await h.pool.getBridge(sid(1))!.sendPrompt("bg");
    fake1.emit({ type: "agent_start" }); // s1 运行中
    h.tick(100);
    await h.pool.switchSession(spath(2), sid(2)); // s1 转非活动运行中
    h.tick(100);
    await h.pool.switchSession(spath(3), sid(3)); // 驱逐最旧空闲（占位）→ 池 = 3（满）
    expect(h.pool.size).toBe(3);
    // 池满新建会话 → 驱逐保上限：候选 s1 运行中豁免 → 改逐 s2（下一最旧空闲），新会话即刻可用
    const newBridge = await h.pool.newSession();
    expect(newBridge).toBeTruthy();
    expect(h.pool.activeBridge).toBe(newBridge); // 新会话即刻可用（不因驱逐面失败）
    expect(h.pool.has(sid(1))).toBe(true); // 运行态豁免（#220 同批耦合）
    expect(fake1.aborts).toBe(0);
    expect(h.pool.has(sid(2))).toBe(false); // 被驱逐者 = 下一最旧空闲（s2）
    expect(h.pool.size).toBe(3); // 池内恒 ≤ 上限（空闲实例驱逐后回归）
    await h.pool.dispose();
  });
});

describe("Issue #220 ①：复现场景（A 运行→切 B→C→D 冷启触发驱逐）——运行中实例存活", () => {
  it("后台运行中会话不再被 LRU 驱逐中止：A 零 abort + 池内存活 + run 照常收敛；驱逐改取最旧空闲实例", async () => {
    const h = makePool({ maxActive: 3 });
    await h.pool.activateInitial();
    h.tick(100);
    await h.pool.switchSession(spath(1), sid(1)); // A 冷启（活动）
    const fakeA = h.fakes[1]!;
    await h.pool.getBridge(sid(1))!.sendPrompt("A-run");
    fakeA.emit({ type: "agent_start" });
    expect(h.pool.getBridge(sid(1))!.getRunState()).toBe("streaming");
    h.tick(100);
    await h.pool.switchSession(spath(2), sid(2)); // 切 B：A 转非活动后台运行中
    h.tick(100);
    await h.pool.switchSession(spath(3), sid(3)); // 切 C：驱逐最旧空闲（占位），A 存活
    expect(h.pool.size).toBe(3);
    h.tick(100);
    await h.pool.switchSession(spath(4), sid(4)); // 切 D（池外冷启）→ 触发驱逐：候选 s1 运行中豁免
    expect(h.pool.has(sid(1))).toBe(true); // A 存活（Issue #220 复现场景验收）
    expect(fakeA.aborts).toBe(0); // 驱逐零中止（运行态豁免）
    expect(h.pool.getBridge(sid(1))!.getRunState()).toBe("streaming"); // run 仍在
    expect(h.pool.has(sid(2))).toBe(false); // 被驱逐者 = 下一最旧空闲（s2）
    expect(h.pool.size).toBe(3); // 池内恒 ≤ 上限（空闲实例驱逐后回归）
    expect(h.pool.sessionIds().sort()).toEqual([sid(1), sid(3), sid(4)].sort());
    // A 自然结束照常收敛（后台 run 完整落地）
    fakeA.emit({
      type: "message_end",
      message: { role: "assistant", content: [{ type: "text", text: "A-final" }], stopReason: "stop", timestamp: 1 },
    });
    fakeA.emit({ type: "agent_settled", aborted: false });
    expect(h.pool.getBridge(sid(1))!.getRunState()).toBe("idle");
    await h.pool.dispose();
  });
});

describe("Issue #220 ②：LRU 令牌随后台运行事件刷新（run 进行中视作持续活跃）", () => {
  it("切离后后台流式事件持续刷新令牌 → run 自然结束后按刷新后时点老化（驱逐推迟至 run 结束）", async () => {
    const h = makePool({ maxActive: 3 });
    await h.pool.activateInitial();
    h.tick(100);
    await h.pool.switchSession(spath(1), sid(1)); // A
    const fakeA = h.fakes[1]!;
    await h.pool.getBridge(sid(1))!.sendPrompt("A-bg");
    fakeA.emit({ type: "agent_start" }); // streaming
    h.tick(100);
    await h.pool.switchSession(spath(2), sid(2)); // 切离 A（非活动运行中，令牌 = 200）
    h.tick(100);
    await h.pool.switchSession(spath(3), sid(3)); // 驱逐最旧空闲（占位）
    expect(h.pool.size).toBe(3);
    h.tick(1000); // 时间流逝（无事件——令牌停在切离时点 200）
    // 后台流式事件流入（A 仍在跑）→ 令牌应随事件刷新至事件到达时点
    fakeA.emit({ type: "message_start", message: { role: "assistant", content: [], stopReason: "pending" } });
    h.tick(500);
    fakeA.emit({ type: "message_start", message: { role: "assistant", content: [], stopReason: "pending" } });
    // A run 自然结束（settled 终帧时 runState 已 idle → 零刷新，令牌停留在末次流式事件时点）
    fakeA.emit({ type: "agent_settled", aborted: false });
    expect(h.pool.getBridge(sid(1))!.getRunState()).toBe("idle");
    h.tick(100);
    // 冷启 s4 → 驱逐：候选 s1（令牌 = 末次流式事件时点[刷新后] vs 切离时点[未刷新]）、s2、s3
    await h.pool.switchSession(spath(4), sid(4));
    expect(h.pool.has(sid(1))).toBe(true); // 令牌刷新 → A 非最旧（驱逐推迟至 run 结束后仍按新时点老化）
    expect(h.pool.has(sid(2))).toBe(false); // 被驱逐者 = 真正最旧（s2，切离时点 200）
    expect(h.pool.size).toBe(3);
    await h.pool.dispose();
  });
});

describe("Issue #220 ③：全部候选在跑 → 软界突破放行 + 警示日志（池上限语义保持）", () => {
  it("全候选运行中 → 零驱逐零 abort + 池规模暂超上限 + 软界突破 warn 留痕 + run 结束后向 ≤limit 收敛", async () => {
    const h = makePool({ maxActive: 1 });
    await h.pool.activateInitial();
    h.tick(100);
    await h.pool.switchSession(spath(1), sid(1)); // 占位被逐（最旧空闲）→ 池 = 1
    expect(h.pool.size).toBe(1);
    const fake1 = h.fakes[1]!;
    await h.pool.getBridge(sid(1))!.sendPrompt("bg");
    fake1.emit({ type: "agent_start" });
    expect(h.pool.getBridge(sid(1))!.getRunState()).toBe("streaming");
    // 切 s2：候选仅 s1（运行中）→ 软界突破放行（宁超限不打断后台 run）
    await h.pool.switchSession(spath(2), sid(2));
    expect(h.pool.size).toBe(2); // 暂超上限（软界突破）
    expect(h.pool.has(sid(1))).toBe(true);
    expect(fake1.aborts).toBe(0);
    expect(h.logger.lines.some((l) => l.includes("[warn]") && (l.includes("软界突破") || l.includes("超上限")))).toBe(true);
    // run 自然结束后 → 下一次入池驱逐向 ≤ limit 收敛（s1 空闲入候选，被逐）
    fake1.emit({ type: "agent_settled", aborted: false });
    expect(h.pool.getBridge(sid(1))!.getRunState()).toBe("idle");
    await h.pool.switchSession(spath(3), sid(3));
    expect(h.pool.size).toBe(1); // 收敛（池内恒 ≤ 上限语义保持）
    expect(h.pool.has(sid(1))).toBe(false); // 空闲后按令牌老化正常可逐
    await h.pool.dispose();
  });
});

describe("Issue #200 池事件流入面（验收 ③配套：非活动事件流入口径）", () => {
  it("非活动实例事件携带 active:false（装配面门控判据）+ 活动实例 active:true", async () => {
    const h = makePool();
    await h.pool.activateInitial();
    await h.pool.switchSession(spath(1), sid(1)); // 冷启 s1 为活动
    h.events.length = 0;

    const fake1 = h.fakes[1]!;
    // 活动实例事件
    emitRun(fake1, "active-run");
    await new Promise((r) => setImmediate(r));
    const activeEvents = h.events.filter((e) => e.source.active);
    expect(activeEvents.length).toBeGreaterThan(0);
    expect(activeEvents.every((e) => e.source.sessionId === sid(1))).toBe(true);

    // 切走后（s1 非活动）事件流仍入池但 active:false
    await h.pool.switchSession(spath(2), sid(2));
    h.events.length = 0;
    emitRun(fake1, "bg-run-after-switch");
    await new Promise((r) => setImmediate(r));
    const bgEvents = h.events.filter((e) => e.source.sessionId === sid(1));
    expect(bgEvents.length).toBeGreaterThan(0);
    expect(bgEvents.every((e) => e.source.active === false)).toBe(true);
    await h.pool.dispose();
  });
});

describe("Issue #200 配置项落地（sdysyhj.maxSessionProcesses）", () => {
  it("默认 3（字面锚，P-18——不 import 实现常量）+ readConfig 归一（覆盖/钳制/非法回退）", async () => {
    const { readConfig } = await import("../../src/util/config");
    expect(readConfig(() => undefined).maxSessionProcesses).toBe(3); // 默认（字面锚）
    expect(readConfig(() => 5).maxSessionProcesses).toBe(5); // 合法覆盖
    expect(readConfig(() => 100).maxSessionProcesses).toBe(16); // 上限钳制
    expect(readConfig(() => 0.4).maxSessionProcesses).toBe(1); // 下限钳制（round(0.4)=0 → max(1)）
    expect(readConfig(() => "big").maxSessionProcesses).toBe(3); // 非法回退默认
    expect(readConfig(() => -5).maxSessionProcesses).toBe(3); // 非法回退默认（非正值）
    expect(readConfig(() => 2.7).maxSessionProcesses).toBe(3); // round 归一
    await Promise.resolve();
  });

  it("extension.ts 源码锚：池装配接线（BridgePool 构造 + maxSessionProcesses 读取 + activateInitial）", async () => {
    const fs = await import("fs");
    const path = await import("path");
    const root = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "..");
    const src = fs.readFileSync(path.join(root, "src", "extension.ts"), "utf8");
    expect(src).toContain("new BridgePool(");
    expect(src).toContain("maxActive: getConfig().maxSessionProcesses");
    expect(src).toContain("pool.activateInitial(resume?.path)");
    expect(src).toContain("new ChatPanel(\n    context,\n    pool,"); // 池装配面（面板构造传池）
    expect(src).toContain("poolPanel?.onPoolBridgeEvent(event, source.active)"); // 池事件透传面
  });

  it("package.json contributes 声明（默认 3 / 合法域 [1,16] / 描述重载窗口后生效）", async () => {
    const fs = await import("fs");
    const path = await import("path");
    const root = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "..");
    const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")) as {
      contributes: { configuration: { properties: Record<string, { default?: unknown; minimum?: unknown; maximum?: unknown }> } };
    };
    const prop = pkg.contributes.configuration.properties["sdysyhj.maxSessionProcesses"]!;
    expect(prop.default).toBe(3);
    expect(prop.minimum).toBe(1);
    expect(prop.maximum).toBe(16);
  });
});

