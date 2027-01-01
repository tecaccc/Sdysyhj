# 独立核验报告 ｜ b6a480b（#214/#215 品牌图标两连，TASK-108）｜ 批 P15 r54（fresh context）

> **核验角色**：独立核验 Agent（fresh context——与研发/总调度零共享上下文）。**核验对象**：交付提交 `b6a480b`「feat(ui): #214/#215——批 P15 品牌图标两连·全量收录+映射完整性(TASK-108)」（tag `ready-for-verify-r54`，annotated 双证亲证——主仓 + 克隆 `git cat-file tag` 同指 `object b6a480b78f6895de163e4872d156059775ec88f9`，type=commit，tagger 总调度 Agent 1798816489 +0800）；基线 = `8983fdd`（b6a480b^，`git log` 亲证父提交 = 8983ddd91550f32339348a69aac828a8f6f10b0）。**规格权威** = Issue #214 / #215 两张正文（匿名 REST 逐张亲取 HTTP 成功，state=open，全读——#214「注册表全量收录 351 枚 + 渲染填充规则契约补齐」现状/根因/方案①②③④/验收 + #215「品牌词表非派生 + 无覆盖断言」现状/根因/方案①②③④/验收）；任务单 `docs/tasks/TASK-108-batchP15-providericons.md` 仅作待核验声明清单（不采信）。
> **执行环境**：`/tmp/sdysyhj-verify-r54/repo`（`git clone --no-hardlinks` 主仓 → `git checkout ready-for-verify-r54`，HEAD=b6a480b 亲证）+ `npm ci --prefer-offline --no-audit --no-fund` rc=0（首跑成功零重试；allow-scripts 2 包 warn 非错）。全部测试/变异/生成器验证在克隆内执行（生成器重跑幂等零 diff 亲证；基线时光复现经 `git worktree` 独立目录 + node_modules 符号链接，源码零混态，用毕已移除）；主仓 `/data/workspace/Sdysyhj` 全程只读（唯一产物 = 本报告；git 零写、零 stage、零 stash，`git status --short` 全程空净态）；未读 `.env`；禁 CPU 压力 worker；禁 MCP；变异 = /tmp 备份 + sha256 manifest → python 精准变异 → 定向跑红 → `cp` 还原/产物重生成 → `sha256sum` 核证（三文件 ×多轮全「成功」）。

---

## 总结论：**PASS（无保留放行）**

**判据**：两 Issue 验收标准逐项代码事实亲读成立（#214：①全量收录 **351/360 契约通过全收、9 枚跳过清单逐字亲证**[生成器重跑输出亲录——amdradeoncloud/cogvideo/cogview/cybercut/lobebase/lobehub/lobot/openclaw/poolside 与自述/正文九枚逐字一致]；②渲染契约双面[渲染层 `providerIconView.ts:210` `svg.setAttribute("fill-rule","evenodd")` 亲读 + 生成期 `gen-provider-icons.mjs:120-122` 根节点 fill-rule 契约断言亲读 + **显式 nonzero 注入 fail fast 亲证**——rc=1 + 契约消息 + 产物零覆写 sha 不变]；③键空间 372 键/349 glyph[**372 = 39 provider + 333 slug 自键亲算复核**——产物三表程序化解析 372 键/349 常量/354 词/353 别名 + 特判 8 词字面保留 + 333 自键全字面词 + 0 悬空目标；anthropic/google 同字面冲突选型映射吸收 + 其自 glyph 常量零产出[ICON_ANTHROPIC/ICON_GOOGLE grep 零命中——死数据零驻亲证]]；④体积如实披露[产物 **620,424 B 亲数** + bundle 1,535,041→**2,110,488 B** 亲数前后对比——620KB 超 #214 正文 ~586KB 估算约 6%、超 ~500KB 预算口径约 15~20%——研发已如实披露，数据面为规格性内容（验收① ≥351 全收）无裁剪空间，定性登记见尾注④]；⑤幂等双跑 sha256 恒定[**88b7df04b1c7d277cd4c656654440d49f90788594a689a5785dbf01ac9d82970 = 提交态 = 重跑① = 重跑② 三态同值** + 两次重跑后 `git status --short` 恒空]；#215：①品牌词表系统性派生 **354 词（8 特判字面保留 + 346 slug 派生）+ PROVIDER_ALIASES 353 同源派生分轨**[特判 8 词目标键逐一程序化核证保留 + 333 slug 自键两表全字面词 + 派生目标 0 悬空]；②生成期完整性断言 fail fast[**删词变异亲证**——派生摘 `kimi` 重跑生成器 → rc=1 + `MODEL_BRAND_WORDS 完整性断言失败：契约通过 slug 无词（词表键集 ⊉ 图标键全集）: kimi` + 产物零覆写]；③多词命中最长匹配优先[longestWordHit `providerIconView.ts:64-71` 亲读 + ③④级共用 + **自创变异摘除长词判据红 ×3**——表序-only 首匹配形态下 ai2 抢先 ai21 即红，验收判据承载性实证]；④实测中转场景[**基线 8983fdd + 新簿盲跑红** `AssertionError: expected 'custom-relay' to be 'deepseek'`（#215 现状形态逐字复现）→ tag 态绿]；⑤既有解析链零回退[provider-icon-chain/brand-icons/registry 三簿 45/45 绿 + 全量 unit 1756 绿]）；五门禁净态亲跑绿（tsc 0 / build ✅[media/main.js **2,110,488 B 与自述逐字节一致**] / unit **126 文件 1756 例** / integration 48——预登记 flake 签名**四判据定性 = 预存**[**基线 8983fdd 同环境全量 ×2 轮同签名红 2/2 = 预存铁证**，见 §A/尾注①] / audit 0）；写域对账 = **7 文件 = 5 M + 2 A**（name-status 亲数）与任务单 §0 逐字一致、**越域零容忍亲证**（`git diff 8983fdd..b6a480b -- src/ webview/main.ts webview/styles/` = 0 行；`.gitignore` = 0 行；单提交区间亲证）；**红先基线时光复现亲证**（基线 8983fdd 检出 + tag 态三簿拷入盲跑 = **16 红 | 29 绿**——#215 中转场景 + #214 渲染契约/全量收录/完整性/最长匹配红面全覆盖，计数差 16 vs 自述 17 如实登记尾注②）；**变异自证五向咬合**（研发三向四段[收录回退红 ×7 / fill-rule 摘除红 ×3 / 完整性断言 fail-fast rc=1 + 删词红 ×3] + **自创最长匹配回退首匹配向红 ×3** + nonzero 注入 fail fast[§C②]）+ 还原 sha256 三文件核证 ×多轮 + 定向复绿 45/45；tag 双证 + 门禁表一致 + FR 面「无 FR 行涉入（呈现层增强）」如实定性。**本核验未发现实现缺陷**；观察项 7 项如实登记（见尾注），均不影响结论。

---

## §A 门禁净态（全部亲跑，克隆 b6a480b tag 检出态）

| 门禁 | 命令 | 亲跑结果 | 研发自述（tag/任务单 §4） | 一致性 |
|---|---|---|---|---|
| typecheck | `npx tsc --noEmit` | ✅ 零输出 0 错（rc=0） | tsc 0 | ✅ |
| build | `npm run build` | ✅ rc=0（⚡ esbuild 151~180ms）；**media/main.js = 2,110,488 B**（2.0mb——构建产物 gitignore 不入提交；基线 8983fdd 净态构建 = 1,535,041 B，前后对比 **+575,447 B / +37.5%**） | build ✅ media/main.js 2,110,488 B（1,534,401→2,110,488，+576,087 B） | ✅（tag 侧逐字节一致；基线侧 640 B 测量差登记尾注③——增量口径 ±0.1% 内等价） |
| unit | `npx vitest run test/unit` | ✅ **126 文件 / 1756 例全绿**（59.52s） | 126 文件 1756 例（基线 125/1738 + 新文件 1 + 新例 18） | ✅（文件数 125→126 `git ls-tree` 亲数 + 算术 1738+18=1756 双证；新簿 = provider-icon-registry.test.ts 18 例） |
| integration | `npx vitest run test/integration` | ⚠️ **8 文件 / 48 例——全量轮 ×3 = 1 红 2 绿**；红例 = `ui-golden-dom > golden-timing-interleave > 外部修改横幅出现 → 刷新消失 → 零复发；#D-01 窗口`（超时 5982ms）；隔离复跑 ui-golden-dom 10/10 绿 ×1 | 48 例全绿（研发轮 flake 零出现） | ✅（绿态可达 ×2 + **预存 flake 四判据定性成立**——见尾注①） |
| audit | `npm audit --no-fund` | ✅ found 0 vulnerabilities（rc=0） | 同 | ✅ |

## §B diff 写域对账（`git diff 8983fdd..b6a480b --stat`：7 文件，3303+/141−）

实际改动（name-status 亲数）：**A×2** = `docs/tasks/TASK-108-batchP15-providericons.md`（147 行任务单）/ `test/unit/provider-icon-registry.test.ts`（+296——新簿 18 例）；**M×5** = `test/tooling/gen-provider-icons.mjs`（+224：发现式收录 + fill-rule 契约断言 + 双表派生 + 完整性断言）/ `webview/main/providerIcons.ts`（+2715：生成产物重生成）/ `webview/main/providerIconView.ts`（+46：fill-rule 渲染面 + longestWordHit 两处）/ `test/unit/provider-brand-icons.test.ts`（+7：改锚 1 处）/ `test/unit/provider-icon-chain.test.ts`（+9：改锚 1 处）——**与任务单 §0「5 改 + 2 新建 = 7 文件」逐字一致**。**越域零容忍亲证（全空 diff）**：`git diff 8983fdd..b6a480b -- src/ webview/main.ts webview/styles/` = **0 行**；`-- .gitignore` = **0 行**；`-- package.json` 零卷入（name-status 零命中）；单提交区间（`git rev-list --count 8983fdd..b6a480b` = 1）亲证。

## §C #214 全量收录 + 渲染契约亲证（file:line）

- **① 收录逻辑（发现式）**：`gen-provider-icons.mjs:139-156`——`readdirSync(iconDir)` 全扫 → 滤 `-color/-text/-text-cn/-brand` 后缀 → 逐枚 `extractPaths` 契约校验（viewBox 0 0 24 24 / fill=currentColor / 零 defs-gradient-url( / ≥1 path 且 d 非空）；失败项 catch → `skipped` 清单 console 输出不 throw（:150-154）→ **重跑亲录**：`mono base contract: 351/360 pass; skipped 9: amdradeoncloud, cogvideo, cogview, cybercut, lobebase, lobehub, lobot, openclaw, poolside`——与自述/任务单**逐字一致**（实际失败原因亲证 = defs/gradient ×5 + 非 currentColor ×4，与 #214 正文「非 24 视框或含渐变」粗分类计数一致、原因谱系更细——定性登记尾注⑤）；选型完整性反向断言（:158-163：PROVIDER_SLUGS 选型 slug 未过契约 → throw）。
- **② fill-rule 契约双面**：渲染层 `providerIconView.ts:206-210`——`buildProviderIconNode` 品牌 glyph 根节点 `svg.setAttribute("fill-rule", "evenodd")` 亲读在位；生成期 `gen-provider-icons.mjs:118-123`——源根节点 fill-rule 缺省或字面 "evenodd" 通过、**显式非 evenodd（含 nonzero）throw**（:122）。**nonzero 注入 fail fast 亲证**（克隆内临时向 `icons/perceptron.svg` 根节点注入 `fill-rule="nonzero"` → 重跑生成器）：rc=1 + 双重留痕（skip 行 `perceptron: 根节点 fill-rule="nonzero"（契约仅容缺省/evenodd）` + 选型完整性 `Error: PROVIDER_SLUGS 选型 slug 未过 mono 契约/不存在: perceptron`——perceptron 为 synthetic 选型 slug 故经 :158-163 检查面 fail fast）+ **产物零覆写**（sha 88b7df04 不变）→ cp 还原 + 重跑 351/360 恢复 + sha 核证（perceptron 原生 evenodd 声明恢复亲证）。**源分布亲算**：351 passers 根节点 = evenodd **342** + 无声明 **9**（appwrite/cheaperinference/greenpt/muse/nova/reflection/sub2api/tabbit/typesafeai——与任务单 §1 逐字一致）+ 其他 0——与 #214 正文「95%(342/360)」口径相容。
- **③ 键空间**：`gen-provider-icons.mjs:168-169`——`providerKeys`（PROVIDER_SLUGS 39 键）+ `selfKeySlugs = passers.filter(s => !PROVIDER_SLUGS[s])`（**333 亲算复核**）；产物程序化解析（正则逐行三表）：**PROVIDER_ICONS 372 键 / 349 去重 glyph 常量**；`anthropic → ICON_CLAUDE` / `google → ICON_GEMINI`（选型映射优先亲证）+ **ICON_ANTHROPIC/ICON_GOOGLE 常量零产出**（grep 全文仅命中无关 ICON_GOOGLECLOUD——同字面吸收 2 枚死数据零驻亲证）；`kimi/deepseek/opencode/baseten/grok/ai21/ai2/perceptron` 自键在位亲证（opencode/baseten = pi KnownProvider 精确命中面扩大——#214 验收③）。
- **④ 体积**：产物 `providerIcons.ts` = **620,424 B**（wc -c 亲数；2796 行）vs 基线 36,117 B（35.3 KiB——`git show 8983fdd:...` 亲数，与自述「35.3KB 起」一致）；bundle = 1,535,041 → 2,110,488 B（**tag 侧与自述逐字节一致**；+575,447 B / +37.5%——与自述 +576,087 B 差 640 B，见尾注③）。**体积口径定性**：620KB > #214 正文方案 4「约 600KB 量级内」上沿、超 ~500KB 预算口径约 15~20%——研发任务单/tag 均如实披露（「数据面无裁剪空间[全量收录即规格]」），与验收① ≥351 全收录为规格性取舍（正文「体积预算已放宽」+「随体积预算复核」），登记为披露性偏差非缺陷（尾注④）。
- **⑤ 幂等双跑**：`node test/tooling/gen-provider-icons.mjs` ×2——运行输出恒同（372/349/354/351/9 跳全值逐字）+ 产物 sha256 = `88b7df04b1c7d277cd4c656654440d49f90788594a689a5785dbf01ac9d82970` **三态同值**（提交态 = 重跑① = 重跑②）+ 两次重跑后 `git status --short` 恒空（**重跑幂等不产 diff 亲证**）——与自述 sha 前缀 88b7df04 逐字一致。

## §D #215 派生与完整性亲证（file:line）

- **① 双表派生结构亲读 + 程序化复核**：`gen-provider-icons.mjs:176-186`——`brandWords = { ...MODEL_BRAND_WORD_SPECIALS }`（8 特判：claude→anthropic / openai→openai / gemini→google / grok→xai / qwen→qwen-token-plan / glm→zai / mimo→xiaomi / nemotron→nvidia——**8 词特判目标键逐一程序化核证保留**）+ passers 逐枚派生（词 = 键名字面 → 同字面注册键，特判键优先不重复派生）；`aliasWords` 同源（PROVIDER_SLUGS.aliases 特判 10 词面 + passers 逐枚派生分轨）。产物解析亲算：**MODEL_BRAND_WORDS = 354 / PROVIDER_ALIASES = 353**（= 8 特判 + 346 派生 / 10 别名特判词面 + 343 派生——与自述逐值一致）；别名特判族亲证（gemini→google / grok→xai / qwen→alibaba / glm→zai / copilot→github-copilot——#139 字面保留）；**333 slug 自键两表全字面词**（程序化枚举零缺）+ **双表派生目标 0 悬空**（全部指向 372 注册键内）。
- **② 生成期完整性断言 fail fast 亲证**：`gen-provider-icons.mjs:196-205`——两表各自 `passers.filter(s => !(s in words))` 缺即 throw（:199）+ 词规范化（:193-195）+ 目标键注册检查（:200-204）。**删词变异亲证**：临时变异派生循环摘 `kimi`（`slug !== "kimi"`）→ 重跑生成器 **rc=1** + `Error: MODEL_BRAND_WORDS 完整性断言失败：契约通过 slug 无词（词表键集 ⊉ 图标键全集）: kimi` + **产物零覆写**（sha 88b7df04 不变）——「缺即生成失败（不静默产出漂移表）」fail fast 语义亲证（脚本 cp 还原 + sha 核证）。
- **③ 多词命中 = 最长匹配优先**：`providerIconView.ts:64-71` `longestWordHit`（`word.length > best.word.length` 长词胜出；等长表序首词兜底——生成产物字典序）+ ③级 `modelWordHit` / ④级 `providerLevelHit` 两面共用（:99-125 亲读）——ai21(4) > ai2(3) 形态族消解；单测三例（④级 my-ai21-proxy→ai21 / ③级 relay/ai21-jumbo→ai21 + relay/ai2-turret→ai2 / 同输入确定性）全绿 + **自创变异摘除长词判据红 ×3**（§F MUT-④——判据承载性反向实证）。
- **④ 实测中转场景复跑**：`provider-icon-registry.test.ts:218-240`（中转 provider custom-relay + deepseek-chat/kimi-k2 模型名 → ③级命中品牌 glyph 不落⑤级兜底 + 底部钮 ref 串消费面同链同果）tag 态绿（45/45 内）；**基线时光复现红形态亲录**：`AssertionError: expected 'custom-relay' to be 'deepseek'`（registry :221——#215 现状「模型名含 deepseek 仍落兜底」实测形态逐字复现，红先→绿兑现）。

## §E 既有解析链回归（三簿 45/45 + 全量 1756）

- **定向三簿**：`npx vitest run provider-icon-registry + provider-icon-chain + provider-brand-icons` = **45/45 绿**（registry 18 + chain 17 + brand-icons 10——与任务单 §2「三文件 45/45」一致）；全量 unit 126/1756 绿（含三簿）。
- **8 既有特判词命中零回退**：`provider-icon-chain.test.ts:117`「MODEL_BRAND_WORDS 在位：正文清单（claude/openai/gemini/grok/qwen/glm/mimo/nemotron）+ 目标键有 glyph」+ `:98`「PROVIDER_ALIASES 在位：正文示例族」+ `:135` 别名命中六例（my-gemini-proxy→google / VertexAI-Pro→google / chatglm-relay→zai / grok-lab→xai / qwen-relay→alibaba / copilot-gateway→github-copilot）——**既有特判字面与目标键全保留**（与 §D 程序化核证互证）；8 词模型名级行为零回退另由 registry :281 例锚。
- **改锚 2 处语义核**：①`provider-brand-icons.test.ts:137-147`——baseten/opencode **移出**未收录清单（负锚→对面正锚 `PROVIDER_ICONS.baseten/opencode` toBeDefined——上游 mono glyph 存在经 slug 自键注册，收录后负锚调整**合理性亲证**：改锚对面即 #214 验收③精确命中面）；ant-ling/radius/typesafe/opencode-go/my-custom/mystery-upstream 保持零注册（真未收录面守恒）；②`provider-icon-chain.test.ts:159-172` grok 段重锚——`My-GROK_Lab`/`grok-lab` 别名特判归族 xai 保持（收敛语义）+ 新增 `grok` 精确形态 → slug 自键 `grok` 专属 glyph（`data-provider-icon === "grok"` + d 序列 = `PROVIDER_ICONS.grok` 亲断言——**精确形态走 slug 自键不再归族**，与自述「Grok glyph ≠ xai 归族」语义一致）。
- **挂载口径亲读**：registry 新簿头注 + `:17-58`——ChatPanel 真实模板（getHtml → jsdom body）+ 三表/解析函数源码直载——与族同链路口径一致（P-18 字面锚 372/354/351 在簿）。

## §F 变异自证（P-10——全部克隆内：/tmp/sdysyhj-verify-r54/mutbackup 备份 + sha256 manifest → python 精准变异 → 定向跑红 → `cp` 还原/产物重生成 → `sha256sum -c` 核证）

| # | 变异形态 | 定向跑结果 | 复现研发自述 |
|---|---|---|---|
| MUT-① | **收录回退 27 枚**（gen 脚本 passers 改为选型 slug 全集——发现循环等效摘除） | 生成输出 **50 键 / 27 glyph**（27/360 pass）；`provider-icon-registry` **红 ×7**（键数 372 / opencode-baseten 精确面 / 词表计数 / 抽样 / ④级 ai21 / ③级 ai21-ai2 / 确定性） | ✅ 7 红逐例吻合（自述 50 键/27 glyph 亦逐字） |
| MUT-② | **fill-rule 摘除**（providerIconView `setAttribute("fill-rule","evenodd")` 删除） | `provider-icon-registry` **红 ×3**（全枚举契约 / qwen-perceptron 受影响形态 / 底部钮消费面同链对偶） | ✅ 3 红吻合 |
| MUT-③a | **生成期完整性断言 fail-fast**（派生循环摘 `kimi` 一词重跑生成器） | **rc=1** + `MODEL_BRAND_WORDS 完整性断言失败：契约通过 slug 无词（词表键集 ⊉ 图标键全集）: kimi` + **产物零覆写**（sha 不变） | ✅ fail fast 红亲证（含产物未被覆写 ✓） |
| MUT-③b | **删词漂移**（生成产物 MODEL_BRAND_WORDS 手删 `kimi` 词条——表计数 354→353 亲证） | `provider-icon-registry` **红 ×3**（词表计数 353≠354 / kimi ③级抽样 letter≠glyph / 中转场景 custom-relay≠kimi——#215 兜底锄） | ✅ 3 红吻合（研发同形三红） |
| MUT-④（**自创**） | **最长匹配回退首匹配**（longestWordHit 长词判据 `word.length > best.word.length` 摘除 → 表序首匹配——ai2 抢先形态） | `provider-icon-registry` **红 ×3**（④级 my-ai21-proxy→ai2≠ai21 / ③级 relay/ai21-jumbo→ai2≠ai21 / 确定性断言连带）——**最长匹配验收判据承载性实证**（表序-only 即误挂 ai2，与任务单 §1 派生口径描述咬合） | 自创向（任务书建议「最长匹配回退首匹配[ai2 抢先——断言红]」采纳） |
| （附）nonzero 注入 | 源 SVG 根节点显式 `fill-rule="nonzero"`（perceptron） | 生成器 **rc=1** fail fast + 产物零覆写（§C② 亲证） | ✅ 显式 nonzero fail fast 路径亲证 |

**还原核证**：每向变异后脚本/视图 `cp` 备份还原、产物**重生成**还原（MUT-①③b）；`sha256sum -c /tmp/sdysyhj-verify-r54/p15-orig.sha` 三文件（gen 4573ad93 / 产物 88b7df04 / 视图 0845fc60——**视图 sha 0845fc60… 与研发任务单 §3 自述还原 sha 前缀一致**，交叉印证）×多轮全「成功」；终局 `git status --short` = 空 + 三簿定向复跑 **45/45 绿**。变异全程零 git stash（精确编辑 + cp/重生成还原）。

## §G 红先基线时光复现（优先路径亲证）

**方法**：克隆内 `git worktree add /tmp/sdysyhj-verify-r54/baseline 8983fdd`（HEAD=8983fdd 亲证，node_modules 符号链接同版本零混态）→ tag 态三簿（registry/chain/brand-icons）拷入基线（tracked 两簿覆盖 = 实现前盲测态 + 新簿）→ `npx vitest run` 三簿定向。

**结果**：**16 红 | 29 绿（45 例）**——红构成（测试名亲录，registry 14 + brand-icons 1 + chain 1）：
- **#215 实测场景红**（两例）：`AssertionError: expected 'custom-relay' to be 'deepseek'`（中转 provider + deepseek 模型名 → ③级不命中——**#215 正文现状形态逐字复现**）+ 底部钮消费面同链同果连带红；
- **#215 完整性/派生红**（四例）：词表规模 354/353 / 抽样（kimi ③级 letter≠glyph） / 别名面 kimi-relay / 词表计数连带；
- **#215 最长匹配红**（三例）：④级 ai21 / ③级 ai21-ai2 / 确定性；
- **#214 全量收录红**（四例）：键数 372 / opencode-baseten 精确面 / slug 自键同 glyph / 同字面冲突映射优先；
- **#214 渲染契约红**（两例）：全 372 键渲染根节点 fill-rule=evenodd 全枚举 / qwen-perceptron 受影响形态；
- **改锚 2 处红**（两例）：brand-icons 未收录 provider 重锚（baseten/opencode 已注册断言破）+ chain grok 精确形态自键断言破。

**与自述对账**：任务单 §2 自述「17 红 | 28 绿」——实测 **16 红 | 29 绿**（计数差 1 如实登记尾注②；红面覆盖两 Issue 全部红先点[中转实测场景 + 渲染差异面 + 全量收录 + 完整性 + 最长匹配]不受影响）——达「基线检出 + 新簿时光复现」级。

## §H 交付物完备性（FR 追溯/门禁表/tag 双证/方法论勘误）

- **tag 双证**：主仓 + 克隆 `git cat-file tag ready-for-verify-r54` 同指 `object b6a480b78f6895de163e4872d156059775ec88f9`（annotated，type=commit，tagger 总调度 Agent 1798816489 +0800）——tag message 自述六项逐项亲证：四门禁（1756 ✓ / 48 顺序[绿态可达 ×2 + 预存 flake 四判据定性，尾注①] / tsc 0 ✓ / build ✓）；幂等双跑 sha 88b7df04 恒定 ✓（三态同值）；生成器输出 372/349/354/351/9 跳逐字吻合 ✓；体积 620KB 披露 ✓（620,424 B 亲数）；变异三向五段红 7/3/failfast+3 ✓（§F 逐段复现）；红先中转场景兑现 ✓（§G 基线红形态亲录）。
- **门禁表一致**：任务单 §4 五面 vs §A 亲跑——typecheck/build（tag 侧 2,110,488 逐字节）/unit 126/1756/audit 0 逐字一致；integration 研发自述「本跑零 flake」与本核验环境 1 红/3 轮为环境分布差（**基线同环境 2/2 红预存铁证**——分布更烈于 tag 态，非本交付引入，尾注①）。
- **FR 追溯**：品牌图标域 = 呈现层增强（#128/#139/#140/#214/#215 同族链），`docs/requirements.md` FR 表**零图标条目涉入**（grep 亲证——FR-CHAT-10 视觉规范五子条/FR-MOD 系均不含品牌图标口径）——本批无 FR 行修订，关联 FR 面（FR-MOD-01 底部模型选择器视觉呈现消费 icon）行为零回退（unit 1756 全绿 + 本批 webview 渲染域 diff 不触 FR 约束面）。
- **方法论勘误定性登记（尾注⑥待定性）**：#214 正文会话留痕口径「现注册 27 枚中 **10 枚** nonzero 形态差」vs 研发独立逐 path 像素对比（192×192，evenodd 交叉奇偶 vs nonzero 缠绕数）口径「**2 枚**（qwen 475px / perceptron 980px）」——两口径方法论粗细不同（正文粗方法论/本批独立逐 path 精口径）；核验面：受影响 glyph 断言（qwen/perceptron 渲染形态 evenodd 在位 + d 序列保真）tag 态绿 + fill-rule 全枚举契约绿——**契约面成立与形态差计数无耦合**（渲染层统一 evenodd 后「受影响」集合无论 2 或 10 均被兜回）；像素级独立复测超核验预算，按任务单留痕口径**待定性登记**（不影响验收标准②已断言面）。
- **体积口径定性登记（尾注④）**：620,424 B vs #214 正文「约 600 KB 量级内」验收措辞（超约 3%）与 ~500KB 预算口径（超约 15~20%）——研发三面如实披露（任务单 §1④/§4/tag message）；收录优先为正文方案 4 明示取舍（验收① ≥351 与体积冲突时收录优先、体积预算复核留待后续），非静默超限。

---

## 尾注（发现/偏差/待定性——如实全列）

**发现汇总**：**无实现缺陷发现**（两 Issue 验收标准逐项代码事实成立 + 五向变异咬合 + 红先基线时光复现两 Issue 场景双红 + 既有解析链/特判族回归全绿 + 生成器幂等/完整性断言双 fail-fast 亲证）。

**观察项/偏差（非缺陷，如实登记）**：
1. **integration flake（预登记签名，四判据定性成立）**：`ui-golden-dom > golden-timing-interleave > 外部修改横幅出现 → 刷新消失 → 零复发；#D-01 窗口`——与 P10/P13/P14 预登记签名同一用例（tag 态轮红超时 5982ms 形态一致）；本核验 tag 态全量 ×3 = 1 红 2 绿（绿态可达 ✓）+ 隔离复跑 10/10 绿（✓）；**基线 8983fdd 同环境全量 ×2 轮同签名红 2/2**（`Error: waitFor 超时：刷新确认 toast`，ui-golden-dom.test.ts:105——与预登记错误文本逐字一致）= **预存铁证**（基线红率 2/2 更烈于 tag 1/3——环境时序分布非因果回归）；零因果链亲读（本批 diff 域 = webview/main 两文件 + gen 脚本 + 三测试簿，**src/ 域 0 行 diff 亲证**；该用例 = SessionFileWatcher 轮询/toast 时序窗，与品牌图标渲染数据/逻辑零交叉）。研发自述「本跑零出现」与本核验环境出现为环境分布差（P13/P14 同构）——不影响绿态可达与预存定性结论。
2. **红先计数差**：任务单 §2 自述「17 红 | 28 绿」——本核验基线时光复现实测 **16 红 | 29 绿**（差 1；红面覆盖两 Issue 全部红先点不受影响；归因假说 = 研发红先轮簿版本与最终簿间计数口径差——红先义务成立性判定不受影响）。
3. **基线 bundle 测量差**：基线 8983fdd 净态构建 media/main.js = **1,535,041 B**（双跑恒定亲证）vs 自述基线 1,534,401 B（差 640 B / 0.04%）；tag 侧 2,110,488 B **逐字节一致**；增量口径 +575,447 vs 自述 +576,087（±0.1% 内等价）——归因假说 = 研发基线轮环境差异（esbuild 输出对输入环境敏感的微小面），不影响「+~576KB / +37.5% 量级如实披露」结论。
4. **体积超限披露性偏差**：620,424 B 超 #214 正文「约 600KB 量级内」约 3%、超 ~500KB 会话定夺口径约 15~20%——研发三面如实披露 + 正文方案 4「体积预算已放宽/随体积预算复核」+ 验收① ≥351 全收为规格性内容面（无裁剪空间）；留待体积预算复核（移交注记口径成立），非静默超限非缺陷。
5. **9 枚跳过原因谱系注记**：#214 正文「9 枚为非 24 视框或含渐变形态」为粗分类——实测失败原因 = 含 defs/gradient ×5（amdradeoncloud/cybercut/lobebase/openclaw/poolside）+ 非 currentColor ×4（cogvideo/cogview/lobehub/lobot），零「非 24 视框」实例；计数（9 枚）与处置（跳过+清单）逐字一致，原因描述粗细差不影响验收。
6. **「10 枚 nonzero 形态差」方法论勘误（待定性）**：正文会话留痕粗口径 10 枚 vs 研发独立逐 path 像素对比精口径 2 枚（qwen 475px / perceptron 980px）——核验以契约面断言（全键 fill-rule=evenodd + qwen/perceptron 形态保真）成立为准；像素级独立复测超核验预算，精口径 2 枚未独立复算（待定性登记——对验收无影响：渲染层统一 evenodd 后任意受影响集合均被兜回，且 9 枚无声明 slug 双规则零差异留痕口径自洽）。
7. **主仓净态**：主仓 `git status --short` 全程为空（核验前置态与报告写入前双查）；主仓零写纪律兑现（唯一产物 = 本报告；git 零写/零 stage/零 stash）；克隆终局 `git status --short` = 空 + 三文件 sha256 核证全「成功」+ 基线 worktree 用毕移除（`git worktree list` 单工作树收敛）。

**待定性汇总**：①（flake 环境分布——统计性定性成立）/ ⑥（nonzero 形态差精口径 2 枚未独立像素复测）——均不影响验收标准已断言面的成立；②③ 为红先/基线测量计数差（形态面成立）；④⑤ 为披露性/描述性注记。

**结论重申**：**PASS（无保留放行）**。Issue #214/#215 交付实质成立：#214 全量收录（发现式 mono 契约 351/360 全收 + 9 枚跳过清单逐字 + 键空间 372 键/349 glyph[39 provider 选型优先 + 333 slug 自键 + 同字面吸收死数据零驻] + 渲染层 fill-rule=evenodd 补齐 + 生成期契约断言双面[显式 nonzero fail fast 亲证] + 幂等双跑 sha 恒定 + 体积 620,424B/bundle +576KB 如实披露）；#215 映射完整性（品牌词表 354[8 特判字面保留 + 346 派生] + 别名表 353 同源派生分轨 + 生成期完整性断言双表 fail fast[删词亲证] + 最长匹配优先[自创变异反向实证] + 中转实测场景红先→绿兑现 + 8 词特判族零回退）；五门禁净态绿（126/1756、48 绿态+预存 flake 四判据定性、tsc 0、build 2,110,488B、audit 0）+ 写域 7 文件零越域 + 红先基线时光复现 16 红 + 变异五向咬合 + tag 双证——无实现缺陷，观察项 7 项如实登记均不影响结论。批 P15 品牌图标两连交付验收通过。

**实际用时**：约 50 分钟墙钟（预算 60 分钟；含 npm ci 首跑成功、五门禁亲跑[integration 全量 ×3 + 隔离轮 + 基线全量 ×2 + 基线隔离 ×3]、7 文件 diff/name-status/越域对账、生成器三跑幂等 sha + nonzero 注入 + 删词 fail-fast 双变异、产物三表程序化解析复核[372/349/354/353/特判保留/自键字面词/零悬空]、fill-rule 源分布 342/9 亲算、基线 worktree 时光复现 16 红、五向变异含备份/重生成还原 sha 核证 ×多轮 + 三簿复绿 45/45、两 Issue 正文 REST 逐张亲取、基线/双态 bundle 体积亲数、报告撰写）。
