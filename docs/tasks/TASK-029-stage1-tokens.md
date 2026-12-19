# TASK-029 ｜ #53 阶段一:设计 token 收敛层 + hljs 明暗双主题

> 来源:Issue #53 阶段一(人类裁决「四阶段全部解决完成开发」首阶段)
> 执行:worker f586d968(主体) + 总调度接手收尾(worker 被 edit 失配暂停,工件已落)

## 交付记录

- **--sd-* token 层**:180 处 --sd- 引用;:root 基础映射+派生层(color-mix);--sd-shadow 收敛两处硬编码;--sd-diff-* 阶段二铺路在册
- **hljs 明暗双主题桥**:github.css import 已删(定位=markdown.ts 旧追溯行号漂移,worker 自纠);.hljs-* 桥 + body.vscode-light/dark/high-contrast 三态调色板(4 处类切换规则)
- **裸色值卫生**:组件规则零裸色(grep 仅注释残留 1 处=设计说明);69 处散写收敛
- **单测 15**(design-tokens.test.ts):token 定义/组件引用/裸色 grep/三态类存在
- **验收五条自检**:①三主题切换零重载(body 类宿主自动,CSS 零 JS)②对比度修正(深色不再亮码叠深底)③grep 裸色值仅 token 与 fallback ④静态断言 15 绿 ⑤DOM 零变化(纯样式,git diff main.ts 仅 -1 import 行)
- 门禁:typecheck 0 / unit 261 / 裸跑 309(+15) / audit 0

## 断点

- worker f586d968 edit 反复失配被控制层暂停(根因=旧文本猜测,与 #D-11 行号漂移同族);总调度接手验收(工件完整,单测 transient 红复跑绿)
