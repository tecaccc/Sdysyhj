// 底部内联模型选择器域模块（FR-MOD-01③/FR-MOD-03 + B-⑨ 搜索/pin + #97 键盘协议）。
// 【批 M1 凝聚域拆分（TASK-074）】本文件 = webview/main.ts 模型菜单域纯搬运 + M1 五连增量
// （#131 provider 分组 / #132 行内 pin / #133 通配搜索 / #134 Home/End + 渐进渲染）——
// main.ts R-65 拆分阈值（3000 行）线下守卫承接（#113 settingsScreen/sessionsMenu 先例同构）。
// 接线面：post/showToast/isRunning/compactTokenCount/currentModelRef 自 ../main 导入
// （main.ts 保留宿主消息路由与共享态）；本文件导出 applyModelsList / applyModelPinResult /
// applyPinnedModelsConfig / applyModelMenuRunState / handleModelMenuDismiss 消费面
// （handleHostMessage 三分支 + setRunState 运行态联动 + 全局 Esc/click dismiss）。
import type { HostToWebview, ModelSummary } from "../../src/panel/messages";
import { d } from "../i18n";
import { CommandMenuState } from "../render/commandMenu";
import { motionEnter, motionExit } from "../render/motion";
import { svgIcon, WARNING_ICON_D } from "../render/messages";
import { applyOptimisticModel, compactTokenCount, currentModelRef, isRunning, post, showToast } from "../main";
import { providerIconNode } from "./providerIconView";

/** 域内 DOM 锚（模板 chatPanel.getHtml 固定 id；settingsScreen errorsWrapEl 同构自持口径）。 */
const modelBtn = document.getElementById("model-selector") as HTMLButtonElement;
const modelMenuEl = document.getElementById("model-menu") as HTMLElement;

// Issue #183（U-12-4）三容器 listbox 契约修（model-menu 面）：#model-menu 直持搜索框/运行提示行/
// 加载注记/组头等非 option 子元素（role=listbox 必持 option 契约违背）——容器降 presentation
//（aria-label 同步摘除：presentation + 全局 aria 属性会按冲突解算回退语义面）+ 渲染期重建内层
// listbox（组头随组入 role=group 分节；搜索框/提示行/注记留容器层）——研发定夺留痕
//（模板 chatPanel 写域外，本模块装载期 DOM 手术为唯一落点；任务单 TASK-086）。
modelMenuEl.setAttribute("role", "presentation");
modelMenuEl.removeAttribute("aria-label");

// ---------- 底部内联模型选择器（FR-MOD-01③/FR-MOD-03；#58 B-⑨ 搜索 + pin） ----------

let modelsCache: ModelSummary[] | null = null;
/** Issue #58 B-⑨ 预置 pin（宿主 config 载荷下发，「provider/modelId」数组；旧 host 缺省 = 空 = 无置顶分组）。
 *  Issue #132：菜单内 pin/unpin 乐观更新同源变量（成功经 model_pin_result/config 权威收敛）。 */
let pinnedModels: string[] = [];
/** B-⑨ 菜单内搜索过滤词（即时过滤 modelsCache；空 = 全量）。 */
let modelSearchText = "";

// ---------- Issue #133：通配符搜索（`*` glob 正则 + 命中区间高亮） ----------

/** 过滤命中面：model + label 命中区间（半开 [start,end)；空 = 无高亮段，行照常渲染）。 */
interface ModelMatchEntry {
  model: ModelSummary;
  ranges: Array<[number, number]>;
}

/** Issue #133：glob 正则缓存（模式串 → RegExp；64 上限全清——spec 定值，防长会话重编译）。 */
const modelSearchRegexCache = new Map<string, RegExp>();
const MODEL_SEARCH_REGEX_CACHE_MAX = 64;

// ---------- Issue #134：渐进渲染（首帧批量 + rAF 自适应分批） ----------

/** Issue #134：首帧行数（spec「如 40」定值）。P-18 口径：测试侧独立锚字面量，不 import 本常量作判据。 */
const MODEL_MENU_FIRST_BATCH = 40;
/** Issue #134：rAF 分批自适应步长（超帧预算减半至 MIN，预算内步进增长至 MAX——#39 帧预算口径）。 */
const MODEL_RENDER_STEP_INIT = 40;
const MODEL_RENDER_STEP_MIN = 10;
const MODEL_RENDER_STEP_MAX = 160;
const MODEL_RENDER_STEP_GROW = 20;
const MODEL_RENDER_FRAME_BUDGET_MS = 8;

/** Issue #134：渲染计划节点（全量建行退场——首帧批量同步建，余量 rAF 分批 append；
 *  键盘导航越过已渲染边界先扩展到目标行再高亮）。 */
type ModelMenuPlanNode =
  | { kind: "group"; label: string; provider?: string }
  | { kind: "row"; entry: ModelMatchEntry }
  | { kind: "warn"; ref: string };

let modelMenuPlan: ModelMenuPlanNode[] = [];
let modelMenuRenderedCount = 0;
let modelMenuRafHandle: number | null = null;
let modelMenuRenderStep = MODEL_RENDER_STEP_INIT;
/** Issue #183：内层 listbox 容器（渲染计划节点目标——容器降 presentation 后的语义真体）。 */
let modelMenuListEl: HTMLElement | null = null;
/** Issue #183：当前在开 role=group 分节（行/警示行入节；下一组头重建）。 */
let modelMenuGroupEl: HTMLElement | null = null;
/** Issue #183：组 id 序（单次渲染内组头 label id 唯一——重渲染 innerHTML 清场可复用）。 */
let modelMenuGroupSeq = 0;

// ---------- Issue #132：行内 pin 队列（FIFO 串行派发 + requestId 往返 + 30s 超时回滚） ----------

/** Issue #132：pin 请求（串行派发使宿主读改写零并发竞态；回滚 = 逆操作应用，并发安全）。 */
interface ModelPinRequest {
  requestId: string;
  provider: string;
  modelId: string;
  ref: string;
  pinned: boolean;
  /** unpin 回滚复插位（pin 时 = -1：原不在列）。 */
  prevIndex: number;
}

const modelPinQueue: ModelPinRequest[] = [];
let modelPinInFlight: ModelPinRequest | null = null;
let modelPinTimeoutHandle: ReturnType<typeof setTimeout> | null = null;
/** Issue #132：pin 请求 30s 超时（spec 定值；超时按失败回滚）。 */
const MODEL_PIN_TIMEOUT_MS = 30_000;

/** Issue #97（U-06）：model-menu 键盘协议状态机——cmd-menu/file-menu 同源 CommandMenuState
 *  第三实例（↑/↓ 环绕导航 + 高亮位语义单源复用，pinned-query 契约 = 恒 "/" 空过滤 + 层前置过滤）。
 *  开合面仍由 modelMenuEl.hidden 承载（模型菜单含「加载中/无匹配」注记开态，可见性语义与
 *  输入框前缀菜单不同，不与状态机 isOpen 绑定）。Issue #134：Home/End 直达（moveFirst/
 *  moveLast）入键盘协议（与 ↑/↓ 同源消费面，焦点保持口径不变）。 */
const modelMenu = new CommandMenuState();

function closeModelMenu(): void {
  if (modelMenuEl.hidden) return;
  if (modelMenuEl.classList.contains("sd-motion-out")) return; // 出场在途幂等（#158 编排类守卫）
  modelSearchText = ""; // 关闭即复位（下次打开全新过滤面）
  cancelModelMenuProgressiveRender(); // Issue #134：在途 rAF 分批随关夭折（渐进计数重置）
  modelMenu.close(); // Issue #97：键盘态随关复位（高亮清零——highlightedItem 关态恒 null）
  // Issue #158（批 M4）：出场编排——DOM 保留至过渡完成（transitionend 校验 + 80ms 兜底）
  // 才置 hidden/清场；门控关 = 零延迟同步置位（既有语义，jsdom 默认路径）。
  motionExit(modelMenuEl, () => {
    modelMenuEl.hidden = true;
    modelMenuEl.innerHTML = "";
  });
}

/** Issue #131/#132：展示分节单源（渲染计划与键盘可选集共源）——置顶段（命中行 + 不可用
 *  警示引用按 pinned 引用序交织）+ 全部段（provider 分组源数据：组间首次出现序、组内
 *  pi 返回序）；命中项不重复出现在分组段（置顶去重口径保持）。 */
function computeModelMenuSections(models: ModelSummary[] | null): {
  pinned: Array<{ kind: "row"; entry: ModelMatchEntry } | { kind: "warn"; ref: string }>;
  rest: ModelMatchEntry[];
} {
  const matches = models === null ? [] : matchModels(models);
  const cacheRefs = new Set(models === null ? [] : models.map((m) => `${m.provider}/${m.id}`));
  const matchByRef = new Map<string, ModelMatchEntry>(
    matches.map((entry) => [`${entry.model.provider}/${entry.model.id}`, entry] as const)
  );
  const pinnedRefs = [...new Set(pinnedModels)];
  const pinned: Array<{ kind: "row"; entry: ModelMatchEntry } | { kind: "warn"; ref: string }> = [];
  for (const ref of pinnedRefs) {
    const hit = matchByRef.get(ref);
    if (hit !== undefined) {
      pinned.push({ kind: "row", entry: hit });
    } else if (!cacheRefs.has(ref) && refMatchesModelFilter(ref)) {
      // Issue #132：置顶引用不在当前 modelsCache → 警示行（同受搜索过滤——命中方呈现）
      pinned.push({ kind: "warn", ref });
    }
  }
  const pinnedSet = new Set(pinnedRefs);
  const rest = matches.filter((entry) => !pinnedSet.has(`${entry.model.provider}/${entry.model.id}`));
  return { pinned, rest };
}

/** Issue #131：全部段归组序（同 provider 聚拢；组间首次出现序、组内 pi 返回序——Map 插入序稳定）。
 *  键盘可选集（syncModelMenuEntries）与渲染计划（renderModelMenu）共源——可选集序 = 展示序。 */
function groupModelEntries(rest: ModelMatchEntry[]): Array<{ provider: string; entries: ModelMatchEntry[] }> {
  const grouped = new Map<string, ModelMatchEntry[]>();
  for (const entry of rest) {
    const bucket = grouped.get(entry.model.provider);
    if (bucket === undefined) grouped.set(entry.model.provider, [entry]);
    else bucket.push(entry);
  }
  return [...grouped].map(([provider, entries]) => ({ provider, entries }));
}

/** Issue #97（U-06）+ #131：键盘导航面同步——可选集 = 展示序（置顶段行 → 全部段行，跨组
 *  导航序与视觉序一致）；空集复位归零高亮后重估（高亮重置首项）。开菜单 / 搜索过滤 /
 *  models_list 晚到 / 置顶重排四挂点同调。 */
function syncModelMenuEntries(): void {
  modelMenu.onInput("/");
  // Issue #97 口径保持：空集过渡步显式重估——reevaluate 以 highlighted >= 0 恒真复位高亮为
  // 首项（过滤/数据刷新/置顶重排后高亮重置首项的机械保证；原 main.ts 两段式 setCommands
  // 同构保留，拆分随迁注记）。
  modelMenu.setCommands([]);
  const sections = computeModelMenuSections(modelsCache);
  // Issue #131：可选集序 = 展示序（置顶段行 → provider 分组段行——跨组键盘导航与视觉序一致）
  const names = [
    ...sections.pinned.flatMap((p) => (p.kind === "row" ? [`${p.entry.model.provider}/${p.entry.model.id}`] : [])),
    ...groupModelEntries(sections.rest).flatMap((g) =>
      g.entries.map((entry) => `${entry.model.provider}/${entry.model.id}`)
    ),
  ];
  modelMenu.setCommands(names.map((name) => ({ name })));
}

/** Issue #97（U-06）：重渲染后搜索框焦点保持（B-⑨ 既有口径提取单源：重建节点重聚焦 +
 *  光标归位尾部——键盘导航/过滤重渲染后键盘链不断链）。 */
function refocusModelMenuSearch(): void {
  const fresh = document.getElementById("model-search") as HTMLInputElement | null;
  if (fresh) {
    fresh.focus();
    fresh.setSelectionRange(fresh.value.length, fresh.value.length);
  }
}

/** Issue #97（U-06）：模型行选中单源（click 与键盘 Enter 同路径）——#80 运行态守卫原样
 *  保留（toast + set_model 零派发 + 菜单不关，「可看不可选」双通道同判）；idle 派发
 *  set_model（B-⑨ 通道零改动）+ 关菜单。 */
function selectModelItem(model: ModelSummary): void {
  if (isRunning()) {
    showToast(d("model.menu.lockedToast"));
    return;
  }
  post({ kind: "set_model", provider: model.provider, modelId: model.id });
  // Issue #135：乐观更新——选中即改本地态（底部钮图标/名称就地刷新，无网络等待感）；
  // 失败回滚经宿主 set_model_failed 回执（applySetModelFailed），权威覆盖经 model_info 既有路径。
  // Issue #216：乐观帧携 ModelSummary.name（选中即显名称首段；缺省 → 展示回退链）。
  applyOptimisticModel(model.provider, model.id, model.name);
  closeModelMenu();
}

/** B-⑨ 即时过滤（命中集面）：非通配路径 = 既有大小写不敏感子串匹配（provider/id/name +
 *  #78 inputs 模态域，行为零变化）；Issue #133 通配路径 = 过滤词含 `*` 时构造 glob 正则
 *  （`*` → `.*`，其余字符转义，^…$ 全串锚；匹配域 provider/id 与 name，#78 模态域不动），
 *  正则按模式串缓存（64 上限全清）。命中携带 label 命中区间（通配 = 整串单区间；非通配 =
 *  label 全部非重叠出现）供行内高亮分片（textContent 分段拼接，零 innerHTML——CSP 口径保持）。 */
function matchModels(models: ModelSummary[]): ModelMatchEntry[] {
  const q = modelSearchText.trim().toLowerCase();
  if (q.length === 0) return models.map((model) => ({ model, ranges: [] }));
  const wildcard = q.includes("*");
  const regex = wildcard ? compileModelSearchRegex(q) : null;
  const entries: ModelMatchEntry[] = [];
  for (const m of models) {
    const label = `${m.provider}/${m.id}`;
    const labelLower = label.toLowerCase();
    const nameLower = typeof m.name === "string" ? m.name.toLowerCase() : null;
    let matched = false;
    let ranges: Array<[number, number]> = [];
    if (wildcard && regex !== null) {
      // Issue #133：通配域 = provider/id 与 name（spec 明示；vision 搜索域 #78 不动）
      if (regex.test(labelLower)) {
        matched = true;
        ranges = [[0, label.length]]; // ^…$ 全串锚定——命中区间 = 整 label
      } else if (nameLower !== null && regex.test(nameLower)) {
        matched = true;
      }
    } else if (!wildcard) {
      if (labelLower.includes(q)) {
        matched = true;
        ranges = substringRanges(labelLower, q);
      } else if (nameLower !== null && nameLower.includes(q)) {
        matched = true;
      } else if (
        // Issue #78：模态域（原始 inputs 数组 + image 同义检索词 vision/图片；纯 text 模态零追加）
        Array.isArray(m.inputs) &&
        (m.inputs.join(" ").toLowerCase().includes(q) ||
          (m.inputs.includes("image") && ["vision", "图片"].some((w) => w.includes(q))))
      ) {
        matched = true;
      }
    }
    if (matched) entries.push({ model: m, ranges });
  }
  return entries;
}

/** Issue #133：非通配命中区间（hay 内 needle 全部非重叠出现，左向右扫描）。 */
function substringRanges(hay: string, needle: string): Array<[number, number]> {
  const ranges: Array<[number, number]> = [];
  if (needle.length === 0) return ranges;
  let at = hay.indexOf(needle);
  while (at !== -1) {
    ranges.push([at, at + needle.length]);
    at = hay.indexOf(needle, at + needle.length);
  }
  return ranges;
}

/** Issue #179：label 命中区间 → id 显示段区间（行名改纯 id 后的分片落位换算——label =
 *  provider + "/" + id，id 段起点 = label.length - id.length；provider 段命中的区间整体落于
 *  id 外 → 摘除（行无分片但保持可见——搜索域 provider/id/name 不动）。 */
function clipModelRangesToId(ranges: Array<[number, number]>, label: string, id: string): Array<[number, number]> {
  // Issue #216：id 形参 = 展示文本（label 尾段——名称首段/末段/全串三态；非尾段形态调用侧前置
  // endsWith 守卫零分片）；区间坐标语义零变化（#133 口径）。
  const idStart = label.length - id.length;
  const clipped: Array<[number, number]> = [];
  for (const [start, end] of ranges) {
    const from = Math.max(start, idStart);
    const to = Math.min(end, label.length);
    if (to > from) clipped.push([from - idStart, to - idStart]);
  }
  return clipped;
}

/** Issue #216：模型展示名单源（底部钮与菜单行共源；状态栏同步面 = extension.ts 同构
 *  双端单源——对表见任务单 TASK-110 §3，对齐单测 = model-name-batchP17 矩阵锚）。
 *  三段回退链：①名称首段（名称按「·」分段取首段 trim——与名称构造格式「Model X5.3 ·
 *  Route · Relay」对齐；无「·」整串即首段；首段空白视同缺失）→ ②id 末段（ref 按分隔符
 *  `/`/`:` 取末分隔位后段——多段网关 id relay-prefix/route-token/model-x5.3 →
 *  model-x5.3，不再整串直显）→ ③id 全串（无分隔位/末段空时整串——无分隔自定义形态
 *  整串显示口径承接 modelIdFromRef）。名称缺省不虚构。 */
export function modelDisplayText(name: string | undefined, ref: string): string {
  if (typeof name === "string") {
    const head = name.split("·")[0]!.trim();
    if (head.length > 0) return head;
  }
  const sep = Math.max(ref.lastIndexOf("/"), ref.lastIndexOf(":"));
  const tail = sep >= 0 ? ref.slice(sep + 1) : ref;
  return tail.length > 0 ? tail : ref;
}

/** Issue #133：glob 正则构造（`*` → `.*`，其余字符正则转义——转义字符不炸；^…$ 全串锚，
 *  大小写不敏感）+ 模式串缓存（64 上限全清）。 */
function compileModelSearchRegex(pattern: string): RegExp {
  const cached = modelSearchRegexCache.get(pattern);
  if (cached !== undefined) return cached;
  const source = pattern
    .split("*")
    .map((segment) => segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  const regex = new RegExp(`^${source}$`, "i");
  if (modelSearchRegexCache.size >= MODEL_SEARCH_REGEX_CACHE_MAX) modelSearchRegexCache.clear();
  modelSearchRegexCache.set(pattern, regex);
  return regex;
}

/** Issue #132：不可用置顶警示引用受同一搜索过滤（ref 域与行 label 同源：非通配子串 / 通配 glob）。 */
function refMatchesModelFilter(ref: string): boolean {
  const q = modelSearchText.trim().toLowerCase();
  if (q.length === 0) return true;
  if (q.includes("*")) {
    const regex = compileModelSearchRegex(q);
    return regex.test(ref.toLowerCase());
  }
  return ref.toLowerCase().includes(q);
}

/** Issue #78：单价 chip 文本（两位小数；「$0.80/$2.00」输入/输出对——两价齐备方成对，缺省不渲染）。 */
function formatPricePair(costInput: number, costOutput: number): string {
  return `$${costInput.toFixed(2)}/$${costOutput.toFixed(2)}`;
}

/** Issue #175（信令重设计）：运行中显式提示行——B-⑨ 容器整体压暗（opacity .62）读作
 *  「渲染坏了」退役，锁定信令改由「顶部提示行解释原因 + 行级压暗」组合承载；文案 d() 单源
 *  （model.menu.lockedNote，zh-CN/en 两包）。功能面零触碰（selectModelItem/togglePinModel
 *  守卫与 toast 保持）。挂/摘同源双挂点（勿第三挂点分叉）：renderModelMenu 渲染挂点 +
 *  applyModelMenuLockState 翻转挂点（run_state 翻转在开菜单就地挂/摘，不重渲染防搜索框
 *  焦点丢失）。挂载位 = #model-search 后一槽（.model-note 族同槽：loading/none/noMatch
 *  注记行同位——原因解释紧贴其下被锁定的列表）。 */
function buildModelMenuRunningNote(): HTMLElement {
  const note = document.createElement("div");
  note.className = "model-menu-locknote";
  note.textContent = d("model.menu.lockedNote");
  return note;
}

/** Issue #175：提示行挂载（幂等——running 态内翻转/重渲染零重复行）。 */
function mountModelMenuRunningNote(): void {
  if (modelMenuEl.querySelector(".model-menu-locknote") !== null) return;
  const search = document.getElementById("model-search");
  modelMenuEl.insertBefore(buildModelMenuRunningNote(), search === null ? modelMenuEl.firstChild : search.nextSibling);
}

/** Issue #175：提示行摘除（idle 零提示行——非运行态零变化回归口径）。 */
function unmountModelMenuRunningNote(): void {
  modelMenuEl.querySelector(".model-menu-locknote")?.remove();
}

/**
 * Issue #80：菜单内行可看不可选——运行态行锁定态就地同步（aria-disabled + 视觉 62% 类）。
 * 行构建（buildItem）与 setRunState 翻转（在开菜单）两挂点同源；点击拦截在 click 守卫
 * （运行时零 set_model 派发 + toast），本函数仅 a11y/视觉面。
 */
function applyModelMenuLockState(running: boolean): void {
  // Issue #175：提示行随行锁定态同源翻转挂/摘（翻转挂点——渲染挂点见 renderModelMenu）。
  if (running) mountModelMenuRunningNote();
  else unmountModelMenuRunningNote();
  for (const item of modelMenuEl.querySelectorAll<HTMLButtonElement>(".model-item")) {
    if (running) {
      item.setAttribute("aria-disabled", "true");
      item.classList.add("model-item-locked");
    } else {
      item.removeAttribute("aria-disabled");
      item.classList.remove("model-item-locked");
    }
  }
  // Issue #132：行内 pin 钮随行同锁（#80 口径：运行态可看不可选——派发守卫在 togglePinModel）
  for (const pin of modelMenuEl.querySelectorAll<HTMLElement>(".model-item-pin")) {
    if (running) pin.setAttribute("aria-disabled", "true");
    else pin.removeAttribute("aria-disabled");
  }
}

/** Issue #165（批 M4）：骨架占位行（.sd-skeleton-row——styles.css 批 M4 节；行高走密度派生档）。 */
function buildSkeletonRow(): HTMLElement {
  const row = document.createElement("div");
  row.className = "sd-skeleton-row";
  row.setAttribute("aria-hidden", "true"); // 装饰占位——语义由 role=status 文本注记承载
  return row;
}

function renderModelMenu(models: ModelSummary[] | null): void {
  cancelModelMenuProgressiveRender(); // Issue #134：重渲染重置渐进计数（spec 口径）
  modelMenuEl.innerHTML = "";
  // Issue #183：内层 listbox/分节游标随重渲染重建（容器降 presentation——搜索框/提示行/注记留容器层）
  modelMenuListEl = null;
  modelMenuGroupEl = null;
  modelMenuGroupSeq = 0;
  const note = (text: string): void => {
    const el = document.createElement("div");
    el.className = "model-note";
    el.textContent = text;
    modelMenuEl.appendChild(el);
  };
  // B-⑨ 菜单顶部搜索框（即时过滤；输入不进入消息流，Enter 不选中不发送）
  const search = document.createElement("input");
  search.id = "model-search";
  search.type = "search";
  search.className = "model-search";
  search.placeholder = d("model.menu.searchPlaceholder");
  search.setAttribute("aria-label", d("model.menu.searchLabel"));
  search.autocomplete = "off";
  search.spellcheck = false;
  search.value = modelSearchText;
  search.addEventListener("input", () => {
    modelSearchText = search.value;
    syncModelMenuEntries(); // Issue #97：过滤变化重估键盘导航面（高亮重置首项）
    renderModelMenu(modelsCache);
    refocusModelMenuSearch();
  });
  search.addEventListener("keydown", (event) => {
    // Issue #97（U-06）键盘协议 + Issue #134 Home/End 直达：↑/↓/Home/End 同源——高亮就地翻转
    // （渐进渲染面下不再整树重建，搜索框节点保持 → 焦点天然不断链）；Enter 选中派发（无高亮 =
    // 无操作；有高亮 = 与 click 同源选中）；Esc 关闭并还焦模型钮（usage 卡 Esc 还焦同构）；
    // 均止传播防全局路径双触发。
    if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Home" || event.key === "End") {
      event.preventDefault(); // 搜索框内 ↑/↓ 默认光标移动语义让位菜单导航（Home/End 同理）
      event.stopPropagation();
      if (event.key === "ArrowDown") modelMenu.moveDown();
      else if (event.key === "ArrowUp") modelMenu.moveUp();
      else if (event.key === "Home") modelMenu.moveFirst(); // Issue #134：直达首项
      else modelMenu.moveLast(); // Issue #134：直达末项
      navigateModelMenuHighlight(); // 越过已渲染边界先扩展到目标行再高亮（#134 渐进面接缝）
      return;
    }
    // Issue #183（U-12-5）：纯键盘 pin 路径——Shift+P 组合键触发高亮行 pin/unpin（研发定夺
    // 留痕：P = pin 首字母、Shift 修饰与普通文本输入分路防误触；togglePinModel 单源复用——
    // 乐观重排/串行队列/运行态守卫与指针路径同判，pin 钮 aria-label 朗读语义在位；
    // preventDefault 止「P」字符落入搜索框过滤域）。
    if (event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey && event.key.toLowerCase() === "p") {
      event.preventDefault();
      event.stopPropagation();
      const picked = modelMenu.highlightedItem;
      if (picked === null) return; // 无高亮（加载中/无匹配/空集）：无操作（仅止传播防误触外层链）
      const model = (modelsCache ?? []).find((m) => `${m.provider}/${m.id}` === picked.name);
      if (model) togglePinModel(model);
      return;
    }
    if (event.key === "Escape") {
      event.stopPropagation();
      closeModelMenu();
      modelBtn.focus(); // U-06：关闭后还焦模型钮（开合触发钮——usage 卡 Esc 还焦同构）
      return;
    }
    if (event.key === "Enter" && !event.isComposing) {
      event.stopPropagation();
      const picked = modelMenu.highlightedItem;
      if (picked === null) return; // 无高亮（加载中/无匹配/空集）：无操作（仅止传播防误触外层链）
      const model = (modelsCache ?? []).find((m) => `${m.provider}/${m.id}` === picked.name);
      if (model) selectModelItem(model); // 有高亮：选中派发（与 click 路径同源，含 #80 守卫）
      return;
    }
  });
  modelMenuEl.appendChild(search);
  // Issue #175 渲染挂点：运行中开菜单/在开重渲染时提示行随渲染注入（翻转挂点 = applyModelMenuLockState）。
  if (isRunning()) mountModelMenuRunningNote();
  if (models === null) {
    // Issue #165（批 M4）：列表型加载面骨架——占位行 shimmer 脉冲（关动效静态呈现结构）；
    // 文本注记保留为可访问语义（role=status——动效仅视觉层）；数据到达 renderModelMenu
    // 全量重建即替换（零残留——上方 innerHTML="" 单源清场）。
    const box = document.createElement("div");
    box.className = "model-menu-loading";
    box.setAttribute("role", "status");
    for (let i = 0; i < 3; i++) box.appendChild(buildSkeletonRow());
    modelMenuEl.appendChild(box);
    note(d("model.menu.loading"));
    return;
  }
  if (models.length === 0) {
    note(d("model.menu.none"));
    return;
  }
  const sections = computeModelMenuSections(models);
  if (sections.pinned.length === 0 && sections.rest.length === 0) {
    note(d("model.menu.noMatch"));
    return;
  }
  // Issue #131/#132/#134：渲染计划——置顶段（命中行 + 不可用警示行按 pinned 引用序交织）+
  // provider 分组段（组间首次出现序、组内 pi 返回序；组头品牌图标 + 显示名——装饰节点）。
  const plan: ModelMenuPlanNode[] = [];
  if (sections.pinned.length > 0) {
    plan.push({ kind: "group", label: d("model.menu.pinnedGroup") });
    for (const p of sections.pinned) {
      plan.push(p.kind === "row" ? { kind: "row", entry: p.entry } : { kind: "warn", ref: p.ref });
    }
  }
  // Issue #131 归组（groupModelEntries 单源——与键盘可选集同序）：同 provider 聚拢一组，
  // 组间首次出现序、组内 pi 返回序。
  for (const group of groupModelEntries(sections.rest)) {
    plan.push({ kind: "group", label: group.provider, provider: group.provider });
    for (const entry of group.entries) plan.push({ kind: "row", entry });
  }
  modelMenuPlan = plan;
  modelMenuRenderStep = MODEL_RENDER_STEP_INIT;
  // Issue #183：内层 listbox 重建（容器降 presentation——语义真体承 role=listbox + label；
  // 注记/加载态分支无 option 成员零建实体）。加载态/空态/无匹配分支零内层实体（注记直接挂容器）。
  const list = document.createElement("div");
  list.className = "model-menu-list";
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", d("model.menu.listLabel"));
  modelMenuEl.appendChild(list);
  modelMenuListEl = list;
  appendModelMenuPlanNodes(Math.min(modelMenuPlan.length, MODEL_MENU_FIRST_BATCH)); // Issue #134 首帧批量
  if (modelMenuRenderedCount < modelMenuPlan.length) {
    modelMenuRafHandle = requestAnimationFrame(drainModelMenuRender); // 余量 rAF 分批到达
  }
  refreshModelMenuHighlight(); // 开面默认高亮首项就地落位（Issue #97 开面口径保持）
}

/** Issue #131：组头（.model-group-label 既有类复用）——provider 组头 = 品牌图标（#128
 *  providerIconNode）+ provider 显示名；置顶组头纯文本。组头为装饰节点：不入
 *  CommandMenuState 可选集（↑/↓/Home/End/Enter 不得停留组头——可选集仅含模型行）。 */
function buildModelGroupLabel(label: string, provider?: string): HTMLDivElement {
  const groupLabel = document.createElement("div");
  groupLabel.className = "model-group-label";
  if (provider !== undefined) {
    const icon = document.createElement("span");
    icon.className = "model-group-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.appendChild(providerIconNode(provider));
    groupLabel.appendChild(icon);
  }
  groupLabel.appendChild(document.createTextNode(label));
  return groupLabel;
}

/** Issue #132：不可用置顶警示行——内联 SVG 警示三角（WARNING_ICON_D 单源，#96 零 emoji 口径）+「ref · 当前不可用」；
 *  非交互行（role=option + aria-disabled，不入可选集，零选中/pin 语义）。Issue #179：警示行主名保持
 *  全 ref（无组头上下文的警告性质信息保全——issue 正文第 8 点；文案「当前不可用」经 #183 U-12-2
 *  收编 d() 单源 model.menu.unavailable）。 */
function buildModelWarnRow(ref: string): HTMLDivElement {
  const row = document.createElement("div");
  row.className = "model-item-warn";
  row.setAttribute("role", "option");
  row.setAttribute("aria-disabled", "true");
  const icon = document.createElement("span");
  icon.className = "model-item-warn-icon";
  icon.setAttribute("aria-hidden", "true");
  icon.appendChild(svgIcon(WARNING_ICON_D)); // 公用警示三角单源（#96 零 emoji 口径——render/messages WARNING_ICON_D）
  row.appendChild(icon);
  const text = document.createElement("span");
  text.className = "model-item-warn-text";
  text.textContent = `${ref} · ${d("model.menu.unavailable")}`;
  row.appendChild(text);
  return row;
}

/** Issue #183：组头分节（role=group wrapper）——组头 label 入节且 aria-labelledby 挂接（optgroup
 *  形态：listbox 持 group/option 合规成员；wrapper display:contents 布局透明，视觉序不变）。 */
function buildModelGroupSection(label: string, provider?: string): HTMLElement {
  const seq = modelMenuGroupSeq;
  modelMenuGroupSeq += 1;
  const labelId = `model-menu-group-${seq}`;
  const wrap = document.createElement("div");
  wrap.className = "model-menu-group";
  wrap.setAttribute("role", "group");
  wrap.setAttribute("aria-labelledby", labelId);
  const labelEl = buildModelGroupLabel(label, provider);
  labelEl.id = labelId;
  wrap.appendChild(labelEl);
  return wrap;
}

/** Issue #134：计划节点 → DOM（首帧与分批 append 共源；行 = buildModelItem；组头分节重建在
 *  appendModelMenuPlanNodes（#183）——此处仅行/警示行两形态）。 */
function buildModelMenuNode(node: Extract<ModelMenuPlanNode, { kind: "row" | "warn" }>): HTMLElement {
  if (node.kind === "warn") return buildModelWarnRow(node.ref);
  return buildModelItem(node.entry);
}

/** Issue #134：计划批量入 DOM（目标界含；渐进游标单源推进；#183：目标 = 内层 listbox，
 *  组头节点建节并切换后续行归属）。 */
function appendModelMenuPlanNodes(target: number): void {
  while (modelMenuRenderedCount < target && modelMenuRenderedCount < modelMenuPlan.length) {
    const node = modelMenuPlan[modelMenuRenderedCount];
    modelMenuRenderedCount++;
    if (node.kind === "group") {
      const section = buildModelGroupSection(node.label, node.provider);
      (modelMenuListEl ?? modelMenuEl).appendChild(section);
      modelMenuGroupEl = section;
      continue;
    }
    (modelMenuGroupEl ?? modelMenuListEl ?? modelMenuEl).appendChild(buildModelMenuNode(node));
  }
}

/** Issue #134：rAF 分批到达——自适应步长按帧预算调节（超预算减半至 MIN，预算内步进至 MAX）。 */
function drainModelMenuRender(): void {
  modelMenuRafHandle = null;
  if (modelMenuRenderedCount >= modelMenuPlan.length) return;
  const startedAt = performance.now();
  appendModelMenuPlanNodes(Math.min(modelMenuPlan.length, modelMenuRenderedCount + modelMenuRenderStep));
  const elapsed = performance.now() - startedAt;
  if (elapsed > MODEL_RENDER_FRAME_BUDGET_MS) {
    modelMenuRenderStep = Math.max(MODEL_RENDER_STEP_MIN, Math.floor(modelMenuRenderStep / 2));
  } else {
    modelMenuRenderStep = Math.min(MODEL_RENDER_STEP_MAX, modelMenuRenderStep + MODEL_RENDER_STEP_GROW);
  }
  if (modelMenuRenderedCount < modelMenuPlan.length) {
    modelMenuRafHandle = requestAnimationFrame(drainModelMenuRender);
  }
}

/** Issue #134：渐进面取消/复位（关闭/重渲染两挂点；在途 rAF 天折 + 计划清空；#183：分节
 *  游标随清——重渲染重建）。 */
function cancelModelMenuProgressiveRender(): void {
  if (modelMenuRafHandle !== null) {
    cancelAnimationFrame(modelMenuRafHandle);
    modelMenuRafHandle = null;
  }
  modelMenuPlan = [];
  modelMenuRenderedCount = 0;
  modelMenuGroupEl = null;
}

/** Issue #134：键盘高亮越过已渲染边界 → 先同步扩展至目标行再高亮（渐进渲染与键盘协议接缝）。 */
function extendModelMenuRenderToLabel(label: string): void {
  if (modelMenuRenderedCount >= modelMenuPlan.length) return;
  const target = modelMenuPlan.findIndex(
    (node) => node.kind === "row" && `${node.entry.model.provider}/${node.entry.model.id}` === label
  );
  if (target === -1 || target < modelMenuRenderedCount) return;
  appendModelMenuPlanNodes(target + 1);
}

/** Issue #97/#134：高亮就地翻转（data-model-ref 锚行匹配；整树重建退役——渐进面下键盘导航
 *  不重置首帧计数、搜索框节点保持即焦点保持；高亮行视口就近跟随）。 */
function refreshModelMenuHighlight(): void {
  const picked = modelMenu.highlightedItem?.name ?? null;
  for (const row of modelMenuEl.querySelectorAll<HTMLButtonElement>(".model-item")) {
    const isActive = row.getAttribute("data-model-ref") === picked;
    row.classList.toggle("model-item-active", isActive);
    if (isActive && typeof row.scrollIntoView === "function") {
      row.scrollIntoView({ block: "nearest" });
    }
  }
}

/** Issue #97/#134：键盘导航同步入口（↑/↓/Home/End 共源）。 */
function navigateModelMenuHighlight(): void {
  const picked = modelMenu.highlightedItem;
  if (picked === null) return;
  extendModelMenuRenderToLabel(picked.name);
  refreshModelMenuHighlight();
}

/** B-⑨ 模型行构建（#78 三区结构 + #97 data-model-ref 高亮锚 + #133 命中分片高亮 +
 *  #132 行内 pin 钮；#80 运行态行锁定守卫保持）。 */
function buildModelItem(entry: ModelMatchEntry): HTMLButtonElement {
  const model = entry.model;
  const label = `${model.provider}/${model.id}`;
  const isCurrent = label === currentModelRef(); // 【M1 拆分】currentModel 由 ../main 单源持有（getter 接线）
  const isHighlighted = modelMenu.highlightedItem?.name === label; // Issue #97（U-06）：键盘高亮行（开菜单默认首项）
  const isPinned = pinnedModels.includes(label); // Issue #132：pin 钮态（乐观本地置顶同源）
  const option = document.createElement("button");
  option.type = "button";
  option.className = `model-item${isCurrent ? " model-item-current" : ""}${isHighlighted ? " model-item-active" : ""}${isRunning() ? " model-item-locked" : ""}`;
  option.setAttribute("role", "option");
  option.setAttribute("data-model-ref", label); // Issue #97/#134：高亮就地翻转锚（整树重建退役）——#179 内部匹配键零改动（键盘导航/勾选/pin/选中派发/#97 高亮全挂此键）
  // Issue #179：可达性语义保全——行名聚焦纯 id 后 aria-label 承完整 ref（AT 读全名；
  // 视觉聚焦与读屏信息全量不冲突）；name-from-content 退位后 chip 语义由各自 aria-label 承接。
  option.setAttribute("aria-label", label);
  if (isCurrent) option.setAttribute("aria-selected", "true");
  // Issue #80：运行中行可看不可选（aria-disabled + 点击拦截零派发 + toast；见下方 click 守卫）
  if (isRunning()) option.setAttribute("aria-disabled", "true");
  // Issue #78：模型行主行（名/勾选标记 + 元信息 chip 组）；#179：desc 次行整行退役（provider 组头已示、行名即模型——三重冗余消除）
  const main = document.createElement("span");
  main.className = "model-item-main";
  // Issue #128/#140：行首 provider 品牌图标（双参面 = ModelSummary 干净 provider/id 字段——
  // 模型名级/聚合解析链数据面之一；#128 落位原为单参 provider，#140 扩参零协议改动）。
  // .model-item-main 首子——main flex-basis 100% 语境下行外首子会被挤入独立 wrap 行。
  // aria-hidden 装饰面（行语义由 name 文本 + 行/pin aria-label 承载——#179 desc 退役后口径）。
  const providerIcon = document.createElement("span");
  providerIcon.className = "model-item-icon";
  providerIcon.setAttribute("aria-hidden", "true");
  providerIcon.appendChild(providerIconNode(model.provider, model.id));
  main.appendChild(providerIcon);
  const name = document.createElement("span");
  name.className = "model-item-name";
  // Issue #216（批 P17）：行主名 = modelDisplayText 单源（名称首段优先——#179 id 口径修订，
  // 行/置顶段/分组段三形态统一；多段网关 id 无名落末段不再整串直显）；Issue #95（U-04）
  // title 悬停兜底保完整 ref（长名/长 id 截断时悬停显完整 provider/id——title 与
  // aria-label 同口径保全 ref 语义面零触碰）。
  name.title = label;
  const displayText = modelDisplayText(model.name, label);
  // Issue #133+#216：命中片段分片高亮只作用于显示文本（零 innerHTML——DOMPurify/CSP
  // 口径保持）；显示文本非 label 尾段（名称形态）或命中区间落展示段外时整行无分片但
  // 保持可见（搜索域 provider/id/name 不动——纯展示面手术，#179 provider 段同构先例）
  const idRanges = label.endsWith(displayText) ? clipModelRangesToId(entry.ranges, label, displayText) : [];
  if (idRanges.length === 0) {
    name.textContent = displayText;
  } else {
    let cursor = 0;
    for (const [start, end] of idRanges) {
      if (start > cursor) name.appendChild(document.createTextNode(displayText.slice(cursor, start)));
      const hit = document.createElement("span");
      hit.className = "model-item-name-hl";
      hit.textContent = displayText.slice(start, end);
      name.appendChild(hit);
      cursor = end;
    }
    if (cursor < displayText.length) name.appendChild(document.createTextNode(displayText.slice(cursor)));
  }
  main.appendChild(name);
  if (isCurrent) {
    // 当前模型实心勾选标记（替换原 ✓ 文字前缀——标记样式类，主题色）
    const check = document.createElement("span");
    check.className = "model-item-check";
    check.setAttribute("aria-hidden", "true");
    check.textContent = "✓";
    main.appendChild(check);
  }
  const chips = document.createElement("span");
  chips.className = "model-item-chips";
  // ① 上下文窗口 chip（k/M 缩写）——缺省静默不渲染（不杜撞不占位）；Issue #183（U-12-2）：
  // title 收编 d() 单源 + aria-label 承接（行 aria-label 覆盖 name-from-content 后 chip 可达语义自立）
  if (typeof model.contextWindow === "number" && model.contextWindow > 0) {
    const cw = document.createElement("span");
    cw.className = "model-item-chip";
    cw.textContent = compactTokenCount(model.contextWindow);
    cw.title = d("model.menu.contextChip", { n: model.contextWindow.toLocaleString() });
    cw.setAttribute("aria-label", cw.title);
    chips.appendChild(cw);
  }
  // ② 输入/输出单价对 chip（两位小数）——两价齐备方渲染，缺任不渲染；Issue #183（U-12-2）
  // 同 ① 收编（title/aria-label 双承）。
  if (typeof model.costInput === "number" && typeof model.costOutput === "number") {
    const price = document.createElement("span");
    price.className = "model-item-chip";
    price.textContent = formatPricePair(model.costInput, model.costOutput);
    price.title = d("model.menu.priceChip", { in: model.costInput, out: model.costOutput });
    price.setAttribute("aria-label", price.title);
    chips.appendChild(price);
  }
  // ③ 图片输入标记 chip（仅 inputs 含 image）——title 承载可达语义；内联 SVG 承载图标
  // （#73 emoji 四罪口径：零 emoji 面，同模板头部/压缩钮内联 SVG 范式）
  if (Array.isArray(model.inputs) && model.inputs.includes("image")) {
    const img = document.createElement("span");
    img.className = "model-item-chip model-item-chip-vision";
    img.title = d("model.menu.imageAccepts");
    img.setAttribute("aria-label", d("model.menu.imageAccepts"));
    img.innerHTML =
      '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true" focusable="false"><rect x="1.5" y="2.5" width="13" height="11" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="5.5" cy="6.5" r="1.4" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M2.8 12.2l3.4-3.4 2.5 2.5 2.3-2.3 2.2 2.2" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    chips.appendChild(img);
  }
  // ④ 推理标记 chip（Issue #179：desc 次行退役迁移——与上下文窗口/价格/vision 同族，
  // 仅 reasoning === true 渲染；文案 d() 单源）。
  if (model.reasoning === true) {
    const rc = document.createElement("span");
    rc.className = "model-item-chip model-item-chip-reasoning";
    rc.textContent = d("model.menu.reasoningChip");
    chips.appendChild(rc);
  }
  if (chips.childElementCount > 0) main.appendChild(chips);
  // Issue #132：行内 pin 钮（行尾——勾选标记对侧）：aria-pressed + .is-pinned；运行态随行
  // 锁定（#80 口径可看不可选）。span[role=button] 载体（listbox 行内控制面不嵌套交互元素、
  // tabIndex -1 不抢 #97/#134 键盘链——指针路径）；点击止传播与行选中分路。键盘路径 = 行键盘
  // 协议 Shift+P 组合键（#183 U-12-5，见 search keydown——纯键盘用户置顶可达）。
  const pin = document.createElement("span");
  pin.className = `model-item-pin${isPinned ? " is-pinned" : ""}`;
  pin.setAttribute("role", "button");
  pin.setAttribute("aria-pressed", isPinned ? "true" : "false");
  // Issue #183（U-12-2）:645 收编——aria-label 全 ref 语义保全经 d() 单源（zh/en 双包）；
  // title :647 语义错位同修（未置顶态复用组头键 en "Pinned" 动词错位 → pin 动词键）。
  pin.setAttribute("aria-label", isPinned ? d("model.menu.unpinAction", { ref: label }) : d("model.menu.pinAction", { ref: label }));
  pin.tabIndex = -1;
  pin.title = isPinned ? d("model.menu.unpin") : d("model.menu.pin");
  if (isRunning()) pin.setAttribute("aria-disabled", "true");
  pin.innerHTML =
    '<svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true" focusable="false"><path d="M12 17v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 0 13 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
  pin.addEventListener("click", (event) => {
    event.stopPropagation(); // pin 与行选中分路（行 click = selectModelItem 零触发）
    togglePinModel(model);
  });
  main.appendChild(pin);
  option.appendChild(main);
  // Issue #179：desc 次行整行退役（provider/name/reasoning 三重冗余消除——reasoning 迁 ④ chip）。
  option.addEventListener("click", () => {
    // Issue #97（U-06）：选中单源化（selectModelItem）——click 与键盘 Enter 同路径，
    // #80 运行中可看不可选守卫内聚单源（双通道同判：运行时零 set_model 派发 + toast，
    // 菜单开合/搜索/浏览不受影响）；idle 切换走 B-⑨ 既有 set_model 通道零改动。
    selectModelItem(model);
  });
  return option;
}

/** Issue #132：行内 pin/unpin——乐观更新（菜单即时重排）+ 入队串行派发；运行态 #80 口径
 *  行锁定（可看不可选，零派发）。 */
function togglePinModel(model: ModelSummary): void {
  if (isRunning()) return; // #80：运行态行锁定（pin 同面——aria-disabled 视觉 + 点击零派发）
  const ref = `${model.provider}/${model.id}`;
  const wasPinned = pinnedModels.includes(ref);
  const prevIndex = wasPinned ? pinnedModels.indexOf(ref) : -1;
  pinnedModels = wasPinned ? pinnedModels.filter((r) => r !== ref) : [...pinnedModels, ref];
  modelPinQueue.push({
    requestId: crypto.randomUUID(), // Issue #132 spec：requestId = crypto.randomUUID()
    provider: model.provider,
    modelId: model.id,
    ref,
    pinned: !wasPinned,
    prevIndex,
  });
  pumpModelPinQueue();
  syncModelMenuEntries(); // 键盘可选集随置顶重排（展示序 = 可选集序）
  renderModelMenu(modelsCache); // 乐观重排（渐进计数随重渲染重置——#134 spec 口径）
  refocusModelMenuSearch();
}

/** Issue #132：队列泵——串行派发（仅一在途：宿主读改写零并发竞态）+ 30s 超时按失败回滚。 */
function pumpModelPinQueue(): void {
  if (modelPinInFlight !== null || modelPinQueue.length === 0) return;
  const op = modelPinQueue.shift();
  if (op === undefined) return;
  modelPinInFlight = op;
  post({ kind: "set_model_pin", requestId: op.requestId, provider: op.provider, modelId: op.modelId, pinned: op.pinned });
  modelPinTimeoutHandle = setTimeout(() => {
    if (modelPinInFlight !== op) return; // 已被回执兑付（防双触发）
    modelPinInFlight = null;
    modelPinTimeoutHandle = null;
    rollbackModelPin(op);
    showToast(d("model.menu.pinTimeout"));
    if (!modelMenuEl.hidden) {
      syncModelMenuEntries();
      renderModelMenu(modelsCache);
      refocusModelMenuSearch();
    }
    pumpModelPinQueue();
  }, MODEL_PIN_TIMEOUT_MS);
}

/** Issue #132：失败/超时回滚 = 逆操作应用（pin → 摘除；unpin → 复插原位）——并发安全
 *  （非快照覆盖，他请求成功面不误伤）。 */
function rollbackModelPin(op: ModelPinRequest): void {
  if (op.pinned) {
    pinnedModels = pinnedModels.filter((r) => r !== op.ref);
  } else if (!pinnedModels.includes(op.ref)) {
    pinnedModels.splice(Math.min(op.prevIndex < 0 ? pinnedModels.length : op.prevIndex, pinnedModels.length), 0, op.ref);
  }
}

modelBtn.addEventListener("click", () => {
  if (!modelMenuEl.hidden) {
    closeModelMenu();
    return;
  }
  modelMenuEl.hidden = false;
  motionEnter(modelMenuEl); // Issue #156/#158（批 M4）：弹层家族入场编排（底锚 origin bottom）
  modelSearchText = ""; // 每次打开全新过滤面
  syncModelMenuEntries(); // Issue #97（U-06）：开菜单即估键盘导航面（空集重估 → 默认高亮首项）
  renderModelMenu(modelsCache);
  post({ kind: "request_models" }); // 每次打开刷新列表（与状态栏/命令面板入口同源）
  const search = document.getElementById("model-search") as HTMLInputElement | null;
  search?.focus(); // 搜索框随打开即聚焦（键盘直达）；焦点回流由 Esc（#97 还焦模型钮）与外点关闭承接
});

// 点击菜单外区域 / Esc 关闭模型列表
export function handleModelMenuDismiss(target: EventTarget | null, key?: string): void {
  if (modelMenuEl.hidden) return;
  if (key === "Escape") {
    closeModelMenu();
    modelBtn.focus(); // Issue #97（U-06）：Esc 关闭后还焦模型钮（usage 卡 Esc 还焦先例同构——任意焦点位 Esc 同判）
    return;
  }
  if (target instanceof Node && !modelMenuEl.contains(target) && !modelBtn.contains(target)) {
    closeModelMenu();
  }
}

document.addEventListener("click", (event) => handleModelMenuDismiss(event.target));
// Issue #79：信息卡外点收起接线（与 model-menu dismiss 独立——卡与菜单非互斥开合）


// ---------- 【M1 拆分】main.ts 消费面导出（handleHostMessage 三分支 + setRunState 联动 + dismiss） ----------

/** Issue #97/#130：models_list 到达（晚到/刷新/监视器补推共源）——缓存赋值 + 键盘可选集重估 + 菜单在开则重渲染（焦点在菜单内则复位搜索框——键盘链不因数据刷新断链）。 */
export function applyModelsList(models: ModelSummary[]): void {
  modelsCache = models;
  syncModelMenuEntries();
  if (!modelMenuEl.hidden) {
    const focusInMenu = modelMenuEl.contains(document.activeElement);
    renderModelMenu(modelsCache);
    if (focusInMenu) refocusModelMenuSearch();
  }
}

/** Issue #132：pin 回执处理（requestId 对账；串行队列仅一在途，未知回执零动作）。 */
export function applyModelPinResult(msg: Extract<HostToWebview, { kind: "model_pin_result" }>): void {
  const op = modelPinInFlight;
  if (op === null || op.requestId !== msg.requestId) return;
  if (modelPinTimeoutHandle !== null) {
    clearTimeout(modelPinTimeoutHandle);
    modelPinTimeoutHandle = null;
  }
  modelPinInFlight = null;
  if (msg.ok) {
    if (Array.isArray(msg.pinnedModels)) {
      pinnedModels = msg.pinnedModels.filter((p): p is string => typeof p === "string");
    }
  } else {
    rollbackModelPin(op);
    showToast(d("model.menu.pinFailed"));
  }
  if (!modelMenuEl.hidden) {
    syncModelMenuEntries(); // 键盘可选集随权威态重排
    renderModelMenu(modelsCache);
    refocusModelMenuSearch();
  }
  pumpModelPinQueue(); // 队列串行：兑付后派发下一条
}

/** Issue #58 B-⑨：config.pinnedModels 载荷接入（旧 host 不发 → 缺省空数组 = 无置顶分组）。 */
export function applyPinnedModelsConfig(raw: unknown): void {
  pinnedModels = Array.isArray(raw) ? raw.filter((p): p is string => typeof p === "string") : [];
}

/** A-②/B-⑨/#80（Issue #58/#132）：运行态翻转联动——模型钮 wait 态 + 菜单 wait 态 +
 *  在开菜单行锁定（含 #132 pin 钮同锁）；就地更新 aria-disabled/视觉 62%——不重渲染防搜索框焦点丢失。
 *  【M1 拆分】原 setRunState 内联段收敛单源（main.ts setRunState 调用）。 */
export function applyModelMenuRunState(running: boolean): void {
  modelBtn.classList.toggle("running", running);
  modelMenuEl.classList.toggle("running", running);
  if (!modelMenuEl.hidden) applyModelMenuLockState(running);
}
