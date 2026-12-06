// vitest 配置：'vscode' 模块解析桩（宿主代码 import "vscode" 由 VS Code 运行时提供，
// 测试加载 chatPanel.ts 等模块时经 alias 落 test/helpers/vscode-stub.ts）。
// R-25 修复（Issue #23）：test.include 限定 test/——修复前裸 `npx vitest run` 按默认模式
// `**/*.{test,spec}…` 扫进 docs/verification/ 下的冻结核验证据脚本（evidence-t9/t10 共 8 件，
// react 已移除/相对路径自 docs/ 不可解析）全部加载失败，收集面 34 文件 8 红；门禁脚本
// （verify:unit/integration 显式路径）不受影响，通用调用形态（人类/IDE/泛用工具）即见红。
// 限定后收集面收敛 = test/ 下 26 个测试文件（18 unit + 8 integration），与门禁脚本口径一致。
import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      vscode: path.resolve(__dirname, "test/helpers/vscode-stub.ts"),
    },
  },
  test: {
    include: ["test/**/*.{test,spec}.?(c|m)[jt]s?(x)"],
  },
});
