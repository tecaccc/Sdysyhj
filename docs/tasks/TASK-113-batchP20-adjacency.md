# TASK-113 ｜ 批 P20：思考块折入邻接判据（Issue #223，fresh context——60 分钟窗口）

> 来源：Issue #223「[BUG] 思考窗口在思考结束后随组卡聚合消失——思考块应保持独立可见
> （#129 折入口径修订）」。正文为权威规格（匿名 REST 亲取：`curl -s --http1.1
> "https://api.github.com/repos/tecaccc/Sdysyhj/issues/223"`，全读）。核心澄清口径
> （用户明示，正文权威）：**思考后直接接工具（thinking 紧邻 toolcall）→ 折入组卡；
> 思考后是正文（thinking 后随 text 块）→ 独立渲染于正文上方（不折入）**。执行：研发
> Agent（fresh context；60 分钟预算；无 git commit；无平台写；禁 CPU 压力 worker；
> 禁 git stash——变异经 /tmp 备份 + sha256 前后核证还原 §3）。**无断点——窗口内闭环交付**。

## §0 写域亲证 + 编号防撞 + 开工基线

**编号防撞亲证（开工时点，P-21）**：`grep -rn "TASK-113"` 全仓（node_modules 排除）=
**零占用**；`ls docs/tasks/` 末位 = TASK-112（batchP19-lastseg）——**TASK-113 = 顺延
下一号**（无跳号无撞号）。

**开工基线亲证（HEAD = 68d179f 时点）**：`git status --short` = 零未提交（工作树全净）。
前置面亲读：`webview/render/messages.ts`（flowAppendToolTurn 终稿面走查 /
flowCollectToolTurnEarly 提前收拢面走查 / flowRelayoutToolRun 分段器 /
toolTurnTextPreambles #221 前言单源先例）+ 既有族七件（toolcards-aggregation-v2/v3、
toolcards-crossmessage-batchO3、toolcards-earlyfold-batchP3、toolcards-inmessage-text、
messages-toolcards）+ thinking 族（thinking-block-window / thinking-end / thinking-count）。
**根因复核亲证**：两入口 disposition 走查中 thinking 分支无条件
`push({ kind: "member" })`——消息级整批折入（#191 口径），`[thinking,text,toolcall]`
形态的前言思考（后随正文）与直连思考（后随工具）被同批折入——与 Issue 正文根因锚逐行
对账一致。v3 族（buildFinalNodes 单消息非 toolTurn 通道）零涉——两入口写域外，零触碰。

**写域（收工态亲证）**：`git status --short` = **3 改 + 1 新建 = 4 文件**：
`webview/render/messages.ts`（邻接判据单源 + 两入口消费 + 分段器段中立注释——聚合域
唯一主战场）✅ / `test/unit/toolcards-adjacency-batchP20.test.ts`（新建 9 例——四形态
矩阵 + 连串一体 + 终轮边界）✅ / `test/unit/toolcards-inmessage-text.test.ts`（既有族
改锚 2 例 + 头注留痕）✅ / `test/unit/toolcards-crossmessage-batchO3.test.ts`（既有族
改锚 1 例 + 头注留痕）✅ + 本单 ✅。
**禁面零触碰亲证**：src/**、webview/main.ts、webview/main/**、webview/styles/**
（styles.css 为 build 生成物——重跑 build 后 `git status` 零 M 态，字节守恒亲证）、
package.json 全零改动；git 一切写零操作（`git show HEAD:...` 仅只读取件用于红先对照
——零 git 写）；零平台写（本窗未触碰 .env）；零 MCP；零 CPU 压力 worker；零 git
stash（变异 /tmp 备份→还原，sha256 前后核证 §3）。

## §1 判据实现形态定夺（任务单授权面——最小侵入为准）

**定夺：thinking member 资格单源辅助 `toolTurnThinkingMembers(blocks,
isToolcallMemberAt)`（两入口共源消费——与 #221 toolTurnTextPreambles 同构形态）+
非邻接 thinking 以段中立 flat（preamble=true）独立渲染**。备选形态（独立第三
disposition kind "thinking-flat" / 分段器对 thinking 节点位置判别）弃选留痕：第三 kind
使步③ flat 分派裂为双分支——侵入更宽；位置判别须在 relayout 重导出 block 类型上下文
——跨函数状态面更大。preamble 位单字段复用（#221 前言语义扩展为「段中立 flat」）：
步③ 渲染分派零改动（flat 恒按块序直出），仅判定面收窄。

| 判据点 | 落点 | 定夺留痕 |
|---|---|---|
| thinking member 资格 = 其后紧邻块为 toolcall member | `toolTurnThinkingMembers` 逆序单遍走查：`memberAt[i] = isToolcallMemberAt(i+1) \|\| (blocks[i+1].type === "thinking" && memberAt[i+1])` | **连串思考一体**（Issue 字面「跳过同消息内其他 thinking 块」）：逆序传递使串内资格自串尾回溯——串尾邻接 toolcall 整串折入；串后随 text/错误卡/展开豁免/串尽消息尾整串独立（O(n) 单遍，无前向重复扫描） |
| 邻接作用域 = 同消息内 | helper 输入 = 本消息 `blocks` + 本入口 `isToolcallMemberAt` 闭包 | Issue 字面「同消息内」+ disposition 快照冻结语义（#185：各消息快照冻结于自身事件点——跨消息前向邻接须改判后消息触发重走先行消息 disposition，违反冻结红线）；真实数据中间轮 thinking 100% 块序首位（151/151）——跨消息尾首相接形态不存在于两入口数据面 |
| 两入口 member 判据差异承续 | 各入口自带 `isToolcallMemberAt`（终稿面 = success 判据 / 提前收拢面 = status 无关）→ 邻接判定随各自 member 判据同面推导 | #191 既有设计差异不因 #223 收敛——判定**推导规则**单源（helper），判据**输入面**随入口语义；早收覆写幂等既有通道（终稿面 running 消息 thinking 暂非 member → 早收覆写后转 member——快照终态一致） |
| 非邻接 thinking flat = 段中立 | 两入口 `preamble: true`（终稿面直推 / 早收面 `thinkingFlatAt` 原块序标记于快照重建位合并） | 独立窗与组卡共存（Issue 验收 1「组卡仅含工具卡」须段中立——若照普通 flat 断段，`[thinking,text,tc]×2` 每轮被自身思考窗隔断 → 恒单例段零组卡，聚合面回退 #221 修前形态）；渲染位保序（步③ flat 按块序直出——思考窗位于其正文上方） |
| 折入面零变化 | buildToolGroupCard 零触碰（思考×N 计数/上置块序/摘要/耗时/图标全源既有） | Issue 口径「计数保持——仅判定收窄」；早收面防御性上置分区（[tc,thinking,tc] 未来形态）仅及 member 位——非邻接思考不进 member 序零涉 |
| #221 前言 text 判据零触碰 | `toolTurnTextPreambles` 零改动（text 位计算不变） | Issue 字面「#221 前言 text 判据零触碰」；非邻接思考段中立项与前言项独立标记（早收面 `preambleAt[index] \|\| thinkingFlatAt[index]`）——两判据零合并推导 |

**既有族改锚面（语义修订留痕——Issue 验收 5 授权）**：
`toolcards-inmessage-text` ① 终稿面/早收面 2 例（`[thinking,text,tc]×2` 折入断言 →
卡仅工具 + 思考窗组外在位 + 渲染位改锚）；`toolcards-crossmessage` ③ 思考计数 1 例
（`[tool][thinking][thinking,tool]` 纯思考轮消息级整批折入退役 → 独立窗 + 计数 2→1
+ m2 壳恒显改锚）。⑤ 同构例为比较断言（两路径同构性）零改锚自然承续。

## §2 红先义务留痕（实现前跑红——修前版对照跑）

**新建 `test/unit/toolcards-adjacency-batchP20.test.ts`（9 例）对照修前版定向跑**
（修前版取法：`git show HEAD:webview/render/messages.ts > messages.ts`——git 只读取件，
修后版 /tmp 备份 sha256 核证还原）：
`npx vitest run test/unit/toolcards-adjacency-batchP20.test.ts` → **3 红 / 6 绿**：
- **① 形态 1 族 3 例红**（早收面诊断锚 + 终稿面历史序 + 连串后随 text）：修前消息级
  整批折入 → 组内 = 2 / 组外 = 0 / 卡含思考成员——断言组外 = 2、组内 = 0、卡仅工具全红
  （任务单诊断锚口径：每消息 blocks = [thinking,text,toolcall(running)]、toolcall_start
  index = 2、message_final 后 toolcall_status(running)，双轮后 .thinking-details 组外
  计数 = 2 且组内 = 0）；
- **② 直连 2 例 + ③ 中位/连串一体 3 例 + ④ 终轮 1 例绿**（语义锚——修前绿防漂移：
  `[thinking,toolcall]×2` 折入计数、`[text,thinking,toolcall]` 中位折入、终轮排除 +
  run 边界收口）。

修后版定向复跑：**9/9 绿**（sha256 核证一致：7b54495f…→还原后同值）。

## §3 P-10 变异自证红点锚定（/tmp 备份→变异→定向跑→还原，零仓库污染）

对终版 `webview/render/messages.ts`（sha256 = 9407c838…，还原三次核证均「成功」）
三向变异，每向后定向跑新例簿：

| 变异 | 变异点（单点摘除） | 定向跑结果 |
|---|---|---|
| 1「邻接豁免摘除回消息级」 | `toolTurnThinkingMembers` 赋值改 `memberAt[index] = true`（thinking 无条件 member——回 #191 消息级） | **3 红**（① 形态 1 族全红：前言思考/连串非邻接思考复折入组卡） |
| 2「连串思考一体摘除」 | 逆序传递项摘除（`memberAt[i] = isToolcallMemberAt(i+1)` 直判——串内前位思考不随串尾传递） | **1 红**（③ 连串一体例：`[think,think,tc]×2` 串首思考掉出 member → 思考×4 断言红） |
| 3「终轮排除破坏」 | `finalize` 非工具轮分支 run 边界复位摘除（`resetToolFlowAggregation()` 删除——终轮后段不收口） | **1 红**（④ 终轮例：后续 run 工具并入旧段 4 工具一卡，两卡断言红） |

还原核证：每向变异后 `cp /tmp` 还原 + `sha256sum -c` 「成功」；三向毕定向复绿 **9/9 绿**。

## §4 自测门禁（全绿）

- `npm run typecheck`：**0 错**（tsc --noEmit 零输出）；
- `npm run build`：**通过**（生成物零漂移——git status 无 styles M 态，字节守恒）；
- `npm run verify:unit`：**131 文件 / 1826 例全绿**（基线 130 文件 1817 例 + 本批
  新增 9 例 = 1826；131 文件 = 130 + 新 1）；
- `npm run verify:integration`：**9 文件 / 50 过 + 1 skip**（基线口径内——已知 flake
  四判据本窗零出现，定性：零 flake）。

## §5 交付断言口径映射（Issue #223 验收 1~5）

| 验收 | 落点 |
|---|---|
| 1 `[thinking,text,toolcall]×2` 两思考独立于正文上方 + 组卡仅工具卡（红先） | 新例 ① 3 例（早收诊断锚 + 终稿历史序 + 连串后随 text） |
| 2 `[thinking,toolcall]×2` 直连折入 + 计数在位 | 新例 ② 2 例（终稿 + 早收，修前绿锚防漂移）+ 既有 earlyfold ⑥/crossmessage ③ 第二例回归 |
| 3 `[text,thinking,toolcall]` 中位直连折入 | 新例 ③ 前两例（终稿 + 早收） |
| 4 终轮 `[thinking,text]` 正文上方（终轮排除零变化） | 新例 ④（终轮独立 + run 边界收口）+ 既有 earlyfold ⑥ 终轮例回归 |
| 5 #181/#194 零回退 + 既有族零回退（折入断言改锚留痕） | 新例 ① 折叠态/文本面断言 + 全量 unit 1826 绿（改锚 3 例留痕 §1/§2） |

**断点：无**（窗口内闭环——实现/红先/变异/门禁/台账全链落地）。
