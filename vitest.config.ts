import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

/**
 * Vitest 配置。
 *
 * 单元测试只覆盖不碰 DOM 的纯逻辑与可打桩的 chrome API，
 * 因此使用 node 环境；别名与 vite.config.ts 保持一致的 `@` → `src`。
 */
export default defineConfig({
  resolve: {
    alias: {
      "@": resolve(__dirname, "src"),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
