# 批 O1 独立核验报告（交付 f6c0e49：#180 + #181 + #184，TASK-085）

> 核验 Agent：独立核验（研发规范「测试 Agent·核验阶段」，fresh context）。执行环境 = /tmp 克隆
> （`git clone --no-hardlinks /data/workspace/Sdysyhj` → checkout ready-for-verify-r35 = f6c0e49，
> 基线 = f6c0e49^ = bb6e2f7）；主仓全程只读亲证（status/rev-parse，零写入零 git 写操作）。
> 纪律：研发自述一律当宣称——门禁/锚点/变异全部亲跑亲读；无 token 公共只读 GET 复核三张
> Issue 全文；无平台写操作；预算内完成。唯一产物 = 本报告。

## 1. 总结论

**PASS——交付成立（门禁全绿 + 三 BUG 修向与 Issue 正文逐点吻合 + 变异六向五红一空转 + 协议纪律面干净）。**

残差三项（均非阻塞、不影响交付判定）：
- **R-1（覆盖缺口，低危）**：#180 `clearMessages` 撤销行（main.ts:649）实现正确但**零行为测试锚**
  ——自创变异 M5 将该行空转后全量 96 文件 1373 例仍全绿（无任何捕获面）。竞态窗极窄
  （发送→回声未达即切会话→新会话首条回声被陈旧标记误消费为一次多余滚底），建议随批补锚。
- **R-2（文档面，微）**：requirements.md §11 修订记录表本为时间升序，v0.13 行（2026-12-29）
  被插在 v0.11 与 v0.12（2026-12-22）之间——行序异常，内容本身完整无缺。
- **R-3（文档面，微）**：任务单 §6 自述「followState.test 17 例全绿」——实测 18 例
  （该文件本批零改动，基线同 18；自述计数小误记，非代码问题）。

既有观察项（非本批回归，亲证在案）：integration `ui-golden-dom` #D-01 窗口例 8-worker 并行
负载下间歇红——**基线 bb6e2f7 同机同面复现**（详见 §3）。

## 2. 权威规格复核（Issue 正文三张全文——无 token 公共只读 GET）

- `api.github.com/repos/tecaccc/Sdysyhj/issues/180` / `181` / `184` 三张 200 亲取（正文 1548 /
  1774 / 1279 字符全文在案，标题/方案节与任务单引用一致）。
- **#180**：复现（上翻态直发→视口不动→流式开始「突然跳」）+ 根因（回声追加无滚动决策，
  `running && following` 门控拦截 + stream_start ① 款重置跳底）+ 方案五条人类确认口径——
  交付实现逐条对齐（§4-B）。
- **#181**：三连（块内 mini-follow 判据同构 / userExpandedLive 自动收回 + 历史块豁免 + 无条件
  / 高度动画 ~200ms + ARIA 保持）+ 设计两点人类确认（重展开置顶、收回无条件）——交付逐条对齐。
- **#184**：根因（is-settling 挂消息粒度、agent 循环一消息一工具、`stopReason==="toolUse"` 唯一
  干净判据）+ 方案三条（协议可选字段 + 翻译单点 + 判据豁免；收养同判据；历史重放零影响）——
  交付逐条对齐。

## 3. 门禁亲复跑（A 面——全部亲跑，不采信自述）

| 门禁 | 命令 | 结果 |
|---|---|---|
| typecheck | `npx tsc --noEmit` | **0 错** ✅ |
| build | `node esbuild.mjs` | 双产物 OK（media/main.js 1.3MB / main.css 86.4KB，130ms）✅ |
| unit | `npm run verify:unit` | **96 文件 / 1373 例全绿**（42.4s）✅ 与自述逐值吻合 |
| integration | `npm run verify:integration` | 48 例语义全绿 + **负载敏感间歇红**（见下）⚠️→✅ |
| 裸跑 | `npx vitest run` | **104 文件 / 1421 例全绿**（1373+48 算术自洽）✅ |
| audit | `npm audit` / `--omit=dev` 双口径 | **0 漏洞** ✅ |

**integration 间歇红判读（亲做基线对照实验）**：全量并行轮次多次出现恒 1 红，红面恒 =
`ui-golden-dom` 「外部修改横幅…#D-01 窗口」（entry_appended 落盘 × 轮询时序交织）。
按 P-23 复跑窗三步亲证：① 净态单文件定向 **3 连跑 10/10 全绿**；② **基线 worktree
（bb6e2f7，无本批改动）同机全量复跑 = 同面间歇红**（4 轮中 2 红且红例同名同断言位）；
③ 交付树裸跑轮次内 integration 亦全绿。结论 = 既有负载敏感面（TASK-084 §4 / TASK-079 §4
立案先例），**非本批回归、非门禁语义阻塞项**。基线 worktree 用毕即清。

## 4. 核心面深验（B 面）

### 4.1 #180 发送回底（人类报障，最重）

**三件套亲读成立**：
- `followState.onDirectSendAnchor()`（followState.ts:56-66）——只置 `following = true`，
  零触碰 `roundStarted`（① 款 stream_start 既有行为保持）；
- `main.ts anchorBottomForDirectSend()`（:611-617）——置态 + 挂一次性标记 + 发送瞬间滚底；
- `directSendEchoScrollPending`（:579）——user_message 回声消费即清（:2267-2271）+ 保底滚底。

**四断言亲证**：
1. 回声消费即清 ✅——消费块 `if (directSendEchoScrollPending) { … = false; scroll… }`，
   行为例 ① 锚定（M1 变异摘除即红）；
2. 无标记不滚 ✅——标记仅 idle 直发挂点置位（sendInput :1296-1302 `idleDirectSend = !isRunning()`
   判定先于 post，同拍同步无竞态窗——JS 单线程内回声事件必然晚于同步挂标）；
3. 排队/插话零打扰 ✅——running 态 steer/followUp 不入锚底路径；队列投递回声无标记不滚
   （行为例 ②③ 锚定）；
4. **clearMessages 撤销 ✅ 实现成立 / ⚠️ 零测试锚**——main.ts:649 会话权威重建点撤销在位
   （代码亲读），但全测试面无捕获（M5 变异证明，见 §5）——**R-1**。

**requirements v0.13 增补四件套亲读全成立**：
- FR-CHAT-09 ④ 例外条款 ✅（表格单元格内追加「例外（Issue #180，澄清 #24，批 O1 落库）」
  段——用户主动发送即时锚底；排队/插话与队列回声零滚动）；
- §12 澄清 #24 ✅（歧义/裁决口径/影响面/通知四件套齐备）+ §12 引言索引续号 ✅；
- §11 修订记录 v0.13 行 ✅（改动点/锚点/影响面/授权链全留痕）——但**行插入位次异常**（R-2）；
- **①②③ 款零触碰程序化亲证 ✅**——python 逐字比对基线/交付两行 ①→④ 前缀段
  `clauses(old)==clauses(new) = True`（仅 ④ 追加例外段）。

**FR-CHAT-09 ①②③ 回归**：followState.test 18/18 + stream-follow-scroll 既有 5 例
（#173 ①–⑤ 含 40px 判据/打断/恢复/idle 红线）全绿。

### 4.2 #181 思考块三连

- **块内 mini-follow** ✅：`blockFollow` + pre scroll 监听（距底 = scrollHeight−clientHeight−scrollTop，
  阈值单源 `FOLLOW_THRESHOLD_PX` import 自 followState.ts——一个概念一个拼写）；程序滚动自标记
  `blockSelfScrollPending`（外层 selfScrollPending 同构）；四渲染钩子尾挂 `afterBlockRender()`
  （commitStable/renderTailText/renderFullFallback/renderPlainText）；块内 scroll 不冒泡 = 与外层
  天然正交（测试断言锚定）。
- **完成自动收回** ✅：`userExpandedLive` 仅流式在位 × 手动展开置位（expandWithMotion）；finalize
  （applyFinalPresentation）标记在位 → `collapseWithMotion()` 无条件收回（人类定夺不加阅读守卫）；
  用户完成前自收即清；**历史块零置位零收回**（isLive() 恒否——fromUiMessage 静态构造 timing.startAt
  为 null）；finalize 全量重放 = 旧视图整体替换（closed 默认）等价收敛。
- **重展开置顶** ✅：applyExpandScrollPlacement——流式在位锚块底 + 置跟随；已完成/历史块
  scrollTop=0 从头读；落位延迟到动画完成回调（正文「动画完成后落位」口径）。
- **高度动画** ✅：`animateThinkingHeight`（motion.ts）消费 #158 编排协议——门控关直调 done
  瞬间到位（#157 三层门控）；transitionend 校验 target+property（冒泡误判防）；兑底定时器
  THINKING_HEIGHT_ANIM_MS(200)+MOTION_EXIT_FALLBACK_MS(80)；pendingExits 登记（关开关在播
  直跳终态——applyHostMotionConfig :102 亲读消费）。`THINKING_HEIGHT_ANIM_MS = 200` 与
  tokens.css `--sd-motion-thinking-height-duration: 200ms` 双面互锚（#168 先例）；上限
  `--sd-thinking-max-height: 320px`（原字面收敛 token，视觉档值零变化）；summary 点击
  preventDefault 拦截 + 在途幂等（heightAnimInFlight）。
- **CSS 生成物与模块族双面一致亲证** ✅：`styles.css == concat(11 模块)` 逐字节等价
  （102512 bytes，node 单源序复算）；批 N concat 管线守恒回归绿（split-guard ②③④ 全绿）。
- **split-guard 重锚值亲数全对** ✅：main.ts 2630 / tokens.css 259 / messages.css 647 /
  styles.css 3756 / 六文件和 5224（2630+670+292+807+370+455 亲算闭合）——断言语义零放宽，
  pin 随批归因注记。
- **#129 组卡同口径** ✅：组卡成员例真实（2 toolcall 组卡形态 → 组体折入 thinking 成员点击
  展开拦截生效 + 历史置顶 + 零收回误伤三断言）。
- **12 例新测试** ✅：3（mini-follow）+ 3（收回）+ 4（动画门控）+ 1（CSS 静态锚）+ 1（组卡）。

### 4.3 #184 收束线轮位化

- **裁决扩容面授权口径亲证 ✅**：src/ 改动面严格限定两文件——`src/panel/messages.ts` 仅
  `UiMessage` 增可选 `toolTurn?: boolean`（**非新 union 成员**；config.locale/reduceMotion/
  prompt.imagePaths 成员扩字段先例注释在案）；`src/bridge/piBridge.ts` 仅 buildUiMessage 内
  翻译行（:1493 `if (message.stopReason === "toolUse") ui.toolTurn = true;`——**除该行与注释外
  零触碰**，diff 亲读）。
- **H2W/W2H 成员计数不变亲数 ✅**：判别 kind 清单基线↔交付逐项一致（HostToWebview 32 =
  32、WebviewToHost 30 = 30，python 全区间提取 + sort 比对 IDENTICAL）——协议面零新成员。
- **翻译单点双消费路径同源 ✅**：buildUiMessage 调用点仅两处——refreshHistory 权威重建
  （:936）与流式终稿 handleMessageEnd（:1267）。
- **is-settling 判据** ✅：finalize 判据行增 `&& !message.toolTurn`（messages.ts:1480）——
  toolUse 中间轮不挂；终轮 stop/length/error/aborted 照挂（行为例 + aborted 夹具双证）；
  历史重放零影响（liveStreamed 恒 false 既有路径不动）；#149 收养路径同判据行共源。
- **pi-ai StopReason 枚举亲读** ✅：`"pending" | "stop" | "length" | "toolUse" | "error" |
  "aborted" | "deferred"`。`deferred` 仅在调用方显式启用 deferred-responses 特性时产生——
  piBridge 零 deferred 引用（grep 亲证），本集成不可达；即便可达，deferred 非 toolUse
  中间轮，按终轮挂收束线语义可辩护。**非缺陷**。

### 4.4 协议纪律（git diff 基线..交付 -- src/panel/messages.ts）

仅 UiMessage 接口内 +8 行（注释 + 可选字段一行）——非 union 新成员，config 先例口径成立 ✅。

## 5. 变异自证（C 面——研发三向整复现 + 自创三向，全部亲做，逐轮 sha256 核证）

| 轮 | 变异 | 红面 | 还原核证 |
|---|---|---|---|
| M1 研发复现 | #180 摘除 main.ts 回声消费块（:2265-2270 注释+4 行） | stream-follow-scroll **3 红**（①②③ 全红，既有 5 例零红）——与研发自述红面精确一致 | sha256 `da46c4bc5c7b4b4f…` 双侧一致（**与研发自述哈希同值**）+ 复跑 8/8 绿 |
| M2 研发复现 | #181 摘除 messages.ts 收回调用行（applyFinalPresentation） | thinking-block-window **1 红**（「流式期展开 → finalize 自动收回」例）——精确一致 | sha256 `8e4d8f406473a2ff…` 双侧一致（同研发自述）+ 复跑 12/12 绿 |
| M3 研发复现 | #184 摘除 piBridge.ts 翻译行（:1493） | piBridge **1 红**（toolUse→toolTurn 断言例）+ aborted 例零红（70 绿）——精确一致 | sha256 `88e95bd5d474a9f2…` 双侧一致（同研发自述）+ 复跑 71/71 绿 |
| M4 自创 | #184 消费面：is-settling 判据回退前批形态（摘 `&& !message.toolTurn`） | motion-batchM4 **2 红**（结构锚 + 行为例）——消费面双重锚定成立 | sha256 一致 + 复跑 41/41 绿 |
| M5 自创 | #180 clearMessages 撤销行空转（等行数 no-op——隔离 split-guard 行数守恒干扰） | **0 红**（定向 15 绿 + 全量 96 文件 1373 例全绿）→ **R-1 覆盖缺口实锤** | sha256 `da46c4bc…` 一致 + 复跑 8/8 绿 |
| M6 自创 | #181 块内恢复判据死化（`blockFollow = false` 恒不打断恢复） | thinking-block-window **1 红**（「上翻停/回底恢复」例）——恢复判据有锚 | sha256 `8e4d8f40…` 一致 + 复跑 12/12 绿 |

三向研发复现的还原哈希与研发任务单自述哈希**前 16 位逐一同值**——研发变异自证非虚报的
强交叉证据。全部变异驻 /tmp 备份→改→跑→还原；终态 `git status --short` 空（工作树零污染）。

## 6. 对抗回归 + P-08（D/E 面）

**定向复跑全绿**：
- thinking-block-window 12/12（#181 全域）；
- stream-follow-scroll 8/8（#180 三例 + #173 既有五例）；
- piBridge 71/71（#184 两例 + 既有 69）；
- motion-batchM4 41/41（#159 完成收束域含 #184 重锚例 + 新行为例）；
- smooth-counter 17/17（**#176 计量弧/插值域**）；
- messages-flowtime 11/11（**#177 秒表域**——含 #163 Math.round 词形口径 + #164 退役锚
  回归，#181 改动面（ThinkingBlockView timing/finalize 路径）邻域零回退）；
- followState 18/18（FR-CHAT-09 ①②③ 域）。

**P-08**：`npm view @earendil-works/pi-coding-agent` → registry latest **1.12.0**
（2026-12-25 发布）；树内双锁 **1.8.0**（package.json:304 / lock:12 亲读）——升级窗口自
上轮（1.11.0）又加宽一跳，**既有观察项非本批义务**，如实登记。`npm audit` 双口径 0 ✅。

**外部漂移观察**：本批三张 Issue 状态 open（修复载体为本地提交，发版/关闭归后续批）。

## 7. 残差、观察项与处置建议

| 项 | 定级 | 处置建议 |
|---|---|---|
| R-1 clearMessages 撤销零测试锚 | 低危覆盖缺口 | 建议 #180 家族后续批补 1 行为例（发送→切会话→新会话回声不被陈旧标记消费）；实现已正确，不阻塞本批 |
| R-2 修订表行序 | 文档微瑕 | 下次 requirements 修订时顺手归位（v0.13 行移至表尾） |
| R-3 任务单 followState 例数误记（17 vs 实 18） | 文档微瑕 | 无需处置（仅自述计数） |
| ui-golden-dom #D-01 负载间歇红 | 既有观察项 | 基线复现在案非本批回归；维持 TASK-084/TASK-079 立项口径，归后续负载治理批 |
| pi-ai deferred 枚举值 | 不可达面 | 本集成未启用 deferred-responses；若未来启用需 revisit 终轮口径 |
| CHANGELOG / FR 追溯表 | 既定移交 | 任务单 §5 留痕在案（发版批承载），非本批义务 |

## 8. 关键计数汇总

门禁：tsc 0 / build OK / unit **96 文 1373** / integration **8 文 48**（负载敏感项基线同面）/
裸跑 **104 文 1421** / audit 双 0。协议面：H2W 32 = 32、W2H 30 = 30（零新 union 成员）；
src 改动面 = 恰 2 文件（+5/+8 行）。测试净增 = **+18**（12 新文件例 + 3 #180 例 + 2 #184
例 + 1 motion 重锚例；95→96 文件、1355→1373 例算术自洽）。变异 6 向（3 复现全红 + 自创
5 红 1 空转缺口实锤）。requirements v0.12→v0.13 四件套齐 + ①②③ 逐字零触碰。还原核证
sha256 六轮双侧一致，工作树终态零污染。

**结论：批 O1 交付（f6c0e49）独立核验 PASS。**
