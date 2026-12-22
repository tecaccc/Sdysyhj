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

---

## 裁决记录：附件 chip 组帧规格句澄清（2026-12-22，总调度）

- **歧义**：本单 :12 交付记录句「@文件选择(file_ref)除既有回填正文外生成可删 chip(重名去重)」与 R-48（#54 修复）已立的仓库自证不变量「chip 与正文不得同串双载」冲突——@ 选择行内 token 替换 + chip 同步加 = 同串双载体违例（U-02/#93 实证：每选中一次 prompt 双份）。
- **裁决**（依据 github-operations.md §4.1 立项授权条款，2026-12-22 人类指令固化）：该句以 **R-48 不变量为准**修正为——「@ 文件选择（file_ref/菜单选中）行内引用为单载体（选中即行内 token 替换，不生成 chip）；chip 仅承载**无光标语境**附件（拖放 / 粘贴折叠 / 草稿恢复），发送时恰一份。」
- **影响面**：纯实现侧语义（webview 层 chip 生成条件），FR 基线（requirements.md）无该机制条目，不涉 FR 载体变更；TASK-054 批次 A（#93）已按本口径落地（selectFileMenuItem / file_ref 无 source 分支双点单载体化），粘贴折叠/展开双向路径零改动。
- 通知：研发/测试双方经 TASK-054 任务单与独立核验通道知悉；留痕于 TASK-002 分诊台账批次 A 行。
