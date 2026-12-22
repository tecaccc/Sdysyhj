# 独立核验报告 ｜ 批次 G1：#105 flex 滚动链修复 + #104 状态行瘦身（交付 868106d，TASK-062）

> 核验轮次：r17（fresh context 独立核验 Agent）。**全部命令亲跑、全部锚点亲读、变异亲做——研发自述（TASK-062/commit 报文）一律当宣称对照，未采信为证据。**

## 1. 证据头（环境与取证链自证）

| 项 | 值（亲证） |
|---|---|
| 核验角色 | 独立核验 Agent（研发规范「测试 Agent·核验阶段」，fresh context） |
| 主仓 | `/data/workspace/Sdysyhj`（**只读，全程零触碰**——执行区独立克隆） |
| 执行区 | `/tmp/sdysyhj-verify-r17/repo`（`git clone --no-hardlinks` → `git checkout ready-for-verify-r17`，HEAD = `868106d005d1b202fa9e95d8eb0cc138db234f8b` 亲证） |
| 交付 / 基线 | 交付 `868106d`（`fix(ui): #105/#104——批 G1 滚动链修复+状态行瘦身(TASK-062)`）；基线 `868106d^` = `162fe2c`（`git log --format="%H %P" -1` 亲证父子关系） |
| 工作树 | `git status --porcelain` = **0 行**（克隆后、每轮变异还原后、终态四处亲证；含 `dist/`/`media/` 构建产物均 gitignore 未入树） |
| 依赖 | `npm ci --prefer-offline --no-audit --no-fund` 一次成功（esbuild/protobufjs allow-scripts 警告不阻断；tsc/vitest 可用亲证） |
| 规格源 | Issue #105/#104 正文经**无 token 公共只读 GET** 亲取（`api.github.com/repos/tecaccc/Sdysyhj/issues/105|104`，JSON 落 `/tmp/sdysyhj-verify-r17/issue10*.json`；两 title 与正文本报告全程以此为准——**零平台写操作**） |
| 唯一正式产物 | 本文件（`/tmp/sdysyhj-verify-r17/report-batchG1.md`）；变异备份用后即清（m1~m4 backup 与 sha 临时件全删，`ls` 亲证仅余 issue JSON + repo + 本报告） |

## 2. 门禁亲复跑（宣称 vs 实测）

| 门禁 | 宣称（TASK-062 §4） | 实测（亲跑） | 判 |
|---|---|---|---|
| typecheck | exit 0 | `npx tsc --noEmit` exit 0 零输出 | ✅ |
| build | exit 0 | `node esbuild.mjs` exit 0（dist/extension.js 128,759B + media 双 bundle；esbuild 60ms） | ✅ |
| unit | 63 文件 / 862 例 | `npx vitest run test/unit`：**63 passed (63) / 862 passed (862)**，23.13s 零失败零跳过 | ✅ **精确同值** |
| integration | 48 例 | `npx vitest run test/integration`：**8 passed (8) / 48 passed (48)**，5.29s | ✅ **精确同值** |
| 裸跑 | — | `npx vitest run`：**71 passed (71) / 910 passed (910)**（63+8 文件 / 862+48 例自洽） | ✅ 全绿 |
| audit 双口径 | 0 | `npm audit`：found 0 vulnerabilities；`npm audit --omit=dev`：0；`--json` 汇总 info/low/moderate/high/critical/total **全 0** | ✅ |

新测试文件定向：`layout-chain-guard.test.ts` 单跑 **4/4 绿**；`header-status-display.test.ts` 单跑 **16/16 绿**（`it(` 源码计数 16，交付前 12——**12→16 精确成立**）。

## 3. 逐 Issue 独立取证（对照 Issue 正文验收标准，全部亲读亲跑）

### 3.1 Issue #105：#chat-main 缺 min-height:0（旧会话输入框被裁）

**① 修复本体（一行守卫）亲读**：`webview/styles/styles.css:2033-2044` live 规则 `#chat-main` = `flex:1` + `min-width:0` + **`min-height:0`（:2041 守卫本体）** + `display:flex` + `flex-direction:column`——**双轴收缩守卫成对在位**，随行守卫注释（§4.5 机理注记）在位。diff（`git diff 868106d^..868106d -- webview/styles/styles.css`）唯一改动 = 该规则内 +7 行注释 +1 行声明，零连带面。

**② #86 变更链复盘（根因成立性独立推演）**：
- `git show fbce1cc -- webview/styles/styles.css` 亲证 #86 交付（批次 E）把 `#app-shell` 由 `flex-direction: row; align-items: stretch` 改 `flex-direction: column`（+100vh + overflow:hidden 原样）；
- `git show fbce1cc:…styles.css` 与 `git show 868106d^:…styles.css` **双点亲证**：两时点 `#chat-main` 均只有 `min-width:0` 无 `min-height:0`（守卫缺失自 #86 起潜伏至本批）；
- 推演链独立成立：行布局时代 `#chat-main` 高度 = 交叉轴 stretch（=100vh，不受 min-height:auto 约束）→ #86 列回归后 `#chat-main` 成为**列轴 flex 项**，`min-height:auto` = 内容最小高度，`#messages` 滚动容器对父链 intrinsic 贡献非零（= 全部历史消息固有高度）→ 旧会话长历史撑开主列超出 100vh → 底部被 `overflow:hidden` 裁切 → `#input-area` 出视口。DOM 链亲证（`src/panel/chatPanel.ts:649-685`）：`#app-shell > #chat-main > (#header/#messages/#errors/#input-area)`——`#messages` 为 `#chat-main` 列向子项，链路与根因叙述完全吻合。
- `#settings-screen`（:2453）既有 `min-height:0` 为独立同构先例规则，本批零触碰（diff 亲证）。

**③ #messages 滚动链完整亲证**：live `:288-292` `#messages` = `flex:1` + `overflow-y:auto`——min-height:0 放行收缩后长历史由消息区**内部滚动**收纳（溢出非 visible 的 flex 项自动最小尺寸归零只作用于自身，父链收缩靠 #chat-main 守卫——与 Issue 机理注记一致）。

**④ layout-chain-guard 4 例断言面亲读**（新文件 139 行全文亲读 + 单跑 4/4）：
- ① 静态源锚 3 例：`#chat-main` 双轴 min-width/min-height + flex:1/列向；`#app-shell` 列布局+100vh+overflow:hidden 裁切面；`#messages` flex:1+overflow-y:auto——剥注释匹配规则本体（hidden-guard 同口径，注释字面量不计）；
- ② DOM 挂载级 1 例：真实 `getHtml` 模板 + 真实 styles.css `<style>` 注入 + **300 段长历史**入 `#messages-col` → computed 声明锚：`#chat-main` min-height=**"0px"**（注释明示修复前 jsdom 实测 "auto"——变异 M1 亲证该值真实翻转为 "auto"）+ `#app-shell` height="768px" + overflow=hidden + `#messages` overflow-y=auto + `#input-area` 在壳内 + 长历史本体 ≥300 非空转；
- **#D-10 jsdom 布局限注记亲证在位**：文件头明注「jsdom 无布局引擎，测不出真实裁切像素——双防线=静态源锚+声明级 computed 锚」，断言旁明注「#D-10 注记：声明锚非像素锚」；真机视口可见性自判为 MANUAL 面（§7）。

**判：#105 修复属实**（验收 2/3/4 门禁面成立；验收 1 真机面 = MANUAL，§7）。

### 3.2 Issue #104：状态行信息瘦身（模型名/thinking 拼段退役）

**① 拼段退役亲读（STATE_TEXT 单源 + tok/s）**：live `webview/main.ts:722-730` `refreshStatusLine()` 函数体 = `let text = STATE_TEXT[runState]`（**STATE_TEXT 单源**：空闲/启动中/运行中/已中止/错误）+ running 实时 `· N tok/s` / idle 定格 `上轮 N tok/s` 段原样。基线对照（`git show 868106d^:webview/main.ts`）：交付前为 `` `${currentModel || "(未设置模型)"} · ${currentThinkingLevel || "—"} · ${STATE_TEXT[runState]}` `` 模板拼段——**退役前实况与 Issue 追溯锚（main.ts:717-725）吻合**。

**② 「(未设置模型)」占位退役 grep 亲证**：全仓 grep 字面仅 5 类命中——`main.ts:703`（`refreshHeader` 按钮消费 `model || "(未设置模型)"`，规格指定承载位）、`:720`（函数 doc 注释文字）、测试断言 4 处；**`refreshStatusLine` 函数域（:722-730）零命中**——占位不再驱动状态行，未设置态由底部模型钮承载（jsdom 断言双锚：状态行零占位 + 钮 = "(未设置模型)"，单跑绿亲证）。

**③ title 纯状态语义（chatPanel.ts 模板）亲读**：live `src/panel/chatPanel.ts:678` = `title="会话状态（运行状态 · 速度）"`（基线为「运行状态 · 模型 · 速度」——模型段字面退役）；webview 侧 `statusLine` 元素唯一写点 = `refreshStatusLine():729`（grep 全景亲证，无第二写点）。

**④ 按钮消费零回退（#81 唯一常驻位）**：live `refreshHeader()`（:698-711）按钮消费保持——`modelNameEl.textContent = model || "(未设置模型)"` + `modelThinkingEl.textContent = thinkingLevel && thinkingLevel !== "off" ? \`· ${thinkingLevel}\` : ""`；`currentModel`/`currentThinkingLevel` 变量保留有据（grep 消费面：#79 信息卡 title :1129 + 模型菜单当前项标记 :2162——Issue 边界「不动信息卡」如实）。**model_info 双写点只删状态行消费**：`refreshHeader` 内 `refreshStatusLine()` 调用已删（注释注记 :706-708），状态行刷新改由 `setRunState:775` / `usage_info:1249` 驱动（grep 调用面全景亲证）。

**⑤ model_info 协议零改动亲证**：`git diff 868106d^..868106d -- src/panel/messages.ts` = **0 行**（本命令亲跑，空输出）；协议域全量绿（protocol 等 63 文件门禁面佐证）。

**判：#104 瘦身属实**（验收 1/2/4 成立；验收 3 FR 修订 = §8 挂账移交项，非本交付写权面）。

## 4. 变异自证（亲做：/tmp 备份→变异→定向跑→还原，逐轮 sha256 核证）

| 轮 | 变异（亲写） | 定向跑实测 | 红值 | 还原核证 |
|---|---|---|---|---|
| M1（复现研发向·#105） | 删 `#chat-main` 的 `min-height: 0`（精准删该规则块内单行；#settings-screen 同名行 :2457 亲证完好——首轮 sed 误伤双行已发现并重做） | `layout-chain-guard`：静态锚红（`expected '#chat-main {…' to match /min-height:\s*0/`）+ DOM computed 锚红（**`expected 'auto' to be '0px'`——修复前值实测即 "auto"，根因面活复现**） | **2 红 / 4**（与 TASK-062 宣称 2 红同值） | sha256 复原一致（`1aece1d2…`）→ 4/4 复绿 ✅ |
| M2（复现研发向·#104） | `refreshStatusLine` 拼段复活（恢复 currentModel/thinking 前缀模板） | `header-status-display`：信息瘦身红（glm-4.7/high 上屏）+ 占位退役红（"(未设置模型)" 上屏）+ 退役面源码锚红（函数域 currentModel 命中） | **3 红 / 16**（与 TASK-062 宣称 3 红同值） | sha256 复原一致（`6635a4e5…`）→ 16/16 复绿 ✅ |
| M3（自创 A·对称面） | 删 `#chat-main` 的 `min-width: 0`（行布局横向守卫回退——#105 对称面回归） | `layout-chain-guard`：静态锚红（`to match /min-width:\s*0/` 失败） | **1 红 / 4** | sha256 复原一致（`1aece1d2…`）→ 4/4 复绿 ✅ |
| M4（自创 B·tok/s 退役） | `refreshStatusLine` 删两段 tok/s 追加（running 实时+idle 定格段退役） | `header-status-display`：tok/s 段回归用例红；`composer-batch-a`：A-④ 速度面 4 例红（实时段/静默隐藏/完成定格/格式契约——**双文件锁**） | **5 红（1/16 + 4/…）** | sha256 复原一致（`6635a4e5…`）→ 两文件 47/47 复绿 ✅ |

**变异红合计 11**（复现 2 轮 5 红 + 自创 2 轮 6 红）——≥1/项达成且超配（2 自创）。全部红捕获、全部还原核证一致；M1 附带产出根因面活证据（computed min-height 修复前 = "auto"）。

## 5. 对抗回归（定向复跑 + 重锚判读）

**定向七文件复跑全绿**（`npx vitest run` 逐文件亲跑）：

| 文件 | 用例 | 判 |
|---|---|---|
| layout-chain-guard | 4/4 | ✅ |
| header-status-display | 16/16 | ✅ |
| header-convergence | 11/11 | ✅ |
| model-rich-row（#81 按钮交付面） | 10/10 | ✅ |
| usage-row-rich（#81 计量表面） | 12/12 | ✅ |
| webview-batchA-behavior（A-④ 同面） | 18/18 | ✅ |
| session-header-dropdown（TASK-058 批 32 用例——#86 列回归链同族面） | 32/32 | ✅ |

合计 **7 文件 / 103 用例全绿**（合跑同值 103 passed 亲证）。

**重锚判读（header-status-display 12→16，用例名清单逐条对照亲读）**：
- **10 例原样保留**（#83 ①③④ 全部既有面：零监听零派发×2、CSS 纯展示面、命令面三锚、QuickPick 保留、宿主路由退役锚、行盒四锚 28px/双钮恒等/行向容器/行高）——零触碰；
- **2 例改写**（Issue 验收 4 明文授权「状态行拼段相关既有断言改写」）：title 语义例（保留面 `not.toContain("点击")`/`toContain("会话状态")` 原样，**新增** `not.toContain("模型")`，模板锚由前缀 `title="会话状态` **收紧**为全字面 `title="会话状态（运行状态 · 速度）"`——收紧非放宽）；内容功能保持例翻转为信息瘦身（保留面 `toContain("运行中")` 原样保留，退役面改断不存在）；
- **4 例新增**（占位退役/按钮零回退/退役面源码锚/tok/s 回归）——纯增量收紧。
- **判：精确重锚，非放宽**（既有面语义零放宽、锚字面收紧、退役面断言翻转系规格授权的语义翻转）。

## 6. P-08 上游依赖监视（亲跑）

| 项 | 实测 | 判 |
|---|---|---|
| lock/manifest | package.json = `1.8.0`（精确无浮动）；package-lock `node_modules/@earendil-works/pi-coding-agent` = `1.8.0`（resolved registry.npmjs.org tgz） | ✅ |
| registry | `npm view @earendil-works/pi-coding-agent version` → **1.11.0**（与在册监视口径一致——**无新跳变**） | ✅ |
| audit | `npm audit` / `--omit=dev` / `--json` 六档全 0（§2 门禁表） | ✅ |

## 7. NFR 留痕（真机批——jsdom 不可见面，列 MANUAL）

| 项 | 面 | 状态 |
|---|---|---|
| #105 验收 1 | 真机/浏览器：旧会话（长历史）切换后输入区可见 + 消息区内滚观感（截图留痕） | **MANUAL**（jsdom 无布局引擎——layout-chain-guard 文件头 #D-10 注记自判在位；静态+声明双锚已锁回退面，变异 M1/M3 红证） |
| #104 观感面 | 真机：状态行瘦身后观感（空闲态仅「空闲」、运行态「运行中 · N tok/s」） | **MANUAL**（jsdom 断言面已锁内容语义，观感列真机批） |

## 8. 纪律自证 + 挂账移交项（如实记）

- **主仓零触碰**：全程仅在 `/tmp/sdysyhj-verify-r17/repo` 克隆内操作（mkdir/clone/checkout/npm ci/测试/变异/还原）；`/data/workspace/Sdysyhj` 只读零写。
- **零平台写操作**：Issue #105/#104 仅无 token 公共 GET（JSON 落盘只读；未回写/未评论/未标签/未变更状态——两 Issue state 均为 open 亲证）。
- **零 git 写**：无 commit/tag/branch/stash；工作树 porcelain 全程 0 行（含终态）。
- **变异卫生**：4 轮备份用后即清（m1~m4 backup + sha 临时件全删，`ls /tmp/sdysyhj-verify-r17/` 终态仅 issue104/105.json + repo + 本报告）；变异还原后**裸跑全量 71/910 复绿 + 双目标文件 sha256 与原始逐一相符**（1aece1d2…/6635a4e5…）——零残留亲证。
- **挂账移交项（非本交付缺陷，研发明示移交——本核验如实登记）**：
  1. **FR-MOD-01① 澄清修订留痕**（Issue #104 方案 4/验收 3）：`docs/requirements.md:93` FR-MOD-01 现文仍含「状态栏为纯展示面（当前模型/运行状态/速度…）」——模型展示载体已退役，该句现陈旧待修订；TASK-062 §5.2 明示移交总调度裁决通道（研发无 requirements.md 写权，TASK-057 §1 同构先例）。**未静默丢弃，挂账在案**。
  2. **#D-14 索引行补录**（TASK-062 §5.3 同移交）。
- **首变异教训留痕**：M1 首用 `sed 's/^  min-height: 0;$//'` 会同删 #settings-screen 同名行——已发现、还原、改用 python 规则块内精准删行重做（对全文件 grep 亲证仅目标行消失）。此为核验方自误自纠，不影响交付判读。

## 9. 总结论

# 批 G1（868106d）独立核验：**PASS**

- **门禁 6/6 全绿且计数精确同值**（unit 63/862、integration 8/48、裸跑 71/910、audit 双口径 0、typecheck 0、build exit 0）；
- **#105 四要素全部属实**（守卫成对亲读 + #86 变更链双点复盘根因独立成立 + 滚动链完整 + 4 例断言面含 #D-10 注记，4/4 绿）；
- **#104 五要素全部属实**（STATE_TEXT 单源+tok/s 亲读 + 占位函数域零命中 + title 纯状态语义 + #81 按钮零回退 + messages.ts 协议 0 行）；
- **变异自证 4 轮全红捕获**（复现 2+3 红、自创 1+5 红，合计 11 红；含根因面活证据「修复前 computed min-height=auto」）；
- **对抗回归 7 文件 103 例全绿**（#86 同族面 session-header-dropdown 32 例在列）+ 重锚判读「精确收紧非放宽」；
- **P-08 无新跳变**（lock 1.8.0 / registry 1.11.0 / audit 0）。

发现的不符项：**0**（交付面）。遗留 MANUAL 2 项（真机观感×2）+ 挂账移交 2 项（FR-MOD-01① 修订 / #D-14 补录——研发已明示移交，非静默丢弃）。

**关键计数**：门禁 6/6（862+48=910 自洽）｜逐 Issue 4+5 要素全属实｜变异 4 轮 11 红（2 复现同值 + 2 自创，sha256 逐轮复原）｜对抗回归 103 例全绿｜P-08 稳态｜不符 0。
