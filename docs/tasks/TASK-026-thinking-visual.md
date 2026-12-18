# TASK-026 ｜ Issue #47 消息流视觉优化批次落地——思考块头部精简 + 工具卡图标 SVG 化（人类裁决「逐一解决」，UI 批次第 2 项）

> 来源：TASK-026 派发（Issue #47 = TASK-022 立项的消息流视觉优化；Issue 正文 = 完整需求规格——根因/方案/验收/边界四节，以其为权威）。
> 前次运行因传输故障中止于读取阶段（零代码改动）；本 run 为干净重跑——开工前 `git status` 亲核零残留。
> 写权限（纪律）：`webview/render/messages.ts`、`webview/styles/styles.css`、`test/`（新增+必要调整）、`docs/tasks/TASK-026*`；禁改 `src/`（#46 域已闭环，TASK-025）；不动 thinking 流式性能路径（rAF 合批，NFR-01，`test/unit/messages-render-budget.test.ts` 断言面零触碰）；不动工具卡状态图标（⏳✔✘⊘）与 #36/#D-10 定宽布局；CSP 不动（零图标字体引入）；不 commit；禁平台操作；预算 90 分钟；#D-11 教训执行（改造后过全量门禁，见 §3）。
> 执行者：研发 Agent（worker 子代理，fresh context）；2026-12-18 执行。

## 1. 方案落地（Issue #47 方案节三项交付）

### 1.1 思考块头部工具卡同构（webview/render/messages.ts）

- **三段 span 结构**：`summary.thinking-summary` 由单文本节点（`▸ 💭 thinking…`）改为 icon+label+snippet 三段 span（`thinking-icon` / `thinking-label` / `thinking-snippet`），与 `toolcard-head` 的 icon+name+summary+status 四段同构基干——同一 flex 头部机制。
- **两态**：流式态 label「思考中…」（携 `.status-running` 复用工具卡运行态黄规则）+ snippet 空；`ThinkingBlockView.finalize()` 切终稿态——label「思考过程」（撤 status-running）+ snippet 填首行摘要（`thinkingSnippet()`：首个换行前取首行、空白折叠、截 ~40 字符加省略号）。`createFinalBlock` 历史重建（`MessageView.fromUiMessage` 静态构造）恒经构造（流式态）→ finalize（终稿态）链，历史头部零「思考中…」残留。
- **删除字面 ▸**；标签中文（thinking… → 思考中…/思考过程）；emoji 💭 载体清零（见 1.3）。
- `<details>` 折叠行为与 FR-CHAT-03 不动（integration `ui-golden-dom` thinking 默认折叠断言原样绿）；thinking rAF 合批路径（appendDelta/preEl）零触碰。

### 1.2 样式（webview/styles/styles.css）

- **`.thinking-summary` flex 化**：`display:flex` + `align-items:center` + `gap:6px`——与 `toolcard-head` 同机制抑制原生 `<summary>` disclosure marker（根因即「纯文本节点且未 flex 覆盖」）。
- **摘要 ellipsis**：`.thinking-snippet` 截断机制逐项对齐 `.toolcard-summary`（overflow:hidden + text-overflow:ellipsis + white-space:nowrap + flex:1）；原容器级 `opacity:0.75` 拆解到 label 段（维持原头部轻量权重，避免与图标 0.85/摘要 0.8 叠乘变暗）。
- **图标容器**：`.thinking-icon` / `.toolcard-icon` 均为 inline-flex + align-items:center + flex-shrink:0（13×13 图标 flex 垂直居中）。
- **`#new-session-pending` 占位条（#46 批次遗留，可选面）**：**未新增专属样式**——占位条现复用 `.toast` 条样式无已证视觉缺陷，「如需」条件不成立；为无缺陷面自设视觉（如脉冲动画）属新产品决策且其 className 挂载点 `webview/main.ts` 不在本批写权限内，留断点移交（§5），语义零触碰。

### 1.3 图标 SVG 化（webview/render/messages.ts）

- **🔧 → 内联 SVG 扳手**（`svgIcon()` + `WRENCH_ICON_D`）；**思考块同步气泡轮廓 SVG**（`THINKING_ICON_D`，替换 💭）。统一规格：13×13 渲染 + `opacity="0.85"` + `fill="none"` + `stroke="currentColor"` 描边（1.7px/16 视框，round cap/join）+ `aria-hidden`/`focusable=false`。
- **视觉语言 = 发送按钮先例**（chatPanel.ts `#btn-send`：currentColor + stroke + aria-hidden/focusable）——主题自适应零 emoji 依赖，CSP 不动。路径几何沿 Lucide（ISC License，与本仓 MIT 兼容）wrench / message-circle 24 基准 2/3 缩放至 16 视框（源码注释留痕）。
- 工具卡状态图标（⏳✔✘⊘）与 `toolcard-head` 四段结构零变更（单测锚定，§2）。

## 2. 新增单测（既有面零红：既有单测对 summary 文本/图标零断言，grep `thinking-summary|🔧|💭|▸` 全仓 0 命中已核）

**新增 `test/unit/messages-visual.test.ts`（+9 用例，jsdom；rAF 帧队列 shim 仅驱动流式态构造，NFR-01 帧时序断言面零触碰）：**

| 用例 | 断言面 |
|---|---|
| ① 流式态三段结构 | summary 子 span 恰为 [thinking-icon, thinking-label, thinking-snippet]；label「思考中…」+ status-running；snippet 空；头部零 ▸/💭/🔧/英文「thinking」残留；pre 流式正文不受影响 |
| ② finalize 终稿态 | label 切「思考过程」+ 撤 status-running；snippet = 首行摘要（40+省略号=41 上界、不含次行）；pre 全量权威终稿（含次行） |
| ② 首行折叠/短首行 | 多余空格折叠入摘要（compact 语义）；短首行（≤40）逐字保留零省略号 |
| ③ 历史重建终稿态 | `fromUiMessage` 静态构造：label「思考过程」+ 首行摘要 + 零「思考中…」残留（P-10 变异 2 红点之一） |
| ④ 思考块 SVG | `.thinking-icon` 内 svg 存在 + 13×13/opacity 0.85/fill none/aria-hidden/path stroke=currentColor/d 非空；💭 清零 |
| ④ 工具卡 SVG | `.toolcard-icon` 内同规格 svg；🔧 清零；toolcard-head 四段主类零变更 |
| ⑤ CSS 契约（静态源断言，#D-10 同口径——jsdom 无布局引擎，flex/ellipsis 不可运行时判定；先例 = ui-isolation.test.ts 源码冻结断言） | `.thinking-summary` 含 display:flex + align-items:center（**P-10 变异 1「去 flex」红点锚定**）且容器级 opacity 已拆解；`.thinking-snippet` 四项截断声明与 `.toolcard-summary` 逐项同构；`.thinking-icon`/`.toolcard-icon` inline-flex 垂直居中 |

## 3. 门禁全绿（#D-11：改造后过全量门禁）

| 门禁 | 命令 | 结果 |
|---|---|---|
| typecheck | `npx tsc --noEmit` | exit 0 |
| unit | `npx vitest run test/unit` | 23 文件 / **224** 用例全绿（既有 215 + 新增 9） |
| integration | `npx vitest run test/integration` | 8 文件 / **48** 用例全绿（冻结 bundle 链重建，含 fake-pi TOOL 剧本 thinking/工具卡 E2E 原样绿） |
| 裸跑 | `npx vitest run` | 31 文件 / **272** 用例全绿（既有 263 + 新增 9） |
| audit | `npm audit --package-lock-only` | found 0 vulnerabilities, exit 0 |
| 零残留核实 | `git status` | 改动面恰为本批三件（messages.ts / styles.css / 新测试文件）；`media/main.js` 为 gitignore 构建产物 |

## 4. P-10 变异自证（/tmp 备份→变异→跑→还原，零仓库污染，还原后 9/9 复绿亲证）

| 变异 | 门禁结果 | 红点 |
|---|---|---|
| M1「去 flex」：styles.css `.thinking-summary` 删 `display: flex`（原生 disclosure marker 复现） | 红（1 failed / 8 passed） | ⑤ CSS 契约 display:flex 断言 |
| M2「去 finalize 切换」：`ThinkingBlockView.finalize` 删 label/snippet 切换三行 | 红（3 failed / 6 passed） | ② finalize 两用例 + ③ 历史重建（label/snippet/「思考中…」残留断言） |
| 还原（零变异） | 9/9 全绿 | 基线复绿 |

## 5. 断点与移交事项（总调度域）

- **Issue #47 闭环回写**：本单为批次落地留痕；#47 状态翻转/TODO 归档/CHANGELOG 发版动作属总调度随批处理（不发版、不 commit、禁平台操作——本批零执行）。
- **人工视觉核验入口**（jsdom 不可判定面，#D-10 同口径声明）：浏览器实机过一眼——① 思考头部零原生箭头、流式黄标/终稿摘要观感；② 扳手/气泡 SVG 13px 实际描边粗细与基线（几何沿 Lucide 2/3 缩放，形状保真但观感属人眼域）；③ 摘要 ellipsis 截断在窄面板下的表现。
- **`#new-session-pending` 专属样式**（§1.2）：未加——无已证缺陷 + 挂载点 main.ts 不在本批写权限。若后续批次判定需要（如 pending 态视觉区分），DOM 已预留 id，加 `#new-session-pending` 选择器样式即可，语义不动。
- **同族批次**：#48（输入区布局现代化，TASK-023 立项）仍待派发——与本批改动面互斥（main.ts/输入区 CSS 段 vs messages.ts/thinking CSS 段）。
- 下轮回验入口：① §4 两变异探针复测；② `git grep "svgIcon\|thinkingSnippet"` 两图标/摘要接线；③ 裸跑 272 计数。
