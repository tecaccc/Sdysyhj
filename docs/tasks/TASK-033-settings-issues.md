# TASK-033 ｜ 设置体系改进三连拆分建号（#59/#60/#61）+ Issue 粒度纪律固化

> 【消歧注记（Issue #65/R-55，TASK-040 治理批补齐）】本文件 = **TASK-033 号位撞号体之一：设置体系拆分建号**（#59/#60/#61，34cd707 入库 2026-12-19 18:12——两撞号体中先入库）。同号另一文件 docs/tasks/TASK-033-batchA-composer.md（7d371c0 入库 18:29，Issue #58 批次 A）为两会话各自起号造成的撞号（P-21 判据① FAIL：全名命中 2 文件）；两文件均已成历史提交载体，改名会破坏后续链引用（本文件现名在 TASK-036/TASK-037/核验报告中均按全名引用）——故本批处置 = 双文件头部消歧注记 + 裸号引用一致化，不重命名。**裸号口径（P-21 条款既定）**：裸号「TASK-033」一律视为歧义面，引用须带后缀全文件名；指本文件用全名 TASK-033-settings-issues（TASK-036:57/TASK-037:80 已随本批改全名）。

> 来源：人类指令（2026-12-19 会话）——「设置部分改进点整理成 ISSUE 提交；先完成 Issue 粒度规范化（一 Issue 一需求），再按规范提交」
> 执行：总调度（本会话）
> 关联：DevelopmentGuidelines/github-operations.md §4.3 第 6 条（本次固化）

## 1. 粒度纪律固化（先于建号，人类指令）

- DevelopmentGuidelines/github-operations.md §4.3 新增第 6 条 **Issue 粒度纪律**：一 Issue 一需求（单一可独立交付/验收/回写 `agent:done` 的最小闭环）；三项拆分判据（一句话交付面 / 验收不依赖他 Issue 未落地部分 / 回写指向单一结果）；**禁止新立项 roadmap 合集式 Issue**；存量 #53/#58 存续处置留人类裁决；拆分后须声明同源/前置关系。
- 尾部修订记录同步追加（2026-12-19 总调度，经人类指令固化）。
- **载体注意**：DevelopmentGuidelines/ 自 c122da6 起移出 git 追踪（本地治理文档），条款固化生效于本地文件（mtime 2026-12-19 18:09），不入库——本任务单为入库留痕载体。

## 2. 源头调研（同源声明）

三张 Issue 同源于本会话对设置编辑体验的专项盘点（人类提问「设置部分如何改进」）。同源拆分而非合集建号——粒度纪律首次适用实践。

## 3. 三张 Issue（REST 直写，均 201，type:feature + agent:todo 建号即分诊）

| # | 主题 | 粒度判据落点 |
|---|---|---|
| #59 | 聊天面板内置设置屏：webview 设置路由页 + settings 读写协议 4 条 + 作用域路由三规则 + open_settings 语义升级（双轨同源，VS Code 原生 UI 保留为存储层） | 交付面一句话：面板内可编辑全部 6 项配置且双轨状态一致 |
| #60 | 设置屏行控件形态升级：enum 分段选择 / 数字 stepper / 路径浏览按钮 / thinkingDefault 实拉 combobox | 前置依赖 #59 声明在案；交付面自身完整可验（控件矩阵 6 项） |
| #61 | sdysyhj.* 配置项 order 排序 + 「生效模式」中文标注治理（package.json 声明层，零代码） | 与 #59 零依赖可独立先行；核实义务（description 文案须与 bridge 读取点核实一致）写入验收 |

## 4. 事实核对记录（建号前亲证）

- 配置项 6 项（package.json contributes 亲读）：piRuntime / piPath / thinkingDefault / outputTailLines / pasteBadgeThreshold / sendMode；零 `order` 字段；
- `open_settings` 现状 = `workbench.action.openSettings("sdysyhj")` 跳转（chatPanel.ts:220 亲读）；
- settingsBtn 入口 webview/main.ts:838 亲读。

## 5. 台账同步

TASK-002 分诊台账追加 #59/#60/#61 三行。

## 6. 凭证与通道纪律

REST 直写走 §2.4 回退通道（token 内存读取不回显不落盘）；台账与任务单双留痕。

## 7. 存量处置裁决（2026-12-19 人类指令）

- 人类裁决：**存量合集式 Issue（#53 已闭环 / #58 在途）维持现状，不拆分、不改造、不做平台侧标注**；「之后按照规范来」——后续新立项一律按 §4.3 第 6 条粒度纪律（一 Issue 一需求）执行。
- 本地规范文档同步：github-operations.md §4.3-6 存量句已改为已裁决形态（载体为本地治理文档，不入库；本节为入库留痕）。
- 平台零写动作（不评论、不改标签、不关闭）。
