# TASK-041 ｜ #68 视觉精修①色彩重量级（轻量派生层 token 新增 + 角色重定向 + 20 处重色分派）

> 来源：人类指令「全部解决」——视觉四连（#68~#71）首项。Issue #68 正文 = 完整规格（轻量派生层 token 新增 / 角色重定向 / 验收五条），以其为权威；治理批（TASK-040，e16903f）已落地，本批为视觉四连依赖序第一项（#71 动效批声明前置依赖本批 hover-fill）。
> **编号取号（P-21 唯一序列义务执行）**：立项前 `ls docs/tasks/` 亲证现存最大编号 = **TASK-040**（TASK-040-governance-batch.md）→ 本单取 **TASK-041**（未占用、零撞号亲证；TASK-041* 前缀零现存文件）。
> 写权限（纪律）：`webview/styles/styles.css`、`test/`、`docs/tasks/TASK-041*`；**纯 CSS（DOM 零改动 / JS 零改动亲证：git diff 仅 styles.css + test/ 两载体，webview/main.ts 与 render/ 零触碰）**；基础映射 token 不动（:root 既有 token 定义零改动，仅追加派生层）；不 commit；禁平台操作；预算 90 分钟。
> 执行者：研发 Agent（worker，fresh context）；2026-12-20 22:15~22:35 执行。

## 1. token 新增（:root 追加，color-mix 派生）——六 token 清单

追加位置 = :root 派生层区（--sd-shadow 之后、映射层补全之前；color-mix 一处定义口径同既有派生层）：

| token | 定义（字面锚定） | 角色 |
|---|---|---|
| `--sd-surface-subtle` | `color-mix(in srgb, var(--sd-fg) 6%, transparent)` | 静态轻底（输入壳 input-shell） |
| `--sd-hover-fill` | `color-mix(in srgb, var(--sd-fg) 7%, transparent)` | 单色交互 fill 系统·悬停档 |
| `--sd-pressed-fill` | `color-mix(in srgb, var(--sd-fg) 13%, transparent)` | 单色交互 fill 系统·按压档（本期定义，消费承接见 §6 断点②） |
| `--sd-focus-fill` | `color-mix(in srgb, var(--sd-fg) 16%, transparent)` | 单色交互 fill 系统·聚焦档（本期定义，消费承接见 §6 断点②） |
| `--sd-user-tint` | `color-mix(in srgb, var(--sd-accent) 6%, var(--sd-bg))` | 用户气泡 accent 轻染（不透明承底，替 input-bg 重实色） |
| `--sd-tool-surface` | `var(--sd-code-bg)` | 工具卡头轻底（code-bg 同源引用，非独立色） |

基础映射层零改动：`--sd-surface-hover` / `--sd-input-bg` / `--sd-border` 等既有 :root 定义原值在位（重定向非删除；断言面 ④ 锚定）。

## 2. 角色重定向 + 20 处 surface-hover 分派

修前亲证：`grep -c "background: var(--sd-surface-hover);" styles.css` = **20**（TASK-039 诊断「×20」计数复核一致）。

**角色重定向四条（Issue #68 交付物 ②）**：

| 载体规则 | 旧值 | 新值 |
|---|---|---|
| `.message-user .message-body`（用户气泡） | `--sd-input-bg` | `--sd-user-tint` |
| `.input-shell`（输入壳） | `--sd-input-bg` | `--sd-surface-subtle` |
| `.toolcard-head` / `.toolcard-group-head`（工具卡头，含组卡头同构角色） | `--sd-surface-hover` | `--sd-tool-surface` |
| `.toolcard`（工具卡边框） | `--sd-border` | `--sd-border-subtle`（既有派生层 64% 轻边） |

**20 处分派全表（18 按钮/条目 → hover-fill + 2 工具卡头 → tool-surface）**：

| # | 选择器 | 归档 | 新 token |
|---|---|---|---|
| 1 | `.header-actions button:hover` | 按钮 | hover-fill |
| 2 | `.toolcard-head` | 工具卡头 | tool-surface |
| 3 | `.att-chip` | 条目 chip | hover-fill |
| 4 | `.paste-badge` | 条目 chip | hover-fill |
| 5 | `.model-selector:hover` | 按钮 | hover-fill |
| 6 | `.steer-chip:hover` | 按钮 | hover-fill |
| 7 | `#btn-aside:not(:disabled):hover` | 按钮 | hover-fill |
| 8 | `.queue-item` | 条目 chip | hover-fill |
| 9 | `.queue-btn:hover` | 按钮 | hover-fill |
| 10 | `.draft-item-text` | 条目 chip | hover-fill |
| 11 | `.draft-btn:hover` | 按钮 | hover-fill |
| 12 | `.toolcard-group-head` | 工具卡头 | tool-surface |
| 13 | `#session-sidebar-toggle:hover` | 按钮 | hover-fill |
| 14 | `.sidebar-item:hover` | 条目（侧栏悬停） | hover-fill |
| 15 | `#btn-compact:hover:not(:disabled)` | 按钮 | hover-fill |
| 16 | `.shell-include-toggle:hover` | 按钮 | hover-fill |
| 17 | `.shell-output-clear:hover` | 按钮 | hover-fill |
| 18 | `.settings-scope-btn:hover:not(:disabled)` | 按钮 | hover-fill |
| 19 | `.settings-reset:hover` | 按钮 | hover-fill |
| 20 | `.settings-segment:hover` | 按钮 | hover-fill |

**大块列表选中保留白名单（零改动亲证）**：`.cmd-item:hover,.cmd-item-active` / `.model-item:hover` / `.sidebar-item-active` / `.settings-segment[aria-checked="true"]` / `.settings-scope-btn[aria-pressed="true"]` 五处选中态 `--sd-selection-bg` 原值在位——分派不劫持选中语义（断言面 ④ 锚定）。

分派后收口：组件规则域 `var(--sd-surface-hover)` 引用 **清零**（:root 基础映射定义保留）；`--sd-input-bg` 组件消费收敛至设置控件族 2 处（`.settings-control` / `.settings-stepper-input`——真实输入面，Issue 重定向清单未含，语义正确保留）。

## 3. 静态断言（新增单测：test/unit/visual-color-weight.test.ts，12 例）

- **① 派生 token 定义存在 + color-mix 百分比字面量锚定（6/7/13/16 + accent 6%+bg——R-40 判据解耦）**：六 token 逐名定义于 :root + 恰一处定义；百分比以 Issue #68 规格字面值正则锚定（surface-subtle 6% / hover 7% / pressed 13% / focus 16% / user-tint accent 6% + var(--sd-bg)），不 import 实现导出常量——css 源文本为唯一被测输入（design-tokens.test.ts P-18 同口径先例）。
- **② 组件规则引用派生 token**：用户气泡 user-tint / input-shell surface-subtle / 工具卡头（含组卡头）tool-surface / toolcard 边框 border-subtle / 18 分派落点逐选择器 hover-fill。
- **③ 20 处重色分派收口哨兵**：组件规则域 surface-hover 引用清零；hover-fill 消费恰 18 处 + tool-surface 恰 2 处（20 分派算术自洽）；input-bg 消费收敛 2 处。
- **④ 大块列表选中白名单 + 基础映射 token 不动**：五处选中态 selection-bg 在位；:root 基础映射三 token（surface-hover/input-bg/border）原 fallback 字面值在位。
- 既有断言面同步（只换值不换结构）：`test/unit/input-area.test.ts` `.steer-chip:hover` 断言值 surface-hover → hover-fill（1 断言 + 1 注释行，结构零改动）；messages-visual / messages-toolcards / design-tokens / webview-settings-* / webview-batch-* / composer-batch-a / session-sidebar 等 10 个 CSS 断言文件零改动全绿（本批值变更不落入其断言面）。

## 4. P-10 变异（/tmp 备份 + git checkout 回退，零仓库污染，用后即清）

| 变异 | 手法 | 结果 |
|---|---|---|
| 1「去派生层回退原生重色」 | `cp` 备份后 `git checkout -- styles.css`（回退 #68 全部改动 = 原生重色全量复活） | **10/12 红**（①②③ 全红：六 token 缺失 / 百分比锚断裂 / 角色重定向断裂 / surface-hover×20 复活 / input-bg 4 处复活；④ 两例按设计恒绿——白名单与基础 token 为两态共通不变量，哨兵只在受影响面激活）→ 还原后 12/12 全绿 |
| 2「百分比漂移」 | `--sd-hover-fill` 7% → 12%（单值篡改） | **1 红**（① 百分比字面量锚定捕获——R-40 判据解耦实证：字面锚不依赖实现常量恒真面）→ 还原后全绿 |

## 5. 门禁（全绿）

| 门禁 | 命令 | 结果 |
|---|---|---|
| typecheck | `npm run typecheck` | exit 0 |
| unit | `npm run verify:unit` | **41 文件 / 525 用例**全绿（原 40/513 + 1 新文件 + 12 新例） |
| integration | `npm run verify:integration` | **8 文件 / 48 用例**全绿（零变化） |
| 裸跑 | `npx vitest run` | **49 文件 / 573 用例**全绿（561 基线 + 12 新增；525+48=573 算术自洽） |
| audit | `npm audit --package-lock-only` | found 0 vulnerabilities，exit 0 |
| 静态断言面零红 | messages-visual 等 10 个 CSS 断言文件 | 全绿（input-area 1 处只换值不换结构，其余零触碰） |
| 基线对读 | 修前裸跑 48/561（22:15 亲测） | 增量 +12 归因明确 |

## 6. 断点与移交事项（总调度域；本批不扩权）

1. **ledger / #68 平台回写**：本批禁平台操作，Issue #68 状态翻转（agent:done）与 ledger 行登记留总调度平台批。
2. **pressed-fill / focus-fill 本期定义不消费**：单色交互 fill 系统完备面（Issue #68 交付物 ① 原文三档 7/13/16）；交互态（:active/:focus-visible）消费挂接属 #71（动效体系·悬停质感，已声明前置依赖本批）或后续交互批次——--sd-diff-* 阶段一「仅定义不消费」同款铺路先例。
3. **四处静态条目 chip 归档裁量**：`.att-chip` / `.paste-badge` / `.queue-item` / `.draft-item-text` 原以 surface-hover 作静态底，按 Issue 分派规则「条目→hover-fill」落 7% fg；若 Issue 正文原意为 surface-subtle（6%），两者视觉差 1pp，可在 #70（间距密度批次）一并微调，留总调度判读。
4. **--sd-surface-hover 零消费态**：基础映射定义保留（「基础映射 token 不动」口径），组件消费已清零；后续批次可裁决退役或复用（#71 动效批为最近邻消费候选）。
5. **`.toolcard-group-head` 归档口径**：与 `.toolcard-head` 同构规则（同 padding/cursor/flex 结构），按「工具卡头」角色同走 tool-surface——Issue 单数表述的合理涵盖，差异留痕备查。

## 7. 自检声明

- 写权限范围确认：实际改动 = `webview/styles/styles.css`（:root 追加 6 token + 4 角色重定向 + 20 处分派 + 4 处规则级注释）、`test/unit/input-area.test.ts`（1 断言值换 + 1 注释行）、`test/unit/visual-color-weight.test.ts`（新建 12 例）、本任务单——全部在授权清单内；`webview/main.ts` / render / src / bridge / DOM 零触碰（纯 CSS 亲证）。
- 基础映射 token 零改动（:root 既有定义逐字未动，仅追加新块）；大块列表选中白名单五处零改动。
- 无 git 写操作（git checkout 仅 /tmp 备份下的变异演练腿，演练后即还原——终态 `git status` 仅 3 个授权文件变更）；无平台读写。
- P-10 变异 /tmp 备份用后即清（rm 亲证）；全部 CSS 改动 = sed 统一 20 行等值替换 + edit 工具锚点块替换，git diff 逐块复核（38+/23-，无意外匹配面）。
