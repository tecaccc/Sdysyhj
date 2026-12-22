# 独立核验报告 · 批次 D（#83/#84/#85 范式统一三连，TASK-057）

交付 = dc28bd7b5b406ebc...（dc28bd7），基线 = dc28bd7^。

## 一、证据头（环境与纪律声明）

- 核验人：独立核验 Agent（fresh context，研发会话零继承）。
- 环境：`git clone --no-hardlinks /data/workspace/Sdysyhj /tmp/sdysyhj-verify-r14/repo` →
  `git checkout ready-for-verify-r14`；`git rev-parse HEAD` = **dc28bd7b5b406ebc1b63818733d03543b3da57a9**
  （= 交付 sha 亲证）；`git status --porcelain` **空**（克隆清洁亲证）。
- 依赖：`npm ci --prefer-offline --no-audit --no-fund` 成功（node_modules 在位，
  `@earendil-works/pi-coding-agent` lock 版本 1.8.0 亲读）。
- 主仓 /data/workspace/Sdysyhj 全程零触碰（只读源）；全部执行在 /tmp 克隆内。
- 平台写操作：**零**。Issue #83/#84/#85 正文经无 token 公共 GET
  （`api.github.com/repos/tecaccc/Sdysyhj/issues/83|84|85`）亲读全文——三正文与
  TASK-057 落地规格逐项比对（研发裁决注记仅作只读参考，见下文逐项判读）。
- 研发自述（TASK-057 / commit 报文 / 一切计数）一律按宣称处理：全部命令亲跑、
  全部锚点亲读、变异亲做。
- 本报告为唯一正式产物；/tmp 变异备份用后经 sha256 全量核证仍保留于
  /tmp/sdysyhj-verify-r14/mut-backup/（克隆工作树内零污染亲证见下）。

## 二、门禁亲复跑（宣称 62 文件 817 / 48 / 全绿——逐一亲证）

| 门禁 | 命令（亲跑） | 结果 | 与宣称比对 |
|---|---|---|---|
| typecheck | `npm run typecheck`（tsc --noEmit） | exit 0 零报错 | ✅ 一致 |
| build | `npm run build`（esbuild） | Done：host bundle + webview bundle（media/main.js 683.9kb、main.css 46.7kb） | ✅ 一致 |
| unit | `npm run verify:unit` | **62 文件 / 817 用例全绿** | ✅ 与宣称 62/817 精确一致 |
| integration | `npm run verify:integration` | **8 文件 / 48 用例全绿** | ✅ 与宣称 48 精确一致 |
| 裸跑 | `npx vitest run` | **70 文件 / 865 用例全绿**（62+8 收集面一致，docs/ 冻结脚本零误收） | ✅ 一致 |
| audit 双口径 | `npm audit --omit=dev` / `npm audit` | **both: found 0 vulnerabilities** | ✅ 一致 |
| 变异还原后终态 | `npm run verify:unit` + `verify:integration` 复跑 | **62/817 + 8/48 复绿**（变异轮零残留） | ✅ 一致 |

## 三、逐 Issue 独立取证

### #83 头部状态行模型选择残留退役 + 双钮水平对齐

| 验收点 | 独立取证（亲跑/亲读） | 结论 |
|---|---|---|
| 状态行双监听退役 | `grep -n "switch_model\|switch_thinking" webview/main.ts` → **仅 :1318 退役注记一行**（可执行源零命中）；`grep dblclick` 同样仅注释；diff 亲读删除行恰为 `statusLine.addEventListener("click"…switch_model)` 与 `dblclick…switch_thinking` 两条 | ✅ |
| 宿主 case 退役（协议成员保留） | chatPanel.ts:273-276 退役注记亲读；`case "switch_model"/"switch_thinking"` 可执行源零命中（#73 先例 `case "open_history"` :267 原样保留——两口径以各自 Issue 正文为准，TASK-057 §5.1 已留档）；messages.ts:226-227 协议成员 `{ kind: "switch_model" }`/`{ kind: "switch_thinking" }` **在位**（协议零触碰 diff 亲证见「协议纪律」节） | ✅ |
| 命令面板通道保留 | hostActions.ts:112 `showModelPicker` / :132 `showThinkingPicker`（QuickPick 实现体逐行亲读，guard/listModels/setModel/cycleThinkingLevel 完整）；extension.ts:140-141 `registerCommand("sdysyhj.switchModel"/"sdysyhj.switchThinking")` 在位；package.json:79/84 contributes 在位；chatPanel.ts:215-220 委托成员在位 | ✅ |
| title 语义更新 | chatPanel.ts:673 `title="会话状态（运行状态 · 模型 · 速度）"`（「点击切换模型」全仓模板零命中） | ✅ |
| 行盒 28px 静态锚 | styles.css:205 `.header-row min-height: 28px`；:208-216 `.header-actions{display:inline-flex;align-items:center;gap:var(--sd-space-xs)}`；`.session-name line-height: 28px`；`.header-actions button` 28×28（#73 规则原样）；status-line `cursor: default` + `:hover` 规则退役。header-status-display.test.ts ④ 四用例亲跑绿 | ✅ |
| refreshStatusLine 零改动 | 函数体亲读（拼段原样：模型 · thinking · 状态 + tok/s）；diff grep `refreshStatusLine/tok/s` 零改动行 | ✅ |
| FR-MOD-01① 澄清方向留档 | TASK-057 §1【#83 FR 澄清方向】亲读：入口①退役 → 双入口现状声明 + 「影响面评估→总调度裁决→人类通报→产品 Agent 修订」通道声明 + 未改 docs/requirements.md（本 commit docs/ 域 diff 仅 TASK-057 新增一件，亲证） | ✅ 留档到位 |

### #84 弹层背景实色化统一（--sd-popover-bg token）

| 验收点 | 独立取证 | 结论 |
|---|---|---|
| token 亲读 | styles.css:60 `--sd-popover-bg: var(--vscode-editorWidget-background, var(--sd-bg));`——主值 editorWidget-background + fallback **--sd-bg**（:50 实色链 sideBar→editor 双级，非 transparent）✅ Issue #84 正文字面定义一致 | ✅ |
| 四弹层归位 | `.cmd-menu`:937（#file-menu 载体复用零新规则——popover-family.test.ts ② 末用例断 `className="cmd-menu"` + `.file-menu{` 零存在亲证）/ `.model-menu`:1131 / `.usage-card`:1359 / `.send-mode-menu`:1362——**四规则 background 全引 `var(--sd-popover-bg)`**（grep 亲读） | ✅ |
| 投影统一 | 四规则 `box-shadow: var(--sd-shadow)` 全在位（:940/:1085/:1364/:1085 域内亲读）；`--sd-surface` 引用在四弹层规则内清零 | ✅ |
| B-⑧ 裁决注记亲读 | styles.css:1346-1353 .usage-card 注释：「B-⑧ 弹层投影计数 2 冻结」例外随 Issue #84 正文裁决取消（「弹层脱离锚定元素浮起，投影是分层的主要线索」），计数 2→4，重锚归因双面指向 design-tokens/file-menu | ✅ 注记在位 |
| 投影计数门禁重锚判读 | design-tokens.test.ts：`toBe(2)`→`toBe(4)` **精确等值重锚**（非 ≥ 放宽）+ TOKEN_LIST 增 `--sd-popover-bg`（token 完备面收紧）；file-menu.test.ts：同 2→4 精确重锚 + 「载体零新增」语义原样；usage-detail-card.test.ts：背景断言 `--sd-surface`→`--sd-popover-bg` **且新增 box-shadow 断言（双重锄，比基线更严）**。判读：**精确重锚非放宽** | ✅ |
| 边界（定位/锚定零触碰） | 四规则 `bottom: calc(100% + 4px)` + `z-index: 20` 亲读在位；`--sd-surface` 本体保留（:52 定义 + :2491 .settings-row 消费原样——token 不孤儿化） | ✅ |
| 根因表差异落档复核 | 基线 dc28bd7^ styles.css 亲读：四容器 background 均为 `var(--sd-surface)`（恰 4 处命中，含 .settings-row）——**单一变体**，证实 TASK-057 §0 对 Issue #84 根因表「三变体」的更正属实；transparent 兜底根因定性不变 | ✅ 差异落档准确 |

### #85 插话模式自绘下拉入族（combobox）

| 验收点 | 独立取证 | 结论 |
|---|---|---|
| combobox 结构亲读 | chatPanel.ts:692-698 触发钮（`role="combobox"` + `aria-haspopup="listbox"` + `aria-expanded="false"` + `hidden` + `value="steer"` + title FR-CHAT-06 完整语义 + 自绘 ▾ `.model-caret` 同规格）+ :707-709 `#send-mode-menu`（`role="listbox"` + `hidden`，弹层殿后 model-menu 同口径） | ✅ |
| select 退役 grep 零命中 | 模板 `<select` 零命中（chatPanel.ts 唯一命中 = :692 退役注记）；main.ts diff 亲读：`as HTMLSelectElement` → `as HTMLButtonElement`（:46）；残留 `HTMLSelectElement` 两处（:2527/:2772）= 设置屏/键盘分派既有代码，diff 零触及（亲证）；DOM `select#send-mode` 零存在由 send-mode-combobox.test.ts ① 断言亲跑绿 | ✅ |
| 两行自绘亲读 | main.ts:1383-1411 renderSendModeMenu：label+desc 两行 + 语义说明小字（steer「运行中插话，本轮立即送达」/followUp「本轮结束后作为下一条消息处理」）+ 当前项 ✓（`.model-item-check` 复用）+ `aria-selected` | ✅ |
| selectSendMode 同源 change 派发亲证 | main.ts:1366-1372：`sendModeEl.value = mode` + `sendModeEl.dispatchEvent(new Event("change", {bubbles:true}))`——**change 事件同链派发非旁路直调**；上邻监听体 :1321-1328 = `refreshSendModeLabel(); setRunState(runState);`（diff 亲读：原 `setRunState(runState)` 语义原样保留 + 一行标签同步显式化）；读值面 :337/:841/:846/:3007 零改动（diff 仅 5 删除行全部枚举核对：cast/注释/双监听/旧监听体单行）；FR-CHAT-06 集成面 pi-bridge.test.ts steer 插话排队用例在 48 全绿内 | ✅ |
| 键盘协议复用亲跑 | `new CommandMenuState()` 恰四实例亲证（:1354 sendModeMenu / :1574 fileMenu / :1931 cmdMenu / :2013 modelMenu——#97 先例第四实例）；↑↓ 环绕（moveUp/moveDown）/ Enter 止默认选中高亮位 / Esc 收起 / 外点 dismiss（:1449-1455 contained 判定）/ aria-expanded 随开合同步；send-mode-combobox.test.ts ③ 四用例 + model-menu-keyboard.test.ts（#97 源面）定向亲跑全绿 | ✅ |
| #84 token 第五消费面锚 | `.send-mode-menu`:1362 `background: var(--sd-popover-bg)` + `box-shadow: var(--sd-shadow)` + `bottom: calc(100% + 4px)` + `z-index: 20`（right:0 横向锚为设计偏差 §5.5 留档——chip 居右半镜像，纵向家族口径不变） | ✅ |
| 显隐语义保持 | main.ts:764-768：`sendModeEl.hidden = !running` + `!running → closeSendModeMenu()`（防孤儿浮层，#82 守卫联动）；send-mode-combobox.test.ts ④ 两用例亲跑绿 | ✅ |

### 协议纪律（研发宣称零触碰——亲证）

```
git diff dc28bd7^..dc28bd7 -- src/panel/messages.ts src/bridge/ src/extension.ts package.json
→ 空（零触碰亲证）
```

- `webview/render/` 零触碰（diff --stat 无该域）；`docs/requirements.md`/`docs/test-cases.md`/`docs/verification/` 零触碰（docs/ 域 diff 仅 TASK-057-batchD-paradigm.md 新增 177 行）。
- src/ 域改动 = chatPanel.ts（28 行，#83/#85 授权模板域）+ hostActions.ts（+4 行注记）——均在 TASK-057 声明写域内；chatPanel.ts 宿主 case 退役属授权域（#76 showFilePicker 退役宿主域先例同构）。
- 改动面合计 14 文件（+1240/-54），与 TASK-057 §6 自检清单（十改 + 三新 + 任务单）一致。

## 四、变异自证（亲做：研发变异复现 4 + 自创 2；全部红捕获）

程序：/tmp 备份（mut-backup/）→ 变异 → 定向跑 → 还原 → 逐轮 sha256 核证。
基线 sha256（克隆现值）：main.ts `febe78b4…9919d1`、styles.css `53d11122…c1dd269`、
chatPanel.ts `2c648461…412ca7fd`——**与 TASK-057 §3 记录的三个文件哈希逐位一致**（独立克隆交叉证合）。

| # | 来源 | 变异注入 | 定向跑 | 红计数（亲跑） | 还原核证 |
|---|---|---|---|---|---|
| R1 | 研发变异 1 复现（#83） | main.ts 恢复 `statusLine.addEventListener("click", … switch_model)` | header-status-display.test.ts | **2 failed / 10 passed**（零派发计数 + 源码零监听锚双红）——与研发宣称 2/10 一致 | sha256 febe78b4… 复核一致 |
| R2 | 研发变异 3 复现（#84） | `--sd-popover-bg` fallback 改 `transparent` | popover-family.test.ts | **1 failed / 9 passed**（实色链字面锚红）——与宣称 1/9 一致 | 53d11122… 一致 |
| R3 | 研发变异 5 复现（#85，变体） | selectSendMode 去 change 派发改旁路直调（保留标签同步行） | send-mode-combobox.test.ts | **1 failed / 13 passed**（同源派发源码锚红）——研发宣称 2/12 系其变体连标签同步一并断（本核验变体仅断派发面）；**红捕获达标，计数差异系变体实现不同非缺陷** | febe78b4… 一致 |
| R4 | 研发变异 2 复现（#83） | `.header-row` min-height 28px→24px | header-status-display.test.ts | **1 failed / 11 passed**（28px 静态锚红）——与宣称 1/11 一致 | 53d11122… 一致 |
| V1 | **自创**（#85） | setRunState 撤 `if (!running) closeSendModeMenu()` 孤儿浮层守卫（研发清单外） | send-mode-combobox.test.ts | **1 failed / 13 passed**（④「回 idle 弹层一并收起——防孤儿浮层 #82」专锚红，失败名逐字命中） | febe78b4… 一致 |
| V2 | **自创**（#83） | 模板 title 回退「点击切换模型」（研发清单外） | header-status-display.test.ts | **1 failed / 11 passed**（② title 语义锚红） | 2c648461… 一致 |

- 六轮**全部红捕获**（4 研发复现 + 2 自创，≥「3 复现 + 1 自创」纪律达标）。
- 终态核证：`sha256sum -c baseline.sha256` 四文件全「成功」；`git status --porcelain` 空；
  变异还原后全量 62/817 + 8/48 复绿（第二节末行）。

## 五、对抗回归（定向复跑 11 文件全绿）

`npx vitest run test/unit/{header-status-display, popover-family, send-mode-combobox,
model-menu-keyboard, file-menu, input-area, usage-detail-card, webview-batch-b,
design-tokens, visual-spacing, visual-typography}.test.ts`
→ **11 文件 / 182 用例全绿**（4.10s）。

重锚 6 文件 diff 逐行亲读判读（「精确重锚非放宽」）：

| 文件 | 重锚内容（亲读） | 判读 |
|---|---|---|
| design-tokens.test.ts | 投影计数 `toBe(2)`→`toBe(4)`（精确等值）+ TOKEN_LIST 增 `--sd-popover-bg`（token 完备面收紧）+ 归因注记 | 精确重锚 ✅ |
| file-menu.test.ts | 计数 2→4 精确等值 + 「载体零新增」语义原样 | 精确重锚 ✅ |
| usage-detail-card.test.ts | 背景断言换 token + **新增 box-shadow 断言**（基线无——双重锄更严） | 收紧 ✅ |
| input-area.test.ts | ①chip 载体断言随 select→combobox 改写（role/aria/value/title/▾/弹层殿后，断言数增）+ ②FR-CHAT-06 联动用例题注载体注记（**行为断言体零改动**）+ ④display 锚「零覆盖」→「inline-flex + [hidden]!important 守卫双锄」（载体替换的语义重锚，守卫面从无断言到有断言） | 精确重锚 ✅ |
| visual-spacing.test.ts | xs 75→77 / radius-sm 32→33 / 总量 112→114·36→37，逐项归因（#83 header-actions gap +1 / #85 steer-chip gap +1 / send-mode-menu radius-sm +1） | 精确重锚 ✅ |
| visual-typography.test.ts | xs 14→15 / md 21→22 / 总量 73→75，归因 #85 自绘行两档 | 精确重锚 ✅ |

计数哨兵均为精确等值断言（`toBe` 非 `>=`），无一处放宽。

## 六、P-08 依赖跳变核证

- `npm view @earendil-works/pi-coding-agent version` → **1.11.0**（在册记录 registry 1.11.0
  无新跳变亲证）；lock `1.8.0`（package-lock 亲读）。
- `npm audit --omit=dev` / `npm audit` 双口径均 **0 vulnerabilities**。

## 七、纪律自证

- 全部命令亲跑（第二节/第四节/第五节表格逐行记录）；全部锚点亲读（第三节逐 Issue 表格；
  main.ts/chatPanel.ts/hostActions.ts/styles.css/messages.ts/extension.ts/package.json 关键行号在文）。
- 研发自述不采信：门禁计数、变异红点、锚点位置均独立复现；与宣称不符处（R3 计数 1 vs 2）
  已查明为变体实现差异并如实记录，非掩盖。
- 变异全程 /tmp 克隆内：备份→改→跑→还原→sha256 逐轮核证六轮全过；终态 porcelain 空 +
  全量复绿双保险。
- 无 git 写操作（clone/checkout 外零 git 变更）；无平台写操作（Issue 正文公共 GET 只读）。
- 主仓 /data/workspace/Sdysyhj 零触碰。

## 八、MANUAL 留痕项（jsdom 无渲染引擎，真机批归口）

以下观感项本核验环境不可自动化判定，列 MANUAL 待真机走查：

1. **#85 combobox 触发钮观感**：药丸 999px + 自绘 ▾ 与 model-selector 触发钮同族观感
   （静态锚已绿：display:inline-flex/appearance:none/font-family 归位——真机观感待批）。
2. **#84 弹层实色观感（深浅主题截图留痕——Issue #84 验收 1）**：token 链静态判已绿
   （fallback 实色非透明），深/浅主题各一实机截图仍豁留（研发 TASK-057 §1 已注记豁留）。
3. **#83 状态行 hover 消隐观感**：cursor:default + :hover 规则退役静态锚已绿，真机悬停
   观感待批。
4. **#83 双钮水平对齐观感**：28px 行盒 + inline-flex center 静态锚已绿，真机视觉中线待批。

## 九、总结论

**PASS。**

- 门禁六面（typecheck/build/unit 62·817/integration 8·48/裸跑 70·865/audit 双口径 0）独立复跑全绿，宣称计数精确吻合。
- 三 Issue 验收点逐项独立取证全部落实：#83 双监听退役 + 命令通道四面保留（QuickPick 函数/注册/contributes/委托）+ 28px 行盒锚；#84 token 字面定义 + 四弹层归位 + 投影统一（B-⑧ 裁决注记在位）+ 边界零触碰；#85 combobox 载体 + select 三面退役零命中 + 同源 change 派发（FR-CHAT-06 读值面/监听体/组帧零改动）+ #97 键盘协议第四实例复用 + #84 token 第五消费面。
- 协议纪律亲证：messages.ts/src/bridge/extension.ts/package.json/webview/render/ 零触碰；改动域与授权清单一致；docs/ 仅任务单新增。
- 变异自证 6 轮（4 研发复现 + 2 自创）全部红捕获、全部 sha256 核证还原；对抗回归 11 文件 182 用例全绿；重锚 6 文件判读为精确重锚非放宽。
- P-08 无新跳变（registry 1.11.0 维持）；audit 0。
- 唯一计数差异（R3 变体红计数 1 vs 研发宣称 2）已归因为变体实现差异并留档，不影响结论；MANUAL 四项观感留痕待真机批。

（报告完）
