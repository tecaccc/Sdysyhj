# TASK-023（P-18 契约锚定）｜ #42/R-40 逐一解决批次第 6 项——messages-render-budget 门禁判据解耦 + P-18 条款落地

> 来源：人类裁决「逐一解决」——第 6 项：**#42**（R-40 性能门禁常量篡改盲区：`test/unit/messages-render-budget.test.ts` 断言判据常量自引被测实现导出常量——判据与被测同源恒真，`R37_RENDER_THROTTLE_MS` 80→1 后门禁 4/4 恒绿；阈值常量 `R37_RAF_LIMIT_BYTES` 篡改有防御（双向红），唯节流值方向裸露）。
> 修复方向 = P-18 提案条款（ledger P 表行在册）：门禁断言判据常量须与被测实现**解耦**（测试侧独立锚定），被测常量漂移即红。
> 写权限（纪律）：`test/unit/messages-render-budget.test.ts`、`DevelopmentGuidelines/development-guidelines.md`、`docs/tasks/TASK-023*`；不 commit；禁平台操作；`docs/review/ledger.md` 只读——**P-18 行维持 proposed**（条款落地但裁决状态翻转留总调度批，不扩权）；#D 索引不受影响（R-40 = 审查发现的门禁强度盲区，非真实使用暴露缺陷，不进 #D-NN 序列）。
> #D-11 教训执行：门禁改造后本地全量 + CI 形态自查（改造零新增本地文件依赖——判据为仓内测试侧字面量，无 fs 读取面）。
> 执行者：研发 Agent（worker 子代理，fresh context）；预算 90 分钟；2026-12-18 21:1x~21:3x 执行。

## 1. 判据解耦改造（test/unit/messages-render-budget.test.ts；git diff 亲核见 §3）

测试侧新增独立字面量常量（来源注随定义，P-18 口径）：

- `TEST_EXPECTED_THROTTLE_MS = 80` —— 来源 = TASK-019 §1 人类裁决区间「50~100ms 定时器」的自定落定值（实现侧 `R37_RENDER_THROTTLE_MS` 注释同源锚定同一裁决）；
- `TEST_EXPECTED_RAF_LIMIT = 8192` —— 来源 = R37 剖析口径 8KB 分档阈值（buffer.length UTF-16 码元；实现侧 `R37_RAF_LIMIT_BYTES` 注释同源）。

判据位逐点改造（判据输入源 R37_* → TEST_EXPECTED_*；**断言集合不变**，见 §3 对照）：

| 位 | 改造前（判据自引） | 改造后（测试侧独立锚定） |
|---|---|---|
| 断言① 首渲染下界 | `renderTimes[0] ≥ R37_RENDER_THROTTLE_MS` | `renderTimes[0] ≥ TEST_EXPECTED_THROTTLE_MS` |
| 断言① 相邻间隔下界 | `interval ≥ R37_RENDER_THROTTLE_MS`（含失败消息文案） | `interval ≥ TEST_EXPECTED_THROTTLE_MS` |
| 断言① 「非每帧」计数上界 | `≤ floor(时窗/R37_RENDER_THROTTLE_MS)+1` | `≤ floor(时窗/TEST_EXPECTED_THROTTLE_MS)+1` |
| 断言② 阈值端点驱动 + 长度下界 | `"x".repeat(R37_RAF_LIMIT_BYTES)` / `length ≥ R37_RAF_LIMIT_BYTES` | `"x".repeat(TEST_EXPECTED_RAF_LIMIT)` / `length ≥ TEST_EXPECTED_RAF_LIMIT` |
| 断言③ 升档跨阈值驱动 | `"x".repeat(R37_RAF_LIMIT_BYTES)` | `"x".repeat(TEST_EXPECTED_RAF_LIMIT)`（阈值上调方向的锚点：8198 未越上调阈值即帧冲刷渲染红） |
| 断言③ 升档时序步进（79/80 双向界） | `advance(R37_RENDER_THROTTLE_MS - 1)` / `advance(1)` | `advance(TEST_EXPECTED_THROTTLE_MS - 1)` / `advance(1)`（节流值下调早渲染红 / 上调 80ms 未到期红） |
| 断言③ 升档长度下界 | `length > R37_RAF_LIMIT_BYTES` | `length > TEST_EXPECTED_RAF_LIMIT` |

被测常量唯一保留用法（**纯驱动，非判据**；判据/驱动分离注释留痕于文件头与用例内）：

- 断言③ finalize `advance(R37_RENDER_THROTTLE_MS)` —— 推被测自身悬挂窗到期、使迟到回调真正执行（写往已脱离文档的旧视图根）；用被测常量恰恰保证**任何节流值下**该兜底属性都被真实演练（若换测试侧字面量，节流值上调时迟到回调不到期、非污染属性沦为空转）。判据在上行 `expect` 字面量（`"FINAL authoritative text"` / `not.toContain("streaming partial")`），与本常量无关。
- import 面相应收敛：`R37_RAF_LIMIT_BYTES` 自 import 移除（全部用法已测试侧锚定）。

## 2. P-10 变异自证（/tmp 副本注入演练，零仓库污染、用后即清；范本 = report-2026-12-10 §2.2 变异表）

演练环境：`cp -a` 工作区 → /tmp 副本（含未提交改造）；变异 = sed 改 /tmp 副本 `webview/render/messages.ts`，还原 = `git checkout --`；门禁命令 = `npx vitest run test/unit/messages-render-budget.test.ts`；演练后 /tmp 副本已删除。

| 变异 | 方向 | 门禁结果（改造后测试） | 红点 |
|---|---|---|---|
| 对照腿：改造前测试（git HEAD 38d6804）+ `R37_RENDER_THROTTLE_MS` 80→1 | 下调 | **4/4 全绿（恒绿盲区复现）** | ——判据自引形态复刻 R-40 在册实证（report-2026-12-10 §2.2 同值）；还原实现、恢复改造后测试 |
| ① `R37_RENDER_THROTTLE_MS` 80→**1** | 下调 | **红（2 failed / 2 passed）** | 断言①（首渲染 1ms < 80 + 相邻间隔 1ms < 80）+ 断言③ 升档（79ms 步进内早渲染） |
| ② `R37_RAF_LIMIT_BYTES` 8\*1024→**1024** | 下调 | **红（1 failed / 3 passed）** | 断言②（阈值端点 8192 码元被判入定时器档，帧冲刷不渲染，长度 0 < 8192） |
| ③ `R37_RENDER_THROTTLE_MS` 80→**300** | 上调 | **红（1 failed / 3 passed）** | 断言③ 升档（80ms 步进时定时器未到期，"small " 未上屏——上界锚定） |
| ④ `R37_RAF_LIMIT_BYTES` 8\*1024→**16\*1024** | 上调 | **红（1 failed / 3 passed）** | 断言③ 升档（8198 码元未越上调阈值、悬挂 rAF 未清，帧冲刷即渲染） |
| 还原（零变异） | —— | **4/4 全绿** | 基线复绿（改造前后同 4/4，行为契约不变） |

- 四向（两常量 × 上调/下调各一）全红 = P-18 条款自身「探针集须含上调/下调各一」口径的本批执行样本；判据独立性直接证据 = 对照腿恒绿 → 解耦后同变异红。
- 历史域内证据衔接：阈值 →1M / →1 双向红（report-2026-12-10 §2.2 在册）+ 本批 80→1 / 8192→1024 红 = R-40 报告全部三条变异线的解耦后复测闭环。
- 演练结果已按义务锁进测试注释（`TEST_EXPECTED_*` 定义注 P-10 块）。

## 3. 断言集合对照（既有断言零弱化，git diff 亲核）

- 断言清单逐点对照（改造前 = git HEAD 38d6804，改造后 = 工作区终态）：**17 个 expect 断言全数保留，零删除、零放宽、零收紧**——断言①×5（含两处时序前置 "" 检查与中间渲染可见性）/ 断言②×5（含阈值端点）/ 断言③ 升档×4 / 断言③ finalize×3；差异仅判据输入源换名（`R37_*` → `TEST_EXPECTED_*`，现值同为 80/8192，行为契约不变）。
- 判据位驱动同步换源（断言② 端点 buffer、断言③ 跨阈值 buffer 与 79/80 时序步进）：现值下驱动行为逐字节等价（8192=8\*1024、79=80-1）；漂移场景下由「随被测漂移的恒真驱动」变为「锚定契约值的红驱动」——此即 P-18 修复本体。
- 唯一保留被测常量用法 = §1 所列 finalize 纯驱动（注释留痕判据/驱动分离理由）。
- 行为契约旁证：改造前后基线均 4/4 全绿（同虚拟时钟同语料）；`test/unit/messages.test.ts` 既有四断言（小 buffer 域 rAF 契约）零改动、全绿。

## 4. P-18 条款落地（DevelopmentGuidelines/development-guidelines.md）

- 第一部分 §6 第 9 条（P-10 第 8 条邻近追加）：**门禁判据常量契约锚定义务（P-18）**——适用全部「常量导出可测」形态门禁；判据与被测实现解耦、测试侧字面量/快照独立锚定（数字可 grep）；不得 import 被测常量作为判据输入（R-40 实证随条款）；被测常量仅可用于驱动行为、判据/驱动分离注释留痕、被测常量漂移即红；P-10 探针集含上调/下调各一、演练结果留测试注释；范本 = 本批改造。
- 文末修订记录追加一行（2026-12-18 TASK-023，含判据载体与「ledger P-18 行维持 proposed / #D 索引不受影响」口径）。
- #D 索引（附录）零触碰（本批非真实使用暴露缺陷，不登记 #D-NN）；ledger.md 只读未动（P-18 行 proposed 维持，状态翻转留总调度批）。

## 5. 门禁全绿（计数不变；#D-11 CI 形态自查随附）

| 门禁 | 命令 | 结果 |
|---|---|---|
| typecheck | `npm run typecheck` | exit 0 |
| unit | `npx vitest run test/unit` | 22 文件 / 210 用例全绿（零计数变化） |
| integration | `npx vitest run test/integration` | 8 文件 / 46 用例全绿 |
| 裸跑 | `npx vitest run` | 30 文件 / 256 用例全绿 |
| audit | `npm audit --package-lock-only` | found 0 vulnerabilities，exit 0 |
| CI 形态自查（#D-11） | 改造面亲读 | 零新增本地文件依赖：判据 = 仓内测试侧字面量，无 fs/路径读取面；import 面较改造前收敛（移除 `R37_RAF_LIMIT_BYTES`）；裸跑全量即 CI 同形态 |

## 6. 断点与移交事项（总调度域）

- **#42/R-40 行翻转与 P-18 状态**：ledger R-40 行 filed 维持、P-18 行 proposed 维持——闭环回填与裁决状态翻转属总调度随批动作（P-16/P-17 口径），本批不扩权。
- **R-40 残余披露（如实）**：本批封闭「判据自引恒真」盲区（四向变异全红）；门禁仍不度量真实帧率/真机量级（R-37 域既有注记维持：jsdom 口径、代码重 ≥32KB 形态 80ms 档仍饱和 ~276%——report-t019 O3 数字在册，属 R-37 后续监控项，非 R-40 域）。
- 下轮回验入口：①四向变异探针复测（本单 §2 表为范本）+ 判据 grep（`TEST_EXPECTED_THROTTLE_MS = 80` / `TEST_EXPECTED_RAF_LIMIT = 8192` 非注释字面可 grep）；②#42 闭环后 P-18 状态口径；③P-18 条款对「下次新增含参数断言门禁」的首次适用回验。
