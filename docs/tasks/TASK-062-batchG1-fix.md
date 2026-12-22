# TASK-062 ｜ 批 G1：#105 缺陷修复 + #104 状态行瘦身（研发实现批）

> 来源：Issue #105（type:bug，人类报障——旧会话输入框被裁出视口）+ Issue #104（type:feature，人类意图澄清——状态行模型名/thinking 拼段退役，#83 规格解读偏差勘误）；Issue 正文为权威（无 token 公共 GET 复核全文 + #105 预研注记评论亲读）。
> 执行：研发 Agent（fresh context）。
> **编号防撞注记（P-21）**：任务书原指定 TASK-061 号位——派发时 grep 亲证已被 `TASK-061-issue105-descope.md`（总调度建号/流程回正单）占用（TASK-059/060 亦在案被并行会话占用），按唯一序列规程**顺延取号 TASK-062**。

## 1. 修向与改动位置（逐项：根因 → 修向 → 文件:行）

### 1.1 #105（BUG）选旧会话后输入框被裁出视口 → **#D-14 登记面（详案载体 = 本单）**

- **根因（Issue 正文权威 + 建号方亲证）**：#86 单列回归把 `#app-shell` 改 `flex-direction: column` 后，`#chat-main` 成为列轴 flex 项而缺 `min-height: 0`——`min-height: auto` = 内容最小高度（`#messages` 滚动容器对父链 intrinsic 贡献非零 = 全部历史消息固有高度）→ 旧会话长历史撑开主列超出 100vh → 底部被 `overflow:hidden` 裁切 → `#input-area` 出视口。新会话（短历史）不触发、旧会话必现；行布局时代高度来自交叉轴 stretch（潜伏）；jsdom 无布局引擎测不出（与 #82 显隐病同族 jsdom 盲区）。
- **修向（Issue 方案 = 一行守卫 + 静态断言防线）**：`#chat-main` 补 `min-height: 0`（与既有 `min-width: 0` 对称成对——双轴收缩守卫）。落地：**`webview/styles/styles.css:2041`**（规则 `#chat-main` 起 :2033；守卫注释随行——注：该规则位于「零裸色值」扫描段内，注释 issue 号不带井号书写，规避 `#105` 三位十六进制样 token 误伤，#105 预研注记陷阱亲证口径）。
- **连带检查（滚动链完整性）**：`#messages`（flex:1 + overflow-y:auto，:288）——overflow 非 visible 的 flex 项自动最小尺寸依 CSS Flexbox §4.5 归零，链完整、零新增声明；`#app-shell`（列布局 + 100vh + overflow:hidden，:2022-2027）裁切面原样（守卫防的对象）。`#settings-screen:2458` 既有 `min-height:0` 为另一独立规则（同构守卫先例，非本批改动）。
- **#D-14 登记建议**：#105 = 真实使用暴露缺陷（人类报障穿透），按 P-04 登记纪律应入 #D 索引——序列亲证 #D-01~#D-13 完整、**#D-14+ 零高位**（docs/review/report-2026-12-21b.md R-04 第 40 次实测口径）；本单为详案载体（#D-13 教训：任务单含 #D-NN token 即 CI 可溯），DevelopmentGuidelines 索引行补录留总调度域。

### 1.2 #104 状态行信息瘦身（#83 规格解读偏差勘误）

- **根因（勘误定性，Issue/TASK-060 在案）**：#83 立项时把人类诉求窄化为「交互退役、显示保留」；次日 #81 落地底部模型钮次文本后，状态行保留的模型名/thinking 显示成为纯冗余（两批次时序盲区）。
- **修向（Issue 瘦身清单逐项）**：
  1. **拼段退役**：`refreshStatusLine` 移除 `currentModel`/`currentThinkingLevel` 前缀——**`webview/main.ts:723`**（`let text = STATE_TEXT[runState]`；函数 :722-732；状态行 = 运行状态 + tok/s，A-④ 实时/定格段原样）；「(未设置模型)」占位随拼段退役（未设置态由底部模型钮占位文本承载）；
  2. **model_info 双写点只删状态行消费**：`refreshHeader` 删 `refreshStatusLine()` 调用（**`webview/main.ts:706-708`** 注记在位；按钮消费 `modelNameEl`/`modelThinkingEl` 保持——模型名/thinking 唯一常驻位 = 底部模型钮 #81 交付面；协议 `model_info` 零改动）；
  3. **title 收敛状态语义**：**`src/panel/chatPanel.ts:678`**（`title="会话状态（运行状态 · 速度）"`——原「运行状态 · 模型 · 速度」模型段退役）；
  4. 连带：`webview/main.ts:700` 注释「与状态栏…同步」陈旧引用随批改写（底部选择器 = 模型展示唯一常驻位）。`currentModel`/`currentThinkingLevel` 变量保留（#79 信息卡 hover title + 模型菜单当前项标记消费面——Issue 边界「不动信息卡」）。

## 2. 测试面（新增/改写）

| 面 | 文件 | 内容 | 计数 |
|---|---|---|---|
| #105 静态锚 | `test/unit/layout-chain-guard.test.ts`（新增） | ① 裁切链三件套静态锚（剥注释匹配——hidden-guard 同口径）：`#chat-main` 双轴 min-width/min-height + flex:1/列向、`#app-shell` 列布局+100vh+overflow:hidden、`#messages` flex:1+overflow-y:auto | 3 例 |
| #105 DOM 高度约束锚 | 同上 | ② 真实 getHtml 模板挂载 + 真实 styles.css `<style>` 注入 + **300 段长历史**入 #messages-col → computed 声明锚：`#chat-main` min-height=**"0px"**（修复前 jsdom 实测 "auto"）+ `#app-shell` height="768px"（100vh×jsdom 默认视口，测试侧字面量锚）+ overflow=hidden + `#messages` overflow-y=auto + `#input-area` 在壳内。**#D-10 口径注记在文件头与断言旁**：jsdom 无布局引擎——本锚为声明级因果链锚非像素锚，真机裁切行为不在本门禁可见面 | 1 例 |
| #104 瘦身锚（断言同步改写） | `test/unit/header-status-display.test.ts`（#83 既有单测改写——Issue 验收 4 授权「拼段相关既有断言改写」） | title 语义（模型段字面退役 + 新 title 字面锚）；model_info 后状态行零模型名/thinking 拼段（jsdom）；「(未设置模型)」占位退役（空 model_info 双锚：状态行零占位 + 底部模型钮承载）；**底部模型钮零回退**（#81 交付面：模型名 + thinking 次文本）；退役面源码锚（refreshStatusLine 函数域 grep 零命中 + refreshHeader 状态行消费删除/按钮消费保持）；运行态 tok/s 段回归（+2000 tok / 2s = 1000 tok/s，时钟定步进） | 2 例改写 + 4 例新增 |
| #104 保留面回归（既有零改动全绿） | `usage-row-rich`（#81 按钮交付面）/ `composer-batch-a` A-④（tok/s 全套）/ `model-menu`/`protocol` 等 | 既有断言语义零放宽，全量绿佐证 | — |

新增合计 **8 例**（#105 ×4 + #104 ×4），改写 2 例（#104 title/内容断言）。#105 验收 1（真机/浏览器视口内输入区可见）= jsdom 不可见面，留真机复核（§5 遗留）。

## 3. P-10 变异自证（/tmp 备份→变异→定向跑→还原，逐轮 sha256 核证；≥1/项达成）

| 轮 | 变异 | 定向跑结果 | 还原核证 |
|---|---|---|---|
| #105 | 删 `#chat-main` 的 `min-height: 0` 声明（回归 #86 断裂面） | `layout-chain-guard` **2 红**/4（静态锚 + DOM computed "auto" 双防线齐红） | sha256 复原一致（1aece1d2…）→ 4/4 复绿 |
| #104 | `refreshStatusLine` 拼段复活（恢复 currentModel/currentThinkingLevel 前缀） | `header-status-display` **3 红**/16（信息瘦身 + 占位退役 + 退役面源码锚） | sha256 复原一致（1461ffb3…）→ 16/16 复绿 |

变异红合计 **5**（2+3）；/tmp 备份用后即清。

## 4. 门禁全绿（亲跑）

- `npm run typecheck` → exit 0；
- `npm run build` → exit 0（esbuild，media 产物 gitignore 不入树）；
- `npm run verify:unit` → **63 文件 862 用例全绿**（含新增 layout-chain-guard 4 例 + header-status-display 12→16 例）；
- `npm run verify:integration` → **8 文件 48 用例全绿**。

## 5. 遗留与移交（非本批写权面）

1. **#105 真机/浏览器验收**（Issue 验收 1：旧会话切换后输入区可见、消息区内滚——截图留痕）：jsdom 布局盲区（#D-10 口径）非本批门禁可见面，留总调度/人类真机复核；静态+声明锚已锁死回退面（变异双红）。
2. **FR-MOD-01① 澄清修订义务**（Issue 方案 4）：状态行模型展示载体退役 → FR-MOD-01「状态栏为纯展示面（当前模型/运行状态/速度）」及 FR-MOD-03 状态栏展示引用需随批澄清（#20 先例口径，v0.10→新修订）——**需求基线修订归总调度裁决通道派产品 Agent 执行**（研发无 docs/requirements.md 写权；TASK-057 §1 同构留档先例）。
3. **#D-14 索引行补录**：详案在本单 §1.1（P-04 纪律 + #D-13 CI 可溯教训），DevelopmentGuidelines #D 索引行补录留总调度域。

## 6. 自检声明

- 写权限范围亲证：`git status --short` = webview/styles/styles.css、webview/main.ts、src/panel/chatPanel.ts、test/unit/layout-chain-guard.test.ts（新）、test/unit/header-status-display.test.ts、本任务单——全部在批 G1 授权域内；docs/requirements.md / test-cases / verification / DevelopmentGuidelines 零触碰；
- **无 git 写操作**（零 commit/tag/branch/stash；只读 git status/diff 用于自检）；
- **无平台写操作**（Issue 读取经无 token 公共 GET，只读；未回写/未加标签）；
- 协议域零改动（`model_info` 消息形状/case 分派原样——`test/unit/protocol.test.ts` 等全绿佐证）；render 消息域零触碰。
