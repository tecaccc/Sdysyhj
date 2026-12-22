# 批 G2 独立核验报告（#103 统一滚动容器 + #106 字体大小可配置，TASK-063）

## 1. 证据头

| 项 | 值（核验方亲证） |
|---|---|
| 核验对象 | 交付提交 `d69fca7`（分支 `ready-for-verify-r18`，标题「feat(ui): #103/#106——批 G2 全清末批(TASK-063)」）；基线 `d69fca7^`（= `1584f7a`） |
| 核验角色 | 独立核验 Agent（研发规范「测试 Agent·核验阶段」，fresh context） |
| 执行环境 | `/tmp/sdysyhj-verify-r18/repo`（`git clone --no-hardlinks /data/workspace/Sdysyhj` → `git checkout ready-for-verify-r18`）；`git status --porcelain` 空亲证（核验全程多次复查，终态仍空）；依赖 `npm ci --prefer-offline --no-audit --no-fund` 一次成功（esbuild 0.28.2 可执行亲证） |
| 主仓只读纪律 | 全程零写入 `/data/workspace/Sdysyhj`（变异全部在 /tmp 克隆内做，备份→改→跑→还原，逐轮 sha256 核证——见 §4） |
| 权威规格 | Issue #103/#106 正文经无 token 公共 GET（`api.github.com/repos/tecaccc/Sdysyhj/issues/103` / `.../106`，exit 0，正文全文亲读）；研发 TASK-063 裁决注记仅作只读参考对照，未采信其任何自述计数——全部命令亲跑、锚点亲读 |
| 平台写纪律 | 零平台写操作（仅公共只读 GET 两枚 Issue 正文）；唯一正式产物 = 本报告 |
| 预算 | 90 分钟内完成 |

## 2. 门禁亲复跑（宣称 vs 亲跑）

| 门禁 | 研发宣称 | 核验方亲跑 | 判 |
|---|---|---|---|
| `npx tsc --noEmit` | PASS exit 0 | **exit 0，零输出** | ✅ 一致 |
| `npm run build` | PASS | **exit 0**（esbuild 双 bundle，34ms/94ms） | ✅ 一致 |
| `npm run verify:unit` | 64 文件 / 884 全绿 | **Test Files 64 passed (64)；Tests 884 passed (884)** | ✅ 一致 |
| `npm run verify:integration` | 8 文件 / 48 全绿 | **Test Files 8 passed (8)；Tests 48 passed (48)** | ✅ 一致 |
| 裸跑 `npx vitest run` | —（口径见 vitest.config include 限定 test/） | **72 文件 / 932 全绿**（= 64+8 / 884+48，无收集面漂移） | ✅ 口径闭合 |
| `npm audit`（双口径） | 0 | **全量 found 0 vulnerabilities；`--omit=dev` found 0 vulnerabilities** | ✅ 一致 |
| 基线口径独立证伪 | 「批前基线 862 → +22」 | **基线 `d69fca7^` 工作树亲跑 unit：63 文件 / 862 全绿**；HEAD 64/884 —— 净增恰 +1 文件 +22 用例 | ✅ 一致 |
| 用例零删除宣称 | 「批次内零既有用例删除，重锚带归因」 | 全 test/ diff 中 8 处 `-it(` 逐条核对：**全部为同位标题重锚**（断言体更新带 #103/#106 归因，如「7 键齐备→9 键齐备」「8 项基线→10 项基线」「字面值锚→系数锚」），无一处用例删除 | ✅ 一致 |

## 3. 逐 Issue 独立取证

### 3.1 Issue #103（统一滚动容器）——全部锚点亲读

| 验收面 | 核验方亲读锚点 | 判 |
|---|---|---|
| #app-shell 唯一滚动 | `styles.css:2037-2047` 亲读：`overflow-y: auto` + `scrollbar-gutter: stable` + `height: 100vh` 保持 + 列布局保持；`body` 规则保持 `overflow:hidden`（防 body 级滚动，非第二滚动容器） | ✅ |
| #messages 内层滚动双退 | `styles.css:298-304` 亲读：规则体仅剩 `padding: var(--sd-gap)`——`flex:1` 与 `overflow-y:auto` 双双退役；其余 `overflow-y:auto` 实例逐处核读均为控件级（`#input` textarea 上限 8 行内滚 176px、`.thinking-text` 320px、`#errors` 30vh、`.cmd-menu`/`.model-menu` 弹层 max-height），布局级滚动容器唯一 | ✅ |
| 输入区入流末元素 | 模板 `chatPanel.ts:698-699` 亲读：`<footer id="input-area">` 为 #chat-main 流内末段（其后仅动态挂载的设置路由 section，聊天路由下为唯一流末）；`styles.css:784-789` 亲读：仅 border-top + padding + background，**零定位**（非壳内固定段） | ✅ |
| 两列恒等结构前提 | 模板亲读：`#messages-col` / `#input-col` 同 class `content-col`（960 居中列）；两 col 同处 `#app-shell > #chat-main` 唯一滚动流内（DOM 锚断言在 layout-chain-guard ② 亲读：`appShell.contains(messagesCol/inputCol)` 双锚） | ✅ |
| FR-CHAT-09 跟随锚点迁壳层 | `webview/main.ts:34-38` 亲读：`shellScrollEl = #app-shell`（原 `messagesScrollEl(#messages)` 引用退役为路由隐藏面 :2904 `messagesWrapEl.hidden = active`）；`distanceFromBottom/scrollMessagesToBottom` 全部以 shellScrollEl 度量执行；**MutationObserver 观察面亲读**：`renderObserver.observe(shellScrollEl, { childList, subtree, characterData })`——队列/草稿/shell 行入流同触跟随重估 | ✅ |
| 阈值语义零改动 | `webview/render/followState.ts` 亲读 `FOLLOW_THRESHOLD_PX = 40`；**`git diff d69fca7^..d69fca7 -- webview/render/` 零行 diff 亲证**（followState 状态机零触碰） | ✅ |
| #settings-screen 路由页同步退役（裁决面） | `styles.css:2480-2486` 亲读：`flex:1/min-height:0/overflow-y:auto` 三退，规则体仅 display/padding/background——「唯一滚动容器」口径收敛到路由页，无第二条布局滚动条 | ✅ |
| #105 min-height 守卫兼容保留（双锚并立） | `styles.css:2053-2066` 亲读：`#chat-main` `min-width:0 + min-height:0` 双轴守卫在位，注释含「Issue 103 兼容裁决：……保留 = 防中间形态回归」；layout-chain-guard 重锚判读（见 §5）：守卫静态锚 + DOM `min-height=0px` 锚并立于新形态锚之侧——**精确重锚非放宽**（新形态锚含 `not.toMatch` 退役锄，断言面严格增强） | ✅ |

### 3.2 Issue #106（字体大小可配置）——全部锚点亲读

| 验收面 | 核验方亲读锚点 | 判 |
|---|---|---|
| 五档系数 0.77/0.85/0.92/1.0/1.08 | `styles.css:23-29` 亲读：`--sd-font-xs: round(calc(var(--sd-font-size) * 0.77), 1px)`、sm 0.85、md 0.92、`--sd-font-lg: round(var(--sd-font-size), 1px)`（=1.0，body=基号）、xl 1.08；基号单源 `--sd-font-size: var(--vscode-font-size)` | ✅ |
| 13px 基号零漂移亲证 | 核验方独立计算：13×0.77=10.01→round 10；13×0.85=11.05→11；13×0.92=11.96→12；13→13；13×1.08=14.04→14 —— 与旧绝对值 10/11/12/13/14 **逐档零漂移**（null 继承态回归面成立） | ✅ |
| mono 基号 + 消费面三规则 | `styles.css:35` `--sd-font-mono-size: var(--sd-font-md)`（默认=界面 md 档）；消费亲读恰 3 处：`:402`（.md pre.code-block/.thinking-text/.toolcard-args/.toolcard-output 组块）、`:1901`（.toolcard-diff）、`:2436`（.shell-result-output）；UI 控件（.settings-stepper-btn/input）亲读保持 `--sd-font-md`（代码字号不劫持控件） | ✅ |
| contributes 两键 | package.json 亲读：`sdysyhj.fontSize`（type number，default null，minimum 12 / maximum 18）+ `sdysyhj.monospaceFontSize`（default null，10 / 16）——与 config.ts 常量及 stepper min/max 三面同源 | ✅ |
| config 载荷两可选字段 + **union 28 不变**（授权项 A） | `git diff d69fca7^..d69fca7 -- src/panel/messages.ts` 亲读：**恰 +7 行全在 config 成员内**（5 行注释 + `fontSize?: number \| null` + `monospaceFontSize?: number \| null`），diff 零删除行；HostToWebview union 成员亲数：基线 28 个 kind / 交付 28 个 kind（`sort -u` 计数）——**零新 union 成员、零既有字段改动**，pasteBadgeThreshold/pinnedModels 先例口径 | ✅ |
| 读取钳制 | `src/util/config.ts` 亲读：`readFontSize` 非数值/非有限 → null；`Math.min(max, Math.max(min, Math.round(raw)))`——FONT_SIZE 12~18 / MONO 10~16 字面量与 package.json 同源；DEFAULT_CONFIG 两字段 null | ✅ |
| 设置屏外观双 stepper + 上界铡止 | `webview/main.ts` SETTINGS_FIELDS 亲读：「外观」分组两行（界面字号 12~18 / 代码字号 10~16，placeholder「自动（跟随 VS Code）」）；`buildStepperControl` 亲读：`input.min/max` 属性 + `Math.min(field.maximum ?? Number.MAX_SAFE_INTEGER, …)` 上界铡止 + 极值零重复派发 | ✅ |
| 写后热推 + 外部直改监听 + webview 热更链 | 三点一线亲读：① `chatPanel.ts` SETTINGS_CONFIG_PUSH_KEYS +2（写后即热推重推）；② `extension.ts` diff 亲读：`onDidChangeConfiguration` 过滤 `sdysyhj.fontSize/monospaceFontSize` → `panel.pushWebviewConfig()`（双轨同源，其余键「重载生效」边界不动）；③ `pushWebviewConfig` 公有化携带两基号 → webview `config` 分支 `applyFontScaleConfig(msg.fontSize, msg.monospaceFontSize)`（main.ts:3196）→ 有值行内覆写 `--sd-font-size`/`--sd-font-mono-size`、null/缺省 removeProperty 回退 :root（旧宿主不发字段 = 继承态零动作） | ✅ |
| 键集 7→9（门禁重锚，#106 归因） | host-settings diff 亲读：KEY_ORDER 7→9 带「【Issue #106 重锚】」归因；ui-isolation diff 亲读：配置基线 8→10 带归因；webview-settings-screen diff 亲读：分组 4→5（「外观」插序锚）+ 键 7→9 带归因——三面重锚互锁 | ✅ |

### 3.3 协议纪律（禁改面）

| 面 | 核验方亲证 | 判 |
|---|---|---|
| `src/panel/messages.ts` | diff 恰 +7 行纯追加、config 成员内、零既有字段改动（§3.2 已列）——授权项 A 约束全数满足 | ✅ |
| render 消息域 | `git diff d69fca7^..d69fca7 --stat -- webview/render/` **零行**（followState/messages/format/commandMenu/markdown 全文零 diff） | ✅ |
| pi RPC 协议域 | diff 文件清单亲读：16 文件全部落在授权面（styles.css/main.ts/chatPanel/extension/config/package.json/messages.ts/test/docs 任务单），协议域零触碰 | ✅ |

## 4. 变异自证（核验方亲手做：研发四向复现 2 + 自创 2，全部红捕获）

方法：/tmp 备份 → 变异 → 定向跑 → 还原 → sha256 复核 → 复跑全绿。基线 sha256（styles.css `8b38eb87…`、chatPanel.ts `3910eacb…`；main.ts 全程未动）。

| 轮 | 变异 | 来源 | 定向跑 | 红捕获（核验方亲见） | 还原核证 |
|---|---|---|---|---|---|
| M1 | 回退统一滚动：#app-shell 回 `overflow:hidden` + #messages 复活 `flex:1/overflow-y:auto` | **复现研发 A** | layout-chain-guard | **3 红**（#app-shell 三件套锚 / #messages 退役锚 / DOM 滚动链锚；#105 守卫锚保持绿 = 兼容面独立，与研发留痕同构） | sha256 复原一致 → 6/6 绿 |
| M2 | #106 系数漂移：sm 0.85 → 0.86 | **复现研发 C** | visual-typography | **1 红**（系数字面量锚捕获——R-40 判据解耦实证） | sha256 复原一致 → 25/25 绿 |
| M3 | **自创**：#app-shell 退役 `scrollbar-gutter: stable`（两列恒等/零宽度跳变面解链） | 核验方新造 | layout-chain-guard | **1 红**（gutter 锚独立咬合——研发四向未覆盖此面） | sha256 复原一致 → 6/6 绿 |
| M4 | **自创**：chatPanel SETTINGS_KEYS 9→7 抠去字号两键（接线回退） | 核验方新造 | host-settings | **3 红**（9 键齐备 / 同源快照 / 缺省继承态 config 载荷锚） | sha256 复原一致 → 23/23 绿 |

合计 **8 红**（≥2 复现 + ≥1 自创的纪律要求超额达成：复现 2 + 自创 2）；四轮还原后 `sha256sum -c` 全部与基线一致，`git status --porcelain` 终态空。

## 5. 对抗回归（定向复跑 + 重锚面判读）

**定向复跑 10 文件全绿**：`webview-font-scale / host-settings / ui-isolation / layout-chain-guard / webview-settings-controls / webview-settings-screen / config / visual-typography / session-header-dropdown / header-status-display` → **Test Files 10 passed (10)，Tests 176 passed (176)**。

**重锚面 diff 逐文件亲读，判「精确重锚非放宽」**：

- layout-chain-guard：旧「裁切面三件套 overflow:hidden」锚翻转为「唯一滚动容器 overflow-y:auto + gutter + not.toMatch overflow:hidden」；旧「#messages flex:1/overflow-y:auto 在位」锚翻转为「双退 not.toMatch 退役锄」；#105 守卫锚原样保留并加兼容归因；新增 #input-area/#settings-screen 退役锚 + DOM 声明锚扩展（含 300 段长历史本体）——**断言面严格增强**。
- visual-typography：绝对值锚（10/11/12/13/14）退役为系数锚（0.77/0.85/0.92/1.0/1.08）——**Issue #106 验收标准 3 明令的重锚**（非放宽）；md 消费计数 21→18 带归因（3 处代码文本面改道 mono 基号，逐规则反向锚验证）；新增全阶联动链 / mono 定义+消费 3 处 / UI 控件保持 / 零裸色兼容锚（103/106 井号纪律锚）。
- host-settings：KEY_ORDER 7→9 带归因；新增 5 例覆盖缺省 null 双向锚 / 合法透传 / 越界钳制字面量（12/18、10/16）/ update_setting 双回推 / contributes 声明锚。
- ui-isolation：基线 8→10 恰增两合法键带归因（同款先例口径）。
- webview-settings-screen：分组 4→5 + 键 7→9 带归因（「外观」插序锚定）。
- webview-font-scale：新文件 4 例（有值覆写 / null 回退 / 旧宿主兼容 / 真实宿主 null 容错）——config 热更链行为面。
- config / webview-settings-controls：纯新增例（2 + 5），零既有断言删除。

**用例计数亲核**：config 5→7、host-settings 18→23、visual-typography 21→25、controls 23→28、layout-chain-guard 4→6、webview-font-scale 0→4，合计 +22 —— 与基线工作树亲跑 862 → HEAD 亲跑 884 恰吻合；全 test/ diff 8 处 `-it(` 逐条判读均为同位重锚非删除。

## 6. P-08（依赖跳变 + 漏洞）

| 项 | 核验方亲跑 | 判 |
|---|---|---|
| `npm view @earendil-works/pi-coding-agent version` | registry 现值 **1.11.0**；在册 lock `package-lock.json` 亲读 **1.8.0** —— 与简报口径（lock 1.8.0 / registry 1.11.0）一致，**无新跳变** | ✅ |
| audit | 全量 0 / `--omit=dev` 0（§2 双口径） | ✅ |

## 7. NFR 留痕（MANUAL——真机批）

jsdom 不可见面，按 #D-10/NFR 代理口径列 MANUAL（自动兜底锚已在位：layout-chain-guard 静态+DOM 声明锚 / webview-font-scale 行内覆写锚）：

1. **滚动条贯穿全高的真机像素呈现**（拉到底 = 输入框完整可见）；
2. **字号改 13→15 的真机视觉对照截图**（全 UI 等比缩放观感，含设置屏对照）；
3. **热更瞬时观感**（stepper 写入 / VS Code settings 直改 → 面板零重载即变）。

## 8. 纪律自证 + 总结论

**纪律自证**：① 主仓 `/data/workspace/Sdysyhj` 全程零写入（克隆+worktree 均 /tmp）；② 变异全部 /tmp 备份→改→跑→还原、逐轮 sha256 核证（四轮复原一致，终态 `sha256sum -c` 三文件全「成功」、`git status --porcelain` 空、HEAD 仍 `d69fca7`）；③ 零平台写操作（仅两枚无 token 公共只读 GET）；④ 研发自述（TASK-063/commit 报文/简报计数）一律当宣称，全部以亲跑/亲读复核——门禁计数（884/48/862 基线/72/932 裸跑）、锚点、diff 面全部亲证且与宣称一致；⑤ 唯一正式产物 = 本报告。

**总结论：PASS**（附 MANUAL 遗留 3 项真机批，见 §7；无阻断项）。

关键计数：门禁 typecheck 0 / build 0 / **unit 64 文件 884 绿**（基线 63/862 亲证，净 +22 零删除）/ **integration 8 文件 48 绿** / 裸跑 72/932 / audit 双口径 0；#103 锚点 8 面 + #106 锚点 9 面 + 协议纪律 3 面全部亲读通过；union 28→28 亲数；messages.ts diff 恰 +7 行纯追加；变异 4 轮 8 红全捕获（复现 2 + 自创 2）；对抗回归 10 文件 176 绿；P-08 lock 1.8.0 / registry 1.11.0 无新跳变。
