# TASK-051 ｜ #78~#81 模型/用量富信息四连批次（协议扩容 + 富信息行 + 明细卡 + 运行态守卫 + 用量行重排）

> 来源：TASK-048 建号四连（人类指令「模型选择和用量查询也完全照搬 pendant 的吧，主要是 UI
> 显示这部分」）；TASK-002 分诊台账 17:0x/18:1x 行——#78~#81 接续立项（0.1.24 双连后首批，
> 自主裁决授权单批交付）。四 Issue 正文 = 完整规格（REST 只读 GET 取正文——无 token 公共读、
> 零平台写操作，正文四份已通读以其为权威），同 roadmap 域按依赖序串行：#78 协议先行 →
> #79 明细卡（格式化器与 #78 共享）→ #80 挂类/守卫（同触 #input-bottom 上游 #78 行渲染）→
> #81 重排（与 #80 同批单人 P-11 声明兑现）。
> **编号取号（P-21 唯一序列义务，TASK-047/049/050 判例四连）**：立项前 `ls docs/tasks/` 亲证
> 现存最大编号 = **TASK-050**（file-menu，在册）→ 本单取 **TASK-051**（未占用、零撞号亲证：
> `grep -rn TASK-051` = 0 命中）。
> 写权限（纪律）：`webview/main.ts`、`webview/styles/styles.css`、`test/`、
> `src/panel/chatPanel.ts`、`src/panel/messages.ts`（#78/#79 协议恰按需新成员或扩容）、
> `src/bridge/piBridge.ts`（#79 captureUsage 按正文）、本任务单；**禁改 render（消息域）**、
> 禁改 `src/bridge/protocol.ts`（不在写域——见 §1-2 裁决）；不 commit；禁平台写操作；预算 90 分钟。

## 0. 权威规格 → 落地映射（四 Issue 逐项）

| Issue | 正文交付物 | 落地 |
|---|---|---|
| #78 | ModelSummary 协议扩容四字段（contextWindow/costInput/costOutput/inputs）+ chatPanel 翻译层全量透传；模型行三区（名/勾选标记、元信息 chip 组、provider 次行）；搜索域扩 inputs（image/vision/图片）；空值守卫 | messages.ts（ModelSummary +4 可选字段）+ chatPanel（request_models 映射条件携带）+ main.ts（buildItem 重构 + filterModels 匹配域 + formatPricePair）+ styles.css（chip/勾选/次行规则） |
| #79 | usage_info 增可选 `usage?: {input;output;cacheRead;cacheWrite;costInput?;costOutput?;costTotal?}`（captureUsage 全量捕获双源既有口径）；计量表点击展开卡（标题行上下文余量 + 五行明细 + 缺省静默不渲染）；键盘可达（role=dialog + aria-expanded + Esc 收起）；k/M 复用 ① 格式化器 | piBridge.ts（captureUsage 全量 + emitUsageInfo 去重扩域 + getUsageInfo + refreshHistory 重建）+ messages.ts（usage_info 扩 usage 字段 + UsageBreakdown）+ main.ts（#usage-card 手术创建 + 开合/外点/Esc/焦点 + renderUsageCard）+ styles.css（.usage-card 族） |
| #80 | running wait 态挂类（正文称「B-⑨ CSS 孤儿规则」——§1-3 亲证注记）+ 菜单内行可看不可选守卫（aria-disabled + 视觉 62% + 点击 toast、set_model 零派发）+ idle 切换回归 | main.ts（buildItem 构建挂锁 + click 前置拦截 + setRunState 在开菜单就地同步 applyModelMenuLockState）+ styles.css（[aria-disabled] 62%/default） |
| #81 | 模型钮 thinking 次文本 `· {level}`（model_info 零新协议）+ 计量表旁 45k/200k 微文本（原长句退役）+ hover 三行聚合 title（模型/thinking/会话名）+ 窄面板三成员截断 | chatPanel.ts（模板 #model-selector-thinking span）+ main.ts（refreshHeader 次文本 + 微文本对 + usageTitleText 三行 + session_name/model_info 联动重聚）+ styles.css（.model-selector-thinking ellipsis + .usage-bar min-width 24px） |
| 新增单测 | 各组按正文验收 + P-10 变异 | 5 新文件 43 例 + piBridge +7 例 + 既有断言重锚 4 处（§4）→ 裸跑 707→**757**（+50） |

## 1. 实现侧裁决留痕（自主裁决授权面；正文与写域纪律冲突处均注记）

1. **#79 正文「render/format.ts 扩展」被写域纪律否决**（禁改 render 目录）：k/M 缩写格式化
   走 main.ts 既有本地副本 `compactTokenCount`（"format.ts 不在本批写域" 注释先例 = B-⑧ 批次
   在案），#78 chip / #79 卡 / #81 微文本三消费方共享同一函数（正文「跨 Issue 共享工具函数」
   语义兑现——载体在 main.ts 而非 format.ts）。纯函数断言经 jsdom DOM 渲染面锚定。
2. **#78 cost/input 读取面走 chatPanel 本地结构性拓宽**（`RichModelInfo = ModelInfo & {cost?;input?}`）：
   `src/bridge/protocol.ts` 不在本批写域（写权限清单不含），其 ModelInfo 未镜像 pi Model 的
   cost/input 字段；RPC 数据面亲证（pi-ai types.d.ts BaseModel.cost/Model.input 模态）→ 翻译层
   本地拓宽承载全量透传，字段名与 pi 源同名对齐。protocol.ts 零触碰（git status 亲证）。
3. **#80 正文「B-⑨ CSS 孤儿规则 #model-selector.running JS 从未挂类」亲证不成立**：
   `#model-selector.running`（A-② 注释/styles.css:1034）与 `.model-menu.running`（B-⑨/
   styles.css:1842）两规则均已被 setRunState 挂类（main.ts 674/676 行），composer-batch-a
   A-②/webview-batch-b B-⑨ 断言在案（blame 7d371c0/69973293，早于建号）。正文方案 1 的实际
   增量 = 方案 2 菜单内行守卫；挂类联动随本批回归锚再钉（model-menu-guard.test.ts ① 组）。
   该失实面推断源于建号时对旧快照的引用，不影响交付物 ②③④ 兑现。
4. **#79 「上一轮速度：状态行拼段保留或随卡迁移，二选一」→ 选保留**（A-④ 既有交付面零
   回退：composer-batch-a A-④ 断言不动；卡内新增同值聚合行——双展示面零互斥）。
5. **#81 「原长句文本退役」落地口径**：可见文本只剩微文本对 `45k/200k`（原
   `formatContextUsage` 长句 + `.usage-remaining`「剩 190k」双双退役）；余量/百分比收敛入
   `aria-valuetext`（`45k / 200k (23%) · 剩 155k`，无障碍面保留全量描述——A-③ aria 断言
   零改动）+ 填充条三档变色 + 信息卡标题行（#79）三载体。composer-batch-a A-③ 两处文本断言
   重锚（§4），role=meter/aria-valuenow/三档变色零改动。
6. **窗口未知微文本 `?` 占位**（`45k/?`）：正文未覆盖 totalTokens 有而 contextWindow 无的
   边界；`—`（无 tokens）承袭 A-③ 占位，`?` 表「窗口未知」（不杜撰缩写）。
7. **#78 次行 desc 内容**：正文「次行：provider（muted 小字）」逐字落地 provider 前置；
   既有 name/reasoning 简注随行保留（B-⑨ 交付面信息密度不回退——正文未令其退役）。
   模型名元素保持 `provider/id` 标签（B-⑨ 既有断言锚 + 搜索域依赖）。
8. **#79 卡位置/DOM**：`#usage-card` 手术创建追加 `#input-bottom` 末位（绝对定位殿后，
   model-menu 同口径弹层锚——不参与行内序）；B-⑧ 压缩钮冻结位不动（#79 边界「不动 compact
   按钮」——usage 与 spacer 之间既有位保持，webview-batch-b 断言零改）。
9. **#80 在开菜单行锁定就地同步**（不重渲染）：run_state 翻转时若菜单在开，逐行更新
   aria-disabled/锁定类（防搜索框焦点丢失——renderModelMenu 全量重建会替换焦点元素）；
   行构建（buildItem）与翻转两挂点同源，点击拦截权威在 click 守卫（运行时判定）。
10. **信息卡无 usage 注记行**（旧宿主路径正文未明）：卡仍可展开（标题行照常）+ 一行
    「本条消息无明细（旧 pi 未上报四维用量）」注记——空卡零行会呈现「点了没反应」观感，
    注记行为最小可达反馈（缺省静默不渲染语义针对明细数据行）。

## 2. 协议演进（累计亲数——零新 union 成员）

- **亲数基线（本批前）**：HostToWebview **28** 成员 / WebviewToHost **25** 成员（53 union
  kinds；TASK-050 file_list/file_list_request 后口径）——本批后 grep 亲数 28/25 不变（零新
  成员、零删除、零触碰既有成员）。
- **增量 = 恰两处成员扩字段（非新 union 成员，先例 config.pinnedModels/file_ref.source）**：
  - `ModelSummary` +4 可选字段：`contextWindow?: number` / `costInput?: number` /
    `costOutput?: number` / `inputs?: string[]`（#78 正文字段名逐字）；
  - `usage_info` +1 可选字段 `usage?: UsageBreakdown`（#79 正文逐字）；新增导出接口
    `UsageBreakdown`（input/output/cacheRead/cacheWrite 四维必选 + costInput/costOutput/
    costTotal 三维可选——pi Usage.cost 扁平化映射）。
- **桥侧快照面扩容**（piBridge，非协议面）：`lastEmittedUsage` 去重快照扩 usage 域
  （usageSame 深比较）；`getUsageInfo()` 返回型扩 `usage?:`（chatPanel ready spread 透传
  零改动——host-models-rich ② 断言）。
- **翻译层丢弃面拔除亲证**：chatPanel request_models 四字段条件携带（缺省静默不携带——
  旧 pi 不发 → webview chip 零渲染）；piBridge captureUsage 四维门槛（缺任 → null →
  usage 字段缺省不携带，带宽面退化为既有两字段）。

## 3. 各 Issue 验收断言（新增 43+7 例分布）

- **test/unit/model-rich-row.test.ts（#78，10 例）**：三区结构/勾选标记替换 ✓ 前缀/
  chip 格式化（200k/1M/$3.00/$15.00/$0.80/$2.00/SVG 图片图标 title）✓ 缺省零 chip ✓
  搜索域（image/vision/图片/text）✓ set_model 通道回归 ✓ pin 置顶回归 ✓ CSS 契约 ✓
  协议源码锚 + union 零新成员亲数 ✓。
- **test/unit/usage-detail-card.test.ts（#79，11 例）**：点击展开/收起 + aria-expanded +
  role=dialog ✓ 外点收起（卡内/计量表豁免）✓ Esc 收起 + 焦点归位 ✓ 全字段五行明细
  （12.3k/4.5k、8.1k/0、40% 命中率、$0.0123 四位小数）✓ 旧宿主缺省零明细行 ✓ 缓存仅
  非零/分母 0 零渲染（0% 如实）✓ 上轮速度定格（Date.now 定步进）✓ 卡在开时 usage_info
  即时重聚 ✓ A-③ 三档回归 ✓ Enter/Space 键盘开合 ✓ CSS token/max-width/弹层锚 ✓。
- **test/unit/model-menu-guard.test.ts（#80，6 例）**：挂类双面回归再钉（streaming 挂/
  idle-aborted 摘 + CSS wait/62%）✓ 运行中行 aria-disabled+锁定类 + 点击零 set_model +
  toast 文案 + 菜单保持开 ✓ 在开菜单 run_state 翻转就地同步/解锁 ✓ idle 切换回归（派发
  + 关闭）✓ CSS 契约 ✓ 守卫源码锚 ✓。
- **test/unit/usage-row-rich.test.ts（#81，12 例）**：底部行六核心成员相对序 + B-⑧ 冻结
  位 + 弹层殿后 ✓ 次文本节点/模板锚 ✓ `· high` 随 model_info 更新 ✓ off/空零占位 ✓
  微文本对（45k/200k、1.5M/2M、45/1k、—、45k/?）✓ usage-remaining 退役 + aria-valuetext
  全量保留 ✓ 三行 title（model_info/session_name 双联动）✓ 窄面板三成员 CSS ✓ 模型钮
  菜单开合回归（#74/#77 面零触碰）✓。
- **test/unit/host-models-rich.test.ts（#78/#79 宿主面，4 例）**：富字段一对一透传
  （cacheRead/cacheWrite/maxTokens 不透传——恰按需）✓ 缺省静默不携带 ✓ 翻译层源码锚 ✓
  ready 重放 usage_info 全量快照 spread ✓。
- **test/unit/piBridge.test.ts（+7 例，69 总）**：① 双源全量捕获（message_update/
  message_end 覆盖）✓ ② 旧 pi 四维缺省退化 ✓ ③ 去重扩域（同快照零重发/费用变化重发）✓
  ④ 历史重建（含四维重建/无四维重置不残留）✓ ④ newSession 同步重置 ✓ ⑤ compaction
  零影响 ✓。
- **既有断言重锚（正文显式退役面，4 处）**：composer-batch-a A-③（微文本对 + remaining
  退役 + aria-expanded/tabindex 增锚）；visual-typography（xs 12→13 / semibold 7→8 注记）；
  visual-spacing（xs 71→73 / sm 33→34 / radius-sm 30→32 注记）；visual-color-weight
  （hover-fill 18→19 + 选择器清单 +1 注记）。

## 4. P-10 变异自证（/tmp 备份→变异→定向跑→还原，零仓库污染，8 组全红捕获）

| 变异 | 手法 | 结果 |
|---|---|---|
| M1「#78 翻译层回退丢弃」 | chatPanel 四字段条件携带删空 | **2 红**（host ①-1 富映射 + ①-2 缺省静默——恰按需面双锚）→ 还原全绿 |
| M2「#78 搜索域回退」 | filterModels 模态域置 false | **2 红**（model-rich ③ image/vision 两组）→ 还原全绿 |
| M3「#79 捕获回退」 | captureUsage 删 breakdown 行 | **4 红**（piBridge ①双源/③费用重发/④历史重建/④newSession）→ 还原全绿 |
| M4「#80 守卫剥离」 | click 拦截块删除 | **2 红**（guard ② 零派发+toast/aria 双锚）→ 还原全绿 |
| M5「#81 微文本回退」 | label 恢复 formatContextUsage 长句 | **4 红**（usage-row ③ 组微文本三锚 + composer-batch-a A-③ 重锚面）→ 还原全绿 |
| M6「#81 title 回退单行」 | usageTitleText 只返 tokens 行 | **2 红**（三行聚合 + session_name 联动）→ 还原全绿 |
| M7「#81 次文本剥离」 | refreshHeader 不写 modelThinkingEl | **1 红**（② 次文本组）→ 还原全绿 |
| M8「#79 注记行剥离」 | 卡无 usage 直 return | **1 红**（② 旧宿主路径）→ 还原全绿 |

八组变异全红捕获 → 还原后终态裸跑 **757 全绿**（判别力自证；正负锚在 翻译层/搜索域/捕获/
守卫/微文本/title/次文本/注记 八域六文件分布）。

## 5. 门禁（全绿亲证）

| 门禁 | 命令 | 结果 |
|---|---|---|
| typecheck | `npx tsc --noEmit` | exit 0 |
| unit | `npx vitest run test/unit` | **54 文件 / 709 用例**全绿（659 基线 + 50 新增；705=49+5 新文件、piBridge +7、计数重锚净 +4 减 2 断言退役——算术：659+43 新文件例+7 桥例-3 退役断言+2 重锚增例 = 709 自洽） |
| integration | `npx vitest run test/integration` | **8 文件 / 48 用例**全绿（零变化） |
| 裸跑 | `npx vitest run` | **62 文件 / 757 用例**全绿（707 基线 + 50 净增） |
| audit | `npm audit` + `npm audit --omit=dev` | 双口径 found 0 vulnerabilities |
| #76/#77 域零回退 | @ 文件选择/合并单钮 | file-menu/merge-send-stop/input-area/send-rearrange 全绿（本批零触 #file-menu/#btn-send 域 diff 亲证） |
| B-⑧/B-⑨ 交付面 | compact 钮/搜索/pin/set_model | webview-batch-b 全绿（compact 位/文案/行为零改；pin 分组逻辑零改） |
| A-③/A-④ 回归 | 计量表/速度 | composer-batch-a 全绿（role=meter/aria-valuenow/三档变色/速度语义零改动——文本面按 #81 正文显式退役重锚） |
| 协议纪律 | union 亲数 | HostToWebview 28/WebviewToHost 25 零新成员（§2；messages.ts grep 亲数 + 测试锚双证） |
| 写域纪律 | git status | 10 改 + 5 新全部在授权清单内；render//protocol.ts/hostActions 零触碰 |

## 6. 断点与移交事项（总调度域；本批不扩权）

1. **平台回写**：本批禁平台写操作——#78~#81 Issue 状态翻转（agent:done）与 TASK-002 分诊
   台账行登记留总调度平台批（正文验收证据 = 本单 §3/§5 + 变异表 §4）。
2. **#80 正文失实面**（§1-3）：「B-⑨ CSS 孤儿规则 JS 从未挂类」与 HEAD 不符（A-② 已交付，
   blame 亲证）——回写评论/台账时可注记勘误；如需对建号快照做对账，以本单 §1-3 为准。
3. **真机走查**（jsdom 无布局引擎，#D-10 口径）：a) 模型行 chip 组窄面板换行观感
   （flex-wrap + desc 次行）；b) 信息卡 300px 宽度自适应与遮挡（max-width 100% 静态锚已钉，
   真机重叠面走查）；c) hover title 三行在 VS Code webview 原生 tooltip 换行呈现（\n 承载，
   jsdom 只锚文本）；d) SVG 图片图标/勾选标记观感（currentColor 承色）。
4. **requirements/technical-design 溯源行**：FR-MOD-01③/FR-MOD-04 行仍述四字段/两字段协议
   面——docs 溯源行不在本批写域，留总调度文档批随四连闭环更新（载体迁移语义已在
   messages.ts/piBridge.ts 注释与本单 §2 留痕）。
5. **protocol.ts ModelInfo 镜像补全**（§1-2 后续面）：cost/input 现由 chatPanel 本地拓宽
   承载；如后续批次需消费（如状态栏模型富信息），宜在 protocol.ts ModelInfo 正式镜像
   （+2 可选字段）——独立微批裁决。
6. **单价两位小数舍入**：$0.075 → "$0.08"（toFixed 四舍五入浮点面 0.0749… → "$0.07"）——
   正文两位小数口径逐字落地；极低价模型（<$0.01/M）两位小数呈现 "$0.00" 信息量损失面
   如真机走查判定不可接受，增位数独立微批。

## 7. 自检声明

- 写权限范围确认：实际改动 = `webview/main.ts`（#78 行重构/搜索域 + #79 卡 + #80 守卫 +
  #81 重排）、`webview/styles/styles.css`（chip/勾选/锁定/卡/次文本/计量条规则）、
  `src/panel/messages.ts`（恰两处成员扩字段 + UsageBreakdown）、`src/panel/chatPanel.ts`
  （request_models 透传 + 模板次文本 span）、`src/bridge/piBridge.ts`（captureUsage 全量 +
  去重扩域 + 历史重建）、`test/`（5 新文件 + piBridge/composer-batch-a/visual×3 重锚）、
  本任务单——全部在授权清单内；**render/、protocol.ts、hostActions、extension.ts 零触碰**
  （git status 亲证）。
- 协议纪律亲证：HostToWebview/WebviewToHost union 零新成员零删除零触碰既有成员（grep 亲数
  28/25 + model-rich-row ⑤ 协议锚双证）；扩容恰 = ModelSummary +4 可选字段、usage_info
  +1 可选 usage 字段（成员扩字段先例注释在案）。
- B-⑧/B-⑨/A-③/A-④/#76/#77 回归亲证：webview-batch-b/composer-batch-a/file-menu/
  merge-send-stop/input-area/send-rearrange 全绿；compact 钮位置（usage 之后）、
  set_model 三入口、pin 分组、role=meter/aria、速度语义零改动。
- P-10 变异 /tmp 备份用后即清（rm 亲证）；八组变异全红捕获后还原，终态裸跑 757 全绿。
- 无 git commit；无平台写操作（Issue 正文获取 = 无 token 公共只读 GET，§0 留痕）；
  typecheck exit 0 亲证。

## 8. 总调度平台批执行留痕（2026-12-21 20:2x~20:5x；断点接续批，人类指令「将任务接上」）

> 前会话中断点：f032257（19:13）+ abb67e5（19:5x REST 通道切换）后，发版批未启动。本批接续执行闭环。

1. **交付验收**（第一部分 §7.4）：四门禁亲复跑绿（typecheck 0 / build OK / unit 54 文件 709 / integration 8 文件 48 含 pi-real-smoke 实测 1.8.0）+ audit 双口径 0 + `git status` 干净（写权限核验）+ CI run 278 独立佐证。
2. **核验锚点恢复**（§8.2 正轨）：`ready-for-verify-r10`（annotated，注明交付验收结论）→ f032257，已推远端（r9 以来单批时代停用状态结束）。
3. **独立核验**：`docs/verification/report-t78-81.md` **PASS**（独立核验 Agent fresh context，/tmp 干净检出 r10；9 组变异红 + P-18 三探针红；对抗回归 6 文件 131 例零回退；协议 union 28/25 零新成员亲数；pi-real-smoke 1/1；0 阻塞缺陷、3 非阻塞观察）。
4. **发版 v0.1.25**（versioning §5 剧本）：commit `2a8d41f`（五面一致：pkg/lock/CHANGELOG/tag/CI；密钥扫描零命中；CHANGELOG 唯一条目断言 PASS）；6.5 对端核对：lock 1.8.0 三面 / registry 1.10.0 在册已知零新跳变 / audit 0 / 冒烟 1/1。CI Release run **50803286636 success**，双通道：[GitHub Release v0.1.25](https://github.com/tecaccc/Sdysyhj/releases/tag/v0.1.25)（附 sdysyhj-0.1.25.vsix）+ Marketplace（tecacc.sdysyhj）。
5. **平台回写**（REST 直连，幂等前置 GET 亲证）：#78~#81 逐张闭环评论（验收摘要 + 勘误注记）→ 改标 `agent:done` → 关闭 `completed`。
6. **§6 移交事项处置状态**：
   - ① 平台回写 → **本批执行完毕**；② #80 正文勘误 → **随回写评论落地**（核验亲证：挂类/CSS 规则/A-② 断言基线已在位，正文现象陈述失实，实际增量 = 菜单内行守卫，不构成缺口）；
   - ③ 真机走查 a~d → **留总调度真机批**（NFR 代理不可见面，核验报告 §8 已列 MANUAL 遗留）；
   - ④ requirements/technical-design 溯源行 → **留总调度文档批**（FR-MOD-01③/FR-MOD-04 行协议面描述更新，随下一文档批）；
   - ⑤ protocol.ts ModelInfo 镜像补全、⑥ 单价两位小数边界（$0.075→$0.08）→ **登记为独立微批裁决面**（核验观察 §8-3 同源）。
