// Issue #128（批 J 人类反馈②）模型品牌图标单测：@lobehub/icons-static-svg mono 变体注册表
// （生成产物 webview/main/providerIcons.ts）→ 底部模型钮 + 模型菜单行挂真实品牌 SVG。
// 人类修法定向（第二轮明示）：「和模型提供商实际匹配的图标，不是你自己绘制的 SVG」——
// 自绘芯片 glyph 仅作未知品牌/自定义 provider 兜底。【批 M2（TASK-075 #141）重锚】兜底三态
// 升级：可读字符 → .provider-icon-letter 首字母 span；纯符号/空串 → 中性芯片 glyph（降驻该态）。
// 断言口径（Issue #128 验收 2~3 域内，
// webview 消费面）：① 注册表映射断言（抽样 anthropic/openai/deepseek/qwen + 变体族 +
// 未收录面零注册）+ mono 契约（1~4 path、d 非空——测试侧字面量界）；② 底部钮 icon 段
// （#model-selector-name 之前、24 视框 fill=currentColor 多 path 随主题 mono 适配、
// aria-hidden 装饰面）+ 未命中 provider 回退芯片 glyph（16 视框 stroke 族——自绘兜底唯一
// 合法位）；③ 品牌去重映射（变体族同 glyph、异 provider 异 glyph）；④ 菜单行行首图标
// （.model-item-main 首子、数据同源 ModelSummary.provider 零协议改动）+ 未知 provider 行
// 兜底。挂载口径：ChatPanel.getHtml 真实模板 → jsdom body → 冻结入口源码直载（model-rich-row
// 同链路）。注：验收 1 的「name 优先展示」面需 model_info 协议扩容（name/provider 字段），
// 批 J 写权域不含协议域（禁改）——展示侧仅 ref 串派生 provider（providerFromModelRef），
// name 优先留协议批（见 docs/tasks/TASK-073-batchJ-feedback.md §5 移交）。
// P-10 变异自证红点锚定（/tmp 备份→变异→定向跑→还原，结果留痕
//   docs/tasks/TASK-073-batchJ-feedback.md §3）：变异 1「品牌图标恒走兜底」（providerIconNode
//   查表删除）→ ②③ 红；变异 2「菜单行不挂图标」→ ④ 红。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";
import { PROVIDER_ICONS } from "../../webview/main/providerIcons";

// jsdom 环境内 URL 构造器按 document base 解析、Node fileURLToPath 品牌检查不兼容——对
// import.meta.url（file://）做字符串归一（先例 = model-rich-row.test.ts 同口径）。
function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^\/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-brand-icons-"));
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

// ---------- DOM 引用与驱动 ----------

const modelBtnEl = (): HTMLButtonElement => document.getElementById("model-selector") as HTMLButtonElement;
const modelIconEl = (): HTMLElement => document.querySelector("#model-selector .model-selector-icon") as HTMLElement;
const modelMenuEl = (): HTMLElement => document.getElementById("model-menu") as HTMLElement;

function sendModelInfo(model: string): void {
  window.dispatchEvent(
    new MessageEvent("message", { data: { kind: "model_info", model, thinkingLevel: "", sessionName: "图标锚会话" } })
  );
}

function sendModels(models: unknown[]): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "models_list", models } }));
}

/** 图标段 SVG path d 序列（渲染面数据源）。 */
const iconDs = (container: HTMLElement): string[] =>
  [...container.querySelectorAll("svg path")].map((p) => p.getAttribute("d") ?? "");

const iconSvg = (container: HTMLElement): SVGSVGElement => container.querySelector("svg") as SVGSVGElement;

// ---------- ① 注册表映射断言（抽样 + 变体族 + 未收录面） ----------

describe("Issue #128 ① 注册表映射（生成产物 PROVIDER_ICONS——@lobehub mono 提取）", () => {
  it("抽样映射在位：anthropic/openai/deepseek/qwen（Issue 验收 3 抽样面；qwen 族 provider 键 = qwen-token-plan）+ mono 契约（path 1~4、d 非空）", () => {
    for (const provider of ["anthropic", "openai", "deepseek", "qwen-token-plan", "google", "groq", "mistral", "zai"]) {
      const paths = PROVIDER_ICONS[provider];
      expect(paths, `provider ${provider} 未注册品牌 glyph`).toBeDefined();
      expect(paths!.length).toBeGreaterThanOrEqual(1); // 测试侧字面量界（mono 契约 1~4 path）
      expect(paths!.length).toBeLessThanOrEqual(4);
      for (const p of paths!) expect(p.d.length).toBeGreaterThan(0);
    }
  });

  it("变体族收敛族图标（±cn/individual/token-plan/vertex/codex——同 glyph 共享）", () => {
    for (const [family, variant] of [
      ["openai", "openai-codex"],
      ["google", "google-vertex"],
      ["qwen-token-plan", "qwen-token-plan-cn"],
      ["moonshotai", "moonshotai-cn"],
      ["zai", "zai-coding-cn"],
      ["cloudflare-workers-ai", "cloudflare-ai-gateway"],
      ["xiaomi", "xiaomi-token-plan-sgp"],
      ["kimi-coding", "kimi-coding"], // 单成员族自反对照（映射结构面）
    ] as const) {
      expect(PROVIDER_ICONS[variant]).toEqual(PROVIDER_ICONS[family]); // 同族同 glyph（去重共享）
    }
  });

  it("未收录 provider 零注册（ant-ling/radius/typesafe/opencode-go 及自定义——回退路径面；【批 P15 重锚（TASK-108/#214）】baseten/opencode 有上游 mono glyph，全量收录后经 slug 自键注册，移出本清单——provider 精确命中面扩大）", () => {
    for (const provider of ["ant-ling", "radius", "typesafe", "opencode-go", "my-custom", "mystery-upstream"]) {
      expect(PROVIDER_ICONS[provider]).toBeUndefined();
    }
    // 全量收录改锄对面：上游存在的 pi KnownProvider 现有品牌 glyph（#214 验收③精确命中）
    expect(PROVIDER_ICONS.baseten).toBeDefined();
    expect(PROVIDER_ICONS.opencode).toBeDefined();
  });
});

// ---------- ② 底部模型钮 icon 段（品牌命中 + 兜底路径） ----------

describe("Issue #128 ② 底部模型钮 provider 品牌图标（model_info 联动）", () => {
  it("命中 provider：icon 段在名称段之前 + 24 视框 fill=currentColor 多 path（mono 随主题）+ aria-hidden", () => {
    sendModelInfo("anthropic/claude-sonnet-4-5");
    const icon = modelIconEl();
    expect(icon).not.toBeNull(); // webview 层手术注入槽位（模板写域外）
    expect(icon.getAttribute("aria-hidden")).toBe("true"); // 装饰面（名语义 = name span / aria-label）
    expect(icon.compareDocumentPosition(document.getElementById("model-selector-name")!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    const svg = iconSvg(icon);
    expect(svg.getAttribute("viewBox")).toBe("0 0 24 24"); // @lobehub mono 视框字面锚
    expect(svg.getAttribute("fill")).toBe("currentColor"); // mono 适配（随明暗主题变色）
    expect(iconDs(icon).length).toBeGreaterThanOrEqual(1); // 品牌 glyph ≥1 path
    // 图标 d 与注册表数据一致（映射正确性——渲染面即数据面）
    expect(iconDs(icon)).toEqual(PROVIDER_ICONS.anthropic!.map((p) => p.d));
    expect(modelBtnEl().textContent).toContain("claude-sonnet-4-5"); // 名称面零改动（ref 串）
  });

  it("未命中 provider（自定义，可读字符）：首字母兜底 span（【批 M2 重锚（#141）】芯片 glyph 降驻纯符号/空串态；字母 = provider 首位可读字符大写 + data-provider-icon 兜底字面）", () => {
    sendModelInfo("my-custom/some-model");
    const root = modelIconEl().firstElementChild as HTMLElement;
    expect(root.className).toBe("provider-icon-letter"); // #141 首字母兜底（可读字符面）
    expect(root.textContent).toBe("M");
    expect(root.getAttribute("data-provider-icon")).toBe("my-custom"); // #42 兜底 key = provider 字面
  });

  it("空 model（未设置）：provider 空串走兜底（槽位恒在不随状态消失——零布局跳变）", () => {
    sendModelInfo("");
    expect(modelIconEl().querySelector("svg")).not.toBeNull();
    expect(iconSvg(modelIconEl()).getAttribute("viewBox")).toBe("0 0 16 16");
  });

  it("ref 无分隔符（自定义形态）：整串作 provider 走兜底（【批 M2 重锚（#141）】可读字符 → 首字母 span；#140 验收「走兜底」= 五级链尾族）", () => {
    sendModelInfo("custom-alias-model");
    const root = modelIconEl().firstElementChild as HTMLElement;
    expect(root.className).toBe("provider-icon-letter");
    expect(root.textContent).toBe("C");
  });
});

// ---------- ③ 品牌映射保真（异 provider 异 glyph / 同族同 glyph——渲染面对照） ----------

describe("Issue #128 ③ 品牌映射保真（渲染面 d 对照——错挂即红）", () => {
  it("异 provider 异 glyph：anthropic / openai / deepseek / qwen 四品牌 d 序列互异", () => {
    const dsOf = (model: string): string[] => {
      sendModelInfo(model);
      return iconDs(modelIconEl());
    };
    const anthropic = dsOf("anthropic/claude-sonnet-4-5");
    const openai = dsOf("openai/gpt-5.2");
    const deepseek = dsOf("deepseek/deepseek-chat");
    const qwen = dsOf("qwen-token-plan/qwen3-max");
    expect(new Set([anthropic.join("|"), openai.join("|"), deepseek.join("|"), qwen.join("|")]).size).toBe(4);
  });

  it("同族同 glyph：google 与 google-vertex 渲染 d 一致（变体收敛——providerFromModelRef 提取）", () => {
    sendModelInfo("google/gemini-3-pro");
    const google = iconDs(modelIconEl()).join("|");
    sendModelInfo("google-vertex/gemini-3-pro");
    expect(iconDs(modelIconEl()).join("|")).toBe(google);
  });
});

// ---------- ④ 模型菜单行行首图标（ModelSummary.provider 数据源——零协议改动） ----------

describe("Issue #128 ④ 模型菜单行 provider 品牌图标（数据同源 ModelSummary.provider）", () => {
  it("行首图标在位：命中 provider 品牌 glyph + 未命中 provider 行兜底芯片（.model-item-main 首子）", () => {
    sendModels([
      { provider: "anthropic", id: "claude-sonnet-4-5", name: "Claude Sonnet 4.5" },
      { provider: "my-custom", id: "custom-model", name: "自定义模型" },
      { provider: "openai", id: "gpt-5.2", name: "GPT-5.2" },
    ]);
    modelBtnEl().click(); // 开菜单（真实监听链路 → renderModelMenu/buildItem）
    const items = [...modelMenuEl().querySelectorAll(".model-item")] as HTMLElement[];
    expect(items.length).toBe(3);
    for (const item of items) {
      const icon = item.querySelector(".model-item-icon") as HTMLElement;
      expect(icon, "菜单行缺行首 provider 图标").not.toBeNull();
      expect(icon.getAttribute("aria-hidden")).toBe("true");
      // 图标 = .model-item-main 首子（行布局锚——flex-basis 100% 语境下行外会被挤入独立 wrap 行）
      const main = item.querySelector(".model-item-main") as HTMLElement;
      expect(main.firstElementChild).toBe(icon);
    }
    // 命中行走品牌 glyph（24 视框 fill）；未命中行（my-custom）走首字母兜底（【批 M2 重锚
    // （#141）】芯片 glyph 降驻纯符号/空串态——可读字符走 .provider-icon-letter span）
    expect(iconSvg(items[0]!.querySelector(".model-item-icon") as HTMLElement).getAttribute("viewBox")).toBe("0 0 24 24");
    expect(iconDs(items[0]!.querySelector(".model-item-icon") as HTMLElement)).toEqual(PROVIDER_ICONS.anthropic!.map((p) => p.d));
    const fallbackRoot = items[1]!.querySelector(".model-item-icon")!.firstElementChild as HTMLElement;
    expect(fallbackRoot.className).toBe("provider-icon-letter");
    expect(fallbackRoot.textContent).toBe("M");
    expect(iconSvg(items[2]!.querySelector(".model-item-icon") as HTMLElement).getAttribute("viewBox")).toBe("0 0 24 24");
    // 行 name/desc 语义面零改动（#78/#95 交付面）
    expect((items[0]!.querySelector(".model-item-name") as HTMLElement).textContent).toBe("Claude Sonnet 4.5"); // 【批 P17/#216 重锚】行主名 = 名称首段（品牌图标行首在位断言语义保持）
  });
});
