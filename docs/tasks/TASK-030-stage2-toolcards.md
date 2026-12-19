# TASK-030 ｜ #53 阶段二：工具卡类型化渲染 + 活动分组 + 耗时显示

> 来源：Issue #53 阶段二（人类裁决「四阶段全部解决完成开发」第 2 阶段；方案节「阶段二」为完整规格权威）
> 前置：阶段一已落地（TASK-029，commit 4e000c3——--sd-diff-* token 铺路在册，本期进入消费态）

## 交付记录

- **分派表落地**（webview/render/messages.ts，`buildTypedToolBody`）：ToolCardView 头部 #47 三段基干
  （icon+name+summary）+ 状态段零改动，body 按 toolName 分派，五类专用形态：
  - **bash**：命令行 `$` 前缀（`.toolcard-bash-cmdline`，类名保留 `toolcard-args` 承载输入域既有契约
    选择器——FR-CHAT-04 集成回归锚点零触碰）+ 输出尾部原文直出 + exit 状态色（非零 exit 解析自 pi
    输出尾行 `Command exited with code N` → 失败标线 + 红 `exit N` 徽标；success 无该行 → 推断 exit 0
    绿徽标——pi bash 契约非零退出必 isError；aborted/timeout 等非 success 终态零徽标不杜撰）；
  - **read**：路径 chip（`.toolcard-path-chip`）+ 行数徽标（`.toolcard-line-badge`「N 行」）；输出首尾
    各 `TOOL_READ_PREVIEW_LINES=8` 行折叠 + 中缝「展开剩余 K 行」（>16 行才折，≤16 全量）；
  - **edit/write**：路径 + 行数徽标（=diff 行数）；输出侧行级 diff **args 单源重建**（宿主协议零改动：
    pi edit 工具输出的 diff details 不入 UiBlock 协议，webview 以 edits[].oldText/newText、content
    重建展示语义）——`+/-` 行 `--sd-diff-add/del` 着色（阶段一 token 进入消费态）+ 行号列（diff 渲染
    行序——文件内偏移协议不携带，诚实口径不杜撰）；超 `TOOL_DIFF_COLLAPSE_LINES=40` 行折叠+展开；
    工具原始输出（"Successfully replaced/wrote …"）保留为佐证行（`.toolcard-result-note`）；
  - **search 族**（grep/find/ls）：通用兜底形态 + pattern/path chip + 命中数徽标（非空输出行数；
    grep 零命中契约文本 "No matches found" → 命中 0；尾部 `[...]` 截断提示行不入数）；
  - **通用兜底**：args JSON.parse 失败/非对象/未知工具 → 原流式骨架（#47 形态零回归）。
- **活动分组**（MessageView.finalize 内一次性 pass）：连续 routine（`ROUTINE_TOOL_NAMES` =
  read/grep/find/ls 只读族）+ success 终态 + 用户未手动展开的卡，段长 ≥ `TOOL_GROUP_MIN_RUN=3`
  折叠为一行组卡「读取 × N · 展开」（details 默认关；展开/收起切换标签文案）；错误/中止卡断段不折；
  用户流式期手动展开过的卡不折（details toggle 粘滞标记，finalize 采集入豁免集）；组内成员卡仍回填
  blocks 表（#D-04 迟到 toolcall_status 按 toolCallId 路由不因分组丢失）。
- **耗时显示**：头部右端新增 `.toolcard-elapsed`（#47 基干四段零重排，仅右端追加——messages-visual
  锚点同步更新）；running 起 `Date.now()` 计时 + `TOOL_ELAPSED_TICK_MS=500` interval；终态定格停摆；
  **跨终稿定格交接**：finalize 重建前 captureTiming/adoptTiming 按工具卡 id 交出/接入计时态（宿主协议
  零改动下唯一时源 = 流式视图计时）；#D-04 终稿先行（状态仍 running）→ 续表、迟到状态定格真值；
  历史重放无流式前驱 → 零耗时显示（不杜撰）。interval 防悬挂双闸：采集即停表 + 脱离文档自停表。
- **性能红线（验收 5）**：类型化 body 与分组仅在 finalize 与终稿后状态事件（#D-04 迟到
  toolcall_status，事件驱动低频）执行；流式期恒走通用骨架文本直写（args 增量/输出增量 textContent），
  零类型化 DOM 零分组；R37 rAF/节流分档与 thinking rAF 合批域零触碰——
  test/unit/messages-render-budget.test.ts 4/4 全绿零改动。
- **单测**（test/unit/messages-toolcards.test.ts，33 用例）：五类形态（bash exit 三态/read 折叠边界
  16/17/edit diff 行号标记/write 全 + 行/diff 折叠边界 40/41/grep 命中含零命中契约）· 非法 args
  兜底（坏 JSON/数组/标量/未知工具/定型后迟到 delta）· 分组（阈值 3/2 边界、展开收起、错误不折、
  中止不折、routine 混排、非 routine 断段、用户展开不折、组内 #D-04 路由）· 耗时（500ms 粒度、定格
  停摆、跨终稿交接、历史零显示、#D-04 续表）· 性能红线（流式零类型化/零分组）· CSS 契约静态断言
  （diff 着色 token/新增段零裸色零 --vscode-/组卡头部 flex/exit 徽标零 color 声明）。
  P-18 判据解耦：全部阈值用测试侧字面量（3/2、16/17、40/41、500），不 import 被测导出常量。
- **P-10 变异自证**（/tmp 副本注入演练，零仓库污染）：
  - 变异 1「去分组」= finalize 分组 pass 恒不折 → 红 6/33（③ 分组五用例 + ⑤ 分组红线）；
  - 变异 2「去 diff 着色」= appendDiffRows 行类删 diff-add/diff-del → 红 2/33（edit/write 形态）；
  - 变异 2b（CSS 侧）= 删 .diff-add/.diff-del 规则 → 红 1/33（⑥ token 契约）——DOM 类与样式层双红点。
- 门禁：typecheck 0 / unit 294（261+33）/ integration 48（零改动）/ 裸跑 342（309+33）/ audit 0；
  FR-CHAT-04 回归全绿（#D-04 状态流转路径：piBridge.test.ts #D-04 时序契约 + ui-golden-dom
  TOOL 剧本 E2E——bash 卡 `.toolcard-args`/`.toolcard-output` 契约选择器经类型化保留零改动）。

## 断点

- 阈值定值（Issue 方案给规则未给数值，R37 先例自定落定）：read 预览 8 行/侧、diff 折叠 40 行、
  elapsed 500ms、分组 ≥3——四常量已导出可测（TOOL_READ_PREVIEW_LINES/TOOL_DIFF_COLLAPSE_LINES/
  TOOL_ELAPSED_TICK_MS/TOOL_GROUP_MIN_RUN），单测以行为边界锚定；数值裁决如需调整改常量即测试红。
- edit/write diff 行号列 = diff 渲染行序（协议不带文件内偏移，诚实口径）；write 无 del 行（content
  即新增行集）。
- elapsed 对历史重放卡零显示（协议零改动下不可知）；流式计时起点 = toolcall_start 视图构造点（非
  tool_execution_start，宿主事件粒度下最近似口径）。
- 阶段三（Composer 附件 chip + 动效）域未触碰：webview/main.ts 零改动；src/ 零改动（协议零改动纪律）。
