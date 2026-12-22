// Issue #105（BUG 修复）布局链守卫：#86 单列回归引入的 flex 滚动链断裂——#chat-main 成为
// 列轴 flex 项后缺 min-height:0（min-height:auto = 内容最小高度，#messages 的 intrinsic 贡献
// = 全部历史消息固有高度），旧会话长历史撑开主列、超出 #app-shell 的 100vh 后底部被
// overflow:hidden 裁切，#input-area 出视口（新会话正常/旧会话必现）。
// 修复 = #chat-main 补 min-height:0（与既有 min-width:0 对称成对——双轴收缩守卫）。
// 判据锚定（R-40 口径，hidden-guard 同族）：守卫被删/回退 auto 即本断言红。
// jsdom 布局限注记（#D-10 口径）：jsdom 无布局引擎，测不出真实裁切像素——本文件双防线：
//   ① 静态源锚（剥注释匹配规则本体——hidden-guard 同口径）；
//   ② 真实模板挂载级 computed 声明锚（getHtml 模板 + 真实 styles.css 注入 + 300 段长历史），
//     验证裁切链三件套声明在实际元素上生效（min-height auto→0px 即红）。
// 真机视口内输入区可见性 = 真机/浏览器 MANUAL 项（任务单留痕），非本门禁可见面。
// 注：styles.css 该规则位于「零裸色值」扫描段内（messages-toolcards/toolcards-batchC 的
// /#[0-9a-fA-F]{3,8}\b/ 会对 3 位十六进制样 issue 号误伤）——styles.css 侧注释 issue 号
// 不带井号书写（该规避本身已在 styles.css 守卫注释中留痕）。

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

// ---------- ① 静态源锚（守卫规则本体——删除/回退即红） ----------

describe("Issue #105 ① 布局链守卫静态锚（#chat-main 双轴收缩 + 裁切链三件套）", () => {
  it("#chat-main 双轴收缩守卫齐备：min-width:0（行布局横向遗留）+ min-height:0（列回归列轴——守卫本体，缺失即红）", () => {
    const rule = cssRule("#chat-main");
    expect(rule, "#chat-main 规则应在位").not.toBe("");
    expect(rule).toMatch(/flex:\s*1/);
    expect(rule).toMatch(/min-width:\s*0/);
    expect(rule).toMatch(/min-height:\s*0/); // 守卫本体（#86 列回归断裂面——删除即本行红）
    expect(rule).toMatch(/display:\s*flex/);
    expect(rule).toMatch(/flex-direction:\s*column/);
  });

  it("#app-shell 裁切面三件套：列布局 + 100vh 视口 + overflow:hidden（裁切根因面在位——守卫防的对象）", () => {
    const rule = cssRule("#app-shell");
    expect(rule, "#app-shell 规则应在位").not.toBe("");
    expect(rule).toMatch(/display:\s*flex/);
    expect(rule).toMatch(/flex-direction:\s*column/);
    expect(rule).toMatch(/height:\s*100vh/);
    expect(rule).toMatch(/overflow:\s*hidden/);
  });

  it("#messages 内部滚动面：flex:1 + overflow-y:auto（长历史在消息区内滚，非撑开主列）", () => {
    const rule = cssRule("#messages");
    expect(rule, "#messages 规则应在位").not.toBe("");
    expect(rule).toMatch(/flex:\s*1/);
    expect(rule).toMatch(/overflow-y:\s*auto/);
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

describe("Issue #105 ② 长内容 DOM 高度约束锚（真实模板 + 真实 CSS 挂载；#D-10 注记：声明锚非像素锚）", () => {
  it("长历史挂载下守卫在位：#chat-main min-height=0px（auto 即红）+ #app-shell 100vh 裁切 + #messages 内滚 + #input-area 在壳内", () => {
    // 期望值推导（测试侧字面量，P-18 口径——判据与被测实现解耦）：
    //   min-height:0 → "0px"（修复前 jsdom 实测 "auto"——本断言即修复判据面）；
    //   height:100vh → "768px"（jsdom 默认视口高 768px 的 vh 解析值）。
    const chatMain = document.getElementById("chat-main") as HTMLElement;
    const appShell = document.getElementById("app-shell") as HTMLElement;
    const messages = document.getElementById("messages") as HTMLElement;
    expect(getComputedStyle(chatMain).getPropertyValue("min-height")).toBe("0px");
    expect(getComputedStyle(appShell).getPropertyValue("height")).toBe("768px");
    expect(getComputedStyle(appShell).getPropertyValue("overflow")).toBe("hidden");
    expect(getComputedStyle(messages).getPropertyValue("overflow-y")).toBe("auto");
    expect(getComputedStyle(messages).getPropertyValue("flex-grow")).toBe("1");
    // 输入区（被裁对象）在 #chat-main 壳内且长历史本体在位（非空转）
    const inputArea = document.getElementById("input-area") as HTMLElement;
    expect(chatMain.contains(inputArea)).toBe(true);
    expect((document.getElementById("messages-col") as HTMLElement).children.length).toBeGreaterThanOrEqual(300);
  });
});
