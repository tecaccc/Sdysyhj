# TASK-048 ｜ 模型选择与用量展示照搬四连建号（#78/#79/#80/#81）

> 来源：人类指令（2026-12-21 会话）——「模型选择和用量查询也完全照搬 pendant 的吧，主要是 UI 显示这部分」
> 执行：总调度（本会话）
> 粒度依据：github-operations.md §4.3 第 6 条（第四批拆分实践：#59~61 / #68~71 / #73+74+76+77）

## 1. 核心发现（建号前数据面亲证——照搬可行性判定）

**Pendant 模型/用量富信息卡的全部数据已经流经 pi RPC，我们在两个翻译点丢弃了它**：

| 翻译点 | pi 供给面（亲证） | 我方丢弃面 |
|---|---|---|
| `chatPanel` listModels 翻译 | Model：`contextWindow`/`cost.input/output`/`input` 模态（含 image）/`reasoning`（pi-ai/types.d.ts） | ModelSummary 只透传 `{id,provider,name,reasoning}` |
| `piBridge.captureUsage`（:720） | Usage：`input/output/cacheRead/cacheWrite/cost` 四维+费用 | 只取 `totalTokens` |

→ 照搬成本低（协议可选字段扩容 + 翻译层透传 + UI 渲染三段式），风险小（缺省静默不渲染守卫）。

## 2. 四张 Issue（REST 直写，均 201，type:feature + agent:todo）

| # | 主题 | 依赖 |
|---|---|---|
| #78 | 模型富信息行：上下文窗口/IO 单价/图片标记 chip + 勾选标记 + vision 搜索域（ModelSummary 扩容） | 无 |
| #79 | 用量信息卡：计量表可展开明细（输入/输出/缓存读写/命中率/费用/上轮速度；captureUsage 全量 + usage_info 扩容） | 无（格式化器与 #78 共享工具函数） |
| #80 | 模型钮运行态补全：B-⑨ CSS 孤儿规则激活（`.running` 挂类）+ 菜单行可看不可选守卫 | 无 |
| #81 | 用量行富文本重排：模型钮 thinking 次文本 + 45k/200k 微文本 + hover 三行 title | 与 #80 同触 #input-bottom——③→④ 序或同批单人（P-11 声明在案） |

## 3. 范围纪律（共用边界，各 Issue 正文已声明）

- 订阅用量限额（5h/weekly/quota）/OpenRouter 余额**不做**——Pendant 依赖宿主 provider 专项 API，pi RPC 无通用数据面（数据不可得不杜撰）；
- thinking 独立下拉/预设条（model+thinking 组合）**本批不做**——独立立项（预设依赖 thinking 下拉先落地）；
- B-⑨ 已交付面（搜索/置顶/set_model 三入口）回归零改动。

## 4. 台账同步

TASK-002 分诊台账追加 #78~#81 四行。

## 5. 凭证与通道纪律

REST 直写走 §2.4 回退通道（token 内存读取不回显不落盘）。
