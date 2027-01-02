# TASK-114 ｜ 批 P21：#224 滚动条双轨化 + 滚动活动显形（队列收官件）

> 来源：Issue #224 双轨版正文（REST 亲取——匿名 curl，仓库公开零凭证）+ 工程札记 002
> （口径与三条技术机制——本地规范只读参照）+ 批 P12 形态基座（Issue 207/TASK-104）。
> HEAD 起点 = e6c7aaf（批 P20 收官态）。
> P-21 防撞：开工 grep 全仓「TASK-114」零命中（亲证 ✅）。

## §0 开工骨架（断点耐久）

- **写域**（硬边界，批前亲证）：
  - `webview/styles/scrollbars.css`（双轨重构主体——标准属性基座 + 主题色档三板块 +
    sb-show 双轨显形 + 兜底分支退役）；
  - `webview/main/composerLayout.ts`（⑦ 域触发源换轨：悬停接线退役 → document 级
    scroll capture + 共享 idle 定时器）；
  - `webview/styles/styles.css`（生成物——build 重生成，禁手编）；
  - `test/unit/scrollbar-dualroute-batchP21.test.ts`（新簿：computed 样式矩阵 + 主题
    联动 + webkit 轨同步 + 滚动活动行为族）/ `test/unit/scrollbar-pill-batchP12.test.ts`
    （既有族改锚）/ `test/unit/webview-split-guard.test.ts`（行数 pin 重锚）；
  - `docs/tasks/TASK-114-batchP21-dualroute.md`（本件）；
  - **零触碰亲证**：tokens.css（调色板单驻定夺见 §2——未启用写域）、src/**、
    webview/main.ts、webview/render/**、esbuild.mjs（无新 CSS 模块，STYLE_MODULES
    12 件不变）、demo/**、其余 11 样式模块、其余测试簿。
- **红先义务**（先写测试跑红留痕，再实现——红面如实）：
  - ① 12 面默认 scrollbar-color 透明对 + sb-show 类下非透明 + @supports 兜底分支
    退役锄 → 红（新簿 13/14 红）；
  - ② 悬停未滚动不加类 + 滚动事件加类 → 红（触发行为族全红——修前 mouseenter
    显形形态）；既有簿改锚 5/13 红（改锚断言）+ 8 例未触碰面保持绿（形态/gutter/
    残差零回退先证）；
  - **如实留痕（宽面断言非红先）**：全局 scrollbar-width = thin 在 jsdom 修前经
    @supports 兜底分支已计算为 thin（jsdom 判 `@supports not selector(::-webkit-
    scrollbar)` 为真——开工前 node 探针亲证），故宽面 computed 断言为回归/变异锚
    （变异①摘基座即红——实测 5 红含 thin 断言）而非红先锚；宽度基座红先面由
    兜底分支退役锄 + 透明对断言承载。
- **P-10 变异计划**（≥3 向，/tmp 备份→变异→build→定向跑红→还原 sha256 核证，
  实测记录见 §4）：①摘标准基座 ②摘类切换双轨之一（标准轨）③触发源回退悬停。
- **门禁目标**：typecheck 0 / build / verify:unit（基线 131 文件 1826 例 + 新例）/
  verify:integration（9 文件 50+1）。
- **状态**：✅ 已交付终态（§1~§6 回填）。

## §1 规格与口径（Issue #224 双轨版四点——权威）

1. 静止（含悬停未滚动）不可见 / 2. 滚动时显形（静止 ~400ms 延时隐藏）/ 3. 只有滑块
   可查看 / 4. 滑块后面的框（轨道）没有 + 顶部/底部箭头没有。范围 = 全 12 滚动面统一
   （207 审计清单）。环境实证（修法定夺依据）：用户桌面 webview（VS Code 1.147）
   webkit 伪元素路线不渲染（产物 CSS 在位 12 处亲证而实机仍原生框+箭头）；参照实现
   Pendant 1.10.0（用户认可形态）实测 = webkit 规则 + 标准属性双轨落法，其转录
   静默滚动条经 `:not(:hover)` 切标准属性透明色实现显隐（**标准属性随状态实时重算
   ——纯状态切换可行**，本批显隐机制的关键实证）。

## §2 定夺留痕（四件）

- **双轨结构定夺**：标准属性（`scrollbar-width: thin` + `scrollbar-color`）自
  `@supports not selector(::-webkit-scrollbar)` 兜底分支**升全局 `*` 基座**——用户
  环境 thin 渲染无箭头无框（框/箭头即刻消除，验收 2）；发现①互斥红线随之**重释**：
  原 P12 落法（thin 仅驻兜底分支保 Chromium webkit 激活）的环境前提被用户环境实证
  推翻（webkit 伪元素不渲染），双轨版将互斥升为**按环境正向路由**（Chromium 两路线
  同设 → 标准路线接管 webkit 失活——形态退 thin 为环境差异接受面；Safari 类引擎
  标准属性不解析 → webkit 6px 药丸路线接管）。`@supports not` 兜底分支**退役**
  （Firefox 由全局基座直覆盖——分支语义被基座吸收；分支回潮即红锄驻两簿）。
  webkit 药丸规则全量保持（6px/透明轨道/corner/button 归零/inset 描边/全圆角/
  三档色——静态形态口径 1.2 节零改动面）。
- **主题色档定夺**：标准轨色源不写 color-mix（scrollbar-color 支持先于 color-mix
  的引擎——Firefox 64~112——色值解析失败即弃 → `auto` 原生色常显，静止隐藏口径破）；
  落 **static 派生色 + CSS 变量间接**（var 替换后纯色值处处可解析）：`--sd-scrollbar-
  thumb` 三板块 = 浅/深主题各一档中性灰（:root 浅档 `rgba(59,59,59,0.26)` ≈ fg
  26% 档 / `body.vscode-dark` 深档 `rgba(204,204,204,0.26)` /
  `body.vscode-high-contrast` 提亮档 `rgba(230,230,230,0.58)` ≈ active 58% 档——黑底
  26% 不可辨识，syntaxTheme 高对比度提亮同思路）。26% alpha 保持 = 与 webkit 轨
  color-mix 26% 档同视感（随实际底色合成）。**调色板单驻 scrollbars.css**（12 面
  滚动条域内聚——未启用 tokens.css 写域；tokens.css :root + body.vscode-* 为裸色
  唯一合法区的字面纪律由 rgba 字面（非 hex）+ design-tokens tokenZones 首匹配序
  （syntaxTheme 块先于本模块拼接序）双向保持绿灯——如需迁移 tokens.css 须同步
  design-tokens tokenZones 提取序，留痕防后人盲迁）；消费单源 = `.sb-show` 标准
  轨显形规则。
- **显隐机制定夺（双轨同改）**：类名沿用 `sb-show`（**语义随触发源换轨**：悬停
  显形 → 滚动活动显形——断言改锚非改名，最小变更面）。标准轨：默认
  `scrollbar-color: transparent transparent`（静止隐身）→ 类下
  `var(--sd-scrollbar-thumb) transparent`（显形）——实时重算（Pendant 先例）；
  `*` 直设同时阻断继承外溢（父面显形不外溢后代滚动面）。webkit 轨：默认 thumb
  `background: transparent`（#app-shell 专属隐身规则退役，升全局 12 面）→ 类下
  三档色（26%/44%[hover]/58%[active]——发现②③：webkit 轨重算唯类切换可行）。
  **触发接线定夺**：归 composerLayout.ts ⑦ 域（现有 sb-show 接线域 + 跳底钮
  scroll 监听先例；未开新模块——新模块需 main.ts import 面，禁域冲突，弃）：document
  级 scroll capture 单监听（scroll 事件不冒泡可捕获——滚动元素定位 → 目标面类切换
  单源）+ 共享 ~400ms idle 定时器（`SB_IDLE_HIDE_MS` 单源——免 12 面各自定时器，
  工程札记 002 机制条目）；`e.target instanceof HTMLElement` 守卫（document 级滚动
  不入 12 面口径）。原 mouseenter/mouseleave 接线退役（#207 评审期悬停口径废止
  ——演进链见札记 002 §3，防回潮锄驻双簿）。composerLayout 净增 +12 行（净增 ≤0
  优先未达——机制三件[capture 守卫/目标面切换/idle 定时器]最小完备面，诚实留痕；
  main.ts 净增 0 保持）。
- **sb-show 面上行为语义**：单目标面（后滚面即摘前滚面类——共享单定时器语义的自然
  形）；同面续滚刷新 idle 窗（触摸板惯性滚动 debounce 自然覆盖）；idle 摘类后复滚
  再显形（态机复用）。

## §3 交付面

- `webview/styles/scrollbars.css`：双轨重构（115 行——基线 102）：模块头重写（双轨
  定夺 + 发现①重释 + 触发演进链 + 主题色档定夺；发现①②③注记锚与 issue 号裸号
  口径保持）+ 主题色档三板块 + 标准基座（`*`）+ `.sb-show` 标准轨显形 + webkit 药丸
  规则（默认 thumb 透明 + `.sb-show` 类下三档）+ `@supports not` 兜底分支退役。
- `webview/main/composerLayout.ts`：⑦ 域触发源换轨（mouseenter/leave 两行退役 →
  document scroll capture + 共享 idle 定时器 ~30 行含注记；模块头 ⑦ 行同步）。
- `webview/styles/styles.css`：build 重生成（4619 → 4632 行）。
- `test/unit/scrollbar-dualroute-batchP21.test.ts`（新簿 14 例）：① 基座规则锚 +
  computed 矩阵（12 面 thin / 默认透明对 / 类下主题色对/摘类复隐）+ 兜底分支退役锄；
  ② 主题色档三板块锚 + body 主题类切换实时重算（jsdom 联动三态）；③ webkit 轨
  类切换同步（.sb-show 单类源三档锚 + :hover 直联回头路锄）；④ 滚动活动行为族
  （静止含悬停不可见 / 滚动显形 / ~400ms 隐藏 / 目标面切换单源 / 续滚刷新 / 态机
  复用 / 接线源锚 + 悬停接线退役锄；fake timers + 状态隔离 beforeEach）。
- `test/unit/scrollbar-pill-batchP12.test.ts`（改锚 5 例——既有族零回退）：① thumb
  默认透明 + 三档色移 .sb-show；② 发现①互斥双轨重锚（基座单驻 + 兜底退役锄）；
  ③ 规则锚全局化 + 三态触发源换轨（悬停未滚动不加类红锚）+ 接线源锚改锚；④⑤
  gutter/残差零触碰。头注改锚留痕 + 变异计划重锚。
- `test/unit/webview-split-guard.test.ts`：行数 pin 重锚（scrollbars 102→115 /
  styles 总 4619→4632；tokens.css 346 不动——调色板单驻定夺 §2）。

## §4 P-10 变异实测（≥3 向——/tmp 备份→变异→build→定向跑红→还原 sha256 核证）

- **变异①「摘标准基座」**（scrollbars.css 删 `*` 基座块 → build）：
  **红 5 例**（基座规则锚 / 全局 thin / 12 面默认透明对 / sb-show 摘类复隐默认值
  断言 / 既有簿互斥重锚）；还原 sha256 核证 f4b1e1b0…＝f4b1e1b0…（逐字节）→ 复绿
  27/27。
- **变异②「摘类切换双轨之一」**（删 `.sb-show` 标准轨规则——webkit 轨保）：
  **红 4+1 例**（基座锚 .sb-show 断言 / 类下主题色对 computed / 主题档三板块锚 /
  body 主题联动 computed + 既有簿互斥锚——轨同步断裂信号：webkit 轨在而标准轨
  断即红，反向摘 webkit 轨由 ③ 三档锚对称咬合）；变异中实测暴露测试序污染
  （断言中断残留 sb-show 类）→ 加固 ④ beforeEach 状态隔离（querySelectorAll 清
  类 + 主题类清零——断言自身状态转移零影响）后复测红面收敛为本质红；还原
  sha256 核证 → 复绿 27/27。
- **变异③「触发源回退悬停」**（composerLayout scroll capture 换回 mouseenter/
  mouseleave）: **红 8 例**（悬停未滚动不加类双簿红锚 / 滚动事件加类族 4 例 /
  接线源锚双簿——document scroll capture 缺席 + mouseenter 存在即红）；JS 单面
  变异免 build；还原 sha256 核证 aa49f919…＝aa49f919…（逐字节）→ 复绿 27/27。
- 变异载体均 /tmp（/tmp/task114-mut/）零仓库污染；含 CSS 变异均重跑 build 后定向
  跑（生成物新鲜度双锁由 split-guard ③ 兜底）。

## §5 验收对照（Issue #224 四条）

1. **12 面静止（含悬停未滚动）不可见 / 滚动显形 / 停止 ~400ms 隐藏**：新簿 ④ 行为
   族 6 例（capture 通道 dispatch + fake timers——红先面：修前悬停显形/常显形态
   均先红留痕 §0）；真机像素面 = MANUAL 项（jsdom 无渲染引擎——P12 口径延续）。
2. **无箭头无框（标准轨基线）**：computed 矩阵（12 面 + 无关元素 thin 非 auto +
   默认透明对 + 类下非透明）+ 兜底分支退役锄（jsdom 计算样式断言——任务单口径）。
3. **三档色联动（标准轨三态 + webkit 轨同步）**：标准轨（透明对 → 主题色对 →
   透明对 + 主题类三档实时重算）+ webkit 轨（.sb-show 类下 26/44/58 三档锚——同
   sb-show 单类源，变异②咬合）；标准轨 hover/active 分档不可表达（scrollbar-color
   无伪元素状态）——webkit 轨独有细描面，环境差异接受（同「形态退 thin」口径）。
4. **既有 scrollbar-pill 测试族零回退**：13/13 绿（改锚 5 例留痕 §3——sb-show
   语义随触发源换轨；形态面 8 例零触碰保持）。

## §6 门禁与收官数字

- typecheck：**0 错误**；build：**通过**（styles.css 4632 行 / media 双产物）；
- verify:unit：**132 文件 1840 例全绿**（基线 131 文件 1826 例 + 新簿 1 文件
  14 例——零回退）；verify:integration：**9 文件 50 过 + 1 skipped**（基线持平，
  本轮零 flake——四判据定性未触发）；
- 写域清单（全部落盘）：scrollbars.css / composerLayout.ts / styles.css（生成）/
  scrollbar-dualroute-batchP21.test.ts / scrollbar-pill-batchP12.test.ts /
  webview-split-guard.test.ts / 本件；禁域零触碰（git 零写——工作区留态收官）。
- 断点：无（窗口内收官）。遗留观察项（非本批范围）：真机像素验收（MANUAL——
  用户环境实测回路：双轨基座下框/箭头消除 + 滚动活动显隐时序体感）；若后续将
  `--sd-scrollbar-thumb` 调色板迁 tokens.css，须同步 design-tokens tokenZones 提取
  序（§2 留痕）。
