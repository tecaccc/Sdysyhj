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
