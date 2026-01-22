import { defineConfig } from "vite"; // Vite 提供的函数，用于获得类型提示和更好的 IDE 支持
import { resolve } from "path"; // Node.js 内置模块，用于处理路径
import { createHtmlPlugin } from "vite-plugin-html"; // 插件，用于处理 HTML 文件
import tailwindcss from "@tailwindcss/vite";

// 导出 Vite 的配置对象
export default defineConfig({
  root: "src", // 设置项目的源代码根目录为 src，默认值是项目根目录，即 process.cwd()
  // 构建选项
  build: {
    outDir: "../dist", // 指定输出路径（相对于 root）
    emptyOutDir: true, // 构建前清空输出目录
    sourcemap: false, // 构建后生成 source map 文件，便于调试
    target: "es2020", // 最终软件包的浏览器兼容性目标，支持 ES2020 特性

    // 自定义底层的 Rollup 打包配置
    rollupOptions: {
      input: {
        options: resolve(__dirname, "src/options/options.html"), // 选项页面入口
        popup: resolve(__dirname, "src/popup/popup.html"),
        background: resolve(__dirname, "src/background/index.ts"), // Service Worker 入口
      },
      output: {
        entryFileNames(chunk) {
          if (chunk.name === "options") return "options/options.js"; // 选项页面 JS 输出路径
          if (chunk.name === "popup") return "popup/popup.js";
          if (chunk.name === "background") return "background/index.js"; // Service Worker JS 输出路径
          return "assets/[name]-[hash].js"; // 其他资源使用哈希命名
        },
        assetFileNames: "assets/[name]-[hash][extname]",
      },
    },
  },
  resolve: {
    // 路径别名配置
    alias: {
      "@": resolve(__dirname, "src"), // @ 代表 src 目录，便于导入
    },
  },
  // 插件配置
  plugins: [
    createHtmlPlugin({
      minify: true, // 压缩 HTML 文件
    }),
    tailwindcss(),
  ],
});
