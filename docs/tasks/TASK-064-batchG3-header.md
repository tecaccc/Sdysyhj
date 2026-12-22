# TASK-064 ｜ 批 G3：头部域双单（Issue 107 头部内容列化 + 状态行整行退役 / Issue 108 会话下拉展开 UI 修复）

> 来源：Issue #107 / #108（通道 B，2026-12-23 人类六题报障批拆分之①②；type:feature，建号方根因分析在案——Issue 正文为权威规格）。
> 执行：研发 Agent（fresh context，批 G3 头部域双单；G4（#109/#110 指示器/聚合域）另批）。
> 任务编号防撞亲证：派发前 `grep -rn "TASK-064" --include="*.md" --exclude-dir=node_modules --exclude-dir=.git` 全仓零命中（061/062/063 已占在案——TASK-061-issue105-descope.md / TASK-062-batchG1-fix.md / TASK-063-batchG2-final.md），本单启用 064 号位。

## 0. 权威规格复核（Issue 正文 GET 亲证）

Issue 正文以无 token 公共 GET 复核全文（`api.github.com/repos/tecaccc/Sdysyhj/issues/107` / `.../issues/108`，2026-12-23 拉取，正文全文留 /tmp/g3/issue107.md、issue108.md；两评论各仅立项批注，无追加规格）：

- **#107 头部内容列化 + 状态行整行退役**：`#header` 内层包 `.content-col`（960px 同源）——session-name/会话钮/新建/设置与消息列/输入列**三列同基准对齐**（不铺满面板）；头部底边线保持全宽（分隔线是面板级视觉，内容对齐是列级视觉）；`#header-row` 第二行 + `status-line` DOM/监听全删（idle 态「空闲」占行整行退役）；实时 tok/s 并入用量指示 hover title（同源④ #109 联动位）；`refreshStatusLine()` 退役；验收 2 = `status-line`/`refreshStatusLine` 全源零命中（退役判据 grep）；头部行高 28px 口径保持（#83）。
- **#108 会话下拉展开 UI 修复**：条目布局收口（min-width 守卫族——#105 双轴守卫同款纪律，jsdom 布局盲区静态断言兜底）+ 两行卡式结构对齐参考实现（主行 = 状态点 + 会话名 ellipsis + 当前 ✓ / 次行 = 相对时间 + 消息数 muted 小字）+ 条目间分隔线（border-subtle）与分组标签视觉分层 + 状态点规格归族（#86 语义保持，对齐与工具卡状态色系统一）+ 键盘高亮/hover 级联复核（合并块 :2126 顺序）+ 头部列化（同源①）先行后弹层 containing block 联动复核归本 Issue 验收。

## 1. 逐项实现与裁决注记

### 1.1 Issue 107（头部内容列化 + 状态行整行退役）

| 修向 | 文件:行 | 内容 |
|---|---|---|
| 头部内容列化 | src/panel/chatPanel.ts:665-670 | `#header` 内层 `<div class="content-col" id="header-col">` 包裹单行 `.header-row`（960px 同源第四消费面——三列同基准；底边线全宽保持） |
| 状态行第二行退役 | src/panel/chatPanel.ts:695（原 :687-695） | `#header-row` 第二行 + `#status-line` 模板整体删除（idle 态不占行；头部单行） |
| 列源注释归位 | webview/styles/styles.css:202-206 | `.content-col` 注释补 #107 头部入列（同规则零新增——第四消费面零新 CSS） |
| `#header` 面板级视觉保持 | styles.css:217-220 | padding/border-bottom/background 原样 + 归因注释（宽度收口在内层 col；`#header` 本体零 max-width） |
| `.status-line` 规则退役 | styles.css:286-288 | 规则本体全删，退役注记留位（#87 字距/sm 消费计数随动见 §2） |
| 状态行消费链退役 | webview/main.ts:718-721 | `statusLine` DOM 引用（原 :46）/`STATE_TEXT`（原 :717-723）/`refreshStatusLine()`（原 :745-756）+ 双调用点（setRunState/usage_info 原路）全删 |
| tok/s 并入用量 title | main.ts:1139-1149 | `usageTitleText` 追加段：`isRunning() && liveSpeed !== null` → push `生成速度：N tok/s`（无测量不附段不闪 0；idle 后不留段） |
| 翻转重聚双挂点 | main.ts:786-788, 1270-1271 | setRunState（段可见性随态翻转重聚）+ handleUsageInfo（liveSpeed 当拍实测后重聚——refreshUsage 先行重聚的是旧拍值，此处覆盖） |
| 定格段消费面收口 | main.ts:253-257, 1216-1218 | `frozenSpeed` 保留（唯一消费面 = #79 信息卡「上轮速度」行——renderUsageCard 零改动）；状态行「上轮 N tok/s」展示随载体退役 |

**裁决注记（亲读后裁定）：**

1. **「上轮 N tok/s」定格段随状态行载体退役**：#107 方案 2 明文「实时 tok/s 并入用量指示 hover title」——title 只承**实时**段（running + 实测非空）；「上轮」定格**展示**随状态行退役，定格**值**保留（#79 信息卡「上轮速度」行既有消费面不动——usage-detail-card.test.ts 5 用例零改动全绿为证；#109 边界「不动信息卡内容」前置兼容）。验收 3 仅要求「running 态 tok/s 经用量指示 title 可见」——idle 后不留段即达语义（原「完成定格」A-④ 用例重锚为段即撤断言，见 §2）。
2. **运行状态（空闲/运行中/已中止/错误）承载面**：#107 正文「运行态已有发送钮双态（#77）承载」——webview 头部状态字面（STATE_TEXT）随之退役；宿主侧 VS Code 状态栏（extension.ts refreshStatusBar/STATE_LABELS）不在本 Issue 退役面（webview 内头部状态行唯一载体退役，宿主状态栏为独立交付面零触碰）。FR-CHAT-08 判定域不受损：运行状态枚举与状态流转判定走 run_state 协议（零改动），可见性由发送钮双态 + 宿主状态栏双面承载。
3. **列化容器 id = `#header-col`**：#107 正文未定 id；按 `#messages-col`/`#input-col` 既有命名序取 `#header-col`（三 col 同类链断言锚位——发现性优先，零新 CSS）。
4. **`#83` 零监听用例退役非语义放宽**：原「click/dblclick 零派发亲测」随 #status-line 元素整体消解——无元素即无可交互面（判据升级为 DOM 零存在 + 模板源零命中，比原零派发计数更强：派发面归零 vs 派发计数为零）。
5. **头部行高复核**：#107 方案 3「28px 行盒 #83 口径保持」——`.header-row` min-height 28px 原样保留（注释「双行共用」改「单行独用」，值零改动；④ 断言带 #107 归因原样绿）。

### 1.2 Issue 108（会话下拉展开 UI 修复）

| 修向 | 文件:行 | 内容 |
|---|---|---|
| 行级守卫 | webview/styles/styles.css:2103-2111 | `.session-item` 补 `min-width: 0` + `overflow: hidden`（长标题/长元信息撞不开行盒） |
| 条目间分隔线 | styles.css:2124-2127 | `.session-item + .session-item` border-top `--sd-border-subtle`（两行卡式视觉分层；分组标签/新建入口自带分隔位不叠加） |
| 列级守卫 | styles.css:2139-2142 | `.session-item-main` 补 `overflow: hidden`（title 行/meta 行溢出面归零） |
| 主行容器（新增规则） | styles.css:2150-2156 | `.session-item-title-row`：flex 行 + `min-width: 0`（状态点 + 会话名 + 当前 ✓ 同行） |
| 主行名列收口 | styles.css:2158-2169 | `.session-item-title` 补 `flex: 1` + `min-width: 0`（既有 overflow/ellipsis/nowrap 三件套保持） |
| 次行收口 | styles.css:2171-2180 | `.session-item-meta` 补 `overflow: hidden` + `text-overflow: ellipsis`（相对时间 + 消息数超长截断） |
| 状态点对齐归族 | styles.css:2192-2205 | `.session-dot` 补 `align-self: flex-start` + `margin-top: 5px`（随主行文字带——工具卡状态行同行口径；光学居中推导：title 行盒 ≈ 17px（md 12px × 1.45），(17−8)/2 ≈ 4.7 → 5px；色系/尺寸/语义零改动） |
| 两行卡式结构 | webview/main.ts:3017-3082 | `buildSessionRow` 重构：main 列内 `title-row`（title + 当前 ✓）+ meta（相对时间 + 消息数）；✓ 自行级居中迁主行同行（参考对齐）；`row.title` 全名兜底保持 |
| 次行消息数 | main.ts:3069-3073 | meta = `${相对时间} · ${messageCount} 条消息`（0 条不杜撰段——与 row.title 既有守卫同构） |

**裁决注记（亲读后裁定）：**

1. **根因定案（Issue 排查方向四选）**：CSS 静态面亲证无语法断裂（全文件括号平衡扫描 + 320 规则逐条可解析，§3 前置核查）——**方向 3「样式命中链断裂」排除**（类名匹配面无断裂 + 合并块在位）；人类实机「无样式错位文本堆」的确定性复现需真机渲染（jsdom 布局盲区第三例同族——#82 显隐 → #105 布局 → 本案弹层行布局，Issue 教训链自认）。**方向 1/2/4 按 Issue 方案全量落地**：守卫族补齐（原 `.session-item` 行级零守卫、`.session-item-meta` 零截断——建号方「缺 min-width: 0/overflow: hidden」初判在行级/次行两缺口成立，`.session-item-main` 的 min-width: 0 为既有在位非缺口）、containing block 联动复核（#107 列化后 `.header-actions` position:relative 不变，弹层殿后挂位不变——⑫ 复证锚）、级联合并块复核（在位保持 + ⑫ 断言锁死）。**方向 4 结构升级**为主动交付面（参考实现两行卡式——次行补消息数 + ✓ 归主行 + 分隔线分层）。
2. **✓ 勾选迁主行**（Issue 正文「主行（状态点 + 会话名 ellipsis + 当前 ✓）」字面）：原行级末位垂直居中跨两行 → 迁 `title-row` 尾部与名称同行；DOM 嵌套层级 +1，既有断言 `querySelector(".model-item-check")` 后代选择器语义不变（零改动绿）。
3. **状态点色系/尺寸零改动**：#108 方案 3「既有语义保持（#86 交付面）」优先于「与工具卡状态色系统一」——running `--sd-warning`（= toolcard status-running 同 token，已在族）、unread `--sd-accent` 保持（⑩ CSS 契约断言零回退）；「尺寸/对齐」统一面仅落对齐（随主行），8px 尺寸不动（#86 徽标点同尺寸族）。
4. **`max-width: 100%` 弹层宽判据亲证不动**：`.sessions-menu` min-width 240px 与 containing block（`.header-actions` ≈ 92px）冲突时 CSS 规范 min-width 胜出（css-sizing §5.3）——弹层恒 240px 无塌缩面；与 #model-menu 家族同构口径保持（验收 4「弹层家族规格逐项核查」之亲证结论，零改动）。
5. **消息数入次行 vs title 兜底并存**：`row.title` 全名 + 计数兜底保持（长名截断后的完整语义面——#108 未要求退役）；次行为常驻信息密度面（muted 小字），title 为悬浮兜底面，两层不冗余。

## 2. 测试面（新增/重锚清单）

| 文件 | 面向 | 用例变化 |
|---|---|---|
| test/unit/header-status-display.test.ts | **#107 载体重写** | 16 → **19**：① 退役判据 4（DOM 零存在/单行/模板源零命中/消费链全灭/CSS 规则本体零命中——剥注释口径）+ ② 列化锚 5（.content-col 同源静态锚/三 col 同类链/行入列/左缘同基准推导/底边线全宽）+ ③ 命令通道 3 原样保持（#83 零触碰面）+ ④ 行盒 28px 4 原样（【#107 重锚】双行 → 单行归因）+ ⑤ tok/s 承接 3（title 追加段/idle 段撤/底部模型钮零回退 + 空闲字面零回潮） |
| test/unit/composer-batch-a.test.ts | A-④ 速度面重锚 | 31 → 31（A-④ 5 用例载体迁移重锚：statusLine 文本 → usage title「生成速度：N tok/s」；「完成定格」重锚为「running→idle 段即撤」；不闪 0/零增量保持/历史重放零污染语义原样） |
| test/unit/session-header-dropdown.test.ts | **#108 载体新增** | 32 → **39**：⑫ 新增 7（两行卡式结构锚/min 宽守卫族四级锚/分隔线锚/级联合并块锚/状态点对齐归族锚/containing block 联动复核锚/0 条不杜撰段守卫）+ ②⑧ meta 三断言重锚（相对时间 + 消息数——【#108 重锚】归因） |
| test/unit/visual-typography.test.ts | 计数面重锚 | 25 → 25（sm 消费 36→35 / 字距铺开 14→13 / 代表面 `.status-line` → `.session-item-meta` 同档小字面承接——三处均带【#107 重锚】退役归因，下限锚不动） |

## 3. P-10 变异自证（/tmp 备份→变异→定向跑→还原，逐轮 sha256 核证；日志 /tmp/g3/mut/round*.log）

**前置核查**（变异前亲证）：styles.css 全文件括号平衡扫描（depth 恒 0 无负值）+ 320 规则逐条选择器可解析——CSS 语法面无断裂（§1.2 裁决注记 1 的排除依据留痕）。

| 轮 | 变异 | 定向跑 | 红 | 还原核证 |
|---|---|---|---|---|
| A | 「状态行复活」= chatPanel.ts 模板恢复 #status-line 第二行 | header-status-display | **2 红**（DOM 零存在 + 模板源零命中） | sha256 复原一致 → 19/19 绿 |
| B | 「列化回退」= #header-col 摘除 content-col 类 | header-status-display | **1 红**（三 col 同类链锚） | sha256 复原一致 → 19/19 绿 |
| C | 「tok/s 断链」= usageTitleText 去 running 段 | header-status-display + composer-batch-a | **5 红**（⑤ 承接锚 1 + A-④ 4） | sha256 复原一致 → 50/50 绿 |
| D | 「守卫回退」= .session-item 去 min-width:0 + overflow:hidden | session-header-dropdown | 首跑 **0 红（假阴性实证）**→ 判据面修正（⑫ 守卫断言原从**注释文本**命中字面——剥注释口径修正）→ 复跑 **1 红**（四级守卫锚） | sha256 复原一致 → 39/39 绿 |
| E | 「两行卡式回退」= title-row 嵌套坍缩（title 直挂 main） | session-header-dropdown | **18 红**（结构锚 2 + 下游行为面 16） | sha256 复原一致 → 39/39 绿 |
| F | 「hover/高亮级联分裂」= 合并块拆两块 | session-header-dropdown | **2 红**（⑫ 级联锚 + ⑩ 既有合并块锚） | sha256 复原一致 → 39/39 绿 |

变异红合计：**#107 面 A2+B1+C5 = 8 红；#108 面 D1+E18+F2 = 21 红**（≥1/项达成：两 Issue 各三轮）。
**P-10 捕获面留痕（轮 D）**：守卫族断言初版以未剥注释 CSS 取判据——删声明后注释文本仍命中 `min-width:0/overflow:hidden` 字面，门禁恒绿假阴性；修正 = ⑫ 判据面统一剥注释（layout-chain-guard 同口径），复跑变异即红。此为本批 P-10 制度价值的直接实证（门禁存在 ≠ 门禁有效，R-19 口径）。

## 4. 自测摘要（门禁全绿亲跑，2026-12-23）

| 命令 | 结果 |
|---|---|
| `npx tsc --noEmit` | PASS（exit 0，零输出） |
| `node esbuild.mjs` | PASS（宿主 + webview 双 bundle，63ms） |
| `npm run verify:unit` | **64 文件 / 894 用例全绿**（批前基线 884 → +10 净增：header-status-display 16→19 + session-header-dropdown 32→39；composer-batch-a/visual-typography 零增减纯重锚；逐文件 `^\s*it\(` 计数核对 HEAD vs 现值——19/31/39/25） |
| `npm run verify:integration` | **8 文件 / 48 用例全绿** |

变异后完整性亲证：六轮变异逐轮 sha256 复原一致后，末轮全量复跑（tsc/build/unit 894/integration 48）全绿——工作区无变异残留。

## 5. FR 追溯（本批触面；判定载体注记 = 需求基线 v0.12 澄清 #23 口径域）

| FR | 修向 | 实现 | 断言锚 |
|---|---|---|---|
| FR-CHAT-08（状态指示，P0） | webview 头部状态行载体退役——运行状态可见性 = 发送钮双态（#77）+ 宿主 VS Code 状态栏双面承载；速度指示可见性 = 用量指示 hover title（#107 承接位）；run_state 协议与状态流转判定零改动 | chatPanel.ts:665-695 / main.ts:718-721, 1139-1149 / styles.css:286-288 | header-status-display ①（退役判据组）+ ⑤（tok/s 承接）+ composer-batch-a A-④（测量面语义原样）；FR-CHAT-08 判定域（状态流转/枚举）由 run_state 协议零改动 + ⑤ 段可见性断言兑底 |
| FR-CHAT-10①（内容列居中，P1） | 头部入列——`#header-col` 同源 `.content-col` 第四消费面（960px 居中链三列同基准；既有两列零改动） | chatPanel.ts:670 / styles.css:202-206 | header-status-display ②（.content-col 静态锚 + 三 col 同类链 + 左缘同基准推导锚） |
| FR-MOD-04（上下文用量指示，P1） | title 聚合面扩追加段（实时 tok/s——零数据面改动；用量百分比/三行聚合原样） | main.ts:1139-1149 | composer-batch-a A-④ + header-status-display ⑤；usage-row-rich ④ 三行基线零回退（idle 恒 3 行）绿 |
| #108 会话下拉（#86 交付面迭代——FR-SESS-02/06 消费面） | 条目 UI 收口/结构升级（switch_session/sessions_list/new_session 数据与行为面零改动） | styles.css:2103-2205 / main.ts:3017-3082 | session-header-dropdown ②③④⑤⑧⑨⑩ 既有 32 用例零删除全绿 + ⑫ 新增 7 |
| FR-CHAT-10④ 时间替代（消息时间戳面） | 零触碰（#108 次行相对时间 = 会话条目域非消息行域） | — | 既有 messages 断言全绿 |

真机 MANUAL 项留痕（jsdom 不可见面，#D-10/NFR 代理口径）：①#107 宽面板头部/消息/输入三列左缘对齐实机截图（自动兜底 = ② 静态锚 + 同类链结构锚）；②#108 展开态/高亮态/当前态三态实机截图（Issue 验收 1/5——自动兜底 = ⑫ 守卫族/结构/级联静态锚 + DOM 结构锚）；③状态点 5px 光学居中的真机观感复核。核验轮以 MANUAL 列遗留。

## 6. 偏差清单

1. **FR 追溯表落本任务单而非 docs/technical-design.md**：§4.4 交付物面原要求写入 technical-design.md，但本批写权限未含该文件（写域 = styles.css/main.ts/chatPanel.ts/test/本任务单）——FR 追溯以本单 §5 承载，technical-design.md FR 表（现值仍指向 webview 头部 status-line）留总调度同步（基线修订域，研发不越权）。
2. **「上轮 N tok/s」定格展示随状态行退役**（#107 正文仅明示「实时 tok/s 并入 title」）：定格**值**保留于 #79 信息卡（唯一消费面，零改动绿证）——若人类需 title 亦承定格段，留 #109 圆环 hover title 完整形态评估域（同源④ 联动位）。
3. **#108 实机根因未定案至像素级**：「无样式错位文本堆」的确定性复现需真机（jsdom 盲区第三例，Issue 自认嫌疑）；本批按 Issue 方案 1-4 全量落地 + 排除法收窄（方向 3 CSS 命中链断裂排除——语法面亲证），真机三态截图留 MANUAL 验收面。
4. **次行消息数 0 条不显示**（Issue 未枚举 0 条形态）：按 row.title 既有守卫同构（>0 才附段）——不杜撰「0 条消息」占位噪音，与 #107 同批人类噪音敏感方向一致。
5. **`.session-item + .session-item` 与 `.session-new-row` border-top 同值共存**：殿后动作行两条规则同值域（border-top 同 1px 同 token）——级联后者胜出且值恒等，无双线叠加面（视觉零差，注记留痕）。

## 7. 自检声明

- 写权限范围：webview/styles/styles.css、webview/main.ts、src/panel/chatPanel.ts、test/unit/*（4 文件）、docs/tasks/TASK-064-batchG3-header.md——`git status --short` 亲证改动面与授权一致，零越界（.vscode/ 为批前既有未跟踪目录，非本批产物）。
- 无 git commit/tag/branch/stash 写操作（子 Agent 纪律；产物留工作区由总调度收件）。
- 禁改协议域/render 消息域核对：src/panel/messages.ts 零 diff（switch_model/switch_thinking/sessions 族协议成员原样）；webview/render/* 零改动；hostActions.ts 零改动（③ 断言面原样绿证）。chatPanel.ts 仅模板写域（case 路由分支零触碰——session-header-dropdown ⑨ 协议锚绿证）。
- 「零裸色」纪律：styles.css 会话族规则区（:2103 后）注释 issue 号一律裸号书写（Issue 108——messages-toolcards :1778 起未剥注释扫描段的 #三位hex 误伤规避）；头部规则区（:215 前）沿用 Issue #107 带井号书写（该域不在任何未剥注释 hex 扫描段内——既有 Issue #83/#86 注释同域先例）；零裸色门禁（messages-toolcards/toolcards-batchC/design-tokens/session-header-dropdown ⑩）全绿亲证。
- Issue 正文权威复核：无 token 公共 GET 亲证（§0；两评论核阅无追加规格）；建号方根因分析与实态的两处偏差（.session-item-main 既有 min-width: 0 非缺口、「单行三段」实为既有两行结构）已在 §1.2 裁决注记 1 如实勘正，未据此缩水 Issue 方案交付面。
- P-10 变异六轮逐轮 sha256 核证 + 末轮全量门禁复绿（§3/§4）；轮 D 假阴性捕出即修（判据面剥注释），无恒绿门禁残留。
