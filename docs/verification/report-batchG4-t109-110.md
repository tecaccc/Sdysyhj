# 批 G4 独立核验报告（30cf5f5：#109 用量圆环 + #110 聚合 v2 · TASK-065）

## 0. 证据头

| 项 | 值 |
|---|---|
| 核验对象 | 交付提交 `30cf5f5`（feat(ui): #109/#110——批 G4 新反馈批收官(TASK-065)），基线 = `30cf5f5^` = `fbdef2b` |
| 执行环境 | `git clone --no-hardlinks /data/workspace/Sdysyhj /tmp/sdysyhj-verify-r20/repo` → `git checkout ready-for-verify-r20`（HEAD=30cf5f5，`git status --porcelain` 空亲证）；依赖 `npm ci --prefer-offline --no-audit --no-fund` 一次成功（esbuild/protobufjs 两包 allow-scripts 警告仅提示未阻断，无回退复制） |
| 纪律基线 | 主仓 /data/workspace/Sdysyhj 零写入（全部执行在 /tmp 克隆）；变异 = /tmp 备份→改→定向跑→还原，逐轮 sha256 核证（main.ts 基线 `29c73df4…`、messages.ts 基线 `bfce7ad5…`，每轮还原后复核一致）；零平台写操作（Issue 正文 = 无 token 公共只读 GET，存 `issue-109.json` / `issue-110.json`） |
| 权威规格 | `api.github.com/repos/tecaccc/Sdysyhj/issues/109`（open，title「用量圆形进度指示器照搬：线性条+文本 → 28×28 SVG 双环…」）/ `issues/110`（open，title「工具聚合 v2：连续工具流聚卡…」）正文全文亲拉亲读；研发裁决注记 TASK-065（七条裁决）只读参考 |
| 宣称不采信原则 | TASK-065 自测表 / commit 报文 / 简报计数全部当宣称——门禁、基线、逐锚、变异、退役 grep 全部命令亲跑亲读（下各节留痕） |
| 核验时间 | 预算 90 分钟内完成（实际 ~45 分钟，含六轮研发变异全复现 + 2 自创变异 + 1 剥注释口径探针 + 基线 worktree 复跑） |

---

## 1. 门禁表（A 面——全部亲复跑）

| 命令 | 宣称 | 亲跑结果 | 判定 |
|---|---|---|---|
| `npx tsc --noEmit` | PASS | exit 0，零输出 | ✅ |
| `node esbuild.mjs` | PASS | PASS（宿主 + webview 双 bundle，25ms + 86ms） | ✅ |
| `npm run verify:unit` | 66 文件 / 931 用例 | **66 文件 / 931 用例全绿** | ✅ 计数精确吻合 |
| `npm run verify:integration` | 8 文件 / 48 用例 | **8 文件 / 48 用例全绿** | ✅ 计数精确吻合 |
| 裸跑 `npx vitest run` | —（自测表未单列） | **74 文件 / 979 用例全绿**（= 66+8 文件、931+48 用例，口径自洽） | ✅ |
| `npm audit`（全量口径） | — | found 0 vulnerabilities（exit 0） | ✅ |
| `npm audit --package-lock-only`（P-12 条款口径） | — | found 0 vulnerabilities（exit 0） | ✅ |

**净增计数独立复核**（不采信研发算术）：
- 基线 worktree 检出 `30cf5f5^`（fbdef2b）亲跑 `npx vitest run test/unit` = **64 文件 / 894 用例全绿** → 894+37=931、64+2=66 算术成立（宣称「批前基线 894」为真）；
- 逐文件 `it(` 计数 HEAD vs 基线双跑对照：usage-ring **0→18**、toolcards-aggregation-v2 **0→19**（两新增文件 +37）；composer-batch-a **31→31**、usage-row-rich **12→12**、usage-detail-card **11→11**、input-area **31→31**、visual-motion **23→23**、visual-typography **25→25**、visual-spacing **20→20**、toolcards-batchC **22→22**、messages-toolcards **33→33**（九文件纯重锚零净增，与 TASK-065 §2 表逐值同）。

---

## 2. 逐 Issue 独立取证（B 面）

### 2.1 Issue #109（用量圆形进度指示器照搬：线性条+文本 → 28×28 SVG 双环）

**① 28×28 SVG 双环构造（main.ts:106-146 亲读，逐属性字面）**
- `svg.usage-ring`：`viewBox="0 0 16 16"` + `width="28"` + `height="28"`（28×28 渲染字面锚，验收 1）+ `role="meter"`（meter 语义载体 = 环本体，裁决 4 归因注释在位）+ `aria-valuemin/max="0/100"` + `aria-label="上下文窗口用量百分比"`；
- 底环 `circle.usage-ring-track`：cx/cy=8、r=7（参考源 r=7 字面同源，裁决 1）；CSS `.usage-ring-track` `stroke: var(--sd-fg); stroke-opacity: 0.12`（底环 muted 12%，styles.css:1385-1391 亲读）；
- 进度环 `circle.usage-ring-fill`：`pathLength="100"` + `stroke-dasharray="100"` + 构造即空态 `stroke-dashoffset="100"` + `transform="rotate(-90 8 8)"`（十二点起点）；
- 三档描边色 `usageTier`（main.ts:1143-1148 亲读）：`<75 usage-ring-fill`（accent）/ `≥75 +usage-tier-warn` / `≥90 +usage-tier-error`——severity 判据零改动、类名随形态迁移；CSS 两 tier 规则 stroke var(--sd-warning)/var(--sd-error) 亲读（styles.css:1400-1406）。

**② dashoffset 计算式（main.ts:1238-1264 refreshUsage 亲读）**
- `stroke-dashoffset = String(100 - Math.min(100, Math.max(0, percent)))` ≡ (1-percent)*100 整数直算恒等式，percent 裁 0..100（超窗不外溢）；空态（tokens/窗口未知）→ dashoffset=100 零弧 + `aria-valuenow/valuetext` 双撤除（不闪 0 不杜撰）；
- `aria-valuenow` 挂环本体（量值语义载体）+ `aria-valuetext` 全量描述挂 button（#98/#79 面保持——「50k / 200k (25%) · 剩 150k」全量口亲读）。

**③ 线性条 + 微文本对退役（可执行源 grep 亲跑）**
- `grep -rn "usage-bar|usage-label|usageBarEl|usageLabelEl" webview/ src/` = **零命中**（EXIT 1）；测试面另有剥注释口径断言（④ 三面：DOM 零存在 / 剥注释源码零命中 / 零文本节点——见 §3 轮 C）；
- CSS `.usage-line` 旧面（opacity/letter-spacing/overflow/ellipsis/nowrap/min-width）全撤，改 `display:flex + flex-shrink:0`（恒 28px 零收缩面，styles.css:1073-1083 亲读，#48 守卫收口注释在位）。

**④ 空态 title 双语义（#81/#109 双锚零丢失——亲跑）**
- `usageTitleText(null)` 首行 = 「上下文用量：暂无用量数据（当前会话尚无助手消息）」（main.ts:1156-1159 亲读）——#109 字面「暂无用量数据」+ #81 空态语义「尚无助手消息」一行双锚；
- usage-ring ⑤ 两用例断言双字面 + usage-row-rich ④ 追加 toContain 双字面——全量跑绿（66/931 内亲证）。

**⑤ reduce 随迁 + #48 守卫 + 窄面板净收益**
- reduce 块 `.usage-ring-fill { transition: none }`（styles.css:943-945 亲读，#48 口径随形态迁移）；③ CSS token 测试断言 reduced 块在位，跑绿；
- `#48 守卫 flex-shrink:0 恒 28px`：`.usage-line` flex-shrink:0 亲读 + ⑦ 用例断言（width/height=28 属性字面 + flex-shrink:0 + 负锚 overflow/ellipsis/min-width 退役）跑绿——300px 窄面板零文本占宽净收益（Issue 验收 4）。

**⑥ 通道零改动（⑥ 五用例亲读 + 跑绿）**：hover title 三行聚合含数值（「45,000」入首行——title 数值面不扩窗口值，裁决 5：窗口口 = #79 信息卡 + valuetext 既有完备面）；running 实时 tok/s 段（#107 承接位保持）；圆环即展开钮点击开合 #79 信息卡（全字段快照「已用 45k / 200k」「12.3k / 4.5k」内容零改动）+ Esc 收起；B-⑧ compact 钮旁挂（`previousElementSibling.id === "usage-line"`）。

**测试面**：usage-ring.test.ts **18 用例**亲读全断言（① 结构锚 3：28×28 属性字面/viewBox 16 盒、双 circle + pathLength/dasharray、rotate(-90)；② 计算式 2：5%→95/25%→75/95%→5 + 端点 0%→100/125% 裁满；③ 描边色 2：类切换 74/75/90 回落 + CSS token stroke 源；④ 零残留 3；⑤ 空态 2；⑥ 通道 5；⑦ 窄面板 1）——挂载口径 = ChatPanel.getHtml 真实模板冻结源直载（头部注释亲读）。

### 2.2 Issue #110（工具聚合 v2：连续工具流聚卡 + 分布 chips + 末成员摘要）

**① 判据升级（messages.ts:972-1001 finalize 聚合 pass 亲读）**
- `groupable = view instanceof ToolCardView && block.type === "toolcall" && block.status === "success" && !expandedToolCallIds.has(block.id)` → 连续入段 `run.push(view)`——**任意工具名混排均聚**（同名判据全删，「runTool 同名判定」字面不在场）；
- 断段清单亲证：非可聚块（**text / thinking / 错误（status≠success）/ 中止 / 用户展开过**）一律 `flushRun()` 断段后随流平铺——段长 ≥ `TOOL_GROUP_MIN_RUN`(=2) 折叠组卡、单工具调用永不折；
- `TOOL_GROUP_MIN_RUN = 2` 常量保留（messages.ts:121-128 亲读，注释升级 #53→#89→#110 判据链）——v2 阈值属正常保留面（简报口径吻合）。

**② ROUTINE_TOOL_NAMES 退役 grep 亲跑**
- `grep -rn "ROUTINE" --include="*.ts" src/ webview/ test/` = **零命中**（EXIT 1）——可执行域退役完备；全仓 docs/ 命中均为历史档案（ledger/既往报告/TASK-030/056 退役注记——commit 报文「4 处均为注释态」所指即此档案面，非代码）。

**③ 组头 v2 三要素（buildToolGroup messages.ts:1030-1057 亲读）**
- 分布 chips：`Map` 按 toolName 首现序计数 → 逐 `.toolcard-group-chip`「name × N」；v1 单名 `.toolcard-group-label` + 计数徽标 `.toolcard-group-count` 两段构造退役（CSS 规则本体 grep 零定义亲证 + 测试负锚）；
- 图标集合：`toolGroupIconDs(distinctNames)` 前 3 去重并列 + `distinctNames.length > 3` 追加 `.toolcard-group-icons-more`「+N」溢出段（零溢出路径：≤3 零 +N——双路径用例跑绿）；
- 末成员摘要：`.toolcard-group-summary = members[members.length-1].memberSummary`（「最后跑到哪」）；总耗时求和（memberFrozenMs 过滤 null 后 reduce）+ details 平铺 + toggle 交互零改动（#89 交付面）。

**④ thinking 两侧不聚判读偏差留痕亲读（三重一致）**
- 代码注释 ③ 在位（finalize pass 内「thinking 块（Issue #110 边界『不聚 thinking 块两侧』——维持现状随正文流展示，跨 thinking 合并留豁）」）；
- TASK-065 §1.2 裁决 1 显式留痕：语法主判读（「不聚 thinking 块**两侧**」）+ 边界节「本 Issue 不做」豁留语境 + 「维持现状」（v1 现状 = thinking 为非可聚块即断段）三重一致；「收窄为二」按语义打断面（text/错误）解读相容；**若人类期望跨 thinking 合并须新 Issue 立项**（不静默扩面）——判读独立复核成立，核验方 concur；
- 测试锚：aggregation-v2 ③ thinking 用例（两侧 [2,2] 各自成组 + thinking 本体随正文流）跑绿——本裁决以测试锚固化。

**⑤ 测试面**：toolcards-aggregation-v2.test.ts **19 用例**亲读全断言（① 混合聚卡 4：bash→read→edit→bash 四卡一卡 + chips「bash × 2/read × 1/edit × 1」toStrictEqual 首现序 + 同名子集 + 流式零分组红线；② 正文打断 3：text 两侧两组 + 单工具零聚合 + 阈值字面量 1/2 锚；③ 断段回归 4：错误/中止/**thinking 边界豁留**/手动展开粘滞；④ 组头要素 5：末摘要（负锚 not.toBe 首成员）/图标 +N 双路径/耗时求和跨名计入/details 平铺；⑤ #D-04 迟到状态路由 1；⑥ CSS 契约 2：chips 族规则 + v1 规则零定义 + 「Issue 110 聚合 v2」段零裸色零 --vscode- 直引）。

### 2.3 协议纪律与写域

- `git diff 30cf5f5^..30cf5f5 -- src/` = **0 行**亲证（src/ 宿主域/协议零触碰）；改动面 15 文件全在授权清单（webview/main.ts、webview/render/messages.ts、styles.css、test/unit/*×11、docs/tasks/TASK-065-batchG4-final.md）——`git diff --name-only` 亲读比对一致，零越界；
- `webview/render/messages.ts` 为授权面（#96/#89/#110 先例链）；`src/panel/messages.ts`/`src/panel/chatPanel.ts` 零 diff 亲证（模板 #usage-line span 保持原样，main.ts 手术替换）；
- CSS 注释书写口径亲证：聚合域（styles.css:1933 起）issue 号裸号「Issue 110」（未剥注释 hex 扫描段误伤规避，TASK-064 同口径）；usage 域（:1368 前）沿用井号「Issue #109」（不在任何 hex 扫描段内）——两域口径差异与 TASK-065 自检声明一致。

---

## 3. 变异自证（C 面——/tmp 备份→变异→定向跑→还原，逐轮 sha256 核证）

基线 sha256：`webview/main.ts = 29c73df469dd…f5c1`、`webview/render/messages.ts = bfce7ad59b50…1756`（每轮还原后 sha256sum 复核与基线一致方进下一轮）。

| 轮 | 变异（来源） | 定向跑 | 红捕获 | 还原核证 |
|---|---|---|---|---|
| A（研发轮 A 复现） | 「去双环」：底环 track circle 构造删除（单环化） | usage-ring | **1 红**（① 双 circle 结构锚：circles.length≠2） | sha256 一致 → 18/18 绿 |
| B（研发轮 B 复现） | 「公式回退」：dashoffset = percent（(1-p)*100 反向） | usage-ring | **3 红**（② 计算式 / 端点 / 窗口未知空态恢复） | sha256 一致 → 18/18 绿 |
| C（研发轮 C 复现·**剥注释口径验证轮**） | 「常驻文本复活」：#usage-label 元素于**可执行代码**重建挂回（textContent 45k/200k） | usage-ring + usage-row-rich | **5 红**（④ DOM 零存在 / **剥注释源码零命中** / 零文本节点 + row-rich 退役面 2） | sha256 一致 → 30/30 绿 |
| C-探针（剥注释口径精度补充） | 「仅注释态」：usage-label/usage-bar 字面**只入注释**不入代码 | usage-ring | **零红（18/18 绿）**——口径演示：raw grep 1 命中 / 剥注释后 0 命中 → 断言按剥注释口径执行（注释非行为面不误伤；可执行态复活无注释救活通道——轮 C 三面全红亲证） | sha256 一致 |
| D（研发轮 D 复现） | 「v1 同名判据回潮」：groupable 追加 `run[0].memberToolName === block.tool` | aggregation-v2 + messages-toolcards + toolcards-batchC | **13 红**（v2 10：混合聚卡/chips/流式/阈值字面量/末摘要/图标 +N 双路径/耗时/平铺/路由 + 重锚面 3：混合聚卡×2 + 异名不断段反转） | sha256 一致 → 85/85 绿 |
| E（研发轮 E 复现） | 「去正文打断」：非可聚块 flushRun() 移除（text 直通） | aggregation-v2 | **5 红**（② text 两侧两组 + 零聚合侧 2 + ③ 错误/中止/thinking 断段 3） | sha256 一致 → 19/19 绿 |
| F（研发轮 F 复现） | 「末摘要回首成员」：members[last] → members[0] | aggregation-v2 | **1 红**（④ 末成员摘要锚） | sha256 一致 → 19/19 绿 |
| S1（**自创**·#110） | 「chips 首现序 → 字典序」：`[...counts.keys()].sort()` | aggregation-v2 | **1 红**（① chips toEqual 首现序锚：「bash×2, edit×1, read×1」≠「bash×2, read×1, edit×1」精确捕获） | sha256 一致 → 19/19 绿 |
| S2（**自创**·#109） | 「去十二点起点」：rotate(-90 8 8) transform 删除 | usage-ring | **1 红**（① rotate 锚：transform null 捕获） | sha256 一致 → 18/18 绿 |

- 研发六轮**全数复现**且红数逐轮同值（A1+B3+C5=9 红 #109 面；D13+E5+F1=19 红 #110 面；**合计 28 红 = 宣称「变异 28 红」精确吻合**）；自创 2 轮（每 Issue 各 1）均红捕获——判据锚实存且灵敏，零假阴性；
- 剥注释口径链（#107 轮 D 假阴性教训 → #109/#107 交付口径）：轮 C 可执行态复活被 DOM + 剥注释源码 + 零文本节点三面捕获；C-探针证注释态提及不误伤（口径精确非放宽）；
- **零残留终证**：末轮还原后 `git status --porcelain` 空 + 双文件 sha256 同基线 + 裸跑 74/979 全绿 + `tsc --noEmit` exit 0（全亲跑）。

---

## 4. 对抗回归（D 面）

**定向复跑（12 文件全绿）**：usage-ring（18）/ toolcards-aggregation-v2（19）/ usage-detail-card（11）/ usage-row-rich（12）/ messages-toolcards（33）/ toolcards-batchC（22）/ composer-batch-a（31）/ input-area（31）/ visual 四件（color-weight + motion 23 + spacing 20 + typography 25）= **268/268 全绿**。

**重锚 diff 亲读判读（9 文件逐读）——结论「精确重锚非放宽」成立**：
- messages-toolcards：混合段不聚 → **聚卡反转**（4 散卡断言 → 1 组卡 4 成员 + chips toEqual 全量数组）；异名断段 → **不断段反转**（六卡一卡 +「read × 5 / bash × 1」）；组头 label → chips toEqual（与 open 态解耦语义保持）——反转锚断言面较 v1 **净增**；
- toolcards-batchC：label toBe → chips toEqual；计数徽标 → `toBeNull` **负锚**；末摘要 toBe 首成员 → toBe 末成员 + **not.toBe 首成员负锚**；CSS 徽标规则 → chip 规则 + 零裸色契约同形迁移；
- composer-batch-a：选择器等价迁移（usage-bar-fill → usage-ring/ring-fill、width% → dashoffset）+ **净增断言**（title 数值/零文本节点/label toBeNull/空态 title）；
- usage-row-rich：ellipsis 守卫三声明 → **not.toMatch 负锚** + flex-shrink:0/dashoffset/28px 净增；「—」占位 → textContent="" + 暂无用量数据双锚；
- input-area / visual-motion / visual-typography / visual-spacing / usage-detail-card：守卫退役负锚 / 过渡属性 stroke-dashoffset 迁移 / 计数面 13→12、xs 15→16、mono 24→25、pill 14→11、space xs 72→73 sm 35→34（**总量锚 109/37 不动**——收窄白名单注记在位）——计数迁移均带【#109/#110 重锚】归因，下限锚零回退。
- **计数口径注记（如实）**：宣称「重锚 9 文件 55 例」之 55 为研发内部记账口径（it 级 + 断言级混合）；本核验多口径计数（it 标题级重锚标记 35 / 全部标记出现 60 处 / diff 新增 it 行 25 / 变更 it 行 50）无一单一指标 = 55——**不影响验收**：九文件基线/HEAD 用例数逐一同值（纯重锚零净增亲证）+ 逐 diff 亲读零删除断言、退役面全数转负锚、迁移面等价、净增面在位。

---

## 5. P-08 供应链 + 纪律自证（E 面）

- **在册/registry 双面亲证**：`package-lock.json` `node_modules/@earendil-works/pi-coding-agent` version **1.8.0**；`npm view @earendil-works/pi-coding-agent version` = **1.11.0**（dist-tags latest 1.11.0，time.modified 2026-12-21T22:22:18.967Z——与 G3 轮取证同窗，**无新跳变**）；
- **audit 双口径 0**（§1 表）；scripts 恰 5 生命周期（package.json 亲读 build/typecheck/verify×2/record:golden，零 install 生命周期钩子）；
- 纪律自证：主仓零写入（全部命令在 /tmp 克隆执行）；Issue 正文无 token 公共 GET（两 json 留档）；变异逐轮 sha256 核证 + 零叠加污染 + 末轮全量复绿；无 git commit/tag/branch 写操作（本轮核验全程 detached HEAD + porcelain 空）。

---

## 6. NFR 留痕（F 面——真机 MANUAL 遗留）

| NFR 项 | 状态 | 自动兜底锚（本轮亲跑绿） |
|---|---|---|
| #109 圆环三档色变实机观感（正常/≥75%/≥90%） | **MANUAL（真机批）** | ③ 类切换判据（74/75/90 回落）+ CSS token stroke 源 + reduce 降级锚 |
| #109 圆环 28px 窄面板（300px）实机观感 | **MANUAL（真机批）** | ① width/height=28 属性字面 + ⑦ flex-shrink:0 + 零文本节点 |
| #110 混合段组卡 / 分布 chips / 末摘要实机观感 | **MANUAL（真机批）** | ①④ DOM 结构锚（组卡/chips toEqual/末摘要 + not.toBe 负锚/耗时/details 平铺） |

（jsdom 布局盲区，#D-10/NFR 代理口径——与 TASK-065 §5 留痕一致，三项列 MANUAL 遗留真机批。）

---

## 7. 偏差判读与总结论

**TASK-065 §6 六条偏差逐条独立判读**：①FR 表落任务单（写域限制 + TASK-064 同例）成立；②thinking 两侧不聚三重一致判读 + 新 Issue 逃生口——**concur**（v1 现状 = thinking 非可聚块即断段，「维持现状」主判读独立复核无矛盾；若人类实期跨 thinking 合并属边界明示不做项）；③空态 title 双语义合并行——两验收字面双锚零丢失，非缩水；④title 不扩窗口值——「#81 交付面保持」优先 + 窗口口（信息卡/valuetext）完备，成立；⑤组头总计数不单列——chips 可加总 +「升级为」替换语义，成立；⑥真机三档/窄面板/组卡观感 MANUAL——兜底锚在位。

**总结论：PASS** ✅

- 门禁六面（typecheck 0 / build 双产物 / unit 66-931 / integration 8-48 / 裸跑 74-979 / audit 双口径 0）亲跑全绿，宣称计数全部独立复现精确吻合（含批前基线 64-894 worktree 复现 + 逐文件纯重锚零净增对照）；
- #109/#110 逐锚亲读亲跑成立：双环构造/dashoffset 整数直算/三档描边色/线性条微文本退役（剥注释口径）/空态双语义/reduce 随迁/#48 守卫恒 28px/连续块段混排均聚/断段清单/ROUTINE 零残留/chips +N/末摘要/thinking 豁留判读——Issue 验收 1~5 双 Issue 全数落锚；
- 变异 28 红宣称**全数逐轮同值复现** + 自创 2 轮红捕获 + 剥注释口径精度探针——零假阴性、零残留；
- 对抗回归 12 文件 268 全绿 + 重锚 diff 逐读「精确重锚非放宽」成立；
- 协议纪律 src/ 零 diff 亲证；P-08 无新跳变（lock 1.8.0 / registry 1.11.0）；NFR 三项列 MANUAL。

唯一注记（非阻断）：「重锚 55 例」记账口径无法以单一指标复现同值（多口径 35/60/25/50），判为研发 it 级+断言级混合内部记账——功能面由「九文件基线/HEAD 用例逐一同值 + 零放宽 diff 亲读」独立成立，不影响验收。
