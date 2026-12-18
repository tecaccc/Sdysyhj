# TASK-027 ｜ Issue #48 输入区布局与主操作钮现代化批次落地（人类裁决「逐一解决」，UI 批次第 3 项/最后一项）

> 来源：TASK-027 派发（Issue #48 = TASK-023 立项的输入区布局与主操作钮现代化；Issue 正文 = 完整需求规格——现象五条/根因/方案/边界，以其为权威，含目标布局图与完整 CSS 规格；创建背景与用户两轮方案确认见 docs/tasks/TASK-023-input-area-modernize.md）。
> 写权限（纪律）：`webview/main.ts`、`webview/styles/styles.css`、`src/panel/chatPanel.ts`（getHtml 结构）、`test/`（新增+必要调整）、`docs/tasks/TASK-027*`；禁改 `src/bridge`（#46 域）与 `webview/render/messages.ts`（#47 域，只读兼容——本批零触碰，git status 亲证）；FR-CHAT-10② 壳层圆角 8px 不动；Enter 逻辑不变；不 commit；禁平台操作；预算 90 分钟；#D-11 教训执行（改造后过全量门禁，见 §3）。
> 执行者：研发 Agent（worker 子代理，fresh context）；2026-12-18 执行。

## 1. 方案落地（Issue #48 方案节两项交付）

### 1.1 布局重排（src/panel/chatPanel.ts getHtml + webview/main.ts + styles.css）

- **删 toolbar 恒显行**：`.input-toolbar` / `.mode-label` / `.mode-label select` 三段 CSS 与 getHtml 对应 DOM 整体退役（省 ~26px 恒定高度；idle 零生效死空间消除）。
- **插话模式降级为底部行右侧条件 chip**：`#send-mode` 移入 `#input-bottom`（spacer 之后、`#model-menu` 之前），加 `steer-chip` 类；**仅 running 显示**（`setRunState` 内 `sendModeEl.hidden = !running`，idle 初始经 HTML `hidden` 属性）。文案「插话 · steer ▾」= option 短标签「插话 · steer」+ 原生 select 下拉箭头（▾）；`title` 携完整语义（运行中插话模式（FR-CHAT-06）：steer = 运行中插话；follow-up = 本轮结束后处理）。**仍为 `<select>`**：id/option value（steer|followUp）/change 监听/`sendInput` 取值路径全部不变（FR-CHAT-06 语义零变化，单测锚定 §2）。放底部的关键原因 = 下方变化不推挤正在打字的输入框（上方会）。
- **发送/停止同槽**：`#btn-send` 常驻输入壳右下（恒位，不再随状态跳行跳址）；running 时 `.running` 类 + `aria-label`/`title`「发送」→「停止」+ 点击发 `abort`；idle 时点击走 `sendInput`（与 Enter 同通道）。**`#btn-stop` 退役**：getHtml 节点、main.ts `stopBtn` 接线、styles.css 规则三处删除（退役 = 删除非隐藏）。
- **textarea 自动增高**：`rows` 3→2；JS `autoGrowInput()`（`height:auto` → 测 `scrollHeight` → 设 px）挂 input 事件与 `sendInput` 清空点；**行数收口在 CSS**（`min-height: 44px`（2 行）/ `max-height: 176px`（~8 行）/ `overflow-y: auto` 超限内滚动）；`resize: vertical` → `none`（去把手）。
- **溢出守卫**（300px 窄面板零溢出）：`.usage-line` 从「nowrap 无收缩面」（flex 项 min-width:auto 顶溢出）改为**可收缩 ellipsis**（`overflow:hidden` + `text-overflow:ellipsis` + `min-width:0`）；`.model-selector` 弹性上限 = `max-width: 60%` 上限保留 + `min-width:0` 收缩面新增（含 `#model-selector-name` 同步 `min-width:0`，名称段既有 ellipsis 生效前提补全）。

### 1.2 现代化样式（webview/styles/styles.css，Issue #48 完整 CSS 规格）

- **同槽圆形图标钮**：`#btn-send` 30×30、`border-radius: 50%`、实底主题变量（`--vscode-button-background/foreground` + hover 变体）；`display: grid` 双 SVG 同格叠放。
- **实心圆角图标**（替代 1.7px 描边三线箭头）：上箭头 = 填充路径 + 同色 1.3px round-join 描边（圆角实心箭头）；停止态 = **实心圆角方块 7×7、rx 2px**（`fill: currentColor`，视觉语言延续 #47 currentColor 体系，零硬编码色）。
- **crossfade 切换**：双 SVG `grid-area: 1/1` 叠放 + `transition: opacity 120ms ease`，`.running` 类翻转两态 opacity（0↔1）互切，零布局位移。
- **停止态呼吸动效**：`@keyframes btn-send-pulse`（scale 1→1.12）挂 `.running .btn-send-icon-stop`，`1.6s ease-in-out infinite`；`@media (prefers-reduced-motion: reduce)` 下动画与过渡双禁。
- **空输入 disabled 40% 透明**：`#btn-send:disabled { opacity: 0.4; cursor: default }` + hover 限定 `:not(:disabled)`（对齐 Enter 空文本不发送语义；**running 永不禁用**——同槽停止语义，见 §1.1）。
- **chip 药丸化**：`.steer-chip` `border-radius: 999px` + hover 背景；`.model-selector` 同步药丸化（999px + padding 1px 8px），底部行统一 chip 视觉。`.steer-chip` **零 display 覆盖**（hidden 属性的 UA display:none 保持生效）。
- **壳层**：`border-radius: 8px` 不动（FR-CHAT-10② 冻结，单测锚定）；`padding` 6→8。
- 停止态保持强调色同槽同色（安全操作，不用红）：旧 `#btn-stop` 的 `inputValidation-errorBackground` 红载体随退役整体删除。

## 2. 新增单测（test/unit/input-area.test.ts，+22 用例；既有面零红）

挂载口径：ChatPanel 真实 `getHtml` 模板（resolveWebviewView 提取，vscode 模块经 vitest alias 桩——ui-golden-dom 同链路轻量版，不经 esbuild 子进程）→ jsdom body → **动态 import webview/main.ts 源码直载**（模块级副作用真实执行）→ window MessageEvent 驱动 run_state / DOM 事件驱动交互；`sent` 数组捕获 webview→宿主协议消息（行为判据）。

| 组 | 用例 | 断言面 |
|---|---|---|
| ① 布局重排 | 恒显行退役 | `.input-toolbar`/`.mode-label`/`#btn-stop` 节点零存在 + 三源文件可执行引用零残留（HTML id/JS 标识符/CSS 选择器；注释性留痕不计） |
| ① | chip 位置 | chip 在 `#input-bottom` 内 spacer 之后；`#input-shell` 内无 chip（不推挤输入框的结构前提）；`#btn-send` 常驻输入壳内 |
| ① | chip 载体 | 仍为 `<select>`，option value steer/followUp 不变 + title 完整语义 + 药丸文案「插话 ·」 |
| ① | **chip 条件显隐（P-10 变异 1 红点锚定）** | idle/aborted/error 隐藏、starting/streaming 显示、回 idle 再隐藏 |
| ① | FR-CHAT-06 change 路径 | chip 内切 follow-up/steer → running 占位符反映当前模式（既有联动路径原样） |
| ② 同槽 | 两态切换 | aria-label/title「发送」↔「停止」+ `.running` 类 + 恒可见（旧 hidden 互斥消除） |
| ② | 同槽双行为 | running 点击 = `{kind:"abort"}` 零 prompt；idle 点击 = `{kind:"prompt", mode:"auto"}` + 清空 |
| ② | 双 SVG 形态 | 恰 2 个 svg（aria-hidden/focusable）；上箭头 fill+stroke currentColor + round join；停止方块 **7×7/rx 2**/fill currentColor |
| ② | Enter 逻辑不变（边界） | Enter 发送 + 清空 + 空文本 Enter 零发送（既有语义原样） |
| ③ | **空输入禁用态（P-10 变异 2 红点锚定）** | 初始禁用（HTML disabled 同初值）；空↔非空随 input 切换（纯空白 trim 归空）；发送后清空回禁用；空输入点击零发送 |
| ③ | running 永不禁用 | running 态空输入 disabled=false；回 idle 恢复禁用 |
| ③ | 自动增高接线 | input 事件驱动 `height = scrollHeight`（jsdom scrollHeight 恒 0 → 实例级 mock 注入内容高，#D-10 口径声明）；清空/发送后复位 auto |
| ④ CSS 契约 | 主钮 | 30×30 + 50% + grid 叠放；disabled 0.4 + 非 disabled 才 hover；crossfade（grid-area 1/1 + opacity 120ms + .running 翻转）；pulse 1.6s + reduced-motion 双禁；#btn-stop 规则退役 + 零 errorBackground 载体 |
| ④ | 壳/textarea/chip/守卫 | 壳 8px（FR-CHAT-10②）+ padding 8px；#input resize:none + 44/176px 收口 + overflow-y auto；.steer-chip 999px + hover + 零 display 覆盖；.model-selector 999px + 60% 上限 + min-width 0（名称段 ellipsis）；.usage-line 可收缩 ellipsis（overflow/ellipsis/min-width 0） |

**既有断言零调整**：grep `btn-send|btn-stop|setRunState|input-toolbar|send-mode|sendBtn|stopBtn` 于 test/ 零命中（开工前已核）——setRunState 结构变化（stopBtn 拆除 + 同槽切换 + chip 显隐）无任何既有断言依赖，零「按语义调整」豁免发生；#47 域 messages-visual.test.ts ⑤ CSS 静态断言面（.thinking-* / .toolcard-*）与本批改动段零交叠（全量复绿亲证）。

## 3. 门禁全绿（#D-11：改造后过全量门禁）

| 门禁 | 命令 | 结果 |
|---|---|---|
| typecheck | `npx tsc --noEmit` | exit 0 |
| unit | `npx vitest run test/unit` | 24 文件 / **246** 用例全绿（既有 224 + 新增 22） |
| integration | `npx vitest run test/integration` | 8 文件 / **48** 用例全绿（冻结 bundle 链重建：esbuild 子进程按仓库 esbuild.mjs 重打 media/main.js，getHtml 新结构 + main.ts 新接线在真实路由下全绿） |
| 裸跑 | `npx vitest run` | 32 文件 / **294** 用例全绿（既有 272 + 新增 22） |
| audit | `npm audit --package-lock-only` | found 0 vulnerabilities, exit 0 |
| 零残留核实 | `git status` / `git diff --cached` | 改动面恰为本批四件（chatPanel.ts / main.ts / styles.css / 新测试文件）；**零 staged 文件**；`media/main.js` 为 gitignore 构建产物 |

## 4. P-10 变异自证（/tmp 备份→变异→跑→还原，零仓库污染，还原后 22/22 复绿亲证）

| 变异 | 门禁结果 | 红点 |
|---|---|---|
| M1「去条件 chip 显隐」：main.ts 删 `sendModeEl.hidden = !running;`（chip 恒显示） | 红（1 failed / 21 passed） | ① chip 条件显隐用例（idle 隐藏断言） |
| M2「去禁用态」：`refreshSendEnabled` 恒 `false`（空输入不再禁用） | 红（3 failed / 19 passed） | ③ 空输入禁用态全部三用例（初始禁用 / running 永不禁用 / 发送后回禁用） |
| 还原（零变异） | 22/22 全绿 | 基线复绿 |

## 5. 断点与移交事项（总调度域）

- **Issue #48 闭环回写**：本单为批次落地留痕；#48 状态翻转/TODO 归档/CHANGELOG 发版动作属总调度随批处理（不发版、不 commit、禁平台操作——本批零执行）。
- **FR-CHAT-10③ 澄清注记义务**（TASK-023 §2 随批义务，本仓需求口径严格——澄清 #19(a) 先例）：同槽双态钮的**发送态完全满足 ③**（图标按钮、向上箭头样式、无文字标签、可访问性名称 =「发送」——本批单测逐项锚定）；停止态为 running 时的**附加行为**（abort 入口的视觉/语义载体），非 ③ 载体变更——③ 验收文本钉定的判定面（发送动作的图标化与可访问名称）零改动。本注记即随批澄清确认，requirements.md 零触碰（写权限外）。
- **两处实现口径注记**（Issue #48 方案文本的实现层裁量，结果语义不变）：① `.usage-line`「去 nowrap 改可收缩 ellipsis」——nowrap 保留为 ellipsis 机制前置条件（`white-space: normal` 下 ellipsis 不生效、改为换行增长行高），「去」的实质 = 去「nowrap 作为唯一且无效的溢出守卫」（不收缩、顶溢出），收缩性经新增 `min-width:0` + overflow/ellipsis 生效；② `.model-selector`「弹性上限」= 既有 `max-width: 60%` 上限保留 + 新增 `min-width:0` 收缩面（含名称段）。
- **人工视觉核验入口**（jsdom 不可判定面，#D-10 同口径声明）：浏览器实机过一眼——① 30×30 圆钮 + 实心箭头/方块 crossfade 观感与基线；② 停止态 pulse 呼吸节奏（1.6s）与 reduced-motion 关闭；③ chip 药丸在底部行右侧的出现/消失（不推挤输入框）；④ textarea 2→8 行增高的行高取值（44/176px 为默认字号近似，主题字号差异下以「~2/~8 行」语义为准）；⑤ 300px 窄面板 usage/model-selector 收缩 ellipsis 表现。
- **`#new-session-pending` 专属样式**（TASK-026 §5 移交项，挂载点 main.ts 本批已解冻）：仍未加——占位条复用 `.toast` 条样式无已证视觉缺陷，「如需」条件不成立，语义零触碰（维持 TASK-026 裁定）。
- 下轮回验入口：① §4 两变异探针复测；② `git grep "steer-chip\|btn-send-icon"` 接线核对；③ 裸跑 294 计数。
