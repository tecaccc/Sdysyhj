# TASK-084 ｜ 批 N：R-68/R-65 处置·双文件守恒拆分（styles.css 域模块族 + main.ts 用量计量域，fresh context）

> 来源：第 57/58 轮螺旋审查连续两轮择窗信号（styles.css **3738 行**——R-68 越线 3000 +21.6% 加深；
> main.ts **2976 行**——距 R-65 阈值 3000 余量坍缩至 24）。roadmap 全清空窗 = 拆分唯一良机，
> 总调度按 §4.1 立项权派发双拆批。执行：研发 Agent（fresh context，批 N）。
> 零行为变化硬约束：纯结构拆分——零选择器改动/零逻辑改动/零命名改动；唯一允许差异 =
> import/拼接/接线结构本身（§1/§2 逐面留痕）。

## §0 编号防撞（P-21 顺延）+ 写域亲证 + 双拆形态抉择

**编号注记（总调度裁决 2026-12-27）**：本批派发指令原指 TASK-082 且声称「grep 零命中」——
该 grep 为总调度侧**陈旧错误**（批 L #176 已占用 082、批 M #177 占用 083；执行侧亲证
`grep -rn "TASK-082"` = 6+ 命中文件，含 TASK-083 单 :17 占用注记）。按 **P-21 唯一序列纪律**
（TASK-040 碰撞顺延先例同构）顺延取 **TASK-084**（下一空位）。此错在总调度侧，如实入册。

**写域亲证（P-11）**：开工 `git status --short` 干净（HEAD 64f6887 第 58 轮回流处置态）；
收工 20 项变更全部落本批写域：`webview/styles/*.css`（新 11 件）+ `webview/styles/styles.css`
（**零 diff**——生成物逐字节等价，§1）+ `webview/main.ts` + `webview/main/usageMeter.ts`（新）+
`esbuild.mjs` + `test/unit/` 六份重锚面 + 本任务单。**无 git commit/tag/stash/branch 写操作**
（子 Agent 禁令；只读 status/diff/log 自检在案）。**无平台写操作**（零 Issue/PR/发版动作）。

**拆分形态抉择留痕（CSS——最小改动义务）**：现有管线 CSS 经 main.ts 副作用导入由 esbuild
入包（media/main.css 同名输出，非单文件直拷贝）。@import 链方案技术上可行（esbuild 构建期内联），
但**全仓 ~40 份单测直接 `fs.read` webview/styles/styles.css 断言内容**（design-tokens/visual-*/
usage-*/input-* 等族）——@import 链将强制重锚全部直读消费面，违反最小改动。故取**esbuild 构建期
concat** 形态（esbuild.mjs STYLE_MODULES 数组单源 → 生成 styles.css）：测试消费面零重锚、
main.ts 导入零改动、styles.css 生成物与原文件**逐字节等价**（git 零 diff 即守恒自证）。
HTML 多 link 方案弃（需动 CSP/nonce 面，改动更大且改运行时请求结构）。

**域选择留痕（main.ts——最大内聚域）**：余量 24 行下候选 = 状态栏/usage 卡/输入发送分派；
亲读后取**用量计量域**（A-③ 计量表 + A-④ 速度 + #79 信息卡 + #116 卡尾压缩钮 + #176 弧插值）：
域状态六变量/DOM 四族/函数十六全部内聚于 usage_info 单数据源与 #usage 单 DOM 族，跨域耦合面
最小（仅 usageTitleText 聚合行读 main 共享态 currentModel/currentThinkingLevel/sessionNameEl）。
「状态栏」已于 #107 整行退役（main.ts :1047 注记在案，无实域可抽）。

## §1 styles.css → webview/styles/ 域模块族（R-68 处置面①）

按**既有注释节边界**切分（25 个 `/* ---------- 节 ---------- */` 锚亲读定位；连续区段切分
= 拼接序 ≡ 原层叠序，后规则覆盖语义零漂移），11 件模块每件 ≤~800 行：

| 模块 | 原行区间 | 行数 | 域 |
|---|---|---|---|
| tokens.css | :1-250 | 250 | 文件头注 + --sd-* 语义 token 层（#53 阶段一） |
| messages.css | :251-888 | 638 | 内容列/头部/消息流/thinking/工具卡阶段一/其他标记/错误提示 |
| composer.css | :889-1275 | 387 | 输入区 + 宿主动效开关 + `/` 命令补全菜单 + 底部行（模型选择器/用量） |
| composerInteractions.css | :1276-1809 | 534 | 插话模式自绘弹层 + Composer 交互深化 |
| syntaxTheme.css | :1810-1955 | 146 | hljs 语法高亮明暗双主题桥 |
| toolcardsTyped.css | :1956-2218 | 263 | 工具卡类型化渲染 + 活动分组 + 耗时（#53 阶段二） |
| headerMenus.css | :2219-2785 | 567 | 会话头部下拉 + 弹层家族动效 + 批 B 小增（压缩入口/选择器增强） |
| shellPassthrough.css | :2786-2968 | 183 | ! Shell 直通（textarea 变身 + 输出卡 + 标记块） |
| settingsScreen.css | :2969-3320 | 352 | 内置设置屏 + 行控件形态升级 |
| visualPolish.css | :3321-3493 | 173 | 悬停质感 + 批 M3b 渲染内容面 |
| inputFace.css | :3494-3738 | 245 | 批 M5 输入框面七连 |
| **合计** | | **3738** | = 拆分前 styles.css 全量行 |

**守恒断言（三重亲证，2026-12-27）**：
1. **拼接逐字节等价**：`cat` 11 件模块（序 = 上表）与拆分前 styles.css `cmp` 零差异
   （md5 `2a08a4893c60c2ab69eaaef611d32f90`）；
2. **生成物 git 零 diff**：esbuild.mjs `concatStyleModules()` 重生成 webview/styles/styles.css
   与原文件 `cmp` 零差异（拆分前后 `git status` 该文件零条目）；
3. **构建产物零漂移**：拆分前后 `node esbuild.mjs` 输出 media/main.css `cmp` 零差异
   （md5 `cda8007aae5aedb7f455a25fc4e3fecf`——esbuild 剥注释口径下拼接结构差异零外显）。

**管线接线（esbuild.mjs +14 行净增）**：`STYLE_MODULES` 数组单源（拼接序锚）+
`concatStyleModules()` 于 build/watch 双路径前置执行。**watch 模式注记**：esbuild 仅跟踪
import 图内文件（styles.css），模块文件不在图内——watch 中改模块需重跑 build；
split-guard ③「生成物新鲜度」断言对陈旧生成物判红兜底（§4 变异 F 亲证）。
**纪律注记**：styles.css 自此为**生成物禁手改**（改模块后 `npm run build`；双向锁 =
③ 断言 styles.css ≡ 模块拼接）。

## §2 main.ts → webview/main/usageMeter.ts（R-65 处置面②）

**六段纯搬运**（逐字节；模块内语句序与 main 时代一致——构造→状态→arc 计数器→监听）：

| 段 | 原区间 | 内容 |
|---|---|---|
| A | :171-259 | 计量表/环/卡 DOM 构造 + usageEl click/keydown 监听 + compactBtn 构造 |
| B | :352-366 | 域状态六变量（lastUsageSample/liveSpeed/frozenSpeed/lastUsageBreakdown/usageCardOpen/lastUsageTokens/lastUsageContextWindow） |
| C | :633-661 | compactionInFlight + refreshCompactBtn（B-⑧ 三态收敛单源） |
| D | :1093-1096 | formatSpeed（A-④ 速度文本） |
| E | :1457-1690 | compactTokenCount/usageTier/usageTitleText/cacheHitPercent/buildUsageDetailRow/appendUsageCardActions/renderUsageCard/setUsageCardOpen/handleUsageCardDismiss/usageArc 追赶器四件/refreshUsage/handleUsageInfo |
| F | :1747-1751 | compactBtn 点击监听（request_compact） |

**接线面（净增 46 行——import/钩化结构本身，语义零变更）**：
- main.ts import 块 +13（11 钩 + applyCompactionBusy）；`export { compactTokenCount } from "./main/usageMeter"`
  再导出 +1（modelMenu.ts 既有 `../main` 消费链零改名）；`currentThinkingLevelRef()` getter +4
  （currentModelRef 同构先例）；`sessionNameEl` 追加 export（DOM 常量导出先例 =
  messagesWrapEl/errorsEl/inputEl）；域指针注记 +4（批 M5 seam 注记同构）。
- **钩化重写（体 = 原语句逐字）**：setRunState 四挂点（resetUsageSpeedBaseline /
  freezeUsageSpeedOnRunEnd / snapUsageMeterOnRunEnd / rerenderUsageCardIfOpen）+
  refreshUsageMeterTitle 三点直写（renderModelDisplay/setRunState/session_name）+
  applyCompactionBusy（toast 真假两臂）/ clearCompactionIfInFlight（error 分支条件块）+
  closeUsageCardOnEscape（Esc 条件块）——**语句序保真留痕**：freeze/snap 两钩拆立
  （ghostScheduler.schedule() 夹持原位两侧，零重排序）；renderModelDisplay 的
  `usageEl.title = usageTitleText(lastUsageTokens)` 三点同构直替换。
- **绑定置换留痕**：usageTitleText 体内 `currentModel`/`currentThinkingLevel` 直读改经
  `currentModelRef()`/`currentThinkingLevelRef()` getter 调用（ES 活绑定同值同时点——
  modelMenu 先例同构）；`sessionNameEl`/`isRunning`/`post` 同名导入直读零改动。

**bundle 循环 import 冒烟（/tmp 临时脚本 §4.3 纪律）**：单测只加载 TS 源，esbuild IIFE 产物的
循环初始化（main ↔ usageMeter——usageMeter 顶层 DOM 构造先于 main body 执行）无既有门禁
覆盖 → /tmp/bundle-smoke.test.ts（jsdom + ChatPanel 真实模板 + acquireVsCodeApi/rAF 桩）
eval **media/main.js 产物**：①顶层初始化零异常 + 用量域 DOM 就位（#usage-line 升级节点
role=button/#usage-card role=dialog/#btn-compact 挂载）②usage_info → 弧 aria-valuenow=5/
valuetext/dashoffset=95 + run_state 定格 snap 路径 ③session_name → title 聚合（跨模块
sessionNameEl 循环绑定）——3/3 绿。注：#btn-compact 构造态为游离节点（原行为——仅
renderUsageCard 动作行挂载后入 DOM），冒烟断言随 usage_info 到达后校验。

## §3 守恒算术（split-guard 重锚——webview-split-guard.test.ts）

- MAIN_TS_LINES：2976 → **2601**（净减 375 = 六段域体 376 出账 + 5 段尾空行随段退役 −
  接线净增 6）；
- USAGE_METER_LINES = **455**（新模块入算——批 M1/M5 先例同构「拆出即守恒」）；
- EXPECTED_SPLIT_TOTAL_LINES：5115 → **5195**（净增 80 = +455 − 375）；
- ② 守恒算式六文件之和；③ 域单驻扩锚用量计量域八锚（main.ts 零驻留 + 他模块零复制）+
  import/再导出接线在位断言；
- **R-68 新增四断言族**：① 模块体量线下守卫（每模块 ≤800 字面判据 + 11 件行数逐件 pin）；
  ② 拼接守恒（Σ 模块行 = 3738 + 生成物行数 + 拼接行数三面）；③ 生成物新鲜度
  （styles.css ≡ 模块逐字节拼接——改模块未重跑 build 即红，双向锁）；④ 拼接序单源
  （esbuild.mjs STYLE_MODULES 列表 = 测试锚定序，次序重排即红）+ main.ts 副作用导入不变 +
  模块零嵌套 @import。

**既有测试重锚面 5 件**（路径替换式机械重锚，断言语义零放宽——#113 settingsScreen 先例
同构；P-09 能力去向声明：锚能力随域迁移至 usageMeter.ts，零删除零豁免）：
composer-batch-a（formatSpeed 源锚）/ error-dual-channel（error 分支压缩 busy 源序锚——
改锁 clearCompactionIfInFlight 调用点原序位）/ motion-batchM4（用量卡开合编排两行）/
smooth-counter（#176 结构锚双面化：main.ts 锁钩调用点 + usageMeter.ts 锁钩体与弧域定时器
零面）/ visual-motion（usageEl.id 焦点可达面构造字面）。

## §4 门禁 + 变异自证 + 观察项

**门禁全量亲跑（2026-12-27，交付态）**：tsc --noEmit 零错；node esbuild.mjs 双产物
（media/main.css 与拆分前 cmp 零差异）；verify:unit **95 文件 1355 例全绿**
（基线 1351 + R-68 新增四断言 = 1355）；verify:integration **8 文件 48 例**（绿轮在案，
观察项见下）；bundle 冒烟 3/3（§2）。

**P-10 变异自证三连（/tmp 备份→变异→定向跑→还原，零仓库污染；还原后定向全绿亲证）**：
- 变异 D「摘除 CSS 模块列表项」= esbuild.mjs 删 tokens.css 数组行 → split-guard ④ 红
  （「应含模块 tokens.css：expected -1」）+ 还原绿；
- 变异 E「摘除域钩调用点」= main.ts 删 snapUsageMeterOnRunEnd() 行 → **三红**：
  smooth-counter 行为断言红（弧定格 '59' ≠ '5'——行为面同红证）+ smooth-counter 结构锚红
  （mainSrc 应含钩调用点）+ split-guard ② 守恒红（5194 ≠ 5195）+ 还原绿；
- 变异 F「模块字节漂移不重跑 build」= messages.css 第 38 行多一空格 → split-guard ③
  生成物新鲜度红（styles.css ≢ 拼接）+ 还原 + rebuild 后绿。

**观察项（非本批缺陷——P-23 复跑窗口径证据在案）**：verify:integration 全量 8 文件并行轮次
间歇红（本批亲跑 3 红/9 轮），红面恒 = ui-golden-dom「外部修改横幅…#D-01 窗口 6080ms」
（entry_appended 落盘 × 轮询周期时序交织）。**净态判别**：单文件定向 6/6 全绿（本批树）；
`git clone` 干净检出 HEAD 基线（64f6887，无本批改动）同机复跑 = **同面红（2 红/6 轮 + 复现轮
1 红）**——既有负载敏感面非本批回归（TASK-079 §4 已立案同面：「8 worker 并行冷启动轮次」，
串行确定性全绿）。本批交付门禁以全绿轮次为证（多轮全绿 + 单文件确定性全绿 + 基线对照），
与 TASK-079 同口径。本批零 src/ 宿主面改动（红面 = 宿主 watcher 时序，写域外）。

## §5 台账口径（发版承载）

本批 = **R-68/R-65 处置载体**：发版 CHANGELOG 注「**R-68/R-65 拆分处置**」（styles.css
3738 → 11 域模块拼接守恒 + main.ts 2976 → 2601 六文件守恒）。CHANGELOG.md 非本批研发写域
（发版批落地——本注记即移交凭据）。螺旋台账 R-68/R-65 两行的「处置载体」指针指向本单
（总调度域回写）。

## §6 交付自检声明

纯结构拆分零行为变化：CSS 侧唯一差异 = 模块文件新增 + esbuild 拼接步（styles.css/
media/main.css 双 cmp 零差异亲证）；TS 侧唯一差异 = 六段域体搬运 + import/钩接线
（钩体逐字、语句序保真、绑定置换同值同时点）；测试侧 = 守卫重锚扩容 + 5 件源锚路径重锚
（零断言放宽）。无 git 写操作；无平台写操作；临时脚本/基线对照均驻 /tmp（§4.3）。
预算 90 分钟内完成（实现/门禁/变异/冒烟/对照全义务未降标准）。
