# 批 J 独立核验报告——1c6555b（#127 / #128 / #129，TASK-073）

## 0. 证据头（核验环境与口径）

- 核验人：独立核验 Agent（研发规范「测试 Agent·核验阶段」角色，fresh context；与研发/总调度会话零共享）。
- 核验对象：交付提交 `1c6555b`（`feat(ui): #127/#128/#129——批 J 人类反馈批(TASK-073)`），基线 `1c6555b^`（= 8e25534）。
- 执行环境：主仓 `/data/workspace/Sdysyhj` 只读零写入（clone 来源；全程无任何对主仓的写操作亲证）；执行于 `/tmp/sdysyhj-verify-r25/repo`（`git clone --no-hardlinks`）。`ready-for-verify-r25` 为 annotated tag（tag 对象 `eee227dd` → commit `1c6555b`，`git cat-file -p` 亲证），checkout 后 detached HEAD = 1c6555b、`git status --porcelain` 零行（亲证）。依赖 `npm ci --prefer-offline --no-audit --no-fund` 一次成功（allow-scripts 告警 2 项 = esbuild/protobufjs 既有面，无外动作；build/typecheck 全链正常亲证）。
- 权威规格：Issue #127/#128/#129 正文均以无 token 公共 GET 亲取全文（`api.github.com/repos/tecaccc/Sdysyhj/issues/{127,128,129}`，三票 JSON 落盘 `/tmp/sdysyhj-verify-r25/issue-*.json`）。三票均 state=open、labels `type:bug|feature` + `agent:in-progress`（平台写操作零次——无 token GET 之外无任何 GitHub 调用）。TASK-073 与 commit 报文一律当宣称——其行号/计数/门禁值全部独立复核（§1–§5 全量为实测记录），零采信自述。
- 纪律：变异全部在 /tmp 克隆内、逐轮 sha256 备份→改→定向跑→还原→复绿核证（§3）；主仓与 src/ 全程零触碰。
- 基线指纹偶合注记：克隆态 `webview/main.ts` sha256 = `9dcab330b1f7…`、`providerIconView.ts` = `9c82e532de…`、`render/messages.ts` = `4e5a3bd45c…`、`providerIcons.ts` = `ca317957db…`——与 TASK-073 §3 自报指纹同值（同文件自然同哈希，偶合亲证非采信依据）。

---

## 1. 门禁亲复跑（宣称 1016 / 48 / tsc 0 / build 绿 / audit 0——实测同值）

| 门禁 | 命令（亲跑） | 实测结果 | 与宣称对照 |
|---|---|---|---|
| typecheck | `npm run typecheck`（tsc --noEmit） | 0 错误（exit 0，1.0s） | 同宣称 ✓ |
| build | `npm run build`（node esbuild.mjs） | exit 0，esbuild 69ms，双 bundle 产出（media/main.js 729.6kb + dist/extension.js） | 同宣称 ✓ |
| unit | `npm run verify:unit` | **74 文件 / 1016 用例全绿**（28.24s） | 同宣称 ✓ |
| integration | `npm run verify:integration` | **8 文件 / 48 用例全绿**（5.37s） | 同宣称 ✓ |
| 裸跑 | `npx vitest run`（无路径过滤） | **82 文件 / 1064 用例全绿**（= 74+8 / 1016+48，无孤儿测试面自洽） | 宣称未列裸跑值，实测自洽 ✓ |
| audit（口径一） | `npm audit` | found 0 vulnerabilities | 同宣称 ✓ |
| audit（口径二） | `npm audit --omit=dev` | found 0 vulnerabilities | 同宣称 ✓ |
| **基线算术核证** | `git worktree（1c6555b^）+ npx vitest run test/unit` | **基线 71 文件 / 987 用例全绿** → 71+3=74、987+29=1016 | 同 TASK-073 §4「+29 例三新文件」算术逐值吻合 ✓ |
| 新增文件计数 | 三新文件定向跑 | new-session-pending-slot **5** / provider-brand-icons **10** / toolcards-aggregation-v3 **14** = **29** | 同宣称（5+10+14）✓ |

---

## 2. 逐 Issue 独立取证（全部锚点亲读源码/diff，非转述）

### 2.1 #127（BUG）新建会话在途占位条迁入输入区 sticky 层

| 验收锚 | 亲读证据（交付态） | 判定 |
|---|---|---|
| 恒驻槽位（Issue 验收 1） | `webview/main.ts:736-742`：`newSessionPendingEl` id=`new-session-pending` + `inputCol.insertBefore(…, inputCol.firstChild)`——**#input-col 首子**（chatPanel.ts:700 `#input-col` 为 `#input-area`（footer，styles.css:819-821 `position:sticky; bottom:0`——#115 锚）内 content-col）✓；壳上族位先例同构（queue-row/draft-row/shell-output-row/att-chip-row insertBefore 链 :248/:249/:492/:502 亲读） | ✓ 首子恒驻 |
| hidden 属性切换 | `:741` 初值 `hidden = true`；begin `:755` `hidden = false` 显形；end `:763` `hidden = true` 复位——非撤 DOM、非 margin 折叠；#82 全局 `[hidden] { display:none !important }` 守卫在位（styles.css:176-183 亲读） | ✓ |
| role=status（a11y 补课） | `:739` `setAttribute("role", "status")`（#99/U-08 三通道口径） | ✓ |
| .toast 视觉族复用 | `:738` `className = "toast"`；**styles.css 本批 diff 仅 #128 两规则**（.model-selector-icon/.model-item-icon）——#127 零新增 CSS ✓（宣称「零新增 CSS」亲证） | ✓ |
| begin 收敛 | `:751-756`：防重入守卫 `if (!newSessionPendingEl.hidden) return` + `newBtn.disabled = true` + `showToast("正在新建会话…")`（toast 落点不动——Issue 边界明示）+ `hidden = false` | ✓ |
| **end 三路复位零改动** | diff 亲读：session_reset `:2708` / error `:2812` 两处 **`endNewSessionFeedback()` 调用原样、仅注释随批改写**（原「占位条已被 clearMessages 权威清场/撤占位」陈旧注释退役——grep 全仓零残留）；history_loaded `:2727` **调用+注释均零 diff**（三路中唯一天然零触碰）；点击处 `:1689` begin 调用零 diff | ✓ 唯一收敛点 = endNewSessionFeedback |
| 点击链路 | `:1686-1690` `newBtn.addEventListener("click")`：disabled 守卫 + begin + post new_session（#46 防重入第一道保持） | ✓ |
| 流内 append 退役 | 全仓 `new-session-pending` id 唯一生产落点 = main.ts:737（壳上构造）；`messagesEl.appendChild` 占位路径已删（diff 亲读 -:730-741 整段旧实现退役） | ✓ |
| showToast 镜像（验收 4） | `:686-695` 零 diff（既有 #63/R-53 守卫 `if (settingsRouteActive) setSettingsStatus(text)` 在位）——设置路由期间屏内可见性由镜像承载，主落点 #errors-col 不动（Issue 边界） | ✓ 零改动复用 |
| 测试断言面 | `new-session-pending-slot.test.ts` 5 例亲读全对上：① 首子 + hidden 初值 + role=status + .toast + 壳上序（children 索引比较）② 点击显形（同步 hidden 撤除 + 钮禁用 + `parentElement = #input-col` + 消息流零扰动）③ 成败两路复位（hidden 置位 + 不空屏）④ 设置路由镜像（.settings-status 文案 + 退出不残留） | ✓ 5/5 |
| 重锚面 | error-dual-channel `:157-167`：`getElementById → null` 断言改 **hidden 态断言**（显形断言净新增 `expect(pending.hidden).toBe(false)`——收紧）；ui-golden-dom 三断言同型改写（成功/失败两路 + 即时反馈面） | ✓ 精确重锚 |

**判定：#127 实现本体 PASS**（验收 1/3/4/5 自动锚全绿；验收 2 真机观感面 = §6 MANUAL 留痕）。

### 2.2 #128（feature）模型品牌化 @lobehub/icons

| 验收锚 | 亲读证据 | 判定 |
|---|---|---|
| devDependency 亲证 | package.json diff：**devDependencies 增 `"@lobehub/icons-static-svg": "1.107.0"`（精确版本）**，dependencies 零变动；package-lock `+8` 行（root 块 +1 / node_modules 块 +7，`"dev": true`）逐行亲读 | ✓ dev-only 非运行时 |
| 生成产物入库 + 亲数 | `webview/main/providerIcons.ts`（165 行）头标「生成文件勿手改」；**亲数 37 provider 键 / 25 去重 glyph 常量**（python 解析亲证、零重复键）——37 键与 Issue #128 选型映射表**逐项对上**（±cn/individual/token-plan/vertex/codex/ams/sgp 变体族收敛、huggingface 双列注记同值）；未收录面（ant-ling/radius/typesafe/baseten/opencode ±go）零注册 ✓ | ✓ 37/25 同宣称 |
| **产物可复现性（供应链核证）** | `node test/tooling/gen-provider-icons.mjs` 亲跑 → 输出 `37 providers / 25 distinct glyphs`，**sha256 与入库产物逐字节一致**（`ca317957db39…` 变更前后同值，备份→跑→还原全链亲证）——生成器对 25 枚源 SVG 逐枚 mono 契约校验（viewBox 0 0 24 24 / fill=currentColor / 无 defs-gradient / d 非空）fail-fast，重生成成功即 25/25 契约在案 | ✓ 真·@lobehub 派生非手绘 |
| 视图层 | `providerIconView.ts`（50 行手写模块，R-65 线下迁出）：`providerIconNode()` 命中 → 24 视框 `fill=currentColor` 多 path（fillOpacity 分层保留如 azure 0.5/0.75）；未命中 → `svgIcon(PROVIDER_FALLBACK_ICON_D)` 16 视框 stroke 芯片兜底（自绘唯一合法位——人类定向原文在案）；`providerFromModelRef()` ref 串前段提取（无分隔符整串走兜底）——**协议零改动展示侧派生** | ✓ |
| 底部钮接线 | main.ts:110-114 icon 槽位 `insertBefore(modelIconEl, modelNameEl)`（#model-selector-name 之前）+ `:916-918` refreshHeader `providerIconNode(providerFromModelRef(model))` 联动刷新（槽位恒在零布局跳变） | ✓ |
| 菜单行接线 | `:2555-2561` `.model-item-main` 首子 providerIcon（数据同源 `ModelSummary.provider` 零协议改动） | ✓ |
| CSS | styles.css:1141-1148 `.model-selector-icon` / 1337-1347 `.model-item-icon`（inline-flex + flex-shrink:0 + align-self:center——零色值 token 纪律保持） | ✓ |
| **运行时零依赖零 CDN** | bundle 亲证：`grep -c lobehub media/main.js` = **0**（零 require/import）；`PROVIDER_ICONS` 注册表数据随 esbuild webview 链（esbuild.mjs `webview/main.ts → media/main.js` iife bundle）**实际入包**（azure 首条 d 串 + PROVIDER_FALLBACK_ICON_D 亲检命中）；media/main.js 内 23 个 https URL 全为 highlight.js/marked 既有库常量（与基线 bundle 逐值比对同源，零图标外链）；实现体零 `<img>`/零 fetch——CSP `img-src …https:` 允许面（chatPanel.ts:656）未使用，外链断链面排除 ✓ | ✓ 离线纪律 |
| 门禁对账 | ui-versions `PINNED_DEV_DEPENDENCIES` 增 `"@lobehub/icons-static-svg": "1.107.0"`（**版本锁定净收紧**）；pkg-structure `EXEMPT_NO_IMPORT` + ui-versions `UNUSED_DEP_EXEMPTIONS` 同步登记（豁免事由 = 生成脚本文件面读取非 import 消费，两 gate 同清单对账）——豁免正当性由「产物可复现」亲证背书（该依赖确为注册表唯一源料） | ✓ 两 gate 同步 |
| 测试断言面 | provider-brand-icons 10 例亲读全对上：① 注册表抽样（anthropic/openai/deepseek/qwen 族 + 变体族同 glyph + 未收录零注册 + mono 契约 1~4 path）② 底部钮（名称段之前 + 24 视框 + d 序列与注册表一致 + aria-hidden + 兜底/空 model/无分隔符三回退）③ 品牌保真（异 provider 异 glyph Set size=4 / 同族同 glyph）④ 菜单行（.model-item-main 首子 + 命中/兜底双路径 + name/desc 零回退） | ✓ 10/10 |
| **name 优先展示（验收 1 前半）** | **未随本批落地**：refreshHeader `:919` `modelNameEl.textContent = model || "(未设置模型)"`（ref 全串）；任务单 §1.2 范围边界 + §5 移交 1 留痕（model_info 协议扩容 `name?`/`provider?` + 状态栏同步面 = src/ 协议域，批 J 纪律「禁改协议域」明示排除，留协议批）；测试文件头同注记在案。菜单行 desc 次行既有 `model.name` 展示面保持（:2610） | ⚠ **文档化移交**（非静默缺失，见 §7） |

**判定：#128 图标面（验收 2/3 域内）PASS**；验收 1 前半（name 优先）+ 状态栏同步（方案 4）= 任务单文档化移交协议批（src/ 禁改域纪律使然——与总调度交付口径一致，src/ 零 diff 亲证 §2.4）。

### 2.3 #129（feature）工具聚合 v3：thinking 不再断段折入组卡

| 验收锚 | 亲读证据 | 判定 |
|---|---|---|
| **判据升级（v3 主体）** | `render/messages.ts:1004-1025` finalize pass：段 = 连续 `{可聚 toolcall, thinking}` 块极大序列——toolcall 入段判据原样（`instanceof ToolCardView && status==="success" && !expandedToolCallIds.has(id)`）；**thinking 分支净新增**（`run.push({kind:"thinking"})` 不断段）；`flushRun()` 仅在**非可聚块**触发（注释明示：text/错误中止/展开过——其余断段条件零改动，diff 亲读逐行核对 `-flushRun() // 非可聚块（text/thinking/错误中止/展开过）` → `+flushRun() // 非可聚块（text/错误中止/展开过）`，**thinking 唯一从断段清单移出的成员**） | ✓ 仅 thinking 断段规则修订 |
| 阈值语义（thinking 不计数） | `flushRun` `toolCount = run.filter(kind==="toolcall")` ≥ `TOOL_GROUP_MIN_RUN`（=2 字面常量 :133 原样）才聚；< 2 整段原样平铺（含 thinking——「thinking + tool1 零聚合」） | ✓ 阈值 2 保持 |
| 组头「思考 × N」chip | `:1082-1084` `thinkingCount = members.length - toolMembers.length`；`if (thinkingCount > 0)` 才 append `思考 × ${thinkingCount}`（与 #110 分布 chips 同构同类零新 CSS；N=0 零渲染） | ✓ |
| 末成员摘要 | `:1087` 恒取 `toolMembers[toolMembers.length-1]`（thinking 尾随不充当摘要源——「最后跑到哪」语义） | ✓ |
| 总耗时/图标集合 | `:1088-1089` frozenMs 仅 toolMembers 求和（thinking 无计时面）；icons 仅工具成员（distinctNames 来自 toolMembers） | ✓ |
| 展开组体原始块序 | `:1098-1099` `for (const member of members) body.appendChild(member.view.root)`——tool 卡 + thinking 按原始块序平铺；thinking 既有折叠 details 形态零改动（ThinkingBlockView :377-397 零 diff） | ✓ |
| 流式热路径零改动 | finalize-only 聚合；thinkingDelta/toolcallStart 等流式面零 diff（diff hunk 仅 :14/:119/:159/:970-1100 域） | ✓ 零分组红线 |
| #D-04 路由 | `:982-989` blocks 表回填原样（含组内成员卡——diff 未触及该段） | ✓ |
| 测试断言面 | toolcards-aggregation-v3 14 例亲读全对上：① 跨 thinking 聚卡（单卡/展开原始块序/首尾折入/多 thinking ×3）② 保持面（阈值字面量 1/2 边界锚——P-18 口径不 import 常量；text/错误/中止/展开断段）③ chip（N=0 零渲染 + 末 toolcall 摘要 + 耗时/图标面）④ #D-04 + 流式零分组 | ✓ 14/14 |
| 重锚面（Issue 验收 5 授权反转） | v2 ③「thinking 块断段」断言**反转为跨聚**（新断言更强：4 toolcall 入组 + `bash × 4` + `思考 × 1` chips 双断言）；`.message-body > .blk-thinking` 直出断言改组内路径；messages-toolcards 仅注释随批更新（**grep 非注释 diff 行 = 0 亲证**——零断言触碰）；头注释判据口径同步 | ✓ 授权内反转非放宽 |

**判定：#129 实现本体 PASS**（验收 1~5 自动锚全对上）。

### 2.4 协议纪律（批 J 授权域）

- `git diff 1c6555b^..1c6555b --stat -- src/` → **零输出亲证（src/ 协议/桥接/宿主域零触碰）**；20 变更文件 = docs/tasks/TASK-073、package.json/lock（§1.2 依赖授权面）、webview/{main.ts, main/providerIconView.ts(新), main/providerIcons.ts(新), render/messages.ts, styles/styles.css}、test/ 11 件（3 新 + 8 重锚）、全部在批 J 授权域内 ✓。
- 计数小勘误（如实留痕）：commit 报文称「重锚 7 文件」，实测重锚非新增测试文件 = **8 件**（7 unit + 1 integration ui-golden-dom）——自述计数差 1，无实质影响。

---

## 3. 变异自证（C 阶段——/tmp 备份→变异→定向跑→还原，逐轮 sha256 断言核证）

| 轮 | 变异（自设注入点） | 定向跑实测 | 还原核证 |
|---|---|---|---|
| R1（#127） | `beginNewSessionFeedback` 显形失效（`hidden = false` → `true`） | new-session-pending-slot **3 红**/5（②显形 ③成功复位 ④路由镜像）+ error-dual-channel **1 红**/8（#46/#127 复位例）——4 红齐中 | sha256 复原一致（`9dcab330…`）→ 13/13 复绿 |
| R2（#128·删除） | **品牌注册表删除**（PROVIDER_ICONS 摘除 anthropic/deepseek/openai±codex 四键） | provider-brand-icons **4 红**/10（① 抽样未注册 ② 命中 24 视框 ③ 异 provider 异 glyph Set<4 ④ 菜单行命中） | sha256 复原一致（`ca317957…`）→ 10/10 复绿 |
| R3（#129） | **v2 thinking 断段回潮**（thinking 分支改 flushRun + 直出） | toolcards-aggregation-v3 **9 红**/14（① 全组 4 + ② text/错误/中止 3 + ③ 耗时/图标 1 + ④ #D-04 1）+ v2 **1 红**/19（#129 重锚反转面）——10 红齐中 | sha256 复原一致（`4e5a3bd4…`）→ 33/33 复绿 |
| R4（#128·回退） | `providerIconNode` 查表旁路（恒走兜底——注册表回退变体） | provider-brand-icons **3 红**/10（② 命中路径 ③ 保真 ④ 菜单行品牌 glyph） | sha256 复原一致（`9c82e532…`）→ 10/10 复绿 |

- **4 轮全红**（≥3 达成；#127×1 + #128×2 含删除与回退双变体 + #129×1），红点全部落在该 Issue 专项断言面——锄有效亲证。
- 观察注记（非缺陷）：R1 下 #127 ③ 失败路径复位例不独立红（显形前置条件被破坏后复位断言空真）——该变异由同套件 ②③-1④ 三处显形断言捕获，套件级红覆盖成立；R3 下 v3 ② 阈值例不红（「thinking+tool1 平铺」与 v2 回潮可观察行为重合）——由 ①/④ 等 10 处捕获。
- /tmp 备份用后即清（4 .bak 全删亲证）；终态 `git status --porcelain` 零行 + 四被变异文件 sha256 与交付态逐值一致。

---

## 4. 对抗回归（D 阶段——定向复跑 + 重锚文件 diff 亲读）

### 4.1 定向复跑（简报 8 项一次亲跑）

`new-session-pending-slot / provider-brand-icons / toolcards-aggregation-v3 / error-dual-channel / toolcards-aggregation-v2 / messages-toolcards / ui-golden-dom(integration) / webview-split-guard`

**实测：8 文件 / 102 用例全绿，0 FAIL**（另补 toolcards-batchC 33/33 对照绿——#129 断段面未波及其断言）。

### 4.2 重锚文件 diff 亲读——判「精确重锚非放宽」

| 文件 | diff 亲读结论 |
|---|---|
| error-dual-channel | #46/#127 例：`getElementById → null` 改 **hidden 态断言** + 净新增显形断言（`pending.hidden === false`）——恒驻槽位语义等价迁移 + 收紧 ✓ |
| ui-golden-dom（integration） | 三断言同型改写（成功/失败/即时反馈），消息区权威清空/错误卡/不空屏既有断言原样 ✓ |
| messages-toolcards | **仅注释更新**（grep 非注释 diff 行 = 0 亲证）——判据口径注释随 v3 同步，零断言触碰 ✓ |
| toolcards-aggregation-v2 | ③ thinking 断言**反转**（Issue #129 验收 5 明示授权）；反转后断言更强（4 成员入组 + 分布 chip + 思考 chip 双断言）；错误/中止/展开断段断言原样 ✓ |
| webview-batchA-behavior | #input-col 子女序增 `new-session-pending` 首子（7 元素全序断言——更长锚面收紧）✓ |
| webview-split-guard | pin 2967 → **2992** / 守恒式 3872 → **3897**——`wc -l` 实测 2992/625/280 和 = 3897 逐值吻合；**阈值锄 `<3000` 原样**（2992 仍在线下，距阈 8 行）；+25 归因注记在测试内 ✓ |
| ui-versions | `PINNED_DEV_DEPENDENCIES` 净增 @lobehub 1.107.0 精确锁定（**收紧**）；豁免清单同步登记带事由 ✓ |
| pkg-structure | `EXEMPT_NO_IMPORT` 净增同条目（与 ui-versions 同清单对账）；事由经「产物可复现」亲证背书 ✓ |

**判定：8 文件重锚全部为「精确重锚」——断言判据零删减，反转/改写均在 Issue 正文授权域内（#129 验收 5 / #127 重锚授权），split-guard pin 与实测逐值吻合。**

---

## 5. P-08 + 供应链（新 devDependency 面）

| 项 | 实测 |
|---|---|
| registry 最新版 | `npm view @earendil-works/pi-coding-agent version` → **1.11.0**（亲跑） |
| 在册 lock | **1.8.0**（node_modules 锁定亲证）——落差 3 minor 维持既有黄线口径（上轮同值），本批未触 pi 依赖面，非本批引入 |
| @lobehub 依赖树 | `npm ls @lobehub/icons-static-svg` → 单层独苗 **零 dependencies / 零 peerDependencies**（package.json 亲读）、MIT；node_modules/icons 实数 1001 枚（Issue「1001 枚」宣称同值）——叶节点零传递依赖面 |
| audit | `npm audit` / `--omit=dev` / `--json`（metadata.total=0）三口径 **0 advisories**——含 @lobehub 全树零命中 |
| 供应链判定 | 新 devDependency 面干净：叶节点 + MIT + 版本精确锁定（PINNED_DEV_DEPENDENCIES 入册）+ 仅维护期文件面消费 + 运行时 bundle 零该包（§2.2 零 lobehub 亲证） |

---

## 6. NFR 留痕（jsdom 不可见面列 MANUAL）

| NFR 项 | 留痕口径 |
|---|---|
| #127 验收 2 真机观感（视口在底零滚动动作/显形向上生长输入框零顶动） | **MANUAL**（真机批）——jsdom 无布局引擎（#D-10 口径）；自动兜底 = 槽位静态机制锚（首子 + hidden 切换 + 流内 append 退役 + sticky 底锚 CSS 亲读）+ R1 变异 4 红锄 |
| #128 真机主题适配（mono currentColor 明暗变色实渲）+ 品牌辨识观感 | **MANUAL**——自动兜底 = fill=currentColor 属性锚 + d 序列与 @lobehub 源逐字节复现（§2.2 可复现亲证）+ R2/R4 变异 7 红锄 |
| #129 展开组卡 thinking 折叠交互观感（details 原生 disclosure） | **MANUAL**——自动兜底 = 原始块序断言 + thinking-details 折叠态断言 + R3 变异 10 红锄 |

---

## 7. 纪律自证 + 总结论

**纪律自证**：
- 主仓 `/data/workspace/Sdysyhj` 全程零写入（clone 只读来源；执行/变异全在 `/tmp/sdysyhj-verify-r25/repo` 克隆内）；4 轮变异逐轮 sha256 断言还原 + 终态四文件哈希与交付态逐值一致 + `git status --porcelain` 0 行；基线算术 worktree 用后即移除。
- 平台写操作零次（三票 Issue = 无 token 公共只读 GET 落盘；无任何 POST/PATCH/评论/打标）。
- 研发自述零采信：门禁/基线算术/三 Issue 锚点/变异 4 轮/重锚 8 文件/P-08/供应链全为实测记录；TASK-073 与 commit 报文仅作对照——其关键宣称（门禁值 1016/48/tsc 0、+29 例三新文件、37/25 注册表、锚点行号、变异指纹）均独立复核成立；自述小勘误如实留痕（§2.4 计数 7 vs 8）。
- 唯一正式产物 = 本报告 + 三票 Issue GET 落盘 JSON（/tmp 证据附件）。

**总结论：PASS**

三 Issue 实现本体逐条对上：#127 sticky 槽位迁移（首子恒驻 + hidden 切换 + role=status + 三路复位零改动 + 流内 append 退役）；#128 品牌图标面（devDependency 精确锁定 + 37/25 注册表**逐字节可复现自 @lobehub 源** + 运行时 bundle 零 lobehub 零 CDN + 底部钮/菜单行双挂载）；#129 聚合 v3（diff 亲读证实**仅 thinking 断段规则修订、其余断段零触碰** + 思考 chip N=0 零渲染 + 末 toolcall 摘要/耗时/图标工具面专属性 + 流式零分组红线保持）。协议纪律亲证（src/ 零 diff、20 文件全在授权域）；门禁同宣称值（tsc 0 / build 绿 / 74 文件 1016 / 8 文件 48 / 裸跑 82/1064 自洽 / audit 0×2 / 基线 71+3/987+29 算术吻合）；变异 4/4 轮全红（含 #128 注册表删除+回退双变体）；对抗回归 8 文件 102 例全绿 + 重锚 8 文件亲读判「精确重锚非放宽」（split-guard pin 逐值吻合）；P-08 黄线维持非本批引入、@lobehub 供应链零 advisory。

**开放面（非阻塞，如实移交）**：
1. **#128 Issue 验收 1 前半（name 优先展示）+ 方案 4（状态栏同步）未随本批落地**——任务单 §5.1 文档化移交协议批（src/ 禁改域纪律），需后续协议批闭环 model_info `name?`/`provider?` 扩容后回补「底部钮 name 优先 / title ref 兜底」断言；本批为**部分交付**（图标面完整、名称面移交），移交留痕在任务单+测试文件头双在案，无静默缺失。
2. §6 三项真机/观感 MANUAL（自动兜底锄均已变异亲证有效）。
3. 化妆级勘误（无行为影响）：commit 报文「重锚 7 文件」实测 8 件；toolcards-batchC 头注释第 13 行仍存「thinking 断段」陈旧表述（指向 v2 锚文件——该文件断言已反转，注释面残留）；#127 ③ 失败路径例显形前置不自足（由同套件三处显形断言兜底）；生成器 mono 契约 path 上界 4 仅测试侧断言（生成器 fail-fast 面 ≥1，现役 glyph 全 1~3 path 无违例）。
