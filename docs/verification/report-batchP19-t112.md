# 独立核验报告 ｜ 0f56e30（#222 末段扫描修复，TASK-112）｜ 批 P19 r58（fresh context）

> **核验角色**：独立核验 Agent（fresh context——与研发/总调度零共享上下文）。**核验对象**：交付提交 `0f56e30`「fix(ui): #222——批 P19 中转路由前缀品牌词遮蔽修复·末段扫描(TASK-112)」（tag `ready-for-verify-r58`，annotated 双证亲证——主仓 + 克隆 `git cat-file tag` 同指 `object 0f56e301d320384aeaf3c782a23d881a046e7ef2`，type=commit，tagger 总调度 Agent 1798869142 +0800，tag message「交付验收 批 P19 末段扫描修复(TASK-112——#222)四门禁亲复跑绿(1817/50+1/tsc 0);红先用户真实形态 4 红;变异三向 12 红点;兼容矩阵 11/11;既有族 45/45 零改锚零回退;+12/−2 最小手术」）；基线 = `2dcd88e`（0f56e30^，`git log` 亲证父提交，单提交区间 `git rev-list --count 2dcd88e..0f56e30` = 1）。**规格权威** = Issue #222 正文（匿名 REST 亲取 `curl -s --http1.1 "https://api.github.com/repos/tecaccc/Sdysyhj/issues/222"` HTTP 成功、全读——现象[中转通道 GLM 显示 magpie 图标]/根因[③级全串扫描 × P15 词表派生 magpie(6) 长词压制 glm(3)——P15 放大的 #139 全串扫描设计缺陷]/修法[③级改取末段 + 兼容矩阵 11/11 预验证 + 末段无品牌词照落④级]/验收四条）；任务单 `docs/tasks/TASK-112-batchP19-lastseg.md` 仅作待核验声明清单（不采信）。
> **执行环境**：`/tmp/sdysyhj-verify-r58/repo`（`git clone --no-hardlinks` 主仓 → `git checkout ready-for-verify-r58`，HEAD=0f56e30 亲证；`git rev-parse ready-for-verify-r58^{commit}` 同指）+ `npm ci --prefer-offline --no-audit --no-fund` rc=0（**首跑成功零重试**；allow-scripts warn 非错）。全部测试/变异/基线时光复现在克隆内执行（基线 = `git worktree` 独立目录 + node_modules 软链，源码零混态，用毕已移除——`git worktree list` 单工作树收敛亲证）；主仓 `/data/workspace/Sdysyhj` 全程只读（唯一产物 = 本报告；git 零写、零 stage、零 stash，`git status --short` 前置态与写入前双查均空）；未读 `.env`；禁 CPU 压力 worker；禁 MCP；变异 = /tmp 备份 + sha256 前后核证 → python 精准变异 → 定向跑红 → `cp` 还原 → sha256 双核证（含 tag blob 交叉核证）。

---

## 总结论：**PASS（无保留放行）**

**判据**：Issue #222 验收四条逐项代码事实 + 测试断言亲读亲跑成立（①**用户真实形态两向修复**——`magpie + remote-magpie/ai-token/glm-5.3 → zai`、`…/kimi-k2.7 → kimi`（干净字段面 + ref 串面双面，glyph 态 + PROVIDER_ICONS.zai d 序列保真断言亲读亲跑绿；基线时光复现同形态 **magpie 遮蔽 4 红**——根因确定性复现）；②**全标准形态结果不变**——16 形态干净字段 + 11 形态 ref 串核验矩阵 tag 态/基线态**双检出亲跑对表：14/14 非用户形态逐一同果**（含官方直连三形态/单段 id/openrouter 三段/cloudflare 网关/anthropic 双段/冒号族/尾分隔形态/全段空形态）；③**末段无品牌词 → ④级 provider 语义保持**——`g4.6 → magpie` 双态同果 + 组头单参面 magpie；④**缓存/消费面零变化 + 既有族零回退**——缓存键 `provider\0model` 单源 :181 diff 零行、两数据面同链同果断言基线红→tag 绿[断言活性亲证]、三簿 45/45 **双态双绿** + diff 零测试文件改动[零改锚核]）；五门禁净态亲跑全绿（tsc 0 / build ✅ / unit **130 文件 1817 例**[基线 129/1805 + 12 算术双证] / integration **9 文件 50 通过 + 1 skip 单跑一次即绿零 flake** / audit 0）；写域对账 = **3 文件 = 1 M + 2 A** 与任务单 §0 逐字一致、providerIconView.ts **+12/−2（numstat 亲证）全落 modelWordHit 函数与注释**——refSeparatorIndex/providerFromModelRef/级别顺序/缓存面 diff 零行亲证；**红先基线时光复现逐字命中**（基线 2dcd88e worktree + 新簿拷入零桩直跑 **4 红 | 8 绿**，红例清单 = 4 magpie 遮蔽例亲录 §F，与任务单 §2 自述逐字一致）；**变异自证四向**（研发三向红数逐字复现——①回退全串 4 红/②末段取首段 5 红/③词表错位 3 红 = **12 红点合计逐字吻合** + 自创 MUT-④「非空过滤摘除」：交付面 57/57 全绿[**盲区实证**] + 核验仪器簿 2 红[实现语义真实/判别力真实]——如实登记为观察项①）；还原 sha256 双核证（providerIconView.ts `2cce4065…7de84` 与任务单 §3 自述 sha **交叉一致** + tag blob 一致）+ 终局复绿 + 克隆净态空；tag 双证 + 门禁表一致（任务单 §4 自测数字与亲跑逐字一致）+ FR 面零修订涉入 + 编号防撞顺延核。**本核验未发现实现缺陷**；观察项 7 项如实登记（见尾注），均不影响结论。

## §A 门禁净态（全部亲跑，克隆 0f56e30 tag 检出态）

| 门禁 | 命令 | 亲跑结果 | 研发自述（任务单 §4） | 一致性 |
|---|---|---|---|---|
| typecheck | `npm run typecheck` | ✅ 零输出 0 错（rc=0，1.4s） | tsc 0 | ✅ |
| build | `npm run build`（esbuild.mjs） | ✅ rc=0（⚡ 142ms）；media/main.js = **2,112,715 B**（r57 tag 态 2,112,542 B → **+173 B** = providerIconView.ts +12 行自然增量；gitignore 产物不入提交，重跑 build 后 `git status --short` 零 M 态——字节守恒） | build ✅ | ✅ |
| unit | `npm run verify:unit` | ✅ **130 文件 / 1817 例全绿**（64.70s） | 130 文件 1817 例（基线 129/1805 + 新簿 12） | ✅（算术双证：基线 2dcd88e = daf5fc1[r57 已验 129/1805] + df8df07/2dcd88e[release/docs——`git diff daf5fc1..2dcd88e --name-status` = CHANGELOG/TASK-002 台账/r57 报告/package.json+lock **5 文件零测试零源码卷入**亲证] → 129+1 新簿文件 = 130 ✓、1805+12 = 1817 ✓） |
| integration | `npm run verify:integration` | ✅ **9 文件 / 50 通过 + 1 skip（51）单跑一次即绿**（6.33s）——**已知预存 flake（ui-golden-dom「外部修改横幅」签名——TASK-109/110/111 台账在案）本核验零出现**（四判据预登记未触发，如实记） | 9 文件 50+1 skip（flake 四判据预登记） | ✅（数字逐字一致） |
| audit | `npm audit --omit=dev` | ✅ found 0 vulnerabilities（rc=0） | 任务单 §4 未列（r55/r56/r57 同口径补跑先例） | ✅（补跑绿） |

## §B diff 写域对账（`git diff 2dcd88e..0f56e30 --stat`：3 文件，226+/2−）

实际改动（name-status 亲数）：**A×2** = `docs/tasks/TASK-112-batchP19-lastseg.md`（+114 任务单）/ `test/unit/provider-icon-lastseg-batchP19.test.ts`（+100——新簿 12 例）；**M×1** = `webview/main/providerIconView.ts`（**+12/−2，numstat 亲证 12 2**）。**与任务单 §0「1 改 + 2 新建 = 3 文件」逐字一致**。**+12/−2 全落位亲证**：该文件 diff 唯一 hunk = `:113-132`（modelWordHit doc 注释 8 行扩写 + 函数体 3 行增量 + 行内注释 1 行——`git diff` 全文亲读），**其余零触碰**：refSeparatorIndex :75-82 / providerFromModelRef :87 / upstreamProviderSegment :94 / computeProviderIconResolution 五级链序 :152-176 / resolveProviderIcon 缓存面 :180-189 / buildProviderIconNode / providerIconNode :234 / providerIconNodeFromRef :241 **diff 零行**。**越域零容忍亲证（全空 diff）**：`git diff 2dcd88e..0f56e30 -- src/ webview/main.ts webview/styles/ webview/render/` = **0 行**；package.json 零卷入（name-status 亲证）；单提交区间（`git rev-list --count` = 1）亲证；零 git stash / 零平台写 / 零 MCP（核验全程兑现）。

## §C 修向本体亲证（file:line，`webview/main/providerIconView.ts`）

- **① 末段取法**：`:124` `function modelWordHit(model)` → `:126` `const segments = model.split(/[/:]/).filter((segment) => segment.length > 0);`（**/ 与 : 双分隔 + 末非空段过滤**）→ `:127` `const lastSegment = segments.length > 0 ? segments[segments.length - 1] : model;`（**取末非空段；全段空（如 `///`）回退整串**）→ `:128` `const normalized = normalizeIconKey(lastSegment);` → `:130` `longestWordHit(normalized, MODEL_BRAND_WORDS)`。
- **② 分段先于 normalizeIconKey——时序论证亲读成立**：`:58-60` `normalizeIconKey` = `raw.toLowerCase().replace(/[^a-z0-9]/g, "")`——**`/` 与 `:` 均为规范化删除字符，规范化后不可再分** → split 必须在前（:126 先于 :128，实现内注释锚 :125「末段提取先于规范化」与代码序一致——论证兑现）。
- **③ 分隔符族一致性**：split 字符类 `/` `:` 与 refSeparatorIndex :75-82（slash/colon 双探 + Math.min 首分隔位）**同分隔符族**——冒号形态（`前缀: model`）与斜杠形态在末段提取面同族（任务单 §1 定夺留痕兑现）。
- **④ 词表实证面**：生成产物 `webview/main/providerIcons.ts`——MODEL_BRAND_WORDS :2441 内 `"glm": "zai"` :2572、`"magpie": "magpie"` :2640（P15 词表派生扩容面——magpie slug 自入词表实证）；PROVIDER_ALIASES :2081（glm :2213 / magpie :2281）。根因复核：基线态全串扫描 `remotemagpieaitokenglm53` → magpie(6) 最长匹配压制 glm(3)（longestWordHit :44-52 逐词取最长亲读）→ 遮蔽；kimi 同向（magpie(6) > kimi(4)）。**Issue 根因锚与代码逐行对账一致**。
- **⑤ 用户真实形态复跑（亲跑）**：核验矩阵直跑 `magpie ⊘ remote-magpie/ai-token/glm-5.3` → **glyph zai**、`magpie ⊘ remote-magpie/ai-token/kimi-k2.7` → **glyph kimi**（干净字段面 = ModelSummary 派生链）；ref 串面 `magpie/remote-magpie/ai-token/glm-5.3` → zai（新簿③断言含 PROVIDER_ICONS.zai d 序列保真亲读 :39-44 亲跑绿）。（注：用户真实 provider 名 `magpie` 为隐私中性词，直接引用形态。）

## §D 兼容矩阵全形态复跑（核验矩阵 16 形态干净字段 + 11 形态 ref 串——tag 态与基线态**双检出同矩阵对表**）

| # | 形态（provider ⊘ model / ref） | tag 态 0f56e30 | 基线态 2dcd88e | 对表 |
|---|---|---|---|---|
| 1 | magpie ⊘ remote-magpie/ai-token/glm-5.3（用户真实·glm） | **glyph zai** | **glyph magpie（遮蔽）** | ✅ 修复面（红→绿） |
| 2 | magpie ⊘ remote-magpie/ai-token/kimi-k2.7（用户真实·kimi） | **glyph kimi** | **glyph magpie（遮蔽）** | ✅ 修复面（红→绿） |
| 3 | zai ⊘ glm-5.3（官方直连） | glyph zai | glyph zai | ✅ 同果 |
| 4 | zhipu ⊘ glm-5.3 | glyph zai | glyph zai | ✅ 同果 |
| 5 | bigmodel ⊘ glm-5.3 | glyph zai | glyph zai | ✅ 同果 |
| 6 | custom-relay ⊘ glm-5.3（单段 id） | glyph zai | glyph zai | ✅ 同果 |
| 7 | relay-x ⊘ kimi-k2.7（单段 id·kimi） | glyph kimi | glyph kimi | ✅ 同果 |
| 8 | openrouter ⊘ moonshotai/kimi-k2.7（三段·②级聚合） | glyph moonshotai | glyph moonshotai | ✅ 同果（③级不涉） |
| 9 | cf-gw ⊘ zai-org/glm-5.3（cloudflare 网关）+ ref `@cf/zai-org/glm-5.3` | glyph zai | glyph zai | ✅ 同果 |
| 10 | my-relay ⊘ anthropic/claude-sonnet-4-5（双段） | glyph anthropic | glyph anthropic | ✅ 同果 |
| 11 | magpie ⊘ remote-magpie/ai-token/g4.6（末段无品牌词） | glyph magpie | glyph magpie | ✅ 可观测同果（④级语义保持——路径级差异见尾注③） |
| 12 | magpie ⊘ ai-token:glm-5.3（冒号分隔族） | glyph zai | glyph zai | ✅ 同果 |
| 13 | relay ⊘ glm-4.6/（**尾分隔形态——非空过滤语义**）+ ref `relay/glm-4.6/` | glyph zai | glyph zai | ✅ 同果（双态绿 = 与基线行为对表闭合；非空过滤摘除则红——§G MUT-④） |
| 14 | magpie ⊘ ///（**全段空形态——回退整串**） | glyph magpie | glyph magpie | ✅ 同果（④级收口同旧全串扫描语义） |
| 15 | magpie 单参（组头消费面 model 缺省） | glyph magpie | glyph magpie | ✅ 同果 |
| 16 | ref `glm-5.3`（无分隔——④级别名面） | zai | zai | ✅ 同果 |

**ref 串面 11 形态**（magpie/…glm-5.3 → zai；magpie/…kimi-k2.7 → kimi[基线 magpie]；zai|zhipu|bigmodel/glm-5.3 → zai；glm-5.3 → zai；openrouter/moonshotai/kimi-k2.7 → moonshotai；@cf/zai-org/glm-5.3 → zai；relay/glm-4.6/ → zai；ai-token:glm-5.3 → zai；magpie → magpie）+ 干净字段 `relay ⊘ glm-4.6/` → zai——**双态对表除用户两形态（修复本体）外全量同果**。**≥11 形态亲跑义务满足（16 干净字段 + 11 ref = 27 锚，超覆盖）**；Issue 正文 11/11 兼容矩阵口径逐一对账成立（§2 红先 4 例 = 用户形态 3 + 两数据面复锚 1——见 §F）。

## §E 既有族回归（provider-icon 三簿——双态双跑 + 零改锚核）

- **双态双绿亲跑**：brand-icons / icon-chain / icon-registry 三簿——tag 态 **45/45 绿**（+ 新簿 12 = 57/57 联跑绿）+ **基线 2dcd88e worktree 态 45/45 绿**（同矩阵对表法）——**零回退亲证**。
- **零改锚声明核**：`git diff 2dcd88e..0f56e30 --name-status` = 3 文件（M 仅 providerIconView.ts；**三簿测试文件零 M 零 A**）→ diff 事实面改锚零声明成立。
- **夹具交集论证复核（不采信自述——亲读核实）**：任务单 §0 自述「三簿夹具全为单段 model 或②级聚合路径——③级末段化后行为面零交集」**表述失准**：链簿实有 ③级双段 model 夹具（`provider-icon-chain.test.ts:151` `custom-lab/claude-x`、`:153` `relay/gemini-2.5-pro`——扫描对象自全串改末段，③级行为面**有交集**；`:181` synthetic/claude-x 为①级、`:218` openrouter/anthropic/claude-x 为②级——结构性不涉）。**但结论不受影响**：双段夹具末段扫描结果与全串扫描结果**等值**（`customlabclaudex`/`claudex` 均 claude 最长命中 → anthropic；`relaygemini25pro`/`gemini25pro` 均 gemini → google），双态 45/45 双绿亲跑闭合——「零回退/零改锚」结论成立，仅任务单论证表述失准（尾注②登记）。

## §F 红先基线时光复现（基线 2dcd88e worktree + 新簿拷入零桩直跑）

- **单簿 `provider-icon-lastseg-batchP19.test.ts`**：**4 红 | 8 绿（12 例）**——与任务单 §2 自述「4 红 / 8 绿」**逐字一致**。红例清单（亲录，全部 magpie 遮蔽形态 = Issue 根因单测面确定性复现，基线矩阵直跑用户两形态 = glyph magpie 旁证）：①①节 glm 干净字段面（expected zai received **magpie**）/ ②①节 kimi 干净字段面（expected kimi received **magpie**）/ ③①节 glm 底部钮 ref 串面（expected zai received **magpie**）/ ④③节两数据面 kimi ref 复锚（expected kimi received **magpie**）。8 绿（回归锚）= ②节全标准形态 6 例 + ③节 g4.6/组头 2 例（修前恰合——断言锚定现行为）。
- **红例清单与研发任务单 §2 红例构成逐字一致**（①节 3 例 + ③节两数据面 1 例）；基线 worktree 用毕移除（`git worktree list` 单工作树收敛亲证）。

## §G 变异自证（P-10——克隆内：/tmp 备份 + sha256 双核证 → python 精准变异 → 定向跑红 → cp 还原 → 复核）

备份锚：`sha256sum webview/main/providerIconView.ts` = `2cce40651627050fbbdc4d49c50464b9d6b6320360734cd431d40e9f18d7de84`（与任务单 §3 自述「2cce4065…7de84」**前缀+尾缀交叉一致**；/tmp 副本同值；`git show 0f56e30:webview/main/providerIconView.ts | sha256sum` 同值——tag blob 交叉核证）。

| # | 变异形态 | 定向跑结果 | 复现研发自述 |
|---|---|---|---|
| MUT-① | **末段化回退全串**（`const lastSegment = model;`——#222 缺陷本体复现） | **4 红 / 8 绿**——红 = §F 同 4 例（magpie 遮蔽全复现） | ✅ 逐字吻合（自述「4 红 / 8 绿」同红例构成） |
| MUT-② | **末段取首段**（`segments[0]`——末段语义反转） | **5 红 / 7 绿**——红 = 用户真实形态 3 例[首段 = 路由前缀 → magpie 遮蔽] + ②冒号分隔族 1 例[首段 ai-token 无词落④级 magpie] + ③两数据面 1 例；单段/品牌前缀双段形态绿——末段取法判别边界互斥自证 | ✅ 逐字吻合（自述「5 红——①3 例 + ②冒号族 1 + ③1」） |
| MUT-③ | **品牌词表扫描错位**（`longestWordHit(normalized, PROVIDER_ALIASES)`——③级改扫别名表） | **3 红 / 26 绿**（双簿联跑：新簿②anthropic 双段 1 红[claude 词在 ALIASES 映射 claude slug 键 ≠ MODEL_BRAND_WORDS 特判目标 anthropic] + 既有链簿「模型名级命中」「#142 DOM 定位」2 例连带红——表错位跨簿击杀） | ✅ 逐字吻合（自述「3 红 / 26 绿——双簿」） |
| MUT-④（**自创**） | **非空过滤摘除**（`model.split(/[/:]/)` 摘除 `.filter(段非空)`——尾分隔形态破坏） | **交付面全绿：新簿 12/12 + 三簿 45/45 = 57/57**（**交付测试面盲区实证**——尾分隔/全段空形态无任何交付锚，grep 三簿+新簿零命中亲证）；**核验仪器簿 2 红**（自建临时簿锚任务单 §1 定夺语义：`magpie ⊘ …/glm-5.3/` expected zai **received magpie**[末空段吞真末段→③级 null→④级回落] + ref `relay/glm-4.6/` expected zai received relay 面）——**实现语义真实在位 + 判别力真实存在，唯交付面锚缺失**（尾注①登记） | 自创向（任务书建议「尾分隔形态破坏——非空过滤摘除」采纳；「应红」判定 = 仪器簿红 + 交付面零红——盲区如实披露非丢弃） |

**还原核证**：每向变异后 `cp` /tmp 备份还原 + `sha256sum` 双核证恒等 `2cce4065…7de84`（MUT-①②③④ 各还原核证同值）；终局 tag blob 交叉核证同值；终局定向复跑新簿 **12/12 绿**；克隆 `git status --short` = 空；变异全程零 git stash（python 精准编辑 + cp 还原）。**变异红数合计：① 4 + ② 5 + ③ 3 = 12 红点**——与任务单 §3 自述逐字一致；MUT-④ 为核验增量向（交付面 0 红 + 仪器簿 2 红——盲区发现，非红数复现项）。

## §H 完备性

- **FR 追溯**：交付面零 `docs/requirements.md` 卷入（diff name-status 亲证——3 文件均非需求域）；#222 = provider 品牌图标解析链 bug 修复（FR-MOD-01 底部模型选择器展示面的实现细节链——#128/#139~#142 建链、#214/#215 词表扩容），修复语义（③级末段扫描 + ④级保持 + 兼容矩阵）不涉任何 FR 验收标准文本增改——需求基线版本历史（末条 v0.13，2026-12-29）零涉入，与 r57 bug 修复批先例同口径。
- **门禁表一致**：任务单 §4 自测数字（typecheck 0 / build / unit 130 文件 1817 例 / integration 9 文件 50+1 skip / 变异红数合计 12）与 §A/§G 亲跑**逐字一致**；audit 未入自述（r55~r57 补跑先例，本核验补跑绿——尾注④）。
- **tag 双证**：主仓 + 克隆 `git cat-file tag ready-for-verify-r58` 同指 `object 0f56e301d320384aeaf3c782a23d881a046e7ef2`（type=commit，annotated，tagger 总调度 Agent 1798869142 +0800，tag message 含「四门禁亲复跑绿(1817/50+1/tsc 0);红先用户真实形态 4 红;变异三向 12 红点;兼容矩阵 11/11;既有族 45/45;+12/−2 最小手术」——**tag 自述数字与核验亲跑全量一致**）；克隆 HEAD = 0f56e30 亲证；`git rev-parse ready-for-verify-r58^{commit}` 同指。
- **缓存键 `provider\0model` 两数据面**：`:181` `const cacheKey = \`${provider}\0${model ?? ""}\``（缓存键单源，diff 零行）——干净字段面 `providerIconNode(provider, id)` :234 与 model_info ref 串面 `providerIconNodeFromRef` :241-243（refSeparatorIndex 首段分离 → 同 (provider, model) 对 → 同键同链）——新簿③节「两数据面同链同果」例**基线态红**（received magpie——断言活性亲证，非空转）+ **tag 态绿**（kimi 同果 + d 序列逐 path 全等断言亲读 :91-99 亲跑）。
- **编号防撞**：`ls docs/tasks/ | sort -V` 末位 = TASK-111-batchP18-segmentfix → TASK-112 = 顺延下一号（无跳号无撞号）。

---

## 尾注（发现/偏差/待定性——如实全列）

**发现汇总**：**无实现缺陷发现**（Issue #222 验收四条逐项成立 + 变异四向[三向研发红数逐字复现 12 红点 + 一自创非空过滤摘除向] + 红先基线时光复现逐字 4 红/8 绿 + 16+11 形态双态对表矩阵 + 三簿双态双绿零改锚 + 分段先于规范化时序/分隔符族/词表/缓存键全 file:line 亲证）。

**观察项/偏差（非缺陷，如实登记）**：
1. **尾分隔形态（非空过滤语义）交付面无测试锚——MUT-④ 盲区实证**：任务单 §1 定夺留痕「split(/[/:]/) 取末非空段（非空过滤兼容尾分隔形态 `relay/glm-4.6/`）」——**实现语义亲证成立**（核验矩阵双态绿 + 自建仪器簿 4/4 绿 + 摘除过滤后仪器簿 2 红——判别力真实存在），但摘除非空过滤后**交付面 57/57 例全绿**（新簿 12 + 三簿 45；grep 三簿+新簿尾分隔/全段空形态夹具零命中亲证）——交付测试面无锚覆盖该定夺语义。Issue #222 验收四条不含尾分隔形态（非验收缺陷）；建议后续批次补锚（单例即可：`relay/glm-4.6/` → zai）。
2. **任务单 §0 夹具交集论证表述失准**：自述「三簿夹具全为单段 model 或②级聚合路径——③级末段化后行为面零交集」——链簿实有 ③级双段 model 夹具（:151 `custom-lab/claude-x`、:153 `relay/gemini-2.5-pro`），扫描对象面**有交集**；但末段/全串结果等值（anthropic/google 同果）+ 双态 45/45 双绿亲跑——「零回退/零改锚」**结论成立**，仅论证口径失准（自述不采信、以亲跑为准）。
3. **g4.6 形态解析路径级变化（可观测结果不变）**：基线 = ③级全串扫描 magpie 命中 → tag = ③级末段 g46 无词 null → ④级 magpie 精确命中——可观测 glyph key 同为 magpie（④级语义保持口径成立）；任务单 §1 已如实预披露该路径差异（「可观测结果同为 magpie glyph」），Issue 验收③语义保持成立。
4. **audit 未入任务单 §4 自述**：本核验补跑 `npm audit --omit=dev` = found 0 vulnerabilities（rc=0）——登记性注记（r55/r56/r57 同口径补跑先例）。
5. **integration flake 未现**：已知预存 ui-golden-dom「外部修改横幅」签名（TASK-109/110/111 台账在案）本核验单跑全量一次即绿（50+1 skip，6.33s）——四判据预登记未触发即无需启用；如实记「零出现」，非异常信号丢弃。
6. **bundle 体积**：media/main.js = 2,112,715 B（r57 tag 态 2,112,542 B → +173 B = providerIconView.ts +12 行自然增量——零产物面规格承诺，登记性注记；gitignore 产物不入提交）。
7. **npm ci 首跑成功零重试**；主仓/克隆净态：主仓 `git status --short` 全程为空（核验前置态与报告写入前双查）；主仓零写纪律兑现（唯一产物 = 本报告；git 零写/零 stage/零 stash；`.env` 未读）；克隆终局 `git status --short` = 空 + providerIconView.ts sha256 与 tag blob 交叉核证一致 + 基线 worktree 用毕移除（`git worktree list` 单工作树收敛）。

**待定性汇总**：无（全部核验面均有命令+输出/file:line 亲证闭合；观察项 7 项均为披露性/注记级，无待定性行为面）。

**结论重申**：**PASS（无保留放行）**。Issue #222 交付实质成立：③级品牌词扫描末段化（modelWordHit :124——split(/[/:]/) 末非空段 :126-127 + 全段空回退整串 + 分段先于 normalizeIconKey 时序 :125-128 亲读[规范化删除字符事后不可再分] + 与 refSeparatorIndex 同分隔符族）；路由前缀不再参与品牌判定（用户真实形态 glm/kimi 两向经中转 → zai/kimi——基线 magpie 遮蔽 4 红确定性复现）；全标准形态结果逐一不变（16+11 形态双态对表矩阵 14/14 非用户形态同果）；末段无品牌词 → ④级语义保持；缓存键/消费面零变化（两数据面同链同果断言活性亲证）；既有族 45/45 双态双绿零改锚；五门禁净态绿（130/1817、9 文件 50+1 skip 零 flake、tsc 0、build、audit 0）+ 写域 3 文件 +12/−2 最小手术零越域 + 红先基线时光复现 4 红/8 绿逐字 + 变异四向咬合（12 红点逐字复现 + 自创非空过滤摘除向[交付面盲区实证 + 仪器簿红——如实披露]）+ tag 双证 + FR 面零涉入——无实现缺陷，观察项 7 项如实登记均不影响结论。批 P19 中转路由前缀品牌词遮蔽修复交付验收通过。

**实际用时**：约 32 分钟墙钟（预算 45 分钟；含 npm ci 首跑成功、五门禁亲跑[全量 unit 130/1817 + integration 50+1 + tsc/build/audit]、3 文件 diff/numstat/name-status/越域对账、providerIconView.ts 修向本体 + 新簿 12 例断言体全量亲读、基线 worktree 时光复现 4 红/8 绿 + 27 锚双态矩阵、四向变异含 /tmp 备份 sha256 双核证还原 + tag blob 交叉核证 + 复绿、Issue #222 正文 REST 亲取、tag 双证/FR 溯源/编号防撞核、报告撰写）。
