# 批 O3 独立核验报告（交付 adfeb76：#178 计量秒表化 + #185 组卡跨消息聚合，TASK-087——8 张队列收官批）

- 核验角色：独立核验 Agent（研发规范「测试 Agent·核验阶段」，fresh context）
- 核验时点：2026-12-29 会话；预算 90 分钟，实际用量约 70 分钟，无断点
- 执行环境：`/tmp/sdysyhj-verify-r37/repo`（`git clone --no-hardlinks` → `git checkout ready-for-verify-r37` → `npm ci --prefer-offline --no-audit --no-fund`）；
  交付 = **adfeb76**（= ready-for-verify-r37 HEAD，`git rev-parse` 亲证）；基线 = **92e857b**（= adfeb76^，含并行会话 R-91/R-92 在途提交）；三角测量第三锚 = **72a744d**（批 O2 代码态，git worktree 独立检出亲跑）
- 主仓零接触（只读源）；零平台写操作（#178/#185 两张正文 = 无 token 公共只读 GET 复核，`issue178.json` / `issue185.json` 亲取留档 /tmp/sdysyhj-verify-r37/）
- 唯一产物 = 本报告。变异全程在 /tmp 克隆内，逐轮 sha256 备份→变异→定向跑→还原核证；收工 `git status --short` 干净、HEAD adfeb76 未动、两核心文件 sha256 与交付态逐字节相等（`d129eab5…` / `b9293bb3…`）

## 1. 总结论

**PASS（交付 adfeb76 准予放行）**——两张 Issue（#178/#185）全部验收标准逐条亲证成立；门禁六面亲复跑全绿（integration 1 例负载敏感 flake 为**预存面**：并行负载下交付与基线 92e857b **同测试同断言同频红**（3/3 vs 3/3），单文件重跑恒绿，fixture 零 usage_info/run_state 事件——#178 外推面在该域结构性不激活）；研发 P-10 变异七项**全数复现**（含 M2 单机制不红→M2b 契约级双摘除红的演练-分析-复证闭环，M2 首跑不红形态亲证成立）+ 自创 3（V1 语义纪律破坏 / V5 停摆窗常量漂移 / V2 展开态记忆摘除）**全红**；基线漂移三角测量独立复核成立（72a744d=1396 → 92e857b=1397 → adfeb76=1421，per-file diff = **恰两新建文件**，存量 98 文件计数零改动）；写域/行数 pin/i18n 零新增键/主钩零触碰全部亲证。发现 2 项非阻塞观察（§7-O2 重 finalize 窄路径计数虚增——**研发残留声明③「自洽」部分失实**，附探针证据；§7-O1 预存 flake 移交建议），无阻塞项。

## 2. 权威规格复核（Issue 正文两张全文——无 token 公共只读 GET）

`curl https://api.github.com/repos/tecaccc/Sdysyhj/issues/{178,185}` 亲取，两张均 **open**，标题/正文全文复核：

- **#178**（open，「计量表秒表化：运行期按实测速率连续走秒（usage 样本到达校正）」）：来源 = 人类 2026-12-25 指令在案；方案 5 点（①速率外推走秒 rAF 自续环 ②权威校正/超 Shoot 回落 snap ③防虚增三纪律（null 不外推/30s 建议停摆/封顶包络）④语义纪律（外推仅弧视觉三属性，valuetext/title/信息卡恒权威）⑤空态/回落/会话切换/定格零变化）；验收 5 条。→ 与交付逐点对照全部兑现（§4.1）。
- **#185**（open，「工具组卡跨消息聚合:run 内虚拟块序列分段(text 打断语义,人类定夺)」）：来源 = 人类 2026-12-28 反馈 + **text 打断 B 口径人类定夺**在正文留痕；方案 6 点（①跨消息虚拟块序列/text 打断 B 口径/thinking 折入/≥2 成卡 ②组卡头跨消息延续 ③消息语义边界保留（纯展示层）④finalize 时机/流式零分组 ⑤终轮排除 ⑥历史重放同口径）；验收 6 条。→ 全部兑现（§4.2）。

任务单 TASK-087 修向/落点与 Issue 正文及实际 diff 三方一致（「帧环合并」「停摆窗 30s 字面」「DOM 归属 = 段宿主」「快照冻结」「卡实例复用」五处研发定夺均有留痕且不违背正文授权自由度——#185 方案 3「DOM 归属设计自由度留研发定夺留痕」字面）。

## 3. 门禁亲复跑（A 面——全部亲跑，不采信自述）

| 门禁 | 命令 | 结果 |
|---|---|---|
| typecheck | `npx tsc --noEmit` | ✅ exit 0，零输出 |
| build | `node esbuild.mjs` | ✅ exit 0（130ms；messages.css +8 行 `.message.flow-aggregated` 重拼传播入 styles.css，split-guard ④ 新鲜度断言随全量 unit 绿） |
| unit | `npm run verify:unit` | ✅ **100 文件 / 1421 例全绿**（44.8s） |
| integration | `npm run verify:integration` | ⚠️ **8 文件 / 48 例**：首跑 1 红（红项 = `golden-timing-interleave > 外部修改横幅出现 → 刷新消失 → 零复发（#D-01 窗口）`）；二次全量绿；单文件定向跑（ui-golden-dom 10/10）恒绿。**预存负载敏感 flake 判读亲证**：交付与基线 92e857b **并行对跑 3 轮各 3 红、红项同名同断言**（`waitFor 超时：刷新确认 toast`——真实 SessionFileWatcher 50ms 轮询 + 真实定时器墙钟窗在并行负载下饿死）；fixture `golden-timing-interleave.jsonl` grep usage_info/run_state = **0 命中（exit 1）**——本批两域在该测试域结构性不激活。非本批引入 |
| 裸跑 | `npx vitest run`（无参） | ✅ **108 文件 / 1469 例全绿**（= 100 unit + 8 integration；R-25 收集面收敛维持） |
| audit | `npm audit` | ✅ found 0 vulnerabilities |

## 4. 核心面深验（B 面）

### 4.1 #178 计量表秒表化（usageMeter.ts +62——全部锚点亲读）

| 设计点 | 亲证（锚点/命令） | 结果 |
|---|---|---|
| ① 速率外推走秒 | `usageExtrapIncrementPercent`（:318-330）单源纯函数（`liveSpeed × 100/窗口 × 自最近样本经过`，**非累加**——帧丢失/长帧间隔下增量恒 = 速率 × 真实墙钟）；消费面恰 2 处（帧环 :359 + rebase :408，grep 亲证无第三泄漏口）；帧级断言 ①：80ms 帧 0.08%（2000 tok/s ÷ 200k 窗 = 1%/s）三步单调 + 总量 = 速率 × (400+3×80)ms | ✅ 帧级数学第一性复核成立 |
| ① 追赶/外推共乘单帧环 | `scheduleUsageArcChase` → `scheduleUsageArcFrame`（:341-365）：单 `usageArcRaf` 句柄双驱动；`!chasing && !walking` 早退 = 静止零开销；结构锚测试 ②：弧驱动域（剥注释）零 setInterval/setTimeout + rAF 在位 | ✅ 单环 + 零定时器 |
| ② 权威校正 | rebase 块（:402-412）：样本到达 `setTarget(display+旧样本外推增量)+snap` 以屏上有效显示值为新起点——**重定不回跳**（测试 ② 低估路 atArrival ≈ before 断言）；随后 `lastUsageSample` 更新增量归零（handleUsageInfo 内 refreshUsage 先行 → 样本后更，调用序亲读）无双重计数；超 Shoot（显示 > 权威）走既有 else snap 分支——判据/渲染零改动即得（测试 ②：42_000 → 立即落 21） | ✅ 两路语义零冲突 |
| ③ 防虚增三纪律 | 三零路径（非 running/liveSpeed null/无样本/同拍 ≤0——函数首四行亲读）；`USAGE_EXTRAP_STALE_MS = 30_000` 导出常量（Issue「建议 30s」字面采纳）；停摆 = 双机制互补（帧环 walking 门控 + 增量 min 裁窗封顶）——测试 ③：null 单样本零走秒（25 恒定）/ 跨 30.5s 冻结 + 包络 ≤ 权威 14% + 30% = 44% / idle snap 14 后零变化 | ✅ 三纪律 + 包络 |
| ④ 语义纪律 | `renderUsageArc`（:332-341）= 三属性（valuenow/tier/dashoffset）单源；valuetext 恒 `formatContextUsage(totalTokens…)` 权威（:391-399）、title 恒 `usageTitleText(totalTokens)`、`renderUsageCard` grep display/Arc/extrap **零命中**（信息卡权威三面无泄漏口）；测试 ④ 抽查断言：走秒在途 valuetext = `"28.2k / 200k (14%)"`、title 含 `"28,192"` | ✅ 视觉三属性外推、三口恒权威 |
| ⑤ 既有路径零变化 | freeze/snap 钩体（`freezeUsageSpeedOnRunEnd`/`snapUsageMeterOnRunEnd`/`resetUsageSpeedBaseline` :462-478）diff **零触碰**；**main.ts 不在本批 diff 文件清单**（9 文件 diff stat 亲证——setRunState 调用链结构未动）；空态分支 reset + `cancelUsageArcFrame`（改名升格双撤，体零逻辑变化）；smooth-counter.test.ts ③ 既有 7 例断言面 diff 零改动（仅 beforeEach +starting 复位序 +6 行，断言未动）——隔离性修复归因复核成立（fake 时钟重基 + 残留样本 → 幻速率的机制链与 diff 注记一致） | ✅ 既有 7 例全绿 + 断言零改动 |

### 4.2 #185 组卡跨消息聚合（messages.ts +305——全部锚点亲读）

| 设计点 | 亲证（锚点/命令） | 结果 |
|---|---|---|
| 1 跨消息虚拟块序列 | `flowAppendToolTurn`（:371-394）finalize 冻结 `ToolTurnBlockDisposition` 快照（member/flat）+ `flowRelayoutToolRun`（:402-461）跨消息分段：flat 即断段（text B 口径/错误中止卡 #89/展开豁免/未知块）；阈值 `TOOL_GROUP_MIN_RUN = 2`（:147 导出亲证）；测试 ①：JSONL 真实形态 `[tool][thinking,tool][tool]` 三轮一卡增量生长 1→2→3 + ② text 打断前后各成卡 + 1 工具段平铺四断言 | ✅ 四断言全绿 |
| 2 组卡构造单源 | `buildToolGroupCard`（:279-339）自 MessageView 私有方法升模块单源——单消息 `buildFinalNodes`（:1796）与跨消息协调器共源消费（grep 两消费点亲证）；chips 分布首现序计数 / 「思考 × N」跨消息计数（测试 ③ ×2）/ 末 toolcall 摘要 / `memberFrozenMs` 跨消息求和（测试 ④ 0.7+0.3=「1.0s」）；展开态 `toolGroupOpenByFirstMember` WeakMap 以段首成员视图锚定跨重建记忆（测试 ③ 重建后 open 延续 + toggle 标签「收起」） | ✅ 单源 + 跨消息语义延续 |
| 3 消息语义边界零改动 | **双通道分派同判据**（`message.role === "assistant" && message.toolTurn === true`）：finalize 重放路径（:1730-1732）与 #149 收养路径（:1766-1770）——分派点在 `this.blocks` 终稿回填（:1710-1722，#D-04 路由表）与 `adoptTiming` 计时交接**之后**，既有路径先行完成零改动；`toolcallStatus`（:1661-1669）按 toolCallId 遍历 blocks 就地更新（测试 ④ 组内成员卡就地更新两断言）；收养原根探针（`data-probe` 节点身份）随卡并入零重渲染；尾标 `tailMarkerEls` 随建随记殿后重排；视图 id `dataset.messageId` 构造路径未动 | ✅ 纯展示层聚合成立 |
| 4 聚合时机 + 流式零分组 | `flowAppendToolTurn` 仅两 finalize 挂点（grep 调用点亲证 = 2）；delta 路径（`appendArgsDelta`/`thinkingDelta` 等）diff **零触碰**（grep diff 空）；测试 ⑤：delta 期零组卡 + finalize 后成卡；卡实例复用缓存（:425-433 成员序列全等复用——收口段零 churn） | ✅ 事件驱动低频 |
| 5 终轮排除 / user 边界 | else 分支 `resetToolFlowAggregation()`（:1732）run 边界单源收口；测试 ④：终轮独立展示（fin1 不入卡）+ 两 run 两卡零混入 + user 回声边界 | ✅ |
| 6 历史重放 + 会话自愈 | 重放走同 finalize 序（`fromUiMessage` → finalize）；测试 ⑤ 实时/重放两路径一卡/成员序/chips/收隐面全等断言；会话切换自愈：`flowToolTurnViews.some(v => !v.root.isConnected)` 入口整链丢弃（:386-390）——测试 ⑦ 旧成员零混入；`resetToolFlowAggregation` 导出 = 测试/宿主复位钩子（main.ts 零接线——diff 亲证） | ✅ |
| ⑧ 展开豁免不传染 | `expandedToolCallIds` 快照判据（#89 粘滞）：测试 ⑧ 展开卡断段个体直出 + 后续工具照常成卡 + 展开卡不入新段卡 | ✅ |
| #129 既有回归 | 双通道：toolTurn 消息内双工具 = 虚拟段退化形态（测试 ⑥ 自宿成卡）+ 非 toolTurn 消息走既有 `buildFinalNodes`（测试 ⑥ 对照）——`buildToolGroup` 私有方法删除后共源零语义漂移（函数体逐字搬移，diff 前后对照亲读：仅两处形差——循环变量 `d` → `dpath`（升模块后避免遮蔽翻译函数 `d()`）+ WeakMap 展开态记忆两行新增，其余逐字相同） | ✅ |
| CSS 收隐 | `messages.css` +8 行 `.message.flow-aggregated { display: none }`（特异性论证：.message display:flex > UA [hidden]——类通道唯一可靠收隐；styles.css 生成物同步传播）；测试 ①② 双面锚（模块 + 生成物 regex） | ✅ |

### 4.3 基线漂移三角测量（独立复核——三锚全亲跑）

| 锚 | 状态 | unit 亲跑 | 判读 |
|---|---|---|---|
| 72a744d（批 O2 代码态） | git worktree 独立检出 | **98 文件 / 1396 全绿** | 派发基线「1396」吻合 |
| 92e857b（基线 = adfeb76^） | git worktree 独立检出 | **99 文件 / 1397 全绿**（host-input-batchM5 = **7**） | 并行会话在途提交 R-91 增 1 例（chatPanel.ts attachedImagePaths dispose——`git show 92e857b --stat` 亲证含 host-input-batchM5.test.ts +15 行） |
| adfeb76（交付） | 主克隆 | **100 文件 / 1421 全绿** | 净增 +24 |

**per-file JSON 对照**（vitest --reporter=json 两态落档 diff）：baseline → delivery 逐文件计数差 = **恰 2 行**（toolcards-crossmessage-batchO3 0→14、usage-meter-stopwatch 0→10）——「既有文件测试计数零改动」亲证成立；smooth-counter 17 / webview-split-guard 计数不变（重锚仅行数 pin 与隔离序，断言数守恒）。研发 §0 基线漂移叙述（1396 → +1 存量 → +24 净增 = 1421）**独立三角测量复核成立**。

### 4.4 写域与结构锚复核

- `git show --stat adfeb76` = **9 文件**（1 任务单 + 4 测试 + usageMeter.ts + messages.ts + 2 CSS），与任务单 §4「6 改 + 2 新建 + 本单」逐项吻合；**main.ts / motion.ts / src/ 零触碰**（diff 文件清单亲证）。
- split-guard 行数 pin 全实测相等：usageMeter **517** / messages.css **655** / styles.css **3765** / 六文件守恒总和 **5449**（2663+326+903+370+517+670 = 5449，node 亲算）。
- i18n 零新增键：`tool.group.thinking` 既有键复用（i18n.ts diff = **0 行**，`{n}` 插值跨消息计数）——残留声明①成立。
- `USAGE_EXTRAP_STALE_MS` 导出但门禁判据 = 测试侧字面量 `TEST_EXPECTED_STALE_MS = 30_000`（P-18 纪律——V5 变异亲证判据解耦有效）。

## 5. 变异自证（C 面——研发 7 向全复现 + 自创 3，全部亲做，逐轮 sha256 核证）

备份 → python 精确锚点变异 → 定向跑 → `git checkout --`/备份回拷 → sha256 对照（交付态哈希 `d129eab5…`/`b9293bb3…` 每轮后核证 match）：

| # | 变异（亲做形态） | 定向跑结果 | 与研发宣称对照 |
|---|---|---|---|
| M1 | #178 外推增量摘除（增量函数返 0） | **红 8/10**（含 ① 走秒帧级断言——宣称红点） | ✅ 一致（红面更广） |
| M2 | #178 停摆门控摘除（帧环 walking 判据去超窗项，**仅单机制**） | **不红 10/10 绿**——封顶包络（增量 min 裁窗）独立钉死可观测契约 | ✅ **「首跑不红」形态亲证成立**（双机制互补留痕非虚言） |
| M2b | #178 停摆纪律整体摘除（门控 + 封顶双机制：min 裁窗 → sinceSampleMs） | **红 1/10**（③ 停摆冻结断言——跨窗后继续走秒） | ✅ 契约级双摘除红，宣称红点精确命中 |
| M3 | #178 基点重定摘除（refreshUsage rebase 块删除） | **红 2/10**（② 低估爬升 + 超 Shoot 回落——回落误入 chase 旧基值） | ✅ 宣称红点域命中（② 两例均红） |
| M4 | #185 分段判据退化为消息内（每消息强制收口） | **红 10/14**（含 ① 跨消息一卡——宣称红点） | ✅ 一致 |
| M5 | #185 text 断段摘除（flat 不收口在途段） | **红 1/14**（② text 打断断言——精确命中） | ✅ 宣称红点精确命中 |
| M6 | #185 壳收隐摘除（flow-aggregated 恒不挂） | **红 5/14**（含 ① 壳收隐断言——宣称红点） | ✅ 一致 |
| V1（自创） | #178 语义纪律破坏（valuetext 改喂外推显示值） | **红 1/10**（④ valuetext/title 恒权威断言）——语义纪律断言具判别力 | 自创面 |
| V5（自创） | #178 停摆窗常量漂移（30_000 → 60_000） | **红 1/10**（③ 包络 ≤ 权威+速度×30s 断言）——P-18 测试侧字面锚有效 | 自创面 |
| V2（自创） | #185 展开态 WeakMap 记忆摘除（重建恒折叠） | **红 1/14**（③ 展开态跨重建记忆断言） | 自创面 |

变异后复绿：七文件对抗回归 118 例 × 3 轮全绿（§6）；收工 `git status --short` 干净 + 两核心文件 sha256 与交付态逐字节相等。

## 6. 对抗回归 + P-08（D/E 面）

- **定向两域**：usage-meter-stopwatch（10）+ toolcards-crossmessage-batchO3（14）——含于全量与专项两形态全绿。
- **七文件连跑 3 轮**（2 新 + 5 回归域）：usage-meter-stopwatch 10 / toolcards-crossmessage 14 / smooth-counter 17（#176 计量插值全量）/ toolcards-aggregation-v2 19 / toolcards-aggregation-v3 14（#129/#53 组卡既有语义）/ messages-toolcards 33 / messages-flowtime 11（#177 计时秒表域）= **118 例 × 3 轮全绿**（与研发自报 118 例口径吻合）。
- 全量 unit 1421（100 文件）+ 裸跑 1469（108 文件）+ integration 48（净态）全绿——#176/#177/#129/#53 既有语义面零回潮。
- **P-08**：`npm view @earendil-works/pi-coding-agent version` = **1.12.0**（registry）vs lock **1.8.0**——**预存漂移维持**（R-78 已登记 4 minor 跳变 + P-38 移交落点提案在 ledger，非本批新增跳变；本批零依赖变更：package.json/lock 不在 diff）。`npm audit` = **0 vulnerabilities**；`npm ls minimatch` = pi-coding-agent@1.8.0 → minimatch@**11.0.10 overridden**（R-32 override 面维持）。

## 7. 残差、观察项与处置建议

- **O1（预存 flake，非本批引入——留痕不阻塞，维持移交建议）**：`ui-golden-dom > golden-timing-interleave` 负载敏感红（本机并行对跑：交付 3/3 红、基线 92e857b 3/3 红、**红项同名同断言**；净态/单文件恒绿；fixture 零 usage_info/run_state 事件——#178/#185 域结构性不激活）。研发 §3 自报「~4/13 偶发」与本核验并行负载下更高频一致（频次与负载强度相关）。**判读：不阻塞本批放行**；建议维持 TASK-086 既有移交意向（单线程化/轮询窗放宽）。
- **O2（研发残留声明③「重 finalize 自洽」部分失实——非阻塞，建议下批处置）**：独立探针（临时测试文件，跑后即删、树净）复现**同 id 二次终稿**（main.ts §10.12 D4 幂等键路径合法形态：`view.finalize(action.message)` 就地重终稿）于 toolTurn 消息：`flowAppendToolTurn` 无去重守卫 → 同视图二次入 `flowToolTurnViews` → 段成员**重复计数**（探针实测：两轮成卡 chips `bash × 2` → 重 finalize 首条后 `bash × 3`；卡 body 2 节点、序位扰动；无崩溃/无路由面损伤——纯头部计数虚增 + 块序观感）。**可达性评估为窄路径**（生产需同 id assistant message_final 二次到达：live 流每消息恰一终稿、重放走 fromUiMessage 新视图——未见现实触发链；批前同路径 buildFinalNodes 重放自洽无此缺陷）。建议：`flowAppendToolTurn` 入口对已在册视图去重（如末位同视图替换而非追加）——一行守卫量级。**判读：不影响本批放行**（Issue 六验收点不含此路径；研发已诚实登记该残留，仅「自洽」表述与实测不符——如实降格为已知瑕疵）。
- 残留声明①（i18n 键零新增）✅ 亲证；②（中间轮壳收隐后 .message-time 不参与流）结构成立（display:none 不参与流测量）；④无其他遗留 ✅。
- 版本面：本批未发版（v0.1.53 态维持——package.json/CHANGELOG 不在 diff），与「批 O3 待验收后发版」流序一致。

## 8. 关键计数汇总

| 维度 | 值 |
|---|---|
| 交付 / 基线 / 三角锚 | adfeb76 / 92e857b / 72a744d（ready-for-verify-r37 = HEAD 亲证） |
| 变更面 | 9 文件（6 改 + 2 新建 + 1 任务单）+1145/−93；main.ts / motion.ts / src/ 零触碰 |
| 门禁 | tsc 0 ✅ / build ✅ / unit **1421/100** ✅ / integration 48/8 ⚠️预存 flake（基线 parity 3/3 同签名红）/ 裸跑 **1469/108** ✅ / audit 0 ✅ |
| 净增测试 | +24（10 + 14，恰两新建文件；三锚三角测量 1396 → 1397 → 1421，per-file diff 恰 2 行） |
| 变异 | **10/10 判定成立**（研发 7 全复现：M1 红 8 / M2 **不红**（单机制可补偿亲证）/ M2b 红 1 / M3 红 2 / M4 红 10 / M5 红 1 / M6 红 5；自创 3：V1 红 1 / V5 红 1 / V2 红 1）；逐轮 sha256 还原核证 10/10 match |
| 对抗回归 | 七文件 118 例 × 3 轮 + 全量 1421 + 裸跑 1469 全绿 |
| split-guard pin | 517 / 655 / 3765 / 5449 全实测相等（守恒算式 node 亲算） |
| Issue 状态 | #178/#185 两张 open（GET 亲证，正文全文复核）；零平台写 |
| 观察 | 2 项（O1 预存 flake 移交维持 / O2 重 finalize 窄路径计数虚增——残留③表述部分失实，一行守卫量级建议）——均不阻塞 |
| **总结论** | **PASS——准予放行** |

——独立核验 Agent 落笔。本报告为唯一产物；/tmp 核验沙箱（repo 克隆 + baseline/o2 worktree + 变异备份 + 三态 per-file JSON + Issue 落档）留查，无仓库污染（收工 git status 干净、HEAD adfeb76 未动、主仓零接触）。
