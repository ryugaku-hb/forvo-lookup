/**
 * ESLint 扁平配置（flat config）。
 *
 * 只做「推荐规则 + TypeScript」这一档，不引入风格类规则——缩进、引号、换行统一交给
 * Prettier，两边各管一件事，避免规则互相打架。
 *
 * 为什么不用 `eslint-plugin-prettier`：那会把格式问题混进 lint 结果，既慢又难区分
 * 「代码有 bug」和「空格不对」，CI 里分成 `lint` 与 `format:check` 两步更清晰。
 */
import { defineConfig } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig([
  // 构建产物、依赖、发版压缩包一律不参与 lint
  { ignores: ["dist/**", "release/**", "node_modules/**"] },

  // typescript-eslint 的推荐集：只开类型无关的通用规则，不额外引入类型感知检查（跑得更快）
  tseslint.configs.recommended,

  {
    // 源码与测试统一按浏览器 + 扩展的环境声明全局变量，
    // 例如内容脚本里的 `chrome`、`window`、`document` 不会报未定义
    files: ["**/*.{js,mjs,cjs,ts,mts,cts}"],
    languageOptions: {
      globals: { ...globals.browser, ...globals.webextensions },
    },
  },

  {
    // 配置文件、scripts/ 下的 .mjs 与 Playwright 用例跑在 Node 里，
    // 用 `process`、`__dirname` 等；用例里仍然会用到浏览器全局，所以两边都给
    files: [
      "vite.config.ts",
      "vitest.config.ts",
      "playwright.config.ts",
      "eslint.config.mjs",
      "scripts/**/*.mjs",
      "e2e/**/*.ts",
    ],
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.browser,
        ...globals.webextensions,
      },
    },
  },
]);
