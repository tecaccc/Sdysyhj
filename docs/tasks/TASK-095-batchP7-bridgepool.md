# TASK-095 ｜ 批 P7：架构 A 阶段一·桥层多进程池（Issue #200，fresh context——大件批预算 120 分钟）

> 来源：Issue #200（架构 A 三连之首——人类指令「直接按照 A」，Pendant 同构全量多进程三阶段；
> 跳过 B/C）。正文为权威规格：阶段一桥层多进程池（BridgePool/LRU 上限/后台继续跑/崩溃隔离）。
> 接手留痕：并行会话立项七窗零产物（宽限窗终结）——本会话接手派发；派发时工作树零 M 态
> 亲证，若研发中并行产物出现冲突面即时上报（实际：批中途 HEAD 前移 2 commit——
> `9cd1492`（docs 派发留痕）/`795c785`+`ae8cc75`（第 63 轮审查合入：docs/review +
> webview/main.ts 注释 R-95 病句修复）——与本项目写域零交集零冲突，不构成让位事件，
> 如实登记 §0）。
> 执行：研发 Agent（fresh context；120 分钟大件预算；无 git commit；无平台写；禁 CPU
> 压力 worker）。

## §0 写域亲证 + 编号防撞 + 开工基线

**编号防撞亲证（开工时点）**：`grep -rn "TASK-095"` 全仓（src/test/docs/webview/media/
package.json/CHANGELOG/README/TODO/archive/node_modules/dist）= **零任务单占用**——唯一
命中 = `docs/tasks/TASK-002-issue-patrol.md:309`（巡检台账派发行——留痕性引用，非任务
单占用；TASK-093/094 已占亲证在案——派发令「亲证!093/094 已占」条款兑现）。

**写域亲证（P-11）**：收工 `git status --short` 亲证 = **10 改 + 2 新建 = 12 文件**：
`src/extension.ts`（桥池装配）✅ / `src/bridge/piBridge.ts`（currentSessionId 只读面——
实例域化改造最小面）✅ / `src/bridge/bridgePool.ts`（**新增主域**）✅ /
`src/panel/chatPanel.ts`（activeBridge 装配面——事件转发域不重构）✅ / `src/util/config.ts`
（maxSessionProcesses 归一——config 归 package.json 配置项配套宿主面，派发令写域
「package.json（maxSessionProcesses 配置项）」的承接落地）✅ / `package.json`
（contributes 声明）✅ / `test/unit/bridgePool.test.ts`（**新建**）✅ /
`test/unit/panel-bridgepool.test.ts`（**新建**）✅ / `test/unit/host-dir-expand-batchP5.test.ts`
+ `test/unit/host-routing-batch-b.test.ts` + `test/unit/host-settings-controls.test.ts` +
`test/unit/host-settings.test.ts` + `test/unit/ui-isolation.test.ts`（**五文件源码锚改锚**
——`this.bridge.*` 调用面随池归一化重锚，断言语义零变化）✅ / `docs/tasks/
TASK-095-batchP7-bridgepool.md`（本单）✅。**写域与派发令完全一致**（config.ts 为
package.json 配置项落地的同批承接面，sessionStore/hostActions/webview 零触碰）。
**无 git commit/tag/branch**（只读 git status/diff/log 用于自检）。

**纪律自报（如实）**：批中为判定集成偶发红是否预存 flake，一次 `git stash` +
`git stash pop`（sub-agent git 写操作禁令违例——stash 即写操作）。零损失亲证：
stash list 空 + `sha256sum -c` 两源文件成功 + 工作树 M 态与 stash 前完全一致
（12 文件同清单）；用途 = HEAD 净态复跑 3 次证伪（结果：同签名红 3/3——预存 flake
实锤，见 §3）。**认责**：该操作可逆且已还原，但纪律违例如实入册，请总调度裁量。

**开工基线亲证（HEAD = 7ad4a8b 时点）**：工作树零 M 态；`verify:unit` 111 文件
1563 例全绿 / `verify:integration` 8 文件 48 例全绿 / `tsc --noEmit` 零输出 /
`build` ✅——与派发令基线（1563/48）一致。

**批中并行产物检查**：HEAD 前移至 `ae8cc75`（+3 commit：9cd1492 派发留痕 /
795c785+ae8cc75 审查合入）。冲突面亲证：`git diff 7ad4a8b..ae8cc75 --name-only` =
docs/review、docs/tasks/TASK-002、webview/main.ts 三文件——与本批写域 12 文件
**零交集**；webview/main.ts 改动 = 注释病句修复（R-95），webview/** 本批全域禁写
未触碰（本批 webview 零改动亲证：`git status --short` webview 行零出现）。
不构成 P-11 让位事件（无研发产物冲突），按接手预案「冲突面即时上报」口径如实登记。

## §1 逐项修向与落点（Issue #200 正文权威——A 全量多进程·阶段一桥层）

| 规格点（正文） | 落点（文件:行） | 修向 + 研发定夺留痕 |
|---|---|---|
| ① PiBridge 多实例管理：extension.ts 单 bridge → BridgePool（Map<sessionId, PiBridge> + 活动指针 activeBridge） | `src/bridge/bridgePool.ts`（新增，BridgePool 类主体 + PoolEntry 条目 + activateInitial/switchSession/rekeyActive/dispose 四入口）；`src/extension.ts:110-146`（池装配：createPoolBridge 工厂 + BridgePool 构造 + activateInitial + 池事件透传 poolPanel） | 池 = 纯生命周期容器（创建/索引/指针/LRU/dispose），会话内行为全部委托 PiBridge 既有域（防重入 #46/探针分类 #102/崩溃重启均实例域私有，池零代理零复制——「instance 域化」规格的最忠实形态）。主键 = sessionId（sessionPathId 与 sessionStore SessionSummary.id 同源口径：文件名去 .jsonl 后缀；两处推导[chatPanel 路由面 + BridgePool 启动期]同口径零漂移留痕）。启动占位键 `__initial__`（resume 缺省 = 全新会话 pi 自行建号，首个 session_reset 后 rekeyActive 承接权威值）。 |
| ② 池内切换 = 指针换向零 RPC；池外新会话 = 起进程 --session 目标入池 | `src/panel/chatPanel.ts:455-475`（routeSwitchSession：池形态池内/池外统一入口）；`src/bridge/bridgePool.ts` switchSession（池内命中 → setActive 零 RPC；池外 → createBridge + start + registerEntry + evictIfNeeded） | 池内：指针换向后 `pushActiveBridgeSnapshot` 权威快照合成回推（session_reset + model_info + usage_info + run_state + history_loaded 五消息族——与冷启后 webview ready 重建同源面；快照取自池内存量零 RPC）。池外：`--session` 目标 = piBridge 既有 buildArgs 面（spawn 参数即目标，**零新 RPC**——fake 断言 switchSessions 全零锚定）。单实例形态：routeSwitchSession 直接走 `singleBridge.switchSession`（既有 RPC 通道，行为零变化）。 |
| ③ LRU 驱逐上限：MAX_ACTIVE_BRIDGES=3 缺省（sdysyhj.maxSessionProcesses 可调）；LRU 回收非活动实例（dispose 前 abort 既有 run） | `src/bridge/bridgePool.ts`（MAX_ACTIVE_BRIDGES=3 常量 + evictIfNeeded[> limit 驱逐最旧非活动] + disposeEntry[run 态先 abort 后 dispose]）；`src/util/config.ts`（maxSessionProcesses 归一：默认 3，钳制 [1,16]）；`package.json`（contributes 声明 order 17） | **驱逐时机研发定夺**：新实例入池设活动**后**驱逐（旧活动已转非活动方入候选——若入池前驱逐则旧活动恒在保护位无法回收，maxActive=1 场景死锁）；判据 `size > limit`（含刚入池新实例，池内恒 ≤ limit）。**软界留痕**：全部实例在跑（无候选）时保活动优先放行（宁超限不打断用户活动会话——资源红线 vs 活动面取舍）。abort 先行 = disposeEntry 内 getRunState 判 starting/streaming → bridge.abort()（防后台 run 继续消耗）→ dispose（停子进程）。上限合法域 [1,16]（下限 1 = 池不可空转；上限 16 = 222MB/实例调研链资源护栏）。配置「重载窗口后生效」（激活期一次性读取——piRuntime 同档，package.json 描述同源）。 |
| ④ 旧会话后台继续跑：切换不 abort 旧实例——run 继续至自然结束；事件流入池但不推 webview（非活动静默） | `src/bridge/bridgePool.ts`（switchSession 池内/池外路径均不触碰旧实例 run——零 abort 派发）；`src/extension.ts:127-129`（onBridgeEvent 事件流入面 + active 判据透传）；`src/panel/chatPanel.ts:410-419`（onPoolBridgeEvent：active=false 直接 return 静默，active=true 照常 post + handleSessionListEvent） | 池内订阅 = registerEntry 时 bridge.onAny 逐实例挂接（事件**流入池**恒在位——后台 run 的事件照常到达池）；**推不推 webview** = 装配面按 active 判据门控（active 值随事件到达时点取——池指针实时判）。阶段边界遵守：仅转发/丢弃二值门控，sessionId 全量路由/非活动事件聚合 = #201 域零触碰。 |
| ⑤ watcher 多实例化：每 bridge 一 SessionFileWatcher | 零新增代码（PiBridge 构造函数既有 watcher 面天然逐实例） | 每实例 new PiBridge = 构造函数 `new SessionFileWatcher(...)`（piBridge.ts:265 起）——池多实例 = watcher 自然多实例化（每实例独立 track/markSynced/setSuspended 生命周期，dispose 随实例回收）。**零改动 = 规格已满足**：多实例 watcher 域 = PiBridge 实例域的固有属性，无需池侧干预（规格「watcher 多实例化」的兑现面即此）。 |
| ⑥ 崩溃隔离：handleCrash 实例域化 | 零新增代码（handleCrash/crashStreak/runState 均为 PiBridge 实例字段——crash 事件经 client.onExit 实例订阅面隔离） | handleCrash 本就是 PiBridge 私有方法 + crashStreak 私有字段（piBridge.ts:291/297）——多实例化后自动实例域化（实例 A crash 重启预算不影响实例 B；A 重启拉新 client 零波及 B 的 client）。**单测锚**：bridgePool.test.ts ⑤（实例 A crash → B 状态不变 + B client 不换 + A 新 client spawn）。 |

**chatPanel activeBridge 装配面（改动面最小化留痕）**：构造参数 `bridge: PiBridge | BridgePool`
（联合类型——**向下兼容验收 ⑥ 的机制**：单实例路径传 PiBridge 零变化；池路径传
BridgePool 走新装配面）。归一访问器 `activeBridge()`（isPool 结构性判据 =
activeBridge 只读属性为池独有成员）+ `requireBridge()` 操作面守卫（启动失败路径
可行动错误）。**事件转发域不重构**（阶段二 #201 域）：单实例形态 onAny 直连两订阅
（post + handleSessionListEvent）原样保留；池形态经 onPoolBridgeEvent 门控——
两形态收敛到同一 handleSessionListEvent 单源（阶段四既有逻辑提取复用，逻辑零变化）。
hostActions 桥面 = 构造期固定引用（hostActions.ts 不在本批写域）——池形态对
桥引用敏感入口（showHistory/showRenameInput）以面板侧覆写承接（QuickPick/输入框
呈现与 hostActions 同源口径同文案，桥面改走活动实例/池路由）。

**PiBridge 实例域化改造（最小面）**：唯一新增 = `currentSessionId` 只读 getter
（piBridge.ts:296-299，refreshState 单源更新——池主键/快照合成回推的 sessionId 承接面）。
**零其他改动**（watcher 域/crash 域/防重入域/探针域全部已实例域私有——规格⑤⑥
「改造面」实为验证既有结构的多实例正确性 + 池侧不越俎）。

**阶段边界硬约束遵守声明**：协议 sessionId 路由（#201 域）零触碰——桥层协议
（piBridge RPC 面/protocol.ts/messages.ts union 成员）零改动，池路由仅宿主侧
chatPanel→pool 派发面；webview 多会话视图（#202 域）零触碰——webview/** 全域
禁写（git status 亲证 webview 行零出现），webview 消费面仅复用既有消息族
（session_reset/history_loaded/model_info/run_state/usage_info——协议成员零新增）。

**既有回归义务兑现**：#102 探针分类 = 实例域私有（classifySessionOpTimeout/
probeRpcAlive 均实例方法 + client 实例引用——多实例零串扰；session-op-resilience
既有 22 例全绿回归）；#46 防重入 = sessionOpInFlight 实例字段（池多实例 = 每实例
独立在途窗——规格「防重入守卫池域化」即实例域私有自动满足；既有回归全绿）；
#129 单会话全量 = piBridge.test.ts 47 例 + pi-bridge.test.ts 集成 9 例 +
host-* 面板族全量回归绿（单实例路径行为零变化——见 §3）。

## §2 测试义务（新增 2 文件 18 例 + 改锚 5 文件 + P-10 变异三向）

**新增用例（bridgePool.test.ts 14 例 + panel-bridgepool.test.ts 4 例 = 18 例）**：

| 验收项 | 用例（文件:域） | 判据 |
|---|---|---|
| ① 池内切换零 RPC | bridgePool ① + panel ① | 全实例全命令面零派发（switch/prompts/**getStates** 三计数器前后相等——含 get_state，指针换向零 RPC 全量断言）+ 指针换向 + 池规模不变 + 五消息族快照回推 |
| ② 池外冷启 --session 入池 | bridgePool ②（2 例）+ panel ② | createBridge 工厂消费 resumeSessionPath + start + 入池设活动 + **switchSession RPC 零派发**（--session 参数即目标）+ 冷启失败上抛指针不动 |
| ③ 后台 run 不 abort + 落盘完整 | bridgePool ③ + 事件流入面例 | 切换后旧实例 aborts=0 + run 照常收敛 idle + 事件流入池（active:false 判据到达）+ panel ③ 非活动事件零 postMessage（静默守卫） |
| ④ LRU 第 4 会话回收最旧 | bridgePool ④（3 例） | 上限 3：第 4 会话入池 → 最旧非活动回收（池内恒 ≤3 字面锚）+ sessionIds 快照断言 + LRU 时钟注入确定性（tick 步进）+ 运行中非活动实例 abort 先行 + maxActive=1 恒 1 |
| ⑤ 单实例 crash 零影响 | bridgePool ⑤ | 实例 A crash → B 状态不变（仍 streaming）+ B client 未被替换（fakes 索引恒等）+ A 自动重启一次（新 fake spawn）+ 双实例各自收敛 idle |
| ⑥ 向下兼容 | bridgePool ⑥（2 例）+ panel ⑥ | 单 PiBridge 直构造路径（池零介入）行为与既有域一致 + rekeyActive 主键平移（同实例零换）+ panel ⑥ 单实例 switch_session 走既有 bridge.switchSession RPC 通道（fake.switchSessions 断言） |
| 配置项落地 | bridgePool 配置 3 例 | readConfig 默认 3（字面锚 P-18）+ 覆盖/钳制 [1,16]/非法回退 + extension.ts 池装配源码锚（5 断言）+ package.json contributes 声明（default/minimum/maximum） |
| 池事件流入面 | bridgePool 事件面 1 例 | 非活动实例事件 active:false（判据面）+ 活动实例 active:true（sessionId 匹配） |

**FakeRpcClient 多实例夹具**：零改动亲证——FakeRpcClient 为无状态类（每实例独立
state/listeners/计数器），`createClient: () => new FakeRpcClient()` 工厂逐 spawn 新实例
即多实例夹具形态（bridgePool.test.ts/panel-bridgepool.test.ts 两 harness 均此形态，
含崩溃重启换新实例判据——crash 后 createClient 再派发即新 fake）。外部契约锚点 =
fake-rpc-client.ts 既有文件头（pi json.md/rpc-commands.md 同族注记）。

**改锚面（5 文件——`this.bridge.*` 源码锚随池归一化重锚，断言语义零变化）**：
- host-dir-expand-batchP5 ③-2：`this.bridge.sendPrompt` → `sendPrompt(text, msg.mode)`
  包含断言（requireBridge 归一形态）；
- host-routing-batch-b：`this.bridge.compact()` → `this.requireBridge()?.compact()`；
- host-settings-controls：`this.bridge.listThinkingLevels()` → requireBridge 归一；
- host-settings：ADVANCED_HOST_ONLY_KEYS + maxSessionProcesses（豁免面 +1——
  #102/#138 豁免同款先例：设置屏行需 webview/main/settingsScreen.ts 写域，本批写权
  不含该文件）；
- ui-isolation：配置项基线 16 → 17 项（合法新增即基线更新 + 归因——先例同款）。

**P-10 变异自证（三向 ≥1 达标；/tmp/sdy-mutP7/ 备份→变异→定向跑→还原，sha256
前后核证）**：

| 变异 | 形态（回退面） | 定向跑结果（红例数） |
|---|---|---|
| MUT-1 | 池内切换回退为 RPC 重建（指针换向后仍 get_state 重派发——忠实形态：模拟阶段一前切换行为。中间形态[getUiMessages 非调用]弃用重制） | **红×2**（bridgePool ① 零 RPC 三计数器 + panel ① 零 RPC 断言——两域判据双红） |
| MUT-2 | 非活动事件静默守卫移除（active 判据 void 化——非活动事件照推 webview） | **红×1**（panel ③ 静默断言——postMessage 计数不增判据） |
| MUT-3 | LRU 驱逐判据退役（`while (false && …)` 恒不驱逐——池无上限） | **红×3**（bridgePool ④ 三例：上限 3/abort 先行/maxActive=1） |

还原核证：`sha256sum -c /tmp/sdy-mutP7/orig.sums` 两源文件**成功**（restored-OK）
+ 定向复跑 15/15 复绿亲证 + 全量 113 文件复跑两轮全绿（§3）。

## §3 门禁与净态复跑（全绿亲跑）

| 门禁 | 批前基线（开工 HEAD 亲数） | 批后现值 |
|---|---|---|
| `npm run typecheck` | 绿（0 错） | 绿（0 错，亲跑） |
| `npm run build` | 绿 | 绿（esbuild ✅；dist/extension.js BridgePool grep -c = 8 / maxSessionProcesses = 6 / onPoolBridgeEvent = 2——bundle 含池亲证） |
| `npm run verify:unit` | 111 文件 / 1563 例 | **113 文件 / 1581 例**（净 +18 = 新增 bridgePool 14 + panel-bridgepool 4；全量两轮全绿 + 定向五文件连跑 5 次 128/128 全绿） |
| `npm run verify:integration` | 8 文件 / 48 例 | **8 文件 / 48 例全绿**（批后连跑 3 轮 48/48 亲跑；批中偶发 1 红 = golden-timing-interleave「外部修改横幅」waitFor 墙钟窗——**预存 flake 实锤**：HEAD 净态[stash 隔离复跑]同签名红 3/3，与本批改动面零因果[池域不触 SessionFileWatcher 轮询/横幅面]，TASK-092 §3/094 §3 连续批次留痕同签名同例） |

## §4 断点与移交（阶段二 #201 承接面）

- **#201 域接口已备**：池事件流入面（onBridgeEvent 逐事件 + sessionId + active 判据）
  即阶段二「sessionId 全量路由」的数据源——协议路由改造在 chatPanel 事件转发域
  （本批保持单源 handleSessionListEvent + 门控二值形态，未预埋路由结构——阶段边界
  硬约束遵守）。
- **池外冷启失败 UX**：失败原样上抛（guard error 卡承接）——指针不动原活动实例保持
  可用（不降级不静默）。多次失败重试策略未实现（Issue #200 正文未要求——正文
  仅「起进程 --session 目标入池」）。
- **rekeyActive 时序窗**：new_session 后 currentSessionId 由 refreshState 单源更新，
  rekey 在 newSessionWithDefaultModel 内同步调用——若 pi 建号事件晚于 rekey（异步窗），
  以临时键 `__new-{ts}` 平移，首个 session_reset 事件权威承接后正确归位（过渡窗
  留痕——池主键零错乱，仅临时键短暂在位）。
- **status bar / 命令面板单引用面**：extension.ts `bridge` 模块变量随 onActiveChange
  指针换向（既有单引用面零重构——状态栏显示恒活动会话状态）。

## §5 当批回补（r45 核验回流：R-96 回归修复 + 盲区补测；TASK-095 续·fresh context，HEAD = 12d1537）

> 来源 = r45 独立核验报告（`docs/verification/report-batchP7-t095.md`，只读参照）：§D-6
> 实证回归 R-96（建议回流）+ §E MUT-6 盲区①（池 dispose 停链零断言）+ §D-7 盲区②
> （池外冷启失败池级断言间接）。本节为回补全留痕（修法/红先双跑/盲区补例/变异自证/
> 门禁复跑/写域清单）。执行预算 60 分钟；零 git 写操作（status/diff 只读自检）；禁 MCP；
> 未读 `.env`（平台零涉及）；`demo/`（并行会话）与核验报告文件零触碰零引用。

### §5.1 R-96 修复（核心件——最小手术）

- **机制**（r45 §D-6 亲证，本批独立复核成立）：`refreshStatusBar`（extension.ts:160-172）
  首句 `const info = bridge!.getModelInfo()` 非空断言；池形态下 `bridge` 模块变量仅经
  `onActiveChange` 赋值——「pi 运行时不可用」（resolvePiRuntime 抛 → runtime=null →
  activateInitial 未达）与「activateInitial 启动失败」（catch 吞错置 startupError）两路径
  下恒 null → activate() 尾部无条件 `refreshStatusBar()`（:169）→ TypeError → 激活
  reject。基线 ae8cc75 同路径 = 优雅降级。
- **修法**（extension.ts 仅 refreshStatusBar 一面，净 +8 行）：函数首增空守卫
  `if (!bridge) { …; return; }`——bridge null 时状态栏置未就绪态
  （`$(comment-discussion) Sdysyhj: 未就绪` + tooltip「pi 运行时不可用或启动失败，详情见
  Output」+ show）后 return，不抛错；守卫后 `getModelInfo()/getRunState()` 改窄化直取
  （去冗余 `!`）。**类型面零扩大**：函数签名 `(): void`、闭包内局部、导出面/其余语句
  零变化（文件内唯一改动块，git diff 亲证单 hunk）。
- **红先义务兑现**（新回归测试 `test/unit/host-extension-activation-batchP7.test.ts`
  前后双跑，输出原样留痕）：
  - **修复前红**（15:43）：`npx vitest run test/unit/host-extension-activation-batchP7.test.ts`
    → 1 failed——`AssertionError: promise rejected "TypeError: Cannot read properties of
    null…" instead of resolving`；`Caused by: TypeError: Cannot read properties of null
    (reading 'getModelInfo') ❯ refreshStatusBar src/extension.ts:161:26 ❯ activate
    src/extension.ts:169:3`——**与 r45 §D-6 探针同签名同行号**（161/169）。
  - **修复后绿**（15:44）：同命令 → 1 passed（activate resolves + 状态栏 text 含
    `Sdysyhj`/`未就绪` + showCalls=1 + `command="sdysyhj.openChat"` 既有命令面保持）。
- **夹具口径**（新测试文件自含，零共享桩面扩改）：`sdysyhj.piPath` 注入不存在路径 →
  resolvePiRuntime 显式路径 exists 失败抛 PiRuntimeError（纯解析失败，零子进程 spawn）；
  vscode-stub 两桩缺口本文件内补齐——`workspace.onDidChangeConfiguration`（extension.ts
  激活期订阅面，stub 未实现）+ `window.createStatusBarItem` 记录器（text/tooltip/show
  计数断言面）；afterAll 兑底（deactivate + subscriptions 逆序回收防 sessionsWatcher
  setInterval 残留）。

### §5.2 盲区补测（两件——报告 §E MUT-6 / §D-7）

| 盲区 | 补例（文件:域） | 断言面 |
|---|---|---|
| ① 池 dispose 停链（MUT-6 探针 0 红实证） | bridgePool.test.ts 新 describe「Issue #200 dispose 停链（r45 §E MUT-6 盲区回补：全池实例停止）」 | `pool.dispose()` 后：池空（size=0 / sessionIds=[] / activeSessionId=null / activeBridge=null）+ **全实例 fake.stopped 全命中（3/3——MUT-6 变异判据）** + 运行中非活动实例 abort 先行（disposeEntry 同路径复用）+ 二次 dispose 幂等 |
| ② 池外冷启失败池级直接行使（§D-7 弱断言强化） | bridgePool.test.ts ② 新增第三例「冷启失败池级直接行使（r45 §D-7 弱断言强化）」 | `pool.switchSession(冷会话)` 且注入 `client.start()` 抛错（fake monkey-patch 既有形态）→ **rejects.toThrow 原样上抛**（池级路径直接行使，非独立构造 failBridge 间接锚定）+ 活动指针不动（activeSessionId 恒等 + activeChanges 零迁移）+ 池不残留失败实例（size 恒等 / has=false / getBridge=null）+ 失败实例零事件流入（agent_start 发射探针 → events 零到达 = registerEntry 未达零 onAny 订阅）+ 原活动实例池内切回照常（失败面零降级）+ 失败实例显式 dispose 回收 |

定向跑：`npx vitest run test/unit/bridgePool.test.ts test/unit/panel-bridgepool.test.ts` →
**20/20 绿**（既有 18 + 新 2；头注同步登记两补例）。

### §5.3 P-10 变异自证（两向；/tmp/sdy-r96-mut/ 备份→变异→定向跑→还原，sha256 前后核证；**零 git stash**）

备份指纹（orig.sums 亲证）：extension.ts `598a2ae9…` / bridgePool.ts `d6750a9b…`——
后者与 r45 报告 §E 记录的交付 sha256 **逐字节一致**（主仓源与核验对象同源亲证）。

| 变异 | 形态 | 定向跑 | 还原核证 |
|---|---|---|---|
| MUT-A（守卫摘除——回流义务向） | extension.ts refreshStatusBar 回退 `bridge!` 形态（空守卫整块摘除） | host-extension-activation-batchP7 → **红×1**（TypeError 同签名——回归测试咬住守卫） | cp 还原 + `sha256sum -c` 两文件「成功」+ 定向复跑 1/1 复绿 |
| MUT-B（MUT-6 同形态——盲区锄验证） | bridgePool.ts dispose() 跳过全实例停链（`void entries;` + 空循环——r45 核验 MUT-6 探针同形态） | bridgePool.test.ts → **红×1**（`expect(f.stopped).toBe(true)` 断言面；r45 探针 0 红 → 现 1 红 = **盲区①已锄**），其余 15 例绿 | cp 还原 + `sha256sum -c` 两文件「成功」+ 三文件定向复跑 21/21 复绿 |

### §5.4 门禁复跑（全量亲跑）

| 门禁 | 命令 | 结果 |
|---|---|---|
| typecheck | `npm run typecheck` | ✅ tsc --noEmit 0 错（rc=0；批前基线同） |
| build | `npm run build` | ✅ esbuild 双段完成（rc=0）；`grep -c "未就绪" dist/extension.js` = **1**（守卫面入 bundle 亲证） |
| unit | `npm run verify:unit` | ✅ **114 文件 / 1584 例全绿**（基线 113/1581 + 净 3 = R-96 回归 1 + 盲区 2；51.5s） |
| integration | `npm run verify:integration` | ✅ **8 文件 48 例**；并行全量 6 轮观测 = 3 绿 + 3 红（红全同例同签名）→ **四判据定性 = 预存 golden flake 非本回补因果**：①同例（红例 = ui-golden-dom golden-timing-interleave「外部修改横幅出现 → 刷新消失 → 零复发」`waitFor 超时：刷新确认 toast`——与 r45 §A-1 及 TASK-092/094 连续批次签名全同，无第二形态）；②顺序全量 `--no-file-parallelism` 48/48 绿；③隔离复跑 ui-golden-dom ×3 = 10/10 ×3 绿；④非因果（`git diff -- test/integration/` = 0 行 + 该 harness 自构造 `new PiBridge`/`new ChatPanel` 单实例形态、**零 import src/extension**——本改动面未被加载 + r45 报告基线 ae8cc75 同命令 3 轮 1 绿 2 红同签名预存实证在案） |

### §5.5 写域清单（收尾 `git status --short` 亲证）

- `src/extension.ts`（M——仅 refreshStatusBar 守卫面单 hunk）；
- `test/unit/bridgePool.test.ts`（M——头注两行登记 + 盲区①②两新例）；
- `test/unit/host-extension-activation-batchP7.test.ts`（A 新建——R-96 回归 1 例）；
- `docs/tasks/TASK-095-batchP7-bridgepool.md`（M——本节）。
- 收尾 `git status --short` = 上述 4 项 + 预存未跟踪 `demo/`（并行会话，零触碰）与
  `docs/verification/report-batchP7-t095.md`（r45 报告，只读参照零触碰）——**零超出**
  （`git stash list` 空；禁 git 写操作全程遵守——P-10 变异用 /tmp 备份 + sha256 核证）。

**实际用时**：约 10 分钟墙钟（15:42–15:52，预算 60 分钟；含红先双跑、两变异轮、四门禁
全量与集成 6+1+3 轮、本节撰写）。
