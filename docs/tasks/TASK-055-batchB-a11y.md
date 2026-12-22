# TASK-055 ｜ 批次 B：无障碍/键盘四连（Issue #97/#98/#99/#100，U-06~U-09）

> 来源：TASK-024 UI 常态化审计轮·补轮（U-NN 序列，2026-12-22）→ 平台 Issue #97（U-06）/
> #98（U-07）/#99（U-08）/#100（U-09）。正文为权威规格（无 token 公共 GET 复核亲读四张原文）。
> 执行：研发 Agent（fresh context，批次 B）；门禁全绿亲跑；P-10 变异自证（/tmp 备份→变异→定向跑→还原）。
> **断点恢复轮**（2026-12-22 11:4x，总调度续派）：首轮执行被 429 配额耗尽中断（现场记录
> TASK-002 §170 台账行）；恢复后从断点接续（见 §6 中断留痕与变异残留事故）。

## 0. 任务单编号防撞说明（P-21）

现存最大编号 = **TASK-054**（在册）→ 本单取 **TASK-055**。启用前亲证 `grep -rn TASK-055`：
命中仅两类**非占用**前向引用——① TASK-002 巡检台账中断记录行（总调度域，描述本批中断现场，
指向本单将建）；② 本批新增测试文件头注释（研发域，引用本单路径）。`docs/tasks/` 下零
TASK-055 任务单在册（ls 亲证 = TASK-054 为最大）。文件名/标题/正文自称/引用四处一致。

## 1. 逐项修向与裁决注记

### #97（U-06）model-menu 键盘可达 0/3 → 3/3 —— 修向：CommandMenuState 第三实例全套接入

- 修向（参照 cmd-menu/file-menu 先例亲读 main.ts:1271-1300 / 1527-1560 / 1765-1780）：
  ① `const modelMenu = new CommandMenuState()`（main.ts:1856）——pinned-query 契约恒 `"/"`
  （层前置过滤，同 file-menu syncFileMenuEntries 形态；syncModelMenuEntries:1868 空集复位重估，
  高亮重置首项 = cmd-menu ③ 同构口径）；② 搜索框 keydown 全套（main.ts:1962-1986）：
  ↑/↓ 环绕导航（preventDefault 让位默认光标语义 + 重渲染后 refocusModelMenuSearch 焦点保持）/ Enter
  选中 / Esc 关闭还焦；③ Esc 还焦双挂点（搜索框位 main.ts:1976 + 任意焦点位 document 层
  handleModelMenuDismiss main.ts:2118——usage 卡 Esc 还焦先例同构）；④ 渲染高亮行
  `.model-item-active`（main.ts:2005 + styles.css:1026）。
- **裁决 1（锁定行键盘不可选二选一 → 择「聚焦但零派发」）**：任务书给两选项（Enter/导航跳过
  锁定行 或 聚焦但零派发）。亲读 #80 守卫实现（click 前置拦截：toast + set_model 零派发 +
  菜单不关）后择后者——键盘 Enter 走与 click **完全同源**的单源函数 `selectModelItem`
  （main.ts:1888：#80 运行态守卫内聚其中）。理由：任务书「与 click 路径同源」为更高优先级
  约束；导航跳行方案与 click 行为分叉（锁定行仍可 click 聚焦报 toast，键盘却跳过 = 双通道
  语义不一致）且违背 #80「可看不可选」（锁定行可见可高亮）。↑↓ 导航不跳锁定行（可看），
  Enter 在锁定行 = toast + 零派发 + 菜单不关（与 click 逐字同判）。
- **裁决 2（高亮承载 = .model-item-active 视觉类，不复用 aria-selected）**：cmd-menu/file-menu
  高亮先例用 `aria-selected="true"`，但 model-menu 行的 aria-selected 已被 B-⑨「当前模型」
  语义占用（main.ts:2006）——双写会产生两行 aria-selected=true（高亮行 + 当前模型行）的
  歧义。故高亮仅挂视觉类（selection 底色 = .cmd-item-active 同档），aria-selected 单源保持
  当前模型语义。AT 宣告路径：焦点恒驻搜索框（重渲染保持），role=option 行结构不变。
- **裁决 3（models_list 晚到/刷新焦点保持——增量裁决，任务书未点名）**：开菜单即
  `post request_models` → 宿主必回 models_list → `renderModelMenu` 全量重建搜索框 → 焦点落
  body——**生产路径 #97 前旧态必现焦点断链**（jsdom 先注入 models 再开菜单的测试形态测不到
  该面）。修向（main.ts:3038-3044）：晚到重渲染前探 `focusInMenu`，在菜单内则
  refocusModelMenuSearch 复位（B-⑨ 输入过滤面同款焦点保持口径）。不修则键盘协议在生产
  必断——纳入本批（配套 ⑤ 晚到用例钉死）。
- Enter 守卫含 `!event.isComposing`（input keydown Enter 同口径，IME 组字不误选）。
- 回归锚：webview-batch-b「键盘语义」例重锚（原断言锚定「Enter 不选中不发送」——该行为
  本体即 #97 修复面【重锚归因注释在案】；零派发判据改锚无高亮面（无匹配过滤），新增有高亮
  → 选中派发正锚）；model-menu-guard「守卫源码锚」例重锚（守卫内联字面 → selectModelItem
  单源函数体字面 + 双接线面断言——判据不减反严：分叉回退即红）。

### #98（U-07）usage 计量表 role=meter 承载交互 → role=button —— 修向：角色分离（交互/计量）

- 修向（main.ts:82 + 96-100 + 1199-1200）：可交互元素（#usage-line）`role=meter → role=button`
  （WAI-ARIA 1.2 meter 为非交互角色、不支持 aria-expanded；button 支持——#79 开合态保留）；
  valuenow 族（valuemin/valuemax/valuenow）迁内层 `.usage-bar-fill` 并挂 `role=meter`（计量
  语义由量条本体承载，非交互无 tabindex——合法支持态）；`aria-valuetext` 全量描述保留在
  button（任务书指定：AT 焦点达钮即宣告全量状态）。空数据态 valuenow 随族同步移除
  （refreshUsage main.ts:1185-1186）。
- **裁决（内层 meter 命名）**：任务书未指定内层量条 accessible name——补
  `aria-label="上下文窗口用量百分比"`（meter 角色可命名，量条语义 AT 可宣告；无命名则
  role=meter 语义悬空）。
- 回归锚（4 处带 #98 归因，无语义放宽——重锚后判据从严）：composer-batch-a A-③ 三例
  （role 断言 button 化 + valuemin/max/valuenow 断言迁内层 + **新增按钮本体 valuenow 族零挂
  负锚**）；usage-detail-card ①-3 valuenow 断言迁内层（补按钮本体 null 负锚）。

### #99（U-08）#errors 反馈区零 aria → live region 补全 —— 修向：容器 log + 三通道 role

- 修向（chatPanel.ts:679 模板 + main.ts:579/608/620）：`<div id="errors">` 增 `role="log"`；
  showError 错误卡 `role=alert`（VS Code 自身通知同基准——Issue #99 亲读原文）；showToast
  `role=status`；banner `role=status`。
- **裁决（容器 role=log vs aria-live=polite 二选一 → 择 role=log）**：role=log 隐式
  aria-live=polite（满足「错误卡非紧急侵入」polite 档）+ 语义贴合 #errors 纯追加式反馈日志
  （错误卡持久/toast 瞬态/banner 持久三类皆追加）；#messages 先例用显式 aria-live=polite 属
  消息流（追加/替换混合）语境——errors 为纯追加，role 承载语义更精确（对照锚 #messages
  polite 档在位，errors 同档不升级 assertive）。
- chatPanel 模板写域授权 = 任务书明示（「#99 模板 aria 属性，授权同 #81 先例」——#81
  #model-selector-thinking span 同域先例）。

### #100（U-09）:focus-visible 缺口 ≥6 面 → 8 面全补 —— 修向：清单 14 → 22 面

- 修向（styles.css:2574-2583）：`#btn-send` / `#usage-line` / `.settings-head-btn` /
  `.settings-browse-btn` / `.settings-stepper-btn` / `.toolcard-copy` / `.toolcard-fold-toggle` /
  `.error-dismiss` 8 面并入 :focus-visible focus-fill 合并块（任务书 ≥6 面，逐选择器 grep
  亲证元素真实在位：chatPanel 模板 #btn-send + main.ts 注入 5 面 + render/messages.ts 2 面）；
  注释宣称重锚（styles.css:2509-2510）：「14 面」→「22 面」（带 Issue 100 归因；口径
  「仅原生焦点可达面」→「焦点可达面 22 = 原生 21 + #usage-line tabindex 面」）。
- **裁决（#100 注释书写约束）**：CSS 尾段（#59 设置屏标记之后）issue 号采用**无井号前缀**
  书写（Issue 100）——三位数字「#100」与 webview-settings-screen 零裸色扫描的 hex 启发式
  `#[0-9a-fA-F]{3,8}\b` 撞形（#100 = 合法色位形态，假阳性红）。该约束已写入注释自证
  （styles.css:2570）。
- 回归锚（3 处带 #100 归因，语义不减）：visual-motion FOCUSABLE_SELECTORS 14→22 + 面数
  断言 + 合并块尾锚（.settings-segment → .error-dismiss 收口）+ **新增 8 面零死选择器源码
  锚**（逐选择器元素创建面 grep 断言入测试防回退）；header-convergence 同款正则尾锚重锚；
  visual-motion「#btn-send 域零过渡」断言（crossfade 零回归负锚）正则收紧
  `/transition:/` → `/transition:[^;]*;/`——**主修为 CSS 注释措辞**（原 §71 注释含
  「#btn-send/…」选择器列举文本，与 `#btn-send[^{]*\{` 选择器域正则跨注释误命中入
  transition 块——重锚注释改「主操作钮/计量表/…」措辞后原正则亦 0 命中【node 亲证】；
  正则收紧为防御性精确化：过渡**声明形**锚定，语义不减）。

## 2. 新增定向单测（18 例）

| 文件 | 例数 | 断言面 |
|---|---|---|
| test/unit/model-menu-keyboard.test.ts（新） | 11 | #97 四面全覆盖：① ↑/↓ 环绕（首尾双向 + defaultPrevented + 焦点保持）+ 过滤重置 + CSS 锚；② Enter 有高亮派发+关菜单 / 无高亮零派发 / 选中单源源码锚；③ Esc 还焦双路径（搜索框位 + 任意焦点位冒泡）；④ 锁定行 Enter 同源守卫（toast + 零派发 + 菜单不关）+ 回 idle 释放；⑤ models_list 晚到（导航面重估 + 焦点保持） |
| test/unit/errors-live-region.test.ts（新） | 5 | #99 三通道 role 断言（error→alert / toast→status / banner→status，宿主消息驱动）+ 容器 role=log（含 #messages polite 对照锚 + 模板源码锚）+ 三函数源码锚 |
| test/unit/composer-batch-a.test.ts（增 describe） | 2 | #98 角色协议全量（button/expanded/tabindex/valuetext + 内层 meter/valuenow/min/max + 按钮本体零 valuenow 族负锚）+ 交互零回退（Enter 开合照常） |

既有断言重锚 6 处（全部带归因注释、零语义放宽）：composer-batch-a A-③ 三例【#98】+
usage-detail-card 一例【#98】+ webview-batch-b 键盘语义【#97】+ model-menu-guard 守卫源码锚
【#97——判据从严：单源双接线分叉回退即红】；另 visual-motion 面数/尾锚 + header-convergence
尾锚 + #btn-send 域正则三处【#100】。

## 3. 写权限与纪律

- 写域（任务书授权）：webview/main.ts、webview/styles/styles.css、src/panel/chatPanel.ts
  （#99 模板 aria 属性，授权同 #81 先例）、test/、docs/tasks/TASK-055-batchB-a11y.md（本单）。
- 禁改面：render/（消息域——#100 断言只读消费 render/messages.ts 源码，零写入）、协议域
  （src/panel/messages.ts 等）、docs/requirements.md、docs/test-cases.md、docs/verification/、
  DevelopmentGuidelines/。
- 无平台写操作（Issue 回写归总调度）；无 git commit/tag/branch/stash（提交归总调度；只读
  git 仅用于自检）。

## 4. 自测摘要（交付实测，断点恢复轮 2026-12-22）

**门禁全绿亲跑（恢复轮终值）：**

| 命令 | 结果 |
|---|---|
| `npm run typecheck`（tsc --noEmit） | 0 错误 ✅ |
| `npm run build`（esbuild 双入口） | 宿主 + webview 产物均出 ✅ |
| `npm run verify:unit` | 58 文件 747 用例全绿 ✅（基线 729 + 新增 18） |
| `npm run verify:integration` | 8 文件 48 用例全绿 ✅ |

**P-10 变异自证（/tmp/task055-mutations/ 备份→变异→定向跑→还原；sha256 前后一致零仓库污染，
每次还原 sha256sum -c 亲证）：**

| # | 变异 | 定向跑红点 |
|---|---|---|
| 1【#97】 | 撤 ↑/↓ 导航接线（keydown 分支去 moveUp/moveDown/重渲染） | 4 红（①-1/①-2/②-1/④-1） |
| 2【#97】 | 撤 Enter 选中派发（回退无选中语义——#97 前旧态） | 7 红合计（model-menu-keyboard 4 + webview-batch-b 2 + model-menu-guard 守卫源码锚 1【级联】） |
| 3【#97③】 | 撤 Esc 还焦双挂点 | 2 红（③-1/③-2） |
| 4【#98】 | role 回退 meter + valuenow 回挂按钮本体 | 3 红（A-③ 重锚两例 + #98 角色协议例） |
| 5【#99】 | 撤容器 role=log + 三通道 role | 5 红（①~⑤ 全红） |
| 6【#100】 | 撤 8 面 :focus-visible 新选择器（回退 14 面） | 2 红（visual-motion 22 面例 + header-convergence 梯度例） |

六向变异全红（**23 红点**合计），每向还原后定向复跑归绿。时序面：本批断言均同步
DOM/静态源断言，零真实定时器依赖（#D-12/P-23 负载敏感面不适用；toast 4s 自删计时器
为既有断言外旁路，零触碰）。

## 5. FR 追溯（本批面）

| Issue | 对应面 | 实现位 |
|---|---|---|
| #97 | FR-MOD-01③/FR-MOD-03 模型选择器（键盘路径——cmd/file-menu 同族键盘协议）+ #80 守卫双通道同判 | webview/main.ts（modelMenu 状态机 1856 / syncModelMenuEntries 1868 / refocusModelMenuSearch 1877 / selectModelItem 1888 / 搜索框 keydown 1962-1986 / 行高亮 2005 / Esc 还焦 1976+2118 / 晚到同步 3038-3044）+ styles.css（.model-item-active 1026） |
| #98 | FR-MOD-04 上下文用量计量无障碍语义 + #79 可展开交互（aria-expanded 承载） | webview/main.ts（usageEl role=button 82 / usageFillEl meter 族 96-100 / refreshUsage 1185-1200） |
| #99 | FR-CHAT-07 错误通道展示（#D-03 同族：展示通道语义）AT 可达面 | src/panel/chatPanel.ts（#errors role=log 679）+ webview/main.ts（error-card alert 579 / toast status 608 / banner status 620） |
| #100 | #71 ④ focus-fill 消费面延伸（键盘焦点反馈）+ R-51 零死选择器口径 | webview/styles/styles.css（:focus-visible 合并块 2574-2583 + 注释重锚 2509-2510/2570） |

## 6. 设计偏差清单 + 中断留痕（§7.2）

1. **#97 锁定行裁决**：择「聚焦但零派发」（非导航跳过）——与 click 单源同判（§1 裁决 1）。
2. **#97 高亮承载**：视觉类非 aria-selected（B-⑨ 当前模型语义占用，§1 裁决 2）。
3. **#97 models_list 焦点保持**（§1 裁决 3）：任务书未点名的生产必经路径断链修复（增量面，
   配套 ⑤ 用例）——不属范围扩权：#97 键盘可达验收（↑↓ 可用）在该路径下不修即假绿。
4. **#98 内层 meter aria-label**：任务书未指定的可命名补充（§1 裁决）。
5. **#99 容器 role=log**：二选一裁决（§1）。
6. **#100 断言/注释双修**：主修 CSS 注释措辞（选择器域正则跨注释误命中）+ 断言正则防御性
   收紧；**CSS 尾段 issue 号无井号书写约束**（零裸色 hex 启发式撞形，§1 #100 裁决）。
7. **中断留痕（429 配额耗尽，2026-12-22 10:5x）**：P-10 变异 2（Enter 撤除）执行于「变异→
   定向跑」与「还原」窗口间被 429 中断——**变异残留工作树**（MUTATION-97b 注释标记，
   main.ts:1981），致总调度恢复轮现场快检 unit 7 红（红全集中 #97 域：即变异 2 红点集
   model-menu-keyboard 4 + webview-batch-b 2 + model-menu-guard 1——**非 selectModelItem
   单源重构与 #80 断言语义冲突**：残留体还原前留证 + sha256 基线还原 + 三文件定向复跑
   32/32 绿亲证归因；置顶分组红例为键盘语义红例同文件状态级联（菜单遗留开态 → 下例
   modelBtn click 闭合切换），非实现 bug）。恢复轮处置 = §7.2 瞬态故障 SOP（现场快检 →
   保留半成品 → 重试；台账行 TASK-002 §170/§172 在案）。恢复后补跑变异 3~6 + 全量门禁。

## 7. 交付自检声明（规范附录 A 模板）

1. **逐项修复说明**：见 §1（四项修向 + 文件:行 + 裁决注记）。
2. **自测清单**：typecheck 0 / build ✅ / verify:unit 747（58 文件）/ verify:integration 48
   （8 文件）——§4 全量亲跑。
3. **稳定性**：本批断言零真实定时器依赖（§4 时序注记）；P-10 六向变异 23 红点 + 还原复绿。
4. **FR 追溯表变更点**：§5（缺陷修正批无新增 FR 条目——四项均为既有 FR 的可达性/语义修正面；
   technical-design.md FR 追溯表无增量行，如总调度裁决需补缺陷修正位随验收指示补入）。
5. **写权限范围确认**：实际写入 = webview/main.ts、webview/styles/styles.css、
   src/panel/chatPanel.ts、test/unit/{model-menu-keyboard, errors-live-region}.test.ts（新增 2）、
   test/unit/{composer-batch-a, usage-detail-card, model-menu-guard, webview-batch-b,
   visual-motion, header-convergence}.test.ts（重锚 6）、docs/tasks/TASK-055-batchB-a11y.md
   （本单）。零越界：render/、协议域、requirements/test-cases/verification、
   DevelopmentGuidelines/ 均未触（git status 亲证 = 上列路径，无其他工作树变更）。
6. **无 git 写操作**：零 commit/tag/branch/stash；零平台写操作。只读 git 仅自检（status）。
7. **其他纪律**：P-21 编号防撞亲证（§0）；P-10 /tmp 演练零仓库污染（sha256 逐次核证）；
   既有断言重锚均带归因、无语义放宽（§2）；429 中断 + 变异残留事故全程留痕（§6-7）。
