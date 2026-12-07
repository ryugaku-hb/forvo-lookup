/**
 * 单独构建内容脚本。
 *
 * 为什么不能交给主 `vite build`：MV3 的 `content_scripts` 只接受经典脚本，
 * 不支持 ES Module；而主构建会把 `background` / `popup` 共享的代码抽成 chunk，
 * 内容脚本一旦 `import` 这些 chunk 就会直接报错。这里用一次独立的构建，
 * 把所有依赖内联成一个 IIFE 文件，产物固定为 `dist/content/index.js`。
 */
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { build } from "vite";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

await build({
  // 不读 vite.config.ts：那份配置是多入口构建，这里只要一个自包含文件
  configFile: false,
  root: resolve(root, "src"),
  publicDir: false,
  logLevel: "warn",
  resolve: {
    alias: { "@": resolve(root, "src") },
  },
  build: {
    outDir: resolve(root, "dist"),
    // 主构建刚清过目录，这里只能往里加文件
    emptyOutDir: false,
    sourcemap: false,
    target: "es2020",
    rollupOptions: {
      input: resolve(root, "src/content/index.ts"),
      output: {
        // 经典脚本：浏览器直接当普通 script 执行
        format: "iife",
        inlineDynamicImports: true,
        entryFileNames: "content/index.js",
      },
    },
  },
});

console.log("内容脚本构建完成：dist/content/index.js");
