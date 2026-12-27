# TASK-082 ｜ 批 L-smoothcount：增值计数显示线性插值平滑（Issue #176，fresh context）

> 来源：人类指令（Issue #176：「所有计数的部分（包括时间增长和思考的 token 增加及其他
> 类似增长），我都期望是线性的，而不是一下跳了一个新的大的数值。」）。Issue #176 正文为
> 权威规格（GET 复核全文亲证：open/type:feature/agent:todo，正文含现状诊断两跳变面 + 方案
> 五条 + 验收五条）；总调度诊断亲证两跳变面 = thinking.chars 字符计数（messages.ts:569
> 突发直渲 + 500ms 节流）与 usage 环形弧（main.ts:1579 refreshUsage 值变即整弧跳变）；
> 时间计数（思考 1s tick / 工具 500ms tick）已线性零触碰。
> 执行：研发 Agent（fresh context）；门禁全绿亲跑（tsc / build / verify:unit 94 文件 1340 例 /
> verify:integration 8 文件 48 例——#175 并行批干扰观察与 P-11 共写留痕见 §3）；P-10 变异
> 自证六轮全亲跑（/tmp 备份→变异→定向跑→还原，sha256 逐轮核证，零仓库污染，用后即清）。
> 注：本单文件名含「batchL」与 TASK-081-batchL-menusignal.md（#175，同窗并行批）命名并存
> ——按 P-21 跨文档引用纪律，一律以带后缀全文件名区分引用。

## §0 编号防撞 + 写域亲证

**编号防撞亲证（开工时点）**：全仓 `grep -rn "TASK-082"` = **0 命中**（含 docs/tasks/、
TODO-List.md、源码、CHANGELOG，亲证在案）+ `ls docs/tasks/` 现存末号 = TASK-080（#175 批
TASK-081 时点尚未落盘）——本单启用 TASK-082（文件名按派发指定 =
`TASK-082-batchL-smoothcount.md`）。

**写域**：`webview/render/**`（新模块 smoothCounter.ts + motion.ts 常量 + messages.ts 消费面）、
`webview/main.ts`（usage 弧消费面）、`test/`（新簿 smooth-counter.test.ts + split-guard 合法
重锚）、本任务单。**零 i18n 键新增**（thinking.chars 既有键消费，插值层零文案面）、零协议变更、
零新依赖、零 src/ 触碰、零 styles 触碰。无 git commit / 无平台写操作。

**#175 并行批观察（派发预警面）**：开工时点 `git status` 工作树清洁（987a168d 不在本仓
git 历史——零在途产物可观察）；派发预警「交集 = messages.ts」**未物质化**——#175 批实际
写域 = modelMenu.ts/styles.css/i18n.ts（10:27 落盘于本会话实现中途，P-11 双向观察留痕见
§3），messages.ts 全程单写者（本批）。唯一双写文件 = test/unit/webview-split-guard.test.ts
（#175 重锚 MODEL_MENU_LINES/总数 5055 先落，本批分层重锚 MAIN_TS_LINES/总数 5115 后落，
#175 pin 字节保持——见 §3）。

## §1 修向与落点（正文方案节五条逐项 + 研发定夺留痕）

**根因亲证**：两增值面直接消费到达即渲染的突发数据——thinking.chars 节流刷新体
`snippetEl.textContent = d("thinking.chars", { n: this.charCount })` 直渲权威累计值（网络批
+5 → +230 → +12 突发形态一步跳达）；usage 弧 `refreshUsage` 值变即整写
dashoffset/percent/tier 三属性。修向 = 目标/显示值分离 + 有界线性追赶 + 定格 snap。

1. **共享平滑计数工具（新模块）**：`webview/render/smoothCounter.ts`（134 行，纯逻辑零
   DOM 零定时器）——`createSmoothCounter`（目标/显示分离）+ `setTarget`（突发到达；首值
   即达——初值/会话切换无前驱显示值不闪不杜撰）+ `advance`（有界线性追赶推进）+ `snap`
   （定格零漂移）+ `reset`（空态不杜撰 0）。追赶时长 = **clamp(|Δ|/maxRatePerMs,
   SMOOTH_CHASE_MIN_MS, maxChaseMs) 三档合一**：
   - **速率封顶档**（|Δ|/rate 界内）：恒速线性逼近——大增量追赶时长随增量线性放大；
   - **固定时长档**（min 下限 400ms 主导，Issue 方案节「~400ms」字面锚）：小增量恒
     ~400ms 线性逼近（视觉节奏稳定）；
   - **上限封顶**（maxChaseMs）：特大单批增量追赶窗有界（滞后不随增量无限拉长）。
   两形态统一实现（Issue 方案节「固定追赶时长档 ~400ms 或速率封顶——研发定夺」两选项的
   合一）；追赶完成与 snap 一律**赋值落值目标**（非算术合成——IEEE754 `a+(b-a)` 不保证
   `=== b`，赋值口径根除终值浮点残差 = 定格零漂移的机制面）。
   - 消费点速率定夺留痕：**thinking.chars = 0.2 字符/ms（200 字符/s）+ 上限 2400ms**
     （motion.ts `THINKING_CHARS_SMOOTH_RATE_PER_MS`/`_MAX_MS`——与 #164 500ms 节流采样
     面耦合取值：+230 突发（Issue 正文诊断形态）≈ 1.15s 追赶窗 = 节流采样 2~3 步线性逼近；
     小增量（≤80 字符）落 min 档 400ms、首个 500ms 采样点即达 = 节流窗内零感知，既有终值
     语义零回退）；**usage 弧 = 0.5 百分点/ms + 上限 400ms**（main.ts usageArcCounter——速率
     高于弧值域（0..100 → |Δ|/rate ≤ 200ms 恒落 min 档之下）= 固定追赶时长档 ~400ms 主导
     （rAF 60fps ≈ 24 步线性逼近）；回落走 snap 路径不经此界，见下）。
2. **消费面接入**：
   - **① thinking.chars**（messages.ts ThinkingBlockView）：`charSmooth` 追赶器实例 +
     `appendDelta` setTarget 权威突发；节流刷新体改渲显示值（`Math.floor(advance())`——
     字符计数整数语义不超前权威值）+ **追赶未达即重挂同一节流句柄自续**（messages.ts
     `scheduleCountRefresh`——#164 500ms trailing 节流机制保持，插值层叠加零口径改动）；
   - **② usage 弧**（main.ts）：`refreshUsage` 重构——增值面（`isRunning() && percent >
     display`）经 usageArcCounter 追赶（`renderUsageArc` 单源渲弧视觉三属性
     dashoffset/aria-valuenow/tier 随**显示值**驱动）+ `scheduleUsageArcChase` rAF 帧自续环；
     **回落/非运行态/同值幂等/空态 → 立即 snap 权威值**（回落 = 压缩后回落/会话切换类，
     权威上下文切换非增值流——**插值域 = 增长面**定夺留痕；空态 reset + 撤销在途追赶帧）。
3. **定格 snap 权威零漂移**：① thinking 面 = `freezeTiming()`（freezeTiming 族单源：
   finalize/收养/采集三路径共源）`setTarget(charCount) + snap()`——定格后 snippet 已随
   `applyFinalPresentation` 切首行摘要（计数面随终稿覆盖，中途值零滞留零复活）；② usage
   面 = `setRunState` 的 `wasRunning && !running` 分支（idle/aborted/error 终态 = 弧面
   finalize）经 `refreshUsage` 单源重渲染（非运行态分支即 snap 路径）——追赶中途运行结束
   即落权威终值。
4. **数值插值 ≠ 装饰动效（#157 门控不适用，留痕）**：本插值属信息可读性域（计数进度
   语义——数值承载信息非装饰），smoothCounter/messages/main 三面**零 motionEnabled()
   消费**（模块头注留痕 + 测试行为锚：jsdom 默认无 matchMedia = #157 门控判「关」态下
   数值仍线性追赶——reduce 用户同样需要可读的线性计数进度；装饰动效关停不携带信息故可关，
   数值追赶承载信息故不可关）。
5. **驱动共乘（#155 先例，全批零新增 setInterval/setTimeout）**：① thinking 面 = 共乘
   #164 既有 500ms 节流自续（追赶未达重挂同一句柄——**零新增定时器**，#155 stalled 共乘
   500ms interval 同构）；② usage 弧 = rAF 帧设施自续环（main.ts scheduleUsageArcChase——
   caret.ts pending+rAF 同构先例；**rAF 非 setInterval/timeout 定时器**，静止即自停、
   隐藏窗 rAF 停摆时显示值冻结、显形恢复后 elapsed 超窗 → p=1 精确落值无无限追赶）。
   结构锚：弧追赶域（剥注释）零 setInterval/setTimeout + requestAnimationFrame 在位
   （测试簿末例）；「勿每计数面新开定时器」反面形态（N 计数面 N 定时器）不成立。

**title / aria-valuetext 权威口径（正文「定夺留痕」面）**：**恒权威值**——悬停/AT 读值通道
呈真实数（`refreshUsage` 既有 valuetext 全量描述 + usageTitleText 三行聚合零改动——#81/
#122/#107 语义零回退）；插值仅为弧视觉面（dashoffset/aria-valuenow/tier 三属性），不模糊
数据事实。同族口径延伸（#79 信息卡 = 按需展开的快照明细面——title/valuetext 同族权威
数据口，Issue 方案节仅列弧面为插值消费面）：信息卡数值面不入插值域，盘点豁免见 §4。

## §2 测试义务（新增 17 例 + P-10 变异 ≥1 红·判据剥注释口径）

**新增用例簿**：`test/unit/smooth-counter.test.ts`（17 例）——
- ① 纯逻辑 7 例：突发 +230 速率封顶档多步线性逼近（108/208/238 非一步跳达 + p=1 精确
  落值零浮点残差）/ 小增量固定时长档（min 400ms 半程 50% 全程精确）/ 特大增量上限封顶档 /
  定格 snap 零漂移 / 中途重定目标（屏上值锚续追 + 同刻幂等）/ reset 空态（下一已知值首值
  即达不杜撰 0 起点追赶 + 同值幂等）/ SMOOTH_CHASE_MIN_MS 判据一致性（P-18）；
- ② thinking.chars 消费 3 例：+230 突发节流采样多步（108 → 208 → 238 字面锚 + 到达瞬间
  零跳变 + 终值 = 权威零漂移）/ 小增量回归（8 → 10 字符单步即达 = #164 既有终值语义零
  回退，与 motion-batchM4 既有用例同口径互证）/ 定格 snap（追赶中途 finalize → snippet
  即切首行摘要、推进 2s 中途值零滞留零复活）；
- ③ usage 弧消费 6 例：running 5%→25% 追赶（rAF 帧对齐 80ms 步进 5 步 dashoffset
  91/87/83/79/75 字面锚，非一步跳达 + 终值 = 权威 75 零漂移）/ aria-valuenow + tier 随显示值
  （中途 valuenow=80 非权威 95 + tier 随显示值跨 75/90 档）/ title + valuetext 恒权威
  （追赶中途即呈权威 25% 与 50,000——非显示值 9%）/ 定格 snap（追赶中途 idle 翻转 → 弧
  立即落权威 95 零漂移零定时推进 + 定格后推进零变化）/ idle 到达即达 + 回落 snap（既有
  终值语义零回退 + 回落零插值帧）/ 空态撤销在途追赶（无数据不杜撰 0 + 挂起帧不渲染中途值
  + 空态后下一已知值首值即达）；
- ③ 附结构锚 1 例：setRunState 定格挂点存在性 + 弧追赶域零 setInterval/setTimeout
  （剥注释口径）+ rAF 在位。

**P-18 纪律**：判据值一律测试侧字面量独立锚定（TEST_EXPECTED_CHASE_MIN_MS = 400 /
TEST_EXPECTED_RING_CHASE_MS = 400 / 期望文案「108 字符」与 dashoffset「91/87/83/79/75」
字面）——实现常量漂移（追赶档/速率/上限）即红；实现常量（THINKING_COUNT_REFRESH_MS）
仅作驱动输入（推进节流窗）。rAF 帧对齐推进步长 80ms = 5×16ms 帧整数倍（fake timers rAF
16ms 帧边界采样确定性——帧相位无关）。

**既有用例重锚（本批合法演化，非放宽）**：`test/unit/webview-split-guard.test.ts`：
MAIN_TS_LINES 2916→2976（净增 60 = usage 弧消费面四函数/分支/挂点 + import）+
EXPECTED_SPLIT_TOTAL_LINES 5055→5115（分层重锚——#175 批 pin 807/5055 字节保持，
smoothCounter 新模块驻 webview/render/ 不入算式，#128 先例）。其余既有簿零改动
（motion-batchM4「8 字符/10 字符」既有终值断言原样通过 = 既有计数终值回归零回退亲证）。

**P-10 变异演练（六轮亲跑，/tmp 备份→变异→定向跑→还原，sha256 逐轮核证零污染）**：

| 轮 | 变异（Issue 验收 4 字面方向） | 结果 |
|---|---|---|
| M-A | 插值速率摘除（THINKING_CHARS_SMOOTH_MAX_MS 2400→0：追赶窗坍缩直跳） | **红 2 例**（+230 多步 + 定格中途值用例） |
| M-B | 定格 snap 摘除（setRunState 去 refreshUsage 挂点） | **红 2 例**（弧零漂移 + 结构锚） |
| M-C | 弧追赶档下调（usageArcCounter maxChaseMs 400→40） | **红 3 例**（弧多步/valuenow·tier/零漂移） |
| M-D | 字符速率上调（THINKING_CHARS_SMOOTH_RATE_PER_MS 0.2→2.0：115ms 窗 < 500ms 采样 = 单步） | **红 2 例**（+230 多步 + 定格中途值） |
| M-E | 追赶下限档下调（SMOOTH_CHASE_MIN_MS 400→40） | **红 4 例**（min 档/判据一致性/弧多步/valuenow·tier） |
| M-F | 追赶公式摘除（advance 直跳目标 `shown = target`） | **红 8 例**（纯逻辑全族 + 两消费面多步/定格） |

变异红计数：**6 轮全红（合计 21 例红）**——P-18 §9 上调（M-D）/下调（M-C/M-E）双方向
覆盖；还原后 17/17 全绿复跑亲证（sha256 三文件核证）。「变异 ≥1 红」远超达成。

## §3 门禁亲跑值 + #175 并行批 P-11 干扰观察（共写留痕）

**门禁全绿（本批终态组合树亲跑——含 #175 批在途产物共存态）**：
- `npm run typecheck`（tsc --noEmit）：零错误 ✅
- `npm run build`（esbuild host + webview bundle）：成功 ✅
- `npm run verify:unit`：**94 文件 1340 例全绿**（批前基线 92 文件 1316 例 + #175 新簿
  7 例 + 本批新簿 17 例 = 两并行批共存组合树；本批目标簿连跑 10 次全绿——时序敏感面
  稳定性亲证）✅
- `npm run verify:integration`：**8 文件 48 例全绿**（净态连跑双绿；首轮曾在满载窗闪红
  1 例 golden-timing-interleave「刷新确认 toast」（#D-12 同族时序敏感负载窗——净态单跑
  绿 + 复跑双绿 + **HEAD 基线同条件复现同红**（git archive 只读导出 /tmp/sc-base：满载窗
  同失败）= P-23 ① 负载敏感非代码回归口径；该用例零 usage/thinking 消费面亲证；存量
  面先例 = TASK-076 §6-4 / TASK-077 / TASK-079 / TASK-080 / TASK-081 §3 同款同形）✅

**#175 并行批 P-11 双向观察与共写留痕（时序亲证）**：
- 10:1x 本批开工：`git status` 清洁（HEAD 2058921；987a168d 不在本仓历史——零 #175 在途
  产物可观察，派发预警「交集 = messages.ts」未物质化——#175 实际写域 modelMenu/styles/
  i18n 与本批写域零交集）；
- 10:27 #175 批产物落盘共享工作树（modelMenu.ts/styles.css/i18n.ts + 三簿重锚 + 新簿 +
  TASK-081 任务单，**未提交**）；总调度 10:22 巡检 P-11 让位判定在案（commit a0794c6：
  「并行会话在途——本会话零动作，监测窗启动」）；
- 10:30 本批首跑全量遇 split-guard 守恒红（5115 vs 5055）——溯源 = #175 在途 pin（5055 =
  其 MODEL_MENU_LINES 807 重锚）+ 本批 main.ts +60 叠加；处置 = 分层重锚（本批 pin
  2976/5115 落于 #175 pin 之上，**#175 pin 字节保持**——MODEL_MENU_LINES 807 与其注释
  原样在位）；
- **唯一双写文件 = test/unit/webview-split-guard.test.ts**（#175 10:2x 先写 / 本批 10:32
  分层后写，pin 面互不重叠）；messages.ts/main.ts/motion.ts/smoothCounter.ts 全程本批
  单写者（#175 零触碰——其 TASK-081 §3 亦亲证对本批四文件的只读观察 + 「#176 交付时其批
  自会重锚 split-guard 守恒值」预判兑现）；
- 终态组合树全量绿（本节首行）= 两批产物共存一致性亲证；写前重探（git status + mtime +
  指纹）在任务单落盘前执行（#175 产物末次 mtime 10:27-10:28，其后零新写入）。

## §4 全仓增值计数显示面盘点清单（Issue 验收 5——逐面判接入/豁免留痕）

盘点方法：`grep -n "textContent = \|.title = "` 全 webview（render/*/main/*/main.ts）数字
更新族全列 + i18n 计数键消费面（{n}/count 插值）复核。

| # | 面 | 落点 | 判定 | 理由（留痕） |
|---|---|---|---|---|
| 1 | thinking.chars 字符计数 snippet | messages.ts:582（节流刷新体） | **接入** | Issue 正文诊断面①（突发 +230 直渲）——显示值追赶渲染 + 节流自续 |
| 2 | usage 环形弧（dashoffset/percent/tier） | main.ts refreshUsage/renderUsageArc | **接入** | Issue 正文诊断面②（值变整弧跳变）——显示值追赶 + 定格/回落 snap |
| 3 | 思考耗时「已思考 N 秒」 | messages.ts:565（1s tick） | 豁免 | 时间计数已线性（Issue 正文「已线性面（零触碰）」字面） |
| 4 | 工具卡耗时 N.Ns | messages.ts:859（500ms tick） | 豁免 | 时间计数已线性（同上——TOOL_ELAPSED_TICK_MS 先例口径） |
| 5 | usage hover title / aria-valuetext / #79 信息卡数值行（已用 N/明细/命中率/费用/速度） | main.ts usageTitleText/refreshUsage/renderUsageCard | 豁免 | **权威数据口口径**（正文「title/aria-valuetext 权威口径定夺留痕」）——悬停/AT/按需展开明细呈真实数，插值仅为弧视觉面；信息卡为快照重建面（Issue 方案节仅列弧面为消费面）；既有断言面零改动 |
| 6 | 展开剩余 N 行 / 思考 × N chip / 粘贴 N 行 badge | messages.ts:981/:1471、composerPaste.ts:98 | 豁免 | 终态一次性静态计数（非增值流——数值不随时间增长） |
| 7 | 排队 N 条 / N 份草稿 / N 段 shell 输出 / N 未读 | composerQueueDraft.ts:203/:318、main.ts:604、sessionsMenu.ts:71 | 豁免 | 离散队列计数（用户动作/事件节拍驱动的小整数非连续增值流——插值无感知面，跳变即状态切换语义） |
| 8 | shell 输出卡耗时 N.Ns / 消息时间戳 HH:mm | main.ts:553、messages.ts timeEl | 豁免 | 终态一次性定格数值（非增值流） |
| 9 | 流式正文/参数/输出文本增量 | streamText 族 textContent | 不适用 | 文本内容非计数（R37/#146 渲染管线域，#D-09 平滑面已有） |

盘点结论：**接入 2 面（正文诊断两跳变面——1+2）/ 豁免 7 面（3~8，时间计数 2 + 权威数据口
1 + 静态/离散计数 4）/ 不适用 1 面（9）**——增值流全仓仅两处（正文诊断即全集，无第三
跳变面遗漏——grep 复核亲证）。

## §5 自检声明

- 写权限范围确认：改动仅落本批写域（git status 亲证：本批 M = webview/main.ts、
  webview/render/messages.ts、webview/render/motion.ts、test/unit/webview-split-guard.test.ts
  （分层重锚）+ ?? webview/render/smoothCounter.ts、test/unit/smooth-counter.test.ts、
  docs/tasks/TASK-082-batchL-smoothcount.md；其余 M 文件（modelMenu/styles/i18n/三簿/
  model-menu-running-note/TASK-081 任务单）= #175 并行批产物，只读观察零触碰）。
- 无 git 写操作（零 commit/tag/branch/stash/worktree；只读 git status/log/diff/archive 自检
  ——基线复现用 git archive 只读导出 /tmp，用后即清）。
- 无平台写操作（Issue 回写归总调度；GET 复核 Issue 正文为只读）。
- 既有断言语义零放宽（split-guard 为合法演化分层重锚——#175 pin 字节保持；既有簿零改动
  全绿通过）。
- 变异演练 /tmp 备份用后即清，零仓库污染（sha256 逐轮核证）。
- 时序敏感面稳定性：本批新簿连跑 10 次全绿；集成满载窗红 = 存量负载敏感面（HEAD 基线
  同条件复现亲证，P-23 ① 口径）非本批引入。
