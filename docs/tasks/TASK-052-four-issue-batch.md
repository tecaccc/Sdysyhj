# TASK-052 ｜ 四题报障拆分建号（#83/#84/#85/#86）

> 来源：人类四题指令（2026-12-21 会话）——①头部模型选择残留 + 双钮水平对齐；②模型菜单背景透明；③插话模式 UI 不一致；④会话列表改头部下拉
> 执行：总调度（本会话）
> 粒度依据：github-operations.md §4.3 第 6 条（第五批拆分实践）

## 1. 四题诊断记录（建号前亲证全锚）

| 题 | 根因（file:line 在案） | Issue |
|---|---|---|
| ①a 状态行模型选择残留 | main.ts:1266-1267 click→switch_model/dblclick→switch_thinking → hostActions:108-140 VS Code 原生 QuickPick——MVP 遗留双范式（底部行内菜单已富化） | #83 |
| ①b 双钮水平对齐 | .header-row min-height:24px < .header-actions button 28px（#73 规格落地后行盒未重校） | #83（同题合并：同区域同交付批） |
| ② 弹层透明 | --sd-surface fallback=transparent（:52）+ 四弹层背景三变体/投影有无两代口径 | #84 |
| ③ 插话 UI 不一致 | #send-mode 裸 select + 药丸皮肤无 appearance:none——面板内唯一未入弹层族控件 | #85 |
| ④ 会话列表形态否决 | 阶段四 Pendant 式 220px 侧栏在窄宿主（300px 级）占比过高——人类实际使用否决形态（形态学决策变更非实现缺陷） | #86 |

## 2. 四张 Issue（REST 直写，均 201，type:feature + agent:todo）

| # | 主题 | 依赖 |
|---|---|---|
| #83 | 状态行退役 + 双钮对齐（28px 行盒校准） | 无 |
| #84 | --sd-popover-bg 弹层家族实色化 + 投影统一 | 无（#85/#86 弹层消费此 token——建议先行） |
| #85 | 插话自绘下拉入族（combobox + 弹层家族规格） | 弱依赖 #84（popover-bg token，可同批） |
| #86 | 会话头部下拉 + 侧栏退役 + 徽标点补偿 | 弱依赖 #84（同上） |

## 3. 通道纪律

REST 直写走 §2.4（token 读仓库根 .env，新口径；不入命令行/日志）；台账 + 本任务单为入库留痕。

## 4. 台账同步

TASK-002 分诊台账追加 #83~#86 四行。
