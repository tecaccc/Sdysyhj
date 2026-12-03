# TASK-014 ｜ pi 1.5.2→1.8.0 升级批次(R-24 执行级闭环 → 0.1.12)

> 来源:Issue #22(R-24 P1)——上游 pi-coding-agent 1.8.0 发布(2026-12-03 20:40),manifest+冻结 bundle 双切修复版(cross-spawn 7.1.2/minimatch 11.0.9,指纹实证 report-2026-12-04 §1);TASK-013 重裁预设的路径②触发
> 流水线:研发(升级+验证)→ 总调度验收 → 独立核验 → 发版 0.1.12(含 P-08 义务)→ 回写关闭 #22

## 1. 交付物

1. **升级**:package.json pi-coding-agent 1.5.2 → 1.8.0(lock 同步);1.5.2→1.8.0 跨 3 minor+1.6.0/1.6.1/1.7.0——**P-07 精神:传递 delta 留痕**(上游四版 release notes/依赖契约变化面摘要入本任务单);
2. **overrides 去留**:1.8.0 原生锁修复版后 overrides 冗余——若升级后 lock 树实测已含修复版则**移除 overrides**(避免死重,R-24 树级教训);若有缺口如实报告保留理由;
3. **P-08 义务执行**:发版前对端版本域核对(lock 1.8.0 vs registry latest + 四版 release notes 变更面留痕);
4. **验证硬约束**:四门禁全绿 + **pi-real-smoke 真跑(1.8.0 真实 RPC 握手——升级后协议漂移的核心实证)** + audit 维持 0;
5. **golden 契约纪律**:若 golden/integration 用例因 pi 事件协议变化失败——**停下报告,不静默适配**(契约漂移 = 新发现,交总调度裁决;禁止为绿而改 fixture)。

## 2. 失败回路

任何门禁/冒烟失败且根因=上游契约变化 → 停止,报告契约漂移证据,转人类裁决(可能升级降级/回退 1.5.2+overrides 维持树级)。

## 3. 进度日志

- 2026-12-04 01:1x 总调度:第 15 轮捕获出口打开;#22 转 in-progress(issuecomment-7386082397);本批次立项;研发子代理派发;
- 2026-12-04 01:1x~01:4x 研发:升级+验证全部落地,终态全绿(详见 §3.1 执行记录、§3.2 P-07 传递 delta、§3.3 P-08 变更面摘要、§3.4 overrides 处置留痕);契约漂移 **零触发**(golden/integration 43/43 全绿+pi-real-smoke 1.8.0 真实握手);未 commit(待总调度验收);

### 3.1 执行记录(研发子代理, 2026-12-04 01:1x~01:4x)

1. **升级实装**:package.json `@earendil-works/pi-coding-agent` 1.5.2→**1.8.0** + npm install(实装验证:node_modules 包 package.json=1.8.0、`.bin/pi` symlink→`dist/bundle/cli.js`、lock 同步 269 条目);engines `node >=22.19.0` 零变化(本机 v24.19.0);
2. **树级实测**:cross-spawn **7.1.2**(原生锁,与旧 override 同值)、minimatch **11.0.9**(原生锁修复版)、undici 8.12.4、openai 7.19.0→7.59.0、@google/genai 2.21.0→3.6.1(major)、新增 @aws-sdk/credential-provider-node(3.972.82)——R-24 原目标面(cross-spawn/minimatch)原生修复成立,旧两条 overrides 确为死重;
3. **新发现(升级引入,已裁决处置)**:移除 overrides 触发 npm 全树重解析→standardwebhooks 1.1.1→1.4.1(@anthropic-ai/sdk ^1.0.0 传递,pi-ai 子树)→新依赖 @stablelib/ed25519@1.0.3 → **GHSA-x3ff-w252-2g7j**(Ed25519 签名可塑性,moderate, CVSS 5.3 AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:L/A:N, CWE-347)→ audit=2 moderate≠0,且 `npm audit fix` 实测无操作(不落地);对照实验(/tmp 隔离 --package-lock-only):保留旧 overrides 时 standardwebhooks 停 1.1.1(无 ed25519)——跳变根因=overrides 移除触发的重解析,非 1.8.0 本身;运行面实测:dist/extension.js 仅 `require.resolve(pi包)`+spawn 冻结 bundle(自包含),@stablelib/ed25519 全树零加载路径(纯树级/vsix 装运死文件,零执行面);
4. **门禁终态**:typecheck ✓ / build ✓ / verify:unit **193/193** ✓ / verify:integration **43/43** ✓(含 golden-replay、ui-golden-dom、pi-bridge、rpc-client、pi-real-smoke——**协议漂移检测面零失败**) / npm audit **0 vulnerabilities** ✓;
5. **pi-real-smoke 1.8.0 真跑**:`--reporter=verbose --disable-console-intercept` 留痕:`[pi-real-smoke] 本机 pi --version 实测:1.8.0`;`which pi → node_modules/.bin/pi → 实路径 node_modules/@earendil-works/pi-coding-agent/dist/bundle/cli.js`;get_state 真实 JSONL RPC 握手 PASS(826ms:response.success + id/command 回显 + data.sessionId/data.model.id 契约字段齐全,零 mock/fake);**PI_PACKAGE_DIR 勘误**:首跑留痕 1.5.2 系本会话(研发子代理运行于 pi 内)`PI_PACKAGE_DIR` 环境变量指向 nvm 全局 1.5.2 劫持版本报告面(getPackageDir() 优先读该 env,chunk-EANOEWGP `VERSION=pkg.version`)——**执行面始终是 repo 1.8.0 bundle**(which 实路径+bundle mtime 01:16+指纹实证);`env -u PI_PACKAGE_DIR` 净化重跑即 1.8.0;后续核验/发版轮跑冒烟时须注意该 env 劫持(子代理会话内必现);
6. **.vscodeignore 装运面**:pi 包 1743 文件,被排除 367 .ts + 530 .map(.bin/test 零涉及);**dist/bundle 91 个 .js 全装运(0 map/ts)**——1.8.0 修复版 bundle 随 vsix 装运完整;实装副本指纹复核(装运这份,闭环 15 轮 tarball 实证):cross-spawn 7.1.x 修复指纹 6/6 命中(%%cd:~,% / cmd.exe 行断言 / isBatchFileRegExp / trailingDotsAndSpacesRegExp / escapePercent / batchCommand)、7.0.x 漏洞指纹 0 命中、minimatch 修复指纹 5/5 命中(DEFAULT_BRACE_EXPAND_MAX / DEFAULT_GLOB_STAR_RECURSION_MAX / cacheTotalWeight / cacheWeight / AWE_KEY);
7. **门禁按设计拦截留痕(P-03 纪律生效证据)**:升级后首次 verify:unit = 191/193,两红均为 ui-versions 版本冻结门禁(PINNED_DEPENDENCIES 表+③ 断言硬编码 1.5.2)——门禁设计意图正是让版本变更显式化,非契约漂移/非协议变化/非环境噪声;总调度窄例外裁决后仅两处字符串 1.5.2→1.8.0 更新(零其他改动),复跑 193/193 全绿;pi-real-smoke suite 标题内残留 "1.5.2" 字样为标题文本(非断言,零行为影响,窄例外范围外未触碰);
8. **写权限面**:package.json(版本+overrides)、package-lock.json、node_modules(npm install)、test/unit/ui-versions.test.ts(总调度窄例外:两处字符串)、本任务单;**未 commit**(禁令遵守,工作区净三文件待验收:package.json / package-lock.json / test/unit/ui-versions.test.ts);网络只读(npm view ×12 + npm pack ×1 落 /tmp 已清理);

### 3.2 P-07 传递 delta 留痕(npm view 五版 dependencies 实测,network 只读)

**pi-coding-agent 直依赖差分(1.5.2→1.8.0, 21→23 项)**:

| 变更 | 1.5.2 | 1.6.0 | 1.6.1 | 1.7.0 | 1.8.0 | 引入版 |
|---|---|---|---|---|---|---|
| @earendil 家族五包(pi-ai/pi-mcp/pi-tui/pi-codemode/pi-agent-core) | 1.5.2 | 1.6.0 | 1.6.1 | 1.7.0 | 1.8.0 | 四版锁步 |
| **cross-spawn** | 7.0.6 | 7.0.6 | 7.0.6 | 7.0.6 | **7.1.2** | **1.8.0**(GHSA-ghv9-86vm-4v8m 修复) |
| **minimatch** | 11.0.3 | 11.0.3 | 11.0.3 | 11.0.3 | **11.0.9** | **1.8.0**(GHSA-cf2h-pxjq-68xw/hqmv-qgp3-jx75/c859-jr93-m5j4 修复) |
| undici | 8.12.3 | 8.12.4 | 8.12.4 | 8.12.4 | 8.12.4 | 1.6.0(六条 GHSA 修复) |
| @earendil-works/pi-schema(新增直依赖) | (传递) | (传递) | (传递) | (传递) | **1.8.0** | 1.8.0(原经 pi-agent-core 传递,升直依赖) |
| 其余 16 项(diff/jiti/yaml/chalk/ignore/semver/typebox/highlight.js 10.7.3/quickjs-wasi/lovely-mermaid/brace-expansion 5.0.12/hosted-git-info/proper-lockfile/photon-node 等) | — | — | — | — | — | 四版零变化 |

**家族包联动(pi-mcp 等)**:pi-mcp 1.5.2→1.8.0:cross-spawn 7.0.6→**7.1.2** + pi-schema 1.8.0(新增);pi-agent-core:家族锁步+pi-schema 锁步(无外部依赖);**pi-ai**:openai 7.19.0→**7.59.0**、@google/genai 2.21.0→**3.6.1(major)**、新增 @aws-sdk/credential-provider-node 3.972.82、pi-schema/pi-telemetry 锁步;pi-codemode:quickjs-wasi 3.6.2 零变化;pi-tui:marked 18.0.11/marked-cjk-friendly/get-east-asian-width 零变化(与本仓直依赖 marked 18.2.1 无冲突,lock 去重);

### 3.3 P-08 对端版本域核对 + 四版 release notes 变更面摘要(事件协议/API 面,npm pack 1.8.0 tarball CHANGELOG 亲读)

- **对端版本域**:lock=1.8.0 == registry latest=1.8.0(dist-tags 无 beta/next);time.1.8.0=2026-12-03T12:40:45.354Z;1.7.0→1.8.0 直接跳版无中间版;engines `node >=22.19.0` 四版零变化;
- **RPC/事件协议面(本仓桥接消费面)**:四版**零 JSONL 帧/get_state 响应形状破坏性变更**;增量性变化:① 1.6.0——RPC new_session/switch_session/fork/clone 不再双跑 extension session_start 处理器,RPC 客户端**新增**接收 session_start 处理器发出的事件(如 entry_appended)(事件流增量);② 1.6.1——bash 工具结构化输出**新增** `full_output_error`/details.fullOutputError(BashResult/BashExecutionMessage 字段增量;若桥接解析 bash details 需注意新增字段向后兼容);③ 1.7.0——RPC/print/JSON 模式 invalid models.json 改经 diagnostics 报告(createAgentSessionServices 返回 warning);④ 1.8.0——同 tick 双 prompt() 至 idle 会话不再报 "Agent is already processing a prompt" 而按 streamingBehavior 排队(与本仓 steer/followUp 队列模式同向);
- **API/面破坏性变更(四版,均不触本仓消费面——本仓仅 spawn CLI+JSONL RPC,不 import pi 内部 API)**:1.6.0 扩展组件 render() 返回 readonly string[];1.6.1 showCacheMissNotices 设置拆分为四项 notices.*;1.7.0 移除安装遥测(enableInstallTelemetry/PI_TELEMETRY);1.8.0 getShellConfig() 对 Windows Git Bash 返回 commandTransport:"env"+SHELL_COMMAND_ENV_VAR、SessionManager.open(path) 默认目录语义变更、OpenRouter 图像 API 更名;安全修复(1.8.0 Changed):cross-spawn 7.1.2(GHSA-ghv9-86vm-4v8m,Windows 批处理命令注入)、minimatch 11.0.9(三条 GHSA,通配符慢编译/缓存内存增长);1.6.0 undici 8.12.4(六条 GHSA);

### 3.4 overrides 处置留痕(裁决来源:总调度(跨会话路由),两轮)

**终值(三态对照)**:旧 `{cross-spawn: 7.1.2, minimatch: 11.0.10}`(TASK-013 R-24 树级修复)→ 新 `{standardwebhooks: 1.3.0}`(精确版);

- **裁决过程**:分叉 1(overrides 去留×audit-0 互斥)→ 选项 B:移除 cross-spawn/minimatch 两条死重(与原生锁同值/纯压制,死重性质),新增单条 standardwebhooks→1.3.0;依据:audit-0 监视器价值不可牺牲、新 pin 为活约束(正阻断 GHSA-x3ff-w252-2g7j 传递依赖)与死重性质相反、运行面零加载路径(纵深防御非紧迫风险);分叉 2(ui-versions 版本门禁 2 红)→ 窄例外:仅两处字符串 1.5.2→1.8.0;
- **standardwebhooks 1.3.0 pin 冗余化触发条件(螺旋循环漂移监视追踪标的)**:上游 @anthropic-ai/sdk 跳版改依赖域、或 standardwebhooks 发布无 @stablelib/ed25519 依赖的新版、或 GHSA-x3ff-w252-2g7j 获 ^1.0.3 范围内修复版——任一成立后该条 override 可撤,撤后复核 audit=0;**下轮审查应核此条**;
- **实装形态**:override 生效后 npm 将 standardwebhooks 置于嵌套位 `node_modules/@anthropic-ai/sdk/node_modules/standardwebhooks@1.3.0`(物理实装已验证),@stablelib/ed25519 全树零存在,audit=0;
- 2026-12-04 01:1x~01:3x 研发子代理(24898126)完成升级实装,两分叉经总调度裁决(跨会话路由):①overrides 处置=**选项 B**(移除 cross-spawn/minimatch 死重,新增活 pin standardwebhooks→1.3.0 阻断 GHSA-x3ff 传递;冗余条件=上游 sdk 跳版后可撤,留螺旋循环追踪);②版本门禁窄例外(ui-versions 两处 1.5.2→1.8.0,门禁设计意图=变更显式化)。子代理实测:协议漂移零失败(integration+golden)、pi-real-smoke 1.8.0 真跑 826ms(含 PI_PACKAGE_DIR 环境劫持取证:报告面 1.5.2 系 nvm 全局劫持,执行面恒为 repo 1.8.0 bundle,净化复跑 ✓)、audit 0、.vscodeignore 装运面 91 bundle 全装运指纹 6/6+5/5。子代理在第二裁决回复前被撤回(ask deadline 超时),工作已全部落地未提交。
- 2026-12-04 01:3x 总调度接管:四门禁亲复跑全绿(typecheck 0/193/43),提交升级本体;独立核验派发。
- 2026-12-04 01:5x 独立核验 PASS(docs/verification/report-t014.md):门禁亲复跑全绿(193/43/audit 0/冒烟 1.8.0 真跑 836ms+PI_PACKAGE_DIR 劫持独立复现与勘误属实);协议文档 1.5.2↔1.8.0 逐字节一致、33 命令枚举零增减;装运指纹双侧对照 6/6+5/5(1.5.2 负对照 0);**P-08 四版 release notes 核对留痕(报告 §5)——R-23 执行面在本发版窗闭环**
- 2026-12-04 01:5x 发版 v0.1.12(versioning.md §5:五处一致、密钥 CLEAN、annotated tag)
- 2026-12-04 01:1x 研发交付(24898126):全绿(193/43/audit 0/净化冒烟 1.8.0 真跑/协议零漂移);两项总调度裁决(overrides 选项 B + 门禁窄例外)留痕 §3
- 01:5x 独立核验 PASS(report-t014:bundle 指纹 6/6+5/5 修复版实证、@stablelib/ed25519 零存在、窄例外逐行合规、净化冒烟独立复现);**双会话事件 #2**:并行会话于 02:01:13 消费本会话工作区遗留(版本号/CHANGELOG/核验报告)完成发版 commit ac27dfe+tag+推送(内容逐项核对正确,竞速无冲突零损伤)
- 02:0x **v0.1.12 双通道确认**(Release run 47169028956 + GitHub Release v0.1.12 附 vsix);**#22 关闭 completed+agent:done(issuecomment-7387638084);R-24 全链闭环;TASK-014 闭环**
- 2026-12-04 02:2x 发版双通道确认 + **TASK-014 闭环**:Release workflow(v0.1.12 tag)success + GitHub Release v0.1.12 附 vsix;Issue #22 关闭 completed+agent:done(终态评论带双通道链接);#21(R-23)留评:执行面已随本发版窗闭环(P-08 留痕 report-t014 §5),结构性落点待裁决维持 open
