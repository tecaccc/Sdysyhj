# TASK-106 ｜ 微批 #212：消息正文/输入区两侧对齐修正（双因叠加，fresh context）

> 来源：Issue #212（消息正文与输入区两侧未对齐——居中基准不一致[滚动条空间] + 正文块内距
> 缺失双因叠加；2027-01-01 建号在案，立项评论亲读）。**Issue #212 正文为权威规格**（GET
> 复核全文亲证：双因定位/两式口径/验收五条/关联 #207/#204）。
> 执行：研发 Agent（fresh context，微批快验通道——#118/#119/#203 先例同构：预算 45 分钟 +
> 亲复跑 + 变异；无 git commit；无平台写操作；禁 CPU 压力 worker）。
> 门禁全绿亲跑：tsc ✅ / build ✅ / verify:unit **125 文件 1726 例**（基线 124 文件 1713 例 +
> 本单新增 align-micro212.test.ts 13 例[1713+13=1726]；既有三簿 3 例 212 重锚为改锚不增例）/
> verify:integration **8 文件 48 例**；P-10 变异三针**红 5 / 文件红 / 红 4**（/tmp 备份→变异→
> build→定向跑→还原，sha256 前后核证 restored-OK，§6 留痕）。

## §0 编号与写域亲证

**编号防撞亲证（开工时点）**：`grep -rn "TASK-106" 全仓`（排除 node_modules/dist/.git）=
**0 命中** 亲证 ✅（ls docs/tasks 尾序 TASK-105 在库，106 空号可用）。

**写域亲证（收工时点）**：`git status --short` = **6 改 + 1 新建 = 7 文件**：
`webview/styles/composer.css`（#input-area 居中基准补偿——双因之一）✅ /
`webview/styles/messages.css`（.message-assistant .message-body 内距补课——双因之二）✅ /
`webview/styles/styles.css`（**生成物**——esbuild 拼接管线重跑产物，禁手改口径；split-guard
③ 新鲜度锚在位）✅ / `test/unit/align-micro212.test.ts`（新建验收簿 13 例）✅ /
`test/unit/composer-float-batchP11.test.ts` + `test/unit/layout-chain-guard.test.ts` +
`test/unit/sessionlist-entry-batchP13.test.ts`（三簿 left 锚 212 重锚——语义不放宽，形态
锚升级为补偿式 + bare 50% 回退锄）✅ / `test/unit/webview-split-guard.test.ts`（模块行数
重锚 675/798/4628）✅ / `docs/tasks/TASK-106-micro212-align.md`（本单）✅。
**写域与派发令完全一致**（tokens.css/headerMenus.css 未触碰——补偿 token 定夺驻
composer.css 模块内局部，见 §2）。**无 git commit/tag/stash/branch 写操作**（只读 git
status/diff 用于自检）；**无平台写操作**（GitHub 通道仅 GET #212 复核）。

## §1 双因修向与落点（Issue #212 正文权威）

| 因（正文定位） | 落点（文件:行） | 修向 + 研发定夺留痕 |
|---|---|---|
| ① 居中基准不一致（卡中心恒右偏滚动条宽之半） | `webview/styles/composer.css:30-33`（#input-area 规则） | left 基准补偿：`--sd-sb-center-comp: 3px`（规则内局部 token）+ `left: calc(50% - var(--sd-sb-center-comp))`；transform `translateX(-50%)` 相对卡自身宽解析、与 left 基准正交，**居中平移机制单源保持**（entered 终态 translate(-50%,0) 原值）。补偿量 = 常驻滚动条宽之半（scrollbars.css 全局药丸 6px 单源字面之半；Chromium webview 自定义滚动条宽即本仓字面，不依赖不可靠 UA 滚动条宽变量——任务书口径注记兑现）。§2 留 a/b 定夺。 |
| ② 正文块内距缺失（文本有效宽差、宽内容全宽显形） | `webview/styles/messages.css:203-206` | `.message-assistant .message-body` 增 `padding: 0 14px`（与 `.message-user .message-body` 水平 14px 同口径——#D-10 定宽方案内距补课；Issue 正文「左右各 14px 口径」字面）。全局 border-box 下 `width: 100%` 盒宽不变、内容区两侧收口 14px。 |
| ③ 定宽内容自然收口 | 零逐元素改 | code 块（`.md pre.code-block`）/工具卡（`.toolcard`）/md 表格（`width:100%`）随 body 内容区自然收口——收口 = padding 机制（声明级继承），零负 margin 补丁、零逐元素改（align-micro212 ③ 断言锚）。 |

## §2 基准方案定夺（a 采纳 / b 弃选——留痕）

**a 采纳（最小修）**：`left: calc(50% - var(--sd-sb-center-comp))`——单声明 + 单 token，
ICB 锚定结构（#204「absolute 恒锚视口底不随流滚走」论证本体：零 position 链
#chat-main/#app-shell/body 前提）**零触碰** → #204 r49 论证前提无需重评（任务书「若改流内
需复核 ICB 论证前提」的分支不触发）；absolute 随流滚动问题（#204 当年论证对象）同样不
复活。补偿量口径：任务书「滚动条宽 UA 变量不可靠」成立——但本 webview（VS Code
Chromium）滚动条渲染被 scrollbars.css 全局药丸自定义接管，**常驻滚动条宽 = 本仓 6px 单源
字面**（scrollbar-gutter:stable 泳道宽 = 实际滚动条宽），故补偿 = 3px 为可算术锚定字面；
测试侧 `2×comp = 药丸宽` 精确锚防两字面漂移（align-micro212 ①）。

**b 弃选（流内方案）**：#input-area 改流内底部锚定或 wrapper 承担 margin auto 定宽——需
拆 absolute 锚定（#204 悬浮卡化翻案 #115 的本体面），重评「恒锚视口底」诉求的承载
（sticky/fixed 二次方案），且 #sessions-menu（批 P13 fixed ICB 同公式域）等共构面连带
重锚——重构面远超微批 45 分钟预算与单件范围；a 已达成基准统一目标。**b 弃选留痕**，
后续若流内化诉求再现（如多卡悬浮族）再立项。

**补偿 token 驻地定夺**：`--sd-sb-center-comp` 定义于 composer.css #input-area 规则内
（模块内局部 token）而非 tokens.css :root——①写域定夺（本单写域不含 tokens.css）；
②消费面恰一处（left calc），局部 token 即单源概念载体（可 grep）；③不入 :root 全局面
零扰动 token 族单点定义守卫（design-tokens/visual-spacing 计数面零触碰）。align-micro212
⑤ 断言单点定义/单点消费/tokens.css 零入册。

## §3 ②/③ 两式算术口径（832px 同值——诚实条款注记）

验收 ②（三面文本有效宽同值 832px）与 ③（左缘对齐）采用 **Issue #212 正文两式原口径**：

- 输入面：`卡宽 − 卡内距 − 输入域内距` = 876−24−12−8 = **832**（--sd-chat-max 876 /
  卡让位 24[composer #input-area width calc] / 卡内距 6×2[.input-shell padding] /
  输入域内距 4×2[#input padding → --sd-space-xs]）；
- 正文面：`内容列宽 − 消息区水平内距 − 正文块内距` = 876−16−28 = **832**（#messages
  padding → --sd-gap 8×2 / 正文块 14×2[212 补课]）；
- 气泡面：水平内距 14px 同口径（.message-user/.message-assistant 同字面——shrink-to-fit
  气泡文本宽随内容，口径对齐承载「同值」语义的口径维度）；
- ③ 左缘同基：正文 inset（8+14=22）= 输入 inset（卡位差 12 + 卡内距 6 + 输入域 4 = 22）。

**两处模型简化（Issue 原口径，如实入册）**：① #messages 水平内距按「列内收」计入正文侧
——实际 .content-col 居 #messages padding 内侧（列宽 876 已含让位，正文文本实宽
876−28=848）；② 卡面 1px 透明描边槽（#205 盒稳定槽，实占布局 2px）不计入输入侧——
输入文本实宽 852−12−2−8=830。**真机渲染两式残差 = 9px/侧（对称）**：jsdom 无布局引擎
不可见（任务书口径「断言用 CSS 口径算术,真机观感留 MANUAL 注记」），真机观感处置 =
§5 MANUAL 面；如后续人类实测仍觉两侧不对称，建议立项复核（修法域：正文内距 23px 精确
对齐口径 vs 卡面链减 2px——届时由总调度裁决，本单不越权改 14px 字面口径）。

## §4 测试（新增 13 例 + 三簿重锚）

**新增 `test/unit/align-micro212.test.ts`（13 例，Issue 212 验收五条逐面）**：① 中心重合
≤1px（补偿形态锄 + |comp−sb/2|≤1px 数值断言 + 2×comp=6 精确构造锚 + transform/宽公式
零触碰回归）×3；② 三面文本同值 832（两式逐面字面链算术 + 气泡同口径）×3；③ 左缘同基
22=22 算术 + 真实 styles.css 注入夹具（computed padding 14px×2/width 100%/border-box）+
定宽子元素零逐元素改锚 ×3；④ #207 回归（gutter/overflow/100vh 三件套 + 6px 药丸原值）×2；
⑤ token 单源（--sd-chat-max 单点定义+三面消费；--sd-sb-center-comp 单点定义/单点消费/
tokens 零入册）×2。挂载口径 = layout-chain-guard ② 同链（纯 CSS 修正零 JS 面，不引
ChatPanel 装载链）。

**三簿重锚（语义不放宽——形态锚升级）**：composer-float ①（left 形态锚 → 补偿式 +
`--sd-sb-center-comp: 3px` 字面锚）/ layout-chain ①（left 锚 → 补偿式）/ sessionlist
②（输入卡 left 锚 → 补偿式 + bare 50% 回退锄；弹层保持 ICB 基准——见 §5 残差）。
断言语义 = 居中基准自 ICB 全宽改流内空间（212 口径），非放宽：bare `left: 50%` 回退在
三簿+新簿四面均为红（变异① 亲证）。

**split-guard 重锚**：composer.css 661→675（+14：212 节注释 + 局部 token + left 补偿）/
messages.css 797→798（+1：内距补课行——**模块红线 800 行近顶，详评入行内注不扩域**
[TASK-103 §0 邻域先例口径]）/ styles.css 总 4613→4628。

## §5 残差与 MANUAL 面（留痕）

- **#sessions-menu 3px 中心差（超本单写域）**：批 P13 弹层为 position:fixed ICB 全宽基准
  同公式域（headerMenus.css，不在本单写域清单）——输入卡补偿后，弹层中心与输入卡中心
  差 3px（与消息列/头部流内轴差 3px，修前即存在的面）。弹层补偿收口归后续批次裁决
  （单点修法 = .sessions-menu left 同加 `− var(--sd-sb-center-comp)`）；sessionlist ②
  已重锚留痕（宽度同公式构造面不变——同宽口径保持）。
- **真机观感 MANUAL**（#207/#208 先例口径——jsdom 无布局引擎）：① 常驻滚动条场景两中心
  线重合的像素实测；② 三面文本宽真机采样（模型两式残差 9px/侧，见 §3）；③ 展开态（代码
  块/工具卡满宽）左缘观感；④ 非 Chromium 宿主（Firefox 兜底分支 thin 滚动条）下补偿量与
  泳道宽失配面——VS Code webview 恒 Chromium，理论不可达，如实留痕。
- **正文文本有效宽 848 vs 输入 830（§3 模型残差）**：非本单可修面（14px 为 Issue 字面
  口径）；处置输入归总调度（§3 尾建议）。

## §6 P-10 变异自证（三针——≥1/因 达标；/tmp 备份→变异→build→定向跑→还原，sha256 核证）

| 变异 | 形态（回退面） | 定向跑结果 |
|---|---|---|
| MUT-1（因①·基准回退） | composer.css `left: calc(50% - var(--sd-sb-center-comp))` → `left: 50%`（摘补偿） | **红×5**（align-micro212 ①形态锄+⑤单点消费 / composer-float ① / layout-chain ① / sessionlist ②——4 文件 5 例） |
| MUT-2（因②·内距摘除） | messages.css `.message-assistant .message-body` 摘 `padding: 0 14px` 行 | **文件红**（align-micro212 模块装载即抛「padding 声明缺失（摘声明即红）」——13 例全阻断，红点路径 = ②③ 断言输入基元） |
| MUT-3（字面漂移·构造锚防漂） | `--sd-sb-center-comp: 3px` → `4px` | **红×4**（align-micro212 ①形态锚+①精确构造锚[2×comp=6]+⑤单点定义 / composer-float ① 字面锚——偏差 |4−3|=1 ≤1px 验收面宽容，精确构造锚兜底咬合） |

还原核证：`sha256sum -c` = 成功（composer.css/messages.css 双件 restored-OK）+ 全量
verify:unit 125 文件 1726 例复绿亲证 + build 重跑产物一致。

## §7 门禁全绿亲跑（批前基线 HEAD fcf4610 亲数）

| 门禁 | 批前基线（亲跑） | 批后现值（亲跑） |
|---|---|---|
| `npm run typecheck` | 绿（0 错） | 绿（0 错） |
| `npm run build` | 绿（styles.css 生成物一致） | 绿（拼接产物重生成；split-guard ③ 新鲜度锚绿） |
| `npm run verify:unit` | 124 文件 / 1713 例 | **125 文件 / 1726 例**（+1 文件 +13 例；含变异还原后全量复跑） |
| `npm run verify:integration` | 8 文件 / 48 例 | **8 文件 / 48 例**（本单纯 CSS/测试面，与集成消费链零交集——复跑全绿） |
