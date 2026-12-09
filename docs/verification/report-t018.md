# TASK-018 修复批次独立核验报告（#D-09/#D-10 → Issue #35/#36）

> 核验对象：TASK-018 修复批次 `e140193`（fix(ui): #D-09/#D-10——流式正文 rAF 节流 + 工具卡定宽），任务单 docs/tasks/TASK-018-file-ui-issues.md §5
> 核验者：独立核验 Agent（fresh context，不采信研发自述；commit message 与任务单仅作线索）
> 核验时点：2026-12-09 10:54–11:02（本机）｜核验基线 HEAD = `e140193`，工作区净（核验窗口内轮内并行出现第 24 轮审查会话写入并 commit `7dc21a6`（仅 docs/review/** 两文件，代码面与 e140193 逐字节相同——`git diff --stat e140193 7dc21a6 -- webview/ test/ src/` = 空亲证），不属本核验写权限、未触碰）
> 核验方式：门禁六项亲复跑 + #D-09 代码亲读 + 集成 rAF 路径双向探针（polyfill 摘除 / 标记抛错）+ 变异自证复跑（父本 `3113c77` 原文回退 → 红 → 还原 → 绿，md5 闭环）+ #D-10 CSS 亲读 + flex 语义推理 + 对抗审查（过时注释/测试 shim 非确定性/断言弱化扫描）
> 纪律：唯一写权限 = 本报告；探针 /tmp 用后已清理（`rm -rf /tmp/t018-verify` 亲证）；全程零源码改动残留（`git diff --stat -- webview/ test/ src/ docs/verification/` = 空）；禁平台操作（未执行）
> 结论口径：任何一项实质 FAIL 即批次 FAIL；边缘疑点列观察项不阻塞

## 结论：**PASS**

TASK-018 修复批次在本仓面独立证实成立。#D-09：`TextBlockView` 300ms `setTimeout` → `requestAnimationFrame` 代码亲读四契约全部成立（字面量 300 移除/句柄空则必调度/空转帧跳过渲染/finalize cancelAnimationFrame）；变异自证复跑——父本原文（`3113c77` 版 messages.ts，即精确的修复前实现）回退后 ①②③ 三断言必红（3 failed / 1 passed）、还原后 4/4 绿、md5 闭环零污染；集成 rAF 路径亲证——标记抛错探针下 golden-prompt-basic 恰 **4 个标记错误 = fixture 恰 4 条 text_delta**（该 fixture 零 thinking_delta，bundle 内 rAF 调用点仅 TextBlockView/ThinkingBlockView 两处），冻结 bundle 的 TextBlockView 流式路径确经 mount 注入的 rAF 执行。#D-10：`width: 100%` 定宽链亲读成立（960px content-col → .message 纵向 flex → .message-body 定宽 → .blk-toolcall/.toolcard 块级继承），方案 2 零 `align-self` 亲证弃用，用户气泡 85% 不变，ellipsis 语义推理成立（长截断短满宽）。对抗审查三发现均为观察项（O1 过时注释已登记在案 / O2「jsdom 无原生 rAF」前提与 vitest 5.1.0 实测不符——polyfill 为路径覆盖而非承重件 / O3 ④ 注释机制归因不精确），无一阻塞。

---

## 1. 门禁亲复跑 —— PASS（全部亲跑，零采信）

| 门禁 | 命令 | 结果 | 独立证据 |
|---|---|---|---|
| typecheck | `npm run typecheck` | ✅ exit 0 | tsc --noEmit 零输出 |
| build | `npm run build` | ✅ exit 0 | esbuild 15ms；media/main.js 579.1kb（bundle 亲验含 requestAnimationFrame×2 / cancelAnimationFrame×2、零 RENDER_THROTTLE_MS/零 setTimeout 节流） |
| verify:unit | `npx vitest run test/unit` | ✅ **19 文件 / 197 用例**全绿（4.41s） | 与任务单口径一致；193+4=197 算术自洽（新文件恰 4 it，19-1=18 文件） |
| verify:integration | `npx vitest run test/integration` | ✅ **8 文件 / 46 用例**全绿 | 计数与修复前持平（零改动断言面，见 §4.3） |
| 裸跑 | `npx vitest run` | ✅ **27 文件 / 243 用例**全绿（7.80s） | 197+46=243；19+8=27 文件亲数对齐 |
| npm audit | `npm audit --package-lock-only` | ✅ found 0 vulnerabilities, exit 0 | — |

## 2. #D-09 / Issue #35 独立验证 —— PASS

### 2.1 代码亲读（webview/render/messages.ts:42-86）

| 契约 | 亲读结论 |
|---|---|
| 300ms 节流移除 | ✅ `scheduleRender()` 现为 `rafHandle = requestAnimationFrame(cb)`；全仓 grep `RENDER_THROTTLE_MS` 零命中（含全部历史——`git log -S` 零命中：**该常量在任何版本从未存在**，修复前实现为内联字面量 `setTimeout(…, 300)`，现已移除；webview/render/ 下零 setTimeout 残留，main.ts:163 的 4000ms 为 toast 生命周期与本缺陷无关） |
| 空转帧不渲染、新 delta 必调度 | ✅ 回调先置 `rafHandle = null` 再查 `dirty`——空转帧（dirty=false）零渲染但句柄已清；`appendDelta` 恒先 `dirty=true` 再 `scheduleRender`，句柄空则必排帧；delta 在帧回调前到达由未决帧吸收、帧后到达由新帧吸收，两路均不丢（单测 ②/③ 分别锁死，变异探针亲证判别力） |
| finalize cancel | ✅ `TextBlockView.finalize` 先 `cancelAnimationFrame(rafHandle)` 置空，再同步渲染权威终稿（messages.ts:79-86）；`ThinkingBlockView` 同型既有模式对齐 |
| 范围纪律 | ✅ 全 buffer `marked.parse` 全量重排保留（未做超范围增量渲染）；文件头注释如实登记修复动机与策略 |

### 2.2 jsdom rAF polyfill 路径亲证（ui-golden-dom.test.ts mount 注入 → 冻结 bundle TextBlockView）

**调用链亲读**：golden-prompt-basic fixture 恰 4 条 `message_update.assistantMessageEvent.text_delta`（grep 亲数）→ piBridge `case "text_delta"` emit（piBridge.ts:899-902）→ ChatPanel postMessage → jsdom MessageEvent → 冻结 bundle（media/main.js，beforeAll 经仓库 esbuild.mjs 同参重建）`case "text_delta"` → `streamingViews.get().textDelta()`（main.ts:501-503）→ `TextBlockView.appendDelta` → `scheduleRender` → `requestAnimationFrame`。mount 在 `window.eval(bundle)` **之前**注入 `window.requestAnimationFrame`（ui-golden-dom.test.ts:194）——bundle 内非限定 `requestAnimationFrame` 解析至全局即被注入版覆盖。bundle 内 rAF 调用点亲数恰 2 处（TextBlockView.scheduleRender + ThinkingBlockView.appendDelta）。

**双向探针（临时变异测试文件，备份/还原 md5 闭环，零仓库残留）**：

| 探针 | 操作 | 结果 | 判定 |
|---|---|---|---|
| C（标记抛错） | polyfill 替换为 `throw "VERIFIER-PROBE-RAF-POLYFILL-CALLED"`，跑 golden-prompt-basic（-t 过滤，TOOL/thinking 用例 skip） | 恰 **4 个 Unhandled Error 且错误文本全为标记串**（exit 1；断言仍绿系 message_final 同步终稿兜底，与流式路径独立） | **4 = fixture 4 条 text_delta 一一对应**，且该 fixture 零 thinking_delta、bundle 内 rAF 调用点仅 2 处——**4 次标记调用全部来自 TextBlockView.scheduleRender**。冻结 bundle 的正文流式路径确经 mount 注入的 rAF 函数执行，注入覆盖 TextBlockView 路径**实证成立** |
| B（polyfill 摘除） | 注入行整体注释，跑 golden-prompt-basic | 仍全绿 | 摘除不红 → polyfill **非承重件**：vitest 5.1.0 jsdom 环境默认 `pretendToBeVisual: true`（node_modules/vitest/dist/chunks/index.Bi0NXYPf.js:1395 亲读），原生 rAF 存在为兜底——见观察项 O2 |

探针后测试文件已还原（md5 与备份一致 `84fa2cc9…`），该文件 8/8 用例复跑全绿，`git diff` 空。

### 2.3 变异自证复跑（判别力实证）—— PASS

- **回退物**：`git show e140193^:webview/render/messages.ts`（父本 `3113c77` 原文 = 精确的修复前实现，非手工仿写）写入工作树；修复版先备份至 /tmp。
- **红**：`npx vitest run test/unit/messages.test.ts` → **3 failed / 1 passed**——①「expected '' to contain 'hello '」②「expected '' to contain 'hello world'」③「expected '' to contain 'first '」必红，④（终稿免疫）绿（与任务单「①②③必红」口径一致：帧冲刷对 setTimeout 实现为空操作）。
- **绿**：/tmp 备份还原（md5 `bdc0c134…` 与备份逐字节一致）→ 同命令 4/4 passed；`git status --porcelain` 对 webview/ 零残留。
- **结论**：messages.test.ts 四断言对 300ms setTimeout 回退具判别力，研发自述的变异自证独立复现成立。

## 3. #D-10 / Issue #36 独立验证 —— PASS

### 3.1 代码亲读（styles.css）

| 检查点 | 亲读结论 |
|---|---|
| 定宽规则 | ✅ `styles.css:134-136` `.message-assistant .message-body { width: 100% }`（原 `max-width: 100%` 已替换） |
| 定宽继承链 | ✅ `.content-col`（max-width 960px、margin auto、width 100%，styles.css:27-31；chatPanel.ts:230 `#messages-col.content-col`）→ `#messages`（flex:1）→ `.message`（block 级 flex column，styles.css:97-101，填满列宽）→ `.message-body`（width:100%；全局 `* { box-sizing: border-box }` 无溢出）→ `.blk-toolcall`（block，margin 仅纵向）→ `.toolcard`（block + 1px border）——正文与工具卡同列定宽，短内容卡片不再 shrink-to-fit 半截 |
| 方案 2 弃用确认 | ✅ 全 styles.css grep `align-self` 零命中（唯一出现为 §128 注释内引述）；`git show e140193 -- webview/` 零 align-self 变更——方案 2（`align-self: stretch`）确认未采用 |
| 用户气泡不动 | ✅ `.message-user .message-body { max-width: 85% }`（styles.css:121-126）原样，本 commit diff 未触碰 |

### 3.2 flex 语义推理（`.toolcard-summary` 定宽下行为）

`.toolcard-head` 为 flex 行（gap 6px）：icon/name 无 flex 属性（flex:initial，min-width=min-content 不可收缩）、`.toolcard-summary` **flex:1**（grow 1/shrink 1/basis 0）+ `overflow: hidden`（flexbox 规定 overflow 非 visible 时 automatic minimum size = 0，可收缩至 0）+ `white-space: nowrap; text-overflow: ellipsis`、`.toolcard-status` `flex-shrink: 0`。定宽卡片下：可用行宽恒定 → summary 恒取 icon/name/status 之余量（basis 0 + grow 1）——**长 summary 溢出余量即 nowrap+ellipsis 截断出「…」，短 summary 满占余量行宽**（「长截断短满宽」成立）；status 恒不被挤压。头部行恒满卡宽，宽度不再随 args/summary 内容长短漂移。jsdom 无布局引擎、仓库无 CSS 断言面，任务单 §5.2 以人工核验声明留痕——与本次推理独立一致。

### 3.3 方案边界

`width: 100%` 语义副作用亲查：`.message-body` 无 padding（user 气泡的 padding 规则按类限定不命中）；`.md pre.code-block` `overflow-x: auto` 自滚动不受影响；assistant 纯正文满宽换行即「正文与工具卡同列」预期行为。

## 4. 对抗审查 —— 零阻塞发现（3 观察项见 §5）

### 4.1 过时注释残留

- `webview/main.ts:99` 现值亲读：「增量渲染点 = 消息区 DOM 实际变化点（增量合并渲染：**正文 300ms 合批** / thinking rAF 合批）」——**确认仍在树**，与研发 §5.3 登记一致（下批顺带、注释级）：所述 MutationObserver 渲染点机制不变（renderObserver 监听 childList/characterData，rAF 渲染同样触发），行为零影响。记观察项 O1。
- 其余「300ms」出现面亲扫：messages.ts:3（修复说明，准确）、messages.test.ts（测试说明，准确）、main.ts:99（O1）——无第三处过时残留。

### 4.2 测试 shim 非 flake 性（messages.test.ts）

- 帧队列为模块级纯数据结构，`beforeEach` 全量重置（queue/cancelled/nextHandle）；`flushFrame()` 原子换队后同步执行——**零真实时钟、零竞态**（JS 单线程下帧回调只能在同步段间插入，变异探针证明 300ms 实现下帧冲刷为空操作，即 shim 与时钟完全解耦）。
- vitest 5 默认 isolate：每文件独立 worker + 独立 jsdom 环境（运行输出「19 workers spawned」亲见），`window.requestAnimationFrame` 覆写不跨文件泄漏。
- 回退 300ms 实现时遗留未决 setTimeout 在环境拆除时清场，不产生跨用例污染（变异运行输出无 unhandled/泄漏报错）。

### 4.3 无断言弱化（与既有 46 集成对比）

- `git show e140193 -- test/integration/ui-golden-dom.test.ts` 亲读：**仅 2 行注释更新**（polyfill 注释扩展正文路径说明），断言/桩/fixture 零触碰；集成 46 计数持平且本核验全绿复跑。
- 新增面纯增量：messages.test.ts 4 断言（无既有断言改写）；197 = 193+4、243 = 239+4 算术与文件数（19/8/27）亲数对齐。
- skip/only/todo 全 test/ 扫描：唯一 `.skip` 为 pi-real-smoke 环境门控（先于本 commit 存在，非本批次引入）；无 `.only`/`.todo`。
- `test/unit/ui-budget.test.ts` 亲查无 300ms 锚点（仅 bundle 字节预算与依赖图断言）——任务单「无需更新」口径独立证实。

## 5. 观察项（不阻塞）

| # | 发现 | 定性 |
|---|---|---|
| O1 | `webview/main.ts:99` 注释「正文 300ms 合批」过时（现两处均 rAF）——研发已登记为下批顺带，本次核实现值仍在树 | 注释级遗留，行为零影响（MutationObserver 渲染点机制不依赖节流粒度） |
| O2 | messages.test.ts 头注释与 ui-golden-dom.test.ts:192-194 注释均断言「jsdom 无原生 rAF（无 pretendToBeVisual）」——**vitest 5.1.0 实测不符**：jsdom 环境 `pretendToBeVisual` 默认 true（vitest 源码亲读 + /tmp 探测 `typeof requestAnimationFrame === "function"`），原生 rAF 存在。探针 B（摘除 polyfill 仍全绿）证明 polyfill 为**执行路径覆盖件而非承重件**（探针 C 证明覆盖确实生效）。测试判别力不受影响（变异探针红/绿闭环），功能零缺陷 | 注释事实性偏差；若未来 vitest 改默认或 jsdom 行为变化，polyfill 仍正确兜底，无维护风险 |
| O3 | messages.test.ts ④ 注释将终稿免疫归因于「TextBlockView.finalize 取消未决帧防迟到重排」——亲读实际路径：`MessageView.finalize` **不调用**流式旧视图的 `TextBlockView.finalize`（blocks.clear + bodyEl.innerHTML=""），旧视图未决帧**未被取消**、照常触发，但迟到渲染落入**已脱离文档的旧子树**故不污染终稿（隔离机制 = DOM 脱离，非取消）。断言本身为有效行为契约（本核验下 4/4 绿；变异下 ④ 亦绿 = 不变式守护而非本修复判别点，与研发「①②③必红」口径自洽） | 注释机制归因不精确；`cancelAnimationFrame` 在 TextBlockView.finalize 内为防御性代码（createFinalBlock 新建视图路径本无未决帧），无害 |
| O4 | 核验窗口内第 24 轮审查会话并行落盘并 commit `7dc21a6`（仅 docs/review/** 两文件）——非本核验写入，未触碰；其与本报告结论独立（双方各自亲跑门禁，数字一致 197/46/243/audit 0，属双源巧合佐证非采信来源） | 环境事实记录 |

## 6. 纪律自述

- 写权限：唯一写入 = 本报告（docs/verification/report-t018.md）；探针全部经 /tmp（/tmp/t018-verify 已删除亲证）；两次临时变异（messages.ts 回退、ui-golden-dom.test.ts 探针）均备份/还原 md5 闭环，终态 `git diff --stat -- webview/ test/ src/ docs/verification/` = 空。
- 禁平台操作：未执行任何 GitHub/平台读写（Issue #35/#36 状态以任务单 §1 留痕口径为线索，不在本核验义务内）。
- 预算：60 分钟内完成（本机 10:54–11:02，约 9 分钟）。
