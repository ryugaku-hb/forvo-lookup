import tailwindcss from "@tailwindcss/vite"; // Tailwind CSS 支持
import { readFileSync, writeFileSync } from "node:fs"; // 读取 package.json 版本并写回 manifest
import { resolve } from "path"; // Node.js 内置模块，用于处理路径
import { defineConfig, type Plugin } from "vite"; // Vite 提供的函数，用于获得类型提示和更好的 IDE 支持
import { createHtmlPlugin } from "vite-plugin-html"; // 插件，用于处理 HTML 文件

/**
 * 构建时把 `package.json` 的版本号写入 `dist/manifest.json`。
 *
 * `src/public/manifest.json` 里的 `version` 因此只是占位值，
 * 改版本只需 `npm version patch|minor|major`，不用再手动同步两处。
 *
 * @returns Vite 插件对象，仅在 `vite build` 阶段生效。
 * @example
 * // dist/manifest.json 的 version 将等于 package.json 的 version
 */
function injectManifestVersion(): Plugin {
  return {
    name: "inject-manifest-version",
    // 只在构建时生效，开发服务器不需要改写源码里的 manifest。
    apply: "build",
    // closeBundle 在所有文件（含 publicDir 复制）写完后执行，此时 manifest 已就位。
    closeBundle() {
      const manifestPath = resolve(__dirname, "dist/manifest.json");
      const packagePath = resolve(__dirname, "package.json");

      const { version } = JSON.parse(readFileSync(packagePath, "utf-8")) as {
        version?: string;
      };
      // 版本号缺失时直接失败，避免产出一个版本为 undefined 的扩展。
      if (!version) {
        throw new Error("package.json 缺少合法的 version 字段");
      }

      const manifest = JSON.parse(
        readFileSync(manifestPath, "utf-8"),
      ) as Record<string, unknown>;
      manifest.version = version;

      writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    },
  };
}

// 导出 Vite 的配置对象
export default defineConfig({
  /**
   * 项目根目录设置
   * 将源代码根目录设置为 src 文件夹
   */
  root: "src",

  /**
   * 公共资源目录
   * 指定公共资源文件（如 manifest.json、图标等）的存放目录
   * 相对于 root 指定的目录
   */
  publicDir: "public",

  /**
   * 构建配置
   * 定义输出目录、清理策略和源码映射等构建相关选项
   */
  build: {
    /**
     * 输出目录
     * 指定构建结果输出到上级目录的 dist 文件夹
     */
    outDir: "../dist",
    /**
     * 清空输出目录
     * 每次构建前自动清空输出目录，确保只包含最新的构建文件
     */
    emptyOutDir: true,
    /**
     * 源码映射
     * 生产环境下禁用 source map，减小构建体积
     * 开发环境建议启用以便调试
     */
    sourcemap: false,
    /**
     * 浏览器兼容性目标
     * 指定最终打包文件需要兼容的最低浏览器版本
     * es2020 表示支持 ECMAScript 2020 特性
     */
    target: "es2020",

    /**
     * Rollup 构建选项
     * 配置多入口文件和输出文件名规则
     * 这些配置直接传递给底层的 Rollup 打包工具
     */
    rollupOptions: {
      /**
       * 多入口配置
       * 定义多个构建入口点，适用于 Chrome 扩展的不同部分
       * - options: 扩展选项页面
       * - popup: 扩展弹窗界面
       * - background: 后台脚本（Service Worker）
       */
      input: {
        // 选项页面入口，从 HTML 文件开始构建
        options: resolve(__dirname, "src/options/options.html"),
        // 弹窗页面入口
        popup: resolve(__dirname, "src/popup/popup.html"),
        // Service Worker 入口，使用 TypeScript
        background: resolve(__dirname, "src/background/index.ts"),
      },

      /**
       * 输出配置
       * 自定义输出文件的命名规则，便于管理和识别不同模块
       * 支持 [name]、[hash]、[extname] 等占位符
       */
      output: {
        /**
         * 入口文件命名规则
         * 根据入口名称自定义 JavaScript 入口文件的输出路径
         * @param {Object} chunk - 当前构建块的信息对象
         * @returns {string} 返回文件路径字符串
         */
        entryFileNames(chunk) {
          // 选项页面 JS 输出路径，保持层级结构
          if (chunk.name === "options") return "options/options.js";
          // 弹窗页面 JS 输出路径
          if (chunk.name === "popup") return "popup/popup.js";
          // Service Worker JS 输出路径
          if (chunk.name === "background") return "background/index.js";
          // 其他资源使用哈希命名，防止缓存问题
          return "assets/[name]-[hash].js";
        },
        /**
         * 静态资源命名规则
         * 定义 CSS、图片等静态资源的输出路径
         * 使用哈希值防止浏览器缓存旧版本
         */
        assetFileNames: "assets/[name]-[hash][extname]",
      },
    },
  },

  /**
   * 路径解析配置
   * 配置模块路径别名，简化长路径引用，提高开发效率
   */
  resolve: {
    /**
     * 路径别名映射
     * 将常用路径映射为简短的别名，避免相对路径的复杂嵌套
     * 在代码中可以通过 @/components/ComponentName 的形式引用 src/components/ComponentName
     */
    alias: {
      "@": resolve(__dirname, "src"),
    },
  },

  /**
   * 插件配置数组
   * 定义项目所需的构建插件
   */
  plugins: [
    /**
     * HTML 插件配置
     * 处理 HTML 文件，包括压缩等功能
     */
    createHtmlPlugin({
      minify: true,
    }),
    /**
     * Tailwind CSS 插件
     * 集成 Tailwind CSS 框架，提供实用优先的 CSS 类名
     */
    tailwindcss(),
    /**
     * 版本注入插件
     * 把 package.json 的 version 写进 dist/manifest.json
     */
    injectManifestVersion(),
  ],
});
