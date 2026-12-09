# TASK-020 ｜ P 提案实际落地批次（#37/R-35——16 条 accepted P 提案真实落进指定落地面）

> 来源：人类裁决「立项解决」（TASK-017 整批宣称的反证现场，经通道 B 转呈 Issue #37 / R-35，type:feature）
> 性质：流程基线落地 + 门禁代码落地（DevelopmentGuidelines 修订 + 2 个新门禁测试 + 1 个对账脚本；**零运行时代码变更、不发版、不 commit、无平台写操作**）
> 写权限（纪律）：`DevelopmentGuidelines/**`、`docs/tasks/TASK-020*.md`、`test/unit/`（两个新门禁文件）、`scripts/`（新）；禁改 `src/`、`webview/`、运行时与发版载体（package.json/CHANGELOG 仅演练注入后即还原，git status 净）；`docs/review/ledger.md` **只读**（P-17 是把证据义务写成条款，不改历史行）。
> 执行者：研发 Agent（worker 子代理，fresh context）；预算 90 分钟。

## 0. 背景与批前核验

- **R-35 三面反证复核成立**（本批开工前亲证）：DevelopmentGuidelines 五文件 mtime 全停（11-20 15:05 / 11-27 ×3 / 12-06 17:30——无一落 12-08 处置窗）；TASK-017 的 0dd6325 仅触碰 ledger/任务单/technical-design；逐条内容 grep 零命中（P-01 同负载/P-16 对账/P-11/P-12/P-03 重复键）。「整批批准落地」= 批准（accepted）≠ 落地（landed）。
- 批次口径：**逐条落地语义以 ledger.md「治理动作」列为准**（任务书约定）；落地前逐条核对既有基线防重复增设（P-05 已于 TASK-011 F 落地、P-08 已于 TASK-016 落 6.5、P-06/P-15 的 golden README 侧载体已于 TASK-011 D / TASK-016 落地——本批补规范条款侧与缺口面）。

## 1. 逐 P-NN 落地清单（落地面 → 文件 → mtime → 状态）

| P-NN | 落地面（文件:位置） | mtime | 状态 |
|---|---|---|---|
| P-01 | development-guidelines.md 第二部分 §5 审批点 1 审查项（迁移/重构/重写必含同负载对比验收条款+工程智慧清单，缺项退回）+ §6 requirements.md 必填结构（同条款模板化：指标+方法+数字+可复现命令） | 12-09 20:31 | ✅ 落地 |
| P-02 | development-guidelines.md §6 requirements.md 必填结构（NFR 可判定代理指标+不可见残差声明+「外部输入→展示通道」FR 必填小节）+ 第一部分 §6 第 7 条（核验侧：代理不可见面显式留痕——真机项升门禁或显式豁免） | 12-09 20:31 | ✅ 落地 |
| P-03 | **test/unit/pkg-structure.test.ts**（新门禁，5 用例：①键数一致/②零版本范围/③无用依赖/④未声明依赖/⑤P-10 探针） | 12-09 20:01 | ✅ 落地（代码面） |
| P-04 | development-guidelines.md 附录「缺陷登记索引」：登记纪律条款（真实使用暴露缺陷无论修复路径必须登记 #D-NN；#D-09/#D-10 待总调度按批补入索引表——详案已在 TASK-018） | 12-09 20:31 | ✅ 落地 |
| P-05 | （已落地项）development-guidelines.md 第一部分 §5 第 8 条（TASK-011 F，2026-11-27） | 复核在位（本批未改该条） | ✅ 复核在位，不重复增设 |
| P-06 | development-guidelines.md 第一部分 §5 第 9 条（golden fixture 四类剧本类别清单义务：①时序交织②会话生命周期③异常路径④多轮/中止；判定载体=golden README 覆盖表——覆盖表在 README、义务在规范） | 12-09 20:31 | ✅ 落地（规范侧；README 侧 TASK-011 D 已在位） |
| P-07 | development-guidelines.md 第一部分 §4.5 第 1 条（direct 依赖跳版须附 tarball 级传递 delta 清单，范本 report-2026-11-25b §1.3 + 批次排序声明禁同批混行） | 12-09 20:31 | ✅ 落地 |
| P-08 | versioning.md §5 步骤 6.5 ② 升「真实 pi **端到端**冒烟」全语义（非 fixture 回放/非 fake-pi-cli）+ §8 第 6 条禁止项（无端到端冒烟留痕不得发版，回指 6.5 ②） | 12-09 20:17 | ✅ 落地（既有 6.5 ①③ 不动；对端核对已执行两版为既有事实） |
| P-09 | development-guidelines.md 第一部分 §4.5 第 2 条（退役/还原/迁移收尾门双清单：删除完备性 grep 核对 + 被删测试能力去向声明） | 12-09 20:31 | ✅ 落地 |
| P-10 | development-guidelines.md 第一部分 §6 第 8 条（门禁类测试可绕过性自查义务：≥1 假阳/假阴反证探针实测或不可绕论证，自查落测试注释/核验报告） | 12-09 20:31 | ✅ 落地 |
| P-11 | development-guidelines.md 第一部分 §7 第 6 条（多会话共享 cwd 并发写防护：写前置并行探测[HEAD/基线、mtime+内容指纹、lock PID]+写入紧前重探+退让 b/c 槽；10 例实证为背景） | 12-09 20:31 | ✅ 落地 |
| P-12 | github-operations.md §4.1 供应链巡检条款（每轮 `npm audit --package-lock-only` 结果留痕 + 非 0 即报；R-24/R-26/R-32 三先例） | 12-09 20:19 | ✅ 落地（TASK-002 剧本不在本批写权限，落 DevelopmentGuidelines 巡检条款面） |
| P-13 | **双落地**：①versioning.md §3 检查命令 ⑤（`test "$(grep -cE "^## ${VERSION}( |$)" CHANGELOG.md)" -eq 1`——词边界锚定防 0.1.1x 前缀误计）；②**test/unit/release-consistency.test.ts**（新门禁，4 用例：①条目唯一性/②条目内 #D-NN/R-NN/Issue 引用存在性/③tag 存在性提示/④P-10 探针） | 12-09 20:17 / 20:03 | ✅ 落地（命令亲跑 exit 0） |
| P-15 | development-guidelines.md 第一部分 §4.5 第 3 条（release-notes 声明增量逐条直接断言或显式豁免+理由；golden 录制与锁定版本解耦须重录或豁免；收尾锚点 grep——映射表范本=golden README 1.8.0 增量映射） | 12-09 20:31 | ✅ 落地 |
| P-16 | github-operations.md §4.3 第 5 条（闭环回填对账：R-NN Issue 关闭/P-NN 裁决随批翻 ledger 行 + 关闭提交内附对账 grep 留痕）+ **scripts/ledger-reconcile.py**（新脚本：R/P 行 Issue 号↔平台两态+not_planned 注记核验+计数等价+P 行行内一致[R-35 矛盾检测]+P-17 三件套警示；--dry-run/严格双模，token 只读 env 不内置） | 12-09 20:19 / 20:05 | ✅ 落地 |
| P-17 | spiral-upward.md §6 纯追加小节（P-NN 状态翻转证据义务：accepted 须附落地面三件套[路径+mtime+commit]；无证据只可 approved-pending-execution；批准≠落地）+ 修订记录 v1.3 | 12-09 20:20 | ✅ 落地（ledger.md 只读未动——历史行不改，纯追加条款） |

## 2. 新增门禁说明

### 2.1 test/unit/pkg-structure.test.ts（P-03，5 用例）

- **① 键数一致**：`parsedKeyTotal(JSON.parse(pkg)) == rawKeyTotal(原文)`——字符级字符串感知扫描计原文键数，JSON.parse 静默取后者，差值=重复键数（顶层+嵌套全检出；R-01 四组重复键全绿穿透类的拦截面；与 ui-versions ⑥ 互为独立双保险）。
- **② 无版本范围漂移**：全依赖精确版本（零 ^/~/>= 前缀）——与 ui-versions ② 同口径；ui-versions ①~④ 锁具体版本基线、本门禁锁结构属性，互补不重复数字。
- **③ 无用依赖**：声明集 ⊆ 消费集——消费 = import/export-from/副作用 import/动态 import/require/require.resolve 的**语法位置**说明符包根 + `@vitest-environment` 注解指令包名；豁免清单（@types/node/@types/vscode/typescript）与实存对账防过期漂移。
- **④ 未声明依赖**：消费集 ⊆ 声明集——**ui-versions ⑦ 单向检测的补反向**：import 解析不得靠 node_modules 传递提升/幽灵装运（供应链静默覆盖类，R-01 同族）。
- **⑤ P-10 自查**：探针组锁进套件——重复键检测器双探针、isExact 边界、说明符提取不可绕论证（字符串/注释/正则/模板内容里的 import 形态一律零提取；插值内动态 import 仍命中）、包根归类、幽灵依赖合成面检出。
- 实现要点：说明符提取 = 自研字符串感知逐态走查 lexer（token 流上匹配语法位置；模板插值嵌套花括号栈含 R-21 递减分支同源逻辑）。**不依赖 typescript JS 编译器 API——本仓 typescript 7.0.2 仅暴露 version/versionMajorMinor（实测），无 createSourceFile**。

### 2.2 test/unit/release-consistency.test.ts（P-13，4 用例）

- **① 条目唯一性**：`## ${pkg.version}` 恰 1 条（词边界锚定：`## 0.1.1` 不误计 `## 0.1.11`——ledger 模板 `grep -c "^## ${VERSION}"` 前缀形态的已知缺口，⑤ 探针锁定）。
- **② 条目内引用存在性**：当前版本条目节的 #D-NN（权威面=缺陷登记索引/ledger/任务单）、R-NN（ledger 主表行形态 `| R-NN |`——R-10/R-11 未启用无行即不通过）、#Issue 号（ledger/任务单）逐条核验——R-28 幻影 #D-24 类拦截。**边界如实声明**（第 17 轮 P-13 边界输入）：存在性不核「指向错」（R-24 双误引类），语义三向核对属后续升级域；作用域=当前条目节（历史勘误叙事如 0.1.13 节的 #D-24 处置性提及不计入）。
- **③ tag 存在性提示**：`git tag -l v${version}` 缺失 → console.warn（提示级——发版窗步骤 2 递增与步骤 7 打标间合法滞后，硬断言会误红；发版态权威核验=versioning.md §3 ③）。
- **④ P-10 自查**：唯一性/双条目注入/前缀碰撞/引用提取与作用域/幻影判定/负向前瞻防 #D-9 误配 #D-99x 探针组。
- 当前 HEAD 实况：0.1.16 条目恰 1 条 ✓；条目内 #39/R-37/#D-09/R-05 全部可溯 ✓；tag v0.1.16 存在（提示不触发）✓。

### 2.3 scripts/ledger-reconcile.py（P-16 载体）

- 对账口径五腿：①R 行↔平台两态（行内首个 Issue 号为映射）②not_planned 注记核验（平台 not_planned 关闭的行文本须含注记——R-03/R-13/R-14 口径）③计数等价（非 closed/dismissed R 行数==平台 open Issue 数，注入口径计全部）④P 行行内一致（proposed⟺待裁决；accepted/dismissed 不得仍挂待裁决——R-35 行内矛盾检测）⑤P-17 三件套（警示级，历史行缺失归 R-35/#37 处置面）。
- 模式：严格模式漂移 exit 1 / 无 token exit 2（不完整≠通过）/ `--dry-run` 只报不判恒 exit 0；token 读 GITHUB_TOKEN/GH_TOKEN（不内置不回显）；owner/repo 自 `git remote get-url origin` 解析（不凭记忆写坐标）；**零写动作**（只读 ledger+git remote+REST GET）。
- 本批实跑（无 token 本地腿）：`--dry-run` exit 0；本地腿检出 15 项漂移（P-01~P-16 accepted 行去向列仍「待裁决」——即 R-35 行内矛盾，**ledger 只读纪律下如实呈报，不改历史行**；P-17 警示 15 行缺三件套，同归 R-35/#37 处置面）。严格模式无 token exit 2 实证。

## 3. P-10 注入演练留痕（实做，非纸面宣称）

- **演练 A（P-03 重复键）**：向 package.json 顶层注入第二处 `"version": "0.1.16"`（JSON 仍合法可解析——重复键静默取后者即 R-01 危害机理）→ `npx vitest run test/unit/pkg-structure.test.ts` → **断言 ① 红**：`AssertionError: package.json 存在重复键（JSON.parse 静默取后者）：解析后键总数 ≠ 原文键总数: expected 113 to be 114`（1 failed | 4 passed）→ `git checkout -- package.json` 还原，git status 净。
- **演练 B（P-13 双条目）**：向 CHANGELOG.md 复制一行 `## 0.1.16 — …` 标题（R-27 竞速写入形态）→ `npx vitest run test/unit/release-consistency.test.ts` → **断言 ① 红**：`AssertionError: CHANGELOG 当前版本 0.1.16 条目数 ≠ 1（…≥2 = 双会话竞速重复写入，R-27 类）: expected 2 to be 1`（1 failed | 3 passed）→ `git checkout -- CHANGELOG.md` 还原，复跑全绿。
- 演练即 ledger P-03/P-13 行「可判定验收方式」的门禁载体形态：**人为注入必红 + 当前 HEAD 必绿**——两条件均亲证。

## 4. 门禁全绿（验收输出摘要）

| 门禁 | 命令 | 结果 |
|---|---|---|
| typecheck | `npm run typecheck` | exit 0 |
| unit | `npx vitest run test/unit` | **22 文件 / 210 用例全绿**（批前基线 20/201；+2 文件 +9 用例 = pkg-structure 5 + release-consistency 4） |
| integration | `npx vitest run test/integration` | 8 文件 / 46 用例全绿（零弱化，未触碰既有测试） |
| 裸跑 | `npx vitest run` | **30 文件 / 256 用例全绿**（批前 28/247） |
| audit | `npm audit --package-lock-only` | found 0 vulnerabilities, exit 0 |
| §3 ⑤ 新命令 | `test "$(grep -cE "^## $(node -p …)( |$)" CHANGELOG.md)" -eq 1` | exit 0（PASS） |
| 对账脚本 | `python3 scripts/ledger-reconcile.py --dry-run` | exit 0（本地腿报告如 §2.3） |

既有测试零弱化：本批未修改任何既有测试文件（git status 净 + 仅 3 个新文件/目录）；ui-versions.test.ts（含 ⑤⑥⑦⑧）原样未动，新门禁为独立第二门禁。

## 5. 进度日志

- 2026-12-09 19:4x 研发 Agent（worker）立项：读 ledger P 行（治理动作列）/TASK-017 反证现场/DevelopmentGuidelines 五文件全量；R-35 三面反证批前复核成立。
- 20:01 P-03 门禁落地（pkg-structure.test.ts，5 用例，首跑全绿）；20:03 P-13 门禁落地（release-consistency.test.ts，4 用例，首跑全绿）。
- 20:05 P-16 脚本落地（ledger-reconcile.py）；--dry-run 本地腿实跑（15 项 R-35 行内矛盾如实呈报——ledger 只读纪律）+ 严格模式无 token exit 2 实证。
- 20:12~20:20 DevelopmentGuidelines 四文件条款落地（development-guidelines 9 项条款 + 修订记录；versioning §3 ⑤/6.5 ②/§8 ⑥ + 修订记录；github-operations §4.1 P-12/§4.3 ⑤ P-16 + 修订记录；spiral-upward §6 P-17 + 修订记录 v1.3）。
- 20:2x 门禁全绿亲跑（typecheck/210/46/256/audit 0）；P-10 注入演练 A/B 实做（红→还原→复绿）；本任务单落盘。
- 20:3x 收尾：mtime 采集（§1 表）、git status 净复核（仅 scripts/ + 2 新门禁文件 + 本任务单，DevelopmentGuidelines 为 .gitignore 本地面）。

## 6. 断点与移交事项（总调度域）

- **不 commit / 不发版 / 无平台操作**（纪律）：产物留工作区待总调度验收提交；DevelopmentGuidelines/ 为本地不入库面（.gitignore 既有约定），其修订的证据形态 = 本任务单 §1 的 mtime 三件套口径（P-17 自身义务的首次实践：路径+mtime+本任务单承载的批次留痕）。
- **ledger P 行状态与去向列**：本批为 16 条 P 提案真实落地，但 ledger.md 只读——P 行「accepted + 待裁决」行内矛盾（R-35 域）与 P-17 三件套回填/状态改判属总调度按批处置面（对账脚本已如实呈报 15 项）。
- **P-04 索引表补行**：#D-09/#D-10（TASK-018 详案在册）补入 development-guidelines 附录集中索引表属总调度批次动作（登记纪律条款本批已落，详案可 grep）。
- **TASK-002 剧本侧 P-12**：落点选择 DevelopmentGuidelines 巡检条款（github-operations §4.1）——TASK-002 任务单不在本批写权限；若总调度欲在巡检剧本同步登记，属后续小批次。
- **P-13 ② 边界**：存在性核验不设防「存在但指向错」（R-24 双误引类）——第 17 轮边界输入维持已登记态，语义三向核对属后续升级域（如实声明于测试注释与 §2.2）。
- 下轮审查回验入口：P-03/P-13 门禁注入演练复测（§3 留痕为范本）、ledger-reconcile 全腿（带 token）实跑、P-01/P-02 于下一个需求/迁移批次的模板生效回验。

## 7. 总调度验收与闭环(2026-12-09 20:5x)

- 验收:门禁 210/46/裸跑 256/audit 0 亲复跑;产物 commit **abee183**(新门禁×2+对账脚本+任务单);ledger P 行 16 行证据回填(已落地+commit+三件套指向 §1);P-04 索引 #D-09/#D-10 补行+修订记录;**#37/#38 REST 回写关闭**(agent:done+completed,终态评论带全部证据链)。
- 移交事项处置:①P 行回填✅ ②索引补行✅ ③TASK-002 剧本侧 P-12 维持 DevelopmentGuidelines 落点(巡检剧本同步属后续小批次)。
- **TASK-020 闭环;人类裁决批次(#37/#38/#39)全部闭环,Issue 队列清零。**

### §8 内容指纹腿补全(P-17 三件套第三腿,2026-12-10 R-38 处置随行)

- DevelopmentGuidelines/development-guidelines.md:sha256:a57a6ae883fc
- DevelopmentGuidelines/versioning.md:sha256:767b378b42ff
- DevelopmentGuidelines/github-operations.md:sha256:7c01442e3bd4
- DevelopmentGuidelines/spiral-upward.md:sha256:8dc42916d6b3
