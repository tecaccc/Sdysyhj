# TASK-047 ｜ #74 发送框三钮照搬重排（send/aside 迁 #input-bottom + 单色反转盘 + stop ghost 红系）

> 来源：人类报障驱动双题拆分②（TASK-045-header-composer-buttons 建号单在册）——「②发送框
> 三按钮大小位置奇怪」；总调度方案（完全照搬 Pendant 三钮分置 + 单色反转盘，呼吸动效保留）
> 经人类确认「按照你推荐的决策」。Issue #74 正文 = 完整规格（两行分置 + 单色反转盘 +
> ghost 红系停止），以其为权威；#73（头部入口收敛）已落地（TASK-046，891c9cd）不互阻塞。
> **编号取号（P-21 唯一序列义务执行，TASK-046 同款判例）**：立项前 `ls docs/tasks/` 亲证
> 现存最大编号 = **TASK-046**（TASK-046-header-convergence.md——#73 落地单，在册）→ 本单
> 取 **TASK-047**（未占用、零撞号亲证：`grep -rn TASK-047` = 0；TASK-047* 前缀零现存文件）。
> 总调度任务书原文写「docs/tasks/TASK-046-send-rearrange.md（编号唯一化）」——括注即取号
> 义务指令；046 已被 #73 单占用（P-21 同号复发预防，R-45/#65 判例在册），按括注顺延 047。
> 若总调度裁决维持字面名，`git mv` 一行即可归位（本单文件名外零耦合）。
> 写权限（纪律）：`src/panel/chatPanel.ts`（getHtml DOM 序）、`webview/main.ts`（手术插参）、
> `webview/styles/styles.css`（token + 组件规则）、`test/`、本任务单；**禁改** bridge/协议/
> 侧栏（messages.ts / hostActions.ts / extension.ts / package.json / 侧栏 CSS 全零触碰）；
> **#46/#48/#58-A⑤ 既有逻辑零语义变更（仅位置迁移）**；不 commit；禁平台操作；预算 90 分钟；
> 执行者：研发 Agent（worker，fresh context，自主裁决授权——视觉入口双连第 2 项）。

## 0. 权威规格（Issue #74 正文 = 唯一规格源；照搬口径经人类确认）

| 交付物 | 规格（字面锚） | 落地 |
|---|---|---|
| ① 布局重排 | #btn-send + #btn-aside 迁 #input-bottom 右端（DOM 序：spacer \| steer-chip \| aside \| send）；壳内只余 textarea + stop；**三处让位魔法数全灭**（right:46 / margin:38 / padding:44 字面退役；stop-gutter 44→34） | chatPanel getHtml（send 迁底部行）+ main.ts（aside 插参改底部行）+ styles.css（两让位规则删除、gutter 34） |
| ② 发送钮单色反转盘 | 24×24 / --sd-radius-sm / :before 盘层 inset 2px / **--sd-disc-bg=fg、图标=bg token 新增** / hover color-mix(fg 88%,bg) / pressed 78% / disabled 盘消隐 + 图标 muted | styles.css（token 对 + 盘层三态）；弃 accent（#48 蓝圆退役） |
| ③ 停止钮 ghost 红系 | 壳内 right:6 / top:50% + **data-stop-alignment 保留** + 透明底 error 图标 + hover 浮盘 error 18% + **呼吸动效维持**（reduced-motion 口径不动） | styles.css（ghost 几何 + 浮盘 + 1.6s pulse 原样 + reduce 块零触碰） |
| ④ 搁置钮 ghost 归队 | ghost 归队底部行 + **空输入 disabled 语义保留** | main.ts 插参 + styles.css 24×24 ghost（A-⑦ 语义零变更） |
| ⑤ 新增单测 | 壳内仅 textarea+stop 断言 / 魔法数 grep 零残留 / 反转盘三态 / 停止钮回归（data-stop-alignment）/ aside 底部行；既有断言面同步（input-area 位置断言更新 / composer-batch-a 魔法数断言退役） | 新建 send-rearrange.test.ts 16 例 + 四文件同步重锚 |
| ⑥ 门禁 | typecheck / 643 / 48 / 裸跑 643(+新增) / audit 0；FR-CHAT-10②③ 零触碰；300px 窄面板回归 | 全绿（§6） |

## 1. 布局重排——交付物 ①（两行分置）

- **chatPanel.ts getHtml（DOM 序）**：`<button id="btn-send">` 块从 `.input-shell` 内（textarea
  之后）迁移至 `.input-bottom` 内（`#send-mode` 之后、`#model-menu` 弹层之前）——宿主模板即
  定底部行序；壳内随之只余 cmd-menu 浮层 + textarea（+ main.ts 手术面：#btn-stop、
  att-chip-row、shell-gutter/overlay/include-toggle 既有节点全部原位零触碰）。
- **webview/main.ts（手术插参）**：A-⑦ `inputShell.insertBefore(asideBtn, sendBtn)` →
  `document.getElementById("input-bottom")!.insertBefore(asideBtn, sendBtn)`（sendBtn 迁出
  后原参照节点不在壳内，insertBefore 必抛 NotFoundError——迁移联动点；A-⑦ 其余逻辑
  （disabled 语义/草稿链/点击监听）零触碰）。终态底部行 DOM 序 = model-selector | usage-line
  （div 升级面）| btn-compact | **spacer | send-mode | btn-aside | btn-send** | model-menu
  （弹层殿后）——规格字面 spacer|steer-chip|aside|send 相邻成链。
- **三处让位魔法数全灭**（#70 密度调整后错位放大诊断项，#74 验收判据）：
  - `#btn-send:not([hidden]) + #btn-stop { right: 46px }` **删除**（send 迁出壳 → 邻接让位面不存在）；
  - `.input-shell.stop-active #btn-aside { margin-right: 38px }` **删除**（aside 迁出壳 → 并排让位面不存在）；
  - `.input-shell.stop-active #input { padding-right: 44px }` → **34px**（stop-gutter：钮 24×24 +
    right 6 重缩；#input 内测钮身占用 2–26px + 文字余量 8px）。34 非档系值（44 同域先例，
    visual-spacing ② 形态值白名单域注记）。

## 2. 发送钮单色反转盘——交付物 ②

`styles.css #btn-send` 域整域换装（#48 同槽 accent 圆钮退役）：

| 修前（#48 同槽蓝圆） | 修后（#74 单色反转盘） |
|---|---|
| 30×30 / border-radius 50% | **24×24 / var(--sd-radius-sm)** + `position: relative`（盘层含块） |
| `background: var(--sd-accent)`（实底） | `background: transparent`（钮身透明）+ **:before 盘层**（`content: ""` / `position: absolute` / `inset: 2px` / `border-radius: inherit` / `background: var(--sd-disc-bg)`） |
| `color: var(--sd-accent-fg)` | `color: var(--sd-disc-fg)`（盘上图标 = bg 反转） |
| hover `--sd-accent-hover` | hover `color-mix(in srgb, var(--sd-fg) 88%, var(--sd-bg))`（盘底单色分档） |
| 无 pressed 面 | `:active` 盘底 78%（与 #68 hover→pressed 单色梯度语义同源） |
| disabled `opacity: 0.4` | disabled **盘消隐**（::before `background: transparent`）+ **图标 muted**（`color: var(--sd-fg-muted)`；整钮 opacity 淡化面退役） |

- **token 新增（:root 两枚，Issue #68 派生层同域）**：`--sd-disc-bg: var(--sd-fg)`（盘底 =
  前景）、`--sd-disc-fg: var(--sd-bg)`（盘上图标 = 背景）——单色反转、主题自适应（浅色板
  深盘浅图标 / 深色板浅盘深图标）；hover/pressed 分档为组件域内联 color-mix（fg 88%/78% + bg，
  专有分档暂不升格 token——首个复用方出现再议，断点 §7.5）。恰一处定义（design-tokens ①
  「重复定义 = 后值静默覆盖风险」同口径，新档口 ② 断言锁定）。
- **图标层压盘层**：`#btn-send svg { grid-area: 1/1; position: relative }`——::before 为定位
  元素（树序在前）入定位层，svg 同为定位元素（树序在后）居上（grid item position:relative
  双保险；grid-area 保留 = input-area ④ 既有 crossfade 退役断言面零破坏）。
- **FR-CHAT-10③ 图标钮无文字（aria-label）零变更**；#46/#48/#58-A⑤ 发送/隐藏/禁用语义
  零触碰（仅位置迁移，⑤ 行为例回归锚锁定）。

## 3. 停止钮 ghost 红系——交付物 ③

`styles.css #btn-stop` 域换装（A-⑤ 实底红圆退役，机制全保留）：

| 修前（A-⑤ 实底红圆） | 修后（#74 ghost 红系） |
|---|---|
| `right: 8px; bottom: 8px`（随行底） | `right: 6px; top: 50%; transform: translateY(-50%)`（壳内右缘垂直居中） |
| 30×30 / border-radius 50% | 24×24 / var(--sd-radius-sm) |
| `background: var(--sd-error)` + `color: var(--sd-accent-fg)` | `background: transparent` + `color: var(--sd-error)`（红系走图标） |
| hover `filter: brightness(1.18)` | hover `background: color-mix(in srgb, var(--sd-error) 18%, transparent)`（**浮盘**；brightness 提亮退役） |
| disabled 0.45 / transition opacity+filter（fast） | disabled 0.45 维持；transition opacity+**background-color**（fast，浮盘入渐；双属性 fast 计数 2 不变——visual-motion ② 算术 5 处零漂移） |

- **data-stop-alignment 保留**：`.input-shell[data-stop-alignment="top"] #btn-stop { top: 6px;
  transform: none }`（贴顶 6px 原值 + 居中偏移复位；`bottom: auto` 随基值无 bottom 删除）；
  main.ts `applyStopAlignment`（scrollHeight > 44 → dataset top）零触碰。
- **呼吸动效维持**：`btn-stop-pulse 1.6s` + `@keyframes` 原样；reduced-motion 双降级块
  （`#btn-stop svg animation: none` / `#btn-stop transition: none`）**口径不动零触碰**
  （transition 归零覆盖 background-color 新属性——reduce 语义自动完备）。
- stop-active 壳类联动（stop-gutter 34px 驱动面）与 hidden 幂等复位链（main.ts:655-662）
  零触碰（composer-batch-a A-⑤ 断言面全绿亲证）。

## 4. 搁置钮 ghost 归队——交付物 ④

- **归队**：main.ts 插参迁 `#input-bottom`（aside 紧邻 send 前，见 §1）；CSS 域随三钮统一
  24×24 / var(--sd-radius-sm)（30×30 / 50% 圆退役），透明底 muted 图标 + hover 浮面
  `--sd-hover-fill`（#68 派生层同源、交互族 18 选择器成员资格不变——visual-color-weight ③
  18 处 hover-fill 计数零漂移）+ :active/:focus-visible 梯度（#71 合并块成员零变动）。
- **空输入 disabled 语义保留**：`asideBtn.disabled = empty && attachChips.length === 0`（A-⑦
  逻辑零触碰，composer-batch-a A-⑦/A-⑤×A-⑦ 交叉例全绿亲证）；「幽灵常驻」诊断项的消解 =
  迁出输入壳（不再与正文争夺让位几何），非语义变更（纪律「仅位置迁移」口径）。
- #48 running 空输入 `#btn-send` hidden 语义（A-⑤）保留：refreshSendEnabled 零触碰
  （input-area ② 行为例 + send-rearrange ⑤ 回归锚双面锁定）。

## 5. 单测——交付物 ⑤（新增 16 + 既有同步 4 文件 = 裸跑 643→660）

**新文件 `test/unit/send-rearrange.test.ts`（16 例，挂载口径 = input-area 同链路：
getHtml 真实模板 → jsdom → 冻结入口直载；P-18 判据解耦全字面锚）**：
- ① 布局重排 3 例：壳内按钮存量恰两枚（btn-stop + #53 既有 shell-include-toggle hidden 面）+
  send/aside 退役出壳双零断言；底部行 DOM 序 spacer→steer-chip→aside→send 相邻成链 +
  model-menu 弹层殿后 + chatPanel 模板零 aside 字面（写域纪律承袭）；三处让位魔法数
  grep 级零残留（right 46 / margin 38 / padding 44）+ 两让位规则体不存在 + stop-gutter 34 在位。
- ② 反转盘 4 例：token 对定义（--sd-disc-bg=fg / --sd-disc-fg=bg，恰一处）+ 几何层压
  （24×24/radius-sm/inset 2px/svg position:relative 同格）+ 三态（hover 88% / pressed 78% /
  disabled 盘消隐图标 muted）+ 弃 accent 亲证（#btn-send 规则域零 accent 系引用）。
- ③ 停止钮 4 例：ghost 几何（right 6 / top 50% / translateY / 透明底 error 图标 / 24×24 /
  disabled 45）+ hover 浮盘 error 18%（filter 退役负锚）+ data-stop-alignment 回归（scrollHeight
  超 44 贴顶 top 6 + transform 复位；回落复位）+ 呼吸维持（running 显隐 + stop-active +
  1.6s pulse + reduced-motion 双降级在位）。
- ④ 搁置钮 2 例：ghost 归队（send 前邻 + 24×24 + hover-fill）+ 空输入 disabled 语义
  （空→禁 / 有内容→启 / 清空→回禁）。
- ⑤ 既有语义零触碰 3 例：FR-CHAT-10②③（壳 lg 圆角 + textarea min-height 44 + 三钮
  图标钮无文字单 SVG aria）+ #48 空输入禁用 / #58-A⑤ running 空输入 hidden（打字重现同链）+
  点击行为零变更（idle prompt mode=auto / running 插话 steer）。

**既有断言面同步（4 文件，计数重锚不放宽）**：
- input-area.test.ts：① chip 位置例重锚（`#input-shell #btn-send` 断言反转为 null +
  `#input-bottom #btn-send` not null——位置断言更新）；④ #btn-send 圆钮例 → 反转盘双例
  （几何/token + 三态/弃 accent）；停止钮红色系例 → ghost 红系例；对齐与让位例 → right 6 /
  top 50% / 34px + 三魔法数零残留 + 右移让位规则退役（净 +1 例）。
- visual-spacing.test.ts：② 圆角清零哨兵 circles 4→1（余 .sidebar-dot，#74 三钮出列）+
  算术自洽 radius-sm 28→**31**、圆角总量 32→**35**（#74 归因注记：三钮 50% 圆→radius-sm 档
  +3，盘层 ::before 走 border-radius:inherit 不计；space 档零增减）+ ④ 形态值白名单
  （44·38 让位几何退役 → 34px stop-gutter + right 46/margin 38 零残留负锚 + #btn-send
  radius-sm 正锚）。
- visual-motion.test.ts：② #btn-stop 过渡形态断言 filter→background-color（属性集换装，
  双属性 fast 计数 2 不变——算术自洽 5 处零漂移亲证）。
- composer-batch-a.test.ts：A-⑤ 「停止在位可见面」例名让位 CSS 契约面退役（34px 值锚
  指向 send-rearrange ①；断言体 stop-active 类驱动面零变更）。
- session-sidebar.test.ts：⑥ #48 结构兼容例 `#input-shell #btn-send` → `#input-bottom
  #btn-send`（一行位置重锚；侧栏实现零触碰，test/ 写域内断言面同步）。

## 6. 门禁（全绿）

| 门禁 | 命令 | 结果 |
|---|---|---|
| typecheck | `npx tsc --noEmit` | exit 0 |
| unit | `npx vitest run test/unit` | **46 文件 / 612 用例**全绿（595 基线 + 16 新增 + input-area 断言重排净 +1） |
| integration | `npx vitest run test/integration` | **8 文件 / 48 用例**全绿（零变化） |
| 裸跑 | `npx vitest run` | **54 文件 / 660 用例**全绿（643 基线 + 16 新增 + 1 重排；612+48=660 算术自洽） |
| audit | `npm audit` + `npm audit --omit=dev` | 双口径 found 0 vulnerabilities |
| FR-CHAT-10②③ 零触碰 | 壳层 radius-lg/8px + textarea min-height 44 + 三钮 aria 图标钮 | send-rearrange ⑤ 例锁定 + input-area ④ 域全绿 |
| #46/#48/#58-A⑤ 语义零变更 | 发送/隐藏/禁用/呼吸/data-stop-alignment/stop-active 行为例 | input-area ①②③ + composer-batch-a A-⑤×A-⑦ + send-rearrange ⑤ 三面全绿 |
| 300px 窄面板回归 | session-sidebar-narrow（单测内）+ 静态推演 | 全绿；底部行 = model-selector（max-width 60% 可收缩）+ usage（min-width 0 ellipsis）+ spacer + 24+24 固定钮（steer-chip 仅 running 显示）——#48 溢出守卫链零触碰，300px 零溢出面（jsdom 无布局引擎，#D-10 口径注记，真机走查留总调度批） |

## 7. P-10 变异自证（/tmp 备份→变异→跑→还原，零仓库污染，用后即清 rm 亲证）

| 变异 | 手法 | 结果 |
|---|---|---|
| 1「send 回壳」 | chatPanel.ts #btn-send 块回迁 input-shell | **suite 红**（挂载面 NotFoundError：main.ts aside 插参参照节点失效——布局契约结构耦合捕获；16 skipped + Failed Suites 1）→ 还原全绿 |
| 2「去反转盘回 accent」 | styles.css #btn-send 回 30px 50% accent 实底圆 | **2 红**（② 几何层压 + 弃 accent 亲证）→ 还原全绿 |
| 3「stop 回实底红圆」 | styles.css #btn-stop 回 error 实底 + brightness 提亮 | **2 红**（③ ghost 几何 + hover 浮盘/filter 退役负锚）→ 还原全绿 |

三组变异均红 → 还原后全绿（判别力自证；变异 1 在挂载面红 = DOM 序契约与手术插参结构
互锁，正锚负锚双保险在断言面 ①/②/③ 分布）。

## 8. 断点与移交事项（总调度域；本批不扩权）

1. **ledger / #74 平台回写**：本批禁平台操作，Issue #74 状态翻转（agent:done）与 ledger
   行登记留总调度平台批。
2. **任务单文件名**：任务书原文写 TASK-046-send-rearrange.md，括注「编号唯一化」按取号
   义务顺延 047（本单题头注记，TASK-046 同款判例）；若总调度裁决维持字面名 046，
   `git mv` 一行即可归位（046-header-convergence 同名撞号风险即随 mv 复发，需连带改
   header-convergence 单号——建议维持 047）。
3. **真机走查**：反转盘明暗双主题观感（浅色深盘/深色浅盘反转对比度）、ghost 停止钮
   error 18% 浮盘在浅色主题的可辨识度、300px 窄面板底部行实排——jsdom 无渲染面
   （#D-10 同口径注记先例），留总调度真机走查批。
4. **盘层 radius 形态**：`::before` 用 `border-radius: inherit`（与钮同 4px 圆角同心；
   Issue 正文「盘层 inset 2px」字面未含盘层半径——inherit 为最小语义实现，真机走查若
   判需圆盘（50%）一行即改，新档口 ② 断言同步改锚）。
5. **hover/pressed 内联 color-mix 未升格 token**：fg 88%/78% 分档为反转盘专有（无第二
   消费方），按「首个复用方出现再升格」口径留内联（断点注记，非债）。
6. **图标尺寸 14/15px 混用**（TASK-045 诊断副项）：本批未动（Issue #74 交付物未含图标
   尺寸项；15×15 viewBox 自带内边距在 20px 盘层上占比 ~46% 观感达标）——若真机走查判需
   统一 13×13（#73 头部口径），独立微批一行三处。

## 9. 自检声明

- 写权限范围确认：实际改动 = `src/panel/chatPanel.ts`（getHtml：#btn-send 块迁
  #input-bottom）、`webview/main.ts`（A-⑦ aside 插参一行 + 注释）、`webview/styles/styles.css`
  （:root 两 token + #btn-send/#btn-stop/#btn-aside 域 + 两让位规则删除 + 注释同步）、
  `test/unit/input-area.test.ts`（位置与 CSS 契约断言重锚）、`test/unit/visual-spacing.test.ts`
  （圆角计数/白名单重锚）、`test/unit/visual-motion.test.ts`（stop 过渡形态断言）、
  `test/unit/composer-batch-a.test.ts`（例名让位契约退役）、`test/unit/session-sidebar.test.ts`
  （btn-send 位置一行重锚）、`test/unit/send-rearrange.test.ts`（新建 16 例）+ 本任务单——
  全部在授权清单内；messages.ts / hostActions.ts / extension.ts / package.json / bridge /
  侧栏实现零触碰（git status 七文件 + 两新文件亲证）。
- #46/#48/#58-A⑤ 语义零变更亲证：main.ts 仅动 aside 插参一行（sendBtn 监听链 /
  refreshSendEnabled / setRunState / applyStop / autoGrow 全零触碰）；input-area ①②③ +
  composer-batch-a A-⑤×A-⑦ + send-rearrange ⑤ 三面行为例全绿。
- token 纪律亲证：新 token 两枚恰一处定义（:root #74 域）；组件规则零新裸色（color-mix
  全 var 引用）；fast/move 计数零漂移（5/1）；radius-sm 28→31、circles 4→1 经
  visual-spacing ② 门禁计数重锚（#74 归因注记，哨兵面全绿）；hover-fill 18 处零漂移。
- reduced-motion 口径不动亲证：reduce 块零触碰（#btn-stop transition 归零自动覆盖
  background-color 新属性；呼吸 1.6s 降级在位）。
- P-10 变异 /tmp 备份用后即清（rm 亲证）；三组变异全红捕获后还原，终态裸跑 660 全绿。
- 无 git commit；无平台读写；typecheck exit 0 亲证。
