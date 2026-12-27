// #113 屎山阈值治理批（R-65）——拆分等价性锚 + 阈值线下守卫。
// 拆分方案：webview/main.ts 设置屏域/会话头部下拉域纯搬运至
//   · webview/main/settingsScreen.ts（原 main.ts :2332-2941）
//   · webview/main/sessionsMenu.ts（原 main.ts :214-226 + :2942-3199）
// 逐字节搬运零行为变更；台账/算术 = docs/tasks/TASK-066-batch113-refactor.md。
// P-18 纪律：判据值 = 本文件字面 pin（不 import 被测实现任何常量）；三断言各自可独立红：
//   ① 阈值线下守卫（R-65 判据字面 3000 行——main.ts 回涨越线即红）；
//   ② 行数守恒算术（拆分后三文件行数之和 = 拆分前 main.ts 3488 + 接线/归因净增 40；锚值
//      随拆分交付实测 pin，后续合法演化时随批刷新并留归因——静默漂移即红）；
//   ③ 域单驻守卫（域函数恰驻一个文件——回拼/复制/误删任一形态即红）。
// P-10 变异自证（/tmp 备份→变异→跑→还原，零仓库污染；演练结果留任务单）：
//   变异 A「去模块 import」= main.ts 删 sessionsMenu import 行 → tsc 红 + 会话域运行时断链红；
//   变异 B「回拼一个域」= sessionsMenu.ts 全量内容回拼进 main.ts → ③ 双驻红 + ② 守恒红；
//   变异 C「模块内删域块」= settingsScreen.ts 删 applySettingsState 函数 → ② 守恒红 + 消费面红。

import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
import { describe, expect, it } from "vitest";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");
const lineCount = (rel: string): number => read(rel).split("\n").length - 1; // 末行换行符不计

// ---------- ① 阈值线下守卫（R-65 拆分阈值判据：单文件 >3000 行；字面 pin 可 grep） ----------
const SPLIT_THRESHOLD_LINES = 3000;

// ---------- ② 行数守恒算术（拆分交付实测 pin；算式见任务单 §等价性算术） ----------
// 【#115/#116/#117 重锚】main.ts 2623 → 2764（+141）：#115 为 CSS 域改动（main.ts 零增量）+
//   #116 圆环缩制 16×16 与压缩钮迁卡（构造注记重写 + renderUsageCard 动作行段 +
//   refreshCompactBtn 标签同步段）+ #117 输入框一行基线与拖拽调高（autoGrowInput 改版 +
//   oneLine/max/clamp/rest/current 五函数 + 拖拽把手 DOM/接线 + boot 归一/恢复 + 持久化字段
//   + applyFontScaleConfig 联动）；其余两文件零改动（625/280 不动）——三文件之和 3528 → 3669。
// 【#120~#124 重锚（TASK-071 批 I）】main.ts 2764 → 2817（+53）：#120 shell 空命令判据收窄
//   （判据声明 + 判据接入 + 派发注记）、#121 队列 sent 守卫与钮禁用（三 handler 守卫 +
//   toast 单源 + mkBtn 禁用行）、#122 valuetext 迁环（构造注记重写 + 空态/有值两挂点注记）、
//   #123 模型钮 aria-label 双承载段、#124 三路径 syncShellOverlay 守卫调用（热更/拖拽/
//   双击复位）；其余两文件零改动（625/280 不动）——三文件之和 3669 → 3722 →【#125/#126】3872。
// 【#127/#128/#129 重锚（批 J，TASK-073）】main.ts 2967 → 2992（+25）：#127 占位条迁入
//   输入区 sticky 槽位（恒驻元素 + begin/end 改 hidden 切换）、#128 模型钮 icon 槽位注入 +
//   refreshHeader/buildItem 接线（渲染/派生面独立成模块 webview/main/providerIconView.ts——
//   与生成产物 providerIcons.ts 均为新模块非三文件域搬运，不入守恒算式）、#129 无 main.ts 面
//   （render/messages.ts 域）；其余两文件零改动（625/280 不动）——三文件之和 3872 → 3897。
const MAIN_TS_LINES = 2976; // 【#176 重锚（TASK-082-batchL-smoothcount）】2916 → 2976（净增 60：增值计数线性插值 usage 弧消费面——usageArcCounter 追赶器 + renderUsageArc/scheduleUsageArcChase/cancelUsageArcChase 三函数 + refreshUsage 插值分支重排 + setRunState 定格 snap 挂点 + import；共享工具新模块驻 webview/render/smoothCounter.ts 不入算式，#128 先例） // 【批 K 重锚（TASK-080）】2907 → 2916（净增 9：#173 跟随滚动增量补偿——applyFollowScroll 增长方向基线 + 决策改道 shouldAdvanceFollowOnRender，纯逻辑驻 followState.ts） // 【批 M5 重锚（TASK-079）】2882 → 2907（净增 25：#166~#172 输入面接线——撤销/缓动/光标/占位符/键位/粘贴路由/ghost 接线面 + 域搬迁净减） // 【批 M4 重锚】2826 → 2882（+56）：157/162 config 消费点 + 165 切换在途槽位 + 弹层编排接线 + 错误域 i18n // 拆分后 webview/main.ts 实测（原拆分前 = 3488；#113 拆分后 2623 →【#115/#116/#117】2764 →【#120~#124】2817 →【#125/#126】2967 →【#127/#128/#129 批 J】2992 →【批 M1 模型菜单域拆出】2698 →【批 M2 #135】2750 →【批 M3a #143/#144】2807 →【批 M3b #153/#151】2826：工作区路径点击委托（document 级一次挂载）+ KaTeX css 入包 import——main.ts 净增 19）
const SETTINGS_SCREEN_LINES = 670; // 【批 M5 重锚（TASK-079）】625 → 670（+45：#168 光标两行 + #172 ghost 开关行——boolean 段选控件形态；既有行/分组/徽标逻辑零触碰） // 拆分后 webview/main/settingsScreen.ts 实测
const SESSIONS_MENU_LINES = 292; // 【批 M5 重锚】零改动（批 M4 态保持） // 【批 M4 重锚】280 → 292（+12）：159 命中 flash + 158 开合编排 + 165 切换反馈接线 // 拆分后 webview/main/sessionsMenu.ts 实测
// 【批 M1（TASK-074）拆分扩容】模型菜单域（#131~#134 增量 + 原域纯搬运）拆出第四模块
// webview/main/modelMenu.ts——①阈值守卫回线下 + ②守恒算式扩为四文件之和 + ③域单驻扩锚。
const MODEL_MENU_LINES = 807; // 【批 L 重锚（TASK-081/#175）】776 → 807（净增 31：#175 提示行三函数 + 翻转挂点接线 + 渲染挂点接线——容器压暗退役/行级锁定保持，功能守卫零触碰） // 【批 M5 重锚】零改动（批 M4 态保持）
/** 【批 M5 域搬迁】队列/草稿域模块（A-⑥/A-⑦ + #166 撤销随草稿面）——main.ts 输入面
 *  批增量回涨越 R-65 阈值 → 队列/草稿域按 #113 拆分纪律整体迁出（新模块入算式）。 */
const COMPOSER_QUEUE_DRAFT_LINES = 370; // 批 M5 搬迁后实测（原驻 main.ts :268-280/:348-370/:1453-1718） // 【批 M4 重锚】751 → 776（+25）：162 模型菜单域 i18n + 165 骨架加载面 + 158 开合编排 // 批 M1 拆分后实测 747 →【批 M2 #135/#140】751：selectModelItem 乐观更新调用 + 行首图标双参消费
// 守恒式：2817 + 625 + 280 = 3722 = 3488（拆分前 main.ts）+ 41（#113 接线/归因新增行：main.ts +17
//   = import 块 11 + 双 seam 注记 6；settingsScreen.ts 头部块+撤销转发函数 +15；sessionsMenu.ts
//   头部块 +9）− 1（原 :3200 分隔空行随拆分退役）+ 141（#115/#116/#117 合法演化净增）
//   + 53（#120~#124 合法演化净增）+ 150（#125/#126 合法演化净增：#125 双通道去重段 + #126 alpha 地板纯函数/boot 段）= 3872；逐行算术 = 任务单 §等价性算术
const EXPECTED_SPLIT_TOTAL_LINES = 5115; // 【#176 重锚（TASK-082-batchL-smoothcount）】5055 → 5115（#176 净增 60：main.ts +60——usage 弧插值消费面四函数/分支/挂点；smoothCounter 新模块驻 webview/render/ 不入算式，#128 先例） // 【批 L 重锚（TASK-081/#175）】5024 → 5055（批 L 净增 31：modelMenu.ts +31——#175 提示行挂/摘三函数 + 双挂点接线；i18n/styles 不入守恒算式（#128 先例）） // 【批 K 重锚（TASK-080）】5015 → 5024（批 K 净增 9：main.ts +9——#173 跟随滚动增量补偿接线；#174 动效编排改造在 webview/render/motion.ts，不入守恒算式（#128 先例）） // 【批 M5 重锚（TASK-079）】4575 → 5015（批 M5 净增 440：main.ts +25 / settingsScreen +45 / composerQueueDraft +370——【批 M1 同构扩容】队列/草稿域搬迁新模块 webview/main/composerQueueDraft.ts 入守恒算式（拆出即守恒）；webview/render/* 新模块（undoHistory/caret/richText/pasteRoute/ghostSuggestion/contextMenu/placeholder/composerPaste/composerContextMenu）与 i18n 不入算式（#128 先例） // 【批 M4 重锚】4482 → 4575（批 M4 净增 93：main.ts +56 / sessionsMenu +12 / modelMenu +25；webview/render/* 与 i18n/motion 新模块不入守恒算式（#128 先例）） // 3897（批 J 后三文件）+ 453（批 M1 净增）+ 56（批 M2 净增：#135 乐观更新/回滚双导出 + renderModelDisplay 提取 + 路由 case + modelMenu 乐观调用与双参消费——main.ts +52 含 R-79 链压缩段 / modelMenu.ts +4）+ 57（批 M3a #143 净增）+ 19（批 M3b #151/#153 净增：main.ts 工作区路径点击委托 +19——KaTeX css import 双行；webview/render/* 改造不入三文件守恒算式（#128 先例））
const ORIGINAL_MAIN_TS_LINES = 3488; // 拆分前基线（wc -l 实测留档任务单；趋势基线 R-65 = 3469 为第 52 轮值，本批开工亲测 3488）

describe("Issue #113 拆分等价性锚（main.ts 凝聚域拆分——R-65 阈值治理）", () => {
  it("① main.ts 在 R-65 拆分阈值线下（>3000 行判据即红——回涨越线防回归）", () => {
    const lines = lineCount("webview/main.ts");
    expect(lines, `webview/main.ts ${lines} 行 ≥ 阈值 ${SPLIT_THRESHOLD_LINES}`).toBeLessThan(SPLIT_THRESHOLD_LINES);
  });

  it("② 行数守恒：三文件之和 = 拆分前 main.ts + 接线/归因净增（静默搬运丢失/复制即红）", () => {
    // 【批 M1 重锚】守恒式扩为四文件之和（modelMenu.ts 入算——拆出即守恒，静默搬运丢失/复制即红）
    // 【批 M5 扩容】守恒式五文件之和（composerQueueDraft.ts 入算——批 M1 modelMenu 同构先例）
    const total =
      lineCount("webview/main.ts") +
      lineCount("webview/main/settingsScreen.ts") +
      lineCount("webview/main/sessionsMenu.ts") +
      lineCount("webview/main/modelMenu.ts") +
      lineCount("webview/main/composerQueueDraft.ts");
    expect(total).toBe(EXPECTED_SPLIT_TOTAL_LINES);
    // 四文件各自在位非空（模块被整体误删即红）
    expect(lineCount("webview/main/settingsScreen.ts")).toBe(SETTINGS_SCREEN_LINES);
    expect(lineCount("webview/main/sessionsMenu.ts")).toBe(SESSIONS_MENU_LINES);
    expect(lineCount("webview/main/modelMenu.ts")).toBe(MODEL_MENU_LINES);
    expect(lineCount("webview/main/composerQueueDraft.ts")).toBe(COMPOSER_QUEUE_DRAFT_LINES);
    expect(lineCount("webview/main.ts")).toBe(MAIN_TS_LINES);
  });

  it("③ 域单驻守卫：两域函数体恰驻各自模块（main.ts 零驻留 + 模块间零复制——回拼即红）", () => {
    const mainSrc = read("webview/main.ts");
    const settingsSrc = read("webview/main/settingsScreen.ts");
    const sessionsSrc = read("webview/main/sessionsMenu.ts");
    // 设置屏域 7 个驻留锚（函数签名 + 域状态声明）
    for (const anchor of [
      "export let settingsRouteActive = false;",
      "function applySettingsState(items: SettingsItemState[], workspaceScopeAvailable: boolean): void {",
      "function enterSettingsRoute(): void {",
      "function exitSettingsRoute(): void {",
      "function applyThinkingLevels(levels: string[]): void {",
      "function applySettingsPathPicked(key: string, path: string | null): void {",
      "function setSettingsStatus(text: string, isError = false): void {",
    ]) {
      expect(settingsSrc, "设置屏域锚应驻 settingsScreen.ts").toContain(anchor);
      expect(mainSrc, "设置屏域锚不得驻留/回拼进 main.ts").not.toContain(anchor);
      expect(sessionsSrc, "设置屏域锚不得复制进 sessionsMenu.ts").not.toContain(anchor);
    }
    // 会话域 5 个驻留锚
    for (const anchor of [
      "const sessionsBtnEl = document.getElementById(\"btn-sessions\") as HTMLButtonElement;",
      "function applySessionsSnapshot(sessions: SessionSidebarItem[], newActiveSessionId: string | null): void {",
      "function renderSessions(): void {",
      "function selectSessionRow(name: string, hitRow?: HTMLElement): void {", // 【批 M4/159 重锚】行命中 flash 选参（click 路径携行元素）
      "const SESSION_NEW_COMMAND = \"__new__\";",
    ]) {
      expect(sessionsSrc, "会话域锚应驻 sessionsMenu.ts").toContain(anchor);
      expect(mainSrc, "会话域锚不得驻留/回拼进 main.ts").not.toContain(anchor);
      expect(settingsSrc, "会话域锚不得复制进 settingsScreen.ts").not.toContain(anchor);
    }
    // 【批 M1】模型菜单域驻留锚（modelMenu.ts；main.ts 零驻留 + 他模块零复制——回拼即红）
    const modelMenuSrc = read("webview/main/modelMenu.ts");
    for (const anchor of [
      "const modelMenu = new CommandMenuState();",
      "function renderModelMenu(models: ModelSummary[] | null): void {",
      "function togglePinModel(model: ModelSummary): void {",
      "function applyModelPinResult(msg: Extract<HostToWebview, { kind: \"model_pin_result\" }>): void {",
    ]) {
      expect(modelMenuSrc, "模型菜单域锚应驻 modelMenu.ts").toContain(anchor);
      expect(mainSrc, "模型菜单域锚不得驻留/回拼进 main.ts").not.toContain(anchor);
      expect(settingsSrc, "模型菜单域锚不得复制进 settingsScreen.ts").not.toContain(anchor);
    }
    // 接线在位：main.ts 消费两模块导出（import 断链即红——变异 A 面向此断言）
    expect(mainSrc).toContain('from "./main/settingsScreen"');
    expect(mainSrc).toContain('from "./main/sessionsMenu"');
    expect(mainSrc).toContain("revokeSettingsPendingWriteKey();");
  });
});
