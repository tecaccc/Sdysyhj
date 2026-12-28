# TASK-086 ｜ 批 O2：模型菜单+弹层域三连（Issue #179/#183/#182，fresh context）

> 来源：批 O2 立项（批 O1 收官后顺延，2026-12-29 总调度派发）。三 Issue 正文为权威规格——以
> 无 token 公共 GET 复核全文在案（`https://api.github.com/repos/tecaccc/Sdysyhj/issues/179` /
> `/183` / `/182`，2026-12-29 亲取；#179 设计四点经人类逐点确认，正文「方案」节为契约）。
> 执行：研发 Agent（fresh context，批 O2）；门禁全绿亲跑（tsc / build / verify:unit 98 文件
> **1396** 例 / verify:integration 8 文件 **48** 例——基线 1373/48，净增 23 例全在本批
> 新建两测试文件）；P-10 变异自证九项全亲跑（备份→变异→定向跑→还原，M2 首跑不红暴露守卫
> 断言面被终态摘除先行化解 → 测试注入位重设后复跑红，演练-修正-复证闭环在案）。

## §0 编号防撞 + 写域亲证（含授权扩容面）

**编号防撞亲证（开工时点）**：全仓 `grep -rn "TASK-086"`（md/ts/js/json 全覆盖）= **0 命中**
（grep exit 1 亲证）+ `ls docs/tasks/` 末号 = TASK-085——本单启用 TASK-086。

**写域亲证（P-11）**：开工 `git status --short` 干净（HEAD 1a5d21c 批 O2 立项态）；收工
`git diff --name-only` 21 项全部落批 O2 写域（18 改 + 3 新建，清单见 §4）。**无 git
commit/tag/stash/branch 写操作**；**无平台写操作**（零 Issue/PR/发版动作）。

**授权扩容面兑现核验（本批两处）**：
1. `src/panel/chatPanel.ts`（派发指令明示「#183② html lang 注入——授权扩容面，改动面严格
   限定 getHtml lang 注入行」）：git diff 亲证 = 仅 +4 行注释/1 行 htmlLang 派生 + `<html
   lang="${htmlLang}">` 模板行替换，**模板其余零触碰**（role=listbox 三容器未改模板——见 §1
   #183③ 研发定夺）。`vscode.env.language` 新消费点与 config.locale 载荷同源
   （chatPanel.ts:1048 既有推送点）。
2. `webview/main/usageMeter.ts`：#182 波及面第四弹层（Issue 正文列 usageMeter.ts:271 重开点），
   但本批写域清单不含该文件——**研发定夺**：重开路径守卫单源落 `motionEnter`（webview/
   render/motion.ts，四弹层 show* 入口共乘单点），域外文件经此单源同覆盖、零越界写入
   （定夺理由留痕本节；出场终态摘除同文件 pending.finish 同点，双修向全在授权域内）。

**i18n.ts 写点说明**：派发清单 i18n.ts 括注「（新增键）」为本批主用途；#183② 正文修向明示
「setLocale 热切同步 document.documentElement.lang」——该同步行（i18n.ts:191）落点 =
setLocale 函数体（locale 单源 setter，main.ts:2368 config 载荷消费点唯一调用方），最小正确
落点即此文件，未旁落 main.ts 消费点另起第二写点。

## §1 逐项修向与落点（Issue 正文权威 + 研发定夺留痕）

### #179 模型菜单行聚焦模型名（人类确认四点——纯展示面手术）

| 设计点 | 落点（文件:行） | 说明 |
|---|---|---|
| ① 行主名 = 纯 model.id 三形态统一 | webview/main/modelMenu.ts:669-689（buildModelItem name 段） | 行/置顶段/分组段同源单点——三形态自然统一 |
| ② desc 次行整行退役 + reasoning 迁 ④ chip | modelMenu.ts:726-733（chip ④ 仅 `reasoning === true` 渲染，d() 单源） | DOM 段退役（`model-item-desc` 零构建）+ CSS 规则退役（composerInteractions.css 源模块——styles.css 为生成物，重跑 build 传播） |
| ③ 底部钮 id 段 | webview/main.ts:972-977（modelIdFromRef，providerFromModelRef 反向语义：/ 或 : 分隔位后段；无分隔符整串）+ :991 钮名 + :992 title 改挂完整 ref | title 未设置态回落模板动作提示（零新硬编码）；aria-label 既有全串零改动（「title/aria 保 ref 全串」） |
| ④ 可达性语义保全 | modelMenu.ts:645（行 aria-label = 完整 ref——name-from-content 退位后 AT 读全名）；cw/price chip 补 aria-label（:686/:694，chip 语义随行 aria-label 覆盖面自立） | 视觉聚焦与读屏全量不冲突 |
| ⑤ data-model-ref 零改动 | modelMenu.ts:641（键值/消费面全量未动——键盘导航/勾选/pin/选中派发/#97 高亮回归由既有 m1/keyboard/guard 套件 + 新增 ④ 例承载） | 纯展示面手术亲证 |
| ⑥ title 悬停兜底 | modelMenu.ts:666（name.title = 完整 label——#95 口径延续） | 截断时悬停显完整 provider/id |
| ⑦ 搜索域保持 + 分片落位 | modelMenu.ts:264-275（clipModelRangesToId：label 命中区间 clip 至 id 段；provider 段命中区间整落 id 外 → 摘除——行零分片但保持可见） | 过滤域 provider/id/name 零改动（matchModels 未触碰） |
| ⑧ 警示行全 ref | modelMenu.ts:526（保持全 ref + d() 收编） | 无组头上下文警告语义保全 |

### #183 U-12 P3 族四连

**① 模型菜单 4 处硬编码 zh 收编 d()（+ :647 语义错位修）**——新增 i18n 键 **8** 个
（zh/en 双包同序）：`model.menu.listLabel`/`unavailable`/`contextChip`/`priceChip`/
`pinAction`/`unpinAction`/`pin`/`reasoningChip`（webview/i18n.ts:50-59 键表 + 双包）。
落点：警示行 :526（unavailable）；cw chip title/aria :686（contextChip {n}）；价格 chip
:694（priceChip {in}/{out}）；pin aria-label :745（pinAction/unpinAction {ref} 全 ref 语义
保全）；:647 title 语义修 :750（unpin/pin——未置顶态旧键 en "Pinned" 动词错位退役）。

**② html lang 恒定修**：chatPanel.ts:1095+1100（getHtml 按 `vscode.env.language` 注入——
en* → en / 其余 → zh-CN，与 webview setLocale 归一同口径）；i18n.ts:188-191（setLocale
热切同步 `document.documentElement.lang`）。测试基建配套：vscode-stub.ts / prod-vscode-stub.js
各补 `env.language`（缺省 zh-CN——defects-regression vsix 布局复现路径同步修复，亲跑红→绿）。

**③ 三 role=listbox 容器契约修（研发定夺留痕）**：定夺 = 统一取「容器改 presentation +
内层重建 listbox」形态（Issue 修向二选一之①；「子元素移出容器」对 model-menu 搜索框/
sessions 组头不可行——视觉序必须留在弹层内）：
- **model-menu**：容器 presentation 化（modelMenu.ts:26-27 装载期 DOM 手术——模板
  chatPanel 写域外且扩容面限定 lang 行，故手术在域内模块装载点）；aria-label 同步摘除
  （presentation + 全局 aria 属性按冲突解算回退语义面）；渲染期重建内层 `.model-menu-list`
  （modelMenu.ts:477-484，role=listbox + d(listLabel)）；组头随组入 `role=group` 分节
  （buildModelGroupSection :497-512，aria-labelledby 挂接——optgroup 形态；警示行/行全入
  节）；搜索框/运行提示行/加载注记留容器层（presentation 下无 listbox 契约）。
- **sessions-menu**：sessionsMenu.ts:23-24 容器手术 + renderSessionRows 内层重建
  （`.sessions-menu-list`，label「历史会话」随迁——sessions 域文案未收编 i18n，#162 分期
  清单 docs/tasks/TASK-078 留痕面保持硬编码 zh）；「运行中」组入 role=group 分节（活动会话
  在列表外快照空窗边缘 = 标签照示行平铺，既有视觉序保真）；空态注记留容器层；新建入口 =
  listbox 末位 option（殿后位不变）。
- **send-mode-menu**：main.ts:105-106 容器手术 + renderSendModeMenu 内层重建（label「插话
  模式」随迁）；行内 desc 子段定夺 = **语义并入 option aria-label（AT 单读全义）+ desc 转
  aria-hidden 装饰面**——option 名不再混入说明文本（main.ts:1525-1532）。
- CSS 配套：`display:contents` wrapper 族（composerInteractions.css 源模块——子元素仍参与
  容器既有 flex/滚动布局，视觉结构零变化；display:contents 保留 a11y 树语义）。

**④ pin 纯键盘路径（研发定夺留痕）**：定夺 = **Shift+P** 组合键（modelMenu.ts:409-421——
P = pin 首字母、Shift 修饰与普通文本输入分路防误触；preventDefault 止「P」字符落入搜索框
过滤域；Ctrl/Meta/Alt 修饰零触发）。togglePinModel 单源复用——乐观重排/串行队列/运行态
守卫（#80 可看不可选）与指针路径同判；焦点保持（togglePinModel 内 refocusModelMenuSearch
既有口径）。

### #182 [BUG] 弹层重开 AT 不可见（motionExit aria-hidden 永驻——批 M4 出场编排回归）

- **出场编排终态摘除**：motion.ts pending.finish 单点（transitionend/80ms 兜底双校验同点
  ——`el.removeAttribute("aria-hidden")` 摘除后 done()；出场过渡期 aria-hidden 在位语义
  保持 #158 零回退）。
- **重开路径守卫**：motionEnter 入口单源（motion.ts:121-125——aria-hidden 残留先摘除再
  入场；四弹层 show* 共乘；usageMeter 域外经此覆盖，见 §0）。
- **回归测试**：`test/helpers/webview-motion.ts` **本批新建 matchMedia mock 基建**
  （WHATWG CSSOM View §4.2 契约锚注记在文件头——matches 单值正向查询、change 零派发面与
  消费面一致）；test/unit/popup-reopen-aria-batchO2.test.ts 覆盖四弹层 关→开→关→开 循环
  aria-hidden 恒 null + transitionend 主路径同点 + 守卫独立注入位 + 门控关路径零变化。

## §2 测试与变异自证（P-10）

**新增例数 23**（两文件）：model-menu-batchO2.test.ts 15 例（#179 六点 + #183① en/zh 双包 +
③ 三容器合规 + ④ Shift+P 双态/守卫 + 源码锚）；popup-reopen-aria-batchO2.test.ts 8 例（#182
循环/双路径/守卫/四弹层/门控关 + #183② lang 首帧注入/热切同步/源码锚）。

**既有测试重锚 9 文件**（Issue 授权语义变更面，注记逐处留痕）：model-rich-row（desc 退役
+ reasoning chip + CSS 契约）、model-menu-m1（分片 clip 重锚）、model-switch-optimistic
（钮名 id 段 ×9 断言）、provider-brand-icons、webview-batch-b（×4 + 级联复位面）、
webview-batchA（④-2 对照锚重锚为退役完备性锚 + ④-4 title 兜底）、session-header-dropdown
（容器契约 + 殿后位重锚）、input-area（send-mode 容器降级）、webview-split-guard（**批 O2
行数 pin 重锚**：main.ts 2630→2663 / sessionsMenu 292→326 / modelMenu 807→903 / 总和
5224→5387 / composerInteractions 534→535 / styles.css 3756→3757，归因注记逐条在测试内）。

**P-10 变异九项全红亲证**（/tmp 备份→变异→定向跑→还原，零仓库污染亲证）：

| # | 变异（回退面） | 定向跑结果 |
|---|---|---|
| M1 | #182 出场终态摘除行删 | **4 红**/8（循环+双路径+守卫+四弹层面红） |
| M2 | #182 motionEnter 守卫删 | 首跑 0 红——守卫断言面被 ① 终态摘除先行化解（P-10 自查发现「不可红」断言缺陷）→ 测试 ③ 注入位重设至关态（出场终态之后）→ 复跑 **2 红**/8 + 还原复绿 |
| M3 | #179 行主名回退全 label | **1 红**/15 |
| M4 | #183① 警示行回退硬编码 zh | **1 红**/15（en 包断言） |
| M5 | #183② getHtml lang 回退恒定 | **2 红**/8 |
| M6 | #183③ model-menu 容器手术删 | **1 红**/15 |
| M7 | #183④ Shift+P 分支短路 | **1 红**/15 |
| M8 | #179 name.title 回退纯 id | **1 红**/15 |
| M9 | #179 底部钮回退全 ref | **2 红**/15 |

## §3 门禁与稳定性亲证

- `npx tsc --noEmit` ✅；`node esbuild.mjs` ✅（styles.css 生成物随源模块重拼传播——
  split-guard ④ 新鲜度断言绿）。
- `npm run verify:unit`：**98 文件 1396 例全绿**（基线 1373/48；本批 +2 文件 +23 例）。
- `npm run verify:integration`：**8 文件 48 例全绿**（本批工作树 11 跑 9 绿 2 红——红项均
  为同一处）；defects-regression vsix 布局复现路径因 getHtml 新消费 `vscode.env.language`
  一度红（prod-vscode-stub 缺 language——测试基建补桩后绿，见 §1②）。
- **ui-golden-dom timing-interleave 负载敏感 flake——预存面基线对照亲证（P-23 复跑窗
  判读）**：偶发红 = `golden-timing-interleave > waitFor 超时：刷新确认 toast`（真实
  SessionFileWatcher 50ms 轮询 + 真实定时器 + 真实 fake-pi 子进程的时序敏感断言）。基线
  对照：/tmp 干净检出 HEAD 1a5d21c（**批前态——本批变更未提交，HEAD 即基线**）+ symlink
  node_modules 复跑 integration **9 跑 3 红**（失败测试/断言形态与本批工作树 7 跑 2 红
  完全一致）——**预存负载敏感 flake，非本批引入**（净态绿 + 基线同频红 = 负载敏感非代码
  回归，按 §6 第 10 条①处置：留痕不阻塞；历史 flaky 区域抽查优先名单移交总调度）。

## §4 写域清单（收工 git diff --name-only 亲证）

改动 18：src/panel/chatPanel.ts（§0 扩容面——lang 注入行限定亲证）｜webview/main.ts｜
webview/main/modelMenu.ts｜webview/main/sessionsMenu.ts｜webview/render/motion.ts｜
webview/i18n.ts｜webview/styles/composerInteractions.css（源模块）｜webview/styles/styles.css
（esbuild 生成物——重跑 build 传播面，split-guard ④ 新鲜度锁内）｜test/helpers/vscode-stub.ts｜
test/helpers/prod-vscode-stub.js｜test/unit/{input-area, model-menu-m1, model-rich-row,
model-switch-optimistic, provider-brand-icons, session-header-dropdown, webview-batch-b,
webview-batchA-behavior, webview-split-guard}.test.ts。
新建 3：test/helpers/webview-motion.ts（matchMedia mock 基建）｜
test/unit/model-menu-batchO2.test.ts｜test/unit/popup-reopen-aria-batchO2.test.ts｜
docs/tasks/TASK-086-batchO2-menu.md（本单）。

**残留声明**：① styles.css/composerInteractions.css 各存一处历史注记提及 `.model-item-desc`
（#95 修复史注——描述「name 三件套与 desc 同标」的历史事实，非活规则引用；grep 残留面判据
以选择器零命中为准，model-rich-row/webview-batchA 退役完备性断言在位）；② sessions/
send-mode 内层 listbox aria-label 为域内硬编码 zh（i18n 分期未及——#162 方案 5 余域清单
docs/tasks/TASK-078 留痕，非本批收编面）；③ 无其他遗留。
