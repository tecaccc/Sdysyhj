# 批 I 独立核验报告——6f3638c（#120 / #121 / #122 / #123 / #124，TASK-071）

## 0. 证据头（核验环境与口径）

- 核验人：独立核验 Agent（研发规范「测试 Agent·核验阶段」角色，fresh context；与研发/总调度会话零共享）。
- 核验对象：交付提交 `6f3638c`（`feat(ui): #120~#124——批 I UI 审计 P2 五连(TASK-071)`），基线 `6f3638c^`。
- 执行环境：主仓 `/data/workspace/Sdysyhj` 只读零写入（clone 来源 + 一次 `rev-parse` 只读查询，无任何写操作亲证）；执行于 `/tmp/sdysyhj-verify-r23/repo`（`git clone --no-hardlinks`）。`git checkout ready-for-verify-r23` 后 `git status --porcelain` 空（亲证）——注：`ready-for-verify-r23` 为 annotated tag（tag 对象 c64d92c → commit `6f3638c`，`git cat-file -t/-p` 亲证），HEAD 分离于 6f3638c，主仓同名 tag 同值（rev-parse 亲证 c64d92c）。依赖 `npm ci --prefer-offline --no-audit --no-fund` 一次成功（无 allow-scripts 外动作、无回退拷贝）。
- 权威规格：Issue #120~#124 正文均以无 token 公共 GET 亲取全文（`api.github.com/repos/tecaccc/Sdysyhj/issues/{120..124}`，4.3–4.4 KB JSON 五票落盘 `/tmp/sdysyhj-verify-r23/issues/`）。五票均 state=open、labels `type:feature` + `agent:in-progress`。TASK-071 仅作研发留痕只读参考——其行号/计数/变异面全部独立复核（见 §1–§4），零采信其自述。
- 纪律：研发自述、commit 报文、本简报计数一律当宣称——全部命令亲跑、锚点亲读（下文全量为实测记录）。平台写操作零次（五票 GET 之外无任何 GitHub 调用）。唯一正式产物 = 本报告。
- 基线指纹偶合注记：克隆态 `webview/main.ts` sha256 = `94566b0f2b37765cd51a05893ce566eab9079094afc7bf736399dbac4a955b5b`，与 TASK-071 §3 自报指纹一致——属偶合亲证，非采信依据。

---

## 1. 门禁亲复跑（宣称 69 文件 968 / 48 / tsc 0 / 双 bundle / audit 0——实测同值）

| 门禁 | 命令（亲跑） | 实测结果 | 与宣称对照 |
|---|---|---|---|
| typecheck | `npm run typecheck`（tsc --noEmit） | 0 错误（exit 0） | 同宣称 ✓ |
| build | `npm run build`（node esbuild.mjs） | exit 0，esbuild **66ms**（宣称 64ms——计时噪声级差异） | 同宣称 ✓ |
| unit | `npm run verify:unit` | **69 文件 / 968 用例全绿**（25.60s） | 同宣称 ✓ |
| integration | `npm run verify:integration` | **8 文件 / 48 用例全绿**（5.17s） | 同宣称 ✓ |
| 裸跑 | `npx vitest run`（无路径过滤） | **77 文件 / 1016 用例全绿**（= 69+8 / 968+48，无孤儿测试面） | 宣称未列裸跑值，实测自洽 ✓ |
| audit（口径一） | `npm audit` | found 0 vulnerabilities | 同宣称 ✓ |
| audit（口径二） | `npm audit --omit=dev` | found 0 vulnerabilities | 同宣称 ✓ |
| **基线算术核证** | `git checkout 6f3638c^ && npx vitest run test/unit` | **68 文件 / 947 用例全绿** → 68+1=69、947+21=968（+1 文件 +21 例 = uiaudit-batchI，算术逐值吻合） | 同 TASK-071 §4「批前基线 68/947」宣称 ✓ |

---

## 2. 逐 Issue 独立取证（全部锚点亲读源码，非转述）

### 2.1 #120（U-12）shell 变身「!」空命令态发送钮恒亮零派发 → 判据收窄（钮禁用）

| 验收锚 | 亲读证据（webview/main.ts，交付态行号） | 判定 |
|---|---|---|
| 判据声明 | `:861` `const shellCommandEmpty = shellModeActive() && inputEl.value.slice(1).trim().length === 0;`（#120 归因注记 856-860 在案） | ✓ 在位 |
| 判据接入 | `:869` `sendBtn.disabled = nothingToCompose || shellCommandEmpty;`（idle 分支内；running 分支 :863 停止恒态不受影响——`sendBtn.disabled = stopAbortInFlight` 原样） | ✓ 在位 |
| **派发判据同源单读** | `sendShellCommand` `:1044-1045`：`const command = inputEl.value.slice(1).trim(); if (command.length === 0) return;`——与 :861 判据**同表达式 `slice(1).trim()`**，字面同源成立（「可点态 ⇔ 实际派发」）；派发注记 :1041 在案 | ✓ 同源亲证 |
| chip 面不并入（A-⑦ 语义保持） | `:871` `asideBtn.disabled = nothingToCompose;`——搁置钮仍单读 chip 面判据，未被 shell 判据收窄波及 | ✓ |
| Issue 修向对照 | Issue #120 建议「空命令态钮禁用/aria 语义收窄」——交付采判据收窄（钮禁用）分支 ✓；#92 共源口径不宽（asideBtn 单读保持，webview-batchA-behavior ①-5 亲跑绿） | ✓ |
| 测试断言（亲读 :173-211） | 「!」/「!␣」→ disabled 断言；`!ls -la` → enabled + click 后 run_shell 恰 1 次派发（钮亮 ⇔ 实发）；「!」态 asideBtn enabled；streaming 态停止恒可用；非 shell 空输入仍 disabled（#92/#48 零回退） | ✓ 5 例断言面完整 |

### 2.2 #121（U-13）follow-up 队列「已投递」条目 4 操作钮恒全亮 → sent 态禁用 + 拒绝 toast

| 验收锚 | 亲读证据 | 判定 |
|---|---|---|
| toast 单源 | `:1114-1116` `QUEUED_SENT_TOAST` 常量（「已投递条目已进入 pi 队列，本地操作不再生效（等待消息流回声出列）」；↑/↓/× 三 handler 共用） | ✓（宣称 1114-1115，实际注释 1114-1115 + 常量 1116，±1 行无实质偏差） |
| 移序守卫 | `:1121-1124` `moveQueueEntry` sent 守卫 → toast + return | ✓ 精确命中 |
| 移除守卫 | `:1137-1140` `removeQueueEntry` sent 守卫 → toast + return（出列唯一通道 = 回声 dequeueByUserEcho 注记在案） | ✓ 精确命中 |
| 转 steer 守卫 | `:1152-1155` `sendQueuedAsSteer` sent 守卫 → 独立文案 toast（「已投递条目不可转 steer：pi 队列无单条撤销通道，重发会产生双份消息」——重发双份因果独立文案）+ return，幂等拒绝保持 | ✓ 精确命中 |
| **4 钮全禁** | `:1177` mkBtn 内 `btn.disabled = entry.sent;`——亲读 :1181-1184 四钮（↑/↓/转steer/×）**全部经 mkBtn 构造** → 四钮同禁单源 | ✓ |
| CSS 禁用态 | `styles.css:1588-1600`：`.queue-btn:disabled { cursor: default }`（:1590-1592）+ `.queue-btn:not(:disabled):hover`（:1594-1597）+ `.queue-btn.queue-remove:not(:disabled):hover`（:1599-1600）——hover 反馈停供；行级 `.queue-item-sent { opacity: 0.55 }` 既有（:1558，非本批新增，注记「钮面不叠加」成立） | ✓（宣称 :1589-1597，实际 1588-1600，±1 行无实质偏差） |
| Issue 修向对照 | Issue #121 建议「sent 态钮禁用 + toast 反馈」——交付双面（禁用 + toast）✓ | ✓ |

### 2.3 #122（U-14）aria-valuetext 挂 role=button（支持角色错位）→ 迁环本体

| 验收锚 | 亲读证据 | 判定 |
|---|---|---|
| 有值挂点 | `:1447` `usageRingEl.setAttribute("aria-valuetext", \`${formatContextUsage(totalTokens, contextWindow)} · ${remainingText}\`)`——全量描述（`45k / 200k (23%) · 剩 155k` 形）挂环本体 | ✓ 精确命中 |
| 空态撤除 | `:1431` `usageRingEl.removeAttribute("aria-valuetext")`（空数据态不杜撰值，与 valuenow 空态撤除 :1432 同载体） | ✓ 精确命中 |
| **钮上零残留** | `grep -n "aria-valuetext" webview/main.ts` 亲跑：仅 :1431（ring 撤除）/ :1447（ring 挂载）两可执行落点 + 4 处注释——**usageEl（role=button :131）零 valuetext 挂点** | ✓ 零残留亲证 |
| 载体合法性 | `usageRingEl` 构造 :142-147 `setAttribute("role", "meter")`——meter ∈ ARIA 1.2 aria-valuetext 支持角色（meter/progressbar/scrollbar/separator/slider/spinbutton），支持角色错位锄点；与 valuemin/max/now 族（:1441）同载体单 spelling | ✓ |
| 构造注记重锚 | `:121-126` #98 段注记补 #122 归因（button ∉ 支持角色 → 迁环） | ✓ |
| Issue 修向对照 | Issue #122 建议两分支「迁环本体（meter 支持）或并入按钮 accessible name」——交付采迁环本体 ✓ | ✓ |

### 2.4 #123（U-15）模型钮 thinking 次文本 aria-hidden → aria-label 双承载

| 验收锚 | 亲读证据 | 判定 |
|---|---|---|
| aria-label 双承载 | `:768-778`（refreshHeader；宣称 :768-779，±1 行）：`modelBtn.setAttribute("aria-label", thinkingLevel && thinkingLevel !== "off" ? \`当前模型：${model || "(未设置模型)"} · thinking ${thinkingLevel}\` : \`当前模型：${model || "(未设置模型)"}\`)`——模型名+thinking 双字段入 name；off/空 = 仅模型名（不杜撰 off 字面，与 :767 次文本空占位口径同构） | ✓ 在位 |
| **aria-hidden 域外注记** | `src/panel/chatPanel.ts:707` 亲读：`#model-selector-thinking` span `aria-hidden="true"` 为模板字面——chatPanel 模板在写域外（§2.6 src/ diff = 0 亲证），修向特择 aria-label 双承载（非去 hidden）事由成立 | ✓ 域外注记属实 |
| 文案词汇同源 | 「当前模型：… · thinking …」与 usageTitleText 模型行词汇同源（:771-772 注记自述；两处亲读词汇一致） | ✓ |
| Issue 修向对照 | Issue #123 建议两分支「去除 aria-hidden 或 aria-label 双承载」——交付采 aria-label 双承载（写域约束下唯一可及分支）✓ | ✓ |

### 2.5 #124（U-18）shell 覆盖层几何同步缺口 → 三路径追加 syncShellOverlay

| 验收锚 | 亲读证据 | 判定 |
|---|---|---|
| 字号热更路径 | `:88`（applyFontScaleConfig 内，`autoGrowInput()` :85 之后）`if (shellModeActive()) syncShellOverlay();` | ✓ 精确命中 |
| 拖拽调高路径 | `:957`（onInputResizeMove，`inputEl.style.height` 设置 :953 之后）同守卫式 | ✓ 精确命中 |
| 双击复位路径 | `:992`（dblclick，`autoGrowInput()` :990 之后）同守卫式——#117 拖拽族同缺口补齐 | ✓ 精确命中 |
| 守卫口径同源 | 三处守卫式 `if (shellModeActive()) syncShellOverlay()` 与键入路径 :390（refreshShellMode 内 `if (active) syncShellOverlay()`，active = shellModeActive()）同式；`syncShellOverlay()` 全仓调用面亲数 = 4（88/390/957/992——3 新增 + 1 既有键入路径） | ✓ |
| 非变身态零回灌 | 三守卫均在 shellModeActive() 门内（退出变身 innerHTML 已清场口径）——U-18 第 4 例亲跑绿 | ✓ |
| up 落定点不动 | onInputResizeEnd（:960-）零 sync 调用（仅持久化）——与研发「落定点仅持久化无几何变更」口径一致 | ✓ |
| Issue 修向对照 | Issue #124 建议「两路径追加 syncShellOverlay 调用」——交付三路径（含复位同族路径，超 Issue 两路径的正向补齐）✓ | ✓ |

### 2.6 协议纪律（写域零越界亲证）

```
git diff 6f3638c^..6f3638c -- src/          → 0 行（实测，SRC_DIFF_LINES=0）
git diff 6f3638c^..6f3638c --name-only      → 10 路径（实测）：
  docs/tasks/TASK-071-batchI-uiaudit.md     (+114)
  test/unit/uiaudit-batchI.test.ts          (+397 新增)
  test/unit/composer-batch-a.test.ts        (±27)
  test/unit/usage-ring.test.ts              (±12)
  test/unit/usage-row-rich.test.ts          (±13)
  test/unit/visual-color-weight.test.ts     (±2)
  test/unit/webview-batchA-behavior.test.ts (±2)
  test/unit/webview-split-guard.test.ts     (±13)
  webview/main.ts                           (+69/-9 净 +53)
  webview/styles/styles.css                 (+10/-4 净 +6)
```

与 TASK-071 §5 授权写域清单逐路径一致（`webview/main.ts` + `webview/styles/styles.css` + `test/unit/` 1 新 6 重锚 + 本单 docs）——**零越界**；`src/`（协议域/hostActions/render 消息域）零触碰；package.json/package-lock.json 零触碰（§5 P-08 依赖面佐证）。

---

## 3. 变异自证（C 阶段——/tmp 备份→变异→定向跑→还原，逐轮 sha256 断言核证）

备份基线 sha256（变异前，克隆态）：
`main.ts 94566b0f2b37765cd51a05893ce566eab9079094afc7bf736399dbac4a955b5b` / `styles.css 67d339e44a84ff93938c3cf96927895e46fa09c39e211efa7b8aceb026cda9eb`

驱动脚本 `/tmp/sdysyhj-verify-r23/mutate.py`：每轮「预还原→模式计数断言（锚文本唯一性）→变异→定向跑→还原→sha256 双文件断言」自动核证。基线定向跑 uiaudit-batchI 21/21 绿（起跑前提）。

| 变异 | 来源 | 形态（亲做） | 实测红面 | 判定 |
|---|---|---|---|---|
| **R1 MUT-U12** | 研发 6 红之一 | `sendBtn.disabled = nothingToCompose \|\| shellCommandEmpty;` → `nothingToCompose;` | 双面红：uiaudit-batchI「!」空命令态例 + webview-batchA-behavior ①-5 共源源锚（**2 failed / 37 passed**，双文件） | ✓ 红，双面与研发自述一致 |
| **R2 MUT-U13a** | 研发 6 红之一 | `btn.disabled = entry.sent;` → `false;` | uiaudit-batchI **2 failed**（sent 4 钮全禁例 + CSS 契约源锚例） | ✓ 红 |
| **R3 MUT-U14** | 研发 6 红之一 | valuetext 两挂点（:1431 撤除 / :1447 挂载）回 `usageEl` | uiaudit-batchI **1 failed**（「全量描述挂 .usage-ring + 按钮 null 锄点」——环 null + 钮非 null 双面合一例） | ✓ 红 |
| **R4 MUT-U18** | 研发 6 红之一 | 三守卫调用全灭（`if (shellModeActive()) syncShellOverlay();` ×3 全局替换为空） | uiaudit-batchI **4 failed**（字号热更 + 拖拽 + 双击复位三例 + 源锚计数例） | ✓ 红 |
| **R5 MUT-V1**（自创） | 本核验 | `btn.disabled = entry.sent;` → `!entry.sent;`（**禁用反转**——未投递钮被禁、已投递钮复活；研发 6 变异未含反向面） | uiaudit-batchI **3 failed**（sent 全禁例 + **未投递四钮零回退例** + CSS 契约例）——负向回退面独立被守卫 | ✓ 红 |
| **R6 MUT-V2**（自创） | 本核验 | **仅灭双击复位守卫**（:987-993 段 1/3 处，三守卫中单点残灭——研发 MUT-U18 为全灭，未测单点残灭面） | uiaudit-batchI **2 failed**（双击复位路径例 + 源锚计数例——**计数判据 =3 是精确锄**，非 ≥1 存在性检查） | ✓ 红，单点残灭即红 |
| **R7 MUT-U15** | 研发 6 红之一 | refreshHeader aria-label 双承载段（:773-778 setAttribute）整删 | uiaudit-batchI **3 failed**（U-15 三例全红：双字段 + off/空仅模型名 + 未设置占位） | ✓ 红 |
| **R8 MUT-U13b** | 研发 6 红之一 | 三 handler sent 守卫回静默 return（去 toast，`if (entry.sent) return;` 式 ×3） | uiaudit-batchI **3 failed**（程序化点转steer toast 例 + 程序化点 ↑/× toast 例 + 未投递零回退例——toast 反馈面独立于禁用面被守卫） | ✓ 红 |

变异纪律自证：8 轮全部「预还原→变异→定向跑→还原→sha256 双文件断言」；终态 `sha256sum -c` 双文件成功、`git status --porcelain` 0 行、全量 unit 复跑 **69/968 绿**——零仓库污染、零残余。

计数：研发 6 红复现 **6/6 全红**（≥3 达标）；自创 2/2 全红（≥1 达标，含 R5 反向面、R6 单点残灭面两独立演练）——变异自证 **8/8 红捕获**。

---

## 4. 对抗回归（D 阶段——定向复跑 + 重锚 6 文件 diff 亲读）

### 4.1 定向复跑（一次亲跑 8 文件 = 简报 7 项 + visual-color-weight 补齐）

`uiaudit-batchI / composer-batch-a / usage-ring / usage-row-rich / webview-batchA-behavior / webview-batch-c / webview-split-guard / visual-color-weight`

**实测：8 文件 / 149 用例全绿，0 FAIL**（webview-batch-c 为「未动面」对照项——#120/#124 消费面不波及其断言，亲跑绿证成立）。

### 4.2 重锚 6 文件 diff 亲读——判「精确重锚非放宽」

| 文件 | diff 亲读结论 |
|---|---|
| usage-ring | #122 载体迁移：`usageEl` valuetext 断言 → `ringEl`（描述文本判据逐字原样：`50k / 200k (25%)` / `剩 150k`）**+ 新增钮 null 锄**（`usageEl().valuetext → toBeNull()` ×2——「钮上复活即红」，R3 变异亲证锄有效）✓ 收紧非放宽 |
| usage-row-rich | 同构载体迁移 + **新增** `usageRing()` helper + 钮 null 锄点；文本判据 `45k / 200k (23%)` / `剩 155k` 逐字原样 ✓ 收紧 |
| composer-batch-a | ① A-③/#98 域：valuetext 断言迁环（`10k / 200k (5%)` / `剩 190k` / `50k / 200k (25%)` 判据原样）+ 钮 null 锄 ×3；② `resetComposerFixtures`（:150-170）：队列清场改 **session_reset 权威路径**（生产语义面：main.ts:2542-2550 `case "session_reset"` 亲读内含 `queuedMessages.length = 0`——#121 后 remove click 对 sent 条目失效，清队列唯一生产路径 = 会话切换 reset，**夹具演化必然非断言放宽**；remove 循环兜底保留）✓ |
| visual-color-weight | HOVER_FILL_SELECTORS `.queue-btn:hover` → `.queue-btn:not(:disabled):hover`（:71，字面随 CSS 演化同步；**16 落点数亲数不变**）✓ |
| webview-batchA-behavior | ①-5 共源源锚字面更新为新判据（`sendBtn.disabled = nothingToCompose \|\| shellCommandEmpty;`）+ **双标本体退役锄保持**（剥注释 exec 不匹配 `sendBtn\.disabled\s*=\s*empty\s*;` :221 原样）+ `asideBtn.disabled = nothingToCompose;` 断言保持（A-⑦ 单读面不宽）✓ |
| webview-split-guard | 行数 pin 2764 → **2817**、守恒式 3669 → **3722**——`wc -l` 实测三文件 2817 / 625 / 280，和 = 3722 与断言逐值一致；**阈值锄 `<3000` 原样**（2817 仍在阈值线下）；+53 合法演化归因块在测试内（:34-38）✓ |

**判定：6 文件重锚全部为「精确重锚」——描述文本/负向扫描/计数判据零删减，钮 null 锄为净新增（收紧），字面锚随源演化同步且语义不放宽；split-guard pin 与实测 wc -l 逐值吻合。**

---

## 5. P-08（依赖上移监测）

| 项 | 实测 |
|---|---|
| registry 最新版 | `npm view @earendil-works/pi-coding-agent version` → **1.11.0**（亲跑） |
| 在册 lock | `package-lock.json` → **1.8.0**（`node_modules/@earendil-works/pi-coding-agent` 锁定亲证） |
| 本批依赖面 | commit 触面零 package.json/package-lock.json（§2.6 name-only 亲证）——落差非本批引入 |
| audit | 双口径 0 / 0（§1） |

P-08 维持既有黄线口径（lock 1.8.0 / registry 1.11.0 落差 3 个 minor，与上轮报告同值），非本批引入、无安全面（audit 0）。

---

## 6. NFR 留痕（jsdom 不可见面列 MANUAL）

| NFR 项 | 留痕口径 |
|---|---|
| #124 真浏览器几何对位（offsetLeft 族实时收敛、收缩拖拽超界观感） | **MANUAL**（真机批）——jsdom 无布局引擎；自动兜底亲证 = offsetHeight 实例 mock 几何收敛断言（三路径例）+ 剥注释源锚三守卫计数 =3（R4/R6 变异双面亲证锄有效） |
| #123 AT 实读宣告顺序（模型钮 aria-label / 环 meter 值随钮焦点依序宣告） | **MANUAL**（真机 AT 批）——自动兜底 = aria-label 双字段字面断言（:768-778）+ 载体角色/属性静态断言（role=meter ∈ valuetext 支持角色） |
| #121 真浏览器 disabled 语义（disabled 钮原生不激活 + AT dimmed 宣告） | **MANUAL**——jsdom `.click()` 对 disabled 零派发、`dispatchEvent` 可穿透（守卫兜底面 R8 亲证）；生产浏览器 disabled 原生语义非 jsdom 可证面 |

---

## 7. 纪律自证 + 总结论

**纪律自证**：
- 主仓 `/data/workspace/Sdysyhj` 全程零写入（clone 只读来源 + 一次 rev-parse 只读查询）；执行/变异全在 `/tmp/sdysyhj-verify-r23/repo` 克隆内，8 轮变异逐轮 sha256 断言还原 + 终态 `sha256sum -c` 成功 + `git status --porcelain` 0 行 + 全量复绿 69/968。
- 平台写操作零次（Issue 五票 = 无 token 公共只读 GET；无任何 POST/PATCH/评论/打标）。
- 研发自述零采信：门禁/基线算术/五 Issue 锚点/变异 8 轮/重锚 6 文件/P-08 全部亲跑亲读（§1–§5 全量为实测记录）；TASK-071 仅作留痕对照且其全部关键宣称（锚点行号、计数、六红、门禁值、指纹）均经独立复核成立。
- 唯一正式产物 = 本报告 `/tmp/sdysyhj-verify-r23/report-batchI.md`。

**总结论：PASS**

五 Issue 验收口径逐条对上（#120 判据-派发同源 / #121 四钮禁用+三守卫+toast 单源+CSS / #122 迁环+空态撤除+钮零残留 / #123 aria-label 双承载+域外注记属实 / #124 三路径守卫同源）；协议纪律亲证（src/ 零触碰、10 路径恰授权写域）；门禁宣称同值（tsc 0 / build 绿 / 69 文件 968 / 8 文件 48 / 裸跑 77/1016 自洽 / audit 0×2 / 基线 68/947 算术吻合）；变异 8/8 全红（研发 6 红复现 6/6 + 自创 2/2 含反向面与单点残灭面）；对抗回归 8 文件 149 例全绿 + 重锚 6 文件亲读判「精确重锚非放宽」（split-guard pin 与实测逐值一致）；P-08 黄线维持非本批引入。无 FAIL 项、无阻塞残留——唯一开放面 = §6 三项真机/AT 观感 MANUAL（自动兜底锄均已变异亲证有效）。

行号偏差注记（无实质影响，如实留痕）：TASK-071 §1 表中 #121 toast 单源（宣称 1114-1115 / 实际 1114-1116）、#123（宣称 768-779 / 实际 768-778）、CSS 禁用态（宣称 1589-1597 / 实际 1588-1600）存在 ±1 行级偏移；#120/#122/#124 全部锚点与主要锚精确命中。
