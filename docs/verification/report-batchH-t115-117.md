# 批 H 独立核验报告——dd33ee7（#115 / #116 / #117，TASK-068）

## 0. 证据头（核验环境与口径）

- 核验人：独立核验 Agent（研发规范「测试 Agent·核验阶段」，fresh context；与研发/总调度会话零共享）。
- 核验对象：交付提交 `dd33ee7`（`feat(ui): #115/#116/#117——批 H 人类反馈批(TASK-068)`），基线 `dd33ee7^`。
- 执行环境：主仓 `/data/workspace/Sdysyhj` 只读未触碰（零写入亲证）；执行于 `/tmp/sdysyhj-verify-r22/repo`（`git clone --no-hardlinks` 克隆）；`git checkout ready-for-verify-r22` 后 `git status --porcelain` 空（亲证，HEAD = dd33ee7）。依赖 `npm ci --prefer-offline --no-audit --no-fund` 一次成功（193 packages，无回退拷贝）。
- 权威规格：Issue #115 / #116 / #117 正文均以无 token 公共 GET 亲取全文（`api.github.com/repos/tecaccc/Sdysyhj/issues/{115,116,117}`，6–7 KB JSON 各票落盘 `/tmp/sdysyhj-verify-r22/issue-*.json`）。TASK-068 仅作研发裁决只读参考（流内 sticky 双锚采 Issue 建议方案、MUT-5 逃逸补强留痕——两处均独立复核，见 §3/§4）。
- 纪律：不采信研发自述——TASK-068 计数、commit 报文、本简报计数一律当宣称，全部命令亲跑、锚点亲读（下文全量）。平台写操作零次（无 token 公共只读 GET 之外无任何 GitHub 调用）。唯一正式产物 = 本报告。
- 污染件注记：`docs/tasks/TASK-067-batchH-human-feedback.md` 随 tag 在树（引入 = a819a1f）——纯 docs 非代码面，按简报口径忽略不动。

---

## 1. 门禁亲复跑（宣称 68 文件 944 / 48 / 双 bundle / audit 0——实测同值）

| 门禁 | 命令（亲跑） | 实测结果 | 与宣称对照 |
|---|---|---|---|
| typecheck | `npx tsc --noEmit` | 0 错误（exit 0） | 同宣称「绿 0 错」✓ |
| unit | `npx vitest run test/unit` | **68 文件 / 944 用例全绿**（24.84s） | 同宣称 ✓ |
| integration | `npx vitest run test/integration` | **8 文件 / 48 用例全绿**（5.26s） | 同宣称 ✓ |
| 裸跑 | `npx vitest run`（无路径过滤） | 76 文件 / 992 用例全绿（= 68+8 / 944+48，无孤儿测试面） | 宣称未列裸跑值，实测自洽 ✓ |
| build | `node esbuild.mjs` | 双 bundle 绿（`dist/extension.js` 130 KB + `media/main.js`/`main.css`），exit 0 | 同宣称「双 bundle」✓ |
| audit（口径一） | `npm audit --omit=dev` | found 0 vulnerabilities | 同宣称 ✓ |
| audit（口径二） | `npm audit` | found 0 vulnerabilities | 同宣称 ✓ |

---

## 2. 逐 Issue 独立取证（全部锚点亲读源码，非转述）

### 2.1 #115（BUG）长会话头部/输入区随滚离场——流内 sticky 双锚

亲读 `webview/styles/styles.css` / `webview/main.ts` / `src/panel/chatPanel.ts`：

| 验收锚 | 亲读证据 | 判定 |
|---|---|---|
| #header sticky 顶锚 | `#header { position: sticky; top: 0; z-index: 30; }`（实底 `background: var(--sd-bg)` + 全宽 `border-bottom: 1px solid var(--sd-border)` 既有声明天然遮流；styles.css #header 规则体亲读） | ✓ 在位 |
| #input-area sticky 底锚 | `#input-area { position: sticky; bottom: 0; z-index: 30; }`（实底背景 + `border-top` 全宽顶边线遮流条件同满足） | ✓ 在位 |
| **#103 唯一滚动容器保持不回退** | `#app-shell` 规则体亲读：`overflow-y: auto; scrollbar-gutter: stable; height: 100vh` 三件套原样在位——非回退双区布局（头部/输入区仍流内 sticky，非 fixed 双段） | ✓ 亲证不回退 |
| sticky 含块陷阱修正 | `#chat-main { flex: 1 0 auto; min-width: 0; min-height: 100vh; display: flex; flex-direction: column; }`——basis 0 锁盒（恒 100vh 截断 sticky 锚定范围）规避亲读，注释含完整归因链 | ✓ 在位 |
| #messages flex:1 条件恢复（无 overflow 配对） | `#messages { padding: var(--sd-gap); flex: 1; }`——规则体**无 overflow-y**（#103 内滚双退口径不回潮）；长会话 min-content 守卫下 flex 无感 | ✓ 亲证 |
| 空会话输入贴底结构锚 | 模板结构亲读（chatPanel.ts）：`#app-shell > #chat-main > (#header + #messages + footer#input-area)`——短/空会话自由空间由 `#messages flex:1` 吸收，`#chat-main` min-height:100vh 保底 → 输入区**结构上**贴视口底（悬空 + 死白派生面修复） | ✓ 结构成立 |
| #103 两原始诉求零回退 | 唯一滚动容器 + gutter 亲读（上行）；`#settings-screen` 内层滚动退役锄保持（layout-chain-guard 亲跑绿）；两列同滚动流（有效宽恒等前提）保持 | ✓ |
| FR-CHAT-09 跟随语义 | 跟随容器锚 `#app-shell`（shellScrollEl）零改动（main.ts 亲读，本批 diff 零触碰跟随域） | ✓ |

修向符合 Issue #115 建议方案（「已真浏览器验证通过」，研发采信 Issue 建议而非回退双区——与 TASK-068 §1 裁决一致，方向合规）。

### 2.2 #116 用量区改版——环 16×16 + 压缩钮迁卡

| 验收锚 | 亲读证据 | 判定 |
|---|---|---|
| 环 28→16（SVG 链适配） | `main.ts` 圆环构造亲读：`viewBox="0 0 16 16"`、`width="16"`、`height="16"`、双 circle `cx=8 cy=8 r=7`；CSS `.usage-ring-track/.usage-ring-fill { stroke-width: 2 }`——16 盒 1:1 渲染 = 有效描边 2px（28px 时代 1.75 倍 = 3.5px 粗重感收敛，Issue 现状口径吻合） | ✓ |
| dashoffset 链适配 16 | `pathLength="100"` 周长归一 + `stroke-dasharray: 100` + `stroke-dashoffset = 100 - clamp(percent,0,100)`（main.ts:1398 亲读）——归一链与渲染尺寸解耦，缩制零适配负担；构造即 `dashoffset=100` 空态 | ✓ |
| 命中区 24px（padding 锚） | `.usage-line { padding: var(--sd-space-xs) }` + `--sd-space-xs: 4px`（styles.css :56 亲读）→ 16 + 上下 4 = 24px | ✓ |
| 压缩钮迁卡（单例重挂） | `#btn-compact` 模块级单例构造（图标 12px + `.btn-compact-label` 文字标签）；`appendUsageCardActions()` 造 `.usage-card-actions`（`border-top: 1px solid var(--sd-border-subtle)` 分隔线）append 单例；`renderUsageCard()` **两分支**（有明细/无明细）同源殿后调用——innerHTML 清场仅解挂不灭活，监听器/禁用态随节点存活 | ✓ |
| 三态标签 | `refreshCompactBtn()` 亲读：busy（`上下文压缩中…` + disabled + `.compacting`）/ running（`运行中不可压缩` + disabled）/ 常态（`压缩上下文`）——title/aria/label 三面同源同步 | ✓ |
| 次级钮族形态 | `#btn-compact { background: var(--sd-btn-secondary); border-radius: var(--sd-radius-sm); font-weight: var(--sd-font-medium) }` + `:hover` = `--sd-btn-secondary-hover`（styles.css 亲读） | ✓ |
| 契约边界零改动 | 点击仍 `post({ kind: "request_compact" })`（main.ts:1478 亲读，卡内点击不触发收卡——handleUsageCardDismiss 卡内不收口径既有）；request_compact 通道 / toast 联动 / busy·running·error 四路径零触碰（协议域 diff = 0，见 §2.4）；#79 卡结构（renderUsageCard 明细行族）零回退——usage-detail-card 定向复跑绿 | ✓ |
| 底行零直驻残留 | 底行 DOM 序亲证：`#btn-compact` 不在 `#input-bottom`（测试锄 `idx("btn-compact") === -1` + `usage-line` 紧邻位 = `input-bottom-spacer`，usage-row-rich ① 亲跑绿） | ✓ |

### 2.3 #117 输入框一行基线 + 拖拽调高（静止高度地板模型）

| 验收锚 | 亲读证据 | 判定 |
|---|---|---|
| clamp 单源 JS | `autoGrowInput()`：`style.height = clampInputHeight(Math.max(contentHeight, inputRestHeightPx()))`；`clampInputHeight = min(max(round(px), oneLineHeightPx()), inputMaxHeightPx())`——目标高 = clamp(max(内容高, 静止高), 一行基线, 上限) 与 Issue 高度模型逐字吻合 | ✓ |
| 上限 max(176, 视口 60%) | `inputMaxHeightPx() = Math.max(176, Math.round(shellScrollEl.clientHeight * 0.6))`——#48 的 176px 语义保留为下限档 | ✓ |
| 一行基线即时读 | `oneLineHeightPx()`：computed lineHeight + 垂直内距（jsdom 兕底 20px）——字号热更后自动重测 | ✓ |
| CSS 契约改版 | `#input { min-height: calc(var(--sd-leading-ui) * 1em + 8px); max-height: none; overflow-y: auto; resize: none }`——176px CSS 上限退役（与拖拽高截顶冲突），min-height 一行推导式兜底，内滚保持 | ✓ |
| 拖拽把手 + window 级接线 | `.input-resizer`：壳顶 8px 全宽命中条（`cursor: ns-resize; touch-action: none`，把手三横条 muted 常显 hover 转全 fg）；`pointerdown` 挂 `window.addEventListener("pointermove"/"pointerup")`——**无 setPointerCapture**（jsdom 可测性决策亲读）；拖前收 cmd/file 弹层 | ✓ |
| 双击复位 | `dblclick` → `inputRestHeight = null; autoGrowInput(); persistComposerState()` | ✓ |
| 禁选区类 | 拖拽期 `body.input-resizing`（`user-select: none`）开合 | ✓ |
| 偏好持久化（config 通道零改动） | `persistComposerState()` 载荷含 `inputRestHeight`（随队列/草稿同器 getState/setState）；boot 恢复块 `typeof saved.inputRestHeight === "number" && > 0` 正数形状校验——**webview 既有状态器复用，contributes/协议域零改动**（package.json / hostActions 零触碰，diff 亲证） | ✓ |
| boot 归一 + 字号联动 | boot 尾 `autoGrowInput()`（模板 rows=2 初值收敛为地板高，`post({kind:"ready"})` 前）；`applyFontScaleConfig()` 尾 `autoGrowInput()`（#106 字号热更即时重测） | ✓ |
| #48 语义零回退 | 多行随内容增高（max 面）/ 清空回落（地板面）/ 超上限内滚（overflow-y:auto + clamp 面）——input-area ③ + input-resize ① 双锚亲跑绿 | ✓ |

### 2.4 协议纪律（零触碰亲证）

```
git diff dd33ee7^..dd33ee7 -- src/panel/messages.ts src/bridge/ src/panel/hostActions.ts webview/render/
→ 0 行（实测）
```
全部改动面 = `webview/main.ts` + `webview/styles/styles.css` + `test/unit/**`（11 改 1 新）+ `docs/tasks/TASK-068-batchH-feedback.md`，`git diff --name-only` 亲核恰 14 路径——与授权写域一致，零越界。

---

## 3. 变异自证（C 阶段——/tmp 备份→变异→定向跑→还原，逐轮 sha256 核证）

备份基线 sha256（变异前）：
`main.ts afe865ca60a47928515e4795745447bbfe9acbceff659cd608234c25fdc875e1` / `styles.css b25c3228c7a897e7030738ee9ae05175c015001e6ee40ccfd35cf0c559037c81`
（与 TASK-068 §5.1 自报指纹一致——属偶合亲证，非采信依据）

| 变异 | 来源 | 形态（亲做） | 实测红面 | 判定 |
|---|---|---|---|---|
| **MUT-5**（必含） | 研发 7 红之一 | `autoGrowInput` 去地板：`Math.max(contentHeight, inputRestHeightPx())` → `contentHeight` | `input-resize.test.ts` **1 failed / 8 passed**——红在 ②「上拽增高」用例的 rest≠null 补强段（拖拽落定后 `mockScrollHeight(0)` + `typeText` 断言高度保持落定值） | ✓ 红——**逃逸面补强验证成立**：研发「首轮逃逸→补强后红」的补强件有效，地板语义「内容回落后不跌破拖拽偏好」被真实锚定 |
| MUT-2 | 研发 7 红之一 | `#input-area` 去 sticky 三声明 | `layout-chain-guard` **2 failed / 5 passed**（① sticky 底锚静态锚 + ② computed 声明锚） | ✓ 红，红面与研发自述一致 |
| MUT-3 | 研发 7 红之一 | 环 width/height 回退 28×28 | `usage-ring` ① + `usage-row-rich` ⑤ **2 failed / 28 passed**（属性字面锚） | ✓ 红，红面与研发自述一致 |
| **MUT-V8**（自创） | 本核验 | `#header` 去 sticky 三声明（研发 7 变异未含 #header 面） | `layout-chain-guard` **2 failed**（新增 #header sticky 顶锚例 + ② computed 声明锚） | ✓ 红——顶锚面独立于研发演练面被守卫 |
| **MUT-V9**（自创） | 本核验 | `#app-shell` 去 `overflow-y: auto`（#103 唯一滚动容器回退——本批最关键「不回退」主张面） | `layout-chain-guard` **2 failed**（① 统一滚动容器三件套锚 + ② computed `overflow-y=auto` 锚） | ✓ 红——#103 唯一滚动容器回退即红，护栏实测有效 |

变异纪律自证：5 轮全部「备份→变异→定向跑→还原→复跑绿」；终态 `sha256sum -c` 双文件成功、`git status --porcelain` 0 行、全量 unit 复跑 68/944 绿——**零仓库污染、零残余**。

计数：研发 7 红复现 3/3 全红（≥3 达标）+ 自创 2 全红（≥1 达标，含 MUT-5 逃逸补强面）——变异自证 5/5 红捕获。

---

## 4. 对抗回归（D 阶段——定向复跑 + 重锚 diff 亲读）

### 4.1 定向复跑（一次亲跑 14 文件）

`layout-chain-guard / input-resize / input-area / usage-ring / usage-row-rich / usage-detail-card / webview-split-guard / session-header-dropdown / visual-typography / visual-spacing / visual-color-weight / messages-visual / merge-send-stop / send-rearrange`

**实测：14 文件 / 221 用例全绿，0 FAIL。**（简报清单 10 项全覆盖 + visual 四件补齐 messages-visual）

### 4.2 重锚 10 文件 diff 亲读——判「精确重锚非放宽」

| 文件 | diff 亲读结论 |
|---|---|
| layout-chain-guard | `flex:1` → `flex:1 0 auto`（更具体）**+ 新增锄** `not /flex:\s*1\s*;/`；`min-height:0` → `100vh` **+ 新增锄**；`#messages` flex:1 转正向锚而 overflow-y:auto 退役锄**保持**（#103 关键守卫未弃）；`#input-area` 入流锄 → sticky 正向锚 + fixed/absolute 锄**保持**；**新增** #header sticky 顶锚整例；computed 三锚 0px→768px / flex-grow 0→1 / sticky×2。**只增不减** ✓ |
| input-area | `min-height:44px` → 推导式 **+ 44px 退役锄**；`max-height:176px` → `none` **+ 176px 退役锄**；清空复位 `auto` → boot 高自参照地板（jsdom 环境确定值，非与实现常量耦合）。**只增不减** ✓ |
| send-rearrange | min-height 锚 44px → 一行推导式（判据同源迁移） ✓ |
| usage-ring | 28→16 字面锚 + B-⑧ 迁卡（宿卡 `.usage-card-actions` 正向锚 + 旁挂退役锄 + 开/收卡重挂闭环） ✓ |
| usage-row-rich | 底行零 btn-compact 直驻锄（`idx=-1`）+ usage-line 紧邻位 = spacer 锚 + 16×16 + padding 命中区 ✓ |
| visual-color-weight | hover-fill 17→16（-1 = 压缩钮迁次级钮族 hover 面，计数双锚同步） ✓ |
| visual-spacing | xs 73→75 / sm 34→35 / 总量 109→112——与 Issue #116 验收口径算术 delta（xs +2、sm +1）**逐值吻合** ✓ |
| visual-typography | medium 9→10（+1 迁卡钮文字标签入族）——与 Issue 口径吻合 ✓ |
| webview-batch-b | B-⑧ 全套重锚：宿卡正向锚 ×2 + 旁挂退役锄 + 标签三态同步 ×3 + 次级钮族 CSS 契约（断言数净增）——**收紧非放宽** ✓ |
| webview-split-guard | 行数 pin 2623→2764 **亲证**（`wc -l` 实测 main.ts=2764 / settingsScreen.ts=625 / sessionsMenu.ts=280，守恒 3669 与断言逐值一致；+141 归因注记在测试内） ✓ |

**判定：10 文件重锚全部为「精确重锚」——旧值锄只增不减、负向扫描面零缩减、无一处判据放宽。**

---

## 5. P-08（依赖上移监测）

| 项 | 实测 |
|---|---|
| registry 最新版 | `npm view @earendil-works/pi-coding-agent version` → **1.11.0**（本窗未跳版，与上轮报告同值） |
| 在册 lock | `package-lock.json` → **1.8.0**（本批零依赖改动亲证——diff 无 package*.json） |
| audit | 双口径 0/0（§1） |

P-08 维持既有黄线口径（lock 1.8.0 / registry 1.11.0 落差 3 个 minor），非本批引入、无安全面（audit 0）。

---

## 6. NFR 留痕（F 阶段——jsdom 不可见面列 MANUAL）

| NFR 项 | 留痕口径 |
|---|---|
| sticky 观感（任意滚动位双锚遮流观感、层叠透视、短会话零滚动差） | **MANUAL**（真机批）——jsdom 无滚动引擎，本批自动锚 = 声明锚 + computed 锚。注记：#115 Issue 本身由 Playwright 真浏览器取证成文、建议方案自证「已真浏览器验证通过」，修向来源信任度较高；研发任务单 §8 建议核验轮以 Playwright 复测（执行机本地素材路径本核验环境不可达，未复跑） |
| 拖拽手感（指针实时应答、亚像素抖动、触摸面） | **MANUAL**（真机批）——自动兜底 = move 期实时应答/双向 clamp/落定持久化 DOM 行为锚（input-resize ② 亲跑绿） |
| 圆环 16px 观感 / 卡尾动作行视觉密度 | **MANUAL**（真机批）——自动兜底 = 16×16 字面锚 + 次级钮族 CSS 契约锚 + 命中区 24px 算术锚 |

---

## 7. 纪律自证 + 总结论

**纪律自证**：
- 主仓 `/data/workspace/Sdysyhj` 全程零写入（只读克隆核验）；执行/变异全在 `/tmp` 克隆内，5 轮变异逐轮还原 + 终态 sha256 复核 + git porcelain 空 + 全量复绿。
- 平台写操作零次（Issue 三票 = 无 token 公共只读 GET；无任何 POST/PATCH）。
- 研发自述零采信：门禁/计数/锚点/变异/重锚全部亲跑亲读（§1–§4 全量为实测记录）；TASK-068 仅作裁决参考且其两处关键留痕（MUT-5 补强、sticky 修向）均经独立复核成立。
- 唯一正式产物 = 本报告 `/tmp/sdysyhj-verify-r22/report-batchH.md`。

**总结论：PASS**

三 Issue 验收口径逐条对上（#115 四条 / #116 三条 / #117 四条——详见 §2 各表）；协议域零触碰亲证；门禁宣称同值（944/48/tsc 0/双 bundle/audit 0×2）；变异 5/5 全红（含 MUT-5 逃逸补强面独立复证）；对抗回归 14 文件 221 例全绿；重锚 10 文件亲读判「精确重锚非放宽」；P-08 黄线维持非本批引入。无 FAIL 项、无阻塞残留——唯一开放面 = §6 三项真机观感 MANUAL（来源信任度注记在案）。
