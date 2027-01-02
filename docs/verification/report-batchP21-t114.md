# 独立核验报告 ｜ 5b55372（#224 滚动条双轨化，TASK-114）｜ 批 P21 r60（fresh context）

> **核验角色**：独立核验 Agent（fresh context——与研发/总调度零共享上下文）。**核验对象**：交付提交 `5b55372`「feat(ui): #224——批 P21 滚动条双轨化+滚动活动显形(TASK-114·队列收官件)」（tag `ready-for-verify-r60`，annotated 双证亲证——主仓 + 克隆 `git cat-file tag` 同指 `object 5b5537292d94a1e3ef5da40d160b5527962202dd`，type=commit，tagger 总调度 Agent 1798876893 +0800，tag message「交付验收 批 P21 滚动条双轨化(TASK-114——#224 队列收官件)四门禁亲复跑绿(1840/50+1 顺序/tsc 0;golden flake 四判据定性);红先 13/14;变异三向红;标准属性基座+webkit 保持+滚动活动显形;真机像素 MANUAL 移交(用户环境箭头框消除验证)」——tag 自述数字与核验亲跑全量一致）；基线 = `5b55372^` = `e6c7aaf`（`git rev-parse` 亲证父提交，单提交区间 `git rev-list --count e6c7aaf..5b55372` = 1）。**规格权威** = Issue #224 正文（REST 亲取 HTTP 200 全读——口径五点[静止隐藏含悬停未滚动/滚动显形~400ms 延时隐藏/只有滑块可查看/滑块后面的框没有/顶部底部箭头没有] + 范围全 12 滚动面统一 + 环境实证[用户桌面 webview VS Code 1.147 webkit 伪元素路线不渲染 + Pendant 1.10.0 双轨参照] + 双轨四点修法[标准属性基座/webkit 药丸保持/显隐机制改标准属性轨类切换/触发 = document 级 scroll capture + 共享 ~400ms idle 定时器] + 验收四条。取址偏差如实留痕：任务书指令仓址 `teccc/Sdysyhj` 匿名 REST 返回 **HTTP 404**（拼写少一 c）；实际远端 = `tecaccc/Sdysyhj`（主仓 `git remote -v` 亲证），改址 `curl -s --http1.1 "https://api.github.com/repos/tecaccc/Sdysyhj/issues/224"` HTTP 200 零凭证取回双轨版正文——`.env` 未读纪律保持）。任务单 `docs/tasks/TASK-114-batchP21-dualroute.md` 仅作待核验声明清单（不采信）。
> **执行环境**：`/tmp/sdysyhj-verify-r60/repo`（`git clone --no-hardlinks` 主仓 → `git checkout ready-for-verify-r60`，HEAD=5b5537292d94a1e3ef5da40d160b5527962202dd 亲证；`git rev-parse ready-for-verify-r60^{commit}` 同指）+ `npm ci --prefer-offline --no-audit --no-fund` rc=0（**首跑成功零重试**；allow-scripts warn 非错）。全部测试/变异/基线时光复现在克隆内执行（基线 = `git worktree` 独立目录 + node_modules 软链，用毕已移除——`git worktree list` 单工作树收敛亲证）；主仓 `/data/workspace/Sdysyhj` 全程只读（唯一产物 = 本报告；git 零写、零 stage、零 stash，前置净态 `git status --short` = 空亲证）；未读 `.env`；禁 CPU 压力 worker；禁 MCP；变异 = /tmp 备份 + sha256 前后双核证（含 tag blob 交叉核证）→ python 精准变异 →（含 CSS 者重跑 build）→ 定向跑红 → `cp` 还原 → sha256 复核证 → 复绿。

---

## 总结论：**PASS（无保留放行）**

**判据**：Issue #224 验收四条逐项代码事实 + 测试断言亲读亲跑成立（①**12 面静止（含悬停未滚动）不可见 / 滚动显形 / 停止 ~400ms 隐藏**——新簿 ④ 行为族 6 例断言亲读亲跑绿[document 级 scroll capture 通道 dispatch + fake timers：静止/悬停未滚动不加类·滚动加类·399/1ms 边界·目标面切换单源·续滚刷新窗·态机复用]，基线时光复现该族全红（旧悬停显形形态确定性击杀）；②**无箭头无框（标准轨基线）**——`*` 全局基座 computed 矩阵（12 面 thin 非 auto + 默认透明对 + sb-show 类下主题色对/摘类复隐）+ webkit 轨 button 归零/track 透明/corner 透明规则锚全绿；③**三档色联动（标准轨 + webkit 同步）**——标准轨 `--sd-scrollbar-thumb` 三板块[浅/深/HC] body 主题类切换实时重算 + sb-show 主题色对 + webkit 轨 26/44/58 三档锚（同 sb-show 单类源——变异②摘任一轨即红咬合）；④**既有 scrollbar-pill 测试族零回退**——13/13 绿（改锚 5 例精确对位强度不降——见 §F））；五门禁净态亲跑全绿（tsc 0 / build ✅ / unit **132 文件 1840 例**[基线 131/1826 + 新簿 1 文件 14 例算术双证] / integration **9 文件 50 过 + 1 skipped 单跑一次即绿零 flake** / audit 0）；写域对账 = **7 文件 = 5 M + 2 A**（771+/190−）与任务单 §0 逐字一致；**越域零容忍**：`git diff e6c7aaf..5b55372 -- src/ webview/main.ts webview/render/` = **0 行**、`.gitignore`/package.json/lock/tokens.css/demo/esbuild.mjs 零卷入（name-status 亲证）；**双轨本体亲证**（scrollbars.css :47-115：标准基座 `*` + 三层调色板 + sb-show 双轨显形 + webkit 药丸 P12 形态保持 + @supports 兜底分支退役[剥注释后全文零 @supports]——tokenZones 首匹配序分析留痕核成立）；**触发机制亲证**（composerLayout.ts :155-172：document scroll capture 单监听 `capture: true, passive: true` + `e.target instanceof HTMLElement` 守卫 + sbShowTarget 单目标切换[前目标即摘] + SB_IDLE_HIDE_MS=400 共享 idle 定时器[续滚刷新/静止复隐]；mouseenter/mouseleave 全仓 grep 零残留[源码域]；12 面覆盖 = document capture 机制级[非逐面枚举接线]）；**红先基线时光复现逐字命中**（e6c7aaf worktree + 新簿拷入零桩直跑 **13 红 | 1 绿**，1 绿 = thin-width jsdom 预绿[@supports 兜底分支在 jsdom 判真]——与任务单 §0 探针口径自述逐字一致）；**变异自证四向**（研发三向红数逐字复现——①摘标准基座 5 红/②摘标准轨类规则 5 红[4 新簿 + 1 既有簿 = 自述「4+1」]/③触发回退悬停 8 红 + **自创 MUT-④** idle 定时器摘除 5 红[恒显形态被复隐断言族咬合]）；还原 sha256 双核证（scrollbars.css `f4b1e1b0…c817e` 与任务单 §4 自述前缀交叉一致 + tag blob 一致；composerLayout.ts `aa49f919…0a70` 同口径）+ 终局复绿 34/34 + 克隆净态空。**本核验未发现实现缺陷**；观察项 6 项如实登记（见尾注），均不影响结论。

## §A 门禁净态（全部亲跑，克隆 5b55372 tag 检出态）

| 门禁 | 命令 | 亲跑结果 | 研发自述（任务单 §6） | 一致性 |
|---|---|---|---|---|
| typecheck | `npm run typecheck` | ✅ tsc --noEmit 零输出 0 错（rc=0） | tsc 0 | ✅ |
| build | `npm run build`（esbuild） | ✅ rc=0（⚡520ms 双产物：main.js 2,114,146 B + main.css 97.4kb）；styles.css = **4632 行**；重跑 build 后 `git status --short` 零 M 态（生成物新鲜度守恒——styles.css sha256 逐字节复现 `83d16529…f302`） | build ✅（styles.css 4632 行/media 双产物） | ✅（数字逐字一致） |
| unit | `npm run verify:unit` | ✅ **132 文件 / 1840 例全绿**（112.07s 单次全量） | 132 文件 1840 例（基线 131/1826 + 新簿 1 文件 14 例） | ✅（算术双证：基线 e6c7aaf = d3057cb[r59 已验 131/1826] + fc2bbac/e6c7aaf[`git diff d3057cb..e6c7aaf --name-only` = CHANGELOG/TASK-002 台账/r59 报告/package.json+lock **5 文件零测试零源码卷入**亲证] → 131+1 新簿 = 132 ✓、1826+14 = 1840 ✓） |
| integration | `npm run verify:integration` | ✅ **9 文件 / 50 通过 + 1 skipped（51）单跑一次即绿**（6.31s）——已知预存 flake（ui-golden-dom golden-timing-interleave「外部修改横幅 toast waitFor 超时」四判据定性 + toolcards-inmessage 并行窗负载敏感瞬红[验收实录预登记]）本核验**零出现**（如实记：顺序窗口单次全量绿，未启用复跑） | 9 文件 50+1 skip（本轮零 flake——四判据定性未触发） | ✅（数字逐字一致） |
| audit | `npm audit --omit=dev` | ✅ found 0 vulnerabilities（rc=0） | 任务单 §6 未列（r55~r59 同口径补跑先例） | ✅（补跑绿） |

## §B diff 写域对账（`git diff e6c7aaf..5b55372 --stat`：7 文件，771+/190−）

实际改动（name-status + numstat 亲数）：**A×2** = `docs/tasks/TASK-114-batchP21-dualroute.md`（+163 任务单）/ `test/unit/scrollbar-dualroute-batchP21.test.ts`（+336——新簿 14 例）；**M×5** = `webview/styles/scrollbars.css`（**+78/−65**——双轨重构主体，102→115 行）/ `webview/main/composerLayout.ts`（**+36/−12**——⑦ 域触发源换轨，225→249 行）/ `webview/styles/styles.css`（**+79/−66**——build 重生成，4619→4632 行）/ `test/unit/scrollbar-pill-batchP12.test.ts`（**+77/−45**——改锚 5 例）/ `test/unit/webview-split-guard.test.ts`（**+2/−2**——行数 pin 重锚）。**与任务单 §0 写域清单逐字一致（7 = 5M+2A）**。**越域零容忍亲证（全空 diff）**：`git diff e6c7aaf..5b55372 -- src/ webview/main.ts webview/render/` = **0 行**（composerLayout.ts 落任务单声明域 webview/main/）；`.gitignore`/`package.json`/`package-lock.json`/`webview/styles/tokens.css`/`demo/**`/`esbuild.mjs`/`webview/main.ts` 零卷入（diff 0 行 + name-status 7 文件白名单亲证——STYLE_MODULES 12 件不变、tokens.css 346 行 pin 不动、main.ts 净增 0 保持）；单提交区间（`git rev-list --count` = 1）亲证；零 git stash / 零平台写 / 零 MCP（核验全程兑现）。

## §C 双轨本体亲证（file:line，`webview/styles/scrollbars.css`，tag 态；生成物 styles.css :4564-4632 同步在位亲证）

- **① 标准属性基座全局规则（:59-63）**：`/* ---------- 标准属性基座（路线一——全局 12 面） ---------- */` + `* { scrollbar-width: thin; scrollbar-color: transparent transparent; }`——全局星选择器直设（thin 无箭头无框 = Issue 验收 2 用户环境基线；透明对 = 静止隐身默认态；`*` 直设同时阻断继承外溢——父面显形不外溢后代滚动面，:14 注记语义亲读）。`.sb-show` 标准轨显形（:67-69）：`scrollbar-color: var(--sd-scrollbar-thumb) transparent`——类切换实时重算（Pendant :not(:hover) 先例口径），与 Issue 修法 3 状态机对位（静止 = 基座透明对 / 滚动活动 = 类下主题色对）。
- **② `--sd-scrollbar-thumb` 三层调色板（:46-57）**：`:root` 浅档 `rgba(59, 59, 59, 0.26)` ≈ fg 26% 档 / `body.vscode-dark` 深档 `rgba(204, 204, 204, 0.26)` / `body.vscode-high-contrast` 提亮档 `rgba(230, 230, 230, 0.58)`——**静态 rgba 字面亲读**（非 color-mix/非 hex）；消费单源 = `.sb-show`（grep 全仓亲证：scrollbars.css :67 唯一消费面）。**tokenZones 首匹配顺序分析留痕核**：design-tokens.test.ts tokenZones = `:root` 块 + `body.vscode-dark`/`body.vscode-high-contrast` **首匹配块**（regex `body\.vscode-dark\s*\{[\s\S]*?\n\}` 非贪婪首命中 = styles.css :2385 tokens.css syntaxTheme 块——tokens.css 拼接序在前）；scrollbars.css 的 `body.vscode-dark` 块（styles.css :4568）**不入白名单**、留驻组件规则域——组件域裸色扫描面 = `--vscode-` 直引（:126）+ **裸 hex `#[0-9a-fA-F]{3,8}\b`**（:130）两条，rgba 字面零命中（「rgba 字面非 hex——规避三位 hex 误伤口径」自述成立：若调色板用 hex 字面即被组件域扫描击红）；tokens.css 零触碰定夺（346 行 pin 不动）+ 「迁移须同步 tokenZones 提取序」留痕（:55-65 机制亲读——第二块不吸收，机制声明与代码一致）。design-tokens 簿全量绿（1840 例内）。
- **③ webkit 药丸规则保持（P12 形态零回退，:71-101）**：`::-webkit-scrollbar` **6px 泳道**（:72-75 width/height: 6px）/ track + corner 透明（:78-83）/ **button 归零**（:87-91 `display:none` + width/height 0——无上下箭头防回潮锚）/ thumb 药丸（:96-101：默认 `background: transparent`[静止隐身——含悬停未滚动] + `border: 1px solid transparent` + `background-clip: padding-box`[inset 描边 4px 视觉宽居 6px 泳道] + `border-radius: 999px`）——P12 静态形态口径逐条在位；pill 簿 ① 未改锚断言（6px/描边/圆角/按钮归零/透明轨道）+ ④ gutter 语义 + ⑤ 残差面 13/13 绿（§F）。
- **④ @supports 兜底分支退役核（互斥重释环境路由）**：基线 `@supports not selector(::-webkit-scrollbar) { * { scrollbar-width: thin; } }` 分支**零存在**（`grep -n "@supports"` 仅命中注释行 :19[历史注记]——剥注释后全文零 @supports 规则；双簿退役锄断言绿）；重释合理性亲读：原 P12 落法前提（Chromium webkit 伪元素渲染）被 Issue 环境实证推翻（用户 VS Code 1.147 webview webkit 路线不渲染——产物 CSS 在位而实机原生框箭头）→ 双轨同设按环境正向路由（Chromium 标准轨接管/webkit 失活；Safari 类标准属性不解析 → webkit 药丸接管）；Firefox 由全局 `*` 基座直覆盖（分支语义被基座吸收）——与 Issue 修法 1/2 + 任务单 §2 定夺留痕逐字对账。
- **⑤ sb-show 类下双轨显形规则（:67-69 + :105-115）**：标准轨 `scrollbar-color: var(--sd-scrollbar-thumb) transparent` + webkit 轨 `.sb-show::-webkit-scrollbar-thumb` 三档色（:105-107 基档 `color-mix(in srgb, var(--sd-fg) 26%, transparent)` / :109-111 hover 44% / :113-115 active 58%）——**同 sb-show 单类源双轨同步**（变异②摘任一轨即红咬合，§G）；`:hover` 直联 thumb 形态零存在（:28-31 发现②③注记 + 双簿 `not.toMatch(/:hover\s*::-webkit-scrollbar-thumb/)` 锄）。

## §D 触发机制亲证（file:line，`webview/main/composerLayout.ts` ⑦ 域，tag 态 :141-172）

- **① document scroll capture 单监听**：:157-172 `document.addEventListener("scroll", (ev) => {...}, { capture: true, passive: true })`——**capture: true + passive: true 形态亲读**（scroll 事件不冒泡可捕获——document 级捕获统一接管；passive 零阻塞滚动主线程）。`e.target instanceof HTMLElement` 守卫（:160）——document 级滚动（body 静止应用，ev.target = Document 非 HTMLElement）不入 12 面口径。
- **② 目标面类切换单源**：:161-165 `if (sbShowTarget !== el) { sbShowTarget?.classList.remove("sb-show"); sbShowTarget = el; el.classList.add("sb-show"); }`——**前目标即摘语义亲读**（后滚面即摘前滚面类——单源单目标，共享单定时器语义的自然形）。`.sb-show` 全仓消费面 grep 亲证：JS 加摘唯一源 = composerLayout.ts（:159/:161/:165），CSS 唯一源 = scrollbars.css——零第二接线域。
- **③ 共享 ~400ms idle 定时器**：:155 `const SB_IDLE_HIDE_MS = 400;` 单源字面 + :166 `clearTimeout(sbIdleTimer)`（续滚刷新 idle 窗——触摸板惯性滚动 debounce 自然覆盖）+ :167-170 `sbIdleTimer = setTimeout(() => { sbShowTarget?.classList.remove("sb-show"); sbShowTarget = null; }, SB_IDLE_HIDE_MS)`（**静止 ~400ms 复隐 + 态机复位**——复滚再显形态机复用）。
- **④ mouseenter/mouseleave 退役锄**：`grep -rn "mouseenter\|mouseleave" webview/ src/ --include="*.ts" | grep -v test` = **零命中**（源码域零残留；测试簿内出现 = 悬停退役负向断言/旧形态击杀锚——预期面）；双簿接线源锚 `not.toMatch(/mouseenter/)` 锄在位。
- **⑤ 12 面覆盖论证（机制级亲证）**：监听挂 document 捕获相——**任意元素滚动事件皆触发**（滚动元素定位 = ev.target → 目标面类切换），非 12 面枚举接线（零逐面 addEventListener——模块内 scroll 监听仅 shellScrollEl 跳底钮既有先例 :138 passive 直挂[#app-shell 专属域，与 sb-show 类切换互不掺]）；12 面清单 = 新簿 SURFACES 数组 12 selector（Issue 207 审计表逐面）+ pill 簿 ② 逐面 overflow auto/scroll 前提断言——覆盖面由全局 CSS 规则（零前缀选择器逐面天然覆盖）+ document 级捕获双机制承载。

## §E 语义矩阵亲证（每条 → 断言亲读 + 亲跑；新簿 14 例全绿 + 三簿定向联跑 3 文件/34 例绿）

| # | Issue 口径 | 测试锚（断言亲读） | tag 跑 | 基线跑 |
|---|---|---|---|---|
| ① | 静止（含悬停未滚动）不可见——12 面 | 新簿 ①「12 面默认 scrollbar-color = 透明对」computed 断言（12 SURFACES 逐面 `rgba(0, 0, 0, 0) rgba(0, 0, 0, 0)`）+ ④「静止不可见 + 悬停未滚动不加类」（`contains("sb-show")` false 三态——mouseenter/mouseleave dispatch 后仍 false）+ pill 簿 ③ 规则锚（默认 thumb 透明升全局——#app-shell 专属隐身规则退役） | ✅ 绿 | ❌ **红**（修前零基座 + mouseenter 即加类） |
| ② | 滚动时显示 | 新簿 ④「滚动事件（document 级 capture 通道——scroll 不冒泡）→ sb-show 加类」+「目标面类切换单源」（A 滚显形 → B 滚 A 即摘 B 在位——前目标即摘断言） | ✅ 绿 | ❌ **红**（修前无 scroll 接线） |
| ③ | 停止 ~400ms 延时隐藏 | 新簿 ④「399ms 保持显形 / +1ms 摘类」边界断言 + 「同面续滚刷新 idle 窗」（200+200+400 时序）+ 「idle 复滚再显形」（态机复用）——fake timers 定时器断言 | ✅ 绿 | ❌ **红** |
| ④ | 三档色联动（标准轨 + webkit 同步） | 新簿 ②「body 主题类切换实时重算」（浅 26% → 深 26% → HC 58% 三档 computed + 摘类复位零泄漏）+ ①「sb-show 类下主题色对/摘类复隐」+ ③「webkit 轨 .sb-show 类下三档色 26/44/58」（同单类源——变异②摘任一轨即红）；pill 簿 ① 三档色改锚断言 | ✅ 绿 | ❌ **红**（修前无 --sd-scrollbar-thumb/类规则） |
| ⑤ | thin 基线（无箭头无框——标准轨） | 新簿 ①「全局 thin：12 面逐面 + 无关元素 scrollbar-width = thin 非 auto」（`*` 全局语义零前缀锚） | ✅ 绿 | ✅ 绿（jsdom 预绿——@supports 兜底分支在 jsdom 判真计算为 thin，任务单 §0 探针口径如实；该断言承载回归/变异①锚——摘基座即红实证） |

三簿定向联跑（tag 态）：`npx vitest run scrollbar-dualroute-batchP21 / scrollbar-pill-batchP12 / webview-split-guard` → **3 文件 / 34 例全绿**（14+13+7）。

## §F 改锚 2 簿语义核（逐 diff 亲读——防改锚吞锄，断言强度不降）

- **scrollbar-pill-batchP12（+77/−45，改锚 5 例——既有族零回退）**：① thumb 药丸本体——改锚面 = 默认 `background: color-mix 26%` → **`background: transparent`**（12 面静止隐身——Issue 224 口径 1）+ 三档色选择器 `::-webkit-scrollbar-thumb:hover/:active` → **`.sb-show::…`**（类下单源）；**保强面** = inset 描边/background-clip/全圆角断言全在位 + **新增默认透明断言**（强度不降反增）。② 发现①互斥红线——改锚面 = @supports 分支定位断言 → 全局 `*` 基座断言（thin + 透明对）+ `.sb-show` 规则锚 + **@supports 分支零存在锄**（分支回潮即红）+ 单驻守卫注记同步（11 模块零 scrollbar 规则断言体不变——仅注释文字）；**保强面** = 单驻守卫逐模块断言/跨切模块在位断言全保留。③ 规则锚——`#app-shell::-webkit-scrollbar-thumb` → 全局 `::-webkit-scrollbar-thumb`（**12 面泛化——覆盖面扩张非收窄**）+ 发现②③ `:hover` 直联锄保留。④ 三态机制断言——改锚面 = mouseenter 加类/mouseleave 摘类 → **悬停未滚动不加类（负向新增锚——旧形态即红）+ 滚动事件加类 + ~400ms fake timers 摘类**；**保强面** = 静止无类首断言保留 + 新增两态。⑤ 接线源锚——mouseenter/mouseleave 存在断言 → document scroll capture 存在（`document.addEventListener("scroll"` + `capture: true`）+ classList 加摘锚保留 + **mouseenter/mouseleave 零存在退役锄（负向新增）**。头注「批 P21 重锚」五处留痕（语义修订原因/触发源演进链自述）。**改锚吞锄结论**：5 例均为 #224 语义修订的精确对位改写，负向断言净增 3 面（悬停不加类/mouseenter 零存在/@supports 零存在）——**强度不降反增**；8 例未触碰（6px 几何/透明轨道/button 归零/gutter/12 面 overflow 前提/残差面）零回退（13/13 绿）。
- **webview-split-guard（+2/−2，行数 pin 重锚——归因核）**：`ORIGINAL_STYLES_CSS_LINES` 4619 → **4632**（注记归因「+13：scrollbars.css 双轨重构——标准属性基座 + 主题色档三板块 + sb-show 双轨显形 + 兜底分支退役；tokens.css 零触碰」）+ `STYLE_MODULES_PINNED` scrollbars 102 → **115**（同归因注记）——**算术亲证**：scrollbars.css wc -l = 115 ✓、styles.css wc -l = 4632 ✓、tokens.css = 346 不动 ✓（4619+13 = 4632 ✓ 增量全归 scrollbars 单模块）；生成物新鲜度断言（styles.css ≡ 模块拼接）绿——重跑 build sha256 逐字节复现（`83d16529…f302`）双锁。

## §G 变异自证（P-10——克隆内：/tmp 备份 + sha256 双核证 → python 精准变异 → [含 CSS 者重跑 build] → 定向跑红 → cp 还原 → sha256 复核证 → 复绿）

备份锚：`sha256sum webview/styles/scrollbars.css` = `f4b1e1b0a9a6c31df6c9d33c6b1c37aaa78a6157e983fdc783c468962a6c817e`（与任务单 §4 自述「f4b1e1b0…」前缀交叉一致；/tmp 副本同值；`git show 5b55372:webview/styles/scrollbars.css | sha256sum` 同值——tag blob 交叉核证）；`webview/main/composerLayout.ts` = `aa49f919c50f41367b165984386476325245baaf5eeea95d29dbb19287d80a70`（同口径交叉一致）；`webview/styles/styles.css` = `83d16529e71591ff95ce6ed607d04fd430735de20b9995d66ddc0803e51af302`（CSS 变异还原后 rebuild 复现同值——生成物守恒）。定向跑域 = 双滚动条簿（scrollbar-dualroute-batchP21 + scrollbar-pill-batchP12，27 例）。

| # | 变异形态 | 定向跑结果 | 复现研发自述 |
|---|---|---|---|
| MUT-① | **摘标准基座**（scrollbars.css 删 `* { scrollbar-width: thin; scrollbar-color: transparent transparent; }` 基座块 → rebuild） | **5 红 / 22 绿**——红 = 基座规则锚 / 全局 thin（12 面 + 无关元素）/ 12 面默认透明对 / sb-show 摘类复隐默认值断言（新簿 ① 四例）+ 既有簿互斥重锚（pill ② 一例） | ✅ 逐字吻合（自述「红 5 例」同红例构成） |
| MUT-② | **摘类切换双轨之一（标准轨）**（删 `.sb-show { scrollbar-color: var(--sd-scrollbar-thumb) transparent; }` 规则——webkit 轨保 → rebuild） | **5 红 = 4 新簿 + 1 既有簿**——红 = 基座规则锚 .sb-show 断言 / 类下主题色对 computed / 三板块规则锚（消费单源断言）/ body 主题联动 computed（新簿 ①② 四例）+ 既有簿互斥锚（pill ② 一例）——轨同步断裂信号：webkit 轨在而标准轨断即红（反向摘 webkit 轨由 ③ 三档锚对称咬合） | ✅ 逐字吻合（自述「红 4+1 例」——4+1 构成分毫不差） |
| MUT-③ | **触发源回退悬停**（composerLayout document scroll capture 监听块 → 换回 mouseenter/mouseleave 两行接线；JS 单面变异免 build） | **8 红 / 19 绿**——红 = 新簿 ④ 六例（悬停未滚动不加类[旧形态击杀] / 滚动事件加类 / 目标面切换 / 续滚刷新 / 复滚再显形 / 接线源锚）+ pill ③ 两例（三态机制断言 / 接线源锚——document scroll capture 缺席 + mouseenter 存在即红） | ✅ 逐字吻合（自述「红 8 例」同红例构成） |
| MUT-④（**自创**） | **共享 idle 定时器摘除**（`sbIdleTimer = setTimeout(...)` 块 → 注释桩——定时器不注册，恒显形态） | **5 红 / 22 绿**——红 = 新簿 ④ 四例（滚动 → 400ms 摘[399/1 边界] / 目标面 400ms 后 B 摘 / 续滚满 400ms 才隐 / 复滚再显形）+ pill ③ 三态断言一例——**复隐断言族全灭（恒显形态）**：共享 idle 定时器交付锚判别力真实（接线源锚 SB_IDLE_HIDE_MS 字面断言保持绿——变异精准命中机制件非字面锚，如实记） | 自创向（任务书建议「idle 定时器摘除[复隐断言红——恒显形态]」采纳） |

**还原核证**：每向变异后 `cp` /tmp 备份还原 + `sha256sum` 核证恒等（scrollbars.css `f4b1e1b0…c817e` / composerLayout.ts `aa49f919…0a70` 四向各还原同值亲证；CSS 变异后 rebuild 重生成 styles.css `83d16529…f302` 同值复现）；终局 tag blob 交叉核证同值；终局定向复跑三簿 **34/34 绿**；克隆 `git status --short` = 空。**变异红数合计：研发三向 ① 5 + ② 5[4+1] + ③ 8 = 18 红点**——与任务单 §4 自述逐字一致；MUT-④ 为核验增量向（5 红——共享 idle 定时器机制件判别力实证，零盲区发现）。

## §H 红先基线时光复现（基线 e6c7aaf worktree + 新簿拷入零桩直跑）

- **单簿 `scrollbar-dualroute-batchP21.test.ts`**：**13 红 | 1 绿（14 例）**——与任务单 §0 自述「新簿 13/14 红」**逐字一致**。红例清单（亲录）：①基座规则锚（`*` 基座块 scrollbar-color 缺——修前兜底分支内 `*` 仅 scrollbar-width）/ ①12 面默认透明对（修前 computed = auto）/ ①sb-show 类下非透明 + 摘类复隐（修前无类规则）/ ①兜底分支退役锄（修前 @supports 分支在位即红）/ ②三板块规则锚（修前无 --sd-scrollbar-thumb）/ ②body 主题切换实时重算 / ③webkit 轨同步（修前全局 thumb = color-mix 26% 非透明常显）/ ④行为族六例（静止+悬停未滚动[修前 mouseenter 即加类——旧悬停显形形态确定性击杀] / 滚动事件加类[修前无 scroll 接线] / 目标面切换 / 续滚刷新 / 复滚再显形 / 接线源锚[修前 mouseenter 在位 + document capture 缺席]）。
- **1 绿 = 「全局 thin」断言**：jsdom 判 `@supports not selector(::-webkit-scrollbar)` 为**真**——基线兜底分支 `* { scrollbar-width: thin }` 计算面生效 → thin-width 修前预绿。**与任务单 §0「如实留痕（宽面断言非红先）」探针口径逐字一致**（该断言承载回归/变异①锚——MUT-① 摘基座实测红实证，宽度红先面由兜底退役锄 + 透明对断言承载的声明成立）。基线 worktree 用毕移除（node_modules 软链先摘除，`git worktree list` 单工作树收敛亲证）。

## §I 完备性

- **FR 追溯**：交付面零 `docs/requirements.md` 卷入（`git diff e6c7aaf..5b55372 --name-only | grep -c requirements` = 0 亲证——7 文件均非需求域）；#224 = UI 滚动条视觉/行为口径演进（#207 静态面 + 触发面双轨重释——非 FR 验收标准文本面），需求基线零涉入，与 r57~r59 UI 批先例同口径。
- **门禁表一致**：任务单 §6 自测数字（typecheck 0 / build / unit 132 文件 1840 例 / integration 9 文件 50+1 skip 零 flake）与 §A 亲跑**逐字一致**；audit 未入自述（r55~r59 补跑先例，本核验补跑绿——尾注⑤）。
- **tag 双证**：主仓 + 克隆 `git cat-file tag ready-for-verify-r60` 同指 `object 5b5537292d94a1e3ef5da40d160b5527962202dd`（type=commit，annotated tag 对象 `2a7d0f00ce0432cd390b131d0bc0b443ec8d56d6`，tagger 总调度 Agent 1798876893 +0800）；tag message 自述数字（1840/50+1/tsc 0；红先 13/14；变异三向红）**与核验亲跑全量一致**；克隆 HEAD = 5b55372 亲证；`git rev-parse ready-for-verify-r60^{commit}` 同指。
- **编号防撞**：`ls docs/tasks/ | sort -V` 末位 = TASK-113-batchP20-adjacency → TASK-114 = 顺延下一号（无跳号无撞号）。
- **基线算术双证**：§A unit 行（d3057cb[r59 已验 131/1826] → e6c7aaf 零测试零源码增量 → +1 新簿 +14 例 = 131+1 = **132 文件**、1826+14 = **1840 例** ✓）。
- **真机像素 MANUAL 移交留痕核**：任务单 §6 遗留观察项明示「真机像素验收（MANUAL——用户环境实测回路：双轨基座下框/箭头消除 + 滚动活动显隐时序体感）」+ tag message「真机像素 MANUAL 移交(用户环境箭头框消除验证)」+ 新簿头注「真机像素面 = MANUAL 项（jsdom 无渲染引擎——P12 口径延续）」三处留痕一致——用户环境回路义务（箭头框消除 + 双轨时序感）已显式移交，jsdom 断言面（computed 矩阵 + 事件驱动行为 + 规则锚）承载可自动化面。

---

## 尾注（发现/偏差/待定性——如实全列）

**发现汇总**：**无实现缺陷发现**（Issue #224 验收四条逐项成立 + 双轨本体/触发机制 file:line 亲读 + 语义矩阵五条断言亲读亲跑 + 基线时光复现 13/14 红逐字 + 变异四向咬合[三向研发红数逐字复现 18 红点 + 自创 MUT-④ 恒显形态 5 红] + 改锚 2 簿防吞锄核[强度不降反增] + 五门禁净态绿 + 写域 7 文件最小手术零越域）。

**观察项/偏差（非缺陷，如实登记）**：
1. **任务单 §2「composerLayout 净增 +12 行」数字口径偏差**：实际 `git diff --numstat` = **+36/−12（净 +24 行）**，`wc -l` 225 → 249 亲证——自述「+12」与任何可复算口径（总净增/去注记净增）均不合；「净增 ≤0 优先未达——机制三件最小完备面」诚实留痕的方向性结论不受影响（净增为正的事实两种口径下均成立），以 git numstat 为准登记。
2. **Issue REST 取址偏差**：任务书指令仓址 `teccc/Sdysyhj` 匿名 REST 返回 **HTTP 404**（拼写少一 c——重试两次同果）；实际远端 = `tecaccc/Sdysyhj`（`git remote -v` 亲证），改址取回 HTTP 200 双轨版正文——规格权威面完整闭合，零凭证纪律保持（`.env` 未读）。
3. **integration/unit flake 零出现**：已知预存 flake（golden-timing-interleave 四判据定性 + toolcards-inmessage 并行窗负载敏感瞬红——验收实录预登记）在本核验顺序窗口单次全量跑均未触发（unit 132/1840 绿 + integration 9 文件 50+1 绿 6.31s）——预登记未触发即无需启用复跑，如实记「零出现」，非异常信号丢弃。
4. **标准轨 hover/active 分档（44%/58%）不可表达**：scrollbar-color 标准属性无伪元素状态——webkit 轨独有细描面（任务单 §2 留痕「环境差异接受（同形态退 thin 口径）」）；Issue 验收 3「三态」由修法 3 的类切换两态（idle 透明对 / 活动主题色对）+ 主题三档实时重算（新簿 ②）+ webkit 轨 26/44/58 同步（新簿 ③）承载——论证级注记（修法 3 自身即为标准轨两态定义，实现与修法逐字对位）。
5. **audit 未入任务单 §6 自述**：本核验补跑 `npm audit --omit=dev` = found 0 vulnerabilities（rc=0）——登记性注记（r55~r59 同口径补跑先例）。
6. **npm ci 首跑成功零重试**；bundle 体积：media/main.js = 2,114,146 B（r59 报告留档 2,113,740 B → +1,406 B = composerLayout 触发机制 +36/−12 自然增量——gitignore 产物不入提交，重跑 build 后 `git status --short` 零 M 态字节守恒）；主仓/克隆净态：主仓 `git status --short` 前置态空（报告写入前亲证）；主仓零写纪律兑现（唯一产物 = 本报告；git 零写/零 stage/零 stash；`.env` 未读）；克隆终局 `git status --short` = 空 + 三文件 sha256 与 tag blob 交叉核证一致 + 基线 worktree 用毕移除（`git worktree list` 单工作树收敛）。

**待定性汇总**：无（全部核验面均有命令+输出/file:line 亲证闭合；观察项 6 项均为披露性/注记级——含 2 项自述数字/取址偏差登记，无待定性行为面）。

**结论重申**：**PASS（无保留放行）**。Issue #224 交付实质成立：双轨结构（标准属性基座全局 `*` thin + 透明对——用户环境无箭头无框即刻消除；webkit 药丸 P12 形态全量保持——兼容环境 6px 药丸；@supports 兜底分支退役[互斥重释为按环境正向路由]——Firefox 由基座直覆盖）；`--sd-scrollbar-thumb` 三板块静态派生色（rgba 字面避开 Firefox 64~112 color-mix 失效回退 + tokenZones 首匹配序零误伤双成立）；显隐机制双轨同改（sb-show 单类源——标准轨 scrollbar-color 实时重算 + webkit thumb 三档色）；触发源换轨（document 级 scroll capture 单监听 + capture/passive 形态 + 实例守卫 + 单目标切换前目标即摘 + 共享 400ms idle 定时器续滚刷新/静止复隐；悬停接线退役全仓零残留）；12 面统一（机制级 document capture + 全局 CSS 规则零前缀天然覆盖）；红先 13/14（thin-width jsdom 预绿探针口径如实）+ 变异四向（三向逐字复现 + 自创恒显形态 5 红）+ 改锚 5 例强度不降反增 + 既有族 1840 全绿零回退 + 五门禁净态绿（132/1840、9 文件 50+1 零 flake、tsc 0、build、audit 0）+ 写域 7 文件零越域 + tag 双证 + FR 面零涉入 + 真机像素 MANUAL 三处留痕移交——无实现缺陷，观察项 6 项如实登记均不影响结论。批 P21 滚动条双轨化 + 滚动活动显形交付验收通过（队列收官件）。

**实际用时**：约 20 分钟墙钟（预算 45 分钟；含 npm ci 首跑成功、五门禁亲跑[unit 132/1840 单次全量 112s + integration 50+1 6.31s + tsc/build/audit]、Issue #224 双轨版正文 REST 亲取[含 404 取址偏差定位重取]、7 文件 diff/numstat/name-status/越域对账、scrollbars.css 双轨本体 + composerLayout 触发机制 + 新簿 14 例 + 改锚 5 例断言体全量亲读、tokenZones 首匹配序分析、基线 worktree 时光复现 13 红/1 绿、四向变异含 /tmp 备份 sha256 双核证还原 + rebuild 生成物守恒 + 终局复绿 34/34、三簿定向联跑、tag 双证/FR 溯源/编号防撞/基线算术核、报告撰写）。
