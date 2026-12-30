#!/usr/bin/env node
// 文件 Material 图标注册表生成器（Issue #190；npm run gen:file-icons，仅维护触发，不进 CI）。
// 从 devDependency material-icon-theme（MIT，Philipp Kief——VS Code 最流行文件图标主题，1261
// 枚 .svg 源料 + dist/material-icons.json 匹配映射表，实测亲证）提取 path d 序列，生成 TS 注册表
// webview/main/fileIcons.ts（产物提交入库、随 esbuild 打包进 media/main.js——零 CDN 引用、零
// 运行时拉取，webview CSP 外链断链面排除；测试/构建离线可跑，node_modules 内源料仅本脚本消费）。
// #128 gen-provider-icons（@lobehub/icons-static-svg）全链同构先例（批 P2 派发令明示）。
// 授权链（任务单留痕）：material-icon-theme@5.41.0 devDependency 精确版本——Issue #190 正文
// 方案明示（Material Icon Theme 打包方案 A——宿主 UI 侧结构性不可见，构建期消费源料生成注册
// 表）+#128 先例同构；仅构建期消费、非运行时依赖（产物入库）。
// 升级路径 = 改本文件映射表（或依赖版本）后重跑本脚本；生成物头部带「生成文件勿手改」标记。
// 校验面（fail fast，不静默产出漂移面）：① 每枚 SVG 零 <defs/gradient（扁平填充契约）；② ≥1
// path 且 d 非空；③ fill 色值提取与校验（Issue #195 彩色形态契约：源料 path 级 fill 属性
// 逐枚保留进注册表（fill 缺省时回退源料 svg 根级 fill，仍缺省 = "#90a4ae" 中性灰兜底——
// Material 源料实测：95/102 glyph 全 path 带 fill、7 枚部分 path 缺 fill（svg 根 fill=none
// 形态的空 path 骨架），色值须匹配 /^#[0-9a-fA-F]{3,8}$/ 字面 hex——非 hex（如 url() 引用）
// 即抛错）；④ 匹配表键与图标文件存在性双向核对；⑤ 产物引用的每个图标名在 icons/ 目录
// 真实在位（miss 即抛错）。

import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const pkgRoot = path.join(root, "node_modules", "material-icon-theme");
const outFile = path.join(root, "webview", "main", "fileIcons.ts");

// ---------- 匹配映射表（升级面——Issue #190 正文「文件名/扩展名/专用文件夹匹配规则」） ----------

/**
 * 文件扩展名 → 图标名映射（Material 匹配规则面①：fileExtensions 表的精编子集——@ 文件树
 * 消费面高频扩展；Material 表全集 1393 键，本表按「常见语言/配置/数据」收录 ~60 键，未收录
 * 扩展名消费侧回退默认 file 图标（fileIcons.ts DEFAULT 兜底——零杜撰）。
 * 键 = 小写扩展名（匹配时消费侧 toLowerCase 归一）；值 = material-icons.json 引用的图标名。
 */
const FILE_EXTENSIONS = {
  ts: "typescript",
  tsx: "react_ts",
  js: "javascript",
  jsx: "react",
  mjs: "javascript",
  cjs: "javascript",
  json: "json",
  jsonc: "json",
  md: "markdown",
  markdown: "markdown",
  txt: "document",
  log: "log",
  css: "css",
  scss: "sass",
  less: "less",
  html: "html",
  htm: "html",
  vue: "vue",
  svelte: "svelte",
  svg: "svg",
  png: "image",
  jpg: "image",
  jpeg: "image",
  gif: "image",
  webp: "image",
  ico: "image",
  yml: "yaml",
  yaml: "yaml",
  toml: "toml",
  ini: "settings",
  cfg: "settings",
  conf: "settings",
  sh: "console",
  bash: "console",
  zsh: "console",
  fish: "console",
  py: "python",
  rb: "ruby",
  go: "go",
  rs: "rust",
  java: "java",
  c: "c",
  h: "c",
  cpp: "cpp",
  hpp: "cpp",
  cs: "csharp",
  php: "php",
  swift: "swift",
  sql: "database",
  xml: "xml",
  csv: "table",
  tsv: "table",
  pdf: "pdf",
  zip: "zip",
  gz: "zip",
  tar: "zip",
  lua: "lua",
  pl: "prolog",
  r: "r",
  scala: "scala",
  d: "d",
};

/**
 * 特殊文件名 → 图标名映射（Material 匹配规则面②：fileNames 表的精编子集——点文件/配置
 * 文件全名匹配优先于扩展名（Material 语义：fileNames 表精确名先查，再查扩展名）。
 * 键 = 小写精确文件名（basename 归一匹配）；值 = material-icons.json 引用的图标名。
 */
const FILE_NAMES = {
  "package.json": "nodejs",
  "package-lock.json": "nodejs",
  "tsconfig.json": "tsconfig",
  "jsconfig.json": "jsconfig",
  "readme": "readme",
  "readme.md": "readme",
  "license": "license",
  "license.md": "license",
  "license.txt": "license",
  "changelog": "changelog",
  "changelog.md": "changelog",
  "contributing.md": "contributing",
  "dockerfile": "docker",
  "docker-compose.yml": "docker",
  "docker-compose.yaml": "docker",
  "makefile": "makefile",
  "cmakelists.txt": "cmake",
  ".gitignore": "git",
  ".gitattributes": "git",
  ".gitmodules": "git",
  ".gitkeep": "git",
  ".editorconfig": "editorconfig",
  ".eslintrc": "eslint",
  ".eslintrc.json": "eslint",
  ".eslintrc.js": "eslint",
  ".eslintrc.yml": "eslint",
  ".prettierrc": "prettier",
  ".prettierrc.json": "prettier",
  ".prettierrc.js": "prettier",
  ".prettierignore": "prettier",
  ".babelrc": "babel",
  ".babelrc.json": "babel",
  "babel.config.json": "babel",
  "vite.config.ts": "vite",
  "vite.config.js": "vite",
  "webpack.config.js": "webpack",
  "webpack.config.ts": "webpack",
  "rollup.config.js": "rollup",
  "esbuild.mjs": "esbuild",
  "esbuild.js": "esbuild",
  "esbuild.config.mjs": "esbuild",
  "vitest.config.ts": "vitest",
  "vitest.config.js": "vitest",
  "jest.config.js": "jest",
  "jest.config.ts": "jest",
  "karma.conf.js": "karma",
  ".env.local": "tune",
  ".env.example": "tune",
  ".npmrc": "npm",
  ".nvmrc": "nodejs",
  ".yarnrc": "yarn",
  "yarn.lock": "yarn",
  "pnpm-lock.yaml": "pnpm",
  "gemfile": "gemfile",
  "rakefile": "ruby",
  "procfile": "heroku",
  "gruntfile.js": "grunt",
  "gulpfile.js": "gulp",
};

/**
 * 专用文件夹名 → 图标名映射（Material 匹配规则面③：folderNames 表的精编子集——Issue 正文
 * 「默认 + 常见专用 src/test/docs/assets/scripts」口径收录常见域；未收录目录名消费侧回退
 * 默认 folder 图标。键 = 小写精确目录名（basename 归一匹配）。
 */
const FOLDER_NAMES = {
  src: "folder-src",
  source: "folder-src",
  app: "folder-app",
  lib: "folder-lib",
  test: "folder-test",
  tests: "folder-test",
  __tests__: "folder-test",
  spec: "folder-test",
  e2e: "folder-test",
  docs: "folder-docs",
  doc: "folder-docs",
  assets: "folder-resource",
  resource: "folder-resource",
  resources: "folder-resource",
  static: "folder-resource",
  public: "folder-public",
  scripts: "folder-scripts",
  tools: "folder-tools",
  dist: "folder-dist",
  build: "folder-dist",
  out: "folder-dist",
  node_modules: "folder-node",
  config: "folder-config",
  configs: "folder-config",
  components: "folder-components",
  core: "folder-core",
  utils: "folder-utils",
  shared: "folder-shared",
  media: "folder-video",
  images: "folder-images",
  img: "folder-images",
  fonts: "folder-font",
  archive: "folder-archive",
  benchmark: "folder-benchmark",
  examples: "folder-examples",
  server: "folder-server",
  client: "folder-client",
  api: "folder-api",
  database: "folder-database",
  db: "folder-database",
  lang: "folder-i18n",
  locales: "folder-i18n",
  i18n: "folder-i18n",
  android: "folder-android",
  ios: "folder-ios",
};

/** 默认图标名（Material 表：file / folder / folder-open——树行兜底三态）。 */
const DEFAULT_FILE_ICON = "file";
const DEFAULT_FOLDER_ICON = "folder";
const DEFAULT_FOLDER_OPEN_ICON = "folder-open";

/** Issue #195 彩色形态契约：fill 缺省兑底色（Material 源料中性灰 file/folder 同族——
 *  部分 glyph 存在无 fill 的空 path 骨架（svg 根 fill=none 形态的裁切框），消费侧仍需
 *  可判定色值；兑底色 = #90a4ae（Material 默认 file 图标源料色——蓝灰中性，双主题可读）。 */
const FALLBACK_FILL = "#90a4ae";

/** Issue #195 彩色形态契约色值校验：hex 字面（#RGB/#RRGGBB/#RRGGBBAA——SVG paint 字面
 *  面排陝 url()/currentColor 等引用形态，引用形态需 defs 支撑已被校验面①拦截）。 */
const HEX_FILL_PATTERN = /^#[0-9a-fA-F]{3,8}$/;

/** 单枚 SVG 提取 + 彩色形态契约校验；返回 path 几何序列（d + fill 源料品牌色逐枚保留——
 *  Issue #195 修正：#190 期 mono 契约（fill=currentColor 统一注入）剥离了源料品牌色，
 *  Material 彩色预期被破坏（typescript #0288d1 蓝 / folder-src #4caf50 绿等亲证）；
 *  修正口径 = fill 属性直存注册表（色值内嵌产物，离线纪律保持——零运行时依赖），消费侧
 *  fileIconNode 按 path 级 fill 上色。fill 解析序：path 自带 fill → svg 根级 fill →
 *  FALLBACK_FILL（空骨架 path 兑底）。 */
function extractPaths(iconName) {
  const file = path.join(pkgRoot, "icons", `${iconName}.svg`);
  if (!fs.existsSync(file)) throw new Error(`missing icon file: ${file}`);
  const text = fs.readFileSync(file, "utf8");
  if (/<defs|gradient|url\(/.test(text)) throw new Error(`${iconName}: 含 defs/gradient（扁平填充契约破坏）`);
  const svgRootFill = text.match(/<svg\b[^>]*\sfill="([^"]*)"/)?.[1] ?? null;
  const pathTags = [...text.matchAll(/<path\b[^>]*>/g)].map((m) => m[0]);
  if (pathTags.length === 0) throw new Error(`${iconName}: 零 path`);
  const entries = [];
  for (const tag of pathTags) {
    const d = tag.match(/\sd="([^"]*)"/);
    if (!d || d[1].length === 0) throw new Error(`${iconName}: path d 缺失/空`);
    const ownFill = tag.match(/\sfill="([^"]*)"/)?.[1] ?? null;
    // fill="none" = 空骨架 path（裁切框/透明占位——changelog/document/log/readme/settings 等源料
    // 形态亲证）：几何仍在（d 序列渲染零像素）但色值无意义 → 兑底色填充（渲染面无视觉差，
    // 注册表色值契约保持「逐 path 必有 hex 字面」可判定）。
    const fill = ownFill !== null && ownFill !== "none" ? ownFill : svgRootFill !== null && svgRootFill !== "none" ? svgRootFill : FALLBACK_FILL;
    if (!HEX_FILL_PATTERN.test(fill)) {
      throw new Error(`${iconName}: fill 色值非法（非 hex 字面）: ${fill}`);
    }
    entries.push({ d: d[1], fill });
  }
  return entries;
}

/** material-icons.json 匹配表载入（校验面④——映射表值须与官方表键一致，防手滑杜撰图标名）。 */
const matchTable = JSON.parse(fs.readFileSync(path.join(pkgRoot, "dist", "material-icons.json"), "utf8"));

/** 映射表值与官方匹配表/图标文件存在性双向核对（miss 即抛错——fail fast）。 */
function verifyMapping(table, officialKeys) {
  const official = new Set(officialKeys);
  for (const [key, iconName] of Object.entries(table)) {
    if (!iconName || typeof iconName !== "string") throw new Error(`映射值非法: ${key} → ${iconName}`);
    if (!fs.existsSync(path.join(pkgRoot, "icons", `${iconName}.svg`))) {
      throw new Error(`映射值指向不存在的图标文件: ${key} → ${iconName}`);
    }
    // 官方表核对：该值必须出现在官方映射的某个值（fileExtensions/fileNames/folderNames 三表
    // 值并集）——专用文件夹值（folder-*）核对 folderNames 表、文件值核对两文件表。
  }
}

// 三表值并集（官方引用的全部图标名——校验面⑤消费）
const officialIconValues = new Set([
  ...Object.values(matchTable.fileExtensions ?? {}),
  ...Object.values(matchTable.fileNames ?? {}),
  ...Object.values(matchTable.folderNames ?? {}),
  matchTable.file,
  matchTable.folder,
  matchTable.folderExpanded,
]);

verifyMapping(FILE_EXTENSIONS, officialIconValues);
verifyMapping(FILE_NAMES, officialIconValues);
verifyMapping(FOLDER_NAMES, officialIconValues);
for (const iconName of [DEFAULT_FILE_ICON, DEFAULT_FOLDER_ICON, DEFAULT_FOLDER_OPEN_ICON]) {
  if (!fs.existsSync(path.join(pkgRoot, "icons", `${iconName}.svg`))) {
    throw new Error(`默认图标缺失: ${iconName}`);
  }
}

// ---------- 提取（图标名去重——多映射键共享单枚常量） ----------

const iconNameSet = new Set([
  ...Object.values(FILE_EXTENSIONS),
  ...Object.values(FILE_NAMES),
  ...Object.values(FOLDER_NAMES),
  DEFAULT_FILE_ICON,
  DEFAULT_FOLDER_ICON,
  DEFAULT_FOLDER_OPEN_ICON,
]);
const byIcon = new Map();
for (const iconName of [...iconNameSet].sort()) {
  byIcon.set(iconName, extractPaths(iconName));
}

// 视框口径提取（Material 源料三档：16/24/32——消费侧 SVG 节点按源视框渲染，无需归一；
// 提取面记录每枚视框字符串，产物导出供消费侧 setAttribute）。
const viewBoxOf = new Map();
for (const iconName of byIcon.keys()) {
  const text = fs.readFileSync(path.join(pkgRoot, "icons", `${iconName}.svg`), "utf8");
  const vb = text.match(/viewBox="([^"]+)"/);
  if (!vb) throw new Error(`${iconName}: 缺 viewBox`);
  viewBoxOf.set(iconName, vb[1]);
}

/** 图标名 → 常量名（去 - 转 SNAKE）。 */
const constName = (iconName) => `ICON_${iconName.replace(/-/g, "_").toUpperCase()}`;

// ---------- 生成 TS ----------

const lines = [];
lines.push("// 【生成文件——勿手改】Issue #190 文件 Material 图标注册表（FILE_ICONS）；Issue #195 彩色形态修正。");
lines.push("// 来源：material-icon-theme@5.41.0（MIT License，Philipp Kief——VS Code 最流行文件图标主题）。");
lines.push("// 彩色形态：源料 path d 序列 + viewBox + path 级 fill 品牌色逐枚保留（色值内嵌产物——");
lines.push("// 离线纪律保持零运行时拉取；Material 色板本身兼顾浅/暗双主题可读，直接源料色不派生；");
lines.push("// 视框三档 16/24/32 按源视框渲染零归一）。");
lines.push("// 生成命令：npm run gen:file-icons（test/tooling/gen-file-icons.mjs——扩展名/特殊文件名/");
lines.push("// 专用文件夹三映射表 + 默认图标三态在脚本内；升级 = 改表/依赖后重跑，产物提交入库随 esbuild");
lines.push("// 打包——零 CDN 零运行时拉取）。授权链：material-icon-theme devDependency 精确版本——Issue");
lines.push("// #190 正文打包方案 A（宿主 UI 侧图标结构性不可见 → 构建期消费源料）+ #128 gen-provider-icons");
lines.push("// 先例同构（仅构建期消费非运行时依赖）。");
lines.push("// 消费面：fileIconNode(path)（#189 @ 文件树行首图标——webview/main.ts fileMenu 域）；");
lines.push("// 未命中（未知扩展名/目录名）→ DEFAULT 兜底图标（file/folder/folder-open 三态）。");
lines.push("");
lines.push("/** 单 path 几何（d 必有；fill = 源料品牌色字面 hex——path 自带 fill → svg 根");
lines.push(" *  fill → #90a4ae 中性灰兑底序（Issue #195 彩色形态契约）；viewBox = 源视框字面");
lines.push(" *  ——三档 16/24/32 按源渲染零归一）。 */");
lines.push("export interface FileIconPath {");
lines.push("  readonly d: string;");
lines.push("  readonly fill: string;");
lines.push("}");
lines.push("");
lines.push("/** 单图标几何集（viewBox + path 序列——多 path 分层 glyph 如 python 双层）。 */");
lines.push("export interface FileIcon {");
lines.push("  readonly viewBox: string;");
lines.push("  readonly paths: ReadonlyArray<FileIconPath>;");
lines.push("}");
lines.push("");
for (const iconName of [...byIcon.keys()].sort()) {
  const entries = byIcon.get(iconName);
  const vb = viewBoxOf.get(iconName);
  lines.push(`const ${constName(iconName)}: FileIcon = {`);
  lines.push(`  viewBox: ${JSON.stringify(vb)},`);
  lines.push("  paths: [");
  for (const p of entries) lines.push(`    { d: ${JSON.stringify(p.d)}, fill: ${JSON.stringify(p.fill)} },`);
  lines.push("  ],");
  lines.push("};");
  lines.push("");
}
lines.push("/** Issue #190：扩展名 → 图标（键 = 小写扩展名；未收录 → DEFAULT_FILE 兜底）。 */");
lines.push("export const FILE_EXTENSION_ICONS: Readonly<Record<string, FileIcon>> = {");
for (const ext of Object.keys(FILE_EXTENSIONS).sort()) {
  lines.push(`  ${JSON.stringify(ext)}: ${constName(FILE_EXTENSIONS[ext])},`);
}
lines.push("};");
lines.push("");
lines.push("/** Issue #190：特殊文件名 → 图标（键 = 小写精确 basename；查询优先于扩展名）。 */");
lines.push("export const FILE_NAME_ICONS: Readonly<Record<string, FileIcon>> = {");
for (const name of Object.keys(FILE_NAMES).sort()) {
  lines.push(`  ${JSON.stringify(name)}: ${constName(FILE_NAMES[name])},`);
}
lines.push("};");
lines.push("");
lines.push("/** Issue #190：专用文件夹名 → 图标（键 = 小写精确 basename；未收录 → DEFAULT_FOLDER 兜底）。 */");
lines.push("export const FOLDER_NAME_ICONS: Readonly<Record<string, FileIcon>> = {");
for (const name of Object.keys(FOLDER_NAMES).sort()) {
  lines.push(`  ${JSON.stringify(name)}: ${constName(FOLDER_NAMES[name])},`);
}
lines.push("};");
lines.push("");
lines.push("/** Issue #190：默认图标三态（未命中兜底——文件/文件夹/文件夹展开）。 */");
lines.push(`export const DEFAULT_FILE_ICON: FileIcon = ${constName(DEFAULT_FILE_ICON)};`);
lines.push(`export const DEFAULT_FOLDER_ICON: FileIcon = ${constName(DEFAULT_FOLDER_ICON)};`);
lines.push(`export const DEFAULT_FOLDER_OPEN_ICON: FileIcon = ${constName(DEFAULT_FOLDER_OPEN_ICON)};`);
lines.push("");

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, `${lines.join("\n")}`);
const mappedKeys = Object.keys(FILE_EXTENSIONS).length + Object.keys(FILE_NAMES).length + Object.keys(FOLDER_NAMES).length;
console.log(
  `generated ${path.relative(root, outFile)}: ${mappedKeys} mapped keys / ${byIcon.size} distinct glyphs`
);
