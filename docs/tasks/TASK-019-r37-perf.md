# TASK-019 ｜ R-37/#39 性能精化批次(P1 升级后,#D-09 二次修复 → 0.1.16)

> 来源:人类裁决(2026-12-09,经通道 B 转呈);定级 P2→P1(第 25 轮圈间审计复验:32KB 散文 194% 帧预算、CPU 128% 饱和)
> 流水线:研发(节流精化+性能门禁)→ 总调度验收 → 独立核验 → 发版 0.1.16 → 回写关闭 #39

## 1. 修复方向(裁决固化口径)

1. **大 buffer 分档**:buffer > ~8KB 时节流从 rAF(≈16.7ms)退 **50~100ms 定时器**(数值可调但须落定并注解);小 buffer 保留 rAF(平滑感);终稿 finalize 全量重排(终态一致兜底);
2. **运行时性能门禁(首个,P-01/P-02 载体)**:测试断言——同负载(大 buffer 流式)下单帧渲染成本须 < 预算(如 16.6ms)或节流粒度分档生效;须可判定(注入定时可控时钟);
3. **过时注释清理**:webview/main.ts:99 "正文 300ms 合批"(研发遗留登记项);
4. P-08 对端核对随发版窗。

## 3. 进度日志

- 2026-12-09 15:3x 总调度:人类裁决(通道 B 转呈)立项;研发子代理派发;
- 2026-12-09 16:0x 研发(TASK-019 执行,R-37/#39 P1,三交付物全落地):
  - **交付物 1 大 buffer 分档**:`webview/render/messages.ts` TextBlockView 节流按调度时 buffer 尺寸分档——
    ≤ `R37_RAF_LIMIT_BYTES`(8KB,量纲 buffer.length UTF-16 码元,注解随常量)保留 rAF;> 阈值退
    `R37_RENDER_THROTTLE_MS` = 80ms `window.setTimeout`(裁决区间 50~100ms 自定落定,注解随常量);升档
    (悬挂 rAF 跨阈值)取消悬挂句柄改排定时器;降档点 = finalize(buffer 重置,统一清两类句柄后全量重排,
    终态一致兑底不变);两常量导出可测;
  - **交付物 2 首个运行时性能门禁**:`test/unit/messages-render-budget.test.ts`(可控时钟注入:rAF 帧队列
    + setTimeout 定时器队列双 shim + 整数虚拟时钟 advance)断言 ①大 buffer 渲染调度间隔 ≥ 80ms
    (非每帧,量化对照 ~30 帧窗内渲染次数 ≤ 时窗/80+1)②小 buffer rAF 路径生效(帧回调即渲染,
    阈值端点 ≤ 含)③升档悬挂 rAF 句柄清理 + finalize 兑底(悬挂定时器到期不污染终稿);同负载对比数字
    留测试注释(源:report-2026-12-09b §1.2/c §1.2,散文 32KB 194% 帧预算、代码重 8KB 332%、
    CPU 放大 18.0×);变异自证×2:纯 rAF 回退(①③红)/全域定时器(②+既有 3 断言红)——判别力双向;
  - **交付物 3 过时注释清理**:`webview/main.ts:99`「正文 300ms 合批」按实际分档策略改写;
  - 既有 `messages.test.ts` 四断言零改动(小 buffer 域 rAF 契约不变,实测全绿);
  - 验证:typecheck exit 0 / build exit 0(48ms,media/main.js 580.6kb)/ verify:unit 20 文件 201
    (197+4)/ verify:integration 8 文件 46(重建 media/main.js 后)/裸跑 28 文件 247(243+4)/audit 0 全绿;
    不 commit(纪律);断点:无。
- 2026-12-09 19:2x **双通道确认**:Release run 48286548298 + [GitHub Release v0.1.16](https://github.com/tecaccc/Sdysyhj/releases/tag/v0.1.16)(附 vsix);**#39 关闭 completed+agent:done**(P1 闭环;风险注记如实:真机量级待复验/代码重 32KB 后续)。ledger R-37 行闭环 + ~~R-26 误引修正(#24→#25)~~ **【R-41/#43 勘误 2026-12-18:此处宣称失实——2ebf21e 实为把本来正确的 R-26 行(#24)误改成 #25;真修正 = R-24 行 #24→#22,由 1377f23 回退误改并执行。三方错位详见 Issue #43/报告 report-2026-12-12b §R-41】**。**TASK-019 闭环**
