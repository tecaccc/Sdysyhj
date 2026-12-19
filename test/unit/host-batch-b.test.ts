// Issue #58 批次 B（TASK-034）宿主小增单测——B-⑧ 一键压缩入口（桥层 compact 通道全链路）：
//   核验结论（留任务单）：pi --mode rpc 手动 compact **支持**——rpc-commands.md §Compaction
//   （{"type":"compact"}，响应含 summary/tokensBefore/estimatedTokensAfter/usage）+
//   dist/modes/rpc/rpc-mode.js case "compact" → session.compact() + agent-session.js#compact
//   （先 abort 当前运行，compaction_start reason:"manual"，失败抛 Already compacted /
//   Nothing to compact (session too small)；compaction_end 成败两路均发）→ 全功能路径启用，
//   降级路径（计量表旁提示新开会话按钮）未启用——本文件锚定「点击发 request_compact 而非
//   new_session」即核验结论的形态判据。
// 覆盖面：
//   ① RpcClient.compact 帧级（{"type":"compact"} 单行 JSON + success 响应解析 +
//     success:false 抛 pi 错误原文 + 120s 超时口径源码锚）；
//   ② PiBridge.compact：RPC 派发一次 + #46 防重入守卫复用（在途吞并重复 compact / 反向
//     吞并 newSession；结束复位后再派发）+ 失败原文上抛 + finally 守卫复位；
//   ③ compaction_start/end 事件翻译：busy toast（上下文压缩中…/完成/已中止/失败 原文首行）+
//     watcher 挂起/恢复口径（idle 态手动压缩防落盘误报；运行中自动压缩不提前解除挂起）。
// P-10 变异自证红点（/tmp 备份→变异→跑→还原，零仓库污染，留痕 docs/tasks/TASK-034-batchB-host.md）：
//   变异 1「去 compact 派发」= piBridge.compact 删 client.compact() 调用 → ② 全数红；
//   变异 2「去 compaction watcher 挂起」= compaction_start 删 setSuspended(true) → ③ 红。

import { describe, expect, it } from "vitest";
import { PiBridge, type BridgeEvent, type SessionWatcherLike } from "../../src/bridge/piBridge";
import { RpcClient } from "../../src/bridge/rpcClient";
import type { ResolvedRuntime } from "../../src/bridge/rpcTransport";
import { MemoryLogger } from "../../src/util/log";
import { FakeRpcClient } from "../helpers/fake-rpc-client";
import { FakeChildProcess, makeFakeSpawn } from "../helpers/fake-child-process";

const runtime: ResolvedRuntime = { source: "bundled", command: "node", baseArgs: ["/tmp/cli.js"], detail: "test" };

/** 定序化：跨两个 check 阶段（stderr 排空屏障链）再保留原等待（rpcClient.test.ts 同口径）。 */
const flush = async () => {
  await new Promise((resolve) => setImmediate(resolve));
  await new Promise((resolve) => setImmediate(resolve));
  await new Promise((resolve) => setTimeout(resolve, 10));
};

// ---------- 桥层 harness（FakeRpcClient + 假 watcher 记录挂起/同步调用面） ----------

interface Harness {
  bridge: PiBridge;
  fakes: FakeRpcClient[];
  events: BridgeEvent[];
  logger: MemoryLogger;
  suspends: boolean[];
  markSyncedCount(): number;
}

function makeBridge(): Harness {
  const fakes: FakeRpcClient[] = [];
  const events: BridgeEvent[] = [];
  const logger = new MemoryLogger();
  const suspends: boolean[] = [];
  let markSynced = 0;
  const h: Harness = {
    bridge: null as unknown as PiBridge,
    fakes,
    events,
    logger,
    suspends,
    markSyncedCount: () => markSynced,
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
    createWatcher: () => {
      const impl: SessionWatcherLike = {
        track: () => undefined,
        markSynced: () => {
          markSynced += 1;
        },
        setSuspended: (s) => suspends.push(s),
        start: () => undefined,
        dispose: () => undefined,
      };
      return impl;
    },
  });
  bridge.onAny((event) => events.push(event));
  h.bridge = bridge;
  return h;
}

const toasts = (events: BridgeEvent[]): Array<{ text: string }> =>
  events.filter((e) => e.kind === "toast") as Array<{ text: string }>;

// ---------- ① RpcClient.compact 帧级 ----------

describe("B-⑧ RpcClient.compact（RPC 命令面；核验结论 = 支持的全功能路径）", () => {
  it("帧写出 {type:\"compact\"} 带请求 id；success 响应正常解析", async () => {
    const harness = makeFakeSpawn();
    const client = new RpcClient({
      command: "fake-pi",
      args: ["--mode", "rpc"],
      cwd: "/tmp",
      spawnFn: harness.spawnFn,
      requestTimeoutMs: 5000,
    });
    await client.start();
    const child = harness.children[0];
    const writes: string[] = [];
    const original = child.stdin.write.bind(child.stdin);
    (child.stdin as unknown as { write: (s: string) => boolean }).write = (s: string) => {
      writes.push(s);
      return original(s);
    };

    const pending = client.compact();
    await flush();
    expect(writes.length).toBe(1);
    const req = JSON.parse(writes[0]);
    expect(req.type).toBe("compact");
    expect(req.id).toBeTruthy();

    child.sendLine({
      type: "response",
      id: req.id,
      command: "compact",
      success: true,
      data: { summary: "前情摘要", tokensBefore: 150_000, estimatedTokensAfter: 32_000 },
    });
    await expect(pending).resolves.toBeUndefined();
    await client.stop();
  });

  it("success:false 抛 pi 错误原文（Already compacted / Nothing to compact 同通道）", async () => {
    const harness = makeFakeSpawn();
    const client = new RpcClient({
      command: "fake-pi",
      args: ["--mode", "rpc"],
      cwd: "/tmp",
      spawnFn: harness.spawnFn,
      requestTimeoutMs: 5000,
    });
    await client.start();
    const child = harness.children[0];
    const writes: string[] = [];
    const original = child.stdin.write.bind(child.stdin);
    (child.stdin as unknown as { write: (s: string) => boolean }).write = (s: string) => {
      writes.push(s);
      return original(s);
    };

    const pending = client.compact();
    await flush();
    const req = JSON.parse(writes[0]);
    child.sendLine({
      type: "response",
      id: req.id,
      command: "compact",
      success: false,
      error: "Compaction failed: Nothing to compact (session too small)",
    });
    await expect(pending).rejects.toThrow("Nothing to compact (session too small)");
    await client.stop();
  });

  it("超时口径源码锚：compact 请求超时 120s（压缩含模型调用，长于常规命令 30s）", async () => {
    const source = await import("node:fs").then((fs) =>
      fs.readFileSync(new URL("../../src/bridge/rpcClient.ts", import.meta.url), "utf8")
    );
    expect(source).toMatch(/\{ type: "compact" \}, 120_000\)/);
  });
});

// ---------- ② PiBridge.compact：派发 / #46 守卫复用 / 失败上抛 ----------

describe("B-⑧ PiBridge.compact（#46 防重入守卫复用；失败原文上抛）", () => {
  it("派发一次 RPC compact + info 日志留痕；无 error 事件（成功反馈 = compaction 事件 toast 承接）", async () => {
    const { bridge, fakes, events, logger } = makeBridge();
    await bridge.start();
    await bridge.compact();
    expect(fakes[0].compacts).toBe(1);
    expect(logger.lines.some((l) => l.includes("手动压缩当前会话上下文（RPC compact）"))).toBe(true);
    expect(events.filter((e) => e.kind === "error")).toHaveLength(0);
    await bridge.dispose();
  });

  it("在途守卫：compact 悬挂期间重复 compact 吞并（零二次派发）；结束后复位可再派发", async () => {
    const { bridge, fakes } = makeBridge();
    await bridge.start();
    const fake = fakes[0];
    let release!: () => void;
    fake.compactGate = new Promise<void>((resolve) => {
      release = resolve;
    });

    const first = bridge.compact();
    const second = bridge.compact(); // 在途重复：#46 守卫吞并（beginSessionOp false）
    release();
    await first;
    await second;
    expect(fake.compacts).toBe(1); // 判据锚：零二次派发

    await bridge.compact(); // finally 已复位守卫 → 再派发成功
    expect(fake.compacts).toBe(2);
    await bridge.dispose();
  });

  it("同标志覆盖反向：compact 在途时 newSession 吞并（fake.newSessions 不增）", async () => {
    const { bridge, fakes } = makeBridge();
    await bridge.start();
    const fake = fakes[0];
    let release!: () => void;
    fake.compactGate = new Promise<void>((resolve) => {
      release = resolve;
    });

    const pending = bridge.compact();
    await bridge.newSession(); // 在途吞并：守卫 false → 立即返回
    expect(fake.newSessions).toBe(0);
    release();
    await pending;
    await bridge.dispose();
  });

  it("失败路径：pi 错误原文上抛（宿主 guard → error 卡承接）；finally 守卫复位后可重试", async () => {
    const { bridge, fakes } = makeBridge();
    await bridge.start();
    const fake = fakes[0];
    fake.compactError = new Error("Compaction failed: Already compacted");
    await expect(bridge.compact()).rejects.toThrow("Already compacted");
    expect(fake.compacts).toBe(1);

    fake.compactError = null; // 失败不残留：守卫已复位，可再次派发
    await bridge.compact();
    expect(fake.compacts).toBe(2);
    await bridge.dispose();
  });
});

// ---------- ③ compaction_start/end 事件翻译（busy toast + watcher 挂起/恢复口径） ----------

describe("B-⑧ compaction 事件翻译（busy toast 联动 + #D-01 同族 watcher 挂起）", () => {
  it("compaction_start：toast「上下文压缩中…」+ watcher 挂起（idle 态手动压缩落盘吸收）", async () => {
    const { bridge, fakes, events, suspends } = makeBridge();
    await bridge.start();
    fakes[0].emit({ type: "compaction_start", reason: "manual" });
    expect(toasts(events).map((t) => t.text)).toContain("上下文压缩中…");
    expect(suspends[suspends.length - 1]).toBe(true);
    await bridge.dispose();
  });

  it("compaction_end 成功（idle）：toast「上下文压缩完成」+ markSynced + 解除挂起", async () => {
    const { bridge, fakes, events, suspends, markSyncedCount } = makeBridge();
    await bridge.start();
    const before = markSyncedCount();
    fakes[0].emit({ type: "compaction_start", reason: "manual" });
    fakes[0].emit({ type: "compaction_end", reason: "manual", aborted: false, willRetry: false });
    const texts = toasts(events).map((t) => t.text);
    expect(texts).toContain("上下文压缩完成");
    expect(markSyncedCount()).toBe(before + 1); // compaction_end 吸收落盘进基线（恰一次）
    expect(suspends[suspends.length - 1]).toBe(false); // idle → 解除挂起
    await bridge.dispose();
  });

  it("compaction_end 失败：toast「上下文压缩失败：」前缀 + pi 错误原文首行（既有「完成」文案的失败误报修正）", async () => {
    const { bridge, fakes, events } = makeBridge();
    await bridge.start();
    fakes[0].emit({
      type: "compaction_end",
      reason: "manual",
      aborted: false,
      willRetry: false,
      errorMessage: "Compaction failed: Already compacted",
    });
    const text = toasts(events).map((t) => t.text).find((t) => t.startsWith("上下文压缩失败"));
    expect(text).toBeTruthy();
    expect(text).toContain("Already compacted");
    await bridge.dispose();
  });

  it("运行中自动压缩：compaction_end 不提前解除挂起（解除由 run 态迁移接管）", async () => {
    const { bridge, fakes, suspends } = makeBridge();
    await bridge.start();
    const fake = fakes[0];
    await bridge.sendPrompt("run");
    fake.emit({ type: "agent_start" });
    const suspendsAtRun = suspends.length;
    fake.emit({ type: "compaction_start", reason: "threshold" });
    fake.emit({ type: "compaction_end", reason: "threshold", aborted: false, willRetry: false });
    expect(suspends.slice(suspendsAtRun).every((s) => s === true)).toBe(true); // 无提前恢复

    fake.emit({ type: "agent_settled", aborted: false });
    expect(suspends[suspends.length - 1]).toBe(false); // run 态迁移恢复
    await bridge.dispose();
  });
});
