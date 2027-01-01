# TASK-110 ｜ 批 P17：模型名称优先展示（Issue #216，fresh context——60 分钟窗口·队列收官件）

> 来源：Issue #216「模型名称优先展示:底部模型钮/菜单行显示模型名称(name 优先,id 兜底)」。
> 正文为权威规格（匿名 REST 亲取：`curl -s --http1.1
> "https://api.github.com/repos/tecaccc/Sdysyhj/issues/216"`，全读）。
> 设计定夺已在派发令留痕（协议扩容径 a：model_info 增 `name?`/`provider?` 可选字段——
> 字段级增量零协议成员变化；名称首段展示 + 三段回退链；菜单行行名 name 优先 = #179 口径
> 修订纯展示面手术；状态栏同步面同源）。执行：研发 Agent（fresh context；60 分钟预算；
> 无 git commit；无平台写；禁 CPU 压力 worker；禁 git stash——变异经 /tmp 备份 + sha256
> 前后核证还原）。**无断点——窗口内闭环交付**。

## §0 写域亲证 + 编号防撞 + 开工基线

**编号防撞亲证（开工时点，P-21）**：`grep -rn "TASK-110"` 全仓（src/webview/test/docs/
package.json）= **零占用**；`ls docs/tasks/` 末位 = TASK-109（batchP16-thinkcount）——
**TASK-110 = 顺延下一号**（无跳号无撞号）。

**开工基线亲证（HEAD = 95795a0 时点）**：工作树零 M 态（`git status --short` 空）。
前置面亲读：`src/bridge/piBridge.ts`（emitModelInfo :912 现拼 `${provider}/${id}` 丢弃
name——get_state 的 `state.model.name`（protocol.ts ModelInfo 既有字段）在拼接面被弃；
refreshState :889 权威读点；listModels :683 models_list 通道）+ `src/panel/messages.ts`
（model_info 成员 :299 三必字段现状；ModelSummary.name :75 随 models_list 到达）+
`webview/main.ts`（modelIdFromRef :904 **首**分隔位切片——多段网关 id 整串直显根因；
renderModelDisplay :915 底部钮单源；refreshHeader :886；#135 乐观链）+
`webview/main/modelMenu.ts`（buildModelItem :630 行主名 = 纯 model.id #179 口径；
clipModelRangesToId :264 命中区间裁剪；selectModelItem :192 乐观入口）+
`src/extension.ts`（refreshStatusBar :166 状态栏同步面——`info.model` 全串直显）。
冷启链亲读：chatPanel 冷启重放/池快照合成（:606/:702/pushActiveBridgeSnapshot）以三字段
字面构造型发 model_info（**chatPanel 禁写域**）——见 §1 供给链②查表腿定夺。

**写域（收工态亲证）**：`git status --short` = **13 改 + 2 新建 = 15 文件**：
`src/panel/messages.ts`（model_info 成员 name?/provider? 两可选字段——字段级增量）✅ /
`src/bridge/piBridge.ts`（modelInfoName/modelInfoProvider 保留面 + emitModelInfo 透传 +
listModels 查表腿 resolveModelNameFromModels + getModelInfo name）✅ /
`webview/main.ts`（currentModelName 域状态 + refreshHeader name 形参 + renderModelDisplay
单源消费 + 乐观链名称回滚位 + modelIdFromRef 退役）✅ /
`webview/main/modelMenu.ts`（modelDisplayText 导出单源 + buildModelItem 行名面 +
selectModelItem name 透传）✅ / `src/extension.ts`（refreshStatusBar 同源消费 + 本地
modelDisplayText 同构单源）✅ / `test/unit/model-name-batchP17.test.ts`（新建 24 例）✅ /
改锚 8 件：`model-menu-batchO2`（#179 行名三断言 + 源码锚）、`model-menu-m1`（#133 分片
契约改无名 fixture 锚）、`model-rich-row`（三处行名）、`model-switch-optimistic`（乐观帧
名称六处）、`provider-brand-icons`（一处）、`webview-batch-b`（四处）、
`webview-batchA-behavior`（#95 长 id 面）、`webview-split-guard`（MAIN_TS_LINES/
MODEL_MENU_LINES/EXPECTED_SPLIT_TOTAL_LINES 三重锚）✅ + 本单 ✅。
**禁面零触碰亲证**：webview/styles/**、webview/render/**、src/panel/chatPanel.ts、
src/bridge/bridgePool.ts、.gitignore、package.json 全零改动（git status 面）；git 一切写
零操作；零平台写（禁读 .env 亲证——本窗未触碰）；零 MCP；零 CPU 压力 worker；零 git
stash（变异 /tmp 备份→还原，sha256 前后核证 §3）。

## §1 设计定夺与落点（Issue 正文逐条对齐）

### 协议扩容径 a（派发令已裁决——字段级增量）

| 规格点 | 落点 | 修向 + 定夺留痕 |
|---|---|---|
| model_info 增 `name?`/`provider?` 可选字段（字段级增量零协议成员变化） | messages.ts model_info 成员（成员内两可选字段声明 + 定义注释） | union 成员计数零变化（34/30/63 门禁绿亲证 §4）；`name` 与 models_list 的 ModelSummary.name 同源语义注记；缺省 = 名称未知 → 消费面回退链（不虚构） |
| piBridge emitModelInfo 透传 | emitModelInfo 条件携带（`!== undefined` 方 spread——字段缺省不携带） | get_state 无 name → 事件无 name 键（单测 `not.toHaveProperty("name")` 锚） |

### name 供给链定夺（亲读定夺——双腿）

| 腿 | 落点 | 定夺留痕 |
|---|---|---|
| ① get_state 权威腿 | refreshState：`modelInfoName = state.model?.name` / `modelInfoProvider = state.model?.provider` | issue 根因「piBridge 拼 `${provider}/${id}` 时丢弃 name」复位承接——get_state 的 model 对象本就携 name（protocol.ts ModelInfo 既有字段，FakeRpcClient 默认态亲证）；换模型/换会话权威覆盖（无名 = undefined 清洗，不滞留旧模型名称——单测锚） |
| ② models_list 查表腿 | listModels 拉取后 resolveModelNameFromModels：当前 ref 命中列表项且 name 为 string → 刷新 modelInfoName + 补发 model_info；未命中/同名零动作 | **冷启链亲读定夺**：chatPanel（禁写域）冷启重放/池快照合成均以三字段字面构造型发 model_info（不携 name）——纯靠①腿冷启后 webview 收不到名称；#130 启动监视器（ready 后 750ms 起 listModels 轮询）/request_models（菜单开/重试梯）恰经 bridge.listModels 触达——本腿 = 名称到达的冷启兜底通道（零 chatPanel 改动、零 webview 查表面）。查表未命中 = 字段缺省不虚构（get_state 权威面保持零清洗零补发） |

### 展示形态（名称首段 + 三段回退链）

| 规格点 | 落点 | 定夺留痕 |
|---|---|---|
| 底部钮 = 名称首段 | main.ts currentModelName 域状态 + renderModelDisplay `modelDisplayText(currentModelName, model)` | model_info.name 权威面写入；**名称为 ref 键属性**——同 ref 无名重发（chatPanel 快照合成面口径）不清洗既有名称、ref 变更无名即清洗（两向单测锚）；乐观帧携 ModelSummary.name（selectModelItem 透传——选中即显名称首段）；失败回滚恢复回滚位名称（OptimisticModelSwitch.previousName + R-79 链压缩同指） |
| 回退链 = 名称首段→id 末段→id 全串（三段逐级断言） | modelMenu.ts `modelDisplayText(name, ref)` 单源 | **名称首段分隔符口径定夺**：`·`（U+00B7，两侧空白 trim）——与名称构造格式「Model X5.3 · Route · Relay」对齐（issue 正文示例亲读；无 `·` 整串即首段；首段 trim 空视同缺失落 L2）；**id 末段分隔口径**：`/` 与 `:` 双分隔取**末**分隔位后段（modelIdFromRef/providerIconView refSeparatorIndex 同源双分隔口径；多段网关 id relay-prefix/route-token/model-x5.3 → model-x5.3）；尾段空或无分隔位 = 全串（L3；无分隔自定义形态整串显示口径承接）；modelIdFromRef 首分隔位切片退役（main.ts 净 −9 行，根因消除） |
| 菜单行行名同源 name 优先（#179 口径修订——行名面） | buildModelItem `modelDisplayText(model.name, label)` | 行/置顶段/分组段三形态统一；title/aria-label/data-model-ref 保完整 ref（#95/#179 语义面零触碰——单测三锚）；搜索域/匹配键/键盘/勾选/pin 零变化（#133 命中区间裁剪 clipModelRangesToId 泛化为展示文本尾段——`label.endsWith(displayText)` 守卫：名称形态（非尾段）零分片行保持可见，#179「provider 段命中落 id 外零分片」同构退化先例；无名行分片行为与 #179 逐字同构——m1 分片契约改无名 fixture 锚定留痕）；**警示行（不可用置顶引用）定夺不动**：诊断面保完整 ref（#179 同构未触碰，非行名面） |
| 状态栏同步面（refreshStatusBar 消费 ModelInfo） | extension.ts `modelDisplayText(info.name, info.model)`（getModelInfo 增 name 返回） | 展示口径与底部钮同源；**共用格式化单源落点定夺**：双端各自单源——webview 侧 = modelMenu.modelDisplayText 导出（main.ts 底部钮与菜单行共源）；extension 侧 = extension.ts 本地同构函数（src→webview 依赖方向**零先例**（grep 亲证）不可反转、modelMenu DOM 模块级副作用不可入宿主包——「双端各自单源+任务单对表」派发令选项）；对表机械锚 = model-name-batchP17 双端矩阵一致单测（9 例矩阵 import 两实现逐例断言相等） |

**双端单源对表（§3 承接）**：

| 链级 | 口径 | webview（modelMenu.ts） | extension（extension.ts） |
|---|---|---|---|
| L1 | 名称按 `·` 分段首段 trim，非空即返 | `name.split("·")[0]!.trim()` | 同构逐字 |
| L2 | ref 末分隔位（`/`/`:` 取 max）后段非空即返 | `Math.max(lastIndexOf)` 切片 | 同构逐字 |
| L3 | 无分隔位/尾段空 → 整串 | `tail.length > 0 ? tail : ref` | 同构逐字 |

## §2 红先义务留痕（实现前跑红）

新建 `test/unit/model-name-batchP17.test.ts`（24 例），实现前定向跑：
`npx vitest run test/unit/model-name-batchP17.test.ts` → **14 红 / 10 绿**：
- ①底部钮 L1 名称首段红（现整串直显 `relay-prefix/route-token/model-x5.3` ≠ `Model X5.3`）；
- ②L2 末段红（现整串直显）；名称无 `·`/首段空白链例红；同 ref 无名重发不清洗红；
  乐观切换携名称红（现钮名 = id 段）；
- ③菜单行行名 name 口径红（现行名 = 纯 id）；搜索域呈现断言红；
- ④piBridge 透传红（get_state 权威腿——现事件无 name）；查表腿红（现 listModels 零补发）；
- 协议字段级增量源锚红；webview 单源导出锚红；extension 消费锚红；双端对齐红
  （现两函数均不存在）；链行为直证红。
10 绿 = 回归基线锚（L3 全串/L2 单段/#95 title/aria、ref 变更清洗、占位语义、勾选派发、
警示行、字段缺省、查表未命中、get_state 权威覆盖——现行为恰合或 fixture 巧合面，绿锚
保持防回退）。实现后同文件 **24/24 复绿**。

## §3 P-10 变异自证（≥3 向——/tmp 备份→变异→定向红→sha256 核证还原→定向复绿）

| 变异 | 手术 | 红点（定向跑） | 还原核证 |
|---|---|---|---|
| ① 透传摘除（name 字段缺省） | piBridge emitModelInfo 摘除 name/provider 条件 spread | model-name-batchP17 **2 红**（get_state 权威腿 name/provider 断言 + 查表腿补发断言）——透传契约击杀 | sha256 前后一致（914187…→914187…）✓ 复绿 24/24 |
| ② 回退链中断（缺名称直接全串） | modelMenu modelDisplayText L2/L3 体改 `return ref` | model-name-batchP17 + model-menu-m1 + batchO2 **11 红**（L2 末段逐级断言/链直证/双端对齐/无名行分片契约） | sha256 一致（d4ee88…→d4ee88…）✓ 复绿 56/56 |
| ③ 行名回退 id 口径（#179 旧形态） | buildModelItem displayText 改 `model.id` | model-name-batchP17 + model-rich-row + webview-batch-b + provider-brand-icons **12 红**（行名 name 口径/置顶三形态/搜索呈现/品牌行首锚） | sha256 一致（d4ee88…→d4ee88…）✓ 复绿 24/24（定向） |

## §4 写域清单 + 自测数字（自测全绿交付）

- **typecheck**：`npm run typecheck` → **0 错误** ✅。
- **build**：`npm run build` → esbuild 双入口产出成功 ✅。
- **verify:unit**：`npm run verify:unit` → **128 文件 / 1792 例全绿**（基线 127 文件/
  1768 例 + 新例 24 = 1792 ✓ 对账；改锚 21 例改后全绿）。
- **protocol-members 门禁亲证**：`npx vitest run test/unit/protocol-members-batchP8.test.ts`
  → **5/5 绿**（HostToWebview 34 / WebviewToHost 30 / sessionId 63 计数零变化——字段级
  增量零 union 成员亲证）。
- **verify:integration**：三跑 = **48/48 绿**（跑①）→ **47/48 + 1 已知预存 flake**（跑②）
  → **48/48 绿**（跑③）。flake 四判据定性（与 TASK-109 §5 同签名，非本批引入）：
  ①签名 = `ui-golden-dom.test.ts`「外部修改横幅出现 → 刷新消失 → 零复发；#D-01 窗口」
  ——`waitFor 超时：刷新确认 toast`（:823）；②复跑即绿 = 定向单跑该文件 **10/10** +
  全量复跑（跑③）48/48 双绿，仅并行负载下偶红（非确定性时序竞态）；③写域正交 = 本批
  改动面（model_info name 透传/展示名单源）× 该例消费面（宿主 file-watch 轮询 + 刷新
  确认 toast）零交集，E2E 剧本无模型名称断言；④预存性 = 派发令明示「已知预存 flake 签名
  四判据定性留痕」，TASK-109 台账同签名在案（本批三次全量失败例恒同一签名）。

## §5 断点

无——窗口内闭环交付（队列收官件）。
