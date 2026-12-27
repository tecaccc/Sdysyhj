# 批 L 独立核验报告（cede92c · Issue #175/#176 · TASK-081/082）

> 核验角色：独立核验 Agent（研发规范「测试 Agent·核验阶段」，fresh context）。
> 交付 = cede92c（`feat(ui): #175/#176——批 L 菜单信令重设计+计数线性插值双连`）；基线 = cede92c^（a0794c6）。
> 执行域：/tmp/sdysyhj-verify-r32/repo（`git clone --no-hardlinks` + `ready-for-verify-r32` 检出 + `npm ci`）；主仓零触碰；平台零写操作（Issue #175/#176 正文 = 无 token 公共 GET 双张全文复核）。
> 纪律执行：全部命令亲跑、锚点亲读；变异 = /tmp 备份→改→定向跑→还原，逐轮 sha256 核证零漂移；研发自述（任务单/commit 报文）一律当宣称，逐条独立复现。

---

## 1. 总结论：**PASS**

**判据**：权威规格（Issue #175/#176 正文验收标准）逐条兑现且经独立亲证；六道门禁亲复跑全绿（集成负载窗闪红项经基线同条件复现判负载敏感非代码回归，P-23 ① 口径）；变异自证 9 轮真变异全红（研发 7 轮复现 + 自创 2 轮含两枚必做方向）+ 1 轮假阳性探针恒绿；对抗回归六簿全绿 + 全量裸跑双绿；零新依赖、零协议面、写域与宣称一致。发现 3 处轻微文档口径偏差（详见 §7，均不构成缺陷）。

---

## 2. 门禁亲复跑（清单 A）

| 门禁 | 命令 | 亲跑结果 | 判读 |
|---|---|---|---|
| typecheck | `npx tsc --noEmit` | 0 错误 | ✅ |
| build | `npm run build` | 成功（host + webview bundle） | ✅ |
| unit | `npx vitest run test/unit` | **94 文件 1340 例全绿**（与 commit 宣称一致） | ✅ |
| integration | `npx vitest run test/integration` | **8 文件 48 例**：净态多轮全绿；满载窗间歇闪红 1 例 | ✅（P-23 ① 口径，见下） |
| 裸跑 | `npx vitest run` | **102 文件 1388 例全绿 ×2 轮**（1340+48） | ✅ |
| audit | `npm audit` | **0 vulnerabilities** | ✅ |

**集成闪红项判定（独立复现，非采信自述）**：闪红用例 = `ui-golden-dom.test.ts > golden-timing-interleave E2E DOM 回放 > 外部修改横幅出现→刷新消失→零复发`，报错 `waitFor 超时：刷新确认 toast`。我在 cede92c 连跑 13 轮全量集成：4 轮闪红（约 31%）；随即在**基线 cede92c^**（git worktree 只读导出）同条件连跑 14 轮：**5 轮同用例同报错闪红**——基线先行存在，非本批引入。单文件定向跑双态各 10/10 绿。该用例消费面亲读：外部修改横幅 + 刷新 toast，**零 usage/thinking/菜单面消费**。按 P-23 ①：净态绿 + 负载红 = 负载敏感非代码回归。研发任务单「HEAD 基线同条件复现同红」宣称获独立证实。

---

## 3. Issue #175 核心面深验（清单 B）——逐条亲证

| 正文案 | 亲证 | 结论 |
|---|---|---|
| ① 容器恢复全不透明（摘 opacity、保留 cursor:wait） | `styles.css:2782-2784` `.model-menu.running { cursor: wait; }` 亲读——`opacity: 0.62` 声明摘除；`.model-menu` 基座（:1334）零 opacity 声明；全 css 域 grep 无第三处菜单容器压暗 | ✅ |
| ① 钮面零触碰对照 | `#model-selector.running`（:1494-1497）保持 `cursor: wait; opacity: 0.62;` 原样在位（A-② 钮面域——Issue 本体仅菜单容器域） | ✅ |
| ② 显式提示行 + 同源双挂点 | `modelMenu.ts` 亲读：build（:285-290，`d("model.menu.lockedNote")` 单源）+ mount 幂等（:293-297）+ unmount（:300-302）；**mount 调用恰 2 处**（:311 applyModelMenuLockState 翻转挂点 / :394 renderModelMenu 渲染挂点）**+ unmount 恰 1 处**（:312）——全仓 grep `model-menu-locknote` 仅 modelMenu.ts+styles.css，**零第三挂点分叉** | ✅ |
| ② 焦点保零重渲染 | 翻转挂点路径亲读：仅就地挂/摘 + 行级 aria/class 更新，不调 renderModelMenu；新簿断言 `document.getElementById("model-search")` 节点同一性（零重渲染）亲见且全绿 | ✅ |
| ② i18n zh/en 双包 + d() 单源 | 键表 `:46` + zh `:96`「回复进行中，暂不能切换模型」（正文原文案逐字一致）+ en `:139`；**独立行为验证**（node strip-types 直载 i18n 模块亲跑）：`d("model.menu.lockedNote")` 缺省 = zh 文案，`setLocale("en")` = en 文案，回切复位 ✓；两包按 KEY_INDEX 定位对齐亲证 | ✅ |
| ③ 行级锁定保持 | `.model-item-locked`（:1455，opacity .62 + cursor default）原样；applyModelMenuLockState 行循环 diff 零触碰（modelMenu.ts diff **纯增量**——git diff 亲算零删除行）；pin 钮 aria-disabled（:648）保持 | ✅ |
| ④ 点击守卫 + toast 零变化 | `selectModelItem`（:178-180）isRunning 短路 + `d("model.menu.lockedToast")` 亲读在位零改动；guard/keyboard 既有套件全量绿回归 | ✅ |
| 验收 4 变异 ≥1 红 | 见 §5：M3/M4/M2/O1 四轮全红 | ✅ |

**验收 1 判据口径独立复核（发现 1 处口径偏差，不构成缺陷）**：任务单以「jsdom 计算值不可见」为由采用源契约代理判据（剥注释后基座/运行态零 opacity 声明 → 计算值 1）。我注入探针实测：**jsdom 在样式表入 DOM 时可读计算 opacity**（`getComputedStyle` 返回 "0.62"）；本测试体系的真实盲点 = 面板 CSS 经外部 `<link>` 装载、jsdom 不拉取外源样式 → 测试 DOM 上计算值恒空。结论：**代理判据选择正当且更强**（声明级回归即红），但任务单归因措辞不精确（「jsdom 计算值不可见」应为「外源样式未装载故计算值不可断言」）——记 §7-③。

---

## 4. Issue #176 核心面深验（清单 C）——逐条亲证

**① smoothCounter.ts 纯逻辑（零 DOM 零定时器亲读 + node 独立驱动 9 组场景）**：
- 追赶公式 `chaseMs = clamp(|Δ|/rate, 400, maxChaseMs)` 三档合一亲算亲证：+230@0.2 → 1150ms（速率封顶档，步进 8→108→208→238）；小增量 → 400ms 固定档（半程 50% 精确）；特大增量 10000 → 封顶 2400ms；**p≥1 赋值落值目标——零浮点残差亲证**（`display === target` 严格相等）；中途重定目标自「最近已显示值」续追（100→240→380 亲算）；同刻 advance 幂等；reset 空态不杜撰 0 起点（下一已知值首值即达）；maxChaseMs≤0 直跳档（变异探针面）在位。
- 新簿 17 例逐例亲读：判据 P-18 合规（`TEST_EXPECTED_CHASE_MIN_MS=400`/`RING_CHASE_MS=400`/文案「108 字符」/dashoffset「91/87/83/79/75」全测试侧字面量独立锚定；实现常量 `THINKING_COUNT_REFRESH_MS` 仅作驱动输入；`SMOOTH_CHASE_MIN_MS` 作被钉对象非判据输入）。

**② thinking.chars 消费（messages.ts 亲读 + 既有簿零回退）**：appendDelta → setTarget 权威突发；节流刷新体改渲 `Math.floor(advance())` 显示值 + **追赶未达重挂同一节流句柄自续**（#164 500ms trailing 节流机制保持、零新增定时器）；jsdom 时序断言亲读：+230 后 108 → 208 → 238 **分多步非一步跳达**；**freezeTiming 定格 snap**（setTarget+snap）——finalize/收养（completeForAdoption）/采集（captureTiming）**三路径共源**亲数（:614/:659/:672 恰三处调用）；既有 motion-batchM4「8 字符/10 字符」终值簿零触碰（git diff 亲证）+ 40/40 绿 = #164 既有终值语义零回退。

**③ usage 弧消费（main.ts 亲读）**：`usageArcCounter`（0.5 百分点/ms + 400ms 上限——弧值域恒落固定档，定夺留痕在码注）+ `renderUsageArc` 弧视觉三属性（dashoffset/aria-valuenow/tier）随显示值单源 + rAF 帧自续环（`scheduleUsageArcChase` 静止即自停；弧追赶域剥注释零 setInterval/setTimeout 亲 grep）；回落/非运行态/同值幂等/空态 → 立即 snap（`setRunState` 的 `wasRunning && !running` 分支挂 `refreshUsage` 单源重渲染 = 定格挂点）；空态 `reset + cancelUsageArcChase` 撤销在途帧、不杜撰 0。**title/aria-valuetext 恒权威口径**亲读：valuetext 全量描述与 `usageEl.title` 三行聚合均写真实 `totalTokens`（新簿断言追赶中途即呈权威 25%/50,000 非显示值 9%）。

**④ 全仓增值面盘点（验收 5——grep 亲复核无遗漏）**：全 webview `textContent =`/`title =`/`aria-valuenow`/`stroke-dashoffset` 数字更新族逐面过目——接入 2（thinking.chars / usage 弧）= 正文诊断两跳变面；豁免 7 判合法（时间计数 2 面天然线性、title/valuetext/信息卡权威数据口、静态一次性计数 chip/badge、离散队列计数 排队/草稿/未读/shell 段、终态定格 shell 耗时/时间戳）；不适用 1（流式正文文本非计数）。**未发现第三跳变面**（`sd-progress-indeterminate` 为无数字装饰面、format.ts usage 卡明细属豁免 5 权威数据口——均正确落盘外）。

**⑤ #157 门控不适用判读（亲证）**：全仓 grep `motionEnabled()` 消费点 = main.ts:1237（#167 输入框高度缓动·装饰面）+ motion.ts 自身 reveal 门（:103/:141/:179）——smoothCounter/messages 消费面/main 弧面**零 motionEnabled 消费**；新簿零 matchMedia 桩（jsdom 缺省即门控判「关」态下数值仍线性追赶的行为锚）。判读合法：数值插值属信息可读性域。

---

## 5. 变异自证亲做（清单 D）——9 轮真变异 + 1 探针，逐轮 sha256 核证

协议：/tmp 备份快照 → 变异 → 定向跑 → 还原 → sha256 与原值比对（**10/10 轮全部 MATCH 零漂移**，工作树终态 0 脏文件）。

**研发宣称复现（7 轮）**：

| 轮 | 变异（研发宣称 → 我实测） | 结果 |
|---|---|---|
| M3 (#175) | 容器压暗回填 `.model-menu.running` 复加 `opacity: 0.62`（宣称红 2） | **红 2**（新簿容器契约 + batch-b 重锚契约）✅ |
| M4 (#175) | zh 包文案错字（宣称红 3） | **红 3**（渲染挂点文案/翻转挂点文案/源码锚 i18n 文本）✅ |
| M2 (#175) | 翻转挂点两行摘除（宣称红 2） | **红 2**（翻转挂点行为 + 源码锚 mount 计数 2→1）✅ |
| M-A (#176) | `THINKING_CHARS_SMOOTH_MAX_MS` 2400→0 追赶窗坍缩直跳（宣称红 2） | **红 2**（+230 多步 + 定格中途值）✅ |
| M-D (#176) | 字符速率 0.2→2.0（115ms 窗 < 500ms 采样 = 单步）（宣称红 2） | **红 2**（同两例）✅ |
| M-B (#176) | setRunState 去 refreshUsage 定格挂点（宣称红 2） | **红 2**（弧零漂移 + 结构锚）✅ |
| M-F (#176) | advance 追赶公式摘除直跳目标（宣称红 8） | **红 10**（纯逻辑 5 + thinking 2 + usage 3）——**实测红数超宣称**（方向有利，记 §7-②） |

**自创变异（2 轮，含两枚必做方向）**：

| 轮 | 变异（自主设计，与研发轮不同形） | 结果 |
|---|---|---|
| O-1 (#175 必做：提示行挂载破坏) | `mountModelMenuRunningNote` 函数体改早退 no-op（调用点原样保留——与研发 M1/M2 摘调用点不同形，击穿「源码锚恒绿但行为失效」面） | **红 3**（渲染挂点/翻转挂点/en 文案三行为例；源码锚正确保持绿——字符串锚不救活行为失效，行为簿承载该面） |
| O-2 (#176 必做：snap 摘除定格滞留) | `refreshUsage` else 支支 `usageArcCounter.snap()` 摘除（与研发 M-B 摘 setRunState 挂点不同形——回落/非运行态路径定格滞留） | **红 2**（定格 snap 弧滞留中途值 41% 不落权威 95 + 回落 snap 滞留 25% 不落 3）——Issue 验收 4「snap 摘除 → 定格滞留红」字面兑现 |

**假阳性探针（1 轮）**：M5——`opacity: 0.62` 仅写入规则内注释 → **22/22 恒绿**（剥注释判据口径的反证成立，注释提及不误判——与研发宣称一致）。

汇总：9 轮真变异**全红**（研发 7 复现 + 自创 2），探针恒绿反证；远超两 Issue「变异 ≥1 红」验收下限。

---

## 6. 对抗回归（清单 E）——两新簿 + 四重锚簿 + 全量

- **两新簿 + 四重锚簿定向连跑**：`model-menu-running-note + smooth-counter + webview-batch-b + webview-split-guard + visual-spacing + visual-typography` = **87/87 全绿**。
- **四重锚簿 diff 逐行亲读判合法（非放宽）**：
  - `webview-batch-b`：旧 `opacity:\s*0\.62` 断言 → 剥注释后 `.model-menu.running` **零 opacity 声明**断言——Issue 本体即退役该声明，属规格演化的合法重锚；类状态机断言（挂/摘）保持。
  - `webview-split-guard`：MODEL_MENU_LINES 776→807 / MAIN_TS_LINES 2916→2976 / 总数 5024→5055→5115 分层重锚。**守恒亲算**：`wc -l` 实测 2976+670+292+807+370 = **5115** 与 pin 精确一致；两并行批 pin 分层共存（#175 的 807 与 #176 的 2976/5115 互不覆盖）。
  - `visual-typography` font-sm 39→40 / `visual-spacing` space-sm 41→42：`.model-menu-locknote` 恰新增 font-sm/space-sm 各 1 消费（styles.css 亲读）——增量与重锚严格对应。
- **全量绿**：unit 94/1340、裸跑 102/1388 ×2；基线核数亲证（cede92c^ = 92 文件 1316 例）→ 批增量 = 恰 2 新簿 24 例（7+17），零既有例删除/改写（diff 亲证四锚簿仅重锚行）。

---

## 7. P-08 对端核对 + 偏差清单 + 残留风险（清单 F）

**P-08 亲跑**：`npm view @earendil-works/pi-coding-agent` → registry latest **1.12.0**；本仓 lock = **1.8.0**（先行存在的版本差，非本批域——cede92c 零 package.json/package-lock 触碰亲证，**零新依赖成立**）；`npm audit` = **0 vulnerabilities**。

**偏差清单（3 处，均轻微不构成缺陷）**：
1. **TASK-082 §1 行数笔误**：smoothCounter.ts 记「134 行」，实测 136 行（commit stat 亦 136）。纯文档计数笔误。
2. **#176 变异红数低估**：M-F 轮研发记「红 8 例」，实测红 10 例（纯逻辑 5+thinking 2+usage 3）——低估方向有利（覆盖更广非更窄），宣称总量 21 对应实测口径应为 23。
3. **jsdom 盲区归因措辞不精确**（见 §3 末）：代理判据选择正当，但「jsdom 计算值不可见」的真实机理是「外源样式表未装载」，探针证明 jsdom 本身可计算入 DOM 样式的 opacity。

**残留风险**：
- 集成 `golden-timing-interleave` 负载窗闪红（约 3/4 概率域、基线同形）——存量负载敏感面非本批引入；建议后续批按 P-23 ② 处置（拆分或显式 testTimeout + 注记）。
- 弧插值 rAF 帧驱动在真机隐藏窗的行为（rAF 停摆→恢复后一次性落值）为 jsdom 不可见残差——本批以纯逻辑 node 亲证 elapsed 超窗 p=1 精确落值，真机视觉面归 MANUAL 兜底口径（与任务单注记一致）。
- pi 包 lock(1.8.0) vs registry(1.12.0) 版本差为存量域，超出本批核验面，留发版窗 P-08 处置。

---

## 8. 关键计数汇总

- 门禁：tsc 0 / build ✓ / unit 94F·1340T / integration 8F·48T（净态）/ 裸跑 102F·1388T ×2 / audit 0。
- 基线核数：cede92c^ unit = 92F·1316T（批增量恰 +2 簿 +24 例）。
- 新簿：#175 簿 7 例 / #176 簿 17 例（grep 亲数）。
- 变异：9 轮真变异全红（研发复现 7：M3=2,M4=3,M2=2,MA=2,MD=2,MF=10,MB=2；自创 2：O-1=3,O-2=2）+ M5 探针 22/22 恒绿；10/10 轮 sha256 还原核证零漂移。
- split-guard 守恒：2976+670+292+807+370 = 5115（亲算亲测）。
- 增值面盘点：接入 2 / 豁免 7 / 不适用 1（grep 亲复核无第三跳变面）。
- 挂点锚：mount 恰 2 / unmount 恰 1 / freezeTiming 恰 3 路径 / motionEnabled 新面消费 0。
- i18n：键 +1（model.menu.lockedNote），zh/en 双包对齐经 node 独立行为验证。
