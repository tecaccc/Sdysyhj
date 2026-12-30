# TASK-094 ｜ 微批 #203：@目录引用改路径直发（人类口径最小修，fresh context）

> 来源：Issue #203（人类反馈建号——#196 过重组帧修正）。人类口径：「只需要在上下文中给文件夹
> 路径」；实测支撑：pi read 对目录 EISDIR（真进程亲证）→ 模型可自转 bash ls，路径直发即闭环，
> 宿主零干预。Issue #203 正文为权威规格（人类口径最小修）。
> 执行：研发 Agent（fresh context，微批快验通道——#118/#119 先例同构：预算 45 分钟 + 亲复跑 +
> 变异；无 git commit；无平台写操作；禁 CPU 压力 worker）。
> **编号防撞注记**：派发令原指定 093 与批 P6 已占用冲突，防撞顺延 094（P-09 唯一序列
> 纪律——TASK-040/084 先例同构）。开工亲证：TASK-093 已被批 P6 占用（`docs/tasks/
> TASK-093-batchP6-elapsed.md` 在库，全仓 8+ 处历史引用：TASK-002 台账 /
> report-batchP6-t198-199 / CHANGELOG / 4 个测试文件重锚注记），「grep TASK-093 零命中」
> 派发令前提为陈旧断言失误（总调度自认与 TASK-082 同型第二次，如实入册）→ 经总调度
> 裁决（2026-12-31）防撞顺延启用 TASK-094（`grep -rn "TASK-094"` 全仓零命中亲证 ✅）。
> 门禁全绿亲跑：tsc ✅ / build ✅ / verify:unit **111 文件 1563 例**（基线 1564 + 本单净 −1：
> host-dir-expand 10 例改锚透传后 9 例[纯函数六例随实现面退役，② 组 4→7 例 + ③ 退役锄
> 新 2 例]）/ verify:integration **8 文件 48 例净态全绿**（顺序全量 48/48 + 隔离复跑 10/10
> 双证；并行窗偶发 1 红 = 预存 golden 墙钟窗 flake 同签名——TASK-092 §3 留痕同例同因，
> §3 亲证在案）；P-10 变异「展开复活」**7 红例**亲跑（/tmp 备份→变异→定向跑→还原，sha256
> 前后核证 restored-OK，§3 留痕）。

## §0 编号防撞 + 写域亲证

**编号防撞亲证（开工时点）**：派发令原指定 TASK-093——亲证**已占用**（批 P6；陈旧断言
失误由总调度入册，见上方注记），总调度裁决防撞顺延 TASK-094（P-09 唯一序列纪律——
TASK-040/084 先例同构）；`grep -rn "TASK-094"` 全仓（排除 node_modules/dist/.git）=
**0 命中** 亲证。

**写域亲证（P-11）**：收工 `git status --short` 亲证 = **3 改 + 1 新建 = 4 文件**：
`src/panel/chatPanel.ts`（退役面——#196 展开域整块删 55 行[纯函数 + 常量族 + 正则] + async
包装/fs 注入方法删 30 行 + case "prompt" 直发回归）✅ / `test/unit/host-dir-expand-batchP5
.test.ts`（改锚透传——10 例 → 9 例，§2 留痕）✅ / `test/unit/file-menu.test.ts`（④-4 归因
注释语义同步——#203 透传口径，断言零变化）✅ / `docs/tasks/TASK-094-micro203-dirpass.md`
（本单，新建）✅。**写域与派发令完全一致**（任务单号顺延经裁决留痕）。**无 git
commit/tag/stash/branch 写操作**（只读 git status/diff 用于自检）；**无平台写操作**。

## §1 逐项修向与落点（Issue #203 正文权威——人类口径最小修）

| 规格点（正文） | 落点（文件:行） | 修向 + 研发定夺留痕 |
|---|---|---|
| ① 目录引用原样透传（@dir/ token 发送不再展开） | `src/panel/chatPanel.ts` case "prompt"（现 :419-429） | prompt case 中 `expandDirectoryReferences` 调用退役——回归直发文本（`await this.bridge.sendPrompt(text, msg.mode)`；Issue #171 imagePaths 拼接序保持）；归因注释重写为 #203 口径（EISDIR → 模型自转 bash，零宿主干预）。 |
| ② 保留 @dir/ chip 语义（#196 交互面零变化） | 零改动（webview/main.ts 不在写域） | webview Enter 选中目录 → chip/插入 `@dir/ ` 闭合空格**不变**——仅发送语义改直发。webview/main.ts:2340 注释中「发送时宿主展开」字样为超写域历史注记（不构成行为面），留待后续批语义同步；file-menu.test.ts ④-4 归因注释已同步 #203 透传口径（断言零变化——Enter 终态 `@src/ ` + 菜单关 + 单击续浏览双通道全锚保持）。 |
| ③ 清理面（死代码零残留） | `src/panel/chatPanel.ts` 原 :69-130 + 原 :1035-1063 | `expandDirectoryReferencesInText` 纯函数（导出面）+ `DIRECTORY_REFERENCE_PATTERN` 正则 + `DIRECTORY_EXPAND_BINARY_EXTENSIONS` 二进制排除集 + `DIRECTORY_EXPAND_MAX_FILE_BYTES` 尺寸上限 + `expandDirectoryReferences` 私有方法（fs.readdirSync/statSync 注入面）**全退役**——删 55 + 30 = 85 行；`fs`/`path` import 保持（他域消费在位：#171 附件落盘 / #136 models.json / #193 watcher）。**退役锄 grep 亲证**：全仓（src/test/webview/media，排除 node_modules/dist）`expandDirectoryReferencesInText`/`DIRECTORY_EXPAND_BINARY_EXTENSIONS`/`DIRECTORY_EXPAND_MAX_FILE_BYTES`/`expandDirectoryReferences`/`DIRECTORY_REFERENCE_PATTERN` 命中仅存 host-dir-expand 测试的**负锚断言**（`expect(src).not.toContain(...)`——退役锄本体，回退即红）；src/ 零命中；build 后 dist/extension.js 零命中（`grep -c` = 0 亲证）。 |
| ④ 提示语兜底（零宿主干预） | 零代码（设计面） | @dir/ 直发时 pi read 报 EISDIR → 模型自转 bash ls——零宿主提示/零拦截/零转写（人类口径「只需要在上下文中给文件夹路径」即全部）。 |

**P-09 退役收尾双清单**：① 删除完备性——上表 ③ 全退役 grep 亲证（src/dist 零命中，负锚
断言为锄非残留）；② 被删测试能力去向——host-dir-expand 原 ① 组纯函数六例（展开语义/
二进制排除/尺寸上限/兜底保留/定界形态）随实现面**整域退役**（能力已不存在 = 无可锚），
替代能力面 = ③ 组退役锄两例（源码零命中负锚——防回潮）+ ② 组透传断言 7 例（含 ②-6
插话路径 + ②-7 chip 产物形态——原 ②-4 imagePaths 叠加序/②-2 文件零干扰/②-3 不存在
零吞能力全数改锚透传口径承接）。无豁免项。

## §2 测试义务（改锚 10→9 例 + P-10 变异红点）

**改锚面（host-dir-expand-batchP5.test.ts 全文件重锚 #203 透传语义）**：
- ① 组（纯函数六例）→ **退役**（被测能力随实现面整域退役——P-09 能力去向声明见 §1）；
- ③ 组新增 2 例（退役锄）：③-1 chatPanel 源码零展开面五标识负锚 / ③-2 直发回归源码锚
  （`sendPrompt(text)` 直传在位 + 展开调用零命中）；
- ② 组重锚 4 → 7 例：②-1 原文 token 直收 + 展开产物零混入（负锚四连）/ ②-2 普通文件
  零干扰 / ②-3 不存在目录原样透传 / ②-4 imagePaths 拼接链叠加序保持 / ②-5 多目录引用
  并存原序零重组 / ②-6 running 态插话路径同透传（steer 队列断言）/ ②-7 chip 插入形态
  直发（#196 交互产物 → 透传闭环）。
- 例数 10 → 9（净 −1 = ① 组六例退役 − ③ 组两例新增 − ② 组三例新增，P-09 去向声明在案）。

**file-menu.test.ts**：④-4 归因注释 #203 语义同步（「发送时宿主展开直属文本文件集」→
「#203 后发送时宿主原文透传」）——断言零变化（Enter 终态/菜单关/续浏览双通道保持）；
树域 ⑧-1b/⑧-1c/④-4b 等 #196 交互锚**零触碰**（交互面零变化判据——chip 语义回归在位）。

**P-10 变异自证（≥1 达标；/tmp/sdy-mut203/ 备份→变异→定向跑→还原，sha256 前后核证）**：

| 变异 | 形态（回退面） | 定向跑结果（红例数） |
|---|---|---|
| MUT-1 | #203 展开复活（透传改回重组：sendPrompt 前把 @dir/ token 替换为直属文件引用形态——模拟 #196 组帧回潮） | **红×7**（②-1/②-3/②-4/②-5/②-6/②-7 运行时透传断言 + ③-2 直发源码锚——host-dir-expand） |

还原核证：`sha256sum -c` = 成功（restored-OK）+ 定向复跑 9/9 复绿亲证。变异链含一次中间
形态（弱变异仅 ③-2 源码锚红）——弃用重制为忠实「展开复活」形态后 7 红，红面覆盖运行时
断言与源码锚双面。

## §3 门禁与净态复跑（全绿亲跑）

| 门禁 | 批前基线（TASK-093 §3） | 批后现值 |
|---|---|---|
| `npm run typecheck` | 绿（0 错） | 绿（0 错，亲跑） |
| `npm run build` | 绿 | 绿（esbuild ✅；dist/extension.js expand 族 grep -c = 0 亲证） |
| `npm run verify:unit` | 111 文件 / 1564 例 | **111 文件 / 1563 例**（净 −1：改锚 10→9——P-09 去向声明 §1/§2；定向 host-dir-expand 9/9 + file-menu 50/50 + 全量 111 文件复跑两轮全绿） |
| `npm run verify:integration` | 8 文件 / 48 例（预存 golden flake 同签名） | **8 文件 / 48 例净态全绿**（顺序全量 `--no-file-parallelism` 48/48 亲跑 + ui-golden-dom 隔离复跑 10/10 亲跑；并行窗偶发 1 红 = 预存 flake 同签名同例[外部修改横幅 waitFor 墙钟窗]——TASK-092 §3 连续批次留痕同签名；本批改动面 = chatPanel prompt 直发路径，与该例消费面 SessionFileWatcher 轮询/横幅零交集，非因果） |

## §4 写域自检声明

- 写权限面 = `src/panel/chatPanel.ts`（退役面）/ `test/unit/host-dir-expand-batchP5.test.ts`
  （改锚）/ `test/unit/file-menu.test.ts`（归因注释语义同步，断言零变化）/ `docs/tasks/
  TASK-094-micro203-dirpass.md`（本单，号顺延经裁决）——恰授权清单零越界（任务单号
  TASK-093 → TASK-094 顺延经总调度裁决留痕 §0）。
- 无 git commit/tag/branch/stash；无平台写操作；微批预算 45 分钟内完成（定位 → 退役 →
  改锚 → 变异 → 门禁全链一过；编号冲突裁决一次上报，零其他中断）。
