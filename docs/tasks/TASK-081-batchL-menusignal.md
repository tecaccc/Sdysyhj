# TASK-081 ｜ 批 L：运行中模型菜单锁定信令重设计（Issue #175，fresh context）

> 来源：人类报障（Issue #175：流式运行中点击模型选择按钮，菜单整体 62% 半透明——用户读作
> 「渲染坏了」）。Issue #175 正文为权威规格；总调度已诊断亲证根因 = B-⑨ 设计故意
> `styles.css` `.model-menu.running { opacity: .62 }`（信令设计缺陷非渲染 bug，非 #174 同根因
> 渲染链问题）；功能面锁定真实（selectModelItem 守卫 + toast + 行级 aria-disabled）。
> 执行：研发 Agent（fresh context）；门禁全绿亲跑（tsc / build / verify:unit 93 文件 1323 例 /
> verify:integration 8 文件 48 例——时窗与并行批 #176 干扰观察见 §3）；P-10 变异自证五轮
> 全亲跑（/tmp 备份→变异→定向跑→还原，md5 逐轮核证，零仓库污染，用后即清）。

## §0 编号防撞 + 写域亲证

**编号防撞亲证（开工时点）**：全仓 `grep -rn "TASK-081"` = **0 命中**（含 docs/tasks/源码/
CHANGELOG，亲证在案）+ `ls docs/tasks/` 末号 = TASK-080——本单启用 TASK-081。

**写域**：`webview/main/modelMenu.ts`、`webview/styles/styles.css`、`webview/i18n.ts`、
`test/`、本任务单。**纯前端信令重设计批——零协议变更、零新依赖、零 src/ 触碰、零功能行为
变更**（点击守卫/toast/set_model 通道零触碰）。无 git commit / 无平台写操作。

## §1 修向与落点（正文方案节四条逐项 + 研发定夺留痕）

**根因亲证**：`.model-menu.running` 容器级 `opacity: .62`（styles.css B-⑨ 节）——运行中打开
菜单整树半透明，「渲染坏了」读感来源；行级锁定（aria-disabled + `.model-item-locked` 62% 压暗）
与点击守卫功能面完好。修向 = 信令重组：容器全不透明 + 顶部显式提示行解释原因 + 行级压暗保持。

1. **容器恢复全不透明（摘 opacity、保留 cursor: wait）**：
   `webview/styles/styles.css:2782-2784` `.model-menu.running { cursor: wait; }`
   （`opacity: 0.62` 声明摘除；`#model-selector.running` 钮面 wait 态（A-②）零触碰——本 Issue
   仅菜单容器域）。
2. **显式提示行（i18n 两包新键、d() 单源）**：
   - 键表/两包：`webview/i18n.ts:46`（`"model.menu.lockedNote"` 键表新增，与 `lockedToast`
     成对命名）/ `:96`（zh-CN「回复进行中，暂不能切换模型」——正文原文案）/ `:139`
     （en「A reply is in progress — models can't be switched right now」）。
   - 构建/挂/摘：`webview/main/modelMenu.ts:285-290`（buildModelMenuRunningNote——
     `d("model.menu.lockedNote")` 单源消费）/ `:293-297`（mount，幂等）/ `:300-302`（unmount）。
   - **挂载位研发定夺（正文授权面，留痕）**：**`#model-search` 后一槽**（搜索框后、列表前）——
     理由三则：① `.model-note` 族同槽（loading/none/noMatch 注记行同位——族位置一致性）；
     ② 搜索框保持首子（#97 键盘直达 + 开面即聚焦口径零漂移）；③ 原因解释紧贴其下被锁定
     的列表（提示行与行级压暗的组合信令——「整树暗」退役后唯一解释源）。
   - **挂/摘同源双挂点（勿第三挂点分叉——兑现）**：渲染挂点 `modelMenu.ts:393-394`
     （renderModelMenu：开菜单/在开重渲染随渲染注入）+ 翻转挂点 `:310-312`
     （applyModelMenuLockState：run_state 翻转在开菜单就地挂/摘，不重渲染防搜索框焦点丢失）；
     与行级锁定两挂点（buildItem 构建挂锁 + 翻转挂点）完全同源；源码锚机械锁定 mount 调用
     恰 2 处 / unmount 恰 1 处（§2 用例 7）。
   - 样式：`webview/styles/styles.css:1478-1484` `.model-menu-locknote`——`opacity: 1` 显式
     全不透明（与 .model-note 族 0.7 显式区隔——正文「全不透明完整可读」字面锚）+
     `color: var(--sd-warning)` 警示色承「有意状态」信号。
3. **行级锁定态保持**：`.model-item-locked` 行级压暗 + pin 钮 aria-disabled 同锁原样保持
   （modelMenu.ts applyModelMenuLockState/buildModelItem 既有逻辑零触碰）；提示行解释原因 +
   行级压暗承载语义 = 组合信令无歧义。
4. **点击守卫与 toast 零变化**：selectModelItem/togglePinModel 守卫与 toast 全零触碰
   （model-menu-guard/model-menu-keyboard 既有套件全量绿回归证）。

**工程口径两笔留痕**：
- **styles.css 裸号书写**：本批 issue 号三位且全 hex 数字（175），styles.css 注释一律裸号
  `Issue 175`（`#175` 触发三段扫描门禁 `#[0-9a-fA-F]{3,8}\b` 裸色哨兵假命中——批内亲证红→改裸号绿；
  同域先例 Issue 128/132/171 裸号书写）。
- **jsdom 计算值不可见（#D-14/#82 同族盲区注记）**：验收「容器 opacity 计算值 = 1」以源契约
  代理判据承载（剥注释后 `.model-menu` 基座与 `.model-menu.running` 皆零 opacity 声明 →
  计算值 1），真机视觉面归核验 MANUAL 兜底口径。

## §2 测试义务（新增 7 例 + P-10 变异 ≥1 红·判据剥注释口径）

**新增用例簿**：`test/unit/model-menu-running-note.test.ts`（7 例，guard 同链路挂载）——
①a 容器契约（.running 仅 cursor:wait + 基座/运行态零 opacity 声明，剥注释口径）；
①b 提示行契约（opacity:1 全不透明 + 警示色）；② 渲染挂点（streaming 开菜单提示行在位 +
zh 文案 + 槽位 = search 后 + 行级锁定/pin 同锁组合）；③ 翻转挂点（idle 零行 → streaming 就地挂
（搜索框节点同一性 = 零重渲染）→ starting 幂等单行 → aborted 摘零残留 + 行锁同步）；
④ en 包文案；⑤ idle 零变化回归（零 locknote + 开面结构零变化 + 在开重渲染零注入）；
⑥ 源码锚（mount 恰 2 / unmount 恰 1——`\b` 词界锚隔离 unmount 内含 mount 子串；d() 单源消费；
i18n 键 + 两包文本在位）。

**判据剥注释口径**：CSS 断言一律注块先剥离（`stripCssComments`）再提取规则块——注释内提及
opacity/压暗不构成命中/误判；TS 源码锚用调用形（含 `();` 的调用点，注释不携带）+ 词界锚。

**既有用例重锚（本批合法演化，非放宽）**：
- `test/unit/webview-batch-b.test.ts`（B-⑨ 契约）：`opacity:\s*0\.62` 断言 → 剥注释后
  `.model-menu.running` **零 opacity 声明**断言（本 Issue 本体即摘除此声明；类状态机断言保持）。
- `test/unit/webview-split-guard.test.ts`：MODEL_MENU_LINES 776→807（净增 31 = 提示行三函数 +
  双挂点接线）；EXPECTED_SPLIT_TOTAL_LINES 5024→5055（i18n/styles 不入算式，#128 先例）。
- `test/unit/visual-typography.test.ts`：font-sm 消费 39→40（提示行字号 +1）。
- `test/unit/visual-spacing.test.ts`：space-sm 消费 41→42（提示行 padding +1）。

**P-10 变异演练（五轮亲跑，/tmp 备份→变异→定向跑→还原，md5 逐轮核证零污染）**：

| 轮 | 变异 | 结果 |
|---|---|---|
| M1 | 渲染挂点摘除（renderModelMenu 的 mount 调用两行删） | **红 3 断言**（渲染挂点/翻转挂点文案/源码锚计数） |
| M2 | 翻转挂点摘除（applyModelMenuLockState 挂/摘两行删） | **红 2 断言**（翻转挂点/源码锚计数） |
| M3 | 容器压暗回填（.model-menu.running 复加 `opacity: 0.62;`） | **红 2 断言**（新簿容器契约 + batch-b 重锚契约） |
| M4 | zh 文案变异（pack 文本错字） | **红 3 断言**（渲染/翻转文案 + 源码锚文本） |
| M5 | **假阳性反证探针**（`opacity: 0.62` 仅写入规则内注释） | **恒绿 22/22**（剥注释口径反证成立——注释提及不误判） |

变异红计数：**4 轮真变异全红（合计 10 断言红）+ 1 轮假阳性探针恒绿**——「变异 ≥1 红」远超达成。

## §3 门禁亲跑值 + 并行批 #176 干扰观察（只读留痕）

**门禁全绿（本批写域窗口内亲跑，时序见下）**：
- `npm run typecheck`（tsc --noEmit）：零错误 ✅
- `npm run build`（esbuild host + webview bundle）：成功 ✅
- `npm run verify:unit`：**93 文件 1323 例全绿**（基线 92 文件 1316 例 + 本批新簿 1 文件 7 例）✅
- `npm run verify:integration`：**8 文件 48 例全绿**（连跑两轮全绿；首轮曾在满载窗闪红 1 例
  golden-timing-interleave（#D-12 同族时序敏感负载窗——净态单跑绿 + 复跑双绿 = P-23 ①
  负载敏感非代码回归口径；该用例零 model-menu/styles.css 消费面亲证））✅

**时序与 #176 并行批干扰（P-11 共享 cwd 竞速留痕，只读观察零触碰）**：上述全绿跑时点，
`git status` 亲证工作树仅含本批写域文件。全绿之后，并行批 #176（e30a7535 同域在途）写入
落盘：`M webview/main.ts`（2916→2976 行，+60）、`M webview/render/messages.ts`、
`M webview/render/motion.ts`、`?? webview/render/smoothCounter.ts`——当前树全量单测红项
（webview-split-guard 守恒 5115 vs 本批重锚 5055 = main.ts +60 精确对应）全部溯源 #176 在途
状态，**非本批写域**（本批三源 md5 核证零漂移）。当前树（#176 在途态）本批目标面复跑：
**10 文件 186 例全绿**（新簿 + 重锚四簿 + model-menu 家族 guard/keyboard/m1 全含）。
#176 交付时其批自会重锚 split-guard 守恒值（多批同构先例）。

## §4 自检声明

- 写权限范围确认：改动仅落本批写域（git status 亲证：本批 M = modelMenu.ts / styles.css /
  i18n.ts / webview-batch-b / webview-split-guard / visual-spacing / visual-typography +
  新簿 model-menu-running-note.test.ts + 本任务单；其余 M 文件为 #176 并行批产物，只读观察零触碰）。
- 无 git 写操作（零 commit/tag/branch/stash；只读 git status/diff/md5 自检）。
- 无平台写操作（Issue 回写归总调度）。
- 功能行为零变更（点击守卫/toast/set_model 通道零触碰——既有套件全量绿回归证）。
- 变异演练 /tmp 备份用后即清，零仓库污染（md5 逐轮核证）。
