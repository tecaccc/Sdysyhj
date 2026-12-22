# 独立核验报告 ｜ 批次 F：#102 会话操作韧性（交付 dfee4c0，TASK-059）

## 1. 证据头（环境与取证链自证）

| 项 | 值 |
|---|---|
| 核验角色 | 独立核验 Agent（fresh context，不采信研发自述——全部命令亲跑、全部锚点亲读） |
| 主仓 | `/data/workspace/Sdysyhj`（只读，全程零触碰） |
| 执行区 | `/tmp/sdysyhj-verify-r16/repo`（`git clone --no-hardlinks` → `git checkout ready-for-verify-r16`） |
| 交付 / 基线 | 交付 `dfee4c0`（HEAD 亲证 `git log --oneline -1` = `dfee4c0 fix(bridge): #102…`）；基线 `dfee4c0^` = `71f11fe`（`git log --format="%H %P" -1` 亲证父子关系） |
| 工作树 | `git status --porcelain` = 0 行（克隆后、每轮变异还原后、终态三处亲证） |
| 依赖 | `npm ci --prefer-offline --no-audit --no-fund` 一次成功（esbuild/protobufjs allow-scripts 警告不阻断；tsc/vitest 可用亲证） |
| 规格源 | Issue #102 正文经**无 token 公共只读 GET** 亲取（`api.github.com/repos/tecaccc/Sdysyhj/issues/102`，title `[BUG] new_session RPC 30s 超时：pi wedged 态零韧性…`，state open，label `type:bug`——零平台写操作） |
| 参考档 | TASK-059（研发裁决注记，只读参考：§0 双 supervisor 裁决选项 A / §5 pi 侧根因留档）——其 P-10 留档 sha256（`1f5a900f…`/`760c0740…`/`af82e773…`）与本克隆基线哈希**逐一吻合**（旁证一致性，判据仍以我方亲跑为准） |
| 唯一正式产物 | 本文件（`/tmp/sdysyhj-verify-r16/report-batchF.md`）；变异备份用后即清（mut-backup 目录已删，/tmp 零残留亲证） |

## 2. 门禁亲复跑（宣称 vs 实测）

| 门禁 | 宣称 | 实测（亲跑） | 判 |
|---|---|---|---|
| typecheck | 0 错误 | `npm run typecheck`（tsc --noEmit）exit 0 零输出 | ✅ |
| build | 双 bundle | `npm run build` exit 0：dist/extension.js 128,514B + media/main.js 703,425B + main.css 49,154B（esbuild 16ms/62ms） | ✅ |
| unit | 62 文件 / 854 例 | `npm run verify:unit`：**62 passed (62) / 854 passed (854)**，22.10s 零失败零跳过 | ✅ 精确同值 |
| integration | 48 例 | `npm run verify:integration`：**8 passed (8) / 48 passed (48)**，5.16s | ✅ 精确同值 |
| 裸跑 | — | `npx vitest run`：**70 passed (70) / 902 passed (902)**（62+8 / 854+48 自洽） | ✅ 全绿 |
| audit 双口径 | 0 | `npm audit`：found 0 vulnerabilities；`npm audit --omit=dev`：0；`--json` 汇总 info/low/mod/high/crit 全 0 | ✅ |

新测试文件定向：`session-op-resilience.test.ts` 单跑 **17/17 绿**（源 `it(` 计数 17，与 TASK-059 宣称 17 例一致）。

## 3. 逐要素独立取证（对照 Issue #102 四要素，全部亲读亲跑）

### ① 硬超时无配置 → 可配置面（亲读 + 测试亲跑）

- **独立选项面**：`rpcClient.ts:50` `sessionOpTimeoutMs?: number`；消费点 `sessionOpTimeout()`（:226–228）= `options.sessionOpTimeoutMs ?? SESSION_OP_TIMEOUT_MS`；`SESSION_OP_TIMEOUT_MS = 90_000`（:57）。`newSession`（:233）/`switchSession`（:240）调用点已改走该档。
- **?? 链裁决①亲证**：request() `effectiveTimeout = this.options.requestTimeoutMs ?? timeoutMs ?? 30_000`（:327 原样在位）；**`requestTimeoutMs` 生产从未接线**（grep src/ 除 rpcClient.ts 自身定义外零命中）；`extension.ts:75` 只接 `sessionOpTimeoutMs: getConfig().rpcSessionOpTimeoutMs`。→ 全局档未被拖平。
- **普通命令原档亲证**：abort 10_000（:223）/ get_state 15_000（:246）/ prompt 60_000（:202）/ steer 30_000（:209）/ follow_up 30_000（:216）/ get_messages 30_000（:251）——全部在位零改动。
- **VS Code 配置项**：package.json contributes `sdysyhj.rpcSessionOpTimeoutMs`（type number / **default 90000** / **minimum 1000** / order 8，亲读 live 文件）；`config.ts`：SdysyhjConfig 字段 + DEFAULT 90_000 + `SESSION_OP_TIMEOUT_MIN = 1_000` 下限钳制 + 非法/非正回退默认（亲读亲跑，④组测试 4/4 绿，覆盖 120_000/50→1_000/1_500.6→1_501/字符串/负/0/NaN/Infinity）。
- 测试锁定：档位字面锚用例（90s 独立档 + get_state 15s/steer 30s 原档）+ `sessionOpTimeoutMs` 覆盖档 + `requestTimeoutMs` 全局档语义保持（?? 链不动）3 例绿。

**判：要素①修复属实。** 90s 默认档 + `sdysyhj.rpcSessionOpTimeoutMs` 逃生口完整，requestTimeoutMs 拖平面风险已由独立字段规避。

### ② 超时无诊断 → 探针分类（亲读 + 亲跑）

- `RpcTimeoutError`（rpcClient.ts:92，携带 command/timeoutMs；**超时文案逐字不变** `RPC 命令超时（<type>，<N>ms）`）→ piBridge instanceof 判别「超时类」。
- `classifySessionOpTimeout`（piBridge.ts:757 起）：非 RpcTimeoutError 原样上抛（Issue #46 失败复位零侵入）；探针通 → `SessionOpTimeoutError`「会话重建超时——pi 仍在处理，请稍候重试」+ warn 留痕，**不杀进程**；探针超时/快速失败 → wedged（「无法证明存活即 wedged」二值分类，§5 偏差 2 留档在案）。
- `probeRpcAlive`（piBridge.ts:814 起）：`client.getState()` vs 短窗 race，`SESSION_OP_PROBE_MS = 5_000` 默认（:138），`PiBridgeOptions.sessionOpProbeTimeoutMs` 可注入（:172）；**双臂挂接回调无未处理拒绝**（`then(() => true, () => false)` 亲读）；client 未运行同归 false。
- 亲跑：探针通→不杀、探针超时→wedged、快速失败同归 wedged、switchSession 同分类面（op 参数化）、非超时原样上抛 5 例全绿；M2 变异（分类反转）5 红亲证敏感性。

**判：要素②修复属实。** 超时后先探针后裁决，慢拆除/wedged 双态可区分。

### ③ 无恢复路径 → wedged 重启链（亲读 + diff 亲证 + 亲跑）

- `restartPiProcess`（piBridge.ts:435–441）：detach → client=null → spawnClient → refreshState → refreshHistory，与 handleCrash 原内联体 **5 行逐一相同**（diff 亲证：唯一差异为调用提取 + 注释）；崩溃路径其余面（crashStreak :398–400 / error emit / setRunState）零变化。
- wedged 路径：先 `client.stop()` 有序停旧子进程（挂起态防僵尸/泄漏，:775–782，处置失败不阻断重启）；`crashStreak += 1` 后 `> 1` 预算耗尽（:770–771）——与崩溃面**共用同一预算**，`agent_settled` 清零语义不变（:1052）；重启后 get_state 校验 + 「请重试」；重启失败归 error 态带指引。
- 亲跑：wedged 强制重启（新 client spawn + 旧 client stopped + get_state 校验 + idle）、「自动重启一次」预算对齐（二次 wedged 无二次重启 + 耗尽文案 + 不停当前 client）、崩溃路径零变化（旧 client **不** stop——与 wedged 停止面差异锚）全部绿；M6 变异（移除 wedged 先停面）1 红亲证。

**判：要素③修复属实。** 活着但无响应态现有恢复路径（复用既有重启机制 + 单预算单语义防重启循环）。

### ④ 文案无指引 → hint 链（亲读 + 亲跑 + 协议零改动亲证）

- `SessionOpTimeoutError`（piBridge.ts:145 起）携带 hint 字段；三个分类结论（探针通/wedged 已重启/预算耗尽）+ 重启失败支路**均携带行动指引**（亲读 :763–800）。
- `hostActions.ts:71–77` `errorHint()` 结构化提取：PiRuntimeError + 任意携带 string hint 的 Error；guard（:85）透传 `{ kind:"error", message, hint }`。
- **协议零改动亲证**：`git diff dfee4c0^ dfee4c0 -- src/panel/messages.ts` = **0 行**（error 的 message/hint 双字段为既有 :143）；`webview/main.ts` 不在 commit 触面（error-hint 渲染 :583–598 + 消费 :3255 均为既有面，hint 卡端到端链成立）。
- 亲跑：SessionOpTimeoutError.hint → error 卡双字段、PiRuntimeError 既有透传回归、无 hint 错误不携带 hint 字段（零杜撰）3 例绿；M3 变异（hint 提取回退）1 红亲证。

**判：要素④修复属实。** 超时类错误卡有结构化行动指引，且零协议/webview 改动（最小面纪律维持）。

### 门禁裁决落地（总调度选项 A——亲读亲判）

- `ADVANCED_HOST_ONLY_KEYS: string[] = ["rpcSessionOpTimeoutMs"]`（host-settings.test.ts:141，具名常量 + #102/TASK-059 裁决注释在位）；收紧断言（:340）`declared == [...KEY_ORDER, ...ADVANCED_HOST_ONLY_KEYS].sort()`——**精确相等非放宽**（任何新键必进 KEY_ORDER 或显式改豁免常量，二选一零静默通道）；另加反向断言 `chatPanelSrc` **不**含 `"rpcSessionOpTimeoutMs"`（内置设置屏不加第 8 行，webview UI 域禁改纪律维持）。
- ui-isolation 冻结基线 **7→8 键**（:67–80）+ #58 B-⑨ pinnedModels 合法新增**同款先例注释**在位 + #102 归因。webview-settings-screen 仅 describe/it 标题改「UI 行面 7 键」+ 注记，断言体零改动。
- **政策语义判读**：豁免 = 显式具名可 grep（非暗门）；豁免键走 VS Code 原生设置编辑器完整可见可编辑；零静默通道维持。M5 变异（豁免回退旧 7 键硬编码形态）host-settings 1 红亲证门禁敏感性。

### P-18 判据抽查（亲证）

全测试树 grep：`SESSION_OP_TIMEOUT_MS` / `SESSION_OP_PROBE_MS` **零 import**（仅 session-op-resilience.test.ts:21 注释提及）；档位判据全部为测试侧字面量 `90_000` / `"90000ms"` / `"15000ms"` / `"30000ms"` / `80` / `40` / `1_000` / `1_501` / `120_000`（亲读 17 例源码逐例核对；`DEFAULT_CONFIG.rpcSessionOpTimeoutMs === 90_000` 亦为字面断言）。**判据/驱动分离合规。**

## 4. 变异自证（/tmp 备份→改→定向跑→还原，逐轮 sha256 核证，当轮还原完毕再进下一变异）

基线哈希（克隆内亲取）：rpcClient.ts `1f5a900f…56ac` / piBridge.ts `760c0740…e910` / hostActions.ts `af82e773…b728` / host-settings.test.ts `347d76da…f079`。

| 轮 | 方向 | 变异点 | 定向跑结果 | 还原核证 |
|---|---|---|---|---|
| M1 | 研发四向①复现（下调） | rpcClient `SESSION_OP_TIMEOUT_MS` 90_000→30_000 | **1 红**（档位字面锚）/16 绿 | sha256 == 基线 ✅ tree clean ✅ |
| M2 | 研发四向②复现（分类反转） | piBridge `if (alive)`→`if (!alive)` | **5 红**（探针通/wedged/预算/快速失败/switch 分类） | sha256 == 基线 ✅ |
| M3 | 研发四向③复现（hint 回退） | hostActions errorHint 回退 PiRuntimeError-only | **1 红**（SessionOpTimeoutError.hint 双字段用例） | sha256 == 基线 ✅ |
| M4 | 研发四向④复现（上调，P-18 双向） | `SESSION_OP_TIMEOUT_MS` 90_000→120_000 | **6 红**（3 档位用例直红 + 3 wedged 面连坐——首例 fake timers 超时中止后未还原连坐，与研发留档「泄漏连坐面」机制一致） | sha256 == 基线 ✅ 还原后 17/17 复绿 |
| M5 | **自创**（简报建议向） | host-settings 豁免面回退旧 7 键硬编码形态（模拟豁免未落地） | **1 红**（declared 8 键 ≠ KEY_ORDER 7——旧门禁必拦合法新键，反证重锚必要且豁免面承重） | sha256 == 基线 ✅ |
| M6 | **自创**（生产侧） | piBridge wedged 路径移除「先 stop 旧子进程」防僵尸面 | **1 红**（`fake.stopped === true` 断言捕获） | sha256 == 基线 ✅ |

研发宣称四轮红计数 **1/5/1/6** —— 本核验逐一复现**全部同值**（M1=1、M2=5、M3=1、M4=6）；自创 2 轮（M5/M6）均按预期红捕获。六轮全部红于变异、还原后复绿；备份目录用后即清（零残留）。

## 5. 对抗回归（定向复跑全绿）

| 面 | 命令/文件 | 结果 |
|---|---|---|
| 相关面 11 文件 | session-op-resilience / host-settings / ui-isolation / webview-settings-screen / piBridge / rpcClient / config / host-shell-batchC / host-settings-controls / protocol / messages | **11 passed / 189 passed** ✅ |
| 集成桥面 | test/integration/pi-bridge + rpc-client + pi-real-smoke | **3 passed / 20 passed** ✅ |
| 变异还原终态 | `npx vitest run`（裸跑全量） | **70 passed / 902 passed** ✅（变异零残留亲证） |
| 重锚 diff 亲读判读 | host-settings / ui-isolation / webview-settings-screen 三处 diff | **精确重锚非放宽**：精确相等语义保持（7→7∪具名豁免 / 冻结基线 7→8）+ 新增反向断言（chatPanel 不含豁免键）——无 superset/contains 式放宽 ✅ |

## 6. P-08（依赖面 + 真实 pi 冒烟）

| 项 | 实测 |
|---|---|
| 在册版本 | package.json:190 / package-lock / node_modules 三处一致 = **1.8.0**（锁定版亲证） |
| registry | `npm view @earendil-works/pi-coding-agent version` = **1.11.0**（发布 2026-12-21T22:22Z，时间线末位亲取 1.9/1.9.1/1.10/1.11）——**无新跳变**（1.11.0 后零新版本） |
| audit | 双口径 0 / 0（§2 门禁表） |
| **真实 pi 冒烟** | 克隆内 spawn 锁定版 pi（`node <pkg>/dist/bundle/cli.js --mode rpc`）实发：`get_state` OK（595ms 含启动）→ **`new_session` OK `cancelled:false`（56ms）** → `get_state` OK（总计 651ms）——健康路径成功、**90s 档不触发**、零回归；SMOKE-PASS exit 0 ✅ |

## 7. 纪律自证 + 总结论

**纪律自证**：① 全部命令亲跑（门禁 6 项 + 变异 6 轮 + 对抗 3 组 + 冒烟），全部锚点亲读（Issue 正文亲取、12 文件 diff 亲读、源码 file:line 亲证）——研发自述仅作对照，无一处以自述代证；② 主仓零触碰（只读克隆）；③ 变异全程 /tmp 内、逐轮备份→改→跑→还原、sha256 逐一核证（基线值与研发留档哈希吻合为旁证非依据）、当轮还原完毕再进下一轮、备份零残留；④ 零平台写操作（Issue 为无 token 公共 GET；无 Issue/台账/评论任何写）；⑤ 唯一正式产物 = 本报告。

**留痕（MANUAL/真机批）**：NFR「wedged 实机复现观感」（30s 卡顿→错误卡→恢复）无法在克隆内以真实 pi 诱出（pi 侧根因为上游网络挂起/teardown 内部挂起，人为注入 pi 内部属扩权面）——分类与恢复逻辑已由 fake 注入单测全路径覆盖（探针通/wedged/预算耗尽/重启失败），实机观感列 **MANUAL 待真机批**，不构成本批阻断项。

**遗留观察（非阻断）**：M4 暴露的「首例 fake timers 超时中止后连坐同文件后续用例」为测试基建面既有特性（vitest 超时中止不执行 finally），研发已如实留档且还原后全绿——不影响交付正确性，供后续测试基建改进参考。

## 总结论：**PASS** ✅

- 四要素全部独立取证属实（可配置面/探针分类/wedged 恢复链/hint 指引），修复方向与 Issue #102 规格逐条对齐；
- 门禁亲复跑全绿且计数精确同值（unit 62/854、integration 8/48、裸跑 70/902、audit 双口径 0）；
- 变异 6 轮（研发四向 1/5/1/6 逐一复现同值 + 自创 2 轮）全部红捕获、还原 sha256 核证零残留；
- 对抗回归相关面全绿；重锚判读为「精确重锚非放宽」；P-18 判据/驱动分离合规；门禁裁决（选项 A）落地完整；
- P-08 无新跳变 + 真实 pi 冒烟通过（健康路径 56ms，90s 档不触发）。

**关键计数**：门禁 6/6 绿（含裸跑）｜逐要素 4/4 属实 + 裁决落地 3 处亲证｜变异 6 轮（4 复现同值 + 2 自创红）｜对抗回归 189+20+902 全绿｜发现 0 项不符。
