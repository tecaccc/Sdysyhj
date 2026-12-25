// Issue #128（批 J 人类反馈②）：provider 品牌图标视图层（渲染/派生面——main.ts 底部模型钮 +
// 模型菜单行消费）。数据层 = 生成产物 ./providerIcons.ts（@lobehub/icons-static-svg@1.107.0
// mono 变体 path 提取，MIT License——LobeHub lobe-icons，AI/LLM 品牌图标集；生成命令
// npm run gen:provider-icons，产物提交入库随 esbuild 打包，零 CDN 零运行时拉取）。
// 本模块为手写面（生成文件勿手改——渲染逻辑与数据分离，升级仅重生成数据侧）。
// 人类修法定向（第二轮明示）：「和模型提供商实际匹配的图标，不是你自己绘制的 SVG」——
// 自绘 glyph 仅作未知品牌/自定义 provider 通用兜底（芯片中性抽象，非品牌专属）。
// R-65 注记：自 main.ts 迁出独立模块（#128 落位，主文件 3000 行阈值治理——settingsScreen/
// sessionsMenu/#113 拆分先例同族）。

import { PROVIDER_ICONS } from "./providerIcons";
import { svgIcon } from "../render/messages";

/** Issue #128：未知品牌/自定义 provider 通用回退 glyph——芯片（模型/硬件中性抽象，非品牌
 *  专属；自绘）。16 视框 stroke currentColor 族（#47/#88 视觉语言：随 VS Code 主题前景色
 *  自适应；正方芯体 + 四侧引脚，Lucide cpu 几何基准 2/3 缩放同族口径）。 */
const PROVIDER_FALLBACK_ICON_D =
  "M5.5 5.5h5v5h-5zM7 5.5V3.5M9 5.5V3.5M7 10.5v2M9 10.5v2M5.5 7h-2M5.5 9h-2M10.5 7h2M10.5 9h2";

/** Issue #128：provider 品牌图标节点。命中 PROVIDER_ICONS → @lobehub mono glyph（24 视框
 *  fill=currentColor 多 path——mono 适配随明暗主题变色，与 #88 TOOL_ICONS 单色 currentColor
 *  范式同构；多 path 分层 glyph 如 azure 保留源 fill-opacity）；未命中（未收录 KnownProvider：
 *  ant-ling/radius/typesafe/baseten/opencode ±go 及自定义 ProviderId / ref 缺失）→ 通用芯片
 *  glyph 兜底（svgIcon 16 视框 stroke 族）。装饰面（aria-hidden 由容器 span 承载）。 */
export function providerIconNode(provider: string): SVGSVGElement {
  const paths = PROVIDER_ICONS[provider];
  if (paths === undefined) return svgIcon(PROVIDER_FALLBACK_ICON_D);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "13");
  svg.setAttribute("height", "13");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.setAttribute("fill", "currentColor");
  for (const p of paths) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", p.d);
    if (p.fillOpacity !== undefined) path.setAttribute("fill-opacity", String(p.fillOpacity));
    svg.appendChild(path);
  }
  return svg;
}

/** Issue #128：自 model ref 串（piBridge 拼接 `${provider}/${id}`）提取 provider 段——协议
 *  零改动（model_info 不携带独立 provider 字段，展示侧派生；菜单行数据同源 ModelSummary
 *  .provider）；无分隔符（自定义 ref 形态）→ 整串即 provider（走兜底路径）。 */
export function providerFromModelRef(model: string): string {
  const slash = model.indexOf("/");
  return slash > 0 ? model.slice(0, slash) : model;
}
