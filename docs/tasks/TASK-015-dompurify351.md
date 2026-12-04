# TASK-015 ｜ R-26 修复批次:dompurify 3.4.18→3.5.1(→ 0.1.13)

> 来源:Issue #24(R-26,P1,总调度定级)——HIGH advisory GHSA-hrxw(<3.5.0;发布于 v0.1.12 后 5.9h);升级即修复出口开放
> 流水线:研发 → 总调度验收 → 独立核验 → 发版 0.1.13 → 回写关闭 #24

## 1. 交付物

1. package.json dompurify 3.4.18→**3.5.1**(npm install 实装;lock 同步);
2. ui-versions.test.ts 双串窄例外(PINNED 表 + ③ 断言 "3.4.18"→"3.5.1",零其他改动;先例 TASK-014);
3. **audit 复归 0**(--package-lock-only);
4. 四门禁 + pi-real-smoke(env -u PI_PACKAGE_DIR 净化口径)全绿;
5. XSS 探针用例(UI-XSS)在 3.5.1 下全绿(消毒行为回归面);
6. CHANGELOG 0.1.13 条目(发版时统一;含 R-26 闭环说明与 advisory 追溯)。

## 2. 纪律

写权限:package.json(版本)、package-lock.json、node_modules、test/unit/ui-versions.test.ts(双串)、docs/tasks/TASK-015;禁改其他;不 commit;禁平台操作;预算 90 分钟。

## 3. 进度日志

- 2026-12-04 14:0x 总调度:#24 分诊(P1 属实,升级即修复)→ 立项;研发子代理派发;
- 2026-12-04 13:1x~13:2x 研发子代理:升级本体落地,四门禁 + audit 复归 + 净化口径冒烟全绿,无断点。留痕:
  - **升级终态**:package.json dompurify 3.4.18→**3.5.1**(1 行);npm install 实装亲读 node_modules/dompurify = **3.5.1**(dist mtime 12-04 13:20);webview 冻结 bundle 亲证 media/main.js 含 `DOMPurify.version = "3.5.1"`(零 3.4.18 残留);ui-versions.test.ts 双串窄例外恰 2 处(PINNED 表 dompurify 行 + ③ 断言),git diff 亲证 ±2 行零其他改动,test//src//webview/esbuild 面 grep `3\.4\.18` 零残留。
  - **lock 变更面如实记录**(12 行):root dependencies dompurify 行 + node_modules/dompurify 三键(version/resolved/integrity)= 升级本体;另 lock 内嵌 version 0.1.11→0.1.12 两行 = 上轮已登记的「下次 install 自愈」如期兑现(report-2026-12-04b §8⑤),非本批引入的新变更;**零集合外新增包、零其他包版本变动**(@types/trusted-types 2.0.7 为 HEAD lock 既有 optional 依赖,mtime 11-17 前装,非新增)。
  - **audit 前后**:前 = 1 high(dompurify <3.5.0 / GHSA-hrxw-jjj6-2g2j,exit 1,与 report-2026-12-04b §1 逐值一致);后 = **found 0 vulnerabilities,exit 0**(复归)。
  - **门禁+冒烟**:typecheck ✓;build ✓(media/main.js 578.9kb);verify:unit = 18 文件/**193** 用例全绿;verify:integration = 8 文件/**43** 用例全绿;`env -u PI_PACKAGE_DIR` 净化口径 pi-real-smoke = 1/1 全绿(873ms),控制台留痕「本机 pi --version 实测:**1.8.0**」「which pi → 实路径 /data/workspace/Sdysyhj/node_modules/@earendil-works/pi-coding-agent/dist/bundle/cli.js」(净化生效,未被 nvm 全局 1.5.2 劫持;套件标题残留「1.5.2」字样 = R-28 已登记项,非本批范围)。
  - **UI-XSS 消毒行为回归**:ui-golden-dom.test.ts UI-XSS 探针用例单独 verbose 复跑 ✓(「DOM 零新增 script 元素、img 事件属性消毒、正文逐字保义可见、哨兵无副作用」);文件级 5/5 全绿。
  - **R-22 域观察(3.5.1 消毒面变化,如实记录,不扩语料)**:对照探针 = 3.4.18(registry tarball 内存加载,sha512 与 HEAD lock integrity 亲证一致)vs 3.5.1(实装),12 用例(UI-XSS 双探针/advisory 嵌套 form+模板表达式/md 典型产物/35 标签面/24 属性面/危险 href/实体/CDATA/注释)× 3 配置模式(default / 本仓 repo-cfg / SAFE_FOR_TEMPLATES)= **36 组对照全零差异**——3.5.1 对本仓消费面的消毒输出逐字节不变;SAFE_FOR_TEMPLATES 向量直sanitize 探针两版输出亦一致(advisory 的模板表达式重装配机制依赖「序列化→重解析」往返 + 模板引擎编译,本仓三重前置均不满足,同 report §1 条件性定性;直探针不覆盖该往返面,如实标注)。结论:无消毒默认面变化观察项。
  - **范围外观察(不改,交总调度)**:docs/technical-design.md:369 残留 dompurify 3.4.18 版本锚点(R-29 同族——窄例外边界外锚点未随批更新;本批写权限不含该文件,未动);docs/verification/report-t011.md:34 / report-t012.md:34 的 3.4.18 为历史时点冻结报告记载,陈述准确无需改。
  - 工作区终态:package.json / package-lock.json / test/unit/ui-versions.test.ts 三文件待验收(docs/review/ledger.md 与 report-2026-12-04b.md 的并行改动系并行审查会话产物,非本批,未触碰);不 commit(任务纪律)。
- 2026-12-04 14:0x 发版 v0.1.13(57987e6+tag,CHANGELOG 含 v0.1.12 双条目勘误说明);14:1x **双通道确认**(Release run 47276492523 + GitHub Release v0.1.13 附 vsix);**#24 关闭 completed+agent:done;R-26 闭环;TASK-015 闭环**
