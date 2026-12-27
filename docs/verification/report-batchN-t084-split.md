# 独立核验报告 ｜ 批 N（R-68/R-65 双文件守恒拆分，TASK-084）交付提交 78eb570

- **核验角色**：研发规范「测试 Agent · 核验阶段」（独立核验，fresh context）
- **核验对象**：交付提交 `78eb570`（refactor(structure): R-68/R-65 双文件守恒拆分——批 N(TASK-084)）；基线 = `64f6887`（78eb570^）
- **核验环境**：`git clone --no-hardlinks /data/workspace/Sdysyhj /tmp/sdysyhj-verify-r34/repo` → `ready-for-verify-r34`（HEAD=78eb570）→ `npm ci --prefer-offline --no-audit --no-fund`（esbuild 0.28.2 可用）；主仓全程零写（克隆态终检 `git status` 干净、HEAD 不变）
- **纪律**：研发自述（任务单 TASK-084/commit 报文）一律当宣称，全部命令亲跑、锚点亲读；变异全部走 /tmp 备份→改→跑→还原 + sha256 逐轮核证；克隆树终态 `git status --short` = 0 条目
- **结论**：✅ **通过（PASS）**——守恒三重亲证全绿、零行为变化判据全绿、四变异全红面复现、写域 21 文件零越界。观察项 2 条（见 §7，均非本批缺陷）。

---

## §1 总结论

| 维度 | 结果 |
|---|---|
| A 门禁复跑 | ✅ tsc 0 错 / build ✅ / unit **1355/1355 全绿** / integration 净态 **48/48 全绿**（串行+单文件确定性绿；全量并行间歇红 = 既有负载敏感面，基线同面复现，见 §7-O1）/ audit **0 漏洞** |
| B 守恒三重亲证 | ✅ ①拼接逐字节等价 ②git 零 diff ③构建产物等价 ④行数 3738×3 面 ⑤main.ts/usageMeter/split-guard 算式全符 + 六段纯搬运逐字对照 |
| C 零行为变化 | ✅ 单测基线 1351 → 交付 1355（例数只增不减、双向全绿）；重锚 6 文件 diff 亲读零放宽（smooth-counter 反严双面化） |
| D 变异自证 | ✅ 4/4（研发复现 3 + 自创 1），全部如预期红 + 还原后定向绿 |
| E P-08/依赖 | ✅ audit 0；package.json + package-lock.json 零字节 diff；pi 对端 1.8.0 维持 |

## §2 执行环境与零污染自证

- 克隆 → checkout `ready-for-verify-r34`（HEAD 78eb570，工作树干净）；`npm ci` 完成（esbuild/tsc/vitest 二进制可用）。
- 交付态 `npm run build` 后 `git status --short` = **0 条目**（concatStyleModules 重生成 styles.css 零漂移自证）。
- 变异四轮全部：变异前 sha256 快照 → /tmp 备份 → 变异 → 定向跑（红）→ 还原 → sha256 与快照逐字节相符 → 定向复跑（绿）。终态 `git status --short` = 0，`git stash list` = 0，主仓 `/data/workspace/Sdysyhj` 终检干净且 HEAD 未动（只读访问）。

## §3 A 门禁亲复跑

| 门禁 | 命令 | 结果 |
|---|---|---|
| typecheck | `npm run typecheck`（tsc --noEmit） | exit 0，零错 |
| build | `npm run build`（node esbuild.mjs） | 双产物成功（media/main.js 1.3mb / main.css 86.1kb）；重生成 styles.css git 零条目 |
| unit | `npx vitest run test/unit` | **95 文件 / 1355 例全绿**（41.2s） |
| integration | `npx vitest run test/integration` | 净态全绿：**串行 `--no-file-parallelism` 8 文件 48/48** + 单文件 ui-golden-dom **10/10（×3 轮）**；全量并行 18 轮观察见 §7-O1（红面恒同一测试，基线同面复现） |
| audit | `npm audit` | **found 0 vulnerabilities** |

## §4 B 守恒三重独立亲证（最重）

### ① 模块拼接等价（cat 11 模块 → styles.css）
- 按esbuild.mjs `STYLE_MODULES` 数组序亲读：tokens/messages/composer/composerInteractions/syntaxTheme/toolcardsTyped/headerMenus/shellPassthrough/settingsScreen/visualPolish/inputFace（`join("")` 无分隔符）。
- `cat` 拼接产物 vs `webview/styles/styles.css`：`cmp` 零差异；双向 sha256 相同 = **`123a17f5410c392330535234f1a6e9524cf98e4a803ffb0c80e7285589677d26`**（字节数 131599/131599）。任务单宣称 md5 `2a08a4893c60c2ab69eaaef611d32f90` 亲测相符。

### ② git 零 diff（生成物守恒）
- `git diff 64f6887 78eb570 -- webview/styles/styles.css` = **0 字节**。
- 双 commit blob 同哈希：`100644 blob fc88797f1f576c87df24f1d6502c450359ff0818`（两侧 ls-tree 相同）→ 拆分前后逐字节不变。

### ③ 构建产物等价（media/main.css）
- 克隆内分别 checkout 交付/基线各自 `npm run build`：两侧 `media/main.css` `cmp` 零差异，sha256 = **`ce8b3e999ddf7e301565442d366684682b6ce2fe6817682e5e2a331f31f61acd190`** 双向相同（md5 `cda8007aae5aedb7f455a25fc4e3fecf`，与任务单宣称相符）——esbuild 剥注释口径下拼接结构差异零外显。

### ④ 行数守恒
- 11 模块 `wc -l` 逐件：250/638/387/534/146/263/567/183/352/173/245，**Σ = 3738** = 交付 styles.css 3738 = 基线 styles.css 3738（三面一致；逐件行数与任务单 §1 表格全符）。

### ⑤ main.ts/usageMeter 守恒 + 六段纯搬运判据
- `wc -l` 亲数：main.ts **2601**（基线 **2976** ✓）；usageMeter.ts **455** ✓；split-guard 算式 **5195** = 六文件之和亲算（2601+670+292+807+370+455 ✓）。
- diff 算术闭合：2976 − 406 删 + 31 增 = 2601（其中六段域体 376 行整段出账）。
- **六段体逐字对照亲证**：按宣称区间（:171-259/:352-366/:633-661/:1093-1096/:1457-1690/:1747-1751，Σ376）自基线 main.ts 抽取拼接，与 usageMeter.ts :22-455 逐行 diff——差异全数 = 4 段界空行 + 3 个 `export` 关键字 + 1 行绑定置换（`currentModel`/`currentThinkingLevel` 直读 → `currentModelRef()`/`currentThinkingLevelRef()` getter，getter 体 = 原变量原值返回，同值同时点）+ 尾部 54 行钩子包装。**零逻辑改动**。
- **main.ts 31 个新增行全枚举归类**（逐行亲读）：11 钩 import + compactTokenCount 再导出 + sessionNameEl export 关键字 + currentThinkingLevelRef getter（+4）+ 三点 `refreshUsageMeterTitle()` 直替换（原 `usageEl.title = usageTitleText(lastUsageTokens)` 逐字）+ setRunState 四挂点（含 **freeze→ghostScheduler.schedule()→snap 语句序保真**亲读）+ Esc/error/toast 分支钩替换（原条件块逐字，applyCompactionBusy 真假两臂参数化）——全部为宣称的接线面，无任何超域逻辑新增。

## §5 C 零行为变化判据

- **单测逐值对照**：基线 64f6887 亲跑 `vitest run test/unit` = **95 文件 / 1351 例全绿**；交付 = 95 文件 / **1355 例全绿**。例数 +4（= R-68 四断言族），不降反增，双向全绿。
- **重锚 6 测试文件 diff 亲读**（机械重锚零放宽，判据不减反严口径）：
  - composer-batch-a：formatSpeed 源锚路径替换（正则判据原样）；
  - error-dual-channel：case "error" 源序锚改锁 `clearCompactionIfInFlight()` 调用点原序位（次序约束语义不变）；
  - motion-batchM4：用量卡 motionEnter/Exit 两行锚随域迁移（判据字面不变）；
  - visual-motion：usageEl 构造字面锚随域迁移；
  - smooth-counter：**双面化反严**（main.ts 锁钩调用点 + usageMeter.ts 锁钩体双断言，弧域零定时器判据随域迁移原样）；
  - webview-split-guard（+126）：MAIN_TS_LINES/USAGE_METER_LINES/EXPECTED_SPLIT_TOTAL_LINES 重锚 pin + R-68 四断言族新增（逐行亲读，P-18 字面 pin 纪律在案）。
- **esbuild.mjs concat 序与注释节边界对照**：数组序 = split-guard STYLE_MODULES_PINNED 锚定序（④ 断言锁同序）；10 个非首模块首行均为 `/* ---------- 节锚 ---------- */` 边界（连续区段切分 → 拼接序 ≡ 原层叠序，tokens.css 为文件头注段）。
- **bundle 独立冒烟**（自建 /tmp 一次性用例，复现研发 §2 冒烟主张）：jsdom + ChatPanel 真实 HTML 模板体 + acquireVsCodeApi/rAF 桩 → eval 交付 `media/main.js`：顶层初始化零异常（main↔usageMeter 循环 import 可活）、#usage-line role=button 在位、`usage_info`(5000/100000) → `.usage-ring` aria-valuenow=**5** —— 1/1 绿。
- 写域终核：`git diff --name-only` = 21 文件，全部落宣称写域（11 CSS 模块 + styles.css 零 diff + main.ts + usageMeter.ts + esbuild.mjs + 6 测试 + 1 任务单）；grep 域外文件 = **零命中**。

## §6 D 变异自证（4/4，/tmp 备份→变异→跑→还原，sha256 逐轮核证）

| # | 变异（源） | 操作 | 预期红面（亲测） | 还原核证 |
|---|---|---|---|---|
| M1 | 复现·模块摘除（研发变异 D） | esbuild.mjs 删 tokens.css 数组行 | split-guard ④ 红：「应含模块 tokens.css…expected -1 to be greater than 1131」（6 过 1 红） | sha256 e750c21f… 相符 + 7/7 绿 |
| M2 | 复现·字节漂移不重跑 build（研发变异 F） | messages.css :38 行首加一空格 | split-guard ③ 红：「styles.css 为 esbuild.mjs 构建期拼接生成物（禁手改…）」 | 双文件 sha256 相符 + 7/7 绿 |
| M3 | **自创·拼接序打乱** | STYLE_MODULES 数组 tokens↔messages 换序 | 两步红：仅换序 → ④ 红（「应含模块 messages.css…expected -1」）；再 `npm run build` → **产物不等价红**：styles.css sha 变 `15e6dfdc…`（≠守恒 123a17f5…）、media/main.css 变 `992dbf0b…`（≠守恒 ce8b3e99…）+ ③④ 双红 | 三文件 sha256 全数还原 + 7/7 绿 |
| M4 | 复现·钩调用点摘除（研发变异 E） | main.ts 删 snapUsageMeterOnRunEnd() 整行 | **三红齐**：smooth-counter 行为红（弧定格 **'59' ≠ '5'**）+ 结构锚红 + split-guard ② 守恒红（2600 → 5194 ≠ 5195） | sha256 087b8835… 相符 + 24/24 绿 |

> 注 M4：首轮 sed 置空未删整行时 ② 不红（行数未变）——改全行删除后三红面完整复现，与研发宣称三红口径一致（判据含行为面同红证，非仅结构锚）。

## §7 E P-08 + 观察项

- **P-08 零新依赖**：`npm audit` = 0 漏洞；`git diff 64f6887 78eb570 -- package.json package-lock.json` = **0 字节**（零触碰亲证）；`@earendil-works/pi-coding-agent` 维持 1.8.0（pi 对端维持观察口径——本批无升级无降级）。
- **P-21 编号防撞抽查**：TASK-082 确为批 L 占用（docs/tasks/TASK-082-batchL-smoothcount.md 在案）、083 为批 M 占用——顺延取 084 有事实依据。

### 观察项（非本批缺陷，证据在案）

- **O1 集成全量并行间歇红（既有负载敏感面，基线同面复现）**：红面恒 = `ui-golden-dom.test.ts` 「外部修改横幅出现 → 刷新消失 → 零复发；#D-01 窗口」`waitFor 超时：刷新确认 toast`（toast 源 = src/bridge/piBridge.ts:621，宿主面，本批零触碰）。交错对照 18 轮亲测：**交付 4 红/9 轮 vs 基线 2 红/9 轮**（Fisher 精确 p≈0.33，不可归因本批）；交付态单文件定向 10/10 ×3、串行全量 48/48 均**确定性绿**。研发宣称「基线同面红」被我亲跑复现（基线轮 Bx1/Bx3 红）。首三轮 3:0 的表观分裂为运行次序/机器状态伪象，加密交错轮已消解。该面与 TASK-079 §4 立案同口径（8 worker 并行冷启动时序）。
- **O2 集成对 webview usage 域零覆盖**：test/integration 无 usage_info/usage-line 驱动用例（grep 0 命中）——bundle 内用量域活性仅由研发 /tmp 冒烟（宣称 3/3）+ 本核验自建冒烟（1/1 绿）覆盖。非本批引入的结构性缺口，建议后续批入仓化。

## §8 关键计数与哈希总表

| 项 | 值（亲测） |
|---|---|
| 11 模块拼接 sha256 / styles.css sha256 | `123a17f5410c392330535234f1a6e9524cf98e4a803ffb0c80e7285589677d26`（双向同） |
| styles.css 基线/交付 git blob | `fc88797f1f576c87df24f1d6502c450359ff0818`（同） |
| media/main.css 交付 build / 基线 build sha256 | `ce8b3e999ddf7e301565442d366684682b6ce2fe6817682e5e2a331f61acd190`（同；md5 `cda8007aae5aedb7f455a25fc4e3fecf`） |
| 行数 | 11 模块 Σ3738 = styles 3738（交付/基线）；main.ts 2601（基线 2976）；usageMeter 455；六文件和 5195 |
| 单测 | 交付 95 文件/1355 例全绿；基线 95/1351 全绿（Δ+4） |
| 集成 | 48 例；串行 48/48；单文件 10/10×3；并行交付 4红/9轮、基线 2红/9轮（同面） |
| 变异 | 4/4 如预期红；还原后 4/4 定向绿；终态 git status 0 条目、stash 0 |
| 审计/依赖 | npm audit 0；package.json/lock diff 0 字节 |
| 写域 | 21 文件全在宣称域；域外 grep 零命中 |

**最终判定：✅ PASS——「纯结构拆分零行为变化」硬约束经三重守恒 + 行为测试对照 + 四变异红面独立复核成立；交付可入验收流。** 建议随台账携带 O1（既有 flake，非本批面）与 O2（usage 域集成覆盖缺口）两条观察。
