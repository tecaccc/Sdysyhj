# 三验报告 report-t61-reverify2 ｜ #61 复验 FAIL 主因修复（ccd932d）独立三验

> 产出：独立核验 Agent（fresh context，不采信前次复验结论；快速窗 ≤10 分钟口径）
> 被测锚点：HEAD = **ccd932d**（`git status --porcelain` 检前 = 0；检后仅本报告为唯一新增未跟踪文件）
> 三验对象：前次复验（report-t61-reverify.md，对 732d85b）判 **FAIL** 的两大主因修复——①三键旧失实句残留（piRuntime/piPath「无需重启插件」句 + outputTailLines「即时生效（输出截断时读取）」句）；②屏内尾注（webview/main.ts:1674）未随同源更正。
> 权限遵约：仅写本报告；源码零改动；零平台操作。
> 裁决口径：裁 A（#61 自带验收线 TASK-033「description 文案须与 bridge 读取点核实一致」**全文一致性**，非尾注口径）。

---

## 结论（先给裁决）

**PASS**——ccd932d 对前次复验两条 FAIL 主因的修复**全部实效到位**：三键旧失实句已逐字剥除（源面 grep 零命中，残留命中仅 docs/verification 历史报告留痕，非配置声明面）；main.ts:1674 屏内尾注已按「即时/重载/例外」三段口径重写且与七键 description 零矛盾亲读成立。五项门禁全绿（JSON 合法 / typecheck 0 / pkg-structure+ui-isolation 17/17 / 全量 48 文件 546 用例）。F-A（hostActions.openSettings 死代码）原样保留、非阻塞维持确认。

---

## 义务 1 ｜ 七键 description 全文重核（裁 A 全文口径）

**残留句全量 grep（源面：package.json / src / webview / test / scripts / dist）**：

- pattern：「无需重启插件」｜「下次启动 pi 子进程时生效」｜「即时生效（输出截断时读取）」→ **exit=1 零命中**；
- 同 pattern 全仓宽口径命中仅 docs/verification/report-t61-reverify.md 与 report-settings-roadmap.md —— 两份为核验留痕文档（逐字引用前次失实句作裁决证据），非用户可见配置声明面，不构成残留。

**七键 description 全文亲录（python3 json.load 解析后逐键打印）**：

| # | 键 | order | 尾注现状（全文） | 与读取点一致性裁决 |
|---|---|---|---|---|
| 1 | piRuntime | 1 | 「How the pi runtime is resolved (FR-CMD-05). 重载窗口后生效（激活期一次性解析；新会话为同进程 RPC，不改运行时）。」 | ✓ 旧句已剥除；新句与读取点一致（extension.ts:53 激活期唯一消费点亲证） |
| 2 | piPath | 2 | 「…重载窗口后生效（激活期一次性解析；新会话为同进程 RPC，不改路径）。」 | ✓ 同 1（piPath 同在 :53 一次性解析） |
| 3 | sendMode | 3 | 「Default queue mode…即时生效（每次发送时读取）。」 | ✓ 本 commit 未动；前次复验已亲证机制（config 推送→webview select→运行中发送显式 mode，写后即时成立），结论「即时」与读取点相符 |
| 4 | pasteBadgeThreshold | 4 | 「…即时生效（配置推送通道）。」 | ✓ chatPanel:499 活读→config 推送（前次已亲证，本次抽核 push 面 :499-506 在位） |
| 5 | thinkingDefault | 5 | 「新建会话时应用的…新建会话时应用。 重载窗口后生效（激活期解析后随新会话应用）。」 | ✓ 捕获 = extension.ts:77 激活期快照（本次亲读在位）；应用点随新会话——句意如实覆盖传播边界，前次已判 ✓，维持 |
| 6 | outputTailLines | 6 | 「…重载窗口后生效（工具卡截断走激活期快照；! Shell 输出卡为即时活读）。」 | ✓ 旧句已剥除；pi 工具卡 = piBridge options.tailLines 四处快照（:827/845/1213/1270 本次亲数在位）；! Shell = chatPanel:414/434 活读在位 |
| 7 | pinnedModels | 7 | 「常用模型置顶分组…即时生效（配置推送通道）。」 | ✓ SETTINGS_CONFIG_PUSH_KEYS 含 pinnedModels（chatPanel:50）→ 活读推送（前次 F-E 核销态维持） |

**义务 1 裁决：零「无需重启插件」/零「即时生效（输出截断时读取）」残留（源面全文口径）；改动面（三键 description）新句与读取点亲证一致。前次已亲证部分（sendMode/pasteBadge/thinkingDefault/pinnedModels 机制链）不重证，仅抽核读取点在位。**

## 义务 2 ｜ main.ts:1674 屏内尾注全文一致性（亲读）

逐字亲录（webview/main.ts:1671-1675）：

> 「改动经 VS Code 配置存储即时写入（与原生设置 UI 同源双轨，重开/刷新即同步）；粘贴/插话/置顶即时生效；输出截断在重载窗口后生效（! Shell 输出卡除外，为即时活读）；piRuntime / piPath / thinkingDefault 为激活期一次性取值，变更须重载窗口后生效。」

与七键口径逐段比对：

| 尾注段 | 对应键 | 七键 description 口径 | 矛盾裁决 |
|---|---|---|---|
| 粘贴/插话/置顶即时 | pasteBadgeThreshold / sendMode / pinnedModels | 三键均「即时生效」（推送通道 / 每次发送读取 / 推送通道） | ✓ 零矛盾 |
| 输出 = 重载后生效（! Shell 例外即时活读） | outputTailLines | 「重载窗口后生效（工具卡截断走激活期快照；! Shell 输出卡为即时活读）」 | ✓ 零矛盾（例外注同构） |
| piRuntime / piPath / thinkingDefault = 激活期一次性取值、重载生效 | 三键 | 三键均「重载窗口后生效（激活期…）」 | ✓ 零矛盾 |

旧屏内尾注的两处失实（「输出…四项即时生效」+「新会话或重新激活后生效」）均已消解；「插话即时」与 sendMode「每次发送时读取」一致（发送面即时成立）。**义务 2 裁决：屏内尾注与七键口径零矛盾，PASS。**

## 义务 3 ｜ 五项门禁（亲跑）

| 项 | 命令 | 结果 |
|---|---|---|
| JSON 合法 | `python3 -c "json.load(package.json)"` | exit 0 ✓ |
| typecheck | `npm run typecheck`（tsc --noEmit） | exit 0 零输出 ✓ |
| pkg-structure | `npx vitest run test/unit/pkg-structure.test.ts` | 5/5 绿 ✓ |
| ui-isolation | `npx vitest run test/unit/ui-isolation.test.ts` | 12/12 绿（两门禁合计 17/17）✓ |
| 全量回归 | `npx vitest run` | 48 文件 / **546 用例全绿** exit 0 ✓ |

## 义务 4 ｜ F-A 非阻塞维持核对

- hostActions.ts:40（接口声明）+ :190-192（实现）原样保留；全仓 `.openSettings()` 调用点 grep exit=1 零命中——死代码性质复现确认，**非阻塞维持**（前次登记态，非本批义务面）。
- F-C（零 onDidChangeConfiguration → 原生 UI 改动不向活面板推送）：grep 复现零监听，设计现状未变，维持前次登记态，非违约面。

---

## 定论

**PASS**。前次复验两条 FAIL 主因（三键旧失实句残留 + 屏内尾注未同步）在 ccd932d **修复实效到位**，且未引入新失实面；五项门禁全绿。#61（含 732d85b 更正 + ccd932d 修复）按裁 A 全文一致性口径**满足其自带验收线**，可核销。

> 环境与清理：Node v24.x / vitest 5.1.0；全部探针为本仓只读命令，零 /tmp 副本、零变异注入（快速窗纪律）；`git status --porcelain` 检后仅本报告为唯一新增未跟踪文件。
