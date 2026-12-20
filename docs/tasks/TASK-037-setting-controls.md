# TASK-037 ｜ #60 设置屏行控件形态升级

> 来源：Issue #60（人类指令直建「设置体系调研同源拆分②」，自主裁决授权；正文声明前置依赖 #59——已落地 72f08a0（TASK-036：设置屏路由 + settings 读写协议恰四条 + 作用域路由三规则 + open_settings 语义升级））。
> 规格载体：Issue #60 正文（四控件矩阵 = enum 分段选择 / 数字 stepper / 路径浏览按钮 / thinkingDefault 实拉 combobox）为权威面；库内同源载体 = docs/tasks/TASK-033-settings-issues.md §3 #60 行 + TASK-002 分诊台账 108 行（#59 TASK-036 F-7 同款如实注记——平台禁操作纪律下原文未独立对读）。TASK-036 已为 #60 预留接口位（SETTINGS_FIELDS 类型面 options/minimum 字段 + 文案注记「#60 排队域」）——本批即该面的兑现。
> 执行：worker（90 分钟窗）；门禁与任务单收尾本批。

## 交付记录（Issue #60 节四控件对应）

### 1. enum 分段选择（sdysyhj.sendMode / piRuntime + 粘贴阈值关闭态）

- **形态**：`select` 原生下拉 → **分段按钮组**（`.settings-segmented` 容器 + `.settings-segment` 段钮）。枚举类两键全覆盖：piRuntime 三段（auto/path/bundled，短标签 = 值名）、sendMode 两段（短标签「插话/排队」，完整文案入 title）。粘贴阈值关闭态（pasteBadgeThreshold = 0）非枚举键——经 stepper 下界 0 直达（见交付 2），枚举类键集 = piRuntime/sendMode 恰两键零扩面。
- **选中态 accent**：`aria-checked="true"` 段钮 `--sd-selection-bg/fg`（与作用域选择器同一选中色系）；语义 = `role=radiogroup/radio`（单选组，键盘可达）；段钮相连直角 + 首尾圆角。
- **交互**：点击即发 `update_setting`（读写即时生效零确认面）；已选中段再点零重复写入（幂等）；快照回推（settings_state）选中段收敛 + 空值（重置后 value=undefined）全段不选中（非法存量值如实呈现零杜撰）。

### 2. 数字 stepper（outputTailLines / pasteBadgeThreshold）

- **形态**：`input[type=number]` 裸域 → **步进器**（`.settings-stepper` = 「−」「＋」方钮 + 居中数值域 `.settings-stepper-input`）；UA 微调钮隐藏（步进钮为唯一调节面）；数值域手改仍走 #59 归一面。
- **下界铡止**：`minimum` 与 package.json contributes 同源（outputTailLines 10 / pasteBadgeThreshold 0）——「−」到下界为止，下界处再点值不变零派发（防重复写入噪声）；**粘贴阈值关闭态（0）经 stepper 下界直达**（Issue 节「粘贴阈值关闭态等枚举类」的兑现落点——0 不在枚举集内，经 stepper 数值面直达即 spec 原文「等」字域的形态归属）。
- **载荷**：步进/手改均数值面（非字符串）；空串零派发（#59 防误清继承）。

### 3. 路径浏览按钮（piPath）

- **形态**：裸 text input → **文本框 + 「浏览…」按钮**（`.settings-path-wrap` + `.settings-browse-btn` 内联相连）；手输入口保留（浏览不取代手输，双入口并存）。
- **宿主通道（恰一条新协议成员 + 一条回推）**：`browse_setting_path { key }`（webview→宿主）→ 宿主 `vscode.window.showOpenDialog`（单文件选择形态：canSelectMany:false / canSelectFiles:true / canSelectFolders:false，选择后回推）→ `settings_path_picked { key, path }`（宿主→webview）。**复用裁决**：不复用既有 open_external/file_ref 通道（两者语义分别 = 外链打开与工作区内文件引用预填，载荷/落点/确认面均不同构）；浏览通道 = 零新增命令、零 hostActions 扩面（chatPanel case 内联，hostActions 零触碰）。
- **提交面**：选中路径 → webview 文本框回填 + 走**既有** `update_setting` 通道提交（作用域选择器（缺省工作区档/显式全局档）与回读闭环（「保存中→已保存」）零新增语义——与手输完全同路）；取消（path=null）→ 零写入 + 状态行「已取消浏览」注记；非 piPath 键零动作零回推。

### 4. thinkingDefault 实拉 combobox

- **形态**：裸 text input → **combobox**（text input + `datalist#thinking-levels-list` 建议面；`list` 属性接线——UA 原生建议下拉，自由输入保留——thinkingDefault 本为自由字符串透传 pi，建议面非强制）。
- **实拉通道（恰一条新协议成员 + 一条回推）**：`request_thinking_levels`（webview→宿主）→ 宿主 `bridge.listThinkingLevels()`（与状态栏/命令面板 thinking 选择器**同一 RPC get_available_thinking_levels 数据面**——零新建拉取路径）→ `thinking_levels { levels }`（宿主→webview）。触发 = 设置屏进入 + 「↻ 刷新」（request_models 每开必拉同口径）；datalist 常驻（路由不在位也重建，重进零额外请求即最新）。
- **降级面**：pi 未就绪/桥未启动 → 空列表回发（guard error 卡承接）→ 建议面缺席，自由输入不阻塞（combobox 退化为 #59 纯文本形态）。

## 协议面（Issue #60 恰四条新成员；#59 四成员计数不变——叠加不替换）

| # | 成员 | 方向 | 职责 |
|---|---|---|---|
| ① | `thinking_levels { levels: string[] }` | 宿主→webview | combobox 建议面回推（实拉级别集；空 = 缺席降级） |
| ② | `settings_path_picked { key; path: string \| null }` | 宿主→webview | 浏览结果回推（取消 = path:null 零写入） |
| ③ | `request_thinking_levels` | webview→宿主 | 实拉请求（设置屏进入/刷新；request_models 同口径） |
| ④ | `browse_setting_path { key }` | webview→宿主 | 浏览入口（vscode showOpenDialog 通道；仅 piPath 键在位） |

共享类型零新增（SettingsValue/SettingsItemState 均复用）；webview SETTINGS_FIELDS 类型面扩展 `control?: "segmented" | "stepper" | "path" | "combobox"`（静态表单源，未升级行 = #59 原生形态保留，pinnedModels textarea 明确不动）。

## 5. 新增单测（含 P-10 变异）

- `test/unit/webview-settings-controls.test.ts`（23 用例，新文件）：① 分段组（选项集/选中态/点击即发/幂等/空值快照/radiogroup 语义）② stepper（±1 载荷/双键下界铡止/粘贴阈值 0 关闭态/手改归一面）③ 路径浏览（browse 消息/选中回填提交/作用域正交/取消注记/非 piPath 键零动作/手输并存）④ combobox（进入请求/datalist 重建/空列表降级/自由值提交）⑤ CSS token 契约（#60 区段零裸色零 --vscode- 直引）⑥ 协议/结构源码锚（四成员恰各一条 + bridge/render 域零污染 + chatPanel 模板零改动）。
- `test/unit/host-settings-controls.test.ts`（10 用例，新文件）：实拉通道（回推/桥未就绪降级空列表 + error 卡/数据面源码锚）+ 浏览通道（showOpenDialog 单文件形态/选中回推/取消 null/非 piPath 键零动作/浏览与作用域路由正交/浏览不直接写配置仓）+ #59 结构兼容锚（SETTINGS_KEYS 七键 + CONFIG_PUSH 四键 + resolveSettingsScope/pushSettingsState 在位）。
- `test/unit/webview-settings-screen.test.ts`（4 处更新——**断言升级非弱化**：旧 #59 形态断言（enum select/number 裸域/piPath 裸框）升级为 #60 形态断言（分段组/步进器/路径行/combobox），路由用例补 request_thinking_levels 载荷判据；分组/徽标/错误镜像/规则③ 面用例零改动）。
- **vscode-stub 扩展**：`window.showOpenDialog` 新增（默认 = 取消 undefined = 旧测试面行为兼容）+ `__setTestOpenDialogResult`/`__openDialogCalls` 测试缝（#59 `__setTestConfiguration` 同款模式）。
- **P-10 六变异**（/tmp 克隆注入 → 红 → 还原绿 → 目录清除，零仓库污染）：
  - 变异 1「去下界铡止」= stepper `Math.max` 去除 → 下界用例红 1；
  - 变异 2「去分段写入」= 段钮点击零派发 → 分段写入/幂等面红 1；
  - 变异 3「去路径回填提交」= settings_path_picked 零回填 → 浏览回填/作用域正交面红 2；
  - 变异 4「去建议面重建」= applyThinkingLevels 短路 → datalist 用例红 1；
  - 变异 5「去宿主浏览回发」= browse 零 settings_path_picked 回推 → 选中/取消用例红 2；
  - 变异 6「去实拉级别透传」= 恒发空列表 → 实拉三用例红 3。

## 门禁（裸跑全量）

- typecheck `tsc --noEmit` = 0；
- 单测 **498**（465 + 新增 33 = 23 webview + 10 host；4 处为既有用例断言升级非净增）/ 集成 48；
- **裸跑全量 `vitest run` = 546**（48 文件全绿：498 + 48；基线 513 + 33 新增零回归）；
- `npm audit --omit=dev` = found 0；
- `npm run build` = esbuild 双入口零错误（media/ 构建产物 gitignore 在位）。

## #59 结构兼容（分组/作用域/读写闭环不动）

- 4 分组 7 键清单不动（SETTINGS_FIELDS 单源扩展 control 字段，键/分组/描述零改写——仅 thinkingDefault/pasteBadgeThreshold 描述补 combobox/stepper 语义句）；
- 作用域路由三规则不动（resolveSettingsScope/规则③ webview 锁定面/作用域选择器 UI 零触碰；浏览与 combobox 面与作用域正交——写入一律走既有 update_setting）；
- 读写闭环不动（change 即发 + 宿主 pushSettingsState 回读 + 「已保存」反馈链零改；控件容器化后焦点防覆写判据 = 焦点输入域在该行控件内，语义面等价迁移）；
- open_settings/⚙ 路由语义不动（进入时请求快照 + 新增 request_thinking_levels 一并请求；Esc/返回/再点三路返回零改动）；
- `#59 四成员计数`单测锚在位（叠加不替换）。

## 断点

- **分段钮键盘导航**：role=radiogroup/radio 语义在位，但 Tab 焦点序 = 段钮逐个（未实现方向键组内导航）——jsdom 面断言语义位；浏览器实机观感/键盘手感属 #D-10 口径人工核验域（建议入口：分段钮选中态 accent 观感 + stepper −/＋ 命中区 + 浏览钮相连圆角）。
- **datalist UA 建议面**：jsdom 不渲染 UA 原生建议下拉（option 集合面已断言；下拉观感/过滤行为属浏览器域）——与「分段钮/步进钮」同为实机核验项。
- **combobox 时效注记**：thinking 级别实拉 = 当前会话模型的可用级别（pi 侧 get_available_thinking_levels）；thinkingDefault 为启动期取值键（写入即持久化，新会话生效——#59 生效边界注记继承，屏内尾注未改）。
- **browse 通道取消语义**：showOpenDialog 用户取消 = undefined → path:null 回推零写入；宿主 showOpenDialog 异常（guard 面）→ error 卡承接 + 零回推（webview 无挂起态——点击即消息，失败可再点）。
- **issue 原文对读缺口**：平台禁操作纪律（TASK-035 F-7 / TASK-036 同款），规格以库内同源载体为权威面（TASK-033-settings-issues §3 #60 行 + #59 预留接口位【撞号消歧见 033 头部注记，Issue #65/R-55】）；如有字面出入以平台原文为准回改。

## 建议后续

- #61（order 排序 + 生效模式中文标注）接续：package.json 声明层零代码，与 #60 控件面零耦合可独立先行；
- 实机核验窗（#D-10 口径）：四控件浏览器观感/键盘手感一轮（分段 accent/stepper 命中区/浏览钮相连圆角/datalist 下拉）。
