# TASK-058 ｜ 批次 E（队列末批）：#86 会话头部下拉 + #87 排版舒适度五项收尾

> 来源：人类批次 E 指令（队列末批，fresh context）；Issue #86/#87 正文为权威规格（研发时无 token 公共 GET 复核，2026-12-24 拉取全文核对）。
> 执行：研发 Agent（本会话）｜写权限：webview/main.ts、webview/styles/styles.css、src/panel/chatPanel.ts（模板改造授权先例）、test/、本任务单（grep TASK-058 零命中亲证后建——`grep -rn "TASK-058" -l . | grep -v node_modules` 空）。
> 预算：90 分钟｜无 git commit、禁平台写操作（Issue/台账零写——总调度收件后裁决）。

## 1. 逐项裁决注记（建号规格 → 实现裁决，file:line 亲证）

### #86 会话列表收敛为头部下拉

| 项 | Issue 正文规格 | 裁决与落点 |
|---|---|---|
| ① 侧栏退役 | `#session-sidebar` 整体退役（模板节点/head/list/toggle/`.collapsed` 图标条态/`SIDEBAR_NARROW_QUERY` 420px 断点种子/`sidebarUserToggled`/`sidebarCollapsed` 状态机/matchMedia 守卫全退役） | **全量落地**：模板 `chatPanel.ts:649-672`（aside 块删除，`#app-shell` 单列——`#chat-main` 独占唯一子节点）；`main.ts:178-190`（sidebarEl/toggleEl/listEl/SIDEBAR_NARROW_QUERY/sidebarUserToggled/sidebarCollapsed 六面全删，替换为 sessionsBtnEl/sessionsMenuEl/sessionBadgeEl 三引用）；`main.ts` applySidebarCollapsed/toggle 监听/matchMedia 载入种子三块整体删除（原 :2884-2901 区域）；styles.css 侧栏节整体重写为会话头部下拉节（:2013 起）。退役判据 = session-header-dropdown.test.ts ①（DOM 零存在 + 三源可执行 grep 零命中 + 420px/matchMedia/collapsed 状态机零残留，#D-10 去注释口径——注释性退役注记不计） |
| ② 头部会话钮 | `#btn-sessions`（#73 规格 28×28 + SVG「列表」形 + caret），位置 `session-name` 之后 | **落地**：`chatPanel.ts:659-662`——`.header-actions` 首位按钮（session-name 之后语义位；#73 28×28 几何由 `.header-actions button` 家族规则承载零新增规格），SVG 双 path（列表三线 + 下展 caret），徽标点 span 殿后 |
| ③ 会话面板 | 弹层家族规格复用（`--sd-popover-bg`/`--sd-shadow`/bottom→**头部向下锚 top: calc(100%+4px)**）；条目 = 名称/相对时间/状态点（运行中脉动/未读实心/置顶 Running 组）+ 当前态勾选；数据源 sessions_list/SessionFileWatcher 零改动；点击条目 = 既有 switch_session 派发 + 面板收起；外点/Esc 收起 + 焦点归位 | **落地**：`#sessions-menu`（`chatPanel.ts:671`，role=listbox，弹层殿后挂 `.header-actions` 末位——#model-menu 同口径）；CSS `styles.css` `.sessions-menu`（top calc(100%+4px) 头部向下锚 + right:0 + min-width 240px + max-height 320px 滚动 + 家族 bg/shadow/border-strong/z-index 20）；`.header-actions { position: relative }` = 弹层定位祖先（.input-bottom 同构）。行结构 `buildSessionRow`（main.ts:2958-3002）：名称/相对时间/状态点（session-dot 家族，脉动 keyframes 改名 session-dot-pulse）+ 当前态 ✓（`.model-item-check` 家族标记复用 + aria-selected）+ 置顶 Running 分组标签 |
| ④ 键盘协议 | ↑↓ 选中（面板 listbox 语义）+ Enter/Esc + 焦点归位 | **落地**：CommandMenuState **第五实例**（main.ts:2887，#97 协议——#85 send-mode-menu 同构）：触发钮焦点保持型 ↑/↓ 环绕高亮（含新建入口行）+ Enter 选中（click 同源单源 selectSessionRow）+ Esc 就地收起 + 外点收起（handleSessionsMenuDismiss）；开面板即估键盘面（syncSessionsMenuEntries），数据刷新重估（高亮重置首项——model-menu 同口径），↑/↓ 重渲染不重估（高亮位保持——renderSessionRows 纯视觉面与 sync 分离） |
| ⑤ 新建入口 | 批次任务单口径（面板内新建入口） | **落地**：`.session-new-row` 殿后分隔位（border-top subtle），click/Enter → `newBtn.click()` **同源单源派发**（disabled 守卫/beginNewSessionFeedback/post new_session 复用 #btn-new 既有监听体，零旁路）；键盘序含该行（哨兵 `SESSION_NEW_COMMAND = "__new__"`） |
| ⑥ 徽标点补偿 | 运行中=脉动点/完成未读=实心点，aria-label 带计数「会话（N 运行中，M 未读）」 | **落地**：`updateSessionsBadge`（main.ts:2909-2927）——运行优先单点（session-badge-running 脉动 --sd-warning / session-badge-unread 实心 --sd-accent），`hidden` 属性显隐；aria-label 动态拼段「会话列表（1 运行中，2 未读）」；挂点 = sessions_list 快照 + run_state 翻转（renderSessions:3048 恒联动，关面板也不丢感知）。注：单活动会话架构（FR-SESS-06）下运行中计数域 = {0,1}，Issue 示例「2 运行中」为多并发口径泛型（本架构不可达，断言按 0/1 域） |
| ⑦ 协议零改动 | sessions_list/switch_session/new_session/SessionFileWatcher/QuickPick（#73 口径）全零改动 | **落地**：协议域/hostActions/render 消息域零触碰（写权限纪律遵守）；session-header-dropdown.test.ts ⑨ 三通道源码锚（messages.ts 成员 + chatPanel case 分支 + 双向派发行）+ ⑤ 真实 PiBridge/FakeRpcClient 切换链（#46 吞并继承）+ ⑧ watcher 实时更新（创建/删除/重命名 2500ms 轮询）+ QuickPick 四面锚 |
| ⑧ 壳层简化 | `#app-shell` 单列回归（#chat-main 独占） | **落地**：`#app-shell` flex-direction: column（styles.css:2022 附近），唯一子节点 #chat-main（jsdom 结构断言）；body 旧列布局注释同步（styles.css:185） |

### #87 排版舒适度五项

| 项 | 亲证现状（建号时） | 裁决与落点 |
|---|---|---|
| ① font-size-adjust | 全仓零（grep 亲证） | **body + #input 双锚 0.5**（styles.css:178/:823——Issue 方案节字面起步值；「三平台实测微调值」= 真机项，本研发环境无三平台渲染面，0.5 起步值入位 + 任务单留痕待真机核校）。**裁决注记：mono 继承拦截**——font-size-adjust 为继承属性，body 全站口径会拖入代码区（等宽字体 aspect≈0.55 → 0.5/0.55≈91% 缩码，违背 Issue「代码区（mono 族）不设（等宽字体无此问题）」边界）→ 24 处 `font-family: var(--sd-font-mono)` 载体规则逐一显式复位 `font-size-adjust: none`（代码区字号保持宿主 editor 口径）；测试侧计数对锁（mono 载体数 24 == 复位数 24，漂移即红） |
| ② font-synthesis | 全仓零（grep 亲证） | **body 一次性 `font-synthesis: none`**（styles.css:181——禁合成粗体/斜体，缺字重时宁可渲染 400；恰一处断言） |
| ③ 字距铺开 | `--sd-letter-spacing: 0.01em` 定义在位但应用仅 1 处（.message-body，grep 亲证） | **新铺 13 处**（时间戳 `.message-time`/状态行 `.status-line`+`.usage-line`/卡头 status `.toolcard-status`+`.toolcard-elapsed`/节标签 `.toolcard-section-label`+`.session-group-label`+`.model-group-label`/徽标 `.paste-badge`+`.model-item-chip`+`.toolcard-group-count`+`.settings-scope-badge`/会话行时间 `.session-item-meta`）→ 应用面 1→14，**Issue 下限锚 ≥8 + 精确计数 14** 双锚 |
| ④ UI 行高分档 | 仅 `--sd-line-height-body: 1.7` 一档应用 1 处（grep 亲证） | **两 token 入 :root**：`--sd-leading-ui: 1.4` + `--sd-leading-compact: 1.45`（styles.css:33-36）；铺开：ui 档 7 处（chips `.att-chip`/`.steer-chip` + 钮文本 `.model-selector` + 菜单行 `.cmd-item`/`.model-item`/`.send-mode-item` + 动作行 `.session-new-row`）+ compact 档 3 处（列表条目 `.session-item`/`.queue-item`/`.draft-item-text`）；正文 1.7 既有档零回退（双联断言保持） |
| ⑤ UI 字重 500 | `--sd-font-medium` 应用仅 1 处（.settings-row-label；medium+semibold 合计 9 处——Issue「9 处」口径复核吻合：1+8） | **新铺 8 处**：菜单行名 `.send-mode-item-label`/条目名 `.session-item-title`/`.session-new-label` + 钮文本 `.model-selector` + chip 文本 `.att-chip`/`.steer-chip` + 队列/草稿条目 `.queue-item-text`/`.draft-item-text` → medium 计数 1→9；正文与描述文本保持 400（裸 font-weight 数字清零哨兵保持） |
| reduce-motion 交互 | — | **无涉注记**：五项均为静态排版属性（零动画/过渡/时长面），与 prefers-reduced-motion 降级域零交互——无新增降级块属预期非缺项（visual-typography #87 节头注留痕） |

**visual-* 计数面重锚清单（归因精确重锚，零放宽——逐面 #86/#87 归因注记入断言标题与注释）**：
visual-typography（sm 37→36/md 22→21/semibold 8→7：#session-sidebar-title/toggle 随侧栏退役；medium 1→9：#87 铺开；letter-spacing 计数锚新增 14）、visual-motion（MOTION_TOKENS 3→2 与 move 消费 1→0/token 零定义：move 档随侧栏唯一消费面退役；:active 18→17、:focus-visible 22→21：折叠钮退役 + .sidebar-item→.session-item 改名；reduce 断言随迁改名）、visual-spacing（xs 77→72/spaceSum 114→109：侧栏七处 xs 消费随规则退役；50% 圆 1→2：.session-badge 补偿点新增；.sidebar-item/-main/-dot 三锚改名不改值）、visual-color-weight（hover-fill 清单 19→17 与声明计数 19→17：折叠钮/条目两 hover 面退役——迁移面会话行 hover/键盘高亮走菜单族 selection 口径（.cmd-item 同构）；.sidebar-item-active→.session-item-active 改名）、popover-family（家族 4→5 + 投影 4→5：.sessions-menu 入族 + 头部向下锚 top 变体新锚）、design-tokens/file-menu（投影计数 4→5 双锄同锚）、header-convergence/header-status-display/input-area（头部两钮→三钮重锚）。

## 2. P-09 退役收尾双清单（#86 侧栏形态退役）

**① 删除完备性核对（grep 残留面判据）**：
- `#session-sidebar`（及 head/list/toggle 子 id）：DOM/CSS/JS 三源**可执行面零命中**（session-header-dropdown.test.ts ①，#D-10 去注释口径——chatPanel.ts/main.ts/styles.css 退役注记中的旧载体提及不计）；
- 420px 断点种子 + matchMedia 守卫：main.ts 可执行源零命中（`"(max-width: 420px)"`/`matchMedia`/`sidebarCollapsed`/`sidebarUserToggled` 四负锚）；
- `.collapsed` 图标条形态：styles.css 零命中（`session-sidebar.collapsed` 负锚）；
- `--sd-transition-move` token：随侧栏 width 过渡唯一消费面退役同步删除（:root 零定义 + 零悬空引用 + 零消费——visual-motion 重锚负锚三面）；reduce-motion 块 `#session-sidebar { transition: none }` 随规则删除；
- 旧类名 `.sidebar-item/-main/-title/-meta`/`.sidebar-dot(-running/-unread)`/`.sidebar-group-label`/`.sidebar-empty`：全仓可执行源零命中（随迁改名 .session-*，styles.css grep 亲证仅退役注记提及）；
- 「门禁全绿」不构成删除完备性证据（P-09 条款）——本清单以 grep 判据 + 断言负锚双面留痕。

**② 被删测试的能力去向声明**：
- `session-sidebar-narrow.test.ts`（2 例）整体删除：**能力随形态退役**（420px 断点折叠默认——窄面板折叠形态不复存在，无替代形态即无替代用例；断点种子/matchMedia 零残留负锚迁入 session-header-dropdown.test.ts ① 承接退役完备性面）；
- `session-sidebar.test.ts`（20 例）→ `session-header-dropdown.test.ts`（32 例）**迁移改写**（Issue #86 验收 7 口径）：①结构→①退役+头部下拉结构；②首帧载荷→②面板行结构（开面板口径）；③状态点三例→③同语义迁移（开面板断言）；⑤切换三例（真实桥/#46 吞并/失败路径）→⑤同语义全量迁移；④watcher 四例→⑧同语义迁移；⑥QuickPick→⑨四面锚迁移；⑦CSS 契约→⑩弹层家族/行/状态点/降级新口径。新增面：④键盘协议（#97 第五实例）、⑦徽标点联动、⑪新建入口行为、协议零改动锚。

## 3. 交付自测摘要（四门禁全绿亲跑，2026-12-24）

| 门禁 | 命令 | 结果 |
|---|---|---|
| 类型 | `npm run typecheck`（tsc --noEmit） | ✅ 零错误 |
| 构建 | `npm run build`（esbuild 双 bundle） | ✅ extension.js 118.5kb + media/main.js 686.9kb |
| 单测 | `npm run verify:unit` | ✅ **61 文件 837 用例全绿**（含新 session-header-dropdown 32 例 + #87 静态锚 9 例 + 弹层变体 1 例；净 +20：新增 42 例/退役 22 例迁移收口） |
| 集成 | `npm run verify:integration` | ✅ 8 文件 48 用例全绿 |

## 4. FR 追溯表（本批触面）

| FR | 实现文件:位置 | 说明 |
|---|---|---|
| FR-SESS-01 新建会话 | chatPanel.ts:659（#btn-sessions 邻位 #btn-new 既有）+ main.ts:3010-3036（selectSessionRow → newBtn.click 同源）+ main.ts:1306-1310（既有监听体零改动） | 头部钮 + 面板新建入口双入口，new_session 协议原样 |
| FR-SESS-02 历史列表 | main.ts:2958-3047（buildSessionRow/renderSessionRows/renderSessions）+ chatPanel.ts:671（#sessions-menu）+ pushSessionsList（chatPanel.ts:622-633 零改动） | 列表（标题/相对时间/消息数 title）+ 点击切换；载体侧栏→头部下拉，数据链零改动 |
| FR-SESS-03 继续会话 | ⑤ 用例链（真实 PiBridge.switchSession + session_reset 权威承接） | 语义零改动（断言面迁移） |
| FR-SESS-06 单会话工作模式 | main.ts:2898-2905（orderedSessions 置顶排序）+ :2909-2927（徽标运行计数 0/1 域） | 运行中置顶分组 + 徽标单点呈现 |
| FR-SESS-07 外部修改 | ⑧ watcher 三例迁移 + external_change 路由零改动 | 数据链零改动 |
| FR-CHAT-08 状态指示 | header 区零语义改动（三钮重锚）；#86 不动状态行 | 回归面 |
| FR-CHAT-06 插话模式 | 未触碰（#85 交付面回归——send-mode-combobox 全绿） | 边界遵守 |
| NFR 排版舒适度（#69 体系收尾） | styles.css :33-36（行高分档 token）/178-181（size-adjust/synthesis）/823（#input）+ 13 处字距 + 7+3 处行高 + 8 处字重 | 五项逐项静态锚 + 计数精确重锚 |

## 5. 设计偏差清单

1. **font-size-adjust mono 复位 24 处**（Issue 未明示）：继承属性全站口径会拖入代码区缩码（~9%），违背「代码区不设」边界 → 逐 mono 载体规则显式 `none` 复位 + 计数对锁防漂移。偏差理由 = Issue 边界语义优先于字面「不设」（不设 = 代码区不参与归一，非放任继承缩码）。
2. **--sd-transition-move token 退役**（Issue 未提及）：move 档唯一消费面 = 侧栏折叠宽过渡，随 #86 退役成死 token → 按 P-09 删除完备性同步退役（:root 删行 + visual-motion 三面负锚）；复活须走新 Issue。
3. **会话行 hover/键盘高亮走 selection 选中态**（侧栏时代 = hover-fill）：迁移面入菜单族口径（.cmd-item/.model-item/.send-mode-item 同构——send-mode-menu 注记「hover/键盘高亮 = selection 选中态」先例）；hover-fill 计数面 19→17 重锚归因。
4. **新建入口入 listbox 键盘序**（任务单口径，Issue 正文未涉面板内新建的 ARIA 形态）：role=option + 哨兵 `__new__` 入 CommandMenuState 条目集——单键盘协议族口径（菜单行/动作行同 listbox 语义）；语义偏差接受度 = 与 #97 协议先例一致。
5. **运行中徽标计数 0/1 域**：Issue 示例「会话（2 运行中，1 未读）」为泛型文案；单活动会话架构（FR-SESS-06）下运行恒 ≤1，aria 拼段按实际域（1 运行中，N 未读）。
6. **面板内新建走 newBtn.click() 同源**（非直调 post）：复用 #btn-new 监听体单源（disabled 守卫/Issue #46 反馈/派发三面零旁路）。
7. **`#btn-sessions` 位 = .header-actions 首位**（Issue「session-name 之后」）：actions 集群首位即紧邻 session-name（同排语义位）；弹层锚定 .header-actions（position:relative）+ right:0（窄面板防溢出——300px 面板 240px 菜单 left 锚会右溢 140px）。

## 6. P-10 变异自证（≥1/项，8 轮全红；/tmp 备份→变异→定向跑→还原，逐轮 sha256 核证，当轮还原完毕再进下一变异）

| # | 变异（注入演练） | 定向跑 | 红 | 还原核证 |
|---|---|---|---|---|
| 1 | 「侧栏复活」chatPanel.ts 模板恢复 `<aside id="session-sidebar">` | session-header-dropdown | 3 红（① 退役判据：DOM/可执行源/单列） | sha256 一致 ✓ |
| 2 | 「撤键盘导航」main.ts 触发钮 keydown 去 ↑/↓ 接线 | session-header-dropdown | 2 红（④ 环绕/焦点） | sha256 一致 ✓ |
| 3 | 「去徽标联动」updateSessionsBadge 运行分支恒假 | session-header-dropdown | 3 红（⑦ 徽标点/aria 计数） | sha256 一致 ✓ |
| 4 | 「去 font-size-adjust」body/#input 两锚移除 | visual-typography | 1 红（#87 ①） | sha256 一致 ✓ |
| 5 | 「去 font-synthesis」body 声明移除 | visual-typography | 1 红（#87 ②恰一处） | sha256 一致 ✓ |
| 6 | 「字距铺开回退」抽 10 处新铺（14→4 跌破 ≥8） | visual-typography | 2 红（#87 ③计数+代表面） | sha256 一致 ✓ |
| 7 | 「行高分档回退」两 token+全部应用移除 | visual-typography | 2 红（#87 ④定义+铺开计数） | sha256 一致 ✓ |
| 8 | 「字重铺开回退」#87 新铺 8 处移除（9→1） | visual-typography | 2 红（#87 ⑤计数+代表面） | sha256 一致 ✓ |

脚本与备份：`/tmp/p10-round.sh` + `/tmp/mut{1..8}-*.py` + `/tmp/TASK-058-mut-*.bak`（仓库零污染，变异态 sha256 与基线差、还原态 sha256 与基线同——每轮输出留痕）。

## 7. 遗留与手工项（UI 手工 checklist + 证据类型；同 FR 自动兜底 TC 在位）

1. **#86 验收 5「窄面板（300px）实测：聊天列全宽、头部三钮不溢出（截图留痕）」**：jsdom 无布局引擎 → 手工项（真机截图证据）；自动兜底 = ① 单列结构断言 + 弹层 max-width:100%/right:0 锚（10⑩）+ 头部三钮结构断言。
2. **#87 验收 1「三平台同字号渲染一致观感（截图对照）」**：无三平台渲染面 → 手工项（截图对照证据）；自动兜底 = ① 双锚 + mono 复位对锁（#87 ①节）。三平台实测微调值（0.5 起步后调）留待真机核校——调值须走新 Issue（字面锚在位即红）。
3. 深浅主题回归：token 全走既有体系（10⑩ token 纪律断言 + design-tokens 全绿）——真机双主题目检属常规发版面。

## 8. 稳定性

时序敏感断言零新增（键盘/徽标/渲染均同步确定性路径）；watcher 轮询用例沿用 fake timers 冻结时基（既有口径）；本批无 flaky 面（单次全绿 + 变异轮定向跑 8 次复绿）。
