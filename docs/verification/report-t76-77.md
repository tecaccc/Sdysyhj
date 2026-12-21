# 独立核验报告 ｜ #76/#77 人类指令三连余二（自主裁决授权批次）

> 核验对象：**#76/#77 人类指令三连余二**（自主裁决授权批次），发版 0.1.24 前置关卡。
> commits：**#77 `fae0b07`**（发送/停止合并单钮双态——#74 勘误增量）/ **#76 `0ed410d`**（@ 文件选择照搬重排——行内补全弹层+分组+拖拽）。基线 = `fae0b07^`（#77 基线 = `fae0b07^`，#76 基线 = `fae0b07`——实现间 docs 提交 `aa03c5a` 零代码面，`git show aa03c5a --stat` 亲证仅 docs/tasks 触碰）。
> HEAD = `0ed410d2314440e9ab8ca56500d7bb64d66aa53f`，核验窗起止 `git status` 干净亲证（核前/变异还原后/终态三查均空）。
> 核验 Agent：独立核验 Agent（fresh context，**不采信研发自述**——TASK-049/TASK-050 任务单与 commit 报文一律当宣称处理，全部命令亲跑、全部锚点源码亲读）。2026-12-21 17:2x~17:4x。
> 写权限：仅本报告；探针 /tmp 用后即清（全部备份 `rm` 亲证零残留）；禁改源码（终态 `git status` 干净）；禁平台操作（Issue 正文 = TASK-046 勘误链 + TASK-049/TASK-050 建号对读）；预算 60 分钟内完成。

## 结论：**PASS**（#76/#77 双连独立核验成立；4 项非阻塞观察见 §7，0 项阻塞）

---

## 1. 门禁亲复跑（义务 1；全部首跑即绿）

| 门禁 | 命令（亲跑） | 结果 |
|---|---|---|
| typecheck | `npx tsc --noEmit` | **exit 0**，零输出 |
| build | `node esbuild.mjs` | **exit 0**（media/main.js + main.css 42.0kb，⚡ Done） |
| unit | `npx vitest run test/unit` | **49 文件 / 659 用例全绿**（两度复跑同值） |
| integration | `npx vitest run test/integration` | **8 文件 / 48 用例全绿** |
| 裸跑 | `npx vitest run` | **57 文件 / 707 用例全绿**（659+48=707 算术自洽；任务书口径「707/48」= unit 659 + integration 48 + 裸跑 707 三行亲证值） |
| audit | `npm audit` / `npm audit --omit=dev` | 双口径 **found 0 vulnerabilities**，exit 0 |

终态（全部变异还原后）裸跑复跑 **707 全绿** + typecheck 0 + `git status` 空。

## 2. #77 合并单钮双态（fae0b07）——逐项独立取证

### ① #btn-stop 退役（命中=注释/keyframes 判读）✓
- 生产域 `grep -rn "btn-stop" webview/ src/`：**webview/main.ts 恰 2 命中（:106/:657）+ styles.css 恰 5 命中（:670 注释 / :810 注释 / :813 `animation: btn-stop-pulse` 消费 / :1039 注释 / :1045 `@keyframes btn-stop-pulse`）**——逐条亲读全部为：退役留痕注释（非代码引用）+ **keyframes 键名保留**（消费面唯一化：`#btn-send.running:not(:disabled) svg` 启用 + reduce 降级，非选择器退役判定域）。src/ 生产源零命中。
- **DOM 零存在**：`git show fae0b07^:webview/main.ts :104-116` 亲读原注入块（stopBtn createElement/hidden/aria/innerHTML 六行）确认存在基线，fae0b07 后注入块删除（diff 亲证 `-` 行恰为该块）；jsdom 挂载面 `document.getElementById("btn-stop")` 断言 null 亲跑绿（merge-send-stop ① 双例 + input-area + send-rearrange + composer-batch-a 四文件）。
- **规则域退役**：`css.match(/#btn-stop\s*\{/g)` = **0**（主规则/hover 浮盘/disabled 压暗/data-stop-alignment 贴顶/stop-gutter 34px 五规则块全灭，git diff 亲读 `-` 块与 fae0b07^ 原文逐块对应）；`.input-shell[data-stop-alignment=` / `.input-shell.stop-active` 零命中；`stopBtn`/`applyStopAlignment`/`INPUT_MIN_HEIGHT_PX`/`stop-active`/`stopAlignment` 可执行源（去注释）零命中。
- `git show fae0b07^:webview/styles/styles.css` 对读：`#btn-stop:not(:disabled) svg { animation: btn-stop-pulse 1.6s }`（:1037）→ 迁移后 `#btn-send.running:not(:disabled) svg`（:812）同值；`@keyframes btn-stop-pulse` 定义域 **diff 逐字节一致**（`git show fae0b07^ | sed 提取 vs 当前` diff 空，`transform: scale(1.12)` 原值）。

### ② 壳内零操作钮（唯一 button = shell 开关）✓
- jsdom 挂载亲跑（merge-send-stop ① / send-rearrange ① / composer-batch-a A-⑤ / input-area 四面同锚）：`input-shell.querySelectorAll("button")` = **恰 `["shell-include-toggle"]`**（#53 阶段三 shell 变身 hidden 开关，非操作钮面——#77 不触其行为）；running 翻转不驱动 `stop-active`/`data-stop-alignment`（机制退役非仅当前态零值，属性级负锚四文件）。
- chatPanel 宿主模板（:656-677 亲读）：`input-shell` 内 = cmd-menu + file-menu(#76) + shell gutter/overlay(#53) + textarea——零 button 字面；`btn-send`/`btn-aside` 均在 `#input-bottom` 底部行（DOM 序 spacer→steer-chip→aside→send 亲跑绿）。

### ③ 单钮双态语义 ✓
- **idle=发送（#74 反转盘零回退）**：七条 idle 规则块（`#btn-send` 主规则 + `::before` + hover/active/disabled×2 + svg）与 `fae0b07^` **awk 逐选择器 diff 全部 IDENTICAL**（主规则/盘层/三态六面零字节变更亲证）；`#btn-send` 规则域零 `--sd-accent` 命中（弃 accent 维持）；空输入 disabled=true + aria/title「发送」逐字维持。
- **running=停止恒态**：`sendBtn.classList.toggle("running", running)` 双态单源（refreshSendEnabled :706 亲读）；盘色 `#btn-send.running::before { background: var(--sd-error) }` + hover/pressed error 档 color-mix（88%/78%）+ 在途 disabled `opacity:0.45` + `error 盘维持`四规则亲读；恒显（空输入不隐藏）+ 未在途可停亲跑绿；**停止图标 12px**（模板 15px 经 main.ts :107-109 `setAttribute("width/height","12")` 手术覆写，宿主模板写域禁改纪律口径）亲证。
- **点击幂等 abort + 四路失败恢复**：running 点击 → `{kind:"abort"}` 恰一条 + 立即 disabled +「正在停止…」；第二击零追加（jsdom `.click()` 可穿透 disabled，guard `if (stopAbortInFlight) return` 兑底，newBtn 同口径）；`setRunState` 收 `(!running || state==="starting") && stopAbortInFlight` → 归零——aborted/error/idle 复位 + 新轮 starting 直启复位，四路亲跑全绿（merge-send-stop ② 第三例）。

### ④ 呼吸迁移 + reduce 隐性失效修复亲证 ✓
- **启用面**：`#btn-send.running:not(:disabled) svg { animation: btn-stop-pulse 1.6s ease-in-out infinite }`（:812-814）；disabled 不呼吸（`#btn-send.running:disabled` 域零 animation 面）；idle 不呼吸（`#btn-send:not(:disabled) svg` 零命中）。
- **隐性失效修复亲证（特异性算术）**：fae0b07^ 原态 = 启用规则 `#btn-stop:not(:disabled) svg`（id 1 + :not(:disabled) 计 1 伪类 + element 1 = **(0,1,1,1)**）vs reduce 规则 `#btn-stop svg`（**(0,1,0,1)**）——**降级规则比特异性低一档，reduce 块内被启用规则覆盖、降级从未生效**（jsdom 无级联引擎不可运行时捕获，历史断言只验「在位」）——研发宣称属实。迁移后 reduce 块取**同形选择器** `#btn-send.running:not(:disabled) svg`（(0,1,2,1) 同特异性 + `:816` reduce 块**后置**于 `:812` 启用规则 → 同级后序胜出，降级真实生效。**亲证 = 两选择器特异性逐分量计算 + 文件行序亲读（812 启用 < 816 reduce）**。
- `@keyframes btn-stop-pulse` 定义域零触碰（§2① diff 亲证）；`.usage-bar-fill` 等其余降级块零触碰（git diff 该域零命中）。

### ⑤ Enter 行为回归（FR-CHAT-06）✓
- keydown 链亲读：#76 file-menu 导航块（:1148-1179）→ cmd-menu 块 → 通用 Enter `sendInput()`（:1203）——**#77 零触碰 Enter 通道**（git show fae0b07 diff 对 keydown 域零 `+/-`，亲证 grep 空输出）。
- running + steer：Enter 发 `{kind:"prompt", mode:"steer"}`；running + followUp：Enter 入列零即发（A-⑥ 队列面）+ 空文本零发送；idle Enter `{mode:"auto"}`——三例亲跑绿（merge-send-stop ④）。
- **FR-CHAT-06 零改动亲证**：sendInput/enqueueQueued/drainQueued 零 diff（git show fae0b07 -- webview/main.ts 的 sendInput 队列段零触碰）；`sendModeEl change → setRunState(runState)` 链原样。
- **R-52/F-2 背离面消解亲证**：refreshSendEnabled（:702-721 亲读）running 分支**无 shellMode 无 sendMode 感知**——aria/title 恒「停止」（在途「正在停止…」），按钮动作即 aria 预告（点击 abort）；shell 执行/插话/排队统一走 Enter。webview-batch-c R-52/F-2 域三例（running+! 命令点击=abort 非 run_shell + Enter 实发 run_shell / chip 不劫持标签 / 非 shell 态恒「停止」）亲跑绿——原「插话发送(steer)」标签实发 run_shell 的背离面**随合并消解成立**。

### ⑥ #77 变异复跑（亲做，/tmp 备份→变异→跑→还原）✓
| 变异 | 手法（亲做） | 结果 |
|---|---|---|
| 1「btn-stop 复活」 | main.ts asideBtn 块前重插独立钮注入五行（createElement/hidden/title/aria/appendChild） | **5 红**（merge-send-stop ①×2 + input-area 退役例 + send-rearrange ① + composer-batch-a 对位例——DOM/源码双源负锚四文件分布捕获）→ 还原全绿 |
| 2「running 点击回插话」 | sendBtn click 删 abort 路由（恒走 sendInput） | **6 红**（input-area ②×2 + merge-send-stop ②④ + send-rearrange ⑤ + webview-batch-c R-52 域）→ 还原全绿 |
| 3「呼吸规则删」 | styles.css 删 `#btn-send.running:not(:disabled) svg` 启用规则块（含注释） | **3 红**（merge-send-stop ③ + input-area 呼吸迁移 + send-rearrange 迁移锚——三文件冗余锚）→ 还原全绿 |

三组变异均红捕获 → 还原后 `git status` 空 + merge-send-stop 11/11 复跑绿。

## 3. #76 @ 文件选择照搬重排（0ed410d）——逐项独立取证

### ① #file-menu 弹层（渐进过滤/分组/目录语义/评分）✓
- **手术创建**（main.ts :1251-1258 亲读）：`createElement("div")` + `id="file-menu"` + `className="cmd-menu"`（载体整域复用）+ role=listbox + `inputShell.insertBefore(fileMenuEl, cmd-menu)`；**零新增弹层规则**（styles.css 本批唯一新增 = `.input-shell.drag-over` 1 规则，git diff --stat styles.css = +9 行亲证；`box-shadow: var(--sd-shadow)` 全文件计数 = 2 不变，file-menu ⑥-4 断言绿）。
- **CommandMenuState 第二实例 + pinned-query 契约**（:1260 `new CommandMenuState()` + syncFileMenuEntries `fileMenu.onInput("/")` 恒定）：query="/" → `isTrigger` 真 + `filterText` 空 → 空词全量直通，过滤/评分/排序由本层前置收敛——**Node 独立沙盒亲跑状态机模拟**：菜单开 5 项高亮第 4 项 → 续打 token → `onInput("/") + setCommands([]) + setCommands(3 项)` 复位链实测高亮归首项（"d"→"x"），「先空集复位再实集重估」的宣称**运行时亲证成立**（非仅静态断言）。
- **渐进过滤本地重算（首帧恰一次）**：`fileListRequested` 单次标志 + `file_list_request` 恰发一次（①-2 断言：token 续打/闭合重开零重发亲跑绿）；mentionWord 实时本地（fuzzyScoreFile subsequence + basename +100/起始 +10 + 连续段 +2，大小写不敏感亲跑绿）；**wasm 零引用**（`execSource("webview/main.ts")` not.toMatch(/wasm/i) 亲证）。
- **@ 触发判别逐字保留**：fae0b07^:1186-1196 原块（`!shellMode` + `value[pos-1]==="@"` + 行首/空白前置 + `lastAtTrigger` 1000ms 防抖）与 0ed410d:updateFileMenu（:1394-1422）判别四要素**逐字对读一致**（差异仅 = `fileListRequested=true` 与 `post({kind:"file_list_request"})` 替换 `post({kind:"insert_file_ref"})`——载体迁移本体）；shell 抑制（`!ls @` 不弹）亲跑绿。
- **分组**：「打开」组置顶 +「工作区」组随后（buildGroupNodes pushGroup 顺序亲读）；跨组去重（open ⊆ workspace 只留首组）+ 打开组空零空分组 + visibleTextEditors 增量重推帧晚到收敛——③ 组 5 例亲跑绿。
- **目录语义**：词含 `/` = 浏览态（`src/ma` = src/ 下段过滤 ma；`./` 根归一）；子项 = 一层子目录（尾 / 续浏览）+ 直属文件、目录优先；选中目录续浏览不闭合（`@./` → Enter → `@src/` 菜单保持开）；目录态选文件前缀保持 + 闭合空格 + chip——④ 组 5 例亲跑绿。

### ② 协议恰两条新成员 + insert_file_ref 兼容收编裁决 ✓
- **git diff fae0b07..0ed410d -- src/panel/messages.ts 亲读**：新增 `kind:` 字面恰 4 处 = `file_list`（HostToWebview 新 union 成员）+ `file_list_request`（WebviewToHost 新 union 成员）+ `file_ref`/`insert_file_ref`（**既有成员字段扩展**：`source?: "drop"` 可选 / `path: string` 必选——成员扩字段非新成员，config/pinnedModels 先例注释在案）——**恰两条新 union 成员成立**。
- **insert_file_ref 兼容收编裁决**（任务单 §1-1 留痕亲读）：原「@ 触发 → QuickPick」语义退役，成员收编为拖拽跨源路径上报（不立第三成员）；旧 webview 无 path 形态宿主运行时零动作——chatPanel :278-285 `typeof msg.path === "string" && msg.path.length > 0` 判别 + else 日志零动作分支亲读 + host-file-list ②-3 亲跑绿（dispatch 无 path → 零 file_ref 零 toast）。裁决依据（恰两条约束下跨源载体收编）与实现一致，无第三成员越权。
- **file_ref source="drop" 双面**：webview :2700-2708 `isDrop` 分支仅 addAttachChip（免行内光标插入——拖放无光标语义）+ 缺省面 chip + 光标插入既有行为零改动（⑤-5/⑤-6 双例亲跑绿）。

### ③ QuickPick showFilePicker 退役判据（其他 showQuickPick 通道不误伤）✓
- **四面退役**：HostActions 接口成员（fae0b07^:40 `showFilePicker(): Promise<void>` → 删除）/ 实现（fae0b07^:143-158 QuickPick 块 → 删除）/ chatPanel 委托 / webview 调用——可执行源（去注释）grep `showFilePicker` **零命中**（hostActions/chatPanel/main.ts 三源亲跑 grep 空 + file-menu ⑥-3 / host-file-list ④-1 双锚绿）；残留命中全部为注释性退役注记（`// Issue #76：showFilePicker（QuickPick）退役…` 等 7 处注释，判读面 = 去注释可执行源）。
- **不误伤判据**：hostActions 现存 `showQuickPick` 恰 3 处（:97 showHistory / :115 showModelPicker / :135 showThinkingPicker）**全部在位原样**（git diff 该三函数零触碰亲证）——退役判据按成员名 `showFilePicker` 而非 `showQuickPick` 通道，无通道级误伤。

### ④ 拖拽四级止损 + 宿主解析守卫 ✓
- **四级提取**（extractDroppedPath :1536-1547 亲读）：① Electron `File.path`（string 非空）→ ② `text/uri-list` 首有效行（`#` 注释行跳过；fileUriToPath 归一 file:// URI → win 盘符/posix，非 file 协议原样回传宿主兑底）→ ③ `text/plain` 绝对路径样文本（`^[A-Za-z]:[\\/]|^\/` 判别——相对/纯名不可靠不提取）→ ④ 均无 → null → 本地 toast「拖入项无可引用的文件路径」止损零上报——⑤-1~⑤-4 四例亲跑绿（dragover 高亮 .drag-over + drop/dragleave 撤销 + CSS token 契约；File.path 通道；URI 归一；无路径 toast）。
- **宿主解析守卫**（resolveDroppedPath + relativeWithin :74-78/:166-169 亲读）：基 = 工作区根（无工作区 cwd——FR-FILE-01 同源基）；`path.relative` + `rel.length===0 || rel.startsWith("..") || isAbsolute` → null（区外/根本身）；区内 → `/` 分隔相对路径回发 `file_ref(source:"drop")`；区外 → toast「仅支持工作区内文件」——host-file-list ②-1/②-2 亲跑绿；chip 去重复用（addAttachChip 单源，⑤-5 去重零增）。
- **增量重推守卫**：chatPanel :155-160 `onDidChangeVisibleTextEditors` + `if (!this.fileListPushed) return`（未请求零推送）+ `fileListPushInFlight` 在途吞并——①-0/③-1 亲跑绿（请求前零帧；请求后事件恰一帧）。

### ⑤ FR-FILE-02 既有验收保持 ✓
- @ 唯一入口（触发判别零改动 §3①）+ 选中路径插入（token 整段替换 + 光标归位尾后，终态 `@path␣` 与既有 file_ref 插入同形，①-5 亲跑）+ 输入区无添加文件按钮（壳内唯一 button = shell-include-toggle，§2② 亲证 DOM 零新增钮）+ FR-FILE-03 右键 sendToPi 零触碰（hostActions :192-207 原样，input_prefill 通道零 diff）。「可过滤」升级为行内渐进过滤（验收语义等价增强，任务单 §2 注记在案）。

### ⑥ #76 变异复跑（亲做，/tmp 备份→变异→跑→还原）✓
| 变异 | 手法（亲做） | 结果 |
|---|---|---|
| M1「回 QuickPick 旧链」 | updateFileMenu 触发块 `fileListRequested`/`file_list_request` 换回 `post({kind:"insert_file_ref"})` 无 path | **1 红**（①-1 拉取恰一次判据）→ 还原全绿 |
| M2「渐进过滤回宿主」 | updateFileMenu 尾部每帧重发 `file_list_request` | **2 红**（①-1/①-2 拉取单次双锚）→ 还原全绿 |
| M3「分组倒置」 | buildGroupNodes pushGroup 打开/工作区顺序对调 | **3 红**（③-1/③-2/③-5 分组序三锚）→ 还原全绿 |
| M4「目录浏览分支剥离」 | fileMenuItems 目录分支恒走 `buildGroupNodes`（slash 剥除） | **4 红**（④ 组全捕获：尾 / 子项/段过滤/根语义/续浏览）→ 还原全绿 |
| M5「拖拽解析守卫剥离」 | hostActions relativeWithin 去 `rel.startsWith("..")` 区外判定 | **2 红**（宿主 ①-1 区外剔除 + ②-2 区外 toast）→ 还原全绿 |
| M6「增量重推守卫剥离」 | chatPanel 删 `if (!this.fileListPushed) return` | **2 红**（宿主 ①-0 未请求零推送 + ①-1 帧数）→ 还原全绿 |

六组变异均红捕获 → `git checkout --` 还原 + `diff <(git show 0ed410d:文件) 工作区文件` **三文件逐字节一致亲证** → 终态裸跑 707 全绿。

## 4. 对抗审查（义务 4）

### #77 域 #74 零回退 ✓
- idle 反转盘七规则块 awk 逐选择器 diff（fae0b07^ vs fae0b07 vs HEAD）**全部 IDENTICAL**（§2③）——#74 交付面（24×24/radius-sm/盘层 inset 2px/hover 88/pressed 78/disabled 盘消隐+图标 muted/弃 accent）零回退。
- aside 域：`git diff fae0b07^ fae0b07 -- styles.css | grep -i aside` 仅 1 命中 = 注释行更新（`.input-shell` 域注释「三钮重排」句随合并改写），**规则域零触碰**；DOM 序 spacer→steer-chip→aside→send 相邻链 + 空输入 disabled 语义亲跑绿（merge-send-stop ⑤）。
- 300px 窄面板：session-sidebar-narrow 亲跑绿（57 文件全绿内）；底部行实排静态推演（running 态 send 恒显 +24px 由 spacer 弹性吸收）——jsdom 无布局 #D-10 口径注记维持，真机走查留总调度批。

### #76 域 #77 零回退（按钮零 diff）✓
- **git diff fae0b07..0ed410d -- webview/main.ts 按钮域过滤亲证**：`sendBtn|btn-send|refreshSendEnabled|stopAbortInFlight` 命中**恰 1 行** = file_ref drop 分支注释「addAttachChip 内建 renderAttChips + refreshSendEnabled 联动零改动」——**纯注释引用，零声明/逻辑触碰**；sendBtn click 监听/setRunState/refreshSendEnabled 函数体零 diff。
- **六文件 #77 断言面零触碰**：`git diff fae0b07..0ed410d -- test/unit/merge-send-stop.test.ts input-area.test.ts send-rearrange.test.ts webview-batch-c.test.ts composer-batch-a.test.ts` = **空 diff**（#76 未动任何 #77 域断言文件）。
- styles.css #76 增量 = 恰 `.input-shell.drag-over` 1 规则 + 2 注释块（+9 行亲证），#btn-send 域零命中。
- merge-send-stop 11/11 + input-area 31/31 + webview-batch-c 33/33 在 #76 落地后全绿（#77 零回退运行时亲证）。

### #53 交叠面（shell 开关/chip 联动）✓
- **shell-include-toggle**：#77 后壳内唯一 button（四文件同锚断言）；#53 阶段三行为面（aria-pressed/hidden 常驻/首次执行后常驻）零触碰（#77/#76 两 diff 对该监听与 applyShellIncludeToggle 零命中亲证）；visual-color-weight/visual-motion 既有 token 断言绿。
- **chip 联动**：attChipRow 位置（壳内 textarea 前）零触碰；addAttachChip 去重单源——#76 file-menu 选中（`addAttachChip("@path")`）+ file_ref drop 面 + @ 选择面三消费同源；renderAttChips→refreshSendEnabled 联动链原样；paste-badge 5/5 亲跑绿（#76 diff 对 paste 监听零命中）。
- **shell 输出行/队列行/草稿行**：inputCol.insertBefore 位置面零触碰（#76 diff grep 空输出）；Enter 键盘链 file-menu 块前置于 cmd-menu/通用 Enter——菜单在开 Enter 恒不发送（:1174 注释锚 + ①-4 亲跑：Esc 关闭不发送 + 重开可再触发）。
- **C-⑩ shell 抑制**：`!ls @` 不弹 file-menu（updateFileMenu shellMode 早退分支亲读 + ①-3 亲跑绿）——@ 属 shell 命令语法，与原 @file 触发抑制口径同源。

### R-52/F-2 背离面消解亲证 ✓
见 §2⑤——refreshSendEnabled running 分支无 shellMode/sendMode 感知（源级亲读），webview-batch-c R-52/F-2 域三例改写后语义 = 「aria=「停止」预告 = abort 实发」+ Enter 唯一 shell/插话通道，背离面（标签插话/实发 run_shell）不再存在。R-52/F-1（空正文×shell 输出拦发）不在 #77 射程（sendInput 拦发分支零 diff 亲证），webview-batch-c F-1 例原样绿。

### 既有断言面六文件同步非弱化（净增判据）✓
逐文件 `it(` 计数亲跑 + diff 亲读（fae0b07 域六文件 + 0ed410d 域两新文件）：

| 文件 | 前→后 | 弱化判读 |
|---|---|---|
| merge-send-stop.test.ts | 0→11 | 净增 11（#77 新域全锚：退役/双态/呼吸/Enter/aside 五组） |
| input-area.test.ts | 31→31 | 零增减：A-⑤ #btn-stop 存在例 → **退役例**（DOM 零存在 + 双源字面负锚 + 壳内零操作钮，比原单面断言更宽）；双钮拆分域 → 双态域；:451 对齐让位正锚 → **机制全套退役负锚域**（负锚加固） |
| send-rearrange.test.ts | 16→14 | -2：ghost 几何/hover 浮盘/data-stop-alignment 三例（被测机制随钮退役）→ 合并为「规则域全灭」负锚例 + 呼吸迁移锚——**退役机制的正面断言消解 = 规格演进非静默弱化**（例名带 #77 归因，负锚域更宽） |
| composer-batch-a.test.ts | 30→29 | -1：A-⑤ 对齐/在位两例 → 机制零挂载一例（属性级负锚 + 壳内零操作钮）；A-⑥ 队列驱动 11 处 click→pressEnter（驱动通道随产品语义换 Enter，被测队列状态机语义零改动——29 例全绿自证） |
| webview-batch-c.test.ts | 33→33 | 零增减：R-52/F-2 域三例改写（背离面消解判据，见 §2⑤） |
| visual-motion.test.ts | 23→23 | #btn-stop fast 归位例 → 退役例；**fast 消费算术 5→3 精确重锚**（-2 = #btn-stop 双属性退役，算术自洽例在位） |
| visual-spacing.test.ts | 20→20 | radius-sm 31→30、圆角总量 35→34 **精确重锚**（#77 归因注记双落点）；34px stop-gutter 正锚 → 退役负锚 |
| file-menu.test.ts / host-file-list.test.ts | 0→31+8 | 净增 39（#76 新域全锚：触发/过滤/分组/目录/拖拽/协议六组 + 宿主面四组） |

净判据面：两 commit 合计裸跑 **668→707（+39）**（#77 净 +8 + #76 净 +39 - #77 域 -3 = 算术自洽 707），无任何 expect 删除未替代/阈值放宽面；计数门禁（fast 5→3 / radius-sm 31→30 / 投影 2 不变）全部精确重锚非放宽。

## 5. P-08 对端核对（义务 5）✓
- **lock vs registry**：pkg `@earendil-works/pi-coding-agent": "1.8.0"` = lock = node_modules 实装 **1.8.0**（三面一致亲证）；registry latest = **1.10.0**（落后 3 minor——**在册已知面**，v0.1.22/v0.1.23 历轮均载「lock 1.8.0 vs registry 1.10.0 在册已知 + audit 0」，零新跳变；1.9.0/1.9.1/1.10.0 发布时间 12-09/12-10/12-11 均先于本窗，非本批新增事件）。
- **release notes 变更面留痕**（1.9.0→1.10.0 tarball CHANGELOG 亲读，用后即清）：1.10.0 唯一 Breaking = `codemode reachesTools`/`registerPendingNamespace`（codemode 扩展 API 域，非本仓消费面——Sdysyhj 走 `--mode rpc` JSONL 通道，get_state/prompt/abort 协议面零变更）；1.9.1 = Radius 会员/系统提示 model 段；1.9.0 = codemode api()/模型标注——**RPC 协议/事件面零破坏性变更，无升级强制面**，维持 lock 1.8.0 + 在册漂移口径。
- **真实 pi 端到端冒烟**：`pi-real-smoke` 1/1 亲跑绿（R-29 净化 env 下 repo bundle `pi --version` 实测 **1.8.0** 亲证——直接调用 `node_modules/@earendil-works/pi-coding-agent/dist/bundle/cli.js --version` = 1.8.0；PATH 侧 1.5.2 为本机安装，非冒烟承载面，历轮口径）；RPC get_state 协议握手 1.29s 通过。
- **MIN_SUPPORTED_PI_VERSION** 未调整（零调整零附随义务）；pi-peer-version 下界一致性绿（57 文件全绿内）。
- **audit 双口径 found 0**（§1）。
- 判读：**P-08 五面无新增缺口**；0.1.24 发版窗步骤 6.5 须照剧本再执行（本核验非发版窗本体，留痕 = 本报告）。

## 6. 写权限与纪律自证
- 实际改动 = **仅本报告文件**（docs/verification/report-t76-77.md）；源码/test/docs/tasks/ledger 零改动（终态 `git status --porcelain` 空 + 与 0ed410d 三文件逐字节 diff 一致 + 无新 commit 三查亲证）。
- 变异九组（#77×3 + #76×6）全部 /tmp 备份→变异→还原式，主仓零持久污染；备份文件 `rm` 亲证（`ls /tmp/t76*` 零命中）；M5/M6 还原走 `git checkout --` + `diff <(git show 0ed410d:…) 工作区` 逐字节一致亲证。
- 平台零读写；Issue #76/#77 正文以 TASK-046 勘误链（#77 决策锚）+ TASK-049/TASK-050 建号对读（库内双源）。
- 核验期间 /tmp mkdtemp 探针（sdysyhj-merge-send-stop-*/sdysyhj-file-menu-*/sdysyhj-host-file-list-*/sdysyhj-pi-probe-*）afterAll rmSync 自清；`/tmp/messages.ts` 等历史存量（mtime 12-19）为前窗遗留非本核验产生，不越权清理（`ls` 亲证本窗零新残留）。

## 7. 非阻塞观察（0 阻塞；4 项留总调度裁量）

1. **停止态 hover/pressed error 档为级联必需对称面**（非 Issue #77 字面项）：idle fg 88%/78% 档在 running 会闪错色，故 `.running` 域加 error 档两规则——TASK-049 §8-5 已注记；若人类裁决停止态无 hover 反馈，删两规则 + 三处断言同步。非阻塞（任务单口径一致，无静默扩权）。
2. **reduce 隐性失效修正的扩散面**：本修正仅呼吸一条（同形选择器胜出）；其余 reduce 块同型低一档特异性规则是否存在同类失效未排查——TASK-049 §8-4 已建议独立核验/走查批立项。**静态抽查亲证**：`.stream-cursor`/`.stream-pulse-dots`/`.sidebar-dot-running`/`.message.is-entering` 四族启用面均为裸类单选择器（:510/:523/:1743/:276），reduce 降级面同名裸类（:829/:835/:840）——同特异性 + 后序胜出 = 降级生效，**无 #btn-stop 型（启用面带 :not(:disabled) 降级面裸写）同型失效**。`transition` 降级面亦亲证：交互族过渡统一块（:2371-2387）与 reduce 块（:2429）**选择器列表逐字同形同序**（19 成员逐一对照一致，同特异性后序胜出）；`#session-sidebar`（:1778 reduce vs :1627 transition-move 启用，均裸 id 同级）同生效——抽查覆盖输入区/交互族/侧栏三 reduce 块全部成员，全 reduce 域逐条穷尽审计维持断点在案（宽度非穷尽面）。
3. **首帧拉取口径（会话级单次）**：长会话新建/删除文件不刷新工作区组（打开组增量推送覆盖；重开菜单不重拉）——TASK-050 §8-4 断点在案；2000 文件工作区首帧渲染性能 + file_list 全帧重发带宽 = 真机走查批裁决面（§8-2/§8-5）。
4. **真机走查面**（jsdom 无布局/拖拽引擎，#D-10 口径先例）：error 盘明暗双主题观感 / 停止图标 12px 占比 / 在途 45% 压暗辨识度 / display 切换瞬时性 / 弹层壳锚观感（vs Pendant 光标锚）/ 真实 OS 拖入 File.path 可得性 / dragover 持续派发稳定性——留总调度真机批（两任务单 §8-3 均已登记）。

## 8. 发现摘要

- **门禁**：typecheck 0 / build 0 / unit 659 / integration 48 / 裸跑 **707**（两度复跑同值）/ audit 双口径 0——全绿。
- **#77**：btn-stop 生产域命中全为注释/keyframes 键名（消费面唯一）✓；DOM 零存在四文件负锚 ✓；壳内唯一 button = shell 开关 ✓；idle 反转盘七规则块逐字节零回退 ✓；running 停止恒态（error 盘 + 12px 图标 + 幂等 abort + 四路失败恢复）✓；**呼吸迁移 + reduce 隐性失效修复特异性算术亲证**（(0,1,1,1)>(0,1,0,1) 旧失效 → 同形后序胜出）✓；Enter/FR-CHAT-06 零改动 + R-52/F-2 背离面消解 ✓；三组变异红（5/6/3）✓。
- **#76**：file-menu 手术创建零新增弹层规则 ✓；CommandMenuState 第二实例 pinned-query 契约**独立沙盒亲跑验证高亮复位** ✓；渐进过滤首帧恰一次 + wasm 零引用 ✓；@ 触发判别逐字保留（对读亲证）✓；分组/目录语义/评分 39 例亲跑 ✓；**协议恰两条新成员（diff 亲读 4 处 kind = 2 新 + 2 字段扩展）** + insert_file_ref 兼容收编裁决一致 ✓；showFilePicker 四面退役 + showQuickPick 恰 3 处保留不误伤 ✓；拖拽四级止损 + 宿主解析守卫 ✓；FR-FILE-02 既有验收保持 ✓；六组变异红（1/2/3/4/2/2）✓。
- **对抗审查**：#77 域 #74 零回退（awk 逐选择器 IDENTICAL）✓；#76 域 #77 零回退（按钮域 diff 恰 1 注释行 + 六断言文件空 diff）✓；#53 交叠面（shell 开关/chip 联动/队列行/paste）零破坏 ✓；R-52/F-2 消解源级亲证 ✓；断言面六文件同步全部重锚非弱化（裸跑 668→707）✓。
- **P-08**：lock=1.8.0 三面一致 / registry 1.10.0 在册已知零新跳变（1.9-1.10 release notes RPC 面零破坏性变更亲读留痕）/ pi-real-smoke 1/1（bundle 实测 1.8.0）/ audit 0 ✓。

**判定：PASS。发版 0.1.24 前置关卡解除（就 #76/#77 双连面而言）；§7 四观察项随发版批/真机走查批处置。**
