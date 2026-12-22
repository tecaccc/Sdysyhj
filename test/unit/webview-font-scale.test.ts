// Issue #106（批 G2）webview 面单测——字号可配置（config 载荷热更 + 继承态容错）：
//   · config 热更锚（双基号）：有值 → documentElement 行内覆写 --sd-font-size /
//     --sd-font-mono-size（基号一动全阶字阶随 var() 计算链联动——CSS 链锚在
//     visual-typography.test.ts Issue #106 节）；null/缺省 → 移除行内覆写回退 :root 基号
//     （继承态 = 与现状渲染一致，回归零漂移；旧宿主不发字段 = 继承态零动作——向后兼容）。
//   · 继承态 null 容错锚：真实宿主 readSettingsItem 对未设置字号键回传 defaultValue null
//     （VS Code inspect 层运行时值——SettingsValue 联合类型面外的 null）；webview 值收敛
//     面须按未设置同呈（placeholder 继承态文案），不落 "null" 字面量。
// 宿主侧（config 组帧/钳制/写后重推/contributes 声明）在 host-settings.test.ts Issue #106 节；
//   stepper 交互面（上界铡止/placeholder/写入通道）在 webview-settings-controls.test.ts Issue #106 节。
// 挂载口径 = paste-badge.test.ts / webview-settings-screen.test.ts 同链路（getHtml 真实模板 +
//   冻结入口源码直载 + acquireVsCodeApi stub 捕获 + MessageEvent 注入）。
// P-10 变异自证红点（/tmp 备份→变异→定向跑→还原，逐轮 sha256 核证，留痕
//   docs/tasks/TASK-063-batchG2-final.md §5）：变异 E「热更断链」= applyFontScaleConfig
//   改空实现 → 本文件热更/继承态锚全红。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import type { SettingsItemState } from "../../src/panel/messages";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";

function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^\/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-webview-font-"));
let panel: ChatPanel | null = null;

beforeAll(async () => {
  const fakeWebview = {
    cspSource: "https://test.vscode-cdn.net",
    asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
    options: {},
    html: "",
    postMessage: (): Promise<boolean> => Promise.resolve(true),
    onDidReceiveMessage: (): { dispose(): void } => ({ dispose(): void {} }),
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
  const bodyHtml = fakeWebview.html
    .slice(fakeWebview.html.indexOf("<body"), fakeWebview.html.indexOf("</body>"))
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/^<body[^>]*>/, "");
  document.body.innerHTML = bodyHtml;
  (window.Element.prototype as unknown as Record<string, unknown>).scrollIntoView = () => {};
  (window as unknown as Record<string, unknown>).requestAnimationFrame = (cb: (t: number) => void) =>
    setTimeout(() => cb(Date.now()), 0);
  (window as unknown as Record<string, unknown>).acquireVsCodeApi = () => ({
    postMessage: (): void => {},
    getState: (): undefined => undefined,
    setState: (): void => {},
  });
  await import("../../webview/main");
});

afterAll(() => {
  panel?.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

/** config 消息注入（宿主推送模拟——fontSize/monospaceFontSize 可选字段按需携带）。 */
function dispatchConfig(fields: { fontSize?: number | null; monospaceFontSize?: number | null }): void {
  window.dispatchEvent(
    new MessageEvent("message", {
      data: { kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", ...fields },
    })
  );
}

/** settings_state 注入（宿主快照模拟）。 */
function dispatchState(items: SettingsItemState[]): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "settings_state", items, workspaceScopeAvailable: true } }));
}

const baseFontSize = (): string => document.documentElement.style.getPropertyValue("--sd-font-size");
const baseMonoSize = (): string => document.documentElement.style.getPropertyValue("--sd-font-mono-size");
const fontInput = (): HTMLInputElement =>
  (document.querySelector('[data-settings-key="fontSize"] .settings-stepper-input') as HTMLInputElement);

describe("Issue #106 config 载荷热更（双基号行内覆写 + 继承态回退 + 向后兼容）", () => {
  it("有值 → documentElement 行内覆写双基号（--sd-font-size / --sd-font-mono-size 运行时热更零重载）", () => {
    dispatchConfig({ fontSize: 15, monospaceFontSize: 14 });
    expect(baseFontSize()).toBe("15px"); // 测试侧字面量（Issue 方案节注入点口径）
    expect(baseMonoSize()).toBe("14px");
  });

  it("null → 移除行内覆写回退 :root 基号（继承态：界面 = 宿主 --vscode-font-size、代码 = 界面 md 档）", () => {
    dispatchConfig({ fontSize: 15, monospaceFontSize: 14 }); // 先覆写
    dispatchConfig({ fontSize: null, monospaceFontSize: null }); // 再回继承态
    expect(baseFontSize()).toBe("");
    expect(baseMonoSize()).toBe("");
  });

  it("旧宿主形态（不发字段）→ 继承态零动作（config 载荷可选字段向后兼容面）", () => {
    dispatchConfig({ fontSize: 15, monospaceFontSize: 14 });
    dispatchConfig({}); // 旧宿主四字段形态（无字号字段）
    expect(baseFontSize()).toBe("");
    expect(baseMonoSize()).toBe("");
  });
});

describe("Issue #106 继承态容错（真实宿主 null 值 → 同未设置呈现）", () => {
  it("settings_state 携 null（真实宿主 inspect defaultValue null 运行时值）→ 输入域空 + placeholder 继承态文案（不落 \"null\" 字面量）", () => {
    const nullItem = {
      key: "fontSize",
      value: null, // 运行时值：SettingsValue 联合类型面外的 null（真实 VS Code inspect defaultValue）
      effectiveScope: "default",
      globalValue: undefined,
      workspaceValue: undefined,
    } as unknown as SettingsItemState;
    dispatchState([nullItem]);
    expect(fontInput().value).toBe("");
    expect(fontInput().placeholder).toBe("自动（跟随 VS Code）");
  });
});
