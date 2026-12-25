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
 * typesafe/baseten/opencode/opencode-go 及自定义 ProviderId = 通用回退图标（main.ts 自绘芯片
 * glyph，非本表职责））。变体族（±cn/individual/token-plan 等）收敛族图标。
 */
const PROVIDER_SLUGS = {
  anthropic: "claude", // Claude 星芒（模型品牌辨识优先；备选 anthropic A 标——Issue 选型口径）
  "openai": "openai",
  "openai-codex": "openai",
  google: "gemini",
  "google-vertex": "gemini",
  azure: "azure",
  "amazon-bedrock": "bedrock",
  deepseek: "deepseek",
  xai: "xai",
  groq: "groq",
  mistral: "mistral",
  "qwen-token-plan": "qwen",
  "qwen-token-plan-cn": "qwen",
  "qwen-token-plan-individual": "qwen",
  "qwen-token-plan-individual-cn": "qwen",
  "cloudflare-workers-ai": "cloudflare",
  "cloudflare-ai-gateway": "cloudflare",
  "vercel-ai-gateway": "vercel",
  moonshotai: "moonshot",
  "moonshotai-cn": "moonshot",
  "kimi-coding": "kimi",
  zai: "zai",
  "zai-coding-cn": "zai",
  minimax: "minimax",
  "minimax-cn": "minimax",
  openrouter: "openrouter",
  huggingface: "huggingface",
  meta: "meta",
  nvidia: "nvidia",
  "github-copilot": "copilot",
  together: "together",
  fireworks: "fireworks",
  cerebras: "cerebras",
  xiaomi: "xiaomimimo", // MiMo
  "xiaomi-token-plan-cn": "xiaomimimo",
  "xiaomi-token-plan-ams": "xiaomimimo",
  "xiaomi-token-plan-sgp": "xiaomimimo",
};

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

const slugs = [...new Set(Object.values(PROVIDER_SLUGS))].sort();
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
lines.push("// 映射表在脚本内；升级 = 改映射表/依赖后重跑，产物提交入库随 esbuild 打包——零 CDN 零运行时拉取）。");
lines.push("// 消费面：webview/main.ts providerIconNode()（底部模型钮 + 模型菜单行）；未命中 provider →");
lines.push("// main.ts 自绘芯片中性 glyph 兜底（16 视框 stroke 族——未知品牌/自定义 provider 面）。");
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
lines.push(" *  → 通用回退（消费方处理）。变体族（±cn/individual/token-plan 等）收敛族图标。 */");
lines.push("export const PROVIDER_ICONS: Readonly<Record<string, ReadonlyArray<ProviderIconPath>>> = {");
const providers = Object.keys(PROVIDER_SLUGS).sort();
for (const provider of providers) {
  lines.push(`  ${JSON.stringify(provider)}: ${constName(PROVIDER_SLUGS[provider])},`);
}
lines.push("};");
lines.push("");

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, `${lines.join("\n")}`);
console.log(`generated ${path.relative(root, outFile)}: ${providers.length} providers / ${slugs.length} distinct glyphs`);
