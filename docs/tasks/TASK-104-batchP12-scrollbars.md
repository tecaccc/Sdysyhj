# TASK-104 ｜ 批 P12：#207 全站滚动条药丸统一 + 转录悬停显形（+ P11 残差两项收口）

> 来源：Issue #207（修订版正文，REST 亲取）+ TASK-101 机制实测与 12 滚动面审计 +
> 批 P11 验收报告尾注两项残差（`docs/verification/report-batchP11-t103.md` 观察项 10
> 之 ①②）。HEAD 起点 = 4fb8e12（批 P11 收官态）。
> P-21 防撞：开工 grep 全仓「TASK-104」零命中（亲证 ✅）。

## §0 开工骨架（断点耐久——15 分钟内先落）

- **写域**（硬边界，批前亲证）：
  - 新建 `webview/styles/scrollbars.css`（跨切域模块——12 面滚动条规则单驻）；
  - `esbuild.mjs` STYLE_MODULES 列表增项（序定夺见 §2）；
  - `webview/styles/styles.css`（生成物——build 重生成，禁手改）；
  - JS 类切换接线定夺 = `webview/main/composerLayout.ts`（转录滚动 UX 同域先例，
    main.ts 净增 0——见 §2 定夺）；
  - `webview/main.ts` 仅残差②最小修 +1 行（§5-②）；
  - `test/unit/scrollbar-pill-batchP12.test.ts`（新簿）+ `test/unit/webview-split-guard.test.ts`
    （拼接算式 pin 重锚）；
  - 禁域保持：src/**、webview/render/**、messages.css/composer*.css/headerMenus.css/
    inputFace.css 零触碰（发现①红线亲证：全仓 scrollbar-width/color/::-webkit-scrollbar
    批前零命中——既有模块无两路线混设，无需清零动作）。
- **红先义务**（先写测试跑红留痕，再实现）：
  - ①全局药丸规则锚（6px/border/padding-box/三档色/button 部件归零）→ 红；
  - ②sb-show 类切换三态（jsdom 事件驱动：未悬停无类 → mouseenter 加类 → mouseleave 摘类）
    → 红；
  - ③残差②目标胶囊即时重聚（run 中 model_info 后达）→ 红。
- **P-10 变异计划**（≥3 向，/tmp 备份→变异→build→定向跑红→还原 sha256 核证）：
  - 变异① 摘全局 6px 药丸规则；变异② 摘 sb-show 类切换接线；变异③ 摘 scrollbar-gutter:stable
    （gutter 回归红）。
- **门禁目标**：typecheck 0 / build / verify:unit（基线 122 文件 1674 例 + 新例）/
  verify:integration（48 例）。
- **状态**：✅ 已交付终态（§3~§6 回填）。

## §1 机制与发现（TASK-101 实测入册，防回潮锚）

- **发现①（互斥红线）**：Chromium 标准属性 `scrollbar-width/color` 非 auto 值按元素禁用
  webkit 自定义——任何元素不得混设两路线。本批落法：`scrollbar-width: thin` 仅驻
  `@supports not selector(::-webkit-scrollbar)` 分支（Chromium 恒假不入层叠；Firefox 分支
  webkit 规则恒不解析）——按环境互斥，零混设元素。
- **发现②（伪元素不随宿主 :hover 重算）**：webkit 伪元素样式不随宿主 `:hover` 状态重算
  ——静默/显形必须走类切换。
- **发现③（纯 CSS :hover 正向亦失效）**：`el:hover::-webkit-scrollbar-thumb` 同样不重算
  （TASK-101 §0 双实验双向失效入册）——JS 类切换 = 悬停显形唯一可行机制（Demo 实测加类
  318 亮像素显形 / 摘类归零）。
- 三发现落点：`test/unit/scrollbar-pill-batchP12.test.ts` 头注（规范注记面）+ scrollbars.css
  模块头「发现①/②/③」字面注记锚（摘注即红）+ 互斥扫描锄（scrollbar-width/color 唯一
  出现区 = 兜底分支）+ 回头路锄（规则面 `:hover::-webkit-scrollbar-thumb` 形态零出现）。

## §2 模块与接线定夺（留痕）

- **CSS 模块序**：`scrollbars.css` 拼接尾位（inputFace.css 之后）——理由：跨切全局收尾层
  语义（层叠序最末 = 最终覆盖权兜底）；本模块规则面与各域规则零同选择器交叠（#app-shell
  专属规则走 ID 特异度恒胜，与序无关），尾位零层叠风险。
- **JS 接线定夺**：sb-show 类切换接线归 `composerLayout.ts` 新增 ⑦ 域（转录滚动 UX 同域
  ——③跳底钮先例：shellScrollEl 既有 scroll 监听驻该域；模块头职责清单同步增 ⑦ 行）；
  main.ts 该面净增 **0**（净增 ≤0 红线达成，留痕本节）。main.ts 全批唯一增量 = 残差②
  收口 +1 行（§5-②）。
- **cssRule 判据面口径修正（本批发现）**：#app-shell 规则块内注释含 `scrollbar-gutter:stable`
  字面——raw 文本匹配下「规则删而注释存」假绿（变异③实测咬出）；本簿全簿 + composer-float
  gutter 锚改锄剥注释规则本体面（layout-chain-guard 既有口径对齐）。

## §3 实现

- **`webview/styles/scrollbars.css`（新建 102 行）**：
  - 全局药丸：`::-webkit-scrollbar` 6px 双轴占宽（选择器零元素前缀 = 12 面天然覆盖）；
    track/corner 透明；button 部件 `display:none`+零占位（验收 6 规则锚）；thumb 三档色
    （`color-mix(in srgb, var(--sd-fg) 26%/44%/58%, transparent)`）+ `border:1px solid
    transparent` + `background-clip:padding-box`（inset 描边）+ `border-radius:999px`。
  - 转录悬停显形：`#app-shell::-webkit-scrollbar-thumb` 默认 `background:transparent`
    （几何/泳道/可拖拽保持）；`#app-shell.sb-show::-webkit-scrollbar-thumb` 三档色（26%
    + hover 44% + active 58%——ID+类特异度显式齐备，全局 thumb:hover 于此面特异度不足）。
  - Firefox 兜底：`@supports not selector(::-webkit-scrollbar) { * { scrollbar-width:thin } }`
    （发现①互斥落法）。
  - 纪律：issue 号裸号书写（零裸色扫描段规避三位 hex 误伤——toolcardsTyped 段以降先例）；
    零 hex 色值/零 --vscode- 直引（design-tokens 组件规则域扫描通过）。
- **`esbuild.mjs`**：STYLE_MODULES 增 `"webview/styles/scrollbars.css"`（尾位）；「域模块
  11 件」注记重锚 12 件（增项归因注记在位）。
- **`webview/main/composerLayout.ts`（206 → 219 行）**：⑦ 域 = mouseenter 加 sb-show /
  mouseleave 摘（各 1 行监听 + 机制留痕注记；split-guard 不入算式——新功能域非纯搬迁
  先例口径）。
- **`webview/main.ts`（2927 → 2928 行）**：`refreshHeader`（model_info 权威路径）增
  `updateComposerRunVisuals();` 1 行（残差②收口——既有 import 消费链零新增）。
- **`webview/styles/styles.css`**：build 重生成（4346 → 4448 行 = +102 模块拼接）。
- **发现①红线亲证**：批前全仓 grep `scrollbar-width|scrollbar-color|::-webkit-scrollbar`
  零命中（仅 headerMenus `scrollbar-gutter: stable` 两处语义保持）——既有模块无需清零，
  处置 = 零动作留痕；批后单驻守卫入测试（11 模块零 scrollbar 规则断言）。

## §4 测试与门禁

- **新簿** `test/unit/scrollbar-pill-batchP12.test.ts`（13 例）：① 全局药丸四例（6px 双轴/
  透明轨道/三档色+inset 描边/button 部件归零）；② 覆盖论证三例（10 独立选择器滚动前提 +
  toolcard-args/output 共享组块锚 / 发现①互斥扫描[scrollbar-width/color 唯一出现区 =
  兜底分支] / 11 模块单驻守卫 + scrollbars 模块本体 + 三发现注记锚）；③ 转录三态三例
  （默认透明→类下三档色规则锚 + 回头路锄 / mouseenter/mouseleave 事件驱动三态 / 接线源锚）；
  ④ gutter 回归两例（#app-shell 原值在位[剥注释面] + 跨切模块零 gutter 声明）；⑤ 残差②
  一例（starting 胶囊隐 → model_info 即时重聚 → idle 复位）。挂载口径 = composer-float
  同链（真实 getHtml 模板 + webview/main 直载）。
- **红先留痕**：实现前跑红 **11 红 / 2 绿**（2 绿 = 逐面滚动前提 + gutter 原值——既有
  回归面基线即绿，自洽）；实现后 13/13 绿。
- **P-10 变异（三向，/tmp 备份→变异→build→定向跑→还原；每向还原后 sha256 五文件核证
  通过：scrollbars.css/composerLayout.ts/headerMenus.css/styles.css/media/main.css）**：
  - 变异①「摘全局 6px 药丸」= scrollbars.css `::-webkit-scrollbar` 摘 width/height 声明 +
    build → 本簿红 ×1（6px 双轴占宽锚）；
  - 变异②「摘 sb-show 接线」= composerLayout 摘 mouseenter/mouseleave 两行 → 红 ×2
    （三态事件驱动 + 接线源锚）；
  - 变异③「摘 gutter」= headerMenus #app-shell 摘 `scrollbar-gutter: stable` + build →
    红 ×4（layout-chain ① + inline-code-overflow ① + composer-float ②[改锄后咬合] + 本簿
    ④ gutter 回归）——变异中咬出 cssRule 注释面假绿缺陷（§2），改锄后复跑咬合确认。
- **门禁数字**：typecheck **0 错**；build ✅（styles.css 4448 / media 同步再生成）；
  verify:unit **123 文件 1687 例全绿**（基线 122/1674 + 新簿 1 文件 13 例）；verify:
  integration **8 文件 48 例全绿**（已知预存 flake 签名本轮零出现——与 r49 核验环境
  零出现同口径，无需四判据定性）。
- **重锚面**：split-guard（MAIN_TS_LINES 2927→2928 / EXPECTED_SPLIT_TOTAL_LINES 5859→5860 /
  STYLE_MODULES_PINNED 增 scrollbars.css 102 / ORIGINAL_STYLES_CSS_LINES 4346→4448）；
  control-shape-unify-batchP1 + visual-spacing 的 999px 药丸 census 5→6（thumb 药丸入族
  归因）；composer-float gutter 锚剥注释改锄（§2）。
- **MANUAL 项（jsdom 无渲染留痕）**：真机三态亮像素扫描（验收 2 像素级口径——TASK-097/
  101 方法）；6px 占宽/药丸形态/按钮组零渲染真机复核；自定义 webkit 滚动条在 overlay
  环境（macOS 默认）是否转 inline 渲染（gutter 占位行为面——影响 §5-① 剩余 3px 的
  环境分布，非 Chromium 桌面经典环境结论不受影响）。

## §5 P11 残差两项处置（随批收口口径）

- **①scrollbar 半沟槽 ~7.5px**（r49 尾注：scrollbar-gutter:stable 经典滚动条环境下视口居中
  与消息列中心错位 ~7.5px；overlay 环境零错位）：**部分收口 + 登记接受残差移交**——本批
  全局药丸落地后泳道宽 15px 级（原生经典）→ 6px（自定义 webkit），错位随泳道半宽收敛
  ~7.5px → **~3px**。剩余 ~3px = gutter 语义结构性下限（内容盒中心[让位 gutter] 与 ICB
  视口中心[204 已定 left:50% 口径] 的固有差；CSS 无「gutter 有无」探测通道——overlay/经典
  环境不可条件分支）。进一步收口需翻 204 居中口径（已定口径不动）→ **不适用**，登记为
  接受残差移交（低于感知阈 3px；真机像素复核 = MANUAL 项）。
- **②进度行目标胶囊弱时效**（setRunState 单点重聚——model_info 运行中后达，胶囊迟至下
  一 run_state 才显模型名）：属作曲域（composerLayout ④ 进度行）时效问题 → **最小修已
  落**：`refreshHeader`（model_info 权威路径）增 `updateComposerRunVisuals()` 调用一行
  （main.ts +1，§3）——胶囊随 model_info 即时重聚；jsdom 事件驱动断言红先咬合（§4）。

## §6 终态清单与数字

- **写域对账（8 改 3 新增，git status 亲证；.gitignore M 态为批前预存零触碰）**：
  - 新建：`webview/styles/scrollbars.css`（102 行）、`test/unit/scrollbar-pill-batchP12.test.ts`
    （13 例）、`docs/tasks/TASK-104-batchP12-scrollbars.md`（本单）；
  - 修改：`esbuild.mjs`（列表增项+注记重锚）、`webview/styles/styles.css`（生成物 +102）、
    `webview/main/composerLayout.ts`（+13：⑦ 域接线 + 头注）、`webview/main.ts`（+1：残差②）、
    `test/unit/webview-split-guard.test.ts`（pin 重锚×4 面）、`test/unit/control-shape-unify-batchP1.test.ts`
    （census 5→6）、`test/unit/visual-spacing.test.ts`（census 5→6）、
    `test/unit/composer-float-batchP11.test.ts`（gutter 锚剥注释改锄）。
  - 禁域零触碰：src/**、webview/render/**、messages.css/composer*.css/headerMenus.css/
    inputFace.css（git status 佐证）。
- **数字**：单元 123 文件 1687 例全绿（+1 文件 +13 例）；集成 48/48；typecheck 0；红先
  11 红；变异三向红 ×1/×2/×4；还原 sha256 五文件核证通过；main.ts 2928（207 主面净增 0，
  残差② +1）；styles.css 4448（+102）；模块族 11 → 12。
- **断点**：无（90 分钟窗口内交付；真机像素面 = MANUAL 项移交，§4 末段）。
