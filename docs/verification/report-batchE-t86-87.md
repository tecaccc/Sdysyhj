# 批次 E 队列末批（#86/#87，TASK-058）独立核验报告

## 1. 证据头

| 项 | 值（全部亲证） |
|---|---|
| 核验对象 | 交付提交 `fbce1ccbabc10ea4e2a706a6cef875c1b9ed8dc6`（`feat(ui): #86/#87——批次 E 队列末批(TASK-058)`） |
| 基线 | `fbce1cc^` = `c2e5fd330da5a6fd07f38ce05ac1dbf59015a8f8` |
| 执行环境 | /tmp 克隆（`git clone --no-hardlinks /data/workspace/Sdysyhj` → `git checkout ready-for-verify-r15`，`git status --porcelain` 空**亲证**）；主仓 /data/workspace/Sdysyhj **零触碰** |
| 工具链 | node v24.19.0 / npm 11.17.0 / TypeScript 7.0.2 / vitest 5.1.0；依赖 `npm ci --prefer-offline --no-audit --no-fund` 一次成功（无回退） |
| 权威规格 | Issue #86/#87 正文（无 token 公共只读 GET，HTTP 200，标题/状态/全文已落 /tmp/sdysyhj-verify-r15/issue8{6,7}-body.md） |
| 研发自述处理 | TASK-058 全文**仅作裁决注记参考**，其一切计数/结论均未采信、逐项独立复跑复核 |
| 核验时间 | 2026-12-22 14:45–15:05 CST（约 20 分钟，预算 90 分钟内） |
| 纪律 | 全部命令亲跑、全部锚点亲读；变异走 /tmp 备份→改→跑→还原逐轮 sha256 核证；零平台写操作（仅公共只读 GET ×2）；唯一正式产物 = 本报告 |

---

## 2. 门禁亲复跑（A）

| 门禁 | 命令 | 亲跑结果 | 宣称对照 |
|---|---|---|---|
| 类型 | `npm run typecheck` | ✅ 零错误（0.97s） | ✅ 一致 |
| 构建 | `npm run build` | ✅ dist/extension.js 121300 B（=118.5 KiB）+ media/main.js 703425 B（=686.9 KiB），tree 零污染 | ✅ 一致（118.5kb/686.9kb） |
| 单测 | `npm run verify:unit` | ✅ **61 文件 / 837 用例全绿**（21.4s） | ✅ 一致 |
| 集成 | `npm run verify:integration` | ✅ **8 文件 / 48 用例全绿**（5.2s） | ✅ 一致 |
| 裸跑 | `npx vitest run`（无路径参数） | ✅ 69 文件 / 885 用例全绿（= 61+8 / 837+48 恰合） | ✅ 一致 |
| audit 双口径 | `npm audit` / `npm audit --omit=dev` | ✅ 均 `found 0 vulnerabilities` | ✅ 一致 |

**基线算术独立复核**（git worktree 于 `fbce1cc^` 亲跑）：基线单测 = **62 文件 / 817 用例全绿** → 交付 = 817 − 22（退役）+ 42（新增）= 837、62 − 2（删）+ 1（增）= 61、**净 +20** —— 与研发「净 +20：新增 42 例/退役 22 例」算术**逐项吻合**。

---

## 3. 逐 Issue 独立取证（B）

### 3.1 Issue #86：会话列表收敛为头部下拉

规格来源：Issue #86 正文（亲取）。以下全部为本人独立命令取证。

**(1) `#session-sidebar` 退役完备性（可执行源 grep 零命中——逐条判读）**
- 全源 grep `session-sidebar`（src/ webview/ test/）：可执行源（chatPanel.ts / main.ts / styles.css）命中 **5 处，逐一判读全部为注释性退役注记**：
  - `chatPanel.ts:655`：HTML 注释 `<!-- Issue #86：…侧栏整体退役… -->`（模板头部说明）——注记，不计；
  - `main.ts:178`：`//` 行注释（节头）——注记，不计；
  - `styles.css:106 / :185 / :2013`：`/* */` 块注释（move token 退役注记 / 单列回归注记 / 节头注记）——注记，不计。
- 判据测试自证：session-header-dropdown.test.ts ① 以去注释可执行源（`execSource`）断言三源零命中（该文件 32 用例亲跑绿）。
- 420px 断点种子 / matchMedia 守卫 / 状态机：`grep "max-width: 420\|matchMedia\|SIDEBAR_NARROW\|sidebarCollapsed\|sidebarUserToggled\|applySidebarCollapsed" webview/main.ts` → **零命中亲证**。
- `.collapsed` 图标条态 / 旧类名 `.sidebar-item|-main|-title|-meta|/-dot|/-group-label|/-empty`：styles.css/main.ts/chatPanel.ts 可执行源 **零命中亲证**（grep 仅注释行）。
- `#app-shell` 单列：模板 `#chat-main` 为 `#app-shell` 唯一子节点（chatPanel.ts:649-650 亲读）；CSS `#app-shell { flex-direction: column }`（styles.css:2028-2030 亲读）；jsdom 结构断言绿。

**(2) 头部会话钮 + 会话面板结构**
- `#btn-sessions`（chatPanel.ts:662-666 亲读）：aria-haspopup=listbox / aria-expanded / SVG 双 path——列表三线 `M2.5 4.25h7 M2.5 8h7 M2.5 11.75h5` + 下展 caret `M10.9 9.1l2 2 2-2`；**徽标点 `<span id="session-badge" class="session-badge" hidden>` 殿后**；位置 = `.header-actions` 首位（紧邻 `#session-name`，三钮序 会话→新建→设置）。
- `#sessions-menu`（chatPanel.ts:671）：role=listbox、aria-label=「历史会话」、hidden 初值、弹层殿后挂 `.header-actions` 末位（#model-menu 同口径）——模板亲读 + ①/② 用例绿。

**(3) CommandMenuState 第五实例（恰五实例亲数）**
- `grep "new CommandMenuState()" webview/main.ts` → **恰 5 实例**：sendModeMenu(:1350) / fileMenu(:1570) / cmdMenu(:1927) / modelMenu(:2009) / **sessionsMenu(:2887)**。sessionsMenu 为第五实例，注释明示 #97 先例第五实例、#85 同构。

**(4) 键盘协议（#97 同款，亲跑）**
- ④ describe 3 用例亲跑绿：↑/↓ 首尾双向环绕（含新建入口行哨兵 `__new__`）/ Enter 选中与行 click 同源单源（selectSessionRow）/ Esc 就地收起 + 焦点保持触发钮 / 外点收起（handleSessionsMenuDismiss）/ aria-expanded 随开合同步。开面板即估键盘面（syncSessionsMenuEntries），↑/↓ 重渲染不重估（renderSessionRows 纯视觉面）——main.ts:2876-3095 实现体亲读。

**(5) 徽标点运行计数 0/1 域**
- main.ts:2916-2921 亲读：`if (running) parts.push("1 运行中")` ——运行段**字面恒 "1"**（单活动会话 FR-SESS-06 架构域 {0,1}）；⑦ describe 3 用例断言 aria 拼段「会话列表 /（1 运行中）/（N 未读）/（1 运行中，M 未读）」全绿亲跑。研发裁决注记（Issue 示例「2 运行中」为多并发泛型口径、本架构不可达、按 0/1 域断言）与实现及 Issue 正文方案 5 语义一致。

**(6) 协议零改动（git diff 亲证）**
- `git diff fbce1cc^..fbce1cc -- src/panel/messages.ts src/panel/hostActions.ts src/bridge/ webview/render/` → **0 行 diff 亲证**（sessions_list/switch_session/new_session/SessionFileWatcher/QuickPick 全零触碰）。
- 本批 src/+webview/ 实触文件恰 3 件：chatPanel.ts（模板）/ main.ts / styles.css——全部在 TASK-058 声明写权限内；无越权文件。
- ⑨ 协议三通道源码锚 + QuickPick 四面锚（`sdysyhj.showHistory` 在 package.json contributes.commands 亲证可达）用例绿。

**(7) `--sd-transition-move` token 退役 + visual-motion 三面负锚**
- styles.css 全文 grep `transition-move` → **零命中**（:root 零定义 + 零消费亲证）；:root 现存过渡 token 仅 `--sd-transition-fast: 60ms`。
- visual-motion.test.ts 三面负锚亲读：① `rootBlock` 不匹配 `--sd-transition-move:`（零定义）② `var(--sd-transition-move)` 全文计数 0（零悬空引用）③ `#session-sidebar\s*\{` 规则零定义 + moveRefs.length === 0（零消费）；MOTION_TOKENS 清单 3→2 重锚；reduce 块 `#session-sidebar { transition: none }` 降级块随规则删除改负锚（`reduced` 不匹配 `#session-sidebar\s*\{`）。

**(8) P-09 双清单 §2（能力去向声明亲读 + 被删用例亲数）**
- 删除文件亲证（`git diff --name-status` D ×2）：session-sidebar.test.ts（基线 `it(` 计数**亲数 = 20**）+ session-sidebar-narrow.test.ts（**亲数 = 2**）= **22 例退役**。
- 迁移承接：session-header-dropdown.test.ts 新文件 677 行、`it(` **亲数 = 32 例**（①退役/②行结构/③状态点/④键盘/⑤切换真实桥+吞并+失败路径/⑦徽标/⑧watcher/⑪新建/⑨协议锚/⑩CSS 契约 十面）——「侧栏测试 22 例退役迁移声明」（TASK-058 §2）与 Issue #86 验收 7「断言面迁移改写为面板口径」逐条对得上：narrow 2 例随 420px 折叠能力整体退役（断点/matchMedia 负锚迁入 ①）。

### 3.2 Issue #87：排版舒适度五项（静态锚逐项亲证）

规格来源：Issue #87 正文（亲取）。styles.css 现值独立计数（node 脚本、与测试同口径去注释/去 token 区），全部对锁：

| 项 | Issue/宣称 | 亲证现值 | 判定 |
|---|---|---|---|
| ① font-size-adjust | body + #input 双锚 0.5 + mono 载体 24 处 `none` 复位对锁 | `0.5` 恰 2 处（styles.css:178 body / :823 #input 亲读，#input 规则内注释明示「与正文一致」）；`none` 恰 24 处且逐行配对 24 个 mono 载体（载体 386→2743 每行 +1 即复位行）；计数对锁测试在位（24==24，失衡即红） | ✅ |
| ② font-synthesis | `none` 恰一处 | 全文 grep 恰 **1** 处（:181，body 规则内） | ✅ |
| ③ 字距铺开 | 应用面 1→14（Issue 下限 ≥8 + 精确计数双锚） | 基线（`git show fbce1cc^`）token 应用恰 1（.message-body）→ 现值恰 **14**（逐选择器亲列：.status-line/.message-time/.message-body(既有)/.toolcard-status/.toolcard-section-label/.paste-badge/.usage-line/.model-item-chip/.toolcard-elapsed/.toolcard-group-count/.session-item-meta/.session-group-label/.model-group-label/.settings-scope-badge = 13 新 + 1 既有）；测试 ≥8 下限 + ===14 双锚 | ✅ |
| ④ UI 行高分档 | :root 两 token 1.4/1.45，铺开 7+3，正文 1.7 零回退 | `--sd-leading-ui: 1.4` 应用恰 **7**（.att-chip/.cmd-item/.model-selector/.steer-chip/.send-mode-item/.model-item/.session-new-row）；`--sd-leading-compact: 1.45` 应用恰 **3**（.queue-item/.draft-item-text/.session-item）；`var(--sd-line-height-body)`（1.7）应用恰 1（.message-body，基线亦 1）**零回退** | ✅ |
| ⑤ UI 字重 500 | medium 1→9（新铺 8） | 基线 medium 恰 1（.settings-row-label）→ 现值恰 **9**（+8 亲列：.att-chip/.model-selector/.steer-chip/.send-mode-item-label/.queue-item-text/.draft-item-text/.session-item-title/.session-new-label）；组件规则域裸 font-weight 数字 **0**（哨兵保持）；semibold 同步 8→7（侧栏 title 退役） | ✅ |
| reduce-motion | 无涉注记 | visual-typography.test.ts #87 节头注记亲读在位（五项均静态排版属性、与降级域零交互）；#86 面 session-dot-running/session-badge-running 已入 reduce 块（styles.css reduce 块亲读） | ✅ |

Issue #87 正文「`--sd-font-medium/semibold` 应用仅 9 处」基线复核：medium 1 + semibold 8 = **9 恰合**（Issue 口径准确，研发注记「1+8 复核吻合」属实）。

### 3.3 协议纪律（B 末项）

`git diff fbce1cc^..fbce1cc -- src/panel/messages.ts src/panel/hostActions.ts src/bridge/ webview/render/` = **空 diff 亲证**（见 3.1(6)，此处单列为清单项闭环）。

---

## 4. 变异自证（C，亲做 5 轮：研发向复现 3 + 自创 2）

纪律：每轮 /tmp 备份 → 变异 → 定向跑 → **当轮还原 → sha256 与备份比对一致 → `git status --porcelain` 空**，完毕才进下一轮。全部红捕获。

| # | 变异 | 来源 | 定向跑 | 红捕获（亲跑） | 还原核证 |
|---|---|---|---|---|---|
| M1 | 「侧栏复活」：chatPanel.ts 模板恢复 `<aside id="session-sidebar">`（head/list/toggle 全套） | 研发向 1 复现 | session-header-dropdown | **3 红**：①单列回归 / ①DOM 零存在 / ①可执行源零命中（与研发宣称 3 红一致） | sha256 一致 ✓ |
| M2 | 「去徽标联动」：updateSessionsBadge 运行分支恒假（`const running = false`） | 研发向 3 复现 | session-header-dropdown | **3 红**：⑦运行中脉动+aria / ⑦未读优先级段 直红 ×2 + ⑧重命名 1 红（⑦ 用例中断致 run_state 未复位的状态级联——直锚 2 红 + 级联 1 红，总数与研发宣称 3 红一致，级联成因如实注记） | sha256 一致 ✓ |
| M3 | 「去 font-synthesis」：body `font-synthesis: none` 声明移除 | 研发向 5 复现 | visual-typography | **1 红**：#87 ② body 在位断言（与研发宣称 1 红一致） | sha256 一致 ✓ |
| M4 | **自创**「mono 复位对锁漂移」：新增第 25 个 `font-family: var(--sd-font-mono)` 载体规则、不配 `font-size-adjust: none` 复位 | 自创 | visual-typography | **1 红**：#87 ① 对锁断言（载体 25 ≠ 复位 24 → 红）——证实宣称的「计数对锁防漂移」机制真实有效 | sha256 一致 ✓ |
| M5 | **自创**「弹层定位祖先退役」：删 `.header-actions { position: relative }`（#sessions-menu 头部向下锚的 containing block） | 自创 | popover-family | **1 红**：④【#86 新锚】头部向下锚定变体（top calc 锚 + z-index + position:relative 联锚） | sha256 一致 ✓ |

合计 **5 轮 / 9 处红断言**，全部捕获；每轮还原后 sha256 与备份逐字节一致、git 树干净；全部轮次完成后 session-header-dropdown + visual-typography 复跑 **53 用例全绿**（还原无残留亲证）。

---

## 5. 对抗回归 + 重锚判读（D）

**定向复跑（13 文件亲跑）**：session-header-dropdown / visual-typography / visual-motion / visual-spacing / visual-color-weight（visual 四件）/ header-convergence / header-status-display / popover-family / file-menu / input-area / design-tokens / webview-batch-b / model-menu-keyboard → **13 文件 245 用例全绿**。

**重锚面 diff 亲读判读——结论：全部「精确重锚非放宽」**（计数逐项独立复核 + 归因逐项对账）：

| 计数面 | 基线→现值（独立复核） | 归因判读（亲读 diff + 逐条对账） | 判定 |
|---|---|---|---|
| font sm | 37→**36** ✓ | −1 = #session-sidebar-title 随侧栏退役（测试标题+注释双留痕） | 精确重锚 |
| font md | 22→**21** ✓ | −1 = #session-sidebar-toggle 随侧栏退役 | 精确重锚 |
| semibold | 8→**7** ✓ | −1 = 同 title；medium 1→9 为 #87 铺开（8 新面逐选择器亲列） | 精确重锚 |
| space xs | 77→**72** ✓ | 净 −5 逐条对账成立：head gap(−1)+head padding(−1)+list padding(−1)+toggle padding(−2)；.sidebar-group-label→.session-group-label 为**同声明改名零净**。注：测试归因注释枚举未明示「分组标签改名零净」一侧，枚举行数与净 −5 的表述略欠严谨（计数本身精确无误）——细微注记瑕疵，非锚缺陷 | 精确重锚（注记瑕疵见 §8-N2） |
| 50% 圆 | 1→**2** ✓ | .session-dot（改名承接）+ .session-badge（#86 新增）双规则锚 | 精确重锚 |
| 投影 | 4→**5** ✓ | .sessions-menu 入弹层家族第五成员；design-tokens/file-menu/popover-family 三面同锚双锄 | 精确重锚 |
| hover-fill | 19→**17** ✓ | 清单删 #session-sidebar-toggle:hover 与 .sidebar-item:hover 两面；消费计数同步 19→17；会话行 hover/键盘高亮改走菜单族 selection 口径（.cmd-item 同构、selection 白名单注记同步） | 精确重锚 |
| :active | 18→**17** ✓ | 折叠钮退役 + .sidebar-item→.session-item 改名 | 精确重锚 |
| :focus-visible | 22→**21** ✓ | 折叠钮退役；#btn-sessions 焦点面由 .header-actions button 家族选择器承载（注记留痕） | 精确重锚 |
| 弹层家族 | 4→**5** ✓ | .sessions-menu 入族 + 头部向下锚 top calc(100%+4px) 变体**新锚**（含 .header-actions position:relative 联锚）；底部四弹层 bottom 锚原口径保持（BOTTOM_ANCHORED 子集） | 精重重锚（新增锚非放宽） |
| radius sm | 33→**33** ✓ | .sessions-menu +1 与 #session-sidebar-toggle −1 相抵（radiusSum 恒 37）——抵扣亲证 | 精确重锚 |
| 头部钮 | 两钮→三钮 ✓ | header-convergence/header-status-display/input-area 三文件同步重锚为 [btn-sessions, btn-new, btn-settings] 序断言 | 精确重锚 |

无任何「改宽阈值/删断言降覆盖」式放宽：全部计数为精确等值锚，且 #86/#87 均为**新增**断言面（32 例新文件 + #87 9 例 + 弹层变体 1 例）。

---

## 6. P-08 依赖健康（E）

- `npm view @earendil-works/pi-coding-agent version` → **1.11.0**（registry 亲查）；在册 lock/package.json = **1.8.0**（grep 亲证）→ 与已知口径（lock 1.8.0 / registry 1.11.0）一致，**无新跳变**。
- `npm audit`（全量）/ `npm audit --omit=dev` 双口径均 **0 漏洞**。

---

## 7. 纪律自证 + NFR 留痕（F）

**纪律自证**：
- 主仓 /data/workspace/Sdysyhj 全程零触碰（核验只在 /tmp 克隆 + /tmp worktree）；克隆后 `git status --porcelain` 空亲证；
- 变异 5 轮全部 /tmp 备份→改→跑→还原，逐轮 sha256 比对一致 + git 干净亲证（当轮还原完毕才进下一轮）；
- 平台写操作零发生（Issue 正文仅无 token 公共只读 GET ×2：#86/#87，HTTP 200）；
- 研发自述（TASK-058/commit 报文/简报计数）一律当宣称：门禁、计数、实例数、用例数、基线值全部独立命令复跑/复数（含基线 worktree 817 例亲跑）；
- 唯一正式产物 = 本报告。

**NFR 留痕（MANUAL，真机批）**：
1. #86 验收 5「窄面板（300px）实测：聊天列全宽、头部三钮不溢出」——jsdom 无布局引擎，需真机截图留痕（自动兜底在位：单列结构断言 + 弹层 right:0/max-width 锚 + 三钮序断言）；
2. #87 验收 1「三平台（至少双平台）同字号渲染一致观感」——需真机截图对照；font-size-adjust 0.5 为起步值，三平台微调留待真机核校（调值须走新 Issue）；
3. 头部下拉观感（弹层密度/锚定视觉）、徽标点观感（6px 圆点位置/脉动手感）、字体跨平台观感（size-adjust/synthesis 实际渲染）——真机目检批；
4. 深浅主题真机双主题目检（自动面已由 design-tokens/popover-family token 纪律断言覆盖）。

---

## 8. 总结论与发现清单

### 发现（全部为注记级，无阻断项）

- **N1（注记）**：TASK-058 文档头部自述「2026-12-24 拉取全文核对」为未来日期（commit 时间戳 2026-12-22 14:45 +0800、核验当日 2026-12-22）。属任务单日期笔误/预写，不影响代码与断言事实（Issue 正文本人已独立拉取并与实现逐项核对一致）。
- **N2（注记）**：visual-spacing xs 77→72 归因注释枚举（含「分组标签 padding×2 随侧栏退役」）未明示 `.session-group-label` 同声明改名的零净一侧，枚举行数与「−5」净值的字面对账略欠严谨；**计数锚 72 本身精确无误**（本人逐条对账净 −5 恰成立）。
- **N3（注记）**：M2 变异 3 红中 1 红为 ⑧ 用例受 ⑦ 中断未复位 run_state 的级联红（直锚红 2 + 级联 1）；红捕获总数与研发宣称一致，成因如实记录。

### 总结论

# 总结论：PASS ✅

- 门禁五面（typecheck/build/unit/integration/裸跑）+ audit 双口径亲跑全绿，计数与宣称逐项吻合（61/837、8/48、69/885、0 漏洞）；
- #86 退役完备性（三源可执行零命中 + 断点/守卫/状态机零残留 + token 退役三面负锚）、结构（SVG+caret+徽标点、listbox 弹层、CommandMenuState 恰五实例）、键盘协议、徽标 0/1 域、协议零触碰——全部亲证成立；P-09 双清单（22 例退役迁移）亲数吻合；
- #87 五项静态锚（0.5×2 + 24 对锁、synthesis 恰 1、字距 1→14、行高 7+3 且 1.7 零回退、字重 1→9）全部独立计数吻合；
- 变异 5 轮（研发向 3 复现 + 自创 2）9 处红全捕获，逐轮 sha256 还原核证；
- 对抗回归 13 文件 245 用例全绿，重锚面逐项判读为精确重锚非放宽；
- P-08 无新跳变；纪律三条（只读主仓/无平台写/证据即事实）全程遵守。

遗留 = NFR 真机批（§7 四项），不构成本批阻断。
