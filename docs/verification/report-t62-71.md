# 独立核验报告 ｜ #62~#67 治理批 + #68~#71 视觉四连（「全部解决」批次十张全链）

> 核验对象：人类指令「全部解决」批次十张 Issue（#62~#67 治理六张 + #68~#71 视觉四连），发版 0.1.22 前置关卡。
> commits：治理批 `e16903f` / 视觉① `ed0d554` / ② `a31f953` / ③ `7ff2c78` / ④ `c942025`（base `9765328`）。
> 核验 Agent：独立核验 Agent（fresh context，不采信研发自述，全部命令亲复跑）；2026-12-20 23:5x~2026-12-21 00:1x。
> 写权限：仅本报告；探针全部 /tmp 或变异-还原式、用后即清（终态 `git status` 干净亲证）；零源码改动、零平台操作、零 git 写操作。

## 结论：**PASS**（十张全链独立核验成立；3 项非阻塞观察见 §7）

---

## 1. 门禁亲复跑（全绿）

| 门禁 | 命令（亲跑） | 结果 |
|---|---|---|
| typecheck | `npx tsc --noEmit` | exit 0，零错误 |
| build | `node esbuild.mjs` | exit 0（media/main.css 41.5kb 等，⚡ Done） |
| unit | `npx vitest run test/unit` | 44 文件 / 580 用例全绿 |
| integration | `npx vitest run test/integration` | 8 文件 / 48 用例全绿 |
| 裸跑 | `npx vitest run` | **52 文件 / 628 用例全绿**（580+48=628 算术自洽，与 ④ 任务单口径一致；三度复跑均 628） |
| audit | `npm audit` / `npm audit --omit=dev` | found 0 vulnerabilities，exit 0（双口径） |

注：任务书「**628**」口径 = 裸跑全量总数（TASK-044:104「580+48=628 算术自洽」在册），本报告以裸跑 628 亲证。终态（全部变异还原后）复跑：typecheck 0 + 裸跑 628 全绿。

## 2. 治理批六张（e16903f）——逐张独立取证

### #66 / R-56 ｜ hostActions 死代码全仓清零 ✓
- 全仓 grep `openSettings`（src/ test/ webview/ scripts/）：**唯一命中 = host-settings.test.ts 判据行**（:157 注释 + :159 `workbench.action.openSettings` not.toContain + :161 `not.toContain("openSettings")`——判据面非实现面），实现域零命中。
- `src/panel/hostActions.ts`：接口零 `openSettings` 成员；文件头注释载删除留痕（措辞规避被锚字面量——假阴性面修正，与任务单 §1 披露一致）。
- **变异 D（亲做）**：/tmp 备份 → 接口重插死代码成员 → host-settings.test.ts **1 红**（`not.toContain("openSettings")` 命中）→ 还原 18/18 全绿。

### #67 / R-57 ｜ mkdtemp 修后零泄漏 ✓
- `test/unit/host-shell-batchC.test.ts:38-39` afterAll rmSync(workDir, recursive+force) 在位；beforeAll 死 import 已剥（import 行仅 afterAll/describe/expect/it）。
- **修后泄漏面实测（亲做）**：基线 `/tmp/sdysyhj-host-shell-c-*` = **13 只**（与任务单终态披露一致 = 11 历史 + 12:57/12:58 巡检 2 只）→ 单文件跑（14/14 绿）→ 计数 **13**（零新增）→ 全量裸跑 628 → 计数 **13**（零新增）→ 终态再跑全量 → 仍 **13**。泄漏源闭合实证。
- 历史存量 13 只属人工清理域（12-19 核验代理先例同口径），本核验不越权清 /tmp 全域。

### #64 / R-54 ｜ P-23 条款入册 + ui-versions timeout ✓
- `DevelopmentGuidelines/development-guidelines.md:128` = §6 **第 10 条「门禁负载稳定性判据（P-23）」**完整三款（复跑窗口径/时序敏感断言跨足 check 阶段/新门禁负载压核）在位；grep「负载稳定性」**2 命中**（:128 条款 + :425 修订记录），判据指针不再悬空。
- :425 修订记录载 R-54 反证披露 + #56 两关闭条件兑现注记 + P-18 连带失配披露（留总调度刷行）。
- `test/unit/ui-versions.test.ts:398-406`：⑦ 用例 `{ timeout: 20_000 }` 显式 testTimeout + 「阈值非门禁语义」注记 + 标题同步注记在位。
- **timeout 语义探针（亲做）**：/tmp 探针 `timeout:1 + 60ms sleep` → `Test timed out in 1ms` 红如期 → 探针删除（vitest 5 options-object 形态生效判别）。
- 落地面指纹亲证：sha256 = `96d81e63a6a9eb54bd18caa0d76069b6cff0bbe1b0b5b17d5f2d91e839c712af`（与任务单 §3④ 终值一致）。

### #63 / R-53 ｜ toast 设置路由镜像 ✓
- `webview/main.ts:543-557` showToast：`if (settingsRouteActive) setSettingsStatus(text)` 镜像行在位（注释载 #63 修复判读）；主落点 errors-col + 4s 自删零改动；`setSettingsStatus(text)` 缺省非 error 态（零变色类）。
- **4 新测亲跑**（webview-settings-screen.test.ts §⑤-b :410-465）：compaction 完成/中止镜像+单行覆盖、run_state error detail 同镜像零变色、退出路由主落点照常+重进零历史携带、#59 写入失败 error 卡镜像回归（变色类保持，两通道不互扰）——23/23 全绿。
- **变异（亲做）**：去镜像行 → **2 红** → 还原 23/23 全绿。

### #65 / R-55 ｜ 双 033 消歧注记 ✓
- 两撞号体头部消歧注记均在位（TASK-033-batchA-composer.md / TASK-033-settings-issues.md，各载入库时序 18:12 先/18:29 后、不重命名理由、裸号口径）。
- 四处一致化：TASK-034:4 随行注记（裸号实指 batchA）+ TASK-036/TASK-037 裸号改全名 `TASK-033-settings-issues`（e16903f diff 亲读）。**裸号新引用残留 grep 零命中**（docs/tasks/ 域排除注记面后零残留）。
- 治理单取号 TASK-040 撞号顺延（039 被视觉批拆分单占用）——P-21 实战样本在案。

### #62 / R-52 ｜ F-1~F-3 修复 + F-4~F-7 豁留（七项去向）✓
- **F-1 拦发**（webview/main.ts sendInput）：空正文 × 零 chip × 待发送 shell 输出在场 × 发送开关开 = return，判据在 composeShellMarkerBlocks 之前（注释明载不吞条目）。**变异（亲做）**：守卫置 `false` → webview-batch-c **2 红**（拦发 + 发送钮同态对称）→ 还原 33/33 绿。
- **F-2 标签 shellMode 感知**（refreshSendEnabled）：shell 在位 → 「执行 shell 命令」（steer/followUp 让位）；idle「发送」逐字维持；非 shell 运行态插话/排队标签维持（F-6 豁留边界零扩权，注释明载移交标记）。**变异（亲做）**：去 shell 分支回旧三元 → **2 红** → 还原绿。
- **F-3 宿主 session_reset 钩子**（src/panel/chatPanel.ts 构造期 onAny）：在途置 `shellSessionChanged` + 复位 `shellInFlight`；迟达结果（finish/error 双路径）`includeInContext` 归 false + 输出尾注「（会话已切换，本结果仅本地查看，不随消息发送）」。3 新测（§⑥）+ **变异（亲做）**：去钩子两行 → **2 红** → 还原 14/14 绿。
- **F-4/F-5/F-7 豁留注记 + F-6 移交**：TASK-040 §6 七项去向表逐项在位；F-6 移交标记双落点（main.ts F-2 修复注释 + TASK-040 断点③）——P-24「非阻塞留档发现去向判定义务」义务样本执行成立。

## 3. 视觉四连（ed0d554 / a31f953 / 7ff2c78 / c942025）——逐项独立取证

### #68 ①色彩：六派生 token + 20 处分派 + 断言 12 ✓
- :root 六 token（:77-82）字面全对：subtle fg 6% / hover 7% / pressed 13% / focus 16% / user-tint accent 6%+bg / tool-surface = code-bg 同源。
- 分派亲数：`var(--sd-hover-fill)` **18** + `var(--sd-tool-surface)` **2** = **20 算术自洽**；`var(--sd-surface-hover)` 全文件 **0 命中**（组件域清零；:root 定义 :53 原值保留——基础映射不动）；`var(--sd-input-bg)` 消费恰 2 处（settings-control/settings-stepper-input）。
- 角色重定向四条亲证：气泡 user-tint（:279）/ input-shell surface-subtle（:660）/ 卡头 tool-surface（:418+1544）/ toolcard 边框 border-subtle（:405）。白名单五处 selection-bg 原值在位（:106 定义 + 5 消费）。
- `test/unit/visual-color-weight.test.ts` 12/12 全绿（①定义+百分比字面锚 ②角色重定向 ③20 分派收口哨兵 ④白名单+基础 token 不动）。

### #69 ②排版：九 token + 71 处收敛 + 断言 12 ✓
- :root 九 token（:21-31）字面全对：五档 10/11/12/13/14 + semibold 600 / medium 500 + 字距 .01em + 行高 1.7。
- **全量收敛亲数**：font-xs **12** / sm **35** / md **21** / lg **1** / xl **2** = **71 算术自洽**；组件规则域硬编码 `font-size: Npx` **零残留**（grep 空）；字重 semibold 7 + medium 1（settings-row-label 唯一降档）；`.message-body` 行高 1.7 + 字距双联（:296-300）；宿主基档 `var(--sd-font-size)` 恰 4 处（body:143/#input:684/shell-gutter:1831/shell-overlay:1846）。
- `test/unit/visual-typography.test.ts` 12/12 全绿（字面锚+清零哨兵+算术+零死 token）。

### #70 ③间距圆角：space/radius token + 107/32 处 + 断言 20 ✓
- :root 八 token（:41-48）字面全对：space 4/8/12/20/32 + radius 4/6/8。
- 收编亲数：space-xs **64** / sm **33** / md **1** / lg **1** /（xl 0 = 铺路档，任务单断点②在案）合计 99 引用 + 密度重调域值（2/3px 归档 + 白名单 3 处 2px + 1px/5/6/10/14px 组件域白名单 + 44/38/26 让位几何）——与任务单「107 处收编」口径相容（107 = 档值替换面，任务单 §2 逐类归档在案）；radius-sm **28** / radius **1** / radius-lg **3** = 32 圆角面；999px pill 15 处 + 50% 圆白名单在位。
- **密度值与正文逐值对照（Issue §3 原文值）全符**：气泡 10px 14px（:283）/ 卡头 5px 10px（:418）/ 组卡头同构同值（:1541）/ 卡内 8px 10px（:466 = var(--sd-space-sm) 10px）/ 设置行 10px 12px + gap 4（:2100-2102 = xs 档 + md 档）/ settings-col gap 20px（:2001 lg 档）/ 侧栏 6px 10px（:1648）/ 消息垂直 `margin: 10px 0`（:231，注释明载与 #69 行高 1.7 联调点）。
- **FR-CHAT-10② 冻结值三代核**：①② 对 border-radius 零触碰（两 commit diff grep 计数 0）；③ 收编 `.input-shell` → `var(--sd-radius-lg)`（lg 档字面 8px 锚于 :root，:651 注释载冻结值收编不改值）；④ 零回退（c942025 diff 对 input-shell/radius-lg/space-sm 零命中）。**变异（亲做）**：radius-lg 8px→10px 漂移 → visual-spacing **2 红**（①档值锚 + ④冻结双锚）+ input-area 同红 → 还原 20/20 绿。
- `test/unit/visual-spacing.test.ts` 20/20 全绿（字面锚+清零哨兵+算术+冻结双锚）。

### #71 ④动效：token ×3 + 入场动画 + 梯度消费 + 断言 23 ✓
- :root 三 token（:91-93）：--sd-ease-out cubic-bezier(.22,1,.36,1) / --sd-transition-fast 60ms / --sd-transition-move 160ms；过渡归位三处亲证（:971 btn-stop disabled 压暗→fast、:1067 usage-bar→fast、:1587 侧栏→move）；组件域 `[0-9]{3}ms` 散写仅注释文字零实现残留。
- 入场动画：`.message.is-entering` = `sd-msg-enter 0.32s var(--sd-ease-out)`（:260-262，keyframes opacity 0→1 + translateY 4px→0）；JS 恰两行（render/messages.ts:768 构造 add / :786 fromUiMessage 静态构造 remove——历史批量零动画）。
- **R-37 热路径零新增**：`messages-render-budget` 4/4 全绿亲跑；visual-motion 内含「delta 重排不重播（根节点 is-entering 类不被热路径触碰）」门禁用例。
- **悬停梯度（①fill token 消费闭环）**：`:active` **18** 交互选择器 → pressed-fill（:2349-2366）；`:focus-visible` **14** → focus-fill（:2370-2384）；①三档 fill 系统全激活；reduced-motion 集中降级块 + 入场动画降级（:751-753）在位。
- `test/unit/visual-motion.test.ts` 23/23 全绿。**变异（亲做）**：去构造 add 行 → **3 红**（实时挂载/delta 不重播/JS 源锚恰一行）→ 还原 23/23 绿。

### 四连互验（任务书指定四点）✓
1. **①fill token 被 ④ 消费闭环**：① 定义 pressed(13%)/focus(16%)「本期定义不消费」→ ④ `:active`×18 + `:focus-visible`×14 全量激活（visual-motion:228/240 断言锚同族清单）——跨批依赖闭环亲证。
2. **②③行高密度联调点**：② 行高 1.55→1.7（a31f953）→ ③ `.message` margin 12px→10px 0 + `.shell-result-card` 同值（styles.css:229-231 注释明载「与 #69 行高 1.7 联调点」；TASK-043 §3 联调结论 + §7-⑤ 复核点处置在册）。
3. **③密度值与正文逐值对照**：见 #70 节——八组载体值逐值与 Issue §3 原文相合（含组卡头同构涵盖，任务单 §6.5 留痕）。
4. **F-6 移交面**：①~④ CSS 域零 FR 条款触碰（#70 任务单「③不改颜色」纪律 + 本核验 FR-CHAT-10② 三代核零回退）；F-6 裁决移交载体 = TASK-040 断点③ + main.ts F-2 注释——视觉四连未越权承接或回退 FR 域。

## 4. 对抗审查（五 commit 交叠面 / 断言零弱化 / 冻结三代 / 协议演进）

- **文件级交叠 = 零**：治理批触碰（webview/main.ts、src/panel/chatPanel.ts、hostActions.ts、5 个治理测试文件、DevelopmentGuidelines、docs/tasks 消歧）与视觉批触碰（webview/styles/styles.css、webview/render/messages.ts、4 个 visual 测试、input-area.test.ts）**零交集**；styles.css 在 e16903f 零触碰、main.ts 在视觉四 commit 零触碰（逐 commit stat 亲读）。
- **逻辑域交叠（治理批 webview 改动 vs 视觉批 CSS 域）**：治理批 showToast 镜像/F-1 拦发/F-2 标签全部 JS 逻辑域零 CSS 触碰；视觉批 CSS 改动对治理批新增断言面（webview-settings-screen §⑤-b 与 ⑥ CSS 契约、webview-batch-c §⑥）零红——628 全量三度亲跑零红即两域互不侵蚀的实证。
- **既有断言零弱化**：9765328→c942025 全 diff 中既有测试文件改动 = input-area.test.ts 3 处 expect 换值（surface-hover→hover-fill / radius 8px→var(--sd-radius-lg) / padding 8px→var(--sd-space-sm)）——每处换值均有**字面值兜底新锚**（visual-color-weight ③ hover-fill 消费断言、visual-spacing ① 档值字面锚 + ④ 冻结双锚），判据强度等效非弱化；messages-visual/design-tokens/messages-toolcards 等其余 CSS 断言文件**零触碰**；治理批 5 个测试文件全部只增例/强化锚（host-settings 锚升级 chatPanel 单文件→hostActions 全仓域）。
- **FR-CHAT-10② 冻结值三代核**：见 #70 节——①②零触碰（0 计数）+ ③收编不改值（8px 字面锚在 :root）+ ④零回退（diff 零命中）+ 漂移变异 2 红双锚捕获。**通过**。
- **协议演进（治理批零新成员）**：`git diff 9765328 c942025 -- src/panel/messages.ts src/bridge/` **零输出**——十链五 commit 对 HostToWebview/WebviewToHost union 与 bridge 零触碰；#63 镜像走纯 webview 层、F-3 钩子消费既有 `session_reset` 桥事件（构造期 onAny，零协议面）；唯一 render 改动 = ④ is-entering 挂类两行（零消息结构面）。**零新协议成员确认**。

## 5. P-08 对端核对（发版前置关卡腿）

- **lock vs registry（亲跑）**：`npm view @earendil-works/pi-coding-agent` → **latest 1.10.0**（time.modified 2026-12-11T22:25:19.400Z 恒定，与第 46/47 轮监视轮三报口径一致，零新发布）；lock 锁 **1.8.0**——升级窗口落后 3 minor **在册已知**（report-2026-12-20d 等三轮登记 + 双 override 退休条件未开口径），minor 跳变 release notes 核对面已在册，无**新**漂移事件。
- **advisory 面**：npm audit 0（双口径亲证）。
- **真实 pi 端到端冒烟留痕腿**：属发版剧本步骤 6.5 ②（versioning.md:86），载体 = 总调度 release commit 报文——0.1.22 尚未发版，该腿非本核验关卡对象，如实注记（上三发版 0.1.19/20/21 步骤 6.5 报文在位，report-2026-12-20 §34 亲读口径）。

## 6. 变异/探针演练汇总（全部 /tmp 或变异-还原式、用后即清、终态零残留）

| # | 变异/探针 | 红点 | 还原 |
|---|---|---|---|
| 1 | #63 去 showToast 镜像行 | 2 红 | 23/23 绿 |
| 2 | F-1 拦发守卫置 false | 2 红 | 33/33 绿 |
| 3 | F-2 标签回退旧三元 | 2 红 | 33/33 绿 |
| 4 | F-3 去 session_reset 钩子 | 2 红 | 14/14 绿 |
| 5 | #66 接口重插 openSettings | 1 红 | 18/18 绿 |
| 6 | #70 radius-lg 8px→10px 冻结漂移 | 2 红（+input-area 同面） | 20/20 绿 |
| 7 | #71 去构造 is-entering add | 3 红 | 23/23 绿 |
| 8 | #64 timeout 语义探针（timeout:1） | 1 红（timed out in 1ms） | 探针 rm |

八组变异/探针全部如期红、全部还原绿；/tmp 本会话产物零残留（历史会话 verify-* 目录 mtime 12-01 与 13 只历史泄漏目录均非本会话产物，属人工清理域不动）。

## 7. 非阻塞观察（不构成本关 FAIL，如实登记）

1. **平台状态翻转滞后（设计内）**：ledger.md R-52~R-57 六行仍 `filed`、TASK-002 台账 #62~#71 十行仍 `open(agent:todo)`——治理批单明载「ledger 只读 + 平台回写留总调度平台批」，研发/核验均禁平台操作，状态面与落地面分离是本仓纪律设计，非缺陷。
2. **/tmp 历史存量**：13 只 `sdysyhj-host-shell-c-*`（修前窗基线 11 + 巡检 2）+ 历史会话 verify-* 目录——泄漏源已闭合（#67 判据本体），存量归人工清理域一次即归零。
3. **P-18/P-23 行三件套刷新**：development-guidelines 合法修订后 ledger 行指纹刷新留总调度（TASK-040 断点②明载，本核验已亲证落地面 sha256 现值）。

## 8. 判定

十张全链（#62~#67 治理六张 + #68~#71 视觉四连）全部独立核验成立：门禁全绿（628/48/typecheck 0/build/audit 0）、六张治理项实现+判别力双在位、视觉四连 token/分派/密度/动效逐值亲证且四连互验闭环、对抗审查四项零发现、P-08 对端核对腿无新漂移。**发版 0.1.22 前置关卡：PASS。**

> 建议总调度随发版批执行：ledger 六行+十行平台翻转、P-08 步骤 6.5 报文留痕（含真实 pi 冒烟）、/tmp 历史存量人工清理一次。
