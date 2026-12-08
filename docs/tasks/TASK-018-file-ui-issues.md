# TASK-018 ｜ 用户报障 Issue 提交流水线（#35 流式渲染 / #36 工具卡宽度）

> 来源：**人类指令（2026-12-08）**——用户实测发现 2 个 UI 问题，要求整理发布为 GitHub Issue
> 性质：平台层 Issue 提交（intake 留痕）；修复派发属后续流水线，本单只记录提交动作闭环
> 通道：按 `DevelopmentGuidelines/github-operations.md` §2.4 **REST 直写回退通道**（MCP `issue_write` 在本终端为 App UI 表单死端，2026-11-27 实证固化；上轮误走 MCP 表单 2 张作废零提交，本单为通道纠正后重发）

## 1. 提交记录（REST 直写，2026-12-08 23:0x +0800）

| Issue | 标题 | 标签 | 状态 |
|---|---|---|---|
| [#35](https://github.com/tecaccc/Sdysyhj/issues/35) | 回复 Markdown 流式输出不平滑：一次吐出一整块，而非逐字往外吐 | `type:bug` `agent:todo` | open |
| [#36](https://github.com/tecaccc/Sdysyhj/issues/36) | 工具调用卡片宽度不一致：有时一整行铺满，有时只有半截 | `type:bug` `agent:todo` | open |

- 提交后经 MCP `list_issues`（state=OPEN）回验：两单在位、标签正确（读操作按 §2.2 优先 MCP）。

## 2. 缺陷单（随单登记，编号续接干净序列 #D-08——遵循 R-27/R-28 教训，不造序列外幻影编号）

- **#D-09 ｜ P2 ｜ FR-CHAT-09 ｜ Markdown 正文流式输出顿挫**：`webview/render/messages.ts` `TextBlockView.scheduleRender()` 300ms `setTimeout` 节流 + 对整个 buffer 全量 `marked.parse` 后 `innerHTML` 整体替换 → delta 攒批整块上屏；`ThinkingBlockView` 为 rAF（≈16ms）按帧合批，两处节流粒度不一致为观感差异直接原因。修复方向：rAF/50~100ms 节流或尾块轻量增量渲染；注意 `test/unit/ui-budget.test.ts` 相关锚点同步。
- **#D-10 ｜ P2 ｜ FR-CHAT-04 ｜ 工具调用卡片宽度不一致**：`webview/styles/styles.css` `.message-assistant` 的 `align-items: flex-start` 使 `.message-body` 横向 shrink-to-fit（`max-width: 100%` 仅上限），`.toolcard` 为 `width: auto` 块级 → 卡片宽度随 args/summary 内容长短漂移。修复方向：`.message-assistant .message-body { width: 100% }` 或 `.blk-toolcall { align-self: stretch }`；修复后复查 `.toolcard-summary` ellipsis 表现。

## 3. 纪律自查

- 凭证：token 取 `~/.pi/agent/mcp.json` 内存变量直传 Authorization，未回显、未落盘（§2.4/§6.1）；
- 密钥扫描：两单正文仅含仓库相对路径与代码引用，无 `sk-`/`ghp_`/`AKIA` 等模式（§6.2）；
- 最小写入：仅创建 2 条 Issue + 各打 2 标签，无批量清扫（§6.4）；
- 本单为平台写操作留痕 + commit（§2.4 留痕纪律）。

## 4. 进度日志

- 2026-12-08 23:0x 总调度：人类指令立项；MCP 表单通道作废后经 REST 直写创建 #35/#36，MCP 读回验在位，本单留痕。
