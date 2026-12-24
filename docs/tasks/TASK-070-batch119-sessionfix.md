# TASK-070 ｜ 微批 #119：会话列表下拉条目展示破损（.session-item 行钮被头部钮后代选择器波及）

> 立项：Issue #119（人类真机报障「顶部会话列表下拉条目展示破损」——`.session-item` 行钮被 `.header-actions button` 后代选择器波及：grid/28×28/padding:0 塌缩，自声明 flex/width:100%/padding:6px 10px 全部失效）。Issue 正文含 Playwright 真浏览器实测取证（修复前几何）+ 修向指引（后代选择器命中面收窄或选择器特异性提升，亲读后择最小面），正文为权威（无 token 公共 GET 复核，任务指令全文转述采信）。
> 研发：研发 Agent（fresh context）；无 git commit；无平台写操作；微批预算 30 分钟。
> 编号防撞亲证：开工 `grep -rn TASK-070` 全仓零命中亲证后启用（069 已占——070 空闲采信）。

---

## §1 根因亲读与修向（最小面抉择）

**命中链亲证（DOM）**：`#sessions-menu` 弹层殿后挂 `.header-actions` 末位（`chatPanel.ts:687`——#86「弹层殿后」口径），其行钮 = `.session-item`（会话行 `sessionsMenu.ts:118` + 新建入口 `:186`）——全部是 `.header-actions` 的**后代 button**。

**根因（级联特异性）**：`styles.css:279`（修复前）`.header-actions button` = 后代选择器、特异性 0,1,1 ＞ `.session-item` 的 0,1,0——行钮的 `display:flex`/`width:100%`/`padding:6px 10px` 被 `display:grid`/`width:28px`/`height:28px`/`padding:0`/`flex-shrink:0` 整面压塌（Issue 报障三件套全失效亲证吻合）；连带双隐伤：`background:transparent`（0,1,1）覆盖 `.session-item-active`/`-highlight`（0,1,0）选中态底色、`.header-actions button:hover`（0,2,1）覆盖 `.session-item:hover`（0,2,0）selection-bg。jsdom 布局盲区（#82→#105→#106 教训链同族）＝静态源断言兜底，真机几何取证已在 Issue 正文。

**抉择：后代 → 子组合器（`>`）命中面收窄**（非 `.session-item` 特异性提升）：三图标钮 = `.header-actions` 直系子代，行钮 = 弹层内层后代——`>` 恰圈定预期命中面，根因类（弹层内任意未来行钮）一并绝育；特异性提升路线需抬 `.session-item`/`:hover`/`-active`/`-highlight` ≥4 规则面且动交互族合并块成员拼写，面更大。**动面恰 2 规则**（几何 + hover）：交互族合并块（transition/`:active`/`:focus-visible`/reduce——`styles.css:2953/2974/2994/3027`）成员清单本就含 `.session-item` 同域同声明，零波及面 → 原样不动。

| 改动 | 文件:行 | 内容 |
|---|---|---|
| 几何规则命中面收窄 | `webview/styles/styles.css:283` | 选择器 `.header-actions button` → `.header-actions > button`（声明域零变动）+ #119 归因注记（特异性数字 + 受益面注记） |
| hover 规则命中面收窄 | `webview/styles/styles.css:299` | 选择器 `.header-actions button:hover` → `.header-actions > button:hover`（声明零变动）+ 同口径注记 |

**零改动面**：`#sessions-menu`/`.session-item`/`.session-item-main`/`-title`/`-meta`/`-active`/`-highlight` 全域规则原样（几何自声明本就在位——根因是外部覆盖非自身缺失）；chatPanel 模板/sessionsMenu DOM 面；协议域/hostActions/webview main.ts（纯 CSS 修）；交互族合并块四面。

## §2 测试（重锚 7 处 + 新增 2 例）

| 处置 | 文件 |
|---|---|
| 重锚（cssRule 选择器字面随修向重锚，断言语义零放宽） | `header-status-display.test.ts:266-271`（④ 双钮 28×28 例）／`header-convergence.test.ts:176/186/193`（③ 图标钮规格三断言）／`input-area.test.ts:613/622`（CSS 图标钮规格两断言）／`visual-color-weight.test.ts:64`（HOVER_FILL_SELECTORS 首员——16 落点数不变） |
| **新增 2 例（#119 归因锚）** | `session-header-dropdown.test.ts:795-836` ⑬ describe：**静态面**——`> button` 几何四件（grid/28×28/padding:0）+ `> button:hover` hover-fill + 双负锄（剥注释后 `.header-actions button\s*{` / `:hover\s*{` 后代独立规则块零命中——合并块逗号形态不入正则）+ 行钮几何自声明在位（flex/width:100%/6px 10px 复原判据）；**DOM 命中面**——开态 `> button` 恒恰三图标钮、后代 querySelector = 三钮 + 会话行 + 新建入口行（修复前几何规则即以此面波及行钮的亲证） |

未动面：visual-motion（ACTIVE/FOCUSABLE 清言走合并块——`:active`/`:focus-visible` 成员原样）；各 DOM 三钮序断言（收态菜单空，后代 = 子面等价）；visual-spacing token 计数（纯选择器改动零 token 增减）。

## §3 P-10 变异自证（1 轮全红亲证；/tmp 备份→变异→定向跑→还原，sha256 核证，零仓库污染）

| 变异 | 形态 | 红面（亲跑） |
|---|---|---|
| MUT-1 | #119 根因形态复活（sed 两选择器 `>` → 后代形态，仅 `styles.css:283/299` 两行） | session-header-dropdown ⑬ 静态面例红（`1 failed / 40 passed` 精确命中——`.header-actions > button 规则缺失`） |

还原核证：/tmp 副本回拷 sha256 逐字一致（`e792ac06…bc7bf`）+ session-header-dropdown 41/41 复绿亲跑。

## §4 全量门禁（亲跑全绿）

| 门禁 | 批前基线（TASK-069 §4） | 批后现值 |
|---|---|---|
| `npm run typecheck` | 绿（0 错） | 绿（0 错，亲跑） |
| `npm run verify:unit` | 68 文件 / 945 用例 | 68 文件 / 947 用例（+2 = ⑬ 选择器命中面两例；既有例零放宽全绿） |
| `npm run verify:integration` | 8 文件 / 48 用例 | 8 文件 / 48 用例（全绿） |

## §5 写域自检声明

- 写权限面 = `webview/styles/styles.css`（选择器面恰 2 行 + 注记）、`test/unit/`（5 文件重锚/新增）、`docs/tasks/TASK-070-batch119-sessionfix.md`（本单）——恰授权清单零越界（协议域/hostActions/webview main.ts 零触碰）。
- 无 git commit/tag/branch/stash；无平台写操作；零断点零中断（微批节奏：根因亲读→最小面抉择→重锚→新增→变异→门禁全链一过）。
- MANUAL 面（jsdom 布局盲区，Issue 正文 Playwright 取证承载）：真机下拉条目两行卡式行高复原——自动兜底 = ⑬ 静态面锚（选择器形态 + 行钮自声明三件套）+ DOM 命中面锚（后代/子面成员差）。
