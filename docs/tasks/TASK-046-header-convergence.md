# TASK-046 ｜ #73 头部入口收敛（#btn-history 退役 + ＋/⚙ SVG 化 + 头部钮图标钮规格）

> 来源：人类报障驱动双题拆分①（TASK-045-header-composer-buttons 建号单在册）——「右上角存在
> 与当前 UI 不匹配的历史按钮（小时钟）」；总调度方案 A（按钮退役 + 双钮 SVG 化）经人类确认
> 「按照你推荐的决策」。Issue #73 正文 = 完整规格，以其为权威。
> **编号取号（P-21 唯一序列义务执行，TASK-044 同款口径）**：立项前 `ls docs/tasks/` 亲证现存
> 最大编号 = **TASK-045**（TASK-045-header-composer-buttons.md——#73/#74 建号单）→ 本单取
> **TASK-046**（未占用、零撞号亲证：`grep -rn TASK-046` = 0；TASK-046* 前缀零现存文件）。
> 总调度任务书原文写「docs/tasks/TASK-045-header-convergence.md（编号唯一化查现存最大）」——
> 括注即取号义务指令；045 已被建号单占用（P-21 同号复发预防，R-45/#65 判例在册），按括注
> 顺延为 046。若总调度裁决维持 045 字面名，`git mv` 一行即可归位（本单文件名外零耦合）。
> 写权限（纪律）：`src/panel/chatPanel.ts`（getHtml）、`webview/main.ts`、
> `webview/styles/styles.css`（token）、`test/`、本任务单；**禁改**侧栏/bridge/协议
> （messages.ts / hostActions.ts / extension.ts / package.json 全零触碰）；不 commit；
> 禁平台操作；预算 90 分钟；执行者：研发 Agent（worker，fresh context）。

## 0. 权威规格（Issue #73 正文 = 唯一规格源；方案 A 经人类确认）

| 交付物 | 规格（字面锚） |
|---|---|
| ① #btn-history 退役 | DOM 删除 + webview/main.ts **:40**（getElementById 引用）/**:1150**（点击监听）同步移除；**QuickPick 通道保留零改动**（sdysyhj.showHistory 命令 + open_history 协议成员原样） |
| ② ＋/⚙ SVG 化 | **16 视框**内联 SVG、`stroke="currentColor"`、**13×13 渲染**（＋加号线条圆端点 / ⚙齿轮 **Lucide 齿形**） |
| ③ 头部按钮 CSS 归位 | `.header-actions button` 字符钮 → 图标钮规格：**28×28 命中区、grid 居中、--sd-radius-sm、hover --sd-hover-fill、--sd-transition-fast** |
| ④ 新增单测 | 头部钮结构 / 两钮 SVG 存在性 / #btn-history 零命中 / **零 emoji 字面**；input-area.test.ts 头部相关断言同步 |
| ⑤ 门禁与纪律 | typecheck / 628 / 48 / 裸跑 628(+新增) / audit 0；**#46 反馈语义零触碰** |

## 1. #btn-history 退役——交付物 ①

- **DOM（chatPanel.ts getHtml）**：`<button id="btn-history" title="会话历史">🕘</button>` 行删除。
- **webview/main.ts 双点移除**：`:40` `const historyBtn = document.getElementById("btn-history")`
  声明 + `:1150` `historyBtn.addEventListener("click", () => post({ kind: "open_history" }))`
  监听——grep `btn-history\|historyBtn` 双零命中亲证（webview 层无死引用悬空面）。
- **QuickPick 通道保留四面亲证**（零改动）：package.json `sdysyhj.showHistory` 命令贡献 +
  messages.ts `| { kind: "open_history" }` 协议成员 + chatPanel.ts `case "open_history":` 路由 +
  hostActions.ts `showQuickPick` 实现——四面源码锚全部原样，单测 ① 第三例锁定（退役 ≠ 通道删除
  的判别面）。通道唯一入口 = 命令面板；侧栏为唯一会话导航界面（阶段四功能收敛口径）。

## 2. ＋/⚙ SVG 化——交付物 ②

| 钮 | 形态（字面锚） |
|---|---|
| ＋ 新建会话 | `<svg viewBox="0 0 16 16" width="13" height="13">` + `path d="M8 3v10M3 8h10"`（十字双段）、`stroke="currentColor"`、`stroke-width="1.4"`、`stroke-linecap="round"`（线条圆端点，Issue #73 字面）、`fill="none"` |
| ⚙ 设置 | 同视框/尺寸/描边口径 + Lucide settings 齿形：外齿 `path`（24 视框原版 24 段弧齿 × 2/3 缩放入 16 视框，起笔 `M8.15 1.33`、24 处 `a1.33 1.33` 弧齿、闭合 z）+ 内孔 `circle cx="8" cy="8" r="2"`、`stroke-linejoin="round"`、`stroke-width="1.3"`（Lucide 24 版 stroke 2 × 2/3 缩放同源） |

图标口径（FR-CHAT-10③ 同源 + #47 消息流先例）：`aria-hidden="true"` + `focusable="false"`
（SVG 不入读屏/焦点链）+ 双钮 `aria-label`（新建会话/设置——图标无文字，读屏语义走 aria）+
`title` 保留（悬浮提示）。emoji/全角字符字面（＋ U+FF0B / ⚙ U+2699 / 🕘 U+1F558）在
header-actions 承载面全清（#47 视觉契约向头部覆盖：currentColor 单色主题自适应）。

## 3. 头部按钮 CSS 归位——交付物 ③

`styles.css .header-actions button`（:193 域）：

| 修前（字符钮） | 修后（图标钮） |
|---|---|
| `font-size: var(--sd-font-xl)`（字符渲染基座） | 删（去文字性——SVG 自带 13×13 几何） |
| `padding: var(--sd-space-xs) 6px`（字符内距） | `padding: 0` |
| 无几何 | `width: 28px; height: 28px`（命中区，VS Code 工具钮同规格）+ `flex-shrink: 0` |
| 无对位 | `display: grid; place-items: center`（grid 居中） |
| `border-radius: var(--sd-radius-sm)` | 保留（规格成员） |

hover `--sd-hover-fill`（既有块）与 `--sd-transition-fast`（#71 交互族 18 选择器合并块首名）
零改动承接——按压/焦点（pressed/focus-fill）与 reduced-motion 降级同链零触碰。容器
`.header-actions` span 未动（两 28px 命中区相邻 = VS Code 工具栏同构，无新增规则）。

**token 消费面联动**（同步两处门禁计数，历史口径注记在册）：
- `--sd-font-xl` 消费 2→1（visual-typography ② 算术自洽：71→70；余唯一消费 .error-dismiss 原样）；
- `--sd-space-xs` 消费 72→71（visual-spacing ② 算术自洽：107→106；xs 档其余 71 消费面原样）。
- 哨兵零触碰亲证：spacing 裸档值清零哨兵（padding: 0 不入 2/3/4/8/12/20/32px 射程）+
  font-size 裸 px 清零哨兵 + border-radius 档值计数（--sd-radius-sm 28 处不变）全绿。

## 4. 单测——交付物 ④（新增 11 + input-area 同步 4 = 裸跑 +15）

**新文件 `test/unit/header-convergence.test.ts`（11 例，挂载口径 = input-area 同链路：
getHtml 真实模板 → jsdom → 冻结入口直载；P-18 判据解耦——全部字面锚，不 import 实现常量）**：
- ① 退役 3 例：DOM 零存在 + 恰两钮序；main.ts 双点零命中（btn-history/historyBtn）；QuickPick
  通道四面源码锚零改动。
- ② SVG 3 例：＋十字双段圆端点逐属性字面锚（d/stroke/width/linecap/fill）；⚙ Lucide 齿形
  结构（单外齿 path + 单内孔 circle cx8 cy8 + stroke currentColor + linejoin round）；
  双钮 aria-label/title 语义面。
- ③ CSS 3 例：28×28 + grid 居中 + padding 0 + radius-sm；font-size/padding 字符面零挂载；
  hover hover-fill + :active pressed-fill + :focus-visible focus-fill + 交互族 fast 过渡
  （#68/#71 同源合并块成员零变动）。
- ④ emoji 2 例：挂载 DOM .header-actions 三字符全清；宿主模板源 header-actions 段零字面
  （扫描面限头部钮模板段——文件其余注释区的 Issue 引用文字非承载面，先例 =
  messages-visual summary 断言限容器段）。

**input-area.test.ts 头部相关断言同步（新增 ⑤ describe 4 例）**：修前 grep 亲证该文件零
头部断言（「同步」= 补位非改写）——头部钮结构（恰两钮/单 SVG/零文字/aria）+ 两钮 SVG 规格
（16 视框/13×13/currentColor/＋线圆端点/⚙ path+circle）+ 点击行为不变（new_session 投递 +
#46 即时反馈链 + #59 设置路由再点切回——既有语义零触碰回归锚）+ CSS 图标钮规格静态源锚。

**既有断言面同步（3 文件，计数重锚不放宽）**：session-sidebar ⑥（btn-history 点击段退役 →
「DOM 零存在 + webview 零引用 + package.json 命令锚」三面，QuickPick 源码锚原样保留）；visual-
typography ②（xl 2→1 注记 #73 归因）；visual-spacing ②（xs 72→71、总量 107→106 注记 #73 归因）。

## 5. P-10 变异自证（/tmp 备份→变异→跑→还原，零仓库污染，用后即清 rm 亲证）

| 变异 | 手法 | 结果 |
|---|---|---|
| 1「历史钮复活」 | chatPanel.ts 恢复 `#btn-history` 行 | **3 红**（① DOM 零存在 + 序锚 + ④ 模板源零字面捕获）→ 还原全绿 |
| 2「去 SVG 回字符」 | #btn-new 整钮回退 `＋` 字面 | **4 红**（② SVG 规格双例 + ① 结构单 SVG + ④ emoji 哨兵捕获）→ 还原全绿 |
| 3「去图标钮规格」 | styles.css 回退 grid/28×28 面 | **3 红**（③ 几何双文件（header-convergence 2 + input-area 1）捕获——padding 字面复活即断）→ 还原全绿 |

三组变异均红 → 还原后双文件全绿（判别力自证；变异 3 同时跨 header-convergence/input-area
双面命中 = 挂载面 + 同步面双锚互证）。

## 6. 门禁（全绿）

| 门禁 | 命令 | 结果 |
|---|---|---|
| typecheck | `npx tsc --noEmit` | exit 0 |
| unit | `npx vitest run test/unit` | **45 文件 / 595 用例**全绿（580 基线 + 15 新增） |
| integration | `npx vitest run test/integration` | **8 文件 / 48 用例**全绿（零变化） |
| 裸跑 | `npx vitest run` | **53 文件 / 643 用例**全绿（628 基线 + 15 新增；595+48=643 算术自洽） |
| audit | `npm audit` + `npm audit --omit=dev` | 双口径 found 0 vulnerabilities |
| #46 反馈语义零触碰 | ui-golden-dom #46 面（btn-new 点击同步禁用/toast/占位条 <100ms）+ input-area ⑤ 行为例 | 全绿（webview main.ts 仅删 historyBtn 双点，newBtn 监听链零改动亲证） |

## 7. 断点与移交事项（总调度域；本批不扩权）

1. **ledger / #73 平台回写**：本批禁平台操作，Issue #73 状态翻转（agent:done）与 ledger 行
   登记留总调度平台批。
2. **任务单文件名**：任务书原文写 TASK-045-header-convergence.md，括注「编号唯一化查现存最大」
   按取号义务顺延 046（本单题头注记）；若总调度裁决维持字面名 045，`git mv` 一行归位即可。
3. **#74 发送框三钮照搬重排**：双题拆分②（建号单在册），与本批互不阻塞——send/aside 迁
   #input-bottom + 单色反转盘 + stop ghost 红系 + 呼吸保留，独立任务单承接。
4. **⚙ Lucide 齿形真机走查**：24 段弧齿 × 2/3 缩放路径为数学换算（几何正确性 = Lucide settings
   24 版原版同构缩放），13×13 渲染观感/暗色主题对比度留总调度真机走查批（jsdom 无渲染面，
   #D-10 同口径注记先例）。
5. **header-actions 两命中区零间距**：VS Code 工具栏同构（相邻 28px 命中区）；真机走查若判需
   间隙（如 4px gap），一行容器规则属后续批裁量（本批按规格最小面执行）。
6. **open_history 协议成员保留为无 webview 发送方状态**：规格明文「协议成员零改动」——
   chatPanel case 路由 + messages.ts 成员原样保留（未来入口/扩展通道备用面）；本批零删除。

## 8. 自检声明

- 写权限范围确认：实际改动 = `src/panel/chatPanel.ts`（getHtml 头部钮模板域）、
  `webview/main.ts`（historyBtn 双点删除）、`webview/styles/styles.css`（.header-actions
  button 规则域 + 注释）、`test/unit/session-sidebar.test.ts`（⑥ 三面重锚）、
  `test/unit/visual-typography.test.ts`（xl 计数重锚）、`test/unit/visual-spacing.test.ts`
  （xs 计数重锚）、`test/unit/input-area.test.ts`（⑤ 头部同步 describe 新增）、
  `test/unit/header-convergence.test.ts`（新建）+ 本任务单——全部在授权清单内；
  messages.ts / hostActions.ts / extension.ts / package.json / 侧栏 CSS / bridge 零触碰。
- #46 反馈语义零触碰亲证：main.ts 仅删 historyBtn 两点，newBtn/beginNewSessionFeedback/
  endNewSessionFeedback 链零改动；ui-golden-dom #46 面全绿 + input-area ⑤ 行为例锁定。
- QuickPick 通道零改动亲证：四面源码锚（package.json/messages.ts/chatPanel case/hostActions）
  原样，session-sidebar ⑥ + header-convergence ① 双面锁定。
- token 纪律亲证：本批无新 token 定义、无裸色值、无 --vscode- 直引；消费面收缩两处
  （font-xl/space-xs）经 visual-①② 门禁计数重锚（注记 #73 归因，哨兵面全绿）。
- P-10 变异 /tmp 备份用后即清（rm 亲证）；三组变异全红捕获后还原，终态裸跑 643 全绿。
- 无 git commit；无平台读写；typecheck exit 0 亲证。
