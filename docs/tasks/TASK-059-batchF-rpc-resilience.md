# TASK-059 ｜ 批次 F：#102 会话重建 RPC 韧性（超时档位 + 探针分类 + wedged 自动重启）

> 来源：总调度批次 F 指令（fresh context）；Issue #102 正文为完整规格（总调度排查取证在案：健康 pi 实测 new_session 0.1s；缺陷 = 用户实例 pi wedged/慢拆除态的零韧性）。
> 执行：研发 Agent（本会话）｜写权限：src/bridge/rpcClient.ts、src/bridge/piBridge.ts、src/extension.ts、package.json、test/、本任务单（grep TASK-059 零命中亲证后建——`grep -rn "TASK-059" -l . | grep -v node_modules` 空）。
> 预算：90 分钟｜无 git commit、禁平台写操作、禁改 webview UI 域与协议消息面。

## 0. 总调度裁决（2026-12-22，实现前呈报，已获批）

**冲突**：规格同时要求 ① package.json configuration contributes 新增 `sdysyhj.rpcSessionOpTimeoutMs` ② 禁改 webview UI 域；但既有门禁 `test/unit/host-settings.test.ts:328`「键清单与 package.json contributes 同源（7 键零漏——设置屏不静默缺行）」断言 contributes 键集与 webview 内置设置屏 7 键**精确相等**（Issue #59 零缺行政策编码化），`ui-isolation.test.ts:68` 冻结键基线同拦。

**裁决：采纳选项 A（门禁显式豁免面）**，条件全数落实：
1. 豁免键入**具名常量** `ADVANCED_HOST_ONLY_KEYS: string[]`（host-settings.test.ts:141，断言 :340），断言改 `declared == KEY_ORDER ∪ ADVANCED_HOST_ONLY_KEYS`——任何新增键必须进 KEY_ORDER 或显式豁免常量二选一，零静默通道；豁免具名化可审计、可 grep。
2. 豁免常量注释引用 #102/TASK-059 + 裁决依据（高级宿主档旋钮：VS Code 原生设置编辑器完整可见可编辑；本批 webview UI 域禁改纪律维持——设置屏不加第 8 行；后续 UI 化走新 Issue）。
3. `ui-isolation.test.ts:66` 冻结基线 7→8 键 + #58 B-⑨ pinnedModels 合法新增先例引用 + #102 归因注释。
4. **选项 B 否决理由**：加设置屏第 8 行须改 webview/main.ts SETTINGS_FIELDS + render + 分组——违反本批「禁改 webview UI 域」写域纪律，需另批扩权。**选项 C 否决理由**：不加 package.json contributes = 违反规格明文，用户零可调面（90s 档不可见不可调）。
5. 本节裁决留痕义务即本任务单（含 B/C 否决理由）；两处门禁改动带 #102 归因、零语义放宽（豁免=显式具名，非静默缺行）。

## 1. 逐项修复说明（规格 → 实现落点 file:line）

### 规格 1：超时档位与配置接线

| 项 | 落点 |
|---|---|
| 会话重建命令独立档默认 90s | `src/bridge/rpcClient.ts:57`（`export const SESSION_OP_TIMEOUT_MS = 90_000`）；调用点 per-command 参数直改：`rpcClient.ts:233`（newSession）/:240（switchSession），经 `sessionOpTimeout()`（:226–229，`options.sessionOpTimeoutMs ?? SESSION_OP_TIMEOUT_MS`）。普通命令档零改动（get_state 15s / steer 30s / prompt 60s / abort 10s 原档，字面锚断言锁定） |
| 超时异常类型化 | `rpcClient.ts:92`（`RpcTimeoutError extends Error`，携带 command/timeoutMs）——request() 超时 reject 换用（:332），**文案面逐字不变**（`RPC 命令超时（<type>，<N>ms）`），供 piBridge instanceof 判别「超时类」 |
| VS Code 配置项 | `package.json:172`（contributes `sdysyhj.rpcSessionOpTimeoutMs`，type number / default 90000 / minimum 1000 / order 8）；`src/util/config.ts:17/:26/:59-63`（readConfig 解析：非法/非正回退默认、下限 1s 钳制） |
| extension.ts 接线 | `src/extension.ts:75`（createClient → `new RpcClient({…, sessionOpTimeoutMs: getConfig().rpcSessionOpTimeoutMs})`——每次 spawn 重读，激活期与子进程自动重启时按最新设置生效） |

**裁决注记（requestTimeoutMs 接线缺口的最小面）**：亲读 options 传递链后发现 `rpcClient.ts` request() ?? 链 = `options.requestTimeoutMs ?? timeoutMs ?? 30_000`——`requestTimeoutMs` 为**全局覆盖档**（现仅测试使用，生产从未接线）；若按字面「补上 requestTimeoutMs 接线」全局设置，会把 abort 10s / get_state 15s 等全部 per-command 档拖平为 90s（普通命令档回归）。故走**独立 `sessionOpTimeoutMs` 选项字段**（真正的最小正确面），?? 链语义零改动（requestTimeoutMs 优先级保持——测试 B/`requestTimeoutMs 全局档语义保持` 锁定该现状防将来误改）。

### 规格 2：超时后二次探针分类

| 项 | 落点 |
|---|---|
| 分类入口 | `src/bridge/piBridge.ts:545`（newSession catch）/:581（switchSession catch）——仅包裹 `client.newSession()/switchSession()` 调用（其余 try 体错误源均已有自身错误处理面，非超时错误原样上抛=Issue #46 失败复位语义不变） |
| 探针 | `piBridge.ts:814`（`probeRpcAlive`：`client.getState()` vs 短超时窗 race，双臂已挂接结果回调无未处理拒绝；client 未运行/探针快速失败同归 false=wedged） |
| 探针阈值 | `piBridge.ts:138`（`SESSION_OP_PROBE_MS = 5_000` 默认）；`piBridge.ts:172`（PiBridgeOptions.sessionOpProbeTimeoutMs 可注入——测试确定性面） |
| 分类 + 文案 | `piBridge.ts:757`（`classifySessionOpTimeout`）：探针通 → 不杀进程 + `SessionOpTimeoutError`「会话重建超时——pi 仍在处理，请稍候重试」（piBridge.ts:765）；探针超时/失败 → wedged → 强制重启 + 「pi 无响应已自动重启，请重试{op}」（op 参数化：新建会话/切换会话） |
| 重启复用面 | `piBridge.ts:435`（`restartPiProcess`：detach → spawnClient → refreshState（get_state 校验）→ refreshHistory）——自 handleCrash 内联体提取（piBridge.ts:408 调用），崩溃路径行为零变化；wedged 路径调用前先 `client.stop()`（旧子进程挂起态防僵尸/泄漏，2s 兜底 SIGKILL），崩溃路径不停（已退出）——调用面差异锚由测试锁定 |
| 「自动重启一次」预算对齐 | wedged 与崩溃共用 `crashStreak` 预算（classifySessionOpTimeout 内先 +1 再判 >1 拒绝）：重启一次后再次 wedged 不再二次重启（预算耗尽文案 + 重载窗口指引）；`agent_settled` 清零语义不变（正常跑完一轮即恢复预算）——防重启循环，与既有崩溃面同语义 |

### 规格 3：错误文案升级（guard 消息面带行动指引）

| 项 | 落点 |
|---|---|
| hint 载体 | `piBridge.ts:145`（`SessionOpTimeoutError` 携带 `hint` 字段）——**零协议改动**：亲读 messages.ts error 成员结构（`{ kind: "error"; message: string; hint?: string }`，messages.ts:143），message/hint 双字段既有，全部三个分类结论均携带行动指引 |
| guard 透传 | `src/panel/hostActions.ts:71-77`（`errorHint` 结构化提取：PiRuntimeError + 任意携带 string hint 的 Error）→ :85 guard 消息面 `{ kind:"error", message, hint }`。「新建会话失败：会话重建超时——pi 仍在处理，请稍候重试」+ hint 即 chatPanel error 卡终态 |
| 超时类错误触发面 | SessionOpTimeoutError 上抛 → chatPanel/hostActions guard catch（chatPanel.ts:271「新建会话失败」/:405「切换会话失败」既有 label 面不动）；命令面板 guardCommand（extension.ts）VS Code 原生错误消息面保持 message-only（规格指定 chatPanel guard 面为零改动最小面） |

### 规格 4：通道级根因留档（不扩权修）

见 §5 设计偏差清单——亲证 pi rpc-mode 命令为**并发派发非串行化**，「生成占用命令通道」的确切机制更可能是 new_session teardown 重建链内部挂起；本批只修宿主韧性面。

## 2. 测试义务落实（test/unit/session-op-resilience.test.ts，17 例）

| 规格要求的测试义务 | 用例（it 标题缩写） |
|---|---|
| 超时档位断言 | 「默认档位（字面锚，P-18）：new_session/switch_session 90s 独立档；普通命令档不动（get_state 15s / steer 30s）」（fake timers，判据=测试侧字面量 90000/15000/30000，**不 import 实现常量**——P-18 判据/驱动分离）；「sessionOpTimeoutMs 覆盖会话重建档 + RpcTimeoutError 类型契约」；「requestTimeoutMs 全局档语义保持（?? 链不动）」（3 例） |
| 探针分类双路径 | 探针通→不杀+文案+复位可再派发；探针超时→wedged 重启+文案；探针快速失败同归 wedged；switchSession 同分类面（op 参数化）；非超时错误原样上抛（分类面零侵入）（5 例） |
| 重启机制调用断言 | wedged 用例（探针双路径节）内嵌调用断言：`fakes.length===2`（新 spawn）+ 旧 client `stopped===true` + 新 client `started===true` + 新 client `getStates≥1`（get_state 校验）+ run_state idle；「自动重启一次」预算对齐（二次 wedged 无二次重启+预算文案）；崩溃路径行为零变化（旧 client 不 stop——与 wedged 停止面差异锚）（2 例，合计 3+5+2+4+3=17 例） |
| 配置项接线断言 | 默认 90000 字面锚；合法覆盖 + 下限 1s 钳制；非法值回退（字符串/负/0/NaN/Infinity）；extension.ts 源码锚 `sessionOpTimeoutMs: getConfig().rpcSessionOpTimeoutMs`（4 例） |
| 错误 hint 传递断言 | SessionOpTimeoutError.hint →「新建会话失败」error 卡 message/hint 双字段；PiRuntimeError hint 既有透传保持（回归）；无 hint 错误不携带 hint 字段（零杜撰）（3 例） |
| 注入缝扩展 | test/helpers/fake-rpc-client.ts：+`getStates` 计数、`stateGate`（探针悬挂）、`stateError`（探针快速失败）、`switchSessionError`（均为宿主侧 fake 注入面，不模拟外部系统新行为） |
| 既有回归零破坏 | piBridge/rpcClient/config/host-settings/ui-isolation/webview-settings-screen 既有全量绿（§3） |

**P-10 变异测试（/tmp 备份 → 变异 → 定向跑 → 还原，逐轮 sha256 核证，当轮还原）**：

| 轮 | 变异方向 | 定向跑结果 | sha256 核证 |
|---|---|---|---|
| 1 | rpcClient `SESSION_OP_TIMEOUT_MS` 90_000→30_000（下调） | **1 红**（档位字面锚用例）/16 绿 | 变异前后异、还原后 == 原（`1f5a900f…`）✓ |
| 2 | piBridge 探针分类反转 `if (alive)`→`if (!alive)` | **5 红**（探针通/wedged/预算/快速失败/switch 分类用例） | 还原后 == 原（`760c0740…`）✓ |
| 3 | hostActions hint 提取回退（PiRuntimeError-only） | **1 红**（SessionOpTimeoutError.hint 传递用例） | 还原后 == 原（`af82e773…`）✓ |
| 4 | rpcClient `SESSION_OP_TIMEOUT_MS` 90_000→120_000（上调，P-18 双向义务） | **6 红**（档位用例超时红 + fake timers 泄漏连坐面） | 还原后 == 原 ✓ |

四轮全部红于变异、绿于还原；备份文件用后即清（/tmp 零残留）。

## 3. 交付自测摘要（四门禁全绿亲跑，2026-12-22）

| 门禁 | 命令 | 结果 |
|---|---|---|
| 类型 | `npm run typecheck`（tsc --noEmit） | ✅ 零错误（exit 0） |
| 构建 | `npm run build`（esbuild 双 bundle） | ✅ dist/extension.js 125.5kb + media 双产物 |
| 单测 | `npm run verify:unit` | ✅ **62 文件 854 用例全绿**（基线 61 文件 837：净 +1 文件 +17 例 = 本批新增 session-op-resilience.test.ts） |
| 集成 | `npm run verify:integration` | ✅ 8 文件 48 用例全绿 |

## 4. FR 追溯表（本批触面）

| FR/NFR | 条目 | 本批落点 |
|---|---|---|
| FR-SESS-01 | 新建会话（P0） | 韧性面：newSession 90s 档 + 探针分类（piBridge.ts:545；rpcClient.ts:233）——新建会话在 pi 慢拆除/wedged 态不再 30s 硬失败，可恢复（探针通重试 / wedged 自动重启后重试） |
| FR-SESS-02/03 | 历史列表/继续会话（P0） | 切换会话同分类面（piBridge.ts:581；rpcClient.ts:240）——切会话超时同样探针分类 + wedged 自动重启 |
| FR-CHAT-07 | 错误展示（P0：可读信息与修复指引） | 三分类结论均携带行动指引 hint（SessionOpTimeoutError；hostActions.ts:71-85 error 卡双字段）——「超时裸错误零指引」缺陷面修复 |
| NFR-02 | 稳定性（崩溃自动重启一次并提示） | wedged 重启复用崩溃重启体 + crashStreak 预算对齐（piBridge.ts:435/:757）——重启语义扩展面：崩溃（被动退出）+ wedged（主动判定）双入口、单预算单语义 |
| FR-CMD-02 | 排障日志（松散兜底） | 分类留痕：探针存活 warn / wedged 判定 error / 预算耗尽 error（piBridge.ts:763/:772/:782） |

## 5. 设计偏差清单（如实留档，不扩权修）

1. **「上游网络挂起的生成占用命令通道」通道级根因修正**（规格第 4 条）：亲读 pi 随附实现（`node_modules/@earendil-works/pi-coding-agent/dist/modes/rpc/rpc-mode.js` handleInputLine）——RPC 命令为**并发派发非串行化**（每行 `void handleInputLine(line)` + activeCommands 计数，无命令队列；get_state 为同步快照立即应答）。故「生成占用命令通道」的字面假设不成立于通道层；用户实例 wedged 的确切机制更可能是 `runtimeHost.newSession()` 内部 teardown/重建链（旧会话 abort 无效于挂起的上游网络 await + runtime 重建含用户级远程 MCP 重连）长阻塞乃至事件循环级挂死（探针亦无应答即此态）。**本批不修 pi 侧**（写权限与规格边界），宿主韧性面（90s 档 + 探针分类 + wedged 重启）对两种机制均成立：慢拆除 → 探针通 → 不杀；事件循环/全通道挂死 → 探针超时 → 重启。
2. **探针快速失败归入 wedged**（裁决已批）：get_state 在窗口内**拒绝**（非超时）时无法证明 pi 命令通道存活，按二值分类归入 wedged 触发重启——极窄面（真实 RpcClient 快速失败仅发生于 client 已退出/写入失败），已由测试「探针快速失败同归 wedged」锁定。
3. **requestTimeoutMs 全局接线改走独立 sessionOpTimeoutMs**（§1 裁决注记）：requestTimeoutMs ?? 链全局覆盖会拖平普通命令档，字面「补上 requestTimeoutMs 接线」按最小正确面落为独立字段；?? 链优先级保持原样并由测试锁定（生产不设 requestTimeoutMs，二者无叠加路径）。
4. **门禁豁免面（总调度裁决选项 A）**：`rpcSessionOpTimeoutMs` 为高级宿主档，不进 webview 内置设置屏（本批禁改 webview UI 域）；VS Code 原生设置编辑器完整可见可编辑。host-settings/ui-isolation 两门禁基线随之更新（具名豁免常量 + 冻结基线 7→8 键，#58 B-⑨ 先例同款）。
5. **命令面板 guardCommand 面保持 message-only**：规格指定「chatPanel guard 消息面」为 hint 升级面；extension.ts guardCommand 的 VS Code 原生错误消息未加 hint（最小面，未扩权）。

## 6. 自检声明

- 写权限范围确认：仅 src/bridge/rpcClient.ts、src/bridge/piBridge.ts、src/extension.ts、src/util/config.ts（配置接线最小面——SdysyhjConfig 声明所在，规格 1「extension.ts 读取」的必然配套）、src/panel/hostActions.ts（guard 消息面——规格 3 明示改动面）、package.json、test/、本任务单；webview UI 域与协议消息面零触碰（hint 复用既有 message/hint 双字段，messages.ts 零改动）。
- 无 git commit、无平台写操作（Issue/台账零写——总调度收件后裁决）。
- P-10 变异四轮红计数 1/5/1/6，还原全绿、sha256 逐轮核证、/tmp 备份零残留。
