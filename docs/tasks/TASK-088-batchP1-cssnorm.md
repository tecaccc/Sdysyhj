# TASK-088 ｜ 批 P1：CSS 规范域三连·含人类报障（Issue #186/#187/#192，fresh context）

> 来源：批 P1 立项（`docs/tasks/TASK-002-issue-patrol.md` 台账「批 P1 立项(CSS 规范域三连·
> 监测窗第四窗接手)」行——#186~#191 六张建号后四巡检窗持续零派发（工作树零 M 态×4 亲证）
> → 接手判据正式触发，P1 = #186 圆角化 + #187 输入面规范 + #192 内联 code 溢出 BUG（人类
> 报障），styles 域凝聚批）。三 Issue 正文为权威规格——以无 token 公共 GET 复核全文在案
> （`https://api.github.com/repos/tecaccc/Sdysyhj/issues/186` / `/187` / `/192`，2026-12-29
> 亲取；#186 三条规范 + #187 四点方案人类逐点确认口径、#192 DevTools 现场取证三环闭合
> 均在正文）。执行：研发 Agent（fresh context，批 P1）。
> 门禁全绿亲跑：tsc ✅ / build ✅（styles.css 生成物重拼传播，split-guard ④ 新鲜度锁绿）/
> verify:unit **103 文件 1452 例**（基线 1422 + 本批净增 30；净态 + 2×逻辑核满载窗（8×yes
> 并发 CPU 压力）双绿 + 复跑合计 8 次全绿）/ verify:integration **8 文件 48 例**（43 跑
> 全绿含本批后多次 48/48 满绿；仅预存负载敏感 golden 墙钟窗一例在全量并行窗偶发红——
> 基线对照 + 隔离复跑 + 留痕见 §3，与 TASK-086/087 同签名同源）；P-10 变异八项全红亲跑
> （备份→变异→定向跑→还原，sha256 前后核证 11 模块全 restored-OK；红计数 M1–M8 = 19 红
> 例，见 §2）。

## §0 编号防撞 + 写域亲证

**编号防撞亲证（开工时点）**：全仓 `grep -rn "TASK-088"`（排除 node_modules/.git）= **0 命中**
亲证 + `ls docs/tasks/` 末号 = TASK-087——本单启用 TASK-088（派发令明示）。

**写域亲证（P-11）**：收工 `git status --short` 亲证 = **19 改 + 3 新建 = 22 文件**，全部落
批 P1 派发写域（styles 模块族 10 件 + styles.css 生成物 1 件 + test/ 重锚 10 件 + 新建 3 件，
清单见 §4）；**src/ / webview/main/ / webview/render/ / webview/i18n 零触碰**（纯 CSS 域批——
#186 交互语义红线（aria/键盘/禁用/运行态）由 CSS-only 手术结构性保全，双态/呼吸/disabled
JS 面零改动，merge-send-stop 等行为测试全绿亲证）。**无 git commit/tag/stash/branch 写操作**
（只读 git status/diff/clone 用于自检与 flake 基线对照——/tmp 一次性 clone 用后即清）；**无
平台写操作**（零 Issue/PR/评论动作——Issue 正文仅无 token 公共 GET 复核）。

**预算与断点纪律在案**：批 P1 开工→主体交付（CSS 手术 + 重锚 + 新例 + M1–M8 变异）在一窗
内完成；收尾段（最终门禁多窗复跑 + 本单撰写）经 429 配额瞬断恢复续跑（总调度 resume 指令
在案），续跑起点 = 工作树 22 文件在途态亲证 + sha256 复原态亲证，无半成品丢失。

## §1 逐项修向与落点（Issue 正文权威 + 研发定夺留痕）

### #186 交互控件形态统一规范（三条规范人类确认口径零偏离）

| 规范点（正文方案） | 落点（文件:行） | 修向 + 研发定夺留痕 |
|---|---|---|
| ① 形状统一（全交互面 radius-sm；唯二例外 = 状态点/徽标 6/8px 圆点） | 胶囊→sm：composer.css:291（.model-selector）/ composer.css:378（.steer-chip）/ composerInteractions.css:406（.queue-item）/ :488（.draft-item-text）/ headerMenus.css:381（.sd-progress-indeterminate 主体+滑块）/ messages.css:519（.att-chip）/ :548（.paste-badge）/ settingsScreen.css:78（.settings-scope-btn）区 / shellPassthrough.css:58（.shell-include-toggle）/ toolcardsTyped.css:63（.toolcard-path-chip）区 | 999px 药 pill 全量退役 → `--sd-radius-sm`。**研发定夺留痕（域内扩散面）**：正文「6 族胶囊」审计列举 6 族，但验收①值域断言为全 UI 面（「仅 radius-sm/radius/radius-lg/50% 圆点四种合法值」）——att-chip/paste-badge/scope-badge/path-chip/line-badge/progress-indeterminate 六族同形面按值域断言字面一并统一（2px 高 progress 细条 sm 档渲染仍为近全圆端帽，视觉零漂移；文字徽标非 6/8px 圆点不入唯二例外）。工具徽标 .toolcard-line-badge（toolcardsTyped.css:83 区）同步。 |
| ① 同上（零圆角 9 处） | 菜单行补圆角：composer.css:223 区（.cmd-item）/ composer.css:338 区（.usage-line）/ composerInteractions.css:22 区（.send-mode-item）/ :89 区（.model-item）/ headerMenus.css:97 区（.session-item）；设置屏控件：settingsScreen.css:248 区（.settings-segment）/ :288 区（.settings-stepper-btn） | 四类行（模型/命令/会话/发送模式）+ usage-line + 设置屏 segment/stepper-btn 补 `--sd-radius-sm`（hover 直角块消除）。**研发定夺留痕（审计第 9 处）**：正文「零圆角 9 处」逐名列举 8 选择器——第 9 处按 .cmd-item 双 DOM 载体（#cmd-menu + #file-menu 复用同规则）计数闭合，规则单源双面同补。.settings-browse-btn 原生即有拼接圆角（首 0/尾 sm——路径行复合控件拼缝形态），非零圆角面零改动。 |
| ② 静态填充退役（#btn-send 盘层） | composer.css:118 起（#btn-send 主规则）/ :135-149（hover/pressed 单色阶梯）/ :151-156（disabled muted）/ :163-177（.running 图标 error 红无盘 + 在途 45% 压暗 + 双态 :hover/:active） | 盘层 `::before` 全套八规则退役（idle 透明底 + fg 图标 `--sd-fg`；hover/pressed 走既有单色阶梯 `--sd-hover-fill`/`--sd-pressed-fill`——#68/#71 交互族同档；running 停止态 = 图标 error 红无盘 + 呼吸保留（btn-stop-pulse keyframes 与挂点零改动）；disabled 图标 muted 现状口径保持；在途 running:disabled = error 红 + opacity 0.45（A-⑤ 口径保持））。**研发定夺留痕**：#74 反转色对机制（盘上反色）随盘层整体退役——图标直接染 fg/error；双态切换（display 二选一同格 grid-area 1/1）与 crossfade 零 transition 口径逐字保持。 |
| ② 静态填充退役（--sd-btn-secondary 次级钮 ghost 化） | messages.css:435 区（.toolcard-copy）/ :663 区（.banner button）/ toolcardsTyped.css:95 区（.toolcard-fold-toggle）/ settingsScreen.css:49 区（.settings-head-btn）/ :288 区（.settings-stepper-btn）/ :351 区（.settings-browse-btn）/ headerMenus.css:447 区（#btn-compact）/ composerInteractions.css:518 区（.undo-toast-btn） | 实底族八面全量 ghost 化：透明底 + `--sd-fg` 前景 + hover `--sd-hover-fill`（#68 单色阶梯）。**研发定夺留痕（正文 3 面 vs 值域 8 面）**：正文方案 2 例举 fold-toggle/stepper/browse 三面，但 token 治理「消费面归零后退役」要求全部消费面迁移——btn-compact/settings-head-btn/toolcard-copy/banner button/undo-toast-btn 五面同批迁移（audit「已合规」段将 toolcard-copy/settings-head-btn 误计合规——其为实底面，本批按 token 归零硬约束一并退役留痕）。busy 态 .compacting accent 提示色/禁用 0.45 降权原样保持。 |
| ② 静态填充退役（文字 chips 细描边形态） | composer.css:363 区（.steer-chip）/ composerInteractions.css:173 区（.model-item-chip）/ settingsScreen.css:78 区（.settings-scope-btn）/ :248 区（.settings-segment + 容器 .settings-segmented）/ shellPassthrough.css:58 区（.shell-include-toggle）/ toolcardsTyped.css:63 区（.toolcard-path-chip） | `--sd-chip-bg` 实底退役 → 透明底 + **1px `--sd-border-subtle` 细描边**维持识别（人类确认口径）；hover 单色阶梯保持（既有 hover-fill 原值在位）；选中/pressed 态 selection-bg/warning 域原样保持（语义零劫持）。**研发定夺留痕（分段组复合面）**：.settings-segment 为连体分段组成员——段自身 border:none + 透明底，细描边由容器 .settings-segmented 单源承载（border + 段间 border-left 同步 border-subtle 统一细描边 token），独立 chip 面（steer-chip/scope-btn/shell-include-toggle/path-chip/model-item-chip）各自整描边。 |
| ④ token 治理 | tokens.css:123-128（--sd-disc-* 退役注记）/ :207-219（chip/btn-secondary 族退役注记） | **退役 7 token**：--sd-disc-bg / --sd-disc-fg（盘层唯一消费面归零）/ --sd-chip-bg（chips 细描边化）/ --sd-chip-border（**域内定夺留痕**：细描边 token 统一为 --sd-border-subtle 后消费面随批全量迁移归零——按「消费面归零后退役」同口径同步退役，描边形态最小集 = border-subtle 单 token，正文方案 4「最小集」字面）/ --sd-btn-secondary / -fg / -hover（ghost 化归零）。**豁免留痕 2 token**：--sd-chip-fg（chips 文字色，消费 6 面在位）；--sd-focus-border（#187 输入壳消费退役，设置屏/拖拽面既有消费保留——见 #187 节）。退役注记节留在 tokens.css（复活须走新 Issue）。 |
| ⑤ 回归红线（交互语义零变化） | 0 文件（结构性达成） | 纯 CSS 域手术：aria/键盘/禁用/运行态/DOM 零触碰（写域亲证 src/main/render 零改）；行为面全绿亲证 = merge-send-stop（双态语义/幂等 abort/呼吸门控）/ model-menu-keyboard / send-mode-combobox / commandMenu / session-header-dropdown / file-menu 全族。选中态 selection-bg 白名单（#68 ④ 口径）原样锚定在新测试 ⑤ 面。 |

### #187 输入面状态规范（人类确认口径 + token 派生零字面色值硬约束）

| 方案点（正文） | 落点（文件:行） | 修向 + 研发定夺留痕 |
|---|---|---|
| ① 中性纸面底（token 派生零字面色值；暗色 = 主题 elevated 底不炸白） | tokens.css:120（--sd-input-surface 定义）/ composer.css:24-31（.input-shell 消费） | **新增 token** `--sd-input-surface: var(--vscode-input-background, var(--sd-popover-bg))`——主值 = VS Code 输入控件实底（浅色主题 ≈ 纯白、暗色主题 = 主题输入面深色实底——「纯白」按主题中性解的人类确认口径）；兜底链 = --sd-popover-bg（editorWidget → --sd-bg 实色链 → #1e1e1e 链尾硬兜底，#126 成因 A 同构）。**主题派生链确认（零字面色值硬约束）**：--sd-input-surface → vscode-input-background / --sd-popover-bg → vscode-editorWidget-background / --sd-bg → sideBar/editor/#1e1e1e——全链零 #fff/#ffffff/rgb(255) 字面（暗色不炸白的结构性保证，正常暗色主题取主题深色输入面；非报错态兜底 #1e1e1e 深色非白非透明）。**范围声明（方案 4 字面）**：输入壳为 --sd-input-surface 唯一消费面（gate 断言恰 1 处）；! Shell 变身态同壳自然继承；设置屏输入控件（.settings-control/.settings-stepper-input 的 --sd-input-bg + focus-border 蓝描边）归姊妹件 #186 ghost 域边界、两 Issue 均不重复改造（边界注记）；原 --sd-surface-subtle（fg 6% 轻底）token 保留——其余消费面（.ghost-suggestion-badge / .sd-context-item:hover）不动，非本 Issue 范围。 |
| ② 焦点表述（蓝 outline → 灰阶描边 + 阴影焦点环） | tokens.css:121（--sd-focus-ring 定义）/ composer.css:44-50（.input-shell:focus-within） | 描边换灰阶派生 `--sd-border-strong` + **新增 token** `--sd-focus-ring: 0 0 0 3px color-mix(in srgb, var(--sd-fg) 18%, transparent)`（「主要是阴影表述」人类口径的柔焦环本体，color-mix 一处定义 = 派生层纪律）；蓝 --sd-focus-border 输入壳消费面退役（退役镄断言）；outline: none 显式收口。**研发定夺留痕（蓝描边退役完备域）**：.input-shell.drag-over（#76 拖拽投放高亮）为独立信号面非焦点表述——保持 --sd-focus-border（正文现状亲证仅列 :focus-within 一面，拖拽面不在范围声明内，豁免留痕）；.settings-control:focus / .settings-stepper-input:focus 同为姊妹件域保持。 |
| ③ 常态边 1px 保持 | composer.css:28（零改动亲证） | `border: 1px solid var(--sd-input-border)` 原值在位（gate 断言锚定）。 |
| ④ 验收（双主题快照 + 三回归） | 新测试 input-face-state-batchP1.test.ts（11 例） | 暗色非字面白 = token 派生链静态断言（jsdom 无布局引擎，computed 主题取色不可测——#D-10 口径声明：主题派生链 = :root 源文本静态锚，全链零白色字面即「暗色不炸白」的结构性判据）；#117 高度/拖拽（#input 一行基线推导式/max-height none/resizer 命中条零变化锚 + input-resize.test.ts 全绿）；#168 光标（caret 三形态 data 属性面 + 自绘兜底 + #input caret-color 零变化锚 + input-face-batchM5 全绿）；#126 popover 不牵连（--sd-popover-bg 主链原值 + 五弹层消费面零变化锚 + popover-family/popover-alpha-floor 全绿）。 |

### #192 [BUG] 内联 code 长无断点串撑破壳层（人类报障——DevTools 取证三环闭合）

| 方案点（正文） | 落点（文件:行） | 修向 + 研发定夺留痕 |
|---|---|---|
| ① 内联 code 断行防护 | messages.css:244-252（.md code 规则 + :251-252 两防护声明） | `.md code` 增 `overflow-wrap: anywhere` + `max-width: 100%`。**域内定夺留痕（anywhere 优于 break-all）**：anywhere 允许任意字符间断行但优先整词断点（短 code 观感零变化）；break-all 无条件逐字符断行（正常短 code 观感受损）——正文方案 1 字面口径采纳 anywhere。既有 .md pre.code-block 防护（pre-wrap/break-word）零改动回归锚。 |
| ② 防线守卫（#app-shell overflow-x: hidden 兜底） | headerMenus.css:10-27（#app-shell 规则 + :26 声明） | #103「唯一滚动容器」横轴防护缺口补齐：`overflow-x: hidden`（溢出内容结构性不可能显形为横向滚动条/拖动空白）；overflow-y: auto + scrollbar-gutter: stable + 100vh 原值在位（纵轴唯一滚动语义零变化——layout-chain-guard 既有锚全绿；旧 `overflow: hidden` 裁切面退役镄不受扰——两者选择器级正交）。双保险机制：修向①治本断行 + 本层防线兜底。 |
| ③ 同类面扫描（nowrap 元素流内可撑宽面清点） | 审计清单随批留痕（新测试 ④ describe 锚定） | **审计清单（流内 nowrap 可撑宽面 → 防护处置）**：① .cmd-desc（ellipsis 三件套 ✓ 防护在位）② .session-item-title/.session-item-meta（ellipsis + 行级收口 ✓ Issue 108 面）③ .model-item-name（ellipsis 三件套 + min-width:0 ✓ Issue 95 面——长 id 288px 先例已修）④ .att-chip-label/.draft-item-text（ellipsis + max-width 帽 ✓）⑤ .toolcard-path-chip（ellipsis + max-width 60% ✓ + 容器 flex-wrap ✓）⑥ .toolcard-line-badge / .model-item-chip（nowrap + flex-shrink:0/短内容有界——行数/命中徽标恒短文本，容器 flex-wrap 换行容错 ✓ 豁免留痕）⑦ .settings-browse-btn/.settings-segment（nowrap + 定长文案 ✓ 豁免）。**结论**：除 .md code（本批修复面）外，流内 nowrap 面均已有 ellipsis/max-width/flex-wrap 防护或有界内容——零新增修复面，清单随批锚定在测试 ④（防护面回退即红）。 |
| ④ 视觉验收（长字段串词内断行不截断） | 新测试 inline-code-overflow-batchP1.test.ts（6 例，③ describe 布局断言） | **580px 壳宽 offsetWidth ≤ 壳宽断言 + scrollWidth===clientWidth 门禁**（jsdom 无布局引擎，#D-10 高度仿真口径——stream-follow-scroll 先例）：真实渲染链（MessageView.fromUiMessage + marked/DOMPurify）挂载现场取证肇事内容（`id/name/provider/contextWindow/reasoning`）→ styles.css 注入 jsdom CSSOM → getComputedStyle 验证防护声明达计算面 → Object.defineProperty 仿真布局度量（防护生效 = min(自然宽 692, 钳制宽 548) ≤ 580 壳宽 + 壳 scrollWidth===clientWidth）；短 code 整词观感零变化例（textContent 原样整词）。#103 回归 = layout-chain-guard 全绿（§3）。 |

## §2 测试与变异自证（P-10）

**新增例数 30**（三文件）：
- `test/unit/control-shape-unify-batchP1.test.ts` **13** 例（#186：① 值域断言四合法值 + 胶囊
  清单全量 sm + 50% 唯二例外恰 2 / ② 盘层退役 + 双态停止语义 + 次级钮 ghost 八面 + chips
  细描边 + 分段组复合面 / ③ 菜单行补圆角 / ④ token 退役完备性（disc×2 / btn-secondary×3 /
  chip-bg / chip-border 零定义零消费 + chip-fg 豁免在位 + 退役注记留痕锚）/ ⑤ 交互族过渡
  +focus-visible/active 载体 + 选中态白名单零劫持）
- `test/unit/input-face-state-batchP1.test.ts` **11** 例（#187：① --sd-input-surface 定义 +
  零字面色值 + 消费面唯一 + 暗色不炸白派生链断言 / ② --sd-focus-ring + :focus-within 灰阶
  描边 + 蓝描边退役镄 + token 保留面 / ③④ 常态边 + 范围声明 / 验收 #117+#168+#126 三回归锚）
- `test/unit/inline-code-overflow-batchP1.test.ts` **6** 例（#192：① .md code 两防护 + 形态面
  零回归 + pre.code-block 防护回归 / ② #app-shell 横轴守卫 + 纵轴语义保持 / ③ 580px 布局
  断言（长串钳制 + 壳门禁） + 短 code 观感零变化 / ④ 同类面扫描审计防护锚）

**既有测试重锚 10 文件**（断言语义重锚非放宽——归因注记逐条在测试内，#186/#187 契约
变更驱动的合法重锚）：input-area.test.ts（#74/#77 盘层三态 + chip/model-selector 胶丸化
→ 盘层退役 + 细描边 + sm 圆角锚）/ merge-send-stop.test.ts（盘色换装 → 图标 error 红无盘）/
send-rearrange.test.ts（② 反转盘 describe 全节重锚为盘层退役契约 + token 退役断言）/
model-rich-row.test.ts（chip 实底 → 细描边）/ visual-color-weight.test.ts（input-shell
surface-subtle → input-surface + hover-fill 计数 17→27 重锚含归因清单）/ visual-motion.test.ts
（pressed 消费 1→3——#btn-send 双态 :active 入族）/ visual-spacing.test.ts（pills 13→0 值域
哨兵重锚 + radius-sm 消费 40→60 + 形态值白名单测试重锚）/ webview-batch-b.test.ts（#btn-compact
次级钮 ghost 契约）/ webview-settings-controls.test.ts（segment/stepper/browse ghost + 细描边
契约）/ webview-split-guard.test.ts（批 P1 行数 pin 重锚：tokens 259→281 / messages 655→677 /
composer 387→389 / composerInteractions 535→548 / toolcardsTyped 263→271 / headerMenus 567→583 /
shellPassthrough 183→186 / settingsScreen 352→375 / 总和 3765→3874，归因注记逐条在测试内）。

**P-10 变异八项全红亲证**（/tmp 备份→变异→esbuild 重拼→定向跑→还原，sha256 前后核证
11 模块全 restored-OK；变异后定向跑红例数如下——每 Issue ≥1 达标，实际 #186×3/#187×3/#192×2）：

| # | 变异（回退面） | 定向跑结果（红例数） |
|---|---|---|
| M1 | #186 胶囊回退：.model-selector radius-sm → 999px | **红×2**（control-shape 值域断言 + 胶囊清单） |
| M2 | #186 盘层回拼：#btn-send::before 盘层规则复活 | **红×4**（control-shape 值域 + 盘层退役镄 / input-area A-⑤ / send-rearrange 几何——新老测试互锄） |
| M3 | #186 token 退役回退：tokens.css 回拼 --sd-disc-bg/-fg 定义 | **红×2**（control-shape + send-rearrange token 退役断言双锄） |
| M4 | #187 灰底回退：.input-shell background → var(--sd-surface-subtle) | **红×3**（input-face-state 消费面×2 + visual-color-weight ② 重锚面——双测试互锄） |
| M5 | #187 蓝描边回退：:focus-within → outline 1px --sd-focus-border | **红×2**（焦点表述 + 蓝描边退役完备性） |
| M6 | #187 字面色值注入：--sd-input-surface → #ffffff | **红×2**（零字面色值硬约束 + 暗色不炸白派生链断言） |
| M7 | #192 断行防护摘除：.md code 删 overflow-wrap/max-width | **红×3**（静态防护 + 580px 布局钳制 + 短 code 计算面——jsdom CSSOM 注入链同锄） |
| M8 | #192 壳层守卫摘除：#app-shell 删 overflow-x: hidden | **红×1**（横轴防线缺口回退即红） |

变异红后还原复绿亲证：全 11 模块 sha256 复原 OK + 定向跑全绿（§3 全量复跑同窗收口）。

## §3 门禁与稳定性亲证

- `npx tsc --noEmit` ✅（strict 零错，收尾段复跑二次）。
- `node esbuild.mjs` ✅（styles.css 生成物随源模块重拼传播——split-guard ④ 新鲜度断言绿；
  tokens/messages/composer/composerInteractions/toolcardsTyped/headerMenus/shellPassthrough/
  settingsScreen 八模块批 P1 合法演化 +109 行，拼接序不变）。
- `npm run verify:unit`：**103 文件 1452 例全绿**（基线 1422 + 净增 30 = 三新文件例数；
  净态窗 6 跑全绿 + 2×逻辑核满载窗（8×yes 并发 CPU 压力）1 跑全绿 + 满载定向窗（12 重锚/
  新例文件）1 路全绿——合计 8 次全绿在案；基线口径 = 派发令 1422 与开工首跑亲测吻合，
  本批净增恰为三新建文件，既有 97 文件计数零改动）。
- `npm run verify:integration`：**8 文件 48 例**——本批后全量 10 跑：5× **48/48 满绿**（含
  收尾终窗 48/48）+ 5× 47/48（唯一红 = ui-golden-dom timing-interleave「外部修改横幅 #D-01
  窗口」一例，同签名同断言）。**预存负载敏感 flake 处置留痕（§6 第 10 条①口径）**：
  ① 隔离复跑（单文件净态窗）4/4 全绿；② **基线对照亲证**：HEAD 纯净 clone（/tmp，
  `git log --oneline -1` = 5a8448a「docs: 批 P1 立项」——零本批改动；node_modules 联链、
  用后即清）4 跑全量 → **3 红同断言同签名**（红频 3/4 高于本批工作树 5/10——当日 4 核
  机负载条件波动，预存面与本批无关）——预存面亲证，
  与 TASK-086/087 基线对照同源（机制 = 真实 SessionFileWatcher 50ms 轮询 + 真实定时器墙钟
  窗断言，vitest 全量并行 worker 即负载窗；该测试文件 grep styles/css **零命中** = 与本批
  CSS 域结构性零耦合）；③ 判读 = 净态绿 + 负载窗偶红 = 负载敏感非代码回归，不阻塞，留痕
  本节。本批 CSS 域三连测试在负载窗全绿（§2 定向满载窗）。

## §4 写域清单（收工 git status --short 亲证 = 22 文件）

改动 19：webview/styles/tokens.css（#186 token 治理退役 7 + #187 新增 2 + 退役注记节）｜
webview/styles/composer.css（#186 盘层退役/胶囊/chips 细描边/菜单行补圆角 + #187 输入面
双点）｜webview/styles/composerInteractions.css（#186 菜单行/chip/队列草稿/undo ghost 化）｜
webview/styles/headerMenus.css（#186 session-item/btn-compact ghost/progress pill→sm + #192
#app-shell 横轴守卫）｜webview/styles/messages.css（#186 att/paste pill + toolcard-copy/banner
ghost + #192 .md code 断行防护）｜webview/styles/settingsScreen.css（#186 ghost 化/chips 细
描边/补圆角）｜webview/styles/shellPassthrough.css（#186 shell-include-toggle 细描边）｜
webview/styles/toolcardsTyped.css（#186 path-chip 细描边/line-badge pill/fold-toggle ghost）｜
webview/styles/styles.css（esbuild 生成物——重跑 build 传播面，split-guard ④ 新鲜度锁内）｜
test/unit/input-area.test.ts｜test/unit/merge-send-stop.test.ts｜test/unit/send-rearrange.test.ts｜
test/unit/model-rich-row.test.ts｜test/unit/visual-color-weight.test.ts｜test/unit/visual-motion.test.ts｜
test/unit/visual-spacing.test.ts｜test/unit/webview-batch-b.test.ts｜
test/unit/webview-settings-controls.test.ts｜test/unit/webview-split-guard.test.ts（均批 P1 契约
重锚——归因注记逐条在测试内，§2）。
新建 3：test/unit/control-shape-unify-batchP1.test.ts（#186，13 例）｜
test/unit/input-face-state-batchP1.test.ts（#187，11 例）｜
test/unit/inline-code-overflow-batchP1.test.ts（#192，6 例）。
本单：docs/tasks/TASK-088-batchP1-cssnorm.md。

**残留声明**：① #187 拖拽投放高亮 .input-shell.drag-over 保持 --sd-focus-border（#76 独立
信号面非焦点表述域——正文现状亲证仅 :focus-within 一面，豁免留痕 §1-#187-②）；② 设置屏
输入控件 focus 蓝描边（.settings-control:focus/.settings-stepper-input:focus）= 姊妹件域边界
保持（#187 范围声明字面：不重复）；③ webview/main/usageMeter.ts:104 注释提及「--sd-btn-secondary
实底」为写域外（webview/main/ 零写权）陈旧注释——零运行时影响（注释面），随后续触碰该
文件的批次顺带重锚（本批留痕不越权改）；④ .md code 断行的真机像素级验证（词内断行观感）
= 真浏览器 UI 手工 checklist 项（jsdom 布局盲区——本批以静态源断言 + CSSOM 计算面 +
仿真布局度量三锚兜底，§1-#192-④ 口径声明）；⑤ #186 胶囊「6 族」之外的同类形面
（att-chip/paste-badge/scope-badge/path-chip/line-badge/progress×2）按验收①值域断言字面
一并统一（研发定夺留痕 §1-#186-①）；⑥ 无其他遗留。
