# TASK-013 批次独立核验报告(R-24 供应链安全修复 / Issue #22)

> 核验对象:TASK-013「R-24 供应链安全修复」(已提交 `4d543b3`),任务单 docs/tasks/TASK-013-r24-supply-chain-fix.md(验收口径 §2),Issue #22
> 核验者:独立核验 Agent(fresh context,不采信研发自述;commit message 与任务单仅作线索)
> 核验时点:2026-12-02 19:15–19:50(本机)｜ HEAD = `4d543b3`(`4d543b3b265cfec3a57698274af0ab8b71ccd171`),工作区干净,核验全程后 `git status --porcelain` = 0 条
> 核验方式:门禁亲复跑 + GitHub Advisory API 与 npm audit 双源亲查 GHSA ranges + lock/实装双面核对 + **runtime 模块解析探针**(`module.registerHooks` 全程拦截 pi 子进程 CJS+ESM 解析面,/tmp 隔离零仓库污染,用后已清)+ /tmp 独立复刻(修复前 lock audit 复现、无 lock 从零重生成、npm pack 抽取 7.0.6/11.0.3 对照指纹)
> 结论口径:任何一项实质 FAIL 即批次 FAIL;边缘疑点列观察项不阻塞

## 结论:**FAIL**(新发现 C1:overrides 未作用于实际执行面——随 vsix 装运的 pi 运行时为冻结自包含 bundle,内联的漏洞版 cross-spawn 7.0.6 / minimatch 11.0.3 原样装运并可执行;被 override 的修复版副本全程零加载)

门禁与树级修复面(§2 五条硬约束的**字面**)全部满足;但其中两条的证据语义经独立链路推理证伪(见 §4.1/§4.2),且 R-24 缺陷本体(advisory 命中**随 vsix 装运的 pi 运行时**)在执行面上未消除——`npm audit = 0` 是依赖树视图的清零,不是装运执行面的清零。

---

## 1. 门禁亲复跑 —— PASS(全部亲跑,零采信)

| 门禁 | 命令 | 结果 | 独立证据 |
|---|---|---|---|
| typecheck | `npm run typecheck` | ✅ exit 0 | tsc --noEmit 零输出 |
| build | `npm run build` | ✅ exit 0 | dist/extension.js 90.2kb + map;media/main.js 573.0kb / main.css 12.7kb;esbuild 双段零报错 |
| verify:unit | `npm run verify:unit` | ✅ 18 文件 / **193 用例**全绿(4.40s) | 计数与任务单口径一致 |
| verify:integration | `npm run verify:integration` | ✅ 8 文件 / **43 用例**全绿(3.97s) | 计数与任务单口径一致 |
| npm audit | `npm audit --package-lock-only` | ✅ **found 0 vulnerabilities**,exit 0 | 本机 registry advisory DB 实查 |

**pi-real-smoke 独立真跑**(`npx vitest run test/integration/pi-real-smoke.test.ts --reporter=verbose`):✅ 1/1 真跑非 skip(describe.skip 分支未触发——探测成功才入套),818ms;控制台留痕原文:
`[pi-real-smoke] 本机 pi --version 实测:1.5.2`;`[pi-real-smoke] pi 解析路径(which pi):/data/workspace/Sdysyhj/node_modules/.bin/pi → 实路径:/data/workspace/Sdysyhj/node_modules/@earendil-works/pi-coding-agent/dist/bundle/cli.js`;get_state 响应 success=true + id/command 回显 + sessionId/model.id 契约字段(真实 JSONL RPC 握手,零 mock/fake import)。测试本体亲读:无 skip 注入、无 FAKE_* 环境变量。

## 2. overrides 修复面独立验证(树级)—— PASS

### 2.1 四条 GHSA ranges 亲查(GitHub Advisory API + 修复前 lock audit 复现,双源一致)

修复前 lock(`4d543b3^` 的 package-lock.json,置于 /tmp 复现)`npm audit --package-lock-only --json`:metadata = 1 high + 3 critical,共 4;四条 advisory 的 vulnerable ranges 与 chosen 修复版对照:

| GHSA | 严重度 / CVE | 包 | vulnerable range(双源亲查) | 修复版 7.1.2 / 11.0.10 判定 |
|---|---|---|---|---|
| GHSA-ghv9-86vm-4v8m | critical / CVE-2026-137199 | cross-spawn | `>= 7.0.0, < 7.1.0`(fixed 7.1.0) | **7.1.2 在界外** ✅; advisory 原文:"Command injection on **Windows** when spawning batch files…**Other platforms aren't affected**" |
| GHSA-cf2h-pxjq-68xw | high / CVE-2026-140008 | minimatch | `>= 11.0.0, <= 11.0.6` | **11.0.10 在界外** ✅ |
| GHSA-c859-jr93-m5j4 | medium / CVE-2026-140006 | minimatch | `>= 7.4.0, <= 11.0.7` | **界外** ✅ |
| GHSA-hqmv-qgp3-jx75 | medium / CVE-2026-140007 | minimatch | `>= 11.0.3, <= 11.0.7` | **界外** ✅ |

四条均 published 2026-12-01,与任务单 §1 相符。注:任务单「1 high + 3 critical」为 npm audit 元数据口径(按受影响树条目计:cross-spawn critical + minimatch high + pi-mcp/pi-coding-agent 随链 critical);advisory 本体严重度为 1 critical + 1 high + 2 medium(观察项 O3)。

### 2.2 node_modules 实装版本亲验(含 pi 树内路径)

- lock 与磁盘全树 find 双验:**全树恰一份** `node_modules/cross-spawn`(**7.1.2**)与一份 `node_modules/minimatch`(**11.0.10**)——hoisted 顶层副本即 pi 树(pi-coding-agent/pi-mcp 反依赖解析目标),无任何嵌套第二副本。
- 反依赖扫描(lock 全 269 条目):声明 cross-spawn/minimatch 的**只有** pi-coding-agent(精确锁 7.0.6 / 11.0.3)与 pi-mcp(7.0.6)三边——override 作用半径 = 恰好 pi 运行时树,**命中范围外零外溢**(树级)成立:树内无其他消费方,树外(dev 工具链)无 cross-spawn/minimatch 声明。

### 2.3 lock 变更面核对

`git show 4d543b3` 全 diff 亲读 + 前后两版 lock 程序化比对:
- 变更条目恰 3 个:根条目 version `0.1.9→0.1.11`(含头部 version 字段共 2 处 hunk,与 package.json 0.1.11 一致——「陈旧 version 字段同步」注记属实)、`node_modules/cross-spawn` 7.0.6→7.1.2、`node_modules/minimatch` 11.0.3→11.0.10(minimatch 条目内含 dep 边 `@isaacs/nonrecursive-glob-match ^1.0.3→^1.1.0` 与 engines `18||20||>=22 → 20||>=22` 同步)。
- **包集合零增减**:前后均 269 条目(268 包 + 根),only-in-before / only-in-after 均为空数组;任何字段变更条目 = 上述 3 个。「268 零增减」复证成立。
- git stat:package.json +4(overrides 块)、package-lock.json 20 行(±10)——与 commit 自述一致。

### 2.4 装运面(.vscodeignore 亲读 + 产物抽查)—— 字面成立,链路证伪(→§4.1)

- .vscodeignore 逐行亲读:排除面 = `.vscode/ .vscode-test/ .github/ src/ webview/ test/ docs/ node_modules/.bin/** node_modules/**/test/** node_modules/**/*.ts node_modules/**/*.map` 等本地面;**不排除** node_modules 包体。故 vsix 同时装运:`node_modules/cross-spawn@7.1.2`(修复版)与 `node_modules/minimatch@11.0.10`(修复版)、以及 `node_modules/@earendil-works/pi-coding-agent/dist/bundle/chunks/*.js`(冻结 bundle)。「修复版随 vsix 装运」**字面为真**。
- 产物抽查:dist/extension.js 与 media/main.js 内 `cross-spawn|crossSpawn|minimatch|Minimatch` 计数 = **0**(esbuild.mjs `external: ["vscode","@earendil-works/pi-coding-agent"]`——插件本体不内联 pi 栈,仅 require.resolve 定位 + 子进程 spawn)。插件进程内无 cross-spawn/minimatch 执行面。
- 但修复版副本是否**被装运的 pi 运行时加载**——链路推理与 runtime 实测均证伪(§4.1,本报告核心)。

## 3. pi-real-smoke 独立真跑 —— 测试本身 PASS;其「overrides 兼容性核心证据」语义**落空**(§4.1)

真跑留痕见 §1(非 skip、真实握手、版本/路径实证)。但任务单 §2 赋予该用例的证明对象是「pi 1.5.2 运行时**带被 override 的 spawn/匹配栈**完成真实 RPC 握手」——经 §4.1 runtime 探针实证,pi 运行时(bundled 入口)**从不加载**被 override 的副本,该用例在此轴上结构性恒绿(overrides 无论写什么都不可能使它失败),承担不了该证明职能。

## 4. 对抗审查 —— 新发现 C1(阻塞)+ 四项复核

### 4.1 **C1(关键,判 FAIL 的依据):overrides 的终极失效面——pi 运行时是冻结自包含 bundle,依赖树 override 触达不到执行面**

证据链(全部亲测):

1. **执行入口 = 冻结 bundle**:`src/bridge/rpcTransport.ts` `defaultResolveBundledCli` 候选序 `[<pkg>/dist/bundle/cli.js, <pkg>/dist/cli.js]`,首选存在即用;pi-real-smoke 实路径留痕同证(→ `dist/bundle/cli.js`)。该 bundle 为上游发布时预构建产物,esbuild 全内联形态(chunks/ 80 文件)。
2. **漏洞代码内联于 bundle 且随 vsix 装运**:chunk-36QC74V4.js 含 `__commonJS({"node_modules/cross-spawn/index.js"(…)`、`lib/parse.js`、`lib/enoent.js`、`util/escape/readShebang/resolveCommand` 及 isexe/which/path-key/shebang-* 全家;chunk-VEJDBY3O.js(主运行时 chunk,cli-runtime.js 首个 import)内联 minimatch 实现(`minimatch/Minimatch/braceExpand/GLOBSTAR` 公共 API 22 处命中)。.vscodeignore 不排除 .js——**冻结的漏洞版代码随 vsix 原样装运**。
3. **内联版本指纹亲验(npm pack 抽取 7.0.6/11.0.3 对照)**:bundle 内联 cross-spawn 含 `isCmdShimRegExp`(7.0.6 指纹,2 处)、**无** `isBatchFileRegExp`/`trailingDotsAndSpacesRegExp`(7.1.x 修复特征,实装 7.1.2 有 5 处)→ 内联 = **7.0.6 漏洞版**;bundle 内联 minimatch escape 为纯三元链形态、**无** 11.0.8+ 的前导 `#`/`!` 处理与 `@(!)` 字面量(全 chunks 0 命中)→ 内联 = **11.0.3 漏洞版**(与 pi 1.5.2 声明依赖一致,发布时冻结)。
4. **runtime 模块解析探针(决定性)**:`module.registerHooks`(CJS require + ESM import 双拦截)预加载注入 pi 子进程,完整复刻 smoke 握手(get_state,success=true):全程 **1472 次**模块解析记录中——仓库树内 pi-coding-agent 包**外**的加载仅 `jiti`(pi-coding-agent 自身声明依赖);`cross-spawn` 解析 **7 次全部来自 `/home/connor/.pi/agent/npm/node_modules/cross-spawn`(用户侧 pi 扩展树,实装 7.0.6 漏洞版)**;`minimatch` 外部解析 **0 次**。即:**被 override 的修复版副本(node_modules/cross-spawn@7.1.2 / minimatch@11.0.10)在整个真实运行中零加载**;bundle 的 cross-spawn/minimatch 以内联闭包执行,不经过模块解析器。
5. **执行向量定性**:内联 cross-spawn 的消费点 `spawnProcess`:`process.platform==="win32" ? import_cross_spawn(...) : nodeSpawn(...)`——cross-spawn 代码仅在 **Windows** 分支执行(与 GHSA-ghv9「仅 Windows 受影响」一致);内联 minimatch 位于主运行时 chunk 的匹配路径(全平台)。

**结论**:R-24 修复在依赖树面(audit 视图)成立;在装运执行面上,随 vsix 装运并被执行的 pi 运行时仍携带 cross-spawn 7.0.6(win32 命令注入向量,critical)与 minimatch 11.0.3(三条 advisory 向量,全平台)——**缺陷本体未消除**。研发自述两处不实:①「pi 1.5.2 带被 override 的 spawn/匹配栈完成真实 RPC 握手」——前提为假(握手运行在内联栈上;Linux 上 spawn 连内联 cross-spawn 都不经由);②「装运面:修复版随 vsix 装运」——文件级为真、功能级为零加载死重。任务单 §2 失败回路(「pi-real-smoke 或门禁因 overrides 失败→回退」)未覆盖「树面过、执行面不过」形态,需总调度重新裁决(候选出口:上游 pi 修复版跟踪+风险如实文档化[路径②]、或从源码以修复版依赖重打 bundle、或明示改判验收口径为树级——均非本核验职权)。

### 4.2 ⑥⑦ 门禁对 overrides 字段 —— 无误报(任务单预警的「⑦ 误判 overrides 包名为未消费」不成立,独立验证完毕)

- ⑦ 代码亲读:遍历对象 = `pkg.dependencies + pkg.devDependencies` 两块键集;`overrides` 为独立顶层字段,**不在 ⑦ 扫描面**。实证:src/ webview/ test/ esbuild.mjs 对 cross-spawn/minimatch 的 import/require 消费 = **零**(grep 亲测)——若 ⑦ 扫描 overrides 键则必红;ui-versions 套件随 193 全绿即反证不扫描。
- ⑥ 键数一致:原文键计数(字符串感知字符级)与解析后递归键计数对 overrides 的 2 个键**两侧同计**,不误报;⑤/①~④ 均只作用于依赖两块,不受影响。
- 附:②「零范围前缀」仅约束依赖两块;overrides 值 `7.1.2`/`11.0.10` 本亦为精确版。

### 4.3 overrides 语义持续性(未来 lock 重生成/其他批次 install)—— 锚点稳定,非字节稳定

- /tmp 独立复刻(仅 package.json,无 lock)`npm install --package-lock-only`:从零重生成树中 cross-spawn = **7.1.2**、minimatch = **11.0.10**,audit = 0——overrides 锚点跨 lock 重生成持续生效(实测)。
- 现行 lock 对 `npm install` 再入场稳定:`npm ls` exit 0(树↔lock 严格一致,无 extraneous/invalid)。
- 观察项 O2:从零重生成与本仓 lock 的**可选平台依赖集**有差(265 vs 269 条目:vite/rolldown 链可选绑定 `napi-windows-process-start-time` vs `@rolldown/binding-wasm32-wasi + @emnapi/*`)——lock 重生成非字节稳定(registry/平台条件解析时序),与本次两锚点无关,但「重生成即复现同 lock」的假设不成立。

### 4.4 「208 个 removed packages」定性复核 —— 与研发自述自洽(可证部分已独立证实)

lock 面零集合变化已亲证(§2.3);现 node_modules 与 lock 严格一致(`npm ls` 0 problems;deduped / UNMET OPTIONAL zod 属正常形态);208 个物理删除发生在 dev 的 `npm install` 当次 node_modules 层(历史漂移修剪,如 0.1.10 UI 依赖族移除后的物理残留),post-hoc 不可复跑,仓库内无该输出留痕(任务单 §3 进度日志未记研发安装输出)——按效果面(lock 不变 + 树一致)定性成立,事件本体采信为「无 lock 影响的物理修剪」。

### 4.5 P-08 域事实更新(修复覆盖边界如实记录)

- **上游未修复(亲查 live registry)**:`npm view @earendil-works/pi-coding-agent`(最新 = 1.7.0)→ dependencies.cross-spawn = **7.0.6**、minimatch = **11.0.3**。PATH 侧对端(用户自装 pi,含全局 1.7.0)敞口**维持**,本修复不覆盖。
- 插件 `sdysyhj.piRuntime: auto` 默认语义 = **优先 PATH、回退 bundled**——终端用户机上 PATH pi 优先于内置树执行,该面风险与 vsix 无关。
- **新发现的第三敞口面**:pi 运行时会加载用户侧 `~/.pi/agent/npm` 扩展树(pi 自身扩展安装机制);本机该树实装 cross-spawn **7.0.6**,且在本次 smoke 握手期间被解析 7 次——用户扩展链可把漏洞版拉回运行时,独立于本仓 lock/overrides。任务单「PATH 对端 + 内置树」两分法未涵盖此面,建议域事实更新。
- 结合 C1:本修复实际覆盖 = 依赖树/audit 面 + (装运但零加载的)文件面;PATH 对端面、~/.pi 扩展面、冻结 bundle 执行面均不在覆盖内。

## 5. 观察项(不阻塞,按口径如实列)

- **O1(minimatch engines 收紧)**:11.0.10 engines `20 || >=22`(11.0.3 为 `18 || 20 || >=22`)——node 18 环境拒装;CI(4 处 node-version: 22)与本机 node v24 不受影响。
- **O2(lock 重生成非字节稳定)**:见 §4.3;跨批次重生成 lock 时可选平台绑定集可能漂移,两 override 锚点不受影响。
- **O3(严重度口径注记)**:任务单 §1「1 high + 3 critical」= npm audit 元数据口径;advisory 本体 = 1 critical(cross-spawn)+ 1 high + 2 medium(minimatch)。定性无碍(四条全清),注记备查。
- **O4(208 removed 无仓库留痕)**:§4.4;建议研发侧后续把 install 输出关键行留痕入任务单 §3。
- **O5(fallback 入口形态)**:`dist/cli.js`(解析候选第二位)走外部 node_modules(main.js `from "chalk"`/`@earendil-works/pi-ai` 等)——若走该入口,修复版副本**会**被加载;但首选 `dist/bundle/cli.js` 存在即永不回退。若上游未来改发布形态(去 bundle),执行面结论需重评。
- **O6(发版窗)**:package.json 仍 0.1.11,0.1.12 发版未发生(流水线定位:核验→发版);P-08 对端核对义务随发版窗执行——在 C1 裁决前不建议发版。

## 6. 结论汇总

| 核验项 | 结果 |
|---|---|
| 门禁五项亲复跑(typecheck/build/193/43/audit=0) | ✅ PASS |
| overrides 精确版本 vs 四条 GHSA ranges(双源亲查) | ✅ PASS(7.1.2/11.0.10 全部界外) |
| node_modules 实装版本(含 pi 树内、嵌套零副本) | ✅ PASS(树级) |
| lock 变更面(3 条目/268+根 零增减) | ✅ PASS |
| pi-real-smoke 独立真跑(非 skip/真实握手/留痕) | ✅ 测试 PASS;⚠️ 证明语义落空(§4.1-4) |
| ⑥⑦ 对 overrides 字段误报 | ✅ 无误报(预警不成立) |
| overrides 持续性(lock 重生成) | ✅ 锚点稳定(O2 字节稳定性除外) |
| 208 removed 定性 | ✅ 与自述自洽(效果面独立证实) |
| **装运面链路推理(修复版是否被执行)** | ❌ **FAIL(C1:零加载;执行面仍为内联漏洞版)** |
| **R-24 缺陷本体消除(装运执行面)** | ❌ **FAIL(C1:win32 cross-spawn critical + 全平台 minimatch×3 向量随 vsix 装运并可执行)** |

**最终判定:FAIL。** 建议总调度按 §4.1 候选出口重新裁决(路径②风险文档化 / 源码重打 bundle / 明示改判树级口径),裁决前维持不合入发版窗;audit=0 与四门禁绿为真实但不足的树级证据。
