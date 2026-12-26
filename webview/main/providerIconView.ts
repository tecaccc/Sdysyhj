// Issue #128（批 J 人类反馈②）：provider 品牌图标视图层（渲染/派生面——main.ts 底部模型钮 +
// 模型菜单行 + #131 组头消费）。数据层 = 生成产物 ./providerIcons.ts（@lobehub/icons-static-svg
// @1.107.0 mono 变体 path 提取，MIT License——LobeHub lobe-icons，AI/LLM 品牌图标集；生成命令
// npm run gen:provider-icons，产物提交入库随 esbuild 打包，零 CDN 零运行时拉取）。
// 本模块为手写面（生成文件勿手改——渲染逻辑与数据分离，升级仅重生成数据侧）。
// 人类修法定向（第二轮明示）：「和模型提供商实际匹配的图标，不是你自己绘制的 SVG」——
// 自绘 glyph 仅作兜底态中性符号（#141 后仅纯符号/空串态；可读字符走首字母 span）。
// R-65 注记：自 main.ts 迁出独立模块（#128 落位，主文件 3000 行阈值治理——settingsScreen/
// sessionsMenu/#113 拆分先例同族）。
// 【批 M2（TASK-075）】Issue #139/#140/#141/#142：双注册表消费 + 多级解析链 + 首字母兜底 +
// provider\0model 解析缓存 + data-provider-icon 调试属性 + 尺寸口径单源。

import { MODEL_BRAND_WORDS, PROVIDER_ALIASES, PROVIDER_ICONS, type ProviderIconPath } from "./providerIcons";
import { svgIcon } from "../render/messages";

/** Issue #128：兜底态中性符号 glyph——芯片（模型/硬件中性抽象，非品牌专属；自绘）。16 视框
 *  stroke currentColor 族（#47/#88 视觉语言：随 VS Code 主题前景色自适应；正方芯体 + 四侧
 *  引脚，Lucide cpu 几何基准 2/3 缩放同族口径）。Issue #141 后消费面收窄：仅「provider 空串/
 *  纯符号无可读字符」态（可读字符走 .provider-icon-letter 首字母 span）。 */
const PROVIDER_FALLBACK_ICON_D =
  "M5.5 5.5h5v5h-5zM7 5.5V3.5M9 5.5V3.5M7 10.5v2M9 10.5v2M5.5 7h-2M5.5 9h-2M10.5 7h2M10.5 9h2";

/** Issue #142：品牌图标尺寸口径单源（底部钮/菜单行/组头三消费位同一字面——研发定夺留痕：
 *  13 = #128 既有品牌视口渲染尺寸沿用（三消费位自 #128/#131 落地即同为 13，本批收敛为
 *  单一常量声明而非改值；首字母兜底 CSS 侧同档见 .provider-icon-letter）。 */
const PROVIDER_ICON_SIZE = 13;

/** Issue #141：解析缓存上限（spec 定值 4096；满即全清重建——简单可判，防长会话无界增长）。
 *  P-18 口径：测试侧独立锚字面量，不 import 本常量作判据。 */
const PROVIDER_ICON_CACHE_MAX = 4096;

/** Issue #140：聚合 provider 特判集（正文唯一明示 openrouter；ref 第二段 = 上游 provider
 *  先试品牌。vercel-ai-gateway 等其余聚合形态维持现状精确表命中——另立项，本批不扩）。 */
const AGGREGATOR_PROVIDERS: ReadonlySet<string> = new Set(["openrouter"]);

/** Issue #141：解析结果数据描述符（缓存对象 = path/字母数据，非 DOM 节点——节点不可复用
 *  append；kind 三态 = 品牌 glyph / 首字母 / 中性符号）。key = Issue #142 调试属性值
 *  （命中 = glyph 源注册表键；兜底 = provider 字面）。 */
export type ProviderIconResolution =
  | { kind: "glyph"; key: string; paths: ReadonlyArray<ProviderIconPath> }
  | { kind: "letter"; key: string; letter: string }
  | { kind: "neutral"; key: string };

/** Issue #141：解析缓存（键 = provider\0model——spec 字面口径；上限 4096 全清重建）。 */
const providerIconCache = new Map<string, ProviderIconResolution>();

/** Issue #141：缓存规模读取面（单测判据锚——重复解析零增长/上限清零路径断言用）。 */
export function providerIconCacheSize(): number {
  return providerIconCache.size;
}

/** Issue #139：规范化（小写 + 删非字母数字——spec 字面口径；别名词/品牌词表已为规范化形）。 */
function normalizeIconKey(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Issue #140：ref 首段分隔位（/ 或 : ——正文「兼容 前缀: model 冒号形态」；-1 = 无分隔符）。 */
function refSeparatorIndex(ref: string): number {
  const slash = ref.indexOf("/");
  const colon = ref.indexOf(":");
  if (slash === -1) return colon;
  if (colon === -1) return slash;
  return Math.min(slash, colon);
}

/** Issue #128：自 model ref 串（piBridge 拼接 `${provider}/${id}`）提取 provider 段——协议
 *  零改动（model_info 不携带独立 provider 字段，展示侧派生；菜单行数据同源 ModelSummary
 *  .provider）；无分隔符（自定义 ref 形态）→ 整串即 provider（走兜底路径）。Issue #140：
 *  分隔位扩展兼容冒号形态（`前缀: model`——聚合特判双形态数据面覆盖）。 */
export function providerFromModelRef(model: string): string {
  const sep = refSeparatorIndex(model);
  return sep > 0 ? model.slice(0, sep) : model;
}

/** Issue #140：聚合 ref 上游段（model 部分首段——"anthropic/claude-x" / "anthropic:claude-x"
 *  → "anthropic"；无分隔符 → null 不杜撰）。 */
function upstreamProviderSegment(model: string): string | null {
  const sep = refSeparatorIndex(model);
  return sep > 0 ? model.slice(0, sep) : null;
}

/** provider 级命中（Issue #140 四级）：精确表 → 别名子串（表迭代序 = 生成产物序，确定可判）。 */
function providerLevelHit(provider: string): ProviderIconResolution | null {
  const exact = PROVIDER_ICONS[provider];
  if (exact !== undefined) return { kind: "glyph", key: provider, paths: exact };
  const normalized = normalizeIconKey(provider);
  if (normalized.length > 0) {
    for (const [alias, target] of Object.entries(PROVIDER_ALIASES)) {
      if (normalized.includes(alias)) {
        const paths = PROVIDER_ICONS[target];
        if (paths !== undefined) return { kind: "glyph", key: target, paths };
      }
    }
  }
  return null;
}

/** 模型名级命中（Issue #140 三级）：品牌词子串（表迭代序 = 生成产物序，确定可判）。 */
function modelWordHit(model: string): ProviderIconResolution | null {
  const normalized = normalizeIconKey(model);
  if (normalized.length === 0) return null;
  for (const [word, target] of Object.entries(MODEL_BRAND_WORDS)) {
    if (normalized.includes(word)) {
      const paths = PROVIDER_ICONS[target];
      if (paths !== undefined) return { kind: "glyph", key: target, paths };
    }
  }
  return null;
}

/** Issue #141：兜底三态——可读字符 → provider 首字母大写（Unicode 字母/数字逐位扫描，CJK
 *  原样呈现）；空串/纯符号 → 中性芯片 glyph（自绘符号降驻该态——研发定夺留痕：不退役，
 *  纯符号/空串仍需非空槽位承载，#128「槽位恒在零布局跳变」口径保持）。 */
function fallbackResolution(provider: string): ProviderIconResolution {
  const first = [...provider].find((ch) => /\p{L}|\p{N}/u.test(ch));
  if (first !== undefined) return { kind: "letter", key: provider, letter: first.toUpperCase() };
  return { kind: "neutral", key: provider };
}

/** Issue #140：多级解析链（正文权威序，五级）——① synthetic 专属 glyph（注册表键字面比对，
 *  先于模型名级防 synthetic 前缀模型的品牌词误挂）→ ② 聚合 provider 特判（openrouter：
 *  ref 第二段上游 provider 先试品牌，兼容冒号形态）→ ③ 模型名级注册表 → ④ provider 级
 *  注册表（精确 → 别名子串）→ ⑤ 兜底（首字母/中性符号）。model 缺省（组头消费面）→
 *  ②③ 跳过直落 ④⑤。 */
function computeProviderIconResolution(provider: string, model?: string): ProviderIconResolution {
  // ① synthetic 专属 glyph（Issue #140 一级链——注册表补 slug 落地面）
  if (provider === "synthetic") {
    const paths = PROVIDER_ICONS.synthetic;
    if (paths !== undefined) return { kind: "glyph", key: "synthetic", paths };
  }
  // ② 聚合 provider 特判：上游 provider 段先试品牌（openrouter/anthropic/claude-x → anthropic）
  if (model !== undefined && model.length > 0 && AGGREGATOR_PROVIDERS.has(provider)) {
    const upstream = upstreamProviderSegment(model);
    if (upstream !== null) {
      const hit = providerLevelHit(upstream);
      if (hit !== null) return hit;
    }
  }
  // ③ 模型名级注册表（模型名含品牌词命中）
  if (model !== undefined && model.length > 0) {
    const hit = modelWordHit(model);
    if (hit !== null) return hit;
  }
  // ④ provider 级注册表（精确 → 别名子串）
  const providerHit = providerLevelHit(provider);
  if (providerHit !== null) return providerHit;
  // ⑤ 兜底：首字母 → 中性符号
  return fallbackResolution(provider);
}

/** Issue #141：解析入口（缓存面）——provider\0model 键命中即取；未命中计算后入缓存
 *  （上限 4096 全清重建）。缓存对象 = 数据描述符（DOM 节点每次重建——append 复用不合法）。 */
export function resolveProviderIcon(provider: string, model?: string): ProviderIconResolution {
  const cacheKey = `${provider}\0${model ?? ""}`;
  const cached = providerIconCache.get(cacheKey);
  if (cached !== undefined) return cached;
  const resolution = computeProviderIconResolution(provider, model);
  if (providerIconCache.size >= PROVIDER_ICON_CACHE_MAX) providerIconCache.clear();
  providerIconCache.set(cacheKey, resolution);
  return resolution;
}

/** 解析结果 → 渲染节点（每次新建——#141 缓存数据面/DOM 面分离口径）。
 *  glyph = 24 视框 fill=currentColor 多 path（mono 适配随明暗主题变色，与 #88 单色范式同构；
 *  多 path 分层 glyph 如 azure 保留源 fill-opacity）；letter = .provider-icon-letter span
 *  （#141 首字母兜底）；neutral = 自绘芯片 glyph（16 视框 stroke 族）。装饰面（aria-hidden
 *  由容器 span 承载——#123 口径）。Issue #142：根节点补 data-provider-icon="${key}"
 *  调试定位属性（key = 命中注册表键或 provider 兜底字面——DOM 可达性/测试锚面）。 */
function buildProviderIconNode(resolution: ProviderIconResolution): Element {
  if (resolution.kind === "letter") {
    const span = document.createElement("span");
    span.className = "provider-icon-letter";
    span.textContent = resolution.letter;
    span.setAttribute("data-provider-icon", resolution.key);
    return span;
  }
  if (resolution.kind === "neutral") {
    const svg = svgIcon(PROVIDER_FALLBACK_ICON_D);
    svg.setAttribute("data-provider-icon", resolution.key);
    return svg;
  }
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", String(PROVIDER_ICON_SIZE));
  svg.setAttribute("height", String(PROVIDER_ICON_SIZE));
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.setAttribute("fill", "currentColor");
  svg.setAttribute("data-provider-icon", resolution.key);
  for (const p of resolution.paths) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", p.d);
    if (p.fillOpacity !== undefined) path.setAttribute("fill-opacity", String(p.fillOpacity));
    svg.appendChild(path);
  }
  return svg;
}

/** Issue #128/#140：provider 品牌图标节点（双参形态——provider + 模型名两数据面：
 *  ModelSummary 干净 provider/id 字段与 model_info 拼接 ref 串均覆盖）。命中注册表 →
 *  品牌 mono glyph；未命中 → #141 兜底（首字母 span / 纯符号中性芯片）。 */
export function providerIconNode(provider: string, model?: string): Element {
  return buildProviderIconNode(resolveProviderIcon(provider, model));
}

/** Issue #140：model_info 拼接 ref 串消费面（`${provider}/${id}` 或 `前缀: model` 冒号形态
 *  ——分隔位单源 refSeparatorIndex）——底部模型钮入口；双数据面与菜单行 providerIconNode
 *  (provider, id) 同链共源。 */
export function providerIconNodeFromRef(ref: string): Element {
  const sep = refSeparatorIndex(ref);
  return sep > 0 ? providerIconNode(ref.slice(0, sep), ref.slice(sep + 1)) : providerIconNode(ref);
}
