# TASK-075 ｜ 批 M2：模型 UX + 品牌解析链八连（Issue #135/#136/#137/#138/#139/#140/#141/#142，凝聚域次批）

> 来源：人类指令模型选择与图标体验升级批 13 张之次批八张（TASK-002 台账 :243 立项行）。
> 执行：研发 Agent（fresh context，批 M2）；Issue 正文以无 token 公共 GET 复核全文（权威口径）；
> 门禁全绿亲跑；P-10 变异自证（/tmp 备份→变异→定向跑→还原，sha256 逐轮核证，判据剥注释口径——
> 变异锚均为可执行源行）。
> 前置衔接：批 M1（TASK-074，#130~#134 模型菜单核心五连）——本批全部八张为 M1 落地面之上
> 的增量（#135 乐观更新链消费 M1 selectModelItem；#139~#142 消费 #128 注册表与 #131 组头）。

## §0 协议扩容声明 + 写域与并行会话亲证

**编号防撞亲证**：`grep -rn "TASK-075" docs/ TODO-List.md CHANGELOG.md src/ webview/ test/ scripts/` =
**0 命中**（071~074 已占）——本单启用 TASK-075，文件名/标题/正文自称/引用四处一致。

**协议扩容（Issue #135 正文「新增 set_model_failed {provider, modelId}（或等效失败通道，研发
定夺留痕）」——正文即授权面，成员字段清单与偏差留痕于本节）**——新增一条 union 成员：

| 方向 | 成员 | 字段清单 |
|---|---|---|
| HostToWebview（29→**30**） | `set_model_failed` | `provider: string` / `modelId: string`（正文权威口径）/ `detail?: string`（研发定夺留痕：携宿主错误详情入 toast 文案族——可行动性保持；缺省不携带 → 纯回滚提示） |

- 约束亲证：`src/panel/messages.ts` 既有成员/既有字段零触碰（diff 亲证仅一新成员块，置于
  model_info 后）；WebviewToHost 零新成员（26 不变）；#136/#137/#138/#139~#142 零协议改动。
- 失败面裁决留痕（同 #132 TASK-074 §2 先例）：宿主 set_model 失败不再叠 guard error 卡——
  回执通道自带失败面（回滚 + toast + 宿主日志 error 留痕），双错误面去重。
- Union 计数重锚：model-rich-row.test.ts 29→30（§5 重锚清单）。

**写域亲证（P-11 并行会话探测）**：开工 `git status --short` 即见 **docs/review/ledger.md
modified + docs/review/report-2026-12-27.md untracked**——并行螺旋审查轮（第 56 轮 a 槽）产物，
**非本会话写域，全程零触碰**（本批自检以文件枚举亲证隔离）。其中 **R-79 为本批在途快照发现
（#135 双失败交错回滚缺陷）——按其处置面当批承接**：链压缩修复 + 交错用例补锚 + 定向变异红证
（§1-#135-修向 d / §3 变异第 9 轮）；R-77/R-78/R-80 为总调度域，本批不动。

## §1 逐项修向与落点（文件:行——交付时实测）

### #135 模型切换乐观更新（选中即改本地态 + 失败回滚通道）

- 修向 a「乐观更新」：`webview/main.ts:268-286`（在途乐观切换链 `optimisticModelSwitches` +
  `applyOptimisticModel` 导出——选中即本地改 `currentModel` + 底部钮就地刷新；
  `webview/main/modelMenu.ts:174-179` selectModelItem 在 post set_model 后调用）；
  `webview/main.ts:948-975`（refreshHeader 模型段收敛 `renderModelDisplay` 单源——图标/名称/
  thinking 次文本/aria-label/用量 title；权威路径与乐观/回滚路径共源，会话名不属本段）。
- 修向 b「失败回滚」：`src/panel/messages.ts:150-162`（set_model_failed 新成员，§0）；
  `src/panel/chatPanel.ts:437-448`（set_model case try/catch → logger.error +
  set_model_failed 回发，detail 携错误原文）；`webview/main.ts:288-307`
  （`applySetModelFailed`：链条目按 ref 对账摘除 → **R-79 链压缩环**（以失败态为回滚位的在途
  条目改指失败项前位——双失败交错 [选 B→覆盖选 C→B 失败→C 失败] 回滚终点恒为真实旧态）→
  仅失败项仍为当前展示态时回滚 + toast「切换模型失败」文案族）；`webview/main.ts:2552-2556`
  （handleHostMessage set_model_failed case 路由）。
- 修向 c「保持面」：#80 运行态守卫零变化（selectModelItem 原守卫在位，单测锚）；
  model_info 权威回推覆盖本地态（`webview/main.ts:952-953` 在途链整链清零 + refreshHeader 原路径）。
- 单测：`test/unit/model-switch-optimistic.test.ts`（新）——乐观改（点击同步帧 + 菜单勾选
  同步）/ 回滚（含图标段回落）/ 覆盖态保护（权威后迟到失败零回滚 + 无在途记录零动作）/
  **R-79 双失败交错链压缩** / 守卫（运行中拦截零派发）五路径；
  `test/unit/host-model-commands.test.ts`（新）#135 节——宿主失败回执（detail 回携 + 零 error 卡）
  + 成功零回执。

### #136 命令面板 cycleModel（可用模型间循环切换）

- 修向：`src/panel/chatPanel.ts:39-105`（`pickNextCycleModel` 纯函数——listModels 序
  `${provider}/${id}` 全串精确比对定位 → 取下一项（尾环绕回首；未命中 → 首项，研发定夺留痕
  §2-1；空表 null）+ `cycleModelCommand`（守卫序：运行态 #80 口径提示先停止零 RPC → 空列表
  「没有可用模型」文案族 → 定位/环绕 → setModel；成功回显 = piBridge 既有 toast + model_info
  路径零新增提示））；`src/extension.ts:147-163`（sdysyhj.cycleModel 注册——panel.reveal +
  guardCommand + deps 接线）；`package.json:94`（命令声明）+ `package.json:213-217`
  （keybindings ctrl+alt+m / mac cmd+alt+m——研发定夺留痕 §2-2）。
- 既有 QuickPick 通道零触碰（hostActions 禁改域保持——switchModel 原样）。
- 单测：host-model-commands.test.ts #136 节——纯函数四向（定位/尾环绕/未命中首项/空表 +
  全串精确比对非全串不匹配）+ 命令守卫序三路径（starting/streaming 零 RPC 零切换、空表文案族、
  命中推进 + 尾环绕）。

### #137 命令面板 openModelsJson（一键打开 pi models.json）

- 修向：`src/panel/chatPanel.ts:107-118`（`resolvePiModelsJsonPath` 纯函数——agentDir 推导：
  `$PI_CODING_AGENT_DIR` 覆盖 → `~/.pi/agent`，`models.json` 拼接；研发定夺留痕 §2-3）；
  `src/extension.ts:165-181`（sdysyhj.openModelsJson 注册——fs.existsSync 缺失 →
  showInformationMessage 引导提示（路径展示 + pi config / pi auth 指引，零报错栈）；
  在位 → showTextDocument 打开；打开失败 → 同引导面；`package.json:99` 命令声明）。
- 范围收窄口径（正文）：Providers 管理屏不在本 Issue——零触碰。
- 单测：host-model-commands.test.ts #137 节——默认 home 推导 / env 覆盖（绝对 + 相对 resolve）
  / 空白覆盖值回退默认三路径（sessionStore.defaultSessionsRoot 同族口径锚）。

### #138 新会话默认模型配置（sdysyhj.defaultModel，空 = 不干预）

- 修向：`package.json:205-211`（contributes.configuration 新键 `sdysyhj.defaultModel`，
  string 默认空 = 不干预；order 11 归位——#61 治理口径）；`src/panel/chatPanel.ts:207-212`
  （`defaultModelMissPrompted` 面板生命周期态——一次性提示不持久化，研发定夺留痕 §2-4）、
  `:658-705`（`newSessionWithDefaultModel` 两入口单源（webview new_session 消息 :379 +
  命令面板 sdysyhj.newSession 经 extension.ts:139-144 收敛同路由）——会话建立成功方应用
  （RPC 失败/#46 防重入吞并零应用）；`applyDefaultModelAfterNewSession`：非空且全串命中 →
  setModel 应用；未命中 → 静默回退 pi 默认 + toast 恰一次；空配置零动作零额外 RPC；RPC 失败
  静默回退 + warn 日志）。
- 设置屏行豁免留痕：defaultModel 走 ADVANCED_HOST_ONLY_KEYS 豁免面（host-settings.test.ts:154
  重锚）——设置屏行需 `webview/main/settingsScreen.ts` 写域，**本批写权不含该文件**（#102
  rpcSessionOpTimeoutMs 豁免同款先例）；VS Code 原生设置编辑器完整可见可编辑（contributes 面）。
- 单测：host-model-commands.test.ts #138 节——命中（setModel 应用 + 零打扰）/ 未命中（回退 +
  toast 恰一次——再建不重复）/ 空配置（listModels 零调用——零配置行为与现状完全一致）/
  新建失败（默认模型零应用）四用例。

### #139 品牌图标双注册表（provider 别名扩展 + 模型名级注册）

- 修向 a「生成面」：`test/tooling/gen-provider-icons.mjs:31-110`（PROVIDER_SLUGS 条目形态升级
  `{ slug, aliases }`——正文示例字面五族：google ← gemini/gemma/vertexai/googlecloud、
  zai ← glm/chatglm/bigmodel、xai ← grok、alibaba ← qwen（lobehub alibaba glyph 新成员）、
  github-copilot ← copilot；`synthetic: perceptron` 新成员（#140 一级链「注册表补 slug」）+
  MODEL_BRAND_WORDS 表（claude/openai/gemini/grok/qwen/glm/mimo/nemotron → provider 键，
  正文清单字面）+ 生成期断言（词规范化小写字母数字 + 目标键已注册，fail fast）；
  重跑 `npm run gen:provider-icons` → `webview/main/providerIcons.ts`（生成产物 39 providers /
  27 distinct glyphs + PROVIDER_ALIASES + MODEL_BRAND_WORDS 三表——**勿手改纪律保持**）。
- 修向 b「匹配函数」：`webview/main/providerIconView.ts:69-111`（`normalizeIconKey` 小写 + 删非
  字母数字；`providerLevelHit` 精确表 → 别名子串（表迭代序 = 生成产物序，确定可判）；
  `modelWordHit` 品牌词子串同构）。
- 单测：`test/unit/provider-icon-chain.test.ts`（新）——生成结构两表断言 + 别名命中六族 +
  模型名级命中三例 + 变体族收敛 + 兜底现状保持。

### #140 品牌图标多级解析链（聚合 provider 上游品牌透出 + 五级回退）

- 修向：`webview/main/providerIconView.ts:125-150`（`computeProviderIconResolution` 五级——
  ① synthetic 专属 glyph（注册表键字面比对，先于模型名级防品牌词误挂）→ ② 聚合特判
  `AGGREGATOR_PROVIDERS`（:34，正文唯一明示 openrouter）ref 第二段上游 provider 先试品牌 +
  `前缀: model` 冒号形态兼容（`refSeparatorIndex`:59-64 / `upstreamProviderSegment`:74-78）→
  ③ 模型名级注册表 → ④ provider 级（精确 → 别名子串）→ ⑤ 兜底）；双参签名
  `providerIconNode(provider, model?)`:189-191（ModelSummary 干净字段面——
  `webview/main/modelMenu.ts:514-521` 行首图标扩参）+ `providerIconNodeFromRef(ref)`:194-198
  （model_info 拼接 ref 串面——`webview/main.ts:963-965` refreshHeader/renderModelDisplay 消费；
  `providerFromModelRef`:66-70 分隔位扩展冒号形态）。
- 单测：provider-icon-chain.test.ts——五级各至少一条路径（synthetic 恒专属 / openrouter 上游
  透出 slash+冒号双形态 + 上游未收录回落 / 模型名级 / provider 精确+别名 / 无分隔符兜底）+
  两数据面同链同果（ref 串 vs 干净字段）。

### #141 品牌图标兜底升级与解析缓存（首字母 + provider\0model 缓存）

- 修向 a「兜底升级」：`webview/main/providerIconView.ts:114-122`（`fallbackResolution`——
  Unicode 字母/数字逐位扫描首位大写 → `.provider-icon-letter` span；空串/纯符号 → 中性芯片
  glyph 降驻该态（研发定夺留痕 §2-5：不退役））+ `webview/styles/styles.css:1150-1159`
  （.provider-icon-letter：font-size var(--sd-font-lg) 基号档 + line-height 1）。
- 修向 b「解析缓存」：`webview/main/providerIconView.ts:42-58,152-162`（`providerIconCache`
  provider\0model 键 → `ProviderIconResolution` 数据描述符（path/字母数据，**非 DOM 节点**——
  节点每次 buildProviderIconNode 新建）；上限 4096 全清重建；`providerIconCacheSize` 读取面）。
- 单测：provider-icon-chain.test.ts——兜底三态（字母/纯符号/空串 + CJK 可读字符）+ 重复解析
  零增长 + provider\0model 键区分 + 上限 4096 全清路径（测试侧字面量 P-18）。

### #142 品牌图标渲染面微对齐（data-provider-icon + 尺寸口径收敛）

- 修向 a「调试属性」：`webview/main/providerIconView.ts:168-186`（三态根节点均挂
  `data-provider-icon="${key}"`——命中 = glyph 源注册表键，兜底 = provider 字面；aria-hidden
  容器承载口径保持 #123）。
- 修向 b「尺寸口径收敛」：`webview/main/providerIconView.ts:24-27`（`PROVIDER_ICON_SIZE = 13`
  单源字面——研发定夺留痕 §2-6：13 = #128 既有品牌视口渲染尺寸沿用，三消费位（底部钮/菜单行/
  组头）自 #128/#131 落地即同为 13，本批收敛为单一常量声明而非改值；letter 兜底 CSS 侧同档
  走 --sd-font-lg token（默认基号 13px，排版哨兵禁裸 px））。
- 单测：provider-icon-chain.test.ts——三态 DOM 查询 `[data-provider-icon=…]` 定位 + 三消费位
  svg width=height=13 一致（测试侧字面量 13）。

## §2 设计偏差与口径注记（均正文内裁决面/研发定夺留痕，无越权扩样）

1. **#136 未命中语义**（正文未指定）：当前模型不在可用列表 → 取列表序首项（确定可判、与
   「循环推进」语义一致；单测锚定）。
2. **#136 快捷键**（派发任务单「命令面板入口 + 快捷键」；Issue 正文未指定键位）：ctrl+alt+m /
   mac cmd+alt+m——全仓零既有 keybindings（contributes.keybindings 原为 null），无冲突面；
   无 when 门控 = 全局可用（webview 焦点下宿主键位派发为 VS Code 平台行为，命令面板入口恒可达）。
3. **#137 路径解析选型**（正文「优先 pi 侧查询 / agentDir 推导，研发定夺留痕」）：取 agentDir
   推导——零 RPC 依赖、离线可判、与 sessionStore.defaultSessionsRoot（$PI_CODING_AGENT_DIR
   同族）及 technical-design「会话/状态仅存 $HOME/.pi/agent/」口径一致。
4. **#138 一次性提示口径**（正文「一次性提示（不重复打扰）」未指明周期）：面板生命周期内存态
   （不持久化——避免配置外新存储面；重载窗口后可再提示一次）；提示通道 = webview toast
   （两入口均 reveal 面板）；设置屏行豁免（§1-#138，写域边界非产品取舍）。
5. **#141 芯片 glyph 去留**（正文「自绘芯片降为该态或退役，研发定夺留痕」）：**不退役，降驻
   纯符号/空串态**——兜底槽位须非空承载（#128「槽位恒在零布局跳变」口径保持）。
6. **#142 尺寸口径**（正文「同一 token 或同一字面，研发定夺并留痕理由」）：svg 族同一字面 13
   单源常量（三消费位一致即验收判据）；letter 族同档走 --sd-font-lg token（CSS 侧排版哨兵
   禁裸 px——token 化为合规面，默认基号 13px 与 glyph 视口同档）。
7. **#139「alibaba ← qwen」与模型名 qwen 分轨**（正文双表字面并存）：provider 名含 qwen →
   alibaba glyph（别名表）；模型名含 qwen → Qwen glyph（模型名级表，解析链三级先于四级）——
   两表现状为正文权威字面，双轨语义留痕（聚合场景模型名先命中 Qwen glyph，provider 兜底
   面 alibaba glyph 仅在模型名无品牌词时呈现）。
8. **#140 synthetic glyph 选型**（正文「注册表补 slug」未指定 slug）：lobehub perceptron——
   抽象神经元技术记号，品牌中性（不误挂他牌；synthetic = 本地/合成 provider 语境）。
9. **#135/#138 新建会话两入口收敛**：sdysyhj.newSession 命令原直呼 bridge.newSession（错误面
   仅宿主通知）——本批收敛经 panel.newSessionWithDefaultModel（错误卡 + 宿主通知，与 webview
   入口同面；#138 两入口同语义的必要前提），行为面为错误提示通道统一，无功能语义变化。

## §3 P-10 变异自证（≥1/项；/tmp 备份→变异→定向跑→还原，sha256 逐轮核证，零仓库污染；
判据剥注释口径——变异锚均为可执行源行）

| 轮 | 变异（可执行行） | 定向跑结果（红） | 还原核证 |
|---|---|---|---|
| #135 | `applyOptimisticModel` 通道整体失效（早退 return） | model-switch-optimistic **2 红**/4（乐观改 + 交错链） | sha256 复原一致 → 复绿 |
| #136 | 尾环绕回卷失效（`% models.length` 撤除） | host-model-commands **2 红**/16（尾环绕 + 命令环绕推进） | sha256 复原一致 → 复绿 |
| #137 | agentDir 推导漂移（".pi" → "pi"） | host-model-commands **2 红**/16（默认推导 + 空白回退） | sha256 复原一致 → 复绿 |
| #138 | 默认模型全串比对反转（=== → !==） | host-model-commands **2 红**/16（命中应用 + 空配置行为） | sha256 复原一致 → 复绿 |
| #139 | 别名子串匹配降级全等（includes → ===） | provider-icon-chain **3 红**/17（别名命中六族 + 变体族） | sha256 复原一致 → 复绿 |
| #140 | 聚合特判集合清空（openrouter 出集） | provider-icon-chain **1 红**/17（② 聚合特判组——上游透出断言） | sha256 复原一致 → 复绿 |
| #141 | 缓存上限全清失效（clear 守卫恒假） | provider-icon-chain **1 红**/17（上限 4096 全清路径） | sha256 复原一致 → 复绿 |
| #142 | glyph 面 data-provider-icon 挂载行删除 | provider-icon-chain **8 红**/17（三态定位 + 尺寸组 + 链上 key 断言族） | sha256 复原一致 → 复绿 |
| R-79 | 链压缩环退役（迭代集恒空） | model-switch-optimistic **1 红**/5（双失败交错链压缩用例） | sha256 复原一致 → 复绿 |

变异红合计 **22**（#135 2 + #136 2 + #137 2 + #138 2 + #139 3 + #140 1 + #141 1 + #142 8 +
R-79 1）；/tmp 备份用后即清（rm 亲证）。每轮定向跑后全量 verify:unit 复绿亲证（79 文件
1082 例）。

## §4 门禁全绿（亲跑，交付时点）

- `npm run typecheck` → exit 0；
- `npm run build`（esbuild 双 bundle）→ exit 0（providerIconView 重写 + main.ts/modelMenu.ts
  增量随 webview bundle 打包亲证）；
- `npm run verify:unit` → **79 文件 1082 用例全绿**（基线 76/1044；新增 3 文件 38 例：
  host-model-commands 16 + model-switch-optimistic 5 + provider-icon-chain 17；重锚面见 §5）；
- `npm run verify:integration` → **8 文件 48 用例全绿**（golden 回放零扰动——本批宿主
  request_models/new_session 通道行为面零回归）。

## §5 重锚清单（结构演进的断言随迁——锚文本语义不减，判据面随新结构收紧）

| 测试文件 | 重锚内容 | 驱动 |
|---|---|---|
| model-rich-row.test.ts | union 计数 HostToWebview 29→30（§0 协议扩容引注） | #135 §0 |
| webview-split-guard.test.ts | 阈值守卫回线下（main.ts 2698→2750）+ 守恒式 4350→4406（批 M2 净增 56：main.ts +52 / modelMenu.ts +4，含 R-79 链压缩段） | #135/#140 增量 |
| visual-typography.test.ts | lg 消费 1→2（.provider-icon-letter 首字母兜底字号走基号档——#142 尺寸收敛面） | #141/#142 |
| host-settings.test.ts | ADVANCED_HOST_ONLY_KEYS += defaultModel（豁免面具名扩——设置屏行需 settingsScreen.ts 写域，#102 先例同款） | #138 |
| ui-isolation.test.ts | 命令基线 9→11（cycleModel/openModelsJson 合法新增+归因）+ 配置基线 10→11（defaultModel 合法新增+归因） | #136/#137/#138 |
| provider-brand-icons.test.ts | 兜底断言语义升级（可读字符 → 首字母 span；芯片 glyph 降驻纯符号/空串态——#141 正文口径非放宽）三用例 + 头注归因 | #141 |
| model-menu-m1.test.ts | groupLabels 剥 .model-group-icon 装饰段取显示名（未收录 provider 组头现渲染首字母兜底——组名断言语义保持）+ 组头装饰根断言随迁（unknown fixture → 兜底根；品牌 glyph 组头断言在 provider-icon-chain 组头位） | #141 |
| webview-batch-b.test.ts | 同口径 labels 剥图标装饰段 4 处 + labels2（#131 组名断言语义保持） | #141 |

## §6 遗留与移交（非本批写权面/后续批对象）

1. **#138 设置屏行**：defaultModel 进内置设置屏需 `webview/main/settingsScreen.ts`
   SETTINGS_FIELDS 行（写域外）——豁免面在位可 grep（ADVANCED_HOST_ONLY_KEYS），设置屏批次
   随批迁入。
2. **R-78（在途批快照移交）**：pi-coding-agent 1.12.0 release notes delta 剖析留痕——总调度
   域（发版窗 P-08 步骤 6.5① 承接），本批不动。
3. **R-77/R-80**：总调度台账勘误域，本批不动（§0 并行会话产物零触碰）。
4. **#137 Providers 管理屏**（OAuth / API key / 模型探测）：正文显式范围收窄——如需另立项。
5. **#140 聚合集扩容**（vercel-ai-gateway 等其余聚合形态上游透出）：正文唯一明示 openrouter，
   其余维持现状精确表命中——另立项。
6. **#135/#136 真机观感**：乐观刷新帧感/循环切换回显为 jsdom 同步帧代理判据（#D-10 口径
   jsdom 无布局引擎）；真机观感 = MANUAL 面留核验/真机通道。
7. **TODO-List 通道 A / Issue 回写（agent:done）**：总调度域（发版闭环时点同步）。

## §7 自检声明

- 写权限范围亲证：`git status --short` = package.json、src/extension.ts、src/panel/chatPanel.ts、
  src/panel/messages.ts（§0 协议声明域）、webview/main.ts、webview/main/modelMenu.ts、
  webview/main/providerIconView.ts、webview/main/providerIcons.ts（**经 test/tooling/
  gen-provider-icons.mjs 重跑生成，非手编**）、webview/styles/styles.css、
  test/tooling/gen-provider-icons.mjs、test/unit/{host-model-commands,model-switch-optimistic,
  provider-icon-chain}.test.ts（新）、test/unit/{host-settings,model-menu-m1,model-rich-row,
  provider-brand-icons,ui-isolation,visual-typography,webview-batch-b,webview-split-guard}.
  test.ts（重锚）、本任务单——全部在本批授权/声明域内；
- **越界隔离亲证**：docs/review/ledger.md + docs/review/report-2026-12-27.md（并行审查轮产物）
  零触碰；docs/requirements.md / test-cases / verification / DevelopmentGuidelines /
  hostActions / render 消息域 / sessionStore / technical-design.md 零触碰；
- 协议域核验：messages.ts 既有成员/既有字段零触碰（diff 亲证仅一新成员块）；union 计数
  HostToWebview 30 / WebviewToHost 26（§0 声明口径）；
- 无 git 写操作（无 commit/tag/branch/stash——总调度统一提交）；
- 无平台写操作（GitHub Issue 仅无 token 公共 GET 复核正文——只读）；
- 变异演练全程 /tmp 副本（零仓库污染，用后即清 rm 亲证）。
