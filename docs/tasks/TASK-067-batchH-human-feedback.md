# TASK-067 ｜ 批 H：人类三题反馈批（#114 sticky 双锚补课 / #115 环缩制+压缩钮迁卡 / #116 输入框一行基线+拖拽调高）

> 来源：人类会话裁决（2026-12-23）——「①标题栏/输入框嵌入页面（须滚顶可达设置、拉底可输入）＋发送后观感无反应；②圆环方向认可但太大不精致＋压缩钮重设计迁入用量信息页；③输入框手动拖拽调高、默认只有一行」
> 执行：本会话（人类直派）；调研取证 = 真浏览器 Playwright 机架（/tmp/pwtest，8 图留档）

## 1. #114 布局回归（#103 派生，type:bug）

- **根因**：#103 统一滚动容器把头部/输入区入滚动流（任务单当年留痕「sticky 二期」未做）——长会话设置钮须滚顶、输入框须拉底；空会话输入框悬页面上部（下方死白）；「发送后无反应」= 观感层症状（回声把输入区推出视口 + 跟随断链窗期静止画面；DOM 功能链路实测健康——prompt post/清空/回声/流式跟随逐项绿）。
- **交付**：`#chat-main` flex:1 0 auto + min-height:100vh（原 basis 0 锁盒恒 100vh 会截断 sticky 锚定范围——实测形态）；`#messages` flex:1 条件性恢复（短会话视口填充，无 overflow 配对不回潮内滚）；`#header` sticky top:0 / `#input-area` sticky bottom:0（双实底背景天然遮流）。#103 两原始诉求（两列恒宽、滚动条贯穿全高）原样保持。
- **真机验收**：长会话任意滚动位设置钮恒 top 8–36px、输入区恒贴底 587–700；空会话输入区贴底 700。

## 2. #115 用量环缩制 + 压缩钮迁卡（type:feature）

- 环 28×28 → 16×16（TUI 语境直搬口径在 13px 字阶行内过大；1:1 缩放有效描边 3.5→2px，codicon 同尺寸坐标系）；`.usage-line` padding 4px 命中区 24px；行高 28 → 24.4。
- `#btn-compact` 旁挂 → `#usage-card` 卡尾动作行（`.usage-card-actions` border-subtle 分隔线 + 次级钮族 --sd-btn-secondary + 图标 12px + 文字标签）；三态文案随 title/aria 同源同步（refreshCompactBtn 标签单点）；单例节点重挂复用（监听器/busy 态随节点存活）；busy/running/error 契约零改动（webview-batch-b 四路径用例全绿）。

## 3. #116 输入框一行基线 + 拖拽调高（type:feature，人类新增题）

- **高度模型**：静止高度地板（拖拽偏好，getState 持久化；null = 一行基线默认）+ 内容驱动增高（#48 语义保持）+ 上限单源迁 JS（max(176, 视口 60%)——CSS max-height 176 与拖拽高截顶冲突退役）；`autoGrowInput` = clamp(max(内容, 静止高))；boot 归一（模板 rows=2 初值收敛）；字号热更（#106）后 computed 即时重测。
- **拖拽把手**：`.input-resizer` 壳顶 8px 全宽命中条（ns-resize + touch-action none，webview 层手术创建零模板改动）；window 级 pointermove/up（不依赖 setPointerCapture——jsdom 以 MouseEvent 载体同型触发）；上拽/下拽双向 clamp；双击复位一行基线；拖拽期 body.input-resizing 禁选区；拖前收 cmd/file 弹层。
- **真机验收**：默认 40px 一行 → 拖拽 +90px = 130px 且 rest 持久化 130 → 双击复位 40 且持久化 null；空会话贴底不漂移。

## 4. 锚面重锚台账（静默漂移即红口径）

- layout-chain-guard（#105/103 → ①② 全锚重锄：sticky 双锚 + min-height 100vh + flex-grow 1 + 退役锄翻转）
- input-area ③④（autoGrow 地板模型 + CSS 一行推导式/max none）/ send-rearrange（min-height 一行推导式）
- usage-ring ①⑥ / usage-row-rich ①⑤（16×16 + 底行零 btn-compact + usage-line 紧邻位 spacer）
- webview-batch-b B-⑧ 全套（迁卡 + ensureUsageCardOpen 挂载前提 + 标签三态 + 次级钮族 CSS 契约）
- visual-color-weight（hover-fill 17→16：迁卡 hover 走 secondary-hover 族）/ visual-spacing（xs 73→75、sm 34→35 算术重锄）/ visual-typography（medium 9→10 迁卡标签入族 + 字阶区扫描兼容）
- webview-split-guard（② 行数守恒 pin：main.ts 2623→2765（+142 批 H 净增）——阈值线下保持 <3000）
- **新增** input-resize.test.ts 9 用例（①基线/②拖拽/③持久化/④CSS 契约 + 上限单源 JS 锚）
- hex 扫描纪律遵守：styles.css 扫描段内 issue 号裸号书写（Issue 114/115/116）

## 5. 门禁亲跑（2026-12-23 本会话）

| 命令 | 结果 |
|---|---|
| `npx tsc --noEmit` | PASS（零输出） |
| `node esbuild.mjs` | PASS（宿主 + webview 双 bundle） |
| `npx vitest run test/unit` | **68 文件 / 944 用例全绿**（批前 67/934 → +1 文件 +10 用例） |
| `npx vitest run test/integration` | 8 文件 / 48 用例全绿 |
| Playwright 真机机架 | sticky 三滚动位 + 空会话贴底 + 拖拽/双击/持久化 + 环 16 + 卡内压缩钮点击全过（/tmp/pwtest） |

## 6. 后续（移交人类/常态通道）

- Issue 建号：#114/#115/#116（正文可直接取本文件 §1–§3）；发版走 versioning.md（0.1.37）。
- 真机（VS Code webview）MANUAL 走查项：sticky 双锚真机观感 / 拖拽把手触控板灵敏度 / IME 输入下面板行为。
