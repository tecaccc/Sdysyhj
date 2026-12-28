# TASK-087 ｜ 批 O3：计量+组卡域双连·队列收官批（Issue #178/#185，fresh context）

> 来源：批 O3 立项（批 O2 发版收官后顺延——`docs/tasks/TASK-002-issue-patrol.md` 台账「批 O3
> 随即立项（#178+#185 计量组卡域双连——8 张队列收官批）」行）。两 Issue 正文为权威规格——
> 以无 token 公共 GET 复核全文在案（`https://api.github.com/repos/tecaccc/Sdysyhj/issues/178` /
> `/185`，2026-12-29 亲取；#178 人类 12-25 指令来源在正文，方案 5 点为契约；#185 text 打断
> 语义 B 口径人类定夺已在正文「来源」节留痕）。执行：研发 Agent（fresh context，批 O3）。
> 门禁全绿亲跑：tsc / build / verify:unit **100 文件 1421 例**（连跑 8 次全绿——含并行负载）/
> verify:integration **8 文件 48 例**（47 例全程全绿；仅预存负载敏感 golden 墙钟窗一例偶发
> 红——预存面基线对照在 §3）；P-10 变异七项全亲跑（备份→变异→定向跑→还原，sha256 核证；
> M2 首跑不红暴露停摆纪律双机制互补 → 契约级双摘除变异复跑红，演练-分析-复证闭环在案）。

## §0 编号防撞 + 写域亲证 + 基线漂移发现

**编号防撞亲证（开工时点）**：全仓 `grep -rn "TASK-087"`（全文件类型）= **0 命中**（grep
exit 1 亲证）+ `ls docs/tasks/` 末号 = TASK-086——本单启用 TASK-087（086 已占，派发令明示）。

**写域亲证（P-11）**：收工 `git status --short` 亲证 = 6 改 + 2 新建 + 本单，全部落批 O3 派发
写域（清单见 §4）；**main.ts / motion.ts / src/ 零触碰**（#184 toolTurn 字段为批 O1 既有交付，
本批纯消费零改动）。**无 git commit/tag/stash/branch 写操作**（只读 git log/status/diff/archive
用于自检与基线对照）；**无平台写操作**（零 Issue/PR/评论动作——Issue 正文仅无 token 公共
GET 复核）。

**基线漂移发现（并行会话在途提交亲证——变更即留痕）**：派发令基线「1396/48」在本批开工
亲测吻合（首两跑 `Tests 1396 passed (1396)`）；后续全量跑出现 1397（存量 +1）。定位亲证：
并行审查会话在本批执行窗内落 **92e857b**（「fix(review): 第 60 轮回流处置——R-91 图片暂存
生命周期」，test/unit/host-input-batchM5.test.ts 增 1 例 R-91 dispose 回收断言）+ 622def8
（docs）。git-archive 纯净对照三角测量：72a744d（批 O2 代码态）= **1396** 全绿 → HEAD
（92e857b）纯净档 = **1397** 全绿（临时 git+tag 环境自足，/tmp 一次性档亲证）；per-file JSON
对照：**host-input-batchM5.test.ts 6 → 7 为唯一存量计数差**，其余 97 文件逐文件计数与基线
全等。本批净增 **+24**（两新建文件 10 + 14），**既有文件测试计数零改动**（JSON per-file
diff 亲证：HEAD 纯净档 vs 本批工作树，diff 仅两新文件行）。全量终值 = 1397 + 24 = **1421**。

## §1 逐项修向与落点（Issue 正文权威 + 研发定夺留痕）

### #178 计量表秒表化：运行期按实测速率连续走秒（usage 样本到达校正）

| 方案点（正文） | 落点（文件:行） | 修向 + 研发定夺留痕 |
|---|---|---|
| ① 速率外推走秒（liveSpeed 复用 + rAF 自续环） | webview/main/usageMeter.ts:318-330（usageExtrapIncrementPercent 单源纯函数）+ :347-364（scheduleUsageArcFrame 合并帧环）+ :454（handleUsageInfo 走秒起表挂点） | 显示值 = 追赶基值 + 外推增量；增量 = liveSpeed × 100/窗口 × 自最近样本经过（**纯函数非累加**——墙钟一致性：帧丢失/长帧间隔下增量恒 = 速率 × 真实经过，无路径漂移；秒表语义与 #177 elapsed = now - start 同族）。**帧环研发定夺**：追赶（#176）与外推（#178）同为弧显示值驱动面 → 共乘单帧环（scheduleUsageArcChase → **scheduleUsageArcFrame** 重锚升格，静止零开销/隐藏窗冻结显形恢复语义原样——两驱动面皆静止即自停）；#177 计时面 setInterval ticker 为异质驱动面（elapsed 逐拍重算无追赶态），本域保持 rAF（Issue「#176 同构」字面） |
| ② 权威校正（chase 收敛 / 超 Shoot 回落 snap） | usageMeter.ts:402-412（refreshUsage 外推基点重定块）+ :414-428（既有 chase/snap 分支判据零改动） | **基点重定研发定夺**：样本到达瞬间屏上弧值 = 基值 + 旧样本外推增量——以该有效显示值为新追赶/snap 起点（`setTarget(display+inc)+snap` 既有 API 组合，秒表连续性：校正不回跳；随后 lastUsageSample 更新 → 增量归零重计，无双重计数）。在途判据 = `usageArcRaf !== null`（外推帧环在续恒真；空态重置已撤帧环 → 首值仍按 #176「空态后首值即达」口径，不被重定劫持为 0+增量起点——回归红线亲证 smooth-counter ③ 空态例全绿）。回落判据零改动即得「超 Shoot 走回落 snap」（percent ≤ 有效显示值 → 既有 else snap 分支——Issue 字面「回落本就 snap 零冲突」） |
| ③ 防虚增纪律（null 不外推/停更超窗停摆/封顶包络） | usageMeter.ts:310-313（USAGE_EXTRAP_STALE_MS = 30_000 导出常量）+ :318-330（增量函数三零路径 + min 裁窗）+ :355-357（帧环 walking 门控） | **停摆窗研发定夺留痕**：Issue「建议 30s 研发定夺」→ 字面采纳 30s。三零路径：非 running / liveSpeed === null（无测量不杜撰——A-④「无测量轮不显速度」同构）/ 无样本基线/同拍零增量。停摆 = **双机制互补**：帧环 walking 门控（now - sample.at ≥ 30s → 停走零新帧，增量冻结于断窗值）+ 增量封顶（min(since, 30s)——封顶包络：显示值上界恒 ≤ 权威值 + 速度 × 超窗，长帧尖峰/隐藏窗恢复尖峰同被包络接住）。**A-④ 逐样本对实测语义保持**：校正样本对同步更新 liveSpeed（既有 handleUsageInfo 语义零改动——校正后走秒续行速率 = 新测量速率，测试侧第一性原理直算锚定） |
| ④ 语义纪律（外推仅驱动弧视觉三属性） | usageMeter.ts:332-341（renderUsageArc 注记重锚——三属性单源）+ :391-399（valuetext 恒权威注记重锚） | 外推合成显示值仅经 renderUsageArc 驱动 dashoffset/aria-valuenow/tier；aria-valuetext / hover title / #79 信息卡三通道恒权威数字（#176 方案 4 口径跨 #178 延续，正文方案 4 字面） |
| ⑤ 空态/回落/会话切换/定格路径零变化 | usageMeter.ts:377-389（空态分支：reset + cancelUsageArcFrame 双驱动同撤）+ :455-463（freeze/snap 钩体逐字保持） | 空态 reset+撤帧；定格（run_state 离开 running）经 freezeUsageSpeedOnRunEnd（liveSpeed → null，外推门控自然熄）+ snapUsageMeterOnRunEnd（refreshUsage 非运行态 snap 分支）既有单源——函数体逐字零改动；回落/会话切换走既有 snap 分支（增量归零路径自洽） |

**测试基建隔离性修复（既有文件重锚——断言语义零改动）**：test/unit/smooth-counter.test.ts
③ describe beforeEach 增补 run 起始基线复位序（starting → idle）。归因：生产链每轮 run_state
必经 starting（resetUsageSpeedBaseline：lastUsageSample/liveSpeed 归零）；旧 fixture 直发
streaming/idle 跳过 starting → 前例 lastUsageSample 残留 + vitest fake 时钟逐例以真实时刻
重基 → 跨例伪 elapsed → 幻 liveSpeed（140k tok / ~29ms）——#176 时代仅污染 title 段（无断言
面）故全绿，#178 外推面将该幻速率放大上弧（aria-valuenow 466）暴露缺陷。补入生产起始序后
跨例零泄漏；**既有 7 例断言面逐字未动**（变异 B 面 main.ts/usageMeter.ts 双结构锚原样在位）。

### #185 工具组卡跨消息聚合：run 内虚拟块序列分段（text 打断 B 口径——一消息一工具形态组卡复活）

| 方案点（正文） | 落点（文件:行） | 修向 + 研发定夺留痕 |
|---|---|---|
| 1 跨消息虚拟块序列（分段判据升维） | webview/render/messages.ts:341-345（ToolTurnBlockDisposition 处置快照）+ :371-394（flowAppendToolTurn：finalize 冻结快照 + run 视图序追加）+ :402-461（flowRelayoutToolRun：全量确定性重导出） | 虚拟序列 = run 内中间轮消息序 × 各消息块序；分段 = member（success toolcall / thinking 折入含首尾——#129 跨消息延续）/ flat（**text B 口径平铺可见** + 错误/中止卡 #89 + 展开豁免 #89 + 未知块）交替，flat 即断段。**快照冻结研发定夺**：处置在 finalize 时冻结（#129 语义一致——迟到 toolcall_status 不改判不触发重排；布局恒 finalize 事件驱动） |
| 2 组卡头语义跨消息延续 + 展开原始块序 | messages.ts:279-339（buildToolGroupCard：自 MessageView 私有方法升模块单源——单消息 buildFinalNodes 与跨消息协调器共源消费） | 头部自成员全集导出：分布 chips /「思考 × N」跨消息计数 / 末成员摘要（恒末 toolcall）/ 总耗时求和（跨消息计时交接入组头）——#129 头部语义自然跨消息延续。**展开态记忆研发定夺**：段随轮增量生长 → 卡逐轮重建，展开位以段首成员视图 WeakMap 锚定（#53/#89 手动展开尊重口径的组卡面延续） |
| 3 消息语义边界保留（纯展示层） | messages.ts:1578-1581（视图私有字段：处置快照 + 尾标节点）+ :1730-1732（finalize 双通道分派）/ :1766-1770（收养路径同判据）+ :1820-1840（appendMessageTailMarkers 随建随记） | **DOM 归属研发定夺（正文授予自由度留痕）**：段宿主 = 段首成员所在消息——组卡渲染位 = 宿主 body 内段首成员块位（继承 .message-body 布局链，零 CSS 手术面）；全块入组贡献消息壳 `.flow-aggregated` **收隐非删除**（messages.css:129-135 display:none——.message display:flex 特异性高于 UA [hidden]，类通道为唯一可靠收隐；视图 id/blocks 表/#D-04 路由/计时交接均在壳上原样在位）。尾标（中止/错误行）随节点序殿后重排不丢失；同节点序零 DOM 触碰（收养零闪烁语义保持）。main.ts 零改动：协调器驻 render 层经 finalize 事件自洽驱动 |
| 4 聚合时机（增量成组 + 流式热路径零分组） | messages.ts:371-394（仅 finalize 进入——delta 路径零触碰） | 中间轮 finalize 并入在途段 → 全量重排（事件驱动低频；O(run 长) 确定性重导出）。**卡实例复用缓存研发定夺**（messages.ts:425-433）：成员序列与上轮全等 → 复用既有卡（收口段零 DOM churn）；生长段重建（展开态经 WeakMap 延续） |
| 5 终轮排除 | messages.ts:1730-1732（toolTurn === true 判据）/ :1732（else 分支 resetToolFlowAggregation） | 终轮（toolTurn 缺省）走既有 buildFinalNodes 独立展示 + run 边界收口；user 回声终稿同口径（#185 方案 6 字面「user 消息为 run 边界」） |
| 6 历史重放同口径 | messages.ts:362-368（resetToolFlowAggregation 导出：边界单源 + 测试/宿主显式复位钩子）+ :381-387（离线自愈） | 重放走同一 finalize 序（fromUiMessage）→ 同构重建（零动画风暴面：静态构造无 is-entering）。**会话切换自愈研发定夺**：clearMessages 后旧视图 root 离线 → 下次 flowAppendToolTurn 入口整链丢弃（`!isConnected` 判据——无需 main.ts 接线；导出复位钩子双保险） |
| — #129 既有单消息聚合回归 | messages.ts:1796（buildFinalNodes → buildToolGroupCard 共源调用） | 非 toolTurn 消息（旧宿主/终轮）既有通道零改动；toolTurn 消息内 ≥2 工具 = 虚拟段退化形态（同视觉同语义）——双通道对照例在案 |

## §2 测试与变异自证（P-10）

**新增例数 24**（两文件）：usage-meter-stopwatch.test.ts **10** 例（① 走秒帧级断言 +0.08%/80ms
逐步增量 ≈ liveSpeed × elapsed + rAF 域结构锚 / ② 低估 chase 基点重定不回跳 + 超 Shoot 回落
snap 即落权威 / ③ null 不外推 + 停摆冻结 + 封顶包络 ≤ 权威+速度×超窗 + idle 零走秒 / ④ 显形
恢复追平墙钟 + valuenow/tier 跨档 + valuetext/title 恒权威）；toolcards-crossmessage-batchO3.test.ts
**14** 例（① JSONL 真实形态三轮一卡增量生长 1→2→3 + CSS 收隐双面锚 / ② text 打断前后段各
成卡 + 1 工具段平铺 / ③ 思考 × 2 跨消息计数 + 展开原始块序 + 展开态跨重建记忆 / ④ user 边界
两 run 两卡 + 终轮排除独立 + 迟到 status 组内路由 + 收养原根探针 + 计时交接 1.0s 求和 /
⑤ 重放同构全等断言 + 流式零分组红线 / ⑥ #129 双通道（toolTurn 退化 + 非 toolTurn 对照）/
⑦ 会话切换自愈零旧成员混入 / ⑧ 展开豁免断段不传染）。

**既有测试重锚 2 文件**（隔离性/守恒面，断言语义零改动，归因见 §1）：smooth-counter.test.ts
（beforeEach 基线复位序 +5 行注记）、webview-split-guard.test.ts（**批 O3 行数 pin 重锚**：
usageMeter 455→517 / 六文件总和 5387→5449 / messages.css 647→655 / styles.css 3738 系
3757→3765，归因注记逐条在测试内）。

**P-10 变异七项全红亲证**（/tmp 备份→变异→定向跑→还原，sha256 前后核证全 restored-OK）：

| # | 变异（回退面） | 定向跑结果 |
|---|---|---|
| M1 | #178 外推增量摘除（增量函数返 0） | **红**（走秒帧级断言 ①） |
| M2 | #178 停摆门控摘除（帧环 walking 判据去超窗项） | 首跑不红——**停摆纪律双机制互补亲证**：门控摘除后封顶包络（增量 min 裁窗）仍独立钉死可观测契约（冻结 + 包络断言仍绿）。处置：契约级变异复跑（下行 M2b），单机制可补偿性本身留痕（防御纵深非断言缺陷——可观测契约 = 停摆，双机制各自充分） |
| M2b | #178 停摆纪律整体摘除（门控 + 封顶双机制） | **红**（停摆冻结断言 ③——跨窗后继续走秒） |
| M3 | #178 基点重定摘除（refreshUsage rebase 块禁入） | **红**（回落 snap 即落权威断言 ②——误入 chase 起点为旧基值） |
| M4 | #185 分段判据退化为消息内（每消息独立分段） | **红**（跨消息一卡断言 ①——三轮三段不成卡） |
| M5 | #185 text 断段摘除（flat 不收口在途段） | **红**（打断分段断言 ②——text 后工具并前段） |
| M6 | #185 壳收隐摘除（flow-aggregated 恒不挂） | **红**（贡献壳收隐断言 ①） |

定向跑红后全量复绿亲证：两新文件 + #176/#129 回归七文件 10 跑 118 例全绿。

## §3 门禁与稳定性亲证

- `npx tsc --noEmit` ✅（strict 零错）。
- `node esbuild.mjs` ✅（styles.css 生成物随源模块重拼传播——split-guard ④ 新鲜度断言绿；
  messages.css +8 行 `.message.flow-aggregated` 规则）。
- `npm run verify:unit`：**100 文件 1421 例全绿**（本批工作树连跑 8 次全绿：3+5；基线口径
  见 §0 基线漂移——派发基线 1396 在开工亲测吻合，存量 +1 为并行会话 92e857b 在途提交，
  本批净增 +24 恰为两新建文件，JSON per-file diff 亲证存量 97 文件计数零改动）。
- `npm run verify:integration`：**8 文件 48 例**——其余 47 例全程全绿；仅 ui-golden-dom
  timing-interleave「外部修改横幅 #D-01 窗口」一例在会话内 ~4/13 次全量跑中偶发红（隔离复跑恒绿；
  与 §3 下条②同源——TASK-086 §3 已基线对照亲证为预存负载敏感 flake：真实
  SessionFileWatcher 50ms 轮询 + 真实定时器墙钟窗口断言，基线 9 跑 3 红同频同断言；golden
  fixtures 零 usage_info/run_state 事件，本批外推面在该域结构性不激活——按 §6 第 10 条①
  处置留痕不阻塞，净态复跑全绿在案）。
- **并行负载偶发红观察（2 项，均非本批域——如实留痕）**：① host-input-batchM5 imagePaths
  两例曾在一次并行全量跑红、隔离复跑绿 + 后续 7 次全量全绿——该文件不加载 webview bundle
  （文件头注记「宿主面独立可测」），且为本批执行窗内并行会话 92e857b 刚触碰的文件（R-91
  新例在案）；② ui-golden-dom timing-interleave「外部修改横幅」一例曾红、隔离复跑绿——真实
  SessionFileWatcher 50ms 轮询 + 真实定时器墙钟窗口断言，**TASK-086 §3 已基线对照亲证为预存
  负载敏感 flake**（基线 9 跑 3 红同频）；golden fixtures 零 usage_info/run_state 事件，本批
  外推面在该域结构性不激活。本批两域（usage-meter-stopwatch / toolcards-crossmessage）+
  回归域（smooth-counter / aggregation-v2/v3 / messages-toolcards / messages-flowtime）
  七文件并行连跑 **10 次全绿**。

## §4 写域清单（收工 git status --short 亲证）

改动 6：webview/main/usageMeter.ts（#178 主域：+62 行）｜webview/render/messages.ts
（#185 组卡域：协调器 + 组卡构造升模块 + finalize/收养双通道分派 + 尾标随记）｜
webview/styles/messages.css（源模块：.flow-aggregated 收隐规则 +8）｜webview/styles/styles.css
（esbuild 生成物——重跑 build 传播面，split-guard ④ 新鲜度锁内）｜test/unit/smooth-counter.test.ts
（基线复位隔离序——断言语义零改动）｜test/unit/webview-split-guard.test.ts（批 O3 行数 pin
重锚——归因注记逐条）。
新建 2：test/unit/usage-meter-stopwatch.test.ts（#178，10 例）｜
test/unit/toolcards-crossmessage-batchO3.test.ts（#185，14 例）。
本单：docs/tasks/TASK-087-batchO3-meter.md。

**残留声明**：① #185 组卡头分布 chips「思考 × N」键面沿用既有 i18n 键（tool.group.*）零新增
键（跨消息计数复用 {n} 插值，zh「思考 × N」/en 同构）；② 中间轮壳收隐后 .message-time 不参与
流（组卡即该轮视觉载体——宿主壳时间戳 = 段起始时刻，研发定夺留痕 §1-3）；③ 重 finalize
（同 id 二次终稿）路径处置快照重冻结 + 卡重建自洽（旧卡随宿主重排丢弃），幂等键路由面
（main.ts）零改动；④ 无其他遗留。
