#!/usr/bin/env node
// provider 品牌图标注册表生成器（Issue #128；npm run gen:provider-icons，仅维护触发，不进 CI）。
// 从 devDependency @lobehub/icons-static-svg（MIT，LobeHub lobe-icons——AI/LLM 品牌图标集）
// 的 mono 变体 icons/<slug>.svg（viewBox 0 0 24 24 / fill=currentColor / 1~4 path / 无
// defs-gradient，实测亲证）提取 path d 序列，生成 TS 注册表 webview/main/providerIcons.ts
// （产物提交入库、随 esbuild 打包进 media/main.js——零 CDN 引用、零运行时拉取，webview
// CSP 外链断链面排除；测试/构建离线可跑，node_modules 内源料仅本脚本消费）。
// 升级路径 = 改本文件 PROVIDER_SLUGS 映射表（或依赖版本）后重跑本脚本；生成物头部带
// 「生成文件勿手改」标记。
// 校验面（每个 slug 逐枚）：viewBox 字面 0 0 24 24、fill=currentColor、零 <defs/gradient、
// ≥1 path 且 d 非空——mono 契约破坏即生成失败（fail fast，不静默产出漂移面）。

import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const pkgRoot = path.join(root, "node_modules", "@lobehub", "icons-static-svg");
const outFile = path.join(root, "webview", "main", "providerIcons.ts");

/**
 * provider → 图标 slug 映射表（升级面——Issue #128 选型方案表 + pi-ai KnownProvider 全集核对：
 * node_modules/@earendil-works/pi-ai/dist/types.d.ts:26；未命中 KnownProvider：ant-ling/radius/
 * typesafe/baseten/opencode/opencode-go 及自定义 ProviderId = 通用回退图标（providerIconView 兜底
 * glyph，非本表职责））。变体族（±cn/individual/token-plan 等）收敛族图标。
 * 【Issue #139 双注册表扩容（批 M2）】条目形态升级为 { slug, aliases }：aliases[] = provider 级
 * 别名词（规范化子串匹配源——自定义 provider 名含品牌词命中该条目 glyph；Issue 正文示例
 * 字面：google ← gemini/gemma/vertexai/googlecloud、zai ← glm/chatglm/bigmodel、xai ← grok、
 * alibaba ← qwen、github-copilot ← copilot）；新成员 alibaba（lobehub alibaba glyph，正文
 * 「alibaba ← qwen」示例的落点）+ synthetic（正文 #140 一级链「synthetic 专属 glyph——注册表
 * 补 slug」；lobehub perceptron 抽象神经元 glyph——品牌中性技术记号，不误挂他牌）。
 */
const PROVIDER_SLUGS = {
  anthropic: { slug: "claude" }, // Claude 星芒（模型品牌辨识优先；备选 anthropic A 标——Issue 选型口径）
  "openai": { slug: "openai" },
  "openai-codex": { slug: "openai" },
  google: { slug: "gemini", aliases: ["gemini", "gemma", "vertexai", "googlecloud"] },
  "google-vertex": { slug: "gemini" },
  azure: { slug: "azure" },
  "amazon-bedrock": { slug: "bedrock" },
  deepseek: { slug: "deepseek" },
  xai: { slug: "xai", aliases: ["grok"] },
  groq: { slug: "groq" },
  mistral: { slug: "mistral" },
  "qwen-token-plan": { slug: "qwen" },
  "qwen-token-plan-cn": { slug: "qwen" },
  "qwen-token-plan-individual": { slug: "qwen" },
  "qwen-token-plan-individual-cn": { slug: "qwen" },
  "cloudflare-workers-ai": { slug: "cloudflare" },
  "cloudflare-ai-gateway": { slug: "cloudflare" },
  "vercel-ai-gateway": { slug: "vercel" },
  moonshotai: { slug: "moonshot" },
  "moonshotai-cn": { slug: "moonshot" },
  "kimi-coding": { slug: "kimi" },
  zai: { slug: "zai", aliases: ["glm", "chatglm", "bigmodel"] },
  "zai-coding-cn": { slug: "zai" },
  minimax: { slug: "minimax" },
  "minimax-cn": { slug: "minimax" },
  openrouter: { slug: "openrouter" },
  huggingface: { slug: "huggingface" },
  meta: { slug: "meta" },
  nvidia: { slug: "nvidia" },
  "github-copilot": { slug: "copilot", aliases: ["copilot"] },
  together: { slug: "together" },
  fireworks: { slug: "fireworks" },
  cerebras: { slug: "cerebras" },
  xiaomi: { slug: "xiaomimimo" }, // MiMo
  "xiaomi-token-plan-cn": { slug: "xiaomimimo" },
  "xiaomi-token-plan-ams": { slug: "xiaomimimo" },
  "xiaomi-token-plan-sgp": { slug: "xiaomimimo" },
  alibaba: { slug: "alibaba", aliases: ["qwen"] }, // Issue #139 正文示例「alibaba ← qwen」
  synthetic: { slug: "perceptron" }, // Issue #140 一级链专属 glyph（注册表补 slug）
};

/**
 * Issue #139 模型名级注册表（模型名品牌词 → provider 键——模型名含品牌字样命中该键 glyph；
 * 正文清单字面：claude / openai / gemini / grok / qwen / glm / mimo / nemotron「等」）。
 * 键 = 规范化（小写 + 删非字母数字）品牌词；值 = PROVIDER_SLUGS 键（glyph 经由 PROVIDER_ICONS
 * 单源解析——模型名 qwen 命中 Qwen glyph（qwen-token-plan 族），与 provider 级别名
 * 「alibaba ← qwen」分轨：解析链模型名级（#140 三级）先于 provider 级（四级），模型名含
 * qwen 字样时恒 Qwen glyph——正文双表现状留痕）。
 */
const MODEL_BRAND_WORDS = {
  claude: "anthropic",
  openai: "openai",
  gemini: "google",
  grok: "xai",
  qwen: "qwen-token-plan",
  glm: "zai",
  mimo: "xiaomi",
  nemotron: "nvidia",
};

/** 别名/品牌词规范化断言（小写字母数字——生成期 fail fast，非法词不产出漂移表）。 */
const normalizedWord = (w) => /^[a-z0-9]+$/.test(w);
for (const entry of Object.values(PROVIDER_SLUGS)) {
  for (const alias of entry.aliases ?? []) {
    if (!normalizedWord(alias)) throw new Error(`alias 非规范化（须小写字母数字）: ${alias}`);
  }
}
for (const [word, provider] of Object.entries(MODEL_BRAND_WORDS)) {
  if (!normalizedWord(word)) throw new Error(`模型名品牌词非规范化（须小写字母数字）: ${word}`);
  if (!(provider in PROVIDER_SLUGS)) throw new Error(`模型名品牌词指向未注册 provider: ${word} → ${provider}`);
}

/** slug → 常量名（去 - 转 SNAKE；组头常量去重共享——变体族同 glyph 单份）。 */
const constName = (slug) => `ICON_${slug.replace(/-/g, "_").toUpperCase()}`;

/** 单枚 SVG 提取与 mono 契约校验；返回 { ds, fillOpacities }（逐 path 对位）。 */
function extractPaths(slug) {
  const file = path.join(pkgRoot, "icons", `${slug}.svg`);
  if (!fs.existsSync(file)) throw new Error(`missing icon file: ${file}`);
  const text = fs.readFileSync(file, "utf8");
  if (!text.includes('viewBox="0 0 24 24"')) throw new Error(`${slug}: 非 24 视框 mono 变体`);
  if (!text.includes('fill="currentColor"')) throw new Error(`${slug}: 非 currentColor mono 变体`);
  if (/<defs|gradient|url\(/.test(text)) throw new Error(`${slug}: 含 defs/gradient（mono 契约破坏）`);
  const paths = [...text.matchAll(/<path\b[^>]*>/g)].map((m) => m[0]);
  if (paths.length === 0) throw new Error(`${slug}: 零 path`);
  const ds = [];
  const fillOpacities = [];
  for (const tag of paths) {
    const d = tag.match(/\sd="([^"]*)"/);
    if (!d || d[1].length === 0) throw new Error(`${slug}: path d 缺失/空`);
    ds.push(d[1]);
    const fo = tag.match(/\sfill-opacity="([^"]*)"/);
    fillOpacities.push(fo ? Number(fo[1]) : undefined);
  }
  return { ds, fillOpacities };
}

// ---------- 提取（slug 去重——变体族共享常量） ----------

const slugs = [...new Set(Object.values(PROVIDER_SLUGS).map((e) => e.slug))].sort();
const bySlug = new Map();
for (const slug of slugs) {
  const { ds, fillOpacities } = extractPaths(slug);
  bySlug.set(slug, { ds, fillOpacities });
}

// ---------- 生成 TS ----------

const lines = [];
lines.push("// 【生成文件——勿手改】Issue #128 provider 品牌图标注册表（PROVIDER_ICONS）。");
lines.push("// 来源：@lobehub/icons-static-svg@1.107.0（MIT License，LobeHub lobe-icons——AI/LLM 品牌图标集）");
lines.push("// mono 变体 icons/<slug>.svg（viewBox 0 0 24 24 / fill=currentColor / 无 defs-gradient）；");
lines.push("// 提取面 = path d 序列 + 可选 fill-opacity（多 path 分层 glyph 如 azure 双层 0.5/0.75）。");
lines.push("// 生成命令：npm run gen:provider-icons（test/tooling/gen-provider-icons.mjs——provider→slug");
lines.push("// 映射表 + aliases/模型名品牌词表在脚本内；升级 = 改表/依赖后重跑，产物提交入库随 esbuild 打包");
lines.push("// ——零 CDN 零运行时拉取）。【批 M2（#139~#142）】产物新增三表：PROVIDER_ICONS（provider →");
lines.push("// glyph 精确表，含新成员 alibaba/synthetic）+ PROVIDER_ALIASES（provider 级别名词 → provider");
lines.push("// 键，规范化子串匹配源）+ MODEL_BRAND_WORDS（模型名品牌词 → provider 键，模型名级注册源）；");
lines.push("// 解析链/缓存/首字母兜底 = webview/main/providerIconView.ts（手写面——渲染逻辑与数据分离）。");
lines.push("// 消费面：providerIconNode(provider, model?)（底部模型钮 + 模型菜单行 + 组头）；未命中 →");
lines.push("// providerIconView 兜底（首字母 span / 纯符号-空串中性芯片 glyph）——数据侧三表生成源本脚本。");
lines.push("");
lines.push("/** 单 path 几何（d 必有；fillOpacity = 源文件 fill-opacity 分层，缺省 undefined）。 */");
lines.push("export interface ProviderIconPath {");
lines.push("  readonly d: string;");
lines.push("  readonly fillOpacity?: number;");
lines.push("}");
lines.push("");
for (const slug of slugs) {
  const { ds, fillOpacities } = bySlug.get(slug);
  lines.push(`const ${constName(slug)}: ReadonlyArray<ProviderIconPath> = [`);
  for (const [i, d] of ds.entries()) {
    const fo = fillOpacities[i];
    const attr = fo === undefined ? "" : `, fillOpacity: ${fo}`;
    lines.push(`  { d: ${JSON.stringify(d)}${attr} },`);
  }
  lines.push("];");
  lines.push("");
}
lines.push("/** Issue #128：provider → 品牌 mono glyph path 序列（键 = pi ProviderId 字面；查表未命中");
lines.push(" *  → 兜底（消费方 providerIconView 处理）。变体族（±cn/individual/token-plan 等）收敛族图标。 */");
lines.push("export const PROVIDER_ICONS: Readonly<Record<string, ReadonlyArray<ProviderIconPath>>> = {");
const providers = Object.keys(PROVIDER_SLUGS).sort();
for (const provider of providers) {
  lines.push(`  ${JSON.stringify(provider)}: ${constName(PROVIDER_SLUGS[provider].slug)},`);
}
lines.push("};");
lines.push("");
lines.push("/** Issue #139：provider 级别名表（规范化别名词 → provider 键；provider 名规范化后");
lines.push(" *  子串包含命中 → 该 provider 键 glyph。生成期断言：词为小写字母数字、目标键已注册。 */");
lines.push("export const PROVIDER_ALIASES: Readonly<Record<string, string>> = {");
for (const provider of providers) {
  for (const alias of PROVIDER_SLUGS[provider].aliases ?? []) {
    lines.push(`  ${JSON.stringify(alias)}: ${JSON.stringify(provider)},`);
  }
}
lines.push("};");
lines.push("");
lines.push("/** Issue #139：模型名级注册表（模型名品牌词 → provider 键；模型名规范化后子串包含");
lines.push(" *  命中 → 该 provider 键 glyph。生成期断言：词为小写字母数字、目标键已注册。 */");
lines.push("export const MODEL_BRAND_WORDS: Readonly<Record<string, string>> = {");
for (const word of Object.keys(MODEL_BRAND_WORDS).sort()) {
  lines.push(`  ${JSON.stringify(word)}: ${JSON.stringify(MODEL_BRAND_WORDS[word])},`);
}
lines.push("};");
lines.push("");

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, `${lines.join("\n")}`);
console.log(`generated ${path.relative(root, outFile)}: ${providers.length} providers / ${slugs.length} distinct glyphs`);
