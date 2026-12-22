// 配置解析单测。

import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG, readConfig } from "../../src/util/config";

function fromObject(values: Record<string, unknown>): ReturnType<typeof readConfig> {
  return readConfig((key) => values[key]);
}

describe("readConfig", () => {
  it("默认值", () => {
    const config = fromObject({});
    expect(config).toEqual(DEFAULT_CONFIG);
  });

  it("合法值解析", () => {
    const config = fromObject({
      piRuntime: "bundled",
      piPath: " /opt/pi ",
      thinkingDefault: "high",
      outputTailLines: 50,
      sendMode: "followUp",
    });
    expect(config.piRuntime).toBe("bundled");
    expect(config.piPath).toBe("/opt/pi");
    expect(config.thinkingDefault).toBe("high");
    expect(config.outputTailLines).toBe(50);
    expect(config.sendMode).toBe("followUp");
  });

  it("thinkingDefault 透传不固化（枚举以 pi 侧为准）", () => {
    expect(fromObject({ thinkingDefault: "ultra" }).thinkingDefault).toBe("ultra");
    expect(fromObject({ thinkingDefault: "  xhigh  " }).thinkingDefault).toBe("xhigh");
    expect(fromObject({ thinkingDefault: "" }).thinkingDefault).toBe("");
    expect(fromObject({ thinkingDefault: 42 }).thinkingDefault).toBe("");
  });

  it("非法值回退默认", () => {
    const config = fromObject({
      piRuntime: "wat",
      outputTailLines: "big",
      sendMode: "shout",
    });
    expect(config.piRuntime).toBe("auto");
    expect(config.outputTailLines).toBe(DEFAULT_CONFIG.outputTailLines);
    expect(config.sendMode).toBe("steer");
  });

  it("outputTailLines 默认 200（FR-CHAT-04），并钳制范围", () => {
    expect(DEFAULT_CONFIG.outputTailLines).toBe(200);
    expect(fromObject({}).outputTailLines).toBe(200);
    expect(fromObject({ outputTailLines: 1 }).outputTailLines).toBe(10);
    expect(fromObject({ outputTailLines: 99999 }).outputTailLines).toBe(5000);
  });

  // ---------- Issue #106（批 G2）：字号两基号（null 继承态 + 合法域钳制） ----------
  // 期望值 = Issue #106 方案节字面量（默认 null 继承；合法域 fontSize 12~18 /
  // monospaceFontSize 10~16——P-18 判据解耦：不 import 实现常量，测试侧独立锚定）。
  it("Issue #106 字号默认 null（继承态：界面 = VS Code 默认、代码 = 界面字阶 md 档）", () => {
    expect(DEFAULT_CONFIG.fontSize).toBeNull();
    expect(DEFAULT_CONFIG.monospaceFontSize).toBeNull();
    expect(fromObject({}).fontSize).toBeNull();
    expect(fromObject({}).monospaceFontSize).toBeNull();
  });

  it("Issue #106 合法值透传 + 越界钳制 + 非数值回退 null", () => {
    expect(fromObject({ fontSize: 15 }).fontSize).toBe(15);
    expect(fromObject({ monospaceFontSize: 13 }).monospaceFontSize).toBe(13);
    // 越界钳制入合法域（宿主校验面——stepper 边界为 webview 面，双面守卫）
    expect(fromObject({ fontSize: 99 }).fontSize).toBe(18);
    expect(fromObject({ fontSize: 5 }).fontSize).toBe(12);
    expect(fromObject({ monospaceFontSize: 99 }).monospaceFontSize).toBe(16);
    expect(fromObject({ monospaceFontSize: 1 }).monospaceFontSize).toBe(10);
    // 小数就近取整后钳制；非数值/未配置 → null 继承态（非法值不抛异常）
    expect(fromObject({ fontSize: 15.4 }).fontSize).toBe(15);
    expect(fromObject({ fontSize: "big" }).fontSize).toBeNull();
    expect(fromObject({ monospaceFontSize: null }).monospaceFontSize).toBeNull();
  });
});
