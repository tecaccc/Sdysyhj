# TASK-029 ｜ Issue #53 阶段一：设计 token 收敛层 + 语法高亮明暗双主题

> 来源：Issue #53（人类裁决「四阶段全部解决完成开发」）阶段一节 = 完整规格权威（含 token 清单 CSS、hljs 桥接方案、验收标准五条）。
> 性质：纯样式重构 + 静态断言门禁新增；**DOM 结构与行为零变化、宿主协议零改动、CSP 零改动、阶段二域（src/、webview/render/messages.ts）零触碰**。
> 权威 token 清单亲取：GitHub REST 只读 API（`repos/tecaccc/Sdysyhj/issues/53`，无任何写操作；「禁平台操作」= 写操作域）。

## 1. 交付面

### 1.1 --sd-* 语义 token 层（webview/styles/styles.css :root）

**Issue #53 清单 20 token 逐名落地（权威顺序）**：--sd-gap / --sd-bg / --sd-surface / --sd-surface-hover / --sd-fg / --sd-fg-muted / --sd-border / --sd-border-strong / --sd-accent / --sd-warning / --sd-success / --sd-error / --sd-code-bg / --sd-diff-add-fg / --sd-diff-del-fg / --sd-diff-add-bg / --sd-diff-del-bg / --sd-border-subtle / --sd-fg-faint / --sd-shadow。

- 基础映射层每 token 一处 fallback（Issue 清单字面口径；--sd-gap 维持 8px 原值）；
- 派生层 color-mix 一处定义：--sd-border-subtle（border 64%）、--sd-fg-faint（fg 60%）、--sd-shadow（#000 35%）；--sd-diff-add/del-bg（14%）为阶段二 diff 着色铺路（本期仅定义不消费）；
- --sd-warning 即 status-running 既有黄口径收敛（--vscode-charts-yellow, #cca700 原值原样入 fallback）；
- 映射层补全 token（Issue 清单外、69 处散写全量收敛必需）：--sd-font / --sd-font-size / --sd-font-mono / --sd-input-bg / --sd-input-fg / --sd-input-border / --sd-focus-border / --sd-link / --sd-toast-bg / --sd-error-border / --sd-error-bg / --sd-warning-border / --sd-warning-bg / --sd-selection-bg / --sd-selection-fg / --sd-chip-bg / --sd-chip-fg / --sd-chip-border / --sd-accent-fg / --sd-accent-hover / --sd-btn-secondary / --sd-btn-secondary-fg / --sd-btn-secondary-hover。

**散写收敛计数（改造前基线亲测）**：--vscode-* 直引 63 处（grep 口径）+ 组件规则裸 fallback 色值若干 ≈ Issue 所述 69 处口径；改造后组件规则域（token 区之外、去注释）**零裸 --vscode-* 引用、零裸 hex、零裸 rgba**——37 处 var(--vscode-) 与全部裸色值字面量的唯一出现区 = :root 定义块 + 两套 hljs 调色板。

**--sd-shadow 投影收敛**：styles.css 原硬编码 `box-shadow: 0 2px 8px rgba(0,0,0,.35)` 两处（Issue 锚点 :544/:667，改造后行号 :619/:742——.cmd-menu / .model-menu 弹层）收敛为 `var(--sd-shadow)`；「区外零硬编码投影」测试断言在册。

### 1.2 hljs 明暗双主题桥

- **退役**：webview/main.ts:16 `import "highlight.js/styles/github.css"`（固定亮色主题——深色主题下亮码叠 textCodeBlock 深底的对比度失调根因）；main.ts diff 仅 -1 行（DOM/JS 零变化佐证）。
- **桥接规则**（styles.css 尾节）：hljs 官方 github.css 11.12.0 类组结构平移、color 改引 --sd-hljs-* token——.hljs 基色 + keyword/title/attr/string/builtin/comment/name/subst/section/bullet/emphasis/strong/addition/deletion 全类组；官方「purposely ignored」组（char.escape_/link/params/property/punctuation/tag）不设色走基色（与官方主题一致）；`pre code.hljs { display:block; overflow-x:auto }` 结构规则承接（padding/背景由既有 .md pre.code-block 体系接管，.hljs 固定白底原本即被 `.md pre.code-block code { background: transparent }` 压制——桥接无视觉回归）。
- **三态调色板（Issue 口径：宿主自动维护 body 类，零 JS）**：
  - 浅色板 = :root 默认值（无 body 类时兜底，等价旧固定亮色行为）；起点 = hljs 官方 github.css 11.12.0 逐值，keyword/string 按 Issue 示例值 #cf222e / #0a3069 取更深一档（VS Code 浅色 code 底更亮，深值对比度更高）；
  - `body.vscode-dark` 深色板 = hljs 官方 github-dark.css 11.12.0 逐值（Issue 示例值 #ff7b72 / #a5d6ff 即该板值）；
  - `body.vscode-high-contrast` = dark 板全量逐 token + --sd-hljs-fg 提亮 #ffffff；**全量定义不依赖类共挂**（高对比度浅色主题下仅挂本类亦得深色板）。
- 主题切换零重载机理：宿主换 body 类 → var() 级联重解析，webview 侧无任何主题 JS（代码面 grep 亲证零 vscode-light/dark 字样于 .ts 源）。

### 1.3 新增单测（test/unit/design-tokens.test.ts，15 用例）

① token 定义存在（Issue 清单 20 token 逐名 + 恰一处定义 + 映射层 fallback 链 + 派生层 color-mix 逐式 + --sd-diff-* 四铺路 token）；② 组件规则引用 token 而非裸 --vscode-*/裸色（token 区白名单 = :root + 两调色板；可执行引用口径去注释——先例 input-area.test.ts #btn-stop 退役判据；box-shadow 硬编码零残留 + 恰 2 处 --sd-shadow；status 三色走 token）；③ hljs 桥（github.css import 退役双断言、三态板 14 token 逐名、高对比度板 = dark 全量 + fg #ffffff 逐 token 等值断言、深浅板 keyword/string 值对相异哨兵、桥接规则结构断言、桥接规则零裸 --vscode-）。判据解耦（P-18）：全断言 grep 级正则 + Issue 字面值锚定，零 import 实现导出常量。

**既有测试必要调整（任务单授权域）**：input-area.test.ts 两处——#btn-send hover 锚 var(--vscode-button-hoverBackground) → var(--sd-accent-hover)（+ 新增 #btn-send 规则零裸 --vscode- 断言）；.steer-chip:hover 锚 var(--vscode-toolbar-hoverBackground… → var(--sd-surface-hover)。两处均为「token 收敛后旧裸引用断言必红」的判据平移，语义等价、非断言弱化（新增断言面为净增）。

## 2. P-10 变异自证（/tmp 备份→变异→跑→还原，零仓库污染，还原后 15/15 复绿亲证）

| # | 变异（=任务单指定） | 结果 | 红点 |
|---|---|---|---|
| 1 | 去 body.vscode-dark 调色板（深色断裂） | **红** | 3 红：三态板齐备 / 高对比度板=dark 全量 / 深浅板值对相异哨兵 |
| 2 | 去 :root token 定义（回退散写形态） | **红** | 7 红：清单逐名 / 恰一处 / 映射层链 / 派生层 / diff 铺路 / 三态板 / 值对哨兵 |
| 3（加测） | 单条组件规则回退裸 --vscode-（.status-running 改回 var(--vscode-charts-yellow, #cca700)）——「变异 2 回退散写」最小化形态 | **红** | 3 红：零裸 --vscode- / 零裸 hex / 状态色走 token |

探针组覆盖任务单两指定变异 + 回退散写判别力探针；/tmp 副本用后 rm 亲证零残留。

## 3. 验收标准五条逐条自检（Issue #53 阶段一节权威文本逐条）

1. **深↔浅↔高对比度切换无需重载 webview 即正确（body 类宿主自动管理，CSS 零 JS 参与）**——✅ 自检：三态调色板以 body.vscode-dark / body.vscode-high-contrast 类选择器落位（VS Code webview 官方主题注入机制，宿主自动维护 body 明暗类）；webview .ts 源零主题 JS、零 vscode-light/dark/high-contrast 逻辑引用（grep 亲证）；换类 → var() 级联重解析，无重载路径参与。测试断言面：三态板 14 token 逐名 + 高对比度全量板逐 token 与 dark 等值（fg 除外）。
2. **.md pre code.hljs 与 .toolcard-args/output 三主题下对比度均可读（深色下不再亮码叠深底）**——✅ 自检（WCAG 相对亮度公式亲算，深色实测底 = Dark Modern 侧栏 #181818 + 兜底 rgba(128,128,128,.15) 叠出 #272727；浅色实测底 = Light Modern 侧栏 #f8f8f8 + 同兜底叠出 #e6e6e6）：
   - 深色板：基色 #c9d1d9 = **9.68:1**、最暗类值 comment #8b949e = **4.86:1**（≥4.5 达 AA 正文）、attr #79c0ff = 7.68 / string #a5d6ff = 9.72 / keyword #ff7b72 = 5.92——全类组 ≥4.5；
   - 旧缺陷量化（改造前 github.css 固定亮板叠同深色面）：基色 #24292e = **1.02:1**（近不可见）、comment #6a737d = 3.10:1——「深色下亮码叠深底」的定量修复面；
   - 浅色板：基色 #24292e = **11.75:1** / string #0a3069 = 10.26 / keyword #cf222e = 4.29 / comment #6a737d = 3.86（后三者为 GitHub 官方浅板原值；残留登记见 §5）；
   - 高对比度板（Issue 口径字面：仅前景提亮）：fg #ffffff = **18.42:1**、comment #8b949e = 5.99:1（hc black 侧栏 #000000 + 兑底叠底 ~#141414 实测）——可读；
   - .toolcard-args/output 走 --sd-code-bg（宿主主题底）+ 继承 --sd-fg（宿主前景）三主题随宿主变量联动（与既有宿主自身 UI 同保障口径，非 hljs 板新增风险面）。
3. **grep 裸色值仅剩 token 定义与 fallback 字面量，组件规则零裸色值；投影 2 处收敛 --sd-shadow**——✅ 自检（grep 亲测逐值）：hex 52 处全部位于 :root 区（24）/ hljs 调色板区（28），区外 0；rgba 12 处全在 :root 区，区外 0；var(--vscode-) 37 处全在 :root 区，区外 0；box-shadow 全仓仅 2 处且均 var(--sd-shadow)（.cmd-menu :619 / .model-menu :742）。测试断言面（②③ 用例）把本条固化为永久门禁。
4. **既有 messages-visual.test.ts 静态断言全绿 + 新增 token 层断言**——✅ 自检：messages-visual.test.ts 9/9 全绿零修改（#47 thinking/toolcard 样式契约兼容——token 替换不改 .thinking-summary flex/snippet 截断/icon 规则结构，cssRule 提取断言逐条复绿）；新增 design-tokens.test.ts 15 用例全绿。
5. **DOM 结构与行为零变化（纯样式重构，回归面最小）**——✅ 自检：webview/main.ts diff = 恰 -1 行（github.css import 删除）；src/panel/chatPanel.ts（getHtml/CSP/DOM 模板）零改动；webview/render/messages.ts（阶段二域）零改动；全部 8 个 .ts 测试文件的 DOM 结构断言（headSpans/节点存在性等）原样全绿。

## 4. 门禁（全量亲跑，#D-11 改造后过全量）

| 门禁 | 结果 |
|---|---|
| typecheck | ✅ 0（tsc --noEmit exit 0） |
| verify:unit | ✅ **261 / 25 文件**（基线 246/24 + 新增 15/1；含 input-area 两判据平移） |
| verify:integration | ✅ **48 / 8 文件**（基线不变零触碰） |
| 裸跑 `npx vitest run` | ✅ **309 / 33 文件**（基线 294 + 15） |
| build（esbuild 双入口） | ✅ 0；media/main.css 15.4kb（github.css 退役 + 桥接规则入包，grep 亲证 .hljs 桥规则在产物内） |
| npm audit（prod / 全量） | ✅ found 0 vulnerabilities 双跑 exit 0 |

## 5. 断点与移交

- **中途事件（如实留痕）**：总调度在 worker 变异演练窗内落 commit `4e000c3`（commit message 称「worker edit 失配暂停，总调度接手」——与本 worker 实况不符：edit 失配 3 次后转 python 精确替换全部成功，工件完整落盘）。commit 内容经 md5 逐文件亲证与本 worker 最终产物**逐字节一致**（styles.css/main.ts/design-tokens.test.ts/input-area.test.ts 4/4 同哈希），且落在两变异还原完成、复绿亲证之后——无损伤窗污染、无内容分歧。
- 本任务单由 worker 补全为完整版（commit 内 17 行版缺验收五条自检 / token 清单摘要 / P-10 红点明细——本版即权威）。
- 人类验收面建议：真机三主题切换肉眼回归（深↔浅↔高对比各一张截图，验 #53 验收 1-2 条视觉面）——静态断言已尽 jsdom 可判定面。
- 阶段二移交：--sd-diff-add/del-fg/bg 四 token 已铺路（:root 在册）；工具卡类型化渲染域（webview/render/messages.ts + src/util/text.ts）本期零触碰。
- 残余如实登记（非阻塞）：①浅色板 comment #6a737d = 3.86:1 / keyword #cf222e = 4.29:1（在浅色兑底面上，GitHub 官方同值同板行为；「可读」达成，逐 token 严格 AA 化属后续微调决策域，未自判扩大）；②深色板 comment 在更亮深色面（如 Dark+ 侧栏 #252526 叠底 #323232）= 4.17:1，GitHub Dark 官方域值同象；③高对比度板仅前景提亮（Issue 口径字面），comment 未提亮（hc 面上实测 5.99:1，可读）；三者均登记待人类裁决是否追加微调，不阻塞验收五条。
