// 批 M2（TASK-075）品牌图标解析链单测——Issue #139 双注册表（provider 别名 + 模型名级，
// 规范化子串匹配）/ #140 多级解析链五级（synthetic → 聚合上游 → 模型名级 → provider 级 →
// 兜底；model_info 拼接 ref 串与 ModelSummary 干净字段两数据面）/ #141 兜底升级与解析缓存
// （首字母 span / 纯符号中性芯片；provider\0model 键缓存 4096 上限全清）/ #142 渲染面微对齐
// （data-provider-icon 调试属性 + 三消费位尺寸口径一致）。
// 数据层 = 生成产物 webview/main/providerIcons.ts（PROVIDER_ICONS/PROVIDER_ALIASES/
// MODEL_BRAND_WORDS 三表——生成命令 npm run gen:provider-icons；升级仅重生成，勿手改）。
// 挂载口径：provider-brand-icons 同链路（ChatPanel.getHtml 真实模板 → jsdom body → 冻结入口
// 源码直载）；底部钮消费面 = model_info ref 串（providerIconNodeFromRef），菜单行/组头消费面
// = models_list ModelSummary 干净字段。
// P-18 判据解耦：缓存上限/尺寸判据 = 测试侧字面量（4096 / 13），不 import 实现常量。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";
import { MODEL_BRAND_WORDS, PROVIDER_ALIASES, PROVIDER_ICONS } from "../../webview/main/providerIcons";
import { providerIconCacheSize, resolveProviderIcon } from "../../webview/main/providerIconView";

function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-icon-chain-"));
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
  (window as unknown as Record<string, unknown>).requestAnimationFrame = (cb: (t: number) => void): number =>
    setTimeout(() => cb(Date.now()), 0) as unknown as number;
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
const modelMenuEl = (): HTMLElement => document.getElementById("model-menu") as HTMLElement;
/** 底部钮图标段根节点（#142 调试属性锚——glyph/letter/neutral 三态根节点皆在位）。 */
const iconRoot = (): Element => document.querySelector("#model-selector .model-selector-icon")!.firstElementChild!;

const sendModelInfo = (model: string): void => {
  window.dispatchEvent(
    new MessageEvent("message", { data: { kind: "model_info", model, thinkingLevel: "", sessionName: "解析链锚会话" } })
  );
};
const sendModels = (models: unknown[]): void => {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "models_list", models } }));
};

const iconDs = (el: Element | null): string[] =>
  el === null ? [] : [...el.querySelectorAll("path")].map((p) => p.getAttribute("d") ?? "");

describe("Issue #139 ① 生成产物双注册表结构（aliases/brand words 生成期断言产出面）", () => {
  it("PROVIDER_ALIASES 在位：正文示例族（google ← gemini/gemma/vertexai/googlecloud、zai ← glm/chatglm/bigmodel、xai ← grok、alibaba ← qwen、github-copilot ← copilot）", () => {
    expect(PROVIDER_ALIASES).toMatchObject({
      gemini: "google",
      gemma: "google",
      vertexai: "google",
      googlecloud: "google",
      glm: "zai",
      chatglm: "zai",
      bigmodel: "zai",
      grok: "xai",
      qwen: "alibaba",
      copilot: "github-copilot",
    });
    // 目标键均有 glyph（生成期断言的渲染面兑底——目标键漂移即红）
    for (const target of new Set(Object.values(PROVIDER_ALIASES))) {
      expect(PROVIDER_ICONS[target], `别名目标 ${target} 未注册`).toBeDefined();
    }
  });

  it("MODEL_BRAND_WORDS 在位：正文清单（claude/openai/gemini/grok/qwen/glm/mimo/nemotron）+ 目标键有 glyph", () => {
    expect(MODEL_BRAND_WORDS).toMatchObject({
      claude: "anthropic",
      openai: "openai",
      gemini: "google",
      grok: "xai",
      qwen: "qwen-token-plan",
      glm: "zai",
      mimo: "xiaomi",
      nemotron: "nvidia",
    });
    for (const target of Object.values(MODEL_BRAND_WORDS)) {
      expect(PROVIDER_ICONS[target], `品牌词目标 ${target} 未注册`).toBeDefined();
    }
  });
});

describe("Issue #139 ② provider 别名子串命中（规范化：小写 + 删非字母数字；自定义 provider 名含品牌词）", () => {
  it("别名命中品牌 glyph：my-gemini-proxy → google / VertexAI-Pro → google / chatglm-relay → zai / grok-lab → xai / qwen-relay → alibaba / copilot-gateway → github-copilot", () => {
    for (const [ref, expectedKey] of [
      ["my-gemini-proxy/flash", "google"],
      ["VertexAI-Pro/gemini-x", "google"],
      ["chatglm-relay/m1", "zai"],
      ["grok-lab/r1", "xai"],
      ["qwen-relay/max", "alibaba"],
      ["copilot-gateway/gpt-x", "github-copilot"],
    ] as const) {
      sendModelInfo(ref);
      expect(iconRoot().getAttribute("data-provider-icon"), `${ref} → ${expectedKey}`).toBe(expectedKey);
      expect(iconDs(iconRoot()), `${ref} → ${expectedKey} glyph`).toEqual(PROVIDER_ICONS[expectedKey]!.map((p) => p.d));
    }
  });

  it("模型名级命中（模型名含品牌词——provider 未收录场景）：custom-lab/claude-x → anthropic / relay/gemini-2.5 → google / 纯符号 provider 而模型名含词 → 命中", () => {
    sendModelInfo("custom-lab/claude-x");
    expect(iconRoot().getAttribute("data-provider-icon")).toBe("anthropic");
    sendModelInfo("relay/gemini-2.5-pro");
    expect(iconRoot().getAttribute("data-provider-icon")).toBe("google");
    sendModelInfo("★★★/nemotron-70b");
    expect(iconRoot().getAttribute("data-provider-icon")).toBe("nvidia");
  });

  it("变体族收敛：provider 名含词异形态命中同族 glyph（My-GROK_Lab / bigmodel.cn 归族一致）；【批 P15 重锚（TASK-108/#214）】provider 恰为 slug 字面（grok）→ ④级精确命中专属 glyph（不再走别名归族——slug 全集直入键面）", () => {
    sendModelInfo("My-GROK_Lab/x");
    const grokFamily = iconDs(iconRoot()).join("|");
    expect(iconRoot().getAttribute("data-provider-icon")).toBe("xai"); // 别名特判 grok→xai 保留
    sendModelInfo("grok-lab/other");
    expect(iconDs(iconRoot()).join("|")).toBe(grokFamily); // 同词异形态同族（收敛语义保持）
    expect(iconRoot().getAttribute("data-provider-icon")).toBe("xai");
    sendModelInfo("grok/other");
    expect(iconRoot().getAttribute("data-provider-icon")).toBe("grok"); // #214 slug 自键精确命中（Grok 专属 glyph ≠ xai 归族）
    expect(iconDs(iconRoot())).toEqual(PROVIDER_ICONS.grok!.map((p) => p.d));
    sendModelInfo("bigmodel.cn/glm-5");
    expect(iconRoot().getAttribute("data-provider-icon")).toBe("zai");
  });

  it("两者皆无 → 兜底（现状保持）：可读字符 provider → 首字母 span（#141 升级面）", () => {
    sendModelInfo("my-custom/plain-model");
    expect(iconRoot().className).toBe("provider-icon-letter");
    expect(iconRoot().textContent).toBe("M");
  });
});

describe("Issue #140 多级解析链五级各至少一条路径（正文权威序）", () => {
  it("① synthetic 专属 glyph：synthetic/claude-x 恒 synthetic glyph（先于模型名级——模型名含 claude 不误挂）", () => {
    sendModelInfo("synthetic/claude-x");
    expect(iconRoot().getAttribute("data-provider-icon")).toBe("synthetic");
    expect(iconDs(iconRoot())).toEqual(PROVIDER_ICONS.synthetic!.map((p) => p.d));
  });

  it("② 聚合 provider 特判（openrouter）：ref 第二段上游品牌透出 + 冒号形态兼容", () => {
    sendModelInfo("openrouter/anthropic/claude-3.7");
    expect(iconRoot().getAttribute("data-provider-icon")).toBe("anthropic"); // 上游品牌（非 openrouter 聚合标）
    sendModelInfo("openrouter:anthropic/claude-3.7");
    expect(iconRoot().getAttribute("data-provider-icon")).toBe("anthropic"); // `前缀: model` 冒号形态
    sendModelInfo("openrouter/deepseek/chat");
    expect(iconRoot().getAttribute("data-provider-icon")).toBe("deepseek");
    // 上游未收录 → 落链后级（openrouter 精确表 glyph 兜住聚合商标）
    sendModelInfo("openrouter/mystery-upstream/x");
    expect(iconRoot().getAttribute("data-provider-icon")).toBe("openrouter");
  });

  it("③ 模型名级注册表：unknown-relay/glm-4.6 → zai（provider 级未命中方落本级）", () => {
    sendModelInfo("unknown-relay/glm-4.6");
    expect(iconRoot().getAttribute("data-provider-icon")).toBe("zai");
  });

  it("④ provider 级注册表：精确（deepseek）+ 别名子串（gemini-proxy → google）", () => {
    sendModelInfo("deepseek/chat");
    expect(iconRoot().getAttribute("data-provider-icon")).toBe("deepseek");
    sendModelInfo("gemini-proxy/flash");
    expect(iconRoot().getAttribute("data-provider-icon")).toBe("google");
  });

  it("⑤ 兜底：无分隔符自定义 ref 走兜底（可读字符 → 首字母；正文「走兜底」= 五级链尾族）", () => {
    sendModelInfo("custom-alias-model");
    expect(iconRoot().className).toBe("provider-icon-letter");
    expect(iconRoot().textContent).toBe("C");
  });

  it("两数据面：ModelSummary 干净 provider/id 字段（菜单行/组头）与 ref 串同链", () => {
    sendModelInfo("openrouter/anthropic/claude-x");
    const refIcon = iconRoot().getAttribute("data-provider-icon");
    sendModels([{ provider: "openrouter", id: "anthropic/claude-x", name: "聚合模型" }]);
    modelBtnEl().click();
    const rowIcon = modelMenuEl().querySelector(".model-item[data-model-ref='openrouter/anthropic/claude-x'] .model-item-icon")!.firstElementChild!;
    expect(rowIcon.getAttribute("data-provider-icon")).toBe(refIcon); // 干净字段面同链同果
    document.body.click();
  });
});

describe("Issue #141 兜底升级与解析缓存", () => {
  it("兜底三态：可读字符 → 首字母大写 span；纯符号 → 中性芯片 glyph；空串 → 中性芯片（槽位恒在）", () => {
    sendModelInfo("my-custom/some-model");
    expect(iconRoot().className).toBe("provider-icon-letter");
    expect(iconRoot().textContent).toBe("M");
    expect(iconRoot().getAttribute("data-provider-icon")).toBe("my-custom"); // #42 兜底 key = provider 字面
    sendModelInfo("★★★/mystic-model");
    expect((iconRoot() as SVGSVGElement).getAttribute("viewBox")).toBe("0 0 16 16"); // 中性芯片 16 视框 stroke 族
    expect(iconRoot().querySelector("path")!.getAttribute("stroke")).toBe("currentColor");
    expect(iconRoot().getAttribute("data-provider-icon")).toBe("★★★");
    sendModelInfo("");
    expect((iconRoot() as SVGSVGElement).getAttribute("viewBox")).toBe("0 0 16 16"); // 空串同走中性态
    // Unicode 可读字符面：CJK provider 名首字母原样呈现（非空槽位承载）
    sendModelInfo("自定义中转/gpt-x");
    expect(iconRoot().className).toBe("provider-icon-letter");
    expect(iconRoot().textContent).toBe("自");
  });

  it("重复解析零增长（缓存命中断言）+ provider\\0model 键区分（同 provider 异 model 各一槽）", () => {
    const before = providerIconCacheSize();
    expect(resolveProviderIcon("cache-probe-a", "m1").kind).toBe("letter"); // 未命中可读 → letter
    const afterFirst = providerIconCacheSize();
    expect(afterFirst).toBe(before + 1); // 首解析入缓存
    resolveProviderIcon("cache-probe-a", "m1");
    expect(providerIconCacheSize()).toBe(afterFirst); // 重复解析零增长（命中）
    resolveProviderIcon("cache-probe-a", "m2");
    expect(providerIconCacheSize()).toBe(afterFirst + 1); // 键区分（provider\0model）
    // 同键两数据面结果一致（缓存单源）
    expect(resolveProviderIcon("cache-probe-a", "m1")).toEqual(resolveProviderIcon("cache-probe-a", "m1"));
  });

  it("缓存上限 4096 全清重建（测试侧字面量 P-18）：满额即清零重填", () => {
    const base = providerIconCacheSize();
    expect(base).toBeLessThan(4096); // 前置：基线远小于上限（哨兵防意外膨胀）
    for (let i = 0; i < 4096 - base; i += 1) {
      resolveProviderIcon(`cap-probe-${i}`, "m");
    }
    expect(providerIconCacheSize()).toBe(4096); // 恰满额
    resolveProviderIcon("cap-probe-overflow", "m"); // 第 4097 键 → 全清重建
    expect(providerIconCacheSize()).toBe(1); // 清零后仅存新键
    expect(resolveProviderIcon("cap-probe-overflow", "m").kind).toBe("letter");
  });
});

describe("Issue #142 渲染面微对齐（data-provider-icon 调试属性 + 尺寸口径收敛）", () => {
  it("DOM 查询 [data-provider-icon=…] 可定位三态根节点（glyph/letter/neutral）", () => {
    sendModelInfo("anthropic/claude-sonnet-4-5");
    expect(document.querySelectorAll('#model-selector .model-selector-icon [data-provider-icon="anthropic"]').length).toBe(1);
    sendModelInfo("my-custom/x");
    expect(document.querySelectorAll('#model-selector .model-selector-icon [data-provider-icon="my-custom"]').length).toBe(1);
    sendModelInfo("★★★/x");
    expect(document.querySelectorAll('#model-selector .model-selector-icon [data-provider-icon="★★★"]').length).toBe(1);
  });

  it("三消费位尺寸一致（底部钮/菜单行/组头 svg width=height=13——研发定夺留痕：#128 既有渲染尺寸单源收敛）", () => {
    sendModelInfo("anthropic/claude-sonnet-4-5");
    const bottomSvg = document.querySelector("#model-selector .model-selector-icon svg") as SVGSVGElement;
    expect(bottomSvg.getAttribute("width")).toBe("13"); // 测试侧字面量（P-18）
    expect(bottomSvg.getAttribute("height")).toBe("13");
    sendModels([
      { provider: "anthropic", id: "claude-a", name: "Claude A" },
      { provider: "openai", id: "gpt-b", name: "GPT B" },
    ]);
    modelBtnEl().click();
    const rowSvg = modelMenuEl().querySelector(".model-item[data-model-ref='anthropic/claude-a'] .model-item-icon svg") as SVGSVGElement;
    expect(rowSvg.getAttribute("width")).toBe("13");
    expect(rowSvg.getAttribute("height")).toBe("13");
    const groupSvg = modelMenuEl().querySelector(".model-group-icon svg") as SVGSVGElement;
    expect(groupSvg.getAttribute("width")).toBe("13");
    expect(groupSvg.getAttribute("height")).toBe("13");
    document.body.click();
  });
});
