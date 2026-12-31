# 独立核验报告 ｜ 01d3deb（#201 协议路由层，TASK-096）｜ 批 P8 r46（fresh context）

> **核验角色**：独立核验 Agent（fresh context——与研发/总调度零共享上下文）。**核验对象**：交付提交 `01d3deb`（tag `ready-for-verify-r46`，annotated 亲证）；基线 = `9168726`（01d3deb^，`git log` 亲证父提交）。**规格权威** = Issue #201 正文（匿名 REST `curl -s api.github.com/repos/tecaccc/Sdysyhj/issues/201` 亲取，HTTP 200，state=open，标题「[架构A] 协议路由层——全量消息 sessionId 路由 + 非活动会话事件聚合（阶段二,依赖 #200）」——四点方案/四验收亲读）；任务单 `docs/tasks/TASK-096-batchP8-protocolrouting.md` 仅作待核验声明清单（不采信）。
> **执行环境**：`/tmp/sdysyhj-verify-r46/repo`（`git clone --no-hardlinks` 主仓 → `git checkout ready-for-verify-r46`，HEAD=01d3deb、工作树净态亲证）+ `npm ci --prefer-offline --no-audit --no-fund` rc=0（首跑成功零重试；allow-scripts 2 包 warn 非错）。全部测试/变异在克隆内执行；主仓 `/data/workspace/Sdysyhj` 全程只读（唯一产物 = 本报告）；禁 CPU 压力 worker；禁 MCP；未读 `.env`；未用 git stash（变异 = /tmp 备份 → 变异 → 定向跑 → 还原，sha256 前后核证）。

---

## 总结论：**PASS（无保留放行）**

**判据**：Issue #201 四条验收标准全数独立成立（每条对应测试断言强度逐帧/逐动作亲读核验 + 研发三变异全复现[红例数与红输出文本逐字一致] + 自创一变异红）；五门禁净态全绿（tsc 0 / build ✅ 含 bundle 计数 / unit 117 文件 1598 例 / integration 48 例两轮全绿本环境未观测 flake / audit 0）；写域对账 = 任务单 §0 枚举集合**逐一精确吻合**（实际 10 M + 5 A = 15 文件，无超出无缺失——「11 M + 5 A = 16」为计数笔误，尾注登记）；阶段边界硬约束全过（#202 零预埋 / 池域四文件 diff = 0 / webview 对 session_activity 零消费亲证）；split-guard 2999 净零 + 7/7 绿 + pin 零重锚亲证。**本核验未发现实现缺陷**（与 r45 的 R-96 情形不同）；文字级偏差 4 项 + 观察项 2 项 + 待定性 1 项（红先时序——自述 + 变异等效佐证定性）见尾注，均不影响结论。

---

## §A 门禁净态（全部亲跑，克隆 01d3deb 检出态）

| 门禁 | 命令 | 亲跑结果 | 研发自述 | 一致性 |
|---|---|---|---|---|
| typecheck | `npm run typecheck` | ✅ tsc --noEmit 0 错（rc=0） | 0 错 | ✅ |
| build | `npm run build` | ✅ esbuild 完成（rc=0，含 media 双产物）；**tag 树新鲜构建后** grep 计数：dist/extension.js `sessionId`=**51** / `session_activity`=**2** / `resolveActionBridge\|requireRoutedBridge`=**11** / `pushBackgroundActivitySnapshot`=**5**；media/main.js `setRoutedSessionId`=**2** / `bindSessionRoute`=**2** / `sessionRoute`=**1** | 同计数（51/2/11/5 + media 面） | ✅ |
| unit | `npm run verify:unit` | ✅ **117 文件 / 1598 例全绿**（65.09s，rc=0） | 117/1598 | ✅ |
| integration | `npm run verify:integration` | ✅ **8 文件 / 48 例**：全量 **2 轮均全绿**（rc=0 ×2） | 48 例 | ✅ |
| audit | `npm audit --no-fund` | ✅ found 0 vulnerabilities（rc=0） | 同 | ✅ |

**dist 计数方法学（r45 留痕承接）**：计数以 tag 检出树显式 `npm run build` 新鲜构建后为准（先于集成套件运行——集成会当场重建 dist）。本核验两轮集成均绿，未出现已知 flake 签名（ui-golden-dom golden-timing-interleave「外部修改横幅 toast waitFor 超时」），故四判据定性程序未触发；本环境零红观测如实记录（研发自述 3 红/6 轮——环境负载敏感型，与本核验零冲突）。

## §B diff 写域对账（`git diff 9168726..01d3deb --stat`：15 文件，1313+/83−）

实际改动（name-status 亲证）：**M×10** = src/panel/chatPanel.ts（+108）/ src/panel/messages.ts（+348）/ webview/main.ts（+4/−4）/ test/unit/composer-batch-a.test.ts / uiaudit-batchI.test.ts / host-routing-batch-b.test.ts / header-convergence.test.ts / header-status-display.test.ts / model-rich-row.test.ts / session-header-dropdown.test.ts（改锚 7 文件）；**A×5** = docs/tasks/TASK-096-batchP8-protocolrouting.md（221 行）/ webview/main/sessionRoute.ts（47 行）/ test/unit/panel-routing-batchP8.test.ts（414 行）/ test/unit/protocol-members-batchP8.test.ts（69 行）/ test/unit/webview-route-batchP8.test.ts（139 行）。

与任务单 §0 枚举清单逐一对照：**15/15 精确吻合，无超出无缺失**。零触碰面亲证：`git diff 9168726..01d3deb -- src/bridge/bridgePool.ts src/bridge/protocol.ts src/panel/hostActions.ts src/extension.ts` = **0 行**（写域承接声明「实际零触碰」三面全过）；`git diff -- .gitignore demo/` = **0 行**（非本批产物零触碰——主仓现时 `.gitignore` M 态 = 并行外部会话在写，与交付无关）。

## §C 协议形态独立走查（python 亲数 + 源码亲读）

- **成员计数（python 正则亲数，独立于任务单脚本）**：HostToWebview = **34 成员**（kind 全列逐项与任务单 §0 声明清单一致：config…prompt_suggestion，含 `session_activity`）；WebviewToHost = **30 成员**（kind 全列一致，零新成员）；`sessionId?: string` 声明总数 = **63**（Host span 33 + Webview span 30——独立计数法互证）；`session_reset` 必填原文 = `| { kind: "session_reset"; sessionId: string; name: string }`（路由+载荷同字段同义，**不重复声明可选字段**——33 = 34 − 1 特例口径成立）。
- **session_activity 新成员结构**（messages.ts:391-414 亲读）：全量替换帧形态——`sessions: Array<{ sessionId: string; state: RunState; messageCount: number }>`（池内全部非活动会话逐条聚合态；形态三选一定夺留痕注释在位）。
- **成员形态演进语义零变化**：基线单行成员（如 `| { kind: "toast"; text: string }`，9168726:237）→ 交付多行形态（`kind: "toast"; sessionId?: string; text: string;`，:329-332）——载荷字段原样保持，仅插入可选路由字段。
- **改锚面语义核验（全部站点亲读，超 ≥3 站点要求）**：composer-batch-a 4 站点 + uiaudit-batchI 1 站点 `toEqual` → `toMatchObject`（vitest 数组语义 = 等长 + 逐元素子集匹配——kind/text/mode 字段仍逐项精确断言，仅容 sessionId 附着，数组长度语义保持 ✓）；源码锚正则化 8 站点（header-convergence 1 + header-status-display 2 + host-routing-batch-b 1[另 + requireRoutedBridge 归一锚 1] + model-rich-row 1[另 + 成员计数 33→34 授权扩容锚] + session-header-dropdown 3）——正则 `/kind: "x";\s+sessionId\?: string;/` 仅容空白形态变化，锚定语义同面。
- **protocol-members-batchP8.test.ts 断言强度**（5 例亲读）：字面 pin 34/30/63（P-18 纪律——源锚正则独立提取不 import 被测类型）+ 形态锚（`not.toMatch(/export type … &/)` + `not.toContain("message: HostToWebview")`——非交叉/非包层结构性锚）+ session_activity 结构锚。计数漂移即红。

## §D 路由实现本体走查（file:line = 01d3deb 检出态实测）

| 域 | 代码事实（file:line） | 核验结论 |
|---|---|---|
| 动作路由解析单源 | `resolveActionBridge(sessionId)`（chatPanel.ts:422-430）：非池/缺省 → activeBridge（向下兼容④）；池内命中 `pool.getBridge(sessionId)` → 该实例（**含非活动**——验收②）；未命中 → `logger.info` 留痕 + 活动实例回退（不静默丢动作） | ✅ |
| 路由版守卫 | `requireRoutedBridge`（:432-444，null → 既有可行动错误卡同文）；`requireBridge()` 归 `requireRoutedBridge(undefined)`（:409-412——旧调用面行为零变化） | ✅ |
| 事件转发按源分派 | `onPoolBridgeEvent`（:456-466）：active=true → `post(event.kind === "session_reset" ? event : { ...event, sessionId })`（**session_reset 自带权威 sessionId 不覆写**；路由字段值 = `pool.activeSessionId` 零二次传递——extension.ts:104 透传签名维持 `(event, source.active)` 二参，装配面零改动亲证）；active=false → `pushBackgroundActivitySnapshot()` 零消息帧转发（两会话事件流互不串扰兑底） | ✅ |
| 非活动聚合 | `pushBackgroundActivitySnapshot`（:484-503）：池内**内存权威读**（`getRunState()`/`getUiMessages()`——零 RPC）逐非活动会话组帧；帧指纹 `JSON.stringify(sessions)` 与 `lastActivityFrameFingerprint`（:472）比对——零变化零推送（去重）；触发面 = 非活动事件流入（onPoolBridgeEvent :460）+ routeSwitchSession（:541）/ newSessionWithDefaultModel rekeyActive（:1133）指针迁移点 | ✅ |
| 五动作 case 路由 | prompt（:678）/ abort（:698）/ set_model（:788）/ refresh_session（:857）/ request_compact（:874）全数 `requireRoutedBridge(msg.sessionId)`——与 webview ROUTED_ACTION_KINDS 五者一一对应 | ✅ |
| webview 构造面 | sessionRoute.ts：`ROUTED_ACTION_KINDS`（:24-30，恰五动作族）/ `bindSessionRoute(vscode)` 注入句柄（:33-35——main.ts:98 装载期注入，零二次 acquireVsCodeApi）/ `post`（:44-47：动作族且已知会话 → 附 sessionId，其余原样派发）/ `setRoutedSessionId`（:38-40——main.ts:2726 session_reset case 承接，单值不持分区）/ `routedSessionId` 单值（:21） | ✅ |
| 池访问器预埋面 | `activeSessionId`/`sessionIds`/`getBridge`（bridgePool.ts:69/79/89）在基线 9168726 同行号在位（TASK-095 只读预埋面即本批消费点——池域零扩容声明成立） | ✅ |
| main.ts 消费链保持 | `export { post }`（main.ts:84）——modelMenu/sessionsMenu/settingsScreen/usageMeter 四模块 `from "../main"` import post 消费链零断（compactTokenCount 批 N 同构再导出先例） | ✅ |

## §E split-guard 红线（过）

`wc -l webview/main.ts` = **2999**（亲数——2999 → 2999 净零：出账 = post 函数体 3 行 + 邻位空行 1 行，入账 = import/bindSessionRoute 调用/再导出/setRoutedSessionId 接线 4 行，numstat +4/−4）；`npx vitest run test/unit/webview-split-guard.test.ts` = **7/7 绿**；**pin 零重锚亲证**：`git diff 9168726..01d3deb -- test/unit/webview-split-guard.test.ts` = **0 行**，`MAIN_TS_LINES = 2999`（:51）字面未动（最后重锚注记 = 批 P6，零 P8 新注记）——阈值守卫①（<3000）与守恒守卫②（七文件之和 = EXPECTED_SPLIT_TOTAL_LINES）均原样绿，**双零重锚成立**。sessionRoute.ts 新模块不入守恒算式 = providerIconView/fileIcons 先例口径（新模块非纯域搬迁——47 行中 44 行为新增路由构造面，迁出 post 体 3 行；观察项见尾注）。

## §F 阶段边界硬约束（全过）

1. **#202 域零预埋**：webview 对 `session_activity` **零消费**亲证——`grep -c session_activity webview/main.ts` = **0**；handleHostMessage default 分支 = `default: break;`（main.ts:2973-2974，静默忽略）；webview 全域 grep「消息分区/视图交换/分区缓存/侧栏渲染」零命中（sessionRoute.ts 模块头职责边界声明在位——只持单值 routedSessionId 不持分区，4 处引用全在 sessionRoute.ts 单文件内）；webview-route ③ 例到达零消费零崩溃亲读。
2. **池域零触碰**：`git diff 9168726..01d3deb -- src/bridge/bridgePool.ts` = **0 行**（§B 四文件 diff=0 之内）。
3. **extension.ts/hostActions.ts 零触碰**：同上 diff = **0 行**——写域承接声明「实际零触碰」三面（protocol.ts/bridgePool.ts/hostActions.ts+extension.ts）全数亲证。

## §G 变异自证（P-10——全部克隆内做：/tmp/sdysyhj-verify-r46/mut/ 备份 → 变异 → 定向跑 → 还原 → sha256 前后核证）

基线：定向 `npx vitest run test/unit/panel-routing-batchP8.test.ts` = **6/6 绿**；备份 sha256 = chatPanel.ts `36a0f4686d99880f…`（**与任务单自述备份指纹 `36a0f468…` 逐字节一致**）；每轮还原后 `sha256sum -c`「成功」×4 + 终局三新文件 14/14 复绿 + `git status --porcelain` = 0 + `git stash list` = 0。

| # | 变异形态 | 定向跑红例 | 复现研发自述 |
|---|---|---|---|
| MUT-1 | 路由字段摘除：活动帧转发回退原样直发（`{...event, …}` 展开 → `this.post(event)`） | **红×1**：`AssertionError: 消息帧 user_message 应携路由字段 sess-a: expected undefined to be 'sess-a'` | ✅ 红×1 + 红输出**逐字一致** |
| MUT-2 | 非活动聚合静默：pushBackgroundActivitySnapshot 首行 `return` | **红×2**：`非活动事件到达即聚合帧: expected undefined to be truthy` + `expected 0 to be greater than 0` | ✅ 红×2 + 红输出**逐字一致** |
| MUT-3 | 动作路由错向：resolveActionBridge 恒返活动实例（sessionId 恒忽略） | **红×1**：`AssertionError: expected [] to deeply equal [ '发给非活动会话 B 的消息' ]`（④ 回退例同步绿——回退向与变异向同向，非判据面） | ✅ 红×1 + 红输出**逐字一致** |
| MUT-4（**自创**） | 聚合帧指纹去重失效（恒推送——指纹比对短路 `false &&`） | **红×1**：`expected 4 to be 2`（③-2 带宽纪律去重断言击中——帧数增长被咬住） | 自创（去重机制测试锚在位有效） |

三研发变异全复现（红例数 1/2/1 与自述一致，红输出文本逐字一致）；自创 MUT-4 证去重判据在位。

## §H 红先证据核验（自述 + 复现变异等效佐证定性）

任务单 §2 留痕形态：验收①红/②红/③×2 红输出原文 + 首程红态合计「6 tests | 4 failed | 2 passed」+ 分步实现留痕说明。**时序无法时光复现**（交付已单提交落库）——但三变异红输出与任务单留痕红输出**逐字一致**（MUT-1=①红文 / MUT-2=③×2 红文 / MUT-3=②红文，§G），且红例合计 4（1+2+1）与「4 failed | 2 passed」算术一致（④×2 兼容例回归守卫非红先对象的自述口径自洽）。**定性：自述 + 复现变异等效佐证**（红输出可由实现前状态机械复现——文字级可信度增强，非独立时序证明）。

## §I 交付物完备性（过）

- **FR 追溯**：任务单 §1 = Issue 正文四点 → 落点（文件:域）→ 修向定夺留痕全表在案（①路由字段→messages.ts 63 处 + sessionRoute.ts 构造面；②分发/聚合→onPoolBridgeEvent/pushBackgroundActivitySnapshot；③动作路由→resolveActionBridge/requireRoutedBridge + 五动作 case；④向下兼容→三层兑现）——落点实体全部亲证存在（§C/§D）✓。
- **自测输出在案**：任务单 §3 门禁表（tsc 0 / build 含 bundle 计数 51/2/11/5 / 117 文件 1598 例 / 48 例 / flake 四判据定性）+ §2 变异表——与我独立亲跑**全部一致**（本核验两轮集成均绿未观测红，频次差如实登记不影响定性）✓。
- **tag**：`git cat-file tag ready-for-verify-r46`（主仓与克隆双证）= annotated（tagger 总调度 Agent，1798706986 +0800）→ **object 01d3deb4f1d176cedaddbb23417dcbd5b05fd3b / type commit** ✓；tag 消息自述（四门禁 1598/48/tsc 0/build 51/2、main.ts 2999 净零、变异红×4、红先 4 例、Host 34/Web 30、#202 零预埋+池域零触碰）与我复跑全数一致 ✓。

---

## 尾注（发现/偏差/待定性——如实全列）

**发现汇总**：**无实现缺陷发现**（r45 R-96 型回归探面对象不存在——本批 extension.ts/装配面 diff = 0，启动失败路径面零触碰；未发现验收标准域或真实用户路径缺陷）。

**文字级偏差（不影响结论判断）**：
1. 任务单 §0 写域算术标签「11 M + 5 A = 16 文件」与实际「10 M + 5 A = 15」不符（**枚举本身完整精确**，15/15 逐一吻合——计数口径笔误，r45 同型先例）；
2. 任务单 §1/split-guard 段「diff +8/−8」与实际 numstat **+4/−4** 不符（疑为 `--stat` 总 churn 列「8」误读；净零 2999→2999 实质主张成立）；
3. 任务单 §2「6 源码锚正则化」与实际 **8 个正则锚站点**不符（session-header-dropdown 实为 3 站点自述 ×1——「7 文件 11 例」it 块口径精确吻合，站点口径欠计）；
4. 研发集成自述「6 轮 = 3 绿 3 红」与本环境 2 轮全绿（负载敏感型已知 flake 零出现——频次差如实登记，四判据程序未触发非免验）。

**观察项（非缺陷，如实记）**：
1. **sessionRoute.ts 不入守恒算式**：迁出的 post 函数体 3 行不受守恒守卫②保护（静默丢失将由 TS 编译/五模块消费链/webview-route 测试咬住——补偿面在位）；不入算式口径 = 新模块非纯域搬迁（47 行中 44 行新增路由面），providerIconView/fileIcons 先例同构，合理性认可；
2. **聚合帧空载荷边窗**：池内仅活动会话时首帧 `sessions: []` 亦推送（指纹 ""→"[]" 首次不等）——webview 零消费（#202 面静默忽略）无行为面，无危害路径。

**待定性**：红先时序（§H——单提交交付形态下无法独立取证，变异等效佐证定性）。

**结论重申**：**PASS（无保留放行）**。Issue #201 架构 A 阶段二协议路由层交付实质成立：四验收（①分区断言逐帧 + ②五动作路由 + ③协议计数 34/30/63 + ④单会话全回归零变化）+ 五门禁 + 阶段边界（#202 零预埋/池域零触碰）+ split-guard 双零重锚 + 变异四向全亲证；无实现缺陷，文字级偏差 4 项不影响结论。#202 承接面（session_activity 数据面 + 全量路由字段 + routedSessionId 单源）就绪留痕在案。

**实际用时**：约 10 分钟墙钟（16:51–17:01，预算 60 分钟；含 npm ci、五门禁 + 集成 2 轮、协议 python 亲数、四变异轮、全测试断言亲读、报告撰写）。
