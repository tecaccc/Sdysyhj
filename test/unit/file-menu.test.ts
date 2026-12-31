// Issue #76 @ 文件选择照搬单测（TASK-050）+ Issue #189（批 P2）@ 文件树化三面：
// #189 新增断言面（⑦ 树形化 + ⑧ 键盘树协议 + ⑨ 图标消费）见文末 describe；既有 ①~⑥
// 组断言面随树形化重锚（②-1/②-3 渐进过滤形态——归因注记逐条在测试内）。
// Issue #76 原五组断言面：
//   ① 状态机/触发（extractMentionWord 判别 + shell 抑制 + 1000ms 防抖 + 首帧拉取恰一次）；
//   ② 渐进过滤（mentionWord 实时本地重算 + subsequence 评分文件名优先）；
//   ③ 分组（打开/工作区首帧分组置顶 + 去重）；
//   ④ 目录语义（尾 / 列子项 + ./ 根语义 + 选中续浏览不闭合）；
//   ⑤ 拖拽投放（input-shell drop 目标：dragover 高亮 + drop 路径提取 → insert_file_ref 上报 →
//     宿主解析 file_ref(source:"drop") → att-chip 去重复用；jsdom DataTransfer stub）。
//   ⑥ 协议改造（WebviewToHost file_list_request + HostToWebview file_list 恰两条新成员源码锚 +
//     insert_file_ref 兼容收编 + QuickPick showFilePicker 退役负锚）。
// 挂载口径：merge-send-stop / input-area 同链路（ChatPanel.getHtml 真实模板 → jsdom →
//   冻结入口直载，不经 esbuild 子进程；测试文件隔离 = 每文件全新模块图）；P-18 判据解耦全
//   字面锚；#D-10 jsdom 无布局引擎 → 壳锚几何为静态源断言。
// P-10 变异自证红点锚定（/tmp 备份→变异→跑→还原，零仓库污染，留痕 docs/tasks/TASK-050 §7）：
//   变异 1「回 QuickPick」= main.ts 恢复 post({kind:"insert_file_ref"})（去 path）→ ① 触发例红；
//   变异 2「渐进过滤回宿主」= main.ts 每帧发 file_list_request → ② 拉取恰一次例红；
//   变异 3「分组倒置」= buildGroupNodes pushGroup 顺序对调 → ③ 分组序例红。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as vscodeStub from "../helpers/vscode-stub";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";

// jsdom 环境内 URL 构造器按 document base 解析、Node fileURLToPath 品牌检查不兼容——对
// import.meta.url（file://）做字符串归一（先例 = input-area / merge-send-stop 同口径）。
function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");
/** 去注释可执行源（注释性提及不计——input-area 同口径；#76 退役注记含旧字面）。 */
const execSource = (rel: string): string =>
  read(rel).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-file-menu-"));
/** webview → 宿主协议消息（acquireVsCodeApi stub 捕获）。 */
const sent: unknown[] = [];
let panel: ChatPanel | null = null;

/** 宿主 → webview 消息（生产 postMessage 通道同构）。 */
function hostMessage(data: unknown): void {
  window.dispatchEvent(new MessageEvent("message", { data: structuredClone(data) }));
}

/** file_list 消息注入（双组载荷；渐进过滤/分组/目录语义的本地数据源）。 */
function pushFileList(open: string[], workspace: string[]): void {
  hostMessage({ kind: "file_list", open, workspace });
}

beforeAll(async () => {
  const fakeWebview = {
    cspSource: "https://test.vscode-cdn.net",
    asWebviewUri: (u: { path: string }) => ({ toString: () => `vscode-webview-resource://test${u.path}` }),
    options: {},
    html: "",
    postMessage: (): Promise<boolean> => Promise.resolve(true),
    onDidReceiveMessage: (): { dispose(): void } => ({ dispose(): void {} }),
  };
  // 工作区根注入（file_list 供给/拖拽解析宿主面的基）——prod-repro-child 同口径
  (vscodeStub.workspace as { workspaceFolders?: Array<{ uri: { fsPath: string } }> }).workspaceFolders = [
    { uri: { fsPath: workDir } },
  ];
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
    postMessage: (m: unknown): void => {
      sent.push(structuredClone(m));
    },
    getState: (): undefined => undefined,
    setState: (): void => {},
  });
  await import("../../webview/main");
});

afterAll(() => {
  panel?.dispose();
  fs.rmSync(workDir, { recursive: true, force: true });
});

// ---------- DOM 引用与驱动 ----------

const inputEl = (): HTMLTextAreaElement => document.getElementById("input") as HTMLTextAreaElement;
const fileMenuEl = (): HTMLElement => document.getElementById("file-menu") as HTMLElement;
const inputShellEl = (): HTMLElement => document.getElementById("input-shell") as HTMLElement;

/** 类型至光标尾（jsdom setSelectionRange 驱动 mentionWord 提取——input 事件同链路）。 */
function typeTo(text: string, cursor = text.length): void {
  inputEl().value = text;
  inputEl().setSelectionRange(cursor, cursor);
  inputEl().dispatchEvent(new Event("input", { bubbles: true }));
}

/** 菜单项路径序列（按钮 cmd-item 逐项 title = 路径；分组标签不计）。 */
function menuItemPaths(): string[] {
  return [...fileMenuEl().querySelectorAll("button.cmd-item")].map((b) => b.getAttribute("title") ?? "");
}

/** 分组标签序列（.model-group-label 既有类复用面）。 */
function menuGroupLabels(): string[] {
  return [...fileMenuEl().querySelectorAll(".model-group-label")].map((g) => g.textContent ?? "");
}

/** 键盘事件派发。 */
function pressKey(key: string): void {
  inputEl().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
}

/** webview → 宿主 file_list_request 计数（首帧全量一次拉取判据）。 */
const fileListRequests = (): number =>
  sent.filter((m) => (m as { kind?: string }).kind === "file_list_request").length;

/** 标准工作区集（渐进过滤/分组/目录语义共用数据面）。 */
const OPEN = ["src/main.ts", "docs/guide.md"];
const WORKSPACE = [
  "README.md",
  "package.json",
  "src/main.ts",
  "src/panel/chatPanel.ts",
  "src/web/fileMenu.ts",
  "test/unit/fileMenu.test.ts",
  "webview/main.ts",
];

// ---------- ① 状态机/触发（extractMentionWord + shell 抑制 + 首帧拉取恰一次） ----------

describe("Issue #76 ① 触发与状态机（@ 前字符行首/空白判别保留 + 首帧拉取恰一次）", () => {
  it("①-1 触发既有判别：@ 前为行首/空白触发弹层；非空白前缀（邮箱中段）不弹", () => {
    sent.length = 0;
    typeTo("@");
    pushFileList(OPEN, WORKSPACE);
    expect(fileMenuEl().hidden).toBe(false);
    expect(fileListRequests()).toBe(1); // 首帧全量一次拉取（@ 字符首次出现）
    // 非空白前缀：邮箱中段 @ 不弹
    typeTo("user@");
    expect(fileMenuEl().hidden).toBe(true);
    // 空白前缀恢复触发
    typeTo("看 @");
    expect(fileMenuEl().hidden).toBe(false);
  });

  it("①-2 首帧拉取恰一次（渐进过滤本地承担）：token 续打/重开零重发（会话内单次）", () => {
    // ①-1 已完成首帧拉取（fileListRequested 会话内单次）；本例断续打/闭合重开零重发
    sent.length = 0;
    typeTo("@ma");
    pushFileList(OPEN, WORKSPACE);
    typeTo("@main");
    expect(fileListRequests()).toBe(0); // 渐进过滤零宿主往返
    // token 闭合后重开：不重发（会话内恰一次）
    typeTo("@main.ts 已选中 再来 ");
    typeTo("@re");
    expect(fileListRequests()).toBe(0);
  });

  it("①-3 C-⑩ shell 模式抑制：! 前缀在位 @ 不弹（@ 属命令语法——既有自主裁决口径维持）", () => {
    sent.length = 0;
    typeTo("!ls @");
    expect(fileMenuEl().hidden).toBe(true);
    expect(fileListRequests()).toBe(0);
    // 退出 shell 模式（删 !）→ 触发恢复
    typeTo("ls @");
    expect(fileMenuEl().hidden).toBe(false);
  });

  it("①-4 键盘导航（CommandMenuState 复用）：↑/↓ 环绕移动高亮 + Esc 关闭不发送", () => {
    sent.length = 0;
    typeTo("@");
    pushFileList(OPEN, WORKSPACE);
    const before = fileMenuEl().querySelector(".cmd-item-active")?.getAttribute("title");
    pressKey("ArrowDown");
    const after = fileMenuEl().querySelector(".cmd-item-active")?.getAttribute("title");
    expect(after).not.toBe(before);
    pressKey("Escape");
    expect(fileMenuEl().hidden).toBe(true);
    expect(sent.filter((m) => (m as { kind?: string }).kind === "prompt")).toHaveLength(0);
    // 重开恢复（Esc 关闭可再触发）
    typeTo("@r");
    expect(fileMenuEl().hidden).toBe(false);
  });

  it("①-5 选中插入：@token 整段替换 + 光标归位尾后 + 行内引用单载体（Enter 与 mousedown 双通道）", () => {
    sent.length = 0;
    typeTo("帮我看 @ma");
    pushFileList(OPEN, WORKSPACE);
    pressKey("Enter");
    expect(inputEl().value).toBe("帮我看 @src/main.ts ");
    expect(inputEl().selectionStart).toBe(inputEl().value.length); // 光标归位（token 尾后）
    expect(fileMenuEl().hidden).toBe(true); // 选中后关闭（cmd-menu ③④ 同构）
    // 【#93/U-02 重锚归因】原断言锚定「att-chip 联动（chip 同步加）」——该行为本体即
    // chipPrefix 同串双载缺陷（选中后 prompt 中该路径两份）；Issue #93 裁决方向 a：行内
    // 引用单载体，选中不再加 chip（粘贴展开先例同构；裁决注记 docs/tasks/
    // TASK-054-batchA-behavior.md §1）。重锚断言语义不减：行内终态在位 + 零 chip。
    expect([...document.querySelectorAll(".att-chip")]).toHaveLength(0);
    // 再次选中同文件：零 chip 维持（【#93 重锚】单载体下重复选中只重写行内 token）
    typeTo("帮我看 @ma");
    pushFileList(OPEN, WORKSPACE);
    pressKey("Enter");
    expect(inputEl().value).toBe("帮我看 @src/main.ts ");
    expect([...document.querySelectorAll(".att-chip")]).toHaveLength(0);
  });

  it("①-6 无匹配隐藏 + 空组数据隐藏（菜单开合单源 = 状态机 isOpen）", () => {
    typeTo("@");
    pushFileList([], []);
    expect(fileMenuEl().hidden).toBe(true); // 双组空 → 无项 → 隐藏
    typeTo("@zzzznope");
    pushFileList(OPEN, WORKSPACE);
    expect(fileMenuEl().hidden).toBe(true); // 渐进过滤无匹配 → 隐藏
    typeTo("@ma");
    expect(fileMenuEl().hidden).toBe(false);
  });
});

// ---------- ② 渐进过滤（mentionWord 实时本地重算 + subsequence 评分文件名优先） ----------

describe("Issue #76 ② 渐进过滤（实时本地 + subsequence + 文件名优先；wasm 不引）", () => {
  it("②-1 mentionWord 实时更新（零宿主往返）：token 逐字符收敛过滤面", () => {
    pushFileList(OPEN, WORKSPACE);
    typeTo("@c");
    expect(menuItemPaths().length).toBeGreaterThan(0);
    expect(menuItemPaths()).toContain("src/panel/chatPanel.ts");
    // 【#189 重锚归因】原断言锚定扁平过滤形态（仅匹配文件行）——工作区组树形化（B 口径）
    // 后过滤形态 = 匹配文件 + 祖先链自动展开（C 口径②——VS Code Explorer 搜索语义）：
    // chatPanel.ts 命中 → src/、src/panel/ 目录行随链可见。重锚语义不减：过滤收敛面 +
    // 匹配文件在位 + 无匹配隐藏（下行）三断言保持。
    typeTo("@cp");
    expect(menuItemPaths()).toEqual(["src/", "src/panel/", "src/panel/chatPanel.ts"]);
    typeTo("@cpz");
    expect(fileMenuEl().hidden).toBe(true); // 无匹配隐藏
  });

  it("②-2 subsequence 命中（非连续子序列）：`@fmts` 命中 fileMenu.test.ts", () => {
    pushFileList(OPEN, WORKSPACE);
    typeTo("@fmts");
    expect(menuItemPaths()).toContain("test/unit/fileMenu.test.ts");
  });

  it("②-3 文件名优先（打开组扁平保持）+ 树过滤祖先链（#189 重锚：工作区组树形化）", () => {
    // 对照集：src/main.ts（basename 命中）vs main-utils/readme.md（仅目录段命中）
    // 【#189 重锚归因】原断言「basename 命中恒列路径段命中前」= 扁平列表评分序（+100 档
    // 令 basename 命中置顶）；树形化后该排序语义保持的面 = 打开组（B 口径①「打开组保持
    // 扁平」——评分序零变化）；工作区组 = 树形态（目录优先 + 字典序——Explorer 同序）。
    // 重锚断言语义不减：① 打开组扁平序保持 basename 优先档；② 工作区组树过滤形态 =
    // 匹配文件 + 祖先链（C 口径②），目录行字典序（main-utils/ < src/）。
    pushFileList(["src/main.ts", "main-utils/readme.md"], ["src/main.ts", "main-utils/readme.md"]);
    typeTo("@main");
    const paths = menuItemPaths();
    // 打开组扁平序：basename 命中（src/main.ts）恒列路径段命中（main-utils/readme.md）前
    expect(paths.indexOf("src/main.ts")).toBeLessThan(paths.indexOf("main-utils/readme.md"));
    // 工作区树行（打开组去重后）：两条链的目录祖先行字典序
    expect(paths).toContain("main-utils/");
    expect(paths).toContain("src/");
    expect(paths.indexOf("main-utils/")).toBeLessThan(paths.indexOf("src/"));
  });

  it("②-4 大小写不敏感（query/candidate 双侧归一小写比较）", () => {
    pushFileList(OPEN, WORKSPACE);
    typeTo("@MAIN");
    expect(menuItemPaths()).toContain("src/main.ts");
    typeTo("@ChatP");
    expect(menuItemPaths()).toContain("src/panel/chatPanel.ts");
  });

  it("②-5 源码锚：wasm 零引用（fuzzy 评分本地实现）+ findFiles 排除口径迁移不变", () => {
    const webviewMain = execSource("webview/main.ts");
    expect(webviewMain).not.toMatch(/wasm/i);
    expect(webviewMain).toContain("function fuzzyScoreFile");
    // 宿主供给面：findFiles 既有口径（排除集 + 上限 2000）原样迁移（原文读——glob 字面
    // 含块注释定界符形态，execSource 剥注释面不可用，与 header-convergence read 同口径）
    const hostActions = read("src/panel/hostActions.ts");
    expect(hostActions).toContain('findFiles("**/*", "**/{node_modules,.git,out,dist}/**", 2000)');
  });
});

// ---------- ③ 分组（打开/工作区首帧分组） ----------

describe("Issue #76 ③ 首帧分组（打开组置顶 + 工作区组随后 + 跨组去重）", () => {
  it("③-1 双组分组标签序：打开 → 工作区（置顶优先）", () => {
    typeTo("@");
    pushFileList(OPEN, WORKSPACE);
    expect(menuGroupLabels()).toEqual(["打开", "工作区"]);
  });

  it("③-2 打开组条目在前（首帧分组置顶序）", () => {
    typeTo("@");
    pushFileList(OPEN, WORKSPACE);
    const paths = menuItemPaths();
    // 打开组条目全部列工作区组条目前
    const firstWorkspace = paths.findIndex((p) => p === "README.md");
    const lastOpen = paths.lastIndexOf("docs/guide.md");
    expect(lastOpen).toBeGreaterThan(-1);
    expect(lastOpen).toBeLessThan(firstWorkspace);
  });

  it("③-3 跨组去重：open ⊆ workspace 重叠项只留首组（打开）", () => {
    typeTo("@");
    pushFileList(OPEN, WORKSPACE);
    const paths = menuItemPaths();
    const mainCount = paths.filter((p) => p === "src/main.ts").length;
    expect(mainCount).toBe(1); // src/main.ts 双组同名 → 只留打开组
  });

  it("③-4 打开组独立可空：open 空 → 仅工作区组标签（零空分组渲染）", () => {
    typeTo("@");
    pushFileList([], WORKSPACE);
    expect(menuGroupLabels()).toEqual(["工作区"]);
  });

  it("③-5 visibleTextEditors 增量重推：打开组随宿主帧刷新（file_list 双组共源单消息）", () => {
    typeTo("@");
    pushFileList(["a.ts"], WORKSPACE);
    expect(menuItemPaths()[0]).toBe("a.ts");
    pushFileList(["b.ts", "c.ts"], WORKSPACE); // 增量重推帧（visibleTextEditors 变更后宿主重发）
    expect(menuItemPaths()[0]).toBe("b.ts"); // 菜单在开 → 本地重算（晚到帧收敛）
  });
});

// ---------- ④ 目录语义（尾 / 列子项 + ./ 根语义 + 选中续浏览） ----------

describe("Issue #76 ④ 目录语义（尾 / 浏览态 + ./ 根语义）", () => {
  it("④-1 尾 / 列子项：目录优先文件 + 子目录尾 /（可继续浏览）", () => {
    typeTo("@");
    pushFileList(OPEN, WORKSPACE);
    typeTo("@src/");
    const paths = menuItemPaths();
    expect(paths).toContain("src/panel/"); // 子目录（尾 /，选中续浏览；title = 全路径）
    expect(paths).toContain("src/main.ts"); // 直属文件
    // 目录优先（src/panel/ 列 src/main.ts 前）
    expect(paths.indexOf("src/panel/")).toBeLessThan(paths.indexOf("src/main.ts"));
    // 段名展示面：目录项主名 = 段名 + 尾 /（cmd-name）
    const first = fileMenuEl().querySelector("button.cmd-item") as HTMLElement;
    expect(first.querySelector(".cmd-name")?.textContent).toBe("panel/");
  });

  it("④-2 目录浏览本地段过滤：@src/ma 只列 src/ 下名含 ma 的子项（段外不越级）", () => {
    pushFileList(OPEN, WORKSPACE);
    typeTo("@src/ma");
    expect(menuItemPaths()).toEqual(["src/main.ts"]); // 段含 ma 的直属文件；panel/web 段无 ma 子序列
    typeTo("@src/");
    expect(menuItemPaths()).toContain("src/panel/"); // 段过滤清空 → 全量子项恢复
  });

  it("④-3 ./ 根语义：@./ 列根级子项（归一 = 空前缀）", () => {
    pushFileList(OPEN, WORKSPACE);
    typeTo("@./");
    const paths = menuItemPaths();
    expect(paths).toContain("src/"); // 根级目录
    expect(paths).toContain("test/"); // 根级目录
    expect(paths).toContain("README.md"); // 根级文件
    expect(paths).not.toContain("panel/"); // 非根级子项不列
  });

  it("④-4 【批 P5/#196 重锚·#203 语义同步】Enter 目录项 = 选中为引用（闭合空格 + 菜单关——续浏览由单击承担）", () => {
    // 【#196 重锚归因】原断言锚定「Enter 续浏览不闭合」——Issue #196（批 P5）交互形态
    // 经总调度代答裁决 2026-12-30（人类确认待补）：目录行 Enter = 选中为引用（@dir/ 闭合
    // 空格 + 菜单关；#203 后发送时宿主原文透传——零展开，模型收到 @dir/ 原样）；续浏览
    // 通道由 mousedown 承担（单击目录项 → 选中续列子项，既有语义保持——下方 ④-4b 断言）。
    // 重锚语义不减：Enter 引用终态 + 单击续浏览双通道各有断言（#203 交互面零变化）。
    pushFileList(OPEN, WORKSPACE);
    typeTo("@./"); // 根语义列根级子项（目录优先）
    const active = fileMenuEl().querySelector(".cmd-item-active");
    expect(active?.getAttribute("title")).toBe("src/"); // 首项 = 首个根级目录（高亮重置面）
    pressKey("Enter");
    expect(inputEl().value).toBe("@src/ "); // 尾 / 引用 + 闭合空格（Issue #196 选中为引用）
    expect(fileMenuEl().hidden).toBe(true); // 菜单关（引用形态 token 闭合）
  });

  it("④-4b 【批 P5/#196】单击目录项 → 续浏览保持（无闭合空格 + 子项列取——browsing 双通道）", () => {
    // 续浏览通道回归锚：mousedown 选中目录项仍为续浏览语义（Enter 引用/单击浏览双通道
    // 不冲突——Issue #196 正文口径「browsing 与 selecting 双通道不冲突」）
    pushFileList(OPEN, WORKSPACE);
    typeTo("@./");
    const row = [...fileMenuEl().querySelectorAll<HTMLElement>("button.cmd-item")].find(
      (b) => b.getAttribute("title") === "src/"
    );
    (row as HTMLElement).dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
    expect(inputEl().value).toBe("@src/"); // 尾 / 续浏览、无闭合空格（既有语义保持）
    expect(fileMenuEl().hidden).toBe(false); // 菜单保持开（子项已列）
    expect(menuItemPaths()).toContain("src/panel/");
  });

  it("④-5 目录态选文件项：路径前缀保持（@src/ 段过滤选中 → @src/main.ts 闭合）", () => {
    pushFileList(OPEN, WORKSPACE);
    typeTo("@src/ma");
    const active = fileMenuEl().querySelector(".cmd-item-active");
    expect(active?.getAttribute("title")).toBe("src/main.ts");
    pressKey("Enter");
    expect(inputEl().value).toBe("@src/main.ts "); // 前缀保持 + 闭合空格（entry.path 全路径）
    expect(fileMenuEl().hidden).toBe(true);
    // 【#93/U-02 重锚归因】原断言锚定 chip 联动（选中后 att-chip 含 src/main.ts）——
    // Issue #93 方向 a：行内引用单载体，选中不加 chip（重锚语义不减：行内终态 + 零 chip）
    expect([...document.querySelectorAll(".att-chip")]).toHaveLength(0);
  });
});

// ---------- ⑤ 拖拽投放（input-shell drop 目标；jsdom DataTransfer stub） ----------

/** jsdom 无 DataTransfer 构造器 —— 手工最小事件对象（paste-badge clipboardData 同判）。 */
function makeDataTransfer(files: Array<{ path?: string; name?: string }>, uriList?: string, text?: string): unknown {
  return {
    files: files.map((f) => ({ path: f.path, name: f.name })),
    getData: (mime: string): string => {
      if (mime === "text/uri-list") return uriList ?? "";
      if (mime === "text/plain") return text ?? "";
      return "";
    },
  };
}

/** drag/drop 事件派发（cancelable=true 令 preventDefault 可判）。 */
function fireDrop(dt: unknown): void {
  const ev = new Event("drop", { bubbles: true, cancelable: true });
  Object.defineProperty(ev, "dataTransfer", { value: dt });
  inputShellEl().dispatchEvent(ev);
}

function fireDragOver(): void {
  inputShellEl().dispatchEvent(new Event("dragover", { bubbles: true, cancelable: true }));
}

function fireDragLeave(): void {
  inputShellEl().dispatchEvent(new Event("dragleave", { bubbles: true }));
}

describe("Issue #76 ⑤ 拖拽投放（input-shell drop 目标 + 宿主解析 + att-chip 去重复用）", () => {
  it("⑤-1 dragover 高亮（.drag-over 壳类）+ drop/dragleave 撤销 + CSS 契约", () => {
    fireDragOver();
    expect(inputShellEl().classList.contains("drag-over")).toBe(true);
    fireDragLeave();
    expect(inputShellEl().classList.contains("drag-over")).toBe(false);
    fireDragOver();
    fireDrop(makeDataTransfer([{ path: "/x/y.ts" }]));
    expect(inputShellEl().classList.contains("drag-over")).toBe(false); // drop 撤销
    // CSS 契约（token 引用；#D-10 静态源断言）
    const css = read("webview/styles/styles.css");
    expect(css).toMatch(/\.input-shell\.drag-over\s*\{/);
    const rule = (css.match(/\.input-shell\.drag-over\s*\{[^}]*\}/) ?? [""])[0];
    expect(rule).toMatch(/border-color:\s*var\(--sd-focus-border\)/);
    expect(rule).not.toMatch(/--vscode-/);
  });

  it("⑤-2 Electron File.path 通道：drop → insert_file_ref(path) 上报宿主（跨源解析收编）", () => {
    sent.length = 0;
    const fsPath = `${workDir}/src/dropped.ts`;
    fireDrop(makeDataTransfer([{ path: fsPath }]));
    expect(sent).toEqual([{ kind: "insert_file_ref", path: fsPath }]);
  });

  it("⑤-3 file:// URI 通道：资源管理器拖入形态归一（posix 路径直传）", () => {
    sent.length = 0;
    fireDrop(makeDataTransfer([], `file://${workDir}/docs/x.md\n`));
    expect(sent).toEqual([{ kind: "insert_file_ref", path: `${workDir}/docs/x.md` }]);
  });

  it("⑤-4 无路径可读（纯文本相对名）→ 本地 toast 止损零上报", () => {
    sent.length = 0;
    fireDrop(makeDataTransfer([{ name: "无路径文件.bin" }], "", "just a filename.txt"));
    expect(sent.filter((m) => (m as { kind?: string }).kind === "insert_file_ref")).toHaveLength(0);
    expect(document.querySelector(".toast")?.textContent).toContain("拖入项无可引用的文件路径");
  });

  it("⑤-5 宿主解析闭环：工作区内 → file_ref(source:\"drop\") + att-chip 入列；无光标插入", async () => {
    // 真实 chatPanel 路由面（insert_file_ref → resolveDroppedPath → file_ref 回发）：
    // 经 hostFileRef spy 链路同构——此处以 webview 消息面投递宿主回发帧断言 chip 通道
    const chipsBefore = document.querySelectorAll(".att-chip").length;
    inputEl().value = "正文不动";
    hostMessage({ kind: "file_ref", path: "src/dropped.ts", source: "drop" });
    // 仅 chip 入列（免行内光标插入——拖放无光标选择语义）
    expect(inputEl().value).toBe("正文不动");
    expect(document.querySelectorAll(".att-chip").length).toBe(chipsBefore + 1);
    const chip = document.querySelectorAll(".att-chip")[chipsBefore] as HTMLElement;
    expect(chip.textContent).toContain("src/dropped.ts");
    // 去重复用：同路径再投 → chip 零增
    hostMessage({ kind: "file_ref", path: "src/dropped.ts", source: "drop" });
    expect(document.querySelectorAll(".att-chip").length).toBe(chipsBefore + 1);
  });

  it("⑤-6 @ 选择面 file_ref（无 source）单载体：行内光标插入保持 + 零 chip（#93 重锚）", () => {
    // 基线清零：⑤-5 遗留 chip 经生产删除钮移除（attachChips 状态与 DOM 同步）
    for (const x of [...document.querySelectorAll(".att-chip-x")]) (x as HTMLElement).click();
    inputEl().value = "";
    hostMessage({ kind: "file_ref", path: "src/a.ts" });
    expect(inputEl().value).toContain("@src/a.ts "); // 行内光标插入保持（webview-batch-c 判据同源）
    // 【#93/U-02 重锚归因】原断言「chip + 光标插入既有行为保持」锚定双载体行为本体（chip
    // 同步加 = chipPrefix 同串双载）；Issue #93 方向 a：无 source 分支仅行内插入（chip 撤）。
    // 宿主侧该分支已不可达（#76 后仅回发 source:"drop"），防御性同向单载体化。
    expect([...document.querySelectorAll(".att-chip")]).toHaveLength(0);
  });
});

// ---------- ⑥ 协议改造（恰两条新成员 + insert_file_ref 收编 + QuickPick 退役） ----------

describe("Issue #76 ⑥ 协议改造（追加式恰两条新成员 + QuickPick 退役）", () => {
  it("⑥-1 恰两条新成员源码锚：WebviewToHost file_list_request + HostToWebview file_list", () => {
    const messages = read("src/panel/messages.ts");
    expect(messages).toContain('kind: "file_list_request"');
    expect(messages).toContain('kind: "file_list"');
    expect(messages).toContain('kind: "file_ref"');
    expect(messages).toContain('source?: "drop"');
  });

  it("⑥-2 chatPanel 路由源码锚：file_list_request → pushFileList；insert_file_ref = 拖拽上报解析", () => {
    const src = execSource("src/panel/chatPanel.ts");
    expect(src).toContain('case "file_list_request"');
    expect(src).toContain("this.pushFileList()");
    expect(src).toContain("this.actions.resolveDroppedPath(msg.path)");
    // 增量推送通道：onDidChangeVisibleTextEditors + 首次请求守卫
    expect(src).toContain("onDidChangeVisibleTextEditors");
    expect(src).toContain("fileListPushed");
  });

  it("⑥-3 QuickPick showFilePicker 退役（可执行源零命中；insert_file_ref 兼容一版留痕）", () => {
    // showFilePicker 全链退役（接口/实现/委托/路由四面）
    expect(execSource("src/panel/hostActions.ts")).not.toContain("showFilePicker");
    expect(execSource("src/panel/chatPanel.ts")).not.toContain("showFilePicker");
    expect(execSource("webview/main.ts")).not.toContain("showFilePicker");
    // insert_file_ref 兼容收编（成员保留 + path 载荷；旧无 path 形态宿主零动作）
    const messages = execSource("src/panel/messages.ts");
    expect(messages).toContain('kind: "insert_file_ref"');
    expect(messages).toContain("path: string");
  });

  it("⑥-4 #file-menu 弹层载体复用：.cmd-menu 类照搬 + 壳锚（光标锚定降级注记）", () => {
    // 载体 = cmd-menu 既有弹层规则整域复用（零新增弹层规则——#file-menu 弹层规则面仍零新增）
    expect(fileMenuEl().className).toBe("cmd-menu");
    const css = read("webview/styles/styles.css");
    const shadows = css.match(/box-shadow:\s*var\(--sd-shadow\)/g) ?? [];
    // 【TASK-057 重锄归因】#84 弹层投影家族统一：usage-card 补投影 + #85 send-mode-menu
    // 入族，投影计数 2 → 4（#file-menu 复用 .cmd-menu 不新增——本断言的载体零新增语义不变，
    // 弹层家族计数面由 design-tokens.test.ts / popover-family.test.ts 双锄）。
    // 【#86 重锄归因】.sessions-menu 入族第五成员，投影计数 4 → 5（同上双锄口径）。
    // 【批 M5 重锄归因】.sd-context-menu 入族第六成员（#170 右键上下文菜单——弹层家族
    // 规格复用同锚；#file-menu 载体零新增语义不变）。
    expect(shadows.length).toBe(7); // 【批 P11 重锚】6 → 7：跳底钮浮层 .scroll-bottom-btn.visible 入弹层投影家族（#204 浮卡上方钮——--sd-shadow 同源消费） // .cmd-menu（含 #file-menu 复用）/ .model-menu / .usage-card / .send-mode-menu / .sessions-menu / .sd-context-menu
    // 壳锚（降级注记面）：弹层贴壳（#file-menu 在 #input-shell 内）
    expect(fileMenuEl().parentElement?.id).toBe("input-shell");
    expect(document.querySelector("#input-toolbar #file-menu")).toBeNull(); // 【批 P11/#205 重锚】#input-bottom 退役 → .input-toolbar（file-menu 锚 = .input-shell 内 cmd-menu 前）
  });
});

// ---------- ⑦⑧⑨ Issue #189（批 P2）：工作区组树形化 + 键盘树协议 + Material 图标消费 ----------

/** 树行展开态读取（aria-expanded——AT 可达性面锚）。 */
function treeRowAriaExpanded(path: string): string | null {
  const row = [...fileMenuEl().querySelectorAll<HTMLElement>("button.cmd-item")].find(
    (b) => b.getAttribute("title") === path
  );
  return row?.getAttribute("aria-expanded") ?? null;
}

/** 树行 mousedown 派发（展开/折叠浏览路径——非选中插入）。 */
function clickTreeRow(path: string): void {
  const row = [...fileMenuEl().querySelectorAll<HTMLElement>("button.cmd-item")].find(
    (b) => b.getAttribute("title") === path
  );
  (row as HTMLElement).dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
}

/** 树行图标节点读取（行首 .sd-file-icon svg——#190 生成产物消费面锚）。 */
function treeRowIcon(path: string): SVGSVGElement | null {
  const row = [...fileMenuEl().querySelectorAll<HTMLElement>("button.cmd-item")].find(
    (b) => b.getAttribute("title") === path
  );
  return (row?.querySelector(".sd-file-icon svg") as SVGSVGElement | undefined) ?? null;
}

describe("Issue #189 ⑦ 工作区组树形化（B 口径：打开组扁平 + 工作区组建树 + 默认全折叠）", () => {
  it("⑦-1 默认全折叠仅根层：目录行在位（aria-expanded=false）+ 深层文件不出列", () => {
    typeTo("@");
    pushFileList(OPEN, WORKSPACE);
    const paths = menuItemPaths();
    // 根层目录行在位（折叠态——aria-expanded 属性锚）
    expect(paths).toContain("src/");
    expect(paths).toContain("test/");
    expect(treeRowAriaExpanded("src/")).toBe("false");
    // 深层文件不出列（src/panel/chatPanel.ts 在 src/ 展开后才可见）
    expect(paths).not.toContain("src/panel/chatPanel.ts");
    // 根层文件在位（README.md——工作区根文件）
    expect(paths).toContain("README.md");
  });

  it("⑦-2 展开目录：子级列出（目录优先 + 字典序）+ aria-expanded 翻转 + 树容器语义", () => {
    typeTo("@");
    pushFileList(OPEN, WORKSPACE);
    clickTreeRow("src/");
    const paths = menuItemPaths();
    expect(treeRowAriaExpanded("src/")).toBe("true");
    // 子级列出：目录优先（src/panel/ 列 src/web/ 前——字典序）+ 直属文件（src/main.ts）
    expect(paths).toContain("src/panel/");
    expect(paths).toContain("src/web/");
    expect(paths).toContain("src/main.ts");
    expect(paths.indexOf("src/panel/")).toBeLessThan(paths.indexOf("src/web/"));
    // 树容器语义（role=group + aria-label——AT 分节）
    const treeGroup = fileMenuEl().querySelector(".sd-tree-group");
    expect(treeGroup?.getAttribute("role")).toBe("group");
    expect(treeGroup?.getAttribute("aria-label")).toBe("工作区文件树");
    // 二级展开（src/panel/）→ 深层文件出列
    clickTreeRow("src/panel/");
    expect(menuItemPaths()).toContain("src/panel/chatPanel.ts");
    // 折叠回（src/）→ 子级整体出列（含深层）
    clickTreeRow("src/");
    expect(menuItemPaths()).not.toContain("src/panel/");
    expect(menuItemPaths()).not.toContain("src/panel/chatPanel.ts");
    expect(treeRowAriaExpanded("src/")).toBe("false");
  });

  it("⑦-3 打开组扁平保持（B 口径①）：评分序零变化 + 树行不进打开组", () => {
    typeTo("@");
    pushFileList(["b/z.ts", "a.ts"], ["a.ts", "b/z.ts", "c.md"]);
    const paths = menuItemPaths();
    // 打开组（前两行）= 扁平评分序（同分路径短者优先：a.ts < b/z.ts）
    expect(paths[0]).toBe("a.ts");
    expect(paths[1]).toBe("b/z.ts");
    // 工作区树行随后（b/ 目录 + c.md——a.ts 已在打开组去重）
    expect(paths).toContain("b/");
    expect(paths).toContain("c.md");
    expect(paths.filter((p) => p === "a.ts")).toHaveLength(1); // 跨组去重保持
    // 打开组标签 + 工作区组标签（⑥ 分组组头 #131 先例复用）
    expect(menuGroupLabels()).toEqual(["打开", "工作区"]);
  });

  it("⑦-4 树过滤（C 口径）：匹配文件保留 + 祖先链自动展开 + 非匹配目录隐藏 + 清空回树", () => {
    typeTo("@");
    pushFileList([], WORKSPACE);
    typeTo("@fileMenu");
    // 匹配文件（fileMenu.test.ts + src/web/fileMenu.ts——子序列评分双命中）+ 各自祖先链
    // 自动展开（src/ + src/web/ + test/ + test/unit/——C 口径②）
    expect(menuItemPaths()).toEqual([
      "src/",
      "src/web/",
      "src/web/fileMenu.ts",
      "test/",
      "test/unit/",
      "test/unit/fileMenu.test.ts",
    ]);
    expect(treeRowAriaExpanded("test/")).toBe("false"); // 自动展开非手动位（aria 同值——展开可见性由子级列出判）
    // 非匹配目录隐藏（webview/ 无匹配后代 → 出列）
    expect(menuItemPaths()).not.toContain("webview/");
    expect(menuItemPaths()).not.toContain("test/unit/fileMenu2.ts");
    // 清空回树（C 口径④——query 归空 → 手动展开位驱动的树形态恢复）
    typeTo("@");
    const paths = menuItemPaths();
    expect(paths).toContain("src/");
    expect(paths).toContain("webview/");
    expect(paths).toContain("test/"); // 根层目录行恢复（非匹配隐藏解除）
    expect(paths).not.toContain("test/unit/"); // 自动展开位不滞留（清空回树后仅手动位）
    expect(paths).not.toContain("test/unit/fileMenu.test.ts"); // 深层文件随折叠位出列
  });

  it("⑦-5 树过滤态手动展开照常登记（清空回树后保持手动位）", () => {
    typeTo("@");
    pushFileList([], WORKSPACE);
    typeTo("@fileMenu");
    // 过滤态下手动展开（test/——虽已自动展开，手动位登记不冲突）
    clickTreeRow("test/");
    typeTo("@");
    // 清空回树：手动位 test/ 保持展开（expandedDirs 持久）
    expect(treeRowAriaExpanded("test/")).toBe("true");
    expect(menuItemPaths()).toContain("test/unit/");
  });

  it("⑦-6 选中语义既有 @file chip 通道零改动（树行文件选中 = 行内插入同构）", () => {
    typeTo("x"); // 前例展开位清场（无 @ token → mentionWord null → 菜单关 + 树回归默认全折叠）
    inputEl().value = ""; // 值态清场（x 字符不入后续 token 面）
    typeTo("@");
    pushFileList([], WORKSPACE);
    clickTreeRow("src/"); // 展开（子级列出）
    clickTreeRow("src/panel/"); // 展开（深层文件出列）
    // 树内文件行 mousedown 选中——与 group 文件项同语义（行内引用 + 闭合 + 零 chip）
    const target = [...fileMenuEl().querySelectorAll<HTMLElement>("button.cmd-item")].find(
      (b) => b.getAttribute("title") === "src/panel/chatPanel.ts"
    );
    (target as HTMLElement).dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
    expect(inputEl().value).toBe("@src/panel/chatPanel.ts "); // 行内引用 + 闭合空格（既有终态）
    expect([...document.querySelectorAll(".att-chip")]).toHaveLength(0); // 零 chip（#93 单载体）
    expect(fileMenuEl().hidden).toBe(true); // 选中后关闭
  });
});

describe("Issue #189 ⑧ 键盘树协议（→/← 展开/折叠 + ↑/↓ 可见行序 + Enter 选中）", () => {
  it("⑧-1 → 展开高亮目录行 + ← 折叠 + 高亮位保持（连击不跳首项）", () => {
    typeTo("@");
    pushFileList([], WORKSPACE);
    // 高亮首项（src/——根层目录行）
    expect(fileMenuEl().querySelector(".cmd-item-active")?.getAttribute("title")).toBe("src/");
    pressKey("ArrowRight"); // 展开 src/
    expect(menuItemPaths()).toContain("src/panel/");
    expect(fileMenuEl().querySelector(".cmd-item-active")?.getAttribute("title")).toBe("src/"); // 操作行保持高亮
    pressKey("ArrowDown"); // 移到 src/panel/
    expect(fileMenuEl().querySelector(".cmd-item-active")?.getAttribute("title")).toBe("src/panel/");
    pressKey("ArrowRight"); // 展开 src/panel/
    expect(menuItemPaths()).toContain("src/panel/chatPanel.ts");
    pressKey("ArrowLeft"); // 折叠 src/panel/
    expect(menuItemPaths()).not.toContain("src/panel/chatPanel.ts");
    expect(fileMenuEl().querySelector(".cmd-item-active")?.getAttribute("title")).toBe("src/panel/"); // 折叠后操作行保持
  });

  it("⑧-1b 【批 P5/#196】树目录行 Enter = 选中为引用（@dir/ 闭合 + 菜单关——展开浏览零牵连）", () => {
    // Issue #196 验收 1（文件夹可被选中为引用——交互通道断言）：树目录行 Enter 选中后
    // 输入框出现 @dir/ 引用（尾 / + 闭合空格）+ 菜单关。交互形态经总调度代答裁决
    // 2026-12-30（人类确认待补）：单击 = 展开/折叠（浏览）、Enter = 选中（引用）。
    typeTo("x"); // 前例展开位清场
    inputEl().value = "";
    typeTo("@");
    pushFileList([], WORKSPACE);
    expect(fileMenuEl().querySelector(".cmd-item-active")?.getAttribute("title")).toBe("src/"); // 高亮首项（树目录行）
    pressKey("Enter");
    expect(inputEl().value).toBe("@src/ "); // @dir/ 引用 + 闭合空格（选中为引用）
    expect(fileMenuEl().hidden).toBe(true); // 菜单关（引用形态 token 闭合）
    // 展开态下的树目录行 Enter 同语义（展开/折叠状态不改变选中语义）
    typeTo("x");
    inputEl().value = "";
    typeTo("@");
    pushFileList([], WORKSPACE);
    clickTreeRow("src/"); // 展开（子级列出）
    pressKey("ArrowDown"); // 高亮移到 src/panel/
    expect(fileMenuEl().querySelector(".cmd-item-active")?.getAttribute("title")).toBe("src/panel/");
    pressKey("Enter"); // 展开目录行 Enter = 选中为引用（不折叠——选中与展开正交）
    expect(inputEl().value).toBe("@src/panel/ ");
    expect(fileMenuEl().hidden).toBe(true);
  });

  it("⑧-1c 【批 P5/#196】树目录行单击 = 展开/折叠保持（浏览语义零回归——选中与浏览双通道）", () => {
    // Issue #196 验收 3（续浏览/展开折叠既有行为零回归）：单击树目录行仍为展开/折叠
    // （Enter 选中通道引入零干扰——mousedown 分派路径不变）
    typeTo("x");
    inputEl().value = "";
    typeTo("@");
    pushFileList([], WORKSPACE);
    clickTreeRow("src/");
    expect(treeRowAriaExpanded("src/")).toBe("true"); // 单击 = 展开
    expect(inputEl().value).toBe("@"); // 值面零选中写入（浏览语义——不插入引用）
    clickTreeRow("src/");
    expect(treeRowAriaExpanded("src/")).toBe("false"); // 再单击 = 折叠
    expect(inputEl().value).toBe("@");
  });

  it("⑧-2 非目录行 →/← 零动作（文件行无展开语义——浏览键不劫持）", () => {
    typeTo("@");
    pushFileList([], ["README.md"]);
    pressKey("ArrowDown"); // 高亮移到 README.md（首项 README.md 后无项——环绕回自身）
    const before = menuItemPaths();
    pressKey("ArrowRight");
    pressKey("ArrowLeft");
    expect(menuItemPaths()).toEqual(before); // 零行序变化
  });

  it("⑧-3 Esc 关闭即回归默认全折叠（重开根层态）", () => {
    typeTo("x"); // 前例展开位清场（mentionWord null → 树回归默认全折叠）
    inputEl().value = ""; // 值态清场
    typeTo("@");
    pushFileList([], WORKSPACE);
    clickTreeRow("src/");
    expect(menuItemPaths()).toContain("src/panel/");
    pressKey("Escape");
    expect(fileMenuEl().hidden).toBe(true);
    // 重开（@read——匹配 README.md 唯一（路径段无 read 序——渐进过滤既有判据）；
    // 展开位清零判读 = 无 src/panel/ 行（自动展开位不出现 + 手动位已清）
    typeTo("@read");
    expect(fileMenuEl().hidden).toBe(false);
    expect(menuItemPaths()).not.toContain("src/panel/"); // 展开位清零（重开根层态）
    expect(menuItemPaths()).toContain("README.md"); // 过滤命中面（渐进过滤保持）
  });
});

describe("Issue #190 ⑨ Material 文件图标消费面（生成产物 + 匹配规则 + Issue #195 彩色形态契约）", () => {
  it("⑨-1 树行行首图标在位：彩色形态契约（path 级源料品牌色 fill + aria-hidden）+ 源视框", () => {
    typeTo("@");
    // 根级载荷（README.md + main.ts 根文件 + src/ 根目录——默认全折叠下三行均直接可见，
    // #195 彩色断言免展开依赖）
    pushFileList([], ["README.md", "main.ts", "src/a.ts"]);
    const readmeIcon = treeRowIcon("README.md");
    expect(readmeIcon).not.toBeNull();
    // readme 源料双 path：首 path = 空骨架裁切框（fill=none → 兑底色 #90a4ae——生成器
    // 契约：色值字段逐 path 必有 hex 字面）、次 path = 品牌形（#42a5f5）——取末 path 断言
    const readmePaths = [...(readmeIcon?.querySelectorAll("path") ?? [])];
    expect(readmePaths.length).toBe(2);
    expect(readmePaths[0]?.getAttribute("fill")).toBe("#90a4ae"); // 空骨架兑底色（fill=none 归一）
    expect(readmePaths[1]?.getAttribute("fill")).toBe("#42a5f5"); // 彩色契约（源料品牌色）
    expect(readmeIcon?.getAttribute("aria-hidden")).toBe("true"); // 装饰面
    expect(readmeIcon?.getAttribute("viewBox")).toBe("0 0 16 16"); // 源视框（readme 源料 16 档——三档零归一）
    // svg 根不设 fill（色值全部在 path 级——currentColor 统一注入的 mono 回归防护）
    expect(readmeIcon?.getAttribute("fill")).toBe(null);
    const tsIcon = treeRowIcon("main.ts");
    expect(tsIcon?.querySelector("path")?.getAttribute("fill")).toBe("#0288d1"); // typescript 蓝（源料品牌色）
    // 目录行图标（src/ → folder-src——专用文件夹；folder 层 #4caf50 绿 + motive 层 #c8e6c9
    // 浅绿——多 path 分层色逐枚核对，Issue #195 验收 1 folder 绿夹具）
    const srcIcon = treeRowIcon("src/");
    expect(srcIcon?.getAttribute("viewBox")).toBe("0 0 16 16"); // folder 源料 16 档
    const srcPaths = [...(srcIcon?.querySelectorAll("path") ?? [])];
    expect(srcPaths.length).toBe(2); // folder + motive 双层（专用目录）
    expect(srcPaths[0]?.getAttribute("fill")).toBe("#4caf50"); // folder 绿（源料品牌色）
    expect(srcPaths[1]?.getAttribute("fill")).toBe("#c8e6c9"); // motive 浅绿（源料分层色）
  });

  it("⑨-2 未知扩展名/目录名 → 默认图标兜底（file/folder——零杜撰；源料色随形态携带）", () => {
    typeTo("x"); // 前例树过滤态清场（⑨-1 载荷含 WORKSPACE 全集）
    inputEl().value = "";
    typeTo("@");
    pushFileList([], ["weird.xyz", "unknowndir/file.txt"]);
    const weirdIcon = treeRowIcon("weird.xyz");
    expect(weirdIcon?.getAttribute("viewBox")).toBe("0 0 16 16"); // file 默认（16 档）
    expect(weirdIcon?.querySelector("path")?.getAttribute("fill")).toBe("#90a4ae"); // 默认 file 源料色（蓝灰中性）
    const dirIcon = treeRowIcon("unknowndir/");
    expect(dirIcon?.querySelectorAll("path").length).toBe(1); // folder 默认（单 path——无 motive 层）
    expect(dirIcon?.querySelector("path")?.getAttribute("fill")).toBe("#90a4ae"); // 默认 folder 源料色
  });

  it("⑨-3 扩展名 + 特殊文件名匹配规则（fileNames 优先于 fileExtensions）", () => {
    typeTo("x"); // 前例展开位清场
    inputEl().value = "";
    typeTo("@");
    pushFileList([], ["main.ts", "package.json", "src/index.tsx"]);
    // 扩展名匹配：.ts → typescript（16 视框）
    expect(treeRowIcon("main.ts")?.getAttribute("viewBox")).toBe("0 0 16 16");
    // 特殊文件名优先：package.json → nodejs（32 视框——fileNames 表命中先于扩展名 .json；
    // 与 json 扩展名默认图标 16 视框判别——fileNames 优先级可判）
    expect(treeRowIcon("package.json")?.getAttribute("viewBox")).toBe("0 0 32 32");
    typeTo("@");
    pushFileList([], ["data.json"]);
    // .json 扩展名 → json 图标（源料 sprite 视框 0 -960 960 960——三档零归一口径的结构判别：
    // 与 fileNames 命中（nodejs 32 档）视框字面不同即「扩展名面走 json 而非 nodejs」可判）
    expect(treeRowIcon("data.json")?.getAttribute("viewBox")).toBe("0 -960 960 960");
    // tsx 扩展名 → react_ts（树过滤态：src/index.tsx 命中 → 祖先链 src/ 自动展开 → 行在位）
    pushFileList([], ["main.ts", "package.json", "src/index.tsx"]); // 数据面恢复（上例 data.json 载荷替换）
    typeTo("@tsx");
    expect(treeRowIcon("src/index.tsx")).not.toBeNull();
  });

  it("⑨-4 生成器与产物一致性（npm run gen:file-icons 幂等——重跑零漂移）", () => {
    // 产物静态锚：生成标记 + 授权链注释 + 三表导出面
    const generated = read("webview/main/fileIcons.ts");
    expect(generated).toContain("【生成文件——勿手改】");
    expect(generated).toContain("material-icon-theme@5.41.0");
    expect(generated).toContain("MIT License");
    expect(generated).toContain("export const FILE_EXTENSION_ICONS");
    expect(generated).toContain("export const FILE_NAME_ICONS");
    expect(generated).toContain("export const FOLDER_NAME_ICONS");
    expect(generated).toContain("export const DEFAULT_FILE_ICON");
    expect(generated).toContain("export const DEFAULT_FOLDER_ICON");
    expect(generated).toContain("export const DEFAULT_FOLDER_OPEN_ICON");
    // 生成器静态锚：脚本在库 + npm script 接线
    expect(fs.existsSync(path.join(root, "test/tooling/gen-file-icons.mjs"))).toBe(true);
    const pkg = JSON.parse(read("package.json")) as { scripts: Record<string, string>; devDependencies: Record<string, string> };
    expect(pkg.scripts["gen:file-icons"]).toBe("node test/tooling/gen-file-icons.mjs");
    // devDep 精确版本（授权链 = Issue 正文口径 + #128 先例——ui-versions PINNED 面同锚）
    expect(pkg.devDependencies["material-icon-theme"]).toBe("5.41.0");
  });

  it("⑨-4b Issue #195 彩色形态生成器契约（产物 fill 携带 + 非空 path 兑底序 + 源料逐枚核对）", () => {
    // 产物面：注册表 path 序列逐枚携带 fill（hex 字面——#195 彩色形态契约）
    const generated = read("webview/main/fileIcons.ts");
    expect(generated).toContain("readonly fill: string"); // 接口契约（FileIconPath.fill 必有）
    // 全量 path 序列带 fill（非 hex 漏配 = 生成面缺口——非零 fill 路径面计数 = 全 path 计数）
    const pathEntries = generated.match(/\{ d: "[^"]*", fill: "[^"]*" \}/g) ?? [];
    expect(pathEntries.length).toBe(218); // 102 glyph 的 path 总量（P-18 独立字面锚——重生成漂移即红）
    expect(generated).not.toMatch(/\{ d: "[^"]*" \},/); // 零「无 fill 的 path 残留」（mono 期产物形态回归防护）
    // #128 providerIcons 域零牵连（Issue #195 验收 4：两域独立——provider 域 mono 口径保持）
    const providerIcons = read("webview/main/providerIcons.ts");
    expect(providerIcons).toContain("fill=currentColor"); // provider 域 mono 契约在位（不随本批牵连）
  });

  it("⑨-5 源料依赖面（node_modules 读取仅生成期——运行时零依赖零 CDN）", () => {
    // 运行时零源料依赖：webview 消费面 import 只指向生成产物（fileIcons.ts 入库）
    const mainSource = execSource("webview/main.ts");
    expect(mainSource).toContain('from "./main/fileIcons"');
    expect(mainSource).not.toMatch(/material-icon-theme/); // 零运行时包引用
    // 生成器消费面：node_modules 源料仅构建期（gen-file-icons 脚本内）
    const gen = read("test/tooling/gen-file-icons.mjs");
    expect(gen).toContain("node_modules");
    expect(gen).toContain("material-icon-theme");
  });
});

describe("Issue #189/#190 ⑩ CSS 契约（树行缩进 + 图标容器 + 展开指示 + 动画过渡）", () => {
  it("⑩-1 树行深度缩进类族 + 图标容器 + aria-expanded 指示 + 树行动画过渡", () => {
    const css = read("webview/styles/styles.css");
    // 深度类族（8 层帽——12px 步进 token 嵌套）：字面声明锚（d=1..8 逐档——完整声明
    // 字符串字面，P-18 测试侧独立锚：calc(sm + indent-step × d) 零 regex 转义面；
    // --sd-tree-indent-step = 12px 单源 token，裸档值清零纪律面）
    for (let d = 1; d <= 8; d++) {
      expect(css).toContain(`.sd-tree-depth-${d} { padding-left: calc(var(--sd-space-sm) + var(--sd-tree-indent-step) * ${d}); }`);
    }
    // 步长 token 定义恰一处（tokens.css 批 P2 节）
    const tokensDef = read("webview/styles/tokens.css");
    expect((tokensDef.match(/--sd-tree-indent-step:/g) ?? []).length).toBe(1);
    expect(tokensDef).toMatch(/--sd-tree-indent-step:\s*12px;/);
    // 图标容器（inline-flex 垂直居中）
    expect(css).toMatch(/\.sd-file-icon\s*\{[^}]*display:\s*inline-flex/);
    // 展开指示（aria-expanded 驱动——折叠 ▸ / 展开 ▾）
    expect(css).toMatch(/\.cmd-item\[aria-expanded\]::after\s*\{/);
    expect(css).toMatch(/\.cmd-item\[aria-expanded="true"\]::after\s*\{/);
    // 树行动画过渡（#188 家族时长 token 消费）
    expect(css).toMatch(/\.cmd-item\.sd-tree-anim\s*\{[^}]*transition:\s*max-height var\(--sd-motion-details-height-duration\) var\(--sd-ease-out\)/);
    // 时长 token 定义（tokens.css 批 P2 节）
    const tokens = read("webview/styles/tokens.css");
    expect(tokens).toMatch(/--sd-motion-details-height-duration:\s*200ms;/);
  });
});
