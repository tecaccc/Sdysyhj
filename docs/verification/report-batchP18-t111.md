# 独立核验报告 ｜ daf5fc1（#221 分段判据细化，TASK-111）｜ 批 P18 r57（fresh context）

> **核验角色**：独立核验 Agent（fresh context——与研发/总调度零共享上下文）。**核验对象**：交付提交 `daf5fc1`「fix(ui): #221——批 P18 工具轮消息内叙述分段判据细化(TASK-111)」（tag `ready-for-verify-r57`，annotated 双证亲证——主仓 + 克隆 `git cat-file tag` 同指 `object daf5fc13933fe3e26f298e2733e6bf4570e66328`，type=commit，tagger 总调度 Agent 1798856648 +0800，tag message「交付验收 批 P18 分段判据细化(TASK-111——#221)」）；基线 = `dd99669`（daf5fc1^，`git log` 亲证父提交，单提交区间 `git rev-list --count dd99669..daf5fc1` = 1）。**规格权威** = Issue #221 正文（匿名 REST 亲取 `curl -s --http1.1 "https://api.github.com/repos/tecaccc/Sdysyhj/issues/221"` HTTP 成功、全读——现象[工具轮消息内叙述致组卡永不聚合]/根因[#185 B 口径「平铺即断段」× `[thinking,text,toolcall]` 形态每 toolcall 被自身消息 text 隔断成单例段，恒 < TOOL_GROUP_MIN_RUN(2)]/修法[B 口径细化非推翻：消息内 toolcall 前置 text 不断段 + 既有断段语义保持 + 两入口同源细化 + 段内 flat 渲染位保序]/验收四条）；任务单 `docs/tasks/TASK-111-batchP18-segmentfix.md` 仅作待核验声明清单（不采信）。
> **执行环境**：`/tmp/sdysyhj-verify-r57/repo`（`git clone --no-hardlinks` 主仓 → `git checkout ready-for-verify-r57`，HEAD=daf5fc1 亲证）+ `npm ci --prefer-offline --no-audit --no-fund` rc=0（首跑成功零重试；allow-scripts warn 非错）。全部测试/变异/基线时光复现在克隆内执行（基线经 `git worktree` 独立目录 + node_modules 拷贝，源码零混态，用毕已移除）；主仓 `/data/workspace/Sdysyhj` 全程只读（唯一产物 = 本报告；git 零写、零 stage、零 stash，`git status --short` 前置态与写入前双查均空）；未读 `.env`；禁 CPU 压力 worker；禁 MCP；变异 = /tmp 备份 + sha256 前后核证 → python 精准变异 → 定向跑红 → `cp` 还原 → sha256 双核证（含 tag blob 交叉核证）。

---

## 总结论：**PASS（无保留放行）**

**判据**：Issue #221 验收四条逐项代码事实 + 测试断言亲读亲跑成立（①**`[thinking,text,toolcall]×2` → 一张跨消息组卡**——前言 flat 豁免断段（`messages.ts:662` `else if (!disp.preamble)` 单行收窄）+ 判据单源 `toolTurnTextPreambles`（:508-513，两入口共源消费）+ 13 例新簿 + 集成场景①（真实 bundle 全链）亲跑绿 + 基线时光复现 5 红[零组卡形态——Issue 根因确定性复现]；②**#185 ② text-only 消息间隔前后各成段 + 1 工具段平铺阈值保持**——③节 2 例 + ④节 1 例绿锚 + 阈值计数零变化亲读[前言 flat 零动作不 OPEN 不 CLOSE，段成员仍唯 member 序]；③**`[tc,text,tc]` 消息内后置 text 断段保持**——②节 4 例（含 A/B 位次对照——同两轮消息形态判据差异直证）绿锚；④**历史/实时同构 + toolcards 族零回退**——⑤节 fromUiMessage 静态序 vs 流式早收序全等断言 + unit 全量 1805 绿 + P3 改锚族 17 例复绿）；五门禁净态亲跑全绿（tsc 0 / build ✅ / unit **129 文件 1805 例**[基线 128/1792 + 13 新例算术双证] / integration **9 文件 50 通过 + 1 skip 单跑一次即绿零 flake** / audit 0）；写域对账 = **5 文件 = 2 M + 3 A**（name-status 亲数）与任务单 §0 逐字一致、**越域零容忍亲证**（`git diff dd99669..daf5fc1 -- src/ webview/main.ts webview/styles/` = **0 行**；`.gitignore` = 0 行；诊断复现件退役三证[git log --all 零命中 + 主仓工作树零残留 + 克隆 tag 态零文件]）；**红先基线时光复现逐字命中**（基线 dd99669 worktree + 新簿拷入 → 单簿 **5 红 | 8 绿** 红例清单亲录 §F[=①前言 4 例+⑤同构 1 例，零组卡 expected 1 received 0] + 集成簿场景①红/②绿/③skip——与任务单 §2 自述逐字一致）；**变异自证四向**（研发三向红数**逐字复现**——①前言豁免摘除 5 红 / ②位次条件摘除 3 红 / ③text-only 豁免增项 2 红 + 自创 MUT-④「单源破坏」4 红[⑤同构断言红 = 单源承载性独立实证]）+ 还原 sha256 双核证（messages.ts `04c57498…860bb97` 与任务单 §3 自述 sha **交叉一致** + tag blob 一致）+ 终局 30/30 复绿 + 克隆净态空；**真实 pi 场景门控亲跑**（pi 在 PATH → `SDYSYHJ_REAL_PI_E2E=1` 两跑 **3/3 全绿** 含场景③ 真实双工具轮全链组卡——非确定性形态两跑皆过留痕）；**改锚 1 例语义核零吞锄**（§E——原夹具 `[text, running c1]` 即前言形态按 #221 应聚[改锚前必红]→ text-only 轮改锚合理性成立 + 前言覆盖迁新簿早收面例亲证 + 原断言面全保持）；tag 双证 + 门禁表一致（任务单 §4 自测数字与亲跑逐字一致）+ FR 面零修订涉入 + 台账行核验后追加形态与 P17 先例一致。**本核验未发现实现缺陷**；观察项 6 项如实登记（见尾注），均不影响结论。

## §A 门禁净态（全部亲跑，克隆 daf5fc1 tag 检出态）

| 门禁 | 命令 | 亲跑结果 | 研发自述（任务单 §4） | 一致性 |
|---|---|---|---|---|
| typecheck | `npm run typecheck` | ✅ 零输出 0 错（rc=0） | tsc 0 | ✅ |
| build | `npm run build`（esbuild.mjs） | ✅ rc=0（⚡ 142ms）；media/main.js = **2,112,542 B**（r56 tag 态 2,111,544 B → **+998 B** = messages.ts +69 行自然增量；gitignore 产物不入提交） | build ✅（2.0mb） | ✅ |
| unit | `npx vitest run test/unit` | ✅ **129 文件 / 1805 例全绿**（59.83s） | 129 文件 1805 例（基线 128/1792 + 新例 13） | ✅（基线 dd99669 worktree 亲跑 **129 文件[=128 基线+1 拷入新簿] / 1805 例 = 1800 绿 + 5 红——5 红恰为新簿红例清单 §F，剥离算术 1805−13 = **基线 128 文件/1792 例全绿** 与 r56 实测交叉一致；新簿 13 例 `grep -c "it("` 亲数） |
| integration | `npx vitest run test/integration` | ✅ **9 文件 / 50 通过 + 1 skip（51）单跑一次即绿**（6.13s）——**已知预存 flake（ui-golden-dom 外部修改横幅签名）本核验零出现**（预登记四判据未触发，如实记） | 9 文件 50+1 skip（flake 四判据预登记） | ✅（数字逐字一致；基线同法跑 = 8 基线文件/48 绿 + 拷入集成簿 1 红 1 绿 1 skip 对账闭合） |
| audit | `npm audit --omit=dev` | ✅ found 0 vulnerabilities（rc=0） | 任务单 §4 未列（r55/r56 同口径补跑先例） | ✅（补跑绿） |

## §B diff 写域对账（`git diff dd99669..daf5fc1 --stat`：5 文件，773+/21−）

实际改动（name-status 亲数）：**A×3** = `docs/tasks/TASK-111-batchP18-segmentfix.md`（+133 任务单）/ `test/unit/toolcards-inmessage-text.test.ts`（+302——新簿 13 例）/ `test/integration/toolcards-inmessage-text.test.ts`（+264——集成簿 2 确定性 + 1 门控）；**M×2** = `webview/render/messages.ts`（+69/−9——分段判据细化唯一主战场）/ `test/unit/toolcards-earlyfold-batchP3.test.ts`（+26/−13——既有族改锚 1 例 §E）。**与任务单 §0「2 改 + 2 新建 = 4 文件 + 本单」= 提交面 5 文件逐字一致**。**越域零容忍亲证（全空 diff）**：`git diff dd99669..daf5fc1 -- src/ webview/main.ts webview/styles/` = **0 行**；`-- .gitignore` = **0 行**；package.json 零卷入（name-status 亲证）；单提交区间（`git rev-list --count` = 1）亲证。**诊断复现件退役三证**：`git log --all --oneline -- test/integration/agg-regression-repro.test.ts` = 零命中（从未提交——与任务单「未提交工作树诊断载体」自述一致）+ 主仓现态 `ls test/integration/ | grep agg` = 无文件（工作树零未提交残留）+ 克隆 tag 态同查无文件——收编处置（确定性面→集成簿场景① / 噪声面清理 / 真实 pi 面→门控 ③）与 diff 事实自洽。

## §C 修向本体亲证（file:line，`webview/render/messages.ts`）

- **① preamble 标志形态（disposition flat 变体单字段——任务单 §1 定夺形态）**：`:476` `| { kind: "flat"; node: HTMLElement | null; preamble: boolean };`——flat 变体增单布尔位（弃选「第三 disposition kind」备选——步③ 渲染分派单分支保持，最小侵入成立）；类型注释 :469-473 承载判据语义（前言 = 本消息内位于首个 toolcall member 之前的 text；text-only / 后置 text / 非 text flat 恒 false）。
- **② 判据单源核**：`:508-513` `function toolTurnTextPreambles(blocks, isToolcallMemberAt)`——扫首个 toolcall member 位（`firstToolcallMember`，无 member 恒 -1）→ `blocks.map((block, index) => block.type === "text" && index < firstToolcallMember)`。**两入口共源消费亲读**：终稿面 `flowAppendToolTurn` `:535` `const preambleAt = toolTurnTextPreambles(message.blocks, isToolcallMemberAt)` + 提前收拢面 `flowCollectToolTurnEarly` `:580` 同调用——**前言语义推导规则单源（helper），member 判据输入面随入口**（终稿面 `:530-534` closure = success 判据[逐字承接原 if 条件体]；早收面 `:575-579` closure = status 无关——#191 既有设计差异承续零收敛，任务单 §1 定夺留痕一致）；member 分类闭包兼供走查共指（原 `if (v instanceof ToolCardView && …)` 改 `if (v instanceof ToolCardView && isToolcallMemberAt(index))` `:539/:586`——member 分类与前言边界零双轨）。**天然兜底亲读**：`i < -1` 恒 false → text-only 消息零豁免；`b.type === "text"` 门 → 错误/中止卡/展开豁免/未知块（#89）恒非前言。
- **③ 分段器改点**：`:662` `} else if (!disp.preamble) { open = null; … }`——**单行增量**（`else` → `else if (!disp.preamble)`）：open 段终结判据收窄——前言 flat 零动作（不 OPEN 段亦不 CLOSE 段，纯透明；:663-664 注释承载）；段成员仍唯 member 序 → ② 阈值计数零变化（`TOOL_GROUP_MIN_RUN` 段②逻辑 diff 零触碰）。
- **④ step③ 重排零触碰亲证**：早收面快照重建段（`:602-616`）——`ordered`（thinking 上置 + toolcall 上置）与 `memberIdx/flatIdx` 循环体 **diff 零改动**（唯一增量 = flat push 行 `:614` 增 `preamble: preambleAt[index]` 字段 + 注释）——**前言标记按原块序索引、flat 位不因 member 上置漂移**（任务单 §1「早收面 thinking 上置 × 前言索引」定夺兑现）；节点同一性/卡锚定段首成员块位由新簿断言锚（§D①「节点同一零重建」`toBe(textNode1)` + 卡宿 = 段首成员消息）。

## §D 语义矩阵亲证（每形态 → 断言亲读 + 亲跑 13/13 绿 + 基线红先 §F）

- **① 前言形态 `[thinking,text,toolcall]×2` → 一张跨消息组卡（验收 1）**：单簿①节 4 例——终稿面例（m1 单独在位零卡 + 原始块序直出锚 → m2 同形态 `allGroups().length === 1` + 卡宿 m1 + 成员序 `[thinking,tc,thinking,tc]` + chips `["bash × 1","read × 1","思考 × 2"]` + **前言 text 节点同一零重建** `toBe(textNode1)` + `bodyChildClasses(m1) = ["blk blk-toolcall-group","blk blk-text"]` 渲染位保序 + 叙述可见 `toContain("先说明再动手")`）；`[text,tc]×2` 无 thinking 变体（前言在卡前 `["blk blk-text","blk blk-toolcall-group"]`）；前言豁免接续既有段（`[tc,tc]` 成卡后 `[text,tc]` 不收段 → 生长一卡 4 工具）；早收面例（流式 `[thinking,text,tc]×2` running + tool_execution_start 事件 → 一卡 + 进行中态组内呈现）。**集成场景①**（真实 bundle 全链：bootWebview 真实 ChatPanel 模板 + media/main.js eval + session_reset/history/user_message/stream 帧 ×2 轮 `[thinking,text,tc]` → `querySelectorAll(".toolcard-group").length === 1` + 两轮叙述前言平铺可见）亲跑绿。
- **② text-only 消息间隔 → 前后各成段（验收 2 前半，#185 ② 保持）**：③节例——`[tc]`+text-only 轮+`[tc]`+`[tc]` → 前段 [c1] 独立平铺 + 后段 {c2,c3} 成卡 + **m1 前段成员零混入**（`not.toContain("跑测试")`）+ text-only 消息 text 平铺可见；`[thinking,text]` 中间轮（无 toolcall member）照旧断段例同节。
- **③ `[tc,text,tc]` 消息内后置 text 断段保持（验收 3）**：②节 4 例——终稿面单消息（零卡 + 三卡原始序 `["blk-toolcall","blk-text","blk-toolcall"]`）/ 终稿面 A `[tc,text]+[tc]` 后置收段零卡（位次对照基线）/ 终稿面 B `[text,tc]+[tc]` 前言连段成卡（**同两轮消息形态、text 位次前移——判据差异直证**）/ 早收面 running 同形态零卡。
- **④ 1 工具段平铺阈值保持（验收 2 后半）**：④节例 1——`[thinking,text,tc]` 单消息 → 段 [thinking,c1] 1 工具平铺（前言豁免不改计数——`allGroups().length === 0` + 原始块序直出）。
- **⑤ error/aborted/#89 展平豁免保持**：④节例 2——`[text, toolBlock(error), ok]` 消息（错误卡位于本消息唯一 member 位之前——**若误按位次豁免将并入前段成卡**）→ `allGroups().length === 0` 错误卡收段 + 两卡平铺直出（非 text flat 恒不豁免直证）。
- **⑥ 历史/实时同构（验收 4）**：⑤节例——`mountFinal` = `MessageView.fromUiMessage(message, …)` 静态序（测试 helper :76-79 亲读）vs 流式早收序（mountStreaming + toolcallStatus 早收）双路径同形态夹具 → 成员序/chips/渲染位（宿主+贡献消息 bodyChildClasses）/壳态（flow-aggregated）**逐项全等断言**；既有 toolcards 族零回退 = unit 全量 1805 绿（含 v2/v3/O3/P3/messages-toolcards）+ P3 改锚族 17 例 §E。

## §E 重锚面语义核（`toolcards-earlyfold-batchP3.test.ts` 1 例——diff 全量亲读，防吞锄）

**改锚例**：「text 轮打断 B 口径保持」——原夹具 m2 = `[textBlock, running c1]`（text 先于本消息 toolcall）= **#221 前言形态**（修后按正文应不断段、跨消息聚合 → 原断言 `allGroups().length === 2` 改锚前必红——任务单 §2 自述一致）。**改锚合理性定性**：新夹具 m2 = text-only 轮（`[textBlock]` 单块消息——消息级叙述，#185 ②「前后各成段」口径在提前收拢语境的锚）；后段成员迁 m3（1 工具平铺——**新增阈值断言**）+ m4（第 2 工具 → 后段 {c1,c2} 成卡）；卡宿断言随迁 m2→m3（段首成员消息语义不变）。**防吞锄核**：原断言面全保持——text 平铺可见（`querySelectorAll(".blk-text").length === 1`）/ 两卡计数（`toBe(2)` 终点不变）/ 卡宿 contains / text 在位壳恒显（false）/ 后段贡献壳收隐（true）——零断言删除，纯夹具形态重锚 + 阈值断言增量。**前言覆盖承接**：改锚例原前言形态覆盖随迁新簿早收面例（§D① 第 4 例——流式 `[thinking,text,tc]×2` running 全链，亲读确认）；改锚后 P3 簇 + 新簿 30/30 复绿亲跑。

## §F 红先基线时光复现（基线 dd99669 worktree + 新簿拷入零桩直跑）

- **单簿 `toolcards-inmessage-text.test.ts`**：**5 红 | 8 绿（13 例）**——与任务单 §2 自述「5 红 / 8 绿」**逐字一致**。红例清单（亲录，全部 expected 1 received 0 零组卡形态 = Issue 根因单测面确定性复现）：①节终稿面 `[thinking,text,tc]×2` / ①节终稿面 `[text,tc]×2` / ①节前言豁免接续既有段 / ①节早收面流式全链 / ⑤节两路径同构。8 绿（回归锚）= ②③④节语义锚例（修前恰合——位次/阈值/非文本边界）。
- **集成簿 `toolcards-inmessage-text.test.ts`**：场景① **红**（`AssertionError: 消息内叙述前言形态应成跨消息组卡（修前 = 零组卡——诊断件场景 G 锚）: expected +0 to be 1`——bundle 面机制锚复现）/ 场景② 绿（回归锚）/ 场景③ skip（门控缺省）——与任务单 §2「①红 ②绿 ③环境门控 skip」逐字一致。
- 基线 worktree 用毕移除（`git worktree list` 单工作树收敛）。

## §G 变异自证（P-10——克隆内：/tmp 备份 + sha256 双核证 → python 精准变异 → 定向跑红 → cp 还原 → 复核）

备份锚：`sha256sum webview/render/messages.ts` = `04c574980764edd7a8355d1c4f82c9d94852b962d347a92f3a9902d5f860bb97`（与任务单 §3 自述「04c57498…860bb97」**前缀+尾缀交叉一致**；/tmp 副本同值）。

| # | 变异形态 | 定向跑结果 | 复现研发自述 |
|---|---|---|---|
| MUT-① | **前言豁免摘除**（分段器 `else if (!disp.preamble)` → `else`——回退 #185 原口径） | **5 红 / 8 绿**——红 = ①节 4 例 + ⑤同构 1 例（前言形态全灭；锚点例恒绿） | ✅ 逐字吻合（自述「5 红 / 8 绿」同红例构成） |
| MUT-② | **位次条件摘除**（`toolTurnTextPreambles` 返回改 `block.type === "text" && firstToolcallMember >= 0`——前言判据退化为「消息内任意 text 豁免」） | **3 红 / 10 绿**——红 = ②节终稿面单消息 / A 对照 / 早收面（收束语义击杀） | ✅ 逐字吻合（自述「3 红——②后置断段 3 例[终稿面单消息 + A 对照 + 早收面]」） |
| MUT-③ | **text-only 断段摘除**（返回条件增 `\|\| firstToolcallMember < 0`——无 toolcall member 消息的 text 误豁免） | **2 红 / 11 绿**——红 = ③节 text-only 轮间隔 / [thinking,text] 中间轮（#185 ② 回归击杀） | ✅ 逐字吻合（自述「2 红——③text-only 断段 2 例」） |
| MUT-④（**自创**） | **单源破坏**（flowAppendToolTurn 面 flat push `preamble: preambleAt[index]` → `preamble: false`——终稿面豁免摘除、早收面保留 → 两入口判据分轨漂移） | **4 红 / 9 绿**——红 = ①节终稿面 3 例 + **⑤节两路径同构**（双轨漂移被同构断言击杀）；早收面例恒绿（豁免保留面）；②B 例恒绿机理注记见尾注④ | 自创向（任务书建议「单源破坏——两入口判据分轨[一入口豁免一入口不豁免——同构断言红]」采纳） |

**还原核证**：每向变异后 `cp` /tmp 备份还原 + `sha256sum` 双核证恒等 `04c57498…860bb97`（MUT-④ 还原后同值）；终局 tag blob 交叉核证 `git show daf5fc1:webview/render/messages.ts | sha256sum` = 工作树 sha 同值；终局定向复跑新簿 + P3 簿 **30/30 绿**；克隆 `git status --short` = 空；变异全程零 git stash（python 精准编辑 + cp 还原）。

## §H 真实 pi 场景门控核（集成簿场景③）

- **门控形态亲读**：`test/integration/toolcards-inmessage-text.test.ts:188-190` `const REAL_PI_E2E = process.env.SDYSYHJ_REAL_PI_E2E === "1"; describe.skipIf(!REAL_PI_E2E)(…)`——环境变量 opt-in 门控，缺省 skip 留痕不红（**pi-real-smoke 先例同构**：`pi-real-smoke.test.ts:133/:155` probe → `describe.skip` 留痕不红口径同族——环境存在性门控零常规门禁依赖）。场景③体 = 真实 ChatPanel + resolvePiRuntime + PiBridge/RpcClient 真进程（`resolvePiRuntime({ piRuntime: "auto", piPath: "" })`）+ 双工具轮 prompt → webview 组卡断言（诊断件场景 F 收编门控形态）。
- **克隆内亲跑**（PATH pi 在位：`/home/connor/.nvm/versions/node/v24.19.0/bin/pi` 亲证）：`SDYSYHJ_REAL_PI_E2E=1 npx vitest run test/integration/toolcards-inmessage-text.test.ts` → **3/3 全绿（含场景③ 真实双工具轮全链组卡）**，Duration 8.12s；复跑二次同绿（8.8s wall）——**两跑留痕**（该例非确定性依模型消息构成——Issue 正文自述口径；本环境两次皆过）。

## §I 完备性

- **FR 追溯**：交付面零 `docs/requirements.md` 卷入（diff name-status 亲证——5 文件无 docs 需求域）；#221 = FR-CHAT-04（工具调用卡片，P0）承载域内 #185 分段聚合语义的 **bug 修复**（B 口径细化非推翻）——无 FR 增改/语义变更，requirements.md 版本历史零涉入；修复语义与 Issue 正文修法三条（前置 text 不断段/既有断段保持/两入口同源+flat 保序）逐项对账成立（§C/§D）。
- **门禁表一致**：任务单 §4 自测数字（typecheck 0 / build / unit 129 文件 1805 例 / integration 9 文件 50+1 skip）与 §A 亲跑**逐字一致**；变异红数合计 5+3+2 = 10 红点与 §G 亲证逐字复现。
- **tag 双证**：主仓 + 克隆 `git cat-file tag ready-for-verify-r57` 同指 `object daf5fc13933fe3e26f298e2733e6bf4570e66328`（type=commit，annotated，tagger 总调度 Agent 1798856648 +0800，tag message「交付验收 批 P18 分段判据细化(TASK-111——#221)」）——克隆 HEAD = daf5fc1 亲证。
- **台账形态**：`docs/tasks/TASK-002-issue-patrol.md` 现 `#221/批 P18` 零行（grep 亲证 0 命中）——与 P17 先例一致（dd99669「批 P17 收官台账行」为 r56 PASS 后追加；本批收官行留核验后追加，交付 diff 零 TASK-002 卷入自洽）。编号防撞：`ls docs/tasks/` 末位 TASK-111 顺延 TASK-110（无跳号无撞号）。

---

## 尾注（发现/偏差/待定性——如实全列）

**发现汇总**：**无实现缺陷发现**（Issue #221 验收四条逐项成立 + 变异四向[三向研发红数逐字复现 + 一自创单源破坏向] + 红先基线时光复现逐字 5 红/8 绿 + 集成场景① bundle 面红先 + 改锚 1 例零吞锄 + 真实 pi 门控例两跑皆绿 + 判据单源/天然兜底/步③ 重排零触碰亲读）。

**观察项/偏差（非缺陷，如实登记）**：
1. **integration flake 未现**：已知预存 ui-golden-dom「外部修改横幅」签名（P10/P13~P16 台账在案）本核验单跑全量一次即绿（50+1 skip，6.13s）——任务单 §4 预登记四判据未触发即无需启用；如实记「零出现」（与研发自述同口径），非异常信号丢弃。
2. **audit 未入任务单 §4 自述**：本核验补跑 `npm audit --omit=dev` = found 0 vulnerabilities（rc=0）——登记性注记（r55/r56 同口径补跑先例）。
3. **真实 pi 场景③ 非确定性**（依模型消息构成——Issue 正文自述）：本环境（PATH pi 1.x）两跑 3/3 全绿留痕；该例 opt-in 门控形态不承载常规门禁义务（缺省 skip 留痕不红），他环境/他模型构成下结果可能波动——门控设计本身即对此非确定性的正确处置。
4. **MUT-④ 红数机理注记**（4 红而非 5）：②B 例（`[text,tc]+[tc]` run 首消息前言位）在终稿面豁免摘除下恒绿——该 text 位于 run 起点（open = null），豁免与断段零行为差（无在途段可断）——判据边界语义如实披露，非测试盲点（该位次形态的判据差异已由 ①节跨消息例与 ②A/B 位次对照例联合锚定）。
5. **bundle 体积**：media/main.js = 2,112,542 B（r56 tag 态 2,111,544 B → +998 B = messages.ts +69 行/集成簿收录自然增量——零产物面规格承诺，登记性注记；gitignore 产物不入提交）。
6. **主仓/克隆净态**：主仓 `git status --short` 全程为空（核验前置态与报告写入前双查）；主仓零写纪律兑现（唯一产物 = 本报告；git 零写/零 stage/零 stash；`.env` 未读）；克隆终局 `git status --short` = 空 + messages.ts sha256 与 tag blob 交叉核证一致 + 基线 worktree 用毕移除（`git worktree list` 单工作树收敛）。

**待定性汇总**：无（真实 pi 非确定性面已两跑留痕 + flake 未现零触发；其余观察项均为披露性/注记级，无待定性行为面）。

**结论重申**：**PASS（无保留放行）**。Issue #221 交付实质成立：分段判据 B 口径细化（flat 增 preamble 单字段 :476 + 判据单源 toolTurnTextPreambles :508-513 两入口共源消费 :535/:580——无双轨漂移 + text-only/非 text 天然兜底亲读 + #191 member 判据入口差异承续）；分段器单行收窄 :662（前言 flat 零动作——阈值计数零变化）+ step③ 重排零触碰（前言标记按原块序索引、flat 位不因 member 上置漂移）；验收四条全绿（跨消息组卡 + #185 ② 保持 + 后置断段保持 + fromUiMessage 同构 + 族零回退）；五门禁净态绿（129/1805、9 文件 50+1 skip 零 flake、tsc 0、build、audit 0）+ 写域 5 文件零越域 + 诊断件退役三证 + 红先基线时光复现 5 红/8 绿 + 集成场景① bundle 面红先逐字 + 变异四向咬合（5/3/2 逐字复现 + 自创单源破坏 4 红）+ 真实 pi 门控例两跑皆绿 + 改锚零吞锄 + tag 双证 + FR 面零涉入——无实现缺陷，观察项 6 项如实登记均不影响结论。批 P18 工具轮消息内叙述分段判据细化交付验收通过。

**实际用时**：约 35 分钟墙钟（预算 45 分钟；含 npm ci 首跑成功、五门禁亲跑[unit 全量 tag 态 + 基线态 + integration 全量 + 真实 pi ×2]、5 文件 diff/name-status/越域/诊断件三证对账、messages.ts 修向本体 + 新簿 13 例断言体 + 集成簿场景①③ 体全量亲读、基线 worktree 时光复现 5 红/8 绿 + 集成簿红先、四向变异含 /tmp 备份 sha256 双核证还原 + tag blob 交叉核证 + 30/30 复绿、Issue #221 正文 REST 亲取、tag 双证/FR 溯源/台账形态/编号防撞核、报告撰写）。
