# TASK-069 ｜ 微批 #118：输入框拖拽把手隐形化（人类观感修订——#117 发版后反馈）

> 立项：Issue #118（人类反馈「文本框上的拖动条改为隐藏式的，鼠标放在边界上就可以拖动，而不是配置了三个横条，太丑了」）——分钟级缺陷修正，规格正文为权威（无 token 公共 GET 复核，任务指令全文转述采信）。
> 研发：研发 Agent（fresh context）；无 git commit；无平台写操作；微批预算 30 分钟。
> 编号防撞亲证：开工 `grep -rn TASK-069` 全仓零命中亲证后启用（TASK-067 为对方预建件在案，068 已占——069 空闲采信）。

---

## §1 修向与改动（最小面抉择）

**#117 实现亲读**：把手 = 纯装饰 DOM（`pointer-events:none` 零功能）+ 两条 CSS 规则（常显三横条 + hover 变色）+ `.input-resizer` 的 flex 居中三件套（display/align-items/justify-content——仅为居中把手）。命中条（壳顶 8px 全宽）与拖拽接线（window 级 move/up）为行为面，Issue #118 只批观感。

**抉择：DOM 退役（非 display:none）**——把手零功能，`display:none` 留死 DOM/死规则/死居中三件套三面残留；DOM 拔除一并移除随行死面，规则域净（退役锄可锚「零规则零节点」强断言）。**边界 hover 通道零新增接线**：`.input-resizer` 既有 `cursor:ns-resize` 即命中条 hover 通道（断点 3 判定：CSS 已命中，无需 JS——cursor 通道在位，拖拽逻辑零改动）。

| 改动 | 文件:行 | 内容 |
|---|---|---|
| 把手 DOM 退役 | `webview/main.ts:916-927` | 删 grip span 创建/挂载 3 行；注释扩 #118 归因（+3 行——2764 行数守恒，split-guard ② pin 不破）；`title` 教学承载保持 |
| 把手 CSS 退役 | `webview/styles/styles.css:878-897` | 删 `.input-resizer-grip` + `.input-resizer:hover .input-resizer-grip` 两规则 + `.input-resizer` 的 flex 居中三件套（死面随行退役）；注释重写 #118 归因；命中条六声明（absolute/top/left/right/height 8px/ns-resize/touch-action）原样保持 |
| 可发现性通道 | 零新增 | 命中条 `cursor:ns-resize`（边界 hover 即拖拽通道）+ `title="拖拽调整输入框高度 · 双击复位"` 既有面——隐形把手唯一视觉/教学承载 |

**零改动面**：拖拽逻辑/监听/clamp/持久化/双击复位（main.ts:929-975 原样）；`body.input-resizing` 禁选区规则；chatPanel 模板；协议域/hostActions/render 消息域；`#input` 高度契约（一行基线推导式/max-height:none）。

## §2 测试（重锚 + 新增 1 例）

| 处置 | test/unit/input-resize.test.ts |
|---|---|
| 重锚 | ④ 首例「把手 token 全引用」两断言（muted 常显 + hover 变色）**退役**（把手存在断言 → 退役断言迁移至新例）；① boot 例「拖拽把手在位」措辞重锚「拖拽命中条在位」（断言语义不变——resizer 命中条在位）；文件头注释补 #118 归因段 |
| **新增** | 「Issue #118 把手退役：三横条 DOM/CSS 双退役锄 + 边界 hover ns-resize 通道保持」：DOM 双退役锄（`.input-resizer-grip` querySelector 零节点 + 命中条零子节点）+ CSS 退役锄（`.input-resizer-grip` 全文零命中）+ 边界通道保持锚（height 8px 边缘带 + cursor ns-resize） |

断言语义零放宽：把手存在断言重锚为退役锄（旧形态回退即红，非删除断言）；拖拽行为面 10 例全锚保持。

## §3 P-10 变异自证（1 轮，全红亲证；/tmp 备份→变异→定向跑→还原，零仓库污染）

| 变异 | 形态 | 红面（亲跑） |
|---|---|---|
| MUT-1 | #118 把手复活（main.ts 重新注入 grip span 三行 DOM） | input-resize 新例红：`#118 三横条把手 DOM 退役: expected <span class="input-resizer-grip"></span> to be null`（1 failed / 9 passed 精确命中） |

还原核证：/tmp 副本回拷，`wc -l` = 2764（split-guard pin 面守恒）+ input-resize 10/10 复绿亲跑。

## §4 全量门禁（亲跑全绿）

| 门禁 | 批前基线（TASK-068 §6） | 批后现值 |
|---|---|---|
| `npm run typecheck` | 绿（0 错） | 绿（0 错，亲跑） |
| `npm run verify:unit` | 68 文件 / 944 用例 | 68 文件 / 945 用例（+1 = #118 把手退役例；既有例零放宽全绿） |
| `npm run verify:integration` | 8 文件 / 48 用例 | 8 文件 / 48 用例（全绿） |

## §5 写域自检声明

- 写权限面 = `webview/styles/styles.css`、`webview/main.ts`（把手 DOM 退役面）、`test/unit/input-resize.test.ts`、`docs/tasks/TASK-069-batch118-grip.md`（本单）——恰授权清单零越界。
- 无 git commit/tag/branch/stash；无平台写操作；零断点零中断（微批节奏：定位→退役→重锚→变异→门禁全链一过）。
- MANUAL 面（jsdom 不可见）：把手隐形后边界 hover 手感（8px 边缘带命中观感）——自动兜底 = CSS 契约锚（height 8px + ns-resize）+ DOM 行为锚（拖拽 10 例）。
