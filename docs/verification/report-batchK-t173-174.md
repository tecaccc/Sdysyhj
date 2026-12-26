# 批 K 独立核验报告（交付 ab842dd · #173/#174 人类报障缺陷二连 · TASK-080）

> 核验 Agent：研发规范「测试 Agent·核验阶段」角色，fresh context，独立核验不采信研发自述。
> 对象：交付 commit `ab842ddadd6101f25155c2fef5f2049dcbba3d93`（分支 ready-for-verify-r31），基线 `db46264`（ab842dd^，立项 commit）。
> 环境：`/data/workspace/Sdysyhj` 主仓只读；执行在 `/tmp/sdysyhj-verify-r31/repo` 克隆（git clone --no-hardlinks + npm ci）；变异全部走 /tmp 备份→改→跑→还原，逐轮 sha256 核证，终态五文件指纹全对齐基线、git status 零残留。
> 权威规格：Issue #173/#174 正文经无 token 公共 GET 复核全文在案（`/tmp/sdysyhj-verify-r31/issues/{173,174}.json`）。
> 预算：90 分钟内闭环（实际 ~85 分钟含全部亲跑）。

---

## 1. 总结论

**PASS（门禁全绿复现 + 双缺陷修向逐锚亲证成立 + 变异 17 红整复现 + 红线零回退）。**
两个人类报障缺陷的根因定性均在源码级亲证成立，修向与 Issue 建议方向一致且最小闭环；研发自述的门禁计数（tsc 0 / 1316 / 48）与变异红计数（四轮 17 红）**逐值整复现零偏差**。残差面全部为研发已在任务单 §4 亲披露的 jsdom MANUAL 面（无隐藏）。一处字面口径注记见 §7（验收标准②「10 次开合」交付测试锚 3 轮——本核验以对抗性扩展亲证 10 轮仍全绿，功能性结论不受影响）。

---

## 2. 权威规格复核（Issue 正文两张全文）

- **#173 流式回复渲染内容反复向上跳动**：正文四疑点域（①renderObserver 每 mutation 硬设 scrollTop；②--sd-tail-lines 换行数代理占位振荡；③块提交占位切换断崖；④KaTeX 收养高度突变）。验收三条：跟随态肉眼零跳动（自动化断言：连续两帧 scrollTop 差 ≤ 阈值 或锚点 offsetTop 不变）；手动上滚打断语义零回退（#85/#103）；既有滚动测试全绿。
- **#174 流式中模型菜单弹出呈透明态**：正文四疑点域（①sd-motion-in 类残留；②transition 声明在被摘类内；③流中菜单重渲染中断；④rAF 分批交错）。验收三条：流中开菜单入场完整播放至不透明终态（自动化断言：computed opacity 回归）且非流式零回退；快速/反复开关零残留（连续 **10 次**开合断言无 sd-motion-in 残留类）；既有弹层/菜单测试全绿。
- 两张正文均为 `state=open`、label `type:bug/agent:todo`，与本批定位一致。

---

## 3. 门禁亲复跑（A 面——六项全绿，不采信自述逐项亲跑）

| 门禁 | 命令 | 结果（亲跑） |
|---|---|---|
| typecheck | `npm run typecheck` | exit 0（tsc --noEmit 零输出） |
| build | `npm run build` | exit 0（esbuild 双 bundle + css，116ms） |
| unit | `npm run verify:unit` | **92 文件 / 1316 例全绿**（38.9s） |
| integration | `npm run verify:integration` | **8 文件 / 48 例全绿**（含 pi-real-smoke 真子进程腿） |
| 裸跑 | `npx vitest run` | **100 文件 / 1364 例全绿**（92+8 / 1316+48，R-25 收敛面口径） |
| audit | `npm audit` | **found 0 vulnerabilities** |

基线增量算术亲证（基线 worktree 实测）：基线 unit 90 文件/1298 例 → 交付 92/1316；差 = +2 文件 +18 例 = 12（stream-follow-scroll 5 + stream-motion-batchK 7）+ 5（followState 增组）+ 1（motion-batchM4 重锚「入场批量」1 例拆 2 例净增）——**逐值闭合 1298+12+5+1=1316**，研发报文计数口径整复现。

---

## 4. 核心面深验（B 面）

### 4.1 #173 流式跳动根治（五锚逐条）

- **① 纯决策 + 接线亲读**：`webview/render/followState.ts` 新增 `shouldAdvanceFollowOnRender(contentGrew)` = `shouldAutoScroll() && contentGrew`——纯布尔方向决策，无 DOM 依赖（模块「纯逻辑状态机」定位保持）；`webview/main.ts` `applyFollowScroll` 接 `shellScrollEl.scrollHeight` 与 `followBaseHeight` 基线（每渲染点刷新，打断/idle 亦刷新）：增长→滚到新底，收缩→视口逐字不动。逻辑亲推演成立：增长推进 = 旧底+增量（与「保持底部」锚定等价）；#164 一秒活计文案等**等高**变化 grew=false 零滚动——三类振荡源（占位/收养/KaTeX）统一收敛于增长方向单策略面（#D-09 口径）。
- **② 尾段占位退役亲证**：`grep -rn 'sd-tail-lines' webview/ src/` → 仅 2 处**注释性退役留痕**（messages.ts:423、styles.css:3404），零可执行规则命中；基线 `.md[data-tail-lines]::after` 规则（styles.css:3396-3399）整块退役；`dataset.tailLines` 写入点与 `clearTailReservation` 方法随 diff 退役（renderFullFallback/renderPlainText/completeForAdoption 三处清场调用一并移除）；测试双锚（render-content-batchM3b ①：流式全程 `hasAttribute("data-tail-lines")=false` + `--sd-tail-lines` 空值；③：**剥注释可执行域** cssExec 对 `::after`/`--sd-tail-lines` 双零匹配——注释留痕不误伤判据的口径自洽）。src/ 域 `tailLines` 命中全部为 piBridge 输出截断配置（无关既有面，非本批引入）。
- **③ 「双重计入」根因盒模型推演亲证（对基线代码）**：基线 renderTailText 将尾段**实渲染**入 .md 的同时挂 `--sd-tail-lines`=换行数，`.md[data-tail-lines]::after { content:""; display:block; height: calc(...) }` 为**加法性普通流伪元素**——总高度 = 实渲染尾段高度 + 换行数×行高，尾段自身被双倍占高；逐帧每敲一行 = 真实 +1 行 + 占位 +1 行，块提交 `clearTailReservation` 时占位整体塌缩 → 净高度振荡；叠加疑点①的逐 mutation 硬设 scrollTop = 视口反复上跳。推演与 Issue 正文疑点②/③及 TASK-080 §1 定性修正（「双重计入」）**一致成立**。
- **④ #85/#103 打断红线**：`distanceFromBottom()`/#app-shell 唯一滚动容器口径、`selfScrollPending` 程序滚动自标记、`scrollMessagesToBottom`、`onUserScroll(≤40 恢复/>40 打断)` 全部原样（diff 面仅 applyFollowScroll 一处）；followState.test.ts 18/18 绿（含原 13 例零触碰）；stream-follow-scroll ④ 全链路例（手动上滚后增长不推进→滚回底部恢复）绿。
- **⑤ #146/#149 既有面**：定向跑 followState + render-content-batchM3b + stream-text-incremental + messages-render-budget + motion-batchM4 + model-menu-guard = **106/106 绿**；#146 三档节流与 #149 收养路径零触碰（streamText.ts/收养主路径未动，仅退役占位清场动作）。

### 4.2 #174 菜单透明根治（五锚逐条）

- **① sd-pop-in 关键帧亲读**：`.sd-motion-in` 类规则**仅** `animation: sd-pop-in var(--sd-motion-enter-duration-fast) var(--sd-ease-out)` 一条声明（零常驻 opacity/transform/transition）；`@keyframes sd-pop-in` 仅 `from { opacity:0; transform:translateY(...) }`——隐式 `to` = 元素自然态；fill-mode 未声明 = 默认 **none**（终态自管，类滞留 ≠ 透明态）。token 实测 `--sd-motion-enter-duration-fast: 120ms`。
- **② armEnterClassRemoval 兜底亲读**：`MOTION_ENTER_CLASS_FALLBACK_MS = 200`（=120ms 入场 + 80ms 余量，与出场兜底同档）；animationend 监听**校验 target===el 且 animationName==="sd-pop-in"**（子级冒泡/异动画名不误判）为主路径，`settled` 旗标 + `window.setTimeout(finish, 200)` 双保险；幂等重挂（在位类先摘+强制布局再挂）与 flashHit 同构。
- **③ 出场在途先摘入场类互斥亲证**：`motionExit` 在挂 `sd-motion-out` 前 `if (el.classList.contains("sd-motion-in")) el.classList.remove(...)`——终止入场 animation（animation 级联优先于 transition）再起出场淡出；组 1 ③/组 2 ③ 例逐轮断言在位。
- **④ CSS Transitions 规范推演亲证（对基线形态）**：旧实现「挂类（transition 声明在类内）→ rAF 强制布局 → 摘类」。按 css-transitions 起始规则，过渡由 **after-change 态**的 transition-* 属性集驱动：摘类方向 after-change = 基态无 transition → 意图的入场过渡**从未发生**（真浏览器内也从未成形——瞬跳）；挂类方向反成一次 1→0 的**反向淡出**。rAF 被流式长任务饿死时类滞留 → 元素停在类内 `opacity:0` = 人类所见透明态。研发声明复核**成立**。修向后 animation 形态：opacity/transform 动画可合成器推进（主线程饱和不冻结），摘类提前/类滞留均无害；出场 sd-motion-out 为「挂类即 after-change」工作方向，形态保持不动（styles.css 注记互为镜像口径自洽）。
- **⑤ 连续开合零残留断言**：stream-motion-batchK 组 1 ③（模块级 3 轮，fake timers 全程排空）+ 组 2 ③（ChatPanel 真模板全链路 3 轮，真实点击 + 80/200ms 真定时器排空）双锚，`document.querySelectorAll(".sd-motion-in")` 全树零残留 + 功能不回归（再开行渲染/键盘可选集）。**字面「10 次」**：交付测试锚 3 轮——见 §7 注记与 §5 X1 对抗扩展亲证 10 轮全绿。
- **重渲染互斥排除性锚**（正文疑点③）：组 2 ② 例——models_list 到达重建菜单行（`.model-item`×2 亲证重渲染确实发生）而容器级编排类不动、computed opacity 非零——「容器级编排 vs 子级重建」结构天然互斥的排除性结论在测试锚成立。

### 4.3 协议纪律（纯前端批亲证）

`git diff db46264..ab842dd --name-only`：**零 src/ 文件**（src/panel/messages.ts、src/bridge/protocol.ts 等协议契约面零触碰）。注记：`webview/render/messages.ts`（**前端渲染文件**，非协议层）有 24 行变更 = 尾段占位退役本体，全部为 TextBlockView 渲染逻辑与注释，零消息类型/kind/字段变更——「messages.ts 零变更」按协议契约口径成立、按字面文件名口径为 24 行渲染层变更，如实双记。diff 面共 12 文件：4 源码（main.ts/followState.ts/messages.ts/motion.ts/styles.css）+ 6 测试 + 1 新任务单 + 0 越界。

---

## 5. 变异自证（C 面——研发四轮整复现 + 自创两轮 + 对抗扩展一轮，全部亲做）

纪律：/tmp 备份 → 改 → 定向跑 → 还原 → sha256 核证（终态五文件指纹与交付基线逐字节一致，`git status` 零残留）。

| 轮 | 变异（亲注） | 定向跑结果（亲跑） | 与研发宣称对照 |
|---|---|---|---|
| R1 复现 #173a | applyFollowScroll 回退 `shouldAutoScroll()` 直滚（摘增长方向判据） | stream-follow-scroll **3 红/5**（②收缩保持 + ③收养补偿 + ④打断） | **逐例一致**（宣称 3 红） |
| R2 复现 #173b | renderTailText 复活 `--sd-tail-lines`/`data-tail-lines` 占位承载 | render-content-batchM3b **3 红/21**（①退役断言直杀 + closesFence 收养连带 + 工具卡收养连带） | **逐例一致**（宣称 3 红） |
| R3 复现 #174a | `.sd-motion-in` 回退类内常驻 opacity:0 + transition 形态（**保留 @keyframes**——首形态连关键帧一并退役致组 2 beforeAll 规则注入断言炸、7 例 skipped 非语义红，弃用改保真形态） | stream-motion + motion-batchM4 **5 红/47**（computed opacity 回归×2 + 弹层契约 + 全链路×2） | **逐例一致**（宣称 5 红） |
| R4 复现 #174b | armEnterClassRemoval 兜底定时器整行撤除 | stream-motion + motion-batchM4 **6 红/47**（双路径/幂等重挂/残留收敛×2 + 全链路×2） | **逐例一致**（宣称 6 红） |
| **合计** | 研发四轮 17 红 | **3+3+5+6 = 17 红整复现** | 宣称 17 红——**逐值零偏差** |
| S1 自创 | 增长决策反转（`shouldAutoScroll() && !contentGrew`） | stream-follow-scroll + followState **5 红/23**（纯逻辑①③ + 全链路②③④——收缩帧被反转推进直杀；全链路①在同高等二拍 mutation 下「错因救活」属判据已知残差，② 例直接击杀） | — |
| S2 自创 | 兜底定时器**空转**（setTimeout 仍在、finish 体摘除——判据咬兜底语义而非调用存在性，注入点细于 R4） | stream-motion + motion-batchM4 **6 红/47**（与 R4 同红集） | — |
| X1 对抗扩展 | 验收标准②字面「连续 10 次」：临时复制 stream-motion-batchK 两处 3 轮→10 轮（临时文件，跑后即删） | **7/7 全绿**（模块级 + 全链路 10 轮开合均零 sd-motion-in/sd-motion-out 残留） | — |

机理注记（诚实披露，不影响击杀成立）：R1 全文件跑中 ④ 的红为**级联产物**——②首断言失败→③在首断言中止→m2 stream_start 未发→④ 的 text_delta 无流视图零渲染零 observer 触发→恢复段断言「无滚动」红；②③ 为直接语义击杀（收缩/收养帧被硬拉至新底）。变异轮整体 ≥1 红达标不受影响。

---

## 6. 对抗回归 + P-08（D/E 面）

- **新例全绿**：stream-follow-scroll 5/5、stream-motion-batchK 7/7（全量与定向双跑）。
- **重锚 3 例族 diff 亲读**：render-content-batchM3b（#150 尾段占位两例→退役面断言 + 剥注释可执行域 CSS 源断言）；motion-batchM4（「入场批量 rAF」例→animation 编排两例 + 弹层契约补 animation/keyframes 锚）；webview-split-guard（MAIN_TS_LINES 2907→2916、TOTAL 5015→5024——**wc -l 实测 2916/670/292/776/370 五值全对，算术 5024 闭合**，净增 +9 归因注记在案）。
- **全量绿**：见 §3（92/1316 + 8/48 + 裸跑 100/1364）。
- **P-08**：`npm audit` = 0；`git diff 基线..交付 -- package.json package-lock.json` = **零行**（零新依赖亲证）；registry 漂移面（npm view 亲跑）：pi 1.8.0→1.12.0（R-78 既有登记域，非本批引入）、dompurify 3.5.2 / highlight.js 11.13.0 / marked 18.4.4 / jsdom 31.3.0 / typescript 7.1.2 / vitest 5.1.2 有环境性漂移（缺陷批非发版窗，6.5① 义务不触发）；esbuild/katex/@lobehub 无漂移。

---

## 7. 残差、观察项与处置建议

1. **验收标准②「10 次」字面锚定注记（唯一实质注记）**：Issue #174 验收标准②字面要求「连续 10 次开合断言」，交付测试锚 3 轮（组 1/组 2 各一）。本核验以对抗性扩展（X1）亲证 10 轮全绿——**功能结论 PASS 不受影响**；建议（可选、非阻塞）：后续批次将两处 3 轮字面重锚至 10 轮以对齐 Issue 字面口径。
2. **jsdom MANUAL 面（研发已在 TASK-080 §4-1 亲披露，核验确认无隐藏）**：#173 验收①的「肉眼零跳动」真机观感与 #174 验收①的「动画完整播放」时序观感均为 jsdom 不可见面（无布局引擎/无动画引擎）。交付的自动化可判定半边均已锚定（高度仿真全链路 scrollTop 断言 = 「连续两帧 scrollTop 差 ≤ 阈值」等价式；真实级联 computed opacity 断言）；真机半边留 MANUAL/真机通道（TASK-077 §2 先例口径）——**移交总调度按既有 MANUAL 门禁通道处置，不构成本批缺陷**。
3. **级联红机理（R1 ④）与全链路①错因救活（S1）**：见 §5 注记——测试文件内跨用例状态链在变异下存在级联红与判据残差，属测试编排口径而非交付缺陷，如实留档。
4. **既有观察项复核**：TASK-080 §4-2（批 M4 入场过渡从未成形的历史面——真机观感变更建议随批 M4 面向人类通报）与 §4-4（golden-timing-interleave 满载窗间歇红，三批同签名存量，本批收尾全量 48/48 亲跑全绿未见复发）均属实留痕。
5. **平台状态**：#173/#174 均 open（label agent:todo）——核验阶段只读复核，闭环建号/回填归总调度。

---

## 8. 关键计数汇总

- 门禁：tsc 0 / build 0 / unit **92 文件 1316 例** / integration **8 文件 48 例** / 裸跑 **100 文件 1364 例** / audit **0**。
- 基线→交付增量：90/1298 → 92/1316（+2 文件 +18 例 = 12+5+1 逐值闭合）。
- 变异：研发四轮 **17 红（3+3+5+6）整复现零偏差**；自创 2 轮（5 红 + 6 红）；对抗扩展 10 轮开合 7/7 绿。
- 亲跑命令合计 24 条（含 6 轮变异定向跑 + 6 轮还原后复绿核证）；主仓零写入，克隆终态 git status 零残留、五源文件 sha256 与交付逐字节一致。
