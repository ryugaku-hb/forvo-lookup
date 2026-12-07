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

/**
 * 构建时把 `package.json` 的版本号写进 `dist/manifest.json`。
 *
 * 这样版本唯一来源是 `package.json`，`src/public/manifest.json` 里的 `version` 只是占位值。
 * 放在 `closeBundle` 是为了等 publicDir 复制完成，此时 manifest 已就位。
 */
function injectManifestVersion(): Plugin {
  return {
    name: "inject-manifest-version",
    apply: "build",
    closeBundle() {
      const manifestPath = resolve(__dirname, "dist/manifest.json");
      const { version } = JSON.parse(
        readFileSync(resolve(__dirname, "package.json"), "utf-8"),
      ) as { version?: string };

      if (!version) throw new Error("package.json 缺少合法的 version 字段");

      const manifest = JSON.parse(
        readFileSync(manifestPath, "utf-8"),
      ) as Record<string, unknown>;
      manifest.version = version;

      writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    },
  };
}

export default defineConfig({
  root: "src",
  publicDir: "public",
  resolve: {
    alias: { "@": resolve(__dirname, "src") },
  },
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    sourcemap: false,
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
          return "assets/[name]-[hash].js";
        },
        assetFileNames: "assets/[name]-[hash][extname]",
      },
    },
  },
  plugins: [createHtmlPlugin({ minify: true }), injectManifestVersion()],
});
