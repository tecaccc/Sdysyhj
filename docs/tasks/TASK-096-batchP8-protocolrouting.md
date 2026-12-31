# TASK-096 ｜ 批 P8：架构 A 阶段二·协议路由层（Issue #201，fresh context——大件批预算 120 分钟）

> 来源：Issue #201（架构 A 三连之二——阶段二协议路由层，依赖阶段一 #200 桥池已落地
> v0.1.62）。正文为权威规格：全量消息 sessionId 路由字段 + chatPanel 按源分派 + 非活动
> 会话事件聚合 + webview 动作路由 + 向下兼容（四点方案 / 四验收）。
> 执行：研发 Agent（fresh context；120 分钟大件预算；无 git commit；无平台写；禁读
> `.env`；`demo/` 并行会话域零触碰）。
> **续跑留痕**：首程遭宿主 30 分钟硬超时截断（非预算用尽——§3 门禁全量跑前被切）；
> 工作树产物全数保留，本程接手续跑（tsc 0 / 新例 14 绿 / 改锚 7 文件绿 / main.ts 2999
> 守恒——接手方独立复核在案）。首程已交付：协议层（messages.ts 全量成员扩字段 +
> session_activity 新成员）、chatPanel 分发/聚合/动作路由、webview sessionRoute 拆出接线
> （main.ts 净零增量）、红先义务兑现（①②判据实现前 4 例红输出留痕 §2）、全量单测改锚
> （7 文件 11 例红→复绿）。本程补齐：全量门禁亲跑 + P-10 变异三向 + 任务单收尾。

## §0 写域亲证 + 编号防撞 + 开工基线 + 协议成员计数声明

**编号防撞亲证（开工时点）**：`grep -rn "TASK-096"` 全仓（src/test/docs/webview/media/
package.json/CHANGELOG/README）= **零任务单占用**——唯一命中 = `docs/tasks/TASK-002-issue-patrol.md:311`
（巡检台账派发行留痕性引用「#201 立项派发（阶段二协议路由，TASK-096）」，非任务单占用——
P-21 口径同 TASK-095 亲证先例）。

**写域亲证（P-11，收工时点 git status 亲证）**：11 M + 5 A = 16 文件（任务单本体计入）：
`src/panel/messages.ts`（协议成员面——全量成员扩字段 sessionId + session_activity 新成员）✅ /
`src/panel/chatPanel.ts`（分发/聚合/动作路由）✅ / `webview/main.ts`（最小接线——净零增量
亲证 2999 行，diff +8/−8）✅ / `webview/main/sessionRoute.ts`（**新建**——动作路由构造面
模块，R-65 余量红线拆出策略）✅ / `test/unit/panel-routing-batchP8.test.ts`（**新建** 6 例）✅ /
`test/unit/protocol-members-batchP8.test.ts`（**新建** 5 例——验收 ③ 计数门禁）✅ /
`test/unit/webview-route-batchP8.test.ts`（**新建** 3 例）✅ / `docs/tasks/TASK-096-batchP8-
protocolrouting.md`（本单）✅ / 改锚 7 文件
（`test/unit/composer-batch-a.test.ts` + `uiaudit-batchI.test.ts`——prompt 载荷 deep-equal →
toMatchObject 容路由字段（5 站点）；`host-routing-batch-b.test.ts` +
`header-convergence.test.ts` + `header-status-display.test.ts` + `model-rich-row.test.ts` +
`session-header-dropdown.test.ts`——单行成员形态锚 → 正则容空白锚（协议形态演进机械
重锚，断言语义零变化））✅。**写域与派发令完全一致**（含派发令末列任务单新建面）；
`src/bridge/bridgePool.ts` / `src/bridge/protocol.ts` / `src/panel/hostActions.ts` /
`src/extension.ts` 零触碰（承接声明见下）。
预存非本批产物登记：`.gitignore` M 态（并行外部会话在写——零触碰零提交，如实登记）；
首程开工时 `demo/` 亦为外部在途域（现 git status 已无 demo/ 行——外部会话自行处置，本批
全程零触碰）。

**写域承接声明（派发令写域条目的实际落点亲证）**：
- 派发令列 `src/bridge/protocol.ts`（协议成员面）——**实际零触碰**：HostToWebview/
  WebviewToHost 协议成员实体 = `src/panel/messages.ts`（protocol.ts 为 pi RPC 线协议
  [AgentMessage/RpcEvent]，非 webview 消息协议；sessionId 路由字段属后者——落点如实登记）；
- 派发令列 `src/bridge/bridgePool.ts`（仅最小访问器扩容，留痕）——**实际零扩容**：
  按 sessionId 取实例发动作的访问器 = 既有 `getBridge(sessionId)`（TASK-095 交付面
  「sessionId 路由 #201 域的只读基础面」，§1 预埋即本批消费点）——池域结构零触碰（阶段
  边界最优兑现）；
- 派发令列 `src/panel/hostActions.ts`/`src/extension.ts`——零触碰（copy_output 经
  hostActions 固定桥面留 active 路径，§1 作用域定夺留痕；池事件流入 signature 维持
  `(event, active)` 二参——路由字段值经 `pool.activeSessionId` 零二次传递派生，extension.ts
  装配面零改动）。

**开工基线亲证（HEAD = 9621ea9 时点）**：`npm run typecheck` 0 错 /
`npm run verify:unit` **114 文件 1584 例全绿**（48.67s）——与派发令基线一致。批中 HEAD
前移至 `9168726`（+2 commit：`3253ea0` v0.1.62 收官台账 → `9168726` 并行会话立项调研
docs——`git diff --name-only` 亲证与本批写域 15 文件零交集，不构成 P-11 让位事件，如实登记）。

**协议成员计数声明（验收 ③——python 亲数义务兑现，脚本全文+输出留痕本节）**：

```python
# /tmp 一次性脚本（python 亲数——正则源码区间提取；门禁面 = protocol-members-batchP8.test.ts）
host_span = re.search(r"export type HostToWebview =[\s\S]*?(?=export type WebviewToHost)", src).group(0)
webview_span = re.search(r"export type WebviewToHost =[\s\S]*?(?=export function isHostToWebview)", src).group(0)
kinds = lambda span: [m.group(1) for m in re.finditer(r"^\s+(?:\| \{ )?kind: \"(\w+)\";", span, re.M)]
```

亲数输出（2026-12-31，HEAD 工作树）：
- **HostToWebview = 34 成员**（既有 33 + 本批 `session_activity` 1）——kind 全列：
  config / session_reset / history_loaded / user_message / stream_start / text_delta /
  thinking_delta / thinking_end / toolcall_start / toolcall_delta / toolcall_status /
  message_final / run_state / model_info / set_model_failed / session_name / error / toast /
  external_change / file_ref / input_prefill / commands / models_list / model_pin_result /
  usage_info / sessions_list / **session_activity** / settings_state / thinking_levels /
  settings_path_picked / shell_result / file_list / image_ref / prompt_suggestion；
- **WebviewToHost = 30 成员**（本批零新成员——全量成员扩字段非新 union 成员）——kind 全列：
  ready / prompt / abort / open_history / new_session / switch_model / switch_thinking /
  rename_session / file_list_request / insert_file_ref / open_settings / request_settings /
  open_external / refresh_session / copy_output / request_commands / request_models / set_model /
  set_model_pin / switch_session / request_compact / update_setting / reset_setting /
  request_thinking_levels / browse_setting_path / run_shell / render_diagnostics /
  open_workspace_file / attach_image / request_prompt_suggestion；
- **路由字段声明总数 = 63**（Host 33 可选[34 − session_reset 必填特例] + Webview 30 可选）；
  `session_reset` 既有必填成员原文 = `| { kind: "session_reset"; sessionId: string; name: string }`
  （路由+载荷同字段同义，零重复声明）；
- 门禁互证：`test/unit/protocol-members-batchP8.test.ts` 5 例（34/30/63/形态锚/结构锚——
  P-18 字面 pin 不 import 被测类型）全绿。

**协议形态定夺留痕（Issue 正文「成员扩字段 vs envelope 包层，研发定夺留痕」）**：
- **路由字段形态 = 成员扩字段**（`sessionId?: string` 逐成员可选字段；先例 =
  config.locale/reduceMotion/prompt.imagePaths——Issue 正文亲点先例）。弃 envelope 包层
  理由：①全量消息收发面（chatPanel post/handleWebviewMessage、webview post、全部单测
  断言面）需逐点解包改造，新旧双轨兼容面大；②扩字段对旧消费方零破坏（未知字段
  静默忽略——与 config.pinnedModels 同构）；③可判定性（每消息自持路由键，无包层
  顺序/丢包态）。
- **聚合快照消息形态 = 新 union 成员 `session_activity`**（全量替换帧：池内全部非活动
  会话逐条 `{sessionId, state, messageCount}`）。三选一留痕：①本形态（独立成员——聚合
  快照[池内存量实时态]与 sessions_list[磁盘目录扫描态]数据源与推送节奏不同源，独立成员
  防混帧耦合）；②sessions_list 成员扩字段（弃——两数据源推送节奏不同源，混帧耦合）；
  ③envelope 包层（弃——同上）。
- **运行时携带面**（字段在位 ≠ 值必达）：会话作用域消息携带（池形态桥事件转发帧 +
  session_activity 聚合帧 + webview 动作消息族）；面板全局面（config/settings/error/
  toast/sessions_list 等）字段在位值缺省——无单一会话归属，#202 视图域承接时按需补携。
  单实例形态桥事件转发**零携带**（单会话 = 缺省即活动会话——验收 ④ 字面兑现）。
- **webview 出站携带面 = 仅动作消息族**（prompt/abort/set_model/refresh_session/
  request_compact——与宿主 requireRoutedBridge 路由族一一对应；Issue 正文③「webview 侧仅
  动作消息构造面最小接线」字面口径）。非动作消息（switch_session/settings 等）零携带
  ——目标恒活动会话无需路由字段。

## §1 逐项修向与落点（Issue #201 正文四点 → 落点）

| 规格点（正文） | 落点（文件:域） | 修向 + 研发定夺留痕 |
|---|---|---|
| ① 消息路由字段：HostToWebview/WebviewToHost 全量消息加 sessionId | `src/panel/messages.ts`（两个 union 首注形态定夺块 + 63 处 `sessionId?: string` 成员扩字段 + session_activity 新成员） | 成员扩字段形态（定夺理由 §0）；session_reset 既有必填 sessionId 同字段同义零重复声明；单行成员转多行形态（机械化变换 /tmp 脚本 + prompt 不规则成员手工重排——tsc 亲证 0 错）。webview 侧构造面 = `webview/main/sessionRoute.ts`（动作族附路由字段；活动会话 id 自 session_reset 权威承接） |
| ② chatPanel 分发：事件转发按 activeBridge 源分派；非活动会话事件聚合为侧栏运行态快照（不推全量消息流——带宽纪律） | `src/panel/chatPanel.ts` `onPoolBridgeEvent`（active=true → 照推 + 附 sessionId 路由字段；active=false → `pushBackgroundActivitySnapshot`）+ `pushBackgroundActivitySnapshot`（聚合快照单源） | 活动帧附路由字段 = `pool.activeSessionId`（active=true ⟺ 事件源 = 池活动指针实例——零二次传递；session_reset 自带权威 sessionId 不覆写）。聚合实现 = **无逐事件 attribution 的全量重算**：任意非活动事件到达即从池实例内存权威快照读（getRunState/getUiMessages——零 RPC），帧指纹（JSON）零变化零推送（去重——带宽纪律字面兑现）。触发面：非活动事件流入 + routeSwitchSession/newSessionWithDefaultModel 指针迁移点（含 LRU 驱逐后退出帧——切换单点覆盖全部迁移面）。阶段一「非活动静默」语义按正文升级为「静默 → 聚合快照帧」（panel-bridgepool ③ 既有断言因去重机制零改锚复绿——帧内容零变化即零推送，字面静默保持） |
| ③ webview 动作路由：发送/中止/模型切换等动作消息带目标 sessionId → 池内对应实例（可对非活动会话发起动作） | `src/panel/chatPanel.ts` `resolveActionBridge`/`requireRoutedBridge`（路由目标解析单源）+ 5 动作 case（prompt/abort/set_model/refresh_session/request_compact）+ `webview/main/sessionRoute.ts`（构造面） | 路由语义：池内命中 → 该实例（**含非活动**——「可对非活动会话发起动作」）；缺省 → 活动实例（向下兼容④）；池内未命中 → 活动实例回退（陈旧/已驱逐引用兑底不静默丢动作，logger.info 留痕）；单实例形态恒单桥零效果。**路由动作族定夺** = prompt/abort/set_model/refresh_session/request_compact 五者（会话作用域桥操作——Issue 点名发送/中止/模型切换 + 同族 refresh/compact）；数据拉取族（request_models/request_commands/request_thinking_levels——agent 级非会话级）与会话管理族（new_session[活动实例语义]/switch_session[池路由自持]/rename_session[hostActions 固定桥面 + QuickPick UX 面]）留 active/池路径（copy_output 同 hostActions 固定桥面——TASK-095 既有池形态限制，§4 断点留痕） |
| ④ 向下兼容：单会话场景 sessionId 缺省 = 活动会话（旧消息零破坏） | `resolveActionBridge` 缺省分支 + 单实例形态短路 + webview 未知会话零携带 | 三层兑现：协议层（字段可选——旧消息形态不变）；宿主层（缺省 = activeBridge——requireBridge 归 `requireRoutedBridge(undefined)` 单源，行为零变化）；webview 层（未收 session_reset 零携带——旧宿主消费方零感知）。单实例全回归 = 既有 1584 例 + 单实例新锚（panel-routing ④ 深度字面锚：run_state 载荷零 sessionId 混入）全绿（§3） |

**split-guard 红线兑现（R-65 余量 1）**：main.ts 净增量 = **0**（2999 → 2999，阈值 pin/
守恒 pin 双零重锚）。策略 = post 函数体迁出 `webview/main/sessionRoute.ts`（3 行出账 +
邻位空行 1 行出账 vs import/bindSessionRoute/再导出/setRoutedSessionId 四行入账）；
`acquireVsCodeApi` 单实例约束（二次调用抛错）→ `bindSessionRoute(vscode)` 注入 main.ts
既有句柄（模块零二次 acquire）；`post` 再导出（`export { post }`）保 `../main` 消费链
（compactTokenCount 批 N 先例同构）。sessionRoute.ts 为新模块非域搬迁，不入守恒算式
（providerIconView #128 先例同构）。

**阶段边界硬约束遵守声明**：#202 域零预埋——webview 对 session_activity 静默忽略
（handleHostMessage default:break 既有面，新例 ③ 亲证零消费零崩溃）；消息分区缓存/
视图交换/切回零重载零实现（webview 只持单值 routedSessionId 不持分区——sessionRoute.ts
模块头职责边界声明）；侧栏运行态 UI 渲染零预埋（session_activity 只达数据面）。
池域已交付面零触碰（bridgePool.ts 零改动——getBridge 预埋面即本批消费点，§0 承接声明）。

## §2 测试义务（新增 3 文件 14 例 + 改锚 7 文件 11 例 + P-10 变异三向）

**新增用例（panel-routing-batchP8 6 例 + protocol-members-batchP8 5 例 +
webview-route-batchP8 3 例 = 14 例）**：

| 验收项 | 用例（文件:域） | 判据 |
|---|---|---|
| ① 双实例并行 run 互不串扰 | panel-routing ①（池 harness：冷启 A/B + 池内切回 A，B 非活动） | B 后台 run 完整事件链（user/assistant/delta/final/settled）→ B 私有增量/终稿零消息帧；A 消息帧族（user_message/stream_start/text_delta/message_final）全量携 `sessionId=sess-a`（分区断言逐帧） |
| ② 非活动会话动作路由 | panel-routing ② | prompt/abort/set_model/request_compact/refresh_session 五动作带 `sessionId=sess-b` → fakeB 收到（prompts/setModels/aborts/compacts/getStates 计数）+ fakeA 全程零串扰 |
| ①③ 非活动聚合 | panel-routing ③ ×2 | session_activity 帧 state 逐态（idle→starting→streaming→idle）+ messageCount（2 = user+assistant）权威读；帧内容零变化零推送（session_info_changed 零新帧）；B 消息流零转发；活动会话不入帧 |
| ④ 向下兼容 | panel-routing ④ ×2 | 池形态：缺省 → 活动实例；未命中（sess-evicted-gone）→ 回退活动实例。单实例：动作带 sessionId 零路由效果 + run_state 载荷深度字面锚 `{kind, state}`（零路由字段混入——旧消息零破坏） |
| ③ 协议成员计数 | protocol-members ×5 | Host 34（33+session_activity）/ Webview 30（零新成员）/ 路由字段 63（33+30）/ 形态锚（非包层非交叉）/ session_activity 结构锚——P-18 字面 pin（python 亲数互证 §0） |
| ③ webview 构造面 | webview-route ×3 | 未知会话窗（未收 session_reset）prompt 零携带 + ready 深度字面锚；session_reset 承接后 prompt/abort 携 sessionId + 非动作（new_session）零携带（构造面家族范围锚）；session_activity 到达零消费零崩溃（#202 零预埋） |

**红先义务兑现（①② 判据实现前写跑红——分步实现留痕，输出原样）**：
首程在实现前先行跑红（实现提交前的独立跑）：
- **验收 ① 红**：`AssertionError: 消息帧 user_message 应携路由字段 sess-a: expected
  undefined to be 'sess-a'`（路由字段未实现——帧不携带）；
- **验收 ② 红**：`AssertionError: expected [] to deeply equal [ '发给非活动会话 B 的消息' ]`
  （动作路由未实现——prompt 落活动实例 A）；
- 同批红：③ 聚合 ×2（`expected undefined to be truthy`——session_activity 面未实现）+
  ④ 池回退例（测试流程缺陷同步修正：A starting 未 settled 致 steer 分流——修复后回退
  判据实现前亦红）；④ 单实例兼容例实现前后均绿（回归守卫非红先对象）。
  首程红态合计：`6 tests | 4 failed | 2 passed`（1 failed 文件）；实现后 `6 passed (6)`。

**改锚面（7 文件 11 例红 → 复绿——协议形态演进机械重锚，断言语义零变化）**：
- composer-batch-a ×4 + uiaudit-batchI ×1：prompt 载荷 `toEqual` → `toMatchObject`
  （容 sessionId 附着——数组长度语义保持；站点尾注归因）；
- host-routing-batch-b ×2 + header-convergence ×1 + header-status-display ×2 +
  session-header-dropdown ×1 + model-rich-row ×1：单行成员形态源码锚 → 正则容空白锚
  （`| { kind: "x" }` → `/kind: "x";\s+sessionId\?: string;/`）；model-rich-row 成员计数
  33 → 34（session_activity 授权扩容归因——协议扩容声明即本单 §0）；
  host-routing-batch-b 源码锚 `requireBridge()?.compact()` → `requireRoutedBridge
  (msg.sessionId)?.compact()`（路由族归一——行为零变化）。
- 定向复跑：7 文件 140/140 绿（orchestrator 独立复核在案 + 本程复证）。

**P-10 变异自证（三向；/tmp 备份→变异→定向跑→还原，sha256 前后核证；禁 git stash）**：

备份指纹（/tmp/sdy-mutP8/orig.sums 亲证）：chatPanel.ts `36a0f468…`（变异前后逐字节核证三
轮均「成功」；还原后定向复跑 6/6 + 三文件 14/14 复绿 + 全量 117/1598 复绿亲证）。

| 变异 | 形态（回退面） | 定向跑结果（红例数） |
|---|---|---|
| MUT-1 路由字段摘除 | chatPanel 活动帧转发回退零附 sessionId（`{...event, …}` 展开 → `this.post(event)` 原样直发） | **红×1**（验收 ① 分区断言：`消息帧 user_message 应携路由字段 sess-a: expected undefined to be 'sess-a'`） |
| MUT-2 非活动聚合静默 | pushBackgroundActivitySnapshot 首行 `return`（聚合零推送——阶段一静默形态回退） | **红×2**（聚合两例：`非活动事件到达即聚合帧: expected undefined to be truthy` + `expected 0 to be greater than 0`） |
| MUT-3 动作路由错向 | resolveActionBridge 恒返活动实例（sessionId 恒忽略——非活动动作落活动实例） | **红×1**（验收 ② ：`expected [] to deeply equal [ '发给非活动会话 B 的消息' ]`——prompt 落活动 A；④ 未命中回退例同步绿[回退向与变异向同向，非判据面]） |
## §3 门禁与净态复跑（全绿亲跑）

| 门禁 | 批前基线（开工 HEAD 亲数） | 批后现值 |
|---|---|---|
| `npm run typecheck` | 绿（0 错） | 绿（0 错，亲跑；变异还原后终态复证 TSC-FINAL-OK） |
| `npm run build` | —（基线未跑——批前 HEAD 亲证面仅 typecheck/unit） | 绿（esbuild 双段 rc=0；bundle 亲证：dist/extension.js `session_activity` ×2 / `resolveActionBridge|requireRoutedBridge` ×11 / `pushBackgroundActivitySnapshot` ×5，media/main.js `setRoutedSessionId` ×2 / `bindSessionRoute` ×2 / `sessionRoute` 模块在位——路由层入 bundle 双面亲证） |
| `npm run verify:unit` | 114 文件 / 1584 例 | **117 文件 / 1598 例全绿**（净 +3 文件 +14 例 = panel-routing 6 + protocol-members 5 + webview-route 3；算术亲证 1584+14=1598；全量两轮全绿[改锚完成后首轮 + 变异还原后终态轮]） |
| `npm run verify:integration` | —（同上） | **8 文件 48 例**：全量 6 轮观测 = 3 绿（含顺序全量 `--no-file-parallelism` ×2 绿）+ 3 红（红全同例同签名）；隔离复跑 ui-golden-dom ×3 = 10/10 ×3 绿；→ **四判据定性 = 预存 golden flake 非本批因果**：①同例（红例恒 = ui-golden-dom golden-timing-interleave「外部修改横幅出现 → 刷新消失 → 零复发；#D-01 窗口」`waitFor 超时`（5952/5988ms 亲证）——与 TASK-092 §3/094 §3/095 §3 连续三批签名全同，无第二形态）；②顺序全量绿（`--no-file-parallelism` ×3 = 1 红 + 2 绿——红例同签名[时序敏感型，非确定性窗口面]）；③隔离复跑绿（×3）；④非因果（`git diff --stat -- test/integration/` = 零行亲证 + 该 harness 自构造 `new PiBridge`/`new ChatPanel` **单实例形态**（本批单实例路径行为零变化——panel-routing ④ 深度字面锚在案）+ 失败域 = SessionFileWatcher 轮询/横幅 waitFor（本批零触碰）） |

**split-guard 零重锚亲证**：`test/unit/webview-split-guard.test.ts` 本批**零改动**——main.ts 2999 行净零增量（pin 字面未动，阈值守卫①/守恒守卫②均原样绿——main.ts 全量单测随 117 文件门禁全绿亲证）。

## §4 断点与移交（阶段三 #202 承接面）

- **#202 域接口已备**：`session_activity` 聚合帧（state/messageCount 数据面）+
  HostToWebview 全量成员路由字段（消息分区接收的数据源）+ webview sessionRoute
  routedSessionId 单源（视图交换的活动会话锚）——侧栏运行态 UI 渲染/消息分区缓存/
  视图交换/切回零重载均为 #202 域（本批零预埋亲证：webview 对 session_activity 静默
  忽略例在案）。
- **copy_output / rename_session 池形态限制**（TASK-095 既有遗留 + 本批路由族定夺）：
  经 hostActions 固定桥面（构造期单引用）——多会话形态下对非活动会话的这两动作仍落
  初始/活动面；#202 或后续批按需扩（面板侧覆写先例 = TASK-095 poolShowRenameInput）。
- **LRU 驱逐与动作路由交互**：对非活动会话发起动作不刷新 LRU 令牌（lastActiveAt）——
  后台高频操作会话仍可能被驱逐（abort 其后台 run）；Issue 正文未要求，池域零触碰
  取舍留痕，#202 多 tab 并行操作域再裁。
- **webview 出站携带面裁剪**：非动作消息零携带（构造面家族范围锚 = webview-route ③）；
  #202 若需全量出站携带（如多 tab 状态上报），扩 ROUTED_ACTION_KINDS 家族即一行面。
- **rekey 时序窗承接**（TASK-095 §4 原状延续）：`__new-{ts}` 临时键过渡窗内 webview
  承接的权威 id 与池键可能短暂分歧——动作路由未命中回退活动实例兜底（panel-routing ④
  回退例在案），无错误面。

## §5 收尾自检声明

- **两程结构**：首程（宿主 30 分钟硬超时截断——非预算用尽）交付实现面 + 新例 + 改锚 +
  红先义务；续程交付全量门禁亲跑 + P-10 变异三向 + 任务单收尾；合计用时首程 ~30 分钟
  （截断点）+ 续程 ~25 分钟，共 ~55 分钟（预算 120 分钟内）。
- **无 git 写操作**（status/diff/log 只读自检；P-10 变异用 /tmp 备份 + sha256 核证，
  零 stash）；**零平台写**（Issue 经匿名 REST 只读；未读 `.env`）；**MCP 零使用**；
  **CPU 压力零派发**；`demo/` 与 `.gitignore`（并行会话域）全程零触碰（git status
  如实登记 §0）。
- **验收四点对应**：①互不串扰（panel-routing ① 分区断言 + ③ 聚合零转发）✓；②非活动
  动作路由（panel-routing ② 五动作例）✓；③协议成员计数（§0 python 亲数 +
  protocol-members 5 例门禁互证）✓；④单会话全回归（1584 基线全绿 + 单实例零变化
  深度字面锚）✓。
