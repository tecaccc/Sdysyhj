# TASK-080 ｜ 批 K：人类报障缺陷二连（Issue #173 流式渲染内容反复向上跳动 / Issue #174 流式中模型菜单弹出呈透明态，fresh context）

> 来源：人类报障缺陷批（批 K）。两 Issue 正文为权威规格——以无 token 公共 GET 复核全文在案
> （`https://api.github.com/repos/tecaccc/Sdysyhj/issues/173`、`/174`）；正文含总调度预定位
> 疑点域与建议方向，修向在建议域内由研发定夺，逐条留痕见 §1。
> 执行：研发 Agent（fresh context）；门禁全绿亲跑（tsc / build / verify:unit 92 文件 1316 例 /
> verify:integration 8 文件 48 例）；P-10 变异自证四轮全亲跑（备份→变异→定向跑→还原，
> sha256 逐轮核证，零仓库污染，/tmp 用后即清亲证）。

## §0 编号防撞 + 写域亲证

**编号防撞亲证（开工时点）**：全仓 `grep -rn "TASK-080"`（含 docs/tasks/CHANGELOG/源码）
= **0 命中**（grep exit 1 亲证）+ `ls docs/tasks/` 末号 = TASK-079——本单启用 TASK-080。

**写域**：`webview/main.ts`、`webview/render/**`（followState.ts/messages.ts/motion.ts）、
`webview/styles/styles.css`、`test/`、本任务单。**纯前端缺陷批——零协议变更、零新依赖、
零 src/ 触碰**（git diff --stat 亲证见 §3）。无 git commit / 无平台写操作。

## §1 逐项修向与落点（正文疑点域逐条亲证 + 研发定夺留痕）

### #173 流式渲染内容反复向上跳动

**根因确认（正文疑点域三条全成立，另有一条定性修正）**：
1. **跟随滚动硬跳（正文疑点①，成立）**：`renderObserver` 每次 mutation →
   `applyFollowScroll` → `scrollMessagesToBottom` 无条件硬设 scrollTop（webview/main.ts:712
   改造前）——任何渲染类高度变化（增长/收缩）均瞬时转换为视口位移。
2. **尾段占位高度振荡（正文疑点②，成立 + 定性修正为「双重计入」）**：
   `--sd-tail-lines` 换行数代理挂容器级 `::after`（styles.css 批 M3b 节）叠加在**已实渲染的
   尾段内容之上**——同一段内容双倍占高：逐帧随换行步进膨胀（每敲一行 = 真实 +1 行 +
   占位 +1 行），块提交时占位整体塌缩（−尾段全高量级）。硬设跟随把该膨胀/塌缩振荡直接
   放大为「内容反复向上跳动」：膨胀帧视口被推过头（读位内容上爬）、塌缩帧视口反拉。
   原 #150「min-height 下限」语义仅适用于稳定块 data-lines；容器级 ::after 为加法性双重计入
   （TASK-077 §2 第 7 条「占位为行数估计下限」的口径本就不覆盖 ::after 形态——原实现与
   设计注记自相矛盾的实证）。
3. **块提交占位切换跳变（正文疑点③，成立）**：提交点 ::after 塌缩 → 稳定块 data-lines
   min-height 接力，两机制高度不连续——同文本重解析高度等价，纯占位差即跳变量。
4. **KaTeX 完成收养高度突变（正文疑点④，成立）**：未完成数学式纯文本呈现（多行折行）
   → 关闭定界符后随尾段 tick 成形 MathML（紧凑单块）——非单调高度变化点，硬设跟随同样
   逐帧放大。

**修向（正文建议方向，研发定夺：三条全取，最小闭环）**：
- **修向 1「跟随滚动仅在内容增长时推进/增量补偿」**（webview/render/followState.ts
  `shouldAdvanceFollowOnRender(contentGrew)` + webview/main.ts `applyFollowScroll` 增长方向
  基线 `followBaseHeight`）：渲染点测量内容高度方向——增长 → 滚到新底（新底 = 旧底 +
  增量，与既有「保持底部」锚定等价）；收缩（占位切换/收养定型/KaTeX 成形/重排紧凑化）→
  视口逐字不动（跟随期零上跳）。基线随每次渲染点刷新（打断/idle 亦刷新——恢复跟随时增量
  自当前点起算）。纯决策逻辑入 followState.ts（「纯逻辑状态机」模块定位保持），接线薄层
  承担度量（main.ts 模块定位保持）。
- **修向 2「尾段占位收紧占位语义」**（webview/render/messages.ts `renderTailText` +
  styles.css `.md[data-tail-lines]::after` 规则退役；`clearTailReservation` 及
  renderFullFallback/renderPlainText/completeForAdoption 三处清场调用随之退役）：
  正文建议两向（上一帧实际高度自校准 / 收紧占位语义）中取**收紧**——自校准向仍是「实内容
  之上叠加一层」的加法性占位，提交点塌缩断崖保持（校准值随帧滞后交接不掉）；收紧后尾段以
  实渲染内容自持高度，块提交对同文本重解析高度等价 → 提交点零高度断崖（修向 3 的结构前提）。
  稳定块 data-lines min-height（#150 提交锚，低估零副作用语义）保持不动。
- **修向 3「提交/收养路径 delta 补偿」**：由修向 1 统一承担——提交（修向 2 后高度中性）、
  收养（游标/三点清除收缩 + 收束线加入增长）、KaTeX 成形全部经增长方向决策收敛，不另开
  逐路径补偿代码（单一策略面，避免四路径各自为政——#D-09「同类通道策略统一」审查口径）。

**回归红线亲证（零回退）**：#85/#103 打断跟随语义与唯一滚动容器零触碰（scrollMessagesToBottom/
distanceFromBottom/onUserScroll 原语义保持——增长推进仅在跟随态生效，打断态增长不推进，
stream-follow-scroll.test.ts ④ 例全链路锚）；#146 增量渲染节流零触碰（streamText.ts 未动）；
#149 收养语义零触碰（tryAdoptStreamedViews/completeForAdoption 原路径，仅退役尾段占位清场
动作——render-content-batchM3b 全绿）。

### #174 流式中模型菜单弹出呈透明态

**根因确认（正文疑点域两条成立、一条排除）**：
1. **sd-motion-in 类残留（正文疑点①，成立——定性为 rAF 渲染机会饿死）**：原摘类走
   requestAnimationFrame（render/motion.ts `motionEnter` 改造前）——rAF 回调依赖渲染机会，
   流式渲染长任务（#39/#D-07 剖析口径：代码重 32KB 单帧 220ms 级）逐帧占满主线程时 rAF
   被饿死，类滞留期间元素停留在类内声明 `opacity: 0` = 弹层呈透明态。
2. **过渡中断（正文疑点②，成立——按 CSS Transitions 起始规则定性）**：原入场
   transition 属性声明在**被摘除的** `.sd-motion-in` 类内——摘类后 after-change 态无
   transition-*，按规范起始规则（过渡由 after-change 态的 transition-* 属性集驱动）入场
   过渡不发生：正常负载下入场也从未真正成形（瞬跳），jsdom 恒绿盲区实证（类机械断言不可见
   动画成形面）。出场方向（transition 声明在**被挂载的** `.sd-motion-out` 类内 = after-change
   态）为工作方向——出场形态保持不动。
3. **流中菜单重渲染中断入场（正文疑点③，排除）**：models_list 到达 → renderModelMenu
   innerHTML 重建为**容器子级面**，编排类挂**容器本体**——结构天然互斥，亲证不构成中断源
   （stream-motion-batchK.test.ts 组 2 ② 例排除性锚定：重渲染在位编排类不动）。

**修向（正文建议方向，研发定夺：animation 形态 + 摘类兜底超时，两条并取）**：
- **修向 1「改 animation（fill-mode 自管终态）」**（styles.css `.sd-motion-in` 规则改
  `animation: sd-pop-in var(--sd-motion-enter-duration-fast) var(--sd-ease-out)` + 新增
  `@keyframes sd-pop-in`（from 承载起始态 opacity/translateY，fill-mode 默认 none 终态即
  元素自然态））：动画自行推进至终态（opacity/transform 可合成器推进，主线程饱和不冻结）
  ——类滞留无害（终态回归自然态，透明态结构性不可能）、摘类提前亦无害（自然态即终态）。
  is-entering/md-reveal 既有 animation 形态同构（仓内先例对齐）。
- **修向 2「摘类兜底超时」**（render/motion.ts `MOTION_ENTER_CLASS_FALLBACK_MS = 200`
  （= 入场 120ms + 80ms 余量，出场兜底同档口径）+ `armEnterClassRemoval` 单源：animationend
  校验（target/动画名，防子级冒泡误判——motionExit transitionend 校验同构）为主 + 兜底
  定时器为辅）：无渲染机会环境（jsdom/隐藏窗/rAF 饿死窗）类残留有界，重触发就绪面收敛；
  幂等重挂 = 在位类先摘 + 强制布局再挂（flashHit 重挂同构）。
- **修向 3「重渲染与入场编排互斥」（亲证已互斥，零代码）**：见根因 3 排除性结论——
  容器级编排与子级重渲染结构天然互斥，测试锚防回退。
- **附带收口**：`motionExit` 出场在途先摘入场类（animation 运行期级联压过出场 transition——
  快速开→关出场淡出可见性修复，编排互斥的另一面）。

**回归红线亲证（零回退）**：#156~#158 三档门控零回退（motionEnabled/applyHostMotionConfig/
body.sd-motion-off 全动效熄路径未动；motion-batchM4 门控组全绿 + 组 1 ④ 例关动效路径再钉）；
四弹层家族消费面（model-menu/usage-card/sessions-menu/send-mode-menu/context-menu）同一
motionEnter/motionExit 单源，家族级修复一体生效；出场 transitionend 校验 + 80ms 兜底机制
原样保持（motion-batchM4 出场组全绿）。

## §2 测试义务（P-10 变异 ≥1/项——四轮全亲跑，备份→变异→定向跑→还原）

| 轮 | 变异（可执行锚） | 定向跑结果（红） | 还原核证 |
|---|---|---|---|
| #173a | applyFollowScroll 回退无条件硬设（摘增长方向判据） | stream-follow-scroll **3 红**/5（② 收缩保持 + ③ 收养补偿 + ④ 打断零回退） | sha256 复原一致 → 复绿 5/5 |
| #173b | renderTailText 复活 --sd-tail-lines 占位承载 | render-content-batchM3b **3 红**/21（① 占位退役 + ③ closesFence 收养连带） | sha256 复原一致 → 复绿 21/21 |
| #174a | .sd-motion-in 回退类内常驻 opacity:0 + transition 形态 | stream-motion + motion-batchM4 **5 红**/47（computed opacity 回归 ×2 + 弹层契约 + 全链路 ×2） | sha256 复原一致 → 复绿 47/47 |
| #174b | armEnterClassRemoval 兜底定时器撤除（animationend 单路径） | stream-motion + motion-batchM4 **6 红**/47（摘类双路径/幂等重挂/残留收敛 + 全链路） | sha256 复原一致 → 复绿 47/47 |

变异红合计 **17**（四轮，≥1/项达标——#173/#174 各两轮）；/tmp 备份用后即清（rm 亲证；
`/tmp/mut-backup.ts` 为他批次会话产物 16:46 时戳，不属本批清场面）。

**新增/重锚测试清单**：
- 新增 `test/unit/stream-follow-scroll.test.ts`（#173 全链路 5 例：增长推进 / 收缩保持
  （连续帧 scrollTop 差 = 0——任务锚点「scrollTop 差 ≤ 阈值」可判定等价式）/ 收养补偿 /
  打断零回退 / idle 门控）——`Object.defineProperty` 仿真 #app-shell scrollHeight/clientHeight
  （jsdom 无布局引擎，#D-10/#14 同族盲区——既有测试对容器 scrollTop 零断言即盲区实证），
  真实 MutationObserver/渲染泵/跟随策略/滚动执行链全链路驱动。
- 新增 `test/unit/stream-motion-batchK.test.ts`（#174 两面 7 例：组 1 模块编排 4 例
  （computed opacity 回归（任务锚点①）/ 摘类双路径 / 连续开合零残留（任务锚点②）/ 门控关
  零动作）+ 组 2 模型菜单全链路 3 例（流中弹出非透明态 / 重渲染互斥排除性锚 / 三轮开合
  零残留））。
- followState.test.ts 增 `shouldAdvanceFollowOnRender` 组 5 例（纯逻辑：增长/收缩/打断/
  恢复/未开始）。
- 重锚 render-content-batchM3b.test.ts（#150 尾段占位两例 → 退役面断言；CSS 源断言补
  `.md[data-tail-lines]::after` 零残留（剥注释可执行域口径））。
- 重锚 motion-batchM4.test.ts（「入场批量 rAF」例 → animation 自管终态编排序两例；
  弹层家族契约例补 animation/keyframes 形态锚）。
- 重锚 webview-split-guard.test.ts（MAIN_TS_LINES 2907 → 2916 / TOTAL 5015 → 5024，
  批 K 净增 +9 归因注记——「锚值随合法演化刷新留归因」既有惯例）。
- styles.css 批 K 注释区 Issue 号去 # 裸写（173/174——toolcards-batchC 先例约定，避三位
  hex 误伤裸色扫描哨兵；亲证：初版裸写 #173/#174 曾致 5 文件扫描哨兵红）。

## §3 交付自检

- 门禁亲跑：`npm run typecheck` ✅ exit 0 ／ `npm run build` ✅（双 bundle + css）／
  `npm run verify:unit` ✅ **92 文件 1316 例全绿**（批 K 新增 2 文件 12 例 + 重锚 3 例族）／
  `npm run verify:integration` ✅ **8 文件 48 例全绿**。
- 写域亲证：`git diff --stat` = `webview/main.ts` / `webview/render/followState.ts` /
  `webview/render/messages.ts` / `webview/render/motion.ts` / `webview/styles/styles.css` /
  `test/unit/followState.test.ts` / `test/unit/motion-batchM4.test.ts` /
  `test/unit/render-content-batchM3b.test.ts` / `test/unit/stream-follow-scroll.test.ts`（新）/
  `test/unit/stream-motion-batchK.test.ts`（新） / `test/unit/webview-split-guard.test.ts` /
  `docs/tasks/TASK-080-batchK-streamfix.md`（新）——零越界（src/、协议、需求/用例/核验文档零触碰）。
- 纪律声明：无 git commit/tag/branch/stash（只读 git 自检除外）；零平台写操作（Issue 正文
  复核为无 token 公共 GET）；零新依赖（package.json/lock 零触碰）；预算内交付（无断点）。

## §4 观察项（非本批缺陷——证据在案，移交总调度）

1. **真机流畅度 MANUAL 面（#D-10/#14 同族）**：jsdom 无布局引擎/动画引擎——连续帧
   scrollTop 差、入场动画成形观感、KaTeX 成形高度突变真机量级均为 jsdom 不可见残差。
   本批自动兜底 = 高度仿真全链路策略断言（stream-follow-scroll）+ computed opacity 级联
   断言 + 源面结构锚；真机项建议升 MANUAL 门禁留核验/真机通道（TASK-077 §2 先例口径）。
2. **旧入场过渡从未成形的历史面**：#174 根因 2 表明批 M4 交付的入场过渡在真浏览器从未
   播放（transition 声明在摘除类内）——#156/#158 当时验收以类机械断言通过，动画成形面为
   恒绿盲区（jsdom 无动画引擎不可见）。本批 animation 形态为首次真正成形；真机观感差异
   （弹层首次出现淡入）建议随批 M4 面向人类通报一次（变更即留痕口径）。
3. **webview-split-guard 行数守恒锚**：合法演化随批刷新惯例（本批 +9 已归因），锚值漂移
   治理（字面 pin 的维护成本）为流程观察项非缺陷。
4. **golden-timing-interleave「刷新确认 toast」满载窗间歇红（存量负载敏感面，非本批引入）**：
   本批收尾全量亲跑中 integration 8 文件窗间歇红（终态 9 轮全量 3 红 6 绿、单文件隔离
   3/3 绿，红点全部 = `waitFor 超时：刷新确认 toast` 同款同形）——TASK-076 §6-4 / TASK-077
   §4-4 / TASK-079 §5 三批在案同签名（8× 满载实证口径）。归因三证：① 路径零相交——该 toast
   由宿主侧 `src/bridge/piBridge.ts:621` 在 refresh_session RPC（fake-pi-cli 真子进程往返）
   完成后回推，本批写域零 src/ 触碰、showToast 纯 DOM 无 motion 编排；② 本批唯一
   webview 邻接改动在 jsdom 下可证等价（scrollHeight 恒 0：旧路径 target=0 早退 no-op，
   新路径 grew=false 不动 no-op）；③ 同签名三批存量在案。P-23 ① 判读：净态绿 + 负载窗红
   = 负载敏感非代码回归，处置移交总调度（观察项留档不扩批面——5s 实时等待窗治理为独立
   议题）。终态全绿凭据：verify:unit 92 文件 1316 例 / verify:integration 8 文件 48 例
   （多轮全绿亲跑在案）。

## §5 断点与超预算记录

无断点、无超预算（90 分钟预算内闭环：根因亲证 → 修向落点 → 测试重锚/新增 → 门禁全绿 →
变异四轮 → 任务单）。
