/**
 * 国际化 (i18n) 模块统一入口。
 *
 * 该文件负责收敛国际化相关的所有服务接口。
 * 外部模块（如 background, popup, options）应仅通过此文件引入功能，
 * 而不是直接引用内部的具体服务文件。
 *
 * @module features/i18n
 */

// --- 视图文案服务 ---

// 这些服务直接依赖 locales 目录下的 JSON 资源文件。
// 核心职责：根据当前语言环境，获取具体的界面显示文字。

/**
 * 导出右键菜单文案服务。
 */
export * from "./context-menu.service";

/**
 * 导出设置页文案服务。
 *
 * 负责获取 Options 页面的标签、按钮文字及说明。
 */
export * from "./options.service";

/**
 * 导出弹窗文案服务。
 */
export * from "./popup.service";

// --- 语言配置服务 ---

// 这些服务不直接依赖 JSON 文案，而是处理语言本身的元数据。
// 核心职责：提供语言列表、语言代码映射、语言支持性检测等逻辑。

/**
 * 导出扩展界面语言服务。
 */
export * from "./extension.service";

/**
 * 导出 Forvo 语言服务。
 *
 * 负责管理 Forvo 网站支持的语言代码映射与检测。
 */
export * from "./forvo.service";
