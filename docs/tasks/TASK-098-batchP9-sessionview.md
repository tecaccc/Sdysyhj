# TASK-098 ｜ 批 P9：架构 A 阶段三·webview 多会话视图（Issue #202，fresh context——90 分钟窗口）

> 来源：Issue #202（架构 A 三连收官件——阶段三 webview 多会话视图，依赖阶段二 #201 协议
> 路由层已落地 v0.1.63）。正文为权威规格：热会话即时视图交换 / 侧栏运行态聚合 / 消息分区
> 缓存（LRU 与池同步）/ 运行中切换冻结+续跑指示（四点方案 / 四验收）。
> 执行：研发 Agent（fresh context；90 分钟窗口；无 git commit；无平台写；禁读 `.env`；
> 禁 MCP；禁 CPU 压力 worker；禁 git stash）。
> 三权威亲读：①Issue #202 正文（匿名 REST 亲取，HTTP 200，state=open）；②
> `DevelopmentGuidelines/development-guidelines.md`；③前置承接面 = report-batchP8-t096.md
> §I + `webview/main/sessionRoute.ts`（routedSessionId 单源）+ `src/panel/messages.ts`
> （session_activity 聚合快照 + 63 处 sessionId 路由字段）+ TASK-096 §4 承接声明。

## §0 写域亲证 + 编号防撞 + 开工基线

**编号防撞亲证（开工时点）**：`ls docs/tasks/` 无 `TASK-098*` 文件；`grep -rn "TASK-098"`
全仓命中 = 仅 `docs/tasks/TASK-002-issue-patrol.md:312`（巡检台账派发行留痕性引用
「#202 立项派发（…TASK-098）」——P-21 口径同 TASK-095/096 亲证先例，非任务单占用）。

**写域（派发令口径）**：`webview/main.ts`（净增量 ≤0 红线）/ `webview/main/**`（新模块
+ 既有模块最小接线）/ `webview/render/**`（消息渲染分区面如涉及）/ `webview/styles/**`
（侧栏运行态样式如需——**输入区/发送钮/滚动条样式域零触碰**）/ `test/unit/**`（新例 +
改锚）/ 本任务单。宿主侧 `src/` 原则零触碰（session_activity 数据面 P8 已就绪）。
**实际触碰清单（收工亲证，git status）**：M×3 = `webview/main.ts`（净 −13）/ 
`webview/main/sessionsMenu.ts`（+61）/ `test/unit/webview-split-guard.test.ts`（三 pin 重锚
——守卫①②语义零变化）；A×3 = `webview/main/sessionView.ts`（新模块 309 行）/
`test/unit/session-view-batchP9.test.ts`（新例 8 例）/ `docs/tasks/TASK-098-batchP9-sessionview.md`
（本单）。`webview/render/**` 与 `webview/styles/**` **实际零触碰**（分区 DOM 经
`.content-col` 无 flex/gap 布局依赖——分区 div 为 margin 透明纯块级承载，消息韵律
`.message { margin: 10px 0 }` 穿透分区层零漂移；侧栏运行点复用既有 `.session-dot-running`
脉冲类族[styles.css :206-214]零新 CSS 规则——#204~#207 并行泳道样式域零交集面）。
`src/**` 零触碰亲证（diff = 0）。预存登记：`.gitignore` M 态（并行会话在途——零触碰
零提交，派发令「并行冲突监视条款」登记在案）。**批中监视结果**：批首/批中/收工三次
`git status --short` 亲证——除上述本批写域 6 文件外无任何新 M/A 源文件出现
（#204~#207 并行泳道未启动写入，让位协议未触发）。

**开工基线**：HEAD = cd2836c（v0.1.63 收官台账行）；`webview/main.ts` = 2999 行
（split-guard ① 阈值 3000，余量 1）；基线门禁 = unit 117 文件 1598 例 / integration
48 例（TASK-096 r46 核验留痕口径）。

## §1 逐项修向与落点（Issue #202 正文四点 → 落点）

| # | Issue 正文 | 落点（文件:域） | 修向与定夺留痕 |
|---|---|---|---|
| ① | 切换 = 即时视图交换（零等待零 RPC；冷会话占位→#165） | `webview/main/sessionView.ts`：`tryInstantSessionSwap`（池热判据 = activity 帧成员 ∧ 分区缓存命中）+ `attachSessionPartition`（session_reset 权威承接：缓存命中=分区即位零清场/乐观确认/冷建空分区三态）+ `swapDisplayTo`（摘挂换显单源）；`sessionsMenu.ts` `selectSessionRow`（点击点乐观交换门——命中即换显+头部名即时随切+零 #165 占位；未命中走既有冷路径） | 换显发生在**点击同步任务内**（宿主回程帧零消费——`switch_session` 照发指针换向，显示不等回程）；池热判据用 activity 帧 = 池内非活动会话集（in-pool 切换宿主侧零 RPC 零失败面，乐观窗无失败路径；冷会话[无分区/非帧成员]零介入）。乐观窗兜底：error 帧 → `revertProvisionalSwap` 回退置前权威分区；session_reset 到达即关窗（同会话=乐观确认零清场/异会话=权威接管） |
| ② | 侧栏运行态聚合（working 步骤标记；置顶选项） | `webview/main/sessionView.ts`：`applySessionActivity`（全量替换快照 + 防御性二次去重 + 驱逐同步 + 监听触发）/`getSessionActivity`/`onSessionActivityChange`；`sessionsMenu.ts`：`backgroundRunningIds`/`isRunningState`/`orderedSessions` 聚合序扩容/`buildSessionRow` 后台运行点+活计数+「运行中 · N 条消息」次行/`updateSessionsBadge` 运行计数聚合/`renderSessionRows` 运行组聚合扩容/activity 监听注册（main.ts 零接线） | 「步骤标记」数据面承载定夺 = 运行态（starting/streaming → 点闪烁）+ 活消息数（快照陈旧值→帧活值）——session_activity 载荷仅 state/messageCount（P8 阶段二聚合设计定夺），Pendant「shows the step it is on」同感以运行点+活计数兑现，留痕本节。置顶选项兑现 = 后台运行实例入「运行中」组（活动运行首位→后台运行→其余平铺；无运行实例不建组原序——既有行为零变化）。样式零新增：复用 `.session-dot-running` 脉冲类族 |
| ③ | 多会话并存渲染（分区驻留内存；LRU 与池同步） | `sessionView.ts`：`SessionPartition`（root+双视图册）/`partitions` Map（迭代序=LRU）/`MAX_SESSION_PARTITIONS=3`（池 MAX_ACTIVE_BRIDGES 同源）/`enforcePartitionCap`/`applySessionActivity` 驱逐退出信号（帧成员消失→缓存分区退役，显示分区豁免）/`shouldSkipHistoryReload`（切回零重载判据：归因会话=显示会话 ∧ 分区 id 序列与权威 history 逐位相等 ∧ 无在途流式视图） | 切离分区自 #messages-col **摘挂不销毁**（DOM 子树+视图册驻留内存）；分区根为 margin 透明纯块级 div（`.content-col` 无 flex/gap——布局零漂移，styles 零改动）。零重载判据的保守面：在途流式视图（冻结半幅=后台已演进）或 id 序列漂移 → 权威重建兑底（冻结不覆盖后台新消息）。同会话重置（刷新/崩溃重启重放）= 冷语义清场重建（既有行为零变化）——仅乐观确认路径例外 |
| ④ | 运行中切换冻结 + 后台续跑指示（运行点闪烁；完成收敛） | `sessionView.ts`：`dropNonDisplayedSessionFrame`（main.ts `handleHostMessage` 顶守卫——携路由字段的旧会话在途帧[点击乐观窗毫秒竞速窗]且冻结分区在册 → 丢弃=冻结于最后一帧；未知会话帧照旧渲染[启动窗/池活动会话未收 reset 零回归]；session_reset 恒放行）+ activity 帧侧栏联动（②落点） | #201 阶段二非活动事件本就不转发（聚合代替），冻结语义 = 切离分区自然冻结 + 在途帧丢弃；后台续跑指示 = 侧栏运行点闪烁（②）；后台完成 = activity 帧 state→idle → 侧栏态收敛（②测试「完成收敛」例）；切回冻结会话 → 半幅在位 → 权威 history 重建兑底（③测试「演进重建」例） |

**split-guard 拆出定夺（R-65 红线）**：新模块 `webview/main/sessionView.ts`（309 行）=
新功能域非纯搬迁——迁入 main.ts 三函数体（appendMessageView 4 + clearMessages 12 +
loadHistory 7 = 25 行[含尾注]，另消息视图册声明 2 + messagesEl DOM 锚 2 出账）+ 主体
新增 284 行（分区/缓存/LRU/activity 快照/乐观交换/帧守卫）。**不入守恒算式**——
providerIconView #128 / sessionRoute #201 先例口径（sessionRoute 47 行中 44 行新增同构）。
迁出 25 行不受守恒守卫②保护——静默丢失由 tsc 编译（调用名 import 断链即红）+
session-view-batchP9 渲染回归（8 例）+ 既有 error-dual-channel/stream-follow-scroll/
thinking-end-batchP4 消费面（12 例红→复绿实录，§2）咬住。main.ts **净 −13（2999→2986，
红线 ≤0 达成，余量 14）**；守卫①（<3000）绿；守卫②（七文件之和 5902 = pin 重锚）
绿；守卫③域单驻锚零触碰（本批迁出面无既有锚）。三 pin 重锚归因注记在位
（MAIN_TS_LINES/SESSIONS_MENU_LINES/EXPECTED_SPLIT_TOTAL_LINES——批 P9 段头）。

**宿主侧零触碰亲证**：`git diff -- src/` = 0 行（session_activity 数据面 + 全量路由字段
P8 已就绪——零宿主配合面需求，无断点上报事项）。

## §2 测试义务（红先 + 新例 8 例 + P-10 变异三向）

**红先义务兑现（验收 ①/③ 判据——即时切换/切回零重载实现前先写先跑）**：
`test/unit/session-view-batchP9.test.ts` 首跑（实现前，17:19:19）= **8 例中 5 红 / 3 绿**：

- 红×5（全部为新功能判据）：①「池热分区命中：点击点同步换显…」（`expectSameNodes`
  节点同一性断言红——旧实现点击不换显）；②「池内各实例运行态…」（`session-dot-running`
  断言红——session_activity 未知成员静默忽略）；②「完成收敛…」红；③「后台演进会话切回…」
  （后台运行点断言红）；④「乐观窗错误兜底…」（回退断言红）。
- 绿×3（回归守卫，实现前即绿为正确面）：③「驱逐退出帧」（旧实现冷路径行为同判据）/
  验收④「无池热判据的点击切换」（冷路径既有行为）/「同会话权威重置」（清场重建既有语义）。

首程红输出原文（① 例）：`AssertionError: 第 0 条消息节点应同一实例（零重载）: expected
<div …(2)>…(2)</div> to be <div …(2)>…(2)</div>`（收尾断言点 188——点击点断言[176]
先红同型）；② 例：`expected '17:23C-第一条…' … session-dot-running to be true` 族。
实现后 8/8 复绿。

**新例清单（8 例，`test/unit/session-view-batchP9.test.ts`，jsdom + ChatPanel 真实模板）**：
① 即时交换 1（<50ms 时间断言 + 同步换显零宿主帧消费 + 节点同一性零重载 + switch_session
照发 + 零 #165 占位 + 权威回程零重建）；② 侧栏聚合 2（运行点闪烁/活计数/置顶组/badge 计数
+ 完成收敛行序复原）；③ 分区缓存 2（后台演进→权威重建兑底 + 驱逐退出帧→冷路径）；
④ 冻结/兜底 1（乐观窗 error 回退权威活动分区）；验收④ 回归 2（无池热判据冷路径 +
同会话重置清场重建）。

**P-10 变异自证（/tmp/p9mut 备份 → 变异 → 定向跑 → 还原，sha256 前后核证「成功」×3
+ 终局 8/8 复绿；零仓库污染）**：

| # | 变异形态（sessionView.ts） | 定向跑红例 | 红输出要旨 |
|---|---|---|---|
| MUT-1 | `tryInstantSessionSwap` 首行 `return false`（点击乐观交换摘除——回退单流，切换即重载） | **红×3**：①（即时换显断言）+ ③（冻结分区即位断言）+ ④（回退断言）级联 | ①：`expectSameNodes` 节点同一性红（点击点未换显） |
| MUT-2 | `applySessionActivity` 首行 `return`（activity 帧零消费——侧栏运行态不消费 session_activity） | **红×5**：②×2（运行点/收敛断言红——目标向）+ ①③④（池热判据依赖 activity 帧级联红） | ②：`session-dot-running` 类断言红 + badge 计数红 |
| MUT-3 | `shouldSkipHistoryReload` 首行 `return false`（零重载判据摘除——切回恒重载） | **红×1**：①（验收③同判据——权威回程节点同一性断言精确击中） | `AssertionError: 第 0 条消息节点应同一实例（零重载）` |

三向变异红例数 3/5/1，任务建议三向（①分区交换回退单流/②侧栏不消费 session_activity/
③分区缓存切回重载）逐向对位；每轮还原后 `sha256sum -c` 成功；终态 `git status` 与交付
态一致（零残留）。

**既有消费面回归实录（分区化迁出的补偿面验证）**：首程全量 unit 曾红 12 例
（error-dual-channel 4 + stream-follow-scroll 7 + thinking-end-batchP4 1）——根因 =
`safePartition` 惰性建哨兵分区未即位挂载（无 session_reset 前宿主帧渲染落空）；
修复（建区即 `messagesEl.appendChild`——原直挂语义承接）后 12 例复绿 + 全量 118 文件
1606 例全绿。此为迁出面的回归守卫实证（tsc 之外的行为面咬合证据）。

**时序断言稳定性**：`session-view-batchP9.test.ts` 连跑 10 次全绿（10/10——<50ms
时间断言 + 泵排干确定性等待[drainPumpFrame/flushAsync]；2026-12-31 17:36-17:38）。

## §3 门禁与净态复跑（全绿亲跑）

| 门禁 | 命令 | 亲跑结果 |
|---|---|---|
| typecheck | `npm run typecheck` | ✅ tsc --noEmit 0 错（rc=0；sessionView 修复后复跑） |
| build | `npm run build` | ✅ esbuild 完成（rc=0，media 双产物；sessionView 修复后复跑） |
| unit | `npm run verify:unit` | ✅ **118 文件 / 1606 例全绿**（57.30s；基线 117/1598 + 新 8 例） |
| integration | `npm run verify:integration` | ✅ **8 文件 / 48 例**：轮 1 = 47 绿 + 1 红[已知预存 flake 签名]；轮 2 = **48/48 全绿**；定向复跑 ui-golden-dom = 10/10 绿 |

**flake 四判据定性留痕**：轮 1 唯一红 = `ui-golden-dom golden-timing-interleave「外部
修改横幅出现 → 刷新消失 → 零复发」`——与派发令预登记签名**逐字同签名**（「外部修改横幅
toast waitFor 超时」负载敏感型）。判读：定向复跑（净态窗）10/10 绿 + 轮 2 全量（含并发
负载）48/48 绿 → 同签名红按四判据定性 = **负载敏感非代码回归**（P-23 ① 口径：单窗负载
红不得判 FAIL；该用例为宿主 watcher/toast 时序面已知负载敏感签名，本批 webview 渲染域
改动经轮 2 全量绿 + 定向复跑绿双证非因果）。

## §4 断点与移交（后续承接面）

- **零断点交付**：90 分钟窗口内完成（开工 ~17:05 → 收工 ~17:40，含红先/实现/门禁/
  变异/任务单；无超时截断、无让位协议触发）。
- **后续承接面（#202 后续/相邻域）**：
  1. **动作路由非活动会话消费面**：P8 已支持 prompt/abort 携 sessionId 路由非活动实例——
     webview 侧 UI 发起点（输入区发送/停钮）当前仍恒路由活动会话（`sessionRoute.ts`
     `routedSessionId` 单源）；「对非活动会话发起动作」的交互入口（侧栏行内操作/多输入
     区）属后续 UX 域，本批零预埋（#202 正文未列）。
  2. **分区滚动位置持久化**：分区换显统一滚底（`swapDisplayTo` → `scrollMessagesToBottom`，
     与 loadHistory 既有口径一致）；Pendant 式「每 tab 记忆滚动位」未实现——如需承接，
     落点 = SessionPartition 增 scrollTop 快照字段（换显恢复），入口在 `swapDisplayTo`。
  3. **乐观窗残余边缘**（登记不自改，微小面）：①池热判据后毫秒窗内目标会话被 LRU 驱逐
     （activity 帧与点击间竞速）→ 冷启失败时 error 兜底回退在位、显示回退正确；②error
     帧回退触发面 = 乐观窗内**任意** error 帧（切换失败征兆判定为保守面——窗宽毫秒级，
     无关错误误回退后权威帧即时收敛，自愈闭环）；③revert 目标分区被 LRU 淘汰（窗内多跳
     边缘）→ 保持现显示等权威帧收敛（代码内注记在位）。
  4. **同会话重置冷语义边界**：刷新/崩溃重启重放/压缩走清场重建（id 序列判据自然放行
     重建）；若未来 pi 语义出现「同 id 内容改写」（当前 id 不可变契约下不存在），零重载
     判据按 id 序列短路将不感知——承接时以内容指纹加强判据（本批保守面注记）。
- **验收①「<50ms」口径说明**：jsdom 断言 = 点击同步任务内换显完成（performance.now 增量 <50ms 断言绿 + 点击后零宿主帧消费的等效判据[DOM 已变才投递权威帧]）；真机帧率/手感为 NFR 代理不可见面（P-02 口径，jsdom 近恒真）——留痕供核验轮 MANUAL 项参考。

## §5 收尾自检声明

1. **写权限范围确认**：实际触碰 = webview/main.ts（M）/ webview/main/sessionsMenu.ts（M）/
   webview/main/sessionView.ts（A）/ test/unit/session-view-batchP9.test.ts（A）/
   test/unit/webview-split-guard.test.ts（M，改锚）/ docs/tasks/TASK-098-batchP9-sessionview.md
   （A）——与派发令写域完全一致（render/styles 实际零触碰；src/ 零触碰 diff=0 亲证；
   工程文件/package.json 零触碰）。
2. **无 git 写操作**：全程零 commit/tag/branch/stash（`git stash list` 恒空未用；变异 =
   /tmp 备份→变异→定向跑→还原，sha256 前后核证）；只读 git 命令仅用于自检。
3. **红线复核**：main.ts 净增量 **−13 ≤ 0**（2999→2986，阈值守卫绿）；split-guard
   7/7 绿 + 三 pin 重锚归因在位；#204~#207 泳道域（composer.css/composerInteractions.css/
   inputFace.css/输入卡/发送钮/滚动条）零触碰；`.env` 未读；MCP 未用；CPU 压力 worker
   未起；平台写零（Issue #202 状态未动——状态回写属总调度闭环职责）。
4. **证据可复现**：全部命令输出在任务单 §2/§3 留痕；变异脚本（python 字面替换）与
   备份指纹 sha256 流程在 §2；测试文件自含（jsdom 离线，mock 面 = 宿主帧数据面模拟
   ——池形态快照/聚合帧与生产 postMessage 通道同构，webview-route-batchP8 同口径）。
