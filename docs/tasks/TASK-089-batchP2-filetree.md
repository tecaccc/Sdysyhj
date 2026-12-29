# TASK-089 ｜ 批 P2：@文件树+动画域三连（Issue #189/#190/#188，fresh context）

> 来源：批 P2 立项（`docs/tasks/TASK-002-issue-patrol.md` 台账「批 P2 立项」行——#189+#190
> @文件树双连 + #188 工具卡高度动画，P1 收官衔接；#190 devDep 授权链 = Issue 正文口径 +
> #128 先例同构）。三 Issue 正文为权威规格（无 token 公共 GET 复核全文在案——
> `api.github.com/repos/tecaccc/Sdysyhj/issues/189` / `/190` / `/188`，分诊行 2026-12-28
> 亲取；#189 ABC 三点人类确认 / #190 图标可行性调研改道打包方案 A 人类确认 / #188 人类
> 指令「参照思考的伸展收缩」方向明确）。执行：研发 Agent（fresh context，批 P2）。
> 门禁全绿亲跑：tsc ✅ / build ✅（styles.css 生成物重拼传播，split-guard ③ 新鲜度锁绿）/
> verify:unit **104 文件 1477 例**（基线 1452 + 本批净增 25；净态复跑 2 次全绿——503 瞬断
> 前后各一次）/ verify:integration **8 文件 48 例**（基线保持；净态复跑全绿）；**P-23 负载窗
> 按人类指示跳过[主机性能影响]——净态全量为准**（人类明示「已经影响到主机性能了，这一步
> 跳过去」；负载 worker 由总调度强制清理，§3 留既有 flake 基线对照注记）；P-10 变异六项
> 全红亲跑（备份→变异→定向跑→还原，sha256 前后核证 5 模块全 restored-OK；红计数 M1–M6
> = **16 红**例，见 §2 变异表）。

## §0 编号防撞 + 写域亲证

**编号防撞亲证（开工时点）**：全仓 `grep -rn "TASK-089"`（排除 node_modules/.git）=
**0 命中**亲证 + `ls docs/tasks/` 末号 = TASK-088——本单启用 TASK-089（派发令明示）。

**写域亲证（P-11）**：收工 `git status --short` 亲证 = **16 改 + 4 新建 = 20 文件**（.pi/
运行时会话状态目录非本批产物不计——运行时自生、与 .pi-loop.json 同族非我方写入）：webview/render/ 3 件（motion.ts #188 家族 + messages.ts 消费面①② +
commandMenu.ts setHighlighted 纯追加）+ webview/main.ts（#189 树形化域 + #190
fileIconNode）+ webview/main/fileIcons.ts（#190 生成产物，新建）+ webview/styles/ 4 件
（tokens/composer/toolcardsTyped 模块 + styles.css 生成物）+ test/tooling/gen-file-icons.mjs
（新建）+ test/unit/ 8 件（file-menu 重锚+新例 / toolcard-height-anim-batchP2 新建 /
ui-versions + pkg-structure devDep 白名单 / visual-spacing + visual-typography +
webview-split-guard 重锚）+ package.json + package-lock.json（material-icon-theme
devDep 精确版本，授权链 = Issue 正文 + #128 先例）+ docs/tasks/TASK-089-batchP2-
filetree.md（本单，新建）。**src/ 零触碰**（数据面 file_list 协议零改动——#189 B 口径「数据面
file_list 已含完整路径协议零改动」亲证）；**无 git
commit/tag/stash/branch 写操作**（只读 git status/diff 用于自检）；**无平台写操作**（零
Issue/PR/评论动作——Issue 正文仅无 token 公共 GET 复核）。

**预算与断点纪律在案**：批 P2 开工→主体交付（#188 家族 + #189 树形化 + #190 生成器 +
重锚 + 新例 + M1–M6 变异）在一窗内完成；收尾段经两窗瞬断恢复续跑：①503 CPU 过载瞬断
（总调度 resume 指令在案，用户指示「你再试试」）——续跑起点 = 工作树在途态亲证（16 改 + 3 新建）
+ sha256 复原态亲证（/tmp/sdy-mut/baseline.sha 5 模块全 成功），无半成品丢失；②P-23 负载
窗执行中被人类指示取消（主机性能影响）——负载 worker 由总调度强制清理（续跑后 pgrep
亲证零残留 worker，主机 load 回落），本单以净态全量绿为准收口，负载窗不补跑（§3 留痕）。
无 git 写操作；零平台写操作（Issue 正文仅无 token 公共 GET 复核）。

## §1 逐项修向与落点（Issue 正文权威 + 研发定夺留痕）

### #188 工具卡高度动画（#181 机制泛化——依赖序先行项）

| 方案点（正文） | 落点（文件:行） | 修向 + 研发定夺留痕 |
|---|---|---|
| ① #181 编排协议全套同构 | webview/render/motion.ts:256（animateDetailsHeight 家族本体） | **家族泛化形态**：原 animateThinkingHeight（:227）改薄包装——家族本体参数化（openTarget 目标值 / cls 在途类名）；#158 协议全套保持：门控关 = 直调 done（方案 3）、transitionend 校验 target/property=max-height（冒泡误判防）、兑底定时器（DETAILS_HEIGHT_ANIM_MS + MOTION_EXIT_FALLBACK_MS = 200+80ms）、pendingExits 登记（宿主开关切换在播直跳终态）、在途幂等（cls 在位零重入）。 |
| ② 高度载体泛化（grid 0fr↔1fr vs max-height→scrollHeight 方案域） | webview/render/motion.ts:306（animateToolcardHeight）；webview/render/messages.ts:1178（单卡消费）/ :342（组卡消费） | **研发定夺留痕：max-height 0 ↔ scrollHeight 实测**（弃 grid-template-rows 0fr↔1fr——fr 插值浏览器兼容面不均且与 #181 已验证实现异构；max-height 形态全量复用 #158 编排面）。「双端值可计算」契约：open 端 = `${body.scrollHeight}px`（工具卡内容高可变无 thinking 式 320px 封顶，展开即全量）、closed 端 = 0。**单卡 body 时点查询**（messages.ts bodyAt()）：rebuildBody 终态 typed 重建会 replaceWith——构造期闭包引用会指向离线节点（测试 M 系列暴露），点击时实时查询 = 当前 body 始终在位。 |
| ② 时长 token 双字面互锚 | webview/styles/tokens.css:195（--sd-motion-details-height-duration = 200ms）；webview/render/motion.ts:30（DETAILS_HEIGHT_ANIM_MS = THINKING_HEIGHT_ANIM_MS） | #181 同档沿用（200ms）；JS 镜像常量与 CSS token 双面互锚（#168 先例）；CSS 消费面 = toolcardsTyped.css:278+（.toolcard-body.sd-toolcard-anim + .toolcard-group-body.sd-toolcard-anim 双选择器）。 |
| ③ 消费面两处 | webview/render/messages.ts:1178（单卡 ToolCardView .toolcard-details 的 body）/ :342（组卡 buildToolGroupCard .toolcard-group 的 body） | #181 拦截协议同构：summary click → preventDefault（原生瞬时切换退役）→ 先置 open（内容在位）→ 高度插值 → 完成后置 open（closed 路径 done 内）。在途幂等（heightAnimInFlight / groupAnimInFlight 双标记——单卡组卡独立零串扰）。 |
| ④ 语义零变化 | 0 文件（结构性达成） | userExpanded 粘滞（toggle 事件随程序化 open 翻转派发——置位路径保持）/ 分组豁免（#53——组卡独立消费面不触单卡标记）/ #185 展开态记忆（WeakMap toggle 事件驱动保持）/ 键盘可达 ARIA（disclosure open 程序化切换 + summary click 拦截覆盖 Enter/Space 键盘激活路径）。既有 thinking-block-window 12 例全绿亲证（#181 零回归）。 |

### #190 Material 文件图标集打包（#128 全链同构）

| 方案点（正文） | 落点（文件:行） | 修向 + 研发定夺留痕 |
|---|---|---|
| ① 依赖引入授权面 | package.json:316（material-icon-theme "5.41.0" devDep 精确版本）+ package-lock.json | **授权链留痕**：Issue #190 正文方案 A（打包方案——可行性调研亲证 Material Icon Theme 装宿主 UI 侧、远程 server extension host 结构性不可见，「动态跟随用户主题」不可行 → 人类确认打包）+ #128 @lobehub/icons-static-svg 先例同构（「Issue 正文已授权则按其执行」面）。MIT License（Philipp Kief）；仅构建期消费源料非运行时（产物提交入库随 esbuild 打包，运行时零依赖零 CDN 零运行时拉取）。`npm install --save-dev --save-exact` 实操。 |
| ② 生成器 | test/tooling/gen-file-icons.mjs（新建，npm run gen:file-icons） | #128 gen-provider-icons 先例同构（仅维护触发不进 CI）。**匹配规则三表**（Material Icon Theme dist/material-icons.json 权威表精编子集）：FILE_EXTENSIONS ~60 键（扩展名）+ FILE_NAMES ~50 键（特殊文件名——fileNames 表语义优先于扩展名）+ FOLDER_NAMES ~45 键（专用文件夹——正文「默认 + 常见专用 src/test/docs/assets/scripts」口径收录扩展）。**mono 变体**：源料 path d + viewBox 提取（fill 属性剥离——品牌色退役，消费侧统一 fill=currentColor 随主题）；视框三档 16/24/32 按源渲染零归一。**校验面 fail-fast**：① 每枚零 defs/gradient；② ≥1 path 且 d 非空；③ 映射值与图标文件存在性双向核对（实测亲证 json5/kotlin/folder-css 等不良项已剔除——kotlin 渐变/folder-css defs-use 引用形态均 mono 契约破坏）。 |
| ③ 产物 | webview/main/fileIcons.ts（新建，生成文件勿手改标记） | 1033 行；导出面 = FILE_EXTENSION_ICONS / FILE_NAME_ICONS / FOLDER_NAME_ICONS 三表 + DEFAULT_FILE_ICON / DEFAULT_FOLDER_ICON / DEFAULT_FOLDER_OPEN_ICON 默认三态 + FileIcon/FileIconPath 接口。升级路径 = 改映射表/依赖后重跑（产物头部注记）；164 映射键 / 102 独立 glyph。 |
| ④ 消费面 | webview/main.ts:1873（fileIconNode 导出）+ :1860（resolveFileIcon 匹配链） | #189 树行行首图标消费（见下节）；**渲染逻辑与数据分离**（#128 providerIconView 先例——数据 = 生成产物，视图 = main.ts 手写面）。匹配链：特殊文件名（basename 归一小写精确命中）→ 扩展名 → 默认 file/folder/folder-open 三态；目录名表独立命中。尺寸 13（#128 provider 图标同档）。 |

### #189 @ 文件选择弹层树形化（B 双分组 + C 树过滤——人类确认口径）

| 方案点（正文） | 落点（文件:行） | 修向 + 研发定夺留痕 |
|---|---|---|
| ① 「打开」组保持扁平 | webview/main.ts:2077（buildGroupNodes——openScored 既有评分序保持） | B 口径①：打开组评分降序 + 同分路径短者优先（既有渐进过滤序零变化）；与树行分轨（树序 = 目录优先 + 字典序，Explorer 同序）。 |
| ② 「工作区」组建树 | webview/main.ts:1994（buildWorkspaceTree——相对路径集 → 目录树本地单源） | B 口径②：workspace 文件集按路径段展开为目录链 + 叶文件树；可见行序列 = expandedDirs（:1835 展开目录集）驱动——**默认全折叠仅根层**（expandedDirs 空 = 正文口径；菜单关闭/mentionWord 归 null 即清零——重开根层态，:2190/:2199 两收口点 + Esc :1663）。**展开/折叠 #188 家族消费**（前置依赖落地）：toggleTreeDir（:2174）→ sync 重算 → 树行容器子级展开动画（animateTreeExpand :2291——行级 max-height 0 → scrollHeight 过渡 + sd-tree-anim 挂类 + transitionend 摘除 + 兜底定时器）。**渐进渲染同 #134 口径**：@file-menu 弹层行集 = file_list 全量集（上限 2000 既有口径），行级 DOM 全量重建（弹层菜单形态与 model-menu 渐进分批形态不同域——#134 rAF 分批面为常驻大列表面；本弹层行集 ≤ 上限且全量重建确定性优先，cmd-menu 全量重建同构既有口径，任务单留痕豁免）。 |
| ③ 树过滤（C 口径） | webview/main.ts:1994 内（filtering/matchedFiles/autoExpanded/dirHasMatch 四面） | C 口径四点：① 匹配文件保留（fuzzyScoreFile 子序列评分同源——渐进过滤既有判据）；② 祖先链自动展开（匹配文件目录祖先强制可见，visibleDirs = expandedDirs ∪ autoExpanded 并集）；③ 非匹配目录隐藏（dirHasMatch 递归判定——无匹配后代的目录行出列）；④ 清空回树（query 归空 → visibleDirs 归 expandedDirs 手动位——自动展开位不滞留，treeFiltering :1837）。 |
| ④ 键盘协议 | webview/main.ts:1653（→/← 分支）+ webview/render/commandMenu.ts:78（setHighlighted 纯追加） | ↑/↓ 可见行序（CommandMenuState 既有——树展开/折叠即行序重算，状态机零感知）；**→ 展开高亮目录行 / ← 折叠**（toggleTreeDir 共源——与 mousedown 浏览路径同单源）；Enter 选中（既有）；**高亮位保持**（#134 键盘协议与树协议接缝——重算后行序变化，setHighlighted 重锚操作行：键盘连击不跳首项；#134 moveFirst/moveLast 同族纯追加公开方法，cmd/file/model 三消费面既有行为零变化）。 |
| ⑤ 选中语义既有 @file chip 通道零改动 | webview/main.ts:2405+（selectFileMenuItem——tree-file 与 group 文件项同语义） | 树行文件选中 = 行内引用 + 闭合空格 + 零 chip（#93 U-02 单载体口径保持）；目录行（tree-dir）= 尾 / 续浏览不闭合（与既有 dir 浏览态同构）。 |
| ⑥ 分组组头复用 #131 先例 | webview/main.ts:2227（工作区组头 .model-group-label 复用）+ :2231（.sd-tree-group role=group 容器） | 组头 = .model-group-label 既有类同源（#131 先例）；树容器 = role=group + aria-label=工作区文件树（AT 分节语义）；树行 aria-expanded（目录行展开态语义——键盘可达）。 |

**树行视觉面**（composer.css:268+ 批 P2 节）：深度类族 .sd-tree-depth-1..8（8 层帽——
12px 步进 token --sd-tree-indent-step 嵌套，tokens.css:189 单源）+ .sd-file-icon 图标容器
（inline-flex）+ aria-expanded ::after 三角指示（▸ 折叠 / ▾ 展开）+ .cmd-item.sd-tree-anim
高度过渡。

## §2 测试义务（P-10 变异 ≥1/项 + 新增例数）

**新增例数 25**（两文件）：
- `test/unit/file-menu.test.ts` **+15** 例（⑦ 树形化 6 例：默认全折叠/展开折叠双向/打开组
  扁平保持/树过滤四面/手动位持久/选中语义零改动；⑧ 键盘树协议 3 例：→/← 连击+高亮位
  保持/非目录行零动作/Esc 回归全折叠；⑨ Material 图标消费 5 例：mono 契约/默认兜底/
  匹配优先级/生成器产物一致性/运行时零依赖；⑩ CSS 契约 1 例：深度类族+图标容器+展开
  指示+动画过渡+token 定义）——既有 ①~⑥ 组 31 例重锚 2 处（②-1/②-3 渐进过滤形态——
  归因注记逐条在测试内：B 口径树形化驱动的合法重锚）
- `test/unit/toolcard-height-anim-batchP2.test.ts` **+10** 例（① 单卡 4 例：门控关/开/收回
  对称/在途幂等；② 组卡 3 例：门控关/开+收回/#185 记忆语义/在途幂等独立；③ #181 家族
  泛化零回归 1 例；④ CSS 契约 1 例；⑤ 拦截协议 1 例）

**既有测试重锚 7 文件**（断言语义重锚非放宽——归因注记逐条在测试内）：file-menu.test.ts
（②-1/②-3 树过滤形态）/ ui-versions.test.ts + pkg-structure.test.ts（devDep 白名单
material-icon-theme 精确版本 + 无 import 消费豁免——授权链注记）/ visual-spacing.test.ts
（--sd-space-sm 42→50：树行深度类族 8 档 token 嵌套消费）/ visual-typography.test.ts
（--sd-font-xs 19→20：展开指示 ::after 字号）/ webview-split-guard.test.ts（MAIN_TS 2663→
2982 / 总和 5449→5768 / tokens 281→292 / composer 389→431 / toolcardsTyped 271→282 /
styles 总 3874→3938——批 P2 合法演化归因）。

**P-10 变异六项全红亲证**（/tmp/sdy-mut/ 备份→变异→定向跑→还原，sha256 前后核证
baseline.sha 5 模块全 restored-OK；变异红例数如下——每 Issue ≥1 达标：#188×3/#189×2/#190×1）：

| # | 变异（回退面） | 定向跑结果（红例数） |
|---|---|---|
| M1 | #188 单卡拦截退役：ToolCardView summary click preventDefault 删除（原生瞬时切换回归） | **红×4**（门控关/开/收回对称 + 拦截协议例） |
| M2 | #188 open 时机倒置：closed 路径先置 open=false 再动画（内容动画期出列） | **红×1**（收回对称例——动画期 open 保持断言） |
| M3 | #189 默认全折叠回退：file_list 载入时 expandedDirs 全量预填充 | **红×6**（⑦-1/⑦-2/⑦-4/⑦-5/⑦-6/⑧-3——全折叠口径门禁） |
| M4 | #190 匹配优先级倒置：扩展名表先于特殊文件名表 | **红×2**（⑨-1/⑨-3——package.json 走 .json 扩展名而非 nodejs） |
| M5 | #190 mono 契约破坏：fileIconNode fill 硬编码品牌色 #42a5f5 | **红×1**（⑨-1 fill=currentColor 断言） |
| M6 | #188 组卡拦截退役：buildToolGroupCard head click preventDefault 删除 | **红×2**（组卡门控关/开例） |

**变异合计 16 红例**；还原后全量 104 文件/1477 例全绿亲证。

## §3 P-23 负载稳定性（按人类指示跳过——净态全量为准）

**P-23 负载窗按人类指示跳过[主机性能影响]**：人类明示「已经影响到主机性能了，这一步
跳过去」（总调度 steer 在案）；负载压力 worker（16×yes）与在途负载轮由总调度强制清理，
本会话续跑后 pgrep 亲证零残留 worker（主机 load 回落 13→1 区间）。**判定基准 = 净态
全量绿**：unit 104 文件/1477 例复跑 2 次全绿 + integration 8 文件/48 例全绿（本单头部
「门禁全绿亲跑」节）。

**既有 flake 基线对照留痕（不补跑负载窗，历史基线定性已足够）**：
- **ui-versions ⑦ 无用依赖检测**（R-50 签名）：多文件×多正则扫描满载窗偶发超时闪红——
  该测试头部自带「R-50 负载假红处置 = 显式 testTimeout 20s + 阈值非门禁语义注记」；
  历史多批（TASK-040 P-23 条款制定实证/TASK-088 同窗）已定性负载敏感非代码回归。
- **ui-golden-dom 外部修改横幅例**（预存 golden 墙钟窗签名）：TASK-088 留痕「仅预存负载
  敏感 golden 墙钟窗一例在全量并行窗偶发红——基线对照 + 隔离复跑 + 留痕」；本批前
  TASK-085/086/087 同签名同源。
- **本批新增面零负载敏感自证（静态口径）**：树行渲染/图标查表/高度动画均为确定性同步
  路径（无新增定时器/扫描型断言）；新增例断言全部确定性（fakeTimers/stub 驱动）。

**结论**：P-23 负载验证面按人类指示豁免留痕；净态全量绿 + 既有 flake 基线对照构成本
批稳定性判据（处置口径与 P-23 条款① 人类裁定量级一致——净态绿 + 负载红 = 负载
敏感非回归，本批直接取消负载窗）。

## §4 交付物清单

| 产物 | 文件 | 形态 |
|---|---|---|
| #188 家族底座 | webview/render/motion.ts:26/:30/:227/:256/:306 | THINKING_HEIGHT_ANIM_MS 注记升格 / DETAILS_HEIGHT_ANIM_MS / animateThinkingHeight 薄包装 / animateDetailsHeight 家族本体 / animateToolcardHeight 工具卡形态 |
| #188 消费面 | webview/render/messages.ts:342（组卡）/ :1178（单卡 + bodyAt 时点查询） | 拦截协议 + 双消费面 + 在途幂等双标记 |
| #189 树形化域 | webview/main.ts:1835/:1837/:1839（状态面）/ :1994（buildWorkspaceTree）/ :2077（buildGroupNodes）/ :2174（toggleTreeDir）/ :2291（animateTreeExpand）/ :1653（键盘 →/←）/ :2190/:2199/:1663（展开位收口三挂点） | 树状态 + 构建单源 + 展开/折叠单源 + 高度动画 + 键盘协议 + 收口 |
| #190 生成器 | test/tooling/gen-file-icons.mjs（新建 371 行）+ package.json scripts gen:file-icons | 三映射表 + mono 提取 + fail-fast 校验 |
| #190 产物 | webview/main/fileIcons.ts（新建 1033 行，生成文件勿手改） | 三表 + 默认三态 + 接口 |
| #190 消费面 | webview/main.ts:1860/:1873（resolveFileIcon/fileIconNode） | 匹配链 + 节点单源 |
| devDep 授权链 | package.json:316 + package-lock.json | material-icon-theme "5.41.0"（MIT） |
| CSS 面 | webview/styles/tokens.css:189/:195 + composer.css:268+ + toolcardsTyped.css:278+ | indent-step/duration token + 树行视觉族 + 工具卡动画过渡 |
| 测试 | test/unit/file-menu.test.ts（+15/重锚 2）+ test/unit/toolcard-height-anim-batchP2.test.ts（新建 10）+ 重锚 7 文件 | 新例 25 + 重锚归因注记 |
| 门禁白名单 | test/unit/ui-versions.test.ts + test/unit/pkg-structure.test.ts | PINNED_DEV_DEPENDENCIES + 无 import 豁免（material-icon-theme 授权链注记） |

## §5 残留与移交声明

- **零阻塞残留**。三项全量交付（门禁净态全绿 + 变异全红 16 例 + P-23 人类指示豁免留痕）。
- **豁免留痕（P-23）**：负载窗按人类指示跳过[主机性能影响]（§3）——净态全量为准；
- **移交 1（渐进渲染 #134 口径边界）**：@file-menu 弹层行集维持全量重建（cmd-menu 同构
  既有口径）——#134 rAF 分批面为常驻大列表域（model-menu），弹层行集 ≤ file_list 上限
  2000 且开合重建确定性优先；若后续 file_list 上限扩容至万级需重评（本批留痕豁免理由）。
- **移交 2（树折叠动画对称性）**：展开方向行级 max-height 过渡在位；折叠方向 = 子行出列
  新树直呈（DOM 全量重建形态下出列行已不在 DOM——出列动画需 FLIP 形态另立项，观感
  已由收合即时性兜底；#181 collapse 对称面在单卡/组卡消费面完整在位，树行折叠为形态
  边界）。
- **移交 3（Material 图标集覆盖面）**：三表为精编子集（~60 扩展名 + ~50 特殊文件名 + ~45
  专用文件夹 = 164 键/102 glyph）；Material 官方表全集 1393+2158+4694 键——全集入库会
  使 fileIcons.ts 膨胀至数十万行（bundle 面不可承受），未收录面走默认三态兜底（零杜撰）；
  扩容 = 改生成器映射表重跑（升级路径在位）。
- **注（授权链）**：material-icon-theme@5.41.0 npm 亲证 MIT + tarball 源料结构（icons/*.svg
  1261 枚 + dist/material-icons.json 匹配表）——依赖引入授权 = Issue #190 正文打包方案 A
  + #128 @lobehub 先例同构（仅构建期消费源料非运行时依赖，产物提交入库）。
