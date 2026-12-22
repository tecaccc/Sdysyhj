# TASK-056 ｜ 批次 C：工具卡视觉三连（#96 / #88 / #89）

> 来源：人类观感指令拆分三题之②③（#88/#89，TASK-053 建号）+ U-NN 常态化审计补轮 U-05（#96，
>   TASK-024 序列）。执行：研发 Agent（fresh context，本会话）。
> 写权限面：webview/render/messages.ts（工具卡域，#47/#53 先例授权面）、webview/main.ts、
>   webview/styles/styles.css、test/、本任务单。**未触碰 src/ 宿主域与协议；无 git 写操作；
>   无平台写操作（Issue 复核 = 无 token 公共 GET，三张 Issue 正文已亲读）。**
> 编号防撞亲证：派发前 `grep -rn TASK-056`（md/ts/js，排除 node_modules）零命中；
>   `docs/tasks/` 无 TASK-056 文件；现存引用全部为本批交付物自带。

## 1. 三 Issue 逐项裁决注记（Issue 正文为权威；复核 = GitHub 公共 GET，2026-12-22）

### #96（U-05）状态图标 SVG 化——6 容全清

| 项 | Issue 正文口径 | 落地裁决 |
|---|---|---|
| STATUS_ICONS ⏳✔✘⊘（messages.ts:19-24，:494 拼入） | 消除，SVG 状态图标族（#47 先例口径：16 视框 + stroke currentColor 1.7px + D-path） | `STATUS_ICON_D` D-path 注册表 + `statusIcon()` 节点构造（running 旋转盘 / success 对勾 / error 叉 / aborted 停止方框四态五形中的四态）；refresh() 图标段 + 文案段行内排布（CSS gap 代偿原字面空格），textContent 纯文案 |
| ⏹ 已中止（messages.ts:902） | 同族 | aborted-marker = svgIcon(STOP_ICON_D) + 纯文案「已中止」 |
| ⚠×3（messages.ts:905 / main.ts:582/622/2971——行号随仓漂移，现 902→903/582→590/622→632/2971→2987） | 同族 | message-error 行 + main.ts 错误卡标题/外部修改横幅/设置状态行错误态统一 `WARNING_ICON_D` 单源导出；setSettingsStatus 图标决策内聚函数（调用方只传纯文本） |
| spinner 旋转盘 | running 态动画 | `.sd-spin` + `@keyframes sd-spin`（1s linear infinite）；**reduced-motion 静态降级**（reduce 块 `animation: none`，#48 口径——静态圆盘轮廓 +「进行中」文案仍自述语义） |
| 随主题变色 | currentColor | stroke=currentColor 沿 #47 svgIcon 单源（升为导出，main.ts 联动消费零第二实现体） |

### #88 工具身份图标注册表

| 项 | Issue 正文口径 | 落地裁决 |
|---|---|---|
| 注册表 | `TOOL_ICONS: Record<string, string>`（messages.ts 内），D-path 沿 #47 口径（16 视框 + stroke currentColor 1.7px + Lucide ISC 几何基准） | `TOOL_ICONS`（bash=终端提示符 >_ / read=文档轮廓+文字行 / edit=笔 / write=文档+加号 / grep=find=放大镜 / ls=文件夹，七表项六形，单值常量逐一命名注释） |
| 卡头消费 | ToolCardView 构造按 toolName 查表，查表失败→扳手兜底静默不报错 | 构造处 `svgIcon(toolIconD(toolName))`（messages.ts:454）；WRENCH_ICON_D 保留为 default（#47 交付面零回退） |
| 组头成员图标集合 | 前 3 个去重图标并列，超出省略 | `toolGroupIconDs()`（去重 + 前 3 封顶）；组头 `.toolcard-group-icons` 消费。**注记**：#89 同名连续段语义下组内恒单工具名 → 集合实际渲染恒 1 枚；去重/封顶机制按 #88 原规格保留（#88 正文以「read/search 混合组」为设想场景，#89 边界已禁混合段聚——两 Issue 设想冲突处以 #89 边界声明为准，机制不删以备语义放开） |
| shell 输出卡联动（C-⑩ 交付面） | `.shell-result-card` 头部 `>_` 终端图标同源复用 | main.ts appendShellResultCard 头部首子节点 `svgIcon(TERMINAL_ICON_D)`（与 TOOL_ICONS.bash 同值单源）；styles.css `.shell-result-icon` |
| 文件语言图标 | **边界声明独立立项不实现**（Issue「不做」节正文权威） | 豁留注记三处：TOOL_ICONS 定义注释（注册表键=工具名，与扩展名零耦合）+ 单测边界断言（read .py 与 .ts 同图标——扩展名不变色）+ 本表；任务单注记豁留义务履行 |
| registry 单测 | 六类已知 + 兜底断言 | DOM path d = 测试侧字面量锚（七表项 + 未知兜底 + 16 视框/currentColor/1.7px 规格恒等） |

### #89 聚合升级

| 项 | Issue 正文口径 | 落地裁决 |
|---|---|---|
| 语义扩展 | routine 族 → **同名连续段**：判据 = 连续同名 + success + 未手动展开；错误/中止/展开卡断段保持；**混合工具名段不聚**（边界） | finalize 分组 pass 改 `runTool` 同名判定（messages.ts:969-1008）；ROUTINE_TOOL_NAMES 删除（P-09 完备性：实现/测试 grep 零残留） |
| 阈值下调 | TOOL_GROUP_MIN_RUN 3→2（导出常量保持可测锚） | `= 2`（messages.ts:125）；单测以测试侧字面量 1/2 边界锚定（R-40 口径：判据不 import 被测常量，漂移即红——变异 3 实证） |
| 组头信息密度 | 名称×N + 计数徽标（N 着色，同状态色系）+ 总耗时（成员 elapsed 求和，无计时成员不计入）+ 首摘要预览 | buildToolGroup 重构（messages.ts:1033-1077）：`.toolcard-group-label`（「bash × 2」）+ `.toolcard-group-count status-success`（徽标）+ `.toolcard-group-summary`（首成员摘要，ellipsis）+ `.toolcard-group-elapsed`（求和，全员无时源零显示 + :empty 零占位）+ `.toolcard-group-toggle`（展开/收起切换段） |
| 组头图标弱依赖 #88 | 同批落地 | `.toolcard-group-icons`（成员图标集合，#88 注册表同源） |
| 展开形态 | details 平铺成员卡，既有交互/断段语义零改动 | 组体 `.toolcard-group-body` 与 toggle 监听机制原样（仅文案切换段从 label 拆出） |

## 2. 交付自测摘要（门禁全绿亲跑，2026-12-22）

| 门禁 | 命令 | 结果 |
|---|---|---|
| typecheck | `npx tsc --noEmit` | ✅ exit 0（两轮：实现后 + 变异还原后终态） |
| build | `npm run build` | ✅ esbuild Done（host bundle + webview bundle） |
| verify:unit | `npx vitest run test/unit` | ✅ **59 文件 781 用例全绿**（基线 58 文件 747 用例 + 新增 34 + 净重锚零减） |
| verify:integration | `npx vitest run test/integration` | ✅ **8 文件 48 用例全绿** |
| 稳定性 | 受影响 6 文件连跑 ×3 | ✅ 141/141 ×3（无时序敏感新增面；Date.now 受控 mock + toggle waitFor 复用既有 5ms 轮询口径） |

新增用例 34：`test/unit/toolcards-batchC.test.ts`（33：#96 四组 11 + #88 三组 11 + #89 三组 11）+
`test/unit/webview-batch-c.test.ts` ③ 增 1（shell 输出卡终端图标联动锚）。
重锚（带归因零放宽）：`messages-toolcards.test.ts` ③ 四用例（阈值 3→2 / 混合段不聚 / bash 断段
两侧各聚 / 组头文案拆段——断段/展开粘滞/#D-04 路由语义断言原样未放宽）；`visual-spacing.test.ts`
（pills 13→14 / space 档 73·34→75·35 / 总量 109→112——#89 徽标 + #96 状态段 gap 收编 xs 档）；
`visual-typography.test.ts`（xs 13→14 / sm 35→37 / 总量 71→73——#89 组头三段档值消费）。
计数面增量全部亲读归因逐处注记（哨兵语义零触碰：**裸档值违规已合规修复而非重锚**——
`.toolcard-status` gap 4px→`var(--sd-space-xs)` 值不变收编、`.toolcard-group-icons` gap 2px→xs 档）。

## 3. P-10 变异自证（≥1/项；/tmp 备份→变异→定向跑→还原，还原 sha256 核证；逐轮还原完毕再进下一变异）

| # | 变异（注入演练） | 定向跑 | 红计数 | 还原核证 |
|---|---|---|---|---|
| 1（#96） | refresh() statusEl 图标段拼接删除（`statusIcon` 构造不再上屏） | `vitest run test/unit/toolcards-batchC.test.ts` | **5 failed / 28 passed**（四态 D-path + sd-spin 类全红） | sha256 `78a6993a…` 复核一致 + diff 零差异 |
| 2（#88） | `toolIconD` 恒返 WRENCH_ICON_D（分派失效） | 同上 | **10 failed / 23 passed**（七表项分派 + 组头图标集合 + 边界豁留全红） | 同上 |
| 3（#89） | `TOOL_GROUP_MIN_RUN` 2→3（常量漂移，R-40 口径） | `vitest run toolcards-batchC + messages-toolcards` | **9 failed / 57 passed**（bash×2 即聚 + 阈值边界 + 组头四要素 + 重锚面全红） | 同上 |

三变异当轮各自还原完毕（sha256 三次复核均为 `78a6993a90dce9f4ee4a067feb045e2327cb81600b1c8ba028d24adf4fcc38ad`），
/tmp 备份用后即清；还原后全量 781+48 复绿（§2 终态亲跑）。

## 4. FR 追溯（本批三 Issue → 实现文件:位置）

| Issue 验收点 | 实现位置 |
|---|---|
| #96 状态图标族（四态 + 消息级两形 + 警示三容） | webview/render/messages.ts:31-46（WARNING/STOP/STATUS_ICON_D）、:197-203（statusIcon）、:584-593（refresh 图标段）、:1010-1023（aborted-marker / message-error）；webview/main.ts:587-592（错误卡标题）、:630-634（横幅）、:2585-2594（设置状态行）、:2987（调用点去字面前缀） |
| #96 spinner 动画 + reduced-motion 降级 | webview/styles/styles.css:484-493（keyframes + .sd-spin 启用规则）、:887-892（reduce 块降级，#48 口径） |
| #96 emoji 六容清零 | 上述实现位全量替换；源码扫描断言 toolcards-batchC.test.ts ③（三实现文件零命中哨兵） |
| #88 TOOL_ICONS 注册表 + 兜底 | webview/render/messages.ts:60-93（七常量 + TOOL_ICONS + toolIconD + toolGroupIconDs）、:454（卡头分派消费） |
| #88 组头图标集合 | messages.ts:1038-1043（buildToolGroup 图标集合消费）+ styles.css:1781-1786 |
| #88 shell 输出卡联动 | webview/main.ts:367-377 + styles.css:2187-2192 |
| #88 文件语言图标 | **未实现（Issue 边界独立立项）**——豁留注记：messages.ts:71-73 定义注释 + toolcards-batchC.test.ts ③ 边界断言 + 本任务单 §1 |
| #89 同名连续段 + 混合不聚 | messages.ts:121-125（阈值 2）、:969-1002（finalize 分组 pass）；ROUTINE_TOOL_NAMES 删除 |
| #89 组头四要素 | messages.ts:1033-1078（buildToolGroup）+ styles.css:1781-1828（组头六新段规则） |
| #89 总耗时求和（含无计时路径） | messages.ts:430-443（memberToolName/memberSummary/memberFrozenMs 只读面）、:1048-1051（求和） |

## 5. 设计偏差清单（对 Issue 正文/设想的偏离 + 理由）

1. **组头名称×N 用字面工具名（「bash × 2」）而非本地化名**：Issue #89 方案节称「工具本地化名沿用
   类型化渲染的 label 映射」——亲读类型化渲染实现（buildTypedToolBody 五分派）**无任何工具
   label 映射存在**（.toolcard-name 亦字面直出工具名），且 Issue #89 验收标准样例本身即
   「bash × 2」组卡。裁决：组头与 .toolcard-name 同源字面工具名，不新造映射层（防杜撰）。
2. **组头成员图标集合在现语义下恒 1 枚**：#88 设想场景（read/search 混合组）与 #89 边界声明
   （混合工具名段不聚）冲突；以 #89 边界为准，#88 的去重/前 3 封顶机制保留实现与单测（函数面
   直接断言），DOM 面恒单枚。两 Issue 均为同批任务单派发，此处为规格内在张力的显式落档。
3. **组头计数徽标与名称×N 双现 N**：Issue #89 验收「组头四要素（名称×N + 徽标 + 总耗时 +
   首摘要）」字面要求两者并存（徽标 = 独立着色 DOM 段）；按字面落地，冗余为验收口径自带。
4. **TOOL_GROUP_MIN_RUN/阈值与旧组头文案**：旧「读取 × N · 展开/收起」随 routine 族语义
   退役；展开/收起语义保留为独立 `.toolcard-group-toggle` 段（不折叠可发现性不降）。
5. **#96 textContent 形态变化**：状态行由「图标字符+空格+文案」改为「SVG（不入 textContent）+
   纯文案」——既有断言全部为 `toContain("失败")`/`includes("成功")` 类（亲读核对零 toBe 全文
   匹配），语义零放宽重锚零需要；golden 集成面同口径复绿。

## 6. 自检声明

- 写权限范围确认：仅 webview/render/messages.ts、webview/main.ts、webview/styles/styles.css、
  test/（4 改 1 新）、docs/tasks/TASK-056-batchC-toolcards.md——`git status --short` 六改动 +
  一新增亲证，零越界（src/、docs/requirements.md、docs/test-cases.md、docs/verification/、
  DevelopmentGuidelines/ 均未触碰）。
- 无 git 写操作（无 commit/tag/branch/stash；只读 git status 自检）。
- 无平台写操作（GitHub Issue 仅无 token 公共 GET 复核；未回写 Issue 状态/评论——闭环回写属
  总调度职责）。
- /tmp 变异演练零仓库污染（三备份用后即清；sha256 核证记录见 §3）。
- 测试义务履行：#96 含六字符零命中 + SVG path 在位 + reduced-motion 降级锚；#88 含七表项
  分派 + 兜底 + 组头集合 + shell 联动 + 文件语言图标豁留注记；#89 含同名段聚合（bash×2 即聚/
  混合不聚）+ 阈值 2 + 组头四要素（徽标/耗时/首摘要含无计时两路径）；P-10 变异 3 轮全红全还原。
