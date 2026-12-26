// 输入框自定义撤销历史（Issue #166，批 M5）：接管 textarea 系统撤销栈。
// 现状根因：原生撤销栈不可控（粒度每键一档、清空即归零——A-⑦ 草稿搁置/发送清空后
// 原生历史丢失；! Shell 变身透明文字路径同样依赖原生栈）。本模块以显式栈 + 键盘接管
// 替代原生栈：
//   · 快捷键接管：Ctrl/Cmd+Z 撤销、Shift+Z 重做（平台判定 = 接受 Ctrl 或 Cmd 任一修饰，
//     mac=Cmd / win=Ctrl 双路径零 UA 嗅探——确定性优先）；IME 合成中不拦截；
//   · 同类型合并（amend）：连续同 type 编辑且编辑起点 = 上一编辑落点（光标收在同组
//     末尾）→ 合并为一档（按输入串撤销，非每字符一档）；
//   · 精确粒度：beforeinput 捕获编辑前状态（值 + 选区）；input 事件仅当值实际变化才
//     成条目（选区变化零条目）；程序化编辑（chip 插入/宿主预填）走显式 recordProgrammatic；
//   · 栈深 200（超深移除最旧，undo/redo 同构）；新编辑入栈即清 redo（标准语义）；
//   · 随草稿持久化：saveState()/restoreDraftState() 序列化双栈 + 当前值/选区 →
//     A-⑧ 搁置/恢复连撤销历史一起还原（搁置后拿回仍可 Z）；
//   · 发送成功后 reset()（语义断点，栈清空）。
// jsdom 口径：beforeinput 可构造（InputEvent）；无 beforeinput 的直改值路径归
// 「未知源」条目（programmatic 分支）——测试/降级双兜底，零静默丢失。

/** 撤销/重做栈深上限（Issue #166 正文「栈深 200」；undo/redo 同构）。 */
export const UNDO_STACK_MAX = 200;

/** 条目序列化面（草稿持久化载荷；字段全量非可选——形状校验判据）。 */
export interface SerializedUndoEntry {
  before: string;
  after: string;
  /** 编辑前选区（撤销恢复位） */
  selB: number;
  selE: number;
  /** 编辑后选区（重做恢复位 + 合并连续性判据） */
  aB: number;
  aE: number;
  /** 条目类型（typing/delete/paste/other/programmatic——同类型才可合并） */
  type: string;
}

/** 撤销历史快照（草稿搁置载荷：双栈 + 当前值/选区）。 */
export interface SerializedUndoState {
  undo: SerializedUndoEntry[];
  redo: SerializedUndoEntry[];
  value: string;
  selB: number;
  selE: number;
}

/** 撤销应用回调（main.ts 派生刷新单源：变身态/高度/钮态/补全菜单）。 */
export type UndoRestoreListener = (value: string, selB: number, selE: number) => void;

interface LiveEntry extends SerializedUndoEntry {}

interface Snapshot {
  value: string;
  selB: number;
  selE: number;
}

/** beforeinput inputType → 条目类型（同类型合并的分组键）。 */
function classifyInput(inputType: string | undefined): string {
  switch (inputType) {
    case "insertText":
    case "insertCompositionText":
      return "typing";
    case "insertLineBreak":
      return "break";
    case "deleteContentBackward":
    case "deleteContentForward":
    case "deleteByCut":
    case "deleteByComposition":
      return "delete";
    case "insertFromPaste":
    case "insertFromDrop":
      return "paste";
    default:
      return "other";
  }
}

function snapshotOf(inputEl: HTMLTextAreaElement): Snapshot {
  return { value: inputEl.value, selB: inputEl.selectionStart ?? 0, selE: inputEl.selectionEnd ?? 0 };
}

/** 撤销历史快照形状校验（getState 恢复容错——旧载荷无 undo 字段 → false 兜底）。 */
export function isValidUndoState(raw: unknown): raw is SerializedUndoState {
  if (typeof raw !== "object" || raw === null) return false;
  const s = raw as Partial<SerializedUndoState>;
  if (typeof s.value !== "string") return false;
  if (!Array.isArray(s.undo) || !Array.isArray(s.redo)) return false;
  const entryOk = (e: unknown): boolean => {
    if (typeof e !== "object" || e === null) return false;
    const t = e as Partial<SerializedUndoEntry>;
    return (
      typeof t.before === "string" &&
      typeof t.after === "string" &&
      typeof t.selB === "number" &&
      typeof t.selE === "number" &&
      typeof t.aB === "number" &&
      typeof t.aE === "number" &&
      typeof t.type === "string"
    );
  };
  return s.undo.every(entryOk) && s.redo.every(entryOk);
}

export interface UndoHistoryController {
  /** 撤销一档（栈空返 false）。 */
  undo(): boolean;
  /** 重做一档（栈空返 false）。 */
  redo(): boolean;
  /** 程序化编辑显式记录（调用点 = 值已改后：与 lastKnown 差异成条目，零合并）。 */
  recordProgrammatic(): void;
  /** 采纳当前态（不入栈——旧载荷草稿恢复兜底：值已就位只同步基准）。 */
  adopt(): void;
  /** 清空双栈（发送语义断点）。 */
  reset(): void;
  /** 序列化（草稿搁置载荷）。 */
  saveState(): SerializedUndoState;
  /** 草稿恢复：应用快照（值 + 选区 + 双栈）并派生刷新。 */
  restoreDraftState(state: SerializedUndoState): void;
}

/**
 * 创建撤销历史控制器（键盘接管 + beforeinput/input 监听内聚；main.ts 唯一实例）。
 * keydown 拦截在监听序首位（创建点先于 main.ts 输入监听注册），Z 键与 Enter/菜单
 * 导航零冲突；stopImmediatePropagation 防后续监听重复消费。
 */
export function createUndoHistory(inputEl: HTMLTextAreaElement, onRestore: UndoRestoreListener): UndoHistoryController {
  let undoStack: LiveEntry[] = [];
  let redoStack: LiveEntry[] = [];
  let last: Snapshot = snapshotOf(inputEl);
  let pre: Snapshot | null = null;

  const apply = (value: string, selB: number, selE: number): void => {
    inputEl.value = value;
    inputEl.selectionStart = selB;
    inputEl.selectionEnd = selE;
    last = { value, selB, selE };
    onRestore(value, selB, selE);
  };

  const pushEntry = (entry: LiveEntry): void => {
    undoStack.push(entry);
    redoStack = []; // 新编辑入栈即清 redo（标准撤销语义）
    while (undoStack.length > UNDO_STACK_MAX) undoStack.shift(); // 超深移除最旧
  };

  const undo = (): boolean => {
    const entry = undoStack.pop();
    if (!entry) return false;
    redoStack.push(entry);
    while (redoStack.length > UNDO_STACK_MAX) redoStack.shift();
    apply(entry.before, entry.selB, entry.selE);
    return true;
  };

  const redo = (): boolean => {
    const entry = redoStack.pop();
    if (!entry) return false;
    undoStack.push(entry);
    apply(entry.after, entry.aB, entry.aE);
    return true;
  };

  inputEl.addEventListener("keydown", (event) => {
    if (event.isComposing) return; // IME 合成中不接管（原生合成撤销归输入法）
    const key = event.key.toLowerCase();
    if (key !== "z") return;
    if (!(event.ctrlKey || event.metaKey)) return; // 平台判定：win=Ctrl / mac=Cmd 任一
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.shiftKey) redo();
    else undo();
  });

  inputEl.addEventListener("beforeinput", (event: InputEvent) => {
    pre = snapshotOf(inputEl); // 编辑前状态捕获（DOM 未变）
  });

  inputEl.addEventListener("input", (event: InputEvent) => {
    const cur = snapshotOf(inputEl);
    if (pre !== null && cur.value !== pre.value) {
      const entry: LiveEntry = {
        before: pre.value,
        after: cur.value,
        selB: pre.selB,
        selE: pre.selE,
        aB: cur.selB,
        aE: cur.selE,
        type: classifyInput(event.inputType),
      };
      // 同类型合并（amend）：上一条目为同 type 且编辑起点 = 上一落点（光标收在同组末尾）
      const top = undoStack[undoStack.length - 1];
      if (top && top.type === entry.type && top.after === entry.before && top.aB === entry.selB) {
        top.after = entry.after;
        top.aB = entry.aB;
        top.aE = entry.aE;
      } else {
        pushEntry(entry);
      }
    } else if (cur.value !== last.value) {
      // 无 beforeinput 的值变化（程序化直改值）→ 未知源条目（显式 programmatic 记录之外的兜底）
      pushEntry({ before: last.value, after: cur.value, selB: last.selB, selE: last.selE, aB: cur.selB, aE: cur.selE, type: "programmatic" });
    }
    pre = null;
    last = cur; // 选区变化不产生条目，仅同步基准
  });

  return {
    undo,
    redo,
    recordProgrammatic(): void {
      const cur = snapshotOf(inputEl);
      if (cur.value === last.value) {
        last = cur; // 值未变（仅选区变化）零条目
        return;
      }
      pushEntry({ before: last.value, after: cur.value, selB: last.selB, selE: last.selE, aB: cur.selB, aE: cur.selE, type: "programmatic" });
      last = cur;
    },
    adopt(): void {
      last = snapshotOf(inputEl);
    },
    reset(): void {
      undoStack = [];
      redoStack = [];
      last = snapshotOf(inputEl);
    },
    saveState(): SerializedUndoState {
      return {
        undo: undoStack.map((e) => ({ ...e })),
        redo: redoStack.map((e) => ({ ...e })),
        value: inputEl.value,
        selB: inputEl.selectionStart ?? 0,
        selE: inputEl.selectionEnd ?? 0,
      };
    },
    restoreDraftState(state: SerializedUndoState): void {
      undoStack = state.undo.map((e) => ({ ...e }));
      redoStack = state.redo.map((e) => ({ ...e }));
      apply(state.value, state.selB, state.selE);
    },
  };
}
