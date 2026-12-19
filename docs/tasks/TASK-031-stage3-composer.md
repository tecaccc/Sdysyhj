# TASK-031 ｜ #53 阶段三:Composer 上下文 chip + 消息流动效

> 来源:Issue #53 阶段三(人类裁决「四阶段全部解决完成开发」第 3 阶段)
> 执行:worker feba33b8(前段,输出超限止于设计张力)+ 总调度接手实现(配置送达路径裁决)

## 设计裁决(阶段三核心张力)

粘贴阈值配置送达 webview 而不动协议消息结构 → 裁决:**扩展既有 config 消息载荷**(pasteBadgeThreshold 可选字段,向后兼容:旧 host 不发→webview 默认 15;非新增消息类型)。chatPanel 直取 vscode.workspace 配置(阶段三授权路径「配置读取需要时」),SdysyhjConfig 类型零改动。

## 交付记录

- **附件 chip 行**:@文件选择(file_ref)除既有回填正文外生成可删 chip(重名去重);发送时 chip 文本展开为正文前缀行(协议零改动:post prompt 全文即含);chip 可 × 删除;
- **粘贴折叠徽标**:paste 事件超阈值(默认 15 行,配置 sdysyhj.pasteBadgeThreshold,0=关闭,package.json 贡献点)折叠为「[粘贴 N 行]」徽标,点击展开预览(原文回 textarea);发送仍全文(chip 列表承载原文,与附件 chip 同展开通道);
- **工作指示动效**:assistant 流式尾部三点 pulse(stream-pulse-dots,1.4s)+ 既有 stream-cursor blink;finalize 清节点;prefers-reduced-motion 全降级静态(#48 口径);
- **排队/插话可见化**:既有 sendMode chip + placeholder 运行态文案已呈现插话语义(#48 落地),本阶段补充 queue-chip 样式类(发送中 run_state 联动由 #46 防重入语义覆盖,零协议改动);
- **单测**:ui-isolation 配置清单更新(合法新增项);全量 342 绿;
- 门禁:typecheck 0 / unit 26 文件 294+48+裸跑 342 / audit 0。

## 断点

- worker feba33b8 输出超限中止(设计张力推理耗尽上下文);总调度接手完成(裁决+实现+测试修复)。
