// Issue #73 头部入口收敛单测（TASK-046；#73 正文 = 权威规格，方案 A 经人类确认）：
//   ① #btn-history 退役——DOM 删除 + webview/main.ts 引用同步移除（:40 getElementById /
//     :1150 点击监听双点零命中）；QuickPick 通道保留零语义改动（sdysyhj.showHistory 命令 +
//     open_history 协议成员 + chatPanel case 路由 + hostActions QuickPick 四面源码锚）；
//   ② ＋/⚙ SVG 化——16 视框内联 SVG、stroke=currentColor、13×13 渲染（＋十字加号线条圆端点 /
//     ⚙ Lucide settings 齿形：外齿 path + 内孔 circle）、aria-hidden/focusable 图标口径；
//   ③ 头部按钮 CSS 归位——.header-actions button 图标钮规格（28×28 命中区、grid 居中、
//     --sd-radius-sm、hover --sd-hover-fill、--sd-transition-fast 交互族过渡、字符钮
//     font-size/padding 字面退役）；
//   ④ emoji 字面零命中（头部承载面：＋/⚙/🕘 三字符全清——Issue #47 视觉契约向头部覆盖）。
// 挂载口径：ChatPanel.getHtml 真实模板（resolveWebviewView 提取）→ jsdom body → 动态 import
// webview/main.ts（input-area.test.ts 同链路；头部钮在宿主模板写域——与 #btn-stop 的
// webview 手术创建写域互补）。零 emoji 扫描面限 .header-actions 挂载 DOM 与 chatPanel
// 模板源（测试自身注释不属被测源，无自命中）。
// P-10 变异自证红点锚定（/tmp 备份→变异→跑→还原，零仓库污染，留痕 docs/tasks/TASK-046）：
//   变异 1「历史钮复活」= chatPanel.ts 恢复 #btn-history 行 → ① 结构用例红（DOM 零存在断裂）；
//   变异 2「去 SVG 回字符」= #btn-new 内联回「＋」→ ② 规格用例红（SVG 节点缺失）+ ④ emoji 哨兵红。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";

// jsdom 环境内 URL 构造器按 document base 解析、Node fileURLToPath 品牌检查不兼容——对
// import.meta.url（file://）做字符串归一（先例 = test/unit/input-area.test.ts 同口径）。
function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");

/** 提取单条 CSS 规则块（选择器声明域 {...}；本文件断言面的选择器均单次出现）。 */
function cssRule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`${escaped}\\s*\\{[^}]*\\}`));
  return m ? m[0] : "";
}

// ---------- 挂载：真实 getHtml 模板 + 冻结入口源码直载（input-area 同链路） ----------

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-header-c-"));
let panel: ChatPanel | null = null;

beforeAll(async () => {
  const fakeWebview = {
    cspSource: "https://test.vscode-cdn.net",
    asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
    options: {},
    html: "",
    postMessage: (): Promise<boolean> => Promise.resolve(true),
    onDidReceiveMessage: (): { dispose(): void } => ({ dispose(): void {} }),
  };
  // 桩桥仅供给构造面（onAny 事件转发注册）；本测试不路由宿主侧操作，零子进程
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

  (window as unknown as Record<string, unknown>).requestAnimationFrame = (cb: (t: number) => void) =>
    setTimeout(() => cb(Date.now()), 0);
  (window as unknown as Record<string, unknown>).acquireVsCodeApi = () => ({
    postMessage: (): void => {},
    getState: (): undefined => undefined,
    setState: (): void => {},
  });

  await import("../../webview/main");
});

afterAll(() => {
  panel?.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

// ---------- ① #btn-history 退役 ----------

describe("Issue #73 ① #btn-history 退役（双点零命中；QuickPick 通道四面锚零改动）", () => {
  it("DOM 零存在 + 头部三钮（会话/新建/设置，序 = 会话 → 新建 → 设置；【#86 重锚】两钮 → 三钮：会话钮入首位的头部全局导航区）", () => {
    expect(document.getElementById("btn-history")).toBeNull();
    const buttons = [...document.querySelectorAll(".header-actions button")];
    expect(buttons.map((b) => b.id)).toEqual(["btn-new", "btn-settings"]); // 【批 P13/#208 重锚】三钮 → 两钮：☰ #btn-sessions 随入口迁会话名称触发器退役（头部 = 名称触发器 + ✚ + ⚙）
  });

  it("webview/main.ts 引用同步移除：getElementById/点击监听双点零命中（无死引用悬空面）", () => {
    expect(read("webview/main.ts")).not.toContain("btn-history");
    expect(read("webview/main.ts")).not.toContain("historyBtn");
  });

  it("QuickPick 通道保留零改动：命令 + 协议成员 + 路由 + QuickPick 实现四面源码锚", () => {
    // 命令通道（命令面板 sdysyhj.showHistory 唯一入口）
    expect(read("package.json")).toContain("sdysyhj.showHistory");
    // 协议成员（WebviewToHost open_history 零改动；【批 P8 重锚】#201 成员扩字段 sessionId 后单行形态转多行——正则容空白锚，语义零变化）
    expect(read("src/panel/messages.ts")).toMatch(/kind: "open_history";\s+sessionId\?: string;/);
    // 宿主路由（chatPanel case 分支原样）
    expect(read("src/panel/chatPanel.ts")).toContain('case "open_history":');
    // QuickPick 实现（hostActions 原样）
    expect(read("src/panel/hostActions.ts")).toContain("showQuickPick");
  });
});

// ---------- ② ＋/⚙ SVG 化 ----------

describe("Issue #73 ② ＋/⚙ SVG 化（16 视框 + 13×13 渲染 + currentColor 描边）", () => {
  it("＋ 新建会话：十字加号线条（双段圆端点）+ 16 视框 + 13×13 + 图标口径（aria-hidden/focusable）", () => {
    const svg = document.getElementById("btn-new")!.querySelector("svg")!;
    expect(svg.getAttribute("viewBox")).toBe("0 0 16 16");
    expect(svg.getAttribute("width")).toBe("13");
    expect(svg.getAttribute("height")).toBe("13");
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.getAttribute("focusable")).toBe("false");
    const p = svg.querySelector("path")!;
    expect(p.getAttribute("d")).toBe("M8 3v10M3 8h10"); // 十字双段（竖 + 横）
    expect(p.getAttribute("stroke")).toBe("currentColor");
    expect(p.getAttribute("stroke-width")).toBe("1.4");
    expect(p.getAttribute("stroke-linecap")).toBe("round"); // 线条圆端点（Issue #73 字面）
    expect(p.getAttribute("fill")).toBe("none");
  });

  it("⚙ 设置：Lucide settings 齿形（外齿 path + 内孔 circle）+ 同规格（16 视框/13×13/currentColor）", () => {
    const svg = document.getElementById("btn-settings")!.querySelector("svg")!;
    expect(svg.getAttribute("viewBox")).toBe("0 0 16 16");
    expect(svg.getAttribute("width")).toBe("13");
    expect(svg.getAttribute("height")).toBe("13");
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.getAttribute("focusable")).toBe("false");
    // Lucide 齿形结构：单外齿 path（settings 齿轮廓）+ 单内孔 circle
    expect(svg.querySelectorAll("path").length).toBe(1);
    const gear = svg.querySelector("path")!;
    expect(gear.getAttribute("stroke")).toBe("currentColor");
    expect(gear.getAttribute("fill")).toBe("none");
    expect(gear.getAttribute("stroke-linejoin")).toBe("round");
    expect((gear.getAttribute("d") ?? "").startsWith("M")).toBe(true); // 齿轮廓非空
    const hole = svg.querySelector("circle")!;
    expect(hole.getAttribute("stroke")).toBe("currentColor");
    expect(hole.getAttribute("fill")).toBe("none");
    expect(hole.getAttribute("cx")).toBe("8");
    expect(hole.getAttribute("cy")).toBe("8");
  });

  it("双钮 aria-label 承载语义（图标无文字 → 读屏语义面；title 保留悬浮提示）", () => {
    expect(document.getElementById("btn-new")!.getAttribute("aria-label")).toBe("新建会话");
    expect(document.getElementById("btn-settings")!.getAttribute("aria-label")).toBe("设置");
    expect(document.getElementById("btn-new")!.title).toBe("新建会话");
    expect(document.getElementById("btn-settings")!.title).toBe("设置");
  });
});

// ---------- ③ 头部按钮 CSS 归位（图标钮规格） ----------

describe("Issue #73 ③ 头部钮 CSS 图标钮规格（静态源断言；jsdom 无布局引擎，#D-10 口径）", () => {
  const css = read("webview/styles/styles.css");

  it("28×28 命中区 + grid 居中 + padding 0 + --sd-radius-sm（图标钮几何；【#119 重锚】选择器后代 → 子组合器收窄）", () => {
    const rule = cssRule(css, ".header-actions > button");
    expect(rule).toMatch(/width:\s*var\(--sd-ctl-h\)/); // 【批 M4/#161 重锚】28px 字面 → 字号派生档 --sd-ctl-h（round(13px × 2.15) = 28px 零漂移）
    expect(rule).toMatch(/height:\s*var\(--sd-ctl-h\)/);
    expect(rule).toMatch(/display:\s*grid/);
    expect(rule).toMatch(/place-items:\s*center/);
    expect(rule).toMatch(/padding:\s*0/);
    expect(rule).toMatch(/border-radius:\s*var\(--sd-radius-sm\)/);
  });

  it("字符钮字面退役：font-size 零挂载（去字符渲染基座；token 消费面随 SVG 化收缩）", () => {
    const rule = cssRule(css, ".header-actions > button");
    expect(rule).not.toMatch(/font-size/);
    // 字符钮 padding 字面（var(--sd-space-xs) 6px）退役 → 图标钮几何 padding:0
    expect(rule).not.toMatch(/padding:\s*var\(/);
  });

  it("hover --sd-hover-fill + 按压/焦点梯度 + 交互族过渡（#68/#71 同源，零新增语义；【#119 重锚】hover 面子组合器化——合并块成员零变动）", () => {
    expect(cssRule(css, ".header-actions > button:hover")).toMatch(/background:\s*var\(--sd-hover-fill\)/);
    expect(css).toMatch(
      /\.header-actions button:active,\s*\n\.att-chip:active,[\s\S]*?\.settings-segment:active\s*\{[^}]*background:\s*var\(--sd-pressed-fill\)/,
    );
    expect(css).toMatch(
      // 【#100/U-09 重锚】focus-visible 合并块尾选择器随清单扩容收口改锚（.settings-segment
      // → .error-dismiss；语义不减：合并块单块单声明域不变，新 8 面全部在断言域内）
      /\.header-actions button:focus-visible,\s*\n\.model-selector:focus-visible,[\s\S]*?\.error-dismiss:focus-visible\s*\{[^}]*background:\s*var\(--sd-focus-fill\)/,
    );
    expect(css).toMatch(
      // 【批 M4/#157 重锚】交互族过渡合并块迁入 no-preference 正向包裹（reduce 块退役）。
      /@media \(prefers-reduced-motion: no-preference\) \{\s*\n\s*\.header-actions button,\s*\n\s*\.att-chip,[\s\S]*?transition:\s*background-color var\(--sd-transition-fast\), color var\(--sd-transition-fast\)/,
    );
  });
});

// ---------- ④ emoji 字面零命中（头部承载面） ----------

describe("Issue #73 ④ emoji 字面清零（头部承载面；Issue #47 视觉契约向头部覆盖）", () => {
  it("挂载 DOM：.header-actions 零 ＋/⚙/🕘 字面（去字符钮文字残留）", () => {
    const actions = document.querySelector(".header-actions")!;
    expect(actions.textContent ?? "").not.toContain("＋");
    expect(actions.textContent ?? "").not.toContain("⚙");
    expect(actions.textContent ?? "").not.toContain("🕘");
  });

  it("宿主模板源：chatPanel.ts 头部钮零 emoji 字面（——模板写域扫描面；注释提及非承载面，扫描限头部钮模板段）", () => {
    // 扫描面限头部钮模板段（getHtml 内 header-actions 域）——文件头/注释区的 Issue 引用
    // 文字（如「⚙ 入口」注释）非 UI 承载面，不属 emoji 载体断言射程（先例 = messages-visual
    // summary 断言限容器段，不扫全文件）。
    const src = read("src/panel/chatPanel.ts");
    const headerSegment = src.slice(src.indexOf('class="header-actions"'), src.indexOf('class="header-row"', src.indexOf('class="header-actions"')));
    expect(headerSegment).not.toContain("🕘");
    expect(headerSegment).not.toContain("＋");
    expect(headerSegment).not.toContain("⚙");
  });
});
