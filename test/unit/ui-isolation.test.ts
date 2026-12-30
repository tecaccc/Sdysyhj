// TASK-011 批次 A 项结构门禁（2026-11-27 人类还原指令「还原聊天界面为我们自己编写的版本，
// 去掉外部引入的框架」）：还原后单面板注册结构断言 + 经典面板冻结面 + 框架移除残留扫描。
// 历史：本文件原为 TASK-009 切换批次（19588eb）双轨注册断言（chatView = 新 UI、
// chatViewClassic = 经典回退）；A 项还原后断言反转回 v0.1.6 时代单面板形态：
//   ① package.json 结构断言（单视图 chatView；chatViewClassic/openChatClassic 清零；
//      既有 9 命令 + 5 配置零变更）；
//   ② esbuild.mjs 双入口断言（宿主 + media/main.js；chat.js 入口清零）；
//   ③ 经典面板 chatPanel.ts 冻结面（viewType sdysyhj.chatView / retainContextWhenHidden /
//      CSP meta 模板——A 项口径：CSP 不降级，模板逐字冻结）；
//   ④ 激活接线断言（extension.ts：ChatPanel 唯一面板；新 UI provider 接线清零）；
//   ⑤ 框架移除残留扫描（src/**、webview/**、esbuild.mjs 零 @assistant-ui / webview/ui 引用）。

import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../..", import.meta.url));
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");

const pkg = JSON.parse(read("package.json")) as {
  main: string;
  activationEvents: string[];
  contributes: {
    viewsContainers: { activitybar: Array<{ id: string; title: string; icon: string }> };
    views: Record<string, Array<{ type: string; id: string; name: string }>>;
    commands: Array<{ command: string; title: string; category?: string; icon?: string }>;
    configuration: { properties: Record<string, unknown> };
  };
};

/** 递归收集目录下源码文件（.ts/.tsx/.mjs/.js/.css）。 */
function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...sourceFiles(full));
    else if (/\.(ts|tsx|mjs|js|css)$/.test(entry.name)) out.push(full);
  }
  return out;
}

describe("① package.json 单面板结构断言（还原后契约面）", () => {
  it("views = [chatView \"Chat\"] 唯一视图；chatViewClassic 清零（A 项：双轨收敛单面板）", () => {
    expect(pkg.contributes.views.sdysyhj).toEqual([{ type: "webview", id: "sdysyhj.chatView", name: "Chat" }]);
    expect(pkg.contributes.viewsContainers.activitybar).toEqual([{ id: "sdysyhj", title: "Sdysyhj", icon: "media/icon.svg" }]);
    const raw = read("package.json");
    expect(raw).not.toContain("chatViewClassic");
    expect(raw).not.toContain("openChatClassic");
  });

  it("既有 9 项命令逐项零变更 + 批 M2 两命令合法新增（#136 cycleModel / #137 openModelsJson）；openChatClassic / openChatLab 清零（A 项移除回退入口）", () => {
    const frozen: Array<{ command: string; title: string; category?: string; icon?: string }> = [
      { command: "sdysyhj.openChat", title: "Open Chat", category: "Sdysyhj", icon: "$(comment-discussion)" },
      { command: "sdysyhj.newSession", title: "New Session", category: "Sdysyhj", icon: "$(add)" },
      { command: "sdysyhj.abort", title: "Abort", category: "Sdysyhj", icon: "$(debug-stop)" },
      { command: "sdysyhj.showHistory", title: "Show Session History", category: "Sdysyhj", icon: "$(history)" },
      { command: "sdysyhj.reportIssue", title: "Report Issue", category: "Sdysyhj" },
      { command: "sdysyhj.renameSession", title: "Rename Session", category: "Sdysyhj" },
      { command: "sdysyhj.switchModel", title: "Switch Model", category: "Sdysyhj" },
      { command: "sdysyhj.switchThinking", title: "Switch Thinking Level", category: "Sdysyhj" },
      { command: "sdysyhj.sendToPi", title: "发送到 Sdysyhj", category: "Sdysyhj" }, // 【批 P5（#197）】title 中文化 + Sdysyhj 品牌（id 保持不变——破坏性变更留人类裁决；命令基线合法演进归因）
      { command: "sdysyhj.cycleModel", title: "Cycle Model", category: "Sdysyhj" }, // 【批 M2（#136）】合法新增（同款先例：合法新增即基线更新+归因）
      { command: "sdysyhj.openModelsJson", title: "Open pi models.json", category: "Sdysyhj" }, // 【批 M2（#137）】合法新增
    ];
    expect(pkg.contributes.commands).toEqual(frozen);
  });

  it("11 项配置项基线（#58 B-⑨ pinnedModels / #102 rpcSessionOpTimeoutMs / #106 字号两键 / 批 M2 #138 defaultModel 合法新增后基线——同款先例：合法新增即基线更新+归因）；activationEvents = 单 viewType 惰性；「实验/Lab」命名清零", () => {
    expect(Object.keys(pkg.contributes.configuration.properties).sort()).toEqual(
      [
        "sdysyhj.caretBlinkSpeed", // 【批 M5 重锚（TASK-079）】11 → 16 项：输入面批五键合法新增（#168 光标两键 / #170 键位两键 / #172 ghost 开关）
        "sdysyhj.caretStyle", // 【批 M5 归因】#168 光标形态（contributes 声明面 + 设置屏外观行）
        "sdysyhj.chat.promptSuggestions", // 【批 M5 归因】#172 空态后续提示开关（默认关 = opt-in）
        "sdysyhj.defaultModel", // 【批 M2 重锚（#138）】10 → 11 项：新会话默认模型合法新增（contributes 声明面；空 = 不干预）
        "sdysyhj.fontSize", // 【Issue #106 重锚】8 → 10 项：字号两键合法新增（contributes 声明面）
        "sdysyhj.maxSessionProcesses", // 【批 P7 重锚（TASK-095 #200）】16 → 17 项：桥池实例上限合法新增（contributes 声明面 + config.ts 钳制 [1,16]；LRU 驱动缺省 3）
        "sdysyhj.monospaceFontSize", // 【Issue #106 归因】同上（批 G2 字体可配置）
        "sdysyhj.outputTailLines",
        "sdysyhj.pasteBadgeThreshold",
        "sdysyhj.pinnedModels",
        "sdysyhj.piPath",
        "sdysyhj.piRuntime",
        "sdysyhj.rpcSessionOpTimeoutMs",
        "sdysyhj.sendKeybinding", // 【批 M5 归因】#170 发送键位（右键菜单就地改键 + config 推送热更）
        "sdysyhj.sendMode",
        "sdysyhj.steerKeybinding", // 【批 M5 归因】#170 插话键位（auto = 跟随发送键位）
        "sdysyhj.thinkingDefault",
      ].sort()
    );
    expect(pkg.activationEvents).toEqual(["onView:sdysyhj.chatView"]);
    expect(pkg.main).toBe("./dist/extension.js");
    const raw = read("package.json");
    expect(raw).not.toContain("Lab");
    expect(raw).not.toContain("实验");
    expect(raw).not.toContain("chatLabView");
    expect(raw).not.toContain("openChatLab");
  });
});

describe("② esbuild.mjs 双入口断言（宿主 + main.js；React 构建链拆除）", () => {
  const esbuild = read("esbuild.mjs");

  it("宿主入口（src/extension.ts → dist/extension.js，node/cjs，external 冻结）", () => {
    expect(esbuild).toContain(`const extensionOptions = {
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
};`);
  });

  it("经典面板 webview 入口（webview/main.ts → media/main.js，browser/iife）原样【批 M3b 重锚：katex css 入包 + 字体 empty loader（Issue #151——output:mathml 渲染面零 webfont 消费；任务单 TASK-077 §1）】", () => {
    expect(esbuild).toContain(`const webviewOptions = {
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
};`);
  });

  it("React 新 UI 构建链清零：无 jsx automatic / NODE_ENV define / media/chat.js 入口", () => {
    expect(esbuild).not.toContain("media/chat.js");
    expect(esbuild).not.toContain("jsx:");
    expect(esbuild).not.toContain("process.env.NODE_ENV");
  });
});

describe("③ 经典面板 chatPanel.ts 冻结面（文本断言；行为冻结 = 回归全绿）", () => {
  const chatPanel = read("src/panel/chatPanel.ts");

  it("viewType = sdysyhj.chatView（A 项回迁：唯一聊天面板承载经典实现）", () => {
    expect(chatPanel).toContain(`public static readonly viewType = "sdysyhj.chatView";`);
  });

  it("retainContextWhenHidden: true 冻结（注册历史值不变）", () => {
    expect(chatPanel).toContain(`webviewOptions: { retainContextWhenHidden: true }`);
  });

  it("CSP meta 模板冻结值（A 项口径：CSP 不降级——default-src 'none' + script-src 仅 nonce + 无 unsafe-eval）", () => {
    expect(chatPanel).toContain(
      'content="default-src \'none\'; style-src ${cspSource} \'unsafe-inline\'; script-src \'nonce-${nonce}\'; img-src ${cspSource} https: data:;"'
    );
    expect(chatPanel).not.toContain("unsafe-eval");
  });
});

describe("④ 激活接线断言（extension.ts：ChatPanel 唯一面板，命令入口回经典对象）", () => {
  it("ChatPanel 构造 + 自注册；openChat/newSession/showHistory/sendToPi 均指向经典面板", () => {
    const extension = read("src/extension.ts");
    expect(extension).toContain("new ChatPanel(");
    expect(extension).toContain('vscode.commands.registerCommand("sdysyhj.openChat", () => panel.reveal())');
    expect(extension).toContain('vscode.commands.registerCommand("sdysyhj.newSession", async () => {\n      panel.reveal();');
    expect(extension).toContain('vscode.commands.registerCommand("sdysyhj.showHistory", async () => {\n      panel.reveal();\n      await panel.showHistory();');
    expect(extension).toContain('vscode.commands.registerCommand("sdysyhj.renameSession", () => panel.showRenameInput())');
    expect(extension).toContain('vscode.commands.registerCommand("sdysyhj.switchModel", () => panel.showModelPicker())');
    expect(extension).toContain('vscode.commands.registerCommand("sdysyhj.switchThinking", () => panel.showThinkingPicker())');
    expect(extension).toContain('vscode.commands.registerCommand("sdysyhj.sendToPi", (uri?: vscode.Uri) => panel.sendToPi(uri))');
  });

  it("新 UI 接线清零：无 ChatViewProvider 导入/注册；openChatClassic 命令清零；src/ui 目录不存在", () => {
    const extension = read("src/extension.ts");
    expect(extension).not.toContain("ChatViewProvider");
    expect(extension).not.toContain("chatViewProvider");
    expect(extension).not.toContain("openChatClassic");
    expect(extension).not.toContain("chatView.reveal()");
    expect(fs.existsSync(path.join(root, "src", "ui"))).toBe(false);
  });
});

describe("⑤ 框架移除残留扫描（产品面零 @assistant-ui / webview/ui 引用）", () => {
  it("src/**、webview/**、esbuild.mjs 源码零 @assistant-ui / webview/ui 引用；webview/ui 目录不存在", () => {
    const files = [...sourceFiles(path.join(root, "src")), ...sourceFiles(path.join(root, "webview")), path.join(root, "esbuild.mjs")];
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const source = fs.readFileSync(file, "utf8");
      expect(source.includes("@assistant-ui"), `${file} 残留 @assistant-ui 引用`).toBe(false);
      expect(source.includes("webview/ui"), `${file} 残留 webview/ui 引用`).toBe(false);
    }
    expect(fs.existsSync(path.join(root, "webview", "ui"))).toBe(false);
  });
});
