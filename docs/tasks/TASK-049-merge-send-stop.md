# TASK-049 ｜ #77 发送/停止合并单钮双态（#74 勘误增量——同槽回归 + 壳外 + 机制退役）

> 来源：人类指令三连余二之一（2026-12-21 会话）——「②停止/发送合并单钮（运行中=停止、
> 默认=发送）」；决策链锚 = #74 勘误评论（勘误 PATCH 06:55Z 晚于 #74 闭环 9fabca6/v0.1.23
> 06:09Z 46 分钟——闭环纪律不重开 #74，增量走新号 **#77**；留痕 = docs/tasks/
> TASK-046-buttons-erratum-filepicker.md §1/§7）。Issue #77 正文 = 完整规格
> （合并单钮 + 出壳 + 机制退役），以其为权威。
> 执行：研发 Agent（worker，fresh context，自主裁决授权——视觉入口批次第 3 项）。
> **编号取号（P-21 唯一序列义务，TASK-047 同款判例二连）**：立项前 `ls docs/tasks/` 亲证
> 现存最大编号 = **TASK-048**（TASK-048-model-usage-copy.md——#78~#81 建号单，在册）→
> 本单取 **TASK-049**（未占用、零撞号亲证：`grep -rn TASK-049` = 0；TASK-049* 前缀零现存
> 文件）。总调度任务书原文写「docs/tasks/TASK-048-merge-send-stop.md（编号唯一化）」——
> 括注即取号义务指令；048 已被 #78~#81 建号单占用（P-21 同号复发预防，R-45/#65 判例
> 在册），按括注顺延 049（与 TASK-047 处置完全同构）。若总调度裁决维持字面名 048，
> `git mv docs/tasks/TASK-049-merge-send-stop.md docs/tasks/TASK-048-merge-send-stop.md`
> 一行即可归位（本单文件名外零耦合；048 撞号风险即随 mv 复发，需连带处置 model-usage
> 单号——建议维持 049）。
> 写权限（纪律）：`webview/main.ts`、`webview/styles/styles.css`、`test/`、本任务单；
> **禁改** chatPanel（仅 DOM 注入手在 main.ts——本单不触宿主模板）/ bridge / 协议 /
> package.json / 侧栏；**#74 已交付面（反转盘 idle 态/aside/底部行 DOM 序）零回退**；
> FR-CHAT-06（插话/排队 Enter 通道 + chip change 路径）零改动；不 commit；禁平台操作；
> 预算 90 分钟。

## 0. 权威规格（Issue #77 节字面锚 → 落地映射）

| 交付物 | 规格（字面锚） | 落地 |
|---|---|---|
| ① 停止并入 #btn-send（同槽双态回归） | idle=发送（24×24 反转盘规格零回退）；running=停止恒态（盘色 --sd-error + 停止图标 12px + aria/title 切换 + 点击 abort 幂等 + 在途 disabled + 失败恢复）；呼吸 1.6s 从 #btn-stop 迁至 send 停止态（reduced-motion 口径不变）；插话/排队由 Enter 承载（FR-CHAT-06 零改动） | main.ts（图标 12px 手术覆写 + .running 单源 + abort 幂等链）+ styles.css（.running 域七规则 + 呼吸迁移 + reduce 同形降级） |
| ② #btn-stop 整体退役 | DOM 注入（:105-116）/壳内绝对定位/hidden 切换/stop-active 壳类联动全删 | main.ts 注入块 13 行删除 + setRunState 联动删除 |
| ③ 壳内防遮挡机制全套退役 | data-stop-alignment（:740 计算 + CSS 贴顶）/stop-gutter 34px/让位规则——按钮出壳后 input-shell 内零操作钮 | main.ts（applyStopAlignment + INPUT_MIN_HEIGHT_PX + 两调用点删除）+ styles.css（贴顶/让位三规则删除） |
| ④ #btn-aside 不动 | #74 交付面保持 | aside 插参/监听/空输入 disabled 语义/CSS 域零触碰（diff 亲证） |
| ⑤ 新增单测 | btn-stop 零命中/壳内零钮/单钮双态语义（idle 发送/running 停止）/Enter 行为回归/呼吸迁移断言；既有断言面同步（input-area :153/:451 退役改写/composer-batch-a :381 退役） | 新建 merge-send-stop.test.ts 11 例 + 六文件断言面同步 |
| ⑥ 任务单 + 门禁 | 编号唯一化；typecheck / 660 / 48 / 裸跑 660(+新增) / audit 0；300px 回归；P-10 变异 | 本单 + §6/§7/§8 全绿亲证 |

## 1. 合并单钮双态——交付物 ①（main.ts 手术面）

- **图标同槽回归（#58 A-⑤ 拆分面退役）**：模板内建 `.btn-send-icon-up`（15px）+
  `.btn-send-icon-stop`（模板 15px）双 SVG 同格叠放（既有 `#btn-send svg { grid-area:
  1/1 }`）——原 main.ts:106 `?.remove()` 死图标摘除行退役；**停止图标 12px** 为 Issue #77
  字面规格，经手术覆写 `setAttribute("width/height","12")`（宿主模板写域禁改 → main.ts
  注入面，任务书纪律原文口径）。显隐由 CSS `.running` 类单源切换（display 二选一），
  JS 侧零图标节点操作。
- **双态单源 = `sendBtn.classList.toggle("running", running)`**（refreshSendEnabled 内，
  与 `#model-selector.running` A-② 同模式）：盘色/图标/呼吸三面 CSS 全随类切换，JS 不
  逐面改样式。
- **refreshSendEnabled 重构**：running=停止恒态——`disabled = stopAbortInFlight`（仅在途
  禁用；空输入不影响可停止性），aria/title 恒「停止」（在途「正在停止…」）；idle=发送——
  `disabled = 空输入`、aria/title「发送」（#48/#74 口径零回退）。**A-⑤「running 空输入
  hidden+disabled」面退役**（停止恒态恒显）；**#62/R-52 F-2 running 态标签/动作背离面随
  合并消解**（按钮 running 态动作即 aria 预告的 abort；原「执行 shell 命令/插话/排队」
  三分支标签随之退役——shell 执行/插话/排队统一走 Enter，见 §4）。
- **点击幂等 abort**：running 点击 → `post({kind:"abort"})` + `stopAbortInFlight = true` +
  disabled +「正在停止…」；guard `if (stopAbortInFlight) return`（jsdom `.click()` 可穿透
  disabled，newBtn 同口径兑底）。idle 点击 → `sendInput()`（单源分派：shell 变身
  run_shell / 附件组帧 / prompt——idle 分支零触碰）。
- **失败恢复（状态回置链）**：setRunState 收 `(!running || state === "starting") &&
  stopAbortInFlight` → 归零（aborted/error/idle 均复位；新轮 starting 直启时旧在途标记
  归零——停止钮重新可用；#58 A-⑤ 停止钮复位口径同源迁移）。宿主 run_state 回置 /
  新轮直启外无恢复通道（与旧独立钮一致——宿主失联卡死面不属本批）。
- **stopAbortInFlight**：模块级状态（runState 同域声明），刷新链（input/paste/chip/…
  → refreshSendEnabled）重入安全（在途态恒定渲染，无闪烁面）。

## 2. 停止态视觉（styles.css #btn-send.running 域，七规则新增）

| 规则 | 值 | 口径 |
|---|---|---|
| `#btn-send.running::before` | `background: var(--sd-error)` | 盘色换装（Issue 字面）；反转机制维持：盘上图标仍 `--sd-disc-fg`（=bg）反色 |
| `:not(:disabled):hover::before` | `color-mix(error 88%, bg)` | idle fg 88% 档对称面（error 盘下 idle fg hover 会闪错色——同构档位为级联必需，非扩权） |
| `:not(:disabled):active::before` | `color-mix(error 78%, bg)` | 同上（pressed 档对称） |
| `.running:disabled` | `opacity: 0.45; color: var(--sd-disc-fg)` | 在途压暗 + 图标维持盘上反色（A-⑤ 停止钮在途口径迁移；不取 idle 空输入 muted 面） |
| `.running:disabled::before` | `background: var(--sd-error)` | 在途 error 盘维持（压暗仍读作停止；覆盖 idle disabled 盘消隐） |
| `.btn-send-icon-stop` / `.running .btn-send-icon-up` | `display: none` | 图标二选一（默认 stop 隐藏 + running up 隐藏；`.running .btn-send-icon-stop` 恢复默认显示） |
| `.running:not(:disabled) svg` | `animation: btn-stop-pulse 1.6s` | **呼吸迁移**（下 §3） |

- idle 发送态上六规则域（#74 反转盘：24×24/radius-sm/盘层 inset 2px/hover 88/pressed 78/
  disabled 盘消隐+图标 muted）**零改动零回退**（git diff 亲证：#btn-send 既有规则体仅
  上方注释更新，声明域零字节变更）。
- **crossfade 不回归**（#58 A-⑤ 口径维持）：#btn-send 域零 transition（display 二选一
  切换 + 类切换盘色，无渐变可入）；原 #btn-stop fast 档双属性过渡（opacity/
  background-color）随钮退役 → visual-motion ② fast 消费算术 5→3（同步重锚 §6）。

## 3. 呼吸迁移（1.6s）+ reduce 隐性失效修正

- `@keyframes btn-stop-pulse` **键名与定义域零触碰**（消费面唯一化：迁入
  `#btn-send.running:not(:disabled) svg`，disabled 停止呼吸=「正在停止…」静止反馈语义
  原样迁移）。
- **reduced-motion 口径不变（隐性失效随迁移修正）**：原 `#btn-stop svg { animation:
  none }` 降级规则比启用规则 `#btn-stop:not(:disabled) svg` **特异性低一档**（(1,0,1) <
  (1,1,1)）——reduce 块内实际被启用规则覆盖、降级从未生效（jsdom 无级联引擎不可运行时
  捕获，静态断言只验「在位」不验「胜出」）。迁移取**同形选择器**
  `#btn-send.running:not(:disabled) svg { animation: none }`：与启用规则同特异性 +
  reduce 块后置 → 同级后序胜出，降级真实生效（修正注记入 CSS 注释 + 三文件断言锚）。
- 原 reduce 块 `#btn-stop { transition: none }` 随钮退役（#btn-send 零 transition 无可降
  级面）；`.usage-bar-fill` 等其余降级块零触碰。

## 4. Enter 承载（FR-CHAT-06 零改动）+ 退役删除面

- **Enter 路径零代码改动**：keydown Enter → sendInput()（running 态 steer 即发 /
  followUp 入列；shell 变身态 Enter = run_shell 宿主执行——C-⑩ 优先分派）既有链路
  原样承载插话/排队/shell 三语义。按钮 running 点击恒 abort 后，**webview-batch-c
> R-52/F-2 域三用例随之改写**（running 态 aria=「停止」+ 点击 abort + Enter 实发
  run_shell——背离面消解判据）；composer-batch-a A-⑥ 队列面驱动入口由 `sendBtn().click()`
  换 `pressEnter()`（11 处——被测对象是队列状态机，驱动通道随产品语义换 Enter）。
- **退役删除面**（main.ts）：stopBtn DOM 注入块 13 行（:104-116 原位）/setRunState 的
  hidden+stop-active+复位五段/applyStopAlignment+INPUT_MIN_HEIGHT_PX+两调用点
  （setRunState/autoGrowInput）/stopBtn click 监听——`grep stopBtn|btn-stop|stop-active|
  stopAlignment|applyStopAlignment|INPUT_MIN_HEIGHT` 可执行源零命中（注释性退役注记
  除外，断言去注释判据）。
- **退役删除面**（styles.css）：#btn-stop 主规则/hover 浮盘/disabled 压暗/
  data-stop-alignment 贴顶/stop-gutter 34px 五规则块删除；`stopBtn`/`stop-active`/
  `data-stop-alignment` 可执行规则域零命中；:root fast 档注释与 .input-shell 域注释
  同步改写（#btn-stop 消费面提及剔除）。

## 5. 单测——交付物 ⑤（新增 11 + 同步六文件 = 裸跑 660→668）

**新文件 `test/unit/merge-send-stop.test.ts`（11 例，挂载口径 = input-area 同链路：
getHtml 真实模板 → jsdom → 冻结入口直载；P-18 判据解耦全字面锚）**：
- ① 退役 2 例：DOM 零存在 + 壳内零操作钮（唯一 button = #53 shell 变身开关）+ 壳类/
  属性联动面零挂载（running 翻转不驱动）；源码零残留（main.ts stopBtn/hidden 切换/
  applyStopAlignment/INPUT_MIN_HEIGHT_PX + css #btn-stop 规则域全灭 + 模板 stop 图标
  在位复用亲证）。
- ② 双态语义 3 例：idle=发送（反转盘三态/空输入禁用/aria 零回退）；running=停止恒态
  （恒显 + aria「停止」+ 盘色 error + 图标 12px + 类单源）；点击幂等 abort（在途
  disabled/再击零追加/aborted/error/starting 四路失败恢复复位）。
- ③ 呼吸迁移 2 例：启用面（1.6s btn-stop-pulse + disabled 不呼吸 + idle 不呼吸）；
  reduce 同形选择器降级在位 + keyframes 值域零触碰（scale 1.12）。
- ④ Enter 回归 3 例：running+steer Enter 发插话（mode=steer；点击=abort 负锚）；
  running+followUp Enter 入列零即发（A-⑥ 队列面）+ 空文本 Enter 零发送；idle Enter
  mode=auto 零回退。
- ⑤ aside 不动 1 例：DOM 序 aside|send 相邻链 + 24×24 + hover-fill + 空输入 disabled
  语义（#74 交付面零回退）。

**既有断言面同步（六文件；计数重锚不放宽）**：
- input-area.test.ts（31→31，改写零增减）：① :153 A-⑤ 新 #btn-stop 例 → #btn-stop
  退役例（DOM/双源字面/壳内零操作钮，去注释判据）；② 双钮拆分域五例 → 单钮双态域
  （idle/停止恒态/点击 abort/幂等/双图标同槽 12px+display 契约）；③ running 空输入
  hidden 例 → 恒显仅途禁用；④ :451 对齐与让位例 → 防遮挡机制全套退役例（负锚域），
  ghost 契约例 → 停止态盘色例，呼吸迁移例 → 迁移锚；头注演进注记更新。
- send-rearrange.test.ts（16→14，-2）：① 壳内按钮存量 [btn-stop, shell-toggle] →
  [shell-toggle] + btn-stop DOM 零存在；① 魔法数例 stop-gutter 34px 正锚 → 退役负锚；
  ③ ghost 红系四例 → 退役两例（规则域全灭 + 呼吸迁移锚）；⑤ 三钮图标钮循环去
  btn-stop + running 空输入 hidden 例 → 恒显例 + running 点击插话例 → abort 例。
- composer-batch-a.test.ts（30→29，-1）：A-⑤ 对齐/在位两例 → 机制零挂载一例
  （data-stop-alignment/stop-active 属性级负锚 + 壳内零操作钮）；A-⑥ 队列驱动 11 处
  click → pressEnter（Enter 承载口径）；stopBtn helper 退役；头注演进注记。
- webview-batch-c.test.ts（33→33，改写零增减）：R-52/F-2 域三例 → #77 停止恒态语义
  （aria「停止」+ 点击 abort + Enter 实发 run_shell + chip 不劫持标签 + 非 shell 态
  恒「停止」）；头注演进注记。
- visual-motion.test.ts（23→23）：② #btn-stop fast 归位例 → 退役例（独立钮零规则 +
  #btn-send 域零 transition）；算术自洽 fast 5→3；⑤ reduce 块 #btn-stop 两断言 →
  同形选择器迁移断言 + 退役清零负锚。
- visual-spacing.test.ts（20→20）：① circles/radius-sm 算术 31→30、总量 35→34
  （#btn-stop 规则删除连带 -1，#77 归因注记）；④ 形态值白名单 34px stop-gutter 正锚 →
  退役负锚（含 stop-active/data-stop-alignment 去注释零命中）。

## 6. 门禁（全绿亲证）

| 门禁 | 命令 | 结果 |
|---|---|---|
| typecheck | `npx tsc --noEmit` | exit 0 |
| unit | `npx vitest run test/unit` | **47 文件 / 620 用例**全绿（612 基线 + 11 新增 - send-rearrange ③ 两例退役 - composer-batch-a A-⑤ 一例退役；算术自洽 612+11-2-1=620） |
| integration | `npx vitest run test/integration` | **8 文件 / 48 用例**全绿（零变化） |
| 裸跑 | `npx vitest run` | **55 文件 / 668 用例**全绿（660 基线 + 净 8；620+48=668 算术自洽） |
| audit | `npm audit` + `npm audit --omit=dev` | 双口径 found 0 vulnerabilities |
| FR-CHAT-06 零改动 | Enter 通道/chip change 路径/队列状态机 | merge-send-stop ④ + composer-batch-a A-⑥ 全绿（驱动入口换 Enter，被测语义零改动） |
| #74 交付面零回退 | 反转盘 idle 六规则/aside 域/底部行 DOM 序 | merge-send-stop ①⑤ + input-area ④ + send-rearrange ①②④⑤ 四面全绿；git diff 声明域零字节变更亲证 |
| 300px 窄面板回归 | session-sidebar-narrow（单测）+ 静态推演 | 全绿；底部行 = model-selector（max-width 60% 可收缩）+ usage（min-width 0 ellipsis）+ spacer + steer-chip（仅 running）+ aside + send 24×24——#77 后 running 态 send 恒显（原空输入 hidden 面 +24px，spacer 弹性吸收；jsdom 无布局引擎 #D-10 口径注记，真机走查留总调度批） |
| 写域纪律 | git status | 8 文件改动 + 1 新文件，全部在授权清单内（chatPanel/bridge/协议/侧栏零触碰亲证） |

## 7. P-10 变异自证（/tmp 备份→变异→跑→还原，零仓库污染，用后即清 rm 亲证）

| 变异 | 手法 | 结果 |
|---|---|---|
| 1「btn-stop 复活」 | main.ts 恢复独立钮注入五行 | **3 红**（merge-send-stop ① 双例 + input-area #btn-stop 退役例——DOM 零存在双源负锚捕获）→ 还原全绿 |
| 2「running 点击回插话」 | sendBtn click 删 abort 路由（恒走 sendInput） | **6 红**（input-area ②×2 + merge-send-stop ②④ + send-rearrange ⑤ + webview-batch-c R-52 域——停止恒态语义四文件分布正锚）→ 还原全绿 |
| 3「呼吸规则删」 | styles.css 删 `#btn-send.running:not(:disabled) svg` 启用规则 | **3 红**（merge-send-stop ③ + input-area 呼吸迁移 + send-rearrange 迁移锚——三文件冗余锚分布）→ 还原全绿 |

三组变异均红 → 还原后裸跑 668 全绿（判别力自证；正锚负锚在 ①退役/②双态/③呼吸三域
四文件分布，变异 2 六红 = 语义面最广捕获）。

## 8. 断点与移交事项（总调度域；本批不扩权）

1. **任务单文件名**：任务书原文写 TASK-048-merge-send-stop.md，按括注「编号唯一化」
   （P-21 义务）顺延 049（TASK-047 同款判例二连，本单题头注记）；若总调度裁决维持
   字面名 048，`git mv` 一行归位（048-model-usage-copy 撞号风险随 mv 复发，需连带
   处置——建议维持 049）。
2. **ledger / #77 平台回写**：本批禁平台操作，Issue #77 状态翻转（agent:done）与
   TASK-002 分诊台账行登记留总调度平台批。
3. **真机走查**（jsdom 无渲染面，#D-10 口径注记先例）：error 盘明暗双主题观感（浅色
   深底 error 盘 + bg 反色图标对比度）、停止图标 12px 在 20px 盘上的占比观感、在途
   45% 压暗辨识度、图标 display 切换瞬时性（无 crossfade 是否可接受——人类勘误未要求
   渐变，零 transition 为最小实现）、300px 窄面板 running 态底部行实排。
4. **reduce 隐性失效修正的扩散面**：本修正仅触呼吸一条（同形选择器）；其余 reduce 块
   同型低一档特异性规则是否存在同类失效（如 .stream-cursor 族）未排查——独立核验批
   立项建议（非本批扩权面）。
5. **停止态 hover/pressed error 档为级联必需的对称面**（idle fg 88%/78% 档在 running
   会闪错色）——非 Issue 字面项，任务单 §2 已注记口径；若人类裁决停止态无 hover 反馈，
   删两规则 + 断言同步（负锚改正锚，三处）。
6. **A-⑥ 队列测试驱动入口换 Enter**：产品语义变化（按钮 running 点击不再发送）导致
   测试驱动通道迁移，非断言放宽——队列状态机被测语义零改动（composer-batch-a 29 例
   全绿亲证）；若后续人类裁决恢复按钮 running 发送，需同步回改（并重开语义冲突）。

## 9. 自检声明

- 写权限范围确认：实际改动 = `webview/main.ts`（图标 12px 手术覆写 + stopAbortInFlight
  状态 + setRunState 联动重构 + refreshSendEnabled 双态重构 + click abort 路由 + 退役
  删除面 + 注释同步）、`webview/styles/styles.css`（#btn-send.running 域七规则 + 呼吸
  迁移 + reduce 同形降级 + #btn-stop 五规则块删除 + 两处注释同步）、
  `test/unit/merge-send-stop.test.ts`（新建 11 例）、`test/unit/input-area.test.ts`、
  `test/unit/send-rearrange.test.ts`、`test/unit/composer-batch-a.test.ts`、
  `test/unit/webview-batch-c.test.ts`、`test/unit/visual-motion.test.ts`、
  `test/unit/visual-spacing.test.ts` + 本任务单——全部在授权清单内；chatPanel.ts /
  bridge / 协议 / package.json / 侧栏零触碰（git status 8 改 + 1 新亲证）。
- #74 交付面零回退亲证：#btn-send idle 六规则声明域零字节变更（git diff 逐块核对）；
  aside 插参/监听/CSS 域/空输入 disabled 零触碰；底部行 DOM 序（spacer→steer-chip→
  aside→send）零触碰（merge-send-stop ⑤ + send-rearrange ① 全绿）。
- FR-CHAT-06 零改动亲证：Enter 通道/chip change/队列状态机代码零触碰（sendInput/
  enqueueQueued/drainQueued 零 diff）；webview-batch-c/composer-batch-a 仅驱动通道
  与 running 标签断言改写。
- 呼吸迁移口径亲证：@keyframes btn-stop-pulse 定义域零字节变更；reduce 同形选择器
  降级（隐性失效修正，§3）；disabled 停止呼吸语义原样迁移（merge-send-stop ③ 双例）。
- token 纪律亲证：#btn-send.running 域全 var 引用零裸色；fast 消费算术 5→3 经
  visual-motion ② 门禁重锚（#77 归因注记）；radius-sm 31→30、总量 35→34 经
  visual-spacing 算术门禁重锚；hover-fill 18 处零漂移（#btn-stop 非 hover-fill 成员）。
- P-10 变异 /tmp 备份用后即清（rm -rf 亲证）；三组变异全红捕获后还原，终态裸跑 668
  全绿。
- 无 git commit；无平台读写；typecheck exit 0 亲证。
