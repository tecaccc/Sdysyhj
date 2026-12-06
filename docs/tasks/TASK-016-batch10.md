# TASK-016 ｜ 十项批量批次(#19~#21/#23/#25~#30 → 0.1.14)

> 来源:**人类裁决**——2026-12-06 16:07~16:08 十张 Issue 同时改标 agent:in-progress(v1.2 Issue 队列裁决通道,整批批准)
> 流水线:研发(两组顺序子代理+总调度规范项)→ 总调度验收 → 独立核验 → 发版 0.1.14 → 回写关闭十张

## 0. 批次构成

| 组 | Issue | 项 | 内容 |
|---|---|---|---|
| 研发组1(代码/配置) | #19 | R-21 | stripComments 补 `}` 递减分支(花括号栈完整化)+ ⑧ 语料补跨行插值样本 + 修后 58 文件全量 diff 复测 |
| | #23 | R-25 | vitest.config.ts 增 test.include 限定 test/(裸跑收敛) |
| | #25/#26 | R-27/R-28 | CHANGELOG v0.1.12 双条目去重合并为单条(保留双方独有信息)+ #D-24 引用修正(R-24/Issue #22) |
| | #27 | R-29 | pi-real-smoke 代码级净化(测试内 env 过滤/显式删 PI_PACKAGE_DIR)+ 标题版本勘误 |
| | #28 | R-30 | protocol.ts:2 与 technical-design.md:50/:369 锚点 1.5.2→1.8.0 |
| | #30 | R-32 | **选项 A**:override minimatch→11.0.10(audit=0 复归;退休条件=上游 pi 锁 ≥11.0.10,留痕) |
| 研发组2(测试基建) | #20 | R-22 | UI-XSS 语料扩展至主要向量族(向量清单常量化循环断言) |
| | #29 | R-31 | P-15 义务落地:1.8.0 release-notes 事件流增量→用例/豁免映射(未被本仓消费的增量,显式豁免+理由留痕;golden README 注记) |
| 总调度(规范) | #21 | R-23 | P-08 书面落点:versioning.md 发版剧本增「对端版本域核对」步骤 + 真实 pi 冒烟条款 |

## 1. 验收口径

1. 四门禁全绿 + audit=0;裸 `npx vitest run` 收敛(R-25);
2. R-21 修后全量 diff 零差异 + ⑧ 注入演练(跨行插值注释态 false);
3. CHANGELOG 单条目(P-13 唯一性:grep -c "^## 0.1.12" = 1);
4. 冒烟 env 劫持免疫(不净化跑也报 1.8.0);
5. 发版 0.1.14(P-08 对端核对执行留痕)。

## 3. 进度日志

- 2026-12-06 17:0x 总调度：检测十张 in-progress 改标 → 立项；研发组1 派发；
- 2026-12-06 17:23 研发组1（七项代码/配置全落地；未 commit，待总调度验收；触碰面 = 授权八文件：CHANGELOG.md / docs/technical-design.md / package.json / package-lock.json / src/bridge/protocol.ts / test/integration/pi-real-smoke.test.ts / test/unit/ui-versions.test.ts / vitest.config.ts）：
  1. **R-21/#19**：ui-versions.test.ts stripComments 补 `}` 递减分支（插值花括号栈完整化：嵌套闭括号回减栈顶，栈底闭括号 pop 回模板态）+ ⑧ 语料补跨行模板插值样本（golden-driver.ts:197 同构形态，双向锁定：注释态 import 零消费 / 真实 import 仍消费）。/tmp 探针复测（实现原文抽取+esbuild 转译，用后已清理）：58 文件全量 diff（真实实现 vs 补递减参照）**零差异**；判别力自证（模拟修复前 vs 参照 = golden-driver.ts 1 文件差异）；跨行插值注释态 consumed=**false**（修复前模拟=true）；golden-driver.ts 泄漏区四注释（:247/:253/:255/:265）全部剥除。
  2. **R-25/#23**：vitest.config.ts 增 `test.include = ["test/**/*.{test,spec}.?(c|m)[jt]s?(x)"]`（默认发现模式前置 test/ 限定，语义不变）；裸 `npx vitest run` 收敛 **34→26 文件**（18 unit+8 integration）全绿 236 用例，不再扫 docs/verification 冻结证据脚本。
  3. **R-27+R-28/#25#26**：CHANGELOG 0.1.12 双条目去重合并为单条（两段独有信息全保留：条目一 standardwebhooks pin/发现链 + 条目二 33 命令枚举/24 事件分支/836ms 冒烟/91 bundle 装运面；#D-24 引用修正为 Issue #22/R-24——合并条目零 #D-24；0.1.13 勘误说明保留）；`grep -c "^## 0.1.12" CHANGELOG.md` = **1**。
  4. **R-29/#27**：pi-real-smoke.test.ts 代码级净化——两处 spawn（版本探测/RPC）env 剥离 PI_PACKAGE_DIR（SMOKE_ENV 常量；探测在模块顶层先于 beforeAll，故净化落点 = spawn env，与「beforeAll 显式 delete」语义等价且零进程级 process.env 变更）+ 套件标题/头注释版本勘误（:6 @1.8.0、:14 实测注记补 2026-12-06 复测 1.8.0 同（get_state 仍不携带版本字段，本轮净化会话亲复证）、:139 锁定依赖 1.8.0、:160 标题）。宿主劫持会话（PI_PACKAGE_DIR 继承态、未 env -u）实跑：报 **1.8.0** + 实路径 = repo 1.8.0 bundle，1/1 绿（840ms）——env 劫持免疫成立。
  5. **R-30/#28**：src/bridge/protocol.ts:2 与 docs/technical-design.md:50/:366 锚点 1.5.2→1.8.0（只改版本字面；golden 录制源历史记载与 §11 契约清单快照锚点不动——滞留问题归 R-31 域）。
  6. **R-32/#30（选项 A）**：package.json 重引入 overrides `{"minimatch": "11.0.10"}`（精确版，TASK-013 先例同版位）+ npm install（lock 最小 diff：仅 minimatch 版本/resolved/integrity 3 行，包集合零增减）；`npm audit --package-lock-only` = **found 0**（exit 0）；`npm ls minimatch` = 11.0.10 overridden。**退休条件留痕（与 standardwebhooks pin 先例同构）：上游 pi（@earendil-works/pi-coding-agent）发布锁 minimatch ≥11.0.10 的版本时即撤销本 override（「升级即修复」出口；当前上游 1.8.0 仍锁 11.0.9，出口未开）；注：override 作用于树级解析面，pi 预构建 bundle（dist/bundle）内联的 11.0.9 不受影响，装运面回验归后续发版窗 P-08 义务。**
  7. **门禁全绿**：typecheck ✅ / build ✅（esbuild 47ms）/ verify:unit 18 文件 193 用例 ✅ / verify:integration 8 文件 43 用例 ✅（含净化冒烟真跑 1.8.0）/ 裸 npx vitest run 26 文件 236 用例 ✅ / audit=0 ✅；断点：无（预算内完成，实际用量约 25 分钟）。
- 2026-12-06 17:4x 研发组2（两项测试基建落地；未 commit，待总调度验收；触碰面 = 授权三文件：test/integration/ui-golden-dom.test.ts / test/fixtures/golden/README.md / docs/tasks/TASK-016-batch10.md）：
  1. **R-22/#20（消毒语料扩展至向量族）**：UI-XSS 语料**常量化** XSS_VECTORS（ledger R-22 14 族口径全量：script / img onerror / span onmouseover（事件属性族）/ a javascript: / a data:text/html / svg onload / iframe srcdoc / form action / img onfocus+autofocus / video onerror / object data / meta refresh / base href / style 属性表达式）+ 循环断言（每族：消毒后零危险元素/属性/危险协议前缀 + 情性元素保义（img/video src="x"）+ 哨兵前缀与良性文本逐字可见）+ 全局 on* 属性扫描 + 「alert( 零泄漏为可见文本」+ 哨兵无副作用。语料送达通道 = 真实 E2E 消毒链：FAKE_PI_FIXTURE 历史双探针（user+assistant 同语料，与 UI-XSS 剧本双探针对称）→ fake-pi get_messages → RpcClient → PiBridge → history_loaded → jsdom MessageEvent → 冻结 bundle（marked→DOMPurify，webview/render/markdown.ts:40-53）→ DOM。**既有双探针反证用例原样保留**（fake-pi UI-XSS 剧本，零改动）。**P-10 反证自查落地**：每向量族配 1 条阳性对照（独立 it）——载荷原文直塞 innerHTML（skip 消毒对照路径；marked 对内联 HTML 原样透传，对照 DOM ≅ sanitize 前 DOM）逐族断言向量存活，证明消毒断言有判别力。14 族断言语义先经 /tmp 探针按本仓消毒配置（marked+DOMPurify 同参复刻）预验证（clean 侧 14/14 全 CLEAN + dirty 侧 14/14 存活，用后已清理）。
  2. **R-31/#29（事件流增量→用例/豁免映射，P-15 义务）**：素材源 = pi 1.8.0 装运 tarball 内 CHANGELOG（node_modules/@earendil-works/pi-coding-agent/CHANGELOG.md）1.6.0/1.6.1/1.7.0/1.8.0 四节（registry npm view @earendil-works/pi-coding-agent@1.8.0 复核可得）+ 协议文档面（json.md 事件清单 1.5.2↔1.8.0 逐字节一致，report-t014 §4 口径）。**映射表落 test/fixtures/golden/README.md（覆盖表下方）**：①1.6.0 #10470 session_start 处理器事件转发（entry_appended run 外到达面）= 本仓消费（piBridge.ts:812 case → markSynced）→ **补 1 个断言用例**；②1.6.1 fullOutputError/bash details 字段 = 豁免（grep 零命中 + details 仅类型声明零读取）；③1.7.0 diagnostics→stderr = 豁免（stderr 整行日志既有面 + diagnostics 内容零解析，grep 证据）；④1.8.0 同 tick 双 prompt 排队 = 已有用例覆盖（golden-steer-followup + piBridge U3/U4/U9/U10 + pi-bridge 集成 steer queued）。**①的断言用例**（ui-golden-dom.test.ts R-31 describe）：真实链路（fake-pi → RpcClient → PiBridge → 真实 SessionFileWatcher 50ms 轮询 → 冻结 bundle DOM 横幅）+ 事件注入包装（wrapClientWithEventInjection，注入点 = RpcClient 事件边界，P-15「剧本模拟该增量」口径——fake-pi 剧本面为 1.5.2 时代无法产生 run 外 entry_appended）→ idle 期「物理追加 + entry_appended」对 → markSynced 即时吸收零误报（≥8 轮询周期窗口）+ 判别力对照（同写无事件 → 下周期误报必现）。golden README 录制实证节增注：录制源仍为 1.5.2，重录属待裁决域（P-06 ②③④同域）。
  3. **门禁全绿**：typecheck ✅ / verify:unit 18 文件 193 用例 ✅ / verify:integration 8 文件 **46** 用例 ✅（43+3 新增计入）/ 裸 npx vitest run 26 文件 **239** 用例 ✅（R-25 收敛维持）/ audit=0 ✅；断点：无（预算内完成，实际用量约 55 分钟）。
- 2026-12-06 17:3x 组1 交付验收 PASS(28fb10f):七项全绿(audit=0/193/43/裸跑 236 收敛/CHANGELOG 单条目/冒烟净化实跑);组2(R-22/R-31)派发(aeeb94fc)
- 17:4x **R-23/#21 总调度规范项落地**:versioning.md 发版剧本增设步骤 6.5「对端版本域核对」书面落点(P-08 制度化:lock vs registry+release notes 留痕+真实 pi 冒烟净化口径+audit 门禁);规范本地不入库,落地证据=本任务单+0.1.14 发版执行
- 2026-12-06 17:2x 组1(09c5f299)交付:七项全绿(audit 0/193/43/裸跑 236/CHANGELOG 单条目/冒烟净化实跑);28:xx 验收 PASS → commit 28fb10f
- 17:4x R-23 规范项落地:versioning.md 步骤 6.5(c9cd373)
- 18:0x 组2(aeeb94fc)交付:R-22 十四向量族+R-31 四节映射;验收 PASS → commit bad6039
- 18:1x 独立核验 PASS(report-t016:判别力探针 30 处必红/劫持态免疫/映射 grep 复检/对抗零发现);**发版 v0.1.14**(c9e43a4+tag;步骤 6.5 首次执行:pi 零跳变/override 退休条件未触发/audit 0)
- 18:3x **双通道确认**(Release run 47636711122 + GitHub Release v0.1.14 附 vsix);**十张 Issue 统一关闭 completed+agent:done**(终态评论带实现/核验/发版追溯)。**TASK-016 闭环;R-21~R-32 全部处置完毕**
