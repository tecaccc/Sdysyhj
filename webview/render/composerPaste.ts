// 粘贴路由接线域（Issue #171 + #53，批 M5）：四路优先级 = 图片 > 路径列表 > 长文 > 文本
// （纯逻辑分类 = render/pasteRoute.ts；监听面驻输入框 = 焦点面判定——paste 事件目标即
// 焦点元素，document 级监听的等效实现，零全局劫持；研发定夺留痕任务单 §1-#171）。
// 图片路：剪贴板 image/* 项 → FileReader dataUrl → attach_image 宿主暂存（requestId
// 往返对账，15s 兑底静默丢弃——旧宿主未知成员零兼容风险）→ image_ref 回发建 chip。
// 路径列表路：多行全路径形态逐行 @file chip（单行不劫持；非法行整体回退文本）。
// 长文路：#53 折叠徽标既有语义（阈值 0 = 关闭）整体迁入本域（域搬迁注记：监听体与
// 徽标构造原驻 main.ts——批次行数守恒重锚见任务单 §0）。
// 文本路：默认插入 → input 事件即时重排（#167 立即路径标记由 main.ts 消费）。

import type { WebviewToHost } from "../../src/panel/messages";
import { classifyPaste } from "./pasteRoute";

/** 图片附件 chip 数据（path = 宿主暂存绝对路径；dataUrl = 缩略图源）。 */
export interface ImageChipData {
  path: string;
  name: string;
  dataUrl?: string;
}

/** 接线域注入面（chip 列表/钮态/光标插入等副作用通道由 main.ts 显式注入）。 */
export interface ComposerPasteDeps {
  inputEl: HTMLTextAreaElement;
  attChipRow: HTMLElement;
  post: (message: WebviewToHost) => void;
  /** #53 阈值读取面（0 = 折叠关闭）。 */
  threshold: () => number;
  /** 文本 chip 追加（路径列表/徽标承载——attachChips 归 main.ts；渲染收敛由调用方批次后
   *  统一执行：徽标 DOM 先 append 后 push，重渲染会清场徽标——R-48 既有行为保持）。 */
  pushTextChip: (text: string) => void;
  /** 文本 chip 摘除（徽标展开撤承载——R-48/#54 修复判据）。 */
  removeTextChip: (text: string) => void;
  /** chip 行重渲染（徽标 DOM 增删后收敛）。 */
  renderAttChips: () => void;
  refreshSendEnabled: () => void;
  /** 光标插入（徽标展开恢复原文）。 */
  insertAtCursor: (text: string) => void;
  /** 图片 chip 追加（缩略图 + path——attachChips 归 main.ts）。 */
  addImageChip: (data: ImageChipData) => void;
  showToast: (text: string) => void;
  imageReadFailedLabel: () => string;
  /** 常规文本粘贴的 #167 立即路径标记（一次性不缓动）。 */
  suppressNextHeightEase: () => void;
}

export interface ComposerPasteRouter {
  /** image_ref 回发接入（requestId 对账；陈旧/超时请求零动作）。返回 = chip 是否落位。 */
  applyImageRef(requestId: string, path: string, name: string): boolean;
}

/** 图片项 dataUrl 读取（FileReader 异步链路；失败 → 可行动 toast）。 */
function readImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function createComposerPasteRouter(deps: ComposerPasteDeps): ComposerPasteRouter {
  const pendingImagePastes = new Map<string, { dataUrl: string }>();
  let imageAttachSeq = 0;

  deps.inputEl.addEventListener("paste", (e: ClipboardEvent) => {
    const text = e.clipboardData?.getData("text/plain") ?? "";
    const decision = classifyPaste(e.clipboardData, text, deps.threshold());
    if (decision.kind === "image") {
      // 图片路：附件通道（宿主暂存 → image_ref 回发建 chip）
      e.preventDefault();
      const file = decision.file;
      readImageAsDataUrl(file)
        .then((dataUrl) => {
          const requestId = `img${++imageAttachSeq}`;
          pendingImagePastes.set(requestId, { dataUrl });
          setTimeout(() => pendingImagePastes.delete(requestId), 15000); // 旧宿主/无回执：待兑底静默丢弃
          deps.post({ kind: "attach_image", requestId, dataUrl, name: file.name || "image.png" });
        })
        .catch(() => {
          deps.showToast(deps.imageReadFailedLabel()); // 读取失败可行动反馈（非静默）
        });
      return;
    }
    if (decision.kind === "pathList") {
      // 路径列表路：逐行转 @file chip（单行不劫持——正文口径；非法行整体回退文本）
      e.preventDefault();
      for (const p of decision.paths) deps.pushTextChip(`@${p}`);
      deps.renderAttChips(); // chip 行收敛（push 面不渲染——徽标 append 序保持）
      deps.refreshSendEnabled(); // A-⑦：chip 入行后钮可用性联动
      return;
    }
    if (decision.kind === "longText") {
      e.preventDefault();
      // 折叠:替换为徽标(原文暂存;发送时 chip 前缀+正文合并仍发全文)
      const stored = text;
      const badge = document.createElement("span");
      badge.className = "paste-badge";
      badge.textContent = `[粘贴 ${decision.lines} 行]`;
      badge.title = "点击展开预览";
      badge.addEventListener("click", () => {
        // R-48/#54 修复:展开 = 恢复原文本入输入框 + 撤销 chip 承载(发送单源 = 输入框,零双份)
        deps.insertAtCursor(stored);
        deps.removeTextChip(stored);
        badge.remove();
        deps.renderAttChips();
      });
      deps.attChipRow.hidden = false;
      deps.attChipRow.appendChild(badge);
      // chip 展开语义:发送时需展开全文——把原文存入 attachChips(与附件 chip 同协议)
      deps.pushTextChip(stored);
      deps.refreshSendEnabled(); // A-⑦：粘贴承载入 chip 行后搁置钮可用
      return;
    }
    // 常规文本粘贴：默认插入 → input 事件即时重排（空文本零默认插入零 input 事件 →
    // 不置位防误吞下一次键入缓动）
    if (text.length > 0) deps.suppressNextHeightEase();
  });

  return {
    applyImageRef(requestId: string, path: string, name: string): boolean {
      const pending = pendingImagePastes.get(requestId);
      if (!pending) return false; // 陈旧/超时请求零动作
      pendingImagePastes.delete(requestId);
      deps.addImageChip({ path, name, dataUrl: pending.dataUrl });
      return true;
    },
  };
}
