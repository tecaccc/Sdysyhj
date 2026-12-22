// Issue #105（BUG 修复）布局链守卫 + Issue #103（统一滚动容器，批 G2）滚动链形态锚：
// · #105 守卫面兼容性（保留断言）——#86 单列回归引入的 flex 滚动链断裂（#chat-main 缺
//   min-height:0 → 旧会话长历史撑开主列、超出 100vh 被 overflow:hidden 裁切、输入区
//   出视口）经 Issue 105 修复为双轴收缩守卫；Issue 103 统一滚动容器形态下守卫保持
//   （兼容裁决：#chat-main 恒 100vh、长内容自然溢出走 #app-shell 滚动收纳；删除守卫非
//   新形态必需，保留 = 防中间形态回归，见任务单裁决注记）。
// · #103 新形态锚——#app-shell 唯一滚动容器（overflow-y:auto + scrollbar-gutter:stable，
//   100vh 保持）；#messages 内层滚动退役（flex:1/overflow-y:auto 双退、内容自然高度）；
//   输入区入流末位（border-top 随流，非壳内固定段）；两列同处唯一滚动容器内容流
//   （有效宽恒等与居中基准一致）；#settings-screen 路由页内层滚动同步退役。
// 判据锚定（R-40 口径，hidden-guard 同族）：守卫/新形态规则被删或回退即红。
// jsdom 布局限注记（#D-10 口径）：jsdom 无布局引擎，测不出真实裁切/滚动像素——本文件双防线：
//   ① 静态源锚（剥注释匹配规则本体——hidden-guard 同口径）；
//   ② 真实模板挂载级 computed 声明锚（getHtml 模板 + 真实 styles.css 注入 + 300 段长历史），
//     验证滚动链声明在实际元素上生效（scrollbar-gutter 不在 jsdom computed 支持面 → 由①静态锚承载）。
// 真机滚动条贯穿全高/输入区可见性 = 真机/浏览器 MANUAL 项（任务单留痕），非本门禁可见面。
// 注：styles.css 该规则区位于「零裸色值」扫描段内（messages-toolcards/toolcards-batchC 的
// /#[0-9a-fA-F]{3,8}\b/ 会对 3 位十六进制样 issue 号误伤）——styles.css 侧注释 issue 号
// 不带井号书写（该规避本身已在 styles.css 守卫注释中留痕）。
// P-10 变异自证红点锚定（/tmp 备份→变异→定向跑→还原，逐轮 sha256 核证，留痕
//   docs/tasks/TASK-063-batchG2-final.md §5）：
//   变异 A「回退统一滚动」= #app-shell 回 overflow:hidden + #messages 复活 flex:1/
//   overflow-y:auto → Issue 103 新形态锚全红（唯一容器/退役锚/兼容锚）；
//   变异 B「去守卫」= #chat-main 去 min-height:0 → #105 守卫锚红（兼容面）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";

const css = fs.readFileSync(path.join(__dirname, "../../webview/styles/styles.css"), "utf8");
/** 剥注释（判据面 = 规则本体；注释中的字面量引用不计——hidden-guard 同口径） */
const cssRules = css.replace(/\/\*[\s\S]*?\*\//g, "");

/** 提取单条规则块（剥注释后匹配；本文件断言面的选择器均单次出现） */
function cssRule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = cssRules.match(new RegExp(`${escaped}\\s*\\{[^}]*\\}`));
  return m ? m[0] : "";
}

// ---------- ① 静态源锚（规则本体——删除/回退即红） ----------

describe("Issue #105/#103 ① 滚动链静态锚（#chat-main 守卫保持 + #app-shell 唯一滚动容器 + #messages/#settings-screen 退役）", () => {
  it("#chat-main 双轴收缩守卫齐备（Issue 105 兼容面）：min-width:0（行布局横向遗留）+ min-height:0（列回归列轴——守卫本体，删除即红）", () => {
    const rule = cssRule("#chat-main");
    expect(rule, "#chat-main 规则应在位").not.toBe("");
    expect(rule).toMatch(/flex:\s*1/);
    expect(rule).toMatch(/min-width:\s*0/);
    expect(rule).toMatch(/min-height:\s*0/); // 守卫本体（Issue 105 面——Issue 103 新形态下保留，兼容裁决锚）
    expect(rule).toMatch(/display:\s*flex/);
    expect(rule).toMatch(/flex-direction:\s*column/);
  });

  it("#app-shell 统一滚动容器三件套 + gutter：列布局 + 100vh 视口 + overflow-y:auto（唯一滚动容器）+ scrollbar-gutter:stable（Issue 103 新形态）", () => {
    const rule = cssRule("#app-shell");
    expect(rule, "#app-shell 规则应在位").not.toBe("");
    expect(rule).toMatch(/display:\s*flex/);
    expect(rule).toMatch(/flex-direction:\s*column/);
    expect(rule).toMatch(/height:\s*100vh/);
    expect(rule).toMatch(/overflow-y:\s*auto/);
    expect(rule).toMatch(/scrollbar-gutter:\s*stable/); // 常驻滚动条空间（两列有效宽恒等 + 零宽度跳变）
    expect(rule).not.toMatch(/overflow:\s*hidden/); // 旧裁切面退役（回退即红）
  });

  it("#messages 内层滚动退役（Issue 103）：flex:1 与 overflow-y:auto 双退 + padding 保持（内容自然高度入壳层滚动流）", () => {
    const rule = cssRule("#messages");
    expect(rule, "#messages 规则应在位").not.toBe("");
    expect(rule).toMatch(/padding:\s*var\(--sd-gap\)/);
    expect(rule).not.toMatch(/flex:\s*1/); // 退役锄（复活即红——内层滚动回退面）
    expect(rule).not.toMatch(/overflow-y:\s*auto/); // 退役锄（复活即红）
  });

  it("#input-area 入流末元素（Issue 103）：border-top 随流分隔线保持 + 非壳内固定段（零 fixed/sticky/absolute 定位）", () => {
    const rule = cssRule("#input-area");
    expect(rule, "#input-area 规则应在位").not.toBe("");
    expect(rule).toMatch(/border-top:\s*1px solid var\(--sd-border\)/);
    expect(rule).not.toMatch(/position:\s*(fixed|sticky|absolute)/); // 入流锄（定位复活即红）
  });

  it("#settings-screen 路由页内层滚动退役（Issue 103）：flex:1/min-height:0/overflow-y:auto 三退——壳层唯一滚动容器收敛到路由页", () => {
    const rule = cssRule("#settings-screen");
    expect(rule, "#settings-screen 规则应在位").not.toBe("");
    expect(rule).not.toMatch(/flex:\s*1/);
    expect(rule).not.toMatch(/min-height:\s*0/);
    expect(rule).not.toMatch(/overflow-y:\s*auto/); // 第二条布局滚动条退役锄（复活即红）
  });
});

// ---------- ② 长内容挂载级 computed 声明锚（jsdom 布局限注记 #D-10 口径） ----------

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-layout-guard-"));
let panel: ChatPanel | null = null;

beforeAll(() => {
  const fakeWebview = {
    cspSource: "https://test.vscode-cdn.net",
    asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
    options: {},
    html: "",
    postMessage: (): Promise<boolean> => Promise.resolve(true),
    onDidReceiveMessage: (): { dispose(): void } => ({ dispose(): void {} }),
  };
  const bridge = { onAny: (): (() => void) => () => {} } as unknown as PiBridge;
  panel = new ChatPanel(
    { extensionUri: { fsPath: workDir, path: workDir } } as never,
    bridge,
    new MemoryLogger(),
    (): SdysyhjConfig => ({ ...DEFAULT_CONFIG }),
    workDir,
    false,
    undefined,
    () => null
  );
  panel.resolveWebviewView({ webview: fakeWebview } as never);

  const bodyHtml = fakeWebview.html
    .slice(fakeWebview.html.indexOf("<body"), fakeWebview.html.indexOf("</body>"))
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/^<body[^>]*>/, "");
  document.body.innerHTML = bodyHtml;
  // 真实 styles.css 注入（webview <link> 在 jsdom 不拉取——手动注 <style> 使声明级联生效）
  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  // 旧会话长历史本体（裁切链所防对象非空转）：300 段长消息入 #messages-col
  const col = document.getElementById("messages-col") as HTMLElement;
  const LONG = "旧会话历史锚文本段落（长内容裁切链回归用）。".repeat(20);
  for (let i = 0; i < 300; i++) {
    const row = document.createElement("div");
    row.className = "message";
    row.textContent = `#${i} ${LONG}`;
    col.appendChild(row);
  }
});

afterAll(() => {
  panel?.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

describe("Issue #105/#103 ② 长内容 DOM 滚动链锚（真实模板 + 真实 CSS 挂载；#D-10 注记：声明锚非像素锚）", () => {
  it("长历史挂载下新形态在位：#app-shell 唯一滚动容器（overflow-y=auto 非 hidden）+ #messages 内滚退役（overflow-y=visible、flex-grow=0）+ #chat-main 守卫（min-height=0px）+ 输入区入流", () => {
    // 期望值推导（测试侧字面量，P-18 口径——判据与被测实现解耦）：
    //   min-height:0 → "0px"（Issue 105 修复锚——auto 即红）；
    //   height:100vh → "768px"（jsdom 默认视口高 768px 的 vh 解析值）；
    //   overflow-y:auto → "auto"（Issue 103 唯一滚动容器锚）；
    //   #messages overflow-y 默认 "visible" + flex-grow 默认 "0"（内层滚动/flex 退役锚）。
    const chatMain = document.getElementById("chat-main") as HTMLElement;
    const appShell = document.getElementById("app-shell") as HTMLElement;
    const messages = document.getElementById("messages") as HTMLElement;
    expect(getComputedStyle(chatMain).getPropertyValue("min-height")).toBe("0px");
    expect(getComputedStyle(appShell).getPropertyValue("height")).toBe("768px");
    expect(getComputedStyle(appShell).getPropertyValue("overflow-y")).toBe("auto");
    expect(getComputedStyle(appShell).getPropertyValue("overflow")).not.toBe("hidden");
    expect(getComputedStyle(messages).getPropertyValue("overflow-y")).toBe("visible");
    expect(getComputedStyle(messages).getPropertyValue("flex-grow")).toBe("0");
    // 两 col 同处 #app-shell 唯一滚动容器内容流（DOM 结构锚——有效宽恒等的结构前提）
    const messagesCol = document.getElementById("messages-col") as HTMLElement;
    const inputCol = document.getElementById("input-col") as HTMLElement;
    expect(appShell.contains(messagesCol)).toBe(true);
    expect(appShell.contains(inputCol)).toBe(true);
    // 唯一滚动容器锚：#app-shell 至两 col 链上无中间滚动容器（#chat-main 声明锚）；输入区（流末元素）在壳内
    expect(getComputedStyle(chatMain).getPropertyValue("overflow-y")).toBe("visible");
    const inputArea = document.getElementById("input-area") as HTMLElement;
    expect(chatMain.contains(inputArea)).toBe(true);
    expect(messagesCol.children.length).toBeGreaterThanOrEqual(300); // 长历史本体在位（非空转）
  });
});
