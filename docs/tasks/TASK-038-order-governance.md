# TASK-038 ｜ #61 sdysyhj.* 配置项 order 排序与生效模式标注治理

> 来源:Issue #61(自主裁决授权,#59~#61 roadmap 串行第 3 项)
> 执行:总调度直处(纯声明层分钟级,无需子代理)

## 生效口径核实(grep 留痕)

| 配置 | 读取点 | 生效模式 |
|---|---|---|
| piRuntime/piPath | piBridge.ts:278 spawnClient(新会话重建时 spawn) | 下次启动 pi 子进程(新会话) |
| thinkingDefault | piBridge.ts:466 newSession 后 setThinkingLevel | 新建会话时 |
| sendMode | piBridge.ts:387 每次 prompt 发送读取 | 即时 |
| pasteBadgeThreshold | chatPanel config 消息推送通道 | 即时 |
| outputTailLines | chatPanel.ts:414 截断时 getConfig 读取 | 即时 |

## 落地

- order:piRuntime=1/piPath=2/sendMode=3/pasteBadgeThreshold=4/thinkingDefault=5/outputTailLines=6;
- description 尾注(既有描述保留,仅追加;口径与上表核实一致);
- JSON 合法 + pkg-structure/ui-isolation 门禁 17/17 绿。


## 核验 FAIL 勘误(2026-12-20 00:0x,report-settings-roadmap)

- **根因**:本任务单核实表引 spawnClient(新会话 RPC 路径)为 piRuntime/piPath 读取点——**错误**;实际读取 = extension.ts:53/激活期 resolvePiRuntime 一次性解析(新会话零 respawn);thinkingDefault(extension.ts:77)/tailLines(piBridge options 构造期)同为激活期快照。
- **更正**:四句尾注按实际读取点改写(piRuntime/piPath/thinkingDefault/tailLines = 重载窗口后生效;tailLines 注 ! Shell 例外活读);sendMode 机制引改「每次发送读取」(原引 config 推送通道有误,结论不变);pinnedModels 第 7 键补 order+尾注(核验附带项)。
- #59 屏内尾注「新会话」半句同源失实——更正随声明层同步(chatPanel 尾注行)。
