# TASK-025 ｜ Issue #46 新建会话即时反馈与防重入批次落地（人类裁决「逐一解决」，UI 批次第 1 项）

> 来源：TASK-025 派发（Issue #46 = 治标方案立项 TASK-021 的落地批次；Issue 正文 = 完整需求规格——根因/方案/验收标准/边界四节，以其为权威）。
> 性质：**感知层改进（治标）**——本批不动 RPC 顺序/超时、不动 pi 配置、不引入新会话语义（Issue #46 边界节钉死）。
> 写权限（纪律）：`webview/main.ts`、`src/panel/chatPanel.ts`、`src/bridge/piBridge.ts`、`test/`（新增+必要调整）、`docs/tasks/TASK-025*`；禁改 `webview/render/messages.ts` 与 `webview/styles/styles.css`（#47/#48 域，避免批次交叠）；不 commit；禁平台操作；预算 90 分钟；#D-11 教训执行（改造后过全量门禁，见 §3/§4）。
> 执行者：研发 Agent（worker 子代理，fresh context）；2026-12-18 执行。

## 1. 方案落地（Issue #46 方案节四项交付）

### 1.1 即时反馈（webview/main.ts）

- **btn-new 点击即时**：`newBtn.disabled = true` + toast「正在新建会话…」（既有 showToast 通道，4s 一次性自动消失——§4.7 toast 通道语义不变）+ 消息区占位条「正在新建会话…」（`#new-session-pending`，复用既有 `.toast` 条样式——styles.css 属 #47/#48 域本批禁改，占位条零新增 CSS）。三项均为**同步 DOM 写入**：点击返回点即用户可见，无任何事件循环回合（「点击 <100ms 可见」验收的最强形式；集成测试同步断言 + Date.now 差值双证，见 §2）。
- **乐观占位为叠加不清场**：占位条 append 到 `#messages-col`，旧消息保留——清理只由 `session_reset`/`history_loaded` 的权威 `clearMessages()` 执行（Issue #46「session_reset 权威 clearMessages 天然覆盖——建议做」口径，已做）。
- **复位三挂钩**（`endNewSessionFeedback`：按钮恢复 + 撤占位引用，唯一收敛点）：
  - 成功：`session_reset`（clearMessages 已清占位条，此处撤引用 + 复位按钮）与 `history_loaded`（成功路径兜底——含崩溃自动重启后的历史重放）；
  - 失败：`error`（chatPanel guard 通道的错误卡片到达即复位；消息列表**不动**）。
- **防重入第一道（webview 侧）**：点击处 `if (newBtn.disabled) return`——jsdom `.click()` 可穿透 disabled（实测），生产浏览器 disabled 本身不激活，此处兼容兜底。

### 1.2 防重入（src/bridge/piBridge.ts，宿主权威层）

- `sessionOpInFlight` 在途标志 + `beginSessionOp(op)/endSessionOp()` 门：**同一标志覆盖 new_session / switch_session / refresh_session 三入口**（newSession/switchSession/reloadHistory 方法入口共用）；在途期间重复触发一律吞并——记 debug 日志（`忽略重复{op}请求：会话重建操作在途（Issue #46 防重入）`），**零二次 RPC 派发**（吞并是丢弃不是排队）。
- 复位走 `try/finally`：**成功/失败两路径均复位**（RPC 拒绝 → 错误原样上抛 → chatPanel guard 承接 → error 卡片，finally 保证标志不死锁）。
- 选 piBridge 而非 chatPanel 的理由：单一咽喉覆盖全部入口（webview `new_session` 消息、命令面板 `sdysyhj.newSession`、hostActions 会话历史切换 `switchSession`、横幅刷新 `refresh_session`），chatPanel 本批零改动（写权限内但无需触碰）。

### 1.3 失败恢复一致性（src/bridge/piBridge.ts，保守版②——研发定夺）

- **定夺：保守版②**（占位不清消息列表，失败仅撤占位 + 复位按钮），不选①（重放 history_loaded）。理由：既有代码序天然满足②——权威 `uiMessages` 仅在 `new_session`/`switch_session` RPC **成功后**清空（本批加注释钉死该口径）；RPC 失败时宿主快照与 webview 视图均保持旧消息，二者天然一致，重放 history_loaded 只会造成同内容闪烁重渲染（无信息增量）；失败时唯一需要收敛的是 webview 反馈态（撤占位 + 复位按钮），`error` 钩子已覆盖。
- 验收标准逐条（集成测试 §2 证据）：错误卡片可见（guard → error 卡片，含「新建会话失败：{RPC 错误}」可读文案）✓；按钮复位 ✓；消息区不空屏（旧消息保留）✓。
- 边界（既有语义保持，非本批改动）：RPC 成功但 get_state/get_messages 局部失败时 refreshState/refreshHistory 内部吞错 + warn（成功口径继续走 session_reset/history_loaded），与改造前行为一致。

## 2. 新增单测（既有 FR-SESS 系零回归——全量绿 + 零计数变化外零改动）

**单元（test/unit/piBridge.test.ts，+5 用例，「Issue #46：会话重建操作防重入与失败复位」describe）**：

| 用例 | 断言面 |
|---|---|
| 防重入（fake 调用计数） | newSession 在途（newSessionGate 手动门，无时钟）时三次调用收敛为一次派发（`fake.newSessions === 1`）+ debug 留痕；成功后复位可再派发（`=== 2`）且 session_reset 照发 |
| 失败复位 | newSessionError 注入 → 错误原样上抛（guard 通道承接）+ 标志复位后下次调用恢复派发 |
| 失败恢复一致性（保守版②） | RPC 失败后 `getUiMessages()` 与失败前逐字相等（消息区不空屏的宿主侧基线） |
| 同标志覆盖 switch/refresh | newSession 在途时 switchSession/reloadHistory 均吞并（switchSessions 空、无新增 history_loaded、无「会话已刷新」toast）；完成后恢复派发 |
| 互斥对称面 | switchSession 在途时 newSession 吞并；完成后恢复 |

**集成（test/integration/ui-golden-dom.test.ts，+2 用例，「Issue #46」describe；复用该文件既有 mountClassicPanel 冻结 bundle 链路 + 既有 wrapClient 注入点——不另起新测试文件，避免两个文件并发各自 execFileSync 构建 media/main.js 的读写竞态）**：

- new_session 注入包装（R-31 wrapClient 同口径先例）：真实 fake-pi 子进程链路原样，仅 new_session 面可控——派发计数 / 600ms 在途窗口（真实 10–12.5s 压缩模拟）/ RPC 拒绝注入。
- 成功路径：点击同步断言 disabled + 占位条 + toast（`Date.now() - t0 < 100`）→ 在途二次点击（webview 第一道：`sent` 面恰 1 条 new_session）+ 二次 post（宿主权威：包装计数不增）→ session_reset 后按钮复位/占位清场/消息区权威清空（0 条）/成功 toast；全程计数 === 1。
- 失败路径（保守版②）：error 卡片可见（含可读错误文案）+ 按钮复位 + 占位条撤除 + 消息列表保留（2 条不空屏）+ 计数 === 1。

**测试基建必要调整**：test/helpers/fake-rpc-client.ts 增 `newSessionGate/newSessionError/switchSessionGate` 三注入字段（派发点计数 + 在途/失败注入）；test/unit/rpcClient.test.ts `flush()` 定序化（见 §4.1）。

## 3. 门禁全绿（#D-11：改造后过全量门禁）

| 门禁 | 命令 | 结果 |
|---|---|---|
| typecheck | `npx tsc --noEmit` | exit 0 |
| unit | `npx vitest run test/unit` | 22 文件 / **215** 用例全绿（210+5） |
| integration | `npx vitest run test/integration` | 8 文件 / **48** 用例全绿（46+2） |
| 裸跑 | `npx vitest run` | 30 文件 / **263** 用例全绿（256+7） |
| 稳定性 | 裸跑连跑 15 次 | **15/15 全绿零抖动**（改造初期 2/18 跑红，根因与修复见 §4.1） |
| CI 形态自查（#D-11） | 改造面亲读 | 零新增本地文件依赖：新增测试均在既有文件内（无新测试文件/无 fs 读取面）；rpcClient flush 改造为进程内 setImmediate 定序，无路径/环境依赖 |

## 4. P-10 变异自证与门禁跑红根因（如实留痕）

### 4.1 全量门禁 2/18 跑红：test/unit/rpcClient.test.ts「事件分发到 onEvent」既有竞态（非本批语义面）——缺陷登记 **#D-12**（索引见本地 development-guidelines 附录;本节即其详案载体，token 在册供 CHANGELOG/P-13 门禁溯源）

- **现象**：本批改造后全量跑 18 次中 2 次该用例红（断言缺 `agent_settled`）；该用例与本批改动零代码耦合（文件/被测/依赖均未触碰——rpcClient.ts/jsonl.ts/fake-child-process.ts 全不在改动面），纯负载敏感竞态：`flush()` 纯 10ms 定时器 vs `agent_settled` 经 stderrDrainBarrier 双 setImmediate 链**跨两个事件循环迭代**才派发——CPU 过载（本机 4 核 × 30 并发 worker）下进程被抢占 ≥10ms 时，flush 定时器可先于第二枚 setImmediate 到期（「U+2028/U+2029 不破坏帧」用例同构暴露面）。净树对照：0/38 全量 + 0/75 单文件 + 0/6 加压全量未复现（窗口为微秒级，命中靠调度运气）。
- **处置（test/ 必要调整，最小面）**：`flush()` 先跨两个 check 阶段（双 setImmediate，与屏障链同构）再保留原 10ms 等待——屏障链确定完成后才断言；其余同步/微任务路径（响应解析/非屏障事件/stderr 行缓冲）语义不变（全文件 13 用例逐用例核对 flush 依赖面后改造）；「请求超时拒绝」用例不依赖 flush（requestTimeoutMs 自持）。修复后 15/15 全量绿。产品代码零改动。

### 4.2 判别力变异自证（改造后测试对实现回归必红；/tmp 备份→变异→跑→还原，零残留）

| 变异 | 门禁结果 | 红点 |
|---|---|---|
| M1：piBridge `newSession` 防重入守卫移除 | 红（3 failed / 59 passed，test/unit/piBridge.test.ts） | 防重入计数 / switch-refresh 覆盖 / 互斥对称三用例 |
| M2：webview 点击处 `beginNewSessionFeedback()` 移除 | 红（2 failed / 8 passed，ui-golden-dom） | 成功/失败两路径的即时反馈同步断言 |
| M3：webview `error` 钩子 `endNewSessionFeedback()` 移除 | 红（1 failed / 9 passed，ui-golden-dom） | 失败路径复位（按钮/占位条）断言 |
| 还原（零变异） | 全绿（62/62 单元 + 10/10 集成） | 基线复绿 |

## 5. 断点与移交事项（总调度域）

- **Issue #46 闭环回写**：本单为批次落地留痕；#46 状态翻转/TODO 归档/CHANGELOG 发版动作属总调度随批处理（不发版、不 commit、禁平台操作——本批零执行）。
- **§4.1 既有竞态披露**：rpcClient.test.ts flush 竞态根因为 stderr 排空屏障（缺陷#2 修复）的跨迭代 setImmediate 链与纯壁钟 flush 的时序错配，本批已定序化修复（test-only）；若后续复现同族跑红（如「U+2028」用例在更低配机器），flush 定序化即既有修复面，无需重查本批。
- **治本方向（Issue #46 域外，维持 TASK-021 §4 口径）**：面板用不到 github MCP 工具时从 pi 用户级 mcp.json 移除该服务器（→ ~0.2s）或网络加速（DNS ~1.4s）——需人类决策后另行处理。
- **本批未触碰面**（写权限内但无需改动，零 diff）：src/panel/chatPanel.ts（防重入选 piBridge 单咽喉，§1.2）；webview 占位条未加新 CSS（styles.css 禁改域，复用 .toast 条样式）——若后续批次（#47/#48 域解冻）需要占位条专属视觉，可加 `.new-session-pending` 样式类，DOM 结构已预留 id。
- 下轮回验入口：①三变异探针复测（§4.2 表）；②`git grep "sessionOpInFlight\|beginSessionOp"` 三入口接线；③裸跑 263 计数。
