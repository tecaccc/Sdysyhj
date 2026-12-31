// Issue #69 ②排版体系单测（TASK-042 视觉精修四连第 2 项）：五档字阶 token + 全量采用 +
// 字重 500/600 两档语义 + 字距微调 .01em + 正文行高 1.7。人类指令「全部解决」视觉四连第 2 项，
// Issue #69 正文为权威规格（五档字阶/字重两档/字距/行高 1.7）。
//   ① 五档字阶 token 定义存在 + 系数锚定（Issue #106 相对化重锚：0.77/0.85/0.92/1.0/1.08
//     ——R-40 判据解耦；原 10/11/12/13/14 绝对值锚随 Issue #106 字阶相对化退役）：五 token
//     逐名定义于 :root、恰一处定义（重复定义 = 后值静默覆盖风险）；档值以基号系数计算式锚定
//     （基号 --sd-font-size 单源，五档 var() 计算链全联动——基号一动全阶等比），字重两档
//     （semibold 600 / medium 500）、字距 0.01em、行高 1.7 同口径字面锚——不 import 实现
//     导出常量，css 源文本为唯一被测输入（#D-10 同口径静态源断言，先例 = design-tokens /
//     visual-color-weight）。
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
//   docs/tasks/TASK-042-visual2-typography.md §4 + TASK-063-batchG2-final.md §5）：
//   变异 1「去 token 回退散写」= styles.css 回退 69 号全部改动（71 处硬编码字号全量复活）→
//     ①②③④全红（token 缺失 / 硬编码清零哨兵破裂 / 字重裸数字复活 / 行高字面锚断裂）；
//   变异 2「档值漂移」（Issue 106 重锚：绝对值面已退役→系数面）= :root --sd-font-sm 系数
//     0.85 → 0.86（单值篡改）→ ① 红（系数锚定捕获，R-40 判据解耦实证：档值漂移零依赖实现
//     常量恒真面）；
//   变异 3「mono 基号解链」（Issue 106）= 代码文本面回退 --sd-font-md 直引 → 106 节
//     mono-size 消费锚红（语义解链：代码字号独立可控面丢失）。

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
  // 【批 P13/#208】Pendant 实测字面档（会话弹层行形态：580 标题/650 分组标签 + .035em 字距）
  "--sd-font-title",
  "--sd-font-label",
  "--sd-letter-spacing-label",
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

  it("五档字阶系数锚定（Issue #106 相对化重锚；R-40 口径测试侧字面量）：xs 0.77 / sm 0.85 / md 0.92 / lg 1.0（基号） / xl 1.08", () => {
    expect(rootBlock).toMatch(/--sd-font-xs:\s*round\(calc\(var\(--sd-font-size\) \* 0\.77\), 1px\)/);
    expect(rootBlock).toMatch(/--sd-font-sm:\s*round\(calc\(var\(--sd-font-size\) \* 0\.85\), 1px\)/);
    expect(rootBlock).toMatch(/--sd-font-md:\s*round\(calc\(var\(--sd-font-size\) \* 0\.92\), 1px\)/);
    expect(rootBlock).toMatch(/--sd-font-lg:\s*round\(var\(--sd-font-size\), 1px\)/); // body = 基号（系数 1.0）
    expect(rootBlock).toMatch(/--sd-font-xl:\s*round\(calc\(var\(--sd-font-size\) \* 1\.08\), 1px\)/);
    // 基号单源：:root 内 --sd-font-size 定义 = 宿主基档引用（基础映射层口径保持）
    expect(rootBlock).toMatch(/--sd-font-size:\s*var\(--vscode-font-size\)/);
  });

  it("字重两档 + 字距 + 行高字面锚：semibold 600 / medium 500 / .01em / 1.55（【批 P10/#209 重锚】1.7 → 1.55：正文档收紧——token 值调整定夺留痕 tokens.css 批 P10 节）", () => {
    expect(rootBlock).toMatch(/--sd-font-semibold:\s*600/);
    expect(rootBlock).toMatch(/--sd-font-medium:\s*500/);
    expect(rootBlock).toMatch(/--sd-letter-spacing:\s*0\.01em/);
    expect(rootBlock).toMatch(/--sd-line-height-body:\s*1\.55/); // 【批 P10 重锚（#209 方案 2）】1.7 → 1.55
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

  it("五档消费算术自洽：xs 17 / sm 37 / md 19 / lg 1 / xl 1 = 75（【批 M3b 重锚（TASK-077）】sm 36→37 + md 18→19：图省略占位 + 未知工具富渲染输出域；【批 M1 重锚（TASK-074）】xs 16→17：132 不可用置顶警示行 .model-item-warn font-size xs +1；#73 头部钮 SVG 化：字符钮 font-size 面退役，xl 消费 2→1；#78 模型行元信息 chip 新增 xs 一处；TASK-056 #89：组头计数徽标 xs +1 + 总耗时/展开段 sm +2；TASK-057 #85：插话自绘行 .send-mode-item md +1 + .send-mode-item-desc xs +1；【#86 重锚】#session-sidebar-title 随侧栏整体退役 sm -1（37→36）；【Issue #106 重锚】代码文本面 mono 改道 md -3（21→18）；【#107 重锚】.status-line 规则随状态行整行退役 sm -1（36→35）；【#110 重锚】计数徽标 xs 消费随分布 chips 升级迁位：.toolcard-group-count -1 + .toolcard-group-chip/.toolcard-group-icons-more +2（15→16）；【#125 重锚】sm 35→36：.message-error-hint font-size sm +1）", () => {
    const count = (token: string): number =>
      (componentRules.match(new RegExp(`font-size:\\s*var\\(${token}\\)`, "g")) ?? []).length;
    expect(count("--sd-font-xs")).toBe(21); // 【批 P13/#208 重锚】20→21：会话弹层行形态重定——.session-item-meta 次行退役（xs -1）+ .session-group-label xs→sm（650 字重 .035em 字距档）+ 行尾 .session-item-count/.session-item-rename xs +2 + ▾ chevron xs +1 // 【批 P2 重锚（TASK-089/#189）】19→20：@file-menu 树目录行展开指示 ::after 字号 xs +1（aria-expanded 三角字形——mono 辅助指示） // 【批 M5 重锚（TASK-079）】17→19：#172 ghost Tab 徽章 + #171 图片占位标记 font-xs +2 // 【批 M1 重锚】16→17：.model-item-warn 警示行字号 xs +1（132）
    // 【#86 重锚】37 → 36：#session-sidebar-title（会话标题行）随侧栏形态整体退役；
    // 其余 sm 消费面零增减（.session-empty 等迁移面改名不改档）。
    // 【#107 重锚】36 → 35：.status-line（状态行 font-sm 消费）随状态行整行退役。
    expect(count("--sd-font-sm")).toBe(45); // 【批 P13/#208 重锚】42→45：会话弹层行形态重定——.session-group-label sm +1 + 工作区次行 .session-item-ws + 步骤预览行 .session-item-step sm +2 // 【批 P11 重锚（TASK-103）】41→42：.composer-progress-goal 进度行目标胶囊字号 sm +1（#204 ⑤ 浮卡上进度行） // 【批 P6 重锚（TASK-093/#198）】40→41：.usage-run-elapsed 会话轮耗时秒表附段字号 sm +1（与 .toolcard-elapsed / .toolcard-group-elapsed 计时显示族三面同档） // 【批 L 重锚（TASK-081/#175）】39→40：.model-menu-locknote 提示行字号 sm +1（运行中锁定提示行——Issue #175 信令重设计） // 【批 M5 重锚（TASK-079）】37→39：#170 右键菜单分组标签/条目 font-sm +2 // 【#125 重锚】35→36：.message-error-hint font-size sm +1；【批 M3b 重锚（TASK-077）】36→37：.md-img-omitted 图片省略占位字号 sm +1
    // 【#86 重锚】22 → 21：#session-sidebar-toggle（折叠钮）随侧栏形态整体退役；
    // .session-item 迁移面改名不改档（md 消费保持）。
    // 【Issue #106 重锚】21 → 18：三处代码文本面 mono 载体（.md pre.code-block 组块/
    // .toolcard-diff/.shell-result-output）font-size 由 --sd-font-md 直引改道
    // --sd-font-mono-size（代码字号独立可控——null 默认同值，渲染零漂移）；设置屏
    // stepper 控件（.settings-stepper-btn/.settings-stepper-input）为 UI 控件面保持 md 档。
    expect(count("--sd-font-md")).toBe(22); // 【批 P13/#208 重锚】20→22：会话弹层搜索行（.session-search-icon/.session-search-input md +2——Pendant .sp-search 实测口径） // 【批 P11 重锚（TASK-103）】19→20：.composer-progress-work 进度行动词短语字号 md +1（#204 ⑤） // 【批 M3b 重锚（TASK-077）】18→19：.toolcard-output-md 未知工具富渲染输出域字号 md +1
    // 【批 M2 重锚（TASK-075 #141）】lg 1→2：.provider-icon-letter 首字母兜底字号走基号档
    // （与品牌 glyph 13 视口同档——Issue #142 尺寸口径收敛面；测试侧字面量 13 锚在
    // provider-icon-chain.test.ts 三消费位 width 断言）。
    expect(count("--sd-font-lg")).toBe(2);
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
    // 【批 M5 重锚（TASK-079）】4 → 6：#169 占位 overlay + #172 ghost 与 #input 排版
    // 同源对齐（输入面镜像文本——基档直引为语义正确面，非散写回退）。
    expect(base.length).toBe(6);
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
    expect(semibold.length).toBe(9); // 【批 P10 重锚（TASK-102/#209）】8→9：.md 标题阶梯 h1-h6 组规则 semibold +1（方案 7 全 600） // 【批 M5 重锚（TASK-079）】7→8：#169 .placeholder-strong 强调段 semibold +1
  });

  it("medium 500 落点：.settings-row-label 正文强调档 + 【#87 重锚】UI 控件族铺开（1 → 9：菜单行名/条目名/钮文本/chip 文本/队列草稿条目）", () => {
    expect(cssRule(".settings-row-label")).toMatch(/font-weight:\s*var\(--sd-font-medium\)/);
    const medium = componentRules.match(/font-weight:\s*var\(--sd-font-medium\)/g) ?? [];
    // Issue #87 ⑤（TASK-058 批次 E）：.settings-row-label 1 → 9（+8）——菜单行名
    // （.send-mode-item-label/.session-item-title/.session-new-label）+ 钮文本
    // （.model-selector）+ chip 文本（.att-chip/.steer-chip）+ 队列/草稿条目
    // （.queue-item-text/.draft-item-text）；正文与描述文本保持 400（层级靠字重差）。
    // 【#116 重锚】9 → 10：#btn-compact 迁卡改版带文字标签（次级钮文本档入族——
    // 旁挂图标单源时代零 font-weight 面，迁卡整宽动作行文字面与 .model-selector 钮文本同类）。
    expect(medium.length).toBe(11); // 【批 P13/#208 重锚】10→11：会话弹层行形态重定——.session-item-title 580 字面（Pendant 实测档）退役 medium -1 + .session-item-ws/.session-item-step medium +2
  });

  it("正文行高 + 字距 .01em 双联于 .message-body（正文可读性载体；行高档值【批 P10/#209 重锚】1.7 → 1.55）", () => {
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
    expect(monoCarriers.length).toBe(27); // 现值精确锚（漂移即红）【批 P10 重锚（TASK-102/#209）】26→27：共享组块拆分（pre 块面独立规则 + thinking/args/output 基底）font-family 声明 +1（拆分非新增载体） // 【批 P6 重锚（TASK-093/#198）】25→26：.usage-run-elapsed 会话轮耗时秒表附段 mono 载体 +1（复位对锁同步——计时显示族三面 mono 同档） // 【#110 重锚】24→25：.toolcard-group-label 随单名计数面退役 -1，.toolcard-group-chip/.toolcard-group-icons-more +2（对锁同步保持）
    expect(resets.length).toBe(27);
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
  it("应用面计数：var(--sd-letter-spacing) 引用 12 处（【#107 重锚】14→13 状态行退役；【#109/#110 重锚】13→12：.usage-line 随常驻文本退役、.toolcard-group-count 随计数徽标升级退役，.toolcard-group-chip 承接新增——载体退役/迁位非铺开面回退）", () => {
    const refs = componentRules.match(/letter-spacing:\s*var\(--sd-letter-spacing\)/g) ?? [];
    // Issue #87 下限锚（方案节「目标应用面 ≥8 处（静态断言下限锚定）」）+ 精确现值锚：
    // .message-body 1（#69 正文）+ 铺开 11——.message-time/.toolcard-status/
    // .toolcard-elapsed/.toolcard-section-label/.paste-badge/.model-item-chip/
    // .toolcard-group-chip【#110 迁位】/.settings-scope-badge/.model-group-label + #86 迁移面
    // .session-item-meta/.session-group-label。【#109 重锚】.usage-line 随常驻文本退役（圆环
    // 零文本面）；【#110 重锚】.toolcard-group-count → .toolcard-group-chip 承接（分布 chips
    // 迁位非回退），下限锚不动。
    expect(refs.length).toBeGreaterThanOrEqual(8); // Issue 下限锚
    expect(refs.length).toBe(11); // 【批 P13/#208 重锚】12→11：会话弹层行形态重定——.session-item-meta 退役（-1，工作区次行 .session-item-ws 承接 +1）+ .session-group-label 改道 --sd-letter-spacing-label（Pendant 实测 .035em 档——批 P13 新 token，非铺开面回退）
  });

  it("微标签代表面逐规则锚（时间戳/会话次行/节标签/徽标四类代表；【#107 重锚】状态行代表位随载体退役 → .session-item-meta 同档小字面承接）", () => {
    expect(cssRule(".message-time")).toMatch(/letter-spacing:\s*var\(--sd-letter-spacing\)/);
    expect(cssRule(".session-item-ws")).toMatch(/letter-spacing:\s*var\(--sd-letter-spacing\)/); // 【批 P13/#208 重锚】会话次行载体迁移（.session-item-meta 随行形态重定退役 → 工作区次行 .session-item-ws 同档小字面承接）
    expect(cssRule(".toolcard-section-label")).toMatch(/letter-spacing:\s*var\(--sd-letter-spacing\)/);
    expect(cssRule(".model-item-chip")).toMatch(/letter-spacing:\s*var\(--sd-letter-spacing\)/);
  });
});

describe("Issue #87 ④ UI 行高分档（--sd-leading-ui 1.4 / --sd-leading-compact 1.45）", () => {
  it("两 token 定义于 :root + 档值字面锚（1.4 / 1.45；正文 1.55【批 P10/#209 重锚】原 1.7 随正文档收紧）", () => {
    expect(rootBlock).toMatch(/--sd-leading-ui:\s*1\.4/);
    expect(rootBlock).toMatch(/--sd-leading-compact:\s*1\.45/);
    expect(rootBlock).toMatch(/--sd-line-height-body:\s*1\.55/); // 【批 P10 重锚（#209 方案 2）】正文档 1.7 → 1.55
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
    expect(ui.length).toBe(9); // 【批 M5 重锚（TASK-079）】7→9：#169 占位 overlay + #172 ghost 行高与 #input 同源（ui 档对齐）+2
    // compact 1.45（列表条目）：#86 迁移面 .session-item + .queue-item + .draft-item-text。
    expect(compact.length).toBe(3);
    expect(ui.length + compact.length).toBeGreaterThanOrEqual(8); // 两档铺开下限锚（分档合计）
  });

  it("正文行高档不可被分档面回退（.message-body 双联保持——#69 断言零放宽承接；档值 1.55 批 P10/#209 重锚）", () => {
    const body = (css.match(/\n\.message-body\s*\{[^}]*\}/) ?? [""])[0];
    expect(body).toMatch(/line-height:\s*var\(--sd-line-height-body\)/);
    expect(body).toMatch(/letter-spacing:\s*var\(--sd-letter-spacing\)/);
  });
});

describe("Issue #87 ⑤ UI 字重 500 铺开（上面 ③ 域重锚承接：9 处）", () => {
  it("UI 控件族铺开面逐规则代表锚（菜单行名/条目名/钮文本/chip 文本四类代表）+ 计数 9", () => {
    expect(cssRule(".session-item-title")).toMatch(/font-weight:\s*var\(--sd-font-title\)/); // 【批 P13/#208 重锚】条目名 580 实测档（--sd-font-title token 承载）
    expect(cssRule(".send-mode-item-label")).toMatch(/font-weight:\s*var\(--sd-font-medium\)/);
    expect(cssRule(".model-selector")).toMatch(/font-weight:\s*var\(--sd-font-medium\)/);
    expect(cssRule(".att-chip")).toMatch(/font-weight:\s*var\(--sd-font-medium\)/);
    expect(cssRule("#btn-compact")).toMatch(/font-weight:\s*var\(--sd-font-medium\)/); // 【#116】迁卡钮文本代表
    const medium = componentRules.match(/font-weight:\s*var\(--sd-font-medium\)/g) ?? [];
    expect(medium.length).toBe(11); // 【批 P13/#208 重锚】10→11：会话弹层行形态重定——.session-item-title 580 字面（Pendant 实测档）退役 medium -1 + .session-item-ws/.session-item-step medium +2 // 精确计数（1 + 8 重锚 +【#116】迁卡压缩钮 +1，见 ③ 域注记）
    // 正文与描述文本保持 400：无新增裸 font-weight 数字（白名单域外清零保持）
    expect(componentRules).not.toMatch(/font-weight:\s*\d+/);
  });
});

// ---------- Issue #106（批 G2）：字阶相对化 + mono 基号（基号一动全阶联动 / 代码字号独立可控） ----------
// 权威 = Issue #106 方案节（系数 0.77/0.85/0.92/1.0/1.08 + mono 基号默认 = 界面 md 档）；
// P-18 判据解耦：系数/默认链/消费面均测试侧字面量锚定，不 import 实现导出常量。
// P-10 变异自证红点（/tmp 备份→变异→定向跑→还原，留痕 docs/tasks/TASK-063-batchG2-final.md §5）：
//   变异 C「系数漂移」= 0.85 → 0.86 → 系数锚红；变异 D「mono 解链」= --sd-font-mono-size
//   定义删除断链 → mono 锚红（消费面回退 :root 未定义 = 代码字号失控面）。
// 「零裸色」扫描段兼容锚（本节末 it）：字阶改造区零新增裸色值 + 3 位 issue 号井号纪律锚
// （styles.css 注释 issue 号不带井号——#105 预研陷阱口径：3 位十六进制样 issue 号会被
// 零裸色扫描 /#[0-9a-fA-F]{3,8}\b/ 误伤，103/106 号注释一律裸号书写）。

describe("Issue #106 字阶相对化全阶联动 + mono 基号（基号单源 + var() 计算链 + 代码文本面消费）", () => {
  it("全阶联动链：五档定义全部以 var(--sd-font-size) 计算（基号一动全阶等比——回退绝对 px 即红）", () => {
    const tierRefs = rootBlock.match(/--sd-font-(?:xs|sm|md|lg|xl):\s*[^;]*var\(--sd-font-size\)[^;]*;/g) ?? [];
    expect(tierRefs.length, "五档 var() 计算链").toBe(5);
  });

  it("mono 基号 token：恰一处定义 + 默认链 = 界面 md 档（null 继承语义锚 = 本仓既有 mono 档位） + 消费面 3 处", () => {
    expect(rootBlock).toMatch(/--sd-font-mono-size:\s*var\(--sd-font-md\)/);
    const defs = css.match(/\n\s*--sd-font-mono-size:/g) ?? [];
    expect(defs.length, "--sd-font-mono-size 定义处").toBe(1);
    const refs = componentRules.match(/font-size:\s*var\(--sd-font-mono-size\)/g) ?? [];
    expect(refs.length, "代码文本面消费处").toBe(4); // 回退 md 直引即红——独立可控面解链哨兵 // 【批 P10 重锚（TASK-102/#209）】3→4：pre 块面拆出独立规则（.md pre.code-block 独立形态）font-size 声明随拆分 +1（拆分非解链——消费面语义不变）
  });

  it("代码文本面逐规则锚（mono 基号消费面）+ UI 控件面保持界面字阶（代码字号不劫持控件）", () => {
    // 多选择器组块规则（.md pre.code-block, .thinking-text, ...）为跨行选择器清单——cssRule
    // 单选择器锚不适用，取组块首选择器起至规则体末的定向切片断言。
    const codeBlockGroup = (css.match(/\.md pre\.code-block[\s\S]*?\{[^}]*\}/) ?? [""])[0];
    expect(codeBlockGroup, "代码块/thinking/工具参数/输出 组块规则").not.toBe("");
    expect(codeBlockGroup).toMatch(/font-family:\s*var\(--sd-font-mono\)/);
    expect(codeBlockGroup).toMatch(/font-size:\s*var\(--sd-font-mono-size\)/);
    expect(cssRule(".toolcard-diff")).toMatch(/font-size:\s*var\(--sd-font-mono-size\)/);
    expect(cssRule(".shell-result-output")).toMatch(/font-size:\s*var\(--sd-font-mono-size\)/);
    expect(cssRule(".settings-stepper-btn")).toMatch(/font-size:\s*var\(--sd-font-md\)/);
    expect(cssRule(".settings-stepper-input")).toMatch(/font-size:\s*var\(--sd-font-md\)/);
  });

  it("「零裸色」扫描段兼容锚：字阶改造区零新增裸色值 + 3 位 issue 号井号纪律（#105 预研陷阱口径承接）", () => {
    // :root 整体为裸色 fallback 的合法 token 定义区（#53 验收口径）——本锚收窄至本批字阶
    // 改造子区（五档 + mono 基号定义段）：声明面零色值字面量（改造不触色值哨兵）。
    const tierZoneStart = css.indexOf("排版体系");
    const tierZone = css.slice(tierZoneStart >= 0 ? tierZoneStart : 0, css.indexOf("--sd-font-semibold"));
    expect(tierZone, "字阶改造子区在位").toContain("--sd-font-mono-size");
    expect(stripComments(tierZone)).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    for (const rule of [
      (css.match(/\.md pre\.code-block[\s\S]*?\{[^}]*\}/) ?? [""])[0],
      cssRule(".toolcard-diff"),
      cssRule(".shell-result-output"),
    ]) {
      expect(stripComments(rule), "mono 改道规则体").not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    }
    expect(componentRules).not.toMatch(/font-size:\s*\d+px/); // #69 ② 裸 px 字号哨兵保持（本批零新增绝对字号）
    expect(css).not.toMatch(/#10[36]\b/); // 103/106 号注释井号纪律锚（styles.css 全文零井号 3 位 issue 号）
  });
});
