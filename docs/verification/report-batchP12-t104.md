# 独立核验报告 ｜ 009fcd2（#207 滚动条药丸，TASK-104）｜ 批 P12 r50（fresh context）

> **核验角色**：独立核验 Agent（fresh context——与研发/总调度零共享上下文）。**核验对象**：交付提交 `009fcd2`「feat(ui): #207——批 P12 全站滚动条药丸统一+转录悬停显形(TASK-104)」（tag `ready-for-verify-r50`，annotated 双证亲证——主仓+克隆 `git cat-file tag` 同指 `009fcd209439326875e8e93ad84039e209f4acef`，type=commit，tagger 总调度 Agent）；基线 = `4fb8e12`（009fcd2^，`git log` 亲证父提交）。**规格权威** = Issue #207 正文（匿名 REST 亲取，HTTP 成功，state=open——修订版正文：12 滚动面审计表 + 七方案 + 修订版六条验收，全文亲读）；任务单 `docs/tasks/TASK-104-batchP12-scrollbars.md` 仅作待核验声明清单（不采信）；残差口径 = `docs/verification/report-batchP11-t103.md` 尾注观察项 10 之 ①②。
> **执行环境**：`/tmp/sdysyhj-verify-r50/repo`（`git clone --no-hardlinks` 主仓 → `git checkout ready-for-verify-r50`，HEAD=009fcd2 亲证）+ `npm ci --prefer-offline --no-audit --no-fund` rc=0（首跑成功零重试；allow-scripts 2 包 warn 非错）。全部测试/变异在克隆内执行；主仓 `/data/workspace/Sdysyhj` 全程只读（唯一产物 = 本报告；现时 `git status --short` = 仅 ` M .gitignore` 预存态，与本交付无关——diff 零卷入亲证见 §B）；未读 `.env`；禁 CPU 压力 worker；禁 MCP；未用 git stash（变异 = /tmp 备份 → 变异 → `node esbuild.mjs` 重生成 → 定向跑红 → `cp` 还原 + build + `sha256sum -c` 核证「成功」×5 文件 ×5 轮）。

---

## 总结论：**PASS（无保留放行）**

**判据**：Issue #207 修订版六条验收逐项代码事实亲读成立（①全局药丸规则锚四件套 + 12 滚动面覆盖论证 = 全局零前缀选择器语义 + 逐面滚动前提断言逐面在位；②转录三态类切换事件驱动 + 规则锚；③机制接线 + 类下三档色；④gutter 语义原值原位零改动 + 四簿回归锚全绿；⑤三发现注记锚双面[测试头注 + 模块头注]被断言锁定；⑥button 部件显式归零规则锚）；五门禁净态全绿（tsc 0 / build ✅ 4448 行含守恒与新鲜度[构建后 status 空 + sha256 `dacb0ad5…` 与提交态一致] / unit **123 文件 1687 例**[= 基线 122/1674 + 新簿 1 文件 13 例恰增] / integration **48 例 ×2 轮全绿**[预登记 flake 签名本轮零出现，无需四判据定性] / audit 0）；写域对账 = **11 文件（8 M + 3 A，name-status 亲证）**与任务单 §6 写域逐条吻合、与派发令「11 文件 = 8 M + 3 A」**逐字一致**；越域零容忍亲证 = `git diff 4fb8e12..009fcd2 -- src/ webview/render/` = **0 行**、`.gitignore` 零卷入（空 diff 亲证）；styles 守恒 = **12 模块拼接 sha256 逐字节同一**（`dacb0ad5…`，python 双侧比对 == True）；split-guard **7/7 绿** + 四面 pin 重锚（MAIN_TS 2928 / TOTAL 5860 / STYLES 4448 / STYLE_MODULES_PINNED 尾位 +102）归因注记在案；**红先义务获时光复现亲证**（基线 4fb8e12 检出 + 新簿拷入盲跑 = **恰 11 红 / 2 绿**——与任务单 §4 自述「11 红 / 2 绿（2 绿 = 逐面滚动前提 + gutter 原值）」逐字逐例吻合；达「时光复现亲证」级）；**变异自证四向全咬合**（研发三向红 **×1/×2/×4 逐例精确复现**——含 MUT-③ 注释面咬合实证[块内注释字面仍在而四簿全红 = 新锄确断言规则本体] + 自创 Firefox @supports 兜底摘除向红 ×1）；P11 残差两项处置亲核（①泳道 15→6px 半宽数学亲算 7.5→3px 收敛论证成立、剩余 ~3px 接受登记 + MANUAL 复核标记合理；②胶囊时效修 = main.ts 净 +1 亲证 + 事件驱动断言红先咬合）。**本核验未发现实现缺陷**；文字级观察项 6 项如实登记（见尾注），均不影响结论。

---

## §A 门禁净态（全部亲跑，克隆 009fcd2 tag 检出态）

| 门禁 | 命令 | 亲跑结果 | 研发自述 | 一致性 |
|---|---|---|---|---|
| typecheck | `npx tsc --noEmit`（= package.json `typecheck` 脚本口径） | ✅ 零输出 0 错（rc=0） | 0 错 | ✅ |
| build | `node esbuild.mjs` | ✅ esbuild 完成 rc=0（media/main.css 94.7kb 等）；styles.css 重生成 **4448 行**；**构建后 `git status --porcelain` = 空**（重生成产物与提交版逐字节一致——新鲜度独立初证，sha256 `dacb0ad5…` 见 §F） | ✅（4448 行） | ✅ |
| unit | `npx vitest run test/unit` | ✅ **123 文件 / 1687 例全绿**（55.53s；= 基线 122 文件 1674 例[r49 亲证口径] + 新簿 1 文件 13 例——增量恰 13 亲数） | 123 文件 1687 例 | ✅ |
| integration | `npx vitest run test/integration`（×2 轮） | ✅ **8 文件 / 48 例 ×2 轮全绿**（两轮均全绿——预登记 flake 签名[ui-golden-dom golden-timing-interpolate「外部修改横幅 toast waitFor 超时」族]本轮零出现，无需四判据定性，如实留痕） | 48 例全绿（研发轮亦未触发 flake） | ✅ |
| audit | `npm audit --no-fund` | ✅ found 0 vulnerabilities（rc=0） | 同 | ✅ |

## §B diff 写域对账（`git diff 4fb8e12..009fcd2 --stat`：11 文件，678+/8−）

实际改动（name-status 亲证）：**A×3** = `webview/styles/scrollbars.css`（**102 行亲数**，新跨切模块）/ `test/unit/scrollbar-pill-batchP12.test.ts`（295 行 13 例新簿）/ `docs/tasks/TASK-104-batchP12-scrollbars.md`（151 行任务单）；**M×8** = `esbuild.mjs`（STYLE_MODULES 增项 + 11→12 注记重锚）/ `webview/styles/styles.css`（生成物 **+102/−0：4346 → 4448 亲数**）/ `webview/main/composerLayout.ts`（**+14/−1 净 +13：206 → 219 亲数**——⑦域接线+头注）/ `webview/main.ts`（**+1/−0：2927 → 2928 亲数**——残差②单行）/ `test/unit/webview-split-guard.test.ts`（四面 pin 重锚）/ `test/unit/control-shape-unify-batchP1.test.ts`（999px census 5→6）/ `test/unit/visual-spacing.test.ts`（census 5→6）/ `test/unit/composer-float-batchP11.test.ts`（gutter 锚剥注释改锄）。

与任务单 §6 写域清单逐条对读：**吻合无越域**（实际写域 ≡ 声明写域，含 8 M + 3 A 计数）。**越域零容忍亲证**：`git diff 4fb8e12..009fcd2 -- src/ webview/render/` = **0 行**（亲跑输出空）；`.gitignore` 零卷入（`git diff 4fb8e12..009fcd2 -- .gitignore` = 空）；禁域模块（messages.css/composer*.css/headerMenus.css/inputFace.css 等 11 既有模块）均不在 diff 文件清单（任务单「禁域保持」声明与 diff 文件集一致）。**注**：主仓工作树现时 ` M .gitignore`（`demo/` 行追加密缺尾换行）为批前预存本地态——P11 任务单 §6 已留痕「批前预存零触碰」，本核验 diff 亲证其确不在交付面（沿 r49 观察项 ① 口径登记，非缺陷）。

## §C 药丸规则本体走查（scrollbars.css 全文亲读 102 行，file:line）

| 规则面 | 代码事实（scrollbars.css file:line） | 核验结论 |
|---|---|---|
| 全局 6px 双轴 | :34-37 `::-webkit-scrollbar { width: 6px; height: 6px }`——选择器**零元素前缀**（对全部滚动面无一例外生效） | ✅ |
| 透明轨道 | :40-42 `::-webkit-scrollbar-track { background: transparent }` + :43-45 corner 同透明（双轴交汇零脏块） | ✅ |
| inset 描边三件套 | :58-63 `::-webkit-scrollbar-thumb`：`background: color-mix(in srgb, var(--sd-fg) 26%, transparent)` + :60 `border: 1px solid transparent` + :61 `background-clip: padding-box`——**数学亲算：视觉宽 = 6 − 2×1 = 4px 居 6px 泳道内**（inset 描边语义成立）+ :62 `border-radius: 999px`（全圆角药丸） | ✅ |
| thumb 三档色 | :59 基档 26% / :65-67 `:hover` 44% / :69-71 `:active` 58%——fg color-mix 单源三档单调递增（26→44→58）亲算无档序错置 | ✅ |
| button 部件显式归零 | :49-54 `::-webkit-scrollbar-button { display: none; width: 0; height: 0 }`——「带上下箭头的框」任何形态复活即红（验收 6 规则锚；自定义 webkit 规则全量接管本身即淘汰按钮组，显式归零 = 防回潮双保险） | ✅ |
| Firefox 兜底 | :98-101 `@supports not selector(::-webkit-scrollbar) { * { scrollbar-width: thin } }`——标准属性**仅驻本分支** | ✅ |

**12 滚动面覆盖论证（亲列亲证）**：覆盖机制 = 全局零前缀选择器语义覆盖（非逐面特例——12 面零逐模块改，与任务单「零逐模块改」声明一致）；逐面滚动前提（overflow auto/scroll 规则在位）逐面亲核：

| 滚动面 | 规则位置（file:line 亲读） | 轴 |
|---|---|---|
| `#app-shell` | headerMenus.css:10-27（:22 `overflow-y: auto` + :20 gutter，103 唯一滚动容器） | y |
| `#input` | composer.css:213（`overflow-y: auto` 在位） | y |
| `.cmd-menu` | composer.css:406 | y |
| `.model-menu` | composerInteractions.css:73 | y |
| `.sessions-menu` | headerMenus.css:82 | y |
| `.thinking-text` | messages.css:431-436（`overflow-y: auto` + max-height token 320px 上限内滚） | y |
| `.toolcard-args` / `.toolcard-output` | messages.css:284-296 共享组块（`.thinking-text, .toolcard-args, .toolcard-output`——`overflow-x: auto` mono 基底） | x |
| `.toolcard-diff` | toolcardsTyped.css:125 | x |
| `pre code.hljs` | syntaxTheme.css:47 | x |
| `.shell-result-output` | shellPassthrough.css:140 | x |
| `#errors` | messages.css:716（`overflow-y: auto` 亲读） | y |

12 面与 Issue #207 审计表逐面 1:1 吻合（工具卡 args/output 两面共享一组块——测试以组块锚承载，§①断言面同口径）。新簿 ② 逐面断言 + 组块锚全绿（包含于 §A 1687 例）。

**发现①互斥亲证**：全仓 grep `scrollbar-width|scrollbar-color`（webview/src 全 CSS+TS）——**唯一规则命中 = scrollbars.css:100（@supports not 分支体内）**+ 其拼接副本 styles.css:4446；分支外零出现（scrollbars.css:17-18 为模块头注释字面，非规则）。既有模块（messages/composer/headerMenus 等 11 模块）零 `scrollbar-width`/`scrollbar-color`/`::-webkit-scrollbar` 命中（grep 亲证——审计前提复核成立：批前基线本就零混设，无需清零动作的「零动作留痕」处置自洽）；`::-webkit-scrollbar` 伪元素全仓唯一驻 scrollbars.css（+拼接副本）。新簿 ② 互斥扫描断言（分支外零出现即红）+ 单驻守卫断言（11 模块零 scrollbar 规则）在位——回潮即红。

## §D 转录悬停显形机制（file:line）

- **默认隐身**：scrollbars.css:77-79 `#app-shell::-webkit-scrollbar-thumb { background: transparent }`——thumb 透明（几何/泳道占位保持，非 display/width 归零——隐身态仍可拖拽口径注记在案）。
- **类下三档色**：:84-86 `#app-shell.sb-show::-webkit-scrollbar-thumb` 26% / :88-90 `:hover` 44% / :92-94 `:active` 58%——ID+类特异度显式齐备（全局 thumb 三档于此面特异度不足，类下三档显式复现——与全局档值逐一相等亲证）。
- **JS 接线（双向）**：composerLayout.ts:143-144 `shellScrollEl.addEventListener("mouseenter", … classList.add("sb-show"))` / `("mouseleave", … classList.remove("sb-show"))`——加摘类两向接线在位（:137-145 ⑦域；:18-23 模块头职责清单⑦行同步增补）。**main.ts #207 主面净增 0 亲证**：main.ts 全 diff = 单 hunk +1 行（numstat +1/−0）= :898 `updateComposerRunVisuals();`（残差②收口，§G-②）——#207 的 sb-show 接线零驻 main.ts（归 composerLayout ⑦域，任务单 §2 定夺留痕与实况一致）。
- **机制断言（jsdom 事件驱动）**：新簿 ③ 三态测试（未悬停无类 → mouseenter 加类 → mouseleave 摘类复隐）+ 接线源锚 + 发现③防回潮锄（规则面 `:hover::-webkit-scrollbar-thumb` 形态零出现——剥注释面扫描）全绿。

## §E gutter 语义保持

- **原值原位亲证**：`scrollbar-gutter: stable` 规则本体 = headerMenus.css:20（#app-shell 块内）——基线 4fb8e12 与交付 009fcd2 `git grep` 同线同值**零改动**（headerMenus.css 不在本批 diff 文件清单，§B 佐证）；拼接副本 styles.css:2804 同原值原位。**口径注记（如实登记，见尾注②）**：Issue #207 正文与 TASK-101 自述「两处」——实际源模块规则 = **1 处**（headerMenus.css:20）+ 生成物拼接出现 1 处（styles.css:2804，同一规则的字节副本）；「两处」计数口径最合理解释 = 两文件出现（或规则+块内注释字面），**原值原位、零语义改动**的核验结论不受影响。
- **既有 gutter/文本列零跳变测试保持绿**：layout-chain-guard（:49 剥注释面 + :73-80 gutter 三件套断言）/ inline-code-overflow-batchP1（:37 `execRules` 剥注释 + :97-102 断言）/ composer-float-batchP11（本批改锄剥注释——§§见下）/ 新簿 ④ 两例——四簿全绿（含于 §A 1687 例 + §H MUT-③ 变异面四簿独立咬合佐证）。

## §F split-guard 四面 pin 重锚 + 拼接守恒

| 面 | 基线 | 交付 | 亲证 |
|---|---|---|---|
| MAIN_TS_LINES | 2927 | **2928** | split-guard pin 行【批 P12 重锚（TASK-104/#207）】归因注记在位（2927→2928：残差② +1；207 主面零驻 main.ts 归因留痕）；`wc -l` 亲数 2928 ✓ |
| EXPECTED_SPLIT_TOTAL_LINES | 5859 | **5860** | pin +【批 P12 重锚】注记（净增 1 = main.ts +1；composerLayout +13 不入算式——新功能域非纯搬迁 #202/#204 先例口径注记在案）✓ |
| ORIGINAL_STYLES_CSS_LINES | 4346 | **4448** | pin +【批 P12 重锚】注记（+102 scrollbars.css 入族，其余 11 模块零演化）；`wc -l` 亲数 4448 ✓ |
| STYLE_MODULES_PINNED | 11 项 | **12 项** | 新增 `["scrollbars.css", 102]` **尾位**（数组末项——与 esbuild STYLE_MODULES 拼接序一致定夺）；esbuild.mjs STYLE_MODULES 数组增 `"webview/styles/scrollbars.css"` **尾位**（末项）+「域模块 11 件→12 件」注记重锚亲读 ✓ |

- **拼接守恒（逐字节亲证）**：python 按 STYLE_MODULES 12 模块序拼接 → 与提交版 styles.css **byte-identical（== True）**；sha256 concat = file = `dacb0ad5e5fdbea8b20ce42bda2729719e96d847589c09a7207ee8afe400f4f7` 双侧同值；尾段 = 新 scrollbars.css 段（+102 行增量即其本体）。构建后 status 空（新鲜度，§A）。
- **split-guard 7/7 绿**（独立定向复跑亲证 rc=0）；tag 自述「守卫+药丸簿 20/20」= 7 + 13 吻合亲证。

## §G P11 残差两项收口核（r49 尾注观察项 10 ①②）

- **①半沟槽 ~7.5px → ~3px 收敛复核**：**数学亲算成立**——r49 登记口径 = 经典滚动条环境 gutter 泳道宽 ~15px（原生经典）→ 本批全局 webkit 自定义 6px；内容盒中心（让位 gutter）与 ICB 视口中心（#204 已定 `left:50%` 口径）的错位 = 泳道半宽：15/2 = **7.5px** → 6/2 = **3px**——收敛论证算术自洽。剩余 ~3px 定性 = 结构性下限（CSS 无「gutter 有无」探测通道——overlay/经典环境不可条件分支；进一步收口需翻 #204 已定居中口径 = 不适用）——**接受残差移交 + MANUAL 真机像素复核标记**（低于感知阈 3px 的定性判断 + overlay 环境分布问题，jsdom 无渲染不可亲证——任务单 §5-① 与 §4 MANUAL 项同口径，处置合理，如实留痕待定性面）。
- **②胶囊时效修链路亲读**：main.ts:898 `refreshHeader`（model_info 权威路径——:893-897 上下文亲读：model_info 到达 → 乐观链清空 → renderModelDisplay → **本批新增 updateComposerRunVisuals()**）；既有 import 链（:78）零新增。**红先咬合证据**：新簿 ⑤ 事件驱动断言（run_state starting 胶囊隐 → model_info 后达 → `goal.textContent === "prov/echo-x"` 即时显形 → idle 复位）——基线时光复现中该例红（§I 11 红之一）、交付态绿（链路修复实证）；原弱时效（setRunState 单点重聚 :985 既有调用保持——P11 面）迟至下一 run_state 的缺陷面被本修收口。

## §H 变异自证（P-10——全部克隆内：/tmp/sdysyhj-verify-r50/mut-backup 五文件备份 + sha256 manifest → python 精准变异 → `node esbuild.mjs` 重生成 → 定向跑 → `cp` 还原 + build + `sha256sum -c` 核证）

| # | 变异形态 | 定向跑结果 | 复现研发自述 |
|---|---|---|---|
| MUT-① | 摘全局药丸占宽（scrollbars.css `::-webkit-scrollbar` 删 width/height 两声明，规则块保留） | **红 ×1**：「全局 ::-webkit-scrollbar 6px 双轴占宽——药丸宽度单源」（13 例中恰 1 红） | ✅ 红 ×1（6px 双轴占宽锚——逐例对位） |
| MUT-② | 摘 sb-show 接线（composerLayout.ts 删 mouseenter/mouseleave 两监听行） | **红 ×2**：「三态机制断言（事件驱动）」+「接线源锚：composerLayout 持 mouseenter/mouseleave 切类接线」 | ✅ 红 ×2（三态事件驱动 + 接线源锚——逐例对位） |
| MUT-③ | 摘 gutter（headerMenus.css #app-shell 块删 `scrollbar-gutter: stable;` 规则行——**块内含该字面的注释原样保留**） | **红 ×4（四簿各一）**：scrollbar-pill ④「#app-shell overflow-y:auto + scrollbar-gutter:stable 原值在位」+ inline-code-overflow ②「overflow-x 兜底 + overflow-y 唯一滚动语义」+ composer-float「恒可见：absolute 视口底锚」+ layout-chain-guard「#app-shell 统一滚动容器三件套 + gutter」 | ✅ 红 ×4（layout-chain ① + inline-code-overflow ① + composer-float ②[改锄后咬合] + 本簿 ④ gutter 回归——逐簿逐例对位） |
| MUT-④（**自创**） | **Firefox @supports 兜底分支摘除**（scrollbars.css 删 :98-101 整分支） | **红 ×1**：「【发现①互斥红线】scrollbar-width/color 唯一出现区 = Firefox 兜底分支（分支内 thin 兜底在位）」——兜底断言独立咬合 | 自创（派发令建议向「Firefox @supports 分支摘除[兜底断言红]」采纳并咬合） |

**MUT-③ 注释面咬合专项复核（派发令特别要求）**：变异后 #app-shell 块内注释字面 `scrollbar-gutter:stable 常驻滚动条空间`（headerMenus.css:17）**原样在而四簿全红**——实证四簿锄面均断言**规则本体**而非注释字面（剥注释实现逐一亲读：layout-chain-guard :49 `cssRules = css.replace(/\/\*…/)` / inline-code-overflow :37 `execRules` 同剥 / composer-float 本批改锄 `cssRule(css.replace(/\/\*…/), "#app-shell")`——diff 亲读 / scrollbar-pill `cssRules = stripComments(css)`）——研发披露「变异③曾咬出注释面假绿→改锄剥注释规则本体」的改锄形态**独立复核成立**（假绿路径已被封死）。

**还原核证**：每向变异后 `cp` 备份还原 + `node esbuild.mjs` 重生成 + `sha256sum -c` = 五文件（scrollbars.css/composerLayout.ts/headerMenus.css/styles.css/media/main.css）全「成功」（`1f94fc25…`/`b1bd6140…`/`dbd52064…`/`dacb0ad5…`/`4f4a4468…` 前后同值 ×5 轮）；终局：新簿 13/13 复绿 + split-guard 7/7（定向复跑）+ `git status --porcelain` = 空 + styles.css sha256 = `dacb0ad5…`（提交态一致）。

## §I 红先证据核验（时光复现亲证）

**方法**：克隆内 `git checkout 4fb8e12`（基线检出，HEAD 亲证）→ 新簿自 /tmp 拷入（tracked 随检出移除，拷回即实现前盲测态）→ `npx vitest run test/unit/scrollbar-pill-batchP12.test.ts` → 删除拷入件 → `git checkout ready-for-verify-r50`（HEAD=009fcd2 复证，status 干净 0 条目）。

**结果**：**恰 11 红 / 2 绿**（13 例）——红面逐例：①全局药丸四例全红（6px/透明轨道/三档色+inset 描边/button 归零——基线零规则）+ ②互斥扫描红（兜底分支缺失）+ 单驻守卫红（scrollbars.css 不存在，read 抛错）+ ③规则锚/三态事件驱动/接线源锚三红（零规则零接线）+ ④跨切模块零 gutter 断言红（模块不存在）+ ⑤胶囊即时重聚红（refreshHeader 未接 updateComposerRunVisuals）；**2 绿 = 「逐面滚动前提在位」+「#app-shell overflow-y:auto + scrollbar-gutter:stable 原值在位」**——与任务单 §4 自述「11 红 / 2 绿（2 绿 = 逐面滚动前提 + gutter 原值——既有回归面基线即绿）」**逐字逐例吻合** ✓。

**定性**：单提交交付形态历史时序不可独立取证，但本复现达「**基线检出 + 新测试文件时光复现**」级（11 红与自述留痕逐字命中）——**强于「自述+变异等效佐证」线**（r49 §I 同构口径）；时序本身仍留待定性（尾注⑤）。

## §J 999px census 重锚 ×2 簿（改锚面语义核）

- `test/unit/control-shape-unify-batchP1.test.ts`（:78）：`toHaveLength(5)` → **`toHaveLength(6)`** + 【批 P12/#207 重锚】注记（「滚动条 thumb 药丸入族——scrollbars.css 全局 thumb 全圆角」归因）；原 P11 注记保留。
- `test/unit/visual-spacing.test.ts`（:172）：`toBe(5)` → **`toBe(6)`** + 同归因注记；原 #86/#186 例外口径注记零触碰。
- **断言强度不降亲证**：两簿均保持**精确计数等值断言**（仅数值 5→6 随实现增量更新 + 归因注记），无断言弱化、无 toBeGreaterThan 类放水形态；增量归因 = scrollbars.css:62 全局 thumb `border-radius: 999px` 入族（与 census 口径吻合，第 6 员正是本批新面）。两簿全绿（含于 §A）。

---

## 尾注（发现/偏差/待定性——如实全列）

**发现汇总**：**无实现缺陷发现**（未发现验收标准域或真实用户路径缺陷；#207 六条验收规格面逐项代码事实成立 + 四向变异咬合 + 守恒/守卫/红线全过 + 红先时光复现逐字命中）。

**观察项/偏差（非缺陷，如实登记）**：
1. **主仓 `.gitignore` 预存 ` M` 态**（核验时点 `git status --short` 唯一项，`demo/` 行追加）——与本交付无关（diff 零卷入亲证 §B），沿 r49 观察项 ① 口径登记。
2. **「两处 gutter」计数口径注**：Issue #207 正文与 TASK-101 自述「`scrollbar-gutter: stable` 两处语义保持」——实际源模块规则 = **1 处**（headerMenus.css:20）+ 生成物拼接出现 1 处（styles.css:2804，同一规则字节副本）。「两处」最合理解释 = 两文件出现（或规则 + 块内注释字面提及）；**原值原位零改动**亲证成立，核验结论不受影响（派发令 §E「两处原值原位」按此口径达成）。
3. **像素级验收面 = MANUAL 移交（任务单 §4 末段同口径，处置一致）**：Issue 验收 1「占宽 6px 像素级」与验收 2「三态亮像素扫描」（TASK-097/101 实测方法）——jsdom 无渲染引擎不可亲证；本核验以规则源码锚 + 逐面滚动前提 + 类切换事件驱动三态断言承载（机制与形态面等效断言），真机像素复核 = MANUAL 项如实登记移交。
4. **overlay 环境行待定性**：macOS 默认 overlay 滚动条环境下自定义 webkit 滚动条是否转 inline 渲染（影响残差① ~3px 的环境分布）——任务单 MANUAL 项登记，本核验无法在 jsdom 定性，如实移交（Chromium 桌面经典环境结论不受影响）。
5. **红先时序待定性**：单提交交付形态历史时序不可独立取证；本核验以时光复现 11 红/2 绿（逐字逐例命中自述）补强至「时光复现亲证」级，时序本身仍留待定性（不影响已断言红面成立）——r49 尾注 ⑦ 同构口径。
6. **integration flake 零出现**：本核验环境 2 轮 integration 全绿（研发轮亦未触发）——预登记 flake 签名本轮零出现，无需四判据定性（与 r49 环境零出现同口径，负载敏感特性如实留痕）。

**待定性汇总**：③（真机像素面——MANUAL 移交口径在案）/ ④（overlay 环境行）/ ⑤（红先时序）——均不影响验收标准已断言面的成立；② 为口径注记非待定性。

**结论重申**：**PASS（无保留放行）**。Issue #207 修订版交付实质成立：全局 6px 药丸（透明轨道 + inset 描边三件套数学亲算 + 全圆角 + fg color-mix 三档色 26/44/58 + button 部件显式归零）以零前缀选择器覆盖 12 滚动面（逐面滚动前提亲证 + 发现①互斥红线全仓扫描成立——标准属性唯一驻 @supports 兜底分支）+ 转录悬停显形类切换机制（默认透明 → sb-show 三档 + mouseenter/leave 双向接线 + main.ts 207 主面净增 0 亲证）+ gutter 语义原值原位（四簿剥注释锄回归全绿）+ styles 守恒（12 模块拼接 sha256 逐字节同一）/split-guard 7/7/四面 pin 重锚归因在案 + 999px census 5→6 强度不降 + P11 残差两项收口（泳道半宽数学成立 + 胶囊时效修单行亲证红先咬合）；五门禁全绿（123/1687、48/48×2、tsc 0、audit 0、build 新鲜度）+ 写域 11 文件（8 M + 3 A）对账零越域 + 变异四向咬合（研发三向 1/2/4 逐例精确复现含注释面假绿封死实证 + 自创兜底摘除向红）+ 红先时光复现 11 红逐字命中；无实现缺陷，观察项 6 项如实登记均不影响结论。#207 滚动条药丸批次交付验收通过，批 P12 收官。

**实际用时**：约 45 分钟墙钟（预算 60 分钟；含 npm ci、五门禁 + integration 2 轮、11 文件 diff/name-status/numstat 对账、Issue #207 正文 REST 亲取、scrollbars.css 全文 + 12 滚动面逐面 file:line 走查、全仓 scrollbar 四组 grep、四向变异含备份/还原 sha256 ×5 轮核证、基线时光复现 11 红、报告撰写）。
