# TASK-032 ｜ #53 阶段四：会话侧栏（chatView 内左侧可折叠列表）

> 来源：Issue #53 阶段四（人类裁决「四阶段全部解决完成开发」末阶段；方案节「阶段四」= 完整规格权威）
> 前置：阶段一～三已落地（TASK-029 4e000c3 / TASK-030 df040c8 / TASK-031 2ffbf54）
> 执行：worker（5a7a6607）实现；中断续作一轮（503 CPU 过载后恢复，在途产物完好）

## 裁决留痕（追溯纪律）

- **协议写域扩展授权（总调度 steer 通道正式裁决，方案 A）**：交付物必经宿主↔webview 协议，而
  协议 union 载体 src/panel/messages.ts 不在原任务写权限清单、亦不在禁改清单（禁改 = src/bridge、
  webview/render/messages.ts）。worker 以 need_decision 上报（阶段三先例 = config 载荷扩展亦经
  总调度定案），裁决 = **批准恰两条 union 成员 + SessionSidebarItem 可序列化接口，既有 17 成员
  与注释零触碰**，方案 B（类型断言强发未声明 kind，破坏协议单源）驳回。一致性口径：新增 kind 为
  纯附加载荷，不触碰既有字段——满足 #53「协议零改动」边界精神（指既有字段语义不变）。
- 随批义务两处（本节 + §断点承载）：① activeSessionId 启动续接窗推断漂移如实登记断点；② 第二
  SessionFileWatcher 实例资源/去重面留痕说明（§交付记录）。
- 审查轮并行修复（总调度即时落，非本 worker 产物）：R-48 粘贴徽标双份（展开撤销 chip 承载，
  webview/main.ts）、R-51 死 CSS（.queue-chip 删除）——全量跑可见，属预期。

## 交付记录

- **结构（chatPanel.ts getHtml）**：`#app-shell` 行布局 = `#session-sidebar`（左，可折叠）+
  `#chat-main`（承接原列布局）；原 header/messages/errors/input-area 节点结构零改动仅包裹
  （#48 输入区结构兼容：footer 不动，侧栏在 chatView 侧不与输入区互嵌）。侧栏 = 头部
  （标题 + 折叠钮）+ `#session-sidebar-list`（role=listbox）。CSP meta 冻结面/viewType/
  retainContextWhenHidden 逐字未动（ui-isolation ③ 断言全绿）。
- **折叠**：载入种子 `matchMedia("(max-width: 420px)")`（300px 级窄面板含余量的断点落定值）→
  默认折叠为图标条（30px，条目收缩为状态点列仍可点击切换）；用户点击折叠钮显式翻转并锁定
  （不再随断点重估）；不持久化（FR-CHAT-09 跟随态先例：会话内瞬时 UI 状态）。
- **数据源复用（零新建存储）**：宿主 `listSessions(cwd, sessionsRoot)` 全量重扫 → `sessions_list`
  快照推送（载荷 = SessionSummary 可序列化五字段 id/path/title/modifiedAt/messageCount；title
  宿主侧已定 name 优先否则首条用户摘要，webview 零推导）。
- **实时更新（watcher 事件 → 列表刷新）**：
  - **第二 SessionFileWatcher 实例 track 会话目录**（既有类原样复用，零新建存储）——目录
    mtime/size 变化恰覆盖「外部创建/删除/重命名」三个事件面（澄清：对既有文件的原地内容追加
    不改目录 mtime，不入本事件面；当前会话的原地外部写由桥内单文件 watcher → external_change
    桥事件承担）。**资源/去重面**：单一 2500ms interval（桥内 watcher 同款默认口径），随面板
    dispose 回收；推送不做去重——快照须携最新 modifiedAt/path 供 webview 相邻帧差分（完成未读
    判据），触发面均低频（目录事件/session_reset/session_name/external_change），无轮询噪音源；
    run_state/run 域事件不触发重扫（性能红线：轮询为唯一文件面，流式热路径零触碰）。
  - 桥事件触发：`session_reset`（activeSessionId 权威承接）/ `session_name`（重命名同步）/
    `external_change`（FR-SESS-07 信号带动）。
- **首帧纪律**：ready 后宿主主动推首帧 sessions_list（勿等 watcher 事件才填侧栏）；
  resolve 期推送不可靠（生产 webview 未载入即丢弃）故不设。
- **activeSessionId 承接**：session_reset 事件权威（含 QuickPick 切换路径）；未获权威值前于
  ready 时以 mostRecentSession 启动续接推断（FR-SESS-03 续接最近会话）。**断点**：新建空会话
  未落盘窗内（new_session RPC 完成 ↔ 会话文件首轮落盘之间）推断可漂移——mostRecent 可能指向
  旧会话（侧栏高亮/运行中置顶短暂指向旧会话，文件落盘后经 dir watcher 帧收敛）；无会话工作区
  首轮落盘前推断为 null（不高亮，诚实缺省）。
- **状态点语义（webview 相邻帧差分）**：
  - 运行中 = 当前会话 + runState starting/streaming → 脉动点（--sd-warning + 1.4s 动画，
    prefers-reduced-motion 降级常亮）+「运行中」置顶分组（单活动会话 FR-SESS-06 下 = 当前会话
    重排置顶）；
  - 完成未读 = 相邻快照 modifiedAt 增长且非当前/上一帧活动会话 → 实心点（--sd-accent）。**上一帧
    活动者豁免**（对已批准「非当前会话」语义的实现细化）：增长发生在其为活动会话期间 = 用户正在
    阅读的内容，不标——防自家运行轮次完成后误标；首帧基线不整列标未读；新会话首见不标（无内容
    可读）；离开列表同步清未读集；
  - 切换即清除：点击条目即时清未读（意向生效）+ 切换完成权威帧（activeSessionId 承接）双清除；
    当前会话恒已读。
- **点击切换（既有通道）**：`{ kind: "switch_session", sessionPath }` → 宿主 `guard(() =>
  bridge.switchSession(path))`——与 QuickPick 同一 RPC + #46 防重入通道（桥 sessionOpInFlight
  覆盖三入口，宿主零新增守卫即继承；在途重复点击桥吞并零二次派发）。
- **QuickPick 通道保留不动**：open_history 路由/hostActions showHistory 原样（源码锚 + 点击
  open_history 消息断言）。
- **样式**：styles.css 新增侧栏节，全部 --sd-* token 引用（零裸 --vscode- 直引零 hex，design-tokens
  ② 口径）；body 布局容器移交 #app-shell（body 改 block，旧列布局由 #chat-main 承接）；reduced-motion
  块追加侧栏脉动点降级。

## 单测（test/unit/session-sidebar.test.ts 20 + session-sidebar-narrow.test.ts 2 = 新增 22）

- ① 结构：app-shell 行布局/原节点零改动/#48 footer 兼容/折叠钮翻转（aria+文案）；
- ② 首帧：ready 链即推 sessions_list（勿等 watcher）；载荷五字段序列化；activeSessionId 启动续接
  推断；DOM 条目 = 名称+相对时间+状态点；首帧基线零未读；
- ③ 状态点：运行中脉动+置顶分组（含非首位重排）/完成未读差分（当前会话增长不标、上一帧活动者
  豁免、二段帧恢复可标）；
- ④ 实时更新：外部创建（含新会话不标未读 + 小时桶相对时间）/删除（前置在场断言，变异下不空转）/
  重命名（新路径同步 + mtime 未变不误标）；桥事件三分支源码锚 + run_state 不入触发集；
- ⑤ 点击：既有 switch_session 消息载荷 + 真实 PiBridge 派发 + session_reset 权威承接（真实桥 +
  FakeRpcClient 全链路）；#46 在途重复点击吞并（switchSessionGate 在途窗注入，piBridge.test.ts
  同款机制）；失败路径宿主零守卫全量路由；
- ⑥ QuickPick 保留（源码锚 + btn-history 点击）；
- ⑦ CSS 契约（折叠 30px/展开 220px/文本隐藏；脉动/实心 token + 动效降级；token 纪律；断点常量 +
  matchMedia typeof 守卫）；
- 窄面板独立文件：jsdom 无 matchMedia（主文件口径 = 宽面板展开）——载入前注入 matches=true stub
  验证「载入即折叠」分支（模块图按文件隔离，先例 = input-area 头注）。
- P-18 判据解耦：断言阈值全部测试侧字面量（420px/2500ms/分钟小时桶），不 import 被测导出常量。

## P-10 变异自证（/tmp 备份→变异→跑→还原，还原后 diff 复核零仓库污染）

- 变异 1「去实时刷新」= chatPanel.ts 侧栏 watcher `onExternalChange: () => undefined` →
  **红 3/20**（外部创建/删除/重命名——删除用例先补前置在场断言后加入红列，防变异下空转）；
- 变异 2「去状态点」= main.ts `buildSessionRow` 状态类恒 `"sidebar-dot"` → **红 4/22**（运行中脉动 +
  完成未读差分 ×2 + 切换清除未读前置）；
- 还原后 22/22 全绿，备份 diff 复核一致。

## 门禁

- typecheck 0 / unit 28 文件 **316**（294+22）/ integration 8 文件 **48**（零改动）/ 裸跑 **364**
  （342+22）/ audit --package-lock-only **0**（稳态未破）；
- FR-SESS 系回归全绿：sessionStore（FR-SESS-02/07）/ piBridge（#46 三入口 + FR-SESS-03 切换）/
  ui-golden-dom（FR-SESS-07 时序交织 + FR-CHAT-11）/ user-echo——四件 86 用例全绿，另
  golden-replay/pi-bridge/defects-regression 全量跑内绿。
- 既有回归零触碰：input-area（#48 域结构断言）/ ui-isolation（冻结面）/ design-tokens（token
  纪律）/ messages-*（#47/#53-二域零改动）全绿。

## 断点

- **activeSessionId 启动续接窗漂移（随批义务①）**：见 §交付记录——新建空会话未落盘窗内
  mostRecentSession 推断可指向旧会话；文件落盘后经目录 watcher 帧收敛；无会话工作区首轮落盘前
  推断 null（不高亮）。首个 session_reset 后由事件权威承接，推断停用（activeSessionAuthoritative）。
- **目录 mtime 事件面边界**：外部创建/删除/重命名（规格命名三面）入实时面；既有会话文件的原地
  内容追加不改目录 mtime，不入 watcher 面（当前会话原地外部写由桥内单文件 watcher 承担；
  非当前会话的原地外部写在下一低频触发帧收敛为未读）。目录 mtime 粒度受文件系统实现影响
  （Linux 常见 ns～1s 级）。
- **重命名同步时机**：session_name 桥事件触发的即时重扫存在「pi 落盘 session_info 与事件到达
  顺序」竞窗——若事件先于落盘，新名在下一次触发帧收敛（≤2.5s 轮询周期内）。
- **折叠断点定值**：420px（300px 级窄面板含余量），非 Issue 字面数值——如需调整改
  SIDEBAR_NARROW_QUERY 单点，窄面板文件字面量断言随之红（P-18 双向锚定）。
- **在途重复点击的未读预清**：点击意向即时清未读，若切换被 #46 吞并（在途）则该预清不回滚——
  用户已表达切换意向，权威帧到达后状态收敛；切换失败（RPC 错误）时未读不恢复（保守口径，
  如需回滚为断点决策）。
- **测试基建随批**：test/helpers/prod-repro-child.js 补 dispose context.subscriptions（真实宿主
  生命周期兑底——VS Code 退出前自动 dispose，桩脚本原先缺此步；新增的会话目录 watcher 定时器
  使该缺口显性化为子进程无法退出）。断言面零改动。
- 未 commit（纪律）；ledger/TASK-002 在途改动属总调度审查轮，非本 worker 产物。
