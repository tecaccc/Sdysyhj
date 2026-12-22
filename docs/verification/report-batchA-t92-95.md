# 批次 A 独立核验报告（e8a5f7f：#92/#93/#94/#95 行为缺陷修正四连，TASK-054）

> 核验角色：研发规范「测试 Agent·核验阶段」独立核验 Agent（fresh context，与研发会话零继承）。
> 唯一产物 = 本报告。研发自述（TASK-054 任务单、commit 报文、派发简报计数）一律当「宣称」处理，
> 本报告只写核验会话亲跑命令与亲读源码得出的结论。

## 0. 证据头

| 项 | 值（亲证） |
|---|---|
| 检出树 | `git clone --no-hardlinks /data/workspace/Sdysyhj /tmp/sdysyhj-verify-r11/repo`；`git checkout ready-for-verify-r11` 后 **HEAD = `8c4ae11`（detached）**，`git status --porcelain` = **空**（checkout 后亲证） |
| 交付定位 | `ready-for-verify-r11` 树上：HEAD = 8c4ae11（docs-only 裁决记录，仅 +9 行 docs/tasks/TASK-031-stage3-composer.md，src/webview/test 零触碰——`git diff e8a5f7f..8c4ae11 --name-only -- src/ webview/ test/` = 0 亲证）；交付 = `e8a5f7f`，代码基线 = `e8a5f7f^`（= 2c96433） |
| 核验窗 | 2026-12-22 09:19:35 ~ 09:28:42 +0800（UTC 01:19:35Z ~ 01:28:42Z） |
| 环境 | Node v24.19.0 / npm 11.17.0 / vitest 5.1.0；`npm ci --prefer-offline --no-audit --no-fund` 一次成功（137 顶层 node_modules，无回退 cp） |
| 交付 diff 面 | `git show --stat e8a5f7f` = 6 文件 +687/−28：docs/tasks/TASK-054-batchA-behavior.md、test/unit/file-menu.test.ts、test/unit/webview-batch-c.test.ts、test/unit/webview-batchA-behavior.test.ts（新增 428 行）、webview/main.ts、webview/styles/styles.css |
| 协议纪律（宣称「src/ 零触碰」） | `git diff e8a5f7f^..e8a5f7f --name-only -- src/` = **0 个文件** ✅（messages.ts/piBridge.ts/chatPanel.ts/protocol.ts 全未触碰，与 commit 宣称一致——亲证） |

## 1. 门禁亲复跑（宣称面逐条对表）

| 命令（亲跑） | 宣称 | 实测 | 判定 |
|---|---|---|---|
| `npx tsc --noEmit` | 0 错误 | exit 0，零输出 | ✅ |
| `node esbuild.mjs` | 双入口产物均出 | exit 0：dist/extension.js 114.6kb + media/main.js 674.5kb 等全部产出 | ✅ |
| `npx vitest run test/unit` | 56 文件 729 例 | **56 文件 729 例全绿**（Test Files 56 passed / Tests 729 passed，duration 19.13s） | ✅ 宣称值精确一致 |
| `npx vitest run test/integration` | 8 文件 48 例 | **8 文件 48 例全绿**（Tests 48 passed，5.23s） | ✅ 一致 |
| `npx vitest run`（裸跑） | — | **64 文件 777 例全绿**（56+8；729+48=777 口径自洽；vitest.config include 限定 test/ 亲读在位） | ✅ |
| `npm audit`（含 dev） | 0 | found 0 vulnerabilities，exit 0 | ✅ |
| `npm audit --omit=dev` | 0 | found 0 vulnerabilities，exit 0 | ✅ |
| 交付前计数复核（baseline） | 宣称 711→729（+18） | 基线 worktree（e8a5f7f^）亲跑 unit = **55 文件 711 例全绿**、integration 8/48、tsc 0 | ✅ +18 增量精确（新增文件 18 例逐条亲数） |

注：研发自述称自测机 Node 22、核验机 Node 24——同值绿，无版本敏感信号。

## 2. 逐 Issue 独立取证（全部锚点源码亲读 + 行为面亲证）

### #92（U-01）发送钮判据并入 chip 面 — ✅ 亲证成立

- **共享判据提取亲读**（webview/main.ts:754-774）：`refreshSendEnabled` 内 `const nothingToCompose = empty && attachChips.length === 0;`（:761）；idle 分支 `sendBtn.disabled = nothingToCompose;`（:769）与 `asideBtn.disabled = nothingToCompose;`（:774）**单源同读**——同函数双标（旧 `sendBtn.disabled = empty` vs 旧 `asideBtn.disabled = empty && attachChips.length === 0`）退役，基线 2c96433 亲读对照确认旧态双标在位（baseline webview/main.ts:751/:756）。
- **行为面**（test/unit/webview-batchA-behavior.test.ts ①-1~①-5 亲读断言 + 亲跑全绿）：
  - 空正文 + chip>0（拖放通道构造）→ `sendBtn.disabled === false`（钮亮），Enter 发出且 prompt `toContain("@src/x.ts")`；
  - 点击与 Enter 双发一致（①-2：`sendBtn().click()` → 1 条 prompt + 发送后 `clearComposerAfterSend` chip 撤、钮回禁用）——点击走 `sendInput` 单源亲读在位（main.ts:1246-1262：idle 分支 `sendInput()`）；
  - 空正文且零 chip → disabled（①-3，#48 反向语义不回潮；纯空白 `"   "` trim 后同判空）；
  - chip 删后回禁用（①-4）；
  - 源码锚（①-5）剥注释后 `sendBtn.disabled = empty;` 字面零命中（防再漂移锚）。
- **变异红捕获**：M1 回退 `sendBtn.disabled = empty` → ①-1/①-2/①-4/①-5 **4 红**（见 §3）。

### #93（U-02）@ 文件选中组帧单载体（方向 a）— ✅ 亲证成立

- **selectFileMenuItem 撤 addAttachChip 亲读**（main.ts:1621-1637）：函数体内 `addAttachChip` 调用零出现（旧行 `if (node.type === "group") addAttachChip(...)` 已撤，基线 :1614 对照亲证旧行在位）；行内 token 替换 + 光标归位 + `refreshShellMode`/`updateFileMenu` 保持。
- **file_ref 无 source 分支同撤亲证**（main.ts:2940-2952）：`isDrop` 块内 `addAttachChip(`@${msg.path}`)`（:2944，chip 单载体通道保留）之后，无 source 分支仅 `insertAtCursor(`@${msg.path} `, true)`，`addAttachChip` 调用零出现（基线 :2923 旧 `addAttachChip` + `insertAtCursor` 双载行对照亲证）。
- **@ 选中 → 行内恰一份、chip 零新增**：②-1/②-2 亲跑绿——`inputEl.value === "帮我看 @src/main.ts "`、`document.querySelectorAll(".att-chip")).toHaveLength(0)`、prompt 中该路径串 `split(...).length - 1 === 1`（恰一份）；N=2 文件 → 总路径行 `toMatch(/@(src\/main\.ts|docs\/guide\.md)/g)` 计数 = 2（非 2N=4）。
- **粘贴折叠路径零改动亲证**：main.ts:1216-1244（paste 监听 → 徽标 + `attachChips.push({text: stored})` + 展开时 `insertAtCursor(stored)` + `attachChips.splice` 撤 chip + `badge.remove()`）与基线逐字一致（本批 diff 未触碰该块——`git diff e8a5f7f^..e8a5f7f` 全量亲读，该区零 hunk）；行为回归 ②-4 亲跑绿（折叠 → 徽标在场 + 正文零回填 + 发送 `prompts()[0].text === "l1\nl2\nl3\nl4\n尾部"` 单份）。
- **拖放通道（chip 单载体）零改动**：`file_ref(source:"drop")` 分支亲读在位（宿主侧 chatPanel.ts:293 `source: "drop"` 亲证）。
- **R-48 不变量零违例**：②-1~②-3 三面「prompt 中该路径恰一份」断言全绿；`addAttachChip` 全仓调用点仅剩 2 处（拖放分支 :2944 + 函数定义 :1735），@ 选择/无 source 两注入点零 chip 注入（②-5 源码锚亲读：`selectFileMenuItem` 函数体至 `dropGetData` 零 `addAttachChip`、file_ref 分支 `insertAtCursor` 之后零 `addAttachChip`）。
- **裁决口径核对**：TASK-031-stage3-composer.md:27-28（8c4ae11 追加笔）亲读——「@ 文件选择行内引用为单载体；chip 仅承载无光标语境附件（拖放/粘贴折叠/草稿恢复），发送时恰一份」与实现一致；草稿恢复 chip 通道亲读在位（main.ts:1000 `draft.chips` 回填 attachChips）未被误伤。

### #94（U-03）att-chip 行迁壳之上 — ✅ 亲证成立

- **注入位亲读**（main.ts:415-423）：`inputCol.insertBefore(attChipRow, inputShell);`——在 shellOutputRow 注入（:412）之后执行，故 DOM 序 = queue-row → draft-row → shell-output-row → **att-chip-row** → .input-shell（③-1 断言 `ids.toEqual([...])` 亲跑绿，`row.nextElementSibling?.id === "input-shell"` 紧邻壳前亲证）。旧注入行（基线 :53 `document.getElementById("input-shell")!.insertBefore(attChipRow, document.getElementById("input")!)`）退役，剥注释源零命中（③-4 锚）。
- **CSS 亲证**（styles.css:549-557 `.att-chip-row` 增 `min-width: 0`；:1387-1391 `.att-chip { max-width: min(280px, 50%); }`——基线 :1378 `max-width: 280px` 对照亲证旧值在位）。静态锚 ③-3 亲跑绿：`.att-chip` 两条规则体中恰一条含 max-width 且为 `min(280px, 50%)`、旧固定 280px 退役、行 `min-width:0`、`.att-chip-label` ellipsis 四件（A-⑦ 既有面零回退）。
- **窄面板行向争宽消解**：jsdom 无布局引擎（#D-10 口径）——机械判据止于静态锚（DOM 迁出壳 + 行向 flex 争宽面退役 + chip max-width 随列宽收缩），实测观感列 MANUAL 遗留（§7）。

### #95（U-04）模型行 name ellipsis 三件套 — ✅ 亲证成立

- **三件套亲读**（styles.css:1038-1045 `.model-item-name`：`white-space: nowrap` + `overflow: hidden` + `text-overflow: ellipsis` + `min-width: 0`；基线 :1031-1035 仅 nowrap 对照亲证）；与同标 `.model-item-desc`（:1094-1100）逐项同构（④-2 对照锚亲跑绿——desc 另有 `flex-basis:100%` 为次行占位差异，不在对照集，判读合理）。
- **`.model-item-chips flex-shrink: 0` 维持**（styles.css:1055-1061 亲读，④-3 绿）。
- **buildItem title 兜底亲证**（main.ts:1950 `name.title = label;`，紧邻 `name.textContent = label` 同源全 label；基线零 title 亲证：`grep name.title` 基线 0 命中）。④-4 DOM 锚亲跑绿：40 字符长 id → `name.textContent === "prov/aaaa…"` 全文、`name.title` 全名兜底。
- **长 id 截断实测观感**：jsdom 无布局——hover 全名可达性由 title 静态属性承载（亲证挂载），观感列 MANUAL 遗留（§7）。

### 重锚判读（file-menu 4 处 + webview-batch-c）——精确重锚，非语义放宽 ✅

- **file-menu.test.ts 3 处重锚**（diff 逐行亲读）：①-5、④-5、⑤-6 三用例标题与断言重锚「零 chip + 行内在位」，4 个 `【#93` 归因注释块在位（3 处重锚 + 1 处行内注）；断言方向 `toBeGreaterThan(0)` → `toHaveLength(0)` 为**判据从严**（从「chip 在场」改锚「chip 零新增」），非放宽；①-5 重复选中面补行内终态断言（`inputEl().value` 精确串）+ 零 chip 维持。
- **webview-batch-c.test.ts 1 处重锚**：「附件 chip 面豁留」用例 chip 构造通道 `file_ref` 无 source → `file_ref(source:"drop")`（diff 亲读）；用例意图（chip 在场 × 空输入 Enter 照发，F-1 拦发豁留）断言零变动——只改构造通道以适配 #93 语义，非放宽。
- **重锚总数 = 4**（file-menu 3 + batch-c 1）与 commit 宣称一致；无阈值放宽字面（`toBeGreaterThan` 全部消失方向为收紧，grep 亲证）。

## 3. 变异自证（P-10 亲做：研发五向复现 5 + 自创新增 2 = 7 向，全红捕获）

程序：`sha256sum` 前值存档 → `/tmp/sdysyhj-verify-r11/mutations/` 整文件备份 → python 精确替换 → 定向跑 → 备份还原 → sha256 复核。全部在克隆仓内，主仓零写。

| # | 变异（亲做） | 定向跑结果（红点例） | 判定 |
|---|---|---|---|
| M1 | #92 复现：`sendBtn.disabled = nothingToCompose` 回退为 `= empty`（研发变异 1 同向） | webview-batchA ①-1/①-2/①-4/①-5 **4 红**（14 绿） | ✅ 红捕获 |
| M2 | #93 复现：`selectFileMenuItem` 恢复 `if (node.type === "group") addAttachChip(...)`（研发变异 2 同向） | webview-batchA ②-1/②-2/②-5 **3 红**；追加跑 file-menu.test.ts **3 红**（①-5/④-5/⑤-6 重锚断言同被捕） | ✅ 红捕获 |
| M3 | #93b 复现：`file_ref` 无 source 分支恢复 `addAttachChip(`@${msg.path}`)`（研发变异 3 同向） | webview-batchA ②-3/②-4/②-5 **3 红** | ✅ 红捕获 |
| M4 | #94 复现：`attChipRow` 注入回退壳内 `#input` 前（研发变异 4 同向） | webview-batchA ③-1/③-2/③-4 **3 红** | ✅ 红捕获 |
| M5 | #95 复现：`.model-item-name` 撤 `overflow: hidden; text-overflow: ellipsis; min-width: 0`（研发变异 5 同向） | webview-batchA ④-1/④-2 **2 红** | ✅ 红捕获 |
| M6 | **自创新变异**：撤 `name.title = label;`（#95 title 兜底线） | webview-batchA ④-4 **1 红**（title DOM 锚独捕） | ✅ 红捕获 |
| M7 | **自创新变异**：`.att-chip` `max-width: min(280px, 50%)` 回退固定 `280px`（#94 窄面板收缩面） | webview-batchA ③-3 **1 红**（min() 静态锚独捕） | ✅ 红捕获 |

- 研发五向（92/93/93b/94/95）全数复现且红点分布与研发自述完全一致（4/3/3/3/2）；追加 file-menu 联动红（M2 时 3 红）超出自述面——重锚断言真实有效。
- **还原亲证**：每变异后 `cp -a` 备份还原 + `sha256sum -c` 逐次通过；终态 `sha256sum -c /tmp/sdysyhj-verify-r11/pre-mutation.sha256` = webview/main.ts cd89da63… ✅ / webview/styles/styles.css 53c5cc24… ✅；还原后全量 unit 729 + integration 48 复跑全绿。
- 基线反证（worktree e8a5f7f^）：新增测试文件拷入基线跑 → **16 红 / 2 绿**（四 Issue 红点全部落基线——测试锚定的确是本批修复面而非环境噪声）。

## 4. 对抗回归（定向复跑，全绿亲证）

| 测试文件 | 亲跑结果 |
|---|---|
| merge-send-stop | 11/11 ✅ |
| input-area | 31/31 ✅ |
| paste-badge | 5/5 ✅（#93 粘贴零改动域） |
| file-menu | 31/31 ✅（重锚后含 3 处新断言） |
| webview-batch-b | 15/15 ✅ |
| composer-batch-a | 29/29 ✅ |
| composer-batch-a-restore | 4/4 ✅（草稿恢复 chip 通道回归——#93 裁决保留面） |
| model-rich-row | 10/10 ✅（#95 同域模型行） |
| usage-detail-card | 11/11 ✅ |

零既有用例回退；全量面（unit 729 / integration 48 / 裸跑 777）含上述全部同值绿。

## 5. P-08 对端核对

- `npm view @earendil-works/pi-coding-agent version` → **1.11.0**（registry 直查复核：dist-tags latest = 1.11.0，发布 2026-12-21T22:22:18Z；semver 序 1.8.0/1.9.0/1.9.1/1.10.0/1.11.0）。
- 树内口径：package.json:183 与 package-lock.json:12 双处锁 **1.8.0**（亲读）。
- 判读：registry 已走至 1.11.0（较简报口径 1.10.0 又进一步一跳——窗口持续加宽中）；lock 1.8.0 落后 3 版本，**升级窗口维持开**（P-07/P-08 义务随升级批次生效，本批非升级批、零面触发，如实记录）。
- `npm audit` 双口径 0（§1）。

## 6. 纪律自证

| 纪律项 | 亲证 |
|---|---|
| 主仓只读 | /data/workspace/Sdysyhj 仅执行 `git log/rev-parse/status` 读操作；`git status --porcelain` = 空（主仓工作树干净零污染）；**零文件写入、零 git 写操作** |
| 一切执行在 /tmp 克隆 | 全部命令在 /tmp/sdysyhj-verify-r11/repo（独立 clone，无 hardlinks）执行；变异备份/还原于 /tmp/sdysyhj-verify-r11/mutations/ |
| 终态克隆还原 | 克隆仓 `git status --porcelain` = **空**；`sha256sum -c pre-mutation.sha256` 双文件通过；`git rev-parse HEAD` = 8c4ae11 不变；worktree（baseline 基线取证用）已 `git worktree remove --force` 清除，`git worktree list` 仅剩主位 |
| 平台零写 | 仅 `curl -s https://api.github.com/repos/tecaccc/Sdysyhj/issues/{92,93,94,95}` 无 token 公共 GET；零 POST/PATCH/评论/建 Issue |
| 计数不采信 | 宣称 729/48/56/8 全部亲跑对表一致；宣称 711→729 增量经基线 worktree 亲跑（55 文件 711 例）复核成立 |

## 7. NFR / MANUAL 遗留

- **#94 窄面板实测观感**：jsdom 无布局引擎，行向争宽消解止于静态锚（DOM 迁出 + min(280px,50%) + min-width:0）。300px 面板单 chip 场景的实测渲染（无溢出、无 body 裁切）需真机走查（真机走查批）。
- **#95 长 id 截断观感**：ellipsis 渲染效果与 hover 全名可达性（title）为 DOM/静态亲证；真实浏览器截断观感需真机走查。
- 两项均为核验方法学边界（非缺陷），与本批 PASS 判定无阻塞关系。

## 8. 总结论

**PASS** ✅

- 四 Issue 修复面全部亲证成立：#92 共源判据单源同读 + 钮/Enter 行为一致；#93 双注入点单载体化 + 粘贴/拖放/草稿恢复三通道零误伤；#94 注入位迁移 + CSS 收缩面；#95 三件套 + title 兜底。
- 门禁 6 项亲跑全绿且宣称计数精确一致（729/48，+18 增量经基线反证）；协议纪律（src/ 零触碰）亲证。
- 变异 7 向全红（研发五向 5 复现全一致 + 自创 2 新变异捕获），还原零污染终态亲证。
- 重锚 4 处逐行 diff 亲读：精确重锚 + 归因注释 + 判据从严，无语义放宽。
- 对抗回归 9 文件定向复跑 + 全量 3 门禁全绿。
- 缺陷清单：**无**。
- 遗留仅 2 项 MANUAL 观感走查（§7）与 P-08 升级窗口持续开的事实登记（§5，非本批义务）。
