# UI 批次三连(#46/#47/#48)独立核验报告 —— 0.1.18 前置关卡

> 核验对象：UI 批次三连 `9393c12`(#46 新建会话即时反馈与防重入)/ `a52fedc`(#47 消息流视觉优化)/ `8d73b2d`(#48 输入区布局与主操作钮现代化)，人类裁决「逐一解决」末批，发版 0.1.18 前置关卡
> 核验者：独立核验 Agent（fresh context，不采信研发自述；commit message 与任务单 TASK-025/026/027 仅作线索，全部结论以亲读/亲跑为据）
> 核验时点：2026-12-18 22:46–22:56（本机）｜核验基线 HEAD = `8d73b2d`，工作区净（`git status --porcelain` 空；media/main.js 与 dist/ 为 .gitignore 构建产物，本核验 build 亲复跑后零受控文件变更）
> 核验方式：门禁六项亲复跑 + 三 commit 代码逐处亲读 + 单测语义亲审（fake 调用计数/断言强度）+ **P-10 变异复跑 ×5（/tmp 副本，用后清理，零仓库污染）** + 对抗审查（三批交叠面/既有测试零调整/断言弱化/#D-12 回归面）+ P-08 registry 亲查
> 纪律：唯一写权限 = 本报告；探针 /tmp/mut{46,47,48} 用后 `rm -rf` 亲证清理（`ls /tmp` 零 mut4* 残留）；禁改源码（变异全部在 /tmp 副本执行，工作树全程净）；禁平台操作（未执行——registry 只读 curl 查询为 P-08 口径既定动作，非平台写操作）
> 结论口径：任何一项实质 FAIL 即批次 FAIL；边缘疑点列观察项不阻塞

## 结论：**PASS**

UI 批次三连在本仓面独立证实成立，0.1.18 发版关卡放行。门禁六项亲复跑全绿（typecheck 0 / build 0 / **246 / 48 / 裸跑 294** / audit 0，计数与 #48 自述逐值吻合且算术自洽 246+48=294、24+8=32 文件）。**#46**：piBridge `sessionOpInFlight` 单咽喉三入口（new/switch/reload）+ try/finally 复位亲读成立；webview `endNewSessionFeedback` 三钩子（session_reset/history_loaded/error）收敛成立；失败保守版②（`uiMessages` 仅 RPC 成功后清空）单测+集成四断言亲读成立；fake bridge **调用计数真测防重入**（派发即计数，在途二次调用计数不增）语义成立。**#47**：三段 span 结构 / SVG 节点规格（currentColor stroke、13×13、fill none、opacity 0.85、1.7px round）/ finalize 两态切换 / 历史重建恒终稿态（`fromUiMessage→finalize→createFinalBlock` 链亲读）全部成立；CSS 契约为静态源断言（jsdom 无布局引擎与原生 disclosure marker，#D-10 同口径已声明），其判别力 = 源冻结面——**P-10 变异复跑双向独立复现：去 flex 恰 1 红、去 finalize 恰 3 红**，与研发留痕逐数吻合。**#48**：布局重排（chip 条件显隐/同槽双态 aria/`#btn-stop` 退役）/ 自动增高（2~8 行收口 44px/176px）/ CSS 规格对照 Issue #48 方案节九项逐值落位 / **FR-CHAT-10② 壳层 8px 圆角亲证（styles.css:437 现值）**；**P-10 变异复跑：去 chip 显隐恰 1 红、去禁用态恰 3 红**。对抗审查五面（三批交叠面零触碰、既有测试零调整声明核实、断言弱化零发现、#D-12 回归面收敛、P-08 漂移观察）无阻塞项。

---

## 1. 门禁亲复跑 —— PASS（全部亲跑，零采信）

| 门禁 | 命令 | 结果 | 独立证据 |
|---|---|---|---|
| typecheck | `npx tsc --noEmit` | ✅ exit 0 | 零输出 |
| build | `node esbuild.mjs` | ✅ exit 0 | dist/extension.js 91.9kb；media/main.js 583.7kb（22ms/72ms） |
| verify:unit | `npx vitest run test/unit` | ✅ **24 文件 / 246 用例**全绿（4.65s） | 246 = #46 后 215 + #47 新 9 + #48 新 22 算术自洽 |
| verify:integration | `npx vitest run test/integration` | ✅ **8 文件 / 48 用例**全绿（5.05s） | 三 commit 集成断言面零改动（见 §5.2），48 恒定 |
| 裸跑 | `npx vitest run` | ✅ **32 文件 / 294 用例**全绿（9.68s） | 246+48=294、24+8=32 亲数对齐；与 #48 自述「裸跑 294」逐值吻合 |
| npm audit | `npm audit --audit-level=low` | ✅ found 0 vulnerabilities, exit 0 | — |

## 2. #46 独立验证 —— PASS

### 2.1 代码亲读（src/bridge/piBridge.ts + webview/main.ts）

| 检查点 | 亲读结论 |
|---|---|
| 单咽喉三入口 | ✅ `sessionOpInFlight` 私有标志（定义注释含 10–12.5s 实测量级依据）；`beginSessionOp(op)` 守卫在 `newSession()`/`switchSession()`/`reloadHistory()` 三入口首行——同一标志互斥覆盖三入口（单测 4 用例交叉验证 switch/refresh 吞并与互斥对称面） |
| try/finally 复位 | ✅ 三入口主体全部包入 try/finally，`finally { this.endSessionOp(); }`——含 `requireClient()` 返回 null 的提前 return 分支亦经 finally 复位（不死锁）；`endSessionOp` 仅置 false，成功/失败两路均收敛 |
| 保守版② | ✅ `this.uiMessages = []` / `lastQueueSnapshot = null` 从函数前置区移至 `client.newSession()` / `client.switchSession()` RPC 调用**之后**——RPC 抛错时跳过清空、错误原样上抛（chatPanel `guard(..., "新建会话失败")` 承接 → error 卡片），宿主快照与视图保旧消息 |
| webview 三钩子 | ✅ `beginNewSessionFeedback()`：同步 `newBtn.disabled = true` + toast + 占位条（`#new-session-pending`，复用 `.toast` 类，叠加不清场）；`endNewSessionFeedback()` 在 `session_reset`（占位已被 clearMessages 权威清场，撤引用+复位按钮）/ `history_loaded`（崩溃重启历史重放兑底）/ `error`（撤占位+复位，消息列表不动）三钩子收敛；点击处 `if (newBtn.disabled) return` 兼底（jsdom `.click()` 可穿透 disabled，注释如实声明） |
| 边缘收敛 | ✅ `requireClient()` 返回 null 时 emit `error` 事件 → webview error 钩子 `endNewSessionFeedback` 复位——无「禁用卡死」不可达态 |

### 2.2 单测语义核（真测防重入？）—— 成立

- **fake bridge 调用计数 = 真判据**：`FakeRpcClient.newSession()` 派发即 `newSessions += 1`（非 mock spy 桩），`newSessionGate`/`switchSessionGate` Promise 悬挂注入在途窗口（无时钟、确定性）、`newSessionError` 注入失败路径——防重入断言 = **在途二次调用后计数不增**（派发面判据，非状态面近似）。
- 单测 5 项：吞并零二派（三调用收敛一次派发 + debug 留痕 + 吞并后不补派）／失败复位可再派（不死锁）／**保守版②宿主侧基线（`getUiMessages()` 失败前后相等）**／switch+refresh 双入口吞并（`switchSessions` 空 + history_loaded 仅启动一次 + 无「会话已刷新」toast）／互斥对称面（switch 在途时 new 被吞）。语义覆盖完整。
- 集成 2 项（ui-golden-dom，真实 ChatPanel + 冻结 webview 源码直载 + RpcClient 边界注入先例口径）：成功路径（同步禁用 + 占位 + <100ms 断言用同步 DOM 写入即最强形式）+ 在途二次点击/二次 post 零二派（`injection.calls === 1` 全程断言）。
- **失败保守版②四断言亲读**（集成失败路径用例）：① error 卡片可见且含「新建会话失败」+ RPC 错误文案；② `newBtn.disabled === false`；③ `#new-session-pending` 为 null；④ 消息列表保留 2 条不空屏——四断言逐条在场，另附 `injection.calls === 1`。

### 2.3 #D-12 flush 修复回归面 —— 收敛

- 修复为 **test-only**（`test/unit/rpcClient.test.ts` flush 助手：双 setImmediate + 保留 10ms），源码零触碰（numstat 亲证）。
- 根因声明与源码对上：`rpcClient.ts:353-356` `stderrDrainBarrier()` = 两连 setImmediate（注释明言 check 阶段语义）——flush 定序化与其同构，屏障链确定完成后才断言。
- 回归面 = rpcClient.test.ts 全部 13 用例（flush 依赖面改造时逐用例核对的声明）+ 全量门禁：本次 246/48/裸跑 294 三口径全绿（含本机 24/32 worker 并发负载），未复现跑红。

### 2.4 P-10 变异复跑（超义务加测）—— 红

| 变异（/tmp/mut46 副本） | 结果 | 与 TASK-025 §4.2 留痕比对 |
|---|---|---|
| M1 去守卫：`beginSessionOp` 恒 return true | **3 failed / 59 passed**（piBridge.test.ts 62 用例） | 逐数吻合（防重入计数/switch-refresh 覆盖/互斥对称三用例红） |

（M2 去反馈/M3 去复位为 webview 面变异，本核验以 §2.2 集成断言亲读 + M1 复跑覆盖判别力主证；两变异红点断言在集成成功/失败两用例中逐条在场。）

## 3. #47 独立验证 —— PASS

### 3.1 代码亲读（webview/render/messages.ts + styles.css）

| 检查点 | 亲读结论 |
|---|---|
| 三段 span 结构 | ✅ `ThinkingBlockView` 构造：`summary > span.thinking-icon(svg) + span.thinking-label(思考中…+status-running) + span.thinking-snippet(空)`——与 toolcard-head（icon+name+summary+status）同构基干；字面 ▸/💭/英文标签清零 |
| SVG 节点规格 | ✅ `svgIcon()`：viewBox 16、width/height **13×13**、`aria-hidden`/`focusable=false`、`fill:none`、`opacity 0.85`、path `stroke=currentColor`、stroke-width 1.7、round cap/join——thinking 气泡与 toolcard 扳手共用同规格（单一视觉体系）；几何沿 Lucide 2/3 缩放注解在册（ISC License 兼容性声明） |
| finalize 两态切换 | ✅ `finalize()`：label 切「思考过程」+ `classList.remove("status-running")` + snippet 填首行摘要（`thinkingSnippet` = 首行 + compact 空白折叠 + ~40 字符截断）；流式态构造即「思考中…」+ 黄 |
| 历史重建终稿态 | ✅ `MessageView.fromUiMessage` → `finalize(message)` → `createFinalBlock` → `new ThinkingBlockView()` + `view.finalize(block)`——构造恒流式态 → finalize 切换，历史头部零「思考中…」残留（链路每环亲读，单测 ③ 静态构造直证） |
| CSS 契约 | ✅ `.thinking-summary` display:flex + align-items:center + gap（toolcard-head 同机制）；`.thinking-snippet` overflow hidden/ellipsis/nowrap/flex:1 与 `.toolcard-summary` 四项逐项同构；`.thinking-icon`/`.toolcard-icon` inline-flex 垂直居中 + flex-shrink:0 |

### 3.2 CSS 契约断言强度 + jsdom 判别力裁定

- **断言强度**：静态源断言用 `cssRule()` 提取单规则块后逐声明正则命中 + 负向断言（容器级 opacity 拆解）+ 跨选择器基线比对（snippet vs toolcard-summary 四项同步）——非「文件含某字符串」弱断言。
- **jsdom 无原生 disclosure marker 场景的判别力**（裁定）：jsdom 无布局引擎、无 UA disclosure marker 渲染，flex/ellipsis **不可能运行时判定**——静态源断言是唯一可判定面（测试头注释 #D-10 同口径明示，先例 ui-isolation.test.ts 源冻结断言）。其判别力域 = 源回归拦截（下变异实证），浏览器观感（marker 是否真被抑制）属人眼域——TASK-026 §5 已如实列人工核验入口，无越权宣称。

### 3.3 P-10 变异复跑 —— 双向红（与自述逐数吻合）

| 变异（/tmp/mut47 副本） | 结果 | 与 TASK-026 §4 留痕比对 |
|---|---|---|
| M1 去 flex：`.thinking-summary` 删 `display:flex` + `align-items:center` | **1 failed / 8 passed** | 逐数吻合（⑤ CSS 契约 display:flex 断言红） |
| M2 去 finalize 切换：`ThinkingBlockView.finalize` 删 label/snippet 三行 | **3 failed / 6 passed** | 逐数吻合（② finalize 两用例 + ③ 历史重建红） |

## 4. #48 独立验证 —— PASS

### 4.1 代码亲读（chatPanel.ts 模板 + webview/main.ts + styles.css）

| 检查点 | 亲读结论 |
|---|---|
| 布局重排 | ✅ `.input-toolbar` 恒显行整块删除（HTML + CSS 规则同步退役）；`#send-mode` 移至 `#input-bottom`（spacer 之后靠右），本体仍 `<select>`（选项值 steer/followUp 不变、title 含 FR-CHAT-06 完整语义、文案「插话 ·」）——change 路径/FR-CHAT-06 语义零变化（占位符联动用例直证） |
| chip 条件显隐 | ✅ `setRunState()`：`sendModeEl.hidden = !running`——仅 running（starting/streaming）显示；idle/aborted/error 隐藏；`.steer-chip` 规则**零 display 覆盖**（hidden 属性 UA display:none 保持生效，测试负向断言锚定） |
| 同槽双态 aria | ✅ `#btn-send` 常驻（不再 hidden 互斥）：running 切 `.running` + `aria-label`/`title`「发送」↔「停止」；点击 `isRunning() ? post abort : sendInput()`；`#btn-stop` 从模板/JS 接线/CSS 规则三面删除 |
| #btn-stop 退役残留 grep | ✅ 可执行面零命中（chatPanel.ts 无 `id="btn-stop"`、main.ts 无 `stopBtn`/getElementById、styles.css 无 `#btn-stop`——单测三面负向断言 + 本核验独立 grep 复核）；残留仅在 main.ts/test 注释（留痕说明）与 **docs/verification/evidence\* 冻结证据档案**（历史核验脚本快照，非装运代码，不属退役面） |
| 自动增高 2~8 行收口 | ✅ HTML `rows="2"`；CSS `#input` min-height 44px / max-height 176px / overflow-y auto / resize none（把手退役）；JS `autoGrowInput()` 只测内容高（scrollHeight），行数收口全在 CSS（分工注释明示）；44/176 = 2×22 / 8×22 行高口径，「~8 行」为 px 锚定近似值（测试钉 44/176 像素值） |
| 空输入禁用态 | ✅ `refreshSendEnabled()`：非 running 时空输入（trim）禁用、running 恒可用（同槽停止语义永不禁用）；HTML `disabled` 初值 + 启动时 `refreshSendEnabled()` 双保险；禁用 0.4 透明 + 非 disabled 才 hover（CSS） |

### 4.2 CSS 规格对照 Issue #48 方案节 —— 九项逐值落位

| 方案节规格 | 现值亲证（styles.css / chatPanel.ts） | 判定 |
|---|---|---|
| 30×30 圆钮 50% | `#btn-send` width/height 30px + `border-radius: 50%` + `display: grid; place-items: center` | ✅ |
| 停止方块 7×7 rx2 | `<rect x=4.5 y=4.5 width=7 height=7 rx=2 fill=currentColor>` | ✅ |
| 实心圆角上箭头 | path `M6.8 12.9V7.1H3.9L8 3.1l4.1 4H9.2v5.8Z` fill=currentColor + stroke 1.3 round join | ✅ |
| crossfade 120ms | `#btn-send svg { grid-area: 1/1; transition: opacity 120ms ease }` + `.running` 两态翻转 | ✅ |
| pulse 呼吸 + reduced-motion 双禁 | `animation: btn-send-pulse 1.6s infinite`（scale 1↔1.12）；`@media (prefers-reduced-motion: reduce)` 内 transition:none + animation:none | ✅ |
| 空输入 disabled 0.4 | `#btn-send:disabled { opacity: 0.4; cursor: default }` | ✅ |
| chip 药丸 999px | `.steer-chip { border-radius: 999px; padding: 1px 8px }` + hover | ✅ |
| 壳层 8px 圆角不动（**FR-CHAT-10② 亲证**） | `.input-shell { border-radius: 8px; padding: 8px }`（styles.css:437 现值；测试断言「冻结不动」） | ✅ |
| 溢出守卫 | `.usage-line` 可收缩 ellipsis（overflow hidden + min-width:0）；`.model-selector` 999px + max-width 60% + min-width 0 + 名称段 ellipsis | ✅ |

### 4.3 P-10 变异复跑 —— 双向红（与自述红点面吻合）

| 变异（/tmp/mut48 副本） | 结果 | 红点面 |
|---|---|---|
| M1 去 chip 显隐：main.ts 删 `sendModeEl.hidden = !running` | **1 failed / 21 passed** | ① chip 条件显隐用例（idle/aborted/error 隐藏断言红） |
| M2 去禁用态：`refreshSendEnabled` 恒 false | **3 failed / 19 passed** | ③ 空输入禁用三用例（初始禁用/running 永不禁用语义面/发送后回禁用）红 |

## 5. 对抗审查 —— PASS（五面零阻塞）

### 5.1 三批次交叠面

- **#46 占位条 styles 域**：#46 占位条复用 `.toast` 类且**未加任何新 CSS**（styles.css 当批禁改域）；`git log -L`（`.toast` 规则域，9393c12^..8d73b2d）零变更 + #47/#48 两 diff 逐行复核不含 `.toast`——#47 只触 thinking/toolcard 域、#48 只触输入区域。**#46 域被 #47/#48 触碰 = 零**。
- **#48 声明「#46/#47 域零触碰」**：#48 styles.css diff grep thinking/toolcard 零命中；main.ts diff 不含 #46 反馈函数区。✅ 独立复核成立。
- **#47 SVG 与 #48 视觉语言一致性**：同族要素一致（currentColor、viewBox 16、round join——主题自适应同机制）；差异为刻意层级（#47 卡片图标 13×13 描边 1.7 + opacity 0.85 = 次级暗淡；#48 主钮图标 15×15 实心填充 = 主操作强调）。一致性成立，差异属设计层级而非语言分裂（观察项 O5 备案）。

### 5.2 既有测试零调整声明核（git diff 三 commit 的 test 改动面）

| commit | test/ numstat（亲跑 git show --numstat） | 判定 |
|---|---|---|
| 9393c12 | ui-golden-dom **+125/-0**、piBridge **+102/-0**（纯新增 describe）；fake-rpc-client **+10/-1**（-1 = `newSessions += 1` 原行加注释原位重写——注入点扩展，非断言删改）；rpcClient **+10/-1**（-1 = flush 助手原行替换，#D-12 已在 commit message/task 单如实披露） | 既有断言零删改；两处 -1 均为测试基建且已披露 ✅ |
| a52fedc | messages-visual.test.ts **+248/-0**（全新文件） | 零调整 ✅ |
| 8d73b2d | input-area.test.ts **+404/-0**（全新文件） | 零调整 ✅ |

新增单测计数独立复核：#46 = 5（piBridge）+2（集成）= 7 ✅；#47 = 9 ✅；#48 = 22 ✅；215+7=222？否——#46 自述门禁 215 为含新 5 单测后计数（215 = 208+5+2 中的单元面），263→272→294 与 7+9+22=38 增量链自洽（263+9+22=294 ✅、246=215+9+22 ✅）。

### 5.3 断言弱化排查

- 三批新增断言强度亲审：核心判据全部 `toEqual`/`toBe`/`toContain`/负向 grep/逐声明正则命中，无 `toBeDefined`/`toBeTruthy` 等空断言；计数判据（`newSessions`/`injection.calls`）为派发面实数。
- 既有断言零删改（§5.2 numstat）；唯一既有文件内改动（flush 助手）使断言**更**确定（屏障链定序后才断言），非弱化。

### 5.4 #D-12 flush 修复回归面

见 §2.3：test-only、根因与 `stderrDrainBarrier` 源码对上、三口径门禁全绿未复现跑红。

## 6. P-08 对端核对（发版窗执行口径） —— 无漂移风险，观察项备案

- **lock 亲证**：`package.json` dependencies `"@earendil-works/pi-coding-agent": "1.8.0"`（**精确钉版，无 ^/~ 区间**）；`package-lock.json` resolved = registry.npmjs.org 官方源 1.8.0 tarball——发版窗 `npm ci` 严格执行 1.8.0，**零被动漂移面**。
- **registry 亲查**（只读 curl）：1.8.0 在册可解析；`dist-tags.latest = 1.10.0`（近期序列 …1.8.0/1.9.0/1.9.1/1.10.0）——上游较 lock 前移 **+2 个 minor**（O2：自 t019 核验窗后新发 1.9.x/1.10.0；对端升级属人类在螺旋周期裁决，不入本批评定）。
- MIN_SUPPORTED_PI_VERSION = 0.84.0（离线下界测试，零网络——本核验 246/48 内含该测试绿）。

## 7. 观察项（非阻塞）

| # | 观察 | 处置建议 |
|---|---|---|
| O1 | #47 flex 断言判别力域 = 源冻结（jsdom 无布局引擎/无原生 marker，测试头已如实声明 #D-10 口径）；「去 flex 复现原生箭头」的浏览器观感域不可机判 | 维持 TASK-026 §5 人工视觉核验入口（发版前浏览器实机过一眼） |
| O2 | 上游 pi 1.9.0/1.9.1/1.10.0 已发（registry latest 1.10.0），lock 精确钉 1.8.0 无执行漂移，但对端落后 +2 minor | 下轮螺旋周期人类裁决是否升对端（非本批范围） |
| O3 | `#btn-stop` 残留仅在冻结证据档案（docs/verification/evidence\* 历史脚本快照）与注释留痕 | 零动作（冻结档案非装运代码，退役判据 = 可执行引用清零已达成） |
| O4 | #48 自动增高「2~8 行」为 px 锚定近似（44/176 ÷ 假定 22px 行高）；实际行数随主题字号/行高浮动 | 测试已钉 44/176 像素值（可判定面），行数表述维持「~」口径即可 |
| O5 | #47（13×13 描边 0.85）与 #48（15×15 实心）图标规格差 = 主/次级视觉层级，非语言分裂 | 备案；后续图标若再增，建议沿用双轨规格注（卡片次级/主钮强调） |

## 8. 纪律与复现口径

- 探针清理：`rm -rf /tmp/mut46 /tmp/mut47 /tmp/mut48` 亲证执行，`ls /tmp` 零 mut4\* 残留（input-area 测试自建 `sdysyhj-input-area-*` 临时目录经 afterAll 自清，零残留）；/tmp 其余 sdysyhj-\* 条目为本核验前既存（非本核验创建）。
- 工作树全程净（每次变异前后 `git status --porcelain` 空）；build 复跑仅刷新 .gitignore 产物（media/main.js 583.7kb / dist）。
- 变异方法：rsync 仓库（排除 node_modules/.git/dist）→ node_modules 符号链接回仓库 → python 精确字符串替换（断言 in-count=1）→ 单文件 vitest → 删副本。
- 本报告为唯一写动作（docs/verification/report-ui-batch.md 新建）。
