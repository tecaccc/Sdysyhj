# TASK-112 ｜ 批 P19：中转路由前缀品牌词遮蔽修复——③级扫描末段化（Issue #222，fresh context——60 分钟窗口）

> 来源：Issue #222「[BUG] 中转路由前缀品牌词遮蔽真品牌图标——③级扫描应取模型 id 末段」。
> 正文为权威规格（匿名 REST 亲取：`curl -s --http1.1
> "https://api.github.com/repos/tecaccc/Sdysyhj/issues/222"`，全读）。派发令已定夺修法
> （末段扫描——兼容矩阵 11/11 预验证）与红先义务、P-10 三向变异、门禁数字。执行：研发
> Agent（fresh context；60 分钟预算；无 git commit；无平台写；禁 CPU 压力 worker；禁 git
> stash——变异经 /tmp 备份 + sha256 前后核证还原 §3）。**无断点——窗口内闭环交付**。

## §0 写域亲证 + 编号防撞 + 开工基线

**编号防撞亲证（开工时点，P-21）**：`grep -rn "TASK-112"` 全仓（node_modules 排除）=
**零占用**（grep 退出码 1 亲证）；`ls docs/tasks/` 末位 = TASK-111（batchP18-segmentfix）
——**TASK-112 = 顺延下一号**（无跳号无撞号）。

**开工基线亲证（HEAD = 2dcd88e 时点）**：`git status --short` = 干净工作树（零未提交面）。
前置面亲读：`webview/main/providerIconView.ts`（modelWordHit :117 ③级品牌词扫描——全串
normalizeIconKey 后扫描 / refSeparatorIndex :92 分隔位单源 / providerFromModelRef /
computeProviderIconResolution 五级链序）+ 既有 provider-icon 族三簿（provider-brand-icons /
provider-icon-chain / provider-icon-registry 全文）+ 生成产物 `webview/main/providerIcons.ts`
（MODEL_BRAND_WORDS 行 2640 `magpie: magpie`、行 2572 `glm: zai`——词表实证面）。
**根因复核亲证**：用户真实形态 provider=`magpie` + id=`remote-magpie/ai-token/glm-5.3`
（model_info ref 串经 providerIconNodeFromRef 首段分离后 ③级收到完整 id）在 ③级全串
扫描下 normalize = `remotemagpieaitokenglm53`——P15 词表派生扩容后 `magpie`(6 字) 最长
匹配压制 `glm`(3 字) → magpie 图标遮蔽智谱图标（Issue 正文根因锚与代码逐行对账一致；
kimi 同向 `remotemagpieaitokenkimik27` → magpie 压制 kimi）。P15 前词表 8 词无 magpie
→ 全串唯一命中 glm 正常——**P15（v0.1.72）引入的回归，#139 始在的全串扫描设计缺陷被
词表扩容放大**（Issue 关联链 #139/#215 口径一致）。

**写域（收工态亲证）**：`git status --short` = **1 改 + 2 新建 = 3 文件**：
`webview/main/providerIconView.ts`（modelWordHit 末段化——**仅此函数与其注释**，git diff
亲证 +12/−2 全落位该函数;refSeparatorIndex/providerFromModelRef/upstreamProviderSegment/
级别顺序/缓存面零触碰）✅ / `test/unit/provider-icon-lastseg-batchP19.test.ts`（新建
12 例）✅ + 本单 ✅。**禁面零触碰亲证**：src/**、webview/main.ts、webview/render/**、
webview/styles/**（styles.css 为 build 生成物，重跑 build 后 `git status` 零 M 态——字节
守恒亲证）、package.json 全零改动；git 一切写零操作；零平台写（未触碰 .env）；零 MCP；
零 CPU 压力 worker；零 git stash（变异 /tmp 备份→还原，sha256 前后核证 §3）。
**既有 provider-icon 族零改锚**：三簿夹具全为单段 model 或②级聚合路径（openrouter 三段）
——③级末段化后行为面零交集，45/45 直跑零红亲证（§4），无改锚需要。

## §1 末段取法定夺留痕（任务单授权面——「末段取法你定夺留痕」）

**定夺：`model.split(/[/:]/).filter(段非空).pop()` 形态——取末非空段；全段空（如 `///`）
回退整串**。定夺依据：

| 取法判点 | 定夺 | 留痕 |
|---|---|---|
| 分隔符族 | `/` 与 `:` 双分隔（split(/[/:]/)） | 与 refSeparatorIndex 同分隔符族（任务单口径）——冒号形态（`前缀: model`）与斜杠形态在末段提取面同族；**先于 normalizeIconKey 分段**（/ 与 : 均为规范化删除字符，事后不可再分——实现内注释锚） |
| 末段取「末非空段」而非「split 末元素」 | 非空过滤 | 尾分隔形态 `relay/glm-4.6/` split 末元素 = 空串 → 误判无品牌词落④级；非空过滤取 `glm-4.6` 语义正确 |
| 全段空回退整串 | `segments.length > 0 ? 末段 : model` | `///` 类形态回退整串 → 规范化零长度照旧短路 null——与旧全串扫描同收口语义（无新空串分支） |
| 提取内联于 modelWordHit（不立独立 helper） | 内联三行 | 写域硬边界「仅此函数与其注释」——独立 helper = 函数面新增，超界；内联最小侵入成立 |

**兼容矩阵语义对账（Issue 11/11 逐一）**：用户 glm/kimi 两向（末段 `glm-5.3`/`kimi-k2.7`
→ zai/kimi——路由前缀段不再参与判定）；zai/zhipu/bigmodel 直连（model 部分单段 `glm-5.3`
——末段 = 整串，③级 glm 词命中行为不变）；单段 id（同前）；openrouter 三段（②级聚合
上游面——upstreamProviderSegment 取 model 首段，③级不涉，moonshotai 上游精确命中不变）；
cloudflare 网关 `@cf/zai-org/glm-5.3`（③级扫描对象 `zai-org/glm-5.3` → 末段 `glm-5.3`
→ glm 词——修前全串 `zaiorgglm53` 亦 glm 词表序先命中（glm/zai 等长，字典序 glm 先），
双绿同果 zai）；anthropic 双段（末段 `claude-sonnet-4-5` → claude 词 → anthropic——修前
全串 anthropic(9) 长词胜出，双绿同果）；末段无品牌词 `…/g4.6`（③级 null → ④级 magpie
精确命中——修前③级 magpie 命中，可观测结果同为 magpie glyph，④级语义保持）。

## §2 红先义务留痕（实现前跑红——用户真实形态两向）

**新建 `test/unit/provider-icon-lastseg-batchP19.test.ts`（12 例）实现前定向跑**：
`npx vitest run test/unit/provider-icon-lastseg-batchP19.test.ts` → **4 红 / 8 绿**：
- **红（Issue 根因确定性复现于单测面）**：①用户真实形态 3 例（glm 干净字段面
  expected zai received **magpie** / kimi 干净字段面 expected kimi received **magpie** /
  glm 底部钮 ref 串面 expected zai received **magpie**）+ ③两数据面 kimi ref 复锚
  （expected kimi received **magpie**）——glm/kimi 两向遮蔽形态全红，红先义务满足；
- **绿（8 例）**：②全标准形态兼容矩阵 7 例（zai/zhipu/bigmodel 直连、单段 id、无分隔
  ref 串④级别名面、openrouter 三段 → moonshotai、cloudflare 网关 → zai、anthropic 双段
  → anthropic、冒号分隔族 → zai）+ ③末段无品牌词 g4.6 → magpie + 组头单参面 → magpie
  ——**断言逐一锚定现行为**（修前绿即亲证「与现行为相同」，修后复绿防漂移）。
实现后同文件 **12/12 复绿** + 既有 provider-icon 族三簿（brand-icons/chain/registry）
**45/45 零回退直跑绿**（夹具面零交集亲证 §0——无改锚）。

## §3 P-10 变异自证（≥3 向——/tmp 备份→变异→定向红→sha256 核证还原→定向复绿）

备份锚：`sha256sum webview/main/providerIconView.ts` = `2cce4065…7de84`（
/tmp/providerIconView.p10-bak 副本同值）。每向变异仅手术 modelWordHit 函数体内（写域
边界内），变异后定向跑新簿（③向加跑既有链簿跨簿判别力），还原后 sha256 复核同值 +
定向复绿。

| 变异 | 手术（modelWordHit 内） | 红点（定向跑） | 还原核证 |
|---|---|---|---|
| ① 末段化回退全串（#222 缺陷本体复现） | `const lastSegment = model;` | **4 红 / 8 绿**（①用户真实形态 3 例 + ③两数据面 1 例——magpie 遮蔽全复现） | sha256 复核 `2cce4065…` ✓ 复绿 12/12 |
| ② 末段取首段（末段语义反转） | `segments[0]`（原 `segments[segments.length - 1]`） | **5 红 / 7 绿**（①用户真实形态 3 例[三段 id 首段 = 路由前缀 remote-magpie → magpie 遮蔽] + ②冒号分隔族锚 1 例[首段 ai-token 无词落④级 magpie] + ③两数据面 1 例；单段/品牌前缀双段形态绿——末段取法判别边界互斥自证） | sha256 复核 `2cce4065…` ✓ 复绿 12/12 |
| ③ 品牌词表扫描错位（③级改扫 PROVIDER_ALIASES——词表与扫描级错配） | `longestWordHit(normalized, PROVIDER_ALIASES)` | **3 红 / 26 绿**（双簿：新簿②anthropic 双段兼容矩阵断言 1 红[claude 词在 ALIASES 映射 claude slug 键 ≠ MODEL_BRAND_WORDS 特判目标 anthropic] + 既有链簿「模型名级命中」「#142 DOM 定位」2 例连带红——表错位跨簿击杀） | sha256 复核 `2cce4065…` ✓ 复绿四簿 57/57 |

**变异红数合计：① 4 + ② 5 + ③ 3 = 12 红点**（三向判别力自证——①击杀遮蔽修复本体、
②击杀末段语义、③击杀表-级匹配；锚点例在三向变异下绿红分布互斥，判据边界亲证）。

## §4 写域清单 + 自测数字（自测全绿交付）

- **typecheck**：`npm run typecheck` → **0 错误** ✅（退出码 0）。
- **build**：`npm run build` → esbuild 双入口产出成功（media/main.js + main.css map）✅；
  styles.css 生成物重拼后 `git status` 零 M 态（字节守恒——本批零 CSS 触碰亲证）。
- **verify:unit**：`npm run verify:unit` → **130 文件 / 1817 例全绿**（基线 129 文件/
  1805 例 + 新簿 12 = 1817 ✓ 对账；文件 129 + 1 = 130 ✓）。
- **verify:integration**：`npm run verify:integration` → **9 文件 / 50 通过 + 1
  skip（51）全绿**（基线口径逐一对账 ✓）。**已知预存 flake（ui-golden-dom「外部修改
  横幅」签名——TASK-109/110/111 台账在案）本批跑零出现**（单跑全量一次即绿）；四判据
  定性预登记：①若现签名 = `waitFor 超时：刷新确认 toast`（ui-golden-dom 面）；②复跑即绿
  （定向单跑 + 全量复跑双绿——仅并行负载下偶红）；③写域正交 = 本批改动面
  （providerIconView ③级扫描 + provider-icon 测试）× 该例消费面（宿主 file-watch 轮询 +
  刷新确认 toast）零交集；④预存性 = 前批台账同签名在案（本批改动不涉该链路——grep 亲证
  chatPanel/sessionStore/file-watch 零触碰）。
- **变异红数合计**：12（§3）。
- **门禁运行面**：全部门禁本窗单次全绿，零复跑依赖。

## §5 断点

无——窗口内闭环交付。
