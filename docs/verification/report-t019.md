# TASK-019 修复批次独立核验报告（R-37 / Issue #39 性能精化 → 0.1.16 待发版）

> 核验对象：TASK-019 修复批次 `e96a073`（perf(ui): #D-09/R-37——大 buffer 分档节流 + 首个运行时性能门禁），任务单 docs/tasks/TASK-019-r37-perf.md
> 核验者：独立核验 Agent（fresh context，不采信研发自述；commit message 与任务单仅作线索）
> 核验时点：2026-12-09 16:20–16:35（本机）｜核验基线 HEAD = `e96a073`，工作区净（`git status --porcelain` 空；media/main.js 为 .gitignore 构建产物，本核验 build 亲复跑后仅刷新该忽略文件，零受控文件变更）
> 验收口径：Issue #39 闭环评论（7541005562）三方向——**禁平台操作（未执行）**，以任务单 §1「修复方向（裁决固化口径）」三方向 + P-08 为基准线逐项独立验证（方向 1 大 buffer 分档 / 方向 2 运行时性能门禁 / 方向 3 过时注释清理 / 附项 P-08 对端核对）。如实标注：闭环评论原文未直读，本报告结论对任务单固化口径负责。
> 核验方式：门禁六项亲复跑 + 分档逻辑代码亲读 + **变异自证复跑 ×2（/tmp 副本，用后清理，零仓库污染）** + 参数合理性独立推理 + 门禁质量亲审（shim 确定性/断言可判定性/数字溯源）+ 对抗审查（既有断言零改动/注释现值/风险项如实性）+ P-08 registry 亲查
> 纪律：唯一写权限 = 本报告；探针 /tmp 用后已清理（`rm -rf /tmp/t019-mut1 /tmp/t019-mut2` 亲证，ls /tmp 零 t019 残留）；禁改源码（变异全部在 /tmp 副本执行）；禁平台操作（未执行）
> 结论口径：任何一项实质 FAIL 即批次 FAIL；边缘疑点列观察项不阻塞

## 结论：**PASS**

TASK-019 修复批次在本仓面独立证实成立。**方向 1（大 buffer 分档）**：代码亲读五检查点全部成立——`R37_RAF_LIMIT_BYTES = 8*1024` / `R37_RENDER_THROTTLE_MS = 80` 双常量导出可测（量纲/取值依据注解随常量）；升档（悬挂 rAF 跨阈值）`cancelAnimationFrame` + 置空后改排 80ms 定时器；`finalize` 经 `clearPendingRender` 双句柄清理后全量重排；结构不变式「任意时刻至多一个悬挂句柄」构造性成立；阈值端点 ≤ 含（判据 `buffer.length > 8192`）。**变异自证复跑双向独立复现**：①纯 rAF 回退（删分档）→ 门禁 ①+③（升档）恰 2 红（②③-finalize 与既有 messages.test.ts 4/4 绿）；②全域定时器 → 门禁 ② 恰 1 红 + 既有 messages.test.ts ①②③ 恰 3 红（④ 不变式绿）——与研发自述「①③红 / ②+既有 3 断言红」逐项吻合，且门禁 ① 在变异 ② 下保持绿证明两断言面互补不冗余。**方向 2（首个运行时性能门禁）**：双队列 shim（rAF 帧队列 + setTimeout 定时器队列 + 整数虚拟时钟 advance）零真实时钟依赖、确定性可判定；量化断言（间隔 ≥ 80ms / 渲染次数 ≤ 时窗/80+1 / 首渲染 ≥ 80ms / 端点 ≤ 含）全部可判定；同负载对比数字（194%/332%/18.0× 等）溯源亲证 = b/c 两报告 §1.2 逐值在册。**方向 3**：main.ts:99 过时注释已按分档策略改写（现值亲读）。**P-08**：lock 1.8.0 = registry 1.8.0（12-03T12:40:45 恒定，发版窗零漂移）。对抗审查五发现均为观察项（O1 结构性迟到回调属 t018 O3 血统的既有形态、O2 常量注释转述精度、O3 代码重 32KB 残余以数字在册无显式结论句、O4 vitest.config 计数注释滞后非本批引入、O5 rAF shim 恢复不对称沿既有模式），无一阻塞。

---

## 1. 门禁亲复跑 —— PASS（全部亲跑，零采信）

| 门禁 | 命令 | 结果 | 独立证据 |
|---|---|---|---|
| typecheck | `npm run typecheck` | ✅ exit 0 | tsc --noEmit 零输出 |
| build | `npm run build` | ✅ exit 0 | esbuild 15ms+55ms；media/main.js **580.6kb**（与任务单口径一致）；bundle 亲验：`R37_RAF_LIMIT_BYTES = 8*1024` / `R37_RENDER_THROTTLE_MS = 80` 在装运产物、`cancelAnimationFrame(` ×3（升档取消 + clearPendingRender + thinking finalize）、分档判据 `buffer.length > R37_RAF_LIMIT_BYTES` ×2 处亲见 |
| verify:unit | `npx vitest run test/unit` | ✅ **20 文件 / 201 用例**全绿（4.41s） | 197+4=201 算术自洽（新文件恰 4 it，20-1=19 文件与 t018 基线 19/197 衔接） |
| verify:integration | `npx vitest run test/integration` | ✅ **8 文件 / 46 用例**全绿（4.06s） | 计数与 t018 持平（零改动断言面，见 §4.1） |
| 裸跑 | `npx vitest run` | ✅ **28 文件 / 247 用例**全绿（8.16s） | 201+46=247；20+8=28 文件亲数对齐 |
| npm audit | `npm audit --package-lock-only` | ✅ found 0 vulnerabilities, exit 0 | — |

## 2. 分档逻辑独立验证 —— PASS

### 2.1 代码亲读（webview/render/messages.ts）

| 检查点 | 亲读结论 |
|---|---|
| 双常量导出 | ✅ `export const R37_RAF_LIMIT_BYTES = 8 * 1024`（messages.ts:34）/ `export const R37_RENDER_THROTTLE_MS = 80`（messages.ts:43），导出可测（门禁测试 import 亲证）；量纲注解（buffer.length UTF-16 码元、ASCII 域两口径一致）与取值依据注解（裁决区间 50~100ms、80ms 论证链）随常量在位 |
| 升档取消悬挂 rAF | ✅ `scheduleRender()` 首支：`rafHandle !== null` 且 `buffer.length > R37_RAF_LIMIT_BYTES` → `cancelAnimationFrame(this.rafHandle)` + 置 null 后落入定时器支；未越阈则 return 合批——悬挂 rAF 不可能按帧渲染已越阈 buffer（变异 ① 下门禁 ③ 红 = 该取消逻辑具判别力的独立实证） |
| 定时器支 | ✅ `> 阈值` → `window.setTimeout(…, R37_RENDER_THROTTLE_MS)`；回调先 `timerHandle = null` 再 `flushDirty()`（到期即释放句柄可再调度）；`timerHandle !== null` 时 return（悬挂中合批，不重排重复定时器） |
| finalize 全量重排 | ✅ `finalize()` → `clearPendingRender()` → buffer 以终稿 text 替换 → `render()` 全量重排（终态一致兑底）；生产路径 `message_final` → `MessageView.finalize` 整体替换 DOM（main.ts:529 亲读），`createFinalBlock`/`fromUiMessage` 两条 TextBlockView.finalize 路径同步渲染终稿 |
| clearPendingRender 双句柄清理 | ✅ rAF 与 timer 两类句柄各自判空 → cancel/clearTimeout → 置 null，顺序无死角；`ThinkingBlockView.finalize` 同型既有模式对齐 |
| 结构不变式 | ✅ 构造性论证「任意时刻至多一个悬挂句柄」：排 rAF 仅当 timerHandle===null（timer 悬挂中早 return）；排 timer 前必先取消/无悬挂 rAF——双句柄并发悬挂不可达，迟到来路单一 |
| 端点语义 | ✅ 判据为严格 `>`：buffer = 8192 码元（恰 = R37_RAF_LIMIT_BYTES）走 rAF 档（门禁 ② 端点断言亲证）；`≤ 阈值（含端点）保留 rAF` 与裁决口径一致 |

### 2.2 变异自证复跑（判别力双向实证）—— PASS

**方法**：tar 复制仓库（排除 node_modules/.git/dist/media）至 /tmp/t019-mut{1,2}，node_modules 符号链接回仓库（隔离 cacheDir 指向 /tmp 副本内，防缓存经链接写回仓库）；对副本 `webview/render/messages.ts` 施单一精确变异（node 脚本字符串替换，匹配数 ≠1 即中止）；仅跑两断言面文件（messages-render-budget / messages.test）；用后 `rm -rf` 亲证清理。**零源码改动**（变异全程不触碰工作树，`git status --porcelain` 始终为空）。

| 变异 | 实现 | messages-render-budget 结果 | messages.test.ts 结果 | 判定 |
|---|---|---|---|---|
| ① 纯 rAF 回退（删分档） | scheduleRender 整体替换为 `if (rafHandle !== null) return; rafHandle = requestAnimationFrame(…)`（即 v0.1.15 纯 rAF 形态） | **2 failed / 2 passed**：①红（`expected 'word word…' to be ''`——首块即按帧渲染）+ ③升档红（`expected 'small xxxx…' to be ''`——悬挂 rAF 未清按帧渲染越阈 buffer）；②、③-finalize 绿 | **4/4 绿**（小 buffer rAF 契约不受影响） | 与自述「①③红」吻合（③ = 升档切换断言；③-finalize 为不变式守护本就不应红，与 t018 ④ 同判）；**分档取消/间隔两逻辑均具判别力** |
| ② 全域定时器 | scheduleRender 替换为恒 `timerHandle = window.setTimeout(…, 80)`（小 buffer 域亦退定时器） | **1 failed / 3 passed**：②红（`expected '' to contain 'hello '`——帧冲刷不渲染，任何定时器路径都不满足）；①绿（80ms 间隔断言在全域定时器下自然成立——**证明 ① 与 ② 互补不冗余**）；③两条绿 | **3 failed / 1 passed**：既有 ①②③红（帧冲刷对 setTimeout 实现为空操作）；④不变式绿 | 与自述「②+既有 3 断言红」吻合；小 buffer rAF 平滑域回退由门禁 ② 与既有三断言**双重拦截** |

**结论**：变异自证双向判别力独立复现成立——大 buffer 域回退（纯 rAF）必红于 ①③，小 buffer 域回退（全域定时器）必红于 ②+既有 3 断言；门禁断言面对两个方向的退化各有一侧不可绕过的拦截。

### 2.3 参数合理性独立推理

- **80ms（R37_RENDER_THROTTLE_MS）**：① 落在人类裁决区间 [50, 100] 内（任务单 §1 方向 1「数值可调但须落定并注解」——落定 + 注解两要件齐备）；② 取值论证自洽：区间中值 75 偏上 = 保守方向（渲染频率更低、CPU 让出更多），注解「区间中值偏保守」表述成立；③ 量化链亲算复核：1000/80 = 12.5 次/s ✓、32.29ms/80ms = 40.4% ≈ 注解「194%→~40%」✓（占空比口径 = 单次重排成本/节流窗，b 报告 §1.2 原始数字 32.29ms/194% 亲证在册）；④ 亦为 rAF（≈16.7ms）与历史 300ms（#35 修复前形态）之间的中间档，与裁决「rAF 与 300ms 之间」表述一致。
- **8KB（R37_RAF_LIMIT_BYTES）**：① 数值直接来自人类裁决（任务单 §1 方向 1「buffer > ~8KB 时…退 50~100ms 定时器」）——本核验对 8192 的验证性质是「与裁决及剖析口径一致」而非「自由参数」；② 与第 25 轮剖析口径对齐性亲证：**代码重 8KB = 55.29ms = 332% 帧预算**（b §1.2 在册，三轮三会话收敛 54.71/55.29/55.85，最强支柱）——8KB 阈值下该形态必入大 buffer 档 ✓；c 报告稠密语料阈值扫描「8KB 17.83ms（107%）首个超限档」 ✓；稀疏散文带（b：8KB 仅 55%，超限点上移至 ~24KB per c 带内结论）下 8KB 阈值 = **保守早退让端**（宁可早升档不可漏）——量纲注解「UTF-16 码元，ASCII 域两口径一致」与剖析语料（ASCII "word " 重复）口径一致 ✓。
- **量纲选择**：全量重排成本（marked token / DOM 节点数）随码元增长的论证成立（CJK 域 1 码元 = 3 UTF-8 字节，节点/token 计数与码元同阶而非字节）——「8KB」按码元解读与裁决 ~8KB 语义无实质分歧（ASCII 域等值）。

## 3. 性能门禁本身的质量 —— PASS

| 维度 | 亲审结论 |
|---|---|
| 双队列 shim 确定性 | ✅ **零真实时钟**：rAF 走帧队列（flushFrame 显式冲刷，传入虚拟 `now`）、setTimeout 走定时器队列（挂虚拟时钟，不经真实事件循环）；断言全链不读 Date.now/performance.now（生产 MessageView 构造器内 `formatHHmm(Date.now())` 仅写时间标签，断言面从不读取——不影响可判定性）。**整数虚拟时钟**：`now` 初值 0，advance/delay 全整数步进（80/16/79/1），无浮点边界。**隔离**：帧/定时器/取消三队列模块级纯数据结构，beforeEach 全量重置；vitest 5 默认 isolate（本机亲见 28 workers spawned = 每文件独立 jsdom 环境），setTimeout/clearTimeout afterEach 恢复 jsdom 原生——跨文件零泄漏 |
| 断言强度/可判定性 | ✅ 四面全部可判定（无真实时序依赖）：① 调度间隔 ≥ 80ms（相邻渲染时刻差逐对比对）+ 量化对照「~30 帧窗（480ms）内渲染次数 ≤ floor(480/80)+1 = 7」（实测 6 次 [80,160,240,320,400,480]——纯 rAF 回退 ≈30 次必超）+ 首渲染 ≥ 80ms + 负载必被渲染（防「分档=永不渲染」的退化形态）；② 帧回调即渲染（未冲帧未推时钟时 DOM 必空 + 冲帧即含 delta）+ 阈值端点 8192 码元走 rAF；③ 升档（冲帧不渲染 + 79ms 不渲染 + 80ms 恰渲染）与 finalize 兜底（迟到回调不改终稿、不回流式中间态）。采样法（DOM 内容变化）与全量重排语义匹配（每次渲染含全部已到 delta，内容逐次不同） |
| 同负载对比数字溯源 | ✅ 测试头注释环境口径（node v24.19.0 + jsdom 31.0.1、marked 18.2.1/dompurify 3.5.1/hljs 11.12.0 与 lock 一致、帧预算 16.67ms）= b 报告 §1.2 方法行原文亲证；对比数字逐值核 对 b §1.2 表格：散文 2KB 4.57ms(27%)/8KB 9.21(55%)/**32KB 32.29(194%)**/64KB 54.23(325%)、代码重 8KB 55.29(332%)/32KB 220.64(1324%) ✓；「三轮收敛 54.71/55.29/55.85」= 第 24 轮/b/c 三源 ✓（c §1.2 亲证 55.85/335% 与 54.71 对照列）；「结构化语料独占 128%」「CPU 放大恒 18.0×」= b §1.2 CPU 模拟行原文 ✓；门禁 ① 负载 largeProse(32*1024) 与 32KB 剖析档同量级 ✓；「渲染耗时数字属环境敏感量（jsdom DOM 相偏慢、浏览器未计），留注释口径不进断言」= 环境敏感量不入断言的自觉口径，与「分档生效」为可判定面（任务单 §1.2 二者其一即门禁成立）的取舍一致 |
| 与既有套件关系 | ✅ 既有 messages.test.ts 四断言零改动（§4.1）；新文件 4 it 恰为 201-197 增量；无 .only/.skip/.todo 亲扫 |

## 4. 对抗审查 —— 零阻塞发现（观察项见 §6）

### 4.1 既有 4 断言零改动亲证

`git show e96a073 --stat`：本 commit 恰改 4 文件（任务单 +17 / 新门禁测试 +226 / main.ts +3-1 / messages.ts +79-14），**test/unit/messages.test.ts 不在变更集**；`git diff e96a073^ e96a073 -- test/unit/messages.test.ts` = 空亲证。test/ 下唯一 diff = 新增 messages-render-budget.test.ts（226 行纯增量）。小 buffer 域 rAF 契约（messages.test.ts ①②③④）在分档实现下全绿（§1）且在变异 ① 下保持绿（§2.2）= 分档不波及平滑域的独立双重证实。

### 4.2 main.ts:99 过时注释清理（交付物 3）

现值亲读（main.ts:99-100）：「增量渲染点 = 消息区 DOM 实际变化点（增量合并渲染：**正文按 buffer 尺寸分档——小 buffer rAF 按帧合批、大 buffer（> 8KB）80ms setTimeout 节流（R-37/Issue #39）；thinking 恒 rAF 合批**）」——「正文 300ms 合批」过时表述（t018 O1 登记项）确认已按实际分档策略改写，与代码现值一致。全 webview/ 扫描「300ms」：唯一残留 = messages.ts:37 常量注解内「历史 300ms 之间的中间档」（历史事实引述，准确非过时）——无第三处。

### 4.3 风险项如实记录（不阻塞）核验

| 风险项 | 在册证据 | 判定 |
|---|---|---|
| 浏览器真实量级待真机复验 | 门禁测试头注「渲染耗时数字…jsdom DOM 相偏慢、**浏览器未计**」；ledger R-37 行「浏览器量级待真机实测」；b 报告「jsdom DOM 部分偏慢、浏览器 innerHTML 大 DOM 重建未计，两者方向相反」 | ✅ 如实在册，未声称浏览器侧结论 |
| 尾块增量未做（全量重排保留） | messages.ts 头注「正文每次重排为整个 buffer 的全量 marked.parse+DOMPurify+innerHTML，成本随尺寸线性增长」；裁决口径本身为「大 buffer 分档 **或** 尾块增量」（ledger/25c 报告 intake 原文），任务单 §1 方向 1 固化为分档路线 | ✅ 属裁决二选一取分档，保留的全量重排成本模型在源码头注如实声明，无隐瞒 |
| 代码重 32KB 仍超单帧 | 门禁头注数字「代码重 8KB 55.29ms（332%）｜ 32KB 220.64ms（1324%）」带来源在册——220.64ms > 16.67ms 单帧（1324%）且 > 80ms 节流窗（该极端负载分档后单次重排仍超窗，占空比 220.64/80 ≈ 276% 仍饱和）由在册数字直接可导；修复主张仅锚散文 32KB（194%→~40%），无对代码重 32KB 的超主张 | ✅ 数字如实、无超主张（显式结论句缺位记观察项 O3） |

### 4.4 其他亲扫

- 新门禁文件无 skip/only/todo；4 it 计数与门禁增量算术自洽（§1）；vitest 收集面 28 文件与配置 include 限定（test/）一致，未误扫 docs/（裸跑 28 = 20+8 亲数）。
- 装运面亲证：media/main.js 含双常量、分档判据 ×2、cancelAnimationFrame ×3（升级取消/clearPendingRender/thinking finalize）、requestAnimationFrame ×2——分档逻辑确入装运 bundle，非仅测试态。
- messages.ts 头注/块注与实现一致性亲读：注解描述（升档取消、降档点 = finalize、空转跳过、buffer 只增）与代码行为逐条对应，无「注释承诺代码未兑现」项。

## 5. P-08 对端核对（发版窗执行）—— PASS

- lock 侧：package-lock.json resolved 条目 `node_modules/@earendil-works/pi-coding-agent` version = **1.8.0**（registry.npmjs.org tarball + integrity 锁定）；package.json 声明 `"@earendil-works/pi-coding-agent": "1.8.0"`；安装态 node_modules 同包 version = 1.8.0（三方一致）。
- registry 侧：`npm view @earendil-works/pi-coding-agent version` = **1.8.0**（exit 0），time.modified = 2026-12-03T12:40:45.773Z——与 ledger 第 25 轮基线「12-03T12:40:45 恒定」一致，本核验窗（0.1.16 发版前）**零新跳版、零漂移**。
- 附带：pi-peer-version.test.ts（P-08 离线载体）随 §1 门禁 201 全绿亲跑。

## 6. 观察项（不阻塞）

| # | 发现 | 定性 |
|---|---|---|
| O1 | 生产路径 `MessageView.finalize` 为整体 DOM 替换（blocks.clear + innerHTML 置空），**不调用**流式旧视图的 `TextBlockView.finalize/clearPendingRender`——旧视图悬挂的 80ms 定时器照常到期，但迟到回调写入已脱离文档的旧子树（不可见、单次）。门禁 ③-finalize 与既有 messages.test ④ 的「终稿免疫」断言实际由 DOM 替换隔离达成（不变式守护），非由句柄取消达成；`clearPendingRender` 在生产可达路径（createFinalBlock/fromUiMessage 新建视图）本无悬挂句柄，属防御性代码。迟到回调仍产生一次大 buffer 全量重排的**不可见 CPU 浪费**（32KB 散文 ≈32ms、代码重 32KB ≈220ms 一次性主线程占用）——纯 rAF 旧形态（v0.1.15）同样存在（迟到帧回调同写脱离子树），**非本批引入的回归**，属 t018 O3 已登记血统 | 结构性观察；DOM 终态正确性不受影响（两断言 + 变异亲证）；如需消除浪费可在 MessageView.finalize 遍历旧 blocks 触发 clearPendingRender，属后续优化裁量 |
| O2 | `R37_RAF_LIMIT_BYTES` 常量注解转述 b §1.2 为「**散文** ≥8KB 单帧即超帧预算」——b 原文为「≥8KB **回复**」，其散文表（稀疏语料）8KB = 55%（未超），超限口径实锚 = 代码重 8KB 332% + c 稠密语料 8KB 107%。阈值 8KB 本身直接来自人类裁决 ~8KB 且取带内保守端（c：稠密 8KB 超限/稀疏上移 ~24KB），方向正确 | 注释转述精度项；数值与方向均成立，无行为影响 |
| O3 | 代码重 32KB 残余风险（单次重排 220.64ms > 80ms 节流窗，该负载分档后占空比仍 ~276%）以对比数字在册可导，但未见一句显式结论（「该形态仍超载」）——修复主张已正确限定于散文 32KB，无超主张 | 数字在册、结论可导；显式化一句更佳，非义务缺位 |
| O4 | vitest.config.ts 头注「26 个测试文件（18 unit + 8 integration）」滞后：现值 28（20+8）。该注释为 TASK-016（28fb10f）撰写、TASK-018（19 文件）起即滞后，非本批引入 | 注释级漂移，非本批次职责；门禁脚本/裸跑实测口径不受影响 |
| O5 | 门禁 afterEach 恢复 setTimeout/clearTimeout 但未恢复 requestAnimationFrame（与定时器恢复不对称）——isolate 每文件独立 jsdom 环境下零跨文件泄漏，且 beforeEach 重披；沿用既有 messages.test.ts 同型模式 | 与既有模式一致；仅当未来关 isolate 才成泄漏面，非现实风险 |

## 7. 纪律自述

- 写权限：唯一写入 = 本报告（docs/verification/report-t019.md）；变异探针全部经 /tmp（/tmp/t019-mut1、/tmp/t019-mut2 已 rm -rf 亲证，/tmp 零 t019 残留）；变异副本 node_modules 为符号链接 + cacheDir 隔离至副本内，缓存未写回仓库。
- 零源码改动：全程 `git status --porcelain` 为空（build 刷新的 media/main.js 为 .gitignore 忽略产物，非受控文件）；禁平台操作未执行（Issue #39 闭环评论 7541005562 未直读，验收基准线 = 任务单 §1 裁决固化口径，已在报告头如实标注）。
- 预算：60 分钟内完成（本机 16:20–16:35，约 15 分钟）。
