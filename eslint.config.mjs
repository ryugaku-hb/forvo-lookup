import { defineConfig } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig([
  // 构建产物与依赖不参与 lint
  { ignores: ["dist/**", "node_modules/**"] },

  tseslint.configs.recommended,

  {
    files: ["**/*.{js,mjs,cjs,ts,mts,cts}"],
    languageOptions: {
      // 页面源码需要浏览器与扩展全局（chrome、window、document）
      globals: { ...globals.browser, ...globals.webextensions },
    },
  },

  {
    files: ["vite.config.ts", "vitest.config.ts"],
    languageOptions: { globals: globals.node },
  },
]);
