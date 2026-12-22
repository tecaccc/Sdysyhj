# TASK-057 ｜ 批次 D：范式统一三连（#83 / #84 / #85）

> 来源：人类四题报障拆分三题之①②③（TASK-052 建号 #83/#84/#85）。执行：研发 Agent
>   （fresh context，本会话）。
> 写权限面：webview/main.ts、webview/styles/styles.css、src/panel/chatPanel.ts
>   （#83 状态行模板 + #85 模板改造，授权同 #81/#99 先例）、src/panel/hostActions.ts
>   （#83 QuickPick 派发源退役注记——#76 showFilePicker 退役宿主域先例）、test/、本任务单。
>   **禁改协议（src/panel/messages.ts 零触碰）与 render 域（webview/render/ 零触碰）；无 git
>   写操作；无平台写操作（Issue 复核 = 无 token 公共 GET，三张 Issue 正文已亲读，
>   2026-12-22 fetch，state=open/labels agent:in-progress）。**
> 编号防撞亲证：派发前 `grep -rn TASK-057`（md/ts/js/json，排除 node_modules）**零命中**
>   （亲跑留痕）；`docs/tasks/` 无 TASK-057 文件；本文件为该编号唯一载体。

## 0. Issue 正文亲证（公共 GET，权威复核）

- `GET api.github.com/repos/tecaccc/Sdysyhj/issues/83|84|85`（无 token，2026-12-22）——
  三正文全文读毕，任务规格与 Issue 正文一致处以下按正文字面落地；冲突/裁决点 §1 逐项注记。
- 亲证差异落档：Issue #84 根因表称「`.cmd-menu` background = `var(--sd-bg)`」且「四弹层
  背景三变体」——**本批亲读现值（styles.css 四容器规则）实际为四者同引 `var(--sd-surface)`
  单一变体**（cmd-menu:937 旧位 / model-menu / usage-card / file-menu 经 .cmd-menu 类复用）；
  现值差异不改变统一方向（四弹层 → --sd-popover-bg 单一真源），根因定性不变
  （--sd-surface fallback=transparent 仍是透明根源）。

## 1. 三 Issue 逐项裁决注记（Issue 正文为权威）

### #83 头部状态行模型选择残留退役 + 双钮水平对齐

| 项 | Issue 正文口径 | 落地裁决 |
|---|---|---|
| click→switch_model / dblclick→switch_thinking 双监听 | 删除（状态行转纯展示） | webview/main.ts:1319-1321 监听删除 + 就地退役注记；jsdom 亲测零派发（测试 ①） |
| 宿主消息处理退役 | 「case 分支退役（协议成员可保留兼容窗口——实现侧裁决，任务单留痕）」 | **裁决：case 分支删除**（chatPanel.ts:273-278 注记位）；协议成员保留（messages.ts 零触碰——禁改协议 + 兼容窗口：零路由命中即 default 静默忽略，webview 与宿主同批同版无陈旧发送方）；与 #73 open_history 保留路由的先例**有意相异**——#73 路由保留系「QuickPick 通道四面锚」口径，本批 Issue 正文明示消息处理退役，两口径并存以 Issue 为准 |
| QuickPick 命令通道保留 | 函数与 package.json 命令不删 | hostActions showModelPicker/showThinkingPicker 零改动（仅头注记补 #83 退役口径）；extension.ts/package.json 零触碰；命令面板 = 两 QuickPick 唯一调用面 |
| title 语义更新 | 「点击切换模型」→ 状态语义说明 | `title="会话状态（运行状态 · 模型 · 速度）"`（chatPanel.ts:673；内容与 refreshStatusLine 拼段同构） |
| 行盒 28px 校准 | min-height 24px→28px + .header-actions 显式 align-items center + .session-name line-height 校准 | styles.css:198-216——min-height 28px + `.header-actions{display:inline-flex;align-items:center;gap:xs}` + .session-name line-height 28px。**根因补注**：#73 落地的 `.header-actions button{display:grid}` 为块级外观，容器无规则时双钮在块化 span 内**纵向堆叠**（jsdom computed display 亲证：span 块化 + button grid）——显式 inline-flex 行向容器即「保持水平」的载体修复，非仅装饰 |
| refreshStatusLine 零改动 | 状态内容功能保持 | 函数体零触碰（composer-batch-a tok/s 段断言全绿回证） |

**【#83 FR 澄清方向（随批澄清注记义务，基线修订归总调度裁决通道，不代行）】**
本项涉 **FR-MOD-01①「三等价入口」载体变更**：原验收「三个等价入口：① 状态栏；② 命令面板；
③ 底部内联选择器」中的①状态栏入口随状态行转纯展示退役——现行内入口 = 底部模型菜单（③，
#73/#78 域）+ 命令面板（②，sdysyhj.switchModel）**双入口**；FR-MOD-02 thinking 行内入口
本就无载体（命令面板唯一），Issue #83 正文第 3 条同步声明「行内 thinking 下拉独立立项」。
**影响面**：FR-MOD-01 验收标准文本需基线修订（入口①退役）——属 FR 范围载体变更，须走
「影响面评估 → 总调度裁决 →（涉 FR 范围变化向人类通报）→ 产品 Agent 修订」通道；本批以
Issue #83 正文（总调度建号产物）为实现权威，任务单此处仅记澄清方向，未改 docs/requirements.md
（研发写域外）。FR-MOD-03「重启后反映在状态栏与底部模型选择器」的**展示**语义不受影响
（状态行展示保留，仅交互退役）。

### #84 弹层背景实色化统一

| 项 | Issue 正文口径 | 落地裁决 |
|---|---|---|
| token 定义 | `--sd-popover-bg: var(--vscode-editorWidget-background, var(--sd-bg))`（fallback 实色链非 transparent） | styles.css:53-60 字面落地（**fallback 序裁决**：主值 editorWidget-background = --sd-surface 既有 popover 主值口径延续，深浅主题通常在位；fallback --sd-bg = sideBar→editor 双级实色链兜底——任务规格「--sd-bg 或 --sd-editorWidget-background 实色链」两候选中取 Issue 正文字面定义） |
| 四弹层归位 | .model-menu/.usage-card/.file-menu/.cmd-menu 统一 --sd-popover-bg | 四规则改引（cmd-menu:937 载 file-menu 类复用零新规则；model-menu:1082；usage-card:1131）+ #85 .send-mode-menu:1362 第五消费面同批入族；--sd-surface 本体保留（.settings-row 既有消费，token 不孤儿化） |
| 投影家族统一 | 四弹层统一 box-shadow: var(--sd-shadow)（usage-card 补投影，取消 border-strong 分层例外；投影面计数 B-⑧ 冻结 2 → 4） | usage-card 补 `box-shadow: var(--sd-shadow)`（styles.css:1134 + B-⑧ 冲突裁决注记 :1346-1353 就地留痕）；**usage-card 无投影注释先例（B-⑧「投影面不发——卡以 border-strong 分层」）与 Issue 方向冲突处按 Issue 正文裁决落定**：B-⑧ 系投影计数冻结口径非投影排除设计原则，Issue #84 为后出权威（弹层脱离锚定元素浮起，投影是分层主要线索）；计数门禁重锚 2→4（CSS 规则数——四规则载体五弹层，file-menu 复用 .cmd-menu）带归因双面（design-tokens.test.ts / file-menu.test.ts） |
| 静态断言锚定 | 四选择器 background 同引 token + fallback 非透明 | popover-family.test.ts ②③（+① token 链/④ 定位边界锚）；usage-detail-card.test.ts 背景锚同步重锚 |
| 深浅主题截图留痕 | 验收标准 1（两主题各一截图） | **UI 手工项**（jsdom 无渲染引擎，实色性以 token 链静态判——#D-10 口径）；留总调度真机走查/核验通道，任务单注记豁留 |
| 边界 | 弹层定位/锚定逻辑零触碰 | bottom calc(100%+4px)/z-index 20/锚定面零改动（popover-family.test.ts ④ 断言冻结） |

### #85 插话模式自绘下拉入族

| 项 | Issue 正文口径 | 落地裁决 |
|---|---|---|
| 模板替换 | `<select id="send-mode">` → `<button role="combobox" aria-haspopup="listbox" aria-expanded>` + `<div id="send-mode-menu" role="listbox">` | chatPanel.ts:692-698（触发钮 + 自绘 ▾ .model-caret 同规格 + value="steer" 初值）+ :707-709（弹层殿后——model-menu 同口径）；**select 全量退役**（DOM select#send-mode 零存在 + 模板可执行源零 `<select` 字面 + main.ts 零 HTMLSelectElement cast） |
| 两行语义说明小字 | steer「运行中插话，本轮立即送达」/ follow-up「本轮结束后作为下一条消息处理」 | main.ts:1383-1411 renderSendModeMenu（label + desc 两行 + 当前项 ✓ 复用 .model-item-check + aria-selected）；styles.css:1089-1121 行规则（侧栏条目同构密度域） |
| 弹层家族规格全量复用 | --sd-popover-bg + --sd-shadow + bottom calc(100%+4px) + #82 [hidden] 守卫 | styles.css:1076-1086 .send-mode-menu（right:0 横向锚——chip 居底部行右半，left:0 的右半镜像，纵向锚家族口径不变） |
| FR-CHAT-06 change 路径保持 | 选中行 → 同步选中态到按钮 → 触发既有 change 语义回调（零协议改动，仅 UI 载体替换） | main.ts:1366-1372 selectSendMode：value 赋值 + **change 事件同源派发**（`sendModeEl.dispatchEvent(new Event("change",{bubbles:true}))`——上邻监听体 :1321-1328 原样承接）；监听体保留 setRunState 语义零改动，仅前置 refreshSendModeLabel 一行（select 载体 option 文字原生同步面随载体替换显式化）；sendModeEl.value 读值面（占位符 :337/发送组帧 :846/config :3007）零改动 |
| appearance 语义随替换消亡 | button 无系统箭头 | .steer-chip 补 `appearance:none`（防御性归零原生外观——任务规格字面；button 本无原生下拉面）+ display:inline-flex + font-family 归位（button UA 字体不继承页面字体——select 时代文字观感保持）+ cursor:pointer |
| 键盘路径 | ↑↓ 选中 / Enter 确认 / Esc 就地收起（model-menu 键盘处理器同构复用） | CommandMenuState 第四实例（#97 先例：pinned-query 契约 + **空集复位再实集重估**——file-menu syncFileMenuEntries 同构口径，防重开后旧高亮位残留误选）；触发钮 keydown（焦点保持钮上——combobox 键盘链）+ 外点收起（model-menu dismiss 同构）+ aria-expanded 随开合同步 |
| 显隐语义保持 | 仅 running 显示（#48 条件 chip 口径） | sendModeEl.hidden 判据原样；触发钮收隐时弹层一并收起（setRunState 联动 closeSendModeMenu——防孤儿浮层，#82 守卫隐藏触发钮后弹层不可再关） |

## 2. 交付自测摘要（门禁全绿亲跑，2026-12-22）

| 门禁 | 命令 | 结果 |
|---|---|---|
| typecheck | `npx tsc --noEmit` | ✅ exit 0（实现后 + 变异还原后终态两轮） |
| build | `npm run build` | ✅ esbuild Done（host bundle + webview bundle，media 产物刷新） |
| verify:unit | `npm run verify:unit` | ✅ **62 文件 817 用例全绿**（基线 59 文件 781 + 新增 36 + 净重锚零减） |
| verify:integration | `npm run verify:integration` | ✅ **8 文件 48 用例全绿** |
| 稳定性 | 受影响 9 文件连跑 ×3 | ✅ 156/156 ×3（无时序敏感新增面——菜单开合为纯同步 DOM 事件链） |

新增用例 36：`test/unit/header-status-display.test.ts`（12：#83 ①零派发亲测 2 + ②纯展示锚 3
+ ③命令通道 3 + ④行盒校准 4）；`test/unit/popover-family.test.ts`（10：#84 ①token 链 3 +
②四弹层归位 3 + ③投影口径 2 + ④边界 2）；`test/unit/send-mode-combobox.test.ts`（14：#85
①结构/退役零命中 5 + ②同源派发 3 + ③键盘可达 4 + ④显隐语义 2）。
重锚（带归因零放宽，六文件八处）：input-area.test.ts（①chip 载体 select→combobox 结构重写 +
②FR-CHAT-06 联动用例题注载体注记 + ④药丸化 display 锚重锚 + #82 守卫双锄——行为断言零改动）；
design-tokens.test.ts（投影计数 2→4 + TOKEN_LIST 增 --sd-popover-bg）；file-menu.test.ts
（投影计数 2→4——载体零新增语义不变）；usage-detail-card.test.ts（背景 --sd-surface→
--sd-popover-bg + 投影补锚——语义重锚非放宽：背景/投影双重锄）；visual-spacing.test.ts
（xs 75→77 / radius-sm 32→33 / 总量 112→114·36→37——#83 .header-actions gap xs + #85
.steer-chip gap xs + .send-mode-menu radius-sm，#85 行密度面走 6/10/1px 字面域零新增档值）；
visual-typography.test.ts（xs 14→15 / md 21→22 / 总量 73→75——#85 自绘行两档）。计数面增量
全部亲读归因逐处注记；哨兵语义（裸档值/裸投影/裸 hex 清零）零触碰零放宽。

## 3. P-10 变异自证（≥1/项；/tmp 备份→变异→定向跑→还原，逐轮 sha256 核证；逐轮还原完毕再进下一变异）

| # | 变异（注入演练） | 定向跑 | 红计数 | 还原核证 |
|---|---|---|---|---|
| 1（#83） | 监听复活：main.ts 恢复 `statusLine.addEventListener("click", … switch_model)` | `vitest run test/unit/header-status-display.test.ts` | **2 failed / 10 passed**（零派发计数 [ {kind:'switch_model'} ] got 1 + 源码零监听锚） | sha256 `febe78b4…` 复核一致 |
| 2（#83） | 行盒回退：.header-row min-height 28px→24px | 同上 | **1 failed / 11 passed**（28px 静态锚） | 同上（styles.css `53d11122…`） |
| 3（#84） | fallback 回退 transparent：--sd-popover-bg fallback 改 transparent | `vitest run test/unit/popover-family.test.ts` | **1 failed / 9 passed**（实色链字面锚） | 同上 |
| 4（#84） | 单弹层回退：.usage-card background 改 var(--sd-surface) | 同上 | **2 failed / 8 passed**（归位锚 + surface 清零锚） | 同上 |
| 5（#85） | 同源派发改旁路：selectSendMode 去 change 派发改直调 setRunState | `vitest run test/unit/send-mode-combobox.test.ts` | **2 failed / 12 passed**（标签同步面断裂 + 同源派发源码锚） | main.ts `febe78b4…` |
| 6（#85） | 撤键盘导航：触发钮 keydown 去 ↑/↓ 接线 | 同上 | **2 failed / 12 passed**（环绕导航 + Enter 高亮位选中） | 同上 |
| 7（#85） | select 复活：模板 combobox 钮回退裸 `<select>` | 同上 | **5 failed / 9 passed**（退役零命中 + combobox 语义 + 标签单源 + 同源派发两用例） | chatPanel.ts `2c648461…` |

七变异逐轮当轮还原（sha256 七次复核均与 /tmp 备份 orig.sha256 一致，`sha256sum -c` 终态三文件
全成功）；/tmp 备份用后即清路径 /tmp/task057-mut/；还原后全量 817+48 复绿（§2 终态亲跑）。
**变异红合计 15**（#83 项 3 / #84 项 3 / #85 项 9——均 ≥1/项达标）。

## 4. FR 追溯（本批三 Issue → 实现文件:位置）

| Issue 验收点 | 实现位置 |
|---|---|
| #83 状态行 click/dblclick 零行为（无 QuickPick 弹出） | webview/main.ts:1319-1321（双监听删除 + 退役注记）；test/unit/header-status-display.test.ts ①（jsdom 亲测零派发） |
| #83 title 语义更新 + 纯展示 CSS 面 | src/panel/chatPanel.ts:671-674（模板 title）；webview/styles/styles.css:256-266（cursor default + :hover 规则退役） |
| #83 switchModel/switchThinking 命令通道仍可用 | src/panel/hostActions.ts:108-143（QuickPick 实现零改动 + 头注记）、src/panel/chatPanel.ts:215-220（委托成员）、src/extension.ts:140-141（注册零触碰）、package.json:79/84（contributes 零触碰） |
| #83 宿主消息路由退役（协议成员兼容窗） | src/panel/chatPanel.ts:272-277（case 删除 + 注记）；src/panel/messages.ts:226-227（成员保留，零触碰） |
| #83 行盒 28px + 双钮 28×28 恒等 + 水平排布 + 中线共线 | webview/styles/styles.css:198-216（.header-row min-height 28 / .header-actions inline-flex+center+gap xs / .session-name line-height 28）；.header-actions button 28×28（#73 规则原样，header-convergence 双锄） |
| #83 状态行内容功能保持（refreshStatusLine 零改动） | webview/main.ts:721-729（零触碰——composer-batch-a tok/s 断言回证） |
| #84 --sd-popover-bg token（fallback 非透明） | webview/styles/styles.css:53-60（:root 定义恰一处）；消费：:937（.cmd-menu，载 #file-menu）、:1082（.model-menu）、:1131（.usage-card）、:1362（.send-mode-menu #85 入族） |
| #84 四弹层投影一致（--sd-shadow，B-⑧ 例外取消） | styles.css:940/.model-menu:1085/.usage-card:1134/.send-mode-menu:1365（+ B-⑧ 冲突裁决注记 :1346-1353）；计数门禁重锚 design-tokens/file-menu 双面 |
| #84 弹层定位/锚定零触碰 + --sd-surface 本体保留 | styles.css 四规则 bottom calc(100%+4px)/z-index 20 原样；:52 定义原样 + .settings-row 消费原样 |
| #85 combobox 载体 + select 全量退役 | src/panel/chatPanel.ts:692-698（触发钮）/ :707-709（弹层）；webview/main.ts:44-50（引用改造）；test/unit/send-mode-combobox.test.ts ①（select#send-mode 零命中锚） |
| #85 两行自绘（语义说明小字 + 当前项标记） | webview/main.ts:1383-1411（renderSendModeMenu）；webview/styles/styles.css:1089-1121 |
| #85 FR-CHAT-06 change 路径零改动 | webview/main.ts:1321-1328（change 监听体：setRunState 语义原样）、:1366-1372（selectSendMode 同源派发）、:3007-3008（config 挂点 + 标签同步）；读值面 :337/:846 零改动 |
| #85 键盘可达（#97 协议复用）+ 外点收起 + Esc | webview/main.ts:1354-1364（CommandMenuState 第四实例 + 空集复位）、:1421-1455（触发钮 click/keydown + dismiss）；test ③（↑↓ 环绕/Enter 选中/Esc/外点/焦点保持） |
| #85 仅 running 显隐 + 弹层随载体收隐 | webview/main.ts:764-768（setRunState 联动）；test ④ |
| #85 弹层家族规格同引（popover-bg/shadow/锚） | webview/styles/styles.css:1048-1086（.steer-chip 载体面 + .send-mode-menu 壳）；test ① 末用例静态锚 |
| #84 验收「深浅主题截图留痕」 | **未自动化（jsdom 无渲染引擎）**——UI 手工项豁留（§1 #84 表末行注记），真机走查归总调度/核验通道 |

## 5. 设计偏差清单（对 Issue 正文/设想的偏离 + 理由）

1. **#83 宿主 case 分支删除 vs #73 open_history 路由保留先例相异**：#73 批次保留 chatPanel
   `case "open_history"` 路由（QuickPick 通道四面锚）；本批 Issue #83 正文明示「宿主消息处理
   退役（协议成员可保留兼容窗口——实现侧裁决）」，故 case 分支删除、协议成员保留为兼容窗。
   两先例并存以各自 Issue 正文为准；若总调度裁定向 #73 口径对齐（路由保留作通道锚），恢复
   两 case 分支为三行改动（hostActions 成员与命令注册零触碰）。
2. **#83 FR-MOD-01① 澄清未代行基线修订**：见 §1 #83 澄清注记——入口①状态栏退役属 FR 验收
   标准载体变更，须总调度裁决通道处理；本批以 Issue 正文为实现权威（研发写域不含
   docs/requirements.md）。
3. **#84 「背景三变体」诊断与本批亲读现值不符**：Issue 根因表称四弹层背景三变体（cmd-menu
   记 var(--sd-bg)）——亲读现值四容器规则同引 var(--sd-surface) 单一变体（§0）。差异疑为
   建号时口径笔误或行号漂移误读；统一方向与根因定性（transparent 兜底）不受影响，落档备查。
4. **#85 change 监听体增一行 refreshSendModeLabel**：Issue「触发既有 change 语义回调（零协议
   改动，仅 UI 载体替换）」——监听体 setRunState 语义原样保留，新增的标签同步是载体替换的
   显式化补偿（select 时代 option 文字由浏览器原生同步，button 载体无此原生面）；FR-CHAT-06
   语义（占位符/组帧模式/队列）零改动（test ② 行为等价回归锚定）。
5. **#85 send-mode-menu 横向锚 right:0**：Issue 复用「bottom calc(100%+4px) 锚定」（纵向家族
   口径字面），横向锚未规定——chip 居底部行右半，取 right:0（left:0 的右半镜像，model-menu
   锚定语义的同位换向）；纵向锚与 z-index 家族口径严格一致（test 断言冻结）。
6. **#85 触发钮 Space 键收态开/开态键行为**：开态 Space 未拦截（keyup 原生 click → 切换收起）；
   ARIA combobox 严格形态下 Space 常为开合键，本实现 Space 开态收起、Enter 选中——键盘协议
   以 Issue「↑↓/Enter/Esc」三键字面为准，Space 行为为原生副作用非规格项，落档备查。
7. **#83/.header-actions gap 取 var(--sd-space-xs)（4px）**：Issue 未规定钮间距值；#73 前
   字符钮 inline 排布的模板空白分隔观感 ≈4px，取 xs 档（token 体系内、间距档值合法域），
   visual-spacing 计数归因重锚。

## 6. 自检声明

- 写权限范围确认：仅 webview/main.ts、webview/styles/styles.css、src/panel/chatPanel.ts、
  src/panel/hostActions.ts、test/unit/（5 改 3 新）、docs/tasks/TASK-057-batchD-paradigm.md
  ——`git status --short` 十改动 + 三新增亲证，零越界（messages.ts 协议、webview/render/、
  extension.ts、package.json、docs/requirements.md、docs/test-cases.md、docs/verification/、
  DevelopmentGuidelines/ 均未触碰）。
- 无 git 写操作（无 commit/tag/branch/stash；只读 git status/diff 自检）。
- 无平台写操作（GitHub Issue 仅无 token 公共 GET 复核三张正文；未回写 Issue 状态/评论——
  闭环回写属总调度职责）。
- /tmp 变异演练零仓库污染（/tmp/task057-mut/ 备份用后即清；sha256 核证记录见 §3）。
- 测试义务履行：#83 含状态行零监听断言（click/dblclick 零派发亲测 + 源码零监听锚）+ 纯展示锚
  （title 语义 + CSS 面 + 内容功能保持）+ 命令通道保留锚（hostActions/extension/package.json
  三面）+ 行盒 28px 静态锚（含双钮 28×28 恒等与水平排布容器锚）；#84 含四弹层 background
  统一 token 锚 + fallback 实色链锚 + 投影口径锚（计数 4 + 零硬编码双锄）+ 定位边界锚；
  #85 含 combobox 结构锚 + 两行选中同源 change 派发锚（FR-CHAT-06 零改动：占位符联动 +
  Enter 组帧 mode 双向回归 + 派发源码锚）+ 键盘可达锚（#97 协议复用：环绕/Enter/Esc/外点/
  焦点保持）+ select 退役 grep 零命中锚（DOM + 模板可执行源 + cast 三面）；重锚带归因零
  放宽（§2 六文件逐处注记）；P-10 变异 7 轮全红全还原（≥1/项：#83×2 / #84×2 / #85×3）。
