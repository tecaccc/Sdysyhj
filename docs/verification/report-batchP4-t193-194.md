# 批 P4 独立核验报告（#193/#194 人类报障双连，TASK-091——交付 39d461e）

- 日期：2026-12-30（核验会话 fresh context，/tmp 克隆净态执行）。
- 核验对象：**交付 39d461e**（`fix(live): #193/#194——批 P4 人类报障双连(TASK-091)`）；**基线 = 67e1d75**（39d461e^）。
- 环境：`git clone --no-hardlinks` → `ready-for-verify-r41`（HEAD = 39d461e detached）+ `npm ci --prefer-offline`；node v24.19.0。
- 纪律执行：研发自述一律当宣称——全部命令亲跑、全部锚点亲读；主仓零触碰（全部执行在 /tmp 克隆）；变异 = /tmp 备份→改→定向跑→还原，逐轮 sha256 核证；零平台写操作（Issue 正文仅无 token 公共 GET）；零 CPU 压力轮（P-23 继承跳过，净态为准）。
- **总结论：PASS——#193/#194 双修向实现、协议扩容、测试面、变异防线全部独立复核成立；预存 integration 墙钟 flake 经基线对照定性为非本批引入（同签名基线复现 + 隔离复跑恒绿）。零阻塞发现。**

---

## §1 门禁亲复跑（净态，全部亲跑）

| 门禁 | 命令 | 结果 | 对照宣称 |
|---|---|---|---|
| typecheck | `npm run typecheck` | exit 0 零输出 | tsc 0 ✓ |
| build | `npm run build` | exit 0（esbuild 260ms 双产物） | ✓ |
| unit | `npm run verify:unit` | **107 文件 / 1523 例全绿**（收口后二次复跑同绿） | 1523 ✓（基线 1494 + 净增 29 自洽） |
| integration | `npm run verify:integration` | 首轮 **8 文件 / 48 例全绿**；后续轮见 §6 flake 定性 | 48 ✓ |
| 裸跑 | `npx vitest run`（全量一次跑） | **115 文件 / 1571 例全绿**（= 107+8 / 1523+48 算术自洽） | 裸跑口径 ✓ |
| audit | `npm audit` + `--package-lock-only` | **双口径 found 0** | ✓ |

## §2 核心面深验 · #193（watcher 增量通道——src/panel/chatPanel.ts 授权扩容面 python 行级核对）

**授权面 diff 亲证**：`git diff 67e1d75..39d461e -- src/panel/chatPanel.ts` = **+79 行纯增量、零删改既有行**，恰 5 hunk 全部限定 watcher 域——①常量域（FILE_WATCHER_DEBOUNCE_MS=300 :57 / FILE_WATCHER_GLOB="**/*" :66）②字段（fileWatcherDebounceTimer）③构造注册（:313-325）④事件处理/排除判定（:1029-1063）⑤dispose 清场（:1269-1273）。#194 零触碰该文件 ✓。

逐项亲证（源锚 + 测试锚双面）：
- **三事件注册**：`createFileSystemWatcher(FILE_WATCHER_GLOB)` + onDidCreate/onDidChange/onDidDelete 三订阅，watcher 本体与三订阅全部 `this.disposables.push(...)`（:318-325 亲读）✓。glob = `"**/*"` 与 hostActions.fileList `findFiles("**/*", "**/{node_modules,.git,out,dist}/**", 2000)` include 同串（④-2 用例 + ⑤-3 结构锚双证；chatPanel 全文零 findFiles 直调——负锚 grep 亲跑仅注释命中）✓。
- **300ms debounce 合并**：在途定时器在位即 `return`（风暴窗并入同帧，不逐事件重推）——③-1 十文件连发恰一帧 / ③-2 半窗追发仍同帧（用例亲读 + 变异 M1 双红复证）✓。P-18：测试侧 TEST_DEBOUNCE_MS=300 独立字面锚 + 100ms 观察余量（实现漂移即红）✓。
- **排除集段级过滤**：isExcludedFileWatchPath——workspaceFolders[0] 基（与 hostActions 同源基，ChatPanel cwd → createHostActions ctx.cwd 同值亲证）path.relative 相对化；工作区外（`rel.startsWith("..")` / isAbsolute）与根本身 → 过滤；段名判据 node_modules/.git/out/dist 四段 = findFiles 排除集同名同集（⑤-1 用例 + ⑤-3 源码段锚）✓。单 glob 形态无 exclude 参数（VS Code ^1.85 API 面）→ 事件处理面过滤为同语义替代，任务单 §5 移交 1 留痕在案（不构成偏差）。
- **dispose 清场（R-91 家族口径）**：watcher + 三订阅随 disposables 统一回收 + debounce 在途定时器 `clearTimeout` 显式清场（:1269-1273 亲读）；⑤-2 断言「dispose 前发事件 → dispose → 观察窗零帧 + 回收后事件派发零动作」+ watcher disposed 亲证 ✓（变异 M3/V-1 双红防线复证）。
- **打开组 visibleTextEditors 零变化**：既有 Issue #76 订阅块（:301-309）diff 零触碰（纯增量 diff 亲证）+ ④-1 既有通道照推回归 ✓。
- **fileListPushInFlight 防重入复用**：watcher 路径 `void this.pushFileList()` 复用既有守卫（:1013-1027 亲读：in-flight 跳过、finally 复位）——③-3 findFiles 门缝悬住在途窗事件吞并不叠加 ✓。fileListPushed 激活守卫（首帧请求前零推送）①-0 ✓；noWorkspace 不注册 ⑤-4 ✓。

## §3 核心面深验 · #194（thinking_end 提前定格）

- **piBridge 翻译单点（:1193-1204 范围锚亲读）**：`case "thinking_end"` → streamingBlocks 块型守卫（`type === "thinking"` 才转发）→ `emit("thinking_end", {messageId, index})`；函数头 `if (!message) return;` 早退守卫（无流式在位零转发——用例②）；**text_end 不转发范围锚**：piBridge 全文 grep "text_end" 仅注释命中（翻译面零 case），pi 侧定义在 protocol.ts:111 在案 ✓（用例④ text_end 同族对照零转发）。
- **协议成员**：HostToWebview 新成员 `thinking_end {messageId, index}`（messages.ts:203-213，**thinking_delta 邻位**流式族，diff 亲读）；**python 独立亲数（守卫同口径 span `export type HostToWebview…export type WebviewToHost` + `/^\s+\| \{/gm`）：基线 32 → 交付 33** ✓；WebviewToHost 方向零新增（守卫 webviewMembers=30 维持）✓。
- **webview 消费面**：`endThinkingEarly()`（render/messages.ts:1091-1107）= isLive 判据先守（幂等主判据——已定格/无时源零动作）→ `freezeTiming()`（:999-1006，**frozenMs 在位判据幂等**：`if (frozenMs === null && startAt !== null)`）→ `forceFlush()` → `applyFinalPresentation(stream.currentText)`（:1170+，**终稿面共源**：完成词形「思考了 N 秒」/status-running/thinking-live 摘除/snippet 首行/**#181 自动收回分支** collapseWithMotion——finalize(:1146) 与收养 completeForAdoption(:1160) 同源调用亲证）✓。MessageView.thinkingEnd(index) 视图缺席零动作 ✓；main.ts 路由 :2764-2772 直达派发（`streamingViews.get(...)?.thinkingEnd(...)`，**renderPump.ts diff = 0 行零触碰**亲证）✓。
- **兜底/历史/主受益**：④-1 旧宿主零 thinking_end → finalize 兜底原语义（流动态持续至终稿定格，验收 4）；⑤-1 历史重放 fromUiMessage 无时源零词形零收回 + 误触防御；⑥-1 路由全链（渲染泵 FIFO + 定格常驻 + 迟到 delta 文本照常落 + message_final 收口幂等）；**工具执行空窗主受益**= fake-pi-cli.js runTool 剧本 :393 thinking_end 先于 toolcall_start :397 与 message_final（思考结束→工具数分钟空窗场景在集成剧本在案）+ 单测 ⑥-1（thinking_end 定格后 message_final 后至）语义覆盖 ✓。

## §4 协议纪律（授权扩容面边界）

`git diff 67e1d75..39d461e -- src/` = **恰三文件 +106 行**（piBridge.ts +14 / chatPanel.ts +79 / messages.ts +13，零删改）——与授权面完全一致 ✓。守卫锚合法升基亲证：model-rich-row hostMembers **32→33**（diff 亲读 + python 独立亲数同值）；webview-split-guard MAIN_TS_LINES **2982→2992**（main.ts wc -l 实测 2992 = 守卫值）+ EXPECTED_SPLIT_TOTAL_LINES **5768→5778**（+10 = main.ts 净增；render/* 不入算式 #128 先例）✓。

## §5 变异自证（亲做：研发 9 向抽 5 复现 + 自创 2，含 watcher dispose 面）

全部 = /tmp 备份→python 锚定变异→定向跑→还原→sha256 核证（baseline.sha 四文件全「成功」，终态 git status 净 + 变异轮收口后全量 unit 1523 复绿）。

| # | 变异（亲做） | 定向跑结果 | 对照研发宣称 |
|---|---|---|---|
| M1 复现 | 删 debounce 风暴窗并入守卫（`if (timer !== null) return` 行删除） | **红×2**（③-1 十连发逐事件重推 + ③-2 追发破窗） | M1=2 ✓ 一致 |
| M3 复现 | 删 dispose 定时器清场块 | **红×1**（⑤-2 dispose 零残留） | M3=1 ✓ 一致 |
| M5 复现 | 删 piBridge thinking_end emit | **红×1**（piBridge ① 转发恰一帧） | M5=1 ✓ 一致 |
| M6 复现 | endThinkingEarly 恒零动作 | **红×7**（①-1/①-2/②-1/②-3/③-1/③-2/⑥-1） | 研发宣称 6（③-2 在我的复现中亦红——**计数口径差异**：研发将 ③-2 归 M8 面；判定向有效性不受影响，两计数均 ≥1 且族面全红） |
| M8 复现 | freezeTiming 幂等判据退役（frozenMs 在位判据删除→重复定格覆写） | **红×3**（③-1/③-2/⑥-1——定格后时距拉开严判） | M8=3 ✓ 一致 |
| **V-1 自创**（watcher dispose 面——R-91 家族防线） | watcher + 三订阅不入 disposables（注册但零回收——泄漏形态） | **红×1**（⑤-2 watcher disposed 断言拦截） | 自创防线成立 |
| V-2 自创 | noWorkspace 守卫退役（主目录全树监听泄漏形态） | **红×1**（⑤-4 零新增注册拦截） | 自创防线成立 |

变异合计 7 向 16 红例，全部定向捕获、全部还原核证 OK。

## §6 对抗回归（D）+ P-08（E）

- 定向批 1：host-file-watch 13 + thinking-end 12 + piBridge 75（含 +4）+ **#181 thinking-block-window 12 全量** = **112/112 绿** ✓。
- 定向批 2（守卫锚 + #76 文件列表域）：model-rich-row + webview-split-guard + host-file-list + file-menu = **71/71 绿** ✓。
- 定向批 3（**#185 组卡域**——render/messages.ts 同文件邻域）：toolcards 六文件（height-anim-batchP2/crossmessage-batchO3/earlyfold-batchP3/aggregation-v2/v3/messages-toolcards）= **108/108 绿** ✓。
- 定向批 4（**#53 会话域**——ChatPanel 构造注册邻域）：session-header-dropdown + session-op-resilience + sessionStore + messages-flowtime（#163/#164 计时面族）= **80/80 绿** ✓。
- **P-08**：`npm view` 亲跑——@earendil-works/pi-coding-agent **1.12.0**（交付锁 1.8.0——预存已登记漂移域维持，与本批无关）/ dompurify 3.5.2 / marked 18.4.5 / highlight.js 11.13.0 / esbuild 0.28.2（同锁）/ jsdom 31.3.0 / vitest 5.1.2（同锁）；audit 双口径 **0** ✓。

## §7 integration 偶发红定性（预存墙钟 flake——基线对照亲证）

净态首轮 integration 8 文件/48 例全绿、裸跑（含 integration）全绿；收口复跑窗出现同例红——**签名 = `ui-golden-dom.test.ts > golden-timing-interleave E2E DOM 回放 > 外部修改横幅出现 → 刷新消失 → 零复发（#D-01 窗口）`，Error: waitFor 超时：刷新确认 toast**（与 TASK-091 §3 / TASK-090 §3 留痕签名逐字一致）。处置三面：
1. **隔离复跑恒绿**：`npx vitest run test/integration/ui-golden-dom.test.ts` 3× = 10/10/10 全绿；
2. **基线对照**：基线 67e1d75 worktree（package.json/lock 基线→交付零变化亲证后 node_modules 共享）同窗 3 轮 = **1 绿 2 红同签名同例**——flake 在交付前既存，与本批改动无因果（该例消费面 = SessionFileWatcher 外部修改横幅/轮询，与本批 file_list watcher 域 + thinking_end 域零交集；连续背靠背轮机器负载抬升墙钟窗为本窗红率抬升的合理解释——与任务单「同窗偶发红」口径一致）；
3. **净态判据**：净态（冷启）轮恒绿——门禁判据以净态为准。

**定性：预存 golden 墙钟 flake，非本批引入，不构成本批阻塞项。**

## §8 发现与残留

- **零阻塞发现（P0/P1 无）**。唯一注记 = §5 M6 复现红计数 7 vs 研发宣称 6（③-2 归属口径差异——不影响任何判定向；测试对变异的捕获能力只强于宣称）。
- 残留移交（研发 §5 已留痕，核验确认在案无需动作）：① watcher 排除集段级口径（VS Code API 升级 excludes 面可迁移）；② debounce 窗外在途吞并极端时序（visibleTextEditors 通道同款语义）；③ thinking_end 直达派发不入泵（后续入泵需 RenderPumpAction 扩成员）；④ fake-pi-cli thinking_end 剧本面已在案。
- 写域亲证：主仓零触碰（全程 /tmp 克隆/worktree）；唯一产物 = 本报告；零 git commit/tag/stash/branch 写操作（变异只用文件级备份+还原）；零平台写操作（Issue #193/#194 仅公共 GET 复核，state=open 双确认）。

## §9 关键计数汇总

门禁：tsc 0 / build ✓ / unit **107-1523**（×2）/ integration **8-48**（净态；flake 见 §7）/ 裸跑 **115-1571** / audit **0**。
计数：HostToWebview **32→33**（python 亲数）；新增例 **29**（13+12+4）；守卫升基 33 / 2992 / 5778。
变异：**7 向 16 红**（研发 5 向复现 [M1×2/M3×1/M5×1/M6×7/M8×3] + 自创 2 向 [V-1 watcher dispose 面 R-91 家族 ×1 / V-2 noWorkspace ×1]）；还原 sha256 四文件全核证成功。
对抗回归：**112 + 71 + 108 + 80 = 371 例定向全绿**。

**最终裁定：交付 39d461e 独立核验 PASS，建议进入 v0.1.58 发版窗。**
