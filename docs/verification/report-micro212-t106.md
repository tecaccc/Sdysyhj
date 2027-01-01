# 独立核验报告 ｜ 862eff1（#212 两侧对齐，TASK-106）｜ 微批 r52（fresh context）

> **执行环境**：`/tmp/sdysyhj-verify-r52/repo`（`git clone --no-hardlinks` 主仓 → `git checkout ready-for-verify-r52`，HEAD=862eff1efaf91371784341ad6f0d59fcd13784b6 亲证）+ `npm ci --prefer-offline --no-audit --no-fund` rc=0（首跑成功零重试；allow-scripts protobufjs 1 包 warn 非错）。全部测试/变异在克隆内执行；主仓 `/data/workspace/Sdysyhj` 全程只读（唯一产物 = 本报告；git 零写/零 stage/零 stash——`git status --short` 主仓全程零输出）；未读 `.env`；禁 CPU 压力 worker；禁 MCP；变异 = /tmp 备份 → python 精准变异 → `node esbuild.mjs` 重生成 → 定向跑红 → `cp` 还原 + build + `sha256sum -c` 核证（三件 CSS 均成功）。Issue #212 正文经匿名 REST 亲读（规格权威）；任务单 `docs/tasks/TASK-106-micro212-align.md` 仅作待核验清单不采信。实际用时 ≈ 26 分钟（预算 30）。

## 总结论：**PASS（有保留放行——留痕面缺陷一项，须跟进补正）**

**判据**：Issue #212 双因修向逐项代码事实亲读成立（①居中基准统一：`#input-area` left 基准补偿 `calc(50% − var(--sd-sb-center-comp))` + 3px=6px 药丸半宽算术互锚 + ICB 零 position 链前提保持 + transform 平移双态原值；②正文块内距补课：`.message-assistant .message-body` `padding: 0 14px` 与用户气泡同口径；③定宽内容零逐元素改自然收口）；§3 两式算术 832/832 与左缘 22/22 全字面链独立复算成立（876/24/6/4/8/14 六字面逐一 grep 亲证）；五门禁净态绿（tsc 0 / build ✅ 生成物 sha256 逐字节还原核证 / unit **125 文件 1726 例** = 自述逐字 / integration **8 文件 48 例** 本次全绿[未遇已知 flake] / audit 0）；**变异四向全咬合**（研发三针红 5/文件红/红 4 逐字复现 + 自创向[药丸宽漂移]红 ×2）；**红先时光复现亲证**（三 CSS 回退 fcf4610 + 新簿盲跑 = 装载抛即文件红，13 例全阻断）；tag annotated 双证 + 远端在位亲证。**留痕面缺陷一项（不碰代码面，须跟进）**：交付提交含**未声明写**——`docs/tasks/TASK-002-issue-patrol.md` 删除 #212 建号行（fcf4610 添加、862eff1 删除，净效应 = 台账记录消失；任务单 §0 写域自述未含此文件且自计数失真），详 §B/尾注①。

## §A 门禁净态（全部亲跑，克隆 tag 检出态）

| 门禁 | 命令 | 结果（亲跑） | 自述对账 |
|---|---|---|---|
| typecheck | `npm run typecheck` | ✅ 0 错 | 0 错 ✓ |
| build | `npm run build`（esbuild） | ✅ 129ms 绿；styles.css 重生成 | 绿 ✓（生成物一致性经 §D 四轮变异还原 sha256 逐字节核证） |
| unit | `npm run verify:unit` | ✅ **125 文件 / 1726 例**（Duration 57s） | **125/1726 逐字一致** ✓ |
| integration | `npm run verify:integration` | ✅ **8 文件 / 48 例**（6.2s，本次零 flake） | 48 ✓（已知 flake 签名本次未出现，预存定性承 r51 报告基线同签名红亲证，不重定性） |
| audit | `npm audit --no-fund` | ✅ found 0 vulnerabilities（rc=0） | 0 ✓ |

基线算术：1713+13=1726、124+1=125 ✓；fcf4610 为纯 docs 提交（`--stat` 亲证仅 TASK-002 +1 行）→ 测试基线与 r51 独立核证态（124/1713 @0e152f1）零漂移。

## §B diff 写域对账（`git diff fcf4610..862eff1 --stat`：**10 文件，452+/14−**）

| 文件 | ±行 | 对账 |
|---|---|---|
| `webview/styles/composer.css` | +7−1 | 声明 ✓（因① 落点） |
| `webview/styles/messages.css` | +1 | 声明 ✓（因② 落点） |
| `webview/styles/styles.css` | +8−2 | 声明 ✓（生成物，两 hunk 与源模块逐字对应） |
| `test/unit/align-micro212.test.ts` | +279 新建 | 声明 ✓（新簿 13 例） |
| `test/unit/composer-float-batchP11.test.ts` | +11−4 | 声明 ✓（重锚） |
| `test/unit/layout-chain-guard.test.ts` | +7−3 | 声明 ✓（重锚） |
| `test/unit/sessionlist-entry-batchP13.test.ts` | +10−3 | 声明 ✓（重锚） |
| `test/unit/webview-split-guard.test.ts` | +6−3 | 声明 ✓（行数重锚——实际锚 666/798/4619，见尾注②） |
| `docs/tasks/TASK-106-micro212-align.md` | +136 新建 | 声明 ✓（任务单） |
| **`docs/tasks/TASK-002-issue-patrol.md`** | **−1** | **未声明 ✗（异常——详尾注①）** |

- `git diff fcf4610..862eff1 --name-only -- src 'webview/main*' .gitignore` = **空输出**亲证（src 域/webview 主链/.gitignore 零触碰）。
- 台账惯例亲证：已关闭 issue 行**保留更新**（#207/#208/#211 行均在库带闭环注记）——#212 建号行（fcf4610:321 添加「212 建号在案;立项待派」）被 862eff1 整行删除，非惯例操作；主仓 HEAD（=862eff1）grep `| 212 |` 零命中。提交信息自注「首版提交文件名笔误致拆分+远程残缺中间提交已 force 修正」——疑为该过程的意外回退卷入，但任务单零解释零声明。

## §C 双因修向亲证（file:line）

**因① 居中基准统一（滚动条空间口径）**——`webview/styles/composer.css:16-24`：
- `#input-area` 规则内局部 token `--sd-sb-center-comp: 3px`（:21）+ `left: calc(50% - var(--sd-sb-center-comp))`（:24）；`position:absolute`（:22）+ ICB 前提链亲证：`#app-shell`（headerMenus.css:14-24，flex/height/overflow/gutter **零 position**）、`#chat-main`（零 position）、`body`（tokens.css:323 字体域）→ #204 ICB 论证前提保持，方案 a 最小修（b 弃选留痕合理）。
- 两容器同基准算术复核：流内居中轴 =（ICB宽 − SB）/2（`scrollbar-gutter: stable` @headerMenus.css:24 + 药丸 `::-webkit-scrollbar width: 6px` @scrollbars.css:35）；ICB 基准 = ICB宽/2；`left` 解析 = ICB宽/2 − 3px ≡ 流内轴（3 = 6/2）✓。transform 平移机制单源保持：`translate(-50%, 12px) scale(.985)`（:32）/ `.entered translate(-50%, 0)`（:48）原值零触碰——平移相对卡自身宽、与 left 基准正交 ✓。
- §3 832px 同值独立复算（六字面逐一亲证）：输入面 876（tokens.css:225）−24（width calc）−2×6（.input-shell padding 6px 6px 0 @:186）−2×4（#input padding var(--sd-space-xs)=4px @tokens:78）= **832** ✓；正文面 876−2×8（#messages padding var(--sd-gap)=8px @tokens:10）−2×14 = **832** ✓；气泡面 `.message-user .message-body padding: 10px 14px`（messages.css:193）与正文 14px 同口径 ✓。左缘 22=22：8+14 = (24/2)+6+4 ✓。模型两简化（描边槽 2px/列内收）与 9px/侧真机残差——任务单如实入册，MANUAL 处置合理。

**因② 正文块内距补齐**——`webview/styles/messages.css:203-206`：`.message-assistant .message-body` `width: 100%` + `padding: 0 14px`（:205，含归因注释）；全局 `* { box-sizing: border-box }`（tokens.css）下盒宽不变、内容区两侧收口 14px——值与语义亲读成立。

**因③ 定宽内容自然收口**：diff 仅两 CSS hunk（+生成物镜像）——pre 代码块/工具卡/md 表格规则零触碰（新簿 ③ 断言锚 + diff 亲证双面）✓。

**改锚三簿 + 新簿断言语义核**：三簿重锚 diff 逐行亲读 = **形态锚升级非放宽**（既有断言全保留[absolute/bottom:0/sticky 退役锄/entered transform/同宽公式逐字符相等] + 新增补偿式正锚 + `not.toMatch(/left:\s*50%/)` bare 回退锄四面[composer-float/layout-chain/sessionlist/align-micro212]——MUT-1 四簿红即其咬合亲证）；sessionlist ② 弹层保持 ICB 基准 + 3px 残差留痕注释如实（§5 对应）。新簿 13 例 = Issue 验收 1~5 逐面（①×3/②×3/③×3/④×2/⑤×2），源码字面锚 + 真实 styles.css jsdom 夹具双面，挂载链同 layout-chain ②——零 ChatPanel JS 装载（纯 CSS 修正口径成立）。

## §D 变异自证（全部克隆内：/tmp 备份 → 变异 → build → 定向跑 → 还原 + build + sha256）

| 变异 | 形态 | 定向跑结果（亲跑） | 自述对账 |
|---|---|---|---|
| MUT-1（因①·摘补偿） | composer.css `left: calc(...)` → `left: 50%` | **红×5/4 文件**（align ①形态锄+⑤单点消费 / composer-float ① / layout-chain ① / sessionlist ②——Tests 5 failed \| 55 passed） | 红×5/文件红域 ✓ 逐字 |
| MUT-2（因②·摘内距行） | messages.css 摘 `padding: 0 14px` 行 | **文件红**（装载抛「.message-assistant .message-body padding 声明缺失（摘声明即红）」——13 例全阻断 no tests） | 文件红 ✓ |
| MUT-3（字面漂移） | `--sd-sb-center-comp: 3px` → `4px` | **红×4**（align ①形态锚+①精确构造锚[2×4=8≠6]+⑤单点定义 / composer-float ① 字面锚——4 failed \| 23 passed；①\|comp−sb/2\|=1≤1 宽容面绿恰如自述注记） | 红×4 ✓ 逐字 |
| **MUT-4（自创向·药丸宽漂移）** | scrollbars.css `width: 6px` → `8px` | **红×2**（align ①精确构造锚[2×3=6≠8] + ④药丸原值锚[width:6px]——2 failed \| 11 passed） | 自创 ≥1 向达标 ✓（跨文件补偿单源链[comp↔药丸]咬合亲证） |

每针后：`cp` 还原源 → `node esbuild.mjs` → `sha256sum -c`（composer/messages/styles 三件**全部成功**）→ 定向复绿（13/13）；四针毕 `git status --short` 净空 + 全量 `verify:unit` **125/1726 复绿**终态亲证（还原 byte-exact，含生成物）。

## §E 完备性（红先/tag/残差登记）

- **红先时光复现**：三 CSS（含生成物）`git checkout fcf4610 --` 回基线 + 新簿保留盲跑 → **装载即抛**（`--sd-sb-center-comp 的 px 字面缺失（摘声明/回退即红）`）→ 文件红、13 例全阻断——红先成立（形态 = 装载阻断级，与 MUT-2 同路径；「13 例红」以全阻断形态兑现）。还原后定向 13/13 复绿。
- **tag 双证**：本地 `git cat-file tag ready-for-verify-r52` = object 862eff1efaf91371784341ad6f0d59fcd13784b6（type commit，tagger+交付验收注记在案）；GitHub 匿名 `git ls-remote https://github.com/tecaccc/Sdysyhj.git` = `a2ffbf505d85ce92d1c8251b23bd6385168dd62d refs/tags/ready-for-verify-r52`（与本地 tag 对象一致）——**远端在位亲证** ✓。
- **§5 残差/MANUAL 合理性**：#sessions-menu 3px 中心差属实（headerMenus.css:118-124 `position:fixed` ICB 同公式域、无补偿——超本单写域，处置归后续批的留痕合理）；真机 MANUAL 四项（中心线像素实测/三面文本宽采样/展开态观感/非 Chromium 宿主理论不可达）登记合理；848/830 模型残差如实入册、不越权改字面口径的定夺留痕合理。

## 尾注（发现/偏差/待定性——如实全列）

1. **【留痕面缺陷——须跟进补正（本报告唯一保留项）】** 交付提交含未声明写：`docs/tasks/TASK-002-issue-patrol.md` **−1 行 = 删除 #212 建号行**（fcf4610:321 添加「212 建号在案;立项待派」→ 862eff1 删除；净效应 = 巡查台账中 #212 的建号记录消失）。台账惯例 = 行保留带状态更新（#207/#208/#211 均在）——应「更新状态」而非「删行」。任务单 §0 写域自述（「6 改 + 1 新建 = 7 文件」+ 九路径清单）不含此文件且自计数与实际（10 文件）不符；提交信息自注 force 修正过程疑为卷入源但零解释。**不影响代码功能与五验收面**；建议跟进微提交恢复该行并更新为交付/验收状态（一行事），同时修任务单 §0 计数。
2. **【任务单内部数字失真——docs 面】** 任务单 §0/§4 称 split-guard 重锚「675/798/4628」，实际锚与 `wc -l` 亲测 = **composer 666 / messages 798 / styles 4619**（提交信息数字 4619/798/666 正确；测试绿证明锚值本身正确——纯任务单笔误）。
3. **【Issue 正文落点笔误——非交付缺陷】** Issue #212 称 `scrollbar-gutter: stable` 声明落 messages.css，实际驻 `headerMenus.css:24`（#app-shell 规则）——机制面无影响，仅正文落点字面不精确。
4. 已知 integration flake（ui-golden-dom golden-timing-interleave 四判据）本次未出现——定性承 r51 基线同签名红亲证（预存），不重跑不重定性。
5. 测试侧 ②③ 采用 Issue 原文两式口径（含两处模型简化、真机 9px/侧残差）——jsdom 无布局引擎的诚实边界，已在簿头注释+任务单 §3 双面如实入册；真机观感归 MANUAL 面（合理，不构成验收缺口）。
