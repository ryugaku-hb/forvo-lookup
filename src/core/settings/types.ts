/**
 * 插件设置的数据形状。
 *
 * 可以分成两组：语言（界面语言、Forvo 页面语言）与选中文本行为（悬浮按钮、双击直跳）。
 * 两组互不影响，界面语言变了不会改变跳转的站点语言。
 */
import type {
  ExtensionLangCode,
  ForvoLangCode,
  PopupTheme,
} from "@/core/constants";

/** 插件用户偏好设置。 */
export interface ExtensionOptions {
  /** 插件界面语言，控制菜单与设置页文案。 */
  extensionLangCode: ExtensionLangCode;

  /** 打开 Forvo 时使用的页面语言（决定子域名）。 */
  forvoPageLangCode: ForvoLangCode;

  /** 选中文本后是否在选区旁显示悬浮按钮。 */
  showSelectionButton: boolean;

  /** 双击单词时是否直接跳转 Forvo。 */
  jumpOnDoubleClick: boolean;

  /** 弹窗（设置页）的配色主题，只影响弹窗本身。 */
  popupTheme: PopupTheme;
}
