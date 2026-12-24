# Sdysyhj 独立核验报告 ｜ 交付 41338ea（#125 报错双通道去重 + #126 弹层背景终端兜底，TASK-072）

> 核验 Agent：独立核验 Agent（研发规范「测试 Agent·核验阶段」角色，fresh context，无研发自述采信）
> 核验日期：2026-12-24（北京时间，约 21:08–21:20，预算 90 分钟内完成）
> 执行域：/tmp/sdysyhj-verify-r24/repo（`git clone --no-hardlinks` 主仓 → `git checkout ready-for-verify-r24`，HEAD = 41338ea，基线 = 41338ea^ = b083058；主仓全程只读零触碰）
> 纪律执行：不采信 TASK-072/commit 报文（一律当宣称，全部命令亲跑、锚点亲读）；变异在 /tmp 克隆内「备份→改→跑→还原」逐轮 sha256 核证；无平台写操作（Issue 正文经无 token 公共只读 GET 复核）；唯一产物 = 本报告。

---

## ① 总结论

**PASS —— 交付 41338ea 独立核验通过。**

研发宣称的全部可验事实（门禁计数 / 锚点在位 / 变异红点计数 / 协议零触碰 / 重锚精度）经独立复跑与亲读**全部复现同值**，未发现任何虚报。发现 1 处非阻断级残留（visual-spacing 重锚的「总量对读」小块陈旧，详见 ⑦）不影响交付功能与守卫有效性。

| 关键计数 | 研发宣称 | 独立实测 | 判定 |
|---|---|---|---|
| typecheck | 绿 / 0 错 | exit 0 / 0 错 | ✓ 同 |
| build | 绿 | exit 0（esbuild 全量产物） | ✓ 同 |
| unit | 71 文件 / 987 例 | **71 文件 / 987 例全绿**（裸跑全量 79 文件 / 1035 例全绿） | ✓ 同 |
| integration | 8 文件 / 48 例 | 8 文件 / 48 例全绿 | ✓ 同 |
| audit | 0 漏洞 | `--omit=dev` 与全量均 found 0 vulnerabilities | ✓ 同 |
| 新增用例 | +19（#125×8 + #126×11） | 两新文件 `it(` 计数 8+11=19；基线亲跑 69 文件/968 例 → 71/987，**算术精确** | ✓ 同 |
| 变异红点 | 撤守卫 6 / 撤链尾 2 / 撤接线 1 | MUT-1 复现 **6 红** / MUT-2 复现 **2 红** / MUT-3 复现 **1 红** + 自创 2 轮（**2 红 / 3 红**）全捕获 | ✓ 同 |
| 协议纪律零触碰 | src/bridge、render 等零改动 | `git diff 41338ea^..41338ea -- src/panel/messages.ts src/bridge/ src/panel/hostActions.ts webview/render/` **实测空 diff** | ✓ 同 |

---

## ② 权威规格亲证（Issue 正文无 token 公共 GET）

- **Issue #125**（state: open，title「运行报错双通道重复展示……弹出卡建议去除」）：正文含 Playwright 真浏览器取证——`message_final`[stopReason=error] → `error` → `run_state` idle 序列下错误展示面量化为 `.message-error` ×1 + `.error-card` ×1；根因定档 piBridge `handleMessageEnd` stopReason=error 双写；验收口径三条（错误行恰 1/卡恰 0；其余错误源卡照常；全量门禁绿）。已亲读全文。
- **Issue #126**（state: open，title「模型选择弹层背景近乎透明：--sd-popover-bg 链无终端硬兜底 + 主题低 alpha 直通」）：正文含五组对照实测表（①无变量宿主全透明 ②Dark+ 实色 ③报错后同① ④报错未 settle 叠 0.62 ⑤玻璃主题 0.15 直通）；双成因定档（A token 链无字面兜底 / B 低 alpha 直通）；验收口径五条。已亲读全文。
- FR-CHAT-07 基线原文亲读（docs/requirements.md:63）：「provider 报错、子进程崩溃、未配置凭证等异常**在聊天区**展示可读信息与修复指引」——#125 收口后聊天区单通道即满足基线，判定成立。

---

## ③ A 部门禁亲复跑（全部命令亲跑，/tmp 克隆内）

| 门禁 | 命令 | 实测结果 |
|---|---|---|
| 类型 | `npm run typecheck` | exit 0，零输出（0 错） |
| 构建 | `npm run build` | exit 0，esbuild 全量产物正常 |
| 单测 | `npm run verify:unit` | **71 文件 / 987 例全绿**（26.4s） |
| 集成 | `npm run verify:integration` | **8 文件 / 48 例全绿**（5.3s） |
| 裸跑 | `npx vitest run`（全量不加过滤） | **79 文件 / 1035 例全绿**（71+8 文件、987+48 例，无过滤藏红） |
| 依赖审计 | `npm audit` / `npm audit --omit=dev` | 均 found 0 vulnerabilities |
| 基线对照 | 基线 worktree（41338ea^）亲跑 unit | 69 文件 / 968 例全绿 → +2 文件 +19 例 = 71/987 **算术精确闭合** |

依赖安装：`npm ci --prefer-offline --no-audit --no-fund` 干净完成（esbuild/protobufjs install scripts 需 approve 为既有 allow-scripts 机制，非本批面）。

---

## ④ B 部逐 Issue 独立取证（锚点全部亲读原文）

### #125 报错双通道去重（webview 消费侧方案——Issue「研发可采信或自主重设计」授权子选项）

| 验收面 | 锚点亲读结果 |
|---|---|
| 契约前缀守卫（弹出卡退役） | `webview/main.ts:2805-2808`：`if (msg.message.startsWith(RUN_ERROR_PREFIX)) { pendingRunErrorHint = msg.hint; break; }` → `:2809 showError(...)` 兜底其余错误源。前缀常量 `RUN_ERROR_PREFIX = "模型返回错误："`（:767）与 `src/bridge/piBridge.ts:1273` 发射字面 `` message: `模型返回错误：${ui.errorMessage}` `` **逐字对应** |
| message_final 双分支 hint 注入 | `webview/main.ts:2757`（流式 finalize 路径，finalize 后注入）与 `:2762`（append 兑底路径，fromUiMessage 后、append 前注入）——两路径均先于滚动决策，次行高度计入跟随面 |
| 错误信息 muted 次行样式 | `webview/styles/styles.css:727-731`：`.message-error-hint { color: var(--sd-fg-muted); font-size: var(--sd-font-sm); margin-top: var(--sd-space-xs); }` 在位 |
| FR-CHAT-07 通道语义不弱化 | 三面齐证：错误行在位（`webview/render/messages.ts:1015` 零触碰，#96 警示图标口径延续）+ 修复指引在位（hint 次行随终稿注入 `applyRunErrorHint` :776-786，一次性消费 + 无 errorMessage 终稿防御清场）+ 弹出卡退役（前缀守卫拦截） |
| #46/#58/#59 三复位面零触碰 | diff 亲读：守卫**追加于三面之后**——endNewSessionFeedback（:2787，#46）/ compactionInFlight 收敛（:2790-2793，#58）/ settingsRouteActive 镜像 + pendingWriteKey 撤销（:2797-2800，#59）三块零删改，运行错误路径照常执行；新单测 ③ 含 #46 行为证 + #58 源序锚（复位块先于守卫的静态序断言） |
| 其余错误源照常入卡 | piBridge 全部 12 处 `emit("error"` 亲核：子进程退出/重启失败/反复崩溃/会话外修改拦截/prompt 拒绝/发送失败/插话失败/中止失败/未就绪×2/自动重试失败——**无一以「模型返回错误：」开头**，全数不命中守卫照常入卡 |
| 历史重放面 | `history_loaded` → `loadHistory` → `MessageView.fromUiMessage`（:637 路径）不经 applyRunErrorHint——重放错误行本体在位、不挂 hint，与实现注记一致 |

行为级：error-dual-channel.test.ts 经宿主消息通道（生产 postMessage 同构）注入真实双写序列，断言 `.message-error` 恰 1 + `.error-card` 恰 0 + hint 次行全文在位 + DOM 序（errorRow.nextElementSibling）——Issue 验收口径 1/2 双兑现。

### #126 弹层背景终端兜底（双成因双修）

| 验收面 | 锚点亲读结果 |
|---|---|
| 链尾硬兜底（成因 A） | `webview/styles/styles.css:71`：`--sd-bg: var(--vscode-sideBar-background, var(--vscode-editor-background, #1e1e1e));`——字面实色链尾在位，基线透明（guaranteed-invalid → transparent）终结；`--sd-popover-bg: var(--vscode-editorWidget-background, var(--sd-bg))`（:80）传递链值不动，经此获得终端兜底 |
| alpha 地板函数族（成因 B） | `webview/main.ts:814-878`：`parseCssColor`（hex3/4/6/8 + rgb()/rgba() 逗号/空格/斜杠 alpha + transparent；空值/hsl()/color()/百分位通道/越界 → null 保守不覆写）/ `compositeColorOver`（标准 source-over 合成式）/ `popoverAlphaFloorValue`（阈值 `POPOVER_ALPHA_FLOOR = 0.9` :805；alpha ≥ 阈值或不可解析 → null 零覆写；低 alpha → 合成于 --sd-bg 实色值，bg 不可解析 → `POPOVER_BG_HARD_FALLBACK` rgb(30,30,30) 链尾同值承接）——Issue 正文建议修向 1/2 原文双双落地 |
| boot 接线（六弹层单真源） | `webview/main.ts:2966`：`applyPopoverAlphaFloor()` 于 boot 尾（`post({ kind: "ready" })` 前）——读 computed 双 token，inline :root 覆写 `--sd-popover-bg` 一次全族生效 |
| 弹层家族六成员 | styles.css 亲核 `var(--sd-popover-bg)` 消费面恰 5 选择器：`.cmd-menu`(:1056) / `.send-mode-menu`(:1212) / `.model-menu`(:1265) / `.usage-card`(:1503) / `.sessions-menu`(:2190)；第六面 `#file-menu` 经 `className = "cmd-menu"` 载体复用（main.ts:1931 亲证）——model/cmd/file/send-mode/sessions 菜单 + usage 卡六面单一真源成立，一次覆写全族生效 |
| Issue 五组对照表覆盖 | 单测 popover-alpha-floor ②b 逐场景同构：⑤玻璃 0.15 → 合成实色 `rgb(31,31,31)`（0.15·37+0.85·30=31.05 亲算吻合）；②③正常实色/近实色 → null 零覆写零回退；①链尾字面 → null（成因 A 由 CSS 链担纲）；半透明底分级抬升如实非强制 1 |

### 协议纪律（写域零越界）

`git diff 41338ea^..41338ea -- src/panel/messages.ts src/bridge/ src/panel/hostActions.ts webview/render/` **实测零输出**；本批改动面恰为 webview/main.ts、webview/styles/styles.css、test/unit/（新增 2 + 重锚 4）、docs/tasks/TASK-072 任务单——与授权清单一致，piBridge/chatPanel/render/协议域零改动。#125 取消费侧方案，piBridge stopReason=error 双写原样保留（:1270-1276 亲读），由 webview 前缀守卫同效达成 Issue 验收口径。

---

## ⑤ C 部变异自证亲做（/tmp 备份→变异→定向跑→还原，逐轮 sha256 核证）

基线指纹：`webview/main.ts` = `24aebbd87fa1dbd7c4179059bdc15ba156b51e18e350f2501a75c9b163a58546`；`webview/styles/styles.css` = `5551a83499a85be5d415d63c638227846b67de219e8742abe9559e6eb96b3ab8`（与任务单宣称 sha256 前缀 24aebbd87fa1dbd7 / 5551a83499a85be5 逐字吻合）。

| 轮 | 变异形态（来源） | 红面实测 | 还原核证 |
|---|---|---|---|
| MUT-1 | 撤 `case "error"` 前缀守卫块整撤（**研发轮一复现**） | error-dual-channel **6 failed**/8：①收口（卡复活）+ ②hint 次行 + ②b 流式 + ③回归源序锚 + ⑤契约源码锚全红 | sha256 逐字还原 ✓ |
| MUT-2 | 撤 `--sd-bg` 链尾 `#1e1e1e` 回双级链（**研发轮二复现**） | **2 failed**：popover-alpha-floor ①链尾锚 + popover-family 实色链锚双红 | sha256 逐字还原 ✓ |
| MUT-3 | 撤 boot 接线 `applyPopoverAlphaFloor()` 调用（**研发轮三复现**） | popover-alpha-floor **1 failed**（接线锚红） | sha256 逐字还原 ✓ |
| MUT-4 | 撤 message_final 双分支 `applyRunErrorHint` 注入（**自创，#125 语义面**） | error-dual-channel **2 failed**：②hint 承接 + ②b 流式路径红（①收口面不红——判别力良好：该变异只杀 hint 面，卡退役守卫独立在位） | sha256 逐字还原 ✓ |
| MUT-5 | alpha 地板阈值 `0.9 → 0`（**自创，#126 玻璃主题直通面**） | popover-alpha-floor **3 failed**：⑤玻璃合成 + bg 不可解析承接臂 + 半透明底分级臂红 | sha256 逐字还原 ✓ |

三轮研发变异红点计数与任务单宣称**逐一复现同值**（6/2/1）；自创两轮另获 2/3 红。五轮全红捕获、全部还原核证、末态 `git status --porcelain` 空洁净、worktree 拆除零残留。

---

## ⑥ D 部对抗回归 + 重锚判读

**定向复跑**（8 文件全绿，104/104）：
`error-dual-channel` / `popover-alpha-floor` / `popover-family` / `visual-spacing` / `visual-typography` / `webview-split-guard` / `webview-batch-b` / `merge-send-stop` → `npx vitest run <8 文件>` = **8 passed (8) / 104 passed (104)**。

**重锚 4 文件 diff 亲读判读——结论「精确重锚非放宽」成立：**

| 文件 | 重锚内容 | 判读 |
|---|---|---|
| popover-family.test.ts | --sd-bg 链正则双级 → 三级（**加严**：补 #1e1e1e 字面尾） | 加严非放宽 ✓ |
| visual-typography.test.ts | sm 35→36 + 总量 71→72；实测组件域 font-sm 消费 = 36、五档和 = 72 | 精确 ✓（实测复核同值） |
| visual-spacing.test.ts | xs 75→76；实测组件域 xs 消费 = 76 | 逐档精确 ✓（残留见 ⑦-1） |
| webview-split-guard.test.ts | main.ts 2817→2967 / 总和 3722→3872；`wc -l` 实测 2967+625+280=3872 逐字吻合；**阈值 3000 不动**（2967<3000 守卫在位） | 精确非放宽 ✓ |

---

## ⑦ 残留与建议（均非阻断）

1. **visual-spacing「总量对读」小块陈旧（LOW，锚卫生）**：逐档断言 76/35/1/1 精确（实测同值），但用例尾部交叉对读块仍硬编码 `[75, 35, 1, 1]` → 断言 112（真实组件域总和 = 113），用例标题「= 111 + 37」亦陈旧（该 "=111" 系基线即有的旧误差，本批随 75→76 进一步偏离）。该断言为字面数组自证（恒过不红），不构成守卫弱化——真实守卫是逐档计数断言且全部精确。建议下批顺手将尾部数组改 `[76, 35, 1, 1]`/断言 113 并修正标题和式。
2. **R-65 拆分阈值边距收窄（趋势观察）**：main.ts 2817→2967，距 3000 行阈值余量 183→33；再来一同量级批次（+34 行）即触线。守卫本身完好，建议纳入巡检视野预先规划下一域拆分。
3. **TASK-072 §5 基线文件数笔误（文档级）**：任务单宣称批前基线「68 文件/968 例」，基线 worktree 亲跑实测 **69 文件**/968 例（+2 新文件 = 71）。用例数 968 与 +19 算术精确闭合，仅文件数基线笔误，不影响任何宣称的有效性。
4. **auto_retry_end 失败路径理论残余双面（低概率，验收面外）**：自动重试失败发 `自动重试失败：…` 错误卡（piBridge:1098，不命中前缀守卫照常入卡）——若 pi 在同一次失败同时落 message_final[stopReason=error]，理论上消息内错误行与该卡并存。Issue #125 Playwright 取证序列未含 auto-retry 路径，不属本单验收口径；留观即可。
5. **P-08 对端漂移事实（发版门项，非本批义务）**：registry 最新 `@earendil-works/pi-coding-agent` = **1.11.0**（npm view 亲查），仓内锁定 **1.8.0**——漂移 +3 minor。P-08 为发版前检查单义务（对端版本域核对 + 真实端到端冒烟），本批为 BUG 修复非发版面，如实记录供发版轮处置；npm audit 0 漏洞亲证。

---

## ⑧ 证据链留痕（核验环境内可复跑）

- 克隆与检出处：/tmp/sdysyhj-verify-r24/repo @ 41338ea（detached），基线 worktree 已用后拆除；
- Issue 正文快照：/tmp/sdysyhj-verify-r24/issue125.json、issue126.json（api.github.com 无 token 公共 GET）；
- 变异备份与指纹：/tmp/sdysyhj-verify-r24/{main.ts.orig, styles.css.orig, sha256-baseline.txt}；
- 全部命令输出已在本报告各表逐项落值；复跑口径与本报告「执行环境」段一致。
