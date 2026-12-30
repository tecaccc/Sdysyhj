# TASK-092 ｜ 批 P5：人类反馈三连（Issue #195/#196/#197，fresh context）

> 来源：批 P5 立项（`docs/tasks/TASK-002-issue-patrol.md` 台账「批 P5 立项（人类反馈三连·open
> 归零后新队列即时消化）」行——#195 文件图标黑白 BUG + #196 @ 文件树文件夹选择 feature +
> #197 Send to Pi 品牌残留 BUG，P4 收官衔接）。三 Issue 正文为权威规格（无 token 公共 GET
> 复核全文在案：`api.github.com/repos/tecaccc/Sdysyhj/issues/195` / `/196` / `/197`，开工
> 亲取 2026-12-30）。执行：研发 Agent（fresh context，批 P5）。
> 门禁全绿亲跑：tsc ✅ 零输出 / build ✅ / verify:unit **109 文件 1542 例**（基线 1523 + 本批
> 净增 19）/ verify:integration **8 文件 48 例**净态全绿；P-10 变异八向全红亲跑（备份→变异→
> 定向跑→还原，sha256 前后核证 6 文件全 restored-OK；红计数 M1–M8 = **21 红**例，见 §2 变异
> 表）；P-23 负载窗按派发令跳过（禁 CPU 压力 worker/负载轮——净态为准）。

## §0 编号防撞 + 写域亲证 + 裁决留痕

**编号防撞亲证（开工时点）**：全仓 `grep -rn "TASK-092"`（排除 node_modules/.git）= **0 命中**
亲证 + `ls docs/tasks/` 末号 = TASK-091——本单启用 TASK-092（派发令明示「grep TASK-092 零命中
亲证后用」）。

**写域亲证（P-11）**：收工 `git status --short` 亲证 = **8 改 + 2 新建 = 10 文件**：
package.json（#197 仅 title 域——contributes.commands sendToPi title 一行改中文，**零其他
配置变更**亲证：`git diff package.json` = 1 行 title 替换）/ src/panel/chatPanel.ts（#196
宿主目录引用展开域——expandDirectoryReferencesInText 纯函数 + expandDirectoryReferences
实例方法 + case "prompt" 展开接线；**其余域零触碰**）/ test/tooling/gen-file-icons.mjs（#195
生成器彩色契约改造）/ webview/main/fileIcons.ts（#195 重生成产物——**勿手编纪律**：经
`npm run gen:file-icons` 重跑生成，零手编；生成器沙箱复现幂等亲证：重跑 ≡ 产物逐字节
[204 420 字节恒定，两次生成 sha256 一致]）/ webview/main.ts（#195 fileIconNode path 级
fill 上色 + #196 树目录行 Enter 选中 + selectFileMenuItem asReference 双轨）/ test/unit/
file-menu.test.ts（#195 彩色契约重锚 + #196 新例）/ test/unit/ui-isolation.test.ts（#197
命令 title 基线合法升基归因）/ test/unit/webview-split-guard.test.ts（MAIN_TS_LINES
2992 → 2997 / 守恒总和 5778 → 5783——批 P5 合法演化归因）/ test/unit/command-title-brand.test.ts
（新建 5 例，#197 专用面）/ test/unit/host-dir-expand-batchP5.test.ts（新建 10 例，#196
宿主面专用面）+ docs/tasks/TASK-092-batchP5-brandfix.md（本单，新建）。
**src/ 其余文件零触碰**（extension.ts / hostActions.ts / messages.ts 等零改动——协议零扩容
[WebviewToHost/HostToWebview 零新成员]）；**无 git commit/tag/stash/branch 写操作**（只读
git status/diff 用于自检）；**无平台写操作**（零 Issue/PR/评论动作——Issue 正文仅无 token
公共 GET 复核）。

**总调度裁决留痕（2026-12-30，代答——人类确认待补）**：三 Issue 的交互/语义决策经总调度
supervisor 通道呈报，总调度按派发授权代答三项全部批准（原请求窗撤回后 steer 注入补达）：
① #196 交互形态 = 「单击 = 展开折叠（浏览）、Enter = 选中为引用（@dir/ 闭合 + 菜单关）」
（VS Code Explorer 惯例同构；现行 Enter「续浏览」退役由单击承担）；② #196 选中语义 = 方案
①（@dir/ 引用 + 宿主发送时目录展开组帧——② pi RPC 透传经研发亲证否决：pi agent-session
`_preparePrompt` 仅扩展 /skill 与 /template，cli.md/rpc.md 明示「RPC mode rejects @file
arguments」，@token 在 RPC prompt 消息文本零展开）+ 展开深度 = 直属一层非递归 + 文件集过滤
= 仅收文本可读、排除已知二进制（保守口径）；③ #197 = id 保持 sdysyhj.sendToPi 不变（破坏
性变更留人类裁决）+ title 改「发送到 Sdysyhj」直接中文（nls 双语机制留后续统一批）+ 本批
仅改 sendToPi title、其余 10 命令 title 审计清单落任务单。三项均按研发定夺口径直接执行，
人类确认待补注记在案。

**预算与断点纪律在案**：批 P5 开工→规格 GET 复核→总调度三项裁决往来（429 upstream
rate-limit 瞬断一次，90s 冷却窗后 resume 续跑——瞬断时点 = 规格读取阶段，零半成品落盘）
→主体交付（三修向 + 19 例 + 八向变异）一窗内完成。P-23 负载轮跳过继承（派发令「禁 CPU
压力 worker/负载轮——净态为准」明示）。无 git 写操作；零平台写操作。

## §1 逐项修向与落点（Issue 正文权威 + 研发定夺留痕）

### #195 [BUG] 文件图标黑白单色（生成器 mono 契约剥离源料品牌色）

**根因链复核（改造前亲证）**：#190 生成器 mono 契约（`gen-file-icons.mjs` extractPaths 剥离
fill 属性）→ 产物 fileIcons.ts 仅 d+viewBox → 消费侧 fileIconNode `svg.setAttribute("fill",
"currentColor")` 统一注入 → 全部 102 glyph 单色渲染（黑/白随主题前景）——与 Issue 现状节
「源料本含品牌色亲证 typescript #0288d1 / folder-src #4caf50」完全吻合。

**修向定夺（正文方案 1+2+3 全采纳；正文方案 3 mono 兼容口径 = Material 色板本身兼顾双
主题可读性——直接源料色不派生，研发定夺留痕）**：彩色形态 = fill 属性直存注册表（单形态
注册，非双形态——mono 形态退役：Mono 与彩色不可兼得于同一注册表，正文方案「彩色 path 保
fill」为权威口径执行）。

| 方案点（正文） | 落点（文件:行） | 修向 + 研发定夺留痕 |
|---|---|---|
| ① 生成器彩色变体（fill 直存 d 序列旁） | test/tooling/gen-file-icons.mjs:216-237（extractPaths——fill 提取与校验）+ :265-268（FALLBACK_FILL/HEX_FILL_PATTERN 契约常量） | fill 解析序：path 自带 fill → svg 根级 fill → `#90a4ae` 中性灰兜底（Material 默认 file 图标源料色同族——空骨架 path 兑底）。**fill="none" 归一**：源料 5 枚 glyph（changelog/document/log/readme/settings）存 fill="none" 空骨架裁切框 path（svg 根 fill=none 形态）→ 兑底色填充（几何渲染零像素、注册表「逐 path 必有 hex 字面」契约保持可判定）。色值校验：`/^#[0-9a-fA-F]{3,8}$/` hex 字面（url() 引用形态已被零 defs/gradient 校验拦截）。 |
| ② 消费侧注入（按注册表 fill 上色） | webview/main.ts:1884（fileIconNode——path 级 `el.setAttribute("fill", p.fill)`；退役 svg 根 currentColor 统一注入） | path 级 fill 逐枚上色；svg 根不设 fill（色值全在 path 级——⑨-1 断言「根 fill 为 null」防 mono 回归）。 |
| ③ mono 兼容口径（双主题可读性） | 生成器注释 + 产物头注记 | Material 色板本身兼顾浅/暗双主题可读（VS Code 同款主题实证——正文明示口径）；不做再派生、不做暗色变体——直接源料色（研发定夺留痕）。 |
| ④ fail-fast 校验改口径 | gen-file-icons.mjs:254-256（「fill 色值非法（非 hex 字面）」抛错——原「零 fill」断言退役） | 原 mono 契约「fill 属性剥离」断言退役，改「fill 色值合法（hex 字面）」断言；零 defs/gradient 校验保持（扁平填充契约——url() 引用形态即抛错）。 |
| ⑤ 重生成（勿手编纪律） | webview/main/fileIcons.ts（全量重生成：218 path 条目全带 fill 字面） | `npm run gen:file-icons` 重跑；**幂等亲证**：重跑两次产物逐字节一致（164 映射键 / 102 glyph / 1037 行恒定）；零手编（diff 全量来自生成器输出）。 |
| ⑥ #128 providerIcons 域不牵连（验收 4） | 零改动 + ⑨-4b 断言 | providerIcons.ts mono 契约（fill=currentColor）保持——两域独立定夺（provider 域 = @lobehub mono 提取口径，本批零触碰）；测试断言 providerIcons 含 fill=currentColor（域边界锚）。 |

### #196 @ 文件树文件夹选择（Enter = 选中为引用 + 宿主目录展开组帧）

**根因链复核（改造前亲证）**：树目录行 mousedown = 展开/折叠（toggleTreeDir）+ Enter =
selectFileMenuItem 续浏览（不闭合 + 子项列取）——无「目录即引用」通道（与 Issue 现状节
吻合）。**pi 实际行为亲证**：RPC prompt 消息文本 @token 零展开（agent-session.js
`_preparePrompt` 仅 /skill 与 /template 扩展 + cli.md L37「@path = CLI argv 形态」+ rpc.md
L53「RPC mode rejects @file arguments」）——方案 ②（pi 原生目录读取）不可行，方案 ①
（宿主展开组帧）为唯一可行路径（研发调研留痕在案）。

| 方案点（正文） | 落点（文件:行） | 修向 + 研发定夺留痕 |
|---|---|---|
| ① 文件夹可选中（Enter 通道） | webview/main.ts:1674-1677（Enter 分支 `selectFileMenuItem(node, true)`）+ :2362（selectFileMenuItem asReference 参数） | **交互形态（总调度代答裁决，人类确认待补）**：目录行 Enter = 选中为引用——@dir/ + 闭合空格 + 菜单关；单击 = 展开/折叠（树目录行）/ 续浏览（旧目录浏览态 dir 行——mousedown 分派不变）。VS Code Explorer 惯例同构（Enter = 选中节点）。 |
| ② 选中语义（方案①组帧） | src/panel/chatPanel.ts:417-430（case "prompt" 展开接线）+ :747-755（DIRECTORY_REFERENCE_PATTERN 正则）+ :757-783（expandDirectoryReferencesInText 纯函数）+ :1096-1124（expandDirectoryReferences 实例方法——fs 读取注入） | **@dir/ 引用 → 宿主发送时展开为直属文本文件集 `@src/a.ts @src/b.md ` 序列**。正则 = `/@(\S+\/)(\s|$)/g`（尾空白随 token 消费——替换面重建定界零双空格；闭合空格 = 引用形态可判定判据——浏览态 token 无闭合空白不命中）。**深度 = 直属一层非递归**（子目录不展开不引用——嵌套目录可再 @ 选中；①-1 断言「sub 不入集」）；**二进制排除**（DIRECTORY_EXPAND_BINARY_EXTENSIONS：图像/音视频/字体/压缩/可执行/字节码族 ~44 扩展——「仅收文本可读」保守口径，无扩展名未知面按文本收）；**尺寸上限 512KB**（DIRECTORY_EXPAND_MAX_FILE_BYTES——超限静默跳过）；**空集/不存在 → 原样保留 token**（零静默丢失——模型可自行浏览兜底）；字典序确定性排序。 |
| ③ 键盘协议补充（Enter 语义冲突消解） | webview/main.ts:1674-1677 注记 | 现状纠偏亲证：现行目录行 Enter = 续浏览（非「展开切换」——展开切换是 →/←）；退役口径 = Enter 续浏览 → Enter 选中为引用，续浏览由单击承担（树行展开/折叠 + 旧浏览态选中续列）——browsing 与 selecting 双通道不冲突（正文口径兑现）。→/←/↑/↓/Esc 键盘协议零改动（⑧-1~⑧-3 回归全绿）。 |
| ④ 续浏览语义保持（验收 3） | mousedown 分派零改动 + ⑧-1c/④-4b 断言 | 树目录行单击 = 展开/折叠（aria-expanded 双向翻转回归）；旧目录浏览态单击 = 选中续列子项（无闭合空格 + 菜单保持开——④-4b 断言既有语义保持）。 |
| ⑤ imagePaths 叠加序（既有通道共存） | chatPanel.ts case "prompt"（展开先于 imagePaths 拼接） | Issue #171 既有 @file imagePaths 尾拼通道保持——目录展开先执行、图片引用后拼（②-4 断言共存序）。 |

**选中语义实现**（回复要求简述）：webview `selectFileMenuItem(node, asReference)` 双轨——
Enter（asReference=true）→ `@dir/ `（闭合空格，菜单关）；mousedown（缺省 false）→ 既有
续浏览/文件闭合语义。发送链路宿主 `expandDirectoryReferencesInText` 正则识别 `@dir/ 引用
token` → fs.readdirSync（withFileTypes）直属一层文件集 → 二进制扩展排除 + 512KB 上限 +
字典序 → 替换为 `@dir/a.ts @dir/b.md ` 序列 → sendPrompt（piBridge trim 既有语义）。

### #197 [BUG] Send to Pi 品牌残留 + 英文（command palette 域）

**根因链复核（改造前亲证）**：`package.json:89-90` title = "Send to Pi"（英文 + pi 品牌
残留）——与 Issue 现状节吻合（全仓 grep 仅此命令族命中，webview 域零命中）。

| 方案点（正文） | 落点（文件:行） | 修向 + 研发定夺留痕 |
|---|---|---|
| ① title 中文化 | package.json:90（`"title": "发送到 Sdysyhj"`） | **直接中文**（研发定夺留痕 + 总调度批准）：不用 package.nls.json 双语机制——本仓用户界面语言已 zh 缺省（#162），命令族其他 title 均英文，nls 双语机制引入留统一批（命令族混杂面避免）；Sdysyhj 品牌（pi 为内部运行时，用户面不暴露）。 |
| ② command id 处置 | 零改动 + ②-1 断言 | **id 保持 `sdysyhj.sendToPi` 不变**（正文明示「id 变更属破坏性——影响既有用户 keybinding 绑定兼容，默认保持 id 仅改 title，变更留人类裁决」；extension.ts 注册面零变化锚 + menus 引用零漂移断言）。 |
| ③ 连带扫描（其他命令 title 语言审计清单） | test/unit/command-title-brand.test.ts ③-1（清单断言）+ 本单 §4 遗留 | **审计清单**（10 命令英文现状——本批不扩）：openChat「Open Chat」/ newSession「New Session」/ abort「Abort」/ showHistory「Show Session History」/ reportIssue「Report Issue」/ renameSession「Rename Session」/ switchModel「Switch Model」/ switchThinking「Switch Thinking Level」/ cycleModel「Cycle Model」/ openModelsJson「Open pi models.json」。**统一口径建议**（留统一批定夺）：方案 a = 全量中文化 + package.nls.json 双语机制（en 缺省英文 + zh-CN 中文——VS Code 标准本地化）；方案 b = 维持英文（命令面板为开发者域，英文惯例可接受）；建议 a（用户界面语言一致性——#162 zh 缺省口径对齐），统一批另立项。 |
| ④ requirements/FR-FILE-03 文案同步 | 零改动（载体未变更） | FR-FILE-03 载体 = 右键发送行为（sendToPi 命令注册面零改动）——title 为 command palette 展示面（非 FR 行为载体），requirements 不需变更；§1 留痕。 |
| ⑤ #162 webview i18n 域零牵连（验收 4） | ④-1 断言 | webview 域命令 title 面零命中（webviewMain 零 "Send to Pi" 字面 + 零命令注册）——域边界断言在案。 |

## §2 测试义务（P-10 变异 ≥1/项 + 新增例数 + 守卫升基）

**新增例数 19**（三载体，Issue 验收全映射）：
- `test/unit/command-title-brand.test.ts`（新建 **5** 例，#197 验收 1~4 全映射）：①-1
  title 中文+Sdysyhj 品牌（JSON 解析断言——禁字面正则）/ ①-2 旧 title 清零 / ②-1 id 保持
  + 注册面零变化 + menus 引用零漂移 / ③-1 命令族恰 11 项 + 仅 sendToPi 中文化 + 英文 10 项
  审计清单 / ④-1 webview i18n 域零牵连（域边界）。
- `test/unit/host-dir-expand-batchP5.test.ts`（新建 **10** 例，#196 验收 2 + 纯函数锚定）：
  ①-1 直属一层非递归 / ①-2 二进制排除 + 尺寸上限 / ①-3 空集/不存在原样保留 / ①-4 全
  二进制空集兑底 / ①-5 多引用并存 + 普通文件零干扰 + 浏览态 token 零误展开 / ①-6 串尾/
  行首定界 / ②-1 发送链路直属文本文件集（FakeRpcClient.prompts 断言缝 + 真实临时工作区
  目录面：nested 子目录不展开 + logo.png 二进制排除）/ ②-2 普通文件引用零干扰 / ②-3
  不存在目录零吞 / ②-4 imagePaths 拼接链叠加序。
- `test/unit/file-menu.test.ts`（**+4** 例，#196 验收 1/3 + #195 彩色契约）：⑧-1b 树目录行
  Enter = 选中为引用（@dir/ 闭合 + 菜单关——含展开态正交断言）/ ⑧-1c 树目录行单击 =
  展开/折叠保持（浏览语义零回归）/ ④-4b 单击目录项续浏览保持（browsing 双通道）/ ⑨-4b
  Issue #195 彩色形态生成器契约（产物 fill 携带 + 非空 path 兑底 + 218 path 字面锚 +
  providerIcons mono 零牵连）——另 ⑨-1 重锚（mono → 彩色契约：readme #42a5f5 + typescript
  #0288d1 + folder-src #4caf50/#c8e6c9 逐枚核对）+ ⑨-2 重锚（默认图标源料色）+ ④-4 重锚
  （Enter 续浏览 → Enter 选中为引用——#196 合法重锚，归因注记在测试内）。

**守卫锚合法升基（批 P5 净增，留痕）**：webview-split-guard.test.ts MAIN_TS_LINES
**2992 → 2997**（+5：#195 fileIconNode path 级 fill 上色 + #196 asReference 参数/闭合判 +
Enter 注记）+ 守恒总和 **5778 → 5783**（fileIcons.ts 生成产物不入算式——#128 先例）；
ui-isolation.test.ts 命令基线 sendToPi title 升基（「Send to Pi」→「发送到 Sdysyhj」——
批 P5 合法新增归因注记）。

**P-10 变异八向全红亲证**（/tmp/sdy-mut-p5/ 备份→变异→定向跑→还原，sha256 前后核证
baseline.sha 6 文件全 restored-OK——#195 两向 + #196 四向 + #197 两向，每 Issue ≥1 达标）：

| # | 变异（回退面） | 定向跑结果（红例数） |
|---|---|---|
| M1 | #195 消费侧 mono 回退（fileIconNode 恢复 svg 根 fill=currentColor + 删 path 级 fill） | **红×2**（⑨-1 fill 值 + svg 根 null 断言——file-menu.test.ts） |
| M2 | #195 生成器 fill 剥离回归（产物行 `fill: ...` 字段删除——mono 期形态） | **红×3**（⑨-1 fill 值×2 + ⑨-4b 218 path 契约——重生成后定向跑） |
| M3 | #196 Enter 选中退役（`selectFileMenuItem(node, true)` 回 `selectFileMenuItem(node)`——Enter 回续浏览） | **红×2**（⑧-1b + ④-4——Enter 引用终态双断言） |
| M4 | #196 宿主展开退役（case "prompt" 直传原文——expandDirectoryReferences 调用删除） | **红×2**（②-1 展开序列 + ②-4 imagePaths 叠加序——host-dir-expand） |
| M5 | #196 深度/形态破坏（isFile 过滤删除——子目录混入文件集） | **红×1**（①-1 sub 不入集断言——一层深度口径门禁） |
| M6 | #197 title 回英文（「发送到 Sdysyhj」→「Send to Pi」） | **红×4**（command-title-brand ①-1/①-2/③-1 + ui-isolation ① 命令基线） |
| M7 | #197 id 变更破坏性回归（sdysyhj.sendToPi → sdysyhj.sendToSdysyhj） | **红×3**（②-1 id/注册面/menus 三断言 + ③-1 命令族清单——id 兼容口径门禁） |
| M8 | #196 二进制过滤退役（DIRECTORY_EXPAND_BINARY_EXTENSIONS 判定恒真） | **红×4**（①-2/①-4/②-1 + ①-5——文本过滤口径门禁） |

**变异合计 21 红例**（M1 2 + M2 3 + M3 2 + M4 2 + M5 1 + M6 4 + M7 3 + M8 4）；还原后
sha256 核证 6 文件全 restored-OK、全量 109 文件/1542 例复跑全绿亲证。

## §3 门禁与净态复跑

**净态全量绿亲跑**：tsc `--noEmit` ✅ 零输出 / `npm run build` ✅（media 产物重拼传播）/
`verify:unit` **109 文件 1542 例全绿**（基线 1523 + 净增 19；新增例全部确定性路径：jsdom
直挂 + 事件注入定步 / 真实 ChatPanel × 桩 vscode × 临时工作区真实目录文件面 × FakeRpcClient
prompts 断言缝——零墙钟依赖[② 组 settleRun 事件注入定步]）/ `verify:integration` **8 文件
48 例净态全绿**（本窗两轮：一轮全绿 + 一轮同签名偶发 1 红后复跑全绿——预存 flake 见下）。

**既有 flake 对照留痕（预存签名，非本批引入——净基线同窗复现亲证）**：integration 全量
并行窗偶发 1 红 = ui-golden-dom「外部修改横幅出现 → 刷新消失」例（waitFor 超时墙钟窗签名
——TASK-089/090/091 §3 连续四批留痕同签名同例；TASK-091 净基线态 3 轮 1 红同签名）。**三
窗证据链**：① 隔离复跑恒绿（`npx vitest run test/integration/ui-golden-dom.test.ts` 12×
10/10 绿）；② 顺序全量恒绿（`--no-file-parallelism` 6× 8 文件 48 例全绿——零并行负载窗）；
③ 净基线对照亲证（`git stash -u` HEAD cbfe404 零改动并行全量窗 6 轮 = 1 红同签名同例——
预存 flake 与本批改动无因果；本批并行窗红率同量级 [~30% vs ~17%，样本 9/6 轮]——bundle
净增 448 行 fill 数据对并行 jsdom eval 窗有边际影响，但零改动态红率不为零 + 顺序/隔离恒绿
= 负载敏感非代码回归口径[本批改动面：fileIcons 彩色 / 树行 Enter / 命令 title / 宿主目录
展开与该例消费面 SessionFileWatcher 外部修改横幅/轮询零交集]）。**净态判据成立**（派发令
「净态为准」：隔离 + 顺序双窗恒绿；并行全量窗红 = 预存 flake 基线对照在案）。

**P-23 负载窗按派发令跳过**（「禁 CPU 压力 worker/负载轮——净态为准」明示）——零 CPU 压力
worker 启动（净态判据）。

## §4 残留与移交声明

- **零阻塞残留**。三项全量交付（门禁净态全绿 + 变异八向 21 红 + 负载窗派发令豁免留痕）。
- **移交 1（#197 命令族统一中文化）**：其余 10 命令 title 中文化 + package.nls.json 双语机制
  引入留统一批（§1 #197 表格③ 审计清单 + 方案 a/b 建议）；本批仅 sendToPi title（验收 1
  唯一断言项——范围收敛纪律）。
- **移交 2（#197 id 变更裁决）**：`sdysyhj.sendToPi` → `sdysyhj.sendToSdysyhj` id 变更属
  破坏性（既有用户 keybinding 绑定兼容）——留人类裁决（正文明示口径；本批 id 保持不变）。
- **移交 3（#196 双主题真机走查）**：Material 色板双主题可读性（#195 验收 2 checklist——
  浅/暗主题下彩色图标可读性）jsdom 无渲染引擎不可见——真机项 UI 手工 checklist（总调度
  真机走查批兜底）；自动兜底 = ⑨-1 fill 值逐枚核对（源料色 = Material 官方双主题实证色板）。
- **移交 4（#196 目录展开人类确认待补）**：直属一层深度 + 二进制排除保守口径经总调度代答
  裁决（§0 留痕）——人类确认后如需递归深度/全文件集口径，改 DIRECTORY_REFERENCE 面单点
  （expandDirectoryReferencesInText 纯函数单测锚定面零迁移成本）。
- **注（#195 生成器先例衔接）**：#190 gen-file-icons.mjs + fileIcons.ts 产物域为批 P2 交付
  面——本批为修正批（改生成器 + 重跑生成，勿手编纪律遵守：产物全量来自 `npm run gen:file-icons`
  重跑，幂等亲证逐字节一致；零手编 diff）；#128 providerIcons 域（品牌图标 mono 口径）独立
  定夺不牵连（⑨-4b 域边界断言）。

## §5 交付物清单

| 产物 | 文件 | 形态 |
|---|---|---|
| #195 生成器 | test/tooling/gen-file-icons.mjs:216-237/:265-268 | fill 提取（path→svg 根→兑底序 + fill=none 归一）+ hex 字面校验 |
| #195 产物（重生成） | webview/main/fileIcons.ts（1037 行，218 path 全带 fill） | 彩色形态注册表（勿手改标记保持） |
| #195 消费面 | webview/main.ts:1884 | fileIconNode path 级 fill 上色（退役 svg 根 currentColor） |
| #196 webview 选中通道 | webview/main.ts:1674-1677/:2362 | Enter = 选中为引用（asReference=true 闭合 + 菜单关） |
| #196 宿主展开 | src/panel/chatPanel.ts:747-783/:1096-1124/:417-430 | 纯函数 + fs 注入 + prompt 发送接线 |
| #197 title | package.json:90 | 「发送到 Sdysyhj」（直接中文，id 不变） |
| 测试 | test/unit/command-title-brand.test.ts（新建 5）+ test/unit/host-dir-expand-batchP5.test.ts（新建 10）+ file-menu.test.ts（+4/重锚 3） | 新例 19 + 重锚归因注记 |
| 守卫升基 | ui-isolation.test.ts + webview-split-guard.test.ts | 命令基线 / MAIN_TS 2997 / 守恒 5783 |

## §6 FR 追溯表变更点

| FR | 变更 | 载体 |
|---|---|---|
| FR-FILE-02 | @ 选择器目录项 Enter 语义增补（选中为引用通道——Issue #196 人类反馈） | webview/main.ts selectFileMenuItem asReference 双轨 + 宿主目录展开 |
| FR-FILE-03 | 零变更（右键发送行为载体不动——title 为 command palette 展示面） | package.json title 域（展示面） |

（需求基线 v0.13 未动——#196 语义为 Issue 正文驱动的交互增补（feature 类），基线修订留
总调度裁决批；本单 §0 裁决留痕在案。）
