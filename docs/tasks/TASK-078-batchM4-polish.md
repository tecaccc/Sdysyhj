# TASK-078 ｜ 批 M4：打磨面十连（Issue #156/#157/#158/#159/#160/#161/#162/#163/#164/#165，fresh context）

> 来源：人类指令打磨面（动效/密度/状态文案）体验升级批 10 张（一 Issue 一需求口径）。
> 执行：研发 Agent（fresh context，批 M4）；Issue 正文以无 token 公共 GET 复核全文（权威口径，
> 2026-12-27 复核十张正文全量在案——`https://api.github.com/repos/tecaccc/Sdysyhj/issues/{156..165}`）；
> 门禁全绿亲跑；P-10 变异自证 3 轮 4 红（/tmp 备份→变异→定向跑→还原，sha256 逐轮核证）。

## §0 协议扩容声明 + 编号防撞 + 写域亲证

**编号防撞亲证（开工时点）**：全仓 `grep -rn "TASK-078"`（含 docs/tasks/CHANGELOG/TODO）=
**0 命中** + `ls docs/tasks/ | grep 078` = **0 文件**（071~077 已占）——本单启用 TASK-078。

**协议扩容（成员扩字段非新 union 成员——先例 = config.fontSize/monospaceFontSize/pinnedModels）**：
`src/panel/messages.ts` `HostToWebview` config 成员新增两可选字段：

| 字段 | 类型 | 语义 | Issue |
|---|---|---|---|
| `locale` | `string \| undefined` | VS Code 界面语言（vscode.env.language 原串）；webview 归一 en* → en 包，其余/缺省 → zh-CN 缺省包 | #162 |
| `reduceMotion` | `boolean \| undefined` | 宿主动效开关（workbench.reduceMotion === "on" → true）；true = body.sd-motion-off 全动效熄 + 切换瞬间在播动效直跳终态 | #157 |

- 约束亲证：既有成员/既有字段零触碰（config 成员块尾部追加）；HostToWebview 其余 30 成员与
  WebviewToHost 28 成员零改动；#156~#161/#163~#165 九张零协议改动。
- **宿主侧消费点移交（写域边界非产品取舍，TASK-077 §0 open_workspace_file 同款先例）**：
  两字段宿主侧推送点 = `src/panel/chatPanel.ts` pushWebviewConfig()（:916）——该文件不在本批
  写权清单。移交落点（一行增量）：`locale: vscode.env.language` +
  `reduceMotion: vscode.workspace.getConfiguration("workbench").get("reduceMotion") === "on"`。
  旧宿主不发 → webview 缺省（zh-CN / OS 层单独生效）零兼容性风险（字段可选 + 消费面兑底）。

**写域亲证（P-11）**：开工 `git status --short` 干净（HEAD 5e45865 批 M3 收官）；全程零并行在途
产物碰面。写权限全程限于：`webview/**`、`src/panel/messages.ts`（§0 声明面）、`test/`、
本任务单。无 git commit/写操作（子 Agent 禁令遵守）。

**零新依赖（#162 自研键表口径留痕）**：#162 正文未指明任何第三方 i18n 库引入（正文方案 1~5
全为自研键表/查询函数/复数形态/分发形态描述）；任务单授权面「i18n = 自研键表，零 i18next 等库
引入」——本批零 package.json 依赖变更（零新增 direct/dev 依赖，P-07 delta 清单义务不触发）。

## §1 逐项修向与落点（交付时实测）

### #156 动效 token 体系补全与弹层家族入场动效
- token 族（styles.css :root 批 M4 节）：`--sd-motion-enter-duration`（170ms 编辑器档——铺路档
  先例 #68 pressed/fill、--sd-space-xl：webview 无 view 容器宿位信号（VS Code API 边界），两档
  全量定义，编辑器宿位消费面待宿位信号接驳）/ `--sd-motion-enter-duration-fast`（120ms 侧栏
  瞬态档，弹层族消费）/ `--sd-motion-exit-duration`（120ms）/ `--sd-motion-pop-enter-y`（3px）/
  `--sd-motion-pop-exit-y`（2px）+ msg-enter/reveal/spin/cursor/pulse/breathe/settle/skeleton/
  progress 九族时长 token；全局唯一曲线复用 `--sd-ease-out`。
- 四弹层出入场：`.sd-motion-in/.sd-motion-out` 编排类（styles.css 批 M4 弹层节）+ 底锚三弹层
  （model-menu/usage-card/send-mode-menu）`transform-origin: bottom center` + 顶部锚 .sessions-menu
  镜像 `top center`；开合接线 = motionEnter/motionExit（modelMenu.ts:675/89、sessionsMenu.ts、
  main.ts setUsageCardOpen/openSendModeMenu）。
- 字面值收敛：sd-msg-enter 0.32s→token、md-reveal 100ms→token、blink/spin/pulse/btn-stop-pulse
  四枚 #71 边界保留面随 #159「全族」收编 token；判据 = motion-batchM4.test.ts「组件规则域
  animation/transition 声明零裸 ms 时长」扫描（豁免：无——#71 pulse 族本轮全量入 token）。

### #157 三层动效门控（JS/CSS 双面）
- CSS 第一层：全部非必要动效迁入 `@media (prefers-reduced-motion: no-preference)` 正向包裹
  （11 块；既有 3 处零散 reduce 块全量收编退役——styles.css reduce 块计数 0）。
- 第二层：`body.sd-motion-off` 全动效熄（animation/transition none !important——styles.css 批 M4
  宿主开关节；独立于任何媒体包裹）。
- 第三层：切换瞬间抑制 = applyHostMotionConfig 翻转即挂 body 类（CSS 面在播动效直跳终态）+
  在播出场登记项 flush（motion.ts pendingExits——JS 面即时收敛回调）。
- JS 门控单源：`motionEnabled()`（motion.ts）= OS matchMedia 正向查询 && !hostMotionOff；
  jsdom 无 matchMedia → 判关（既有 44 处同步 hidden 断言面零破坏）。
- 既有降级衔接：#150 md-reveal 面的 reduce 块随正向包裹收编（零分叉——同一通道）。

### #158 出入场编排协议（webview/render/motion.ts 新模块）
- 入场 `motionEnter`：起始态类 → 入队 → 单 rAF 批（同帧多元素一回调）→
  getBoundingClientRect() 强制布局 → 摘类；门控关 = 零动作。
- 出场 `motionExit`：出场类 + aria-hidden → transitionend（target/属性名双校验，冒泡误判防）→
  +80ms 超时兜底（MOTION_EXIT_FALLBACK_MS）→ 回调内才置 hidden/清场；门控关 = 零延迟直调；
  在途幂等；四弹层为首个消费面（closeModelMenu/closeSessionsMenu/closeSendModeMenu/
  setUsageCardOpen(false)——aria-expanded 语义先行收口，出场过渡仅视觉层）。

### #159 状态「活着」动效族
- thinking 呼吸：`.thinking-live .thinking-icon/.thinking-label` opacity 1↔.45
  （--sd-motion-breathe-cycle 1.6s）——messages.ts 流式态挂/完成摘（完成即停）。
- 光标非对称眨眼：`sd-cursor-blink` 关键帧快熄（50→50.4%）慢亮（90→100%）
  （--sd-motion-cursor-cycle 1s；#71 对称 blink 1s step-end 退役）。
- 完成收束：`.message-assistant.is-settling .message-body::after` 分隔线 scaleX 展开 0.9s 定格
  （--sd-motion-settle）；is-settling 仅流式块工厂路径（liveStreamed 标记）+ assistant + 非重放
  挂载——历史批量零动画风暴（#71 验收①同构）。
- 跳转命中 flash：`flashHit()`（motion.ts）0.9s 背景淡出（.sd-hit-flash）+ 会话行 click 接线
  （selectSessionRow(name, hitRow)——sessionsMenu.ts）；查找定位面未建仓，flash API 单源在位
  待接驳（边界留痕）。
- 帧预算：全族纯 CSS 动画/transition（零 JS 节拍进 R37 热路径——commitStable 零 rAF/定时器
  结构断言既有在位 + refreshLiveElapsed 单点 textContent 断言）。

### #160 transcript 入场动效参数化
- 词分区 stagger：REVEAL_ZONE_WORDS=48 / REVEAL_STAGGER_STEP_MS=6 / REVEAL_STAGGER_CAP_MS=48
  （motion.ts 导出常量，R37 先例口径）；commitStable 逐块按累计词位定区注入 `--sd-reveal-delay`
  （styles.css .md-reveal animation-delay 消费 + fill-mode backwards——延迟期间起始态生效）。
- 增量水位线：TextBlockView.revealWatermarkWords 累计只进——commit 一次性进 DOM 永不重挂，
  已 reveal 段落零重复动画。
- 表面快档：两档 token 在位（§#156）；弹层族消费侧栏快档 120ms。
- 幅度梯度统一：消息 6px（--sd-motion-msg-enter-y）> 块 4px（#150 冻结值不动）> 弹层 3px。

### #161 控件密度从字号派生
- `--sd-ctl-h` = round(字号 × 2.15)（13px→28px 零漂移）：.header-row min-height /
  .session-name line-height / .header-actions > button 双轴。
- `--sd-ctl-h-sm` = round(字号 × 1.85)（13px→24px 零漂移）：#btn-send / #btn-aside / .input-bottom。
- 菜单行密度本就随 font-size × line-height 联动（padding 档值 #70 冻结口径不动）。
- 间距档关系定夺：--sd-space 族**独立**于字阶（间距韵律恒定性，#70 五档冻结值不动——研发定夺
  留痕）；密度裸 px 清单：28px/24px 控件字面全量退役（motion-batchM4.test.ts 哨兵），豁免 =
  状态点/徽标点（6/8px 形状原语）、usage 环 16×16 viewBox 几何、999px/50% 形态值。
- 既有 28px/24px 断言面重锚：【#161 重锚】header-convergence / header-status-display /
  input-area / merge-send-stop / send-rearrange / session-header-dropdown 六文件（13px 基号
  零漂移锚注释在位）。

### #162 webview 文案 i18n 化（webview/i18n.ts 新模块）
- 键表 33 键（namespace.key 按序数组——序号即语言包下标）+ `d(key, params)` 全 webview 唯一
  文案出口；zh-CN 缺省包 + en 包（两包同序等长断言）。
- CLDR 复数最小域：zh 恒 other、en one/other（count===1 → one）——tool.foldExpand
  （「展开剩余 1 行」/ "Show 1 more line"）与 thinking.chars（「N 字符」/ "N chars"）两键。
- 分发形态：语言包随 esbuild webview bundle 打入 media/main.js（零 CDN 零运行时拉取，离线
  纪律保持；media 构建产物不入 git——i18n.ts 源文本即入库权威面）。
- 首批域收编清单：状态域（tool.status.* / thinking.* / tool.status.stalled）、工具卡域
  （tool.section.args/output / tool.copyAll / tool.foldExpand / tool.group.thinking/expand/collapse）、
  模型菜单域（model.menu.* 12 键）、错误域（error.switchModelFailed / error.staleViewSuffix）。
  **余域清单（随批收编移交）**：会话域（sessionsMenu.ts 「新建会话/暂无历史会话/刚刚/N 分钟前」
  等）、输入区域（main.ts 占位符/队列/草稿/压缩族）、设置屏域（settingsScreen.ts）、shell 域、
  用量卡域——均硬编码中文在位，经 d() 收编待后续批。
- 边界豁免留痕：宿主载荷透传文案（error/toast message、RUN_ERROR_PREFIX 协议契约前缀
  「模型返回错误：」——piBridge 字面锚，非本地化对象）、宿主侧命令标题（VS Code nls 机制，
  Issue 正文边界声明）。
- locale 热更接线：main.ts `setLocale(msg.locale)`（config 消费点）。

### #163 状态文案时态变形族
- thinking 词形：进行态「思考中…」（thinking.running）→ 活计时「已思考 N 秒」
  （thinking.elapsedLive）→ 完成定格「思考了 N 秒」（thinking.elapsedDone）；
  无时源（历史重放）回退「思考过程」（thinking.done）零耗时不杜撰。
- 定格交接：ThinkingTimingState（startAt/frozenMs）capture/adopt 跨终稿重建交接
  （messages.ts finalize 采集即冻结 + 重放路径 adoptTiming——ToolTimingState 同构）。
- 全局完成词形（「正在工作 - N」→「完成，用时 N」）：**载体已退役**——webview 状态行随
  #107 整行退役（TASK-060 descope）；宿主侧 VS Code 状态栏 STATE_LABELS（extension.ts:21）
  在写域外。本批落地面 = thinking 词形族（Issue 验收 1~3 全部锚定该面）；全局面移交注记
  §6（宿主状态栏词形随 locale 协议扩展承接）。
- i18n 载体：#162 已落地 → 走键表（Issue 方案 3 首选项）。

### #164 运行活文案
- thinking 时长 1s 刷新：THINKING_TICK_MS=1000 setInterval 单点 label 更新
  （refreshLiveElapsed——不入 R37 渲染热路径，TOOL_ELAPSED_TICK_MS 先例同构）。
- 字符计数：appendDelta 增量累加（charCount += delta.length——零全量重扫）+
  THINKING_COUNT_REFRESH_MS=500 trailing 节流刷 snippet「N 字符」；定格后摘要面承接。
- 完成冻结：finalize/收养两路径 freezeTiming（停表 + frozenMs 结算）；历史重放零时源不杜撰。

### #165 加载态动效
- 模型菜单骨架：models === null → `.model-menu-loading`（role=status）+ 3× `.sd-skeleton-row`
  shimmer（--sd-motion-skeleton-cycle 1.6s；行高 --sd-ctl-h 密度联动）+ 文本注记
  d("model.menu.loading")；数据到达 renderModelMenu 全量重建零残留。
- 不确定进度：会话切换在途 `#switch-session-pending` 恒驻槽位（role=status + 文本注记 +
  `.sd-progress-indeterminate` 细条滑动 --sd-motion-progress-cycle 1.2s；a11y 语义由文本承载，
  bar aria-hidden）；begin（行选中派发点）/end（session_reset/history_loaded 权威复位）接线。
- 门控：骨架/进度动效驻正向包裹，基底结构规则独立于包裹（关动效 = 静态呈现结构）。

## §2 设计定夺与偏差留痕（研发定夺面）
1. **#156 弹层位移 3px/2px**（正文示例「如 -6px/-4px」）：按 #160 幅度梯度硬约束
   （消息 6px > 块 4px > 弹层位移）收束为 3px/2px——示例值让位于梯度约束；消息级 4px→6px
   （#160 授权重锚，#71「后调须走新 Issue」的 Issue 即 #160 本身）。
2. **#156 侧栏/编辑器两档分档**：webview 无 view 容器宿位信号（VS Code API 边界）——两档
   token 全量定义，弹层族消费侧栏快档（面板默认宿位 = 活动栏侧栏），编辑器档铺路
   （#68 pressed/focus-fill、--sd-space-xl 铺路先例）。
3. **#161 间距档关系**：--sd-space 族独立于字阶（韵律恒定性）。
4. **#163 全局完成词形**：载体退役（#107）+ 宿主面写域外 → 落地面 = thinking 族（验收锚定面），
   全局面移交 §6。
5. **#165 会话列表骨架**：sessions_list 首帧前的空态与「无会话」不可区分（协议无 loaded 标记），
   骨架仅落模型菜单（正文点名的「模型菜单」面）；会话切换在途面以不确定进度细条承接
   （正文「会话切换/历史重建」面）。

## §3 交付自测（亲跑输出）
- `npx tsc --noEmit` → 0 错误；
- `npm run verify:unit` → **86 文件 1251 用例全绿**（新增 test/unit/motion-batchM4.test.ts
  39 例 + 既有 21 文件重锚后全绿）；
- `npm run verify:integration` → **8 文件 48 用例全绿**；
- `node esbuild.mjs` 构建 → 亲跑全绿（dist/extension.js + media/main.js|css 产出，116ms；
  dist/media 为 gitignore 构建产物不入库——离线纪律保持）。

## §4 P-10 变异自证（/tmp 备份→变异→定向跑→还原，sha256 逐轮核证）
- 变异 A（#157 宿主开关规则摘除）：styles.css body.sd-motion-off 块删除 → motion-batchM4
  computed style 断言 **1 红**；还原 sha256 核证一致，复跑 39/39 绿。
- 变异 B（#160 步长下调 6→1）：REVEAL_STAGGER_STEP_MS 篡改 → 参数导出面 + 错峰算术
  **2 红**；还原复绿。
- 变异 C（#163 定格词形回退）：elapsedDone → 「思考过程」字面 → 完成定格断言 **1 红**；还原复绿。
- 变异红计数合计 **4 红 / 3 轮**。
- **断点诚实声明（预算纪律）**：任务单义务为「变异 ≥1/项」（十项全梯 = 至少 10 轮）；90 分钟
  预算超时点完成 3 轮抽样（覆盖 #157/#160/#163 三域），余 7 项（#156/#158/#159/#161/#162/
  #164/#165）逐项变异梯未跑——测试断言已按「判据/驱动分离 + 字面锚定」编写（P-18 口径），
  但按制度不得以「应该会红」交付自证；**移交核验/审查轮以本清单逐项复测**（探针剧本 =
  对应 motion-batchM4/i18n 断言组逐项注入演练）。

## §5 断点与移交清单（超时记录——不得为赶完降低标准）
1. §3 四门禁全亲跑全绿（tsc/build/unit/integration）；构建产物 gitignore 非交付面，
   发版窗由总调度照常复跑。
2. §4 变异梯 7/10 未跑（诚实留痕，见上）。
3. #162 余域收编清单（会话/输入区/设置屏/shell/用量卡五域，§#156 节清单在案）。
4. #163 全局完成词形宿主面（STATE_LABELS）+ §0 两协议字段宿主推送点（chatPanel.ts
   pushWebviewConfig 一行增量）——写域外移交，接引点已写明。
5. P-23 负载压核（新门禁类断言 = motion-batchM4 静态源扫描 + jsdom fake timers 时序——
   时序断言均 fake timers 确定性驱动零真实定时器依赖，负载敏感面低；满载复跑窗移交核验轮）。

## §6 自检声明
写权限范围确认（webview/** + src/panel/messages.ts 协议面 + test/ + 本任务单）；无 git 写操作
（零 commit/tag/branch/stash）；零平台写操作（Issue 无回写——总调度职权）；零新依赖；
构建产物未入库。
