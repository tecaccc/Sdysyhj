# 独立核验报告 ｜ 0e152f1（#208 会话列表改版，TASK-105）｜ 批 P13 r51（fresh context）

> **核验角色**：独立核验 Agent（fresh context——与研发/总调度零共享上下文）。**核验对象**：交付提交 `0e152f1`「feat(ui): #208——批 P13 会话列表入口迁移+弹层同宽(TASK-105·队列收官件)」（tag `ready-for-verify-r51`，annotated 双证亲证——主仓+克隆 `git cat-file tag` 同指 `0e152f142d071a41bed174fbfd5e47cd8bf2be3a`，type=commit，tagger 总调度 Agent 2026-12-31 22:51:27 +0800）；基线 = `9b03b3d`（0e152f1^，`git log` 亲证父提交）。**规格权威** = Issue #208 正文（匿名 REST 亲取 HTTP 成功，state=open——方案五条 + 实现注意坑册①~④ + 七条验收，全文亲读）；任务单 `docs/tasks/TASK-105-batchP13-sessionlist.md` 仅作待核验声明清单（不采信）。
> **执行环境**：`/tmp/sdysyhj-verify-r51/repo`（`git clone --no-hardlinks` 主仓 → `git checkout ready-for-verify-r51`，HEAD=0e152f1 亲证）+ `npm ci --prefer-offline --no-audit --no-fund` rc=0（首跑成功零重试；allow-scripts 2 包 warn 非错）。全部测试/变异在克隆内执行；主仓 `/data/workspace/Sdysyhj` 全程只读（唯一产物 = 本报告；git 零写、零 stage、零 stash，`git status --short` 全程仅 ` M .gitignore` 预存态）；未读 `.env`；禁 CPU 压力 worker；禁 MCP；变异 = /tmp 备份 → python 精准变异 → `node esbuild.mjs` 重生成 → 定向跑红 → `cp` 还原 + build + `sha256sum -c` 核证（发现并修正一处变异基线清单自误——见 §H 注）。

---

## 总结论：**PASS（无保留放行）**

**判据**：Issue #208 七条验收逐项代码事实亲读成立（①入口三件套+键盘等价+☰ 退役锄可执行源零命中；②弹层 y=JS rect.bottom+4px 接线+同 ICB 同一公式两消费点 grep 亲证+面板规格逐值 token 锚；③行四件结构+trail 三态显隐+9px steps(36) spinner；④键盘协议全链[开即高亮/环绕/Esc 还焦/Enter 选中]；⑤徽标 6px 琥珀 1.4s 脉动+计数入 aria-label；⑥✎→switch→rename_session 顺序链；⑦既有域回归+数据面唯一增量 stepPreview 字段级[协议计数 34/30/63 零漂移]）；四门禁净态绿（tsc 0 / build ✅ styles.css 重生成 4613 行逐字节=提交态 / unit **124 文件 1713 例**[= 基线 123/1687 + 新簿 1 文件 26 例恰增] / integration 48 例——预登记 flake 签名四判据定性[**基线 9b03b3d 同签名红亲证 = 预存**，见 §A/尾注①] / audit 0）；写域对账 = **26 文件 = 24 M + 2 A**（name-status 亲数）与派发令逐字一致、宿主最小面 `diff -- src/` 仅 chatPanel.ts+messages.ts 两文件、禁域（composer*/scrollbars/messages.css/extension.ts/bridge/render/demo/.gitignore）零触碰全空 diff 亲证；**红先义务时光复现亲证**（基线检出 + 新簿拷入盲跑 = **26/26 全红**——与 tag 自述「红先 26 例」逐字吻合，达「时光复现亲证」级）；**变异自证四向全咬合**（研发三向红全数复现[触发器属性摘除红 ×5 / 公式独立值红 ×1 / stepPreview 摘除红 ×4] + 自创 Esc 还焦摘除向红 ×1）；诚实降级三项定性成立（白名单纪律口径吻合 / ⋯ 无宿主通道防占位合理 / basename 档语义自洽）；split-guard 四面 pin 重锚（MAIN_TS **2931** 净 +3 余量 69 / TOTAL 6019 / STYLES 4613 / 12 模块守恒）+ 协议计数+守卫 **12/12** 绿。**本核验未发现实现缺陷**；观察项 7 项如实登记（见尾注），均不影响结论。

---

## §A 门禁净态（全部亲跑，克隆 0e152f1 tag 检出态）

| 门禁 | 命令 | 亲跑结果 | 研发自述（tag） | 一致性 |
|---|---|---|---|---|
| typecheck | `npx tsc --noEmit` | ✅ 零输出 0 错（rc=0） | tsc 0 | ✅ |
| build | `node esbuild.mjs` | ✅ rc=0（⚡ 292ms；media/main.js 1.5mb / main.css 97.4kb）；**styles.css 重生成 4613 行 sha256 `dd6f3182…` 与提交态逐字节一致**（构建后 `git status --porcelain` = 空——新鲜度成立；media/* 为 gitignore 构建产物不入提交，口径注记见尾注④） | ✅ | ✅ |
| unit | `npx vitest run test/unit` | ✅ **124 文件 / 1713 例全绿**（65.27s；= 基线 123 文件 1687 例[r50 口径] + 新簿 `sessionlist-entry-batchP13.test.ts` 1 文件 26 例——增量恰 26 亲数） | 1713 | ✅ |
| integration | `npx vitest run test/integration`（多轮） | ⚠️ **8 文件 / 48 例——净态顺序轮全绿 ×2（5.89s/5.93s）**，但同签名红绿翻转（tag 9 全量轮 7 红 2 绿 + 隔离轮 10/10 绿；红例 = `ui-golden-dom > golden-timing-interleave > 外部修改横幅出现…` / `Error: waitFor 超时：刷新确认 toast`）——**四判据定性 = 预存 flake 非本交付回归**（①同例同错误文本与 P10 预登记签名逐字一致；②同代码同负载窗顺序复跑绿[R4/R6]；③隔离复跑绿 10/10；④**基线 9b03b3d 同环境同签名红亲证 3/9 轮**——预存性铁证 + 零因果链亲读[toast 源 = piBridge.ts:628 零触碰域；本批宿主增量 stepPreview 尾读在该 fixture 会话列表 = 空 → 零增工作量]）。环境差如实登记（tag 7/9 vs 基线 3/9 红率不对称——尾注①） | 48 | ✅（绿态可达+预存定性；研发轮绿） |
| audit | `npm audit --no-fund` | ✅ found 0 vulnerabilities（rc=0） | 同 | ✅ |

## §B diff 写域对账（`git diff 9b03b3d..0e152f1 --stat`：26 文件，1741+/479−）

实际改动（name-status 亲数）：**A×2** = `docs/tasks/TASK-105-batchP13-sessionlist.md`（72 行任务单）/ `test/unit/sessionlist-entry-batchP13.test.ts`（585 行 26 例新簿）；**M×24** = `src/panel/chatPanel.ts`（+72/−12：stepPreview 尾读供给 + 触发器模板换形）/ `src/panel/messages.ts`（+4/−0：字段声明）/ webview 三件 `main.ts`（+5/−2）/ `sessionsMenu.ts`（+297/−141，387→543 净 +156）/ `headerMenus.css`（+232/−81）/ `styles.css`（+246/−81，生成物净 +165）/ `tokens.css`（+14/−0：580/650/.035em/影档/圆角档五 token）+ 17 份既有单测改锚（数量pin/结构锚重锚——断言强度不降，§J）。**与派发令「26 文件 = 24 M + 2 A」逐字一致**。**宿主最小面亲证**：`git diff --name-only -- src/` = **恰 chatPanel.ts + messages.ts 两文件**（载荷构造+字段声明，超面零命中）；**禁域零容忍亲证（全空 diff）**：`.gitignore` / `webview/styles/composer.css`·`composerInteractions.css`·`composerLayout.css`（composer* glob 0 命中）/ `scrollbars.css` / `messages.css` / `src/extension.ts` / `src/bridge/` / `webview/render/` / `demo/`——与任务单 §0「写域实际落面」声明（sessionView.ts 零触碰/messages.css/composer*/scrollbars 零触碰/demo 只读/git 零写）逐条吻合。主仓预存 ` M .gitignore`（demo/ 行）不在交付面（r49/r50 同口径沿登）。

## §C 入口迁移亲证（file:line）

- **触发器三件套**：chatPanel.ts:1531 `<span id="session-trigger" … role="button" tabindex="0" aria-haspopup="listbox" aria-expanded="false">` 内含 `#session-name` + `.session-chevron ▾` + `#session-badge`（aria-expanded 开合同步：sessionsMenu.ts:231（open 置 true）/ :219（close 置 false——语义先行收口注记））；新簿 ① 断言结构+开合同步（chatPanel.ts:1526-1530 换形注记块亲读）。
- **Enter/空格等价**：sessionsMenu.ts:463-490 触发器 keydown——空格恒开合（:472-477）；Enter 收态开（:478-481）/开态选中高亮行（:482-484）；preventDefault+**stopPropagation 显式在位**（:466-467/:471/:484 坑册②防「开了立刻又选中关掉」）。
- **stopPropagation[坑册②] 亲证**：新簿 ① Enter 例——document 级 spy `docKeys` 断言 `not.toContain("Enter")`（冒泡面显式中断亲测）+ `sent` 零 switch_session 派发（开即不被二次选中）；搜索框 keydown 同款三键全 stopPropagation（:326/:332/:339）。
- **☰ 退役锄（三面）**：① DOM 面——chatPanel 模板 `#btn-sessions` 按钮整块删除（diff −12 行亲读），`getElementById("btn-sessions")` = null（新簿 ① + session-header-dropdown :273 双簿断言）；② **可执行源面**——全仓 grep `btn-sessions` 命中全为退役注记/测试断言文本；新簿 :300 `execSource`（剥注释可执行源，#D-10 口径）五文件扫描零命中；③ 样式/测试锚面——headerMenus.css 规则域零 `#btn-sessions` 选择器。
- **头部三件形态**：触发器 + `.header-actions` = `["btn-new","btn-settings"]` 两钮（模板 :1538-1548；header-convergence:103 / input-area:568 / session-header-dropdown :275-276 三簿重锚 `toEqual` 精确序断言）。

## §D 弹层几何亲证（file:line）

- **同一公式两消费点 grep 亲证**：宽度公式字面 `width: calc(min(100%, var(--sd-chat-max)) - 24px)` 全源模块**恰两处**——composer.css:20（`#input-area` 输入卡）+ headerMenus.css:129（`.sessions-menu` 弹层）；逐字符相等（新簿 ② `widthOf(menu)).toBe(widthOf(input)` 字面等值断言）；styles.css 拼接副本双点同在。
- **同 ICB containing block**：`#input-area` position:absolute（composer.css:21）——body/#app-shell/#chat-main 零 position 声明亲证（grep 空）→ CB = ICB；`.sessions-menu` position:fixed（headerMenus.css:123）挂 #header（position:sticky messages.css:30——sticky 非 transform 族，fixed 子代 CB = 视口）→ **两者同视口/ICB**，窄/宽双口径逐项重合由同构造保证。
- **left 直接解析 + transform 让位论证**：headerMenus.css:128 `left: calc(50% - (min(100%, var(--sd-chat-max)) - 24px) / 2)` ≡ 输入卡 `left:50% + translate(-50%,0)`（composer.css:22-24 终态 .entered transform 亲读）同值域（数学：50% − W/2 恒等）；让位论证成立——sd-motion-in/out 弹层家族动效均声明 transform（headerMenus.css:427-440 `.sessions-menu` 专属 origin top + 位移变量亲读），translateX(-50%) 同属性互斥会动画期 X 跳位（任务单 §1 定夺留痕与实况一致）。
- **y = JS rect.bottom + 4px 接线[坑册①]**：sessionsMenu.ts:404-408 `positionSessionsMenu()`——`headerAnchorEl(#header).getBoundingClientRect()` → `style.top = Math.round(rect.bottom + 4)px`；open 面板单点先行调用（:410-412「y 内联定位先行（动效位移基面就位）」）；**锚定上下文在位亲证**：#header `position: sticky; top: 0; z-index: 30`（messages.css:18-37——零触碰域原值在位，本仓 `.chat-header` 等价物即 #header；CSS 兜底 `top: 4px` :124 注记「JS 到位前兜底」）；新簿 ② stub rect 33 → `style.top = "37px"` 亲测。
- **面板规格逐值**：radius `var(--sd-radius-popover)`=**12px**（tokens.css:230 新档）/ `max-height: min(360px, calc(100vh - 64px))`（:127）/ 影 `var(--sd-shadow-popover)` = **0 18px 48px 26%**（tokens.css:128 新档 color-mix 26% 黑）/ `overscroll-behavior: contain`（:126）/ `z-index: 40` 高 z 档（:133——Pendant z-95 同义注记）/ `overflow-y: auto`（:125）；新簿 ② 规格例逐值断言（token 值 + 规则源双锚）。

## §E 内容与嫁接层亲证（file:line）

- **搜索行过滤**：sessionsMenu.ts:66-69 搜索行骨架（⌕ + input，`value` 跨开合保持 :331-333）；过滤 :112-118 `title + (stepPreview ?? "")` 子串不区分大小写（query 空 = 全量——filterCommands 同口径）；input 事件 → 重估键盘面 + 行重建（:335-339）；CSS 透明边框 hover 显填充（headerMenus.css:141-168）；新簿 ⑥ 三例（结构/命中过滤+高亮重置/stepPreview 入滤域+零匹配注记）。
- **时间分组派生（零新协议）**：sessionsMenu.ts:120-136 `sessionTimeGroupLabel(modifiedAt, now)`——今天/昨天/7 天内/更早（modifiedAt 既有字段派生）；renderSessionRows :368-388 组序恒定（今天→昨天→7 天内→更早入桶序）+ 运行中置顶组（:357-367 #86 FR-SESS-06 + #202 聚合口径注记）；组容器 `role=group` + `aria-labelledby`（:360-366 #183 契约）。
- **行三结构**：buildSessionRow :255-309——`session-item-main`（`title-col`[标题 580 字重 ellipsis + 工作区次行] + `step` 步骤预览 **padding-inline-start: 15px** ellipsis）+ `trail`（条数 + ✎）；CSS 逐值（headerMenus.css:247-311：`--sd-font-title` 580 / ws muted sm 500 / step 15px 缩进 / trail opacity 0）；新簿 ③ 行四件结构例（children 类名序精确断言）。
- **trail 悬停动作**：`.session-item-trail { opacity: 0 }` → `:hover/.session-item-highlight/.session-item-active` 三态 `opacity: 1`（headerMenus.css:313-324）；新簿 ③ 规则源锚断言（jsdom 无 hover 面如实注记）。
- **9px steps(36) spinner**：`.session-item-spin` 9px×9px（headerMenus.css:327-332）display none → `.session-item-running` inline-block（:334-336）+ `animation: sd-spin var(--sd-motion-spin-cycle) steps(36) infinite`（:338-342 @media no-preference；键名 sd-spin 单源 messages.css:512 零触碰域）；行构建 running 类接线（sessionsMenu.ts:258-262）；idle 收敛新簿 ③ 亲测（run_state idle → 类摘除）。
- **#97 键盘第六实例**：sessionsMenu.ts:64 `new CommandMenuState()`（生产实例全仓恰 5：cmd/file/model/send-mode/sessions——计数口径注记见尾注②）；开即重估（openSessionsMenu :410-420：syncSessionsMenuEntries + 高亮默认首项）；**环绕**：commandMenu.ts:114-117 `(highlighted + delta + count) % count` 双向环绕；**索引时序恒定序[坑册③]**：close() 仅置 open=false **不动索引**（commandMenu.ts:104-106）+ move() 直接算环绕位 + 渲染期类应用——无「清高亮内含索引复位」路径（基线既有实现，本批零改动）；新簿 ④ 全链例（开即高亮首行 → ↓×4 至新建入口 → ↓ 环绕回首 → ↑ 环绕回末 → Esc 收起**还焦触发器** `document.activeElement === trigger()`）+ 触发器焦点链等价例。
- **#86 徽标迁触发器行**：`.session-badge` 6px（headerMenus.css:103-110）+ `.session-badge-running` = `--sd-warning`（琥珀，:112-113）+ `session-dot-pulse var(--sd-motion-pulse-cycle)` 脉动（:116-119——**1.4s** tokens.css:194 亲读）+ 未读实心 `--sd-accent`；updateSessionsBadge :158-176 运行优先单点 + 计数入触发器 aria-label（「会话列表（N 运行中，M 未读）」——不打开弹层也能感知）；新簿 ⑤ 两例（运行脉动类+aria / 完成未读实心+双段计数——快照差分联动保持）。
- **行内 ✎ → rename_session 通道链路**：renameSessionRow :316-326——当前会话短路（零 switch 直达 rename_session）；非当前行 = selectSessionRow after 钩子（:296 `post({kind:"rename_session"})`——**先 switch 后 rename 顺序锚** :303）；✎ 命中分路（click 冒泡面 closest 分派 :302-306）；宿主 QuickInput 既有通道（main.ts:1373-1374 直点改名监听退役注记——重命名唯一入口 = 弹层行内 ✎）；新簿 ⑤ 两例（顺序 indexOf 断言 + 短路零 switch 断言）。
- **#202 即时交换接入面**：selectSessionRow :287-293 `tryInstantSessionSwap(item.id)` 命中 → 头部名即时随切，未命中 → 冷路径 #165 占位通道——sessionView.ts **零触碰**（diff 亲证）既有 API 原样消费；session-view-batchP9 改锚 +10/−9 随批重锚全绿。
- **#183 a11y 三容器**：容器降 presentation + aria-label 摘除（sessionsMenu.ts:34-36）；内层 listbox（buildPanelSkeleton :372-374 role=listbox + aria-label="历史会话"）；运行/时间组 role=group 分节（:360/:375-381）；空态注记归容器层（mountEmptyNote :395-401）。

## §F 数据面增量核（file:line）

- **payload 字段声明 4 行亲读**：messages.ts:118-121 `stepPreview?: string`（SessionSidebarItem 可选字段——含「union 成员计数不变[protocol-members 门禁]」注记；#97~#100 时代 messageCount 同族先例口径）。
- **宿主供给链**：chatPanel.ts:200-204 两常量（`STEP_PREVIEW_TAIL_BYTES = 64 * 1024` 末 64KB 尾读窗 / `STEP_PREVIEW_MAX_CHARS = 80` 截断档）；:207-251 `readSessionStepPreview()`——statSync+openSync+readSync 尾窗读 → 行反向扫描 → `type === "message" && message.role === "user"` 判定 → content string / 数组 text 块拼接双态 → 空白折叠 `replace(/\s+/g," ")` → `firstLine(collapsed, 80)` 截断；payload 接线 :1490 `stepPreview: readSessionStepPreview(s.path)`（pushSessionsList 逐会话）。
- **降级路径三态亲证**：①无文件/读失败 → try/catch `return undefined`（:213-216 亲读——字段缺省省略）；②超限 → 新簿 ⑦ sess-l 亲测（320 字符 → `stepPreview.length === 81`[80+…] + `endsWith("…")`）；③空消息/零 user → 空行 `collapsed.length === 0` 续扫（:233）+ sess-e（仅 assistant）→ `undefined` 亲测；行渲染侧缺省不造行（sessionsMenu.ts:281-287 `stepPreview !== undefined && length > 0` 守卫）。
- **协议成员计数门禁**：`protocol-members-batchP8` + `webview-split-guard` = **12/12 绿**（定向复跑亲证 208ms）——HOST_MEMBERS_PIN **34** / WEBVIEW_MEMBERS_PIN **30** / SESSION_FIELD_PIN **63**（全量成员 sessionId 路由字段计数）零漂移；新簿 ⑦ 第三例独立双锄（messages.ts 源正则计数 34/30 + `stepPreview?: string;` 字面锚）——**字段级增量、零 union 成员变化**亲证成立。

## §G 诚实降级三项定性

- **① 行密度白名单微差两处**：`.session-item-main` gap **2→1px**（Pendant 实测 .sp-main gap 2——headerMenus.css:225-231 注记「白名单 2px 域外字面纪律」）+ 分组标签 padding **3px 10px 6px → xs(4px) 10px 6px**（:354-356 注记「3px 档系化 xs=4 裸档值清零哨兵」）。**白名单纪律口径核对成立**：visual-spacing 头注 :12-14「2px/3px 按总调度处置条款归 xs 4px 档，行内极窄语义 2px 白名单恰 3 处」——新增第 4 处 2px 字面即破哨兵（2px 白名单哨兵 = 恰 3 处超限即红，:66-68）；两微差均如实留痕任务单 §1 + CSS 注记，visual-spacing/visual-typography 计数 pin 随批重锚全绿（断言强度不降——精确计数等值断言 + 归因注记）。
- **② ⋯ 未实现（无宿主通道防占位）**：Issue 行形态描述含行尾 ⋯（Pendant 更多动作）；本仓无宿主动作通道——sessions 域 grep `⋯` 零命中亲证（行尾 = 条数 + ✎ 两件落地）；「防占位不实现」处置合理（无语义的装饰性按钮违反诚实交付纪律），任务单 §1 留痕「待后续动作通道建仓」——**定性成立**。
- **③ 工作区次行 basename 档**：宿主 `workspaceLabel = path.basename(this.cwd)`（chatPanel.ts:1441 既有 config 载荷，零新协议）；webview 捕获接线（main.ts:2617-2618 config 分支单点 + sessionsMenu.ts:30-33）；全路径未入协议——**增量唯一性约束**（数据面唯一增量 = stepPreview）下的诚实降级，任务单 §1 留痕在案。**核验员定夺**：会话列表本身按工作区作用域枚举（listSessions(cwd)）——逐行工作区恒同值，basename 档**语义自洽**（全路径逐行重复无信息增量）；若未来跨工作区聚合列表形态立项，届时以新 Issue 增量协议字段（本核验不建议现建——现状无消费缺口）。

## §H 变异自证（P-10——全部克隆内：/tmp/sdysyhj-verify-r51/mut-backup 备份 + sha256 manifest → python 精准变异 → `node esbuild.mjs` 重生成 → 定向跑 → `cp` 还原 + build + `sha256sum -c` 核证）

| # | 变异形态 | 定向跑结果 | 复现研发自述 |
|---|---|---|---|
| MUT-① | 触发器回退（chatPanel 模板摘 role=button/tabindex/aria-haspopup/aria-expanded 四属性——回退纯 span 形态） | **红 ×5**：①结构例 + ④键盘三例（触发器不可聚焦 → 焦点链断）+ ⑤✎ 非当前行例（还焦断言） | ✅ 触发器回退向红（tag「变异三向红」之一——入口迁移面咬合） |
| MUT-② | 公式独立值（headerMenus.css `.sessions-menu` width `24px → 32px`——与输入卡公式解耦） | **红 ×1**：②「宽/x 与底部输入卡逐项重合：同一公式字面」——`widthOf(menu)).toBe(widthOf(input)` 等值断言咬合 | ✅ 公式独立值向红（同宽构造面咬合） |
| MUT-③ | stepPreview 摘除（chatPanel pushSessionsList 删 `stepPreview: readSessionStepPreview(s.path),` 行） | **红 ×4**：⑦载荷字段 + ⑦截断档 + ③行四件结构（step 行不造）+ ⑥步骤预览入滤域——数据面唯一增量全链咬合 | ✅ stepPreview 摘除向红（数据面咬合） |
| MUT-④（**自创**） | **Esc 还焦摘除**（sessionsMenu.ts 搜索框 keydown Escape 分支删 `sessionsTriggerEl.focus()`——#97 还焦语义面） | **红 ×1**：④「开即高亮首行…Esc 收起还焦触发器」——`document.activeElement === trigger()` 断言咬合 | 自创（派发令建议向「Esc 还焦摘除[还焦断言红]」采纳并咬合） |

**还原核证**：每向变异后 `cp` 备份还原 + `node esbuild.mjs` 重生成 + `sha256sum -c` 六文件（chatPanel.ts/sessionsMenu.ts/headerMenus.css/styles.css/media/main.js/media/main.css）全「成功」×4 轮；终局定向复跑 = **79/79 绿**（新簿 26 + split-guard 7 + protocol-members 5 + session-header-dropdown 41）+ `git status --porcelain` = 空 + 零 stash。
**变异基线清单自误发现与修正（如实留痕）**：首轮 manifest 捕获的 media/main.js/main.css 哈希为**基线轮次遗留产物**——根因亲证：`ui-golden-dom.test.ts:65` beforeAll `execFileSync(esbuild.mjs)` 自行重建 bundle（冻结 bundle 构建注记 :62-65），而 media/* 为 gitignore 产物**不随 git checkout 还原**——基线检出跑 integration 后 media 停留基线构建态；修正 = 以 tag 态重建后重捕 manifest（六文件核证全绿）。附带亲证：**esbuild 构建确定性成立**（同源连跑双次同哈希 `5fe8f315…`/`6813da6b…`；并发三门禁同跑亦同哈希）。

## §I 红先证据核验（时光复现亲证）

**方法**：克隆内 `git checkout 9b03b3d`（基线检出 HEAD 亲证）→ 新簿自 /tmp 拷入（tracked 随检出移除，拷回即实现前盲测态）→ `npx vitest run test/unit/sessionlist-entry-batchP13.test.ts` → 删除拷入件 → `git checkout ready-for-verify-r51`（HEAD=0e152f1 复证，status 干净）。

**结果**：**26/26 全红**（Failed Tests 26 亲数）——①入口六例全红（基线 DOM = ☰ 钮形态，#session-trigger 不存在）+ ②几何三例（零规则/零接线）+ ③行结构/分组四例 + ④键盘三例 + ⑤徽标/✎ 四例 + ⑥搜索三例 + ⑦载荷/截断/协议字段三例（stepPreview 字段缺 + 源字面锚失配）——**与 tag 自述「红先 26 例」逐字逐例吻合** ✓。**定性**：达「基线检出 + 新测试文件时光复现」级（强于「自述+变异等效佐证」线，r50 §I 同构口径）；单提交交付历史时序本身仍留待定性（尾注⑦）。
**任务单留痕完整性**：TASK-105 §0/§1 断点骨架与实现定夺**已回填**（写域实际落面/五定夺收工补注记在案）；**§2 验证清单勾选框未勾 + §3 交付证据「待回填」**（交付数字仅载 tag message——1713/48/12/12/三向红/26 例）——与批 P12 TASK-104「§3~§6 回填」惯例相比为**留痕完整性缺口**（登记尾注③，非功能缺陷；红先与门禁数字均经本核验独立证实成立）。

## §J 交付物完备性（FR 追溯/门禁表/tag 双证/守恒面）

- **tag 双证**：主仓 + 克隆 `git cat-file tag ready-for-verify-r51` 同指 0e152f1（annotated，tagger 总调度 Agent）——tag message 六项自述（1713/48/tsc 0 + 协议计数守卫 12/12 / 变异三向红 / 红先 26 例 / 字段级增量零成员变化 / 四坑册防复发 + 宿主最小面）**逐项亲证一致**（§A~§H）。
- **main.ts 净 +3 留痕核**：numstat +5/−2 = 净 +3（import 扩容 +1 / workspaceLabel 捕获 +2 / 直点改名监听退役 −1 / 退役注记 +2——diff hunk 逐行亲读）；`wc -l` = **2931** = MAIN_TS_LINES pin（批 P13 重锚注记「2928 → 2931…余量 69」亲读）——3000 红线余量 **69** 算术亲算 ✓。
- **split-guard 四面 pin**：MAIN_TS 2931（✓）/ TOTAL 5860→**6019**（main +3 + sessionsMenu +156——Issue 208 整体换形非纯搬迁 sessionView #202 先例口径注记在案）/ STYLES 4448→**4613**（+165 = tokens +14 + headerMenus 净 +151——wc -l 亲数 ✓）/ STYLE_MODULES 12 项零演化；7/7 绿（含于 §A 1713 例 + §H 定向复跑）。
- **sessionsMenu 800 行红线**：387 → **543**（+156——不拆定夺留痕 §1；余量 257 算术成立）。
- **改锚断言强度不降亲证**：session-header-dropdown（btn() 锚迁 #session-trigger + **新增** role/tabindex/#btn-sessions null/六字段 payload 含 stepPreview 断言——净增强）；header-convergence/input-area（两钮精确序重锚）；visual-typography/visual-spacing/visual-color-weight/visual-motion/design-tokens（计数 pin 精确重锚 + 归因注记——580/650/.035em 三新 token 入 design-tokens pin 族）；popover-family/popup-reopen-aria/model-menu/file-menu/session-view（锚面随迁）——无 toBeGreaterThan 类放水形态，逐 diff 亲读。
- **FR 追溯**：FR-SESS-06（单活动会话运行置顶——orderedSessions 置顶组保持）/ FR-SESS-07（外部修改横幅——零触碰回归绿）/ Issue 七条验收↔新簿七 describe 1:1 映射（§C~§F）；翻案面 #86（载体迁移语义保持：徽标+aria 计数）/ #108（行形态升级：状态点/✓/相对时间退役 → 新三行形态——CSS 退役注记在案）处置与 Issue 正文一致。

---

## 尾注（发现/偏差/待定性——如实全列）

**发现汇总**：**无实现缺陷发现**（未发现验收标准域或真实用户路径缺陷；七条验收代码事实逐项成立 + 四向变异咬合 + 红先时光复现 26/26 逐字命中 + 协议计数/守恒/守卫全绿）。

**观察项/偏差（非缺陷，如实登记）**：
1. **integration flake（预登记签名，四判据定性成立）**：`ui-golden-dom > golden-timing-interleave > 外部修改横幅…「waitFor 超时：刷新确认 toast」`——与 P10 预登记签名逐字一致；本核验环境 tag 态 9 全量轮 7 红 2 绿 + 隔离 10/10 绿（同代码红绿翻转 = 非确定性实证）；**基线 9b03b3d 同环境同签名红 3/9 轮亲证（预存铁证）**；零因果链亲读（toast 源 = piBridge.ts:628[零触碰域] / refresh 路径未触 / 本批宿主增量 stepPreview 尾读在该 fixture 会话列表为空[listSessions 作用域 = 临时 cwd 编码目录不存在]零增工作）。**如实登记环境差**：tag 红率（7/9）高于基线（3/9）——归因假说 = bundle 增长（media/main.js 1.53MB 含新 sessionsMenu+CSS）使 ui-golden-dom beforeAll 自建 bundle + jsdom eval 在 8-worker 并发下更耗时、时序窗（50ms watcher 周期/5s toast）更易触限——**统计性观察非因果实证**（待定性，不影响四判据定性成立与绿态可达结论；建议后续批沿 P-23/P-10 口径继续观察）。
2. **「第六实例」计数口径注**：Issue #208 正文与交付注记称 #97 键盘「CommandMenuState 复用**第六实例**」，但生产实例全仓亲数 = **5**（cmd/file/model/send-mode/sessions——sessionsMenu.ts:64 即第五实例；基线 9b03b3d 同文件注记原为「第五实例」，本批随 Issue 措辞改称第六）——最合理解释 = 搜索框键盘链与触发器键盘链两消费面并入计数口径；**复用语义与键盘协议功能面不受影响**（CommandMenuState 同源复用+环绕/高亮/Esc 还焦全链亲证成立），文字级偏差登记。
3. **任务单 §2/§3 留痕完整性缺口**：验证清单勾选框未勾 + §3 交付证据「待回填」——数字仅载 tag message（且经本核验独立证实全部成立）；与批 P12 任务单「§3~§6 回填」惯例不一致（TASK-104 同构对照）；建议总调度批次惯例义务提醒（非缺陷，红先/门禁/写域证据链完备性由本报告补齐闭环）。
4. **media/* 产物口径注**：`media/main.js`/`media/main.css`/`media/*.map` 为 .gitignore 构建产物（.gitignore:3-5 亲读）——**不入提交**（26 文件 diff 零 media 项）；本批新鲜度证据 = **styles.css（tracked 生成物）重生成逐字节 = 提交态**（`dd6f3182…`）+ esbuild 同源连跑确定性亲证；integration 面冻结 bundle 由 `ui-golden-dom.test.ts:62-65` beforeAll 自行重建（execFileSync esbuild.mjs）——「构建产物随测试自证」机制在案。r50 报告「media/main.css sha256 与提交态一致」口径实为跨会话构建确定性互证（media 本不在提交内），本报告如实修正表述。
5. **主仓 media/ 外部写入观察（异常信号不丢弃）**：主仓 `/data/workspace/Sdysyhj/media/main.js`/`main.css` 于本核验窗口内 23:05:40 被重建（哈希 = tag 源确定性构建输出 `5fe8f315…`/`6813da6b…`）——**亲证非本核验会话所为**（两路径分属不同块设备 64770/64768 + 不同 inode + 本会话全部构建 cwd = 克隆内相对路径——物理不可能写入主仓）；推断 = 交付会话/总调度侧的构建动作遗留；主仓 git 状态全程不受影响（` M .gitignore` 预存态恒定，media 为 ignored 产物）——登记备案，无需处置。
6. **像素级验收面 = MANUAL 移交**（任务单 §2 同口径，处置一致）：弹层几何「逐项重合」与面板规格的**像素级**复核（侧栏/宽双模式实机）——jsdom 无渲染引擎不可亲证；本核验以「同一公式字面等值断言 + 同 ICB containing block 亲证 + y 内联定位接线亲读 + 规格逐值 token 锚」承载（机制与形态面等效断言），真机像素复核 = MANUAL 项如实移交（r50 尾注③同构口径）。
7. **红先时序待定性**：单提交交付形态历史时序不可独立取证；本核验以时光复现 26/26 红逐字命中 tag 自述补强至「时光复现亲证」级，时序本身仍留待定性（不影响已断言红面成立）。

**待定性汇总**：①（flake 环境分布/放大归因——统计性）/ ⑥（真机像素面——MANUAL 移交口径在案）/ ⑦（红先时序）——均不影响验收标准已断言面的成立；②③④⑤ 为口径/留痕注记非待定性。

**结论重申**：**PASS（无保留放行）**。Issue #208 交付实质成立：入口迁会话名称触发器（三件套 + Enter/空格等价 + stopPropagation 防双处理[坑册②] + ☰ 退役锄三面零残留）+ 弹层同输入卡同 ICB 同一公式同宽（left 直接解析让位动效族 transform + y=JS rect.bottom+4px[坑册①锚定上下文 #header sticky 原值在位] + Pendant 面板规格逐值 token 化）+ 弹层内容（搜索行过滤/时间分组 modifiedAt 派生零新协议/行三结构 580+工作区+15px 缩进步骤预览/trail 悬停三态/9px steps(36) spinner）+ 嫁接层全保留（#97 键盘全链含 Esc 还焦[坑册③恒定序构造性成立] / #86 徽标 6px 琥珀 1.4s 迁触发器行 / ✎→rename_session 顺序链 / #202 即时交换 / #183 三容器）+ 数据面唯一增量 stepPreview（64KB 尾读 + 80 字符截断 + 三态降级 + 协议计数 34/30/63 零漂移双锄）；五门禁净态绿（124/1713、48 绿态+预存 flake 四判据定性、tsc 0、audit 0、styles 守恒新鲜度）+ 写域 26 文件（24 M + 2 A）零越域宿主最小面 + 变异四向咬合 + 红先时光复现 26/26 逐字命中 + split-guard 四面重锚余量口径全亲算；无实现缺陷，观察项 7 项如实登记均不影响结论。#208 会话列表改版批次交付验收通过，批 P13 队列收官。

**实际用时**：约 40 分钟墙钟（预算 60 分钟；含 npm ci、五门禁 + integration 11 全量轮 + 隔离轮 + 基线对照 9 轮、26 文件 diff/name-status/numstat 对账、Issue #208 正文 REST 亲取、sessionsMenu.ts 543 行 + headerMenus.css + tokens + chatPanel/messages 全文走查、四向变异含备份/还原 sha256 ×4 轮核证、基线时光复现 26 红、flake 因果链深挖（含 media 产物机制发现）、报告撰写）。
