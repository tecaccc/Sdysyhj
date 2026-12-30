// Issue #197（批 P5 人类反馈③）「Send to Pi」品牌残留+英文单测：command palette 域命令
// title 中文化 + Sdysyhj 品牌（package.json contributes.commands 声明面——非 webview i18n
// 域 #162，域边界断言在案）。
// 断言面（Issue #197 正文验收 1~4 全映射）：
//   ① sendToPi title = 「发送到 Sdysyhj」（中文 + Sdysyhj 品牌——package.json 结构化解析断言，
//      禁字面正则硬匹配易变文本——JSON 解析字段语义断言）；
//   ② id 兼容性口径留痕（id 保持 sdysyhj.sendToPi 不变——破坏性变更留人类裁决；注册面
//      extension.ts 零变化锚）；
//   ③ 其他命令 title 语言审计清单（10 命令现状 = 英文——统一中文化留后续批，任务单 §遗留
//      移交清单断言面：命令族恰 11 项 + 仅 sendToPi 中文化）；
//   ④ #162 webview i18n 域零牵连（webview 域命令 title 面零命中——域边界声明）。
// P-10 变异自证红点锚定（/tmp 备份→变异→定向跑→还原，结果留痕 docs/tasks/
//   TASK-092-batchP5-brandfix.md §2）：变异 1「title 回英文 Send to Pi」→ ①③ 红；
//   变异 2「id 改 sdysyhj.sendToSdysyhj」→ ② 红（注册面零变化锚 + menus 引用面零漂移）。

import * as fs from "fs";
import * as path from "path";
import { describe, expect, it } from "vitest";

function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");
/** 去注释可执行源（注释性提及不计——#76 退役注记含旧字面同口径）。 */
const execSource = (rel: string): string =>
  read(rel).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

interface CommandContribution {
  command: string;
  title: string;
  category?: string;
  icon?: string;
}

describe("Issue #197 ① sendToPi title 中文化 + Sdysyhj 品牌（command palette 域）", () => {
  it("①-1 title = 「发送到 Sdysyhj」（中文 + Sdysyhj 品牌；JSON 解析断言——非源码字面匹配）", () => {
    const pkg = JSON.parse(read("package.json")) as { contributes: { commands: CommandContribution[] } };
    const send = pkg.contributes.commands.find((c) => c.command === "sdysyhj.sendToPi");
    expect(send).toBeDefined();
    expect(send?.title).toBe("发送到 Sdysyhj"); // 中文 + Sdysyhj 品牌（pi 内部运行时不暴露）
    expect(send?.category).toBe("Sdysyhj");
  });

  it("①-2 旧 title 清零（英文 Send to Pi 品牌残留退役——contributes 域可执行面零命中）", () => {
    const raw = JSON.stringify(JSON.parse(read("package.json")));
    expect(raw).not.toContain("Send to Pi"); // 旧 title 零残留（结构化后全串断言）
  });
});

describe("Issue #197 ② id 兼容性口径（保持不变——破坏性变更留人类裁决）", () => {
  it("②-1 id = sdysyhj.sendToPi 零变化 + 注册面零变化（extension.ts 锚 + menus 引用零漂移）", () => {
    const pkg = JSON.parse(read("package.json")) as {
      contributes: { commands: CommandContribution[]; menus: Record<string, Array<{ command: string }>> };
    };
    expect(pkg.contributes.commands.some((c) => c.command === "sdysyhj.sendToPi")).toBe(true);
    expect(pkg.contributes.commands.some((c) => c.command === "sdysyhj.sendToSdysyhj")).toBe(false); // 未改 id
    // 注册面（extension.ts）：id 字面零变化（id 变更属破坏性——keybinding 绑定兼容，留人类裁决）
    const extension = execSource("src/extension.ts");
    expect(extension).toContain('vscode.commands.registerCommand("sdysyhj.sendToPi", (uri?: vscode.Uri) => panel.sendToPi(uri))');
    // menus 引用面：editor/context + explorer/context 两处引用 id 零漂移
    expect(pkg.contributes.menus["editor/context"].some((m) => m.command === "sdysyhj.sendToPi")).toBe(true);
    expect(pkg.contributes.menus["explorer/context"].some((m) => m.command === "sdysyhj.sendToPi")).toBe(true);
  });
});

describe("Issue #197 ③ 其他命令 title 语言审计（清单落测试——统一口径留后续批）", () => {
  it("③-1 命令族恰 11 项 + 仅 sendToPi 中文化（其余 10 项英文现状——统一中文化留后续批，任务单 §遗留清单）", () => {
    const pkg = JSON.parse(read("package.json")) as { contributes: { commands: CommandContribution[] } };
    const commands = pkg.contributes.commands;
    expect(commands).toHaveLength(11); // 命令族总量（ui-isolation ① 基线同锚）
    const chinese = commands.filter((c) => /[\u4e00-\u9fff]/.test(c.title));
    expect(chinese.map((c) => c.command)).toEqual(["sdysyhj.sendToPi"]); // 恰 sendToPi 中文化（范围收敛断言）
    // 审计清单现状（英文 10 项——本批不扩：openChat/newSession/abort/showHistory/reportIssue/
    // renameSession/switchModel/switchThinking/cycleModel/openModelsJson）
    const englishIds = commands.filter((c) => !/[\u4e00-\u9fff]/.test(c.title)).map((c) => c.command);
    expect(englishIds).toEqual([
      "sdysyhj.openChat",
      "sdysyhj.newSession",
      "sdysyhj.abort",
      "sdysyhj.showHistory",
      "sdysyhj.reportIssue",
      "sdysyhj.renameSession",
      "sdysyhj.switchModel",
      "sdysyhj.switchThinking",
      "sdysyhj.cycleModel",
      "sdysyhj.openModelsJson",
    ]);
  });
});

describe("Issue #197 ④ #162 webview i18n 域零牵连（域边界声明断言）", () => {
  it("④-1 webview 域命令 title 面零命中（command title = package.json contributes 声明面——非 webview i18n 域）", () => {
    // webview 源面零 sendToPi 命令 title 声明（i18n 字典域零牵连——#162 域边界）
    const webviewMain = execSource("webview/main.ts");
    expect(webviewMain).not.toMatch(/Send to Pi/); // webview 域零英文品牌残留
    expect(webviewMain).not.toContain('command: "sdysyhj.sendToPi"'); // webview 零命令注册（宿主域专属）
  });
});
