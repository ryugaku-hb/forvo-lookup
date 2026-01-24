import { ForvoLangCode, SupportedLangCode } from "@/constants";

/**
 * 插件设置（Extension Options）
 *
 * 存储和管理插件的用户偏好设置
 *
 * @property extensionLang (SupportedLangCode) 插件界面语言
 * @property forvoPageLang (ForvoLangCode) 点击右键后跳转的 Forvo 页面语言
 */
export interface ExtensionOptions {
  /**
   * 插件界面语言 (Extension UI Language)
   * 
   * 类型为 `SupportedLangCode`，即插件支持的语言代码 \
   * 控制 Options 页面、右键菜单等插件 UI 显示的语言
   */
  extensionLang: SupportedLangCode;

  /**
   * Forvo 页面语言 (Forvo Page Language)
   * 
   * 类型为 `ForvoLangCode`，即 Forvo 网站支持的语言代码 \
   * 用户通过右键菜单打开的 Forvo 页面使用该语言
   */
  forvoPageLang: ForvoLangCode;
}
