// 粘贴路由分类（Issue #171，批 M5）：四路优先级 = 图片 > 路径列表 > 长文（#53）> 文本。
// 纯逻辑模块（main.ts 粘贴监听薄层消费；判定与副作用分离——P-18 同口径）。
//   · 图片：剪贴板 items 含 image/* 文件项（kind=file）；DataTransferItemList 形态
//     防御（jsdom 无构造器——length/indexed access/getAsFile 三面判型）；
//   · 路径列表：多行（≥2 行有效行）且全部行以 /、./、../ 或盘符（X:\ / X:/）开头
//     ——逐行转 @file chip；任一非法行 → 整体回退文本（「非法行回退纯文本」，
//     研发定夺留痕：混合行集拆半（chip+文本）时序不可判，整体回退确定性优先）；
//     单行路径不劫持（保持文本语义——正文验收口径）；
//   · 长文：行数 > 阈值（0 = 关闭——#53 既有语义）；文本兜底零劫持。
// 图片+文本混合剪贴板行为：图片优先（正文定义留痕）——图片项即走附件通道，
// 文本不插入（用户意图以附件为先；展开后可另行粘贴文本）。

/** 路径形态行判定（posix 绝对 / 相对 ./ ../ / win 盘符；空行非法）。 */
export function isPathLikeLine(line: string): boolean {
  const t = line.trim();
  if (t.length === 0) return false;
  return t.startsWith("/") || t.startsWith("./") || t.startsWith("../") || /^[A-Za-z]:[\\/]/.test(t);
}

export type PasteRouteDecision =
  | { kind: "image"; file: File }
  | { kind: "pathList"; paths: string[] }
  | { kind: "longText"; text: string; lines: number }
  | { kind: "text" };

/** 剪贴板图片项提取（DataTransferItemList 防御判型；首个 image/* 文件项）。 */
function firstImageFile(items: unknown): File | null {
  if (items === null || items === undefined || typeof (items as { length?: unknown }).length !== "number") return null;
  const list = items as { length: number; [i: number]: { kind?: unknown; type?: unknown; getAsFile?: unknown } };
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    if (!item || item.kind !== "file" || typeof item.type !== "string" || !item.type.startsWith("image/")) continue;
    const file = typeof item.getAsFile === "function" ? (item.getAsFile as () => File | null)() : null;
    if (file !== null && file !== undefined) return file;
  }
  return null;
}

/** 尾部空行剥除（终端复制常带尾 \n——有效行集判定的容错面）。 */
function effectiveLines(text: string): string[] {
  const lines = text.split("\n");
  while (lines.length > 0 && lines[lines.length - 1]!.trim() === "") lines.pop();
  return lines;
}

/**
 * 四路分类（粘贴监听单点调用）：clipboardData 为事件原生载荷（getData/items 两消费面）；
 * longTextThreshold = #53 阈值（0 = 关闭）。
 */
export function classifyPaste(
  clipboardData: { getData?: unknown; items?: unknown } | null | undefined,
  text: string,
  longTextThreshold: number
): PasteRouteDecision {
  const image = firstImageFile(clipboardData?.items);
  if (image !== null) return { kind: "image", file: image };
  const lines = effectiveLines(text);
  if (lines.length >= 2 && lines.every((line) => isPathLikeLine(line))) {
    return { kind: "pathList", paths: lines.map((line) => line.trim()) };
  }
  if (longTextThreshold > 0 && lines.length > longTextThreshold) {
    return { kind: "longText", text, lines: lines.length };
  }
  return { kind: "text" };
}
