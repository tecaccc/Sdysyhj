# TASK-022 ｜ 消息流视觉优化立项——思考块头部精简 + 工具卡图标 SVG 化（Issue #47，type:feature）

> 来源：人类指令（2026-12-18 会话续：新建会话诊断后追加两项 UI 优化诉求，先整理方案经人类确认「可以，提交ISSUE」）。
> 性质：**需求输入落地**（本任务只创建 Issue #47 与本留痕，零运行时代码变更、不发版；实现走流水线派发）。
> 平台写通道：REST 直写回退（github-operations.md §2.4）；身份核对沿 TASK-021 会话已核（tecaccc，与 remote owner 一致）；创建 HTTP 201。

## 1. 需求内容（Issue #47 正文固化）

两项诉求（单批次交付，同一视觉体系）：

1. **思考块头部精简为工具卡同构**：现状 `▸ ▸ 💭 thinking…` 四元素叠加（原生 `<summary>` disclosure marker + 手写字面量 `▸` + 💭 emoji + 英文标签）。根因：`.thinking-summary` 纯文本节点且未用 `display:flex` 覆盖（工具卡 `.toolcard-head` 用 flex 抑制了原生 marker——干净的原因）。方案：icon+label+snippet 三段 span 同构 toolcard-head、删字面箭头、flex 化抑制原生箭头、中文标签、finalize 态填首行摘要（ellipsis）、流式态「思考中…」（status-running 黄）；`<details>` 折叠行为与 FR-CHAT-03 不动。
2. **工具卡图标 🔧 → 内联 SVG 扳手**：emoji 在 12px 下跨平台渲染差、不随主题变色、基线不齐。方案：扳手轮廓 stroke SVG（currentColor + opacity 0.85 + 13×13 flex 居中，与发送按钮同视觉语言）；思考块同步换气泡轮廓 SVG 统一体系；备选 `>_`/`</>`（须保 SVG+currentColor 规格）。

验收要点（详见 #47）：思考头部零箭头、两态正确、折叠行为不变、图标 SVG 主题自适应、既有测试零红（现有单测对 summary 文本/图标零断言，已核对）+ 新增 finalize 态/SVG 节点断言。边界：不动 thinking rAF 性能契约（messages-render-budget.test.ts）、不动工具卡状态图标与 #36 定宽布局、不引图标字体（CSP 不动）。

## 2. 平台操作留痕（github-operations.md §2.4/§6 对齐）

- 写前动作：密钥扫描 issue 正文（`sk-…/ghp_…/AKIA…` 模式 0 命中）；去重沿 TASK-021 会话既有检索面（本议题为全新视觉优化项，与 #46 新建会话反馈无重叠）；
- 写操作：POST /repos/tecaccc/Sdysyhj/issues → **HTTP 201，Issue #47**（state=open，labels=[type:feature]）；
- URL：https://github.com/tecaccc/Sdysyhj/issues/47
- 最小写入：仅创建 1 条 Issue（title+body+type:feature）；未动既有 Issue/标签/评论（分诊 agent:todo 留巡检/总调度流程）；
- 凭据纪律：token 取 mcp.json github 服务（未回显、未落盘、未入正文）。

## 3. 关联

- 视觉先例：发送按钮内联 SVG（src/panel/chatPanel.ts）；工具卡定宽布局 #36（CLOSED，agent:done）；
- 同会话前置：TASK-021 / Issue #46（新建会话反馈，本仓另一独立交付面）。

## 4. 状态

- Issue #47 已创建（open，type:feature），待巡检分诊纳入流水线后转任务派发；
- 实现批次建议：单批次覆盖两项（同文件 webview/render/messages.ts + styles.css，同一视觉体系）。

## 5. 进度日志

- 2026-12-18 会话 A（人类指令驱动）：现状定位（messages.ts:155/:202 + styles.css flex 机制对照）；方案整理（三段式头部/SVG 图标规格/备选）；人类确认后密钥扫描 + REST 直写创建 Issue #47；本任务单留痕 + commit。
