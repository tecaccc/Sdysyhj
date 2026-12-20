# TASK-034 ｜ Issue #58 批次 B：宿主小增两项（一键压缩入口 + 模型选择器增强）

> 来源：Issue #58 批次 B 节 = 完整规格（B-⑧/B-⑨，以其为权威）。人类指令「自主裁决授权，
> #58 立项指令延续」。批次 A 已落地（7d371c0，TASK-033【指 batchA-composer 单——撞号消歧注记见两 033 文件头部，Issue #65/R-55】）。

## 写域纪律（实际行使留痕）

- 授权内改动：`src/panel/messages.ts`（恰一条 union 新成员 `request_compact` + config 成员
  可选字段 `pinnedModels?: string[]`）、`src/bridge/piBridge.ts`（compact 通道 + compaction
  事件翻译；#46 守卫复用零新建）、`src/panel/chatPanel.ts`（request_compact 路由 + ready
  直取工作区 pinnedModels 下发）、`package.json`（contributes 增 `sdysyhj.pinnedModels`）、
  `webview/main.ts`、`webview/styles/styles.css`（token 引用零裸色）、`test/`（3 新文件 +
  fake-rpc-client/ui-isolation/ui-golden-dom 同步）、本任务单。
- **两项写域缺口裁决（正式授权留痕，追溯纪律）**：
  1. `src/bridge/rpcClient.ts` 增**恰一个** `compact()` 方法（`{type:"compact"}` → request
     120_000ms；success:false 抛 pi 错误原文）——该文件不在原写权限清单，经 ask 裁决批准
     （总调度 steer 通道补达：「两项均批准（严格增量范围）」）；`src/bridge/protocol.ts`
     维持禁改（compaction_start/end 既有事件面足够，零新增事件）。
  2. `src/panel/messages.ts`「仅 B-⑧ 需要时恰一条新成员」解读 = **config 载荷扩展 ≠ 新 union
     成员**：config 成员增可选字段 `pinnedModels?: string[]`（阶段三 pasteBadgeThreshold
     载荷扩展示先例同构），union 新成员仍恰一条 = `WebviewToHost { kind:"request_compact" }`
     （协议第三增，阶段四 sessions_list/switch_session 演进先例后）。
- `webview/render/messages.ts` 零触碰；`src/util/config.ts`（SdysyhjConfig）零扩（宿主直取
  工作区配置，stage-3 模式保持）；不 commit；禁平台操作。

## B-⑧ 一键压缩入口

### ① pi RPC compact 命令面核验（关键前置，结论 = **支持** → 全功能路径）

- `@earendil-works/pi-coding-agent@1.8.0` `docs/rpc-commands.md` §Compaction：命令
  `{"type":"compact"}`（可选 `customInstructions`），响应 success 带
  `summary/firstKeptEntryId/tokensBefore/estimatedTokensAfter/usage`。
- `dist/modes/rpc/rpc-mode.js:437` `case "compact"` → `session.compact(command.customInstructions)`；
  `dist/modes/rpc/rpc-client.js:238` 客户端侧 `compact()`；`dist/core/agent-session.js`
  `compact()`：**先 `await this.abort()`**（中止当前运行，不续本轮），compaction 条目经
  `appendCompaction` 落盘（**无 entry_appended 事件**），失败抛
  `Already compacted` / `Nothing to compact (session too small)`；
  `compaction_start`（reason:"manual"）与 `compaction_end`（成败两路均发，失败带 errorMessage）。
- 失败响应面：`rpc-mode.js` `error(id, command, message)` → `{success:false, error:原文}`。
- **结论：支持 → 按钮全功能路径启用；降级路径（计量表旁「建议新开会话」按钮）未启用。**
  形态判据锚于 webview-batch-b.test.ts（点击发 request_compact 而非 new_session）。

### ② 实现（全功能四件）

- **协议**：`WebviewToHost` 恰一条新成员 `{ kind: "request_compact" }`。
- **桥层通道**：`RpcClient.compact()`（120s 超时——压缩含模型调用，长于常规 30s）→
  `PiBridge.compact()`：`beginSessionOp("上下文压缩")` **#46 守卫复用零新建**（在途期间
  重复 compact / newSession / switchSession / 刷新一律吞并，与既有三入口同标志覆盖）；
  成功反馈 = compaction 事件 toast（零重复提示）；失败 pi 原文上抛 → chatPanel guard →
  error 卡（「上下文压缩失败：…」）。
- **宿主路由**：chatPanel `case "request_compact"` → `guard(() => bridge.compact())`（宿主零新增守卫）。
- **webview 按钮形态**：`#btn-compact` 计量表旁（`usageEl.after()` 同排插位；webview 层手术
  创建，chatPanel 模板零改动——批次 A 同口径）；图标钮单 SVG 无文字（aria-label 承载语义）；
  点击 post request_compact（disabled 兑底幂等，jsdom .click() 可穿透 disabled 兼容）。
- **busy 态（compaction_start/end 既有事件驱动）**：webview toast 接入点与宿主翻译同文联动
  （`上下文压缩中…` → busy 禁用 + .compacting 提示色 + title/aria 切换；`上下文压缩完成/已中止/失败：…`
  → 复位；error 卡到达即收敛——RPC 拒绝时 pi 不补发 compaction_end 的兑底）。
  宿主零新增协议事件，文本契约双面锚定单测（piBridge 翻译面 + webview 联动面）。
- **compaction_end 失败文案修正**（随本批演进，非静默变更）：既有翻译对 `errorMessage` 路径
  误报「上下文压缩完成」→ 修正为「上下文压缩失败：{原文首行}」（自动压缩失败路径同样受益）。
- **watcher 挂起防误报**（#D-01 同族）：compaction_start → `setSuspended(true)`（idle 态手动
  压缩的 compaction 条目落盘无 entry_appended 信号，吸收写入防「外部修改」误报）；
  compaction_end → `markSynced()` + 仅非运行态解除挂起（运行中自动压缩的解除由 run 态迁移
  接管，不提前恢复检测）。

## B-⑨ 模型选择器增强

- **菜单顶部搜索框**：`#model-search`（菜单首位，打开即聚焦键盘直达）；按名称/provider 即时
  过滤 modelsCache（`provider/modelId` 与 name 大小写不敏感子串，空 = 全量）；无匹配 →
  「无匹配模型」注记；Enter 不选中不发送（仅止传播）；Esc 就地关闭；关闭/再开即复位过滤词；
  重渲染后焦点与光标归位（尾部）。
- **预设 pin**：新配置 `sdysyhj.pinnedModels`（package.json contributes，数组 of 字符串，
  格式「provider/modelId」，default []）。宿主 ready 直取工作区配置（SdysyhjConfig 不扩，
  pasteBadgeThreshold stage-3 先例）→ config 载荷 `pinnedModels?: string[]` 下发（旧宿主不发 →
  webview 缺省空数组 = 无置顶分组）。菜单渲染：命中项按**配置序**置顶「置顶」分组 +
  「全部模型」分组归置其余；重复引用去重；未命中引用静默忽略不杜撰；**切换仍走既有
  `set_model` 通道零新增语义**（置顶项与普通项同路由）。
- **运行中菜单整体 wait 态**：`.model-menu.running` 类随 setRunState 切换（A-②
  `#model-selector.running` 同口径：cursor:wait + opacity .62 仅样式，点击路由不动）。

## 单测（新增 33 = host-batch-b 11 + webview-batch-b 15 + host-routing-batch-b 7；ui-isolation 清单随合法新增更新，不改计数）

- `test/unit/host-batch-b.test.ts`（11）：
  - RpcClient.compact 帧级（3）：{type:"compact"} 单行 JSON + id 关联；success:false 抛 pi
    原文（Nothing to compact 同通道）；120s 超时口径源码锚；
  - PiBridge.compact（4）：派发一次 + info 留痕零 error 卡；在途重复吞并（计数不增判据锚）+
    复位后再派发；同标志反向吞并（compact 在途 → newSession 零派发）；失败原文上抛 +
    finally 守卫复位可重试；
  - compaction 事件翻译（4）：start 挂起 + busy toast；end 成功（idle：markSynced 恰一次 +
    解除挂起 + 完成 toast）；end 失败（「上下文压缩失败：」前缀 + 原文首行——既有完成误报
    修正判据）；运行中自动压缩不提前解除挂起（run 态迁移恢复锚）。
- `test/unit/webview-batch-b.test.ts`（15，jsdom 真实模板挂载同批次 A 链路）：
  - B-⑧（6）：按钮形态（usage-line 之后同排 + 模板零改动写域纪律 + 图标钮口径）；点击
    request_compact + 非降级路径判据（不发 new_session）+ disabled 兑底幂等；busy toast
    联动（压缩中… → 完成）；失败/中止/宿主 error 卡三路 busy 收敛；running 禁用（title
    提示 + 禁用面零派发）+ 回 idle 复位；CSS token 契约（--sd-fg-muted/--sd-accent/.45 降权）；
  - B-⑨ 搜索（3）：打开即渲染即聚焦 + 关闭复位过滤词；即时过滤（provider/id 子串 + name
    大小写不敏感 + 无匹配注记 + 清空恢复）；键盘语义（Enter 零派发不关闭 + Esc 就地关闭）；
  - B-⑨ pin（5）：配置序置顶 + 双分组标签 + set_model 既有通道 + 选择即关闭；旧宿主缺省 →
    无置顶分组平铺全量；未命中忽略 + 重复去重；搜索过滤与 pin 归组正交（过滤掉全部命中 →
    空分组零渲染）；package.json contributes 声明（array/default []）；
  - B-⑨ wait 态（1）：.running 类状态机（idle/streaming/aborted/starting 往返）+ CSS 契约
    （cursor:wait + opacity .62 同 A-② 口径）。
- `test/unit/host-routing-batch-b.test.ts`（7，真实 handleWebviewMessage × PiBridge ×
  FakeRpcClient 链路，裁决义务 ④）：
  - request_compact 路由派发恰一次 + 成功路径零 error 卡；在途重复路由吞并（#46 守卫经真实
    链路）+ 复位后再派发；失败路径 pi 原文进 error 卡（guard 标签）+ 守卫复位可重试；
  - config.pinnedModels 透传两路：缺省 → 空数组下发（旧 vscode stub get 无返回 → ?? [] 兜底）；
    配置面 → 逐项透传 + 非字符串项静默剔除（"" / 42 过滤判据）；
  - 协议演进源码锚（2）：messages.ts 恰一条新成员 + config 可选字段；chatPanel 路由分支 +
    桥层通道挂接。
- 同步面：`test/helpers/fake-rpc-client.ts` 增 compact stub（compacts 计数 + compactError
  失败注入 + compactGate 在途窗口）；`test/integration/ui-golden-dom.test.ts` 两处
  PiRpcClient 包装对象补 `compact: () => inner.compact()` 透传（接口扩展机械同步，行为零变化）；
  `test/unit/ui-isolation.test.ts` 配置清单随 pinnedModels 合法新增更新（6 → 7 键）。

## P-10 变异自证（/tmp 备份→变异→跑→还原，零仓库污染，还原后 diff 复核一致）

| 变异 | 操作 | 结果 |
| --- | --- | --- |
| 1「去 compact 派发」 | piBridge.compact 删 `client.compact()` 调用 | **红 3**（派发/在途吞并计数/失败路径计数面） |
| 2「去 compaction watcher 挂起」 | compaction_start 删 `setSuspended(true)` | **红 1**（挂起判据锚） |
| 3「去搜索过滤」 | filterModels 恒返回全量 | **红 3**（过滤三用例） |
| 4「去 pin 置顶」 | renderModelMenu 删 pinnedHits 分组 | **红 4**（pin 置顶/去重/正交/持久面） |

还原后 33 新增全绿；`git diff` 复核 = 零变异残留。

## 门禁

- typecheck **0**；
- unit 34 文件 **392**（359 基线 + 33 新增；注：任务指令「357」为基线笔误——批次 A 落地面
  实测 359，359 + 48 = 裸跑 407 恰合）；
- integration 8 文件 **48**（零行为改动全绿；两处包装对象机械同步）；
- 裸跑（vitest run 全量）42 文件 **440**（407 基线 + 33 新增）；
- audit --package-lock-only **0**（稳态未破）；
- 既有域兼容：input-area（#input-bottom 增钮不触 chip/spacer 位序断言）、composer-batch-a
  （A-③ 计量表结构面零触碰）、design-tokens（新 CSS 全 --sd-* token 引用零裸色，组件规则域
  断言绿）、ui-isolation（配置清单随合法新增更新）、session-sidebar（footer 结构断言零触碰）、
  piBridge/rpcClient（compact 为纯增量，既有用例零改写全绿）。

## 断点（遗留与边界如实登记）

1. **压缩期间 prompt 拒绝**：pi 侧 compaction 在途时提交 prompt 抛
   「Cannot submit a prompt while compaction is in progress」——宿主 sessionOpInFlight 只覆盖
   会话重建类入口，prompt 走既有拒绝路径（error 卡呈现 pi 原文），不另加本地拦截（pi 侧权威）。
2. **失败双通道反馈**：compaction_end 失败 toast（事件驱动）+ guard error 卡（RPC 响应驱动）
   同源原文两路呈现——冗余但均准确；单 toast 去重未做（低频路径）。
3. **压缩后计量表口径**：lastUsageTokens 维持「最近一条助手消息 usage.totalTokens」单源
   （FR-MOD-04 口径不破），压缩完成至下一条助手消息前计量表暂显旧值——与阈值自动压缩
   行为一致（桥对 compaction 本就不动 usage 面）；不引入 estimatedTokensAfter 估计口径。
   压缩后 UI 消息流不重放（refreshHistory 会按 compactionSummary 角色静默丢弃致消息区突缩，
   保持稳定显示；权威重建仍由既有「刷新」入口承接）。
4. **pinnedModels 生效时机**：config 消息随 ready 下发一次性快照（pasteBadgeThreshold 同款
   先例局限）——设置中途修改需面板重载生效，不做监听刷新。
5. **pin 引用大小写**：命中比对为字面全等（「provider/modelId」精确引用），不做大小写宽容
   （配置侧笔误即不命中静默忽略，不杜撰条目）。
6. **搜索焦点重渲染恢复**：jsdom 断言 activeElement 归位已锚；真机长列表滚动位恢复（非焦点）
   不在本批（列表 max-height 260px 内滚动，滚动位丢失影响面小）。
7. **compaction_end 失败文案演进**：自动压缩失败路径 toast 由「完成」改「失败：原文」——
   既有行为修正（原路径对 errorMessage 误报完成），非静默语义变更，本单 §B-⑧ 留痕 + 单测锚定。
8. **批次 A 断点 7 衔接**：input-area.test.ts #48 历史口径快照留痕（批次 A 提出「批次 B/C
   交付时由总调度裁决」）——本批未触及 #48 断言面（零改写），该裁决项保持 open 移交批次 C。

## 未 commit（纪律）
