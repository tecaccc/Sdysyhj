# TASK-065 ｜ 批 G4：新反馈批收官双单（Issue 109 用量圆形进度指示器照搬 / Issue 110 工具聚合 v2）

> 来源：Issue #109 / #110（通道 B，2026-12-23 人类六题报障批拆分之③④；type:feature，建号方根因分析在案——Issue 正文为权威规格）。
> 执行：研发 Agent（fresh context，批 G4 指示器/聚合域双单收官；G3（#107/#108 头部域）TASK-064 已在案）。
> 任务编号防撞亲证：派发前 `grep -rn "TASK-065" --include="*.md" --exclude-dir=node_modules --exclude-dir=.git` 全仓零命中（061/062/063/064 已占在案——TASK-061-issue105-descope.md / TASK-062-batchG1-fix.md / TASK-063-batchG2-final.md / TASK-064-batchG3-header.md），本单启用 065 号位。

## 0. 权威规格复核（Issue 正文 GET 亲证）

Issue 正文以无 token 公共 GET 复核全文（`api.github.com/repos/tecaccc/Sdysyhj/issues/109` / `.../issues/110`，2026-12-24 拉取，正文全文留 /tmp/g4/issue109.md、issue110.md；两评论各仅立项批注（批 G3/G4 分批派单注记），无追加规格）：

- **#109 用量圆形进度指示器照搬**：线性条 + 微文本对 → **28×28 SVG 双环**（底环 muted 12% + 进度环 `pathLength="100" stroke-dasharray="100"`、`stroke-dashoffset = (1-percent)*100`、`rotate(-90)` 十二点起点；severity 三档色变沿用 accent/≥75% warning/≥90% error——**描边色切换**）；常驻文本退役（`usage-label` 零残留 grep 判据——数值收进 hover title 三行聚合【#81 面保持】+ #79 信息卡【既有面保持，圆环即展开钮 aria-expanded 迁移】）；无障碍面全保留（role=meter + aria-valuenow/valuetext）；空态 = 底环 muted 灰满环 + title「暂无用量数据」（不闪 0 不杜撰）；窄面板（300px）圆环恒 28px 零文本占宽净收益；compact 按钮圆环旁挂零语义改动（B-⑧）；边界 = 不动信息卡内容 / 圆环中心不留文字槽 / 不做 subscription 限额。
- **#110 工具聚合 v2**：判据升级 = `同名连续段` → **连续 toolcall 块段（任意工具名混排均聚）**——段内成员均 success 终态且未被用户手动展开即聚；段中断收窄：模型正文（text 块，人类明示唯一打断面）+ 错误/中止卡（#89 既有语义）；**组头工具分布 chips**（`bash × 2 · read × 3 · edit × 1`——工具短名 × 次数；图标沿用 #88 注册表前 3 去重并列 + 超出 `+N`）；组头总耗时求和保持（#89 交付面）+ **末成员摘要预览**（改末成员——「最后跑到哪」）；阈值 2 保持（单工具调用永不折）；段内单卡展开保持 details 平铺；边界 = 不聚 thinking 块两侧（维持现状随正文流展示）/ 不做组内压缩渲染 / 不动工具卡 body 类型化（#53）。

## 1. 逐项实现与裁决注记

### 1.1 Issue 109（用量圆形进度指示器照搬）

| 修向 | 文件:行 | 内容 |
|---|---|---|
| 圆环构造（双 circle） | webview/main.ts:106-146 | `usageSpan`（模板 span）替换为 `usageEl`（div#usage-line，role=button/tabindex/aria-expanded 保持）内挂 `svg.usage-ring`（viewBox 16 盒 + width/height=28 + role=meter + aria-valuemin/max/label）+ 双 circle：底环 `.usage-ring-track`（cx/cy=8 r=7）+ 进度环 `.usage-ring-fill`（pathLength=100 / stroke-dasharray=100 / 构造即空态 dashoffset=100 / transform=rotate(-90 8 8) 十二点起） |
| 微文本对/线性条退役 | webview/main.ts:106-146（删除段） | `usageLabelEl`（#usage-label）/`usageBarEl`（.usage-bar）/`usageFillEl`（.usage-bar-fill）三元素构造与挂载全删（常驻文本退役 grep 判据零残留） |
| 三档描边色 | webview/main.ts:1143-1148 | `usageTier` 返回 `usage-ring-fill [usage-tier-warn|usage-tier-error]`（类名随形态迁移；severity 判据 <75/≥75/≥90 零改动） |
| 空态 title | webview/main.ts:1156-1159 | `usageTitleText` null 首行 = 「上下文用量：暂无用量数据（当前会话尚无助手消息）」（#109 字面 + #81 空态语义并存，见裁决 2） |
| dashoffset 计算 | webview/main.ts:1238-1264 | `refreshUsage` 重写：空态（tokens/窗口未知）→ dashoffset=100 零弧 + valuenow/valuetext 撤除；已知 → valuenow 挂环本体 + valuetext 挂按钮（#98 面保持）+ 类切换 + `stroke-dashoffset = 100 - clamp(percent,0,100)`（(1-percent)*100 整数直算恒等式，percent 裁 0..100） |
| 行布局收口 | webview/styles/styles.css:1073-1083 | `#48 溢出守卫` 退役（文本面无对象）：`.usage-line` 改 display:flex + flex-shrink:0（恒 28px 零收缩面）；opacity 0.8/letter-spacing/overflow/ellipsis/nowrap/min-width:0 全撤 |
| 圆环规则族 | styles.css:1368-1412 | `.usage-ring`（display:block）+ `.usage-ring-track`（stroke var(--sd-fg) + stroke-opacity 0.12——底环 muted 12%）+ `.usage-ring-fill`（stroke var(--sd-accent) + transition stroke-dashoffset fast 档【#71 ④ 属性随形态迁移】）+ 两 tier 描边色规则（var(--sd-warning)/var(--sd-error)） |
| reduce 降级随迁 | styles.css:943-945 | `.usage-bar-fill { transition:none }` → `.usage-ring-fill { transition:none }`（#48 口径） |
| 过渡注释归位 | styles.css:114-115 | fast 档语义注释「原线性填充条宽度 → 弧长」（token 分派口径归因） |

**裁决注记（亲读后裁定）：**

1. **SVG 几何取值（r=7 / viewBox 16 盒 / 28×28 渲染）**：Issue 方案 1 钉死 28×28、双 circle、pathLength=100/dasharray=100、dashoffset 公式、rotate(-90)（参考源取证口径：conic 28×28 圆 / SVG `<circle r="7" pathLength="100" ...>`）；未钉 cx/cy/stroke-width。取 viewBox "0 0 16 16" + cx/cy=8/r=7（**参考源 r=7 字面同源**）+ stroke-width 2（28px 渲染下 ≈3.5px 环厚）+ width/height=28 属性字面（28×28 验收锚）——16 盒与 svgIcon() 既有视窗族同口径（发现性优先）。
2. **空态 title 双语义合并行**：Issue 方案 4 字面「title『暂无用量数据』」+ 方案 2「hover title 三行聚合（#81 交付面保持）」并存——空态首行取「上下文用量：暂无用量数据（当前会话尚无助手消息）」：#109 字面命中 + #81 空态语义（尚无助手消息）零丢失（usage-row-rich ④ 既有用例零改动绿证，重锚面仅追加 toContain 断言）。非放宽：两验收字面双锚。
3. **linecap 取 butt（非 round）**：零长 dash（空态/0%）+ round cap 在部分 SVG 渲染器于 dash 接缝处渲染圆点——「不闪 0 不杜撰」语义要求确定性零弧；butt cap 为该语义的渲染级兜底（参考 conic 形态本无端帽，形态对齐无损失）。
4. **meter 角色载体 = svg.usage-ring 本体**（#98/U-07 迁移归因）：原 role=meter 挂内层 `.usage-bar-fill` 量条——形态替换后量值元素 = 环本体（svg 元素承载 ARIA 角色为标准用法）；button 本体 aria-expanded/aria-valuetext 面零改动（#98/#79 断言面全绿）。
5. **title 数值面不扩窗口值**：「数值收进 hover title/信息卡」的即时口 = 既有 title 首行（tokens 全量数值，#81 交付面「保持」原样）+ #79 信息卡标题（已用/窗口对）+ aria-valuetext（全量描述三口）；未向 title 追加窗口值段（#81 三行结构与 usage-row-rich ④ 断言面保持优先——窗口值口在信息卡/valuetext 已完备）。
6. **compact 钮零改动**（B-⑧ 复核）：`usageEl.after(compactBtn)` 挂位不变（圆环旁挂）——webview-batch-b 147 用例零改动绿证 + usage-ring ⑥ 复核锚。

### 1.2 Issue 110（工具聚合 v2）

| 修向 | 文件:行 | 内容 |
|---|---|---|
| 判据升级（核心） | webview/render/messages.ts:972-1001 | finalize 聚合 pass：`runTool` 同名判据全删——groupable（ToolCardView + toolcall + success + 未手动展开）连续入段，任意工具名混排均聚；非可聚块（text/thinking/错误中止/展开过）`flushRun()` 断段后随流平铺 |
| 组头分布 chips | messages.ts:1030-1056 | `buildToolGroup` 重写头部：成员按 toolName 首现序计数（Map）→ `.toolcard-group-chips` 容器 + 逐 `.toolcard-group-chip`「name × N」；v1 单名 `.toolcard-group-label`（名称×N）+ `.toolcard-group-count`（计数徽标）两段构造退役 |
| 图标集合 +N 溢出 | messages.ts:1037-1049 | 图标集合 = `toolGroupIconDs(distinctNames)` 前 3 去重并列（#88 口径保持）+ distinct > 3 追加 `.toolcard-group-icons-more`「+N」溢出段 |
| 末成员摘要 | messages.ts:1057 | `.toolcard-group-summary` = `members[members.length - 1].memberSummary`（v1 首成员 → v2 末成员——「最后跑到哪」）；总耗时求和/展开段/toggle 交互零改动（#89 交付面） |
| 常量语义注释 | messages.ts:121-128 | `TOOL_GROUP_MIN_RUN`（=2 值零改动）注释升级 v2 判据链（#53 → #89 → #110）；导出面与 P-18 判据解耦口径不变 |
| chips 规则族 | webview/styles/styles.css:1931-1996 | `.toolcard-group-chips`（inline-flex + flex-wrap 容错——多工具类型长段头部不溢出）+ `.toolcard-group-chip`（mono xs + letter-spacing【#87 ③ 计数徽标承接面】+ opacity 0.85）+ `.toolcard-group-icons-more`（xs mono）；`.toolcard-group-label`/`.toolcard-group-count` 规则退役（#89 注释块升 v2 注记） |

**裁决注记（亲读后裁定）：**

1. **thinking 断段判读（本批主要歧义点，显式留痕）**：Issue 边界原文「不聚 thinking 块两侧（thinking 是模型思考流不打断执行流语义——维持现状随正文流展示）」存在两读：①「不聚 thinking 块**两侧**」= 语法主判读——thinking 两侧工具流**不合并**（「维持现状」= v1 断段行为保持；thinking 本体随正文流展示不动）；② 主文「段中断条件（收窄为二）」若按字面穷举则 thinking 不应断。裁定取 ①：语法主判读 + 边界节标题「本 Issue 不做」的显式豁留语境 + 「维持现状」三重一致；「收窄为二」相容解 = 语义打断面收窄（text/错误卡），thinking 为结构性非连续（连续 toolcall 块段的「连续」定义内含）。行为 = toolA, thinking, toolB 两侧各自成段不合并（回归锚 toolcards-aggregation-v2 ③）。**若人类期望为跨 thinking 合并，须新 Issue 立项**（#110 边界明示不做项）。
2. **chips 升级 = 单名/徽标两段整体退役**：Issue 方案 2「计数徽标升级为工具分布 chips」——「升级为」为替换语义（v1 名称×N 单段与计数徽标段均由 chips 承载；同名段收敛单 chip「bash × 3」自然覆盖原单名形态）；总耗时/图标集合/展开段为「#89 交付面保持」明示保留。总成员计数不单列（chips 逐名计数可加总——Issue 验收 1 仅锚分布计数）。
3. **chips 无字面「·」分隔**：验收 1「bash × 2 · read × 1 · edit × 1 断言」以**结构化逐 chip 断言**承载（用例规范 §5.2：禁字面正则硬匹配易变文本）——chip 间视觉间隙走 CSS gap（var(--sd-space-xs)）。
4. **chips 不封顶 + 图标封顶 3**：Issue 括注「工具短名 × 次数，图标沿用 #88 注册表前 3 去重并列 + 超出 +N」——封顶 +N 属**图标集合**口径；chips 全量列出（长段 flex-wrap 容错，多类型头部换行不溢出）。
5. **CSS 注释裸号书写（聚合域）**：本批新增聚合域规则位于 messages-toolcards ⑥（:1767 起）/toolcards-batchC ③（:1931 起）**未剥注释 hex 扫描段**内——「Issue #110」三位数字会被 `#[0-9a-fA-F]{3,8}` 误伤（首跑实证红）→ 聚合域注释 issue 号一律裸号（Issue 110），TASK-064 会话族同口径；扫描锄点随段注释迁移同步重锚。

## 2. 测试面（新增/重锚清单）

| 文件 | 面向 | 用例变化 |
|---|---|---|
| test/unit/usage-ring.test.ts | **#109 新增** | **18**：① 圆环结构锚 3（28×28 属性字面/viewBox 16 盒、双 circle + pathLength/dasharray、rotate(-90 8 8) 十二点起点）+ ② dashoffset 计算式 2（5%→95/25%→75/95%→5 + 值增弧增；端点 0%→100/超窗裁 0）+ ③ 三档描边色 2（类切换 + CSS token stroke 源/reduce 降级）+ ④ 常驻文本零残留 3（DOM 零存在/**源码剥注释零命中**/零文本节点）+ ⑤ 空态 2（满环灰零弧 + title 暂无用量数据 + valuenow 撤除）+ ⑥ 通道零改动锚 5（title 三行含数值/tok/s 段、aria 全保留 meter 挂环、圆环即展开钮信息卡内容零改动、compact 旁挂）+ ⑦ 窄面板净收益 1（恒 28px flex-shrink:0 零文本占宽） |
| test/unit/toolcards-aggregation-v2.test.ts | **#110 新增** | **19**：① 跨名混合段聚卡 4（四卡一卡 + chips 计数 bash × 2·read × 1·edit × 1、单名子集保持、流式零分组红线）+ ② 正文打断 3（text 两侧两组、单工具零聚合、字面量 1/2 阈值锚）+ ③ 断段回归锚 4（错误/中止/**thinking 断段【边界豁留锚】**/手动展开粘滞）+ ④ 组头 v2 要素 5（末成员摘要、图标 +N/零溢出双路径、总耗时求和、details 平铺）+ ⑤ #D-04 路由 1 + ⑥ CSS 契约 2（chips 族规则、v1 计数面规则退役 + v2 段零裸色零 --vscode-） |
| test/unit/composer-batch-a.test.ts | A-③/#98 重锚 | 31 → 31（A-③ 5 用例 + #98 1 用例：fill/label 选择器 → ring/ring-fill、width% → dashoffset、空态条隐藏 → 满环灰零弧 + title、微文本断言 → 退役断言——均带【#109 重锚】归因，断言语义不减） |
| test/unit/usage-row-rich.test.ts | ③⑤ 重锚 | 12 → 12（③ 微文本对三用例 → 常驻文本退役三用例【#109 重锚】；④ 空态首行追加暂无用量数据锚；⑤ 窄面板 → 恒 28px 净收益断言） |
| test/unit/usage-detail-card.test.ts | ③ A-③ 回归重锚 | 11 → 11（三档变色/valuenow 断言选择器迁移——【#98+#109 重锚】归因） |
| test/unit/input-area.test.ts | 溢出守卫重锚 | 31 → 31（守卫四声明 → flex-shrink:0 零收缩面 + 守卫退役负锚——【#109 重锚】） |
| test/unit/visual-motion.test.ts | 过渡面重锚 | 23 → 23（.usage-bar-fill width → .usage-ring-fill stroke-dashoffset；fast 消费计数 3 不变；reduce 降级块随迁——【#109 重锚】） |
| test/unit/visual-typography.test.ts | 计数面重锚 | 25 → 25（letter-spacing 13→12、xs 15→16、mono 载体 24→25——三处均带【#109/#110 重锚】迁位归因，下限锚不动） |
| test/unit/visual-spacing.test.ts | 计数面重锚 | 20 → 20（999px pill 14→11【线性条双 pill + 计数徽标 pill 退役】、space xs 72→73/sm 35→34【chips gap 新增 + 徽标 padding 退役，总量 109 不变】——【#109/#110 重锚】归因） |
| test/unit/toolcards-batchC.test.ts | #89 面重锚 | 22 → 22（① 混合段不聚 → **混合段聚卡反转** + label 断言 → chips 断言；② 组头四要素 → chips 计数 + 末成员摘要 + 徽标退役负锚；③ CSS 徽标规则 → chip 规则 + 扫描锄点迁移——均带【#110 重锚】归因） |
| test/unit/messages-toolcards.test.ts | ③ 活动分组重锚 | 33 → 33（混合段不聚 → 聚卡反转、异名断段 → **异名不断段反转**（六卡一卡 read × 5 + bash × 1）、组头 label → chips——均带【#110 重锚】归因；阈值/错误/中止/展开粘滞/#D-04 断言原样） |

净增用例：**894 → 931（+37）**；文件 64 → 66（+2）。

## 3. P-10 变异自证（/tmp 备份→变异→定向跑→还原，逐轮 sha256 核证；日志 /tmp/g4/mut/）

| 轮 | 变异 | 定向跑 | 红 | 还原核证 |
|---|---|---|---|---|
| A（#109） | 「去双环」= main.ts 底环 track circle 构造删除（单环化） | usage-ring | **1 红**（① 双 circle 结构锚） | sha256 复原一致 → 18/18 绿 |
| B（#109） | 「公式回退」= dashoffset = percent（(1-p)*100 反向） | usage-ring | **3 红**（② 计算式/端点/空态恢复） | sha256 复原一致 → 18/18 绿 |
| C（#109） | 「常驻文本复活」= #usage-label 元素重建挂回 | usage-ring + usage-row-rich | **5 红**（④ DOM 零存在/剥注释源码 grep/零文本节点 + row-rich 退役面 2） | sha256 复原一致 → 30/30 绿 |
| D（#110） | 「v1 同名判据回潮」= runTool 同名断段恢复 | aggregation-v2 + messages-toolcards + toolcards-batchC | **13 红**（v2 10 + 既有重锚面 3——混合聚卡/chips/末摘要/耗时/平铺/路由/反转锚全断） | sha256 复原一致 → 85/85 绿 |
| E（#110） | 「去正文打断」= 非可聚块不 flushRun（text 直通） | aggregation-v2 | **5 红**（② 正文打断 2 + ③ 错误/中止/thinking 断段 3） | sha256 复原一致 → 19/19 绿 |
| F（#110） | 「末摘要回首成员」= members[0].memberSummary | aggregation-v2 | **1 红**（④ 末成员摘要锚） | sha256 复原一致 → 19/19 绿 |

变异红合计：**#109 面 A1+B3+C5 = 9 红；#110 面 D13+E5+F1 = 19 红**（≥1/项达成：两 Issue 各三轮）。
**判据剥注释口径执行**（#107 轮 D 假阴性教训）：④ 源码零命中断言先剥 `//` 与 `/* */` 两形注释再 grep——轮 C 复活变异被 DOM + 剥注释源码 + 零文本节点三面捕获（无注释文本救活通道）；行为断言面（①②③⑤⑥）天然免疫。轮 C 首跑即红零假阴性。

## 4. 自测摘要（门禁全绿亲跑，2026-12-24）

| 命令 | 结果 |
|---|---|
| `npx tsc --noEmit` | PASS（exit 0，零输出） |
| `node esbuild.mjs` | PASS（宿主 + webview 双 bundle，59ms） |
| `npm run verify:unit` | **66 文件 / 931 用例全绿**（批前基线 64/894 → +2 文件 +37 净增；逐文件 `^\s*it\(` 计数核对：18/19/31/12/11/31/23/25/20/22/33） |
| `npm run verify:integration` | **8 文件 / 48 用例全绿** |

变异后完整性亲证：六轮变异逐轮 sha256 复原一致（main.ts/messages.ts 各备份件核对），末轮全量复跑（tsc/build/unit 931/integration 48）全绿——工作区无变异残留（`git status --short` 改动面 = 授权文件清单原样）。

## 5. FR 追溯（本批触面）

| FR | 修向 | 实现 | 断言锚 |
|---|---|---|---|
| FR-MOD-04（上下文用量指示，P1） | 展示形态升级：线性条+微文本对 → 28×28 SVG 双环（meter 语义载体/aria 族/title 三行聚合/信息卡展开/三档 severity 全保持——形态学变更非语义变更） | main.ts:106-146, 1143-1148, 1238-1264 / styles.css:1073-1083, 1368-1412 | usage-ring ①~⑦ 全 18 用例 + composer-batch-a A-③/#98 重锚 6 + usage-row-rich ③④⑤ 重锚 + usage-detail-card ③ + input-area/visual-motion/visual-spacing/visual-typography 重锚 |
| FR-CHAT-08（状态/速度指示消费面，#107 承接） | tok/s 承接位随形态保持（title 追加段零改动）；空态首行语义扩「暂无用量数据」 | main.ts:1154-1159 | usage-ring ⑥ tok/s 段用例 + composer-batch-a A-④ 5 用例零改动绿证 |
| #89 聚合交付面 → #110 v2（工具卡消费面，#53 阶段二迭代） | 判据升级（连续 toolcall 块段混排均聚）+ 组头分布 chips + 末成员摘要 + 图标 +N；阈值 2/错误中止断段/展开粘滞/#D-04 路由/details 平铺全保持 | messages.ts:972-1001, 1030-1057 / styles.css:1931-1996 | toolcards-aggregation-v2 ①~⑥ 全 19 用例 + toolcards-batchC/messages-toolcards 重锚 55 用例 |
| FR-CHAT-10④（消息时间戳）等其余 FR | 零触碰 | — | 既有断言全绿（931 基线内） |

真机 MANUAL 项留痕（jsdom 不可见面，#D-10/NFR 代理口径）：①#109 三档色变实机截图（正常/≥75%/≥90%——自动兜底 = ③ 类切换 + token stroke 源锚）；②圆环 28px 窄面板实机观感（自动兜底 = ⑦ 属性字面 + flex-shrink:0 锚）；③#110 混合段组卡/分布 chips/末摘要实机观感（自动兜底 = ①④ DOM 结构锚）。核验轮以 MANUAL 列遗留。

## 6. 偏差清单

1. **FR 追溯表落本任务单而非 docs/technical-design.md**：本批写权限未含该文件（写域 = webview/render/messages.ts/webview/main.ts/styles.css/test/本任务单）——TASK-064 同例偏差，technical-design.md FR 表留总调度同步（基线修订域，研发不越权）。
2. **thinking 断段判读（§1.2 裁决 1）**：Issue 边界原文两读，取「两侧不聚」（语法主判读 + 豁留语境 + 维持现状一致）；主文「收窄为二」按语义打断面解读。若人类实际期望跨 thinking 合并，为 #110 边界明示不做项——须新 Issue 立项（不静默扩面）。
3. **空态 title 合并行**：「暂无用量数据」与「尚无助手消息」双语义并存一行（#81/#109 两验收面双锚）——非 Issue 字面单句形态，两语义均保留无信息损失。
4. **title 未追加窗口值段**（§1.1 裁决 5）：窗口数值口 = #79 信息卡标题 + aria-valuetext（既有完备面）；title 保持 #81 三行原样（「#81 交付面保持」优先）。
5. **组头总成员计数不单列**（§1.2 裁决 2）：chips 逐名计数可加总；Issue 未要求总计数段（v1 徽标为被「升级为」替换面）。
6. **真机截图三档色变/窄面板/组卡观感留 MANUAL**（§5 留痕）——jsdom 布局盲区，自动兜底锚在位。

## 7. 自检声明

- 写权限范围：webview/render/messages.ts、webview/main.ts、webview/styles/styles.css、test/unit/*（9 文件重锚 + 2 文件新增）、docs/tasks/TASK-065-batchG4-final.md——`git status --short` 亲证改动面与授权一致，零越界（src/ 宿主域/协议零 diff 亲证）。
- 无 git commit/tag/branch/stash 写操作（子 Agent 纪律；产物留工作区由总调度收件）。
- 禁改协议域核对：src/panel/messages.ts 零 diff；src/panel/chatPanel.ts 零 diff（模板 #usage-line span 保持原样——main.ts 手术替换面，写域纪律）。
- 「零裸色」纪律：#109/#110 新增规则全走 --sd-* token（usage-ring ③/toolcards-aggregation-v2 ⑥ 断言绿证）；聚合域注释 issue 号裸号书写（hex 扫描段误伤规避，TASK-064 同口径），usage 域（:1368 前）沿用井号书写（不在任何未剥注释 hex 扫描段内——首跑实证后亲证扫描覆盖面）。
- Issue 正文权威复核：无 token 公共 GET 亲证（§0；两评论核阅无追加规格）；建号方分析（#109 追溯「main.ts:66-90」/#110 追溯「messages.ts:872-885」行号漂移与实态不符——现行 106-146/972-1001，为基线演进非规格冲突）已如实勘正，未据此缩水交付面。
- P-10 变异六轮逐轮 sha256 核证 + 末轮全量门禁复绿（§3/§4）；判据剥注释口径执行（轮 C 三面捕获零假阴性）；当轮还原完毕再进下一变异（零叠加污染）。
- 任务编号防撞：派发前 grep TASK-065 全仓零命中亲证（§0 引言行）。
