# 核验报告 report-t58-batch ｜ #58 批次 A~C 全部（Composer 交互深化第二波三批次）独立核验

> 产出：独立核验 Agent（fresh context，不采信研发自述，全部亲跑/亲读/亲证）｜日期：2026-12-19
> 被测锚点：HEAD = **f8f6b7b397422a7ad6438bcd9ae3742637b37458**（工作区 `git status --porcelain` 空，检后复净）
> commits 亲读：批次 A **7d371c0**（Composer 七项，纯 webview 层）/ 批次 B **6997329**（compact 全功能 + 选择器增强）/ 批次 C **f8f6b7b**（! Shell 直通）；基线对照 1c9f182（批前）
> 性质：发版 0.1.20 前置关卡（package.json 现值 0.1.19、CHANGELOG 无 0.1.20 条目——未发版态属实）
> 环境：Node v24.19.0 / vitest 5.1.0 / 4 核 Linux；核验窗约 35 分钟；探针与变异副本全部落 /tmp 且已清理（工作区零污染亲证：git porcelain 恒 0；构建产物 dist/ media/ 均为 .gitignore 项）
> 权限遵约：仅写本报告；源码零改动（P-10 变异复现在 /tmp 独立 clone 注入，主仓零触碰）；零平台操作（Issue #58 原文未对读，以库内任务单 TASK-033/034/035 为规格载体——见 F-7）

---

## ① 门禁亲复跑（义务 1；全部首跑即绿，零重试）

| 门禁 | 命令 | 结果 | 亲跑证据 |
|---|---|---|---|
| typecheck | `npx tsc --noEmit` | **exit 0**（零输出） | TYPECHECK_EXIT=0 |
| build | `node esbuild.mjs` | **exit 0** | dist/extension.js 102.8kb + media/main.js 635.4kb（≈0.62 MiB，远低于历史 4 MiB 预算口径） |
| 单测 | `npx vitest run test/unit` | **36 文件 / 428 用例全绿** exit 0 | Tests 428 passed (428) |
| 集成 | `npx vitest run test/integration` | **8 文件 / 48 用例全绿** exit 0 | Tests 48 passed (48) |
| 裸跑 | `npx vitest run` | **44 文件 / 476 用例全绿** exit 0 | Tests 476 passed（= 428+48 恰合） |
| audit | `npm audit` + `npm audit --package-lock-only` | 双跑 **found 0 vulnerabilities** exit 0 | 稳态未破 |

计数与申报逐值一致：A 门禁 407（TASK-033）→ B 440（TASK-034）→ C **476**（commit f8f6b7b），递增恰为 33（B 新增）+ 36（C 新增 webview-batch-c ×25 + host-shell-batchC ×11，逐文件 it 数亲数）。裸跑 476 与任务口径一致。

## ② 批次 A 核验（七项逐项；commit 7d371c0，TASK-033 规格对照）

- **A-① placeholder**：模板与 `IDLE_PLACEHOLDER` 双源同文亲读一致（「…@ 引用文件、/ 呼出命令、! shell 直通」，批次 C 落地后「（规划中）」已清零——模板/常量/测试三面同步，`not.toContain("规划中")` 断言绿）；三入口提示齐备不空指；setRunState 回 idle 复位同文（双源一致用例绿）。
- **A-② 模型钮 wait 态**：`.running` 类状态机（idle 无 / starting+streaming 挂 / aborted+idle 摘，往返亲跑绿）；CSS 契约 `cursor:wait + opacity:.62` 亲读；点击路由不动（`#btn-send.running` 规则清零断言 + 恒发送语义用例）。
- **A-③ 计量表三档**：`span#usage-line` 升级 `<div role="meter">`（aria-valuemin/max 0/100 常驻亲读）；无数据/窗口未知 → aria 撤除 + 填充条隐藏（空计量不杜撰）；三档变色 74/80/95 + **回落降档**（非单调锁定，用例绿）；剩余量「剩 190k」；色源 = `--sd-accent/warning/error` token（CSS 契约绿）；探针亲证 74.9% → aria-valuenow=75 与 warn 档同源舍入一致（显示值与变色恒同口径）。数据源既有 `usage_info` 零协议改动亲证。
- **A-④ tok/s 定格与静默**：`vi.spyOn(Date,"now")` 定步进——+2000tok/2s=**1000 tok/s 精确锚**；**首样本无段 + 零增量不闪 0（有段后同值保持原段）**；完成定格「上轮 N tok/s」+ 新一轮 starting 基线重置 + **无测量轮完成 → 无段不杜撰**；格式源码锚（<10 一位小数 / 1830 取整锚）；idle 态 usage_info 不入测量面（历史重放零污染）。源码逻辑亲读与用例互恰（`elapsedSec<=0` 同拍守卫在册）。
- **A-⑤ 停止钮双态幂等+对齐**：独立 `#btn-stop` webview 层手术创建（写域纪律断言：chatPanel 模板零 `id="btn-stop"`）；running 显示 + `stop-active` 壳类；**幂等亲证**（点击即 disabled +「正在停止…」+ abort 恰一条，第二击零追加；run_state 回非 running 复位）；`data-stop-alignment`（scrollHeight>44 贴顶，jsdom 实例级 mock 判据锚 + CSS `top:6px` 契约）；红系 `--sd-error` + hover brightness 1.18 + disabled .45；呼吸口径迁移 `btn-stop-pulse` 1.6s + prefers-reduced-motion 双降级（svg animation:none + transition:none，另附 .usage-bar-fill 降级）；让位三面（`#btn-send:not([hidden]) + #btn-stop` right:46px / stop-active 正文 padding-right:44px / 搁置钮 margin-right:38px）。
- **#48 演进 + FR-CHAT-10②③ 约束保持亲证**：**②** `.input-shell { border-radius: 8px }` 亲读未动（既有断言绿）；**③** 发送钮图标化无文字、idle 态 aria/title 逐字 =「发送」（亲跑绿）；停止钮同为图标钮 aria-label 承载语义。同槽 crossfade / `btn-send-pulse` / 死 stop 图标退役，退役断言（not.toContain 三条）在册。input-area.test.ts 22→26 改写依据 = TASK-033 明文（「#48 已退役的旧 btn-stop 引用注意（新钮同 id 允许，语义全新）」）+ 断点 7 登记——**规格演进非静默弱化**（见 ⑥ 零弱化清点）。running 打字态 aria 演进（插话/排队）批内澄清注记 + 断点 8 登记，FR 本体修订裁决仍 open（F-6）。
- **A-⑥ 队列状态机 + setState**：七用例亲跑全绿——followUp 入列（**零即时 prompt 判据锚** + state 快照 + 操作钮四枚在场）、steer 即发不占列、正常收敛投递 + sent 标记 + **幂等（再 idle 零重投）**、**停止后保留 + starting 补投（aborted/error 不入投递点，#46 语义对齐）**、回声 FIFO 出列（未投递同文不入匹配面）、条目操作（重排边界 + 转 steer 即发 + **已投递幂等拒绝** + 移除）、会话切换清空未投递（history_loaded 不清）；restore 文件 4 用例（种子恢复 sent 保真 / 非法形状静默丢弃 / 恢复态即活 / chip 回输入面）。setState/getState 快照形状（queue/drafts 双域）亲读。
- **A-⑦ 草稿交换+undo**：搁置（**粘贴原文 chip 承载完整保留判据**）、恢复 = 两两交换零丢失（对称往复用例）、上限 20 拒绝不丢输入（第 21 份 toast + 输入保留）、删除 5s undo toast 原位回插（其后删除尾插）、chip 恢复 ellipsis 收口（.att-chip max-width 亲读）；A-⑤×A-⑦ 交叉用例（running 搁置不互斥）绿。
- **P-10 亲复现（/tmp clone 注入，主仓零触碰）**：变异「去队列入列」→ **红 6**（与申报一致）；变异「去草稿交换」→ **红 1**（与申报一致）；还原后 30/30 复绿。

## ③ 批次 B 核验（commit 6997329，TASK-034 规格对照）

- **pi RPC compact 支持亲证（不采信任务单结论，直读 1.8.0 dist）**：`node_modules/@earendil-works/pi-coding-agent/dist/modes/rpc/rpc-mode.js:437` `case "compact"` → `session.compact()`；`dist/core/agent-session.js` `compact()` 亲读——**先 `await this.abort()`**、`compaction_start {reason:"manual"}`、失败抛 `Already compacted` / `Nothing to compact (session too small)`、**compaction_end 成败两路均发（失败带 errorMessage）**、条目落盘无 entry_appended（挂起防误报的前提成立）；`docs/rpc-commands.md` §Compaction 与测试注释引用逐字一致。→ **全功能路径成立**，降级路径未启用（形态判据：点击发 request_compact 而非 new_session，断言绿）。
- **协议→路由→RpcClient→守卫全链路**：messages.ts 恰一条 `request_compact`（见 ⑤ 亲数）→ chatPanel `case "request_compact"` → `guard(() => this.bridge.compact())`（宿主零新增守卫）→ `PiBridge.compact()`：`beginSessionOp("上下文压缩")` **#46 守卫复用零新建**（piBridge.ts:545 亲读；在途重复 compact 吞并计数不增 + **同标志反向吞并（compact 在途 → newSession 零派发）** + finally 复位可重试，三向测试绿）→ `RpcClient.compact()` **120s**（帧级测试 `{type:"compact"}` 单行 JSON + id 关联 + success:false 抛 pi 原文 + `120_000` 源码锚）。真实 ChatPanel.handleWebviewMessage × PiBridge × FakeRpcClient 路由测试（派发恰一次 / 在途吞并 / 失败 error 卡含原文 + 复位可重试）绿。
- **busy 态 + watcher 挂起防误报**：compaction toast 文本契约联动（「上下文压缩中…」→ 禁用 + .compacting；完成/已中止/失败：原文首行 → 复位；**RPC 拒绝时 error 卡到达即收敛**（compaction_end 非必达兑底）——三路用例绿）；宿主翻译亲读（piBridge.ts:913-925）：compaction_start → `setSuspended(true)`，end → `markSynced()` + **仅非运行态解除挂起**（运行中自动压缩由 run 态迁移接管，用例以 agent_settled 恢复锚亲证）；**compaction_end 失败文案修正**（原「完成」误报 → 「失败：原文首行」，自动压缩同受益）有断言锚 + 演进留痕（非静默变更）。P-10 变异「去挂起」→ 红 1 亲复现一致。
- **模型搜索过滤 + pin 置顶**：搜索框打开即渲染即聚焦（activeElement 断言）/ 关闭即复位过滤词 / provider+id+name 大小写不敏感子串即时过滤 / 空恢复全量 / 无匹配注记不杜撰 / **Enter 零派发不关闭** + Esc 就地关闭（止传播）——三用例绿 + P-10 红 3 一致；pin：config 载荷 `pinnedModels` 透传（缺省 → 空数组无置顶分组；配置面逐项透传 + 非字符串静默剔除，路由测试双路绿）、**配置序置顶** + 双分组标签 + 重复去重 + 未命中静默忽略 + 过滤与归组正交（过滤掉全部命中 → 空分组零渲染）+ **切换仍走既有 set_model 通道零新增语义** + package.json contributes 声明（array/default []）——五用例绿 + P-10 红 4 一致；`sdysyhj.pinnedModels` 配置（SdysyhjConfig 不扩、宿主直取工作区，stage-3 先例）+ ui-isolation 清单 6→7 合法新增。
- **运行中 wait 态**：`.model-menu.running` 类状态机 + CSS 契约（cursor:wait + opacity:.62，A-② 同口径）用例绿。
- fake-rpc-client compact stub（计数 + 失败注入 + 在途窗口）与 ui-golden-dom 两处包装对象透传亲读（接口扩展机械同步，行为零变化）。

## ④ 批次 C 核验（commit f8f6b7f，TASK-035 规格对照）

- **! 变身三件**：输入 `!` → `.shell-active` 类 + `$` gutter（`--sd-warning` token 亲读）在场 + 覆盖层在场 + placeholder 切 shell 语义；删 `!` 退出还原（类/hidden/innerHTML/占位符四面断言）；`input_prefill` 程序化路径同源刷新；**写域纪律**（chatPanel 模板零 shell-gutter/shell-overlay/shell-include-toggle 节点断言）。
- **等宽 + 高亮覆盖层**：`.input-shell.shell-active #input` = `font-family: var(--sd-font-mono)` + `color: transparent`（文字透明化）+ `caret-color: var(--sd-input-fg)`（caret 保显）+ z-index 抬升；`::placeholder` 显式保可见；几何对位 JS `offsetLeft` 族 + 内滚随动（jsdom 无布局退化无害声明在册）。
- **jsdom 高亮回归（义务 4 指定项）亲证**：webview-batch-c 测试走**真实 hljs**（highlight.js/lib/common 消费面）——`! echo "hi" && ls` → 覆盖层 innerHTML 断言 `.hljs-built_in` + `.hljs-string` token 类组在场、`!` 前缀不入高亮面（textContent 判据）；语言不可用 → 纯文本兑底（源码 try/catch 亲读）。用例亲跑绿。
- **Enter 执行 + 超时 + 宿主通道**：`run_shell` 载荷（command 已去 ! 前缀 + includeInContext 开关态亲证）；仅 `!` 零派发；退出变身走 prompt（mode=auto）；宿主 `runShell` 亲读——`shellSpawn(trimmed, { cwd: this.cwd, shell: true, timeout: 30_000 })`、stdout+stderr 合流、**close(null, SIGTERM) → timedOut=true + 尾附超时注记**（spawn timeout kill 语义用例）、close error / 同步抛出两路首达幂等收敛 + 守卫复位、`truncateToTail(full, outputTailLines)` 截断（250 行 → 尾 10 行 + outputTruncated，亲跑锚）、**独立 shellInFlight 吞并 + toast**（在途二次零 spawn + 复位可再派发；自主裁决留痕注释锚在册）、与 pi 通道并存安全（零 prompt/steer/compact/error 派发判据）、**真实 child_process 冒烟**（缺省注入 printf 工作区直跑 → exit 0 + 输出捕获，亲跑绿——不 mock 的端到端证据）。`firstLine`/`truncateToTail` 工具复用亲读。
- **标记块随下一条 prompt 附加**：`--- sdysyhj-shell-output ---` 定界 + `$ cmd` 行 + 输出（空输出「（无输出）」兑底）组帧亲读；随下一条普通 prompt 附加（@文件引用同机制，正文文本组帧）+ **发送后清除**（待发送行隐藏 + 再发零标记块）+ 多段顺序保真（$ pwd 先于 $ whoami 索引序断言）+ 清除钮（清空不发送语义）+ 会话切换清空（session 绑定，A-⑥ 同口径）——用例全绿。
- **「不发送」零泄漏**：toggle aria-pressed 承载（pressed = 仅本地查看）；关态下发送 prompt → **文本零标记块零命令零输出**（`printenv TOKEN`/secret-value 三重 not.toContain 判据）+ 输出卡仍本地呈现；执行时即为关态（includeInContext=false 的 shell_result）→ 不入待附加面且开关开/关两态均零附加（入面时机 = 执行时回显，不追溯）——用例绿；宿主日志留痕（「仅本地查看」/「输出可随消息入上下文」）测试锚。
- **A-① 「规划中」清零联动**：composer-batch-a 两断言随 C 落地演进为 `not.toContain("规划中")`（强化非弱化），模板/常量/测试三面同步（见 ②）。

## ⑤ 协议演进累计（义务 5；亲数）

- **1c9f182 → HEAD 亲数**：union kind 字面 40 → **43**，恰 **3 条新成员**——W2H `request_compact`、W2H `run_shell`、H2W `shell_result`；另 config 成员增可选字段 `pinnedModels?: string[]`（**载荷扩字段非新 union 成员**，pasteBadgeThreshold 先例同构）。**既有成员零触碰**（diff 逐行核对：仅末行 `;` 换行重排 + config 成员排版展开，无任何既有字段增删改）。
- **累计口径（含 #53 阶段四）**：sessions_list / switch_session / request_compact / run_shell + shell_result —— 按通道对口径恰四条新增（run_shell→shell_result 为一命令一回执对），与任务口径相容；**无未申报新增**（43 kind 全量清点，多一条即计数不符）。
- 判别联 `isHostToWebview` 零改动；协议 golden（integration 48 内）零触碰全绿。

## ⑥ 对抗审查（交叠面三面 + 既有测试零弱化 + P-08）

- **A-⑥ 队列 × C 执行**（探针亲证，/tmp jsdom 链路）：running + followUp + 待发送 shell 输出 + 正文 → 入列文本含完整标记块、待发行即时收敛（输出消费恰一份不双附）、收敛投递面保真（followUp 全文含标记块）。反向（先入列后执行）：输出不入投递面（drain 直发 entry.text），保留至下一条 composer 消息——**零双发零丢失**。
- **A-⑤ 双钮 × C Enter 路由**（探针亲证）：running + `!ls` → Enter 走 run_shell 不入插话队列、不打断 pi turn（shell 与 pi 正交）；stop 钮在位不冲突。**微发现 F-2**：该态 #btn-send aria/title 仍显示「插话发送（steer）」而实际点击发 run_shell——标签语义滞后（Enter 为主路径、placeholder 正确切 shell 语义，非阻塞）。
- **#46 守卫 × compact/shell**：compact 复用 beginSessionOp（与 newSession/switchSession/reloadHistory 同标志双向吞并，测试亲证）；shell 独立 shellInFlight（裁决留痕：#46 属会话重建域，shell 与之正交——与 pi turn 并存安全测试锚）；prompt 压缩期间拒绝走 pi 权威路径（断点 1 如实登记）。
- **既有测试零弱化（三 commit 测试 diff 全删除行清点，共 49 行）**：① input-area.test.ts 同槽面 22→26 规格演进改写（8 处旧断言退役均为同槽双态/crossfade/呼吸/「running 永不禁用」面——新钮落地后语义废弃，任务单依据在册；替换断言含退役清零 not.toContain 三条 = 强化）；② ui-isolation 配置清单 6→7（pinnedModels 合法新增，仍严格数组等值；**前轮 F-4「标题 5 项计 6」顺带收敛为「7 项」计 7**）；③ composer-batch-a 2 断言随 C 落地演进（not.toContain 强化）；④ ui-golden-dom +2 机械透传。**无一处断言强度下降**；piBridge/rpcClient/messages-visual 等既有文件零改动（不在三 commit 测试 diff 内）。
- **P-08 对端核对**：lock `@earendil-works/pi-coding-agent` **1.8.0**（package.json + npm ls 一致）；registry latest **1.10.0**（npm view 亲跑）；漂移 2 minor **已在册已知**（CHANGELOG 0.1.17 注记亲读）；1.10.0 依赖亲查 minimatch **11.0.9** / semver **7.8.5** → **override 退休条件均未开**（维持 minimatch 11.0.10 / semver 7.8.6 override 正确，audit 0 佐证）。

## ⑦ 发现与遗留（均非阻塞）

| # | 级别 | 内容 |
|---|---|---|
| F-1 | 低（登记） | **空输入 Enter × 待发送 shell 输出 → 发出仅标记块 prompt**：探针亲证——待发送输出在场 + 输入为空时，Enter 发出只含标记块（无正文）的 prompt，而发送钮同态 disabled；不对称机制与阶段三 chip 前缀同构（空输入 + chip Enter 同样可发），非 C 新引入回归，但 shell 输出为**自动**入待发面（无显式附加动作），误触 Enter 即把输出单独发给模型。缓解在场（待发行可视 + 清除钮 + 「不发送」开关）。建议后续批裁决：空正文时拦发或入待发面需显式确认。 |
| F-2 | 低（登记） | running + 变身在位时 **#btn-send 标签语义滞后**：aria/title 显示「插话发送（steer）/排队至本轮结束（follow-up）」而点击实发 run_shell（探针亲证 ARIA=插话发送 → CLICK_KINDS=run_shell）。窄态（Enter 主路径正确、placeholder 已切 shell 语义）；建议 refreshSendEnabled 感知 shellMode 或随 FR-CHAT-10③ 演进裁决一并处置。 |
| F-3 | 微（登记） | **shell 在途跨会话切换不复位**：shellInFlight 无 session_reset 钩子——执行中切换会话（≤30s 窗口），结果卡落新会话视图且 includeInContext 对新会话生效。窄边缘，单测未覆盖；建议后续批注记或兑底（会话切换清 shellOutputs 已在册，仅 in-flight 窗口缺口）。 |
| F-4 | 信息（正面收敛） | 前轮 F-4（ui-isolation 用例标题「5 项」计 6 数组）已随批次 B 更新为「7 项」计 7——历史 cosmetic 项闭环。 |
| F-5 | 口径注记 | 计数口径差均保守方向不影响验收：批次 A commit「新增单测 34」为两新文件口径（TASK-033「38」另含 input-area 改写净增 4）；TASK-034 变异 1「红 3」为 host-batch-b 单文件口径（亲复跑跨 routing 合计 6 红，判别力更广）；「恰四条」按通道对口径与亲数 3 新 union 成员 + 1 载荷字段相容（⑤）。 |
| F-6 | 治理（在册 open） | **FR-CHAT-10③ 运行态 aria 演进的 FR 本体修订裁决仍 open**：TASK-033 断点 8 提出（running 打字态「插话/排队」超出「可访问性名称=发送」子句）、TASK-034 断点 7 声明保持 open 移交批次 C、批次 C 未处置——需总调度/人类裁决或需求基线修订时正式入条款；idle 态逐字维持亲证在案。 |
| F-7 | 留痕面 | **批次 C 任务单薄**（17 行 vs A 220 / B 164）：@ 文件选择器抑制、开关常驻+会话内粘性、session_reset 清空待发面等行为细节仅锚于代码注释 + 单测；Issue #58 C-⑩ 原文因平台禁操作未独立对读。行为均有判据锚（本报告逐项亲证），非缺陷；建议后续批补任务单留痕纪律回看。 |
| — | 如实申报认可 | A-④ 速度精度口径（事件驱动非匀速）、A-⑥ 队列文本匹配面 + 投递时序窗、A-⑤ jsdom 对齐局限、A-⑦ 撤销回插位、B 压缩期间 prompt 拒绝/失败双通道/计量表口径、pinnedModels 生效时机/大小写字面匹配——各任务单断点节如实登记，核验认可该申报口径。 |

## ⑧ 结论

**PASS**——#58 批次 A/B/C 全部（7d371c0 + 6997329 + f8f6b7f）在 HEAD 独立核验通过：

1. 门禁六项亲复跑首跑全绿（typecheck 0 / build 0 / 428 / 48 / 裸跑 476 / audit 双跑 0），计数与申报逐值一致；
2. 批次 A 七项、批次 B compact 全功能链路（pi 1.8.0 dist 亲证支持）+ 选择器搜索/pin、批次 C 变身/执行/标记块/零泄漏，源码级逐项亲读 + 用例亲跑成立；jsdom 高亮回归亲证；
3. P-10 变异七面独立复现全红且红点数与申报一致（A 红 6/红 1；B 红 3+3+4+1；C 红 2/红 6），还原复绿零仓库污染；另有三面交叠探针亲证（队列×标记块、双钮×Enter、守卫正交）；
4. 协议演进亲数：#58 增恰 3 union 成员 + 1 config 载荷字段，既有零触碰；累计（含 #53 阶段四）与任务口径相容；既有测试零弱化（49 删除行全为规格演进/合法新增/机械同步）；
5. P-08 漂移在册已知，override 退休条件未开。

发版 0.1.20 前置关卡：**放行**（附 F-1/F-2 建议项与 F-6 open 裁决项，均不阻塞）。

> 探针清理留痕：/tmp 变异 clone、jsdom 探针配置、全部 mkdtemp 挂载目录均已删除（复检 `ls /tmp | grep sdysyhj-host-shell/probe` 零命中；残留 sdysyhj-issue-*.md / sdysyhj-verify* / lab-metrics 为 11 月旧会话工件，不属本批范围未动）；批次开发期遗留 /tmp/sdysyhj-p10-backup（12-19 19:05 研发自证备份）已随本核验清理。工作区 `git status --porcelain` 检后复净 = 0。
