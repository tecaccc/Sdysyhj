// 输入框右键上下文菜单域（Issue #170，批 M5）：就地改键（发送键位三选/插话键位含
// auto 跟随/插话默认模式切换）+ 剪切/粘贴编辑动作。菜单形态复用弹层家族规格
// （render/contextMenu.ts 承载开合/键盘/定位）；本模块组装输入框菜单项与动作——
// main.ts 注入状态访问器与副作用通道（就地生效 = 本地态 setter + update_setting
// 持久化；剪贴板 = navigator.clipboard 通道，不可得/拒绝 → toast 兑底）。
// IME/发送链路零触碰（键位判定在 main.ts keydown 单源）；Tab 双语义同在 keydown。

import type { WebviewToHost } from "../../src/panel/messages";
import { createContextMenu } from "./contextMenu";

/** 键位值域（与 config 载荷/协议枚举一致）。 */
export type SendKeybinding = "enter" | "shiftEnter" | "ctrlEnter";
export type SteerKeybinding = "auto" | "enter" | "shiftEnter" | "ctrlEnter";

/** 注入面（main.ts 单实例注入；状态读写与派生刷新显式化）。 */
export interface ComposerContextMenuDeps {
  inputEl: HTMLTextAreaElement;
  post: (message: WebviewToHost) => void;
  sendModeEl: HTMLButtonElement;
  sendKeybinding: () => SendKeybinding;
  steerKeybinding: () => SteerKeybinding;
  setSendKeybinding: (value: SendKeybinding) => void;
  setSteerKeybinding: (value: SteerKeybinding) => void;
  /** 键位热更后的占位符 {send} 插值收敛。 */
  onKeybindingChanged: () => void;
  /** 程序化编辑后的派生刷新（撤销记录 + 高度/钮态/菜单 + 占位符）。 */
  afterProgrammaticEdit: () => void;
  /** 光标插入通道（粘贴动作消费——main.ts insertAtCursor 单源）。 */
  insertAtCursor: (text: string) => void;
  showToast: (text: string) => void;
}

/** 组装并接线输入框右键菜单（contextmenu 监听内聚本模块；返回控制器供测试面）。 */
export function createComposerContextMenu(deps: ComposerContextMenuDeps) {
  /** 就地改键（本地态 + 持久化 + 占位符收敛）。 */
  const applySendKeybinding = (value: SendKeybinding): void => {
    deps.setSendKeybinding(value);
    deps.post({ kind: "update_setting", key: "sendKeybinding", value, scope: "global" });
    deps.onKeybindingChanged();
  };

  const applySteerKeybinding = (value: SteerKeybinding): void => {
    deps.setSteerKeybinding(value);
    deps.post({ kind: "update_setting", key: "steerKeybinding", value, scope: "global" });
  };

  /** 插话默认模式就地切换（sendModeEl.value + change 同源派发 + 持久化——#85 change 链）。 */
  const applyDefaultSendMode = (mode: "steer" | "followUp"): void => {
    if (deps.sendModeEl.value === mode) return;
    deps.sendModeEl.value = mode;
    deps.sendModeEl.dispatchEvent(new Event("change", { bubbles: true }));
    deps.post({ kind: "update_setting", key: "sendMode", value: mode, scope: "global" });
  };

  /** 剪切（选区非空：clipboard 写入 + 删选；环境无 clipboard → 仅删选非阻断）。 */
  const cutSelectionToClipboard = (): void => {
    const start = deps.inputEl.selectionStart ?? 0;
    const end = deps.inputEl.selectionEnd ?? 0;
    if (start === end) {
      deps.showToast("无选中文本可剪切");
      return;
    }
    const sel = deps.inputEl.value.slice(start, end);
    const finish = (): void => {
      deps.inputEl.value = deps.inputEl.value.slice(0, start) + deps.inputEl.value.slice(end);
      deps.inputEl.selectionStart = deps.inputEl.selectionEnd = start;
      deps.afterProgrammaticEdit();
    };
    const nav = navigator as { clipboard?: { writeText?: (t: string) => Promise<void> } };
    if (typeof nav.clipboard?.writeText === "function") {
      nav.clipboard.writeText(sel).then(finish).catch(() => deps.showToast("剪贴板不可用，剪切未执行"));
    } else {
      finish();
    }
  };

  /** 粘贴（clipboard 读 → 光标插入；不可得/拒绝 → toast 兑底）。 */
  const pasteFromClipboardToInput = (): void => {
    const nav = navigator as { clipboard?: { readText?: () => Promise<string> } };
    if (typeof nav.clipboard?.readText !== "function") {
      deps.showToast("剪贴板不可用，粘贴未执行");
      return;
    }
    nav.clipboard
      .readText()
      .then((text) => {
        if (text.length > 0) deps.insertAtCursor(text);
      })
      .catch(() => deps.showToast("剪贴板读取被拒绝，粘贴未执行"));
  };

  const menu = createContextMenu(() => [
    { id: "cut", label: "剪切", kind: "action", groupTitle: "编辑", onPick: cutSelectionToClipboard },
    { id: "paste", label: "粘贴", kind: "action", onPick: pasteFromClipboardToInput },
    {
      id: "kb-enter",
      label: "Enter",
      kind: "radio",
      groupTitle: "发送键",
      checked: deps.sendKeybinding() === "enter",
      onPick: () => applySendKeybinding("enter"),
    },
    {
      id: "kb-shift",
      label: "Shift+Enter",
      kind: "radio",
      checked: deps.sendKeybinding() === "shiftEnter",
      onPick: () => applySendKeybinding("shiftEnter"),
    },
    {
      id: "kb-ctrl",
      label: "Ctrl+Enter",
      kind: "radio",
      checked: deps.sendKeybinding() === "ctrlEnter",
      onPick: () => applySendKeybinding("ctrlEnter"),
    },
    {
      id: "steer-auto",
      label: "跟随发送键",
      kind: "radio",
      groupTitle: "插话键",
      checked: deps.steerKeybinding() === "auto",
      onPick: () => applySteerKeybinding("auto"),
    },
    {
      id: "steer-enter",
      label: "Enter",
      kind: "radio",
      checked: deps.steerKeybinding() === "enter",
      onPick: () => applySteerKeybinding("enter"),
    },
    {
      id: "steer-shift",
      label: "Shift+Enter",
      kind: "radio",
      checked: deps.steerKeybinding() === "shiftEnter",
      onPick: () => applySteerKeybinding("shiftEnter"),
    },
    {
      id: "steer-ctrl",
      label: "Ctrl+Enter",
      kind: "radio",
      checked: deps.steerKeybinding() === "ctrlEnter",
      onPick: () => applySteerKeybinding("ctrlEnter"),
    },
    {
      id: "mode-steer",
      label: "引导（steer，立即送达）",
      kind: "radio",
      groupTitle: "插话默认模式",
      checked: deps.sendModeEl.value === "steer",
      onPick: () => applyDefaultSendMode("steer"),
    },
    {
      id: "mode-followUp",
      label: "排队（follow-up，本轮结束后）",
      kind: "radio",
      checked: deps.sendModeEl.value === "followUp",
      onPick: () => applyDefaultSendMode("followUp"),
    },
  ]);

  deps.inputEl.addEventListener("contextmenu", (event) => {
    event.preventDefault(); // 宿主原生菜单让位（输入框就地改键面）
    menu.open(event.clientX, event.clientY);
  });

  return menu;
}
