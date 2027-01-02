# Changelog

## 0.1.78 — 滚动条双轨化+滚动活动显形(#224 批 P21·队列收官)

- **环境实证驱动双轨**:用户桌面 webview webkit 伪元素路线不渲染(产物 CSS 在位亲证+实机原生框箭头)——参照实现(Pendant 实测)双轨机制有效:标准属性基座全局 `scrollbar-width: thin` + `scrollbar-color`(--sd-scrollbar-thumb 浅/深/HC 三层静态 rgba 调色板——避 Firefox 64-112 color-mix 失效);webkit 药丸规则保持(兼容环境 6px 形态);@supports 兜底分支退役(互斥重释环境路由)
- **滚动活动显形**(用户 Demo 确认收口径):默认全 12 面透明对(静止含悬停未滚动不可见——悬停口径废止演进留痕);sb-show 类双轨同改(标准 scrollbar-color 实时重算+webkit thumb 三档色);document 级 scroll capture 单监听统一接管 12 滚动面(单源类切换+共享 ~400ms idle 定时器)
- **用户环境效果**:框与上下箭头即刻消除(标准基座);滚动中显形/停止 ~0.4s 隐藏;三档色(webkit 轨);thin 形态为标准轨环境差异接受面
- +14 例(红先 13/14——thin jsdom @supports 预绿探针诚实留痕);变异四向红(3 向复现+idle 摘除自创向);门禁 132 文件 1840 例/50+1/tsc 0/audit 0;真机像素验收 MANUAL 移交(用户环境回路)
- 追溯:任务单 TASK-114;核验 report-batchP21-t114 **PASS 无保留**(r60——双轨/触发 file:line 亲证+红先时光复现 13红/1绿+变异四向);工程札记 002(口径与机制固化);P-08:上游监视/audit 0

## 0.1.77 — 思考块折入邻接判据·思考窗口保留(#223 批 P20)

- **[BUG] 思考窗口消失修复**(#223,用户澄清口径):思考后紧邻工具调用 → 折入组卡(计数保持);思考后是正文 → **独立渲染于正文上方**(窗口保留,#181/#194 自动收回口径)——不再随组卡聚合消失
- **折入判据块级邻接化**（#191 消息级判据收窄）：单源助手 toolTurnThinkingMembers 逆序单遍——thinking 紧邻 toolcall member 直连折入;连串思考一体(串尾邻接整串折入/后随 text 整串独立);两入口(终稿面/早收面)共源消费零双轨;非邻接思考 = 段中立 flat 独立于正文上方且不终结在途段(组卡聚合保持)
- 定夺留痕:邻接作用域同消息内(#185 快照冻结红线);纯思考轮独立;段中立 flat 复用 preamble 字段(弃第三 disposition kind——侵入更窄)
- +9 例(红先 3 红/6 绿);变异五向红(3/1/1+自创双轨检测 2×2);门禁 131 文件 1826 例/50+1/tsc 0/audit 0;折入面(思考×N/上置)与 #221 前言判据零变化
- 追溯:任务单 TASK-113;核验 report-batchP20-t113 **PASS 无保留**(r59——六形态矩阵亲跑+不变量四面+红先时光复现逐字命中);P-08:上游监视/audit 0

## 0.1.76 — 中转路由前缀品牌词遮蔽修复·末段扫描(#222 批 P19)

- **[BUG] 品牌图标遮蔽修复**(#222,用户真实环境实证):中转通道下③级品牌词扫描作用整个 ref/id 串——路由前缀（如 remote-magpie/ai-token/）参与品牌判定,P15 词表派生后 magpie(6字)在最长匹配下压制 glm(3字)→显示中转品牌图标而非模型真品牌（P15[v0.1.72]引入回归,#139 全串扫描设计缺陷被词表扩容放大）
- **修法（末段扫描）**:modelWordHit 扫描对象改 id 末段（split(/[/:]/) 取末非空段,同 refSeparatorIndex 分隔符族;全段空回退整串;分段先于规范化——分隔符是规范化删除字符事后不可再分）——路由前缀退出品牌判定;+12/−2 最小手术
- 兼容矩阵 11/11:中转真实形态（glm→zai/kimi→kimi）修复+全标准形态（直连/单段/网关三段/双段）逐一同果;末段无词→④级 provider 语义保持
- +12 例（红先 4 红/8 绿→复绿）;变异三向 12 红点+自创非空过滤向;既有 provider-icon 族 45/45 零改锚零回退;门禁 130 文件 1817 例/50+1/tsc 0/audit 0
- 追溯:任务单 TASK-112;核验 report-batchP19-t112 **PASS 无保留**(r58——27 锚双态对表+基线时光复现 4 红逐字+变异四向;7 项观察零阻断——尾分隔形态测试锄后续批次补);P-08:上游监视/audit 0

## 0.1.75 — 工具轮消息内叙述分段判据细化·组卡聚合修复(#221 批 P18)

- **[BUG] 组卡聚合失效修复**(#221,真实 pi 全链复现+确定性机制验证双锚):模型在工具轮消息内携带叙述文本块([thinking,text,toolcall]——边叙述边调工具)时,#185 B 口径「平铺即断段」把每个 toolcall 隔成单例段 → 恒 <2 永不成卡;分段判据代码自 v0.1.54 零变更,触发面为模型消息构成(间歇性来源)
- **修法(B 口径细化非推翻)**:disposition flat 增 preamble 标志(消息首个 toolcall 前置 text)——前言不断段(平铺可见性保持),跨消息聚合恢复;单源 toolTurnTextPreambles 两入口共源消费;step③ 重排零触碰(位保序/节点同一性)
- **既有语义红线全锚定**:text-only 消息断段(②口径)/后置 text 断段/1 工具段阈值/error·aborted/#89 展平豁免
- +13 例(红先:前言 5 红/锚 8 绿)+集成 2 例(红先 1/绿 1;真实 pi 场景 SDYSYHJ_REAL_PI_E2E=1 自选门控);变异三向红 5/3/2+单源破坏自创向红×4;门禁 129 文件 1805 例/50+1/tsc 0/audit 0
- 追溯:任务单 TASK-111;核验 report-batchP18-t111 **PASS 无保留**(r57——红先时光复现逐字命中+真实 pi E2E 两跑 3/3 全绿[真实双工具轮全链组卡实测]+单源承载性变异实证;诊断复现件退役收编三证);P-08:上游监视/audit 0

## 0.1.74 — 模型名称优先展示(#216 批 P17·队列全清)

- **协议扩容**(#216,字段级增量):model_info 增 name?/provider? 可选字段(union 成员零变化——protocol-members 门禁 34/30/63 保持绿);piBridge 双腿供给链(get_state 权威腿+models_list 查表腿[命中刷新+补发——冷启重放不携名缺口覆盖];未命中字段缺省不虚构)
- **三面统一回退链**:底部钮/菜单行/状态栏 = 名称首段(· 分段)→id 末段→id 全串;modelIdFromRef 首分隔位切片退役(多段网关 id 整串直显根因消除);title/aria/data-model-ref 完整 ref 语义零触碰(#95/#179);#133 分片裁剪泛化至展示文本尾段
- 格式化双端各自单源(webview modelDisplayText+extension 同构,9 例矩阵对齐单测双保险);菜单纯展示面手术(搜索/键盘/勾选/pin 零回退)
- +24 例(红先 14 红/10 绿时光复现逐字命中);变异五向红(含自创两向);门禁 128 文件 1792 例/48/tsc 0/audit 0;main.ts 净 +6(余 63)
- 追溯:任务单 TASK-110;核验 report-batchP17-t110 **PASS 无保留**(r56——python 双面独立重数+双端 12 例 node 求值+变异五向交叉核证;6 项观察零阻断);P-08:上游监视/audit 0
- **本轮队列全清**:#212/#214~#220 八张五批连发全清(v0.1.70~74)

## 0.1.73 — 思考计数两连·10Hz 同拍+大数缩写(#217/#218 批 P16)

- **计数刷新阶跳修复**(#217):onFlowTick 计时+计数双写(与计时同拍 100ms 流动——10Hz 每步 ≤20 字逐字爬升);500ms 节流整体退役(常量+句柄+清场+import 摘除,剥注释源面零命中);charSmooth 斜率零漂移;零新增定时器(setInterval 恰 1 处);定格/收养/历史重放四路径零触碰
- **大数单位缩写**(#218):formatThinkingCharCount——≥10000 k 一位小数去尾 0(10k/10.1k)+≥1000000 M(1M/1.5M,与 compactTokenCount 口径同形对齐)+<10000 原值;与 compactTokenCount 分轨零复用(阈值分域+render 域不引 ../main 链);n 携带单位整体插值 i18n 双语;定格/流式同格式单源
- +12 例(红先 10 红/2 绿,基线时光复现逐字一致);变异五向红(含自创 M 分支摘除红×2;frozenMs 判据零红防御冗余诚实定性);门禁 127 文件 1768 例/48/tsc 0/audit 0
- 追溯:任务单 TASK-109;核验 report-batchP16-t109 **PASS 无保留**(r55——边界值第二证据链 node 求值+剥注释 python 独立核证+基线 flake 铁证;7 项观察零阻断);P-08:上游监视/audit 0

## 0.1.72 — 品牌图标两连·全量收录+映射完整性(#214/#215 批 P15)

- **品牌图标注册表全量收录**(#214):生成脚本发现式升级(mono base 360 逐枚契约校验——351 全收,9 跳过清单留痕);键空间 372 键/349 glyph(39 provider 精确+333 slug 自键);渲染层 fill-rule=evenodd+生成期断言双面契约(显式 nonzero fail fast);幂等双跑 sha256 恒定;产物 620KB(35.3KB 起)——media/main.js 1.53→2.11MB 如实披露(零 CDN 零运行时拉取口径保持)
- **映射完整性**(#215):MODEL_BRAND_WORDS 354 词(8 特判+346 slug 派生)+PROVIDER_ALIASES 同源分轨 353 词;生成期完整性断言两表键集⊇slug 全集缺即 fail fast(删词变异实证——产物不被覆盖);多词命中最长匹配优先(ai21>ai2 族);实测中转场景(custom-relay+deepseek/kimi 模型名)③级命中品牌 glyph 不落兜底字母
- +18 例(新簿)+改锚 2 处(baseten/opencode 正向重锚;grok 精确自键);变异三向五段红+自创最长匹配变异红×3(sha 核证);门禁 126 文件 1756 例/48/tsc 0/audit 0
- 追溯:任务单 TASK-108;核验 report-batchP15-t108 **PASS 无保留**(r54——三态幂等同 sha+fail-fast 双证[产物不覆盖]+基线时光机 16 红;7 项观察零阻断——含 620KB 体积披露超「~500KB 量级」同量级登记与 nonzero 形态差方法论勘误[10→2 实测]);P-08:上游监视/audit 0

## 0.1.71 — 池架构行为两连·新建会话不中断+LRU 运行态豁免(#219/#220 批 P14)

- **新建会话不中断**(#219,池路径化):BridgePool.newSession() 池级 API(null=#46 吞并信号)——起新实例入池+指针换向,旧活动实例转非活动后台 run 继续至自然结束(不再复用活动桥 newSession+safeAbort 路径);面板池分支承接五消息族快照+合成 session_reset+#201 快照帧(旧会话进行态可见);主键=新会话号(__new-{ts} 池时钟);rekeyActive 平移面退役;piBridge 最小面 applyNewSessionDefaults(#138 模型语义等价承接);单实例形态零变化(safeAbort 原路径守护锚定)
- **LRU 运行态豁免**(#220):驱逐候选过滤排除 starting/streaming(dispose 停链 abort 保持);全部候选在跑软界突破放行+logger.warn,run 结束后收敛;LRU 令牌随运行事件刷新(含非活动后台 run;idle 终帧零刷新);#200 验收③反面口径修订三面同步(「防后台消耗」→「运行态豁免+软界」——架构 A「后台继续跑」核心意图对齐);前置警示延后移交
- +13 例−退役 1(红先=两 Issue 复现口径,基线时光机 13 红双中断形态复现);变异三向红+自创 #46 吞并向红;门禁 125 文件 1738 例/48/tsc 0/audit 0;webview/extension 零触碰
- 追溯:任务单 TASK-107;核验 report-batchP14-t107 **PASS 无保留**(r53——池路径/豁免逐项 file:line+rekeyActive 退役核+单实例守护锚逐条;6 项观察零阻断);P-08:上游监视/audit 0

## 0.1.70 — 微批快验·消息正文/输入区两侧对齐(#212)

- **[BUG] 两侧对齐双因修正**(#212):①居中基准统一——补偿 token --sd-sb-center-comp(3=药丸半宽算术互锚)+left:calc(50%−var) 平移双态（ICB 零 position 链前提保持）;②正文块内距补齐(0 14px 用户气泡同口径)——832/832 两侧同宽六字面独立复算全中
- +13 例(红先,基线时光复现 13 例全阻断);变异四向红(研发三针逐字复现+自创药丸宽漂移红×2);门禁 125 文件 1726 例/48/tsc 0/audit 0;改锚三簿=形态锚升级非放宽(bare 50% 回退锄四面在位)
- 追溯:任务单 TASK-106;核验 report-micro212-t106 **PASS 有保留**(r52——保留项①台账建号行误删[当批恢复,前置 docs commit];②任务单 split-guard 数字笔误登记)
- P-08:pi 1.8.0→1.12.0 既有登记跳变维持上游监视;audit 0

## 0.1.69 — 微批快验·输入区实测反馈四连修正

- **工具条底部间距**:composer-toolbar 底 padding 0→sm(按钮与卡底线视觉重叠——呼吸距预留)
- **正文宽度收窄**:#204 悬浮卡 876 与 chat-max 对齐(与悬浮卡宽 900-24 同值;三列同源)
- **卡底纯白**:#205 --sd-card-surface user-tint 派生→input-surface 主链直取(与 #187 同源链)
- **焦点黑细线**:#187 --sd-focus-ring 0 0 0 3px fg 18% 柔环→0 0 0 1px fg 70% 细线
- **进度行遮蔽修正**:运行态让位 padding 叠加进度行实高(syncComposerClearance 联动——滚底时正文完整位于「回复中」上方)
- 测试重锚:chat-max 876/焦点 1px 70%/card-surface 主链/sm 51;门禁全绿 1713/48/tsc 0
- 追溯:微批快验通道(实测反馈→修正直发,免建号);流程教训:实测反馈类修正应即时建号避免「全部关闭但工作未完」观感——后续微批默认建号留痕

## 0.1.68 — 会话列表入口迁移+弹层同宽(#208 批 P13·队列全清)

- **入口迁移**(#208,翻案 #86/#108 载体):会话名称+▾+徽标点成为触发器(role=button/aria 三件套+Enter/空格等价+stopPropagation 防双处理);☰ 钮退役锄(源/DOM/样式零残留);头部=触发器+✚+⚙
- **弹层几何**:与输入卡同 ICB 同一公式同列居中(left 直接解析,transform 让位动效)+y=JS 测头部下缘+4px;Pendant 面板规格逐值(radius 12/min(360px,100vh-64px)/影 0 18px 48px 26%/contain/z40)
- **弹层内容**:搜索行过滤+modifiedAt 时间分组+标题 580/工作区次行/步骤预览行(15px 缩进)+trail 悬停动作+运行态 9px steps(36) spinner
- **嫁接层全保留**:#97 键盘(Esc 还焦/索引时序恒定序)/#86 徽标迁触发器行/行内✎→rename_session/#202 即时交换/#165/#159/#183 a11y 三容器
- **数据面增量唯一**:sessions_list 增 stepPreview 字段(JSONL 尾读 64KB+80 字符截断+降级省略)——协议成员计数不变(门禁 12/12 保持绿);四坑册防复发清单兑现
- +26 例(红先,基线时光复现 26/26 全红);变异四向红 5/1/4/1;门禁 124 文件 1713 例/48/tsc 0/audit 0;宿主最小面(chatPanel 载荷+messages 字段);诚实降级三项留痕(⋯ 防占位/工作区 basename 档/行密度微差)
- 追溯:任务单 TASK-105;核验 report-batchP13-t105 **PASS**(r51:四层逐项亲证+降级路径三态+变异四向+时光复现;7 项观察零阻断——真机像素 MANUAL 移交);P-08:上游监视/audit 0
- **队列全清里程碑**:#204~#210 七张(悬浮卡化/卡视觉/发送盘/滚动条/会话列表/字排系统/卡身呼吸)四批连发全清(v0.1.65~68)

## 0.1.67 — 全站滚动条药丸统一+转录悬停显形(#207 批 P12)

- **全站药丸**(#207 修订版):scrollbars.css 新跨切模块(102 行)——全局 6px 药丸(透明轨道+inset 描边[border 1px transparent+background-clip:padding-box]+全圆角+thumb 三档色 fg color-mix 26/44/58+button 部件显式归零——原生按钮组淘汰);12 滚动面全覆盖(转录/输入/弹层三族/思考/工具卡三域/代码块/shell/errors);Firefox 兜底 @supports not selector 走 thin(发现①互斥:标准属性仅驻该分支)
- **转录悬停显形**:#app-shell 默认 thumb 透明+.sb-show 类切换显形(JS mouseenter/leave——纯 CSS :hover 对 webkit 伪元素双向失效,类切换唯一可行机制;发现②③防回潮锚);接线归 composerLayout(main.ts 主面净增 0)
- scrollbar-gutter:stable 两处语义保持;esbuild STYLE_MODULES 尾位增项+拼接守恒逐字节(split-guard 四 pin 重锚:模块族 12/STYLES 4448)
- P11 残差收口:半沟槽 ~7.5→~3px(剩余=gutter 语义固有差,接受登记+真机 MANUAL 复核);进度行目标胶囊时效修(refreshHeader→updateComposerRunVisuals)
- +13 例(红先 11 红);变异三向红 1/2/4(咬出注释面假绿改锄——剥注释断言规则本体)+自创兑底向红;999px census 5→6;门禁 123 文件 1687 例/48×2/tsc 0/audit 0
- 追溯:任务单 TASK-104;核验 report-batchP12-t104 **PASS 无保留**(r50:12 面逐面亲列+发现①全仓扫描+守恒 sha256 同一+红先时光复现恰 11 红;6 项观察零阻断——真机像素 MANUAL 移交);P-08:上游监视/audit 0

## 0.1.66 — 作曲域三连·悬浮卡化(#204/#205/#206 批 P11)

- **输入区悬浮卡化**(#204,翻案 #115/Pendant 同构):#input-area sticky 全宽 footer → absolute 底锚水平居中,宽 min(100%,--sd-chat-max 900px)-24px(三列同源单源化);ResizeObserver 单源动态让位(卡高→转录 padding-bottom+进度行 bottom 联动,~0.26s 过渡);不透明地面+壳关子开;跳底钮浮卡上方滚离底显形;进度行(spinner+动词+模型胶囊);入场动画(token 化+reduce 包裹);#115/#103 等价性断言在案(恒可见/两列恒宽/滚动条全高)
- **输入卡视觉语系**(#205):无边框气泡同族派生底(color-mix --sd-card-surface)+--sd-radius-card 14px+柔影+focus 柔焦环;工具条入卡(textarea 下,#input-bottom 独立行退役);控件胶囊全圆 999px/24px/nowrap+模型名 ellipsis;队列/草稿顶帽连体(同表面+负 margin 焊接+min(150px,25vh) 内滚);拖拽命中条 8→6px 逻辑零触碰
- **发送钮盘形态**(#206,翻案 #186/#77 双态保持):24px 反转盘+幽灵态+阶梯;运行态原位红盘(位置零移动——.running 规则域零布局位声明)+title/aria 双态联动;白点呼吸灯(图标 opacity 1↔.4/1.6s/红盘静止);btn-stop-pulse+--stop-gutter 退役锄
- composerLayout.ts 新模块 206 行(工具条手术/让位观测/跳底/进度/入场/搁置/#127/#165 槽位)——main.ts 2927 净减 59;+43 例(红先 33 红时光复现);变异四向红 3/1/1/1;23 既有文件 61 断言随翻案重锚;门禁 122 文件 1674 例/48×2/tsc 0/audit 0
- 追溯:任务单 TASK-103;核验 report-batchP11-t103 **PASS 无保留**(r49:ICB 锚定论证独立复核[祖先链零 position 程序化扫描]+守恒 sha256 双侧同一+重锚面语义抽样核;10 项观察零阻断——残差两项[scrollbar 半沟槽 ~7.5px/进度行目标胶囊弱时效]随 #207 泳道收口);P-08:上游跳变维持监视/audit 0

## 0.1.65 — 正文字排系统+工具卡卡身呼吸(#209/#210 批 P10)

- **markdown 字排系统**(#209,12 项 delta):正文 14px 独立档(--sd-font-body-xl,基号×1.08 圆整)+行高 1.55(token 值调整——[data-lines] 占位与富渲染两 var 消费面自动联动)+字距 .003em+antialiased(#87 第四件)+em 间距系统(p .7/ul·ol .8+2em/li .45/嵌套 .3/标题 1.5 0 .7)+h1~h6 阶梯(600/1.3)+行内码裸态(#192 断行防护保持)+pre 10px 圆角/78% 边框/12 14 内距+链接 1px/2px/50% 下划线+blockquote 3px 左线+表格 compact 行底线(#152 对齐核保持);mono 归一保持 #87① 拦截(决策点留痕);#87 字基基座(x-height 0.5/synthesis none)零触碰
- **工具卡卡身呼吸**(#210):卡头 5→9(组卡头同构同步)/卡体 8→12/args·output 6→8(横向值全不动);行盒 36.6≥33;形态否决入册(Pendant 卡形态不采纳,现有 toolcard 为唯一形态——防回潮锚)
- +25 例(红先 20 红);变异三向红 1/2/2+核验自创两向红(#192 摘除红×4/em→px 红×1);门禁 119 文件 1631 例/48 例/tsc 0/audit 0;messages.css 795≤800 红线内;纯 CSS 值域(main.ts/src 零触碰)
- 追溯:任务单 TASK-102;核验 report-batchP10-t102 **PASS 无保留**(r48:12 项逐项 file:line+#87/#192/#152 三保护面独立锄证+拼接守恒逐字节+红先基线时光复现恰 20 红);P-08:pi 1.8.0→1.12.0 既有登记跳变维持上游监视/minimatch override=latest 零落后/audit 0

## 0.1.64 — 架构 A 阶段三·webview 多会话视图(#202 批 P9·三连收官)

- **热切换零等待**(#202):sessionView.ts 新域模块——会话行点击同步任务内分区换显(池热判据=activity 帧成员∧分区缓存命中;零等待零 RPC);冷会话走既有占位载入通道零介入;session_reset 权威三态承接(缓存命中即时/乐观确认/冷建清场)
- **侧栏运行态聚合**:sessionsMenu 消费 session_activity 快照——后台运行点闪烁(复用既有类族零新 CSS)+运行计数 badge+「运行中」置顶组+完成收敛
- **消息分区缓存**:SessionPartition(DOM 根+双视图册)切离摘挂不销毁驻留内存;LRU 上限 3 与池同步;驱逐退出=activity 帧成员消失;切回零重载判据=id 序列逐位相等∧无在途流式视图
- **运行中切换冻结**:旧会话在途帧丢弃=冻结末帧+后台续跑指示;未知会话帧照旧渲染保启动序;乐观窗 error 兑底回退
- **main.ts 净 −13(2999→2986)**——sessionView.ts 309 行新功能域拆出(守恒三 pin 重锚归因);+8 例(红先 5 红);变异三向红 3/5/1+核验自创红×1;门禁 118 文件 1606 例/48 例/tsc 0/audit 0
- 追溯:任务单 TASK-098;核验 report-batchP9-t098 **PASS 无保留**(r47:四验收独立成立+split-guard 算式 5902 亲算吻合+红先基线时光复现逐例一致+三变异复现对位;零实现缺陷——三处断言强度缺口与四项后续承接面登记尾注供下轮螺旋回流);P-08:pi 1.8.0→1.12.0 既有登记跳变维持上游监视/minimatch override 11.0.31=latest 零落后/audit 0/pi-real-smoke 绿
- **架构 A 三连全清里程碑**:#200 桥池(v0.1.62)→#201 协议路由(v0.1.63)→#202 多会话视图(v0.1.64)——Pendant 同构全量多进程架构落地

## 0.1.63 — 架构 A 阶段二·协议路由层(#201 批 P8)

- **全量消息 sessionId 路由**(#201):HostToWebview/WebviewToHost 63 处成员扩可选路由字段(成员扩字段形态——config.locale 先例,弃 envelope 包层[全量收发面解包改造 vs 扩字段对旧消费方零破坏];session_reset 既有必填同字段同义零重复)
- **非活动会话事件聚合**:新协议成员 session_activity(全量替换快照——池内实例内存权威读零 RPC;帧指纹去重零变化零推送[带宽纪律];触发面=非活动事件流入+切换/新建指针迁移含 LRU 驱逐退出帧)
- **webview 动作路由**:五动作族(prompt/abort/set_model/refresh_session/request_compact)携目标 sessionId→池内实例(含非活动——可对后台会话发动作;未命中回退活动兑底);sessionRoute.ts 新模块最小接线(main.ts 净零 2999→2999,split-guard 守恒)
- **向下兼容三层**:协议字段可选/宿主缺省归活动(requireRoutedBridge 单源)/webview 未知会话零携带——单实例形态零变化
- +14 例(红先 4);变异三向红×4+核验自创去重失效红×1;门禁 117 文件 1598 例/48 例/tsc 0/audit 0;协议成员 python 亲数 Host 34/Webview 30
- 追溯:任务单 TASK-096;核验 report-batchP8-t096 **PASS 无保留**(r46:四验收独立成立+阶段边界[#202 零预埋+池域 diff=0]+三变异复现红输出逐字一致);P-08:pi 1.8.0→1.12.0 既有登记跳变维持上游监视/minimatch override 11.0.31=latest 零落后/audit 0/pi-real-smoke 1/1 绿

## 0.1.62 — 架构 A 阶段一·桥层多进程池(#200 批 P7)

- **每会话独立 Pi 进程池(Pendant 同构·阶段一)**(#200,人类指令「直接按照 A」):BridgePool 桥层多实例(Map<sessionId,PiBridge>+活动指针)——切换池内会话=指针换向零 RPC 零等待;池外冷启 --session 入池转正;LRU 上限(默认 3,新配置项 sdysyhj.maxSessionProcesses 1~16,重载窗口后生效);旧会话后台继续跑(切换不 abort,run 至自然结束,非活动事件静默);单实例崩溃隔离(crashStreak 实例域);watcher 逐实例化
- 阶段边界硬约束:#201(协议路由)/#202(webview 多会话视图)域零触碰——chatPanel 保持单源事件转发+门控二值形态,协议成员零新增,webview 全域零改动
- **[BUG] R-96 当批回补**(r45 核验 §D-6 实证回归):启动失败路径(pi 不可用/启动失败)状态栏空引用 TypeError 致 activate() reject——修复=未就绪态空守卫(基线优雅降级形态复原)+回归测试红先双跑(同签名同行号)+池 dispose 停链/冷启失败两盲区补测
- +21 例(池 14+面板 4+回补 3);门禁全绿 114 文件 1584 例/48 例/tsc 0/audit 0
- 追溯:任务单 TASK-095(§0~§5);核验 report-batchP7-t095 PASS(r45 fresh context:六验收标准断言强度亲证+研发三变异全复现+自创三变异+阶段边界+split-guard 承接);P-08:pi 1.8.0→1.12.0 既有登记跳变维持上游监视(R-04 域),minimatch override 11.0.31 同 registry latest 零落后,真实 pi 冒烟 1/1 绿(pi-real-smoke)
- 勘误(0.1.61 条目「残留文字债当批清偿」宣称失实):实际清偿落点=ae8cc75(第 63 轮回流 R-95 病句修复)——依版本规范 §6.5「勘误在后续版本条目中说明,不改写已发条目」口径登记

## 0.1.61 — 微批快验·@目录引用改路径直发(#203)

- **[BUG] @目录引用改路径直发**(#203,人类口径最小修——#196 过重组帧修正[EISDIR 实测]):发送时 @dir/ token 原样透传(expandDirectoryReferences 退役;prompt case 直发);webview chip 交互零变化;pi 侧 EISDIR 模型自转 bash 零宿主干预
- 退役面 85 行(纯函数+DIRECTORY 常量族 4+fs 注入)——四域 grep 零命中+build 产物 0 亲证
- 测试改锚 10→9(纯函数六例随实现退役[P-09 能力去向]+透传 7 例承接)
- 追溯:任务单 TASK-094(093 被批 P6 占用,P-21 防撞顺延);核验 report-micro203-t094 PASS(r44 微批 45 分钟;变异 MUT-V1/V2/V3 全红;webview 0 行改动亲证;残留文字债当批清偿)

## 0.1.60 — 耗时展示双连批 P6(#198/#199)

- **会话轮耗时秒表**(#198,人类反馈):runElapsed.ts 域体(span#run-elapsed 挂 usage-line 环后——b 载体定夺:与 tok/s 同族信息密度;#107 零回潮)+setRunState 起表/定格(starting 起表→running 流动→终态定格「本轮 Ns」;aborted/error 同定格;下轮清零)
- **组卡聚合耗时流动**(#199,人类反馈):buildToolGroupCard elapsed 接 createFlowElapsed 共享底座——read() 求和面 Σ(终态 frozenMs+在途 now-startAt) 每拍重算;#D-04 迟到 status 下一拍自然刷新;全终态定格退订;isConnected 自清理 #177 同构
- createFlowElapsed 共享底座(FlowTickSubscriber 家族第三/四消费面;formatElapsed 单源导出;零新增 setInterval——全域剥注释恰 1 处亲证)
- +22 例;变异六向 37 红
- 追溯:任务单 TASK-093;核验 report-batchP6-t198-199 PASS(r43;37 红全数复现+自创三向;视觉计数重锚算术自洽;计时显示族三面同构亲证)

## 0.1.59 — 人类反馈三连批 P5(#195/#196/#197)

- **[BUG] 文件图标黑白单色**(#195):彩色形态契约(生成器 fill 提取序+218 path 直存品牌色;Material 色板双主题兼容;#128 域零牵连)
- **@ 文件树文件夹选择**(#196):Enter=选中为引用(@dir/ chip+菜单关)+单击=展开折叠;发送时宿主目录展开(直属一层非递归+二进制排除 45 项+512KB 上限+空集原样;pi RPC 不扩展 @token 亲证)——三项总调度代答裁决留痕
- **[BUG] Send to Pi 品牌残留**(#197):title=「发送到 Sdysyhj」(id 零破坏;其余 10 命令审计清单留统一批)
- +19 例;门禁全绿 1542/48/tsc 0
- 追溯:任务单 TASK-092;核验 report-batchP5-t195-197 PASS(r42;生成器三连跑幂等 sha256 恒定;218/218 fill 亲数;chatPanel 3 hunks 行级核对;变异 11 轮全红含指定必含 2 向;pi RPC 亲证面独立复核)

## 0.1.58 — 人类报障双连批 P4(#193/#194)

- **[BUG] @ 文件菜单新文件不出现**(#193,人类报障):文件系统 watcher 增量通道(createFileSystemWatcher 三事件→300ms debounce 风暴合并→pushFileList 重推;排除集段级过滤;dispose 清场零残留;打开组既有通道零变化)
- **[BUG] 思考停止后计时不停+窗口不收回**(#194,人类报障):thinking_end 翻译单点+协议成员(HostToWebview 32→33,流式事件族)+endThinkingEarly 提前定格(freezeTiming 幂等;自动收回提前触发——工具执行空窗主受益;message_final 终稿兜底)
- +29 例;变异 9 向 18 红(研发)+自创 2 向(含 watcher dispose R-91 家族防线)
- 追溯:任务单 TASK-091;核验 report-batchP4-t193-194 PASS(r41;HostToWebview 33 python 亲数;对抗回归 371 例;src 三文件授权面完全一致;429 瞬断 resume 零降质)

## 0.1.57 — 聚合时机前移批 P3 收官单件(#191)·7 张队列全清

- **流式期工具组卡聚合时机前移**(#191,人类定夺 B+两轮追加指令):收拢点从轮 finalize 前移至 tool_execution_start(宿主既有事件,每工具恰一次;事件即事实,收拢后永不回退平铺);dispositions 冻结面前移(基础面判据「块类型+未手动展开」;status 后到组卡内就地刷新);thinking 折入分界(中间轮折入置工具卡上方——177 条数据亲证 151/151 轮位天然分界;终轮零新规则);终稿面五函数判据零漂移(#89/#185 回归面零变化)
- +17 例;变异 30 红(研发 4 向)+自创 2 向
- 追溯:任务单 TASK-090;核验 report-batchP3-t191 PASS(r40;聚合链全链亲读零改动;终稿面五函数逐函数 diff 零漂移;变异 6 向 34 红;src/ 0 行触碰;理论边界留痕)
- **里程碑:7 张队列三批连发全清(P1→P2→P3,v0.1.55/56/57)——监测窗第四窗接手首例全链兑现**

## 0.1.56 — @文件树+动画域批 P2 三连(#188/#189/#190)

- **工具卡高度动画**(#188,#181 机制泛化):animateDetailsHeight 家族(animateThinkingHeight 改薄包装+animateToolcardHeight);max-height 0↔scrollHeight 形态;单卡+组卡双消费面;userExpanded/分组豁免/#185 记忆/ARIA 全零变化
- **@ 文件选择弹层树形化**(#189,ABC 三点人类确认):工作区组建树(默认全折叠仅根层)+树过滤(匹配保留+祖先链自动展开+非匹配隐藏+清空回树)+键盘协议(→/← 展开折叠)+打开组扁平保持+Material 图标树行消费
- **Material 文件图标集打包**(#190,改道方案人类确认):gen-file-icons.mjs 生成器(fail-fast 校验)+fileIcons.ts 产物(164 键/102 glyph);material-icon-theme 5.41.0 devDep(授权链=#128 先例同构;仅构建期,运行时零依赖零 CDN)
- +25 例;重锚 7 文件;门禁全绿 1477/48/tsc 0
- 追溯:任务单 TASK-089;核验 report-batchP2-t188-190 PASS(r39;生成器沙箱复现 md5 逐字节一致+102 glyph 零不一致亲证;变异 11 轮全红全复原含自创 5;src 零触碰;三次上游瞬断 resume+P-23 人类指示跳过全程零降质)

## 0.1.55 — CSS 规范域批 P1 三连(#186/#187/#192)

- **交互控件形态统一规范**(#186,三条规范人类确认口径零偏离):胶囊 999px 全量退役→--sd-radius-sm(14 面)+零圆角补齐(9 面)+盘层八规则退役(idle 透明底/running error 红呼吸保留)+次级钮 ghost 化八面+文字 chips 细描边六面
- **输入面状态规范**(#187,人类确认):中性纸面底 --sd-input-surface(token 派生零字面色值——vscode-input-background 三层链;暗色主题不炸白)+灰阶描边+柔焦环 --sd-focus-ring
- **[BUG] 内联 code 撑壳**(#192,人类报障 DevTools 取证):overflow-wrap: anywhere+max-width 100%+#app-shell overflow-x hidden 兜底(#103 横轴防护缺口补齐)+同类面七组审计清单
- token 退役 7(--sd-disc-*/--sd-chip-bg/--sd-chip-border/--sd-btn-secondary 族)/新增 2/豁免 2(退役注记节+复活须新 Issue)
- +30 例;重锚 10 文件(断言语义重锚非放宽;visual-spacing 值域哨兵正则收严)
- 追溯:任务单 TASK-088;核验 report-batchP1-t186-192 PASS(r38;变异 9 轮全红全还原含 M6 字面色值注入;concat 守恒 144542 字节逐字节等价;media/main.css 语义级全等价定性;src 零触碰亲证——两次 403/429 瞬断 resume 续跑收口)

## 0.1.54 — 计量+组卡域批 O3 双连·8 张队列全清(#178/#185)

- **计量表秒表化**(#178,人类 12-25 指令):运行期按实测速率连续走秒(速率外推单源纯函数+追赶外推共乘单帧环+静止零开销/隐藏冻结)+权威校正(外推基点重定不回跳;超 Shoot 回落 snap)+防虚增三纪律(null 不外推/30s 停摆/封顶包络)+语义纪律(视觉三属性外推;valuetext/title/信息卡恒权威)
- **工具组卡跨消息聚合**(#185,text 打断语义人类定夺):run 内虚拟块序分段(text 打断平铺/thinking 折入跨消息延续/阈值≥2 成卡)+组卡构造模块单源(chips/思考×N 跨消息计数/耗时求和/展开态跨重建记忆)+消息语义边界零改动
- r37-O2 微批快验:重 finalize 窄路径幂等守卫(同视图重复入册去重——chips 计数虚增防线;变异红证在案)
- 追溯:任务单 TASK-087;核验 report-batchO3-t178-185 PASS(r37;变异 10/10 含 M2 双机制互补形态亲证;基线漂移三角测量独立复核;O2 一行守卫微批当批修复)
- **里程碑:人类提醒 8 张队列三批连发全清(O1→O2→O3)——v0.1.52/53/54 三连发版**

## 0.1.53 — 模型菜单+弹层域批 O2 三连(#179/#183/#182)

- **模型菜单行聚焦模型名**(#179,人类确认四点):行/置顶/分组三形态主名纯 model.id+desc 次行退役(reasoning 迁④ chip)+底部钮 id 段派生(title/aria 保 ref 全串)+data-model-ref 匹配键零改动(纯展示面手术)
- **U-12 P3 族四连**(#183):模型菜单 4 处硬编码 zh 收编 d()+html lang 按 locale 注入(首帧+热切同步)+三容器 presentation/listbox ARIA 契约修+Shift+P 纯键盘 pin
- **[BUG] 弹层重开 AT 不可见**(#182,U-12 P2 批 M4 回归):出场终态单点摘除 aria-hidden+motionEnter 重开守卫(四弹层+contextMenu 覆盖)
- +8 i18n 键(zh/en 同序);matchMedia mock 测试基建新建;+23 例;重锚 9 文件判据不减反严
- 追溯:任务单 TASK-086;核验 report-batchO2-t179-183 PASS(r36;变异 9/9 全红;data-model-ref 键族逐字节零改动亲证;src 扩容面 python 亲证严格限定 lang 行;i18n 既有 78 键零漂移)

## 0.1.52 — 消息滚动域批 O1 三连(#180/#181/#184)

- **[BUG] 发送消息即时回底**(#180,FR-CHAT-09 ④ 缺口·人类报障):直发锚底(发送瞬间滚底+跟随置位)+一次性回声滚动标记(消费即清;队列回声不滚)+排队/插话零打扰;requirements v0.12→v0.13(FR-CHAT-09 ④ 例外条款+澄清 #24)
- **思考块窗口体验三连**(#181,设计两点人类确认):块内 mini-follow(40px 判据同构+程序滚动自标记+外层正交)+完成自动收回(无条件;历史块不收回;重展开置顶)+展开/收回高度动画(200ms 双 token+三层门控+#158 协议消费);#129 组卡同口径
- **[BUG] 收束线轮位化**(#184):每工具一条「会话结束」修向——UiMessage 可选 toolTurn(翻译单点)+is-settling 判据(终轮照挂/toolUse 轮不挂/历史重放零影响)
- 追溯:任务单 TASK-085;核验 report-batchO1-t180-184 PASS(r35 干净检出;变异 6 向含自创 3——消费判据/恢复判据/撤销空转覆盖缺口实锤;requirements ①②③ 款逐字零触碰 python 亲证;styles.css 生成物≡11 模块拼接逐字节等价)

## 0.1.51 — R-68/R-65 双文件守恒拆分·批 N(TASK-084)

- **styles.css 域模块族化**：3738 行 → webview/styles/ 11 件域模块(token 基础/消息面板/输入框面/语法主题/工具卡/菜单弹层/shell 直通/设置屏/打磨/输入面);esbuild 构建期 concat,生成物逐字节守恒(git 零 diff;~40 直读单测零重锚)
- **main.ts 域抽取**：用量计量域 → webview/main/usageMeter.ts(六段纯搬运+11 钩接线);main.ts 2976→2601(R-65 余量 24→399)
- 守恒三重亲证：模块拼接 cmp 逐字节等价+git 零 diff+media/main.css 前后 cmp 零差异
- R-68 处置收官：styles.css 越线 3000 +21.6% → 模块族最大 638;R-65 预防性处置：余量坍缩解除
- 零行为变化硬约束：纯结构拆分(零选择器/逻辑/命名改动);+4 例(R-68 断言族)
- 追溯:任务单 TASK-084;核验 report-batchN-t084-split PASS(r34 干净检出;守恒三重独立亲证;四变异全红含拼接序打乱自创;六段 376 行逐字对照零逻辑改动)

## 0.1.50 — 计时显示秒表式连续流动·批 M(#177)

- **计时显示秒表式连续流动**(#177,人类指令):500ms/1s 阶跳改 **100ms 连续流动**(0.1s 精度下每拍必变位=秒表丝滑感)——共乘单源 flowTicker(全部在计工具卡+thinking 实例共享一订阅集,FlowTickSubscriber 惰性起停,禁实例级定时器×N)
- thinking 标签流动化:「已思考 1.1 秒」(0.1s 参数化;i18n 纯模板键十进制安全;定格词形整数零回退)
- 定格 snap 权威保持(frozenMs 零变化);stalled 30s 检测挂点随迁(语义零变化);TOOL_ELAPSED_TICK_MS/THINKING_TICK_MS 退役
- 降级面:隐藏 tab 流动继续(信息显示域,#157 不适用;后台节流 Date.now 差值自愈零漂移)
- 追溯:任务单 TASK-083;核验 report-batchM-t177 PASS(r33;4 轮 17 红;旧常量残留 0/ticker 恰 1 双锚;#176 域零触碰)

## 0.1.49 — 批 L 菜单信令重设计+计数线性插值双连(#175/#176)

- **运行中菜单锁定信令重设计**(#175,人类报障):容器摘 opacity .62 恢复全不透明+显式提示行「回复进行中,暂不能切换模型」(顶部警示色,i18n zh/en;同源双挂点零分叉)+行级锁定/点击守卫零变化
- **增值计数显示线性插值**(#176,人类指令):新模块 smoothCounter.ts(目标/显示值分离,速率封顶+时长档三合一;纯逻辑零 DOM 零定时器)——①thinking.chars 突发增量改线性追赶(#164 节流自续)②usage 环形弧 percent 插值;定格 snap 权威零漂移;全仓增值面盘点(接入 2/豁免 7/不适用 1)
- 追溯:任务单 TASK-081/082;核验 report-batchL-t175-176 PASS(r32;9 轮变异全红;split-guard 守恒 5115 亲算;盘点无第三跳变面)

## 0.1.48 — 人类报障批 K 二连(#173/#174)

- **流式渲染内容跳动根治**(#173):跟随滚动改增长驱动决策(内容增长才推进/收缩保持视口——硬设 scrollTop 每帧跳变源退役);尾段 ::after 占位退役(根因发现 = 占位与实际渲染内容双重计入——高度振荡源,超出原疑点域)
- **流式中模型菜单透明根治**(#174):弹层入场改 animation fill-mode 自管终态(sd-pop-in 关键帧,类内零常驻 opacity);animationend 校验摘类 + 200ms 兜底定时器;出场在途先摘入场类(编排互斥)。根因发现 = 旧入场过渡按 CSS Transitions 规范从未真正成形(transition 定义在类内,摘类即失过渡属性)
- r31 注记重锚:连续开合零残留断言 3 轮→10 轮(对齐 Issue 验收②字面)
- 追溯:任务单 TASK-080;核验 report-batchK-t173-174 PASS(r31;六门禁全绿;变异 17 红整复现+自创 2 轮 11 红;根因盒模型/规范推演双复核;10 轮对抗扩展亲测)

## 0.1.47 — 输入框面批 M5 七连·roadmap 收官批(#166~#172)

- **自定义撤销历史**(#166):双栈深 200+键盘接管+同类型合并 amend;程序化 record 六接线;草稿双向保栈
- **输入框高度缓动**(#167):WAAPI 平滑动画 180ms token(#117 高度模型增强;关动效跳过)
- **光标形态可配**(#168):line/underline/block × 闪烁速度(caret-shape 原生优先+自绘兜底)
- **富占位符**(#169):markdown 粗体子集(零 innerHTML)+状态化占位族+i18n 7 键
- **键位可配+右键菜单**(#170):发送/插话键三选+就地改键+Tab 双语义+IME 守卫
- **粘贴路由增强**(#171):四路优先级(图片>路径列表>长文>文本)+图片附件通道(attach_image/image_ref 往返+@file 组帧+vision 引导)
- **空态 ghost 后续提示**(#172):one-shot pi 生成(模型透传+上下文内嵌)+Tab 接受+requestId 竞态丢弃+opt-in 开关
- 宿主四点承接+空载荷守卫:attach_image 暂存/one-shot 生成/@file 拼接/config 五键热推送
- r30 F-1/F-2 当批回补:extension.ts 五键热更+宿主缝六例新簿(收官批零留缝)
- 协议扩容:W→H 28→30(attach_image/request_prompt_suggestion)+H→W 30→32(image_ref/prompt_suggestion)+成员扩字段 7
- 追溯:任务单 TASK-079;核验 report-batchM5-t166-172 PASS(r30;8 轮变异;协议 30/32 python 亲数;研发 7/7·16 红独立复现逐轮全等;F-1/F-2 当批回补闭环)
- **本批完成 = roadmap 43 张全清(#130~#172),v0.1.43~v0.1.47 五连发版**

## 0.1.46 — 打磨面批 M4 十连(#156~#165)

- **动效 token 体系**(#156):入/出场时长两档+位移+九族时长 token+四弹层出入场编排类+散落时长字面全量收敛
- **三层动效门控**(#157):OS 偏好正向查询(11 块 no-preference 包裹)+宿主开关(workbench.reduceMotion→body.sd-motion-off)+切换瞬间在播出场 flush+JS 单源 motionEnabled()
- **出入场编排协议**(#158):入场 rAF 批量+强制布局/出场 transitionend 双校验+80ms 兜底/门控零延迟短路
- **状态「活着」动效族**(#159):thinking 呼吸+光标非对称眨眼+完成收束+跳转命中 flash
- **transcript 入场动效参数化**(#160):词分区 stagger+backwards 填充+幅度梯度(消息 6px>块 4px>弹层 3px)
- **控件密度从字号派生**(#161):--sd-ctl-h(×2.15)/--sd-ctl-h-sm(×1.85),28px/24px 字面全量退役
- **webview 文案 i18n 化**(#162):自研键表 31 键+zh-CN 缺省/en 包+CLDR 复数+d() 单源(零新依赖)
- **状态文案时态变形族**(#163):进行态→完成态词形+完成定格时长
- **运行活文案**(#164):thinking 1s 刷新+增量字符计数(500ms 节流)+完成冻结
- **加载态动效**(#165):模型菜单骨架行 shimmer+会话切换不确定进度细条
- 宿主推送点承接:config 扩字段 locale(vscode.env.language)+reduceMotion(workbench.reduceMotion)——#157/#162 端到端闭环
- 追溯:任务单 TASK-078;核验 report-batchM4-t156-165 PASS(r29;22 轮变异 23 红断言含 7 项交接面全量复测;11 块正向包裹亲数;零新依赖亲证;宣称计数失实 2 项勘误在案)

## 0.1.45 — 渲染升级批 M3 十三连(#143~#155)

- **渲染事件泵**(#143):帧预算队列排干(8ms/帧)+同目标 delta 合并+rAF 排干+125ms 兜底+隐藏门控+1024 压缩
- **渲染性能诊断通道**(#144):慢帧/卡顿/合并计数上报 render_diagnostics(双路径上报+宿主 logger 消费——r28 VF-1 承接闭环)
- **Markdown 块切分器**(#145):commit boundary 纯函数模块(流式增量渲染前置)
- **正文流式渲染改稳定前缀+尾段增量**(#146):告别全文重析(三档 8KB/50ms/100ms 自适应节流)
- **语法高亮与渲染去耦**(#147):完成块签名去重(512 缓存)+流中 pending 标记
- **渲染三级降级**(#148):增量→全量回退→纯文本兜底(流式永不崩 UI;单向粘滞)
- **回复完成态权威比对零重放**(#149):比对命中就地收养零重渲染(收尾零闪烁)
- **流式布局稳定与入场动效**(#150):高度占位防跳+新块 reveal(尊重 reduced-motion)
- **回复数学渲染**(#151):$…$ / $$…$$ / \(…\) / \[…\] → KaTeX(0.19.2 devDep;mathml 输出;消毒精确白名单;流中安全占位;货币对判据)
- **Markdown 渲染器定制包**(#152):表格 CJK 列宽+元素源回存 data-*+dir=auto+纯文本快速路径
- **链接与图片渲染策略**(#153):URL 白名单+工作区路径可点(open_workspace_file 协议+宿主路由承接)+图片省略占位
- **工具卡输出富渲染**(#154):markdown 全管线(复用正文渲染器零分叉;已知七工具类型化保持)
- **工具卡卡顿诚实标记**(#155):30s 无输出 stalled 态(恢复自清)
- 协议扩容:WebviewToHost 26→28(render_diagnostics+open_workspace_file)
- 追溯:任务单 TASK-076/077;核验 report-batchM3-t143-155 PASS(r28 干净检出;11 轮变异 66 断言;KaTeX 安全面深验——mathml 28 标签/21 属性白名单+60 空 url() 零字体入库+advisory 双口径 0)【勘误 2026-12-28:白名单实数 26 标签/19 属性(R-82/R-83 处置;安全性质本体不受影响)】

## 0.1.44 — 模型UX+品牌解析链批 M2(#135~#142)

- **模型切换乐观更新**(#135):选中即改本地态 + 失败回滚通道 + R-79 双失败交错修复(并行审计发现在途快照面,当批修复)
- **命令面板 cycleModel**(#136):可用模型间循环切换 + ctrl+alt+m 键位
- **命令面板 openModelsJson**(#137):一键打开 pi models.json + 缺失引导提示
- **新会话默认模型配置**(#138):sdysyhj.defaultModel(空 = 不干预,两入口单源)
- **品牌图标双注册表**(#139):provider 别名五族 + 模型名级注册(规范化子串匹配,生成器重生成)
- **品牌图标五级解析链**(#140):synthetic→openrouter 上游透出→模型名级→provider 级→兜底
- **品牌图标兜底升级与解析缓存**(#141):首字母兜底 + provider\0model 结果缓存(4096 全清)
- **品牌图标渲染面微对齐**(#142):data-provider-icon 调试属性 + PROVIDER_ICON_SIZE=13 单源
- 协议扩容:HostToWebview 29→30(set_model_failed{provider,modelId,detail?}),WebviewToHost 零新
- 追溯:任务单 TASK-075;核验 report-batchM2-t135-142 PASS(r27 干净检出;12 轮变异全红;对抗回归 153 例;md5 生成器复现逐字节一致;P-08 pi 1.12.0 漂移留痕)

## 0.1.43 — 模型菜单核心五连批 M1(#130~#134)

- **模型列表空态自动补推**(#130):request_models 空结果重试梯[500,1500]ms + ready 监视器五档梯 750→8000ms + modelsNonEmptyPushed 单源防重推 + dispose 回收
- **模型菜单按 provider 分组**(#131):groupModelEntries 同 provider 聚拢(组间首现序/组内 pi 序)+ 组头品牌图标 + 键盘导航跨组 + 「全部模型」平铺头退役
- **模型置顶管理迁入菜单**(#132):协议两成员(set_model_pin/model_pin_result)+宿主 applyModelPin(Global 校验/回执+config 广播)+乐观重排+FIFO 串行队列+30s 超时/失败逆操作回滚+行内 pin 钮+不可用置顶警示行
- **模型菜单搜索升级**(#133):glob 正则(转义不炸/全串锚/64上限缓存)+命中分片高亮(零 innerHTML);非通配路径零变化
- **模型菜单键盘协议补全**(#134):moveFirst/moveLast(commandMenu 纯追加)+Home/End 接线+渐进渲染(首帧 40+rAF 自适应分批)
- 模型菜单域拆分:webview/main/modelMenu.ts 747 行(R-65 阈值治理先例)
- 追溯:任务单 TASK-074;核验 report-batchM1-t130-134 PASS(r26 干净检出;7 轮变异 24 红;对抗回归 115 例;协议 25→26/28→29 亲证;P-08 上游 pi 1.12.0 新跳变移交)

## 0.1.42 — 人类反馈批 J:会话提示 sticky + 模型品牌化 + 聚合 v3(#127/#128/#129)

- **新建会话提示恒可见**(#127,BUG):在途占位条迁入输入区上方恒驻槽位(hidden 属性切换 + role=status)——长会话滚至上方也能看到「正在新建会话…」反馈(「点了没反应」观感终结)
- **模型品牌化**(#128):@lobehub/icons 真实品牌图标(37 provider / 25 去重 glyph——构建期提取生成产物入库,运行时零依赖零 CDN)——底部模型钮 + 菜单行挂 Anthropic/OpenAI/Google 等真实品牌 mono 图标(name 优先展示面留协议批)
- **工具聚合 v3**(#129):thinking 块不再断段——穿插思考折入组卡(跨 thinking 聚合)+ 组头「思考 × N」计数 chip
- 追溯:任务单 TASK-073;核验 report-batchJ-t127-129 PASS(r25;4 轮变异红含注册表删除/查表回退;生成器亲跑产物逐字节一致 sha256;协议 src/ 零 diff 亲证;@lobehub 全树 audit 0)

## 0.1.41 — 报错双通道去重+弹层背景兜底(#125/#126)

- **报错双通道去重**(#125,人类反馈):弹出错误卡退役(webview 消费侧契约前缀守卫——回复内错误行保留+错误信息 muted 次行承接;FR-CHAT-07 P0 通道语义不弱化)
- **弹层背景终端兜底**(#126,人类反馈):--sd-bg 链尾 #1e1e1e 硬兜底(基线透明终结——宿主主题变量全缺位时实色)+ boot alpha 地板 0.9(玻璃主题低 alpha 合成实色覆写,六弹层单真源)
- 追溯:任务单 TASK-072;核验 report-bugfix-t125-126 PASS(r24 干净检出;5 轮变异红含两自创;协议 0 行;回归 104 例)

## 0.1.40 — UI 审计 P2 五连批 I(#120~#124)

- **shell 空命令态判据收窄**(#120,U-12):「!」空命令态发送钮禁用——判据与派发同源(钮态=派发语义对齐)
- **队列已投递钮禁用+反馈**(#121,U-13):sent 条目 4 操作钮 disabled + toast 反馈——可用性与效果倒挂修复
- **aria-valuetext 迁环本体**(#122,U-14):valuetext 从 role=button 迁至 role=meter 环(ARIA 支持角色修复)
- **模型钮 thinking AT 可达**(#123,U-15):aria-label 双承载(当前模型+thinking)——澄清 #22「唯一常驻展示位」对 AT 2/2
- **shell 覆盖层几何同步**(#124,U-18):字号热更/拖拽调高/双击复位三路径追加 syncShellOverlay
- 追溯:任务单 TASK-071;核验 report-batchI-t120-124 PASS(r23 干净检出;8/8 变异红含两自创;协议 0 行;对抗回归 149 例)

## 0.1.39 — 会话列表行钮塌缩修复(#119,微批)

- **顶部会话列表展示破损修复**(#119,人类真机报障):`.header-actions button` 后代选择器波及 `.session-item` 行钮(0,1,1 特异性压塌 0,1,0——flex/width/padding 全失效,28×28 grid 塌缩)→ **子组合器收窄**(`.header-actions > button` 两规则)——弹层殿后 button 不再被命中,行钮自声明复原
- 追溯:任务单 TASK-070(微批缺陷修正);+2 例静态面/双负锄;变异 1 红(后代复活精确命中);交付验收亲复跑 947/48/tsc 0 同值

## 0.1.38 — 拖拽把手隐形化微批(#118)

- **输入框拖拽把手隐形化**(#118,人类观感修订——#117 追加):三横条常显把手**退役**(DOM 拔除,死规则/死 flex 一并清)——**边界 hover 显 ns-resize 即可拖动**(命中条六声明原样,零新增 JS);拖拽逻辑/持久化/双击复位零改动
- 追溯:任务单 TASK-069(分钟级微批);交付验收亲复跑 945/48/tsc 0 同值;变异 1 红(把手复活精确命中)

## 0.1.37 — 人类反馈批 H(#115/#116/#117)

- **长会话头部/输入区常驻修复**(#115,BUG):#app-shell 唯一滚动保持 + **流内 sticky 双锚**(头部 top:0/z30 + 输入区 bottom:0/z30——#103 滚动架构零回退);sticky 含块陷阱修正(#chat-main flex:1 0 auto + min-height:100vh);空会话输入区贴底——设置/输入无需滚到顶/底
- **用量区改版**(#116):圆环 28×28→16×16 缩制(命中区 24px)+ 一键压缩钮迁入用量信息卡卡尾动作行(三态标签)
- **输入框默认一行 + 拖拽调高**(#117):静止高度地板模型(clamp 单源 JS,上限 max(176,视口 60%))+ 双击复位 + 偏好持久化 + boot 归一
- 追溯:任务单 TASK-068(人类实机反馈批);核验 report-batchH-t115-117 PASS(r22 干净检出;sticky 双锚亲证+协议 0 行;变异 5/5 红含 MUT-5 逃逸面补强;对抗回归 14 文件 221 例)

## 0.1.36 — 屎山阈值治理重构(#113,纯内部重构)

- **main.ts 凝聚域拆分**:3488→2623 行(< 3000 阈值线)——设置屏域 625 行 + 会话下拉域 280 行纯搬运提取至 webview/main/{settingsScreen,sessionsMenu}.ts;守恒算术闭合;逐字节等价独立核验亲证(接线白名单外零差异);运行时等价(ui-golden-dom 重建 bundle 10/10)
- **拆分等价性锚门禁**:webview-split-guard 3 例(行数守恒/域单驻/模块存在性)——后续域演进防漂移防线
- 零用户可见变化(纯内部结构重构);styles.css/chatPanel 豁免裁决留档(未越线)
- 追溯:任务单 TASK-066(重构批);核验 report-batch113-t113 PASS(r21 干净检出;守恒自算闭合;基线三段 unified diff 全量亲读;变异 5 轮红含两自创)

## 0.1.35 — 新反馈批收官 G4(#109/#110)

- **用量圆形进度指示器**(#109):线性条+微文本对退役 → 28×28 SVG 双环(底环 muted + 进度环 dashoffset 整数直算;三档描边色 75/90;空态 title 双语义;reduced-motion 随迁)——#81 hover title 数值面零丢失
- **工具聚合 v2**(#110):连续 toolcall 块段**混排均聚**(同名判据退役——仅模型正文/错误/中止/thinking/展开断段);组头工具分布 chips(前 3 去重+超出+N)+ 末成员摘要;thinking 断段两侧不聚(三重一致判读,歧义显式留痕)
- 追溯:任务单 TASK-065(批 G4 新反馈批收官);核验 report-batchG4-t109-110 PASS(r20 干净检出;变异 28+2 红含剥注释口径探针;对抗回归 12 文件 268 例;退役 grep 零残留亲证;协议零触碰)

## 0.1.34 — 头部域批 G3(#107/#108)

- **头部内容列化**(#107):#header 内层 .content-col 三列同基准对齐(与消息/输入同 max-width,不铺满面板)——头部/消息/输入视觉同轴;**状态行第二行整行退役**(STATE_TEXT/refreshStatusLine 全删;idle「空闲」占行终结)——运行状态可见性 = 发送钮双态 + 宿主状态栏承载;实时 tok/s 并入用量 hover title「生成速度」段(定格值保留 #79 信息卡)
- **会话下拉展开 UI 修复**(#108):行级 min-width:0 守卫族(长会话名溢出收口)+ 条目分隔线 + **两行卡式结构**(主行 = 状态点+会话名+当前勾选;次行 = 相对时间+消息数;0 条不杜撰)+ 状态点随主行对齐(#86 色系语义零改动)
- 追溯:任务单 TASK-064;核验 report-batchG3-t107-108 PASS(r19 干净检出;**假阴性反证双跑**——剥注释口径红/注释命中恒绿同态对比;退役零残留亲证;变异 6 轮 27 红;对抗回归 147 例)

## 0.1.33 — 全清批 G2:统一滚动容器 + 字体可配置(#103/#106)

- **统一滚动容器**(#103):#app-shell 唯一滚动(overflow-y:auto + scrollbar-gutter:stable)+ #messages 内层滚动双退 + 输入区入流末元素——滚动条贯穿全高可拉到文本框下方;FR-CHAT-09 跟随锚点迁壳层(MutationObserver 观察面扩展);#105 min-height 守卫双锚并立兼容保留
- **字体大小可配置**(#106):五档字阶相对化系数 0.77/0.85/0.92/1.0/1.08(13px 基号零漂移)+ `sdysjhj.fontSize`/`sdysyhj.monospaceFontSize` 两配置键(设置屏「外观」分组双 stepper + 上界铡止 + 写后热推 + 外部直改监听 + webview 热更链)+ config 载荷两可选字段(union 28 不变,纯追加)
- 追溯:任务单 TASK-063(全清批末单,「全部处理掉」批收官);核验 report-batchG2-t103-106 PASS(r18 干净检出;#103 八面锚 + #106 九面锚;4 轮变异 8 红含两自创;协议 diff 恰 +7 行纯追加亲证;对抗回归 10 文件 176 例)

## 0.1.32 — 滚动链修复+状态行瘦身批 G1(#105/#104)

- **旧会话输入框被裁修复**(#105,BUG):#chat-main 补 min-height:0(与 min-width:0 成对)——#86 单列回归的 flex 滚动链断裂终结(长历史会话内容撑爆把输入区挤出视口);#messages 链完整零新增
- **状态行瘦身**(#104):模型名/thinking 拼段退役——状态行 = 运行状态+tok/s(refreshStatusLine 单源);「(未设置模型)」占位随段退役;模型信息唯一常驻 = 底部模型钮;title 收敛纯状态语义;model_info 协议零改动
- **FR 基线随批**:requirements v0.12(澄清 #22+#23)——FR-MOD-01① 状态行展示面最小化(#20 局部废止)+ FR-CHAT-08 载体迁移注记 + §7 示意同步
- 追溯:任务单 TASK-062(批 G1,编号防撞顺延);核验 report-batchG1-t104-105 PASS(r17 干净检出;4 轮变异 11 红含两自创双文件锁;#86 根因独立推演成立;协议 diff 0 行亲证;对抗回归 7 文件 103 例)

## 0.1.31 — 会话重建韧性(#102)

- **90s 会话操作独立超时档**:new_session/switch_session/refresh_session 30s→90s——`sdysyhj.rpcSessionOpTimeoutMs` 可配置逃生口(VS Code 设置编辑器完整可见,默认 90000/下限 1000);abort 10s/get_state 15s 等普通命令档原样零拖平(sessionOpTimeoutMs 独立选项面)
- **超时后探针三分类**:短探针 get_state(5s 可注入)——探针通 = 慢拆除在途(hint 提示稍候,不杀);探针超时/快速失败 = pi wedged → **自动重启**(先停旧子进程防僵尸;复用 crashStreak「一次」预算,agent_settled 清零语义不变)+ 行动指引
- **错误卡 hint 升级**:message/hint 双字段零协议改动,三分类结论均带可行动指引文案
- 追溯:任务单 TASK-059 批次 F(研发,并行会话交付 dfee4c0);核验 report-batchF-t102 PASS(独立核验 fresh context/r16 干净检出;6 轮变异红含两自创豁免回退/wedged 先停面;对抗回归 189+20+902;**真实 pi 冒烟 new_session 56ms**;协议/messages.ts diff 0 行亲证)——发版步经 20:00 巡检轮监测升级规则由本会话接管(其会话静默 1.5h+,接管线在案)

## 0.1.30 — 队列末批 E:侧栏头部化 + 排版五项(#86/#87)

- **会话列表收敛头部下拉**(#86):#session-sidebar 整体退役(220px 展开/30px 图标条 + 420px 断点种子 + matchMedia 守卫)→ #btn-sessions(SVG 列表形 + caret + 运行徽标点) + sessions-menu 弹层(CommandMenuState 第五实例,#97 键盘协议复用;头部向下锚变体);--sd-transition-move 随侧栏唯一消费面同步退役(P-09 双清单:退役完备 grep 判据 + 22 例能力去向声明);sessions_list/switch_session/new_session 协议零改动
- **排版舒适度五项**(#87):font-size-adjust 0.5 跨平台 x-height 归一(body+input,24 处 mono 载体 none 复位对锁防代码区缩码)/font-synthesis:none 禁合成粗体/字距应用面 1→14(时间戳/徽标/节标签)/UI 行高 1.4+1.45 双档铺开/UI 字重 500 铺 8 处——正文行高 1.7 零回退
- 追溯:任务单 TASK-058(队列末批);核验 report-batchE-t86-87 PASS(独立核验 fresh context/r15 干净检出;五向变异 9 红含自创对锁/弹层锚;对抗回归 13 文件 245 例;CommandMenuState 恰五实例 + 协议域零触碰亲证)

## 0.1.29 — 范式统一批 D(#83/#84/#85)

- **状态行纯展示**(#83):QuickPick 双残留退役(click/dblclick 监听 + 宿主 switch case,协议成员保留兼容),命令面板通道保留,title 语义更新,行盒 28px 校准(display:grid 纵向堆叠根因修)——FR-MOD-01① 载体澄清随批落地(requirements v0.10/澄清 #20:状态栏纯展示 + 双等价操作入口)
- **弹层实色化统一**(#84):--sd-popover-bg token(editorWidget 主值 + --sd-bg 实色兜底)四弹层归位(cmd/file/model/usage)+ 投影统一 --sd-shadow(B-⑧ 计数冻结裁决注记)
- **插话 combobox 入族**(#85):裸 select → 自绘触发钮 + 弹层(CommandMenuState 第四实例,#97 键盘协议复用),selectSendMode 同源 change 派发(FR-CHAT-06 零改动亲证)
- 追溯:任务单 TASK-057;核验 report-batchD-t83-85 PASS(独立核验 fresh context/r14 干净检出;六向变异红含两自创;对抗回归 11 文件 182 例;协议域零触碰亲证)

## 0.1.28 — 工具卡视觉批 C(#96/#88/#89)

- **状态图标 SVG 化**(#96,U-05):四态族(旋转盘/对勾/叉/停止/警示)——⏳✔✘⊘⏹⚠ 六容 emoji 残留全清(grep 亲证零命中),随主题变色 + reduced-motion spinner 降级
- **身份图标注册表**(#88):TOOL_ICONS 七表项六形(bash 终端/read 文档/edit 笔/write 新建/search 放大镜/ls 文件夹)+ 扳手兜底 + 组头成员图标集合 + shell 输出卡联动;文件语言图标按边界豁留独立立项
- **聚合升级**(#89):同名连续段判据(routine 族退役——bash×N/edit×N 可聚,混合工具名段保守不聚)+ 阈值 3→2 + 组头四要素(名称×N/计数徽标/总耗时求和/首摘要预览)
- 追溯:任务单 TASK-056;核验 report-batchC-t96-89 PASS(独立核验 fresh context/r13 干净检出;四向变异红含自创求和弱化红;对抗回归 8 文件 192 例×3 全绿;重锚判净收紧)

## 0.1.27 — 无障碍/键盘批 B(#97~#100)

- **模型弹层键盘 3/3**(#97,U-06):CommandMenuState 第三实例全套——↑↓ 环绕导航 + Enter 选中(selectModelItem 单源内聚 #80 运行态守卫:锁定行聚焦零派发) + Esc 关闭还焦 + models_list 晚到同步
- **计量表角色分离**(#98,U-07):#usage-line role=button(交互)+ valuenow/min/max 迁内层 .usage-bar-fill(role=meter)+ aria-valuetext 全量描述保留
- **反馈区 live region**(#99,U-08):#errors role=log + 错误卡 role=alert + toast/banner role=status——屏幕阅读器不再静默(对照 #messages aria-live 先例)
- **焦点反馈 22 面**(#100,U-09)::focus-visible 清单 14→22 面(补 #btn-send/#usage-line/.settings-三钮/.toolcard-copy/.toolcard-fold-toggle/.error-dismiss),零死选择器
- 追溯:任务单 TASK-055(批次 B,断点恢复轮——429 配额中断 + 变异残留事故 §6-7 留痕,/tmp 备份还原 sha256 核证);核验 report-batchB-t97-100 PASS(独立核验 fresh context/r12 干净检出;五向变异红含自创守卫载荷红;对抗回归 8 文件 127 例全绿;重锚 6/6 判从严)

## 0.1.26 — 行为缺陷修正批 A + #82 hidden 守卫(#92~#95)

- **发送钮判据并入 chip 面**(#92,U-01):nothingToCompose 共享判据,发送/搁置单源同读——空正文+chip>0 钮亮可发(点击与 Enter 一致);空且零 chip 仍禁用
- **@ 选中组帧单载体**(#93,U-02):选中撤 chip 双点(selectFileMenuItem+file_ref 无 source 分支),行内引用恰一份——R-48「chip 与正文不得同串双载」违例归零;粘贴折叠/展开零改动;规格句澄清裁决随批落地(TASK-031 裁决记录)
- **att-chip 行迁壳之上**(#94,U-03):注入位迁 #input-col 族位(紧邻壳前)+max-width min(280px,50%)——窄面板行向争宽消解
- **模型行 ellipsis 三件套**(#95,U-04):与同卡 desc 同标 + name title 全名兜底
- **全局 hidden 守卫**(#82,前置合入):[hidden]{display:none!important} 压过显式 display 覆盖 UA 语义——usage 卡恒展开 bug 族 5 处终结
- 追溯:任务单 TASK-054(批次 A)+#82 即时修;核验 report-batchA-t92-95 PASS(独立核验 fresh context/r11 干净检出;七向变异红+两自创红;#74/#76/#77/#53 对抗回归 9 文件全绿;src/ 协议零触碰亲证)

## 0.1.25 — 模型/用量富信息四连:富信息行 + 明细卡 + 运行态守卫 + 用量行重排(#78~#81)

- **模型富信息行**(#78):ModelSummary 协议扩容(contextWindow/输入输出单价/inputs 四可选字段)+行内三区(名/勾选标记/元信息 chip 组+provider 次行,QuickPick 面退役);搜索域扩 image/vision/图片
- **用量明细卡**(#79):计量表点击展开——上下文余量标题行+输入/输出/缓存读写/命中率/费用/上轮速度明细;usage_info 协议扩容(captureUsage 双源全量捕获);旧 pi 缺省静默不渲染;键盘可达(Esc/外点/aria)
- **模型钮运行态**(#80):运行中菜单内行可看不可选守卫(aria-disabled+toast,set_model 零派发)+run_state 翻转在开菜单就地同步(正文「CSS 孤儿规则」失实勘误随 Issue 回写)
- **用量行重排**(#81):模型钮 thinking 次文本+计量表旁 45k/200k 微文本(原长句退役,aria-valuetext 无障碍面全量保留)+hover 三行聚合 title+窄面板三成员截断
- 追溯:任务单 TASK-051(四 Issue 正文为权威规格);核验 report-t78-81 PASS(独立核验 fresh context/r10 干净检出;九组变异红+三探针红;#74/#76/#77 对抗回归 131 例零回退;协议 union 28/25 零新成员亲数)

## 0.1.24 — 人类指令三连余二:合并单钮 + @ 文件行内选择(#76/#77)

- **发送/停止合并单钮**(#77,#74 勘误落地):单钮双态——idle=发送(反转盘)/running=停止(error 盘+呼吸动效);**停止钮出输入壳**(壳内零操作钮,防遮挡机制全套退役);插话由 Enter 承载;顺带修复 reduce 降级隐性失效(特异性覆盖)
- **@ 文件行内选择**(#76,QuickPick 退役):行内补全弹层(渐进过滤 @src/ca 实时收窄)+「打开/工作区」首帧分组 + 目录语义(尾 / 列子项)+ 模糊评分;**拖拽投放**(拖文件进输入框→chip;工作区外提示);零 QuickPick 弹出
- 追溯:任务单 TASK-049/050;核验 report-t76-77 PASS(双连联合,九组变异红,#74/#53 交叠零回退)


## 0.1.23 — 视觉入口双连:头部收敛 + 发送框重排(#73/#74)

- **头部入口收敛**(#73):🕘 历史按钮退役(侧栏成为唯一会话导航;命令面板 QuickPick 通道保留);＋/⚙ emoji 换内联 SVG(currentColor 主题自适应,齿轮 Lucide 齿形);头部钮图标钮规格统一(28×28 命中区/hover-fill/60ms)
- **发送框三钮重排**(#74):发送/搁置迁底部工具行(两行分置,壳内只余输入+停止);**发送钮单色反转盘**(24×24,弃 accent 蓝——深浅主题自动反转);停止钮 ghost 红系(呼吸动效保留);三处让位魔法数全灭(布局更健壮)
- 追溯:任务单 TASK-046/047(人类报障驱动,方案获批照搬口径);核验 report-t73-74 PASS(双连联合,三组变异红,#46/#48/#58 语义链回归)


## 0.1.22 — 治理批六项 + 视觉精修四连(#62~#71)

- **治理批**(#62~#67):F 域三项修复(空输入拦发/按钮 shellMode 感知/跨会话守卫复位)+ toast 设置路由镜像 + P-23 负载稳定性条款入册 + 编号消歧 + 死代码/mkdtemp 清理
- **视觉①色彩**(#68):轻量派生层六 token(color-mix 单色交互系统);20 处重色分派——气泡/卡头/悬停整体减重
- **视觉②排版**(#69):五档字阶(10~14px)+字重 500/600 两档+正文行高 1.7;71 处硬编码收敛
- **视觉③间距圆角**(#70):space 五档(4~32px)+圆角三档(4/6/8)token;107+32 处收编;气泡/卡头/设置行密度重调
- **视觉④动效**(#71):消息入场动画(opacity+4px 上浮)+过渡 token 化(fast 60ms/move 160ms)+悬停梯度(pressed/focus 全激活);reduced-motion 全降级
- 追溯:任务单 TASK-040~044(人类指令「全部解决」+自主裁决授权);核验 report-t62-71 PASS(十张联合,四连互验,变异双向红)


## 0.1.21 — 聊天面板内置设置屏:roadmap 三连(#59/#60/#61)

- **内置设置屏**(#59):⚙ 面板内路由(双轨同源:原生设置 UI 保留,存储层单一);协议四新成员(读写/重置/快照回推);配置作用域路由三规则(读=workspace>global>默认原始值;写=显式档位零跨档污染;无工作区降级);7 键 4 分组
- **行控件形态升级**(#60):enum 分段选择(role=radiogroup)/数字 stepper(下界铡止)/路径浏览按钮(showOpenDialog 通道)/thinkingDefault 实拉 combobox(与 thinking 选择器同源 RPC)
- **order 治理**(#61):七键 order 排序(运行时→输入→输出分组)+ 生效模式中文标注(口径经独立核验三轮修正至与代码读取点全文一致:三键=重载窗口后生效/例外注 ! Shell 活读)
- 追溯:任务单 TASK-036/037/038(自主裁决授权批次);核验 report-settings-roadmap + t61-reverify + t61-reverify2(FAIL→FAIL→PASS 全链留痕)


## 0.1.20 — Composer 交互深化第二波:批次 A~C 十项(#58)

- **批次 A(纯 webview 七项)**:placeholder ! shell 提示;模型钮运行中 wait 态;上下文计量表(role=meter,三档变色 75/90,aria);生成速度 tok/s(实时/定格「上轮 N tok/s」,无增量静默);**停止钮行内化**(#48 演进:双钮分离,恒发送语义,红色系+多行对齐+幂等);队列条目可视化(重排/移除/转 steer,setState 持久化);草稿搁置(两两交换零丢失+上限 20+5s undo)
- **批次 B(宿主增强)**:**一键压缩**(pi RPC compact 亲证支持→全功能:计量表旁按钮,#46 守卫复用,compaction 事件驱动 busy);模型选择器增强(搜索过滤+sdysyhj.pinnedModels 预设 pin+运行中 wait)
- **批次 C(! Shell 直通)**:! 前缀变身($ gutter+hljs bash 高亮覆盖+等宽);宿主工作区执行(30s 超时+输出截断);输出卡片+--- sdysyhj-shell-output --- 标记块随下条消息发送(agent 可见);「不发送」开关仅本地
- 追溯:任务单 TASK-033/034/035(自主裁决授权批次);核验 report-t58-batch PASS(三批联合,变异双向红,交叠面探针)


## 0.1.19 — Webview UI 体系化升级四阶段(#53)+ 粘贴徽标双份修复(#54)

- **设计 token 收敛层**(阶段一):`--sd-*` 语义 token(基础映射+color-mix 派生),69 处散写收敛;语法高亮明暗双主题(deep↔light↔高对比度零重载切换,深色对比度 1.02:1→≥4.5:1)
- **工具卡类型化**(阶段二):bash/read/edit/write/search 五类专用形态(行级 diff 着色/路径 chip/命中徽标);连续例行工具折叠分组;头部耗时显示;流式性能红线零触碰
- **Composer 上下文**(阶段三):@文件附件 chip(可删,发送展开);粘贴超阈值折叠徽标(配置 sdysyhj.pasteBadgeThreshold);流式三点 pulse 动效(reduced-motion 降级);**修复 #54:展开徽标后发送原文双份缺陷**(发送单源)
- **会话侧栏**(阶段四):可折叠列表(运行中脉动/未读实心/外部增删改实时同步);窄面板默认折叠;QuickPick 通道保留
- 追溯:任务单 TASK-029~032(人类裁决「四阶段全部解决完成开发」);核验 report-t53-fourstage PASS(四阶段变异双向红);R-51 死 CSS 清理随批


## 0.1.18 — 用户体验三连:新建会话即时反馈 + 消息流视觉 + 输入区现代化(#46/#47/#48)

- **新建会话即时反馈与防重入**(#46):点击「＋」即时按钮禁用 + 提示 + 占位(不再静默 ~10s「卡死感」);在途防重入(会话类操作单咽喉,重复点击零二次派发);失败路径视图保持不空屏
- **消息流视觉优化**(#47):思考块头部精简为工具卡同构(单一图标 + 中文标签 + 终稿首行摘要;去双箭头/emoji);工具卡与思考块图标换内联 SVG(主题自适应、跨平台一致)
- **输入区现代化**(#48):删插话模式恒显行(纵向省 26px;降级为运行时条件 chip);发送/停止同槽圆钮(不再跳位;实心图标 + 呼吸动效);输入框内容自动增高(2~8 行)
- 附:#D-12(测试基建竞态修复,门禁确定性);核验 report-ui-batch PASS(变异自证双向红)
- 追溯:任务单 TASK-025/026/027(人类裁决「逐一解决」批次);诊断 Issue #46 根因注记 = pi 侧 MCP 重连,治本属环境操作


## 0.1.17 — 供应链安全:semver ReDoS 树级修复(#45/R-43)

- **修复**:npm audit 18 轮连续 0 后翻转的 2 moderate——pi 运行时树传递依赖 semver 7.8.5 命中 GHSA-rfgr-cjwv-66j6(CVE-2026-137201,ReDoS in range parsing)。采用树级窄例外 override 升级至 **7.8.6**(与 minimatch 11.0.10 override 同族处置模式),audit 复归 0
- **如实注记**:pi 冻结 bundle 内联面仍为 7.8.5(上游 pi@1.10.0 仍锁 7.8.5,升级出口未开)——已记监控项与 override 退休条件;`npm audit fix --force` 建议降级 pi 至 0.79.3 为陷阱,不采纳
- 追溯:任务单 docs/tasks/TASK-021-r43-semver.md(人类裁决批次首项);发现报告 report-2026-12-16c §1


## 0.1.16 — 性能精化:流式渲染大 buffer 分档节流 + 首个运行时性能门禁(#39/R-37)

- **大 buffer 分档节流**(#39/R-37/#D-09 二次精化):回复正文流式渲染按 buffer 尺寸分档——≤8KB 保留逐帧平滑(rAF),>8KB 自动退让 80ms 节流(32KB 散文实测主线程占空比 194%→~40%),升档悬挂句柄自动清理、终稿全量重排兜底;短回复平滑感不变,长回复不再饱和主线程
- **首个运行时性能门禁**:同负载对比数字(32KB 散文 194% 帧预算/代码重 332%/CPU 放大 18×,第 24/25 轮圈间审计实测)入测试断言,变异自证双向红——本项目自此具备性能回归拦截能力(R-05 时代零性能断言的空白填补)
- 追溯:任务单 docs/tasks/TASK-019-r37-perf.md(人类裁决,P1);核验 docs/verification/report-t019.md(PASS:分档确入装运 bundle + 变异自证独立复现 + 参数合理性推理)


## 0.1.15 — 用户体验修复:流式正文平滑 + 工具卡宽度统一(#35/#36)

- **流式输出平滑**(#35/#D-09):回复正文的 Markdown 渲染节流从 300ms 定时器改为 requestAnimationFrame(与 thinking 区对齐,约 16ms)——正文不再"每 0.3 秒蹦出一整块",改为逐帧平滑上屏;首帧即时、帧内增量合批
- **工具卡宽度统一**(#36/#D-10):助手消息体定宽(width: 100%),工具调用卡片不再因参数内容长短而"有时满行有时半截";长内容照常截断省略
- 追溯:任务单 docs/tasks/TASK-018-file-ui-issues.md(用户报障,#D-09/#D-10);核验 docs/verification/report-t018.md(PASS:变异自证三断言必红 + jsdom rAF 路径双向探针)


## 0.1.14 — 工程治理批次:测试门禁十项强化(TASK-016,Issue #19~#21/#23/#25~#30)

- **验证栈补强**:无用依赖门禁修复跨行模板插值注释泄漏(R-21/#19:stripComments 花括号栈递减分支,58 文件全量 diff 零差异);vitest 收敛限定 test/ 目录(R-25/#23:裸跑不再误扫冻结证据脚本);UI-XSS 消毒断言扩展至 14 向量族并带阳性对照自证(R-22/#20:script/事件属性/javascript:/data:/svg/iframe srcdoc/form/meta refresh/base href/style 等,删除消毒步骤则断言必红)
- **供应链**:minimatch 树级 override 升至 11.0.10 清除 GHSA-3924(2 low)(R-32/#30,选项 A;上游 pi 切锁 ≥11.0.10 后即退休;bundle 内联面维持 11.0.9,已知留痕);audit 恢复 0
- **可靠性**:pi-real-smoke 代码级环境净化——PI_PACKAGE_DIR 劫持态下版本证据行不可再被无声改写(R-29/#27);版本锚点漂移修正(R-30/#28)
- **文档与制度**:v0.1.12 CHANGELOG 双条目去重合并+悬空引用修正(R-27/R-28/#25/#26);1.8.0 事件流增量逐条用例/豁免映射入 golden README(R-31/#29,消费项补断言,未消费项 grep 留痕豁免);发版剧本新增「对端版本域核对」书面步骤(R-23/#21,P-08 制度化,本版首次执行)
- 追溯:任务单 docs/tasks/TASK-016-batch10.md;核验 docs/verification/report-t016.md(PASS)


## 0.1.13 — 供应链安全修复:DOMPurify 3.5.1(#24/R-26)

- 升级 DOMPurify 3.4.18→3.5.1:清除 HIGH advisory GHSA-hrxw-jjj6-2g2j(SAFE_FOR_TEMPLATES bypass;advisory 发布于 v0.1.12 发版后约 5.9 小时,非带病发版)——消毒链运行时依赖,随扩展装运(#24/R-26)
- 兼容性实证:消毒行为对照零差异(默认与本仓配置模式逐字节一致;advisory 三前提在本仓均不成立:SAFE_FOR_TEMPLATES 未启用、form 在禁除清单、无模板引擎);XSS 探针用例全绿;协议契约零影响
- 勘误说明(v0.1.12):上版 CHANGELOG 因双调度会话竞速产生重复的 0.1.12 条目与一处悬空编号引用(#D-24,应为 R-24/Issue #22),处置经 #25/#26 裁决中,正式勘误见后续版本
- 追溯:任务单 docs/tasks/TASK-015-dompurify351.md;核验 docs/verification/report-t015.md(PASS:bundle 指纹/逐字节 tarball 互证/消毒对照/窄例外合规);发现链 R-26(螺旋第 16 轮,v0.1.12 后库侧新事件)


## 0.1.12 — 供应链安全修复:内嵌 pi 运行时升级 1.5.2→1.8.0(R-24 执行级闭环)

- 升级内嵌 pi 运行时 @earendil-works/pi-coding-agent 1.5.2→1.8.0:上游已将随扩展装运的自包含运行时 bundle 内的 cross-spawn(7.0.6→7.1.2)与 minimatch(11.0.3→11.0.9)切至修复版,消除 GHSA-ghv9(critical,CWE-78)等 4 条 advisory 在**执行面**的暴露;树级 npm overrides 死重清除,供应链卫生闭环(GHSA 传递面 audit = 0;Issue #22/R-24)
- 协议零漂移经全量实证:1.5.2→1.8.0 事件协议契约跨 3 个 minor 一致(1.5.2↔1.8.0 RPC 协议文档逐字节一致,33 命令枚举零增减),桥侧 24 事件分支全兼容,golden/integration 全绿;真实 1.8.0 RPC 握手冒烟通过(836ms);依赖树 audit 维持 0(新增 standardwebhooks 1.3.0 精确 pin 阻断传递性 GHSA-x3ff,当前无修复版的唯一可行缓解)
- 装运面实证:91 个运行时 bundle 全装运、指纹双侧对照命中(1.5.2 负对照零命中)
- 追溯:任务单 docs/tasks/TASK-014-pi18-upgrade-r24.md(两项总调度裁决留痕);核验 docs/verification/report-t014.md(PASS:bundle 修复版指纹实证+装运面复核+窄例外合规,含 P-08 四版 release notes 核对);发现链 R-24(螺旋循环第 12 轮)→ 上游监视(第 15 轮"发布即报")→ 升级闭环

## 0.1.11 — 质量门禁与测试资产强化(TASK-012,无功能变化)

- 安全断言复活:聊天内容消毒路径(NFR-03,marked→DOMPurify)恢复自动化 DOM 断言——XSS 探针剧本接入经典面板回放通道,断言渲染 DOM 零新增 script 元素且正文逐字保真(#14/R-16)
- 依赖门禁加固:无用依赖检测修复注释行假阳性(字符级注释剥离,重构期注释掉的 import 不再误判为已消费),并新增反证探针用例锁进测试套件(#17/R-19)
- 工程卫生:清理还原批次遗留死配置(tsconfig jsx、.gitignore 死模式),`.pi-loop.json` 入 ignore 防误提交(#15/R-17);用例基线与设计文档补充 0.1.10 还原注记(#16/R-18)
- 真实 pi 冒烟语义如实化:实测对象标注为锁定依赖 bin(npm 语境),PATH 侧对端漂移由周期轮比对承担(#18/R-20)
- 追溯:任务单 docs/tasks/TASK-012-r16-r20-batch.md(含双会话事件记录);核验 docs/verification/report-t012.md(PASS);Issue #14~#18 闭环


## 0.1.10 — 聊天界面回归自研实现,移除 assistant-ui 外部框架(TASK-011)

- 聊天面板回归项目自研实现(v0.1.6 形态,行为不变):流式/Markdown/工具卡/steer/会话管理全量保留;webview 产物体积 **−63%**(1.51MiB→0.56MiB);assistant-ui 全族与 React 链依赖移除,runtime 依赖收缩至四件套(pi-coding-agent/marked/highlight.js/dompurify);CSP 冻结值与 v0.1.6 逐字一致
- 新增质量门禁:package.json 结构门禁(重复键/无用依赖检测,#3)、商店元数据本地校验(类目枚举/publisher/icon/engines,#10)、pi 对端版本下界一致性(锁定 vs MIN_SUPPORTED,#13)
- 测试基建:golden 时序交织类剧本(外部修改检测×消息流交织,回放层文件系统面落地,#7)、真实 pi 冒烟通道(本机实跑非 mock,#13)
- 过程资产:缺陷登记索引 #D-01~#D-08 集中化(#5);需求基线 v0.9「外部输入→展示通道」必填口径(#8);交互消费面验证义务入用例规范(#9)
- 追溯:任务单 docs/tasks/TASK-011-ui-revert-feature-batch.md;核验报告 docs/verification/report-t011.md(PASS);Issue #3/#5/#7/#8/#9/#10/#13 闭环,#4/#11/#12 随框架移除前置失效关闭

## 0.1.9 — 流式渲染性能修复：聊天面板长回答卡顿消除（#D-07）

- 修复 v0.1.8 引入的流式渲染性能回退（#D-07/R-05，Issue #6）：新 UI 在流式输出期间对每帧全量重渲 Markdown，长回答（尤其中后段）明显卡顿、会话越长越明显。现改为流式期间通知合批 ≤1次/300ms，终态（消息完成/运行结束/中止）立即呈现——修复后流式通知频率由 ≤60次/秒降至约 3.3次/秒，与旧经典面板相当，长会话不再二次劣化
- 零丢失保证：节流只影响显示时机，全部增量最终可见且终态与逐事件处理完全一致（独立核验 49 项探针断言 + 235 单测/41 集成全绿）；空闲期用户交互与就绪回放仍即时响应（零空闲延迟）
- 追溯：缺陷单 #D-07、Issue #6、任务单 docs/tasks/TASK-010-r05-stream-perf-fix.md、核验报告 docs/verification/report-ea0d0e51.md（螺旋上升循环 v1.2 发现回流）

## 0.1.8 — 新 UI 转正：assistant-ui 聊天面板全面接管（TASK-009 切换批次）

- 聊天面板切换为 assistant-ui（React）新实现并转正为默认面板（沿用 viewType `sdysyhj.chatView` 与 Open Chat 命令，用户无感切换）；功能全量等价迁移，用户可见行为零回退：流式对话、Markdown 渲染与代码高亮（highlight.js 常用语言集，集外语言纯代码展示）、thinking 折叠、工具调用卡片（状态/参数摘要/可展开输入输出/大输出截断与「复制全部」）、中止运行、运行中 steer / follow-up 插话、错误展示与状态栏、`@` 文件引用、`/` 命令补全菜单、底部模型选择器与上下文用量行、会话管理（历史/切换/重命名/外部修改提示）
- 视觉规范不变（FR-CHAT-10 维持既有口径）：内容列 960px 居中、输入框圆角 8px、发送按钮图标化（可访问性名称「发送」）、用户消息右侧气泡 / 助手消息左对齐无气泡、HH:mm 时间戳替代角色标记；用户消息单条展示语义保持（FR-CHAT-11：发送/回声/终稿各判定时点恒一条，历史重放不重复）
- 旧面板保留为「Chat (Classic)」可经命令 Open Chat (Classic) 切换回（行为冻结的回退载体，一个版本周期后移除）；0.1.7 的实验面板（Open Chat (Lab) / 聊天（实验））已随本批次移除，「实验/Lab」命名清零
- 性能与安全面：webview 产物约 1.0 MB（预算 4 MiB）、宿主 bundle 净减约 355 KB（移除旧实验桥接依赖链）；strict CSP（default-src 'none'，无 unsafe-eval/unsafe-inline，zod jitless）；新增依赖全部精确版本锁定，代码高亮仅 DOMPurify 消毒后注入（防 XSS）
- 核验：report-19588eb PASS（R9，产品缺陷 0；32 项自动判定 + 4 项真机项自动兜底全过，含消费端真实 runtime 端到端验证与双面板行为一致快照）

## 0.1.7 — 实验面板：assistant-ui 迁移试点阶段①（TASK-009 / FR-AUI-01~06）

- 新增独立实验性聊天面板「聊天（实验）」：命令面板搜索 Open Chat (Lab) 打开（Activity Bar 侧边栏第二视图位，不替换默认聊天面板）；基于 assistant-ui（React）验证 UI 层迁移可行性，**默认聊天面板行为零变更**（本版为实验性质，阶段①不切默认面板）
- 面板内含路线 A（fetch-bridge，官方 fetch 桥接）/ 路线 B（ExternalStoreRuntime，复用既有消息协议）双切片，可随时切换对比，互不干扰
- 以真实 pi 事件序列录制的 golden fixture 回放驱动验收（离线可重现，不依赖真实模型/网络）；含 XSS 探针文本保真与请求中止链路验证
- VS Code 主题映射（--vscode-* 变量）：浅色/深色主题正文与气泡对比度实测 ≥4.5:1（WCAG AA）
- 依赖安全面：9 项新增依赖全部精确版本锁定；实验面板 strict CSP（无 unsafe-eval/unsafe-inline，zod jitless 模式）；webview 产物 1.1 MiB（预算 3 MiB）、宿主增量 0.35 MiB（预算 1 MiB）、默认面板依赖图无 React 污染
- 核验：report-f7a3518 PASS（15 项自动判定全过 + 6 项真机 checklist 兜底全过）

## 0.1.6 — 用户消息重复气泡修复 + 协议 golden fixture（TASK-008 / FR-CHAT-11）

- 修复发送消息后出现两条相同气泡记录的缺陷（FR-CHAT-11）：pi 对用户 prompt 必回发 user 确认回声，插件自己的乐观展示与回声终稿各持不同消息 id 无法对账，导致同一消息被渲染两次；现发送后即时单条展示，回声到达后原条目就地更新，全程恰好一条
- 修复面板重开 / 会话切换后的历史重放中用户消息重复出现的问题（历史数据源同一缺陷同源修复）
- pi 改写发送文本（如 slash 命令 / prompt 模板展开）时，展示文本以 pi 实际处理文本为准单条就地更新，不再与发送原文分叉
- 运行中 steer / follow-up 插话消息同样恰好展示一条：乱序注入（steer 后发先投、follow-up 先发后投）时各归各位、不错换；中止后仍排队的插话在下次发送后继续投递且不重复
- 新增协议级 golden fixture 兑底（真实 pi 事件序列录制入库 + 回放测试）：防止 mock 失真导致同类缺陷再次穿透验证（维护命令 `npm run record:golden`）
- 核验：report-d25d689 PASS（独立核验全过；含并行负载稳定性抽查）

## 0.1.5 — 发布修复：Marketplace 类目回归（#D-05）

- 修复 Marketplace 发布失败（#D-05，TASK-007）：v0.1.4 商店元数据把 categories 写为 `Chatbots`（en-us 类目枚举外非法值），导致发版流水线通道①（Marketplace）被拒退出——改为合法类目 `Chat`（现：AI / Chat / Other）；通道②（GitHub Release）不受影响，v0.1.4 安装包仍可从 Release 页获取
- 无代码变更：与 v0.1.4 代码完全一致，仅包清单与文档；全量自测由发版 CI 门禁重跑

## 0.1.4 — TODO 批次二：聊天面板改版与功能补缺（FR-CHAT-10 / FR-CMD-03 / FR-MOD-04）

- 面板视觉改版（FR-CHAT-10）：内容列居中（最大宽度 960px）、输入框圆角、发送按钮图标化；用户消息右侧气泡、助手消息左侧平铺，以时间戳（HH:mm）替代角色标记
- `/` 命令补全（FR-CMD-03，原二期提前转正）：输入 `/` 弹出命令菜单（扩展命令 / prompt 模板 / skills），支持实时过滤（名称与描述、大小写不敏感）、键盘导航、选中插入且不误发送
- 底部模型选择器（FR-MOD-01/03 第三入口）：常显当前模型、点击即选，与状态栏/命令面板三入口等价
- 底部上下文用量（FR-MOD-04）：显示最近一条助手消息的 token 用量及占上下文窗口百分比，随消息实时刷新
- 移除输入区"添加文件"按钮（FR-FILE-02 修订）：`@` 选择器为唯一文件引用入口
- 核验：report-0791106（TC-053~061 全过；独立断言 126 项；压力 5/5）

## 0.1.3 — TODO 批次：工具卡状态修复 + 流式自动跟随（FR-CHAT-09）

- 修复工具调用卡片状态恒“进行中”（#D-04，FR-CHAT-04）：助手消息定稿后到达的工具执行结果现在能正确更新卡片为“成功/失败”（此前直播路径必现丢失更新，重开面板才恢复正确）
- 新增流式输出自动跟随（FR-CHAT-09，基线 v0.3）：模型回答时默认自动滚动跟随最新内容；向上滚动离开底部（>40px）即停止跟随、尊重用户意图；滚回底部自动恢复；新一轮回答开始时重新默认跟随；不持久化、空闲时不自动滚动
- 用例：TC-047~052（用例基线 v0.3）；核验 report-13da513（全 TC 自动判定 PASS，含负对照与压力 5/5）

## 0.1.2 — 缺陷修复批次（Issue #2）

- 修复扩展错误提示噪音（#D-03，Issue #2）：pi 上游扩展系统的 `extension_error` 通知不再以持久错误卡片占用聊天区，改为非阻断 toast（60 秒同错误去重），并透出扩展路径与错误首行，完整字段（扩展路径/事件/错误）写入 Output「Sdysyhj」日志；删除误导性提示文案
- 根因说明：该错误文本源于 pi 运行时扩展系统在会话替换后的 stale-ctx 检测（上游），非本插件缺陷；本版仅治理展示通道与信息完整性（需求基线 v0.2.3 澄清 #14）
- 核验：`docs/verification/report-95cb259.md`（hotfix 范围 PASS；独立重放 23/23；压力抽查 5×31/31）

## 0.1.1 — 缺陷修复批次（Issue #1）

- 修复会话外部修改检测误报（#D-01，Issue #1）：发送第二条消息时，插件自身 pi 子进程的合法写入被误判为"会话在插件之外被修改"并遭拦截——改为本端写入三重豁免：`entry_appended` 事件即时同步基线、运行中（starting/streaming）挂起检测只吸收不报警、回空闲恢复并重置基线
- 修复全新会话外部修改检测失效（#D-02，漏报方向）：首轮结束后补学会话文件路径，恢复跟踪与检出能力
- 核验：`docs/verification/report-e084223.md`（hotfix 范围 PASS；含预修复提交阴性对照双臂验证；压测 6/6）

## 0.1.0 — MVP

首个可用版本（对应 docs/requirements.md v0.2）：

- 聊天：流式对话、Markdown 渲染（高亮 + 消毒）、thinking 折叠、工具调用卡片（状态/展开/大输出截断+复制全部）、中止、steer/follow-up 插话、错误展示、状态栏（模型/thinking/运行状态/会话名）
- 会话：新建、历史列表、切换恢复（含压缩状态）、命名、单会话工作模式、外部修改检测提示
- 文件：工作区绑定（多根取第一个）、@file 引用、右键"发送到 Pi"
- 模型：切换模型 / thinking 等级，随会话持久
- 命令面板：Open Chat / New Session / Abort / Show Session History / Report Issue 等；Output Channel 日志（脱敏）
- pi 运行时来源：PATH 优先 / 内置运行时回退 / 显式指定（含可行动错误指引）
- 稳定性：子进程崩溃自动重启一次并提示；插件停用强制回收子进程

二期规划见 docs/requirements.md §5（Diff & Apply、图片粘贴、多会话并行、slash 补全、MCP UI 等）。
