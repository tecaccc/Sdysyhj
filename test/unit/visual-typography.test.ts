// Issue #69 ②排版体系单测（TASK-042 视觉精修四连第 2 项）：五档字阶 token + 全量采用 +
// 字重 500/600 两档语义 + 字距微调 .01em + 正文行高 1.7。人类指令「全部解决」视觉四连第 2 项，
// Issue #69 正文为权威规格（五档字阶/字重两档/字距/行高 1.7）。
//   ① 五档字阶 token 定义存在 + 字面值锚定（10/11/12/13/14——R-40 判据解耦）：五 token 逐名
//     定义于 :root、恰一处定义（重复定义 = 后值静默覆盖风险）；档值以 Issue #69 规格字面值锚定
//     （xs 10 / sm 11 / md 12 / lg 13 / xl 14），字重两档（semibold 600 / medium 500）、
//     字距 0.01em、行高 1.7 同口径字面锚——不 import 实现导出常量，css 源文本为唯一被测输入
//     （#D-10 同口径静态源断言，先例 = design-tokens.test.ts / visual-color-weight.test.ts）。
//   ② 全量采用：组件规则域 font-size 硬编码清零（71 处全量分派：xs 12 / sm 35 / md 21 /
//     lg 1 / xl 2）；宿主基档 var(--sd-font-size) 四处保留（body/#input/.shell-gutter/
//     .shell-overlay——基础映射层零改动口径，非本批收敛面）。
//   ③ 字重语义 + 正文行高字面锚：600 恒等锚定（semibold token 值 = 600 字面，7 强调面走 token，
//     组件规则域 font-weight 裸数字清零）；500 = 正文强调档（.settings-row-label 落点）；
//     .message-body 行高 1.7 + 字距 .01em 双联；hljs bold（.hljs-section/.hljs-strong）与
//     .att-chip-x、.stream-pulse-dots 字距 2px 为非本批收敛面（hljs 官方主题结构 + 装饰动效）。
//   ④ 收口哨兵：组件规则域 font-size 裸 px 清零（回退散写即红）；四 token（--sd-font-* 五档 +
//     semibold/medium/letter-spacing/line-height）恰一处定义；token 未被引用 = 死 token 禁。
// P-10 变异自证红点锚定（/tmp 演练 + git checkout 回退，零仓库污染，结果留痕
//   docs/tasks/TASK-042-visual2-typography.md §4）：
//   变异 1「去 token 回退散写」= styles.css 回退 #69 全部改动（71 处硬编码字号全量复活）→
//     ①②③④全红（token 缺失 / 硬编码清零哨兵破裂 / 字重裸数字复活 / 行高字面锚断裂）；
//   变异 2「档值漂移」= :root --sd-font-sm 11px → 12px（单值篡改）→ ① 红（字面量锚定捕获，
//     R-40 判据解耦实证：档值漂移零依赖实现常量恒真面）。

import * as fs from "fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const css = fs.readFileSync(path.join(root, "webview", "styles", "styles.css"), "utf8");

/** :root token 定义块（首个块级域；--sd-* 全量定义区，design-tokens.test.ts 同口径）。 */
const rootBlock = (css.match(/:root\s*\{[\s\S]*?\n\}/) ?? [""])[0];

/** token 定义区 = :root 块 + 两套 hljs 调色板块（裸字面值的唯一合法出现区）。 */
const tokenZones: string[] = [rootBlock];
for (const cls of ["vscode-dark", "vscode-high-contrast"]) {
  const block = (css.match(new RegExp(`body\\.${cls}\\s*\\{[\\s\\S]*?\\n\\}`)) ?? [""])[0];
  tokenZones.push(block);
}

/** 去注释（可执行引用口径：注释性提及不计——design-tokens.test.ts 同口径）。 */
const stripComments = (text: string): string => text.replace(/\/\*[\s\S]*?\*\//g, "");

/** 组件规则域 = token 定义区之外、去注释后的规则文本（字阶 token 引用区；裸 px 字号禁区）。 */
const componentRules = stripComments(tokenZones.reduce((acc, zone) => acc.replace(zone, ""), css));

/** Issue #69 五档字阶 + 排版语义 token 清单（权威 = Issue #69 交付物 ① 字面名）。 */
const TYPO_TOKENS = [
  "--sd-font-xs",
  "--sd-font-sm",
  "--sd-font-md",
  "--sd-font-lg",
  "--sd-font-xl",
  "--sd-font-semibold",
  "--sd-font-medium",
  "--sd-letter-spacing",
  "--sd-line-height-body",
] as const;

/** 提取单条 CSS 规则块（选择器声明域；本文件断言面的选择器首次出现即目标规则）。 */
function cssRule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`${escaped}\\s*(?:,\\s*\\n[^{]*)?\\{[^}]*\\}`));
  return m ? m[0] : "";
}

describe("Issue #69 ① 排版 token 定义存在 + 档值字面量锚定（R-40 判据解耦）", () => {
  it("九 token 逐名定义于 :root（清单字面锚定）", () => {
    for (const token of TYPO_TOKENS) {
      expect(rootBlock, `${token} 未定义`).toMatch(new RegExp(`${token}\\s*:`));
    }
  });

  it("每 token 恰一处定义（重复定义 = 后值静默覆盖风险）", () => {
    for (const token of TYPO_TOKENS) {
      const defs = css.match(new RegExp(`\\n\\s*${token}:`, "g")) ?? [];
      expect(defs.length, `${token} 定义 ${defs.length} 处`).toBe(1);
    }
  });

  it("五档字阶字面值锚定：xs 10 / sm 11 / md 12 / lg 13 / xl 14", () => {
    expect(rootBlock).toMatch(/--sd-font-xs:\s*10px/);
    expect(rootBlock).toMatch(/--sd-font-sm:\s*11px/);
    expect(rootBlock).toMatch(/--sd-font-md:\s*12px/);
    expect(rootBlock).toMatch(/--sd-font-lg:\s*13px/);
    expect(rootBlock).toMatch(/--sd-font-xl:\s*14px/);
  });

  it("字重两档 + 字距 + 行高字面锚：semibold 600 / medium 500 / .01em / 1.7", () => {
    expect(rootBlock).toMatch(/--sd-font-semibold:\s*600/);
    expect(rootBlock).toMatch(/--sd-font-medium:\s*500/);
    expect(rootBlock).toMatch(/--sd-letter-spacing:\s*0\.01em/);
    expect(rootBlock).toMatch(/--sd-line-height-body:\s*1\.7/);
  });

  it("每 token 均有组件消费（零死 token；定义不消费 = 悬空面）", () => {
    for (const token of TYPO_TOKENS) {
      const refs = componentRules.match(new RegExp(`var\\(${token}\\)`, "g")) ?? [];
      expect(refs.length, `${token} 组件消费 ${refs.length} 处`).toBeGreaterThan(0);
    }
  });
});

describe("Issue #69 ② 五档全量采用（71 处硬编码收敛）", () => {
  it("组件规则域 font-size 裸 px 清零（回退散写即红；宿主基档零硬编码）", () => {
    expect(componentRules).not.toMatch(/font-size:\s*\d+px/);
  });

  it("五档消费算术自洽：xs 15 / sm 36 / md 21 / lg 1 / xl 1 = 73（#73 头部钮 SVG 化：字符钮 font-size 面退役，xl 消费 2→1；#78 模型行元信息 chip 新增 xs 一处；TASK-056 #89：组头计数徽标 xs +1 + 总耗时/展开段 sm +2；TASK-057 #85：插话自绘行 .send-mode-item md +1 + .send-mode-item-desc xs +1；【#86 重锚】#session-sidebar-title 随侧栏整体退役 sm -1（37→36））", () => {
    const count = (token: string): number =>
      (componentRules.match(new RegExp(`font-size:\\s*var\\(${token}\\)`, "g")) ?? []).length;
    expect(count("--sd-font-xs")).toBe(15);
    // 【#86 重锚】37 → 36：#session-sidebar-title（会话标题行）随侧栏形态整体退役；
    // 其余 sm 消费面零增减（.session-empty 等迁移面改名不改档）。
    expect(count("--sd-font-sm")).toBe(36);
    // 【#86 重锚】22 → 21：#session-sidebar-toggle（折叠钮）随侧栏形态整体退役；
    // .session-item 迁移面改名不改档（md 消费保持）。
    expect(count("--sd-font-md")).toBe(21);
    expect(count("--sd-font-lg")).toBe(1);
    // Issue #73：.header-actions button 由字符钮改图标钮（去文字性），font-size 消费面退役
    // 一处——xl 现余唯一消费 .error-dismiss（保留不变）。#69 的 71 处收敛为历史口径。
    expect(count("--sd-font-xl")).toBe(1);
    // Issue #78（TASK-051 富信息批）：.model-item-chip 新增 xs 消费 1 处（12→13）；
    // 思考次文本/信息卡字号继承父档（.model-selector sm / #input-bottom sm）零新增。
    // TASK-056（#89，批次 C）：组头信息密度新增三处档值消费——.toolcard-group-count 计数
    // 徽标 xs（13→14）+ .toolcard-group-elapsed 总耗时 / .toolcard-group-toggle 展开段
    // sm（35→37，与 .toolcard-elapsed / .toolcard-status 同档对齐）。
    // TASK-057（#85，批次 D）：插话模式自绘弹层行两档新增——.send-mode-item 主行文本
    // md（21→22）+ .send-mode-item-desc 语义说明小字 xs（14→15；.sidebar-item-meta 同口径）。
  });

  it("宿主基档 --sd-font-size 保留四处（body/#input/.shell-gutter/.shell-overlay；基础层不动）", () => {
    const base = componentRules.match(/font-size:\s*var\(--sd-font-size\)/g) ?? [];
    expect(base.length).toBe(4);
    expect(cssRule("body")).toMatch(/font-size:\s*var\(--sd-font-size\)/);
    expect(cssRule("#input")).toMatch(/font-size:\s*var\(--sd-font-size\)/);
    expect(cssRule(".shell-gutter")).toMatch(/font-size:\s*var\(--sd-font-size\)/);
    expect(cssRule(".shell-overlay")).toMatch(/font-size:\s*var\(--sd-font-size\)/);
  });
});

describe("Issue #69 ③ 字重两档语义 + 正文行高字面锚", () => {
  it("semibold 600 恒等锚 + 七强调面走 token（组件规则域 font-weight 裸数字清零；#79 信息卡标题 +1；【#86 重锚】#session-sidebar-title 随侧栏退役 -1（8→7））", () => {
    expect(rootBlock).toMatch(/--sd-font-semibold:\s*600/);
    expect(componentRules).not.toMatch(/font-weight:\s*\d+/);
    const semibold = componentRules.match(/font-weight:\s*var\(--sd-font-semibold\)/g) ?? [];
    // Issue #79（TASK-051）：.usage-card-title 新增 semibold 消费 1 处（7→8）；
    // Issue #86（TASK-058 批次 E）：#session-sidebar-title 随侧栏形态整体退役（8→7）。
    expect(semibold.length).toBe(7);
  });

  it("medium 500 落点：.settings-row-label 正文强调档 + 【#87 重锚】UI 控件族铺开（1 → 9：菜单行名/条目名/钮文本/chip 文本/队列草稿条目）", () => {
    expect(cssRule(".settings-row-label")).toMatch(/font-weight:\s*var\(--sd-font-medium\)/);
    const medium = componentRules.match(/font-weight:\s*var\(--sd-font-medium\)/g) ?? [];
    // Issue #87 ⑤（TASK-058 批次 E）：.settings-row-label 1 → 9（+8）——菜单行名
    // （.send-mode-item-label/.session-item-title/.session-new-label）+ 钮文本
    // （.model-selector）+ chip 文本（.att-chip/.steer-chip）+ 队列/草稿条目
    // （.queue-item-text/.draft-item-text）；正文与描述文本保持 400（层级靠字重差）。
    expect(medium.length).toBe(9);
  });

  it("正文行高 1.7 + 字距 .01em 双联于 .message-body（正文可读性载体）", () => {
    // 独立规则域锚定（行首锚，区别于 .message-user .message-body 复合选择器首次出现面）。
    const body = (css.match(/\n\.message-body\s*\{[^}]*\}/) ?? [""])[0];
    expect(body, ".message-body 独立规则缺失").not.toBe("");
    expect(body).toMatch(/line-height:\s*var\(--sd-line-height-body\)/);
    expect(body).toMatch(/letter-spacing:\s*var\(--sd-letter-spacing\)/);
  });

  it("非收敛面白名单：hljs bold 三处 + .att-chip-x bold + 流点字距 2px（原值在位）", () => {
    expect(cssRule(".hljs-section")).toMatch(/font-weight:\s*bold/);
    expect(cssRule(".hljs-strong")).toMatch(/font-weight:\s*bold/);
    expect(cssRule(".att-chip .att-chip-x")).toMatch(/font-weight:\s*bold/);
    expect(cssRule(".stream-pulse-dots")).toMatch(/letter-spacing:\s*2px/);
  });
});

// ---------- Issue #87（TASK-058 批次 E）：排版舒适度五项收尾静态锚 ----------
// 五项逐项锚（Issue #87 正文为权威规格）：① font-size-adjust 跨平台 x-height 归一（body +
// #input 双锚 + mono 载体复位计数对锁）② font-synthesis 禁合成 ③ 字距铺开 ≥8 处下限锚
// （Issue 原文「静态断言下限锚定」——本处用精确计数 + 下限双锚）④ UI 行高分档两 token
// （1.4/1.45 字面锚 + 分档铺开计数）⑤ UI 字重 500 铺开（上面 ③ 域精确计数 9 处重锚承接）。
// reduce-motion 交互无涉注记：五项均为静态排版属性（无动画/过渡/时长面），与 prefers-
// reduced-motion 降级域零交互——无新增降级块属预期，非缺项。
// P-10 变异自证红点锚定（/tmp 备份→变异→定向跑→还原，逐轮 sha256 核证，留痕
//   docs/tasks/TASK-058-batchE-final.md §5）：① 去 font-size-adjust / ② 去 font-synthesis /
// ③ 字距铺开回退 / ④ 行高分档回退 / ⑤ 字重铺开回退——逐项定向红（本节各锚互斥捕获）。
// P-18 判据解耦：全部断言以 Issue #87 方案节字面值独立锚定（0.5 / none / 0.01em / 1.4 /
// 1.45 / ≥8 下限），css 源文本为唯一被测输入，不 import 实现导出常量。

describe("Issue #87 ① font-size-adjust 跨平台 x-height 归一（body + #input + mono 复位对锁）", () => {
  it("body 与 #input 双锚：font-size-adjust: 0.5（Issue 方案节字面值起步值）", () => {
    expect(cssRule("body")).toMatch(/font-size-adjust:\s*0\.5/);
    expect(cssRule("#input")).toMatch(/font-size-adjust:\s*0\.5/);
  });

  it("mono 载体复位对锁：font-family: var(--sd-font-mono) 载体数 == font-size-adjust: none 复位数（代码区不参与归一——继承拦截零漂移）", () => {
    const monoCarriers = componentRules.match(/font-family:\s*var\(--sd-font-mono\)/g) ?? [];
    const resets = css.match(/font-size-adjust:\s*none/g) ?? [];
    expect(monoCarriers.length).toBe(24); // 现值精确锚（漂移即红）
    expect(resets.length).toBe(24);
    // 对锁：新增 mono 规则不同步复位即红（漂移防护——不匹配数即计数失衡）
    expect(resets.length).toBe(monoCarriers.length);
  });
});

describe("Issue #87 ② font-synthesis: none（禁合成粗体/斜体）", () => {
  it("body 一次性：font-synthesis: none 在位（缺字重时宁可渲染 400 不用算法描边）", () => {
    expect(cssRule("body")).toMatch(/font-synthesis:\s*none/);
    const defs = css.match(/font-synthesis:/g) ?? [];
    expect(defs.length).toBe(1); // 恰一处（body 全站口径）
  });
});

describe("Issue #87 ③ 字距铺开（小字号标签面 ≥8 处——Issue 下限锚 + 精确计数）", () => {
  it("应用面计数：var(--sd-letter-spacing) 引用 14 处（#69 正文 1 + #87 新铺 13：时间戳/徽标/节标签/状态行/卡头 status）", () => {
    const refs = componentRules.match(/letter-spacing:\s*var\(--sd-letter-spacing\)/g) ?? [];
    // Issue #87 下限锚（方案节「目标应用面 ≥8 处（静态断言下限锚定）」）+ 精确现值锚：
    // .message-body 1（#69 正文）+ #87 新铺 13——.message-time/.status-line/.usage-line/
    // .toolcard-status/.toolcard-elapsed/.toolcard-section-label/.paste-badge/.model-item-chip/
    // .toolcard-group-count/.settings-scope-badge/.model-group-label + #86 迁移面
    // .session-item-meta/.session-group-label。
    expect(refs.length).toBeGreaterThanOrEqual(8); // Issue 下限锚
    expect(refs.length).toBe(14); // 精确现值锚（回退即红）
  });

  it("微标签代表面逐规则锚（时间戳/状态行/节标签/徽标四类代表）", () => {
    expect(cssRule(".message-time")).toMatch(/letter-spacing:\s*var\(--sd-letter-spacing\)/);
    expect(cssRule(".status-line")).toMatch(/letter-spacing:\s*var\(--sd-letter-spacing\)/);
    expect(cssRule(".toolcard-section-label")).toMatch(/letter-spacing:\s*var\(--sd-letter-spacing\)/);
    expect(cssRule(".model-item-chip")).toMatch(/letter-spacing:\s*var\(--sd-letter-spacing\)/);
  });
});

describe("Issue #87 ④ UI 行高分档（--sd-leading-ui 1.4 / --sd-leading-compact 1.45）", () => {
  it("两 token 定义于 :root + 档值字面锚（1.4 / 1.45；正文 1.7 既有档保持）", () => {
    expect(rootBlock).toMatch(/--sd-leading-ui:\s*1\.4/);
    expect(rootBlock).toMatch(/--sd-leading-compact:\s*1\.45/);
    expect(rootBlock).toMatch(/--sd-line-height-body:\s*1\.7/); // #69 交付面零回退
    for (const token of ["--sd-leading-ui", "--sd-leading-compact"]) {
      const defs = css.match(new RegExp(`\\n\\s*${token}:`, "g")) ?? [];
      expect(defs.length, `${token} 定义 ${defs.length} 处`).toBe(1);
    }
  });

  it("分档铺开计数：ui 档 7 处（chips/钮/菜单行）+ compact 档 3 处（列表条目）；零死 token", () => {
    const ui = componentRules.match(/line-height:\s*var\(--sd-leading-ui\)/g) ?? [];
    const compact = componentRules.match(/line-height:\s*var\(--sd-leading-compact\)/g) ?? [];
    // ui 1.4（chips/按钮文本/菜单行）：.att-chip/.steer-chip/.model-selector/.cmd-item/
    // .model-item/.send-mode-item + #86 迁移面 .session-new-row。
    expect(ui.length).toBe(7);
    // compact 1.45（列表条目）：#86 迁移面 .session-item + .queue-item + .draft-item-text。
    expect(compact.length).toBe(3);
    expect(ui.length + compact.length).toBeGreaterThanOrEqual(8); // 两档铺开下限锚（分档合计）
  });

  it("正文行高档不可被分档面回退（.message-body 1.7 双联保持——#69 断言零放宽承接）", () => {
    const body = (css.match(/\n\.message-body\s*\{[^}]*\}/) ?? [""])[0];
    expect(body).toMatch(/line-height:\s*var\(--sd-line-height-body\)/);
    expect(body).toMatch(/letter-spacing:\s*var\(--sd-letter-spacing\)/);
  });
});

describe("Issue #87 ⑤ UI 字重 500 铺开（上面 ③ 域重锚承接：9 处）", () => {
  it("UI 控件族铺开面逐规则代表锚（菜单行名/条目名/钮文本/chip 文本四类代表）+ 计数 9", () => {
    expect(cssRule(".session-item-title")).toMatch(/font-weight:\s*var\(--sd-font-medium\)/);
    expect(cssRule(".send-mode-item-label")).toMatch(/font-weight:\s*var\(--sd-font-medium\)/);
    expect(cssRule(".model-selector")).toMatch(/font-weight:\s*var\(--sd-font-medium\)/);
    expect(cssRule(".att-chip")).toMatch(/font-weight:\s*var\(--sd-font-medium\)/);
    const medium = componentRules.match(/font-weight:\s*var\(--sd-font-medium\)/g) ?? [];
    expect(medium.length).toBe(9); // 精确计数（1 + 8 重锚，见 ③ 域注记）
    // 正文与描述文本保持 400：无新增裸 font-weight 数字（白名单域外清零保持）
    expect(componentRules).not.toMatch(/font-weight:\s*\d+/);
  });
});
