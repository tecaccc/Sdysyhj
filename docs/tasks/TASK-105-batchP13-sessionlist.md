# TASK-105 ｜ 批 P13：会话列表入口迁移 + 弹层同宽（Issue #208 执行单）

> 规格权威 = Issue #208 正文（入口迁会话名称 / 弹层与输入列同源同宽 / Pendant 行形态 +
> 搜索 + 时间分组 / 保留 #97 键盘·#86 徽标·#202 即时交换·#165·#159·#183 / 数据面唯一增量
> = sessions_list 载荷步骤预览字段）。
> 调研载体 = `docs/tasks/TASK-099-sessionlist-pendant-merge.md`（Pendant session-list-popover
> 实测规格 + Demo 坑册 ①~④）；形态参照 = `demo/composer-preview.html`（本地工件，只读禁改）。
> 防撞（P-21）：`grep -rn "TASK-105"` 全仓零命中亲证 ✅（2026-12-31 会话开工前）。

## §0 断点骨架（开工 15 分钟内落——断点耐久）

- 状态：**已交付**（研发会话，fresh context，90 分钟窗口内完成——无断点残留）。
- HEAD 起点 = 9b03b3d（批 P12 收官）。
- 写域（家法）：`webview/main/sessionsMenu.ts`（弹层内容域主体，若逼近 800 行红线即拆
  行结构渲染域）/ `webview/main.ts`（触发器迁移接线，净增 ≤0 优先）/ `webview/main/sessionView.ts`
  （#202 接入面如涉最小）/ `webview/styles/headerMenus.css` / `webview/styles/tokens.css`
  （如新 token）；宿主最小面 = `src/panel/chatPanel.ts`（载荷构造 + 步骤预览供给）+
  `src/panel/messages.ts`（字段声明）；测试 `test/unit/**`；`demo/` 只读。
- 写域实际落面：sessionView.ts **零触碰**（#202 既有 API 原样消费）；messages.css/
  composer*/scrollbars 零触碰 ✓；demo/ 只读 ✓；git 零写（零 stage/零 commit；预存
  .gitignore M 零触碰）✓。
- 断点（全部完成）：入口迁移 ✓ / 弹层几何 ✓ / 弹层内容 ✓ / 数据面 ✓ / 测试改锚+新例 ✓ /
  变异三向 ✓ / 全量自测 ✓——零断点残留。

## §1 实现定夺（开工时先记方案，收工补证据）

- **弹层几何定夺**：`#sessions-menu` = `position: fixed`（Pendant 实测同构 z-95 档）+
  x/宽与 `#input-area` **同 containing block（ICB）同公式** `left:50% + width:
  calc(min(100%, var(--sd-chat-max)) - 24px) + transform: translateX(-50%)`——与输入卡
  逐项重合由构造保证（窄/宽双口径）；y = 开面板时 JS 测 `#header`（sticky 定位祖先，
  本仓 `.chat-header` 等价物——坑册①「锚定上下文在位」的亲证对象）rect.bottom + 4px
  内联定位。`#header` position: sticky（定位元素，containing block 语义与 demo 的
  relative 等价）已在 messages.css（零触碰域）在位——无需新声明。
- **工作区次行数据源定夺**：宿主 `config.workspaceLabel`（`path.basename(cwd)`）既有
  载荷（messages.ts config 成员既有字段，零新协议）——webview 侧 main.ts 捕获导出，
  sessionsMenu 行渲染消费。全路径未入协议（数据面增量唯一性 = stepPreview），basename
  档为诚实降级，留痕本节。
- **步骤预览供给载体定夺**：chatPanel pushSessionsList 逐会话 JSONL **尾读**（末 64KB
  反向扫描最后一条 user 消息文本，空白折叠 + 80 字符截断；读失败/无 user 消息 → 字段
  缺省=undefined 省略）。成本：列表构建期每会话一次 ≤64KB 读（触发面为低频事件——
  watcher 2.5s 轮询 mtime 变化 / session_reset / session_name / external_change）；
  降级路径 = 尾读异常静默省略字段（行渲染缺省不造行）。池内实例内存（getUiMessages）
  仅覆盖 ≤3 活跃实例，非全集——弃用。
- **行尾 ⋯ 定夺**：Issue 行形态描述含 ⋯（Pendant 更多动作）；本仓无宿主动作通道，
  防占位不实现（条数 + ✎ 落地），留痕待后续动作通道建仓。
- **sessionsMenu.ts 拆分定夺**：**不拆**——换形后 543 行（387 → 543，+156），800 行红线
  余量 257；行结构渲染域（sessionsMenuRows.ts 候选）未达拆分判据，单文件保持（域内
  段落化：触发器/几何定位/搜索/时间分组/行构建/键盘协议/嫁接面）。split-guard 计数
  门禁随批重锚在案。
- **居中平移面定夺（收工补）**：输入卡 translateX(-50%) 不可直搬——sd-motion-in/out
  动效族 transform 声明与 translateX 同属性互斥（动画期 X 跳位）；定夺 = left 直接解析
  `calc(50% - (min(100%, var(--sd-chat-max)) - 24px) / 2)`（≡ 输入卡同值域，纯 left 面
  零 margin 裸档值哨兵冲突）。
- **行间密度微差定夺（收工补）**：Pendant .sp-main gap 2 → 归一 1px（白名单 2px 域外
  字面纪律）；分组标签 3px 10px 6px → 4px(xs) 10px 6px（裸档值清零哨兵）——两处微差
  如实留痕。
- **行级状态点/✓/相对时间次行退役**：Issue #108 翻案——运行态承载 = 行内 spinner
  （steps(36)）+ 触发器行徽标；未读承载 = 徽标实心点；当前态承载 = 选中底类（#86 语义
  保持、载体迁移）。

## §2 验证清单（含坑册① y 位置项）

- [ ] y 位置：弹层顶 = `#header` rect.bottom + 4px（inline top 断言——jsdom stub rect）
- [ ] x/宽与输入卡同公式逐项（规则源断言：同一公式字面 + 同 ICB containing block）
- [ ] 面板规格逐值：radius 12 / max-height min(360px, 100vh−64px) / 影 0 18px 48px 26%
      / overscroll contain / 高 z 档
- [ ] 入口断言 / ☰ 全仓零残留 / 键盘四向 / 徽标 / 重命名 / 搜索过滤 / 协议字段级增量
      （protocol-members 计数门禁保持 34/30/63 绿）

## §3 交付证据（收工回填）

- （待回填：新例数 / 变异红数 / 门禁数字 / 写域清单 / 断点残留）
