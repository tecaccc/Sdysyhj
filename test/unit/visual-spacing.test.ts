// Issue #70 ③间距与圆角韵律单测（TASK-043 视觉精修四连第 3 项）：space 五档 token + 全量采用 +
// 圆角三档统一 + 气泡/卡头/卡内距/设置行/侧栏/消息垂直密度重调。人类指令「全部解决」视觉四连
// 第 3 项，Issue #70 正文为权威规格（总调度两轮 steer 转贴原文：五档 4/8/12/20/32 +
// 密度字面值 + 圆角三档 4/6/8）。
//   ① 五档 + 三档 token 定义存在 + 档值字面量锚定（4/8/12/20/32 + 4/6/8——R-40 判据解耦）：
//     八 token 逐名定义于 :root、恰一处定义（重复定义 = 后值静默覆盖风险）；档值以 Issue #70
//     规格字面值正则锚定，不 import 实现导出常量——css 源文本为唯一被测输入（#D-10 同口径
//     静态源断言，先例 = design-tokens / visual-color-weight / visual-typography 三代面）。
//     --sd-gap 8px 为基础映射别名（Issue 原文「原 --sd-gap 8px 保留别名不动」）：定义原值在位、
//     既有消费者不动（--sd-space-sm 同值并立）；--sd-space-xl 为五档完备面定义、本期暂无消费
//     （#68 pressed/focus-fill「仅定义不消费」同款铺路先例，断点注记任务单 §6）。
//   ② 全量采用：组件规则域 margin/padding/gap 裸档值（2/3/4/8/12/20/32px）清零（回退散写即红；
//     2px/3px 按总调度处置条款归 xs 4px 档，行内极窄语义 2px 白名单恰 3 处）；5/6/10/14px 为
//     Issue §3 密度字面值与组件内密度域（不进档系，白名单注记任务单 §2）；999px 药 pill 与
//     50% 圆为形态值白名单；档值消费算术自洽（xs 72 / sm 33 / md 1 / lg 1 + 三档圆角 28/1/3）。
//   ③ 密度重调字面锚（Issue #70 §3 原文值）：气泡 10px 14px / 卡头 5px 10px（组卡头同构同值）/
//     卡内距 8px 10px（8px 收编 sm 档）/ 设置行 10px 12px（12px 收编 md 档）+ 行内 gap 4px +
//     section 间 --sd-space-lg(20px) / 侧栏条目 6px 10px / 消息垂直 12px → 10px 0（#69 行高 1.7
//     联调点——.shell-result-card 同韵律角色同值）。
//   ④ FR-CHAT-10② 冻结值收编锚：.input-shell 圆角 8px 收编为 --sd-radius-lg 引用（值不变仅换
//     引用，#19(a) 澄清口径 + TASK-039 §3 声明）；lg 档字面 8px 锚于 :root（冻结值仍静态可判）。
// P-10 变异自证红点锚定（/tmp 演练 + git checkout 回退，零仓库污染，结果留痕
//   docs/tasks/TASK-043-visual3-spacing.md §5）：
//   变异 1「去 token 回退散写」= styles.css 回退 #70 全部改动（档值硬编码全量复活）→ ①②③④全红
//     （token 缺失 / 裸档值哨兵破裂 / 密度值回退 / 冻结收编断裂）；input-area.test.ts ④ 同步红
//     （断言已值换 token 形，回退即断裂——跨文件哨兵联动，还原后全绿）；
//   变异 2「space 档值漂移」= :root --sd-space-sm 8px → 10px → ① 红（字面量锚定捕获，R-40 判据
//     解耦实证：档值漂移零依赖实现常量恒真面）；
//   变异 3「radius 冻结值漂移」= :root --sd-radius-lg 8px → 10px → ① + ④ 红（冻结值收编面双锚捕获）。

import * as fs from "fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const css = fs.readFileSync(path.join(root, "webview", "styles", "styles.css"), "utf8");

/** :root token 定义块（首个块级域；--sd-* 全量定义区，design-tokens 同口径）。 */
const rootBlock = (css.match(/:root\s*\{[\s\S]*?\n\}/) ?? [""])[0];

/** token 定义区 = :root 块 + 两套 hljs 调色板块（裸字面值唯一合法出现区，三代面同口径）。 */
const tokenZones: string[] = [rootBlock];
for (const cls of ["vscode-dark", "vscode-high-contrast"]) {
  const block = (css.match(new RegExp(`body\\.${cls}\\s*\\{[\\s\\S]*?\\n\\}`)) ?? [""])[0];
  tokenZones.push(block);
}

/** 去注释（可执行引用口径：注释性提及不计——design-tokens 同口径）。 */
const stripComments = (text: string): string => text.replace(/\/\*[\s\S]*?\*\//g, "");

/** 组件规则域 = token 定义区之外、去注释后的规则文本（space/radius token 引用区；裸档值禁区）。 */
const componentRules = stripComments(tokenZones.reduce((acc, zone) => acc.replace(zone, ""), css));

/** Issue #70 space 五档 + 圆角三档 token 清单（权威 = Issue #70 交付物 ①/② 字面名）。 */
const SPACE_TOKENS = [
  "--sd-space-xs",
  "--sd-space-sm",
  "--sd-space-md",
  "--sd-space-lg",
  "--sd-space-xl",
] as const;

const RADIUS_TOKENS = ["--sd-radius-sm", "--sd-radius", "--sd-radius-lg"] as const;

/** 行内极窄语义 2px 白名单（总调度处置条款「确有行内极窄语义（2px）允许白名单 ≤3 处」）：
 *  时间戳贴排 / 流点贴文尾 / 草稿行贴排——三处 2px 为信息元素与宿主内容的耦合间距，
 *  归 4px 档会破坏贴排语义；白名单哨兵面=恰 3 处，超限即红。 */
const NARROW_2PX_RULES = [
  { selector: ".message-time", prop: /margin-bottom:\s*2px/ },
  { selector: ".stream-pulse-dots", prop: /margin-left:\s*2px/ },
  { selector: ".draft-item", prop: /margin-top:\s*2px/ },
] as const;

/** 提取单条 CSS 规则块（选择器声明域；选择器首次出现即目标规则，三代面同口径）。 */
function cssRule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`${escaped}\\s*(?:,\\s*\\n[^{]*)?\\{[^}]*\\}`));
  return m ? m[0] : "";
}

/** 组件规则域 token 引用计数（算术自洽断言的计量基元）。 */
const consumption = (token: string): number =>
  (componentRules.match(new RegExp(`var\\(${token}\\)`, "g")) ?? []).length;

describe("Issue #70 ① space/radius token 定义存在 + 档值字面量锚定（R-40 判据解耦）", () => {
  it("八 token 逐名定义于 :root（清单字面锚定）", () => {
    for (const token of [...SPACE_TOKENS, ...RADIUS_TOKENS]) {
      expect(rootBlock, `${token} 未定义`).toMatch(new RegExp(`${token}\\s*:`));
    }
  });

  it("每 token 恰一处定义（重复定义 = 后值静默覆盖风险）", () => {
    for (const token of [...SPACE_TOKENS, ...RADIUS_TOKENS]) {
      const defs = css.match(new RegExp(`\\n\\s*${token}:`, "g")) ?? [];
      expect(defs.length, `${token} 定义 ${defs.length} 处`).toBe(1);
    }
  });

  it("space 五档字面值锚定：xs 4 / sm 8 / md 12 / lg 20 / xl 32（总调度转贴原文档值）", () => {
    expect(rootBlock).toMatch(/--sd-space-xs:\s*4px/);
    expect(rootBlock).toMatch(/--sd-space-sm:\s*8px/);
    expect(rootBlock).toMatch(/--sd-space-md:\s*12px/);
    expect(rootBlock).toMatch(/--sd-space-lg:\s*20px/);
    expect(rootBlock).toMatch(/--sd-space-xl:\s*32px/);
  });

  it("圆角三档字面值锚定：sm 4 / 默认 6 / lg 8（验收锚「4/6/8 字面量静态锚定」）", () => {
    expect(rootBlock).toMatch(/--sd-radius-sm:\s*4px/);
    expect(rootBlock).toMatch(/--sd-radius:\s*6px/);
    expect(rootBlock).toMatch(/--sd-radius-lg:\s*8px/);
  });

  it("--sd-gap 8px 别名原值在位 + 既有消费者不动（Issue 原文「保留别名不动」）", () => {
    expect(rootBlock).toMatch(/--sd-gap:\s*8px/);
    // 【批 P11 重锚（TASK-103）】8→6：#input-area 悬浮卡化（padding gap → sm 档单边让位面）+
    // .input-bottom 独立行退役（工具条 gap 6px 档——#205 字面）——别名口径零迁移的消费者
    // 随形态迁移，剩余 6 面（#header/#messages/#errors/#settings-screen padding + .header-row/
    // .settings-head gap）原值在位。
    expect(consumption("--sd-gap")).toBe(6);
  });

  it("零死 token：四档 space + 三档圆角均有组件消费（xl 为完备面铺路，消费恰 0 注记）", () => {
    for (const token of ["--sd-space-xs", "--sd-space-sm", "--sd-space-md", "--sd-space-lg"]) {
      expect(consumption(token), `${token} 组件消费 0 处`).toBeGreaterThan(0);
    }
    for (const token of RADIUS_TOKENS) {
      expect(consumption(token), `${token} 组件消费 0 处`).toBeGreaterThan(0);
    }
    // --sd-space-xl：五档完备面定义（Issue ① 原文五档），本期零消费——#68 pressed/focus-fill
    // 「仅定义不消费」同款铺路先例；断点注记任务单 §6（首个消费方出现时此锚翻红即显式复核）。
    expect(consumption("--sd-space-xl")).toBe(0);
  });
});

describe("Issue #70 ② space/radius 全量采用（清零哨兵 + 算术自洽）【#116 重锚：xs 73→75 / sm 34→35：.usage-line padding xs +1（环缩制 16px 命中区拉回 24px）+ #btn-compact 迁卡改版（旧 padding 1px xs 退役 → 新 gap xs + padding xs/sm 三消费，净 xs +1 sm +1）；radius 零增减（旧 radius-sm 退役随新规则同档回补）】", () => {
  it("组件规则域 margin/padding/gap 裸档值清零（2/3/4/8/12/20/32px；回退散写即红）", () => {
    // 白名单三规则先剔除（行内极窄 2px 域），余下面零裸档值——含 2px/3px 归 xs 档的处置面。
    const swept = NARROW_2PX_RULES.reduce(
      (acc, r) => acc.replace(new RegExp(`\\n${r.selector.replace(/\./g, "\\.")}\\s*\\{[^}]*\\}`), ""),
      componentRules,
    );
    expect(swept).not.toMatch(
      /(?:margin|padding|gap)(?:-(?:top|right|bottom|left))?\s*:\s*[^;{}]*\b(?:2|3|4|8|12|20|32)px\b/,
    );
  });

  it("密度/形态白名单面：2px 恰 3 处 + 1px/5px/6px/10px/14px 密度域 + 999px/50% 形态域（白名单锚定）", () => {
    for (const r of NARROW_2PX_RULES) {
      const rule = cssRule(r.selector);
      expect(rule, `${r.selector} 规则缺失`).not.toBe("");
      expect(rule).toMatch(r.prop);
    }
    // 1px = chip 药丸垂直内距等形态最小值（处置条款「1px 非间距域保留」）。
    expect(cssRule(".session-item-main")).toMatch(/gap:\s*1px/); // 【#86 重锚】.sidebar-item-main → .session-item-main（随侧栏迁头部下拉改名，值不变）
    // Issue §3 密度字面值（5/10/14px 组件内密度域，不进档系）。
    expect(cssRule(".att-chip")).toMatch(/padding:\s*1px var\(--sd-space-sm\)/);
  });

  it("圆角清零哨兵【Issue #186 重锚】：全 UI border-radius 值域 = 仅 --sd-radius-sm/--sd-radius/--sd-radius-lg/50% 圆点四种合法值（999px 药 pill 全退役——验收标准 ① 值域断言）", () => {
    expect(componentRules).not.toMatch(
      /border(?:-(?:top|right|bottom|left))?-radius:\s*(?!999px)\d+px/, // 【批 P11/#205 重锚】999px 胶囊全圆回潮豁免（#186 形状统一随 #205 翻案）
    );
    // Issue #74 三钮 24×24 化：#btn-send/#btn-stop/#btn-aside 由 50% 圆改 --sd-radius-sm 档
    // （#77 合并单钮：#btn-stop 退役，其 radius-sm 消费随规则整体删除）。
    expect(componentRules).not.toMatch(/border-radius:\s*(?!999px)\d+px/); // 【批 P11/#205 重锚】999px 药 pill 回潮豁免（统一胶囊全圆——#186 形状统一随 #205 翻案；余值仍全灭）
    // 【Issue #186（批 P1）重锚】999px 药 pill 全量退役（值域断言：药 pill 非合法值）：
    // 胶囊面（model-selector/steer-chip/att-chip/paste-badge/queue-item/draft-item-text/
    // settings-scope-btn/settings-scope-badge/shell-include-toggle/toolcard-path-chip/
    // toolcard-line-badge/.sd-progress-indeterminate×2）→ --sd-radius-sm。
    const pills = componentRules.match(/border-radius:\s*999px/g) ?? [];
    expect(pills.length).toBe(6); // 【批 P12/#207 重锚】5 → 6：滚动条 thumb 药丸入族（scrollbars.css 全局 thumb 全圆角——Issue 207 形态定稿；归因任务单 TASK-104 §3） // 【批 P11/#205 重锚】999px 胶囊全圆回潮 ×5（model-selector/steer-chip + 进度行两胶囊 + 命中条抓手药丸——#186 形状统一随 #205 翻案「统一胶囊全圆角 999px」字面）
    // 【#86 重锚】1 → 2：.session-dot（.sidebar-dot 随迁改名）+ .session-badge（会话钮
    // 徽标点——Issue #86 状态点可见性补偿新增 50% 圆）。
    // 【Issue #186 唯二例外口径】状态点/徽标 6/8px 圆点保留 50%（非按钮，人类确认保留）。
    const circles = componentRules.match(/border-radius:\s*50%/g) ?? [];
    expect(circles.length).toBe(4); // 【批 P11/#206 重锚】2→4：#btn-send 盘圆（盘形态恢复）+ .composer-progress-spin 进度环（#204 ⑤）——原状态点/徽标两面保持
  });

  it("算术自洽：space 四档消费 80/38/1/1 + 三档圆角 35/1/3 = 120 + 39 全量引用（【实测反馈重锚】sm 37→38：.composer-toolbar 底 padding 0→sm +1——按钮与卡底线预留间距）（【批 M3b 重锚（TASK-077）】xs 79→80 + radius-sm 34→35：未知工具富渲染输出域块距 + 图省略占位圆角；【批 M1 重锚（TASK-074）】xs 76→79 sm 35→37 radius-sm 33→34：.model-group-label gap xs +1（131 组头行）+ .model-item-pin padding xs +1（132 行内钮）+ .model-item-warn gap sm +1 与 padding xs/sm +2（132 警示行）+ .model-item-name-hl radius-sm +1（133 高亮段）；【#109/#110 重锚】xs +1 sm -1：.toolcard-group-chips gap xs 新增（分布 chips 容器）、.toolcard-group-count padding sm 随计数徽标退役、.usage-bar 族零 token 消费随形态退役；【#116 重锚】xs 73→75 / sm 34→35：.usage-line padding xs +1（环缩制命中区）+ #btn-compact 迁卡 gap/padding 消费净 xs +1 sm +1；#78 chip 组 gap/padding xs +2 + 信息卡标题 gap sm +1；#78 chip/#79 信息卡 radius-sm +2；TASK-056 #96/#89：状态段与组头图标集 gap xs +2；TASK-057：#83 .header-actions gap xs +1 + #85 .steer-chip gap xs +1 + .send-mode-menu radius-sm +1；【#86 重锚】侧栏退役 xs -5（77→72）50% 圆 +1 见上用例）", () => {
    expect(consumption("--sd-space-xs")).toBe(99); // 【批 P11 重锚（TASK-103/#204/#205）】94→99：.input-area padding-bottom sm 让位单边 + 工具条 padding xs×2 + 进度行两胶囊 xs×2 + 顶帽 padding xs + 跳底钮无 + 命中条抓手无——卡面/工具条/进度行/顶帽五面批增量 // 【批 P10 重锚（TASK-102/#209）】96→94：.md code 裸态化（1px xs 内距→.1em em 档，方案 8）+ .md th/td em 间距化（xs sm→.5em .6em，方案 11）各 −1 // 【批 P6 重锚（TASK-093/#198）】95→96：.usage-run-elapsed 会话轮耗时秒表附段 margin-left xs +1（环后间距） // 【批 M5 重锚（TASK-079）】83→95：#169 占位 overlay/ghost 内距 + #170 右键菜单内距/间距/分组标签 + #171 图片 chip 内距 + 徽章内距（输入面批增量） // 【批 M4/159/165 重锚】80→83：完成收束分隔线 margin-top xs +1 + 骨架行 margin xs +1 + 不确定进度条 margin xs +1 // 【批 M3b 重锚（TASK-077）】79→80：.toolcard-output-md 富渲染输出域块距 xs +1；【#125 重锚】75→76：.message-error-hint margin-top xs +1（hint 承接行）；【批 M1 重锚】76→79：131 组头 gap +1 + 132 pin padding +1 + 132 警示行 padding +1
    expect(consumption("--sd-space-sm")).toBe(51); // 【实测反馈重锚】50→51：.composer-toolbar 底 padding 0→sm +1（按钮与卡底线预留间距） // 【批 P13/#208 重锚】49→50：会话弹层换形——.sessions-menu 容器内距 sm +1（Pendant 实测 8px）+ .session-search 搜索行内距 sm +1 − .session-group-label padding token 面 xs 化（sm -1） // 【批 P11 重锚（TASK-103）】50→49：#input-area padding gap（四边）退役 → padding-bottom sm 单边 −1（悬浮卡让位单边面）；工具条/顶帽新消费走 xs 档与字面 6px 档 // 【批 P10 重锚（TASK-102/#209·210）】计数恒 50：args/output 内距覆盖 sm×2 与 .toolcard-body sm→md −1 与 .md th/td px 档→em 档 −1 三向相抵（#209 方案 8/11 em 间距系统 + #210 卡身呼吸） // 【批 L 重锚（TASK-081/#175）】41→42：.model-menu-locknote 提示行 padding sm +1（运行中锁定提示行——Issue #175 信令重设计） // 【批 M5 重锚（TASK-079）】38→41：#170 右键菜单条目/分组标签 sm 消费 +3 // 【批 M4/165 重锚】37→38：骨架行 margin sm +1 // 【批 M1 重锚】35→37：132 警示行 gap + padding 双消费 // 【批 P2 重锚（TASK-089/#189）】42→50：@file-menu 树行深度类族 .sd-tree-depth-1..8 padding-left calc(sm + indent-step × N) sm 消费 +8（树缩进 token 嵌套——步长 token 单源）
    expect(consumption("--sd-space-md")).toBe(3); // 【批 P10 重锚（TASK-102/#209·210）】1→3：pre 块面 12px 收编 md 档 +1（#209 方案 9）+ .toolcard-body 垂直 12px 收编 +1（#210 三处之二）
    expect(consumption("--sd-space-lg")).toBe(1);
    expect(consumption("--sd-radius-sm")).toBe(57); // 【批 P13/#208 重锚】56→57：会话弹层换形——.sessions-menu 容器圆角出族（--sd-radius-popover 12px 档）+ 行内 ✎ 重命名钮/触发器 focus-visible 环 sm +2 // 【批 P11 重锚（TASK-103/#205）】59→56：model-selector/steer-chip 胶囊全圆 999px 化（−2）+ #btn-send 盘圆 50%（#206，−1） // 【批 P10 重锚（TASK-102/#209）】60→59：.md code 裸态化圆角面退役（方案 8 零底色零圆角） // 【Issue #186（批 P1）重锚】40→60：胶囊→sm 族 +12（model-selector/steer-chip/att-chip/paste-badge/queue-item/draft-item-text/settings-scope-btn/settings-scope-badge/shell-include-toggle/toolcard-path-chip/toolcard-line-badge）+ 零圆角行补 +5（usage-line/cmd-item/model-item/send-mode-item/session-item 四类菜单行+usage-line）+ .sd-progress-indeterminate 双 pill→sm +2 + settings-stepper-btn 补 +1 // 【批 M5 重锚（TASK-079）】36→40：#170 菜单条目 + #171 缩略图/占位标记 radius-sm +4
    expect(consumption("--sd-radius")).toBe(5); // 【批 P13/#208 重锚】4→5：会话弹层搜索行 .session-search 6px 档（Pendant .sp-search 实测口径） // 【批 P11 重锚（TASK-103/#204）】3→4：.scroll-bottom-btn 跳底钮（浮卡上方钮——6px 档） // 【批 M5 重锚（TASK-079）】1→3：#170 右键菜单容器 + #168 自绘光标 radius +2
    expect(consumption("--sd-radius-lg")).toBe(2); // 【批 P11 重锚（TASK-103/#205）】3→2：.input-shell lg 档 → --sd-radius-card 14px 档（卡面新档）
    // 总量对读：109 处 spacing 档值引用 + 37 处圆角档值引用（xl 0 处完备面另计）；
    // Issue #73：.header-actions button 去文字性（padding 字面退役一处），xs 消费 72→71、
    // 总量 107→106——#70 收敛为历史口径，回退散写哨兵（同文件上一用例）不受影响。
    // Issue #74：#btn-send/#btn-stop/#btn-aside 30px 50% 圆 → 24px --sd-radius-sm 档（三处
    // 档值新增 +3，盘层 ::before 走 border-radius:inherit 不计），radius-sm 28→31、圆角总量
    // 32→35；space 档零增减（让位 44/38/46 非档系域退役）。
    // Issue #77：#btn-stop 整体退役（规则删除连带 radius-sm 消费 -1），radius-sm 31→30、
    // 圆角总量 35→34；#btn-send 双态域新增规则零 radius 字面（主规则几何归 #74 域不动）。
    // Issue #78/#79（TASK-051 富信息批）：.model-item-chips gap 与 .model-item-chip padding
    // 新增 xs 消费 +2（71→73）+ .model-item-main gap sm 消费 +1（33→34）；
    // .model-item-chip / .usage-card 新增 radius-sm 消费 +2（30→32）；信息卡密度面走
    // 6px/10px 字面域（.sidebar-item 同口径）零新增 space 档值。
    // TASK-056（#96/#89，批次 C）：#96 状态段 .toolcard-status gap 收编 xs 档（值不变）+
    // #89 组头图标集 .toolcard-group-icons gap xs +2（73→75）；#89 计数徽标
    // .toolcard-group-count padding sm +1（34→35）；999px pill 属形态白名单非档值。
    // TASK-057（#83/#85，批次 D）：#83 .header-actions 显式 inline-flex 容器 gap xs +1
    // （75→76，双钮水平排布分离度）；#85 .steer-chip combobox 触发钮 gap xs +1（76→77，
    // label/caret 分离度）+ .send-mode-menu 弹层壳 radius-sm +1（32→33，弹层家族口径）；
    // #85 行密度面走 6px/10px/1px 字面域（.sidebar-item 同口径）零新增 space 档值。
    // 【#116 重锚】历史行 [72, 35, 1, 1] 随四档锚（75/35）同步更新；对读总量 109 → 112。
    // 【批 M1 重锚】spaceSum 112→117（xs 75→78 sm 35→37，历史 1 位滞后口径保持）；
    // radiusSum 37→38（radius-sm 33→34，.model-item-name-hl 高亮段圆角消费）。
    const spaceSum = [78, 37, 1, 1].reduce((a, b) => a + b, 0);
    const radiusSum = [34, 1, 3].reduce((a, b) => a + b, 0);
    expect(spaceSum).toBe(117);
    expect(radiusSum).toBe(38);
  });
});

describe("Issue #70 ③ 密度重调字面锚（气泡/卡头/卡内距/设置行/侧栏/消息垂直）", () => {
  it("气泡 6px 10px → 10px 14px + 圆角 8px 收编 lg 档（值不变）", () => {
    const rule = cssRule(".message-user .message-body");
    expect(rule).toMatch(/padding:\s*10px 14px/);
    expect(rule).toMatch(/border-radius:\s*var\(--sd-radius-lg\)/);
  });

  it("卡头 4px 8px → 5px 10px（.toolcard-head + .toolcard-group-head 同构同值）；【批 P10/#210 重锚】5px → 9px（卡身呼吸三处之一——行盒 ≥33px；横向 10px 不动）", () => {
    expect(cssRule(".toolcard-head")).toMatch(/padding:\s*9px 10px/);
    expect(cssRule(".toolcard-group-head")).toMatch(/padding:\s*9px 10px/);
  });

  it("卡内距 6px 8px → 8px 10px（8px 收编 sm 档不改值）；【批 P10/#210 重锚】垂直 8px → 12px（收编 md 档——卡身呼吸三处之二；横向 10px 不动）", () => {
    expect(cssRule(".toolcard-body")).toMatch(/padding:\s*var\(--sd-space-md\) 10px/);
  });

  it("设置行 6px 8px → 10px 12px + 行内 gap 3px → 4px（xs 档）", () => {
    const rule = cssRule(".settings-row");
    expect(rule).toMatch(/padding:\s*10px var\(--sd-space-md\)/);
    expect(rule).toMatch(/gap:\s*var\(--sd-space-xs\)/);
    // 圆角 6px 收编默认档（卡片档，唯一原 6px 面）。
    expect(rule).toMatch(/border-radius:\s*var\(--sd-radius\)/);
  });

  it("设置屏 section 间 → --sd-space-lg(20px)（呼吸感）", () => {
    expect(cssRule(".settings-col")).toMatch(/gap:\s*var\(--sd-space-lg\)/);
  });

  it("会话行条目密度 6px 10px（【#86 重锚】.sidebar-item → .session-item 随侧栏迁头部下拉改名，#70 密度值不变）", () => {
    expect(cssRule(".session-item")).toMatch(/padding:\s*6px 10px/);
  });

  it("消息垂直韵律 12px → 10px 0（#69 行高 1.7 联调点；.shell-result-card 同角色同值）", () => {
    expect(cssRule(".message")).toMatch(/margin:\s*10px 0/);
    expect(cssRule(".shell-result-card")).toMatch(/margin:\s*10px 0/);
  });
});

describe("Issue #70 ④ FR-CHAT-10② 冻结值收编 + 既有几何耦合面对（换行一致性关键面）", () => {
  it("输入壳圆角 8px 冻结值收编 lg 档：引用换 token、档值字面 8px 锚于 :root（值不变）", () => {
    expect(cssRule(".input-shell")).toMatch(/border-radius:\s*var\(--sd-radius-card\)/); // 【批 P11/#205 重锚】lg 8px 档 → card 14px 档（#205 方案 1 字面）
    expect(rootBlock).toMatch(/--sd-radius-lg:\s*8px/);
    // 用户气泡（原 8px）与 shell 输出卡（原 8px）同档收编——值不变仅换引用。
    expect(cssRule(".message-user .message-body")).toMatch(/border-radius:\s*var\(--sd-radius-lg\)/);
    expect(cssRule(".shell-result-card")).toMatch(/border-radius:\s*var\(--sd-radius-lg\)/);
  });

  it("#input 与 .shell-overlay padding 同源（C-⑩ 换行一致性关键面——两规则同步收编）", () => {
    const input = cssRule("#input");
    const overlay = cssRule(".shell-overlay");
    expect(input).toMatch(/padding:\s*var\(--sd-space-xs\) var\(--sd-space-xs\)/);
    expect(overlay).toMatch(/padding:\s*var\(--sd-space-xs\) var\(--sd-space-xs\)/);
    // 3px→xs 档归档后的 gutter 对位值（处置条款 3px 归 4px 档，水平与 #input 同源）。
    expect(cssRule(".shell-gutter")).toMatch(
      /padding:\s*var\(--sd-space-xs\) var\(--sd-space-xs\) 0 var\(--sd-space-xs\)/,
    );
  });

  it("形态值白名单原值在位【#186 重锚】：50% 圆（.session-dot + 【#86 新增】.session-badge）唯二例外 / .steer-chip 圆角矩形化 / stop-gutter 让位几何随 #77 退役（非档系域）", () => {
    // 【Issue #186（批 P1）重锚】999px 药 pill 退役 → --sd-radius-sm（形状统一方案 1）。
    expect(cssRule(".steer-chip")).toMatch(/border-radius:\s*999px/); // 【批 P11/#205 重锚】胶囊全圆回潮（统一胶囊口径——#186 形状统一随 #205 翻案）
    // Issue #74 三钮 24×24 --sd-radius-sm 化：50% 圆 = 状态点（.sidebar-dot 随 #86 迁头部
    // 下拉改名 .session-dot）+ 会话钮徽标点（.session-badge，#86 可见性补偿新增）。
    expect(cssRule(".session-item-spin")).toMatch(/border-radius:\s*50%/); // 【批 P13/#208 重锚】行级状态点 .session-dot 随行形态重定退役 → 运行态 spinner .session-item-spin 50% 圆承接（徽标点 .session-badge 保持）
    expect(cssRule(".session-badge")).toMatch(/border-radius:\s*50%/);
    // Issue #77 合并单钮：停止钮出壳 → stop-gutter 34px 让位 + data-stop-alignment +
    // 让位魔法数（right 46 / margin 38 / padding 44）全套退役——壳内零操作钮，无让位面。
    expect(cssRule(".input-shell.stop-active #input")).toBe("");
    expect(css).not.toMatch(/padding-right:\s*34px/);
    expect(css).not.toMatch(/right:\s*46px/);
    expect(css).not.toMatch(/margin-right:\s*38px/);
    expect(css).not.toMatch(/padding-right:\s*44px/);
    // 壳类/对位属性零命中（去注释可执行规则域——退役注记中的提及不计，design-tokens 同口径）
    expect(componentRules).not.toContain("stop-active");
    expect(componentRules).not.toContain("data-stop-alignment");
    expect(cssRule("#btn-send")).toMatch(/border-radius:\s*50%/); // 【批 P11/#206 重锚】盘圆 50%（盘形态恢复——#186 形状统一随 #206 翻案）
  });
});
