# TASK-109 ｜ 批 P16：思考计数两连（Issue #217 刷新阶跳 + #218 大数缩写，fresh context——60 分钟窗口）

> 来源：Issue #217（思考块字符计数刷新阶跳：500ms 节流未乘 flowTicker 流动拍——2Hz 阶跳
> 不丝滑）+ Issue #218（思考块字符计数大数单位缩写：≥1 万 k 形态 10k / 10.1k）。两 Issue
> 正文为权威规格（匿名 REST 逐张亲取：`curl -s --http1.1
> "https://api.github.com/repos/tecaccc/Sdysyhj/issues/217"` 与 `/issues/218`，全读）。
> 设计定夺已在派发令留痕（#217 计数刷新并入 onFlowTick + 500ms 节流退役 + charSmooth
> 斜率口径不变 + 零新增定时器；#218 ≥1 万 k 一位小数去尾 0 + ≥100 万 M 对齐
> compactTokenCount 全口径 + floor 语义保持 + i18n 整体插值）。
> 执行：研发 Agent（fresh context；60 分钟预算；无 git commit；无平台写；禁 CPU 压力
> worker；禁 git stash——变异经 /tmp 备份 + sha256 前后核证还原）。**无断点——窗口内
> 闭环交付**。

## §0 写域亲证 + 编号防撞 + 开工基线

**编号防撞亲证（开工时点，P-21）**：`grep -rn "TASK-109"` 全仓 = **零占用**；
`ls docs/tasks/` 末位 = TASK-108（batchP15-providericons）——**TASK-109 = 顺延下一号**
（无跳号无撞号）。

**开工基线亲证（HEAD = 08298a4 时点）**：工作树零 M 态（`git status --short` 空）；
`npm run verify:unit` ✅ **126 文件 / 1756 例全绿**（基线数字与派发令一致——新增例数
对账锚）。前置面亲读：`webview/render/messages.ts` ThinkingBlockView（onFlowTick
:1052-1055 现状仅刷计时 label；scheduleCountRefresh 500ms trailing 节流 + countRefreshHandle
句柄 + stopTiming 清场）+ `webview/render/motion.ts`（THINKING_COUNT_REFRESH_MS=500 :58）
+ `webview/main/usageMeter.ts` compactTokenCount（k/M 一位小数去尾 0、阈值 1k——亲读对齐）。

**写域亲证（收工态）**：`git status --short` = **5 改 + 2 新建 = 7 文件**：
`webview/render/messages.ts`（onFlowTick 计数写点 + refreshLiveCharCount + 节流三件套
退役 + formatThinkingCharCount 新增导出）✅ / `webview/render/motion.ts`
（THINKING_COUNT_REFRESH_MS 常量退役 + RATE 注采样面重锚）✅ /
`test/unit/thinking-count-batchP16.test.ts`（新建 12 例）✅ /
`test/unit/motion-batchM4.test.ts`（改锚 1 例 + 退役 import 摘除）✅ /
`test/unit/smooth-counter.test.ts`（②节 3 例改锚 + 退役 import 摘除）✅ /
`test/unit/messages-flowtime.test.ts`（2 处注释退役口径同步）✅ /
`docs/tasks/TASK-109-batchP16-thinkcount.md`（本单）✅。
`webview/main/usageMeter.ts` **零触碰**（分轨定夺见 §1）。禁面（src/**、
webview/main.ts、webview/styles/**、package.json、.gitignore、git 写操作）零触碰；
变异经 /tmp 备份 + sha256 前后核证还原（§3——无 git stash）。

## §1 设计定夺与落点（两 Issue 正文逐条对齐）

### #217 计数刷新并入 onFlowTick（2Hz 阶跳 → 10Hz 同拍）

| 规格点（正文/派发令） | 落点 | 修向 + 定夺留痕 |
|---|---|---|
| 计数刷新并入 onFlowTick（与计时 label 同拍 100ms 流动） | messages.ts ThinkingBlockView.onFlowTick（+refreshLiveCharCount 调用）+ 新私有 refreshLiveCharCount（原 scheduleCountRefresh 重锚：frozenMs 定格判据保持、floor 显示值口径保持、单点 textContent 写保持） | 10Hz 每步 ≤20 字（200 字/s 封顶 ÷ 10Hz——派发令「逐字爬升观感」判据）；appendDelta 到达拍零直写（#176「到达瞬间零跳变」判据保持——刷新由订阅中流动拍拾起） |
| 500ms 节流退役（常量+节流句柄+stopTiming 清场同步收口） | motion.ts THINKING_COUNT_REFRESH_MS 常量删除；messages.ts countRefreshHandle 字段 / scheduleCountRefresh 方法 / stopTiming clearTimeout 块 / motion import 项同步退役 | 源面（剥注释）三标识零命中——测试侧 ② 断言锚定（改锚语义核留痕：节流面「计数不进 R37 渲染热路径」约束由单点 textContent 写口径承接——10Hz 单节点写流量预算 = 计时 label 同面） |
| charSmooth 追赶斜率口径不变（200 字/s 封顶） | motion.ts THINKING_CHARS_SMOOTH_RATE_PER_MS=0.2 零改动（注释重锚：采样面 500ms 节流 → 100ms 流动拍；+230 突发 ≈1.15s 窗 = 11~12 拍线性逼近；小增量 400ms min 档 = 4 拍短爬升——10Hz 下可见终值回归，观察位 500ms 即达终值） | 斜率/上限常量字面零漂移（smooth-counter.test ① 纯逻辑面零改锚） |
| 零新增定时器纪律（flowTicker 现成通路） | 零新增 setInterval/setTimeout——计数写点随迁既有 flowSubscribers 订阅（startLiveTimer 入册既有单源） | 亲证：messages.ts 全域 setInterval 剥注释恰 1 处（新例 ② 断言 + messages-flowtime ⑤ 既有断言双锚保持绿） |
| 定格/收养/历史重放语义零变化 | freezeTiming snap 零漂移 + 终稿 snippet 首行摘要覆盖既有口径（applyFinalPresentation 零触碰）；endThinkingEarly/finalize/completeForAdoption/captureTiming 四路径零改动 | 定格后退订即停（计数写点随 onFlowTick 退订自然停摆——零悬挂定时器，③ 例 getTimerCount()=0 锚定）；迟到 delta（定格后 appendDelta）零写零副作用保持 |

### #218 大数单位缩写（≥1 万 k / ≥100 万 M）

| 规格点（正文/派发令） | 落点 | 修向 + 定夺留痕 |
|---|---|---|
| ≥10,000 → k 一位小数去尾 0（10,000→「10k」/10,100→「10.1k」）；<10,000 原值 | messages.ts 新导出 formatThinkingCharCount（thinkingSnippet 同域驻位） | 与 compactTokenCount（usageMeter.ts，阈值 1k）**分轨零复用定夺**：①阈值分轨——本面 1 万起点 = 会话留痕示例口径（思考块 snippet 为行内短摘要面，万内原值整数位数可读性尚可；compactTokenCount 1k 阈值属用量计量紧凑面，两域阈值各自定夺）；②复用不可行——阈值不同无法共用同一导出体，且 messages.ts（render 域）不引 ../main 链（main.ts 模块级 DOM 副作用不可入测试域）——本地副本先例 = usageMeter.ts compactTokenCount 对 render/format.ts 的同构分置。**usageMeter.ts 零触碰**（派发令条件面未触发） |
| ≥1,000,000 → M 单位（对齐 compactTokenCount 全口径） | 同函数 M 分支（`(n/1e6).toFixed(1).replace(/\.0$/,"")M`） | k/M 生成式与 compactTokenCount 亲读逐字同构（1M/1.5M/1000k 边界同形——④ 例交叉断言；999,999→「1000k」为 M 阈前极限同形边界，compactTokenCount 同款） |
| floor 取整语义保持（不超前权威值） | refreshLiveCharCount 消费点：shown = Math.floor(advance()) 先 floor 后缩写 | floor 落点 = 计数值（显示值整数语义零变化——不超前权威）；缩写一位小数为呈现舍入（toFixed，compactTokenCount 同口径）——两者分置不混淆 |
| 缩写值嵌入既有 i18n 模板（n 携带单位整体插值，双语形态保持） | 消费点 d("thinking.chars", { n: formatThinkingCharCount(shown), count: shown }) | n = 缩写字符串整体插值（zh「10.1k 字符」/en「10.1k chars」）；count = 整数保持 CLDR 选形（en one/other；缩写区间 count ≥ 10,000 恒 other；1 char one 形态回归零触碰）；i18n.ts 键表/语言包零改动 |
| 定格与流式两路径同格式 | 格式化单源 = formatThinkingCharCount（唯一计数写点消费） | 留痕：定格态计数显示面不存在（#217 验收「终稿 snippet 首行摘要既有口径」——freeze 后 snippet = 摘要非计数）；「同格式」判据落点 = 单一格式化函数单源 ×（流式追赶中途值 + 追赶完成精确落值两态同函数——⑤ 跨阈值例锚定 9990→10k[中途]→10.1k[落值]） |

## §2 红先义务留痕（实现前跑红）

- **#217 阶跳形态红**：新建 `test/unit/thinking-count-batchP16.test.ts`（红先跑经测试侧
  formatThinkingCharCount 回退桩 `?? String(n)`——纯函数导出未在位时保持文件可跑），
  `npx vitest run test/unit/thinking-count-batchP16.test.ts` → **10 红 / 2 绿**：
  ①「计数与计时同拍」红（500ms 节流窗内计数变化 1 次 < 3——阶跳形态亲证）；
  ②「退役零残留」/「挂点锚」红（THINKING_COUNT_REFRESH_MS 源面在位 + onFlowTick 无计数写点）；
  ③「定格 snap」红（首写时点 t=500 ≠ 流动拍 100）；④⑤（#218 面）红（'10000' ≠ '10k' 等）。
  2 绿 = 零新增定时器锚（既有单源成立）+ i18n 双语纯模板面（既有成立）——回归基线锚。
- **#218 边界形态红**：同跑 `AssertionError: expected '10000' to be '10k'`（10,000 原值
  →「10k」断言先红亲证）；M 面 `expected '1000000' to be '1M'` 同红。
- 实现后定向复绿：4 文件（新例 12 + motion-batchM4 + smooth-counter + messages-flowtime）
  = **81 例全绿**。

## §3 P-10 变异自证（≥3 向——/tmp 备份→变异→定向跑→还原，sha256 前后核证）

| 变异 | 形态 | 定向跑结果 | 还原核证 |
|---|---|---|---|
| **A「onFlowTick 计数写点摘除」** | messages.ts onFlowTick 体去 `this.refreshLiveCharCount();` | thinking-count 12 例中 7 红 + motion-batchM4 字符计数例红 + smooth-counter ② 3 例红 = **跨 3 文件 10 红**（① 同拍断言红[窗内 0 变化] + ② 挂点锚红 + 各 DOM 面红） | `cp /tmp/mutA-messages-backup.ts` + `sha256sum -c` **成功**（2f25716a…）→ 定向复绿 12/12 |
| **B「500ms 节流复活」** | appendDelta 回插 scheduleCountRefresh() 调用 + countRefreshHandle 字段 + trailing setTimeout(500) 节流体 | thinking-count ②「退役零残留」**红**（countRefreshHandle/scheduleCountRefresh 源面命中——退役锤断言亲证） | 同款还原 sha256 **成功** → 12/12 复绿 |
| **C「格式化阈值摘除」** | formatThinkingCharCount 体回退 `return String(n)`（原值整数） | thinking-count **6 红**（k/M 边界 + 口径对齐交叉 + 流式 DOM 三面 + en 面——④⑤ 全梯） | 同款还原 sha256 **成功** → 12/12 复绿 |

还原后 messages.ts sha256 三轮恒定 `2f25716a…`（变异零仓库污染亲证）；motion.ts 全程
零变异（sha 8ae42961…）。变异红合计 **17 例次**（A 10 + B 1 + C 6）。

## §4 门禁数字（收工态）

- `npm run typecheck`（tsc --noEmit）✅ **0 错误**；
- `npm run build` ✅（esbuild 151ms——media/main.js 重构建产物正常）；
- `npm run verify:unit` ✅ **127 文件 / 1768 例全绿**（基线 126/1756 + 新文件 1 + 新例 12
  ——增量恰 = 本批新例数对账）；
- `npm run verify:integration` ⚠ **47/48 绿 + 1 已知预存 flake**（四判据定性见 §5）。

## §5 断点与残余

**断点：无**（60 分钟窗口内闭环交付）。

**已知预存 flake 四判据定性（verify:integration 唯一失败例，非本批引入）**：
①签名 = `ui-golden-dom.test.ts`「外部修改横幅出现 → 刷新消失 → 零复发；#D-01 窗口」
——`waitFor 超时：刷新确认 toast`（:823，10ms 轮询窗超时，例时 ~6s）；②复跑即绿 =
定向单跑该文件 10/10、`-t` 过滤该例 1/1 双绿，仅全量 8 文件并行负载下红（非确定性
时序竞态——waitFor 轮询窗受并行负载挤压）；③写域正交 = 本批改动面 thinking 计数显示
（messages.ts/motion.ts）× 该例消费面宿主 file-watch 轮询 + 刷新确认 toast（桥域），
零交集且 E2E 剧本无 thinking 计数断言；④预存性 = 派发令明示「已知预存 flake 签名四判据
定性留痕」，基线时代已在——本批三次全量 47/48 失败例恒同一签名。

**残余与边界留痕**：
- `webview/render/smoothCounter.ts` 模块头注释（:17-18）仍述「thinking.chars = #164 既有
  500ms 节流自续（messages.ts scheduleCountRefresh…）」——该文件不在本批写域（硬边界），
  注释级陈旧零行为影响；建议后续批次随 smoothCounter 域触及时一并重锚（驱动面实况 =
  flowTicker onFlowTick 流动拍自续）。
- 小增量（≤80 字符）显示形态微变：原 500ms 节流下单采样不可见（窗内零感知），现 10Hz
  下 400ms min 档 = 4 拍短爬升可见（8→9→10）——#217「10Hz 逐字爬升」判据的本体行为，
  终值回归口径零回退（500ms 观察位即达权威终值，smooth-counter ② 例锚定）；motion.ts
  RATE 注已留痕。
- `formatThinkingCharCount` 缩写一位小数为呈现舍入（10,170 →「10.2k」）——toFixed 同
  compactTokenCount 口径；floor 权威值不超前语义作用域 = 计数值本身（§1 表注）。
