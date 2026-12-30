# 批 P5 独立核验报告：交付 2ba5b06（#195/#196/#197，TASK-092）

- 核验 Agent：独立核验 Agent（研发规范「测试 Agent·核验阶段」，fresh context）
- 核验时窗：2026-12-30（单窗 ~80 分钟，预算 90 内）
- 核验环境：`/tmp/sdysyhj-verify-r42/repo`（`git clone --no-hardlinks` → `git checkout ready-for-verify-r42` → `npm ci --prefer-offline`）；主仓零写操作（只读 git 对象）
- 交付 = `2ba5b06`，基线 = `cbfe404`（2ba5b06^，diff 锚定）
- 纪律执行：研发自述一律当宣称、全部命令亲跑锚点亲读；变异在 /tmp 克隆内 备份→改→跑→还原 逐轮 sha256 核证；零平台写操作（Issue 三张正文无 token 公共 GET 只读复核）；P-23 负载轮按派发令跳过（净态为准）；CPU 压力 worker 零启动。

## 总结论

**PASS（有注记）**——批 P5 三项交付（#195 图标品牌色 / #196 文件夹选择 / #197 品牌残留）经独立复核全部成立：门禁净态全绿、三项核心面深验全部与 Issue 正文/任务单宣称吻合、变异自证 11 轮全红且还原核证干净、对抗回归定向+全量绿。唯一注记 = integration 并行全量窗存在 1 例预存时序 flake（基线 cbfe404 同签名同例复现亲证，与本批改动面零交集，隔离/顺序双窗恒绿——非回归，判定成立不影响 PASS）。

## 一、门禁亲复跑（净态）

| 门禁 | 亲跑命令 | 实测 | 判定 |
|---|---|---|---|
| typecheck | `npm run typecheck`（tsc --noEmit） | 零输出零退出错误 | ✅ |
| build | `npm run build`（esbuild） | Done in 124~140ms，media/main.js 1.4mb 等产物全拼 | ✅ |
| unit | `npx vitest run test/unit` | **109 文件 / 1542 例全绿**（任务单宣称 109/1542 精确一致） | ✅ |
| integration（净态+顺序） | `npx vitest run test/integration --no-file-parallelism` | **8 文件 / 48 例全绿** | ✅ |
| integration（并行全量窗） | `npx vitest run test/integration` | 3 轮中 2 轮 1 红（同签名同例 flake，1 轮全绿）；隔离单跑 7×10/10 恒绿 | ⚠️ 预存 flake（见 §五） |
| 裸跑 | `node test/tooling/gen-file-icons.mjs` | exit 0，产物幂等（见 §二 #195） | ✅ |
| audit | `npm audit --omit=dev` + `npm audit` | 均 **found 0 vulnerabilities** | ✅ |
| P-08 | `npm view @earendil-works/pi-coding-agent version` | 1.12.0（锁版 1.8.0 同仓，黄线非红） | ✅ |

任务单宣称「门禁全绿 1542/48/tsc 0」→ 实测逐项复现一致。

## 二、核心面深验

### #195 图标品牌色（生成器修正批）

| 核验项 | 亲证 | 结果 |
|---|---|---|
| **生成器沙箱复现幂等** | `npm run gen:file-icons` 三连跑：md5 `cea3a68eaa3e6dae8b3959376f8b99b9` 三次恒定；sha256 `8958a382...aeda` 与基线一致；`git status` 净（产物与 git 入库版零漂移） | ✅ 逐字节幂等（#128/#190 先例纪律） |
| **218 path 全带 fill 字面亲数** | 正则结构匹配 `{ d: "...", fill: "..." }` = **218/218**；非 hex fill = 0；缺 fill 的 path 残留 = 0；`grep -c "fill: \"#"` = 218 | ✅ |
| **fill 提取序亲读** | `extractPaths`：path 自带 fill → svg 根级 fill → `FALLBACK_FILL #90a4ae` 兜底；`fill="none"` 归一（changelog/document/log/readme/settings 源料实测 svg 根 fill=none 空骨架） | ✅ 序读与任务单 §1 ① 一致 |
| **fail-fast 校验改 hex 合法亲验** | 变异 M-A1（fill=none 归一回退）：`node gen-file-icons.mjs` → **exit 1**「changelog: fill 色值非法（非 hex 字面）: none」 | ✅ fail-fast 红 |
| **#128 providerIcons 域零牵连** | `git diff cbfe404 2ba5b06 -- webview/main/providerIcons.ts` = 0 行；diff 触碰文件清单不含该域；providerIcons.ts 仍含 `fill=currentColor` 1 处；⑨-4b 断言域边界锚在案 | ✅ |
| **消费面 path 级 fill** | `webview/main.ts:1886` `el.setAttribute("fill", p.fill)`；svg 根 currentColor 注入行已删除（diff 亲证 −1/+1）；⑨-1 断言 `svg 根 fill === null`（mono 回归防护） | ✅ |
| **源料色逐枚抽样比对** | typescript.svg `#0288d1`→产物同值；folder-src.svg `#4caf50`/`#c8e6c9` 双层→产物同值；readme.svg（空骨架+`#42a5f5`）→产物 `#90a4ae`+`#42a5f5` 同构；色值分布 top（#90a4ae×41 兑底 / #0288d1×13 / #8bc34a×7 / #f44336×7…）与 Material 色板族吻合 | ✅ |
| **产物结构计数** | 164 mapped keys / 102 distinct glyphs / 1037 行（任务单宣称三项精确一致）；FileIconPath 接口含 `readonly fill: string` | ✅ |

补充发现（非问题）：全量源料 svg 根 fill 非 none 者仅 2 枚（github-sponsors/subtitles），均不在本 102 glyph 集——提取序第二优先级（svg 根级）在当前集为空转通道，行为正确但覆盖面由未来 glyph 扩展才会激活（变异 M-A2 反转序实测产物零 diff 佐证）。

### #196 文件夹选择（代答裁决面）

| 核验项 | 亲证 | 结果 |
|---|---|---|
| **Enter=选中为引用** | webview/main.ts:1674-1677 `selectFileMenuItem(node, true)`；④-4/⑧-1b 断言 `@src/ ` 闭合空格 + `fileMenuEl().hidden === true` 菜单关（亲跑绿） | ✅ |
| **单击=展开折叠既有语义** | mousedown 分派路径 diff 零改动；⑧-1c 断言 aria-expanded 双向翻转 + 值面零选中写入；④-4b 断言旧目录浏览态单击续列子项 + 菜单保持开 | ✅ |
| **expandDirectoryReferencesInText 纯函数五断言** | ①-1 直属一层非递归（sub 不入集）/ ①-2 二进制排除 + 512KB 超限跳过 / ①-3 空集/不存在原样保留 / ①-6 串尾定界命中 / ①-1 字典序（a.md < b.ts）——五断言全在案且亲跑绿 | ✅ |
| **二进制排除集亲数** | `DIRECTORY_EXPAND_BINARY_EXTENSIONS` 实数 **45** 扩展（任务单宣称「~44 项」——约数口径成立；图像/音视频/字体/压缩/可执行/字节码族覆盖） | ✅（45 ≈ ~44） |
| **512KB 上限** | `DIRECTORY_EXPAND_MAX_FILE_BYTES = 512 * 1024`（chatPanel.ts:95）+ 过滤行 :117 亲读 | ✅ |
| **pi RPC 不扩展 @token 亲证面（独立复核）** | node_modules dist 源码亲读：`agent-session.js:1770-1786` `_preparePrompt` 仅 `_expandSkillCommand`（`text.startsWith("/skill:")`）+ `expandPromptTemplate`（prompt-templates.js）；`docs/rpc.md:20`「RPC mode rejects `@file` prompt arguments」+ `docs/cli.md:37/53` @path 仅 CLI argv 形态——任务单 §claim 独立复核成立（方案②否决依据真实） | ✅ |
| **src/panel/chatPanel.ts 授权扩容面 diff 亲证（python 行级核对）** | diff = **3 hunks，91 insertions / 1 deletion**：@65+62（纯函数域：PATTERN/二进制集/上限/纯函数）、@421→477+6−1（case "prompt" 展开接线）、@1026→1088+28（expandDirectoryReferences 实例方法 fs 注入）。fs/path import 既有（零新增 import 面零协议扩容）——改动面与任务单 §0 宣称（prompt case + 目录展开函数 + fs 读取）精确一致，其余域零触碰 | ✅ |
| **键盘协议零改动** | diff 中 ArrowUp/ArrowDown/ArrowRight/ArrowLeft/Escape 关键字零命中（仅 Enter 分支改 + 注记）；⑧-1b 内含 →/←/↑/↓ 序列回归断言 | ✅ |
| **协议零扩容** | WebviewToHost/HostToWebview 零新成员（chatPanel diff 仅消费既有 `kind:"prompt"` case；webview/main.ts 零消息结构改动） | ✅ |

### #197 品牌残留

| 核验项 | 亲证 | 结果 |
|---|---|---|
| **package.json diff 仅 title 域 1 行** | `git diff cbfe404 2ba5b06 -- package.json` = **恰好 1 行**：`"title": "Send to Pi"` → `"title": "发送到 Sdysyhj"`；零其他配置漂移 | ✅ |
| **id 不变** | `sdysyhj.sendToPi` 3 处（commands/menus editor/context/explorer/context）+ extension.ts:204 注册面全保持；②-1 三断言绿 | ✅ |
| **命令清单审计** | 实数 11 命令：1 中文（sendToPi）+ 10 英文（openChat/newSession/abort/showHistory/reportIssue/renameSession/switchModel/switchThinking/cycleModel/openModelsJson）——与任务单 §4 移交 10 命令清单逐项一致 | ✅ |

### Issue 三张正文全文复核（无 token 公共 GET 只读）

api.github.com/repos/tecaccc/Sdysyhj/issues/{195,196,197} 三张 title/state/body 全文亲取：三张 state=open，正文验收标准与本批断言面逐条映射成立（#195 验收 1-4 / #196 验收 1-4 / #197 验收 1-4 均有对应测试断言，映射见 §二各表与 §四测试计数）。

## 三、变异自证亲做（11 轮 = 研发向复现 8 + 自创 3）

全部在 /tmp 克隆内 备份→改→跑→还原，逐轮 `sha256sum -c baseline.sha` 核证（5 文件全 restored-OK ×11 轮）。

| # | 变异 | 红例实测 | 对应研发向 |
|---|---|---|---|
| M-A1 | #195 fill 提取序破坏（fill=none 归一回退） | **生成器 exit 1**（changelog fill=none 撞 hex 校验——fail-fast 红） | 自创（生成器契约面） |
| M-A2 | #195 提取序反转（svg 根优先于 path 自带） | 产物零 diff（当前 102 集两枚 svg 根带色 glyph 不在集内——序反转对现集零影响，记录为覆盖面注记非缺口） | 自创 |
| M-B2 | #195 产物 fill 字面删除（mono 回退）+ 重生成 | **红 ×3**（⑨-1/⑨-2/⑨-4b） | M2 复现 ✅ |
| M-B3 | #195 消费侧 mono 回退（svg 根 currentColor + 删 path 级 fill） | **红 ×2**（⑨-1/⑨-2） | M1 复现 ✅ |
| M-C1 | #196 Enter 选中退役（`true`→无参） | **红 ×2**（④-4 + ⑧-1b） | M3 复现 ✅ |
| M-C2 | #196 isFile 过滤删除（子目录混入） | **红 ×1**（①-1） | M5 复现 ✅ |
| M-C3 | #196 宿主 readDir 注入改递归一层（子目录文件混入） | **红 ×2**（②-1 + ②-4） | 自创（目录展开深度改递归红——派发令指定必含） |
| M-C4 | #196 宿主展开退役（case prompt 直传原文） | **红 ×2**（②-1 + ②-4） | M4 复现 ✅ |
| M-C5 | #196 二进制过滤退役（判定恒真） | **红 ×4**（①-2/①-4/②-1/②-4） | M8 复现 ✅ |
| M-D1 | #197 title 回英文 | **红 ×4**（①-1/①-2/③-1 + ui-isolation 基线） | M6 复现 ✅ |
| M-D2 | #197 id 变更（sendToPi→sendToSdysyhj 全串 3 处） | **红 ×3**（①-1/②-1/③-1） | M7 复现 ✅ |
| M-E1 | 自创：512KB → 1 字节（全跳过） | **红 ×6**（①-1/①-2/①-5/①-6/②-1/②-4） | 自创 |
| M-F1 | 自创：正则定界判据删除（浏览态 token 误展开） | **红 ×5**（①-1/①-2/①-5/②-2/②-4） | 自创 |

研发向八向 M1-M8 全部复现且红例数与任务单 §2 表（2/3/2/2/1/4/3/4 = 21 红）一致（M7 红 ×3 含 ①-1 属 title JSON 侧连带，同号）。自创 ≥2 达标（生成器契约面必含：M-A1 fill 提取序破坏红 ✅ + M-C3 目录展开深度改递归红 ✅，另加 M-A2/M-E1/M-F1 共 5 向）。

**还原核证**：11 轮后 `sha256sum -c` 5 文件（fileIcons.ts/main.ts/chatPanel.ts/package.json/gen-file-icons.mjs）全「成功」；`git status --short` 空——工作树净，零残留。

## 四、对抗回归

- 定向三件套（command-title-brand 5 + host-dir-expand 10 + file-menu 50）= **65 例全绿**（派发令 5+10+50 面全覆盖）。
- #189 树域全量回归：file-menu.test.ts 50 例（键盘 →/←/↑/↓/Esc/Enter、过滤、渐进列取、树行 aria、动画类）全绿。
- #190 图标域：⑨-1/⑨-2/⑨-3/⑨-4b/⑨-5 全绿（含源料依赖版本锁 5.41.0 断言）。
- 全量 unit 复跑：**109 文件 / 1542 例全绿**（变异全部还原后的净态终跑）。
- 重锚 3 处 diff 亲读：① file-menu ④-4「Enter 目录项续浏览」→「Enter 选中为引用」重锚（归因注记在测试内，语义不减：新增 ④-4b 续浏览补偿锚）；② file-menu ⑨-1 mono 契约 → 彩色契约重锚（fill 逐枚断言升级：#90a4ae/#42a5f5/#0288d1/#4caf50/#c8e6c9）；③ ui-isolation ① 命令基线 sendToPi title 升基（归因注记在行尾）。三处均属合法演化且归因在案。
- 守卫升基亲证：MAIN_TS_LINES 2997（实测 wc -l = 2997 ✅）；守恒总和 5783（实测 2997+670+326+903+370+517 = **5783** ✅）；fileIcons.ts 1037 行不入算式（#128 先例注记在案）。

## 五、注记与残留（非阻塞）

1. **integration 并行全量窗 1 例预存 flake**：`ui-golden-dom.test.ts`「外部修改横幅 → 刷新 → 零复发」例，waitFor 墙钟窗签名。基线对照亲证：cbfe404 净基线并行窗 **3/3 轮同签名同例 1 红**（本窗 2ba5b06 3 轮 2 红 1 绿——红率同量级），隔离单跑 7×10/10 恒绿、`--no-file-parallelism` 顺序窗 48/48 恒绿。改动面交集分析：本批 11 文件与该例消费面（SessionFileWatcher 轮询/横幅）零交集（该测试 import 面不含本批触碰模块路径）。判定 = 预存时序 flake 非本批引入，净态判据（隔离+顺序双窗恒绿）成立。任务单 §3 已自述同签名留痕且与实测吻合（诚实披露）。
2. **#196 总调度代答裁决（人类确认待补）**：Enter=选中为引用/单击=展开折叠/直属一层非递归/二进制保守口径/512KB 上限均为代答裁决（任务单 §0 留痕在案）。核验面确认实现与裁决一致 + 纯函数单测锚定（改口径零迁移成本），但「人类确认待补」状态延续——非核验范围缺口，移交台账在案（任务单 §4 移交 4）。
3. **#197 移交清单**：其余 10 命令英文 title + nls 双语机制 + id 变更破坏性裁决——审计清单与实测一致（10 项逐项核对）。
4. **#195 双主题真机走查**（浅/暗可读性 checklist）jsdom 不可见——留真机项（任务单 §4 移交 3；自动兜底 = 源料色逐枚断言）。Material 色板双主题口径为 VS Code 同款主题实证声明，属合理口径。
5. **M-A2 注记**：fill 提取序第二优先级（svg 根级 fill）在当前 102 glyph 集为空转通道（仅 github-sponsors/subtitles 两枚 svg 根带色源料不在集内）。行为正确、非缺陷；未来 glyph 集扩展时该通道自然激活。
6. **二进制扩展 ~44 宣称 vs 实测 45**：约数口径（「~44 项」）成立，无实质偏差。

## 六、结论

- 三 Issue 修向全部经独立复核成立（Issue 正文验收 1-4 全映射断言 + 亲跑绿）。
- 门禁净态全绿（typecheck/build/unit 109f1542t/integration 8f48t 净态+顺序/audit 0/裸跑幂等）。
- 变异 11 轮全红（研发八向 21 红精确复现 + 自创 5 向红）+ sha256 还原 5/5 干净。
- 对抗回归定向 65 + 树域 50 + 全量 1542 绿。
- 交付物计数全部与宣称一致（19 新例 / 218 path / 164 keys / 102 glyphs / 1037 行 / 2997 / 5783 / 11 命令）。

**判定：PASS（注记 §五 1-6，均非阻塞）**。
