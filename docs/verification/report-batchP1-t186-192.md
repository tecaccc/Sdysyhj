# 批 P1 交付核验报告（f5f1833 · #186/#187/#192 · TASK-088）

> 独立核验 Agent（研发规范「测试 Agent·核验阶段」，fresh context）。
> 核验对象 = 交付提交 `f5f1833`（批 P1：#186 控件形态规范 + #187 输入面状态规范 + #192
> 内联 code BUG，TASK-088）；基线 = `f5f1833^`（5a8448a）。执行环境 =
> `/tmp/sdysyhj-verify-r38/repo`（`git clone --no-hardlinks /data/workspace/Sdysyhj` +
> `git checkout ready-for-verify-r38`，HEAD = f5f1833 亲证；npm ci 196 包）。
> 纪律：主仓只读、执行在 /tmp 克隆、变异（备份→改→esbuild 重拼→定向跑→还原）逐轮
> sha256 核证、平台零写操作（三 Issue 正文 = 无 token 公共只读 GET 亲取全文）、
> 不采信研发自述（任务单/commit 报文全部当宣称、命令亲跑、锚点亲读）。

## 结论：**PASS（核验通过，无阻塞缺陷）**

批 P1 三 Issue 交付面全部按 Issue 正文人类确认口径落地；全部门禁亲跑绿；研发自述的
门禁计数、变异红例计数与独立复跑结果**全部吻合**；写域红线（src/webview main/render
零触碰）亲证成立。唯一保留项 = 集成测试负载敏感 flake 为预存面（研发已留痕基线对照，
本次核验窗满绿未复现）+ .md code 真机像素级观感为 jsdom 盲区（研发已按 #D-10 口径以
三锚兜底）——两者均不阻塞。

---

## 件一：核验环境与提交身份

- 克隆：`git clone --no-hardlinks /data/workspace/Sdysyhj /tmp/sdysyhj-verify-r38/repo` →
  `git checkout ready-for-verify-r38`（输出「HEAD 目前位于 f5f1833 feat(css): …」亲证）。
- `git log --oneline -1` = `f5f1833 feat(css): #186/#187/#192——批 P1 CSS 规范域三连(TASK-088)`；
  基线 `f5f1833^` = `5a8448a docs: 批 P1(#186/187/192 CSS 规范域三连)立项`。
- `npm ci --prefer-offline --no-audit --no-fund` = 196 包 5s 完成成功。
- 三 Issue 正文无 token 公共 GET 全文亲取（issue-186.md 36 行 / issue-187.md 26 行 /
  issue-192.md 36 行，落 /tmp/sdysyhj-verify-r38/）；#186 三条规范 + 验收五条、#187
  四点方案 + 「纯白」主题中性解人类确认、#192 DevTools 取证 JSON（壳宽 580/滚动宽
  823/肇事 code 692px `id/name/provider/contextWindow/reasoning`）均在正文亲读核对。

## 件二：门禁亲复跑（全部独立执行，非采信自述）

| 门禁 | 命令 | 结果 |
|---|---|---|
| typecheck | `npx tsc --noEmit` | ✅ 零错（exit 0） |
| build | `node esbuild.mjs` | ✅ 124ms（media/main.js + main.css + styles.css 重拼传播） |
| unit | `npm run verify:unit` | ✅ **103 文件 1452 例全绿**（46.0s）——与研发宣称 1452 逐数吻合（基线 1422 + 净增 30） |
| integration | `npm run verify:integration` | ✅ **8 文件 48 例满绿**（5.8s）——本次净态窗未复现研发留痕的负载敏感 flake（见件七） |
| 三新文件定向裸跑 | `npx vitest run`（control-shape/input-face-state/inline-code-overflow） | ✅ 30/30 |
| split-guard 定向 | `npx vitest run test/unit/webview-split-guard.test.ts` | ✅ 7/7 |
| audit（prod） | `npm audit --omit=dev` | ✅ 0 漏洞 |
| audit（full） | `npm audit` | ✅ 0 漏洞 |
| P-08 `npm view` | `npm view sdysyhj` | registry 404（名称未占用——本项目为 VS Code 扩展非 npm 发布物，无仿冒面） |

**批 N concat 守恒管线回归（B 组）**：11 模块（tokens/messages/composer/
composerInteractions/syntaxTheme/toolcardsTyped/headerMenus/shellPassthrough/
settingsScreen/visualPolish/inputFace）拼接 vs `webview/styles/styles.css` 生成物 =
**逐字节等价**（144542 字节 cmp 级 equal: true）；split-guard 行数 pin（tokens 281 /
messages 677 / composer 389 / composerInteractions 548 / toolcardsTyped 271 /
headerMenus 583 / shellPassthrough 186 / settingsScreen 375 / 总 3874）与 `wc -l`
实测**全数吻合**。

**media/main.css 差异定性收口**：`cmp media/main.css styles.css` 报差异（字节级）。
机理亲证：media/main.css = esbuild 打包产物（webview/main.ts import
`./styles/styles.css` + `katex/dist/katex.min.css` 两 CSS 模块），esbuild 注入形态 =
模块 banner 注释 + 尾部 `/*# sourceMappingURL=main.css.map */` + **注释剥离 + 属性
选择器引号归一（`aria-disabled="true"` → `aria-disabled=true`）+ 函数内空白压平
（`linear-gradient( 90deg` → `linear-gradient(90deg`）**。语义级归一比较（剥注释 +
空白规范化 + 引号/函数空白归一）= **57893 字符全等价**（差异仅 43 字符全部为上述
归一形态，零内容差异）。任务单自述「构建输出 media/main.css 等价性」按语义级口径
成立。

## 件三：#186 核心面深验（最重——三条规范人类确认口径）

**① 形状统一**：
- **胶囊 999px 全仓退役**：`grep "border-radius:\s*999"` 源模块 + styles.css 生成物
  **实际声明零命中**（唯一命中 = 注释中的退役注记文本，测试侧判据统一剥注释——口径
  正确）。
- **--sd-radius-sm 补齐面**：styles.css 生成物 `var(--sd-radius-sm)` 消费 = **60 处**
  （visual-spacing 重锚断言 60 亲数吻合）；源 11 模块合计 120 处命中（含生成物镜像）。
- **零圆角 9 处补齐**：.cmd-item（composer.css:223）/ .usage-line（:346）/
  .send-mode-item（composerInteractions.css:22）/ .model-item（:89）/
  .session-item（headerMenus.css:97）/ .settings-segment（settingsScreen.css:248 区）/
  .settings-stepper-btn（:288 区）逐选择器亲读 = 全部 `border-radius: var(--sd-radius-sm)`
  + 透明底；.settings-browse-btn 保持拼接圆角（首 0/尾 sm——路径行复合控件形态，
  任务单研发定夺留痕在案）。
- **胶囊 6 族 + 同族 12 选择器**（CAPSULE_SELECTORS 清单）逐面 radius-sm 亲证。
- **50% 圆恰 2 处**（.session-dot + .session-badge）= 唯二例外口径完备（测试哨兵锁定，
  第三处即红）。

**② 静态填充退役（盘层八规则）**：
- `#btn-send::before` 可执行规则域**零命中**（唯一命中 = 注释退役注记）；
  `@keyframes btn-stop-pulse` + 挂点 `#btn-send.running:not(:disabled) svg` **保留在位**
  （呼吸不灭）。
- 盘层八规则逐条亲读（composer.css:117-192）：idle 透明底 + `color: var(--sd-fg)`；
  hover/pressed = `--sd-hover-fill`/`--sd-pressed-fill` 单色阶梯（#68 同档）；
  running = `color: var(--sd-error)` 图标红无盘 + `:disabled` opacity 0.45 在途压暗
  （A-⑤ 口径）；disabled = `color: var(--sd-fg-muted)`（现状口径保持）；双态
  grid-area 1/1 同格叠放 + display 二选一零 transition（#77 口径逐字保持）。
- **ghost 化八面**：.toolcard-copy（messages.css:439 区）/.banner button（:668 区）/
  .toolcard-fold-toggle（toolcardsTyped.css:101 区）/.settings-head-btn
  （settingsScreen.css:53 区）/.settings-stepper-btn（:292 区）/.settings-browse-btn
  （:355 区）/#btn-compact（headerMenus.css:457 区）/.undo-toast-btn
  （composerInteractions.css:520 区）——八面全部 `background: transparent` +
  `color: var(--sd-fg)` + hover `--sd-hover-fill` 亲读逐面吻合。
- **chips 细描边六面**：.steer-chip（composer.css:363 区）/.model-item-chip
  （composerInteractions.css:173 区）/.settings-scope-btn（settingsScreen.css:78 区）/
  .settings-segment+容器 .settings-segmented（:240 区——段 border:none 透明底，容器
  单源 1px border-subtle + 段间 border-left border-subtle）/ .shell-include-toggle
  （shellPassthrough.css:58 区）/ .toolcard-path-chip（toolcardsTyped.css:63 区）——
  全部透明底 + `border: 1px solid var(--sd-border-subtle)`；选中/pressed 态
  selection-bg/warning 域原样在位（语义零劫持，control-shape ⑤ 面断言锁定）。

**③ 菜单行四类圆角**：四类行（模型/命令/会话/发送模式）+ usage-line + 设置屏
segment/stepper 全部补 radius-sm（亲读见①）。

**④ token 退役 7**：退役 7 token（--sd-disc-bg/--sd-disc-fg/--sd-chip-bg/
--sd-chip-border/--sd-btn-secondary/-fg/-hover）**定义零残留 + 消费面归零**（源模块 +
生成物 grep 亲证）；退役注记节在 tokens.css:126 区（disc 族）与 :207-219（chip/btn
族）在位；--sd-chip-fg / --sd-focus-border 两豁免 token 定义在位 + 消费面在位
（豁免留痕与任务单一致）。

**⑤ 回归红线（最重）**：`git diff --name-only f5f1833^ f5f1833` 全清单 23 文件 =
styles 域 9 模块 + styles.css 生成物 + test 域 13 文件（3 新建 + 10 重锚）+
docs/tasks/TASK-088 任务单——**src/ 与 webview/main/ / webview/render/ / webview/i18n/
零触碰（git diff 空输出亲证）**；aria/键盘/禁用/运行态行为面 = merge-send-stop（双态
语义/aria-label/disabled）等既有测试全绿（1452 例含），交互语义结构性保全。

## 件四：#187 核心面深验（人类确认 + 零字面色值硬约束）

- **主题派生链亲读**（tokens.css :root）：`--sd-input-surface:
  var(--vscode-input-background, var(--sd-popover-bg))`（:122）→
  `--sd-popover-bg: var(--vscode-editorWidget-background, var(--sd-bg))`（:82）→
  `--sd-bg: var(--vscode-sideBar-background, var(--vscode-editor-background,
  #1e1e1e))`（:73）——**全链零 #fff/#ffffff/rgb(255)/white 字面**（grep 亲证零命中；
  链尾兜底 #1e1e1e 为深色实色，暗色不炸白的结构性保证）。
- **焦点环**：`--sd-focus-ring: 0 0 0 3px color-mix(in srgb, var(--sd-fg) 18%,
  transparent)`（:123，color-mix 一处定义）；`.input-shell:focus-within` =
  `border-color: var(--sd-border-strong)`（灰阶派生描边）+ `box-shadow:
  var(--sd-focus-ring)` + `outline: none` 显式收口（composer.css:44-50 亲读）。
- **常态边保持**：`.input-shell` `border: 1px solid var(--sd-input-border)` 原值在位。
- **蓝描边退役镄**：输入壳域（主规则 + :focus-within）零 --sd-focus-border 消费；
  token 定义保留（.input-shell.drag-over #76 拖拽面 + .settings-control:focus /
  .settings-stepper-input:focus 姊妹件域既有消费，豁免留痕与 Issue 方案 4 字面一致）。
- **#117/#168/#126 回归**：#input 高度模型（min-height 推导式/max-height:none/
  .input-resizer）+ caret 三形态面 + popover 五弹层消费面全锚在位（回归测试绿）。
- 消费面唯一性：`var(--sd-input-surface)` 全仓恰 1 处（.input-shell）。

## 件五：#192 核心面深验（人类报障 BUG）

- **.md code 断行防护**（messages.css:244-252 亲读）：`overflow-wrap: anywhere` +
  `max-width: 100%` 两声明在位；**域内定夺 anywhere 优先整词断点**留痕在注释
  （与 Issue 方案 1「anywhere 优于 break-all」口径一致）；既有 .md pre.code-block
  防护（pre-wrap/break-word）零改动。
- **#app-shell overflow-x: hidden**（headerMenus.css:10-27 亲读）：横轴守卫在位；
  `overflow-y: auto` + `scrollbar-gutter: stable` + `height: 100vh` 原值在位
  （**#103 纵轴唯一滚动语义零变化**，layout-chain-guard 全绿）。
- **580px 夹具断行断言**：inline-code-overflow 测试 ③ 用真实渲染链
  （MessageView.fromUiMessage + marked/DOMPurify）挂载肇事内容
  `id/name/provider/contextWindow/reasoning` + styles.css 注入 jsdom CSSOM +
  getComputedStyle 验证防护声明达计算面 + 仿真布局度量（min(692, 548) ≤ 580 壳宽 +
  scrollWidth===clientWidth 门禁）——**jsdom #D-10 高度仿真口径（无布局引擎），
  布局度量半仿真**（见件七保留项 ②）。
- **正常短 code 观感零变化**：短串例断言 textContent 原样整词（`id`/`provider`）+
  防护声明在位不触发。
- **同类面扫描七组清单**：测试 ④ describe 锚定（cmd-desc/session-item-title/
  session-item-meta/model-item-name/att-chip-label/draft-item-text/
  toolcard-line-badge + toolcard-arg-chips flex-wrap + path-chip max-width 60%
  ellipsis）——防护面回退即红。

## 件六：变异自证（C 组——9 轮全部亲做，逐轮 sha256 核证还原）

pristine 基线 sha256（tokens/composer/messages/headerMenus/styles 五文件）先建档；
每轮 = 备份→变异→`node esbuild.mjs` 重拼→定向 vitest→还原→sha256 -c 5/5 成功 +
git status 零脏。

| 变异 | 操作 | 红例（实测） | 研发宣称 | 判定 |
|---|---|---|---|---|
| **M6（必含）字面色值注入** | tokens.css `--sd-input-surface` → `#ffffff` | input-face-state **红×2** | 红×2 | ✅ 吻合 |
| M2 盘层回拼 | composer.css 回拼 `#btn-send::before` 规则 | control-shape + input-area + send-rearrange **红×4** | 红×4 | ✅ 吻合（新老互锄） |
| M3 token 退役回退 | tokens.css 回拼 `--sd-disc-bg/-fg` 定义 | control-shape + send-rearrange **红×2** | 红×2 | ✅ 吻合 |
| M7 断行防护摘除 | messages.css 删 .md code 两防护 | inline-code-overflow **红×3** | 红×3 | ✅ 吻合 |
| M8 壳层守卫摘除 | headerMenus.css 删 overflow-x:hidden | inline-code-overflow **红×1** | 红×1 | ✅ 吻合 |
| M1 胶囊回退 | .model-selector radius-sm→999px | control-shape + visual-spacing **红×4** | 红×2 | ✅ ≥宣称（visual-spacing 双哨兵加锄） |
| M4 灰底回退 | .input-shell background → surface-subtle | input-face-state + visual-color-weight **红×3** | 红×3 | ✅ 吻合 |
| V1 自创 | shell-include-toggle 细描边→border:none | control-shape **红×1**（chips 细描边哨兵） | — | ✅ 自创有效 |
| V2 自创 | --sd-focus-ring 注入 rgba(30,144,255,.35) 蓝字面 | input-face-state **红×1**（派生纪律哨兵） | — | ✅ 自创有效 |

研发 8 向复现 7（M1/M2/M3/M4/M6/M7/M8——研发宣称红例计数全部吻合或超）+ 自创 2
（V1/V2 均红）= **9 轮变异全红、还原全 OK**。最后还原态全量复跑：三新文件+split-guard
37/37 绿 + `npm run verify:unit` 103 文件 1452 例全绿（复原无污染终证）。

## 件七：对抗回归（D 组）+ 三新测试 30 例定向 + 重锚 10 文件亲读

- **三新测试 30 例定向全绿**（control-shape 13 + input-face-state 11 +
  inline-code-overflow 6）；三文件均为全新文件（git diff-filter=A 亲证）。
- **重锚 10 文件 diff 逐件亲读**（input-area / merge-send-stop / send-rearrange /
  model-rich-row / visual-color-weight / visual-motion / visual-spacing /
  webview-batch-b / webview-settings-controls / webview-split-guard）：
  - **断言语义 = 重锚非放宽**逐件成立：input-area 旧「999px 胶丸 + disc 盘层三态」
    → 新「radius-sm + 盘层退役镄（负锚 not.toMatch）+ ghost 契约」——负锚/退役镄
    断言为**新增强度面**（回退即红，M2 变异亲证 input-area 红）；merge-send-stop
    aria/双态/disabled 行为断言原样保留（仅 CSS 契约行重锚）；send-rearrange ②
    describe 全节重锚 = disc token 定义断言反转（存在→退役镄零定义）；model-rich-row
    chip 实底→细描边（border 断言从 --sd-chip-border 换 --sd-border-subtle，语义面
    等强）；visual-color-weight hover-fill 计数 17→27（+10 归因清单在用例名——亲数
    吻合）；visual-motion pressed 1→3（#btn-send 双态 :active 入族，亲读
    composer.css 双规则吻合）；visual-spacing pills 13→0 值域哨兵收严（裸 px 哨兵
    正则从 `(?!999px)` 收紧为全禁——**强度提升**）+ radius-sm 40→60（亲数吻合）；
    webview-batch-b / webview-settings-controls 次级钮/chip 契约重锚（旧 token
    断言→新 ghost 契约，hover 面断言在位）；webview-split-guard 行数 pin 重锚
    3765→3874 + 八模块 pin 与 wc -l 实测全数吻合。
  - **重锚均带【#186/#187 重锚】归因注记**（测试内注释逐条在案）。
- 未发现任何断言放宽/删除既有防护面的重锚。

## 件八：flake 处置与残留声明（研发自述 vs 独立核验）

- **集成 flake**：研发自述「ui-golden-dom timing-interleave 一例负载窗偶红（预存面，
  基线对照 3/4 红）」；本次核验窗 `npm run verify:integration` 8 文件 48 例**满绿
  （未复现）**——净态窗绿 + 研发基线对照留痕在案，判「预存负载敏感非本批回归」
  成立（该文件 grep styles/css 零命中，与本批 CSS 域结构性零耦合）。
- **残留声明核验**（任务单 §4 六条 vs 实际）：① .input-shell.drag-over 保持
  --sd-focus-border（#76 豁免面）——亲读吻合；② 设置屏输入控件蓝描边姊妹件域
  保持——亲读吻合；③ webview/main/usageMeter.ts:104 陈旧注释提及 --sd-btn-secondary
  （写域外、零运行时影响）——`grep --sd-btn-secondary webview/main/` 亲证仅注释一
  处命中、无消费面，留痕口径成立；④ .md code 真机像素级观感 = jsdom 盲区（静态源 +
  CSSOM 计算面 + 仿真布局三锚，#D-10 口径声明在案）；⑤ 胶囊同族形面按值域断言字面
  一并统一（研发定夺留痕 + 测试 CAPSULE_SELECTORS 12 面锁定）；⑥ 无其他遗留——
  亲证未发现清单外残留。

## 关键计数汇总

- 门禁：tsc 0 / build ✅ / unit **1452/1452**（103 文件）/ integration **48/48**
  （8 文件）/ audit 0 漏洞（prod+full）/ concat 守恒 144542 字节逐字节等价。
- #186：999px 声明 0 / radius-sm 消费 60（生成物）/ 50% 圆恰 2 / 退役 7 token
  零定义零消费 / ghost 8 面 / chips 细描边 6 面（含分段组复合面）/ 零圆角补齐 9 面
  / src+main+render 零触碰（23 文件全落 CSS+test 域）。
- #187：派生链 3 层零白字面 / 焦点环 token + 灰阶描边 + outline:none / 常态边原值 /
  蓝描边输入壳域归零 / 消费面唯一。
- #192：anywhere + max-width:100% 双防护 / #app-shell overflow-x:hidden + 纵轴三
  原值 / 580px 夹具断行断言 / 短 code 整词 / 七组同类面清单锚定。
- 测试：新 3 文件 30 例 + 重锚 10 文件（断言语义重锚非放宽亲读）。
- 变异：9 轮（研发 8 向抽 7 + 自创 2，其中 M1 为超宣称加锄）全红全还原，
  sha256 逐轮 5/5 核证 + 终态 1452 复绿。

## 判定

**PASS**。批 P1 交付面（#186/#187/#192）与 Issue 正文人类确认口径逐条吻合；研发
自述计数（门禁 1452/48、变异红例、行数 pin、hover-fill 27、radius-sm 60）与独立
复跑**全部吻合**；写域红线亲证；测试为语义重锚非放宽（含新增负锚强度面）；变异
自证 9 轮全红全还原。保留项两项（集成预存 flake 未在核验窗复现、.md code 布局度量
为 #D-10 仿真口径）均不阻塞、留痕在案。

——独立核验 Agent，2026-12-29，/tmp/sdysyhj-verify-r38/report-batchP1.md
