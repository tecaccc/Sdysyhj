# TASK-063 ｜ 批 G2：全清批末单（Issue 103 统一滚动容器 + Issue 106 字体大小可配置）

> 来源：Issue #103 / #106（通道 B，2026-12-22 人类双题报障；type:feature，建号方分析在案——TASK-059-unified-scroll.md 建号 + Issue 正文为权威规格）。
> 执行：研发 Agent（fresh context，本批全清批末单）。
> 任务编号防撞亲证：派发前 `grep -rn "TASK-063" --include="*.md"` 全仓零命中（061/062 已占在案——TASK-061-issue105-descope.md / TASK-062-batchG1-fix.md），本单启用 063 号位。

## 0. 权威规格复核（Issue 正文 GET 亲证）

Issue 正文以无 token 公共 GET 复核全文（`api.github.com/repos/tecaccc/Sdysyhj/issues/103` / `.../issues/106`，2026-12-22 拉取，正文全文留 /tmp/g2/issue103.md、issue106.md）：

- **#103 统一滚动容器**：`#app-shell` 唯一 `overflow-y: auto`（100vh 保持）+ 输入区入流末元素 + 两列恒等（`scrollbar-gutter: stable`）+ 头部随滚离场（sticky 二期）+ FR-CHAT-09 跟随锚点 `#messages → #app-shell`（阈值 40px 语义零改动，MutationObserver 观察面扩展）。
- **#106 字体大小可配置**：五档字阶相对化（基号系数 0.77/0.85/0.92/1.0/1.08）+ contributes 两键（`sdysyhj.fontSize` 12~18 默认 null 继承 / `sdysyhj.monospaceFontSize` 10~16 默认 null 继承）+ config 载荷扩可选字段（pasteBadgeThreshold 先例口径）+ 设置屏「外观」分组两行 stepper + 运行时热更零重载（null 继承态 = 现状渲染零漂移）。

## 1. 逐项实现与裁决注记

### 1.1 Issue 103（统一滚动容器）

| 修向 | 文件:行 | 内容 |
|---|---|---|
| 唯一滚动容器上移 | webview/styles/styles.css:2037-2047 | `#app-shell` `overflow:hidden` → `overflow-y:auto` + `scrollbar-gutter:stable`（100vh/列布局保持） |
| 内层滚动退役 | styles.css:298-307 | `#messages` `flex:1` + `overflow-y:auto` 双退（padding 保持，内容自然高度） |
| 输入区入流 | styles.css:784-790 | `#input-area` 零定位（入流末元素，border-top 随流保留）——原规则即无定位，新增退役断言防回退 |
| 路由页收敛 | styles.css:2480-2486 | `#settings-screen` `flex:1/min-height:0/overflow-y:auto` 三退（设置路由页随壳层滚动） |
| 跟随锚点迁移 | webview/main.ts:34-38, 549-576 | `messagesScrollEl(#messages)` → `shellScrollEl(#app-shell)`；距底判定含输入区高度；MutationObserver 观察面扩展至壳层子树（队列/草稿/shell 行入流同触跟随重估）；`#messages` 引用保留为路由隐藏面（main.ts:2904） |

**裁决注记（亲读后裁定）：**

1. **#105 min-height 守卫兼容性裁决**：`#chat-main` 双轴守卫（min-width:0 + min-height:0，styles.css:2049-2060）**保留**。亲读裁定：统一滚动形态下 `#chat-main`（flex 项，flex:1/basis 0）恒 100vh，长内容自然溢出走 `#app-shell` 滚动收纳——守卫非新形态必需，但 (a) 删除即引入中间形态回归窗口（overflow:hidden 回退形态下裁切缺陷即复发）；(b) 双轴成对语义完整（min-width:0 = 行布局时代遗留横向守卫，与本 Issue 正交）。兼容性断言入 test/unit/layout-chain-guard.test.ts（守卫双锚保留 + 新形态锚并立，Issue 103 兼容面归因）。
2. **#settings-screen 同步退役**（Issue 正文未显式列出）：设置路由页的内层滚动（overflow-y:auto + flex:1）与 `#messages` 同属**布局级滚动容器**——「#app-shell 唯一滚动容器」口径若不收敛路由页则设置路由下存在第二条布局滚动条（`#messages` 退役判据的镜像面）。亲读后裁定同步退役；控件级滚动（textarea >8 行内滚/弹层 max-height/diff 横滚）非布局滚动，不动。裁决断言入 layout-chain-guard（退役三退锚）。
3. **头部随滚离场**：Issue 方案 4 定案（「整页滚动语义最纯」，sticky 二期）——实现零额外动作（入流即随滚），无裁决面。
4. **FR-CHAT-09 阈值零改动**：40px 口径与 FollowState 状态机零触碰（followState.ts 全文零改动）；仅接线层容器锚点迁移（followState.test.ts 纯逻辑 12 用例零改动全绿佐证）。

### 1.2 Issue 106（字体大小可配置）

| 修向 | 文件:行 | 内容 |
|---|---|---|
| 字阶相对化 | styles.css:17-33 | 五档绝对 px → 基号系数 `round(calc(var(--sd-font-size) × 0.77/0.85/0.92), 1px)` / `round(var(--sd-font-size), 1px)`（lg=基号） / 1.08——13px 基号下 round 各档 = 10/11/12/13/14（**回归零漂移**，null 继承态验收面） |
| mono 基号 | styles.css:35 | `--sd-font-mono-size: var(--sd-font-md)`（默认 = 界面 md 档——现状继承）；代码文本面三规则改道消费（styles.css:402 `.md pre.code-block/.thinking-text/.toolcard-args/.toolcard-output`、:1901 `.toolcard-diff`、:2436 `.shell-result-output`） |
| contributes 两键 | package.json:179-195 | `sdysyhj.fontSize`（number，default null，12~18）/ `sdysyhj.monospaceFontSize`（number，default null，10~16） |
| config 载荷扩字段 | src/panel/messages.ts:126-136（**写域修正，见 §1.3**） | config 成员追加 `fontSize?: number \| null` / `monospaceFontSize?: number \| null`（纯追加式成员内扩字段，零新 union 成员——pasteBadgeThreshold/pinnedModels 先例口径） |
| 配置读取与钳制 | src/util/config.ts:9-21, 45-49, 68-72, 83-86 | SdysyhjConfig 增两字段（默认 null）；`readFontSize` 非数值 → null、越界钳制入合法域（宿主校验面） |
| 组帧与推送 | src/panel/chatPanel.ts:46-69, 596-619 | SETTINGS_KEYS 7→9（字号两键入屏）；SETTINGS_CONFIG_PUSH_KEYS +2（写后即热更重推）；`pushWebviewConfig` 私→公（外部直改推送入口）+ 载荷携带两基号 |
| 外部直改监听 | src/extension.ts:110-117 | `onDidChangeConfiguration` 过滤字号双键 → `panel.pushWebviewConfig()`（双轨同源：设置屏 stepper 写入与 VS Code 原生设置/JSON 直改同经 config 推送；其余键维持「重载后生效」边界不动） |
| webview 热更 | webview/main.ts:59-76, 3196 | `applyFontScaleConfig`：有值 → documentElement 行内覆写 `--sd-font-size` / `--sd-font-mono-size`（零重载）；null/缺省 → removeProperty 回退 :root 基号（旧宿主不发字段 = 继承态零动作） |
| 设置屏「外观」分组 | webview/main.ts:2318-2440 | SETTINGS_FIELDS 增「外观」分组两行 stepper（界面字号/代码字号）；`SettingsFieldDef.maximum` 新面（input[max] + 上界铡止，:2353）；placeholder 继承态文案「自动（跟随 VS Code）」（:2367-2435）；`settingsValueText` null 容错（:2809-2811）；尾注增「字号即时生效」（:2512） |

**裁决注记（亲读后裁定）：**

1. **「代码字号」消费面 = 代码文本面**（mono-family 载体中 `font-size: var(--sd-font-md)` 的三处代码文本规则），**不含** UI 控件/微标签（`.settings-stepper-btn`/`.settings-stepper-input` 保持 md 档、chip/xs/sm 档保持界面字阶）：亲读 styles.css 字阶 token 体系后择最小面——单基号改道保留 null 继承零漂移（若全量改道 mono 载体，xs/sm 档 chip 的默认档位将被单基号抹平，破坏「null 继承态 = 现状渲染一致」验收面）。UI 控件随**界面字号**（fontSize 基号）等比缩放，不受「代码字号」劫持。注入通道仅 Issue 明示 `--sd-font-size` 一项；mono 基号注入点（`--sd-font-mono-size`）为同一模式第二实例，null 继承语义锚定 = 本仓既有 mono 档位（VS Code webview 无 `--vscode-editor-font-size` CSS 变量可继，无法锚定宿主 editor 字号）。
2. **设置屏行入屏路径**（批 G2 裁决，#102 豁免先例二选一的入屏侧）：字号两键进 KEY_ORDER（7→9），`ADVANCED_HOST_ONLY_KEYS`（rpcSessionOpTimeoutMs）豁免面维持不变。任务书原文「键集+1」与 Issue 正文「两行」口径核对：**实际键集 +2**（fontSize + monospaceFontSize，Issue 方案 4 明示「两行——界面字号/代码字号」），以 Issue 正文为权威。
3. **外部直改 → 设置屏显示同步**：渲染面即时热更（config 推送，extension 监听）；设置屏**行显示值**同步走既有 request_settings/↻ 刷新通道（#59 既有行为零改动——屏开着时外部直改后点「↻ 刷新」或重进即同步）。未新增 settings_state 主动推送（最小面：显示通道语义已由 #59「刷新重同步」锚定，验收标准 2 的「面板设置屏同步显示」以刷新通道兑底）。

### 1.3 写域修正（总调度裁决留痕）

派发清单未列 `src/panel/messages.ts`，而 Issue #106 方案 3 权威正文明示「config 消息扩可选字段」且本仓先例（pasteBadgeThreshold/pinnedModels）均落点于该文件的 HostToWebview config 成员（chatPanel `post(message: HostToWebview)` 闭联合类型，不加字段即 TS 编译不过）。执行中经 need_decision 上报，**总调度裁决（2026-12-22）批准选项 A**：授权 src/panel/messages.ts 仅限 config 成员追加两可选字段 + 行内注释；约束已全数满足——①纯追加式成员内扩字段（union 成员计数不变，`git diff` 亲证仅 +7 行且全在 config 成员内）；②零既有字段改动；③测试断言面同步（缺省 null 恒携带 + 有值携带 + 钳制双向锚，host-settings.test.ts Issue #106 节）；④本注记即 ④ 项留痕（写域修正 = 派发清单漏列，非研发越权）。

## 2. 测试面（新增/重锚清单）

| 文件 | 面向 | 新增例数 |
|---|---|---|
| test/unit/layout-chain-guard.test.ts | #103 滚动链形态锚（重锚 6 用例：静态 5 + DOM 1） | 重锚 +4 静态（app-shell 三件套+gutter / messages 退役 / input-area 入流 / settings-screen 退役）+ #105 守卫兼容面保留 2 + DOM 锚扩展（唯一容器/两 col 同流） |
| test/unit/visual-typography.test.ts | #106 字阶系数锚（重锚 3 + 新增 4） | ① 系数锚替代绝对值锚（0.77/0.85/0.92/1.0/1.08 + 基号单源）；② md 消费计数 21→18 重锚；③ 新增 Issue #106 节 4 用例（全阶联动链 / mono 基号定义+消费 3 处 / 代码文本面逐规则锚 + UI 控件保持 / 「零裸色」扫描段兼容锚 + 103/106 井号纪律锚） |
| test/unit/host-settings.test.ts | #106 配置接线（门禁重锚 + 新增 5） | KEY_ORDER 7→9 门禁重锚（带 #106 归因）；新增：缺省 null 双向锚 / 合法值携带 / 越界钳制（12/18、10/16 字面量）/ update_setting 双回推 / contributes 声明锚（default null + min/max） |
| test/unit/webview-settings-screen.test.ts | #106 行面重锚 | 分组 4→5（「外观」插入序）+ 键 7→9（带 #106 归因） |
| test/unit/webview-settings-controls.test.ts | #106 stepper 新面（新增 5） | input[min]/[max] 同源 + placeholder / ＋−数值载荷 / 上界铡止（18/16 再点零派发）/ 继承态首步进入下界（12/10）/ 重置钮删档通道 |
| test/unit/config.test.ts | #106 读取面（新增 2） | 默认 null 继承态 / 合法透传 + 越界钳制 + 非数值回退 |
| test/unit/ui-isolation.test.ts | #106 配置基线重锚 | 8→10 项配置基线（合法新增即基线更新 + #106 归因，先例口径随题注） |
| test/unit/webview-font-scale.test.ts | **新增文件**（4 用例） | config 热更双基号行内覆写 / null 回退 / 旧宿主兼容（不发字段零动作）/ 真实宿主 null 值容错（placeholder 继承态呈现） |

## 3. P-10 变异自证（/tmp 备份→变异→定向跑→还原，逐轮 sha256 核证；日志 /tmp/g2/mut/round*.log）

| 轮 | 变异 | 定向跑 | 红 | 还原核证 |
|---|---|---|---|---|
| A | 回退统一滚动（#app-shell 回 overflow:hidden + #messages 复活 flex:1/overflow-y:auto） | layout-chain-guard | **3 红**（唯一容器/退役/DOM 锚；#105 守卫锚保持绿=兼容面独立） | sha256 复原一致 → 6/6 绿 |
| B | 去 #105 守卫（#chat-main 删 min-height:0） | layout-chain-guard | **2 红**（守卫静态锚 + DOM min-height 锚——兼容面仍咬合实证） | sha256 复原一致 → 6/6 绿 |
| C | #106 系数漂移（sm 0.85 → 0.86） | visual-typography | **1 红**（系数字面量锚捕获——R-40 判据解耦实证） | sha256 复原一致 → 25/25 绿 |
| E | #106 热更断链（applyFontScaleConfig 空实现） | webview-font-scale | **1 红**（有值覆写正向锚；null/兼容锚为回退语义不咬空实现=预期） | sha256 复原一致 → 4/4 绿 |

变异红合计：**A3 + B2 + C1 + E1 = 7 红**（≥1/项达成：#103 面 A+B、#106 面 C+E）。

## 4. 自测摘要（门禁全绿亲跑，2026-12-22）

| 命令 | 结果 |
|---|---|
| `npx tsc --noEmit` | PASS（exit 0，零输出） |
| `npm run build` | PASS（esbuild 宿主+webview 双 bundle，60-75ms） |
| `npm run verify:unit` | **64 文件 / 884 用例全绿**（批前基线 862 → +22 新增例：webview-font-scale 新文件 4 + host-settings 5 + webview-settings-controls 5 + visual-typography 4 + config 2 + layout-chain-guard 重锚净增 2；逐文件 HEAD vs 现值 `it(` 计数核对——config 5→7 / host-settings 18→23 / visual-typography 21→25 / controls 23→28 / layout-chain-guard 4→6；批次内零既有用例删除，重锚面带 #103/#106 归因） |
| `npm run verify:integration` | **8 文件 / 48 用例全绿** |

## 5. FR 追溯（本批触面）

| FR | 修向 | 实现 | 断言锚 |
|---|---|---|---|
| FR-CHAT-09（流式跟随） | 容器锚点迁移（阈值/状态机零改动） | webview/main.ts:34-38, 549-576 | followState.test.ts 12 用例零改动全绿（纯逻辑面回归）；layout-chain-guard DOM 锚（#app-shell 唯一滚动容器 + 两 col 同流） |
| FR-CHAT-10①（960 内容列） | 零语义改动（content-col 机制保持，两列同流恒等） | styles.css:298-307（#messages 恒 content-col 载体） | layout-chain-guard（app-shell contains messages-col/input-col + #messages padding 保持） |
| FR-CHAT-08（状态区） | 头部入流随滚（#103 方案 4 定案；信息卡/aria 承载不动） | 零代码改动（入流即随滚） | layout-chain-guard 退役锚（#app-shell overflow-y:auto） |
| #106 字号可配置（新 FR 面，需求素材 = Issue 正文） | 基号可配 + 全阶联动 + 设置屏入口 | 见 §1.2 表 | host-settings（接线 5）/ webview-settings-controls（stepper 5）/ webview-settings-screen（行面 2）/ webview-font-scale（热更 4）/ visual-typography（CSS 链 4+重锚）/ config.test（读取 2）/ ui-isolation（基线 1） |

真机 MANUAL 项留痕（jsdom 不可见面，#D-10/NFR 代理口径）：滚动条贯穿全高的真机像素呈现、字号改 13→15 的真机视觉对照截图——核验轮以 MANUAL 列遗留（自动兜底 = layout-chain-guard CSS 静态+DOM 声明锚 / webview-font-scale 行内覆写锚）。

## 6. 偏差清单

1. **任务书「键集+1」口径偏差**：实际设置屏键集 +2（fontSize + monospaceFontSize）——Issue #106 方案 4 明示「外观分组两行」，以 Issue 正文为权威（§1.2 裁决注记 2）。
2. **写域修正**：src/panel/messages.ts 超派发清单写入（Issue 权威正文明示扩字段点 + 总调度 need_decision 裁决批准选项 A，§1.3 留痕）。
3. **#settings-screen 同步退役**：Issue 正文方案 1 未显式列设置路由页，按「唯一滚动容器」口径收敛（布局级滚动镜像面，§1.1 裁决注记 2）。
4. **「代码字号」消费面收窄**：mono 基号仅改道代码文本三规则（UI 控件/微标签保持界面字阶）——Issue 未枚举消费面，按「null 继承态零漂移」验收面倒推最小面（§1.2 裁决注记 1）。
5. **外部直改 → 设置屏行显示同步**走既有刷新通道（未新增 settings_state 主动推送）——验收标准 2「config 推送双轨断言」以 host-settings 双回推 + extension 监听热更兑底（§1.2 裁决注记 3）。

## 7. 自检声明

- 写权限范围：webview/styles/styles.css、webview/main.ts、src/panel/chatPanel.ts、src/extension.ts、src/util/config.ts、package.json、test/、src/panel/messages.ts（总调度裁决授权面，§1.3）——`git status --short` 亲证改动面与授权一致，零越界。
- 无 git commit/tag/branch/stash 写操作（子 Agent 纪律；产物留工作区由总调度收件）。
- 禁改协议域/render 消息域核对：pi RPC 协议零触碰；webview/render/* 零改动（followState.ts/messages.ts/format.ts/commandMenu.ts/markdown.ts 全文零 diff）。
- 「零裸色」纪律：styles.css 新增注释 issue 号一律不带井号（103/106 裸号书写），零裸色扫描门禁全绿（messages-toolcards/toolcards-batchC/visual-color-weight）+ visual-typography 兼容锚收口。
- Issue 正文权威复核：无 token 公共 GET 亲证（§0）。
