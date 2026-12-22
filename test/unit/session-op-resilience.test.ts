// Issue #102（TASK-059 批次 F）：会话重建 RPC 韧性定向单测。
// 覆盖面（对照修复规格四项）：
//   ① 超时档位（rpcClient：new_session/switch_session 独立 90s 档 + sessionOpTimeoutMs 覆盖
//      + requestTimeoutMs 全局档 ?? 链语义保持 + 普通命令档不动）；
//   ② 探针分类双路径（piBridge：探针通→不杀/文案；探针超时/快速失败→wedged 重启触发+文案）；
//   ③ 重启机制调用断言（崩溃/wedged 共用重启体：旧 client 停止差异面 + 新 client spawn +
//      get_state 校验 + 「自动重启一次」预算对齐）；
//   ④ 配置项接线（sdysyhj.rpcSessionOpTimeoutMs：默认 90s 字面锚 + 覆盖/钳制/非法回退 +
//      extension.ts createClient 源码锚）；
//   ⑤ 错误 hint 传递（hostActions.guard：SessionOpTimeoutError.hint → error 卡双字段）。
// 依据三源锚点：
//   · 需求基线 = Issue #102 修复规格（超时档 90s / 探针 5s / 文案 / hint）；
//   · 外部契约 = pi 随附文档 node_modules/@earendil-works/pi-coding-agent/docs/rpc-commands.md
//     §new_session（L130–150）/§switch_session（L592–607）/§get_state（L154 起）——
//     命令形态与响应结构；pi rpc-mode 命令为并发派发非串行化（dist/modes/rpc/rpc-mode.js
//     handleInputLine void 派发）——「生成占用命令通道」的通道级根因留档见 TASK-059 设计偏差节；
//   · mock 对齐 = FakeRpcClient/FakeChildProcess 为宿主侧 fake（rpcClient.ts/piBridge.ts 既有
//     注入缝）；RpcTimeoutError 为我方错误契约（非外部系统行为），探针窗口经
//     PiBridgeOptions.sessionOpProbeTimeoutMs 注入小值换取确定性（无时钟等待）。
// P-18 纪律：档位判据 = 测试侧字面量（90000/15000/30000/80/40ms），不 import 实现常量
// SESSION_OP_TIMEOUT_MS 作为判据输入（被测常量仅由实现内部驱动超时行为）。

import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
import { describe, expect, it, vi } from "vitest";
import { PiBridge, SessionOpTimeoutError, type SessionWatcherLike } from "../../src/bridge/piBridge";
import { RpcClient, RpcTimeoutError } from "../../src/bridge/rpcClient";
import { PiRuntimeError, type ResolvedRuntime } from "../../src/bridge/rpcTransport";
import { createHostActions } from "../../src/panel/hostActions";
import type { HostToWebview } from "../../src/panel/messages";
import { DEFAULT_CONFIG, readConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";
import { FakeChildProcess, makeFakeSpawn } from "../helpers/fake-child-process";
import { FakeRpcClient, waitFor } from "../helpers/fake-rpc-client";

const runtime: ResolvedRuntime = { source: "bundled", command: "node", baseArgs: ["/tmp/cli.js"], detail: "test" };

const repoRoot = (() => {
  let p = decodeURIComponent(import.meta.url.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "").replace(/\/test\/unit$/, "");
})();
const readRepo = (rel: string): string => fs.readFileSync(path.join(repoRoot, rel), "utf8");

/** 悬挂 Promise（探针窗口内无应答的确定性注入——不 resolve 不 reject）。 */
const hang = (): Promise<void> => new Promise(() => {});

// ---------- ① 会话重建类命令独立超时档（rpcClient） ----------

describe("Issue #102 ①：会话重建类命令独立超时档（rpcClient）", () => {
  it("默认档位（字面锚，P-18）：new_session/switch_session 90s 独立档；普通命令档不动（get_state 15s / steer 30s）", async () => {
    vi.useFakeTimers();
    try {
      const harness = makeFakeSpawn();
      const client = new RpcClient({ command: "fake-pi", args: ["--mode", "rpc"], cwd: "/tmp", spawnFn: harness.spawnFn });
      await client.start();
      void harness.children[0]; // 假子进程不回 response → 各命令在自身档位超时
      const errNew = rejectAsError(client.newSession());
      const errSwitch = rejectAsError(client.switchSession("/tmp/s.jsonl"));
      const errState = rejectAsError(client.getState());
      const errSteer = rejectAsError(client.steer("x"));
      await vi.advanceTimersByTimeAsync(90_000);
      const [eNew, eSwitch, eState, eSteer] = await Promise.all([errNew, errSwitch, errState, errSteer]);
      expect(eNew).toBeInstanceOf(RpcTimeoutError);
      expect(eNew.message).toBe("RPC 命令超时（new_session，90000ms）");
      expect(eSwitch).toBeInstanceOf(RpcTimeoutError);
      expect(eSwitch.message).toBe("RPC 命令超时（switch_session，90000ms）");
      expect(eState.message).toBe("RPC 命令超时（get_state，15000ms）");
      expect(eSteer.message).toBe("RPC 命令超时（steer，30000ms）");
      await client.stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it("sessionOpTimeoutMs 覆盖会话重建档（配置消费面）+ RpcTimeoutError 类型契约", async () => {
    const harness = makeFakeSpawn();
    const client = new RpcClient({
      command: "fake-pi",
      args: ["--mode", "rpc"],
      cwd: "/tmp",
      spawnFn: harness.spawnFn,
      sessionOpTimeoutMs: 80,
    });
    await client.start();
    const eNew = await rejectAsError(client.newSession());
    expect(eNew).toBeInstanceOf(RpcTimeoutError);
    expect(eNew.message).toBe("RPC 命令超时（new_session，80ms）");
    const eSwitch = await rejectAsError(client.switchSession("/tmp/a.jsonl"));
    expect(eSwitch.message).toBe("RPC 命令超时（switch_session，80ms）");
    await client.stop();
  });

  it("requestTimeoutMs 全局档语义保持（?? 链不动）：全局覆盖仍优先于 per-command 档（生产不设置，扩展接线走 sessionOpTimeoutMs）", async () => {
    const harness = makeFakeSpawn();
    const client = new RpcClient({
      command: "fake-pi",
      args: ["--mode", "rpc"],
      cwd: "/tmp",
      spawnFn: harness.spawnFn,
      requestTimeoutMs: 40,
    });
    await client.start();
    await expect(client.getState()).rejects.toThrow("RPC 命令超时（get_state，40ms）");
    await expect(client.newSession()).rejects.toThrow("RPC 命令超时（new_session，40ms）");
    await client.stop();
  });
});

// ---------- ②③ 探针分类双路径 + wedged 重启（piBridge） ----------

/** 最小桥 harness（piBridge.test.ts 同源模式：fake watcher 注入 + FakeRpcClient 工厂）。 */
function makeBridge(options: { sessionOpProbeTimeoutMs?: number } = {}) {
  const fakes: FakeRpcClient[] = [];
  const logger = new MemoryLogger();
  const watcher: SessionWatcherLike = {
    track: () => undefined,
    markSynced: () => undefined,
    setSuspended: () => undefined,
    start: () => undefined,
    dispose: () => undefined,
  };
  const bridge = new PiBridge({
    cwd: "/tmp",
    runtime,
    createClient: () => {
      const fake = new FakeRpcClient();
      fakes.push(fake);
      return fake;
    },
    logger,
    tailLines: 200,
    sendMode: "steer",
    createWatcher: () => watcher,
    sessionOpProbeTimeoutMs: options.sessionOpProbeTimeoutMs,
  });
  return { bridge, fakes, logger };
}

const timeoutOf = (type: string, ms: number): RpcTimeoutError =>
  new RpcTimeoutError(`RPC 命令超时（${type}，${ms}ms）`, type, ms);

/** 捕获拒绝为 Error（意外 resolve 以显式哨兵错误暴露，不静默吞成功）。 */
const rejectAsError = (p: Promise<unknown>): Promise<Error> =>
  p.then(
    () => {
      throw new Error("UNEXPECTED_RESOLVE：预期超时拒绝的请求却成功返回");
    },
    (e) => e as Error
  );

describe("Issue #102 ②③：探针分类双路径 + wedged 重启（piBridge）", () => {
  it("探针通 = pi 存活（慢拆除在途）→ 不杀进程 +「会话重建超时——pi 仍在处理」文案；失败复位后可再派发", async () => {
    const { bridge, fakes } = makeBridge(); // 探针默认 5s；fake getState 立即应答（探针通）
    await bridge.start();
    const fake = fakes[0];
    fake.newSessionError = timeoutOf("new_session", 90_000);
    let err: unknown;
    try {
      await bridge.newSession();
    } catch (e) {
      err = e;
    }
    expect(err).toBeInstanceOf(SessionOpTimeoutError);
    expect((err as SessionOpTimeoutError).message).toBe("会话重建超时——pi 仍在处理，请稍候重试");
    expect((err as SessionOpTimeoutError).hint.length).toBeGreaterThan(0);
    expect(fakes).toHaveLength(1); // 未重启
    expect(fake.stopped).toBe(false); // 未杀进程
    expect(fake.getStates).toBeGreaterThanOrEqual(1); // 探针派发过
    // Issue #46 finally 复位语义保持：失败后可再派发
    fake.newSessionError = null;
    await bridge.newSession();
    expect(fake.newSessions).toBe(2);
    await bridge.dispose();
  });

  it("探针也超时 = wedged → 强制重启（旧 client 停止 + 新 client spawn + get_state 校验）+「已自动重启」文案", async () => {
    const { bridge, fakes } = makeBridge({ sessionOpProbeTimeoutMs: 30 });
    await bridge.start();
    const fake = fakes[0];
    fake.newSessionError = timeoutOf("new_session", 90_000);
    fake.stateGate = hang(); // 探针窗口内无应答
    let err: unknown;
    try {
      await bridge.newSession();
    } catch (e) {
      err = e;
    }
    expect(err).toBeInstanceOf(SessionOpTimeoutError);
    expect((err as SessionOpTimeoutError).message).toBe("pi 无响应已自动重启，请重试新建会话");
    expect((err as SessionOpTimeoutError).hint.length).toBeGreaterThan(0);
    // 重启机制调用断言
    expect(fakes).toHaveLength(2); // 新 client spawn
    expect(fake.stopped).toBe(true); // 旧子进程处置（挂起态须停，防僵尸/泄漏）
    expect(fakes[1].started).toBe(true); // 新 client 启动
    expect(fakes[1].getStates).toBeGreaterThanOrEqual(1); // 重启后 get_state 校验
    expect(bridge.getRunState()).toBe("idle");
    await bridge.dispose();
  });

  it("「自动重启一次」预算对齐：重启后再遇 wedged → 不再二次重启 + 预算耗尽文案", async () => {
    const { bridge, fakes } = makeBridge({ sessionOpProbeTimeoutMs: 30 });
    await bridge.start();
    fakes[0].newSessionError = timeoutOf("new_session", 90_000);
    fakes[0].stateGate = hang();
    await bridge.newSession().catch(() => undefined);
    expect(fakes).toHaveLength(2); // 第一次 wedged → 重启（预算 1）
    fakes[1].newSessionError = timeoutOf("new_session", 90_000);
    fakes[1].stateGate = hang();
    let err2: unknown;
    try {
      await bridge.newSession();
    } catch (e) {
      err2 = e;
    }
    expect(err2).toBeInstanceOf(SessionOpTimeoutError);
    expect((err2 as SessionOpTimeoutError).message).toContain("自动重启预算已用尽");
    expect(fakes).toHaveLength(2); // 无二次重启
    expect(fakes[1].stopped).toBe(false); // 预算耗尽不停当前 client
    await bridge.dispose();
  });

  it("探针快速失败同归 wedged（无法证明命令通道存活即不可恢复态）", async () => {
    const { bridge, fakes } = makeBridge({ sessionOpProbeTimeoutMs: 30 });
    await bridge.start();
    fakes[0].newSessionError = timeoutOf("new_session", 90_000);
    fakes[0].stateError = new Error("probe boom");
    let err: unknown;
    try {
      await bridge.newSession();
    } catch (e) {
      err = e;
    }
    expect((err as SessionOpTimeoutError).message).toBe("pi 无响应已自动重启，请重试新建会话");
    expect(fakes).toHaveLength(2);
    await bridge.dispose();
  });

  it("switchSession 同分类面：超时 + 探针超时 → wedged 重启 +「请重试切换会话」文案（op 参数化）", async () => {
    const { bridge, fakes } = makeBridge({ sessionOpProbeTimeoutMs: 30 });
    await bridge.start();
    fakes[0].switchSessionError = timeoutOf("switch_session", 90_000);
    fakes[0].stateGate = hang();
    let err: unknown;
    try {
      await bridge.switchSession("/tmp/a.jsonl");
    } catch (e) {
      err = e;
    }
    expect((err as SessionOpTimeoutError).message).toBe("pi 无响应已自动重启，请重试切换会话");
    expect(fakes).toHaveLength(2);
    await bridge.dispose();
  });

  it("非超时错误原样上抛（分类面零侵入，Issue #46 失败复位语义不变）", async () => {
    const { bridge, fakes } = makeBridge();
    await bridge.start();
    fakes[0].newSessionError = new Error("mock new_session rpc failure");
    await expect(bridge.newSession()).rejects.toThrow("mock new_session rpc failure");
    expect(fakes).toHaveLength(1); // 普通错误不触发探针/重启
    await bridge.dispose();
  });

  it("崩溃重启路径行为零变化：旧 client 不 stop（子进程已退出）——与 wedged 路径停止面差异锚", async () => {
    const { bridge, fakes } = makeBridge();
    await bridge.start();
    fakes[0].crash(3, "segfault");
    await waitFor(() => fakes.length === 2, 2000, "崩溃自动重启");
    expect(fakes[0].stopped).toBe(false); // 崩溃路径不停旧 client（重启体复用、调用面差异锚）
    expect(fakes[1].started).toBe(true);
    await bridge.dispose();
  });
});

// ---------- ④ 配置项接线（sdysyhj.rpcSessionOpTimeoutMs） ----------

describe("Issue #102 ④：配置项接线（sdysyhj.rpcSessionOpTimeoutMs）", () => {
  it("默认 90000（字面锚，不 import 实现常量——P-18）", () => {
    expect(DEFAULT_CONFIG.rpcSessionOpTimeoutMs).toBe(90_000);
    expect(readConfig(() => undefined).rpcSessionOpTimeoutMs).toBe(90_000);
  });

  it("合法覆盖 + 下限钳制（1s，防超时面失效）", () => {
    expect(readConfig(() => 120_000).rpcSessionOpTimeoutMs).toBe(120_000);
    expect(readConfig(() => 50).rpcSessionOpTimeoutMs).toBe(1_000);
    expect(readConfig(() => 1_500.6).rpcSessionOpTimeoutMs).toBe(1_501);
  });

  it("非法值回退默认（字符串/负数/0/NaN/Infinity）", () => {
    for (const bad of ["big", -5, 0, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(readConfig(() => bad).rpcSessionOpTimeoutMs).toBe(90_000);
    }
  });

  it("extension.ts 源码锚：createClient 接线 sessionOpTimeoutMs（readConfig → RpcClient options）", () => {
    expect(readRepo("src/extension.ts")).toContain("sessionOpTimeoutMs: getConfig().rpcSessionOpTimeoutMs");
  });
});

// ---------- ⑤ 错误 hint 传递（hostActions.guard → error 卡） ----------

describe("Issue #102 ⑤：错误 hint 传递（guard 消息面——messages.ts error 既有 message/hint 双字段，零协议改动）", () => {
  function makeGuardHarness() {
    const posts: HostToWebview[] = [];
    const logger = new MemoryLogger();
    const actions = createHostActions({
      bridge: null as unknown as PiBridge,
      logger,
      cwd: "/tmp",
      post: (m) => posts.push(m),
      reveal: () => undefined,
    });
    return { actions, posts, logger };
  }

  it("SessionOpTimeoutError.hint →「新建会话失败」error 卡 message/hint 双字段", async () => {
    const { actions, posts, logger } = makeGuardHarness();
    await actions.guard(() => {
      throw new SessionOpTimeoutError("会话重建超时——pi 仍在处理，请稍候重试", "稍候后再次点击「新建会话」即可。");
    }, "新建会话失败");
    expect(posts).toHaveLength(1);
    expect(posts[0]).toMatchObject({
      kind: "error",
      message: "新建会话失败：会话重建超时——pi 仍在处理，请稍候重试",
      hint: "稍候后再次点击「新建会话」即可。",
    });
    expect(logger.lines.some((l) => l.includes("新建会话失败"))).toBe(true);
  });

  it("PiRuntimeError hint 既有透传保持（回归面）", async () => {
    const { actions, posts } = makeGuardHarness();
    await actions.guard(() => {
      throw new PiRuntimeError("指定的 pi 路径不存在：/x", "请填写有效路径。");
    }, "切换会话失败");
    expect(posts[0]).toMatchObject({
      kind: "error",
      message: "切换会话失败：指定的 pi 路径不存在：/x",
      hint: "请填写有效路径。",
    });
  });

  it("无 hint 错误不携带 hint 字段（零杜撰）", async () => {
    const { actions, posts } = makeGuardHarness();
    await actions.guard(() => {
      throw new Error("plain failure");
    }, "新建会话失败");
    expect(posts[0]).toEqual({ kind: "error", message: "新建会话失败：plain failure" });
  });
});
