# 复验报告 report-t61-reverify ｜ #61 核验 FAIL 更正（732d85b）独立复验

> 产出：独立核验 Agent（fresh context，不采信前次结论；复验窗 ≤15 分钟口径）
> 被测锚点：HEAD = **732d85b**（`git status --porcelain` 检前/检后 = 0，仅本报告为唯一新增未跟踪文件）
> 复验对象：前次 report-settings-roadmap 对 #61 的 **FAIL 主因**（生效尾注与实现读取点不符——引证：extension.ts 激活期一次解析 / piBridge options 构造期快照）
> 权限遵约：仅写本报告；源码零改动；零平台操作
> 裁决通道：PASS/FAIL 定论经监督侧裁决（裁定口径 = Issue #61 自带验收线 TASK-033「description 文案须与 bridge 读取点核实一致」**全文口径**，非尾注口径）

---

## 结论（先给裁决）

**FAIL**——732d85b 的更正方向正确、四处追加句与实现读取点全部亲证一致，但**更正实为『追加』而非『改写』**：piRuntime / piPath / outputTailLines 三键 description 仍逐字保留前次 FAIL 主因的失实句，与新追加句同段自相矛盾，按 #61 自带验收线（TASK-033 明文「description 文案须与 bridge 读取点核实一致」）**仍未满足**；且 commit 宣称「#59 屏内尾注同源更正」实际仅改宿主注释行，**用户可见屏内尾注（webview/main.ts:1674）未动**，与修正后宿主注释互矛盾。修复面 = 分钟级纯声明层零代码。

---

## 义务 1 ｜ 七键 description 尾注逐条与读取点亲证

读取点全量清点（全仓 grep 亲证，与前次报告事实基座一致复现）：

- **激活期一次性读取**：extension.ts:53 `resolvePiRuntime(getConfig())`（piRuntime/piPath **全仓唯一**消费点）；extension.ts:75/76/77 桥 options 快照（tailLines / sendMode / thinkingDefault）；
- **激活后活读点仅**：chatPanel.ts:414+434（! Shell 输出卡截断，`this.getConfig().outputTailLines`）+ pushWebviewConfig（chatPanel.ts:499-506，pasteBadge/pinnedModels config 推送）+ readSettingsItem（设置屏显示面）；
- **全仓零 onDidChangeConfiguration 监听**（grep 0 命中复现）；newSession = 同进程 RPC 零 respawn（piBridge.ts:458-475 亲读，无 respawn；spawnClient 仅 start/崩溃重启且只复用 options.runtime）。

逐键核对（package.json:123-171 亲录）：

| # | 键 | order | 尾注原文（commit 后全量亲录） | 读取点亲证 | 新增句裁决 | 残留旧句裁决 |
|---|---|---|---|---|---|---|
| 1 | piRuntime | 1 | 「…下次启动 pi 子进程时生效（新会话即用新运行时，无需重启插件）。 **重载窗口后生效（激活期一次性解析；新会话为同进程 RPC，不改运行时）。**」 | extension.ts:53 唯一；零 respawn | **✓ 一致**（激活期一次解析属实；同进程 RPC 属实） | **✗ 失实句逐字残留**：「新会话即用新运行时，无需重启插件」与前次 FAIL 主因同句——同段自相矛盾 |
| 2 | piPath | 2 | 同构 | 同上（piPath 同在 :53 一次性解析） | **✓ 一致** | **✗ 同 1**（「新会话即用新路径」半句） |
| 3 | sendMode | 3 | 「Default queue mode…即时生效（每次发送时读取）。」（**本 commit 未改**，仅上下文 diff 相邻行） | piBridge.ts:387 `this.options.sendMode` = 激活期快照；**实际即时性** = 写后 config 推送（chatPanel:507）→ webview select（main.ts:2175）→ 运行中发送显式 mode（main.ts:749） | 不适用（未动） | **△ 机制引偏但结论成立**（与批面口径「sendMode 机制引改…结论不变」自洽；写后确实即时生效 ✓） |
| 4 | pasteBadgeThreshold | 4 | 「即时生效（配置推送通道）。」 | chatPanel:499 活读 → config 消息 → main.ts:2177 | **✓ 一致** | — |
| 5 | thinkingDefault | 5 | 「…新建会话时应用。 **重载窗口后生效（激活期解析后随新会话应用）。**」 | 捕获 = extension.ts:77 激活期快照；应用 = piBridge.ts:466-469 newSession 后 setThinkingLevel | **✓ 一致**（「激活期解析后随新会话应用」如实覆盖传播边界，F-3 修复到位） | 旧句「新建会话时应用」单独看不失实（应用点确在新会话），与新增句非矛盾，判 ✓ |
| 6 | outputTailLines | 6 | 「…即时生效（输出截断时读取）。 **重载窗口后生效（工具卡截断走激活期快照；! Shell 输出卡为即时活读）。**」 | pi 工具卡 = options.tailLines 激活期快照（piBridge:827/845/1213/1270 四处亲数）；! Shell = chatPanel:414/434 活读 | **✓ 一致**（含例外注，F-2 修复到位） | **✗ 失实句逐字残留**：「即时生效（输出截断时读取）」= 前次 FAIL 主因第 3 键原句 |
| 7 | pinnedModels | 7 | 「常用模型置顶分组（模型菜单顶部分组展示）。即时生效（配置推送通道）。」 | SETTINGS_CONFIG_PUSH_KEYS 含 pinnedModels（chatPanel:47-51）→ pushWebviewConfig 活读（:503-506）→ main.ts:2179 | **✓ 一致**（**F-E 核销**：第 7 键 order=7 + 尾注均补齐；尾注与 pasteBadge 同口径） | — |

**七键核对结果：新增/更正句 6/6 与实现事实一致（含例外注）；但三键（1/2/6）description 全文仍含与事实相抵的残留句。**

## 义务 2 ｜ #59 屏内尾注同步亲证

- **宿主注释行（已更正 ✓）**：chatPanel.ts:40-44 → 现文「其余键写入仅持久化——**激活期一次性消费点[piRuntime/piPath/thinkingDefault/tailLines]**，变更须**重载窗口后生效**（与 VS Code 原生设置 UI 同款边界；新会话为同进程 RPC 零 respawn）」——逐句亲证属实（四键读取点 + 零 respawn 均复现）。
- **用户可见屏内尾注（未更正 ✗）**：webview/main.ts:1674 逐字亲录仍为「…输出/粘贴/插话/置顶四项即时生效，piRuntime / piPath / thinkingDefault 为启动期取值，**新会话或重新激活后生效**」。两处失实同源未改：①「新会话」半句对三键均不成立（= 前次 **F-B**）；②「输出…四项即时生效」与刚更正的 tailLines 口径（工具卡须重载窗口）**互矛盾**——本 commit 未触碰 webview/main.ts（diff 亲证 4 文件中无之）。
- 即：commit 自述「#59 屏内尾注同源更正」实际仅覆盖宿主注释层；F-B 声明层主体（用户可见面）**未随批修复**。

## 义务 3 ｜ order ×7 / JSON / 门禁

| 项 | 亲跑结果 |
|---|---|
| order ×7 亲数 | piRuntime=1 / piPath=2 / sendMode=3 / pasteBadgeThreshold=4 / thinkingDefault=5 / outputTailLines=6 / **pinnedModels=7**（package.json:125/131/170/151/137/144/160 逐值亲读）——**7 键全量在册**，前次 F-E 缺项已补 ✓ |
| JSON 合法 | `python3 json.load` exit 0 ✓ |
| typecheck | `npm run typecheck` exit 0 零输出 ✓ |
| pkg-structure + ui-isolation | `npx vitest run` 两门禁文件 **17/17 绿** ✓ |
| 全量回归 | `npx vitest run` **48 文件 / 546 用例全绿** exit 0 ✓ |
| 纯声明层 | 代码面 diff 仅 chatPanel.ts 注释行 4 行（-2/+2），无逻辑行；与前次「修文案不修代码」口径一致 ✓ |

## 义务 4 ｜ 前次附带项处置核对

| 项 | 前次级别 | 处置状态 | 裁决 |
|---|---|---|---|
| **F-E**（pinnedModels 第 7 键无 order/尾注） | 微 | **已修**：order=7 + 「即时生效（配置推送通道）」尾注均落（义务 1 第 7 行亲证） | **核销** |
| **F-B**（#59 屏内尾注「新会话」半句，webview/main.ts:1674） | 低 | **未修**：main.ts 逐字未动；本 commit 仅改宿主注释行——commit 自述「同源更正」与实效错位（宣称面 > 实效面） | **列非阻塞外，升级为本复验 FAIL 构成面之一**（见结论） |
| **F-A**（hostActions.openSettings 死代码） | 低 | **未修**：hostActions.ts:40/190-192 原样保留，全仓 `.openSettings()` 调用点 grep 0 命中（死代码性质复现确认） | **如实列非阻塞**（前次即登记建议项，非本次批面义务） |

另注：**F-C**（零配置监听 → 原生 UI 改动不向活面板推送）设计现状未变，非本批违约面，维持前次登记态。

---

## FAIL 主因归纳（修复路径建议，均为分钟级纯声明层零代码）

1. **三键残留失实句删除**（package.json:123/129/143）：piRuntime/piPath 的「下次启动 pi 子进程时生效（新会话即用新运行时/新路径，无需重启插件）。」与 outputTailLines 的「即时生效（输出截断时读取）。」逐字删除，仅保留本次更正后的如实句——追加改写为真改写。
2. **屏内尾注同源同步**（webview/main.ts:1674）：「新会话或重新激活后生效」半句与「输出…即时生效」口径按宿主注释行（chatPanel.ts:43）同源改写——使 commit 宣称的「#59 屏内尾注同源更正」实效与宣称一致。
3. 修复后复验面：七键 description 全文 grep 重核 + main.ts:1674 一致性 + JSON/typecheck/pkg-structure/ui-isolation/546 五面，预计 ≤10 分钟。

> 定论裁决通道留痕：本复验 PASS/FAIL 定论经监督侧裁决（裁定 = FAIL，口径依据 = #61 自带验收线全文一致性 + 宣称/实效错位不放行），非核验 Agent 自行降格。

> 环境与清理：Node v24.19.0 / vitest 5.1.0；全部探针为本仓只读命令，零 /tmp 副本、零变异注入（复验窗纪律）；工作区 `git status --porcelain` 检后 = 0（本报告为唯一新增未跟踪文件）。
