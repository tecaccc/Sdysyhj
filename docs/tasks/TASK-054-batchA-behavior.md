# TASK-054 ｜ 批次 A：行为缺陷修正四连（Issue #92/#93/#94/#95，U-01~U-04）

> 来源：TASK-024 UI 常态化审计轮·补轮（U-NN 序列首轮，2026-12-22）→ 平台 Issue #92（U-01）/#93（U-02）/#94（U-03）/#95（U-04）。
> 执行：研发 Agent（fresh context，批次 A）；门禁全绿亲跑；P-10 变异自证（/tmp 备份→变异→定向跑→还原）。

## 0. 任务单编号防撞说明（P-21 程序化偏离记录）

派发指令按「现存最大 = TASK-051 → 本单取 052」指派 `docs/tasks/TASK-052-batchA-behavior.md`；
开工亲证 `grep TASK-052` ≠ 0 命中（`TASK-052-four-issue-batch.md` 与 `TASK-053-polish-icons-aggregation.md`
均在位——派发侧基线信息已过期）。按 P-21 任务编号唯一化规程「冲突即顺延取下一空号」处置：
本单取 **TASK-054**（`grep -rn "TASK-054" docs/` = 0 命中亲证后启用），文件名/标题/正文自称/引用
四处一致。写域授权面不变（`docs/tasks/` 本单文件）。

## 1. 逐项修向与裁决注记

### #92（U-01）发送钮 disabled 判据并入 chip 面 —— 修向：判据并入 chip 面（共享判据提取）

- 根因：`refreshSendEnabled`（webview/main.ts）同一函数内双标——`sendBtn.disabled = empty`（仅正文）
  vs `asideBtn.disabled = empty && attachChips.length === 0`（兼看 chip 面）。「idle × 空正文 × chip>0」
  矩阵行：钮视觉禁用而 Enter 组帧可达（chipPrefix 拼接照发，sendInput 面单源）。
- 修向：提取共享判据 `nothingToCompose = empty && attachChips.length === 0`，发送钮与搁置钮**单源同读**
  （防再漂移）；空正文 + chip>0 → 钮亮可发，点击与 Enter 行为一致。
- 回归锚（#48「空输入满亮」反向语义不回潮）：空正文且零 chip 仍 disabled；纯空白正文 trim 后同判空。
- 改动位：webview/main.ts `refreshSendEnabled`。

### #93（U-02）@ 文件选中组帧双载 —— 裁决：方向 a（行内引用单载体，不加 chip）

- 根因：`selectFileMenuItem`（webview/main.ts:1610-1614 原行号）行内 token 替换为 `@路径 ` 后
  `addAttachChip` 同步加 chip；`sendInput` chipPrefix 拼接（main.ts:783-785 原行号）→ 同一 `@路径`
  串双份入 prompt（N 文件 = 2N 行）。违 R-48 已立仓库不变量「chip 与正文不得同串双载」。
- **二选一裁决（方向 a：行内替换后不加 chip）**，理由：
  1. **粘贴展开先例同构**（亲读 main.ts:1214-1219 原行号）：徽标展开 = 原文回输入框 + splice 撤 chip
     ——输入框为载体时 chip 退场。@ 选中行内 token 替换后正文即为载体，按同一单载体原则**不再加 chip**。
  2. 载体与输入模态匹配：@ 选中有光标/token 语境（替换发生在句中位置），行内引用保留用户语句语境；
     拖放无光标语义 → chip 载体（既有 drop 分支零改动）；粘贴折叠/展开 = 双向切换单载体（零改动）。
  3. 方向 b（加 chip 后撤行内 token）会破坏用户语句完整性（句中 token 被抽走、引用上浮脱句），
     且与粘贴展开先例的「输入框载体优先」方向相悖。
- **同族第二注入点同步单载体化**：`file_ref`（无 source）分支（main.ts:2914-2922 原行号）同为
  「`addAttachChip` + `insertAtCursor` 同串双载」（TASK-031-stage3:12 规格句钉死的旧机制）。
  该分支宿主侧已不可达（#76 后宿主仅回发 `file_ref(source:"drop")`，chatPanel.ts:293），但
  R-48 不变量「零违例」口径下按方向 a 同步收敛为纯行内插入（`insertAtCursor` 保持、`addAttachChip` 撤）。
  **桥层零改动证伪义务兑现**：双载两注入点均在 webview/main.ts、组帧拼接（chipPrefix）亦在 webview 层
  ——「webview 层去重已足」成立（未能证伪），piBridge.ts 不动。
- 核心不变量：R-48「chip 与正文不得同串双载」@ 选择面零违例；**粘贴折叠/展开路径零改动**；
  拖放路径（chip 单载体）零改动。
- 改动位：webview/main.ts `selectFileMenuItem`（撤 group 分支 addAttachChip 行）+ `file_ref` 无
  source 分支（撤 addAttachChip 行）+ 两处注释与函数 docstring同步。

#### §93 规格句澄清方向（随批澄清注记义务）

TASK-031-stage3:12 交付记录规格句「#文件选择(file_ref)**除既有回填正文外生成可删 chip**(重名去重)」
与本修复口径冲突：该句钉死「回填正文 + chip」双载体机制，而 R-48（#54 修复）已立仓库自证不变量
「chip 与正文不得同串双载」，@ 选择面双载体构成违例。**澄清方向（本单记录，基线修订归总调度/人类
裁决通道，本单不代行）**：stage-3 该句以 R-48 不变量为准修正为「@ 文件选择（file_ref/菜单选中）
行内引用为单载体；chip 仅承载无光标语境的附件（拖放/粘贴折叠/草稿恢复），发送时恰一份」。
方向 a/b 若经裁决改采 b，须同步回改 selectFileMenuItem 与 file_ref 分支并重锚本批用例。

### #94（U-03）att-chip 行迁出输入壳 —— 修向：「壳之上」族位

- 根因：`attChipRow` 注入 `.input-shell`（行向 flex 无 wrap）内 `#input` 之前；`.att-chip`
  max-width 280px 与 textarea min-content 行向争宽——窄面板（300px 净宽 ≈236px）chip+textarea+间距
  ≈438px 溢出 ≈202px 被 body overflow:hidden 裁切。
- 修向：迁至「壳之上」族位 = `#input-col` 内、`.input-shell` 之前（queue-row/draft-row/shell-output-row
  同域先例，main.ts:160-161/410 原行号）；注入位紧邻壳前（保持与旧位「紧邻输入框上方」的视觉邻接，
  居 shell-output-row 之后）。壳内仅余 textarea + 弹层（cmd-menu/file-menu），行向争宽面退役。
- CSS：`.att-chip` max-width 280px → `min(280px, 50%)`（宽面板 280px 帽不放宽、窄面板随列宽 50% 收缩）；
  `.att-chip-row` 增 `min-width: 0`（收缩面）。
- DOM 序重锚归因 #94：att-chip-row 由壳内迁壳上（载体 id/类不变 → paste-badge/file-menu/merge-send-stop
  域断言面零回退；重锚断言仅新增位面锚，无既有位面断言需改）。
- 改动位：webview/main.ts（attChipRow 声明块撤壳内注入 + 壳之上族位注入）+ webview/styles/styles.css。

### #95（U-04）模型行 name ellipsis 三件套 —— 修向：CSS 补齐 + title 兜底

- 根因：`.model-item-name` 仅 `white-space: nowrap` 无 overflow/min-width（styles.css:1031-1035
  原行号），长 id（mono 12px ≈7.2px/字符，40 字符 ≈288px > 菜单净宽 244px）横滚溢出；同卡次行
  `.model-item-desc` 却有完整三件套（:1084-1090 原行号）——同卡双标。
- 修向：`.model-item-name` 补 `overflow: hidden` + `text-overflow: ellipsis` + `min-width: 0`
  （与 `.model-item-desc` 同标）；右侧 `.model-item-chips` `flex-shrink: 0` 维持（既有在位）。
- **title 兜底（亲读 buildItem 后决定）**：`buildItem`（main.ts:1910+ 原行号）name 元素仅
  `textContent = label` 无 title；chip 元素已有 title 先例。DOM 构建处一行补 `name.title = label`
  （全名 hover 兜底，非 addEventListener——title 属性静态挂载即达，最小面）。
- 改动位：webview/styles/styles.css（.model-item-name 规则）+ webview/main.ts（buildItem name.title）。

## 2. 测试义务（P-10 变异自证 + 回归锚）

新增定向单测：`test/unit/webview-batchA-behavior.test.ts`（四 describe 按议题分域，file:line 锚）：

- #92 三面：chip>0 钮亮 / chip>0 Enter 与点击双发一致 / 空零 chip 钮死（#48 反向语义不回潮）+
  chip 删除回禁用 + 发送/搁置共源判据锚。
- #93：双载去重断言（@ 选中后 prompt 中该路径**恰一份**）+ N 文件各恰一份 + 选中后零 chip（单载体锚）
  + file_ref 无 source 分支同向锚 + 粘贴路径回归（折叠 chip 承载 + 发送单份，零改动域）。
- #94：DOM 位新锚（#input-col 子女 + 紧邻 .input-shell 前 + 壳内不含 + 族域同域对照）+
  窄面板无行向争宽静态锚（min(280px, 50%) + 行 min-width:0 + label ellipsis 回归）。
- #95：ellipsis 三件套 CSS 锚 + 同卡 desc 同标对照锚 + chips flex-shrink:0 维持锚 + 长 id title 兜底 DOM 锚。

既有断言重锚（注释带归因，无阈值放宽）：

- file-menu.test.ts ①-5 / ④-5 / ⑤-6：@ 选中/file_ref 面的 chip 联动断言随 #93 方向 a 重锚为
  「零 chip + 行内在位」（原断言锚定的是双载体缺陷行为本体）。
- webview-batch-c.test.ts「附件 chip 面豁留」：file_ref 无 source 构 chip 的 setup 随 #93 重锚为
  `source:"drop"`（拖放 chip 单载体通道——用例意图「chip 在场 Enter 照发」判据不变）。

P-10 变异自证（/tmp 备份→变异→定向跑→还原，零仓库污染）：

| # | 变异 | 预期红点 |
|---|---|---|
| 92 | refreshSendEnabled 回退 `sendBtn.disabled = empty` | #92 ①②（钮亮/双发一致）红 |
| 93 | selectFileMenuItem 恢复 addAttachChip 行 | #93 ①②（零 chip/恰一份）红 |
| 94 | attChipRow 注入回退壳内 #input 前 | #94 ①（DOM 位新锚）红 |
| 95 | .model-item-name 撤 overflow:hidden | #95 ①（三件套 CSS 锚）红 |

（执行结果见 §4 自测摘要。）

## 3. 写权限与纪律

- 写域：webview/main.ts、webview/styles/styles.css、test/、本任务单（TASK-054，P-21 顺延见 §0）。
- 禁改面：render/、src/ 宿主域（#93 桥层零改动证伪见 §1）、docs/requirements.md、docs/test-cases.md、
  docs/verification/、DevelopmentGuidelines/。
- 无平台写操作（不建 Issue 不评论——回写归总调度）；无 git commit/tag/branch/stash（提交归总调度）。

## 4. 自测摘要（交付实测）

**门禁全绿亲跑（2026-12-23，本机 Node 22）：**

| 命令 | 结果 |
|---|---|
| `npm run typecheck`（tsc --noEmit） | 0 错误 ✅ |
| `npm run build`（esbuild 双入口） | 宿主 + webview 产物均出 ✅ |
| `npm run verify:unit` | 56 文件 729 用例全绿 ✅（新增 webview-batchA-behavior 18 例含内） |
| `npm run verify:integration` | 8 文件 48 用例全绿 ✅ |

**新增定向单测：`test/unit/webview-batchA-behavior.test.ts` 18 例**（① #92 五面 / ② #93 五面 /
③ #94 四面 / ④ #95 四面；file:line 锚见文件头注）。既有断言重锚 3 处（file-menu ①-5/④-5/⑤-6）
+ 1 处（webview-batch-c 豁留例 chip 构造通道改 drop）——均带 #93 归因注释，无阈值放宽
（重锚后判据从严：toBeGreaterThan(0) → toHaveLength(0) 单载体锄头）。

**P-10 变异自证（/tmp/task054-mutations/ 备份→变异→定向跑→还原；sha256 前后一致零仓库污染）：**

| # | 变异 | 定向跑结果 | 红点数 |
|---|---|---|---|
| 92 | refreshSendEnabled 回退 `sendBtn.disabled = empty` | ①-1/①-2/①-4/①-5 红 | 4 |
| 93 | selectFileMenuItem 恢复 addAttachChip | ②-1/②-2/②-5 红 | 3 |
| 93b | file_ref 无 source 分支恢复 chip 注入 | ②-3/②-4/②-5 红 | 3 |
| 94 | attChipRow 注入回退壳内 #input 前 | ③-1/③-2/③-4 红 | 3 |
| 95 | .model-item-name 撤 overflow:hidden 等 | ④-1/④-2 红 | 2 |

五向变异全红（15 红点合计），还原后全量绿（729/48）。时序面：本批新增断言均为同步 DOM/静态源
断言，无真实定时器依赖（#D-12/P-23 负载敏感面不适用；唯一 setTimeout 面 = undo-toast 既有断言零触碰）。

## 5. FR 追溯（本批面）

| Issue | 对应面 | 实现位 |
|---|---|---|
| #92 | FR-CHAT-06 发送通道（钮/Enter 语义一致） | webview/main.ts refreshSendEnabled |
| #93 | #53 阶段三附件组帧（R-48 单载体不变量） | webview/main.ts selectFileMenuItem / file_ref 分支 |
| #94 | #53 阶段三 chip 行布局（窄面板收敛） | webview/main.ts 注入位 + styles.css .att-chip-row/.att-chip |
| #95 | FR-MOD-01③ 模型选择器行（长 id 截断） | styles.css .model-item-name + main.ts buildItem |

## 6. 设计偏差清单

1. 任务单编号 052→054（P-21 防撞程序化顺延，见 §0——非设计偏差，程序化偏离留痕）。
2. #93 同族第二注入点（file_ref 无 source 分支）超出派发指令点名的 selectFileMenuItem 单点：依
   「R-48 零违例」不变量口径同步单载体化（该分支宿主不可达，防御性一致化；裁决注记见 §1）。
3. #94 注入位选择「shell-output-row 之后、.input-shell 之前」（族内次序为新增裁决——保持与旧位
   视觉邻接；派发指令未钉死族内次序）。

## 7. 交付自检声明（规范 §7 模板）

1. **写权限范围确认**：实际写入 = webview/main.ts、webview/styles/styles.css、
   test/unit/webview-batchA-behavior.test.ts（新增）、test/unit/file-menu.test.ts、
   test/unit/webview-batch-c.test.ts、docs/tasks/TASK-054-batchA-behavior.md（本单，P-21
   编号顺延见 §0）。零越界：render/、src/、docs/requirements.md、docs/test-cases.md、
   docs/verification/、DevelopmentGuidelines/ 均未触（git status 亲证 = 上列六个路径，
   无其他工作树变更；dist/media 为 gitignore 内构建产物常规再生成，不入库）。
2. **无 git 写操作**：零 commit/tag/branch/stash；零平台写操作（不建 Issue 不评论，回写归
   总调度）。只读 git 仅用于自检（status/diff）。
3. **其他纪律确认**：P-10 变异自证五向全红（/tmp/task054-mutations/ 备份→变异→定向跑→
   还原，sha256 前后一致零仓库污染）；P-21 编号防撞程序化顺延（052 被占→054，grep 零命中
   后启用）；门禁四项亲跑全绿（§4）；既有断言重锚均带归因、无阈值放宽；#93 桥层零改动
   证伪兑现（双载两注入点均在 webview 层，「webview 层去重已足」成立，piBridge.ts 未动）。
4. **FR 追溯表变更点**：本批四项均为缺陷修正、无新增 FR 条目（对应面见 §5）；
   docs/technical-design.md FR 追溯表无增量行——如总调度裁决需补登记缺陷修正位，随验收
   指示补入。
