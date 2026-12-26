# 批 M5 独立核验报告——交付 2903944（#166~#172 输入框面七连 · roadmap 收官批 · TASK-079 + 宿主四点承接）

> 核验轮：r30（fresh context 独立核验 Agent）。交付 = `2903944`（HEAD/ready-for-verify-r30），基线 = `1e468ad`（2903944^）。
> 纪律执行：不采信研发自述——七 Issue 正文无 token 公共 GET 全文复核（issues/ 目录留档）；全部命令亲跑；主仓 `/data/workspace/Sdysyhj` 只读（本报告全部产出于 `/tmp/sdysyhj-verify-r30/repo` 克隆）；变异轮全部 /tmp 备份→改→定向跑→还原，逐轮 sha256 核证（8 轮全部 VERIFIED 还原，末态克隆 `git status` 零残留）；零平台写操作（唯一 GET 面 = Issue 正文/milestones/open-issues 公共只读）。

---

## ① 总结论

**PASS（可收）——两条发现（F-1 宿主承接④半缺口 / F-2 宿主缝零测试捕获）均非门禁阻断项，建议随下一批回补；收官批功能面与协议纪律全部实证成立。**

- 七项 Issue（#166~#172）验收标准逐条对读源码 + 测试 + 变异三面核验，**全部达成**；
- 协议扩容纪律亲数复核成立：W→H 恰 +2（`attach_image`/`request_prompt_suggestion`，28→30）、H→W 恰 +2（`image_ref`/`prompt_suggestion`，30→32）——python 独立计数与任务单 §0 声明、model-rich-row 协议哨兵（32/30）三方一致；
- 变异自证：研发宣称 7/7·16 红——**本人独立复现 7/7·恰 16 红**（逐轮红数与宣称全等）；另自创 4 变异（含宿主承接面 2 记），其中 2 记暴露**宿主承接①③②零测试捕获**（F-2），1 记实证 SETTINGS_KEYS 装载面有守卫；
- 门禁全绿亲复跑：tsc 0 / build ✓ / unit 89 文件 1292 例 / integration 8 文件 48 例 / 全量裸跑 97 文件 1340 例 / audit 0；
- 零新依赖亲证（deps/devDependencies 双向集合全等，package.json 仅 contributes 五键声明）。

---

## ② 门禁亲复跑（A 项）

| 门禁 | 命令 | 结果 |
|---|---|---|
| 类型检查 | `npm run typecheck` | **0 错误** ✓ |
| 构建 | `npm run build` | ✓（esbuild 17ms/117ms 双段，media/main.js 1.3mb） |
| 单元 | `npm run verify:unit` | **89 文件 / 1292 例全绿** ✓（与报文宣称一致） |
| 集成 | `npm run verify:integration` | **8 文件 / 48 例全绿** ✓（含 pi-real-smoke 真实 RPC 面） |
| 全量裸跑 | `npx vitest run`（零过滤） | **97 文件 / 1340 例全绿** ✓ |
| 审计 | `npm audit` | **0 vulnerabilities** ✓ |

克隆工作树全净（`git status --porcelain` 空）；主仓未做任何写操作。

---

## ③ 核心面深验（B 项）

### #166 撤销栈语义（最重项）——✅

- `webview/render/undoHistory.ts`（240 行）全文亲读：双栈深 200 同构帽（`UNDO_STACK_MAX`/超深 `shift()`）、`beforeinput` 前态捕获、input 仅值变化成条目（选区变化零条目）、**同类型合并 amend**（`top.type===entry.type && top.after===entry.before && top.aB===entry.selB`）、新编辑清 redo、IME `isComposing` 不接管、键盘接管接受 Ctrl/Cmd 任一修饰（win/mac 双路径零 UA 嗅探）。
- **程序化 record 六接线点亲数**（main.ts）：`inputUndo.recordProgrammatic()` 恰 6 处——:1974 ghost 接受、:2001 右键菜单 afterProgrammaticEdit、:2282 文件菜单选中插入、:2418 insertAtCursor（chip/徽标展开/file_ref）、:2480 selectCommand、:2804 input_prefill（宿主预填）。
- **发送断点 reset 两处**：clearComposerAfterSend（:1413）+ sendShellCommand（:1431）；shell 变身进出为普通键入编辑（栈自然保持，零清栈）。
- **草稿双向保栈**（composerQueueDraft.ts 全文亲读）：`setAsideDraft` 快照先于清空入 `DraftEntry.undo`；`restoreDraft` 双向交换（当前栈→新草稿载荷 / 草稿栈→`restoreDraftState` 还原）；`isValidUndoState` 形状校验容错（旧载荷→`adopt()` 采纳态）；getState 恢复面（`restoreQueueDraftsFromSaved`）同校验。
- 测试 7 例全绿亲跑；变异复现见 ④。

### #171 粘贴四路路由——✅

- `pasteRoute.ts` 纯逻辑（图片 > 路径列表 > 长文 #53 > 文本）+ `composerPaste.ts` 接线域亲读：图片路 `FileReader.readAsDataURL`→`attach_image{requestId,dataUrl,name}`→**15s 兑底**（`pendingImagePastes` 15000ms 超时静默删除）；`image_ref` 回执对账（陈旧/超时零动作）；路径列表逐行 @file chip（**单行不劫持**、非法行整体回退）；#53 长文折叠整体迁入（R-48/#54 展开语义保持）。
- 测试断言亲读亲跑：四路优先级（图片+文本混合剪贴板→附件优先且文本不插入——正文行为定义留痕）、`imagePaths` 组帧零文本双载、非 vision 模型引导 toast（消息照发）、48px 缩略图 chip。

### #172 ghost 竞态——✅

- `ghostSuggestion.ts`（渲染层 + 调度器）全文亲读：**1500ms 去抖**（`GHOST_SUGGESTION_DELAY_MS`）、**requestId 竞态丢弃**（`applySuggestion` 对账 + `cancel` 置 `activeRequestId=0` + 会话切换/开始输入/新轮作废）、Tab 接受（建议就绪态才可收）、失败静默（空 text→隐形零噪音）、开关 opt-in 缺省关、条件重验（非空/运行中不落）。
- **宿主承接②** `generatePromptSuggestion`（chatPanel）逐行亲读：opt-in 短路（`chat.promptSuggestions` 缺省 false=零请求零 token）→ `getUiMessages()` 最近用户/助手一轮内嵌（400/600 字符截断）→ **one-shot `pi --print`**（`piRuntimeCommand` 新 getter 取 command/baseArgs；模型 = `getModelInfo().model` 透传 `--model`）→ 15s 超时 + maxBuffer 256KB → 失败静默仅 logger.debug。
- **宿主承接③** `prompt` case：`imagePaths` 非空时 `@${ip}` 空格拼接追加正文（pi @file 引用语义）。

### 宿主承接④ config 五键推送 + SETTINGS_KEYS 装载——✅（含 F-1 半缺口，见 ⑦）

- `pushWebviewConfig` 五键直取推送（caretStyle/caretBlinkSpeed/sendKeybinding/steerKeybinding/promptSuggestions，chatPanel :1043-1049）✓；`SETTINGS_KEYS` 9→14 键装载 ✓；`piBridge.piRuntimeCommand` getter 新增 ✓；host-settings 测试重锚 9→14 **亲读 diff 确认无削弱**（豁免退役、逐键包含断言全量化——变异 M-A 摘键 2 红实证守卫有效）。
- **半缺口**：任务单 §0 承接点 2 后半句「`SETTINGS_CONFIG_PUSH_KEYS` 追加五键（写后即时重推 config）」**未兑现**——详见 ⑦ F-1。

### 协议纪律（messages.ts diff 亲读 + python 独立亲数）

| 面 | 亲读/亲数结果 |
|---|---|
| W→H 新成员 | 恰 2：`attach_image{requestId,dataUrl,name}`、`request_prompt_suggestion{requestId}`（28→30；除前导 `=` 解析伪影外恰 30） |
| H→W 新成员 | 恰 2：`image_ref{requestId,path,name}`、`prompt_suggestion{requestId,text?}`（30→32） |
| 成员删除 | 双向均 **0** |
| config 扩字段 | 恰 5：caretStyle/caretBlinkSpeed/sendKeybinding/steerKeybinding（string）+ promptSuggestions（boolean，缺省 false） |
| prompt 扩字段 | `imagePaths?: string[]`（成员扩字段非新成员——pinnedModels 先例口径注释在案） |
| 类型面 | `SettingsValue` + `boolean`（联合扩容向后兼容） |

python 独立计数 = 任务单 §0 声明（30→32/28→30）= model-rich-row 哨兵断言三方一致；`isHostToWebview` 守卫面零触碰（形状级判定保持）。与核验简报预期值（W→H=30/H→W=32 交付后）**精确吻合**。

### 宿主承接① saveImageAttachment——✅（代码面；测试捕获缺口见 F-2）

dataUrl 逗号切分 → mime 判型（png/jpeg/jpg/gif/webp）→ `os.tmpdir()` 唯一文件名（时间戳+随机段+净化名）→ `Buffer.from(b64,"base64")` 落盘 → `image_ref{path}` 回发；**失败回发 `image_ref{path:"",name:""}` 空路径形态**（webview 静默丢弃口径）✓ 逐行亲读。

---

## ④ 变异自证亲做（D 项）——研发 7/7 复现 + 自创 4 记

**纪律**：每轮 /tmp 备份 → python 定点变异 → sha256 记录 → 定向跑 → 还原 → sha256 复核。8 轮全部 VERIFIED，末态克隆零残留。

### 研发宣称 7 变异复现（宣称 16 红 → 实测恰 16 红，逐轮红数全等）

| # | 变异 | 宣称红数 | 实测红数 | 红测 |
|---|---|---|---|---|
| R-1 | #166 合并判据 `top.aB===entry.selB` → `false` | 4 | **4** | 整串撤销/跨位置分条/草稿持久化/IME 守卫 ※ |
| R-2 | #167 `maybeEaseInputHeight` 直返 | 1 | **1** | animate 调用与时长 180ms |
| R-3 | #170 `comboMatchesEnter` 恒 enter 语义 | 4 | **4** | 默认 enter/shiftEnter·ctrlEnter 档/插话档/菜单勾选态 |
| R-4 | #171 `classifyPaste` 图片路禁用 | 4 | **4** | attach_image 往返/imagePaths 组帧/非 vision 引导/四路优先级 |
| R-5 | #172 `applySuggestion` 去 requestId 对账 | 1 | **1** | 陈旧 requestId 竞态丢弃 |
| R-6 | #168 `applyConfig` 空体 | 1 | **1** | 四速度×三形态 data 属性 |
| R-7 | #169 `renderEmphasisInto` 纯 textContent | 1 | **1** | .placeholder-strong 强调段 |

※ 注记：R-1 的第 4 红实测为 **IME 守卫用例**（合并禁用后撤不到空串），非任务单表格行内所列「栈帽」——红数 4 与宣称全等，红测归属描述有 1 项措辞偏差（任务单 §2 该行列举与实测差一项），无实质影响。

### 自创变异 4 记（要求 ≥3 且含宿主承接面——超额完成）

| # | 变异（自创） | 实测 | 结论 |
|---|---|---|---|
| M-A | **宿主承接④**：SETTINGS_KEYS 摘 `steerKeybinding` 键 | **2 红**（host-settings 14 键两断言） | 承接④装载面**有守卫** ✓ |
| M-B | **宿主承接①**：`saveImageAttachment` 解码破坏（base64→utf8 误档） | **0 红**（unit 1292 + integration 48 全绿亲跑） | **F-2：宿主①零测试捕获** |
| M-C | **宿主承接③**：`prompt.imagePaths` @file 拼接移除 | **0 红**（串行 integration 两轮 48/48 全绿）※※ | **F-2 同族：宿主③零测试捕获** |
| M-D | #166 redo 键盘分支（Shift+Z→undo）破坏 | **2 红**（redo 对称/程序化预填） | redo 路径**有守卫** ✓ |

※※ 归因注记：M-C 首轮（8 worker 并行）出现 1 红，串行复跑（`--no-file-parallelism`）两轮全绿——归因 = 任务单 §4 已档的 **ui-golden-dom 5s 实时等待窗并行负载敏感间歇红**（§4 载明 HEAD 基线同机同复现 1 红/11 轮），非变异捕获。宿主② `generatePromptSuggestion` 未单独变异，但同构覆盖缺口成立（全 test/ 目录零 `request_prompt_suggestion` 过真实宿主路由的调用——grep 亲证，webview 测试均直发宿主回执模拟）。

---

## ⑤ 对抗回归（E 项）

- **三个新测试文件**全文亲读：`undo-history-batchM5.test.ts` 7 例 / `input-face-batchM5.test.ts` 23 例 / `paste-ghost-batchM5.test.ts` 11 例 = **恰 41 新例**（与宣称一致；挂载口径 ChatPanel.getHtml 真实模板 + 冻结入口源码直载）。
- **host-settings 重锚面**（9→14）：diff 亲读——`KEY_ORDER` +5、14 键全量断言、逐键 chatPanel 源包含断言、`M5_HOST_HANDOVER_KEYS` 豁免退役（保留历史注记）；**零削弱**。
- **composerQueueDraft 搬迁守恒**：main.ts 实测 **2907 行 < 3000 阈**（亲数）；五文件守恒算式亲算 = 2907+670+292+776+370 = **5015** = EXPECTED_SPLIT_TOTAL_LINES ✓；域单驻亲证（setAsideDraft/restoreDraft/drainQueuedMessages 等定义体零驻 main.ts，仅 import/调用）。
- 其余重锚 diff 逐件亲读，**全部为诚实增量、零削弱**：ui-isolation 11→16 键基线、design-tokens/file-menu/popover-family 弹层投影 5→6（.sd-context-menu 入族）、visual-spacing（xs 83→95/sm 38→41/radius-sm 36→40/radius 1→3）、visual-typography（font-xs 17→19/font-sm 37→39/基档 4→6/semibold 7→8）、model-rich-row 30→32/28→30、composer-batch-a/input-resize/uiaudit-batchI 源锚随域搬迁重锚（断言语义等价迁移）。

---

## ⑥ 依赖与 P-08（F 项）

- **零新依赖亲证**：dependencies/devDependencies 基线↔交付**集合全等**（git show 双版本 python 对比：pi-coding-agent/dompurify/highlight.js/marked + 8 devDeps 双向零增删）；package.json diff 76 行全部位于 contributes.configuration（恰五键声明，order 12~16）。P-07 delta 清单义务不触发 ✓。
- `npm audit`：0 vulnerabilities ✓。
- **P-08 对端域核对亲跑**：`npm view @earendil-works/pi-coding-agent` → registry latest **1.12.0**（发布 2026-12-25T18:49:48Z）vs lock **1.8.0**——漂移 4 minor 为**既有在档态**（ledger R-78/P-38 已立案，v0.1.43 发版窗即已知），非本批引入；本批为功能批非发版窗，6.5① 发版窗义务不触发；沿 R-78 处置建议（1.12.0 release notes delta 剖析随窗回补）持续观察。
- **平台收官面**（公共只读 GET 亲证）：repo open issues = **恰 7 张 = #166~#172 本批**（无其余 open issue、无 milestone）——七张闭环后 issue tracker 全清，与「roadmap 收官批」自洽；「43 张」总计数为过程簿记值，公共 API 无 milestone/board 载体不可独立复核（如实注记，不作为扣分项）。

---

## ⑦ 发现与建议（按严重度降序；均非门禁阻断）

**F-1（中）宿主承接④半缺口——任务单宣称与代码不符 + 即时生效断链**
- 证据：TASK-079 §0 承接点 2 明文「`SETTINGS_CONFIG_PUSH_KEYS` 追加五键（写后即时重推 config）」；交付代码 `chatPanel.ts:153-160` 该集合**仅含六个既有键**（outputTailLines/sendMode/pasteBadgeThreshold/pinnedModels/fontSize/monospaceFontSize），五新键未入集。
- 影响：设置屏写入 光标形态（caretStyle）/光标闪烁速度（caretBlinkSpeed）/空态后续提示（chat.promptSuggestions）→ 持久化与 settings_state 回读闭环正常，但**运行时热更不发生**（update_setting 分支 `if (SETTINGS_CONFIG_PUSH_KEYS.has(msg.key)) this.pushWebviewConfig()` 不命中），需等无关 config 推送事件（置顶模型/六键写入/webview 重载）才生效——与 package.json 三键描述「即时生效（config 推送热更，零重载）」相悖。sendKeybinding/steerKeybinding 主 UX 走右键菜单本地先行路径（实测断言「刷新配置闭环前的本地态」在案）不受影响，且无设置屏行。
- 定性：功能可用性缺口（延迟生效）+ 任务单宣称-代码不一致（过程纪律项）；Issue #168/#172 正文验收标准（config 载荷生效断言）本身仍满足。
- 建议：下一批一行级补五键入集（与 §0 承接点 2 对齐）+ 补一条「设置屏写 caretStyle → config 重推」宿主断言；或修正任务单宣称留豁免注记。

**F-2（中低）宿主承接①②③零测试捕获——宿主缝裸奔**
- 证据：变异 M-B（saveImageAttachment 解码破坏）与 M-C（imagePaths 拼接移除）在全量 unit 1292 + integration 48 下**全绿存活**；grep 亲证 test/ 全域无任何经真实 chatPanel 路由 attach_image/request_prompt_suggestion 的调用（webview 测试均以直发宿主回执模拟对端）。宿主② generatePromptSuggestion 同构未测（含 15s 超时/失败静默/上下文截断/`pi --print` 组帧全无断言）。
- 定性：P-10 变异纪律在 webview 层履行到位（七项七连全红），但宿主四点承接作为本批明示交付面**零自动化守卫**——与 ①②③ 的代码正确性无关（亲读无误），纯测试缺口。
- 建议：下一批补 host 层三用例（fakeBridge + chatPanel 真路由：attach_image→临时文件→image_ref 回发对账 / imagePaths 拼接帧 / request_prompt_suggestion→execFile 桩超时与静默）。

**F-3（低）域搬迁注记行号失准**
- 证据：composerQueueDraft.ts 头注宣称原驻「:268-280（DOM）+ :348-370（状态）」；基线实测 DOM=:247-256、状态=:325-343、域函数=:1333-1718。搬迁本体有守卫（域单驻断言 + 守恒算式全绿），纯注记精度问题。
- 建议：随手修正注记行号或删去（不影响任何断言）。

**F-4（观察·既有面）ui-golden-dom 并行负载敏感间歇红**
- 本核验 M-C 并行轮亲历 1 次复现（串行全绿）；任务单 §4 已如实自报（4 红/18 轮 + 基线同机复现 1 红/11 轮）——非本批回归，留痕诚实。维持 §4 建议（放宽有界等待或改事件屏障）。

---

## ⑧ 结论计数与收口

| 计数面 | 值 |
|---|---|
| 交付/基线 | 2903944 / 1e468ad（35 文件，+3885/−445，新文件 14、删除 0） |
| 门禁 | tsc 0 · build ✓ · unit 1292 · integration 48 · 全量裸跑 1340 · audit 0 |
| 协议 | W→H 28→30（+2）· H→W 30→32（+2）· config 扩 5 字段 · prompt.imagePaths · SettingsValue+boolean |
| 新例 | 41（undo 7 / input-face 23 / paste-ghost 11）· main.ts 2907<3000 · 五文件守恒 5015 |
| 变异 | 研发 7/7 复现·16 红（逐轮红数与宣称全等）+ 自创 4 记（2 守卫红 / 2 暴露宿主缝零捕获） |
| 宿主四点 | ①代码 ✓/零测 ②代码 ✓/零测 ③代码 ✓/零测 ④装载 ✓/推送半缺口（F-1） |
| 收官面 | open issues = 恰 7 = 本批七张；七张闭环 = tracker 全清（43 总数为簿记值，公共 API 无载体如实注记） |

**收口意见：建议总调度收单（PASS）**，随单附两条回补项（F-1 五键入集一行级修复 + F-2 宿主层三用例）与两条随手项（F-3 注记行号、F-4 既有间歇红维持观察）——收官批质量与宣称相符，无需退回。
