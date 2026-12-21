# 独立核验报告 ｜ #78~#81 模型/用量富信息四连（f032257）

> **核验对象**：交付提交 `f032257`（feat(ui): #78~#81——模型/用量富信息四连批次），检出树 `ready-for-verify-r10`。
> **核验 Agent**：独立核验 Agent（研发规范「测试 Agent·核验阶段」角色，fresh context）。
> **纪律基线**：不采信研发自述——TASK-051 任务单、commit 报文、本简报中引用的一切计数/断言分布均当「宣称」处理；全部命令亲跑、全部锚点源码亲读，以下仅载亲证结论。
> **核验窗**：2026-12-21 12:31:31Z ~ 12:39:45Z（UTC；`date -u` 亲证）。约 8.5 分钟（预算 90 分钟内）。
> **环境**：`git clone --no-hardlinks /data/workspace/Sdysyhj /tmp/sdysyhj-verify-t78/repo` → `git checkout ready-for-verify-r10`；**检出树 HEAD = `f032257b4a7be2d03be2690076f0d1227322a46a`**（`git rev-parse HEAD` 亲证）；`git status --porcelain` 检出后 **空**（亲证记录，`PORCELAIN=[]`）。依赖 `npm ci --prefer-offline --no-audit --no-fund`（无 registry 故障，未启用拷贝回退）。基线 = `f032257^`（`0ce114c`，docs-only 增量；`git show --stat` 亲证其父 = v0.1.24 发版树 `303027f`）。
> **写权限**：主仓 `/data/workspace/Sdysyhj` 只读（核验后 `git status --porcelain` 亲证为空、无污染）；一切执行在 `/tmp/sdysyhj-verify-t78/repo` 独立克隆内；变异 `/tmp/sdysyhj-verify-t78/backup/` 备份→改→跑→还原（11 组备份用后 `rm -rf` 亲证清理）；唯一正式产物 = 本报告。禁平台写操作（Issue 正文 = 无 token 公共只读 GET `curl -s https://api.github.com/repos/tecaccc/Sdysyhj/issues/{78,79,80,81}`，四份正文全文亲读以其验收标准为权威）。

## 结论：**PASS**（#78/#79/#80/#81 四连独立核验成立；0 项阻塞缺陷，3 项非阻塞观察见 §8）

---

## 1. 门禁亲复跑（义务 A；全部在克隆内首跑即绿）

| 门禁 | 命令（亲跑） | 结果 |
|---|---|---|
| typecheck | `npx tsc --noEmit` | **exit 0**，零输出 |
| build | `node esbuild.mjs` | **exit 0**（media/main.css 43.7kb + map；⚡ Done in 66ms） |
| unit | `npx vitest run test/unit` | **54 文件 / 709 用例全绿** |
| integration | `npx vitest run test/integration` | **8 文件 / 48 用例全绿** |
| 裸跑 | `npx vitest run` | **62 文件 / 757 用例全绿**（709+48=757 算术自洽；变异还原后终态复跑同值 757） |
| audit | `npm audit` / `npm audit --omit=dev` | 双口径 **found 0 vulnerabilities**，exit 均 0 |

**pi-real-smoke 实际执行亲证**（非跳过）：`npx vitest run test/integration/pi-real-smoke.test.ts --reporter=verbose` → **1/1 通过，耗时 595ms**（非 skipped）；verbose 输出实测 `[pi-real-smoke] 本机 pi --version 实测：1.8.0` + 解析路径 `which pi` → `/tmp/sdysyhj-verify-t78/repo/node_modules/.bin/pi` → 实路径 `node_modules/@earendil-works/pi-coding-agent/dist/bundle/cli.js`（锁定依赖 bin，非 PATH 漂移面）；RPC get_state 协议握手通过。

宣称值（54/709、8/48、62/757、双 audit 0）与亲证**逐项一致**。

## 2. 协议纪律（#78/#79 共同前置；宣称面 = 零新 union 成员，亲证成立）

- **messages.ts 全文亲读**：`ModelSummary` 追加恰 4 可选字段 `contextWindow?: number` / `costInput?: number` / `costOutput?: number` / `inputs?: string[]`（#78 正文字段名逐字对齐）；`usage_info` 成员追加恰 1 可选字段 `usage?: UsageBreakdown`（#79 正文逐字）；新增导出接口 `UsageBreakdown`（input/output/cacheRead/cacheWrite 四维必选 + costInput/costOutput/costTotal 三维可选）。
- **union 成员机械亲数**（python 剥注释后 `\|\s*{` 计数，HEAD vs 基线 `f032257^` 对照）：**HostToWebview 28 / WebviewToHost 25，基线同为 28/25，零新成员零删除**；kind 字面集合 diff = 空集（两 union 的 kind 集合前后完全一致）。宣称 28/25 成立。
- **协议面 diff 亲读**（`git diff f032257^..f032257 -- src/panel/messages.ts`）：全部增量 = ModelSummary 4 注释字段 + UsageBreakdown 接口 + usage_info 行内 `usage?: UsageBreakdown` + import；零 union 成员增删。
- **写域亲证**：`git diff f032257^..f032257 --stat` = 16 文件（main.ts/styles.css/messages.ts/chatPanel.ts/piBridge.ts + 5 新测试 + piBridge/composer-batch-a/visual×3 重锚 + 任务单）；`git diff f032257^..f032257 -- webview/render/ src/bridge/protocol.ts src/panel/hostActions.ts src/extension.ts` = **空 diff**（render 域/protocol.ts/hostActions/extension 零触碰，与任务单写域声明一致）。

## 3. 逐 Issue 独立取证（义务 B；四份正文逐项亲证）

### #78 模型富信息行 ✓

| 正文验收项 | 亲证 |
|---|---|
| ModelSummary +4 可选字段 | messages.ts 亲读（§2）；chatPanel `request_models` map 条件携带（`typeof m.contextWindow === "number"` / `m.cost?.input` / `m.cost?.output` / `Array.isArray(m.input)` 四字面亲读） |
| chatPanel 条件透传 + 缺省静默不携带 | RichModelInfo 本地结构性拓宽（`ModelInfo & {cost?; input?}`——protocol.ts 不在写域的裁决面，diff 亲证 protocol.ts 零触碰）；host-models-rich ①-1（全量一对一透传 toEqual 精确断言）+ ①-2（旧 pi 缺省四字段零携带，`"contextWindow" in mini` = false）亲跑绿 |
| 模型行三区（名/勾选标记/元信息 chip 组/provider 次行） | main.ts buildItem 亲读：`model-item-main`（name + check + chips）+ `model-item-desc` 次行；勾选标记独立元素 `.model-item-check`（aria-hidden、主题色 `--sd-accent`），名称不再内嵌 `✓ ` 前缀；model-rich-row ① 断言（main 结构 + check 独立 + 非当前零 check + desc 含 provider）亲跑绿 |
| chip 格式化（k/M 缩写 / $两位小数 / 图片图标） | `compactTokenCount`（<1k 整数 / <1M `k` 一位小数去尾零 / M 档——基线既有函数复用，非新写）；`formatPricePair` = `toFixed(2)`；图片 chip = 内联 SVG（零 emoji）+ title「接受图片输入」；model-rich-row ②（200k/1M/$3.00/$15.00/$0.80/$2.00/SVG/title 全量数字）亲跑绿 |
| 空值守卫 | `typeof model.contextWindow === "number" && > 0` / cost 两价齐备方渲染 / `inputs.includes("image")`——缺省 chip 零渲染且 chip 组零挂载（model-rich-row ③）亲跑绿 |
| 搜索域扩 inputs | filterModels 匹配域追加（原始 inputs 串 + image 同义词 vision/图片）亲读；model-rich-row ③（image/vision/图片/text 四词实测命中数）亲跑绿 |
| set_model 通道/置顶分组零改动 | model-rich-row ④（idle 点击 toEqual `{kind:"set_model",...}` + pin 置顶分组 labels ["置顶","全部模型"]）+ webview-batch-b 全绿（§6） |

**数据面亲证**（pi-ai 1.8.0 实装 types.d.ts 亲读）：`BaseModel.input: ModelInputModality[]`、`MODEL_INPUT_MODALITIES = ["text","image"]`、`ModelCostRatesProperties = {input, output, cacheRead, cacheWrite}`、`Model.contextWindow: number`——chatPanel 透传字段名与 pi 源逐一同名，无杜撰。

### #79 用量信息卡 ✓

| 正文验收项 | 亲证 |
|---|---|
| usage_info +1 可选 usage 字段 | messages.ts 亲读（§2）；piBridge `captureBreakdown` 四维门槛（缺任 → null → 字段缺省不携带，带宽退化为既有两字段）+ 费用三维仅数字时携带（spread 条件字面亲读） |
| captureUsage 双源全量捕获 | `captureUsage` 亲读：totalTokens 门槛不变 + `this.lastUsageBreakdown = captureBreakdown(usage)`——`message_update`（流式）与 `message_end`（权威终稿）双源均经同一 captureUsage 入口（调用点亲读）；piBridge ① 两例（update 全量 + end 覆盖）亲跑绿 |
| emitUsageInfo 去重扩域 | `usageSame` 深比较七域（四维 + 费用三维）入去重判据；发射面收敏（`usage !== null ? {...rest, usage} : rest`）——piBridge ③（同快照零重发 / 费用变化重发）亲跑绿；**变异 N1（去重扩域剥离）红捕获（1 红）自证判别力** |
| refreshHistory 历史重建 | piBridge 亲读 diff：载入/切换后倒序扫描最近一条助手 usage，`captureBreakdown(m.usage)` 重建；无四维重置 null（旧会话明细不残留）+ newSession 同步重置——piBridge ④ 两例亲跑绿 |
| 点击展开明细卡 | `#usage-card` 手术创建（role=dialog + aria-label）挂 `#input-bottom` 末位（弹层殿后不参与行内序）；usageEl 升级可交互（tabindex + aria-expanded + click/Enter/Space）；外点收起（卡内/计量表豁免）+ Esc 收起 + 焦点归位——usage-detail-card ① 三例亲跑绿 |
| 五行明细 + 缺省静默不渲染 | renderUsageCard 亲读：标题行（已用 45k / 200k）+ 输入/输出 + 缓存行（仅非零）+ 命中率（`cacheRead/(input+cacheRead+cacheWrite)` 分母 >0 方渲染）+ 费用（`toFixed(4)` 四位小数）+ 上轮速度（frozenSpeed/liveSpeed 聚合）；usage-detail-card ② 全字段/旧宿主/缓存零/速度定格四例亲跑绿（$0.0123 四位小数、40% 命中率实测） |
| 无 usage 注记行 | 卡无 usage 时一行「本条消息无明细（旧 pi 未上报四维用量）」——任务单 §1-10 裁决面（空卡「点了没反应」观感止损），usage-detail-card ② 第二例锚定；**变异 M8（注记行剥离）红捕获自证** |
| 键盘可达 | role=dialog + aria-expanded 于计量表 + Esc 收起 + 外点关闭 + Enter/Space + 焦点归位（usage-detail-card ①③ 亲跑绿；**变异 N2（Esc 接线剥离）红捕获**） |
| k/M 复用既有格式化器 | `compactTokenCount` 三消费方共享（#78 chip / #79 卡标题与明细 / #81 微文本）——任务单 §1-1 裁决（render/ 写域禁改 → 载体 main.ts 本地副本），基线亲证该函数本已存在于 `f032257^:webview/main.ts:792`（A-③ 剩余量文本既有），本批仅扩消费面 |
| B-⑧ compact 冻结位 | `usageEl.after(compactBtn)` 亲读 + usage-row-rich ① 断言（btn-compact 介于 usage-line 与 spacer 之间）亲跑绿 |

### #80 模型钮运行态守卫 ✓

| 正文验收项 | 亲证 |
|---|---|
| 正文宣称面勘误亲证 | **正文「B-⑨ CSS 孤儿规则 JS 从未挂类」与基线不符——亲证成立研发 §1-3 注记**：`git show f032257^:webview/main.ts` 行 674/676 已有 `modelBtn.classList.toggle("running", running)` 与 `modelMenuEl.classList.toggle(...)`（blame 域）；`f032257^:webview/styles/styles.css:1034` `#model-selector.running` 与 `:1842` `.model-menu.running` 两规则在位；composer-batch-a A-② 断言在基线已存在（`f032257^` grep 亲证 `it("idle 无 .running；starting/streaming 挂载..."` 在 :201）。**判定：正文现象陈述失实，但不构成交付缺口**——本 Issue 实际增量 = 菜单内行守卫（方案 2），交付完整 |
| running 挂类 | model-menu-guard ①（running 挂/aborted-idle 摘 + CSS `cursor:wait` + `opacity:0.62` 双面）亲跑绿（既有面回归再钉） |
| 菜单内行可看不可选守卫 | buildItem 构建挂锁（`model-item-locked` + `aria-disabled="true"`）+ click 前置拦截（`if (isRunning()) { showToast("运行中不可切换模型，请先停止"); return; }` 源码亲读）——model-menu-guard ②（零 set_model 派发 + toast 文案 + 菜单保持开 + aria-disabled 逐行）亲跑绿；**变异 M4（守卫剥离）红捕获（2 红）自证** |
| run_state 翻转在开菜单就地同步 | `setRunState` 内 `if (!modelMenuEl.hidden) applyModelMenuLockState(running)`（不重渲染防搜索焦点丢失——任务单 §1-9 裁决）亲读；model-menu-guard ② 第二例（running 中开菜单行即挂锁 → 回 idle 就地解锁）亲跑绿 |
| idle 切换回归 | model-menu-guard ③（idle 点击照常派发 set_model + 菜单关闭）亲跑绿 |

### #81 用量行富文本重排 ✓

| 正文验收项 | 亲证 |
|---|---|
| 模型钮 thinking 次文本 | chatPanel 模板 `#model-selector-thinking` span 亲读（模板字面在位）+ `refreshHeader` 内 `modelThinkingEl.textContent = thinkingLevel && thinkingLevel !== "off" ? \`· ${thinkingLevel}\` : ""`（model_info 既有数据零新协议）亲读；usage-row-rich ②（`· high`/`· medium` 随更新 + off/空零占位）亲跑绿 |
| 计量表旁微文本对 | `usageLabelEl.textContent = totalTokens === null ? "—" : \`${compactTokenCount(...)}/${...compactTokenCount(contextWindow) : "?"}\`` 亲读；usage-row-rich ③（45k/200k、1.5M/2M、45/1k、—、45k/? 五路径）亲跑绿 |
| 原长句退役 | diff 亲读：`usageRemainingEl` 创建/挂载/赋值五行全删（`-` 行）；生产源 grep `usage-remaining` 零命中（styles.css 规则块亦删）；usage-row-rich ③ 第三例（`.usage-remaining` null + aria-valuetext 全量保留 `45k / 200k (23%) · 剩 155k`）+ composer-batch-a A-③ 重锚例亲跑绿；**变异 M5（微文本回退长句）红捕获（usage-row 3 + composer-batch-a 1 = 4 红）自证** |
| hover 三行聚合 title | `usageTitleText` 单源三行（tokens / 模型·thinking / 会话名）亲读；`model_info`（refreshHeader 尾）与 `session_name`（case 内）两到达点联动重聚亲读；usage-row-rich ④（三行结构 + session_name 联动旧名不残留 + 无消息占位）亲跑绿；**变异 M7（次文本剥离）红捕获自证** |
| 窄面板三成员截断 | styles.css 亲读：`.model-selector-thinking` ellipsis/nowrap/min-width:0 + `.usage-bar` `min-width: 40px→24px` + `.usage-label` flex-shrink:0 保持；usage-row-rich ⑤ CSS 契约断言亲跑绿 |
| 行序保持 | chatPanel 模板亲读：model-selector → usage-line → spacer → steer-chip → btn-send（模板）+ asideBtn `insertBefore(asideBtn, sendBtn)` + compactBtn `usageEl.after`（JS 手术位）→ 完整序 = model-selector → usage-line → btn-compact → spacer → steer-chip → aside → send + model-menu/usage-card 弹层殿后；usage-row-rich ① 六核心成员相对序断言亲跑绿 |

## 4. 变异自证（义务 C；/tmp 备份→变异→定向跑→还原，全部红捕获）

| 变异 | 手法（亲做；唯一匹配替换亲证 count=1） | 红捕获 |
|---|---|---|
| M1「#78 翻译层回退丢弃」 | chatPanel map 四字段条件携带回退为裸四字段 | **2 红**（host-models-rich ①-1/①-2）→ 还原 clean |
| M2「#78 搜索域回退」 | filterModels 模态域 `Array.isArray(m.inputs)` → `false` | **2 红**（model-rich-row ③ 两例）→ 还原 clean |
| M3「#79 捕获回退」 | captureUsage `captureBreakdown(usage)` → `null` | **4 红**（piBridge ①双源/③费用重发/④历史重建域）→ 还原 clean |
| M4「#80 守卫剥离」 | click 拦截 `if (isRunning())` → `if (false)` | **2 红**（model-menu-guard ② 零派发+toast/aria）→ 还原 clean |
| M5「#81 微文本回退」 | usageLabelEl 赋值恢复 `formatContextUsage` 长句 | **4 红**（usage-row-rich ③ ×3 + composer-batch-a A-③ ×1）→ 还原 clean |
| M7「#81 次文本剥离」 | refreshHeader 恒写空次文本 | **1 红**（usage-row-rich ②）→ 还原 clean |
| M8「#79 注记行剥离」 | 卡无 usage 直 return（注记行删除） | **1 红**（usage-detail-card ② 旧宿主路径）→ 还原 clean |
| N1（自创）「去重扩域回退」 | emitUsageInfo 去重判据删 `usageSame` 域（仅比两字段） | **1 红**（piBridge ③ 费用变化重发例）→ 还原 clean |
| N2（自创）「Esc 接线剥离」 | keydown Esc 收卡条件短路 `if (false && ...)` | **1 红**（usage-detail-card ① Esc 收起+焦点归位例）→ 还原 clean |

**9 组变异（7 复现 + 2 自创）全红捕获 → 判别力成立**。每组还原后 `git diff --quiet <file> && echo RESTORED clean` 亲证；`/tmp/sdysyhj-verify-t78/backup/` 11 份备份用后 `rm -rf` 亲证清理。M6（title 单行回退）未复现——覆盖面以 M1/M2/M3/M4/M5/M7/M8 + N1/N2 九域分布，超出门槛（≥4 复现 + ≥1 自创）。

## 5. 门禁可绕过性与常量契约锚（义务 D / P-18 抽查）

- **判据解耦亲证**：5 个新测试文件 + visual 三件重锚的断言判据全部为**测试侧独立字面量**（union 成员数 28/25、CSS 规则块正则、`toContain`/`toMatch` 源码字面、visual 计数 13/8/73/34/32/19）——零 `import` 被测实现常量作判据输入（grep 亲证 5 新文件 import 面仅 ChatPanel/PiBridge/config/log/messages 类型 + fs/os/path/vitest，无 styles/main 实现常量导出依赖）。
- **探针实测三组**（/tmp 变异式，全红捕获 = 判据与被测实现解耦、漂移即红）：
  1. **union 计数锚**：messages.ts 注入第 29 个 WebviewToHost 成员（`__probe_dummy_member`）→ model-rich-row ⑤ 协议纪律例 **1 红**（计数 25≠29 漂移拦截）；
  2. **chip 字号档**：styles.css `.model-item-chip` `font-size: var(--sd-font-xs)` → `--sd-font-sm` → visual-typography **1 红**（xs 消费计数 13≠12 漂移拦截）；
  3. **hover token 落点**：`.usage-line:hover` `--sd-hover-fill` → `--sd-surface-hover` → visual-color-weight **3 红**（19 落点清单 + surface-hover 清零哨兵 + 消费算术三锚同时拦截）。
- 假阳性反证未发现：三探针还原后各文件复绿（62 文件裸跑内）；判据锚定的是实现产物（messages.ts/styles.css 字面）而非同源常量，被测漂移即红、还原即绿——P-18 判据成立。

## 6. 对抗回归（义务 E；零回退面亲证）

- **定向复跑**：`npx vitest run test/unit/{file-menu,merge-send-stop,input-area,send-rearrange,webview-batch-b,composer-batch-a}.test.ts` → **6 文件 131 例全绿**（#74 发送单钮双态 / #76 @ 文件选择 / #77 行序 / B-⑧ compact 域 / A-③/A-④ 计量表速度语义全覆盖）。
- **断言文件零触碰亲证**：`git diff f032257^..f032257 -- test/unit/{file-menu,merge-send-stop,input-area,send-rearrange,webview-batch-b}.test.ts` = **空 diff**（0 行——五文件未被本批触碰，绿值即基线行为）；composer-batch-a 仅 A-③ 文本断言重锚（diff 亲读：`usage-remaining` 例改微文本对断言 + aria-expanded/tabindex 增锚，role=meter/aria-valuemin/max/三档变色断言原样——退役面规格演进非弱化）。
- **生产域零回退亲读**：f032257 diff 对 sendBtn/steer-chip/aside/compactBtn/paste/file-menu 域零触碰（main.ts diff 424 行全读，改动域 = 模型菜单/计量表/卡/次文本/守卫/usage 接线）；`render/`、`protocol.ts`、`hostActions.ts`、`extension.ts` 空 diff（§2）。
- **既有断言面重锚判读（非静默弱化）**：visual-typography xs 12→13 / semibold 7→8、visual-spacing xs 71→73 / sm 33→34 / radius-sm 30→32、visual-color-weight hover-fill 18→19 + 选择器清单 +1——逐条 diff 亲读均为**精确重锚**（新 CSS 规则消费入算术，注释带 #78/#79 归因；无阈值放宽、无 expect 删除未替代）。裸跑 707→757（+50）与新增 43+7-3 退役 +2 重锚增例算术自洽（任务单口径，亲跑数字对齐）。

## 7. P-08 对端核对（义务 F）✓

- **三面一致**：package-lock `@earendil-works/pi-coding-agent": "1.8.0"` = node_modules 实装 `require(.../package.json).version` = **1.8.0** 亲证；registry `npm view @earendil-works/pi-coding-agent version` = **1.10.0**（落后 3 minor——**在册已知面**，#76/#77 报告 §5 同口径在案，零新跳变：1.10.0 亲测仍为 latest）。
- **pi-real-smoke 1/1 亲跑绿**（bundle cli.js 实测 1.8.0 + RPC get_state 握手，§1）。
- **audit 双口径 0**（§1）。
- 判读：P-08 无新增缺口；维持 lock 1.8.0 + 在册漂移口径。

## 8. NFR 不可见面留痕（义务 G / P-02；MANUAL 列遗留不计 FAIL）

jsdom 无布局引擎/无原生 tooltip 渲染，以下面**自动代理指标已钉**（CSS 静态断言 + DOM 断言，见 §3），**真机观感留总调度走查批**：

1. 模型行 chip 组窄面板换行观感（flex-wrap + desc 次行整行占位——布局静态锚绿，真机溢出/换行呈现未见）；
2. 信息卡 300px 窄面板宽度自适应与遮挡（max-width:100% 静态锚绿；绝对定位 bottom:calc(100%+4px) 在窄面板的视觉遮挡未见）；
3. hover 三行 title 在 VS Code webview 原生 tooltip 的换行呈现（`\n` 承载，jsdom 只锚文本三行）；
4. SVG 图片图标/实心勾选标记观感（currentColor 承色静态锚绿，渲染效果未见）。

### 非阻塞观察（0 阻塞；3 项留总调度裁量）

1. **#80 正文失实面**（§3 已详）：正文宣称「B-⑨ CSS 孤儿规则 JS 从未挂类」与基线不符（A-② 既有交付面在位）——研发任务单 §1-3 已注记勘误；Issue 回写/台账登记时建议随附勘误注记，不构成交付缺口。
2. **formatContextUsage 长句退役后的 aria-valuetext 复用**：`aria-valuetext` 仍由 `formatContextUsage(totalTokens, contextWindow)` 生成（含百分比长句 `45k / 200k (23%)`）——正文「原长句退役」指可见文本面，无障碍面保留全量描述为任务单 §1-5 显式裁决（A-③ aria 断言零改动），口径一致、无静默扩权；仅记录该双载体设计供后续走查参考。
3. **极低价模型单价两位小数**（任务单 §6-6 已登记断点）：<$0.01/M 模型 `$0.00` 呈现信息量损失面留真机/微批裁决，非本核验域。

## 9. 纪律自证

- **终态 `git status --porcelain` = 空**（11 组变异全部还原后亲证：每变异还原即时 `git diff --quiet` clean + 终态总查 `FINAL_GIT_STATUS=[]` + HEAD 仍 `f032257b4a7be2d03be2690076f0d1227322a46a`）。
- **主仓零写**：核验全程对 `/data/workspace/Sdysyhj` 仅 read/grep/curl 类只读操作（无 git 写、无文件写；核验后主仓 `git status --porcelain` 亲证空）。npm ci 在克隆内执行；无平台写操作（Issue 正文 = 无 token 公共只读 GET）。
- **/tmp 备份清理**：`/tmp/sdysyhj-verify-t78/backup/` 11 份 `.bak` 用后 `rm -rf` 亲证（`ls` 后仅余 issue-*.txt/mutate.sh/repo/本报告域）。变异探针零仓库污染。
- **预算**：核验窗 ~8.5 分钟（12:31:31Z~12:39:45Z），90 分钟预算内；无中断无断点。

## 10. 总结论

**PASS。**

- 门禁六面全绿亲证（tsc 0 / build 0 / unit 54 文件 709 / integration 8 文件 48——pi-real-smoke 实测执行非跳过 / 裸跑 62 文件 757 两度同值 / audit 双口径 0）。
- #78/#79/#80/#81 四 Issue 验收标准逐项亲证成立；协议纪律（union 28/25 零新成员、恰两处成员扩字段）机械亲数 + kind 集合对照双证。
- 9 组变异（7 复现 + 2 自创）全红捕获，判别力自证；P-18 三探针（union 计数/chip 字号档/hover token 落点）全红捕获，判据与实现解耦成立。
- 对抗回归 6 文件 131 例全绿 + 五回归断言文件空 diff + render/protocol.ts/hostActions 空差——#74/#76/#77/B-⑧/A-③/A-④ 零回退。
- P-08：lock=实装=1.8.0 三面一致，registry 1.10.0 在册已知零新跳变，冒烟 1/1。
- 0 项阻塞缺陷；§8 三项非阻塞观察留总调度裁量（#80 正文勘误随回写、valuetext 双载体口径知悉、极低价位数微批）。

**发版前置（就 #78~#81 四连面而言）：核验通过，可进平台回写/发布流程。**
