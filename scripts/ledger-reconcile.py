#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ledger 闭环回填对账脚本（P-16 载体，TASK-020 落地）。

口径来源：DevelopmentGuidelines/github-operations.md §4.3 第 5 条（闭环回填对账条款）与
docs/review/ledger.md P-16 行治理动作列。总调度在关闭 R-NN Issue / 裁决 P-NN 的批次闭环提交
前执行本脚本，对账留痕随关闭提交入库（对账 grep 口径的报告化载体）。

用法：
  python3 scripts/ledger-reconcile.py             # 严格模式：发现漂移 exit 1
  python3 scripts/ledger-reconcile.py --dry-run   # 只报不判，恒 exit 0（演练/留痕用）

凭证：读环境变量 GITHUB_TOKEN 或 GH_TOKEN（不内置、不回显、不落盘，github-operations §2.4
红线）。无 token 时平台腿跳过——严格模式 exit 2（不完整 ≠ 通过），--dry-run 照常出本地报告。
坐标：owner/repo 默认自 `git remote get-url origin` 解析（坐标以本地 remote 为准，禁止凭记忆
写 owner/repo，github-operations §2.1），可 --owner/--repo 覆盖。

对账口径（P-16 治理动作列）：
  ① R 行 ↔ 平台两态：R 行状态 closed/dismissed ⟺ 平台 Issue state=closed（行内首个
     Issue 号为该行映射——去向列权威口径）；filed/open/proposed 等 ⟺ open；
  ② not_planned 注记核验：平台 closed 且 state_reason=not_planned 的 Issue 对应行，
     行文本须含「not_planned」（R-03/R-13/R-14 口径：平台裁决关闭必须在 ledger 行留注记）；
  ③ 计数等价：主表非 closed/dismissed 的 R 行数 == 平台 open Issue 数（注入口径：计全部
     open Issue，含 PR 剔除；通道 A 用户报障暂未映射 R 行时会差一行——属真实漂移信号，
     不是脚本误报，报告原文点出）；
  ④ P 行行内一致：状态 proposed ⟺ 去向列含「待裁决」；accepted/dismissed 行去向列不得
     仍含「待裁决」（R-35 行内矛盾检测：「整批 accepted 但去向列仍待裁决」）；
  ⑤ P-17 证据三件套 + 指向正确性校验（警示级，不计入漂移判定；⑤ 腿升级 = TASK-028，#49/R-44
     盲区闭合、P-20 判据落地）：accepted 行宜附「文件路径 + mtime + commit/sha256」落地证据
     （spiral-upward §6 P-NN 状态翻转证据义务；历史行缺失归 R-35/#37 处置面，P-17 生效
     （2026-12-09）之后翻转的 accepted 行缺失即应在此报告点出并回填）；行含 sha256: 前缀指纹时，
     按去向列路径提示解析落地面文件（显式相对路径/别名提示；无法解析则跳过并注记，不猜）并现算
     sha256 对照——一致留 [指向核验] 痕；不一致报 [指向错]（能匹配其他 DevelopmentGuidelines 文件
     现值时点名跨文件错指 = R-44 形态；纯滞后形态提示行主按 P-17/P-20 刷新三件套）。
  ⑥ P 表结构断言（R-39 结构盲区修复，TASK-022；语义腿前置门）：P 行序列自 P-01 至最大在册
     编号连续无跳号、行首编号唯一且升序、每行管线列数 == 6（P-14 并入 P-13 的既定豁免除外）；
     任一断言失败即报「表损坏」并跳过 ④⑤ 语义腿（结构不可信时语义结论必假——R-39 假阴性
     教训：R-38 损坏表上旧版 --dry-run 曾报「本地腿零漂移」），严格模式 exit 1。

零写动作：本脚本只读（ledger 文本 + git remote 只读命令 + GitHub REST GET），不修改任何文件、
不执行任何平台写操作；--dry-run 与默认模式在写面上等价（差异仅在退出码判定）。

解析边界（如实声明）：ledger 表行按 `|` 分列取前三格（编号/状态/去向）；行内单元格含转义
竖线的形态不在支持集（现基线零出现，出现即人工对账）。
"""

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.request

R_LINE = re.compile(r"^\|\s*(R-\d+)\s*\|")
P_LINE = re.compile(r"^\|\s*(P-\d+)\s*\|")
ISSUE_REF = re.compile(r"Issue\s+#?(\d+)")
CLOSED_ROW_STATES = {"closed", "dismissed"}

# ---- P 表结构断言（⑥ 腿，#41/R-39 修复，TASK-022 落地）----
# R-38 实证：两轮手工批量正则把 P 表写坏（行首丢失嵌行/多行合一/编号双现），而语义腿零检出
# （R-39 假阴性：7f65034 损坏表上 --dry-run 报「本地腿零漂移」+ exit 0）。本腿为语义对账前置门，
# 任一断言失败即报「表损坏」而非语义漂移/零漂移，并令严格模式 exit 1（本地腿硬证据，优先于
# 「无 token 不完整」判定——表损坏的检出不依赖平台腿）。
P_EXPECTED_COLS = 6  # P 表管线列数：编号|状态|去向|内容|将拦截的缺陷类|可判定验收方式
# 序列连续豁免集：P-14 于 2026-12-04 总调度结构清理并入 P-13（ledger P-13 行验收列注记在册），
# 表内无 P-14 行属既定治理态而非跳号损伤；豁免集外缺号 = 表损坏。
P_MERGED_ABSENT = {"14"}

# ---- ⑤ 腿指向正确性校验（#49/R-44 盲区升级，P-20 判据落地，TASK-028）----
# 旧判据仅查「mtime 字样存在」——R-44 实证其对「记录指纹 ≠ 落地面文件」零检出：P-18 行曾载
# spiral-upward 指纹（8dc42916d6b3）而路径提示自称 dev-guidelines，旧 ⑤ 腿全绿（假阴性盲区）。
# 新判据：accepted 行去向列含 sha256: 前缀指纹时，按行内路径提示解析落地面文件，现算 sha256 对照：
#   一致 → [指向核验] 留痕（绿）；
#   不一致 → [指向错] 警示（P-20 载文口径「错指行进警示」，警示级不计入漂移判定）——能匹配其他
#            DevelopmentGuidelines 文件现值时点名跨文件错指（R-44 形态），否则提示落地面后续
#            修订致三件套滞后、行主按 P-17/P-20 刷新（滞后形态同为「与现值不符」的如实报告）；
#   路径提示无法解析 → [指向未验] 跳过并注记（不猜）。
# 路径提示解析两形态：①显式相对路径（如「DevelopmentGuidelines/spiral-upward.md §6」，须实际存在）；
# ②别名提示（如「dev-guidelines」「spiral-upward」→ DevelopmentGuidelines/ 对应文件）；取 sha256:
# 记录位之前最近的提示（「三件套=路径 X+mtime…+sha256:…」形态即紧邻路径），记录位前无提示时取
# 全文首个提示。
FINGERPRINT_RE = re.compile(r"sha256:([0-9a-fA-F]{6,64})")
EXPLICIT_PATH_RE = re.compile(r"(?:[\w.-]+/)*[\w.-]+\.(?:md|ts|tsx|js|mjs|py)")
PATH_ALIASES = (
    ("dev-guidelines", "DevelopmentGuidelines/development-guidelines.md"),
    ("development-guidelines", "DevelopmentGuidelines/development-guidelines.md"),
    ("spiral-upward", "DevelopmentGuidelines/spiral-upward.md"),
    ("github-operations", "DevelopmentGuidelines/github-operations.md"),
    ("versioning", "DevelopmentGuidelines/versioning.md"),
    ("agent-workflow", "DevelopmentGuidelines/agent-workflow.md"),
)

# P-10 注入演练留痕（TASK-022 §4，2026-12-18；探针对象 = 本断言组，演练体 = /tmp 副本）：
#   演练 A 嵌行（R-38 P-07/P-08 形态复刻）：将 P-10 行并入 P-09 行尾（行首「| P-10 |」摘除）
#     → 严格模式 exit 1，表损坏 ×2（P-09 列数 12≠6 + P-10 序列缺行）；旧版同一损坏表报
#     「本地腿零漂移」= R-39 假阴性实证的复现位；
#   演练 B 双现：P-12 行整行复制一份 → exit 1，表损坏 ×2（行首编号重复 P-12 ×2 + 行序非升序）；
#   演练 C 跳号：整行删除 P-15 → exit 1，表损坏 ×1（P-15 序列缺行）；
#   假阳性反证：修复后 repo ledger 复跑 → 结构断言 PASS + 本地腿零漂移。

# P-10 注入演练留痕（TASK-028 §4，2026-12-19；探针对象 = ⑤ 腿指向正确性校验，演练体 = /tmp 副本
# [仅 scripts/ + docs/review/ledger.md + DevelopmentGuidelines/，零仓库污染、用后即清亲证]）：
#   演练 A 错指注入（R-44 形态复刻）：/tmp 副本 ledger P-18 行 sha256:583c6c396668 → 8dc42916d6b3
#     （= spiral-upward.md 现值，跨文件错指）→ ⑤ 腿红：
#     「[指向错] P-18 行 sha256:8dc42916d6b3 ≠ DevelopmentGuidelines/development-guidelines.md
#     现算 491fe442d99e——实为 DevelopmentGuidelines/spiral-upward.md 现值（跨文件错指,R-44 形态）」；
#   对照腿：git HEAD 旧版脚本（仅查 mtime 字样/三件套在场面）对同一错指注入态 → 零检出
#     （grep 指向错|指向核验 = 0）= R-44 盲区复现位——旧判据对指纹错指全绿；
#   演练 B 正确指纹注入：P-18 行 sha256 → 副本内 development-guidelines.md 现算值
#     （491fe442d99e）→ ⑤ 腿绿：[指向核验] P-17/P-18 两行一致留痕、零 [指向错]；
#   演练 C 路径提示不可解析：抹除 P-18 行两处路径提示（保留 sha256:）→
#     [指向未验] 跳过现算对照并注记（P-20 口径:不猜；同步如实报三件套缺路径警示）；
#   假阳性反证：仓库现值复跑 → P-17 行 [指向核验] 一致（spiral-upward.md 12-09 后未变，
#     8dc42916d6b3 现值即行载值）；P-18 行载文为 2026-12-18 时点指纹（583c6c396668，
#     TASK-028 批前亲测与文件一致）——TASK-028 批内 development-guidelines.md 修订（#D 索引消歧/
#     P-21 条款/修订记录）后按滞后形态如实报 [指向错] 并载现算值，行主（总调度）按 P-17/P-20
#     刷新三件套后即清——判据如实披露，非脚本误报。


def repo_root():
    return os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def file_sha256_hex(rel_path):
    """现算落地面文件 sha256（十六进制全值）；文件不可读返回 None。"""
    full = os.path.join(repo_root(), rel_path)
    try:
        with open(full, "rb") as fh:
            return hashlib.sha256(fh.read()).hexdigest()
    except OSError:
        return None


def guideline_hashes():
    """⑤ 腿跨文件错指点名辅助：DevelopmentGuidelines/*.md 现算指纹表（相对路径 → sha256 hex）。"""
    out = {}
    root = os.path.join(repo_root(), "DevelopmentGuidelines")
    if not os.path.isdir(root):
        return out
    for name in sorted(os.listdir(root)):
        if not name.endswith(".md"):
            continue
        rel = "DevelopmentGuidelines/" + name
        digest = file_sha256_hex(rel)
        if digest:
            out[rel] = digest
    return out


def resolve_landing_hint(disposition):
    """⑤ 腿路径提示解析：返回落地面相对路径，无法解析返回 None（规则见模块注释，不猜）。"""
    fp = FINGERPRINT_RE.search(disposition)
    anchor = fp.start() if fp else len(disposition)
    candidates = []  # (位置, 相对路径)；取 sha256: 记录位之前最近者
    for m in EXPLICIT_PATH_RE.finditer(disposition):
        rel = m.group(0)
        if m.start() < anchor and os.path.isfile(os.path.join(repo_root(), rel)):
            candidates.append((m.start(), rel))
    for alias, rel in PATH_ALIASES:
        pos = disposition.find(alias)
        if pos != -1 and pos < anchor:
            candidates.append((pos, rel))
    if not candidates:  # 记录位前无提示 → 全文首个可用提示兜底（显式路径优先于别名）
        for m in EXPLICIT_PATH_RE.finditer(disposition):
            rel = m.group(0)
            if os.path.isfile(os.path.join(repo_root(), rel)):
                candidates.append((m.start(), rel))
                break
        if not candidates:
            for alias, rel in PATH_ALIASES:
                pos = disposition.find(alias)
                if pos != -1:
                    candidates.append((pos, rel))
                    break
    if not candidates:
        return None
    return max(candidates, key=lambda c: c[0])[1]


def parse_ledger(ledger_path):
    r_rows, p_rows = [], []
    with open(ledger_path, encoding="utf-8") as fh:
        for line in fh:
            line = line.rstrip("\n")
            if R_LINE.match(line):
                cells = [c.strip() for c in line.strip().strip("|").split("|")]
                r_rows.append({"id": cells[0], "status": cells[1] if len(cells) > 1 else "", "text": line})
            elif P_LINE.match(line):
                cells = [c.strip() for c in line.strip().strip("|").split("|")]
                p_rows.append(
                    {
                        "id": cells[0],
                        "status": cells[1] if len(cells) > 1 else "",
                        "disposition": cells[2] if len(cells) > 2 else "",
                        "cols": len(cells),  # 管线列数（⑥ 表结构断言判据）
                        "text": line,
                    }
                )
    return r_rows, p_rows


def check_p_table_structure(p_rows):
    """⑥ P 表结构断言（R-38 损伤形态检出）：序列连续无跳号、行首编号唯一且升序、列数一致。

    返回 (faults, max_num, expected_rows)；faults 非空 = 表损坏，语义腿（④⑤）不可执行。
    """
    faults = []
    if not p_rows:
        return ["P 表零行——表整体缺失（表损坏）"], 0, 0
    nums = [int(row["id"][2:]) for row in p_rows]
    max_num = max(nums)
    expected_rows = sum(1 for n in range(1, max_num + 1) if str(n) not in P_MERGED_ABSENT)
    # 行首编号唯一（R-38 双现形态）
    seen = {}
    for row in p_rows:
        seen.setdefault(row["id"], 0)
        seen[row["id"]] += 1
    for pid, count in seen.items():
        if count > 1:
            faults.append("P 表行首编号重复：{} ×{}（R-38 双现形态，表损坏）".format(pid, count))
    # 行序升序（行错位形态；相等序列由双现检查独立点名，此处只报严格降序对）
    for i in range(1, len(nums)):
        if nums[i] < nums[i - 1]:
            faults.append(
                "P 表行序非升序：P-{:02d} 行出现于 P-{:02d} 行之后——疑似行错位（表损坏）".format(nums[i], nums[i - 1])
            )
            break
    # 序列连续（行首丢失嵌行/整行删除形态）
    missing = [n for n in range(1, max_num + 1) if n not in set(nums) and str(n) not in P_MERGED_ABSENT]
    if missing:
        faults.append(
            "P 表序列跳号：P-{} 缺行（预期 P-01..P-{:02d} 连续无跳号；豁免 = P-14 并入 P-13）——表损坏".format(
                "/".join("{:02d}".format(n) for n in missing), max_num
            )
        )
    # 每行管线列数一致（多行合一/嵌行形态；P-17 行尾嵌 P-18 的现损伤形态同族）
    for row in p_rows:
        if row["cols"] != P_EXPECTED_COLS:
            faults.append(
                "P-{} 行列数 {} ≠ {}（管线计数）——疑似多行合一/嵌行（R-38 形态），表损坏".format(
                    row["id"][2:], row["cols"], P_EXPECTED_COLS
                )
            )
    # 行数兜底（P-00/表内越界编号等零散形态：前四查全过而行数仍不符时点名）
    if not faults and len(p_rows) != expected_rows:
        faults.append(
            "P 表行数 {} ≠ 预期 {}（P-01..P-{:02d} 减并入豁免）——表损坏".format(len(p_rows), expected_rows, max_num)
        )
    return faults, max_num, expected_rows


def default_repo():
    try:
        out = subprocess.run(
            ["git", "remote", "get-url", "origin"], cwd=repo_root(),
            capture_output=True, text=True, timeout=10, check=True,
        ).stdout.strip()
    except Exception as exc:  # noqa: BLE001 —— 坐标不可解析即人工指定,不猜
        print(f"[COORD] git remote 解析失败（{exc}）——请以 --owner/--repo 显式指定", file=sys.stderr)
        return None, None
    m = re.search(r"github\.com[:/]([^/]+)/([^/.\s]+?)(?:\.git)?$", out)
    if not m:
        print(f"[COORD] origin URL 非 github 形态：{out}——请以 --owner/--repo 显式指定", file=sys.stderr)
        return None, None
    return m.group(1), m.group(2)


def fetch_issues(owner, repo, token, timeout=20):
    """GitHub REST 只读拉取全量 Issue（state=all，剔除 PR），返回 {number: issue}。"""
    issues = {}
    for page in range(1, 11):
        url = "https://api.github.com/repos/{}/{}/issues?state=all&per_page=100&page={}".format(owner, repo, page)
        req = urllib.request.Request(
            url,
            headers={
                "Authorization": "Bearer " + token,
                "Accept": "application/vnd.github+json",
                "X-GitHub-Api-Version": "2022-11-28",
                "User-Agent": "sdysyhj-ledger-reconcile",
            },
        )
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            batch = json.loads(resp.read().decode("utf-8"))
        if not isinstance(batch, list):
            raise RuntimeError("GitHub API 返回非预期形态（可能为错误 JSON）")
        for item in batch:
            if "pull_request" in item:  # issues 端点含 PR——两态盘点口径剔除
                continue
            issues[item["number"]] = item
        if len(batch) < 100:
            break
    return issues


def main():
    ap = argparse.ArgumentParser(description="ledger 闭环回填对账（P-16）：ledger R/P 行 ↔ 平台两态 + not_planned 注记核验")
    ap.add_argument("--dry-run", action="store_true", help="只报不判，恒 exit 0")
    ap.add_argument("--ledger", default=os.path.join(repo_root(), "docs", "review", "ledger.md"), help="ledger.md 路径")
    ap.add_argument("--owner", default=None, help="覆盖 owner（默认自 git remote 解析）")
    ap.add_argument("--repo", default=None, help="覆盖 repo（默认自 git remote 解析）")
    args = ap.parse_args()

    if not os.path.isfile(args.ledger):
        print(f"[FATAL] ledger 不存在：{args.ledger}", file=sys.stderr)
        return 2
    r_rows, p_rows = parse_ledger(args.ledger)
    print("== ledger-reconcile（P-16 对账） ==")
    print("ledger: {}  R 行 {} / P 行 {}".format(args.ledger, len(r_rows), len(p_rows)))

    # ⑥ P 表结构断言（语义腿前置门，#41/R-39 修复）——先验表结构再谈语义对账
    structure_faults, p_max, p_expected = check_p_table_structure(p_rows)
    if structure_faults:
        for fault in structure_faults:
            print("[表损坏] " + fault)
    else:
        print(
            "[表结构] P 表结构断言 PASS：行 {} = 预期 {}（序列 P-01..P-{:02d} 连续无跳号；P-14 并入 P-13 既定豁免）、每行列数 {} 一致、行首编号唯一且升序".format(
                len(p_rows), p_expected, p_max, P_EXPECTED_COLS
            )
        )

    drifts, warnings = [], []

    owner, repo = (args.owner, args.repo) if args.owner and args.repo else default_repo()
    if owner is None or repo is None:
        return 2

    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    issues = None
    if token:
        try:
            issues = fetch_issues(owner, repo, token)
        except urllib.error.HTTPError as exc:
            print(f"[PLATFORM] GitHub API HTTP {exc.code}——token 失效或无权限（token 不回显）", file=sys.stderr)
            return 2
        except Exception as exc:  # noqa: BLE001 —— 网络面异常统一降级为「不完整」
            print(f"[PLATFORM] 平台腿不可达（{exc}）——严格模式判不完整", file=sys.stderr)
            issues = None
    else:
        print("[TOKEN] 环境变量 GITHUB_TOKEN/GH_TOKEN 未设置——平台腿跳过（本地对账照常）")

    platform_open = None
    if issues is not None:
        platform_open = sum(1 for it in issues.values() if it["state"] == "open")
        platform_closed = sum(1 for it in issues.values() if it["state"] == "closed")
        print("平台: {}/{}  open={} closed={}（不含 PR）".format(owner, repo, platform_open, platform_closed))

        # ① R 行 ↔ 平台两态 + ② not_planned 注记核验
        for row in r_rows:
            m = ISSUE_REF.search(row["text"])
            if not m:
                continue  # 无 Issue 号的行（本地清理/dismissed 类）不参与两态对账
            num = int(m.group(1))
            issue = issues.get(num)
            if issue is None:
                drifts.append("{} 行引用 Issue #{} 平台不存在——映射断裂（R-NN 误引类）".format(row["id"], num))
                continue
            row_closed = row["status"] in CLOSED_ROW_STATES
            issue_closed = issue["state"] == "closed"
            if row_closed and not issue_closed:
                drifts.append("{} 行已 {} 但 Issue #{} 平台仍 open——回填超前/平台滞后".format(row["id"], row["status"], num))
            if not row_closed and issue_closed:
                drifts.append("{} 行状态 {} 但 Issue #{} 平台已 closed——批内关闭未回填（R-33 类）".format(row["id"], row["status"], num))
            if issue_closed and issue.get("state_reason") == "not_planned" and "not_planned" not in row["text"]:
                drifts.append("{} 行对应 Issue #{} 平台 not_planned 关闭,行文本缺 not_planned 注记（R-03/R-13/R-14 口径）".format(row["id"], num))

        # ③ 计数等价（注入口径：计全部 open Issue）
        non_closed_r = sum(1 for row in r_rows if row["status"] not in CLOSED_ROW_STATES)
        if non_closed_r != platform_open:
            drifts.append(
                "计数不等价：主表非 closed/dismissed R 行 {} vs 平台 open Issue {}（注入口径=计全部 open;"
                "通道 A 用户报障未映射 R 行会差一行——真实漂移信号,非脚本误报）".format(non_closed_r, platform_open)
            )
        else:
            print("计数等价：非 closed/dismissed R 行 {} == 平台 open {}".format(non_closed_r, platform_open))
    else:
        print("[SKIP] 平台两态/not_planned/计数等价三腿未执行（无 token 或平台不可达）")

    # ④/⑤ P 行语义腿——仅在表结构 PASS 后执行（结构损坏时行内一致/三件套结论必假：R-38
    # 损坏表上旧版曾报「本地腿零漂移」= R-39 假阴性实证；先修表再对账）
    if structure_faults:
        print("[SKIP] P 行语义腿（④行内一致/⑤三件套）未执行——表损坏，结构不可信，先修表再对账")
    else:
        for row in p_rows:
            pending = "待裁决" in row["disposition"]
            if row["status"] == "proposed" and not pending:
                drifts.append("{} 行状态 proposed 但去向列不含「待裁决」——行内口径漂移".format(row["id"]))
            if row["status"] in ("accepted", "dismissed") and pending:
                drifts.append("{} 行状态 {} 但去向列仍「待裁决」——R-35 行内矛盾（批准≠落地,须修去向列或回退状态）".format(row["id"], row["status"]))
        proposed = sum(1 for row in p_rows if row["status"] == "proposed")
        accepted = sum(1 for row in p_rows if row["status"] == "accepted")
        print("P 行：proposed={}（待裁决）accepted={} dismissed/其他={}".format(proposed, accepted, len(p_rows) - proposed - accepted))

        # ⑤ P-17 证据三件套 + 指向正确性校验（警示级——不计入漂移判定;历史行缺失归 R-35/#37 处置面;
        # 指纹对照腿 = #49/R-44 盲区闭合,P-20 判据落地,TASK-028）
        for row in p_rows:
            if row["status"] != "accepted":
                continue
            text = row["text"]
            # 路径判据升级：显式路径/扩展名形态，或可解析的别名提示（「路径 dev-guidelines」形态——
            # 旧判据只认 /与扩展名,P-18 行 d3c1b06 补写的别名形态被误报缺路径;与 ⑤ 腿解析器同口径）
            has_path = bool(re.search(r"(?:/|\.(?:md|ts|py|js|mjs))", row["disposition"])) or resolve_landing_hint(row["disposition"]) is not None
            has_mtime = "mtime" in text
            has_commit = "commit" in text or re.search(r"\b[0-9a-f]{7,40}\b", row["disposition"]) is not None
            if not (has_path and has_mtime and has_commit):
                missing = [name for name, ok in (("路径", has_path), ("mtime", has_mtime), ("commit", has_commit)) if not ok]
                warnings.append("[P-17 警示] {} 行 accepted 缺证据三件套（{}）——P-17 生效后翻转的行须补;历史行归 R-35/#37 处置面".format(row["id"], "+".join(missing)))
            fp = FINGERPRINT_RE.search(row["disposition"])
            if not fp:
                continue  # 无 sha256: 指纹的行不参与现算对照（三件套在场面归上项警示判据）
            recorded = fp.group(1).lower()
            hint = resolve_landing_hint(row["disposition"])
            if hint is None:
                warnings.append("[指向未验] {} 行含 sha256:{} 但去向列路径提示无法解析——跳过现算对照并注记（P-20 口径:不猜）".format(row["id"], recorded))
                continue
            actual = file_sha256_hex(hint)
            if actual is None:
                warnings.append("[指向错] {} 行路径提示 {} 载体文件不存在——落地面悬空".format(row["id"], hint))
            elif actual.startswith(recorded):
                print("[指向核验] {} 行 sha256:{} 与 {} 现算一致（指向正确,P-20 判据）".format(row["id"], recorded, hint))
            else:
                cross = [p for p, h in guideline_hashes().items() if h.startswith(recorded)]
                if cross:
                    warnings.append("[指向错] {} 行 sha256:{} ≠ {} 现算 {}——实为 {} 现值（跨文件错指,R-44 形态）".format(row["id"], recorded, hint, actual[:12], "、".join(cross)))
                else:
                    warnings.append("[指向错] {} 行 sha256:{} ≠ {} 现算 {}（非跨文件错指——疑落地面后续修订致三件套滞后,行主按 P-17/P-20 刷新三件套）".format(row["id"], recorded, hint, actual[:12]))

    for w in warnings:
        print(w)  # 各条自带前缀（[P-17 警示]/[指向错]/[指向未验]）
    if drifts:
        for d in drifts:
            print("[漂移] " + d)
    if structure_faults:
        verdict = "表损坏 {} 处——P 表结构断言触发，先修表再对账（④⑤ 语义腿已跳过，「零漂移」结论不可作数）".format(len(structure_faults))
    elif drifts:
        verdict = "发现 {} 项漂移".format(len(drifts))
    else:
        verdict = "本地腿零漂移" + ("；平台腿未执行" if issues is None else "；两腿一致")
    print("结论：" + verdict)

    if args.dry_run:
        print("（--dry-run：只报不判,恒 exit 0）")
        return 0
    if structure_faults:
        return 1  # 表损坏 = 本地腿硬证据失败，优先于「无 token 不完整」判定（演练无 token 可复现红）
    if issues is None and token is None:
        return 2
    return 1 if drifts else 0


if __name__ == "__main__":
    sys.exit(main())
