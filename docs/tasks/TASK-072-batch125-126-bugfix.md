# TASK-072 ｜ BUG 双连：#125 报错双通道去重 + #126 弹层背景终端兜底（缺陷修复流水线）

> 立项：Issue #125（人类反馈「报错会出现两边……弹出提示的可以去掉」）/ #126（人类反馈「报错后模型选择页面会变为透明色，几乎肉眼不可见」）。两 Issue 正文为权威——无 token 公共 GET 复核全文亲证（`api.github.com/repos/tecaccc/Sdysyhj/issues/125|126`，2026-12-24）：#125 含 Playwright 注入 stopReason=error 双面取证 + FR-CHAT-07 基线/#D-03 分层分析 + 三点实施要点（研发必读）；#126 含五组对照表（①无变量宿主基线透明→④报错未 settle 叠 0.62→⑤玻璃主题 0.15 直通）+ 双成因定档 + 三点建议修向。
> 研发：研发 Agent（fresh context）；无 git commit；无平台写操作；预算 60 分钟（双 BUG 微中件）。
> 编号防撞亲证：开工 `grep -rn TASK-072` 全仓零命中亲证后启用。

---

## §1 #125 报错双通道去重（弹出错误卡退役面）

**根因（Issue 正文亲读）**：`piBridge.ts handleMessageEnd` stopReason=error 双写——①`ui.errorMessage` 随 `message_final` 渲染消息内 `.message-error` 行；②`emit("error")` 经 chatPanel 全量转发 → `case "error"` → `showError()` 弹出 `.error-card`。同一错误两份并存。FR-CHAT-07 基线「异常在聊天区展示可读信息与修复指引」聊天区单通道即满足；#D-03 分层下模型运行错误（重试/换模型即可化解）不属需消除卡的用户行动面。

**修向裁决（亲读后注记）**：Issue 实施要点建议桥接侧撤 `emit("error")`（含 endNewSessionFeedback 移入 message_final）——桥接/协议域在本研发批写权限外，且该要点自注「直接砍事件会误伤」（case "error" 还承载新建会话复位/压缩 busy 收敛/设置写失败镜像三面）。本修向取 Issue 授权的「自主重设计」子选项：**webview 消费侧去重**——`case "error"` 以文本契约前缀 `模型返回错误：`（piBridge :1273 字面，case "toast" 压缩文案同源锚定口径）识别运行错误事件：**弹出卡退役**（hint 暂存），其余错误源（压缩/设置写/新建会话 RPC 失败、子进程崩溃——无消息流内对应物）照常入卡；三复位面（endNewSessionFeedback/compaction/settings 镜像）在守卫**之前**原位执行零触碰（无需移入 message_final）。**render 错误行面裁决注记**：Issue 实施要点明确授权「hint 并入消息内错误行（title 悬浮或 muted 次行）」——本批择 **muted 次行**子选项，经 `message_final` 终稿后处理注入（`applyRunErrorHint`：暂存 hint → `.message-error` 行后插 `.message-error-hint` 次行），**render/messages.ts 零触碰**（协议域/hostActions/piBridge 亦零改动）。FR-CHAT-07 修复指引不随卡退役弱化——hint 全文并入消息流内可见次行（历史重放无 error 前驱不挂 hint，错误行本体照常在位）。

| 改动 | 文件:行 | 内容 |
|---|---|---|
| 双通道去重段（契约前缀 + hint 暂存 + 次行承接函数） | `webview/main.ts:753-788` | RUN_ERROR_PREFIX 契约常量 + pendingRunErrorHint 暂存 + applyRunErrorHint（一次性消费 + 无 errorMessage 终稿防御清场） |
| `case "error"` 前缀守卫 | `webview/main.ts:2805-2809` | 运行错误事件 → 卡退役 + hint 暂存（三复位面前置执行不动） |
| `case "message_final"` 双分支 hint 注入 | `webview/main.ts:2757/2762` | finalize/append 两路径先于滚动决策注入（次行高度计入跟随面） |
| hint 承接行样式 | `webview/styles/styles.css:727-731` | `.message-error-hint`（fg-muted + font-sm + space-xs） |

**验收对照**（Issue 验收口径 1/2）：注入 stopReason=error 双写对 → `.message-error` 恰 1 + `.error-card` 恰 0 + hint 次行在位；非运行错误源（插话失败等）→ 卡照常 role=alert + 卡内 hint。

## §2 #126 模型弹层背景近乎透明（双成因双修）

**根因（Issue 五组对照亲读）**：**A** `--sd-popover-bg` 链无终端硬兜底——`--sd-bg: var(--vscode-sideBar-background, var(--vscode-editor-background))` 全链无字面色值，宿主变量全缺位 → guaranteed-invalid → background 归 transparent（**基线即有非报错态专属**，#84「fallback 非透明」宣称与实现脱节）；**B** 玻璃类主题 `editorWidget.background` 自带低 alpha（0.15 直通近乎隐形）。报错观感关联 = 错误卡 hint「请更换模型后重试」引导至模型菜单 + 未 settle 窗 `.model-menu.running` 叠 0.62（B-⑨ 刻意等待态，Issue 明示研发裁量——**本批保留**：菜单行 aria-disabled 锁定面在位，0.62 为正交既有语义非本单成因）。

| 改动 | 文件:行 | 内容 |
|---|---|---|
| 成因 A：链尾硬兜底（Issue 建议修向 1 原文） | `webview/styles/styles.css:71` | `--sd-bg: var(--vscode-sideBar-background, var(--vscode-editor-background, #1e1e1e))`——仅两宿主变量均缺席触发，正常主题零影响；`--sd-popover-bg` 传递链（:79）零改动经此获得终端兜底（#84 注释块随批归因更新 :77） |
| 成因 B：boot alpha 地板（Issue 建议修向 2 原文） | `webview/main.ts:789-887` | parseCssColor（hex3/4/6/8 + rgb/rgba 逗号/空格/斜杠 alpha + transparent；空值/hsl/color() 等罕见形态保守 null 不覆写）+ compositeColorOver（source-over 标准合成式）+ popoverAlphaFloorValue（阈值 0.9：alpha ≥ 阈值/不可解析 → null 零覆写；低 alpha → 「合成于 --sd-bg」实色值，bg 不可解析 → 链尾硬兜底色 rgb(30,30,30) 承接） |
| boot 接线 | `webview/main.ts:2966` | `applyPopoverAlphaFloor()`——读 computed 双 token，按裁决 inline 覆写 `--sd-popover-bg`（弹层家族单一真源 → 一次覆写六面全族生效：model/cmd/file/send-mode/sessions 菜单 + usage 卡） |

**验收对照**（Issue 验收 1~4）：①无变量宿主 → 链尾 #1e1e1e 实色（alpha 1）；⑤玻璃 0.15 → 合成实色 `rgb(31,31,31)`（≥ 0.9）；②③正常 Dark+ → 零覆写零回退；④家族六面经单一真源同口径（popover-family.test.ts ② 既有锚 + 本批链重锚覆盖）。

## §3 测试（新增 19 例 + 受影响锚重锚 4 处）

| 处置 | 文件 |
|---|---|
| **新增 #125（8 例）** | `test/unit/error-dual-channel.test.ts`：① 收口面（append 路径错误行 1/卡 0）② hint 次行承接（全文 + DOM 序）②b 流式 finalize 路径同口径 ③ 回归面三例（非运行源照常入卡 role=alert+卡内 hint；#46 新建会话复位；#58 B-⑧ 压缩 busy 源序锚——compactBtn 为用量卡动态建元素无 usage 前驱不在 DOM，判据走源序静态锚）④ 暂存防御（无 errorMessage 终稿清场 + 后续无关错误行不误挂）⑤ 文本契约双面源码锚（piBridge 发射字面 + main.ts 守卫接线） |
| **新增 #126（11 例）** | `test/unit/popover-alpha-floor.test.ts`：① 链尾锚 2（--sd-bg 三级实色链 + --sd-popover-bg 传递链不动）② 色值解析 2（七式支持 + 四式保守 null）②b 裁决 5（玻璃合成/正常近实色 null/链尾字面 null/不可解析双臂/半透明底分级抬升如实非强制 1）③ boot 接线锚 2（调用字面 + jsdom 空值零覆写零污染） |
| 重锚（受影响锚面随批重锚——Issue 验收 ③ 授权；断言语义零放宽均加严） | `popover-family.test.ts:62`（--sd-bg 双级→三级实色链含 #1e1e1e 尾）／`visual-spacing.test.ts:179`（xs 75→76：hint 行 margin-top +1）／`visual-typography.test.ts:121`（sm 35→36：hint 行 font-size +1，总量 71→72）／`webview-split-guard.test.ts:42-46`（main.ts 2817→2967 / 总和 3722→3872：本批合法演化净增 +150） |

## §4 P-10 变异自证（3 轮全红亲跑；/tmp 备份→变异→定向跑→还原，sha256 核证，零仓库污染）

| 变异 | 形态 | 红面（亲跑） |
|---|---|---|
| MUT-1（#125） | 撤 `case "error"` 前缀守卫块 | error-dual-channel **6 failed**/8（收口/hint/回归源序全红——错误卡复活即红） |
| MUT-2（#126 成因 A） | 撤 `--sd-bg` 链尾 `#1e1e1e` 回双级链 | popover-alpha-floor + popover-family **2 failed**（链锚双红） |
| MUT-3（#126 成因 B） | 撤 boot 接线 `applyPopoverAlphaFloor()` | popover-alpha-floor **1 failed**（接线锚红） |

还原核证：/tmp 副本回拷 sha256 前缀 `24aebbd87fa1dbd7`（main.ts）/`5551a83499a85be5`（styles.css）逐字一致 + 定向复绿 8/8 与 22/22 亲跑。

## §5 全量门禁（亲跑全绿）

| 门禁 | 批前基线（TASK-071 §交付） | 批后现值 |
|---|---|---|
| `npm run typecheck` | 绿（0 错） | 绿（0 错，亲跑 exit 0） |
| `npm run verify:unit` | 68 文件 / 968 用例 | **71 文件 / 987 用例**（+19 = #125×8 + #126×11；4 处重锚语义零放宽全绿） |
| `npm run verify:integration` | 8 文件 / 48 用例 | 8 文件 / 48 用例（全绿） |

## §6 写域自检声明

写权限面 = `webview/main.ts`（+150 行：#125 去重段 + #126 alpha 地板段）、`webview/styles/styles.css`（链尾一行 + 注释归因 + hint 行样式 5 行）、`test/unit/`（新增 2 + 重锚 4）、本任务单——恰任务授权清单零越界（**协议域/hostActions/render 消息域/piBridge/chatPanel 零改动**——#125 修向经 webview 消费侧达成同效验收口径，§1 裁决注记在案）；无 git commit/tag/branch/stash；无平台写操作（无 token 公共 GET 只读两单正文）；/tmp 变异备份用后即清。
