/**
 * 功能模块统一入口。
 *
 * 该文件作为 `features` 目录的根入口，负责聚合所有核心业务功能。
 * 通过此文件，外部（如 background, popup 等）可以集中访问所有共享的业务逻辑，
 * 而无需关心内部具体的模块划分。
 *
 * @module features
 */

export * from "./i18n";
export * from "./options";

// --- 国际化功能 ---

/**
 * 导出所有国际化相关服务。
 */
export * from "./i18n";

// --- 设置管理功能 ---

/**
 * 导出所有设置相关服务。
 */
export * from "./options";
