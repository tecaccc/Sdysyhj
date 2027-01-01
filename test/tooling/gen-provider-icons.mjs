#!/usr/bin/env node
// provider 品牌图标注册表生成器（Issue #128 首建；#139/#140 双注册表扩容；npm run
// gen:provider-icons，仅维护触发，不进 CI）。从 devDependency
// @lobehub/icons-static-svg（MIT，LobeHub lobe-icons——AI/LLM 品牌图标集）的 mono base
// 变体 icons/<slug>.svg 提取 path d 序列，生成 TS 注册表 webview/main/providerIcons.ts
// （产物提交入库、随 esbuild 打包进 media/main.js——零 CDN 引用、零运行时拉取，webview
// CSP 外链断链面排除；测试/构建离线可跑，node_modules 内源料仅本脚本消费）。
// 升级路径 = 改本文件映射表（或依赖版本）后重跑本脚本；生成物头部带「生成文件勿手改」。
//
// 【批 P15（#214/#215）收录与派生口径】
// - 收录：mono base 变体全集发现（icons/*.svg 除 -color/-text/-text-cn/-brand 族后缀），
//   逐枚 mono 契约（viewBox 0 0 24 24 / fill=currentColor / 零 <defs/gradient/url()> /
//   ≥1 path 且 d 非空 / 根节点 fill-rule 缺省或 "evenodd"）——通过项全收（#214 全量收录，
//   体积预算放宽 ~500KB 量级，esbuild 内联口径保持）；失败项跳过并输出清单留痕
//   （非 24 视框/含渐变形态不做缩放豁免——派发令设计定夺）。
// - 键空间：图标 slug 全集直入 PROVIDER_ICONS 键表（品牌词直入 + provider 精确命中面
//   扩大）；与 pi ProviderId 键合流定夺 = 既有 provider 精确映射优先（同字面键 anthropic/
//   google 由 #128 选型映射吸收，其 slug 自 glyph 不产出——27 枚既有映射零回退）。
// - 派生：#215 品牌词表 = 8 既有特判 + 每个 mono 契约通过 slug 派生品牌词（词 = 键名字面，
//   目标 = 同字面注册键）；别名表同源派生（10 既有特判 + slug 派生——别名面匹配 provider
//   名/品牌词面匹配模型名，两分轨同派生源不同匹配位）。多词命中消解 = 最长匹配优先
//   （表序兜底确定——渲染层 providerIconView 同口径）。
// - 完整性断言（fail fast）：两词表键集 ⊇ 契约通过 slug 全集（缺即生成失败——不静默产出
//   漂移表）；全部词/目标键规范化且已注册；PROVIDER_SLUGS 选型 slug 均在收录集内。

import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const pkgRoot = path.join(root, "node_modules", "@lobehub", "icons-static-svg");
const iconDir = path.join(pkgRoot, "icons");
const outFile = path.join(root, "webview", "main", "providerIcons.ts");

/**
 * provider → 图标 slug 映射表（升级面——Issue #128 选型方案表 + pi-ai KnownProvider 全集核对：
 * node_modules/@earendil-works/pi-ai/dist/types.d.ts:26；未命中 KnownProvider：ant-ling/radius/
 * typesafe 及自定义 ProviderId = 通用回退图标（providerIconView 兜底 glyph，非本表职责）——
 * #214 全量收录后 opencode/baseten 经 slug 自键获得品牌 glyph，精确命中面扩大）。
 * 变体族（±cn/individual/token-plan 等）收敛族图标。【批 P15 定夺】本表保留 = pi ProviderId
 * 精确命中面 + provider 级别名特判源 + ①级 synthetic 专属 glyph 锚；同字面 slug 自键冲突时
 * 本表映射优先（anthropic→claude / google→gemini——既有 27 枚映射零回退）。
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
 * Issue #139 模型名级品牌词特判（保留面——#215 派生定夺：特判映射保留，派生词仅补缺）。
 * 键 = 规范化（小写 + 删非字母数字）品牌词；值 = PROVIDER_SLUGS 键。
 */
const MODEL_BRAND_WORD_SPECIALS = {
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

/** 单枚 SVG 提取与 mono 契约校验；返回 { ds, fillOpacities }（逐 path 对位）。
 *  【批 P15（#214）】契约增补 fill-rule 断言：源根节点 fill-rule 缺省（浏览器默认 nonzero
 *  ——逐像素实测该形态族两规则渲染零差异，渲染层统一补 evenodd 视觉中性）或字面
 *  "evenodd"（95% 主流形态——渲染层补齐与源声明一致）；其余字面（显式 nonzero 等）=
 *  契约破坏 fail fast（防漂移面静默产出）。 */
function extractPaths(slug) {
  const file = path.join(iconDir, `${slug}.svg`);
  if (!fs.existsSync(file)) throw new Error(`missing icon file: ${file}`);
  const text = fs.readFileSync(file, "utf8");
  if (!text.includes('viewBox="0 0 24 24"')) throw new Error(`${slug}: 非 24 视框 mono 变体`);
  if (!text.includes('fill="currentColor"')) throw new Error(`${slug}: 非 currentColor mono 变体`);
  if (/<defs|gradient|url\(/.test(text)) throw new Error(`${slug}: 含 defs/gradient（mono 契约破坏）`);
  const paths = [...text.matchAll(/<path\b[^>]*>/g)].map((m) => m[0]);
  if (paths.length === 0) throw new Error(`${slug}: 零 path`);
  const root = text.match(/<svg\b[^>]*>/);
  if (root) {
    const fr = root[0].match(/\sfill-rule="([^"]*)"/);
    if (fr && fr[1] !== "evenodd") {
      throw new Error(`${slug}: 根节点 fill-rule="${fr[1]}"（契约仅容缺省/evenodd）`);
    }
  }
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

// ---------- 发现与收录（#214 全量：mono base 契约通过项全收，失败项跳过+清单） ----------

const baseCandidates = fs
  .readdirSync(iconDir)
  .filter((f) => f.endsWith(".svg"))
  .map((f) => f.slice(0, -4))
  .filter((s) => !/(?:-color|-text|-text-cn|-brand)$/.test(s))
  .sort();

const passers = [];
const skipped = [];
for (const slug of baseCandidates) {
  try {
    extractPaths(slug);
    passers.push(slug);
  } catch (e) {
    skipped.push(slug);
    console.log(`skip（mono 契约失败——跳过+清单留痕）: ${e.message}`);
  }
}
const passerSet = new Set(passers);

// 选型完整性：PROVIDER_SLUGS 的 slug 必须在收录集内（curated 面上游漂移即生成失败）。
for (const entry of Object.values(PROVIDER_SLUGS)) {
  if (!passerSet.has(entry.slug)) {
    throw new Error(`PROVIDER_SLUGS 选型 slug 未过 mono 契约/不存在: ${entry.slug}`);
  }
}

// ---------- 键空间合流（#214 定夺：slug 全集直入 + provider 精确映射优先） ----------

const providerKeys = Object.keys(PROVIDER_SLUGS);
const selfKeySlugs = passers.filter((s) => !PROVIDER_SLUGS[s]);
// 引用 glyph 集：选型 slug（provider 映射）∪ slug 自键；同字面冲突吸收的 slug（其键被
// 既有 provider 映射占用且 glyph 不同——anthropic/google）不产出 glyph（死数据零驻）。
const referencedSlugs = new Set([...Object.values(PROVIDER_SLUGS).map((e) => e.slug), ...selfKeySlugs]);

// ---------- 派生（#215：品牌词表 + 别名表同源派生——词 = 键名字面，特判保留） ----------

const brandWords = { ...MODEL_BRAND_WORD_SPECIALS };
for (const slug of passers) {
  if (!(slug in brandWords)) brandWords[slug] = slug;
}
const aliasWords = {};
for (const provider of providerKeys) {
  for (const alias of PROVIDER_SLUGS[provider].aliases ?? []) {
    aliasWords[alias] = provider;
  }
}
for (const slug of passers) {
  if (!(slug in aliasWords)) aliasWords[slug] = slug;
}

// ---------- 生成期断言（fail fast——#215 完整性 + 规范化 + 目标键注册） ----------

for (const w of [...Object.keys(MODEL_BRAND_WORD_SPECIALS), ...Object.keys(aliasWords)]) {
  if (!normalizedWord(w)) throw new Error(`词非规范化（须小写字母数字）: ${w}`);
}
const registryKeySet = new Set([...providerKeys, ...selfKeySlugs]);
for (const [table, words] of [["MODEL_BRAND_WORDS", brandWords], ["PROVIDER_ALIASES", aliasWords]]) {
  const missing = passers.filter((s) => !(s in words));
  if (missing.length > 0) {
    throw new Error(`${table} 完整性断言失败：契约通过 slug 无词（词表键集 ⊉ 图标键全集）: ${missing.join(", ")}`);
  }
  for (const [word, target] of Object.entries(words)) {
    if (!registryKeySet.has(target)) {
      throw new Error(`${table} 词指向未注册键: ${word} → ${target}`);
    }
  }
}

// ---------- 提取（slug 去重——变体族共享常量；仅引用面产出） ----------

/** slug → 常量名（去 - 转 SNAKE；组头常量去重共享——变体族同 glyph 单份）。 */
const constName = (slug) => `ICON_${slug.replace(/-/g, "_").toUpperCase()}`;
const bySlug = new Map();
for (const slug of [...referencedSlugs].sort()) {
  const { ds, fillOpacities } = extractPaths(slug);
  bySlug.set(slug, { ds, fillOpacities });
}

// ---------- 生成 TS ----------

const lines = [];
lines.push("// 【生成文件——勿手改】Issue #128 provider 品牌图标注册表（PROVIDER_ICONS）。");
lines.push("// 来源：@lobehub/icons-static-svg@1.107.0（MIT License，LobeHub lobe-icons——AI/LLM 品牌图标集）");
lines.push("// mono base 变体 icons/<slug>.svg（viewBox 0 0 24 24 / fill=currentColor / 无 defs-gradient；");
lines.push("// 提取面 = path d 序列 + 可选 fill-opacity（多 path 分层 glyph 如 azure 双层 0.5/0.75）。");
lines.push("// 生成命令：npm run gen:provider-icons（test/tooling/gen-provider-icons.mjs——provider→slug");
lines.push("// 映射表 + mono 契约收录/派生/完整性断言在脚本内；升级 = 改表/依赖后重跑，产物提交入库随");
lines.push("// esbuild 打包——零 CDN 零运行时拉取）。");
lines.push("// 【批 P15（#214/#215）】收录升级：mono base 契约通过项全收（351/360——9 枚契约失败项");
lines.push("// 跳过清单见脚本运行输出）；键空间 = 图标 slug 全集直入键表 + 既有 pi ProviderId 精确映射");
lines.push("// 优先（同字面键 anthropic/google 由选型映射吸收）；PROVIDER_ALIASES/ MODEL_BRAND_WORDS");
lines.push("// 两表同源派生（既有特判保留 + 契约通过 slug 逐枚派生词 = 键名字面——词表键集 ⊇ 图标键");
lines.push("// 全集，缺即生成失败 fail fast）；多词命中消解 = 最长匹配优先（表序兜底确定）。");
lines.push("// 渲染契约（#214）：品牌 glyph 根节点统一 fill-rule=evenodd（渲染层 buildProviderIconNode");
lines.push("// 补齐——与源声明一致；源根节点显式非 evenodd 声明即生成期契约失败）。");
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
for (const slug of bySlug.keys()) {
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
lines.push("/** Issue #128/#214：键 → 品牌 mono glyph path 序列。键空间 = pi ProviderId 精确映射（39");
lines.push(" * 键——变体族收敛族图标）+ 图标 slug 全集直入（333 自键——provider 精确命中/品牌词派生面）。");
lines.push(" * 同字面键以既有 provider 映射优先（anthropic→claude / google→gemini）。查表未命中 → 兜底。 */");
lines.push("export const PROVIDER_ICONS: Readonly<Record<string, ReadonlyArray<ProviderIconPath>>> = {");
const registryEntries = [];
for (const provider of providerKeys) {
  registryEntries.push([provider, constName(PROVIDER_SLUGS[provider].slug)]);
}
for (const slug of selfKeySlugs) {
  registryEntries.push([slug, constName(slug)]);
}
for (const [key, cnst] of registryEntries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
  lines.push(`  ${JSON.stringify(key)}: ${cnst},`);
}
lines.push("};");
lines.push("");
lines.push("/** Issue #139/#215：provider 级别名表（规范化别名词 → provider 键；provider 名规范化后");
lines.push(" * 子串包含命中 → 该键 glyph；多词命中 = 最长匹配优先，表序兜底）。= 既有特判（google ←");
lines.push(" * gemini/gemma/vertexai/googlecloud、zai ← glm/chatglm/bigmodel、xai ← grok、alibaba ← qwen、");
lines.push(" * github-copilot ← copilot）+ 契约通过 slug 同源派生（词 = 键名字面 → 同字面键）。 */");
lines.push("export const PROVIDER_ALIASES: Readonly<Record<string, string>> = {");
for (const word of Object.keys(aliasWords).sort()) {
  lines.push(`  ${JSON.stringify(word)}: ${JSON.stringify(aliasWords[word])},`);
}
lines.push("};");
lines.push("");
lines.push("/** Issue #139/#215：模型名级注册表（模型名品牌词 → 键；模型名规范化后子串包含命中 →");
lines.push(" * 该键 glyph；多词命中 = 最长匹配优先，表序兜底）。= 既有 8 词特判（claude→anthropic、");
lines.push(" * glm→zai 等——解析链③级先于④级，正文双表现状留痕）+ 契约通过 slug 逐枚派生（词 = 键名");
lines.push(" * 字面 → 同字面键——词表键集 ⊇ 图标键全集，生成期完整性断言 fail fast）。 */");
lines.push("export const MODEL_BRAND_WORDS: Readonly<Record<string, string>> = {");
for (const word of Object.keys(brandWords).sort()) {
  lines.push(`  ${JSON.stringify(word)}: ${JSON.stringify(brandWords[word])},`);
}
lines.push("};");
lines.push("");

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, `${lines.join("\n")}`);
console.log(
  `generated ${path.relative(root, outFile)}: ${registryEntries.length} registry keys` +
    ` (${providerKeys.length} provider + ${selfKeySlugs.length} slug self-keys) / ${bySlug.size} distinct glyphs` +
    ` / brand words ${Object.keys(brandWords).length} (8 special + ${Object.keys(brandWords).length - 8} derived)` +
    ` / aliases ${Object.keys(aliasWords).length} (${Object.keys(aliasWords).length - Object.values(PROVIDER_SLUGS).reduce((n, e) => n + (e.aliases?.length ?? 0), 0)} derived)`
);
console.log(
  `mono base contract: ${passers.length}/${baseCandidates.length} pass; skipped ${skipped.length}: ${skipped.join(", ")}`
);
