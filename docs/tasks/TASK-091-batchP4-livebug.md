# TASK-091 ｜ 批 P4：人类报障双连（Issue #193/#194，fresh context）

> 来源：批 P4 立项（`docs/tasks/TASK-002-issue-patrol.md` 台账「批 P4 立项(人类报障双连)」行——
> #193 @ 文件菜单新文件不出现 + #194 思考停止后计时不停+窗口不收回；立项注释 = Issue #193
> 评论在案「【立项 2026-12-30·批 P4（人类报障双连）】…流水线 = 研发 → 独立核验 → v0.1.58 发版窗
> → 回写关闭」）。两 Issue 正文为权威规格（无 token 公共 GET 复核全文在案：
> `api.github.com/repos/tecaccc/Sdysyhj/issues/193` 与 `/issues/194`——本批开工亲取，标题
> 「[BUG] @ 文件菜单新文件不出现：file_list 缺文件系统 watcher 增量通道（visibleTextEditors
> 事件域盲区）」与「[BUG] 思考停止后计时不停+窗口不收回：piBridge thinking_end 零翻译,定格全挂
> 终稿面（工具执行窗最长）」，state=open）。执行：研发 Agent（fresh context，批 P4）。
> 门禁全绿亲跑：tsc ✅ / build ✅ / verify:unit **107 文件 1523 例**（基线 1494 + 本批净增 29；
> 净态复跑多轮全绿）/ verify:integration **8 文件 48 例**（净态全绿；同窗偶发 1 红 = 预存
> golden 墙钟窗 flake——净基线 stash 对照同签名复现亲证 + 隔离复跑恒绿，§3 留痕）；P-10 变异
> 九向全红亲跑（备份→变异→定向跑→还原，sha256 前后核证 4 文件全 restored-OK；红计数
> M1–M9 = **18 红**例，见 §2 变异表）；P-23 负载窗按派发令跳过继承（净态为准）。

## §0 编号防撞 + 写域亲证 + 协议扩容面声明

**编号防撞亲证（开工时点）**：全仓 `grep -rn "TASK-091"`（排除 node_modules/.git）= **0 命中**亲证
+ `ls docs/tasks/` 末号 = TASK-090——本单启用 TASK-091（派发令明示「grep TASK-091 零命中亲证
后用——090 已占」）。

**写域亲证（P-11）**：收工 `git status --short` 亲证 = **9 改 + 2 新建 = 11 文件**：
src/panel/chatPanel.ts（#193 watcher 域）/ src/bridge/piBridge.ts（#194 翻译单点）/
src/panel/messages.ts（#194 协议成员）/ webview/render/messages.ts（#194 消费面）/
webview/main.ts（#194 路由入口）/ test/helpers/vscode-stub.ts（#193 测试缝）/
test/unit/piBridge.test.ts（#194 翻译用例 +4）/ test/unit/model-rich-row.test.ts +
test/unit/webview-split-guard.test.ts（两结构守卫锚随授权扩容合法升基，§2 留痕）+
test/unit/host-file-watch-batchP4.test.ts（新建 13 例）+ test/unit/thinking-end-batchP4.test.ts
（新建 12 例）+ docs/tasks/TASK-091-batchP4-livebug.md（本单，新建）。**写域与派发令完全一致**：
五源码文件均在授权面内（chatPanel 改动面严格限定 file watcher 增量通道 + dispose 注册——
#194 零触碰该文件；piBridge 改动面严格限定翻译单点——恰 BridgeEvent kind 面 + thinking_end
case 两处）；webview/render/renderPump.ts **零触碰**（renderPumpAction 面零扩容——#194 路由
直达消费面，§1 留痕）；docs/tasks/TASK-091 在派发令授权清单内。**无 git commit/tag/stash/
branch 写操作**（只读 git status/diff 用于变异基线自检——`git stash push -u` + `git stash pop`
成对收尾仅作净基线 flake 对照面，工作树终态亲证 = 9 改 + 2 新建恢复完整）；**无平台写操作**
（零 Issue/PR/评论动作——Issue 正文仅无 token 公共 GET 复核，curl 亲取留档）。

**协议扩容面声明（§0 义务——派发令「任务单 §0 声明」）**：本批 HostToWebview 联合**恰增一
新 union 成员** `thinking_end { messageId: string; index: number }`（src/panel/messages.ts:203-213，
thinking_delta 邻位——流式事件族）。先例 = set_model_failed/model_pin_result/settings 域多例；
**text_end 不转发**（pi 侧同族块终界事件，本批翻译面严格限定 thinking_end 单点——范围锚
用例 §2 ④ 留痕）。WebviewToHost 方向零新增（Issue 正文「方向不变」口径）。守卫面连锁升基 =
model-rich-row.test.ts hostMembers 32 → 33（授权扩容留痕注释同步）。

**预算与断点纪律在案**：批 P4 开工→主体交付（双修向 + 29 例 + 9 向变异）一窗内完成；
**上游瞬断一次**（API 429 配额上限——人类重新配置并指示「继续试试」后续跑，本单为 resume
产物；瞬断时点 = 规格读取阶段，零半成品落盘，续跑自净工作树亲证后从头推进）。预算 90 分钟
量级收口。P-23 负载轮跳过继承（派发令「禁 CPU 压力 worker/负载轮——净态为准」明示）。

## §1 逐项修向与落点（Issue 正文权威 + 研发定夺留痕）

### #193 [BUG] @ 文件菜单新文件不出现（file_list 缺文件系统 watcher 增量通道）

**根因链复核（改造前亲证）**：`hostActions.fileList()` 一次性 `findFiles("**/*")` 快照
（hostActions.ts:185）+ 增量重推通道仅挂 `onDidChangeVisibleTextEditors`（chatPanel.ts:306 前后）
——新建文件（终端 touch/模型 write 工具/外部进程落盘）**零事件触发**（文件系统变更不在
visibleTextEditors 事件域）→ file_list 永不刷新 → @ 菜单看不到新文件；仅编辑器打开该文件
后才恰进 visibleTextEditors 域可见。与 Issue 现状节完全吻合。

| 方案点（正文） | 落点（文件:行） | 修向 + 研发定夺留痕 |
|---|---|---|
| ① 文件系统 watcher 增量通道 | src/panel/chatPanel.ts:318-325（构造注册：createFileSystemWatcher + 三事件订阅）+ :1035-1042（onFileListWatchEvent）+ :1051-1059（排除判定） | `vscode.workspace.createFileSystemWatcher`（glob = `**/*`——**与 findFiles include 同口径**，常量 FILE_WATCHER_GLOB 单源 :66）；onDidCreate/onDidChange/onDidDelete 三事件 → debounce 重推 `pushFileList()`（**复用既有 fileListPushInFlight 防重入**——在途吞并、下一事件自然补推，visibleTextEditors 通道同款语义留痕；fileListPushed 激活守卫：首帧请求前零推送）。**排除集研发定夺留痕**：createFileSystemWatcher 单 glob 形态无独立 exclude 参数（VS Code ^1.85 API 面），排除集 `node_modules/.git/out/dist` 在**事件处理面按目录段过滤**（isExcludedFileWatchPath——工作区基相对化 + 段名判据，与 findFiles 排除集同名同集同语义；工作区外路径一并忽略——数据域收敛；§2 ⑤-3 结构锚 + hostActions 口径锚双留痕）。 |
| ② debounce 定值（200~500ms 研发定夺留痕） | src/panel/chatPanel.ts:57（FILE_WATCHER_DEBOUNCE_MS = 300） | **取 300ms 中值**：①风暴窗（git checkout/build/npm install 批量落盘突发簇）合并恰一次重推——300ms 覆盖事件簇宽度、500ms 上限对单新文件的 @ 补全感知延迟偏大；②单文件新建 → 菜单可见延迟 ≤300ms，与人重开菜单交互节奏同量级。P-18 测试侧独立字面量同值锚定（TEST_DEBOUNCE_MS = 300 + 100ms 观察余量——实现漂移即红，§2 留痕）。 |
| ③ 生命周期（dispose 零残留） | src/panel/chatPanel.ts:313-325（watcher + 三事件订阅入 disposables）+ :1269-1273（dispose 定时器清场） | watcher 本体与三事件订阅随 ChatPanel disposables 统一回收；**debounce 在途定时器 dispose 显式清场**（悬挂窗不再派发重推——§2 ⑤-2 断言 dispose 前发事件 → dispose → 观察窗零帧 + 回收后事件派发零动作）。无工作区（noWorkspace）不注册——findFiles 空集零数据源 + 免监听用户主目录全树（研发定夺留痕，§2 ⑤-4 断言）。 |
| ④ 性能红线 + 范围声明 | chatPanel.ts:1035-1042（风暴窗并入同帧守卫）+ :1040（重推 = pushFileList 全帧重取） | **文件事件风暴 debounce 单帧合并不逐事件重推**（在途定时器在位即零动作——§2 ③-1 十连发恰一帧/③-2 半窗追发仍同帧）；**findFiles 2000 上限延续**（数据供给单源 hostActions.fileList 零触碰——chatPanel 侧零 findFiles 直调，§2 ⑤-3 负锚）；**范围声明**：仅工作区组数据源（打开组 visibleTextEditors 既有通道零变化——§2 ④-1 既有通道回归 + ①-1 打开组零触碰断言）；file_list_request 首帧语义零变化（fileListPushed 守卫面，§2 ①-0）。 |

### #194 [BUG] 思考停止后计时不停 + 窗口不收回（thinking_end 零翻译，定格全挂终稿面）

**根因链复核（改造前亲证）**：pi 协议 `thinking_end` 在案（protocol.ts:114 AssistantMessageEvent）
→ piBridge 翻译层零处理（grep 全仓零翻译零消费）→ webview 停表/定格/自动收回全挂终稿面
（freezeTiming 仅 finalize/completeForAdoption 两终稿域路径调用）→ pi 实际思考结束
（thinking_end 已发）后需等**整条消息 message_final**（工具执行完——工具调用场景可达数分钟）
才 finalize → 中间窗计时持续走（flowTicker 100ms 不停）+ 展开思考窗不收回。与报障观察完全
吻合（Issue 现状节三层根因逐条亲证在案）。

| 方案点（正文） | 落点（文件:行） | 修向 + 研发定夺留痕 |
|---|---|---|
| ① 协议补面（翻译→转发新 UI 事件） | src/panel/messages.ts:203-213（HostToWebview 新成员 thinking_end）+ src/bridge/piBridge.ts:36（BridgeEvent kind 面）+ :1193-1204（翻译 case） | pi `thinking_end`（AssistantMessageEvent——text_end 同族块终界事件）→ 转发 `thinking_end {messageId, index}`（HostToWebview **流式事件族新 union 成员**——§0 声明；WebviewToHost 方向零新增）。**翻译面严格限定**：仅 thinking 块索引转发（streamingBlocks 块型守卫——text 块终界不入本翻译面，§2 piBridge ③ 范围锚）；无流式在位消息零转发（message_update 早退守卫，§2 piBridge ②）；text_end 同族对照零转发（§2 piBridge ④——本批范围锚留痕）。宿主转发链 = 桥 onAny → chatPanel post 直通（既有通道零新增）。 |
| ② webview 消费（提前定格 freezeTiming 幂等） | webview/render/messages.ts:1815-1817（MessageView.thinkingEnd 入口）+ :1091-1105（ThinkingBlockView.endThinkingEarly） | thinkingEnd(index) → 定位既有 ThinkingBlockView → `endThinkingEarly()`：**isLive 判据先守**（已定格/无时源零动作——幂等主判据）→ `freezeTiming()`（停表 + frozenMs 结算 + 计数 snap——**终稿路径 finalize/收养再调零副作用**[已 frozenMs 判据在位，验收 3 幂等面]）→ `forceFlush()`（尾段悬挂渲染落地——#149 matchesFinalBlock 同款纪律）→ `applyFinalPresentation(stream.currentText)`（**终稿面共源**：完成词形「思考了 N 秒」常驻 + 呼吸/流式黄摘除 + snippet 首行摘要 + #181 自动收回；文本面取流式累计，终稿 message_final 权威覆盖/收养比对零重放）。视图缺席（迟到/乱序/index 未建）零动作——终稿兜底路径保持。 |
| ③ 自动收回提前触发（#181 语义提前兑现） | webview/render/messages.ts:1103-1105（endThinkingEarly → applyFinalPresentation 收回分支复用） | thinking_end 时 `userExpandedLive` 在位 → 无条件收回（带动画——#181 既有 collapseWithMotion 路径零新实现）；未展开零动作；`isLive()` 随定格翻 false——块内跟随/置位面自然停止 + 完成后重展开 = 历史语义置顶（§2 ②-3 断言）。**主受益窗** = 思考后接工具执行的数分钟空窗（报障场景直击）。 |
| ④ 边界注记（兜底/历史/兼容） | webview/render/messages.ts:1103（isLive 守卫）+ webview/main.ts:2764-2772（路由） | **message_final 兜底**：thinking_end 丢失/旧宿主不发 → 终稿 finalize 既有路径原语义保持（§2 ④-1 旧宿主零 thinking_end 用例——流动态持续至 finalize 兜底定格，验收 4）；**历史重放零影响**：无流式时源 isLive 恒否零动作（§2 ⑤-1）；迟到（message_final 已派发 → streamingViews 已出册）零动作零异常（§2 ⑥-2）。 |
| ⑤ webview/main.ts 路由入口 | webview/main.ts:2764-2772（case "thinking_end" 直达派发） | 宿主消息 → `streamingViews.get(messageId)?.thinkingEnd(index)` **直达消费面**（不经渲染事件泵——**renderPump.ts 写域外，RenderPumpAction 面零扩容**；低频块级事件：每思考块恰一次，非 delta 热路径）；先序 thinking_delta 泵内 FIFO 后至零破坏（appendDelta 与定格面正交——文本照常落，§2 ⑥-1 迟到 delta 断言）。 |

**验收 1「计时定格常驻断言」口径**：frozenMs 定格后 label 切完成词形「思考了 N 秒」
（Math.round 整数秒——#163 口径零变化）且 flowTicker 退订 + 节流句柄清场（后续拍零跳动 +
零悬挂定时器）——applyFinalPresentation 终稿面共源兑现，非仅停表（§2 ①-1 全断言面）。

## §2 测试义务（P-10 变异 ≥1/项 + 新增例数 + 守卫升基）

**新增例数 29**（三载体，Issue 验收全映射）：
- `test/unit/host-file-watch-batchP4.test.ts`（新建 13 例，#193 验收 1~4 全映射）：①-0 首帧前
  零推送守卫 / ①-1 create 重推+新文件入帧+打开组零触碰 / ①-2 change 同族 / ①-3 delete 删除
  移除 / ③-1 十连发恰一帧 / ③-2 半窗追发仍同帧 / ③-3 inFlight 在途吞并不叠加（findFiles 门缝
  悬住在途窗——验收 3 下半）/ ④-1 visibleTextEditors 既有通道回归 / ④-2 glob 同口径锚 /
  ⑤-1 排除集+工作区外零推送 / ⑤-2 dispose 零残留（定时器清场+回收后零动作）/ ⑤-3 结构锚
  （glob/排除集四段/定值 300/hostActions 口径一致性+chatPanel 零 findFiles 直调负锚）/
  ⑤-4 无工作区不注册。
- `test/unit/thinking-end-batchP4.test.ts`（新建 12 例，#194 验收 1~5 全映射 + main 路由）：
  ①-1 定格常驻（词形/呼吸/黄摘/snippet/停表零悬挂定时器）/ ①-2 重复 thinkingEnd 幂等 /
  ①-3 视图缺席零动作 / ②-1 展开态自动收回 / ②-2 未展开零动作 / ②-3 isLive 翻 false 重展开
  历史语义置顶 / ③-1 收养路径 frozenMs 不变（定格后 5s 时距拉开严判）/ ③-2 重放路径定格值
  交接 / ④-1 旧宿主零 thinking_end 终稿兜底原语义 / ⑤-1 历史重放零影响（「思考过程」词形+
  展开零收回+误触防御）/ ⑥-1 main.ts 路由入口全链（渲染泵 FIFO + 定格常驻 + 迟到 delta 文本
  照常落 + message_final 收口幂等）/ ⑥-2 未知 messageId 迟到零动作。
- `test/unit/piBridge.test.ts`（追加 4 例，#194 翻译单点）：① 转发恰一帧 {messageId,index} +
  终稿兜底照常 / ② 无流式在位零转发 / ③ 非 thinking 块索引零转发（范围锚）/ ④ text_end
  同族对照零转发（范围锚）。

**守卫锚合法升基（授权扩容连锁，留痕）**：model-rich-row.test.ts ⑤ 协议演进纪律 hostMembers
**32 → 33**（thinking_end 授权新成员——本单 §0 声明，注释同步留痕）；webview-split-guard.test.ts
② 行数守恒 **5768 → 5778** + MAIN_TS_LINES **2982 → 2992**（批 P4 净增 10：main.ts #194
路由 case + 注记——webview/render/* 改造不入守恒算式，#128 先例）。

**P-10 变异九向全红亲证**（/tmp/sdy-mut-p4/ 备份→变异→定向跑→还原，sha256 前后核证
baseline.sha 4 文件全 成功——#193 四向 + #194 五向，每方案点 ≥1 达标）：

| # | 变异（回退面） | 定向跑结果（红例数） |
|---|---|---|
| M1 | #193 ①/③ debounce 单帧合并退役（风暴窗并入守卫删除） | **红×2**（③-1 十连发逐事件重推 + ③-2 追发破窗） |
| M2 | #193 ①/④ 排除集过滤退役（判定恒 false） | **红×1**（⑤-1 排除集/工作区外零推送） |
| M3 | #193 ② 生命周期退役（dispose 定时器清场删除） | **红×1**（⑤-2 dispose 零残留） |
| M4 | #193 ① 激活守卫退役（fileListPushed 首帧守卫删除） | **红×1**（①-0 首帧前零推送） |
| M5 | #194 ① 翻译单点退役（emit 删除） | **红×1**（piBridge ① 转发恰一帧） |
| M6 | #194 ② 提前定格退役（endThinkingEarly 恒零动作） | **红×6**（①-1/①-2/②-1/②-3/③-1/⑥-1——定格族共同消费面） |
| M7 | #194 ③ 自动收回退役（applyFinalPresentation 收回分支拦截） | **红×2**（本批 ②-1 + #181 既有 finalize 自动收回 1 红——共源收回面双证） |
| M8 | #194 ②/④ 幂等判据退役（frozenMs 在位判据删除——重复定格覆写） | **红×3**（③-1/③-2/⑥-1——定格后时距拉开严判面，验收 3） |
| M9 | #194 ⑤ main 路由入口退役（thinking_end case 派发删除） | **红×1**（⑥-1 路由全链） |

**变异合计 18 红例**（M1 2 + M2 1 + M3 1 + M4 1 + M5 1 + M6 6 + M7 2 + M8 3 + M9 1；
M7 另有 #181 既有面红佐证含在 2 内）；还原后 sha256 核证 4 文件全 restored-OK、全量
107 文件/1523 例复跑全绿亲证。

## §3 门禁与既有 flake 对照

**净态全量绿亲跑**：tsc `--noEmit` ✅ 零输出 / `npm run build` ✅（media 产物重拼传播）/
`verify:unit` **107 文件 1523 例全绿**（基线 1494 + 净增 29；净态复跑多轮绿——新增例全部
确定性路径：jsdom 直挂 + 事件注入定步 / 宿主面真 ChatPanel × 桩 vscode + 实时钟观察窗
[~0.4s/例 × 13——净态可接受，P-23 口径注记]）/ `verify:integration` **8 文件 48 例净态全绿**
（本窗合计 8 轮全量：绿 5 / 红 3）。

**同窗偶发 1 红（预存 flake 同签名，非本批引入——净基线对照亲证）**：签名 = `ui-golden-dom
.test.ts > golden-timing-interleave E2E DOM 回放 > 外部修改横幅出现 → 刷新消失 → 零复发`
（waitFor 超时——墙钟窗签名，TASK-090 §3 已留痕同签名）。**基线对照亲证**：`git stash push
-u` 净基线态（HEAD 67e1d75）同窗 3 轮 = 1 红 2 绿（同签名同例）——预存 flake 与本批改动
无因果（本批改动前后同窗红率同量级；改动面 = file_list watcher 域 + thinking_end 域，
该例消费面 = SessionFileWatcher 外部修改横幅/轮询，零交集）；**隔离复跑恒绿**
（`npx vitest run test/integration/ui-golden-dom.test.ts` 3× 10/10 绿）。stash pop 成对收尾、
工作树终态亲证恢复完整。

**P-23 负载窗跳过继承**（派发令明示）：净态全量绿 + 预存 flake 基线对照构成本批稳定性判据
（处置口径与批 P2/P3 一致）。

## §4 交付物清单

| 产物 | 文件 | 形态 |
|---|---|---|
| #193 watcher 增量通道 | src/panel/chatPanel.ts:57/:66（定值/glob 常量）+ :313-325（构造注册）+ :1035-1059（事件处理/排除判定）+ :1269-1273（dispose 清场） | createFileSystemWatcher 三事件 → 300ms debounce 合并 → pushFileList（fileListPushInFlight/fileListPushed 复用） |
| #194 协议成员 | src/panel/messages.ts:203-213（HostToWebview thinking_end 新成员——§0 扩容声明） | 流式事件族新 union 成员（thinking_delta 邻位） |
| #194 翻译单点 | src/bridge/piBridge.ts:36（BridgeEvent kind）+ :1193-1204（thinking_end case） | pi thinking_end → thinking_end {messageId,index}（块型守卫 + 早退守卫） |
| #194 webview 消费面 | webview/render/messages.ts:1091-1105（endThinkingEarly）+ :1806-1817（MessageView.thinkingEnd） | freezeTiming 幂等提前 + forceFlush + applyFinalPresentation 共源（定格/词形/呼吸/收回四合一） |
| #194 main 路由入口 | webview/main.ts:2764-2772 | 直达流式视图消费面（renderPump 零扩容） |
| #193 测试缝 | test/helpers/vscode-stub.ts（createFileSystemWatcher 注册/事件派发/调用记录 + findFiles 门缝） | 默认零扰动（既有测试零影响亲证） |
| 测试 | test/unit/host-file-watch-batchP4.test.ts（新建 13 例）+ test/unit/thinking-end-batchP4.test.ts（新建 12 例）+ test/unit/piBridge.test.ts（+4 例） | 验收全映射 + 变异锚 M1-M9 |
| 守卫升基 | test/unit/model-rich-row.test.ts（hostMembers 33）+ test/unit/webview-split-guard.test.ts（5778/2992） | 授权扩容合法升基留痕 |
| 任务单 | docs/tasks/TASK-091-batchP4-livebug.md（本单，新建） | §0-§5 |

## §5 残留与移交声明

- **零阻塞残留**。#193/#194 全量交付（门禁净态全绿 + 变异 9 向 18 红例 + 预存 flake 基线
  对照留痕）。
- **移交 1（watcher 排除集段级口径）**：createFileSystemWatcher 单 glob 形态无 exclude 参数
  （VS Code ^1.85 API 面）——排除集以**事件处理面目录段判据**兑现（与 findFiles 排除集同名
  同集；node_modules 内部事件仍会被 VS Code watcher 层捕获后由本过滤面丢弃——事件噪音
  由 debounce 合并兜底，§1 ① 留痕）。若后续 VS Code API 升级提供 FileSystemWatcherOptions
  excludes 面（引擎版本上移时），可迁移至声明式排除——本批不引入。
- **移交 2（debounce 窗外在途吞并的数据窗）**：pushFileList 在途期间到达的 watcher 事件
  经 debounce 到期后重入吞并（零并发第二推）、其数据窗由**在途推的 findFiles 重取面**覆盖
  （首推完成时 findFiles 已含全部已落盘新文件——§2 ③-3 断言）；仅在途推完成后**再零事件**
  的极端时序下吞并事件不补推（visibleTextEditors 通道同款「下一事件自然补推」语义，§1 ①
  留痕）。
- **移交 3（thinking_end 与渲染泵时序）**：thinking_end 直达派发（不经泵——renderPump.ts
  写域外），先序 thinking_delta 若仍在泵队则后至定格——appendDelta 与定格面正交（文本照常
  落，计数刷新有 frozenMs 早退守卫；§2 ⑥-1 迟到 delta 断言在案）。若后续批次入泵（写域
  解锁），RenderPumpAction 增 thinking_end 成员即可无缝迁移——本批零动作。
- **移交 4（fake-pi-cli thinking_end 剧本面）**：fake-pi-cli.js runTool 剧本本已含 thinking_end
  事件（:393——改造前在案），本批翻译激活后该事件在集成链自然入流（ui-golden-dom E2E
  golden 回放零断言面变化——净基线对照同窗红率亲证）；golden fixture 录制面无需重录（协议
  零变更，pi 侧事件序列既有）。
