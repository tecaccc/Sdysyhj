// 宿主动作层（原 ChatPanel 内联 vscode 交互动作机械提取，TASK-009 §10.14 D3）：chatPanel.ts
// 同名委托，行为零变化；TASK-011 A 项新 UI 退役后由 ChatPanel 独家消费。
// 动作清单（D3 表）：showHistory/showModelPicker/showThinkingPicker/showRenameInput/
// guard/relativePath/copy_output/sendToPi（input_prefill 预填，FR-FILE-03）/open_external。
// Issue #66/R-56：settings 跳转死代码已删——Issue #59 后 ⚙ 路由 webview 内置设置屏（open_settings
// 消息，chatPanel.ts case 分支）；原 workbench 系统设置跳转实现（接口同名成员）全仓调用点
// grep 零命中、零 open 载体，随本批剥除（删后 #59 源码锚升级为全仓 grep 判据）。
// Issue #76：showFilePicker（QuickPick）退役——@ 触发改走 #file-menu 行内弹层（webview 侧）；
// 本层新增 file_list 供给（打开组 visibleTextEditors + 工作区组 findFiles 既有口径）与
// resolveDroppedPath（拖拽投放宿主解析：工作区内相对化 / 外 null → toast）。
// Issue #83：showModelPicker/showThinkingPicker 的 webview 派发源（状态行 click/dblclick →
// switch_model/switch_thinking 消息路由）随状态行转纯展示退役（chatPanel case 分支删除）；
// 两 QuickPick 成员本体保留——命令面板 sdysyhj.switchModel/switchThinking 为唯一调用面
// （#73 btn-history 口径同族：UI 派发退役、命令通道保留，成员零改动）。

import * as path from "path";
import * as vscode from "vscode";
import type { PiBridge } from "../bridge/piBridge";
import { PiRuntimeError } from "../bridge/rpcTransport";
import { listSessions } from "../session/sessionStore";
import type { Logger } from "../util/log";
import { firstLine } from "../util/text";
import type { HostToWebview } from "./messages";

export interface StartupError {
  message: string;
  hint?: string;
  detail?: string;
}

/** 动作依赖上下文（post/reveal 绑定各自面板的 webview 与聚焦入口）。 */
export interface HostActionsContext {
  bridge: PiBridge;
  logger: Logger;
  cwd: string;
  sessionsRoot?: string;
  post(message: HostToWebview): void;
  reveal(): void;
}

export interface HostActions {
  showHistory(): Promise<void>;
  showModelPicker(): Promise<void>;
  showThinkingPicker(): Promise<void>;
  showRenameInput(): Promise<void>;
  /** Issue #76：@ 文件补全列表供给（file_list_request 响应 + visibleTextEditors 增量重推数据源）。
   *  返回序列化子集（chatPanel 组帧 file_list；QuickPick showFilePicker 已退役）。 */
  fileList(): Promise<{ open: string[]; workspace: string[] }>;
  /** Issue #76：拖拽投放宿主解析——工作区内 → 相对路径；工作区外/无法定位 → null（外 toast 面）。 */
  resolveDroppedPath(fsPath: string): string | null;
  sendToPi(uri?: vscode.Uri): void;
  copyOutput(toolCallId: string): Promise<void>;
  guard(fn: () => Promise<void> | void, label: string): Promise<void>;
  openExternal(url: string): void;
  relativePath(fsPath: string): string;
}

export function createHostActions(ctx: HostActionsContext): HostActions {
  const relativePath = (fsPath: string): string => {
    const root = vscode.workspace.workspaceFolders?.[0];
    const base = root?.uri.fsPath ?? ctx.cwd;
    const rel = path.relative(base, fsPath) || path.basename(fsPath);
    return rel.split(path.sep).join("/");
  };

  /**
   * Issue #102：错误行动指引提取——PiRuntimeError 与 piBridge 会话超时错误
   * （SessionOpTimeoutError 携带 hint 字段）结构性透传到 error 卡
   * （messages.ts error 既有 message/hint 双字段，零协议改动）。
   */
  const errorHint = (err: unknown): string | undefined => {
    if (err instanceof PiRuntimeError) return err.hint;
    if (err instanceof Error) {
      const hint = (err as { hint?: unknown }).hint;
      if (typeof hint === "string") return hint;
    }
    return undefined;
  };

  const guard = async (fn: () => Promise<void> | void, label: string): Promise<void> => {
    try {
      await fn();
    } catch (err) {
      const message = err instanceof PiRuntimeError ? err.message : err instanceof Error ? err.message : String(err);
      const hint = errorHint(err);
      ctx.logger.error(`${label}：${message}`);
      ctx.post({ kind: "error", message: `${label}：${message}`, ...(hint ? { hint } : {}) });
      void vscode.window.showErrorMessage(`Sdysyhj：${label}（${firstLine(message, 120)}）`);
    }
  };

  /** Issue #76：工作区内判定 + 相对化（根相对、"/" 分隔；区外/根本身 = null）。 */
  const relativeWithin = (fsPath: string, base: string): string | null => {
    const rel = path.relative(base, fsPath);
    if (rel.length === 0 || rel.startsWith("..") || path.isAbsolute(rel)) return null;
    return rel.split(path.sep).join("/");
  };

  return {
    relativePath,
    guard,

    async showHistory(): Promise<void> {
      const sessions = listSessions(ctx.cwd, ctx.sessionsRoot);
      if (sessions.length === 0) {
        void vscode.window.showInformationMessage("Sdysyhj：当前工作区暂无历史会话。");
        return;
      }
      const items = sessions.map((s) => ({
        label: `$(comment-discussion) ${s.title}`,
        description: `${new Date(s.modifiedAt).toLocaleString()} · ${s.messageCount} 条消息`,
        detail: s.name ? s.path : undefined,
        sessionPath: s.path,
      }));
      const picked = await vscode.window.showQuickPick(items, {
        placeHolder: "选择会话切换（上下文将完整恢复）",
        matchOnDescription: true,
        matchOnDetail: true,
      });
      if (!picked) return;
      await guard(async () => {
        await ctx.bridge.switchSession(picked.sessionPath);
      }, "切换会话失败");
    },

    async showModelPicker(): Promise<void> {
      await guard(async () => {
        const models = await ctx.bridge.listModels();
        if (models.length === 0) {
          void vscode.window.showInformationMessage("Sdysyhj：没有可用模型，请先运行 pi config / pi auth 配置。");
          return;
        }
        const picked = await vscode.window.showQuickPick(
          models.map((m) => ({
            label: m.id,
            description: `${m.provider}${m.name ? ` · ${m.name}` : ""}${m.reasoning ? " · reasoning" : ""}`,
            model: m,
          })),
          { placeHolder: "选择模型（随会话持久化）" }
        );
        if (!picked) return;
        await ctx.bridge.setModel(picked.model.provider, picked.model.id);
      }, "切换模型失败");
    },

    async showThinkingPicker(): Promise<void> {
      await guard(async () => {
        const levels = await ctx.bridge.listThinkingLevels();
        const items = [
          { label: "$(sync) 循环切换", level: "__cycle__" as string },
          ...levels.map((l) => ({ label: l, level: l })),
        ];
        const picked = await vscode.window.showQuickPick(items, { placeHolder: "选择 thinking 等级" });
        if (!picked) return;
        if (picked.level === "__cycle__") {
          await ctx.bridge.cycleThinkingLevel();
        } else {
          await ctx.bridge.setThinkingLevel(picked.level);
        }
      }, "切换 thinking 等级失败");
    },

    async showRenameInput(): Promise<void> {
      const current = ctx.bridge.getModelInfo().sessionName;
      const name = await vscode.window.showInputBox({
        prompt: "会话名称",
        value: current,
        placeHolder: "例如：重构鉴权模块",
      });
      if (name === undefined) return;
      await guard(async () => {
        await ctx.bridge.renameSession(name.trim());
      }, "重命名会话失败");
    },

    /**
     * Issue #76：@ 文件补全列表供给（file_list_request 响应 + visibleTextEditors 变更增量重推数据源）。
     * 工作区组 = findFiles 既有口径零变化（原 showFilePicker 同源迁移：全匹配通配 +
     * node_modules/.git/out/dist 排除 + 上限 2000 + 工作区内过滤）；打开组 = visibleTextEditors
     * 工作区内文件（去重，顺序 = 宿主快照序）。
     */
    async fileList(): Promise<{ open: string[]; workspace: string[] }> {
      const root = vscode.workspace.workspaceFolders?.[0];
      const base = root?.uri.fsPath ?? ctx.cwd;
      const uris = await vscode.workspace.findFiles("**/*", "**/{node_modules,.git,out,dist}/**", 2000);
      const workspace: string[] = [];
      for (const u of uris) {
        if (root && !u.fsPath.startsWith(root.uri.fsPath)) continue;
        const rel = relativeWithin(u.fsPath, base);
        if (rel !== null) workspace.push(rel);
      }
      const open: string[] = [];
      for (const editor of vscode.window.visibleTextEditors) {
        const rel = relativeWithin(editor.document.uri.fsPath, base);
        if (rel !== null && !open.includes(rel)) open.push(rel);
      }
      return { open, workspace };
    },

    /**
     * Issue #76：拖拽投放宿主解析——工作区内 → 相对路径（file_ref 回发面）；
     * 工作区外/无法定位 → null（chatPanel toast 面）。基 = 工作区根，无工作区时 cwd
     * （FR-FILE-01 同源基——@ 引用本即相对该基解析）。
     */
    resolveDroppedPath(fsPath: string): string | null {
      const root = vscode.workspace.workspaceFolders?.[0];
      return relativeWithin(fsPath, root?.uri.fsPath ?? ctx.cwd);
    },

    /** 右键“发送到 Pi”（FR-FILE-03）：文件路径或选区作为 prompt 素材预填输入框。 */
    sendToPi(uri?: vscode.Uri): void {
      const editor = vscode.window.activeTextEditor;
      const target = uri ?? editor?.document.uri;
      if (!target) {
        void vscode.window.showWarningMessage("Sdysyhj：没有可发送的文件。");
        return;
      }
      const rel = relativePath(target.fsPath);
      let text = `@${rel}`;
      if (editor && editor.document.uri.fsPath === target.fsPath && !editor.selection.isEmpty) {
        const selection = editor.document.getText(editor.selection);
        const startLine = editor.selection.start.line + 1;
        const endLine = editor.selection.end.line + 1;
        text += `\n\n选区（L${startLine}-L${endLine}）：\n\`\`\`\n${selection}\n\`\`\``;
      }
      ctx.reveal();
      ctx.post({ kind: "input_prefill", text });
    },

    /** 大输出「复制全部」（FR-CHAT-04）：宿主缓存全量 → 剪贴板 + toast。 */
    async copyOutput(toolCallId: string): Promise<void> {
      const text = ctx.bridge.getToolOutput(toolCallId);
      if (text !== undefined) {
        await vscode.env.clipboard.writeText(text);
        ctx.post({ kind: "toast", text: "已复制全部输出" });
      } else {
        ctx.post({ kind: "toast", text: "没有可复制的输出" });
      }
    },

    openExternal(url: string): void {
      void vscode.env.openExternal(vscode.Uri.parse(url));
    },
  };
}
