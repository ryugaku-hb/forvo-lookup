/**
 * 插件设置的数据形状。
 *
 * 两项设置互相独立：界面语言决定菜单与设置页文案，Forvo 页面语言只决定跳转链接的子域名。
 */
import type { ExtensionLangCode, ForvoLangCode } from "@/core/constants";

/** 插件用户偏好设置。 */
export interface ExtensionOptions {
  /** 插件界面语言，控制菜单与设置页文案。 */
  extensionLangCode: ExtensionLangCode;

  /** 右键菜单打开 Forvo 时使用的页面语言。 */
  forvoPageLangCode: ForvoLangCode;
}
