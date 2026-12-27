# 批 M 独立核验报告（56a01f9 · Issue #177 · TASK-083 计时显示秒表式连续流动）

- 核验角色：独立核验 Agent（fresh context，研发规范「测试 Agent·核验阶段」）
- 交付提交：**56a01f9** `feat(ui): #177——批 M 计时显示秒表式连续流动(TASK-083)`；基线 = `56a01f9^` = **9945034**（亲证 `git rev-parse`）
- 执行环境：`/tmp/sdysyhj-verify-r33/repo`（`git clone --no-hardlinks /data/workspace/Sdysyhj` + `checkout ready-for-verify-r33` + `npm ci`）；主仓只读零触碰
- 权威规格：Issue #177 正文（`api.github.com/repos/tecaccc/Sdysyhj/issues/177` 无 token 公共 GET 全文亲读——首次按仓库名 `Sdysyhj/Sdysyhj` 查得 404，依 package.json `repository.url` 改 owner `tecaccc` 后取得，正文全文复核在案）
- 核验日期：2026-12-28（HEAD 时点亲证：56a01f9 置于 9945034 之上，工作树洁净起步）

## 1. 总结论：**PASS**

#177 六项方案面（流动刷频升级 / 共乘单源驱动 / thinking 流动化 / 定格 snap 权威保持 / stalled 挂点随迁 / 降级面定夺留痕）与五项验收标准逐条亲证成立；门禁六项亲复跑全绿且与宣称同值（unit 1351 / integration 48 / 裸跑 1399 / tsc 0 / build / audit 0）；研发 3 轮 15 红变异全部复现吻合 + 自创 1 轮 2 红；三簿重锚 diff 亲读全部为合法演化零放宽；#176 域零触碰亲证。0 项阻塞缺陷，3 项非阻塞观察见 §6。

## 2. 门禁亲复跑（清单 A；全部在 /tmp 克隆内亲跑）

| 门禁 | 命令 | 宣称 | 亲跑值 | 结果 |
|---|---|---|---|---|
| typecheck | `npx tsc --noEmit` | tsc 0 | exit 0 零错误 | ✅ |
| build | `npm run build` | 成功 | esbuild host+webview 成功（media/main.js 1.3mb） | ✅ |
| unit | `npm run verify:unit` | 95 文件 1351 例 | **95 文件 / 1351 passed**（40.95s） | ✅ |
| integration | `npm run verify:integration` | 8 文件 48 例 | **8 文件 / 48 passed** | ✅ |
| 裸跑 | `npx vitest run` | — | **103 文件 / 1399 passed**（95+8=103、1351+48=1399 算术自洽；vitest include `test/**` 亲读在位） | ✅ |
| audit | `npm audit` | 0 | **found 0 vulnerabilities** | ✅ |

变异还原后终态复跑：unit 全量再度 **1351 全绿**（零仓库污染亲证）；时序敏感新簿 `messages-flowtime` 本轮 3 连发全绿（研发宣称连跑 10 次口径一致性侧面印证）。

## 3. 核心面深验（清单 B）——逐条亲证（锚点亲读 + 行为亲验双轨）

### 3.1 流动语义（Issue 验收 1）
- **频率定值**：`motion.ts:42` `export const ELAPSED_FLOW_TICK_MS = 100;` 亲读在位（定值研发留痕注释 33-41 行完整：0.1s 精度 × 10Hz = 每拍必变位判据）。
- **旧常量退役零残留**：自写剥注释脚本独立复核（非借用测试内 stripComments）——`messages.ts` 可执行源 `TOOL_ELAPSED_TICK_MS|THINKING_TICK_MS` 残留 **0**、`setInterval(` 恰 **1**、`clearInterval(` 恰 **1**；`motion.ts` 同查全 0（注释性提及不算残留，测试判据同口径）。
- **jsdom 时序推进流动断言**：新簿 ① 两例亲跑绿（工具卡 500ms 窗 ≥3 变化且强断言恰 5 拍递进 0.1→0.5s；thinking 首秒「思考中…」→ 1.0→1.5s 每拍变位）。
- **独立探针加验**（自创非交付簿，跑后即删）：50ms 子步扫描 400ms 窗得显示序列 0.0/0.1/0.1/0.2/…/0.4——恰 5 个不同显示位、逐段 0.1s 量化恒定、单调无回退无跳档（500ms 阶跳形态 = 全窗 ≤2 位即被此判据拦截）；另 10s 长程 50ms 子步 × 200 扫描零跳档。探针 4/4 绿。

### 3.2 单源驱动（Issue 验收 2；方案 1「驱动必须共乘单源」）
- **订阅集机制**：`messages.ts:166` `FlowTickSubscriber` 接口 + `:172` `flowSubscribers = new Set` + `:175-176` ticker 句柄/域锚 + `:201-208` `flowSubscribe`（幂等入册 + 惰性起表）/`flowUnsubscribe`（末订阅停表）亲读在位。
- **惰性起停**：`flowTickerEnsure`（:183-188）首订阅起表、同域句柄在表幂等零动作；`flowTickerStopIfIdle`（:194-197）零订阅即 clearInterval；**计时域锚** `flowTickerArmedWith === setInterval` 域引用校验（跨 fake/shim 计时域旧句柄死亡自动作废重挂——注释语义与实现一致亲读）。
- **消费面入册**：`ThinkingBlockView`（:548 implements；:614 `startLiveTimer` → flowSubscribe；:652 `stopTiming` → flowUnsubscribe）+ `ToolCardView`（:745 implements；:920 `refreshElapsed` running 态入册；:950 `stopTick` 退订）——两类实例共享同一 Set 亲证。
- **≥3 并发共享一 ticker 断言**：新簿 ② 双锚亲跑绿——4 并发卡 `vi.getTimerCount()` 恰 1、全员定格归 0；spy 注册计数 3 卡+thinking+扩容 2 卡恰 1 次 `setInterval(delay=100)` 注册、复活重起表第 2 次。独立探针 P2：**6 实例（5 卡+1 thinking）→ 恰 1 个 delay=100 注册** + 五卡同拍同值同步亲证。
- **实例级 interval 变异面复现**（研发 B 轮红+泄漏自证）：见 §4 MUT-B——3 红 + Worker **SIGABRT heap OOM**（实例级 interval 悬挂长鸣内存爆炸 = Issue「并发卡爆炸面」警示的实证形态）亲见。

### 3.3 thinking 标签流动化（方案 3）
- **0.1s 参数化**：`messages.ts:630` `d("thinking.elapsedLive", { n: seconds.toFixed(1) })` 亲读在位（toFixed(1) 恒一位小数、防 .0 尾零丢失注释）；`formatElapsed`（:243）`(ms/1000).toFixed(1)` 精度零变化仅注释重锚。
- **i18n CLDR 纯模板键安全**：`i18n.ts` 亲读——键表 :26-27 `thinking.elapsedLive/elapsedDone`；zh-CN 包「已思考 {n} 秒」「思考了 {n} 秒」、en 包 "Thinking for {n}s"/"Thought for {n}s" **均为纯字符串条目（非复数记录）**；`d()` 实现路径：string entry → `interpolate`（`{n}` → String(params.n)），**不经 pluralCategory 选形**——十进制字符串参数安全亲证；复数键（`thinking.chars` one/other）仍整数 count 选形、插值层零触碰。行为面由新簿 ⑤ 第 4 例（zh/en 双语 + 复数键回归）亲跑绿兜底。
- **定格词形整数零回退**：`elapsedDone` 两消费点 `Math.round(frozenMs/1000)`（:681 adoptTiming、:737-738 finalize）亲读在位；motion-batchM4 定格族断言 `思考了 5 秒` 字符串零改动（diff 仅尾注释）亲证。

### 3.4 定格 snap 权威保持（方案 4；验收 3）
- **三停摆分支退订**：`refreshElapsed`（:902-922）三分支亲读——无时源（startAt null :904）/已定格（frozenMs non-null :909）/新终态化（设 frozenMs + stopTick :914）均退订；外加脱离文档自退订分支（tick 体 :936-938——既有「唯一运行期泄漏面」语义保持）。
- **跨终稿交接**：`ToolCardView.captureTiming`（:864-865 采集即停表）/`adoptTiming`（:858-860 回填 + refreshElapsed：frozen 续显 frozenMs、running 重新入册）；`ThinkingBlockView.freezeTiming`（:662-669 capture/收养/finalize 三路径共源 + #176 charSmooth.snap 同点保留）/`captureTiming`/`adoptTiming`（:672-682 定格词形回放）亲读在位。
- **行为亲验**：新簿 ③ 两例绿（拍间定格 1.2s 常驻零漂移零复活 + getTimerCount 0；thinking「思考了 1 秒」#163 Math.round 口径 + 终稿后零变化）；独立探针 P4 亲验 finalize 采集冻结于拍间 t=1370 → frozenMs 权威 1.4s（#53 toFixed 舍入，基线零改动亲证）+ 终稿视图 5s 推进零漂移。

### 3.5 stalled 随迁（方案 5；验收 4）
- **阈值语义零变化**：`TOOL_STALLED_AFTER_MS = 30_000`（:158）diff 亲读**该行零增删**；判定点 `refreshStalled`（:942）`Date.now() - lastActivityAt >= TOOL_STALLED_AFTER_MS` 语义不变；恢复自清（新活动置 lastActivityAt + stalled=false :848-852）在位。
- **挂点随迁**：`refreshStalled()` 现驻 `tick()` 体（:939）与 refreshElapsed 同拍双驱动——亲读 + 新簿 ⑤ 结构锚（tick 体双驱动断言）+ ④ 行为例（30s 无输出「无响应」且 elapsed 30.0s 继续流动至 35.0s、新输出自清回「进行中」）亲跑绿；M3b 簿 stalled 判据 `TEST_EXPECTED_STALLED_MS = 30_000` 零变化亲读。

### 3.6 #176 域零触碰
- `git diff 9945034 56a01f9 -- webview/render/messages.ts` 逐行 grep：**charSmooth/setTarget/snap()/advance()/isSettled/scheduleCountRefresh 相关行零增删**（非重叠改动亲证）。
- 在位亲证：`charSmooth` 构造（:561-563）、`advance`+floor 显示（:643）、追赶节流自续（:645）、freezeTiming 内 setTarget+snap（:664-665）、appendDelta setTarget（:687）全部原样。

### 3.7 降级面（方案 6——研发定夺留痕口径）
- 定夺留痕亲读：motion.ts:33-41 注释——隐藏 tab 流动继续、不挂 #143 式可见性门控（信息显示域口径同 #176）；interval 后台浏览器原生节流（≥1Hz）天然降档；每拍显示值 = `Date.now()` 差值重算（非累计增量）→ 显形首拍即权威值零漂移自愈。**留痕成立**（真机节流行为不可 jsdom 验证——残余风险已留痕，见 §6）。

## 4. 变异自证亲做（清单 C；/tmp 备份→变异→定向跑→还原，逐轮 sha256 核证）

基线指纹：`motion.ts` = `20960e87…cb76be`、`messages.ts` = `8d6e72a6…f3d945`（备份于 /tmp/sdysyhj-verify-r33/backups，每轮还原后 sha256 逐一比对这个值）。研发宣称 3 轮 15 红——**全部复现 + 自创 1 轮**：

| 轮 | 变异 | 亲跑红 | 与宣称比对 |
|---|---|---|---|
| MUT-A（复现） | `ELAPSED_FLOW_TICK_MS` 100→500（motion.ts） | **10 红**：flowtime 7（① 工具卡+thinking 流动窗、② 双计数、③ 双定格、⑤ 频率定值锚）+ toolcards 3（注册粒度/定格清理/历史重放计数） | **逐项吻合**（宣称 flowtime 7 + toolcards 3） |
| MUT-B（复现） | `flowSubscribe` 追加实例级 `setInterval(subscriber.onFlowTick, 100)`（messages.ts——单源摘除×N 回退形态） | **3 红**（② 定时器计数、② 注册计数、③ getTimerCount）+ **Worker SIGABRT（heap OOM）**——泄漏自证亲见 | **逐项吻合**（宣称 3 红 + SIGABRT 泄漏面） |
| MUT-C（复现） | `seconds.toFixed(1)` → `Math.floor(seconds)`（messages.ts——thinking 流动摘除） | **2 红**（① thinking 流动窗、③ thinking 流动态值） | **逐项吻合** |
| MUT-D（**自创**） | `tick()` 体删除 `this.refreshStalled()`（messages.ts——stalled 挂点摘除） | **2 红**（④ stalled 行为例「30s 无输出未转无响应」+ ⑤ 挂点随迁结构锚「tickBody 不含 refreshStalled」） | 自创轮——证明挂点随迁有可拦守卫 |

每轮定向跑后立即还原并 sha256 核证对上基线指纹；还原后 flowtime 簿 11/11 绿 + 终态全量 unit 1351 绿复跑。合计亲做 4 轮 **17 红**，Issue 验收 5 两个示例方向（刷频回退→流动红、单源摘除→计数红）双双亲见兑现。

## 5. 对抗回归（清单 D）

- **新簿 11 例全文亲读 + 亲跑绿**：`messages-flowtime.test.ts`（①×2 ②×2 ③×2 ④×1 ⑤×4 = 11）；P-18 纪律亲读（TEST_EXPECTED_* 测试侧字面量锚定、不 import 被测常量作判据）；afterEach 订阅归零纪律亲读（模块级订阅集跨例卫生）。
- **三簿重锚 diff 亲读——全部合法演化零放宽**：
  - `messages-toolcards.test.ts`（3 hunks）：④ 头注/describe/判据字面 500→100（#177 刷频契约重锚——阶跳即红语义保持）+ test 1 收尾增终态化两行（订阅卫生；定格断言同值兑底零新增语义）；
  - `render-content-batchM3b.test.ts`：`TEST_EXPECTED_ELAPSED_TICK_MS` 500→100 + `*4`→`*20`（同为 2s 正常运行态）；**stalled 30_000 零变化**；
  - `motion-batchM4.test.ts`：THINKING_TICK_MS import 退役 → 测试侧字面量驱动（P-18 强化）；进行态期望 1/3 秒 → 1.1/3.1 秒（0.1s 位流动化合法演化）；**定格族「思考了 5 秒」断言字符串零改动**（仅尾注释）。
- **基线算术亲证**：`git ls-tree 9945034 test/unit` = **94** 文件、HEAD = **95**（+1 新簿）；宣称 1340+11=1351 口径自洽。
- **全量绿**：unit 1351（变异前后两度）+ integration 48 + 裸跑 1399，全部亲跑。
- **独立探针**（§3）：自创 4 例（0.1s 量化序列 / 6 实例恰 1 ticker / 首秒守卫+长程无跳档 / 拍间定格权威）终态 4/4 绿；探针 2 版修正中 3 处初红均经源码亲读裁定为**探针假设错误**（首秒词形守卫 seconds<1 正是 #163 语义；finalize 收养/重放路径块序须与流式一致；#53 toFixed 舍入 1.37→"1.4" 基线零改动），**非交付缺陷**——裁定过程即核验证据。

## 6. P-08 对端核对 + 偏差清单 + 残留风险（清单 F）

- **P-08**：`npm audit` = **0 vulnerabilities** ✅；零新依赖亲证 = `git diff 9945034 56a01f9 -- package.json package-lock.json` **空 diff** ✅；`npm view @earendil-works/pi-coding-agent version` = **1.12.0**（registry 亲测）vs 在册 lock **1.8.0**——在册已知滞后面（上轮 batch113 观察 1.11.0 → 本次 1.12.0 为上游自行漂移，与本批零依赖改动无关，非新跳变责任面）。
- **非阻塞观察 3 项**：
  1. **thinking 视图无 finalize 直接丢弃（会话中途清场极端路径）订阅残留**：`ThinkingBlockView.onFlowTick → refreshLiveElapsed` 无 isConnected 自退订面（ToolCardView 有）。与既有 #164 per-instance interval 行为**同构**（原 interval 同样悬挂）——非本批引入、研发任务单 §4 残余风险已留痕；常规 finalize/captureTiming 停摆覆盖。建议后续批收编（探针 P2 未覆盖此极端路径，留痕不计 FAIL）。
  2. **降级面（真机隐藏 tab 节流）留痕即定夺**：jsdom 无法验证真机 Chromium 节流/深度节流行为——Issue 方案 6 措辞即「研发定夺留痕」，注释留痕完整成立；真机显形自愈（每拍 Date.now 重算）机制面已由实现亲读确认。
  3. **npm view 上游 1.8.0 vs 1.12.0**：在册已知滞后（非本批引入），沿用既往报告口径留痕。
- **偏差**：无（宣称与亲证零分歧；唯一口径差 = Issue GET 首试 owner 名 404 → 依 repository.url 修正，属核验侧路径修正非交付偏差）。

## 7. 纪律自证

- 主仓 `/data/workspace/Sdysyhj` 只读（仅 clone 源）；全部执行在 /tmp 克隆内；4 轮变异均 /tmp 备份→改→定向跑→还原、逐轮 sha256 核证（基线指纹两值全程未变，终态 `git status` 洁净）。
- 禁平台写操作：仅公共只读 GET（无 token）；唯一写产物 = 本报告。
- 研发自述（commit 报文/任务单）全部按宣称处理——所有数字（1351/48/1399/10 红/3 红+SIGABRT/2 红/11 例/94+95 文件）均亲跑或亲读取得，未采信任何未复跑值。

## 8. 关键计数汇总

| 项 | 值 |
|---|---|
| 门禁 | tsc 0 / build ✅ / unit **95 文件 1351** / integration **8 文件 48** / 裸跑 **103 文件 1399** / audit **0** |
| 新簿 | messages-flowtime **11 例**（3 连发 + 全量轮全绿） |
| 重锚簿 | 3 簿 diff 亲读合法（toolcards/M3b/motion-batchM4），定格族与 stalled 判据零放宽 |
| 变异 | 复现 3 轮（10+3+2=15 红，逐项吻合宣称）+ 自创 1 轮（2 红）= **4 轮 17 红**，逐轮 sha256 还原核证 |
| 探针 | 自创 4 例 4/4 绿（0.1s 量化/单源 6 实例/首秒守卫/定格权威） |
| 锚点 | ELAPSED_FLOW_TICK_MS=100（motion.ts:42）；可执行源旧常量残留 0；setInterval/clearInterval 恰 1/1；TOOL_STALLED_AFTER_MS=30_000 行零增删；#176 域 diff 零触碰 |
| P-08 | audit 0；零依赖 diff；npm view 上游 1.12.0 vs lock 1.8.0（在册滞后） |
| 结论 | **PASS**（0 阻塞 / 3 非阻塞观察） |
