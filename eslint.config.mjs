import { defineConfig } from "eslint/config"; // 引入 ESLint 配置定义函数
import globals from "globals"; // 引入常用的全局变量集合
import tseslint from "typescript-eslint"; // 引入 TypeScript ESLint 插件及配置

export default defineConfig([
  /* ======================== 忽略目录 ======================== */

  // 构建产物和依赖目录不参与 lint，否则会把打包后的压缩代码当成源码报错。
  {
    ignores: ["dist/**", "node_modules/**"],
  },

  /* ======================== 基础配置 ======================== */

  tseslint.configs.recommended, // 使用 TypeScript ESLint 推荐配置

  /* ======================== 通用项目配置 ======================== */

  {
    files: ["**/*.{js,mjs,cjs,ts,mts,cts}"], // 匹配项目中所有的 JavaScript 和 TypeScript 文件
    languageOptions: {
      // 定义全局变量环境
      // 合并了 browser (浏览器 API 如 window, document) 和 webextensions (扩展 API 如 chrome)
      // 这样 ESLint 就不会报错说 chrome 或 window 未定义
      globals: { ...globals.browser, ...globals.webextensions },
    },
  },

  /* ======================== 特定文件配置 ======================== */

  // 针对 Vite 配置文件
  {
    files: ["vite.config.ts"], // 仅匹配根目录下的 vite.config.ts
    languageOptions: {
      // Vite 配置运行在 Node.js 环境中，
      // 因此需要 Node.js 的全局变量 (如 __dirname, process)
      globals: globals.node,
    },
  },
]);
