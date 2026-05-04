/**
 * Options 功能模块统一入口。
 *
 * 该文件负责收敛本模块的对外公共接口。
 * 外部模块（如 background, popup, options 页面）应仅通过此文件引入功能，
 * 而不是直接引用内部的具体文件（如 ./types 或 ./storage）。
 *
 * @module features/options
 */

// 导出设置数据的类型定义
export type { ExtensionOptions } from "./types";

// 导出设置存储工具
export { optionsStorage } from "./storage";
