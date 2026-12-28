# 批 O2 独立核验报告（交付 72a744d：#179 + #183 四连 + #182，TASK-086）

- 核验角色：独立核验 Agent（研发规范「测试 Agent·核验阶段」，fresh context）
- 核验时点：2026-12-29 会话（本机 4 核）；预算 90 分钟，实际用量约 55 分钟，无断点
- 执行环境：`/tmp/sdysyhj-verify-r36/repo`（`git clone --no-hardlinks` → `git checkout ready-for-verify-r36` → `npm ci --prefer-offline`）；
  交付 = **72a744d**（= ready-for-verify-r36 HEAD，`git rev-parse` 亲证）；基线 = **1a5d21c**（= 72a744d^）
- 主仓零接触（只读源）；零平台写操作（三张 Issue 正文 = 无 token 公共只读 GET 复核，`issues-179/183/182.json` 亲取留档 /tmp/sdysyhj-verify-r36/）
- 唯一产物 = 本报告。变异全程在 /tmp 克隆内，逐轮 sha256 备份→变异→定向跑→还原核证，收工 `git status --short` 干净 + `git diff HEAD` 零字节

## 1. 总结论

**PASS（交付 72a744d 准予放行）**——三张 Issue（#179/#183/#182）全部验收标准逐条亲证成立；门禁六面亲复跑全绿（integration 负载敏感 flake 为**预存面**，基线对照同签名同频红，单文件重跑恒绿——非本批引入，详 §7-O1）；研发 P-10 变异九项抽 7 复现全红 + 自创 2（含 aria-hidden 摘除面必含项）全红；重锚 9 文件判据**不减反严**（title/aria 全串断言迁入新文件且新增退役完备性锚）；i18n 双包程序化亲证零漂移；协议纪律（src/ 扩容面）python 亲证严格限定 lang 行。发现 3 项非阻塞观察（§7），无阻塞项。

## 2. 权威规格复核（Issue 正文三张全文——无 token 公共只读 GET）

`curl https://api.github.com/repos/tecaccc/Sdysyhj/issues/{179,183,182}` 亲取，三张均 **open**、标题/正文全文复核：

- **#179**（open）：方案 8 点（人类确认四点 = ①行名纯 id 三形态统一 ②desc 退役+reasoning 迁 chip ③底部钮 id 段+title/aria 保 ref ④可达性语义保全；另 ⑤data-model-ref 零改动 ⑥title 悬停兜底 ⑦搜索域保持 ⑧警示行全 ref）；验收标准 5 条。→ 与交付逐点对照全部兑现（§4.1）。
- **#183**（open）：U-12-2（modelMenu.ts:471/614/622/645 四点 + :647 语义错位）、U-12-3（lang 恒定 vs #162 en 包）、U-12-4（三容器 listbox 契约违例）、U-12-5（pin 纯键盘路径缺位）；验收标准 4 条。→ 全部兑现（§4.2；①面 1 处字面残留观察见 §7-O3）。
- **#182**（open）：motionExit aria-hidden 永驻（motion.ts:162 全仓零摘除路径、四弹层重开点、jsdom 无 matchMedia 零覆盖）；验收标准 3 条。→ 全部兑现（§4.3）。

任务单 TASK-086 的修向/落点描述与 Issue 正文及实际 diff 三方一致（其中「三容器契约形态二选一」「Shift+P 组合键」「desc 并入 option aria」三处研发定夺均有留痕且不违背 Issue 修向选项）。

## 3. 门禁亲复跑（A 面——全部亲跑，不采信自述）

| 门禁 | 命令 | 结果 |
|---|---|---|
| typecheck | `npm run typecheck` | ✅ exit 0，零输出 |
| build | `npm run build` | ✅ exit 0（esbuild 279ms；styles.css 生成物重拼传播，split-guard ④ 新鲜度断言绿） |
| unit | `npm run verify:unit` | ✅ **98 文件 / 1396 例全绿**（43.7s） |
| integration | `npm run verify:integration` | ⚠️ **8 文件 / 48 例**：全量并行跑 8 轮 5 红 3 绿（红项恒为同一例，见下）；**单文件定向跑（ui-golden-dom / defects-regression 各自）恒绿**。红例 = `golden-timing-interleave > 外部修改横幅出现 → 刷新消失 → 零复发（#D-01 窗口）`，断言 `waitFor 超时：刷新确认 toast` |
| 裸跑 | `npx vitest run`（无参） | ✅ **106 文件 / 1444 例全绿**（= 98 unit + 8 integration；R-25 修复态维持——收集面收敛无红噪声） |
| audit | `npm audit` | ✅ found 0 vulnerabilities |

**integration flake 基线对照（判读 = 预存负载敏感，非本批引入）**：独立 worktree 干净检出基线 1a5d21c（symlink node_modules 复用）全量 integration 5 跑 **2 红 3 绿**——失败测试/断言形态与本批工作树（5 红 3 绿）**完全一致**；两态单文件重跑均恒绿。净态绿 + 基线同签名红 = 负载敏感非代码回归（P-23 复跑窗口径；本机 4 核，真实 50ms 轮询 + 真实定时器 + fake-pi 子进程的时序敏感断言在并行负载下饿死）。研发任务单 §3 自报「本批 11 跑 2 红 / 基线 9 跑 3 红」同判读——亲证支持。

计数对账：基线 unit 亲跑 = **96 文件 / 1373 例** → 交付 98/1396，净增 +2 文件 +23 例，恰 = 新建两测试文件（15 + 8）——「净增 23 例全在新建两文件」亲证成立。

## 4. 核心面深验（B 面）

### 4.1 #179 行聚焦模型名（最重——人类确认四点 + 8 点全量）

| 设计点 | 亲证（命令/锚点） | 结果 |
|---|---|---|
| ① 行主名纯 id 三形态 | `modelMenu.ts` `buildModelItem`（:662-680）：`name.textContent = model.id`；三形态共源——置顶段行/分组段行计划节点均 `{kind:"row", entry}` 同走 `buildModelItem`（:467/:474 计划构造亲读）；警示行走独立 `buildModelWarnRow` 保持全 ref（:526） | ✅ 三形态统一 |
| ② desc 退役 + reasoning chip | desc DOM 构建段整段删除（diff 亲读，`model-item-desc` 全仓 webview TS 零命中）；chip ④ `if (model.reasoning === true)` + `d("model.menu.reasoningChip")`（:727-733）；CSS `.model-item-desc` 规则退役（composerInteractions.css 删 10 行，选择器零命中——styles.css 生成物同步传播，diff 亲证仅传播无手改） | ✅ |
| ③ 底部钮 id 段 + title/aria 保 ref | `main.ts` `modelIdFromRef`（/ 或 : 分隔位后段，无分隔符整串）+ `:991` 钮名 + `:992` `title = model \|\| 模板动作提示`；`aria-label` 既有 `当前模型：${model} · thinking …` 全串未动（:1000-1005 亲读） | ✅ |
| ④ 可达性语义保全 | 行 `option.setAttribute("aria-label", label)`（全 ref，:645）——新增面；chip 补 title/aria-label 双承（:686/:694） | ✅ |
| ⑤ **data-model-ref 匹配键零改动（重点亲证）** | 全仓 webview `data-model-ref` 仅 4 处引用全在 modelMenu.ts；两处功能行代码剥离注释后**逐字节相同**（`row.getAttribute("data-model-ref") === picked` / `option.setAttribute("data-model-ref", label)`——仅行尾注释延长 + 行号漂移）；键值仍 = `label` 全 ref；键盘协议 `setCommands`（names = 全 ref 串，:170-176）与 `matchModels` 搜索域 diff **零触碰**（grep diff 空） | ✅ 纯展示面手术成立 |
| ⑥ title 悬停兜底 | `name.title = label`（完整 provider/id，:666） | ✅ |
| ⑦ 搜索域保持 + 分片落位 | `clipModelRangesToId`（label 命中区间 clip 至 id 段；provider 段命中整区间落 id 外摘除——行零分片但可见）；`matchModels` 未触碰 | ✅ |
| ⑧ 警示行全 ref | `buildModelWarnRow`：`${ref} · ${d("model.menu.unavailable")}` | ✅ |

回归面：#97/#134 键盘（model-menu-keyboard/m1/guard）、#131/#132 分组 pin（m1/optimistic/batch-b）、#133 分片（m1）、#78 chip 族（model-rich-row）——§6 对抗回归全绿。

### 4.2 #183 U-12 P3 族四连

**① 4 处 zh 收编 + :647 语义修**：基线五行（:471 警示行 / :614 cw title / :622 价格 title / :645 pin aria-label / :647 未置顶 title 复用组头键）`git show 1a5d21c` 亲读确认硬编码原文 → 交付全部改走 `d()`（diff 亲读）。en 包断言 + zh 回归断言在 model-menu-batchO2（:261/:303）。字面 grep 见 §7-O3（1 处预存搜索同义词残留，非 U-12-2 列举面）。

**② html lang 注入（授权扩容面）+ 热切同步**：
- chatPanel.ts `getHtml`：`vscode.env.language.toLowerCase().startsWith("en") ? "en" : "zh-CN"` + `<html lang="${htmlLang}">`；与 `setLocale` 归一逻辑**逐字符同口径**（en* → en，其余 → zh-CN）✅。
- 热切同步：`i18n.ts` `setLocale` 尾部 `document.documentElement.setAttribute("lang", currentPack)`（jsdom 外防御跳过）✅；测试 ② config 载荷 `locale: "en-US"` → `lang="en"`、`"zh-CN"` → `lang="zh-CN"` 断言在位。
- **协议纪律（python 扩容面核对）**：`git diff 1a5d21c..72a744d -- src/` = **仅 chatPanel.ts 1 文件**；逐行枚举 = +4 行（3 行注释 + 1 行 htmlLang 派生）−1 行（`<html lang="zh-CN">` 模板行替换），**代码面 = 恰 2 行（1 派生 + 1 模板替换）**——授权口径「仅 getHtml lang 注入」严格兑现，模板其余零触碰。
- 测试基建配套：vscode-stub.ts / prod-vscode-stub.js 各补 `env.language`（缺省 zh-CN）——defects-regression vsix 布局复现路径 5 例亲跑绿。

**③ 三容器契约（presentation + 内层 listbox）**：
- model-menu：装载期 `modelMenuEl.setAttribute("role","presentation")` + aria-label 摘除；渲染期重建 `.model-menu-list`（role=listbox + `d(listLabel)`）；组头 `buildModelGroupSection`（role=group + aria-labelledby 挂接，optgroup 形态）；搜索框/提示行/注记留容器层——结构断言（容器直子 = 搜索框；listbox 直子全 group；option 全落节内）在 model-menu-batchO2 ③-1 ✅。
- sessions-menu：同构手术 + `renderSessionRows` 内层重建（label「历史会话」随迁；运行组 role=group；空态注记留容器层；新建入口 = listbox 末位 option 殿后）✅（③-2 断言空态/运行组/殿后位三面）。
- send-mode-menu：main.ts 装载期手术 + 内层重建（label「插话模式」随迁）；**desc 语义并入 option aria-label（`插话 · 说明文本`）+ desc 转装饰面 aria-hidden** ✅（③-3 断言 aria-label 含全义 + desc aria-hidden="true"）。
- CSS 配套：`.model-menu-list/.model-menu-group/.sessions-menu-list/.sessions-menu-group/.send-mode-menu-list { display: contents }`（composerInteractions.css 源模块 + styles.css 生成物同步）——布局透明语义保持。
- 研发定夺（形态①「容器改 presentation + 内层重建」而非「子元素移出容器」）留痕在案且理由成立（搜索框/组头视觉序必须留弹层内）。

**④ Shift+P 纯键盘 pin**：`modelMenu.ts:409-421`——`shiftKey && !ctrl && !meta && !alt && key.toLowerCase()==="p"`；`preventDefault`（P 不落搜索框——测试断言 `searchEl().value === ""`）；**`togglePinModel(model)` 单源复用**（:769 亲读：`isRunning()` 运行态守卫 + FIFO 串行队列 + 乐观重排 + refocus 全内聚，与指针路径同函数）；pin aria-label 朗读 = `d(pinAction/unpinAction {ref})` 全 ref。双态翻转/运行态零派发/Ctrl+P 零触发/无 Shift 零触发四断言在 model-menu-batchO2 ✅。

### 4.3 #182 弹层重开 AT 不可见（P2 BUG）

- **出场终态摘除**：`motionExit` → `pending.finish` 单点（`el.removeAttribute("aria-hidden")` 与 `sd-motion-out` 摘除同点、`done()` 前）——transitionend 主路径与 80ms 兜底**双路径同点**（两路径均收敛调 `pending.finish`，源码 :162-195 亲读）✅。
- **重开守卫**：`motionEnter` 入口 `if (el.hasAttribute("aria-hidden")) el.removeAttribute("aria-hidden")`——单源覆盖四弹层（modelMenu :827 / sessionsMenu :246 / usageMeter :272 / main send-mode :1554 全走 motionEnter，grep 亲证；**contextMenu.ts 亦同覆盖**——第五受益面，域外零越界）✅。
- **matchMedia mock 基建亲证**：`test/helpers/webview-motion.ts` 新建——CSSOM View §4.2 契约锚注记在文件头；mock 返回 MediaQueryList 形（matches 单值 + addEventListener/addListener 空操作 + onchange null）；消费面 `osMotionPreferred()` 仅读 `matches`（motion.ts :69-77 亲读——正向查询 `(prefers-reduced-motion: no-preference)`，无 change 监听消费），桩零派发 change 与真实契约消费面一致 ✅。
- **关→开循环 aria-hidden 恒 false 断言**：popup-reopen-aria ① 双轮循环断言 `getAttribute("aria-hidden") === null`（属性缺席 = AT 可见——issue「恒 false」的等价强形态）；出场过渡期在位（#158 语义）单独断言 ✅。
- **动效关路径零变化**：motion.ts 全批 diff = 仅 2 处新增（守卫 4 行 + finish 摘除 1 行）；门控关路径（`!motionEnabled()` → `return` / `done()` 直调）零触碰；popup-reopen ⑤ 断言零挂载 + 同步 hidden ✅。
- **#158 编排语义回归**：motion-batchM4 全量绿（§6）；出场期 aria-hidden 在位断言（popup-reopen ① 前段）零回退。

### 4.4 i18n 纪律（python 程序化亲证）

`webview/i18n.ts` 基线 vs 交付结构化提取对照（KEY_TABLE / PACK_ZH_CN / PACK_EN 三数组含对象条目解析）：
- 计数：39/39/39 → **47/47/47**（三面等长维持）；
- 新增恰 **8 键**（model.menu.listLabel / unavailable / contextChip / priceChip / pinAction / unpinAction / pin / reasoningChip）以**连续块插入 index 30**（model.menu.imageAccepts 之后）——三数组同位同序；
- **既有 39 条 zh + 39 条 en 逐字节零漂移**（重建对照 `KT/ZH/EN reconstruction identical = True ×3`）；
- zh/en 占位符逐键对齐（{n} / ${in}/${out} / {ref}）；
- `d()` 函数体、`PACKS` 表、复数形态逻辑零触碰（diff 亲证仅 setLocale +lang 行 + 表增量）。

### 4.5 协议纪律

`git diff 1a5d21c..72a744d -- src/` = chatPanel.ts 唯一文件、代码面恰 2 行（§4.2②，python 逐行枚举亲证）；webview/test 域 23 文件全落任务单 §4 清单域；无 git commit/tag/stash/branch 写操作（clone 内仅 checkout 只读）；零平台写操作（三 GET 外零请求）。

## 5. 变异自证（C 面——研发 9 向抽 7 复现 + 自创 2，全部亲做，逐轮 sha256 核证）

协议：/tmp 备份 → python 锚点变异 → 定向 vitest → 还原 → sha256 与原值比对（mutate.sh 框架，每轮 `restored: match: yes` 亲证）；收工 `git status --short` 干净 + 两测试文件复绿 23/23。

| # | 变异（本核验锚点口径） | 定向跑 | 对照研发自报 |
|---|---|---|---|
| M1 | #182 出场终态摘除行删（motion.ts finish 内 removeAttribute 行） | popup-reopen **4 红**/8（①②④⑤） | 4 红/8 ✅ 一致 |
| M2 | #182 motionEnter 守卫删（4 行整段） | popup-reopen **2 红**/8（③⑤——③注入位在出场终态后，守卫独立可判） | 2 红/8 ✅ 一致（M2 首跑 0 红的断言缺陷修复后形态复现成功） |
| M3 | #179 行主名回退全 label（textContent + 分片 slice 全链回退，较研发单行口径更宽） | model-menu-batchO2 **2 红**/15（①⑤） | 1 红/15（口径差：本核验连带回退分片 slice 故多红 1——守卫红性本身成立） |
| M5 | #183② getHtml lang 回退恒定 zh-CN | popup-reopen **2 红**/8（lang ①③） | 2 红/8 ✅ 一致 |
| M6 | #183③ model-menu 容器 presentation 手术删 | model-menu-batchO2 **1 红**/15（③-1） | 1 红/15 ✅ 一致 |
| M7 | #183④ Shift+P 分支短路（条件前置 false） | model-menu-batchO2 **1 红**/15（④-1） | 1 红/15 ✅ 一致 |
| M9 | #179 底部钮回退全 ref | model-menu-batchO2 **2 红**/15（③ + 源码锚） | 2 红/15 ✅ 一致 |
| S1（自创·必含 aria-hidden 摘除面） | motionEnter 守卫降级 remove → `setAttribute("aria-hidden","false")`（字面 false vs 属性摘除的语义面） | popup-reopen **2 红**/8（③⑤） | —— 新增守卫面 |
| S2（自创） | #179-④ 删除行级 `aria-label = label` 全 ref 挂载 | batchO2 + model-rich-row **2 红**/25（④ + rich-row 重锚例） | —— 新增守卫面 |

结论：**9/9 变异全红**（7 复现 + 2 自创），无「不可红」断言缺陷残留（M2 教训修复后守卫独立红性亲证）；研发自报计数 5/7 逐值一致（M3 口径差如注）。

## 6. 对抗回归 + P-08（D/E 面）

**定向套件（全部亲跑）**：
- 新建两文件：model-menu-batchO2 **15 例** + popup-reopen-aria-batchO2 **8 例** = 23/23 绿（两文件联合跑 1.36s 复绿验证）。
- 重锚 9 文件：model-menu-m1 / model-rich-row / model-switch-optimistic / provider-brand-icons / session-header-dropdown / input-area / webview-batch-b / webview-batchA-behavior / webview-split-guard = **9 文件 154 例全绿**。
- 关联回归（#97/#131/#132/#134/#133/#80/#158）：model-menu-guard + model-menu-keyboard + model-menu-running-note + motion-batchM4 + commandMenu = **5 文件 81 例全绿**。

**重锚 9 文件 diff 亲读（判据不减反严判定）**：
- model-rich-row：desc 断言改「零节点」+ **新增** aria-label 全 ref / data-model-ref 全 ref / reasoning chip 双态四断言；CSS 契约新增 `.model-item-desc` 规则**退役完备性锚**（零命中即绿）——净加严。
- webview-batchA ④-2：同卡对照锚 → 退役完备性 grep 锚（同向加严）；④-4 title 兜底保持（textContent 改 id、title 仍全 ref 断言在位）。
- model-switch-optimistic ×9：钮名断言改 id 段；title/aria 全串断言**迁入** model-menu-batchO2 ③（`title = "new-api/glm-5.3"` + `aria-label = 当前模型：new-api/glm-5.3 · thinking high`——原文件本无 title/aria 断言，净面为加）。
- session-header-dropdown / input-area：容器契约重锚 + 殿后位断言改挂内层 listbox（语义等价迁移 + 新增 listbox role/label 断言）。
- 其余（m1/batch-b/provider-brand-icons）：纯 id 展示名重锚，过滤域/去重/组头语义断言全保持（`toBe` 收紧原 `toContain`——**形式上更严**）。

**split-guard 行数 pin 亲证**：`wc -l` 实测 main.ts **2663** / sessionsMenu **326** / modelMenu **903**（670 + 370 + 455 合计 **5387**）/ composerInteractions.css **535** / styles.css **3757**——与 pin 倸逐值相等，归因注记在位（+33/+34/+96/−10+11）；split-guard 7 例绿。

**P-08（npm view 亲跑）**：`@earendil-works/pi-coding-agent` registry 最新 **1.12.0** vs lock **1.8.0**（落后 4 minor——R-43/R-78 域预存漂移维持，第 59 轮台账「delta 剖析入 M2 收官或独立批」处置在案）；minimatch registry 11.0.28 vs override 11.0.10（预存 18 patch 落后，台账在案）；dompurify 3.5.2 / marked 18.4.4 / highlight.js 11.13.0（registry 面，本批零依赖触碰——changed-files 无 package.json/lock）。**audit = 0** ✅。本批无新漂移引入。

## 7. 残差、观察项与处置建议（无阻塞项）

- **O1（预存 flake，非本批引入——留痕不阻塞，建议移交）**：`ui-golden-dom > golden-timing-interleave` 全量并行跑间歇红（本机 4 核：交付 8 跑 5 红 / 基线 5 跑 2 红，同签名同断言），单文件恒绿。基线 parity 亲证排除本批归因；但**本机频次显著高于研发自报（2/11）**——负载敏感度与核验机核数相关。建议：历史 flaky 区域抽查优先名单（研发任务单已自报移交意向）+ 考虑该例 vitest `pool: 'forks'` 单线程化或轮询窗放宽。**判读：不阻塞本批放行。**
- **O2（任务单计数勘误建议）**：TASK-086 §0「收工 git diff --name-only **21 项**（**18 改** + 3 新建）」与 §4 头「改动 18」——实际 `git diff --name-only` = **23 文件（19 改 + 4 新建**含任务单本体**）**；逐项清单本身列举正确（数出来就是 19），仅头部算术口径失实。无写域越界（23 项全落声明域）；建议下批台账顺手勘正，无需回流。
- **O3（#183① 验收字面口径注记）**：「模型菜单域 grep 硬编码 zh 零命中」字面上未 100% 满足——`modelMenu.ts:239` 存留 1 处 zh 字面量 `"图片"`（**预存**：#78 图像模态搜索同义词 tokens `["vision","图片"]`，基线同位置同文，属匹配域关键词非展示文案，不在 U-12-2 五点列举面）。U-12-2 列举的 5 处展示文案点全数收编 d() 且 en/zh 双包断言在位。**判读：实质验收成立，字面 grep 判据如需绝对零命中属后续 i18n 分期决策（#162 方案 5 余域同族），不构成回退。**
- **残留声明复核**（任务单 §4 残留①②③）：styles/composerInteractions 各 1 处 `.model-item-desc` **注释**提及（选择器零命中，grep 亲证）✅；sessions/send-mode 内层 label 硬编码 zh（#162 分期未及，#162 方案 5 / TASK-078 留痕域）✅ 属实；无其他遗留 ✅。
- 版本面：本批未发版（v0.1.52 = 批 O1 态维持，package.json/CHANGELOG/tag 三面亲证无本批触碰）——与「批 O1 收官后顺延立项、批 O2 待验收后发版」流序一致。

## 8. 关键计数汇总

| 维度 | 值 |
|---|---|
| 交付 / 基线 | 72a744d / 1a5d21c（ready-for-verify-r36 = HEAD 亲证） |
| 变更面 | 23 文件（19 改 + 4 新建；src/ 仅 chatPanel.ts 2 代码行）+1319/−124 |
| 门禁 | tsc 0 ✅ / build ✅ / unit **1396/98** ✅ / integration 48/8 ⚠️预存 flake（基线 parity）/ 裸跑 **1444/106** ✅ / audit 0 ✅ |
| 净增测试 | +23（15 + 8，恰两新建文件；基线 1373/96 亲跑对账） |
| 变异 | **9/9 红**（研发向复现 7：M1=4 M2=2 M3=2(口径差) M5=2 M6=1 M7=1 M9=2；自创 2：S1=2 S2=2）；逐轮 sha256 还原核证 9/9 match |
| 对抗回归 | 重锚 9 文件 154 例 + 关联 5 文件 81 例 + 新建 23 例全绿 |
| i18n | +8 键三面同序同位（index 30 连续块）；既有 78 条（39×2）逐字节零漂移 |
| split-guard pin | 2663/326/903/5387/535/3757 全实测相等 |
| Issue 状态 | #179/#183/#182 三张 open（GET 亲证）；零平台写 |
| 观察 | 3 项（O1 预存 flake / O2 任务单计数勘误 / O3 grep 字面口径）——均不阻塞 |
| **总结论** | **PASS——准予放行** |

——独立核验 Agent 落笔。本报告为唯一产物；/tmp 核验沙箱（repo 克隆 + baseline worktree + 变异备份）留查，无仓库污染（收工 git status 干净、HEAD 72a744d 未动、主仓零接触）。
