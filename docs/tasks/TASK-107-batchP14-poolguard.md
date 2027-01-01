# TASK-107 ｜ 批 P14：池架构行为两连（Issue #219 新建会话不中断 + #220 LRU 运行态豁免，fresh context——90 分钟窗口）

> 来源：Issue #219（新建会话中断运行中会话——活动桥复用路径未随池架构对齐，safeAbort
> 先杀 run）+ Issue #220（LRU 驱逐中止后台运行会话——驱逐判据无运行态豁免、令牌不随
> 运行事件刷新）。两 Issue 正文为权威规格（匿名 REST 逐张亲取：`curl
> https://api.github.com/repos/tecaccc/Sdysyhj/issues/219` / `/issues/220`，全读）。
> 设计定夺已在派发令留痕（#220 方案组合 = ①运行态驱逐豁免 + ②LRU 令牌随运行事件刷新
> + 软界突破日志；#219 = 池路径化 createBridge({}) 起新实例 + 指针换向）。
> 执行：研发 Agent（fresh context；90 分钟预算；无 git commit；无平台写；禁 CPU 压力
> worker；禁 git stash）。**无断点——窗口内闭环交付**。

## §0 写域亲证 + 编号防撞 + 开工基线

**编号防撞亲证（开工时点）**：`grep -rn "TASK-107"` 全仓 = **零占用**；TASK-10x 系列
亲查顺延口径：`ls docs/tasks/` 末位 = TASK-106（micro212-align）——**TASK-107 = 顺延
下一号**（无跳号无撞号）。

**写域亲证（P-11）**：收工 `git status --short` = **5 改 + 1 新建 = 6 文件**：
`src/bridge/bridgePool.ts`（驱逐豁免 + 令牌刷新 + 池路径 newSession + rekeyActive
退役）✅ / `src/bridge/piBridge.ts`（applyNewSessionDefaults 最小面——仅新会话模型
语义等价承接；newSession/safeAbort 原路径零触碰）✅ / `src/panel/chatPanel.ts`
（newSessionWithDefaultModel 池形态分流 + 快照链 + host 侧 session_reset 副作用承接）✅
/ `test/unit/bridgePool.test.ts`（+10 新例 −1 退役例 + 既有 ④ 用例修订改锚）/ 
`test/unit/panel-bridgepool.test.ts`（+3 新例）/ `docs/tasks/TASK-107-batchP14-poolguard.md`
（本单）✅。**写域与派发令完全一致**（extension.ts 装配面零触碰——池 API 由面板
内部派发无需接线；package.json/webview 全域零触碰；panel-routing-batchP8.test.ts
快照/非活动断言面零涉及零改）；**无 git commit/tag/branch/stash**（只读 git
status/diff；变异经精确编辑对 + sha256 前后核证还原，见 §2）。

**开工基线亲证（HEAD = e2aec0a 时点）**：工作树零 M 态；`tsc --noEmit` 零输出；
`verify:unit` **125 文件 1726 例全绿**（与派发令基线一致）；`npm run build` ✅。

## §1 设计定夺与落点（两 Issue 正文逐条对齐）

| 规格点（正文/派发令） | 落点（文件:域） | 修向 + 研发定夺留痕 |
|---|---|---|
| **#220 ①** 运行态驱逐豁免：候选集排除运行中实例（starting/streaming） | `src/bridge/bridgePool.ts` evictIfNeeded（候选过滤 `e !== active && !isRunning(e.bridge)`；isRunning 模块级共源判据） | **豁免判据落点定夺 = evictIfNeeded 候选过滤**（非 disposeEntry 判据摘除）：disposeEntry 的 abort 先行为全池 dispose（deactivate 停链）语义必需——停子进程防僵尸/泄漏，摘除即破坏 deactivate 面；候选过滤将豁免精确限定在 LRU 驱逐面（disposeEntry abort 分注释明「仅全池 dispose 面达」）。#200 验收③反面口径「LRU 回收必须中断后台 run（防后台消耗）」随本批修订为「运行态豁免 + 软界突破日志」（修订理由 = 架构 A 核心意图「切换不 abort 非活动实例——其 run 后台继续至自然结束」[会话留痕实测驱动]——派发令已裁决留痕）。 |
| **#220 ①延伸** 全部候选在跑 → 软界突破放行 + 警示日志 | 同上（candidates.length === 0 → `logger.warn("池超上限且无可驱逐候选（全部非活动实例运行中——软界突破放行，宁超限不打断后台 run）：池规模=x/y")` + break） | 既有「保活动优先放行」软界语义延伸：宁超限不打断后台 run；入池数向 ≤limit 收敛**推迟至 run 自然结束/实例空闲**（下一次入池触发驱逐时收敛——#220 ③ 用例断言收敛路径）。③前置警示 webview 通知**延后**（派发令：登记移交面不入本批——本批仅 logger 警示留痕，UI 面零触碰）。 |
| **#220 ②** LRU 令牌随运行事件刷新 | `src/bridge/bridgePool.ts` registerEntry 事件监听器（事件到达时 `isRunning(entry.bridge)` → `entry.lastActiveAt = tick()`） | 刷新判据 = **事件到达时点实例运行态**（starting/streaming，含非活动后台 run 与活动实例运行中——统一「run 进行中视作持续活跃」语义；setRunState 先置态后发事件 → run_state:idle 终帧时已非运行态**零刷新**，老化随 run 自然结束即时恢复——驱逐恰推迟至 run 结束）。getRunState 实例内存读零 RPC 零抛。 |
| **#219** 池路径新建会话：createBridge({}) 起新实例 + 指针换向 | `src/bridge/bridgePool.ts` **newSession()**（新增池级入口；createBridge({}) → start → applyNewSessionDefaults → registerEntry(新会话号主键) → evictIfNeeded）；`src/panel/chatPanel.ts` newSessionWithDefaultModel（isPool 分流 → pool.newSession；单实例分支 requireBridge().newSession 原路径保持） | **API 定夺 = `pool.newSession(): Promise<PiBridge | null>`**（与 PiBridge.newSession 同名同域语感——池域「新建会话」= 起新实例入池；返回 null = #46 吞并信号[面板据此跳过快照重推]）。**不再复用活动桥 newSession+safeAbort 路径**（旧活动实例转非活动，后台 run 继续至自然结束——事件流入池 active:false）。失败原样上抛（指针不动原会话保持——与 switchSession 失败面同语义）。LRU 驱逐保上限兜底（入池后 evictIfNeeded——与 #220 豁免同批耦合：池满新建触发驱逐时运行态豁免生效）。 |
| **#219** 新会话主键承接（rekeyActive 域） | `src/bridge/bridgePool.ts` newSession（`currentSessionId \|\| __new-{tick}` 主键）+ rekeyActive **退役**（方法与单测同步移除） | 新实例入池即以**新会话号**为主键（start 内首 refreshState 已写 currentSessionId）；空号（全新会话未落盘）过渡 = `__new-{ts}` 临时键（**与既有 newSessionWithDefaultModel 平移语义等价适配**——时间源从 Date.now() 改池时钟注入 now()，测试确定性）。**rekeyActive 平移面退役定夺**：其唯一调用面 = 旧池形态 newSessionWithDefaultModel 的入池后平移（新会话落在旧实例上才需平移）；池路径化后新会话不入旧实例，平移无存在必要——方法与「rekeyActive：new_session 后主键平移」单测同步退役，新主键承接面由「主键承接/空号过渡」两新例覆盖。 |
| **#219** #46 防重入语义承接 | `src/bridge/bridgePool.ts` newSessionInFlight 字段（在途吞并 null + finally 复位） | 池域承接形态：piBridge sessionOpInFlight 守卫的语义 = 「会话重建在途重复触发吞并」；池路径新建无 RPC 重建，对应风险 = **spawn 在途重复触发（双实例双进程）**——池级在途标志吞并（debug 留痕零二次 spawn；成功/失败均 finally 复位）。单实例形态 piBridge 原守卫零触碰（单实例 newSession 原路径保持）。 |
| **#219** #138 默认模型应用 + 新实例模型面语义等价 | `src/bridge/piBridge.ts` **applyNewSessionDefaults()**（新增最小面公共方法）；`src/panel/chatPanel.ts` applyDefaultModelAfterNewSession（零改动——requireBridge 归活动指针即新实例） | **语义等价亲读对齐定夺**：旧路径 newSession 后置链 = setThinkingLevel(thinkingDefault)[失败仅 warn] → refreshState(刷新 thinkingLevel 快照)。新实例面 = start 首刷后 thinkingLevel 为 pi 缺省——**不经等价承接则新会话丢 thinkingDefault 配置**（行为回归）。故最小面 = applyNewSessionDefaults（thinkingDefault 在位 → setThinkingLevel + refreshState[快照面读值]；空配置零动作零额外 RPC[与 #138 空配置口径同源]；失败仅 warn 不阻断[与 newSession 同语义]；调用方 = BridgePool.newSession 单点，**newSession 原路径内联后置应用零触碰**）。**作用域定夺留痕**：activateInitial（启动续接缺省 = 全新会话）**不经此面**——启动续接域行为零变化（旧单实例启动亦无后置应用，等价保持）；sdysyhj.defaultModel 模型应用在 chatPanel 域走 setModel 通道（两域分工——#138 面板域承接零改动）。 |
| **#219** #201 非活动活动快照承接 | `src/panel/chatPanel.ts` newSessionWithDefaultModel 池分支（pushBackgroundActivitySnapshot） | 旧实例转非活动 → 其运行态（streaming/messageCount）入 session_activity 聚合帧（#219 验收①「非活动活动快照可见其进行态」）；settled 后事件驱动重算收敛 idle（用例断言末帧）。#46 吞并路径帧内容未变零推送（既有去重纪律）。 |
| **#219** 快照回推 + host 侧副作用承接 | `src/panel/chatPanel.ts` 池分支（pushActiveBridgeSnapshot 五消息族 + handleSessionListEvent 合成 session_reset + toast） | 旧路径视图重建经桥事件链（newSession → refreshState(true) 发 session_reset → 活动转发）；池路径 start 内零 session_reset 事件 → 面板**冷启同构**直接合成：pushActiveBridgeSnapshot（session_reset/model_info/usage_info/run_state/history_loaded 五消息族——routeSwitchSession 同源面）+ handleSessionListEvent（合成 session_reset 事件复用单源：侧栏 active 归位 + shell 在途守卫复位[#62/R-52 F-3] + activeSessionAuthoritative 权威承接）+ toast「已新建会话（旧会话已保留）」同文案（旧会话池内保留语义仍准确）。 |
| **#219** 单实例形态行为零变化 | `src/panel/chatPanel.ts` else 分支（requireBridge()?.newSession() 原路径） | isPool 结构判据分流——单实例 new_session 消息/命令两入口仍走 bridge.newSession RPC（运行中 safeAbort 先止当前 run 的单实例语义**保持**——panel-bridgepool 新增零变化守护用例锚定 newSessions RPC 派发 + aborts 先行）。 |

## §2 测试义务（红先双跑 + 新例 13 + P-10 变异三向）

**红先义务兑现（双跑留痕）**：两 Issue 复现场景先以测试复现实测中断形态跑红——
`vitest run test/unit/bridgePool.test.ts test/unit/panel-bridgepool.test.ts` 红跑 =
**12 红 | 19 绿**（实现前）：
- #219 复现（panel 级）`AssertionError: expected 1 to be +0`（fakeA.aborts=1——
  safeAbort 先杀旧 run，Issue 现状「当前回复被中止」实测形态）；
- #219 复现（池级）`TypeError: h.pool.newSession is not a function`（池路径 API 未在位）；
- #220 ① 复现 `expected false to be true`（has(sid(1))——A 运行→切 B→C→D 冷启
  触发驱逐 → A 被逐，Issue 现状实测形态）；
- #220 ② `expected false to be true`（令牌未刷新——A 按切离时点老化被逐）；
- #220 ③ `expected 1 to be 2`（全候选在跑仍驱逐收敛——无软界放行）；
- 修订 ④ `expected 1 to be +0`（运行中实例被 abort 驱逐——旧口径形态）。
实现后同命令 = **32 绿**（复绿留痕）。

**新增用例（13 例 + 退役 1 例 = 净 +12；verify:unit 1726 → 1738）**：

| 验收项 | 用例（文件:域） | 判据 |
|---|---|---|
| #219 池级路径 | bridgePool #219 describe（7 例） | 运行中新建 → 新实例入池设活动 + 旧实例零 abort 零 newSession RPC + run 自然收敛 + 后台事件 active:false；主键 = 新会话号（fake-session 承接）+ activeChanges 指针留痕；空号过渡 `__new-12345`（时钟注入）；#46 吞并（null + 零二次 spawn + finally 复位）；失败原样上抛 + 指针不动 + 池不残留 + 复位可再建；池满新建驱逐耦合（运行态豁免改逐下一最旧空闲）；模型面等价（thinkingDefault 应用 + get_state 计数 2/1 锚「状态刷新/零额外 RPC」+ 失败仅 warn + 冷启/启动首实例零后置应用对照） |
| #220 ①②③ | bridgePool #220 三 describe（3 例） | 复现场景（A 运行→切 B→C→D → A 存活零 abort + 驱逐改取 s2 + 池恒 ≤3 + A 自然收敛）；令牌随流式事件刷新（run 结束后按刷新时点老化——驱逐推迟语义）；全候选在跑软界突破（warn 留痕 + 暂超限 + run 结束后收敛 ≤limit） |
| #219 既有 ④ 修订 | bridgePool ④（改锚 1 例） | 「LRU 回收运行中非活动实例 abort 先行」→「运行态豁免：零 abort 零驱逐 + 改逐下一最旧空闲 + LRU 驱逐日志在位」（#200 验收③反面口径修订的断言面同步） |
| #219 退役 | bridgePool ⑥（−1 例） | rekeyActive 主键平移用例随方法退役（新主键承接两例覆盖其语义） |
| #219 面板级 | panel-bridgepool #219 describe（2 例） | 复现场景验收①（旧 run 不中断[aborts=0 + 池内存活 + streaming 保持] + 全实例零 newSession RPC + 新实例 + 主键 new-sess-2 + 五消息族回推 + session_reset 载荷 + session_activity 帧 p14-a=streaming + sessions_list/toast 承接 + settled 后末帧收敛 idle）；旧实例后台流式事件零消息帧串扰（非活动静默面不因新建分流破坏） |
| #219 验收③ | panel-bridgepool 单实例 describe（+1 例） | 单实例 new_session 原路径零变化守护：newSessions=1（RPC 通道）+ aborts≥1（safeAbort 先止当前 run）+ session_reset 事件链在位 |

**测试夹具改锚（makePool，判据语义零变化）**：池外冷启 fake 状态残留清零（resume
缺省 → nextSessionFile 置 null——池路径新建会话全新实例零 --session 续接，防止上一
冷启 sessionId 残留撞池主键）；新增 freshStart/thinkingDefault 注入面（#219 在途
窗口/失败注入 + 模型面等价判据——FakeRpcClient 零改动）。

**P-10 变异三向（全红复现 → 还原 sha256 核证 → 定向复绿）**：
- 变异①（#219 池路径分流回退：面板分支退回 requireBridge().newSession 旧路径）→
  panel-bridgepool 复现场景 **1 红**（aborts=1 复现——旧 run 被杀形态回归）；
- 变异②（#220 豁免判据摘除：evictIfNeeded 候选过滤移除 !isRunning）→ bridgePool
  **4 红**（#220 ① 复现 + 修订 ④ + 软界 ③ + 池满耦合）；
- 变异③（令牌刷新摘除：registerEntry 监听器 isRunning→tick 移除）→ bridgePool
  **1 红**（#220 ② 老化场景——A 按切离时点被逐）。
还原核证：`sha256sum -c /tmp/p14-baseline.sha`（chatPanel/bridgePool/piBridge/
两测试簿五文件）**全部「成功」**；定向复绿 `bridgePool + panel-bridgepool` =
**32 绿**。变异全程零 git stash（精确编辑对还原）。

## §3 门禁与自测（收工全绿交付）

| 门禁 | 命令 | 结果 |
|---|---|---|
| typecheck | `npx tsc --noEmit` | ✅ 零输出（含新增面类型收窄 holder 模式——闭包赋值跨 guard 的 TS 控制流限制） |
| build | `npm run build` | ✅（esbuild 137ms） |
| verify:unit | `npx vitest run test/unit` | ✅ **125 文件 1738 例全绿**（基线 1726 + 净 12 = 新 13 − 退役 1） |
| verify:integration | `npx vitest run test/integration` | ✅ **8 文件 48 例全绿**——已知预存 flake（ui-golden-dom golden-timing-interleave「waitFor 超时：刷新确认 toast」签名）**本轮零出现**（与 TASK-104 批同形态记录：未遇同签名红，无需四判据定性） |

## §4 验收对照（两 Issue 正文逐条）

**#219**：①运行中新建会话——旧会话 run 不中断（后台继续 + 非活动活动快照可见其
进行态：panel 复现场景用例断言 aborts=0 + session_activity 帧 state=streaming +
settled 后末帧收敛 idle）+ 新会话即刻可用（新实例入池 + 指针换向 + 五消息族快照
回推——「即刻可用」零等待面 = 全新实例零 RPC 重建）✅；②池上限/驱逐兜底在位
（newSession 内 evictIfNeeded——池满新建耦合用例）✅；③单实例形态零变化（零变化
守护用例 + host-model-commands #138 四例全绿回归）✅；④单测（新建后旧实例转
非活动、后台事件流入面——池级 7 例 + 面板级 2 例）✅。
**#220**：①后台运行中会话不再被 LRU 驱逐中止（复现场景「A 运行→切 B→C→D 冷启
触发驱逐」亲测断言 A 存活：has(sid1)=true + aborts=0 + streaming 保持 + 自然收敛）✅；
②LRU 令牌随运行事件刷新（切离后流式事件刷新令牌——run 结束后按新时点老化、
被逐者 = 真正最旧 s2）✅；③池上限语义保持（软界突破 warn 留痕 + run 结束后向
≤limit 收敛——既有 maxActive 配置/钳制/包声明例全绿回归）✅；④驱逐日志在位
（「LRU 驱逐最旧空闲实例（运行中实例豁免[Issue #220]）」info 留痕）✅；⑤单测
（运行中豁免/令牌刷新/全部在跑放行路径[软界延伸]——#220 三 describe 3 例 +
修订 ④ + 耦合例）✅。
**口径修订登记**：#200 验收③反面口径「LRU 回收必须中断后台 run（防后台消耗）」→
「运行态驱逐豁免 + 软界突破日志」（派发令裁决留痕；本单 §1 落点行 + bridgePool
头注释/evictIfNeeded 注释/disposeEntry 注释三面同步；对应旧断言用例修订改锚）。
③前置警示 webview 通知：**延后移交面**（派发令裁决——不入本批，webview/** 全域
禁写零触碰）。
