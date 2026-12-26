# TASK-074 ｜ 批 M1：模型菜单核心五连（Issue #130/#131/#132/#133/#134，凝聚域首批）

> 来源：人类指令模型选择与图标体验升级批（2026-12-25 建号，一 Issue 一需求×13 之首批五张）。
> 执行：研发 Agent（fresh context，批 M1）；Issue 正文以无 token 公共 GET 复核全文（权威口径）；
> 门禁全绿亲跑；P-10 变异自证（/tmp 备份→变异→定向跑→还原，判据剥注释口径）。
> 立项留痕：TASK-002-issue-patrol.md 巡检台账「roadmap 消化启动：批 M1 立项」行（commit ad878e3）。

## §0 协议扩容声明 + 写域裁决留痕（总调度裁决 2026-12-26 13:0x，三项全批）

**编号防撞亲证**：`grep -rn "TASK-074" docs/ TODO-List.md CHANGELOG.md src/ webview/ test/` = **0 命中**
（071~073 已占）——本单启用 TASK-074，文件名/标题/正文自称/引用四处一致。

**协议扩容（Issue #132 正文权威口径；裁决面 = 总调度回复即留痕）**——新增两条 union 成员：

| 方向 | 成员 | 字段清单 |
|---|---|---|
| WebviewToHost（25→**26**） | `set_model_pin` | `requestId: string`（crypto.randomUUID 对账键）/ `provider: string` / `modelId: string` / `pinned: boolean` |
| HostToWebview（28→**29**） | `model_pin_result` | `requestId: string`（回携对账）/ `ok: boolean` / `pinnedModels?: string[]`（更新后全量权威数组；ok=false 缺省不携带） |

- 约束亲证：`src/panel/messages.ts` 既有成员/既有字段零触碰（config 成员零加字段）；#130/#131/#133/#134 零协议改动。
- 备选 B（零新成员复用 update_setting）**否决**（裁决原文：偏离正文——无 requestId 往返 = 失败回滚无关联键）。
- 派发注记口径勘误：派发纪律「零新 union 成员先例口径」与 #132 正文「新增两条」冲突，按派发自身「正文为权威」条款从正文（本节即声明留痕）。

**写域扩容裁决（两项，派发清单外、Issue 正文落点内）**：
1. `src/panel/chatPanel.ts` 纳入（#130 宿主重试/监视器 + #132 宿主 case；最小面 = request_models case 重试 + ready 监视器 + set_model_pin case 三处 + dispose 定时器回收 + readPinnedModelsConfig 单源提取；hostActions/extension.ts 零触碰）；
2. `webview/render/commandMenu.ts` 纳入（#134 moveFirst/moveLast 两公开方法纯追加，cmd/file/model 三消费面既有行为零变化）。

**【M1 拆分】模型菜单域模块化**（R-65 阈值守卫承接）：main.ts 域增量后达 3387 行越 3000 阈值——
按 #113 settingsScreen/sessionsMenu 先例将模型菜单域（原域纯搬运 + 本批增量全套）拆出
`webview/main/modelMenu.ts`（747 行）；main.ts 2698 行回线下。接线面 = 五导出
（applyModelsList / applyModelPinResult / applyPinnedModelsConfig / applyModelMenuRunState /
handleModelMenuDismiss）+ main.ts 三新 export（showToast/compactTokenCount/currentModelRef）
+ 域内自持 DOM 锚与监听自接线。

## §1 逐项修向与落点（文件:行——交付时实测）

### #130 模型列表空态自动补推（宿主面，webview 零改动——models_list 消费链已在位）

- 修向 a「请求内退避重试」：`src/panel/chatPanel.ts:57-62`（`MODELS_RETRY_DELAYS_MS = [500, 1500]` 两档梯）+
  `requestModelsWithRetry()`（chatPanel.ts:525-534——首查空 → +500ms 二查 → +1500ms 三查；任一非空即组帧回发，
  梯子耗尽仍空如实回空不杜撰）；`case "request_models"` 改调单源（chatPanel.ts:326-334）。
- 修向 b「启动监视器」：`MODELS_MONITOR_DELAYS_MS`（750/1500/3000/5000/8000 五档一次性收尾）+
  `startModelsMonitor/scheduleModelsMonitorPoll/pollModelsMonitor`（chatPanel.ts:536-561）——ready 挂点启动
  （chatPanel.ts:258-260）；观察到非空即补发 models_list 并停；`modelsNonEmptyPushed` 单源置位
  （request_models/监视器共源，防重复推送）；ready 重发防双启（在途 timer 守卫）；dispose 定时器回收
  （chatPanel.ts:838-842）。RPC 失败经 `fetchModelsSafe` 收敛为空 + warn 日志（不炸消息循环）。
- 单测：`test/unit/host-models-backfill.test.ts`（新）——重试梯双沿时序（499/500、1499/1500）、
  全空如实回空、监视器 750 首档即推即停、恒空恰五轮收尾、防重复推送（request_models 已推非空 → 监视器
  零 RPC）、ready 重发单梯。fake timers；**每用例全新面板实例**（防重推标志为面板生命周期态——跨用例
  残留即污染，实例隔离为确定性前提）。
- 集成面适配：golden 回放 mock `test/helpers/fake-pi-cli.js` 增 `get_available_models` 外带只读命令
  （回放模式不推进录制游标；权威锚点 = pi 随附 docs/rpc-commands.md L252-270「get_available_models」；
  录制基线早于本特性——监视器 ready 后无条件补推轮询属合法只读流量）。

### #131 模型菜单按 provider 分组（webview/main/modelMenu.ts）

- 修向：`groupModelEntries()`（modelMenu.ts:165-176——**同 provider 聚拢归组**（散布痛点即归组目的），
  组间首次出现序、组内 pi 返回序，Map 插入序稳定）；组头 = `providerIconNode` 品牌图标（#128 落位）+
  provider 显示名，`.model-group-label` 既有类复用（`buildModelGroupLabel`，modelMenu.ts:727-740）；
  置顶组头纯文本；组头为装饰节点不入 CommandMenuState 可选集。
- 键盘跨组：`syncModelMenuEntries()`（modelMenu.ts:143-163）可选集序 = 展示序（置顶段行 → 分组段行
  ——跨组导航与视觉序一致；`setCommands([])` 过渡步保持 #97 高亮重置首项口径）。
- 渲染计划消费同源（`renderModelMenu` 分组段，modelMenu.ts:670-676）。
- 「全部模型」平铺头退役（provider 组头替代——重锚面见 §5）。

### #132 模型置顶管理迁入菜单（协议两成员 + 宿主 case + webview 队列）

- 协议：`src/panel/messages.ts` 两新成员（§0 字段清单；set_model_pin 于 WebviewToHost 域
  set_model 后、model_pin_result 于 HostToWebview 域 models_list 后）。
- 宿主：`case "set_model_pin"` → `applyModelPin()`（chatPanel.ts:347-351, 564-601——校验（空 provider/modelId
  或非 boolean → ok:false 零写入）→ `readPinnedModelsConfig()` 读 → 追加序置优先级序末位（重复幂等）/
  摘除 → Global 作用域 `update` → 回执（requestId 回携 + ok + 全量 pinnedModels）→ `pushWebviewConfig()`
  既有广播。失败回发 ok:false（不经 guard error 卡——回执通道自带失败面，双错误面去重，裁决注记本节）。
  `pushWebviewConfig` 读取收敛 `readPinnedModelsConfig` 单源（行为零变化）。
- webview：行内 pin 钮（`buildModelItem` 行尾，modelMenu.ts:917-932——`span[role=button]` 载体不嵌套交互
  元素、tabIndex -1 不抢 #97/#134 键盘链、aria-pressed + `.is-pinned`、点击止传播与行选中分路）；
  `togglePinModel`（乐观更新 + 入队，modelMenu.ts:981-1003）；`pumpModelPinQueue`（**FIFO 串行派发**
  ——宿主读改写零并发竞态 + 30s 超时，modelMenu.ts:1005-1028）；`rollbackModelPin`（**逆操作应用**
  ——pin→摘除 / unpin→复插原位，并发安全非快照覆盖，modelMenu.ts:1030-1037）；
  `applyModelPinResult`（requestId 对账 + 权威收敛/回滚 + 队列续派，modelMenu.ts:694-721）。
- 不可用置顶警示行：`computeModelMenuSections` 置顶段交织（modelMenu.ts:117-133——引用不在当前
  modelsCache → 警示行，同受搜索过滤）+ `buildModelWarnRow`（modelMenu.ts:742-758——`svgIcon(WARNING_ICON_D)`
  单源警示三角（#96 零 emoji）+「ref · 当前不可用」，role=option + aria-disabled 非交互行）。
- 运行态锁：pin 钮随行 aria-disabled（`applyModelMenuLockState` 扩展，modelMenu.ts:497-510；
  派发守卫在 togglePinModel——#80 口径可看不可选）。
- CSS：`.model-item-pin`/`.is-pinned`/aria-disabled 态 + `.model-item-warn` 族（styles.css:2446-2492）。

### #133 模型菜单搜索升级（`*` 通配 + 命中片段高亮）

- 通配：`matchModels()`（modelMenu.ts:252-296——过滤词含 `*` 构造 glob 正则：`*`→`.*`、其余字符
  正则转义（**转义字符不炸**）、`^…$` 全串锚、大小写不敏感；匹配域 = provider/id 与 name（spec 明示；
  #78 vision 模态域不动）；非通配路径**行为零变化**（label/name/inputs 域原样））；
  `compileModelSearchRegex`（模式串缓存 Map，64 上限**全清**，modelMenu.ts:313-323）。
- 高亮：命中携带 label 区间（非通配 = 全部非重叠出现 `substringRanges`；通配 = 整串单区间——^…$ 锚定
  语义），行 name 段分片渲染 `.model-item-name-hl`（textContent 分段拼接**零 innerHTML**——DOMPurify/CSP
  口径保持；#95 title 兜底不动，modelMenu.ts:845-858）。
- 警示引用同过滤：`refMatchesModelFilter`（modelMenu.ts:325-334）。
- CSS：`.model-item-name-hl`（styles.css:2437-2441）。

### #134 键盘协议补全（Home/End + 渐进渲染）

- Home/End：`CommandMenuState.moveFirst/moveLast`（webview/render/commandMenu.ts:70-81——纯追加两公开
  方法）+ 模型菜单搜索框 keydown 接线（modelMenu.ts:640-652，与 ↑/↓ 同源 preventDefault/止传播）。
- **键盘导航就地高亮翻转**（整树重建退役）：`refreshModelMenuHighlight`（data-model-ref 锚行匹配 +
  高亮行视口就近跟随，modelMenu.ts:790-800）+ `navigateModelMenuHighlight`（modelMenu.ts:802-807）——
  渐进面下导航不重置首帧计数、搜索框节点保持即**焦点保持口径不变**（优于原重建后重聚焦路径）。
- 渐进渲染：首帧 `MODEL_MENU_FIRST_BATCH = 40`（spec「如 40」）+ rAF 分批 `drainModelMenuRender`
  （自适应步长按帧预算 8ms 调节：超预算减半至 10、预算内步进增长至 160，modelMenu.ts:769-787）；
  键盘越界 `extendModelMenuRenderToLabel` **先扩展到目标行再高亮**（modelMenu.ts:798-806）；
  关闭/重渲染 `cancelModelMenuProgressiveRender` 天折在途分批（渐进计数重置，modelMenu.ts:789-796）。
- 单测：`test/unit/model-menu-m1.test.ts`（新）#134 节——520 夹具首帧 ≤40（测试侧字面量 P-18）、
  rAF 分批到达、End 越界同步扩展至 520、过滤重置渐进计数。

## §2 设计偏差与口径注记（均正文内裁决面，无越权扩样）

1. **导航就地翻转替代整树重建**（#134 渐进渲染的必要前提——每键重建即重置渐进计数）：可观察行为
   等价性保持（高亮类翻转、焦点不脱链）；#97 回归全绿亲证。原「重建后重聚焦」路径退役。
2. **pin 钮 span[role=button] 载体**：行本体为 `<button role=option>`——HTML 禁交互元素嵌套，
   行内控制面取 `span[role=button] + tabIndex -1`（不抢键盘链；pin 为指针路径——正文未定义键盘
   pin 通道，行键盘协议零让位）。
3. **pin 追加序 = 优先级序末位**（重复 pin 幂等、unpin 复插原位回滚）：正文未指定新 pin 位置，
   取序确定可判（单测锚定）。
4. **通配命中区间 = 整 label 单区间**（^…$ 全串锚语义）；name 域通配命中行呈现零 label 高亮段
   （区间仅随 label 命中携带）——正文「命中片段」按匹配区间字面口径。
5. **不可用警示行同受搜索过滤**（命中方呈现）：正文未明示过滤交互，取与行一致的过滤正交口径。
6. **fake-pi-cli 外带命令**（§1 #130 集成面适配）：golden 录制基线早于特性，回放一致性断言对其余
   命令不变——mock 随合法契约消费演进的 §4.3 义务面（锚点 rpc-commands.md L252）。
7. **监视器无条件启动**（正文口径）：auth 已配的常态下首档 750ms 观察到非空即推即停——恰一轮 RPC；
   恒空才耗尽五档（~18.25s 窗封顶）。

## §3 P-10 变异自证（≥1/项；/tmp 备份→变异→定向跑→还原，sha256 逐轮核证，零仓库污染；判据剥注释口径——变异锚均为可执行源行）

| 轮 | 变异（可执行行） | 定向跑结果（红） | 还原核证 |
|---|---|---|---|
| #130 | `MODELS_RETRY_DELAYS_MS = [500, 1500]` → `[]`（重试梯清空） | host-models-backfill **2 红**/11（双沿时序锚 + 全空如实回空两用例——梯清空后一查即发） | sha256 复原一致 → 11/11 复绿 |
| #131 | `groupModelEntries` 归组桶失效（`grouped.get(...)` 恒 undefined → 同 provider 不聚拢） | model-menu-m1 **3 红**/17（归组稳定性 + 置顶前置序 + 跨组键盘序） | sha256 复原一致 → 17/17 复绿 |
| #132 | `rollbackModelPin` pin 摘除失效（filter 行 → 恒等副本） | model-menu-m1 **2 红**/17（失败回滚 + 30s 超时回滚两用例） | sha256 复原一致 → 17/17 复绿 |
| #133 | `compileModelSearchRegex` 转义失效（segment 转义 replace 撤除） | model-menu-m1 **1 红**/17（正则元字符转义用例——`re+pro` 未转义按量词释 zero-match） | sha256 复原一致 → 17/17 复绿 |
| #134 | `MODEL_MENU_FIRST_BATCH = 40` → `9999`（渐进首帧退化全量） | model-menu-m1 **3 红**/17（520 首帧 ≤40 + 关闭重开 + 越界扩展三用例） | sha256 复原一致 → 17/17 复绿 |

变异红合计 **11**（#130 2 + #131 3 + #132 2 + #133 1 + #134 3）；/tmp 备份用后即清（rm 亲证）。

## §4 门禁全绿（亲跑，交付时点）

- `npm run typecheck` → exit 0；
- `npm run build`（esbuild 双 bundle）→ exit 0（modelMenu.ts 随 webview bundle 打包亲证）；
- `npm run verify:unit` → **76 文件 1044 用例全绿**（基线 74/1016；新增 2 文件 28 例：
  host-models-backfill 11 + model-menu-m1 17；重锚面见 §5）；
- `npm run verify:integration` → **8 文件 48 用例全绿**（golden 时序交织经 §1#130 集成面适配回绿）。

## §5 重锚清单（结构演进的断言随迁——锚文本语义不减，判据面随新结构收紧）

| 测试文件 | 重锚内容 | 驱动 |
|---|---|---|
| model-rich-row.test.ts | 分组标签 `["置顶","全部模型"]` → `["置顶","anthropic","openai"]`；union 计数 28/25 → 29/26（§0 裁决引注） | #131 组头替代平铺头 + #132 §0 协议扩容 |
| webview-batch-b.test.ts | B-⑨ 四用例（置顶分组结构 + 无 pin 平铺 + 未命中静默忽略→警示行 + 过滤正交）；「未命中静默忽略」改「不可用引用警示行呈现」（语义升级非放宽——#132 验收 2 正文口径） | #131/#132 |
| webview-split-guard.test.ts | 阈值守卫回线下（2698）+ 守恒式扩四文件（+modelMenu.ts 747；总量 4350 = 3897 + 453 批 M1 净增）+ ③ 域单驻扩模型菜单域锚 + 接线在位断言 | 【M1 拆分】（§0） |
| model-menu-keyboard/guard.test.ts | 源码锚扫描面随迁 `webview/main/modelMenu.ts`（锚文本零变化；main.ts 回拼由 split-guard ③ 承接） | 【M1 拆分】 |
| visual-spacing.test.ts | xs 76→79 / sm 35→37 / radius-sm 33→34（+3/+2/+1 消费归因注记；对读总量 112→117 / 37→38） | M1 新 CSS token 消费 |
| visual-typography.test.ts | xs 16→17（.model-item-warn 字号档 +1 归因） | M1 新 CSS |
| webview-batch-b/messages-toolcards 等 CSS 扫描面 | 该域 issue 号裸号书写（避三位 hex 误伤——#89 先例口径）+ 零 emoji/零裸色/零裸档值保持 | M1 styles.css 注释与档值合规 |

## §6 遗留与移交（非本批写权面）

1. **#130 真机观感验收**（终端 pi auth 后监视窗内底部模型钮自动可用）：fake-timers 时序单测 +
   集成链路回绿为代理判据；真机窗口（~18.25s 封顶）观感 = MANUAL 面留核验/真机通道。
2. **#134 滚动跟随观感**：高亮行 scrollIntoView(block:nearest) 已接（jsdom 无布局引擎不可见——
   #D-10 口径）；真机长列表视口跟随手感留真机面。
3. **宿主侧 request_models 并发重入**（快速重开菜单叠加重试梯）：低频面未加取消语义（每开必拉既有
   口径不变）；如需取消链路另立项。
4. **TODO-List 通道 A / Issue 回写（agent:done）**：总调度域（发版闭环时点同步）。

## §7 自检声明

- 写权限范围亲证：`git status --short` = src/panel/messages.ts、src/panel/chatPanel.ts（§0 裁决扩域）、
  webview/main.ts、webview/main/modelMenu.ts（新）、webview/render/commandMenu.ts（§0 裁决扩域）、
  webview/styles/styles.css、test/unit/host-models-backfill.test.ts（新）、test/unit/model-menu-m1.test.ts（新）、
  test/unit/{model-rich-row,webview-batch-b,webview-split-guard,model-menu-keyboard,model-menu-guard,
  visual-spacing,visual-typography}.test.ts（重锚）、test/helpers/fake-pi-cli.js（§1#130 契约适配）、
  本任务单——全部在本批授权/裁决域内；**docs/requirements.md / test-cases / verification /
  DevelopmentGuidelines / hostActions / extension.ts 零触碰**；
- 协议域核验：messages.ts 既有成员/字段零触碰（diff 亲证仅两新成员块）；union 计数 HostToWebview 29 /
  WebviewToHost 26（§0 声明口径）；
- 无 git 写操作（无 commit/tag/branch/stash——总调度统一提交）；
- 无平台写操作（GitHub Issue 仅无 token 公共 GET 复核正文——只读）；
- 变异演练全程 /tmp 副本（零仓库污染，用后即清）。
