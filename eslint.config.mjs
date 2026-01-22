import { defineConfig } from "eslint/config"; // ESLint 配置定义函数
import globals from "globals"; // 全局变量定义
import tseslint from "typescript-eslint"; // TypeScript ESLint 插件


export default defineConfig([
  // 使用 TypeScript ESLint 推荐配置
  tseslint.configs.recommended,
  {
    // 匹配所有 JS/TS 文件
    files: ["**/*.{js,mjs,cjs,ts,mts,cts}"],
    languageOptions: {
      // 定义全局变量：浏览器环境 + 浏览器扩展 API
      globals: { ...globals.browser, ...globals.webextensions },
    },

  },
  {
    // 针对 Vite 配置文件
    files: ["vite.config.ts"],
    languageOptions: {
      globals: globals.node, // 定义 Node.js 全局变量
    },
  },
]);
