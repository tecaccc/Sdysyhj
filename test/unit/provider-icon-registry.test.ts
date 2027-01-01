// 批 P15（TASK-108）品牌图标注册表/映射完整性单测——Issue #214（上游 mono 契约通过项
// 全量收录 351 枚 + 9 枚契约失败跳过清单 + fill-rule 渲染契约双面）+ #215（品牌词表系统性
// 派生 + 生成期完整性断言的渲染面兑底 + 多词命中最长匹配优先 + 实测中转场景不落兜底）。
// 数据层 = 生成产物 webview/main/providerIcons.ts（PROVIDER_ICONS/PROVIDER_ALIASES/
// MODEL_BRAND_WORDS 三表——生成命令 npm run gen:provider-icons；生成期断言 [收录契约/
// fill-rule/完整性] 在脚本内 fail fast；本文件 = 产品侧枚举/抽样双保险——删词漂移即红）。
// 挂载口径：provider-icon 族同链路（ChatPanel.getHtml 真实模板 → jsdom body → 冻结入口
// 源码直载）。P-18：判据字面量测试侧锚定（372/354/355/351 等计数 = 生成脚本运行输出
// 亲证后的字面锚，生成面漂移即红改锚）。
// 留痕口径：fill-rule 栅格实测（独立逐 path 像素对比，192×192，arc/曲线展平）——现注册
// 27 枚中 nonzero（浏览器默认）与源声明 evenodd 形态差 = qwen 475px / perceptron 980px
// 两枚（Issue 会话留痕口径 10 枚为更粗方法论）；9 枚源无声明者实测双规则零差异（渲染层
// 统一补 evenodd 视觉中性）。契约测试面 = 全注册键渲染根节点 fill-rule=evenodd 在位。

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
import { providerIconNode, resolveProviderIcon } from "../../webview/main/providerIconView";

function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-icon-registry-"));
let panel: ChatPanel | null = null;

beforeAll(async () => {
  const fakeWebview = {
    cspSource: "https://test.vscode-cdn.net",
    asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
    options: {},
    html: "",
    postMessage: (): Promise<boolean> => Promise.resolve(true),
    onDidReceiveMessage: (): { dispose(): void } => ({ dispose: () => {} }),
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

// ---------- DOM 驱动 ----------

const modelBtnEl = (): HTMLButtonElement => document.getElementById("model-selector") as HTMLButtonElement;
const iconRoot = (): Element => document.querySelector("#model-selector .model-selector-icon")!.firstElementChild!;
const sendModelInfo = (model: string): void => {
  window.dispatchEvent(
    new MessageEvent("message", { data: { kind: "model_info", model, thinkingLevel: "", sessionName: "注册表锚会话" } })
  );
};

/** Issue #214 收录面字面锚（生成脚本运行输出亲证）：mono base 契约通过 351 / 跳过 9。 */
const CONTRACT_PASS_COUNT = 351;
/** #214 跳过清单（非 24 视框或含渐变/clip 引用形态——生成脚本运行输出枚举）。 */
const SKIPPED_SLUGS = [
  "amdradeoncloud",
  "cogvideo",
  "cogview",
  "cybercut",
  "lobebase",
  "lobehub",
  "lobot",
  "openclaw",
  "poolside",
] as const;

describe("Issue #214 ① 注册表全量收录（契约通过项全收 + 9 枚跳过清单零注册）", () => {
  it(`注册键数 = 372（39 provider 键 + 333 slug 自键——验收口径 ≥${CONTRACT_PASS_COUNT}）`, () => {
    expect(Object.keys(PROVIDER_ICONS).length).toBeGreaterThanOrEqual(CONTRACT_PASS_COUNT);
    expect(Object.keys(PROVIDER_ICONS).length).toBe(372); // P-18 字面锚（生成输出亲证）
  });

  it("9 枚契约失败 slug 零注册（跳过清单留痕——非 24 视框/含渐变形态不缩放豁免）", () => {
    for (const slug of SKIPPED_SLUGS) {
      expect(PROVIDER_ICONS[slug], `跳过项 ${slug} 不应注册`).toBeUndefined();
    }
  });

  it("slug 全集直入键表：pi KnownProvider 此前未收录面（opencode/baseten）现有品牌 glyph（provider 精确命中面扩大）", () => {
    for (const slug of ["opencode", "baseten", "kimi", "fireworks", "perceptron", "moonshot"]) {
      expect(PROVIDER_ICONS[slug], `slug 自键 ${slug} 应注册`).toBeDefined();
      expect(PROVIDER_ICONS[slug]!.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("slug 自键与既有 provider 键映射同 glyph（单源共享——kimi-coding→kimi / synthetic→perceptron / qwen-token-plan→qwen）", () => {
    expect(PROVIDER_ICONS["kimi-coding"]).toEqual(PROVIDER_ICONS.kimi);
    expect(PROVIDER_ICONS.synthetic).toEqual(PROVIDER_ICONS.perceptron);
    expect(PROVIDER_ICONS["qwen-token-plan"]).toEqual(PROVIDER_ICONS.qwen);
    expect(PROVIDER_ICONS.moonshotai).toEqual(PROVIDER_ICONS.moonshot);
  });

  it("同字面键冲突时既有 provider 精确映射优先（anthropic→claude / google→gemini——27 枚映射零回退面）", () => {
    // slug「anthropic」「google」自键被既有 provider 键吸收：键值保持 #128 选型口径
    expect(PROVIDER_ICONS.anthropic).toEqual(PROVIDER_ICONS.claude);
    expect(PROVIDER_ICONS.google).toEqual(PROVIDER_ICONS.gemini);
  });
});

describe("Issue #214 ② 渲染契约：品牌 glyph 根节点 fill-rule=evenodd（与源声明一致）", () => {
  it("全部注册键渲染根节点携带 fill-rule=evenodd（含受影响 glyph——nonzero 下形态漂移即本契约兜回）", () => {
    for (const key of Object.keys(PROVIDER_ICONS)) {
      const el = providerIconNode(key);
      expect(el.localName, `${key} 应渲染 svg`).toBe("svg");
      expect(el.getAttribute("fill-rule"), `${key} 品牌 glyph 根节点须携带 fill-rule=evenodd`).toBe("evenodd");
    }
  });

  it("受影响 glyph（实测 nonzero 形态差：qwen/perceptron）渲染节点形态与源声明一致 = evenodd 在位 + d 序列保真", () => {
    for (const key of ["qwen", "qwen-token-plan", "synthetic", "azure"]) {
      const el = providerIconNode(key);
      expect(el.getAttribute("fill-rule")).toBe("evenodd");
      expect([...el.querySelectorAll("path")].map((p) => p.getAttribute("d"))).toEqual(
        PROVIDER_ICONS[key]!.map((p) => p.d)
      );
    }
    // ⑤级兜底面不受 fill-rule 牵连（letter span / 中性芯片 glyph 零属性）
    const letter = providerIconNode("zzz-unknown-provider");
    expect(letter.localName).toBe("span");
    expect(letter.getAttribute("fill-rule")).toBeNull();
  });
});

describe("Issue #215 ① 品牌词表派生完整性（生成期断言 + 单测枚举双保险）", () => {
  it("词表规模 = 354（8 既有特判 + 346 slug 派生）/ 别名表 = 353（10 既有特判词面 + 343 slug 派生）", () => {
    expect(Object.keys(MODEL_BRAND_WORDS).length).toBe(354); // P-18 字面锚（生成输出亲证）
    expect(Object.keys(PROVIDER_ALIASES).length).toBe(353); // P-18 字面锚（生成输出亲证：特判与 slug 同字面词特判保留优先，不重复计入）
  });

  it("枚举（双保险产品面）：全部品牌词均经③级命中 glyph（词→目标键漂移即红）+ 全部注册键④级精确命中自键", () => {
    for (const [word, target] of Object.entries(MODEL_BRAND_WORDS)) {
      expect(PROVIDER_ICONS[target], `品牌词 ${word} 目标 ${target} 未注册`).toBeDefined();
      const r = resolveProviderIcon("p15-relay", `${word}-probe`);
      expect(r.kind, `品牌词 ${word} 应经③级命中 glyph`).toBe("glyph");
    }
    for (const key of Object.keys(PROVIDER_ICONS)) {
      const r = resolveProviderIcon(key);
      expect(r.kind, `注册键 ${key} ④级应精确命中`).toBe("glyph");
      expect((r as { key: string }).key).toBe(key);
    }
    // 完整性兑底注记：全部注册 glyph 可达 = ③级品牌词（特判重定向词 grok→xai 除外——#139
    // 既有特判保留，Grok 专属 glyph 经④级精确键命中；生成期断言枚举面 = 词表键集 ⊇ 图标键全集）
    const reachable3 = new Set(Object.values(MODEL_BRAND_WORDS).map((t) => PROVIDER_ICONS[t]));
    for (const [key, paths] of Object.entries(PROVIDER_ICONS)) {
      const via3 = reachable3.has(paths);
      const via4Exact = resolveProviderIcon(key).kind === "glyph";
      expect(via3 || via4Exact, `图标 ${key} 无③级词且无④级精确命中（漂移）`).toBe(true);
    }
  });

  it("抽样：③级解析键 = 图标键字面（deepseek/kimi/fireworks/opencode/baseten/perceptron）；特判五词保持既有目标键", () => {
    for (const key of ["deepseek", "kimi", "fireworks", "opencode", "baseten", "perceptron"]) {
      const r = resolveProviderIcon("p15-relay", `${key}-probe`);
      expect(r.kind, `${key} ③级应命中品牌 glyph`).toBe("glyph");
      expect((r as { key: string }).key).toBe(key);
    }
    // 既有特判映射保留（#139 字面）：claude→anthropic / gemini→google / grok→xai /
    // qwen→qwen-token-plan / openai→openai
    for (const [word, target] of [
      ["claude", "anthropic"],
      ["gemini", "google"],
      ["grok", "xai"],
      ["qwen", "qwen-token-plan"],
      ["openai", "openai"],
    ] as const) {
      const r = resolveProviderIcon("p15-relay", `${word}-probe`);
      expect((r as { key: string }).key).toBe(target);
    }
  });

  it("别名面（④级）同源派生：provider 名含品牌词命中品牌 glyph（kimi-relay——此前落⑤级首字母）", () => {
    const r = resolveProviderIcon("kimi-relay", "some-model");
    expect(r.kind).toBe("glyph");
    expect((r as { key: string }).key).toBe("kimi");
    const deepseekRelay = resolveProviderIcon("deepseek-relay", "m1");
    expect((deepseekRelay as { key: string }).key).toBe("deepseek");
  });
});

describe("Issue #215 ② 实测场景：中转 provider + 模型名含品牌词（deepseek/kimi 等已注册键）", () => {
  it("中转 provider（无品牌词）+ 模型名含品牌词 → ③级命中品牌 glyph，不落⑤级兜底字母", () => {
    sendModelInfo("custom-relay/deepseek-chat");
    expect(iconRoot().getAttribute("data-provider-icon")).toBe("deepseek");
    expect(iconRoot().querySelectorAll("path").length).toBeGreaterThanOrEqual(1);
    sendModelInfo("custom-relay/kimi-k2");
    expect(iconRoot().getAttribute("data-provider-icon")).toBe("kimi");
    sendModelInfo("my-transit/glm-4.6");
    expect(iconRoot().getAttribute("data-provider-icon")).toBe("zai"); // 既有 8 词零回退
    sendModelInfo("my-transit/mimo-7");
    expect(iconRoot().getAttribute("data-provider-icon")).toBe("xiaomi");
  });

  it("底部钮消费面（model_info ref 串）与直调解析同链同果（渲染面即数据面）", () => {
    sendModelInfo("custom-relay/deepseek-chat");
    const el = iconRoot();
    expect(el.getAttribute("fill-rule")).toBe("evenodd");
    expect([...el.querySelectorAll("path")].map((p) => p.getAttribute("d"))).toEqual(
      PROVIDER_ICONS.deepseek!.map((p) => p.d)
    );
    expect(modelBtnEl().textContent).toContain("deepseek-chat");
  });
});

describe("Issue #215 ③ 多词命中消解：最长匹配优先（表序兜底确定）", () => {
  it("④级别名面：my-ai21-proxy → ai21（非 ai2——最长词胜出）", () => {
    const r = resolveProviderIcon("my-ai21-proxy", "flash");
    expect(r.kind).toBe("glyph");
    expect((r as { key: string }).key).toBe("ai21");
  });

  it("③级品牌词面：relay/ai21-jumbo → ai21；relay/ai2-turret → ai2", () => {
    expect((resolveProviderIcon("relay", "ai21-jumbo") as { key: string }).key).toBe("ai21");
    expect((resolveProviderIcon("relay", "ai2-turret") as { key: string }).key).toBe("ai2");
  });

  it("同输入重复解析恒同果（表序确定 + 缓存单源——确定性兜底断言）", () => {
    const a = resolveProviderIcon("mixed-relay", "ai2-ai21-glm");
    const b = resolveProviderIcon("mixed-relay", "ai2-ai21-glm");
    expect(a).toEqual(b);
    expect((a as { key: string }).key).toBe("ai21"); // 「ai2-ai21-glm」中 ai21(4) > glm(3) > ai2(3)
  });
});

describe("Issue #215 ④ 既有特判与 8 词命中行为零回退（#139 字面保留）", () => {
  it("PROVIDER_ALIASES 既有特判族在位（google ← gemini/gemma/vertexai/googlecloud、zai ← glm/chatglm/bigmodel、xai ← grok、alibaba ← qwen、github-copilot ← copilot）", () => {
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
    for (const target of new Set(Object.values(PROVIDER_ALIASES))) {
      expect(PROVIDER_ICONS[target], `别名目标 ${target} 未注册`).toBeDefined();
    }
  });

  it("8 词模型名级行为零回退（relay + 品牌词模型名 → 既有目标键）", () => {
    for (const [word, target] of [
      ["claude-x", "anthropic"],
      ["openai-gpt", "openai"],
      ["gemini-2.5", "google"],
      ["grok-3", "xai"],
      ["qwen-max", "qwen-token-plan"],
      ["glm-5", "zai"],
      ["mimo-7", "xiaomi"],
      ["nemotron-70b", "nvidia"],
    ] as const) {
      const r = resolveProviderIcon("relay-lab", word);
      expect((r as { key: string }).key, `${word} → ${target}`).toBe(target);
    }
  });
});
