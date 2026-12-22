# 独立核验报告 ｜ 批次 C：#96/#88/#89 工具卡视觉三连（交付 c7c36df，TASK-056）

## 0. 证据头

| 项 | 值 |
|---|---|
| 核验角色 | 独立核验 Agent（研发规范「测试 Agent·核验阶段」，fresh context） |
| 核验时间 | 2026-12-22 12:33 ~ 12:52（预算 90 分钟内） |
| 核验对象 | 交付提交 `c7c36df`（tag `ready-for-verify-r13`）；基线 = `c7c36df^`（2cc27c0） |
| 执行环境 | `/tmp/sdysyhj-verify-r13/repo`（`git clone --no-hardlinks` 自主仓克隆；主仓 `/data/workspace/Sdysyhj` 全程零写） |
| 终态自证 | `git status --porcelain` 空（clone 后 + 每轮变异还原后共 5 次亲证）；HEAD = c7c36df；变异双轮 sha256 与交付态逐一相等（见 §3） |
| 权威规格 | Issue #96/#88/#89 正文——**无 token 公共 GET 亲取**（`api.github.com/repos/tecaccc/Sdysyhj/issues/{96,88,89}`，三张原文落档 `/tmp/sdysyhj-verify-r13/issue-cache/issue-{96,88,89}-body.md`），未采信任何缓存/转述 |
| 研发自述处置 | TASK-056 任务单、commit 报文、门禁计数一律当「宣称」，全部命令亲跑、全部锚点源码亲读 |
| 平台写操作 | 零（仅公共只读 GET 三张；未动 Issue 状态/评论/标签；未回写任何平台面） |
| 依赖安装 | `npm ci --prefer-offline --no-audit --no-fund` 一次成功（esbuild 0.28.2 可用自证；无回退需要） |

**三张 Issue 权威规格要点（亲读原文摘录）：**
- **#96（U-05）**：状态图标 6 容（⏳✔✘⊘ status 域 + ⏹ 已中止 + ⚠×3 错误域）全部 SVG 等价物；#47 口径（跨平台渲染差/不随主题变色/基线不齐三罪）；边界声明 = 与 #88 身份槽不重叠。
- **#88**：`TOOL_ICONS: Record<string,string>` 注册表（bash 终端 `>_`/read 文档/edit 笔/write 文档+加号/grep·find 放大镜/ls 文件夹 + 扳手兜底）；卡头按 toolName 查表静默兜底；组头成员图标集合（前 3 去重并列）；shell 输出卡头部 `>_` 同源联动；单测六类+兜底+规格恒等。边界 = 文件语言图标独立立项不做、不动状态图标、不动卡头三段定宽。
- **#89**：聚合判据 routine 族 → **同名连续段**（success + 未手动展开；错误/中止/展开断段保持；**混合工具名段不聚**——边界声明）；阈值 `TOOL_GROUP_MIN_RUN` 3→2（R-40：常量漂移即红）；组头四要素（名称×N + 计数徽标 + 总耗时求和无计时成员不计入 + 首摘要预览）；`ROUTINE_TOOL_NAMES` 语义退役。

---

## 1. 门禁亲复跑（六门禁全绿，宣称同值）

| 门禁 | 命令（亲跑） | 宣称 | 实测 | 判 |
|---|---|---|---|---|
| typecheck | `npx tsc --noEmit` | exit 0 | exit 0，零输出 | ✅ |
| build | `npm run build` | 双产物出 | exit 0，宿主 main.js/css + webview 产物出 | ✅ |
| unit | `npx vitest run test/unit` | 59 文件 / 781 例 | **59 文件 / 781 例全绿** | ✅ 同值 |
| integration | `npx vitest run test/integration` | 48 例 | **8 文件 / 48 例全绿** | ✅ 同值 |
| 裸跑 | `npx vitest run`（全量） | — | 67 文件 / **829 例**全绿（781+48 无缝） | ✅ |
| audit 双口径 | `npm audit` + `npm audit --omit=dev` | 0 | 双口径均 found 0 vulnerabilities | ✅ |

**新增计数独立拆解（基线 worktree 亲跑）**：基线 `c7c36df^` 亲跑 unit = **58 文件 / 747 例全绿** →
交付 59/781 → 差值 = **+1 文件 / +34 例**：
- 新增文件 `test/unit/toolcards-batchC.test.ts` 单跑亲数 = **33 例全绿**（11 个 describe 组；静态 grep it 数 22 因 it.each 展开口径不同，以 vitest 报告为准）；
- `webview-batch-c.test.ts` it 静态计数 交付 34 vs 基线 33 → 净 **+1**；
- 33 + 1 = 34 ✅，与宣称「新增 34 例」逐位对上。
- 重锚三文件（messages-toolcards / visual-spacing / visual-typography）it 数基线 vs 交付均不变（33/33、20/20、12/12）——重锚改断言不改例数 ✅。

**分组计数小留痕（不触及验收标准）**：TASK-056 §2 宣称 toolcards-batchC 分组「#96 四组 11 + #88 三组 11 + #89 三组 11」，亲数实测分组 = **#96 组 12（四态 it.each 4 + sd-spin 1 + 未知态 1 + 消息级 2 + 源码扫描 1 + CSS 契约 3）+ #88 组 11（it.each 7 + 兜底 1 + 集合 2 + 豁留 1）+ #89 组 10（同名段 4 + 四要素 4 + CSS 契约 2）= 33**——总数 33 与宣称一致，**分组内部计数 11/11/11 与实测 12/11/10 有 ±1 误差**（研发自述口径瑕疵，非交付缺陷；三 Issue 验收点全部有测试锚，见 §2）。

---

## 2. 逐 Issue 独立取证（全部锚点亲读）

### 2.1 #96（U-05）状态图标 SVG 化——六容全清 ✅

| 验收点 | 亲读锚 | 实证 |
|---|---|---|
| STATUS_ICON_D 四态族 | `messages.ts:41-46` | running=315° 弧旋转盘 / success=对勾 / error=叉 / aborted=`STOP_ICON_D` 方框（`:35`）✅ |
| statusIcon() 构造 | `messages.ts:197-203` | 查表 undefined → null（未知态零图标仅文案，沿用旧「查不到→空」口径）；running 挂 `.sd-spin` ✅ |
| refresh() 状态段 | `messages.ts:584-594` | `statusEl.textContent = ""` + `appendChild(statusIcon)` + `createTextNode(STATUS_LABELS)`——图标段+文案段拆分，SVG 不入 textContent ✅ |
| ⏹ 已中止 | `messages.ts:1010-1013` | `.aborted-marker` = `svgIcon(STOP_ICON_D)` + 纯文案「已中止」 ✅ |
| ⚠ 消息级 | `messages.ts:1017-1021` | `.message-error` 行 `svgIcon(WARNING_ICON_D)` + 纯文案 ✅ |
| ⚠ 错误卡标题 | `main.ts:588-591` | `title.appendChild(svgIcon(WARNING_ICON_D))` + textNode(message)，`textContent = "⚠ …"` 拼接形态退役 ✅ |
| ⚠ 外部修改横幅 | `main.ts:631-634` | `.banner-text` 行 `svgIcon(WARNING_ICON_D)` + textNode ✅ |
| ⚠ 设置状态行 | `main.ts:2586-2594` | `setSettingsStatus(text, isError)` 图标决策内聚（isError 才挂警示 SVG；调用方 `setSettingsStatus(msg.message, true)` 纯文本入参——`:2987` 调用点亲读去前缀） ✅ |
| **六容字面零命中** | grep 亲跑 | `⏳ ✔ ✘ ⊘ ⏹ ⚠` 六字符逐个 grep `webview/ + src/`（ts/css/js，排除 .map）→ **全部 0 命中** ✅；测试侧另有源码冻结断言（`toolcards-batchC.test.ts:153-168`，读三源文件 × 六禁字符 includes 断言——扫描面与 Issue 正文六容所在三文件精确对齐） |
| spinner 动画 | `styles.css:484-493` | `@keyframes sd-spin`（rotate 360°）+ `.sd-spin { animation: sd-spin 1s linear infinite }` ✅ |
| reduced-motion 降级 | `styles.css:888-892` | reduce 块内 `.sd-spin { animation: none }`（#48 口径——静态圆盘 + 「进行中」文案仍自述语义） ✅ |
| 主题变色（currentColor） | `messages.ts:185-194` | `svgIcon()` 单源 `stroke="currentColor"` + 1.7px + round cap/join；色随 `.status-*` / `.message-error` / `.error-card` / 横幅既有色系 ✅ |
| 旧 STATUS_ICONS 退役 | grep 亲跑 | `STATUS_ICONS` 全仓（webview/src/test）**0 命中** ✅ |

**#96 判：六容全清 + 四态族/动画/降级/承色全部亲证，PASS。**

### 2.2 #88 工具身份图标注册表 ✅

| 验收点 | 亲读锚 | 实证 |
|---|---|---|
| TOOL_ICONS 七表项六形 | `messages.ts:60-93` | bash=`TERMINAL_ICON_D`（>_）/ read=文档+文字行 / edit=笔 / write=文档+加号 / grep=`SEARCH_ICON_D` / find=同 SEARCH（同形合一）/ ls=文件夹——**七键六形**逐一命名注释 ✅ |
| 卡头按 toolName 分派 | `messages.ts:451-455` | 构造处 `svgIcon(toolIconD(toolName))`；`toolIconD()`（`:95-97`）查表失败 → `WRENCH_ICON_D` 静默兜底 ✅ |
| 组头成员图标集合 | `messages.ts:99-108` + `:1032-1038` | `toolGroupIconDs()` 成员序去重 + 前 3 封顶；buildToolGroup 组头 `.toolcard-group-icons` 消费 ✅ |
| **#88/#89 设想冲突裁决** | `messages.ts:99-101` 注释 + 任务单 §5.2 | #88 原设想「read/search 混合组」与 #89 边界「混合段不聚」冲突——按 #89 边界为权威：同名连续段下组内恒单工具名 → DOM 面恒 1 枚；去重/封顶机制保留（函数面单测直证 `toolcards-batchC.test.ts:247`，混合段留原规格）。**裁决合理落档** ✅ |
| shell 输出卡联动 | `main.ts:367-377` | `appendShellResultCard` 头部首子节点 `.shell-result-icon` = `svgIcon(TERMINAL_ICON_D)`（与 `TOOL_ICONS.bash` 同值单源导出，零第二实现体）+ `styles.css .shell-result-icon` ✅；新测 `webview-batch-c.test.ts:344-368`（C-⑩ describe 内）断言头部首子节点 + D-path 字面量 + 既有 `$ cmd`/exit/耗时结构零回归 ✅ |
| 文件语言图标豁留（三处） | ① `messages.ts:88-90` 定义注释（「注册表键 = 工具名，与文件扩展名零耦合」）② `toolcards-batchC.test.ts:269-279` 边界断言（read .py 与 .ts 同文档形——扩展名不变色）③ TASK-056 §1 表 | **三处在位** ✅（Issue #88「不做」节正文权威：独立立项） |
| registry 单测 | `toolcards-batchC.test.ts:219-244` | it.each 七表项 DOM path d = 测试侧字面量锚 + 未知兜底扳手断言 + 16 视框/currentColor/1.7px 规格恒等断言 ✅ |
| 边界（不动卡头三段/定宽） | diff 亲读 | `#D-10` 定宽布局/卡头 name/summary/status 三段结构原样（构造仅 icon 段查表替换） ✅ |
| #88 边界「不动状态图标」张力注记 | Issue #88 边界 vs #96 同批交付 | #88 边界条款（「⏳✔✘⊘ 文字态保持」）系建文时点口径；同批 #96（U-05 审计轮）执行状态槽 SVG 化——身份槽与状态槽分维不冲突，两 Issue 边界条款以批次任务派发时序调和，**非验收违规** ✅ |

**#88 判：注册表/分派/兜底/组头集合/shell 联动/豁留三处全部亲证，PASS。**

### 2.3 #89 聚合升级 ✅

| 验收点 | 亲读锚 | 实证 |
|---|---|---|
| TOOL_GROUP_MIN_RUN = 2 | `messages.ts:121-125` | `export const TOOL_GROUP_MIN_RUN = 2` 亲读 ✅；测试侧**字面量 1/2 边界锚**（`toolcards-batchC.test.ts:282-296` 与 `messages-toolcards.test.ts:384-390` 均以测试内 `[2,true]/[1,false]` 字面量锚定，不 import 被测常量——R-40 口径，变异 2 实证即红） ✅ |
| 同名连续段判据 | `messages.ts:971-1002` | finalize 分组 pass：`runTool` 同名判定 + `groupable = ToolCardView && tool && status==="success" && !expandedToolCallIds.has(id)`；异名/非 groupable → `flushRun()` 断段 ✅ |
| bash×2 即聚 | `toolcards-batchC.test.ts:282-296` | 连续 2 张 bash → 1 组卡；bash×1 散卡 ✅ |
| 任意工具同构（edit×2） | `:297-307` | edit×2 → 「edit × 2」组卡（routine 只读族限定退役实证） ✅ |
| **混合段不聚** | `:308-320` + `messages-toolcards.test.ts:455-476` | read+grep 交错 4 张 → **零组卡 4 散卡**（两测试面同口径断言） ✅ |
| 断段回归（错误/中止/展开粘滞） | `messages-toolcards.test.ts:398-531` | 错误卡断段（<2 零折叠）、展开粘滞、#D-04 迟到状态路由断言原样在位（④ 耗时/⑤ 性能红线 describe 零触碰亲证） ✅ |
| 组头四要素·名称×N | `messages.ts:1044` | `.toolcard-group-label` = `${toolName} × ${members.length}` ✅ |
| 组头四要素·计数徽标 | `:1045` | `.toolcard-group-count status-success`（N 着色同状态色系） + `styles.css` 零 color 声明（色由 status 类承担） ✅ |
| 组头四要素·总耗时求和 | `:1048-1051` | `memberFrozenMs` filter `!== null` 后 reduce 求和；`frozenMs.length === 0` → textContent 不设 + `.toolcard-group-elapsed:empty { display:none }` 零占位 ✅；三路径单测：0.7s+1.2s→**1.9s**（Date.now 受控推进）/ 无计时成员不计入→0.7s / 全员无时源→零显示 ✅ |
| 组头四要素·首摘要 | `:1046` | `.toolcard-group-summary` = `members[0].memberSummary`（ellipsis） ✅ |
| member 只读面 | `messages.ts:429-441` | `memberToolName/memberSummary/memberFrozenMs` getter 只读导出（buildToolGroup 单向消费） ✅ |
| ROUTINE_TOOL_NAMES 退役 | grep 亲跑 | 实现+测试域 **0 命中**（仅 docs/tasks 历史任务单 TASK-030 描述与 TASK-056 退役注记——档案非代码） ✅ |
| 历史重放组卡重建 | `toolcards-batchC.test.ts:321-333` | fromUiMessage 静态构造 finalize 路径同构断言 ✅ |
| 展开形态保持 | `messages.ts:1052-1070` | details/summary + `.toolcard-group-body` 平铺 + toggle 事件驱动（#53 交互零改动） ✅ |

**设计偏差复核（任务单 §5 五条逐一亲证）：**
1. 组头字面工具名（非「本地化名 label 映射」）：亲读 `buildTypedToolBody`（`:806-830`）——**分派表确无任何工具 label 映射存在**，`.toolcard-name` 亦字面直出（`:456`）；Issue #89 验收样例本身即「bash × 2」——不杜撰映射层的裁决**成立** ✅。
2. 组头图标集合恒 1 枚（#88/#89 张力）→ 见 §2.2 裁决行 ✅。
3. 名称×N 与徽标双现 N——Issue #89 验收字面「组头四要素」并存要求，按字面落地 ✅。
4. 旧组头文案「读取 × N · 展开/收起」随 routine 退役 → 拆为 label + `.toolcard-group-toggle` 独立段（可发现性不降——重锚断言亲读 toggle 文案切换 + label 与 open 态解耦） ✅。
5. textContent 形态变化（图标字符+空格+文案 → SVG+纯文案）：重锚面为 `toContain/includes` 语义断言（亲读 diff 零 toBe 全文匹配放宽）；新增例反而以 `toBe(STATUS_TEXT[status])` **逐字锚**收紧 ✅。

**#89 判：判据/阈值/四要素/退役/边界全亲证，PASS。**

### 2.4 协议纪律

- `git diff c7c36df^..c7c36df -- src/` 亲跑 → **0 行触碰** ✅（diff 全量 = webview 3 文件 + test 5 文件 + docs/tasks/TASK-056 一新，936+/82-）。
- 交付面清单与任务单 §6 自检一致：webview/render/messages.ts、webview/main.ts、webview/styles/styles.css、test/（4 改 1 新）、TASK-056 单——无越界文件。

---

## 3. 变异自证（/tmp 备份→变异→定向跑→还原→sha256 核证；基准 sha256 = `78a6993a90dce9f4ee4a067feb045e2327cb81600b1c8ba028d24adf4fcc38ad`）

| # | 变异 | 源 | 定向跑 | 红捕获 | 还原核证 |
|---|---|---|---|---|---|
| 1 | `toolIconD` 恒返 `WRENCH_ICON_D`（#88 分派失效） | 复现研发② | `vitest run test/unit/toolcards-batchC.test.ts` | **10 failed / 23 passed**（研发宣称 10/23 同值） | sha256 = 基准 ✅ + git status 空 |
| 2 | `TOOL_GROUP_MIN_RUN` 2→3（#89 阈值回退，R-40） | 复现研发③ | `vitest run toolcards-batchC + messages-toolcards` | **9 failed / 57 passed**（研发宣称 9/57 同值；字面量锚证明常量漂移即红） | 同上 ✅ |
| 3 | 组头耗时求和 `frozenMs.reduce(...)` → `frozenMs[0]`（求和弱化为首成员） | **自创** | `vitest run test/unit/toolcards-batchC.test.ts` | **1 failed**（「0.7s + 1.2s → 1.9s」求和断言红） | 同上 ✅ |
| 4 | refresh() statusEl 图标段三行删除（#96 图标不上屏） | 复现研发①（加验） | 同变异 1 | **5 failed / 28 passed**（研发宣称 5/28 同值） | 同上 ✅ |

- 4 轮变异全部红捕获（≥2 复现 + 1 自创 + 1 加验复现，超任务下限）；每轮还原后 `sha256sum` 与交付态逐一相等（4 次复核同值）+ `git status --porcelain` 空。
- 变异还原后全量复跑：**67 文件 / 829 例全绿**（§1 裸跑同值，零污染终证）。

---

## 4. 对抗回归（定向复跑 ×3 全绿 + 重锚 diff 全量亲读）

**定向复跑**（8 文件 = 任务指定全量 + 稳定性加跑）：
`messages-toolcards / toolcards-batchC / webview-batch-c / visual-spacing / visual-typography / webview-batchA-behavior / merge-send-stop / file-menu`
→ **8 文件 / 192 例全绿 ×3 轮**（无时序敏感面；Date.now 受控 mock + toggle waitFor 复用 5ms 既有口径）。

**重锚判读（逐文件 diff 亲读，判「精确重锚非放宽」）：**

| 文件 | 重锚内容 | 判 |
|---|---|---|
| `messages-toolcards.test.ts`（+63/-19） | ③ describe：阈值 3/2→2/1 字面量重锚 + 组头「读取 × N · 展开」拆段为 label+toggle（**新增 toggle 文案/label-open 解耦断言 = 收紧**）+「routine 混排成段」反转为「混合段 4 散卡零组卡」（#89 边界规格变更，归因注释在位）+「bash 断段者」变「两侧 read 各聚 + bash 散卡」（**新增 names 断言 = 收紧**）；④ 耗时/⑤ 性能红线/⑥ CSS describe 头与断言零触碰 | ✅ 精确重锚，断言面净加强，零放宽 |
| `visual-spacing.test.ts`（+13/-3） | pills 13→14（#89 组头徽标 999px，归因注释）+ space xs 73→75（#96 `.toolcard-status` gap 收编 xs **值不变**——旧版无 gap 声明、xs=4px 代偿原字面空格 + #89 `.toolcard-group-icons` gap xs）/ sm 34→35（#89 徽标 padding sm）/ 总量 109→112 | ✅ 计数递增逐处归因，**裸档值违规是合规收编而非重锚**（哨兵清零规则 `2/3/4/8/12/20/32px` 亲读——`aborted-marker`/`error-title` 等 gap:6px 不在禁值表，白名单口径同 `.sidebar-item` 6px/10px 先例） |
| `visual-typography.test.ts`（+6/-3） | font xs 13→14（#89 徽标）+ sm 35→37（#89 elapsed/toggle，与 `.toolcard-elapsed`/`.toolcard-status` 同档对齐归因）/ 总量 71→73 | ✅ 同上 |
| `webview-batch-c.test.ts`（+25/-0） | 纯新增 1 例（shell 输出卡终端图标：头部首子节点 + D-path 字面量 + 既有 `$ cmd`/exit/耗时**零回归断言**） | ✅ 纯增，零既有断言触碰 |

---

## 5. P-08 漂移监视

| 项 | 实测（亲跑） |
|---|---|
| lock 在册口径 | `package-lock.json` `@earendil-works/pi-coding-agent: 1.8.0`（grep 亲证） |
| registry 最新 | `npm view @earendil-works/pi-coding-agent version` = **1.11.0** |
| 上轮口径对照 | r12 报告同值（lock 1.8.0 / registry 1.11.0）→ **无新跳变** ✅ |
| audit | 双口径 found 0 vulnerabilities（§1） ✅ |

---

## 6. NFR 留痕（jsdom 无渲染引擎，以下列 MANUAL 真机批）

1. **SVG 图标观感**（#96 四态形 + #88 六形语义贴合度/线宽视觉均衡）：静态断言只证 viewBox/stroke/1.7px/D-path 字面量，不证观感——真机批。
2. **spinner 动画手感**（#96 running 1s linear 匀速旋转流畅度/降级静态形自述性）：CSS 源断言只证 keyframes 与 reduce 降级在位——真机批。
3. **组头信息密度观感**（#89 名称×N + 徽标 + 摘要 + 耗时四段排布的扫读效率/ellipsis 截断观感/组头恒 1 枚图标密度）：DOM/CSS 契约断言只证结构与档值——真机批。

---

## 7. 纪律自证

1. **不采信研发自述**：TASK-056 任务单/commit 报文/简报计数全部当宣称——六门禁亲跑、基线 worktree 亲跑拆解、全部实现锚点亲读、全部 grep 亲证；仅两处口径采纳为「研发裁决注记可只读参考」（组头字面名、图标集合恒 1 枚），且均经源码亲证成立（§2.3 偏差 1、§2.2 裁决行）。
2. **主仓只读**：`/data/workspace/Sdysyhj` 全程仅 `git log/branch/show` 只读操作；执行全部在 `/tmp/sdysyhj-verify-r13/repo`（clone + 基线 worktree）；变异备份在 `/tmp/sdysyhj-verify-r13/mutation-backup/`，每轮还原后 git status 空（5 次亲证）。
3. **无平台写操作**：三张 Issue 正文 = 无 token 公共 GET（`api.github.com`，无 Authorization 头）；无任何 POST/PATCH/Issue 状态/评论/标签操作；唯一正式产物 = 本报告。
4. **证据即事实**：宣称计数两处微差如实报（§1 分组计数 12/11/10 vs 宣称 11/11/11——总数一致；§2 变异同值对上），均不构成交付缺陷；未发现任何 FAIL 项。

---

## 8. 总结论：**PASS**

- 门禁六项全绿亲跑（typecheck 0 / build 双产物 / unit 59-781 / integration 8-48 / 裸跑 67-829 / audit 双口径 0），与宣称同值。
- 三 Issue 验收点逐项亲证：#96 六容零命中 + 四态 SVG 族 + spinner/reduce/currentColor；#88 七表项六形 + 兜底 + 卡头分派 + 组头集合 + shell 联动 + 豁留三处；#89 阈值 2 + 同名段判据 + 混合不聚 + 组头四要素三路径 + ROUTINE 退役 + 设计偏差裁决亲证成立。
- 协议纪律：src/ 零触碰；写权限面与任务单一致。
- 变异自证 4 轮全红全还原（2 复现同值 + 1 自创红 + 1 加验复现同值；sha256 四次核证）；对抗回归 8 文件 192 例 ×3 全绿；重锚四文件 diff 亲读判精确非放宽（多处断言净收紧）。
- P-08 无新跳变；audit 0。
- 遗留：§6 三项 NFR 观感列 MANUAL 真机批；§1 分组计数 ±1 宣称误差留痕（不阻塞）。

**建议：批次 C（c7c36df）可收口；闭环回写（Issue 状态/CHANGELOG）属总调度职责，本核验零平台写操作。**
