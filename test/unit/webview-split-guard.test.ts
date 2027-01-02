// #113 屎山阈值治理批（R-65）——拆分等价性锚 + 阈值线下守卫。
// 拆分方案：webview/main.ts 设置屏域/会话头部下拉域纯搬运至
//   · webview/main/settingsScreen.ts（原 main.ts :2332-2941）
//   · webview/main/sessionsMenu.ts（原 main.ts :214-226 + :2942-3199）
// 逐字节搬运零行为变更；台账/算术 = docs/tasks/TASK-066-batch113-refactor.md。
// 【批 N 扩容（TASK-084-batchN-split，R-68/R-65 双拆处置）】①阈值守卫双面化：main.ts（R-65
// 3000）+ styles.css 域模块（R-68 每模块 ≤800，TASK-082 批 L 前教训 = 3738 单文件越线）；
// ②守恒算式六文件化：用量计量域新模块 webview/main/usageMeter.ts 入算（批 M1/M5 先例同构）
// + styles.css 域模块族拼接守恒（拼接产物与拆分前原 styles.css 逐字节等价）；③域单驻扩锄
// 用量计量域八锚。P-18 纪律：判据值 = 本文件字面 pin（不 import 被测实现任何常量）；
// 断言各自可独立红：
//   ① 阈值线下守卫（R-65 判据字面 3000 行 / R-68 判据字面 800 行——回涨越线即红）；
//   ② 行数守恒算术（六文件行数之和 = 实测 pin；styles.css 拼接产物 = 域模块逐字节拼接）；
//   ③ 域单驻守卫（域函数恰驻一个文件——回拼/复制/误删任一形态即红）；
//   ④ 生成物新鲜度（styles.css 为 esbuild.mjs 构建期拼接生成物——改模块未重跑 build 即红）。
// P-10 变异自证（/tmp 备份→变异→跑→还原，零仓库污染；演练结果留任务单）：
//   变异 A「去模块 import」= main.ts 删 sessionsMenu import 行 → tsc 红 + 会话域运行时断链红；
//   变异 B「回拼一个域」= sessionsMenu.ts 全量内容回拼进 main.ts → ③ 双驻红 + ② 守恒红；
//   变异 C「模块内删域块」= settingsScreen.ts 删 applySettingsState 函数 → ② 守恒红 + 消费面红。
// 【批 N 变异面】变异 D「摘除一个 CSS 模块」= 删 tokens.css 或 esbuild.mjs 列表项 → ④/② 拼接面红；
//   变异 E「钩调用点摘除」= main.ts 删 snapUsageMeterOnRunEnd 调用 → smooth-counter 结构锚红 + ③ 接线红。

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
const MAIN_TS_LINES = 2937; // 【批 P17 重锚（TASK-110/#216）】2931 → 2937（净增 6：#216 底部钮名称面——currentModelName 域状态 2 + refreshHeader 同 ref 键属性判定 2 + 乐观链名称回滚位[接口字段 +1 + 压缩/回滚接线 3] + model_info case 透传注记 1 − modelIdFromRef 函数体退役 9 + 展示名单源迁 modelMenu 域[modelDisplayText 单源]；净增 ≤0 优先未达——余量 63，诚实留痕） // 【批 P13 重锚（TASK-105/#208）】2928 → 2931（净增 3：config 分支 workspaceLabel 捕获 +1 + sessionsMenu import 扩容 +1 + #session-name 直点改名监听退役 −1 + 退役注记 +2；净增 ≤0 优先未达——余量 69，诚实留痕） // 【批 P12 重锚（TASK-104/#207）】2927 → 2928（批 P12 净增 1：残差②收口——refreshHeader 增 updateComposerRunVisuals 调用 1 行[model_info 运行中后达→进度行目标胶囊即时重聚，TASK-104 §5-②];207 主面 sb-show 接线零驻本文件[归 ./main/composerLayout.ts ⑦域——转录滚动 UX 同域先例，main.ts 净增 0 红线达成]) // 【批 P11 重锚（TASK-103-batchP11-composer）】2986 → 2927（净减 59：#204/#205 作曲域接线拆出 ./main/composerLayout.ts 新模块 206 行——新功能域非纯搬迁不入守恒算式[sessionView #202 先例口径，定夺留痕任务单 §0]；出账 = asideBtn 创建 10 + #127/#165 两反馈槽位域体 63 + setRunState 进度行联动 +1 + scrollMessagesToBottom 导出注记；入账 = composerLayout import 块 11 + 再导出 1） // 【批 P9 重锚（TASK-098-batchP9-sessionview）】2999 → 2986（净减 13：#202 多会话视图域拆出——消息视图册 2 + messagesEl DOM 锚 2 + appendMessageView/clearMessages/loadHistory 三函数体 25 出账[域体归 webview/main/sessionView.ts 新模块 309 行——新功能域非纯搬迁不入守恒算式，providerIconView #128/sessionRoute #201 先例口径，定夺留痕任务单 §1]；入账 = sessionView import 块 5 + 分区承接/零重载/冻结守卫/活动快照四接线 5 + bind 注入块 5 + 迁出注记；净增量 ≤0 红线达成[余量 14]） // 【批 P6 重锚（TASK-093-batchP6-elapsed）】2997 → 2999（批 P6 净增 2：#198 setRunState 两点接线（starting 起表 + wasRunning→非 running 定格）+ 域拆分 import 行与段头注记——域体整体迁出 ./main/runElapsed.ts（R-65 阈值守卫承接：+65 域体驻留即 3062 越线 3000，批 N usageMeter 拆分先例同构）） // 【批 P5 重锚（TASK-092-batchP5-brandfix）】2992 → 2997（+5：#195 fileIconNode path 级 fill 上色（退役 svg 根 currentColor）+ #196 selectFileMenuItem asReference 参数/目录引用闭合判 + Enter 选中注记） // 【批 P4 重锚（TASK-091-batchP4-livebug）】2982 → 2992（+10：#194 thinking_end 路由 case + 注记——宿主流式事件直达消费面，renderPump 零触碰） // 【批 P2 重锚（TASK-089-batchP2-filetree）】2663 → 2982（+319：#189 树形化域——buildWorkspaceTree/树行渲染/展开折叠单源/键盘 →/← 协议/组头与树容器 + #190 fileIconNode 与解析链 + #188 motion 导入扩容与树动画；fileIcons.ts 生成产物新模块不入算式） // 【批 O2 重锚（TASK-086-batchO2-menu）】2630 → 2663（+33：#179 底部钮 id 段派生函数 modelIdFromRef + 钮名/改挂注释 + #183 U-12-4 send-mode-menu 容器降级注记/内层 listbox 重建 + desc 语义并入 aria-label） // 【批 O1 重锚（TASK-085-batchO1-scroll）】2601 → 2630（#180 净增 29：anchorBottomForDirectSend 函数 + 注 9 / directSendEchoScrollPending 标记 + 注 6 / clearMessages 撤销行 + 注 2 / sendInput 直发判定与锚底调用 + 注 5 / user_message 回声消费块 + 注 7）【批 N 重锚（TASK-084-batchN-split）】2976 → 2601（净减 375：用量计量域六段域体纯搬出（DOM 构造 89 / 域状态 15 / 压缩钮态 29 / 速度文本 4 / 域函数 234 / 压缩点击 5，另 5 段尾空行随段退役））；接线面净增 6（usageMeter import 块 13 + compactTokenCount 再导出 1 + currentThinkingLevelRef getter 4 + 域指针注记 4 − 钩化重写 16）
const SETTINGS_SCREEN_LINES = 670; // 【批 M5 重锚（TASK-079）】625 → 670（+45：#168 光标两行 + #172 ghost 开关行——boolean 段选控件形态；既有行/分组/徽标逻辑零触碰） // 拆分后 webview/main/settingsScreen.ts 实测
const SESSIONS_MENU_LINES = 543; // 【批 P13 重锚（TASK-105/#208）】387 → 543（+156：Issue 208 弹层整体换形——触发器/键盘等价 + positionSessionsMenu y 测量 + 搜索行骨架 + 时间分组 + Pendant 行形态 + 行内 ✎ 重命名链 + applySessionsWorkspaceLabel；800 红线内单文件保持，拆分定夺 = 不拆留痕 TASK-105 §1） // 【批 P9 重锚（TASK-098-batchP9-sessionview）】326 → 387（+61：#202 侧栏运行态聚合——activity 帧消费[backgroundRunningIds/isRunningState/orderedSessions 聚合序扩容] + 行构建后台运行点/活计数/运行中次行 + badge 运行计数聚合 + 运行组聚合扩容 + selectSessionRow 池热即时交换门 + activity 监听注册；样式零新增——运行点复用既有 .session-dot-running 脉冲类族） // 【批 O2 重锚（TASK-086）】292 → 326（+34：#183 U-12-4 容器降 presentation 装载期手术注记 + renderSessionRows 内层 listbox/运行组 role=group 分节重建——空态注记留容器层、wrapper display:contents 布局透明） // 【批 M5 重锚】零改动（批 M4 态保持） // 【批 M4 重锚】280 → 292（+12）：159 命中 flash + 158 开合编排 + 165 切换反馈接线 // 拆分后 webview/main/sessionsMenu.ts 实测
// 【批 M1（TASK-074）拆分扩容】模型菜单域（#131~#134 增量 + 原域纯搬运）拆出第四模块
// webview/main/modelMenu.ts——①阈值守卫回线下 + ②守恒算式扩为四文件之和 + ③域单驻扩锚。
const MODEL_MENU_LINES = 926; // 【批 P17 重锚（TASK-110/#216）】903 → 926（+23：#216 展示名单源 modelDisplayText（三段回退链函数 17 含注）+ 行名/分片守卫接线 + 乐观帧 name 透传） // 【批 O2 重锚（TASK-086）】807 → 903（+96：#179 行主名纯 id + aria-label 全 ref + title 兜底口径 + 分片 clip 换算 + desc 次行退役/reasoning 迁 ④ chip；#183 U-12-2 四处硬编码 zh 收编 d() + U-12-4 容器降级/内层 listbox/组分节重建 + U-12-5 Shift+P 键盘 pin 路径） // 【批 L 重锚（TASK-081/#175）】776 → 807（净增 31：#175 提示行三函数 + 翻转挂点接线 + 渲染挂点接线——容器压暗退役/行级锁定保持，功能守卫零触碰） // 【批 M5 重锚】零改动（批 M4 态保持）
/** 【批 M5 域搬迁】队列/草稿域模块（A-⑥/A-⑦ + #166 撤销随草稿面）——main.ts 输入面
 *  批增量回涨越 R-65 阈值 → 队列/草稿域按 #113 拆分纪律整体迁出（新模块入算式）。 */
const COMPOSER_QUEUE_DRAFT_LINES = 386; // 【批 P11 重锚（TASK-103/#205）】370 → 386（+16：#94 queue/draft 两行迁入 .composer-cap 顶帽容器 + syncComposerCapHidden 单源显隐接线） // 批 M5 搬迁后实测（原驻 main.ts :268-280/:348-370/:1453-1718） // 【批 M4 重锚】751 → 776（+25）：162 模型菜单域 i18n + 165 骨架加载面 + 158 开合编排 // 批 M1 拆分后实测 747 →【批 M2 #135/#140】751：selectModelItem 乐观更新调用 + 行首图标双参消费
// 守恒式：2817 + 625 + 280 = 3722 = 3488（拆分前 main.ts）+ 41（#113 接线/归因新增行：main.ts +17
//   = import 块 11 + 双 seam 注记 6；settingsScreen.ts 头部块+撤销转发函数 +15；sessionsMenu.ts
//   头部块 +9）− 1（原 :3200 分隔空行随拆分退役）+ 141（#115/#116/#117 合法演化净增）
//   + 53（#120~#124 合法演化净增）+ 150（#125/#126 合法演化净增：#125 双通道去重段 + #126 alpha 地板纯函数/boot 段）= 3872；逐行算术 = 任务单 §等价性算术
/** 【批 N 域搬迁（TASK-084）】用量计量域模块（A-③ 计量表 + A-④ 速度 + #79 卡 + #116 压缩钮 +
 *  #176 弧）——main.ts R-65 余量夵 24 行 → 按内聚域再抽（批 M1/M5 同构先例）。 */
const USAGE_METER_LINES = 517;
/** 【批 P6 域拆分（TASK-093）】会话轮耗时秒表域模块（#198）——main.ts R-65 余量不足按批 N
 *  先例迁出（域体：DOM 载体构造/计时态/起表定格状态机/读值格式化/附段句柄）。 */
const RUN_ELAPSED_LINES = 69; // 批 P6 拆分后实测 // 【批 O3 重锚（TASK-087-batchO3-meter）】455 → 517（+62：#178 计量表秒表化——外推停摆窗常量 + 外推增量单源纯函数 + 追赶/外推双驱动合并帧环（scheduleUsageArcChase → scheduleUsageArcFrame 重锚）+ refreshUsage 外推基点重定块 + handleUsageInfo 走秒起表挂点 + 文件头/锚点注记重锚） // 批 N 搬迁后实测（原驻 main.ts :171-259/:352-366/:633-661/:1093-1096/:1457-1690/:1747-1751）
const EXPECTED_SPLIT_TOTAL_LINES = 6048; // 【批 P17 重锚（TASK-110/#216）】6019 → 6048（净增 29：main.ts +6[底部钮名称面/乐观链名称回滚位] + modelMenu +23[展示名单源函数 + 行名面接线]） // 【批 P13 重锚（TASK-105/#208）】5860 → 6019（净增 159：main.ts +3 + sessionsMenu +156——Issue 208 整体换形非纯搬迁，sessionView #202 先例口径） // 【批 P12 重锚（TASK-104/#207）】5859 → 5860（批 P12 净增 1：main.ts +1[残差②收口——refreshHeader 增 updateComposerRunVisuals 调用]；composerLayout.ts ⑦域 sb-show 接线 +13 不入算式[新功能域非纯搬迁，#202/#204 先例口径，定夺留痕任务单 §2]） // 【批 P11 重锚（TASK-103-batchP11-composer）】5902 → 5859（main.ts −59 + composerQueueDraft +16；composerLayout.ts 新模块 206 行不入算式[新功能域非纯搬迁]） // 【批 P9 重锚（TASK-098-batchP9-sessionview）】5854 → 5902（批 P9 净增 48：main.ts −13[#202 域拆出出账——净增量 ≤0 红线] + sessionsMenu +61[侧栏运行态聚合]；webview/main/sessionView.ts 新模块 309 行不入算式——新功能域非纯搬迁[迁入三函数体 25 行/主体新增 283 行]，providerIconView #128/sessionRoute #201 先例口径，定夺留痕任务单 §1；迁出 25 行静默丢失由 tsc + session-view-batchP9 渲染回归咬住） // 【批 P6 重锚（TASK-093-batchP6-elapsed）】5783 → 5854（批 P6 净增 71：main.ts +2（#198 setRunState 接线）+ runElapsed.ts 新模块 +69（#198 会话轮耗时秒表域——批 N 拆分同构入算式，拆出即守恒）；webview/render/messages.ts（#199 组卡 elapsed）与 styles 域不入算式（#128 先例）） // 【批 P5 重锚（TASK-092-batchP5-brandfix）】5778 → 5783（批 P5 净增 5：main.ts +5——#195/#196 注记收敛后净增；fileIcons.ts 为生成产物不入守恒算式（#128 先例）） // 【批 P4 重锚（TASK-091-batchP4-livebug）】5768 → 5778（批 P4 净增 10：main.ts +10——#194 thinking_end 路由 case + 注记；webview/render/* 改造不入守恒算式（#128 先例）) // 【批 O3 重锚（TASK-087-batchO3-meter）】5387 → 5768（批 O3 净增 62：usageMeter.ts +62——#178 计量表秒表化；main.ts 零改动（#185 组卡域驻 webview/render/messages.ts 不入算式，#128 先例）） // 【批 O2 重锚（TASK-086）】5224 → 5387（批 O2 净增 163：main.ts +33 / sessionsMenu +34 / modelMenu +96——#179/#183 模型菜单+弹层域三连；i18n/styles/render/motion 不入守恒算式（#128 先例）） // 【批 O1 重锚（TASK-085）】5195 → 5224（批 O1 净增 29：main.ts #180 直发锚底面——守恒算式其余五文件零触碰）【批 N 重锚（TASK-084）】5115 → 5195（批 N 净增 80：usageMeter.ts 新模块 +455 入算式（拆出即守恒，批 M1/M5 先例同构）+ main.ts −375 域体出账） // 【#176 重锚（TASK-082-batchL-smoothcount）】5055 → 5115（#176 净增 60：main.ts +60——usage 弧插值消费面四函数/分支/挂点；smoothCounter 新模块驻 webview/render/ 不入算式，#128 先例） // 【批 L 重锚（TASK-081/#175）】5024 → 5055（批 L 净增 31：modelMenu.ts +31——#175 提示行挂/摘三函数 + 双挂点接线；i18n/styles 不入守恒算式（#128 先例）） // 【批 K 重锚（TASK-080）】5015 → 5024（批 K 净增 9：main.ts +9——#173 跟随滚动增量补偿接线；#174 动效编排改造在 webview/render/motion.ts，不入守恒算式（#128 先例）） // 【批 M5 重锚（TASK-079）】4575 → 5015（批 M5 净增 440：main.ts +25 / settingsScreen +45 / composerQueueDraft +370——【批 M1 同构扩容】队列/草稿域搬迁新模块 webview/main/composerQueueDraft.ts 入守恒算式（拆出即守恒）；webview/render/* 新模块（undoHistory/caret/richText/pasteRoute/ghostSuggestion/contextMenu/placeholder/composerPaste/composerContextMenu）与 i18n 不入算式（#128 先例） // 【批 M4 重锚】4482 → 4575（批 M4 净增 93：main.ts +56 / sessionsMenu +12 / modelMenu +25；webview/render/* 与 i18n/motion 新模块不入守恒算式（#128 先例）） // 3897（批 J 后三文件）+ 453（批 M1 净增）+ 56（批 M2 净增：#135 乐观更新/回滚双导出 + renderModelDisplay 提取 + 路由 case + modelMenu 乐观调用与双参消费——main.ts +52 含 R-79 链压缩段 / modelMenu.ts +4）+ 57（批 M3a #143 净增）+ 19（批 M3b #151/#153 净增：main.ts 工作区路径点击委托 +19——KaTeX css import 双行；webview/render/* 改造不入三文件守恒算式（#128 先例）） // 【批 P2 重锚（TASK-089）】5449 → 5768（批 P2 净增 319：main.ts +319——#189 树形化（buildWorkspaceTree/renderFileMenu 树行/toggleTreeDir/键盘协议）+ #190 fileIconNode/解析链 + #188 键盘接线与树动画；fileIcons.ts 为生成产物新模块不入守恒算式（#128 providerIcons 先例））
const ORIGINAL_MAIN_TS_LINES = 3488; // 拆分前基线（wc -l 实测留档任务单；趋势基线 R-65 = 3469 为第 52 轮值，本批开工亲测 3488）

describe("Issue #113 拆分等价性锚（main.ts 凝聚域拆分——R-65 阈值治理）", () => {
  it("① main.ts 在 R-65 拆分阈值线下（>3000 行判据即红——回涨越线防回归）", () => {
    const lines = lineCount("webview/main.ts");
    expect(lines, `webview/main.ts ${lines} 行 ≥ 阈值 ${SPLIT_THRESHOLD_LINES}`).toBeLessThan(SPLIT_THRESHOLD_LINES);
  });

  it("② 行数守恒：六文件之和 = 拆分前 main.ts + 接线/归因净增（静默搬运丢失/复制即红）", () => {
    // 【批 M1 重锚】守恒式扩为四文件之和（modelMenu.ts 入算——拆出即守恒，静默搬运丢失/复制即红）
    // 【批 M5 扩容】守恒式五文件之和（composerQueueDraft.ts 入算——批 M1 modelMenu 同构先例）
    // 【批 N 扩容】守恒式六文件之和（usageMeter.ts 入算——批 M1/M5 先例同构）
    // 【批 P6 扩容】守恒式七文件之和（runElapsed.ts 入算——批 N/M1/M5 先例同构：#198 域拆分即守恒）
    const total =
      lineCount("webview/main.ts") +
      lineCount("webview/main/settingsScreen.ts") +
      lineCount("webview/main/sessionsMenu.ts") +
      lineCount("webview/main/modelMenu.ts") +
      lineCount("webview/main/composerQueueDraft.ts") +
      lineCount("webview/main/usageMeter.ts") +
      lineCount("webview/main/runElapsed.ts");
    expect(total).toBe(EXPECTED_SPLIT_TOTAL_LINES);
    // 各模块在位非空（模块被整体误删即红）
    expect(lineCount("webview/main/settingsScreen.ts")).toBe(SETTINGS_SCREEN_LINES);
    expect(lineCount("webview/main/sessionsMenu.ts")).toBe(SESSIONS_MENU_LINES);
    expect(lineCount("webview/main/modelMenu.ts")).toBe(MODEL_MENU_LINES);
    expect(lineCount("webview/main/composerQueueDraft.ts")).toBe(COMPOSER_QUEUE_DRAFT_LINES);
    expect(lineCount("webview/main/usageMeter.ts")).toBe(USAGE_METER_LINES);
    expect(lineCount("webview/main/runElapsed.ts")).toBe(RUN_ELAPSED_LINES); // 【批 P6 扩容】#198 会话轮耗时秒表域模块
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
      "const sessionsTriggerEl = document.getElementById(\"session-trigger\") as HTMLElement;",
      "function applySessionsSnapshot(sessions: SessionSidebarItem[], newActiveSessionId: string | null): void {",
      "function renderSessions(): void {",
      "function selectSessionRow(name: string, hitRow?: HTMLElement, after?: () => void): void {", // 【批 M4/159 重锚】行命中 flash 选参（click 路径携行元素）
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
    // 接线在位：main.ts 消费各模块导出（import 断链即红——变异 A 面向此断言）
    expect(mainSrc).toContain('from "./main/settingsScreen"');
    expect(mainSrc).toContain('from "./main/sessionsMenu"');
    expect(mainSrc).toContain('revokeSettingsPendingWriteKey();');
    // 【批 N】用量计量域驻留锚（usageMeter.ts；main.ts 零驻留 + 他模块零复制——回拼即红）
    const usageMeterSrc = read("webview/main/usageMeter.ts");
    for (const anchor of [
      'const usageEl = document.createElement("div");',
      'const compactBtn = document.createElement("button");',
      "const usageArcCounter = createSmoothCounter({ maxRatePerMs: 0.5, maxChaseMs: 400 });",
      "function usageTitleText(totalTokens: number | null): string {",
      "function renderUsageCard(): void {",
      "function setUsageCardOpen(open: boolean): void {",
      "function handleUsageInfo(totalTokens: number | null, contextWindow: number | null, usage: UsageBreakdown | undefined): void {",
      "function refreshCompactBtn(): void {",
    ]) {
      expect(usageMeterSrc, "用量计量域锚应驻 usageMeter.ts").toContain(anchor);
      expect(mainSrc, "用量计量域锚不得驻留/回拼进 main.ts").not.toContain(anchor);
      expect(settingsSrc, "用量计量域锚不得复制进 settingsScreen.ts").not.toContain(anchor);
    }
    // 接线在位：main.ts 消费 usageMeter 导出（import 断链即红；compactTokenCount 再导出链供 modelMenu）
    expect(mainSrc).toContain('from "./main/usageMeter"');
    expect(mainSrc).toContain('export { compactTokenCount } from "./main/usageMeter";');
  });
});

// ---------- R-68：styles.css 域模块族拆分等价性锚（TASK-084-batchN-split 双拆处置面①） ----------

// 【批 N 拆分形态留痕】styles.css 3738 行（R-68 越线 +21.6%）→ webview/styles/ 域模块 11 件
// （按既有注释节边界切分——token 基础/消息面板/输入框面等；每模块 ≤~800）；拼接形态 = esbuild.mjs
// 构建期 concat（STYLE_MODULES 数组单源）→ 生成 webview/styles/styles.css（消费面零重锚：
// ~40 份单测直读该文件与 main.ts 副作用导入均零改动；@import 链方案被弃——将强制重锚全部直读面）。
// 守恒口径：① 模块拼接 = 拆分前原 styles.css 逐字节（交付时 md5 = 2a08a4893c60c2ab69eaaef611d32f90）；
// ② esbuild 输出 media/main.css 与拆分前逐字节等价（md5 = cda8007aae5aedb7f455a25fc4e3fecf，
// 构建期自证留任务单）；③ 生成物新鲜度：styles.css（磁盘）≡ 模块拼接（改模块未重跑 build 即红）。
// 拼接序 = 层叠序（后规则覆盖前规则）——模块次序重排即红（语义等价性由序保全）。
const STYLE_MODULE_MAX_LINES = 800; // R-68 判据字面（每模块 ≤~800——零模块越线）
const ORIGINAL_STYLES_CSS_LINES = 4632; // 【批 P21 重锚（TASK-114/#224）】4619 → 4632（+13：scrollbars.css 双轨重构——标准属性基座 + 主题色档三板块 + sb-show 双轨显形 + 兜底分支退役；tokens.css 零触碰） // 【微批 #212 重锚】4613 → 4619(+6:composer +5 补偿 token+注记 / messages +1 内距行——TASK-106 双双修正) // 【批 P13 重锚（TASK-105/#208）】4448 → 4613（+165：tokens +14 + headerMenus +151——会话弹层换形） // 【批 P12 重锚（TASK-104/#207）】4346 → 4448（+102：scrollbars.css 新跨切模块入族——全站药丸 + 转录悬停显形 + Firefox 兜底；拼接尾位定夺归因任务单 §2；其余 11 模块零演化） // 【批 P11 重锚（TASK-103/#204/#205/#206）】4093 → 4346（+253：tokens +18 悬浮卡 token 族 / composer +216 锚定改版+进度行+跳底钮+工具条+让位过渡+盘形态 / composerInteractions +17 顶帽+呼吸键名退役 / messages +2 content-col 单源化注记）（+141：tokens +22 新 token 三件套/值调整注记 + messages +118 正文字排系统元素域与卡身呼吸 + toolcardsTyped +1 组卡头同步） // 拆分前基线（wc -l 实测留档任务单）【批 P6 重锚（TASK-093/#198）】3938 → 3952（批 P6 合法演化 +14：composer.css .usage-run-elapsed 附段规则 + 注记——#198 会话轮耗时秒表载体）（wc -l 实测留档任务单）【批 P2 重锚（TASK-089）】3874 → 3938（批 P2 合法演化 +64：tokens +11 / composer +42 / toolcardsTyped +11——#186~#190 树行/图标/动画域）【批 P1 重锚（TASK-088-batchP1-cssnorm）】3765 → 3874（#186/#187/#192 批 P1 合法演化 +109：disc 退役/ghost 化/chips 细描边/胶囊→sm/菜单行补圆角/#187 输入面/#192 断行+壳层守卫——八模块合法演化，拼接序不变） // 【批 O3 重锚（TASK-087-batchO3-meter）】3757 → 3765（#185 .message.flow-aggregated 收隐规则 +8，messages 模块内合法演化，拼接序不变）【批 O2 重锚（TASK-086）】3756 → 3757（#179 .model-item-desc 规则退役 −10 + #183 display:contents wrapper 族 +11，composerInteractions 模块内合法演化，拼接序不变）
const STYLE_MODULES_PINNED: Array<[string, number]> = [
  // [模块名, 拆分交付实测行数]（合法演化随批重锚并留归因——静默漂移即红）
  ["tokens.css", 346], // 【批 P13 重锚（TASK-105/#208）】332 → 346（+14：radius-popover/shadow-popover/font-title/font-label/letter-spacing-label 五 token + 注记） // 【批 P11 重锚（TASK-103）】314 → 332（+18：悬浮卡 token 族——chat-max/radius-card/card-surface/card-shadow/card-settle/error-on 六 token + 注记节）（+22：行高 1.55 值调整重锚注记 + body-xl/letter-spacing-md 两 token 节 + radius-code/code-border/link-underline 三 token） // :1-250 文件头注 + --sd-* token 层（Issue #53 阶段一）【批 P2 重锚（TASK-089）】281 → 292（#189 --sd-tree-indent-step + #188 --sd-motion-details-height-duration 两 token + 注记节 +11）//【批 O1 重锚】250 → 259（#181 双 token：--sd-motion-thinking-height-duration / --sd-thinking-max-height + 注记节）
  ["messages.css", 798], // 【微批 #212 重锚】797 → 798(+1:body 内距补课行——TASK-106 双因之二) // 【批 P11 重锚（TASK-103/#204）】795 → 797（+2：.content-col 960px → var(--sd-chat-max) 900px 单源化重锚注记——三列同源对齐）（+118：正文字排系统元素域——.md 基档/em 间距/标题阶梯/pre 块面/链接/引用/表格 + 共享组块拆分 + 卡身呼吸三处内距） // :251-888 内容列/头部/消息流/thinking/工具卡阶段一/其他标记/错误提示【批 O3 重锚（TASK-087）】647 → 655（#185 .message.flow-aggregated 收隐规则 +8） //【批 O1 重锚】638 → 647（#181 sd-thinking-anim 过渡规则 + max-height token 化注记）
  ["composer.css", 666], // 【微批 #212 重锚】661 → 666(+5:居中补偿 token+注记——TASK-106 双因之一) // 【批 P11 重锚（TASK-103）】445 → 661（+216：#204 锚定改版/入场/进度行/跳底钮/让位过渡 + #205 卡面语系/工具条/命中条 + #206 盘形态/呼吸灯）：.usage-run-elapsed 会话轮耗时秒表附段规则 + 注记 +14 // :889-1275 输入区 + 宿主动效开关 + /命令补全菜单 + 底部行模型/用量【批 P2 重锚（TASK-089/#189）】389 → 431（@file-menu 树行域 +42：深度类族 8 档 + 图标容器 + 展开指示 + 树行动画过渡）
  ["composerInteractions.css", 565], // 【批 P11 重锚（TASK-103/#205）】548 → 565（+17：.composer-cap 顶帽连体域 + btn-stop-pulse 键名退役锄注记） // :1276-1809 插话模式弹层 + Composer 交互深化【批 O2 重锚（TASK-086）】534 → 535（#179 desc 规则退役 −10 + #183 display:contents wrapper 族 +11）
  ["syntaxTheme.css", 146], // :1810-1955 hljs 语法高亮明暗双主题桥
  ["toolcardsTyped.css", 283], // 【批 P10 重锚（TASK-102/#210）】282 → 283（+1：组卡头 5→9px 同构同步注记） // :1956-2218 工具卡类型化渲染 + 活动分组 + 耗时（阶段二）【批 P2 重锚（TASK-089/#188）】271 → 282（sd-toolcard-anim 高度动画过渡规则单卡+组卡双选择器 + 注记 +11）
  ["headerMenus.css", 734], // 【批 P13 重锚（TASK-105/#208）】583 → 734（+151：会话弹层换形[触发器/搜索行/Pendant 行形态/trail/spinner/时间分组]——旧 ☰ 钮/状态点/两行卡式域退役）
  ["shellPassthrough.css", 186], // :2786-2968 ! Shell 直通（textarea 变身 + 输出卡 + 标记块）
  ["settingsScreen.css", 375], // :2969-3320 内置设置屏 + 行控件形态升级
  ["visualPolish.css", 173], // :3321-3493 悬停质感 + 批 M3b 渲染内容面
  ["inputFace.css", 245], // :3494-3738 批 M5 输入框面七连
  ["scrollbars.css", 115], // 【批 P21 重锚（TASK-114/#224）】102 → 115（双轨重构：标准属性基座[scrollbar-width: thin + 透明对] + 主题色档三板块[static 派生色 rgba 字面 + var 间接] + sb-show 双轨显形[标准轨 scrollbar-color + webkit thumb 三档] + @supports not 兜底分支退役[发现①互斥重释为按环境正向路由]；触发源换轨 = composerLayout scroll capture） // 【批 P12 新增（TASK-104/#207）】跨切域模块：全站滚动条药丸（6px/inset 描边/三档色/button 部件归零）+ 转录悬停显形（sb-show 类下三档）+ Firefox 兜底分支（发现①互斥——scrollbar-width 仅驻 @supports not 分支）；12 面滚动条规则单驻（零逐模块改）；拼接尾位（跨切全局收尾层——序定夺归因任务单 §2）
];

describe("R-68 styles.css 域模块族拆分等价性锚（双拆处置面①——守恒式零行为变化）", () => {
  it("① 模块体量线下守卫：每模块 ≤ R-68 判据 800 行（单模块回涨越线即红）", () => {
    for (const [name, pinned] of STYLE_MODULES_PINNED) {
      const lines = lineCount(`webview/styles/${name}`);
      expect(lines, `webview/styles/${name} ${lines} 行 ≥ 阈值 ${STYLE_MODULE_MAX_LINES}`).toBeLessThan(
        STYLE_MODULE_MAX_LINES,
      );
      expect(lines, `${name} 行数漂移（合法演化随批重锚——静默漂移即红）`).toBe(pinned);
    }
  });

  it("② 拼接守恒：域模块逐字节拼接 = 原单文件（行数和 = 3738；模块丢失/复制即红）", () => {
    const concat = STYLE_MODULES_PINNED.map(([name]) => read(`webview/styles/${name}`)).join("");
    const lineSum = STYLE_MODULES_PINNED.reduce((acc, [, pinned]) => acc + pinned, 0);
    expect(lineSum, "模块行数之和应 = 拆分前 styles.css 行数（切分完备性）").toBe(ORIGINAL_STYLES_CSS_LINES);
    expect(lineCount("webview/styles/styles.css")).toBe(ORIGINAL_STYLES_CSS_LINES);
    expect(concat.split("\n").length - 1, "拼接产物行数 = 原行数（边界丢行即红）").toBe(ORIGINAL_STYLES_CSS_LINES);
  });

  it("③ 生成物新鲜度：styles.css（磁盘）≡ 域模块拼接（改模块未重跑 build 即红——双向锁）", () => {
    const concat = STYLE_MODULES_PINNED.map(([name]) => read(`webview/styles/${name}`)).join("");
    expect(read("webview/styles/styles.css"), "styles.css 为 esbuild.mjs 构建期拼接生成物（禁手改；改模块后 npm run build）").toBe(concat);
  });

  it("④ 拼接序单源与消费面：esbuild.mjs STYLE_MODULES 列表 = 本测试锚定序 + main.ts 副作用导入不变", () => {
    const esbuildSrc = read("esbuild.mjs");
    expect(esbuildSrc).toContain("const STYLE_MODULES = [");
    let cursor = esbuildSrc.indexOf("const STYLE_MODULES = [");
    for (const [name] of STYLE_MODULES_PINNED) {
      // 列表项在列表体内按锚定序出现（次序重排 = 层叠序变化即红）
      const at = esbuildSrc.indexOf(`"webview/styles/${name}"`, cursor);
      expect(at, `esbuild.mjs STYLE_MODULES 应含模块 ${name}（列表项缺失即红）`).toBeGreaterThan(cursor);
      cursor = at;
    }
    // 消费面不变：main.ts 副作用导入仍指向生成物 styles.css（零消费面重锚留痕）
    expect(read("webview/main.ts")).toContain('import "./styles/styles.css";');
    // 域模块零嵌套 import（单层拼接——嵌套 @import = 结构漂移即红）
    for (const [name] of STYLE_MODULES_PINNED) {
      expect(read(`webview/styles/${name}`), `${name} 应为纯节体（零 @import）`).not.toContain("@import");
    }
  });
});
