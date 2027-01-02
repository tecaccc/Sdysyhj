// 批 P19（TASK-112）③级品牌词扫描末段化单测——Issue #222（中转路由前缀品牌词遮蔽：
// 用户真实形态 provider=magpie + id=remote-magpie/ai-token/glm-5.3 在 P15 词表派生扩容
// 后全串扫描命中前缀长词 magpie(6 字) 压制末段真品牌词 glm(3 字) → magpie 图标遮蔽智谱
// 图标；kimi 同向。修法 = ③级 modelWordHit 扫描对象改 ref/id 末段（最后一个 / 或 : 之后
// 的真实模型名段）——路由前缀不再参与品牌判定）。
// 簿面三段：① 用户真实形态（红先义务——实现前跑红：当前 magpie 遮蔽形态）；② 全标准
// 形态兼容矩阵（Issue 正文 11/11 预验证口径——断言 = 现行为逐一相同，修前修后双绿防
// 漂移）；③ 末段无品牌词 → ④级 provider 判定语义保持 + 组头/缓存/两数据面消费零变化。
// 挂载口径：解析面直调 resolveProviderIcon（provider+model 干净字段面 = 菜单行/组头同源
// ModelSummary 派生链）；底部钮 ref 串面经 providerIconNodeFromRef。裸 jsdom（DOM 面
// 仅 createElementNS 族零挂载依赖——provider-icon 族三簿 ChatPanel 挂载面不重复）。
// P-18：断言字面量测试侧锚（zai/kimi/magpie/moonshotai/anthropic——生成产物键面漂移即红）。
// 既有 provider-icon 族（provider-brand-icons/provider-icon-chain/provider-icon-registry）
// 零回退由全量 verify:unit 承接（本簿不重复其覆盖面）。

// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import { PROVIDER_ICONS } from "../../webview/main/providerIcons";
import { providerIconNode, providerIconNodeFromRef, resolveProviderIcon } from "../../webview/main/providerIconView";

/** glyph 命中键断言辅助（非 glyph 态即红——中转形态③/④级命中失效的可观测信号）。 */
const glyphKeyOf = (provider: string, model?: string): string => {
  const resolution = resolveProviderIcon(provider, model);
  expect(resolution.kind, `${provider} ⊘ ${model ?? ""} 应命中 glyph 态`).toBe("glyph");
  return (resolution as { key: string }).key;
};

describe("Issue #222 ① 用户真实形态（红先义务——实现前跑红：当前 magpie 遮蔽形态）", () => {
  it("glm 经中转（干净字段面——菜单行 ModelSummary 派生链）：magpie + remote-magpie/ai-token/glm-5.3 → zai（修前 magpie 遮蔽红）", () => {
    expect(glyphKeyOf("magpie", "remote-magpie/ai-token/glm-5.3")).toBe("zai");
  });

  it("kimi 经中转（干净字段面）：magpie + remote-magpie/ai-token/kimi-k2.7 → kimi（修前 magpie 遮蔽红）", () => {
    expect(glyphKeyOf("magpie", "remote-magpie/ai-token/kimi-k2.7")).toBe("kimi");
  });

  it("glm 经中转（底部钮 model_info ref 串面）：magpie/remote-magpie/ai-token/glm-5.3 → zai glyph + d 序列保真", () => {
    const el = providerIconNodeFromRef("magpie/remote-magpie/ai-token/glm-5.3");
    expect(el.getAttribute("data-provider-icon")).toBe("zai");
    expect([...el.querySelectorAll("path")].map((p) => p.getAttribute("d"))).toEqual(
      PROVIDER_ICONS.zai!.map((p) => p.d)
    );
  });
});

describe("Issue #222 ② 全标准形态兼容矩阵（断言 = 现行为逐一相同——修前修后双绿防漂移）", () => {
  it("官方直连三形态（③级 glm 词命中——现行为保持）：zai/zhipu/bigmodel + glm-5.3 → zai", () => {
    for (const ref of ["zai/glm-5.3", "zhipu/glm-5.3", "bigmodel/glm-5.3"] as const) {
      expect(providerIconNodeFromRef(ref).getAttribute("data-provider-icon"), `${ref} → zai`).toBe("zai");
    }
    expect(glyphKeyOf("zai", "glm-5.3")).toBe("zai");
    expect(glyphKeyOf("zhipu", "glm-5.3")).toBe("zai");
    expect(glyphKeyOf("bigmodel", "glm-5.3")).toBe("zai");
  });

  it("单段 id（末段 = 整串——无路由前缀形态）：glm-5.3 → zai / kimi-k2.7 → kimi；无分隔 ref 串（整串即 provider——④级别名面不涉③级）→ zai", () => {
    expect(glyphKeyOf("custom-relay", "glm-5.3")).toBe("zai");
    expect(glyphKeyOf("relay-x", "kimi-k2.7")).toBe("kimi");
    expect(providerIconNodeFromRef("glm-5.3").getAttribute("data-provider-icon")).toBe("zai");
  });

  it("openrouter 三段（②级聚合上游面——③级不涉，结果不变）：openrouter/moonshotai/kimi-k2.7 → moonshotai", () => {
    expect(providerIconNodeFromRef("openrouter/moonshotai/kimi-k2.7").getAttribute("data-provider-icon")).toBe(
      "moonshotai"
    );
  });

  it("cloudflare 网关三段：@cf/zai-org/glm-5.3 → zai（末段 glm 词——网关前缀段不再参与品牌判定）", () => {
    expect(providerIconNodeFromRef("@cf/zai-org/glm-5.3").getAttribute("data-provider-icon")).toBe("zai");
  });

  it("anthropic 双段（非聚合 provider + 双段 id）：my-relay + anthropic/claude-sonnet-4-5 → anthropic", () => {
    expect(glyphKeyOf("my-relay", "anthropic/claude-sonnet-4-5")).toBe("anthropic");
  });

  it("冒号分隔族（③级 model 部分含 : 形态——末段取法与 refSeparatorIndex 同分隔族定夺锚）：magpie + ai-token:glm-5.3 → zai", () => {
    expect(glyphKeyOf("magpie", "ai-token:glm-5.3")).toBe("zai");
  });
});

describe("Issue #222 ③ 末段无品牌词 → ④级 provider 判定语义保持 + 消费面零变化", () => {
  it("末段无品牌词（g4.6）：magpie + remote-magpie/ai-token/g4.6 → magpie glyph（照落④级 provider 判定——中转 provider 自图标）", () => {
    expect(glyphKeyOf("magpie", "remote-magpie/ai-token/g4.6")).toBe("magpie");
  });

  it("组头消费面（model 缺省——③级跳过直落④级）零变化：magpie 单参 → magpie", () => {
    expect(glyphKeyOf("magpie")).toBe("magpie");
  });

  it("两数据面同链同果（干净字段 providerIconNode(provider, id) 与 ref 串 providerIconNodeFromRef——provider\\0model 缓存键面零改动单源）", () => {
    const clean = providerIconNode("magpie", "remote-magpie/ai-token/kimi-k2.7");
    const ref = providerIconNodeFromRef("magpie/remote-magpie/ai-token/kimi-k2.7");
    expect(ref.getAttribute("data-provider-icon")).toBe("kimi"); // kimi 两向（ref 面复锚）
    expect(clean.getAttribute("data-provider-icon")).toBe(ref.getAttribute("data-provider-icon"));
    expect([...clean.querySelectorAll("path")].map((p) => p.getAttribute("d"))).toEqual(
      [...ref.querySelectorAll("path")].map((p) => p.getAttribute("d"))
    );
  });
});
