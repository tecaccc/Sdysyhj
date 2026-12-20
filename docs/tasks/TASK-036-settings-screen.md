# TASK-036 ｜ #59 聊天面板内置设置屏

> 来源：Issue #59（人类指令直建「设置体系调研同源拆分①」，自主裁决授权；#60/#61 排队同 roadmap，#60 正文声明前置依赖 #59）。
> 规格载体：Issue #59 正文（聊天面板内置设置屏——webview 设置路由页 + settings 读写协议 + 配置作用域路由）；平台禁操作纪律下原文未独立对读，库内同源载体 = docs/tasks/TASK-033-settings-issues.md §3 #59 行 + TASK-002 分诊台账 107 行（TASK-035 F-7 同款如实注记）。
> 执行：worker（90 分钟窗）；门禁与任务单收尾本批。

## 交付记录（交付物 4 节对应）

### 1. webview 设置路由页

- **路由形态**：`#chat-main` 内手术创建 `#settings-screen`（`section[aria-label="设置"]`，`hidden` 初值）；路由 = 隐藏聊天三列（`#messages`/`#errors`/`#input-area`）+ 显示设置屏——**头部与侧栏保留导航**（不整页替换，聊天上下文可直达往返）。节点全部 webview 层创建（#58 批次 A/C 同口径，chatPanel HTML 模板零改动——断言锚定）。
- **⚙ 语义升级（双轨同源落点）**：`open_settings` 不再路由 `workbench.action.openSettings`（源码锚 `not.toContain("workbench.action.openSettings")`）；webview 侧 ⚙ 点击 = 本地路由切换（再点/Esc/「← 返回聊天」三路返回），进入时 post `open_settings` 请求权威快照。**双轨同源 = 存储层单一**：本屏读写与 VS Code 原生设置 UI 操作同一 `vscode.workspace` 配置面，原生 UI 保留；屏内「↻ 刷新」按钮 = `request_settings` 重取快照同步原生侧改动。
- **设置项分组呈现**：静态文案表 `SETTINGS_FIELDS` 单源（7 键 4 分组：运行时 piRuntime/piPath、会话与生成 thinkingDefault/sendMode、输入与输出 outputTailLines/pasteBadgeThreshold、模型选择器 pinnedModels）；**现有 sdysyhj.\* 全部配置项**（package.json contributes 7 键同源断言，零缺行）。控件 = 原生形态（enum select / number input[type=number][min] / textarea / text input；minimum 与 package.json 同源 10/0）；#60（enum 分段/stepper/路径浏览/thinkingDefault 实拉 combobox）排队不在本面。
- **行结构**：标签 + 来源徽标（工作区/全局/默认值 + 双侧原始值入 title）+ 描述 + 控件 + 重置钮。

### 2. settings 读写协议（恰四条新成员 + 共享类型）

| # | 成员 | 方向 | 职责 |
|---|---|---|---|
| ① | `settings_state { items: SettingsItemState[]; workspaceScopeAvailable: boolean }` | 宿主→webview | 权威快照回推（读取响应 + 写后回读闭环共源） |
| ② | `request_settings` | webview→宿主 | 读取通道（屏内刷新/双轨重同步入口） |
| ③ | `update_setting { key; value; scope }` | webview→宿主 | 写入通道（作用域路由规则②/③宿主解析） |
| ④ | `reset_setting { key; scope }` | webview→宿主 | 删档通道（`update(key, undefined)` 语义） |

共享类型：`SettingsScope`（"global" | "workspace"）、`SettingsValue`（string/number/string[]）、`SettingsItemState`（value/effectiveScope/globalValue/workspaceValue 四面）。`open_settings` 既有成员语义升级（doc 注释），零新成员。

**作用域路由三规则**（规则面均单测锚定）：

- **规则①（读取解析）**：生效值 = workspaceValue > globalValue > 默认；`value` 返回**原始存储值不归一**（与 VS Code 原生设置 UI 同源显示；消费归一面 readConfig 独立兑底——非法值写档不阻塞 UI）；`effectiveScope` 三档 + 双侧原始值随行。
- **规则②（写入路由）**：写入目标作用域显式（webview 屏级选择器，缺省工作区档，用户显式选档优先锁定）；宿主按 scope 映射 `ConfigurationTarget.Workspace/Global` 落点，零跨档污染（双档各自断言）。
- **规则③（无工作区降级）**：无工作区面板 workspace 目标降级 global 落点（写入不失败不静默丢弃）+ `workspaceScopeAvailable=false` 回发（webview 工作区档按钮禁用 + 注记「未打开工作区」+ 写入恒 global——双侧同面收敛）。

**读写即时生效**：change 即发（无保存按钮，VS Code 设置同源模型）；宿主写后恒 `pushSettingsState` 回读闭环（webview 行值收敛 + 「已保存」反馈）；`SETTINGS_CONFIG_PUSH_KEYS` 四键（outputTailLines/sendMode/pasteBadgeThreshold/pinnedModels = config 消息承载面）写后 `pushWebviewConfig` 重推，面板内行为即时生效——启动期取值类三键（piRuntime/piPath/thinkingDefault）仅持久化，尾注如实标注生效边界（原生 UI 同款）。写入失败（guard error 卡）在设置路由在位时镜像首行于屏内状态行（写入失败时 pending 撤销——后续快照零误报「已保存」）+ 聊天错误列照常入卡（退出设置后可见）。

## 3. 新增单测（P-10 变异）

- `test/unit/host-settings.test.ts`（18 用例）：读取通道/规则①②③/重置/即时生效 config 重推面/协议源码锚（恰四条 + bridge/render 域零污染 + 键清单与 package.json 同源）。链路 = 真实 ChatPanel.handleWebviewMessage × PiBridge × FakeRpcClient × vscode-stub 双档内存配置仓（`__setTestConfiguration`/`__getTestConfigurationValue` 注入断言缝）。
- `test/unit/webview-settings-screen.test.ts`（19 用例）：路由（⚙/Esc/返回钮/再点切换/刷新）+ 分组呈现（4 分组 7 键 + 类型面控件 + 徽标）+ 读写即时（载荷判据 + 回读收敛 + 作用域选择器 + number 空串零派发 + stringArray 拆分 + string trim）+ 规则③ webview 面 + 错误镜像 + CSS token 契约。
- **P-10 四变异**（/tmp 克隆注入 → 红 → 还原绿 → 目录清除，零仓库污染）：
  - 变异 1「去路由隐藏」= `applySettingsRoute` 不隐藏聊天三列 → 路由用例红 1；
  - 变异 2「去作用域降级」= `resolveSettingsScope` 原样透传 → 规则③宿主用例红 1；
  - 变异 3「去写后回读闭环」= 写后零回推 → 回读闭环/即时生效面红 7；
  - 变异 4「去写入通道」= change 零派发 → 读写即时生效组红 7。

## 4. 门禁

- typecheck `tsc --noEmit` = 0；
- 单测 465（428 + 新增 37）/ 集成 48 / **裸跑全量 513**（46 文件全绿；基线 476 + 37 新增零回归）；
- `npm audit --omit=dev` = found 0；
- 既有测试零弱化：零改断言（唯一测试面改动 = vscode-stub 扩展新成员，旧签名 getConfiguration() 无参调用兼容保留）。

## 断点

- **生效边界（如实标注，与原生 UI 同款非缺陷）**：piRuntime/piPath/thinkingDefault 启动期取值——写入即持久化，运行中面板行为不变，新会话/重新激活后生效；尾注与任务单双面标注。
- **设置屏与消息流并行**：设置路由在位时 pi 事件仍照常入账（保留面板消息面），返回即见——未做暂停/丢弃面（retainContextWhenHidden 在位，状态不丢）。
- **#58 F-1~F-7 非阻塞发现**：逐条核对均不涉设置屏面（F-1/F-2 shell 变身交互域、F-3 shell 跨会话 in-flight 窗口、F-4 已闭环、F-5 口径注记、F-6 治理 open、F-7 任务单留痕纪律——本任务单按完整面补齐实践）——本批无同面顺手修项，如实登记零改动。
- **issue 原文对读缺口**：平台禁操作纪律（TASK-035 F-7 同款），规格以库内同源载体为权威面（TASK-033-settings-issues §3 #59 行【撞号消歧见 033 头部注记，Issue #65/R-55】）；如有字面出入以平台原文为准回改。
- **vscode-stub 扩展**：get/inspect/update 三面新增（test/helpers/vscode-stub.ts），默认空仓 = 旧只读行为兼容（既有 36 文件零改动全绿亲证）；`__setTestConfiguration` 等 test 专用导出为桩内注入缝（非生产面）。

## 建议后续

- #60（行控件形态升级）接续：enum 分段/stepper/路径浏览/thinkingDefault 实拉 combobox——SETTINGS_FIELDS 类型面已留 options/minimum 字段位；
- #61（order 排序 + 生效模式中文标注）独立先行，package.json 声明层零代码。
