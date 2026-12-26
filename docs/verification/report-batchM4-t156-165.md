# 批 M4 独立核验报告（交付 d1c9f8e = #156~#165 打磨面十连 + TASK-078 + 宿主推送点承接）

> 核验 Agent（研发规范「测试 Agent·核验阶段」，fresh context）｜2026-12-26 18:02~18:35（预算 90 分钟内）
> 纪律执行：不采信研发自述（任务单 TASK-078 / commit 报文一律当宣称）——全部命令亲跑、锚点亲读、变异亲做；
> 主仓 /data/workspace/Sdysyhj 全程只读（末态 HEAD = d1c9f8e 亲证未动，工作树 clean）；执行域 =
> /tmp/sdysyhj-verify-r29/repo（--no-hardlinks 克隆，checkout ready-for-verify-r29 = d1c9f8e，基线 = 5e45865）；
> 变异 = /tmp 备份→改→定向跑→还原，**22 轮全部 sha256 逐轮核证还原一致**；零平台写操作
> （Issue #156~#165 十张正文 = 无 token 公共 GET 亲拉亲读，2026-12-26 标题/正文全量在案）；
> 唯一产物 = 本报告。

## ① 总结论

**PASS（附 2 项宣称计数失实 + 1 项 i18n 域覆盖口径发现 + 3 项观察，无功能阻断）**——十张 Issue
交付面代码全部在位且可锚：门禁六项亲复跑全绿（typecheck 0 / build / unit 86-1251 / integration 8-48 /
裸跑 94-1299 / audit 双口径 0）；#157 三层门控（最重项）CSS/JS/宿主三面亲证；#158 编排协议纯函数面 +
四弹层接线亲读；#161 密度派生计算式与字面清零独立复证；#162 i18n 零新依赖 + 键表/两包/复数/归一亲证；
协议纪律恰两可选字段（成员扩字段非新 union 成员，30/28 成员计数不变亲数）；**任务单 §4 断点移交的
7 项变异探针全量复测完成（7/7 项 ≥1 红亲证）**+ 复现研发 3 轮 + 自创 4 轮 = 22 轮 20 红轮，
还原后全量裸跑复绿。

## ② 环境与门禁亲复跑（A 项）

| 门禁 | 结果 | 证据（本轮亲跑） |
|---|---|---|
| npm ci | exit 0（--prefer-offline --no-audit --no-fund） | npmci.log「added 196 packages in 5s」；esbuild/protobufjs allow-scripts 警告仅提示未阻断 |
| typecheck | exit 0 | `npx tsc --noEmit` 零输出 |
| build | exit 0 | `node esbuild.mjs` 118ms；dist/extension.js 144.4kb + media/main.js 1.3mb + main.css 81.5kb |
| unit | 86 文件 / 1251 测试全绿 | 33.61s（`npm run verify:unit`） |
| integration | 8 文件 / 48 测试全绿 | 5.56s（含 pi-real-smoke 真跑） |
| 裸跑（vitest run 无过滤） | **94 文件 / 1299 测试全绿** | 35.17s；算术自洽 86+8=94 / 1251+48=1299 |
| audit --omit=dev / 全依赖 | found 0 vulnerabilities ×2 | exit 0 ×2 |
| 直跑 dist/extension.js | 预期态：`Cannot find module 'vscode'` | VS Code 扩展宿主边界（模块图谱加载至 vscode API 边界即止——历史轮同口径） |

变更面：基线 5e45865 → 交付 d1c9f8e 共 27 文件 +1928/−292（src/ 2 文件 +7/+4 行、webview/ 7 文件、
test/ 17 文件、任务单 1）。裸跑期间 `ui-golden-dom.test.ts` 以 esbuild.mjs 同参重建 media/main.js
（media mtime 18:23 复核 = 冻结 bundle 构建用例自身行为，非外部写入）。

## ③ 核心面深验（B 项）

### 3-1 #157 三层动效门控（最重项）——三面全链亲证

- **CSS 第一层（正向包裹收编）**：`grep -c '@media (prefers-reduced-motion: no-preference)'` =
  **11 块**（:402 msg-enter / :616 spin / :677 cursor / :710 pulse-dots / :1077 btn-stop-pulse /
  :1560 usage-ring / :2270 badge / :2403 dot / :2447 弹层+活着族+加载态合并块 / :3304 交互族 17 选择器 /
  :3400 md-reveal）——与任务单宣称 11 块一致。**reduce 块计数 = 0**（基线 5 处含 M3b #155 增 1 处
  = 4 处 @media reduce + 1 注释，全量收编退役；基线对照 grep no-preference = 0 → 11）。
- **CSS 第二层（宿主开关全熄）**：`body.sd-motion-off, body.sd-motion-off * { animation: none
  !important; transition: none !important; }`（:1089-1094 亲读）——**独立于任何媒体包裹**（宿主层
  优先于 OS 层），jsdom 真实级联 computed style 断言在位（motion-batchM4 末组，animationName none /
  duration 0s / transitionDuration 0s）。
- **JS 第三层（切换瞬间抑制）**：`applyHostMotionConfig`（motion.ts:74-84 亲读）——翻转即挂/摘
  body 类 + `pendingExits` 在播出场集逐项 `finish()` 直跳终态；测试「切换瞬间抑制」在位且变异 M1
  摘除 flush 即红（见 §5）。
- **JS 门控单源**：`motionEnabled()` = `!hostMotionOff && osMotionPreferred()`（matchMedia 正向
  查询；jsdom 无 matchMedia → 判关——既有同步 hidden 断言面零破坏 = 全量 unit 1251 绿的证据面）。
- **宿主推送点承接（写域外移交面落地）**：chatPanel.ts:936-939 亲读 = `locale:
  vscode.env.language` + `reduceMotion: vscode.workspace.getConfiguration("workbench").
  get<string>("reduceMotion") === "on"`（workbench.reduceMotion=on 语义 ✓）；main.ts config 分支
  `setLocale(msg.locale)` + `applyHostMotionConfig(msg.reduceMotion)` 消费点在位（diff 亲读）。
  **观察（VF-3）**：workbench.reduceMotion 运行时切换无热推送链（extension.ts onDidChangeConfiguration
  仅监听 sdysyhj.fontSize/monospaceFontSize 两键）——切换需经任意 config 重推/窗口重载才达 webview；
  webview 侧夹具行为已覆盖，宿主通知腿为移交面未含内容。

### 3-2 #158 出入场编排协议（motion.ts 纯函数面 + 四弹层接线）

- **入场**：`motionEnter` 挂 sd-motion-in → 入队 → **单 rAF 批**（enterScheduled 守卫，同帧多元素
  一回调）→ 逐元素 `getBoundingClientRect()` 强制布局 → 摘类（motion.ts:86-104 亲读）；门控关 =
  零动作零 rAF（测试在位）。
- **出场**：`motionExit` 挂 sd-motion-out + aria-hidden → `transitionend` **target/属性名双校验**
  （:131-134 冒泡误判防）→ **+80ms 超时兜底（MOTION_EXIT_FALLBACK_MS=80）**→ 回调内才置
  hidden/清场；门控关 = 零延迟直调；在途幂等（sd-motion-out 类守卫）。三消费面守卫
  （closeModelMenu/closeSessionsMenu/closeSendModeMenu/setUsageCardOpen(false)）aria-expanded 语义先行
  收口、出场过渡仅视觉层——四弹层 diff 亲读。
- **首消费面四弹层**：motionEnter/motionExit 接线 = modelMenu.ts:700/:92、sessionsMenu.ts:212/:97、
  main.ts openSendModeMenu/closeSendModeMenu + setUsageCardOpen（源锚 grep 亲证 8 处接线全在）。

### 3-3 #161 密度派生

- **计算式亲证**：`--sd-ctl-h: round(calc(var(--sd-font-size) * 2.15), 1px)` /
  `--sd-ctl-h-sm: round(calc(var(--sd-font-size) * 1.85), 1px)`（styles.css:162-163 亲读）；
  13px 基号算术：13×2.15=27.95→round 28px / 13×1.85=24.05→round 24px——**零漂移成立**。
- **消费面**：min-height/line-height/width×6 处 var(--sd-ctl-h|-sm)（:285/:306/:334-335/:993-994/
  :1159/:1505-1506/:2517 亲数）；菜单行密度随 font-size×line-height 联动 + padding #70 冻结不动
  （任务单 §2 定夺留痕在案）。
- **28px/24px 字面退役**：独立 python 复证——styles.css 剥注释后 `:(width|height|min-height|line-height):…(28|24)px;`
  声明行 = **0**（交付全 9 处 grep 命中全为注释；基线 13 处含 10 处真实声明）；webview TS 域同判 0。
  豁免清单（状态点 6/8px / usage 环 16×16 viewBox / 999px/50% 形态值）与任务单一致。

### 3-4 #162 i18n（自研键表零新依赖）

- **零新依赖**：package.json / package-lock.json 基线..交付 **diff = 0 行**，sha256 逐字节相同
  （lock 1cb697fc… / pkg 29a12845… 双向一致）——#162 无任何第三方库引入亲证。
- **键表计数**：KEY_TABLE **31 键**（状态域 10 + 工具卡域 7 + 模型菜单域 12 + 错误域 2，node 脚本
  逐键枚举亲数）；zh-CN 缺省包 31 条 / en 包 31 条**同序等长**（构建期断言面）。**宣称「33 键」失实
  （VF-1）**——三面数值一致（31/31/31），功能零影响。
- **d() 单源**：`d(key, params)` 全 webview 唯一文案出口；31 键全消费 = 27 键字面调用（main.ts 13 处
  逐键 grep + modelMenu 13 + messages 13）+ 4 键动态模板（`tool.status.${status}` statusLabel 兜底
  未知 status 回退原值——旧 STATUS_LABELS ?? status 口径保持）。
- **CLDR 复数**：zh 恒 other / en one/other（count===1→one）；tool.foldExpand + thinking.chars 双键
  复数记录（en「Show 1 more line / lines」「1 char / 42 chars」用例绿）。
- **locale 归一**：`setLocale` = en*（toLowerCase.startsWith）→ en 包，其余/缺省 → zh-CN（en-GB→en /
  zh-cn→zh-CN / fr→zh-CN 用例绿；旧宿主不发零漂移）。
- **构建分发**：两语言包随 esbuild bundle 打入 media/main.js（zh 包 \u 转义形态亲证 31 条 + en 包
  明文）；bundle 零 i18next、零 CDN、零运行时拉取（URL 类命中仅 highlight.js 语言定义注释）。
  media 构建产物不入 git（gitignore 既有纪律）——与正文「构建产物入库」的偏差任务单已声明（VF-6）。
- **首批域残余扫描（VF-2）**：按任务单枚举键清单口径零残留；但按域全域口径仍有残余（modelMenu
  title「当前不可用/上下文窗口 N/输入 $x/M tokens」3 处 + pin aria-label「置顶 ${label}」1 处 +
  「图片」搜索同义词 1 处；messages.ts 工具卡行徽标「N 行」×2 +「命中 N」1 处 + 消息尾标「已中止」
  1 处）——均不在任务单枚举键与余域清单内。P2 口径发现（见 §7）。

### 3-5 协议纪律（git diff 基线..交付亲读 + 独立亲数）

`git diff 5e45865 d1c9f8e -- src/panel/messages.ts` 全文亲读 = **config 成员尾部恰两可选字段**
（`locale?: string` / `reduceMotion?: boolean`，各带文档注释，fontSize/monospaceFontSize 成员扩字段
先例同构）——非新 union 成员；既有成员/字段零触碰。python 块级独立亲数：**HostToWebview 30 → 30
不变 / WebviewToHost 28 → 28 不变**（基线与交付双解析同值）。九张零协议改动面（#156~#161/#163~#165）
——src/ 侧仅 chatPanel.ts 两字段推送（+7 行）与 messages.ts 两字段声明（+11 行）。

## ④ 其余项锚点级核验（C 项）

- **#156 token 族**：:root 15 枚 --sd-motion-* 定义逐名亲读（enter 170ms / fast 120ms / exit 120ms /
  pop-y 3px/2px / msg 320ms+6px / reveal 100ms / spin 1s / cursor 1s / pulse 1.4s / breathe 1.6s /
  settle 0.9s / skeleton 1.6s / progress 1.2s）+ 四弹层 origin 分档（底锚 bottom center ×3 +
  顶部锚 top center 镜像 + enter-from/exit-to 自定义属性覆盖 4 处）；**字面收敛独立复证**：组件规则域
  animation/transition 裸 ms 声明 = 0（python 剥注释扫描）；旧对称 blink keyframes 退役（12 枚
  keyframes 亲数，#71 blink 仅存注释）；交互族 --sd-ease-out 唯一曲线复用。位移 3px/2px vs 正文示例
  -6px/-4px 偏差 + 两档分档（编辑器档铺路）任务单 §2 已留痕。
- **#159 活着族**：呼吸 `.thinking-live .thinking-icon/.thinking-label` 1↔.45（messages.ts 挂/摘
  源锚 + CSS 锚 + finalize 即摘测试）；光标非对称 50→50.4% 快熄 / 90→100% 慢亮关键帧亲读；完成收束
  `.message-assistant.is-settling .message-body::after` scaleX 0.9s + is-settling 仅 liveStreamed 路径
  挂载（fromUiMessage 静态构造恒 false 测试在位——历史批量零动画风暴）；flashHit 0.9s + 会话行
  click 接线（selectSessionRow(name, hitRow) + flashHit(hitRow) 亲读）；帧预算 = commitStable 零
  rAF/定时器结构断言 + refreshLiveElapsed 单点 textContent 断言（render-content-batchM3b ③ +
  motion-batchM4 源锚）。
- **#160 stagger**：REVEAL_ZONE_WORDS=48 / STEP=6 / CAP=48 导出常量 + revealStaggerDelay 算术
  （区序×6 封顶 48，0 区零延迟）+ 水位线 revealWatermarkWords 只进 + commitStable 逐块
  `--sd-reveal-delay` 注入 + animation-delay/backwards 消费（messages.ts:355-375 diff 亲读）。
- **#163 时态词形**：进行态「思考中…」→ 活计时「已思考 N 秒」→ 定格「思考了 N 秒」→ 无时源回退
  「思考过程」（applyFinalPresentation 三分支亲读）；ThinkingTimingState capture/adopt 跨终稿重建
  交接（finalize 采集即冻结 + 重放路径 adoptTiming，ToolTimingState 同构）；全局面（STATE_LABELS）
  载体退役 + 宿主写域外移交注记在案。
- **#164 活文案**：THINKING_TICK_MS=1000 setInterval 单点 label 更新；charCount += delta.length
  增量累加 + 500ms trailing 节流；freezeTiming/stopTiming 定格停表；历史重放零时源不杜撰。
- **#165 加载态**：模型菜单 models===null → role=status 盒 + 3× sd-skeleton-row（行高
  var(--sd-ctl-h) 密度联动）+ d("model.menu.loading") 注记，renderModelMenu 全量重建零残留；
  会话切换 #switch-session-pending 恒驻槽位（new-session-pending 之后，DOM 序断言重锚绿）+
  sd-progress-indeterminate 细条（aria-hidden + 文本注记承载语义）+ begin/endSwitchSessionFeedback
  接线（行选中派发点 / session_reset + history_loaded 双权威复位）；骨架/进度动效驻正向包裹、基底
  结构独立于包裹（逐包裹区间核验测试在位）。

## ⑤ P-10 变异自证（D 项——22 轮全部亲做，sha256 逐轮核证）

**研发 3 轮复现（任务单 §4 宣称面）**：

| 轮 | 变异 | 红 | 宣称 | 判 |
|---|---|---|---|---|
| A | styles.css body.sd-motion-off 块删除 | **1 红**（宿主开关 computed style 断言） | 1 红 | ✓ 复现 |
| B | REVEAL_STAGGER_STEP_MS 6→1 | **2 红**（参数导出面 + 错峰算术） | 2 红 | ✓ 复现 |
| C | i18n elapsedDone zh 值 →「思考过程」 | **2 红**（完成定格 + 定格交接） | 1 红 | ✓（实际红多于宣称——方向无碍） |

**任务单 §4 断点移交 7 项探针剧本全量复测（研发未跑面——本节为本轮核心增量）**：

| 项 | 变异探针 | 红 | 判 |
|---|---|---|---|
| #156 | 删 :root `--sd-motion-enter-duration-fast: 120ms` 定义 | **1 红**（token 恰一处定义） | ≥1 红 ✓ |
| #156 | modelMenu open 摘 `motionEnter(modelMenuEl)` 接线 | **1 红**（弹层编排契约源锚） | ≥1 红 ✓ |
| #158 | motionExit 兜底 80ms → 500 字面 | **2 红**（出场编排 + 出场幂等） | ≥1 红 ✓ |
| #158 | transitionend propertyName 校验分支摘除 | 0 红 | 纵深缺口（VF-4①） |
| #159 | 光标关键帧 50.4% → 50.8%（非对称形态破坏） | **1 红**（非对称眨眼断言） | ≥1 红 ✓ |
| #159 | HIT_FLASH_MS 900→200 | 0 红 | 纵深缺口（VF-4②） |
| #159 | flashHit 门控摘除（关动效仍闪） | **1 红**（flash 时序用例） | ≥1 红 ✓ |
| #161 | 系数 2.15 → 2.0 | **1 红**（密度派生 token 正则） | ≥1 红 ✓ |
| #161 | .header-row min-height 回退 28px 字面 | **3 红**（消费面 + 豁免哨兵 + header-status-display 重锚——跨文件红） | ≥1 红 ✓ |
| #162 | locale 归一 startsWith("en") → ==="en" | **1 红**（en-GB 归一用例） | ≥1 红 ✓ |
| #162 | en 复数 count===1→one 摘除（恒 other） | **1 红**（CLDR 复数用例） | ≥1 红 ✓ |
| #164 | charCount += → =（增量计数覆写） | **1 红**（字符计数用例） | ≥1 红 ✓ |
| #164 | 计时 setInterval THINKING_TICK_MS → 600 字面 | **1 红**（1s 刷新用例） | ≥1 红 ✓ |
| #165 | 骨架盒 role="status" 摘除 | **1 红**（模型菜单骨架 a11y 源锚） | ≥1 红 ✓ |
| #165 | session_reset 路径 endSwitchSessionFeedback 摘除 | **1 红**（不确定进度权威复位源锚） | ≥1 红 ✓ |

**自创变异（≥2 义务——实做 4）**：

| 轮 | 变异 | 红 |
|---|---|---|
| M1 | #157 第三层 JS 面：applyHostMotionConfig pendingExits flush 摘除 | **1 红**（切换瞬间抑制） |
| M2 | #160 水位线注入：commitStable `--sd-reveal-delay` 注入行摘除 | **1 红**（水位线注入用例） |
| M3 | #162 d() 未知键契约：返键名 → 返空串 | **1 红**（缺省包用例） |
| M4 | #159 thinking-live 流式态不挂呼吸类 | **1 红**（thinking 呼吸源锚；跨 messages-visual 联动） |

**合计**：22 轮（研发复现 3 + 交接面 15 + 自创 4），红轮 20 / 无红轮 2（均为纵深防御缺口见 VF-4，
非缺陷）；红断言合计 23；全部还原 sha256 核证一致（六被变异文件终态指纹与交付原值逐一相同），
每轮还原后定向复绿，末态全量裸跑复绿（§⑥）。

## ⑥ 对抗回归 + 重锚 diff 亲读（E 项）+ P-08（F 项）

- **motion-batchM4.test.ts 39 例**：`npx vitest run test/unit/motion-batchM4.test.ts` = 39/39 绿
  （10 describe 组逐组用例名亲读——#157×5 / #158×6 / #156×3 / #159×4 / #160×4 / #161×3 /
  #162×5 / #163-164×6 / #165×3 / #157 CSS×2）。
- **重锚 17 文件 44 处亲读**：test/ 域 diff 全量走读（header-convergence / header-status-display /
  input-area / merge-send-stop / messages-visual / model-menu-guard / motion-batchM4（新增）/
  render-content-batchM3b / send-rearrange / session-header-dropdown / toolcards-batchC /
  usage-ring / visual-color-weight / visual-motion / visual-spacing / webview-batchA-behavior /
  webview-split-guard）；`grep -c '^+.*批 M4'` = **44 处**锚注——重锚口径全部为「字面→token/
  正向包裹/派生档/键表」同语义迁移（28px/24px→var、1.6s/1.4s/1s→token、reduce 块退役→正向包裹、
  「思考过程」→「思考了 N 秒」正则、守恒算式 4482→4575 四文件 wc -l 亲证[2882/625/292/776=4575]、
  DOM 序 +switch-session-pending、fills 16→17 / pills 11→13 / xs 80→83 / sm 37→38 / radius-sm
  35→36 计数重锚）。
- **全量绿（变异全还原后）**：`npx vitest run` = **94 文件 / 1299 测试全绿**；`git status
  --porcelain` = 0（克隆全程 clean，22 轮变异零泄漏）。
- **P-08**：package.json/lock diff = 0（§3-4）；npm view 12 面亲跑——pi-coding-agent registry
  1.12.0 vs lock 1.8.0（R-78 open 既有登记，漂移 4 minor 非本批引入）/ sdk 1.25.0 vs 0.129.0（lock
  为老 direct 依赖既有态）/ dompurify 3.5.2 / marked 18.4.4 / hljs 11.13.0 / jsdom 31.3.0 /
  vitest 5.1.2 / ts 7.1.2 / esbuild 0.28.2（一致）/ minimatch 11.0.27 / semver 7.8.6（一致）——
  全部与台账最近在册观察值相符，**本批零依赖变更 → delta 清单义务不触发**；audit 双口径 0。

## ⑦ 发现清单与移交建议

| # | 级 | 发现 | 判 |
|---|---|---|---|
| VF-1 | P2（宣称计数失实，非功能） | 任务单 §1 #162「键表 **33 键**」实际 **31 键**（键表/zh 包/en 包三面一致 31）；§3「既有 **21 文件**重锚后全绿」实际 **16 个既有文件**重锚（+新增 1 = test/ 17 文件） | 两处计数宣称失实——证据即事实如实记；功能零影响 |
| VF-2 | P2（i18n 口径/覆盖面） | #162 验收 1「首批域硬编码扫描零命中」按任务单枚举 31 键口径成立；按域全域口径残余：modelMenu 3 处 title + pin aria-label + 「图片」搜索同义词；messages.ts 行徽标「N 行」×2 +「命中 N」+ 消息尾标「已中止」——未入枚举键清单亦未入 §1 余域移交清单 | 建议随批补余域清单条目（五域清单 → 六域含「首批域内未枚举串」）或补键 |
| VF-3 | P2（观察——宿主链） | workbench.reduceMotion 运行时切换无热推送（extension.ts onDidChangeConfiguration 仅监听 sdysyhj.fontSize/monospaceFontSize）——「切换瞬间」链需 config 重推/窗口重载触发；webview 侧行为已测 | 建议后续批补监听键或留痕边界声明 |
| VF-4 | P2（P-10 纵深缺口） | ① motionExit propertyName 校验分支无独立红锚（摘除后 0 红——测试事件仅覆盖 target≠el 腿）；② #159 flash/settle 0.9s 时长字面无测试侧字面锚（HIT_FLASH_MS 为驱动常量，P-18 判据面缺字面锚） | 建议补两枚判据字面锚（非缺陷——纵深防御面） |
| VF-5 | 观察（预存在 open 项加深） | styles.css 3253 → 3466（+213），R-68 越线 open 项继续加深（基线已越线，非本批新立） | 留 R-68 处置批（styles 拆分）跟踪 |
| VF-6 | 观察（已声明偏差） | #162 正文「构建产物入库」→ 交付 = media gitignore（仓库既有纪律）+ i18n.ts 源为入库权威面 | 任务单 §1 已声明（非静默），留人类知悉 |

**结论**：交付面功能完整、门禁全绿、协议纪律零违规、零新依赖；任务单 §4 断点移交的 7 项变异探针
义务由本轮全量承接完成（7/7 ≥1 红）；两处计数宣称失实与 i18n 域覆盖口径发现均为 P2 非阻断。
**建议：PASS 收单**；VF-1/VF-2 随回流批勘误任务单计数 + 补余域清单；VF-4 两枚判据锚随下批补。

---
*附：执行纪律留痕——主仓 HEAD d1c9f8e 全程未动（末态亲证 clean）；/tmp 克隆 22 轮变异
全部 sha256 核证还原一致；无 git 写操作；无平台写操作（十张 Issue 正文仅公共 GET）；唯一产物 =
本报告（/tmp/sdysyhj-verify-r29/report-batchM4.md）。*
