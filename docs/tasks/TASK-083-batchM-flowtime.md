# TASK-083 ｜ 批 M-flowtime：计时显示秒表式连续流动（Issue #177，fresh context）

> 来源：人类指令（Issue #177：「时间是按照 0.5 秒跳动的……我看其他的方案有一种一直在变动的
> 那种跳动方案……很丝滑那种」——期望时间计数呈秒表式连续流动而非阶跳）。Issue #177 正文为
> 权威规格（GET 复核全文亲证：open / type:feature / agent:todo；正文含现状诊断两阶跳面 +
> 方案六条 + 验收五条）。总调度诊断亲证两阶跳面 = 工具卡耗时 500ms 阶跳
> （TOOL_ELAPSED_TICK_MS/messages.ts:151 + formatElapsed）+ thinking 1s 整数跳
> （THINKING_TICK_MS + refreshLiveElapsed）；精度面（0.1s）已够流动显示位，缺 = 刷新频率。
> 执行：研发 Agent（fresh context）；门禁全绿亲跑（tsc / build / verify:unit 95 文件
> 1351 例 / verify:integration 8 文件 48 例）；P-10 变异自证三轮全红亲跑（/tmp 备份→变异→
> 定向跑→还原，零仓库污染，用后即清）。

## §0 编号防撞 + 写域亲证

**编号防撞亲证（开工时点）**：全仓 `grep -rn "TASK-083"` = **0 命中**（含 docs/tasks/、
TODO-List.md、源码、CHANGELOG——开工时点 67534ac 亲证在案）+ `ls docs/tasks/` 现存末号 =
TASK-082（批 L 双张）——本单启用 TASK-083（文件名按派发指定 =
`TASK-083-batchM-flowtime.md`）。落盘前重探：目标文件仍不存在 + TASK-083 全仓命中仅本批
两产物（任务单 + 新测试簿自引）。

**写域**：`webview/render/messages.ts`（共乘单源 ticker + 两消费面接入）、
`webview/render/motion.ts`（常量 ELAPSED_FLOW_TICK_MS + THINKING_TICK_MS 退役）、
`test/`（新簿 messages-flowtime.test.ts 11 例 + 三既有簿合法重锚）、本任务单。
**零 i18n 键新增**（thinking.elapsedLive 既有纯字符串模板键直接消费十进制参数——CLDR
兼容核验见 §1.3）、零协议变更、零新依赖、零 src/styles/main.ts 触碰。无 git commit /
无平台写操作（Issue 回写归总调度；GET 复核 Issue 正文为只读）。

**#176 共存亲证（派发预警面）**：#176（cede92c）在 HEAD 落地 smoothCounter 域——本批
开工前 git log/亲读其改动面（charSmooth 追赶器 + setTarget 突发到达 + scheduleCountRefresh
500ms 节流自续 + freezeTiming snap）。本批 **零触碰零回退**：THINKING_CHARS_SMOOTH_*
/ THINKING_COUNT_REFRESH_MS / scheduleCountRefresh / freezeTiming 族全原样在位
（smooth-counter.test.ts 17 例全绿复跑亲证）；#176 §4 盘点表「时间计数已线性」两豁免条目
（思考 1s tick / 工具 500ms tick）由本 Issue 接续——豁免条目转接入面，盘点其余条目零触碰。

## §1 修向与落点（正文方案节六条逐项 + 研发定夺留痕）

**根因亲证**：工具卡 `refreshElapsed` running 分支逐卡挂 `setInterval(tick, 500)`（per-instance
×N）+ thinking `startLiveTimer` 挂 `setInterval(refreshLiveElapsed, 1000)` 整数秒——两阶跳面
均为**刷新频率**问题（显示精度 0.1s 已够位）。修向 = 共乘单源 100ms 流动 ticker + 两消费面
随迁（定格 snap / 跨终稿交接 / stalled 语义零变化）。

1. **刷新频率 ~100ms 连续流动（方案 1 + 频率定值留痕）**：`webview/render/motion.ts:42`
   `export const ELAPSED_FLOW_TICK_MS = 100`（研发定夺：0.1s 显示精度下 100ms 刷新 = 每次刷新
   显示位必变——Issue 正文「0.1s 精度下 10Hz 更新 = 每次刷新数字必变 = 秒表丝滑感」判据；
   100ms interval 而非 60fps rAF：rAF 依赖渲染机会（流式长任务饱和下被饿死，#174 教训同族）
   且 jsdom rAF 不可控时序断言面劣于 interval fake timers 先例（smooth-counter.test.ts 配方）；
   #53 `TOOL_ELAPSED_TICK_MS=500` 与 #164 `THINKING_TICK_MS=1000` 两阶跳常量随本 Issue 退役
   （升频率不升精度——显示位数零变化，#53 正文「本 Issue 升频率,精度格式零变化」）。
2. **共乘单源 ticker（方案 2——禁实例级 setInterval×N）**：`messages.ts:159-207` 新增
   flowTicker 域——`FlowTickSubscriber` 接口（`onFlowTick()` 每拍回调）+ `flowSubscribers`
   订阅集 + `flowTickerEnsure/StopIfIdle`（惰性起停：首订阅起表 / 末订阅停表——idle 零悬挂
   interval）+ `flowSubscribe/flowUnsubscribe` 入册/退订。**N 卡并发 = 1 ticker + N 订阅**
   （卡片增删零新定时器；#155 共乘先例的实例间升级）。两消费面接入：
   `ToolCardView`（messages.ts:917 running 分支入册 / 三停摆分支退订——原 interval 挂摘状态机
   同构随迁）与 `ThinkingBlockView`（:611 startLiveTimer 入册 / :649 stopTiming 退订）。
   更新体 = 单 textContent 写/卡/拍（#53「不进流式渲染热路径」约束保持——多卡并发流量预算
   = N 节点 × 10Hz textContent，远低于 60fps 帧预算；jsdom 不可见真实帧率/功耗残差 = P-02
   NFR 代理不可见面显式留痕——设计界为单节点写，真机流畅度不在本仓可测面）。
   **工程定夺留痕（计时域锚）**：模块级 ticker 句柄携「起表时全局 setInterval 引用」锚
   （messages.ts:175-186）——测试环境 fake timers / interval shim 逐例切换计时域，旧域句柄
   随旧时钟死亡（永不再触发）；域引用变更即作废重挂（sinon 每次 install 的全局函数身份
   不同——/tmp 探针实测亲证），跨域旧句柄跳过 clear（死亡句柄不可清，盲清可误伤同号活
   定时器）。此锚使跨例模块级订阅残留零误判自恢复，**非生产路径行为**（浏览器域恒定 =
   单次起表语义不变）。
3. **thinking 标签流动化定夺（方案 3）**：**采 0.1s 参数化**（`refreshLiveElapsed`
   messages.ts:625-631——`d("thinking.elapsedLive", { n: seconds.toFixed(1) })`，字符串参数
   恒一位小数位；数值直传会丢 `.0` 尾零故字符串化）。**i18n CLDR 兼容核验留痕**：
   `thinking.elapsedLive` / `thinking.elapsedDone` 在 zh-CN 与 en 两包均为**纯字符串模板**
   （非复数形态记录，i18n.ts 键表亲证）→ d() 走 interpolate 直插路径**不经 pluralCategory
   选形**——十进制参数安全（zh「已思考 12.3 秒」/ en「Thinking for 12.3s」均自然）；CLDR
   复数键（thinking.chars / tool.foldExpand，count 选形 one/other）保持整数消费零触碰
   （小数入 count 会破 en `count === 1 → one` 选形——本批不涉）。**定格词形保持整数**：
   elapsedDone 仍 `Math.round(frozenMs / 1000)`（#163「思考了 N 秒」口径零回退——流动仅
   live 态）；首秒「思考中…」初始词形保持（<1s 不刷，#163 语义零变化）。
4. **定格 snap 保持（方案 4）**：frozenMs 权威零变化——`refreshElapsed` 三停摆分支
   （无时源/已定格/终态定格）、`adoptTiming` 跨终稿交接、`captureTiming` 采集即停表、
   `freezeTiming`（thinking 族 finalize/收养/采集三路径共源）全语义同构，仅挂摘面从
   per-instance interval 随迁为订阅退订；定格后停摆零漂移（既有 messages-toolcards ④ /
   motion-batchM4 定格族 / smooth-counter 定格族全绿复跑亲证）。
5. **stalled 检测挂点随迁（方案 5）**：`TOOL_STALLED_AFTER_MS = 30_000` 零变化（阈值语义）；
   挂点 = `tick()` 体内 `refreshStalled()`（messages.ts:924-932）随 elapsed 同拍共乘——
   原 per-card 500ms interval 拍 → 100ms flowTicker 拍（检测频率随拍升格，**阈值判定语义
   零变化**：30s 无活动 → stalled，新活动自清，终态零 stalled 面——render-content
   batchM3b #155 四例全绿复跑 + 本批新簿 ④ 回归亲证）。脱离文档自停表守卫（会话清场丢弃
   视图）保持（tick 体 isConnected 检查原位）。
6. **降级面定夺（方案 6）**：**隐藏 tab 流动继续、不挂 #143 式可见性门控**（motion.ts:31-36
   常量注 + 本条留痕）——时间流动属信息显示域（**#157 装饰动效门控不适用**，口径同 #176
   数值插值：数值/时间承载信息不可随动效偏好关停）；interval 驱动在后台 tab 由浏览器原生
   节流（≥1Hz）即**天然降档**（不可见期零白耗）；且每拍显示值 = Date.now() 差值重算（非
   累计增量）——显形后首拍即权威值**零漂移自愈**，无需 #146/#143 的显形强刷挂点
   （#143 渲染泵 hidden 跳过针对 DOM 重渲染成本；本面单 textContent 写成本可忽略）。

## §2 测试义务（新增 11 例 + 既有重锚 + P-18 判据解耦）

**新增用例簿**：`test/unit/messages-flowtime.test.ts`（11 例，fake timers 配方沿
smooth-counter.test.ts 先例 + messages-toolcards intervalQueue 先例）：
- ① 流动断言 2 例（验收 1）：工具卡 elapsed 500ms 观察窗 ≥3 次变化 + 强断言每拍必变位
  （5 拍 5 变 0.1→0.5s——500ms 阶跳回退形态即红）；thinking 标签首秒「思考中…」→ 1s 起
  「已思考 1.0 秒」→ 1.5 秒流动（同窗判据）；
- ② 单源驱动 2 例（验收 2）：定时器计数（4 并发 running 卡 = `vi.getTimerCount() === 1`，
  实例级×N 即红；部分定格不停表 / 全员定格 0）+ 注册计数（真实定时器域 spy：3 卡 +
  thinking + 扩容 2 卡 = 恰 1 次 setInterval 注册（delay=100）+ 停表 clear 兑底 + 复活重起
  第 2 次注册——**jsdom rAF 内部以 setInterval(16.67ms) 实现（jsdom Window.js 实测亲证）**，
  桩隔离 rAF 后计数面 = 真实浏览器口径留痕）；
- ③ 定格 snap 回归 2 例（验收 3）：工具卡 flowing 1.2s 拍间定格 →「1.2s」常驻（后续 5s
  零漂移 + getTimerCount 0 + 跨终稿交接保持）；thinking flowing「已思考 1.2 秒」→
  finalize「思考了 1 秒」（Math.round #163 口径）零漂移 + 节流句柄一并清场；
- ④ stalled 回归 1 例（验收 4）：30s 无输出 →「无响应」（elapsed 流动不停——同拍双驱动
  亲证）+ 5s 保持 + 新输出自清回「进行中」（#155 恢复自清语义零回退）；
- ⑤ 结构锚 3 例 + i18n 兼容 1 例：messages.ts 可执行源（剥注释）恰一处 `setInterval(` /
  一处 `clearInterval(`（共乘单源结构锚——实例级×N 回归即红）+ stalled 挂点驻 tick 体 +
  订阅回调单源 `subscriber.onFlowTick()` + 频率定值锚（motion.ts
  `ELAPSED_FLOW_TICK_MS = 100` 字面）+ 旧阶跳常量退役零残留（TOOL_ELAPSED_TICK_MS /
  THINKING_TICK_MS 剥注释零命中）+ i18n 十进制参数兼容（zh「已思考 12.3 秒」/ en
  「Thinking for 12.3s」/ 复数键 thinking.chars 整数选形不受影响 + locale 复位）。

**P-18 纪律**：判据值一律测试侧字面量独立锚定（TEST_EXPECTED_FLOW_TICK_MS = 100 /
TEST_EXPECTED_STALLED_MS = 30_000 / TEST_FLOW_WINDOW_MS = 500 / TEST_MIN_FLOW_CHANGES = 3 /
期望文案字面「已思考 1.0 秒」「1.2s」「无响应」）——实现常量漂移即红；实现常量不 import
作判据输入。

**既有用例重锚（本批合法演化，非放宽）**：
- `test/unit/messages-toolcards.test.ts`：④ 头注 + test 1 判据字面 500 → 100（#177 刷频
  契约重锚——阶跳即红语义保持）+ test 1 收尾增终态化一行（**订阅生命周期卫生**：模块级
  ticker 订阅集跨例持久，在计视图不终态化会持续入册——后续例的停表断言零跨例污染；
  收尾行零新增断言语义）；
- `test/unit/render-content-batchM3b.test.ts`：TEST_EXPECTED_ELAPSED_TICK_MS 500 → 100
  （驱动步长字面随 #177 重锚；① `* 4` → `* 20` 同为 2s 正常运行态；**stalled 判据
  30_000 零变化**——验收 4 语义零回退）；
- `test/unit/motion-batchM4.test.ts`：THINKING_TICK_MS import 退役 → 测试侧字面量驱动；
  「进行态」期望值 1/3 秒 → 1.1/3.1 秒（0.1s 位流动化——#163 词形面合法演化，定格族
  「思考了 5 秒」「思考了 2 秒」断言零改动零回退）；头注 ⑧ 重锚。

**跨例模块态复位纪律（本批新增测试面纪律留痕）**：flowSubscribers 模块级订阅集在单测试
文件内跨例持久（vitest 按文件隔离模块图）——凡创建在计视图的用例须在例内终态化
（messages-flowtime afterEach 全视图终态化清扫 + messages-toolcards test 1 收尾行先例）；
计时域锚（§1.2）保证跨 fake/shim 域切换零误判。后续新簿沿用此纪律。

**P-10 变异演练（三轮亲跑，/tmp 备份→变异→定向跑→还原，零仓库污染，用后即清）**：

| 轮 | 变异（Issue 验收 5 字面方向） | 结果 |
|---|---|---|
| MUT-A | 刷频回退（ELAPSED_FLOW_TICK_MS 100 → 500——#53 阶跳形态复活） | **红 10 例**（本簿 7：① 两流动 + ② 双计数 + ③ 双定格 + ⑤ 定值锚；messages-toolcards ④ 3：粒度断言 + 定格清理 + 历史重放计数） |
| MUT-B | 单源摘除（flowSubscribe 加实例级 `setInterval(subscriber.onFlowTick, 100)`——×N 回退形态） | **红 3 例**（② 定时器计数 4≠1 + ② 注册计数 6≠1 + ③ getTimerCount 0≠N）+ 工作进程 SIGABRT（泄漏实例级 interval 悬挂长鸣面自证——恰为 Issue「并发卡爆炸面」警示的实证形态） |
| MUT-C | thinking 流动摘除（`seconds.toFixed(1)` → `Math.floor(seconds)` 整数秒回退） | **红 2 例**（① thinking 流动窗 + ③ thinking 流动态值） |

变异红计数：**3 轮全红（合计 15 例红）**——Issue 验收 5 两示例方向（「刷新频率回退 500ms →
流动断言红」「单源摘除 → 计数断言红」）双双兑现 + thinking 流动面独立可拦；还原后全量绿
复跑亲证（本仓工作树 git status 全程仅本批 5 产物——/tmp 演练目录 sha256 核验用后即清）。

## §3 门禁亲跑值 + P-11 并行观察（HEAD 中途移动留痕）

**门禁全绿（本批终态亲跑）**：
- `npm run typecheck`（tsc --noEmit）：零错误 ✅
- `npm run build`（esbuild host + webview bundle）：成功 ✅
- `npm run verify:unit`：**95 文件 1351 例全绿**（批前基线 94 文件 1340 例 + 本批新簿 11 例；
  新簿 messages-flowtime 连跑 **10 次全绿**——时序敏感面稳定性亲证）✅
- `npm run verify:integration`：**8 文件 48 例全绿** ✅

**P-11 并行观察留痕**：本批执行中途（11:2x-11:4x 窗）仓库 HEAD 移动 67534ac → 9945034
（v0.1.49 发版收官 + 批 L 验证报告 + 巡检台账——总调度行为）。移动面 =
CHANGELOG/package.json/package-lock/docs/tasks/TASK-002/docs/verification 六文件，**与本批
写域（messages.ts / motion.ts / 三测试簿 / 本任务单）零交集**——本批全部门禁亲跑值均在
新 HEAD 工作树上复跑确认（有效树 = 新 HEAD 内容 + 本批未提交改动，测试消费面不受发版
六文件影响）。批 L r32 核验（/tmp 独立克隆）与本批零交集（派发预警面）——本批 /tmp 演练
目录均带 `-p177` 唯一后缀，用后即清。

## §4 自检声明

- 写权限范围确认：改动仅落本批写域（git status 亲证：M = webview/render/messages.ts、
  webview/render/motion.ts、test/unit/messages-toolcards.test.ts、
  test/unit/motion-batchM4.test.ts、test/unit/render-content-batchM3b.test.ts + ??
  test/unit/messages-flowtime.test.ts + ?? docs/tasks/TASK-083-batchM-flowtime.md）。
- 无 git 写操作（零 commit/tag/branch/stash/worktree；只读 git status/log/diff/archive
  自检——变异基线用 git archive 只读导出 /tmp，用后即清）。
- 无平台写操作（Issue 回写归总调度；GET 复核 Issue 正文为只读）。
- 既有断言语义零放宽（重锚均为 #177 刷频契约合法演化：判据字面 500→100 / thinking
  流动值 1.1 秒；stalled 30_000 与定格族断言零改动；#176 smooth-counter 域零触碰全绿）。
- 变异演练 /tmp 目录用后即清，零仓库污染；时序敏感新簿连跑 10 次全绿。
- 残余风险留痕：① thinking 视图无 finalize 直接丢弃（会话中途清场极端路径）时订阅残留
  ——与既有 #164 行为同构（原 interval 同样悬挂，非本批引入），常规路径 finalize/
  captureTiming 停摆覆盖；② 真机隐藏 tab 流动频次受浏览器节流策略支配（Chromium ≥1Hz，
  5min 后深度节流更低）——降级面 §1.6 定夺已留痕（值重算零漂移，显形自愈）。
