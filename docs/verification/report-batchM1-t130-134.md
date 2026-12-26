# 批 M1 独立核验报告（模型菜单核心五连 #130~#134 · TASK-074 · 交付 e3717fb）

- 核验角色：测试 Agent · 核验阶段（独立核验 Agent，fresh context，不采信研发自述）
- 核验对象：交付提交 **e3717fb**（`feat(ui): #130~#134——批 M1 模型菜单核心五连(TASK-074)`），基线 **e3717fb^ = ad878e3**
- 执行环境：`/tmp/sdysyhj-verify-r26/repo`（`git clone --no-hardlinks` + `git checkout ready-for-verify-r26`，HEAD 亲证 = e3717fb411cc525ee3fa7bb733080e9bbe458871；`npm ci --prefer-offline --no-audit --no-fund` exit 0）
- 权威规格：Issue #130~#134 正文 = 无 token 公共 GET（api.github.com/repos/tecaccc/Sdysyhj/issues/13x，五张全部 200 拉取成功，state 均 open——与任务单 §6.4「Issue 回写归总调度发版时点」口径一致）
- 纪律执行：主仓 `/data/workspace/Sdysyhj` 零触碰（只读 clone 源）；全部命令亲跑、全部锚点亲读；变异全程 /tmp 备份→改→跑→还原 + sha256 逐轮核证（§3）；零平台写操作（唯一 GET 为公共只读 Issue 正文）；唯一产物 = 本报告。预算 90 分钟，实用 ~30 分钟。

---

## §1 门禁亲复跑（A——全部独立执行，exit code 亲证）

| 门禁 | 命令（亲跑） | 结果 | 研发宣称对照 |
|---|---|---|---|
| typecheck | `npx tsc --noEmit` | **exit 0**（零输出） | 「tsc 0」✓ |
| build | `npm run build`（esbuild 双 bundle） | **exit 0**（60ms；media/main.js 742.6kb + dist） | ✓ |
| unit | `npm run verify:unit` | **76 文件 / 1044 用例全绿**（28.90s） | 「1044」✓（基线 74/1016 → +2 文件 +28 用例，算术闭合 = 新增 11+17） |
| integration | `npm run verify:integration` | **8 文件 / 48 用例全绿**（5.21s） | 「48」✓ |
| 裸跑（R-25 口径无参 vitest） | `npx vitest run` | **84 文件 / 1092 用例全绿**（= 76+8 文件 / 1044+48 用例，算术自洽） | ✓ |
| audit | `npm audit --omit=dev` + `npm audit` | **双口径 found 0 vulnerabilities** | 「audit 0」✓ |

门禁六项宣称（typecheck/build/unit/integration/裸跑/audit）**全部独立复现成立**。计数与任务单 §4 及 commit 报文逐值一致。

## §2 逐 Issue 独立取证（B——Issue 正文逐条对代码 + 测试锚，全部亲读）

### #130 模型列表空态自动补推 —— **成立**

- **重试梯亲读**：`src/panel/chatPanel.ts:40` `MODELS_RETRY_DELAYS_MS = [500, 1500]`（spec 定值两档）；`requestModelsWithRetry()`（首查→+500ms→+1500ms，任一非空即组帧回发，梯子耗尽如实回空——Issue 验收 2「单次打开菜单即得列表」的机制面）。
- **监视器五档梯亲读**：`chatPanel.ts:43` `MODELS_MONITOR_DELAYS_MS = [750, 1500, 3000, 5000, 8000]`（spec 五档封顶值逐字一致）；ready 挂点启动（`case "ready"` → `startModelsMonitor()`，chatPanel.ts:282）。
- **modelsNonEmptyPushed 单源**：置位收敛在 `postModelsList()`（组帧单源，request_models/监视器共源）；`pollModelsMonitor` 首查该标志即 return（防重复推送）；`startModelsMonitor` 以 `modelsMonitorTimer !== null` 守卫 ready 重发防双启。
- **dispose 回收**：`dispose()` 内 `clearTimeout(modelsMonitorTimer)` + 置 null（chatPanel.ts:869-874 亲读）。
- **宿主面三处（chatPanel.ts 授权面）**：Issue 正文现状段亲点名 `src/panel/chatPanel.ts:318-336`——宿主面即 Issue 授权落点；三处接线（request_models 重试 / ready 监视器 / set_model_pin case）+ dispose + `readPinnedModelsConfig` 单源提取全部亲读；hostActions/extension.ts 零触碰（commit name-status 亲证）。
- **单测**：`test/unit/host-models-backfill.test.ts`（新，11 例）——499/500 与 1499/1500 双沿时序、全空如实回空、750 首档即推即停、恒空恰五轮、防重复推送（request_models 已推非空→监视器零 RPC）、ready 重发单梯；fake timers + 每用例全新面板实例（生命周期态隔离判据亲读）。覆盖 Issue 验收 3 全部三点。
- **集成面适配**：`test/helpers/fake-pi-cli.js` 增 `get_available_models` 外带只读应答（置于 replayCommand 头部、不推进录制游标）；权威锚点亲证：`node_modules/@earendil-works/pi-coding-agent/docs/rpc-commands.md:252-270` 确有「get_available_models（List all configured models）」条目——mock 随真实契约演进，非杜撰命令。48 集成用例全绿亲跑。
- 注记：验收 1（真机 pi auth 后自动可用）为运行态观感，研发已列 MANUAL 移交（任务单 §6.1）——fake-timers 时序 + 集成链路为代理判据，如实记录非缺陷。

### #131 模型菜单按 provider 分组 —— **成立**

- `groupModelEntries()`（modelMenu.ts:125-136 亲读）：Map 插入序——同 provider 聚拢、组间首次出现序、组内 pi 返回序（与任务单 §1 及 Issue 方案 1 逐条一致）。
- 组头 = `providerIconNode(provider)` 品牌图标（#128 落位消费）+ provider 显示名，复用 `.model-group-label` 既有类（`buildModelGroupLabel`，modelMenu.ts:397-411）；置顶组头纯文本（无图标）。
- 键盘跨组：`syncModelMenuEntries()` 可选集序 = 展示序（置顶段行 → 分组段行；组头不入 CommandMenuState——names 仅收集行节点）；Enter 选中与 click 同源 `selectModelItem`（单源，#80 守卫内聚）。
- **「全部模型」平铺头退役亲证**：基线 `webview/main.ts:2638` `allLabel.textContent = "全部模型"` → e3717fb 全仓 grep「全部模型」**零命中**（provider 组头替代）。
- 单测：model-menu-m1 #131 节 3 例（归组稳定性 + 组头 SVG 存在、置顶前置去重 + 置顶头无图标、跨组 ↑/↓ 序 = 视觉序 + 组头永不高亮 + Enter 选中模型行）——验收 1/2/3 全锚。

### #132 模型置顶管理迁入菜单 —— **成立**

- **协议两成员**：见 §2 协议纪律小节（亲数 + diff 亲读）。
- **applyModelPin（宿主）**：`chatPanel.ts:525-561` 亲读——参数校验（空 provider/modelId 或非 boolean → ok:false 零写入）→ 读 `readPinnedModelsConfig()` → pin 追加置优先级序末位（重复幂等）/unpin 摘除 → **`vscode.ConfigurationTarget.Global` 写入** → 回执 `model_pin_result {requestId 回携, ok, pinnedModels 全量}` → `pushWebviewConfig()` 既有广播（零新建存储）；catch 写入失败 → ok:false。
- **FIFO 串行队列**：`modelPinQueue` + `modelPinInFlight` 单在途 + `pumpModelPinQueue()` 兑付后续派（「仅一在途：宿主读改写零并发竞态」）；`requestId = crypto.randomUUID()`（spec 原文口径）。
- **30s 超时/失败逆操作回滚**：`MODEL_PIN_TIMEOUT_MS = 30_000`；超时按失败处理（toast「超时已回滚」+ 续派队列）；`rollbackModelPin` = 逆操作应用（pin→摘除 / unpin→复插 prevIndex 原位——非快照覆盖，并发安全）。
- **行内 pin 钮**：`buildModelItem` 行尾 `span[role=button]`（不嵌套交互元素、tabIndex -1 不抢键盘链）+ `aria-pressed` + `.is-pinned` + 点击止传播与行选中分路；运行态随行 aria-disabled（`applyModelMenuLockState` 扩展 + `togglePinModel` 入口守卫——#80 口径）。
- **不可用置顶警示行**：`computeModelMenuSections` 置顶段——引用不在 modelsCache 且命中过滤 → `buildModelWarnRow`（`svgIcon(WARNING_ICON_D)` 单源警示三角，#96 零 emoji 亲证：textContent 承载「ref · 当前不可用」，零 emoji 字面）+ 警示行同受搜索过滤。
- 单测：model-menu-m1 #132 节 5 例（乐观重排 + UUID 派发 / 失败回滚 + toast / 30s 超时回滚 / 队列串行双 pin单在途 / 运行态锁）+ host-models-backfill #132-④ 4 例（Global 写入亲证 + 回执字段 + config 广播 + 非法载荷零写入）——验收 1/2/3 全锚。
- CSS：`.model-item-pin`/`.is-pinned`/`[aria-disabled]` + `.model-item-warn` 族在位（styles.css 亲 grep，2461-2505）。

### #133 模型菜单搜索升级 —— **成立**

- **glob 正则**：`compileModelSearchRegex`（modelMenu.ts:239-251 亲读）——`*` → `.*`、其余字符 `[.*+?^${}()|[\]\\]` 全转义（**转义字符不炸**）、`^…$` 全串锚、`i` 大小写不敏感；**缓存 Map 64 上限全清**（`MODEL_SEARCH_REGEX_CACHE_MAX = 64`）。
- **匹配域**：通配 = provider/id（label）与 name；**非通配路径零变化亲证**：`matchModels` 的 `!wildcard` 分支与基线 `filterModels`（git show e3717fb^:webview/main.ts 亲读）逐条件一致（label includes / name includes / #78 inputs 模态域 + vision/图片 同义词）——vision 域不动 ✓。
- **命中分片高亮（零 innerHTML）**：命中携带 label 半开区间（非通配 = `substringRanges` 全部非重叠出现；通配 = 整串单区间）；`buildModelItem` name 段 = `createTextNode` + `span.model-item-name-hl`（textContent 赋值）分段拼接——**高亮路径零 innerHTML 亲证**；#95 title 兜底保持（`name.title = label` 在分片前挂载，title 面不受高亮影响）。
- 注记（非缺陷，如实记录）：pin 钮图标（modelMenu.ts:590）与 vision chip（:573，**基线在位**）各有一处 innerHTML——内容为**静态常量 SVG 字符串**（#73 家族范式，非用户数据注入面）；「零 innerHTML」宣称按 Issue 正文口径仅指命中高亮分片路径（该路径成立），静态图标 SVG 沿既有家族范式。
- 单测：#133 节 5 例（qwen*/*8b/gpt*mini 全串锚 / 元字符 .()+ 转义字面匹配 / 分片高亮 + title 兜底 + 零 innerHTML 面 / 非通配零变化 + 模态域保持 + 通配域不含模态 / 缓存 64 上限源码锚）——验收 1/2/3 全锚。

### #134 键盘协议补全 —— **成立**

- **moveFirst/moveLast**：`webview/render/commandMenu.ts:59-72` 亲读——纯追加两公开方法（未打开/无项时无操作）；`git diff e3717fb^..e3717fb -- webview/render/commandMenu.ts` 全 diff 亲读 = **仅此两方法块 + 注释**，cmd/file 既有消费面零触碰（全仓 grep moveFirst/moveLast 仅 modelMenu.ts 接线 + commandMenu.ts 定义）。
- **Home/End 接线**：模型菜单搜索框 keydown（与 ↑/↓ 同源 preventDefault + 止传播 + `navigateModelMenuHighlight`）。
- **渐进渲染**：首帧 `MODEL_MENU_FIRST_BATCH = 40`（spec「如 40」）同步建；余量 `requestAnimationFrame` 分批 `drainModelMenuRender`（自适应步长 40→10/160 按帧预算 8ms 调节，#39 帧预算口径）；**越界先扩展再高亮**（`extendModelMenuRenderToLabel` 同步扩展至目标行）；关闭/重渲染 `cancelModelMenuProgressiveRender` 天折在途 rAF + 计数重置（过滤重置渐进计数——spec 口径）。
- 键盘高亮就地翻转（data-model-ref 锚 + scrollIntoView nearest），搜索框节点保持 = 焦点保持口径不变（#97 回归全绿）。
- 单测：#134 节 4 例（Home/End 直达首末 + preventDefault + 焦点保持 / 520 夹具首帧 ≤40 + rAF 分批到达 + 关闭天折 / End 越界零帧同步扩展至 520 / 过滤重置首帧重归批量内）——验收 1/2/3 全锚。

### 协议纪律（messages.ts diff 面亲读）

- `git diff e3717fb^..e3717fb -- src/panel/messages.ts` 全 diff 亲读：**恰两个新增 union 成员块**——HostToWebview 域 `model_pin_result`（models_list 后）+ WebviewToHost 域 `set_model_pin`（set_model 后），字段清单与 Issue #132 正文逐字段一致（requestId/ok/pinnedModels? 与 requestId/provider/modelId/pinned）；**既有成员/既有字段零触碰**（diff 无任何删除/修改行，纯追加）。
- **union 成员数独立亲数**（python 解析两版本 union 块）：HostToWebview **28 → 29**、WebviewToHost **25 → 26**——与任务单 §0 裁决声明及 commit 报文逐值一致。
- 裁决留痕：两成员注释均载「协议扩容经总调度裁决 2026-12-26」+ TASK-074 §0 裁决表 + 备选 B（复用 update_setting）否决理由在案——协议扩容纪律（正文权威 + 总调度裁决留痕）成立。

## §3 变异自证亲做（C——7 轮全部红捕获；/tmp 备份→变异→定向跑→还原，逐轮 sha256 核证）

预变异指纹（sha256 亲录）：chatPanel.ts = `6523ad98…e6c`、modelMenu.ts = `b2ab84c6…554`；备份存 /tmp/sdysyhj-verify-r26/mutbak（用后即清 rm 亲证）。

| 轮 | 变异（可执行行，亲改） | 定向跑结果（红捕获） | 还原核证 |
|---|---|---|---|
| MU1（#130 研发向复现） | `MODELS_RETRY_DELAYS_MS = [500,1500]` → `[]`（重试梯清空） | host-models-backfill **2 红**/11（与研发宣称 2 红逐值一致） | sha256 复原一致 |
| MU2（#131 研发向复现，加强变体） | `grouped.get(provider)` → `grouped.get(provider+id)`（归组桶键破坏——每模型自成组） | model-menu-m1 **12 红**/17（研发宣称 3 红；本变体破坏面更广仍全红捕获，≥ 宣称） | sha256 复原一致 |
| MU3（#132 研发向复现） | `rollbackModelPin` pin 摘除 `filter((r)=>r!==op.ref)` → `filter(()=>true)`（恒等副本） | model-menu-m1 **2 红**/17（与研发宣称 2 红逐值一致） | sha256 复原一致 |
| MU4（#133 研发向复现） | `compileModelSearchRegex` 段转义 `.replace(...)` 撤除 → 裸段 | model-menu-m1 **1 红**/17（与研发宣称 1 红逐值一致——元字符转义用例独捕） | sha256 复原一致 |
| MU5（#134 研发向复现） | `MODEL_MENU_FIRST_BATCH = 40` → `9999`（首帧退化全量） | model-menu-m1 **3 红**/17（与研发宣称 3 红逐值一致） | sha256 复原一致 |
| MU6（**自创**） | `applyModelPin` 写入作用域 `ConfigurationTarget.Global` → `Workspace`（验收 1「Global 作用域」判据面） | host-models-backfill **2 红**/11（Global 落盘断言 + 回执链） | sha256 复原一致 |
| MU7（**自创**） | `computeModelMenuSections` 警示行守卫 `!cacheRefs.has(ref)&&…` 前置 `false &&`（不可用置顶静默化——验收 2 判据面） | webview-batch-b **2 红**/15（重锚后警示行用例） | sha256 复原一致 |

- 变异红合计：**24 红**（研发五向复现 20 红 + 自创两向 4 红）；**7/7 全部红捕获，零漏网**。
- 变异还原后终态：`git status --short` = 0 行、HEAD = e3717fb、全量 unit 复跑 **76/1044 全绿**（§1 终验）——零仓库污染亲证；mutbak 目录 rm 亲清。

## §4 对抗回归 + 重锚面亲读（D）

- **定向复跑 8 文件全绿（亲跑）**：model-menu-m1 / host-models-backfill / model-menu-guard / model-menu-keyboard / model-rich-row / visual-spacing / visual-typography / webview-batch-b = **8 文件 / 115 用例全绿**（3.58s）。
- **重锚面 diff 亲读**（`git diff e3717fb^..e3717fb -- test/…` 逐文件）：
  - model-rich-row：分组标签 `["置顶","全部模型"]` → `["置顶","anthropic","openai"]`（#131 组头替代平铺头）；**union 计数 28/25 → 29/26 断言**（与本核验 §2 亲数互证）。
  - model-menu-guard / model-menu-keyboard：源码锚扫描面 `webview/main.ts` → `webview/main/modelMenu.ts`（锚文本零变化——守卫文本亲读逐字比对；main.ts 回拼由 split-guard ③ 承接）。
  - webview-batch-b：「未命中静默忽略」→「不可用引用警示行呈现 + 去重」（语义收紧非放宽——警示行文本断言「不存在/provider · 当前不可用」亲读）；无 pin 平铺 → provider 归组断言。
  - visual-spacing：xs 76→79 / sm 35→37 / radius-sm 33→34（消费算术 117/38，逐项 +3/+2/+1 归因注释在案）；visual-typography：xs 16→17（警示行字号档）。
  - webview-split-guard：**守恒式扩四文件**（main 2698 + settingsScreen + sessionsMenu + modelMenu 747 = 4350）+ 域单驻锚四条（`new CommandMenuState()` / `renderModelMenu` / `togglePinModel` / `applyModelPinResult` 驻 modelMenu.ts，且 main/settings **不得含**——回拼/复制即红）+ main.ts 阈值守卫回线下（亲测 wc -l：main.ts 2698、modelMenu.ts 747，与守卫常量逐值一致）。
  - 重锚 9 文件计数亲证：2 新增（host-models-backfill/model-menu-m1）+ 7 重锚 = 9 ✓。
- 【M1 拆分】面：webview/main.ts 域纯搬运亲读（diff 删除段与新文件逐段对应：closeModelMenu/filterModels/applyModelMenuLockState/renderModelMenu/buildItem 等原样迁移 + 五导出接线 + main.ts 三新 export showToast/compactTokenCount/currentModelRef 单向写权）；R-65 阈值 3000 治理成立（3387 → 2698）。

## §5 P-08 / 上游监视（E）

- **npm view 亲跑**：`@earendil-works/pi-coding-agent` registry latest = **1.12.0**（time 亲查：发布 **2026-12-25T18:49:48Z**——第 55 轮台账在案值为 1.11.0（12-21），**本窗新增上游事件 1.11.0 → 1.12.0**，发布时点先于交付 commit 约 16.7h）；lockfile 锁定 = **1.8.0**（package-lock + node_modules 亲读，直依赖 1.8.0）。
- **audit 0**：`npm audit` / `npm audit --omit=dev` 双口径 found 0 亲跑。
- 判读：P-08 义务为**发版时点**条款（发版前对端版本域核对 + minor/major 跳变须核 release notes + 真实 pi 冒烟）；本 commit **非发版**（package.json/lock 零触碰，commit name-status 亲证），故**非违规**；但漂移已累计 4 个 minor（1.8.0 → 1.12.0），0.1.43 若立项须履行 ①对端 1.8.0→1.12.0 delta 剖析（事件协议/字段变更面）②registry 最新真实冒烟——**移交总调度**（台账既有「上游监视续跑」入口在案）。

## §6 总结论

**核验结论：PASS（通过）。** 批 M1 模型菜单核心五连（#130/#131/#132/#133/#134）在交付 e3717fb 上**全部独立复核成立**：

1. **门禁六项亲复跑全绿**：tsc 0 / build exit 0 / unit **76-1044** / integration **8-48** / 裸跑 **84-1092**（算术自洽）/ audit 双口径 **0**——与研发宣称逐值一致，零夸大。
2. **五个 Issue 逐条对正文成立**：重试梯 500/1500 + 监视器五档 750→8000 + 单源防重推 + dispose 回收（#130）；同 provider 聚拢 + 品牌组头 + 键盘跨组只落模型行 + 平铺头退役（#131）；协议两成员 + Global 写入 + FIFO 串行 + 30s 超时/逆操作回滚 + 行内 pin 钮 + 警示行零 emoji（#132）；glob 正则转义不炸 + 64 缓存 + 分片高亮（高亮路径零 innerHTML）+ 非通配零变化（#133）；moveFirst/moveLast 纯追加 + Home/End + 首帧 40 + rAF 自适应 + 越界先扩展（#134）。
3. **协议纪律成立**：messages.ts diff 恰两新成员、union 29/26 独立亲数、既有成员/字段零触碰、总调度裁决留痕在案。
4. **变异自证 7/7 红捕获**（研发五向全复现——四向红数逐值一致、一向加强变体 12 红；自创两向均红）——测试判据真实锚定实现，非摆设。
5. **对抗回归 8 文件 115 用例全绿 + 重锚面语义收紧**（守恒式守卫 + 域单驻锚 + union 计数互证）。
6. **P-08 非违规**（非发版窗）；上游新事件 pi 1.12.0 已登记移交。

**风险与移交（非阻塞）**：
- R-a（P3·观察）：pin 钮/警示图标静态 SVG innerHTML 两处为静态常量（#73 家族范式非注入面），与「零 innerHTML」宣称的字面口径差异已在 §2#133 注记——高亮路径本身零 innerHTML 成立，无需处置，留口径注记。
- R-b（移交）：#130 真机观感验收（终端 pi auth 后 ~18.25s 窗内自动可用）与 #134 长列表滚动跟随手感 = MANUAL 面（jsdom 无布局引擎），任务单 §6.1/§6.2 已如实移交。
- R-c（移交）：上游 pi 1.8.0 → 1.12.0（4 minor 漂移，本窗新事件 1.12.0 于 12-25 18:49Z 发布）——0.1.43 发版窗 P-08 义务触发提醒。
- R-d（流程注记）：#130~#134 平台 state 均 open（与任务单 §6.4「agent:done 回写归总调度发版时点」一致，非缺陷）。
- R-e（观察·低频面）：request_models 快速重开叠加重试梯无取消语义（任务单 §6.3 已登记低频面，行为 = 既有「每开必拉」口径，非本批回归）。

**关键计数**：门禁 76-1044 / 8-48 / 84-1092 / tsc 0 / audit 0；协议 29/26（+2 恰）；新增测试 28（11+17）；变异 7 轮 24 红（研发向 5 复现 + 自创 2）；对抗回归 8 文件 115 绿；重锚 9 文件；Issue 5/5 成立；结论 **PASS**。

**核验产物**：本报告（/tmp/sdysyhj-verify-r26/report-batchM1.md）+ 五张 Issue 正文 JSON 快照（issue-13x.json，公共 GET 只读）。主仓零写入、平台零写入、/tmp 变异副本用后即清（rm 亲证）、交付树全程 clean（git status 0 行 × 终验）。
