# 独立核验报告 ｜ 批 P2：#188 工具卡高度动画 + #189 @文件树形化 + #190 Material 图标集（TASK-089，交付 887ec99）

> 核验 Agent（研发规范「测试 Agent·核验阶段」，fresh context）｜ 2026-12-29 14:30–14:57 CST ｜ 预算 90 分钟实用 27 分钟
> 环境：/tmp/sdysyhj-verify-r39/repo（git clone --no-hardlinks 主仓，checkout ready-for-verify-r39 = 887ec99；449d283 侧核证另行切换）；npm ci --prefer-offline 干净装。主仓零写入。
> 纪律执行：不采信任务单/commit 自述——全部命令亲跑、锚点亲读；变异在 /tmp 克隆内 备份→改→跑→还原 逐轮 sha256 核证（6 模块基线指纹前后全 restored-OK）；零平台写操作（三 Issue 正文仅无 token 公共只读 GET 复核全文）；**零 CPU 压力 worker/负载轮**（P-23 按人类指示跳过——净态为准，主机性能保护，本会话全程无任何人为负载注入）。

## 总结论：**PASS（附 4 条非阻塞发现，见 §7）**

---

## §0 执行环境与 git 纪律亲证

| 项 | 亲证结果 |
|---|---|
| 克隆/检出 | `git clone --no-hardlinks` → checkout ready-for-verify-r39（HEAD = 887ec995da634eaf55be3a65ff5f51f67f077a6）；npm ci 5.1s 干净装 |
| 交付面 | 基线 1396640（887ec99^）→ 交付 887ec99：21 文件 +2811/−53 |
| 449d283 修正 | git ls-files 于 449d283 下 `.pi` = **0 命中**（索引移除亲证）+ `.gitignore` 追加 `.pi/`（diff 亲读）——误入件已除；工作树残留 `.pi/mcp-adapter.json` 为未跟踪本地会话配置（内容亲读：10 行禁用态标记，零敏感信息）。**核验以 449d283 索引态为准** ✓ |
| src/ 协议纪律 | `git diff 1396640..449d283 -- src/` = **0 行**（本批纯 webview 域——file_list 协议零改动亲证）✓ |
| 主仓写操作 | 零（全程 /tmp 克隆内；git worktree 基线验证用后即 remove，`git worktree list` 复核干净） |

---

## §1 门禁亲复跑（净态，全量）

| 门禁 | 命令 | 结果（亲跑） |
|---|---|---|
| typecheck | `npm run typecheck` | **tsc 0 错误**（1.24s）✓ |
| build | `npm run build` | esbuild 成功（main.js 1.4mb / main.css 87.3kb）✓；build 后 styles.css 新鲜度复验 = 11 模块逐字节拼接等价（split-guard ③）✓ |
| unit | `npm run verify:unit` | **104 文件 / 1477 例全绿**（45.9s）✓——复跑（变异全还原后终态）再绿 ✓ |
| integration | `npm run verify:integration` | **8 文件 / 48 例**：首轮全绿；中段 4 轮红 1 例（ui-golden-dom 外部修改横幅 toast waitFor 超时——详见 §7 发现 1）→ 单文件隔离 3 连跑全绿 + 负载回落后连续 2 轮全绿 ✓（净态收敛绿） |
| 裸跑全量 | `npx vitest run` | **112 文件 / 1525 例全绿**（1477 unit + 48 integration 算术自洽）✓ |
| audit | `npm audit`（全量）+ `--omit=dev`（prod-only 双口径） | **双口径均 found 0 vulnerabilities** ✓（P-08：material-icon-theme 新引入面 advisory 双口径必查 = 0） |

**基线对照亲跑（git worktree 1396640 + 符号链 node_modules）**：基线 unit = **103 文件 / 1452 例** → 交付 104 文件 / 1477 例。**净增 25 例算术自洽亲证**：file-menu 31→46（+15）+ toolcard-height-anim-batchP2 新建 10 = 25 ✓（任务单宣称 +25 与实测吻合）。

---

## §2 核心面深验

### 2.1 #188 工具卡高度动画（#181 机制泛化）——成立

- **animateDetailsHeight 家族本体**（motion.ts:256，diff 亲读）：原 animateThinkingHeight 函数体泛化为参数化家族（`openTarget` 目标值 / `cls` 在途类名两参数注入）。**animateThinkingHeight 薄包装亲证**（:227）：调用 `animateDetailsHeight(content, direction, "var(--sd-thinking-max-height)", "sd-thinking-anim", done)`——参数字面与 #181 既有行为逐项零变化（thinking 形态 CSS token 目标 + 既有类名）。**animateToolcardHeight 薄包装亲证**（:306）：`` `${body.scrollHeight}px` `` + `sd-toolcard-anim`。
- **max-height 0↔scrollHeight 形态（弃 grid fr）合理性亲证**：研发定夺留痕（任务单 §1 表② + motion.ts 注释）——grid-template-rows 0fr↔1fr 插值兼容面不均且与 #181 已验证实现异构；max-height 形态全量复用 #158 编排面。#181 契约「双端值可计算」保持：open 端 = scrollHeight 实测（工具卡内容高可变、无 thinking 式 320px 封顶——对比亲读 `--sd-thinking-max-height: 320px` 与 `${body.scrollHeight}px` 分轨）、closed 端 = 0。**合理性独立评注：成立**——fr 插值在部分浏览器（非 Chromium webview 兼容面）确有已知不均记录，且与既有 #181 实现异构会引入第二套动画协议形态；max-height 全量复用已被 #181/#158 验证的编排链为低风险路径。
- **#158 编排协议全套同构亲读**（animateDetailsHeight 本体逐行）：门控关 = 瞬间到位直调 done（方案 3）✓；transitionend 校验 `event.target === content && propertyName === max-height`（冒泡误判防）✓；兑底定时器 `DETAILS_HEIGHT_ANIM_MS + MOTION_EXIT_FALLBACK_MS`（200+80ms——`DETAILS_HEIGHT_ANIM_MS = THINKING_HEIGHT_ANIM_MS = 200` 别名亲证）✓；pendingExits 登记（宿主开关切换在播直跳终态）✓；在途幂等（cls 在位 return）✓。
- **双消费面**：①单卡 ToolCardView（messages.ts:1178 summaryEl click）②组卡 buildToolGroupCard（:342 head click）——两处拦截协议同构（preventDefault → 先置 open（内容在位）→ 动画 → closed 路径 done 内置 open=false）亲读 ✓。**bodyAt() 时点查询设计亲证**：rebuildBody（messages.ts:1245）确实 `body.replaceWith(typed)`——构造期闭包引用会指向离体节点，点击时实时 querySelector = 防御正确（测试 M 系列变异面亦覆盖）。
- **userExpanded 粘滞/分组豁免/#185 记忆/ARIA 零变化亲证**：userExpanded 置位仍由原生 toggle 事件驱动（程序化 `details.open` 翻转仍派发 toggle——jsdom 行为 + 测试 ① 收回对称例断言链亲证）；#185 组卡记忆 = `toolGroupOpenByFirstMember` WeakMap 在 toggle 监听内 set（:324，零改动）；ARIA disclosure 保持（details/summary 结构未动，键盘 Enter/Space 激活 = summary click 派发被拦截覆盖——⑤ 拦截协议例断言 defaultPrevented）。
- **thinking-block-window 12 例回归**：定向亲跑 **12/12 全绿**（#181 既有行为零变化）✓；motion-batchM4 41 例全绿（门控面回归）✓。
- **热路径红线亲证**：animateToolcardHeight 全仓调用点仅 4 处（:347/:354/:1183/:1190）逐处核验均在 `addEventListener("click")` 监听内——流式 delta 路径零进入 ✓（#188 正文验收 3）。
- **200ms 双 token**：tokens.css（+ styles.css 生成物同步）`--sd-motion-details-height-duration: 200ms` + `--sd-motion-thinking-height-duration: 200ms` 双字面互锚 + JS `DETAILS_HEIGHT_ANIM_MS`/`THINKING_HEIGHT_ANIM_MS` 镜像——CSS 契约静态断言例亲跑绿 ✓。

### 2.2 #189 @ 文件树形化（ABC 三点人类确认）——成立

- **buildWorkspaceTree**（main.ts:1994，diff 亲读）：路径段展开目录链 + 叶文件；可见行序列 = expandedDirs 驱动；**默认全折叠仅根层**——expandedDirs 初始空 + 三个收口点清零（updateFileMenu 两处 null 收口 + Esc 分支 + shell 抑制分支——共 4 挂点 grep 亲数）✓。⑦-1 例（默认折叠 aria-expanded=false + 深层文件不出列 + 根层文件在位）亲跑绿。
- **树过滤四面**（⑦-4 例亲跑绿 + 源码亲读）：①匹配文件保留（fuzzyScoreFile 子序列评分同源——渐进过滤既有判据复用）②祖先链自动展开（autoExpanded 收集 + visibleDirs = expandedDirs ∪ autoExpanded 并集）③非匹配目录隐藏（dirHasMatch 递归判定——无匹配后代的目录行出列）④清空回树（filtering 归 false → visibleDirs 归 expandedDirs 手动位，自动展开位不滞留）。⑦-5 例证过滤态手动位登记持久。
- **键盘协议**：→/← 分支（main.ts:1653）→ toggleTreeDir 共源（与 mousedown 浏览路径同单源——正文「键盘协议同源状态机」）；↑/↓ = CommandMenuState 既有 moveUp/moveDown（commandMenu.ts diff **纯追加零删除行**亲证——setHighlighted 为 #134 moveFirst/moveLast 同族纯追加公开方法，全仓调用仅 1 处 = file-menu 树行重锚，cmd/model 三消费面既有行为零串扰）；Enter 选中既有（见 §7 发现 2 的字面偏差注记）。⑧-1/⑧-2/⑧-3 例亲跑绿（连击不跳首项 = setHighlighted 重锚 + 高亮位保持）。
- **打开组扁平保持**：buildGroupNodes openScored 既有评分降序 + 同分路径短者优先（既有渐进过滤序零变化）+ 打开组已见 path 去重（open ⊆ workspace 重叠去重语义保持）——⑦-3 例亲跑绿 ✓。
- **组头复用 #131**：工作区组头 `.model-group-label` 既有类（:2219）+ 树容器 `.sd-tree-group` role=group + aria-label ✓；树行 aria-expanded（目录行展开态）✓。
- **渐进渲染 #134 口径**：实现 = 弹层行集全量重建（file_list 上限 2000 既有口径，hostActions.ts:185 亲证），任务单 §5 移交 1 如实留痕豁免（弹层与 model-menu 常驻大列表 rAF 分批不同域 + 确定性优先）——非静默豁免，可接受（字面与正文偏差见 §7 发现 4）。

### 2.3 #190 Material 图标集打包（改道方案人类确认）——成立

- **生成器沙箱复现（核心核证）**：净态亲跑 `node test/tooling/gen-file-icons.mjs` → 产物 **sha256 逐字节一致**（e49ee8a0c36e… 重跑前后同值）+ **md5 = bcc6d104851955eaa8702a94fdafef97**；`git diff` 产物 = 0 行（重跑零漂移）——#128 先例「幂等 + 逐字节一致」口径亲证 ✓。
- **产物与源料全量一致性独立核证（本会话自写脚本）**：**102 枚 glyph 逐枚与 node_modules/material-icon-theme/icons/*.svg 逐字节比对（viewBox + path d 序列）= 0 不一致**；三表 **164 键（61 扩展名 + 58 特殊文件名 + 45 专用文件夹）键集/值面（→ ICON 常量名）与生成器映射表逐键一致 = 0 不一致**；默认三态（file/folder/folder-open）映射正确 ✓。官方表亲核：material-icons.json 键数 1393/2158/4694 + icons/*.svg 1261 枚（任务单宣称数字吻合）；映射值抽核（ts→typescript、package.json→nodejs、src→folder-src 等 6 项官方表命中 OK）。
- **fail-fast 校验亲读 + 亲验**：脚本注释声明 5 校验面（零 defs/gradient、≥1 path d 非空、fill 剥离、映射值↔图标文件存在、产物引用在位）；**V2 变异亲验**：映射值指向不存在图标名 → `throw Error` + exit 1（fail-fast 契约实测成立）✓。**fill 剥离亲证**：产物 grep fill = 2 处均为注释字面（数据面零 fill）；源料抽核 5 枚（python/go/folder-src/docker/file）均含 fill 属性（源料有剥离面真实存在）+ 零 defs/gradient ✓。
- **勿手改标记**：产物头部「【生成文件——勿手改】」+ 升级路径注记 ✓；**V1 变异亲验（产物字节漂移）**：篡改首枚 glyph d 序列一字节 → md5 漂移（32e350e1…）→ 重跑生成器 → md5 复原 bcc6d104…（生成器幂等契约 = 漂移自愈能力实证）。
- **resolveFileIcon 三态**（main.ts:1860 亲读）：特殊文件名（basename 小写归一精确命中）> 扩展名 > 默认 file；目录 = folderNames 表独立命中 + folder/folder-open 展开双态；未命中零杜撰（**M4 变异红证**优先级真实被测）。⑨-2 例证未知扩展名/目录名兜底。⑤ #190 正文验收 2 抽样（.ts/.js/.json/.md/.css + package.json/tsconfig/readme/dockerfile + src/test/docs/assets/scripts）逐项亲证在表。
- **material-icon-theme 5.41.0 devDep 授权链亲证**：Issue #190 正文（无 token 公共 GET 全文亲读）方案明示「devDependency 精确版本——仅构建期消费源料，非运行时依赖（#128 @lobehub 先例同构）」+ 人类确认改道打包——授权链成立 ✓。**package.json diff 亲证仅两处变更**：devDependencies +`"material-icon-theme": "5.41.0"`（devDeps 8→9 键）+ scripts +`gen:file-icons`——零其他依赖面触碰 ✓。package-lock 增量 = material-icon-theme（dev:true + MIT）+ chroma-js 3.3.1（dev:true 传递，**未入 bundle 亲证**）。
- **运行时零依赖亲证（bundle 面）**：media/main.js（build 产物）grep `material-icon-theme` = **0 命中**；bundle 内 node_modules 包引用解析 = 仅 highlight.js/dompurify/katex/marked 四运行时依赖——material-icon-theme 不在列 ✓；零 CDN/registry 引用 ✓；生成产物数据面（fileIcons.ts）入包（viewBox 数据在位亲证）。ui-versions ⑦ 无用依赖检测 + UNUSED_DEP_EXEMPTIONS 白名单（授权链注记）亲跑绿 ✓；**V5b 变异亲验**：PINNED_DEV_DEPENDENCIES map 版本篡改 → ① 例红（门禁断言真实生效）✓。
- **P-08 供应链亲证**：`npm view material-icon-theme version` = **5.41.0**（= registry latest，精确锁定口径；time.modified 2026-12-04）+ license = MIT + 包本体亲读（sideEffects:false；scripts 为构建期工具链不影响消费——生成器仅文件面读取 icons/ + dist/material-icons.json 两个只读面，grep pkgRoot 用点亲证 4 处）。
- **消费面渲染/数据分离**：fileIconNode（main.ts:1873）mono 契约（fill=currentColor + aria-hidden + 源视框三档 16/24/32 零归一 + 尺寸 13 = #128 同档）；⑨-1 例亲跑绿。

### 2.4 CSS/视觉面（重锚 7 文件 diff 亲读）

- 深度类族 `.sd-tree-depth-1..8`（8 层帽——步长 token `--sd-tree-indent-step: 12px` 单源嵌套，tokens.css 恰 1 定义）+ `.sd-file-icon` 图标容器 + `aria-expanded` ::after 三角指示（▸/▾）+ `.cmd-item.sd-tree-anim` 高度过渡——⑩-1 例亲跑绿（d=1..8 逐档字面锚）。
- **行数重锚亲证**：main.ts 2663→**2982**（+319）✓；styles.css 3874→**3938**（+64：tokens +11/composer +42/toolcardsTyped +11）✓；tokens **292**/composer **431**/toolcardsTyped **282**（wc -l 逐一亲测与 split-guard 锚一致）✓。**styles.css = 11 模块逐字节拼接等价**亲证（esbuild STYLE_MODULES 顺序 + node join 比对 true）。
- visual-spacing `--sd-space-sm` 42→50（+8 = 8 档树深度类 calc 嵌套消费）/ visual-typography `--sd-font-xs` 19→20（+1 = 展开指示 ::after）——重锚归因注记在测试内，语义非放宽 ✓。

---

## §3 变异自证亲做（研发 6 向全复现 + 自创 4 向）

| # | 变异（复现口径） | 定向跑结果（亲跑） | 研发宣称对照 |
|---|---|---|---|
| M1 | #188 单卡拦截退役：ToolCardView summary click preventDefault 删除 | **红×4**（门控关/门控开/收回对称 + ⑤ 拦截协议） | 红×4 ✓ 同值 |
| M2 | #188 open 时机倒置：closed 先置 open=false 再动画 | **红×1**（收回对称——动画期 open 保持断言） | 红×1 ✓ 同值 |
| M3 | #189 默认全折叠回退：file_list 载入时 expandedDirs 全量预填充 | **红×4**（⑦-1/⑦-2/⑦-6/⑧-3） | 红×6（复现 4——红例数随预填充集合构成而异，全折叠口径门禁在位亲证；计数差异如实记，不构成疑点：研发变异注入的集合形态与本核验注入不同，两口径均 ≥1 达标） |
| M4 | #190 匹配优先级倒置：扩展名表先于特殊文件名表 | **红×2**（⑨-1/⑨-3——package.json 走 .json 而非 nodejs） | 红×2 ✓ 同值 |
| M5 | #190 mono 契约破坏：fill 硬编码 #42a5f5 | **红×1**（⑨-1 fill=currentColor 断言） | 红×1 ✓ 同值 |
| M6 | #188 组卡拦截退役：buildToolGroupCard head click preventDefault 删除 | **红×2**（组卡门控关/开） | 红×2 ✓ 同值 |
| V1（自创） | **生成器契约面（必含项）**：产物 glyph d 序列字节漂移 | 产物 md5 漂移 → **重跑生成器 md5 复原 bcc6d104**（幂等自愈）+ ⑨-4 生成器/产物一致性静态锚在位 | ——（自创，产物字节漂移面） |
| V2（自创） | 生成器 fail-fast：映射值指向不存在图标 | **throw + exit 1**（fail-fast 契约实测） | ——（自创） |
| V3（自创） | #189 树过滤祖先链自动展开退役（autoExpanded 不收集） | **红×5**（②-1/②-2/②-4/⑦-4/⑨-3——树过滤四面 + 既有渐进过滤形态） | ——（自创） |
| V4/V4b（自创） | #188 在途幂等退役（V4 = motion.ts cls 层；V4b = 单卡消费面 heightAnimInFlight 层） | V4 单独 = **22 绿不红**（消费面拦截在先——motion 层幂等为第二防线）；**V4b = 红×1**（在途幂等例）——双层防线结构亲证 | ——（自创） |
| V5b（自创） | #190 PINNED_DEV_DEPENDENCIES 版本篡改（5.41.0→5.41.1） | **红×1**（ui-versions ① 锁定清单例——依赖门禁断言真实生效） | ——（自创） |

- **还原核证**：每轮 变异→定向跑→还原 后 `sha256sum -c` 逐文件比对基线指纹（/tmp/sdy-verify-mut/baseline.sha256，6 模块：main.ts/messages.ts/motion.ts/fileIcons.ts/gen-file-icons.mjs/commandMenu.ts）——**全程 + 终态 6/6 成功**；`git status --short` = 0 行（仓库复净）；git worktree（基线验证用）remove 后 `git worktree list` 干净。**合计 11 轮变异（研发 6 复现 + 自创 5），生成器契约面必含项（V1 产物字节漂移）在位。**

---

## §4 对抗回归定向亲跑

| 面 | 结果 |
|---|---|
| file-menu 全量 46 例（含 +15 新例）+ toolcard-height-anim 10 例 | **56/56 全绿** |
| thinking-block-window 12 例（#181 零回归）+ motion-batchM4 41 例（门控回归） | **53/53 全绿** |
| #97/#134 键盘与渐进渲染回归（model-menu-keyboard + commandMenu + model-menu-batchO2） | **40/40 全绿**（键盘协议同源状态机零串扰） |
| 重锚 7 文件 + pkg-structure/ui-versions（devDep 白名单门禁） | **全绿**（11 文件合跑 201/201） |
| 热路径红线（animateToolcardHeight 调用点全在 click 监听内） | 4 处调用点逐处核证 ✓ |

---

## §5 git 纪律与协议纪律复核

- `git diff 1396640..449d283 -- src/` = **0 行**（协议域零触碰——B 口径「数据面 file_list 已含完整路径协议零改动」亲证）✓。
- 887ec99 误入 `.pi/mcp-adapter.json`（10 行本地禁用态标记，亲读无敏感信息）→ 449d283 `git rm --cached` + `.gitignore .pi/`——**索引移除亲证**（449d283 下 `git ls-files | grep .pi` = 0）✓。核验面以 449d283 为准；ready-for-verify-r39 分支仍指 887ec99（索引含 .pi）——分发面留意（见 §7 发现注记）。
- 平台写操作：零（Issue #188/#189/#190 正文 = 无 token 公共 GET 亲读全文，三张方案口径与任务单转述一致性亲核：#188「参照思考的伸展收缩 + max-height/grid 方案域研发定夺留痕」、#189「B 双分组 + C 树过滤 + 键盘协议人类确认」、#190「devDep 构建期消费 + fail-fast + #128 同构」——转述忠实无杜撰）。

---

## §6 残留与移交声明复核（任务单 §5 对照）

- 移交 1（渐进渲染口径边界）/ 移交 2（树折叠动画不对称——展开向行级动画在位、折叠向出列直呈；DOM 全量重建形态下出列行已不在 DOM，FLIP 形态另立项）/ 移交 3（图标精编子集 164 键 vs 官方全集 8445 键，未收录走默认三态兜底）——三条移交与代码实态亲证吻合，非静默缺失。
- P-23 负载窗人类指示豁免留痕（任务单 §3）——本核验同口径执行（零压力 worker；净态全量绿为准）。

---

## §7 发现（4 条，均非阻塞——如实报告）

1. **集成 flake（环境敏感，非本批回归）**：verify:integration 8 文件并行窗在本核验会话中段连续 4 轮红 1 例（ui-golden-dom「外部修改横幅 → 刷新确认 toast」waitFor 5s 超时，Error 亲读：`waitFor 超时：刷新确认 toast` test:823）。**定性依据**：①本批 diff 零触碰 test/integration/ 与 src/（亲证）；②单文件隔离 3 连跑全绿；③负载回落后（sleep 30，load 3.01→0.41）连续 2 轮全绿；④任务单 §3 已留痕该 flake 为历史基线签名（TASK-088 同窗同签名——「预存负载敏感 golden 墙钟窗一例」）。净态判定 = 绿。**与研发宣称的出入如实记**：研发报「净态全量绿」，本核验净态并行窗出现瞬断红后收敛绿——属该已知 flake 面的偶发窗，非交付缺陷。
2. **Issue #189 正文「folder 行 Enter = 展开切换」字面 vs 实现形态偏差**：实现中 Enter 高亮 tree-dir → selectFileMenuItem → 插入 `@dir/` 续浏览态（既有 #76 目录语义零改动）→ updateFileMenu 列子项——子级可见的用户目标经「目录浏览态」达成，非树内 expandedDirs 展开切换（树内展开由 →/← 与 mousedown 承载）。语义等价但与正文字面不同构；任务单 §1 表④仅记「Enter 选中（既有）」未留痕此偏差。低风险（既有语义保持 + 测试 ④-4 断言既有行为）。建议后续批以一行任务单注记补留痕。
3. **署名口径微差（#190 正文验收 4）**：正文「署名清单更新落库（license/MIT/源 URL）」——repo 无集中署名清单文件，#128 先例处置 = 生成产物头部注释承载（providerIcons.ts 头部 LobeHub MIT 注释亲证同构），本批 fileIcons.ts 头部 `material-icon-theme@5.41.0（MIT License，Philipp Kief）` 同构在位 ✓。微差：包 LICENSE 版权方 = **Material Extensions**（Copyright (c) 2025），npm author = Material Extensions org——产物头部署名「Philipp Kief」为项目创始人个人口径（README 口径），与 LICENSE 版权主体不一致。MIT 合规无碍（源料仅 path d 几何数据入包 + 头部保留 MIT + 来源），建议后续批对齐 LICENSE 版权方字面。
4. **渐进渲染 #134 口径字面偏差（已留痕豁免）**：正文「渐进渲染同 #134 口径（大目录树分批到达）」vs 实现 = 弹层全量重建（行集 ≤ file_list 上限 2000，hostActions.ts:185 亲证）——任务单 §1 表②/§5 移交 1 如实留痕豁免理由（弹层与 model-menu 常驻大列表 rAF 分批不同域 + 全量重建确定性优先 + cmd-menu 同构既有口径）。非静默；若 file_list 上限扩容至万级需重评（移交在位）。

---

## §8 核验清单逐项结论

| 清单项 | 结论 |
|---|---|
| A 门禁亲复跑（净态） | typecheck 0 / build ✓ / unit 104-1477 ✓ / integration 8-48（净态收敛绿，flake 见 §7-1）/ 裸跑 112-1525 ✓ / audit 双口径 0 ✓ |
| B #188（#181 机制泛化） | 成立——家族本体/薄包装/max-height 定夺合理/协议全套/双消费面/语义零变化/12 例回归/热路径红线 |
| B #189（ABC 三点） | 成立——buildWorkspaceTree 默认全折叠/树过滤四面/键盘协议/打开组扁平/组头复用 #131/渐进渲染豁免留痕（§7-2/§7-4 注记） |
| B #190（改道打包） | 成立——沙箱复现 sha256/md5 逐字节一致/fail-fast 亲验/164 键 102 glyph 亲数/三态解析/102 枚源料逐字节 0 不一致/devDep 授权链/运行时零依赖 bundle 亲证 |
| 协议纪律（src/ 零触碰） | ✓（0 行） |
| git 纪律（.pi 误入修正） | ✓（449d283 索引移除 + .gitignore 亲证） |
| C 变异自证 | 研发 6 向全复现（M3 红例数 4 vs 6 计数差异如实记）+ 自创 5 向（含生成器契约面必含项 V1）+ V5b 门禁断言；11 轮全还原 sha256 核证 |
| D 对抗回归 | 56+53+40+201 例定向全绿；重锚 7 文件 diff 亲读 + 行数亲证 + 拼接等价亲证 |
| E P-08 | npm view 5.41.0（= latest）+ MIT + audit 双口径 0 + bundle 零依赖 |

**最终判定：PASS。** 交付面（#188/#189/#190）实现与 Issue 正文/人类确认口径一致，研发定夺项（max-height 形态/渐进渲染豁免/图标精编子集）均留痕且有依据；测试义务（+25 例 + 重锚 7 文件 + 变异红证）达标；工程纪律（src/ 零触碰、误入修正、生成器幂等、运行时零依赖）全亲证成立。4 条发现均非阻塞（2 条规格字面偏差已留痕或语义等价、1 条环境 flake 非本批面、1 条署名口径微差），建议后续批以注记形式收口。

— 核验 Agent，2026-12-29 14:57 CST 收口
