import { DEFAULT_EXTENSION_LANG_CODE, ExtensionLangCode } from "@/constants";

// 导入各语言的 JSON 文件
import en from "./locales/popup/en.json";
import ja from "./locales/popup/ja.json";
import ko from "./locales/popup/ko.json";
import th from "./locales/popup/th.json";
import vi from "./locales/popup/vi.json";
import zh from "./locales/popup/zh.json";

// 定义弹窗 UI 文案的类型结构（示例，需根据实际 JSON 内容调整）
interface PopupStrings {
  popupTitle?: string;
  settingsButton?: string;
  hintText?: string;
}

/**
 * 弹窗 UI 文案映射表。
 *
 * 结构说明：
 * - Key: 插件界面语言代码（`ExtensionLangCode`）
 * - Value: 该语言下的弹窗文案对象（`PopupStrings`）
 */
const POPUP_STRINGS_MAP: Partial<Record<ExtensionLangCode, PopupStrings>> = {
  en,
  ja,
  ko,
  th,
  vi,
  zh,
};

/**
 * 获取指定语言的弹窗 UI 文案。
 * 
 * @param lang - 语言代码，默认为 `DEFAULT_EXTENSION_LANG_CODE`。
 * @returns 该语言下的弹窗文案对象，如果未找到则返回空对象。
 * 
 * @example
 * const strings = getPopupStrings("ja");
 * console.log(strings.title);
 */
export function getPopupStrings(
  lang: ExtensionLangCode = DEFAULT_EXTENSION_LANG_CODE,
): PopupStrings {
  return POPUP_STRINGS_MAP[lang] ?? {};
}
