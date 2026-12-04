# TASK-015 ｜ R-26 修复批次:dompurify 3.4.18→3.5.1(→ 0.1.13)

> 来源:Issue #24(R-26,P1,总调度定级)——HIGH advisory GHSA-hrxw(<3.5.0;发布于 v0.1.12 后 5.9h);升级即修复出口开放
> 流水线:研发 → 总调度验收 → 独立核验 → 发版 0.1.13 → 回写关闭 #24

## 1. 交付物

1. package.json dompurify 3.4.18→**3.5.1**(npm install 实装;lock 同步);
2. ui-versions.test.ts 双串窄例外(PINNED 表 + ③ 断言 "3.4.18"→"3.5.1",零其他改动;先例 TASK-014);
3. **audit 复归 0**(--package-lock-only);
4. 四门禁 + pi-real-smoke(env -u PI_PACKAGE_DIR 净化口径)全绿;
5. XSS 探针用例(UI-XSS)在 3.5.1 下全绿(消毒行为回归面);
6. CHANGELOG 0.1.13 条目(发版时统一;含 R-26 闭环说明与 advisory 追溯)。

## 2. 纪律

写权限:package.json(版本)、package-lock.json、node_modules、test/unit/ui-versions.test.ts(双串)、docs/tasks/TASK-015;禁改其他;不 commit;禁平台操作;预算 90 分钟。

## 3. 进度日志

- 2026-12-04 14:0x 总调度:#24 分诊(P1 属实,升级即修复)→ 立项;研发子代理派发;
