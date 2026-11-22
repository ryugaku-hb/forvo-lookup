import type { ExtensionLangCode, ForvoLangCode } from "@/core/constants";

/** 插件用户偏好设置。 */
export interface ExtensionOptions {
  /** 插件界面语言，控制菜单与设置页文案。 */
  extensionLangCode: ExtensionLangCode;

  /** 右键菜单打开 Forvo 时使用的页面语言。 */
  forvoPageLangCode: ForvoLangCode;
}
