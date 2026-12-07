import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

/**
 * Vitest 配置。
 *
 * 默认使用 node 环境：多数用例是纯函数与可打桩的 chrome API；
 * 需要 DOM 的用例（弹窗、悬浮按钮）在文件顶部写 `// @vitest-environment happy-dom`
 * 单独切换，避免为所有测试都装上 DOM 开销。
 *
 * 别名必须与 vite.config.ts、tsconfig.json 的 `@/` → `src/` 保持一致。
 */
export default defineConfig({
  resolve: {
    // 让测试里能直接 `import { buildForvoUrl } from "@/core/forvo-url"`
    alias: {
      "@": resolve(__dirname, "src"),
    },
  },
  test: {
    // 不预设 DOM，需要时由单个文件用 docblock 切换成 happy-dom
    environment: "node",
    // 只收集 tests/ 下的 *.test.ts，源码目录里不放测试文件
    include: ["tests/**/*.test.ts"],
  },
});
