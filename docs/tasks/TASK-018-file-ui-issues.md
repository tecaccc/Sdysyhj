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
- 2026-12-09 13:3x 总调度：**人类裁决转呈（经人机会话）**——「告诉主 Agent，解决这些问题」，对象 = 当时 open 三单 #37(R-35)/#38(R-36)/#39(R-37)（第 24 轮审查回流，#35/#36 已由 v0.1.15 闭环）。转达通道 = Issue 人类裁决评论（通道 B，`github_add_issue_comment` 直写，每小时巡检回读平台实况即达主 Agent）：[#37](https://github.com/tecaccc/Sdysyhj/issues/37#issuecomment-7541398452) / [#38](https://github.com/tecaccc/Sdysyhj/issues/38#issuecomment-7541397511) / [#39](https://github.com/tecaccc/Sdysyhj/issues/39#issuecomment-7541397738)，各附处置要点。注：`.pi-loop.json` 外部注入不可靠（P-11 陈旧内存态覆写实证），未走该通道。

## 5. 修复批次（#D-09/#D-10，2026-12-09，修复方向经 Issue 正文根因分析 + 任务单 §2 批准）

### 5.1 #D-09 / Issue #35（流式正文平滑）

- **改动**：`webview/render/messages.ts` `TextBlockView` 节流粒度 300ms `setTimeout` →
  `requestAnimationFrame`（与 `ThinkingBlockView` 对齐）：连续 rAF 合批天然实现（每帧至多一次
  整 buffer 全量 marked.parse 重排——全量重排保留，未做超范围增量渲染）、首帧即时；
  `finalize` 对应改 `cancelAnimationFrame`；buffer 有新 delta 必排帧（rAF 回调空转时无渲染可接受，
  禁跳过渲染语义由「句柄空则必调度」保证）。
- **测试策略**：①jsdom 无原生 rAF——集成面 `test/integration/ui-golden-dom.test.ts` 既有
  rAF polyfill（mount 时注入 `window.requestAnimationFrame`）本就覆盖冻结 bundle 全部合批路径，
  本次仅更新其注释（正文路径现也依赖，单测面指针）；②`test/unit/ui-budget.test.ts` 复查无
  300ms 锚点（仅 bundle 字节预算，无需更新）；③新增 `test/unit/messages.test.ts`（jsdom +
  可控帧队列 shim，不推进真实时钟）：四契约断言——首帧即时不早于帧回调 / 同帧多 delta 合批 /
  帧后新 delta 必再调度 / finalize 后残留帧不污染终稿。变异自证：临时回退 300ms setTimeout
  跑该测试，①②③必红（判别力实证），验证后源已还原。
- **门禁**：typecheck ✔ / esbuild ✔ / unit 19 文件 197 绿（193 + 新增 4）/ integration 46 绿
  （数量不变）/ 裸跑 vitest 27 文件 243 绿（239 + 4）。

### 5.2 #D-10 / Issue #36（工具卡宽度统一，方案 1）

- **改动**：`webview/styles/styles.css` `.message-assistant .message-body` 由
  `max-width: 100%`（仅上限，shrink-to-fit 仍在）改为 `width: 100%`（定宽）。`.message`
  为纵向 flex 容器填满 960px 居中列，正文与 `.blk-toolcall`/`.toolcard` 统一同列宽：短内容
  卡片不再半截，长内容照常占满。**未用方案 2**（`align-self: stretch` 仅拉卡不拉正文，
  正文 shrink-to-fit 残余仍在）。
- **`.toolcard-summary` ellipsis 复查（人工核验声明，jsdom 无布局引擎、仓库无 CSS 断言面）**：
  `.toolcard-head` 为 flex 行，summary `flex:1 + overflow:hidden`（flexbox 规定 overflow 非
  visible 时自动最小尺寸为 0，可收缩）+ `white-space:nowrap; text-overflow:ellipsis`——定宽
  卡片下长 summary 照常截断出「…」；`.toolcard-status` `flex-shrink:0` 不受挤压。短内容
  卡片满宽不再半截。用户侧 `.message-user .message-body`（85% 右对齐气泡）不变。

### 5.3 遗留与纪律

- 遗留（下批顺带，注释级）：`webview/main.ts:99` 注释短语「正文 300ms 合批」已过时（现两处均
  rAF）；行为无影响（描述的 MutationObserver 渲染点机制不变），该文件不在本批次写权限内。
- 写权限遵守：仅改 `webview/render/messages.ts`、`webview/styles/styles.css`、
  `test/integration/ui-golden-dom.test.ts`（注释）、新增 `test/unit/messages.test.ts`、本任务单；
  未 commit、未平台操作；构建产物 dist/ media/ 均为 gitignore 路径（无暂存）。
- 2026-12-09 11:0x 研发交付(6d14503e):rAF 节流 + 定宽,197/46/裸跑 243 全绿;验收 PASS → e140193
- 11:1x 独立核验 PASS(report-t018:变异自证三断言必红 + rAF 路径双向探针实证)
- 11:2x 发版 v0.1.15(669b93f + tag;步骤 6.5 对端核对执行:pi 零跳变/audit 0);11:3x **双通道确认**(Release run 48218872935 + GitHub Release v0.1.15 附 vsix);**#35/#36 关闭 completed+agent:done**(#35 附 R-37/#39 性能精化后续注记)。**TASK-018 闭环**
