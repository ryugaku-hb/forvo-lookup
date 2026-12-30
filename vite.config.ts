/**
 * 扩展构建配置。
 *
 * 输入是 `src/` 下的两个入口（弹窗页 + Service Worker），产物固定落到 `dist/`；
 * `src/public/` 里的 manifest、图标、`_locales` 原样复制，因此源码里改设置页
 * 不会影响扩展清单。
 *
 * 内容脚本不在这里：MV3 的 `content_scripts` 不支持 ES Module，混进多入口构建
 * 会被拆成共享 chunk 而加载失败，所以它由 `scripts/build-content.mjs` 单独打成 IIFE。
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import { createHtmlPlugin } from "vite-plugin-html";

import { buildThemeCss } from "./src/core/constants/themes";

/** 弹窗通过 `import "virtual:popup-themes.css"` 引入这段生成的样式。 */
const POPUP_THEMES_VIRTUAL_ID = "virtual:popup-themes.css";

/**
 * 把主题数据生成成弹窗的 CSS。
 *
 * 配色只有 `src/core/constants/themes.ts` 一份数据，这里在构建时把它渲染成
 * `:root` 与各 `[data-theme]` 变量块，交给 Vite 当普通 CSS 处理并挂进弹窗。
 */
function popupThemesPlugin(): Plugin {
  const resolvedId = `\0${POPUP_THEMES_VIRTUAL_ID}`;

  return {
    name: "popup-themes-css",
    resolveId(id) {
      if (id === POPUP_THEMES_VIRTUAL_ID) return resolvedId;
      return undefined;
    },
    load(id) {
      if (id === resolvedId) return buildThemeCss();
      return undefined;
    },
  };
}

/**
 * 构建时把 `package.json` 的版本号写进 `dist/manifest.json`。
 *
 * 这样版本唯一来源是 `package.json`，`src/public/manifest.json` 里的 `version` 只是占位值。
 * 放在 `closeBundle` 是为了等 publicDir 复制完成，此时 manifest 已就位。
 */
function injectManifestVersion(): Plugin {
  return {
    name: "inject-manifest-version",
    // 只在 build 时生效，`npm run dev` 不需要改写任何文件
    apply: "build",
    closeBundle() {
      const manifestPath = resolve(__dirname, "dist/manifest.json");
      const { version } = JSON.parse(
        readFileSync(resolve(__dirname, "package.json"), "utf-8"),
      ) as { version?: string };

      // 没有版本号就说明发版流程被绕过了，直接让构建失败，而不是发出一个 0.0.0 的包
      if (!version) throw new Error("package.json 缺少合法的 version 字段");

      const manifest = JSON.parse(
        readFileSync(manifestPath, "utf-8"),
      ) as Record<string, unknown>;
      manifest.version = version;

      // 保留 2 空格缩进与末尾换行，人工 diff 时更易读
      writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    },
  };
}

export default defineConfig({
  // 以 src/ 为项目根：popup.html 在 src/popup/ 下，构建时省掉一长串相对路径
  root: "src",
  // src/public/ 整体复制到 dist/（manifest、_locales、icons 都不经过打包）
  publicDir: "public",
  resolve: {
    // 与 tsconfig.json 的 paths、vitest.config.ts 的 alias 保持一致
    alias: { "@": resolve(__dirname, "src") },
  },
  build: {
    // 产物固定落在仓库根的 dist/，Chrome「加载已解压的扩展程序」直接指向它
    outDir: "../dist",
    // 每次构建先清空，避免旧版本的 chunk 残留在包里
    emptyOutDir: true,
    // 扩展包不需要 sourcemap：体积更小，也不会把源码结构带进商店包
    sourcemap: false,
    // 与 tsconfig.json 的 target 对齐
    target: "es2020",
    rollupOptions: {
      // 两个入口：弹窗页（含内嵌设置视图）、Service Worker
      input: {
        popup: resolve(__dirname, "src/popup/popup.html"),
        background: resolve(__dirname, "src/background/index.ts"),
      },
      output: {
        // 页面入口固定路径，manifest.json 里引用的就是这几个文件名
        entryFileNames(chunk) {
          if (chunk.name === "popup") return "popup/popup.js";
          if (chunk.name === "background") return "background/index.js";
          // 其余按内容哈希命名，便于缓存失效（扩展场景下基本用不到，但保持一致）
          return "assets/[name]-[hash].js";
        },
        // CSS 与其它静态资源同样带哈希，避免与浏览器缓存里的旧样式打架
        assetFileNames: "assets/[name]-[hash][extname]",
      },
    },
  },
  plugins: [
    // 主题变量从单一数据源生成，先于其它插件解析虚拟模块
    popupThemesPlugin(),
    // 把 popup.html 里的引用重写为哈希后的产物路径，并压缩 HTML
    createHtmlPlugin({ minify: true }),
    // 版本注入必须最后执行：要等 publicDir 复制完成才有 dist/manifest.json 可改
    injectManifestVersion(),
  ],
});
