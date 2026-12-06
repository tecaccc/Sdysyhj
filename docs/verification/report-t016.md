# TASK-016 批次独立核验报告(十项批量 #19~#21/#23/#25~#30 → 0.1.14 前置)

> 核验对象:TASK-016 十项批量批次(组1 `28fb10f` 七项 R-21/R-25/R-27/R-28/R-29/R-30/R-32;R-23 规范项 `c9cd373`;组2 `bad6039` 两项 R-22/R-31),任务单 docs/tasks/TASK-016-batch10.md
> 核验者:独立核验 Agent(fresh context,不采信研发自述;commit message 与任务单仅作线索)
> 核验时点:2026-12-06 17:53–18:07(本机)｜ HEAD = `bad6039`,工作区干净;核验全程后 `git status --porcelain` = 0 条(media/main.js 为 .gitignore 构建产物,冒烟/集成测试自重建不染树)
> 核验方式:门禁六项亲复跑(typecheck/build/193/**46**/裸跑 26 文件 **239**/audit=0)+ R-21 /tmp 探针(实现原文抽取+esbuild 转译,修复前后对照+58 文件全量 diff vs **核验方独立手写参照实现**)+ R-29 劫持态真复现(本会话即劫持态)+ R-22 判别力探针(仓库同版 marked/DOMPurify/jsdom 复刻消毒链,删除消毒步骤对照)+ R-31 四节 grep 证据亲复检 + pi 装运 CHANGELOG 原文亲读 + 对抗审查(组间交互/静默适配扫描)
> 结论口径:任何一项实质 FAIL 即批次 FAIL;边缘疑点列观察项不阻塞;探针 /tmp 用后已清理

## 结论:**PASS**

TASK-016 十项批量在本仓面**独立证实成立**。组1 七项:R-21 递减分支代码亲读+探针双向锁定(修复前泄漏=true/修复后=false;58 文件实现 vs 核验方独立参照实现**零差异**;实现 vs 修复前恰 1 文件差异=golden-driver.ts,判别力与研发自述一致);R-25 收敛语义亲证(docs/ 下 8 件冻结证据脚本仍在盘、**收集面 0**);R-27/R-28 CHANGELOG 单条目+双方独有信息全保留;R-29 劫持态真复现(本核验会话即 PI_PACKAGE_DIR 继承态,**不净化**跑冒烟报 1.8.0+实路径=repo bundle,代码级净化免疫亲证);R-30 三锚点 1.8.0 且 golden 录制史锚点未动;R-32 override 11.0.10+audit=0+退休条件留痕。组2 两项:R-22 14 向量族亲数+判别力探针(clean 侧 0 失败/**dirty 侧 30 断言失败**——删除消毒步骤则被测断言必红)+真实链路亲证;R-31 映射表四条 grep 证据全复检+pi CHANGELOG 四节原文逐条命中+新用例语义合理。对抗审查零发现(无 skip/弱化;组间交互稳定:193+46=239、18+8=26 双口径对齐,树级单 minimatch 实例 11.0.10 不影响 vitest 发现)。

---

## 1. 门禁亲复跑 —— PASS(全部亲跑,零采信)

| 门禁 | 命令 | 结果 | 独立证据 |
|---|---|---|---|
| typecheck | `npm run typecheck` | ✅ exit 0 | tsc --noEmit 零输出 |
| build | `npm run build` | ✅ exit 0 | esbuild 49ms;media/main.css 12.7kb 等(产物 .gitignore 内) |
| verify:unit | `npx vitest run test/unit` | ✅ 18 文件 / **193 用例**全绿(4.39s) | 计数与任务单口径一致 |
| verify:integration | `npx vitest run test/integration` | ✅ 8 文件 / **46 用例**全绿 | **43+3 计入**(组2 新增 R-22 语料/R-22 阳性对照/R-31 = 3),与组2 自述一致 |
| 裸 npx vitest run | `npx vitest run`(零路径参数) | ✅ **26 文件 / 239 用例**全绿 | 193+46=239 对齐;收集面实测见 §3 R-25 |
| npm audit | `npm audit --package-lock-only` | ✅ **found 0 vulnerabilities** | exit 0 |

- 本核验会话为 **PI_PACKAGE_DIR 劫持继承态**(见 §4 R-29),上述 verify:integration 与裸跑均在**未净化**宿主 env 下执行——冒烟含于其中且全绿,即 R-29 代码级免疫的批量面佐证。
- `npm ls minimatch` = `@earendil-works/pi-coding-agent@1.8.0 └── minimatch@11.0.10 overridden`(树级唯一实例,无嵌套第二实例)。

## 2. 组1 七项独立验证

### 2.1 R-21(#19)stripComments 递减分支 —— PASS

**代码亲读**(test/unit/ui-versions.test.ts:181):code 态 `}` 处三分支序——①栈顶>0 → 递减(新增,带 R-21 注释);②栈顶=0 → pop+回 tpl 态(既有);③栈空 → 默认透传。与 doc 注释「栈底 0 处闭 `}` 才 pop 回模板态」语义一致;`${` 入 tpl 侧压 0 并转 code 态,嵌套模板 `${` 再压层,递归结构自洽。

**/tmp 探针**(实现原文自工作树/修复前原文自 `28fb10f~1` 双向抽取+esbuild 转译,均含 R-21 分支有无自检——post=true/pre=false):

| 检验 | 结果 |
|---|---|
| 跨行 `${JSON.stringify(\n { a: \`http://127.0.0.1:${port}/v1\` },\n null,\n 2\n)}` 后随 `// import x from "left-pad";` | 修复前:⑦ 消费判据复刻判 **consumed=true(泄漏)**;修复后:**false**;修复后输出尾部=注释剥为等长空白(亲见 `"…)}\n`;\n<spaces>\n"`) |
| golden-driver.ts 泄漏区四注释(:247/:253/:255/:265,:253 为行尾内联注释) | 修复后输出**零含**四段注释原文(乱序覆盖/tee 尾部冲刷余量/健全性/归一化 replacements 逐字亲查 false) |
| **58 文件全量 diff:被测实现 vs 核验方独立手写参照** | 参照=核验方自写异构实现(`${` 压栈计自身花括号=1 而非 0,闭 `}` 统一递减至 0 pop——结构不同、语义目标相同):**58/58 文件输出零差异** |
| 判别力对照:被测实现 vs 修复前实现 | 全树恰 **1 文件差异 = test/tooling/golden-driver.ts**(:197 跨行 JSON.stringify 插值区)——与研发自述「模拟修复前 vs 参照 = golden-driver.ts 1 文件差异」独立一致;修复影响面收敛、无误伤扩散 |

- 扫描面文件数亲数 = **58**(src+webview+test 递归源码 57 + esbuild.mjs),与任务单口径一致。
- ⑧ 语料(测试内已锁 5+4 条探针,单跑含于 193 全绿)与本探针结论同向:假阳性(泄漏形态后注释态 import)/假阴性(泄漏形态后真实 import)双向覆盖。

### 2.2 R-25(#23)裸跑收敛 —— PASS

- **收敛语义实测**:`npx vitest run` JSON 报告收集面亲查——**test/ 下 26 文件(18 unit+8 integration)、docs/ 下 0、其余目录 0**;与门禁脚本口径逐文件一致。
- docs/verification 冻结证据脚本仍在盘(`evidence-t9` 6 件 t9-slices.test.ts + `evidence-t10` 2 件 _scripts/*.test.tsx,共 8 件)——**「不再被收集」语义成立**(34→26 = 恰 8 件退场,数对账吻合)。
- vitest.config.ts include = `test/**/*.{test,spec}.?(c|m)[jt]s?(x)`(vitest 默认发现模式的 test/ 根限定),头注释留存修复前后因果(8 件失败证据脚本史)。

### 2.3 R-27+R-28(#25/#26)CHANGELOG 单条目 —— PASS

- `grep -c "^## 0.1.12" CHANGELOG.md` = **1**;双条目合并 diff 亲读(git show 28fb10f)。
- **双方独有信息保留亲查**:条目一独有(golden/integration 全绿、(#22/R-24) 引用形态、4 条 advisory 执行面表述、装运面 91 bundle 指纹+1.5.2 负对照零命中)+ 条目二独有(**33 命令枚举零增减、24 事件分支全兼容、836ms 冒烟、standardwebhooks 1.3.0 精确 pin/GHSA-x3ff、树级 overrides 死重清除、两项总调度裁决留痕、发现链 R-24 第 12 轮→上游监视第 15 轮**)——全部在合并条目中逐段亲见。
- **#D-24 残留**:合并后 0.1.12 条目内 grep 计数 = **0**(条目引用形态已为 Issue #22/R-24);全文件计数 = 1,唯一命中位于 **0.1.13 勘误说明行**(历史问题描述+修正映射「(#D-24,应为 R-24/Issue #22)」,非悬空引用)——见观察项 O1。

### 2.4 R-29(#27)冒烟劫持态复现 —— PASS(核心对抗面)

本核验会话运行于 pi 宿主内,**继承态亲见** `PI_PACKAGE_DIR=/home/connor/.nvm/.../pi-coding-agent`(该副本 package.json 亲读 = **1.5.2**)= 劫持态天然复现,无需构造:

| 步骤 | 结果 |
|---|---|
| 机制复现(repo bin 前置 PATH + 劫持 env 裸跑) | `pi --version` 报 **1.5.2** 而 `which pi` = repo node_modules/.bin/pi——版本报告面被 env 劫持、执行面恒 repo bundle,与 TASK-014 勘误机制独立一致 |
| **不净化跑现行冒烟**(继承 PI_PACKAGE_DIR、**无 env -u**) | `npx vitest run test/integration/pi-real-smoke.test.ts --reporter=verbose` → 留痕原文「本机 pi --version 实测:**1.8.0**」+ which→实路径 = repo `dist/bundle/cli.js`,**1/1 真跑绿(842ms)**——**代码级净化(SMOKE_ENV 剥离)免疫亲证** |
| 净化落点代码亲读 | SMOKE_ENV(模块常量,{...process.env}+delete PI_PACKAGE_DIR)注入两处 spawn env(版本探测/RPC);零进程级 process.env 变更、不外溢同 worker 其他套件;标题/头注释版本勘误(:6/:14/:139/:160 域)亲见 1.8.0 |

### 2.5 R-30(#28)协议版本锚点 —— PASS

- `src/bridge/protocol.ts:2` = 「官方 npm 包(**1.8.0**)exports 未导出…」✅;`docs/technical-design.md:50`(协议要点版本锚定 **pi 1.8.0**)与 `:366`(自实现 RpcClient 动机段 (1.8.0))✅。
- **golden 录制史锚点未动**(R-31 域滞留确认)::298(真实 pi 1.5.2 录制)/:501/:502(录制实证 pi 版本 1.5.2)/:973/:975(§11 外部契约清单版本锚定 pi 1.5.2)——git 28fb10f 于该文件恰 2 行变更(:50/:366),其余 1.5.2 字面全数原样。

### 2.6 R-32(#30)override minimatch 11.0.10 —— PASS

- package.json `overrides: { "minimatch": "11.0.10" }`(精确版,无前缀)✅;`npm ls minimatch` = **11.0.10 overridden** ✅;`npm audit --package-lock-only` = **found 0** ✅。
- lock 最小 diff 亲读(git show 28fb10f):恰 minimatch 三键(version/resolved/integrity)11.0.9→11.0.10,**包集合零增减**;树级 minimatch 唯一条目 = 根 `node_modules/minimatch` @11.0.10(无嵌套副本)。
- **退休条件留痕**:任务单 §3 R-32 条目全文留痕(上游 pi 发布锁 minimatch ≥11.0.10 版本即撤销;当前上游 1.8.0 仍锁 11.0.9 出口未开;bundle 内联 11.0.9 不受影响、装运面回验归后续发版窗 P-08 义务)——与 standardwebhooks pin 先例同构,可追溯性成立。

### 2.7 R-23(#21,`c9cd373`)规范项 —— PASS(留痕口径)

- c9cd373 = 任务单 +2 行纯文档(commit 面亲读);R-23 载体 versioning.md 按「规范本地不入库」声明**不在 git 树内**(find 亲证),但本机 DevelopmentGuidelines/versioning.md 亲读:**步骤 6.5「对端版本域核对(P-08,R-23/#21 落点,2026-12-06 增设)」三条款**(lock vs registry+release notes 留痕/真实 pi 冒烟净化口径/audit=0 或登记豁免)+ 修订记录行(2026-12-06 总调度 TASK-016/R-23/#21 落地)均在。落地证据链=任务单+versioning.md 本地+0.1.14 发版窗首执行(尚未到期,非本批 FAIL 面)。

## 3. 组2 两项独立验证

### 3.1 R-22(#20)XSS 向量族语料 —— PASS

- **14 族亲数**(XSS_VECTORS 常量 V01~V14 逐条亲读):script 标签/img onerror/span onmouseover(事件属性族)/a javascript:/a data:text/html/svg onload/iframe srcdoc/form action/img onfocus+autofocus/video onerror/object data(data: URI)/meta refresh/base href/style 表达式 —— ≥10 族要求满足,且测试内 `expect(XSS_VECTORS.length).toBe(14)` 防漂移锁定。
- **真实链路亲证(非直接函数调用)**:语料物化为 FAKE_PI_FIXTURE 历史 fixture(user+assistant 双探针)→ fake-pi 子进程 → RpcClient → PiBridge → ChatPanel 真实消息路由 → jsdom MessageEvent → **冻结 bundle(media/main.js,beforeAll 经仓库 esbuild.mjs 同参构建)** → `#messages-col .md` DOM 断言;消毒实现 = bundle 内 webview/render/markdown.ts:40-53(marked.parse → DOMPurify.sanitize,FORBID_TAGS/FORBID_ATTR 同参亲读)。套件内既有 R-16 双探针用例原样保留(bad6039 对该文件删除行恰 3 行=createClient 行为保持重构,零断言删除)。
- **判别力(阳性对照+概念删除消毒步骤)双证据**:
  1. 套件内 P-10 阳性对照 it:每族载荷原文直塞 innerHTML(skip 消毒路径)→ dirtyControl 断言危险元素/属性/协议**存活**(jsdom 不执行、解析即存);
  2. **核验方 /tmp 探针**(仓库同版 marked 18.2.1/dompurify 3.5.1/jsdom 31.0.1,markdown.ts 同参复刻):被测 clean 侧断言逻辑在 **clean 侧(marked→DOMPurify)= 0 失败**;在 **dirty 侧(删除 DOMPurify 步骤,仅 marked)= 30 断言失败**(V01 script 存留/V02 onerror/V03 onmouseover/V04·05 危险协议/V06 svg+onload/V07 iframe+srcdoc/V08 form+input+action/V09 onfocus+autofocus/V10 onerror/V11 object/V12 meta+http-equiv…全域命中)——**删除消毒步骤则被测断言必红**,判别力独立证实;marked 对内联 HTML 原样透传前提成立(30 失败即其直接证据)。
- 全局 on* 属性扫描 + alert( 零可见泄漏 + 哨兵前缀逐字保义 + 惰性元素保义(img/video src="x")断言面亲读,均在。

### 3.2 R-31(#29)事件流增量→用例/豁免映射 —— PASS

- **映射表四条亲读**(test/fixtures/golden/README.md「1.8.0 事件流/字段增量 → 用例/豁免映射」)+ 素材源亲证:pi 装运 CHANGELOG 四节(#1.6.0/#1.6.1/#1.7.0/#1.8.0)定位亲查,四条声明原文逐条亲读命中——①#10470「RPC clients now also receive events emitted by `session_start` handlers, such as `entry_appended`」②「Added `full_output_error` … and `fullOutputError` to its details」③「`createAgentSessionServices()` now returns the error as a warning in `diagnostics`」④#12186「two `prompt()` calls that reach an idle session in the same tick … the second prompt now queues」。

| # | 映射表声明 | 核验方独立复检 |
|---|---|---|
| ① 1.6.0 | 本仓消费:piBridge.ts:812 case "entry_appended" → markSynced | ✅ 亲读 piBridge.ts:811-816(case+注释+this.watcher.markSynced());类型 protocol.ts:152;run 内 face 既有覆盖=golden-timing-interleave describe(亲在);run 外 face = 新用例 |
| ② 1.6.1 | 未消费:fullOutputError/full_output_error 零命中 | ✅ 代码面(src/+webview/+test 代码)**零命中**;全树 grep 唯一命中 = 映射表 README 自身描述行(自指命中,见观察项 O3);details 仅 protocol.ts:82/:121 类型声明零读取(piBridge grep details 零命中) |
| ③ 1.7.0 | 豁免:diagnostics 零命中;stderr 整行日志既有面 | ✅ `grep -rn "diagnostic" src/ webview/` = **0**;rpcClient.ts:153 onStderr 亲读,piBridge.ts:289 `client.onStderr(line → logger.error)` 整行转发面亲在 |
| ④ 1.8.0 | 既有用例覆盖(同 tick 双 prompt 排队) | ✅ golden-steer-followup.jsonl 在盘;piBridge U3(:1077)/U4(:1103)/U9(:1233)/U10(:1268)亲在;pi-bridge.test.ts:194「steer queued」toast waitFor 亲在 |

- **新增 R-31 describe 用例语义亲读与合理性判定**:真实链路(fake-pi 子进程 → 真实 RpcClient → wrapClientWithEventInjection 包装——全部面原样透传+onEvent 监听复登记,注入点=RpcClient 事件边界 → PiBridge case entry_appended → **真实 SessionFileWatcher 50ms 轮询跟踪真实会话文件** → 冻结 bundle DOM 横幅);idle 期「物理追加+entry_appended」对(先落盘后事件,与 fake-pi commitEntry/真实 pi 顺序一致)→ 400ms 观察窗(≥8 轮询周期)零 external_change/零横幅;**判别力对照**(P-10 同精神):同物理追加无事件 → 下轮询周期误报必现(external_change=1+横幅出现)——吸收语义与误报语义同用例双向锁定,注入包装不短路被测路径(fake-pi 1.5.2 剧本无法产生 run 外事件,以事件边界注入代偿 = P-15「剧本模拟该增量」口径,golden README ①行留痕一致)。用例含于 46/239 全绿实测非 skip。
- golden README 录制实证节增注(录制源仍 1.5.2、重录属待裁决域 P-06 ②③④同域)亲在——与 R-30 不动录制史锚点的域划分互洽。

## 4. 对抗审查 —— 零发现

- **静默适配扫描**:test/ 全面 `grep .skip/.todo/.only/xit(/xdescribe(` = 零测试面命中(命中均为 process.exit 类无关件);bad6039 对既有测试删除行恰 3 行(createClient 重构为 wrapClient 注入点,默认路径行为保持——亲读 diff 上下文);R-22 语料用例为纯新增,既有 R-16 UI-XSS 双探针用例原样保留;组1 各文件 diff 面与授权八文件(+任务单)吻合,无越权触碰。
- **组间交互(override 重引入 × vitest include × lock 稳定性)**:树级 minimatch 唯一根实例 11.0.10(vitest 自身解析面同享 override)——裸跑收集面 26 文件精确(无过/欠收集),include glob 求值正常;lock 恰 3 行版本位变更、包集合零增减,`npm install` 再生成稳定性面无结构变化;193+46=239、18+8=26 两套口径对账吻合(组2 +3 计入冒烟/集成不改组1 收敛语义)。
- **R-29 净化外溢面**:SMOKE_ENV 为测试文件模块级常量、注入 spawn env,零 process.env 变更——同 worker 其他套件(如 ui-golden-dom 的 fake-pi env 注入)不受影响,46 全绿为实证。

## 5. 观察项(不阻塞)

- **O1(#D-24 全文件计数语义)**:CHANGELOG 全文件 grep `#D-24` = 1,命中位于 0.1.13 勘误说明行——该行为历史问题描述+显式修正映射(「应为 R-24/Issue #22」),非悬空引用;合并后 0.1.12 条目本体计数 = 0,符合「合并条目零 #D-24」口径。唯该勘误行「正式勘误见后续版本」措辞现指向已在 0.1.12 条目内完成的就地勘误,0.1.14 发版窗 CHANGELOG 可补一句呼应留痕(文案级)。
- **O2(任务单行号笔误)**:batch 表 R-30 行写「technical-design.md:50/:369」,实际变更行 = :50/:366(进度日志正确)——任务单文案级笔误,交付物无影响。
- **O3(R-31 映射表 grep 自指)**:②行自述「grep src/ webview/ test/ = 零命中」,当前全树 grep 含 test/ 时命中 1 = 映射表 README 自身描述行(写表后自指);代码面(src/+webview/+test 代码)实测 0,豁免语义成立。后续若有人机械复读该 grep 口径会见到 1 命中——建议理解为「排除 README 自述后的代码面零命中」。
- **O4(bundle 内联 minimatch 不受 override 影响)**:R-32 留痕已自认——override 作用于树级解析面,pi 预构建 dist/bundle 内联 11.0.9 不变,装运面回验归 0.1.14 发版窗 P-08 义务(步骤 6.5 已含 audit/冒烟条款);非本批缺陷,属已登记待办。

## 6. 核验过程合规声明

- 写权限自守:全程唯一写文件 = 本报告;探针 /tmp/t016-r21、/tmp/t016-r22 用后已清理(rm -rf 亲执行、复检零残留);零源码/零平台操作;`git status --porcelain` 核验前后均 0 条。
- 用时约 14 分钟(预算 60 分钟内);断点:无。
