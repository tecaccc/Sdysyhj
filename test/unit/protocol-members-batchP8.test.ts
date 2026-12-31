// 协议成员计数门禁（Issue #201 验收 ③·批 P8 / TASK-096）：HostToWebview/WebviewToHost
// 成员族逐类计数与任务单 §0 声明一致——P-18 纪律：判据 = 测试侧字面 pin（34/30/63/
// session_reset 必填特例），源锚正则独立提取（不 import 被测类型作判据输入——计数漂移
// 即红）；python 亲数义务（任务单 §0 留痕）与本门禁同口径互证（脚本 = /tmp 一次性，
// 本测试为可持续门禁面）。另锚：①全量成员声明路由字段 sessionId（session_reset 为既有
// 必填载荷成员——同字段同义零重复声明）；②session_activity 新成员在位（#201 非活动
// 聚合快照——TASK-096 §0 协议扩容声明）；③路由字段为可选成员扩字段形态（非 envelope
// 包层、非交叉类型——Issue 正文「成员扩字段先例 config.locale」形态定夺留痕）。

import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
import { describe, expect, it } from "vitest";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const src = fs.readFileSync(path.join(root, "src/panel/messages.ts"), "utf8");

/** HostToWebview union 源码区间（声明行后至 WebviewToHost 前导注释）。 */
const hostSpan = src.match(/export type HostToWebview =[\s\S]*?(?=\/\*\*\n \* Issue #201（批 P8·阶段二·架构 A）：消息路由字段——WebviewToHost)/)?.[0] ?? "";
/** WebviewToHost union 源码区间（声明行后至 isHostToWebview 声明行）。 */
const webviewSpan = src.match(/export type WebviewToHost =[\s\S]*?(?=export function isHostToWebview)/)?.[0] ?? "";

/** 成员 kind 清单（union 区间内逐成员提取——多行 kind 行 + 单行成员两形态）。 */
const kindsOf = (span: string): string[] =>
  [...span.matchAll(/^\s+(?:\| \{ )?kind: "(\w+)";/gm)].map((m) => m[1] ?? "");

// ---------- 测试侧字面 pin（任务单 §0 声明同源——python 亲数互证） ----------

/** HostToWebview 成员数（33 既有 +【批 P8】session_activity 1）。 */
const HOST_MEMBERS_PIN = 34;
/** WebviewToHost 成员数（既有 30——批 P8 全员成员扩字段 sessionId，零新成员）。 */
const WEBVIEW_MEMBERS_PIN = 30;
/** 路由字段声明总数（HostToWebview 33 可选[34 − session_reset 必填特例] + WebviewToHost 30）。 */
const SESSION_FIELD_PIN = 63;

describe("Issue #201 验收 ③：协议成员计数与任务单 §0 声明一致（成员族逐类）", () => {
  it("HostToWebview 成员数 = 34（33 既有 + 批 P8 session_activity 聚合快照）", () => {
    const kinds = kindsOf(hostSpan);
    expect(kinds.length, `HostToWebview 实测成员：${kinds.join(",")}`).toBe(HOST_MEMBERS_PIN);
    expect(kinds).toContain("session_activity"); // 批 P8 新成员（协议扩容声明在案）
  });

  it("WebviewToHost 成员数 = 30（批 P8 零新成员——全量成员扩字段非新 union 成员）", () => {
    const kinds = kindsOf(webviewSpan);
    expect(kinds.length, `WebviewToHost 实测成员：${kinds.join(",")}`).toBe(WEBVIEW_MEMBERS_PIN);
    expect(kinds).not.toContain("session_activity"); // 聚合快照为宿主→webview 单向
  });

  it("全量成员声明路由字段 sessionId（63 = Host 33 可选 + session_reset 必填特例 + Webview 30）", () => {
    const hostOptional = hostSpan.match(/sessionId\?: string;/g)?.length ?? 0;
    const webviewOptional = webviewSpan.match(/sessionId\?: string;/g)?.length ?? 0;
    expect(hostOptional).toBe(HOST_MEMBERS_PIN - 1); // session_reset 除外（必填同字段）
    expect(webviewOptional).toBe(WEBVIEW_MEMBERS_PIN);
    expect(hostOptional + webviewOptional).toBe(SESSION_FIELD_PIN);
    // session_reset 既有必填 sessionId（路由+载荷同字段同义——零重复声明；单行成员形态）
    expect(hostSpan).toContain('| { kind: "session_reset"; sessionId: string; name: string }');
  });

  it("路由字段形态锚：成员扩字段（可选字段逐成员声明）——非 envelope 包层/非交叉类型捷径", () => {
    // 可选字段逐成员在位（非 `& Xxx` 交叉/非 `{ sessionId; message }` 包层——形态定夺留痕的
    // 结构性锚：包层形态下 kind 提取层与消息载荷层分离，本正则将失配即红）
    expect(src).not.toMatch(/export type (HostToWebview|WebviewToHost)[^\n]*&/);
    expect(src).not.toContain("message: HostToWebview");
  });

  it("session_activity 成员结构锚（非活动聚合快照——#202 侧栏消费面承接字段）", () => {
    expect(src).toMatch(/kind: "session_activity";[\s\S]*?sessions: Array<\{[\s\S]*?sessionId: string;[\s\S]*?state: RunState;[\s\S]*?messageCount: number;/);
  });
});
