# TASK-102 ｜ 批 P10：正文字排系统（#209）+ 工具卡卡身呼吸（#210）

> 来源：两张 Issue 正文为权威规格（匿名 REST 亲读 `issues/209` / `issues/210`，2026-12-31 建号；
> 调研载体 = `docs/tasks/TASK-100-typography-ourcards.md`——背景参照，正文为权威）。
> 本单 = 执行任务单（实现 + 红先测试 + 变异自证 + 门禁自测留痕）。
> **P-21 防撞亲证**：开工 `grep -rn "TASK-102"` 全仓零命中 ✅。
> 写域：tokens.css / messages.css / toolcardsTyped.css（+ syntaxTheme.css 评估——结论零改动，
> pre 块面落点 = messages.css，§2 留痕）/ test/unit/** / 本单。styles.css = esbuild 生成物
> （改模块后 `npm run build` 重生成）。git 一切写零触碰（`.gitignore` M 态预存登记零触碰）。

## §0 骨架断点（开工 15 分钟内落档——断点耐久）

- **基线**：HEAD = 922d90c；工作树仅 `.gitignore` M（预存，零触碰）。
- **#209 十二项映射（本仓形态）**：
  1. 正文 14px → 新 token `--sd-font-body-xl`（基号 ×1.08 圆整）消费于 `.md`；
  2. 行高 1.55 → **定夺 = 既有 `--sd-line-height-body` 值调整 1.7 → 1.55**（不新增 md 行高
     档：`[data-lines]` 流式占位（visualPolish.css）与 `.toolcard-output-md` 富渲染两消费面随
     var 引用自动联动——新增档将造成占位基准脱钩且 visualPolish.css 在本批写域外）；
  3. 字距 .003em → 新 token `--sd-letter-spacing-md`（UI 微标签 0.01em 不动）；
  4. antialiased → body（#87 字基载体）+ 恰一处；
  5. #87 基座（0.5 / synthesis none / mono 拦截）零触碰；
  6. em 间距：p .7em / ul·ol .8em+2em / li .45em / 嵌套 .3em / 标题 1.5em 0 .7em；
  7. 标题阶梯 h1-h6（600=semibold token / 1.3；h6 = normal 斜体 muted——裸数字 font-weight
     禁区 → `normal` 关键词 = 400）；
  8. 行内 code 裸态（零底色 / .1em 0 / mono .9em；#192 断行防护保持）；
  9. pre 块面 10px 圆角（新 token `--sd-radius-code`）+ 1px 78% 边框（新派生 token
     `--sd-code-border`）+ 12 14 内距（12 = `--sd-space-md` 收编）+ 内 code 行高 1.5
     （code-bg / mono 基号 `--sd-font-mono-size` 保持——#106 独立可控面不脱钩）；
  10. 链接 1px/2px/50%（派生 token `--sd-link-underline` = currentColor 50% 透明；hover
      currentColor 全实 = 加深）；链接色既有 `--sd-link` 接线保持；
  11. blockquote 3px 左线（`--sd-border-strong`）+ opacity .85；表格 compact .92em + 仅行底线
      （#152 colgroup CJK 列宽对齐核在 visualPolish.css `col` 规则——零触碰保持）；
  12. mono 归一决策点 → **默认保持 #87① 拦截**（`font-size-adjust: none` 继承拦截不动；
      异议留 Issue 评论区裁决——本单不引入 .51 归一）。
- **#209 容器口径（定夺留痕）**：四容器为 Pendant 逆向命名；本仓 markdown 渲染面 = `.md`
  （message-content 等价——用户/助手正文同载体）。`.toolcard-output-md`（tool-markdown 等价）
  的字号面驻 visualPolish.css（本批写域外，12px 保持；行高随 token 值调整自动联动 1.55）。
  `.thinking-content` 等价面 = `.thinking-text` 为纯文本 mono pre（#47 域，非 markdown 容器）；
  `chat-inline-markdown` 本仓无对应渲染面。域外 delta（Issue 表未列，不扩域）：strong/b 600、
  hr、.md 容器 overflow-wrap——保持现状。
- **#210 三处 + 组卡头**：`.toolcard-head` 5→9px（横向 10 不动；行盒 ≥33px 判据 = 9×2 +
  font-md 12px × 1.55 = 36.6px）；`.toolcard-body` 8→12px（12 = `--sd-space-md` 收编）；
  `.toolcard-args`/`.toolcard-output` 6→8px（8 = `--sd-space-sm` 收编；横向 sm 不动）。
  **组卡头同步定夺**：`.toolcard-group-head` 同步 5→9px（#70 ③「同构同值」不变量保持 +
  工具卡形态单源观感；toolcardsTyped.css 在写域内的卡身密度档唯一直接受众）。组卡体
  `.toolcard-group-body`（xs/sm 4px 8px）非 #210 命名面且从未与单卡体同值——不动。
  **形态否决记录（入册防回潮）**：Pendant 工具卡形态（`<details>` 单卡 + `file-exploration-
  group` 聚合组）经人类 Demo 评审否决——不采纳；本仓 toolcard 实现（summary 五段头 + 参数/
  输出节 + 复制钮）为唯一形态；运行态语义零变化（elapsed #53 / 状态图标 #96 不动）。
- **共享规则拆分**：`.md pre.code-block, .thinking-text, .toolcard-args, .toolcard-output` 组块
  拆为「mono 基底（thinking/args/output，6px 基底）+ args/output 内距覆盖（sm 档）+ pre 块面
  独立规则」——连带 mono 载体/拦截复位计数 26→27、mono 基号消费 3→4（visual-typography 改锚）。
- **测试**：新簿 `test/unit/visual-typography-batchP10.test.ts`（CSS 源码断言，循 visual-*
  既有模式）；红先 = 14px/1.55/9px 判据实现前跑红留痕。改锚 = visual-typography（1.7→1.55 /
  mono 计数 26→27、3→4 / semibold 8→9）、visual-spacing（卡头 5→9 / 卡体 sm→md / space-md
  1→2）、inline-code-overflow-batchP1（行内 code 形态面改锚裸态）、webview-split-guard
  （模块行数 pin + 总行重锚）。
- **断点**：无阻断断点（四门禁全绿——终态见 §3/§5；遗留口径记录面见 §5）。

## §1 变异自证（P-10 三向，/tmp 备份 → 变异 → npm run build 重生成 → 定向跑 → sha256 核证还原）

备份基座 = /tmp/task102-mut/（tokens/messages/toolcardsTyped 三模块 + backup.sha256）。

| 向 | 变异 | 定向跑红点（新簿 visual-typography-batchP10） | 还原核证 |
|---|---|---|---|
| ① | 正文 14px 回退 13px（--sd-font-body-xl 系数 1.08 → 1.0） | 1 红：「token 档值字面锚」系数锚捕获 | sha256 三文件全对 ✔ |
| ② | 行高/字距回退（--sd-line-height-body 1.55 → 1.7 + --sd-letter-spacing-md 0.003em → 0.01em） | 2 红：「档值字面锚」字距锚 +「行高定夺」1.55 字面锚（旧值 1.7 退役哨兵同步红） | 同上 ✔ |
| ③ | 卡头内距回退 5px（.toolcard-head + .toolcard-group-head 9px → 5px） | 2 红：「卡头垂直内距」字面锚 +「卡头行盒 ≥33px」算术锚（5×2 + 12×1.55 = 28.6 < 33） | 同上 ✔ |

还原后全量复跑：unit 1631/1631 绿 + typecheck 0 错 + styles.css 重生成（模块哈希与备份一致）。

红先留痕（实现前）：新簿盲跑 20 红 / 5 绿（缺位判据全红；绿 5 = #87 基座 / 首尾清零 /
#152 col / UI 基号 / 形态锚零回退哨兵——均为回归面预期保持项）。

## §2 落点留痕

- syntaxTheme.css：评估后零改动——pre 块面（10px 圆角/78% 边框/12 14 内距）落点 =
  messages.css `.md pre.code-block` 独立规则（共享组块拆分）；hljs 桥零涉。
- visualPolish.css：零触碰（写域外）——`.md > [data-lines]` 占位与 `.toolcard-output-md`
  随 `--sd-line-height-body` var 引用自动联动 1.55（字号面 12px 保持——#154 同源口径部分
  承接，字号面升级须新 Issue）。
- 井号纪律：三模块新注释中 106/147（及 209/210 在 toolcardsTyped 扫描段）一律裸号书写
  （三位 hex 形撞形避让——#105 预研陷阱口径，messages-toolcards / aggregation-v2 /
  batchC 三段裸色扫描与 visual-typography #10[36] 全文锁的亲证约束）。

## §3 门禁自测（全部亲跑，工作目录 HEAD 922d90c）

| 门禁 | 结果 |
|---|---|
| npm run typecheck | 0 错（tsc --noEmit 零输出） |
| npm run build | ✔（styles.css 4093 行重生成；split-guard ④ 新鲜度锁绿） |
| npm run verify:unit | 119 文件 / 1631 例全绿（基线 118 文件 1606 例 + 新簿 1 文件 25 例） |
| npm run verify:integration | 8 文件 / 48 例全绿（已知预存 flake 签名 ui-golden-dom
  golden-timing-interleave 本轮未触发——未遇同签名红，无需四判据定性） |

改锚清单（既有测试合法演化，逐处 P10 重锚注记）：visual-typography（1.7→1.55 ×2 /
mono 载体 26→27 / 复位 26→27 / mono 基号消费 3→4 / semibold 8→9）；visual-spacing
（xs 96→94 / sm 恒 50 三向相抵 / md 1→3 / radius-sm 60→59 / 卡头 5→9 双头 / 卡体
sm→md）；inline-code-overflow-batchP1（.md code 形态面改锚裸态——防护面零回退）；
control-shape-unify-batchP1（圆角值域四值 → +--sd-radius-code 第五档入册）；
webview-split-guard（模块行数 pin tokens 314 / messages 795 / toolcardsTyped 283 +
总行 3952→4093）。

## §4 写域清单（git status 亲证，零越域）

- `webview/styles/tokens.css`（+22：行高 1.55 值调整 + 五新 token + body antialiased）
- `webview/styles/messages.css`（677 → 795：正文字排系统元素域 + 共享组块拆分 + 卡身呼吸三处）
- `webview/styles/toolcardsTyped.css`（+1：组卡头同步注记）
- `webview/styles/styles.css`（生成物——npm run build 重生成，禁手编纪律遵守）
- `test/unit/visual-typography-batchP10.test.ts`（新簿 25 例）
- 改锚 5 件：visual-typography / visual-spacing / inline-code-overflow-batchP1 /
  control-shape-unify-batchP1 / webview-split-guard
- `docs/tasks/TASK-102-batchP10-typography.md`（本单）
- 零触碰：webview/main.ts、src/**、composer*/headerMenus/inputFace/visualPolish
  /syntaxTheme/shellPassthrough/settingsScreen CSS、git 写、`.gitignore`（M 态预存）、demo/

## §5 断点与遗留

- **无阻断断点**：四门禁全绿、三向变异红、写域零越域。遗留为记录性口径（非缺口）：
  ① .toolcard-output-md 字号面 12px 保持（§2）；② strong/b 600、hr、.md 容器
  overflow-wrap 三项为 Demo 全量与 Issue 12 项表之差——表未列即不扩域（§0）；
  ③ mono 归一决策点异议留 Issue #209 评论区裁决（本单默认保持拦截）。
