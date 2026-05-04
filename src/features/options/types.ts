import { ExtensionLangCode, ForvoLangCode } from "@/constants";

/**
 * 插件设置接口。
 *
 * 存储和管理插件的用户偏好设置。
 */
export interface ExtensionOptions {
  /**
   * 插件界面语言代码。
   *
   * 控制 Options 页面、右键菜单等插件 UI 显示的语言。
   */
  extensionLangCode: ExtensionLangCode;

  /**
   * Forvo 页面语言代码。
   *
   * 用户通过右键菜单打开的 Forvo 页面使用的语言。
   */
  forvoPageLangCode: ForvoLangCode;
}
