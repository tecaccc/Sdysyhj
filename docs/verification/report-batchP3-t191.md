# 独立核验报告 ｜ 批 P3：#191 聚合时机前移·7 张队列收官单件（TASK-090，交付 24b92ae）

- 核验角色：研发规范「测试 Agent·核验阶段」（独立核验 Agent，fresh context）
- 核验对象：交付提交 `24b92ae`（基线 `1f1a474` = 24b92ae^，分支 ready-for-verify-r40）
- 核验环境：/tmp 克隆（`/tmp/sdysyhj-verify-r40/repo`，`git clone --no-hardlinks` + `npm ci --prefer-offline`），主仓只读全程核证（收核验后主仓 HEAD 仍 = 24b92ae、工作树净）
- 预算与纪律：90 分钟窗内收口；P-23 负载轮按人类指示跳过（净态为准，禁 CPU 压力 worker）；禁平台写操作（Issue #191 仅无 token 公共 GET 只读复核）；研发自述一律不采信，全部命令亲跑、锚点亲读。
- **总结论：PASS（可发版收口）**——门禁净态全绿亲复跑、核心面 6 项深验全部兑现、变异自证 6 向全红（研发 4 向逐项复现 + 自创 2 向）、对抗回归 5 域全绿；1 项理论边界（重 finalize 回退面）核证为宿主真实序列不可达，详 §5；1 项集成窗预存 flake 基线对照复现同签名（非本批引入，详 §3）。

---

## §1 执行环境与写域亲证

| 项 | 亲证结果 |
|---|---|
| 克隆与检出 | `git clone --no-hardlinks /data/workspace/Sdysyhj /tmp/sdysyhj-verify-r40/repo` 成功；`git checkout ready-for-verify-r40` → HEAD = 24b92ae（提交唯一父 = 1f1a474 ✓） |
| 依赖安装 | `npm ci --prefer-offline --no-audit --no-fund` 成功（仅 allow-scripts 警告，无 error） |
| 交付 diff 面 | `git diff --stat 1f1a474 24b92ae` = **3 文件**：webview/render/messages.ts（+119/−3）、test/unit/toolcards-earlyfold-batchP3.test.ts（+417 新建）、docs/tasks/TASK-090-batchP3-earlyfold.md（+149 新建）——与任务单 §0 写域亲证宣称**完全一致** |
| 协议纪律 | `git diff 1f1a474 24b92ae -- src/` = **0 行**（零触碰亲证 ✓）；`webview/main.ts` diff = 0 行（零改动亲证 ✓）——纯 render 域交付兑现 |
| 主仓只读 | 主仓 `git status --short` 空 + `git log --oneline -1` = 24b92ae（核验全程零写） |
| 克隆终态 | 变异/探针全部还原，`sha256sum -c` 双文件 成功（pre-mutation.sha 核证 restored-OK），探针临时文件已删 |

## §2 门禁亲复跑（净态）

| 门禁 | 命令 | 结果 |
|---|---|---|
| typecheck | `npx tsc --noEmit` | **0 错误**（exit 0，零输出）✓ |
| build | `npm run build` | 成功（esbuild，media 产物重拼传播）✓ |
| unit | `npm run verify:unit` ×2 | **105 文件 / 1494 例全绿 ×2 复跑**（46.5s）✓——与任务单宣称「105/1494」计数一致 |
| integration | `npm run verify:integration` ×3 | **8 文件 / 48 例，1 例红**（见 §3 flake 对照）|
| 裸跑（无 npm 包装）| `npx vitest run test/integration/pi-real-smoke.test.ts` | 1 例绿 ✓ |
| 单件定向 | `npx vitest run test/unit/toolcards-earlyfold-batchP3.test.ts` | **17/17 绿** ✓ |
| audit | `npm audit --omit=dev` | **found 0 vulnerabilities** ✓（P-08 E 腿）|

### §2.1 integration 全量窗 1 红的基线对照（flake 判定）

红例签名：`ui-golden-dom.test.ts > golden-timing-interleave E2E DOM 回放 > 外部修改横幅出现 → 刷新消失 → 零复发`（waitFor 墙钟窗超时 ~5.9s）。

| 对照腿 | 结果 |
|---|---|
| 交付态全量 ×3 | 红 / 绿 / 红（同签名同一例）|
| **基线态（1f1a474 克隆 + npm ci）全量 ×4** | **红 1 次 / 绿 3 次——同签名同例复现** ✓ |
| 隔离复跑 `npx vitest run test/integration/ui-golden-dom.test.ts` ×3（交付态） | **10/10 绿 ×3** ✓ |

结论：该红例为**预存墙钟窗 flake**，基线（改动前）同签名同比例复现——**非本批引入**（消费面 = SessionFileWatcher 外部修改横幅/轮询，与工具聚合域零交集）。任务单 §3 的 flake 留痕（基线对照 + 隔离复跑恒绿）被独立复现证实为真。

## §3 核心面深验（逐项锚点亲读）

### ① 聚合时机链（人类定夺 B——最重）

| 验点 | 亲证 |
|---|---|
| 宿主翻译链零改动 | `src/bridge/piBridge.ts:1006` `case "tool_execution_start"` → `emit toolcall_status(running)`（status 任意值/summary 透传）——**基线既有代码零改动**（src/ diff = 0 行亲证）；`webview/main.ts:2651` `case "toolcall_status"` → `view?.toolcallStatus(...)` 路由**零改动**（diff = 0 行亲证）✓ |
| 收拢触发点（新分支） | `webview/render/messages.ts:1816-1827`（MessageView.toolcallStatus 尾部）：判据 `this.finalized && this.finalToolTurnMessage !== null && !this.flowEarlyCollected && this.root.isConnected` → 置位幂等 → `flowCollectToolTurnEarly(this)`——**内聚 render 层，main.ts 零改动**（与任务单 §1 表①行宣称一致）✓ |
| 「事件即事实,收拢后永不回退平铺」 | 源码面：toolcallStatus 消费点对已收拢视图（flowEarlyCollected=true）仅走既有 setStatus 就地刷新（:1803-1809 循环），**无任何回退/复位 dispositions 的路径**（resetToolFlowAggregation 仅 2 调用点 = user/终轮 finalize :1899/:1939——run 边界既有语义）✓。测试面：②-2 例「错误终态同口径组内就地刷新（收拢后永不回退平铺）」断言卡实例同一不散 ✓。变异面：自创 MUT-6（终态到达即复位聚合 + 全 flat 重排）→ **4 红**（终态直达/就地刷新×2/收养幂等——「永不回退」红线有测试牙齿）✓ |
| 每工具恰一次（幂等） | 双层：① 幂等键 `flowEarlyCollected`（:1717-1720 注释 + :1820 判据）——与 flowToolTurnViews 入册位**分离**（终稿面 finalize 平铺入册后收拢点仍需一次触发——语义正确，注释亲读理解）；② r37-O2 入册守卫 `if (!flowToolTurnViews.includes(view))` 共源单源 `flowRegisterToolTurn`（:482-502）。测试面：①-1 例第二 status 事件断言无第二张卡；④-3 收养例断言卡零重建成员零虚增 ✓。变异面：M4（守卫退役）→ 本批 7 红 + #185 回归 2 红 = 9 红 ✓ |
| 流式 delta 热路径零进入（红线） | 收拢触发点仅在 toolcallStatus（事件驱动低频）；⑤ 例断言 delta 族 + final 前 status + final(running) 均零收拢 ✓ |

### ② dispositions 冻结面前移（双通道）

| 验点 | 亲证 |
|---|---|
| 基础面 vs 终态面判据分置 | 提前收拢面 `flowCollectToolTurnEarly`（:433-481）：工具卡分支 = `block.type === "toolcall" && !expandedToolCallIds.has(block.id)`（**无 status 条件**——基础面兑现）；终稿面 `flowAppendToolTurn`（:405-420）：`block.status === "success" && !expandedToolCallIds.has(...)`（**success 终态判据保持**）✓ |
| status 后到组卡内就地刷新（#D-04 既有路由） | toolcallStatus 头部既有循环（:1803-1809）按 toolCallId 匹配 blocks 表内 ToolCardView → setSummary/setStatus——组内成员卡因 `this.blocks` 终稿回填（:1860 #D-04）命中，chips/摘要/状态面经既有通道刷新；②-1 例「卡实例同一 + 成员根身份探针（data-probe 零重建）+ 状态/摘要/输出面刷新」全断言 ✓ |
| flowAppendToolTurn 终稿面判据零变化 | **git diff 基线..交付亲读**：函数体逐行对照——判据行（success + 展开豁免）、thinking 折入分支、flat 位全部原样；唯一变化 = 尾部入册段（快照冻结 + 自愈 + r37-O2 守卫 + relayout）**原样提取**为共源 `flowRegisterToolTurn`（diff 确认「注册段平移」而非重写）✓。#89/#185 历史重放回归面（⑦ 2 例 + toolcards-crossmessage-batchO3 15 例 + toolcards-aggregation-v2/v3 + messages-toolcards）全绿 ✓ |
| 相邻单源零漂移 | `buildFinalNodes`（单消息终稿布局——#89/#129 面）、`flowRelayoutToolRun`（段重排）、`buildToolGroupCard`（组卡构造）、`resetToolFlowAggregation`——四函数体 diff 基线..交付**全部零漂移**（awk 边界提取逐函数对照）✓ |

### ③ thinking 折入分界

| 验点 | 亲证 |
|---|---|
| 中间轮 thinking 折入置工具卡上方 | `flowCollectToolTurnEarly` 内 `ordered = [thinking…, toolcall…]` 稳定分区（:462-468，各自相对序保持）→ 快照重建 member 位消费上置序；⑥-1 例断言 `bodyMemberKinds = [thinking, tool, tool]` + 折叠 details 形态（open=false）+ 思考 × 1 chip ✓ |
| [toolCall, thinking] 防御夹具 | ⑥-2 例（防御形态——协议允许、pi 当前不产生）断言上置兑现 ✓；变异 M3（ordered 恢复原始块序）→ **1 红**（恰好红该防御夹具——变异锚精准）✓ |
| 终轮 thinking 不折入（零新规则） | 终轮判定 = `message.toolTurn !== true` → finalize else 分支（resetToolFlowAggregation + buildFinalNodes）**既有代码零改动**；`piBridge.ts:1493` `if (message.stopReason === "toolUse") ui.toolTurn = true` 翻译单点零触碰（src/ diff=0）✓；⑥-3 例断言终轮 [thinking,text] 独立展示 + 组内零终轮 thinking ✓ |
| 归属数据口径 | Issue 正文「151/151 + 26 条」数据宣称在案（无 token GET 复核，见 §4）；真实块序首位形态下上置与原始块序恒重合（零重排）——⑦-1 历史重放例断言原始块序即上置 ✓ |

### ④ 协议纪律

`git diff 1f1a474 24b92ae -- src/` = **0 行**（纯 render 域交付，宿主协议/翻译链零触碰）✓；`webview/main.ts` = 0 行（消费点内聚 render 层——任务单 §5「main.ts 零改动」留痕被证实）✓。

## §4 Issue #191 正文权威复核（无 token 公共 GET，只读）

- `curl https://api.github.com/repos/tecaccc/Sdysyhj/issues/191`：state=**open**，标题「流式期工具组卡聚合时机前移:轮 finalize → tool_execution_start(执行开始即收拢,人类定夺 B)」——与任务单 §0 宣称一致 ✓
- 正文亲读：方案 1~6 与验收 1~7 全文在案（人类定夺 B「事件即事实,收拢后永不回退平铺」/ dispositions 基础面判据 / thinking 归属语境两轮追加指令含 151/151+26 数据 / 终轮零新规则 / 热路径红线 / 依赖序查证既有翻译层 / run 边界零变化）——**交付实现与 Issue 正文逐条款对齐**：
  - 方案 1 收拢点前移 ✓（§3-①）
  - 方案 2 dispositions 基础面 + status 后到 #D-04 就地刷新 ✓（§3-②）
  - 方案 3 thinking 分界（上方置 + 防御注记 + 终轮不折入 + 思考×N）✓（§3-③）
  - 方案 4 终态修正位：轮 finalize 既有路径保持 ✓ + 降级兜底 = 收拢时刻阈值判据天然兜底（研发定夺留痕于任务单 §1——「允许」语气 = 可选面，单工具段无后续接续时保持平铺即兜底形态，③ 2 例断言「无回退面」；正文允许 finalize 降级一次，研发取收拢时刻判据天然覆盖——**口径消歧留痕在案，非静默偏移**）
  - 方案 5 热路径红线 ✓（§3-① 红线腿）
  - 依赖序：既有翻译链核验留痕 ✓（§3-① piBridge:1006 亲读）
  - run 边界零变化 ✓（§3-② 相邻单源零漂移）
- 验收 1~7 → 测试 17 例全映射亲读（①×3/②×2/③×2/④×3/⑤×1/⑥×4/⑦×2——与任务单 §2 清单逐条对得上）✓
- 评论 1 条（tecaccc 立项 2026-12-29：批 P3 收官第 7 张，流水线 = 研发 → 独立核验 → v0.1.57 发版窗 → 回写关闭）——本报告即该流水线核验环节产物。

## §5 变异自证亲做（6 向全红，/tmp 备份→变异→定向跑→还原，逐轮 sha256 核证）

预变异 sha256 快照（pre-mutation.sha）落盘；每轮 `cp` 备份还原 + `sha256sum -c` 双文件核证 restored-OK；探针临时测试文件用后即删，终态 `git status` 净。

| # | 变异（回退面） | 定向跑结果 | 与研发宣称对照 |
|---|---|---|---|
| M1 | 收拢触发点退役（toolcallStatus 提前收拢分支置 `if (false)`） | **11 红**（①×3+②×2+④×3+⑤×1+⑥×2 = 11） | 研发宣称 11 红 ✓ **逐数复现** |
| M2 | 提前收拢判据回退终态面（工具卡分支加回 `status === "success"`） | **11 红**（同 M1 面） | 研发宣称 11 红 ✓ **逐数复现** |
| M3 | thinking 上置分区退役（ordered 恢复原始块序） | **1 红**（⑥-2 防御夹具） | 研发宣称 1 红 ✓ **逐数复现** |
| M4 | r37-O2 入册幂等守卫退役（去重删除） | **本批 7 红** + crossmessage 回归 **2 红** = 9 红 | 研发宣称 7+2 ✓ **逐数复现** |
| MUT-5（自创） | `finalToolTurnMessage` 留存退役（重放路径置 null——收拢数据源缺失） | **11 红** | 新增面（留存字段必要性的独立证明） |
| MUT-6（自创） | 收拢后终态到达即复位聚合 + 全 flat 重排（「永不回退」红线破坏桩） | **4 红**（①终态直达 + ②就地刷新×2 + ④收养幂等） | 新增面（回退红线有牙齿） |

变异合计 **6 向 34 红**（研发 4 向 30 红逐数复现 + 自创 2 向 15 红）；还原后 sha256 核证双文件 restored-OK、earlyfold 17/17 复跑全绿。

### §5.1 探针深查：重 finalize 回退面（理论边界，判定不可达）

自建临时探针（zz-verify-probe-refinalize.test.ts，用后即删）核证：**若同视图在收拢后再次 finalize（running 终态未定的重放 message_final）**，flowAppendToolTurn 会以终稿面判据（success）覆写 dispositions → 全 flat → **卡解散**（探针观测 groups: 1 → 0；对照组去掉重 finalize 则恒 1）。可达性判定（宿主真实序列逐路径亲读）：

1. 同 id 重复 message_final 于 toolTurn 消息的宿主来源：`main.ts:2655-2662`（视图在位 → 就地 finalize）+ `piBridge upsertUiMessage → emit message_final`；
2. 真实可达场景枚举：user 回声（role=user 非 toolTurn → finalToolTurnMessage=null 无影响）；视图缺失迟到终稿（fromUiMessage 静态新建，非同视图重 finalize）；pi 重复 message_end（协议正常不重发）；
3. **结论：宿主真实序列中「已收拢的 toolTurn 视图收到第二次 running 态 message_final」不可达**（pi 消息生命周期 message_end 即关闭；无任何代码路径对该组合产生二次 final）。#185 既有同构面（r37-O2 守卫注释「重 finalize 窄路径」防护的正是同视图重复入册——守卫在位，本批未削弱）。**判定：理论边界、非缺陷、不阻塞**——留痕供后续批次若引入重放语义（如断线重连重发 final）时复核。

## §6 对抗回归（定向 + 域全量）

| 域 | 命令 | 结果 |
|---|---|---|
| 本批 17 例 | `npx vitest run test/unit/toolcards-earlyfold-batchP3.test.ts` | 17/17 ✓ |
| #185 组卡域全量 | `npx vitest run test/unit/toolcards-crossmessage-batchO3.test.ts` | 15/15 ✓ |
| #89 重放/聚合 v2/v3/batchC/高度动画/messages/messages-visual | 5 文件合跑 | 70/70 ✓ |
| thinking-block-window | `npx vitest run test/unit/thinking-block-window.test.ts` | 12/12 ✓ |
| 组合定向（earlyfold+crossmessage+thinking+messages-toolcards+v2） | 合跑 | 96/96 ✓ |
| 集成域（pi-bridge/golden-replay/user-echo） | 合跑 | 17/17 ✓ |
| 单元全量 ×2 | `npm run verify:unit` | 105 文件 1494 例 ×2 全绿 ✓ |

重锚面 diff 亲读（§3-②③）：flowAppendToolTurn / buildFinalNodes / flowRelayoutToolRun / buildToolGroupCard / resetToolFlowAggregation 五函数体基线..交付零漂移——#89/#185 历史重放回归面零漂移实证。

## §7 P-08 / npm view

- `npm audit --omit=dev`：**0 vulnerabilities** ✓
- `npm view sdysyhj`：registry 404（项目未发布 npm——VS Code 扩展非 npm 包，`publisher: tecacc` + marketplace 通道；P-08 义务面向对端依赖）✓
- 对端核对：`package.json` lock `@earendil-works/pi-coding-agent: 1.8.0`，registry 最新 **1.12.0**（发布 2026-12-25T18:49Z，npm view 亲证）——**4 个 minor 漂移在窗**（1.8.0 → 1.12.0，R-78/P-38 台账在案的既有已知面）；本批零 lock 变更（diff 无 package.json/lock）→ **无新增跳变义务触发**（P-08 ①腿仅在跳变发版窗触发，本批非发版窗；E 腿 audit 0 已兑）。
- MIN_SUPPORTED_PI_VERSION = 0.84.0（src/bridge/rpcTransport.ts:17）零触碰 ✓

## §8 残留与移交（核验视角）

1. **零阻塞残留**。交付与 Issue #191 正文验收 1~7 全对齐、协议纪律（src/ 零触碰）兑现、门禁净态全绿、变异 6 向全红（研发 4 向逐数复现）、对抗回归 5 域全绿。
2. **理论边界留痕（不阻塞）**：重 finalize 回退面（§5.1）——宿主真实序列不可达；若未来引入消息重放语义（断线重连重发 final / steering 重入），需复核 flowEarlyCollected 与 dispositions 覆写的交互。建议后续批次在任务单或 ledger 记一笔（本报告已留完整证据链）。
3. **验收 1 夹具口径消歧（研发定夺已留痕，核验认可）**：「双工具顺序执行」取单轮双 toolcall 形态（首个 start 事件即成卡）；两轮各一工具 = 增量生长口径（1 工具段平铺 → 第二轮 start 成卡）——与阈值 ≥2 语义（Issue 规格节保持面）自洽，任务单 §1 移交 2 已消歧留痕。
4. **预存 flake（非本批引入）**：ui-golden-dom 外部修改横幅例墙钟窗 flake——基线态同签名复现（§2.1），隔离恒绿；与工具聚合域零交集。建议发版窗沿用「隔离复跑 + 留痕」口径。
5. **对端漂移（既有面，非本批）**：pi 1.8.0 → 1.12.0 四 minor 漂移在窗（R-78/P-38 台账在案）；本批零 lock 触碰零新义务，v0.1.57 发版窗 P-08 ①腿如触发跳变须按 P-38 提案留「落点+期限」。

---

## 报告七件套（汇总）

| 件 | 内容 |
|---|---|
| ① 总结论 | **PASS**——交付可信，可进 v0.1.57 发版窗 |
| ② 门禁 | tsc 0 / build ✓ / unit 105F·1494T ×2 全绿 / integration 8F·48T（1 预存 flake 基线对照复现同签名，隔离恒绿）/ audit 0 |
| ③ 核心面 | 聚合时机链（触发点/翻译链零改/永不回退/幂等/热路径红线）+ dispositions 双通道（判据分置/就地刷新/终稿面零漂移）+ thinking 分界（上置/防御/终轮零新规则）+ 协议纪律（src/ 0 行）——全兑现 |
| ④ 变异 | 6 向 34 红（M1 11/M2 11/M3 1/M4 7+2/MUT-5 11/MUT-6 4）——研发 4 向逐数复现 + 自创 2 向；逐轮 sha256 核证 restored-OK |
| ⑤ 对抗回归 | earlyfold 17 + crossmessage 15 + thinking 12 + #89 族 70 + 组合 96 + 集成 17 + 全量 1494×2——全绿 |
| ⑥ 残留 | 理论边界 1（重 finalize 回退面不可达，留痕）/ flake 1（预存基线同签名）/ 对端漂移（既有面）——零阻塞 |
| ⑦ 证据路径 | /tmp/sdysyhj-verify-r40/report-batchP3.md（本报告）/ pre-mutation.sha（变异还原核证）|

——核验 Agent（fresh context）· 2026-12-29 · 预算窗内收口
