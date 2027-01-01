// 批 O2（TASK-086-batchO2-menu）webview 面单测——模型菜单+弹层域三连消费面：
//   · #179 行聚焦模型名：行/置顶段/分组段主名纯 id 三形态统一 + desc 次行退役（reasoning 迁
//     第 4 chip，仅 true 渲染）+ 底部钮 id 段（无分隔形态整串）+ aria-label/title 保全完整 ref
//     + data-model-ref 内部匹配键零改动（键盘导航/Enter 选中/勾选派发回归锚）+ 搜索域保持
//     provider/id/name（provider 词命中零分片但行可见；id 词命中分片落位）+ 警示行全 ref；
//   · #183 U-12-2：模型菜单 4 处硬编码 zh 收编 d()（警示行/cw chip/价格 chip/pin aria-label
//     + :647 未置顶 title 语义错位修）——en 包断言（zh 中英混排即红）；
//   · #183 U-12-4：三容器 listbox 契约（model-menu/sessions-menu/send-mode-menu 容器降
//     presentation + 内层 listbox 重建；组头随组入 role=group；非 option 子元素归位）；
//   · #183 U-12-5：纯键盘 pin 路径（Shift+P 触发高亮行 pin/unpin——togglePinModel 单源，
//     运行态零派发同判）。
// 挂载口径：model-menu-m1 同链路（ChatPanel.getHtml 真实模板 → jsdom body → 冻结入口源码
// 直载）；rAF = 手动队列（#134 渐进渲染确定性驱动）。
// P-18 判据解耦：全部期望值 = 本文件字面量（不 import 实现常量作判据）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterAll, beforeAll, afterEach, describe, expect, it, vi } from "vitest";
import { ChatPanel } from "../../src/panel/chatPanel";
import type { PiBridge } from "../../src/bridge/piBridge";
import { DEFAULT_CONFIG, type SdysyhjConfig } from "../../src/util/config";
import { MemoryLogger } from "../../src/util/log";
import { setLocale } from "../../webview/i18n";

function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdysyhj-batchO2-menu-"));
const sent: unknown[] = [];
let panel: ChatPanel | null = null;

/** rAF 手动队列（#134 渐进渲染确定性驱动）。 */
const rafHandles = new Map<number, (t: number) => void>();
let rafSeq = 0;
const drainRaf = (frames = 1): void => {
  for (let i = 0; i < frames; i += 1) {
    const entries = [...rafHandles.entries()];
    rafHandles.clear();
    for (const [, cb] of entries) cb(performance.now());
  }
};

beforeAll(async () => {
  const fakeWebview = {
    cspSource: "https://test.vscode-ccdn.net",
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
  (window.Element.prototype as unknown as Record<string, unknown>).scrollIntoView = () => {};
  (window as unknown as Record<string, unknown>).requestAnimationFrame = (cb: (t: number) => void): number => {
    rafSeq += 1;
    rafHandles.set(rafSeq, cb);
    return rafSeq;
  };
  (window as unknown as Record<string, unknown>).cancelAnimationFrame = (handle: number): void => {
    rafHandles.delete(handle);
  };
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

afterEach(() => {
  vi.useRealTimers();
  if (!modelMenuEl().hidden) document.body.click(); // 关菜单复位（含渐进 rAF 天折）
  drainRaf(2);
  rafHandles.clear();
  setRunState("idle");
  setLocale(undefined); // locale 复位缺省包（en 用例后归位 zh-CN——文件级模块图内复位）
});

// ---------- DOM 引用与驱动 ----------

const modelBtnEl = (): HTMLButtonElement => document.getElementById("model-selector") as HTMLButtonElement;
const modelMenuEl = (): HTMLElement => document.getElementById("model-menu") as HTMLElement;
const sessionsBtnEl = (): HTMLElement => document.getElementById("session-trigger") as HTMLElement; // 【批 P13/#208 重锚】☰ 退役 → 会话名称触发器（开合同 API：click）
const sessionsMenuEl = (): HTMLElement => document.getElementById("sessions-menu") as HTMLElement;
const sendModeChipEl = (): HTMLButtonElement => document.getElementById("send-mode") as HTMLButtonElement;
const sendModeMenuEl = (): HTMLElement => document.getElementById("send-mode-menu") as HTMLElement;
const modelNameEl = (): HTMLElement => document.getElementById("model-selector-name") as HTMLElement;
const searchEl = (): HTMLInputElement => document.getElementById("model-search") as HTMLInputElement;
const rows = (): HTMLElement[] => [...modelMenuEl().querySelectorAll(".model-item")] as HTMLElement[];
const nameTexts = (): string[] => [...modelMenuEl().querySelectorAll(".model-item-name")].map((n) => n.textContent ?? "");
const pinSent = (): Array<{ requestId: string; provider: string; modelId: string; pinned: boolean }> =>
  sent.filter((m): m is { requestId: string; provider: string; modelId: string; pinned: boolean } => (m as { kind?: string }).kind === "set_model_pin");

function sendConfig(pinnedModels?: string[]): void {
  window.dispatchEvent(
    new MessageEvent("message", {
      data: { kind: "config", tailLines: 200, sendMode: "steer", workspaceLabel: "w", ...(pinnedModels !== undefined ? { pinnedModels } : {}) },
    })
  );
}
function sendModels(models: unknown[]): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "models_list", models } }));
}
function setRunState(state: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "run_state", state } }));
}
function sendModelInfo(model: string, thinkingLevel: string): void {
  window.dispatchEvent(new MessageEvent("message", { data: { kind: "model_info", model, thinkingLevel, sessionName: "s" } }));
}
function typeFilter(text: string): void {
  const search = searchEl();
  search.value = text;
  search.dispatchEvent(new Event("input", { bubbles: true }));
}
function openMenu(): void {
  if (!modelMenuEl().hidden) modelBtnEl().click();
  modelBtnEl().click();
  drainRaf(64); // 渐进面全量到达（520 内夹具批量 + 分批收敛）
}
function pressSearchKey(key: string, opts?: { shift?: boolean; ctrl?: boolean }): boolean {
  return searchEl().dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, shiftKey: opts?.shift, ctrlKey: opts?.ctrl })
  );
}

/** #179 夹具：双 provider 交错 + reasonin 双态（分组段/置顶段/警示行/分片各面可判）。 */
const O2_MODELS = [
  { id: "glm-5.3", provider: "new-api", name: "GLM 5.3", reasoning: true },
  { id: "gpt-b", provider: "openai", name: "GPT B", reasoning: false },
  { id: "glm-4.7", provider: "new-api", name: "GLM 4.7", reasoning: false },
];

describe("Issue #179 行聚焦模型名（【批 P17/#216 重锚】主名 name 优先三形态统一 + desc 退役 + 内部匹配键零改动）", () => {
  it("① 行主名 = 名称首段 name 优先（【批 P17/#216 重锚】行/置顶段/分组段三形态统一）；title 悬停兜底显完整 ref", () => {
    setRunState("idle");
    sendConfig(["new-api/glm-5.3"]); // 置顶段命中一项（置顶/分组两形态同判）
    sendModels(O2_MODELS);
    openMenu();
    // 分组段行 + 置顶段行主名均名称首段（三形态统一——#216 name 优先；无名模型落 id 末段/全串）
    expect(nameTexts()).toEqual(["GLM 5.3", "GPT B", "GLM 4.7"]);
    for (const row of rows()) {
      const name = row.querySelector(".model-item-name") as HTMLElement;
      const ref = row.getAttribute("data-model-ref") as string;
      const model = O2_MODELS.find((m) => `${m.provider}/${m.id}` === ref)!;
      expect(name.textContent).toBe(model.name); // 名称首段（本 fixture 无「·」整串即首段）
      expect(name.title).toBe(ref); // #95 兜底保持：title = 完整 provider/id
    }
    document.body.click();
  });

  it("② desc 次行整行退役 + reasoning 迁第 4 chip（仅 reasoning === true 渲染）", () => {
    setRunState("idle");
    sendConfig();
    sendModels(O2_MODELS);
    openMenu();
    expect(modelMenuEl().querySelectorAll(".model-item-desc")).toHaveLength(0); // 次行零节点
    const chips = (row: HTMLElement): string[] => [...row.querySelectorAll(".model-item-chip")].map((c) => c.textContent ?? "");
    expect(chips(rows()[0])).toContain("推理"); // glm-5.3 reasoning=true → ④ chip
    expect(chips(rows()[1])).not.toContain("推理"); // gpt-b reasoning=false 零渲染
    expect(chips(rows()[2])).not.toContain("推理"); // glm-4.7 零渲染
    document.body.click();
  });

  it("③ 底部模型钮显示 id 段（无分隔形态整串）；title/aria 保 ref 全串", () => {
    sendModelInfo("new-api/glm-5.3", "high");
    expect(modelNameEl().textContent).toBe("glm-5.3"); // id 段（/ 后段派生）
    expect(modelBtnEl().getAttribute("title")).toBe("new-api/glm-5.3"); // title 保 ref 全串
    expect(modelBtnEl().getAttribute("aria-label")).toBe("当前模型：new-api/glm-5.3 · thinking high"); // aria 全串不动
    // 无分隔符自定义形态：整串显示（providerFromModelRef 反向语义）
    sendModelInfo("custom-model-ref", "off");
    expect(modelNameEl().textContent).toBe("custom-model-ref");
    // 未设置态：占位保持 + title 回落模板动作提示（零新硬编码）
    sendModelInfo("", "off");
    expect(modelNameEl().textContent).toBe("(未设置模型)");
    expect(modelBtnEl().getAttribute("title")).toBe("切换模型（底部内联选择器）");
  });

  it("④ 内部匹配键零改动：data-model-ref 全 ref + 键盘协议/选中派发全量回归", () => {
    setRunState("idle");
    sendConfig();
    sendModels(O2_MODELS);
    openMenu();
    // 行 aria-label 承完整 ref（AT 读全名）；data-model-ref 匹配键全 ref 零改动
    for (const row of rows()) {
      const ref = row.getAttribute("data-model-ref") as string;
      expect(row.getAttribute("aria-label")).toBe(ref);
      expect(ref).toContain("/");
    }
    // #97/#134 键盘协议回归：End 直达末行 + Enter 选中派发（provider/modelId 与高亮行同源）
    sent.length = 0;
    pressSearchKey("End");
    expect(rows().at(-1)?.classList.contains("model-item-active")).toBe(true);
    pressSearchKey("Enter");
    const setModel = sent.find((m) => (m as { kind?: string }).kind === "set_model") as { provider: string; modelId: string } | undefined;
    // 末行 = openai/gpt-b（无置顶夹具组序：new-api 先出 → openai 组殿后）
    expect(setModel).toMatchObject({ provider: "openai", modelId: "gpt-b" });
    expect(modelMenuEl().hidden).toBe(true);
    setRunState("idle");
  });

  it("⑤ 搜索域保持 provider/id/name（【批 P17/#216 重锚】名称展示行零分片；无名行 id 分片落位）", () => {
    // 【批 P17/#216 改锚语义核】原 #133 分片面锚在名称在位行上——名称首段展示后命中区间
    // 不落名称文本（非 label 尾段零分片，#179 provider 段同构退化）；分片契约改由无名 fixture
    // 锚定（展示 = id 尾段 → 分片照常落位——搜索域/匹配行为零变化）。
    const NO_NAME = [
      { id: "glm-5.3", provider: "new-api" },
      { id: "gpt-b", provider: "openai", name: "GPT B" },
    ];
    setRunState("idle");
    sendConfig();
    sendModels(NO_NAME);
    openMenu();
    typeFilter("new-api"); // provider 词命中（过滤域不动——搜供应商名仍滤出该组）
    expect(rows()).toHaveLength(1);
    expect(modelMenuEl().querySelectorAll(".model-item-name-hl")).toHaveLength(0); // 命中区间落 id 外 → 零分片（行保持可见）
    typeFilter("glm"); // id 词命中 → 分片落位（无名行展示 = id → #133 高亮作用于显示文本）
    expect(rows()).toHaveLength(1);
    const hl = [...(rows()[0].querySelector(".model-item-name") as HTMLElement).querySelectorAll(".model-item-name-hl")];
    expect(hl.map((h) => h.textContent)).toEqual(["glm"]); // id 段分片
    typeFilter("GPT B"); // name 域命中（大小写不敏感）——行可见零分片（名称展示无区间映射）
    expect(rows()).toHaveLength(1);
    expect(rows()[0].querySelector(".model-item-name")?.textContent).toBe("GPT B");
    expect(modelMenuEl().querySelectorAll(".model-item-name-hl")).toHaveLength(0);
    document.body.click();
  });

  it("⑥ 不可用置顶警示行保持全 ref（无组头上下文的警告性质信息保全）", () => {
    setRunState("idle");
    sendConfig(["ghost/ref-x"]);
    sendModels(O2_MODELS);
    openMenu();
    const warn = modelMenuEl().querySelector(".model-item-warn") as HTMLElement;
    expect(warn.textContent).toContain("ghost/ref-x · 当前不可用"); // 全 ref + d() 文案
    document.body.click();
  });
});

describe("Issue #183 U-12-2 模型菜单域硬编码 zh 收编 d()（en 包断言——zh 中英混排即红）", () => {
  it("en locale：警示行/cw chip/价格 chip/pin aria-label 五点全走 en 包", () => {
    // 顺序契约：config 载荷内 setLocale(msg.locale) 先行复位 zh——手动 en 切换须后置（宿主
    // locale 热切单源 = config 载荷；本用例直接驱动 i18n 包态以隔离断言面）
    setRunState("idle");
    sendConfig(["ghost/ref-x"]);
    setLocale("en");
    sendModels([
      {
        id: "sonnet", provider: "anthropic", name: "Claude Sonnet", reasoning: true,
        contextWindow: 200_000, costInput: 3, costOutput: 15, inputs: ["text", "image"],
      },
    ]);
    openMenu();
    // :471 警示行（en 包）
    expect((modelMenuEl().querySelector(".model-item-warn") as HTMLElement).textContent).toContain("ghost/ref-x · currently unavailable");
    // :614 cw chip title + :622 价格 chip title（en 包——含 aria-label 双承）
    const first = rows()[0];
    const cw = [...first.querySelectorAll(".model-item-chip")].find((c) => c.textContent === "200k") as HTMLElement;
    expect(cw.getAttribute("title")).toBe("Context window: 200,000");
    expect(cw.getAttribute("aria-label")).toBe("Context window: 200,000");
    const price = [...first.querySelectorAll(".model-item-chip")].find((c) => (c.textContent ?? "").startsWith("$")) as HTMLElement;
    expect(price.getAttribute("title")).toBe("Input $3/M tokens · Output $15/M tokens");
    expect(price.getAttribute("aria-label")).toBe("Input $3/M tokens · Output $15/M tokens");
    // :645 pin aria-label（en 包 + 全 ref）+ :647 未置顶 title 动词语义修（Pin 非 Pinned）
    const pin = first.querySelector(".model-item-pin") as HTMLElement;
    expect(pin.getAttribute("aria-label")).toBe("Pin anthropic/sonnet");
    expect(pin.getAttribute("title")).toBe("Pin");
    // reasoning ④ chip en 文案
    expect(first.querySelector(".model-item-chip-reasoning")?.textContent).toBe("Reasoning");
    // pin 后 ：645 unpin 面（乐观重排后 aria-label 翻转 en 包）
    pin.click();
    const pinAfter = (rows()[0].querySelector(".model-item-pin") as HTMLElement);
    expect(pinAfter.getAttribute("aria-label")).toBe("Unpin anthropic/sonnet");
    expect(pinAfter.getAttribute("title")).toBe("Unpin");
    // 队列卫生：兑付在途 pin 请求（串行队列单在途——残留会阻塞后续用例的派发面断言）
    const enPin = sent.find((m): m is { requestId: string } => (m as { kind?: string }).kind === "set_model_pin") as { requestId: string };
    window.dispatchEvent(
      new MessageEvent("message", { data: { kind: "model_pin_result", requestId: enPin.requestId, ok: true, pinnedModels: ["anthropic/sonnet"] } })
    );
    document.body.click();
  });

  it("zh 缺省包回归：五点 zh 文案在位（收编零漂移）", () => {
    setRunState("idle");
    sendConfig(["ghost/ref-x"]);
    sendModels([
      {
        id: "sonnet", provider: "anthropic", name: "Claude Sonnet", reasoning: false,
        contextWindow: 200_000, costInput: 3, costOutput: 15,
      },
    ]);
    openMenu();
    expect((modelMenuEl().querySelector(".model-item-warn") as HTMLElement).textContent).toContain("ghost/ref-x · 当前不可用");
    const first = rows()[0];
    const cw = [...first.querySelectorAll(".model-item-chip")].find((c) => c.textContent === "200k") as HTMLElement;
    expect(cw.getAttribute("title")).toBe("上下文窗口 200,000");
    const price = [...first.querySelectorAll(".model-item-chip")].find((c) => (c.textContent ?? "").startsWith("$")) as HTMLElement;
    expect(price.getAttribute("title")).toBe("输入 $3/M tokens · 输出 $15/M tokens");
    const pin = first.querySelector(".model-item-pin") as HTMLElement;
    expect(pin.getAttribute("aria-label")).toBe("置顶 anthropic/sonnet");
    expect(pin.getAttribute("title")).toBe("置顶");
    expect(first.querySelector(".model-item-chip-reasoning")?.textContent ?? "").toBe(""); // false 零渲染
    document.body.click();
  });
});

describe("Issue #183 U-12-4 三容器 listbox 契约（容器降 presentation + 内层 listbox 重建）", () => {
  it("model-menu：容器 presentation/零 aria-label + 内层 listbox 持 group/option 合规成员", () => {
    setRunState("idle");
    sendConfig(["new-api/glm-5.3", "ghost/ref-x"]);
    sendModels(O2_MODELS);
    openMenu();
    expect(modelMenuEl().getAttribute("role")).toBe("presentation");
    expect(modelMenuEl().getAttribute("aria-label")).toBeNull(); // 冲突解算面摘除
    const list = modelMenuEl().querySelector(".model-menu-list") as HTMLElement;
    expect(list.getAttribute("role")).toBe("listbox");
    expect(list.getAttribute("aria-label")).toBe("可用模型"); // label 随迁内层（d() 单源）
    // 搜索框/提示行留容器层（容器直子非 option 合规——presentation 下无 listbox 契约）
    expect((modelMenuEl().children[0] as HTMLElement).id).toBe("model-search");
    // 内层 listbox 直子 = role=group 分节（组头/警示行/行全入节——零散置 option）
    const groupWraps = [...list.children] as HTMLElement[];
    expect(groupWraps.length).toBeGreaterThan(0);
    for (const wrap of groupWraps) {
      expect(wrap.getAttribute("role")).toBe("group");
      expect(wrap.getAttribute("aria-labelledby")).toBeTruthy(); // 组名挂接（optgroup 形态）
      expect(wrap.querySelector(".model-group-label")).not.toBeNull(); // 组头随组（视觉序不变）
    }
    // 全部 option（行 + 警示行）均落 group 节内
    expect(list.querySelectorAll("[role=option]").length).toBe(modelMenuEl().querySelectorAll("[role=option]").length);
    document.body.click();
  });

  it("sessions-menu：容器 presentation + 内层 listbox（组头随组/空态注记容器层/新建入口 option）", () => {
    window.dispatchEvent(
      new MessageEvent("message", {
        data: {
          kind: "sessions_list",
          sessions: [
            { id: "s1", path: "/tmp/s1.jsonl", title: "会话一", modifiedAt: Date.now() - 1000, messageCount: 2 },
            { id: "s2", path: "/tmp/s2.jsonl", title: "会话二", modifiedAt: Date.now() - 2000, messageCount: 1 },
          ],
          activeSessionId: "s1",
        },
      })
    );
    setRunState("streaming"); // 运行组面（组头随组入 role=group）
    sessionsBtnEl().click();
    expect(sessionsMenuEl().getAttribute("role")).toBe("presentation");
    expect(sessionsMenuEl().getAttribute("aria-label")).toBeNull();
    const list = sessionsMenuEl().querySelector(".sessions-menu-list") as HTMLElement;
    expect(list.getAttribute("role")).toBe("listbox");
    expect(list.getAttribute("aria-label")).toBe("历史会话");
    // 运行组：role=group + 组头随组（aria-labelledby）+ 活动会话行入组
    const group = list.querySelector(".sessions-menu-group") as HTMLElement;
    expect(group.getAttribute("role")).toBe("group");
    expect(group.querySelector(".session-group-label")?.textContent).toBe("运行中");
    expect(group.querySelectorAll("[role=option]").length).toBe(1); // 单活动会话（FR-SESS-06）
    // listbox 直子 ⊆ {group, option}（合规形态——新建入口 option 殿后）
    for (const child of [...list.children] as HTMLElement[]) {
      const role = child.getAttribute("role");
      expect(role === "group" || role === "option").toBe(true);
    }
    expect((list.lastElementChild as HTMLElement).classList.contains("session-new-row")).toBe(true);
    sessionsBtnEl().click();
    setRunState("idle");
    // 空态：注记留容器层（presentation 下合规）+ 新建入口 option 仍 listbox 末位
    window.dispatchEvent(
      new MessageEvent("message", { data: { kind: "sessions_list", sessions: [], activeSessionId: null } })
    );
    sessionsBtnEl().click();
    expect((sessionsMenuEl().querySelector(".session-empty") as HTMLElement).textContent).toBe("暂无历史会话");
    expect(sessionsMenuEl().querySelector(".session-empty")?.closest(".sessions-menu-list")).toBeNull(); // 容器层非 listbox 内
    expect((sessionsMenuEl().querySelector(".sessions-menu-list") as HTMLElement).querySelectorAll("[role=option]").length).toBe(1); // 新建入口
    sessionsBtnEl().click();
  });

  it("send-mode-menu：容器 presentation + 内层 listbox 两行 option（desc 语义并入 aria-label）", () => {
    setRunState("streaming"); // chip 显隐语义（运行态恒显）
    sendModeChipEl().click();
    expect(sendModeMenuEl().getAttribute("role")).toBe("presentation");
    const list = sendModeMenuEl().querySelector(".send-mode-menu-list") as HTMLElement;
    expect(list.getAttribute("role")).toBe("listbox");
    expect(list.getAttribute("aria-label")).toBe("插话模式");
    // 两行 option 均落内层 listbox；desc 转装饰面（语义并入 option aria-label——AT 单读全义）
    const options = [...list.querySelectorAll(".send-mode-item")] as HTMLElement[];
    expect(options.map((o) => o.getAttribute("role"))).toEqual(["option", "option"]);
    for (const o of options) {
      expect(o.getAttribute("aria-label")).toContain("插话 · ");
      expect(o.getAttribute("aria-label")).toContain("· ");
      const desc = o.querySelector(".send-mode-item-desc") as HTMLElement;
      expect(desc.getAttribute("aria-hidden")).toBe("true");
      expect(o.getAttribute("aria-label")).toContain(desc.textContent ?? ""); // 全义并入
    }
    sendModeChipEl().click();
    setRunState("idle");
  });
});

describe("Issue #183 U-12-5 纯键盘 pin 路径（Shift+P 组合键——研发定夺留痕）", () => {
  it("Shift+P 触发高亮行 pin（乐观重排 + set_model_pin 派发）；再按翻转 unpin", () => {
    setRunState("idle");
    sendConfig();
    sendModels(O2_MODELS);
    openMenu();
    sent.length = 0;
    expect(pressSearchKey("P", { shift: true })).toBe(false); // preventDefault（「P」不入搜索框）
    expect(searchEl().value).toBe("");
    const pins = pinSent();
    expect(pins).toHaveLength(1);
    expect(pins[0]).toMatchObject({ provider: "new-api", modelId: "glm-5.3", pinned: true }); // 高亮首行（开面默认）
    expect(rows()[0].getAttribute("data-model-ref")).toBe("new-api/glm-5.3"); // 乐观重排（置顶区首行）
    expect((rows()[0].querySelector(".model-item-pin") as HTMLElement).getAttribute("aria-pressed")).toBe("true");
    // pin 钮朗读语义在位（aria-label 承完整 ref——pressed 态翻 unpinAction 文案，ref 语义不变）
    expect((rows()[0].querySelector(".model-item-pin") as HTMLElement).getAttribute("aria-label")).toBe("取消置顶 new-api/glm-5.3");
    // 兑付首条（串行队列单在途——#132 协议）；再按 Shift+P：高亮仍首行（重排后首行）→ 翻转 unpin
    window.dispatchEvent(
      new MessageEvent("message", { data: { kind: "model_pin_result", requestId: pins[0].requestId, ok: true, pinnedModels: ["new-api/glm-5.3"] } })
    );
    sent.length = 0;
    pressSearchKey("P", { shift: true });
    expect(pinSent()).toHaveLength(1);
    expect(pinSent()[0]).toMatchObject({ provider: "new-api", modelId: "glm-5.3", pinned: false });
    expect((rows()[0].querySelector(".model-item-pin") as HTMLElement).getAttribute("aria-pressed")).toBe("false");
    document.body.click();
  });

  it("运行态守卫同判（#80 口径：Shift+P 零派发）；Ctrl+P/无 Shift 零触发", () => {
    setRunState("idle");
    sendConfig();
    sendModels(O2_MODELS);
    openMenu();
    sent.length = 0;
    pressSearchKey("p", { ctrl: true }); // Ctrl+P 非本协议组合 → 零 pin 派发
    expect(pinSent()).toHaveLength(0);
    pressSearchKey("p"); // 无 Shift → 落入搜索框文本域，零 pin 派发
    expect(pinSent()).toHaveLength(0);
    setRunState("streaming"); // 运行态：可看不可选（togglePinModel 单源守卫——指针路径同判）
    pressSearchKey("P", { shift: true });
    expect(pinSent()).toHaveLength(0); // 零派发
    setRunState("idle");
    document.body.click();
  });
});

describe("批 O2 源码锚（P-18：判据 = 源码文本字面，不 import 实现常量）", () => {
  it("i18n 键表批 O2 增量八键在位（两包同序——motion-batchM4 ⑦ 长度对齐门禁外显键名锚）", () => {
    const i18nSrc = read("webview/i18n.ts");
    for (const key of [
      '"model.menu.listLabel",',
      '"model.menu.unavailable",',
      '"model.menu.contextChip",',
      '"model.menu.priceChip",',
      '"model.menu.pinAction",',
      '"model.menu.unpinAction",',
      '"model.menu.pin",',
      '"model.menu.reasoningChip",',
    ]) {
      expect(i18nSrc).toContain(key);
    }
    // setLocale 热切换同步 document.documentElement.lang（#183 U-12-3 webview 面）
    expect(i18nSrc).toContain('document.documentElement.setAttribute("lang", currentPack);');
  });

  it("底部钮展示名单源 + Shift+P 协议 + desc 退役源码锚（【批 P17/#216 重锚】防静默回退）", () => {
    const mainSrc = read("webview/main.ts");
    expect(mainSrc).not.toContain("function modelIdFromRef("); // 【批 P17/#216 重锚】首分隔切片退役——三段回退链归 modelMenu 单源
    expect(mainSrc).toContain("modelDisplayText(currentModelName, model)"); // 底部钮消费面（【批 P17/#216 重锚】）
    const menuSrc = read("webview/main/modelMenu.ts");
    expect(menuSrc).toContain("function clipModelRangesToId(");
    expect(menuSrc).toContain("export function modelDisplayText("); // 展示名单源在位（【批 P17/#216 重锚】）
    expect(menuSrc).toContain('event.key.toLowerCase() === "p"');
    expect(menuSrc).not.toContain('className = "model-item-desc"'); // desc 次行退役（DOM 构建零残留）
  });
});
