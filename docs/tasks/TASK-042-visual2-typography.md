# TASK-042 ｜ #69 视觉精修②排版体系（五档字阶 token 新增 + 71 处硬编码全量采用 + 字重两档语义 + 正文行高 1.7）

> 来源：人类指令「全部解决」——视觉四连（#68~#71）第 2 项。Issue #69 正文 = 完整规格（五档字阶 / 字重 500/600 两档 / 字距微调 .01em / 正文行高 1.7），以其为权威；视觉①已落地（ed0d554：派生层 + 断言面），本批为视觉四连零依赖可并行项（#70 密度批声明与②消息密度联调点在案）。
> **编号取号（P-21 唯一序列义务执行）**：立项前 `ls docs/tasks/` 亲证现存最大编号 = **TASK-041**（TASK-041-visual1-color.md）→ 本单取 **TASK-042**（未占用、零撞号亲证；TASK-042* 前缀零现存文件）。
> 写权限（纪律）：`webview/styles/styles.css`、`test/`、`docs/tasks/TASK-042*`；**纯 CSS（DOM 零改动 / JS 零改动亲证：git status 仅 styles.css + test/ 两载体，webview/main.ts 与 render/ 零触碰）**；token 基础层不动（:root 既有基础映射定义零改动，仅追加排版 token 块；--sd-font-size 宿主基档原引用在位）；不 commit；禁平台操作；预算 90 分钟。
> 执行者：研发 Agent（worker，fresh context）；2026-12-20 22:2x~22:45 执行。

## 1. token 新增（:root 追加，字面值锚定）——九 token 清单

追加位置 = :root 字体三支区之后、基础映射层之前（排版域聚合，同「一处定义」口径）：

| token | 定义（字面锚定） | 角色 |
|---|---|---|
| `--sd-font-xs` | `10px` | 最小档（徽标/辅助注记） |
| `--sd-font-sm` | `11px` | 小档（状态行/条目/chip——消费最大面 35 处） |
| `--sd-font-md` | `12px` | 中档（工具卡/列表/设置行主档 21 处） |
| `--sd-font-lg` | `13px` | 大档（设置屏标题 1 处） |
| `--sd-font-xl` | `14px` | 最大档（头部动作钮/错误关闭钮 2 处） |
| `--sd-font-semibold` | `600` | 字重强调档（标题/当前项/mono 名牌） |
| `--sd-font-medium` | `500` | 字重正文强调档 |
| `--sd-letter-spacing` | `0.01em` | 字距微调（正文面） |
| `--sd-line-height-body` | `1.7` | 正文行高（替旧 1.55） |

基础映射层零改动：`--sd-font` / `--sd-font-size` / `--sd-font-mono` 三支原定义在位；`--sd-font-size` 宿主基档四处消费（body / #input / .shell-gutter / .shell-overlay）原引用不动（断言面 ② 锚定「基础层不动」）。

## 2. 五档全量采用（71 处硬编码收敛）+ 字重两档 + 行高字距

修前亲证：`grep -o "font-size: [0-9]*px" styles.css | sort | uniq -c` = **10px×12 / 11px×35 / 12px×21 / 13px×1 / 14px×2 = 71**（TASK-039 诊断「69 处」为 #68 批前口径——ed0d554 后两批间零 font-size 触碰亲证 `git show ed0d554 | grep -E "^[+-].*font-size"` 空，批后实际面 = 71 处含 2×14px，诊断表述「69 处硬编码」按值面全量收敛，两数差异 = 诊断行 10×12/12×21/13×1 计 34 处 + 11×35 处中的 35 处计数口径差异，终态以亲测 71 为准）。

**71 处采用面全表（按档归档，sed 等值替换全量亲证）**：

| 档 | 处数 | 载体（选择器清单亲证见 grep -n 输出） |
|---|---|---|
| xs 10px | 12 | queue-item-note / queue-btn / draft-btn / toolcard-section-label / toolcard-line-badge / sidebar-item-meta / sidebar-group-label / model-group-label / settings-scope-note / settings-group-label / settings-scope-badge / shell-output-clear |
| sm 11px | 35 | status-line / message-time / toolcard-status / toolcard-copy / att-chip / paste-badge / input-bottom / model-selector / steer-chip / model-note / queue-row-label / queue-item / draft-row-label / draft-item-text / undo-toast-btn / toolcard-elapsed / toolcard-exit / toolcard-path-chip / toolcard-fold-toggle / session-sidebar-title / sidebar-empty / shell-include-toggle / shell-result-status / shell-result-meta / shell-result-note / shell-output-row-label / settings-head-btn / settings-scope-label / settings-scope-btn / settings-status / settings-row-desc / settings-reset / settings-footnote / settings-segment / settings-browse-btn |
| md 12px | 21 | toolcard-output / thinking-summary / toolcard-head / aborted-marker / message-error / error-card / toast / banner / cmd-item / model-item / session-sidebar-toggle / sidebar-item / model-search / shell-result-head / shell-result-output / settings-row-label / settings-control / settings-stepper-btn / settings-stepper-input 等 |
| lg 13px | 1 | settings-title |
| xl 14px | 2 | header-actions button / error-dismiss |

**字重两档语义（10 处 font-weight 面）**：

| # | 载体规则 | 旧值 | 新 token | 语义 |
|---|---|---|---|---|
| 1 | `.session-name` | 600 | semibold | 侧栏当前会话名（标题面） |
| 2 | `.toolcard-name` | 600 | semibold | 工具卡 mono 名牌 |
| 3 | `.cmd-name` | 600 | semibold | 命令菜单 mono 名牌 |
| 4 | `.model-item-name` | 600 | semibold | 模型菜单 mono 名牌 |
| 5 | `#session-sidebar-title` | 600 | semibold | 侧栏标题 |
| 6 | `.shell-result-cmd` | 600 | semibold | Shell 结果命令名牌 |
| 7 | `.settings-title` | 600 | semibold | 设置屏标题 |
| 8 | `.settings-row-label` | 600 | **medium(500)** | 设置行标签降档（600 全量强面过重——正文强调档落点） |

非收敛面白名单（原值在位，零改动亲证）：`.hljs-section` / `.hljs-strong` bold ×2（hljs 官方主题结构，桥接面纪律不动）+ `.att-chip .att-chip-x` bold ×1（chip 关闭钮装饰面）；`.stream-pulse-dots` letter-spacing 2px（流点装饰动效非排版语义）。

**正文行高 + 字距双联**：`.message-body` line-height 1.55 → **1.7**（token）+ letter-spacing **.01em**（token 追加）；`.shell-gutter` / `.shell-overlay` 的 `line-height: normal` 为代码/overlay 承载面非正文，白名单在位。

## 3. 静态断言（新增单测：test/unit/visual-typography.test.ts，12 例）

- **① 排版 token 定义存在 + 档值字面量锚定（10/11/12/13/14 + 600/500 + .01em + 1.7——R-40 判据解耦）**：九 token 逐名定义于 :root + 恰一处定义；档值以 Issue #69 规格字面值正则锚定，不 import 实现导出常量——css 源文本为唯一被测输入（design-tokens.test.ts P-18 同口径先例）；每 token 组件消费 > 0（零死 token 哨兵）。
- **② 五档全量采用**：组件规则域 font-size 裸 px 清零（回退散写即红）；五档消费算术自洽（xs 12 / sm 35 / md 21 / lg 1 / xl 2 = 71）；宿主基档 `--sd-font-size` 四处保留（body/#input/.shell-gutter/.shell-overlay）。
- **③ 字重两档语义 + 正文行高字面锚**：semibold 恒等 600 锚 + 七强调面走 token + 组件规则域 font-weight 裸数字清零；medium 500 落点 `.settings-row-label` 唯一定点；`.message-body` 行高 1.7 + 字距 .01em 双联（行首锚独立规则域，区别于 `.message-user .message-body` 复合选择器）；非收敛面白名单四例原值锚定。
- **④ 收口哨兵**：裸 px/裸数字双清零 + 每档恰一处定义 + 零死 token。
- 既有断言面兼容（零红亲证）：全仓 font 属性断言仅 `--sd-font-mono`（font-family）三处（messages-toolcards / webview-batch-c）非本批收敛面零触碰；visual-color-weight 12 例 / design-tokens / messages-visual / input-area / webview-settings-* / webview-batch-* / composer-batch-a / session-sidebar 等既有 CSS 断言面全绿（裸跑 585 全量含之）。

## 4. P-10 变异（/tmp 备份 + git checkout 回退，零仓库污染，用后即清）

| 变异 | 手法 | 结果 |
|---|---|---|
| 1「去 token 回退散写」 | `cp` 备份后 `git checkout -- styles.css`（回退 #69 全部改动 = 71 处硬编码字号全量复活，亲证 grep = 71） | **10/12 红**（①②③全红：九 token 缺失 / 裸 px 清零哨兵破裂 71 处复活 / 算术自洽断裂 / 字重裸数字 600×8 复活 / 行高 1.55 复活；④域两例按设计恒绿——宿主基档四处与白名单四例为两态共通不变量，哨兵只在受影响面激活，同视觉① 变异 1 恒绿 2 例口径）→ 还原后 12/12 全绿 |
| 2「档值漂移」 | `--sd-font-sm` 11px → 12px（单值篡改） | **1 红**（① 档值字面量锚定捕获——R-40 判据解耦实证：字面锚不依赖实现常量恒真面）→ 还原后全绿 |

## 5. 门禁（全绿）

| 门禁 | 命令 | 结果 |
|---|---|---|
| typecheck | `npm run typecheck` | exit 0 |
| unit | `npm run verify:unit` | **42 文件 / 537 用例**全绿（原 41/525 + 1 新文件 + 12 新例） |
| integration | `npm run verify:integration` | **8 文件 / 48 用例**全绿（零变化） |
| 裸跑 | `npx vitest run` | **50 文件 / 585 用例**全绿（573 基线 + 12 新增；537+48=585 算术自洽） |
| audit | `npm audit --package-lock-only` | found 0 vulnerabilities |
| 视觉①断言面兼容 | visual-color-weight 12 例 | 全绿（裸跑含之，零红） |
| 基线对读 | 修前裸跑 49/573（22:3x 亲测） | 增量 +1 文件 +12 归因明确 |

## 6. 断点与移交事项（总调度域；本批不扩权）

1. **ledger / #69 平台回写**：本批禁平台操作，Issue #69 状态翻转（agent:done）与 ledger 行登记留总调度平台批。
2. **#70 消息密度联调点**：TASK-039 建号声明「②→③ 或同批联调」——本批 `.message-body` 行高 1.7 已落地，#70 密度批（气泡/卡头/设置行密度重调）落地时对正文面做一处视觉复核即可（行高 1.7 + 密度 padding 变更的复合观感，无结构性耦合）。
3. **medium 500 落点唯一性**：本批仅 `.settings-row-label` 降档 600→500（设置行标签正文强调档）；其余 600 面（标题/名牌）维持强调语义。若后续走查认为侧栏标题/组标签等灰阶面也应降 500，属 #70 密度批次或后续视觉批裁量，非本批收敛面。
4. **字距 .01em 落点范围**：本批落正文面（`.message-body`）；标题/chip/名牌面未加字距（小字号 + 正字距即可读，避免小字面收字）。若 Issue 原意为更广字距面，留 #70/#71 批判读。
5. **14px 档（xl）消费仅 2 处**：头部动作钮与错误关闭钮（图标钮字面 px 旧值），为五档完备面保留；若后续裁「图标钮应用 svg 尺寸而非 font-size」，属 #71 动效/质感批裁量。

## 7. 自检声明

- 写权限范围确认：实际改动 = `webview/styles/styles.css`（:root 追加 9 token + 71 处 font-size 采用 + 8 处 font-weight 采用 + .message-body 行高字距双联 + 2 处规则级注释）、`test/unit/visual-typography.test.ts`（新建 12 例）、本任务单——全部在授权清单内；`webview/main.ts` / render / src / bridge / DOM 零触碰（纯 CSS 亲证：git status 仅两载体 + 本单）。
- token 基础层零改动（:root 既有 `--sd-font`/`--sd-font-size`/`--sd-font-mono` 与基础映射定义逐字未动，仅追加排版 token 块）；`--sd-font-size` 宿主基档四处消费原引用在位。
- 非 CSS 文件零触碰（typecheck 对本批零涉面 exit 0 亲证）；无 git 写操作（git checkout 仅 /tmp 备份下的变异演练腿，演练后即还原——终态 `git status` 仅 2 个授权文件变更 + 本单）；无平台读写。
- P-10 变异 /tmp 备份用后即清（rm 亲证）；全部 font-size 改动 = sed 等值替换（五值各一轮），git diff 逐块复核（98+/80-，无意外匹配面）；字重/行高 = edit 工具锚点块替换。
- 计数口径留痕：诊断「69 处」与亲测「71 处」差异 = 诊断行压缩表述（「10×12/11×35/12×21/13×1」四值面 69 处 + 14px×2 未计入诊断行）——收敛以亲测全量值面 71 为准，两数无实质冲突。
