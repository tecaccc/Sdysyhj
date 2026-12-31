# 独立核验报告 ｜ b4af9bb（#202 webview 多会话视图，TASK-098）｜ 批 P9 r47（fresh context）

> **核验角色**：独立核验 Agent（fresh context——与研发/总调度零共享上下文）。**核验对象**：交付提交 `b4af9bb`（tag `ready-for-verify-r47`，annotated 亲证）；基线 = `cd2836c`（b4af9bb^，`git log` 亲证父提交）。**规格权威** = Issue #202 正文（匿名 REST `curl -s api.github.com/repos/tecaccc/Sdysyhj/issues/202` 亲取，HTTP 200，state=open，标题「[架构A] webview 多会话视图——热切换零等待/侧栏运行态聚合/消息分区缓存（阶段三,依赖 #201）」——四点方案/四验收亲读）；任务单 `docs/tasks/TASK-098-batchP9-sessionview.md` 仅作待核验声明清单（不采信）。
> **执行环境**：`/tmp/sdysyhj-verify-r47/repo`（`git clone --no-hardlinks` 主仓 → `git checkout ready-for-verify-r47`，HEAD=b4af9bb、工作树净态亲证）+ `npm ci --prefer-offline --no-audit --no-fund` rc=0（首跑成功零重试；allow-scripts 1 包 warn 非错）。全部测试/变异在克隆内执行；主仓 `/data/workspace/Sdysyhj` 全程只读（唯一产物 = 本报告）；禁 CPU 压力 worker；禁 MCP；未读 `.env`；未用 git stash（变异 = /tmp 备份 → 变异 → 定向跑 → 还原，sha256 前后核证「成功」×8）。

---

## 总结论：**PASS（无保留放行）**

**判据**：Issue #202 四条验收标准全数独立成立（每条对应测试断言强度亲读 + 变异咬合亲证——MUT-1 红×3/MUT-2 红×5/MUT-3 红×1 与研发自述逐例吻合 + 自创 MUT-7 红×1 证同会话重置语义断言咬合）；五门禁净态全绿（tsc 0 / build ✅ 含 bundle 计数 2/2/2 / unit **118 文件 1606 例** / integration **48 例**[轮 1 出现 1 红恰为预登记 flake 签名——四判据定性负载敏感非代码回归；轮 2 全量 48/48 + 定向 10/10 双绿] / audit 0）；写域对账 = 任务单 §0 枚举 **M×3 + A×3 = 6 文件逐一精确吻合**（numstat 亲证：main.ts +32/−45 净 −13、sessionsMenu +90/−29 净 +61）；泳道边界硬约束全过（`src/`+`webview/styles/`+`webview/render/`+`.gitignore` 提交面 diff = **0 行**）；split-guard 三 pin 重锚归因在位 + 7/7 绿 + 算式 5902 亲算吻合。**红先义务获时光复现亲证**（基线 cd2836c 检出 + 新测试文件 = **恰 5 红/3 绿**，红绿分布与任务单 §2 逐例一致——超出「自述+变异等效佐证」定性线）；**首程 12 红三族回归获等效复现亲证**（摘除 safePartition 即位挂载 = 恰 12 红：error-dual-channel 4 + thinking-end 1 + stream-follow-scroll 7，族别例数与自述逐项吻合）。**本核验未发现实现缺陷**；3 项断言强度观察项（LRU 上限路径/驱逐效果直证/竞速窗守卫——详见尾注）与文字级偏差 2 项如实登记，均不影响结论。

---

## §A 门禁净态（全部亲跑，克隆 b4af9bb 检出态）

| 门禁 | 命令 | 亲跑结果 | 研发自述 | 一致性 |
|---|---|---|---|---|
| typecheck | `npm run typecheck` | ✅ tsc --noEmit 0 错（rc=0） | 0 错 | ✅ |
| build | `npm run build` | ✅ esbuild 完成（rc=0，media/main.js + main.css 双产物 + sourcemap）；**tag 树新鲜构建后** grep 计数：media/main.js `SessionPartition`=**2** / `tryInstantSessionSwap`=**2** / `onSessionActivityChange`=**2** | 同计数（各 2） | ✅ |
| unit | `npm run verify:unit` | ✅ **118 文件 / 1606 例全绿**（rc=0；基线 117/1598 + 新 8 例——增量恰 1 文件 8 例） | 118/1606 | ✅ |
| integration | `npm run verify:integration` | ✅ **8 文件 / 48 例**：轮 1 = 47 绿 + 1 红[见下]；轮 2 = **48/48 全绿**（rc=0）；定向复跑 `ui-golden-dom.test.ts` = **10/10 绿**（rc=0） | 轮 1 = 47+1 红[同签名] / 轮 2 = 48/48 / 定向 10/10 | ✅ |
| audit | `npm audit --no-fund` | ✅ found 0 vulnerabilities（rc=0） | 同 | ✅ |

**轮 1 唯一红 = flake 四判据定性（负载敏感非代码回归）**：红例 = `ui-golden-dom.test.ts > golden-timing-interleave > 外部修改横幅出现 → 刷新消失 → 零复发`——`waitFor 超时：刷新确认 toast`（test:105/823，窗宽 6218ms）——与派发令预登记签名**逐字同签名**（「ui-golden-dom golden-timing-interleave『外部修改横幅 toast waitFor 超时』」）。四判据：① 同例（同文件同用例同超时形态）✓；② 顺序全量复跑绿（轮 2 = 48/48，同代码同负载窗）✓；③ 隔离复跑绿（定向 10/10）✓；④ 零因果 diff 亲证——本批改动面 = webview 消息分区/侧栏聚合域（main.ts 三函数迁出 + 守卫接线；sessionView/sessionsMenu），红例失败模式 = 宿主 watcher→toast 时序 waitFor 超时，无代码路径交集，且确定性因果缺陷不会在复跑翻绿 ✓。**定性：负载敏感非代码回归（P-23 ① 口径——单窗负载红不判 FAIL）**。

## §B diff 写域对账（`git diff cd2836c..b4af9bb --stat`：6 文件，941+/77−）

实际改动（name-status + numstat 亲证）：**M×3** = `webview/main.ts`（+32/−45，**净 −13**——2999→2986）/ `webview/main/sessionsMenu.ts`（+90/−29，**净 +61**——326→387）/ `test/unit/webview-split-guard.test.ts`（+3/−3，三 pin 重锚）；**A×3** = `webview/main/sessionView.ts`（309 行）/ `test/unit/session-view-batchP9.test.ts`（344 行，8 例）/ `docs/tasks/TASK-098-batchP9-sessionview.md`（163 行）。

与任务单 §0 实际触碰清单逐一对照：**6/6 精确吻合，无超出无缺失**。零触碰面亲证：`git diff cd2836c..b4af9bb -- src/ webview/styles/ webview/render/ .gitignore` = **0 行**（宿主 src/ 零触碰承接声明成立——session_activity 数据面 P8 已就绪零配合面需求；styles/render 泳道 #204~#207 零交集；主仓现时 `.gitignore` M 态 = 并行外部会话在写（提交面零改动亲证），与交付无关）。

## §C 实现本体走查一：sessionView.ts 全文亲读（309 行，file:line = b4af9bb 检出态）

| # | 域（Issue 正文四点） | 代码事实（file:line） | 核验结论 |
|---|---|---|---|
| ① | tryInstantSessionSwap（:209-218） | 池热判据 = `activityFrame !== null && activityFrame.has(sessionId)`（:213）∧ 分区缓存命中 `partitions.get`（:211-212）；命中 → `provisionalFrom/To` 置位（:214-215）+ `swapDisplayTo(target)`（:216）——**换显在点击同步任务内完成**（sessionsMenu 调用点同步返回 true 即已换显，零宿主回程等待零 RPC）；自点/未命中/非帧成员 → false（:210/212/213——冷路径零介入） | ✅ |
| ② | attachSessionPartition（:176-200） | session_reset 权威三态：当前显示=目标且 `provisionalTo === sessionId` → 关窗返 true（乐观确认零清场，:178-186）；缓存命中 → `swapDisplayTo(existing)` 返 true（即时交换，:190-194）；无分区 → 冷建 + 上限 + 换显返 false（main 侧 clearMessages 幂等 + history 权威重建，:195-199） | ✅ |
| ③ | SessionPartition（:30-35）+ 缓存/LRU | DOM root + 双视图册（messageViews/streamingViews）；`partitions` Map 迭代序 = LRU（:59，访问即重排 `lruTouch` :141-144）；`swapDisplayTo`（:156-165）= 旧显示 `removeChild` **摘挂不销毁**（:157-159——子树与册驻留内存）+ 目标即位 + 边界钩子 + 滚底；`MAX_SESSION_PARTITIONS = 3`（:24）与池 `src/bridge/bridgePool.ts:18 MAX_ACTIVE_BRIDGES = 3` 同值同源；`enforcePartitionCap`（:147-153，显示分区免淘汰 :150）；驱逐退出 = activity 帧成员消失（applySessionActivity :272-274——非显示且非帧成员即 delete） | ✅ |
| ③ | shouldSkipHistoryReload（:235-247） | 零重载判据 = 归因会话=显示会话（:238，sessionId 缺省归活动）∧ 无在途流式视图（:239 streamingViews.size）∧ 分区 id 序列与权威 history **逐位相等**（:240-245，长度 + 逐位 id 比对） | ✅ |
| ④ | dropNonDisplayedSessionFrame（:303-308） | session_reset 恒放行（:304）；携路由字段且 ≠ 显示会话 ∧ 冻结分区在册 → 丢弃（:305-308——在途帧不落入新显示分区，冻结于最后一帧）；**未知会话帧照旧渲染**（frozen undefined → false，:306-307——启动窗/池活动会话未收 reset 零回归） | ✅ |
| 迁移面 | safePartition（:79-86）+ 三函数体 | 惰性建哨兵分区 `BOOT_PARTITION_ID`（:27）**建区即 `messagesEl.appendChild` 即位挂载**（:83——首帧 session_reset 前宿主帧照旧渲染，即 §H 12 红修复点）；appendMessageView/clearMessages/loadHistory（:89-113）语义与基线逐行对读零漂移（依赖经 host 钩子注入 :44-54；#143 清泵 + #180 标记撤销经 onSessionBoundary 承接，main.ts:2982-2986 装载期绑定） | ✅ |
| 数据面 | applySessionActivity（:268-277） | 全量替换快照（:269）+ 防御性二次去重（frameEquals :251-261）+ 驱逐同步（:272-274）+ 监听触发（:276）；`getSessionActivity`/`onSessionActivityChange`（:280-287——sessionsMenu 联动注册面，main.ts 零接线） | ✅ |

**main.ts 接线面（diff 亲读）**：import 块（:83-86）+ messagesEl/双视图册/三函数体出账（基线 :108-109/:242-243/:658-686）+ dispatchRenderAction 七站点 `activeStreamingViews()/activeMessageViews()` 改接（:2612-2648）+ shell 输出卡 `activePartitionRoot()`（:512）+ handleHostMessage 顶守卫 `dropNonDisplayedSessionFrame`（:2669）+ session_reset `attachSessionPartition` 门（:2700）+ history_loaded `shouldSkipHistoryReload` 门（:2719-2720）+ error `revertProvisionalSwap`（:2803）+ session_activity `applySessionActivity`（:2951-2954）+ `bindSessionView` 装载期注入（:2982-2986）——**六消费点全数在位，调用名零变化经 import 消费**（迁出静默丢失由 tsc 编译红咬住——补偿面成立）。

## §D 实现本体走查二：sessionsMenu.ts（387 行，diff 亲读）

- **session_activity 消费面（验收②）**：`backgroundRunningIds()`（:87-95，帧成员运行态且非活动）+ `isRunningState()`（:99-101，starting/streaming）+ `orderedSessions()` 聚合序扩容（:59-82——活动运行首位→后台运行→其余平铺；无运行实例原序零变化）+ `buildSessionRow` 后台运行点/活计数/「运行中 · N 条消息」次行（:183-186/:194-199/:225-232——快照陈旧值→帧活值覆写）+ `updateSessionsBadge` 运行计数聚合（:106-124，aria「N 运行中」）+ `renderSessionRows` 运行组聚合扩容（:242-285）+ activity 监听注册 `onSessionActivityChange(renderSessions)`（:387——快照帧/运行态帧两触发面共源幂等重建，main.ts 零接线）。**「步骤标记」承载定夺留痕**（任务单 §1②：运行态+活计数——session_activity 载荷仅 state/messageCount，Pendant 同感口径自洽）。
- **点击点乐观交换门（验收①消费面）**：`selectSessionRow`（:138-165）——`tryInstantSessionSwap(item.id)` 命中 → 换显 + `sessionNameEl.textContent = item.title` 头部名即时随切 + **零 #165 占位**（:152-156）；未命中 → `beginSwitchSessionFeedback` 既有冷路径（:157-159）；`switch_session` 指针换向照发（:161——显示不等回程）。
- **零新 CSS 亲证**：`.session-dot-running` 脉冲类族在基线 cd2836c styles.css 已存在（grep count = 2）且交付 styles diff = 0——复用主张成立（行号引用偏差见尾注）。

**验收断言强度（test/unit/session-view-batchP9.test.ts 8 例亲读——防「有测试但不断言要害」）**：
1. **热会话切换即时**（① 例 :161-196）：`performance.now()` 增量 **<50ms 字面断言**（:185）+ `expectSameNodes` **节点同一性零重载**（:187——DOM 已变才投递权威帧的等效判据）+ `sent` 探针 switch_session 照发（:191）+ 占位条不可见（:192）+ 权威回程同内容仍同一性（:194-195）——**变异咬合：MUT-1 红/MUT-3 红**；
2. **侧栏运行态**（②×2 例 :202-240）：运行点类断言 + 活计数（快照 1→活值 5）+ 置顶组序 + badge aria + **完成收敛**（idle 帧→退灯/行序复原/计数收敛 :223-239）——**MUT-2 红×2**；
3. **切回缓存零重载**（③×2 例 :246-293）：冻结半幅在位（:267）+ 演进漂移→权威重建兑底（:271-272「A-完成稿」覆盖「A-流式中」）+ 驱逐退出→冷路径（:276-293）——**MUT-1 红**；
4. **单会话全回归**（验收④ 2 例 :323-343 + 全量 118/1606 全绿）：冷路径既有行为 + 同会话重置**清场重建节点非同一性断言**（:342 `after[0]).not.toBe(before[0])`）——**MUT-7（自创）红×1 咬合**。
「无 RPC」断言口径：webview 面 = 零宿主回程等待（节点同一性 + 占位条 + sent 探针三等效判据）；宿主面 = 池内切换零 RPC 留痕在位（chatPanel.ts:529-547 routeSwitchSession「池内会话切换零 RPC」——P8 域本批零触碰，承接面成立）。

## §E split-guard 红线与算式（过）

`wc -l webview/main.ts` = **2986**（亲数；基线 2999 亲数——**净 −13，红线 ≤0 达成，余量 14**）；`npx vitest run test/unit/webview-split-guard.test.ts` = **7/7 绿**。三 pin 重锚归因亲读（`git diff cd2836c..b4af9bb -- test/unit/webview-split-guard.test.ts` = +3/−3）：`MAIN_TS_LINES` 2999→2986 / `SESSIONS_MENU_LINES` 326→387 / `EXPECTED_SPLIT_TOTAL_LINES` 5854→5902——各注记批 P9 段头归因在位（出账 25 行三函数体 + 视图册 2 + messagesEl 锚 2；入账 import/接线/bind 注入；「新功能域非纯搬迁不入守恒算式——providerIconView #128/sessionRoute #201 先例口径，定夺留痕任务单 §1」）。**算式亲算**：2986+670+387+903+370+517+69 = **5902** ✓（七文件实测行数逐一 wc -l 吻合）。守卫①（<3000）绿；守卫②（七文件之和 = pin）绿；守卫③域单驻锚零触碰（本批迁出面无既有锚——sessionView 为新模块）。sessionView 309 行不入算式口径核合理性：迁入面 25 行（+册 2 +锚 2 出账）远小于主体新增（分区/缓存/LRU/activity/乐观交换/帧守卫 284 行）——与 sessionRoute #201（47 行中 44 新增）同构，先例口径自洽；迁出 25 行不受守恒守卫②保护由 **tsc 编译（调用名 import 断链即红）+ session-view 8 例渲染回归 + 12 例既有消费面（MUT-8 等效复现咬合，§H）** 补偿——补偿面实证在位。

## §F 阶段/泳道边界（全过）

1. **#204~#207 泳道域零触碰**：`git diff cd2836c..b4af9bb -- webview/styles/ webview/render/` = **0 行**（输入卡/发送钮/滚动条样式域零涉——styles 全域零改动）；分区 DOM 经 `.content-col` 纯块级承载（createPartition root 无 flex/gap 依赖，:134-138）——布局零漂移主张代码面成立。
2. **宿主 src/ 零触碰**：`git diff cd2836c..b4af9bb -- src/` = **0 行**（承接面消费声明成立——session_activity 聚合快照 + 63 处路由字段 P8 已就绪，本批纯 webview 消费面）。
3. **并行会话监视**：主仓现时 `git status --short` = 仅 ` M .gitignore`（预存登记吻合——提交面零改动，与交付无关）。

## §G 变异自证（P-10——全部克隆内做：/tmp 备份 → 变异 → 定向跑 → 还原，sha256 前后核证「成功」×8 + 终局 8/8 复绿 + `git status --porcelain` = 0）

基线：定向 `npx vitest run test/unit/session-view-batchP9.test.ts` = **8/8 绿**；备份 sha256 = sessionView.ts `bb9e2353200d0ff4…`（全轮共指同一原件）。

| # | 变异形态（sessionView.ts） | 定向跑结果 | 复现研发自述 |
|---|---|---|---|
| MUT-1 | `tryInstantSessionSwap` 首行 `return false`（点击乐观交换摘除） | **红×3**：①「池热分区命中」+ ③「后台演进会话切回」+ ④「乐观窗错误兜底」级联 | ✅ 红×3（红例逐例对位：任务单「①+③+④级联」） |
| MUT-2 | `applySessionActivity` 首行 `return`（activity 帧零消费） | **红×5**：① + ②「池内各实例运行态」+ ②「完成收敛」+ ③「后台演进」+ ④「兜底」 | ✅ 红×5（「②×2 + ①③④级联」逐例对位） |
| MUT-3 | `shouldSkipHistoryReload` 首行 `return false`（零重载判据摘除） | **红×1**：①（权威回程节点同一性断言精确击中） | ✅ 红×1 |
| MUT-4（**自创**） | 恒不驱逐（activity 驱逐循环短路 `false`） | **8/8 绿——未咬合**（观察项①，见尾注） | 自创 |
| MUT-5（**自创**） | 缓存无上限（MAX_SESSION_PARTITIONS 3→999） | **8/8 绿——未咬合**（观察项①） | 自创 |
| MUT-6（**自创**） | 冻结守卫摘除（dropNonDisplayedSessionFrame 恒 false）；追加**全量 unit 复跑** | 定向 8/8 绿 + **全量 118 文件 1606 例仍全绿——套件级零咬合**（观察项②） | 自创 |
| MUT-7（**自创**） | 乐观确认放宽（attachSessionPartition 同会话恒返 true——同会话重置误复用缓存） | **红×1**：「同会话权威重置」节点非同一性断言击中（验收④回归守卫咬合证） | 自创 |
| MUT-8（**自创**） | safePartition 即位挂载摘除（哨兵分区不挂载——复现研发首程中间态）；**全量 unit 复跑** | **红×12**：error-dual-channel 4 + thinking-end-batchP4 1 + stream-follow-scroll 7——**族别例数与任务单 §2 自述逐项吻合**（§H） | 自创（等效复现） |

三研发变异全复现（红例数 3/5/1 与自述一致，红例名逐例对位）；自创四向：MUT-7 证同会话重置语义断言咬合、MUT-8 证 12 红回归机制与修复必要性、MUT-4/5/6 证三处断言强度缺口（如实登记非缺陷——见尾注观察项）。每轮还原后 `sha256sum -c`「成功」；终态 8/8 复绿 + 克隆 `git status --porcelain` = 0（零仓库污染）。

## §H 红先证据核验与既有消费面回归（双等效复现亲证——超出「自述+变异佐证」定性线）

1. **红先 5 红/3 绿——时光复现亲证**：测试挂载口径 = 真实 ChatPanel 模板 + jsdom + `import("../../webview/main")`（仅消费 main 入口，不直接 import sessionView）——故可在**基线检出态独立复现**：`git clone` → `git checkout cd2836c`（node_modules 同依赖集 symlink——package.json/lock 两提交零 diff 亲证）+ 拷入新测试文件 → `npx vitest run` = **恰 5 红/3 绿**：红 = ①「池热分区命中」（节点同一性）+ ②×2（运行态/收敛）+ ③「后台演进切回」+ ④「乐观窗兜底」；绿 = ③「驱逐退出帧」+ 验收④×2（冷路径/同会话重置）——**与任务单 §2 宣称的红绿分布逐例一致**。红例输出同型（① 例 `AssertionError: 第 0 条消息节点应同一实例（零重载）` 族）。定性：红先判据在实现前状态可机械复现——**等效复现亲证**（时序本身单提交形态不可独立证明，留痕完整性成立）。
2. **首程 12 红三族——等效复现亲证（MUT-8）**：任务单 §2 宣称「首程全量 unit 曾红 12 例[error-dual-channel 4 + stream-follow-scroll 7 + thinking-end 1]→ safePartition 惰性建哨兵分区未即位挂载 → 修复（建区即 appendChild）后 12 例复绿」。本核验在交付态摘除该挂载行（MUT-8）→ 全量 unit = **恰 12 红**（error-dual-channel 4 + thinking-end-batchP4 1 + stream-follow-scroll 7——族别与例数逐项吻合；session-view 8 例保持绿[其断言窗均在 session_reset 后，机制自洽]）→ 还原后 118/1606 全绿。**修复代码在位亲读**（sessionView.ts:79-86 `messagesEl.appendChild(displayed.root)` 即位挂载注记）+ 机制等效复现 + 全量复绿佐证——自述闭环三面实证。
3. **单会话全回归（验收④）**：全量 unit 118 文件 1606 例全绿（含全部既有单会话例族）+ integration 48 例全绿 + 新增 2 例专属回归（冷路径/同会话重置）+ MUT-7 咬合——四重证据成立。

## §I 交付物完备性（过）

- **FR 追溯**：任务单 §1 = Issue 正文四点 → 落点（文件:域）→ 修向与定夺留痕全表在案（①即时交换三函数+点击门/②侧栏聚合七函数/③分区缓存 LRU/④冻结+兜底），落点实体全部亲证存在（§C/§D）✓。
- **自测输出在案**：任务单 §3 门禁表（tsc 0 / build / 118 文件 1606 例 / 48 例 + flake 四判据定性）+ §2 红先 5 红 + 变异三向 3/5/1——**与我独立亲跑全数一致**（本核验轮 1 同签名红恰出现——频次一致性成立）✓。
- **tag**：`git cat-file tag ready-for-verify-r47`（主仓 + 克隆双证）= annotated（tagger 总调度 Agent，1798710099 +0800）→ **object b4af9bb7ca0f25582ee749e00a3a7c72f1dcd557 / type commit** ✓；tag 消息自述（四门禁 1606/48/tsc 0/build；bundle 三计数各 2；main.ts 净 −13(2986)；变异三向红 3/5/1；红先 5 红；#204~#207 泳道零交集；src/ 零触碰）**与我复跑全数一致** ✓。

---

## 尾注（发现/偏差/待定性——如实全列）

**发现汇总**：**无实现缺陷发现**（未发现验收标准域或真实用户路径缺陷；四验收断言强度变异咬合全过）。

**文字级偏差（不影响结论判断）**：
1. 任务单 §0/§1 引用「.session-dot-running 脉冲类族[styles.css **:206-214**]」——实际类位于 **styles.css:2596-2602**（:206-214 实为 token 映射层）；类存在 + 零新 CSS 主张本身成立（基线 grep 亲证 + styles diff = 0），仅行号引用失准；
2. split-guard `EXPECTED_SPLIT_TOTAL_LINES` 注记「迁入三函数体 25 行/**主体新增 283 行**」与任务单 §1「主体新增 **284** 行」不一致（25+284=309 与模块实测吻合——注记侧 283 为算术笔误）。

**观察项（非缺陷，断言强度缺口——如实记，供后续承接）**：
1. **LRU 上限与驱逐效果无直证**：MUT-4（恒不驱逐）/MUT-5（缓存无上限）均 8/8 绿——「驱逐退出帧」例断言的是冷路径下游行为（乐观门因帧成员缺失先失败，与分区存留态不可区分），LRU cap 路径无 >3 分区轮转用例——正文③「LRU 与池同步」的数据面同步效果未被直接断言（行为面下游已覆盖）；
2. **竞速窗守卫零咬合（套件级）**：MUT-6（dropNonDisplayedSessionFrame 摘除）定向 + **全量 118/1606 均绿**——④ 的冻结自然面（摘挂驻留）+ 后台运行点 + 收敛均有断言咬合，但「在途旧会话帧丢弃」分支（点击乐观窗毫秒竞速窗）无任何用例投递该形态帧——任务单 §4 已登记乐观窗残余边缘同域，建议后续补一例（热切换后投递携 sessionId 的 text_delta 断言不落入新显示分区）。
   两项均为硬化路径断言缺口，不触及四验收标准的已断言面（验收①②③④均有红变异咬合）。
3. （正面观察）任务单 §4 承接面清单（动作路由非活动消费面/分区滚动位持久化/同会话内容改写指纹加强）与代码实况对读一致——零预埋零越域，口径诚实。

**待定性**：红先时序与首程 12 红时序（§G/§H——单提交交付形态下历史时序不可独立取证；本核验以**基线时光复现 5 红/3 绿** + **MUT-8 等效复现 12 红三族**双等效复现补强至「等效复现亲证」级——强于既有「自述+变异佐证」口径，时序本身仍留待定性）。

**结论重申**：**PASS（无保留放行）**。Issue #202 架构 A 阶段三 webview 多会话视图交付实质成立：四验收（①<50ms 即时换显节点同一性 + ②侧栏运行态/收敛 + ③切回零重载/演进重建 + ④单会话全回归）+ 五门禁（含 bundle 2/2/2）+ 泳道边界（#204~#207 零交集 / src/ 零触碰）+ split-guard 三 pin 重锚算式吻合 + 变异八向（3/5/1 复现 + 自创红×2 + 缺口向×3 如实登记）+ 红先/12 红双等效复现；无实现缺陷，文字级偏差 2 项 + 断言强度观察项 2 项 + 时序待定性 1 项不影响结论。#202 收官件验收通过，架构 A 三连（阶段一池形态 #200 → 阶段二协议路由 #201 → 阶段三多会话视图 #202）全链闭环留痕在案。

**实际用时**：约 40 分钟墙钟（预算 60 分钟；含 npm ci、五门禁 + 集成 2 轮 + 定向复跑、双克隆红先时光复现、sessionView/sessionsMenu/main diff 全文亲读、变异八轮、报告撰写）。
