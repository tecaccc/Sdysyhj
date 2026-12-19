# TASK-023 ｜ 输入区布局与主操作钮现代化立项（Issue #48，type:feature）

> 来源：人类指令（2026-12-18 会话续：第三项 UI 诉求——编辑框/发送按钮/插话模式上框布局分析；方案经两轮确认——布局基本认可后追加「样式再现代化一点，特别是发送/停止按钮」修订，最终「可以，提交吧」）。
> 编号注记（2026-12-19，#50/R-45 处置，TASK-028-governance.md）：本单 = 立项序列 TASK-023（输入区布局立项，本文件）；历史撞号件 = docs/tasks/TASK-024-p18-anchor.md（「逐一解决」序列 P-18 契约锚定批次，单内自称 TASK-023）——双轨撞号已消歧，引用一律用带后缀全文件名（P-21 口径），引用本单请用 TASK-023-input-area-modernize.md。
> 性质：**需求输入落地**（本任务只创建 Issue #48 与本留痕，零运行时代码变更、不发版；实现走流水线派发）。
> 平台写通道：REST 直写回退（github-operations.md §2.4）；身份核对沿 TASK-021 会话已核（tecaccc，与 remote owner 一致）；创建 HTTP 201。

## 1. 需求内容（Issue #48 正文固化）

**布局重排**（问题：插话行恒显死空间[idle 零生效]、主操作位置跳变[发送↔Stop 两行两址]、resize 把手过时、窄面板溢出）：

- 删 toolbar 行（省 ~26px 恒定高度）；插话模式降级为底部行右侧**条件 chip**（仅 running 显示；放底部关键原因=下方变化不推挤正在打字的输入框，上方会；select/change 路径与 FR-CHAT-06 语义不变）；
- **发送/停止同槽**：`#btn-send` 常驻输入壳右下，running 时 ↑→■ + aria/title「发送」→「停止」+ 点击 abort；Enter 逻辑不变；`#btn-stop` 退役；
- textarea 自动增高 2~8 行（去 `resize: vertical`）；溢出守卫（usage 可收缩 ellipsis + model-selector 上限弹性）。

**现代化样式**（重点主操作钮，ChatGPT/Claude/Copilot Chat 共同形态）：30×30 圆形实底（`border-radius: 50%`）；实心圆角箭头/方块图标（替代 1.7px 描边）；状态切换 120ms crossfade（双 SVG 叠放）；停止态呼吸动效（pulse + `prefers-reduced-motion` 关闭）；空输入 disabled 40%（对齐 Enter 不发语义）；停止态保持强调色同槽同色（安全操作，不用红）；插话 chip 与 model-selector 药丸化（999px）统一 chip 行；壳层 8px 圆角不动（FR-CHAT-10②）；全主题变量无硬编码色。

验收 7 条（详见 #48）：无恒显行且 chip 出现不推挤输入框 / 主操作恒位两态正确 / 圆钮实心图标 crossfade 禁用态 / 自动增高无把手 / 300px 窄面板零溢出 / FR-CHAT-06 语义不变 + 主题变量全绿 / 既有零红 + 新增按钮态单测。

## 2. 需求口径风险（随批义务）

- **FR-CHAT-10③ 澄清注记义务**：验收文本钉「发送为图标按钮（向上箭头样式），可访问性名称 = 发送」——同槽双态钮的发送态完全满足；停止态为附加行为非 ③ 修改，但本仓需求口径严格（澄清 #19(a) 先例），实现批次须随批出澄清注记确认不构成 ③ 载体变更；
- ①（内容列 960px 含底部行）②（8px 圆角）天然保持；FR-MOD-01③④（模型选择器/用量行）位置与内容不变。

## 3. 平台操作留痕（github-operations.md §2.4/§6 对齐）

- 写前动作：密钥扫描 issue 正文（`sk-…/ghp_…/AKIA…` 模式 0 命中）；去重沿会话检索面（输入区布局议题与 #46 新建会话反馈、#47 消息流视觉均无重叠——三 Issue 交付面互斥：会话操作反馈 / 消息流渲染 / 输入区布局）；
- 写操作：POST /repos/tecaccc/Sdysyhj/issues → **HTTP 201，Issue #48**（state=open，labels=[type:feature]）；
- URL：https://github.com/tecaccc/Sdysyhj/issues/48
- 最小写入：仅创建 1 条 Issue（title+body+type:feature）；未动既有 Issue/标签/评论（分诊 agent:todo 留巡检/总调度流程）；
- 凭据纪律：token 取 mcp.json github 服务（未回显、未落盘、未入正文）。

## 4. 关联

- 同会话批次：TASK-021 / Issue #46（新建会话反馈）、TASK-022 / Issue #47（消息流视觉）——三 Issue 同源会话、交付面互斥；
- 视觉先例：发送按钮内联 SVG（chatPanel.ts）；工具卡定宽 #36。

## 5. 状态

- Issue #48 已创建（open，type:feature），待巡检分诊纳入流水线后转任务派发；
- 实现注意：三 UI Issue（#46/#47/#48）改动面部分相邻（webview/main.ts / messages.ts / styles.css）——派发批次建议显式排程避免并发写冲突（上游规范 §4.5 P-11 类关切）。

## 6. 进度日志

- 2026-12-18 会话 A（人类指令驱动）：现状结构还原（getHtml 三段 + setRunState 双钮互斥 + mode 仅 running 生效实证）；四问题定位；两轮方案迭代（布局 → 样式现代化修订：圆形钮/实心图标/crossfade/pulse/禁用态/药丸 chip）；人类确认后密钥扫描 + REST 直写创建 Issue #48；本任务单留痕 + commit。
