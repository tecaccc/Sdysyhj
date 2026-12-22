# TASK-002 ｜ GitHub Issue 常态化巡检（通道 B）

> 任务性质：总调度常态职责（人类指令，2026-11-19 起）
> 触发：cron **每小时**（现行任务 `07ba32c4`，`0 * * * *`，**持久化 durable=true**，写入 `.pi-loop.json`，7 天后自动过期需续期；2026-12-21 人类指令重建——**REST 全量切换版**（GitHub 操作禁用 MCP，读写均走 REST 直连，token 取仓库根 `.env`）。前序：`41e7276a` → …（多轮 7 天续期重建）→ `d68b42ad`（末代 MCP 版，当日删除）→ `07ba32c4`；更早前序 `de4361f7` 会话级 → `ebed0d50` */5 → `9a687aec` */5，均已随宿主会话终止）+ pi loop（锁宿主 pid 3848332）
> 使命（人类原令摘要）：
> 1. 盯住 GitHub Issue（owner=tecaccc / repo=Sdysyhj，坐标以 `git remote -v` 为准）；
> 2. **新需求**（type:feature）：分诊打标 + Issue 评论留档 + 本任务单登记；**是否进入流水线由总调度自主裁决（2026-12-22 人类指令固化——立项/批次归并/排序/时点全权；人类保留抽查/否决/恢复必审权；唯一保留人类介入域 = 仓库与项目安全相关内容；载体 = github-operations.md §4.1 立项授权条款）**；
> 3. **产品具体问题**（type:bug）：分析验证 → 属实则走流水线修复（研发→核验→发版，按 development-guidelines 第二部分 §4）→ 回写 Issue 并关闭；
> 4. **疑问类**（type:question）：不进流水线，整理答案回写后关闭（github-operations.md §4.2）。
> 5. 发版严格按 versioning.md（0.1.x 锁定、PATCH +1、五处一致、`v<version>` 标签）。
> 6. **供应链巡检条款（P-12 执行输入面，Issue #51/R-46 落地，2026-12-19）**：每轮巡检附 `npm audit --package-lock-only` 结果留痕（计数入巡检报告行，如「audit=0 稳态」）；**计数翻转（≠上轮）即按供应链事件上报**——翻转为非 0 → 定位受影响包与 advisory（GHSA/CVE，advisory 列表查询用 `?ecosystem=npm&affects=<包名>`、禁用 `package=`），按 type:bug 分诊（严重走缺陷流水线）；归 0 → 记恢复留痕。（口径与巡检 cron prompt ⑥ 条款一致——cron 已由总调度续期更新在先，本节为任务剧本侧执行输入面载体补齐，双载体一致；R-46 缺口自此有 open 载体。）

## 1. 巡检记录（时序）

| 时间（+0800） | OPEN | CLOSED | 处置 |
|---|---|---|---|
| 2026-11-19 ~18:12 | 0 | 0 | 无事可办；发现并处置工作区遗留污染（见 §2） |
| 2026-11-21 12:2x | 1 | 0 | 人类指令续接：复核发现 11-20 Issue #1 闭环回写未生效（详见 TASK-003 §3 勘误）→ 补发评论 ✅（issuecomment-7057256216，评论写权限 PASS）；打标+关闭经 MCP 交互表单待人工提交（重试中）；另处置 v0.1.4 Marketplace 发布失败（TASK-007 / #D-05 → 发版 0.1.5）；重建会话级 5 分钟巡检循环 |
| 2026-11-21 12:35 | 2 | 0 | 巡检第 1 轮（ebed0d50）：发现 Issue #2 与 #1 同病——修复已随 0.1.2 发版但闭环回写未落地（11-20 评论 403 + 表单未提交）→ 补发闭环评论 ✅（issuecomment-7057394805）；#1/#2 打标+关闭表单排队待人工提交 |
| 2026-11-21 12:40–13:55 | 2 | 0 | 第 2–17 轮（*/5）：无新 Issue；#1 表单共渲染 5 张（12:35/12:40/12:45/13:15/13:45）均未提交，零 commit |
| 2026-11-21 13:56 | 2 | 0 | **人类指令：巡检改为每小时**。删除 `ebed0d50`，新建 `de4361f7`（`0 * * * *`，会话级），下轮 15:00；留置事项（#1/#2 打标+关闭表单）并入新任务 prompt，每轮渲染一张 |
| 2026-11-21 14:4x | – | – | **人类指令：重建巡检**（前序 `de4361f7` 为会话级，已随宿主会话 14:05 终止而失效）。新建 `41e7276a`（`0 * * * *`，**durable=true** 持久化），prompt 与前序一致，下轮 15:00；注：持久化任务 7 天后自动过期，届时需续期 |
| 2026-11-24 11:00～2026-11-27 11:09 | 2 | 0 | `41e7276a` 持久化运行共 49 轮（含会话空闲积压批量补跑）；无新 Issue；#1 表单累计渲染 60 张均未提交（人工通道未落地），零 commit；期间螺旋上升循环（`3791dc8a`，11-24 新设）并行运转 6 轮 |
| 2026-11-27 11:1x | 2 | 0 | **总调度续期重建**：`41e7276a` 于当日 14:44 满 7 天自动过期，提前 3.5h 删旧建新 → `dbeb7ac9`（`0 * * * *`，durable=true，prompt 原样不变，新 7 天窗口至 ~12-04），下轮 12:00；#1/#2 留置状态不变（表单待人工提交） |
| 2026-11-27 14:5x | 11 | 2 | **通道革命**：实证 MCP issue_write 的 App UI 表单在 pi 终端宿主永不可渲染（64+ 张表单零提交根因，原"需人工点击"系误诊），经人类批准固化 github-operations.md §2.4 REST 直写回退通道；#1/#2 打标+关闭经 REST 落地（三天空置终结）；螺旋上升循环 v1.2 首批回流 11 张 Issue 直建（#3~#13，R-01~R-15 除 R-02 本地清理）；下轮起巡检面对新 Issue 分诊 |

> 巡检口径（2026-12-21 REST 版）：REST `GET /repos/tecaccc/Sdysyhj/issues`，state=open / state=closed 各一次（github-operations.md §4.1；REST 枚举**小写**、缺省仅 open，结果须过滤 `pull_request` 条目）；一切 GitHub 操作禁用 MCP `github` 工具，token 取仓库根 `.env` 的 `GITHUB_TOKEN`。0 结果如实报 0。无事可办的巡检不产生 commit（最小写入），有事才留痕。

## 2. 事件：工作区遗留污染修复（2026-11-19 18:1x，总调度裁决）

**现场**（处置前 `git status`）：
- `M .gitignore`：多出一行 `DevelopmentGuidelines/`（忽略规范目录，未提交）
- `D docs/agent-workflow.md`：已提交的重定向存根被本地删除（未提交）
- `DevelopmentGuidelines/` 四文件全部未跟踪（被上述忽略行掩盖）

**认定**：commit `87512d9`（已推送）声明"规范统一收口至 DevelopmentGuidelines/development-guidelines.md、原路径留重定向存根"，但该提交只改了存根、**漏 `git add` 规范目录** → 远端存根链接断链。工作区随后的忽略行 + 删存根改动与本提交声明、规范 §10 文档关系表、存根正文三方矛盾，且任务单零留痕，判定为断链后的遗留污染（非人类决策；如人类另有意图可指示回退，本修复完全可逆）。

**处置**（证据链修复）：
1. `git checkout -- docs/agent-workflow.md .gitignore`（还原提交态）
2. 删除杂散副本 `DevelopmentGuidelines/agent-workflow.md`（与已提交存根逐字节相同的误置副本，`diff` 证据）
3. 规范三文件入库：development-guidelines.md / github-operations.md / versioning.md
4. 推送前密钥扫描：`sk-…/ghp_…/AKIA…` 等模式 0 命中（CLEAN）
5. 提交（本任务单一并入库），commit 见 git log；不涉及版本载体，不发版、不打 v 标签

## 3. 分诊台账（Issue 处理记录）

> 每处理一条 Issue 在此登记：编号 / 类型 / 动作 / 闭环链接。

| # | 类型 | 分诊时间 | 动作 | 状态 |
|---|---|---|---|---|
| 1 | bug | 2026-11-20 09:55 | 根因分析→缺陷单 #D-01/#D-02→研发修复流水线（TASK-003）→发版 0.1.1；2026-11-21 补发闭环评论 ✅，2026-11-27 打标+关闭经 REST 直写落地 ✅ | **closed**（type:bug+agent:done+completed，2026-11-27） |
| 2 | bug | 2026-11-20 13:4x | 巡检发现→根因分析（上游 stale-ctx）→#D-03 展示治理（TASK-004）→发版 0.1.2；2026-11-21 补发闭环评论 ✅（issuecomment-7057394805），2026-11-27 打标+关闭经 REST 直写落地 ✅ | **closed**（type:bug+agent:done+completed，2026-11-27） |
| 3~13 | feature×10 / bug×1 | 2026-11-27 15:0x | 螺旋上升循环 v1.2 首批直接回流（REST 直建，ledger filed）；15:00 轮分诊完毕：10 张 feature 打 agent:todo 挂起+评论留档（issuecomment-7212205705 等 11 条，待人类裁决）；#6=R-05 判定属实→**#D-07+TASK-010 立项**，研发子代理已派发 | open（agent:todo ×10；#6 流水线中） |
| 3~13 终态 | — | 2026-11-27 20:2x | TASK-011(v0.1.10)全量实现 + 双通道确认：#3/#5/#7/#8/#9/#10/#13 关闭 completed+agent:done；#4/#11/#12 关闭 not_planned（前置失效：框架移除） | 全部 closed |
| 14~18 | feature×5 | 2026-11-28 02:0x | 第 8 轮圈间审计新回流（R-16~R-20，REST 直建）；02:00 轮分诊：agent:todo 挂起+评论留档，待人类裁决（『实现』即整批立项） | open（agent:todo ×5） |

## 4. 遗留与边界

- 巡检 cron 自 2026-11-21 14:4x 起为**持久化**（`41e7276a`，durable=true，落盘 `.pi-loop.json`），不再随宿主会话终止而丢失；但 **7 天后自动过期**，过期后需人类或总调度重建（**`0 * * * *` 每小时**；prompt 见 §0 使命）。无事可办的巡检不产生 commit。`.pi-loop.json` 目前未被 `.gitignore` 覆盖，勿误提交。
- ~~已知通道限制~~（**2026-11-27 勘误修订**）：`issue_write`（建/改/标/关）返回 App UI 交互表单，**pi 终端宿主无法渲染网页表单 → 永不可见、永不可提交**（11-21~27 期间 64 张表单零提交即实证，原"需人工点击 Submit"表述系误诊）。现行方案（2026-12-21 REST 全量切换）：一切 GitHub 操作（读+写）按 github-operations.md §2.4 走 **REST 直连主通道**，MCP `github` 工具停用（评论类同为 REST `POST /repos/tecaccc/Sdysyhj/issues/{n}/comments`）；token 取仓库根 `.env` 的 `GITHUB_TOKEN`（不回显不落盘不入库）。任务单仍须如实区分已落地/待落地状态，禁止提前宣称（教训不变）。
- feature 类只记录；若人类批准开发，按 development-guidelines 第二部分 §4 走完整流水线（产品→研发→测试→核验→发版），届时另立任务单。
| 19~21 | feature×3 | 2026-11-29 02:0x | 第 10 轮圈间审计新回流(R-21/R-22/R-23,REST 直建);02:00 轮分诊:agent:todo 挂起+评论留档,待人类裁决 | open（agent:todo ×3） |
| 积压批量补跑 | 3/18 | 2026-12-02 18:0x | 会话空闲 11-29 16:07~12-02 18:07(3.3 天):~40 轮积压巡检一次快照覆盖(代码零 commit、平台零活动、#19~#21 挂起不变),零写入;3 轮陈旧审查触发合并为第 12 轮;**双 cron 到期前续期**(39b069ea→22c582ee、0e4366f5→e5ceb8a3,窗口至 ~12-09,prompt 增补积压合并与 P-08 发版前核对条款) |
| 23 | feature | 2026-12-03 02:0x | 第 13 轮回流 R-25(vitest include 限定);分诊:agent:todo 挂起+评论留档 | open（agent:todo） |
| 24~29 | bug×1 / feature×5 | 2026-12-04 14:0x | 第 16 轮圈间审计回流(R-26~R-31,双会话竞速轮产物;R-26=dompurify HIGH advisory);14:00 轮分诊:#24 in-progress(TASK-015 dompurify 3.5.1 升级在途,并行会话流水线),#25~#29 agent:todo 挂起+评论留档 | open(#24 流水线中;todo×5) |
| 24~29 | bug×1 + feature×5 | 2026-12-04 14:0x | 第 16 轮回流(R-26~R-31);#24(R-26 type:bug P1)已进 TASK-015 修复流水线(v0.1.13 发版中,14:13 回查关闭);#25~#29(R-27~R-31)分诊:agent:todo 挂起+评论留档,待人类裁决 | #24 流水线中；#25~#29 open（agent:todo ×5） |
| 30 | feature | 2026-12-05 13:0x | 第 18 轮回流(R-32 minimatch GHSA-3924 low,audit 0→2);13:00 轮分诊:agent:todo 挂起+评论留档,A(override)/B(挂账)两策待裁决 | open(agent:todo) |
| 19~30 终态裁决 | — | 2026-12-06 13:5x | **人类全量裁决**:"同意解决所有问题";10 张 open Issue 全部转 in-progress(v1.2 改标=批准信号);执行方移交并行会话(pid 726905);P-01~P-15 一并授权 | in-progress ×10(移交) |
| 31/32 | feature×2 | 2026-12-07 02:0x | 第 21 轮回流(R-33 ledger 回填缺位/R-34 :369 陈旧锚点);02:00 轮分诊 todo 挂起;并行会话同发现 #33/#34 已作为重复正确关闭(指向本对为权威,P-11 第六例) | open(agent:todo ×2) |
| 31~32 | feature×2 | 2026-12-07 02:0x | 第 21 轮回流(R-33 ledger 回填缺位/R-34 锚点残留);分诊:agent:todo 挂起+评论留档(竞速重复项 #33/#34 已关 not_planned) | open（agent:todo ×2） |
| 积压批量补跑 | 2/32 | 2026-12-08 11:0x | 会话空闲 12-07 03:0x~12-08 11:07(约 32h):~40 轮积压巡检一次快照覆盖(代码零 commit、平台零活动、#31/#32 挂起不变),零写入;2 轮陈旧审查触发合并为第 22 轮(979e5a95);**双 cron 到期前续期**(30fd10d4→47d244fa、cacd2736→74580c6c,窗口至 ~12-15,prompt 增补双会话守卫与积压合并条款) |
| 37~39 | feature×3 | 2026-12-09 11:0x | 第 24 轮回流(R-35 整批落地虚假宣称/R-36 #31 修复不完整/R-37 在途修复复现 R-05 机制类);11:00 轮分诊 todo 挂起(#35/#36 修复流水线在途,R-37 反证将入其核验) | open(todo ×3 + bug ×2 在途) |
| 37~39 | feature×3 | 2026-12-09 11:0x | 第 24 轮圈间审计回流(R-35 宣称反证/R-36 回填不完整/R-37 D-09 修复性能反馈);分诊:agent:todo 挂起+评论留档;R-36 缺口本轮直接补齐(13 行 filed→closed) | open（agent:todo ×3） |
| 39 | bug(升 P1) | 2026-12-09 19:2x | 裁决批次闭环:TASK-019 → v0.1.16 双通道确认(Run 48286548298 + Release),REST 回写 agent:done+completed;R-36 残余随批处置(R-26 误引修正) | closed |
| 38 | feature(R-36) | 2026-12-09 19:3x | 裁决批次处置:全量对账 28 行零异常(R-24 双误引修正→#22/TASK-014;R-26 误改回滚→#24;R-03/R-13/R-14 not_planned 注记);R-24 真对应 #22 平台 completed 亲证 | 闭环中 |
| 37/38 | feature(R-35/R-36) | 2026-12-09 20:5x | 裁决批次终局:TASK-020 落地(规范 4 文件+门禁×2+对账脚本,abee183)+ 全量对账 28 行零异常(1377f23);#37/#38 REST 回写 agent:done+completed | closed |
| 40~42 | feature×3(R-38/R-39/R-40) | 2026-12-10 01:2x | 第 26 轮圈间审计回流(R-38 表损伤本体已修复 dfaec87,防再犯跟踪/R-39 对账脚本结构盲区/R-40 门禁常量篡改盲区);分诊:agent:todo 挂起+评论留档 | open(agent:todo ×3) |
| 40~43 | feature×4 | 2026-12-10 02:1x | 第 26 轮双会话回流(R-38 P 表损伤已当场重建/R-39 对账盲区/R-40 门禁常量篡改/R-41 闭环宣称错位);三案互证零冲突;#43 分诊 todo 挂起 | open(todo ×4) |
| 43 | feature(R-41) | 2026-12-10 02:0x | 第 26 轮会话 B(b 槽)回流:TASK-019 闭环宣称三方错位(2ebf21e 误改 R-26 行→1377f23 回退真修 R-24→#22,任务单宣称未勘误);创建即分诊 todo;修复方向=任务单勘误(小批次,留人类裁决) | open(agent:todo) |
| 44 | feature(R-42) | 2026-12-12 01:5x | 第 30 轮会话 B(b 槽)回流:ledger P 表 accepted 行去向列沿提案载文未随实际落地改写(P-12 整域错指四证,P-13/16/06/11 同族);分诊 agent:todo 挂起;修复方向 P-20(翻转义务),建议与 #40 合并裁决 | open(agent:todo) |
| 44 | feature | 2026-12-12 01:2x | 第 30 轮 b 槽回流(R-42 P 表去向列错位,P-12 四证);分诊 todo 挂起 | open(todo ×5) |
| 45 | feature(R-43) | 2026-12-16 13:0x | 第 39 轮 c 槽回流:semver 7.8.5 ReDoS(audit 18 轮 0 后翻转 2 moderate,随 vsix 双面;override 7.8.6 路径实证);分诊 agent:todo 挂起(处置模式建议=R-32 override 先例) | open(agent:todo) |
| 45 | feature(R-43) | 2026-12-16 13:1x | 第 39 轮 d 槽独立同判互证 concur(c 槽回流后本会话零重复建号);#45 补双源互证评论 7760136642(d 槽独有增量:P-12 live 失效实证);处置建议维持 override 7.8.6 窄例外,留人类裁决 | open(agent:todo) |
| 46 | feature | 2026-12-18 15:0x | 对方会话 UI 诊断回流:新建会话点击后 ~10s 无反馈(根因=pi 侧 MCP 重连,github 服务器 ttlMs:0;本仓范围=感知层:即时反馈+防重入+失败收敛);分诊 agent:todo 挂起 | open(agent:todo) |
| 47 | feature | 2026-12-18 15:0x | 对方会话 UI 诊断回流:思考块头部精简为工具卡同构(去双箭头/中文标签/终稿摘要)+工具卡 emoji 换内联 SVG(currentColor 体系);分诊 agent:todo 挂起 | open(agent:todo) |
| 46 | feature | 2026-12-18 15:2x | 巡检收讫分诊:新建会话 10s 无反馈(治标:即时反馈+防重入+失败收敛,根因 pi 侧 new_session RPC 量化实测);创建时仅 type:feature 未挂 todo,本轮补齐(REST 200)+评论留档 7833428923;规格成熟度高,进流水线留人类裁决 | open(agent:todo) |
| 47 | feature | 2026-12-18 15:2x | 巡检收讫分诊:消息流视觉优化(思考块头部工具卡同构+图标内联 SVG);创建时仅 type:feature 未挂 todo,本轮补齐(REST 200)+评论留档 7833435162;与 #36 定宽先例同域,进流水线留人类裁决 | open(agent:todo) |
| 48 | feature | 2026-12-18 17:2x | 巡检收讫分诊:输入区布局与主操作钮现代化(删插话恒显行/发送停止同槽/textarea 自增高/圆形钮);创建时仅 type:feature 未挂 todo,本轮补齐(REST 200)+评论留档 7836148646;与 #46/#47 同族 UI 诊断回流,进流水线留人类裁决 | open(agent:todo) |
| 45/43 | feature×2 | 2026-12-18 18:0x | 「逐一解决」批次:#45(R-43 semver override → v0.1.17 双通道确认 run 50267646271,含 #D-11 CI 修复复验)与 #43(R-41 宣称勘误)REST 回写 agent:done+completed | closed |
| 40/41/44 | feature×3 | 2026-12-18 18:4x | 「逐一解决」批次 TASK-022 治理联动:表残余修复+结构断言腿+去向列权威改写(88446d5,逐行纪律+探针复现);REST 回写 agent:done+completed ×3 | closed |
| 42 | feature(R-40) | 2026-12-18 21:3x | 「逐一解决」批次 TASK-024:判据解耦+四向变异+P-18 条款落地(0bca3b6);REST 回写 agent:done+completed;P-18 accepted | closed |
| 46/47/48 | feature×3 | 2026-12-19 00:0x | 「逐一解决」批次 UI 三连收官:v0.1.18 双通道确认(run 50325985605,含 #D-12 token 补齐复验);三项 REST 回写 agent:done+completed | closed |
| 49/50 | feature×2(R-44/R-45) | 2026-12-19 01:3x | 第 44 轮圈间回流:R-44 P-18 指纹错指(行本体已即时修复,P-20 盲区跟踪)/R-45 任务编号双轨碰撞;分诊 agent:todo 挂起 | open(agent:todo ×2) |
| 51 | feature(R-46) | 2026-12-19 01:2x | 第 44 轮 b 槽回流:P-12 执行输入面缺口失去 open 载体(巡检 prompt 463ee3d9 与 TASK-002 均零 audit 条款);REST 201 建号即分诊 type:feature+agent:todo;P-22 提案随呈 | open(agent:todo) |
| 52 | feature(R-47) | 2026-12-19 01:2x | 第 44 轮 b 槽回流:#D-NN 编号卫生(#D-12 同号双行 + rpcClient.test.ts #D-11 跨号误引);REST 201 建号即分诊 type:feature+agent:todo;与主槽 #49/#50 同批裁决 | open(agent:todo) |
| 53 | feature | 2026-12-19 08:5x | 人类指令直建（本会话 UI 调研沉淀，通道 B 输入）：Webview UI 体系化升级四阶段 roadmap——阶段一 token 收敛+主题自适应（含 hljs 明暗双主题）/阶段二 工具卡类型化渲染+活动分组/阶段三 Composer 附件 chip+动效/阶段四 会话侧栏；REST 201 建号即分诊 type:feature+agent:todo；无 R-NN 对应（非审计发现） | open(agent:todo) |
| 53 | feature | 2026-12-19 09:0x | 巡检收讫:Webview UI 体系化升级四阶段 roadmap(建档方已自登记 56db37d,标签完整);巡检通道评论留档 7858085253 补齐三件套;hljs 深色对比度为唯一实质缺陷候选,整体或分阶段批准留人类裁决 | open(agent:todo) |
| 49~52 | feature×4 | 2026-12-19 09:4x | 「拉取并全部解决」TASK-028 治理批:⑤ 腿指向校验(P-20)/编号规程(P-21)/双执行输入面(P-22/P-12)/#D-13 改号;四张 REST 回写 agent:done+completed | closed |
| 54 | bug(R-48) | 2026-12-19 13:2x | 第 45 轮 c 槽回流:粘贴徽标展开后发送原文双份(#53 阶段三交付面);P1 产品缺陷 type:bug,REST 201 建号即分诊;走缺陷修复流水线留执行方 | open(agent:todo) |
| 55 | feature(R-49) | 2026-12-19 13:2x | 第 45 轮 c 槽回流:批内关闭不回填复发(R-46/R-47 行未翻+宣称超 diff 面,对账 2v1);REST 201 建号即分诊 | open(agent:todo) |
| 56 | feature(R-50) | 2026-12-19 13:2x | 第 45 轮 c 槽回流:ui-versions 门禁负载超时闪红(#D-12 同族);P-23 提案随呈;REST 201 建号即分诊 | open(agent:todo) |
| 57 | feature(R-51) | 2026-12-19 13:2x | 第 45 轮 c 槽回流:.queue-chip 死 CSS 零消费(阶段三/四边界遗留);REST 201 建号即分诊 | open(agent:todo) |
| 54~57 | feature×3+bug×1(R-48~R-51) | 2026-12-19 13:2x | 第 45 轮 c 槽回流:R-48 粘贴双份(P1,即时修复)/R-49 批内不回填(行已补翻)/R-50 门禁负载闪红(#D-12 同族,待修)/R-51 死 CSS(已删);分诊:R-48 修后随批闭环,其余 todo | open ×3 |
| 55/56/57 | feature×3 | 2026-12-19 14:2x | 自主裁决授权首单:#55(R-49 行回填+防再犯判据闭环)/#56(R-50 P-23 accepted 复跑窗口径)/#57(R-51 死 CSS 已删亲证);三张 REST 回写 agent:done+completed | closed |
| 53/54 | feature+bug | 2026-12-19 14:4x | v0.1.19 双通道确认(run 50451743864+vsix),自主裁决授权回写:#53 四阶段闭环(agent:done+completed)/#54 R-48 修复+判据锚闭环 | closed |
| 58 | feature | 2026-12-19 16:2x | 人类指令直建（Composer 交互调研沉淀，通道 B 输入）：深化第二波三批次——A 纯 webview（行内停止钮/tok/s/计量表/队列条目/草稿搁置）+ B 宿主小增（一键压缩/选择器搜索 pin）+ C Shell 直通（! 前缀变身+run_shell 通道）；#53 阶段三续篇+#48 方案演进（去重关联已呈）；REST 201 建号即分诊 type:feature+agent:todo；无 R-NN 对应（人类输入） | open(agent:todo) |
| 59 | feature | 2026-12-19 18:2x | 人类指令直建（设置体系调研同源拆分①）：聊天面板内置设置屏——路由页 + settings 读写协议 4 条 + 作用域路由三规则 + open_settings 语义升级（双轨同源）；前置 = 无（#60 依赖本张）；粒度纪律首例（github-operations §4.3-6）；REST 201 type:feature+agent:todo | open(agent:todo) |
| 60 | feature | 2026-12-19 18:2x | 人类指令直建（设置体系调研同源拆分②）：设置屏行控件形态升级——enum 分段/stepper/路径浏览/thinkingDefault 实拉 combobox；前置依赖 #59（正文声明）；REST 201 type:feature+agent:todo | open(agent:todo) |
| 61 | feature | 2026-12-19 18:2x | 人类指令直建（设置体系调研同源拆分③）：配置项 order 排序 + 「生效模式」中文标注治理（package.json 声明层零代码）；与 #59 零依赖可先行；REST 201 type:feature+agent:todo | open(agent:todo) |
| 58 | feature | 2026-12-19 16:1x | 人类指令「查看并实施」→ 自主裁决立项:Composer 深化第二波批次 A~C;A 批研发中(七项纯 webview) | in-progress |
| 59~61 | feature×3 | 2026-12-19 17:0x | 对方会话设置屏 roadmap 回流(内置设置屏/行控件形态/order 治理);分诊 todo,自主裁决:#58 完成后串行立项 | open ×3 |
| 58 | feature | 2026-12-19 21:0x | v0.1.20 双通道确认(run 50486663463);批次 A~C 十项闭环,F-1~F-7 非阻塞留档;#59 接续立项 in-progress | 58 closed / 59 in-progress |
| 59/60/61 | feature×3 | 2026-12-19 23:5x | v0.1.21 双通道确认(run 50501625858);设置屏 roadmap 三连回写 agent:done+completed(#61 三验 FAIL→FAIL→PASS 链留痕) | closed |
| 62 | feature(R-52) | 2026-12-20 01:2x | 第 46 轮主槽回流:#58 F-1~F-7 沉底零载体(R-46 类);REST 201 建号即分诊;P-24 提案随呈 | open(agent:todo) |
| 63 | feature(R-53) | 2026-12-20 01:2x | 第 46 轮主槽回流:设置路由 toast 全盲(宿主通知丢失);REST 201 建号即分诊 | open(agent:todo) |
| 64 | feature(R-54) | 2026-12-20 01:2x | 第 46 轮主槽回流:P-23 已落地三面反证+R-50 本体未落(#56 关闭条件未兑现,R-35 类复发);REST 201 建号即分诊;P-25 随呈 | open(agent:todo) |
| 65 | feature(R-55) | 2026-12-20 01:2x | 第 46 轮主槽回流:TASK-033 双任务单同号(P-21 当日复发,R-45 类);REST 201 建号即分诊 | open(agent:todo) |
| 62~65 | feature×4(R-52~55) | 2026-12-20 02:3x | 第 46 轮双槽回流(F 域沉底/toast 盲/P-23 反证/编号复发);分诊 todo;R-49 类宣称面补翻 | open |
| 66/67 | feature×2(R-56/57) | 2026-12-20 02:3x | b 槽独有:死代码三度沉底/mkdtemp 泄漏;自主裁决即刻处置(分钟级) | 处置中 |
| 66 | feature(R-56) | 2026-12-20 02:2x | 巡检收讫:b 槽 R-56 openSettings 死代码三度登记未删零载体;创建时未挂 todo,本轮补齐(REST 200)+评论留档 7872436300;与 #62 P-24 同族 | open(agent:todo) |
| 67 | feature(R-57) | 2026-12-20 02:2x | 巡检收讫:b 槽 R-57 host-shell-batchC mkdtemp 零清理(累积 11+);创建时未挂 todo,本轮补齐(REST 200)+评论留档 7872440291;测试基建分钟级 | open(agent:todo) |
| 68 | feature | 2026-12-20 0x:xx | 人类指令直建（视觉精修四连拆分①，同源=整脸视觉走查诊断）：色彩重量级——轻量派生层 surface-subtle/hover-fill 单色交互系统/user-tint 替换重色引用（surface-hover×20/气泡实底亲证计数在案）；color-mix 百分比静态断言锚定；REST 201 type:feature+agent:todo | open(agent:todo) |
| 69 | feature | 2026-12-20 0x:xx | 视觉精修②（同源拆分）：排版体系——五档字阶（69 处硬编码收敛）+ 字重 500/600 语义 + 字距微调 + 正文行高 1.7；零依赖可并行；REST 201 type:feature+agent:todo | open(agent:todo) |
| 70 | feature | 2026-12-20 0x:xx | 视觉精修③（同源拆分）：间距与圆角韵律——space 五档全量采用 + 圆角三档统一（FR-CHAT-10② 8px 冻结收编不改动）+ 气泡/卡头/设置行密度重调；与 #69 消息密度一处联调点声明在案；REST 201 type:feature+agent:todo | open(agent:todo) |
| 71 | feature | 2026-12-20 0x:xx | 视觉精修④（同源拆分）：动效体系——sd-msg-enter 入场 + 过渡 token 化 + 悬停质感 + reduced-motion 降级；前置依赖 #68（hover-fill 消费方）正文声明；流式热路径零新增（R-37 门禁不触碰）；REST 201 type:feature+agent:todo | open(agent:todo) |
| 68~71 | feature×4 | 2026-12-20 18:0x | 对方会话「视觉精修 pass」四连(①色彩重量/②排版/③间距圆角/④动效);分诊 todo;自主裁决排队:#66/#67 分钟级先行→治理批→视觉四连(依赖序) | open ×4 |
| 62~71 | feature×10 | 2026-12-21 00:4x | 「全部解决」批次收官:v0.1.22 双通道确认(run 50647835566);治理六+视觉四连回写 agent:done+completed ×10 | closed |
| 72 | feature(R-58) | 2026-12-21 01:1x | 第 48 轮双槽回流:收官 435712a 遗漏 P-23/P-18 三件套刷新(对账双警示,家族第三实例);双会话 concur 独立同证据链;REST 201 建号即分诊;P-26 随呈 | open(agent:todo) |
| 72 | feature(R-58) | 2026-12-21 01:3x | 第 48 轮双槽回流:P-18/P-23 三件套即时补刷(R-38 先例;对账指向核验通过);REST 回写 closed | closed |
| — | — | 2026-12-21 01:3x | 巡检例行:OPEN=0/CLOSED=72;audit=0 稳态;⚠️ 检出旧版审查 cron(28439df2,12:20 fire)与新实例并存风险 + 双巡检重复——已建新版巡检(9f837790,同窗 02:00),旧任务删除防双发 | cron 治理 |
| 73 | feature | 2026-12-21 0x:xx | 人类报障直建（双题拆分①，方案 A 经确认）：头部入口收敛——#btn-history 退役（侧栏唯一会话导航，QuickPick 通道保留零语义改动）+ ＋/⚙ emoji 换内联 SVG（#47 currentColor 口径覆盖头部）；emoji 四罪+双范式冗余为根因锚；REST 201 type:feature+agent:todo | open(agent:todo) |
| 74 | feature | 2026-12-21 0x:xx | 人类报障直建（双题拆分②，完全照搬三钮分置设计经确认）：send/aside 迁底部工具行 + 发送钮 24×24 单色反转盘（--sd-disc token 弃 accent）+ stop 壳内右缘 ghost 红系 + 呼吸保留（人类裁决）；三处让位魔法数全灭为验收判据；FR-CHAT-10②③ 语义保持 #19(a) 注记在案；REST 201 type:feature+agent:todo | open(agent:todo) |
| 73/74 | feature×2 | 2026-12-21 13:0x | 对方会话视觉入口收敛双连(#73 头部入口收敛+SVG 化/#74 发送框三钮照搬重排+单色反转盘);分诊 todo,自主裁决排队立项 | open ×2 |
| 75 | feature(R-59) | 2026-12-21 14:0x | 第 49 轮 c 槽回流:UI 审计 durable 硬窗 09:00 失约终态立案(五点证据链,置顶项四轮预警零响应结构性盲区);REST 201 建号即分诊;P-27 提案随呈;R-58 家族第四实例随批 | open(agent:todo) |
| 73/74 | feature×2 | 2026-12-21 14:1x | v0.1.23 双通道确认(run 50737160887);视觉入口双连回写 agent:done+completed | closed |
| 75 | feature(R-59) | 2026-12-21 15:0x | 第 49 轮 c 槽回流:UI 审计 durable 注册硬窗失约(置顶项四轮预警零响应,结构性盲区);分诊 todo;自主裁决即刻处置 | 处置中 |
| 75 | feature(R-59) | 2026-12-21 15:1x | 自主裁决闭环:durable 注册落地(1f55c78b 每三 09:40,首轮 12-23)+ P-27 升格通道首样本;REST 回写 closed | closed |
| 76 | feature | 2026-12-21 0x:xx | 人类指令直建（三题同源③）：文件选择照搬——@ 行内补全弹层（渐进过滤+打开/工作区首帧分组+目录语义，cmd-menu 基建复用 FR-CMD-03 同构）+ 拖拽投放 + 协议 file_list 追加；QuickPick 跳出退役（hostActions.ts:145 锚）；行号提及/MRU/wasm fuzzy 边界不做；REST 201 type:feature+agent:todo | open(agent:todo) |
| 77 | feature | 2026-12-21 1x:xx | 人类决策变更落地增量（#74 勘误链，决策依据 = #74 评论区勘误留痕）：发送/停止合并单钮双态（running=停止恒态）+ #btn-stop 退役出壳 + data-stop-alignment/stop-gutter 机制全套退役；#74 首版分置已随 v0.1.23 闭环（9fabca6）——勘误晚于闭环 46 分钟，增量走新号不重开 #74；REST 201 type:feature+agent:todo | open(agent:todo) |
| 76/77 | feature×2 | 2026-12-21 16:0x | 人类指令三连余二:#77 合并单钮(#74 勘误增量,决策链锚在案)/#76 @ 文件选择照搬(行内补全+渐进过滤+分组+拖拽);分诊 todo,自主裁决排队(#77 先,#76 大件) | open ×2 |
| 78 | feature | 2026-12-21 1x:xx | 人类指令直建（模型/用量照搬四连①）：模型富信息行——上下文窗口/IO 单价/图片标记 chip + 勾选标记 + vision 搜索域；ModelSummary 协议扩容（chatPanel 翻译层丢弃面亲证：pi Model 四字段在翻译层被丢）；REST 201 type:feature+agent:todo | open(agent:todo) |
| 79 | feature | 2026-12-21 1x:xx | 模型/用量照搬②：用量信息卡——计量表可展开明细（输入/输出/缓存读写/命中率/费用/上轮速度）；captureUsage 全量捕获（piBridge.ts:720 只取 totalTokens 丢弃面亲证）+ usage_info 协议扩容；订阅限额/OpenRouter 余额边界不做（数据面不可得）；REST 201 type:feature+agent:todo | open(agent:todo) |
| 80 | feature | 2026-12-21 1x:xx | 模型/用量照搬③：模型钮运行态补全——B-⑨ CSS 孤儿规则 #model-selector.running 激活挂类 + 菜单内行可看不可选守卫（set_model 零派发 + toast）；REST 201 type:feature+agent:todo | open(agent:todo) |
| 81 | feature | 2026-12-21 1x:xx | 模型/用量照搬④：用量行富文本重排——模型钮 thinking 次文本 + 计量表旁 45k/200k 微文本 + hover 三行聚合 title；与 #80 同触 #input-bottom（③→④ 序或同批单人 P-11 声明）；REST 201 type:feature+agent:todo | open(agent:todo) |
| 78~81 | feature×4 | 2026-12-21 17:0x | 对方会话模型/用量富信息四连(#78 协议扩容 ModelSummary/#79 usage_info 扩容/#80 wait 态挂类/#81 用量行重排);分诊 todo,自主裁决排队(0.1.24 双连后) | open ×4 |
| 76/77 | feature×2 | 2026-12-21 18:1x | v0.1.24 双通道确认(run 50772798235);三连余二回写 agent:done+completed;#78~#81 富信息四连接续立项 in-progress | 76/77 closed;78~81 立项 |
| — | — | 2026-12-21 19:5x | **通道切换留痕**：人类指令——GitHub 操作全量 REST 直连(MCP `github` 工具读写停用);github-operations.md 修订为 REST 直连主通道版+token 迁仓库根 `.env`(GITHUB_TOKEN,已入 `.gitignore` 永不入库);巡检 cron 重建 `d68b42ad`→`07ba32c4`(prompt 同步 REST 口径);本任务单触发行/巡检口径/§4 现行方案同步 | cron 治理 |
| 78~81 | feature×4 | 2026-12-21 20:4x | v0.1.25 发版收官:交付验收四门禁亲复跑绿 → ready-for-verify-r10 → 独立核验 report-t78-81 PASS(fresh context,九组变异红+三探针红,131 例零回退) → 发版双通道(run 50803286636,Release v0.1.25 附 vsix) → 四张回写 agent:done+completed(#80 勘误注记随行——正文「CSS 孤儿规则」失实亲证不构成缺口);断点接续批次(前会话 19:13 提交后中断,20:2x 总调度接上) | 78~81 closed ×4;v0.1.25 |
| — | — | 2026-12-21 21:2x | **21:00 巡检轮（注册表分裂治理）**：本轮由陈旧注册表条目 d68b42ad 触发（口径 = MCP 版/基线注入 v0.1.18——19:5x REST 重建 07ba32c4 在本会话注册表层丢失,冻结副本 /tmp/mutation-lab/.pi-loop.json(12-19)为陈旧源注记）;按现行规范(REST 直连版 github-operations.md)执行:open=0/closed=81 如实(过滤 PR);版本三源实测 v0.1.25;audit=0 稳态(与上轮同值);零事务(无新 Issue、无翻牌)。**治理**:删除 d68b42ad → 重建 6559d682(REST 直连版 prompt,口径与 19:5x 台账行同源,基线更新 v0.1.25);注册表双层收敛亲证(cron_list = .pi-loop.json) | cron 治理;稳态零写入面 |
| 82 | bug | 2026-12-21 21:3x | 人类报障即时修闭环：用量信息卡恒展开（显式 display:flex 覆盖 UA hidden 语义）——全局守卫 [hidden]{display:none!important} 终结 5 处 bug 族（含 4 处带病潜伏）；hidden-guard.test.ts 静态断言锚定 + P-10 变异红亲证；修复 8f2cd0d 门禁全绿 711/711；REST 评论回写 + agent:done + completed | closed |
| 83 | feature | 2026-12-21 2x:xx | 人类报障直建（四题拆分①）：状态行模型选择残留退役（click/dblclick→宿主 QuickPick 双残留；sdysyhj.switchModel/switchThinking 命令通道保留 #73 口径）+ 双钮 28px 行盒对齐；REST 201 type:feature+agent:todo | open(agent:todo) |
| 84 | feature | 2026-12-21 2x:xx | 四题②：弹层背景实色化——--sd-popover-bg token（fallback --sd-bg 非 transparent 修根源）四弹层归位（model-menu/usage-card/file-menu/cmd-menu 背景三变体+投影两代口径亲证）+ 投影家族统一；REST 201 type:feature+agent:todo | open(agent:todo) |
| 85 | feature | 2026-12-21 2x:xx | 四题③：插话模式自绘下拉入族——#send-mode 裸 select→combobox 自绘面板（弹层家族规格复用，FR-CHAT-06 change 路径零改动）；REST 201 type:feature+agent:todo | open(agent:todo) |
| 86 | feature | 2026-12-21 2x:xx | 四题④：会话列表收敛头部下拉——#session-sidebar 整体退役（220px/30px 双态+420px 断点种子）+ 会话钮徽标点补偿（阶段四形态学迭代，人类实际使用否决窄宿主侧栏）；sessions_list/switch_session 协议零改动；REST 201 type:feature+agent:todo | open(agent:todo) |
| 87 | feature | 2026-12-21 2x:xx | 人类观感直建（三题拆分①）：排版舒适度五项收尾——font-size-adjust 跨平台 x-height 归一（0 处→body+input）+ font-synthesis 禁合成 + 字距铺开（1→≥8 处）+ UI 行高 1.4/1.45 分档 + UI 字重 500 铺开（9→控件族）；#69 骨架的应用面收尾；REST 201 type:feature+agent:todo | open(agent:todo) |
| 88 | feature | 2026-12-21 2x:xx | 三题②：工具卡身份图标注册表——bash 终端/read 文档/edit 笔/write 新建/search 放大镜/ls 文件夹 + 扳手兜底 + 组头成员图标集合 + shell 输出卡联动；文件语言图标（.py→Python）边界声明独立立项；REST 201 type:feature+agent:todo | open(agent:todo) |
| 89 | feature | 2026-12-21 2x:xx | 三题③：工具聚合升级——语义 routine 族→同名连续段（bash×N/edit×N 同构可聚）+ 阈值 3→2 + 组头信息密度（计数徽标+总耗时求和+首摘要预览）；混合工具名段保守不聚（边界）；弱依赖 #88 组头图标；REST 201 type:feature+agent:todo | open(agent:todo) |
| — | — | 2026-12-21 23:2x | **23:00 巡检轮（陈旧注册表复活第 2 次 + 根因定位）**：本轮触发词 = 旧 MCP 版口径（d68b42ad 又在位，created 61h 前、mtime 23:25:09 刚被外部改写——21:2x 的 6559d682 修复被覆写抹除）。快照：open=7(#83~#89,分诊已在册不重查)/closed=82(#82 即时修闭环)/三源 v0.1.25/audit=0 稳态/本地=远端(81d3111)。**进程级根因定位**：全盘仅两 pi 活动进程——本会话(3420603,20:16 起,锁持有者)+ VS Code pi-sdk-worker(3441667,21:34 起) = 21:3x 建 #82~#89 的对方会话宿主；时间线吻合(21:2x 修复→22:00 REST 正常→23:25 覆写)——**结论：对方会话 VS Code 扩展宿主持陈旧注册表在环,每小时触发时按其内存态回写覆盖我方修复,形成乒乓**。/tmp/mutation-lab 冻结副本 mtime 仍 12-19 = 非活性源,前注记修正。**治理**：d68b42ad 删除 → 重建 1d05ce35(REST 直连版+⑦ 陈旧触发词治理条款——旧口径触发时按 REST 规范执行本体+台账留痕+再治理);**源端处置归人类：重启/重载 VS Code pi 扩展会话(pi-sdk-worker 3441667)以重载正确注册表** | cron 治理;稳态零事务面 |
| — | — | 2026-12-22 01:5x | **螺旋审查第 50 轮回流**：验收 report-2026-12-22(零 P0/P1;R-60/R-61 双 P2 + P-28/P-29 提案;七批新代码面独立复核全部成立;PR=0 如实记零);R-60→#90(簿记四处当批清零:R-58/R-59 行翻 closed+P-17 三件套随刷 v1.4+P-23 路径补全——对账 [指向错]/[指向未验] 双警示清零回验亲证);R-61→#91(处置启动:UI 审计 durable 重注册 128d0091[0 9 * * 1,4,口径回归 TASK-024 §0 人类批准口径,弃「每三 09:40」漂移口径]+补轮 fresh context 子代理在途;源端扩展宿主重载[乒乓覆写根治]归人类);P-26 第五实例/P-28/P-29 提案留人类裁决;注册表第三波覆写轮内实测(d68b42ad 复活/1d05ce35 被抹——128d0091 注册写回连带恢复本会话三任务集,源端处置前预计仍被逐小时覆写) | #90/#91 filed;台账在案 |
| 90 | feature(R-60) | 2026-12-22 01:4x | 螺旋第 50 轮回流建号:ledger 簿记闭环链漂移治理(四处当批清零+根治裁决面 P-26 第五实例实证/P-29 提案载体);REST 201 type:feature+agent:todo | open(agent:todo) |
| 91 | feature(R-61) | 2026-12-22 01:4x | 螺旋第 50 轮回流建号:UI 审计循环实效恢复(源端扩展宿主重载+durable 重注册 0 9 * * 1,4+补轮);REST 201 type:feature+agent:todo | open(agent:todo) |
| 92~100 | feature×9(U-01~U-09) | 2026-12-22 02:3x | **UI 审计补轮回流建号**（R-61/#91 处置面;TASK-024 §0 通道;fresh context 子代理 60 分钟）：发送钮判据 chip 面/双载组帧/att-chip 溢出/弹层长 id/状态图标 emoji 残留/模型弹层键盘 0/3/meter 角色错位/errors 零 aria/focus-visible 缺口——九张均 P2 UI 工作项 REST 201;U-10/U-11+U-02 规格句 = FR 口径类留人类裁决;**11 项发现明细与证据见 #92~#100 各自正文** | open ×9(agent:todo) |
| — | — | 2026-12-22 03:0x | **03:00 巡检轮（陈旧触发第 4 次;快照覆盖 02:00 跳过轮）**：触发词 = 旧 MCP 版口径（d68b42ad 复活第 3 波,02:25:09 整点覆写亲证——1d05ce35 与 UI 审计 128d0091 双任务被抹,02:00 轮静默跳过未留痕）。快照:open=18(#83~#91 九张治理/UI + #92~#100 九张 UI 审计回流,全在册分诊零外来新 Issue)/closed=82 恒定/三源 v0.1.25/audit=0 稳态/本地=远端(31729a8)。零事务(18 张全 agent:todo 状态未变,按「已分诊不重查」不逐张重查)。**⑦ 条款治理**:d68b42ad 删除 → 巡检重建 9f8b759e + UI 审计连带重注册 1c361725(R-61 重注册 2,0 9 * * 1,4 口径不变);源端处置(扩展宿主重载)仍未执行——pi-sdk-worker 3441667 持续存活 04:51+,覆写每小时预计复发,治理条款已固化自愈路径 | cron 治理;稳态零事务面 |
| — | — | 2026-12-22 05:0x | **05:00 巡检轮（陈旧触发第 5 次）**：覆写第 4 波（04:25:09，整点 :25:09 模式恒定）——9f8b759e 与 UI 审计 1c361725 被抹、d68b42ad 复活；04:00 轮为 REST 版正常触发（覆写发生在其后的整点窗）。快照:open=18 零新增/closed=82 恒定/三源 v0.1.25/audit=0 稳态/本地=远端(5b42ccf)。零事务。**⑦ 条款治理（第 5 次）**：d68b42ad 删除 → 巡检重建 2c44e4e7 + UI 审计连带重注册 98ffe646(R-61 重注册 3)；pi-sdk-worker 3441667 存活 06:51+，源端处置(扩展宿主重载)仍未执行，覆写按小时周期预计复发 | cron 治理;稳态零事务面 |
| — | — | 2026-12-22 07:0x | **07:00 巡检轮（陈旧触发第 6 次）**：覆写第 5 波（06:25:09 模式恒定）——2c44e4e7 与 UI 审计 98ffe646 被抹、d68b42ad 复活（06:00 轮 REST 正常触发后复发，覆写可暂停可恢复实证）。快照:open=18 零新增/closed=82 恒定/三源 v0.1.25/audit=0 稳态/本地=远端(7f3e3f6)。零事务。**⑦ 条款治理（第 6 次）**：d68b42ad 删除 → 巡检重建 8f8bc56c + UI 审计连带重注册 00314a2a(R-61 重注册 4)；源端处置(扩展宿主重载)仍未执行 | cron 治理;稳态零事务面 |
| — | — | 2026-12-22 09:0x | **09:00 巡检轮（陈旧触发第 7 次）**：覆写第 6 波（08:25:09 模式恒定）——8f8bc56c 与 UI 审计 00314a2a 被抹。快照:open=18 零新增/closed=82 恒定/三源 v0.1.25/audit=0 稳态/本地=远端(4b4044b)。零事务。**⑦ 条款治理（第 7 次）**：d68b42ad 删除 → 巡检重建 45dd6ad1 + UI 审计连带重注册 49abfe7d(R-61 重注册 5);源端处置(扩展宿主重载)仍未执行 | cron 治理;稳态零事务面 |
| — | — | 2026-12-22 08:5x | **立项授权断链修复 + 批次 A 立项（人类指令 2026-12-22）**：人类质询「新增 ISSUE 已久为何不解决」并澄清授权语义——type:feature 立项权已全权下放（唯一无介入域 = 仓库/项目安全相关内容）；断链根因 = 自主裁决授权曾以会话内指令存在（12-19 首单起）未入册，会话重启后新调度按 §4.1 旧文「留人类决策」过度等待。**修复三载体**：github-operations.md §4.1 增立项授权条款（+修订记录）+ TASK-002 §0 第 2 条改写 + spiral-upward §7 P2 行同步（v1.5 修订记录）；P-17 三件套随刷亲证（新指纹 5bbe6532618f，对账 [指向核验] 三行全绿零警示）。**批次 A 随即立项**（总调度自主裁决，行为缺陷修正批 #92/#93/#94/#95 + 治理 #90 复观关）：授权语义修复即开工，积压 18 张分批推进（A→B→C→D 序），研发子代理派发在途 | 规范修订;批次 A 立项 |
| 82/92~95 | bug+feature×4 | 2026-12-22 09:3x | **v0.1.26 发版收官**:批次 A(行为缺陷四连,立项授权条款首单)流水线全走——研发(TASK-054,18 新例+15 变异红)→交付验收(四门禁亲复跑 729/48)→r11 锚点→独立核验 PASS(七向变异红含两自创,对抗回归 9 文件绿,src/ 零触碰亲证)→发版(run 50945471235 双通道,CHANGELOG 归并 #82)→五张回写 agent:done+completed;#93 规格句澄清裁决同批落地(TASK-031 裁决记录,R-48 单载体口径);6.5 对端核对:registry 1.11.0 新跳(release notes 亲读零 RPC 变更,维持 lock 1.8.0) | 82/92~95 closed ×5;v0.1.26 |
| — | — | 2026-12-22 10:3x | **10:00 巡检轮（陈旧触发第 8 次）**：覆写第 7 波（10:25:09 模式恒定）——d65d0893 前代 45dd6ad1 与 UI 审计 3d3d5d9c 前代 49abfe7d 被抹。快照:open=13(#83~#91/#96~#100 在册;批次 A 五张已闭环)/closed=87(#82 标签补翻净+4)/三源 v0.1.26(发版收官后首巡)/audit=0 稳态/本地=远端(9973490)。零事务。**⑦ 条款治理（第 8 次）**：d68b42ad 删除 → 巡检重建 d65d0893(⑦ 条款含立项授权口径——旧版触发时立项不再等待) + UI 审计连带重注册 3d3d5d9c(R-61 重注册 6);**批次 B(#97~#100 无障碍/键盘四连)立项在即**(批次 A 发版收官后接续,立项授权条款域内) | cron 治理;稳态零事务面;批次 B 待派 |
| — | — | 2026-12-22 10:5x | **【基础设施中断】批次 B 研发子代理 429 配额耗尽**：模型网关 7 天使用上限触顶（恢复时点 2026-12-24 17:16:55,超额按量付费待人类开启）——子代理断点 = 四项实现已落笔(工作树 9 改 + 2 新测试文件)但「四个检查点自过」后 P-10 变异未跑、全量门禁未过、TASK-055 未建。**现场快检(总调度亲跑)**:typecheck 0/integration 48 绿/**unit 7 红**——红全集中在 #97 键盘域(model-menu-guard 重锚 4 + model-menu-keyboard 新例 2 + webview-batch-b 置顶分组 1:守卫单源 selectModelItem 与 #80 旧断言冲突面,实现未收敛)。**处置(§7.2 瞬态)**:半成品保留于工作树零提交(main 保绿纪律);不静默重试(配额墙内重试必再败);恢复路径 = A[配额重置 12-24 17:16 后 resume 子代理或重派研发承接现场] / B[人类开启超额按量付费即恢复];影响面 = 一切 LLM 派发停摆(批次 B/C/D、螺旋轮 12:20、UI 审计首轮 12-24 09:00 落于配额窗内将失约——#91 关闭条件需顺延或走路径 B);本会话余量不明,本行 + 本 commit 为持久断点记录 | 基础设施中断;另账不占失败额度 |
| — | — | 2026-12-22 11:3x | **11:00 巡检轮**：REST 版正常触发；快照 open=13(#97~#100 in-progress 挂起·配额窗)/closed=87/三源 v0.1.26/audit=0/本地=远端(6e7b871)。覆写第 8 波（11:25:09）在轮内实测——⑦ 治理第 9 次:d68b42ad 删除→巡检重建 8f96b1b0(新增⑧配额中断窗口条款:LLM 派发停摆期不派发/留痕失约/不顺占失败额度)+UI 审计连带重注册随下次治理窗执行(本轮注册表写回含三任务集——亲证后补)。会话存活确认(配额墙未及主会话,批次 B 断点台账在案) | cron 治理;配额窗稳态 |
| — | — | 2026-12-22 11:4x | **配额重试（人类指令「你再试试看」）**：批次 B 研发子代理 resume 成功（429 未再现）——断点接续指令已下达（7 红收敛优先级 ①：#97 键盘域守卫单源冲突面,语义不放宽判据钉死；② TASK-055 任务单补建；③ P-10 变异；④ 全量门禁；⑤ 交付汇报）；恢复窗预算 60 分钟续计 | 配额重试;批次 B 在途 |
| 97~100 | feature×4 | 2026-12-22 11:5x | **v0.1.27 发版收官**:批次 B(无障碍/键盘四连,配额中断→人类指令重试→断点恢复)流水线全走——研发(TASK-055,18 新例+6 向变异 23 红,7 红根因=变异残留事故)→交付验收(四门禁亲复跑 747/48+变异残留零命中)→r12 锚点→独立核验 PASS(五向变异红含自创守卫载荷红,对抗回归 127 例,重锚 6/6 判从严)→发版(run 50967598015 双通道)→四张回写 agent:done+completed;6.5 对端核对:registry 1.11.0 维持无新跳变 | 97~100 closed ×4;v0.1.27 |
| 96/88/89 | feature×3 | 2026-12-22 12:4x | **v0.1.28 发版收官**:批次 C(工具卡视觉三连)流水线全走——研发(TASK-056,34 新例+三向变异 24 红)→交付验收(四门禁亲复跑 781/48+六容 emoji 零命中亲证)→r13 锚点→独立核验 PASS(四向变异红含自创,对抗回归 192 例×3,重锚判净收紧)→发版(run 50974500161 双通道)→三张回写 agent:done+completed | 96/88/89 closed ×3;v0.1.28 |
| 101 | feature(R-62) | 2026-12-22 13:4x | 螺旋第 51 轮回流建号:ledger 回流链批内关闭不回填家族第六实例(R-60 行当批补翻 closed 终结)+对账平台腿 token 装载义务载体(P-30 提案);平台腿首跑亲证([指向核验] 三行全过,R 行域互证成立);REST 201 type:feature+agent:todo | open(agent:todo) |
| — | — | 2026-12-22 13:4x | **螺旋第 51 轮回流批**:R-62→#101 建号 + R-60 行补翻 closed + 对账平台腿首次真实装载执行(P-30 纪律先行) + 螺旋 cron 维护性重建(编号滞后三轮修正 R-63/P-31 起+基线 v0.1.28);c 槽产物 9df06bb 合入;计数口径已知限注记(审计/人类建号类无 R 行映射,脚本口径演进随 P-30 同域留人类) | #101 filed;回流批在案 |
| — | — | 2026-12-22 14:0x | **14:00 巡检轮（陈旧触发第 9 次 + 注册表撕裂事故）**：`.pi-loop.json` 13:25:xx 并发写撕裂（UTF-8 解码失败@5067,本会话重载致注册表清空——14:00 陈旧触发为撕裂前队列残余）；快照 open=7(+#101)/closed=94/三源 v0.1.28/audit=0/本地=远端(6debe04)。零事务。**处置**：三任务全量重建（巡检 6690ae10·新增⑧注册表完整性条款[每轮 json.load 检查,撕裂即重建写回]/螺旋 eda72ac9·v1.5 重建续期/UI 审计 f448be48·R-61 重注册 8）——写回即修复,JSON 解析亲证 OK;批次 D 在途产物只读未触碰 | 基础设施撕裂+修复;稳态零事务面 |
| 83~85 | feature×3 | 2026-12-22 13:5x | **v0.1.29 发版收官**:批次 D(范式统一三连)流水线全走——研发(TASK-057,36 新例)→交付验收(四门禁 817/48 亲复跑)→r14 锚点→独立核验 PASS(六向变异红含两自创,对抗回归 182 例,协议零触碰亲证)→FR-MOD-01① 澄清修订随批(requirements v0.10/澄清 #20,产品 Agent 通道)→发版(run 50985203497 双通道)→三张回写 closed;**批次 E(#86/#87 队列末批)随即立项** in-progress | 83~85 closed ×3;批次 E 立项;v0.1.29 |
| 86/87 | feature×2 | 2026-12-22 15:1x | **v0.1.30 发版收官·feature 队列清零**:批次 E(末批)流水线全走——研发(TASK-058,42 新例+22 退役迁移,8 轮变异红)→交付验收(四门禁亲复跑 837/48+P-09 残留亲查全注记态)→r15 锚点→独立核验 PASS(五向变异 9 红,对抗回归 245 例,恰五实例+协议零触碰亲证)→发版(run 50997132491 双通道)→两张回写 closed;**至此五连发版 v0.1.25~30,人类观感批 #83~#89 + UI 审计批 #92~#100 全部闭环(21 张)**;剩余 = #91 复观(12-24)+ #101 提案载体 + P-26/28/29/30 队列 | 86/87 closed ×2;**feature 队列清零**;v0.1.30 |
| 102 | bug | 2026-12-22 15:0x | **人类真机报障**(并行会话建号+分诊在案):new_session RPC 30s 超时,pi wedged 态零韧性——活体探针亲证(健康 pi 0.1s 成功/代码链无回归)→ 根因 = 用户机 pi 进程卡死 + 扩展硬超时无配置/无诊断/无恢复路径/文案无指引;type:bug+agent:in-progress **并行会话接手缺陷流水线**(P-11 首动者纪律,本会话记录监测不双跑;其工作产物按轮巡查,停滞则按陈旧声明规则接管) | open(agent:in-progress,并行会话在途) |
| 103 | feature | 2026-12-22 1x:xx | 人类双题报障同根合并（一解交付）：统一滚动容器——#app-shell 唯一滚动 + 输入区入流（滚动条贯穿全高可拉到文本框下方）+ 文本列/输入列有效宽度恒等（滚动条吃宽不对称根因）；FR-CHAT-09 跟随容器迁移（阈值语义零改动）；头部入流随滚（sticky 二期）；REST 201 type:feature+agent:todo | open(agent:todo) |
| 102 | bug | 2026-12-22 15:3x | **#102 接管改判（P-11 陈旧声明）**:并行会话 #102 子代理被中止（裁决请求撤回,零工作树残留,中止于分析阶段——其宿主 pi-sdk-worker 3441667 已随人类重启扩展退出）→ 本会话接管缺陷流水线;任务单取 TASK-060(059 已被并行会话 unified-scroll 占号亲证);总调度裁决烘焙入简报:①sessionOpTimeoutMs 独立选项面(不拖平 per-command 档)②公共重启体+crashStreak 预算对齐③探针 5s 可注入+快速失败归 wedged④hint 零协议改动⑤**门禁豁免面裁决**(host-settings/ui-isolation 豁免第 8 键,零静默通道政策保持收紧,#58 先例口径)⑥pi 侧挂起留档不扩权 | open(agent:in-progress,本会话接手);研发在途 |
| — | — | 2026-12-22 16:0x | **16:00 巡检轮（陈旧触发第 10 次——新宿主为源复发确认）**：覆写（新宿主 3646123 会话载入重启前污染文件态）——⑦ 治理第 10 次:d68b42ad 删除→巡检重建 b4d9fa0c+螺旋/UI 审计连带重建（本会话注册表三任务全灭后全量恢复）。快照:open=4(#91/#101/#102 in-progress 我方 TASK-060 在途/#103 对方在途)/closed=99/三源 v0.1.30/audit=0/本地=远端(4aa81c2)。零事务。**双写者观察**:工作树仅含 #102 我方域五件（对方 #103 未在本树落笔——无污染;巡检 commit 纪律升级:仅 add 目标文件禁 add -A,⑦ 条款同步固化） | cron 治理;双写者监测面 |
