// 批次 C 工具卡视觉三连单测（TASK-056；Issue #96/#88/#89，人类观感指令拆分 ②③ + U-05 审计项）：
//   #96（U-05）状态图标 SVG 化（四态 SVG 图标族字面量锚 + 消息级行图标 + emoji 源码零命中
//     + reduced-motion 降级 + spinner 启用规则）；
//   #88 工具身份图标注册表（按 toolName 分派 + 未知兜底扳手 + 组头成员图标集合 +
//     16 视框/currentColor/1.7px 规格恒等 + 文件语言图标边界豁留）；
//   #89 聚合升级 →【#110 重锚】（TASK-065 批 G4）：聚合 v2 判据自「同名连续段」升级为
//     「连续 toolcall 块段」（任意工具名混排均聚——#89 边界「混合工具名段不聚」被人类
//     显式否决，本文件混合段断言反转为聚卡；同名段面保持）+ 阈值 2（测试侧字面量 1/2
//     边界，TOOL_GROUP_MIN_RUN 常量漂移即红，R-40/P-18 口径：判据不 import 被测导出常量）+
//     组头信息密度【#110 重锚】（单名「名称×N」+ 计数徽标 → 工具分布 chips 逐 chip
//     「name × count」；首成员摘要 → 末成员摘要；总耗时求和含无计时成员不计入与全员
//     无时源零显示两路径）+ 历史重放（fromUiMessage）组卡重建回归。v2 专项新面（正文
//     打断/thinking 断段/边界豁留/+N 溢出段）在 test/unit/toolcards-aggregation-v2.test.ts。
// P-10 变异自证红点锚定（/tmp 备份→变异→定向跑→还原，还原 sha256 核证；结果留痕
//   docs/tasks/TASK-056-batchC-toolcards.md）：
//   变异 1（#96）「去状态图标」= refresh() statusEl 图标段拼接删除 → #96 图标族用例红；
//   变异 2（#88）「去分派」= toolIconD 恒返扳手 → #88 分派/组头图标用例红；
//   变异 3（#89）「阈值回退」= TOOL_GROUP_MIN_RUN 2→3 → #89 bash×2 即聚用例红。
// 既有断言重锚归因：messages-toolcards.test.ts ③ 四用例（阈值 3→2 / routine 混排不聚 /
//   bash 断段两侧各聚 / 组头文案拆段），零放宽（断段/展开粘滞/#D-04 路由语义断言原样）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MessageView, toolGroupIconDs } from "../../webview/render/messages";
import type { UiBlock, UiMessage } from "../../src/panel/messages";
// jsdom 环境内 URL 构造器按 document base 解析、Node fileURLToPath 品牌检查不兼容——对
// import.meta.url（file://）做字符串归一（先例 = messages-toolcards.test.ts 同口径）。
function fileUrlToDir(u: string): string {
  let p = decodeURIComponent(u.replace(/^file:\/\//, ""));
  if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);
  return p.replace(/\/[^\/]*$/, "");
}
const root = path.join(fileUrlToDir(import.meta.url), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");

// ---------- 测试侧字面量锚（P-18：判据不 import 被测导出常量——实现漂移即红） ----------
// D-path 期望值 = Issue #96/#88 方案表逐形钉死（#47 口径：16 视框 + stroke currentColor 1.7px
// + Lucide ISC 几何基准 2/3 缩放）。实现侧换形（值变）即本组断言红——图标形状属验收契约面。
const SPINNER_D = "M13.5 8a5.5 5.5 0 1 1-1.61-3.89";
const CHECK_D = "M3 8.5l3.5 3.5L13 4.5";
const CROSS_D = "M4 4l8 8M12 4l-8 8";
const STOP_D = "M3.5 3.5h9v9h-9z";
const WARNING_D = "M8 2.5 13.5 13h-11zM8 6.5v3.5M8 12.2h.01";
const WRENCH_D =
  "M9.8 4.2a0.7 0.7 0 0 0 0 0.9l1.1 1.1a0.7 0.7 0 0 0 0.9 0l2.5-2.5a4 4 0 0 1-5.3 5.3l-4.6 4.6a1.4 1.4 0 0 1-2-2l4.6-4.6a4 4 0 0 1 5.3-5.3l-2.5 2.5z";
const TERMINAL_D = "M2.5 4.5 7 8l-4.5 3.5M9 11.5h4.5";
const FILE_TEXT_D = "M3.5 2h6l3 3v8.5h-9zM9.5 2v3h3M5.5 8h5M5.5 10.5h3.5";
const PENCIL_D = "M3.5 12.5l.8-3L11 2.8l2.2 2.2-6.7 6.7-3 .8z";
const FILE_PLUS_D = "M3.5 2h6l3 3v8.5h-9zM9.5 2v3h3M8 6.8v4.4M5.8 9h4.4";
const SEARCH_D = "M2.2 7a4.8 4.8 0 1 0 9.6 0 4.8 4.8 0 1 0-9.6 0M10.4 10.4 13.8 13.8";
const FOLDER_D = "M2 3.5h4l1.5 2H14v8H2z";

// 状态文案期望（#96 后 textContent = 纯文案——图标 SVG 不入 textContent，旧「图标+空格+文案」
// 拼接形态退役；逐字相等断言即零 emoji 残留锚）。
const STATUS_TEXT: Record<string, string> = {
  running: "进行中",
  success: "成功",
  error: "失败",
  aborted: "已中止",
};

// ---------- 构造辅助 ----------

beforeEach(() => {
  document.body.innerHTML = ""; // 用例间隔离（挂载根清场；interval/计时由实现自管理）
});

function toolBlock(
  tool: string,
  id: string,
  args: string,
  output: string,
  status: string = "success",
  summary = ""
): UiBlock {
  return { type: "toolcall", id, tool, args, summary, status: status as never, output, outputTruncated: false };
}

function asstMessage(blocks: UiBlock[], extra: Partial<UiMessage> = {}): UiMessage {
  return { id: "m1", role: "assistant", blocks, timestamp: 1_770_000_000_000, ...extra };
}

function mount(message: UiMessage): MessageView {
  const view = MessageView.fromUiMessage(message, () => {});
  document.body.appendChild(view.root);
  return view;
}

const iconPathD = (view: MessageView, selector: string): string =>
  (view.root.querySelector(`${selector} svg path`) as SVGPathElement | null)?.getAttribute("d") ?? "";

// ---------- #96（U-05）状态图标 SVG 化 ----------

describe("Issue #96 ① toolcard-status 四态 SVG 图标族（D-path 测试侧字面量锚 + 纯文案零 emoji）", () => {
  it.each([
    ["running", SPINNER_D],
    ["success", CHECK_D],
    ["error", CROSS_D],
    ["aborted", STOP_D],
  ] as const)("状态 %s → 图标 D-path 命中 + 16 视框/currentColor/1.7px 规格 + textContent 纯文案", (status, expectedD) => {
    const view = mount(asstMessage([toolBlock("bash", "c1", JSON.stringify({ command: "ls" }), "out", status)]));
    const statusEl = view.root.querySelector(".toolcard-status") as HTMLElement;
    const svg = statusEl.querySelector("svg") as SVGSVGElement;
    expect(svg).not.toBeNull();
    expect((svg.querySelector("path") as SVGPathElement).getAttribute("d")).toBe(expectedD);
    // #47 视觉语言规格恒等（随主题变色 = stroke currentColor；色由 .status-* 色系承担）
    expect(svg.getAttribute("viewBox")).toBe("0 0 16 16");
    expect(svg.getAttribute("fill")).toBe("none");
    expect((svg.querySelector("path") as SVGPathElement).getAttribute("stroke")).toBe("currentColor");
    expect((svg.querySelector("path") as SVGPathElement).getAttribute("stroke-width")).toBe("1.7");
    // 状态文案纯文本逐字相等（旧「图标字符+空格+文案」拼接形态退役 → 逐字锚即零 emoji 残留）
    expect(statusEl.textContent).toBe(STATUS_TEXT[status]);
    expect(statusEl.className).toBe(`toolcard-status status-${status}`);
  });

  it("running 态旋转盘挂 .sd-spin 动画类（其余终态零动画类——静态形）", () => {
    const running = mount(asstMessage([toolBlock("bash", "c1", "{}", "", "running")]));
    expect((running.root.querySelector(".toolcard-status svg") as SVGSVGElement).classList.contains("sd-spin")).toBe(true);
    const success = mount(asstMessage([toolBlock("bash", "c2", "{}", "", "success")]));
    expect((success.root.querySelector(".toolcard-status svg") as SVGSVGElement).classList.contains("sd-spin")).toBe(false);
  });

  it("未知状态零图标仅文案（查表失败兑底口径，沿用旧「查不到 → 空图标」语义）", () => {
    const view = mount(asstMessage([toolBlock("bash", "c1", "{}", "", "weird-status")]));
    expect(view.root.querySelector(".toolcard-status svg")).toBeNull();
    expect((view.root.querySelector(".toolcard-status") as HTMLElement).textContent).toBe("weird-status");
  });
});

describe("Issue #96 ② 消息级标记行图标（已中止停止形 + errorMessage 警示形）", () => {
  it("aborted 消息 → .aborted-marker 内停止图标 SVG + 纯文案「已中止」", () => {
    const view = mount(asstMessage([toolBlock("bash", "c1", "{}", "out", "aborted")], { aborted: true }));
    const marker = view.root.querySelector(".aborted-marker") as HTMLElement;
    expect(marker).not.toBeNull();
    expect(iconPathD(view, ".aborted-marker")).toBe(STOP_D);
    expect(marker.textContent).toBe("已中止");
  });

  it("errorMessage 消息 → .message-error 内警示图标 SVG + 纯文案", () => {
    const view = mount(asstMessage([toolBlock("bash", "c1", "{}", "out")], { errorMessage: "RPC 通道断开" }));
    const errorRow = view.root.querySelector(".message-error") as HTMLElement;
    expect(errorRow).not.toBeNull();
    expect(iconPathD(view, ".message-error")).toBe(WARNING_D);
    expect(errorRow.textContent).toBe("RPC 通道断开");
  });
});

describe("Issue #96 ③ emoji 六字符源码零命中（扫描面 = 三个实现源文件；源码冻结断言）", () => {
  it("webview/render/messages.ts + webview/main.ts + webview/styles/styles.css 全零 ⏳✔✘⊘⏹⚠", () => {
    // 扫描面限定被测实现源（测试自身 = 定义源零自命中；#96 六容全部位于此三文件——Issue 正文）。
    // 【#113 重锚归因】凝聚域拆分后两模块源同入扫描面（零放宽：扫描面只增不减）
    const sources = [
      read("webview/render/messages.ts"),
      read("webview/main.ts"),
      read("webview/main/settingsScreen.ts"),
      read("webview/main/sessionsMenu.ts"),
      read("webview/styles/styles.css"),
    ];
    const forbidden = ["\u23F3", "\u2714", "\u2718", "\u2298", "\u23F9", "\u26A0"];
    for (const [i, src] of sources.entries()) {
      for (const [j, ch] of forbidden.entries()) {
        expect(src.includes(ch), `源文件[${i}]含禁用字符[${j}]（六容之一）`).toBe(false);
      }
    }
  });
});

describe("Issue #96 ④ spinner 动画 + reduced-motion 降级锚（CSS 静态源断言；#48 口径）", () => {
  const css = read("webview/styles/styles.css");

  /** 提取全部 prefers-reduced-motion 媒体块（花括号平衡扫描——嵌套规则安全）。 */
  function reduceBlocks(source: string): string[] {
    const blocks: string[] = [];
    const needle = "@media (prefers-reduced-motion: reduce)";
    let idx = source.indexOf(needle);
    while (idx !== -1) {
      let depth = 0;
      let i = source.indexOf("{", idx);
      const start = i;
      for (; i < source.length; i += 1) {
        if (source[i] === "{") depth += 1;
        else if (source[i] === "}") {
          depth -= 1;
          if (depth === 0) break;
        }
      }
      blocks.push(source.slice(start, i + 1));
      idx = source.indexOf(needle, i);
    }
    return blocks;
  }

  it("启用规则：@keyframes sd-spin + .sd-spin token 周期（【批 M4/156 重锚】1s 收敛 --sd-motion-spin-cycle）", () => {
    expect(css).toMatch(/@keyframes sd-spin\s*\{/);
    expect(css).toMatch(/\.sd-spin\s*\{[^}]*animation:\s*sd-spin var\(--sd-motion-spin-cycle\) linear infinite/);
    expect(css).toContain("--sd-motion-spin-cycle: 1s"); // token 零漂移锚
  });

  it("门控锚：【批 M4/157 重锚】.sd-spin 动画驻 no-preference 正向包裹 + reduce 块全量退役", () => {
    expect(css.match(/@media \(prefers-reduced-motion: reduce\)/g) ?? []).toHaveLength(0);
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: no-preference\) \{\s*\n\s*\.sd-spin\s*\{[^}]*animation:\s*sd-spin var\(--sd-motion-spin-cycle\)/,
    );
  });

  it("状态段行内排布机制：.toolcard-status inline-flex + gap（图标与文案对齐，代偿原字面空格；xs 档 token）", () => {
    const rule = (css.match(/\.toolcard-status\s*\{[^}]*\}/) ?? [""])[0];
    expect(rule).toMatch(/display:\s*inline-flex/);
    expect(rule).toMatch(/align-items:\s*center/);
    expect(rule).toMatch(/gap:\s*var\(--sd-space-xs\)/);
  });
});

// ---------- #88 工具身份图标注册表 ----------

describe("Issue #88 ① TOOL_ICONS 按工具名分派（七表项六形 + 未知兜底扳手；DOM path d 字面量锚）", () => {
  const cases: Array<[string, string]> = [
    ["bash", TERMINAL_D],
    ["read", FILE_TEXT_D],
    ["edit", PENCIL_D],
    ["write", FILE_PLUS_D],
    ["grep", SEARCH_D],
    ["find", SEARCH_D],
    ["ls", FOLDER_D],
  ];

  it.each(cases)("工具 %s → 身份图标 D-path 命中（#47 规格恒等）", (tool, expectedD) => {
    const view = mount(asstMessage([toolBlock(tool, "c1", "{}", "out")]));
    expect(iconPathD(view, ".toolcard-icon")).toBe(expectedD);
    const svg = view.root.querySelector(".toolcard-icon svg") as SVGSVGElement;
    expect(svg.getAttribute("viewBox")).toBe("0 0 16 16");
    expect(svg.getAttribute("fill")).toBe("none");
    expect((svg.querySelector("path") as SVGPathElement).getAttribute("stroke")).toBe("currentColor");
    expect((svg.querySelector("path") as SVGPathElement).getAttribute("stroke-width")).toBe("1.7");
  });

  it("未知工具名 → 扳手兜底（静默零报错——Issue #88 验收 2）", () => {
    const view = mount(asstMessage([toolBlock("customThing", "c1", "{}", "done")]));
    expect(iconPathD(view, ".toolcard-icon")).toBe(WRENCH_D);
  });
});

describe("Issue #88 ② 组头成员图标集合（前 3 去重并列机制 + 同名段 DOM 单枚）", () => {
  it("toolGroupIconDs：成员序去重 + 前 3 封顶 + 未知名扳手兜底（函数面——混合段语义留 Issue #88 原规格）", () => {
    // 同名重复 → 去重收敛单枚（#89 同名段聚合下的实际形态）
    expect(toolGroupIconDs(["read", "read", "read", "read"])).toEqual([FILE_TEXT_D]);
    // 混合成员序 → 序保持去重（Issue #88 原规格「前 3 去重并列，超出省略」）
    expect(toolGroupIconDs(["read", "grep", "read", "ls", "bash"])).toEqual([FILE_TEXT_D, SEARCH_D, FOLDER_D]);
    // 未知工具名 → 扳手兜底入集合
    expect(toolGroupIconDs(["customThing", "edit"])).toEqual([WRENCH_D, PENCIL_D]);
  });

  it("DOM：同名段组头图标集合 = 该工具单枚身份图标（bash×2 组 → 终端形；扳手退役出组头）", () => {
    const view = mount(
      asstMessage([
        toolBlock("bash", "c1", JSON.stringify({ command: "npm test" }), "ok"),
        toolBlock("bash", "c2", JSON.stringify({ command: "npm test" }), "ok"),
      ])
    );
    const icons = view.root.querySelectorAll(".toolcard-group-icons .toolcard-icon svg path");
    expect(icons.length).toBe(1);
    expect((icons[0] as SVGPathElement).getAttribute("d")).toBe(TERMINAL_D);
  });
});

describe("Issue #88 ③ 文件语言图标边界豁留（Issue #88「不做」节：独立立项不实现——本批边界注记）", () => {
  it("read 卡图标与文件扩展名零耦合（.py 与 .ts 同为文档形——Python 语言图标不在本注册表交付面）", () => {
    const py = mount(asstMessage([toolBlock("read", "c1", JSON.stringify({ path: "src/app.py" }), "code")]));
    const ts = mount(asstMessage([toolBlock("read", "c2", JSON.stringify({ path: "src/app.ts" }), "code")]));
    expect(iconPathD(py, ".toolcard-icon")).toBe(FILE_TEXT_D);
    expect(iconPathD(ts, ".toolcard-icon")).toBe(FILE_TEXT_D);
    // 注册表键 = 工具名（read），扩展名→语言映射层（.py → Python 语言角标）独立立项零实现。
  });
});

// ---------- #89 聚合升级 ----------

describe("Issue #89 ① 同名连续段聚合 + 阈值 2（字面量 1/2 边界锚——常量漂移即红）【#110 重锚：同名段 = v2 连续段子集保持】", () => {
  it("bash×2 即聚（阈值 2 生效：连续 2 张同名组卡）；bash×1 散卡", () => {
    const grouped = mount(
      asstMessage([
        toolBlock("bash", "c1", JSON.stringify({ command: "npm test" }), "ok"),
        toolBlock("bash", "c2", JSON.stringify({ command: "npm test" }), "ok"),
      ])
    );
    expect(grouped.root.querySelectorAll(".toolcard-group").length).toBe(1);
    // 【#110 重锚】组头单名「名称 × N」→ 工具分布 chips（逐 chip 结构化断言——单工具收敛单 chip）
    expect([...grouped.root.querySelectorAll(".toolcard-group-chip")].map((c) => c.textContent)).toEqual(["bash × 2"]);

    const single = mount(asstMessage([toolBlock("bash", "c1", JSON.stringify({ command: "ls" }), "ok")]));
    expect(single.root.querySelectorAll(".toolcard-group").length).toBe(0);
    expect(single.root.querySelectorAll(".message-body > .blk-toolcall").length).toBe(1);
  });

  it("任意工具同名段同构可聚（edit×2 → 「edit × 2」组卡——routine 只读族限定退役）", () => {
    const view = mount(
      asstMessage([
        toolBlock("edit", "c1", JSON.stringify({ path: "a.ts", edits: [{ oldText: "x", newText: "y" }] }), "ok"),
        toolBlock("edit", "c2", JSON.stringify({ path: "b.ts", edits: [{ oldText: "x", newText: "y" }] }), "ok"),
      ])
    );
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(1);
    expect([...view.root.querySelectorAll(".toolcard-group-chip")].map((c) => c.textContent)).toEqual(["edit × 2"]);
  });

  it("【#110 重锚】混合工具名段聚卡（read+grep 交错 → 一张组卡 4 成员——#89 边界「混合不聚」被人类否决；分布 chips 双计数）", () => {
    const view = mount(
      asstMessage([
        toolBlock("read", "c1", JSON.stringify({ path: "a.ts" }), "l1"),
        toolBlock("grep", "c2", JSON.stringify({ pattern: "x" }), "a:1: x"),
        toolBlock("read", "c3", JSON.stringify({ path: "b.ts" }), "l2"),
        toolBlock("grep", "c4", JSON.stringify({ pattern: "y" }), "b:1: y"),
      ])
    );
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(1); // 混排均聚（v2 判据）
    expect(view.root.querySelectorAll(".toolcard-group-body .blk-toolcall").length).toBe(4);
    expect([...view.root.querySelectorAll(".toolcard-group-chip")].map((c) => c.textContent)).toEqual(["read × 2", "grep × 2"]);
  });

  it("历史重放（fromUiMessage 静态构造）组卡重建回归——终稿 finalize 路径同构", () => {
    const view = mount(
      asstMessage([
        toolBlock("read", "c1", JSON.stringify({ path: "a.ts" }), "l1"),
        toolBlock("read", "c2", JSON.stringify({ path: "b.ts" }), "l2"),
        toolBlock("read", "c3", JSON.stringify({ path: "c.ts" }), "l3"),
      ])
    );
    expect(view.root.querySelectorAll(".toolcard-group").length).toBe(1);
    expect([...view.root.querySelectorAll(".toolcard-group-chip")].map((c) => c.textContent)).toEqual(["read × 3"]);
    expect(view.root.querySelectorAll(".toolcard-group-body .blk-toolcall").length).toBe(3);
  });
});

describe("Issue #89 ② 组头信息密度四要素 →【#110 重锚】分布 chips + 末成员摘要 + 计数徽标退役", () => {
  it("【#110 重锚】chips 计数 + 末成员摘要：逐 chip name × count + 末成员摘要入摘要位（原首成员/计数徽标两段退役）", () => {
    const view = mount(
      asstMessage([
        toolBlock("bash", "c1", JSON.stringify({ command: "npm test" }), "ok", "success", "npm test"),
        toolBlock("bash", "c2", JSON.stringify({ command: "vitest" }), "ok", "success", "vitest run"),
      ])
    );
    // 分布 chips：计数正确（逐 chip 结构化断言；#89 计数徽标段退役——分布升级承载）
    expect([...view.root.querySelectorAll(".toolcard-group-chip")].map((c) => c.textContent)).toEqual(["bash × 2"]);
    expect(view.root.querySelector(".toolcard-group-count")).toBeNull(); // 【#110 重锚】计数徽标随分布 chips 升级退役
    // 【#110 重锚】末成员摘要预览（原首成员——连续流语义「最后跑到哪」）
    expect((view.root.querySelector(".toolcard-group-summary") as HTMLElement).textContent).toBe("vitest run");
    expect((view.root.querySelector(".toolcard-group-summary") as HTMLElement).textContent).not.toBe("npm test");
  });

  describe("总耗时求和（成员 frozenMs 求和；Date.now 受控推进）", () => {
    let nowMs = 1_000_000;
    let dateSpy: ReturnType<typeof vi.spyOn> | undefined;

    beforeEach(() => {
      nowMs = 1_000_000;
      dateSpy = vi.spyOn(Date, "now").mockImplementation(() => nowMs);
    });

    afterEach(() => {
      dateSpy?.mockRestore();
    });

    it("成员计时求和（0.7s + 1.2s → 组头右侧「1.9s」）", () => {
      const view = new MessageView("m1", "assistant", () => {});
      document.body.appendChild(view.root);
      view.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "npm test" }), "");
      view.toolcallStart(1, "c2", "bash", JSON.stringify({ command: "vitest" }), "");
      nowMs += 700;
      view.toolcallStatus("c1", "success", "npm test");
      nowMs += 500;
      view.toolcallStatus("c2", "success", "vitest");
      view.finalize(
        asstMessage([
          toolBlock("bash", "c1", JSON.stringify({ command: "npm test" }), "ok", "success", "npm test"),
          toolBlock("bash", "c2", JSON.stringify({ command: "vitest" }), "ok", "success", "vitest"),
        ])
      );
      expect((view.root.querySelector(".toolcard-group-elapsed") as HTMLElement).textContent).toBe("1.9s");
    });

    it("无计时成员不计入（仅前驱有流式计时 → 求和只含已定格成员 0.7s）", () => {
      const view = new MessageView("m1", "assistant", () => {});
      document.body.appendChild(view.root);
      view.toolcallStart(0, "c1", "bash", JSON.stringify({ command: "npm test" }), "");
      nowMs += 700;
      view.toolcallStatus("c1", "success", "npm test");
      // c2 无流式前驱（无时源）——同组但零计时贡献
      view.finalize(
        asstMessage([
          toolBlock("bash", "c1", JSON.stringify({ command: "npm test" }), "ok", "success", "npm test"),
          toolBlock("bash", "c2", JSON.stringify({ command: "ls" }), "ok", "success", "ls"),
        ])
      );
      expect((view.root.querySelector(".toolcard-group-elapsed") as HTMLElement).textContent).toBe("0.7s");
    });

    it("全员无时源（历史重放）→ 组头零耗时显示（不杜撞）+ :empty 零占位 CSS 契约", () => {
      const view = mount(
        asstMessage([
          toolBlock("bash", "c1", JSON.stringify({ command: "ls" }), "ok"),
          toolBlock("bash", "c2", JSON.stringify({ command: "ls" }), "ok"),
        ])
      );
      expect((view.root.querySelector(".toolcard-group-elapsed") as HTMLElement).textContent).toBe("");
      const css = read("webview/styles/styles.css");
      expect(css).toMatch(/\.toolcard-group-elapsed:empty\s*\{[^}]*display:\s*none/);
    });
  });
});

describe("Issue #89 ③ 组头新段 CSS 契约（静态源断言；jsdom 无布局引擎，#D-10 同口径）【#110 重锚：chips 族】", () => {
  const css = read("webview/styles/styles.css");

  it("【#110 重锚】chip 零 color 声明（色系归 chip opacity 分级）+ 摘要位截断机制对齐 .toolcard-summary", () => {
    const chipRule = (css.match(/\.toolcard-group-chip\s*\{[^}]*\}/) ?? [""])[0];
    expect(chipRule).not.toBe("");
    expect(chipRule).not.toMatch(/color\s*:/);
    const summaryRule = (css.match(/\.toolcard-group-summary\s*\{[^}]*\}/) ?? [""])[0];
    for (const decl of ["overflow:\\s*hidden", "text-overflow:\\s*ellipsis", "white-space:\\s*nowrap", "flex:\\s*1"]) {
      expect(summaryRule, `声明 ${decl} 未命中`).toMatch(new RegExp(decl));
    }
  });

  it("图标集合容器 inline-flex + 组头新段零裸色零 --vscode- 直引（token 纪律延续；【#110 重锚】扫描锄点随段注释迁移——styles.css 该域 issue 号裸号书写避三位 hex 误伤）", () => {
    const iconsRule = (css.match(/\.toolcard-group-icons\s*\{[^}]*\}/) ?? [""])[0];
    expect(iconsRule).toMatch(/display:\s*inline-flex/);
    // 【#110 重锚】扫描锄点 = 聚合段（v2 注释位；原 "Issue #89 聚合升级" 锚随段首注释重写迁移）
    const section = css.slice(css.indexOf("Issue #89 聚合升级 → Issue 110 聚合 v2"));
    expect(section).not.toBe("");
    expect(section).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(section).not.toMatch(/--vscode-/);
  });
});
