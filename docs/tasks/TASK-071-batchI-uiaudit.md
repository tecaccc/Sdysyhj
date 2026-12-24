# TASK-071 ｜ 批 I：UI 审计 P2 五连（#120/#121/#122/#123/#124——U-12/U-13/U-14/U-15/U-18）

> 立项：Issue #120~#124（来源 TASK-024 UI 审计第 2 轮·首轮自治触发，审计基线 HEAD 6f1538a；总调度 2026-12-24 依据 github-operations.md §4.1 立项授权条款自主裁决五张同批——五 issue 各 1 条立项评论亲证，批 I（UI 审计 P2 五连）打标 agent:in-progress）。规格以五 issue 正文为权威（无 token 公共 GET 逐张复核全文亲证，任务指令转述与正文一致）。修向：U-12/U-13（B 维语义错位）+ U-14/U-15（G 维无障碍）+ U-18（C 维覆盖层同步，P2-low）。
> 研发：研发 Agent（fresh context）；无 git commit；无平台写操作；预算 90 分钟（五件 P2 微中件）。
> 编号防撞亲证：开工 `grep -rn TASK-071` 全仓零命中亲证后启用（061~070 已占在案——071 空闲采信）。

---

## §1 五项根因亲读与修向（正文证据行 = 审计基线 6f1538a 时代行号；交付行号以本单 §1 表为准）

### #120（U-12）shell 变身「!」空命令态发送钮恒亮零派发

**根因亲读**：`refreshSendEnabled` 判据 = `nothingToCompose`（空正文×零 chip）——`"!"`/`"! "` 正文非空 → 钮恒亮；而 `sendShellCommand` 对命令体（`slice(1).trim()`）为空零派发（click 与 Enter 双路径同 return）。「可点态 1 × 实际派发 0」= #92 同族判据的 shell 分支缺口。

**修向抉择**：**判据收窄（钮禁用）**而非 aria 语义标注——钮亮 ⇔ 有实际派发是最强语义（aria 标注仍留可点壳）；判据与派发判据同源单读（`slice(1).trim()` 同式）。chip 面不并入：shell 派发不消费 chip（搁置钮 A-⑦ 语义保持，`!` 草稿仍可搁置）；running 态不受影响（停止恒态恒可用——恒可停止语义不动）。

| 改动 | 文件:行（交付态） | 内容 |
|---|---|---|
| 判据声明 | `webview/main.ts:861` | `const shellCommandEmpty = shellModeActive() && inputEl.value.slice(1).trim().length === 0;`（#120 归因注记：与 sendShellCommand 派发判据同源单读） |
| 判据接入 | `webview/main.ts:869` | `sendBtn.disabled = nothingToCompose \|\| shellCommandEmpty;`（#92 chip 面共源口径不宽——asideBtn 仍单读 nothingToCompose） |
| 派发注记 | `webview/main.ts:1041`（sendShellCommand doc 块） | 空命令零派发判据与钮禁用同源单读（可点态 ⇔ 实际派发） |

### #121（U-13）follow-up 队列「已投递」条目 4 操作钮恒全亮：转steer 零派发零反馈，↑/↓/× 对 pi 队列零效果

**根因亲读**：`buildQueueItem` 无条件渲 4 钮（↑/↓/转steer/×）；`sendQueuedAsSteer` 对 sent 条目静默 return（pi 队列无单条撤销通道，重发必双份——幂等拒绝语义正确、反馈缺失）；`moveQueueEntry`/`removeQueueEntry` 仅本地 splice（pi 侧队列不受影响，出列唯一权威通道 = 消息流回声 `dequeueByUserEcho`）。

**修向抉择**：**sent 态钮禁用 + 拒绝路径 toast 反馈**双面——① 钮 `disabled`（语义锄点：本地操作对 pi 队列零效果 → 不应恒全亮；AT 自动宣告 dimmed）；② 三 handler sent 守卫从静默 return 升级 toast（程序化 click / dispatchEvent 穿透 disabled 路径的反馈兜底——jsdom `.click()` 对 disabled 钮零派发、`dispatchEvent` 可穿透，生产浏览器 disabled 本身不激活，守卫为兜底面）。转steer 拒绝文案独立（重发双份因果）；↑/↓/× 共用单源文案常量。

| 改动 | 文件:行（交付态） | 内容 |
|---|---|---|
| toast 文案单源 | `webview/main.ts:1114-1115` | `QUEUED_SENT_TOAST`（「已投递条目已进入 pi 队列，本地操作不再生效（等待消息流回声出列）」） |
| 移序守卫 | `webview/main.ts:1121-1124` | `moveQueueEntry` sent 守卫 → toast + return（顺序已入 pi 队列不可达） |
| 移除守卫 | `webview/main.ts:1137-1140` | `removeQueueEntry` sent 守卫 → toast + return（出列唯一通道 = 回声） |
| 转 steer 守卫 | `webview/main.ts:1152-1155` | `sendQueuedAsSteer` sent 守卫 → toast + return（幂等拒绝保持，非静默） |
| 钮禁用 | `webview/main.ts:1177` | mkBtn 内 `btn.disabled = entry.sent;`（4 钮全禁） |
| CSS 禁用态 | `webview/styles/styles.css:1589-1597` | `.queue-btn:disabled { cursor: default }` + hover 反馈停供（`.queue-btn:not(:disabled):hover` / `.queue-remove:not(:disabled):hover`——#btn-aside 同族守卫口径；行级 `.queue-item-sent` opacity .55 已压暗，钮面不叠加） |

### #122（U-14）aria-valuetext 挂 role=button（ARIA 支持角色错位）

**根因亲读**：`refreshUsage` 将 aria-valuetext 挂 `usageEl`（role=button）——WAI-ARIA 1.2 aria-valuetext 支持角色不含 button（仅 meter/progressbar/scrollbar/separator/slider/spinbutton），「AT 焦点即宣告全量状态」链失效风险；量值语义已正确挂环本体（role=meter + valuemin/max/now，#98/#109 迁移面在位）。#98 时代注释「valuetext 保留在可交互元素」即为错位点。

**修向抉择**：**valuetext 迁环本体**（meter ∈ 支持角色）而非并入按钮 accessible name——环为钮内容子树，AT 达钮时依序宣告环 meter 值语义（全量描述不丢）；与 valuenow 族同载体（单 spelling 单载体）；accessible name 路线需再造文案双承载面更大。

| 改动 | 文件:行（交付态） | 内容 |
|---|---|---|
| 构造注记重锚 | `webview/main.ts:121-126` | #98 段注记补 #122 归因（button ∉ 支持角色 → 迁环） |
| 有值挂点 | `webview/main.ts:1447` | `usageRingEl.setAttribute("aria-valuetext", ...)`（全量描述 `45k / 200k (23%) · 剩 155k` 形保持） |
| 空态撤除 | `webview/main.ts:1431` | `usageRingEl.removeAttribute("aria-valuetext")`（空数据态不杜撰值——不闪 0 口径随载体迁移） |

### #123（U-15）模型钮 thinking 次文本 aria-hidden——澄清 #22「唯一常驻展示位」对 AT 可达 1/2

**根因亲读**：chatPanel 模板 `#model-selector-thinking` span `aria-hidden="true"`（`src/panel/chatPanel.ts:707`——模板字面）→ thinking 等级被排除于按钮 name 计算，按钮 name 仅模型名 1/2；澄清 #22 钉死「模型名+thinking 唯一常驻展示位 = 底部模型钮」，AT 直达宣告口对 thinking = 0。

**修向抉择**：**按钮 aria-label 双承载**（非去除 aria-hidden）——aria-hidden 所在为 chatPanel 模板（宿主模板写域禁改，本批写域不含 `src/panel/`）；aria-label 覆盖 name-from-content 后模型名+thinking 双字段入 name。文案词汇与 `usageTitleText` 模型行同源（「当前模型：… · thinking …」——单 spelling）；off/空 = 仅模型名（不杜撰 off 字面，与次文本空占位口径同构）。

| 改动 | 文件:行（交付态） | 内容 |
|---|---|---|
| aria-label 双承载 | `webview/main.ts:768-779`（refreshHeader） | `modelBtn.setAttribute("aria-label", "当前模型：{model} · thinking {level}" / "当前模型：{model}")`（#123 归因注记：写域不可及面 + 词汇同源） |

### #124（U-18）shell bash 高亮覆盖层几何同步缺口：拖拽调高(#117)与字号热更(#106)后冻结旧值

**根因亲读**：高度变更两路径零 `syncShellOverlay`——① 字号热更：`applyFontScaleConfig` 末 `autoGrowInput()` 重排后无同步；② 拖拽调高：`onInputResizeMove` 直接操纵 `inputEl.style.height` 无同步（双击复位 `autoGrowInput` 同族缺口）。唯一同步点 = 键入路径（`refreshShellMode`）。触发 = shell 变身在位 × 高度变更 × 零键入 → 覆盖层 left/top/width/height 冻结旧值（收缩拖拽按旧高超界渲染，textarea 透明文字 + 覆盖层溢出壳底），至下次键入自愈（瞬态 P2-low）。

**修向抉择**：**两路径（+复位同族路径）追加 `syncShellOverlay` 调用**——守卫口径与键入路径同源（`if (shellModeActive()) syncShellOverlay();`——非变身态零回灌：退出变身时 innerHTML 已清场）。拖拽 up 落定点（`onInputResizeEnd`）不动：仅持久化无几何变更。

| 改动 | 文件:行（交付态） | 内容 |
|---|---|---|
| 字号热更路径 | `webview/main.ts:88` | `applyFontScaleConfig` 内 `autoGrowInput()` 后追加守卫同步（#124 归因） |
| 拖拽调高路径 | `webview/main.ts:957` | `onInputResizeMove` 高度设置后追加守卫同步 |
| 双击复位路径 | `webview/main.ts:992` | dblclick `autoGrowInput()` 后追加守卫同步（#117 拖拽族同缺口补齐） |

## §2 测试（新增 1 文件 21 例 + 既有重锚 6 文件）

| 处置 | 文件 | 内容 |
|---|---|---|
| **新增（五项行为面 + CSS 契约 + 剥注释源锚）** | `test/unit/uiaudit-batchI.test.ts`（21 例） | U-12 五例（! / !␣ 禁用 + !cmd 钮亮⇔实发 run_shell + 搁置钮不动 + running 停止恒态 + 非面零回退）；U-13 五例（sent 4 钮全 disabled + 已投递注记 + dispatchEvent 穿透转steer→toast+零派发+条目保持 + ↑/×同 + 未投递四钮零回退 + CSS 契约/源锚 `btn.disabled = entry.sent`）；U-14 三例（环载体全量描述+钮 null 锄点 + 空态双撤除 + 按钮交互面零回退）；U-15 三例（aria-label 双字段 + off/空仅模型名 + 未设置占位/可见次文本零回退）；U-18 五例（字号热更/拖拽/双击复位三路径 offsetHeight 实例 mock 几何收敛 + 非变身态守卫零回灌 + 剥注释源锚三守卫调用计数=3） |
| 重锚（#122 载体迁移，断言语义零放宽——描述文本判据原样、载体元素换环） | `test/unit/usage-row-rich.test.ts:150-152/166-168`、`test/unit/usage-ring.test.ts:242-243/292-306`、`test/unit/composer-batch-a.test.ts:253-258/265-269/323-326` | valuetext 断言自 usageEl 迁 .usage-ring + **钮 valuetext null 锄点**（挂钮复活即红——载体语义收紧非放宽）；usageRing() helper 新增 |
| 重锚（#121 复位路径——sent 条目本地移除被拒，remove click 循环对 sent 失效） | `test/unit/composer-batch-a.test.ts:150-170`（resetComposerFixtures） | 队列清场改 session_reset 权威路径（生产语义面：会话切换清队列）+ remove 循环兜底保留 |
| 重锚（#121 hover 选择器字面） | `test/unit/visual-color-weight.test.ts:71` | HOVER_FILL_SELECTORS `.queue-btn:hover` → `.queue-btn:not(:disabled):hover`（16 落点数不变；#btn-aside 同族守卫口径先例） |
| 重锚（#120 判据字面） | `test/unit/webview-batchA-behavior.test.ts:217` | 共源判据源锚 `sendBtn.disabled = nothingToCompose || shellCommandEmpty;`（#92 共源口径不宽注记——asideBtn 仍单读） |
| 重锚（合法演化 pin 刷新，归因留痕） | `test/unit/webview-split-guard.test.ts:31-49` | main.ts 行数 pin 2764 → 2817（+53 = 五 issue 净增；守恒式 3669 → 3722；【#120~#124 重锚】归因块在案） |

未动面：webview-batch-c（shell Enter/输出卡/标记块域——#120/#124 消费面不波及其断言）；input-resize（拖拽机制面）；webview-font-scale（字号覆写面）；merge-send-stop（双态语义面）；header-status-display（#81 可见次文本面——零回退由 U-15 第三例兜定）。

## §3 P-10 变异自证（6 轮全红亲证；/tmp 备份→变异→定向跑→还原，sha256 逐轮核证，零仓库污染）

驱动脚本：`/tmp/mutation-batchI.py`（备份目录 `/tmp/sdysyhj-mutation-backups/`；判据剥注释口径——变异锚文本均为可执行源行，注释性提及不计）。

| 变异 | 形态 | 红面（亲跑） |
|---|---|---|
| MUT-U12「去判据」 | `sendBtn.disabled = nothingToCompose || shellCommandEmpty;` → `nothingToCompose;` | uiaudit-batchI 红（「!」空命令态例：`仅 ! 无命令 → 禁用` 断言命中）；另有 webview-batchA-behavior 源锚同红（双面） |
| MUT-U13a「去禁用」 | `btn.disabled = entry.sent;` → `false;` | 「sent 条目 4 操作钮全 disabled」例红 + CSS 契约源锚例红 |
| MUT-U13b「去守卫」 | 三 handler sent 守卫回静默 return（去 toast） | 「程序化点转steer」toast 反陚例红 + ↑/× toast 例红 |
| MUT-U14「回迁按钮」 | valuetext 两挂点回 `usageEl` | 「全量描述挂 .usage-ring」例红（环 null + 钮非 null 双面） |
| MUT-U15「去 label」 | refreshHeader aria-label 双承载段整删 | 「aria-label 含模型名与 thinking」例红 |
| MUT-U18「去同步」 | 三守卫调用全灭（3 处全局替换） | 「字号热更路径」例红（+拖拽/双击复位两例同红 + 源锚计数例红） |

每轮还原后定向复绿亲跑 + main.ts sha256 与原值逐字一致核证（`94566b0f…55b5b`）；六轮汇总全 RED、还原全绿、零仓库污染（git status 亲证无中间态残留）。

## §4 全量门禁（亲跑全绿）

| 门禁 | 批前基线（TASK-070 §4） | 批后现值 |
|---|---|---|
| `npm run typecheck` | 绿（0 错） | 绿（0 错，亲跑） |
| `npm run build` | 绿 | 绿（esbuild 64ms，亲跑） |
| `npm run verify:unit` | 68 文件 / 947 用例 | **69 文件 / 968 用例**（+1 文件 +21 例 = uiaudit-batchI；既有例零放宽全绿） |
| `npm run verify:integration` | 8 文件 / 48 用例 | 8 文件 / 48 用例（全绿） |

## §5 写域自检声明

- 写权限面 = `webview/main.ts`（五项行为/无障碍面）、`webview/styles/styles.css`（#121 队列钮禁用态域 9 行）、`test/unit/`（新增 1 + 重锚 6）、`docs/tasks/TASK-071-batchI-uiaudit.md`（本单）——恰任务授权清单零越界（`webview/main/**` 未触碰；协议域/hostActions/render 消息域零改动——#123 修向特择 aria-label 双承载正因 chatPanel 模板在写域外；无 git commit/tag/branch/stash；无平台写操作）。
- git status 亲证改动面 = 7 modified + 1 untracked（均授权域内）；变异备份/脚本全部在 /tmp（仓库外）。
- MANUAL 面（jsdom 无布局）：#124 真浏览器几何对位（offsetLeft 族）——自动兜底 = offsetHeight 实例 mock 承载布局值判据（#D-10 同口径退化面规避）+ 剥注释源锚三守卫调用计数；#123 AT 实读宣告顺序（环 meter 值随钮焦点宣告）——自动兜底 = 载体角色/属性静态断言（role=meter ∈ valuetext 支持角色）。
- 时间预算：90 分钟内一过完成（零断点零 resume）。
