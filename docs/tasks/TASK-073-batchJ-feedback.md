# TASK-073 ｜ 批 J：人类反馈批（#127 BUG + #128/#129 feature，fresh context）

> 来源：Issue #127（type:bug，人类报障——新建会话在途提示落消息流底视口上方不可见）+ Issue #128（type:feature，模型品牌化——@lobehub/icons 真实品牌图标）+ Issue #129（type:feature，工具聚合 v3——thinking 不再断段折入组卡）。Issue 正文为权威（无 token 公共 GET 复核全文：api.github.com/repos/tecaccc/Sdysyhj/issues/127|128|129，2026-12-26 亲读）。
> 执行：研发 Agent（fresh context）。写权域：webview/main.ts、webview/main/**、webview/render/messages.ts（#129 聚合判据域）、webview/styles/styles.css、package.json（#128 依赖授权面见 §1.2）、test/、本任务单。
> **编号防撞亲证（P-21）**：派发前 grep `TASK-073` 全仓零命中（`grep -rn "TASK-073" --include="*.md" --include="*.ts" --include="*.json"` exit 1）——docs/tasks/ 现存最大号 TASK-072-batch125-126-bugfix.md，顺延取号 TASK-073 无冲突。

## 1. 修向与改动位置（逐项：根因 → 修向 → 文件:行）

### 1.1 #127（BUG）新建会话在途占位条迁入输入区 sticky 层

- **根因（Issue 正文权威）**：`beginNewSessionFeedback()` 把占位条 `#new-session-pending` append 到 `#messages-col` 流末（视口滚至流上方时不可见）；toast 落 `#errors-col` 同盲区；followState 仅 running 期间自动滚底（FR-CHAT-09 ④：idle 不滚）→ 新建会话（idle 态）零滚动兜底——反馈窗口 10–12.5s（new_session RPC 含 pi 侧 teardown + runtime 重建）观感「点了没反应」。
- **修向（人类定向：迁入输入区 sticky 层、文本框正上方）**：
  1. **恒驻槽位 + hidden 属性切换**：占位条改 `#input-col` 首子（.input-shell 之上）恒驻元素，可见性走 `hidden` 属性切换（#82 全局 `[hidden] display:none !important` 守卫；非 margin 折叠——footer 为 sticky bottom 锚，显形增高向上生长、输入框零顶动）——**webview/main.ts:741-760**（元素构造 + insertBefore 首子；壳上族位先例同构：queue-row/draft-row/shell-output-row/att-chip-row）；
  2. **begin/end 收敛**：`beginNewSessionFeedback()` = 防重入守卫（`!hidden`）+ disabled + showToast（保留——toast 落点不动，Issue 边界明示；设置路由期间 `#input-area` 被路由 hidden，屏内可见性由 showToast 内既有 #63/R-53 守卫镜像设置屏状态行承载——验收 4）+ `hidden = false`；`endNewSessionFeedback()` = 复位按钮 + `hidden = true`（复位唯一收敛点——占位条迁出消息流后不再依赖 `clearMessages()` 清场；session_reset / history_loaded / error 三路既有调用零改动）——**webview/main.ts:762-790**；
  3. **a11y 补课**：`role="status"`（#99/U-08 三通道口径——原占位条遗漏面）；样式复用 `.toast` 族零新增 CSS；
  4. 陈旧注释随批改写（session_reset/error 两处复位注释原称「占位条已被 clearMessages 权威清场/撤占位」——**webview/main.ts:2704、2820**）。

### 1.2 #128（feature）模型品牌化：@lobehub/icons 真实品牌图标（图标面）

- **依赖引入授权面（任务单留痕）**：`@lobehub/icons-static-svg@1.107.0`（MIT，LobeHub lobe-icons——1001 枚 AI/LLM 品牌集）作 **devDependency** 精确版本——Issue #128 正文选型方案明示采纳（「包作 devDependency，构建脚本提取所需图标的 SVG path 生成 TS 注册表…产物提交入库」），属「Issue 正文已授权则按其执行」面（任务单纪律原文）；**非 direct 运行时依赖**——生成产物提交入库随 esbuild 打包，运行时零依赖零 CDN 零运行时拉取（webview CSP 外链断链面排除；离线纪律保持）。package.json + package-lock.json 变更 +8 行（npm install --save-dev --save-exact 实操）。
- **修向（图标面——协议零改动）**：
  1. **生成器**：**test/tooling/gen-provider-icons.mjs**（新增，npm run gen:provider-icons）——provider→slug 映射表（Issue 选型表 + pi-ai KnownProvider 全集核对亲证：`node_modules/@earendil-works/pi-ai/dist/types.d.ts:26`；未收录 = ant-ling/radius/typesafe/baseten/opencode ±go）+ mono 契约逐枚校验（viewBox 0 0 24 24 / fill=currentColor / 无 defs-gradient / path 1~4）fail-fast；
  2. **生成产物**：**webview/main/providerIcons.ts**（新增生成文件，37 providers / 25 去重 glyph；变体族 ±cn/individual/token-plan 收敛族图标；`fillOpacity` 保留多 path 分层如 azure 0.5/0.75——Issue 注册表形状 `{ d: string }` 的保真扩展，d 恒有）；
  3. **视图层**：**webview/main/providerIconView.ts**（新增手写模块，R-65 治理——main.ts 3000 行阈值线下迁出）：`providerIconNode()`（命中 → 24 视框 fill=currentColor 多 path 品牌 glyph 随主题 mono 适配；未命中 → 自绘芯片中性 glyph 兜底，16 视框 stroke 族——人类修法定向「自绘仅作未知品牌兜底」）+ `providerFromModelRef()`（ref 串 `${provider}/${id}` 前段提取——**协议零改动**，model_info 不携带 provider 字段的展示侧派生）；
  4. **底部模型钮**：icon 槽位 webview 层手术注入（chatPanel 模板写域外——A-③ 计量表替换先例同族）+ refreshHeader 联动刷新——**webview/main.ts:105-114**（槽位构造）、**:960-963**（refreshHeader 接线）；
  5. **模型菜单行**：buildItem 行首图标（.model-item-main 首子——行 flex-basis 100% 语境下行外首子会被挤入独立 wrap 行；数据同源 `ModelSummary.provider` 零协议改动）——**webview/main.ts:2599-2606**；
  6. **CSS**：`.model-selector-icon` / `.model-item-icon` 两规则（inline-flex 居中 + flex-shrink:0 + 行 baseline 语境 align-self:center；零色值 token 纪律保持）——**webview/styles/styles.css:1140-1148、1330-1339**。
- **范围边界（批 J 写权域明示）**：Issue #128 方案 1「协议扩容」（model_info 增 name?/provider? 字段——piBridge emitModelInfo 透传）与方案 4（VS Code 状态栏 name 优先）在 **src/ 协议域/宿主域 = 本批禁改面**（任务纪律「禁改协议域」），底部钮 **name 优先展示**（验收 1 前半）未随本批落地——当前展示 ref 全串（providerFromModelRef 仅派生图标），留协议批移交（§5 移交 1）。

### 1.3 #129（feature）工具聚合 v3：thinking 不再断段——折入组卡 + 「思考 × N」chip

- **根因（Issue 正文权威）**：#110 聚合 v2 判据显式含 thinking 断段（「不聚 thinking 块两侧」边界豁留，TASK-065 裁决注记 1 预留立项位）——但 agent 循环典型形态 = think → tool → think → tool，思考流打碎工具组卡（tool1 散卡 + thinking 卡 + tool2,3 聚卡 + …）视觉噪音大；人类本批显式推翻：「工具调用之间如果穿插了模型思考，我认为也可以合并」。
- **修向（聚合 v3）**：
  1. **判据升级**：段 = 连续 `{可聚 toolcall, thinking}` 块的**极大序列**（text/错误/中止/手动展开照旧断段）；toolcall 成员 ≥ TOOL_GROUP_MIN_RUN（阈值 2 保持——**thinking 不计数**）→ 整段聚一张组卡（段内 thinking 一并折入含首尾）；toolcall 成员 < 2 → 整段原样平铺——**webview/render/messages.ts:1003-1031**（finalize 聚合 pass）；
  2. **组头「思考 × N」chip**：与 #110 分布 chips 同构（.toolcard-group-chip 同类零新 CSS；N = 段内 thinking 块数，N = 0 零渲染）——**webview/render/messages.ts:1096-1099**；
  3. **保持面**：组头末成员摘要恒取**末 toolcall 成员**（thinking 非工具运行不充当摘要源——「最后跑到哪」语义）；总耗时求和仅计 toolcall 成员（thinking 无计时面）；图标集合来自工具成员；展开组体按**原始块序**平铺 tool 卡 + thinking（thinking 既有折叠 details 形态保持，FR-CHAT-03 面零改动）——**webview/render/messages.ts:1064-1070、1113-1115**；
  4. **零触碰面**：流式热路径零分组红线（聚合仅 finalize）、#D-04 迟到 toolcall_status 按 toolCallId 路由（blocks 表注册不因折入丢失）——均有断言回归。

## 2. 测试面（新增/改写/重锚）

| 面 | 文件 | 内容 | 计数 |
|---|---|---|---|
| #127 专项 | `test/unit/new-session-pending-slot.test.ts`（新增） | ① 槽位锚（#input-col 首子 + hidden 初值 + role=status + .toast 族 + 壳上序）② 点击显形（同步 + 钮禁用 + 流内 append 退役——零滚动依赖）③ 成败两路复位（session_reset / error → hidden 置位 + 不空屏）④ 设置路由镜像（.settings-status 文案 + 退出路由不残留） | 5 例 |
| #127 重锚 | `test/unit/error-dual-channel.test.ts`、`test/integration/ui-golden-dom.test.ts` | `getElementById → null` 断言改 `hidden` 态断言（恒驻槽位语义——Issue「受影响锚面随批重锚」授权） | 1 例改写 + 3 断言重锚 |
| #128 专项 | `test/unit/provider-brand-icons.test.ts`（新增） | ① 注册表映射（抽样 anthropic/openai/deepseek/qwen 族 + 变体族收敛 + 未收录零注册 + mono 契约 1~4 path）② 底部钮 icon 段（名称段之前 + 24 视框 fill currentColor + d 序列与注册表一致 + aria-hidden + 兜底/空 model/无分隔符三回退路径）③ 品牌保真（异 provider 异 glyph / 同族同 glyph）④ 菜单行行首图标（.model-item-main 首子 + 命中/兜底双路径 + name/desc 零回退） | 10 例 |
| #128 门禁 | `test/unit/ui-versions.test.ts`、`test/unit/pkg-structure.test.ts` | PINNED_DEV_DEPENDENCIES 基线锁定 + 无用依赖豁免登记（文件面读取非 import 消费形态——两 gate 同步对账） | 锚值/清单更新 |
| #129 专项 | `test/unit/toolcards-aggregation-v3.test.ts`（新增） | ① 跨 thinking 聚卡（单卡/展开原始块序/首尾折入/多 thinking × 3）② 保持面（阈值 2 字面量锚——thinking + tool1 零聚合 + text/错误/中止/展开断段）③ 思考 chip（N=0 零渲染 + 末 toolcall 摘要 + 耗时/图标面）④ #D-04 路由 + 流式零分组红线 | 14 例 |
| #129 重锚 | `test/unit/toolcards-aggregation-v2.test.ts`、`test/unit/messages-toolcards.test.ts` | v2 ③「thinking 断段」断言**反转**（Issue 验收 5 授权：跨 thinking 聚卡 + `.message-body > .blk-thinking` 改组内路径）；两文件头判据注释随批更新 | 1 例反转 + 注释重锚 |
| R-65/#94 重锚 | `test/unit/webview-split-guard.test.ts`、`test/unit/webview-batchA-behavior.test.ts` | 三文件行数守恒 pin 刷新（2967→2992 / 3872→3897，批 J 归因注记——providerIconView/providerIcons 为新模块非三文件域搬运不入算式）；#input-col 子女序增 new-session-pending 首子 | 锚值刷新 |

新增合计 **29 例**（#127 ×5 + #128 ×10 + #129 ×14），改写/重锚 6 处。

## 3. P-10 变异自证（/tmp 备份→变异→定向跑→还原，逐轮 sha256 核证；≥1/项达成）

| 轮 | 变异 | 定向跑结果 | 还原核证 |
|---|---|---|---|
| #127 | `beginNewSessionFeedback` 显形失效（`hidden = false` → `true`） | new-session-pending-slot **3 红**/5 + error-dual-channel **1 红**/8（②③④ 显形/复位断言齐红） | sha256 复原一致（9dcab330…）→ 13/13 复绿 |
| #128 | `providerIconNode` 品牌查表删除（恒走兜底） | provider-brand-icons **3 红**/10（② 品牌命中 + ③ 异 provider 异 glyph + ④ 菜单行品牌 glyph） | sha256 复原一致（9c82e532…）→ 10/10 复绿 |
| #129 | thinking 断段回潮（v2 判据复活——flushRun + 直出） | toolcards-aggregation-v3 **9 红**/14 + toolcards-aggregation-v2 **1 红**/19（① 全组 + ③ 阈值/展开 + v2 重锚反转面） | sha256 复原一致（4e5a3bd4…）→ 33/33 复绿 |

变异红合计 **17**（#127 4 + #128 3 + #129 10）；/tmp 备份用后即清（rm 亲证）。

## 4. 门禁全绿（亲跑）

- `npm run typecheck` → exit 0；
- `npm run build` → exit 0（esbuild；media 产物 gitignore 不入树——providerIcons.ts 随 webview bundle 打包亲证）；
- `npm run verify:unit` → **74 文件 1016 用例全绿**（含新增 29 例：new-session-pending-slot 5 + provider-brand-icons 10 + toolcards-aggregation-v3 14；重锚面 error-dual-channel / ui-golden-dom(via integration) / toolcards-aggregation-v2 / webview-batchA-behavior / webview-split-guard / ui-versions / pkg-structure）；
- `npm run verify:integration` → **8 文件 48 用例全绿**（ui-golden-dom #46 成败两路 + #127 重锚断言含）。

## 5. 遗留与移交（非本批写权面）

1. **#128 name 优先展示（Issue 验收 1 前半）**：需 model_info 协议扩容（`name?`/`provider?` 字段——piBridge.ts:860 ref 拼接丢弃 name / :875-880 emitModelInfo 透传 + src/panel/messages.ts:148 协议类型 + extension.ts:123 状态栏同步面）——**批 J 纪律「禁改协议域」明示排除**，本批仅图标面（ref 串展示侧派生 provider）。协议批立项移交总调度裁决（含菜单行 label 的 name 优先展示同源）。
2. **#127 真机观感验收**（Issue 验收 2「视口在底部点击新建 → 零滚动动作零布局跳变」——sticky bottom 锚下增高向上生长输入框零顶动）：jsdom 无布局引擎不可见面（#D-10 口径），槽位静态机制锚已锁（首子 + hidden 切换 + 流内 append 退役断言）；变异 1 双文件红防回退。
3. **#128 -color 品牌原色变体 / 模型级（per-model id）图标粒度**：Issue 边界明示不做（mono 交付；provider 级粒度）——如需另立项。
4. **TODO-List 通道 A 闭环 + Issue 回写（agent:done）**：总调度域（发版闭环时点同步）。

## 6. 自检声明

- 写权限范围亲证：`git status --short` = webview/main.ts、webview/main/providerIconView.ts（新）、webview/main/providerIcons.ts（新生成）、webview/render/messages.ts、webview/styles/styles.css、package.json、package-lock.json、test/tooling/gen-provider-icons.mjs（新）、test/unit/new-session-pending-slot.test.ts（新）、test/unit/provider-brand-icons.test.ts（新）、test/unit/toolcards-aggregation-v3.test.ts（新）、test/unit/{error-dual-channel,toolcards-aggregation-v2,messages-toolcards,ui-versions,pkg-structure,webview-batchA-behavior,webview-split-guard}.test.ts、test/integration/ui-golden-dom.test.ts、本任务单——全部在批 J 授权域内；**src/（协议/桥接/宿主域）零触碰、hostActions 零触碰、docs/requirements.md / test-cases / verification / DevelopmentGuidelines 零触碰**；
- 协议域核验：`git diff --stat -- src/` 零输出亲证；
- 无 git 写操作（无 commit/tag/branch/stash——总调度统一提交；npm install 的 package.json/lockfile 落盘为工程文件写权面）；
- 无平台写操作（GitHub Issue 仅无 token 公共 GET 复核正文——只读）；
- 依赖安全域：@lobehub/icons-static-svg devDependency 引入依据 = Issue #128 正文选型方案明示采纳（§1.2 留痕）——「新增 direct 依赖须报总调度裁决」面按「Issue 正文已授权则按其执行」处置；运行时 bundle 零该依赖（生成产物入库）；
- P-11 并行写防护：npm install 前后 `git status --short` 对比 = 仅 package.json/package-lock.json 两文件增量（+8 行 lockfile）——零无关文件漂移亲证。
