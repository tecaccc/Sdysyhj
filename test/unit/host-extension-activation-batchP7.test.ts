// R-96 回归测试（批 P7 当批回补·TASK-095 续；r45 独立核验报告 §D-6 亲证形态）：
//   extension.ts 池形态下 `bridge` 模块变量仅经 onActiveChange 赋值——「pi 运行时不可用」
//   路径（resolvePiRuntime 抛 PiRuntimeError → runtime=null → activateInitial 未达）下恒
//   null；activate() 尾部无条件调用 refreshStatusBar()，原实现首句 `bridge!.getModelInfo()`
//   非空断言 → TypeError → activate() 整体 reject（基线 ae8cc75 同路径 = 优雅降级）。
//   修复 = refreshStatusBar 增空守卫（bridge null → 状态栏未就绪态后 return，不抛错）。
// 夹具口径（vscode-stub 桩缺口在本文件内补齐——不扩共享桩面，零既有测试扰动）：
//   · workspace.onDidChangeConfiguration：extension.ts 激活期订阅面（stub 未实现该成员）；
//   · window.createStatusBarItem：记录器桩（text/tooltip/show 计数——未就绪态断言面）；
//   · __setTestConfiguration 注入 sdysyhj.piPath 指向不存在路径 → resolvePiRuntime
//     tryExplicit exists 失败抛 PiRuntimeError（纯解析失败路径，零子进程 spawn）。

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as vscode from "vscode";
import { activate, deactivate } from "../../src/extension";
import { __setTestConfiguration } from "../helpers/vscode-stub";

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-r96-activation-"));

/** 记录型状态栏（createStatusBarItem 桩——未就绪态/命令面断言面）。 */
interface RecordedStatusBar {
  text: string;
  tooltip: string;
  command: string;
  showCalls: number;
  show(): void;
  hide(): void;
  dispose(): void;
}

/** activate() 期间创建的状态栏（单次激活单实例）。 */
const statusBars: RecordedStatusBar[] = [];

/** 激活期注册面（channel/panel/监听器/状态栏/命令——afterAll 统一回收防 watcher 定时器残留）。 */
const subscriptions: Array<{ dispose(): void }> = [];

const context = {
  subscriptions,
  extensionUri: { fsPath: workDir, path: workDir },
} as unknown as vscode.ExtensionContext;

beforeAll(() => {
  // 桩缺口补齐①：onDidChangeConfiguration（激活期订阅——vscode-stub 未实现该面）
  const workspaceStub = vscode.workspace as unknown as Record<string, unknown>;
  workspaceStub.onDidChangeConfiguration = (): { dispose(): void } => ({ dispose: () => undefined });
  // 桩缺口补齐②：createStatusBarItem 记录器（text/tooltip/show 断言面）
  const windowStub = vscode.window as unknown as Record<string, unknown>;
  windowStub.createStatusBarItem = (): RecordedStatusBar => {
    const item: RecordedStatusBar = {
      text: "",
      tooltip: "",
      command: "",
      showCalls: 0,
      show() {
        this.showCalls += 1;
      },
      hide() {},
      dispose() {},
    };
    statusBars.push(item);
    return item;
  };
  // R-96 触发面：piPath 指向不存在路径 → resolvePiRuntime 显式路径 exists 失败 →
  // PiRuntimeError → runtime=null（pool.activateInitial 未达 → bridge 恒 null）
  __setTestConfiguration({ "sdysyhj.piPath": { global: "/nonexistent-sdysyhj-r96/pi" } });
});

afterAll(async () => {
  // 兑底回收：池（deactivate 全池 dispose + 模块引用置空）+ 激活期注册面（panel 的
  // sessionsWatcher setInterval 等）
  await deactivate();
  for (const d of [...subscriptions].reverse()) d.dispose();
  subscriptions.length = 0;
  __setTestConfiguration({});
  fs.rmSync(workDir, { recursive: true, force: true });
});

describe("R-96（r45 核验 §D-6）：pi 运行时不可用 → activate() 优雅降级", () => {
  it("bridge null 时 refreshStatusBar 空守卫——状态栏未就绪态 + activate() 不抛 TypeError", async () => {
    // 修复前（`bridge!.getModelInfo()` 非空断言）：本断言红，reject 形态 =
    // TypeError: Cannot read properties of null (reading 'getModelInfo')——r45 §D-6 探针同签名
    await expect(activate(context)).resolves.toBeUndefined();

    // 状态栏未就绪态（空守卫面——非崩溃面；codicon 前缀与就绪态同源）
    expect(statusBars.length).toBe(1);
    const bar = statusBars[0]!;
    expect(bar.text).toContain("Sdysyhj");
    expect(bar.text).toContain("未就绪");
    expect(bar.showCalls).toBe(1); // 未就绪态即时显示
    expect(bar.command).toBe("sdysyhj.openChat"); // 既有命令面保持（点击打开聊天）
  });
});
