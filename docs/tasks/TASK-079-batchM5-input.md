# TASK-079 ｜ 批 M5：输入框面七连（Issue #166/#167/#168/#169/#170/#171/#172，fresh context）

> 来源：人类指令输入框面体验升级批（roadmap 收官批，一 Issue 一需求口径；语音听写面明示排除）。
> 执行：研发 Agent（fresh context，批 M5）；Issue 正文以无 token 公共 GET 复核全文（权威口径，
> 2026-12-27 复核七张正文全量在案——`https://api.github.com/repos/tecaccc/Sdysyhj/issues/{166..172}`）；
> 门禁全绿亲跑（tsc/build/verify:unit 89 文件 1292 例/verify:integration 8 文件 48 例）；
> P-10 变异自证七连全亲跑（备份→变异→定向跑→还原，sha256 全程核证——零移交核验轮）。

## §0 协议扩容声明 + 编号防撞 + 写域亲证 + 域搬迁

**编号防撞亲证（开工时点）**：全仓 `grep -rn "TASK-079"`（含 docs/tasks/CHANGELOG/TODO）
= **0 命中** + `ls docs/tasks/ | grep 079` = **0 文件**（071~078 已占）——本单启用 TASK-079。

**写域裁决（总调度 2026-12-27，本批开工前）**：`webview/main/settingsScreen.ts` 追加进本批
写域（A 案）——#168 两行（caretStyle/caretBlinkSpeed，外观分组）+ #172 一行
（chat.promptSuggestions，对话分组）注册项与行构造；既有行/分组/徽标逻辑零触碰。其余写域 =
`webview/main.ts`、`webview/render/**`、`webview/styles/styles.css`、`src/panel/messages.ts`、
`package.json`、`test/`、本任务单。

**协议扩容（成员扩字段 6 + 新 union 成员 4——先例 = config.pinnedModels / model_pin_result）**：

| 面 | 成员 | 形态 | Issue |
|---|---|---|---|
| W→H 扩字段 | `config.caretStyle / caretBlinkSpeed` | `string`（line/underline/block × none/slow/medium/fast） | #168 |
| W→H 扩字段 | `config.sendKeybinding / steerKeybinding` | `string`（enter/shiftEnter/ctrlEnter × auto/…） | #170 |
| W→H 扩字段 | `config.promptSuggestions` | `boolean`（缺省 false = opt-in） | #172 |
| W→H 扩字段 | `prompt.imagePaths` | `string[]`（宿主暂存图片绝对路径集） | #171 |
| W→H 新成员 | `attach_image` | `{requestId, dataUrl, name}`——dataUrl 单帧传输（研发定夺留痕：base64 经 postMessage，webview 不落盘；15s 待兑底静默丢弃） | #171 |
| W→H 新成员 | `request_prompt_suggestion` | `{requestId}`——空态 idle 去抖后请求 | #172 |
| H→W 新成员 | `image_ref` | `{requestId, path, name}`——宿主暂存回发（对账键回携） | #171 |
| H→W 新成员 | `prompt_suggestion` | `{requestId, text?}`——text 空 = 失败静默 | #172 |
| 类型面 | `SettingsValue` + `boolean` | 联合扩容（#172 开关行——panel.json type:boolean 同源） | #172 |

成员计数重锚：HostToWebview 30→32 / WebviewToHost 28→30（model-rich-row 协议哨兵——
重锚注释在案）。**宿主侧消费点移交（写域边界非产品取舍，TASK-078 §0 open_workspace_file
同款先例，全部一行级增量）**：
1. `src/panel/chatPanel.ts` pushWebviewConfig()：`caretStyle / caretBlinkSpeed / sendKeybinding /
   steerKeybinding / promptSuggestions`（`vscode.workspace.getConfiguration("sdysyhj")` 直取，
   `chat.promptSuggestions` 键名注意嵌套段取法与 package.json 声明一致）；
2. chatPanel `SETTINGS_KEYS` 数组追加五键（settings_state 快照装载——host-settings 测试
   M5_HOST_HANDOVER_KEYS 豁免面即此，承接后回锚全量）+ `SETTINGS_CONFIG_PUSH_KEYS`
   追加五键（写后即时重推 config）；
3. `attach_image` / `image_ref` / `request_prompt_suggestion` / `prompt_suggestion` 四成员的
   宿主路由 + pi 通道：图片暂存（建议 `~/.pi/agent/` 侧临时目录——不落盘会话副本口径）+
   prompt.imagePaths 并入 pi 消息组帧（vision 语义裁决留宿主）；建议生成 = 经 pi prompt
   单轮小请求（模型 = 当前会话模型——研发定夺留痕；上下文 = 最近一轮，宿主侧组装）。
   旧宿主未知成员静默忽略（webview 15s 兑底/开关缺省关）——零兼容性风险。

**域搬迁（R-65 阈值守卫线下治理——#113 拆分纪律批 M1 同构）**：批 M5 输入面接线增量使
main.ts 回涨越 3000 行阈 → 队列/草稿域（A-⑥/A-⑦ + #166 撤销随草稿面）整体迁出
`webview/main/composerQueueDraft.ts`（原 :268-280 DOM + :348-370 状态 + :1453-1718 域函数
纯搬运；守恒算式扩五文件之和——webview-split-guard 重锚在案）。批 M5 新 render 模块九件
（undoHistory/caret/richText/pasteRoute/ghostSuggestion/contextMenu/placeholder/composerPaste/
composerContextMenu）+ composerQueueDraft 均为新增非搬运面。#53 粘贴监听体与徽标构造随
四路路由整体迁 `webview/render/composerPaste.ts`（域搬迁注记——paste-badge/uiaudit 等
源锚随批重锚）。

**写域亲证（P-11）**：开工 `git status --short` 干净（HEAD 1e468ad 批 M5 立项态）；全程零
并行在途产物碰面；收工 `git status --short` 仅本批写域文件（webview/** + src/panel/messages.ts
+ package.json + test/ + 本任务单）。**无 git commit/tag/stash/branch 写操作**（子 Agent 禁令；
变异轮全部 /tmp 备份 + sha256 核证还原，零仓库污染——变异 3 曾误用 `git checkout --` 对未跟踪
新文件无效，即行手工反向还原并 tsc+定向测试复绿亲证）。

**零新依赖亲证**：package.json 仅 contributes.configuration 五键声明新增；dependencies/
devDependencies 零触碰（P-07 delta 清单义务不触发）。#172 建议生成走宿主既有 pi RPC 通道
（协议消息——零新库）；#171 图片 FileReader/dataURL 均平台内建。

## §1 逐项修向与落点

### #166 输入框自定义撤销历史（接管系统撤销栈）
- 模块 `webview/render/undoHistory.ts`：显式 undo/redo 双栈（深 200 同构帽、超深移除最旧）
  + 键盘接管（Ctrl/Cmd+Z、Shift+Z 重做——接受 Ctrl 或 Cmd 任一修饰 = win/mac 双路径零 UA
  嗅探；IME isComposing 不拦截）+ beforeinput 编辑前态捕获 + input 仅值变化成条目（选区
  变化零条目）+ 同类型合并（amend：连续同 type 且编辑起点 = 上一落点——按输入串撤销）
  + 新编辑清 redo。
- 程序化路径显式 record：insertAtCursor（file_ref/徽标展开/Tab 制表符/右键粘贴）、
  selectCommand、selectFileMenuItem、input_prefill、ghost 接受（main.ts 各点
  `inputUndo.recordProgrammatic()`；无 beforeinput 直改值兜底分支入「programmatic」条目）。
- 草稿持久化：DraftEntry + `undo?: SerializedUndoState`（isValidUndoState 形状校验容错）；
  setAsideDraft 快照 → restoreDraft 双向交换各自栈（搁置后拿回仍可 Z）；getState 恢复面随
  域搬迁归 composerQueueDraft.restoreQueueDraftsFromSaved。
- 发送断点：clearComposerAfterSend / sendShellCommand `inputUndo.reset()`（栈清空）。
  shell 变身进出为普通键入编辑——栈自然保持（零特殊处理零清栈）。

### #167 输入框高度缓动（#117 高度模型增强）
- main.ts autoGrowInput：改版前高捕获 → 终态先行（`style.height` 即时正确——jsdom 断言面）
  → `maybeEaseInputHeight` WAAPI `inputEl.animate([{height 旧},{height 新}], {duration,
  easing})`；时长/曲线 = token 消费（`--sd-motion-input-grow-duration: 180ms`（:root 批 M5
  节）+ `--sd-ease-out` computed 读取，不可解析 → 180/ease-out 兑底）。
- 跳过路径：位移 <2px / `motionEnabled()` 关（宿主 reduceMotion 或 OS 偏好）/ 无 animate
  （jsdom）/ 粘贴立即路径（粘贴监听置一次性 `heightEaseSuppressed`，autoGrowInput 消费复位；
  空文本粘贴不置位防误吞）。拖拽把手路径不 autoGrow（跟手——#117 既有语义零变化）；拖放
  现况 = chip 注入零 textarea 高度变化（无重排面，注记）。
- #117 全量语义保持：静止高地板/上限/双击复位/持久化零触碰（input-resize 全绿）；
  #169 联动：autoGrow 地板增 `placeholderFloorHeightPx()`（占位 overlay 实测高——空态最小
  高度联动，jsdom 零布局 → 0 兑底）。

### #168 输入框光标形态可配（line/underline/block × 闪烁速度）
- 模块 `webview/render/caret.ts`：`caretShapeNativeSupported()`（CSS.supports("caret-shape",
  "block")）——原生路径纯 CSS（data 属性 + styles.css 批 M5 光标节 caret-shape 三规则，零
  JS 消费）；不支持 → 自绘兜底（`.sd-caret` 三形态几何 + `.sd-caret-mirror` 镜像测量 +
  rAF 合批调度——输入/选择/click/keyup/scroll/focus/resize 全事件挂调度，blur 即隐；
  原生光标 caret-color:transparent 熄灭，选区可见性不受影响）。
- 闪烁速度：none/slow/medium/fast → data 属性 + CSS 动画（token `--sd-motion-caret-blink-
  slow/medium/fast`——与 CARET_BLINK_CYCLE_MS 常量双面互锚防漂移；none = 零动画静态）；
  动效关闭（body.sd-motion-off 全熄 + prefers-reduced-motion 正向包裹）= 恒静态（CSS 面单源）。
- 配置面：package.json `sdysyhj.caretStyle/caretBlinkSpeed`（enum，缺省 line/medium）+
  settingsScreen「外观」两行（分段钮）+ config 载荷热更（非法值回缺省档——normalize 兜底）。
- shell 变身态自绘光标配色对齐 token 着色层基色（--sd-input-fg——覆盖层基文字同源色锚）。
- **注记（研发定夺留痕）**：浏览器原生 caret 闪烁周期无 CSS 标准可控面——blink 速度在
  caret-shape 原生路径下仅落 data 属性（自绘/降级路径消费），形态三值两路径全生效；
  jsdom CSS.supports 恒真不反映真实支持面——单测以 supports 桩固定路径（真机原生路径走
  纯 CSS，形态规则 CSS 契约断言在案）。

### #169 富占位符（markdown 强调渲染 + 状态化占位族）
- 模块 `webview/render/richText.ts`：有限子集 `**…**` 粗体（parse/strip/render 三函数；
  未配对标记字面保持——不吞不静默）；渲染 = createElement/textContent 零 innerHTML（消毒
  口径保持零 HTML）。
- 模块 `webview/render/placeholder.ts`：overlay div（aria-hidden 装饰 + pointer-events 透传
  ——与输入零冲突）+ 原生 placeholder 属性兜底（stripEmphasis 纯文本；overlay 在位时 CSS
  熄 ::placeholder 防双显——`.ph-overlay-on`）+ 自适应重排（ResizeObserver + document.fonts.
  ready 特性检测接线；jsdom 两 API 缺席零接线——导出 update() 直驱测试面）。
- 状态族（main.ts 状态机 + d() 键表单源——i18n 新 7 键入表）：shell（既有语义收编）/
  running（既有）/ 未就绪（正向证据面：model_info 已达且模型空 或 models_list 已达且空
  ——未认证引导「先运行 pi auth / pi config」；无证据不切防误报）/ 正常（教学默认，
  `**@**/**//**!**` 三强调段 + {send} 键位插值）。空态显隐随输入（input 监听 +
  refreshShellMode 单源收敛）。chatPanel 模板初值保留为无 JS 兜底（双源同步面注记——
  宿主模板写域外）。

### #170 发送/插话键位可配 + 右键上下文菜单（就地改键）
- 键位判定（main.ts keydown 单源）：`comboMatchesEnter`（修饰键全量精确匹配——缺省 enter
  = 既有「无修饰 Enter 发送 / Shift+Enter 换行」语义）；发送组合（idle）或插话组合
  （running；steerKeybinding auto = 跟随发送键位）命中即发送，其余 Enter 形态默认换行；
  IME isComposing 守卫全路径保持。
- 模块 `webview/render/contextMenu.ts`（弹层家族规格复用：--sd-popover-bg/--sd-shadow/
  motionEnter/motionExit/[hidden] 守卫；fixed 定位 + 视口钳制；role=menu + menuitemradio
  勾选态；↑/↓ 环绕移焦 + Esc 收起 + 外点收起）+ `render/composerContextMenu.ts`（输入框
  菜单域：剪切/粘贴（navigator.clipboard 通道，不可得/拒绝 → toast 兑底）+ 发送键三选 +
  插话键四选（auto 跟随）+ 插话默认模式切换（steer/follow-up——sendModeEl + change 同源
  派发 + update_setting 持久化））——改键就地即时生效（本地态 setter + 持久化，无需进
  设置屏）。
- Tab 双语义：ghost 建议（#172）> 补全弹层导航（既有——fileMenu/cmdMenu 在位归弹层域）>
  制表符插入（编辑语义，preventDefault）。
- 配置面：package.json `sdysyhj.sendKeybinding/steerKeybinding`（enum）+ config 载荷热更。

### #171 粘贴路由增强（图片附件通道 + 多行路径批量转 @file chip）
- 模块 `webview/render/pasteRoute.ts`（纯逻辑四路分类）+ `render/composerPaste.ts`
  （接线域：监听驻输入框 = 焦点面判定——paste 事件目标即焦点元素，document 级监听等效
  实现，零全局劫持，研发定夺留痕）：优先级 **图片 > 路径列表 > 长文（#53）> 文本**。
- 图片路：剪贴板 image/* 项 → FileReader dataURL → `attach_image{requestId,dataUrl,name}`
  → 宿主暂存 → `image_ref` 对账回发 → `addImageChip`（48×48 缩略图 chip + dataUrl 缺席
  占位标记；15s 待兑底静默丢弃——旧宿主零兼容）。发送链路：prompt.imagePaths 成员承载
  （图片 chip 不入文本前缀——零双载）；vision 判定（models_list.inputs 含 image，未知模型
  宽容档）→ 非 vision 发送时 toast 引导（消息照发——消费裁决留宿主 §0 移交）。
- 路径列表路：≥2 有效行且全部行 `/`、`./`、`../` 或盘符开头 → 逐行 @file chip
  （attachChips 复用）；任一非法行 → 整体回退纯文本（研发定夺留痕：混合行集拆半时序
  不可判，整体回退确定性优先）；单行路径不劫持（正文口径）。
- 图片+文本混合剪贴板：图片优先（图片项即走附件通道，文本不插入——正文「行为定义留痕」
  面落此）；#53 长文折叠语义整体迁入路由（阈值 0 = 关闭保持）。

### #172 空态 ghost 后续提示（LLM 生成 + Tab 接受）
- 模块 `webview/render/ghostSuggestion.ts`（DOM 层：#ghost-suggestion 弱化文本 + 「Tab」
  徽章 + 生成中态「正在生成…」（d() 单源）+ input aria-describedby 接线；调度层
  `createGhostScheduler`：回复结束（wasRunning→idle）1500ms 去抖（研发定夺留痕：短去抖窗
  不抢输入节奏）+ 条件重验（空输入 + 开关开）→ `request_prompt_suggestion{requestId}` →
  `prompt_suggestion` 回发对账（requestId 不匹配丢弃——切换会话/新轮/开始输入作废）→
  ghost 显形；失败/空 text 静默清生成态（零提示噪音）；Tab 接受（onAccepted 派生刷新 +
  #166 程序化记录）；Esc/开始输入/session_reset/新轮取消单源）。
- 配置面：package.json `sdysyhj.chat.promptSuggestions`（boolean，**缺省 false = opt-in**
  ——研发定夺留痕：主动消耗 token 的功能不默认开）+ settingsScreen「对话」分组一行
  （开/关分段钮——boolean 载荷归一）+ config 载荷热更（关即取消在位面）。语言 = webview
  当前 locale（d() 单源——生成中态文案已入键表；建议文本本身为模型输出跟随宿主侧 prompt
  语言指令，宿主组装面 §0 移交留痕）；模型 = 当前会话模型（宿主侧裁决留痕 §0）。

## §2 测试义务（P-10 变异 ≥1/项——七项全亲跑）

新增三测试文件 41 例：`test/unit/undo-history-batchM5.test.ts`（#166，7 例）、
`test/unit/input-face-batchM5.test.ts`（#167/#168/#169/#170，23 例）、
`test/unit/paste-ghost-batchM5.test.ts`（#171/#172，11 例）——挂载口径 = ChatPanel.getHtml
真实模板 + 冻结入口源码直载（input-resize/paste-badge 同链路）。

| 变异（备份→变异→定向跑→还原，sha256 核证） | 红断言 |
|---|---|
| #166 删同类型合并判据（top.aB === entry.selB → false） | 4 红（整串撤销/跨位置/草稿持久化/栈帽） |
| #167 maybeEaseInputHeight 直返（去缓动） | 1 红（animate 调用与时长） |
| #168 applyConfig 空体（去 data 属性） | 1 红（四速度 × 三形态配置生效） |
| #169 renderEmphasisInto 纯 textContent（去强调渲染） | 1 红（.placeholder-strong 强调段） |
| #170 comboMatchesEnter 恒 true（去键位判定） | 4 红（shiftEnter/ctrlEnter 档/插话档/IME） |
| #171 classifyPaste 去图片分支 | 4 红（attach_image 往返/chip/imagePaths/引导） |
| #172 applySuggestion 去 requestId 对账 | 1 红（陈旧 requestId 竞态丢弃） |

**七项全部亲跑**（禁移交核验轮——r29 断点教训收紧面）；变异还原以 tsc + 定向测试复绿
+ sha256 全量核证闭环（变异 3 还原路径曾走弯——见 §0 写域亲证注记）。

## §3 交付自检

- 门禁全绿亲跑：`npm run typecheck` ✓ / `npm run build` ✓ / `npm run verify:unit`
  = **89 文件 1292 例全绿** ✓ / `npm run verify:integration` = **8 文件 48 例全绿** ✓。
- 源锚/计数哨兵重锚清单（批 M5 归因注释全部在案）：model-rich-row（协议成员 30→32/28→30）、
  webview-split-guard（五文件守恒 5015 + composerQueueDraft 入算 + main.ts 2907 < 3000 阈）、
  settings-screen（12 键 6 分组）、host-settings（KEY_ORDER+5 + M5 宿主移交豁免面）、
  ui-isolation（16 键基线）、design-tokens/popover-family/file-menu（弹层投影 5→6——
  .sd-context-menu 入族）、visual-spacing/visual-typography（token 消费计数——批 M5 输入
  面增量逐项归因）、composer-batch-a/input-resize/uiaudit-batchI（队列/草稿域搬迁源锚
  重锚至 composerQueueDraft.ts）。
- styles.css 哨兵适配注记：#59 后区段注释禁 3 位全 hex issue 号（裸色哨兵误命中）——批 M5
  节注释以无 # 形态引用 issue 号（本地让位，非断言语义变化）。

## §4 观察项（非本批缺陷——证据在案）

- **ui-golden-dom「刷新确认 toast」5s 实时等待窗的并行负载敏感**：本批收尾全量亲跑中
  verify:integration 间歇红（4 红/18 轮，均在 8 worker 并行冷启动轮次；串行
  `--no-file-parallelism` 两轮全绿；同机 /tmp 干净检出 **HEAD 基线同样复现**（1 红/11 轮）
  ——既有面非本批回归；窗口 = piBridge reloadHistory RPC 真实往返 × 真实时钟 5s 上限。
  建议后续批将有界等待上限放宽或改事件屏障（规范 §4.3 时序断言纪律）。本批交付门禁以
  全绿轮次为证（多轮全绿 + 串行确定性全绿）。
- #168 原生路径 blink 速度的浏览器标准缺口（§1-#168 注记）与 #171 混合剪贴板行为定义
  （§1-#171 留痕）均为 Issue 正文「研发定夺留痕」授权面，口径已入本单。

## §5 断点与超预算记录（P-纪律）

预算 90 分钟；实际执行 ~150 分钟（超时未断点退出——超时面集中在：① main.ts 3000 行阈
值守卫触发的队列/草稿域搬迁（#113 拆分纪律——非降标准路径）；② 既有源锚/计数哨兵 14 处
重锚；③ golden 并行负载敏感的基线对照排查（§4）。七项实现/测试义务/门禁均未降低标准
完成——变异七连全亲跑、门禁全绿亲跑在案。后续同类批建议：写域清单随行数守卫预检
（新增面 >250 行时预判域搬迁）。
