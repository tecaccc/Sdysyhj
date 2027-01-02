# TASK-111 ｜ 批 P18：工具轮消息内叙述文本分段判据细化（Issue #221，fresh context——60 分钟窗口）

> 来源：Issue #221「[BUG] 工具轮消息内叙述文本致组卡永不聚合——分段判据需细化（text 前言
> 不断段）」。正文为权威规格（匿名 REST 亲取：`curl -s --http1.1
> "https://api.github.com/repos/tecaccc/Sdysyhj/issues/221"`，全读）。派发令已定夺修向
> （B 口径细化——非推翻）与红先义务。执行：研发 Agent（fresh context；60 分钟预算；
> 无 git commit；无平台写；禁 CPU 压力 worker；禁 git stash——变异经 /tmp 备份 + sha256
> 前后核证还原 §3）。**无断点——窗口内闭环交付**。

## §0 写域亲证 + 编号防撞 + 开工基线

**编号防撞亲证（开工时点，P-21）**：`grep -rn "TASK-111"` 全仓 = **零占用**；
`ls docs/tasks/` 末位 = TASK-110（batchP17-modelname）——**TASK-111 = 顺延下一号**（无跳号
无撞号）。

**开工基线亲证（HEAD = dd99669 时点）**：`git status --short` = 仅未提交工作树诊断复现件
`?? test/integration/agg-regression-repro.test.ts`（本批收编对象，§2）。前置面亲读：
`webview/render/messages.ts`（flowAppendToolTurn :532 终稿面走查 /
flowCollectToolTurnEarly :560 提前收拢面走查 / flowRelayoutToolRun :594 分段器
「平铺即断段」根因锚——三处即聚合域全战场）+ 既有族四件（toolcards-aggregation-v2/v3、
toolcards-crossmessage-batchO3、toolcards-earlyfold-batchP3）+ messages-toolcards 全文。
**根因复核亲证**：消息形态 `[thinking,text,toolcall]` 的 disposition 序 = `[member,
flat(text), member]`——每个 toolcall 被自身消息 text 前言隔断成单例段 → 恒 <
TOOL_GROUP_MIN_RUN(2) → 永不成卡（Issue 正文根因锚与本仓代码逐行对账一致）。

**写域（收工态亲证）**：`git status --short` = **2 改 + 2 新建 = 4 文件**（诊断件已收编
退役——rm 后不在册）：
`webview/render/messages.ts`（分段判据细化——聚合域唯一主战场）✅ /
`test/unit/toolcards-inmessage-text.test.ts`（新建 13 例）✅ /
`test/unit/toolcards-earlyfold-batchP3.test.ts`（既有族改锚 1 例——§2 留痕）✅ /
`test/integration/toolcards-inmessage-text.test.ts`（新建 3 例[2 确定性 + 1 环境门控
skip]——诊断件收编正式簿）✅ + 本单 ✅。
**禁面零触碰亲证**：src/**、webview/main.ts、webview/styles/**（styles.css 为 build
生成物，重跑 build 后 `git status` 零 M 态——字节守恒亲证）、package.json 全零改动；
git 一切写零操作；零平台写（本窗未触碰 .env）；零 MCP；零 CPU 压力 worker；零 git
stash（变异 /tmp 备份→还原，sha256 前后核证 §3）。

## §1 判据实现形态定夺（任务单授权面——最小侵入为准）

**定夺：disposition 增 `preamble` 位（flat 变体单字段布尔）+ 前言判据单源辅助
`toolTurnTextPreambles(blocks, isToolcallMemberAt)`（两入口共源消费——勿双轨漂移）**。
备选形态（分段器对 flat 节点增加位置上下文 / 独立第三 disposition kind "preamble"）
弃选留痕：位置上下文须把「本消息首个 toolcall member 位」透传进 relayout——跨函数
状态面更大；第三 kind 使步③ flat 分派从单分支裂为双分支——侵入更宽。单字段布尔形态：
步③ 渲染分派零改动（preamble 与否均按块序直出），仅分段器一处 `else if (!disp.preamble)`
判定增量——最小侵入成立。

| 判据点 | 落点 | 定夺留痕 |
|---|---|---|
| 前言边界 = 同消息内首个 toolcall member 之前的 text | `toolTurnTextPreambles`：`blocks.map((b,i) => b.type === "text" && i < firstToolcallMember)`（firstToolcallMember = -1 时恒 false） | **text-only 消息零豁免天然兜底**：无 toolcall member → firstToolcallMember = -1 → `i < -1` 恒 false——#185 ②「前后各成段」口径零新规则保持；**非 text 块恒非前言**：`b.type === "text"` 门——错误/中止卡/展开豁免卡/未知块（#89 断段语义）零触碰 |
| 两入口 member 判据差异承续 | 各入口自带 `isToolcallMemberAt` 闭包（终稿面 = success 判据 / 提前收拢面 = status 无关）→ 前言边界随各自 member 判据同面推导 | #191 既有设计差异（冻结基础面分双通道）不因 #221 收敛——前言判据**推导规则**单源（helper），判据**输入面**随入口语义（终稿面 running 消息的 text 暂非前言 → 早收覆写后转前言——幂等覆写既有通道，快照终态一致）；member 分类闭包兼供走查共指（member 分类与前言边界零双轨） |
| 早收面 thinking 上置 × 前言索引 | 前言标记按**原块序索引**（`preambleAt[index]`），flat 位不因 member 上置漂移 | #191 上置只重排 member 位消费序，flat 位恒原块序——前言判定与 flat 渲染位同源索引，零漂移 |
| 分段器豁免 | `else if (!disp.preamble) open = null`（前言 flat 零动作） | 前言不终结在途段（不 OPEN 段亦不 CLOSE 段——纯透明）；段成员仍唯 member 序——阈值计数零变化 |
| 段内 flat 渲染位保序 | 步③ 零改动：flat 节点按 disposition 位直出；卡渲染位 = 段首成员块位（既有语义零变化） | 行为面走查（单测锚定）：`[thinking,text,tc]` 宿主 = `[卡, text]`（卡锚 thinking 块位 0，text 本体块位 1 不动——节点同一零重建）；`[text,tc]` 宿主 = `[text, 卡]`（卡锚 c1 块位 1——前言在卡前）；跨消息贡献消息（段首在先行消息）= 前言 text 留本壳（卡宿先行消息——跨消息聚合既有宿主语义）。text 可见性与块位不因聚合漂移（B 口径原意）；与卡内成员的相对序变化仅限成员折入卡本身的固有位移（#185 既有），非 flat 重排 |

## §2 红先义务留痕（实现前跑红——双簿双跑）

**新建 `test/unit/toolcards-inmessage-text.test.ts`（13 例）实现前定向跑**：
`npx vitest run test/unit/toolcards-inmessage-text.test.ts` → **5 红 / 8 绿**：
- ①前言聚合 4 例 + ⑤同构 1 例红（修前零组卡形态——`[thinking,text,tc]×2` /
  `[text,tc]×2` / 前言接续生长段 / 早收面 running 全链，组卡断言 expected 1 received 0
  ——Issue 根因确定性复现于单测面）；
- ②后置断段 4 例 + ③text-only 断段 2 例 + ④阈值/非文本 flat 2 例 + ①位次对照基线
  （终稿面 A：`[tc,text]+[tc]` 零卡）绿——语义锚（修前恰合——修后仍绿防漂移）。
实现后同文件 **13/13 复绿**。

**新建 `test/integration/toolcards-inmessage-text.test.ts`（确定性 2 例 + 门控 1 例）
实现前定向跑**（beforeAll 经仓库 esbuild.mjs 子进程重建 media/main.js——修向入 bundle
亲证）：场景①（真实 bundle 全链 `[thinking,text,toolcall]×2` → 跨消息组卡 + 叙述
平铺可见）**红**（expected 1 received 0——诊断件场景 G 机制锚的 bundle 面复现）；
场景②（`[tc,text,tc]` 后置断段 → 零卡 + 三卡原始序）绿——回归锚；场景③（真实 pi
全链）环境门控 skip（`SDYSYHJ_REAL_PI_E2E=1` opt-in——缺省零网络/模型依赖）。实现后
**2 通过 + 1 skip 复绿**。

**既有族改锚留痕（改锚面如涉——1 例）**：`toolcards-earlyfold-batchP3.test.ts`「text
轮打断 B 口径保持」原夹具 `[text, running c1]`（text 先于本消息 toolcall）= 本批前言
形态——修后按 #221 不断段（原断言 `allGroups().length === 2` 必红）。改锚 = 该例夹具
改 **text-only 轮**（`[textBlock]` 单块消息——消息级叙述，#185 ②「前后各成段」口径
在提前收拢语境的锚；后段成员迁 m3/m4，卡宿断言随之 m2→m3）；前言形态覆盖随迁新簿
早收面例（`[thinking,text,tc]×2 running` 流式全链）。改锚后 17/17 绿。**其余既有族零
改动**：v2/v3/messages-toolcards 走 buildFinalNodes 单消息通道（零 toolTurn 夹具——
grep 亲证零交集）；O3 ② text 夹具 = text-only 轮（非前言形态，零改锚）。

**诊断件收编定夺留痕**：`test/integration/agg-regression-repro.test.ts`（未提交工作树
诊断载体，7 例实测 5 failed/2 passed——dispose 契约错配[onAny 返回形] + 场景 F 真实 pi
不可用 + boot 未处理拒绝噪声，即「诊断噪声面」本体）收编处置：
- **确定性面（场景 G 机制验证）**→ 转正式断言（断言向 = 修后形态：组卡形成）——集成簿
  场景①；
- **诊断噪声面清理**：A/B/C/D/E 嫌疑排除矩阵（池路由/分歧 id/快照重推/宿主链——排除
  结论已在 Issue #221 正文留痕「合成帧矩阵全绿」；全链覆盖由集成簿场景①[真实 bundle +
  真实 ChatPanel 模板] + 既有 golden 族承接）、每例重挂 ChatPanel 重复 eval（收敛为单一
  `bootWebview()` 辅助 + 统一 afterEach 清场）、console.log 诊断打印（正式簿零诊断
  噪声）、fake bridge 契约修正（onAny 返回退订函数 + ready 四读方法补齐——chatPanel
  vscode.Disposable 包裹消费契约对齐，boot 零未处理拒绝）；
- **真实 pi 全链（场景 F——非确定性依模型构成）**→ 保留环境门控 opt-in 形态（缺省
  skip，零常规门禁依赖）。载体文件 rm 退役（未提交态零 git 面——git status 收编前后
  对账亲证）。

## §3 P-10 变异自证（≥3 向——/tmp 备份→变异→定向红→sha256 核证还原→定向复绿）

备份锚：`sha256sum webview/render/messages.ts` = `04c57498…860bb97`（/tmp/messages.ts
.p10-bak 副本同值）。每向变异后定向跑 `toolcards-inmessage-text`，还原后 sha256 复核
同值 + 定向复绿。

| 变异 | 手术 | 红点（定向跑） | 还原核证 |
|---|---|---|---|
| ① 前言豁免摘除（分段器 flat 恒断段——回退 #185 原口径） | flowRelayoutToolRun 分支 `else if (!disp.preamble)` → `else` | **5 红 / 8 绿**（①前言聚合 4 例 + ⑤同构 1 例——前言形态全灭；锚点例恒绿） | sha256 复核 `04c57498…` ✓ 复绿 30/30（含 P3 改锚族） |
| ② 后置断段摘除（前言判据退化为「消息内任意 text 豁免」） | toolTurnTextPreambles 返回 `b.type === "text" && firstToolcallMember >= 0`（位次条件摘除） | **3 红 / 10 绿**（②后置断段 3 例[终稿面单消息 + A 对照 + 早收面]——收束语义击杀） | sha256 复核 `04c57498…` ✓ 复绿 30/30 |
| ③ text-only 断段摘除（无 toolcall member 消息的 text 误豁免） | toolTurnTextPreambles 返回条件增 `|| firstToolcallMember < 0` | **2 红 / 11 绿**（③text-only 断段 2 例——#185 ② 回归击杀） | sha256 复核 `04c57498…` ✓ 复绿 30/30 |

## §4 写域清单 + 自测数字（自测全绿交付）

- **typecheck**：`npm run typecheck` → **0 错误** ✅（收编集成簿两处诊断件遗留类型
  契约修正随批清：resolvePiRuntime 配置[piRuntime 必填 + deps 无 logger]——§2 噪声
  面清理的 typecheck 面延伸）。
- **build**：`npm run build` → esbuild 双入口产出成功（media/main.js 2.0mb）✅；
  styles.css 生成物重拼后 `git status` 零 M 态（字节守恒——本批零 CSS 触碰亲证）。
- **verify:unit**：`npm run verify:unit` → **129 文件 / 1805 例全绿**（基线 128 文件/
  1792 例 + 新例 13 = 1805 ✓ 对账；P3 改锚例含于既有 17 例计数）。
- **verify:integration**：`npm run verify:integration` → **9 文件 / 50 通过 + 1
  skip（51）全绿**（基线 48 + 收编确定性 2 + 环境门控 skip 1 ✓ 对账）。**已知预存
  flake（ui-golden-dom「外部修改横幅」签名——TASK-109/110 台账在案）本批跑零出现**
  （单跑全量一次即绿）；四判据定性预登记：①若现签名 = `waitFor 超时：刷新确认 toast`
  （ui-golden-dom :823）；②复跑即绿（定向单跑该文件 + 全量复跑双绿——仅并行负载下
  偶红）；③写域正交 = 本批改动面（render 层分段判据 + toolcards 测试）× 该例消费面
  （宿主 file-watch 轮询 + 刷新确认 toast）零交集；④预存性 = 前批台账同签名在案
  （本批改动不涉该链路——grep 亲证 chatPanel/sessionStore 零触碰）。
- **变异红数合计**：① 5 + ② 3 + ③ 2 = **10 红点**（三向红先/锚点判别力自证——
  锚点例在三向变异下恒绿，判据边界互斥亲证）。

## §5 断点

无——窗口内闭环交付。
