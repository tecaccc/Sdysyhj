# 核验报告 report-settings-roadmap ｜ #59/#60/#61 设置屏 roadmap 三连独立核验

> 产出：独立核验 Agent（fresh context，不采信研发自述，门禁/源码/变异全部亲跑亲证）
> 被测锚点：HEAD = **b7560646b8015438e72289b0faad02787b8cb600**（工作区 `git status --porcelain` 检前/检后均 = 0）
> commits 亲读：#59 **72f08a0**（设置屏路由+协议四成员+作用域）/ #60 **e00d3ce**（四控件形态）/ #61 **b756064**（order+生效尾注）；基线对照 8be7b3c（批前）
> 性质：发版 0.1.21 前置关卡（package.json 现值 0.1.20、CHANGELOG 无 0.1.21 条目——未发版态属实）
> 环境：Node v24.19.0 / vitest 5.1.0 / 4 核 Linux；核验窗约 50 分钟；变异探针全部落 /tmp clone（node_modules 符号链接复用），**已全部清理**（复检 `ls /tmp | grep -E 'sdysyhj-(mut|host-settings|webview-settings|settings-controls|host-settings-controls)' 零命中；另顺带清掉 #58 遗留 /tmp/sdysyhj-host-shell-c-* ×22 只空目录）；主仓零污染
> 权限遵约：仅写本报告；源码零改动（P-10 变异在 /tmp 独立副本注入，主仓零触碰）；零平台操作（Issue 原文未对读——平台禁操作纪律，规格以库内载体 TASK-033/036/037/038 为准）

---

## 结论（先给裁决）

**FAIL（有条件放行路径见 ⑧）**——#59/#60 功能面独立核验**通过**；**#61 生效尾注未过其自带验收标准**（TASK-033 §3 明文「核实义务（description 文案须与 bridge 读取点核实一致）写入验收」）：六项尾注中 **2 项与实现事实相抵**（piRuntime/piPath「新会话即用新运行时，无需重启插件」）、**1 项以偏概全**（outputTailLines「即时生效」仅对 ! shell 卡成立，pi 工具卡走激活期快照）、**1 项语义不完备**（thinkingDefault 变更传播边界未标注）；#61 自身的「grep 核实表」引用了**不读配置的读取点**（spawnClient）。#61 为纯声明层，修复 = 分钟级文案更正，不动 #59/#60 一行代码。

---

## ① 门禁亲复跑（义务 1；全部首跑即绿，零重试）

| 门禁 | 命令 | 结果 | 亲跑证据 |
|---|---|---|---|
| typecheck | `npm run typecheck`（tsc --noEmit） | **exit 0**（零输出） | 亲跑 |
| build | `npm run build`（esbuild 双入口） | **exit 0** | dist/extension.js + media/main.js 657.7kb / main.css 35.4kb |
| 单测 | `npx vitest run test/unit` | **40 文件 / 498 用例全绿** exit 0 | 与 #60 申报 498 逐值一致 |
| 集成 | `npx vitest run test/integration` | **8 文件 / 48 用例全绿** exit 0 | — |
| 裸跑 | `npx vitest run` | **48 文件 / 546 用例全绿** exit 0 | 498+48 恰合；基线 513 + 33 新增零回归（#59 37 起 → #60 +33，commit 口径互恰） |
| audit | `npm audit --omit=dev` | **found 0 vulnerabilities** exit 0 | — |

申报计数逐值复核：#59 门禁 513 / #60 门禁 546 —— 亲跑 546 与任务单一致；新文件用例数亲数 host-settings **18** / webview-settings-screen **19** / host-settings-controls **10** / webview-settings-controls **23**（与 TASK-036/037 申报一致）。pkg-structure + ui-isolation 单独复跑 17/17 绿（#61 门禁声明一致）。

## ② #59 核验（72f08a0；PASS 级）

- **⚙ 语义升级（双轨同源）**：`case "open_settings"` → `pushSettingsState()` 快照回推（chatPanel.ts:265-271 亲读）；**源码锚亲证**——chatPanel.ts 全文零 `workbench.action.openSettings`（唯一残留 = hostActions.ts:190 旧实现**死代码**，全仓 grep 零调用点，见 F-A）；webview ⚙ 点击 = 本地路由（main.ts:1127-1131），进入发 `open_settings` + `request_thinking_levels`，「↻ 刷新」发 `request_settings`（重取快照同步原生侧改动——双轨 = 同一 vscode.workspace 配置面，零新建存储，亲读确认）。
- **三路返回**：Esc（document keydown，main.ts:2039-2041）/「← 返回聊天」钮 / 再点 ⚙ 切换——三面用例亲跑绿。
- **协议恰四条新成员**：messages.ts 亲数 `settings_state`/`request_settings`/`update_setting`/`reset_setting` 各恰一条 `kind:` 定义；**既有成员零触碰亲证**——全批 messages.ts 唯一删除行 = 裸 `open_settings` 一行（被同语义注释版替换），open_settings 零新增 ✓。
- **作用域三规则**（源码 + 用例 + 变异三面）：
  - 规则①读取解析：readSettingsItem（chatPanel.ts:476-486）inspect 三层 workspace>global>defaultValue，**原值不归一**（消费归一面 readConfig 独立兜底，util/config.ts:29-50 亲读）——双档用例绿；
  - 规则②写入路由：scope → ConfigurationTarget 显式落点，双档零污染断言绿；
  - 规则③无工作区降级：resolveSettingsScope 降级 global + workspaceScopeAvailable=false + webview 工作区钮禁用/锁定/注记——**变异 B（去降级）亲复现红 1** ✓。
- **7 键 4 分组与 contributes 同源**：SETTINGS_KEYS（chatPanel.ts:31-40）与 package.json contributes 7 键逐键一致（host-settings 同源断言 + 亲读）；SETTINGS_FIELDS 4 分组（运行时/会话与生成/输入与输出/模型选择器）用例绿。
- **读写闭环**：写后恒回推 settings_state（**变异 C 去回读闭环 → 红 7** ✓）；change 即发（**变异 D 零派发 → 红 7** ✓ 与申报一致）；config 四键重推面（SETTINGS_CONFIG_PUSH_KEYS = outputTailLines/sendMode/pasteBadgeThreshold/pinnedModels）双回推用例绿；写入失败 pending 撤销 + 错误镜像屏内状态行用例绿。
- **写域纪律**：设置屏节点全部 webview 层手术创建（chatPanel 模板断言 ×4 亲证）；bridge/render 域零污染断言亲证。

## ③ #60 核验（e00d3ce；PASS 级）

- **enum 分段组**（piRuntime 三段/sendMode 两段「插话/排队」）：role=radiogroup/radio + aria-checked 选中态 accent；点击即发 update_setting；幂等（已选段零重复写入）；空值全不选中——用例绿 + **变异 H（段钮零派发）红 1** ✓。
- **数字 stepper**：−/＋ 步进数值载荷；下界与 package.json minimum 同源（outputTailLines 10 / pasteBadgeThreshold 0 亲读同值）；下界再点零派发；阈值 0 = 关闭态直达（value=0 载荷用例）——**变异 A（去 Math.max 铡止）红 1** ✓。
- **路径浏览**：browse_setting_path → 宿主 showOpenDialog 单文件形态（canSelectMany:false/Files:true/Folders:false 用例亲证）→ settings_path_picked 回填文本框 → **走既有 update_setting 提交**（作用域选择器正交用例：显式全局档 → scope=global）→ 取消 path=null 零写入 +「已取消浏览」注记 → 非 piPath 键零动作；手输双入口并存——**变异 E（宿主零回发）红 2** ✓（申报同值）。
- **thinkingDefault 实拉 combobox**：request_thinking_levels（进入+刷新必拉）→ bridge.listThinkingLevels（piBridge.ts:570-574，与状态栏/命令面板同一 RPC get_available_thinking_levels——零新建拉取路径）→ thinking_levels → datalist 重建；桥未就绪降级空列表 + error 卡承接（用例绿）；**变异 F（恒空列表）红 1**、**变异 J（datalist 短路）红 1** ✓（变异 6 申报「红 3」未复现——见 F-D，注记级）。
- **#59 读写闭环兼容**：四控件全部复用 postSettingUpdate/postSettingReset（归一面：number 数值/空串零派发、stringArray 拆分、string trim——继承用例绿）；SETTINGS_FIELDS 单源扩展 control 字段，键/分组零改写；`#59 四成员计数不变`锚 + SETTINGS_KEYS/CONFIG_PUSH/resolveSettingsScope/pushSettingsState 结构锚在位（host-settings-controls ③ 节亲证）。
- **CSS token 契约**：#59/#60 两区段零裸色零 --vscode- 直引断言亲证。

## ④ #61 核验（b756064；**FAIL 面 = 生效尾注**）

### 通过面
- **order ×6 亲数**：piRuntime=1 / piPath=2 / sendMode=3 / pasteBadgeThreshold=4 / thinkingDefault=5 / outputTailLines=6（package.json:125/131/169/151/137/144 逐值亲读）——与 TASK-038 落地表逐值一致 ✓。
- **JSON 合法**：`python3 json.load` exit 0 ✓；pkg-structure/ui-isolation 17/17 亲跑绿 ✓。
- **纯声明层零代码**：#61 diff 仅 package.json + 任务单（6 处描述尾注改写 + 6 行 order 新增，共 18 行全部在声明层，无任何代码行）✓。

### 未通过面：生效尾注 ×6 与实现读取点 grep 核对（义务 4 指定项；逐项亲证）

先立**配置读取点全量清点**（全仓 grep 亲证，义务面的事实基座）：
- 激活期一次性读取：extension.ts:38-41 getConfig → **53** resolvePiRuntime（piRuntime/piPath 唯一消费点）→ **75/76/77** 桥 options 快照（tailLines/sendMode/thinkingDefault）；
- 激活后活读点仅四处：chatPanel.ts:478（inspect，设置屏显示面）/ **414+434**（! shell 输出卡截断 getConfig().outputTailLines 活读）/ 499-501（pasteBadge/pinnedModels config 推送活读）；
- **全仓零 onDidChangeConfiguration 监听**（grep 0 命中亲证）——原生 UI 改动不会触发任何宿主重读；
- newSession = 既有子进程上 RPC（piBridge.ts:458-475，无 respawn）；spawnClient（:278）仅在 start/崩溃重启调用且**只复用 options.runtime 不读配置**。

逐项核对（尾注原文 → 实现事实 → 裁决）：

| # | 键 | 尾注原文（package.json 亲录） | 实现事实（grep 锚） | 裁决 |
|---|---|---|---|---|
| 1 | piRuntime | 「下次启动 pi 子进程时生效（**新会话即用新运行时，无需重启插件**）」 | resolvePiRuntime **仅激活期调用一次**（extension.ts:53 全仓唯一）；新会话 = 同进程 RPC 零 respawn（piBridge:458-475）；崩溃重启也复用旧 runtime（:342 spawnClient 只用 options.runtime）；零配置监听 | **✗ 事实相抵**：改设置后新会话**不会**用新运行时；需重载窗口/重新激活 |
| 2 | piPath | 同句「（新会话即用新路径，无需重启插件）」 | 同上（piPath 同在 :53 resolvePiRuntime 一次性解析） | **✗ 事实相抵**（同 1） |
| 3 | sendMode | 「即时生效（**每次发送时读取**）」 | 所引读取点 piBridge:387 = `this.options.sendMode` **激活期快照**；实际即时性来自另一机制：写后 config 推送（chatPanel:507 活读）→ webview select（main.ts:2175）→ 运行中发送显式 mode（main.ts:749） | △ **结论对、机制引错**（经由配置推送通道而非「每次发送时读取」） |
| 4 | pasteBadgeThreshold | 「即时生效（配置推送通道）」 | 写后 pushWebviewConfig 活读（chatPanel:499）→ config 消息 → webview 消费 | **✓ 一致** |
| 5 | thinkingDefault | 「新建会话时应用。」 | 应用点属实（piBridge:466-469 newSession 后 setThinkingLevel），但应用值 = **激活期快照**（extension.ts:77）；改设置后须重新激活才被捕获 | △ **语义不完备**：变更传播边界（需重激活）未标注 |
| 6 | outputTailLines | 「即时生效（**输出截断时读取**）」 | 活读仅 ! shell 卡（chatPanel:414/434）；**pi 工具输出卡**（该设置的主语）截断走 options.tailLines 激活期快照（piBridge:827/845/1213/1270 四处） | **✗ 以偏概全**：主消费面非即时 |

**六项核对结果：2 ✗ + 2 △ + 2 ✓ —— 未达「文案与 bridge 读取点核实一致」验收线。**

TASK-038 自身核实表的两处引用错误（亲证）：其一，「piRuntime/piPath → piBridge.ts:278 spawnClient（新会话重建时 spawn）」——spawnClient **既不读配置也不在新会话时执行**（仅 start/崩溃重启，且只复用 options.runtime）；其二，「outputTailLines → chatPanel.ts:414」只引了 shell 路径，漏掉 piBridge 四处工具卡读取点。即 #61 声称的「grep 核实」本身跑在了不完整的读取点地图上。

## ⑤ 协议演进累计亲数（义务 5 对抗项一）

- **8be7b3c → b756064 亲数**：union kind 字面 43 → **51**，恰 **8 条新成员**——#59 四条（settings_state/request_settings/update_setting/reset_setting）+ #60 四条（thinking_levels/settings_path_picked/request_thinking_levels/browse_setting_path）。
- **裁决任务设问「四 + 两条 browse/thinking = 六新成员?」**：按 union 成员口径**不成立**——六的说法漏计两条宿主→webview 回推（thinking_levels/settings_path_picked）；「两条」仅在**通道对**口径下成立（browse 对 = 1 请求+1 回执；thinking 对 = 1 请求+1 回执；4+2 对 = 8 成员）。研发侧 TASK-036/037 的「恰四条 + 恰四条」申报**准确**，无未申报新增（51 全量清点复核）。
- 共享类型 +3（SettingsScope/SettingsValue/SettingsItemState）；open_settings 既有成员语义升级零新增 ✓；既有成员零触碰（diff 唯一删除行 = 裸 open_settings 行，亲证）。

## ⑥ 对抗审查（义务 5 其余项）

- **#59 协议 × #60 browse/thinking 通道共存**：chatPanel switch 全分支共存亲读；路由用例判据 `["open_settings","request_thinking_levels"]` 恰序断言绿（进入即双拉）；浏览/实拉与作用域路由正交（写入一律走既有 update_setting——browse 选中回填后 scope=global/workspace 双向用例绿）；thinking_levels 路由不在位也重建 datalist（常驻不丢态）。
- **#60 控件 × #59 分组结构**：SETTINGS_FIELDS 单源扩展 control 字段（键/分组/描述零改写亲读），4 分组 7 键断言原样绿；pinnedModels 保留 #59 textarea 明确不动 ✓。
- **既有测试零弱化**：全批 test/ diff = 4 新文件 + vscode-stub 扩展（旧无参 `getConfiguration()` 调用兼容保留；默认空仓 = 旧 get 返 undefined 行为等价，40 文件全绿亲证）——**批前既有测试文件零改动**（git diff 8be7b3c..b756064 --stat -- test/ 亲证仅 5 文件）；webview-settings-screen ×4 处为同批自建文件的 #59→#60 形态断言升级（枚举三段/min 同源/幂等面替代旧 select 断言，强度不降）。
- **P-10 变异独立复现**（/tmp clone 注入 → 红 → 还原绿 → 清理，8 变异全红）：A 去下界铡止红 1 / B 去作用域降级红 1 / C 去写后回读红 7 / D 去写入通道红 7 / E 去宿主浏览回发红 2 / F 去实拉级别透传红 1 / G 去路由隐藏红 1 / H 去段钮写入红 1 / I 去回填提交红 2 / J 去 datalist 重建红 1——与 TASK-036/037 申报红点**除变异 6 外逐值一致**（变异 6 申报红 3，chatPanel 层与桥层两处注入均红 1，见 F-D）；还原后 41 用例复绿 + clone 副本 typecheck 干净 + **目录已删净**。
- **P-08 对端核对**：锁 `@earendil-works/pi-coding-agent` **1.8.0**（package.json + npm ls 一致）；registry latest **1.10.0**（npm view 亲跑）；漂移 2 minor 在册已知（CHANGELOG 0.1.17 注记）；1.10.0 依赖亲查 minimatch **11.0.9** / semver **7.8.5** → override 退休条件均未开（维持 minimatch 11.0.10 / semver 7.8.6 正确，audit 0 佐证）——本批无回归。

## ⑦ 发现与遗留

| # | 级别 | 内容 |
|---|---|---|
| **F-1** | **高（FAIL 主因）** | **piRuntime/piPath 生效尾注与实现相抵**（package.json:124/130）：「新会话即用新运行时/新路径，无需重启插件」为事实性错误——piRuntime/piPath 仅激活期解析一次（extension.ts:53 全仓唯一消费点；零 onDidChangeConfiguration；新会话零 respawn；崩溃重启复用旧 runtime）。用户按此说明改档后会误判生效状态。TASK-038 核实表引「spawnClient」为错误读取点（spawnClient 不读配置、不在新会话执行）。修复 = 分钟级声明层更正（或落配置变更监听/新会话重解析使其为真——二选一，见 ⑧）。 |
| **F-2** | 中 | **outputTailLines 尾注以偏概全**（package.json:143）：「即时生效（输出截断时读取）」仅对 ! shell 卡成立（chatPanel:414/434 活读）；该设置主语「工具输出卡片」截断走 piBridge options.tailLines **激活期快照**（piBridge:827/845/1213/1270）——经内置设置屏改值后，pi 工具卡截断行数不变，须重激活。TASK-038 漏引四处桥读取点。 |
| **F-3** | 中低 | **thinkingDefault 变更传播边界未标注**（package.json:136）：「新建会话时应用」对**激活期已捕获值**成立（piBridge:466-469 应用点属实），但改设置后新会话应用的仍是旧快照（extension.ts:77 激活期捕获），须重新激活才更新——与 #59 屏内尾注「新会话**或重新激活后**生效」同源含混（「新会话」半句对三键均不成立，见 F-B）。 |
| **F-4** | 低 | **sendMode 尾注机制引错、结论成立**（package.json:168）：「每次发送时读取」所指 piBridge:387 实为激活期快照（mode=auto 兜底）；实际即时性经由 config 推送通道（chatPanel:507 → webview select → 运行中显式 mode，main.ts:749/2175）。经内置屏改值确实即时生效 ✓，建议尾注改「（配置推送通道）」与 pasteBadge 同口径。 |
| **F-A** | 低（登记） | **hostActions.openSettings 死代码残留**（hostActions.ts:40/190-192）：旧系统设置跳转实现全仓零调用点保留；#59 源码锚只 grep chatPanel.ts 故未拦截。功能零影响，建议随 #61 修复批一并删除（删后源码锚可升级为全仓 grep）。 |
| **F-B** | 低（登记） | **#59 屏内尾注同源问题**（webview/main.ts 设置屏尾注）：「piRuntime / piPath / thinkingDefault 为启动期取值，**新会话**或重新激活后生效」——「新会话」半句对三键均不成立（变更传播一律需重激活；thinkingDefault 仅应用点在新会话）。与 F-1/F-3 同根，建议同批更正。 |
| **F-C** | 微（登记） | **原生 UI 改动不向活面板推送**（零配置监听的设计现状）：经 VS Code 原生设置改 sendMode/pasteBadge 等后，webview 消费面保持旧值直至重激活（「↻ 刷新」只重取 settings_state 不重推 config）。双轨同源 = 存储层单一声明仍成立（重开面板即同步），非本批声明面违约，登记供后续裁决（如需真双轨即时，补 onDidChangeConfiguration → pushWebviewConfig）。 |
| **F-D** | 微（口径注记） | 变异 6「恒发空列表 → 红 3」申报未复现：chatPanel 层与桥层两处注入均红 1（敏感度在，计数口径不符）；变异 6 以外的全部申报红点逐值复现一致。 |
| **F-E** | 微（登记） | **order「分组序」口径松散 + 第 7 键未入治理**：order 值 1-6 与任务单逐值一致，但序列实际交错分组（会话与生成居 3、5 位，输入与输出居 4、6 位），commit 主题「运行时→输入→输出分组序」仅松散成立；#58 B-⑨ 后置新增的 pinnedModels（建号后出现的第 7 键）无 order、无生效尾注——按 TASK-033 建号时「6 项」口径不算违约，按 Issue 题面「sdysyhj.* 配置项 order 排序治理」算覆盖不全，建议补 order=7 或显式声明缺省位。 |

## ⑧ 结论与放行路径

**FAIL**——#59（72f08a0）/ #60（e00d3ce）功能面独立核验通过（门禁全绿 + 协议恰数 + 三规则/四控件变异全红 + 写域纪律 + 既有测试零弱化）；**#61（b756064）未过自带验收**：六项生效尾注 2 ✗（piRuntime/piPath）+ 2 △（outputTailLines/thinkingDefault/sendMode 机制面）+ 2 ✓，与其余三面（order ×6 ✓ / JSON ✓ / 纯声明层 ✓）合并后，#61 的核心交付面「文案与 bridge 读取点核实一致」不成立。

发版 0.1.21 前置关卡：**暂不放行**。修复路径（建议，最小面）：

1. **声明层更正（分钟级，推荐）**：piRuntime/piPath 尾注改为「重新加载窗口（扩展重激活）后生效」或等效如实表述；outputTailLines 尾注区分「工具输出卡 = 重激活后生效；! shell 输出卡 = 即时」；thinkingDefault 补「重新激活后，新建会话时应用」；sendMode 机制句改「（配置推送通道）」。可顺带：删除 hostActions 死代码（F-A）、屏内尾注同步（F-B）、pinnedModels order=7（F-E）。
2. **或机制兑现（代码级，备选）**：若坚持「无需重启插件」语义，需落 onDidChangeConfiguration → 桥 options 更新/新会话重解析——改动面显著大于 #61 的「纯声明层零代码」定性，须另立任务单走门禁，不建议并入本批。
3. 更正后复验面：package.json 六项尾注 grep 重核 + 门禁五项 + pkg-structure/ui-isolation —— 预计 ≤10 分钟窗口。

> 探针清理留痕：/tmp/sdysyhj-mut（变异 clone，含符号链接 node_modules）已删除，复检零命中；四个 mkdtemp 测试目录由用例 afterAll 自清（复检零命中）；顺带清理 #58 遗留 /tmp/sdysyhj-host-shell-c-* 空目录 ×22。工作区 `git status --porcelain` 检后 = 0（本报告为唯一新增未跟踪文件，即本核验交付物）。
