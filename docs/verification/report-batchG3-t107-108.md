# 批 G3 独立核验报告（d3c0e5b：#107 头部列化+状态行退役 / #108 会话下拉收口 · TASK-064）

## 0. 证据头

| 项 | 值 |
|---|---|
| 核验对象 | 交付提交 `d3c0e5b`（feat(ui): #107/#108——批 G3 头部域双件(TASK-064)），基线 = `d3c0e5b^` = `34f59db` |
| 执行环境 | `git clone --no-hardlinks /data/workspace/Sdysyhj /tmp/sdysyhj-verify-r19/repo` → `git checkout ready-for-verify-r19`（tag → d3c0e5b，`git status --porcelain` 空）；依赖 `npm ci --prefer-offline --no-audit --no-fund` 一次成功（无回退） |
| 纪律基线 | 主仓 /data/workspace/Sdysyhj 零写入（全部执行在 /tmp 克隆）；变异 = /tmp 备份→改→定向跑→还原，逐轮 sha256 核证；零平台写操作（Issue 正文无 token 公共 GET） |
| 权威规格 | `api.github.com/repos/tecaccc/Sdysyhj/issues/107` / `issues/108`（两 Issue 均 open，正文全文亲拉存 `/tmp/sdysyhj-verify-r19/issues-full.md` + issue107/108.json；首发查询 Anthropics/Sdysyhj 得 404，按 TASK-064 §0 留痕的仓主 tecaccc 修正后取得） |
| 宣称不采信原则 | TASK-064 自测计数、commit 报文、简报计数全部当宣称，门禁/基线/逐锚全部命令亲跑亲读（见下各节留痕） |
| .vscode 面注记 | d3c0e5b 含误提交 `.vscode/settings.json`（内容 = `{"sdysyhj.fontSize": 15}` 本机 IDE 态，亲读）；非代码面按简报忽略不计入判读；修正链亲证：`273cd2d`（chore: .vscode 出库 + .gitignore 防再犯）在仓内在案 |
| 核验时间预算 | 90 分钟内完成（实际 ~55 分钟，含 5 轮变异 + 1 探针 + 基线 worktree 复跑） |

---

## 1. 门禁表（A 面——全部亲复跑）

| 命令 | 宣称 | 亲跑结果 | 判定 |
|---|---|---|---|
| `npx tsc --noEmit` | PASS | exit 0，零输出 | ✅ |
| `node esbuild.mjs` | PASS | PASS（71ms，宿主+webview 双 bundle） | ✅ |
| `npm run verify:unit` | 64 文件 / 894 用例 | **64 文件 / 894 用例全绿** | ✅ 计数精确吻合 |
| `npm run verify:integration` | 48 用例 | **8 文件 / 48 用例全绿** | ✅ 计数精确吻合 |
| 裸跑 `npx vitest run` | —（研发自测表未列） | **72 文件 / 942 用例全绿**（= 64+8 文件、894+48 用例，口径自洽） | ✅ |
| `npm audit`（全量口径） | — | found 0 vulnerabilities（exit 0） | ✅ |
| `npm audit --package-lock-only`（P-12 供应链巡检条款口径） | — | found 0 vulnerabilities（exit 0） | ✅ |

**净增计数独立复核**（不采信研发算术）：
- 逐文件 `it(` 计数 HEAD vs 基线亲跑：header-status-display **16→19**（+3）、session-header-dropdown **32→39**（+7）、composer-batch-a **31→31**（纯重锚）、visual-typography **25→25**（纯重锚）→ 净增 +10；
- 批前基线独立复现：worktree 检出 `34f59db` 亲跑 `npx vitest run test/unit` = **64 文件 / 884 用例全绿** → 884+10=894 算术成立（宣称「批前基线 884」为真）。

---

## 2. 逐 Issue 独立取证（B 面）

### 2.1 Issue #107（头部内容列化 + 状态行整行退役）

**① #header .content-col 三列同基准（亲读对齐链）**
- `src/panel/chatPanel.ts:670`：`<div class="content-col" id="header-col">` 在位，包裹单行 `.header-row`（session-name/会话钮/新建/设置四元素全在列内）；
- `styles.css:207-211`：`.content-col { max-width: 960px; margin-left:auto; margin-right:auto; width:100% }` 单源规则零新增（注释补记「#107 头部入列：同源第四消费面」——第四消费面零新 CSS 亲证）；
- `styles.css:217-222`：`#header` 本体保留 `padding: var(--sd-gap)` + `border-bottom: 1px solid var(--sd-border)` 全宽底边线，零 max-width（宽度收口在内层 col——面板级分隔线与列级对齐分层，Issue 方案 1 字面）；
- 左缘同基准推导：`#header` 与 `#messages` 同 `padding: var(--sd-gap)` 亲读（styles.css 两规则块各自命中）→ 同 padding + 同 960px col + 同 margin auto = 左缘恒重合；
- 断言面：header-status-display ② 5 锚全绿（.content-col 静态锚 / 三 col 同类链 DOM / 行入列 / 左缘同基准推导锚 / 底边线全宽 + #header 零 max-width 负锚）。

**② 状态行整行退役（可执行源 grep 逐条判读）**

全源亲 grep `status-line` / `statusLine` / `refreshStatusLine` / `STATE_TEXT`（src/ + webview/ + test/）逐条判读：

| 命中位 | 判读 |
|---|---|
| `webview/main.ts:718` | 注释性退役注记（「STATE_TEXT 拼段面与 refreshStatusLine() 随 #status-line DOM 全删」）✅ 非可执行 |
| `webview/styles/styles.css:286-288` | 注释性退役注记（.status-line 规则本体已删，注记留位）✅ 非可执行 |
| `test/unit/header-status-display.test.ts`（6 处） | 测试断言锚本体（判据文本 + `expect(src).not.toContain(...)` 负锚）——守护面在位，预期命中 ✅ |
| `test/unit/composer-batch-a.test.ts:331` / `visual-typography.test.ts`（4 处） | 【#107 重锚】归因注释 ✅ 非可执行 |
| `src/panel/chatPanel.ts` | **零命中**（模板第二行 + #status-line 整删亲证，diff 亲读 `-<div class="header-row">…-<span id="status-line"`） |
| 构建产物 `media/main.js` | 零命中（refreshStatusLine/STATE_TEXT）——消费链编译面全灭 |

→ **验收 2（status-line/refreshStatusLine 全源零命中，注释性退役注记除外）成立**。

**③ 运行状态可见性裁决验证（发送钮双态 + 宿主状态栏双面承载；run_state 协议零改动）**
- 发送钮双态承载（#77 面）：`refreshSendEnabled()` 亲读在位——`sendBtn.classList.toggle("running", running)` 双态单源 + running 态 aria-label「停止」语义原样；
- 宿主状态栏承载：`src/extension.ts` 零 diff 亲证（`STATE_LABELS` + `refreshStatusBar` 原样在位，`statusBar.text = …STATE_LABELS[state]` 亲读）——webview 头部状态行退役后运行态可见性双面承载成立，TASK-064 裁决注记 2 的判定域亲证无缩水；
- run_state 协议零改动：`src/panel/messages.ts` 零 diff（见 §2.3）；main.ts 中 RunState 枚举/状态机零触碰（diff 内 `-const STATE_TEXT: Record<RunState, string>` 为展示映射表删除，枚举与判定逻辑零增删）；setRunState 仅双挂点改写为 `usageEl.title = usageTitleText(...)`（diff 亲读）。

**④ tok/s 并入用量 title + #79 信息卡定格值零改动**
- `webview/main.ts` usageTitleText 亲读：`if (isRunning() && liveSpeed !== null) lines.push(`生成速度：${formatSpeed(liveSpeed)} tok/s`)`——running + 实测非空才附段，无测量不闪 0；三行聚合基线原样（tokensLine/当前模型/会话，title 追加段不吞并）；
- 翻转重聚双挂点亲读：setRunState（段可见性随态翻转）+ handleUsageInfo（liveSpeed 当拍实测后覆盖重聚，「refreshUsage 先行重聚的是旧拍值，此处覆盖」注记在位）；
- 定格值零改动：`frozenSpeed` 保留，唯一消费面亲读 = renderUsageCard「上轮速度」行（main.ts:1201-1203）；`test/unit/usage-detail-card.test.ts` 零 diff + 11/11 全绿亲跑——#79 信息卡内容零改动绿证成立（TASK-064 偏差清单 2 的「定格值保留」为真）；
- idle 后不留段语义：header-status ⑤ + composer A-④「running→idle 段即撤」断言亲读在位并全绿。

### 2.2 Issue #108（会话下拉条目布局收口 + 两行卡式结构）

**① 行级 min-width:0 守卫族（四级亲读）**
- `.session-item`：**新增** `min-width: 0` + `overflow: hidden`（基线零守卫亲证——diff `+min-width: 0; +overflow: hidden`）；
- `.session-item-main`：新增 `overflow: hidden`（其 `min-width: 0` 为基线既有在位——研发裁决注记 1 对建号方初判的勘正属实）；
- `.session-item-title-row`（新规则）：flex 行 + `min-width: 0`；
- `.session-item-title`：新增 `flex: 1` + `min-width: 0`（overflow/ellipsis/nowrap 三件套基线既有保持）；
- `.session-item-meta`：新增 `overflow: hidden` + `text-overflow: ellipsis`（基线零截断亲证）；
- ⑫ 守卫族断言四级锚全绿（min-width/overflow 字面量静态锚，#105 同款纪律）。

**② 两行卡式结构（亲读 + 0 条不杜撰）**
- `webview/main.ts` buildSessionRow 亲读：row = [`.session-dot`, `.session-item-main`]；main = [`.session-item-title-row`, `.session-item-meta`]；title-row = [会话名, 当前 ✓（仅 active）]——主行状态点+名+勾、次行时间+消息数与 Issue 方案 2 字面一致；
- ✓ 迁主行亲证（基线为行级末位垂直居中跨两行 → 现 title-row 尾部同行）；既有断言 `querySelector(".model-item-check")` 后代选择器语义不变（session-header-dropdown ② 全绿佐证）；
- 次行消息数：`item.messageCount > 0 ? `…· N 条消息` : 相对时间`——**0 条不杜撰段**亲读在位，⑫ 专设守卫用例（计数清零帧 → 次行独占时间）全绿。

**③ 条目分隔线**：`.session-item + .session-item { border-top: 1px solid var(--sd-border-subtle) }` 新增亲读；`.session-new-row` 既有 border-top 同值域亲读（殿后动作行同值共存，无双线叠加面——研发偏差清单 5 注记核实）。

**④ 状态点对齐 + #86 色系零改动**
- `.session-dot` 新增 `align-self: flex-start` + `margin-top: 5px`（光学居中推导注记在位：title 行盒 ≈17px，(17−8)/2≈4.7→5px）；
- **#86 色系/尺寸/语义零改动亲证**：`.session-dot-running`（`background: var(--sd-warning)` + pulse 动画）、`.session-dot-unread`（`background: var(--sd-accent)`）、`@keyframes session-dot-pulse` 三块基线↔HEAD 逐字节 diff **IDENTICAL**（width/height 8px 不动）。

**⑤ containing block 联动复核（列化后 .header-actions 定位祖先不变）**
- `.header-actions { position: relative }` 亲读在位（styles.css:245，#86 注记原样）；
- `#header` / `.header-row` / `.content-col` 三规则亲读零 `position` 声明 → 列化引入层不产生新定位祖先，#sessions-menu 的 containing block 仍 = .header-actions（弹层殿后挂位不变）；
- `.sessions-menu` 规则基线↔HEAD **IDENTICAL**（min-width 240px / popover 家族规格零改动——研发裁决注记 4 的「max-width:100% 弹层宽判据不动」亲证）；
- ⑫ containing block 联动复核锚（静态 + 挂载 DOM 双面：menu 父节点 className=header-actions + 殿后位 lastElementChild）全绿。

### 2.3 协议纪律（禁改域零触碰亲证）

`git diff d3c0e5b^..d3c0e5b -- src/panel/messages.ts src/bridge/ src/panel/hostActions.ts webview/render/` → **空输出（零触碰）**。

全量触面 = 9 文件：`.vscode/settings.json`（非代码，忽略）/ `docs/tasks/TASK-064-batchG3-header.md` / `src/panel/chatPanel.ts` / `webview/main.ts` / `webview/styles/styles.css` / 4 个 test/unit 文件——与研发 §7 写域声明一致，无越界文件。switch_session/sessions_list/new_session 数据与行为面零改动（buildSessionRow 仅渲染域重构，session-header-dropdown ⑨ 协议锚全绿佐证）。

---

## 3. 变异自证（C 面——/tmp 备份→变异→定向跑→还原，逐轮 sha256 核证）

基线 sha256（变异前亲录，全部还原后复核一致）：
```
704d2c82…  src/panel/chatPanel.ts
c7abc5af…  webview/main.ts
cfa4dabb…  webview/styles/styles.css
```

| 轮 | 变异（亲做） | 定向跑 | 红捕获 | 宣称对照 | 还原核证 |
|---|---|---|---|---|---|
| A（研发轮复现） | 「状态行复活」：chatPanel.ts 模板恢复 #status-line 第二行 | header-status-display | **2 红**（DOM 零存在 + 模板源零命中） | 宣称 2 红 ✅ 精确吻合 | sha256 复原一致 → 19/19 绿 |
| C（研发轮复现） | 「tok/s 断链」：usageTitleText 去 running 段 | header-status-display + composer-batch-a | **5 红**（⑤ 承接锚 1 + A-④ 4） | 宣称 5 红 ✅ 精确吻合 | sha256 复原一致 → 50/50 绿 |
| E（研发轮复现·净坍缩口味） | title-row 嵌套坍缩（title 直挂 main + ✓ 迁回行级，重接线完整） | session-header-dropdown | **1 红**（⑫ 结构锚） | —（红数口味依赖，见 E2） | sha256 复原一致 → 39/39 绿 |
| E2（研发轮复现·断链口味） | titleRow 创建链删除但 isActive 分支仍引用（active 渲染运行时断链） | session-header-dropdown | **18 红** | 宣称 18 红 ✅ **精确复现** | sha256 复原一致 → 39/39 绿 |
| G（**自创**） | 「0 条杜撰段复活」：messageCount 守卫摘除（恒附「· N 条消息」） | session-header-dropdown | **1 红**（次行消息数守卫锚） | —（自创轮） | sha256 复原一致 → 39/39 绿 |
| D（研发轮复现·**假阴性反证双跑**，见 §3.1） | 「守卫回退」：.session-item 去 min-width:0 + overflow:hidden（**注释保留**） | session-header-dropdown | **1 红**（四级守卫锚，剥注释口径） | 宣称修正后 1 红 ✅ | sha256 复原一致 → 39/39 绿 |

**E/E2 裁注**：研发「18 红」为断链口味（titleRow 未接线 → active 会话渲染运行时炸 → 下游 16 用例连带红）精确复现；本核验自选的净坍缩口味（重接线完整回退结构）仅 1 红——两种口味均被门禁捕获（红数是突变口径函数，非门禁弱点）。**全部 6 轮红捕获达成，无恒绿逃逸**。

### 3.1 假阴性反证双跑（轮 D 判据修正验证——留痕）

**同一变异态**（.session-item 守卫声明删除、注释文本保留——注释内含「行级 min-width:0 + overflow:hidden」字面）双口径对比亲跑：

| 口径 | 判据形态 | 亲跑结果 | 判读 |
|---|---|---|---|
| 现行口径（剥注释） | `css.replace(/\/\*[\s\S]*?\*\//g, "")` 后取规则块字面 | **1 红**（min 宽守卫族锚 ×） | 修正后判据确实红 ✅ |
| 研发修正前口径（注释命中） | 复刻探针（raw CSS 不剥注释，规则块内字面命中）——临时 test 文件用毕即删 | **1 绿**（`Tests 1 passed`，日志 mut-D-commenthit.log） | **假阴性机制实证**：删声明后注释文本仍命中 `min-width:\s*0` / `overflow:\s*hidden` 字面，门禁恒绿 |

→ 研 TASK-064 §3 轮 D 自述（「守卫断言初版以未剥注释 CSS 取判据……门禁恒绿假阴性；修正 = 判据面统一剥注释，复跑即红」）**亲证为真**；「门禁存在 ≠ 门禁有效」的 P-10 制度价值实证成立。探针测试文件已删除，工作区无残留。

**变异后完整性亲证**：六轮+探针全部还原后，末轮全量复跑 tsc（PASS）/ build（PASS）/ unit **894** / integration **48** 全绿 + `git status --porcelain` 空 + 三文件 sha256 与变异前基线逐字一致。

---

## 4. 对抗回归（D 面——定向复跑全绿）

| 文件 | 亲跑结果 |
|---|---|
| header-status-display | 19/19 绿 |
| session-header-dropdown | 39/39 绿 |
| composer-batch-a | 31/31 绿 |
| visual-typography | 25/25 绿 |
| popover-family | 绿（并入下条总数） |
| model-menu-keyboard | 绿（并入下条总数） |
| usage-detail-card | 11/11 绿（零 diff 独立复跑） |
| **合计** | **7 文件 / 147 用例全绿** |

**重锚面 diff 亲读判「精确重锚非放宽」**：
- **header-status 16→19 载体重写逐条归宿清点**：③ 命令通道 3 用例 + ④ 行盒 28px 4 用例**原样保留**（逐题名比对一致）；⑤ 底部模型钮 2 用例原样 + tok/s 1 用例载体迁移（statusLine 文本 → usage title，测量语义[样本差/不闪 0/零增量/格式契约/历史重放零污染]逐条保位）；基线 8 条状态行时代断言被 ① 退役判据组 4 条**更强判定吸收**（DOM 零存在+恰一行 > 原「零派发计数」；模板源零命中 > 原「零监听」；CSS 规则本体零存在 > 原「cursor/hover 子面」）；基线用例 1「click/dblclick 零派发」随元素整体消解（裁决注记 4——判据升级非语义放宽，文件头注记在案）；② 列化锚 5 条全新。**零静默丢失**。
- **session-header-dropdown 32→39**：+7 = ⑫ 全新（结构/守卫族/分隔线/级联/状态点对齐/containing block/0 条守卫）；②⑧ 仅 3 处 meta 文本重锚且**精确 pin**（「2 分钟前 · 1 条消息」逐字）；**既有 32 用例零删除**（diff 无 `-it(` 行）。
- **composer A-④ 31→31**：5 用例载体迁移语义保位，「完成定格」重锚为「段即撤」——与 #107 方案 2 字面（title 只承实时段）+ #79 信息卡定格值保留裁决一致，非放宽（定格值消费面 11/11 独立绿证兜底）。
- **visual-typography 25→25**：sm 36→35（.status-line 退役）+ 字距 14→13 两处**精确现值锚**保持（回退即红）、下限锚 ≥8 不动；md 18 基线即 18（题名算术勘误 21→18 为陈旧标题修正，expect 值双侧同为 18——非本批实值变化）。

---

## 5. P-08 上游监视（E 面）

| 项 | 亲跑结果 |
|---|---|
| 在册版本 | package.json / package-lock `@earendil-works/pi-coding-agent` = **1.8.0** |
| registry latest | `npm view @earendil-works/pi-coding-agent version` → **1.11.0**（与在册登记值一致，**无新跳变**） |
| audit | 全量 + --package-lock-only 双口径 **found 0** |

---

## 6. NFR 留痕（F 面——jsdom 不可见面，列 MANUAL 真机批）

| # | MANUAL 项 | 自动兜底锚 |
|---|---|---|
| 1 | 宽面板头部/消息/输入**三列左缘对齐**观感（#107 验收 1 实机截图） | ② .content-col 静态锚 + 三 col 同类链 + 左缘同基准推导锚 |
| 2 | 会话下拉**展开态/高亮态/当前态**三态观感（#108 验收 1/5 实机截图——「无样式错位文本堆」根因 jsdom 盲区第三例，真机方可定案至像素级） | ⑫ 守卫族/结构/级联静态锚 + DOM 结构锚 |
| 3 | 状态点 5px 光学居中观感 + **状态行退役后运行态可感知性**观感（宽面板 idle/running 双态实机） | 发送钮双态 #77 面 + 宿主状态栏承载 + ⑤ title 段断言 |

---

## 7. 纪律自证

1. **主仓零写入**：全部命令在 `/tmp/sdysyhj-verify-r19/repo` 克隆内执行；/data/workspace/Sdysyhj 仅作 clone 源，无任何写操作。
2. **变异纪律**：六轮 + 探针全部 /tmp 备份→变异→定向跑→还原；每轮 sha256 变异指纹留痕、还原后与基线逐字一致（§3 表内逐轮记录）；末轮全量门禁复绿 + porcelain 空。
3. **零平台写操作**：Issue 正文经无 token 公共 GET（issues/107、issues/108 拉取为只读）；唯一正式产物 = 本报告。
4. **不采信自述落实**：宣称计数（894/48/884+10/16→19/32→39/变异红数 2-5-18-1）全部亲跑复核——除 E 轮红数口味依赖性（§3 裁注，非宣称失实）外全部吻合；TASK-064 三项裁决注记（①定格段随载体退役 ②运行态双面承载 ④零监听用例退役为判据升级）均亲读代码面+测试面验证成立。
5. **基线 worktree 复跑**：34f59db 基线 884 用例独立 worktree 亲跑（跑毕即删，worktree list 复核仅余主克隆）。
6. **.vscode 面处置**：按简报忽略（非代码面）；修正链 273cd2d 亲证在案。

---

## 8. 总结论

# **PASS**

- 门禁六面（typecheck/build/unit/integration/裸跑/audit 双口径）亲跑全绿，宣称计数（64 文件 894 / 48 / 批前 884+10）全部独立复现精确吻合；
- #107/#108 全部验收判据在代码面 + 断言面亲证成立：三列同基准对齐链、状态行整行退役（可执行源零残留，残留全为注释/测试锚）、tok/s title 承接 + #79 定格值零改动、四级 min-width 守卫族、两行卡式结构 + 0 条不杜撰、分隔线、#86 色系逐字节零改动、containing block 联动复核通过；
- 协议纪律零触碰亲证（messages.ts/bridge/hostActions/render 全零 diff）；
- 变异自证 6 轮全红捕获（含自创轮），**假阴性反证双跑成立**——轮 D 修正后判据确实红、修正前口径同变异态恒绿，研发「假阴性自查修正」宣称为真；
- 对抗回归 7 文件 147 用例全绿，重锚面判读为精确重锚非放宽（零静默丢失）；
- P-08 无新跳变（lock 1.8.0 / registry 1.11.0），audit 双口径 0；
- 遗留 = 3 项 NFR MANUAL 真机批（§6）——不构成 FAIL 因素（jsdom 盲区为 Issue 正文自认 + 任务单预告的留验面，自动兜底锚在位）。

**给总调度的注记（非阻断）**：①研发 E 轮宣称 18 红为「断链口味」精确值（本核验 E2 复现），净坍缩口味仅 1 红——后续任务单若引用该红数宜注口味；②technical-design.md FR 表仍指向已退役的 status-line 载体（TASK-064 偏差清单 1 已如实登记为总调度同步域，非本批可写域）。
