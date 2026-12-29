// package.json 结构门禁（P-03 / Issue #37·R-35「P 提案实际落地」批次 TASK-020 真实落地）。
// ledger P-03 行三要件（治理动作列口径）：
//   ① 键数一致：package.json 解析后键总数 == 原文键总数（JSON.parse 对同级重复键静默取后者，
//      差值即重复键数——顶层与 contributes 等嵌套层级全检出；R-01 四组重复键全绿穿透为实证）；
//   ② 依赖名集合 == import 消费集合（双向）：③ 无用依赖（声明 ⊄ 消费——死依赖恒绿滞留）
//      + ④ 未声明依赖（消费 ⊄ 声明——import 解析靠传递提升/幽灵装运，供应链静默覆盖类，
//      R-01 同族；ui-versions ⑦ 只查单向，本门禁补反向）；
//   ③ 无版本范围漂移：全依赖零 ^/~/>=/范围前缀（与 ui-versions ② 精确锁口径一致——ui-versions
//      ①~④ 锁「具体版本基线」，本文件锁「结构属性」，两门禁互补不重复数字）。
// 说明符提取 = 字符串感知逐态走查 lexer（token 流上匹配 import/from/require 语法位置）：
//   - 字符串/模板字面量内容、注释、正则字面量一律不进入 token 流——「import x from "left-pad"」
//     写在字符串或注释里零提取（ui-versions ⑧ 反证探针同源纪律；P-10 不可绕论证见 ⑤）；
//   - 模板插值 ${…} 内按代码态走查（嵌套花括号栈 + R-21 递减分支——插值内动态 import 可提取）；
//   - 边界（如实声明）：动态 import 传模板字面量（import(`x`)）非静态可解析，不提取；
//     本门禁扫描面 = src/ + webview/ + test/ + esbuild.mjs（P-03 口径，同 ui-versions ⑦；
//     scripts/ledger-reconcile.py 为 Python 非 JS 消费面，不在面内）。
// ⑤ P-10 自查：反证探针 + 人为注入演练留痕（演练记录见文末注释块）。

import * as fs from "fs";
import * as path from "path";
import { builtinModules } from "module";
import { fileURLToPath } from "url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../..", import.meta.url));
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), "utf8");

const pkgRaw = read("package.json");
const pkgWhole: unknown = JSON.parse(pkgRaw);
const pkg = pkgWhole as {
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
};

const escapeRegExp = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** 精确版本判据（ui-versions ② 同口径：零 ^/~/>=/x 通配等范围前缀）。 */
const isExact = (version: string): boolean => /^\d+\.\d+\.\d+([+-][0-9A-Za-z.-]+)?$/.test(version);

/**
 * ① 原文键总数（字符级、字符串字面量感知）：键 = 收引号后下一个非空白字符为 `:` 的字符串 token
 * （合法 JSON 中仅键后随冒号；值字符串内的 `"x":` 形态因字符串态跟踪不误计）。
 */
function rawKeyTotal(raw: string): number {
  let count = 0;
  let i = 0;
  while (i < raw.length) {
    if (raw[i] !== '"') {
      i++;
      continue;
    }
    let close = i + 1;
    while (close < raw.length) {
      if (raw[close] === "\\") {
        close += 2;
        continue;
      }
      if (raw[close] === '"') break;
      close++;
    }
    let next = close + 1;
    while (next < raw.length && /\s/.test(raw[next])) next++;
    if (raw[next] === ":") count++;
    i = close + 1;
  }
  return count;
}

/** ① 解析后键总数（全层级递归求和；JSON.parse 对同级重复键静默取后者 → 与原文键总数之差即重复键数）。 */
function parsedKeyTotal(value: unknown): number {
  if (Array.isArray(value)) {
    return value.reduce((sum: number, item) => sum + parsedKeyTotal(item), 0);
  }
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const values = Object.values(record).reduce((sum: number, item) => sum + parsedKeyTotal(item), 0);
    return Object.keys(record).length + values;
  }
  return 0;
}

/* ---------------- 说明符提取：字符串感知逐态走查 lexer ---------------- */

type Tok = { kind: "id" | "str" | "punc"; text: string };

const ID_CHAR = /[A-Za-z0-9_$]/;

/** 正则字面量起始判据（回看非空白有效字符；关键字/标点后 → 正则；标识符/）/]/./++/-- 后为除法）。 */
const REGEX_PRECEDING_KEYWORDS = new Set([
  "return", "typeof", "instanceof", "in", "of", "new", "delete", "void", "throw", "case", "do", "else", "yield", "await",
]);

function regexLiteralAllowed(text: string, at: number): boolean {
  let j = at - 1;
  while (j >= 0 && /\s/.test(text[j])) j--;
  if (j < 0) return true;
  const ch = text[j];
  if (/[A-Za-z0-9_$]/.test(ch)) {
    let k = j;
    while (k >= 0 && /[A-Za-z0-9_$]/.test(text[k])) k--;
    return REGEX_PRECEDING_KEYWORDS.has(text.slice(k + 1, j + 1));
  }
  if (ch === ")" || ch === "]" || ch === ".") return false;
  if ((ch === "+" || ch === "-") && j > 0 && text[j - 1] === ch) return false;
  return true;
}

/**
 * 词法走查（代码 / 行注释 / 块注释 / 单双引号字符串 / 模板字面量（${} 插值嵌套栈 + R-21 递减
 * 分支）/ 正则字面量）。产出 token 流：标识符（含关键字）、字符串字面量值、单字符标点；
 * 注释与正则字面量零产出；模板字面量内容零产出（插值段按代码态产出——插值内真实语句可见）。
 */
function lexCode(text: string): Tok[] {
  const toks: Tok[] = [];
  const tplBraceDepth: number[] = [];
  let inClass = false;
  let state: "code" | "line" | "block" | "sq" | "dq" | "tpl" | "regex" = "code";
  let i = 0;
  const push = (kind: Tok["kind"], t: string): void => {
    toks.push({ kind, text: t });
  };
  while (i < text.length) {
    const c = text[i];
    switch (state) {
      case "line":
        if (c === "\n") state = "code";
        i += 1;
        break;
      case "block":
        if (c === "*" && text[i + 1] === "/") {
          state = "code";
          i += 2;
        } else i += 1;
        break;
      case "sq":
      case "dq": {
        const quote = state === "sq" ? "'" : '"';
        i += 1;
        let value = "";
        while (i < text.length && text[i] !== quote) {
          if (text[i] === "\\") {
            value += text.slice(i, i + 2);
            i += 2;
            continue;
          }
          value += text[i];
          i += 1;
        }
        i += 1;
        push("str", value);
        state = "code";
        break;
      }
      case "tpl":
        if (c === "\\") i += 2;
        else if (c === "`") {
          state = "code";
          i += 1;
        } else if (c === "$" && text[i + 1] === "{") {
          state = "code";
          tplBraceDepth.push(0);
          i += 2;
        } else i += 1;
        break;
      case "regex":
        if (c === "\\") i += 2;
        else if (c === "[") {
          inClass = true;
          i += 1;
        } else if (c === "]") {
          inClass = false;
          i += 1;
        } else if (c === "/" && !inClass) {
          state = "code";
          i += 1;
        } else i += 1;
        break;
      case "code":
      default: {
        if (c === "/" && text[i + 1] === "/") {
          state = "line";
          i += 2;
          break;
        }
        if (c === "/" && text[i + 1] === "*") {
          state = "block";
          i += 2;
          break;
        }
        if (c === "/" && regexLiteralAllowed(text, i)) {
          state = "regex";
          inClass = false;
          i += 1;
          break;
        }
        if (c === "'") {
          state = "sq";
          break;
        }
        if (c === '"') {
          state = "dq";
          break;
        }
        if (c === "`") {
          state = "tpl";
          break;
        }
        if (/\s/.test(c)) {
          i += 1;
          break;
        }
        if (ID_CHAR.test(c)) {
          let j = i;
          while (j < text.length && ID_CHAR.test(text[j])) j += 1;
          push("id", text.slice(i, j));
          i = j;
          break;
        }
        if (c === "{") {
          if (tplBraceDepth.length > 0) tplBraceDepth[tplBraceDepth.length - 1] += 1;
          i += 1;
          break;
        }
        if (c === "}") {
          if (tplBraceDepth.length > 0 && tplBraceDepth[tplBraceDepth.length - 1] > 0) {
            tplBraceDepth[tplBraceDepth.length - 1] -= 1;
          } else if (tplBraceDepth.length > 0) {
            tplBraceDepth.pop();
            state = "tpl";
          }
          i += 1;
          break;
        }
        push("punc", c);
        i += 1;
        break;
      }
    }
  }
  return toks;
}

/**
 * token 流上的说明符匹配（语法位置判定，非源码正则）：
 * `from "N"`（import/export 声明）｜`import "N"`（副作用 import）｜`import("N")`（动态）｜
 * `require("N")` / `require.resolve("N")`（含 `import x = require("N")` 形态）。
 * from/import/require 仅在上述语法位置后随字符串 token 才提取——字符串值、对象键（`{from: "x"}` 的
 * `:` 分隔）、方法调用（`obj.from(`）均不命中。
 */
function specifiersFromTokens(toks: Tok[]): string[] {
  const out: string[] = [];
  const isStr = (t: Tok | undefined): t is Tok => t !== undefined && t.kind === "str";
  const isId = (t: Tok | undefined, name: string): t is Tok => t !== undefined && t.kind === "id" && t.text === name;
  const isPunc = (t: Tok | undefined, name: string): t is Tok => t !== undefined && t.kind === "punc" && t.text === name;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.kind === "str") {
      const prev = toks[i - 1];
      if (isId(prev, "from") || isId(prev, "import")) out.push(t.text);
      continue;
    }
    if (t.kind === "id" && (t.text === "import" || t.text === "require")) {
      const a = toks[i + 1];
      if (isPunc(a, ".")) {
        if (isId(toks[i + 2], "resolve") && isPunc(toks[i + 3], "(") && isStr(toks[i + 4])) out.push(toks[i + 4].text);
      } else if (isPunc(a, "(") && isStr(toks[i + 2])) {
        out.push(toks[i + 2].text);
      }
    }
  }
  return out;
}

/** 源码文本 → 外部说明符列表（纯函数——⑤ 反证探针注入合成样本用）。 */
const specifiersOf = (text: string): string[] => specifiersFromTokens(lexCode(text));

/** 说明符 → 包根（scoped 取前两段）；相对/绝对/node: 前缀路径返回 null。 */
function packageRoot(spec: string): string | null {
  if (spec.startsWith(".") || spec.startsWith("/") || spec.startsWith("node:")) return null;
  const parts = spec.split("/");
  if (spec.startsWith("@")) return parts.length >= 2 ? `${parts[0]}/${parts[1]}` : null;
  return parts[0];
}

/** Node 内建模块与宿主供给面（vscode 由 VS Code 宿主提供，类型来自 @types/vscode）——非「未声明依赖」。 */
const NODE_BUILTINS = new Set(builtinModules);
const HOST_PROVIDED = new Set(["vscode"]);

/** 扫描面内说明符 → 外部包根集合（内建/宿主/相对路径剔除；probe 参数供 ⑤ 注入合成面）。 */
function externalRoots(surface: { file: string; text: string }[]): Set<string> {
  const out = new Set<string>();
  for (const { text } of surface) {
    for (const spec of specifiersOf(text)) {
      const r = packageRoot(spec);
      if (r === null || NODE_BUILTINS.has(r) || HOST_PROVIDED.has(r)) continue;
      out.add(r);
    }
  }
  return out;
}

const VITEST_ENV_DIRECTIVE = "@vitest" + "-environment";

/** vitest 文件级环境注解指令（注释形态的编译器指令，值为环境包名——jsdom 的消费形态；原文匹配）。 */
function directiveEnvs(text: string): string[] {
  return [...text.matchAll(new RegExp(`${escapeRegExp(VITEST_ENV_DIRECTIVE)}\\s+(\\S+)`, "g"))].map((m) => m[1]);
}

/** ③ 无 import 消费面豁免（与 ui-versions ⑦ UNUSED_DEP_EXEMPTIONS 同清单——ambient/工具链类）。 */
const EXEMPT_NO_IMPORT: Readonly<Record<string, string>> = {
  "@lobehub/icons-static-svg": "Issue #128 构建期 SVG 源料（test/tooling/gen-provider-icons.mjs 以文件面读取 node_modules 内 mono .svg 生成注册表——非模块 import 消费形态；生成产物 webview/main/providerIcons.ts 提交入库随 esbuild 打包，运行时零依赖）",
  "material-icon-theme": "Issue #190 构建期 SVG 源料（test/tooling/gen-file-icons.mjs 以文件面读取 node_modules 内 .svg + dist/material-icons.json 匹配表生成注册表——非模块 import 消费形态；生成产物 webview/main/fileIcons.ts 提交入库随 esbuild 打包，运行时零依赖）",
  "@types/node": "TS ambient 类型（tsconfig types:[\"node\"] 自动加载，无 import 消费面）",
  "@types/vscode": "TS ambient 类型（tsconfig types:[\"vscode\"]，import \"vscode\" 的类型声明来源，宿主实现）",
  typescript: "构建工具链（scripts `tsc --noEmit` 命令行调用，不入源码 import）",
};

const SOURCE_FILE_EXT = /\.(ts|tsx|js|mjs|cjs)$/;

function walkSourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkSourceFiles(p));
    else if (SOURCE_FILE_EXT.test(entry.name)) out.push(p);
  }
  return out;
}

/** P-03 扫描面：src/ + webview/ + test/ 递归 + esbuild.mjs（与 ui-versions ⑦ 同面）。 */
const SCAN_SURFACE: { file: string; text: string }[] = [
  ...["src", "webview", "test"]
    .flatMap((dir) => walkSourceFiles(path.join(root, dir)))
    .sort(),
  path.join(root, "esbuild.mjs"),
].map((file) => ({ file: path.relative(root, file), text: fs.readFileSync(file, "utf8") }));

/** 消费集合（import/require/动态 import/export-from 说明符包根 + 环境注解指令包名）。 */
const consumedSet = (surface: { file: string; text: string }[]): Set<string> => {
  const out = externalRoots(surface);
  for (const { text } of surface) for (const env of directiveEnvs(text)) out.add(env);
  return out;
};

describe("package.json 结构门禁（P-03 / TASK-020 真实落地）", () => {
  it("① 键数一致：解析后键总数 == 原文键总数（全层级重复键检测——R-01 四组重复键全绿穿透类的拦截）", () => {
    expect(
      parsedKeyTotal(pkgWhole),
      "package.json 存在重复键（JSON.parse 静默取后者）：解析后键总数 ≠ 原文键总数",
    ).toBe(rawKeyTotal(pkgRaw));
  });

  it("② 无版本范围漂移：dependencies/devDependencies 全部精确版本（零 ^/~/>= 前缀；与 ui-versions ② 同口径——具体版本基线由 ui-versions ①~④ 锁定，本断言锁结构属性）", () => {
    for (const [name, version] of Object.entries(pkg.dependencies)) {
      expect(isExact(version), `dependencies ${name}=${version} 含范围前缀（P-03 版本漂移面）`).toBe(true);
    }
    for (const [name, version] of Object.entries(pkg.devDependencies)) {
      expect(isExact(version), `devDependencies ${name}=${version} 含范围前缀（P-03 版本漂移面）`).toBe(true);
    }
  });

  it("③ 无用依赖：声明集 ⊆ 消费集（每键在 src/ webview/ test/ esbuild.mjs 有 ≥1 语法位置消费或登记豁免；豁免清单须与实存对账防过期漂移）", () => {
    const consumed = consumedSet(SCAN_SURFACE);
    for (const [name, reason] of Object.entries(EXEMPT_NO_IMPORT)) {
      expect(
        pkg.devDependencies[name] ?? pkg.dependencies[name],
        `豁免项 ${name}（${reason}）已不在声明面——请同步移除豁免登记，防清单过期漂移`,
      ).toBeDefined();
    }
    const allDeps: Record<string, string> = { ...pkg.dependencies, ...pkg.devDependencies };
    for (const name of Object.keys(allDeps)) {
      if (EXEMPT_NO_IMPORT[name]) continue;
      expect(
        consumed.has(name),
        `依赖 ${name} 在 src/ webview/ test/ esbuild.mjs 零消费——无用依赖应删除；若属 ambient/工具链用途，请在 EXEMPT_NO_IMPORT 登记豁免并注明理由`,
      ).toBe(true);
    }
  });

  it("④ 未声明依赖：消费集 ⊆ 声明集（import 解析不得靠传递提升/幽灵装运——供应链静默覆盖类，R-01 同族；ui-versions ⑦ 单向检测的补反向）", () => {
    const consumed = consumedSet(SCAN_SURFACE);
    const declared = new Set([...Object.keys(pkg.dependencies), ...Object.keys(pkg.devDependencies)]);
    for (const name of [...consumed].sort()) {
      expect(
        declared.has(name),
        `源码 import 了未声明依赖 ${name}——模块解析靠 node_modules 提升/传递装运（幽灵依赖）；须在 package.json 声明或移除该 import`,
      ).toBe(true);
    }
  });

  it("⑤ P-10 可绕过性自查：反证探针（假阳/假阴双向）+ 注入演练留痕（见文末注释块）", () => {
    // A. ① 重复键检测器双探针（注入重复键 → 键数差 ≥1 → 门禁 ① 必红；无重复 → 差 0）
    expect(parsedKeyTotal(JSON.parse('{"a":1,"a":2}'))).toBe(1);
    expect(rawKeyTotal('{"a":1,"a":2}')).toBe(2);
    expect(parsedKeyTotal(JSON.parse('{"a":{"b":1,"b":2},"c":3}'))).toBe(3);
    expect(rawKeyTotal('{"a":{"b":1,"b":2},"c":3}')).toBe(4);
    expect(parsedKeyTotal(JSON.parse('{"a":1,"b":{"c":2}}'))).toBe(3);
    expect(rawKeyTotal('{"a":1,"b":{"c":2}}')).toBe(3);
    // 值字符串内的 `"x":` 形态不误计（字符串态跟踪）
    expect(rawKeyTotal('{"a":"x:y"}')).toBe(1);
    // B. ② isExact 探针
    expect(isExact("1.2.3")).toBe(true);
    expect(isExact("1.2.3-beta.1")).toBe(true);
    expect(isExact("^1.2.3")).toBe(false);
    expect(isExact("~1.2.3")).toBe(false);
    expect(isExact(">=1.2.3")).toBe(false);
    expect(isExact("1.2.x")).toBe(false);
    // C. ③④ 说明符提取不可绕论证（字符串感知逐态走查：仅认语法位置，字符串/注释内容零提取）
    // 假阴性反证（真实消费语句各形态均命中）
    expect(specifiersOf('import x from "left-pad";')).toEqual(["left-pad"]);
    expect(specifiersOf('import x, { y } from "left-pad/sub";')).toEqual(["left-pad/sub"]);
    expect(specifiersOf('import type { X } from "left-pad";')).toEqual(["left-pad"]);
    expect(specifiersOf('export { a } from "left-pad";')).toEqual(["left-pad"]);
    expect(specifiersOf('export * from "left-pad";')).toEqual(["left-pad"]);
    expect(specifiersOf('import "left-pad/sub.css";')).toEqual(["left-pad/sub.css"]);
    expect(specifiersOf('const x = require("left-pad");')).toEqual(["left-pad"]);
    expect(specifiersOf('const x = require.resolve("left-pad");')).toEqual(["left-pad"]);
    expect(specifiersOf('const x = await import("left-pad");')).toEqual(["left-pad"]);
    expect(specifiersOf('import x = require("left-pad");')).toEqual(["left-pad"]);
    expect(specifiersOf('const t = `a ${await import("left-pad")} b`;')).toEqual(["left-pad"]);
    // 假阳性反证（字符串/注释/正则/模板内容里的 import 形态一律不提取）
    expect(specifiersOf("const s = 'import x from \"left-pad\";';")).toEqual([]);
    expect(specifiersOf('const s = "const x = require(\'left-pad\');";')).toEqual([]);
    expect(specifiersOf('// import x from "left-pad";\n')).toEqual([]);
    expect(specifiersOf('/*\n  import x from "left-pad";\n*/\n')).toEqual([]);
    expect(specifiersOf('const a = 1; // require("left-pad");\n')).toEqual([]);
    expect(specifiersOf('const t = `http://a import x from "left-pad"`;')).toEqual([]);
    expect(specifiersOf('const o = { from: "left-pad", require: "x" };')).toEqual([]);
    expect(specifiersOf('obj.from("left-pad");')).toEqual([]);
    // 剥离边界反证（正则含引号/字符串 URL 后的真实消费不丢——lexer 不被引号内容破坏）
    expect(specifiersOf('const re = /["\']/; import x from "left-pad";')).toEqual(["left-pad"]);
    expect(specifiersOf('const u = "https://example.com/"; import x from "left-pad";')).toEqual(["left-pad"]);
    expect(specifiersOf('const re = /^file:\\/\\//; import x from "left-pad";')).toEqual(["left-pad"]);
    // D. 包根归类探针
    expect(packageRoot("@scope/pkg/sub")).toBe("@scope/pkg");
    expect(packageRoot("left-pad")).toBe("left-pad");
    expect(packageRoot("./rel")).toBeNull();
    expect(packageRoot("node:fs")).toBeNull();
    expect(NODE_BUILTINS.has("fs")).toBe(true);
    // E. ④ 方向探针（合成扫描面：幽灵依赖必被检出——③④ 的判定逻辑在合成面上双向锁定）
    const synthetic = [{ file: "<probe>.ts", text: 'import x from "left-pad";\nimport y from "fs";\nimport z from "vscode";\n' }];
    expect([...externalRoots(synthetic)]).toEqual(["left-pad"]);
  });
});

/*
 * P-10 注入演练留痕（TASK-020 执行时实做，非纸面宣称）：
 * ① 重复键演练：向 package.json 顶层人为注入一组重复键（`"version": "0.1.16"` 第二次出现）后
 *    `npx vitest run test/unit/pkg-structure.test.ts` → 断言 ① 红：
 *    「package.json 存在重复键（JSON.parse 静默取后者）：解析后键总数 ≠ 原文键总数」；
 *    还原后复跑全绿（git checkout -- package.json，演练零残留）。
 * ② 同型演练对 ui-versions ⑥（既有门禁）同样触发——两门禁独立双保险。
 * 演练具体命令与输出摘要记录于 docs/tasks/TASK-020-p-batch-landing.md（证据留痕义务，规范 §0.3）。
 */
