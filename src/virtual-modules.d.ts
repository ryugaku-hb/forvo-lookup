/**
 * Vite 虚拟模块的类型声明。
 *
 * 主题配色在构建期由 `src/core/constants/themes.ts` 的 `buildThemeCss()` 生成，
 * 以 `virtual:popup-themes.css` 的形式被弹窗入口引入，磁盘上没有对应文件。
 */
declare module "virtual:popup-themes.css";
