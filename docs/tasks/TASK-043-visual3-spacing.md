# TASK-043 ｜ #70 视觉精修③间距与圆角韵律（space 五档 + 圆角三档 token + 密度重调 + 全量采用）

> 来源：人类指令「全部解决」——视觉四连（#68~#71）第 3 项。Issue #70 正文 = 完整规格（space 五档
> 4/8/12/20/32 / 圆角三档 4/6/8 / 气泡·卡头·卡内距·设置行·侧栏·消息垂直密度重调），以平台原文为
> 权威——总调度两轮 steer 转贴原文数值（首轮裁决 + 终轮修正稿，本单以终轮为准执行）；①②已落地
> （ed0d554 / a31f953），本批为视觉四连第 3 项（#71 动效批前置依赖 #68，与本批零依赖）。
> **编号取号（P-21 唯一序列义务执行）**：立项前 `ls docs/tasks/` 亲证现存最大编号 = **TASK-042**
> （TASK-042-visual2-typography.md）→ 本单取 **TASK-043**（未占用、零撞号亲证：`grep -c TASK-043`
> = 0；TASK-043* 前缀零现存文件）。
> 写权限（纪律）：`webview/styles/styles.css`、`test/`、`docs/tasks/TASK-043*`；**纯 CSS（DOM 零
> 改动 / JS 零改动亲证：git status 仅 styles.css + test/ 两载体，webview/main.ts 与 render/ 零触碰）**；
> token 基础层不动（:root 既有定义零改动，仅追加 space/radius token 块；--sd-gap 别名原值在位）；
> **③不改颜色（终轮 steer 裁决：#68 色彩域勿越界——本批零 background/color/border-color 值变更，
> visual-color-weight 12 例零改动零红）**；不 commit；禁平台操作；预算 90 分钟。
> 执行者：研发 Agent（worker，fresh context）；2026-12-20 23:0x~23:4x 执行。

## 1. token 新增（:root 追加，字面值锚定）——八 token 清单

追加位置 = :root 排版 token 块之后、基础映射层之前（间距/圆角域聚合，同「一处定义」口径）：

| token | 定义（字面锚定） | 角色 |
|---|---|---|
| `--sd-space-xs` | `4px` | 最小档（块间距/条目 gap/控件微距；2px/3px 按总调度处置条款归本档） |
| `--sd-space-sm` | `8px` | 基准档（与 `--sd-gap` 8px 同值并立——原别名保留不动） |
| `--sd-space-md` | `12px` | 中档（设置行水平内距 12px 收编） |
| `--sd-space-lg` | `20px` | 大档（设置屏 section 间呼吸感——Issue 原文明写） |
| `--sd-space-xl` | `32px` | 最大档（五档完备面，本期零消费——§6 断点②） |
| `--sd-radius-sm` | `4px` | 圆角小档（chip/小钮/代码块；原 3px/4px 面统一收编） |
| `--sd-radius` | `6px` | 圆角默认档（卡片——.settings-row 原 6px 唯一面收编） |
| `--sd-radius-lg` | `8px` | 圆角大档（8px 档：输入壳 FR-CHAT-10② 冻结值收编 + 用户气泡/shell 输出卡同档） |

基础层零改动：`--sd-gap: 8px` 别名原值在位（Issue 原文「原 --sd-gap 8px 保留别名不动」）；既有
8 处 --sd-gap 消费者（#header/#messages/#errors/#input-area/#settings-screen padding +
.header-row/.settings-head/.input-bottom gap）零迁移零触碰（断言面 ① 锚定）。

## 2. 全量采用（硬编码 margin/padding/gap 收敛 + 圆角三档统一）

**采用规则（总调度 steer 处置条款 + Issue 规格）**：

| 旧值 | 处置 | 归档 |
|---|---|---|
| `4px` | → `var(--sd-space-xs)` | 值不变收编（块间距/gap/内距全量） |
| `8px` | → `var(--sd-space-sm)` | 值不变收编（gap×8 + 内距混合面） |
| `12px` | → `var(--sd-space-md)` | 值不变收编（设置行水平 12px；消息 12px 已被 §3 密度重调取代） |
| `3px` | → `var(--sd-space-xs)` | 处置条款「2px/3px 按语义归 4px 档」（17 处间距域面归档） |
| `2px` | → `var(--sd-space-xs)` | 同上（13 处；**白名单 3 处除外**——下行） |
| `2px` 白名单 | 原值在位 | `.message-time` margin-bottom / `.stream-pulse-dots` margin-left / `.draft-item` margin-top——「确有行内极窄语义（2px）允许白名单 ≤3 处」恰用满 3 额 |
| `1px` | 原值在位 | 处置条款「1px 非间距域保留」（chip 药丸垂直内距 ×10 + 侧栏双行栈 gap） |
| `5/6/10/14px` | 原值在位 | Issue §3 密度字面值 + 组件内密度域（gap: 6px ×8 等——不在五档内、无收敛授权，任务单注记） |
| `44/38/26px` | 原值在位 | 让位几何/关闭钮清距（停止钮 44px、搁置钮 38px、错误卡关闭钮 26px——非韵律域） |
| `0`/`auto` | 原值在位 | 通用零/reset 与居中语义 |

**圆角三档统一（修前亲证五档混用 3×15 / 4×11 / 6×1 / 8×3 / 999×13 / 50%×4）**：

| 旧值 | 处置 | 处数 |
|---|---|---|
| `3px` | → `var(--sd-radius-sm)`（3→4 统一） | 15 + 2（browse-btn 双角） |
| `4px` | → `var(--sd-radius-sm)` | 11 |
| `6px` | → `var(--sd-radius)`（卡片档） | 1（.settings-row） |
| `8px` | → `var(--sd-radius-lg)`（值不变收编） | 3（输入壳/用户气泡/shell 输出卡） |
| `999px` | 药 pill 白名单原值在位 | 13 |
| `50%` | 圆形态白名单原值在位 | 4（发送/停止/搁置钮 + 状态点） |

收口：组件规则域 border-radius 裸 px 仅剩 999px pill（50% 为百分比形态原语天然在哨兵外）；
margin/padding/gap 裸档值（2/3/4/8/12/20/32px）清零（白名单 3 处 2px 剔除后零残留亲证）。

## 3. 密度重调（Issue #70 §3 原文值，总调度终轮 steer 修正稿）——前后对照表

| 载体规则 | 修前 | 修后（Issue 原文值） | 备注 |
|---|---|---|---|
| 气泡 `.message-user .message-body` | `6px 10px` | **`10px 14px`** | 呼吸感；圆角 8px 收编 lg 档值不变 |
| 卡头 `.toolcard-head` | `4px 8px` | **`5px 10px`** | 组卡头 `.toolcard-group-head` 同构同值（#68 批 §6.5 同口径涵盖） |
| 卡内距 `.toolcard-body` | `6px 8px` | **`8px 10px`** | 8px 收编 sm 档（`var(--sd-space-sm) 10px`） |
| 设置行 `.settings-row` | `6px 8px` + gap 3px | **`10px 12px`** + gap **4px** | 12px 收编 md 档；行内 gap 归 xs 档 |
| 设置屏 section 间 `.settings-col` | `gap: var(--sd-gap)`(8px) | **`--sd-space-lg`(20px)** | Issue 原文明写 lg 档 |
| 侧栏条目 `.sidebar-item` | `4px 8px` | **`6px 10px`** | — |
| 消息垂直 `.message` | `margin-bottom: 12px` | **`margin: 10px 0`** | #69 行高 1.7 联调点（①②遗留复核点处置见 §7-⑤） |
| 消息流卡 `.shell-result-card` | `margin-bottom: 12px` | **`margin: 10px 0`** | 同韵律角色同值（消息流块统一口径）；padding 8px 10px 中 8px 收编 sm 档 |

**#69 行高 1.7 复合观感联调结论（②遗留复核点）**：行高 1.55→1.7（a31f953）后正文行内高度 +0.15em，
本批消息垂直韵律 12px → 10px 0 收紧块间距对冲，复合净观感 = 行内更通透 + 块间更紧凑（方向与 Issue
密度意图一致，无结构性耦合）；真机复合走查留总调度（§7-④）。

**截图留痕说明（验收 3）**：worker 环境无浏览器渲染面（jsdom 无布局引擎，#D-10 同口径注记先例），
上表即四组关键密度（气泡/卡头/设置行/侧栏）+ 消息垂直的前后值对照；真机截图留总调度走查批补拍
（§7-④ 断点登记）。

**300px 窄面板回归（验收 4）**：本批纯间距/圆角值变更，`git diff` 亲证零 overflow/min-width/
white-space/display 声明变更（溢出守卫机制零触碰）；全量套件含 composer-batch-a 溢出守卫断言面
（.usage-line/.queue-item-text/.att-chip 收缩链）全绿——批次 A 口径不回退。

## 4. 静态断言（新增单测：test/unit/visual-spacing.test.ts，20 例）

- **① token 定义存在 + 档值字面量锚定（4/8/12/20/32 + 4/6/8——R-40 判据解耦）**：八 token 逐名定义
  于 :root + 恰一处定义；档值以 Issue #70 规格字面值正则锚定，不 import 实现导出常量——css 源文本为
  唯一被测输入（design-tokens / visual-color-weight / visual-typography 三代面同口径）；--sd-gap 别名
  原值 + 8 消费者锚定；零死 token（四档 space + 三档圆角消费 > 0；xl 完备面消费恰 0 注记锚）。
- **② 全量采用清零哨兵 + 算术自洽**：组件规则域 margin/padding/gap 裸档值（2/3/4/8/12/20/32px）清零
  （白名单 2px×3 规则剔除后零匹配；回退散写即红）；圆角裸 px 仅剩 999px（pill 13 + 圆 4 计数锚）；
  档值消费算术自洽：space xs 72 / sm 33 / md 1 / lg 1 = 107，radius sm 28 / 默认 1 / lg 3 = 32。
- **③ 密度重调字面锚（Issue §3 原文值逐规则）**：气泡 10px 14px / 卡头 5px 10px（组卡头同构）/
  卡内距 var(--sd-space-sm) 10px / 设置行 10px var(--sd-space-md) + gap xs / section 间 lg /
  侧栏 6px 10px / 消息 10px 0（.message + .shell-result-card 同值）。
- **④ FR-CHAT-10② 冻结值收编锚 + 几何耦合面**：.input-shell 圆角 var(--sd-radius-lg) 引用 + lg 档
  字面 8px 双锚（值不变仍静态可判，#19(a) 口径）；#input 与 .shell-overlay padding 同源对（C-⑩ 换行
  一致性关键面，两规则同步收编同值）；999px/50%/44px/38px 形态与让位白名单原值在位。
- 既有断言面同步（只换值不换结构，#68 批 input-area 同先例）：`test/unit/input-area.test.ts` 1 断言
  值换——.input-shell 圆角 8px → var(--sd-radius-lg) + padding 8px → var(--sd-space-sm)（冻结值语义
  经 token 字面锚保持可判，结构零改动）；①②断言面（visual-color-weight 12 / visual-typography 12）
  零触碰零红（本批零颜色变更、零 font 属性变更，裸跑 605 全绿含之）。

## 5. P-10 变异（/tmp 备份 + git checkout 回退，零仓库污染，用后即清）

| 变异 | 手法 | 结果 |
|---|---|---|
| 1「去 token 回退散写」 | `cp` 备份后 `git checkout -- styles.css`（回退 #70 全部改动 = 五档/三档 token 消失 + 档值硬编码全量复活 + 密度值回退） | **20 红**（visual-spacing 19/20：①②③④全红——token 缺失/裸档值哨兵破裂/密度回退/冻结收编断裂；input-area ④ 1 红跨文件联动——断言已值换 token 形，回退即断；形态值白名单 1 例按设计恒绿——999px/50%/44px/38px 为两态共通不变量，哨兵只在受影响面激活，#68 变异 1 恒绿 2 例同口径）→ 还原后全绿（605） |
| 2「space 档值漂移」 | `--sd-space-sm` 8px → 10px（单值篡改） | **1 红**（① space 五档字面锚捕获——R-40 判据解耦实证）→ 还原后全绿 |
| 3「radius 冻结值漂移」 | `--sd-radius-lg` 8px → 10px（单值篡改） | **2 红**（① 三档字面锚 + ④ FR-CHAT-10② 冻结收编双锚捕获——冻结值漂移双面捕获实证）→ 还原后全绿 |

## 6. 门禁（全绿）

| 门禁 | 命令 | 结果 |
|---|---|---|
| typecheck | `npm run typecheck` | exit 0 |
| unit | `npm run verify:unit` | **43 文件 / 557 用例**全绿（原 42/537 + 1 新文件 + 20 新例） |
| integration | `npm run verify:integration` | **8 文件 / 48 用例**全绿（零变化） |
| 裸跑 | `npx vitest run` | **51 文件 / 605 用例**全绿（585 基线 + 20 新增；557+48=605 算术自洽） |
| audit | `npm audit --package-lock-only` | found 0 vulnerabilities，exit 0 |
| 视觉①②断言面零红 | visual-color-weight 12 + visual-typography 12 | 全绿（裸跑含之；①零颜色变更、②零 font 属性变更） |
| 基线对读 | 修前裸跑 42/537 + 8/48（23:1x 亲测） | 增量 +1 文件 +20 归因明确 |

## 7. 断点与移交事项（总调度域；本批不扩权）

1. **ledger / #70 平台回写**：本批禁平台操作，Issue #70 状态翻转（agent:done）与 ledger 行登记留
   总调度平台批。
2. **--sd-space-xl 零消费（五档完备面）**：Issue ① 原文五档定义，本期无 32px 韵律消费面（现 UI 无
   32px 间距场景）；#68 pressed/focus-fill「仅定义不消费」同款铺路先例，断言面以「消费恰 0」注记锚
   显式留痕——首个消费方出现时翻红强制复核。
3. **6px / 1px 密度域白名单**：`gap: 6px` ×8 与 1px 形态面（chip 垂直内距 ×10 + 侧栏双行栈 gap）不在
   五档内、总调度处置条款未授权收敛（仅授权 2px/3px 归档）；后续若判 6px → 8px/4px 收敛，属后续
   视觉批/总调度裁量。
4. **真机截图 + 复合观感走查（验收 2/3 残留）**：四组密度前后值表已留 §3；worker 环境无浏览器渲染
   面无法产出截图，300px 窄面板以静态守卫复核 + 全套件绿替代；真机截图、行高 1.7 × 密度复合观感、
   300px 实测留总调度走查批。
5. **#69 联调点处置留痕**：②遗留复核点（message-body 行高 1.7 复合观感）以消息垂直 12px → 10px 0
   落地联调（§3 结论）；若真机走查后仍需微调（如回 8px 0 或行高回调），属后续批裁量，断言面 ③ 字面
   锚同步翻红即显式复核面。
6. **input-area.test.ts 跨批断言值换**：1 断言 + 注释行（8px → token 引用形，值语义不变）；#68 批
   input-area 同先例（只换值不换结构），FR-CHAT-10② 冻结值可判性经 lg 档字面锚（visual-spacing ④）
   保持。
7. **消息垂直韵律 margin 折叠语义**：#messages 为块容器，.message 相邻 margin 折叠后消息间距 =
   10px（修前 12px）；.shell-result-card 同值同折叠语义——消息流块间净距统一 10px 亲证。

## 8. 自检声明

- 写权限范围确认：实际改动 = `webview/styles/styles.css`（:root 追加 8 token + 9 处密度重调 +
  107 处 space 档值收编 + 32 处圆角档值收编 + 3 处 2px 白名单锚 + 注释行）、`test/unit/visual-spacing.test.ts`
  （新建 20 例）、`test/unit/input-area.test.ts`（1 断言值换 + 注释行）、本任务单——全部在授权清单内；
  `webview/main.ts` / render / src / bridge / DOM 零触碰（纯 CSS 亲证：git status 仅三载体 + 本单）。
- token 基础层零改动（:root 既有 `--sd-gap` 及全部基础映射/派生层定义逐字未动，仅追加 space/radius
  token 块）；--sd-gap 别名 8 消费者零迁移（断言面 ① 锚定）。
- 零颜色变更亲证：git diff 无任何 background/color/border-color 值行变更（终轮 steer「③不改颜色」
  纪律执行；①遗留 chip 判读按终轮裁决剔除——首轮裁决批准 7%→6% + 断言 18→14，终轮裁决以「#70 原文
  无依据、判属 #68 色彩域」推翻，本单以终轮为准：四处静态 chip 底色维持 hover-fill 7% 原值，
  visual-color-weight 断言零触碰零红；两轮裁决均已留痕，若总调度后续以 #68 域批重启该判读，1 行
  CSS + 2 断言值换即可承接）。
- 非 CSS 文件零触碰（typecheck exit 0 亲证）；无 git 写操作（git checkout 仅 /tmp 备份下的变异演练
  腿，演练后即还原——终态 git status 仅 3 个授权文件变更 + 本单）；无平台读写。
- P-10 变异 /tmp 备份用后即清（rm 亲证）；space 收敛 = Python 脚本逐声明 token 级替换（:root 排除区 +
  margin/padding/gap 域限定正则）+ 七轮 sed 等值补丁，git diff 逐块复核（157+/129-，无意外匹配面——
  非 spacing/radius 属性行零 token 引入亲证）。
- 计数口径留痕：圆角收编 32 处 = 3px 17（15+2 角）+ 4px 11 + 6px 1 + 8px 3；space 收编 107 处 = 
  xs 72（4px 档值 + 2px/3px 归档面）/ sm 33 / md 1 / lg 1（20px 仅 section 间新面）；xl 0（完备面）。
