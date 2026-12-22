# 独立核验报告 ｜ 批次 B：#97/#98/#99/#100 无障碍/键盘四连（交付 99d846b，TASK-055）

## 0. 证据头

| 项 | 值 |
|---|---|
| 核验角色 | 独立核验 Agent（研发规范「测试 Agent·核验阶段」，fresh context） |
| 核验时间 | 2026-12-22 11:46 ~ 12:0x（预算 90 分钟内） |
| 核验对象 | 交付提交 `99d846b`（分支 ready-for-verify-r12）；基线 = `99d846b^`（8ad18c3） |
| 执行环境 | `/tmp/sdysyhj-verify-r12/repo`（`git clone --no-hardlinks` 自主仓克隆；主仓 `/data/workspace/Sdysyhj` 全程零写） |
| 终态自证 | `git status --porcelain` 空；HEAD = 99d846b；变异涉及双文件 sha256 与交付态逐一相等（见 §4/§7） |
| 权威规格 | Issue #97/#98/#99/#100 正文——**无 token 公共 GET 亲取**（`api.github.com/repos/tecaccc/Sdysyhj/issues/{97..100}`，四张原文落档 `/tmp/sdysyhj-verify-r12/issue-{97..100}-body.md`），未采信任何缓存/转述 |
| 研发自述处置 | TASK-055 任务单、commit 报文、门禁计数一律当「宣称」，全部命令亲跑、全部锚点源码亲读 |
| 平台写操作 | 零（仅公共只读 GET；未动 Issue 状态/评论/标签） |
| 依赖安装 | `npm ci --prefer-offline --no-audit --no-fund` 一次成功（无回退需要） |

**四张 Issue 权威规格要点（亲读原文摘录）：**
- **#97（U-06）**：model-menu 键盘可达 0/3（↑↓ 缺、Enter 无选中、Esc 丢焦）；基准 cmd-menu/file-menu 3/3（CommandMenuState 全套）；对照 usage 卡 Esc 还焦。
- **#98（U-07）**：role=meter + tabindex + aria-expanded 角色错位（WAI-ARIA 1.2 meter 非交互、不支持 aria-expanded）；修向 role=button（valuenow 族保留于内层或 aria-valuetext）。
- **#99（U-08）**：`#errors` 零 aria，showError/showToast/banner 对 AT 静默；对照 #messages aria-live=polite；基准 VS Code 通知 role=alert。
- **#100（U-09）**：宣称 14 面完备 vs 缺口 ≥6 面（明列 8 面：#btn-send/#usage-line/.settings-head-btn/.settings-browse-btn/.settings-stepper-btn/.toolcard-copy/.toolcard-fold-toggle/.error-dismiss）。

---

## 1. 门禁亲复跑（六门禁全绿，宣称同值）

| 门禁 | 命令（亲跑） | 宣称 | 实测 | 判 |
|---|---|---|---|---|
| typecheck | `npx tsc --noEmit` | 0 错误 | exit 0，零输出 | ✅ |
| build | `npm run build`（esbuild 双入口） | 产物均出 | exit 0，宿主+webview 产物出 | ✅ |
| unit | `npx vitest run test/unit` | 58 文件 / 747 例 | **58 文件 / 747 例全绿** | ✅ 同值 |
| integration | `npx vitest run test/integration` | 48 例 | 8 文件 / 48 例全绿 | ✅ 同值 |
| 裸跑 | `npx vitest run`（全量） | — | 66 文件 / 795 例全绿（747+48 无缝） | ✅ |
| audit 双口径 | `npm audit` + `npm audit --omit=dev` | 0 | 双口径均 found 0 vulnerabilities | ✅ |

**新增计数独立拆解**：基线 `99d846b^` worktree 亲跑 unit = **56 文件 / 729 例** → 交付 58/747 →
差值 = **+2 文件（model-menu-keyboard/errors-live-region）+ 18 例**，与宣称「新增 18 例
（keyboard 11 + errors-live-region 5 + composer-batch-a 2）」逐文件对上：keyboard 文件亲数
11 it（①3+②3+③2+④2+⑤1）、errors 文件亲数 5 it、composer #98 新套件亲数 2 it。✅

---

## 2. 逐 Issue 独立取证（源码亲读 + 行为亲跑）

### #97（U-06）model-menu 键盘 0/3 → 3/3 —— 取证全部成立

- **CommandMenuState 第三实例**：`webview/main.ts:1856` `const modelMenu = new CommandMenuState()`
  （cmd-menu:1774 / file-menu:1417 之后第三实例，grep 亲证）。状态机本体
  `webview/render/commandMenu.ts` 亲读：`move()` 模块化环绕（首尾双向）、`reevaluate()`
  空集复位、`highlightedItem` 关态恒 null——环绕/复位语义单源复用成立。
- **↑↓ 环绕导航亲跑**：搜索框 keydown（main.ts:1962-1975）ArrowDown/ArrowUp → `moveDown/moveUp`
  + `preventDefault`（光标语义让位）+ 重渲染 + `refocusModelMenuSearch` 焦点保持；
  行为亲跑 = model-menu-keyboard ①-1 全绿（↓ 首→次→末→环绕回首、↑ 首环绕回末、焦点保持、
  `defaultPrevented` 断言在案）；①-2 过滤后高亮重置首项绿。
- **Enter 选中单源 + #80 守卫内聚（语义不放宽）**：`selectModelItem`（main.ts:1888-1895）
  = `isRunning()` → toast + return（**零派发 + 菜单不关**） else `set_model` + 关菜单；
  click 挂点（main.ts:2071）与键盘 Enter 挂点（main.ts:1984）**同指此单源**。与基线
  内联守卫逐字比对（diff 亲读）：守卫序列原样搬移零改动——「聚焦但零派发」裁决落地，
  锁定行可高亮（可看）、Enter 与 click 逐字同判。**守卫不放宽的载荷证明 = 本轮自创变异
  V-M5（§4）：撤守卫即双通道 3 红**。
- **Esc 还焦双挂点**：搜索框位（main.ts:1976-1980 `closeModelMenu() + modelBtn.focus()`）+
  任意焦点位 document 层 `handleModelMenuDismiss`（main.ts:2114-2119）；行为亲跑 = keyboard
  ③-1/③-2 全绿（含行按钮焦点位 Esc 冒泡路径）。
- **models_list 晚到同步**：main.ts:3035-3044 `syncModelMenuEntries()` 重估 + `focusInMenu`
  探针 → 菜单内焦点则重渲染后 `refocusModelMenuSearch`；行为亲跑 = keyboard ⑤-1 绿
  （空集开菜单 → 晚到列表 → 高亮首项重估 + 焦点保持）。
- **裁决 2 落地亲证**：高亮承载 = `.model-item-active` 视觉类（main.ts:2007 + styles.css:1024
  新规则，selection 底色与 .cmd-item-active 同档）；`aria-selected` 单源保持「当前模型」语义
  （main.ts:2006）——无双写歧义。Enter 含 `!event.isComposing`（IME 组字不误选）。
- **量化口径复判**：0/3 → 3/3 成立（基线 keydown 仅 Esc 关不还焦 + Enter 止传播无选中 +
  全仓零 Arrow 处理——diff 亲读基线态）。

### #98（U-07）角色分离 —— 取证全部成立

- `#usage-line` role=button（main.ts:82）+ tabindex=0 + aria-expanded（button 支持态，#79 保留）；
- valuenow 族迁内层 `.usage-bar-fill`：role=meter + aria-valuemin/max=0/100（main.ts:97-99）
  + aria-valuenow（main.ts:1200）+ **meter 命名裁决落地** aria-label="上下文窗口用量百分比"
  （main.ts:100，量条语义不悬空）；
- **aria-valuetext 全量描述保留在 button**（main.ts:1203——Issue 原文「保留于内层或
  aria-valuetext」两可中择 button 承载，AT 焦点达钮即宣告全量）；空数据态随族同步移除
  （main.ts:1189-1190，按钮本体 valuenow 族零挂，grep 亲证 0 命中）。
- **composer-batch-a 重锚判读（4 处断言，语义不放宽）**：role 断言 meter→button 重锚带归因；
  valuemin/max 断言迁内层；**新增按钮本体 valuenow/valuemin/valuemax 零挂负锚**（判据反严）；
  空数据态断言随族迁内层 + 新增 valuetext 撤除断言；另新增 #98 角色协议例 + Enter 开合零回退例。
  diff 亲读判「精确重锚非放宽」。✅

### #99（U-08）反馈区 live region —— 取证全部成立

- `#errors` 容器 role=log（chatPanel.ts:677 模板静态属性，diff 亲读 = 全文件唯一改动 + 注释）；
- showError 错误卡 role=alert（main.ts:579）；showToast role=status（main.ts:609）；
  banner role=status（main.ts:622）——三通道亲读 + errors-live-region 5 例行为亲跑全绿
  （宿主 error/toast/external_change 消息驱动，getAttribute 结构化断言）。
- 对照锚在测试内亲证：#messages aria-live=polite 先例断言在位（同档 polite 不升级 assertive）。
- **chatPanel 模板写域**：4 行 diff 仅 `role="log"` + 注释——任务书明示授权（#81 先例同域），
  未越域。✅

### #100（U-09）:focus-visible 14 → 22 面 —— 取证全部成立

- 合并块逐选择器亲数 = **22 面**（脚本提取 + 排序核对：原 14 + 新 8）；
- **零死选择器逐面亲证**：8 新面元素真实在位——#btn-send（chatPanel.ts:696 模板）/
  #usage-line（main.ts:80 注入）/ .settings-head-btn（main.ts:2274,2286）/
  .settings-stepper-btn（main.ts:2419,2430）/ .settings-browse-btn（main.ts:2466）/
  .toolcard-copy + .toolcard-fold-toggle（render/messages.ts:376,528,539）/
  .error-dismiss（main.ts:591）——8/8 全活。
- 注释重锚亲读：styles.css §71 注释 14→22 + Issue 100 归因 + 无井号前缀书写约束自证在案
  （三位数字 hex 启发式撞形规避——注释原文亲读确认「Issue 100」无 # 前缀书写）。
- **visual-motion 正则收紧判读（node 亲测）**：`#btn-send[^{]*\{` 选择器域正则当前 20 匹配
  （含 2 处注释扫入面）；原断言 `/transition:/` 与收紧后 `/transition:[^;]*;/` 当前均 0 命中
  （双绿）；**模拟 §71 注释写入「#btn-send/…」字面 → 原正则即假阳性红（复现成功）**——
  证实「注释措辞重锚为主修、正则收紧为防御性精确化」的归因叙述为真，断言语义不减
  （真实 transition 声明形仍必被收紧正则捕获）。✅

### 协议纪律（授权域外零触碰）

- `git diff 99d846b^..99d846b -- src/panel/messages.ts src/bridge/` = **0 行**（亲跑）。
- 交付触碰文件全集 = 12 文件（git diff --name-only 亲证），其中宿主侧仅 chatPanel.ts
  （授权域内 4 行）。main.ts 全量 diff 亲读通卷：改动全部落在 #97/#98/#99 面，零越域零夹带。✅

---

## 3. 变异自证表（亲做 5 向：复现研发 4 + 自创 1；全红捕获，还原 sha256 核证）

| # | 变异（/tmp 备份→改→定向跑→还原） | 定向跑红点（亲跑） | 与研发宣称对照 |
|---|---|---|---|
| V-M1 | 【复现 #1，#97】撤 ↑/↓ 导航接线（moveDown/moveUp 调用置空） | **4 红**（keyboard ①-1/①-2/②-1/④-1），7 绿 | 宣称 4 红（①-1/①-2/②-1/④-1）——**逐例同值** ✅ |
| V-M2 | 【复现 #2，#97】Enter 回退无选中（`if (false && model)`——#97 前旧态） | **7 红**（keyboard ②-1/②-3/④-1/④-2 + webview-batch-b 2 + model-menu-guard 源码锚级联 1） | 宣称 7 红（keyboard 4 + batch-b 2 + guard 级联 1）——**同值** ✅ |
| V-M3 | 【复现 #6，#100】撤 8 面 :focus-visible 新选择器（回退 14 面） | **2 红**（visual-motion 22 面例 + header-convergence 梯度例） | 宣称 2 红——**同值** ✅ |
| V-M4 | 【复现 #4，#98】role 回退 meter + valuenow 回挂按钮本体 | **5 红**：主锚 4（composer-batch-a role 例 + 常规用量例 + #98 角色协议例 + usage-detail-card 重锚 valuenow 例）+ 级联 1（usage-detail-card Enter/Space 例——前序红中断清场致模块态泄漏，次生效应，已查明确诊） | 宣称 3 红（A-③ 两例 + #98 协议例）——实测为宣称**超集**（usage-detail-card 重锚锚亦载荷）✅ |
| V-M5 | 【**自创**，研发六向之外】撤 selectModelItem 内聚 #80 运行态守卫（守卫放宽探针） | **3 红**：model-menu-guard「运行中点击行零派发+toast」例（**click 通道**）+ 守卫单源源码锚例 + keyboard ④-1（**键盘通道**：运行中 Enter 即派发+关菜单+无 toast） | 研发未做此向；实测证 **#80 守卫语义未放宽为载荷断言（双通道同判）** ✅ |

**还原纪律**：每向还原后 `sha256sum -c` 对基线核证成功；终态双文件 sha256 =
`main.ts 0f83c77e…ac71` / `styles.css 81c7195e…4992`（与交付态逐一相等），`git status --porcelain` 空。

---

## 4. 对抗回归（定向 8 文件全绿）+ 重锚 6 处判读

| 回归文件 | 结果 |
|---|---|
| model-menu-guard.test.ts（#80 守卫双面） | 绿 |
| model-rich-row.test.ts | 绿 |
| webview-batch-b.test.ts（#97 重锚面） | 绿 |
| webview-batchA-behavior.test.ts | 绿 |
| merge-send-stop.test.ts | 绿 |
| file-menu.test.ts（CommandMenuState 第二实例对照） | 绿 |
| input-area.test.ts | 绿 |
| paste-badge.test.ts | 绿 |

**8 文件 127 例定向复跑全绿。**

**重锚 6 处 diff 亲读判读（结论：6/6 精确重锚，非放宽）**：
1. webview-batch-b「键盘语义」例：原锚（Enter 不选中）锚定的行为本体即 #97 修复面 → 改锚
   无高亮面（无匹配过滤）零派发判据保留 + **新增有高亮→选中派发正锚**（判据反严）；
2. model-menu-guard「守卫源码锚」例：内联字面 → 单源函数体字面 + **双接线面断言**（click 与
   Enter 双指向单源——分叉回退即红，判据反严）；
3. composer-batch-a A-③ 三例：role/valuenow 族随 #98 裁决迁锚 + **新增按钮本体零挂负锚 ×3**；
4. usage-detail-card ①-3：valuenow=95 迁内层 + **新增按钮本体 null 负锚**；
5. visual-motion 22 面例 + 合并块尾锚（.settings-segment→.error-dismiss）+ **新增 8 面零死选择器
   源码锚 ×9**（元素创建面 grep 入测试防回退）+ transition 正则收紧（node 亲测：措辞重锚后原正则
   亦 0 命中，收紧为防御性精确化——§2 #100 判读）；
6. header-convergence 同款尾锚重锚（合并块单块单声明域不变，新 8 面全入断言域）。

---

## 5. P-08 依赖跳变检查

| 项 | 亲证 |
|---|---|
| lock 在册口径 | package.json + package-lock.json 均 `@earendil-works/pi-coding-agent: 1.8.0`（grep 亲证） |
| registry 最新 | `npm view @earendil-works/pi-coding-agent version` = **1.11.0**（亲跑） |
| 判 | 与在册口径（lock 1.8.0 / registry 1.11.0）一致，**无新跳变**；audit 双口径 0 漏洞（§1） ✅ |

---

## 6. NFR 留痕（真机批 MANUAL，本轮不判）

- **键盘导航真实按键手感**：model-menu ↑↓ 环绕/Enter 选中/Esc 还焦在真实 VS Code webview
  （非 jsdom 合成事件）的按键手感与焦点流——MANUAL 待真机。
- **焦点环观感**：22 面 :focus-visible focus-fill（含 #btn-send/#usage-line）实机 Tab 巡览
  焦点环观感、#input-bottom 同排一致率 2/4 → 4/4 实机复核——MANUAL 待真机。
- 说明：jsdom 无布局引擎（#D-10 既有口径），视觉/手感面按项目惯例列 MANUAL，不构成本轮 FAIL 项。

---

## 7. 纪律自证

1. **不采信自述**：门禁六项全部亲跑同值；新增 18 例经基线 worktree 独立拆解（729+18=747）；
   变异红点数逐向与宣称比对（4/7/2 同值、3→实测超集 5、自创 1 向双通道红）。
2. **主仓只读**：全程在 /tmp 克隆操作；/data/workspace/Sdysyhj 零写零 git 命令污染
   （clone --no-hardlinks 单向只读）。
3. **变异纪律**：/tmp/sdysyhj-verify-r12/mutation-backups 备份 → 变异 → 定向跑红 → 还原 →
   sha256sum -c 核证，五向逐一执行；终态 git status --porcelain 空 + 双文件 sha256 与交付态相等。
4. **平台零写**：Issue 正文无 token 公共 GET 四张亲取（api.github.com），无任何 POST/PATCH；
   唯一正式产物 = 本报告。
5. **权威规格亲读**：#97/#98/#99/#100 四张原文直接消费，未使用前轮缓存（/tmp 既有
   issue-*.json 仅发现未采信）。

---

## 8. 总结论

# **PASS**

- 门禁六项亲复跑全绿且与宣称同值（unit 58/747、integration 48、typecheck 0、build、裸跑 795、audit 双口径 0）。
- 四 Issue 逐项源码亲读 + 行为亲跑全部成立；协议纪律零违背（messages.ts/bridge 零触碰；
  chatPanel.ts 仅授权域 4 行）。
- 变异 5 向（复现 4 + 自创 1）全红捕获、还原 sha256 核证；红点数与宣称同值或为超集；
  **自创 V-M5 守卫放宽探针双通道红——「#80 守卫语义不放宽」由载荷断言亲证**。
- 对抗回归 8 文件 127 例全绿；重锚 6 处亲读判 6/6「精确重锚非放宽」（多处判据反严）。
- P-08 无新跳变；NFR 两项列 MANUAL 真机批。
- **发现（不阻交付）**：V-M4 实测 5 红为研发宣称 3 红的超集——usage-detail-card 的 #98 重锚锚
  亦载荷（研发计数漏列该文件），属「少计不多计」，断言网更密而非更疏；另有 1 例级联红为
  模块态泄漏次生效应，已确诊不构成测试设计缺陷。
- **零 FAIL 项。交付 99d846b 验收通过。**
