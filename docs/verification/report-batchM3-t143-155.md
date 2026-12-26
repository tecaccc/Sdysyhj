# 批 M3 独立核验报告（交付 3324922 = M3a #143~#148 六连 + M3b #149~#155 七连 + 宿主路由承接）

> 核验 Agent（研发规范「测试 Agent·核验阶段」，fresh context）｜2026-12-26 16:49｜预算 90 分钟内完成
> 纪律执行：不采信研发自述（任务单/commit 报文一律当宣称）——全部命令亲跑、锚点亲读、变异亲做；
> 主仓 /data/workspace/Sdysyhj 全程只读（末态 HEAD 3324922 亲证未动）；执行域 =
> /tmp/sdysyhj-verify-r28/repo（--no-hardlinks 克隆，checkout ready-for-verify-r28 = 3324922）；
> 变异 = /tmp 备份→改→定向跑→还原，逐轮 sha256 核证还原一致；零平台写操作（Issue 正文 = 无 token
> 公共 GET 十三张全文复核：#143~#155 state=open，标题与正文本轮亲拉亲读）；唯一产物 = 本报告。

## ① 总结论

**PASS（附 1 项声明性移交未闭环发现 VF-1，无功能风险）**——十三张 Issue 交付面代码全部在位且可锚：
门禁六项亲复跑全绿（typecheck/build/unit 1211/integration 48/裸跑 1259/audit 双口径 0）；
KaTeX 安全面（最重项）四形态/消毒白名单/货币转义表格三不误判/流中占位/打包口径/授权链全部亲证；
协议纪律恰两新成员零触碰既有面；#148 三级降级链/#149 收养语义/宿主路由承接深验成立；
变异自证 11 轮（9 红 66 失败锚 + 3 未红=纵深防御正面证据），全部还原核证 + 变异后全量裸跑复绿。

## ② 环境与门禁亲复跑（A 项）

| 门禁 | 结果 | 证据 |
|---|---|---|
| npm ci | exit 0（--prefer-offline --no-audit --no-fund） | npmci.log EXIT=0 |
| typecheck | exit 0 | tsc --noEmit 零输出 |
| build | exit 0 | dist/extension.js 140.0kb + media/main.js 1.3mb + main.css 77.3kb |
| unit | 85 文件 / 1211 测试全绿 | 32.89s |
| integration | 8 文件 / 48 测试全绿（含 pi-real-smoke 1/1 真跑） | 5.47s |
| 裸跑（vitest run 无过滤） | 93 文件 / 1259 测试全绿 | 34.19s |
| audit --omit=dev | found 0 vulnerabilities | exit 0 |
| audit（全依赖含 dev） | found 0 vulnerabilities（katex 0.19.2 新引入面双口径均 0） | exit 0 |
| P-08 | registry `@earendil-works/pi-coding-agent` = **1.12.0** vs lock 1.8.0 | `npm view` 亲跑；R-78 open 维持（既有登记项，漂移 4 minor，非本批引入——本批依赖变更仅 katex 新增 devDep） |

变更面：基线 29705a6 → 交付 3324922 共 33 文件 +4430/−308；M3a 段（→81bd356）20 文件
+2760/−279；M3b 段（81bd356→3324922）19 文件 +1680/−39。任务单 TASK-076/077 在 docs/tasks/
（作宣称面读，不采信其自述结论——下列证据均为本轮独立复现）。

## ③ 核心面深验（B 项）

### 3-1 #151 KaTeX 安全面（最重项）——全链亲证

- **四形态 token**（markdown.ts:128-131 亲读）：`$…$`（`(?!\d)` 货币判据 + 开闭紧邻空白拒绝）、
  `\(\…\)`、`$$…$$`、`\[…\]`；marked 扩展 `sdMath`（inline 级，:326-345，start 钩子词法剪枝）。
  测试锚：四形态用例 + display 跨行 + **货币对 `$5–$10` 不误判** + **`\$` 转义不误判** +
  **表格内 `$` 不误判**（货币单元零数学/成对数学单元恰渲染）+ 流中未完成表达式纯文本 +
  code span/围栏内 `$` 字面——markdown-math-renderer.test.ts ①②③ 全绿（正文验收标准 1 复核成立）。
- **DOMPurify mathml 白名单精确性（非全开）**（markdown.ts:108-119 亲读）：`KATEX_MATHML_TAGS`
  恰 28 个 MathML 标签（annotation…semantics，无 script/style/foreignObject 等危险面）；
  `KATEX_MATHML_ATTRS` 恰 21 个展示属性（columnalign…xmlns，无事件/引用属性）；配置 =
  `USE_PROFILES:{html:true}` + `ADD_TAGS/ADD_ATTR` 精确放行 + `FORBID_TAGS`
  [style,form,input,button,iframe,object,embed] + `FORBID_ATTR:[srcset]` 保持 + 既有 uponSanitizeAttribute
  style 钩子仅放行 `<col>` 的 `--sd-col-min: Nch` 单变量精确模式（#152 面，其余 style 一律摘除）。
- **双向变异锚**（自创）：白名单置空 → 数学面 2 红；向白名单**添加** "script" → 数学面 0 红
  （KaTeX TeX 词法不透传 HTML——script 串被解析为 TeX 符号，正面证据）但全管线面 NFR-03
  十四族 E2E 2 红（ADD_TAGS 全局生效于 sanitizeMarkdown）——**白名单精确最小性双向锚死**。
- **NFR-03 XSS 探针回归**（正文验收标准 2）：新增数学向量三枚（`$<script>…$`、`$<img onerror…>$`、
  `$$<svg onload…>$$`）断言零危险节点/零事件属性/.katex 在位——全绿；存量 14 族
  （ui-golden-dom.test.ts R-22）+ UI-XSS 剧本 E2E 全绿。
- **KaTeX devDep 0.19.2 精确版本 + 传递面**：package.json devDependencies `"katex": "0.19.2"`
  （零前缀）；package-lock 亲读：katex 0.19.2（dev:true）→ commander **15.1.0**（dev:true，
  全 lock 唯一依赖者 = node_modules/katex，其 CLI bin 入口）——esbuild 打包仅消费 dist/katex.mjs，
  commander 零入 bundle 产物（媒体面 grep 亲证）。
- **打包口径**：webview/main.ts:39 `import "katex/dist/katex.min.css"` → esbuild 入
  media/main.css（380 条 .katex 规则亲数）；katex.mjs 入 media/main.js（bundle 亲证）；
  esbuild.mjs loader `.woff/.woff2/.ttf → empty` → 构建 main.css 恰 60 处 `url()` 全为空、
  media/ 零字体文件（node_modules/katex/dist/fonts 存在但不入库）→ vsix 零字体膨胀 + dev
  标记零 node_modules 装运面（lock dev:true 亲证）——离线纪律保持（零 CDN/零运行时拉取）。
- **授权链留痕**（正文验收标准 3）：TASK-077 §0 三源在案——人类 2026-12-25 指令（批 M3 立项）+
  Issue #151 正文明示（「devDependency 授权面任务单留痕，CSS 随 esbuild 入库」——正文即授权面）+
  #128 先例（devDep 精确版本同构）。

### 3-2 协议纪律（亲读 + 亲数）

`git diff 29705a6..3324922 -- src/panel/messages.ts` 全文亲读 = **恰两新 WebviewToHost union 成员**
（`render_diagnostics` #144：counters 六字段全量 + reason "interval"|"stall"；`open_workspace_file`
#153：{kind, path}）+ 一新导出接口 `RenderDiagnosticsCounters`（带文档注释）。既有成员/字段零触碰。
独立亲数（python 块级解析，非采信任务单）：**HostToWebview 30 → 30 不变**；**WebviewToHost
26 → 28**（新增恰 render_diagnostics/open_workspace_file 两 kind）。计数门禁重锚面
model-rich-row.test.ts:290-295（30/28 + 逐成员溯源注释）与亲数一致。

### 3-3 #148 三级降级链

streamText.ts 亲读：RenderDegradeLevel 1 增量/2 legacy 全量/3 纯文本；`renderNow` 增量抛错 →
degradeTo(2)（console.warn 留痕）→ `renderLegacyOrPlain` 再抛错 → degradeTo(3) 纯文本
（renderPlainText 三档兜底）；**单向粘滞**（degradeTo 只升不回）+ 新实例 = 新消息 = 回增量档 +
finalizeText 在粘滞档上兜底。测试：stream-text-incremental.test.ts ⑥ 三例（增量炸→全量成功/
全量再炸→纯文本完整文本在位/新实例回增量档+finalize 链）全绿；变异 ③（摘 renderNow catch）
→ 3 红——链首环载重亲证。

### 3-4 #149 收养语义

messages.ts 亲读：`tryAdoptStreamedViews`——块数相等 + 逐块 `matchesFinalBlock`（TextBlockView
trim 归一流式累计 vs 终稿文本；ToolCardView 全字段比对）全命中才收养；**任何异常 → return
false 整体重放**（宁可重放不丢内容——正文方案 3 安全向）；布局序列与现时 DOM 同序同引时
`replaceChildren` 零调用（收尾零闪烁完整语义）；`completeForAdopt` 收尾动作（流式游标已在
finalize 前清 + pending 上色恢复 + 尾段占位清场）。测试：一致零 DOM 变更（mutation 断言）/
末 token 差异正确重放/块数不一致重放/trim 归一/closesFence 收养/工具卡全字段/二次终稿恒重放
九例全绿。变异 ④'（matchesFinalBlock 恒真）→ 末 token 差异重放断言红；变异 ④（仅绕过块数
检查）→ 0 红——**块级比对防御纵深仍拦截**（正面证据）。

### 3-5 宿主路由承接（总调度补齐面）

chatPanel.ts 亲读（M3b 研发自证「chatPanel.ts 零触碰」与本 commit 含该改动一致——
承接面 = 总调度补齐，commit 标题「+宿主路由承接」自洽）：`case "open_workspace_file"` →
`openWorkspaceFileFromLink(path)`：trim → 绝对判定（Unix `/` + Windows 盘符 `[a-zA-Z]:[\\\/]`）→
相对路径拼工作区根（首个 folder）→ `openTextDocument + showTextDocument`；失败 catch →
`setStatusBarMessage(「文件不存在或无法打开：path」, 4000)` + logger.warn——**零 guard error 卡**。
webview 侧：markdown.ts link renderer 非白名单 → `data-file-path` span，main.ts 委托 post
`open_workspace_file`（往返链路两端亲读）。

## ④ 其余项锚点级覆盖（C 项）

| Issue | 锚点亲读 | 测试门 |
|---|---|---|
| #143 事件泵 | renderPump.ts：PUMP_FRAME_BUDGET_MS=8（deadline 逐条目检查，超预算留下一帧）/125ms 兜底双排（rAF 正常即撤销防双排干）/1024 阈值压缩/同目标 delta 自尾向首合并（message_final 为扫描硬边界）/**可见性门控**（隐藏无关键事件暂停 + 关键地平线保序投递 + visibilitychange 续排）/main.ts 恰八 case 泵路由 + error/run_state 旁路直发 + clearMessages→pump.reset() | render-pump 14 例（预算单帧条目数/合并计数/兜底推进/隐藏暂停恢复/旁路结构门）全绿；变异⑤预算 8→1000ms → 2 红 |
| #144 诊断 | 六字段计数（mergedDeltas/maxQueueDepth/rafDrains/fallbackDrains/slowFrames/stalls）+ 慢帧≥100ms/卡顿≥2s 采样（隐藏期不计）+ 卡顿 10s 节流 + 30s 周期打包双上报（renderPump.ts:180-200 亲读） | 泵测试 ⑤ 族四例全绿（fake timers 慢帧卡顿/节流/周期/隐藏不计）——**宿主侧见 VF-1** |
| #145 切分器 | blockSplitter.ts：零 import、零 document/window/DOM 引用（纯度亲证）；围栏开闭/缩进嵌围栏/ATX-setext/列表引用表格空行边界 | 表驱动数十例全绿 + 纯度断言；变异⑥ boundary 恒全量 → 51 红（强锚） |
| #146 增量 | streamText.ts：三档节流（≤8KB rAF/8-32KB 50ms/>32KB 100ms，R37 两常量退役）+ 隐藏跳过挂起注册表 + 显形/完成强刷 + closesFence 补闭合 + 尾段状态回放（滚动/展开态）+ thinking 同构实例族 | stream-text-incremental 16 例（单帧重析量与累计长度无关/稳定段 mutation 零重排/半截围栏无跳变/尾段状态保持/thinking 同构）全绿 |
| #147 去耦 | markdown.ts：codeSignature 缓存命中直出 + 未命中 pending 形态（data-code-sig）+ CODE_HIGHLIGHT_FLUSH_MS=200 独立定时器 | code-highlight-decouple 5 例（零同步高亮/签名去重/流中 pending）全绿；变异⑧缓存短路摘除 → 1 红 |
| #150 布局 | messages.ts:245+331-339 data-lines 行数占位（表格行×2/列表项数）+ md-reveal 入场类；styles.css:3169-3186 `--sd-lines` min-height + reveal 100ms 单一缓动 + `@media (prefers-reduced-motion: reduce)` 零动效降级 | render-content-batchM3b ① 族四例全绿（占位/清场/CSS 源断言/动效零 rAF 调度）；真机滚动漂移 = jsdom 不可见面（任务单 §6-2 MANUAL 留痕，如实记） |
| #152 定制包 | columnMinWidthsCh（全角 2ch/封顶 16ch → col `--sd-col-min` 单变量，消毒钩子唯一放行形态）+ data-md-source 源回存（escapeAttrValue）+ 块级 dir="auto"（p/h/blockquote/list/table）+ isPlainProse 快速路径（保守 bail 矩阵） | ① 族 + ② 族九例全绿；变异⑩源回存转义摘除 → 1 红 |
| #153 链接图片 | link renderer：http/https 白名单 `<a target=_blank rel=noopener noreferrer>`；非白名单 → `md-file-link` span + data-file-path；image renderer 零 `<img>` 输出 → 「图片已省略」占位 | ⑤ 族五例全绿（白名单/路径 span/占位/javascript: 拦截/通道就绪）；变异⑨ href 转义摘除 → 0 红（DOMPurify 二道防线 + 白名单分支拦 javascript:——纵深防御正面证据） |
| #154 工具卡富渲染 | messages.ts:685-712：适用面收敛（研发定夺留痕）——未知工具 + args 可解析 → markdown 全管线（复用正文渲染器零分叉，代码块沿 #147 defer）；已知工具（bash/read/edit/write/grep/find/ls）保持类型化原始终端语义；args 不可解析保持通用骨架；**仅终态触发**（流中 defer）；复制钮/尾部折叠零变化 | ④ 族四例全绿（未知工具表格+代码/ bash 纯文本不破坏/ read 类型化保持/ 截断复制语义） |
| #155 卡顿标记 | messages.ts:143-148 TOOL_STALLED_AFTER_MS=30_000 + 「无响应」i18n 同源文案 + stalled 为 running 子态（status 面零变化）+ 任一新 delta/状态翻转自清 + 终稿清 interval | ⑥ 族四例全绿（30s 触发/恢复自清/状态机兼容/句柄计数）；变异⑦阈值 30s→60s → 2 红 |

## ⑤ 变异自证（D 项——11 轮，逐轮 sha256 核证还原一致）

| # | 变异（全部自创向） | 定向跑结果 | 还原核证 |
|---|---|---|---|
| ① | KaTeX 消毒白名单 ADD_TAGS 置空 | **2 红**（四形态 + 白名单精确性） | sha 一致 ✓ |
| ② | 摘 `$…$` 货币判据 `(?!\d)` | **1 红**（货币对不误判） | ✓ |
| ③ | 摘 renderNow 增量档 catch（降级链首环断裂） | **3 红**（#148 ⑥族三例） | ✓ |
| ④ | 绕过收养块数检查（if false） | **0 红**——块级 matchesFinalBlock 防御纵深仍拦截（正面证据） | ✓ |
| ④' | matchesFinalBlock 恒真（收养判据击穿） | **1 红**（末 token 差异重放） | ✓ |
| ⑤ | PUMP_FRAME_BUDGET_MS 8→1000 | **2 红**（帧预算约束 + 慢帧计数口径） | ✓ |
| ⑥ | computeCommitBoundary 恒返回全量 boundary | **51 红**（表驱动强锚） | ✓ |
| ⑦ | TOOL_STALLED_AFTER_MS 30s→60s | **2 红**（stalled 触发 + 恢复自清） | ✓ |
| ⑧ | 摘 #147 签名缓存命中短路 | **1 红**（签名去重零新增调用） | ✓ |
| ⑨ | 摘 link href escapeHtml | **0 红**——DOMPurify 二道防线 + 白名单分支拦 javascript:（纵深防御正面证据） | ✓ |
| ⑩ | 摘 blockquote 源回存 escapeAttrValue | **1 红**（源回存零注入） | ✓ |
| ⑪/⑪b | KATEX_MATHML_TAGS 添加 "script" | 数学面 **0 红**（TeX 词法不透传 HTML——KaTeX 输出面固有转义正面证据）；全管线面 **2 红**（NFR-03 十四族 + UI-XSS 剧本 E2E） | ✓ |

小计：**9 轮红锚共 66 失败断言**；3 轮未红均有纵深防御/固有转义机理解释（记录为正面证据非缺陷）。
KaTeX 消毒白名单面变异两枚（①置空 + ⑪b 添加危险标签）满足「必含一变异」口径并加码为双向锚。
变异后全量裸跑复绿（93 文件/1259）+ `git status --short` 干净——零残留变异。

## ⑥ 对抗回归（E 项）+ P-08（F 项）

- **定向新测试文件全绿**：render-pump/block-splitter/stream-text-incremental/
  code-highlight-decouple/markdown-math-renderer/render-content-batchM3b 六文件合计 **128 例全绿**；
  pi-real-smoke 1/1（真 pi RPC，锁 1.8.0——R-29 净化口径维持）。
- **重锚面 diff 亲读**：ui-golden-dom.test.ts（+41）——三处等待收敛化（泵帧派发后 message_final
  可晚至一帧/125ms 具底；断言本体零删减、终态断言全量在位——语义不弱化）；messages.test.ts
  （② 注释重锚：合批 = 尾段一次重渲染）；model-rich-row.test.ts（W2H 26→28 + H2W 30 计数门）；
  messages-render-budget.test.ts 重写为三档口径（TEST_EXPECTED_* 测试侧独立字面量，P-18 口径）；
  其余七文件 ±10 行内重锚（composer/error-dual-channel/ui-budget/ui-isolation/ui-versions/
  visual-spacing/visual-typography/webview-split-guard——微改，全绿吸收）。
- **golden 回放**：ui-golden-dom 10/10 全绿（含 UI-XSS 双探针 + 14 族向量循环）。
- **P-08**：`npm view @earendil-works/pi-coding-agent version` = **1.12.0**（亲跑）vs lock 1.8.0
  ——R-78 open 维持（既有登记，本批零触碰）；audit 双口径（--omit=dev / 全依赖含 katex+commander
  新面）= 0/0。

## ⑦ 发现与残留风险（VF = Verify Finding）

- **VF-1（中低，声明性移交未闭环）**：Issue #144 验收标准 3「宿主侧日志可见完整计数面」在交付
  代码未闭环——webview 侧上报链完备（renderPump.ts maybeReport → post render_diagnostics
  六字段全量，:180-200 亲读），但 `src/panel/chatPanel.ts` handleWebviewMessage **无
  render_diagnostics case**（全 src/ grep 仅 messages.ts 类型定义 + 测试引用）→ `default: break`
  静默丢弃，观测通道暂黑。任务单 TASK-076 §6-1 已声明写域外移交（「验收 3 随该批闭环」，
  #138 同款先例口径）；交付的总调度承接面（commit 标题「+宿主路由承接」）仅覆盖
  open_workspace_file（TASK-077 §6-1 面）。零功能风险（未知成员静默忽略不破损），但**该移交
  目前无落点批次**——建议总调度后续批补 chatPanel.ts 一 case → logger.debug（Issue 正文
  「默认 debug 级不打扰」口径现成），或登记 P-38 式移交落点条款。
- **VF-2（低，既有维持）**：P-08 registry 1.12.0 vs lock 1.8.0（R-78 open——4 minor 漂移，本批
  未触碰；#D-06 同构风险随窗累积，既有登记口径维持）。
- **VF-3（低，真机不可见面如实记）**：#150 真机滚动漂移量化 / #151 MathML 真机观感（字体/基线）
  = jsdom 无布局/帧引擎（#D-10 口径）——任务单 §6-2/§6-3 已留痕 MANUAL 面，本核验以结构断言 +
  CSS 源锚 + 消毒探针兜底（在位）。
- **未红变异三枚**（④/⑨/⑪-math）为防御纵深/固有转义机理的正面证据，非测试盲区：④ 的块级
  比对独立拦截、⑨ 的白名单分支+DOMPurify 二道防线、⑪ 的 TeX 词法转义——机理均已定位并在
  本报告留痕。
- 无主仓写操作（末态 HEAD 亲证 3324922 未动）；克隆工作树 `git status --short` 干净（零
  staged/零未跟踪残留）；本核验零平台写操作。

## ⑧ 关键计数汇总

门禁：typecheck 0｜build 0｜unit 85/1211｜integration 8/48（冒烟 1/1）｜裸跑 93/1259｜audit 0+0。
协议：H2W 30→30｜W2H 26→28（恰 render_diagnostics + open_workspace_file）。
KaTeX 面：devDep 0.19.2 精确｜commander 15.1.0 dev-only 零入包｜MATHML_TAGS 28 标签/ATTRS 21
属性白名单｜main.css 380 规则 + 60 空 url()｜media 零字体文件。
变异：11 轮（9 红 66 断言 + 3 未红含机理定位）｜还原核证 11/11 sha 一致｜变异后全量复绿。
新测试：6 文件 128 例｜golden 重锚 10/10｜重锚既有面 13 文件。
结论：**PASS（VF-1 一项移交未闭环如实呈报——建议补宿主 render_diagnostics 消费或登记落点）**。
