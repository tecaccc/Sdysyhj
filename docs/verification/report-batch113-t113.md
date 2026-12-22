# 独立核验报告 ｜ 批 #113 屎山阈值治理（交付 541bf2b，TASK-066，重构批特化核验）

- 核验 Agent：独立核验 Agent（研发规范「测试 Agent·核验阶段」角色，fresh context）
- 核验时间：2026-12-22T19:49Z ~ 2026-12-22T20:05Z（UTC；预算 90 分钟内完成）
- 核验对象：提交 `541bf2b`（refactor(ui): #113——屎山阈值治理批(TASK-066,凝聚域拆分)），基线 = `541bf2b^`（ebd2b77 后工作树）
- 执行环境：`/tmp/sdysyhj-verify-r21/repo`（`git clone --no-hardlinks /data/workspace/Sdysyhj` → `git checkout ready-for-verify-r21`，checkout 后 `git status --porcelain` 空亲证；`npm ci --prefer-offline --no-audit --no-fund` exit 0 一次成功，未启用 node_modules 回退）
- 权威规格：Issue #113 正文（无 token 公共 GET `api.github.com/repos/tecaccc/Sdysyhj/issues/113`，state=open）——「拆分阈值判据四条全中(行数/增速/同构重实现簇/双巨族)」原文亲读在案；修复方向四项 = 弹层基类提取/设置面板独立文件/会话面板独立文件/工具卡家族归 render/
- 纪律自证：主仓 /data/workspace/Sdysyhj 全程只读（log/status/reflog/show-ref/stash list，零写操作）；全部命令在 /tmp 克隆内亲跑；变异采用 /tmp 备份 → 改 → 跑 → 还原，逐轮 sha256 核证；无平台写操作（Issue 只读 GET）；本报告为唯一正式产物

---

## §1 门禁亲复跑（宣称值 → 实测值）

| 门禁 | 宣称 | 独立实测 | 判定 |
|---|---|---|---|
| `npx tsc --noEmit` | 0 | **0**（终态复跑二次 0） | ✅ |
| `node esbuild.mjs` | 双入口绿 | **绿**（main.js 689.5kb / main.css 48.3kb + sourcemaps；终态复跑二次 0） | ✅ |
| `npx vitest run test/unit` | 67 文件 934 | **67 文件 / 934 passed / 0 failed** | ✅ |
| `npx vitest run test/integration` | 48 | **8 文件 / 48 passed / 0 failed** | ✅ |
| 裸跑 `npx vitest run` | — | **75 文件 / 982 passed**（= 67+8 / 934+48 算术自洽；初始一次 + 变异还原后一次，两度同值） | ✅ |
| `npm audit`（含 dev） | 0 | **found 0 vulnerabilities** | ✅ |
| `npm audit --omit=dev` | 0 | **found 0 vulnerabilities** | ✅ |

宣称计数与实测逐值吻合，零放宽迹象（对照 §5 对抗验证：旧锚面复跑基线计数独立复现 929/931）。

## §2 纯搬运等价性独立取证（重构核验重心）

### 2.1 守恒算术（自算闭合）

```
基线   git show 541bf2b^:webview/main.ts | wc -l = 3488（亲测）
现值   wc -l main.ts=2623  settingsScreen.ts=625  sessionsMenu.ts=280（亲测）
之和   2623 + 625 + 280 = 3528
算式   3488 + 41（接线/归因） − 1（退役空行） = 3528  ✓ 守恒闭合
```

指纹核证（sha256 亲算，与 TASK-066 §8 逐值一致）：

| 文件 | sha256（前 8） | 与基线关系 |
|---|---|---|
| webview/main.ts | `da91da9c` | 拆分态（新增接线，见 2.2） |
| webview/main/settingsScreen.ts | `4065de2b` | 新文件 |
| webview/main/sessionsMenu.ts | `296b21bf` | 新文件 |
| webview/styles/styles.css | `3e8259a7` | **与基线逐字节相同**（sha256 全等亲证——豁免裁决「未动」成立） |

### 2.2 逐字节搬运验证（白名单外零差异亲证）

从基线提取三段（`git show 541bf2b^:webview/main.ts` + sed 区间切片，亲跑）：
`:214-226`（13 行）/ `:2332-2941`（610 行）/ `:2942-3200`（259 行）= **882 行**（区间端点边界亲证：2941=设置段尾空行、2942=会话段头注、3199=`applySessionsSnapshot` 收束 `}`、3200=退役分隔空行）。

**sessionsMenu.ts（280 行）vs 移出内容（segA 13 + segC 259 = 272 行）**，unified diff 全量仅 4 hunk，逐行判读：

| hunk | 内容 | 白名单判读 |
|---|---|---|
| +9 行头部 | 域头注 5 行 + import 3 行（CommandMenuState/SessionSidebarType/isRunning,newBtn,post）+ 空行 | 接线 ✅ |
| 1 处替换 | `function renderSessions` → `export function renderSessions` | export 前缀 ✅ |
| 1 处替换 | `function applySessionsSnapshot` → `export function applySessionsSnapshot` | export 前缀 ✅ |
| −1 行 | 段尾空行（原 :3200） | 退役 1 行 ✅ |

**settingsScreen.ts（625 行）vs 移出内容（segB 610 行）**，unified diff 全量仅 9 hunk，逐行判读：

| hunk | 内容 | 白名单判读 |
|---|---|---|
| +9 行头部 | 域头注 5 行 + import 3 行（Settings 类型/svgIcon,inputEl,messagesWrapEl,post）+ 空行 | 接线 ✅ |
| 7 处替换 | settingsRouteActive / setSettingsStatus / applySettingsState / applySettingsPathPicked / applyThinkingLevels / enterSettingsRoute / exitSettingsRoute 七符号加 `export` 前缀 | export 前缀 ✅ |
| +6 行尾部 | 空行 + revoke 转发函数（2 行注记 + 3 行函数体） | 文档化接线 ✅ |

**main.ts 结构重建（穷尽枚举）**：基线删三段（高位于序删除避免错位）= 2606 行；与现文 diff = **+23 / −6 / 9 hunk**——每一条逐行判读：import 块 11 行、`export` 前缀替换 5 处（messagesWrapEl/inputEl/newBtn/isRunning/post）、seam 归因注记 6 行（会话位 2+1 空行、设置位 2+1 空行）、revoke 调用替换 1 处（`settingsPendingWriteKey = null;` → `revokeSettingsPendingWriteKey();`）。**净增 23−6 = 17 行，全部为接线/归因，零语义代码改动。**

> 结论：三文件搬运面与基线三段**逐字节一致**（export/import 接线与文档化白名单外零差异，python difflib 亲证）；main.ts 留存面改动穷尽枚举为零语义。unavoidable 引用调整恰 1 处（revoke 转发，语义零变更——见 2.3 写单源核证）。

### 2.3 循环引用接线亲读（ES 惰性求值链安全性）

- 模块求值链：入口 main.ts → 先求值 settingsScreen.ts（其 `import … from "../main"` 循环回指未完成命名空间，**但其顶层语句零触碰 main 绑定**——顶层全为本域 DOM 构建/监听注册）→ sessionsMenu.ts（同理）→ main.ts 体执行。
- 亲证 grep 列 0 缩进（顶层）零命中：两模块对 `post(`/`inputEl`/`messagesWrapEl`/`isRunning`/`newBtn` 的全部引用均在函数体或事件回调内（settingsScreen :177/:370/:543/:550/:591/:601/:602/:610；sessionsMenu 同口径）——惰性求值，运行时绑定已初始化。
- main.ts 对两模块 10 个导入符号的全部消费点均在函数体内（showToast :658 / ⚙ 路由 :1352-1353 / handleHostMessage :2443-2580）。
- `settingsRouteActive`（可变 let 活绑定）：**写单源** settingsScreen.ts:589（函数体内）；main.ts 仅读（:658/:1352/:2467，ES 活绑定读取语义成立）。
- 执行序等价：`settingsScreenEl` 追加 `#chat-main` 唯一动态子节点（settingsScreen.ts:469 ≡ 基线 main.ts:2791 逐字节同句），末位不变；document click/keydown 监听族互相独立零序敏。
- 三重亲证：tsc strict 0 + esbuild iife 打包绿 + 运行时门禁绿（§1/§2.4）。

### 2.4 运行时等价（最强信号）

`test/integration/ui-golden-dom.test.ts` beforeAll 经 `node esbuild.mjs` 子进程**从当前源码重建 bundle**（亲读测试代码 :66-70 证实），再于 jsdom 原样 eval——核验时先行 `rm media/main.js` 亲证其自建（删除产物后仍 10/10 绿；media/main.js 为 gitignore 本地产物亲证）；bundle 内两模块代码在位（applySessionsSnapshot/settingsScreenEl 9 处命中）。**拆分后 webview 消息路由→DOM 终态逐断言绿 = 运行时行为不变最强信号。**

## §3 阈值复测（Issue #113 四条判据对照）

| 判据（Issue #113 原文口径） | 现值（亲测） | 判定 |
|---|---|---|
| ① 行数（单文件 >3000，可执行清障项） | main.ts **2623 < 3000**（余量 377）；styles.css 2963 < 3000（未越线，豁免裁决实证 = 逐字节未动 §2.1）；chatPanel.ts 745（不在清单，豁免 §5.2） | ✅ **清障完成** |
| ② 增速（单日 >300） | git 历史亲测：2026-12-22 单日 3141→3469 = **+328**（与 Issue 正文「单日 +328 历轮最大增速」逐值吻合）；交付日 2026-12-23 净 **−865**（3488→2623） | ✅ 无新增越线（当日净减） |
| ③ 同构重实现簇（弹层五簇 ~970） | **未处置——研发留痕如实豁免**（TASK-066 §5.3：去重 = 行为面改写，与纯搬运批纪律冲突，留后续独立批）；四簇仍驻 main.ts（sendModeMenuEl/modelMenuEl/fileMenu/CommandMenuState 亲证在位） | ⚠️ 诚实留痕（非本批契约） |
| ④ 双巨族（设置 ~610 + 会话） | 设置屏域 → settingsScreen.ts 625；会话域 → sessionsMenu.ts 280（:214-226+:2942-3199 全套）——两域独立文件 | ✅ |

Issue #113 修复方向四项对照：设置面板独立文件 ✅ / 会话面板独立文件 ✅ / 工具卡家族归 render/ ✅（已在位零动作亲证：toolcard 66 处全在 webview/render/messages.ts，main.ts 0 处）/ 弹层基类提取 ⚠️ 留后续批（留痕在案，非静默漏项）。

## §4 锚迁移判读（diff 亲读）

| 类别 | 文件 | diff 亲读 | 判定 |
|---|---|---|---|
| 正锚路径替换 ×4 | session-header-dropdown.test.ts ×1 | `post({ kind: "switch_session", … })` 断言**内容逐字节原样**，仅 read 源 main.ts → sessionsMenu.ts（new_session 钮单源仍锚 main.ts 不动，亲读 diff 确认） | ✅ 零语义改动 |
| 正锚路径替换 ×4 | visual-motion.test.ts ×3 | `settings-head-btn`/`settings-browse-btn`/`settings-stepper-btn` 三字面断言内容原样，read 路径换源 | ✅ 零语义改动 |
| 负向扫描扩面 ×3 | session-header-dropdown（session-sidebar 全源 3→5 文件；420px/matchMedia/sidebarCollapsed/sidebarUserToggled 1→3 文件） | 扫描面**只增不减**（+两新模块源），归因注记随处置点在案 | ✅ 加固（零放宽） |
| 负向扫描扩面 ×1 | toolcards-batchC（emoji 六容 3→5 文件） | 同上 | ✅ 加固 |
| 等价性锚 ×3（新门禁） | webview-split-guard.test.ts（89 行新文件） | ① 阈值 3000 字面 pin / ② 守恒 3528 + 三文件逐个 pin / ③ 域单驻 12 锚串（设置 7 + 会话 5）× 三文件交叉 not.toContain + 接线在位锚 3 串——P-18 纪律亲读成立（字面 pin，不 import 被测实现） | ✅ 判别力经 §5 变异亲证 |

**对抗验证（重锚面最小性宣称独立复现）**：将三份测试文件回退基线版（`git show 541bf2b^:test/…`）+ 删除新门禁，对拆分后源码全量跑 unit → **929/931，恰 2 文件 2 用例红**（visual-motion focus-fill 面 = 3 断言所在用例；session-header-dropdown 协议三通道面 = 1 断言所在用例）——与 TASK-066 §4「全量跑亲测 929/931 → 重锚后 934/934（= 931+3）」**逐值独立复现**；且旧负向扫描在窄面上仍绿（扩面为主动加固而非被迫迁移），重锚归因宣称成立。测试文件还原后 934/934 复绿。

## §5 变异自证（/tmp 备份 → 改 → 跑 → 还原，逐轮 sha256 核证；克隆内 git status 全程 0 污染）

| # | 变异 | 形态（亲做） | 红面（亲跑） | 还原核证 |
|---|---|---|---|---|
| A | 研发复现：去模块 import | main.ts 删 `import { applySessionsSnapshot, renderSessions } from "./main/sessionsMenu";` | **tsc TS2304 ×2**（renderSessions :2442 / applySessionsSnapshot :2563——与研发自述逐条吻合）；split-guard ②③ 红；session-header-dropdown 运行时族 **22 红/2 文件** | sha256 `da91da9c` 复绿 ✓ |
| B | 研发复现：回拼一个域 | sessionsMenu.ts 全量回拼 main.ts 尾（2623→2904 行） | **split-guard ②+③ 双红**（守恒 + 域单驻——行为不变但锚红，与自述吻合） | sha256 `da91da9c` ✓ |
| C | 研发复现：模块内删域块 | settingsScreen.ts 删 `applySettingsState` 函数体（−22 行 → 603） | **split-guard ②+③ 红 + tsc TS2305**（main.ts:23 导入成员缺失——较研发自述多一面，更强） | sha256 `4065de2b` ✓ |
| D | **自创**：平衡走私 | settingsScreen −1 行（纯注记行）+ main.ts +1 行（注记行）——**总和 3528 保持、tsc 0、行为零变** | **split-guard ② 红**（三文件逐个 pin 捕获——总和守恒不护逐文件面，锚设计纵深实证） | 双 sha256 ✓ |
| E | **自创**：域锚复制 | main.ts 尾追加 `selectSessionRow` 空函数体锚串（零行为变更、tsc 0） | **split-guard ②+③ 红**（域单驻 not.toContain 面捕获复制） | sha256 `da91da9c` ✓ |

全部 5 轮（研发 3 复现 + 自创 2）红捕获；还原后全量复跑 **982/982 绿**，git status --porcelain = 0。

## §6 对抗回归（定向 + 裸跑）

- 定向链：webview-split-guard + session-header-dropdown + webview-settings-screen + webview-settings-controls + visual-motion + toolcards-batchC + host-settings + host-settings-controls = **8 文件 / 182 用例全绿**
- 裸跑全量：**75 文件 / 982 用例两度同值全绿**（门禁轮 + 变异还原轮）
- 交叠面零触碰亲证：src/panel/chatPanel.ts（745 行未动）、webview/render/**、esbuild.mjs、styles.css（sha256 全等）——交付 diff 文件清单恰 8 件（1 台账 + 4 测试 + 3 webview），全部在 TASK-066 §9 声明写域内，零越界。

## §7 P-08（外部漂移观察）

- `npm view`/registry latest：`@earendil-works/pi-coding-agent` = **1.11.0**（registry npmjs.org 直查亲测）；在册 lock/package.json = **1.8.0**——与上轮观察口径一致，无新跳变；audit 双口径 0（§1）。

## §8 过程事件核查（TASK-066 §7.1 诚实留痕验证）

§7.1 自述：变异 A 还原阶段误用 `git checkout -- webview/main.ts` 致拆分态回退，经 /tmp 副本 + sha256 逐字节重建恢复（da91da9c…）。零残留独立核证：

- 主仓 /data/workspace/Sdysyhj（只读亲查）：HEAD = 541bf2b（main 分支），`git status --porcelain` 空、`git stash list` 0 条、reflog 近 10 条全为 commit（无 checkout/reset/恢复残迹——`git checkout -- <file>` 本不写 reflog，残留风险面在工作树与未提交态，两者均净）；
- 交付态三文件 sha256 与 TASK-066 §8 指纹逐值一致（da91da9c/4065de2b/296b21bf）——误用事件的「逐字节一致恢复」宣称获独立旁证；
- ready-for-verify-r21 = 主仓 annotated tag（1850077b → commit 541bf2b，亲读 tag 对象）；克隆 reflog 仅本核验会话两操作（clone + checkout）。

## §9 纪律自证

- 不采信自述：本报告全部计数/指纹/红面/等价性均为亲跑亲读（研发 3 变异复现、929/931 重锚面、四门禁、四文件 sha256、882 行逐段 diff 全部独立重做）；
- 主仓只读：全程仅 git log/status/reflog/show-ref/cat-file/stash list/rev-parse（零写）；平台零写：Issue #113 仅无 token GET；
- 唯一产物：本报告（/tmp/sdysyhj-verify-r21/repo 为执行克隆，非交付物）；
- 变异纪律：/tmp/sdysyhj-verify-r21/backup 备份三件 + 测试四件，逐轮还原 sha256 核证（见 §5），克隆 git status 全程 0。

---

## §10 总结论

**PASS ✅**

批 #113（541bf2b）交付成立：门禁六面亲复跑全绿且计数与自述逐值吻合（934/48/982/typecheck 0/audit 双 0）；纯搬运等价性独立取证成立——守恒算术自算闭合（3528 = 3488+41−1）、三段 882 行逐字节搬运白名单外零差异（python difflib 全量 hunk 亲读）、main.ts 改动穷尽枚举为零语义、ES 循环引用惰性求值安全（顶层零跨绑定）、ui-golden-dom 自建 bundle 运行时等价绿；main.ts 2623 < 3000 阈值清障达成（styles.css 2963 未越线逐字节未动）；锚迁移 = 4 正锚零语义路径替换 + 3 扫描面加固 + 3 等价性锚，重锚面最小性（929/931）独立复现；5 轮变异（含自创 2）全红捕获、还原零污染；P-08 无新跳变；§7.1 过程事件零残留。弹层基类去重留后续批为诚实留痕（非漏项），不影响本批契约判定。
