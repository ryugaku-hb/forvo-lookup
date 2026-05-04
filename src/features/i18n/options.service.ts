import { DEFAULT_EXTENSION_LANG_CODE, ExtensionLangCode } from "@/constants";

// 导入各语言的 JSON 文件
import en from "./locales/options/en.json";
import ja from "./locales/options/ja.json";
import ko from "./locales/options/ko.json";
import th from "./locales/options/th.json";
import vi from "./locales/options/vi.json";
import zh from "./locales/options/zh.json";

// 定义选项页 UI 文案的类型结构
interface OptionsStrings {
  optionsTitle?: string;
  extensionLanguageLabel?: string;
  forvoPageLanguageLabel?: string;
  saveButton?: string;
  saveSuccessMessage?: string;
}

/**
 * 选项页 UI 文案映射表。
 *
 * 结构说明：
 * - Key: 插件界面语言代码（ExtensionLangCode）
 * - Value: 该语言下的选项页文案对象（OptionsStrings）
 */
const OPTIONS_STRINGS_MAP: Partial<Record<ExtensionLangCode, OptionsStrings>> =
  {
    en,
    ja,
    ko,
    th,
    vi,
    zh,
  };

/**
 * 获取指定语言的选项页 UI 文案。
 * 
 * @param lang - 语言代码，默认为 `DEFAULT_EXTENSION_LANG_CODE`。
 * @returns 该语言下的选项页文案对象，如果未找到则返回空对象。
 *
 * @example
 * const strings = getOptionsStrings("en");
 * console.log(strings.title);
 */
export function getOptionsStrings(
  lang: ExtensionLangCode = DEFAULT_EXTENSION_LANG_CODE,
): OptionsStrings {
  return OPTIONS_STRINGS_MAP[lang] ?? {};
}
