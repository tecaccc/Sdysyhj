/**
 * 批 O2（TASK-086-batchO2-menu，Issue #182）测试基建：webview 弹层动效路径 matchMedia mock。
 * 外部契约锚点（第一部分 §4.3「mock 与外部契约对齐」义务——来源标注）：
 *   · WHATWG CSSOM View Module §4.2「Window.matchMedia()」——返回 MediaQueryList，`matches`
 *     反映查询串当前匹配态；监听面（addEventListener("change")）本仓动效门控零消费
 *     （webview/render/motion.ts osMotionPreferred() 只读 matches 单值正向查询），桩零派发
 *     change 与真实契约消费面一致。
 *   · 消费面：osMotionPreferred() 查询 "(prefers-reduced-motion: no-preference)"——
 *     no-preference 命中 = OS 动效开；查询不可得 = 判关安全降级（jsdom 默认路径）。
 * 用法：stubMatchMediaMotion(true) = 动效开路径（motionEnter/motionExit 编排面可达）；
 *   false = OS 关动效（门控关直调路径）。用后调用方 afterEach 内 vi.unstubAllGlobals() 复位。
 */
import { vi } from "vitest";

/** matchMedia 桩：noPreference 命中 = OS 动效开（matches 单值——change 事件零派发面）。 */
export function stubMatchMediaMotion(noPreference: boolean): void {
  vi.stubGlobal(
    "matchMedia",
    (query: string): MediaQueryList =>
      ({
        matches: query.includes("no-preference") ? noPreference : !noPreference,
        media: query,
        onchange: null,
        addEventListener: (): void => {},
        removeEventListener: (): void => {},
        addListener: (): void => {},
        removeListener: (): void => {},
        dispatchEvent: (): boolean => false,
      }) as unknown as MediaQueryList,
  );
}
