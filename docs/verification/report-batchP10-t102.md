# 独立核验报告 ｜ b5b61ab（#209/#210 字排系统+卡身呼吸，TASK-102）｜ 批 P10 r48（fresh context）

> **核验角色**：独立核验 Agent（fresh context——与研发/总调度零共享上下文）。**核验对象**：交付提交 `b5b61ab`（tag `ready-for-verify-r48`，annotated 双证亲证——主仓+克隆 `git cat-file tag` 同指 `b5b61ab99ff71d8fc821fd378ad597f9fdff24ee`，type=commit）；基线 = `922d90c`（b5b61ab^，`git log` 亲证父提交）。**规格权威** = Issue #209 正文（匿名 REST `curl -s api.github.com/repos/tecaccc/Sdysyhj/issues/209` 亲取，HTTP 200，state=open，12 项 delta 表+实现注意事项+五条验收亲读）+ Issue #210 正文（同法亲取，state=open，三处垂直内距+行盒+形态否决记录+四条验收亲读）；任务单 `docs/tasks/TASK-102-batchP10-typography.md` 仅作待核验声明清单（不采信）。
> **执行环境**：`/tmp/sdysyhj-verify-r48/repo`（`git clone --no-hardlinks` 主仓 → `git checkout ready-for-verify-r48`，HEAD=b5b61ab 亲证）+ `npm ci --prefer-offline --no-audit --no-fund` rc=0（首跑成功零重试；allow-scripts 1 包 warn 非错）。全部测试/变异在克隆内执行；主仓 `/data/workspace/Sdysyhj` 全程只读（唯一产物 = 本报告；现时 `git status --short` = 仅 ` M .gitignore` 预存态，与本交付无关）；未读 `.env`；禁 CPU 压力 worker；禁 MCP；未用 git stash（变异 = /tmp 备份 → 变异 → `npm run build` 重生成 → 定向跑 → 还原，sha256 前后核证「成功」×5 向）。

---

## 总结论：**PASS（无保留放行）**

**判据**：Issue #209 十二项 delta 逐项代码事实亲读成立（每项 file:line + 数学/grep 亲证——①14px 档 round(13×1.08)=14 亲算、④antialiased 源模块恰一处、⑤#87 基座 0.5/synthesis-none 值不变、⑧#192 anywhere 在位、⑪#152 col 规则零触碰、⑫全域 font-size-adjust 零 `.51` 引入逐命中定性）+ Issue #210 三处垂直内距（9/12/8）+ 组卡头同构同步 + 行盒 ≥33 算术锚 + 否决防回潮锚全成立；五门禁净态全绿（tsc 0 / build ✅ 含守恒与新鲜度 / unit **119 文件 1631 例** / integration **48 例**[本环境 7 轮中 4 轮出现同签名红——恰为派发令预登记 flake 签名，四判据定性负载敏感非代码回归；3 轮全量 48/48 + 定向 10/10 双绿] / audit 0）；写域对账 = 任务单 §4 枚举 **11 文件逐一精确吻合**（numstat 亲证：tokens +25/−3 净+22 / messages +137/−19 净+118 / toolcardsTyped +3/−2 净+1 / styles.css 生成物净+141 = 3952→4093）；越域零容忍亲证 = `git diff 922d90c..b5b61ab -- webview/main.ts src/ webview/main/ webview/styles/composer.css webview/styles/composerInteractions.css webview/styles/headerMenus.css webview/styles/inputFace.css` = **0 行**（visualPolish/syntaxTheme 亦零触碰——文件清单面证）；styles 守恒 = 11 模块拼接 `cat|cmp` **逐字节同一 sha256 独立亲证** + split-guard **7/7 绿** + messages.css **795 ≤ 800 红线亲数** + 三 pin 重锚归因在案；**红先义务获时光复现亲证**（基线 922d90c 检出 + 新簿拷入盲跑 = **恰 20 红/5 绿**，红绿分布与任务单 §1 逐例一致——达「时光复现亲证」级，超「自述+变异等效佐证」定性线）；**变异自证五向全咬合**（研发三向 1/2/2 红逐例精确复现 + 自创两向红×4/×1——#192 断行防护摘除向 4 红为「防护保持」的独立锄证）。**本核验未发现实现缺陷**；文字级观察项 4 项如实登记（见尾注），均不影响结论。

---

## §A 门禁净态（全部亲跑，克隆 b5b61ab 检出态）

| 门禁 | 命令 | 亲跑结果 | 研发自述 | 一致性 |
|---|---|---|---|---|
| typecheck | `npm run typecheck`（= `tsc --noEmit`，脚本口径 package.json 亲证） | ✅ tsc 零输出 0 错（rc=0） | 0 错 | ✅ |
| build | `npm run build` | ✅ esbuild 完成（rc=0；dist/extension.js 171.5kb + media/main.js 1.5mb + media/main.css 89.4kb + 双 sourcemap）；**构建后 `git status --porcelain` = 空**（styles.css 重生成与提交版逐字节一致——生成物新鲜度独立初证） | ✔ | ✅ |
| unit | `npm run verify:unit` | ✅ **119 文件 / 1631 例全绿**（rc=0，53.32s；基线 118/1606 + 新簿 1 文件 25 例——增量恰 25） | 119/1631 | ✅ |
| integration | `npm run verify:integration` | **48 例**：7 轮亲跑 = 轮 1/3/6/7 各 47 绿 + 1 红[同签名，见下]；轮 2/4/5 **48/48 全绿**（rc=0）；定向隔离复跑 `ui-golden-dom.test.ts` = **10/10 绿**（rc=0） | 48 例全绿（研发轮未触发 flake） | ✅（flake 频次环境差见尾注①） |
| audit | `npm audit --no-fund` | ✅ found 0 vulnerabilities（rc=0） | 同 | ✅ |

**同签名红四判据定性（P-23 ① 口径——负载敏感非代码回归）**：红例 = `ui-golden-dom.test.ts > golden-timing-interleave > 外部修改横幅出现 → 刷新消失 → 零复发`——`waitFor 超时：刷新确认 toast`（test:105/823，宿主 watcher→toast 时序窗）——与派发令预登记签名**逐字同签名**（轮 1/6/7 红例名+错误文本逐字亲证）。四判据：① 同例（同文件同用例同超时形态）✓；② 顺序全量复跑绿（轮 2/4/5 = 48/48，同代码同负载窗）✓；③ 隔离复跑绿（定向 10/10）✓；④ 零因果 diff 亲证——本批改动面 = 纯 CSS 值域+生成物+测试+任务单（`src/`、`webview/main.ts`、`webview/main/`、全部 TS 逻辑面 diff = 0 行亲证），红例失败模式 = toast 时序 waitFor 超时，零代码路径交集，且确定性因果缺陷不会在复跑翻绿 ✓。**定性：负载敏感非代码回归，不判 FAIL**。

## §B diff 写域对账（`git diff 922d90c..b5b61ab --stat`：11 文件，777+/78−）

实际改动（name-status + numstat 亲证）：**A×2** = `test/unit/visual-typography-batchP10.test.ts`（294 行 25 例）/ `docs/tasks/TASK-102-batchP10-typography.md`（122 行）；**M×9** = `webview/styles/tokens.css`（+25/−3 净+22）/ `webview/styles/messages.css`（+137/−19 净+118：677→795）/ `webview/styles/toolcardsTyped.css`（+3/−2 净+1：282→283）/ `webview/styles/styles.css`（+165/−24 净+141：3952→4093——生成物）/ `test/unit/visual-typography.test.ts`（+10/−10）/ `test/unit/visual-spacing.test.ts`（+9/−9）/ `test/unit/webview-split-guard.test.ts`（+4/−4）/ `test/unit/inline-code-overflow-batchP1.test.ts`（+6/−5）/ `test/unit/control-shape-unify-batchP1.test.ts`（+2/−2）。

与任务单 §4 写域清单（4 CSS 模块+生成物+新簿 25 例+改锚 5 件+任务单 = 11 文件）**逐一精确吻合，无超出无缺失**。**越域零容忍亲证**：`git diff 922d90c..b5b61ab -- webview/main.ts src/ webview/main/ webview/styles/composer.css webview/styles/composerInteractions.css webview/styles/headerMenus.css webview/styles/inputFace.css` = **全空**；visualPolish.css / syntaxTheme.css / settingsScreen.css / shellPassthrough.css 不在改动文件清单（任务单 §2「写域外零触碰」主张文件面成立）。

## §C #209 十二项逐项对表（b5b61ab 检出态 file:line 亲读）

| # | Issue delta | 代码事实（file:line） | 核验结论 |
|---|---|---|---|
| ① | 正文 14px 独立档 | tokens.css:58 `--sd-font-body-xl: round(calc(var(--sd-font-size) * 1.08), 1px)`；基号 `--sd-font-size: var(--vscode-font-size)`（:14，VS Code 默认 13px）——**数学亲算 13 × 1.08 = 14.04 → round(,1px) = 14px** ✓；消费 = messages.css:215 `.md { font-size: var(--sd-font-body-xl) }`；UI 基号面 body `font-size: var(--sd-font-size)` 不动（tokens.css:294 域，测试「UI 13 基号保持」锚） | ✅ |
| ② | 行高 1.7→1.55（token 值调整定夺） | tokens.css:45 `--sd-line-height-body: 1.55`（1.7 退役——旧值哨兵 `not.toMatch(/1\.7/)` 测试在位）；消费面 ① messages.css:207 `.message-body`（var 引用）；**两 var 联动消费面亲证**：visualPolish.css:92 `[data-lines]` 占位 `min-height: calc(var(--sd-lines,1) * var(--sd-line-height-body) * 1em)` + visualPolish.css:154 `.toolcard-output-md { line-height: var(--sd-line-height-body) }`——两处均在写域外（零触碰面证 §B），随 var 值调整自动联动 1.55 ✓（不脱钩主张成立） | ✅ |
| ③ | 字距 .003em | tokens.css:59 `--sd-letter-spacing-md: 0.003em`（UI 微标签 `--sd-letter-spacing: 0.01em` :40 不动）；消费 messages.css:216 | ✅ |
| ④ | antialiased 恰一处 | tokens.css:304 body `-webkit-font-smoothing: antialiased`；**全域 grep 亲证**：源模块 11 件中规则恰 1 处（tokens.css:304；styles.css:304 为其拼接生成副本同规则）；新簿测试剥注释后计数 `toBe(1)` 锚定 | ✅ |
| ⑤ | #87 基座零触碰 | tokens.css:298 `font-size-adjust: 0.5` + :301 `font-synthesis: none`——**值亲证不变**（diff 上下文零触碰；composer.css:83 0.5 为预存同值域零 diff）；mono 拦截面全域保持（见⑫） | ✅ |
| ⑥ | em 间距系统五值 | messages.css:228-230 `.md p { margin: .7em 0 }` / :231-235 ul·ol `margin: .8em 0` + `padding-inline-start: 2em` / :236-238 li `.45em 0` / :239-243 嵌套 `li > ul/ol` `.3em 0` / :246-256 标题组 `margin: 1.5em 0 .7em`——五值逐字对表 ✓（首尾清零 :219-226 既有保持） | ✅ |
| ⑦ | h1~h6 阶梯 | :246-256 组规则 `font-weight: var(--sd-font-semibold)`（=600 tokens.css:38）+ `line-height: 1.3`；:257-260 h1 1.4em / :260-263 h2 1.25em / :263-266 h3 1.1em / :266-269 h4 1em / :269-272 h5 1em+`color: var(--sd-fg-muted)` / :273-277 h6 1em+**`font-weight: normal`（:275——normal 关键词=400，裸数字禁区遵守）**+`font-style: italic`（:276）+muted | ✅ |
| ⑧ | 行内 code 裸态 + #192 保持 | messages.css:325-333 `.md code`：零 background/零 border-radius（diff 亲证旧 `background: var(--sd-code-bg)`+`radius-sm`+`1px xs` 三行退役）+ `padding: .1em 0`（:330）+ `font-size: .9em`（:329）+ mono 家族（:326-328）；**#192 断行防护保持**：`overflow-wrap: anywhere`（:331）+ `max-width: 100%`（:332）在位亲证 + inline-code-overflow-batchP1 防护断言零回退 + MUT-④ 摘除即 4 红（独立锄证，§G） | ✅ |
| ⑨ | pre 10px/78%/12 14/内码 1.5 | messages.css:308-321 `.md pre.code-block` 独立规则（组块拆分——`border-radius: var(--sd-radius-code)`（10px，tokens.css:79）/ `border: 1px solid var(--sd-code-border)`（78% color-mix，tokens.css:117）/ `padding: var(--sd-space-md) 14px` = 12px 14px（--sd-space-md:12px tokens.css:73 亲证）/ `margin: .8em 0` / `background: var(--sd-code-bg)` 保持 / mono 基号 `--sd-font-mono-size` 保持（:316）+ pre-wrap/break-word（:319-320，#147 防护保持）；内码 :334-338 `line-height: 1.5` + `font-size: 1em`（.9em 行内档隔离）+ transparent/0 | ✅ |
| ⑩ | 链接 1px/2px/50%+hover | messages.css:342-344 `.md a { color: var(--sd-link) }`（接线保持）+ :346-353 `.md a[href]` `text-decoration: underline` / `thickness: 1px` / `underline-offset: 2px` / `decoration-color: var(--sd-link-underline)`（currentColor 50%，tokens.css:118）+ :354-357 `:hover` `text-decoration-color: currentColor`（全实=加深） | ✅ |
| ⑪ | blockquote 3px/.85 + 表格 compact + #152 保持 | messages.css:358-364 `.md blockquote` `border-left: 3px solid var(--sd-border-strong)` + `opacity: .85` + `.8em 0` / `.2em .8em`；表格 :366-372 `font-size: .92em` + `border-collapse: separate` + `border-spacing: 0` + `margin: 1.2em 0`，:374-379 th/td `border: 0` + `.5em .6em`，:381-383 `tbody td` `border-bottom: 1px solid var(--sd-border)`（仅行底线），:385-387 末行清零；**#152 colgroup 对齐核保持**：visualPolish.css:126-127 `.md table col { min-width: var(--sd-col-min) }` 零触碰在位（写域外文件面证 + 新簿专测锚定） | ✅ |
| ⑫ | mono 归一拦截保持（决策点 12 默认） | **全域 grep font-size-adjust 逐命中定性**：全部命中 = `0.5`（#87 基座：tokens.css:298/composer.css:83/styles.css:298,1192 生成副本）或 `none`（#87① 继承拦截：全域 46 处源命中含 .md code（messages.css:327）/pre 块面（:314））——**零 `.51` 引入亲证**；新簿负向哨兵 `not.toMatch(/font-size-adjust:\s*\.51/)` 在位 | ✅ |

容器口径定夺（.md = 用户/助手正文同载体；.toolcard-output-md 字号面 12px 保持写域外不扩域）——任务单 §0 留痕在案，与 Issue 表未列项（strong/b/hr/overflow-wrap）不扩域处置一致，口径自洽。

## §D #210 三处内距对表 + 组卡头同步

| 项 | 代码事实（file:line） | 核验结论 |
|---|---|---|
| 卡头 5px→9px（横向 10 不动） | messages.css:457-465 `.toolcard-head` `padding: 9px 10px`（diff：5px 10px → 9px 10px）；**组卡头同构同步亲证**：toolcardsTyped.css:187-193 `.toolcard-group-head` `padding: 9px 10px`（同值同步，注记「#70 ③ 同构同值不变量保持」） | ✅ |
| 卡体 8px→12px（横向 10 不动） | messages.css:538-542 `.toolcard-body` `padding: var(--sd-space-md) 10px`（diff：`var(--sd-space-sm) 10px` → `var(--sd-space-md) 10px`；--sd-space-md=12px/--sd-space-sm=8px tokens.css:72-73 亲证——垂直 8→12 收编，**横向 10px 字面不变**） | ✅ |
| args/output 6px→8px（横向 sm 不动） | messages.css:282-297 共享基底 `.thinking-text, .toolcard-args, .toolcard-output` `padding: 6px var(--sd-space-sm)`（thinking 面 #70③ 冻结值保持）+ **:299-302 覆盖规则** `.toolcard-args, .toolcard-output { padding: var(--sd-space-sm) var(--sd-space-sm) }`（级联后位胜者 = 8px 8px——垂直 6→8 ✓，**横向 var(--sd-space-sm) 不变** ✓） | ✅ |
| 行盒 ≥33px 断言核 | 新簿「卡头行盒 ≥33px」算术锚：padTop×2 + fontMd(=round(13×0.92)=12) × 1.55 = 9×2+12×1.55 = **36.6 ≥ 33** ✓（5px 回退 = 28.6 < 33 即红——MUT-③ 咬合亲证） | ✅ |
| #70 ③ 既有测试改锚 | visual-spacing「卡头」用例 `5px 10px` → `9px 10px` 双选择器字面锚（diff 亲读，§F） | ✅ |
| 否决记录在案 | 任务单 §0「形态否决记录（入册防回潮）」全文在案 + 新簿防回潮锚测试（无 file-exploration-group / details 单卡形态 + 本仓五形态选择器在位） | ✅ |
| 运行态零变化 | 交付 diff 纯 CSS 值域 + 测试 + 文档（§B——TS 逻辑面零触碰）；toolcards 运行域 8 个既有测试文件全绿（§A 1631 含） | ✅ |

## §E styles 模块红线与守恒

- **messages.css = 795 行亲数**（`wc -l`）≤ 800 红线 ✓（tokens 314 / toolcardsTyped 283 / styles.css 4093 同步亲数）。
- **`npx vitest run test/unit/webview-split-guard.test.ts` = 7/7 绿**（rc=0）。
- **守恒独立亲证**：按 esbuild.mjs 拼接序（11 模块，tokens→messages→composer→composerInteractions→syntaxTheme→toolcardsTyped→headerMenus→shellPassthrough→settingsScreen→visualPolish→inputFace）`cat` 拼接 → `cmp` styles.css = **逐字节同一（sha256 `7bce17eb…` 双侧同值）**；且 `npm run build` 重生成后 `git status --porcelain` = 空（提交版即新鲜拼接产物——新鲜度+守恒双证；split-guard ④ 生成物新鲜度锁亦绿）。
- **守恒 pin 重锚归因亲读**：split-guard diff（+4/−4）= `ORIGINAL_STYLES_CSS_LINES` 3952→4093（+141 归因注记：tokens +22 / messages +118 / toolcardsTyped +1）+ `STYLE_MODULES_PINNED` tokens 292→314 / messages 677→795 / toolcardsTyped 282→283——**各 pin 均带【批 P10 重锚（TASK-102/#209·210）】归因注记在位**，任务单 §3 改锚清单在案。派发令条件分支「若 pin 未重锚而守恒绿——查明原因」**不适用**（本批 pin 已同步重锚）。
- **media 产物零入库**：`git ls-files` media/ = 仅 icon.png/icon.svg（预存资源）；media/main.js、main.css、*.map 均在 .gitignore（:2-5）——构建产物零入提交面 ✓。

## §F 改锚 5 件语义零变化（逐文件 diff 亲读）

| 文件 | diff | 改锚形态定性 |
|---|---|---|
| visual-typography.test.ts | +10/−10 | **纯数值字面锚**：1.7→1.55 ×2（rootBlock 字面锚 + .message-body 双联档值注记）/ mono 载体 26→27（拆分 +1 注记「拆分非新增载体」）/ 复位对锁 26→27 同步 / mono 基号消费 3→4（「拆分非解链」注记）/ semibold 8→9（标题阶梯组规则 +1）——断言语义零变化，全部带批 P10 归因 ✓ |
| visual-spacing.test.ts | +9/−9 | **纯数值字面锚**：xs 96→94（.md code 裸态化+表格 em 化 −2）/ sm 恒 50（三向相抵注记：args/output 覆盖 +2 与卡体 sm→md −1 与 th/td em 化 −1）/ md 1→3 / radius-sm 60→59 / 卡头 5px→9px 双头 / 卡体 sm→md ✓ |
| webview-split-guard.test.ts | +4/−4 | **pin 重锚 + 归因**（§E）✓ |
| inline-code-overflow-batchP1.test.ts | +6/−5 | **形态面语义改锚（非纯字面锚，如实登记）**：`.md code` 形态断言由「background/radius-sm/1px xs 在位」反转为「`not.toMatch(/background:/)` + `not.toMatch(/border-radius:/)`（回退即红负向哨兵——实为加强）+ `.1em 0`/`.9em` 正向锚」；**防护面断言零变化**（overflow-wrap: anywhere + max-width: 100% 原样保持）——任务单 §3「形态面改锚裸态——防护面零回退」在案声明，与 #209 方案 8 实现同步 ✓ |
| control-shape-unify-batchP1.test.ts | +2/−2 | **值域白名单语义扩容（非纯字面锚，如实登记）**：合法圆角值域四值 → +`var(--sd-radius-code)` 第五值（测试名带【批 P10/#209 入册】注记）——与实现新增 token 同步的合法演化，任务单 §3 在案 ✓ |

**定性**：5 件中 3 件为纯数值字面锚；2 件（inline-code / control-shape-unify）为语义演化形态（形态面反转改锚 / 值域白名单扩容）——**均与实现值域变化同步发生、任务单 §3 改锚清单逐件在案、无静默语义变更**；其中 inline-code 防护面零回退 + 负向哨兵加强，MUT-④ 独立锄证在位。

## §G 变异自证（P-10——全部克隆内做：/tmp/task102-mut-verify 备份 → 变异 → `npm run build` 重生成 → 定向跑 → 还原，sha256 `sha256sum -c backup.sha256` 核证「成功」×5 向 + 终局 96/96 复绿 + `git status --porcelain` = 空）

基线定向：新簿 = **25/25 绿**；备份 sha256 = tokens `262018d2…` / messages `6cced57e…` / toolcardsTyped `bd232342…`（全轮共指同一原件，还原核证全「成功」）。

| # | 变异形态 | 定向跑结果 | 复现研发自述 |
|---|---|---|---|
| MUT-① | 正文 14px 回退（`--sd-font-body-xl` 系数 1.08 → 1.0，tokens.css） | **红×1**：「token 档值字面锚」（系数锚捕获） | ✅ 红×1（逐例对位） |
| MUT-② | 行高/字距回退（`--sd-line-height-body` 1.55 → 1.7 + `--sd-letter-spacing-md` 0.003em → 0.01em） | **红×2**：「token 档值字面锚」（字距锚）+「行高定夺」（1.55 字面锚/1.7 退役哨兵） | ✅ 红×2（逐例对位） |
| MUT-③ | 卡头内距回退 5px（.toolcard-head + .toolcard-group-head 9px → 5px 双头） | **红×2**：「卡头垂直内距」（字面锚）+「卡头行盒 ≥33px」（算术锚 5×2+12×1.55=28.6<33） | ✅ 红×2（逐例对位） |
| MUT-④（**自创**） | **#192 断行防护摘除**（删 `.md code` 的 `overflow-wrap: anywhere`）——防护保持的独立锄证向 | **红×4**：inline-code-overflow-batchP1 三例（静态源锚 + ③布局断言两例[长串钳制/短码观感]）+ 新簿「行内 code 裸态 + #192 断行防护保持」 | 自创（建议向「#192 断行防护摘除[inline-code-overflow 既有测试应红]」采纳并咬合） |
| MUT-⑤（**自创**） | **em 间距系统回退 px**（`.md p` margin `.7em 0` → `8px 0`） | **红×1**：「em 间距系统」（p .7em/ul·ol .8em/li/嵌套组锚） | 自创（建议向「em 间距回退 px[间距断言应红]」采纳并咬合） |

还原核证：每向变异后 `cp` 备份还原 + `npm run build` 重生成 + `sha256sum -c` = 三文件全「成功」；终局 tag 态 6 文件（新簿+split-guard+visual-spacing+visual-typography+inline-code-overflow+control-shape-unify）定向 = **96/96 全绿** + `git status --porcelain` = 空。

## §H 红先证据核验（时光复现亲证）

**方法**：克隆内 `git checkout 922d90c`（基线检出——styles.css 3952 行基线态亲证）→ 新簿自 /tmp 备份拷入（tracked 文件随检出移除，拷回即实现前盲测态）→ `npx vitest run test/unit/visual-typography-batchP10.test.ts` → 检出回 tag（`git checkout ready-for-verify-r48`，HEAD=b5b61ab 复证）。

**结果**：**恰 20 红 / 5 绿**——红绿分布与任务单 §1 自述（「新簿盲跑 20 红 / 5 绿；绿 5 = #87 基座 / 首尾清零 / #152 col / UI 基号 / 形态锚零回退哨兵」）**逐例一致**：20 红 = 五新 token 逐名/档值字面/行高定夺/.md 三联/零死 token/antialiased/em 间距/标题组/字号阶梯/行内码裸态/pre 块面/内码/链接/引用/表格/mono 拦截/卡头 9px/卡体 12px/args-output 8px/行盒 ≥33；5 绿 = #87 基座保持 / 首尾清零 / #152 col 对齐核 / UI 13 基号 / 形态否决防回潮锚（均为回归面预期保持项）。

**定性升级**：单提交交付形态下历史时序不可独立取证，但本复现达「**基线检出 + 新测试文件时光复现**」级——**强于「自述+变异等效佐证」定性线**（与 r47 先例口径同构）；时序本身仍留待定性（尾注④）。

## §I 交付物完备性（过）

- **FR 追溯（Issue 验收 → 测试断言逐条映射亲读）**：#209 验收 1（字基三锚+正文域三联）→「#87 基座保持」+「body antialiased 恰一处」+「token 档值字面锚」+「.md 三联消费」✓；验收 2（em 间距+首尾清零）→「em 间距系统」+「首尾清零保持」✓；验收 3（元素阶梯全套）→ 标题两例+行内码+pre+内码+链接/引用/表格 ✓；验收 4（既有域回归+mono 口径）→ 全量 1631 绿+「决策点 12」拦截哨兵 ✓；#210 验收 1~4 → 三处内距三例+行盒算术锚+改锚（§F）+运行域全绿 ✓。任务单 §0 十二项映射/§3 门禁表在案。
- **门禁表与亲跑一致**：任务单 §3 自述（tsc 0 / build 4093 行 / 119 文件 1631 例 / 48 例+flake 未触发）**与我独立亲跑全数一致**（flake 触发频次环境差如实登记——尾注①，签名同源）。
- **tag 双证**：主仓+克隆 `git cat-file tag ready-for-verify-r48` 同 = annotated（tagger 总调度 Agent，1798718858 +0800）→ **object b5b61ab99ff71d8fc821fd378ad597f9fdff24ee / type commit** ✓；tag 消息自述（四门禁 1631/48/tsc 0/守恒 7/7；红先 20 红；变异三向红 1/2/2；messages 795≤800；#87 基座零触碰+mono 拦截保持；纯 CSS 零越域）**与我复跑全数一致** ✓。

---

## 尾注（发现/偏差/待定性——如实全列）

**发现汇总**：**无实现缺陷发现**（未发现验收标准域或真实用户路径缺陷；十二项 delta+三处内距断言强度变异咬合全过）。

**观察项（非缺陷，如实登记）**：
1. **flake 触发频次环境差**：本核验环境 7 轮 integration 中 4 轮触发预登记同签名红（研发轮未触发）——「外部修改横幅 toast waitFor 超时」负载敏感特性在核验并发环境更显著；四判据定性成立（同例/复跑绿/隔离绿/零因果 diff——本批纯 CSS+测试域，TS 逻辑面 diff=0 亲证），不构成交付缺陷；建议后续批继续按预登记签名+四判据口径处置。
2. **改锚 5 件中 2 件为语义演化形态**（inline-code-overflow 形态面反转改锚 / control-shape-unify 值域白名单扩容）——非纯「数值字面锚随实现值更新」形态，但均与实现同步、任务单 §3 逐件在案、无静默语义变更；inline-code 防护面断言零变化且负向哨兵实为加强（MUT-④ 独立锄证）。
3. **#209 验收 5（对照验证：同文双渲染供人类过目后合入）为过程性验收**：Issue 来源叙事在案（Demo 评审终态确认「可以了」），Demo 工件 `demo/composer-preview.html` 为 gitignore 本地件不入库——代码面不可独立取证，依 Issue 叙事留痕采信（待定性登记）。
4. **红先时序待定性**：单提交交付形态历史时序不可独立取证；本核验以时光复现 20红/5绿精确命中补强至「时光复现亲证」级（超既有「自述+变异等效佐证」线），时序本身（测试先于实现落库的先后）仍留待定性。
5. （正面观察）任务单 §0 容器口径定夺（.md 等价映射 / .toolcard-output-md 字号面 12px 保持不扩域 / 表未列项不扩域）与代码实况对读一致——零预埋零越域，口径诚实；「共享组块拆分」连带 mono 计数 26→27 的对锁同步重锚与拆分实质（pre 块面独立规则）吻合。

**待定性汇总**：③（过程性验收不可代码取证）+ ④（红先时序）两项——均不影响验收标准已断言面的成立。

**结论重申**：**PASS（无保留放行）**。Issue #209 十二项正文字排系统 + Issue #210 三处卡身呼吸（+组卡头同构同步+否决防回潮锚）交付实质成立：五门禁全绿（含 flake 四判据定性）+ 写域 11 文件精确对账零越域 + 守恒/红线/pin 重锚归因全过 + 变异五向咬合（研发三向 1/2/2 精确复现+自创两向 4/1 红）+ 红先时光复现 20红/5绿；无实现缺陷，观察项 5 项+待定性 2 项如实登记均不影响结论。#209/#210 双号收官，批 P10 字排系统交付验收通过。

**实际用时**：约 18 分钟墙钟（预算 60 分钟；含 npm ci、五门禁 + integration 7 轮 + 定向复跑、11 文件 diff/numstat 全读、十二项+三处 file:line 走查、全域 grep 四组、变异五轮含备份还原核证、基线时光复现、报告撰写）。
