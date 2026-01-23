import { ForvoLangCode, SupportedLangCode } from "@/constants/lang";

/**
 * 插件设置（Extension Options）接口
 *
 * 用于存储和管理插件的用户偏好设置，
 * 包括插件界面的语言以及点击右键后跳转的 Forvo 页面语言。
 */
export interface ExtensionOptions {
  /**
   * 插件界面语言（Extension UI Language）
   * - 类型为 SupportedLangCode，即插件支持的语言代码
   * - 作用：控制 Options 页面、右键菜单等插件 UI 显示的语言
   */
  extensionLang: SupportedLangCode;

  /**
   * Forvo 页面语言（Forvo Page Language）
   * - 类型为 ForvoLangCode，即 Forvo 网站支持的语言代码
   * - 作用：用户在右键菜单选择 “搜索/打开 Forvo 页面” 时，打开的 Forvo 页面使用该语言
   */
  forvoPageLang: ForvoLangCode;
}
