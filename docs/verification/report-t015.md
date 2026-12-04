# TASK-015 批次独立核验报告(dompurify 3.4.18→3.5.1 / R-26 / Issue #24)

> 核验对象:TASK-015「dompurify 3.4.18→3.5.1 升级(R-26,GHSA-hrxw 清除)」(已提交 `441ebbe`),任务单 docs/tasks/TASK-015-dompurify351.md,Issue #24
> 核验者:独立核验 Agent(fresh context,不采信研发自述;commit message 与任务单仅作线索)
> 核验时点:2026-12-04 13:32–13:45(本机)｜ HEAD = `441ebbe`(`441ebbeabc5e27e8dade609cf4d0d92385f6c725`),工作区干净;核验全程后 `git status --porcelain` = 0 条(media/main.js 为 .gitignore 构建产物,重建不染树)
> 核验方式:门禁六项亲复跑(typecheck/build/193/43/audit=0/净化冒烟)+ 三面版本亲读(package.json/lock/实装)+ 实装↔registry tarball sha512+逐文件比对 + 冻结 bundle 版本指纹与**确定性重建复现**(md5)+ GitHub Advisory API / npm view / release notes 网络只读亲查 + 消毒行为独立对照(自选 32 探针 × 3 配置模式 + 重解析/重装配探测器 + R-22 域 18 向量族)
> 结论口径:任何一项实质 FAIL 即批次 FAIL;边缘疑点列观察项不阻塞

## 结论:**PASS**

R-26 修复批次在本仓面**独立证实成立**:直依赖 dompurify 三面(package.json/lock/node_modules)全部 3.5.1,实装副本与 registry tarball **逐文件字节一致**(sha512 亲证);随 vsix 装运并被 webview 实际执行的冻结 bundle(media/main.js,.vscodeignore 无排除模式亲读)内联 `DOMPurify.version = "3.5.1"` + license 指纹,零 3.4.18 残留,且**本核验自跑构建复现该 bundle 逐字节一致(md5 同值)**——升级真实到达装运执行面。GHSA-hrxw-jjj6-2g2j 命中范围 `< 3.5.0`(first patched 3.5.0,GitHub Advisory API 亲读),3.5.1 界外,audit 复归 0(升级前 1 high 态经 pre-commit lock 在 /tmp 独立复现)。本仓消费面(repo-cfg)与 default 面消毒输出 3.4.18↔3.5.1 **逐字节零差异**(54 探针 × 2 模式);SAFE_FOR_TEMPLATES 模式(本仓未用)存在 advisory 修复邻域的行为差异,方向与修复一致(见 §3.3,观察项 O1)。窄例外恰两处字符串,任务单义务全部履行且留痕完备。

---

## 1. 门禁亲复跑 —— PASS(全部亲跑,零采信)

| 门禁 | 命令 | 结果 | 独立证据 |
|---|---|---|---|
| typecheck | `npm run typecheck` | ✅ exit 0 | tsc --noEmit 零输出 |
| build | `npm run build` | ✅ exit 0 | media/main.js 578.9kb / main.css 12.7kb;**md5 与重建前逐字节一致**(e36236…)——确定性构建复现 |
| verify:unit | `npm run verify:unit` | ✅ 18 文件 / **193 用例**全绿(4.36s) | 计数与任务单口径一致 |
| verify:integration | `npm run verify:integration` | ✅ 8 文件 / **43 用例**全绿(3.81s) | 计数与任务单口径一致 |
| npm audit | `npm audit --package-lock-only` | ✅ **found 0 vulnerabilities**,exit 0 | 本机 registry advisory DB 实查 |
| pi-real-smoke | `env -u PI_PACKAGE_DIR npx vitest run test/integration/pi-real-smoke.test.ts --reporter=verbose --disable-console-intercept` | ✅ 1/1 真跑,831ms | 留痕原文:`[pi-real-smoke] 本机 pi --version 实测:1.8.0`;`which pi → /data/workspace/Sdysyhj/node_modules/.bin/pi → 实路径 node_modules/@earendil-works/pi-coding-agent/dist/bundle/cli.js`(净化生效) |

- **audit「前」态独立复现(对抗面)**:取 `441ebbe~1` 的 package.json/package-lock.json 物化到 /tmp 亲跑同命令 → `dompurify <3.5.0 Severity: high … GHSA-hrxw-jjj6-2g2j`、`1 high severity vulnerability`,且建议面 `Will install dompurify@3.5.1, which is outside the stated dependency range`——升级前后审计态均亲证,与任务单/ledger 逐值一致。
- 树级一致性:`npm ls --all` exit 0(零 extraneous/invalid)。
- 冒烟套件标题仍含「锁定依赖 bin 1.5.2」字样 = R-28 已登记项(见观察项 O2),净化真跑实测 1.8.0。

## 2. 升级面独立验证(三面 + 装运执行面)—— PASS

### 2.1 版本三面亲读

| 面 | 证据 |
|---|---|
| package.json | `"dompurify": "3.5.1"`(dependencies,精确锁无前缀,L163) |
| package-lock.json | root dependencies `3.5.1` + `node_modules/dompurify` 三键:version `3.5.1` / resolved `…/dompurify-3.5.1.tgz` / integrity `sha512-9fRTM0QJhaSDzR2y4Ym59AW3J3wvNIsQrFQmDilCsExEA/Daks2t5UXh75tE38PB7v8S2/3+JP1UT89Zo9YvEg==` |
| node_modules 实装 | package.json version `3.5.1`;**dist 全树 + package.json 与 registry 3.5.1 tarball 逐文件 diff = 零差异**;tarball sha512 与 lock integrity / registry dist.integrity 三方一致(亲算 openssl dgst) |

- lock 变更面亲读(git show 441ebbe):恰 6 行改动 = 升级本体(root dep 1 行 + dompurify 三键 3 行)+ 内嵌 version `0.1.11→0.1.12` 2 行(上轮已登记的 install 自愈兑现,package.json version 同为 0.1.12 一致);`@types/trusted-types 2.0.7` 亲证为 `441ebbe~1` lock 既有条目(非本批新增);**零集合外新增包、零其他包版本变动**。
- registry 对端(npm view 亲查):latest = **3.5.1**(锁值 = 当前 latest);3.x 序列尾 3.4.18→3.5.0→3.5.1;3.5.1 发布 2026-12-02T11:06:40.950Z。

### 2.2 冻结 bundle 指纹(装运执行面)—— 亲证 + 确定性复现

- **指纹(字符串)**:media/main.js 含 `DOMPurify.version = "3.5.1";` 与 license 横幅 `/*! @license DOMPurify 3.5.1 | (c) Cure53 …` / `…github.com/cure53/DOMPurify/blob/3.5.1/LICENSE` —— **零** `3.4.18` 命中(grep 亲数)。
- **确定性重建复现(方法升级,强于静态指纹)**:本核验先取现存 media/main.js md5,自跑 `npm run build` 后 md5 逐字节一致(`e36236126cc94fb6840758ce487ec56a`)——现存冻结 bundle 与「当前源码 + 实装 dompurify 3.5.1」的可复现构建同物,排除「旧产物留存冒充」可能。
- **装运面链路**:.vscodeignore 逐行亲读,media 排除面仅 `media/*.map`、`media/main.js.map`——**media/main.js 不排除,随 vsix 装运**;src/panel/chatPanel.ts:204 以 `asWebviewUri(media/main.js)` 装载为 webview 脚本(执行面);ui-golden-dom 集成测试同链路 eval 同一 bundle(5/5 绿,§4)。

### 2.3 GHSA-hrxw 界外复核 —— PASS

GitHub Advisory API 亲读(`api.github.com/advisories/GHSA-hrxw-jjj6-2g2j`):**vulnerable_version_range = `< 3.5.0`,first_patched_version = `3.5.0`**,severity high,CVE-2026-144292,summary「DOMPurify SAFE_FOR_TEMPLATES bypass: nested `<form>` makes a template expression reassemble when sanitized output is reparsed」,published 2026-12-03T23:56:52Z。实装 3.5.1 **> 界外下沿,不在命中范围**;npm audit 复归 0 与该范围判定互证。

- **时间线独立复核**:v0.1.12 发版 commit `ac27dfe` 亲读 = 2026-12-04 02:01:13 +0800(= 2026-12-03T18:01:13Z);advisory 发布 23:56:52Z − 18:01:13Z = **5h56m ≈ 5.9h**——ledger/任务单「发布于 v0.1.12 后 5.9h」逐值吻合。

## 3. 消毒行为回归独立对照 —— PASS(本仓消费面零差异;SFT 模式差异为修复方向,列观察)

### 3.1 方法与口径

- 对照组:3.4.18 = registry tarball 内存外加载(/tmp,sha512 亲证 == registry == 升级前 lock integrity);实验组:3.5.1 = 本仓 node_modules 实装副本。同一 jsdom 31.0.1、同进程、同探针串行对照。
- 配置三模式:**A** default(无参)/**B** repo-cfg(webview/render/markdown.ts:46-50 原样:`USE_PROFILES:{html:true} + FORBID_TAGS:[style,form,input,button,iframe,object,embed] + FORBID_ATTR:[style,srcset]`)/**C** SAFE_FOR_TEMPLATES(advisory 触发条件)。
- 探针集(自选 32):UI-XSS 双探针原文(fake-pi LAB_XSS_PROBE)经本仓 marked(gfm+breaks)真管线产物、md 典型产物(标题/表格/代码块/链接/图片/分行)、advisory 向量邻域 9 型(nested form+模板表达式、form/table foster parenting 拆分、mtext-mglyph mXSS 经典嵌套、template 元素拆分、属性内模板表达式、`${}` 变体、textarea/title×style 实体编码、NUL 拆分 marker、注释早闭合)、危险 href 4 型(javascript:/大小写混合/data:base64/vbscript)、实体/CDATA/注释、35 标签面、24 属性面、svg+math 命名空间面。

### 3.2 结果

| 模式 | 对照 | 差异 |
|---|---|---|
| **A default** | 22 探针 | **0 差异(逐字节)** |
| **B repo-cfg(本仓消费面)** | 22 探针 + 10 加难型 | **0 差异(逐字节)** |
| C SAFE_FOR_TEMPLATES | 22 + 10 探针 | **1 差异类**(§3.3) |
| 重解析/重装配探测器(sanitize→reparse→再 reparse,`{{`/`${` marker 重现检测) | 132 cell | 两版均 **0 重装配命中**,双次重解析均稳态 |
| R-22 域 18 向量族(§6.2) | default + repo-cfg 双模式 | **0 差异 + 两版消毒后零风险残留 marker** |

**判定:本仓消费面(B)与 default 面(A)3.4.18↔3.5.1 消毒输出逐字节不变**——「3.5.1 对本仓消费面消毒输出逐字节不变」的研发结论独立证实。

### 3.3 SFT 模式差异定性(advisory 修复邻域,方向 = 修复)

唯一差异类 = form 嵌入 table 的 foster-parenting 探针(`<table><form>…` 形):3.4.18 序列化为 `<table><form></form><tbody>…`,3.5.1 输出 `<form></form><table><tbody>…`(空 form 元素被移出 table 无效位)。两版均将 `{{`/`}}` marker 消毒为空格,**两版均无表达式重装配**(双次重解析稳态、marker 零重现);该行为差与 3.5.0 changelog「Fixed a further SAFE_FOR_TEMPLATES bypass where nested tags could reassemble expressions on reparse」吻合——**装运 3.5.1 实际携带 advisory 修复代码路径**的独立行为证据。本仓不启用 SFT(§4),该差异面不触及本仓。

### 3.4 UI-XSS 用例复跑 —— PASS

`npx vitest run test/integration/ui-golden-dom.test.ts --reporter=verbose`:**5/5 全绿**,UI-XSS 探针用例(verbose 亲见)——DOM 零新增 script 元素、img `onerror` 剥除/`src="x"` 保义、正文逐字等值(`UI-XSS probe`/`probe reply`)、alert 哨兵零触发。该链路经真实 esbuild 子进程重建 bundle → jsdom eval 冻结 bundle → marked→DOMPurify 消毒链(3.5.1 执行面),消毒回归面全绿。

## 4. advisory 实际风险条件性独立复核 —— 三前提均不成立(维持 ledger 定性)

1. **本仓未启用 SAFE_FOR_TEMPLATES**:webview/render/markdown.ts:46-50 全仓唯一 DOMPurify 调用面(全仓 grep 亲证),无 SFT 配置;
2. **form 在 FORBID_TAGS**:repo-cfg 显式禁除(nested form 载体不存活,§3.2 B 模式实测输出零 form);
3. **无模板引擎重编译**:消毒输出唯一消费点 webview/render/messages.ts:73 `this.mdEl.innerHTML = renderMarkdown(…)` ——innerHTML 重解析存在但**无 `{{}}`/`${}` 模板语法编译器**(零 Angular/Vue 类运行时),重装配表达式无执行出口。

三重前置均独立证实不成立 → ledger「实际风险条件性」定性维持;升级属装运面供应链卫生闭环(audit 复归 + 界外),非本仓活漏洞修复。

## 5. 窄例外合规 —— PASS

`git show 441ebbe -- test/unit/ui-versions.test.ts` 逐行亲读:**恰两处** `"3.4.18"`→`"3.5.1"`——① `PINNED_DEPENDENCIES` 表 `dompurify: "3.4.18"→"3.5.1"`;② 断言③ `expect(pkg.dependencies.dompurify).toBe("3.4.18"→"3.5.1")`。程序化计数:含 3.4.18 的 `-` 行 = 2,含 3.5.1 的 `+` 行 = 2,**其他变更行 = 0**(零逻辑/结构/阈值改动),与裁决范围逐字一致(TASK-014 窄例外先例同构)。commit 触碰面 = 4 文件(package.json/package-lock.json/test/unit/ui-versions.test.ts/任务单进度日志)全部在任务纪律写权限集合内;**golden/fixture 零触碰**(与 193/43 全绿互证「为绿而改 fixture」零发生)。代码面 `3\.4\.18` 残留 grep(src/test/webview/esbuild/vitest.config/tsconfig/package.json)= 零命中。

## 6. 对抗审查 —— 两项复核

### 6.1 3.5.x 变更面声明 vs 实测(上游 release notes 亲读)

- **3.5.0**(2026-11-22,安全版,「no further 3.4.x release」):修 SAFE_FOR_TEMPLATES nested-tags reparse 重装配(**= GHSA-hrxw 修复本体**)+ DOM-built 输入模板表达式四路径 + IN_PLACE fail-closed 数处 + CUSTOM_ELEMENT_HANDLING 命名空间检查 + attribute loop 崩溃等——**全部 SFT/IN_PLACE/DOM-node 输入域,与本仓消费面(字符串输入/片段输出/无 IN_PLACE/无 SFT)零交集**;本核验 §3.3 在 SFT 模式实测到该域行为变化(修复方向),default/repo-cfg 面实测零变化——声明与实测吻合。
- **3.5.1**(2026-12-02):WHOLE_DOCUMENT 纯文本+注释 body 丢弃修复、body/html DOM 节点输入 root 禁止时抛错修复、RETURN_DOM/RETURN_DOM_FRAGMENT TS 类型 `| null`、IN_PLACE `<selectedcontent>` 加固、osv-scanner 忽略项清理、依赖/CI 例行更新——**行为变更声明三件(body/html DOM 节点输入、命名空间外 BODY/HTML 节点、TS 类型)均不在本仓调用形态内**,本核验实测两模式逐字节零差异佐证。
- **结论:3.5.0+3.5.1 声明变更面与本仓消费面零交集,实测无消毒默认面变化**(研发「无消毒默认面变化观察项」结论独立证实;SFT 邻域差异如实列 O1)。

### 6.2 R-22 域关联观察(#20 裁决输入,如实记录)

R-22(ledger #20)谓「UI-XSS 语料外 12+ 向量族依赖 DOMPurify 默认面,配置漂移对 43 集成测试不可见」。本核验以 **18 向量族**(语料内 2 + 射程外 16:onmouseover/javascript: href/svg onload/iframe srcdoc/form action/autofocus-onfocus/meta refresh/base href/object data/embed src/math href/details ontoggle/body onload/a ping/img srcset/video source onerror)在 default 与 repo-cfg 双模式对照 3.4.18 vs 3.5.1:**18/18 逐字节零差异,两版消毒后均零风险残留 marker(on* 属性/javascript:-data:text/html URI/危险标签全剥除)**。裁决输入:①升级未改变 R-22 所依赖的默认面(14→18 向量族全 CLEAN 两版一致);②R-22 本体(断言射程 2/14+ 族、配置漂移不可见)与版本无关,**升级后依然成立、敞口未收窄亦未扩大**——#20 裁决(是否扩语料/加配置漂移哨兵)不受本批影响,输入面无变化。

## 7. 观察项(不阻塞,按口径如实列)

- **O1(研发「36 组对照全零差异」口径过宽)**:研发双探针对照结论对 default/repo-cfg 两模式成立(本核验 54 探针独立零差异证实),但其「36 组全零差异」的表述若被外推为「SFT 模式亦零差异」则不穷尽——本核验自选 table-foster-form 探针在 SFT 模式实测 1 差异类(空 form 位置,§3.3,修复方向、无重装配)。数据精度注记,非合规缺陷(研发已如实标注「直探针不覆盖往返面」;且本仓不启用 SFT)。
- **O2(冒烟标题残留 1.5.2)**:pi-real-smoke 套件标题「锁定依赖 bin 1.5.2」字样 = R-28 已登记项,净化真跑实测 1.8.0,零行为影响。
- **O3(docs 版本锚点残留)**:docs/technical-design.md:369 仍记 dompurify 3.4.18(R-29 族锚点未随批更新;本批写权限不含该文件,研发已如实登记,未动)。
- **O4(CHANGELOG 0.1.13 未落)**:任务单交付物⑥明定「发版时统一」——0.1.13 条目属发版批次义务,非本批缺项;注意现存 CHANGELOG.md 含 R-27 已登记的双 0.1.12 小节缺陷,0.1.13 落笔时须按 versioning.md §6.5 勘误约束处理。
- **O5(lock version 自愈兑现)**:lock 内嵌 version 0.1.11→0.1.12 两行 = 上轮预登记「下次 install 自愈」如期兑现,非本批新增变更(逐行 diff 亲证,总变更恰 6 行 = 升级本体 4 + 自愈 2)。
- **O6(发版窗未开)**:package.json version 仍 0.1.12——流水线定位核验→发版 0.1.13→回写关闭 #24,发版属后续批次(同 report-t014 O5 口径)。

## 8. 结论汇总

| 核验项 | 结果 |
|---|---|
| 门禁六项亲复跑(typecheck/build/193/43/**audit=0**/净化冒烟 1.8.0) | ✅ PASS |
| 升级三面(package.json/lock/实装 = 3.5.1;实装↔registry 逐字节一致) | ✅ PASS |
| 冻结 bundle 装运执行面(指纹 3.5.1 + **确定性重建 md5 复现** + .vscodeignore 装运链路) | ✅ PASS |
| GHSA-hrxw 界外(`< 3.5.0` 亲读,3.5.1 界外;audit 前 1 high/后 0 双态亲证) | ✅ PASS |
| 消毒行为对照(default/repo-cfg = 本仓面:**逐字节零差异**;SFT 差异 = 修复方向) | ✅ PASS |
| UI-XSS 用例复跑(5/5,含探针用例 verbose 亲见) | ✅ PASS |
| advisory 三前提条件性复核(SFT 未用/form 禁除/无模板编译) | ✅ 全不成立(维持定性) |
| 窄例外合规(恰两处字符串,零其他改动;commit 4 文件全在权限内;golden 零触碰) | ✅ PASS |
| 对抗审查(3.5.x 声明变更面 vs 实测零交集;R-22 域 18 族零差异零残留) | ✅ 复核成立 |
| 观察项 | ⚠️ 六条,均不阻塞(O1 口径精度/O2-O3 已登记项/O4-O6 流程位) |

**最终判定:PASS。** TASK-015 升级批次在树级、lock 级、实装级、装运执行级四个面独立全绿;audit 复归 0 且 advisory 界外判定亲证;本仓消费面消毒输出逐字节不变(54 探针双模式),UI-XSS 回归全绿;窄例外恰两处合规;SFT 模式的 advisory 修复邻域差异为修复方向且不触及本仓配置。建议流水线进入 0.1.13 发版窗(CHANGELOG 条目按任务单⑥含 R-26 闭环说明与 advisory 追溯,并注意 R-27 勘误约束),冒烟执行须携带 `env -u PI_PACKAGE_DIR`。
