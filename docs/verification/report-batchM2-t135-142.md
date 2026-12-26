# 批 M2（#135~#142 模型UX+品牌解析链八连）独立核验报告 —— TASK-075 / edf27c5

> 核验对象：交付提交 `edf27c5`（feat(ui): #135~#142——批 M2 模型UX+品牌解析链八连(TASK-075)）；基线 `edf27c5^` = `7dd4146`（docs commit，代码面零增量）
> 核验者：独立核验 Agent（fresh context；研发自述 TASK-075/commit 报文一律当宣称——全部命令亲跑、锚点亲读、Issue 正文以无 token 公共 GET 复核为权威口径）
> 执行环境：`/tmp/sdysyhj-verify-r27/repo`（`git clone --no-hardlinks /data/workspace/Sdysyhj` → `checkout ready-for-verify-r27` → `npm ci`）；主仓 `/data/workspace/Sdysyhj` 全程只读零写入（末态 `git status --short` 空亲证）
> 核验方式：门禁六项亲复跑 + 八 Issue 逐项独立取证（GET 复核正文完整规格后逐条对照）+ 协议 diff 面亲读 + 生成器沙箱复现（md5 比对）+ **变异自证 12 轮（研发九向全复现 + 自创 3 向；/tmp 备份→改→跑→还原，逐轮 sha256 核证）** + 对抗回归 11 文件定向复跑 + 重锚面 diff 亲读 + P-08 漂移核对（release notes 面留痕）
> 纪律：禁平台写操作（Issue 正文 + GitHub release notes = 无 token 公共只读 GET）；唯一产物 = 本报告；变异备份用后清理；核验全程预算内（~50 分钟实用）
> 结论口径：任何一项实质 FAIL 即批次 FAIL；边缘疑点列观察项不阻塞

## 结论：**PASS**

批 M2 八连（#135/#136/#137/#138/#139/#140/#141/#142）在本仓面独立证实成立。门禁六项亲复跑全绿（typecheck 0 / build 0 / unit **79 文件 1082 例** / integration **8 文件 48 例** / 裸跑 **87 文件 1130 例** / audit **0**——计数算术自洽：1082+48=1130、79+8=87；基线 76/1044 + 新增 3 文件 38 例（16+5+17）= 1082）。协议扩容恰一成员（HostToWebview 29→30 = `set_model_failed`，WebviewToHost 26 不变，既有成员/字段零触碰 diff 亲证）。#139 生成器沙箱复现 **md5 逐字节一致**（`469ea189d03a3ebb3e53e27fb0a1d8af`，39 providers / 27 distinct glyphs）。R-79 双失败交错修复当批亲证（专锚用例 + 变异红证）。变异自证 12 轮全红捕获、全 sha256 复原一致、复绿。对抗回归 11 文件 153 例全绿，重锚面 diff 逐文件亲读（断言语义随权威规格迁移，零弱化）。P-08：pi latest=1.12.0（lock 1.8.0，漂移 4 minor 维持）、audit 0、release notes 四版面已核留痕（无扩展消费面契约破坏信号）。观察项 6 条均不阻塞（详见 §7）。

---

## 1. 门禁亲复跑 —— PASS（全部亲跑，零采信）

| 门禁 | 命令 | 结果 | 独立证据 |
|---|---|---|---|
| typecheck | `npm run typecheck` | ✅ exit 0 | 零输出 |
| build | `npm run build` | ✅ exit 0 | media/main.js 750.5kb / main.css 50.5kb（63ms） |
| verify:unit | `npm run verify:unit` | ✅ **79 文件 / 1082 用例**全绿（30.07s） | 79 = 76 基线 + 3 新文件；1082 = 1044 + 38（host-model-commands 16 + model-switch-optimistic 5 + provider-icon-chain 17）亲数对齐 |
| verify:integration | `npm run verify:integration` | ✅ **8 文件 / 48 用例**全绿（5.22s） | 本批 test/integration 零改动（commit diff 不含该目录）——golden 回放零扰动 |
| 裸跑 | `npx vitest run` | ✅ **87 文件 / 1130 用例**全绿 | 79+8=87、1082+48=1130 亲数对齐 |
| npm audit | `npm audit --no-fund` | ✅ found 0 vulnerabilities, exit 0 | — |

环境：`npm ci --prefer-offline --no-audit --no-fund` 正常完成（esbuild/protobufjs 脚本提示为 allow-scripts 常态噪声，非错误）。

## 2. 协议纪律 —— PASS（diff 面亲读）

- `git diff edf27c5^..edf27c5 -- src/panel/messages.ts` = **恰一新成员块（+14 行，0 删改）**，置于 `model_info` 之后：`set_model_failed { provider: string; modelId: string; detail?: string }`。Issue #135 正文授权面 =「新增 `set_model_failed {provider, modelId}`（**或等效失败通道，研发定夺留痕**）」——`detail?` 为正文授权的研发定夺留痕扩展（TASK-075 §0 留痕在案），字段名/类型与正文权威口径一致。
- union 计数亲证（`kind: "` 正则计数）：**HostToWebview = 30**（29→30，唯一新增 = set_model_failed）；**WebviewToHost = 26**（零新成员）。
- `isHostToWebview` 泛化守卫（kind: string 判定）——新成员运行时通过（无守卫漏接面）。
- 重锚面 model-rich-row.test.ts：HostToWebview 断言 29→30、WebviewToHost 26 维持（diff 亲读，§5）。
- #136/#137/#138/#139~#142 零协议改动（各自实现面均为宿主命令/contributes/webview 派生，diff 全量核对无其他 messages.ts 触碰）。

## 3. 逐 Issue 独立取证 —— 8/8 PASS（正文 GET 复核后逐条对照）

### #135 模型切换乐观更新（选中即改本地态 + 失败回滚通道）—— PASS

| 正文验收/方案 | 独立证据 |
|---|---|
| 乐观更新：选中即本地改 currentModel + 图标段（refreshHeader 路径复用）+ thinking 次文本 + 菜单勾选同步 | `webview/main.ts` 亲读：`optimisticModelSwitches` 在途链（ref + previousModel 回滚位）+ `applyOptimisticModel`（同 ref 重选零链条目）→ 改 `currentModel` 即调 `renderModelDisplay(ref, currentThinkingLevel)`——**渲染单源**（自 refreshHeader 提取，图标/名称/thinking 次文本/aria-label/用量 title 聚合段，权威与乐观/回滚三路径共源）；菜单勾选随 `currentModelRef()` 单源。`modelMenu.ts selectModelItem` 在 `post set_model` 后调用（:176-179）。单测「乐观改」用例断言**点击同步帧**：`sent` 仅含 set_model（零 model_info 往返）+ 名称即时呈现 + `data-provider-icon` 随乐观态 |
| 失败回滚：set_model_failed 回执 → 回滚 + toast（既有文案族） | `chatPanel.ts` set_model case try/catch → `logger.error` + 回发 `{provider, modelId, detail}`（错误原文）；`webview/main.ts applySetModelFailed`：链条目按 ref 对账摘除 → **R-79 链压缩环** → 仅失败项仍为当前展示态时回滚 + toast「切换模型失败：…，已回滚」（detail 缺省 → 纯回滚提示）。宿主面单测：上抛 → 恰 1 条 set_model_failed（字段回携）+ **零 error 卡**（双错误面去重）；成功 → 零回执 |
| 保持面：#80 运行态守卫零变化；model_info 权威回推覆盖本地态 | `selectModelItem` 首 `isRunning()` 守卫原样在位（toast + 零派发 + 菜单不关——单测锚「守卫」用例零 set_model 断言）；`refreshHeader` 到达 → `optimisticModelSwitches.length = 0` 整链清零 + `renderModelDisplay`（覆盖语义）。覆盖态保护 + 无在途记录零动作两边界均有专锚用例 |
| **R-79 双失败交错修复（当批亲证）** | 缺陷（report-2026-12-27 §③）：B 在途选 C → B 失败（覆盖态跳过）→ C 失败回滚至**已失败乐观态 B** → 显示与宿主实际模型 A 错标且不可自愈。修复 = 摘除失败项时**链压缩**（`later.previousModel === ref` 的后续条目改指失败项前位）。亲证三腿：① 专锚用例（选 B→覆盖选 C→B 失败零动作→C 失败→回滚终点 = 真实旧态 A，图标同步回落）✓；② 变异红证（压缩环迭代集清空 → 该用例恰 1 红，§4 轮 9）✓；③ 交错回滚终点正确性手推核（A→B→C 双失败终点恒 A）✓ |
| 验收 1「≤ 下一帧更新」 | jsdom 同步帧代理判据（无 RPC 依赖断言）；真机帧感 = #D-10 口径（jsdom 无布局引擎）MANUAL 面——研发 §6.6 已如实留痕 |

### #136 命令面板 sdysyhj.cycleModel（可用模型间循环切换）—— PASS

| 正文验收/方案 | 独立证据 |
|---|---|
| 新命令：listModels() 序全串 `${provider}/${id}` 精确比对定位 → 下一项（尾环绕回首）→ setModel | `chatPanel.ts pickNextCycleModel` 纯函数（空表 null；未命中 → 首项，研发定夺留痕在案）+ `cycleModelCommand`（守卫序：运行态 → 空列表 → 定位/环绕 → setModel）。单测四向 + 守卫序三路径（含尾环绕推进、全串精确比对非全串不匹配） |
| 空列表 → 「没有可用模型」文案族；运行态守卫（#80 口径） | 命令守卫序单测：starting/streaming → 提示先停止 + **零 RPC（listCalls=0）零切换**；空列表 → 文案族零切换。守卫谓词 `starting \|\| streaming` 与 webview `isRunning()`（main.ts:615）**同字面同源**亲证（aborted/error 放行与 #80 菜单口径一致） |
| 注册 + 键位 | `extension.ts` sdysyhj.cycleModel（panel.reveal + guardCommand + deps 接线：listModels/getModelInfo().model/getRunState/setModel/showInformationMessage）；package.json 命令声明 + keybindings `ctrl+alt+m` / mac `cmd+alt+m`（contributes.keybindings 原为 null 零冲突；键位为派发任务单面，研发定夺留痕 §2-2） |
| 既有 QuickPick 通道保持不动 | `src/panel/hostActions.ts` **不在本 commit 变更清单**（diff 全量核对零触碰）✓ |
| 底部钮回显 = model_info 一致 | setModel 成功 → piBridge 既有 toast + refreshState → model_info 既有路径（单测锚「成功零提示」） |

### #137 命令面板 sdysyhj.openModelsJson（一键打开 pi models.json）—— PASS

| 正文验收/方案 | 独立证据 |
|---|---|
| 路径解析（正文二选一留痕：取 agentDir 推导） | `chatPanel.ts resolvePiModelsJsonPath` 纯函数：`$PI_CODING_AGENT_DIR`（trim 非空 → path.resolve）覆盖 → `~/.pi/agent` + `models.json`。与 `sessionStore.defaultSessionsRoot` 同 env 同 home 同族口径亲证（留痕 §2-3 在案） |
| 打开 / 引导提示（不报错栈） | `extension.ts` sdysyhj.openModelsJson：`fs.existsSync` 缺失 → `showInformationMessage`（路径展示 + pi config / pi auth 指引）；在位 → `showTextDocument`；打开失败 catch → 同引导面。零凭证泄露面（仅路径展示） |
| 单测三路径 | 默认 home 推导 / env 覆盖（绝对 + 相对 resolve）/ 空白覆盖值回退默认——全绿 |
| 范围收窄 | Providers 管理屏（OAuth/API key/模型探测）零触碰 ✓ |

### #138 新会话默认模型 sdysyhj.defaultModel（空 = 不干预）—— PASS

| 正文验收/方案 | 独立证据 |
|---|---|
| contributes.configuration 新键（string 默认空）+ order 归位 | package.json `sdysyhj.defaultModel`（type string / default "" / order 11——#61 治理序位衔接 fontSize 9 / monospaceFontSize 10 之后）✓ |
| 命中（全串）→ setModel；未命中 → 静默回退 + 一次性提示；空 = 不干预 | `chatPanel.ts applyDefaultModelAfterNewSession`：空 → **零动作零额外 RPC**（单测 listModelsCalls=0 断言——「零配置行为与现状完全一致」正文验收 3 亲证）；命中 → `bridge.setModel` + info 日志；未命中 → 回退 + toast 恰一次（`defaultModelMissPrompted` 面板生命周期内存态，不持久化——留痕 §2-4）；RPC 失败 → 静默回退 + warn 日志 |
| 两入口单源 | `newSessionWithDefaultModel`：webview `new_session` case + 命令面板 `sdysyhj.newSession`（extension.ts 收敛同路由）——会话建立成功方应用（RPC 失败/#46 防重入吞并零应用，单测锚「新建失败 → 默认模型零应用 + 既有 guard 错误面」） |
| 设置屏行豁免 | host-settings.test.ts `ADVANCED_HOST_ONLY_KEYS += defaultModel`（#102 rpcSessionOpTimeoutMs 豁免同款先例；VS Code 原生设置编辑器 contributes 面完整可见可编辑）——重锚 diff 亲读 ✓ |
| 单测 | 命中（零打扰）/ 未命中（toast 恰一次 + 再建不重复）/ 空配置（零 RPC）/ 新建失败（零应用）四用例全绿 |

### #139 品牌图标双注册表（provider 别名扩展 + 模型名级注册）—— PASS

| 正文验收/方案 | 独立证据 |
|---|---|
| 生成脚本 aliases[] 扩容（正文示例五族字面） | `gen-provider-icons.mjs` PROVIDER_SLUGS 条目 `{slug, aliases}`：google ← gemini/gemma/vertexai/googlecloud、zai ← glm/chatglm/bigmodel、xai ← grok、alibaba ← qwen（lobehub alibaba glyph 新成员）、github-copilot ← copilot——**逐词与 Issue 正文示例字面一致**（生成产物 PROVIDER_ALIASES 10 词条亲数） |
| 模型名级注册表（正文清单字面） | MODEL_BRAND_WORDS 8 词：claude/openai/gemini/grok/qwen/glm/mimo/nemotron → provider 键（生成产物亲数 + 生成期断言：词规范化小写字母数字 + 目标键已注册 fail-fast） |
| 匹配函数：规范化（小写 + 删非字母数字）后别名子串包含 | `providerIconView.ts normalizeIconKey`（toLowerCase + `[^a-z0-9]` 剔除）+ `providerLevelHit`（精确表 → 别名子串，表迭代序 = 生成产物序）+ `modelWordHit`（品牌词子串同构）亲读 |
| **生成器沙箱复现（md5 比对）** | /tmp 克隆内备份 → `npm run gen:provider-icons` 重跑 → 产物 md5 = `469ea189d03a3ebb3e53e27fb0a1d8af` **与交付态逐字节一致**（`git status` 零变更亲证）；输出 `39 providers / 27 distinct glyphs` 与产物结构亲数一致（PROVIDER_ICONS 39 键 / 含 alibaba + synthetic 新成员）。「勿手改纪律保持」——三表为生成面 |
| 单测：命中/未命中/变体族收敛 | provider-icon-chain：别名命中六族（my-gemini-proxy→google、VertexAI-Pro→google、chatglm-relay→zai、grok-lab→xai、qwen-relay→alibaba、copilot-gateway→github-copilot）+ 模型名级三例 + 变体族收敛（My-GROK_Lab/bigmodel.cn）+ 兜底现状保持 |

### #140 品牌图标多级解析链（聚合上游品牌透出 + 五级回退）—— PASS

| 正文验收/方案 | 独立证据 |
|---|---|
| 五级链（synthetic → 聚合特判 → 模型名级 → provider 级 → 兜底） | `computeProviderIconResolution` 亲读逐级：① `provider === "synthetic"` 注册表键字面比对（先于模型名级——防 synthetic 前缀模型品牌词误挂，单测「synthetic/claude-x 恒 synthetic」）→ ② `AGGREGATOR_PROVIDERS = {openrouter}`（正文唯一明示）ref 第二段上游先试品牌 + 冒号形态兼容（`refSeparatorIndex` / 或 : 取先）→ ③ 模型名级 → ④ provider 级（精确 → 别名子串）→ ⑤ 兜底。**单测五级各至少一条路径**（上游未收录 → 落链后级 openrouter 精确表兜住） |
| 双数据面（model_info 拼接 ref 串 + ModelSummary 干净 provider 字段） | `providerIconNodeFromRef(ref)`（底部钮 refreshHeader/renderModelDisplay 消费）+ `providerIconNode(provider, model?)` 双参（菜单行 `buildModelItem` 扩参 :521 + 组头 :395 单参跳 ②③）；单测「两数据面同链同果」（openrouter/anthropic/claude-x ref 串 vs 干净字段同 key） |
| 冒号形态兼容 | `openrouter:anthropic/claude-3.7` → anthropic（单测锚）+ `providerFromModelRef` 分隔位扩展冒号亲读 |
| 验收 2（无分隔符自定义 ref 走兜底） | `custom-alias-model` → 首字母兜底（五级链尾族）单测锚 ✓ |

### #141 品牌图标兜底升级与解析缓存（首字母 + provider\0model 缓存 4096）—— PASS

| 正文验收/方案 | 独立证据 |
|---|---|
| 兜底升级：可读字符 → 首字母大写 span（.provider-icon-letter 随主题前景）；空/纯符号 → 中性 glyph（芯片降驻该态，留痕 §2-5 不退役） | `fallbackResolution`：`\p{L}\p{N}` Unicode 逐位扫描首位大写（CJK 原样——单测「自定义中转 → 自」）→ letter span；空串/纯符号 → 自绘芯片（16 视框 stroke 族，#128 槽位恒在口径保持）。styles.css `.provider-icon-letter { font-size: var(--sd-font-lg); line-height: 1 }`（排版哨兵禁裸 px——token 面）亲读 |
| 解析缓存：provider\0model 键 Map 上限 4096 全清重建；缓存对象 = path/字母数据非 DOM 节点 | `providerIconCache` + `resolveProviderIcon`：键 `${provider}\0${model ?? ""}`（spec 字面口径）；`ProviderIconResolution` 三态数据描述符（glyph paths / letter 字母 / neutral key）——**非 DOM 节点**（`buildProviderIconNode` 每次新建）；上限 `PROVIDER_ICON_CACHE_MAX = 4096` 满即 `clear()` 全清重建；`providerIconCacheSize()` 读取面导出 |
| 单测：缓存上限 / 兜底三态 / 重复解析零增长 | 单测三面：兜底三态（字母/纯符号 viewBox 0 0 16 16 stroke/空串 + CJK）+ 重复解析零增长（size 断言）+ provider\0model 键区分（同 provider 异 model 各一槽）+ 上限 4096 全清（测试侧字面量 P-18：满额即清零重填 size=1） |

### #142 品牌图标渲染面微对齐（data-provider-icon + 尺寸口径收敛）—— PASS

| 正文验收/方案 | 独立证据 |
|---|---|
| svg 补 `data-provider-icon="${key}"`（命中 = 注册表键 / 兜底 = provider 字面）；aria-hidden 保持 #123 | `buildProviderIconNode` 三态根节点均挂（glyph/letter/neutral——letter span 与 neutral svg 同属性亲读）；容器 span aria-hidden 装饰面口径保持（modelMenu 行/组头容器在位）。单测：`[data-provider-icon=…]` DOM 查询三态可定位（glyph="anthropic" / letter="my-custom" / neutral="★★★"） |
| 尺寸口径收敛：三消费位同一字面 | `PROVIDER_ICON_SIZE = 13` 单源常量（#128 既有渲染尺寸沿用收敛为声明，留痕 §2-6）；单测断言底部钮/菜单行/组头三消费位 svg width=height=13（测试侧字面量）；letter 族 CSS 侧 `--sd-font-lg`（默认基号 13px 同档）——visual-typography 重锚 lg 1→2 与之互证 |
| 样式回归 | visual-typography / provider-brand-icons / model-menu-m1 / webview-batch-b 全绿（§5 对抗回归） |

## 4. 变异自证 —— 12 轮全红捕获，全 sha256 复原一致（PASS）

流程逐轮：sha256 取原值 → cp /tmp 备份 → python 精确替换（可执行源行，非注释）→ 定向 vitest 跑 → 记红数 → 还原 → sha256 比对复原一致 → （关键轮）复跑复绿。

| 轮 | 来源 | 变异（可执行行） | 定向跑结果（红） | sha256 复原 |
|---|---|---|---|---|
| 1 | 研发 #135 | `applyOptimisticModel` 早退 return（通道失效） | model-switch-optimistic **3 红**/5 | ✅ 一致 + 复绿 5/5 |
| 2 | 研发 #136 | 尾环绕 `% models.length` 撤除 | host-model-commands **2 红**/16 | ✅ 一致 |
| 3 | 研发 #137 | agentDir 推导漂移（".pi" → "pi"） | host-model-commands **2 红**/16 | ✅ 一致 |
| 4 | 研发 #138 | 默认模型全串比对反转（=== → !==） | host-model-commands **2 红**/16 | ✅ 一致 |
| 5 | 研发 #139 | 别名子串匹配降级全等（includes → ===） | provider-icon-chain **3 红**/17 | ✅ 一致 |
| 6 | 研发 #140 | 聚合特判集合清空（openrouter 出集） | provider-icon-chain **1 红**/17 | ✅ 一致 |
| 7 | 研发 #141 | 缓存上限全清失效（clear 守卫恒假） | provider-icon-chain **1 红**/17 | ✅ 一致 |
| 8 | 研发 #142 | glyph 面 data-provider-icon 挂载行删除 | provider-icon-chain **8 红**/17 | ✅ 一致 |
| 9 | 研发 R-79 | 链压缩环退役（迭代集恒空） | model-switch-optimistic **1 红**/5（双失败交错链压缩用例） | ✅ 一致 + 复绿 5/5 |
| 10 | **自创** | #135 覆盖态保护撤除（`if (currentModel !== ref) return` 删除——迟到失败强回滚覆盖态） | model-switch-optimistic **1 红**/5（覆盖态保护用例） | ✅ 一致 |
| 11 | **自创** | #140 解析链层级乱序（synthetic 一级降驻模型名级之后） | provider-icon-chain **1 红**/17（synthetic 恒专属用例——synthetic/claude-x 误挂 anthropic） | ✅ 一致 |
| 12 | **自创** | #141 缓存键去 model 段（provider\0model → provider） | provider-icon-chain **3 红**/17（键区分 + 缓存计数族） | ✅ 一致 |

- 红捕获 12/12；研发九向变异红计数与本核验逐轮对比：8/9 轮逐值吻合（#136 2、#137 2、#138 2、#139 3、#140 1、#141 1、#142 8、R-79 1 = 合计 22 与研发宣称一致）；**#135 轮研发宣称 2 红/4，本核验实测 3 红/5**（交付态套件 5 用例；同变异红集更大——宣称保守低估非虚报，判据面成立不受影响）。
- 终态卫生：全轮还原后 `git status --short` 空 + 全量 unit 复跑 **79/1082 复绿** + 变异备份 rm 清理亲证。

## 5. 对抗回归 —— 11 文件定向复跑全绿 + 重锚面 diff 亲读（PASS）

定向复跑（本批全部新增 + 重锚 + 相邻消费面）：`host-model-commands / model-switch-optimistic / provider-icon-chain / provider-brand-icons / model-menu-m1 / model-rich-row / host-settings / ui-isolation / visual-typography / webview-batch-b / webview-split-guard` → **11 文件 153 用例全绿**。

重锚面 diff 逐文件亲读（8 文件，断言语义随权威规格迁移、零静默弱化）：

| 测试文件 | 重锚内容（diff 亲读） | 判定 |
|---|---|---|
| model-rich-row | union 计数 29→30（HostToWebview）/ 26 维持——与 §2 亲数互证 | 合法（协议扩容引注） |
| host-settings | `ADVANCED_HOST_ONLY_KEYS += defaultModel`（豁免面具名扩） | 合法（#102 先例同款 + 归因注释） |
| ui-isolation | 命令基线 9→11（cycleModel/openModelsJson 合法新增 + 归因）+ 配置基线 10→11（defaultModel + 归因） | 合法（frozen 清单逐项含新增两命令） |
| visual-typography | lg 消费 1→2（.provider-icon-letter 字号 token 面） | 合法（#142 尺寸收敛面） |
| webview-split-guard | main.ts 2698→2750 / modelMenu 747→751 / 守恒式 4350→4406 | 合法——**wc -l 亲测四文件 2750/751/625/280、总和 4406 逐值吻合** |
| provider-brand-icons | 兜底断言升级（可读字符 → 首字母 span；芯片降驻纯符号/空串态）三用例 + 头注归因 | 合法（#141 正文口径即此语义——非放宽） |
| model-menu-m1 | groupLabels 剥 .model-group-icon 装饰段取显示名（textContent 混入兜底字母）+ 组头装饰根断言随迁 | 合法（组名断言语义保持） |
| webview-batch-b | 同口径 labels 剥装饰段 4 处 + labels2 | 合法（#131 组名断言语义保持） |

## 6. P-08 / 漂移核对 —— PASS（R-78 deferred 处置核对 + release notes 面留痕）

- `npm view @earendil-works/pi-coding-agent version` → **1.12.0**（lock 1.8.0；漂移 4 minor 维持：1.9.0 [12-09] / 1.9.1 [12-10] / 1.10.0 [12-11] / 1.11.0 [12-21] / 1.12.0 [12-25T18:49:48Z]——npm time 亲证）。
- `npm audit` → **found 0 vulnerabilities**。
- **R-78 release notes 面核对留痕**（无 token 公共 GET，四版 GitHub Releases 正文亲读）：
  - v1.9.0：models 列表 label/rank 字段（pi 侧 /model 展示与 custom provider 字段——扩展 models_list 消费面为 provider/id/name，additive 无破坏信号）；Google AI Ultra plan 登录；codemode `api()`。
  - v1.10.0：**Breaking**（codemode `reachesTools` 不再返回工具——扩展不消费 codemode 面）；GPT-6.3 Astra 新模型；pi 终端渲染性能。
  - v1.11.0：models.json `"type": "classifier"/"image"` 条目（扩展 #137 仅打开文件不解析——零解析破坏面）；`ModelRuntime.dispose()`；新模型；`@` 文件补全。
  - v1.12.0：semver ReDoS 修复（GHSA-rfgr-cjwv-66j6，pi 内部依赖面）；Radius MCP 描述文案；Google AI Ultra 登录提示文案。
  - **判读：四版 release notes 均无扩展桥消费面（RPC 事件协议/字段）的破坏性变更宣告**——1.8.0 契约（golden fixtures + pi-real-smoke 锁定）无新破坏信号；#D-06「用户侧 PATH 真 pi 契约变更静默穿透」风险随窗维持（结构性风险，非本批引入）。
- R-78 台账态：ledger.md:87 **open / 待回流**（处置 =「补 1.12.0 release notes 变更面核验留痕——delta 剖析入 M2 收官或独立批」）；TASK-075 §6.2 deferred 宣称与台账态一致（本批不动 = 总调度域）；全仓 grep 无 1.12.0 delta 剖析载体（仅移交宣称本体）——**R-78 维持 open 属实，无虚报闭环**。本报告 §6 即核验方 release notes 面留痕（正式 delta 剖析载体归属总调度 M2 收官/独立批，与台账处置面一致）。

## 7. 观察项与遗留（均不阻塞，如实记录）

1. **研发变异表 #135 轮计数偏差（宣称 2 红/4 vs 实测 3 红/5）**：交付态套件为 5 用例，同变异红集更大——研发宣称保守低估，红捕获判据不受影响（非虚报方向）。台账口径建议随勘误（P3 级）。
2. **set_model_failed 无尝试标识（理论边界）**：回执字段 = 正文权威清单 {provider, modelId}(+detail)，无 attempt 身份——病态交错（选 B→选 C→复选 B 且首个 B 失败回执极晚到达）下 findIndex 取首条目、回滚位可能取陈旧 previousModel。超出正文口径（R-79 覆盖文档化交错场景）且需人类级时序；协议最小面为正文权威口径。记观察不立案。
3. **#135 验收 1「≤下一帧」帧感判据 = jsdom 同步帧代理**（#D-10 无布局引擎口径）；真机观感 = MANUAL 面（研发 §6.6 已留痕移交）。
4. **#136 键位无 when 门控**（全局 ctrl+alt+m）：派发任务单面增量、研发定夺留痕在案（§2-2）；ui-isolation 基线更新 + 归因。用户可感知新增全局键（正文未指定键位），低风险。
5. **#138 设置屏行豁免**：defaultModel 暂不经内置设置屏（写域边界，#102 先例）；VS Code 原生设置编辑器完整可用。settingsScreen 批次随批迁入（研发 §6.1 移交在案）。
6. **CHANGELOG / Issue 回写（agent:done）零动作**：发版窗总调度域（versioning 流程 + 研发 §6.7 移交在案）——与本仓既往批次口径一致，非缺位。

## 8. 计数汇总

- 门禁：typecheck 0 / build 0 / unit **79-1082** / integration **8-48** / 裸跑 **87-1130** / audit **0**
- 协议：HostToWebview **30**（+set_model_failed 恰一成员）/ WebviewToHost **26** / messages.ts diff +14 行 0 删改
- 变异：**12 轮**（研发 9 复现 + 自创 3）**全红捕获**；红合计 研发向 22（宣称一致）+ 自创向 5；sha256 复原 12/12；复绿 79-1082
- 对抗回归：**11 文件 153 用例**全绿；重锚 8 文件 diff 亲读全合法
- 生成器复现：md5 `469ea189d03a3ebb3e27fb0a1d8af` 逐字节一致；39 providers / 27 distinct glyphs；PROVIDER_ALIASES 10 词条 / MODEL_BRAND_WORDS 8 词条
- P-08：pi latest **1.12.0**（lock 1.8.0 漂移 4 minor 维持）/ audit 0 / release notes 四版面亲读留痕 / R-78 open 属实
- 纪律：主仓零写入（status 空亲证）；平台操作 = 只读 GET（Issue 正文 ×8 + GitHub Releases ×4）；唯一产物 = 本报告；变异备份用后清理
