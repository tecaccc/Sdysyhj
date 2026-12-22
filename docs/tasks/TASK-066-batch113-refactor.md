# TASK-066 ｜ 批 #113 屎山阈值治理——main.ts 凝聚域拆分（纯搬运零行为变更）

> 立项：Issue #113（R-65，第 52 轮主槽回流；type:feature，agent:in-progress）
> 规格：Issue #113 正文为权威（无 token 公共 GET 复核亲读：四条阈值判据 = 行数(>3000)/增速(单日>300)/同构重实现簇/双巨族——「拆分阈值判据四条全中(行数/增速/同构重实现簇/双巨族)」原文在案）。
> 研发：研发 Agent（fresh context）；无 git commit/tag（子代理纪律，总调度统一提交人）。
> 批次性质：重构批——纯搬运语义（代码逐字节搬运，仅 import/export 接线与 unavoidable 引用调整），零行为变更。

---

## §1 目标与达成判定

- **目标 = 行数阈值全清（非全面原子化）**：R-65 四条判据中可执行清障项 = 「单文件 >3000 行」。开工亲测 `wc -l`：main.ts **3488**（R-65 趋势基线 3469 为第 52 轮值，批 G4 后现值）、styles.css **2963**、chatPanel.ts 745。
- **达成**：main.ts 拆分后 **2623 行 < 3000**（阈值线下，余量 377 行）——唯一越线文件清障完成；styles.css 2963 本就在阈值线下（豁免裁决见 §5.1）。

## §2 拆分方案（模块清单 + 行数分布）

提取恰够清阈值的两个凝聚域（Issue #113 修复方向第 2/3 项 = 「设置面板独立文件/会话面板独立文件」；域选择亲读裁决：两域恰为 R-65 剖面的双巨族，且锚迁移面最小——弹层四簇/模型菜单/文件菜单/shell 域的源码锚面（model-menu-keyboard/model-menu-guard/send-mode-combobox/file-menu/webview-batch-c/webview-batchA 等十数锚）全数留在 main.ts 零迁移）：

| 文件 | 行数 | 内容（原 main.ts 行区间） | 接线面 |
|---|---|---|---|
| `webview/main.ts`（拆分后） | 2623 | 入口 + 共享态 + 宿主消息路由 + 输入区/消息流/错误/队列/草稿/usage/shell/弹层四簇全量保留 | 新增 2 import（11 行块）；export 5 绑定（post/isRunning/newBtn/inputEl/messagesWrapEl——模块消费面） |
| `webview/main/settingsScreen.ts`（新） | 625 | 设置屏域全套（原 :2332-2941：字段表/状态/手术 DOM/交互/路由切换/Esc 监听） | import post/inputEl/messagesWrapEl（自 ../main 循环引用，全部函数体惰性求值）；export 7 消费面 + revoke 转发函数 |
| `webview/main/sessionsMenu.ts`（新） | 280 | 会话头部下拉域全套（原 :214-226 DOM 引用/未读差分状态 + :2942-3199 渲染交互/键盘协议/快照接入） | import isRunning/newBtn/post；export renderSessions/applySessionsSnapshot |

模块接线形态：ES 循环引用（main ↔ 模块），跨引用全部为函数体内惰性求值（tsc strict 绿 + esbuild iife 打包绿 + 运行时门禁绿三重亲证）；顶层语句仅各域自有 DOM 构建/监听注册（执行序与拆分前逐项核对：settingsScreenEl 仍为 #chat-main 唯一追加 = 末位不变；document click/keydown 监听族互相独立零序敏）。

**unavoidable 引用调整恰 1 处**：handleHostMessage error 分支 `settingsPendingWriteKey = null;` → `revokeSettingsPendingWriteKey();`（ES 导入绑定不可写，经模块导出单源转发，语义零变更；showToast 镜像/⚙ 路由/Esc 分支的 `settingsRouteActive` 读取 + `setSettingsStatus`/`enterSettingsRoute`/`exitSettingsRoute`/`applySettingsState`/`applyThinkingLevels`/`applySettingsPathPicked` 调用点均字节原样，经导入绑定解析）。

## §3 等价性算术（拆分前后行数守恒——任务单留痕）

```
拆分前  main.ts = 3488 行（开工亲测 wc -l）
移出    :214-226（13）+ :2332-2941（610）+ :2942-3200（259）= 882 行
纯搬运  sessionsMenu 271（13+258）+ settingsScreen 610 = 881 行；净退役 1 行（:3200 分隔空行随域合并消解）
新增    41 行 = main.ts +17（import 块 11 + 双 seam 归因注记 6）
        + settingsScreen +15（域头注 9 + revoke 转发函数 6）
        + sessionsMenu +9（域头注 9）
拆分后  2623 + 625 + 280 = 3528 = 3488 + 41 − 1 ✓（守恒闭合）
阈值线  main.ts 2623 < 3000（R-65 判据字面）✓
```

## §4 锚迁移计数（盘点先行 → 机械重锚）

开工锚面盘点（grep test/ 亲测）：`webview/main.ts` 源码锚 = 20 测试文件/41 引用；`styles.css` 锚 = 32 文件/81 引用；运行时动态 import main.ts 族（jsdom 行为测试）10 文件零迁移需求（入口接线不变）。拆分后实际断言红 = **恰 2 文件 4 正锚**（全量跑亲测 929/931 → 重锚后 934/934），逐一处置：

| 类别 | 文件 | 处置 | 计数 |
|---|---|---|---|
| 正锚路径替换 | test/unit/visual-motion.test.ts | `settings-head-btn`/`settings-browse-btn`/`settings-stepper-btn` 三字面 read 路径 main.ts → settingsScreen.ts（断言内容零改动） | 3 断言 |
| 正锚路径替换 | test/unit/session-header-dropdown.test.ts | `post({ kind: "switch_session", sessionPath: item.path })` read 路径 main.ts → sessionsMenu.ts（`new_session` 钮单源仍在 main.ts 原锚不动） | 1 断言 |
| 负向扫描面扩展（零放宽：只增不减） | test/unit/session-header-dropdown.test.ts | session-sidebar 全源扫描 3→5 文件（+两模块）；420px/matchMedia/sidebarCollapsed/sidebarUserToggled 退役扫描 1→3 文件 | 2 扫描面 |
| 负向扫描面扩展 | test/unit/toolcards-batchC.test.ts | emoji 六容扫描源 3→5 文件（+两模块） | 1 扫描面 |
| 新增门禁 | test/unit/webview-split-guard.test.ts | 拆分等价性锚三例（P-18 字面 pin：阈值 3000/守恒 3528/域单驻 19 锚串）——见 §6 | 3 测试例 |

重锚归因注释【#113 重锚归因】随每处置点在案；断言语义零放宽（负向扫描只扩面、正锚只换路径）。
**不扩展判读留痕**：host-file-list showFilePicker 扫描（接口/实现/委托/路由四面 = hostActions/chatPanel/main.ts 三落点）不扩——file-menu 域本批未动，其退役宿主段全留 main.ts；session-sidebar/statusLine/btn-stop/usage-label 等其余退役扫描同理零扩展（退役代码宿主段均留 main.ts，扫描语义面无迁移）。

## §5 裁决记录（研发亲读裁决，偏差如实留痕）

1. **styles.css 本体不拆（豁免）**：阈值判据 = 单文件 >3000 行；styles.css 现值 2963 < 3000（**未实际越线**，阈值线下 37 行在位）。CSS 管道经 @import 聚合虽可零 esbuild 改动（main.ts 单 import 入口不变），但锚迁移面 = 32 文件/81 锚且逐锚需按域分派（非路径直换），收益 = 仅预防性——任务单预授权分支「CSS 管道改动大于收益」实证适用。裁决：本批豁免，styles.css 逐字节未动（sha256 `3e8259a7…` 前后一致亲证）；**触发条件在案**：一旦实际越线（>3000），建议独立小批拆分（锚迁移判读同 §4 口径）。
2. **chatPanel.ts 豁免**：745 行，不在 >3000 阈值清单（开工亲测 wc -l）；任务单预授权豁免分支适用，零动作。
3. **弹层基类提取（Issue #113 修复方向第 1 项）超出本批契约**：同构五簇（send-mode/file/cmd/model/sessions）去重 = 行为面改写，与「纯搬运零行为变更」批纪律冲突；本批仅完成域级拆分（sessions 簇随域入模块，其余四簇留位），**去重留后续独立批**（届时 P-01 同负载对比验收义务适用）。
4. **工具卡家族归 render/（Issue #113 修复方向第 4 项）已在位**：R-65 亲证「工具卡已在 webview/render/messages.ts = render/ 五件模块化先例成立」，本批零动作。

## §6 新增拆分等价性锚（test/unit/webview-split-guard.test.ts）

三断言各自独立红（P-18 纪律：判据 = 测试侧字面 pin，不 import 被测实现常量）：
- ① 阈值线下守卫：main.ts < 3000（R-65 判据字面，回涨越线即红）；
- ② 行数守恒：三文件之和 = 3528（= 3488 + 41 接线/归因 − 1 退役空行；锚值随交付实测 pin，后续合法演化随批刷新留归因——静默搬运丢失/复制即红）；
- ③ 域单驻守卫：两域 12 锚串（设置屏 7 + 会话 5）恰驻各自模块（main.ts 零驻留 + 模块间零复制——回拼/复制即红）+ 接线在位锚 3 串（import 断链即红）。

## §7 P-10 变异自证（≥2 达成：3 轮全红，逐轮 sha256 核证还原）

| 变异 | 形态 | 红面 | 还原核证 |
|---|---|---|---|
| A「去一个模块 import」 | main.ts 删 `import { applySessionsSnapshot, renderSessions } from "./main/sessionsMenu";` | tsc TS2304 ×2 + split-guard ③ 红 + session-header-dropdown 运行时族 6+ 红（接线断） | sha256 `da91da9c…` 逐字节一致 ✓ |
| B「回拼一个域」 | sessionsMenu.ts 全量回拼进 main.ts 尾部（行为不变但锚红） | split-guard ②+③ 双红（守恒 + 域单驻） | 同上 ✓ |
| C「模块内删域块」 | settingsScreen.ts 删 applySettingsState 函数体（静默域丢失探针） | split-guard ②+③ 双红 | sha256 `4065de2b…` 逐字节一致 ✓ |

**过程事件诚实留痕（§7.1 瞬态故障处置）**：变异 A 还原阶段曾误用 `git checkout -- webview/main.ts` 致拆分态回退 HEAD（tsc/门禁即时暴露）；经 /tmp 副本 + 拆分脚本原子重建，sha256 与拆分态逐字节一致亲证恢复（da91da9c…），零残余。教训入册：**变异还原一律 /tmp 副本回拷，禁 git checkout**（未提交工作面无 git 保护）。本批其余零中断、零断点。

## §8 全量门禁（同值绿——拆分前后对照）

| 门禁 | 拆分前基线 | 拆分后现值 |
|---|---|---|
| `npm run typecheck` | 绿 | 绿 |
| `npm run verify:unit` | 931/931（66 文件） | **934/934（67 文件）** = 931 既有例全绿零放宽 + 3 新增等价性锚 |
| `npm run verify:integration` | 48/48（8 文件） | **48/48**（ui-golden-dom 经重建 bundle media/main.js 原样 eval 绿；bundle 为 gitignore 本地产物） |
| `node esbuild.mjs` | — | 双入口构建绿（webview bundle 含两新模块） |

指纹核证：main.ts `da91da9c…` / settingsScreen.ts `4065de2b…` / sessionsMenu.ts `296b21bf…` / styles.css `3e8259a7…`（= 基线原值，未动亲证）。

## §9 写域自检声明

- 写权限面 = webview/main.ts、webview/main/**（新）、test/unit/**（3 文件重锚 + 1 新门禁）——`git status --short` 亲核恰五路径，零越界（src/ 协议域/hostActions/chatPanel/esbuild.mjs/styles.css 均未触碰；esbuild.mjs 因 CSS 管道零改动而不需动）。
- 无 git commit/tag/branch/stash（git 只读自检用）；无平台写操作（Issue #113 只读 GET 复核，无回写）。
- P-11 并行在途探测：开工 git status 净树 + ledger/tasks mtime 亲探零在途；TASK-066 编号 grep 全仓零命中后启用（061-065 已占亲证）。
