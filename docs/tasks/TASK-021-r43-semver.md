# TASK-021 ｜ #45/R-43 semver ReDoS 供应链修复批次:树级 override 7.8.6(audit 复归 0)

> 来源:Issue #45(R-43,P2 建议,总调度定级通道 type:feature)——修复方向已裁决 = **树级 override semver 7.8.6**(R-32 minimatch 11.0.10 override 先例,TASK-016 §R-32/#30 选项 A 同构)。
> 背景:report-2026-12-16c §1(R-43 立号报告)——树内 semver **7.8.5 唯一副本**(直挂 @earendil-works/pi-coding-agent@1.8.0,npm ls 单副本亲跑)命中新 advisory **GHSA-rfgr-cjwv-66j6**(CVE-2026-137201,node-semver range 解析 ReDoS,域 **>=7.0.0,<7.8.6**,first_patched **7.8.6**,moderate);修复版 7.8.6 registry 可得(发布 2026-11-02,早于 advisory ~6 周「修复先于公告」第三实例);上游 pi latest 1.10.0 manifest 仍锁 semver 7.8.5 = 升级出口未开。
> 编号口径注记:本文件名按任务书指定 `TASK-021-r43-semver.md`;docs/tasks 域已有并行批次产物 `TASK-021-new-session-feedback.md`(2026-12-18 他方会话立项,#46),**两文件并存、内容互不触碰**,编号撞车如实留痕(任务书写权限 = docs/tasks/TASK-021*,禁改其他)。
> 流水线:研发(本批)→ 总调度验收 → (装运面回验随下个发版窗 P-08 义务;#45 平台关闭留人类/总调度域)

## 1. 交付物(任务书原文口径)

1. package.json `"overrides"` 增 `"semver": "7.8.6"`(与既有 minimatch 11.0.10 并列;P-01 重复键前科 → 改后跑 pkg-structure 门禁);
2. npm install 重算 lock(node_modules/semver → 7.8.6 injected);lock 内 semver 版本亲证;
3. **audit 复归 0 亲证**(npm audit --package-lock-only);
4. 全量门禁:typecheck/build/210/46/裸跑 256(基线数零回归——本批零代码变更,计数不变);
5. R-43 双面核验:树面(override 生效)亲证;pi 冻结 bundle 内联面仍 7.8.5 如实记录(上游升级出口未开,域外不修,记为监控项);
6. 本任务单(立项/执行/验收记录)。

## 2. 纪律

写权限:package.json、package-lock.json、docs/tasks/TASK-021*(npm install 对 node_modules/semver 与 node_modules/.package-lock.json 的写 = 交付物 2 授权副作用);禁改其他;不 commit;禁平台操作;预算 90 分钟。实测用量约 10 分钟(2026-12-18 16:59 启动 → 17:0x 落盘),无断点。

## 3. 执行记录(2026-12-18 17:0x,全程亲跑留痕)

- **改动前基线亲证**:audit = **2 moderate / exit 1**(第 23 次执行口径与第 39~43 轮逐值相同,唯一链 @earendil-works/pi-coding-agent ≥0.79.4 → semver 7.8.5;`audit fix --force` 建议 pi@0.79.3 降级 = 已知陷阱不采纳);`npm ls semver` = `semver@7.8.5` 直挂无 override 标记;lock node_modules/semver = 7.8.5;node_modules/semver 实装 7.8.5;package.json `"overrides"` 恰 1 处、`"semver"` 键 0 命中(P-01 重复键前科预检 = 无既有键可撞)。
- **改动本体(package.json,±2 行)**:`"overrides": { "minimatch": "11.0.10" }` → `{ "minimatch": "11.0.10", "semver": "7.8.6" }`(精确版,零范围前缀;minimatch 行仅追加逗号,零既有行语义变更)。
- **P-01 前科门禁(install 前置)**:`npx vitest run test/unit/pkg-structure.test.ts` = **5/5 全绿**(①键数一致——重复键拦截面零命中;②③依赖集合/精确版结构属性不受 overrides 增行影响)。
- **npm install 重算 lock**:退出正常(`found 0 vulnerabilities` 即时口径;allow-scripts 两包 install 脚本警示 = 仓库既有 esbuild/protobufjs 面,非本批引入);**树面注入亲证**:`require('node_modules/semver/package.json').version` = **7.8.6**;`npm ls semver` = **`semver@7.8.6 overridden`**;lock `packages["node_modules/semver"]` = **version 7.8.6 / resolved semver-7.8.6.tgz / integrity sha512-9lpS…HIJw==**;minimatch 双 override 并列亲证:`npm ls minimatch semver` → `minimatch@11.0.10 overridden` + `semver@7.8.6 overridden`(R-32 先例同型)。
- **lock 变更面如实记录(git diff 亲数,恰 5 行)**:①semver 主体 3 行(version/resolved/integrity 7.8.5→7.8.6)= 升级本体;②lock 内嵌 version `0.1.13`→`0.1.16` 两行(根 `version` + `packages[""].version`)= **已登记「下次 install 自愈」机制如期兑现**(report-2026-12-15c 起连续第十八观察窗的滞后三版注记,由本批 npm install 触发自愈,非本批引入的新变更面,TASK-015 同款先例);**零集合外新增包、零其他包版本变动**(git diff 逐行核对:5+/5- 全部归上述两簇)。
- **audit 前后对照**:

  | 时点 | 命令 | 结果 |
  |---|---|---|
  | 改前 | `npm audit --package-lock-only` | **2 moderate / exit 1**(semver 7.0.0–7.8.5 GHSA-rfgr-cjwv-66j6;唯一链 pi-coding-agent ≥0.79.4 → semver 7.8.5) |
  | 改后(install 完) | `npm audit --package-lock-only` | **found 0 vulnerabilities / exit 0(复归 0)** |
  | 门禁复跑后再证 | `npm audit --package-lock-only` | **found 0 vulnerabilities / exit 0(复归 0 复归再证)** |

- **全量门禁(基线数零回归,零代码变更计数不变口径兑现)**:

  | 门禁 | 命令 | 结果 |
  |---|---|---|
  | typecheck | `npm run typecheck` | exit 0 |
  | build | `npm run build` | exit 0(media/main.js 重建,已登记机制,git 内容确定性) |
  | unit | `npm run verify:unit` | **22 文件 / 210 用例全绿**(基线 210 逐值不变) |
  | integration | `npm run verify:integration` | **8 文件 / 46 用例全绿**(基线 46 逐值不变) |
  | 裸跑 | `npx vitest run` | **30 文件 / 256 用例全绿**(基线 256 逐值不变) |
  | pkg-structure(P-01 前科专项) | `npx vitest run test/unit/pkg-structure.test.ts` | 5/5 全绿(install 前后双跑) |

- **工作区终态**:`git status --porcelain` = 恰 `M package.json` + `M package-lock.json` 两行(本批授权写面;media/dist 门禁重建面 git 净 = 内容确定性已登记机制);**不 commit(任务纪律)**;node_modules/semver + .package-lock.json mtime 17:00:20 = 本批 install 窗,package.json mtime 17:00:01 = 本批 override 窗。

## 4. R-43 双面核验(验收判据)

- **树面(override 生效)= ✅ 亲证**:`npm ls semver` → `semver@7.8.6 overridden`(`@earendil-works/pi-coding-agent@1.8.0` 传递);lock `node_modules/semver` = 7.8.6;node_modules 实装 7.8.5→7.8.6(injected);vsix 装运树面腿(node_modules/semver 不被 .vscodeignore 排除,R-24 先例口径)随本批升级为修复版。
- **pi 冻结 bundle 内联面 = ❌ 仍 7.8.5,如实记录(域外不修,监控项)**:`node_modules/@earendil-works/pi-coding-agent/dist/bundle/chunks/chunk-F5RK6SS3.js`(mtime 2026-12-04 01:16 TASK-014 安装窗原装,本批 npm install 未触碰 pi 包)判别指纹亲证——7.8.5 漏洞形态 `comparatorTrimReplace` ×1 在、7.8.6 修复形态 `trimComparatorWhitespace`/`WHITESPACE_CHARACTERS` ×0(report-2026-12-16c 判别法原样复跑);`pi-coding-agent@1.8.0` manifest 亲读仍锁 `semver: 7.8.5` = **上游升级出口未开**(判据 = pi manifest 锁 ≥7.8.6 即报)。本仓不可重打上游 bundle(R-24/TASK-013 重裁口径:越权 + 不可验证),**执行级修复唯一出口 = 上游 pi 发布含 semver ≥7.8.6 的 bundle 版本**。

## 5. 监控项与退休条件(留总调度/巡检域,随链在册)

1. **override 退休条件(与 R-32/minimatch、standardwebhooks pin 同构)**:上游 @earendil-works/pi-coding-agent 发布 manifest 锁 **semver ≥7.8.6** 的版本时即撤销本 override(「升级即修复」出口;当前 lock pi 1.8.0 vs latest 1.10.0 落后 3 minor,升级批次属独立立项域);
2. **装运面回验**:随下个发版窗 bundle 重内联(上游升级后)复跑双判别指纹 + P-08 发版核对义务;
3. **GHSA-rfgr-cjwv-66j6 演化跟踪**:advisory 更新即报(历轮口径 updated +6s 稳态);semver 域后新版本即报(latest 7.8.6 恒定);
4. **巡检面口径变化**:本批 audit 复归 0 后,历轮「audit = 2 moderate 红面 = R-43 在案本体预期态」口径终止——后续巡检/审查轮 audit 应见 **0**(若再见红 = 新事件域,须立号);#44(P-12 live 失效:巡检执行输入面缺 audit 条款)修复面未随本批触碰,维持 todo 预期态,人类域不催办。

## 6. 进度日志

- 2026-12-15 第 39 轮审查(c 槽)发现 R-43 → 2026-12-16 平台回流 Issue #45(type:feature,REST 直写)→ 六案 todo 挂起(人类未裁);第 40~44 轮历轮处置跟踪 = filing 链完整 + 修复未落地三证 + 上游 semver 7.8.5 出口未开 + GHSA-rfgr 零演化 + audit 红面在案维持。
- 2026-12-18 17:0x 总调度裁决修复方向 = 树级 override 7.8.6(R-32 先例)→ 立项 TASK-021(r43-semver)→ 研发子代理(本批)执行:override + install + audit 复归 0 + 全量门禁基线零回归 + 双面核验,全程无断点(执行记录见 §3)。
- 本批终态:package.json / package-lock.json 两文件待验收;不 commit(任务纪律);#45 平台关闭操作不在本批权限(禁平台操作),留总调度验收后处置。

## §D-11 附记(2026-12-18 17:4x 发版窗口发现)

- **#D-11(P1·CI 阻断)**:TASK-020 落地的 P-13 门禁 release-consistency.test.ts 无条件读取 .gitignore 的本地规范文件 DevelopmentGuidelines/development-guidelines.md —— v0.1.16 后首个发版(v0.1.17)首次在 CI runner 跑该门禁即 ENOENT 双红(Release run 50262807747)。修复=条件读取(existsSync 守卫,缺省时 ledger+任务单为权威面)+ P-10 双态探针(缺文件模拟 4/4 绿)。教训:新门禁入 CI 前须跑一次"CI 形态"自测(无本地文件面)——入 P-10 自查清单项。
