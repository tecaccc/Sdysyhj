# TASK-035 ｜ #58 批次 C:! Shell 直通模式

> 来源:Issue #58 C-⑩(自主裁决授权,#58 立项指令延续;评估 = 全功能落地)
> 执行:worker dd337971(主体实现+P-10 双变异)+ 总调度接手收尾(worker 传输层中止于全量门禁前,工件完整)

## 交付记录

- **! 前缀变身**:textarea 等宽 + $ gutter(warning accent)+ hljs bash 高亮覆盖层(复用 --sd-hljs token 面,文字透明化)+ placeholder 切 shell 语义;退出还原;
- **Enter 执行**:协议恰两条新成员(run_shell/shell_result);宿主工作区 cwd child_process + 超时保护 + 输出截断(outputTailLines 语义);执行独立 in-flight 标志(与 pi turn 并存安全,自主裁决);
- **输出呈现**:卡片入消息流(等宽+exit 状态色);标记块 --- sdysyhj-shell-output --- 随下一条 prompt 附加(发送后清除);「不发送给模型」开关仅本地;
- **A-① placeholder** 「规划中」字样随落地更新为实际提示;
- **新增单测**:webview-batch-c ×N(变身/执行/标记块/不发送零泄漏)+ host-shell-batchC ×M(宿主路由/超时);P-10 双变异红(去标记块红 2/去变身红 6,还原零污染);
- 门禁:typecheck 0 / 裸跑 476 / audit 0(总调度亲复跑)。

## 断点

- worker 传输层故障("Upstream response stream ended");工件完整,P-10 已自证;总调度接手门禁与任务单收尾。
