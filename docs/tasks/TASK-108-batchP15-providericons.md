# TASK-108 ｜ 批 P15：品牌图标两连（Issue #214 注册表全量收录 + #215 映射完整性，fresh context——90 分钟窗口）

> 来源：Issue #214（品牌图标注册表全量收录：上游 mono 变体 351 枚扩容 + 渲染填充规则
> 契约补齐）+ Issue #215（品牌图标映射完整性缺口：已注册品牌经模型名识别不出——品牌
> 词表非派生 + 无覆盖断言）。两 Issue 正文为权威规格（匿名 REST 逐张亲取：`curl
> https://api.github.com/repos/tecaccc/Sdysyhj/issues/214` / `/issues/215`，全读）。
> 设计定夺已在派发令留痕（#214 契约失败 9 枚 = 跳过+清单留痕；填充规则 = 渲染层补齐 +
> 生成期断言双面；键空间 = 图标 slug 全集直入注册表键表；#215 品牌词表系统性派生 +
> PROVIDER_ALIASES 同源派生 + 多词命中最长匹配优先 + 生成期完整性断言）。
> 执行：研发 Agent（fresh context；90 分钟预算；无 git commit；无平台写；禁 CPU 压力
> worker；禁 git stash）。**无断点——窗口内闭环交付**（收工态见 §0/§5）。

## §0 写域亲证 + 编号防撞 + 开工基线

**编号防撞亲证（开工时点）**：`grep -rn "TASK-108"` 全仓 = **零占用**；TASK-10x 系列
亲查顺延口径：`ls docs/tasks/` 末位 = TASK-107（batchP14-poolguard）——**TASK-108 =
顺延下一号**（无跳号无撞号）。

**开工基线亲证（HEAD = 8983fdd 时点）**：工作树零 M 态；`npm run build` ✅
（media/main.js = 1,534,401 B 基线留痕——体积口径前后对比锚）；上游源料亲证
（@lobehub/icons-static-svg@1.107.0 `icons/` 亲扫）：mono base 变体（除
`-color/-text/-text-cn/-brand` 族后缀 = 360 枚无连字符裸文件，suffix 全集亲查 =
bare 360 / text 357 / color 256 / cn 10 / brand 18 = 1001 总数对账）；逐枚契约校验
（viewBox 0 0 24 24 / fill=currentColor / 无 defs-gradient / ≥1 path）= **351 通过 /
9 失败**（失败清单 = amdradeoncloud / cogvideo / cogview / cybercut / lobebase /
lobehub / lobot / openclaw / poolside——含 clip-path url() 引用或非 currentColor
grayscale filter 形态，与 #214 正文「9 枚为非 24 视框或含渐变形态」一致）；351 枚中
根节点声明 `fill-rule="evenodd"` = 342 枚、无声明（浏览器默认 nonzero）= 9 枚
（appwrite / cheaperinference / greenpt / muse / nova / reflection / sub2api /
tabbit / typesafeai——与正文「95%(342/360)」口径一致）。

**写域亲证（P-11，收工态）**：`git status --short` = **5 改 + 2 新建 = 7 文件**：
`test/tooling/gen-provider-icons.mjs`（发现式收录 + fill-rule 契约断言 + 完整性断言 +
双表派生逻辑）✅ / `webview/main/providerIcons.ts`（**生成产物——脚本重生成，零手编**
；sha256 = 88b7df04…双跑恒定）✅ / `webview/main/providerIconView.ts`（fill-rule 渲染
面 + 最长匹配消解两处）✅ / `test/unit/provider-icon-registry.test.ts`（新建 18 例）
✅ / `test/unit/provider-brand-icons.test.ts`（改锚 1 处：未收录清单移出
baseten/opencode）✅ / `test/unit/provider-icon-chain.test.ts`（改锚 1 处：grok 变体
族收敛重锚）✅ / `docs/tasks/TASK-108-batchP15-providericons.md`（本单）✅。
**写域与派发令完全一致**（src/**、webview/main.ts、webview/styles/**、
package.json、.gitignore、git 写操作 = 零触碰；变异经 /tmp 备份 + sha256 前后核证
还原，见 §3——无 git stash）。

## §1 设计定夺与落点（两 Issue 正文逐条对齐）

| 规格点（正文/派发令） | 落点（文件:域） | 修向 + 研发定夺留痕 |
|---|---|---|
| **#214 ①** 收录逻辑升级：契约通过项全收（351 枚）；9 枚跳过+清单输出 | `gen-provider-icons.mjs` 发现式收录（readdir → 除 `-color/-text/-text-cn/-brand` 后缀 → 逐枚 extractPaths 契约校验；失败项 catch → skipped 清单 console 输出，不 throw） | **发现式（非枚举式）定夺**：收录面 = 目录扫描全集（升级零维护——依赖版本升即自动收录新增 mono base）；跳过 9 枚与正文口径一致（非 24 视框/含渐变——派发令定夺不缩放豁免）。运行输出：`351/360 pass; skipped 9: amdradeoncloud, cogvideo, cogview, cybercut, lobebase, lobehub, lobot, openclaw, poolside` |
| **#214 ②** 渲染契约补齐：buildProviderIconNode 品牌 glyph 根节点补 `fill-rule="evenodd"`；生成脚本同步增补 fill-rule 断言 | `providerIconView.ts` buildProviderIconNode glyph 分支（`svg.setAttribute("fill-rule","evenodd")`）；`gen-provider-icons.mjs` extractPaths（根节点 fill-rule 缺省或 "evenodd"，显式 nonzero 等字面 = 契约破坏 throw） | **断言语义定夺**：源根节点 fill-rule **缺省**（9 枚——浏览器默认 nonzero）或字面 "evenodd"（342 枚）均通过；显式非 evenodd 声明 fail fast（防与渲染层统一 evenodd 矛盾的漂移面静默入库）。**栅格实测留痕**（独立逐 path 像素对比 192×192，arc/贝塞尔展平，evenodd 交叉奇偶 vs nonzero 缠绕数）：现注册 27 枚中 nonzero 与源声明形态差 = **qwen 475px / perceptron 980px 两枚**（正文会话留痕口径 10 枚为更粗方法论——本批可复现口径两枚；同向嵌套镂空被填充族）；**9 枚无声明 slug 双规则实测零差异**（渲染层统一补 evenodd 对其视觉中性——契约 blankets 安全性亲证） |
| **#214 ③** 键空间：slug 全集直入注册表键表 + 与 pi ProviderId 键分轨/合并 | `gen-provider-icons.mjs` 键空间合流段 | **合并关系定夺**：PROVIDER_ICONS 键 = 39 provider 键（#128 选型映射**优先**——既有 27 枚映射零回退）+ 333 slug 自键（= 351 − 18 个与 provider 键同字面者）= **372 键 / 349 glyph**；同字面冲突仅 2 枚（anthropic/google——键值保持选型 claude/gemini glyph，其 slug 自 glyph[A 标/G 标]不产出防死数据）；provider 精确命中面扩大（opencode/baseten 等 pi KnownProvider 经自键获 glyph——brand-icons 未收录清单改锚） |
| **#214 ④** 体积如实披露 | 本单 §4 | 产物 providerIcons.ts = 35.3KB → **620,424 B**（d 串内容主导——620KB 超正文 ~586KB 估算约 6%，「约 600KB 量级」上沿如实披露）；esbuild 前后对比见 §4（+576KB，预算 ~500KB 量级复核口径超约 15%——数据面无裁剪空间[全量收录即规格]，留痕供体积预算复核） |
| **#214 ⑤** 生成器幂等（双跑 sha256 恒定——#128/#190 先例口径） | `gen-provider-icons.mjs` 全排序输出（slugs/键/词表字典序） | 双跑亲证：sha256 = `88b7df04b1c7d277cd4c656654440d49f90788594a689a5785dbf01ac9d82970` 恒定 ✓ |
| **#215 ①** 品牌词表系统性派生（键名字面）+ 既有特判保留 + 最长匹配优先 | `gen-provider-icons.mjs` 派生段（brandWords = 8 特判 + 351 − 5 同字面者 = 354 词）；`providerIconView.ts` longestWordHit（③级 modelWordHit / ④级别名面共用） | **派生口径定夺**：每个契约通过 slug s 派生词 = 键名字面 → 目标 = 同字面注册键（含被 provider 键吸收的 anthropic/google——键存在即合法目标）；特判词（claude/openai/gemini/grok/qwen——恰为 slug 字面者）**特判保留优先**不重复派生（grok→xai 特判重定向致 Grok 专属 glyph 仅④级精确可达——#139 既有特判语义保持，注记于注册表单测）。**最长匹配优先**（等长表序=字典序兜底）：ai21(4) > ai2(3) 形态族消解——表序-only 会误挂 ai2；③④两级同口径（同源派生两表一致性） |
| **#215 ②** PROVIDER_ALIASES 同源派生（分轨关系定夺） | `gen-provider-icons.mjs` 派生段（aliasWords = 10 特判词面 + 343 派生 = 353 词） | **分轨定夺**：别名面（④级——provider 名规范化子串）与品牌词面（③级——模型名规范化子串）**同派生源**（契约通过 slug 键名字面→同字面键）**不同匹配位**；两表差异仅特判词（品牌词特判重定向至 provider 键[claude→anthropic 等]，别名特判为 #139 别名族[google←gemini 等]）；kimi-relay 等 provider 名含品牌词形态由本面新增命中（此前⑤级首字母） |
| **#215 ③** 生成期完整性断言：品牌词表键集 ⊇ 图标键全集，缺即失败 | `gen-provider-icons.mjs` 断言段（两表各自 missing 检查 throw + 目标键注册检查 + 词规范化 + 选型 slug ∈ 收录集） | **双表同断言定夺**（派发令仅明示品牌词面——别名面同源派生故对称兜底；fail fast 不静默产出漂移表）。断言面 = 词**键集** ⊇ slug 集（特判重定向词 grok 词在而目标经特判指 xai——「命中」语义 = ③级产出 glyph 非自键，与 #139 特判保留一致） |
| **#215 ④** 单测：删词变异红点 + 既有 8 词命中零回退 | `provider-icon-registry.test.ts`（新 18 例）+ 既有两文件改锚 | 生成期断言（枚举面——脚本内全量）+ 产品面枚举/抽样双保险（词级全枚举[每词③级命中 glyph] + 注册键④级全枚举[372 键精确自键] + 自键抽样[deepseek/kimi/fireworks/opencode/baseten/perceptron→字面键] + 特判五词→既有目标键 + 中转实测场景 + 词表计数字面锚 354/353）；既有 8 词/别名特判族零回退由 chain/brand-icons 既有例 + 新增 relay 形态例双锚 |

## §2 测试义务（红先双跑 + 新例 18 + 改锚 2）

**红先义务兑现（实现前双跑留痕）**：三文件定向跑（实现前时点）= **17 红 / 28 绿**
——红面覆盖派发令两红先点：#215 实测场景（`custom-relay/deepseek-chat` 落⑤级
letter / `custom-relay/kimi-k2` 落 letter / `kimi-relay` 落⑤级——实测场景红）+
#214 渲染差异面（fill-rule 契约全枚举红——372 键渲染根节点 null 属性）+ 全量收录
面（372 键计数红 / slug 自键红 / opencode-baseten 红）/ 完整性面（词表 354/353 红 /
glyph 可达红 / 最长匹配 ai21 红）；28 绿 = 既有 provider-icon 族零回退基线。
**收工全绿**：三文件 45/45 ✓。

**新例 18（provider-icon-registry.test.ts——挂载口径 = 族同链路 ChatPanel.getHtml
→ jsdom → 冻结入口直载；P-18 字面锚 372/354/353/351）**：
- #214 ①收录 5 例（键数 372 ≥351 / 9 枚跳过零注册 / pi KnownProvider 精确面扩大
  [opencode/baseten] / slug 自键与 provider 键同 glyph 单源共享 / 同字面键冲突
  provider 映射优先）；
- #214 ②渲染契约 2 例（全 372 键渲染根节点 fill-rule=evenodd 枚举 / 受影响 glyph
  形态保真 + ⑤级兜底面零牵连）；
- #215 ①完整性 4 例（词表计数 / 词级全枚举③级命中 + 键级④级全枚举 + ③∪④可达
  兜底 / 自键抽样 + 特判五词 / 别名面④级同源派生）；
- #215 ②实测场景 2 例（中转 provider + 模型名品牌词不落兜底 / 底部钮 ref 串消费面
  同链同果含 fill-rule）；
- #215 ③最长匹配 3 例（④级 ai21 / ③级 ai21+ai2 / 同输入确定性）；
- #215 ④零回退 2 例（别名特判族在位 + 8 词模型名级行为）。

**改锚 2 处（既有例语义升级——改锚理由留痕）**：
- `provider-brand-icons.test.ts` ①「未收录 provider 零注册」：baseten/opencode 移出
  清单（上游 mono glyph 存在，#214 全量收录经 slug 自键注册——改锚对面断言
  `PROVIDER_ICONS.baseten/opencode` 已定义；ant-ling/radius/typesafe/opencode-go/
  my-custom/mystery-upstream 保持零注册）；
- `provider-icon-chain.test.ts` ②「变体族收敛」：grok 段重锚——`My-GROK_Lab`/
  `grok-lab` 别名特判归族 xai 保持（收敛语义），新增 `grok` 精确形态 → slug 自键
  `grok` 专属 glyph 断言（#214 键空间面行为升级——Grok glyph ≠ xai 归族，556/172
  字符 d 序列互异亲证）；bigmodel.cn 段保持。

## §3 变异自证（P-10 三向红点 + sha256 双核证还原）

变异协议：/tmp/mut-backup 三文件备份 + pre-mut.sha256 → 变异 → 定向跑红 →
还原（脚本 cp 还原 / 产物**重生成**还原）→ sha256 前后核证 + 定向复绿。

| 变异 | 变异点 | 红点（定向跑） | 还原核证 |
|---|---|---|---|
| **① 收录逻辑回退 27 枚** | `gen-provider-icons.mjs` passers = 选型 slug 全集（发现循环摘除） | 生成输出 50 键/27 glyph；`provider-icon-registry` **7 红**（键数 372 / slug 自键 / pi 精确面 / 同 glyph 共享 / 同字面冲突 / 词表计数+枚举 / 抽样） | 脚本 cp 还原 + 重生成：产物 sha256 = 88b7df04… ✓；18/18 复绿 ✓ |
| **② fill-rule 摘除** | `providerIconView.ts` buildProviderIconNode fill-rule setAttribute 删除 | `provider-icon-registry` **3 红**（全枚举契约[ace 首键即 null]/ 受影响 glyph 形态 / ⑤级零牵连对偶面） | 文件 cp 还原：sha256 = 0845fc60… ✓；18/18 复绿 ✓ |
| **③ 完整性断言摘除 + 删词变异** | (a) `gen-provider-icons.mjs` 派生循环摘除 → 生成期完整性断言 throw（**fail fast 红亲证**：`MODEL_BRAND_WORDS 完整性断言失败：契约通过 slug 无词…` exit 1，产物未被覆写 ✓）；(b) 生成产物 MODEL_BRAND_WORDS `kimi` 词条手删（漂移模拟） | (b) `provider-icon-registry` **3 红**（词表计数 353≠354 / `kimi ③级应命中品牌 glyph: letter≠glyph` / 中转场景 `custom-relay≠kimi`——#215 兑底锄） | 脚本还原 + 产物重生成：sha256 = 88b7df04… ✓；三文件 45/45 复绿 ✓ |

## §4 门禁数字（自测全绿交付）

- **typecheck**：`tsc --noEmit` = **0 错误** ✓（新 349 常量全引用零死码——同字面吸收
  2 枚不产出，noUnusedLocals 面）。
- **build（体积亲证）**：`npm run build` ✅——media/main.js = **1,534,401 B →
  2,110,488 B（+576,087 B / +37.5%）**（esbuild 内联口径保持——零 CDN 零运行时拉取
  零增量加载面；源增量 = providerIcons.ts 35.3KB → 620,424 B）。体积复核注记：超
  ~500KB 预算口径约 15%（351 枚 d 串为规格性内容面——#214 全量收录验收 ① ≥351 与
  体积取舍冲突时收录优先[正文方案 4「体积预算已放宽」]；如实披露供预算复核）。
- **verify:unit**：**126 文件 / 1756 例全绿**（基线 125/1738 + 新文件 1 + 新例 18
  ——`test/unit/provider-icon-registry.test.ts`）。
- **verify:integration**：**8 文件 / 48 例全绿**（与基线一致；本跑零 flake——已知
  预存 flake 四判据定性面未触发，实跑留痕）。
- **生成器幂等**：双跑 sha256 恒定（88b7df04b1c7d277cd4c656654440d49f90788594a689
  a5785dbf01ac9d82970）✓；生成输出：`372 registry keys (39 provider + 333 slug
  self-keys) / 349 distinct glyphs / brand words 354 (8 special + 346 derived) /
  aliases 353 (343 derived)`；`mono base contract: 351/360 pass; skipped 9:
  amdradeoncloud, cogvideo, cogview, cybercut, lobebase, lobehub, lobot,
  openclaw, poolside`。

## §5 收工清单与断点

**收工写域（7 文件——与派发令写域逐字一致）**：§0 写域亲证清单（5 改 2 新建）；
**零 git 写**（status/diff 只读；无 commit/tag/branch/stash）；**平台写零**（.env
未读；MCP/CPU 压力 worker 未用）；`.gitignore` 零触碰。

**两 Issue 实现摘要**：
- **#214**：生成脚本发现式全量收录（351/360——9 枚契约失败跳过+清单留痕）；键空间
  372 键/349 glyph（39 provider 优先 + 333 slug 自键直入）；渲染层 fill-rule=evenodd
  补齐 + 生成期 fill-rule 断言双面（342 evenodd 声明族与源一致——qwen/perceptron
  两枚实测形态差兜回；9 枚无声明族双规则零差异亲证）；幂等双跑恒定；体积 620KB/包
  +576KB 如实披露。
- **#215**：品牌词表 354 词（8 特判保留 + 346 slug 派生——键名字面）+ 别名表 353 词
  同源派生分轨；生成期完整性断言（词表键集 ⊇ 图标键全集，双表对称 fail fast）+
  产品面枚举/抽样双保险；多词命中最长匹配优先（表序兜底）；实测中转场景
  （custom-relay + deepseek/kimi 模型名）③级命中品牌 glyph 不落兜底字母——红先→
  绿兑现。

**断点**：无（窗口内闭环；栅格实测脚本为 /tmp 一次性分析件不入库——方法论与数字
留痕于 §1/本单，可复现口径 = 逐 path 交叉奇偶 vs 缠绕数 192×192）。

**移交注记**：体积预算复核面（620KB 产物/+576KB 包增量 vs ~500KB 定夺口径——超约
15%，#214 正文方案 4 已预留「随体积预算复核」）；上游 9 枚无 fill-rule 声明 slug 的
evenodd 横幅应用经双规则栅格零差异亲证（未来依赖升级新增该形态族时生成期断言不
拦截——缺省即通过，风险面 = 上游显式 nonzero 声明会 fail fast 拦截 ✓）。
