# TASK-093 ｜ 批 P6：耗时展示双连（Issue #198/#199，fresh context）

> 来源：批 P6 立项（`docs/tasks/TASK-002-issue-patrol.md` 台账「198/199 人类反馈双连建号」行——
> #198 会话轮耗时秒表 + #199 组卡聚合耗时流动，P5 收官衔接，零滞留纪律建号即立项）。两 Issue
> 正文为权威规格（无 token 公共 GET 复核全文在案：`api.github.com/repos/tecaccc/Sdysyhj/issues/198`
> 与 `/issues/199`——本批开工亲取，标题「会话轮耗时秒表：问题发送后 run 级计时展示（starting
> 起表→running 流动→终态定格「本轮 Ns」）」与「组卡聚合运行期耗时流动展示：成卡时 elapsed
> 空窗（成员全 running）+无 tick 更新链恒不刷新」，state=open；人类反馈来源 + 总调度诊断亲证链
> 在案）。执行：研发 Agent（fresh context，批 P6）。
> 门禁全绿亲跑：tsc ✅ / build ✅ / verify:unit **111 文件 1564 例**（基线 1542 + 本批净增 22；
> 净态复跑全绿）/ verify:integration **8 文件 48 例**（净态全绿；全量并行窗偶发 1 红 = 预存
> golden 墙钟窗 flake——隔离复跑 10/10 绿 + 全量复跑 48/48 绿双证，§3 留痕）；P-10 变异
> 六向全红亲跑（备份→变异→定向跑→还原，sha256 前后核证 3 文件全 restored-OK；红计数
> M1–M6 = **37 红**例，见 §2 变异表）；P-23 负载窗按派发令跳过继承（禁 CPU 压力 worker/
> 负载轮——净态为准）。

## §0 编号防撞 + 写域亲证

**编号防撞亲证（开工时点）**：全仓 `grep -rn "TASK-093"`（排除 node_modules/.git）= **0 命中**
亲证 + `ls docs/tasks/` 末号 = TASK-092——本单启用 TASK-093（派发令明示「grep TASK-093 零命中
亲证后用——092 已占」）。

**写域亲证（P-11）**：收工 `git status --short` 亲证 = **8 改 + 3 新建 = 11 文件**：
webview/main.ts（#198 setRunState 两点接线——starting 起表 / wasRunning→非 running 定格，
+2 行）/ webview/main/runElapsed.ts（新建 69 行，#198 域体——DOM 载体/计时态/状态机/读值
格式化/附段句柄）/ webview/render/messages.ts（#199 主域——createFlowElapsed 公共底座 +
memberLiveMs 读取器 + buildToolGroupCard 组头订阅 + formatElapsed 导出单源）/ webview/styles/
composer.css（#198 载体样式——.usage-run-elapsed 规则）+ webview/styles/styles.css（**生成物**
——concatStyleModules 构建期拼接产物，改模块后 `npm run build` 重跑生成，勿手编纪律遵守）/
test/unit/run-elapsed-batchP6.test.ts（新建 10 例）/ test/unit/toolcards-group-elapsed-batchP6
.test.ts（新建 12 例）/ test/unit/composer-batch-a.test.ts（A-③ 断言面收紧重锚——intent 不变，
§1 留痕）/ test/unit/visual-typography.test.ts + visual-spacing.test.ts（字号/间距计数合法升基
归因）+ test/unit/webview-split-guard.test.ts（MAIN_TS_LINES/守恒总和/composer.css pin 升基）
+ docs/tasks/TASK-093-batchP6-elapsed.md（本单，新建）。**写域与派发令完全一致**：
`webview/main.ts` ✅ / `webview/render/messages.ts` ✅ / `webview/render/`（flowTicker 家族
扩展——本批 createFlowElapsed 底座实落 messages.ts，零新文件）✅ / `webview/styles/**` ✅ /
`test/` ✅ / `docs/tasks/TASK-093` ✅。**src/ 零触碰**（零协议新成员——#198/#199 均纯 webview
侧展示域，run_state 既有事件驱动）。**无 git commit/tag/stash/branch 写操作**（只读 git
status/diff 用于自检）；**无平台写操作**（零 Issue/PR/评论动作——Issue 正文仅无 token 公共
GET 复核，curl 亲取留档）。

**环境事件留痕（resume 断点）**：本单为 resume 续跑产物（上游 429/中断——设计已批准，工作树
零产出退出后按总调度批准方案落盘）。续跑窗内 `node_modules/` 磁盘态一度被外因清除（npm 缓存
`npm install --offline` 恢复成功亲证——tsc/vitest/esbuild 全链恢复，§3 门禁全绿在此环境复跑）。

**预算与断点纪律在案**：批 P6 开工→主体交付（双修向 + 22 例 + 六向变异）一窗内完成。P-23
负载轮跳过继承（派发令「禁 CPU 压力 worker/负载轮——净态为准」明示）。

## §1 逐项修向与落点（Issue 正文权威 + 研发定夺留痕）

### #198 会话轮耗时秒表（run 级计时——#177 流动机制第三消费面）

**根因链复核（改造前亲证）**：运行期耗时展示仅存在于块级（工具卡 elapsed + thinking 标签）；
run 级（一问一答全会话轮）总耗时**零载体**——`#status-line` 已随 #107 整行退役（running 态
由发送钮双态承载，tok/s 并入用量 title）。用户发送问题后「这一轮跑了多久」无任何直读面。

| 方案点（正文） | 落点（文件:行） | 修向 + 研发定夺留痕 |
|---|---|---|
| ① run 级计时状态机 | webview/main/runElapsed.ts:33-35（runTiming：startAt/frozenMs）+ :37-69（runElapsedStart 起表 / runElapsedFreeze 定格）+ webview/main.ts:1026-1032（setRunState 两点接线） | starting 单一置位点起表（`runTiming.startAt = Date.now()`）→ running（starting/streaming 均为 isRunning 态）流动 → 终态定格（wasRunning→非 running 转变点：idle/aborted/error 三终态同定格「本轮 Ns」——正文「区分文案可留痕」为可选面，本批不区分留痕）；下一轮 starting 清零重启（多轮独立计时 run 粒度——正文方案 5）；无 startAt 窄路径零定格不杜撰。 |
| ② 载体（研发定夺留痕——正文两候选二选一） | webview/main/runElapsed.ts:16-22（span#run-elapsed 构造 + usage-line 内环后追加）+ webview/styles/composer.css:393-407（.usage-run-elapsed 规则） | **取 b) 用量行 usage-line 内部附段** span#run-elapsed（环后追加），弃 a) 发送钮旁 chip。理由：① 与 tok/s 同族信息密度（正文字面——时间/速率同属「本轮运行状况」语义域收敛同一可视口）；② #107 退役口径零回潮——独立附段非 STATE_TEXT 拼段复辟（usage-line 为 #104/#109 后仅存底部状态可视口，与已退役 #status-line 零同构）；③ 硬编码 zh「本轮 Ns」与 usage 域先例同族（usageTitleText 中文文案族——usage 域文案不入 i18n 键表口径）。usage-line 子元素非 #input-bottom 直接子项——usage-row-rich 行序断言零破坏（§2 ④-2 载体锚断言在案）；空态 hidden 零占位（[hidden] 全局守卫 #82 生效）。 |
| ③ 流动机制（#177 共乘单源零新计时器） | webview/render/messages.ts:250-322（createFlowElapsed 公共底座——FlowElapsedView 订阅 flowSubscribers 单源）+ runElapsed.ts:48-56（read/format 消费面） | 复用 #177 flowTicker 家族（messages.ts flowSubscribers/flowTickerEnsure 单源——**零新增 setInterval** 亲证：M3 变异面 + 源面断言 ③）；每拍 Date.now 差值重算非累计增量（显形后首拍即权威值零漂移自愈——#177 降级面口径延续）；隐藏窗间隔驱动浏览器原生节流 ≥1Hz 天然降档（不可见期零白耗，#177 口径）。元素永驻 DOM（isConnected 恒真——生命周期唯一驱动点 = setRunState 状态翻转）。 |
| ④ 定格语义 | runElapsed.ts:57-69（runElapsedFreeze——frozenMs 权威终值 + 「本轮 Ns」常驻） | 终态后「本轮 Ns」保留展示至下一轮 starting 清零（正文方案 4 字面）；aborted/error 同定格；流动态 `Ns`（formatElapsed 0.1s 位——与工具卡/组卡计时显示族三面同格式单源）。 |
| ⑤ 隐藏窗冻结/静止零开销 | 结构性达成（③ 共乘口径 + ④-2 空态 hidden） | 静止零开销 = 空态零订阅零 interval（③ 定时器计数断言：idle 态 0）；隐藏窗冻结 = 浏览器原生节流（#177 已验证机制，无新代码面）。 |

### #199 组卡聚合耗时流动（组卡头 elapsed 空窗 + 无 tick 链——#191 前移聚合暴露的缺口）

**根因链复核（改造前亲证）**：组卡头 elapsed 段（buildToolGroupCard 旧 :315-317）仅在构造时
一次性渲染：`frozenMs` 求和取 memberFrozenMs（只有终态成员有值）。聚合发生在
tool_execution_start（#191 前移收拢），此时成员全部 running（frozenMs=null）→ elapsedEl 空文本；
此后成员逐个完成，但组卡头无 tick 更新链（flowRelayoutToolRun 卡复用不重建，elapsedEl 永不
刷新）→ 聚合运行期间组卡头耗时恒空，聚合完成后也不刷新。与「工具聚合后看不到聚合工具的耗时」
报障完全吻合。

| 方案点（正文） | 落点（文件:行） | 修向 + 研发定夺留痕 |
|---|---|---|
| ① 组卡头流动耗时（FlowTickSubscriber 家族） | webview/render/messages.ts:331-373（buildToolGroupCard 组头 elapsed 接 createFlowElapsed——read() 求和面）+ :366-368（构造点首评） | running 成员在位 = **Σ(终态成员 frozenMs + 在途成员 now−startAt)** 流动求和显示（每拍 0.1s 位必变位——#177 秒表口径）；全成员终态 → 定格终值退订；无计时成员（历史重放零时源）零显示不杜撰（#53 口径零变化）。求和面读成员视图**实时读取器**（memberFrozenMs/memberLiveMs——#D-04 迟到 status 经组内就地刷新后下一拍自然重算，正文方案 4「迟到终态事件触发 relayout 时求和面自然刷新」——本实现更优：不依赖 relayout，tick 链每拍重算）。 |
| ② 起表基线（成员 startAt 已有） | messages.ts:1224-1231（ToolCardView.memberLiveMs 读取器） | 求和口径 = 终态成员 frozenMs + 在途成员 elapsed(now)——与单卡 refreshElapsed 流动分支同源判据（三重判据逐项对齐：status=running × startAt 非空 × frozenMs 空——组头求和面与单卡面零分叉）；**formatElapsed 共源**（messages.ts:245-249 导出单源——工具卡/组卡/run 级三消费面同格式，正文「与单卡 formatElapsed 共源」字面）。 |
| ③ 生命周期（组卡销毁退订） | messages.ts:262-322（FlowElapsedView.onFlowTick——isConnected 自退订） | 组卡销毁（run 边界 resetToolFlowAggregation 丢段 / 会话切换 clearMessages 旧卡离线）→ 至多 100ms 一拍自退订（#177 ToolCardView.tick isConnected 同构——悬挂长鸣防线）；段生长重建卡 = 新订阅者随新卡（旧订阅者自清）；卡复用（成员序列全等）= 同一订阅者持续在表（成员视图恒等——实时读取器照常新鲜）。 |
| ④ #D-04 迟到 status 兼容 | ① read() 实时读取器（结构性达成） | 迟到终态事件（组内就地刷新零重排）→ 组头下一拍求和读 frozenMs 定格（§2 ④-2 断言：收拢后 status(success) 到达 → 下一拍 0.6+0.6 frozen 定格求和 + 停表）。 |

**共享底座定夺留痕（createFlowElapsed——#198/#199 两消费面公共）**：read() → {ms, live} 三态
（null 清空退订 / live=true 订阅流动 / live=false 定格退订）+ format(ms, live) 回调（#198
「本轮 Ns」定格词形 / #199 纯 formatElapsed）+ isConnected 自清理（#199 组卡依赖；#198 元素
永驻不依赖——两消费面口径各自适配注释留痕 messages.ts:246-249）。**共乘纪律**：两消费面 +
既有工具卡/thinking 订阅全部共享 flowSubscribers 单源——messages.ts 源面恰一处 setInterval
（#177 结构锚扩容 #199 后保持，§2 ③-1 断言）。

**域拆分留痕（R-65 承接）**：#198 域体若驻 main.ts（+65 行）= 3062 越线 R-65 阈值 3000 →
按批 N usageMeter / 批 M1 modelMenu / 批 M5 composerQueueDraft 拆分纪律整体迁出
webview/main/runElapsed.ts（新模块入守恒算式——拆出即守恒）；main.ts 净增 2 行（setRunState
两点接线——starting 块合并一行 + freeze 挂既有 wasRunning 块内一行）。

## §2 测试义务（P-10 变异 ≥1/项 + 新增例数 + 守卫升基）

**新增例数 22**（两载体，Issue 验收全映射）：
- `test/unit/run-elapsed-batchP6.test.ts`（新建 **10** 例，#198 验收 1~4 全映射；完整挂载链
  = ChatPanel.getHtml 真实模板 + 动态 import webview/main.ts + run_state MessageEvent 投递）：
  ①-1 完整生命周期（起表 0.0s → streaming 5 拍每拍必变位 → idle 定格「本轮 0.5s」常驻零跳动）/
  ①-2 aborted/error 同定格 + 下一轮清零 / ②-1 两轮独立计时（轮二 0.7s 非累计 1.9s）/
  ②-2 重复 idle 幂等零复活 / ③-1 源面零 setInterval（main.ts + runElapsed.ts 两文件可执行源
  + 底座接线锚）/ ③-2 定时器计数（起表恰 1 interval / 流动恒 1 / 定格归零——空态 0 静止零开销）/
  ④-1 STATE_TEXT 零复辟（#status-line DOM 零存在 + main.ts 源零 STATE_TEXT/refreshStatusLine/
  statusLine + 载体 = usage-line 内 span 非状态行）/ ④-2 载体锚（环后追加 + input-bottom 行序
  零破坏 + #79 交互面零触碰）/ ④-3 空态零占位（环本体零文本 + 附段文本域正则约束）/
  ④-4 CSS 契约（mono/sm/0.75 降调 + [hidden] 守卫锚）。
- `test/unit/toolcards-group-elapsed-batchP6.test.ts`（新建 **12** 例，#199 验收 1~4 全映射；
  render 层直挂 = toolcards-earlyfold/crossmessage 同链路 + fake timers 定步）：
  ①-1 成卡即流动（双工具执行开始事件成卡 → 起表 0.0s + 5 拍每拍必变位——旧形态恒空文本即红）/
  ①-2 混合态求和（1 frozen + 2 live = 0.7+1.0+1.0）/ ①-3 在途冻结转流 / ②-1 全成员终态定格
  （0.7+1.2+1.8=3.7s + 逐块交叉验证 + 5s 零漂移）/ ②-2 全员定格停表（定时器归零）/
  ③-1 共乘单源（组级+成员卡 3 订阅 1 interval + 源面恰一处 setInterval/clearInterval）/
  ③-2 组卡销毁退订（resetToolFlowAggregation + 视图移除 → 下一拍自清归零）/ ③-3 段生长重建
  （新卡重建新订阅者 + 求和含新成员 + 仍一表）/ ④-1 历史重放（无时源零显示 + 零订阅——
  #53「不可知不杜撰」语义零变化）/ ④-2 #D-04 迟到终态下一拍自然刷新（无 relayout 也刷新 +
  定格停表）/ ④-3 thinking 零计时贡献（#129 语义保持）/ ④-4 单工具轮阈值语义（组头零面）。

**守卫锚合法升基（批 P6 净增，留痕）**：webview-split-guard.test.ts MAIN_TS_LINES
**2997 → 2999**（+2：#198 setRunState 两点接线——域体迁出 runElapsed.ts 承接 R-65 阈值）+
守恒总和 **5783 → 5854**（+71：main.ts +2 + runElapsed.ts 新模块 +69 入算式——批 N 拆分
同构「拆出即守恒」）+ composer.css pin **431 → 445**（+14：.usage-run-elapsed 规则 + 注记）+
ORIGINAL_STYLES_CSS_LINES **3938 → 3952**（+14 同源）；visual-typography.test.ts
**sm 40 → 41**（.usage-run-elapsed 字号 sm +1——计时显示族三面同档）+ **mono 对锁 25 → 26**
（附段 mono 载体 + 复位对锁同步）；visual-spacing.test.ts **xs 95 → 96**（附段 margin-left
xs +1）；composer-batch-a.test.ts A-③ 断言面收紧（`el.textContent === ""` → 环本体
`.usage-ring` textContent——intent 不变：#109 常驻文本退役判据收紧至环本体，#198 附段为新
独立面非微文本对回潮，重锚归因注记在测试内）。

**P-10 变异六向全红亲证**（/tmp/sdy-mut-p6/ 备份→变异→定向跑→还原，sha256 前后核证
baseline.sha 3 文件全 成功——#198 三向 + #199 三向，每方案点 ≥1 达标）：

| # | 变异（回退面） | 定向跑结果（红例数） |
|---|---|---|
| M1 | #198 ① 状态机退役（runElapsedStart/Freeze 置空体——return 前置） | **红×5**（①-1/①-2/②-1/②-2/③-2——生命周期族共同消费面） |
| M2 | #198 ③ 流动订阅摘除（runElapsedRead live 恒 false——只首评不订阅） | **红×4**（①-1/①-2/②-1/③-2——流动与计数双断言面） |
| M3 | #198 ④ 载体回退（starting 钩子内附段 id 改 status-line——状态行复辟形态） | **红×6**（①-1/①-2/②-1/②-2/④-1 零回潮锚直红/④-3——#107 退役口径门禁） |
| M4 | #199 ① 组卡 tick 链退役（构造点零首评——回退一次性渲染形态） | **红×7**（①-1/①-2/①-3/②-1/③-3/④-2/④-3——成卡空窗主修向 + 流动求和族） |
| M5 | #199 ② live 求和读值退役（memberLiveMs 恒 null——只有 frozen 计入） | **红×7**（①-1/①-2/①-3/②-1/③-3/④-2/④-3——混合态求和 + live 读值族） |
| M6 | #199 ③ 销毁退订摘除（onFlowTick isConnected 分支删除） | **红×4**（②-2/③-2/④-1/④-2——停表/自清/历史零订阅族） |

**变异合计 37 红例**（M1 5 + M2 4 + M3 6 + M4 7 + M5 7 + M6 4）；还原后 sha256 核证 3 文件
全 restored-OK、全量 111 文件/1564 例复跑全绿亲证。

## §3 门禁与既有 flake 对照

**净态全量绿亲跑**：tsc `--noEmit` ✅ 零输出 / `npm run build` ✅（styles.css 生成物重拼传播
——composer.css 模块改动后重跑 build，split-guard「生成物新鲜度」断言绿亲证）/ `verify:unit`
**111 文件 1564 例全绿**（基线 1542 + 净增 22；新增例全部确定性路径：jsdom 直挂 + fake
timers 定步 / 完整挂载链 + MessageEvent 投递 + fake timers 定步——零墙钟依赖）/ 
`verify:integration` **8 文件 48 例净态全绿**（复跑多轮绿）。

**同窗偶发 1 红（预存 flake 同签名，非本批引入——隔离复跑 + 全量复跑双证）**：签名 =
`ui-golden-dom.test.ts > golden-timing-interleave > 外部修改横幅出现 → 刷新消失 → 零复发`
（waitFor 超时——墙钟窗签名，TASK-089/090/091/092 §3 连续四批留痕同签名同例）。**双证**：
① 隔离复跑恒绿（`npx vitest run test/integration/ui-golden-dom.test.ts` 10/10 绿）；② 同窗
全量复跑绿（48/48——本批改动面 = run 级秒表 + 组卡耗时流动，与该例消费面 SessionFileWatcher
外部修改横幅/轮询零交集）。处置口径与批 P2/P3/P4/P5 一致（净态为准）。

**环境事件留痕**：续跑窗内 node_modules 磁盘态一度被外因清除（ENOTCACHED/ENOTEMPTY 错误
链亲证）——`npm install --offline` 自 npm 缓存恢复成功（141 包 + .bin 链接全量恢复），
恢复后全门禁复跑亲证全绿（§开头门禁值即恢复态亲跑值）。

**P-23 负载窗跳过继承**（派发令明示「禁 CPU 压力 worker/负载轮——净态为准」）：净态全量绿
+ 预存 flake 双证构成本批稳定性判据。

## §4 交付物清单

| 产物 | 文件 | 形态 |
|---|---|---|
| #198 共享底座 | webview/render/messages.ts:250-322（FlowElapsedView + createFlowElapsed 工厂）+ :245-249（formatElapsed 导出单源） | flowTicker 家族第三/四消费面公共底座（read→{ms,live} 三态 / live 订阅 / 终态定格退订 / isConnected 自清理） |
| #198 域体 | webview/main/runElapsed.ts（新建 69 行） | span#run-elapsed 载体（usage-line 环后）+ runTiming + start/freeze 状态机 + read/format + 附段句柄 |
| #198 接线 | webview/main.ts:1026-1032（setRunState 两点） | starting 起表（starting 块合并行）+ wasRunning→非 running 定格（既有块内一行） |
| #198 载体样式 | webview/styles/composer.css:393-407 | .usage-run-elapsed（mono/sm/0.75/margin-xs——计时显示族三面同档） |
| #199 组头订阅 | webview/render/messages.ts:331-373（buildToolGroupCard elapsed 段） | read() 求和面（frozen ?? live 逐成员）+ 构造点首评 + 每拍重算 |
| #199 live 读取器 | webview/render/messages.ts:1224-1231（memberLiveMs） | running × startAt × 未定格三重判据（与单卡 refreshElapsed 同源） |
| 测试 | test/unit/run-elapsed-batchP6.test.ts（新建 10）+ test/unit/toolcards-group-elapsed-batchP6.test.ts（新建 12） | 验收全映射 + 变异锚 M1-M6 |
| 守卫升基 | webview-split-guard / visual-typography / visual-spacing / composer-batch-a | 行数守恒 + 计数 + 断言面收紧（归因注记在各测试内） |
| 任务单 | docs/tasks/TASK-093-batchP6-elapsed.md（本单，新建） | §0-§5 |

## §5 残留与移交声明

- **零阻塞残留**。#198/#199 全量交付（门禁净态全绿 + 变异六向 37 红例 + 预存 flake 双证留痕）。
- **移交 1（#198 定格残留与模块态）**：run 级计时态为模块级（runElapsed.ts 单驻）——webview
  不重载即跨会话保留 frozen 残留（下一轮 starting 清零自愈；会话切换不清零——run 级语义
  与会话级正交，Issue 边界注记「会话累计时长如需求另行立项」同族口径）。若后续人类对
  「切换会话后残留上一会话定格值」有观感异议，回退面 = clearMessages 挂点补一次清零（本批
  不实现——正文未列该条款，以「保留至下一轮 starting」字面为准）。
- **移交 2（#198 hidden 冻结态语义）**：定格期附段恒显（保留展示口径）；空态 hidden 零占位。
  「定格后自动消隐」形态留人类观感反馈后另定（正文「保留展示至下一轮」字面为准）。
- **移交 3（#199 组段 1 工具平铺零组头）**：单工具段平铺（#185 阈值语义保持）——组头流动面
  只在成卡段生效；单卡 elapsed 既有 #177 流动面保持（两载体互不牵连，§2 ④-4 断言）。
- **注（usage-line 点击命中区扩面）**：#198 附段使 usage-line 命中区宽度随文本扩（运行期/
  定格期）——#79 信息卡开合命中面同步扩大（同 hover 填充域内，无新交互面）；空态 hidden
  恢复恒 16px 环零文本占宽口径（#116 净收益保持，§2 ④-3 断言）。
