# TASK-033 ｜ Issue #58 批次 A：Composer 交互深化（纯 webview 层七项）

> 【消歧注记（Issue #65/R-55，TASK-040 治理批补齐）】本文件 = **TASK-033 号位撞号体之一：Composer 批次 A**（Issue #58，7d371c0 入库 2026-12-19 18:29）。同号另一文件 docs/tasks/TASK-033-settings-issues.md（34cd707 入库 18:12，#59~#61 拆分建号）为两会话各自起号造成的撞号（P-21 判据① FAIL：全名命中 2 文件；入库时序 = settings-issues 18:12 先、本件 18:29 后）。两文件均已成历史提交载体，改名会破坏后续链引用（TASK-034/036/037 及核验/审查报告均按现名引用）——故本批处置 = 双文件头部消歧注记 + 裸号引用一致化，不重命名。**裸号口径（P-21 条款既定）**：裸号「TASK-033」一律视为歧义面，引用须带后缀全文件名（本件 = TASK-033-batchA-composer，设置拆分面 = TASK-033-settings-issues）；历史裸号引用按上下文溯径（TASK-034:4 裸号实指本件——已随行注记消歧）。四处一致化：TASK-034:4 裸号注记指本件；TASK-036:57/TASK-037:80 裸号改全名。

> 来源：Issue #58 批次 A 节 = 完整规格（A-①~A-⑦ 各项独立交付独立验收，以其为权威）
> 人类指令「查看并实施」+ 自主裁决授权
> 执行：worker（TASK-033 批次 A）；批次 B（宿主小增：一键压缩/选择器搜索 pin）与
> 批次 C（Shell 直通 run_shell 通道）不在本批范围。

## 写域纪律（批次 A 约束遵守留痕）

- 实际写权限行使：`webview/main.ts`、`webview/styles/styles.css`、`src/panel/chatPanel.ts`
  （仅 placeholder 一处——模板初始值与运行态复位双源同文）、`test/unit/`（新增 2 文件 +
  input-area.test.ts #48 同槽面改写）、`docs/tasks/TASK-033-batchA-composer.md`（本单）。
- **零协议改动**：HostToWebview/WebviewToHost union 未触碰（A-③/A-④ 复用既有
  `usage_info`；A-⑥ 队列投递复用既有 `prompt` 消息 followUp 模式）；src/bridge/ 零改动；
  webview/render/messages.ts 零改动（A-⑥ 出列钩子挂在 main.ts 的 user_message 分派处）。
- 不 commit；禁平台操作；edit 失配教训遵守（目标区段先 awk/python 锚定后改，零盲改）。

## 交付记录（七项逐项）

### A-① placeholder 教学补全

- chatPanel 模板 placeholder + main.ts `IDLE_PLACEHOLDER` 常量双源同文：
  「输入消息…（Enter 发送 / Shift+Enter 换行；@ 引用文件、/ 呼出命令、! shell 直通（规划中））」
  （main.ts 侧省「输入」二字为「@ 引用文件」，语义等价，模板为准源）。
- 「（规划中）」注记 = C-⑩ 未落地前的不误导措辞（spec 授权的等效措辞）；三入口提示齐备
  （@ / / / !）不空指。
- setRunState 运行态 → 插话占位符；回 idle → IDLE_PLACEHOLDER 复位（旧实现为字面量内联，
  双源漂移风险一并消除——统一为常量单源，模板字符串字面量与其字面同文）。

### A-② 模型按钮运行中 wait 态（仅样式）

- `modelBtn.classList.toggle("running", running)`（setRunState 内）；
- CSS `#model-selector.running { cursor: wait; opacity: 0.62 }`——零行为改动
  （点击路由 switch_model 不动，仅运行中视觉降权）。

### A-③ 上下文计量表（usage_info 数据源零协议改动）

- span#usage-line 升级 `<div role="meter">`（webview 层手术创建：JS 持有元素引用
  replaceWith——模板写域纪律不动 chatPanel HTML）；
- `aria-valuemin/max` 常驻（0/100）；有 token+窗口时 `aria-valuenow` = 四舍五入百分比、
  `aria-valuetext` = 「{formatContextUsage 原文} · 剩 {N}k」；无数据/窗口未知 →
  属性撤除 + 填充条隐藏（空计量不杜撰）；
- 填充条三档变色（`.usage-bar-fill` 类切换）：<75 --sd-accent / ≥75 --sd-warning /
  ≥90 --sd-error（非单调锁定——用量回落降档）；填充宽 = 百分比（0~100 夹取）；
- 剩余量短文本 `剩 190k`（compactTokenCount：format.ts 同口径 k/M 一位小数去尾 0
  的本地副本——format.ts 不在本批写域）；
- `.usage-line` 增 `display:flex`（文本 + 剩余 + 条一行排布）；既有
  overflow/ellipsis/min-width 断言面（#48 溢出守卫）保留不动。

### A-④ 生成速度（webview 侧差值，零协议改动）

- `handleUsageInfo`：running 态下 usage_info 相邻样本差值（Δtokens ÷ ΔDate.now 秒）
  → `liveSpeed` → 状态行附段「N tok/s」（实时）；
- 无增量（Δ≤0）静默保持原显示**不闪 0**；首样本（无前值）无段；
- 完成定格：running→非 running 迁移时 `frozenSpeed = liveSpeed`（末次实测）→
  状态行「上轮 N tok/s」；**无测量轮完成 → frozen=null → 无段（不杜撰）**；
- 新一轮 starting：基线重置（lastUsageSample/liveSpeed 清空；frozen 保留至被下一轮
  新测量替换——下一轮完成时被覆盖）；
- 格式：<10 一位小数（8.3）；≥10 取整（1830）；
- 状态行重组：`refreshHeader` 不再直拼 statusLine——收集 currentModel/
  currentThinkingLevel 后经 `refreshStatusLine()` 统一分段重组（旧实现的
  `textContent.replace(/· (空闲|…)$/, …)` 尾段正则替换在新增 tok/s 段后即断裂，
  分段重组为唯一收敛点）；
- idle 态 usage_info 不入速度测量面（历史重放零污染）。

### A-⑤ 停止钮行内化（#48 演进；FR-CHAT-10②③ 约束保持）

- **批内澄清注记**：独立 #btn-stop 与 #btn-send 同居输入壳——壳层 8px 圆角不动
  （FR-CHAT-10②），两钮均为图标钮无文字（FR-CHAT-10③，aria-label 承载语义）；
  停止钮为绝对定位覆盖层不参与 flex 流（壳内布局零改动）。**aria 联动注记**：
  FR-CHAT-10③ 钉「发送动作可访问性名称 = 发送」——idle 态维持原文；running 打字态
  按批次规格显式演进为「插话发送（steer）/排队至本轮结束（follow-up）」（本批规格
  为该子句权威，规格演进非静默变更，断点节同步登记）。
- `#btn-send` 恒发送语义：idle 常显（空输入禁用 40% 透明既有口径）；running 空输入
  **隐藏**（中止由停止钮承接）；打字重现，aria 联动 sendMode chip——steer →
  「插话发送（steer）」/ followUp → 「排队至本轮结束（follow-up）」（R-48 判据锚：
  aria-label 双值可断言）；
- `#btn-stop`（webview 层手术创建；#48 退役旧钮同 id 允许、语义全新）：
  textarea 行内右端 `position:absolute; right:8px; bottom:8px; z-index:4`；
  **data-stop-alignment**：内容高超最小高度（scrollHeight > 44px 与 #input CSS
  min-height 同源）自动贴顶 6px（`top:6px; bottom:auto`）；jsdom scrollHeight=0 →
  恒底部对齐（测试口径注记）；
- 红色系：`--sd-error` 底 + `:not(:disabled):hover` brightness 1.18 + `:disabled`
  opacity 0.45；
- **停止点击幂等**：立即 `disabled=true` + title/aria-label「正在停止…」+ 既有 abort
  通道 post；第二击 disabled 守卫零追加；run_state 回非 running 态复位
  （新轮重新可用）；
- #48 同槽域退役：#btn-send 死 stop 图标手术摘除；CSS crossfade/`btn-send-pulse`
  规则删除；**呼吸口径迁移** → `#btn-stop:not(:disabled) svg` 1.6s pulse +
  `@keyframes btn-stop-pulse`；prefers-reduced-motion 块同步迁移（#btn-stop svg
  animation:none + #btn-stop transition:none；同块追加 .usage-bar-fill 降级）；
- 让位：停止钮在位（.stop-active）正文右缘让位 44px；#btn-send 可见时停止钮右移
  （`#btn-send:not([hidden]) + #btn-stop { right: 46px }`——插话打字态两钮不交叠）；
  搁置钮在 stop-active 期间 margin-right 38px 让位。

### A-⑥ 队列条目可视化（本地状态机；#46 语义对齐）

- **入列**：running 态 + followUp chip 发送（Enter/点击同路径）→ `enqueueQueued`
  本地入列（零 prompt 即时发送），输入面清空，队列行（输入壳上方，#input-col 内）
  展开：标签「排队 N 条 · 本轮结束后投递」+ 每条 chip 形态（文本摘要 24 字截断 +
  title 全文）+ 操作钮上移/下移/移除/转 steer 单发（aria-label 携序号）；
- **steer 即发不占列**：running + steer 直接发 prompt（mode=steer），队列零增长；
- **投递点**（状态机）：① 正常收敛（running→idle）即时投递：未投递条目逐条以
  `prompt mode=followUp` 投递（idle 态首条经宿主 idle 分支成新 run 的 run-head，
  其余入 pi follow-up 队列）；② 新一轮 starting 补投（**停止后保留至下次运行**——
  aborted/error 不入投递点，用户已表达中断，插话随新轮投递 = #46 停止语义对齐）；
  `sent` 标记防重投（幂等）；
- **出列**：消息流 user_message 回声按文本 FIFO 匹配**已投递**（sent）条目出列
  （未投递不入匹配面——防 steer 同文即发误出列）；已投递条目行内「已投递」注记；
- **转 steer 单发**：未投递条目立即单发（running → mode=steer；idle → mode=auto
  经宿主 idle 分支成新 run）并出列；**已投递条目幂等拒绝**（pi 队列无单条撤销通道，
  重发必双份）；
- 上移/下移边界守卫（首条不上移/末条不下移）；移除任意条目；
- **setState 持久化**：queue/drafts 双域快照（含 sent 标记）；启动序列 getState
  恢复（形状校验容错：text 非字符串静默丢弃）——重载后已投递不重投、待回声可继续出列；
- **会话切换清空未投递插话**（session_reset——与旧会话语境绑定防跨会话误投）；
  history_loaded 不清（启动回放/刷新重建同会话，state 恢复面不被启动序列冲掉）。

### A-⑦ 草稿搁置

- `#btn-aside` 搁置钮（输入壳内发送钮左侧，图标钮 30×30 圆形，无文字）：
  输入框或 chip 行有内容才可用（空输入无物可搁）；
- 搁置：正文 + chip 附件（含粘贴原文承载——R-48 域兼容）原样入册 → 清空输入面 →
  草稿行（输入壳上方）展开「{N} 份草稿」+ 每份文本摘要（32 字截断 + title 全文
  与 chip 数注记）+ 恢复/删除钮；
- **恢复 = 两两交换零丢失**：草稿（文本+chip）进输入框，当前输入内容（文本+chip）
  原样转为新草稿（再写新内容两两交换，可无限往复对称；当前输入为空则不交换）；
  交换不超上限（splice 已腾位，push 恒 ≤ 20）；
- **上限 20**：第 21 份拒绝入册——不静默丢弃（toast「草稿已达上限 20 份…」），
  输入内容保留在输入框不丢；
- **删除 5s undo toast**：删除即出册 + toast「已删除草稿「{摘要}」+ 撤销钮」；
  点击撤销原位回插（其后有删除则尾插）；5s 后 toast 自消（撤销窗口关闭）；
- chip 附件恢复后 label ellipsis 收口（长粘贴原文不撑破 chip 行——.att-chip
  max-width 280px + .att-chip-label ellipsis）；
- setState 持久化（drafts 域与 A-⑥ 同快照）；getState 恢复容错同上。

## 单测（新增 38 = composer-batch-a 30 + composer-batch-a-restore 4 + input-area 改写净增 4；input-area.test.ts #48 同槽面随规格改写 22→26）

- `test/unit/composer-batch-a.test.ts`（30，含 A-⑤ 对齐 2 例——scrollHeight 实例级 mock 判据锚）：
  - A-①（2）：模板初始 + 运行态复位双源同文、不空指三入口；
  - A-②（2）：.running 类切换状态机 + CSS 契约（cursor:wait/opacity .62）；
  - A-③（5）：role=meter 升级结构、无数据撤 aria、常规用量 aria+剩余+accent 档、
    三档变色（74/80/95 + 回落降档）、CSS token 契约；
  - A-④（5）：vi.spyOn(Date,"now") 定步进时钟——实时段数值精确锚定（1000 tok/s）、
    零增量不闪 0（首样本无段 + 有段后保持）、完成定格「上轮 N tok/s」+ 新轮重置 +
    无测量轮不杜撰、格式源码锚 + 1830 取整锚、idle 不入测量面；
  - A-⑥（7）：followUp 入列（零即时 prompt 判据锚 + state 快照 + 操作钮在场）、
    steer 即发不占列、正常收敛投递 + sent 标记 + 幂等、停止后保留/starting 补投
    （#46 对齐）、回声出列（未投递同文不入匹配面）、条目操作（重排/转steer幂等/移除）、
    会话切换清空；
  - A-⑦（5）：搁置（含粘贴 chip 承载原文完整保留判据）、交换零丢失（对称往复）、
    上限 20 拒绝不丢输入、删除 undo 原位恢复、粘贴域兼容；
  - 交叉（1）+ setState/getState 源码锚（1）。
- `test/unit/composer-batch-a-restore.test.ts`（4）：getState 种子恢复（合法回册/
  非法静默丢弃/sent 保真）、恢复态即活（回声出列 + 投递不重投）、恢复草稿继续操作
  （chip 回输入面）。
- `test/unit/input-area.test.ts` 改写（22→26）：#48 同槽面退役 → A-⑤ 双钮分离面
  （新 #btn-stop 手术创建/idle 隐藏/图标钮无文字/写域纪律；恒发送语义 + aria 联动 chip；
  停止幂等；单图标分离；running 空输入隐藏；CSS 契约四条：红色系 token/呼吸迁移/
  对齐让位/同槽 crossfade 退役清零）。**改写依据**：任务单明示「#48 已退役的旧
  btn-stop 引用注意（新钮同 id 允许，语义全新）」——同槽双态断言随规格演进为双钮
  分离断言，#48 其余域（布局重排/chip 条件显隐/Enter 语义/自动增高/壳层圆角/
  overflow 守卫）零触碰全绿。
- R-48 教训锚定：交互行为判据 = 消息载荷（prompt/abort objects）+ DOM 状态
  （hidden/disabled/aria/类）+ state 快照（queue/drafts）三面，不以样式为唯一判据。

## P-10 变异自证（/tmp 备份→变异→跑→还原，零仓库污染，还原后 diff 复核一致）

- 变异 1「去队列入列」= main.ts sendInput 删 followUp 入列分支（直发永不入列）→
  **红 6**（A-⑥ 状态机全数：入列/收敛投递/停止保留/出列/条目操作/会话切换）；
- 变异 2「去草稿交换」= main.ts restoreDraft 删当前输入保存 → **红 1**
  （A-⑦「恢复 = 两两交换零丢失」——交换判据锚生效）；
- 还原后 30/30 全绿；`diff` 复核 = 零仓库污染。

## 门禁

- typecheck **0**；
- unit 31 文件 **359**（321 既有 + 4 input-area 改写净增 + 30 composer-batch-a + 4 restore）；
- integration 8 文件 **48**（零改动全绿）；
- 裸跑（vitest run 全量）39 文件 **407**（369 既有基线 + 38 新增/改写净增）；
- audit --package-lock-only **0**（稳态未破）；
- #48/#53 既有域兼容：input-area（同槽面改写后全绿 + 其余 #48 域零触碰）、
  design-tokens（token 纪律——批次 A 新 CSS 全 --sd-* token 引用零裸色，
  组件规则域零 --vscode- 直引断言绿）、ui-isolation（冻结面零触碰）、
  paste-badge（R-48 域兼容——chip 承载与搁置/恢复交互全绿）、session-sidebar
  （#48 footer 结构兼容断言——新增 queue-row/draft-row 在 #input-col 内不触
  footer 结构面）、ui-budget/esbuild 入口零改动。

## 断点（遗留与边界如实登记）

1. **A-④ 速度精度口径**：usage_info 事件驱动非匀速（宿主 message_update 携带
   usage 才推），相邻样本间隔由事件流决定——长间隔样本稀释瞬时速率（下一样本到来
   才更新）；usage_info 宿主侧有值去重（emitUsageInfo 快照比对），零增量不发——
   webview 侧「无增量静默」与宿主去重双保险。速率展示为指示性参考值非精确计量
   （数据源本身即流式粒度）。
2. **A-⑥ 队列文本匹配面**：出列按回声文本精确匹配（sendInput 原样投递 → pi 回声
   文本一致即命中）；若 pi 侧对 follow-up 文本作改写（skill/template 展开），
   精确匹配不命中 → 条目保留「已投递」至队列快照权威收敛前（保守口径：宁保留
  不错删；宿主账本 bindQueuedTexts 同语义兑底 pi 队列真实态）。
3. **A-⑥ 投递时序窗**：正常收敛投递点在 run_state=idle 事件到达时——pi 侧
   follow-up 队列尚未开始处理的窗口内用户可见「已投递」注记，随后回声出列；
   starting 补投与新 run 的 prompt 竞窗（宿主串行处理 postMessage，顺序保真）。
4. **A-⑤ 对齐判据 jsdom 局限**：scrollHeight 无布局引擎恒 0 → 单测只锚
   data-stop-alignment 源逻辑与 CSS 契约（真机高内容贴顶为 CSS 实现面，
   不可运行时判定——#D-10 同口径注记）。
5. **A-⑦ 撤销回插位**：删除后又有新搁置入册 → 撤销回插到 min(index, length)
   （原位若已被占则尾插）——语义注记，不丢单。
6. **A-② 与批次 B 模型选择器搜索的交叠**：wait 态仅样式降权；批次 B 若改造
   选择器打开行为（搜索框），本批 .running 类与新行为正交（样式叠加零冲突）。
7. **#48 断言改写面**：input-area.test.ts 8 个同槽断言随 A-⑤ 规格演进改写为
   双钮分离断言（改写依据见 §单测）；若需保留 #48 历史口径快照，可在批次 B/C
   交付时由总调度裁决是否加历史留痕注记（本批以规格演进为准，无静默语义变更——
   任务单明示语义全新）。
8. **FR-CHAT-10③ 可访问性名称演进**：running 打字态 #btn-send aria =
   「插话发送（steer）/排队至本轮结束（follow-up）」（批次 A-⑤ 规格）——FR 本体
   「发送动作可访问性名称 = 发送」子句在 idle 态逐字维持；运行态插话为新行为域，
   规格演进登记于 §A-⑤ 批内澄清注记。若需 FR 本体改写（运行态例外条款），留批次
   B/C 或需求基线修订时总调度裁决。

## 未 commit（纪律）
