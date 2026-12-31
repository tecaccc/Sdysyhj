# TASK-103 ｜ 批 P11：作曲域三连（#204 悬浮卡化 / #205 输入卡视觉语系 / #206 发送钮盘形态）

> 来源：TASK-097 调研（Pendant 同构 + Demo 实物评审）→ 建号三连（#204/#205/#206）→ 本单执行。
> 规格权威 = 三张 Issue 正文（REST 逐张亲取）；形态参照 = `demo/composer-preview.html`
> （本地工件 gitignored，只读禁改）；坑册 = TASK-097（§1 机制还原 / §2 裁决实录 / §4 硬知识）。
> 执行序 = #204（布局锚定件）→ #205（视觉语系，前置 #204）→ #206（发送钮盘）。
> P-21 防撞先证：开工 `grep -rn "TASK-103"` 全仓零命中 ✅（TASK-099~102 在库，顺延启用 103）。

## §0 骨架与断点（开工 15 分钟内落盘——耐久面）

- 写域：`webview/styles/tokens.css / composer.css / composerInteractions.css / inputFace.css`
  （主战场）；`messages.css` 仅 1 行让位过渡（795→796/800 红线内）；`webview/main.ts` 净增量 ≤0
  （拆出 `webview/main/composerLayout.ts`——bindX 注入/循环 import 先例 = sessionRoute/sessionView/
  composerQueueDraft）；`webview/main/composerQueueDraft.ts`（顶帽域）+ `usageMeter.ts`/`runElapsed.ts`
  注释/挂点最小改锚；`test/unit/**`（新例 + 改锚）；`styles.css` 构建期重生成（禁手编）。
- 禁域：`src/**`（宿主模板 chatPanel.ts 零触碰——DOM 重构全走 webview 装载期手术，#128/A-③ 先例）；
  `webview/render/**`、`headerMenus.css`（#207/#208 泳道）；git 写；`demo/` 只读。
- 关键实测（Playwright/Chromium 本会话亲测，留痕防回潮）：
  1. **absolute 在滚动容器内会随内容滚走**（scrollTop 0→1700 卡 y 268→-1432）——故
     `#input-area` absolute 的 containing block 必须是**不滚动的视口基**。本仓 `#app-shell`
     = 100vh 唯一滚动容器、文档本体零滚动 → absolute 锚 ICB ≡ 视口底（无 positioned 祖先
     链亲证：#chat-main/#app-shell/body 均零 position）——Pendant「frame 内 absolute」的同构
     平移，sticky 无需回潮。
  2. `scrollbar-gutter: stable` 下经典滚动条占位 15px：消息列中心 = (W−15)/2 ≠ fixed/absolute
     卡中心 W/2（半沟槽 7.5px 错位；overlay 滚动条环境 = 0）。定夺：视口居中为准（规格字面
     left:50%），错位随 #207 滚动条泳道收口，非本批阻断项。
  3. 进度行/让位 bottom 必须同一 ResizeObserver 单源（#204 ②⑤ 字面）。
- 模块拆出定夺：新建 `webview/main/composerLayout.ts`（悬浮卡布局域：toolbar 手术 + 让位
  观测 + 跳底钮 + 进度行 + 入场动画 + 搁置钮迁入），不走并入 composerQueueDraft.ts（顶帽域
  职责单一保持）——sessionView #202「新功能域非纯搬迁不入守恒算式」先例口径，定夺留痕本节。
- 断点记录（超时/中断续作面）：见 §6 滚动追记。

## §1 #204 悬浮卡化（布局锚定件）

- 锚定：`#input-area` sticky 全宽 footer → **absolute bottom:0 + left:50% + translateX(-50%)**，
  宽 `calc(min(100%, var(--sd-chat-max)) - 24px)`；新 token `--sd-chat-max: 900px`（消息列
  `.content-col` max-width 960px 字面 → var 引用单源化——三列同源对齐）。
- 让位：ResizeObserver 观测 `#input-area` 实高 → `#messages` 行内 `padding-bottom` 动态
  （~0.26s 过渡 = `--sd-motion-card-settle`；jsdom 无 ResizeObserver → 兜底直调同函数）。
- 不透明地面：外壳 `background: var(--sd-bg)` + 上沿圆角 + `pointer-events:none`、子元素再开。
- 跳底钮：`bottom: calc(100% + 10px)`，滚离底显形（opacity+translateY 过渡），点击滚底。
- 进度行：spinner + 动词短语 + 目标胶囊（右对齐），`bottom` 由同 ResizeObserver JS 动态算。
- 入场：`translateY(12px)+scale(.985)+淡入`（--sd-ease-out 家族；reduce/no-preference 正向
  包裹；body.sd-motion-off 全熄既有规则承接）。
- 等价性论证（正文⑦）：#115「恒可见」悬浮卡恒锚视口底同样满足；#103 两列恒宽
  （.content-col 单源 900px）+ 滚动条贯穿全高（#app-shell 唯一滚动容器不变）天然保持。

## §2 #205 输入卡视觉语系（前置 #204）

- 卡面：`.input-shell` 有边框输入面 → **无边框（1px transparent 槽保盒尺寸稳定）+
  `--sd-card-surface`（--sd-user-tint 同族派生）+ `--sd-radius-card: 14px` + `--sd-card-shadow`**；
  :focus-within 描边透明 + 柔焦环（#187 阴影表述口径，环随 14px 卡面形态）。
- 工具条入卡：`#input-bottom` 独立行退役锄（DOM 删除 + 全仓 grep 零命中）——控件迁
  `.input-shell` 内 textarea 下方 `.input-toolbar`（左控件 + 右动作 `.input-toolbar-actions`
  margin-inline-start:auto）；控件胶囊全圆角 999px / 22–24px 高 / compact 字号 / 6px 间距；
  窄面板 nowrap + 模型名 ellipsis。
- 顶帽连体：queue-row/draft-row（composerQueueDraft 域）→ `.composer-cap`（同表面 + 上半圆角
  10px + 负 margin 焊接卡顶 + `min(150px, 25vh)` 上限内滚 + 双行同隐时整帽 hidden）。
- 卡顶拖拽命中条：6px + hover 抓手显形（#117/#118 语义保持——JS 拖拽逻辑零触碰）。

## §3 #206 发送钮盘形态

- idle：24px（--sd-ctl-h-sm 派生档零漂移）单色反转盘（fg 底/bg 图标 12px；图标 12px =
  #77 既有手术覆写保持）；disabled 幽灵态（透明底 + muted 图标）；hover/pressed 单色阶梯
  （反转盘面 = fg↔bg color-mix 阶梯，#68 同档语义——demo 实测口径）。
- running：原位双态红盘（`--sd-error` 派生底 + 白色停止图标 + title/aria 联动——#77 机制
  零触碰）；**位置零移动**（形变不入布局——running 规则面零 width/height/margin/padding/
  position/inset/transform 声明，规则面断言 + 四态 DOM 结构恒等）。
- 白点呼吸灯：红盘静止（零缩放零辉光）；盘内停止图标 `opacity 1↔0.4`、
  `var(--sd-motion-breathe-cycle)` 1.6s ease-in-out 无限（#157 no-preference 正向包裹；
  body.sd-motion-off 承接）。
- 退役面：btn-stop-pulse 旧全钮呼吸键名退役（换 btn-send-dot-breathe 图标层键名）；
  --stop-gutter/浮动停止钮零残留（#77 已锄，本批负断言兜底）。

## §4 测试面（红先义务）

- 新例：`test/unit/composer-float-batchP11.test.ts`（#204 布局断言 + 让位 + reduce + 跳底 +
  #117 兼容）/ `composer-card-batchP11.test.ts`（#205 视觉 + DOM 序 + 退役锄 + 窄面板 + 顶帽）/
  `send-disc-batchP11.test.ts`（#206 盘几何/双态/四态恒等/呼吸/Enter 排队回归）。
- 改锚家族：input-area（sticky 断言→absolute 锚 + input-bottom 家族断言→toolbar 口径）、
  send-rearrange / usage-row-rich / usage-detail-card / send-mode-combobox / file-menu /
  run-elapsed-batchP6 / webview-batchA-behavior / merge-send-stop（呼吸键名）/ new-session-pending-slot
  （槽位父域口径）/ webview-split-guard（行数重锚）/ design-tokens（新 token 入册）。
- P-10 变异 ≥3 向：①absolute 回退 sticky（布局断言红）②ResizeObserver 让位摘除（padding
  断言红）③工具条回迁独立行（DOM 序断言红）——/tmp 备份→变异→跑→sha256 还原核证。

## §5 自测门禁

typecheck 0 / npm run build（styles.css 重生成）/ verify:unit（基线 119 文件 1631 例 + 新例）/
verify:integration（48 例；已知预存 flake 签名四判据定性留痕）。

## §6 执行追记（滚动）

- （开工）§0 骨架落盘；三张 Issue 正文 REST 亲取完毕；写域/禁域核对完毕。

## §6 执行追记（滚动）——交付态

- （开工）§0 骨架落盘；三张 Issue 正文 REST 亲取；写域/禁域核对完毕。
- （#204）红先：composer-float-batchP11.test.ts 14 断言先行跑红（11×FAIL 留痕）→ 实现：
  tokens 六新 token（--sd-chat-max/--sd-radius-card/--sd-card-surface/--sd-card-shadow/
  --sd-motion-card-settle/--sd-error-on）+ composer.css #input-area absolute 锚定改版/
  入场/进度行/跳底钮/让位过渡 + messages.css .content-col 单源化（960→900）+
  composerLayout.ts 新模块（让位单源 syncComposerClearance/跳底钮/进度行/入场/搁置钮
  迁入 + #127/#165 反馈槽位域体迁入）→ 14/14 绿。
- （#205）红先：顶帽四断言跑红（cap 未实现）→ composerQueueDraft.ts 顶帽域（.composer-cap
  包裹 queue/draft + syncComposerCapHidden 单源）+ composerInteractions.css 顶帽规则 +
  工具条手术（.composer-toolbar 类名避撞 #48 退役哨兵锚 .input-toolbar）→ 14/14 绿。
- （#206）send-disc-batchP11.test.ts 15 断言（红态 = #186 旧口径家族全域红——61 断言
  跨 23 文件即实现前红面留痕）→ 盘形态/白点呼吸灯/退役锄 → 15/15 绿。
- （改锚）23 既有测试文件 61 断言随翻案重锚（input-area/send-rearrange/merge-send-stop/
  input-face-state/control-shape-unify/visual-×4/layout-chain-guard/motion-batchM4/
  webview-batchA/usage 族/send-mode-combobox/file-menu/design-tokens/popover-family/
  run-elapsed/header-status/webview-split-guard）——split-guard 重锚：main.ts 2986→2927
  （净减 59 ✓ 净增量 ≤0）、composerQueueDraft 370→386、styles 4093→4346、四模块行数重锚。
- （P-10 变异三向，/tmp 备份→变异→跑→sha256 还原核证「成功」）：①absolute 回退 sticky →
  布局断言红（1 fail）；②boot 让位直调摘除 → padding 动态断言红（1 fail）；③工具条回迁
  卡外独立行 → DOM 序断言红（1 fail）——还原后三测试文件 43/43 复绿。
- （门禁）tsc --noEmit 0 错误 / npm run build（styles.css 重生成 4346 行）/ verify:unit
  122 文件 1674 例全绿（基线 119 文件 1631 例 + 新 3 文件 43 例）/ verify:integration 48
  例全绿（已知预存 flake 本轮未触发——四判据定性：集成族本轮零 flake 签名，留痕如实）。
- （定夺留痕）①进度行内容定夺：动词短语「正在回复…」+ 目标胶囊 = 当前模型名（无独立
  goal 数据源——最近似语义映射，不杜撰）；②入场时机 = 装载即升起（非每 session_reset
  重放——Demo 同构）；③跳底钮投影入 --sd-shadow 弹层家族（计数 6→7 重锚）；④抓手药丸
  宽 --sd-ctl-h-sm（24px 档——28px 密度哨兵合规化）；⑤顶帽上半圆角 10px = 值档复用
  --sd-radius-code（同值零新增 token）；⑥#input-bottom 退役锄口径 = DOM 零存在 + webview
  可执行源零命中（宿主模板字面因 src/ 本批禁改由装载期手术中和——「全仓 grep 零命中」
  字面不可达，留痕本节）；⑦工具条 spacer 退役（margin-inline-start:auto 承接分位）。
- （残差如实）scrollbar-gutter 半沟槽 7.5px 视口居中错位（经典滚动条环境——overlay 滚动
  条零错位；#207 滚动条泳道收口面，非本批阻断）；进度行目标胶囊随 setRunState 单点重聚
  （model_info 后达运行首帧才显示模型名——弱时效面，非阻断）。
