# TASK-021 ｜ 新建会话 10s 无反馈——根因诊断与治标方案立项（Issue #46，type:feature）

> 来源：人类指令（2026-12-18 会话：先诊断「点新建会话要等好一会」根因，后指令整理治标方案并按 github-operations.md 提交 Issue）。
> 性质：**诊断 + 需求输入落地**（本任务只创建 Issue #46 与本留痕，零运行时代码变更、不发版；后续实现走流水线派发）。
> 平台写通道：REST 直写回退（github-operations.md §2.4——本环境 MCP issue_write 为 App UI 表单不可提交；身份核对 `tecaccc` HTTP 200；创建 HTTP 201）。

## 1. 诊断结论（2026-12-18 实测）

**耗时主体在 pi 子进程侧 `new_session` RPC（10–12.5s），触发器 = pi 用户级 MCP 配置中 github 远程服务器（api.githubcopilot.com）**；本仓库自身问题为「等待期零 UI 反馈 + 无防重入」，为治标交付范围。

| pi 用户级 MCP 配置 | `new_session` RPC 耗时 |
|---|---|
| github + assistant-ui（用户当前） | 10–12.5s |
| 仅 github | ~9.2s |
| 仅 assistant-ui | ~0.18s |
| 无远程 MCP 服务器 | ~0.12s |

因果链（逐级实证）：
1. pi `new_session` = teardown（`session_shutdown`、MCP 断连）+ 整体重建 runtime（扩展模块重 import、settings/skills 重载）+ `session_start` 重新激活扩展；
2. pi-mcp-adapter 在 `session_start` 重初始化 MCP——github 服务器工具列表缓存条目 `ttlMs: 0`（服务端声明不许缓存）→ **每次新会话必真实重连 + 重拉 tools/list（45 工具）**；assistant-ui 缓存有效走懒连接；
3. 本机到该端点新建 HTTPS 连接 ~2.5–3s/次（DNS ~1.4s + TLS ~1s），MCP 握手多往返；CPU profile 25s 窗口 22s idle（纯网络等待）；
4. pi `bindExtensions` await `session_start` 处理器 → RPC 响应阻塞至重连完成；
5. 诊断方法：`pi --mode rpc` 直连计时 ×3、CPU profile（--cpu-prof）、`ss -tnp` 连接时间线、`PI_CODING_AGENT_DIR` 隔离对照实验（4 组，用户真实配置全程未被改动，实验副本即弃）。

本仓库侧次因（Issue #46 交付范围）：`webview/main.ts` btn-new 点击仅 post 无反馈；`PiBridge.newSession()` 串行 4–6 个 RPC 往返（后几个毫秒级）全程静默；`session_reset` 到达才 clearMessages；无 in-flight 防重入。切换会话（switchSession）同根因同表现。

## 2. 治标方案（Issue #46 正文固化）

1. **即时反馈**：btn-new 点击立即 disabled + toast「正在新建会话…」（可选消息区占位；`session_reset` 权威收敛天然覆盖）；
2. **防重入**：宿主层 in-flight 标志，`new_session` 在途忽略重复消息（建议同覆盖 switch/refresh 入口）；
3. **失败恢复**：失败路径重放 `history_loaded`（`getUiMessages()` 快照通道已存在）或保守版仅撤占位——二选一研发定夺；
4. 边界：不动 RPC 顺序/超时、不动 pi 配置、不引入新会话语义。

验收要点（详见 #46）：点击 <100ms 可见反馈；在途重复点击零二次派发（单测 fake bridge 计数）；成败两路收敛一致；FR-SESS 既有测试零回归。

## 3. 平台操作留痕（github-operations.md §2.4/§6 对齐）

- 通道：REST 直写回退（MCP issue_write 表单不可提交为既有实证，§2.4）；凭据取 mcp.json github 服务 token（未回显、未落盘、未入 Issue 正文）；
- 写前动作：去重检索（`search_issues`「新建会话/new session/慢/slow」0 命中）；密钥扫描 issue 正文（`sk-…/ghp_…/AKIA…` 模式 0 命中）；身份核对 GET /user → `tecaccc`（与 remote owner 一致，HTTP 200）；
- 写操作：POST /repos/tecaccc/Sdysyhj/issues → **HTTP 201，Issue #46**（state=open，labels=[type:feature]）；
- URL：https://github.com/tecaccc/Sdysyhj/issues/46
- 最小写入：仅创建 1 条 Issue（title+body+type:feature），未动既有 Issue/标签/评论（分诊 agent:todo 等留巡检/总调度流程）。

## 4. 状态

- Issue #46 已创建（open，type:feature），待巡检分诊纳入流水线后转任务派发；
- 治本方向（环境侧，不在 #46 范围）：面板用不到 github MCP 工具时从 pi 用户级 mcp.json 移除该服务器（→ ~0.2s）；或网络加速（DNS 占 ~1.4s）——需人类决策后另行处理。

## 5. 进度日志

- 2026-12-18 会话 A（人类指令驱动）：根因诊断（RPC 计时/CPU profile/连接时间线/隔离对照四组）；治标方案整理；去重检索 + 密钥扫描 + 身份核对；REST 直写创建 Issue #46；本任务单留痕 + commit。
