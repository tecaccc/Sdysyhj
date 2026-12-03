# TASK-014 批次独立核验报告(pi 1.5.2→1.8.0 升级 / R-24 执行级闭环 / Issue #22)

> 核验对象:TASK-014「pi 1.5.2→1.8.0 升级(R-24 执行级闭环)」(已提交 `8686d5e`),任务单 docs/tasks/TASK-014-pi18-upgrade-r24.md(含两次总调度裁决与留痕),Issue #22
> 核验者:独立核验 Agent(fresh context,不采信研发自述;commit message 与任务单仅作线索)
> 核验时点:2026-12-04 01:49–02:0x(本机)｜ HEAD = `8686d5e`(`8686d5e2711c5411ed7f9ab7b3cb11d306eb6856`,已推送),工作区干净,核验全程后 `git status --porcelain` = 0 条
> 核验方式:门禁五项亲复跑 + node_modules/lock 双面亲读 + 冻结 bundle 版本指纹法(方法与指纹族沿用 report-2026-12-04 §1.2,对照组 = 本地实装真版包,1.5.2 对照证据 = report-t013 §4.1-3)+ .vscodeignore 装运面以实装 minimatch@11.0.9 程序化模拟 + pi-real-smoke 净化真跑 + GitHub Advisory API / npm view 网络只读亲查
> 结论口径:任何一项实质 FAIL 即批次 FAIL;边缘疑点列观察项不阻塞

## 结论:**PASS**

R-24 执行级闭环在本仓面**独立证实成立**:升级后随 vsix 装运且实际执行的 pi 运行时(冻结自包含 bundle)内联的即修复版 cross-spawn 7.1.x(6/6 指纹,chunk-EANOEWGP)与 minimatch 修复版(5/5 指纹,常量逐值一致,chunk-F5RK6SS3)——TASK-013 C1 判据(bundle 内联漏洞版、override 触达不到执行面)在 1.8.0 升级后**消除**;manifest 原生锁 7.1.2/11.0.9 与 bundle 内联逐值一致。协议漂移零触发(43/43 全绿,golden fixture 零触碰);audit=0 经 standardwebhooks 1.3.0 活 pin 达成且该 pin 语义独立复核成立(见 §7)。任务单义务全部履行且留痕完备。

---

## 1. 门禁亲复跑 —— PASS(全部亲跑,零采信)

| 门禁 | 命令 | 结果 | 独立证据 |
|---|---|---|---|
| typecheck | `npm run typecheck` | ✅ exit 0 | tsc --noEmit 零输出 |
| build | `npm run build` | ✅ exit 0 | dist/extension.js + media/main.js 573.0kb / main.css 12.7kb;esbuild 零报错 |
| verify:unit | `npm run verify:unit` | ✅ 18 文件 / **193 用例**全绿(4.37s) | 计数与任务单口径一致 |
| verify:integration | `npm run verify:integration` | ✅ 8 文件 / **43 用例**全绿(3.97s) | 计数与任务单口径一致(逐用例 verbose 亲见 §4) |
| npm audit | `npm audit --package-lock-only` | ✅ **found 0 vulnerabilities**,exit 0 | 本机 registry advisory DB 实查 |

## 2. R-24 执行级闭环独立验证(核心)—— PASS

### 2.1 node_modules 实装版本亲读(含单副本核验)

| 包 | 实装版本(亲读 package.json) | 副本数 |
|---|---|---|
| @earendil-works/pi-coding-agent | **1.8.0**(engines `node >=22.19.0`,与 1.5.2 零变化;本机 node v24.19.0) | 1 |
| cross-spawn | **7.1.2** | 全树恰 1 份(hoisted 顶层,无嵌套第二副本) |
| minimatch | **11.0.9** | 全树恰 1 份(顶层) |
| standardwebhooks | **1.3.0**,嵌套位 `node_modules/@anthropic-ai/sdk/node_modules/standardwebhooks` | 1(嵌套) |

- **@stablelib/ed25519 全树零存在亲验**:node_modules 全树 `find -type d -name ed25519 -path *stablelib*` = 空;lock 269 条目 grep `stablelib/ed25519` = 0(唯一 stablelib 条目 = `@stablelib/base64`,与 ed25519 无关)。
- lock↔树一致性:`npm ls --all` exit 0(零 extraneous/invalid)。
- `.bin/pi` symlink → `../@earendil-works/pi-coding-agent/dist/bundle/cli.js`(实路径亲验);bundle 文件 mtime 2026-12-04 01:16:14-15(与任务单「bundle mtime 01:16」留痕一致)。

### 2.2 冻结 bundle 修复版指纹(方法:report-2026-12-04 §1.2,指纹法以特征存在性判定版本)

**方法校验(对照组 = 本地实装真版包,判别正确性亲验)**:实装 cross-spawn@7.1.2 源码含全部 7.1.x 修复指纹(`%%cd:~,%` escape.js / isBatchFileRegExp、trailingDotsAndSpacesRegExp parse.js)、**零** 7.0.x isCmdShim 指纹(`node_modules[\\/]` 源);实装 minimatch@11.0.9 dist 含全部修复指纹——指纹族在已知版本上判别正确(旧 1.5.2 bundle 对照证据:report-t013 §4.1-3 已证其含 isCmdShimRegExp ×2、零 isBatchFileRegExp/trailingDotsAndSpacesRegExp,即内联 7.0.6/11.0.3 漏洞版)。

**目标组(node_modules 实装副本的 dist/bundle,91 个 .js / 87 chunks)**:

| 指纹族 | 指纹 | 实装 bundle 命中 | 判别 |
|---|---|---|---|
| cross-spawn **7.1.x 修复类** | `%%cd:~,%` / `cannot contain line breaks when executed through cmd.exe` / `isBatchFileRegExp` / `trailingDotsAndSpacesRegExp` / `escapePercent` / `batchCommand` | **6/6 全命中**,均在 chunks/chunk-EANOEWGP.js(与 report-2026-12-04 tarball 实证的 chunk 位一致) | 内联 7.1.x 修复版(CWE-78 批处理转义重写全量在场) |
| cross-spawn **7.0.x 漏洞类** | isCmdShim 正则源 `node_modules[\\/]` / `isCmdShim` 标识符 | **零命中** | 旧版彻底退场 |
| minimatch **修复版** | `DEFAULT_BRACE_EXPAND_MAX` / `DEFAULT_GLOB_STAR_RECURSION_MAX` / `cacheTotalWeight` / `cacheWeight` / `AWE_KEY` | **5/5 全命中**,均在 chunks/chunk-F5RK6SS3.js;常量亲读:`DEFAULT_BRACE_EXPAND_MAX=1e5`、`DEFAULT_GLOB_STAR_RECURSION_MAX=200`、`AWE_KEY="allowWindowsEscape"` | 内联含 ReDoS 修复(brace 展开/递归上限/有界缓存)的 minimatch,常量值与 11.0.9 逐值一致 |

**R-24 执行级闭环判定**:随 vsix 装运并被实际执行的 pi 运行时(bundle 入口 `dist/bundle/cli.js`,rpcTransport 候选首位 + .bin/pi symlink 双证)内联为修复版——TASK-013 C1(执行面仍为内联漏洞版)在本仓面消除;且实装树(§2.1)与 bundle 内联(本节)版本一致(7.1.2↔7.1.x 修复类、11.0.9↔11.0.9 指纹),树级/执行级双面同版闭合。

### 2.3 .vscodeignore 装运面(bundle .js 随 vsix 装运推理复核)

- .vscodeignore 逐行亲读:node_modules 相关排除面 = `node_modules/.bin/**`、`node_modules/**/test/**`、`node_modules/**/*.ts`、`node_modules/**/*.map`——**无任何 .js 排除模式**。
- 程序化模拟(以实装 minimatch@11.0.9 本体逐文件匹配 21 条 pattern):pi 包 1743 文件,排除 897(全部为 .ts/.map),装运 846;**dist/bundle 91 个 .js 全装运、0 排除**(bundle 内 0 map/ts);两个指纹 chunk(EANOEWGP/F5RK6SS3)亲验 SHIPPED ✓——**修复版 bundle 随 vsix 装运完整**(与任务单 §3.1.6 的 1743/367/530/91 数字逐值一致)。

## 3. pi-real-smoke 独立真跑(PI_PACKAGE_DIR 净化)—— PASS,勘误独立复证

- **净化真跑**:`env -u PI_PACKAGE_DIR npx vitest run test/integration/pi-real-smoke.test.ts --reporter=verbose --disable-console-intercept`:✅ 1/1 真跑非 skip,861ms;留痕原文:`[pi-real-smoke] 本机 pi --version 实测:1.8.0`;`which pi → /data/workspace/Sdysyhj/node_modules/.bin/pi → 实路径 node_modules/@earendil-works/pi-coding-agent/dist/bundle/cli.js`;get_state 真实 JSONL RPC 握手(1.8.0 执行面)PASS。测试本体亲读:无 skip 注入、无 FAKE_* 基建。
- **PI_PACKAGE_DIR 劫持勘误独立复证(对抗面)**:本核验会话(子代理运行于 pi 内)亲见 `PI_PACKAGE_DIR=/home/connor/.nvm/.../pi-coding-agent`(该 nvm 全局副本亲读 = **1.5.2**);不净化直接跑同一测试 → 报告面复现 `实测:1.5.2`(而 which 实路径仍为 repo 1.8.0 bundle)——**勘误机制独立复现**:版本报告面读 env 指向的 1.5.2,执行面恒为 repo 1.8.0 bundle(指纹 §2.2 + 实路径 + mtime 三证)。`env -u` 净化后即 1.8.0。研发勘误成立,后续轮跑冒烟须净化该 env 的提示有效。

## 4. 协议漂移独立复核 —— PASS(43 项全量,零协议失败)

`npx vitest run test/integration --reporter=verbose` 逐用例亲见 43/43 全绿(8 文件):**golden-replay**(I3/I4/I5 时序交织回放)、**ui-golden-dom**(3 用例,含 XSS 探针)、**pi-bridge**(9 用例)、**rpc-client**(7 用例,含 U+2028/2029 帧解析、steer/followUp 排队)、pi-real-smoke、defects-regression(6)、runtime-resolve(7)、user-echo(3)——1.5.2→1.8.0 跨 3 minor **零协议失败**独立复证。
**golden 契约纪律独立验证**:`git show 8686d5e --name-only` 全部触碰文件 = 4(package.json/package-lock.json/test/unit/ui-versions.test.ts/任务单)——**golden/fixture 文件零触碰**(`grep -i golden|fixture` = 0 命中),「为绿而改 fixture」零发生,43 绿 = 真契约稳定而非适配后的绿。

## 5. 窄例外合规(总调度裁决②落地核对)—— PASS

`git show 8686d5e -- test/unit/ui-versions.test.ts` 逐行亲读:**恰两处** "1.5.2"→"1.8.0" 字符串——① `PINNED_DEPENDENCIES` 表内 `"@earendil-works/pi-coding-agent": "1.5.2"→"1.8.0"`;② 断言③ `expect(pkg.dependencies[...]).toBe("1.5.2"→"1.8.0")`。**零其他测试改动**(零逻辑/断言结构/阈值变更,与裁决范围逐字一致);测试文件其余部分零 hunk。

## 6. overrides 终值 + lock 树 + 留痕存在性 —— PASS

- **package.json overrides 终值**:`{ "standardwebhooks": "1.3.0" }`——仅此一条、精确版(无 ^ 前缀);旧两条 cross-spawn/minimatch 已移除(diff 亲见:-2 行旧 overrides,+1 行新)。
- **lock 树**:269 条目(前后均 269,集合面 = 1 重定位 + 31 条目版本变更:pi 家族六包 1.5.2→1.8.0、cross-spawn 锁 7.1.2 不变、minimatch 11.0.10→11.0.9(override→原生锁切换)、openai 7.19.0→7.59.0、@google/genai 2.21.0→3.6.1(major)、undici 8.12.3→8.12.4、standardwebhooks 顶层 1.1.1 → 嵌套位 1.3.0);standardwebhooks 实装 = 嵌套 `@anthropic-ai/sdk/node_modules/standardwebhooks@1.3.0`(物理亲验)。
- **死重移除正当性**:旧 override cross-spawn 7.1.2 == pi 1.8.0 原生声明 7.1.2(npm view 亲证,纯同值压制);minimatch 原生锁 11.0.9(三条 GHSA 界外,§7);R-24 目标面原生修复成立,移除死重依据独立证实。
- **留痕存在性**:任务单 **§3.2 P-07 传递 delta 留痕存在**(五版依赖差分表 + 家族包联动)且抽样亲证三条:pi-coding-agent@1.8.0 声明 cross-spawn 7.1.2/minimatch 11.0.9/pi-schema 直依赖化、pi-ai@1.8.0 声明 openai 7.59.0/@google/genai 3.6.1/@aws-sdk/credential-provider-node 3.972.82(npm view 逐值一致);**§3.3 P-08 对端核对留痕存在**(对端版本域 + 四版 release notes 变更面摘要)且亲证:registry latest=1.8.0 == lock、dist-tags 无 beta/next(仅 legacy-node20)、time.1.8.0=2026-12-03T12:40:45.354Z、版本序列尾 = 1.6.0/1.6.1/1.7.0/1.8.0(1.7.0→1.8.0 直接跳版)、engines `node >=22.19.0` 零变化。两次总调度裁决留痕(§3.4 选项 B + 窄例外)存在。

## 7. 对抗审查 —— 两项复核均成立

### 7.1 standardwebhooks 1.3.0 pin 语义(上游声明范围亲查)

- @anthropic-ai/sdk **0.129.0** 声明 standardwebhooks **^1.0.0**(新旧 lock 依赖边均亲读)——pin 值 1.3.0 **在声明范围内**(不构成违反消费方契约的强制降级)。
- 版本域亲查(npm view):standardwebhooks 全序列 = 1.0.0/1.1.0/1.1.1/1.3.0/1.4.0/1.4.1,**latest=1.4.1**;**1.4.1 依赖含 `@stablelib/ed25519 ^1.0.3`**,1.3.0 依赖仅 fast-sha256 + @stablelib/base64(无 ed25519)——1.3.0 = 无 ed25519 的最高版,恰为「解除传递路径的最小约束点」;无 pin 时 ^1.0.0 重解析必取 1.4.1(与任务单「移除 overrides 触发重解析 → 1.4.1」因果独立吻合)。
- **GHSA-x3ff-w252-2g7j 范围亲查(GitHub Advisory API)**:@stablelib/ed25519 vulnerable range **`<= 2.0.2`,fixed = None**——**无任何已发布修复版**;severity medium / CVSS 5.3(与任务单记载一致)。**对抗结论:pin 是当前唯一可行缓解路径**(修复版不存在,无法靠升级 ed25519 解除),「活 pin」定性成立;冗余化三条件(上游 sdk 跳版 / 无 ed25519 新版 / advisory 获修复)当前均不成立,维持合理——下轮审查核此条有效。
- 运行面复核:dist/extension.js 与 media/main.js 内 `standardwebhooks|@anthropic-ai|@stablelib` 计数 = **0**(extension 进程零加载路径);pi 运行时为冻结自包含 bundle(树级 @anthropic-ai/sdk 运行时零加载)——pinned 包为纯树级/vsix 装运死文件,零执行面,与任务单「纵深防御非紧迫风险」定性一致。

### 7.2 数据质量信号(如实记录,不阻塞)

任务单 §3.1.8/§3 末段研发子代理自述「**未 commit**(禁令遵守,工作区净三文件待验收)」与仓库实际状态(commit `8686d5e` 已存在且已推送)表面矛盾。亲查:commit 作者 = **总调度 Agent**,时间 2026-12-04 01:38:40,任务单 §3 末行明记「01:3x 总调度接管:四门禁亲复跑全绿,**提交升级本体**」——矛盾消解为**行为主体区分**(子代理未 commit、总调度接管后提交),非同一主体自相矛盾;子代理「未 commit」的直接证据(接管前工作区快照)post-hoc 不可复验,按任务单自述 + commit 作者归属 double-source 采信为总调度提交。**定性:数据质量信号**(自述与终态间存在需交叉解释的落差),按核验义务如实记录,不构成合规缺陷(内容合规已由总调度验收;本核验对四文件 diff 的独立逐行复核亦未发现范围外改动)。

## 8. 观察项(不阻塞,按口径如实列)

- **O1(标题残留 1.5.2 文本)**:pi-real-smoke 套件标题及文件头注释仍含「锁定依赖 bin 1.5.2」字样(亲见于 verbose 输出与测试源 5-6 行)——纯文本/注释,非断言、零行为影响(净化真跑实测 1.8.0 即证);窄例外裁决范围外未触碰,任务单 §3.1.7 已如实登记。建议下轮顺手清理(非本批义务)。
- **O2(「新增」措辞精度)**:任务单 §3.1.2 称「新增 @aws-sdk/credential-provider-node(3.972.82)」——npm view 亲证 pi-ai@1.8.0 **声明面**确为新增直依赖,但本仓旧 lock 中该包已作为传递依赖存在(3.972.97),lock diff 实为版本变更(3.972.97→3.972.82)而非集合新增。措辞按上游声明口径成立,按本仓 lock 口径不精确,备查。
- **O3(minimatch 11.0.10→11.0.9 过渡注记)**:旧 override 值 11.0.10 → 新原生锁 11.0.9——两版均在全部三条 minimatch GHSA 界外(<= 11.0.6 / <= 11.0.7),安全性等价;11.0.9 与 bundle 内联指纹逐值一致(report-2026-12-04 口径)。任务单 §3.4 已如实记录该过渡。
- **O4(冒烟时长口径)**:任务单 826ms,本核验净化真跑 861ms(全量 integration 轮 1090ms)——正常波动,非信号。
- **O5(发版窗未开)**:package.json version 仍 0.1.11——流水线定位为核验→发版(0.1.12 含 P-08 义务),发版属后续批次,非本批核验范围。
- **O6(nvm 全局 1.5.2 劫持面持续)**:本机 nvm 全局 pi 仍 1.5.2(PI_PACKAGE_DIR 指向源)——repo 面已闭环,该面属用户侧动作域(report-2026-12-02/04 既有口径),不因本批变化;仅提示后续核验/发版轮跑冒烟必须 `env -u PI_PACKAGE_DIR`(本核验 §3 已实证劫持复现)。

## 9. 结论汇总

| 核验项 | 结果 |
|---|---|
| 门禁五项亲复跑(typecheck/build/193/43/**audit=0**) | ✅ PASS |
| node_modules 实装(pi 1.8.0 / cross-spawn 7.1.2 / minimatch 11.0.9,单副本) | ✅ PASS |
| @stablelib/ed25519 全树零存在(目录 + lock 双面) | ✅ PASS |
| 冻结 bundle 修复版指纹(6/6 + 漏洞类 0 + 5/5 + 常量逐值 + 对照组判别正确) | ✅ PASS |
| .vscodeignore 装运面(91 bundle .js 全装运,含两指纹 chunk) | ✅ PASS |
| **R-24 执行级闭环(TASK-013 C1 消除:装运执行面 = 修复版)** | ✅ **PASS** |
| pi-real-smoke 独立真跑(净化 PI_PACKAGE_DIR,1.8.0 真实握手) | ✅ PASS(勘误机制独立复证) |
| 协议漂移(43/43 全量,golden fixture 零触碰) | ✅ PASS |
| 窄例外合规(ui-versions 恰两处字符串,零其他改动) | ✅ PASS |
| overrides 终值(仅 standardwebhooks 1.3.0 精确 pin;lock 嵌套 1.3.0) | ✅ PASS |
| P-07 §3.2 / P-08 §3.3 留痕存在性(+抽查逐值吻合) | ✅ PASS |
| pin 语义对抗复核(^1.0.0 范围内;无修复版存在 → pin 为唯一可行缓解) | ✅ PASS |
| 数据质量信号(子代理「未 commit」自述 vs 总调度提交) | ⚠️ 如实记录(主体区分消解,不阻塞) |

**最终判定:PASS。** TASK-014 升级批次在树级、装运级、执行级、协议级四个面独立全绿;R-24 执行级闭环(本仓 bundle 面)成立;audit=0 经语义成立的活 pin 维持;两次总调度裁决落地范围与窄例外逐行吻合;观察项六条均不阻塞。建议流水线进入 0.1.12 发版窗(含 P-08 发版义务),冒烟执行须携带 `env -u PI_PACKAGE_DIR`。
