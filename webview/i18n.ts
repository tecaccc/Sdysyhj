// Webview 文案 i18n 化（Issue #162，批 M4）：键表 + zh-CN 缺省包 + en 包 + CLDR 复数。
// 分发形态（Issue #162 方案 4）：键表一份 + 语言包按序数组——键表给出键 → 序号映射，
// 语言包为同序字符串数组（entry = 字符串或复数形态记录），随 esbuild webview bundle
// 打入 media/main.js（零 CDN、零运行时拉取——离线纪律保持；media 构建产物不入 git，
// 语言包源文本即入库权威面）。范围分期（Issue #162 方案 5）：首批 = 状态/工具卡/模型菜单/
// 错误域四域；批 M5（#169）收编输入面占位符族（清单留痕 docs/tasks/TASK-079）；余域
// （会话/设置屏等）随批收编——清单留痕 docs/tasks/TASK-078。
// 宿主侧命令标题走 VS Code 标准 nls 机制，不在本模块（Issue #162 边界声明）。
// 语言对齐：宿主经 config 载荷推送 VS Code 界面语言（vscode.env.language，main.ts 消费
// setLocale）；旧宿主不发 → 缺省 zh-CN（既有行为零漂移）。CLDR 复数：zh 恒 other；
// en one/other（count === 1 → one）。

/** 语言包条目：纯文本，或复数形态记录（CLDR 形态键 → 模板；缺形态回退 other）。 */
export type I18nPackEntry = string | Record<string, string>;

/** 键表（按序数组——序号即语言包下标；键名 namespace.key 形态）。 */
const KEY_TABLE = [
  // ---------- 状态域（messages.ts 工具卡状态 + thinking 族——#163/#164 词形面同源） ----------
  "tool.status.running",
  "tool.status.success",
  "tool.status.error",
  "tool.status.aborted",
  "tool.status.stalled",
  "thinking.running",
  "thinking.done",
  "thinking.elapsedLive",
  "thinking.elapsedDone",
  "thinking.chars",
  // ---------- 工具卡域（节标签/复制/折叠展开/聚合组头） ----------
  "tool.section.args",
  "tool.section.output",
  "tool.copyAll",
  "tool.foldExpand",
  "tool.group.thinking",
  "tool.group.expand",
  "tool.group.collapse",
  // ---------- 模型菜单域（加载/空态/置顶/搜索/运行锁定） ----------
  "model.menu.loading",
  "model.menu.none",
  "model.menu.noMatch",
  "model.menu.pinnedGroup",
  "model.menu.unpin",
  "model.menu.searchPlaceholder",
  "model.menu.searchLabel",
  "model.menu.lockedToast",
  "model.menu.lockedNote",
  "model.menu.pinTimeout",
  "model.menu.pinFailed",
  "model.menu.imageChip",
  "model.menu.imageAccepts",
  // ---------- 模型菜单域 批 O2 增量（#179 行聚焦/id 段 + #183 U-12-2 收编 + U-12-4 容器契约） ----------
  "model.menu.listLabel",
  "model.menu.unavailable",
  "model.menu.contextChip",
  "model.menu.priceChip",
  "model.menu.pinAction",
  "model.menu.unpinAction",
  "model.menu.pin",
  "model.menu.reasoningChip",
  // ---------- 错误域（webview 自有错误文案；宿主载荷透传与协议契约前缀不在键表） ----------
  "error.switchModelFailed",
  "error.staleViewSuffix",
  // ---------- 输入面域（批 M5 #169 富占位符状态族 + #171 图片引导 + #172 ghost 生成态） ----------
  "input.placeholder.default",
  "input.placeholder.shell",
  "input.placeholder.running",
  "input.placeholder.unready",
  "input.imageNotSupported",
  "input.imageReadFailed",
  "input.ghostGenerating",
] as const;

export type I18nKey = (typeof KEY_TABLE)[number];

/** 键 → 序号（构建期一次反转；未知键 d() 返键名自身——开发期可见不静默）。 */
const KEY_INDEX: Map<string, number> = new Map(KEY_TABLE.map((key, index) => [key, index]));

/** zh-CN 缺省包（Issue #162 方案 2：缺省包——未知 locale / 包缺项均回退本包）。 */
const PACK_ZH_CN: I18nPackEntry[] = [
  "进行中",
  "成功",
  "失败",
  "已中止",
  "无响应",
  "思考中…",
  "思考过程",
  "已思考 {n} 秒",
  "思考了 {n} 秒",
  { other: "{n} 字符" },
  "输入",
  "输出",
  "复制全部",
  { other: "展开剩余 {n} 行" },
  "思考 × {n}",
  "展开",
  "收起",
  "加载可用模型…",
  "没有可用模型（先运行 pi auth / pi config）",
  "无匹配模型",
  "置顶",
  "取消置顶",
  "搜索模型（名称 / provider）…",
  "搜索模型",
  "运行中不可切换模型，请先停止",
  "回复进行中，暂不能切换模型",
  "模型置顶更新超时，已回滚",
  "模型置顶更新失败，已回滚",
  "图片",
  "接受图片输入",
  "可用模型",
  "当前不可用",
  "上下文窗口 {n}",
  "输入 ${in}/M tokens · 输出 ${out}/M tokens",
  "置顶 {ref}",
  "取消置顶 {ref}",
  "置顶",
  "推理",
  "切换模型失败，已回滚",
  "当前显示可能为陈旧状态。",
  "输入消息…（**{send}** 发送 / Shift+Enter 换行；输入 **@** 引用文件、**/** 呼出命令、**!** shell 直通）",
  "输入 shell 命令…（Enter 在工作区执行；删掉行首 ! 退出 shell 模式）",
  "运行中：输入消息以 **{mode}** 方式插话…（Enter 发送）",
  "未设置模型或未登录（先运行 **pi auth** / **pi config**）——暂时无法发送",
  "当前模型不支持图片输入，图片不会进入模型上下文",
  "图片读取失败，粘贴未生效",
  "正在生成…",
];

/** en 包（起步包，Issue #162 方案 2；one/other 复数形态）。 */
const PACK_EN: I18nPackEntry[] = [
  "Running",
  "Success",
  "Failed",
  "Aborted",
  "No response",
  "Thinking…",
  "Thought process",
  "Thinking for {n}s",
  "Thought for {n}s",
  { one: "{n} char", other: "{n} chars" },
  "Input",
  "Output",
  "Copy all",
  { one: "Show {n} more line", other: "Show {n} more lines" },
  "Thinking × {n}",
  "Expand",
  "Collapse",
  "Loading models…",
  "No models available (run pi auth / pi config first)",
  "No matching models",
  "Pinned",
  "Unpin",
  "Search models (name / provider)…",
  "Search models",
  "Can't switch models while running — stop first",
  "A reply is in progress — models can't be switched right now",
  "Model pin update timed out; rolled back",
  "Model pin update failed; rolled back",
  "Image",
  "Accepts image input",
  "Available models",
  "currently unavailable",
  "Context window: {n}",
  "Input ${in}/M tokens · Output ${out}/M tokens",
  "Pin {ref}",
  "Unpin {ref}",
  "Pin",
  "Reasoning",
  "Model switch failed; rolled back",
  "The current view may be stale.",
  "Type a message… (**{send}** to send / Shift+Enter for a newline; type **@** for files, **/** for commands, **!** for shell)",
  "Type a shell command… (Enter runs it in the workspace; remove the leading ! to exit)",
  "Running: your message is sent as a **{mode}** interjection… (Enter to send)",
  "No model set or not signed in (run **pi auth** / **pi config** first) — can't send yet",
  "The current model doesn't accept image input; images won't reach the model",
  "Failed to read the image; the paste was ignored",
  "Generating…",
];

/** 两包长度与键表一致（构建期常量断言面：i18n-batchM4.test.ts 逐包长度校验）。 */
const PACKS: Record<string, I18nPackEntry[]> = { "zh-CN": PACK_ZH_CN, en: PACK_EN };

/** 当前语言（缺省 zh-CN；setLocale 由 main.ts config 载荷消费点驱动）。 */
let currentPack = "zh-CN";

/** locale 归一：en-* → en；其余（含 zh-* / 未知 / 缺省）→ zh-CN 缺省包。
 *  Issue #183（U-12-3）：热切同步 <html lang>（AT 引擎选择/发音规则随包语言——与宿主
 *  chatPanel.getHtml 首帧 lang 注入同口径双点；jsdom 之外无 document 环境防御性跳过）。 */
export function setLocale(locale: string | undefined): void {
  currentPack = typeof locale === "string" && locale.toLowerCase().startsWith("en") ? "en" : "zh-CN";
  if (typeof document !== "undefined") document.documentElement.setAttribute("lang", currentPack);
}

/** 当前语言只读面（测试/诊断）。 */
export function currentLocale(): string {
  return currentPack;
}

/** CLDR 复数形态（最小实现域：zh 恒 other、en one/other——Issue #162 方案 3 授权面）。 */
function pluralCategory(count: number, pack: string): string {
  if (pack === "en") return count === 1 ? "one" : "other";
  return "other";
}

/** {name} 占位插值（模板内 {name} → params[name]；未知占位保留原文可诊断）。 */
function interpolate(template: string, params: Record<string, string | number> | undefined): string {
  if (params === undefined) return template;
  return template.replace(/\{(\w+)\}/g, (whole, name: string) =>
    Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : whole
  );
}

/**
 * 全 webview 唯一文案出口（Issue #162 方案 1：查询函数单源 d(key, params)）。
 * 复数键：params 携 count → 按 CLDR 形态选模板（zh 恒 other、en one/other）。
 * 未知键 → 返键名自身（缺省包不兜底未知键——开发期可见）；已知键包缺项 → 缺省包回退。
 */
export function d(key: I18nKey | string, params?: Record<string, string | number>): string {
  const index = KEY_INDEX.get(key);
  if (index === undefined) return key;
  const pack = PACKS[currentPack] ?? PACK_ZH_CN;
  const fallback = PACK_ZH_CN;
  let entry = pack[index];
  if (entry === undefined) entry = fallback[index];
  if (typeof entry === "string") return interpolate(entry, params);
  // 复数形态记录：count 必填（复数键调用方契约）；缺 count 回退 other。
  const count = params !== undefined && typeof params.count === "number" ? params.count : 0;
  const form = pluralCategory(count, currentPack);
  const template = entry[form] ?? entry.other ?? fallback[index];
  return interpolate(typeof template === "string" ? template : key, params);
}
