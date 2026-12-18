// 发版一致性门禁（P-13 / Issue #25·R-27 双会话竞速双条目 + #26·R-28 幻影追溯号——TASK-020 真实落地）。
// ledger P-13 行治理动作口径：「版本条目恰一条」唯一性断言 + 条目内 #D-NN/R-NN/Issue 号存在性核验
// （CI 门禁与总调度 §3 检查命令同步——检查命令面 = versioning.md §3 ⑤）。
//   ① 唯一性：CHANGELOG 中 `## ${pkg.version}` 条目恰 1 条（R-27 实证：双会话竞速重复写入，
//      三道既有检查全盲——存在性 grep / head -n 5 / 内容级核对；v0.1.12 曾双条目穿透发版）；
//      匹配带词边界锚定（`## 0.1.1` 不误计 `## 0.1.11`——ledger 模板 `grep -c "^## ${VERSION}"`
//      的前缀形态会在 0.1.1x 系误计，本门禁以 (?:\s|$) 边界消除，⑤ 探针锁定）。
//   ② 引用存在性：当前版本条目内的 #D-NN / R-NN / #Issue 引用必须可溯源（R-28 幻影 #D-24——
//      序列外编号按号不可查）。权威面 = docs/review/ledger.md（R 行）、DevelopmentGuidelines 缺陷
//      登记索引（#D 行）、docs/tasks/*（登记载体）；边界如实声明（第 17 轮 P-13 边界输入）：
//      存在性核验不设防「存在但指向错」（R-24 双误引类），语义三向核对属后续升级域。
//   ③ tag 存在性提示：v${pkg.version} 本地 tag 缺失时 console.warn 提示（提示级非硬断言——
//      发版窗内步骤 2 递增与步骤 7 打标之间存在合法滞后窗，硬断言会在该窗误红；发版态权威
//      核验 = versioning.md §3 ③ `git tag -l`，本提示仅为提交态/开发态的可见性信号）。
//   ⑤ P-10 自查：唯一性/前缀边界/引用/作用域探针 + 注入演练留痕（文末注释块）。

import { execFileSync } from "child_process";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../..", import.meta.url));
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");

const pkg = JSON.parse(read("package.json")) as { version: string };
const version = pkg.version;
const changelog = read("CHANGELOG.md");
const ledgerText = read("docs/review/ledger.md");

const escapeRegExp = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** 条目标题行正则（词边界锚定：`## 0.1.1` 不匹配 `## 0.1.11`）。 */
const entryHeading = (v: string): RegExp => new RegExp(`^## ${escapeRegExp(v)}(?:\\s|$)`);

/** ① 条目计数：CHANGELOG 中该版本 `## v` 标题行数。 */
function entryCount(changelogText: string, v: string): number {
  return changelogText.split("\n").filter((line) => entryHeading(v).test(line)).length;
}

/** 当前版本条目节（标题行起、至下一条 `## ` 标题行止——作用域边界：历史条目（含勘误叙事提及的
 * 幻影编号，如 0.1.13 节的 #D-24）不计入当前门禁面）。 */
function entrySection(changelogText: string, v: string): string {
  const lines = changelogText.split("\n");
  const start = lines.findIndex((line) => entryHeading(v).test(line));
  if (start === -1) return "";
  const out: string[] = [lines[start]];
  for (let i = start + 1; i < lines.length; i++) {
    if (/^## /.test(lines[i])) break;
    out.push(lines[i]);
  }
  return out.join("\n");
}

/** ② 条目内追溯引用提取（去重；#NN 排除 #D-NN 形态——# 后非数字）。 */
function extractRefs(section: string): { defects: string[]; findings: string[]; issues: string[] } {
  const uniq = (xs: string[]): string[] => [...new Set(xs)];
  return {
    defects: uniq([...section.matchAll(/#D-(\d+)/g)].map((m) => `#D-${m[1]}`)),
    findings: uniq([...section.matchAll(/\bR-(\d+)\b/g)].map((m) => `R-${m[1]}`)),
    issues: uniq([...section.matchAll(/#(\d+)/g)].map((m) => `#${m[1]}`)),
  };
}

/** ② 权威面文本（#D-NN / #Issue 编号溯源域；R-NN 专查 ledger 主表行）。 */
const tasksDir = path.join(root, "docs/tasks");
const taskTexts = fs
  .readdirSync(tasksDir)
  .filter((f) => f.endsWith(".md"))
  .map((f) => read(`docs/tasks/${f}`));
// 本地规范文件为 .gitignore 面（CI runner 不存在）——条件读取:缺省时以 ledger + 任务单为权威面,#D-11
const guidelinesPath = path.join(root, "DevelopmentGuidelines", "development-guidelines.md");
const guidelinesText = fs.existsSync(guidelinesPath) ? fs.readFileSync(guidelinesPath, "utf8") : "";
const AUTHORITY_TEXTS = [ledgerText, guidelinesText, ...taskTexts];

/** token 在文本集中存在（负向前瞻防 #D-09 误配 #D-091）。 */
const tokenResolves = (token: string, texts: string[]): boolean =>
  texts.some((t) => new RegExp(`${escapeRegExp(token)}(?!\\d)`).test(t));

/** R-NN 须为 ledger 主表行（`| R-NN |` 行形态——R-10/R-11 未启用无行，正确不通过）。 */
const ledgerRowResolves = (id: string): boolean =>
  new RegExp(`^\\|\\s*${escapeRegExp(id)}\\s*\\|`, "m").test(ledgerText);

describe("发版一致性门禁（P-13 / TASK-020 真实落地）", () => {
  it(`① 条目唯一性：CHANGELOG「## ${version}」恰 1 条（R-27 双条目竞速写入拦截——v0.1.12 双「## 0.1.12」三道检查全盲的补门）`, () => {
    expect(
      entryCount(changelog, version),
      `CHANGELOG 当前版本 ${version} 条目数 ≠ 1（0 = 缺条目；≥2 = 双会话竞速重复写入，R-27 类）`,
    ).toBe(1);
  });

  it("② 条目内引用存在性：#D-NN 可溯源（缺陷登记索引/任务单/ledger）、R-NN 有 ledger 主表行、#Issue 号可溯（ledger/任务单）——R-28 幻影编号拦截", () => {
    const refs = extractRefs(entrySection(changelog, version));
    for (const d of refs.defects) {
      expect(
        tokenResolves(d, AUTHORITY_TEXTS),
        `当前条目引用 ${d} 在权威面（缺陷登记索引/ledger/任务单）零命中——幻影缺陷编号（R-28/#D-24 类）`,
      ).toBe(true);
    }
    for (const r of refs.findings) {
      expect(
        ledgerRowResolves(r),
        `当前条目引用 ${r} 无 ledger 主表行——幻影/误引发现编号`,
      ).toBe(true);
    }
    for (const issue of refs.issues) {
      expect(
        tokenResolves(issue, [ledgerText, ...taskTexts]),
        `当前条目引用 Issue ${issue} 在 ledger/任务单零命中——幻影 Issue 号`,
      ).toBe(true);
    }
  });

  it(`③ tag 存在性提示（提示级）：v${version} 本地 tag 缺失 → console.warn（发版窗步骤 2→7 合法滞后；发版态权威核验 = versioning.md §3 ③）`, () => {
    const tags = execFileSync("git", ["tag", "-l", `v${version}`], { encoding: "utf8" }).trim();
    if (tags === "") {
      // 提示级义务（P-13 口径「tag 存在性提示」）：不判红——硬断言会在发版窗（版本已递增、
      // tag 未打）误伤；正式发版态的 tag 核验归 versioning.md §3 ③/§5 步骤 7。
      console.warn(
        `[P-13 提示] git tag v${version} 不存在——若处于发版窗（versioning.md §5 步骤 2 已递增、步骤 7 未打标）属预期；发版完成后 tag 必须存在（§3 ③）`,
      );
    }
    expect(tags === "" || tags === `v${version}`).toBe(true);
  });

  it("⑤ P-10 可绕过性自查：唯一性/前缀边界/引用/作用域探针（假阳/假阴双向）+ 注入演练留痕（文末注释块）", () => {
    const sample = [
      "# Changelog",
      "",
      `## ${version} — 主题甲(#40/R-40/#D-11)`,
      "",
      "- 变化点(#40/#D-11/R-41)",
      "",
      "## 0.1.11 — 主题乙",
      "- 历史条目引用幻影 #D-99（不计入当前门禁面）",
      "",
    ].join("\n");
    // A. ① 唯一性探针
    expect(entryCount(sample, version)).toBe(1);
    expect(entryCount(sample, "0.1.11")).toBe(1);
    expect(entryCount(sample, "9.9.9")).toBe(0);
    // 双条目注入 → 计数 2（门禁 ① 必红——R-27 竞速形态）
    const duplicated = sample.replace(`## ${version} — `, `## ${version} — 副本\n\n## ${version} — `);
    expect(entryCount(duplicated, version)).toBe(2);
    // B. 前缀碰撞探针（grep -c "^## 0.1.1" 会误计 0.1.11/0.1.15——词边界锚定消除）
    const prefixed = "## 0.1.11 — x\n## 0.1.15 — y\n## 0.1.1 — z\n";
    expect(entryCount(prefixed, "0.1.1")).toBe(1);
    expect(entryCount(prefixed, "0.1.11")).toBe(1);
    expect(entryCount(prefixed, "0.1.15")).toBe(1);
    // C. ② 引用提取与作用域探针（当前节内的引用全提取；历史节（0.1.11 节）的幻影引用不提取）
    const refs = extractRefs(entrySection(sample, version));
    expect(refs.defects).toEqual(["#D-11"]);
    expect(refs.findings).toEqual(["R-40", "R-41"]);
    expect(refs.issues).toEqual(["#40"]);
    expect(extractRefs(entrySection(sample, "0.1.11")).defects).toEqual(["#D-99"]);
    // #D-NN 不混入 #NN 提取（# 后须数字）
    expect(refs.issues).not.toContain("#D-11");
    // D. ② 判定逻辑探针（合成权威面：幻影必检、真实必过）
    const authorityA = "| #D-11 | P1 | 样例 |\n| R-40 | closed | Issue #40 已闭环 |\n";
    const authorityB = "任务单样例：#D-99 未登记；#41 已闭环\n";
    expect(tokenResolves("#D-11", [authorityA])).toBe(true);
    expect(tokenResolves("#D-11", [authorityA + "…#D-110…"])).toBe(true); // 负向前瞻：#D-110 不使 #D-11 误通过
    expect(tokenResolves("#D-99", [authorityA])).toBe(false);
    expect(tokenResolves("#41", [authorityB])).toBe(true);
    expect(tokenResolves("#4", [authorityB])).toBe(false); // #41 不使 #4 误通过
    // ledger 行形态（R-10 未启用无行 → 不通过；R-40 有行 → 通过）
    const ledgerSample = "| R-40 | closed | Issue #40 |\n（R-10、R-11 未启用）\n";
    expect(new RegExp(`^\\|\\s*R-40\\s*\\|`, "m").test(ledgerSample)).toBe(true);
    expect(new RegExp(`^\\|\\s*R-10\\s*\\|`, "m").test(ledgerSample)).toBe(false);
    // E. 真实面基线核验（本套件判定所依赖的权威面在位：当前条目引用全部可溯——与 ② 同判据的探针化）
    expect(ledgerRowResolves("R-05")).toBe(true);
    expect(ledgerRowResolves("R-37")).toBe(true);
    expect(tokenResolves("#D-09", AUTHORITY_TEXTS)).toBe(true);
    expect(ledgerRowResolves("R-99")).toBe(false);
  });
});

/*
 * P-10 注入演练留痕（TASK-020 执行时实做，非纸面宣称）：
 * 唯一性演练：向 CHANGELOG.md 人为复制一条当前版本小节标题（`## 0.1.16 — …` 第二次出现）后
 *   `npx vitest run test/unit/release-consistency.test.ts` → 断言 ① 红：
 *   「CHANGELOG 当前版本 0.1.16 条目数 ≠ 1（…≥2 = 双会话竞速重复写入，R-27 类）」；
 *   还原后复跑全绿（git checkout -- CHANGELOG.md，演练零残留）。
 * 该演练即 ledger P-13 行可判定验收方式（「注入演练(复制一条小节)→ 检查命令非零退出/CI 红」）的
 * 门禁载体形态；命令与输出摘要记录于 docs/tasks/TASK-020-p-batch-landing.md（规范 §0.3 证据义务）。
 */
