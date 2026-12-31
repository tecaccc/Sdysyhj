// Issue #71 ④动效体系单测（TASK-044 视觉精修四连第 4 项）：消息入场动画 + 过渡 token 化 +
// 悬停质感（交互态梯度消费）+ reduced-motion 全降级。人类指令「全部解决」视觉四连末项，
// Issue #71 正文为权威规格（总调度两轮 steer 转贴原文数值：缓动 cubic-bezier(.22,1,.36,1) +
// fast 60ms/move 160ms 两档 + 入场 .32s translateY 4px + is-entering JS 挂类）。
//   ① 动效 token 定义存在 + 字面量锚定（.22/1/.36/1 + 60ms + 160ms——R-40 判据解耦）：
//     三 token 逐名定义于 :root、恰一处定义；数值以 Issue #71 规格字面值正则锚定，不 import
//     实现导出常量——css 源文本为唯一被测输入（#D-10 同口径静态源断言，先例 =
//     visual-color-weight / visual-typography / visual-spacing 三代面）。
//   ② 过渡 token 化收敛（grep 1[0-9]{2}ms 组件规则域零残留，#71 验收②原文锚）：三处既有散写
//     归位分派——#btn-stop opacity/filter → fast（120→60 悬停反馈档）、.usage-ring-fill
//     stroke-dashoffset → fast（160→60；【#109 重锚】原 .usage-bar-fill width 属性随圆环形态迁移）、
//     #session-sidebar width → move（120→160 面板展开档）；三处
//     transition 全量 var(--sd-transition-*) 引用形；裸 ms 数字仅剩 :root token 定义区 +
//     pulse 工作指示器（1.4s/1.6s/1s，#71 边界明示保留原样）。
//   ③ 消息入场动画（#71 验收①）：sd-msg-enter keyframes（opacity 0→1 + translateY 4px→0）+
//     .message.is-entering 挂载面 .32s var(--sd-ease-out)；JS 侧挂类契约（jsdom 断言，
//     原文验收明文）——实时构造路径（user_message/stream_start 两入口）挂类、静态构造路径
//     （fromUiMessage/loadHistory）不挂 + delta 重排不重播（根节点类不被热路径触碰，R-37 门禁）。
//   ④ 悬停质感梯度消费（①遗留 token 激活）：hover-fill（7% #68 已消费）→ pressed-fill（13%）
//     → focus-fill（16%）三档梯度；:active 18 交互选择器全量 + :focus-visible 焦点可达面 +
//     交互族 fast 过渡统一（60ms 跨组件手感一致，#71 验收锚）。
//   ⑤ reduced-motion 全降级（#48 口径）：入场动画 animation:none + 交互族过渡 transition:none +
//     既有三过渡逐选择器降级块在位不动（#btn-stop/.usage-ring-fill【#109 重锚】/#session-sidebar）。
// P-10 变异自证红点锚定（/tmp 演练 + git checkout 回退，零仓库污染，结果留痕
//   docs/tasks/TASK-044-visual4-motion.md §5）：
//   变异 1「去动效体系回退」= styles.css + messages.ts 回退 #71 全部改动 → ①②③④全红
//     （token 缺失 / 散写复活哨兵破裂 / 入场面断裂 / 梯度断裂）；
//   变异 2「缓动控制点漂移」= :root --sd-ease-out 控制点 .22→.5 → ① 红（字面量锚定捕获，
//     R-40 判据解耦实证）。

// @vitest-environment jsdom

import * as fs from "fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import { MessageView } from "../../webview/render/messages";
import type { UiMessage } from "../../src/panel/messages";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const css = fs.readFileSync(path.join(root, "webview", "styles", "styles.css"), "utf8");
/** Issue #100 零死选择器防回归面：逐选择器元素真实在位源码锚（模板/注入面）。 */
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");

/** :root token 定义块（首个块级域；--sd-* 全量定义区，三代面同口径）。 */
const rootBlock = (css.match(/:root\s*\{[\s\S]*?\n\}/) ?? [""])[0];

/** token 定义区 = :root 块 + 两套 hljs 调色板块（裸字面值唯一合法出现区，四代面同口径）。 */
const tokenZones: string[] = [rootBlock];
for (const cls of ["vscode-dark", "vscode-high-contrast"]) {
  const block = (css.match(new RegExp(`body\\.${cls}\\s*\\{[\\s\\S]*?\\n\\}`)) ?? [""])[0];
  tokenZones.push(block);
}

/** 去注释（可执行引用口径：注释性提及不计——四代面同口径）。 */
const stripComments = (text: string): string => text.replace(/\/\*[\s\S]*?\*\//g, "");

/** 组件规则域 = token 定义区之外、去注释后的规则文本（token 引用区；裸 ms 数字禁区）。 */
const componentRules = stripComments(tokenZones.reduce((acc, zone) => acc.replace(zone, ""), css));

/** Issue #71 动效 token 清单（权威 = Issue #71 交付物 ② 字面名：缓动 + 两档过渡）。 */
/** Issue #71 动效 token 清单。【#86 重锚】--sd-transition-move 随 #session-sidebar 唯一消费面
 * 退役（侧栏形态退役 + 弹层族 hidden 即时显隐零过渡面）——清单 3 → 2，复活须走新 Issue。 */
const MOTION_TOKENS = ["--sd-ease-out", "--sd-transition-fast"] as const;

/** 18 交互族选择器（权威 = #68 hover-fill 分派同族清单，#71 :active 梯度消费面；
 *  与 CSS 书写同构含 :not(:disabled) 守卫——disabled 面不参与按压反馈）。 */
const ACTIVE_SELECTORS = [
  ".header-actions button:active",
  ".att-chip:active",
  ".paste-badge:active",
  ".model-selector:active",
  ".steer-chip:active",
  "#btn-aside:not(:disabled):active",
  ".queue-item:active",
  ".queue-btn:active",
  ".draft-item-text:active",
  ".draft-btn:active",
  ".session-item:active", // 【#86 重锚】.sidebar-item 随侧栏迁头部下拉改名；折叠钮 :active 面随钮退役（18→17）
  "#btn-compact:not(:disabled):active",
  ".shell-include-toggle:active",
  ".shell-output-clear:active",
  ".settings-scope-btn:not(:disabled):active",
  ".settings-reset:active",
  ".settings-segment:active",
] as const;

/** 焦点可达子集（button/select 原生面 + #usage-line tabindex 面；chip 为 span/div 不可焦故不
 *  列——零死选择器口径）。【#100/U-09 重锚】14 → 22 面：#btn-send / #usage-line / 设置屏三钮
 *  （head/browse/stepper）/ 工具卡双钮（copy/fold-toggle）/ 错误消除钮 8 面缺口补齐。 */
const FOCUSABLE_SELECTORS = [
  ".header-actions button",
  ".model-selector",
  ".steer-chip",
  "#btn-aside:not(:disabled)",
  ".queue-btn",
  ".draft-btn",
  ".session-item", // 【#86 重锚】.sidebar-item 随迁改名；#session-sidebar-toggle 焦点面随钮退役（22→21；#btn-sessions 焦点面由 .header-actions button 家族选择器承载）
  "#btn-compact:not(:disabled)",
  ".shell-include-toggle",
  ".shell-output-clear",
  ".settings-scope-btn:not(:disabled)",
  ".settings-reset",
  ".settings-segment",
  "#btn-send",
  "#usage-line",
  ".settings-head-btn",
  ".settings-browse-btn",
  ".settings-stepper-btn",
  ".toolcard-copy",
  ".toolcard-fold-toggle",
  ".error-dismiss",
] as const;

/** 提取单条 CSS 规则块（选择器声明域；选择器首次出现即目标规则，四代面同口径）。 */
function cssRule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`${escaped}\\s*(?:,\\s*\\n[^{]*)?\\{[^}]*\\}`));
  return m ? m[0] : "";
}

/** 权威终稿载荷（静态构造路径断言用；与 messages.test.ts 同构）。 */
const finalMessage = (role: "user" | "assistant"): UiMessage => ({
  id: `m-${role}`,
  role,
  blocks: [{ type: "text", text: "hi" }],
  timestamp: 1_700_000_000_000,
});

describe("Issue #71 ① 动效 token 定义存在 + 字面量锚定（R-40 判据解耦）", () => {
  it("三 token 逐名定义于 :root（清单字面锚定）", () => {
    for (const token of MOTION_TOKENS) {
      expect(rootBlock, `${token} 未定义`).toMatch(new RegExp(`${token}\\s*:`));
    }
  });

  it("每 token 恰一处定义（重复定义 = 后值静默覆盖风险）", () => {
    for (const token of MOTION_TOKENS) {
      const defs = css.match(new RegExp(`\\n\\s*${token}:`, "g")) ?? [];
      expect(defs.length, `${token} 定义 ${defs.length} 处`).toBe(1);
    }
  });

  it("缓动控制点字面锚：cubic-bezier(.22, 1, .36, 1)（Issue 原文字面，后调须走新 Issue）", () => {
    expect(rootBlock).toMatch(
      /--sd-ease-out:\s*cubic-bezier\(0\.22,\s*1,\s*0\.36,\s*1\)/,
    );
  });

  it("过渡时长字面锚：fast 60ms 同引 --sd-ease-out + 【#86 重锚】move 160ms 档退役（token 零定义）", () => {
    expect(rootBlock).toMatch(/--sd-transition-fast:\s*60ms var\(--sd-ease-out\)/);
    // Issue #86：--sd-transition-move 随侧栏唯一消费面退役——:root 零定义（复活须走新 Issue）
    expect(rootBlock).not.toMatch(/--sd-transition-move:/);
    expect(css.match(/var\(--sd-transition-move\)/g) ?? []).toHaveLength(0); // 零悬空引用
  });
});

describe("Issue #71 ② 过渡 token 化收敛（三处散写归位 + 组件域零裸 ms 残留）", () => {
  it("#btn-stop fast 归位面随 #77 合并单钮退役：独立钮零规则 + #btn-send 域零新过渡（crossfade 零回归）", () => {
    // Issue #77 合并单钮双态（#74 勘误增量）：#btn-stop 整体退役（主规则 + reduce 降级块）——
    // 原 fast 档双属性消费（opacity/background-color）随钮退役；#btn-send 双态切换零过渡面
    // （display 二选一切图标 + 类切换盘色，无渐变可入）。负锚 + 正锚双面。
    expect(css.match(/#btn-stop\s*\{/g) ?? []).toHaveLength(0);
    // 【#100/U-09 重锚】#btn-send 进 :focus-visible 合并块后，#btn-send 选择器域内多出
    // focus-fill 消费行（非 transition 声明——断言域收紧为过渡面：原语义 = crossfade
    // 零回归（无 transition 声明），断言面不涉 #100 新增的 focus-fill 消费行）。
    const sendDomain = (css.match(/#btn-send[^{]*\{[^}]*\}/g) ?? []).join("\n");
    expect(sendDomain).not.toMatch(/transition:[^;]*;/);
    // 下用例算术自洽同步：fast 消费 5→3（-2 = #btn-stop 双属性退役）。
  });

  it(".usage-ring-fill → fast（160→60 悬停反馈档）：【#109 重锚】stroke-dashoffset 单属性 token 引用形（原 width——弧长语义随形态迁移）", () => {
    // .usage-ring-fill 首次出现面 = reduce 降级块（transition: none），取全部块并集锚定。
    const fillRule = (css.match(/\.usage-ring-fill\s*\{[^}]*\}/g) ?? []).join("\n");
    expect(fillRule).toMatch(/transition:\s*stroke-dashoffset var\(--sd-transition-fast\)/);
  });

  it("【#86 重锚】#session-sidebar width 过渡随侧栏整体退役：规则零定义（move 档消费面清零）", () => {
    expect(css.match(/#session-sidebar\s*\{/g) ?? []).toHaveLength(0);
  });

  it("组件规则域零裸百位 ms 残留（grep 1[0-9]{2}ms 哨兵；#71 验收②原文锚）", () => {
    // 原文验收锚「零散过渡时长全部归位 token」：transition 声明域裸 3 位 ms 数字清零
    // （60ms/160ms 字面仅 :root 合法出现；pulse 工作指示器 1.4s/1.6s/1s 为 #71 边界保留面）。
    expect(componentRules).not.toMatch(/transition:[^;{}]*\b1[0-9]{2}ms\b/);
  });

  it("过渡 token 组件消费算术自洽：fast 3 + 【#86 重锚】move 0（#77 #btn-stop 双属性退役 → 5→3；#86 侧栏唯一消费面退役 → move 1→0/token 同步退役）", () => {
    const fastRefs = componentRules.match(/var\(--sd-transition-fast\)/g) ?? [];
    const moveRefs = componentRules.match(/var\(--sd-transition-move\)/g) ?? [];
    // fast：.usage-ring-fill ×1（【#109 重锚】属性迁移 consumption 不变）+ 交互族合并块背景/前景双属性 ×2 = 3；
    // move：#session-sidebar ×1 随侧栏退役（#86）——token 同步退役，零悬空引用。
    // Issue #77：#btn-stop 双属性（opacity/background-color）×2 随钮整体退役 5→3
    // （#btn-send 双态切换不新设过渡，display 二选一零渐变面）。
    expect(fastRefs.length).toBe(5); // 【批 P13/#208 重锚】3→5：会话弹层换形——▾ chevron 旋转过渡 + 行尾 trail 悬停显隐过渡（.session-chevron/.session-item-trail——Pendant 交互面，fast 60ms 档入族）
    expect(moveRefs.length).toBe(0);
  });
});

describe("Issue #71 ③ 消息入场动画（sd-msg-enter + is-entering 挂载契约）", () => {
  it("keyframes 字面锚：opacity 0→1 + translateY 4px→0（原文方案 §2 数值）", () => {
    const keyframes = (css.match(/@keyframes sd-msg-enter\s*\{[\s\S]*?\n\}/) ?? [""])[0];
    expect(keyframes).not.toBe("");
    expect(keyframes).toMatch(/from\s*\{[^}]*opacity:\s*0/);
    // 【批 M4/#160 重锚】幅度梯度统一（消息 > 块 > 弹层）：4px 字面 → --sd-motion-msg-enter-y
    // token（:root 6px 字面锚——零漂移判据：token 值随幅度梯度重锚为 6px，弹层 3px / 块 4px）。
    expect(keyframes).toMatch(/from\s*\{[^}]*transform:\s*translateY\(var\(--sd-motion-msg-enter-y\)\)/);
    expect(rootBlock).toMatch(/--sd-motion-msg-enter-y:\s*6px/);
    expect(keyframes).toMatch(/to\s*\{[^}]*opacity:\s*1/);
    expect(keyframes).toMatch(/to\s*\{[^}]*transform:\s*translateY\(0\)/);
  });

  it("挂载面字面锚：.message.is-entering → 时长 token（【批 M4/#156 重锚】0.32s 字面收敛 --sd-motion-msg-enter-duration，:root 320ms 字面 = 零漂移锚）", () => {
    expect(cssRule(".message.is-entering")).toMatch(
      /animation:\s*sd-msg-enter var\(--sd-motion-msg-enter-duration\) var\(--sd-ease-out\)/,
    );
    expect(rootBlock).toMatch(/--sd-motion-msg-enter-duration:\s*320ms/);
  });

  it("jsdom：实时构造路径挂 is-entering（user/assistant 两角色一致——#71 验收①挂载面）", () => {
    for (const role of ["user", "assistant"] as const) {
      const view = new MessageView(`live-${role}`, role, () => {});
      expect(view.root.classList.contains("is-entering"), `${role} 实时构造未挂类`).toBe(true);
    }
  });

  it("jsdom：静态构造路径（fromUiMessage）不挂 is-entering（历史批量零动画——#71 验收①原文锚）", () => {
    for (const role of ["user", "assistant"] as const) {
      const view = MessageView.fromUiMessage(finalMessage(role), () => {});
      expect(view.root.classList.contains("is-entering"), `${role} 静态构造带类`).toBe(false);
    }
  });

  it("jsdom：delta 重排不重播（根节点 is-entering 类不被热路径触碰，R-37 门禁）", () => {
    const view = new MessageView("live-delta", "assistant", () => {});
    view.textDelta(0, "hello");
    view.thinkingDelta(1, "think");
    expect(view.root.classList.contains("is-entering")).toBe(true);
    // 终稿就地 finalize 同样不剥离（类留存零视觉残留——CSS 终态即自然态）。
    view.finalize(finalMessage("assistant"));
    expect(view.root.classList.contains("is-entering")).toBe(true);
  });

  it("JS 源锚：构造处恰一行挂类 + fromUiMessage 移除行（「JS 仅挂类」原文口径）", () => {
    const src = fs.readFileSync(path.join(root, "webview", "render", "messages.ts"), "utf8");
    const adds = src.match(/classList\.add\("is-entering"\)/g) ?? [];
    const removes = src.match(/classList\.remove\("is-entering"\)/g) ?? [];
    expect(adds.length).toBe(1);
    expect(removes.length).toBe(1);
  });
});

describe("Issue #71 ④ 悬停质感：交互态梯度消费（hover→pressed→focus fill 三档）", () => {
  it("pressed-fill 消费：17 交互选择器 :active 全量（#68 分派同族清单，含 :not 守卫同构；【#86 重锚】18→17：折叠钮退役，.sidebar-item 改名 .session-item）", () => {
    expect(ACTIVE_SELECTORS.length).toBe(17);
    for (const selector of ACTIVE_SELECTORS) {
      // :active 块以选择器族合并形态书写（逗号分隔单规则），逐名锚定存在。
      const active = cssRule(selector);
      expect(active, `${selector} 规则缺失`).not.toBe("");
    }
    expect(css).toMatch(
      /\.header-actions button:active,\s*\n\.att-chip:active,[\s\S]*?\.settings-segment:active\s*\{[^}]*background:\s*var\(--sd-pressed-fill\)/,
    );
  });

  it("focus-fill 消费：21 焦点可达面 :focus-visible（【#100/U-09 重锚】14 → 22：主操作钮/计量表/设置屏三钮/工具卡双钮/错误消除钮补齐；【#86 重锚】22→21：折叠钮随侧栏退役，.sidebar-item 改名 .session-item——#btn-sessions 焦点面由 .header-actions button 家族选择器承载）", () => {
    expect(FOCUSABLE_SELECTORS.length).toBe(21);
    for (const selector of FOCUSABLE_SELECTORS) {
      const focus = cssRule(`${selector}:focus-visible`);
      expect(focus, `${selector}:focus-visible 规则缺失`).not.toBe("");
    }
    // #100 归因：新 8 面与既有 14 面同块合写（单规则块单声明域）——块尾以 .error-dismiss 收口
    expect(css).toMatch(
      /\.header-actions button:focus-visible,\s*\n\.model-selector:focus-visible,[\s\S]*?\.error-dismiss:focus-visible\s*\{[^}]*background:\s*var\(--sd-focus-fill\)/,
    );
    // #100 零死选择器防回归：8 新面逐选择器在源（模板/注入面真实在位——grep 亲证入测试）
    // 【#113 重锚归因】设置屏三钮字面随设置屏域纯搬运至 ./main/settingsScreen.ts（路径替换式机械重锚，断言语义零放宽）；其余四面仍在 main.ts。
    // 【批 N 重锚归因（TASK-084）】usageEl 构造字面随用量计量域纯搬运至 ./main/usageMeter.ts（同构机械重锚）。
    const webviewMain = read("webview/main.ts");
    const usageMeterSrc = read("webview/main/usageMeter.ts");
    const settingsScreenSrc = read("webview/main/settingsScreen.ts");
    const renderMessages = read("webview/render/messages.ts");
    const chatPanel = read("src/panel/chatPanel.ts");
    expect(webviewMain).toContain('sendBtn = document.getElementById("btn-send")');
    expect(usageMeterSrc).toContain('usageEl.id = "usage-line"');
    expect(settingsScreenSrc).toContain("className = \"settings-head-btn\"");
    expect(settingsScreenSrc).toContain("className = \"settings-browse-btn\"");
    expect(settingsScreenSrc).toContain("className = \"settings-stepper-btn\"");
    expect(webviewMain).toContain('dismiss.className = "error-dismiss"');
    expect(renderMessages).toContain('"toolcard-copy"');
    expect(renderMessages).toContain('"toolcard-fold-toggle"');
    expect(chatPanel).toContain('id="btn-send"'); // #btn-send 模板在位（主操作钮）
  });

  it("交互族过渡统一：17 选择器合并块 background-color/color 双属性 fast 引用（60ms 手感一致；【#86 重锚】18→17：折叠钮退役，.sidebar-item 改名 .session-item）", () => {
    // 【批 M4/#157 重锚】合并块迁入 no-preference 正向包裹（缩进随嵌套）——判据改锚正向块内。
    const block = (css.match(
      /@media \(prefers-reduced-motion: no-preference\) \{\s*\n\s*\.header-actions button,\s*\n\s*\.att-chip,[\s\S]*?\.settings-segment\s*\{[^}]*\}/,
    ) ?? [""])[0];
    expect(block).not.toBe("");
    expect(block).toMatch(
      /transition:\s*background-color var\(--sd-transition-fast\), color var\(--sd-transition-fast\)/,
    );
  });

  it("fill 三档梯度自洽【#186 重锚】：pressed 3 处（:active 合并块 + #btn-send 双态 :active×2）/ focus 1 处（:focus-visible 合并块）", () => {
    const pressed = componentRules.match(/background:\s*var\(--sd-pressed-fill\)/g) ?? [];
    const focus = componentRules.match(/background:\s*var\(--sd-focus-fill\)/g) ?? [];
    // 【Issue #186（批 P1）重锚】pressed 1→3：#btn-send 盘层退役后 :active 单色阶梯
    // 入族（idle + running 双态两规则——盘底 color-mix 78% 面退役，同族同档）。
    expect(pressed.length).toBe(1); // 【批 P11/#206 重锚】3→1：#btn-send 双态 :active ×2 随盘形态换 fg↔bg/error color-mix 阶梯（反转盘面 pressed-fill 不可见）——:active 合并块保持
    expect(focus.length).toBe(1);
  });
});

describe("Issue #71 ⑤ 动效门控降级（#48 口径 →【批 M4/#157 重锚】正向包裹收编）", () => {
  it("reduce 块全量退役（零散守卫收编——#157 方案 1「现零散守卫全量收编」）", () => {
    expect(css.match(/@media \(prefers-reduced-motion: reduce\)/g) ?? []).toHaveLength(0);
  });

  it("入场动画门控：.message.is-entering animation 声明驻 no-preference 正向包裹（OS 关动效即全熄）", () => {
    const positive = css.slice(css.indexOf("@media (prefers-reduced-motion: no-preference)"));
    expect(positive).toMatch(/\.message\.is-entering\s*\{[^}]*animation:\s*sd-msg-enter var\(--sd-motion-msg-enter-duration\)/);
  });

  it("交互族过渡门控：17 选择器合并块驻 no-preference 正向包裹", () => {
    const positive = css.slice(css.indexOf("@media (prefers-reduced-motion: no-preference)"));
    expect(positive).toMatch(
      /@media \(prefers-reduced-motion: no-preference\) \{\s*\n\s*\.header-actions button,\s*\n\s*\.att-chip,\s*\n\s*\.paste-badge,[\s\S]*?\.settings-segment\s*\{[^}]*transition:\s*background-color var\(--sd-transition-fast\)/,
    );
  });

  it("既有过渡逐选择器门控（.usage-ring-fill 驻正向包裹；#btn-stop 降级块随 #77 独立钮退役保持清零）", () => {
    const positive = css.slice(css.indexOf("@media (prefers-reduced-motion: no-preference)"));
    expect(positive).toMatch(/\.usage-ring-fill\s*\{[\s\S]*?transition:\s*stroke-dashoffset var\(--sd-transition-fast\)/); // 【#109 重锚】属性随形态迁移
    expect(css.match(/#btn-stop\s*\{/g) ?? []).toHaveLength(0);
    expect(css).not.toMatch(/#session-sidebar\s*\{/); // 【#86 重锚】侧栏规则整体退役（负锚保持）
  });

  it("流式工作指示器与脉动点门控（#77 停止呼吸/流式三点/会话点全族驻正向包裹）", () => {
    const positive = css.slice(css.indexOf("@media (prefers-reduced-motion: no-preference)"));
    expect(positive).toMatch(/#btn-send\.running:not\(:disabled\) \.btn-send-icon-stop\s*\{[\s\S]*?animation:\s*btn-send-dot-breathe var\(--sd-motion-breathe-cycle\)/); // 【批 P11/#206 重锚】白点呼吸灯：目标收窄盘内停止图标（红盘静止）
    expect(positive).toMatch(/\.stream-cursor\s*\{[\s\S]*?animation:\s*sd-cursor-blink var\(--sd-motion-cursor-cycle\)/);
    expect(positive).toMatch(/\.stream-pulse-dots\s*\{[\s\S]*?animation:\s*stream-pulse var\(--sd-motion-pulse-cycle\)/);
    // 【批 P13/#208 重锚】行级状态点脉动随行形态重定退役（运行态承载 = 行内 spinner）；徽标点脉动保持
    expect(positive).toMatch(/\.session-badge-running\s*\{[\s\S]*?animation:\s*session-dot-pulse var\(--sd-motion-pulse-cycle\)/);
    expect(positive).toMatch(/\.session-item-running \.session-item-spin\s*\{[\s\S]*?animation:\s*sd-spin var\(--sd-motion-spin-cycle\) steps\(36\) infinite/); // 【批 P13/#208】行内运行态 spinner（steps(36) 步进——Issue 208 明示口径）
    // 【批 M4/#157 重锚】宿主开关第二层：body.sd-motion-off 全动效熄（!important 压过正向块）。
    expect(css).toMatch(/body\.sd-motion-off,\s*\nbody\.sd-motion-off \*\s*\{[\s\S]*?animation:\s*none !important/);
    expect(css).toMatch(/body\.sd-motion-off,\s*\nbody\.sd-motion-off \*\s*\{[\s\S]*?transition:\s*none !important/);
  });
});
