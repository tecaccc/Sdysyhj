# TASK-077 ｜ 批 M3b：渲染升级内容七连（Issue #149/#150/#151/#152/#153/#154/#155，fresh context）

> 来源：人类指令模型回复渲染体验升级批 13 张之内容七连（完成态零重放 / 流式布局动效 / KaTeX 数学 /
> 渲染器定制包 / 链接图片策略 / 工具卡富渲染 / 工具卡卡顿标记）。批 M3a（TASK-076，#143~#148 核心六连）
> 前置已齐：增量渲染器提交点（#146）＝本批 #149 收养比对 / #150 占位挂载 / #151 流中安全占位 / #154
> 流中 defer 的共同基座。
> 执行：研发 Agent（fresh context，批 M3b）；Issue 正文以无 token 公共 GET 复核全文（权威口径，
> 2026-12-27 复核七张正文全量在案）；门禁全绿亲跑；P-10 变异自证 8 轮 36 红（/tmp 备份→变异→定向跑→
> 还原，sha256 逐轮核证）；P-23 负载压核双窗判读亲跑。

## §0 协议扩容声明 + 写域与编号防撞亲证

**编号防撞亲证（开工时点）**：`git grep -c "TASK-077" HEAD` = **0 命中** + `ls docs/tasks/ | grep 077` =
**0 文件**（071~076 已占）——本单启用 TASK-077；交付时点仓内 13 处「TASK-077」均为本批源码/测试内
前向引用（本单自引，与 TASK-076 §0 同构）。

**协议扩容（Issue #153 正文「宿主通道已有则复用，无则本 Issue 内新增一条协议消息并留痕」——无既有
可复用通道（open_external 为 URL 面 / insert_file_ref 为拖拽上报面，均非编辑器打开面），按正文授权
新增一条 union 成员**：

| 方向 | 成员 | 字段清单 |
|---|---|---|
| WebviewToHost（27→**28**） | `open_workspace_file` | `path: string`（markdown href 原文——相对/绝对路径形态，宿主解析工作区根） |

- 约束亲证：`src/panel/messages.ts` 既有成员/既有字段零触碰（union 尾部一新成员块）；HostToWebview
  30 不变；#149/#150/#151/#152/#154/#155 零协议改动（webview 渲染域内部面）。
- **宿主侧消费点移交（写域边界非产品取舍，TASK-076 §0 render_diagnostics 同款先例）**：
  `open_workspace_file` 的宿主路由（工作区根解析 + `vscode.window.showTextDocument`）须
  `src/panel/chatPanel.ts` handleWebviewMessage 增 case——该文件不在本批写权清单（现有
  `default: break` 对未知成员静默忽略，零兼容性风险、无中间态破损面）；移交面留 §6-1 承接（验收 3
  「路径点击落编辑器」的 webview 侧往返断言已全量在位：main.ts 委托 + post 通道；宿主侧断言随移交批）。

**写域亲证（P-11 并行会话探测）**：开工 `git status --short` 干净（HEAD 81bd356 批 M3a 落地 commit）；
全程零并行在途产物碰面。

**KaTeX 依赖引入授权链（Issue #151 验收 3「依赖授权面与打包口径任务单留痕」）**：
- 人类 2026-12-25 指令（批 M3 立项，Issue #149 立项评注在案：「含多条 KaTeX 数学渲染——须新依赖引入时
  走安全域人类审批——先查询是否纯自研实现再决定」→ 数学渲染纯自研不可行（排版引擎级工程量）→ devDep
  打包引入）；
- Issue #151 正文明示口径：「KaTeX 打包（devDependency 授权面任务单留痕，CSS 随 esbuild 入库——离线
  纪律保持）」——正文即授权面；
- 先例同构：#128 @lobehub/icons-static-svg devDep 精确版本 + 生成/打包消费（运行时零 node_modules 依赖）。
- 落地：`npm install --save-dev --save-exact katex` → **katex 0.19.2**（package.json devDependencies
  精确版本无前缀）；传递面 = katex 自身 dependencies commander 15.1.0（dev 标记、CLI 入口专用——
  未入任何 bundle 产物，esbuild 打包仅取 dist/katex.mjs 渲染面）；esbuild 打包口径 = webview bundle 打入 katex.mjs（media/main.js）+ CSS 随包入库
  （`webview/main.ts` import katex/dist/katex.min.css → esbuild 同名输出 media/main.css，离线纪律保持
  零 CDN/零运行时拉取）；**字体 url() 以 esbuild empty loader 剔除**（esbuild.mjs webviewOptions
  loader .woff/.woff2/.ttf → empty——KaTeX output:"mathml" 渲染面零 webfont 消费，零字体文件入库、
  vsix 零膨胀；MathML 原生渲染走系统数学字体，Chromium 109+ MathML Core）。package.json/package-lock
  变更仅限 katex 精确版本条目（diff 亲证零其他依赖变更）。

## §1 逐项修向与落点（文件:行——交付时实测）

### #149 回复完成态权威比对零重放（一致不重渲染——收尾零闪烁）

- 修向 1「权威比对」：`webview/render/messages.ts:1166`（finalize 入口 `!wasFinal &&
  tryAdoptStreamedViews` 一次性转换优先收养——已 finalize 的二次终稿恒走重放，幂等键语义保持）+
  `:1203` tryAdoptStreamedViews（块数一致 + 逐块 matchesFinalBlock；任一不匹配 → 整体重放；
  try/catch 比对失败安全降级按不一致处理）；
- 修向 2「trim 归一比对面」：TextBlockView `:422` / ThinkingBlockView `:538`（挂起尾段渲染先
  forceFlush 落地——收养判据 = DOM 现时呈现全文）；ToolCardView `:807`（id/tool/args/summary/
  status/output/outputTruncated 全字段比对——终态事件已到位的卡才可与终稿对账）；
- 修向 3「仅收尾动作」：completeForAdoption 三态——Text `:430`（降格 pending 代码块恢复上色签名：
  `markdown.ts:309` armPendingHighlightFromDom + #147 独立 200ms 定时器一次性上色——收养路径
  零重排；尾段占位清场）、Thinking `:545`（label「思考过程」+ snippet 展示态切换，内容零重排）、
  Tool `:823`（rebuildBody 终稿形态定型——类型化/富渲染与重放路径同构）；
- 修向 4「布局通道同构零分叉」：`buildFinalNodes`（聚合分组 + 平铺，重放/收养共源 `:1229`）+
  `appendMessageTailMarkers`（中止/错误尾标共源 `:1264`）+ 收养路径布局序列与现时 DOM 同序同引时
  **零 DOM 变更**（`:1221` replaceChildren 仅在分组折叠触发时执行）；
- 单测：`test/unit/render-content-batchM3b.test.ts` ①~⑥ 组（9 例）——零 mutation 断言（Issue
  明示收尾动作面豁免：流式游标/pulse 清除 + 尾段占位清场）/ 末 token 差异重放 / 块数不一致降级 /
  trim 归一 / closesFence 收养上色 / 工具卡收养哨兵（同节点零重建）+ 聚合同构 + 计时保留 1.9s /
  幂等二次终稿 / thinking 收养。

### #150 流式布局稳定与入场动效（高度占位防跳 + 新块 reveal + reduced-motion）

- 修向 1「高度占位」：`messages.ts:247` estimateBlockLines（表格行×2 行内边距近似 / 列表项数 /
  其余换行数——低估形态零副作用（min-height 为下限不生效）、高估形态预留生效）+ `:336`
  commitStable 新提交块 `data-lines` 同构 + `--sd-lines` 驱动 min-height（styles.css
  `.md > [data-lines]` min-height: calc(var(--sd-lines) × 行高 × 1em)）+ `:390` renderTailText
  尾段 `data-tail-lines` + `--sd-tail-lines`（容器级 ::after 预留——伪元素不入 .md > *:first/
  last-child 间距链；收养/全量重排清场零双重计入 `:436`）；
- 修向 2「reveal 入场」：新提交块挂 `md-reveal` 类（`:340`）——styles.css `.md-reveal`
  animation: sd-md-reveal **100ms** var(--sd-ease-out)（80–120ms 档中值，opacity + 4px
  translateY 单一缓动无弹跳）；动画一次即收尾（commit 一次性进 DOM 不再重建，类留存零重播）；
- 修向 3「动效尊重」：`@media (prefers-reduced-motion: reduce)` `.md-reveal { animation: none }`
  （styles.css 批 M3b 节 reduce 块；VS Code workbench.reduceMotion 在 webview 内映射
  prefers-reduced-motion 媒体特性——单通道覆盖两口径）；
- 单测：render-content-batchM3b.test.ts ① 组（3 例 + CSS 源断言 + commitStable 零 rAF/定时器
  结构断言——动效纯 CSS 不进帧预算）。

### #151 回复数学渲染（四形态 → KaTeX，消毒口径同步扩展）

- 修向 1「四形态数学 token」：`markdown.ts:144` tokenizeMath（inline：`$…$` `:127`
  INLINE_MATH_DOLLAR_RE **关闭定界符后随数字拒绝**（`(?!\d)` 货币对判据——「$5–$10」不成 token）
  + 开闭紧邻空白不成数学；display：`$$…$$` `:125` / `\[…\]` `:126`；`\(…\)` `:127` 同型）+
  marked 扩展 `:326`（sdMath inline extension——position 驱动词法天然保护代码面：code span/
  围栏先消费后进位，`$` 位置永不被数学 tokenizer 先占）；
- 修向 2「KaTeX 渲染」：`:162` renderMathHtml（katex.renderToString **output:"mathml"**——单一
  MathML 输出面：零内联 style、零 webfont 依赖；throwOnError:false → 错误文案保义降级为无色
  katex-error span；渲染异常 → 原文转义保义回退）；
- 修向 3「消毒口径」：`:108` KATEX_MATHML_TAGS（26 标签——0.19.2 dist MathNode 构造面全枚举实测）
  + `:113` KATEX_MATHML_ATTRS（mathml 展示属性面：mathvariant/displaystyle/notation 等 18 项，
  inert 无执行/引用语义）+ `:448` ADD_TAGS/ADD_ATTR（+target——链接 target=_blank 面）——
  **精确最小放行非全开**；
- 修向 4「流中安全占位」：未完成数学表达式（无关闭定界符）不成 token → 纯文本呈现；关闭即随尾段
  tick 渲染、块 commit 后随稳定前缀定稿（#146 完成块语义零新增分支）；转义审计：`\$` 转义不误判
  （escape tokenizer 先占 `\$` 位）、表格内 `$` 不误判（货币单格零对 / 成对格正常渲染）；
- 单测：`test/unit/markdown-math-renderer.test.ts` #151 组（7 例）——四形态 / 跨行 display /
  货币对 / 转义 / 表格 $ / 流中占位 / 代码面零数学 / XSS 探针（数学内嵌 script/img/svg 向量 →
  消毒后零危险节点 + mathml 白名单通过）/ 消毒白名单精确性。

### #152 Markdown 渲染器定制包（表格 CJK 列宽 + 源回存 + dir=auto + 纯文本快速路径）

- 修向 1「表格 CJK 列宽」：`:74` columnMinWidthsCh（全角计 2ch、封顶 16ch——TABLE_COL_WIDTH_CAP_CH
  `:71`；表头与全体数据行取最大）→ `<colgroup><col style="--sd-col-min: Nch">`（`:409`）；**消毒
  口径**：`:93` DOMPurify uponSanitizeAttribute 钩子——**仅 COL 元素 + 单变量精确模式**
  （COL_MIN_STYLE_RE `:88`）forceKeepAttr 放行，其余 style 一律 keepAttr=false 摘除（NFR-03 V14
  expression 向量口径不回退）；
- 修向 2「元素源回存」：blockquote `:386` / list `:392` / listitem `:398` / table `:404` 的
  原始 markdown（token.raw/item.raw）经 escapeAttrValue 入 `data-md-source`（复制/导出可取回原始
  源；含引号/尖括号/换行零属性逃逸）；
- 修向 3「dir="auto"」：paragraph `:381` / heading `:382` / blockquote / list / table 块级注入
  （RTL 内容自适应对齐；pre 代码面 LTR 恒定不注入）；
- 修向 4「纯文本快速路径」：`:180` isPlainProse（保守 bail 矩阵：强调/围栏/链接/表格/数学/转义/
  列表/标题/引用/autolink/续行行首空白/\r 全 bail——宁宽勿窄）→ `:431` renderMarkdown 入口命中
  即 `:199` plainProseHtml 零解析直出（与 marked 输出**逐字节等价**——空行分段 + 段内 br +
  非末行尾随空格剥除；等价性由单测逐样例对照 marked 直调基准锚定）；
- 单测：markdown-math-renderer.test.ts #152 组（5 例）——列宽（8ch 全角面 + 16ch 封顶字面锚）/
  消毒唯一放行 + 狡猾向量摘除 / 源回存三元素 + 零注入 / dir=auto 五元素 / 快速路径计数 + 逐字节
  等价 + bail 矩阵 26 样例。

### #153 链接与图片渲染策略（URL 白名单 + 工作区路径可点 + 图片省略占位）

- 修向 1「URL 白名单」：`markdown.ts:366` link renderer——http/https → `<a target="_blank"
  rel="noopener noreferrer">`（+ 消毒 ADD_ATTR target）；非白名单一律路径 span；
- 修向 2「工作区路径可点」：`:369` 非白名单 href → `<span class="md-file-link" data-file-path=
  "原文">` 可点 span；`webview/main.ts:2444` document 级事件委托（消息流增量重渲染不重绑监听）→
  `post({kind:"open_workspace_file", path})`（§0 协议成员；宿主路由移交 §6-1）；
- 修向 3「图片省略占位」：`:376` image renderer——markdown 语法图片一律 `<span class="md-img-
  omitted">图片已省略</span>`（alt 入 title 供悬停/辅助语义；零 <img> 输出 = 零破图零外链拉取）；
  **原文内嵌原始 <img> 维持既有消毒语义**（事件属性剥除、元素惰性保留——NFR-03 V02/V09 探针口径
  不回退，ui-golden-dom 双探针断言全绿亲证）；
- 单测：markdown-math-renderer.test.ts #153 组（5 例）——白名单双协议 / 路径 span 四形态 /
  图片占位 / javascript: 向量消毒回归 / data-file-path 属性面（消毒后保义保留）。

### #154 工具卡输出富渲染（markdown 全管线，流中 defer——复用正文渲染器零分叉）

- 修向 1「适用面收敛（研发定夺留痕）」：`messages.ts:695` rebuildBody——**未知工具**（args 可解析
  但分派表未覆盖）→ 输出域接 markdown 全管线（`:702` toolcard-output-md div + renderMarkdown——
  正文渲染器零分叉：表格/代码高亮/#152 列宽/#151 数学全管线随享）；**已知工具**
  （bash/read/edit/write/grep/find/ls）保持类型化原始输出语义（bash 原始终端、文件内容/命中列表
  排版保真）；**args 不可解析**（流式中间态/非法 JSON）保持 #47 通用骨架直写形态零回归
  （messages-toolcards ② 非法 JSON 既有门禁全绿亲证）；
- 修向 2「流中 defer」：富渲染仅终态执行（rebuildBody 终态门 + running 恒走骨架直写——
  #53 阶段二性能红线保持）；代码块沿 #147 pending+签名 → 独立 200ms 定时器上色；
- 修向 3「长尾折叠保持」：read 预览折叠 / bash 原始 pre / 复制全量钮（截断卡显示）语义零变化
  （typed 分派与 appendCopyButton 原路径不动，仅未知工具输出域富化）；
- 修向 4「收养路径同构」：#149 completeForAdoption → rebuildBody（真实流式时序 = 终态事件先行 +
  终稿收养，富渲染在收养路径同样定型）；
- 单测：render-content-batchM3b.test.ts #154 组（4 例）——表格+代码 defer 上色 / bash 原始语义
  （markdown 记号零解释）/ read 折叠保持 / 截断复制钮在位。

### #155 工具卡卡顿诚实标记（30s 无输出 stalled 态，恢复自清）

- 修向 1「stalled 检测」：`messages.ts:145` TOOL_STALLED_AFTER_MS = 30_000（导出可测常量，
  TOOL_ELAPSED_TICK_MS 先例）+ `:748` refreshStalled（running 专属——终态零 stalled 面，
  状态机正交子态）；**共乘既有 500ms elapsed interval**（`:743` tick 内检测——零新增计时器）；
- 修向 2「stalled 视觉态」：refresh 状态段 `:778`——文案「无响应」（TOOL_STALLED_LABEL）+
  静态警示图标（WARNING_ICON_D 换旋转盘——「跑了但没响应」诚实信号）+ `.toolcard-status-stalled`
  降调类（styles.css --sd-warning 色）；
- 修向 3「恢复自清」：`:638` appendArgsDelta / `:652` setStatus 新活动（output/状态翻转）刷新
  lastActivityAt + stalled=false → 自动回 running 态；
- 修向 4「计时器卫生」：stalled 检测零新计时器面（共乘）；卡片脱离文档自停（既有 tick 守卫）+
  终态定格停摆（既有 refreshElapsed）+ finalize 收养路径同停——vi.getTimerCount() 句柄计数断言；
- 单测：render-content-batchM3b.test.ts #155 组（4 例）——30s 触发（fake timers + 测试侧字面
  30_000 独立锚定）/ 恢复自清 / 状态机兼容（status-running 类保持 + 终态零 stalled）/ 计时器
  卫生（finalize 后零悬挂）。

## §2 设计偏差与口径注记（均正文内裁决面/研发定夺留痕，无越权扩样）

1. **#151 output:"mathml" 取代默认双输出**（正文「KaTeX 输出面（mathml/白名单 class——精确最小
   放行」）：mathml 单一输出面 = 零内联 style（katex-error 的 color 内联被既有 style 摘除口径
   吞——错误文案保义降级为无色）+ 零 webfont（Chromium 109+ MathML Core 原生渲染走系统数学字体，
   VS Code webview 面全覆盖）；若取默认双输出（html+mathml）则须放行 style 面（vlist 布局依赖）——
   与「非全开」冲突，故取 mathml 单面（正文授权面内可判定口径）。
2. **#151 inline $ 关闭后随数字判据**（正文「数字紧邻规则防货币误判」落定）：关闭定界符后随数字
   拒绝（tokenizer 前向可见面）——「$5–$10」货币对不成 token；开定界符前向数字由 position 驱动词法
   天然截断（前序 text token 消费面），未另设后向判据（不可实现面）。
3. **#152 style 单变量放行载体**（正文「DOMPurify FORBID_ATTR 同步最小放行该单一变量口径」）：
   经 DOMPurify uponSanitizeAttribute 钩子按「COL 元素 + --sd-col-min 单变量精确模式」forceKeep
   放行（其余 style 一律摘除，FORBID_ATTR style 兜底死面保持）——比整体解禁 style 精确（防
   position:fixed 类钓鱼面），比 data-* 载体少一条 attr 通道。
4. **#152 li 源回存 = item.raw 含 bullet 标记**（marked ListItem.raw 口径）——复制可取回原始源
   的完整语义（含 `- `/`1. ` 前缀），非缺陷。
5. **#154 适用面 = 未知工具富渲染**（正文「适用面收敛：明确哪些工具输出走富渲染、哪些保持纯文本
   （如 bash 原始终端语义——研发定夺留痕」）：已知七工具类型化原始语义（文件内容/终端/命中列表的
   原始排版是语义本体，markdown 化破坏缩进对齐）；未知工具（模型报告类输出——表格/结构化文本的
   实际载体）接全管线；args 不可解析保持 #47 通用卡（零回归门禁锚定）。
6. **#153 非白名单一律路径 span**（正文「非白名单 → 工作区路径链接」）：mailto:/ftp: 等异协议同
   路径形态渲染——宿主侧解析失败自兑底（webview 不杜撰可用性判断）；原文内嵌原始 <img> 维持惰性
   元素消毒语义（既有 NFR-03 门禁口径不回退）。
7. **#150 占位为行数估计下限**：min-height 下限语义——低估形态零副作用（下限不生效）、高估形态
   预留生效；渲染形态与估计的残差（表格 padding/列表行距开销）为有界常量级。真机滚动漂移的完整
   量化（jsdom 无布局引擎不可见，#D-10 同口径）= MANUAL 面留核验/真机通道；自动兜底 = 结构断言
   （data-lines/--sd-lines 承载 + CSS 源锚）+ 帧预算零进入断言。
8. **#149 收养路径收尾动作面**（正文「仅清除 pending 标记/流式游标」）：mutation 断言豁免面 =
   流式游标/pulse 清除 + 尾段占位清场（Issue 明示收尾动作）；时间戳切权威值在根节点（body 之外）。

## §3 P-10 变异自证（≥1/项；/tmp 备份→变异→定向跑→还原，sha256 逐轮核证，零仓库污染；
判据剥注释口径——变异锚均为可执行源行/常量）

| 轮 | 变异（可执行锚） | 定向跑结果（红） | 还原核证 |
|---|---|---|---|
| #149 | 收养比对撤除（matchesFinalBlock 路由恒 null → 恒重放） | render-content-batchM3b **4 红**/21（① 零 mutation + ③ trim + ④ 收养哨兵×2） | sha256 复原一致 → 复绿 |
| #150 | commitStable data-lines 占位写入撤除 | render-content-batchM3b **1 红**/21（① 占位承载） | sha256 复原一致 → 复绿 |
| #151 | 数学 tokenizer 恒 return（四形态全不成 token） | markdown-math-renderer **6 红**/21（① 四形态 + ② 表格数学 + ③ 流中完成态 + ④ 白名单面） | sha256 复原一致 → 复绿 |
| #152① | isPlainProse 判定撤防（恒真——特征文本误入快速路径） | markdown-math-renderer **18 红**/21（等价性 + bail 矩阵 + 数学面连带） | sha256 复原一致 → 复绿 |
| #152② | columnMinWidthsCh 恒 1ch（CJK 列宽失效） | markdown-math-renderer **1 红**/21（① 列宽断言） | sha256 复原一致 → 复绿 |
| #153 | link 白名单撤除（恒 `<a>`——路径 span 面丢失） | markdown-math-renderer **2 红**/21（② 路径 span + ④ 属性面） | sha256 复原一致 → 复绿 |
| #154 | 未知工具富渲染门恒关（richOutput 永不渲染） | render-content-batchM3b **2 红**/21（① 富渲染 + ④ 截断复制钮） | sha256 复原一致 → 复绿 |
| #155 | TOOL_STALLED_AFTER_MS 30_000→300_000（30s 夹具不触发） | render-content-batchM3b **2 红**/21（① stalled 触发 + ② 恢复自清） | sha256 复原一致 → 复绿 |

变异红合计 **36**（八轮，≥1/项全达标——#152 双锚两轮）；/tmp 备份用后即清（rm 亲证）；每轮还原后
定向复绿 + 末轮全量 verify:unit 复绿亲证（85 文件 1211 例）。

## §4 门禁全绿（亲跑，交付时点）

- `npm run typecheck`（tsc --noEmit）→ exit 0；
- `npm run build`（esbuild 双 bundle：dist/extension.js + media/main.js + **media/main.css 含
  katex.min.css 入包**（76.2KB，字体 url() empty loader 零入库亲证））→ exit 0；
- `npm run verify:unit` → **85 文件 1211 用例全绿**（基线 83/1169；新增 2 文件 42 例：
  markdown-math-renderer 21 + render-content-batchM3b 21）；
- `npm run verify:integration` → **8 文件 48 用例全绿**（golden 回放零扰动——UI-XSS 探针双枚
  img/14 族语料循环/工具卡终态/用户回声全绿：#153 链接改造与 #151 数学面对既有消毒链零回退亲证）；
- **P-23 负载压核亲跑（双窗判读口径）**：
  - 单元面：8× CPU 压力（4 逻辑核 2× 满载）下时序敏感 6 文件（render-content-batchM3b/
    markdown-math-renderer/code-highlight-decouple/stream-text-incremental/
    messages-render-budget/render-pump）134 → 82 例全绿（净态绿 + 负载绿——新增时序面
    （30s stalled/200ms 上色/帧冲刷）负载窗稳定）；
  - 集成面：8× 满载单跑 1 红——**golden-timing-interleave「刷新确认 toast」超时 = 存量负载敏感面
    非本批回归**（TASK-076 §4 同款同形红：真 SessionFileWatcher 50ms 轮询 × CPU 饱和窗口，
    #D-01/#D-12/R-50 同族；净态三连复绿 48/48 亲证×2。按 P-23① 负载敏感口径留痕不阻塞，
    session 域另批承接）。

## §5 重锚清单（结构演进的断言随迁——锚文本语义不减）

| 测试文件 | 重锚内容 | 驱动 |
|---|---|---|
| ui-versions.test.ts | PINNED_DEV_DEPENDENCIES 增 katex 0.19.2（devDep 冻结基线清单 + 授权链注记；⑦ 无用依赖门由 webview import 消费面满足） | #151 §0 |
| model-rich-row.test.ts | union 计数 WebviewToHost 27→28（open_workspace_file，§0 引注） | #153 §0 |
| ui-isolation.test.ts | webviewOptions 逐字锚随迁（katex css 入包 + 字体 empty loader 块 + 批 M3b 重锚注记） | #151 §0 |
| ui-budget.test.ts | ③ webview bundle 镜像构建同参增 loader（与 esbuild.mjs 生产配置一致） | #151 §0 |
| visual-spacing.test.ts | 算术自洽 xs 79→80 + radius-sm 34→35（.toolcard-output-md 块距 + .md-img-omitted 圆角；裸档值哨兵面：margin 档值 token 化） | #153/#154 |
| visual-typography.test.ts | 五档算术 sm 36→37 + md 18→19（图省略占位 + 富渲染输出域字号） | #153/#154 |
| webview-split-guard.test.ts | main.ts 2807→2826（+19：#153 路径点击委托 + #151 css import）+ 守恒式 4463→4482 | #153/#151 |
| styles.css 批 M3b 节 | Issue 号无 # 裸写（避三位 hex 误伤——toolcards-batchC 先例口径；六处段注） | 批 M3b |

## §6 遗留与移交（非本批写权面/后续批对象）

1. **#153 宿主侧 open_workspace_file 路由**：chatPanel.ts handleWebviewMessage 增 case →
   工作区根解析 + `vscode.window.showTextDocument`（找不到文件 toast 兑底）——写域外移交（§0 声明；
   现有 default:break 静默忽略零破损面，webview 侧点击委托 + post 通道已全量在位可 grep；验收 3
   宿主半程断言随该批闭环）。
2. **#150 真机滚动漂移量化**：jsdom 无布局引擎（#D-10 口径）——真机观感 = MANUAL 面留核验/真机通道；
   自动兜底 = 占位结构断言 + CSS 源锚 + 帧预算零进入断言（本批已锚）。
3. **#151 KaTeX 真机渲染观感**：MathML 原生渲染的字体/基线/分数排版观感为 jsdom 不可见面（P-02
   残差留痕）；自动兜底 = 四形态 mathml 结构断言 + 消毒白名单探针（本批已锚）。
4. **golden-timing-interleave 负载敏感面（存量，非本批引入）**：TASK-076 §6-4 同款同形——session
   域时序断言负载窗加固另批承接（P-23① 口径留痕：净态绿 + 负载红 ≠ 代码回归）。
5. **TODO-List 通道 A / Issue 回写（agent:done）**：总调度域（发版闭环时点同步）。

## §7 自检声明

- 写权限范围亲证：`git status --short` = webview/render/{markdown,messages}.ts（渲染域改造）+
  webview/main.ts（#153 委托 + #151 css import）+ webview/styles/styles.css（批 M3b 节）+
  src/panel/messages.ts（§0 协议声明域——union 尾部一新成员块，既有成员/字段零触碰）+
  esbuild.mjs（#151 打包口径同步）+ package.json/package-lock.json（**仅 katex 0.19.2 devDep
  精确版本条目，零其他依赖变更**）+ test/unit/{markdown-math-renderer,render-content-batchM3b}
  .test.ts（新）+ test/unit/{ui-versions,model-rich-row,ui-isolation,ui-budget,visual-spacing,
  visual-typography,webview-split-guard}.test.ts（重锚）+ 本任务单——全部在本批授权/声明域内；
- 越界隔离亲证：docs/requirements.md / test-cases / verification / DevelopmentGuidelines /
  chatPanel.ts（§6-1 移交面）/ extension.ts / sessionStore / hostActions 零触碰；
- 协议域核验：HostToWebview 30 / WebviewToHost 28（union 计数门禁重锚亲证）；新增成员形态 =
  Issue #153 正文授权口径（{kind, path}）；
- KaTeX 授权链亲证：§0 三源（人类指令 + Issue 正文 + #128 先例）；打包 = devDep 精确版本 +
  esbuild 入包 + CSS 随包 + 字体 empty loader（离线纪律保持——零 CDN/零运行时拉取/零字体入库）；
- 无 git 写操作（无 commit/tag/branch/stash——总调度统一提交；git grep/ls 只读亲证编号防撞）；
- 无平台写操作（GitHub Issue 仅无 token 公共 GET 复核正文——只读）；
- 变异演练全程 /tmp 副本（零仓库污染，sha256 逐轮核证用后即清 rm 亲证）。
