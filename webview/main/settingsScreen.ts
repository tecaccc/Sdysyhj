// 设置屏域模块（Issue #59 聊天面板内置设置屏 + Issue #60 控件升级 + Issue #106 字号两键）。
// 【#113 凝聚域拆分】本文件 = webview/main.ts 设置屏域纯搬运（原 :2332-2941，逐字节零行为
// 变更；拆分方案/锚迁移台账/等价性算术 = docs/tasks/TASK-066-batch113-refactor.md）。接线面：
// post/inputEl/messagesWrapEl 自 ../main 导入（main.ts 保留宿主消息路由与共享态）；本文件
// 导出 settingsRouteActive 等消费面（showToast 镜像 / ⚙ 路由 / handleHostMessage 分支）。
import type { SettingsItemState, SettingsScope, SettingsValue } from "../../src/panel/messages";
import { svgIcon, WARNING_ICON_D } from "../render/messages";
import { inputEl, messagesWrapEl, post } from "../main";

// ---------- Issue #59：聊天面板内置设置屏（webview 路由页 + settings 读写通道） ----------
// ⚙ 既有 open_settings 语义升级：不再跳转 VS Code 系统设置，面板内路由到内置设置屏
// （双轨同源：存储层 = VS Code 配置面，原生设置 UI 保留可继续直接编辑同一存储；本屏「↻」
// 经 request_settings 重取快照同步）。节点全部 webview 层手术创建（#58 批次 A/C 同口径，
// chatPanel 模板零改动）；路由 = 隐藏聊天列（消息/错误/输入区）+ 显示设置屏，头部与侧栏保留。

/** 路由隐藏面（#chat-main 内三节点；hidden 属性 UA display:none 生效——无 display 覆盖规则）。 */
const errorsWrapEl = document.getElementById("errors") as HTMLElement;
const inputAreaEl = document.getElementById("input-area") as HTMLElement;

/**
 * Issue #59：设置屏静态文案/控件表（sdysyhj.* 全部 9 键——Issue #106 字号两键入屏后；分组呈现）。
 * 控件形态 = Issue #60 升级面：enum → 分段按钮组（选中态 accent）；number → 步进器
 * （−/＋按钮 + 数值域，下界/上界与 package.json minimum/maximum 同源）；piPath → 文本框 +
 * 「浏览…」（vscode showOpenDialog 宿主通道）；thinkingDefault → 实拉 combobox（datalist
 * 建议面 = pi thinking 级别实拉，自由输入保留）；stringArray（pinnedModels）保留 #59
 * textarea 原生形态。Issue #106 新增「外观」分组两行 stepper（界面字号 12~18 / 代码字号
 * 10~16；空值继承态呈现 = placeholder「自动（跟随 VS Code）」，重置钮删档即回继承态）。
 */
interface SettingsFieldDef {
  key: string;
  group: string;
  label: string;
  desc: string;
  type: "enum" | "string" | "number" | "stringArray" | "boolean";
  /** Issue #60 控件形态（缺省 = #59 原生形态；enum 类型面缺省即分段——枚举类一律分段呈现）。 */
  control?: "segmented" | "stepper" | "path" | "combobox";
  options?: Array<{ value: string; label: string; short?: string }>;
  minimum?: number;
  /** Issue #106：数值上界（stepper 上界铡止 + input[max] 属性；与 package.json maximum 同源）。 */
  maximum?: number;
  placeholder?: string;
}

const SETTINGS_FIELDS: SettingsFieldDef[] = [
  {
    key: "piRuntime",
    group: "运行时",
    label: "pi 运行时来源",
    desc: "auto = 优先 PATH 回退内置；path = 固定用下方路径；bundled = 恒用内置运行时。",
    type: "enum",
    control: "segmented",
    options: [
      { value: "auto", label: "auto · PATH 优先", short: "auto" },
      { value: "path", label: "path · 指定路径", short: "path" },
      { value: "bundled", label: "bundled · 内置", short: "bundled" },
    ],
  },
  {
    key: "piPath",
    group: "运行时",
    label: "pi 可执行路径",
    desc: "显式 pi 可执行文件路径；piRuntime = auto 时作为首选候选。",
    type: "string",
    control: "path",
    placeholder: "如 /usr/local/bin/pi",
  },
  {
    key: "thinkingDefault",
    group: "会话与生成",
    label: "新建会话 thinking 等级",
    desc: "新建会话应用的 thinking 等级，原样透传给 pi；可从当前模型可用等级中选择；空 = 继承 pi 自身设置。",
    type: "string",
    control: "combobox",
  },
  {
    key: "sendMode",
    group: "会话与生成",
    label: "运行中插话模式",
    desc: "运行中发送消息的缺省模式：steer = 运行中插话；follow-up = 本轮结束后处理。",
    type: "enum",
    control: "segmented",
    options: [
      { value: "steer", label: "steer · 插话", short: "插话" },
      { value: "followUp", label: "follow-up · 排队", short: "排队" },
    ],
  },
  {
    key: "outputTailLines",
    group: "输入与输出",
    label: "工具输出保留尾部行数",
    desc: "工具输出卡与 shell 输出卡保留的尾部行数；「复制全部」始终取完整输出。",
    type: "number",
    control: "stepper",
    minimum: 10,
  },
  {
    key: "pasteBadgeThreshold",
    group: "输入与输出",
    label: "粘贴折叠阈值（行数）",
    desc: "输入框粘贴超过该行数折叠为「[粘贴 N 行]」徽标（可展开，发送仍全文）；步进器减到下界 0 = 关闭。",
    type: "number",
    control: "stepper",
    minimum: 0,
  },
  {
    key: "fontSize",
    group: "外观",
    label: "界面字号",
    desc: "聊天界面全局字号（px，12~18）：基号一动全 UI 等比缩放（消息/输入框/菜单/工具卡/设置屏）。重置或留空 = 自动（跟随 VS Code 字号）。",
    type: "number",
    control: "stepper",
    minimum: 12,
    maximum: 18,
    placeholder: "自动（跟随 VS Code）",
  },
  {
    key: "monospaceFontSize",
    group: "外观",
    label: "代码字号",
    desc: "代码与等宽文本字号（px，10~16）：消息代码块、工具卡参数/输出、shell 输出、diff。重置或留空 = 自动（跟随界面字阶）。",
    type: "number",
    control: "stepper",
    minimum: 10,
    maximum: 16,
    placeholder: "自动（跟随 VS Code）",
  },
  {
    // Issue #168（批 M5）：光标形态（line/underline/block；caret-shape 原生优先 + 自绘兑底）
    key: "caretStyle",
    group: "外观",
    label: "光标形态",
    desc: "输入框光标形态：line 竖线 / underline 下划线 / block 方块。浏览器支持 caret-shape 时纯 CSS 生效，否则自绘光标兑底。",
    type: "enum",
    control: "segmented",
    options: [
      { value: "line", label: "line · 竖线", short: "line" },
      { value: "underline", label: "underline · 下划线", short: "underline" },
      { value: "block", label: "block · 方块", short: "block" },
    ],
  },
  {
    // Issue #168（批 M5）：光标闪烁速度（none = 静态；自绘路径动画时长分档）
    key: "caretBlinkSpeed",
    group: "外观",
    label: "光标闪烁速度",
    desc: "光标闪烁节奏：none 静态 / slow 慢 / medium 中 / fast 快（动效关闭时恒为静态光标）。",
    type: "enum",
    control: "segmented",
    options: [
      { value: "none", label: "none · 静态", short: "静态" },
      { value: "slow", label: "slow · 慢", short: "慢" },
      { value: "medium", label: "medium · 中", short: "中" },
      { value: "fast", label: "fast · 快", short: "快" },
    ],
  },
  {
    // Issue #172（批 M5）：空态 ghost 后续提示开关（默认关——主动消耗 token 的功能 opt-in）
    key: "chat.promptSuggestions",
    group: "对话",
    label: "空态后续提示",
    desc: "回复结束后输入框为空时，请求模型生成一条后续建议（弱化 ghost 文本，Tab 接受、Esc 取消）。关闭 = 不发起请求。",
    type: "boolean",
    control: "segmented",
    options: [
      { value: "true", label: "开 · 启用 ghost 建议", short: "开" },
      { value: "false", label: "关 · 不发起请求", short: "关" },
    ],
  },
  {
    key: "pinnedModels",
    group: "模型选择器",
    label: "置顶模型",
    desc: "每行一条「provider/modelId」（如 anthropic/claude-sonnet-4-5）；底部选择器置顶分组；空 = 无置顶。",
    type: "stringArray",
  },
];

// ---------- 设置屏状态 ----------

/** 路由态（true = 设置屏在位，聊天列隐藏；会话内瞬时 UI 状态，不持久化——FR-CHAT-09 跟随态先例）。 */
export let settingsRouteActive = false;
/** 工作区写入档可用（宿主 settings_state.workspaceScopeAvailable 同面；false → 选择器锁定全局）。 */
let settingsWorkspaceScopeAvailable = false;
/** 写入目标作用域（三规则②的 webview 面：屏级选择器，缺省工作区档）。 */
let settingsWriteScope: SettingsScope = "workspace";
/** 用户已显式选档（true 后缺省工作区档不再随可用性校正——用户选择优先）。 */
let settingsScopeUserPicked = false;
/** 在途写入键（settings_state 到达时「已保存」反馈的判别；写后回读闭环）。 */
let settingsPendingWriteKey: string | null = null;

// ---------- 设置屏 DOM（手术创建） ----------

const settingsScreenEl = document.createElement("section");
settingsScreenEl.id = "settings-screen";
settingsScreenEl.setAttribute("aria-label", "设置");
settingsScreenEl.hidden = true;

const settingsColEl = document.createElement("div");
settingsColEl.className = "content-col settings-col";
settingsScreenEl.appendChild(settingsColEl);

// 头部：标题 + 刷新（request_settings 读取通道）+ 返回
const settingsHeadEl = document.createElement("div");
settingsHeadEl.className = "settings-head";
const settingsTitleEl = document.createElement("span");
settingsTitleEl.className = "settings-title";
settingsTitleEl.textContent = "设置";
const settingsHeadActionsEl = document.createElement("span");
settingsHeadActionsEl.className = "settings-head-actions";
const settingsRefreshBtn = document.createElement("button");
settingsRefreshBtn.type = "button";
settingsRefreshBtn.id = "settings-refresh";
settingsRefreshBtn.className = "settings-head-btn";
settingsRefreshBtn.textContent = "↻ 刷新";
settingsRefreshBtn.title = "重新读取设置（在 VS Code 原生设置中改动后同步——双轨同源）";
settingsRefreshBtn.setAttribute("aria-label", "重新读取设置");
settingsRefreshBtn.addEventListener("click", () => {
  setSettingsStatus("读取中…");
  post({ kind: "request_settings" });
  post({ kind: "request_thinking_levels" }); // Issue #60：刷新重拉全部（设置快照 + combobox 建议面）
});
const settingsBackBtn = document.createElement("button");
settingsBackBtn.type = "button";
settingsBackBtn.id = "settings-back";
settingsBackBtn.className = "settings-head-btn";
settingsBackBtn.textContent = "← 返回聊天";
settingsBackBtn.title = "返回聊天（Esc）";
settingsBackBtn.setAttribute("aria-label", "返回聊天");
settingsBackBtn.addEventListener("click", () => exitSettingsRoute());
settingsHeadActionsEl.append(settingsRefreshBtn, settingsBackBtn);
settingsHeadEl.append(settingsTitleEl, settingsHeadActionsEl);
settingsColEl.appendChild(settingsHeadEl);

// 作用域选择行（三规则②：屏级写入目标；三规则③：无工作区锁定全局）
const settingsScopeRowEl = document.createElement("div");
settingsScopeRowEl.className = "settings-scope-row";
const settingsScopeLabelEl = document.createElement("span");
settingsScopeLabelEl.className = "settings-scope-label";
settingsScopeLabelEl.textContent = "写入作用域";
const settingsScopeWorkspaceBtn = document.createElement("button");
settingsScopeWorkspaceBtn.type = "button";
settingsScopeWorkspaceBtn.id = "settings-scope-workspace";
settingsScopeWorkspaceBtn.className = "settings-scope-btn";
settingsScopeWorkspaceBtn.textContent = "工作区";
settingsScopeWorkspaceBtn.setAttribute("aria-pressed", "false");
settingsScopeWorkspaceBtn.title = "写入工作区设置（随项目存储；优先于全局生效）";
settingsScopeWorkspaceBtn.addEventListener("click", () => {
  settingsWriteScope = "workspace";
  settingsScopeUserPicked = true;
  applySettingsScopeSelector();
});
const settingsScopeGlobalBtn = document.createElement("button");
settingsScopeGlobalBtn.type = "button";
settingsScopeGlobalBtn.id = "settings-scope-global";
settingsScopeGlobalBtn.className = "settings-scope-btn";
settingsScopeGlobalBtn.textContent = "全局";
settingsScopeGlobalBtn.setAttribute("aria-pressed", "false");
settingsScopeGlobalBtn.title = "写入用户（全局）设置（所有工作区生效）";
settingsScopeGlobalBtn.addEventListener("click", () => {
  settingsWriteScope = "global";
  settingsScopeUserPicked = true;
  applySettingsScopeSelector();
});
const settingsScopeNoteEl = document.createElement("span");
settingsScopeNoteEl.className = "settings-scope-note";
settingsScopeRowEl.append(settingsScopeLabelEl, settingsScopeWorkspaceBtn, settingsScopeGlobalBtn, settingsScopeNoteEl);
settingsColEl.appendChild(settingsScopeRowEl);

// 状态行（写入反馈/错误镜像面：设置屏在位时 error 卡镜像首行于此——聊天错误列已被路由隐藏）
const settingsStatusEl = document.createElement("div");
settingsStatusEl.className = "settings-status";
settingsStatusEl.textContent = "未读取";
settingsColEl.appendChild(settingsStatusEl);

// 分组行容器
const settingsGroupsEl = document.createElement("div");
settingsGroupsEl.className = "settings-groups";
settingsColEl.appendChild(settingsGroupsEl);

// 尾注（双轨同源说明 + 生效边界）
const settingsFootnoteEl = document.createElement("div");
settingsFootnoteEl.className = "settings-footnote";
settingsFootnoteEl.textContent =
  "改动经 VS Code 配置存储即时写入（与原生设置 UI 同源双轨，重开/刷新即同步）；字号/粘贴/插话/置顶即时生效；输出截断在重载窗口后生效（! Shell 输出卡除外，为即时活读）；piRuntime / piPath / thinkingDefault 为激活期一次性取值，变更须重载窗口后生效。";
settingsColEl.appendChild(settingsFootnoteEl);

/** Issue #60：thinkingDefault 实拉 combobox 建议面（datalist 节点；thinking_levels 消息接入重建；挂屏内随路由可见）。 */
const thinkingLevelsDatalistEl = document.createElement("datalist");
thinkingLevelsDatalistEl.id = "thinking-levels-list";
settingsColEl.appendChild(thinkingLevelsDatalistEl);

/** 行引用（渲染/回写面；Issue #60 控件升级后容器/字段混合——值收敛统一经 applySettingsControlValue）。 */
interface SettingsRowRefs {
  row: HTMLElement;
  control: HTMLElement;
  badge: HTMLElement;
}
const settingsRows = new Map<string, SettingsRowRefs>();

/** Issue #60：分段组值收敛（选中段 aria-checked=true + 其余段清除；空值 = 全不选中——非法存量值如实呈现）。 */
function applySegmentedValue(group: HTMLElement, value: string): void {
  for (const seg of Array.from(group.querySelectorAll(".settings-segment"))) {
    seg.setAttribute("aria-checked", String(value !== "" && (seg as HTMLElement).dataset.value === value));
  }
}

/** 控件值写入（类型面分派；undefined → 各控件空值呈现；容器型控件（步进器/路径行）收敛其内输入域）。 */
function applySettingsControlValue(control: HTMLElement, value: SettingsValue | undefined): void {
  if (control instanceof HTMLSelectElement) {
    control.value = typeof value === "string" ? value : "";
  } else if (control instanceof HTMLTextAreaElement) {
    control.value = Array.isArray(value) ? value.filter((v): v is string => typeof v === "string").join("\n") : "";
  } else if (control instanceof HTMLInputElement) {
    control.value = typeof value === "number" ? String(value) : typeof value === "string" ? value : "";
  } else if (control.classList.contains("settings-stepper") || control.classList.contains("settings-path-wrap")) {
    const input = control.querySelector("input");
    if (input instanceof HTMLInputElement) applySettingsControlValue(input, value);
  } else {
    // Issue #168/#172（批 M5）：boolean 段选值（true/false → 段 value 字符串；undefined 全不选）
    applySegmentedValue(control, value === undefined ? "" : String(value));
  }
}

/**
 * Issue #60：分段按钮组构造（enum 类）——选中态 accent（与作用域选择器同一选中色系）。
 * 分段钮 role=radio（单选组语义，键盘可达）；空值（重置后 = undefined → 快照回推）全不选中。
 * 点击即发 update_setting（读写即时生效，零确认面）；已选中段零重复写入。
 */
function buildSegmentedControl(field: SettingsFieldDef): HTMLElement {
  const group = document.createElement("div");
  group.className = "settings-segmented";
  group.setAttribute("role", "radiogroup");
  group.setAttribute("aria-label", field.label);
  for (const opt of field.options ?? []) {
    const seg = document.createElement("button");
    seg.type = "button";
    seg.className = "settings-segment";
    seg.dataset.value = opt.value;
    seg.textContent = opt.short ?? opt.value; // 段钮短标签（完整文案入 title——行内空间有限）
    seg.title = opt.label;
    seg.setAttribute("role", "radio");
    seg.setAttribute("aria-checked", "false");
    seg.addEventListener("click", () => {
      if (seg.getAttribute("aria-checked") === "true") return;
      applySegmentedValue(group, opt.value);
      postSettingUpdate(field, opt.value);
    });
    group.appendChild(seg);
  }
  return group;
}

/** Issue #60：步进器构造（number 类）——−/＋ 按钮 + 数值域；下界/上界与 package.json
 *  minimum/maximum 同源（Issue #106 增上界铡止与 input.max；空值继承态以 placeholder 呈现）。 */
function buildStepperControl(field: SettingsFieldDef): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "settings-stepper";
  const decBtn = document.createElement("button");
  decBtn.type = "button";
  decBtn.className = "settings-stepper-btn";
  decBtn.textContent = "−";
  decBtn.title = "减 1";
  decBtn.setAttribute("aria-label", `减小 ${field.label}`);
  const input = document.createElement("input");
  input.type = "number";
  input.className = "settings-stepper-input";
  input.spellcheck = false;
  if (field.minimum !== undefined) input.min = String(field.minimum);
  if (field.maximum !== undefined) input.max = String(field.maximum);
  if (field.placeholder) input.placeholder = field.placeholder;
  const incBtn = document.createElement("button");
  incBtn.type = "button";
  incBtn.className = "settings-stepper-btn";
  incBtn.textContent = "＋";
  incBtn.title = "加 1";
  incBtn.setAttribute("aria-label", `增大 ${field.label}`);
  /** 当前值解析（空/非法 = 下界缺省 0）。 */
  const current = (): number => {
    const parsed = Number(input.value);
    if (!Number.isFinite(parsed)) return field.minimum ?? 0;
    return parsed;
  };
  /** 步进提交：下界/上界铡止（floor/ceil 处零重复派发）+ 走既有 postSettingUpdate 归一面。 */
  const step = (direction: -1 | 1): void => {
    const next = Math.max(field.minimum ?? 0, Math.min(field.maximum ?? Number.MAX_SAFE_INTEGER, current() + direction));
    if (next === current()) return; // 已在界内极值/值未变 → 零派发（防重复写入噪声）
    input.value = String(next);
    postSettingUpdate(field, input.value);
  };
  decBtn.addEventListener("click", () => step(-1));
  incBtn.addEventListener("click", () => step(1));
  input.addEventListener("change", () => postSettingUpdate(field, input.value));
  wrap.append(decBtn, input, incBtn);
  return wrap;
}

/** Issue #60：路径行构造（piPath）——文本框 + 「浏览…」按钮（vscode showOpenDialog 宿主通道）。 */
function buildPathControl(field: SettingsFieldDef): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "settings-path-wrap";
  const input = document.createElement("input");
  input.type = "text";
  input.className = "settings-control settings-path-input";
  input.spellcheck = false;
  if (field.placeholder) input.placeholder = field.placeholder;
  input.addEventListener("change", () => postSettingUpdate(field, input.value));
  const browseBtn = document.createElement("button");
  browseBtn.type = "button";
  browseBtn.className = "settings-browse-btn";
  browseBtn.textContent = "浏览…";
  browseBtn.title = "打开文件选择器（vscode 原生浏览；选择后回填文本框并提交）";
  browseBtn.setAttribute("aria-label", `浏览选择 ${field.label}`);
  browseBtn.addEventListener("click", () => post({ kind: "browse_setting_path", key: field.key }));
  wrap.append(input, browseBtn);
  return wrap;
}

/**
 * 控件行控件构造（按字段类型/形态面；change 提交 = 读写即时生效，无保存按钮——VS Code 设置同源模型）。
 * Issue #60 形态分派：enum → 分段组（容器入 refs.control）；number → 步进器（wrap）；
 * piPath → 文本框+浏览；thinkingDefault → combobox（datalist 建议面实拉）；其余 #59 原生形态。
 */
function buildSettingsControl(field: SettingsFieldDef): HTMLElement {
  if (field.type === "enum" || field.control === "segmented") {
    return buildSegmentedControl(field);
  }
  if (field.type === "number" || field.control === "stepper") {
    return buildStepperControl(field);
  }
  if (field.control === "path") {
    return buildPathControl(field);
  }
  if (field.control === "combobox") {
    const input = document.createElement("input");
    input.type = "text";
    input.className = "settings-control";
    input.setAttribute("list", thinkingLevelsDatalistEl.id); // combobox：自由输入 + 实拉建议面
    input.spellcheck = false;
    input.placeholder = "如 high；空 = 继承 pi 设置";
    input.addEventListener("change", () => postSettingUpdate(field, input.value));
    return input;
  }
  if (field.type === "stringArray") {
    const area = document.createElement("textarea");
    area.className = "settings-control settings-control-area";
    area.rows = 3;
    area.placeholder = "每行一条 provider/modelId";
    area.spellcheck = false;
    area.addEventListener("change", () => postSettingUpdate(field, area.value));
    return area;
  }
  const input = document.createElement("input");
  input.className = "settings-control";
  input.type = "text";
  input.spellcheck = false;
  if (field.placeholder) input.placeholder = field.placeholder;
  input.addEventListener("change", () => postSettingUpdate(field, input.value));
  return input;
}

/** 单行构造：主行（标签 + 来源徽标）+ 描述 + 控件 + 重置钮。 */
function buildSettingsRow(field: SettingsFieldDef): SettingsRowRefs {
  const row = document.createElement("div");
  row.className = "settings-row";
  row.dataset.settingsKey = field.key;
  const main = document.createElement("div");
  main.className = "settings-row-main";
  const labelEl = document.createElement("span");
  labelEl.className = "settings-row-label";
  labelEl.textContent = field.label;
  const badge = document.createElement("span");
  badge.className = "settings-scope-badge";
  badge.dataset.scope = "default";
  badge.textContent = "默认值";
  badge.title = "生效值来源（工作区 > 全局 > 默认）";
  main.append(labelEl, badge);
  const descEl = document.createElement("div");
  descEl.className = "settings-row-desc";
  descEl.textContent = field.desc;
  const controlRow = document.createElement("div");
  controlRow.className = "settings-row-controls";
  const control = buildSettingsControl(field);
  controlRow.appendChild(control);
  const resetBtn = document.createElement("button");
  resetBtn.type = "button";
  resetBtn.className = "settings-reset";
  resetBtn.textContent = "重置";
  resetBtn.title = "清除该作用域已存值（update(key, undefined)：恢复上层/默认值）";
  resetBtn.setAttribute("aria-label", `重置 ${field.label}`);
  resetBtn.addEventListener("click", () => postSettingReset(field));
  controlRow.appendChild(resetBtn);
  row.append(main, descEl, controlRow);
  return { row, control, badge };
}

// 行按分组顺序入列（组界即分组标签插入点；静态文案表单源）
{
  let currentGroup = "";
  for (const field of SETTINGS_FIELDS) {
    if (field.group !== currentGroup) {
      currentGroup = field.group;
      const groupLabel = document.createElement("div");
      groupLabel.className = "settings-group-label";
      groupLabel.textContent = field.group;
      settingsGroupsEl.appendChild(groupLabel);
    }
    settingsRows.set(field.key, buildSettingsRow(field));
    settingsGroupsEl.appendChild(settingsRows.get(field.key)!.row);
  }
}

document.getElementById("chat-main")!.appendChild(settingsScreenEl);

// ---------- 设置屏交互 ----------

/** 状态行写入（错误态变色 + #96 警示图标前缀；写入反馈/同步反馈/错误镜像三源共用）。 */
export function setSettingsStatus(text: string, isError = false): void {
  // Issue #96（U-05）：错误态镜像的警示 emoji 前缀 → 内联 SVG（WARNING_ICON_D 单源；
  //  调用方只传纯文本，图标决策内聚本函数单源）。
  settingsStatusEl.textContent = "";
  if (isError) settingsStatusEl.appendChild(svgIcon(WARNING_ICON_D));
  settingsStatusEl.appendChild(document.createTextNode(text));
  settingsStatusEl.classList.toggle("settings-status-error", isError);
}

/** 作用域选择器收敛（三规则③：工作区档不可用 → 锁定全局 + 注记；可用且未显式选档 → 缺省工作区档）。 */
function applySettingsScopeSelector(): void {
  if (!settingsWorkspaceScopeAvailable) settingsWriteScope = "global"; // 锁定（宿主降级兑底同面）
  else if (!settingsScopeUserPicked) settingsWriteScope = "workspace"; // 缺省工作区档（首次快照前与不可用态校正后均归位）
  settingsScopeWorkspaceBtn.disabled = !settingsWorkspaceScopeAvailable;
  settingsScopeWorkspaceBtn.setAttribute("aria-pressed", String(settingsWriteScope === "workspace"));
  settingsScopeGlobalBtn.setAttribute("aria-pressed", String(settingsWriteScope === "global"));
  settingsScopeNoteEl.textContent = settingsWorkspaceScopeAvailable
    ? "生效值 = 工作区覆盖全局；未选时缺省写入工作区档。"
    : "未打开工作区：仅可写全局档（宿主作用域路由规则③降级同面）。";
}

/** 值文本化（徽标 title 双轨原始值呈现；Issue #106：null = 继承语义，与未设置同星「（未设置）」——字号键声明默认 null 的显式呈现面）。 */
function settingsValueText(value: SettingsValue | undefined): string {
  if (value === undefined || value === null) return "（未设置）";
  if (Array.isArray(value)) return value.length > 0 ? value.join(", ") : "（空）";
  return String(value);
}

/**
 * settings_state 接入（读取面终点 + 写后回读闭环）：行值收敛（打字面焦点不覆写——防回显打断
 * 打字；#60 控件容器化后判据 = 焦点元素为输入面且在该行控件内）+ 来源徽标（双轨原始值入
 * title）+ 作用域选择器可用性 + 写入反馈「已保存」。
 */
export function applySettingsState(items: SettingsItemState[], workspaceScopeAvailable: boolean): void {
  settingsWorkspaceScopeAvailable = workspaceScopeAvailable;
  applySettingsScopeSelector();
  for (const item of items) {
    const refs = settingsRows.get(item.key);
    if (!refs) continue; // 未知键零渲染（静态表为 UI 单源）
    const active = document.activeElement;
    const typingFocused =
      active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement || active instanceof HTMLSelectElement;
    if (!(typingFocused && refs.control.contains(active))) applySettingsControlValue(refs.control, item.value);
    refs.badge.dataset.scope = item.effectiveScope;
    refs.badge.textContent =
      item.effectiveScope === "workspace" ? "工作区" : item.effectiveScope === "global" ? "全局" : "默认值";
    refs.badge.title = `生效值来源（工作区 > 全局 > 默认）｜全局侧：${settingsValueText(item.globalValue)}｜工作区侧：${settingsValueText(item.workspaceValue)}`;
  }
  if (settingsPendingWriteKey !== null) {
    setSettingsStatus(`已保存：sdysyhj.${settingsPendingWriteKey}`);
    settingsPendingWriteKey = null;
  } else {
    setSettingsStatus("已同步");
  }
}

/** 写入提交（读写即时生效：change 即发；类型面归一——字符串 trim / 数值空串零派发）。 */
function postSettingUpdate(field: SettingsFieldDef, raw: string): void {
  let value: SettingsValue;
  if (field.type === "number") {
    if (raw.trim() === "") return; // 空输入零派发（防误清）；待下次权威快照回填
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return;
    value = parsed;
  } else if (field.type === "stringArray") {
    value = raw.split("\n").map((line) => line.trim()).filter((line) => line.length > 0);
  } else if (field.type === "boolean") {
    value = raw === "true"; // Issue #172（批 M5）：开关段选 → boolean 载荷
  } else {
    value = raw.trim();
  }
  post({ kind: "update_setting", key: field.key, value, scope: settingsWriteScope });
  settingsPendingWriteKey = field.key;
  setSettingsStatus(`保存中：sdysyhj.${field.key}…`);
}

/** 重置提交（清除该作用域已存值；恢复上层默认/全局值）。 */
function postSettingReset(field: SettingsFieldDef): void {
  post({ kind: "reset_setting", key: field.key, scope: settingsWriteScope });
  settingsPendingWriteKey = field.key;
  setSettingsStatus(`重置中：sdysyhj.${field.key}…`);
}

// ---------- 路由切换 ----------

/**
 * Issue #60：路径浏览结果接入（settings_path_picked）——选中路径回填文本框并走既有
 * postSettingUpdate 提交（作用域选择器/回读闭环/「保存中→已保存」反馈链零新增语义）；
 * 取消（path=null）零写入，状态行注记即回。
 */
export function applySettingsPathPicked(key: string, path: string | null): void {
  const refs = settingsRows.get(key);
  const field = SETTINGS_FIELDS.find((f) => f.key === key);
  if (!refs || !field || field.control !== "path") return; // 仅路径行回填（未知键/非路径行零动作）
  if (path === null) {
    setSettingsStatus("已取消浏览");
    return;
  }
  const input = refs.control.querySelector(".settings-path-input");
  if (!(input instanceof HTMLInputElement)) return;
  input.value = path;
  postSettingUpdate(field, input.value);
}

/** Issue #60：thinking 级别实拉接入（thinking_levels）——combobox 建议面重建（空 = 建议面缺席，自由输入不阻塞）。 */
export function applyThinkingLevels(levels: string[]): void {
  thinkingLevelsDatalistEl.textContent = "";
  for (const level of levels) {
    if (typeof level !== "string" || level.length === 0) continue;
    const option = document.createElement("option");
    option.value = level;
    thinkingLevelsDatalistEl.appendChild(option);
  }
}

/** 路由应用（会话内瞬时 UI 状态，不持久化：头部/侧栏保留导航，聊天三列隐藏）。 */
function applySettingsRoute(active: boolean): void {
  settingsRouteActive = active;
  settingsScreenEl.hidden = !active;
  messagesWrapEl.hidden = active;
  errorsWrapEl.hidden = active;
  inputAreaEl.hidden = active;
}

/** 进入设置屏（⚙ 语义升级入口：本地即时路由 + open_settings 请求权威快照）。 */
export function enterSettingsRoute(): void {
  if (settingsRouteActive) return;
  applySettingsRoute(true);
  setSettingsStatus("读取中…");
  post({ kind: "open_settings" });
  post({ kind: "request_thinking_levels" }); // Issue #60：实拉 combobox 建议面（每次进入刷新——request_models 同口径）
  settingsBackBtn.focus(); // 键盘可达（Esc 同路返回）
}

/** 退出设置屏（返回聊天；焦点回流输入框）。 */
export function exitSettingsRoute(): void {
  if (!settingsRouteActive) return;
  applySettingsRoute(false);
  inputEl.focus();
}

// Esc 返回聊天（设置屏在位时；模型菜单关闭监听同键独立不冲突——菜单在设置路由下不可开）
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && settingsRouteActive) exitSettingsRoute();
});

applySettingsScopeSelector(); // 初值（可用性待首次 settings_state 权威校正）


/** 【#113 拆分接线】跨模块写入口：handleHostMessage error 分支撤销待写键（原 main.ts 同文件
 *  直写 settingsPendingWriteKey = null；ES 导入绑定不可写，经本函数单源转发，语义零变更）。 */
export function revokeSettingsPendingWriteKey(): void {
  settingsPendingWriteKey = null;
}
