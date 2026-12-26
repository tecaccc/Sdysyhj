# TASK-076 ｜ 批 M3a：渲染升级核心六连（Issue #143/#144/#145/#146/#147/#148，fresh context）

> 来源：人类指令模型回复渲染体验升级批 13 张之核心六连（渲染事件泵 / 诊断通道 / 块切分器 /
> 稳定前缀增量渲染 / 高亮去耦 / 三级降级——#146 正文自证「同批：高亮去耦/三级降级/完成态零
> 重放/布局动效（消费本渲染器的提交点）」）。
> 执行：研发 Agent（fresh context，批 M3a）；Issue 正文以无 token 公共 GET 复核全文（权威口径，
> 2026-12-27 复核六张正文全量在案）；门禁全绿亲跑；P-10 变异自证 8 轮 19 红（/tmp 备份→变异→
> 定向跑→还原，sha256 逐轮核证）。
> 前置衔接：批 M1/M2（TASK-074/075 模型域）零关联面；R37 节流体系（#D-09/#39，TASK-019）
> 随 #146 三档参数化退役收敛。

## §0 协议扩容声明 + 写域与编号防撞亲证

**编号防撞亲证（开工时点）**：`grep -rn "TASK-076" docs/ TODO-List.md CHANGELOG.md src/ webview/
test/ scripts/` = **0 命中**（071~075 已占）——本单启用 TASK-076，文件名/标题/正文自称/引用四处
一致；本批源码/测试内 8 处「TASK-076」均为本单前向引用（交付时点 grep 计 9 文件）。

**协议扩容（Issue #144 正文「render_diagnostics 消息回宿主（一条协议消息，宿主 logger 留痕；
默认 debug 级不打扰）」——正文即授权面，派发纪律「若为新成员须任务单 §0 声明」随本节兑现）**
——新增一条 union 成员：

| 方向 | 成员 | 字段清单 |
|---|---|---|
| WebviewToHost（26→**27**） | `render_diagnostics` | `counters: RenderDiagnosticsCounters`（六字段全量计数面：mergedDeltas/maxQueueDepth/rafDrains/fallbackDrains/slowFrames/stalls——共享接口随协议文件落位）/ `reason: "interval" \| "stall"`（研发定夺留痕：30s 周期打包 / 卡顿触发双上报路径） |

- 约束亲证：`src/panel/messages.ts` 既有成员/既有字段零触碰（新增共享接口 RenderDiagnosticsCounters
  + WebviewToHost 尾部一新成员块）；HostToWebview 30 不变；#143/#145/#146/#147/#148 零协议改动
  （#143 正文自证「纯内部模块，零协议改动」）。
- 宿主侧消费点移交（**写域边界非产品取舍**，#138 设置屏行同款先例）：`render_diagnostics` 的
  logger.debug 留痕 case 须 `src/panel/chatPanel.ts` handleWebviewMessage 路由——该文件不在本批
  写权清单（现有 `default: break` 对未知成员静默忽略，零兼容性风险、无中间态破损面）；开工
  progress update 已向总调度示明（移交往候无回复即按移交口径落档，§6-1 承接）。

**写域亲证（P-11 并行会话探测）**：开工 `git status --short` 干净（HEAD 29705a6 立项 commit）；
全程零并行在途产物碰面。

## §1 逐项修向与落点（文件:行——交付时实测）

### #143 渲染事件泵：帧预算队列排干（8ms/帧）+ 同目标 delta 合并 + 可见性门控

- 新模块 `webview/render/renderPump.ts`（渲染域内部层，零协议改动）：
  - 修向 1「入队 + rAF 排干 + 帧预算」：`renderPump.ts:202-247`（drain 循环——`:228` deadline =
    now + PUMP_FRAME_BUDGET_MS（:53，8ms）逐条目预算检查，超预算留到下一帧）+ `:142`
    createRenderPump（now 注入默认 performance.now）；
  - 修向 2「同目标 delta 合并」：`:265-284` enqueue（自尾向首扫描合并；delta 族原地拼接 /
    toolcall_status·message_final 尾项覆盖 / stream_start·toolcall_start·user_message 首项恒胜）；
  - 修向 3「125ms 兜底」：ensureScheduled（rAF + PUMP_FALLBACK_DRAIN_MS(:54) 双排；rAF 正常
    运转即撤销兜底防双排干）；
  - 修向 4「队列卫生」：head 指针推进 + PUMP_QUEUE_COMPACT_THRESHOLD(:55) 1024 阈值整体压缩；
  - 修向 5「旁路直发」：main.ts 分派口路由（渲染/视图面八 case 经泵、其余 case 原路径零变化）
    ——`webview/main.ts:2575-2599`（七渲染 case 泵路由）+ `:2568`（user_message 泵路由）+
    `:2448-2516`（dispatchRenderAction 分派体——原 case 体纯迁移，下游视图零改动）；
  - 修向 6「可见性门控」：drain 隐藏分支（无关键事件暂停排干 + 关键地平线保序投递——先序
    delta 必先于 final 落地防迟到 delta 污染权威终稿）+ visibilitychange 显形续排（:259-265）+
    `webview/main.ts:688`（clearMessages → pump.reset() 会话权威重建点清泵）。
- 单测：`test/unit/render-pump.test.ts`（新，14 例）——预算单帧条目数/合并计数与保序/兜底
  推进/隐藏暂停+显形恢复+关键可达/最大深度采样 + ⑥ 旁路结构门（main.ts 恰八 enqueue 路由、
  error/run_state case 零入队——源面结构断言）。

### #144 渲染性能诊断通道：慢帧/卡顿/合并计数上报 render_diagnostics

- 修向：计数器内嵌泵内（`renderPump.ts:96-105` PumpCountersState + `:240-246` drain 等待
  采样点）
  ——合并数/最大队列深度/排干次数（rAF:兜底两源）/慢帧（等待 ≥100ms）/卡顿（等待 ≥2s，10s
  节流上报一次 RENDER_STALL_REPORT_THROTTLE_MS(:63)）；上报通道 `maybeReport`（:180-198 双
  路径：stall 触发 10s 节流 + interval 30s 周期打包）→ post({kind:"render_diagnostics",
  counters, reason})；协议面 `src/panel/messages.ts:26-43`（RenderDiagnosticsCounters 共享接口）
  + `:333-343`（WebviewToHost 新成员，§0）。
- 单测：render-pump.test.ts ⑤ 组（4 例）——慢帧/卡顿夹具（单条目耗时推虚拟时钟制造队内等待）/
  卡顿 10s 节流（窗内单报、窗外再报）/30s 周期打包全计数面/隐藏期不计。

### #145 Markdown 块切分器：commit boundary 纯函数模块

- 新模块 `webview/render/blockSplitter.ts`（零 DOM 依赖纯函数；#146 前置）：
  - 接口：`createMarkdownStreamSplitter()`（`:187`——append 增量喂入 + takeCommitBoundaryAndTail
    → {boundary, tailLength, closesFence}，Issue 正文权威口径）+ `computeCommitBoundary`（`:152`
    纯函数等价面——同输入恒同输出，append 与整段喂入恒同输出（测试锚））；`openFenceMarkerOf`
    （`:200`——尾段未闭合围栏定界符探测，#146 合成闭合消费点）；
  - 边界判定：`scanLines`（`:89` 单遍行扫描——围栏状态机 + 空行分段 + 段族分类）+ 判定规则
    （文件头注：空行完成非续接族 / list·quote 跨空行续接段链回退（防列表切两半）/ 未闭合围栏
    回退开启行（嵌围栏段内保守回退段链起点）/ setext·表格渐现同段不 commit（紧邻性天然阻断））；
  - 升级位：导出面 = 纯函数签名（string → CommitBoundaryResult），实现可整体替换 wasm/native
    不动消费面（#146 仅消费三字段）。
- 单测：`test/unit/block-splitter.test.ts`（新，51 例）——表驱动 46 例（半截围栏/表格渐成/
  setext 渐现/列表跨空行续接/引用续块/缩进嵌围栏/hr 三态/有序列表/\r\n 容忍等流式中途形态；
  期望 boundary 逐例手算字面量）+ 纯度双面（源面零 DOM 依赖剥注释断言 + append 三粒度切分
  等价）+ 256KB 毫秒级夹具（P-23 注记：500ms 量级回归绊网非帧预算口径，负载敏感）。

### #146 正文流式渲染改稳定前缀+尾段增量（R37 两常量退役）

- 新基座 `webview/render/streamText.ts`（正文与 thinking 实例族共用渲染器，#146 正文口径）：
  - 三档自适应节流：`:21-27` TEXT_RENDER_TIER*（≤8KB rAF / 8–32KB 50ms / >32KB 100ms）——
    **R37 两常量（8KB rAF 线 / 80ms 单档）自 webview/render/messages.ts 退役**（原 :108-120
    常量块改三档注记 :111-115）；
  - 增量路径：`:199` renderIncremental（块切分器 boundary 前 commit 一次 + 尾段每 tick 重渲染
    ——lastTailChars 观测面：单帧重析量 = 尾段长度，与累计长度无关）；
  - 隐藏跳过 + 强刷：`:44-56` pendingVisibleFlush 注册表 + visibilitychange 模块级监听（显形
    强刷一次）+ finalizeText 恒强刷；
  - host 接口（`:30-41`）：commitStable / renderTailText / renderFullFallback / renderPlainText
    四钩子——markdown 与纯文本两消费面注入。
- `webview/render/messages.ts` 消费面：
  - TextBlockView（`:279`）：commitStable（`:301` 平铺结构前缀 commit——.md > *:first/last-child
    CSS 间距链零回退）/ renderTailText（`:312`——closesFence 补同定界符（```/~~~）闭合再解析
    + 尾段状态保持（代码块滚动位置/details 展开态采集回放 :317-321/:346-353）+ 尾段节点
    data-md-tail 标记 + 未完成代码块降格纯 pending（#147 联动 :338-344））/ renderFullFallback
    （`:359` 二档全量 + preserveFocusDuring 焦点保持 `:379`）/ renderPlainText（`:368` 三档
    textContent + <wbr> 逐段拼接零 HTML 解析）；
  - ThinkingBlockView（`:402`）：纯文本钩子（稳定前缀文本节点 + 常驻尾节点 textContent）——
    实例族同构共享调度/隐藏/降档基座。
- 单测：`test/unit/stream-text-incremental.test.ts`（新，16 例）——A 层基座直测（commit/尾段
  契约、32KB 单帧重析量结构代理、三档粒度、隐藏跳过强刷、#148 链）+ B 层真链路（稳定段
  MutationObserver 零重排、半截围栏形态稳定、尾段状态保持、thinking 同构、终稿权威）；
  门禁重锚 `test/unit/messages-render-budget.test.ts`（**全文件重写为三档口径**，5 例——
  P-18 四向变异自证注记随迁）。
- **验收 2 对照留痕（#39 帧预算口径复测，jsdom 量级代表性、脚本全文+输出=/tmp/m3a-bench）**：
  | 累计码元 | 改造前全量重析 ms/tick | 改造后增量 tick ms/tick |
  |---|---|---|
  | 4,980 | 15.69 | 0.01 |
  | 19,930 | 25.58 | 0.00 |
  | 39,930 | 47.36 | 0.00 |
  | 79,930 | 84.99 | 0.00 |
  （改造前 5KB 即近 16.67ms 帧预算、随累计线性；改造后与累计长度无关——尾段 ≈92 码元重析量级。）

### #147 语法高亮与渲染去耦：完成块签名去重 + 流中 pending 标记

- `webview/render/markdown.ts` 重构（code renderer 渲染时零同步高亮）：
  - 签名去重：`:39` highlightCache（签名 = 语言 + \0 分隔符 + 文本；上限 512 全清重建）+
    code renderer（`:106`——缓存命中直出已高亮 HTML 零 hljs 调用）；
  - 流中 pending：缓存未命中 → 纯转义 + data-code-block-pending + data-code-sig
    （encodeURIComponent 签名承载——属性值零引号/尖括号注入面）；
  - 独立 200ms 定时器：`:55` scheduleHighlightFlush（懒启动单例）+ `:64`
    flushPendingHighlights（文档级扫描 → 签名解码 → 查缓存/同步高亮 → 原位替换——
    **探针实证修复一处实现缺陷：属性承载为编码形态，须先 decodeURIComponent 再切分
    （裸 \0 检查恒假致上色永不发生，/tmp 探针定位后修复，畸形签名防御性摘除）**）；
  - 尾段未完成代码块（#146 closesFence 半截围栏）由 TextBlockView 降格纯 pending（去签名，
    messages.ts:338-344）——本定时器对其零处理，完成前不上色。
- 单测：`test/unit/code-highlight-decouple.test.ts`（新，5 例）——vi.mock hljs 调用计数门禁
  （渲染时零调用/200ms 恰一次上色/同签名重渲染零新增/新签名各恰一次/流中纯 pending 零上色/
  未知语言纯转义零负担 + python 正常探测）。

### #148 渲染三级降级：增量→全量回退→纯文本兜底

- 修向：`streamText.ts` renderNow 档链（`:168-182`——增量抛错 → degradeTo(2) console.warn
  留痕 → legacy 全量；legacy 再抛错 → degradeTo(3) → 纯文本）+ 单向粘滞（`:211` degradeTo
  只升不回；新实例 = 新一轮消息 = 回增量档）+ finalizeText 链上兜底（`:102-117` 权威终稿在
  粘滞档上重排）；二档焦点保持（messages.ts preserveFocusDuring——降档全量重渲染不重建打断
  焦点/交互态元素）；三档纯文本 + <wbr>（textContent 形态零 HTML 解析——任何解析器缺陷不致
  白屏，长词/长 URL 仍可换行）。
- 单测：stream-text-incremental.test.ts ⑥ 组（3 例，**in-suite 注入故障**——增量炸→全量成功 +
  warn 两痕 + 粘滞；全量再炸→纯文本完整承载；新实例回增量档 + finalize 链兜底）；
  P-10 变异另证真链路（§3 MUT-#148：降档粘滞撤除 → 3 红）。

## §2 设计偏差与口径注记（均正文内裁决面/研发定夺留痕，无越权扩样）

1. **#143 失焦语义**（正文「document.hidden/失焦」并列）：门控取 document.hidden 单通道——
   窗口可见但失焦仍排干（防可见面板冻结；浏览器 rAF 后台节流自然降频），blur 事件不另设门。
2. **#144 「帧间隔」口径落定**：慢帧/卡顿采样 = **队内等待时延**（dispatch 时点 − 入队时点；
   合并条目取首入队）——空窗重启（idle 30s 后首 delta 等待 ≈1 帧）不误报、rAF/兜底双阻塞的
   真卡顿才达 2s 级；隐藏期派发不计（后台 rAF 挂起为用户暂停非卡顿）；慢帧/卡顿分桶互斥
   （≥2s 归卡顿桶不重复入慢帧桶）。
3. **#144 宿主侧 logger 消费移交**（§0 已声明——chatPanel.ts 不在本批写权；default:break
   静默忽略零兼容风险；验收 3「宿主侧日志可见」随移交批承接）。
4. **#143 合并扫描硬边界**（#D-04 迟到 toolcall_status 契约）：message_final 落队即停止回扫
   ——final 后到达的同键条目按到达序入队，防「并入 final 前槽位 → 早到序生效 → 被终稿重建
   覆盖丢失」（golden TOOL E2E 实证捕获后修复 + 回归用例锚定，render-pump.test.ts ② 组）。
5. **#143 user_message 经泵**（正文「少量非渲染类消息不经队列」的对面收窄）：用户回声属视图面
   消息（DOM 追加序与流式 final 保 FIFO——直发会在 final 尚在泵队时插入错序）；七渲染成员
   之外的最小扩面，帧级延迟无感。
6. **#145 保守 commit 语义**：尾随换行 ≠ 空行（"p1\n" 末尾空串为切分行工产物——setext 渐现
   窗口不得误判完整，scanLines 起点守卫）；hr/ATX 标题/已闭合围栏无后随空行不 commit（跨空行
   重解释风险清零优先于 commit 急切度；常见流式形态（段间空行/围栏+空行）均正常定稿）。
7. **#146 平铺结构**：稳定/尾段无包裹层（.md 直接子节点平铺 + data-md-tail 标记）——
   styles.css .md > *:first/last-child 间距链与全部既有选择器零回退（零 CSS 改动面）。
8. **#148 粘滞口径**：单消息流内粘滞（新实例回增量档）——正文「单次会话内降档单向粘滞 +
   新一轮消息重置」按消息轮语义落定（会话级粘滞与「新一轮重置」自相矛盾，取可判定口径）。
9. **#147 未知语言不入上色队列**：无 hljs 支持语言纯转义零签名零定时器负担（降级转义路径
   既有语义保持——text 未变即无观测面变化）。

## §3 P-10 变异自证（≥1/项；/tmp 备份→变异→定向跑→还原，sha256 逐轮核证，零仓库污染；
判据剥注释口径——变异锚均为可执行源行/常量）

| 轮 | 变异（可执行锚） | 定向跑结果（红） | 还原核证 |
|---|---|---|---|
| #143 | PUMP_FRAME_BUDGET_MS 8→800（帧预算失效） | render-pump **2 红**/14（① 预算条目数 + ⑤ 慢帧夹具） | sha256 复原一致 → 复绿 |
| #144 | RENDER_STALL_REPORT_THROTTLE_MS 10_000→0（节流失效恒报） | render-pump **1 红**/14（⑤ 卡顿 10s 节流窗内单报断言） | sha256 复原一致 → 复绿 |
| #145 | LIST_RE 判据失效（列表族恒 other） | block-splitter **5 红**/51（跨空行续接/嵌围栏段链回退族） | sha256 复原一致 → 复绿 |
| #146① | TEXT_RENDER_TIER1_RAF_LIMIT_BYTES 8192→16384（rAF 档误判） | messages-render-budget **1 红**/5（③ 阈值端点帧冲刷不渲染） | sha256 复原一致 → 复绿 |
| #146② | TEXT_RENDER_TIER2_THROTTLE_MS 50→10（50ms 档下调） | messages-render-budget **2 红**/5（① 首渲染 + 间隔断言） | sha256 复原一致 → 复绿 |
| #147① | code renderer 缓存查询撤除（恒 miss） | code-highlight-decouple **1 红**/5（③ 同签名零新增断言） | sha256 复原一致 → 复绿 |
| #147② | scheduleHighlightFlush 恒 return（定时器停排） | code-highlight-decouple **4 红**/5（②③④⑤ 上色路径族） | sha256 复原一致 → 复绿 |
| #148 | degradeTo 粘滞升级撤除（恒不降档） | stream-text-incremental **3 红**/16（⑥ 三档注入故障组） | sha256 复原一致 → 复绿 |

变异红合计 **19**（八轮，≥1/项全达标）；/tmp 备份用后即清（rm 亲证）；每轮还原后全量
verify:unit 复绿亲证（末轮 83 文件 1169 例全绿）。附带实现缺陷捕获：#147 探针实证
（data-code-sig 编码形态裸 \0 检查恒假 → 上色永不发生）——修复 + 用例锚定后复绿。

## §4 门禁全绿（亲跑，交付时点）

- `npm run typecheck`（tsc --noEmit）→ exit 0；
- `npm run build`（esbuild 双 bundle：dist/extension.js + media/main.js）→ exit 0（renderPump/
  blockSplitter/streamText/markdown/messages 增量随 webview bundle 打包亲证）；
- `npm run verify:unit` → **83 文件 1169 用例全绿**（基线 79/1082；新增 4 文件 86 例：
  block-splitter 51 + render-pump 14 + stream-text-incremental 16 + code-highlight-decouple 5；
  messages-render-budget 4→5 例重写净增 1；重锚面见 §5）；
- `npm run verify:integration` → **8 文件 48 用例全绿**（golden 回放零扰动——渲染事件泵在
  冻结 bundle 真链路下 E2E 亲证：user 回声/流式 delta/工具卡终态（#D-04 迟到状态经泵保序）/
  XSS 消毒链全绿）；
- **P-23 负载压核亲跑（双窗判读口径）**：
  - 单元面：8× CPU 压力（4 逻辑核 2× 满载）下时序敏感 8 文件（composer×2/error-dual-channel/
    stream-text-incremental/render-pump/block-splitter/code-highlight-decouple/messages-render-budget）
    134 例全绿——净态绿 + 负载绿。
  - 集成面：8× 满载五连跑，golden 四用例（prompt-basic/steer-followup/UI-XSS/TOOL）全绿
    （批内引入的收敛竞态已以 DOM 收敛等待重锚封闭：run_state 旁路直达先行 vs 终稿经泵帧
    派发——§5 重锚行）；**golden-timing-interleave 负载窗红为存量负载敏感面非本批回归**
    （基线对照亲证：git archive HEAD 导出 /tmp 副本同负载 2/2 同形红——「waitFor 超时：刷新
    确认 toast」:819，真 SessionFileWatcher 50ms 轮询 × CPU 饱和窗口，#D-01/#D-12/R-50 同族；
    净态三连复绿。按 P-23① 负载敏感口径留痕不阻塞，session 域另批承接）。

## §5 重锚清单（结构演进的断言随迁——锚文本语义不减）

| 测试文件 | 重锚内容 | 驱动 |
|---|---|---|
| messages-render-budget.test.ts | 全文件重写：R37 两常量口径（80ms 单档）→ #146 三档口径（8192/32768/50/100 四 TEST_EXPECTED_* 字面量；零被测常量 import；P-10 四向变异注记随迁） | #146 |
| model-rich-row.test.ts | union 计数 WebviewToHost 26→27（render_diagnostics，§0 引注） | #144 §0 |
| webview-split-guard.test.ts | 阈值守卫回线下（main.ts 2750→2807）+ 守恒式 4406→4463（批 M3a 净增 57：泵接线面 51 + user_message 泵路由 6；webview/render/* 新模块不入三文件域守恒算式——#128 先例） | #143 |
| error-dual-channel.test.ts | 渲染类消息经泵帧派发——三用例改 async + drainPumpFrame 帧节拍等待（生产语义：至迟下一帧/125ms 具底可达；旁路 error 类仍同步直达零等待） | #143 |
| composer-batch-a.test.ts / composer-batch-a-restore.test.ts | user_message 回声出列断言改有界确定性等待（帧预算 8ms 下单帧派发超预算顺延一帧——golden waitFor 同口径，非 flaky：jsdom 单线程帧回调必达，2s 上界） | #143 |
| ui-golden-dom.test.ts（集成） | TOOL 剧本终态断言改活查询（终稿重建 DOM 节点换代，断言不得缓存跨终稿边界节点引用）+ 四用例 DOM 收敛等待重锚（prompt-basic 条数+文本 / steer-followup 三轮全量文本 / UI-XSS 双枚探针 img / timing-interleave 条数——run_state 旁路直达先行，终稿断言须收敛后判） | #143/#146 |
| messages.test.ts | ② 头注「整 buffer 全量重排」→「尾段一次重渲染」（注释精度随迁，断言语义零变化——四用例原样全绿） | #146 |

## §6 遗留与移交（非本批写权面/后续批对象）

1. **#144 宿主侧 logger 消费**：chatPanel.ts handleWebviewMessage 增 render_diagnostics case →
   logger.debug（默认 debug 级不打扰——Issue 正文口径）——写域外移交（§0 声明；开工 progress
   update 已示明，验收 3 随该批闭环；现 default:break 静默忽略零破损面，webview 侧上报链已
   全量在位可 grep）。
2. **#146/#143 真机观感**：帧预算/排干节奏/尾段增量的真实帧率与交互手感为 jsdom 同步帧代理
   判据（#D-10 口径——无布局/帧引擎）；真机观感 = MANUAL 面留核验/真机通道（自动兜底 =
   本批三档粒度门禁 + 稳定段零重排观察计数门禁）。
3. **同批余张**（#149~#155 十三连之后七张：完成态零重放/布局动效等）——「消费本渲染器的提交
   点」（#146 正文自证），另批派发。
4. **golden-timing-interleave 负载敏感面（存量，非本批引入）**：8× 满载下 waitFor「刷新确认
   toast」超时红（基线 /tmp 导出副本同负载 2/2 同形红亲证；净态恒绿）——真 SessionFileWatcher
   轮询 × CPU 饱和窗口（#D-01/#D-12/R-50 同族）；session 域时序断言的负载窗加固另批承接
   （P-23① 负载敏感口径留痕：净态绿 + 负载红 ≠ 代码回归）。
5. **TODO-List 通道 A / Issue 回写（agent:done）**：总调度域（发版闭环时点同步）。

## §7 自检声明

- 写权限范围亲证：`git status --short` = webview/render/{blockSplitter,renderPump,streamText,
  markdown,messages}.ts（render/** 渲染域——其中 blockSplitter/renderPump/streamText 三新模块 +
  markdown/messages 改造）、webview/main.ts、src/panel/messages.ts（§0 协议声明域）、
  test/unit/{block-splitter,render-pump,stream-text-incremental,code-highlight-decouple}.test.ts
  （新）、test/unit/{messages-render-budget,model-rich-row,webview-split-guard,error-dual-channel,
  composer-batch-a,composer-batch-a-restore,messages}.test.ts（重锚）、
  test/integration/ui-golden-dom.test.ts（重锚）、本任务单——全部在本批授权/声明域内；
- 越界隔离亲证：docs/requirements.md / test-cases / verification / DevelopmentGuidelines /
  hostActions / sessionStore / chatPanel.ts（§6-1 移交面）/ extension.ts / technical-design.md
  零触碰；styles.css 零改动（#146 平铺结构保持既有选择器面）；
- 协议域核验：messages.ts 既有成员/既有字段零触碰（diff 亲证：新增 RenderDiagnosticsCounters
  接口 + WebviewToHost 尾部一新成员块）；union 计数 HostToWebview 30 / WebviewToHost 27；
- 无 git 写操作（无 commit/tag/branch/stash——总调度统一提交）；
- 无平台写操作（GitHub Issue 仅无 token 公共 GET 复核正文——只读）；
- 变异演练全程 /tmp 副本（零仓库污染，sha256 逐轮核证用后即清 rm 亲证）；临时基准脚本
  /tmp/m3a-bench（全文+输出即证据，仓库内零残留亲证）。
