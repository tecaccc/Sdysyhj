# TASK-013 ｜ #D-08? 否——R-24 供应链安全修复批次(Issue #22 → 0.1.12)

> 来源:螺旋第 12 轮发现 R-24(P1,总调度定级)→ Issue #22(type:bug)→ 2026-12-02 19:0x 巡检分诊:分析验证属实(证据链 = report-2026-12-02.md R-24 节)→ 本批次
> 流水线:研发(overrides + 回归)→ 总调度验收 → 独立核验 → 发版 0.1.12(P-08 对端核对义务随发版窗执行)→ 回写关闭 #22

## 1. 缺陷定义(R-24)

npm advisory 4 条(1 high + 3 critical,GHSA 发布于 2026-12-01)命中随 vsix 装运的 pi 运行时树:
- cross-spawn 7.0.6(GHSA-ghv9 critical CWE-78;pi-coding-agent/pi-mcp 双路)
- minimatch 11.0.3(GHSA-cf2h high ReDoS + 2 medium)
上游 pi 1.7.0 仍锁同版,无升级即修复出口;修复版(cross-spawn 7.1.0+ / minimatch 11.0.7+)registry 可得。

## 2. 修复方案(裁决:①overrides 过渡,②上游跟踪为辅)

1. package.json 增 `"overrides"`:cross-spawn 与 minimatch 强升至修复版(具体版本研发定,patch/minor 级);
2. lock 重生成 + node_modules 实装(`npm install`,网络可用);
3. 验证硬约束:
   - `npm audit --package-lock-only` → **0**(或仅剩不可修复项并如实定性);
   - node_modules pi 树内 cross-spawn/minimatch 实测为修复版;
   - **四门禁全绿**(typecheck/build/193/43);
   - **pi-real-smoke 真跑通过**——这是 overrides 兼容性的核心实证(pi 1.5.2 运行时带被 override 的 spawn/匹配栈完成真实 RPC 握手);
   - .vscodeignore 装运面复核(修复版随 vsix 装运)。
4. 失败回路:pi-real-smoke 或门禁因 overrides 失败 → 立即回退(移除 overrides 恢复原 lock),如实报告转路径②(上游跟踪 + 风险文档化),禁止带伤合入。

## 3. 进度日志

- 2026-12-02 19:0x 总调度:#22 分诊属实(评论 issuecomment-7343422009)→ 立项;研发子代理派发;
