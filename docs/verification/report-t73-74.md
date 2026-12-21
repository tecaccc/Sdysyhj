# 独立核验报告 ｜ #73/#74 视觉入口双连（自主裁决授权批次）

> 核验对象：**#73/#74 视觉入口双连**（自主裁决授权批次），发版 0.1.23 前置关卡。
> commits：**#73 `891c9cd`**（头部入口收敛——history 退役+双钮 SVG 化）/ **#74 `9fabca6`**（发送框三钮照搬重排——两行分置+单色反转盘）。基线 = `43163d7`（第 48 轮双槽合流收录）；实现间有 docs 提交 `c0bbf0d`/`416855f`/`063c330` 零代码面。
> HEAD = `9fabca697d2ba22046e3ee5389535a5d2c74b502`，核验窗起止 `git status` 干净亲证（核前/变异还原后/终态三查均空）。
> 核验 Agent：独立核验 Agent（fresh context，**不采信研发自述**——TASK-046/TASK-047 任务单与 commit 报文一律当宣称处理，全部命令亲跑、全部锚点源码亲读）。2026-12-21 13:2x~13:4x。
> 写权限：仅本报告；探针 /tmp 用后即清（三个变异备份 `rm` 亲证零残留）；禁改源码（终态 `git status` 干净）；禁平台操作（Issue 正文 = TASK-045 建号单 §2 决策表 + 063c330 报文双源对读）；预算 60 分钟内完成。

## 结论：**PASS**（#73/#74 双连独立核验成立；3 项非阻塞观察见 §7，0 项阻塞）

---

## 1. 门禁亲复跑（义务 1；全部首跑即绿）

| 门禁 | 命令（亲跑） | 结果 |
|---|---|---|
| typecheck | `npx tsc --noEmit` | **exit 0**，零输出 |
| build | `node esbuild.mjs` | **exit 0**（media/main.js 658.1kb + main.css 42.0kb，⚡ Done） |
| unit | `npx vitest run test/unit` | **46 文件 / 612 用例全绿** |
| integration | `npx vitest run test/integration` | **8 文件 / 48 用例全绿** |
| 裸跑 | `npx vitest run` | **54 文件 / 660 用例全绿**（两度复跑均 660；612+48=660 算术自洽） |
| audit | `npm audit` / `npm audit --omit=dev` | 双口径 **found 0 vulnerabilities**，exit 0 |

任务书口径「**660**/48」= 单测 660 + 集成 48 吗？亲证为「unit 612 + integration 48 = 裸跑 660」——TASK-047 §6 门禁表同口径（612/48/660 三行），任务书「660/48」简写与表内「unit 612 + integration 48 + 裸跑 660」不矛盾，以三行亲证值为准。终态（全部变异还原后）裸跑复跑 **660 全绿** + typecheck 0 + `git status` 空。

## 2. #73 头部入口收敛（891c9cd）——逐项独立取证

### ① #btn-history 全仓零命中 ✓
- 生产域（src/ webview/ scripts/ media/）grep `btn-history`：**零命中**（styles.css:201 注释提及 = 删除留痕注记，非代码引用；jsdom 挂载面 `document.getElementById("btn-history")` 断言 null 亲跑绿）。
- `historyBtn` 全仓 grep：生产域零命中；仅 docs/tasks/TASK-046 留档文字 + 测试判据行 `not.toContain("historyBtn")`（判据面非实现面）。
- webview/main.ts 删除面 diff 亲读：恰两行（:40 声明 + :1150 监听）删除，**其余零触碰**（newBtn/settingsBtn/statusLine/sessionNameEl 监听链原样）。

### ② QuickPick 通道四面源码锚（保留零改动）✓
| 面 | 亲读 | 值 |
|---|---|---|
| 命令注册 | src/extension.ts:132 `registerCommand("sdysyhj.showHistory", …panel.showHistory())` + package.json:63 贡献 | 在位 |
| showHistory 路由 | src/panel/chatPanel.ts:239 `case "open_history": → this.showHistory()` | 在位 |
| open_history 协议 | src/panel/messages.ts:178 `| { kind: "open_history" }` | 在位 |
| hostActions QuickPick | src/panel/hostActions.ts:71-99 `showHistory()` 全体（空列表 toast 早退 + showQuickPick + switchSession guard） | 在位 |

四面全部原样（对照 git diff 43163d7..HEAD：messages.ts / hostActions.ts / extension.ts / package.json **零触碰**，`git diff --name-only` 亲证改动面 = chatPanel.ts / main.ts / styles.css + test/ + docs/）。

### ③ 两钮 SVG 规格亲读 ✓
- **＋ 新建会话**（chatPanel.ts:589）：`viewBox="0 0 16 16"` 16 视框 + `width/height 13` 13×13 渲染 + `d="M8 3v10M3 8h10"` 十字双段（竖+横）+ `stroke="currentColor"` + `stroke-width="1.4"` + **`stroke-linecap="round"`（线条圆端点）** + `fill="none"` + `aria-hidden="true" focusable="false"`——Issue #73 正文规格逐项全符。
- **⚙ 设置**（chatPanel.ts:592-593）：同 16 视框/13×13/currentColor/图标口径；**Lucide settings 齿形亲证**——外齿单 path `M8.15 1.33` 起笔、**24 处 `a1.33 1.33` 弧齿**（亲数 awk=24）、闭合 `z`（Lucide 24 版 24 段弧齿 × 2/3 缩放入 16 视框的数学换算同构）；内孔单 `<circle cx="8" cy="8" r="2">`；`stroke-linejoin="round"` + `stroke-width="1.3"`（Lucide 24 版 stroke 2 × 2/3 缩放同源）。
- 双钮 `aria-label="新建会话/设置"` + `title` 保留（图标无文字 → 读屏语义走 aria）。

### ④ emoji 字面零残留 ✓
- **header-actions 模板段亲证**（chatPanel.ts `class="header-actions"` → 下一个 `class="header-row"` 区间 python3 精切）：`＋`(U+FF0B)/`⚙`(U+2699)/`🕘`(U+1F558) **三字符全部不在段内**。
- 全仓生产域扫描命中面（全部为注释/非承载面，非 UI 字面）：chatPanel.ts:277 `// …⚙ 入口不再跳转…`（Issue #59 注释）、hostActions.ts:5 文件头注释、main.ts:1152/1493/2046 注释（⚙ 语义升级注记）、main.ts:1785/2265 设置步进器 `＋`/`−` 字面（**Issue #60 既有控件 e00d3ce 原装**，先于本批，非本批射程）、piBridge.ts:539 注释。挂载 DOM `.header-actions.textContent` 三字符断言绿。
- 判读：**emoji 零残留成立**（残留命中全部为注释提及或 Issue #60 步进器既有面；测试注释面 = 被测源外，与 header-convergence 头注「扫描面限承载面」口径一致）。

### ⑤ #46 反馈语义零触碰 ✓
- webview/main.ts diff 亲读：#73 提交对该文件的**全部改动 = historyBtn 两行删除**；`beginNewSessionFeedback()`/`endNewSessionFeedback()` 三处调用链（:1148 点击/:2213 成功复位/:2232 权威重建/:2311 失败复位）零改动。
- ui-golden-dom #46 面（`test/integration/ui-golden-dom.test.ts:880-996` 即时反馈/防重入/失败不清场）**10/10 亲跑绿**；input-area ⑤ 头部钮点击行为例（new_session 投递 + #46 即时反馈链）绿。

### ⑥ #73 变异复跑（亲做，/tmp 备份→变异→跑→还原）✓
| 变异 | 手法 | 结果 |
|---|---|---|
| 「历史钮复活」 | chatPanel.ts header-actions 段重插 `<button id="btn-history" title="会话历史">🕘</button>` | header-convergence **3 红**（① DOM 零存在 + 恰两钮序 + ④ 模板源零字面）→ 还原 11/11 全绿，`git status` 空 |
| 「去 SVG 回字符」 | #btn-new SVG 整体换回字面 `＋` | header-convergence + input-area 双文件 **5 红**（SVG 规格双例 + 结构单 SVG + emoji 哨兵）→ 还原 42/42 全绿 |

与 TASK-046 §5 变异 1/2 报 3 红/4 红同判（我的变异 2 横跨双文件计数 5 = 两文件断言面合计，判别力同成立）；变异 3（CSS 图标钮规格回退）非任务书义务面（任务书只要求「历史钮复活」变异复跑），未重复执行——CSS 规格断言（28×28/grid/padding:0/radius-sm）已由静态源锚覆盖。

## 3. #74 发送框三钮照搬重排（9fabca6）——逐项独立取证

### ① 壳内仅 textarea+stop（DOM 序亲证）✓
- chatPanel.ts:613-615 getHtml 亲读：`.input-shell` 内 = cmd-menu（浮层）+ textarea **恰两节点**；`#btn-send` 块迁 `#input-bottom`（`#send-mode` 之后、`#model-menu` 弹层之前）。
- webview 手术面：`#btn-stop` 壳内 appendChild（main.ts:107）+ `#shell-include-toggle`（#53 阶段三 hidden 常驻既有面）——jsdom 挂载面壳内按钮存量断言 `["btn-stop","shell-include-toggle"]` 亲跑绿（恰两枚，send/aside 退役出壳双零断言同绿）。
- **底部行 DOM 序**亲证：model-selector → usage-line → **spacer → steer-chip(#send-mode) → aside → send** → model-menu 弹层殿后（相邻成链四件套断言绿）；chatPanel 模板零 `id="btn-aside"` 字面（webview 层创建写域纪律承袭，grep 亲证）。

### ② 三魔法数 grep 零残留 ✓
- `right: 46px` / `margin-right: 38px` / `padding-right: 44px` 全文件 grep **零命中**；`#btn-send:not([hidden]) + #btn-stop` 规则体零存在；`.input-shell.stop-active #btn-aside` 规则体零存在（cssRule 取空串断言绿）。
- stop-gutter **44→34** 在位（styles.css:1031-1032 `.input-shell.stop-active #input { padding-right: 34px }`，注释载重缩口径）。

### ③ 反转盘三态（disabled 盘消隐）✓
- token 新增亲读：`:root` `--sd-disc-bg: var(--sd-fg)`（:88）/ `--sd-disc-fg: var(--sd-bg)`（:89），**各恰一处定义**（grep `^\s*--sd-disc-bg:` = 1 / `^\s*--sd-disc-fg:` = 1 亲数）。
- `#btn-send` 域：24×24 + `--sd-radius-sm` + `position:relative` + `background:transparent` + `color:var(--sd-disc-fg)`；`::before` 盘层 `content:""/position:absolute/inset:2px/border-radius:inherit/background:var(--sd-disc-bg)`；svg `grid-area:1/1 + position:relative`（图标层压盘层，树序在后居上）。
- **三态**：hover `color-mix(in srgb, var(--sd-fg) 88%, var(--sd-bg))` / pressed 78% / disabled **盘消隐**（`::before background:transparent` + 图标 `color:var(--sd-fg-muted)`，整钮 opacity 淡化面退役）。
- **弃 accent 亲证**：`#btn-send` 全规则域（主/盘/三态）grep `--sd-accent` **零命中**（#48 实底蓝圆全退役）。

### ④ ghost 停止钮 + data-stop-alignment 回归 ✓
- `#btn-stop`：`right:6px / top:50% / transform:translateY(-50%)`（壳内右缘垂直居中）+ 24×24 + radius-sm + **透明底 + `color:var(--sd-error)`**（红系走图标）+ hover 浮盘 `color-mix(error 18%, transparent)`（brightness 提亮退役）+ disabled `opacity:.45` 维持 + transition `opacity+background-color` 双属性 fast 档（filter 退役换浮盘入渐，双属性计数 2 不变——visual-motion ② 算术面绿）。
- **data-stop-alignment 回归**：`.input-shell[data-stop-alignment="top"] #btn-stop { top:6px; transform:none }`（贴顶 6px 原值 + 居中偏移复位，`bottom:auto` 随基值无 bottom 删除亲证）；main.ts:741-745 `applyStopAlignment`（scrollHeight > INPUT_MIN_HEIGHT_PX=44 → dataset top）**零触碰**；行为例（120→top / 44→回落复位）亲跑绿。
- **呼吸 + reduced-motion 维持**：`btn-stop-pulse 1.6s ease-in-out infinite` + `@keyframes` 原样；reduce 块 `#btn-stop svg { animation:none }` + `#btn-stop { transition:none }` 双降级在位（transition 归零自动覆盖 background-color 新属性）——人类裁决显式保留项兑现。

### ⑤ token 恰一处定义 ✓
- `--sd-disc-bg`/`--sd-disc-fg` 各恰 1 处定义（§3③ 亲数）；hover/pressed 88%/78% 分档为组件域内联 color-mix（不升格 token——断点注记在 TASK-047 §7.5，非债）。

### ⑥ #74 变异复跑（亲做，三组全红）✓
| 变异 | 手法 | 结果 |
|---|---|---|
| 1「send 回壳」 | chatPanel.ts #btn-send 块迁回 input-shell（textarea 后） | send-rearrange **套件红**（挂载面 NotFoundError：main.ts aside 插参参照节点失效——DOM 序契约与手术插参结构互锁捕获；16 skipped + Failed Suites 1）→ 还原全绿 |
| 2「去反转盘回 accent」 | styles.css #btn-send 域整域回退 30px/50%/accent 实底圆 | send-rearrange + input-area + visual-spacing 三文件 **8 红**（几何层压/三态/弃 accent/计数面）→ 还原全绿 |
| 3「stop 回实底红圆」 | styles.css #btn-stop 回 right:8/bottom:8/30px/50%/error 实底 + brightness 提亮 | send-rearrange + input-area **4 红**（ghost 几何 + hover 浮盘/filter 退役负锚）→ 还原全绿 |

三组变异均红 → 还原后各文件复绿 → `git status` 空亲证 → /tmp 三个备份 `rm` 清理（`ls /tmp/mut*` 零残留亲证）。

## 4. 对抗审查（义务 4）

### #48/#58-A⑤ 语义迁移正确性 ✓
- **发送可见性三态**亲跑（send-rearrange ⑤ + input-area ②）：idle 空输入 `disabled=true`（#48 空输入禁用）/ 打字 `disabled=false` / **running 空输入 `hidden=true`**（#58-A⑤ 停止钮承接中止）/ running 打字重现 `hidden=false` + aria 插话/排队标签联动——四态与 43163d7 基线行为链逐项一致（refreshSendEnabled :704-722 亲读，diff 零触碰）。
- **停止幂等**亲跑（input-area A-⑤ 例）：点击 → `abort` 恰一条 + 立即 disabled + title/aria「正在停止…」；第二击零追加；回 idle 复位 disabled=false + title 复位。stopBtn 监听链（main.ts:1129-1136）**零触碰**。
- **搁置钮空输入 disabled**（A-⑦ 语义）：`asideBtn.disabled = empty && attachChips.length === 0` 零触碰；三态行为例绿。
- **点击行为零变更**：idle 点击 → `{kind:"prompt", mode:"auto"}` + 发送后清空；running → `{kind:"prompt", mode:"steer"}`——位置迁移后全链同构。

### FR-CHAT-10②③ 零触碰亲证 ✓
- **②** 壳层圆角：`.input-shell { border-radius: var(--sd-radius-lg) }`（:680）+ `:root --sd-radius-lg: 8px`（:48）字面锚——**两 commit diff 对 `--sd-radius-lg`/`.input-shell` border-radius 零命中**（`git diff 43163d7..HEAD` 亲读，仅注释行随 #74 迁移注记更新）；textarea `min-height:44px`（:693）原样。
- **③** 三钮图标钮无文字：btn-send/btn-aside/btn-stop 各恰 1 SVG + `textContent.trim()===""` + aria-label 语义面——挂载断言亲跑绿；发送钮 aria/title idle 态「发送」逐字维持（F-2 注释锚 + 用例绿）。
- requirements.md FR-CHAT-10 文本**零改动**（两 commit 均无 docs/requirements.md 触碰，--stat 亲证）。

### #53 阶段三-四交叠面（队列 chip / paste badge 位置）✓
- **队列 chip 行**（A-⑥ queueRow）与**草稿行**（A-⑦ draftRow）：`inputCol.insertBefore(queueRow, inputShell)` + `insertBefore(draftRow, queueRow.nextSibling)`（main.ts:140-141）——**位于 #input-col 内、输入壳之前**，与 #btn-send/#btn-aside 迁移面（#input-bottom 行内）**不同容器零交叠**；diff 亲证这两行零触碰。
- **paste badge**：`attChipRow.insertBefore(input)`（main.ts:51-52，壳内 textarea 前）零触碰；`.paste-badge`/`.att-chip-row` CSS 域（:537/:568）零触碰——粘贴徽标与附件 chip 均在壳内顶部渲染，**不受底部行重排影响**；paste-badge 5/5 亲跑绿。
- **shell 输出行**（#53 阶段三 shell-output-row :379 `insertBefore(shellOutputRow, inputShell)`）同样在壳外上方，零交叠。
- **shell-include-toggle**（#53 阶段三）：壳内 hidden 常驻既有面，send-rearrange ① 断言明示「非本批迁移面」——交叠面显式登记而非误判遗漏。
- 判读：**交叠面零破坏**。底部行新占位（aside 24px + gap）挤压的是 spacer（flex:1 吸收）与 usage-line（min-width:0 ellipsis #48 溢出守卫链在位，:888-895 亲读），不触及队列/paste 面。

### 既有断言面 5 文件同步非弱化（净增判据）✓
逐文件 diff 亲读（891c9cd + 9fabca6 两 commit 合并面）：

| 文件 | 变更 | 弱化判读 |
|---|---|---|
| input-area.test.ts | +80/+86 行：**净增 4 例**（#73 头部钮收敛 4 例新增 ⑤ describe + #74 反转盘三态新例）；位置断言换锚带**更强负锚**（`#input-shell #btn-send` 反转为 null + 三魔法数 not.toMatch 三条 + 让位规则 not.toContain） | 非弱化（净增判据面 + 负锚加固） |
| session-sidebar.test.ts | ⑥ QuickPick 例「点击发 open_history」退役 → 「DOM 零存在 + webview 零引用 + 命令通道在位」三面（退役按钮的行为断言随退役消解 = 规格演进非静默弱化，TASK-046 §4 明文 + 例名带 Issue 归因注记） | 非弱化（三面替换一面，判据面更宽） |
| visual-spacing.test.ts | circles 4→1 + radius-sm 28→31 + 总量 32→35 计数**精确重锚**（#74 归因注记在例名与行内双落点）+ ④ 白名单改 34px + right46/margin38 **负锚新增** | 非弱化（计数重锚 + 负锚净增） |
| visual-typography.test.ts | xl 2→1 计数重锚（#73 归因注记） | 非弱化 |
| visual-motion.test.ts | #btn-stop 过渡形态 filter→background-color 属性名换锚（双属性 fast 计数 2 不变，算术自洽 5 处例零改动） | 非弱化 |
| composer-batch-a.test.ts | A-⑤ 例名让位 CSS 契约退役（34px 值锚移交 send-rearrange ①；断言体 stop-active 类驱动面零变更） | 非弱化（值锚单源化，非删除） |

净判据面：两 commit 合计 +2 新测试文件（header-convergence 11 例 + send-rearrange 16 例）+ input-area 净增 4 例，**裸跑 628→660（+32）**，无任何 expect 删除未替代/阈值放宽面。

## 5. P-08 对端核对（义务 5）✓
- **lock vs registry**：pkg `@earendil-works/pi-coding-agent": "1.8.0"` = lock = node_modules 实装 **1.8.0**（三面一致）；`npm view` registry latest = **1.10.0**（落后 3 minor——**在册已知面**，v0.1.22 release commit 报文与第 48 轮双槽审查均载「lock 1.8.0 vs registry 1.10.0 在册已知 + audit 0」，零新跳变、零新 release notes 事件——维持历轮口径，非本批新增缺口）。
- **真实 pi 端到端冒烟**：`pi-real-smoke` 1/1 亲跑绿（R-29 净化 env 下 `pi --version` 实测 **1.8.0**，which 解析 = repo node_modules/.bin 锁定 bin；RPC get_state 协议握手 867ms 通过）——P-08 步骤 6.5② 端到端冒烟承载成立。
- **MIN_SUPPORTED_PI_VERSION = 0.84.0** 未调整（零调整即零附随义务）；pi-peer-version 下界一致性 1/1 绿。
- **audit 双口径 found 0**（§1）。
- PATH 侧 pi 1.5.2（R-15/R-29 域）非冒烟承载面（npm 脚本语境实测对象 = 锁定 bin，历轮口径维持）。
- 判读：**P-08 五面（lock 核对 / 冒烟 / MIN_SUPPORTED / audit / 留痕）无新增缺口**；0.1.23 发版时步骤 6.5 须照剧本再执行一遍（本核验非发版窗本体，留痕 = 本报告）。

## 6. 写权限与纪律自证
- 实际改动 = **仅本报告文件**（docs/verification/report-t73-74.md）；源码/test/docs/tasks/ledger 零改动（终态 `git status --porcelain` 空 + `git stash list` 空 + 无新 commit 三查亲证）。
- 变异三组 + #73 两组全部 /tmp 备份→变异→还原式，主仓零持久污染；五个备份文件 `rm` 亲证（`ls /tmp/mut*` 零命中）。
- 平台零读写；Issue #73/#74 正文以 TASK-045 建号单 §2 决策表 + 建号 commit 063c330 报文对读（库内双源，与 TASK-046/047 转录互恰）。
- 核验期间 `/tmp/sdysyhj-header-c-*`/`sdysyhj-send-rearrange-*` mkdtemp 探针目录 afterAll rmSync 自清（`ls -d` 零残留亲证）；/tmp 历史存量（host-shell-c 13 只 + issue 草稿等）为前窗遗留，非本核验产生，不越权清理。

## 7. 非阻塞观察（0 阻塞；3 项留总调度裁量）

1. **盘层 `border-radius: inherit` 形态**：`#btn-send::before` 用 inherit（与钮同 4px 圆角同心）；Issue #74 正文「盘层 inset 2px」字面未含盘层半径——TASK-047 §7.4 已登记断点（真机走查若判需 50% 圆盘一行即改）。jsdom 无渲染面（#D-10 同口径），本核验不代判观感，维持断点在案。
2. **图标尺寸 14/15px 与 #73 头部 13×13 混用**：aside 14px / send+stop 15px 维持（Issue #74 正文含「三钮图标统一 12px」字样，实现未采该值——TASK-047 §7.6 登记「Issue #74 交付物未含图标尺寸项」并留独立微批裁量）。**这是规格字面与实现的一处显式偏差**，但 ① 任务单/commit 报文口径一致未宣称 12px 落地；② 无测试锚定 12px；③ 断点在案非静默。判定 = 非阻塞（登记留档，真机走查批可一并裁决），**不影响 PASS**。
3. **300px 窄面板回归为静态推演面**：jsdom 无布局引擎，底部行实排（spacer 吸收 + model-selector max-width 60% + usage min-width:0 ellipsis + 24+24 固定钮）由守卫链静态亲读成立（styles.css :849-895 + TASK-047 §6 注记），真机走查留总调度批（历轮 #D-10 口径同）。

## 8. 发现摘要

- **门禁**：typecheck 0 / build 0 / unit 612 / integration 48 / 裸跑 **660**（两度复跑同值）/ audit 双口径 0——全绿。
- **#73**：btn-history 生产域零命中 ✓；QuickPick 四面锚（extension.ts:132 命令 / messages.ts:178 协议 / chatPanel.ts:239 路由 / hostActions.ts:71-99 QuickPick）原样 ✓；＋十字圆端点 / ⚙ Lucide 24 弧齿（awk 亲数 24）逐属性全符 ✓；emoji 字面承载面全清（余命中全为注释/#60 步进器既有面）✓；#46 反馈链零触碰 + ui-golden-dom 10/10 ✓；变异「历史钮复活」3 红 / 「去 SVG 回字符」5 红 ✓。
- **#74**：壳内恰 textarea+stop（含 #53 既有 hidden 面）✓；三魔法数 grep 零 + gutter 34 在位 ✓；反转盘 token 恰一处 + 24×24/inset 2px/三态（disabled 盘消隐）+ 弃 accent 零命中 ✓；ghost 停止钮 right:6/top:50% + data-stop-alignment 回归 + 呼吸 1.6s + reduced-motion 双降级 ✓；三组变异全红（send 回壳套件红 / 去 accent 8 红 / stop 回实底 4 红）✓。
- **对抗审查**：#48/#58-A⑤ 发送三态+停止幂等行为链逐项复跑一致 ✓；FR-CHAT-10②③ 源级+用例级零触碰 ✓；#53 队列 chip/paste badge/shell 输出行三交叠面异容器零破坏 ✓；既有断言面 5 文件全部净增/重锚非弱化（裸跑 +32）✓。
- **P-08**：lock=1.8.0 三面一致 / registry 1.10.0 在册已知零新跳变 / pi-real-smoke 1/1（1.8.0 实测）/ audit 0 ✓。

**判定：PASS。发版 0.1.23 前置关卡解除（就 #73/#74 双连面而言）；§7 三观察项随发版批/真机走查批处置。**
