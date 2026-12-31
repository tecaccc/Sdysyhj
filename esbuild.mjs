// esbuild 打包：宿主（dist/extension.js，cjs，external vscode + pi 运行时包）
// 与 webview（media/main.js，iife，含 marked/dompurify/highlight.js；CSS 同名输出 media/main.css）。
// TASK-011 批次 A 项（2026-11-27 人类还原指令）：React 新 UI 面板构建入口整体拆除
// （jsx/NODE_ENV define/minify 链随之退役），回归宿主 + 经典面板双入口（v0.1.6 时代形态）。

import { build, context } from "esbuild";
import { mkdirSync, readFileSync, writeFileSync } from "fs";

const watch = process.argv.includes("--watch");

// 【批 N / R-68 拆分处置（TASK-084）】styles.css 域模块族构建期拼接（最小改动形态留痕）：
// · 源 = webview/styles/ 域模块 12 件（按本注释节边界切分——token 基础/消息面板/输入框面/…；
//   【批 P12 增项（TASK-104/#207）】11 → 12：新增 scrollbars.css 跨切模块（全站滚动条药丸+
//   转录悬停显形——12 面滚动条规则单驻；拼接尾位定夺 = 跨切全局收尾层，归因任务单 §2），
//   拼接序 = STYLE_MODULES 数组单源（与 test/unit/webview-split-guard.test.ts R-68 锚定序一致）；
// · 产物 = webview/styles/styles.css 生成物：拼接产物与拆分前原文件逐字节等价（守恒断言 =
//   split-guard 测试「生成物 == 模块拼接」+ 构建输出 media/main.css 等价性 diff 自证）。
// · 形态抉择：本管线 CSS 经 esbuild JS 副作用导入入包（非单文件直拷贝），@import 链虽可行
//   但 ~40 份既有单测直接读 webview/styles/styles.css 断言内容——构建期 concat 为零消费面
//   重锚的最小改动方案（HTML 多 link 需动 CSP/nonce 面更大，弃）。
// · 纪律：styles.css 为生成物禁手改（改模块后重跑 npm run build）；watch 模式注记——esbuild
//   只跟踪 import 图内文件（styles.css），模块文件不在图内，watch 中改模块需重跑 build
//   （split-guard「生成物新鲜度」断言对陈旧生成物判红兜底）。
const STYLE_MODULES = [
  "webview/styles/tokens.css",
  "webview/styles/messages.css",
  "webview/styles/composer.css",
  "webview/styles/composerInteractions.css",
  "webview/styles/syntaxTheme.css",
  "webview/styles/toolcardsTyped.css",
  "webview/styles/headerMenus.css",
  "webview/styles/shellPassthrough.css",
  "webview/styles/settingsScreen.css",
  "webview/styles/visualPolish.css",
  "webview/styles/inputFace.css",
  "webview/styles/scrollbars.css",
];
function concatStyleModules() {
  writeFileSync("webview/styles/styles.css", STYLE_MODULES.map((p) => readFileSync(p, "utf8")).join(""));
}

mkdirSync("dist", { recursive: true });
mkdirSync("media", { recursive: true });
concatStyleModules();

const extensionOptions = {
  entryPoints: ["src/extension.ts"],
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node18",
  // vscode 由宿主提供；pi 运行时包只作 spawn 目标与路径解析，不打入 bundle
  external: ["vscode", "@earendil-works/pi-coding-agent"],
  outfile: "dist/extension.js",
  sourcemap: true,
  logLevel: "info",
};

const webviewOptions = {
  entryPoints: ["webview/main.ts"],
  bundle: true,
  platform: "browser",
  format: "iife",
  target: "es2020",
  outfile: "media/main.js",
  // Issue #151（批 M3b）：KaTeX 样式随包入库（katex.min.css —— 离线纪律保持，零 CDN）；
  // 渲染面 output:"mathml" 不消费 webfont——字体资产以 empty loader 剧除（url() 引用置空，
  // 零字体文件入库、vsix 零膨胀；MathML 原生渲染走系统数学字体）。
  loader: {
    ".woff": "empty",
    ".woff2": "empty",
    ".ttf": "empty",
  },
  sourcemap: true,
  logLevel: "info",
};

if (watch) {
  const a = await context(extensionOptions);
  const b = await context(webviewOptions);
  await a.watch();
  await b.watch();
  console.log("watching…");
} else {
  await build(extensionOptions);
  await build(webviewOptions);
}
