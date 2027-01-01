# 独立核验报告 ｜ 82c34ca（#219/#220 池架构行为两连，TASK-107）｜ 批 P14 r53（fresh context）

> **核验角色**：独立核验 Agent（fresh context——与研发/总调度零共享上下文）。**核验对象**：交付提交 `82c34ca`「fix(arch): #219/#220——批 P14 池架构行为两连(TASK-107)」（tag `ready-for-verify-r53`，annotated 双证亲证——主仓 + 克隆 `git cat-file tag` 同指 `object 82c34caba57093991c722281cd43b49617ba834b`，type=commit，tagger 总调度 Agent 1798813263 +0800）；基线 = `e2aec0a`（82c34ca^，`git log` 亲证父提交）。**规格权威** = Issue #219 / #220 两张正文（匿名 REST 逐张亲取 HTTP 成功，state=open，全读——#219「新建会话中断运行中会话」现状/根因/方案/验收四节 + #220「LRU 驱逐中止后台运行会话」现状/根因/方案①②③/验收）；任务单 `docs/tasks/TASK-107-batchP14-poolguard.md` 仅作待核验声明清单（不采信）。
> **执行环境**：`/tmp/sdysyhj-verify-r53/repo`（`git clone --no-hardlinks` 主仓 → `git checkout ready-for-verify-r53`，HEAD=82c34ca 亲证）+ `npm ci --prefer-offline --no-audit --no-fund` rc=0（首跑成功零重试；allow-scripts 2 包 warn 非错）。全部测试/变异在克隆内执行（基线时光复现经 `git worktree` 独立目录 + node_modules 符号链接，源码零混态）；主仓 `/data/workspace/Sdysyhj` 全程只读（唯一产物 = 本报告；git 零写、零 stage、零 stash，`git status --short` 全程为空净态）；未读 `.env`；禁 CPU 压力 worker；禁 MCP；变异 = /tmp 备份 → python/sed 精准变异 → 定向跑红 → `cp` 还原 + `sha256sum -c` 五文件核证。

---

## 总结论：**PASS（无保留放行）**

**判据**：两 Issue 验收标准逐项代码事实亲读成立（#219：①运行中新建 → 旧实例转非活动**零 abort**[池级 `newSession` 不经 `safeAbort` 路径——对照 piBridge 原路径亲读] + 后台事件流入池 active:false + #201 非活动活动快照可见进行态 + 新会话即刻可用[新实例入池设活动 + 五消息族快照回推]；②池上限/驱逐兜底在位[入池后 evictIfNeeded + 池满新建耦合用例]；③单实例形态零变化[守护用例锚 newSessions=1 + aborts≥1 + session_reset 事件链]；④单测 9 例新增；#220：①运行中实例驱逐豁免[复现场景 A 存活零 abort] + ②LRU 令牌随运行事件刷新[驱逐推迟至 run 结束] + ③全部候选在跑软界放行 + warn 留痕 + run 结束后向 ≤limit 收敛 + 驱逐日志在位 + 单测 4 例）；五门禁净态亲跑绿（tsc 0 / build ✅ / unit **125 文件 1738 例**[= 基线 1726 + 净 12 亲证] / integration 48——预登记 flake 签名四判据定性[**基线 e2aec0a 同签名红亲证 = 预存**，见 §A/尾注①] / audit 0）；写域对账 = **6 文件 = 5 M + 1 A**（name-status 亲数）与任务单 §0 逐字一致、越域零容忍亲证（webview/ + src/extension.ts + package.json + .gitignore 全空 diff）；**红先基线时光复现亲证**（基线 e2aec0a 检出 + tag 态两簿拷入盲跑 = **13 红 | 19 绿**——两 Issue 中断形态双双复现：#219 形态 `expected 1 to be +0`[aborts=1] ×3 + 池路径 API 未在位 TypeError ×7；#220 形态 `expected false to be true`[A 被逐] ×2 + `expected 1 to be 2`[无软界收敛] ×1）；**变异自证四向咬合**（研发三向[池路径回退红 ×2 / 豁免摘除红 ×4 / 令牌刷新摘除红 ×1] + 自创 #46 吞并信号破坏向红 ×1）+ 还原 sha256 五文件核证 + 定向复绿 32/32；既有池语义回归全绿（bridgePool 16→25 / panel-bridgepool 4→7 / panel-routing-batchP8 6/6 / host-model-commands #138 4/4）；rekeyActive 退役方法零残留（grep 命中仅注释 ×3）；#200 验收③反面口径修订三面注释同步亲证；tag 双证 + 门禁表一致 + #138 承接链语义等价亲读对比成立。**本核验未发现实现缺陷**；观察项 6 项如实登记（见尾注），均不影响结论。

---

## §A 门禁净态（全部亲跑，克隆 82c34ca tag 检出态）

| 门禁 | 命令 | 亲跑结果 | 研发自述（tag/任务单 §3） | 一致性 |
|---|---|---|---|---|
| typecheck | `npx tsc --noEmit` | ✅ 零输出 0 错（rc=0） | tsc 0 | ✅ |
| build | `npm run build` | ✅ rc=0（⚡ esbuild 131ms；media/main.js 3.1mb / main.css 339.2kb——gitignore 构建产物不入提交） | ✅ | ✅ |
| unit | `npx vitest run test/unit` | ✅ **125 文件 / 1738 例全绿**（57.13s；= 基线 1726 + 净 12：bridgePool +9[16→25] + panel-bridgepool +3[4→7]，it 标题差集亲数） | 125 文件 1738 例[1726+13−1] | ✅（算术与差集双证） |
| integration | `npx vitest run test/integration` | ⚠️ **8 文件 / 48 例——全量轮 ×8 = 3 红 5 绿**（红轮 2 轮留痕全量日志 + 首轮红未重定向[失败数形态一致 1/48，推定同签名如实登记]）；红例 = `ui-golden-dom > golden-timing-interleave > 外部修改横幅出现 → 刷新消失 → 零复发；#D-01 窗口` / `Error: waitFor 超时：刷新确认 toast`（ui-golden-dom.test.ts:105）——**四判据定性 = 预存 flake 非本交付回归**（①同例同错误文本与 P10/P13 预登记签名逐字一致；②顺序全量绿轮存在 ×5；③隔离复跑绿 10/10；④**基线 e2aec0a 同环境同签名红亲证 1/3 轮——预存性铁证** + 零因果链亲读[本批 diff 域 = src/bridge 两文件 + src/panel/chatPanel.ts + test/unit 两簿；golden-timing 用例 = SessionFileWatcher 轮询/toast 时序窗——piBridge 本批唯一改动 = :585-606 新增 applyNewSessionDefaults，toast 源 :628 零触碰；该用例不涉池/新建会话路径]） | 48 例全绿（研发轮 flake 零出现） | ✅（绿态可达 + 预存定性；环境分布差见尾注①） |
| audit | `npm audit --no-fund` | ✅ found 0 vulnerabilities（rc=0） | 同 | ✅ |

## §B diff 写域对账（`git diff e2aec0a..82c34ca --stat`：6 文件，738+/53−）

实际改动（name-status 亲数）：**A×1** = `docs/tasks/TASK-107-batchP14-poolguard.md`（120 行任务单）；**M×5** = `src/bridge/bridgePool.ts`（+113：#220 豁免 + 令牌刷新 + #219 池路径 newSession + rekeyActive 退役）/ `src/bridge/piBridge.ts`（+22：applyNewSessionDefaults 最小面——唯一 hunk）/ `src/panel/chatPanel.ts`（+39：newSessionWithDefaultModel 池形态分流 + 快照链 + 合成 session_reset）/ `test/unit/bridgePool.test.ts`（+343）/ `test/unit/panel-bridgepool.test.ts`（+154）——**与任务单 §0「5 改 + 1 新建 = 6 文件」逐字一致**。**越域零容忍亲证（全空 diff）**：`git diff e2aec0a..82c34ca -- webview/ src/extension.ts package.json` = **0 行**；`-- .gitignore` = **0 行**；单提交区间（e2aec0a..82c34ca 恰 1 commit）亲证。panel-routing-batchP8.test.ts 快照/非活动断言面零涉及零改（name-status 零命中）。

## §C #219 池路径化亲证（file:line）

- **BridgePool.newSession() 形态**（bridgePool.ts:157-178）：`async newSession(): Promise<PiBridge | null>`——disposed throw（:158）；**#46 池域在途标志**（字段 :63，守卫 :159-162：在途重复触发 → debug 留痕 + **返回 null = #46 吞并信号**）；`createBridge({})` 起新实例（:166——与池外冷启/activateInitial 缺省 resume 同源形态）；`await bridge.start()`（:167）；`await bridge.applyNewSessionDefaults()`（:168——模型面等价承接单点）；**主键承接** `bridge.currentSessionId.length > 0 ? … : __new-${this.tick()}`（:169-170——池时钟注入 now()，空号过渡临时键）；`registerEntry(bridge, sessionId)` 入池 + `setActive` 指针换向（:171 → :223）；`evictIfNeeded()` 保上限兜底（:172）；入池 info 日志（:173-175）；**finally 复位在途标志**（:176-177——成功/失败均复位）。
- **旧活动实例零 abort（对照 piBridge 原路径亲读）**：piBridge.ts:549-584 `newSession()` 原路径 = `beginSessionOp` 守卫（:550）→ **`await this.safeAbort()`（:554——单实例「safeAbort 先杀 run」语义源头）** → `client.newSession()` RPC（:556）→ 内联 thinkingDefault 后置应用（:563-570）→ `refreshState(true)` + `refreshHistory` + toast（:578-581）——**本批零触碰**（piBridge diff 唯一 hunk = :585-606 新增 applyNewSessionDefaults）。池路径 `newSession` 全程不引用 safeAbort/newSession RPC——池级用例断言 `fakeOld.aborts === 0` + `fakeOld.newSessions === 0`（bridgePool.test.ts:518-521 亲读）。
- **分流判据亲读**（chatPanel.ts:1180-1189）：`if (this.isPool) created.bridge = await this.pool.newSession()`；`else await this.requireBridge()?.newSession()`（单实例原路径字面保持）——**池形态走池路径 / 单实例形态原路径保持**。
- **面板池分支**（chatPanel.ts:1190-1212）：`created.bridge !== null` 门控——①`pushActiveBridgeSnapshot(newPoolBridge)`（:1199）→ **五消息族快照回推**（定义 :603-610 亲读：session_reset/model_info/usage_info/run_state/history_loaded——routeSwitchSession 冷启同源面）；②`handleSessionListEvent({kind:"session_reset", sessionId, name})`（:1202-1206）→ **合成 session_reset 单源承接**（:559-570 亲读：activeSessionAuthoritative 权威承接 + #62/R-52 F-3 shell 在途守卫复位 + pushSessionsList 权威 active 归位）；③toast「已新建会话（旧会话已保留）」同文案（:1207）；④`pushBackgroundActivitySnapshot()`（:1211——#201 非活动活动快照：旧实例运行态入 session_activity 帧，用例断言 p14-a=streaming + settled 后末帧收敛 idle，panel-bridgepool.test.ts:337-366）。
- **rekeyActive 退役核**：`grep -rn "rekeyActive" --include="*.ts" src/ test/ webview/` 命中**仅注释 ×3**（bridgePool.ts:303 / chatPanel.ts:1195 / bridgePool.test.ts:19 头注）——**方法零残留**；单测移除对账 = it 标题差集亲数（基线独有 2 = 「LRU 回收运行中非活动实例 → abort 先行」[旧④锚，随 #220 口径修订改锚] + 「rekeyActive：new_session 后主键平移」[⑥ 退役例]；tag 新增 11）——16→25 与任务单「+10 新 −1 退役 + ④ 改锚」账目双口径吻合（16 − 2 + 11 = 25 = 16 + 10 − 1，改锚例计法差）。

## §D #220 豁免组合亲证（file:line）

- **① evictIfNeeded 候选过滤排除运行中**（bridgePool.ts:248-257）：候选 = `e !== this.active && !isRunning(e.bridge)`（:250——`isRunning` 模块级共源判据 :272-276：starting/streaming，getRunState 实例内存读零 RPC 零抛）；**全部候选在跑 → 软界突破放行 + logger.warn**（:251-257：`池超上限且无可驱逐候选（…软界突破放行，宁超限不打断后台 run）：池规模=x/y` + break）——放行路径亲读 + 用例断言 warn 留痕 + 池规模暂超上限 + **run 结束后向 ≤limit 收敛**（收敛路径测试亲证：bridgePool.test.ts:781-806——settled 后下一次入池驱逐收敛 size=1）；驱逐日志改文「LRU 驱逐最旧空闲实例（运行中实例豁免[Issue #220]）」（:265-267）。**dispose 停链 abort 保持亲证**（:280-298 disposeEntry 函数体零改动：starting/streaming → `await entry.bridge.abort()` 先行 + dispose 兜底——**LRU 驱逐停链语义不破**：驱逐路径经候选过滤后恒空闲，abort 分支仅全池 dispose[deactivate 停链]面达，注释 :276-279 亲读 + dispose 停链用例[运行中实例 abort 先行]全绿）。
- **② LRU 令牌随运行事件刷新**（bridgePool.ts:210-214，registerEntry 事件监听器）：事件到达时 `if (isRunning(entry.bridge)) entry.lastActiveAt = this.tick()`——判据 = 事件到达时点实例运行态，**含非活动后台 run**（isRunning 不含 active 条件——监听器为逐实例注册，非活动实例事件同样触发）；**idle 终帧零刷新语义亲读**（:210-212 注释 + 代码：run_state:idle 终帧时 isRunning=false → 零刷新，老化随 run 自然结束恢复）；用例亲证（bridgePool.test.ts:749-779：切离后流式事件刷新令牌 → 驱逐推迟至 run 结束、被逐者 = 真正最旧 s2）。
- **③ #200 验收③反面口径修订三面注释同步**：bridgePool **头注释**（:6-10：`回收最久未活动的**空闲**实例（Issue #220 批 P14：运行中实例[starting/streaming] 驱逐豁免——后台 run 继续至自然结束…软界突破放行 + 警示日志）`）+ **evictIfNeeded 注释**（:241-247：`#200 验收③反面口径随 #220 修订`）+ **disposeEntry 注释**（:276-279）三面代码注释同步 + **任务单** §1 落点行/§4「口径修订登记」+ 对应旧断言用例改锚（④「LRU 候选含运行中实例 → 运行态豁免」:375-397 零 abort 零驱逐 + 改逐下一最旧空闲 + 驱逐日志断言）——**三面同步亲证成立**。

## §E 红先复现口径核（基线时光复现——优先路径亲证）

**方法**：克隆内 `git worktree add /tmp/sdysyhj-verify-r53/baseline e2aec0a`（HEAD=e2aec0a 亲证，node_modules 符号链接同版本零混态——package.json 两态同版零 diff 亲证）→ tag 态两簿（bridgePool/panel-bridgepool）拷入基线（tracked 随检出移除，拷回即实现前盲测态）→ `npx vitest run test/unit/bridgePool.test.ts test/unit/panel-bridgepool.test.ts`。

**结果**：**13 红 | 19 绿（32 例）**——红构成（错误文本亲录）：
- **#219 池级**：`TypeError: h.pool.newSession is not a function` ×7（池路径 API 未在位——#219 describe 全员）；
- **#219 复现形态（两中断形态之一——run 被杀）**：`AssertionError: expected 1 to be +0` ×3（panel 复现场景 fakeA.aborts=1[Issue 现状「当前回复被中止」实测形态] + 串扰用例连带 + 修订④）；
- **#220 复现形态（两中断形态之二——A 被驱逐）**：`AssertionError: expected false to be true` ×2（has(sid(1))=false——A 运行→切 B/C/D 冷启触发驱逐被逐 + 令牌未刷新）+ `AssertionError: expected 1 to be 2` ×1（无软界放行收敛）。

**与自述对账**：任务单 §2 自述「12 红 | 19 绿」——实测 **13 红**（+1 = 「旧实例后台事件零消息帧串扰」用例，同为 `expected 1 to be +0` aborts=1 形态——红先计数差如实登记，见尾注②）；两 Issue 复现场景**双双红先复现**（#219 运行中新建被杀 / #220 A 运行→切 B/C/D 被驱逐）——达「基线检出 + 新测试时光复现」级。

## §F 变异自证（P-10——全部克隆内：/tmp/sdysyhj-verify-r53/mutbackup 备份 + sha256 manifest → python/sed 精准变异 → 定向跑红 → `cp` 还原 + `sha256sum -c` 核证）

| # | 变异形态 | 定向跑结果 | 复现研发自述 |
|---|---|---|---|
| MUT-① | **池路径分流回退**（chatPanel 池分支 `created.bridge = await this.pool.newSession()` → `await this.requireBridge()?.newSession()`） | **红 ×2**：panel 复现场景（`expected 1 to be +0`——aborts=1 旧 run 被杀形态回归）+ 串扰用例连带（活动指针未换向 → 非活动静默面破坏，streamKinds 1≠0） | 自述 1 红——**计数差**：部分回退形态下串扰用例同源连带（同为 kill 形态面），登记尾注③ |
| MUT-② | **#220 豁免判据摘除**（evictIfNeeded 候选过滤移除 `&& !isRunning(e.bridge)`） | **红 ×4**：修订④（运行中实例被逐+abort）+ 池满新建耦合（s1 被逐）+ #220① 复现（A 存活断言破）+ #220③ 软界（仍驱逐收敛 1≠2） | ✅ 4 红逐例吻合 |
| MUT-③ | **令牌刷新摘除**（registerEntry 监听器删 `if (isRunning) → tick` 块） | **红 ×1**：#220②（A 按切离时点老化被逐——has(sid1)=false） | ✅ 1 红吻合 |
| MUT-④（**自创**） | **#46 吞并信号破坏**（newSession 在途守卫摘除——早期 return null 删除，重复触发不吞并） | **红 ×1**：#46 防重入池域承接例（`expect(second).toBe(null)` + 零二次 spawn 断言破——吞并信号面承载性实证） | 自创向（任务书建议「#46 吞并信号破坏[null 路径断言红]」采纳并咬合） |

**还原核证**：每向变异后 `cp` 备份还原 + `sha256sum -c /tmp/sdysyhj-verify-r53/p14-orig.sha` 五文件（bridgePool/piBridge/chatPanel/两测试簿）全「成功」×4 轮；终局 `git status --short` = 空 + 定向复跑 = **32/32 绿**（bridgePool 25 + panel-bridgepool 7）。变异全程零 git stash（精确编辑对还原）。

## §G 既有池语义回归

- **计数对账**（it 标题差集亲数）：bridgePool.test.ts **16 → 25**（退役 2[旧④ abort 先行锚 + ⑥ rekeyActive 平移例] + 新增 11——#219 池路径 7 + #220 三 describe 3 + 修订④豁免例 1）；panel-bridgepool.test.ts **4 → 7**（新增 3 = #219 复现场景 + 串扰守护 + 单实例零变化守护）——**新增面语义核**逐条亲读（§C/§D 锚点）+ makePool 夹具改锚亲读（:84-110：池外冷启 fake 状态残留清零[nextSessionFile 置 null] + freshStart/thinkingDefault 注入面——FakeRpcClient 零改动，diff name-status 零命中佐证）。
- **单实例形态零变化（守护用例锚逐条亲读）**：panel-bridgepool.test.ts:126-135（单实例 switch_session → 既有 bridge.switchSession RPC 通道 + session_reset/history_loaded 事件回推——池路由零介入）；:137-150（**批 P14 新增守护锚**：单实例 new_session → `newSessions === 1`[RPC 通道] + `aborts ≥ 1`[safeAbort 先止当前 run——单实例语义保持] + session_reset 事件链在位）；bridgePool.test.ts:478-501（⑥ 向下兼容：单 PiBridge 直构造池零介入锚）。
- **#201 快照面回归**：panel-routing-batchP8.test.ts **6/6 绿**（定向复跑亲证）；#200 ①~⑥ + dispose 停链 + 事件流入 + 配置项（默认 3/maxActive 钳制/extension.ts 装配锚/package.json 声明锚）全绿（含于 1738）。
- **#138 默认模型回归**：host-model-commands.test.ts #138 describe **4/4 绿**（三路径：命中 setModel / 未命中回退+一次性提示 / 空配置零动作）。

## §H 交付物完备性（FR 追溯/门禁表/tag 双证/#138 承接链）

- **tag 双证**：主仓 + 克隆 `git cat-file tag ready-for-verify-r53` 同指 `82c34ca`（annotated，type=commit，tagger 总调度 Agent）——tag message 自述六项逐项亲证：四门禁（1738 ✓ / 48 顺序[绿态可达 + 预存 flake 定性，尾注①] / tsc 0 ✓）；红先 Issue 复现口径双跑 ✓（§E 基线时光复现）；变异三向红 1/4/1（实测 2/4/1——MUT① 计数差登记尾注③）；rekeyActive 退役注释留痕 ✓（§C）；单实例形态零变化守护锚定 ✓（§G）；#200 验收③口径修订三面同步 ✓（§D③）。
- **门禁表一致**：任务单 §3 四门禁 vs §A 亲跑——typecheck/build/unit/audit 逐字一致；integration 研发自述「flake 零出现」与本核验环境出现（3/8 轮）为环境分布差（预存定性成立不影响一致性结论，尾注①）。
- **FR 追溯**：FR-SESS-01（新建会话 P0——命令/按钮新建 + 旧会话落盘保留：池路径两入口单源 newSessionWithDefaultModel + 旧实例池内保留后台跑 ✓）；FR-SESS-03（继续会话 P0——池内切换/池外冷启完整恢复：#200①② 回归绿 + panel-routing-batchP8 6/6 ✓）；FR-SESS-06（单活动会话 P0——池活动指针单活动 + 非活动聚合快照为侧栏运行态可视非并行标签，口径保持 ✓）；FR-SESS-02/04（列表/命名——零触碰回归绿）；#138（默认模型——host-model-commands 4/4 + 池路径 thinkingDefault 等价承接）/#201（非活动活动快照——串扰守护 + 末帧收敛）/ #46（防重入——池域承接 MUT④ 咬合）关联面回归全绿。
- **#138 默认模型承接链（applyNewSessionDefaults 与 newSession 后置语义等价性——亲读对比留痕）**：
  - **thinkingDefault 面**：piBridge.newSession 内联后置（:563-570：`options.thinkingDefault && length > 0` 条件 → `setThinkingLevel` 透传 → 失败仅 `logger.warn` 不阻断）↔ applyNewSessionDefaults（:594-607：**同条件字面** → **同 setThinkingLevel 调用** → **同 warn 文案与不阻断语义** → 成功后 `refreshState()` 刷新快照[thinkingLevel 字段单源——快照合成面读值；newSession 域为 refreshState(true)+refreshHistory 视图重建链的一部分]）——**语义等价亲读成立**；用例锚（bridgePool.test.ts:563-600）：`setThinkingLevels == ["ultra"]`（原样透传）+ `getStates == 2`（start 首刷 + 应用后刷新——**零额外 RPC** 对照 `getStates == 1` 空配置）+ 冷启/启动首实例零后置应用对照（fakes[0]/fakes[1] setThinkingLevels 空）+ 失败仅 warn（「应用 thinkingDefault 失败」留痕 + 新会话照常建立）。
  - **sdysyhj.defaultModel 面**：chatPanel.applyDefaultModelAfterNewSession（:1229-1257）**零改动**（本批 chatPanel 唯一 hunk 止于 :1213 调用行亲证）——池路径下 `requireBridge()` 归活动指针 = 新实例，setModel 通道两入口语义自动承接（两域分工：桥构造期 thinkingDefault 面归 applyNewSessionDefaults、defaultModel 应用归面板 setModel 通道——任务单 §1 定夺与代码事实一致）。

---

## 尾注（发现/偏差/待定性——如实全列）

**发现汇总**：**无实现缺陷发现**（两 Issue 验收标准逐项代码事实成立 + 四向变异咬合 + 红先基线时光复现两中断形态双证 + 既有池语义/单实例形态/协议面回归全绿）。

**观察项/偏差（非缺陷，如实登记）**：
1. **integration flake（预登记签名，四判据定性成立）**：`ui-golden-dom > golden-timing-interleave > 外部修改横幅出现…「waitFor 超时：刷新确认 toast」`——与 P10/P13 预登记签名逐字一致；本核验环境 tag 态全量 ×8 = 3 红 5 绿（红轮中 2 轮留痕全量日志同例同错文案；首轮红未重定向留存，失败数形态一致 1/48 推定同签名如实登记）+ 隔离复跑 10/10 绿；**基线 e2aec0a 同环境同签名红亲证 1/3 轮 = 预存铁证**；零因果链亲读（golden-timing 用例 = SessionFileWatcher 轮询/toast 时序窗，非池/新建会话路径；piBridge 本批唯一改动 = :585-606 新增方法，toast 源 :628 零触碰）。研发自述「本轮零出现（flake）」与本核验环境出现为环境分布差（P13 尾注①同构——tag 态红率高于基线的 bundle/worker 时序假说，统计性观察非因果实证）——**不影响绿态可达与预存定性结论**。
2. **红先计数差**：任务单 §2 自述「12 红 | 19 绿」——本核验基线时光复现实测 **13 红 | 19 绿**（多出 1 = 「旧实例后台事件零消息帧串扰」用例，同为 `expected 1 to be +0`[aborts=1] kill 形态——红面构成与两中断形态复现不受影响；归因假说 = 研发红先轮与最终簿版本间计数口径差，不影响红先义务成立性判定）。
3. **MUT-① 计数差**：任务单自述变异①「panel-bridgepool 复现场景 1 红」——本核验同形变异（池分支调用行回退）实测 **2 红**（复现场景 + 串扰用例连带：部分回退下活动指针未换向，非活动静默面同源破坏）——变异形态等效（kill 形态红面成立），计数差如实登记。
4. **#46 吞并路径下默认模型应用仍执行（预存语义，本交付零引入零扩大）**：newSessionWithDefaultModel 的 `sessionCreated = true` 于吞并路径（pool.newSession 返回 null / piBridge beginSessionOp 拒绝）照常置位 → `applyDefaultModelAfterNewSession()` 执行（listModels/setModel 落在指针未动的原活动实例）——**基线 e2aec0a 同函数同构亲证**（单实例吞并路径同执行）；函数头注释「失败/防重入吞并零应用」与实现不一致为**预存注释口径**（两态同构，池路径行为与单实例路径等价保持——「单实例形态行为零变化」验收不受影响）。建议后续批澄清注释或补吞并零应用守卫（独立小项，非本批验收域）。
5. **`__new-{ts}` 空号过渡承接边界（待定性，低风险）**：池路径新建会话空号窗口（currentSessionId 空串）下池条目以 `__new-{ts}` 临时键注册；后续权威归位机制 = 面板侧 activeSessionId 承接（chatPanel.ts:560-570 session_reset 权威值）——**池键无事件驱动 rekey**（基线 rekeyActive 亦仅一次性平移，无事件驱动归位；本批退役后注释「后续权威承接归位」沿该口径）——即空号条目在切换回访时按会话文件 id 池内不命中 → 冷启新实例（旧 `__new-` 条目经 LRU 老化退出）。**基线同构语义等价亲证**（旧平移路径 `__new-${Date.now()}` 同一空窗）——非本批引入；真机 pi 建号时点（首刷即有号）下窗口极窄，jsdom fake 场景有号——留待定性观察，不影响验收已断言面（主键承接/空号过渡两用例绿）。
6. **主仓净态**：主仓 `git status --short` 全程为空（较 P13 时代预存 `.gitignore` M 态更净——r52 后已收敛）；主仓零写纪律兑现（唯一产物 = 本报告）；克隆 `git status --short` 终局为空 + 五文件 sha256 核证全「成功」。

**待定性汇总**：①（flake 环境分布/研发轮零出现 vs 核验轮出现——统计性）/ ⑤（`__new-` 空号窗口真机时序）——均不影响验收标准已断言面的成立；②③ 为红先/变异计数差（形态面成立）；④ 为预存注释口径观察。

**结论重申**：**PASS（无保留放行）**。Issue #219/#220 交付实质成立：池路径新建会话（createBridge({}) 起新实例 + 指针换向 + 旧活动实例零 abort 后台继续 + #46 池域吞并 + 主键新会话号承接 + thinkingDefault 等价应用 + 五消息族快照回推 + 合成 session_reset 单源 + #201 非活动快照 + rekeyActive 退役）+ LRU 运行态豁免（候选过滤排除 starting/streaming + 全候选在跑软界放行 warn + run 后收敛 + 令牌随运行事件刷新 + 驱逐日志改文 + dispose 停链 abort 语义保持 + #200 验收③口径三面注释同步修订）；五门禁净态绿（125/1738、48 绿态 + 预存 flake 四判据定性、tsc 0、build、audit 0）+ 写域 6 文件零越域 + 红先基线时光复现两中断形态双证 + 变异四向咬合 + 既有池语义/单实例形态/#138/#201 回归全绿；无实现缺陷，观察项 6 项如实登记均不影响结论。批 P14 池架构行为两连交付验收通过。

**实际用时**：约 25 分钟墙钟（预算 60 分钟；含 npm ci、五门禁 + integration 全量 ×8 轮/隔离轮/基线对照 ×3 轮、6 文件 diff/name-status 对账、两 Issue 正文 REST 逐张亲取、bridgePool/piBridge/chatPanel 核心面 + 两测试簿全文走查、四向变异含备份/还原 sha256 ×4 轮核证、基线时光复现红先 13 红、flake 四判据定性、报告撰写）。
