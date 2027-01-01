// 宿主 ↔ Webview 消息协议（判别联合）与共享 UI 模型。
// 宿主（PiBridge/ChatPanel）与 webview 均只依赖此文件的类型与纯函数，不含 vscode 导入。

/** 工具调用卡片的执行状态 */
export type ToolCallStatus = "running" | "success" | "error" | "aborted";

/** UI 内容块：thinking / 正文 / 工具调用卡片 */
export type UiBlock =
  | { type: "text"; text: string }
  | { type: "thinking"; text: string }
  | {
      type: "toolcall";
      /** 工具调用 id（与 toolResult 关联） */
      id: string;
      /** 工具名 */
      tool: string;
      /** 完整入参 JSON（字符串化） */
      args: string;
      /** 单行关键参数摘要 */
      summary: string;
      status: ToolCallStatus;
      /** 输出文本（已按 tailLines 截断保留尾部；全量由宿主缓存） */
      output: string;
      outputTruncated: boolean;
    };

export interface UiMessage {
  id: string;
  role: "user" | "assistant";
  blocks: UiBlock[];
  timestamp: number;
  /** 中止标记（中止后历史保留） */
  aborted?: boolean;
  errorMessage?: string;
  /** Issue #184（批 O1）：工具中间轮标记（agent 循环 stopReason=toolUse——pi-ai StopReason
   *  枚举，翻译单点 = PiBridge.buildUiMessage）。消费面 = MessageView.finalize 的 is-settling
   *  完成收束线挂载判据：工具中间轮不挂收束线（#159「回复完成收束」run 粒度语义的消息粒度
   *  落点修正——agent 循环一消息一工具形态下每消息 finalize 曾误挂「会话结束」线）；终轮
   *  （stop/length/error/aborted）照挂。可选字段缺省 = 终轮/历史旧宿主零携带（挂载判据不受
   *  影响）。协议成员扩字段先例 = config.locale/reduceMotion/prompt.imagePaths——非新 union
   *  成员（批 O1 写域扩容裁决 2026-12-28 supervisor 会话在案，仅服务 #184 交付面）。 */
  toolTurn?: boolean;
}

/**
 * Issue #144（批 M3a）：渲染事件泵诊断计数面（webview 内建计数器打包上报；字段零可选——
 * 宿主侧日志完整留痕）。计数为会话累计值（不随上报重置）；慢帧/卡顿口径 = 帧回调间隔
 * （可见窗口内采样，隐藏期不计——后台 rAF 挂起非卡顿）。 */
export interface RenderDiagnosticsCounters {
  /** 同目标 delta 合并次数（同文本块连续 delta 原地合一条 / 同工具卡 partial 尾项覆盖）。 */
  mergedDeltas: number;
  /** 队列深度峰值（入队时点采样）。 */
  maxQueueDepth: number;
  /** rAF 帧回调排干次数。 */
  rafDrains: number;
  /** 125ms 具底定时器排干次数（rAF 被长任务阻塞时的保底推进）。 */
  fallbackDrains: number;
  /** 慢帧计数（帧间隔 ≥ 100ms）。 */
  slowFrames: number;
  /** 卡顿计数（帧间隔 ≥ 2s）。 */
  stalls: number;
}

/** 运行状态（FR-CHAT-08） */
export type RunState = "idle" | "starting" | "streaming" | "aborted" | "error";

/** `/` 命令菜单项（FR-CMD-03；名称不含前导 `/`，源自 pi get_commands） */
export interface SlashCommandInfo {
  name: string;
  description?: string;
  source?: string;
}

/** 底部模型选择器列表项（FR-MOD-01③；ModelInfo 的可序列化子集） */
export interface ModelSummary {
  id: string;
  provider: string;
  name?: string;
  reasoning?: boolean;
  /** Issue #78：上下文窗口（pi Model.contextWindow；缺省 = 未知 → 菜单行 chip 静默不渲染） */
  contextWindow?: number;
  /** Issue #78：输入单价（pi Model.cost.input，每百万 tokens USD；缺省不渲染） */
  costInput?: number;
  /** Issue #78：输出单价（pi Model.cost.output，每百万 tokens USD；缺省不渲染） */
  costOutput?: number;
  /** Issue #78：输入模态（pi Model.input；含 "image" 即多模态 → 图片 chip + 搜索域命中） */
  inputs?: string[];
}

/**
 * Issue #79：最近一条助手消息的全量 Usage 明细（captureUsage 全量捕获的可序列化面）。
 * 四维 token 计数为捕获门槛（pi 全量上报方成卡）；费用三维可选（pi Usage.cost 缺省 = 无费用面）。
 */
export interface UsageBreakdown {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
  /** 输入费用（pi Usage.cost.input） */
  costInput?: number;
  /** 输出费用（pi Usage.cost.output） */
  costOutput?: number;
  /** 费用总额（pi Usage.cost.total；信息卡「费用」行取值面） */
  costTotal?: number;
}

/**
 * 会话侧栏条目（Issue #53 阶段四；SessionSummary 的可序列化展示子集）。
 * 数据源 = pi 原生会话存储 listSessions（FR-SESS-02，零新建存储）；path 为切换通道载荷
 * （宿主路由 bridge.switchSession，与 QuickPick 同一 RPC/#46 防重入通道）。
 */
export interface SessionSidebarItem {
  id: string;
  path: string;
  title: string;
  modifiedAt: number;
  messageCount: number;
  /** Issue #208（批 P13）：步骤预览行文本（该会话最后一条用户消息截断——宿主侧尾读供给；
   *  无 user 消息/读失败降级省略。字段级增量：union 成员计数不变[protocol-members 门禁]，
   *  config.locale 成员扩字段先例同族）。 */
  stepPreview?: string;
}

// ---------- Issue #59：内置设置屏（settings 读写协议恰四条新成员 + 共享类型） ----------

/** Issue #59：设置写入作用域（VS Code 配置作用域的可序列化子集；作用域路由三规则见任务单 TASK-036）。 */
export type SettingsScope = "global" | "workspace";

/** Issue #59：设置项值的类型面（panel.json 声明类型同源：enum/string/number/数组）。
 *  批 M5（#172）：增补 boolean（promptSuggestions 开关——panel.json type:boolean 声明同源；
 *  联合扩容向后兼容，宿主读写面零语义变化）。 */
export type SettingsValue = string | number | string[] | boolean;

/**
 * Issue #59：设置屏单行状态（宿主单源快照子集；sdysyhj.* 配置键去前缀单名）。
 * 读写即时生效闭环：写入后宿主重读回推 settings_state，行显示值 = 回读生效值（非乐观本地值）。
 */
export interface SettingsItemState {
  /** 配置键（如 "piRuntime"；update_setting 同键口径） */
  key: string;
  /** 生效值（作用域路由三规则①解析链：workspace > global > 声明默认；与 VS Code 原生设置 UI 同源显示原值，非法值不在读取面归一——消费面 readConfig 独立兑底） */
  value: SettingsValue | undefined;
  /** 生效值来源作用域（"default" = 两侧均未显式设置） */
  effectiveScope: "global" | "workspace" | "default";
  /** 全局侧已存值（未显式设置 = undefined；双轨同源展示面） */
  globalValue: SettingsValue | undefined;
  /** 工作区侧已存值（未显式设置/无工作区 = undefined） */
  workspaceValue: SettingsValue | undefined;
}

/** 宿主 → Webview */
/**
 * Issue #201（批 P8·阶段二·架构 A）：消息路由字段——HostToWebview 全量成员可选携带
 * `sessionId`（来源会话：桥事件转发时 = 池活动指针会话键；session_reset 成员自带必填
 * sessionId 载荷[新会话键承接]，与路由字段同字段同义不重复声明）。缺省 = 非会话作用域
 * 或活动会话（向下兼容：旧消息零破坏——单会话场景宿主/webview 双侧缺省路径零变化）。
 * 形态定夺留痕（Issue 正文两选一）：**成员扩字段**（本形态，先例 = config.locale/
 * reduceMotion/prompt.imagePaths——非新 union 成员；envelope 包层弃用：全量消息
 * 收发面[post/handleWebviewMessage/单测断言]逐点解包改造且新旧双轨兼容面大，扩字段
 * 对旧消费方零破坏[未知字段忽略]）。
 * 运行时携带面：会话作用域消息（池形态桥事件转发帧 + session_activity 聚合帧）；
 * 面板全局面（config/settings/sessions_list/error/toast 等）字段在位值缺省——无单一
 * 会话归属，#202 视图域承接时按需补携。协议成员计数锁面：test/unit/protocol-members-
 * batchP8.test.ts 字面 pin（验收 ③——python 亲数留痕任务单 §0）。
 */
export type HostToWebview =
  | {
      kind: "config";
      sessionId?: string;
      tailLines: number;
      sendMode: "steer" | "followUp";
      workspaceLabel: string;
      pasteBadgeThreshold?: number;
      /** Issue #58 B-⑨ 预置 pin（阶段三 pasteBadgeThreshold 载荷扩展示先例，config 成员扩字段非新 union 成员）。
       * 格式 = 「provider/modelId」字符串数组；旧宿主不发 → webview 缺省空数组 = 无置顶分组。 */
      pinnedModels?: string[];
      /** Issue #106：界面字号基号（px，合法域 12~18；null/缺省 = 继承 VS Code 默认）。
       * 载荷扩字段先例 = pasteBadgeThreshold/pinnedModels（成员扩字段非新 union 成员，
       * 旧宿主不发字段 → webview 继承态零动作；webview 收值即 documentElement 行内
       * 覆写 --sd-font-size 运行时热更）。 */
      fontSize?: number | null;
      /** Issue #106：代码/等宽文本字号基号（px，合法域 10~16；null/缺省 = 继承界面字阶 md 档）。 */
      monospaceFontSize?: number | null;
      /** Issue #162（批 M4）：VS Code 界面语言（vscode.env.language 原串，如 "zh-cn"/"en"）。
       * webview 侧归一：en* → en 包，其余/缺省 → zh-CN 缺省包（旧宿主不发 = 中文缺省零漂移）。
       * 成员扩字段先例 = fontSize/monospaceFontSize（非新 union 成员）。
       * 宿主侧推送点（chatPanel.ts pushWebviewConfig 携 vscode.env.language）为移交承接面，
       * 登记于 docs/tasks/TASK-078-batchM4-polish.md §0（写域边界非产品取舍，TASK-077 §0 先例）。 */
      locale?: string;
      /** Issue #157（批 M4）：宿主动效开关（workbench.reduceMotion === "on" → true；
       * "auto"/"off"/缺省 = false——OS 偏好层（prefers-reduced-motion 正向查询）单独生效）。
       * webview 侧 true = 全动效熄（body.sd-motion-off）+ 切换瞬间在播动效直跳终态。
       * 成员扩字段先例同上；宿主侧推送点同为本批移交承接面（任务单 §0 登记）。 */
      reduceMotion?: boolean;
      /** Issue #168（批 M5）：光标形态（line/underline/block；缺省 line）。
       * 成员扩字段先例 = locale/reduceMotion（非新 union 成员）；webview 侧 caret-shape
       * 原生优先（CSS.supports 检测，纯 CSS 消费）+ 自绘兜底（webview/render/caret.ts）。
       * 宿主侧推送点（chatPanel.ts pushWebviewConfig 携 sdysyhj.caretStyle）为移交承接面，
       * 登记于 docs/tasks/TASK-079-batchM5-input.md §0（写域边界非产品取舍，TASK-078 §0 先例）。 */
      caretStyle?: string;
      /** Issue #168（批 M5）：光标闪烁速度（none/slow/medium/fast；缺省 medium；none = 静态）。
       * 自绘路径动画时长分档消费（styles.css 批 M5 光标节）。宿主侧推送点同 caretStyle。 */
      caretBlinkSpeed?: string;
      /** Issue #170（批 M5）：发送键位（enter/shiftEnter/ctrlEnter；缺省 enter = 既有语义）。
       * IME isComposing 守卫全路径保持（既有口径零触碰）。宿主侧推送点同上（§0 移交承接面）。 */
      sendKeybinding?: string;
      /** Issue #170（批 M5）：插话键位（auto/enter/shiftEnter/ctrlEnter；缺省 auto = 跟随发送键位）。
       * running 态以该组合发送（mode 走 sendMode 默认）；auto = 与 sendKeybinding 同组合。 */
      steerKeybinding?: string;
      /** Issue #172（批 M5）：空态 ghost 后续提示开关（sdysyhj.chat.promptSuggestions；缺省 false =
       * 不发起 LLM 请求——主动消耗 token 的功能 opt-in，研发定夺留痕任务单 §0）。
       * 语言 = webview 当前 locale（d() 单源）；模型 = 当前会话模型（宿主侧裁决，§0 移交留痕）。 */
      promptSuggestions?: boolean;
    }
  | { kind: "session_reset"; sessionId: string; name: string }
  | {
      kind: "history_loaded";
      sessionId?: string;
      messages: UiMessage[];
    }
  | {
      kind: "user_message";
      sessionId?: string;
      id: string;
      text: string;
    }
  | {
      kind: "stream_start";
      sessionId?: string;
      messageId: string;
    }
  | {
      kind: "text_delta";
      sessionId?: string;
      messageId: string;
      index: number;
      delta: string;
    }
  | {
      kind: "thinking_delta";
      sessionId?: string;
      messageId: string;
      index: number;
      delta: string;
    }
  | {
      /** Issue #194（批 P4）：思考块流式结束信号（pi AssistantMessageEvent thinking_end 翻译
       *  转发——piBridge 翻译单点;text_end 为 pi 侧同族块终界事件，本成员为 HostToWebview
       *  流式事件族**新 union 成员**（thinking_delta 邻位;新成员先例 = set_model_failed/
       *  settings 域多例），协议扩容声明登记任务单 TASK-091 §0。消费面 = webview
       *  ThinkingBlockView 提前定格（计时停表 +「思考了 N 秒」常驻）+ #181 展开态自动收回
       *  提前兑现——主受益窗 = 思考后接工具执行的数分钟空窗（原定格全挂 message_final 终稿面）。
       *  message_final 终稿路径幂等兜底（thinking_end 丢失/旧宿主不发 → 零回退，原语义保持）;
       *  历史重放零影响（无流式时源不触发）。载荷 = 流式定位对（messageId + 块 index）。 */
      kind: "thinking_end";
      sessionId?: string;
      messageId: string;
      index: number;
    }
  | {
      kind: "toolcall_start";
      sessionId?: string;
      messageId: string;
      index: number;
      id: string;
      tool: string;
      args: string;
      summary: string;
    }
  | {
      kind: "toolcall_delta";
      sessionId?: string;
      messageId: string;
      index: number;
      delta: string;
    }
  | {
      kind: "toolcall_status";
      sessionId?: string;
      messageId: string;
      toolCallId: string;
      status: ToolCallStatus;
      summary?: string;
      output?: string;
      outputTruncated?: boolean;
    }
  | {
      kind: "message_final";
      sessionId?: string;
      messageId: string;
      message: UiMessage;
    }
  | {
      kind: "run_state";
      sessionId?: string;
      state: RunState;
      detail?: string;
    }
  | {
      /** Issue #216：模型名称/provider 可选字段（字段级增量——union 成员零变化，#201/
       *  #208 成员扩字段先例口径；协议成员计数门禁保持 34/30）。name 与 models_list 的
       *  ModelSummary.name 同源（pi Model.name；供给链 = piBridge get_state 权威腿 +
       *  models_list 查表腿）；缺省 = 名称未知 → 消费面展示回退链 id 口径（不虚构）。 */
      kind: "model_info";
      sessionId?: string;
      model: string;
      thinkingLevel: string;
      sessionName: string;
      /** 模型名称（如「Model X5.3 · Route · Relay」——展示面取首段） */
      name?: string;
      /** 模型 provider（get_state model.provider 与 models_list 同源字段） */
      provider?: string;
    }
  | {
      /** Issue #135：set_model 失败回滚通道（模型切换乐观更新的失败回执）。新增 union 成员
       *  经总调度裁决入任务单 TASK-075 §0；成员形态 = Issue 正文权威口径 {provider, modelId}
       *  + 可选 detail（研发定夺留痕：携宿主错误详情入 toast 文案族，可行动性保持；失败不
       *  经 guard error 卡——回执通道自带失败面，#132 双错误面去重同构）。webview 收到 →
       *  回滚乐观态 + toast（文案沿用既有「切换模型失败」族）。 */
      kind: "set_model_failed";
      sessionId?: string;
      /** 失败的切换目标 provider（与 set_model 同源字段） */
      provider: string;
      /** 失败的切换目标模型 id */
      modelId: string;
      /** 切换失败错误详情（宿主错误原文；缺省不携带 → webview 纯回滚提示） */
      detail?: string;
    }
  | {
      kind: "session_name";
      sessionId?: string;
      name: string;
    }
  | {
      kind: "error";
      sessionId?: string;
      message: string;
      hint?: string;
    }
  | {
      kind: "toast";
      sessionId?: string;
      text: string;
    }
  | {
      kind: "external_change";
      sessionId?: string;
      detail: string;
    }
  | {
      kind: "file_ref";
      sessionId?: string;
      path: string;
      /** Issue #76：source="drop" = 拖拽投放回发面（仅入 att-chip，去重复用；免行内光标插入——
       * 拖放无光标选择语义）。缺省 = @ 选择面（chip + 光标插入，Issue #53 阶段三既有行为）。
       * 可选字段扩展先例 = config 成员 pinnedModels（成员扩字段非新 union 成员）。 */
      source?: "drop";
    }
  | {
      kind: "input_prefill";
      sessionId?: string;
      text: string;
    }
  | {
      kind: "commands";
      sessionId?: string;
      commands: SlashCommandInfo[];
    }
  | {
      kind: "models_list";
      sessionId?: string;
      models: ModelSummary[];
    }
  | {
      /** Issue #132：set_model_pin 回执（requestId 关联往返；协议扩容经总调度裁决 2026-12-26，
       * 成员形态 = Issue 正文权威口径——新增 union 成员先例见 settings/shell 域多例，
       * 字段清单登记于任务单 TASK-074 §0）。ok=true 携更新后全量权威 pinnedModels
       * （webview 即时对账收敛）；ok=false 零写入（webview 按失败回滚 + toast，30s 超时兑底）。 */
      kind: "model_pin_result";
      sessionId?: string;
      /** 关联的 set_model_pin.requestId（回执对账键） */
      requestId: string;
      /** 写入结果（false = 校验失败/配置写入失败，零存储变更） */
      ok: boolean;
      /** 更新后全量置顶引用（「provider/modelId」数组；ok=false 缺省不携带） */
      pinnedModels?: string[];
    }
  /** Issue #79（成员扩字段非新 union 成员，先例 = config.pinnedModels/file_ref.source）：
   * 最近一条助手消息的全量 Usage 明细（captureUsage 全量捕获）；缺省 = 旧宿主/无四维快照 →
   * 信息卡明细行静默不渲染（标题行/计量表面不受影响）。 */
  | {
      kind: "usage_info";
      sessionId?: string;
      totalTokens: number | null;
      contextWindow: number | null;
      usage?: UsageBreakdown;
    }
  | {
      kind: "sessions_list";
      sessionId?: string;
      sessions: SessionSidebarItem[];
      activeSessionId: string | null;
    }
  | {
      /** Issue #201（批 P8·阶段二）：非活动会话事件聚合快照（侧栏运行态数据面——Issue 正文
       *  「非活动会话事件聚合为侧栏运行态快照（不推全量消息流——带宽纪律）」）。全量替换
       *  帧（非增量）：池内全部非活动会话逐条聚合态（state/messageCount 自池内实例内存权威
       *  快照读——getRunState/getUiMessages 零 RPC）；帧内容零变化零推送（宿主侧去重）。
       *  形态定夺留痕（三选一）：①本形态——独立 union 成员：聚合快照（池内存量实时态）与
       *  sessions_list（磁盘目录扫描态）数据源与推送节奏不同源，独立成员防两数据源混帧耦合；
       *  ②sessions_list 成员扩字段（弃——目录扫描与池内存量推送节奏不同源，混帧耦合）；
       *  ③envelope 包层（弃——消息形态已定夺成员扩字段，包层双轨）。消费面 = #202 侧栏
       *  运行态 UI 渲染（本批零预埋——webview 未知成员静默忽略）。新增 union 成员先例 =
       *  settings 域多例/shell_result/thinking_end（协议扩容声明登记任务单 TASK-096 §0）。 */
      kind: "session_activity";
      sessionId?: string;
      /** 池内全部非活动会话聚合态（不含活动会话——活动态经既有消息族直达）。 */
      sessions: Array<{
        /** 池主键会话 id（动作路由目标同源口径）。 */
        sessionId: string;
        /** 该会话当前运行态（run_state 同族枚举）。 */
        state: RunState;
        /** 该会话消息数（实例内存权威快照——侧栏未读感度量的数据基）。 */
        messageCount: number;
      }>;
    }
  | {
      /** Issue #59：设置屏读取响应（open_settings/request_settings → 回推权威快照；
       * 到达即屏内值/作用域标注收敛——写入后亦经本成员回读闭环（读写即时生效））。 */
      kind: "settings_state";
      sessionId?: string;
      /** 全部 sdysyhj.* 配置项（现有 7 键；分组呈现由 webview 静态文案表承担） */
      items: SettingsItemState[];
      /** 工作区写入作用域可用（无工作区 = false → 三规则③降级全局，webview 工作区档禁用） */
      workspaceScopeAvailable: boolean;
    }
  | {
      /** Issue #60：thinkingDefault 实拉 combobox 选项面（request_thinking_levels 的响应；
       * pi get_available_thinking_levels 同源实拉——与状态栏/命令面板 thinking 选择器同一数据面）。
       * 未就绪/空 = 空数组：webview combobox 建议面缺席，自由输入不阻塞（thinkingDefault 本为自由字符串）。 */
      kind: "thinking_levels";
      sessionId?: string;
      /** pi 侧可用 thinking 等级列表（combobox datalist 建议面渲染源） */
      levels: string[];
    }
  | {
      /** Issue #60：piPath 浏览选择结果（browse_setting_path 的响应）。取消 = path:null（零写入——
       * 提交由 webview 收到非空路径后走既有 update_setting 通道，作用域路由三规则零新增语义）。 */
      kind: "settings_path_picked";
      sessionId?: string;
      /** 浏览发起的设置键（当前唯一 = piPath；与 browse_setting_path.key 同口径） */
      key: string;
      /** 选中的绝对路径（fsPath）；用户取消 = null */
      path: string | null;
    }
  | {
      /** Issue #58 C-⑩：shell 直通执行结果（宿主 child_process 直跑回发；不入 pi 会话存储）。 */
      kind: "shell_result";
      sessionId?: string;
      /** 执行 id（宿主单源序号；webview 输出卡关联键） */
      id: string;
      /** 执行的命令原文（已去 ! 前缀） */
      command: string;
      /** 进程退出码（超时/无法启动 = null） */
      exitCode: number | null;
      /** stdout+stderr 合流输出（已按 outputTailLines 语义截断保留尾部） */
      output: string;
      outputTruncated: boolean;
      /** 执行时长（ms） */
      durationMs: number;
      /** 超时保护触发（30s 上限 SIGTERM 终止） */
      timedOut: boolean;
      /** 执行时「随下一条消息发送」开关态回显（run_shell.includeInContext 原值；卡片初始待附加态依据） */
      includeInContext: boolean;
    }
  | {
      /** Issue #76：@ 文件补全列表供给（file_list_request 响应 + 宿主 visibleTextEditors
       *  变更增量重推——单消息承载双组，渐进过滤在 webview 本地重算，首帧全量一次拉取）。
       *  open = 打开的编辑器（工作区内相对路径，去重）；workspace = findFiles 既有口径
       *  （排除 node_modules/.git/out/dist，上限 2000——原 QuickPick showFilePicker 同源迁移）。 */
      kind: "file_list";
      sessionId?: string;
      /** 「打开」组：visibleTextEditors 工作区内文件（宿主增量推送数据源） */
      open: string[];
      /** 「工作区」组：findFiles 全量（宿主增量重推时随帧重取） */
      workspace: string[];
    }
  | {
      /** Issue #171（批 M5）：图片粘贴暂存回发（attach_image 的响应）——宿主暂存路径随发；
       * webview 以 path 建 chip（缩略图 + imagePaths 组帧）；requestId 不匹配（超时/陈旧）
       * 丢弃。vision 模型检测消费面 = webview（models_list.inputs 含 image 判定 + 引导 toast）。 */
      kind: "image_ref";
      sessionId?: string;
      /** 关联的 attach_image.requestId（回执对账键） */
      requestId: string;
      /** 宿主暂存图片的绝对路径（发送链路 prompt.imagePaths 成员载荷） */
      path: string;
      /** 展示名（attach_image.name 透传或宿主定名） */
      name: string;
    }
  | {
      /** Issue #172（批 M5）：空态后续提示回发（request_prompt_suggestion 的响应）。
     * text 缺省/空 = 失败或无建议（webview 静默清生成态零噪音）；requestId 不匹配丢弃。 */
      kind: "prompt_suggestion";
      sessionId?: string;
      /** 关联的 request_prompt_suggestion.requestId */
      requestId: number;
      /** 建议文本（缺省/空 = 失败静默） */
      text?: string;
    };

/**
 * Issue #201（批 P8·阶段二·架构 A）：消息路由字段——WebviewToHost 全量成员可选携带
 * `sessionId`（动作路由目标会话：携带且池内命中 → 该实例收本动作[含非活动——「可对非
 * 活动会话发起动作」]；缺省 = 活动会话[向下兼容]；池内未命中 → 回退活动实例[陈旧引用
 * 兑底，宿主日志留痕]；单实例形态恒单桥零效果）。成员扩字段形态定夺/运行时携带面与
 * HostToWebview 首注同源（webview 侧构造面 = 动作消息族最小接线——见
 * webview/main/sessionRoute.ts；非动作消息字段在位值缺省）。
 */
export type WebviewToHost =
  | {
      kind: "ready";
      sessionId?: string;
    }
  | {
      kind: "prompt";
      /** Issue #201（批 P8·阶段二）：动作路由目标会话 id（可选——缺省 = 宿主侧归活动会话，
       *  向下兼容；携带且池内命中 → 该实例收本动作[含非活动]）。全量消息路由字段成员面
       *  之一（形态定夺见 HostToWebview 首注——成员扩字段非新 union 成员）。 */
      sessionId?: string;
      text: string;
      mode: "auto" | "steer" | "followUp";
      /** Issue #171（批 M5）：
       *  图片附件通道②（发送链路）——已暂存图片的宿主绝对路径集合（attach_image→image_ref
       *  往返取得）；成员扩字段非新 union 成员（config.pinnedModels 先例），旧宿主忽略零兼容风险。
       *  vision 判定降级提示在 webview 发送分派点（非 vision 模型 toast 引导，消息照发——
       *  消费裁决留宿主侧，§0 移交留痕）。 */
      imagePaths?: string[];
    }
  | {
      kind: "abort";
      sessionId?: string;
    }
  | {
      kind: "open_history";
      sessionId?: string;
    }
  | {
      kind: "new_session";
      sessionId?: string;
    }
  | {
      kind: "switch_model";
      sessionId?: string;
    }
  | {
      kind: "switch_thinking";
      sessionId?: string;
    }
  | {
      kind: "rename_session";
      sessionId?: string;
    }
  | {
      /** Issue #76：@ 文件补全首帧全量拉取（每 webview 会话恰一次；渐进过滤本地承担）。
       *  协议改造追加式恰两条新成员之一（另一 = HostToWebview file_list）。 */
      kind: "file_list_request";
      sessionId?: string;
    }
  | {
      /** Issue #76：insert_file_ref 语义收编（实现侧裁决：兼容一版，留痕任务单 §1）——
       *  原「请求宿主弹 QuickPick」语义随 showFilePicker 退役（@ 触发改开 #file-menu 行内
       *  弹层，不再经宿主）；本成员现承载 = 拖拽投放跨源路径上报（宿主解析：工作区内 →
       *  file_ref(source:"drop") 相对路径回发；工作区外 → toast）。旧 webview 无 path
       *  形态宿主运行时零动作（兼容一版兑底，chatPanel 路由面判别）。 */
      kind: "insert_file_ref";
      sessionId?: string;
      /** 拖入文件的路径形态文本（Electron File.path / file:// URI 解析结果 / 绝对路径） */
      path: string;
    }
  | {
      kind: "open_settings";
      sessionId?: string;
    } // Issue #59：语义升级——webview 内置设置屏入口（双轨同源：VS Code 原生设置 UI 保留为存储层，本消息不再跳转系统设置）
  | {
      kind: "request_settings";
      sessionId?: string;
    } // Issue #59：settings 读写协议 ②/④ —— 读取通道（设置屏重开/手动刷新重取快照；① = settings_state 回推）
  | {
      kind: "open_external";
      sessionId?: string;
      url: string;
    }
  | {
      kind: "refresh_session";
      sessionId?: string;
    }
  | {
      kind: "copy_output";
      sessionId?: string;
      toolCallId: string;
    }
  | {
      kind: "request_commands";
      sessionId?: string;
    }
  | {
      kind: "request_models";
      sessionId?: string;
    }
  | {
      kind: "set_model";
      sessionId?: string;
      provider: string;
      modelId: string;
    }
  | {
      /** Issue #132：模型置顶行内管理（菜单内 pin/unpin 钮；协议扩容经总调度裁决
       * 2026-12-26，新增 union 成员 + 字段清单登记于任务单 TASK-074 §0）。
       * 宿主 = 校验 → 更新 sdysyhj.pinnedModels（Global 作用域）→ 回发 model_pin_result
       * + pushWebviewConfig 既有广播；webview 侧乐观更新 + 30s 超时回滚（队列串行派发）。 */
      kind: "set_model_pin";
      sessionId?: string;
      /** 往返对账 id（webview crypto.randomUUID 生成；model_pin_result.requestId 同值回携） */
      requestId: string;
      /** 模型 provider（与 models_list 同源字段） */
      provider: string;
      /** 模型 id */
      modelId: string;
      /** true = 置顶（追加序 = 优先级序末位）；false = 取消置顶 */
      pinned: boolean;
    }
  | {
      kind: "switch_session";
      sessionId?: string;
      sessionPath: string;
    }
  | {
      kind: "request_compact";
      sessionId?: string;
    } // Issue #58 B-⑧：一键压缩入口（协议第三增，阶段四 sessions_list/switch_session 演进先例；恰一条新成员）
  | {
      kind: "update_setting";
      sessionId?: string;
      key: string;
      value: SettingsValue;
      scope: SettingsScope;
    } // Issue #59：settings 读写协议 ③/④ —— 写入通道（作用域路由规则②/③在宿主解析）
  | {
      kind: "reset_setting";
      sessionId?: string;
      key: string;
      scope: SettingsScope;
    } // Issue #59：settings 读写协议 ④/④ —— 删除侧覆写值（更新 update(key, undefined) 语义；settings_state 回推闭环）
  | {
      kind: "request_thinking_levels";
      sessionId?: string;
    } // Issue #60：thinkingDefault 实拉 combobox 选项请求（设置屏进入/刷新时——request_models 每开必拉同口径）
  | {
      kind: "browse_setting_path";
      sessionId?: string;
      key: string;
    } // Issue #60：piPath「浏览…」入口（宿主 vscode.window.showOpenDialog 通道；结果经 settings_path_picked 回发）
  | {
      /** Issue #58 C-⑩：! shell 直通执行入口（宿主 child_process 工作区直跑，不入 pi 子进程）。 */
      kind: "run_shell";
      sessionId?: string;
      /** shell 命令（已去 ! 变身前缀） */
      command: string;
      /** 会话内粘性「不发送给模型」开关态（宿主日志留痕面：输出是否可随消息入上下文） */
      includeInContext: boolean;
    }
  | {
      /** Issue #144（批 M3a）：渲染性能诊断上报（事件泵内建计数器打包回宿主，宿主 logger 留痕
       *  ——默认 debug 级不打扰；新增 union 成员经总调度裁决登记任务单 TASK-076 §0）。
       *  reason = "stall"（卡顿触发上报，10s 节流防刷屏）| "interval"（30s 周期打包上报）；
       *  webview 侧零消费（纯上报通道），旧宿主未知成员静默忽略零兼容性风险。 */
      kind: "render_diagnostics";
      sessionId?: string;
      /** 诊断计数面（会话累计值，字段清单见 RenderDiagnosticsCounters） */
      counters: RenderDiagnosticsCounters;
      /** 上报缘由（stall = 卡顿事件触发 / interval = 周期打包） */
      reason: "interval" | "stall";
    }
  | {
      /** Issue #153（批 M3b）：工作区路径链接点击（markdown 非白名单链接 → data-file-path
       *  可点 span；点击经本消息回宿主打开文件——宿主路由 showTextDocument，写域外
       *  移交留痕任务单 TASK-077 §0；现有 default:break 静默忽略零兼容性风险）。新增 union
       *  成员经派发纪律任务单 §0 声明（render_diagnostics 先例）。 */
      kind: "open_workspace_file";
      sessionId?: string;
      /** 点击的目标路径（markdown href 原文——相对/绝对路径形态，宿主解析工作区根） */
      path: string;
    }
  | {
      /** Issue #171（批 M5）：图片粘贴附件通道①（webview→宿主暂存）——剪贴板图片项 →
       * dataUrl 传输（研发定夺传输形态留痕：base64 dataUrl 经 postMessage 单帧传输，webview
       * 侧不落盘；宿主暂存为临时文件后随 image_ref 回发 path）。requestId 往返对账
       * （set_model_pin 先例）；旧宿主未知成员静默忽略（webview 15s 待兑底静默丢弃）。
       * 新增 union 成员经任务单 §0 声明（open_workspace_file 先例）。 */
      kind: "attach_image";
      sessionId?: string;
      /** 往返对账 id（image_ref.requestId 同值回携；webview 单源序号） */
      requestId: string;
      /** 图片数据（data URL；image/* 剪贴板项 FileReader.readAsDataURL） */
      dataUrl: string;
      /** 建议文件名（剪贴板文件名或缺省 image.png） */
      name: string;
    }
  | {
      /** Issue #172（批 M5）：空态后续提示请求（输入空 + idle 回复结束后 N 秒）——宿主经
       * pi 生成基于最近一轮上下文的续接建议，经 prompt_suggestion 回发；requestId 竞态
       * 丢弃契约（切换会话/新消息/开始输入作废旧请求）。模型 = 当前会话模型（宿主侧
       * 裁决留痕 §0）；失败静默（回发空 text 或不回发——webview 零提示噪音）。
       * 新增 union 成员经任务单 §0 声明。 */
      kind: "request_prompt_suggestion";
      sessionId?: string;
      /** 往返对账 id（prompt_suggestion.requestId 同值回携；不匹配即丢弃） */
      requestId: number;
    };

export function isHostToWebview(msg: unknown): msg is HostToWebview {
  return typeof msg === "object" && msg !== null && typeof (msg as { kind?: unknown }).kind === "string";
}
