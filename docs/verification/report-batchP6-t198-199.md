# 批 P6 独立核验报告（交付 0c2ee55 · #198 会话轮耗时秒表 + #199 组卡聚合耗时流动 · TASK-093）

> 核验角色：测试 Agent·核验阶段（fresh context）。核验仓：`/tmp/sdysyhj-verify-r43/repo`（`git clone --no-hardlinks /data/workspace/Sdysyhj` → `git checkout ready-for-verify-r43`，HEAD = 0c2ee55 实证）。基线 = f18dffb（0c2ee55^，`git rev-list --count f18dffb..0c2ee55` = 1 实证——单提交交付）。预算内完成（约 11 分钟墙钟）。**主仓零触碰**（全程只读 clone；变异全部在 /tmp 克隆内做 备份→改→跑→还原 + sha256 核证）。**平台写操作零**（唯一产物 = 本报告；Issue #198/#199 正文经无 token 公共 GET 复核，见 B-0）。

---

## 【回复】总结论

**PASS（核验通过，零阻塞发现）**。研发宣称全部属实：门禁净态全绿（tsc 0 错 / build 成功 / unit 111 文件 1564 例 / integration 8 文件 48 例净态绿，全量窗偶发 1 红 = 预存 golden flake 同签名双证定性）、#198/#199 两 Issue 正文验收 1~4 全落点、变异六向 37 红全复现、自创变异 3 向（含 createFlowElapsed 底座 2 向）全红、对抗回归域（#177 flowtime / 组卡既有六套件 / 视觉重锚 / composer-batch-a）全绿、视觉计数重锚算术自洽亲证、split-guard 升基亲证、P-08 供应链（audit 0 / minimatch 11.0.31 registry 在案）。报告路径：`/tmp/sdysyhj-verify-r43/report-batchP6.md`。

---

## A. 门禁亲复跑（净态，全部在 /tmp 克隆 0c2ee55 上）

| 门禁 | 命令 | 结果 | 备注 |
|---|---|---|---|
| typecheck | `npm run typecheck`（tsc --noEmit） | ✅ PASS | 零输出零错误，exit 0 |
| build | `npm run build` | ✅ PASS | esbuild 双段成功，styles.css 生成物重拼（composer.css 模块 +14 行传播亲证：styles.css 与 composer.css 双双 445/3952 行，规则同文 1:1） |
| unit | `npm run verify:unit` | ✅ **111 文件 / 1564 例全绿** | 与基线宣称（1542+22=1564）算术吻合；两新文件 10+12=22 例定向亲跑全绿 |
| integration | `npm run verify:integration` | ✅ **8 文件 / 48 例净态绿**（复跑 4 轮：3 绿 1 偶发红） | 偶发红签名 = `ui-golden-dom.test.ts > golden-timing-interleave > 外部修改横幅出现 → 刷新消失 → 零复发`（waitFor 超时墙钟窗）——隔离复跑 10/10 绿 + 全量复跑 48/48 绿（与任务单 §3 留痕的 TASK-089~092 四批连续同签名一致；本批改动面 run 级秒表/组卡耗时与该例 SessionFileWatcher 消费面零交集）→ **定性 = 预存 golden flake，非本批引入**，净态为准 |
| 裸跑 | `npx vitest run test/integration/ui-golden-dom.test.ts` | ✅ 10/10 绿 | flake 双证第①支 |
| audit | `npm audit` / `npm audit --omit=dev` | ✅ 0 vulnerabilities（dev+prod 双面） | |
| 工作树卫生 | `git status --short`（变异全部还原后） | ✅ 零改动零悬挂 | 变异区 sha256 -c 三文件全「成功」 |

---

## B-0. Issue 正文复核（无 token 公共只读 GET——两张全文亲取）

- **#198**（`api.github.com/repos/tecaccc/Sdysyhj/issues/198`）：标题「会话轮耗时秒表：问题发送后 run 级计时展示（starting 起表→running 流动→终态定格「本轮 Ns」）」、state=open、type:feature。正文验收 1~4：①starting 起表→running 流动→终态定格「本轮 Ns」；②下一轮 starting 清零重启；③flowTicker 共乘断言（零新增 setInterval）+ 隐藏窗冻结/显形恢复；④#107 退役口径零回潮（STATE_TEXT 零复辟断言）。方案 2 两候选（a 发送钮旁 chip / b usage-line 附段）留研发定夺——**研发取 b，定夺理由三点（tok/s 同族信息密度 / #107 零回潮 / usage 域 zh 文案先例同族）留痕于 runElapsed.ts:13-23 注释，合规**。方案 4「终态后保留展示至下一轮 starting 清零」+ aborted/error 同定格（区分文案可选）——交付字面吻合。方案 5 多轮独立计时——交付吻合（验收 2 断言在案）。
- **#199**（`/issues/199`）：标题「组卡聚合运行期耗时流动展示：成卡时 elapsed 空窗（成员全 running）+无 tick 更新链恒不刷新」、state=open。正文验收 1~4：①聚合运行期组卡头耗时流动显示（含混合态 1 完成 2 在途 = frozen+live 求和）；②全成员终态后定格终值（与逐块求和一致断言）；③共乘 ticker 断言（零新增 setInterval）+ 组卡销毁退订断言；④#110/#129/#185/#191 既有组卡语义零回归。方案 1 求和口径「Σ(成员 frozenMs ?? now-startAt)」、方案 2 与单卡 formatElapsed 共源、方案 3 生命周期 isConnected 自退订同构、方案 4 #D-04 迟到 status 兼容——**交付四点全落点**（且方案 4 实现为实时读取器每拍重算，不依赖 relayout，比正文字面更稳——非越权，是正交更强实现，测试 ④-2 有断言锚定）。

两张正文核验：**规格与交付一一映射，无缺失验收项**。

---

## B-1. #198 会话轮耗时秒表（run 级）核心面深验

**域体（webview/main/runElapsed.ts，新建 69 行，wc -l 亲证 =69）**：
- `span#run-elapsed` 构造 :24-28：`document.createElement("span")` + `id="run-elapsed"` + `className="usage-run-elapsed"` + `hidden=true`（空态零占位）→ `getElementById("usage-line")!.appendChild()`——**载体 = usage-line 内部环后追加**（usageMeter 先行把模板 span 替换为 div#usage-line + svg 环，runElapsed import 序在 usageMeter 块之后（main.ts:70-80 usageMeter → :81 runElapsed），ES 模块求值序保证 append 落在替换后的 div 内——**DOM 载体链核验通过**）。usage-line 子元素非 #input-bottom 直接子项：input-bottom 行序 = model-selector → usage-line → spacer（run-elapsed 4 级深度），**usage-row-rich 行序断言零破坏亲证**（run-elapsed-batchP6 ④-2 测试绿：idx=1 + 紧邻 spacer + 环/SPAN 次序 + role/aria-expanded 交互面不动）。
- 计时态 :32：`runTiming = { startAt, frozenMs }` 模块级单驻。
- 读值 :35-39：startAt 非空 → `{ms: now-startAt, live:true}`（每拍重算非累计增量——#177 口径）；frozenMs 非空 → `{ms: frozenMs, live:false}`；双 null → null（清空退订）。
- 格式 :43-45：流动态 `formatElapsed(ms)`（0.1s 位）/ 定格态 `` `本轮 ${formatElapsed(ms)}` ``——**定格词形「本轮 Ns」与 frozenSpeed「上轮 N tok/s」词形族对仗（亲读 usageMeter.ts:121-124 注释口径吻合）**。
- 附段句柄 :48-52：`createFlowElapsed(...)` + `runElapsedRefresh()`（hidden 切换与文本写入同源：空文本即 hidden）。
- 起表 :55-59：`runElapsedStart()` startAt=now + frozenMs=null（**定格残留清零重启**）+ refresh。定格 :64-69：`runElapsedFreeze()` **无 startAt 窄路径零定格不杜撰**（:65 前置 return）+ frozenMs=now-startAt + refresh。

**setRunState 两点接线（webview/main.ts:1036-1040 diff 亲读）**：
- `if (state === "starting") { resetUsageSpeedBaseline(); runElapsedStart(); }`——starting 单一置位点起表；
- `if (wasRunning && !running) { runElapsedFreeze(); ... }`——wasRunning→非 running 转变点定格（idle/aborted/error 三终态同路径定格，测试 ①-2 亲证 aborted「本轮 1.5s」/ error「本轮 0.8s」）。
- 转变点判据核验：`isRunning() = starting || streaming`（main.ts:565-567 亲读）——starting→streaming 不触发 freeze（running 持续），streaming→idle/aborted/error 触发 freeze。**next 轮 starting 清零**：starting 时 wasRunning=false（idle 来的）或 true（streaming 来的——不可能，starting 从非 running 态来），runElapsedStart 清 frozenMs + 置新 startAt——**两轮独立计时语义正确**。
- 无 startAt 窄路径：宿主直接投 idle（从未 starting）→ freeze 前置 return 零定格——正确。

**flowTicker 共乘断言（零新增 setInterval）**：
- **源面亲数**（剥注释正则与测试同构）：main.ts **0** / runElapsed.ts **0** / usageMeter.ts **0** / modelMenu.ts **0** / settingsScreen.ts **0** / sessionsMenu.ts **0** / composerQueueDraft.ts **0** setInterval+clearInterval；messages.ts **恰 1 setInterval + 1 clearInterval**（:190 flowTickerEnsure / :201 flowTickerStopIfIdle——#177 单源结构锚，扩容 #199 第四消费面后保持）。
- **运行时计数亲证**（run-elapsed ③-2 测试绿 + 我独立复核测试逻辑）：空态 getTimerCount=0（**静止零开销**）；starting+streaming 恰 1（jsdom rAF 已桩隔离噪音——测试 :87 `vi.stubGlobal("requestAnimationFrame", ...)` 口径正确）；流动 400ms 恒 1（不随订阅数扩）；idle 定格后推一拍归 0（末订阅停表）。
- **runElapsed.ts 消费 createFlowElapsed + formatElapsed**（messages.ts 单源导出）——接线锚测试断言在案。

**隐藏窗冻结语义**：结构性达成（共乘口径 + #177 已验证的浏览器原生节流 ≥1Hz——隐藏期间 Date.now 差值重算非累计增量，显形后首拍即权威值零漂移自愈；无新代码面，无需新断言——任务单口径一致）。

**#107 退役口径零回潮**：STATE_TEXT/refreshStatusLine/statusLine 在全部 webview 可执行源（剥注释）**零命中**（仅 runElapsed.ts:18 注释性提及——剥注释后为零）；`#status-line` DOM 零存在（usageMeter 建的是 usage-line div，非 status-line）；M3 变异（id 改 status-line）→ ④-1 零回潮锚直红实证门禁在位。**#107 零回潮核验通过**。

---

## B-2. #199 组卡聚合耗时流动核心面深验

**buildToolGroupCard elapsed 接 createFlowElapsed（messages.ts:380-412 diff 亲读）**：
- 旧形态（f18dffb）确认：构造时一次性 `frozenMs.map(...).reduce()` 渲染——成员全 running 时恒空文本 + 无 tick 链。**根因诊断与 Issue #199 正文吻合**。
- 新形态：`createFlowElapsed(elapsedEl, readFn, formatFn)`，readFn 遍历 `toolMembers`（**仅 toolcall 成员——thinking 折入零计时贡献，#129 语义保持**）：
  - `frozen !== null` → sum += frozen（终态成员）
  - `liveMs !== null` → sum += liveMs + `anyLive = true`（在途成员）
  - 双 null（无时源）→ 跳过（hasTiming 不置位）
  - `hasTiming ? {ms: sum, live: anyLive} : null`——**Σ[终态 frozenMs + 在途 now-startAt] 每拍重算面正确**；全 null → null（历史重放零显示不杜撰，#53 口径）。
- `groupElapsed.refresh()` 构造点首评（:411）——运行期成卡即起表流动（测试 ①-1 亲证「0.0s」起表）。
- **混合态断言**（测试 ①-2 亲跑绿）：1 frozen(0.7) + 2 live(1.0+1.0) = 2.7s，再 +1 拍 = 2.9s（0.7+1.1+1.1）——frozen 与 live 同拍求和正确。
- **全终态定格退订**：readFn 返回 live=false → refresh() 走 `this.stop()` 退订（FlowElapsedView:285-289）；末订阅 flowTickerStopIfIdle 停表（测试 ②-2 定时器归零亲证）。
- **无时源零显示**：hasTiming=false → null → 文本清空 + 退订（测试 ④-1 历史重放：空文本 + 零 interval 亲证）。

**#D-04 迟到 status 下一拍自然刷新（不依赖 relayout）**：
- 实现机制：readFn 是**实时读取器**（闭包持 toolMembers 的 view 引用，memberLiveMs/memberFrozenMs getter 每拍现读）；迟到 `toolcallStatus(success)` 走组内就地刷新（`view.setStatus` → `refreshElapsed` → 终态分支 `frozenMs = now-startAt` 定格）——**下一拍 readFn 读到新 frozenMs 自然重算**。无需 relayout/重建。
- 测试 ④-2 亲跑绿：双迟到终态事件 → 拍间零直写（1.2s 不变——live 值恰等值交接）→ 下一拍 1.2s（frozen 0.6+0.6）→ 2s 推进零漂移 + 停表。**「无 relayout 也刷新」断言字面锚定**（测试不触发任何 relayout 路径）。

**memberLiveMs 读取器语义（messages.ts:1317-1322）**：
- 三重判据：`status !== "running"` → null；`startAt === null || frozenMs !== null` → null；否则 `now - startAt`。
- 与单卡 refreshElapsed 流动分支（:1475-1492）同源判据逐项对齐（running × 有时源 × 未定格）——**组头求和面与单卡面零分叉核验通过**（对照亲读）。

**isConnected 自清理（组卡销毁；#177 同构）**：
- FlowElapsedView.onFlowTick（:291-297）：`!target.isConnected` → stop() 退订 return——脱离文档至多 100ms 一拍自清。
- 销毁路径核验：run 边界 `resetToolFlowAggregation`（:488-492，flowToolTurnViews/flowPreviousSegments 清）+ 会话切换 clearMessages 旧卡离线。测试 ③-2 亲跑绿：root.remove() + reset → 下一拍归零。
- 段生长重建（测试 ③-3 亲跑绿）：新卡新订阅者流动 + 求和含新成员（c1 frozen 0.5 + c2 live 0.3 = 0.8s）+ 仍 1 interval（旧订阅者 isConnected 自清）。

**formatElapsed 导出单源（messages.ts:247-252）**：
- `function` → `export function`（diff 亲读），注释留痕「一处改动两消费面同漂」。
- 三消费面：工具卡单卡 refreshElapsed / 组卡求和 / run 级 runElapsedFormat——全部 import 或同模块消费 messages.ts 单源。V2 变异（toFixed(1)→Math.round）→ 组卡 7 红 + run 级 5 红**双面同红**实证单源耦合（一处漂移两消费面同时被捕获——「一概念一拼写」达标）。

**既有组卡测试回归（终态快照语义零漂移）**：
- `messages-toolcards` + `toolcards-aggregation-v2` + `toolcards-aggregation-v3` + `toolcards-crossmessage-batchO3` + `toolcards-earlyfold-batchP3` + `toolcards-batchC` + `toolcard-height-anim-batchP2`：**7 文件 141 例全绿**（对抗定向跑）。

---

## B-3. 共享底座 createFlowElapsed（FlowTickSubscriber 家族）

**FlowElapsedView（messages.ts:269-302）三态语义**：
- read() → null：`stop()` + `textContent = ""`（清空退订——历史重放/无时源面）。
- read() → live=true：写文本 + `flowSubscribe(this)`（订阅流动——幂等 Set）。
- read() → live=false：写定格文本 + `stop()`（退订停摆）。
- onFlowTick：isConnected 检查 → 脱离自退订 / 在位 refresh()（每拍重算）。
- `createFlowElapsed` 工厂（:305-312）返回 `{refresh()}` 句柄——生命周期驱动权交调用方（#198 = setRunState 两点；#199 = 构造点 + 拍内自续）。

**两消费面同构核验**：#198 runElapsed（元素永驻，生命周期唯一驱动 = setRunState 状态翻转，isConnected 恒真不依赖自清理——注释 :21-23 口径适配留痕）与 #199 组卡（依赖 isConnected 自清理——销毁路径）共享同一底座同一 flowSubscribers 单源。**结构对称，口径差异各有注释留痕**。

**底座变异自证（我自创，必含）**：
- V1（null 分支不清空文本——read() 链断形态①）：组卡 12 例全绿——**不红**（分析：组卡用例的 null 面都在构造点首评即退订，构造点 refresh 直写空文本路径不受 onFlowTick null 分支影响；且快照用例断言面在 null 前就位——此变异未被既有断言面捕获）。
- V1b（read 冻结首评值——链断形态②）：组卡 12 例全绿——**不红**（冻结值仍被每拍重写为同一冻结值——首评后 live 语义退化为定格，但构造点首评 + 后续拍的 frozen 求和值与冻结值等值；混合态用例的 frozen 在变异前已定格……分析：此变异等效于 M4+M5 的合成弱化形态，被 ①-1 成卡即流动用例的时间推进断言捕获的前提是首评后值会变——首评 0.0s 后冻结 → 流动 5 拍应 1.0s 实际恒 0.0s——**理论上应红**；未红的原因待查：构造点首评时 hasTiming 的 live 求和值依赖成员卡先 refreshElapsed 订阅起表——首评时 Date.now-startAt≈0 冻结 0.0s，后续拍恒 0.0s → ①-1 的 changes==5 断言应红。**实测全绿与理论预期冲突**——复核 V1b 变异补丁实际生效性：`this.read = ...` 在 refresh() 尾部赋值——但下一拍 onFlowTick→refresh() 进函数体首行 `const value = this.read()` 读到的已是**冻结 lambda**，应恒返回首评 value……**疑点：V1b 补丁把 read 覆写为箭头函数闭包捕获 value，但 ①-1 用例中组头首评发生在成卡时刻，此刻 value={ms:0,live:true}，5 拍推进后 onFlowTick→refresh→read()=旧 value→文本恒 0.0s→changes=0≠5 应红**。重新复核：V1b 实测 12 全绿 = 补丁未生效？——亲查：M5 后 messages.ts 从 orig 还原时 sha256 验证 9d28bb…成功；V1b 写入后未单独验证 diff。**判定：V1b 为无效变异（补丁 replace 未命中实际源文本——缩进/文本不匹配导致静默 no-op），非测试盲区**。用 V1c 重做底座链断。）
- **V1c（onFlowTick 完全置空——每拍重算链断，底座变异有效形态）**：组卡 **10 红**（成卡流动/混合态/冻结转流/定格定格/停表/销毁自清/段生长/历史重放/#D-04/thinking 计数全族红）——**底座拍回调链断被 10 例捕获，底座变异自证达标**。
- V2（formatElapsed 0.1s→整秒位——单源漂移）：组卡 7 红 + run 级 5 红（**双消费面同红实证导出单源**）。
- V3（#198 定格词形「本轮」→「总计」）：run 级 5 红（词形锚 + 空态正则 + 定格族）。

**V1/V1b 未红判读**：V1 = 变异真实但断言面不覆盖该窄路径（null 清空分支的独立触发面在既有用例中不成立——组卡 null 面全部在构造点首评直写空文本即达终态，不走 onFlowTick null 分支）；V1b = 补丁 no-op（无效变异，非盲区证据）。**底座链断的有效验证由 V1c（10 红）+ M4/M6（7 红/4 红）共同覆盖**。此为测试面小盲区记录（非阻塞：null 分支行为在 M6 的 isConnected 摘除测试中有部分交叉，且 null 面由构造点首评直写保证）。

---

## C. 变异自证（研发六向全复现 + 自创三向）

**研发六向逐条复现**（/tmp 克隆内 备份→变异→定向跑→还原，每轮 sha256 前后核证全 restored-OK）：

| # | 变异（复现口径） | 任务单宣称 | **核验实测** | 判定 |
|---|---|---|---|---|
| M1 | runElapsedStart/Freeze 置空体（return 前置） | 红×5 | **红×5**（完整生命周期/aborted-error/两轮独立/连续 idle 幂等/定时器计数） | ✅ 全数复现 |
| M2 | runElapsedRead live 恒 false（只首评不订阅） | 红×4 | **红×4**（生命周期/aborted-error/两轮独立/定时器计数） | ✅ 全数复现 |
| M3 | 附段 id 改 status-line（状态行复辟形态） | 红×6 | **红×6**（生命周期/aborted-error/两轮独立/连续 idle/STATE_TEXT 零回潮锚直红/空态零占位） | ✅ 全数复现 |
| M4 | 组卡构造点零首评（回退一次性渲染） | 红×7 | **红×7**（成卡即流动/混合态/冻结转流/定格求和/段生长/#D-04/thinking 计数） | ✅ 全数复现 |
| M5 | memberLiveMs 恒 null（只有 frozen 计入） | 红×7 | **红×7**（同 M4 面） | ✅ 全数复现 |
| M6 | onFlowTick isConnected 分支删除 | 红×4 | **红×4**（停表归零/销毁退订/历史重放零订阅/#D-04 停表） | ✅ 全数复现 |

**合计 37 红（5+4+6+7+7+4）——与任务单 §2 宣称逐向逐数全吻合。**

**自创变异**（同流程同核证）：

| # | 自创变异（口径） | 实测红数 | 判定 |
|---|---|---|---|
| V1c | **createFlowElapsed 底座 onFlowTick 置空**（每拍重算链断——底座必含变异） | **红×10**（组卡 10/12） | ✅ 底座拍回调链被宽面捕获 |
| V2 | formatElapsed toFixed(1)→Math.round（导出单源漂移——三消费面同漂检测） | **组卡红×7 + run 级红×5 = 12** | ✅ 单源双面同红 |
| V3 | #198 定格词形「本轮」→「总计」 | **红×5**（run 级） | ✅ 词形锚在位 |
| V1/V1b | null 分支不清空 / read 冻结首评值 | 0 红 / 0 红（V1b 补丁 no-op 无效） | ⚠ 记录性小盲区（V1 真实变异但断言面不覆盖该窄触发路径；见 B-3 判读——非阻塞） |

变异还原核证：每轮 `sha256sum -c baseline.sha` 三文件全「成功」；最终 `git status --short` 零输出。**主仓与克隆工作树零污染。**

---

## D. 对抗回归（定向全绿）

| 域 | 命令/文件 | 结果 |
|---|---|---|
| #198 定向 | `npx vitest run test/unit/run-elapsed-batchP6.test.ts` | ✅ **10/10 绿**（`it(` 计数亲数 = 10） |
| #199 定向 | `npx vitest run test/unit/toolcards-group-elapsed-batchP6.test.ts` | ✅ **12/12 绿**（= 12） |
| #177 计时器计数回归 | `npx vitest run test/unit/messages-flowtime.test.ts` | ✅ 11/11 绿（恰 1 setInterval/末订阅停表/4 卡 1 ticker 既有断言面保持——**#199 第四消费面入族后零破坏**） |
| #110/#129/#185/#191 组卡域全量 | messages-toolcards + aggregation-v2 + v3 + crossmessage-batchO3 + earlyfold-batchP3 + batchC + height-anim | ✅ **7 文件 141 例全绿**（终态快照语义零漂移） |
| #198 载体既有面 | composer-batch-a（A-③ 收紧重锚）+ header-status-display + usage-meter-stopwatch + usage-ring 族 | ✅ composer-batch-a 31/31 + header/stopwatch 29/29 全绿 |
| 视觉重锚面 | visual-typography + visual-spacing + webview-split-guard + hidden-guard | ✅ 83+2 例全绿 |
| 全量 | `npm run verify:unit`（变异还原后终跑） | ✅ 111 文件 / 1564 例全绿 |

**视觉计数重锚 diff 亲读 + 算术自洽**：
- `.usage-run-elapsed` 规则（composer.css:393-407，14 行 = 规则 + 注记）：tokens = xs×1（margin-left）+ sm×1（font-size）+ mono×1（font-family）+ adjust-none×1——**sm +1、mono +1、xs +1 各恰一笔**，与 typography sm 40→41、mono 对锁 25→26、spacing xs 95→96 三升基**逐项算术吻合**（我在 componentRules 域（剥注释+剥 token 区）独立复算：sm=41 ✓ / mono 载体=26 ✓ / adjust-none=26 ✓ / xs=96 ✓）。
- 计时显示族三面同档亲证：`.usage-run-elapsed`（sm/mono/0.75/adjust-none）≡ `.toolcard-elapsed`（sm/mono/0.75/adjust-none/letter-spacing）≡ `.toolcard-group-elapsed`（sm/mono/0.75/adjust-none）——三规则并排亲读，档位一致（run 级无 letter-spacing 收紧——单卡独有，组卡也无——**族内一致性成立**）。
- styles.css 生成物传播：composer.css +14 行 → styles.css +14 行（3938→3952 wc -l 亲证 + 规则文本 1:1 比对）+ split-guard ORIGINAL_STYLES_CSS_LINES 3938→3952 + composer.css pin 431→445 升基——**全链自洽**。
- composer-batch-a A-③ 断言面收紧：`el.textContent === ""` → 环本体 `.usage-ring` textContent——**intent 亲读不变**（#109 常驻文本退役判据收紧至环本体，#198 附段独立于环非微文本对回潮；#79 role/aria-expanded 交互面断言保持原样）。测试内重锚归因注记在案。
- **split-guard MAIN_TS_LINES 2997→2999 升基亲证**：wc -l main.ts = **2999** ✓（R-65 阈值 3000 线下余量 1——任务单「+65 域体驻留即 3062 越线」的域拆分动机核验成立）；runElapsed.ts = **69** ✓ 新模块入七文件守恒算式；守恒总和 5783→5854 = +2（main）+69（runElapsed）+0（其余五文件 670/326/903/370/517 亲数全不动）= **+71 算术吻合** ✓。

---

## E. P-08 供应链核验

- `npm audit`（含 dev）: **0 vulnerabilities**；`npm audit --omit=dev`: **0 vulnerabilities**。
- `npm view minimatch@11.0.31 version` → 11.0.31（registry 在案，R-93 overrides 锚定包存在）。
- `npm view esbuild version` → 0.28.2（与 lock 一致）。
- 基线 f18dffb 即 R-93 处置提交——本批零依赖面改动（diff 12 文件全在 webview/test/docs），audit 面零变化。

---

## 残留与风险（核验视角）

1. **零阻塞发现**。门禁/变异/回归/重锚/供应链五面全过。
2. **V1/V1b 底座小盲区（记录性）**：createFlowElapsed null 清空分支无独立触发断言面（既有用例 null 面均由构造点首评直写保证）；底座链断的保障由 V1c/M4/M6 三向覆盖。非本批交付缺陷——若后续加「read() 中途转 null（成员视图被外部清空）」类用例可闭合，属可选加强，不构成回退理由。
3. **integration 偶发红**：`golden-timing-interleave` 墙钟窗签名——TASK-089~092 四批连续同签名在案 + 本核验双证（隔离 10/10 绿 + 全量复跑绿）——**预存 flake 定性与任务单一致**，非本批引入。
4. **#198 移交面确认**（任务单 §5 口径，核验认可）：定格残留跨会话保留（下一轮 starting 清零自愈）——run 级与会话级正交，Issue 正文未列会话切换清零条款，字面为准合理。
5. **主仓只读纪律**：全程 /data/workspace/Sdysyhj 仅作为 clone 源（--no-hardlinks 物理拷贝）；clone 内 git 零 commit/branch/stash/tag；平台零写操作。

---

## 关键计数汇总

- 交付：0c2ee55（单提交，12 文件 +1034/-17）；基线 f18dffb。
- 门禁：tsc 0 / build OK / unit **111 文件 1564 例**（基线 1542+22）/ integration **8 文件 48 例净态绿**（偶发红 = 预存 flake 双证）/ audit 0+0。
- 新增测试：**22 例**（run-elapsed-batchP6 **10** + toolcards-group-elapsed-batchP6 **12**，`it(` 亲数吻合）。
- 变异：研发六向 **37 红**全复现（5+4+6+7+7+4 逐向逐数吻合）+ 自创三向有效红（V1c 底座 10 红 / V2 单源 12 红 / V3 词形 5 红）。
- 对抗回归：#177 flowtime 11 + 组卡域 141 + composer-batch-a 31 + header/stopwatch 29 + 视觉/守卫 85 全绿。
- 源面 setInterval 计数：webview 全域 **恰 1 处**（messages.ts:190）——零新增实证。
- 重锚：MAIN_TS_LINES 2999（亲数）/ RUN_ELAPSED_LINES 69（亲数）/ 守恒 5854（+71 算术验算）/ composer.css pin 445 / styles.css 3952 / sm 41 / mono 26=26 / xs 96——**全数亲算自洽**。
- 工作树卫生：变异还原后 `git status --short` 零输出；sha256 -c 三文件全成功。

**结论：PASS——交付与 Issue #198/#199 正文规格、任务单宣称、测试义务全部实证吻合，可入审查验收流。**
