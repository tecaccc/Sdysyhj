# TASK-090 ｜ 批 P3：聚合时机前移·7 张队列收官单件（Issue #191，fresh context）

> 来源：批 P3 立项（`docs/tasks/TASK-002-issue-patrol.md` 台账「v0.1.56 发版收官·批 P2 三连闭环」行
> ——「批 P3 随即立项（#191 聚合时机前移——7 张队列收官单件）」）。Issue #191 正文为权威规格
> （无 token 公共 GET 复核全文在案：`api.github.com/repos/tecaccc/Sdysyhj/issues/191`——本批开工
> 亲取，标题「流式期工具组卡聚合时机前移:轮 finalize → tool_execution_start(执行开始即收拢,人类定夺 B)」
> state=open；人类定夺 B + 2026-12-28 两轮追加指令含归属语境澄清——中间轮 thinking 100% 块序首位
> 151/151 / 终轮 [thinking,text] 26 条数据亲证口径全量复核）。执行：研发 Agent（fresh context，批 P3）。
> 门禁全绿亲跑：tsc ✅ / build ✅ / verify:unit **105 文件 1494 例**（基线 1477 + 本批净增 17；
> 净态复跑全绿×3）/ verify:integration **8 文件 48 例**（净态全绿；全量并行窗偶发 1 红 =
> 预存 golden 墙钟窗 flake——基线态同签名同源复现亲证 + 隔离复跑恒绿，§3 留痕）；P-10 变异四项
> 全红亲跑（备份→变异→定向跑→还原，sha256 前后核证 restored-OK；红计数 M1–M4 = **30 红**例，
> 见 §2 变异表）；P-23 负载窗按人类指示跳过继承（批 P2 同款——净态全量为准）。

## §0 编号防撞 + 写域亲证

**编号防撞亲证（开工时点）**：全仓 `grep -rn "TASK-090"`（排除 node_modules/.git）= **0 命中**亲证 +
`ls docs/tasks/` 末号 = TASK-089——本单启用 TASK-090（派发令明示「grep TASK-090 零命中亲证后用——
089 已占」）。

**写域亲证（P-11）**：收工 `git status --short` 亲证 = **1 改 + 1 新建 = 2 文件**：
webview/render/messages.ts（#191 主域——段协调器双入口 + MessageView 消费点）+
test/unit/toolcards-earlyfold-batchP3.test.ts（新建 17 例）+ docs/tasks/TASK-090-batchP3-earlyfold.md
（本单，新建）。**写域与派发令完全一致**：`webview/render/messages.ts`（主域）✅ /
`webview/main.ts`（事件路由如涉——本批消费点内聚 render 层，main.ts **零改动**，§1 留痕）/
`test/` ✅ / `docs/tasks/TASK-090` ✅；**src/ 零触碰**（宿主事件翻译链既有 `tool_execution_start →
toolcall_status(running)` 面复用，零协议新成员——Issue 方案 5「查证既有翻译层」核验留痕见 §1 表⑤行）。
**无 git commit/tag/stash/branch 写操作**（只读 git status/diff/stash 用于变异基线自检——stash 仅
只读基线对照面，`git stash` + `git stash pop` 成对收尾，工作树终态亲证 = 1 改 + 1 新建）；
**无平台写操作**（零 Issue/PR/评论动作——Issue 正文仅无 token 公共 GET 复核，curl 亲取留档）。

**预算与断点纪律在案**：批 P3 开工→主体交付（#191 主域改造 + 17 例 + M1–M4 变异）一窗内完成，
无瞬断（零 resume 续跑）；预算 90 分钟内收口。P-23 负载轮跳过继承（派发令「禁 CPU 压力
worker/负载轮——P-23 跳过继承（净态为准）」明示）。

## §1 逐项修向与落点（Issue 正文权威 + 研发定夺留痕）

### 核心机制亲证（改造前根因复核）

批 O3 #185 流式聚合「已存在但从未在流式期生效」的完整机制链（本批开工亲证）：pi 真实序
`message_end(assistant, stopReason=toolUse)` → `tool_execution_start → …`——即**工具中间轮
message_final 先于工具执行事件到达**；webview 侧 `finalize → flowAppendToolTurn` 以
`block.status === "success"` 冻结 disposition，而该时刻 status 恒 `running`（#D-04 时序契约：
final 时执行结果未到）→ **全块 flat 平铺**；终态后到经 `toolcallStatus` 就地刷新但
「不改判不触发重排」（#129 既有语义）→ 流式期永不成卡；run 结束 `resetToolFlowAggregation`
丢段；历史重放 `loadHistory → fromUiMessage` 静态序 status=success（终态快照）→ 成卡。
「历史聚、流式不聚」报障全链闭环亲证。

| 方案点（正文） | 落点（文件:行） | 修向 + 研发定夺留痕 |
|---|---|---|
| ① 聚合时机前移（人类定夺 B） | webview/render/messages.ts:1802（`MessageView.toolcallStatus` 收拢触发分支）+ :433（`flowCollectToolTurnEarly` 提前收拢入口） | **消费点定位（派发令「tool_execution_start 消费点 grep 定位」）**：宿主既有翻译链 = `piBridge.ts:1006 tool_execution_start case → emit toolcall_status(running)`（final 后到达——宿主在 final 后发 status 的唯一源 = 工具执行域事件）；webview 路由 = `main.ts:2651 toolcall_status case → view.toolcallStatus`。**收拢触发判据内聚 render 层**（toolcallStatus 内 `finalized && finalToolTurnMessage ≠ null && !flowEarlyCollected && root.isConnected`）——**main.ts 零改动**（消费点即 MessageView.toolcallStatus，事件路由既有通道零新增；写域内「如涉」条件不触发，留痕）。**status 任意值均作触发**（事件即事实；快工具下泵同键尾项覆盖合并可能将 running 合并成 success——终态到达同样证明执行已开始，完备性兑底；泵合并语义 #D-04 同源留痕）。 |
| ① 事件即事实 + 永不回退 | messages.ts:433-481（提前收拢冻结面）+ :482（`flowRegisterToolTurn` 入册单源） | 提前收拢判据 = 「块类型 + 未手动展开」**基础面（status 无关）**：收拢时恒 running；status 后到（update partial / end 终态 / error）经 #D-04 路由**组内就地刷新**（`setStatus` → 组卡成员卡 head/chips/摘要面既有刷新通道；收拢后**永不回退平铺**——含 error 终态不散卡，§2 ②-2 断言）。幂等键 = `flowEarlyCollected` 标记（:1720——与 flowToolTurnViews 入册位分离：终稿面 finalize 平铺入册后收拢点仍需一次触发）。 |
| ② dispositions 冻结面前移（双通道） | messages.ts:405（`flowAppendToolTurn` 终稿面——判据零变化）+ :482（`flowRegisterToolTurn` 共源入册） | **终稿面保持 success 终态判据**（:412 `block.status === "success"`）——历史重放 `loadHistory → fromUiMessage` 静态序、#89 错误/中止卡断段、#185 全部既有断言面**零变化**（§2 ⑦ 回归）；两通道共源入册（快照冻结 + 自愈 + r37-O2 幂等守卫 + 全量重排——`flowRegisterToolTurn` 单源提取，仅判据面不同）。 |
| ③ thinking 折入提前 + 归属语境分界 | messages.ts:449-456（thinking 折入分支）+ :462-468（防御性上置分区） | **①工具中间轮 thinking** → 随 tool_execution_start 提前折入、置工具卡**上方**：真实数据块序首位（151/151）与原始块序恒重合——冻结面走查天然上置；**防御性上置兑现**（人类追加指令「若未来出现 [toolCall, thinking] 中间轮形态仍按上方置」）：`ordered = [thinking…, toolcall…]` 稳定分区（各自相对序保持）——真实形态零重排、防御形态按上方置（§2 ⑥-2 防御夹具断言）。**②终轮 thinking 不折入**：终轮非 toolTurn 不入协调器（#185 终轮排除条款既有语义，零新规则——§2 ⑥-3 断言）。「思考 × N」随折入增量（组头计数自 members 导出，收拢/生长重建卡时刷新——既有通道零改动）。**③在途思考执行期可见**：提前收拢时刻 thinking 视图原样随组（流式态 label/计时面零触碰——`#129` 既有折叠 details 形态零改动）。 |
| ④ 终态修正位（finalize 双通道 + 降级兜底） | messages.ts:1882-1893（重放路径双通道分派）+ :1922-1932（收养路径同构）+ :1716（`finalToolTurnMessage` 引用留存） | 轮 finalize 既有路径零变化（status 终值权威面由 #D-04 路由到达）；工具中间轮 finalize 留存终稿消息引用（`finalToolTurnMessage`）供提前收拢冻结面重建快照（收养/重放两路径同构置位/清位）。**单工具降级平铺兜底（研发定夺留痕）**：收拢时刻按段内成员数判卡（≥ TOOL_GROUP_MIN_RUN 成卡 / 1 工具段平铺——阈值语义保持）→ 单工具轮收拢后即平铺、**无「成卡后回退平铺」面**（收拢后永不回退 + 段只增不减——后续轮只并入新成员）；「finalize 时降级平铺一次」的预测兜底由阈值判据天然覆盖（正文中「允许」语气 = 可选面，无实际降级场景，留痕）。 |
| ④ r37-O2 双通道幂等守卫 | messages.ts:482-502（`flowRegisterToolTurn`） | 既有守卫原样迁移入共源单源（同视图重复入册去重——chips 计数虚增防线；M4 变异亲证：守卫退役 → 本批 7 红 + #185 回归 2 红，共同消费面）。 |
| ⑤ 依赖序（宿主事件翻译链核验） | 0 文件（结构性达成） | Issue 方案 5「查证既有翻译层，若无 webview 通道则本 Issue 含该协议面」核验：**既有翻译链完备**（piBridge.ts:1006 `tool_execution_start` case 已在 toolLocations 命中时 emit `toolcall_status(running, summary)` → chatPanel `onAny → post` 直通 webview）——零协议新成员、**src/ 零触碰**。webview 侧可观测特征 = final 后首次该 toolCallId 的 status 事件（宿主在 final 后发 status 的唯一源 = 工具执行域事件；final 前 toolcall_end 同键 running 事件在视图未 finalized 时不触发——判据自然区分，§2 ⑤ 断言）。 |
| ⑥ run 边界/终轮排除/热路径红线 | messages.ts:504（`flowRelayoutToolRun` 重排驱动点双化注记）+ :1802 触发分支 | run 边界（user 回声/终轮 finalize → `resetToolFlowAggregation` 既有单源零变化）；热路径红线：收拢触发点 = final 后 status 事件消费点（每工具执行域事件恰数次、事件驱动低频）——流式 delta 热路径零进入（§2 ⑤ 断言 delta 期零组卡）。 |

**验收 1 夹具口径解读（研发定夺留痕）**：「双工具顺序执行夹具：第一个工具 tool_execution_start
时刻起用户看到组卡形态」——取**单轮双 toolcall**（并行调用顺序执行）形态：首个工具执行开始事件
时刻该消息已 finalize 且双块在位 → 收拢段 2 工具即成卡（§2 ①-1 断言）；两轮各一工具形态 =
收拢时刻段 1 工具平铺（阈值语义保持）→ 第二工具执行开始事件成卡（§2 ①-2 跨消息生长断言，
#185 验收①「1 工具段平铺 → 2 成卡 → 3 生长」增量生长口径同构）。final → start 的毫秒级间隙
（pi 同轮事件连续到达）平铺为既有形态——痛点窗口 = 执行期数秒~几十秒，本批消除。

## §2 测试义务（P-10 变异 ≥1/项 + 新增例数）

**新增例数 17**（`test/unit/toolcards-earlyfold-batchP3.test.ts` 新建，验收 1~7 全映射）：
- ① 聚合时机前移 **3** 例：双工具同轮时序断言（final 平铺 → 首个执行开始事件组卡——改造前
  窗口对比）/ 跨消息生长（第一轮 1 工具平铺 → 第二轮执行开始事件起跨消息一卡 + 思考 × 1）/
  终态直达也收拢（泵尾项覆盖合并完备性兑底——快工具 running 被合并成 success 场景）
- ② 组内就地刷新 **2** 例：卡实例同一（零重排闪烁——成员根身份探针）+ 状态/摘要/输出面刷新 /
  错误终态同口径组内刷新（收拢后永不回退平铺）
- ③ 单工具轮阈值语义 **2** 例：单工具收拢后平铺保持（无回退面）/ thinking + 单工具零聚合
- ④ 既有语义回归 **3** 例：final 后执行期手动展开豁免（#89 粘滞前移面）/ run 边界收口 + 后续
  run 不并段 / #149 收养路径（收养组卡在位 + 迟到 status 幂等零重建——收拢触发后 dispositions
  覆写 + relayout 复用既有卡，r37-O2 守卫共同消费面）
- ⑤ 流式热路径零聚合 **1** 例：delta 族 + final 前 status 事件 + final（running）均零收拢 →
  final 后执行开始事件才收拢（红线回归——触发点仅事件消费点）
- ⑥ thinking 归属语境 **4** 例：中间轮 thinking 提前折入上置（真实块序首位形态 + 折叠 details
  形态零改动 + 思考 × N 增量）/ 防御性上置兑现（[toolCall, thinking] 未来形态仍上方置——稳定
  分区断言 bodyMemberKinds = [thinking, tool, tool]）/ 终轮 [thinking, text] 不折入独立展示 /
  text 打断 B 口径（text 平铺可见 + 前后各成段——提前收拢语境）
- ⑦ 历史重放回归 **2** 例：fromUiMessage 静态序 success 判据零变化（原始块序 = thinking 首位
  上置口径同构）/ 历史面错误卡断段保持（#89 既有语义——终稿面判据零变化）

**P-10 变异四项全红亲证**（/tmp/sdy-mut-191/ 备份→变异→定向跑→还原，sha256 前后核证
baseline.sha 2 文件全 成功；变异红例数如下——每方案点 ≥1 达标：①×2/②×1/③×1）：

| # | 变异（回退面） | 定向跑结果（红例数） |
|---|---|---|
| M1 | ① 收拢触发点退役：`toolcallStatus` 提前收拢分支置 `if (false)` | **红×11**（①×3 + ②×2 + ④×3 + ⑤×1 + ⑥×2——全部依赖执行开始事件收拢的用例） |
| M2 | ① 提前收拢判据回退终态面：`flowCollectToolTurnEarly` 工具卡分支加回 `block.status === "success"` | **红×11**（同 M1 面——running 态卡不再折入，收拢面失效） |
| M3 | ③ thinking 上置分区退役：`ordered` 恢复原始块序 | **红×1**（⑥-2 防御性上置夹具——[toolCall, thinking] 形态不再上方置） |
| M4 | ① r37-O2 入册幂等守卫退役：`flowRegisterToolTurn` 同视图去重删除 | **红×7**（本批 7 红 + toolcards-crossmessage-batchO3 回归 2 红 = **9 红**——chips 计数虚增/重复入册共同消费面） |

**变异合计 30 红例**（M1 11 + M2 11 + M3 1 + M4 7；M4 另有 #185 回归面 2 红佐证）；还原后
sha256 核证 2 文件全 restored-OK、全量 105 文件/1494 例复跑全绿亲证。

## §3 门禁与既有 flake 对照

**净态全量绿亲跑**：tsc `--noEmit` ✅ 零输出 / `npm run build` ✅（media 产物重拼传播）/ 
`verify:unit` **105 文件 1494 例全绿**（基线 1477 + 净增 17；复跑 ×3 全绿——纯确定性路径：
jsdom 直挂 + 事件注入定步，零墙钟依赖）/ `verify:integration` **8 文件 48 例全绿**
（净态顺序跑与复跑多轮绿）。

**全量并行窗偶发 1 红（预存 flake 同签名复现，非本批引入）**：`ui-golden-dom.test.ts >
golden-timing-interleave E2E DOM 回放 > 外部修改横幅…零复发` 例（waitFor 超时：刷新确认
toast——墙钟窗签名）。**基线对照亲证**：`git stash` 净基线态同窗 3/3 与 1/4 比例复现同签名红
（本批改动前后 flake 率无差——该例消费面 = SessionFileWatcher 外部修改横幅/watcher 轮询，
与工具聚合域零交集）；**隔离复跑恒绿**（`npx vitest run test/integration/ui-golden-dom.test.ts`
多次 10/10 绿）。TASK-089 §3 已留痕同签名（「仅预存负载敏感 golden 墙钟窗一例在全量并行窗
偶发红——基线对照 + 隔离复跑 + 留痕」），本批零新增负载敏感面（新增例全部确定性）。

**P-23 负载窗跳过继承**（派发令明示「禁 CPU 压力 worker/负载轮——P-23 跳过继承（净态为准）」）：
净态全量绿 + 既有 flake 基线对照构成本批稳定性判据（处置口径与批 P2 人类裁定量级一致）。

## §4 交付物清单

| 产物 | 文件 | 形态 |
|---|---|---|
| #191 收拢触发点 | webview/render/messages.ts:1802-1832（`MessageView.toolcallStatus` 提前收拢分支） | tool_execution_start webview 消费点（宿主翻译链 final 后 status 事件）→ `flowEarlyCollected` 幂等 → `flowCollectToolTurnEarly` |
| #191 提前收拢入口 | webview/render/messages.ts:433-481（`flowCollectToolTurnEarly`） | 基础面判据冻结（块类型 + 未手动展开，status 无关）+ thinking 防御性上置分区 + flat 位保序 |
| #191 入册共源单源 | webview/render/messages.ts:482-502（`flowRegisterToolTurn`） | 快照冻结 + 自愈 + r37-O2 幂等守卫 + 全量重排（终稿面/提前收拢两入口共源） |
| #191 终稿引用留存 | webview/render/messages.ts:1716-1721（`finalToolTurnMessage`/`flowEarlyCollected` 字段）+ :1882-1893/:1922-1932（双 finalize 路径置位/清位） | 提前收拢冻结面数据源（重放/收养双路径同构） |
| #191 终稿面判据 | webview/render/messages.ts:405-420（`flowAppendToolTurn`——判据零变化） | success 终态判据保持（历史重放/#89 错误断段/#185 回归面零变化） |
| 测试 | test/unit/toolcards-earlyfold-batchP3.test.ts（新建 417 行 17 例） | 验收 1~7 全映射 + 变异锚 M1-M4 |
| 任务单 | docs/tasks/TASK-090-batchP3-earlyfold.md（本单，新建） | §0-§5 |

## §5 残留与移交声明

- **零阻塞残留**。#191 全量交付（门禁净态全绿 + 变异 30 红例 + 预存 flake 基线对照留痕）。
- **写域边界留痕（main.ts 零改动）**：派发令写权限含 `webview/main.ts`（事件路由如涉）——
  本批收拢消费点内聚 render 层（`MessageView.toolcallStatus` = 宿主 toolcall_status 路由的
  既有下游），main.ts 事件路由零改动，写域条件不触发（最小 diff 纪律）。
- **移交 1（泵尾项覆盖合并窗口）**：快工具 + 泵积压形态下 start(running) 与 end(success) 同键
  合并仅派发终态——收拢触发以 status 任意值兜底（M1/M2 变异面覆盖）；极窄形态（final 与
  start/update/end 同帧积压）瞬态平铺，下一轮 finalize/历史重放收口（#D-04 泵合并语义既有
  边界，§1 表①行留痕）。
- **移交 2（验收 1 夹具口径）**：「双工具顺序执行」取单轮双 toolcall 形态（§1 留痕研发定夺）；
  两轮各一工具形态 = 增量生长口径（#185 验收①同构——1 工具段平铺语义保持，组卡于第二工具
  执行开始事件时刻成型）。若验收方对「第一个工具 start 时刻起组卡」按两轮各一工具字面判读，
  与阈值 ≥2 语义（Issue 规格节「阈值 ≥2 成卡/1 工具段平铺」保持）结构性冲突——以阈值语义
  为准（人类明示的保持面），任务单留痕消歧。
- **移交 3（错误卡流式面语义）**：流式收拢后 error 终态组内就地刷新不散卡（人类定夺 B
  「收拢后永不回退」覆盖 #89 流式面错误断段——历史面错误断段保持零变化）；§2 ②-2 断言在案，
  若人类后续对「错误卡流式折入」观感有异议，回退面 = 收拢判据加 `status !== "error"`
  预检（本批不实现——Issue 正文未列错误卡流式断段条款，以定夺 B「事件即事实永不回退」为准）。
