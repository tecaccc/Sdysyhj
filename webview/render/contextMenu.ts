// 输入框右键上下文菜单（Issue #170，批 M5）：就地改键面（发送键位三选/插话键位/
// 插话默认模式切换）+ 剪切/粘贴编辑动作。弹层家族规格复用（#85 口径）：
// --sd-popover-bg 实色背景 + --sd-shadow 投影 + motionEnter/motionExit 开合编排 +
// [hidden] 守卫；定位 = contextmenu 事件坐标（fixed 定位 + 视口边缘钳制）。
// 键盘协议：菜单容器 tabindex=-1 聚焦（不抢首项——鼠标用户零打断）；↑/↓ 环绕移焦
// 于 menuitem 项间、Esc 收起、Enter/Space 原生钮激活；外点收起（mousedown 先于
// 菜单内 click 冒泡序）。radio 组 = role=menuitemradio + aria-checked（就地改键
// 即时生效——选中即回调 + 菜单重建勾选态）。分组标题 = .sd-context-group-label。

import { motionEnter, motionExit } from "./motion";

/** 菜单项（每次 open 时由调用方重建快照——就地改键后勾选态即时收敛）。 */
export interface ContextMenuItem {
  id: string;
  label: string;
  /** radio = 可选中项（同组互斥勾选）；action = 即时动作项。 */
  kind: "radio" | "action";
  /** radio 勾选态（aria-checked + 勾选标记）。 */
  checked?: boolean;
  /** 分组标题（id 相同的相邻项归组；title 项零交互）。 */
  groupTitle?: string;
  onPick: () => void;
}

export interface ContextMenuController {
  /** 在坐标处开菜单（items 快照重建 + 编排入场 + 菜单容器聚焦）。 */
  open(x: number, y: number): void;
  /** 收起（幂等；出场编排后置 hidden）。 */
  close(): void;
  /** 在位判定。 */
  readonly isOpen: boolean;
}

/**
 * 创建上下文菜单（main.ts 唯一实例——输入框 contextmenu 消费）。items 工厂每次
 * 开菜单时调用（快照重建确定性：就地改键后的勾选态/模式态即时重估）。
 */
export function createContextMenu(itemsFactory: () => ContextMenuItem[]): ContextMenuController {
  const el = document.createElement("div");
  el.className = "sd-context-menu";
  el.setAttribute("role", "menu");
  el.setAttribute("tabindex", "-1");
  el.hidden = true;
  document.body.appendChild(el);

  let open = false;

  const itemNodes = (): HTMLElement[] => Array.from(el.querySelectorAll<HTMLElement>("[role^='menuitem']"));

  const render = (items: ContextMenuItem[]): void => {
    el.innerHTML = "";
    let lastGroup = "";
    for (const item of items) {
      if (item.groupTitle && item.groupTitle !== lastGroup) {
        lastGroup = item.groupTitle;
        const label = document.createElement("div");
        label.className = "sd-context-group-label";
        label.textContent = item.groupTitle;
        el.appendChild(label);
      }
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sd-context-item";
      btn.setAttribute("role", item.kind === "radio" ? "menuitemradio" : "menuitem");
      if (item.kind === "radio") btn.setAttribute("aria-checked", String(item.checked === true));
      const text = document.createElement("span");
      text.className = "sd-context-item-label";
      text.textContent = item.label;
      btn.appendChild(text);
      if (item.kind === "radio" && item.checked) {
        const check = document.createElement("span");
        check.className = "model-item-check"; // model-menu 当前项标记规格复用
        check.setAttribute("aria-hidden", "true");
        check.textContent = "✓";
        btn.appendChild(check);
      }
      btn.addEventListener("click", () => {
        item.onPick();
        close(); // 就地改键/动作后即收（即时生效反馈面 = 输入框行为变化本身）
      });
      el.appendChild(btn);
    }
  };

  const close = (): void => {
    if (!open) return;
    open = false;
    motionExit(el, () => {
      el.hidden = true;
      el.innerHTML = "";
    });
  };

  const focusItem = (index: number): void => {
    const nodes = itemNodes();
    if (nodes.length === 0) return;
    nodes[(index + nodes.length) % nodes.length]!.focus();
  };

  el.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const nodes = itemNodes();
      const active = document.activeElement;
      const idx = nodes.indexOf(active as HTMLElement);
      const delta = event.key === "ArrowDown" ? 1 : -1;
      focusItem(idx < 0 ? (delta > 0 ? 0 : nodes.length - 1) : idx + delta);
    }
  });

  // 外点收起（mousedown 先于菜单内 click——冒泡序防自关）；菜单本体/子树点击不收。
  document.addEventListener("mousedown", (event) => {
    if (!open) return;
    if (event.target instanceof Node && el.contains(event.target)) return;
    close();
  });

  return {
    open(x: number, y: number): void {
      if (open) close();
      render(itemsFactory());
      if (itemNodes().length === 0) return;
      open = true;
      el.hidden = false;
      // 视口边缘钳制（估算尺寸 = 渲染后 offsetHeight/Width；jsdom 0 → 坐标原样）
      const maxX = Math.max(0, window.innerWidth - el.offsetWidth - 8);
      const maxY = Math.max(0, window.innerHeight - el.offsetHeight - 8);
      el.style.left = `${Math.max(8, Math.min(x, maxX))}px`;
      el.style.top = `${Math.max(8, Math.min(y, maxY))}px`;
      motionEnter(el);
      el.focus();
    },
    close,
    get isOpen(): boolean {
      return open;
    },
  };
}
