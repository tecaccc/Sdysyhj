# TASK-050 ｜ #76 @ 文件选择照搬重排（#file-menu 行内补全弹层 + 渐进过滤 + 分组 + 目录语义 + 拖拽投放）

> 来源：人类指令三连末项（2026-12-21 会话）——「①文件选择照搬 Pendant」；决策链锚 =
> TASK-046-buttons-erratum-filepicker.md §2/§3（Pendant 四通道取证 + #76 REST 201 建号，
> type:feature + agent:todo）+ TASK-002 分诊台账 16:0x 行（#77 先 / #76 大件排队）。
> Issue #76 正文 = 完整规格（@ 行内补全弹层 + 渐进过滤 + 分组 + 目录语义 + 拖拽，验收六条），
> 以其为权威；#77 已落地（fae0b07，TASK-049），改动面 disjoint（#77 = 按钮域；本单 = @ 补全
> /协议/拖拽域）零回退约束互不冲突。执行：研发 Agent（worker，fresh context，自主裁决授权
> ——人类指令三连第 3 项）。
> **编号取号（P-21 唯一序列义务，TASK-047/049 同款判例三连）**：立项前 `ls docs/tasks/`
> 亲证现存最大编号 = **TASK-049**（merge-send-stop，在册）→ 本单取 **TASK-050**（未占用、
> 零撞号亲证：`grep -rn TASK-050` = 0；TASK-050* 前缀零现存文件）。
> 写权限（纪律）：`webview/main.ts`、`webview/styles/styles.css`、`test/`、
> `src/panel/chatPanel.ts`、`src/panel/messages.ts`（恰两条新成员）、`src/panel/hostActions.ts`
> （QuickPick 退役 + file_list 供给）、本任务单；**禁改 bridge/render**（FileMenuState 纯逻辑
> 类曾拟新建 render/fileMenu.ts——纪律否决，全逻辑内联 main.ts + CommandMenuState 字面复用，
> 详见 §1 裁决注记）；**#77 合并钮零回退**（本单零触 #btn-send/底部行 DOM 序——diff 亲证）；
> 不 commit；禁平台操作；预算 90 分钟。

## 0. 权威规格（Issue #76 交付面 → 落地映射）

| 交付物 | 规格 | 落地 |
|---|---|---|
| ① @ 行内补全弹层 | 复用 cmd-menu 载体模式新建 #file-menu（CommandMenuState 键盘状态机**复用**）；@ 触发既有判别不变（shell 抑制不变）；渐进过滤（mentionWord 实时本地过滤，首帧全量一次拉取）；选中替换 @token + att-chip 联动零改动；光标锚定可降壳锚（注记） | main.ts（fileMenu = **new CommandMenuState() 第二实例**，pinned-query 契约 §1；#file-menu 手术创建 class=cmd-menu 载体 CSS 整域复用；触发块判别逐字保留） |
| ② 首帧分组 | 「打开」组（宿主 visibleTextEditors 增量推送）+「工作区」组（既有 findFiles 口径复用） | hostActions.fileList()（findFiles 排除集/上限 2000 字面原样迁移）→ chatPanel file_list_request 路由 → file_list 双组帧；onDidChangeVisibleTextEditors 增量重推（fileListPushed 守卫） |
| ③ 目录语义 | 尾 / 列目录子项（本地路径段过滤）；./ 根语义 | main.ts fileMenuItems（词含 / = 浏览态：dir = 末 / 前段、过滤词 = 末段；`./` 归一根前缀；子项 = 一层子目录（尾 / 续浏览）+ 直属文件，目录优先） |
| ④ 模糊评分 | 本地 subsequence + 文件名优先（不引 wasm） | main.ts fuzzyScoreFile（子序列 + basename 命中 +100/起始 +10 + 连续段 +2；空查询全量）——wasm 全仓零引用（②-5 断言） |
| ⑤ 协议改造（追加式） | file_list_request/file_list **恰两条新成员**；insert_file_ref 语义收编（删除或兼容一版，实现侧裁决留痕）；QuickPick showFilePicker 退役 | messages.ts（+WebviewToHost file_list_request、+HostToWebview file_list —— 恰两条新 union 成员；insert_file_ref 兼容收编 + file_ref source?: "drop" 两处**可选/必选字段扩展**，config/pinnedModels 成员扩字段先例同构）——裁决留痕 §1 |
| ⑥ 拖拽投放 | input-shell drop 目标（dragover 高亮 + drop 取路径 → att-chip 去重复用）；跨源 file_drop 消息 → 宿主解析（工作区内相对化/外 toast） | main.ts 拖拽三件（dragover 挂 .drag-over 壳类；drop 提取 File.path/uri-list/绝对路径文本 → insert_file_ref(path) 上报；无路径本地 toast 止损）→ chatPanel 路由 → hostActions.resolveDroppedPath（区内 file_ref(source:"drop") 回发 → **att-chip 去重复用**（addAttachChip 单源）；区外 toast） |
| ⑦ 新增单测 | file-menu 状态机/渐进过滤/分组/目录语义/拖拽五组（jsdom DataTransfer stub）；P-10 变异 | test/unit/file-menu.test.ts（31 例五组+协议锚）+ test/unit/host-file-list.test.ts（8 例宿主面）= 裸跑 668→**707**（净增 39） |
| ⑧ 任务单 + 门禁 | 编号唯一化；typecheck/668/48/裸跑 668(+新增)/audit 0；FR-FILE-02 既有验收保持 | 本单 + §6/§7/§8 全绿亲证 |

## 1. 实现侧裁决留痕（纪律授权面：insert_file_ref 删除或兼容一版）

1. **insert_file_ref 兼容收编（不删，保一版）**：原「@ 触发 → 请求宿主弹 QuickPick」语义随
   showFilePicker 退役（webview @ 触发改开本地 #file-menu，不再上报）；本成员**保留并收编为
   拖拽投放跨源路径上报通道**（新增必选字段 `path: string`）。裁决依据：规格明文「恰两条新
   成员」约束下，跨源拖拽的 webview→宿主载体**不立第三成员**（file_drop 命名语义由收编成员
   承载）；旧 webview 无 path 形态宿主运行时零动作（chatPanel 路由面 typeof 判别，②-3 例锚定），
   即「兼容一版」兑底。删除方案被否决：删除则跨源拖拽无载体，违交付物 ⑥。
2. **file_ref 成员扩可选字段 source?: "drop"**：拖拽回发面**仅入 att-chip**（「drop 取路径→
   att-chip 去重复用」字面口径——拖放无光标选择语义，免行内光标插入；重复拖入同文件 =
   addAttachChip 去重零增，⑤-5 例锚定）；@ 选择面（缺省无 source）chip + 光标插入既有行为
   零改动（⑤-6/webview-batch-c 既有判据双锚）。字段扩展先例 = config 成员 pinnedModels
   （messages.ts 注释明引）。
3. **FileMenuState 拟新建 webview/render/fileMenu.ts 被纪律否决**（写权限清单不含 render/
   新文件面）→ 全逻辑内联 main.ts + **CommandMenuState 字面复用**（new 第二实例；pinned-query
   契约：query 恒 `"/"` 令状态机内 filterCommands 空词全量直通，过滤/评分/排序由本层前置收敛，
   状态机只承担开合/高亮/环绕导航——键盘语义与 cmd-menu 天然同源零漂移）。
4. **渐进过滤高亮重置**：CommandMenuState.reevaluate 仅越界归位不重置位（cmd-menu 实装语义）；
   本层 syncFileMenuEntries 以「先空集复位再实集重估」（setCommands([]) → reevaluate 空 face
   必归 0）兑底「过滤变化后高亮重置首项」——commandMenu.test.ts ③ 同构口径的真实化。
5. **目录浏览态判据 = 词含 `/`**（非仅尾 /）：`src/ma` = src/ 下段过滤 ma；`src/` = 全量子项；
   `./` 根归一。若仅尾 / 判据，选中目录后续打字会跳回全局模糊（下钻 UX 断裂）——判据宽化
   为目录语义交付面的最小完整实现。
6. **首帧拉取口径**：file_list_request 每 webview 会话恰一次（fileListRequested 单次标志）；
   新鲜度由 visibleTextEditors 增量重推（打开组）+ findFiles 随帧重取（工作区组）承担。
   「首帧全量一次拉取」按会话级口径落地（vs 每次菜单重开重拉）——会话内文件集漂移低频，
   增量推送面已覆盖打开组实时性，重拉面留断点 §8-4。
7. **@ 触发 1000ms 防抖保留**（既有判别逐字不动）：原防重对象 = QuickPick 模态重复弹出；
   行内弹层下其守卫面收敛为「同窗重复 @ 字符零重复拉取请求」（fileListRequested 单次标志下
   实际为双保险，行为无回退）。

## 2. 协议改造（追加式）——交付物 ⑤

- **恰两条新 union 成员**（源码锚 ⑥-1）：`WebviewToHost | { kind: "file_list_request" }` +
  `HostToWebview | { kind: "file_list"; open: string[]; workspace: string[] }`。
- **两处成员字段扩展**（非新成员，先例 config/pinnedModels）：`insert_file_ref` 增必选
  `path`（收编裁决 §1-1）；`file_ref` 增可选 `source?: "drop"`（§1-2）。
- **QuickPick showFilePicker 退役**：HostActions 接口/实现/chatPanel 委托/路由四面删除
  （可执行源 grep 零命中，⑥-3/④-1 双锚）；findFiles 口径（`**/*` + node_modules/.git/out/dist
  排除 + 上限 2000 + 工作区内过滤）字面迁移 fileList()（①-2 源码锚）。
- 宿主路由新增：`case "file_list_request"` → guard(pushFileList)（fileListPushed 置位 =
  增量推送激活判据；在途标志防连发叠加）；`case "insert_file_ref"` → resolveDroppedPath
  （区内 file_ref(source:"drop") / 区外 toast / 旧形态零动作三分支）。
- FR-FILE-02 既有验收保持：@ 唯一入口（触发判别零改动）+ 选中路径插入光标处（token 整段
  替换终态同形）+ 输入区无添加文件按钮（DOM 零新增钮）+ FR-FILE-03 右键发送不受影响
  （sendToPi/input_prefill 零触碰）。「可过滤」由 QuickPick 自带过滤框升级为行内渐进过滤
  （规格升级面，验收语义等价增强）。

## 3. 宿主供给与拖拽解析（交付物 ②⑥ 宿主面）

- **file_list 双组供给**（hostActions.fileList）：打开组 = visibleTextEditors 工作区内文件
  （relativeWithin 判定 + 去重，顺序 = 宿主快照序）；工作区组 = findFiles 既有口径相对化。
- **增量重推**（chatPanel 构造注册 onDidChangeVisibleTextEditors）：fileListPushed 守卫
  （未请求过零推送——激活判据 ①-0 例）→ 事件驱动 file_list 全帧重推（单消息双组共源，
  避免部分帧语义/第三成员；工作区组随帧重取）。dispose 随面板生命周期回收。
- **拖拽宿主解析**（resolveDroppedPath）：基 = 工作区根（无工作区时 cwd——FR-FILE-01 同源
  基）；区内 → 根相对路径；区外/根本身 → null → chatPanel toast（「仅支持工作区内文件」）。
- **vscode 测试桩扩面**（test/helpers，追加式零既有面扰动）：vscode-stub.ts 增
  visibleTextEditors/onDidChangeVisibleTextEditors/findFiles 可注入缝（__setTestVisibleText
  Editors/__setTestFindFiles）；prod-vscode-stub.js 增同名静态面（prod 布局复现子进程
  ChatPanel 构造可加载性兑底）。

## 4. 边界不做（任务单注记，Issue #76 建号面同源）

- **行号提及**（@file:12-30）——独立立项；
- **MRU 最近使用记账**——二期（空查询序 = 评分序，无使用频次面）；
- **wasm fuzzy**——本地 subsequence 评分（②-5 源码锚 wasm 零引用）；
- **拖入无路径文件按 name+size+mtime 定位**（Pendant 取证面）——不做，本地 toast 止损；
- **光标锚定弹层**——降级壳锚（cmd-menu 同款贴壳顶部整行宽；真机光标锚定留真机走查批）。

## 5. 单测——交付物 ⑦（新增 39 = 裸跑 668→707）

**test/unit/file-menu.test.ts（31 例；挂载 = input-area/merge-send-stop 同链路：getHtml 真实
模板 → jsdom → 冻结入口直载）**，五组 + 协议锚：
- ① 状态机/触发 6 例：判别保留（行首/空白触发、邮箱中段不弹、shell 抑制、! 退出恢复）；
  首帧拉取恰一次（会话单次，续打/重开零重发）；↑/↓ 环绕 + Esc 不发送 + 可再触发；Enter
  选中（token 整段替换 + 光标归位 + chip 联动 + 重复选择去重）；无匹配/空数据隐藏。
- ② 渐进过滤 5 例：实时收敛（@c→@cp 逐字符）；subsequence 非连续命中（@fmts）；文件名
  优先（basename 命中列路径段命中前）；大小写不敏感；源码锚（wasm 零引用 + findFiles 口径
  字面迁移——read 原文读，glob 字面含块注释定界符形态 execSource 不可用注记）。
- ③ 分组 5 例：标签序（打开→工作区）；打开组置顶；跨组去重（open ⊆ workspace 只留首组）；
  打开组空零空分组；增量重推帧晚到收敛。
- ④ 目录语义 5 例：尾 / 子项（目录优先 + 尾 / 续浏览 + 段名展示面）；段过滤（@src/ma 恰
  src/ 下名含 ma；清空恢复全量）；./ 根语义（根级子项不越级）；选中目录续浏览不闭合
  （@./ → Enter → @src/ 菜单保持开）；目录态选文件（前缀保持 + 闭合空格 + chip）。
- ⑤ 拖拽 6 例：dragover 高亮 + drop/dragleave 撤销 + CSS 契约；Electron File.path 通道；
  file:// URI 归一；无路径 toast 止损零上报；file_ref(source:"drop") 仅 chip + 去重复用 +
  正文零扰动；@ 选择面（无 source）零回退（chip + 光标插入既有）。
- ⑥ 协议 4 例：恰两条新成员源码锚；chatPanel 路由源码锚；QuickPick 退役负锚 + 兼容收编锚；
  #file-menu 载体复用（class=cmd-menu + 投影计数 2 不变 + 壳锚注记）。

**test/unit/host-file-list.test.ts（8 例；真实 ChatPanel.handleWebviewMessage × 桩 vscode
注入缝，host-shell-batchC 同链路口径）**：
- ① 供给 3 例：请求前零推送（守卫）；双组帧（打开组去重/区外剔除 + 工作区组相对化）；
  findFiles 口径字面锚。
- ② 拖拽解析 3 例：区内 file_ref(source:"drop")；区外 toast 零 file_ref；旧无 path 零动作。
- ③ 增量重推 1 例：请求后随事件恰一帧（新鲜度）。
- ④ 退役 1 例：showFilePicker 可执行源四面零命中。

## 6. 门禁（全绿亲证）

| 门禁 | 命令 | 结果 |
|---|---|---|
| typecheck | `npx tsc --noEmit` | exit 0 |
| unit | `npx vitest run test/unit` | **49 文件 / 659 用例**全绿（620 基线 + 39 新增；算术自洽） |
| integration | `npx vitest run test/integration` | **8 文件 / 48 用例**全绿（零变化） |
| 裸跑 | `npx vitest run` | **57 文件 / 707 用例**全绿（668 基线 + 净 39；659+48=707 算术自洽） |
| audit | `npm audit` + `npm audit --omit=dev` | 双口径 found 0 vulnerabilities |
| FR-FILE-02 保持 | @ 唯一入口 + 插入光标处 + 无添加文件按钮 + FR-FILE-03 不受影响 | ①-1/①-5 + ⑤-6 + webview-batch-c 既有例全绿 |
| #77 零回退 | #btn-send/底部行/停止恒态 | merge-send-stop + input-area 既有例全绿（本单零触按钮域 diff 亲证） |
| 写域纪律 | git status | 7 改 + 2 新，全部在授权清单内（bridge/render 零触碰——render 拟新建已否决回收亲证） |
| CSS 计数门禁 | design-tokens/visual-* 既有算术 | 全绿（#file-menu 复用 .cmd-menu 载体——零新增弹层规则；本批唯一新增 = .drag-over 高亮 1 规则，margin/padding/radius/字号/投影计数面零扰动） |

## 7. P-10 变异自证（/tmp 备份→变异→跑→还原，零仓库污染，用后即清 rm 亲证）

| 变异 | 手法 | 结果 |
|---|---|---|
| M1「回宿主直达旧链」 | @ 触发 post 改旧形态无 path | **1 红**（①-1 拉取恰一次判据）→ 还原全绿 |
| M2「渐进过滤回宿主」 | 每帧 token 变化重发 file_list_request | **2 红**（①-1/①-2 拉取单次双锚）→ 还原全绿 |
| M3「分组倒置」 | pushGroup 打开/工作区顺序对调 | **3 红**（③-1/③-2/③-5 分组序三锚）→ 还原全绿 |
| M4「目录浏览分支剥离」 | fileMenuItems 目录分支恒走分组过滤 | **④ 组 4+ 红**（尾 / 段过滤/根语义/续浏览全捕获；与 M3 残留并跑归因分离——M3 单独跑仅 ③ 红，④ 红全由 M4 贡献）→ 还原全绿 |
| M5「拖拽解析守卫剥离」 | relativeWithin 去区外判定 | **2 红**（宿主 ①-1 区外剔除 + ②-2 区外 toast）→ 还原全绿 |
| M6「增量重推守卫剥离」 | fileListPushed 判定删除 | **2 红**（宿主 ①-0 未请求零推送 + ①-1 帧数）→ 还原全绿 |

六组变异均红捕获 → 还原后终态裸跑 707 全绿（判别力自证；正负锚在 触发拉取/分组序/目录
语义/拖拽守卫/增量守卫五域两文件分布）。

## 8. 断点与移交事项（总调度域；本批不扩权）

1. **ledger / #76 平台回写**：本批禁平台操作，Issue #76 状态翻转（agent:done）与 TASK-002
   分诊台账行登记留总调度平台批。
2. **真机走查**（jsdom 无布局/拖拽引擎，#D-10 口径注记先例）：a) 弹层壳锚观感（贴壳顶部
   整行宽 vs Pendant 光标锚——降级注记面，真机若判需光标锚定独立微批）；b) 真实 OS 拖入
   （Electron File.path 在 VS Code webview 沙箱的实际可得性——不可得则 uri-list/text 面
   兜底，均不可得走 toast 止损路径已锚）；c) 2000 文件工作区首帧渲染性能（cmd-menu 载体
   无条目上限——若首帧卡顿，上限裁剪 + 截断注记独立微批）；d) dragover 持续派发下的
   高亮稳定性。
3. **requirements/technical-design 溯源行**：FR-FILE-02 行仍述 QuickPick showFilePicker
   （docs/technical-design.md:317 实现位置列 / docs/requirements.md §FR 表行）——docs 溯源行
   不在本批写域，留总调度文档批随 #76 闭环更新（载体迁移语义已在 messages.ts/chatPanel
   注释与本单 §2 留痕）。
4. **首帧拉取口径再裁决面**：会话级单次拉取（§1-6）下，长会话新建/删除文件不刷新工作区组
   （打开组增量推送覆盖；重开菜单亦不重拉）——若真机走查判陈旧不可接受，改「每次菜单
   开启重拉」为三行变更（fileListRequested 移入 openFileMenu 生命周期），断点留痕。
5. **file_list 消息未做去重/差分**：增量重推为全帧重发（单消息双组口径），大工作区
   （2000 路径 ≈ 数十 KB）每次编辑器切换全帧推送——低频事件可接受，若性能走查不达标，
   差分/去重面独立微批。
6. **拖拽多文件**：drop 载荷取首个路径（files[0]/uri-list 首行）——多选拖入仅首个入列，
   多文件枚举面留真机走查裁决（Pendant 语义未取证多选）。

## 9. 自检声明

- 写权限范围确认：实际改动 = `webview/main.ts`（#file-menu 全逻辑内联 + 触发块迁移 + 拖拽
  三件 + file_list/file_ref 消息接入 + keydown 导航块）、`webview/styles/styles.css`
  （.drag-over 1 规则 + 载体复用注记）、`src/panel/messages.ts`（恰两条新成员 + 两处成员
  字段扩展 + 注释）、`src/panel/chatPanel.ts`（双 case 路由 + pushFileList + 增量监听 + 委托
  删除）、`src/panel/hostActions.ts`（showFilePicker 退役 + fileList/resolveDroppedPath/
  relativeWithin 供给）、`test/helpers/vscode-stub.ts` + `test/helpers/prod-vscode-stub.js`
  （测试缝追加式）、`test/unit/file-menu.test.ts` + `test/unit/host-file-list.test.ts`
  （新建 39 例）+ 本任务单——全部在授权清单内；bridge/render 零触碰（render/fileMenu.ts
  拟建已否决回收，git status 亲证）。
- #77 零回退亲证：webview/main.ts 本批零触 #btn-send/refreshSendEnabled/setRunState 域；
  merge-send-stop/input-area 既有例全绿。
- FR-FILE-02 既有验收保持亲证：触发判别块逐字保留（@ 前行首/空白 + 1000ms 防抖 + shell
  抑制）；选中插入终态 = @path+空格+chip 与既有 file_ref 行为同形；输入区零新增文件按钮。
- 协议纪律亲证：git diff messages.ts = 恰两个新 union 成员（file_list_request/file_list）
  + insert_file_ref path 字段 + file_ref source 字段（成员扩字段非新成员，先例注释在案）。
- P-10 变异 /tmp 备份用后即清（rm 亲证）；六组变异全红捕获后还原，终态裸跑 707 全绿。
- 无 git commit；无平台读写；typecheck exit 0 亲证。
