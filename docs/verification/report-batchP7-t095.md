# 独立核验报告 ｜ 7a57a7c（#200 桥层多进程池，TASK-095）｜ 批 P7 r45（fresh context）

> **核验角色**：独立核验 Agent（fresh context——与研发/总调度零共享上下文）。**核验对象**：交付提交 `7a57a7c`（tag `ready-for-verify-r45`，annotated 亲证）；基线 = `ae8cc75`（7a57a7c^，`git rev-list --count ae8cc75..7a57a7c` = 1 单提交）。**规格权威** = Issue #200 正文（匿名 REST `curl -s api.github.com/repos/tecaccc/Sdysyhj/issues/200` 亲取，HTTP 200，state=open，标题「[架构A] 每会话独立 Pi 进程池（Pendant 同构）——桥层多实例/LRU 上限/后台继续跑/崩溃隔离（阶段一）」）；任务单 `docs/tasks/TASK-095-batchP7-bridgepool.md` 仅作待核验声明清单（不采信）。
> **执行环境**：`/tmp/sdysyhj-verify-r45/repo`（`git clone --no-hardlinks` 主仓 → `git checkout ready-for-verify-r45`，HEAD=7a57a7c、工作树净态亲证）+ `npm ci --prefer-offline --no-audit --no-fund` rc=0（allow-scripts 2 包 warn 非错）。全部测试/变异/探针在克隆内执行；主仓 `/data/workspace/Sdysyhj` 全程只读（唯一产物 = 本报告）。禁 CPU 压力 worker（全程常规 vitest 并行度）；禁 MCP；未读主仓 `.env`（平台层零涉及）。

---

## 总结论：**PASS（有条件放行——附 1 项实证回归建议回流修复 + 2 项测试盲区登记）**

**判据**：Issue #200 阶段一六条验收标准全数独立成立（每条对应测试断言强度亲读核验 + 研发三变异全复现 + 自创三变异两红一盲区）；四门禁净态全绿（tsc 0 / build ✅ / unit 113 文件 1581 例 / integration 净态 48/48 + flake 四判据定性 / audit 0）；写域对账 = 任务单 §0 枚举集合**逐一精确吻合**（实际 10 M + 4 A = 14 文件，无超出无缺失）；阶段边界硬约束全过（webview/ diff = 0、协议零改动、chatPanel 保持单源 `handleSessionListEvent` + 门控二值、无 #201/#202 预埋结构）。

**条件（回流修复义务，建议编号 R-96）**：`src/extension.ts:160-169` 状态栏刷新函数保留 `bridge!` 非空断言，而池形态下 `bridge` 模块变量在「pi 运行时不可用」或「activateInitial 启动失败」两路径下恒为 null → `activate()` 抛 `TypeError: Cannot read properties of null (reading 'getModelInfo')`。**基线 ae8cc75 同探针优雅完成（无错）**——本批引入的真实回归（实证细节见 §D-6）。六条验收标准本身不涉该路径（全部池行为以运行时就绪为前提）；修复面 = 一行空守卫。此为交付缺陷而非文字债，建议总调度裁量：入册 + 回流修复（或本批内补丁）。

---

## §A 门禁净态（全部亲跑，克隆 7a57a7c 检出态）

| 门禁 | 命令 | 亲跑结果 | 研发自述 | 一致性 |
|---|---|---|---|---|
| typecheck | `npm run typecheck` | ✅ tsc --noEmit 0 错（rc=0） | 0 错 | ✅ |
| build | `npm run build` | ✅ esbuild 双段完成（rc=0）；**tag 树新鲜重建后** `grep -c dist/extension.js`：BridgePool=**8** / maxSessionProcesses=**6** / onPoolBridgeEvent=**2** | 同计数 | ✅ |
| unit | `npm run verify:unit` | ✅ **113 文件 / 1581 例全绿**（51.4s，rc=0） | 113/1581 | ✅ |
| integration | `npm run verify:integration` | ✅ **8 文件 / 48 例**（净态首跑全绿 rc=0；flake 定性见 §A-1） | 48/48 | ✅（口径见 §A-1） |
| audit | `npm audit --no-fund` | ✅ found 0 vulnerabilities（rc=0） | 同 | ✅ |

**build 计数方法学留痕（异常信号如实记）**：集成套件 `test/integration/ui-golden-dom.test.ts:65` 会 `execFileSync(esbuild.mjs)` **当场重建 dist**——我曾在基线窗运行集成后 grep dist 得 0 计数（基线产物残留，非交付缺陷信号），在 tag 树显式重建后得 8/6/2 与自述一致。核验 dist 计数必须以「tag 树新鲜构建」为准。

### §A-1 集成偶发红定性（四判据全过——预存 flake 实锤，非本批因果）

失败签名（所有红**同例同签名**）：`test/integration/ui-golden-dom.test.ts > golden-timing-interleave E2E DOM 回放（时序交织类①）> 外部修改横幅出现 → 刷新消失 → 零复发；#D-01 窗口（entry_appended 落盘 × 轮询周期）全程无误报`（~6s 墙钟窗 waitFor 超时）——与任务简报预知签名及 TASK-092/094/r44 连续批次留痕签名一致。

| 判据 | 亲证 | 结果 |
|---|---|---|
| ① 同例失败 | 全部红 = 同一测试例（上述签名，无第二形态） | ✅ |
| ② 顺序全量 | `npx vitest run test/integration --no-file-parallelism` | ✅ 48/48 全绿 |
| ③ 隔离复跑 | `npx vitest run test/integration/ui-golden-dom.test.ts` ×3 | ✅ 10/10 ×3 全绿 |
| ④ 非因果 | **基线 ae8cc75 同命令复跑 3 轮：1 绿 + 2 红同签名**（checkout 基线→跑→回 tag，全程净态） | ✅ 预存实证 |

本环境观测频次（如实记录，非「偶发」量级）：tag 并行全量 7 轮 = 2 绿 + 5 红（首跑与第 3 轮绿）；基线并行 3 轮 = 1 绿 + 2 红。频次高于研发自述的 3/3 绿——墙钟窗对系统负载敏感，与签名同例性/顺序绿/隔离绿/基线同红四判据不冲突（判定以四判据为准）。**附加因果核证**：该失败例 harness 自构造 `new PiBridge` + `new ChatPanel(ctx, bridge, …)` 单实例形态（ui-golden-dom.test.ts:161/178 亲读）——交付在单实例形态下事件转发代码路径与基线逐字节同构（chatPanel 构造 `else` 分支保留两 onAny 直连，diff 亲证）；且 `git diff ae8cc75..7a57a7c -- test/integration/` = 空。**定性：预存 golden flake，非本批引入。**

---

## §B diff 写域对账（`git diff ae8cc75..7a57a7c --stat`：14 文件，1453+/72−）

实际改动（name-status 亲证）：**M×10** = package.json / src/bridge/piBridge.ts（+6）/ src/extension.ts / src/panel/chatPanel.ts / src/util/config.ts / test/unit/host-dir-expand-batchP5.test.ts / host-routing-batch-b.test.ts / host-settings-controls.test.ts / host-settings.test.ts / ui-isolation.test.ts；**A×4** = src/bridge/bridgePool.ts（265 行）/ test/unit/bridgePool.test.ts（450 行）/ test/unit/panel-bridgepool.test.ts（237 行）/ docs/tasks/TASK-095-batchP7-bridgepool.md（158 行）。

与任务单 §0 枚举清单逐一对照：**14/14 精确吻合，无超出无缺失**（sessionStore/hostActions/webview/messages/protocol 零触碰 ✓）。

**文字级偏差（不影响结论）**：任务单 §0 算术标签「10 改 + 2 新建 = 12 文件」与实际「10 M + 4 A = 14」不符——其枚举本身完整列全 14 项（含 bridgePool.ts 新增主域 + 本单），仅计数口径笔误；主仓 tag 消息自述「BridgePool 265 行 + 池装配 + 配置项三面」与实际一致。

---

## §C 阶段边界硬约束（第 63 轮交付的验收义务——全过）

1. **webview 全域零改动**：`git diff ae8cc75..7a57a7c -- webview/` = **0 行**（media/ 同 0 行）亲证。
2. **chatPanel 事件转发单源 + 门控二值，未预埋 #201 路由结构**：
   - 单源核证：池形态与单实例形态收敛到同一 `handleSessionListEvent`（chatPanel.ts:435-444，自既有内联体提取，逻辑零变化——diff 亲证逐行同文）；`onPoolBridgeEvent`（chatPanel.ts:427-432）体 = `if (!active) return; this.post(event); this.handleSessionListEvent(event);` ——**纯转发/丢弃二值**。
   - 无路由结构核证：`extension.ts:103-105` 池事件透传只取 `source.active` 布尔（**sessionId 在装配面即弃**——`onBridgeEvent: (event, source) => { poolPanel?.onPoolBridgeEvent(event, source.active); }`）；diff 全文 grep `sessionId` 命中仅 = 池主键推导（sessionPathId）/ pushActiveBridgeSnapshot 的既有 session_reset 载荷成员 / #201 零触碰声明注释——**无 envelope、无按 sessionId 分发、无非活动事件聚合结构**。
3. **#202 域零触碰**：diff 中「视图交换/消息分区/侧栏运行态聚合」等域词仅出现于任务单与「零触碰」声明注释（grep 亲证），零实现面；webview 消费面仅复用既有五消息族（协议成员零新增）。
4. **协议层零改动**：`git diff -- src/bridge/protocol.ts src/protocol/` = 0 行（piBridge RPC 面唯一改动 = currentSessionId 只读 getter +6 行，§D-5）。

---

## §D 实现本体独立走查（全文亲读，file:line 为 7a57a7c 检出态实测行号）

### §D-1 Issue #200 方案五要素对齐表

| 要素 | 代码事实（file:line） | 对齐结论 |
|---|---|---|
| ① Map 池 + activeBridge 指针 | `entries = new Map<string, PoolEntry>()`（bridgePool.ts:50）；指针 getter activeBridge（:64）/activeSessionId（:69）；`setActive`（:192-207，指针换向 + onActiveChange + 订阅者广播）；池内/池外统一入口 `switchSession`（:111-134） | ✅ |
| ② 池内零 RPC / 池外 --session 入池 | 池内命中：刷新 LRU 令牌 + setActive 即返回 `{kind:"in-pool"}`（:113-121，**全路径无任何 RPC 派发**）；池外：`createBridge({resumeSessionPath})` → `start()` → `registerEntry` → `evictIfNeeded`（:123-131）——spawn 参数即目标（extension.ts:84-96 createPoolBridge 透传 resumeSessionPath 至 PiBridge 既有 buildArgs 面） | ✅ |
| ③ 旧实例后台继续跑 | switchSession 池内/池外两路径**零 abort 派发**（:111-134 全文亲读——abort 仅存在于 disposeEntry:237 的 LRU 驱逐/dispose 路径）；事件流入池恒在位：registerEntry 内 `bridge.onAny(listener)`（:187）+ active 判据随事件到达时点取值（:182-185）；非活动静默 = chatPanel.ts:429 `if (!active) return` | ✅ |
| ④ LRU 上限（默认 3，maxSessionProcesses 可调） | `MAX_ACTIVE_BRIDGES = 3`（:18）；`limit()` 归一 maxActive（:168-171）；`evictIfNeeded`（:214-227）：`while (size > limit)` 驱逐最旧**非活动**实例（candidates 过滤 active，:216）；驱逐时机 = 新实例入池设活动**后**（switchSession:129 调用序亲证）；`disposeEntry`（:232-247）：run 态（starting/streaming）先 `abort()`（:237）后 `dispose()`（:246） | ✅（软界留痕：全实例在跑无候选时保活动放行——:218 break，宁超限不打断活动会话，注释同自述） |
| ⑤ 崩溃隔离（handleCrash 实例域） | piBridge.ts：`crashStreak` 实例字段（:271）、`handleCrash` 私有方法（:410）、client 订阅 `client.onExit((info) => this.handleCrash(info))`（:373，实例内 client）——池对 crash 域零代理零介入（bridgePool.ts 全文无 crash 面） | ✅ |

### §D-2 extension.ts 装配面（单 bridge → 池）

`pool = new BridgePool({createBridge: createPoolBridge, onActiveChange, onBridgeEvent, maxActive: getConfig().maxSessionProcesses})`（extension.ts:98-110）；`onActiveChange` → `bridge = nextBridge`（:100-102）——**状态栏/命令面板既有单引用面随指针换向零重构**（refreshStatusBar 消费 `bridge` 模块变量 :161-162，模型命令面 :191-193，abort 命令 :220 亲读）；`activateInitial(resume?.path)`（:112）承接启动；`new ChatPanel(context, pool, …)`（:123-127）+ `poolPanel = panel`（:133，onBridgeEvent 回调时面板后置接线）；状态栏随动双通道 `bridge?.onAny` + `pool?.onActiveChangeSub`（:170/:172）；`deactivate` 全池 dispose（:264-267，abort+停子进程防僵尸）+ bridge 兑底置空。

### §D-3 chatPanel 装配面

构造参数联合类型 `bridge: PiBridge | BridgePool`（:262）；`isPool` 结构性窄化（:381，activeBridge 只读属性为池独有成员）；`activeBridge()` 归一访问器（:403-406，池无活动实例返回 null）；`requireBridge()` 操作面守卫（:408-418，可行动错误卡）；`routeSwitchSession`（:458-473：单实例走既有 `singleBridge.switchSession` RPC 通道零变化，池形态走 `pool.switchSession` + `pushActiveBridgeSnapshot`）；五消息族快照回推（:476-483：session_reset/model_info/usage_info/run_state/history_loaded，快照取池内存量零 RPC）；池形态 hostActions 桥面覆写 `poolShowHistory`/`poolShowRenameInput`（:493-528，QuickPick/输入框与 hostActions 同源口径）；`newSessionWithDefaultModel` 后 `rekeyActive` 主键平移（:1046-1050，空号过渡 `__new-{ts}` 临时键）；主键推导 `sessionPathId`（:188-193，与 BridgePool 启动期推导同口径——两处同语义零漂移，diff 亲证同文正则）。

### §D-4 配置项落地

config.ts：`maxSessionProcesses` 字段（默认 3，DEFAULT_CONFIG:46）+ 归一（非法/非正回退默认，钳制 [1,16] 并 round，config.ts:106-117）+ 合法域常量注释（222MB/实例调研链资源护栏，:58-61）；package.json contributes：type number / default 3 / minimum 1 / maximum 16 / order 17 / 描述含「重载窗口后生效」（diff 亲证）；**ui-isolation 配置基线 16→17 亲数**：断言列表逐项数得 **17 项**（含新增 `sdysyhj.maxSessionProcesses`，test/unit/ui-isolation.test.ts:77）+ `Object.keys(pkg.contributes.configuration.properties)` 实测 17 项（python json 亲数）+ 定向跑 12/12 绿——**全集合相等断言（toEqual），非仅 contains——断言强度足**。

### §D-5 piBridge.ts 最小面

唯一新增 = `get currentSessionId()`（piBridge.ts:291-294，`refreshState` 单源更新 :872，get_state 未返回 = 空串）；watcher 逐实例 = PiBridge 构造函数 `new SessionFileWatcher`（:326，每实例固有——池多实例 = watcher 自然多实例化，零改动即满足规格点 4）。diff = +6 行整。

### §D-6 **发现（R-96 候选·实证回归）：启动失败路径 activate() 抛 TypeError**

- **机制**（extension.ts 亲读）：`refreshStatusBar`（:160-172）首句 `const info = bridge!.getModelInfo()`（:161）非空断言；池形态下 `bridge` 模块变量**仅**经 `onActiveChange`（:100-102）赋值——该回调仅在 `activateInitial` 成功（registerEntry→setActive）后触发。故两路径 `bridge` 恒 null：① pi 运行时不可用（resolvePiRuntime 抛 PiRuntimeError → catch 置 runtime=null → `if (runtime)` 块跳过，extension.ts:59-119）；② 运行时在但 `activateInitial` 启动失败（catch 吞错置 startupError，:113-118——registerEntry 未达）。两路径均继续走到 `refreshStatusBar()` 无条件调用（:169）→ `null.getModelInfo()` TypeError → **activate() 整体 reject**。
- **实证探针**（克隆内临时测试 + vscode-stub 补 onDidChangeConfiguration 桩缺口；探针文件跑毕即删，树还原 sha256 核证）：置 `sdysyhj.piPath=/nonexistent-pi-verify-probe-r45` → 7a57a7c `activate()` 抛 `TypeError: Cannot read properties of null (reading 'getModelInfo') at refreshStatusBar (extension.ts:161) at activate (extension.ts:169)`；**同一探针在基线 ae8cc75 = `(no error)`**（基线 `bridge = new PiBridge({...运行时不可用占位...})` 恒构造，diff 亲证）。双向对照成立。
- **影响定性**：基线该路径 = 优雅降级（startupError 错误卡承接 + 状态栏默认值）；交付 = 激活失败信号。真实 VS Code 宿主对激活 reject 后已注册 provider（ChatPanel 构造内 registerWebviewViewProvider，chatPanel.ts:351，先于抛点）的处置无法在本环境亲证——**错误卡最终可达性记「待定性」**；激活 reject 本身为实证事实。触发面 = pi 未安装/piPath 失效/启动失败（新用户首跑即中）。
- **测试覆盖缺口**：`grep -rn "运行时不可用\|__unavailable__\|startupError" test/` 零命中——该路径无任何测试（四门禁全绿与该缺陷并存的原因）。研发任务单 §1 声明「池无活动实例……ready 时已由 startupError 错误卡承接」——ChatPanel 侧（activeBridge null → ready 走 startupError 卡 + requireBridge 守卫）确已承接，**漏点仅 extension.ts 状态栏一行**。
- **修复建议**（一行）：`refreshStatusBar` 内 `if (!bridge) { statusBar.text = "Sdysyhj: 未就绪"; statusBar.show(); return; }` 或首调用改 `bridge?.` 守卫。

### §D-7 次观察（非缺陷，如实记）

- bridgePool.test.ts ②-2「冷启失败原样上抛 + 指针不动」：池级 `switchSession` 失败路径**未直接行使**（以独立构造 failBridge.start() rejects + 池 size=1 平凡断言间接锚定）；实现侧无 try/catch 原样传播结构正确（switchSession:124-128 亲读）。断言强度弱于其余用例。
- `evictIfNeeded` 驱逐为 fire-and-forget（`void disposeEntry(oldest, …)`，bridgePool.ts:225）——条目先删后异步停实例，循环判据用 entries.size 无双重驱逐风险；异步竞态面无测试但无现实危害路径。

---

## §E 变异自证（P-10 义务——全部克隆内做：/tmp/sdysyhj-verify-r45/mut2/ 备份 → 变异 → 定向跑 → 还原 → sha256 前后核证）

基线：定向 `npx vitest run test/unit/bridgePool.test.ts test/unit/panel-bridgepool.test.ts` = **18/18 绿**；备份 sha256（bridgePool.ts `d6750a9b…`、chatPanel.ts `1f75e68f…`）；每轮还原后 `sha256sum -c` 两文件「成功」+ 终局复跑 18/18 复绿 + `git status --porcelain` 0。

| # | 变异形态 | 定向跑红例 | 复现研发自述 |
|---|---|---|---|
| MUT-1 | 池内切换回退为 RPC 重建：switchSession 池内命中路径指针换向后**仍重派发** `await hit.bridge.switchSession(sessionPath)`（bridgePool.ts:116 后注入） | **红×2**：bridgePool ①（零 RPC 三计数器 rpcAfter≠rpcBefore）+ panel ①（零 RPC + 快照断言） | ✅ 自述红×2 一致 |
| MUT-2 | 非活动事件静默守卫移除：`onPoolBridgeEvent` 的 `if (!active) return` 改 `void active;`（chatPanel.ts:429） | **红×1**：panel ③（非活动 toast 零 postMessage 断言） | ✅ 自述红×1 一致 |
| MUT-3 | LRU 驱逐判据退役：`while (false && this.entries.size > this.limit())`（bridgePool.ts:215） | **红×3**：bridgePool ④ 全三例（上限 3 恒 ≤3 字面锚 / abort 先行 / maxActive=1 恒 1） | ✅ 自述红×3 一致 |
| MUT-4（**自创**） | dispose 驱逐链 abort 先行摘除：disposeEntry 删除 getRunState→abort 分支（bridgePool.ts:232-241 → 直入 dispose） | **红×1**：bridgePool ④「LRU 回收运行中非活动实例 → abort 先行」 | 自创（abort 先行判据被测试咬住——在位有效） |
| MUT-5（**自创**） | LRU 选择倒置：驱逐最新而非最旧（`c.lastActiveAt < oldest` 改 `>`，bridgePool.ts:221） | **红×1**：bridgePool ④「上限 3：第 4 会话入池」（sessionIds 快照断言击中） | 自创（LRU 序判据在位有效） |
| MUT-6（**自创·盲区探针**） | **池 dispose 停子进程链摘除**：dispose() 清空池但跳过全实例 disposeEntry 循环（bridgePool.ts:156-166 → `void entries;`） | **0 红——18/18 全绿** | 自创（**测试盲区实锤**，见下） |

**MUT-6 盲区登记（非阻断）**：研发 18 例无任何「pool.dispose() 后全实例子进程停止」断言（两测试文件 afterAll 调 dispose 后零状态断言；`grep -rln "BridgePool" test/` 仅此两文件）。**实现本身正确**（dispose:156-166 逐条目 disposeEntry 亲读 + §D-1 abort 链在位）——属测试缺口非实现缺口，建议后续批补一例（断言 fake.stopped / dispose 后 RPC 通道死）。

**文字级偏差**：研发自述 MUT-1 形态为「指针换向后仍 get_state 重派发」，我的复现形态为 switch_session 重派发（同为「阶段一前 RPC 重建回退」族形态）；红例数（×2）与断言击中面（两域零 RPC 断言）一致——形态描述差异不影响变异结论。

---

## §F split-guard 承接义务（第 63 轮移交——过）

`wc -l webview/main.ts` = **2999**（亲数，≤3000 阈值线，本批零增量——webview diff = 0 与 §C 一致）；`npx vitest run test/unit/webview-split-guard.test.ts` = **7/7 绿**（阈值守卫①与守恒②不红）。

## §G 研发纪律违例残留检查

- 克隆：`git stash list` = **空**（0 条）；检出态 `git status --porcelain` = **空**（收尾亲证，变异/探针全部还原）。
- 主仓：`git stash list` = **空**（0 条，只读核查——与任务单 §0 自报 stash 违例的「已还原」终态一致；历史过程无法时光取证，以自述 + 现时净态双记录）。
- **环境异常登记（非本核验产生）**：开工时点（15:08）主仓 `git status --porcelain` 为净态；核验中途出现未跟踪目录 `demo/`（内含 composer-preview.html，15:16 起由**并行会话**持续写入——本核验全程零主仓写，唯一写 = 本报告）。与交付 7a57a7c/克隆核验零关系，登记备查。

## §H 交付物完备性（过）

- **FR 追溯**：任务单 §1 = Issue 六规格点 → 落点（文件:域）→ 修向定夺留痕全表在案 ✓（其中行号引用存在漂移，见尾注——落点实体全部亲证存在）。
- **自测输出在案**：任务单 §3 门禁表（tsc 0 / build 含 bundle 计数 / 113 文件 1581 例 / 48 例 / flake 定性）+ §2 变异表——与我独立亲跑**全部一致** ✓。
- **tag**：`git cat-file tag ready-for-verify-r45`（主仓与克隆双证）= annotated（tagger 总调度 Agent，1798653742 +0800）→ **object 7a57a7c712313953745bfd07c49eebd7055f95b5 / type commit** ✓；tag 消息中「四门禁亲复跑绿(1581/48/tsc 0/build)」「main.ts 2999 未增」与我复跑一致。

---

## 尾注（发现/偏差/待定性——如实全列）

**发现汇总**：
1. **R-96 候选（实证回归，建议回流修复）**：extension.ts:161/169 启动失败路径 TypeError（§D-6，双提交探针对照相证）。六条验收标准不受影响；触发面为 pi 缺失/失效/启动失败的真实用户路径；修复一行。
2. **测试盲区 ×2**：① 池 dispose 停子进程链零断言（MUT-6 探针 0 红实证，实现正确）；② 池外冷启失败池路径断言间接（§D-7）。均建议后续批补测。
3. **文字级偏差（不影响结论）**：a) 任务单 §0「10 改 + 2 新建 = 12」算术与实际 14 文件不符（枚举完整精确）；b) 任务单 §1 行号漂移：extension.ts「110-146」→实际 84-133、chatPanel「410-419」→427-432、「455-475」→458-473（近合）、piBridge「291/297」（crashStreak/handleCrash）→实际 271/410（291 恰为 currentSessionId getter——疑似串行）、watcher「265」→326；c) MUT-1 形态描述差异（§E）；d) 研发集成自述「3/3 绿」与本环境 2绿/5红频次差（同签名同判据，负载敏感，定性不变）。

**待定性**：R-96 在真实 VS Code 宿主下「激活 reject 后错误卡是否仍可达」无法本环境亲证（面板 provider 注册先于抛点，宿主处置策略未知）。

**结论重申**：PASS（有条件放行）。Issue #200 阶段一桥层多进程池交付实质成立（六验收 + 门禁 + 边界 + 变异全亲证）；R-96 为本批引入的真实回归（启动失败路径，非验收标准域，一行修复面）——建议总调度按回流处置惯例裁量：入册 + R-96 回流修复义务 + 两盲区补测建议。

**实际用时**：约 27 分钟墙钟（15:08–15:35，预算 120 分钟；含 npm ci、五门禁、14 轮集成窗（tag 7 + 基线 3 + 顺序 1 + 隔离 3 + 净态 1）、6 变异轮、双提交激活探针、报告撰写）。
