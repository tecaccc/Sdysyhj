# TASK-085 ｜ 批 O1：消息滚动域三连·含人类报障（Issue #180/#181/#184，fresh context）

> 来源：监测窗超期接手立项（2026-12-29 总调度自主裁决，github-operations.md §4.1 立项授权条款；
> Issue #180/#181 立项评注 + #184 立项评注在案）。三 Issue 正文为权威规格——以无 token 公共 GET
> 复核全文在案（`https://api.github.com/repos/tecaccc/Sdysyhj/issues/180` / `/181` / `/184`，
> 2026-12-29 亲取；#180/#181 修法口径均经人类逐点确认，正文「方案」节为契约）。
> 执行：研发 Agent（fresh context，批 O1）；门禁全绿亲跑（tsc / build / verify:unit 96 文件 1373 例 /
> verify:integration 8 文件 48 例）；P-10 变异自证三项全亲跑（备份→变异→定向跑→还原，
> sha256 逐轮核证，零仓库污染，/tmp 用后即清亲证）。

## §0 编号防撞 + 写域亲证（含总调度写域扩容裁决）

**编号防撞亲证（开工时点）**：全仓 `grep -rn "TASK-085"`（md/ts/js/json 全覆盖）= **0 命中**
（grep exit 1 亲证）+ `ls docs/tasks/` 末号 = TASK-084——本单启用 TASK-085。

**写域亲证（P-11）**：开工 `git status --short` 干净（HEAD 291a53d 批 O1 立项态）；收工 15 项变更
全部落本批写域（清单见 §3 亲证节）。**无 git commit/tag/stash/branch 写操作**（子 Agent 禁令；
只读 status/diff/log 自检在案）。**无平台写操作**（零 Issue/PR/发版动作）。

**写域扩容裁决（总调度 2026-12-29，supervisor 会话在案 + steer 落档确认）**：派发指令【纪律】写权限
清单未列 src/，而 #184 正文方案第 1 条明示「轮位翻译：buildUiMessage（src/bridge/piBridge.ts）将
message.stopReason === "toolUse" 翻译进 UiMessage（如 toolTurn?: true——协议面加一个可选字段，
翻译层单点）」。总调度裁决 = **A 授权扩容：仅 +src/panel/messages.ts（UiMessage 增可选
toolTurn?: boolean——协议成员扩字段先例 = config.locale/reduceMotion/prompt.imagePaths，非新
union 成员）与 src/bridge/piBridge.ts（buildUiMessage 翻译单点，除该翻译行外零触碰）两文件，
仅服务 #184 交付面**；任务单 §0 如实留痕（本节）。理由：Issue 正文为权威规格；webview 侧无可靠
轮位判据（正文明证「blocks 含 text 判终轮不可靠」——JSONL 亲证）；研发角色矩阵（development-
guidelines 第一部分 §1）本授 src/。其余写域 = webview/render/messages.ts、followState.ts、
motion.ts、webview/main.ts、webview/styles/**、docs/requirements.md（#180 增补条款——Issue 正文
人类确认口径授权）、test/、本任务单。

## §1 逐项修向与落点（Issue 正文权威 + 研发定夺留痕）

### #180 [BUG] 发送消息不即时回底（FR-CHAT-09 ④ 缺口——人类报障）

**根因亲证（正文三条全成立）**：`user_message` 回声追加（main.ts dispatchRenderAction）无滚动决策
→ MutationObserver → `applyFollowScroll` → `follow.shouldAdvanceFollowOnRender` = `running &&
following`——回声到达时 running 仍 false（run_state: starting 未到）→ 不滚；`stream_start` →
`follow.onStreamStart()` 按 ① 款重置 following=true → 第一个渲染点跳底（报障「突然跳」）。
FR-CHAT-09 ④「idle 不自动滚动」本意覆盖被动场景（基线原文自注一次性初始定位不属本条范畴），
未预见用户主动发送——需求基线缺口，实现系忠实执行字面。

**修向（正文方案 1–5 人类确认口径，四条全落地）**：
1. **直发锚底**：`webview/render/followState.ts:56` 新增 `onDirectSendAnchor()`（跟随态置 true；
   只置态不滚动——DOM 执行归接线层；不触碰 roundStarted，① 款既有行为保持）；
   `webview/main.ts:614` `anchorBottomForDirectSend()`（发送瞬间滚底 + 跟随态置位 + 挂一次性回声
   滚动标记）；挂点 `webview/main.ts:1299-1302`（sendInput 直发分支：`idleDirectSend = !isRunning()`
   先于 post 判定——isRunning 与发送动作同拍，回声先到竞态窗由回声标记兑底；clearComposerAfterSend
   后锚底使目标高度含输入框收缩）。
2. **回声消费标记**：`webview/main.ts:579` `directSendEchoScrollPending` 一次性标记；
   `webview/main.ts:2267-2271` user_message 回声消费（保底滚底 + 即清）；无标记回声（队列投递/
   steer/其他来源）不滚；`webview/main.ts:649` clearMessages 会话权威重建点撤销（一次性标记不跨
   会话残留——回声未达即切会话时下一条无标记回声不被误消费）。
3. **排队/插话零打扰**：running 态发送不进入锚底路径（sendInput 直发分支判定隔离）；followUp
   入列（enqueueQueued）/队列投递回声/steer 回声零滚动零标记（阅读完全保持）。
4. **stream_start 既有行为保持**：FollowState.onStreamStart 零触碰；直发场景已在底部，增量自然
   跟随，「突然跳」消失；队列投递后下一轮流式开始仍按 ① 款重置跟随（正文边界注记 6——既有设计
   行为保持，不在本批范围）。

### #181 思考块窗口体验三连（设计两点人类确认：历史块重展开置顶／自动收回无条件）

**现状亲证（正文三条全成立）**：`.thinking-text` 为块内滚动容器（max-height:320px + overflow-y:auto）
但零跟随逻辑；`applyFinalPresentation` 不动 details 开合态；原生 details toggle 零动画而 motion.ts
基座（motionEnter/motionExit + #157 三层门控 + #158 编排协议 + pendingExits 切换瞬间抑制）齐备。

**修向（正文方案 1–4 全落地 + #129 组卡成员同口径）**：
1. **块内 mini-follow**（`webview/render/messages.ts` ThinkingBlockView）：`blockFollow` 跟随态 +
   pre scroll 监听（:606-618——距底 = pre.scrollHeight−clientHeight−scrollTop，≤40px 恢复/>40px
   打断，阈值单源 `FOLLOW_THRESHOLD_PX` import 自 followState.ts:39 一个概念一个拼写）；程序滚动
   自标记 `blockSelfScrollPending`（:613 外层 selfScrollPending 同构）；增量渲染点决策
   `afterBlockRender()`（:770——commitStable/renderTailText/renderFullFallback/renderPlainText
   四渲染钩子尾挂 ：799/:804/:810/:815，外层 applyFollowScroll 同构位）；与外层正交（块内 scroll
   事件不冒泡——块内滚动零外层打断、外层视口滚动零块内打断，天然屏障 + 测试断言锚定）。
2. **完成自动收回**：`userExpandedLive` 标记（流式在位 × 手动展开——ToolCardView userExpanded
   #53 先例同构，expandWithMotion :725 置位）；`applyFinalPresentation:855` finalize/收养两路径
   共源消费 → `collapseWithMotion()`（:739 带动画；门控关瞬间到位）；**无条件收回**（人类定夺：
   不加块内上翻阅读守卫）；用户完成前自收即清（已收态零动作）；历史块零置位零收回（isLive() 恒否
   ——已完成思考的窗口无这个动作，人类明示）；finalize 全量重放路径 = 旧视图整体替换新视图
   （closed 默认折叠）等价收敛。
3. **历史块重展开置顶**：`applyExpandScrollPlacement()`（:753——流式在位 = 锚块底 + 跟随置位；
   已完成/历史块 = scrollTop 置 0 从头读，人类定夺口径；落位延迟到动画完成回调——正文「动画完成
   后按 1/3 滚动语义落位」）。
4. **展开/收回高度动画**（motion 基座接线 + 三层门控）：`webview/render/motion.ts:209`
   `animateThinkingHeight(content, direction, done)`（max-height 0 ↔ 开启上限 var——视觉高度 =
   min(内容高, 上限) 即正文封顶口径承载本体，目标值常驻 CSS token 零 JS 双字面；#158 编排协议消费
   ——门控关直调 done 瞬间到位 / transitionend 校验 target+property 冒泡误判防 / 兑底定时器
   THINKING_HEIGHT_ANIM_MS+MOTION_EXIT_FALLBACK_MS / pendingExits 登记 = 关开关切换瞬间在播直跳
   终态）；`motion.ts:23` `THINKING_HEIGHT_ANIM_MS = 200`（正文「~200ms」字面档；CSS token 同值
   双面互锚——#168 CARET_BLINK_CYCLE_MS 先例；P-18 判据测试侧字面量独立锚定）；summary 点击拦截
   （messages.ts:620-626 preventDefault 取消原生瞬时切换 → 动画 → 完成置 open；真实浏览器 summary
   键盘激活（Enter/Space）同为 click 派发同被覆盖——ARIA disclosure 语义保持）；在途幂等
   （heightAnimInFlight 半截反转防叠加）；CSS 面 `webview/styles/messages.css:307-309`
   `.thinking-text.sd-thinking-anim` transition 规则 + `:300` max-height token 化；token 单源
   `webview/styles/tokens.css:163-171`（`--sd-motion-thinking-height-duration: 200ms` +
   `--sd-thinking-max-height: 320px`——批 O1 注记节，原 320px 字面收敛 token 视觉档值零变化）。
5. **#129 聚合组卡 thinking 成员同口径**：组体折入成员 = 同一 ThinkingBlockView 实例族，拦截/
   跟随/收回/置位全套逻辑零分叉（测试断言组卡内成员展开置顶 + 零收回误伤）。

### #184 [BUG] 每工具一条「会话结束」收束线（is-settling 挂消息粒度而非 run 粒度）

**根因亲证（正文三条全成立）**：`MessageView.finalize()` 挂 is-settling 判据 = `!wasFinal &&
role==="assistant" && liveStreamed` 无轮位判据；pi agent 循环每工具轮是独立 assistant 消息
（stopReason==="toolUse" 每条含 toolCall；终轮唯一 stop）→ 每消息 finalize 都挂收束线；中间轮常带
text 块（「blocks 含 text 判终轮」不可靠——JSONL 亲证）；stopReason==="toolUse" 是唯一干净轮位判据。

**修向（正文方案 1–3 全落地）**：
1. **轮位翻译（写域扩容裁决面）**：`src/panel/messages.ts:42` UiMessage 增可选 `toolTurn?: boolean`
   （协议成员扩字段先例，非新 union 成员；注释载明消费面与先例）；`src/bridge/piBridge.ts:1493`
   buildUiMessage 翻译单点（`stopReason === "toolUse" → ui.toolTurn = true`——handleMessageEnd 流式
   终稿与 refreshHistory 权威重建两消费路径同源；除该翻译行外零触碰，W2H 消员计数不变）。
2. **挂载判据**：`webview/render/messages.ts:1480` `&& !message.toolTurn`——工具中间轮不挂；终轮
   （stop/length/error/aborted）照挂（自然完成/截断/异常中止均保留收束语义）；#159「回复完成收束」
   run 粒度语义的消息粒度落点修正。
3. **#149 收养路径同判据统一生效**（finalize 收养与重放共源判断行）；历史重放零影响（fromUiMessage
   静态构造 liveStreamed 恒 false 本就不挂）。

## §2 requirements 增补条款落库（#180——FR 载体变更经 Issue 正文人类确认口径授权）

`docs/requirements.md` v0.12 → **v0.13**（2026-12-29，载体变更修订，FR-CHAT-09 P1 与 ①②③ 款语义
零改动，无新增/删除 FR）：
- **FR-CHAT-09 ④ 例外条款**（:65 表格单元格内追加）：用户主动发送消息（idle 态本地直发回声）为明确
  参与意图——发送动作即时锚底（滚到流底 + 跟随态置位 + 一次性回声滚动标记保底回声可见），不属本款
  「idle 不自动滚动」约束；排队/插话发送（running 态）与队列投递回声不产生任何滚动（阅读零打扰）。
- **§12 澄清 #24**（:285，附录 C 裁决记录形态：歧义/裁决口径/影响面/通知四件套齐备）+ §12 引言索引
  续号（:256）。
- **§11 修订记录 v0.13 行**（:251，改动点/实现锚点/影响面/授权依据全留痕）。
- **裁决记录随任务单留痕**（本单 §2 即三处一致第三处——需求基线澄清章节 + 修订记录行 + 任务单）。
- 授权链：Issue #180 正文「方案 5：需求基线增补……docs/requirements.md 变更 + 裁决记录随任务单
  留痕」（人类逐点确认口径）→ 派发指令明示「docs/requirements.md（#180 增补条款——FR 载体变更经
  Issue 正文人类确认口径授权）」→ 研发按授权执行，零扩写（FR-CHAT-09 ①②③ 款与其余章节零触碰）。

## §3 门禁全量亲跑（2026-12-29，交付态）

- `npx tsc --noEmit` **零错**；
- `node esbuild.mjs` 双产物 OK（media/main.js / media/main.css；webview/styles/styles.css 生成物
  随模块演化重生成——split-guard ③ 新鲜度锁绿）；
- `npm run verify:unit`：**96 文件 1373 例全绿**（基线 95/1355 + 本批新增：thinking-block-window
  新文件 12 例 + stream-follow-scroll #180 三例 + piBridge #184 两例 + motion-batchM4 #184 一例
  = 净增 18 例）；
- `npm run verify:integration`：**8 文件 48 例全绿**（多轮亲跑：全绿轮 ≥3 轮在案；中间一轮负载窗
  ui-golden-dom「外部修改横幅…#D-01 窗口」闪红 = **既有负载敏感面非本批回归**——TASK-084 §4 同面
  先例立案（8 worker 并行冷启动轮次时序交织）；P-23 复跑窗判读：净态单文件定向 3 连跑 10/10 全绿
  + 随后全量复绿——负载敏感非代码回归，非门禁语义阻塞项）。

**写域收工亲证（git status --short，15 项全部落授权域）**：src/bridge/piBridge.ts（裁决扩容面①）/
src/panel/messages.ts（裁决扩容面②）/ webview/main.ts / webview/render/followState.ts /
webview/render/messages.ts / webview/render/motion.ts / webview/styles/tokens.css /
webview/styles/messages.css / webview/styles/styles.css（生成物）/ docs/requirements.md（授权增补）/
test/unit/motion-batchM4.test.ts / test/unit/piBridge.test.ts /
test/unit/stream-follow-scroll.test.ts / test/unit/webview-split-guard.test.ts（守恒重锚）/
test/unit/thinking-block-window.test.ts（新）。

## §4 P-10 变异自证三连（/tmp 备份→变异→定向跑→还原，零仓库污染；sha256 逐轮核证）

- **变异 #180「摘除回声消费标记块」** = main.ts 删 user_message 回声消费 4 行（:2267-2270）→
  stream-follow-scroll **3 红**（①②③ 全红——回声保底滚底/插话回声零位移/队列回声零位移三断言面
  同证）+ 既有 5 例零红（红面精确）+ 还原 sha256 da46c4bc5c7b4b4f 双侧一致 + 定向复跑 8/8 绿；
- **变异 #181「摘除完成自动收回」** = messages.ts 删 applyFinalPresentation 收回调用行（:855）→
  thinking-block-window **1 红**（「流式期展开 → finalize 自动收回」例）+ 还原 sha256
  8e4d8f406473a2ff 双侧一致 + 定向复跑 12/12 绿；
- **变异 #184「摘除 toolTurn 翻译行」** = piBridge.ts 删 buildUiMessage 翻译行（:1493）→
  piBridge.test **1 红**（toolUse→toolTurn=true 断言例）+ 70 例零红（aborted 例零误伤——终态语义
  保留面同证）+ 还原 sha256 88e95bd5d474a9f2 双侧一致 + 定向复跑 71/71 绿。

**守恒重锚留痕（合法演化随批重锚——split-guard）**：MAIN_TS_LINES 2601 → 2630（#180 净增 29）；
EXPECTED_SPLIT_TOTAL_LINES 5195 → 5224；STYLE_MODULES_PINNED tokens.css 250 → 259 / messages.css
638 → 647；ORIGINAL_STYLES_CSS_LINES 3738 → 3756（#181 双模块 +18；拼接序不变）——断言语义零放宽，
pin 值随批归因注记。

## §5 台账口径（发版承载）

本批 = Issue #180/#181/#184 修复载体：发版 CHANGELOG 注「#180 发送即时回底（FR-CHAT-09 ④ 例外
条款 + 澄清 #24，requirements v0.13）／#181 思考块窗口三连（块内 mini-follow + 完成自动收回 +
高度动画）／#184 收束线轮位化（toolTurn 翻译单点）」。CHANGELOG.md 非本批研发写域（发版批落地——
本注记即移交凭据）。FR 追溯表（docs/technical-design.md）近批（TASK-018 起）未随批维护（惯例
回归总调度/发版批），本批沿用——如需回填以本单 §1 为实现锚点清单。

## §6 交付自检声明

三项修向均按 Issue 正文权威规格落地（#180/#181 人类逐点确认口径零偏离；#184 翻译单点 + 判据行 +
收养同判据三点全在位）；FR-CHAT-09 ①②③ 既有回归零放宽（stream-follow-scroll 既有 5 例 +
followState.test 17 例全绿在案）；#159 完成收束语义衔接保持（is-settling 仅判据追加轮位豁免，
0.9s 动画/历史重放零风暴面零触碰）；#129 组卡成员同口径测试锚定；无 git 写操作；无平台写操作；
临时脚本/备份均驻 /tmp 用后即清（sha256 还原亲证）；预算 90 分钟内完成（实现/门禁/变异/requirements/
任务单全义务未降标准）。
