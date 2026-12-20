# TASK-044 ｜ #71 视觉精修④动效体系（消息入场 + 过渡 token 化 + 悬停质感 + reduced-motion 全降级）

> 来源：人类指令「全部解决」——视觉四连（#68~#71）末项。Issue #71 正文 = 完整规格，以其为权威；
> 本仓无正文转录（grep 亲证：仅 TASK-039 拆分台账摘要行），数值规格经 supervisor 通道由总调度两轮
> 转贴原文取齐（首轮裁决 + 中途 steer 补达，两轮合流无冲突，以 steer 终稿为准执行）。
> ①②③已落地（ed0d554 / a31f953 / 7ff2c78），hover-fill/pressed-fill/focus-fill 三 fill token 在位
> 待消费（①「仅定义不消费」铺路——本批为消费批）。
> **编号取号（P-21 唯一序列义务执行）**：立项前 `ls docs/tasks/` 亲证现存最大编号 = **TASK-043**
> （TASK-043-visual3-spacing.md）→ 本单取 **TASK-044**（未占用、零撞号亲证：`grep -c TASK-044`
> = 0；TASK-044* 前缀零现存文件）。
> 写权限（纪律）：`webview/styles/styles.css`、`test/`、`docs/tasks/TASK-044*`；**messages.ts
> 授权扩域**（总调度 steer 明示「正文明示 CSS 为主,JS 仅挂类」——原任务单纯 CSS 纪律与 #71
> 原文冲突，总调度裁决按原文执行，JS 面收窄至恰两行 classList 操作：构造处 add + 静态构造处
> remove；流式热路径零新增亲证——delta 重排仅重建 bodyEl 内块视图，根节点类不被触碰，
> R-37 门禁 messages-render-budget 4/4 全绿）。
> 不 commit；禁平台操作；预算 90 分钟；执行者：研发 Agent（worker，fresh context）。

## 0. 权威规格（总调度两轮 steer 转贴 Issue #71 原文数值，本批唯一规格源）

| 项 | 原文数值（字面锚） |
|---|---|
| 入场动画 | `@keyframes sd-msg-enter`：opacity 0→1 + translateY **4px→0**，时长 **0.32s** `var(--sd-ease-out)`；JS 挂 `is-entering` 类（MessageView 构造处）；**loadHistory/fromUiMessage 静态构造路径不加类**（#71 验收①原文明文「历史批量加载零动画，jsdom 断言 loadHistory 路径无 is-entering 类挂载」——避免整屏动画风暴） |
| 缓动 token | `--sd-ease-out: cubic-bezier(.22, 1, .36, 1)`（swift-out；控制点字面锚定，后调须走新 Issue） |
| 过渡两档 | `--sd-transition-fast: 60ms var(--sd-ease-out)`（悬停/焦点反馈档）+ `--sd-transition-move: 160ms var(--sd-ease-out)`（面板/浮层展开档） |
| 过渡收敛口径 | 既有零散过渡时长**全量归位 token**（非保各自时长）：grep `1[0-9]{2}ms` 组件规则零残留 |
| pulse 工作指示器 | 1.4s/1.6s/1s 为 #71 边界明示保留原样（非过渡域，不收编） |
| 悬停质感 | hover-fill→pressed-fill→focus-fill 梯度消费（①遗留 token 激活）+ 60ms 跨组件手感一致（验收锚） |
| 性能红线 | 入场类仅挂载瞬间一次性；delta 重排不触动画；R-37 热路径零新增 |
| 降级 | reduced-motion 全降级（#48 口径） |

三缺口裁决留痕（supervisor 请求 → deadline 撤回 → steer 补达）：worker 拟案 60ms 入场/控制点
.2,0,0,1/侧栏保 120ms 三项均被驳回，按原文 .32s + (.22,1,.36,1) + 侧栏归 move 160ms 执行；
worker 原拟纯 CSS 挂既有类被驳回（静态构造路径跳过挂类该语义纯 CSS 无法表达），JS 挂类为
原文验收明文要求。

## 1. token 新增（:root 追加三 token，字面值锚定）——动效清单

追加位置 = #68 派生层块之后、映射层补全块之前（动效域聚合，同「一处定义」口径）：

| token | 定义（字面锚定） | 角色 |
|---|---|---|
| `--sd-ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | 全局单一缓动（swift-out；原文 token 名，与 --sd-* 家族同构） |
| `--sd-transition-fast` | `60ms var(--sd-ease-out)` | 悬停/焦点反馈档（#btn-stop 压暗提亮 / .usage-bar-fill 宽度 / 交互族 fill 渐变） |
| `--sd-transition-move` | `160ms var(--sd-ease-out)` | 面板/浮层展开档（#session-sidebar 折叠宽，120ms 散写按面板展开语义归位） |

## 2. 消息入场动画（sd-msg-enter）——交付物 1

- **CSS**：`.message.is-entering { animation: sd-msg-enter 0.32s var(--sd-ease-out); }` +
  `@keyframes sd-msg-enter`（from：opacity 0 + translateY(4px)；to：opacity 1 + translateY(0)）。
  动画一次即收尾（fill 默认 none——终态即元素自然态，类留存零视觉残留，无需 animationend 监听）。
  挂靠「消息流」节（.message-time 之后、.message-user .message-body 之前）。
- **JS（messages.ts 恰两行）**：构造处 `this.root.classList.add("is-entering")`（实时到达路径
  user_message/stream_start 两入口统一走构造函数）+ `fromUiMessage` 静态构造处
  `view.root.classList.remove("is-entering")`（历史批量/终稿补建零动画，#71 验收①）。
- **性能红线亲证**：delta 重排（blockView）仅重建 bodyEl 内块视图，根节点类零触碰不触发重播；
  finalize 就地更新亦不剥类（类留存无视觉影响）。messages-render-budget 4/4 全绿。
- **.shell-result-card 未纳入入场类**：其构造点为 appendShellResultCard 独立 DOM 路径（非
  MessageView），原文载体 = MessageView.root；「允许随同纳入」属可选项，纳入需经 main.ts 第三
  构造点挂类（超「JS 仅挂类」两行收窄面），本批不扩——断点注记 §6-③。

## 3. 过渡 token 化收敛——交付物 2（三处散写归位分派）

| 载体规则 | 修前散写 | 归位（原文档位） | 语义 |
|---|---|---|---|
| `#btn-stop` | `opacity 120ms ease, filter 120ms ease` | `opacity var(--sd-transition-fast), filter var(--sd-transition-fast)` | disabled 压暗与 hover 提亮渐变 → 悬停反馈档（120→60） |
| `.usage-bar-fill` | `width 160ms ease` | `width var(--sd-transition-fast)` | 计量表填充 → 悬停反馈档（160→60） |
| `#session-sidebar` | `width 120ms ease` | `width var(--sd-transition-move)` | 侧栏折叠 = 面板展开语义 → move 档（120→160） |

收口：组件规则域 grep `1[0-9]{2}ms` 零残留（哨兵断言在位）；60ms/160ms 字面仅 :root 合法出现；
pulse 工作指示器（stream-pulse 1.4s / btn-stop-pulse 1.6s / sidebar-dot-pulse 1.4s / blink 1s）
为 #71 边界明示保留原样（工作指示动效非过渡域）。

## 4. 悬停质感——交付物 3（①遗留 fill token 梯度消费）

三档梯度（fg 单色 fill 分档，#68 定义本批消费）：

| 态 | token | 消费面 |
|---|---|---|
| 悬停 | `--sd-hover-fill`（7%） | #68 已消费 18 面（既有） |
| 按下 | `--sd-pressed-fill`（13%） | `:active` ×18 交互选择器全量（#68 分派同族清单，含 :not(:disabled) 守卫同构） |
| 键盘焦点 | `--sd-focus-fill`（16%） | `:focus-visible` ×14 焦点可达面（button/select 原生面；chip 为 span/div 不可焦故不列——零死选择器，R-51 死 CSS 口径） |

交互族过渡统一：18 选择器合并块 `transition: background-color var(--sd-transition-fast),
color var(--sd-transition-fast)`（fill/前景色 60ms 缓入——60ms 跨组件手感一致，#71 验收锚）。
大块列表选中态（selection-bg 白名单）不劫持：:active/:focus-visible 为瞬时反馈态，选中语义
承载不变（#68 ④ 口径延续）。

## 5. P-10 变异（/tmp 备份 + 还原，零仓库污染，用后即清 rm 亲证）

| 变异 | 手法 | 结果 |
|---|---|---|
| 1「去入场」 | 删 `.message.is-entering` 规则 + `@keyframes sd-msg-enter` 块 | **2 红**（③ keyframes 字面锚 + 挂载面字面锚捕获）→ 还原后全绿 |
| 2「缓动控制点漂移」 | :root `.22` → `.5`（单值篡改） | **1 红**（① 控制点字面锚捕获——R-40 判据解耦实证）→ 还原后全绿 |
| 3「去梯度」 | 删 :active 18 选择器 pressed-fill 合并块 | **2 红**（④ pressed-fill 逐名锚 + 梯度自洽捕获）→ 还原后全绿 |
| 4「散写复活」 | #btn-stop fast 归位回退裸 `120ms ease` | **3 红**（② token 引用形 + grep 哨兵 + 算术自洽捕获）→ 还原后全绿 |

## 6. 门禁（全绿）

| 门禁 | 命令 | 结果 |
|---|---|---|
| typecheck | `npm run typecheck` | exit 0 |
| unit | `npm run verify:unit` | **44 文件 / 580 用例**全绿（原 43/557 + 1 新文件 + 23 新例） |
| integration | `npm run verify:integration` | **8 文件 / 48 用例**全绿（零变化） |
| 裸跑 | `npx vitest run` | **52 文件 / 628 用例**全绿（605 基线 + 23 新增；580+48=628 算术自洽） |
| audit | `npm audit --package-lock-only` | found 0 vulnerabilities，exit 0 |
| 视觉①②③断言面零红 | visual-color-weight 12 + visual-typography 12 + visual-spacing 20 | 全绿（裸跑含之；①零颜色变更、②零 font 属性变更、③零 spacing/radius 变更） |
| R-37 热路径 | messages-render-budget 4/4 | 全绿（入场类根节点零触碰亲证） |
| 300px 窄面板回归 | session-sidebar-narrow + composer-batch-a 溢出守卫面 | 全绿（本批零 overflow/min-width/white-space/display 变更亲证） |
| 基线对读 | 修前裸跑 51/605（23:3x 亲测） | 增量 +1 文件 +23 例归因明确 |

## 7. 断点与移交事项（总调度域；本批不扩权）

1. **ledger / #71 平台回写**：本批禁平台操作，Issue #71 状态翻转（agent:done）与 ledger 行
   登记留总调度平台批。
2. **纪律冲突留痕**：原任务单「纯 CSS（DOM 零改动）」与 #71 原文「JS 仅挂类」冲突，经
   supervisor 通道 + steer 两轮裁决按原文执行（messages.ts 授权扩域，JS 面收窄至恰两行
   classList 操作）；若后续审计面以此质疑写权限，两轮 steer 记录（本单 §0）为授权凭证。
3. **.shell-result-card 入场未纳入**：原文载体 = MessageView.root；shell 输出卡为独立 DOM
   构造路径（appendShellResultCard，非 MessageView 实例），纳入需 main.ts 第三挂类点（超两行
   收窄面），本批不扩——真机走查若判需随同入场，属后续批裁量。
4. **is-entering 类留存语义**：JS 仅挂类不摘类（原文口径「动画结束移除或 CSS both 收尾」二选一，
   本批取后者语义变体：fill 默认 none 终态即自然态，类留存零视觉残留——不引入 animationend
   监听避免 jsdom 无动画引擎的双环境分歧）；若后续判需显式摘类（如 reduce 环境类堆积卫生），
   一行 remove 腿属后续批裁量。
5. **入场动画真机走查**：0.32s + translateY(4px) 数值手感、60ms/160ms 跨组件一致性、
   focus-visible 键盘导航观感（jsdom 无渲染面）留总调度走查批（#D-10 同口径注记先例）。
6. **focus-visible 面零 outline 治理**：本批仅 fill 梯度消费；既有 focus 面为 border-color 变更
   （settings-control 族），:focus-visible 覆盖 fill 后 outline 域（浏览器 UA 焦点环与 fill 的
   复合观感）未做统一裁决——真机走查后若需 outline 抑制/统一，属后续批。
7. **--sd-ease-out 单缓动语义**：原文单缓动三用（入场/悬停/面板）；后续若判需第二缓动（如弹跳
   overshoot），须走新 Issue（控制点字面锚将翻红强制复核，本单 §0 表注记）。

## 8. 自检声明

- 写权限范围确认：实际改动 = `webview/styles/styles.css`（:root 追加 3 token + 入场动画块 +
  三处过渡归位 + 悬停质感节 + reduce 降级 2 面 + 注释行）、`webview/render/messages.ts`
  （恰两行 classList + 注释；steer 授权扩域）、`test/unit/visual-motion.test.ts`（新建 23 例）、
  本任务单——全部在授权清单内；`webview/main.ts` / `src/` / `bridge` / DOM 结构零触碰。
- 流式热路径零新增亲证：delta 重排仅重建 bodyEl 内块视图，根节点 is-entering 类零触碰；
  messages-render-budget 4/4 全绿；挂类仅在构造瞬间一次。
- reduced-motion 全降级亲证：入场 animation:none + 交互族 transition:none + 既有三过渡逐选择器
  降级块在位不动（#48/批次 A 口径零回退）；流式指示器/脉动点降级块零触碰。
- 零颜色值变更亲证：本批无任何 background/color/border-color 色值行变更（fill 梯度为既有 ①
  token 消费，非新色定义）；visual-color-weight 12 例零红。
- P-10 变异 /tmp 备份用后即清（rm 亲证）；四组变异全红捕获后还原，终态裸跑 628 全绿 +
  git status 仅三载体 + 本单。
- 非 CSS 载体（messages.ts）改动 = 两行 classList 操作（JS 仅挂类原文口径），typecheck exit 0
  亲证；无 git commit；无平台读写。
