# 独立核验报告 ｜ e587bb0（#203 目录引用直发修正，TASK-094）｜ 微批快验通道 r44（fresh context）

- **核验通道**：微批快验（r44），预算 45 分钟内一过。
- **交付提交**：`e587bb0730e09bcfb49e22453ec979c5b95d58f7`（ready-for-verify-r44）；基线 = `e587bb0^` = `972739f`。
- **执行环境**：`/tmp/sdysyhj-verify-r44/repo`（`git clone --no-hardlinks` 克隆，主仓零触碰零写）；`npm ci --prefer-offline --no-audit --no-fund` 干净安装。
- **纪律**：不采信自述全亲跑；禁 CPU 压力 worker（全程常规 vitest 并行度，无压力注入）；主仓只读；唯一产物 = 本报告。

## 总结论：**PASS（通过——可入册）**

微批快验三面（门禁净态 / 核心面 / 变异亲做）+ P-08 全数核证通过。发现 1 处与任务单自述的**文字级偏差**（不影响结论，见 §B-2 尾注），1 处**预存集成 flake**（与本批改动面零因果，多轮亲跑定性）。

---

## A. 门禁净态（全部亲跑，e587bb0 工作树）

| 门禁 | 命令 | 亲跑结果 |
|---|---|---|
| typecheck | `npm run typecheck`（tsc --noEmit） | **绿（0 错）** |
| build | `npm run build`（esbuild） | **绿**（Done in 129ms） |
| unit | `npm run verify:unit` | **111 文件 / 1563 例全绿**（与自述一致：基线 1564 → 1563，净 −1） |
| integration | `npm run verify:integration` | 4 轮亲跑：2 轮 48/48 全绿、2 轮 47/48（同 1 例红，详见 §A-1）；`--no-file-parallelism` 顺序全量 48/48 全绿；失败例隔离复跑 10/10 全绿 |
| audit | `npm audit --no-fund` | **0 vulnerabilities** |

### A-1 集成 flake 定性（非交付缺陷）

并行窗偶发 1 红，失败例 = `ui-golden-dom.test.ts > golden-timing-interleave E2E DOM 回放 > 外部修改横幅出现 → 刷新消失 → 零复发；#D-01 窗口`，报错 `waitFor 超时：刷新确认 toast`（50ms 级墙钟窗 + 真实 `SessionFileWatcher` 轮询交织）。亲证三条判据支持「预存 flake 同签名」自述：

1. **同例失败**：两次红均为同一测试例（外部修改横幅 toast 的 waitFor 超时）；
2. **顺序全量绿**：`--no-file-parallelism` 下 48/48 全绿（并行资源争用为触发条件）；
3. **隔离复跑绿**：单文件 `ui-golden-dom.test.ts` 10/10 全绿；
4. **非因果**：该例消费面 = SessionFileWatcher 轮询 + FR-SESS-07 横幅，本批改动面 = `chatPanel` case "prompt" 的 sendPrompt 直发（text 组装后零改），两链路零交集；且 git diff 亲证 webview/ 与 session 域零改动（见 §B-3）。

与任务单 §3 自述的「并行窗偶发 1 红 = 预存 golden 墙钟窗 flake 同签名（TASK-092 §3 连续批次留痕同例）」定性一致。不构成本批缺陷。

## B. 核心面

### B-1 ① 透传直发（prompt case 直发）

**源码 diff 亲证**（`git diff e587bb0^ e587bb0 -- src/panel/chatPanel.ts`）：case "prompt" 中 `const expanded = await this.expandDirectoryReferences(text); await this.bridge.sendPrompt(expanded, ...)` 退役 → `await this.bridge.sendPrompt(text, msg.mode)`（现 :427）——@dir/ token 原文透传，零展开。

**FakeRpcClient.prompts 断言亲证**（定向跑 `host-dir-expand-batchP5.test.ts` 9/9 绿）：
- ②-1：`帮我审 @src/ ` → prompts 末条 = `帮我审 @src/`（尾空格经 piBridge sendPrompt trim——既有语义）；负锚四连命中：`@src/main.ts`/`@src/util.ts`/`nested`/`logo.png` 零混入（真实临时工作区在 `beforeAll` 造了 main.ts/util.ts/nested/logo.png——若展开复活即红）；
- ②-3：不存在目录 `查 @ghost/ ` → 原样透传零吞；
- ②-4（**#171 imagePaths 拼接序保持**）：`分析 @src/ ` + imagePaths `["/tmp/img-a.png"]` → `分析 @src/ \n@/tmp/img-a.png`（text 组装 → imagePaths 尾拼 → 直发；`@${ip}` 引用拼接形态与 #171 通道一致）；既有 #171 锚 `host-input-batchM5.test.ts` 7/7 复绿；
- ②-5/②-6/②-7：多目录并存原序零重组 / running 态插话路径 steer 队列收原文（`client.steers` 断言 + `@src/main.ts` 零出现）/ chip 插入形态串中直发。

### B-2 ② 退役干净（四域 grep 零命中）

**四域 grep 亲证**（`grep -rn` over `src/`、`test/`、`webview/`（含 webview/main、webview/render、webview/media）、`src/` 下 media 域；排除 node_modules/dist）：

标识族 5 项（`expandDirectoryReferencesInText` / `DIRECTORY_REFERENCE_PATTERN` / `DIRECTORY_EXPAND_BINARY_EXTENSIONS` / `DIRECTORY_EXPAND_MAX_FILE_BYTES` / `expandDirectoryReferences`）全仓命中**仅存 host-dir-expand 测试的负锚断言与头注**（③-1 五连 `expect(src).not.toContain(...)` + 文件头注释）——负锚即退役锄本体，回退即红（见 §C 变异复现），非残留。src/ 域（含 webview/ 全域）**零命中**。

**build 产物 0 亲证**：`npm run build` 后 `grep -c` dist/extension.js：expandDirectoryReferences = 0 / DIRECTORY_EXPAND = 0 / DIRECTORY_REFERENCE_PATTERN = 0。

**fs 注入面**：`expandDirectoryReferences` 私有方法（fs.readdirSync/statSync 注入）整块删除（git diff 亲证 −30 行）；`fs`/`path` import 保持（他域消费在位：#171 附件 / #136 models.json / #193 watcher——typecheck 绿证无悬空 import）。

**净删量对账**：chatPanel.ts 净 −85 行（diff 亲证：常量族+纯函数 55 行 + async 注入方法 30 行）+ case "prompt" 直发回归——与提交说明「85 行」一致。

**尾注（文字级偏差，不构成缺陷）**：任务单 §2/§3 自述变异红点归档文件名为「`TASK-093-micro203-dirpass.md`」，实际文件为 `TASK-094-micro203-dirpass.md`（防撞顺延后未同步 §2/§3 两处旧号引用；§0 与文件本体均为 094，编号裁决主链留痕完整）。全仓 `TASK-094` 唯一命中 = 本任务单文件（任务单开工时点「零命中」前提成立）；TASK-093 确已被批 P6 占用（`docs/tasks/TASK-093-batchP6-elapsed.md` 在库 + 全仓 16 处历史引用含 TASK-002 台账/CHANGELOG/4 个测试重锚注记）——**P-21 防撞顺延裁决事实链亲证成立**，094 顺延正当。

### B-3 ③ chip 交互零变化

- **webview 零改动 git diff 亲证**：`git diff e587bb0^ e587bb0 -- webview/` = **0 行**（webview/main.ts、main/、render/、styles/、i18n 全零触碰）；`webview/main.ts` 2999 行与 split-guard 锚 `MAIN_TS_LINES = 2999` 一致（行数守卫未红即证）。
- **file-menu 50 例回归亲证**：定向跑 50/50 全绿。④-4 例**唯一变化 = 标题与归因注释**（【批 P5/#196 重锚】→【批 P5/#196 重锚·#203 语义同步】+ 注释「发送时宿主展开」→「#203 后发送时宿主原文透传」）——**断言体（expect 行）零变化**（diff 非注释行仅 1 处 = it() 标题串，全部 expect/代码行不变）。#196 Enter 通道交互锚（Enter 引用终态 `@src/ ` + 菜单关 + ④-4b 单击续浏览双通道）全保持。
- **超写域历史注记核查**：webview/main.ts:2340 头注仍存「发送时宿主展开为直属文本文件集组帧」字样——任务单 §1 已如实声明为「超写域历史注记不构成行为面，留待后续批语义同步」。亲证：该处为 selectFileMenuItem 的 doc 注释，无行为代码，webview 写域禁入下留置合理（不构成本批缺陷，属已声明的遗留文字债）。

### B-4 ④ 任务单 094 顺延注记在案

`docs/tasks/TASK-094-micro203-dirpass.md`（94 行新文件）：§0 编号防撞亲证段完整（093 占用事实 + 陈旧断言失误自认 + 总调度裁决 2026-12-31 顺延 + `grep TASK-094` 零命中开工前提）。派发令原指 093 → 实占 → 顺延 094 的冲突裁决留痕链完整在案（见 §B-2 尾注的事实核证）。

## C. 变异亲做（7 红抽验 + 自创 2 个）

方法：/tmp 备份 → 变异 chatPanel.ts → 定向跑 host-dir-expand → 还原 + sha256 核证 → 复跑复绿。每次变异前后 sha256 对账（基线 `a3abdcf8…89537`），还原后 9/9 复绿亲证。

| # | 变异形态 | 定向跑结果 | 复现自述 |
|---|---|---|---|
| MUT-V1 | **展开复活变异（必含项）**：直发前注入 `text.replace(/@(\S+\/)\s/g, "@src/main.ts ")`（模拟 #196 组帧回潮——token 替换为直属文件引用形态） | **红×7**（②-1/②-3/②-4/②-5/②-6/②-7 + ③-2） | ✅ 7 红全数复现，与任务单 MUT-1 红例清单**逐一对应**（②-2 不红合理——普通文件引用 `@src/main.ts` 变异后仍是 `@src/main.ts` 无变化面） |
| MUT-V2 | 自创①：直发改定向改写 `text.replace(/@src\//g, "@src/main.ts")`（@dir 前缀定向替换——直发语义破坏变体） | **红×6**（②-1/②-2/②-4/②-6/②-7 + ③-2） | 红面含 ②-2（`@src/main.ts` 文本前缀被误改写——普通文件引用零干扰锚被击中），证明 ②-2 锚在位有效 |
| MUT-V3 | 自创②：**imagePaths 拼接序倒置**（`text → imagePaths尾拼` 改 `imagePaths头拼 → text`——#171 通道序破坏） | **红×1**（②-4 精确击中） | ②-4 对拼接序敏感（序即断言面），imagePaths 序锚独立有效 |

三变异红面覆盖：运行时透传断言（②组）+ 源码直发锚（③-2）+ 拼接序锚（②-4）三面，与任务单「红面覆盖运行时断言与源码锚双面」自述相符且更强（序锚独立击中）。还原核证：三次均 `sha256` 一致 + 9/9 复绿。**研发 7 红抽验全数复现（≥3 达标）+ 自创 2 变异均红**。

## D. P-08 审计零依赖变更

- `git diff e587bb0^ e587bb0 -- package.json package-lock.json` = **0 行**（零依赖变更 diff 亲证）；
- `npm audit --no-fund` = **0 vulnerabilities**。

## 附：门禁与净态明细（命令与关键计数）

| 项 | 亲跑命令 | 计数 |
|---|---|---|
| unit 全量 | `npm run verify:unit` | 111 文件 / **1563** 例全绿 |
| 定向 host-dir-expand | `npx vitest run test/unit/host-dir-expand-batchP5.test.ts` | 9/9（基线侧同文件 11 处 it( = 10 例 + 1 skip 注释锚；交付 9 例——10→9 净 −1 与例数账一致） |
| 定向 file-menu | `npx vitest run test/unit/file-menu.test.ts` | **50/50** |
| 定向 #171 锚 | `npx vitest run test/unit/host-input-batchM5.test.ts` | 7/7 |
| integration 顺序全量 | `npx vitest run test/integration --no-file-parallelism` | 8 文件 / 48/48 全绿 |
| integration 并行 | `npm run verify:integration` ×4 | 2 绿 48/48、2 次 47/48（同 1 例 flake，§A-1） |
| flake 隔离复跑 | `npx vitest run test/integration/ui-golden-dom.test.ts` | 10/10 全绿 |
| 工作树净态 | `git status --short` / `git stash list` | 0 改 0 stash（核验收尾亲证） |

## 残留风险（不阻断）

1. **文字债**：任务单 §2/§3 两处「TASK-093-micro203-dirpass.md」归档引用未同步顺延后的 094 号（§0 主链正确）；webview/main.ts:2340 超写域历史注记「发送时宿主展开」字样留置（均已声明，建议后续批语义同步时一并清理）。
2. **预存 flake**：ui-golden-dom 外部修改横幅 waitFor 墙钟窗（TASK-092 §3 已留痕同签名；顺序模式全绿）——非本批引入，非本批改动面因果。
3. 例数净减（1564→1563）以 P-09 能力去向声明支撑（① 组纯函数六例随实现面整域退役 + ② 组 4→7 + ③ 组新增 2 = 10→9）——账目自洽，退役能力面有 ③ 退役锄负锚 + ② 透传 7 例承接，能力去向声明在案（任务单 §1/§2）。

## 结论

**PASS**。e587bb0 交付三面核证：门禁净态全绿（含顺序集成 48/48）、透传直发与拼接序锚在位、退役面四域 grep 零命中 + build 产物 0、webview 零改动亲证、chip 交互 50 例回归零变化、094 防撞顺延裁决链完整、P-08 零依赖变更 + audit 0。变异亲做 7 红全复现 + 自创 2 变异红面击中。建议入册，残留文字债随后续批清理。
