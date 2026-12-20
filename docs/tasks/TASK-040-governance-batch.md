# TASK-040 ｜ #62~#67 治理批（人类指令「全部解决」+ 自主裁决授权）

> 来源：人类指令「全部解决」——六 Issue：**#62**（R-52 #58 闭环 F-1~F-7 沉底零 open 载体）/ **#63**（R-53 设置路由 toast 全盲）/ **#64**（R-54 P-23 宣称失实 + #56 关闭条件未兑现）/ **#65**（R-55 TASK-033 双任务单同号）/ **#66**（R-56 hostActions 死代码）/ **#67**（R-57 mkdtemp 泄漏）。六 Issue 正文详案完备（禁平台操作口径，本地代理载体 = ledger R-52~R-57 行 + report-2026-12-20/20b §6 + TASK-002 分诊台账六行 + report-t58-batch §⑦ F 项原文）。
> **编号取号（P-21 唯一序列义务执行）**：任务书字面指定文件名 TASK-039-governance-batch.md——**撞号实证**：`ls docs/tasks/` 现存 TASK-039-visual-polish.md（9765328 入库，#68~#71 四连拆分单）。按任务书自载的「编号唯一化规程（P-21）：立项前查 docs/tasks/ 最大编号避撞」，本批改立 **TASK-040**（040 未占用、零撞号亲证；不建第二个 033/039 撞号件 = 本批 #65 所修缺陷形态的直接防再犯）。任务单文件名/标题/正文自称/跨文档引用四处一致（本单标题 + 修订记录 + 下文全称 TASK-040）。
> 写权限（纪律）：`webview/main.ts`、`webview/styles/styles.css`（本批零触碰）、`src/panel/chatPanel.ts`、`src/panel/hostActions.ts`（#66 死代码删除 = Issue 处置面本体，清单内文件——任务书授予 src/panel/chatPanel.ts，hostActions 为 #66 指名交付物「删 hostActions.openSettings 死代码 + 接口注释成员」的载体文件，不越权）、`test/`、`DevelopmentGuidelines/`（#64 条款入册）、`docs/tasks/`（消歧注记 + 本单）、`scripts/`（如涉——本批零触碰）；**ledger.md 只读**（R-52~R-57 行翻转 + P-23/P-18 三件套刷新留总调度）；bridge/render 零触碰（#63 修复走 webview 层镜像通道，零协议改动亲证）；不 commit；禁平台操作；预算 90 分钟。
> 执行者：研发 Agent（worker，fresh context）；2026-12-20 21:2x~21:5x 执行。

## 1. #66 / R-56 ｜ hostActions 死代码删除（分钟级项）

- **本体**：`src/panel/hostActions.ts` `openSettings()`（旧 `workbench.action.openSettings` 跳转实现，:190-192）+ `HostActions` 接口成员（:40）删除；文件头动作清单注释（:4）同步剥 `open_settings` 成员并载删除留痕注记。Issue #59 ⚙ 语义升级后全仓 `.openSettings()` 调用点 grep 零命中（核验报告三验链三度登记未删）→ 死代码零 open 载体。
- **#59 源码锚升级**（Issue 处置选项原文「删后 #59 源码锚可升级全仓 grep」）：`test/unit/host-settings.test.ts` 读取通道用例断言增 `readRepo("src/panel/hostActions.ts")` 不含 `openSettings`（chatPanel 单文件锚 → hostActions 全仓域锚；注释载 #66/R-56 升级留痕）。
- **判别探针（P-10 变异 D）**：/tmp 备份 → 重插死代码 → host-settings 1 用例红（`not.toContain("openSettings")` 命中）→ 还原全绿。首次演练曾红出测试自身失败——根因 = 删除留痕注释载 `openSettings` 字面量使 `not.toContain` 判据失效（假阴性面亲证），注释改写为「settings 跳转死代码」措辞后判别恢复——**absence 锚不得在目标文件内出现被锚字面量（含注释域）**，教训随行注记。
- 全仓验证：`grep -rn "openSettings" src/ webview/ test/` = 唯一命中 = 本测试的 not.toContain 判据行（判据面非实现面）。

## 2. #67 / R-57 ｜ host-shell-batchC mkdtemp 清理（分钟级项）

- **本体**：`test/unit/host-shell-batchC.test.ts` 增 `afterAll(() => fs.rmSync(workDir, { recursive: true, force: true }))`（家法同款 = 同窗五文件 afterAll rmSync 先例：paste-badge:69/host-settings/webview-settings-screen/host-settings-controls/webview-settings-controls）；**死 import 剥除**：`beforeAll` 零调用（该文件模块顶层直挂，无 beforeAll 块）→ 从 vitest import 行剥除，`afterAll` 由死 import 转为实际消费（此前导入零调用）。
- **泄漏面实测（修前/修后对照亲证）**：修前窗 `/tmp/sdysyhj-host-shell-c-*` = 11 只历史基线 + 本会话修前基准跑净增 3（21:31 裸跑基线/21:46 stash 基线腿/21:52 复证腿——**原代码每跑必 +1，修后三连跑 0 增**）；修复后单文件跑 ×4 + 全量裸跑 ×2 **零新增**——泄漏源闭合判别力实证（修前/修后行为差异即 #67 修复的判据本体）。本会话修前窗自产 3 只用后 rmdir 清理（空目录、rmdir 单纯删），终态回归 **13 只**（=11 历史基线 + 12:57/12:58 巡检轮在册 2 只）；历史存量按核验代理 12-19 先例归人工清理域（本批不越权清 /tmp 全域）。

## 3. #64 / R-54 ｜ P-23 条款实际入册 + R-50 本体落地 + #56 关闭条件兑现注记

- **① P-23 条款入册（处置面原文「补齐落地」）**：`DevelopmentGuidelines/development-guidelines.md` 第一部分 §6 新增**第 10 条「门禁负载稳定性判据（P-23）」**——三款：复跑窗判读口径（净态绿+负载红=负载敏感非代码回归、双红=真回归；负载红须处置：拆分/聚合扫描面或显式 testTimeout+「阈值非门禁语义」注记，不得当真回归阻塞发版）；时序敏感断言须跨足事件循环 check 阶段（setImmediate/microtask 排空兑底，host-shell-batchC flush 先例）或注释标注「负载敏感」；新门禁入 CI/门禁脚本前过负载压核（≥2× 核数并发 CPU 压力下全量跑 ≥1 次，非确定性红不得合入）。R-50 实证 + #D-12 关联随条款载明。**P-23 行判据指针不再悬空**：grep「负载稳定性」现值 2 命中（:128 条款 + 修订记录），判据锚 = development-guidelines §6 第 10 条与 P-23 行载文逐字相合。
- **② R-50 本体落地（#56 关闭条件之一，分钟级方向 = 显式 testTimeout + 归档注记）**：`test/unit/ui-versions.test.ts` ⑦（无用依赖扫描 = 60 文件×22 依赖×4 正则 O(面) 扫描，R-50 实证 16×yes 压核超时闪红）→ `it(..., { timeout: 20_000 }, ...)` 显式 testTimeout + 测试注释载「阈值非门禁语义」注记（超时只代表扫描面需拆分/负载窗敏感，判读按复跑窗口径）+ ⑦ 用例标题同步载注记。**timeout 选项语义亲证**（P-10 探针）：/tmp 探针文件 `timeout:1 + 60ms sleep` → `Test timed out in 1ms` 红如期，用后即删——vitest 5 options-object 形态生效判别。
- **③ #56 关闭条件兑现注记（处置面原文）**：development-guidelines 尾部修订记录（2026-12-20 TASK-040 治理批条目）载——#56 以「R-50 + P-23 复跑窗口径」核销，两个闭环条件（①条款化 ②本体处置）本批双双兑现；#56 重开/回写留总调度平台批。
- **④ 修订记录**：同条目载 P-23 宣称失实反证（R-35 类复发「批准即闭环」幻觉）+ P-18 行三件套连带失配披露（留 ledger 行刷新，总调度域）。
- **落地面指纹（终值）**：`DevelopmentGuidelines/development-guidelines.md` sha256 = `96d81e63a6a9eb54bd18caa0d76069b6cff0bbe1b0b5b17d5f2d91e839c712af`（mtime 2026-12-20 21:57，含条款 + 修订记录 + 全批 TASK-040 编号一致性终值）——**P-23 行三件套现值**，留总调度刷行（P-17/P-20 口径；P-25 提案特征词判据可直验：§6 第 10 条「负载稳定性」grep 命中在位）。

## 4. #63 / R-53 ｜ 设置路由在位期间 toast 通知可见性修复

- **实现（Issue 规格最小面 = 屏内状态行镜像通道，#59 guard error 卡镜像同款；宿主通知镜像通道免做）**：`webview/main.ts` `showToast` 增路由分支——`settingsRouteActive` 在位时 `setSettingsStatus(text)` 镜像非错误态文本至设置屏状态行（零 error 变色类）；主落点 errors-col + 4s 自删零改动（退出路由后行为不变）；后续 settings_state/写入反馈/新镜像自然覆盖（状态行单行语义）。**零协议改动亲证**：HostToWebview/WebviewToHost union 零触碰、bridge/render 零触碰、宿主 chatPanel 零改动——纯 webview 层修复，与 #59 已有 error 镜像（main.ts:2295 域）同通道形态。
- **覆盖面**：toast 全宿主推送面（auto-compaction「上下文压缩中…/完成/已中止/失败」翻译、run_state error detail、已复制全部输出、新建会话在途等）——修复前设置屏在位期间零可见超时即删不可回看（retainContextWhenHidden 只保 DOM 不保 toast）。
- **单测（4 例新增，webview-settings-screen.test.ts §⑤-b）**：①路由在位 + compaction 完成/中止 toast → 状态行镜像文本 + 零 error 变色类 + 后达覆盖（单行语义）②run_state error detail 面同镜像（非写入失败不变色）③退出路由 toast 主落点照常 + 重进零历史镜像携带 ④#59 写入失败 error 卡镜像通道回归（error 变色类保持——两通道不互扰）。
- **P-10 变异（/tmp 备份→去镜像行→还原）**：去 `if (settingsRouteActive) setSettingsStatus(text)` → 2 用例红（镜像判据失效）→ 还原全绿。

## 5. #65 / R-55 ｜ TASK-033 双任务单同号消歧

- **消歧形态裁决（Issue 规格「其一(消歧)：settings-issues 单改名…或两文件并存消歧注记——按 Issue 规格最小面」）**：**双文件头部消歧注记 + 裸号引用一致化，不重命名**——两文件均已成历史提交载体（7d371c0/34cd707）且后续链（TASK-036/TASK-037 现名引用、report-t58-batch「TASK-033/034/035」、审查报告）均按现名锚定，改名将制造一批新悬空指针（R-44 形态反转）；注记消歧 = 零破坏面最小处置。
- **落地四件**：① `TASK-033-batchA-composer.md` 头部消歧注记（撞号体之一：Composer 批次 A，18:29 入库；裸号口径 = P-21 既定歧义面条款）② `TASK-033-settings-issues.md` 头部消歧注记（撞号体之一：设置拆分建号，18:12 先入库；指该面一律用全名）③ `TASK-034-batchB-host.md:4` 裸号随行注记（历史裸号实指 batchA，维持 + 指向注记）④ `TASK-036-settings-screen.md:57` / `TASK-037-setting-controls.md:80` 裸号 `TASK-033` → 全名 `TASK-033-settings-issues`（裸号两义实例点名的两处，按号检索恢复可判）。
- **P-21 判据①复验**：`git grep "TASK-033" docs/` 全名命中 = 2 文件（两实体注记后语义可判——非歧义而是显式双实体注记态）；裸号新引用零残留（历史裸号 TASK-034:4/TASK-036:57/TASK-037:80 三处 = 注记/改全名处置面；入库时序如实载：settings-issues 18:12 先、batchA 18:29 后）。**本单取号 TASK-040 = P-21 派发前查号义务执行样本**（任务书字面 039 撞号实证 + 顺延；裸号口径按 P-21 条款既定 = 裸号一律歧义面、引用全名，不设「默认指代」——首次注记拟稿中「裸号默认指 batchA」两处笔误已按入库时序更正留痕）。

## 6. #62 / R-52 ｜ F-1~F-7 逐项处置

| 项 | 处置 | 落点 |
|---|---|---|
| **F-1** 空输入 Enter 发仅标记块 prompt（与发送钮同态 disabled 不对称） | **修复**：`sendInput` 增拦发守卫——空正文 × 零 chip × 待发送 shell 输出在场 × 发送开关开 = return（判据在 composeShellMarkerBlocks 之前——拦发路径不吞条目，输出保持待发送态随下一条带正文消息附加）。chip 面豁留（阶段三语义：chip = 用户显式附加动作非自动入待发面，核验报告「非 C 新引入回归」判读维持）。 | webview/main.ts `sendInput`；webview-batch-c.test.ts §⑥ 4 例（含发送钮同态对称判据） |
| **F-2** running+变身态 #btn-send aria「插话发送（steer）」实发 run_shell 标签背离 | **修复**：`refreshSendEnabled` 增 shellMode 感知分支——shell 在位 → label「执行 shell 命令」（steer/followUp 均让位，sendMode chip 不劫持）；idle 态「发送」逐字维持（FR-CHAT-10③ idle 口径零触碰）；running 非 shell 态插话/排队标签维持（F-6 豁留判读：运行态非 shell 语义修订裁决仍 open，零扩权）。 | webview/main.ts `refreshSendEnabled`；webview-batch-c.test.ts §⑥ 4 例 |
| **F-3** shellInFlight 无 session_reset 钩子，跨会话窗口不复位 | **修复（宿主侧）**：chatPanel 构造期 onAny 增 session_reset 钩子——在途时置 `shellSessionChanged` + 复位 `shellInFlight`（新会话首条 shell 不再被旧在途吞并）；迟达结果（close/error 路径）`includeInContext` 归 false + 输出尾注「（会话已切换，本结果仅本地查看，不随消息发送）」——旧会话输出不随新会话消息入上下文（webview 侧 session_reset 清 shellOutputs 的宿主侧兑底）。 | src/panel/chatPanel.ts；host-shell-batchC.test.ts §⑥ 3 例 |
| **F-4** ui-isolation 标题计数 cosmetic | **豁留注记**（正面收敛已闭环项——report-t58-batch F-4 原文即「历史 cosmetic 项闭环」；无回归面，零改动）。 | 本单注记行 |
| **F-5** 计数口径差（34/38、「红 3」跨文件口径、「恰四条」） | **豁留注记**（口径注记项非缺陷——report-t58-batch 原文「均保守方向不影响验收」；历史报文不可变面，零改动）。 | 本单注记行 |
| **F-6** FR-CHAT-10③ 运行态 aria 演进的 FR 本体修订裁决悬空 | **豁留+移交**（需求基线修订裁决 = 总调度/人类域，研发不扩权改 FR 条款；本批 F-2 修复仅收敛「标签与实际动作背离」缺陷面（shell 态标签），非 shell 运行态插话/排队文案维持原样待裁——修复注释已载「F-6 豁留注记」移交标记）。 | 本单断点③ |
| **F-7** 批次 C 任务单薄（17 行）+ 平台原文对读缺口 | **豁留注记**（历史载体补写 = 事实性回改历史单，非本批权限面；行为判据锚已在 webview-batch-c/host-shell-batchC 双文件在位——本批对 F-1/F-2/F-3 的处置即为「后续批回看承接」义务的兑现本体）。 | 本单注记行 |

- **#58 交叠面遗留承接闭环声明**：F-1/F-2/F-3 修复 + F-4/F-5/F-7 豁留注记 + F-6 移交 = 七项全部有去向（P-24 提案「非阻塞留档发现去向判定义务」义务样本执行）——TASK-002 台账 #58 行 closed 的 F 项沉底自此获承接载体（R-46 类失去 open 载体缺陷闭合）。

## 7. 新增单测汇总（15 例）+ P-10 变异

| 文件 | 增量 | 变异红点 |
|---|---|---|
| webview-batch-c.test.ts | +8（F-1 拦发域 ×4 + F-2 标签域 ×4） | 变异 A（去 F-1 守卫）4 红；变异 B（F-2 标签回退旧三元）4 红 |
| host-shell-batchC.test.ts | +3（F-3 守卫复位/迟达仅本地查看/错误路径/会话内对照） | 变异 C（去 session_reset 钩子）2 红 |
| webview-settings-screen.test.ts | +4（toast 镜像 §⑤-b） | 变异（去镜像行）2 红 |
| host-settings.test.ts | +0（#59 锚升级断言强化，不新增用例） | 变异 D（死代码重插）1 红 |
| ui-versions.test.ts | +0（⑦ timeout 选项 + 注记，不新增用例） | timeout 语义探针（/tmp 1ms 用例红如期） |
| **合计** | **+15 新用例 + 2 断言强化（裸跑 546 → 561）** | 5 组变异全红、还原全绿、/tmp 用后即清零残留 |

## 8. 门禁全绿

| 门禁 | 命令 | 结果 |
|---|---|---|
| typecheck | `npm run typecheck` | exit 0 |
| unit | `npm run verify:unit` | **40 文件 / 513 用例**全绿（原 498 + 15） |
| integration | `npm run verify:integration` | **8 文件 / 48 用例**全绿（零变化） |
| 裸跑 | `npx vitest run` | **48 文件 / 561 用例**全绿（546 基线 + 15 增量；513+48=561 算术自洽） |
| audit | `npm audit --package-lock-only` | found 0 vulnerabilities，exit 0 |
| /tmp 泄漏面 | `ls -d /tmp/sdysyhj-host-shell-c-* \| wc -l` | 修前窗 11 基线 +3（本会话基准跑）；修后窗三连跑零新增；终态 13（自产清理后回归）|
| 基线对读 | `git stash` → 裸跑 546 → `git stash pop` | 基线复证 546 / 增量 +15 归因明确 |

## 9. 断点与移交事项（总调度域；本批不扩权）

1. **ledger 六行状态翻转 + #62~#67 平台回写**：本批 ledger.md 只读（写权限清单不含 ledger）；R-52~R-57 六行处置落地后的行翻转（→ closed）+ 平台 Issue 回写（agent:done+completed）+ TASK-002 分诊台账六行去向注记留总调度随批。
2. **P-23 行三件套刷新**：落地面现值 = development-guidelines sha256 `96d81e63a6a9…`（§3④ 终值）+ mtime 2026-12-20 21:57 + 本 TASK-040 承接——P-23 行载文「判据=development-guidelines §6 第 10 条负载稳定性」自此可 grep 亲证；**连带 P-18 行三件套**同刷新（dev-guidelines 本批合法修订后原指纹 ad67a3d98ce9 失配，对账 ⑤ 腿 [指向错] 预期态如实）。
3. **F-6 FR-CHAT-10③ 运行态修订裁决**：需求基线 FR 条款修订 = 人类/总调度裁决域；本批 F-2 修复注释已载豁留移交标记，裁决后 idle「发送」/running 非 shell 插话排队文案按裁决定夺。
4. **#56 重开或回写裁决**：本批 R-50 本体（⑦ testTimeout+注记）+ P-23 条款双双落地 = #56 关闭条件实质兑现；重开走平台回写或以本批治理单留痕替代，留总调度判读。
5. **/tmp 历史存量 13 只泄漏目录**：修前批次产物（11 基线 + 12:57/12:58 巡检轮 2 只），泄漏源已闭合（本会话自产 3 只用后即清）；人工清理一次即归零（核验代理 12-19 先例同款），不属本批权限面。
6. **本单撞号处置披露**：任务书字面 TASK-039-governance-batch.md 撞号（TASK-039-visual-polish.md 在库）→ 按 P-21 顺延取 040；如总调度裁决须字面 039 号位，改名 + git mv 留痕即可（本单内容零依赖文件名）。

## 10. 自检声明

- 写权限范围确认：实际改动 = src/panel/hostActions.ts（#66 死代码删）、src/panel/chatPanel.ts（F-3 钩子）、webview/main.ts（#63 镜像 + F-1/F-2）、test/unit/ 5 文件（4 增例 + 2 锚强化）、DevelopmentGuidelines/development-guidelines.md（§6 第 10 条 + 修订记录，gitignore 本地面）、docs/tasks/ 6 文件（双 033 消歧注记 ×2 + 裸号一致化 ×3 + 本单新建）——全部在任务书授权清单内；styles.css/scripts/bridge/render/ledger.md 零触碰（#63 走 webview 层免协议改动亲证）。
- 无 git 写操作（git status/diff/stash 只读亲证用后复位；commit/tag 零执行留总调度）；无平台读写（六 Issue 正文经本地代理载体读）。
- P-10 变异 5 组全 /tmp 副本零仓库污染、用后即清亲证；探针文件（__probe-timeout.test.ts）用后 rm 终态 git status 零 untracked 残留。
- 全部 docs 改动 = edit 工具精确锚点逐行替换，零批量正则重写（R-38 纪律）。
