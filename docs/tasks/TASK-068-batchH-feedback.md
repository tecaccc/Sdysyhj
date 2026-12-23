# TASK-068 ｜ 批 H：人类实机反馈批（#115 BUG 优先 + #116/#117 feature——sticky 双锚补课 / 用量环缩制+压缩钮迁卡 / 输入框一行基线+拖拽调高）

> 立项：Issue #115（type:bug）+ #116/#117（type:feature）——2026-12-23 人类会话三题反馈（批 H），总调度 f672fa8 接手立项（监测窗到期，BUG 优先）。
> 规格：三 Issue 正文为权威（无 token 公共 GET 复核亲读全文：`curl api.github.com/repos/tecaccc/Sdysyhj/issues/{115,116,117,103}` 四票亲取；#103 正文一并亲读——sticky 双锚须平衡其两原始诉求）。
> 研发：研发 Agent（fresh context）；无 git commit/tag（子代理纪律，总调度统一提交人）；无平台写操作。
> 编号防撞亲证：开工 `grep -rn TASK-068` 全仓零命中（node_modules/.git 剔除）后启用；061~067 已占在案（067 = 会话草稿污染误收件，非正式台账——见 §9 注记）。

---

## §1 #115（BUG）长会话头部/输入区随滚离场 + 空会话输入框悬空——修向与改动

**根因复核**（与 Issue #115 正文一致，亲证代码现状）：v0.1.33 #103 统一滚动容器后 `#messages { flex:1; overflow-y:auto }` 退役、头部/输入区入 `#app-shell` 唯一滚动流，TASK-059 自留痕「头部入流随滚（sticky 二期）」未交付——头部随滚离场（设置钮须滚顶）、输入区在流末（须拉底）、空会话 `#messages` 不撑开（输入区悬页面上部 + 下方死白）。

**修向**（Issue #115 建议方案采信——正文自证「已真浏览器验证通过」；#103 语义平衡 = 唯一滚动容器保持 + 流内 sticky 双锚，非回退双区布局）：

| 改动 | 文件:行 | 内容 |
|---|---|---|
| #header sticky 顶锚 | `webview/styles/styles.css:222-236` | `position: sticky; top: 0; z-index: 30`（实底背景+全宽底边线既有声明天然遮流；#sessions-menu z20 在头部层叠上下文内随浮） |
| #messages 视口填充恢复 | `styles.css:296-314` | `flex: 1` 条件性恢复（**不带 overflow-y**——#103 内滚双退口径不回潮）：短/空会话自由空间由本区吸收 → 输入区结构贴底（悬空面+死白修复）；长会话 min-content 守卫使 flex 无感 |
| #input-area sticky 底锚 | `styles.css:790-813` | `position: sticky; bottom: 0; z-index: 30`（长会话输入框恒可见可达——「拉底才可输入」退役） |
| #chat-main 基系升级 | `styles.css:2130-2155` | `flex: 1` → `flex: 1 0 auto` + `min-height: 0` → `min-height: 100vh`——**sticky 含块陷阱**（Issue #115 实现坑位 1）：basis 0 锁盒恒 100vh 会截断 sticky 锚定范围（containing block 限制），basis auto + min-height 100vh = 盒随内容高（sticky 范围贯穿全流）+ 短会话视口填充 |

#103 两原始诉求零回退：`#app-shell` 仍唯一滚动容器（overflow-y:auto + scrollbar-gutter:stable + 100vh 原样）、两 col 仍在同一滚动流（有效宽恒等）——layout-chain-guard ①② 全锚重锄亲证。FR-CHAT-09 跟随容器锚（#app-shell）与 40px 阈值零触碰（followState 全绿）。「发送后无反应」按 Issue 判定归观感层症状：输入区恒可见后回声不再推出视口，阈值语义自然恢复（若人类仍复现，按 Issue 再定性条件单独建号——本批不 preempt）。

## §2 #116 用量环缩制 + 一键压缩钮迁用量信息卡

| 改动 | 文件:行 | 内容 |
|---|---|---|
| 环 28×28 → 16×16 | `webview/main.ts:136-141` | width/height 属性 28→16（viewBox 16 盒 1:1，stroke-width 2 有效即 2px——28px 时代 3.5px 粗重感收敛；codicon 同尺寸坐标系；窄面板零收缩口径保持） |
| 命中区 24px | `styles.css:1148-1158` | `.usage-line` 加 `padding: var(--sd-space-xs)`（可视 16 + 上下各 4 = 24——#73 图标钮命中规格同档，环小而可点） |
| 压缩钮迁卡 | `main.ts:183-199`（构造）+ `:1317-1325`（appendUsageCardActions）+ `:1338/1362`（两分支殿后挂载）+ `:528-555`（refreshCompactBtn 三态标签同步） | `#btn-compact` 从底部行 usage-line 旁挂迁入 `#usage-card` 卡尾动作行 `.usage-card-actions`（border-subtle 分隔线 + 卡内密度 6px 字面域）；单例节点随 renderUsageCard 每次重建后重挂复用（监听器/禁用态随节点存活）；图标 12px + 文字标签 `.btn-compact-label`（三态文案随 title/aria 同源同步） |
| 次级钮族形态 | `styles.css:2349-2390` | `--sd-btn-secondary` 实底 + hover `--sd-btn-secondary-hover` + radius-sm + font-medium（.settings-head-btn 同族）；busy 提示色/禁用降权既有语义保持 |

**契约边界零改动**（Issue #116 契约边界条亲证）：request_compact RPC 通道 / compaction toast 联动 / busy·running·error 四路径 / usage_info 数据源与三档变色——webview-batch-b B-⑧ 全套重锚后全绿（DOM 挂载以开卡为前提 = ensureUsageCardOpen 模式）。chatPanel 模板零改动（写域纪律——压缩钮仍 webview 层手术创建）。

## §3 #117 输入框默认一行 + 手动拖拽调高（静止高度地板模型）

| 改动 | 文件:行 | 内容 |
|---|---|---|
| 高度模型 JS 单源 | `main.ts:849-909` | `autoGrowInput` = `clamp(max(内容高, 静止高), 一行基线, 上限)`；五函数：oneLineHeightPx（computed 行高+内距即时读，字号热更后自动重测）/ inputMaxHeightPx（`max(176, 视口 60%)`——#48 176px 上限语义保留为下限档）/ clampInputHeight（双向 clamp+取整）/ inputRestHeightPx（消费面统一 clamp）/ currentInputHeightPx |
| 静止高持久化 | `main.ts:89`（状态）+ `:1040-1048`（setState 载荷 inputRestHeight）+ `:2729-2737`（getState 恢复，正数形状校验） | null = 一行基线默认态；随队列/草稿同器（getState/setState）；面板重载偏好保持 |
| 拖拽把手 + 接线 | `main.ts:911-966`（DOM+接线）+ `styles.css:878-909`（.input-resizer/.input-resizer-grip/body.input-resizing 三规则） | 壳顶 8px 全宽命中条（ns-resize + touch-action:none）；**window 级 pointermove/pointerup 接线（不用 setPointerCapture）**——jsdom 无 PointerEvent 构造器，MouseEvent 载体同型触发（可测性关键决策，Issue 规格原文采信）；上拽增高/下拽收低双向 clamp；双击复位一行基线并持久化 null；拖拽期 body 类禁选区；拖前收 cmd/file 弹层 |
| CSS 契约改版 | `styles.css:843-870` | `#input` min-height 44px → `calc(var(--sd-leading-ui) * 1em + 8px)`（一行推导式，脚本未跑前兜底）；max-height 176px → `none`（CSS 上限与拖拽高截顶冲突退役——上限单源 JS）；overflow-y:auto 内滚保持（#48 语义） |
| boot 归一 + 字号联动 | `main.ts:2762`（boot autoGrowInput——模板 rows=2 两行初值收敛为地板高）+ `:85`（applyFontScaleConfig 尾 autoGrowInput——#106 字号热更后 computed 即时重测） | 首帧即正确高；偏好/基线随字阶动态重校 |

#48 自动增高/内滚语义零回退：多行输入随内容增高（内容超静止高随内容）、清空回落（静止高地板）、超上限内滚——input-area.test ③ 重锚用例 + input-resize.test ① 双面锚定。

## §4 锚面重锚与新增测试（10 文件重锚 + 1 新增）

| 测试文件 | 处置 |
|---|---|
| test/unit/layout-chain-guard.test.ts | ①② 全锚重锄（#115）：#chat-main flex/min-height 双升级锄 + 旧值回退锄；#messages flex:1 恢复锚 + 内滚退役锄保持；#input-area sticky 底锚 + fixed/absolute 回退锄；**新增** #header sticky 顶锚例（z-30/实底/底边线遮流条件）；② computed 声明锚 768px/flex-grow 1/双 sticky |
| test/unit/input-area.test.ts | ③④ 重锚（#117）：autoGrow 地板模型（boot 高自参照锚——jsdom 无布局，地板值环境确定不与实现常量耦合）+ CSS 契约一行推导式/max-height:none + 旧值双退役锄 |
| test/unit/send-rearrange.test.ts | ⑤ min-height 锚 44px → 一行推导式（#117） |
| test/unit/usage-ring.test.ts | ① 16×16 字面锚（#116）+ ⑥ B-⑧ 迁卡（宿卡 .usage-card-actions + 旁挂退役锄 + 开/收卡重挂闭环） |
| test/unit/usage-row-rich.test.ts | ① 底行零 btn-compact 直驻 + usage-line 紧邻位 spacer（#116）+ ⑤ 16×16 + padding 命中区 |
| test/unit/visual-color-weight.test.ts | hover-fill 17→16（#116：#btn-compact:hover 迁次级钮族 hover 面——清单剔除 + 计数双锚） |
| test/unit/visual-spacing.test.ts | 算术 xs 73→75 / sm 34→35（#116：.usage-line padding xs +1 + 迁卡钮 gap/padding 净 xs+1 sm+1；对读总量 109→112） |
| test/unit/visual-typography.test.ts | medium 字重 9→10（#116：迁卡钮文字标签入族 + 代表锚） |
| test/unit/webview-batch-b.test.ts | B-⑧ 全套重锚（#116）：ensureUsageCardOpen 挂载前提 + 图标+标签双承载 + 三态标签同步 + 次级钮族 CSS 契约 |
| test/unit/webview-split-guard.test.ts | 行数 pin 2623→2764（守恒 3528→3669，+141 本批合法演化净增——逐项归因见测试内注记） |
| **test/unit/input-resize.test.ts（新）** | 9 用例四域（#117）：①一行基线/boot 归一/地板语义 ②拖拽实时应答+clamp 夹逼+禁选区类+双击复位 ③持久化闭环（载荷/恢复源锚）④CSS 契约+上限单源 JS 锚 |

断言语义零放宽：全部重锚只改判据值/归因注记，退役锄只增不减（旧形态回退即红）；负向扫描面零缩减。

## §5 P-10 变异自证（≥1/项达标：7 轮演练，全红亲证；/tmp 备份→变异→定向跑→还原，零仓库污染）

| 变异 | 项 | 形态 | 红面（亲跑） |
|---|---|---|---|
| MUT-1 | #115 | `#chat-main` 回退锁盒（flex:1 basis 0 + min-height:0） | layout-chain-guard ① ② 双红（flex 锚/min-height 768px 锚） |
| MUT-2 | #115 | `#input-area` 去 sticky 三声明 | layout-chain-guard ① sticky 底锚 + ② computed 声明锚红 |
| MUT-3 | #116 | 环 width/height 回退 28×28 | usage-ring ① + usage-row-rich ⑤ 红（属性字面锚） |
| MUT-4 | #116 | 压缩钮回退旁挂（复活 usageEl.after） | usage-row-rich ① 红（底行零直驻退役锚） |
| MUT-5 | #117 | autoGrowInput 去地板（去 max(content, rest)） | **首轮逃逸（9/9 绿）→ 用例补强后红**（见 §5.1） |
| MUT-6 | #117 | clampInputHeight 恒返入参 | input-resize ①上限内滚 + ②夹逼双红 |
| MUT-7 | #117 | persistComposerState 去 inputRestHeight 载荷 | input-resize ② 持久化 + ③ 闭环源锚三例红 |

### §5.1 MUT-5 逃逸与补强（诚实留痕）

变异 5 首跑 9/9 全绿——用例缺口：默认态 rest=null 时 clamp 地板与 max(content, rest) 恒等值（jsdom 无布局，clamp(0) 与 clamp(max(0, oneLine)) 同落一行基线），「内容回落后不跌破拖拽偏好」的 rest ≠ null 面无锚。处置：input-resize.test ② up 落定持久化断言后**补强**——拖拽设定非默认静止高后 mockScrollHeight(0) + typeText 断言高度保持落定值（去地板变异即红，复跑 1 failed 亲证）。教训入册：地板类断言须覆盖「偏好已设」分支，仅默认态断言对地板语义恒真。

还原核证：/tmp/sdy-mut 副本回拷，全量 68 文件 944 用例复绿 + sha256 复算（main.ts `afe865ca60a47928` / styles.css `b25c3228c7a897e7`）零残余。

## §6 全量门禁（同值绿——批前后对照）

| 门禁 | 批前基线 | 批后现值 |
|---|---|---|
| `npx tsc --noEmit` | 绿（0 错） | 绿（0 错） |
| `npx vitest run test/unit` | 67 文件 / 934 用例 | **68 文件 / 944 用例**（+1 文件 = input-resize；+10 例 = 新门禁 1 + input-resize 9；既有例零放宽全绿） |
| `npx vitest run test/integration` | 8 文件 / 48 用例 | **8 文件 / 48 用例**（ui-golden-dom/user-echo/pi-bridge 全绿——#115「发送后无反应」DOM 链路健康面回归维持） |
| `node esbuild.mjs` | 双 bundle | 双 bundle 绿（webview bundle 含新 DOM/监听面） |

门禁快照补充：`[pi-peer-version]` 黄线为既有预警（非本批引入，人类裁决口径维持）；npm audit 本批未触依赖零改动面。

## §7 行级 diff 自证（§4.3 第 11 条——ledger 行锚声明）

- **本批 docs/tasks/TASK-002-issue-patrol.md 分诊台账：零触碰**（总调度写域——研发禁写；#115~#117 in-progress 行由立项 commit f672fa8 在案，收件回写归总调度）。
- 实现行锚索引（供审查逐行核对，均为本批新增/改写行）：styles.css `:222-236`（header sticky）/`:296-314`（messages flex）/`:790-813`（input-area sticky）/`:843-870`（input 高度契约）/`:878-909`（resizer 三规则）/`:1148-1158`（usage-line padding）/`:2130-2155`（chat-main 基系）/`:2349-2390`（actions+compact）；main.ts `:85-89`/`:136-141`/`:183-199`/`:528-555`/`:849-909`/`:911-966`/`:1040-1048`/`:1317-1362`/`:2729-2737`/`:2762`。
- `git diff --name-only` 亲核恰 13 路径（11 改 + 1 新测试 + 本任务单），`git status --short` 零 staged。

## §8 真机/浏览器 MANUAL 项留痕（jsdom 不可见面）

- sticky 锚定**行为面**（任意滚动位设置钮/输入区恒可达的几何断言、空会话输入区贴底像素、双锚层叠观感）——jsdom 无滚动引擎，本批锚定 = 声明锚（position/top/bottom/z-index + computed）；Issue #115 验收口径 1/2 为真浏览器几何断言项，**建议核验轮以 Playwright 真机复测**（调研素材 browser-verify-scripts/final-verify.mjs 可复跑，执行机本地 /tmp/sdysyhj-batchH-material/）。
- 拖拽把手手感（指针捕获实时应答/亚像素抖动）、环 16px 观感、卡尾动作行视觉密度——同属 MANUAL 面，自动兜底 = 本批 CSS 契约锚 + DOM 行为锚。

## §9 写域自检声明

- 写权限面 = `webview/styles/styles.css`、`webview/main.ts`、`test/unit/**`（10 文件重锚 + 1 新增）、`docs/tasks/TASK-068-batchH-feedback.md`（本单）——恰授权清单，零越界（src/panel/chatPanel.ts / src/util/config.ts / src/extension.ts / package.json 零触碰——#117 偏好持久化走既有 webview getState/setState 器，未新增 contributes 配置项；协议域/hostActions/render 消息域零触碰）。
- 无 git commit/tag/branch/stash（git 只读自检用：status/diff/log）；无平台写操作（三 Issue + #103 无 token 公共 GET 只读复核）。
- P-11 并行在途探测：开工 + 任务单落笔前双探（HEAD f672fa8 稳定、目标文件 mtime/指纹 vs 缓存零漂移、TASK-068 编号 grep 零命中）；TASK-067-batchH-human-feedback.md 为会话草稿污染误收件（a819a1f 误收、巡检 checkout 归位），本批不将其视作正式批 H 台账、不改动不删除（处置归总调度）。
- 预算内完成三 Issue 全量（#115 BUG 优先次序履行：先 CSS 双锚 + 重锚，后 #116/#117）；零断点、零中断。
