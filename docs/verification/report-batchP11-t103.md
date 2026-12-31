# 独立核验报告 ｜ 2725d75（#204/#205/#206 作曲域三连，TASK-103）｜ 批 P11 r49（fresh context）

> **核验角色**：独立核验 Agent（fresh context——与研发/总调度零共享上下文）。**核验对象**：交付提交 `2725d75`（tag `ready-for-verify-r49`，annotated 双证亲证——主仓+克隆 `git cat-file tag` 同指 `2725d75a242330ced11e1cde4c4a940270112ba9`，type=commit）；基线 = `619d524`（2725d75^，`git log` 亲证父提交）。**规格权威** = Issue #204/#205/#206 正文（匿名 REST 逐张亲取，HTTP 均成功，state=open——#204 悬浮卡化七方案四验收 / #205 气泡同源视觉五方案五验收 / #206 盘形态四方案五验收，全文亲读）；任务单 `docs/tasks/TASK-103-batchP11-composer.md` 仅作待核验声明清单（不采信）。
> **执行环境**：`/tmp/sdysyhj-verify-r49/repo`（`git clone --no-hardlinks` 主仓 → `git checkout ready-for-verify-r49`，HEAD=2725d75 亲证）+ `npm ci --prefer-offline --no-audit --no-fund` rc=0（首跑成功零重试，added 197 packages；allow-scripts 2 包 warn 非错）。全部测试/变异在克隆内执行；主仓 `/data/workspace/Sdysyhj` 全程只读（唯一产物 = 本报告；现时 `git status --short` = 仅 ` M .gitignore` 预存态，与本交付无关——diff 零卷入亲证见 §B）；未读 `.env`；禁 CPU 压力 worker；禁 MCP；未用 git stash（变异 = /tmp 备份 → 变异 → `npm run build` 重生成 → 定向跑 → 还原，sha256 前后核证「成功」×4 向）。

---

## 总结论：**PASS（无保留放行）**

**判据**：Issue #204 布局锚定七方案逐项代码事实亲读成立（absolute 居中 + `--sd-chat-max` 900px 三列单源 + ResizeObserver 单源让位/进度行同函数 + 不透明地面壳关子开 + 跳底钮 calc(100%+10px)+40px 阈值 + 入场 token 化 no-preference 包裹 + **ICB 锚定论证独立复核成立**——positioned 祖先链逐级亲证为零）+ Issue #205 五方案成立（无边框透明槽/--sd-card-surface color-mix 派生数学与语义亲算/14px 新档/柔影/柔焦环/工具条入卡 DOM 序/顶帽连体/命中条 6px+拖拽 JS 零触碰）+ Issue #206 五方案成立（24px 派生零漂移/反转盘/幽灵态/红盘原位零布局位声明逐条亲读/白点呼吸 1↔0.4·1.6s/退役锄全仓 grep 零功能命中）；五门禁净态全绿（tsc 0 / build ✅ 4346 行含守恒与新鲜度 / unit **122 文件 1674 例** / integration **48 例 ×2 轮全绿**[预登记 flake 签名本轮零出现，无需定性] / audit 0）；写域对账 = 37 文件（**32 M + 5 A**——A = composerLayout.ts + 三新测试簿 + 任务单）与任务单写域吻合（两处落点偏差均留痕在案，见尾注）；越域零容忍亲证 = `git diff 619d524..2725d75 -- src/ webview/render/ webview/styles/headerMenus.css` = **0 行**、`.gitignore` 零卷入；styles 守恒 = 11 模块拼接 sha256 **逐字节同一**（`7f16c321…`）+ split-guard **7/7 绿** + pin 重锚归因在案 + messages.css **797 ≤ 800** 亲数 + main.ts **2927 亲数净 −59**（numstat +24/−83）+ composerLayout.ts **206 行不入守恒算式**（#202 先例口径注记在案）；**红先义务获时光复现亲证**（基线 619d524 检出 + 三新簿拷入盲跑 = **33 红/10 绿**——composer-float 11 红与自述「11×FAIL 留痕」**逐字吻合**；达「时光复现亲证」级，超「自述+变异等效佐证」定性线）；**变异自证四向全咬合**（研发三向红 3/1/1 逐例精确复现 + 自创不透明地面摘除向红×1）。**本核验未发现实现缺陷**；文字级观察项 10 项如实登记（见尾注），均不影响结论。

---

## §A 门禁净态（全部亲跑，克隆 2725d75 检出态）

| 门禁 | 命令 | 亲跑结果 | 研发自述 | 一致性 |
|---|---|---|---|---|
| typecheck | `tsc --noEmit`（= package.json `typecheck` 脚本口径亲证） | ✅ tsc 零输出 0 错（rc=0） | 0 错 | ✅ |
| build | `npm run build` | ✅ esbuild 完成 rc=0（media/main.css 93.6kb 等）；styles.css 重生成 **4346 行**；**构建后 `git status --porcelain` = 空**（重生成产物与提交版逐字节一致——新鲜度独立初证，sha256 `7f16c321…` 见 §F） | ✔（4346 行） | ✅ |
| unit | `npx vitest run test/unit` | ✅ **122 文件 / 1674 例全绿**（54.96s；= 基线 119 文件 1631 例[批 P10 亲证口径] + 新簿 3 文件 43 例——增量恰 43 = 14+14+15 逐一亲数） | 122 文件 1674 例 | ✅ |
| integration | `npx vitest run test/integration` | ✅ **48 例 ×2 轮全绿**（8 文件；轮 1、轮 2 均 rc=0——预登记 flake 签名[ui-golden-dom golden-timing-interleave「外部修改横幅 toast waitFor 超时」]本轮零出现，无需四判据定性，如实留痕） | 48 例全绿（研发轮亦未触发 flake） | ✅ |
| audit | `npm audit --no-fund` | ✅ found 0 vulnerabilities（rc=0） | 同 | ✅ |

## §B diff 写域对账（`git diff 619d524..2725d75 --stat`：37 文件，2132+/406−）

实际改动（name-status 亲证）：**A×5** = `webview/main/composerLayout.ts`（**206 行亲数**——新功能域模块）/ `test/unit/composer-float-batchP11.test.ts`（274 行 14 例）/ `test/unit/composer-card-batchP11.test.ts`（290 行 14 例）/ `test/unit/send-disc-batchP11.test.ts`（319 行 15 例）/ `docs/tasks/TASK-103-batchP11-composer.md`（130 行）；**M×32** = 样式五件（tokens +18 净+18 / composer.css 大改 / composerInteractions / messages **+3/−1 净+2：795→797** / styles.css **+316/−63 净+253：4093→4346 生成物**）+ TS 四件（main.ts **+24/−83 净−59** / composerQueueDraft +16 净 / usageMeter / runElapsed 注释-挂点改锚）+ 测试 23 件（改锚家族，§G）。

与任务单 §0 写域对照：**吻合无越域**（任务单写域声明中 `inputFace.css` 实际零触碰——卡面语系落 composer.css，落点定夺留痕在案，见尾注④；实际写域 ⊆ 声明写域，非越域）。**越域零容忍亲证**：`git diff 619d524..2725d75 -- src/ webview/render/ webview/styles/headerMenus.css` = **0 行**；`.gitignore` 不在 diff 文件清单（零卷入亲证）；`demo/` 零触碰。**注**：派发令「33 M + 4 A」计数与实际 **32 M + 5 A** 不符（派发令自身枚举即列 5 条路径——计数笔误，文件集本身逐一吻合；总 37 文件一致，交付面无问题，如实登记尾注②）。

## §C #204 布局锚定逐项对表（file:line 亲读）

| 项 | 代码事实（file:line） | 核验结论 |
|---|---|---|
| absolute 居中形态 | composer.css:16-33 `#input-area`：`position: absolute; bottom: 0; left: 50%` + :28 `transform: translate(-50%, 12px) scale(0.985)`（入场初态）+ :41-45 `#input-area.entered` `transform: translate(-50%, 0) scale(1)`（终态同源承载居中平移）——sticky 全宽 footer 退役（layout-chain-guard 重锚断言含 `not.toMatch(/position:\s*sticky/)` 回退锄） | ✅ |
| 宽度单源 | composer.css:20 `width: calc(min(100%, var(--sd-chat-max)) - 24px)`；tokens.css:214 `--sd-chat-max: 900px`（新 token 入册带批 P11 归因注记）；messages.css:10 `.content-col { max-width: var(--sd-chat-max) }`（**960px 字面 → var 引用单源化亲证**——diff 亲读） | ✅ |
| 三列同源 | 消费点亲证：消息列 `#messages-col`、头部 `#header-col`、输入 `#input-col` 三者 markup 均挂 `class="content-col"`（src/panel/chatPanel.ts:1465/1490/1495 亲读——同一 CSS 规则单源）+ 输入卡 composer.css:20 同 token——四消费面同源 ✓ | ✅ |
| ResizeObserver 单源让位 | composerLayout.ts:137-141 `syncComposerClearance` 单函数双消费：`messagesEl.style.paddingBottom = h+8`（让位）+ `progressRowEl.style.bottom = h+14`（进度行）——**让位与进度行 bottom 同源同函数亲证**；:143-145 RO observe(inputAreaEl)；:146 window resize 兜底；:147 boot 直调（**jsdom 兜底通道在位**——MUT-② 摘除即红佐证）；composer.css:156-158 `#messages` transition padding-bottom（no-preference 正向包裹，时长 = `--sd-motion-card-settle` tokens.css:221 260ms） | ✅ |
| 不透明地面+壳关子开 | composer.css:34 `background: var(--sd-bg)`（聊天背景实色——悬浮不透底）+ :36 `border-radius: var(--sd-radius-card) …0 0`（上沿圆角地面形态）+ :37 `pointer-events: none`（壳关）+ :47-49 `#input-area > * { pointer-events: auto }`（子开）——形态逐行亲读 ✓ | ✅ |
| 跳底钮 | composer.css:105-110 `.scroll-bottom-wrap { position: absolute; bottom: calc(100% + 10px) }`（卡为定位上下文——#input-area 自身 absolute）+ `.scroll-bottom-btn` opacity/translateY 过渡（:112-121/:123-129）；composerLayout.ts:122 `SCROLL_BOTTOM_THRESHOLD_PX = 40`（40px 阈值亲证）+ :128-131 滚离底显形 + :131 点击 `scrollMessagesToBottom()` | ✅ |
| 进度行 | composer.css:55-70 `.composer-progress-row`（absolute left/right 0、bottom 由 JS 同源写）+ spinner `.sd-spin` 复用（messages.css 键名单源）+ 目标胶囊右对齐（`margin-left: auto`）；composerLayout.ts:84-99 结构创建 + `updateComposerRunVisuals`（hidden 随运行态、目标胶囊 = 当前模型）+ main.ts:984 setRunState 单源调用 | ✅ |
| 入场动画 | tokens.css:221 `--sd-motion-card-settle: 260ms`（~0.26s）+ tokens.css:159 `--sd-ease-out: cubic-bezier(0.22, 1, 0.36, 1)`（**与 Issue 正字面曲线族吻合亲证**）；composer.css:35-39 入场过渡在 `@media (prefers-reduced-motion: no-preference)` **正向包裹内**；composerLayout.ts:180-183 双 rAF 挂 `.entered`（rAF 缺席 setTimeout 兜底）；body.sd-motion-off 全熄承接（composer.css:394-397 既有规则） | ✅ |
| **ICB 锚定论证独立复核** | #input-area 祖先链 = `#chat-main`（headerMenus.css:32-56——flex/min-width/min-height/display/flex-direction **零 position·transform·filter·perspective·contain·will-change，程序化扫描亲证**）< `#app-shell`（headerMenus.css:10-28——flex/100vh/overflow-y auto/scrollbar-gutter/overflow-x **零定位/变换属性**；**唯一滚动容器 + 唯一 100vh 面**）< `body`（tokens.css:309-336 **零定位/变换**）< `html`（全模块零规则）。`#header` position:sticky（messages.css:51 域）为**兄弟节点非祖先**（chatPanel.ts:1457-1494 结构亲读）。→ **positioned 祖先链为零成立，absolute containing block = ICB ≡ 视口底**——研发论证独立复核**成立**（未证伪） | ✅ |
| #115/#103 等价性三断言 | ①恒可见 = absolute 视口底恒锚（layout-chain-guard 重锚断言「长会话输入框恒可达——恒锚视口底」在位）；②两列恒宽 = `.content-col` 单源（composer-float 断言 `max-width: var(--sd-chat-max)` + `not.toMatch(/960px/)` 在位）；③滚动条全高 = `#app-shell` overflow-y:auto 原值在位（headerMenus.css:14 亲读 + layout-chain-guard「唯一滚动容器」断言）——三断言全部对应在位测试锚 | ✅ |

## §D #205 输入卡视觉语系逐项对表

| 项 | 代码事实（file:line） | 核验结论 |
|---|---|---|
| 无边框+透明槽 | composer.css:181 `border: 1px solid transparent`（无边框观感 + 盒尺寸稳定——focus/drag 零布局位移口径注记在案）；`--sd-input-surface`/border 旧口径退役 | ✅ |
| --sd-card-surface 派生 | tokens.css:219 `--sd-card-surface: color-mix(in srgb, var(--sd-user-tint) 60%, var(--sd-bg))`；`--sd-user-tint` = `color-mix(in srgb, var(--sd-accent) 6%, var(--sd-bg))`（tokens.css:129）——**数学亲算**：card-surface = accent 60%×6%=3.6% + bg（60%×94%+40%）=96.4% ≡ accent 3.6%/bg 96.4% 混合——**user-tint 同族（accent 淡彩族）、bg 占比更高故略抬升**，与 Issue「同族派生、略抬升」语义吻合 ✓ | ✅ |
| 圆角/柔影/柔焦环 | tokens.css:218 `--sd-radius-card: 14px`（#205 方案 1 字面）+ tokens.css:220 `--sd-card-shadow: 0 4px 18px rgba(0, 0, 0, 0.32)`（字面）；composer.css:180 `border-radius: var(--sd-radius-card)` + :182 `box-shadow: var(--sd-card-shadow)`；:191-196 `:focus-within` `border-color: transparent` + `box-shadow: var(--sd-focus-ring), var(--sd-card-shadow)`（**柔焦环与卡影同帧复合**——环 tokens.css:142 = 0 0 0 3px fg 18% 透明柔环，#187「主要是阴影表述」口径延续，环随 14px 卡面） | ✅ |
| 工具条入卡 DOM 序 | composerLayout.ts:54-67：`.composer-toolbar`（id=input-toolbar、类名避撞 #48 退役哨兵）`appendChild` 至 `inputShellEl`——inputShell 子序 = cmd-menu → textarea → **toolbar（textarea 之后末位）** ✓；右动作组 `.composer-toolbar-actions`（:62-63）内 send-mode→aside→send（:66 `insertBefore(asideBtn, sendBtnEl)`）；:68 `legacyRow.remove()`（独立行退役）；composer-card-batchP11:132-155 DOM 序结构断言在位（`#input-shell #send-mode/#btn-send` 非 null + textarea 位置序） | ✅ |
| #input-bottom 退役锄 | **webview 可执行源（去注释）grep 零命中亲证**（webview/*.ts + webview/main/*.ts 逐文件——composer-card:157-190 测试同口径在位 + 我独立 grep 佐证）；CSS 可执行规则域零命中；**DOM 运行时零存在**（测试 `getElementById("input-bottom")` null 断言）。**注**：src/panel/chatPanel.ts:1500 宿主模板字面残留（`<div class="input-bottom" id="input-bottom">`）——src/ 本批禁改，运行时由装载期手术中和；任务单 §6 ⑥ 已留痕披露「全仓 grep 零命 中」字面不可达——诚实处置，如实登记尾注③ | ✅（口径 = webview 域+DOM 面；宿主模板字面为已披露残差） |
| 胶囊全圆/高档/nowrap/ellipsis | composer.css:548 `.model-selector` `border-radius: 999px` + :550 `height: var(--sd-ctl-h-sm)`（tokens.css:241 = round(13×1.85)=**24px 亲算零漂移**——22–24px 档上沿）+ :549 `padding: 0 10px` compact + `max-width: 60%`；:533-537 `#model-selector-name` overflow hidden/ellipsis/nowrap/min-width 0；:517 `.composer-toolbar` `flex-wrap: nowrap`（窄面板防溢出——#205 验收 3）；:627 `.steer-chip` 999px 同口径 | ✅ |
| 顶帽连体 | composerInteractions.css:380-389 `.composer-cap`：`background: var(--sd-card-surface)`（同表面）+ `border-radius: var(--sd-radius-code) …0 0`（上半圆 10px——tokens.css:79 值档复用零新增 token）+ `margin-bottom: -1px`（负 margin 焊接卡顶）+ `max-height: min(150px, 25vh)` + `overflow-y: auto`（上限内滚）；composerQueueDraft.ts:337-352 queue/draft 两行迁入 cap + `syncComposerCapHidden`（**双行同隐 = 整帽 hidden 单源**，renderQueueRow/renderDraftRow 四收敛点同步调用 :198/:207/:315/:324 亲读） | ✅ |
| 命中条 6px + 拖拽 JS 零触碰 | composer.css:246-252 `.input-resizer { height: 6px }`（8px→6px）+ :254-266 hover 抓手药丸（宽 var(--sd-ctl-h-sm)/3px 厚/999px 中央浮显）；**main.ts diff 中 resize/drag/pointer 相关 +/- 行 = 0 亲证**（grep -icE 计数 0——#117/#118 拖拽逻辑与双击复位语义零触碰） | ✅ |

## §E #206 发送盘逐项对表

| 项 | 代码事实（file:line） | 核验结论 |
|---|---|---|
| 24px 派生 | composer.css:298-299 `width/height: var(--sd-ctl-h-sm)`（tokens.css:241 = round(calc(13px × 1.85), 1px) = **24.05 → 24px 亲算**——零漂移）；:300 `border-radius: 50%`（盘圆——#186 值域随 #206 翻案扩容，control-shape 白名单同批改锚）；:306-307 `background: var(--sd-fg); color: var(--sd-bg)`（**单色反转盘**） | ✅ |
| 图标 12px | main.ts:229-231 `sendStopIcon?.setAttribute("width"/"height", "12")`（#77 既有手术覆写保持——模板 15px 覆写 12px） | ✅ |
| 幽灵态+阶梯 | composer.css:317-321 `:disabled` `background: transparent; color: var(--sd-fg-muted)`（幽灵态）；:310-315 hover `color-mix(in srgb, var(--sd-fg) 88%, var(--sd-bg))` / active 78%（**反转盘面 fg↔bg mix 阶梯**——#68 同档语义；透明 fill 在实底盘面不可见故 mix 承接，注记在案） | ✅ |
| 运行态红盘配色链 | composer.css:339-342 `#btn-send.running` `background: color-mix(in srgb, var(--sd-error) 86%, var(--sd-bg))`（**--sd-error 派生底**）+ `color: var(--sd-error-on)`（tokens.css:217 `#ffffff`——error 族「on」对比色新 token）；:344-351 hover 96%/active 全 error 阶梯 + `:disabled { opacity: 0.45 }`（在途压暗 A-⑤ 保持） | ✅ |
| **原位红盘位置零移动** | **规则面逐条亲读**：`#btn-send.running`（composer.css:339-342）= 仅 background/color；`:hover/:active`（:344-350）= 仅 background；`:disabled`（:352-354）= 仅 opacity——**四条规则零 top/left/bottom/right/width/height/margin/padding/position/inset/transform 声明**（transform 形变动画实际为零——基态 `#btn-send` 亦零 transition/transform 亲读）；**类面断言在位**：send-disc-batchP11:198-216（四选择器 not.toMatch 布局位属性清单）+ :218-243 四态结构快照恒等（idle/输入/运行/运行中打字——DOM 子树·类名·tagName 恒等，`.running` 唯一变量）+ 行内样式零断言；jsdom 无布局引擎（#D-10 注记如实——矩形像素面为 Demo/Playwright 已验口径，本仓规则面+结构面等效断言） | ✅ |
| title/aria 双态联动 | main.ts:1012-1019：running → `aria-label`/`title` = 「停止」（在途 =「正在停止…」）；idle → 「发送」——**双属性双态联动亲读**；:1350-1351 点击停止在途态即时联动；`classList.toggle("running", running)`（:1012 双态单源——盘色/图标/呼吸随类切换） | ✅ |
| 白点呼吸灯 | composer.css:376-380：`@media (prefers-reduced-motion: no-preference)` **正向包裹**内 `#btn-send.running:not(:disabled) .btn-send-icon-stop { animation: btn-send-dot-breathe var(--sd-motion-breathe-cycle) ease-in-out infinite }`（tokens.css:184 = **1.6s**——#159 同族）；:382-389 `@keyframes btn-send-dot-breathe`：0%/100% `opacity: 1`、50% `opacity: 0.4`（**Issue 字面 1↔0.4 吻合**）——**红盘零缩放零辉光亲读**（keyframes 域仅 opacity，无 transform/scale/box-shadow；测试负向断言 `not.toMatch(/transform|scale|box-shadow/)` 在位）；disabled 停止呼吸（「正在停止…」静止反馈）；body.sd-motion-off 全熄承接 | ✅ |
| btn-stop-pulse + --stop-gutter 退役锄 | 全仓 grep（src/webview/test）：**零功能命中**——余命中全为退役注记注释或负向断言（`not.toContain("@keyframes btn-stop-pulse")` ×3 文件、`not.toContain("stop-gutter")`）；composerInteractions.css @keyframes btn-stop-pulse 实体已删（grep @keyframes 全清单亲证仅存 btn-send-dot-breathe/sd-msg-enter/sd-spin/sd-cursor-blink/stream-pulse） | ✅ |

## §F 模块拆出与守卫

- **composerLayout.ts = 206 行亲数**（`wc -l`）✓；**不入守恒算式**：webview-split-guard.test.ts:70 `EXPECTED_SPLIT_TOTAL_LINES = 5859`（5902 → 5859：main.ts −59 + composerQueueDraft +16[370→386]——**composerLayout 206 行不入算式**注记在案：「新功能域非纯搬迁[sessionView #202 先例口径，定夺留痕任务单 §0]」——先例口径核 ✓ 与 #202/#128/#201/providerIconView 族处置一致）。
- **main.ts = 2927 行亲数** ✓（split-guard `MAIN_TS_LINES = 2927` pin；numstat **+24/−83 净 −59** ✓——「净增量 ≤0」红线达成，出账/入账归因注记逐条在案 pin 行内）。
- **split-guard 7/7 绿**（亲跑 rc=0）+ **layout-chain-guard 7/7 绿**（tag 自述「守卫 14/14」= 7+7 吻合亲证）+ 守恒 pin 重锚归因：MAIN_TS/composerQueueDraft/EXPECTED_TOTAL/composerInteractions.css 565 四 pin 均带【批 P11 重锚（TASK-103…）】注记 ✓。
- **messages.css = 797 行亲数** ≤ 800 红线 ✓（tokens 332 / composer.css 661 / composerInteractions 565 / styles.css 4346 同步亲数）。
- **usageMeter 挂点改锚**：usageMeter.ts:90 `document.getElementById("input-toolbar")!.appendChild(usageCardEl)`（原 #input-bottom → #input-toolbar）+ **装载序约束亲读**：main.ts:68-80 composerLayout import（含约束注记「本 import 须在 usageMeter 之前——本模块手术先行建位」）先于 main.ts:93 usageMeter import ✓（手术建位 → 挂载时序成立）。
- **styles 守恒独立亲证**：按 esbuild.mjs `STYLE_MODULES`（11 模块序）拼接 → 与提交版 styles.css **逐字节同一**（python 拼接比较 == True；sha256 concat = file = `7f16c3214c414ca8…` 双侧同值）+ 构建后 git status 空（新鲜度）✓。

## §G 翻案重锚 61 断言语义核（23 既有测试文件，抽样 10 文件逐 diff 亲读——超 ≥6 要求）

抽样：input-area（105 行改动最大）/ send-rearrange / merge-send-stop / usage-row-rich / control-shape-unify-batchP1 / design-tokens / run-elapsed-batchP6 / layout-chain-guard / motion-batchM4 / input-resize（另 webview-split-guard pins 已 §F 亲读）。

**定性**：断言语义变化**全部限于翻案口径更新**——①sticky→absolute 断言（layout-chain-guard：「#input-area sticky 底锚」→「悬浮卡底锚 absolute + left:50% + **sticky 回退锄**`not.toMatch(/position:\s*sticky/)`」——实为加强）；②独立行→入卡 DOM 序（input-area/send-rearrange/usage-row-rich/run-elapsed：`#input-bottom` 锚 → `#input-toolbar`/`.composer-toolbar-actions` 锚、`#input-shell #btn-send` null→not null 翻案）；③盘形态值更新（input-area/send-rearrange/merge-send-stop：`--sd-radius-sm`→`50%`、透明底→`background: var(--sd-fg)` 反转、hover/pressed fill→color-mix 阶梯、`btn-stop-pulse` svg→`btn-send-dot-breathe .btn-send-icon-stop` + **旧键名 not.toContain 负向锄**）；④胶囊全圆回潮值域（control-shape-unify：999px 白名单扩容 0→5 带注记）；⑤槽位源锚随域体迁移（motion-batchM4：`switchPendingEl` 源锚 main.ts→composerLayout.ts——调用面不变）；⑥字面值随实现（input-resize 8px→6px、design-tokens 投影家族 6→7 带归因注记）。**每处改锚带【批 P11/#204|#205|#206 重锚（翻案…）】注记；未发现无关语义变更、未发现无替代的断言删除**（抽查面内负向哨兵均为新增加强——sticky 回退锄/btn-stop-pulse 零残留锄/旧键名 not.toContain）；「改锚吞锄」未发生（抽查面）。

## §H 变异自证（P-10——全部克隆内：/tmp/sdysyhj-verify-r49/mut-backup 备份+sha256 清单 → 变异 → `npm run build` 重生成 → 定向跑 → `cp` 还原 + build + `sha256sum -c` 核证）

基线定向：三新簿 43/43 绿（还原态终局复跑）；备份 sha256 = composer.css `a733d304…` / composerLayout.ts `16b83350…`（全轮共指同一原件，还原核证全「成功」）。

| # | 变异形态 | 定向跑结果 | 复现研发自述 |
|---|---|---|---|
| MUT-① | absolute 回退 sticky（composer.css `#input-area` 规则域 `position: absolute`→`sticky`，python 规则块精准替换） | **红×3**：composer-float「absolute 底锚 + left:50%…（sticky 退役锄——回退即红）」+ layout-chain-guard 两例（重锚 sticky 回退锄/头部输入区双锚例同咬——§G ③ 加强锄独立咬合） | ✅ 自述红×1（其定向面 = 新簿单文件；我含 guard 全域为超集，其 1 红为我 3 红子集，逐例对位吻合——面宽差如实登记尾注⑧） |
| MUT-② | boot 让位直调摘除（composerLayout.ts 删 `syncComposerClearance();` boot 行） | **红×1**：「boot 即写入 padding-bottom（jsdom 无 RO → 兜底直调同函数）」 | ✅ 红×1（逐例对位——「padding 动态断言红（1 fail）」） |
| MUT-③ | 工具条回迁卡外（composerLayout.ts `inputShellEl.appendChild(toolbarEl)`→`inputColEl.appendChild(toolbarEl)`——工具条脱离卡面） | **红×1**：「DOM 序：#input-toolbar 位于 .input-shell 内、textarea 之后」 | ✅ 红×1（逐例对位——「工具条回迁独立行 → DOM 序断言红（1 fail）」） |
| MUT-④（**自创**） | **不透明地面摘除**（composer.css `#input-area` `background: var(--sd-bg)`→`transparent`——悬浮透底回退向） | **红×1**：「不透明地面 + 壳关子开（pointer-events 双层）」（§C 地面断言独立咬合） | 自创（建议向「不透明地面摘除[背景透明——地面断言应红]」采纳并咬合） |

还原核证：每向变异后 `cp` 备份还原 + `npm run build` 重生成 + `sha256sum -c` = 两文件全「成功」（a733d304…/16b83350… 前后同值）；终局三簿定向 = **43/43 全绿** + `git status --porcelain` = 空 + styles.css sha256 = `7f16c321…`（提交态一致）。（过程注记：我方一次还原命令曾短暂落 stray 副本文件 `webview/styles/composerLayout.ts`——即时删除，终态干净；仅克隆内、零主仓影响。）

## §I 红先证据核验（时光复现亲证）

**方法**：克隆内 `git checkout 619d524`（基线检出——HEAD 亲证）→ 三新簿自 /tmp 拷入（tracked 随检出移除，拷回即实现前盲测态）→ `npx vitest run` 三簿 → 删除拷入件 → `git checkout ready-for-verify-r49`（HEAD=2725d75 复证，status 干净）。

**结果**：**恰 33 红 / 10 绿**（43 例）——分簿：composer-float **11 红/3 绿**（**与任务单 §6 自述「14 断言先行跑红（11×FAIL 留痕）」逐字吻合** ✓）；composer-card **14 红/0 绿**（自述「顶帽四断言跑红」为其时点红面——#204 已实现后 #205 红先态；全基线盲跑为其**超集**[卡面/DOM 序/胶囊/窄面板全域红]，一致性方向自洽）；send-disc **8 红/15 中**（自述「红态 = #186 旧口径家族全域红——**61 断言跨 23 文件即实现前红面**」——红面主体在重锚家族；新簿 7 绿 = #77 行为回归面[idle 语义/abort 点击/四态结构/退役负锚]基线即绿的**预期保持项**，与其口径自洽）。

**定性**：单提交交付形态历史时序不可独立取证，但本复现达「**基线检出 + 新测试文件时光复现**」级（33 红超定性线；核心簿 float 11 红与自述留痕逐字命中）——**强于「自述+变异等效佐证」线**（与 r47/r48 先例口径同构）；时序本身仍留待定性（尾注⑦）。

## §J 交付物完备性（过）

- **FR 追溯（Issue 验收 → 测试断言映射亲读）**：#204 验收 1（布局断言 absolute/宽度单源/让位动态）→ float ①②两 describe ✓；验收 2（功能等价恒可见/滚动条全高/窄面板）→ float ②③ ✓；验收 3（reduce 静止 + jsdom 改锚）→ float ③ + 23 文件改锚 ✓；验收 4（#117/#118 拖拽兼容）→ float ④ + input-resize 家族 ✓；#205 验收 1~5（视觉断言/DOM 序+退役锄/窄面板/顶帽/#94 回归）→ card ①~⑤ 逐条 ✓；#206 验收 1~5（盘几何配色/双态联动/位置零移动/呼吸断言/Enter 排队）→ disc ①~⑤ + 退役面 ✓——三簿 describe/it 结构与验收条目 1:1 映射亲读成立。
- **门禁表与亲跑一致**：任务单 §6 自述（tsc 0 / build 4346 行 / 122 文件 1674 例 / 48 例 flake 未触发）与我独立亲跑**全数一致**（§A）。
- **tag 双证**：主仓 + 克隆 `git cat-file tag ready-for-verify-r49` 同 = **annotated**（tagger 总调度 Agent，1798722858 +0800）→ **object `2725d75a242330ced11e1cde4c4a940270112ba9` / type commit** ✓；tag 消息自述（1674/48/tsc 0/build/守卫 14/14[=7+7 亲证]/main.ts 2927 净 59/变异三向红/红先 43 例/messages 797≤800/翻案 61 断言面交）**与我复跑/亲数全数吻合** ✓。

---

## 尾注（发现/偏差/待定性——如实全列）

**发现汇总**：**无实现缺陷发现**（未发现验收标准域或真实用户路径缺陷；#204/#205/#206 三连规格面逐项代码事实成立 + 四向变异咬合 + 守恒/守卫/红线全过）。

**观察项/偏差（非缺陷，如实登记）**：
1. **主仓 `.gitignore` 预存 ` M` 态**（核验时点 `git status --short` 唯一项）——与本交付无关（diff 零卷入亲证 §B），沿 P10 报告口径登记。
2. **派发令计数笔误**：「37 文件 = 33 M + 4 A」实为 **32 M + 5 A**（派发令自身 A 枚举即列 5 条路径：composerLayout.ts+3 新测试簿+任务单）；文件全集与总 37 吻合，交付面无问题。
3. **#input-bottom 退役锄「全仓 grep 零命中」字面不可达**：src/panel/chatPanel.ts:1500 宿主模板字面残留（src/ 本批禁改——#128/A-③ 装载期手术先例）；运行时由 composerLayout `legacyRow.remove()` 中和 + DOM null 断言在位 + webview 可执行源零命中亲证。任务单 §6 ⑥ 已主动留痕披露——口径诚实（退役锄达成面 = webview 域 + 运行时 DOM 面）。
4. **任务单 §0 写域预告与实际落点两处偏差（均留痕在案）**：①`inputFace.css` 列入「主战场」实际零触碰（卡面语系全部落 composer.css——实际写域 ⊆ 声明写域，非越域）；②「messages.css 仅 1 行让位过渡」实际让位过渡落 composer.css（messages.css 795/800 红线余量 5 行不扩域——落点定夺注记在代码注释与任务单 §0 双留痕），messages.css 实改 = .content-col 单源化（+3/−1 → 797 行）。
5. **任务单 §4 改锚预告含 new-session-pending-slot（槽位父域口径）——实际未改锚**（该簿 1674 绿含之：DOM 级断言零源锚，域体迁移后自然绿）；§6 终态清单不含它——计划面与终态面的清单差，自洽无缺陷。
6. **flake 零出现**：本核验环境 2 轮 integration 全绿（研发轮亦未触发）——预登记 flake 签名本轮零出现，无需四判据定性（与 r48 环境 4/7 触发形成环境差对照——负载敏感特性如实留痕）。
7. **红先时序待定性**：单提交交付形态历史时序不可独立取证；本核验以时光复现 33 红/10 绿（float 11 红逐字命中自述）补强至「时光复现亲证」级，时序本身仍留待定性（不影响已断言红面成立）。
8. **MUT-① 红数面宽差**：我定向面含 layout-chain-guard → 红×3；研发自述红×1（新簿单文件面）——其 1 红为我 3 红子集，逐例对位吻合，非矛盾（§G ③ sticky 回退锄为加强锄，同变异同咬合）。
9. **send-disc 基线盲跑 8/15 红**（7 绿 = #77 行为回归面基线即绿）——与自述「红态 = #186 旧口径家族全域红（红面主体 61 断言跨 23 文件）」口径自洽；红先成立判定以 33 红总量为准（超线）。
10. **残差自报核**（任务单 §6「残差如实」两项，与代码实况对读成立）：①scrollbar-gutter stable 经典滚动条环境下视口居中与消息列中心的半沟槽 ~7.5px 错位（overlay 滚动条环境零错位）——#204 方案字面 left:50% 视口居中为准，#207 滚动条泳道收口面，非本批阻断（headerMenus.css:15-17 预存 scrollbar-gutter 亲读佐证）；②进度行目标胶囊随 setRunState 单点重聚（model_info 后达运行首帧才显示模型名）——弱时效面非阻断。

**待定性汇总**：⑦（红先时序）——不影响验收标准已断言面的成立；③（宿主模板字面残留）为已披露残差非待定性（处置口径在案）。

**结论重申**：**PASS（无保留放行）**。Issue #204 悬浮卡化（absolute 居中 + ICB 锚定论证独立复核成立 + 让位/进度行 ResizeObserver 单源 + 不透明地面 + 跳底钮 + 入场 token 化 + #115/#103 等价性三断言在位）+ Issue #205 输入卡视觉语系（气泡同源派生 color-mix 数学亲算 + 无边框透明槽 + 14px/柔影/柔焦环 + 工具条入卡 DOM 序 + #input-bottom 退役锄[webview 域+DOM 面] + 顶帽连体 + 命中条 6px/拖拽 JS 零触碰）+ Issue #206 发送盘（24px 派生零漂移 + 反转盘/幽灵态/阶梯 + 红盘原位零布局位声明逐条亲读 + 双态 title/aria 联动 + 白点呼吸 1↔0.4·1.6s 零缩放零辉光 + btn-stop-pulse/--stop-gutter 退役锄）交付实质成立：五门禁全绿（flake 零出现）+ 写域 37 文件对账零越域 + 守恒（11 模块 sha256 同一）/守卫（7/7+7/7）/红线（797≤800/2927 净−59）全过 + 变异四向咬合（研发三向逐例复现 + 自创地面向红）+ 红先时光复现 33 红（float 11 红逐字命中）；无实现缺陷，观察项 10 项如实登记均不影响结论。#204/#205/#206 三号收官，批 P11 作曲域交付验收通过。

**实际用时**：约 45 分钟墙钟（预算 60 分钟；含 npm ci、五门禁 + integration 2 轮、37 文件 diff/numstat/name-status 对账、三 Issue 正文 REST 亲取、#204/#205/#206 逐项 file:line 走查 + ICB 祖先链程序化扫描、全域 grep 四组、变异四轮含备份/还原 sha256 核证、基线时光复现、报告撰写）。
