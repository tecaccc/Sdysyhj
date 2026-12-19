# 核验报告 report-t53-fourstage ｜ #53 四阶段全部（token/hljs + 工具卡 + Composer + 侧栏）+ R-48 修复面 独立核验

> 产出：独立核验 Agent（fresh context，不采信研发自述，全部亲跑/亲读/亲证）｜日期：2026-12-19
> 被测锚点：HEAD = **5571f91a023e22e3773b2389f199b13bc4adf8bc**（工作区 `git status --porcelain` 空，检后复净）
> commits 亲读：阶段一 4e000c3 / a0e423a（docs）、阶段二 df040c8、阶段三 2ffbf54、阶段四+修复 5571f91
> 性质：发版 0.1.19 前置关卡（package.json 现值 0.1.18，CHANGELOG 无 0.1.19 条目——未发版态属实）
> 环境：Node v24.19.0 / npm 11.17.0 / 4 核 Linux；核验窗约 35 分钟；探针全部落 /tmp 且已清理（工作区零污染亲证）
> 权限遵约：仅写本报告；源码零改动（变异演练全部在 /tmp 克隆副本注入，用后删除）；零平台操作

---

## ① 门禁亲复跑（义务 1；全部首跑即绿，零重试）

| 门禁 | 命令 | 结果 | 亲跑证据 |
|---|---|---|---|
| typecheck | `npm run typecheck` | **exit 0**（tsc --noEmit 零输出） | TYPECHECK_EXIT=0 |
| build | `npm run build`（esbuild 双入口） | **exit 0** | media/main.js 606.3kb / main.css 22.1kb 产出 |
| 单测 | `npm run verify:unit` | **28 文件 / 316 用例全绿** exit 0 | Tests 316 passed (316) |
| 集成 | `npm run verify:integration` | **8 文件 / 48 用例全绿** exit 0 | Tests 48 passed (48) |
| 裸跑 | `npx vitest run` | **36 文件 / 364 用例全绿** exit 0 | Tests 364 passed (364)（= 316+48 恰合） |
| audit | `npm audit` + `npm audit --package-lock-only` | 双跑 **found 0 vulnerabilities** exit 0 | 稳态未破 |

计数与任务单申报逐值一致（316/48/364/0）。

## ② 阶段一核验（token 层 + hljs 双主题桥）

- **--sd-\* 43 定义亲数**：`:root` 块内非 hljs 的 `--sd-*:` 定义恰 **43** 条（Issue 清单 20 + 映射层补全 23），逐名清点无重复；`--sd-hljs-*` 14 token 另计（浅色板在 :root，深/高对比度各一板块）。
- **组件规则域零裸色**：组件规则区（:root 与两调色板区之外全文件）grep 亲测 `var(--vscode-` / `#hex` / `rgba(` **零命中**；`box-shadow` 全仓恰 2 处（:692/.cmd-menu、:815/.model-menu）均 `var(--sd-shadow)`。design-tokens.test.ts ①② 断言面与 grep 亲测互恰（tokenZones 白名单 = :root + 两板，判据解耦零 import 实现常量）。
- **hljs 桥**：`github.css` import 全仓 grep **零命中**（退役亲证）；`body.vscode-dark` 14 token（github-dark 11.12.0 逐值）、`body.vscode-high-contrast` 全量定义（fg #ffffff + 其余 = dark 逐 token 等值，**不依赖类共挂**——独立文件等值断言在册）；`pre code.hljs { display:block; overflow-x:auto }` 结构规则承接。
- **markdown 渲染链完整性（删 import 后）**：webview/render/markdown.ts 仍 `import hljs from "highlight.js/lib/common"`，code renderer 产出 `<code class="hljs…">`（marked+DOMPurify 消毒链零改动）；色源已移交 styles.css 桥接节——`.hljs` 基色 + keyword/string/title/attr/comment/name/section/bullet/addition/deletion 类组全走 `--sd-hljs-*`，官方「purposely ignored」组走基色与官方主题同构。`.ts` 源零主题 JS（vscode-light/dark/high-contrast 字样 grep 零命中于 webview/src 代码面）。
- **P-10 变异亲复现（阶段一）**：/tmp 副本删 `body.vscode-dark` 板 → design-tokens **3 红/12 绿**（三态板齐备 / 高对比度=dark 全量 / 深浅值对哨兵）——判别力成立，用后清理。

## ③ 阶段二核验（五类分派 + 分组折叠 + diff 着色行号 + 耗时定格）

- **分派表**（webview/render/messages.ts `buildTypedToolBody` 亲读）：bash（`$` 命令行 + exit 解析「Command exited with code N」→ 非零红徽标/失败标线；success 无该行 → 推断 exit 0；aborted/timeout 零杜撰）/ read（路径 chip + 「N 行」徽标 + 首尾 8 行折叠，>16 折）/ edit·write（args 单源重建行级 diff，`diff-add/diff-del` 走 `--sd-diff-*` token + 行号列，>40 折；原始输出保留佐证行）/ grep·find·ls（pattern/path chip + 命中数徽标）/ 未知与非法 args → 通用兜底（#47 形态零回归）。`toolcard-args`/`toolcard-output` 契约类名保留（FR-CHAT-04 集成锚点在 316 内全绿）。
- **分组折叠**：finalize 一次性 pass；连续 routine（read/grep/find/ls）+ success + 未手动展开 ≥`TOOL_GROUP_MIN_RUN=3` 折「读取 × N」组卡；**错误/中止卡断段**（条件式 + flushRun 亲读）；**手动展开粘滞**（details toggle → userExpanded 粘滞 → expandedToolCallIds 豁免集，finalize 采集）；组内成员卡仍回填 blocks 表（#D-04 迟到状态路由保留）。
- **diff 着色行号**：appendDiffRows 行号列（≤99 窄档/其余宽档右对齐）+ `+/-` 行前缀；styles.css `.diff-add/.diff-del` 亲读 = `var(--sd-diff-add/del-bg/fg)`（阶段一 token 进入消费态）。
- **耗时定格**：500ms interval、终态 frozenMs 定格停表、captureTiming/adoptTiming 跨终稿交接、历史重放 startAt=null 零显示、脱离文档自停表 + 采集即停表双闸。
- **性能红线（流式热路径零触碰）**：`rebuildBody` 调用点仅两处——finalize 与 `setStatus` 的 `if (this.bodyFinalized)` 后置分支；且 rebuildBody 自身 `isTerminalToolStatus` 守卫 running 直返（**双层防线亲证**：我在 /tmp 副本向流式 delta 路径注入 rebuildBody 调用，被内层守卫完全中和，37 用例仍绿——防线是结构性的，非仅调用点纪律）。⑤ 用例断言流式期 `.toolcard-arg-chips/-diff/-bash-cmdline/-group` 全 null（零类型化零分组）；render-budget 4/4 独立门禁在 316 内绿。
- **P-10 变异亲复现（阶段二）**：/tmp 副本分组阈值改 9999（去分组）→ **6 红/27 绿**，与 TASK-030 申报红点 6/33 一致；用后清理。

## ④ 阶段三核验（附件 chip / 粘贴徽标 / pulse dots）+ **R-48 修复面**

- **附件 chip**：`addAttachChip` 按 text 去重（重名去重亲读）；`att-chip-x` × 删除 + 重渲染；`sendInput` chipPrefix 展开为正文前缀行（协议零改动），发送后清列表。
- **粘贴徽标**：`pasteBadgeThreshold` 默认 15；**0 = 关**（early return 亲读 :321）；超阈值 preventDefault 折叠「[粘贴 N 行]」徽标，原文存 attachChips（发送全文单源）；配置送达 = config 载荷可选字段（向后兼容，旧 host 不发 → webview 默认 15），package.json 贡献点 + ui-isolation 六项清单（严格数组等值）在册。
- **R-48/#54 修复亲证（HEAD 源）**：徽标展开 = `insertAtCursor(stored)` 恢复原文入输入框 + `attachChips.findIndex(text===stored)` **撤销 chip 承载** + badge.remove + 重渲染——发送单源 = 输入框，chip 前缀零残留，原文双份根因拔除。修复在 HEAD 5571f91 亲读成立。
- **⚠ 发现 F-1（非阻塞，登记）**：**R-48 修复面零测试覆盖**——我在 /tmp 副本将修复回退（展开不撤 chip）后全量跑 **364/364 仍绿**；粘贴徽标展开路径、附件 chip 增删/重名去重在整套件内无任何行为用例（阶段三测试面仅 ui-isolation 配置清单 +2，与第 45 轮 R-48 立案时「零行为用例佐证」口径一致，**修复 commit 5571f91 未补**）。修复本身正确，但 P1 缺陷的修复无回归锚——后续回退将静默过门禁。建议随 0.1.19 批补行为用例（粘贴 >阈值 → 展开 → 发送断言全文恰一份）。
- 次要残余（边缘）：同文本双次粘贴后展开其一，findIndex 撤首个匹配仍留另一份同文 chip（理论上可再触双份）；badge 元素在 renderAttChips 重渲染时被 innerHTML 清除而 chip 条目保留（发送仍单源全文，纯视觉面）。均为窄边缘，不阻塞。
- **pulse dots**：assistant 构造建 `stream-pulse-dots`（1.4s 动画）；**finalize 清节点置 null 亲读**（messages.ts :822-823）；prefers-reduced-motion 两段降级（cursor+dots、侧栏脉动点）在册。

## ⑤ 阶段四核验（侧栏 + 协议）

- **结构**：getHtml `#app-shell` 行布局 = `#session-sidebar`（role=listbox）+ `#chat-main`（原 header/messages/errors/input-area 节点零改动仅包裹——session-sidebar.test ① 逐 id 断言）；折叠 220px/30px、折叠态条目收缩状态点列；**窄面板种子** `matchMedia("(max-width: 420px)")` + typeof 守卫；用户点击显式锁定。
- **watcher 实时刷新**：第二 SessionFileWatcher 实例 track 会话目录（2500ms 同款口径，随 disposables dispose 回收亲读 :86）；目录事件覆盖外部创建/删除/重命名；**桥事件恰三触发**（session_reset/session_name/external_change），**run_state 不入触发集**（源锚 + 负向断言测试在册——性能红线）。
- **首帧纪律**：ready 链主动推首帧 sessions_list；activeSessionId 启动续接推断 = mostRecentSession，**首个 session_reset 后权威承接、推断停用**（activeSessionAuthoritative 锁存亲读）；**推断窗漂移断点如实登记**（TASK-032 §断点：新建空会话未落盘窗内可短暂指向旧会话 / 无会话工作区首轮推断 null 不高亮——如实申报属实）。
- **状态点三态**：运行中 = 脉动（--sd-warning + 1.4s，置顶分组重排）；完成未读 = 相邻帧 modifiedAt 增长且非当前/**上一帧活动者**（豁免判据亲读）→ 实心 --sd-accent；首帧基线不整列标、新会话首见不标、离列清未读集；**切换双清除**（点击意向即时清 + 权威帧承接清）。
- **切换/QuickPick**：`switch_session` → `guard(() => bridge.switchSession(path))`——与 QuickPick 同一 RPC + **#46 beginSessionOp 防重入通道**（piBridge :487 亲读，三入口同咽喉）；在途重复点击桥吞并（测试以 switchSessionGate 在途窗注入亲证）。**QuickPick 通道保留**：hostActions.ts diff = 0 行，open_history 路由原样（源码锚 + btn-history 点击断言在册）。
- **协议（义务 5）**：**恰两条新 union 成员亲数**——H2W 22→23（+sessions_list）、W2H 16→17（+switch_session）+ `SessionSidebarItem` 接口；diff 逐行核对既有成员零触碰（仅 2 行尾 `;` 换行重排）。注：commit/任务单表述「既有 17 成员」实为 W2H 后值口径（改前 W2H=16/H2W=22，合计 38 既有 kind 全保留）——实质（既有成员零触碰）成立，计数措辞出入不影响验收。
- **P-10 双变异亲复现（阶段四）**：/tmp 副本 ① watcher onExternalChange 置空 → **3 红**（外部创建/删除/重命名）；② buildSessionRow 状态类恒 sidebar-dot → **4 红**；③ 窄面板种子删除 → **2 红**——三变异全红、还原复绿、用后清理，与 TASK-032 申报红点一致。
- **prod-repro-child.js 兑底 dispose**（10 行）：真实宿主生命周期补齐 context.subscriptions 显式 dispose，断言面零改动（diff 亲读）——侧栏 watcher 持活事件循环缺口的配套修复成立。

## ⑥ 对抗审查（交叠面 + 既有测试零弱化 + 断言质量抽查）

- **#48 输入区兼容**：footer 零改动（diff 亲证仅包裹不改内容）；session-sidebar ① 断言 input-shell/btn-send/send-mode 原位 + 侧栏不与输入区互嵌；input-area.test.ts 全量在 316 内绿。
- **#47 头部兼容**：toolcard-head 四段基干（icon/name/summary/status）仍在 headSpans 断言数组中，阶段二仅在右端追加 elapsed 第五段（messages-visual 更新 = 规格交付物，非弱化——四基干逐名仍在）；11/11 绿。
- **#46 防重入**：piBridge sessionOpInFlight 覆盖 newSession/switchSession/reloadHistory 三入口；piBridge.test.ts 零改动（不在四 commit 测试 diff 内）；侧栏点击继承通道 + 吞并用例亲证。
- **既有测试零弱化（全四 commit 测试 diff 逐删除行清点）**：全量删除行仅 5 行——input-area 两处裸 --vscode- 锚平移为 token 锚**且净增一条** #btn-send 零裸引用断言；messages-visual 标题/注释 2 行（headSpans 数组净增成员）；ui-isolation 配置数组 5→6（仍严格等值）。无一处断言强度下降。
- **断言质量抽查**：session-sidebar（真实 ChatPanel + 真实 PiBridge + FakeRpcClient 全链路挂载，20 用例含 #46 在途窗、失败路径、源码锚、CSS 契约）；messages-toolcards（33 用例，setInterval shim 驱动耗时断言、字面量阈值判据解耦）；design-tokens（15 用例，恰一处定义/板间等值/哨兵值对）。P-18 判据解耦抽查合格（零 import 实现常量，420px/2500ms/3/16/40/500 全测试侧字面量）。
- **R-51 死 CSS 清零亲证**：`queue-chip` 在 webview/src/test 全仓 grep **零命中**；5571f91 diff 亲读 = 整块 14 行规则 + 注释删除，无残留半块。
- **R-50 复测**：ui-versions.test.ts 单独跑 8/8 绿（~0.9s，净态）；全量裸跑两轮（13:43 / 变异副本还原轮）均无超时闪红——净态稳定，负载复现面维持 R-50 立案口径（不因本批恶化）。

## ⑦ P-08 对端核对（lock vs registry，义务 7）

| 项 | 值 |
|---|---|
| lock | `@earendil-works/pi-coding-agent` **1.8.0**（package.json + package-lock 一致；npm ls minimatch = 11.0.10 overridden、semver override 生效亲证） |
| registry latest | **1.10.0**（npm view 亲跑；1.9.0 = 2026-12-09、1.9.1 = 12-10、1.10.0 = 12-11 发布） |
| 漂移判定 | 上游领先 lock **2 个 minor**；该漂移**已在册已知**（CHANGELOG 0.1.17 注记「上游 pi@1.10.0 仍锁 7.8.5」亲读）——非新发现，属发版窗升级裁决域（升级走 TASK 流水线，非本核验卡对象） |
| override 出口 | registry 1.10.0 依赖亲查：minimatch **仍 11.0.9**、semver **仍 7.8.5** → 两 override 退休条件**均未开**（维持 11.0.10 / 7.8.6 override 正确，audit 0 佐证） |

## ⑧ 结论

**PASS**——#53 四阶段全部 + R-48/R-51 修复面在 HEAD 5571f91 独立核验通过：

1. 门禁六项亲复跑首跑全绿（typecheck 0 / build 0 / 316 / 48 / 裸跑 364 / audit 双跑 0），计数与申报逐值一致；
2. 四阶段源码级逐项亲读成立，P-10 变异四面独立复现全红（阶段一 3 红 / 阶段二 6 红 / 阶段四 3+4+2 红）+ 流式热路径结构防线亲证；
3. 协议恰两条新成员、既有零触碰；#48/#47/#46 交叠面兼容；既有测试零弱化（全 diff 删除行仅 5 且均平移/净增）；R-51 死 CSS 清零；
4. R-48 修复在 HEAD 亲证正确——**但修复面零测试覆盖（F-1）**，建议 0.1.19 发版窗补粘贴徽标行为用例后再切版；
5. P-08：lock 1.8.0 vs registry 1.10.0 漂移在册已知，override 退休条件未开（维持现状正确），升级裁决留人类/总调度域。

发版 0.1.19 前置关卡：**放行（附 F-1 建议项）**。

### 遗留/观察项

- **F-1（建议随版处置）**：R-48 修复无回归测试——粘贴徽标/附件 chip 整个阶段三交互面零行为用例；回退修复可静默过全部门禁（亲证 364 全绿）。
- **F-2（边缘，登记不阻塞）**：同文本重复粘贴后展开其一，findIndex 撤首个匹配仍留同文 chip（窄边缘双份可能）；badge 元素随 renderAttChips innerHTML 重渲染消失而 chip 条目保留（纯视觉，发送仍单源）。
- **F-3（措辞出入，不影响验收）**：任务单/commit「既有 17 成员」实为 W2H 后值口径（改前 16+22=38 既有 kind 全保留）；「43 定义」亲数恰合。
- **F-4（cosmetic）**：ui-isolation.test.ts:67 用例标题仍书「5 项配置项」而断言 6 项（数组严格等值不受影响）。
- activeSessionId 推断窗漂移、目录 mtime 事件面边界、重命名竞窗等断点：TASK-032 §断点如实登记，核验认可该如实申报口径。
