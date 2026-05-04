import { ForvoLangCode } from "./forvo-langs";

/**
 * 单个语言项的数据结构。
 * 
 * 定义了语言代码和显示名称的配对关系，
 * 主要用于 UI 下拉菜单等组件的渲染数据。
 */
export interface LanguageItem {
  /**
   * 语言代码，遵循 Forvo 的标准格式，
   * 如：`"en"`、`"ja"`、`"fr"`。
   */
  code: ForvoLangCode;
  /**
   * 语言的本地化显示名称，如：`"English"`、`"日本語"`。
   */
  name: string;
}

/**
 * 语言分组的数据结构。
 * 
 * 用于组织和展示分组的语言选项。
 */
export interface LanguageGroup {
  /** 分组的标签或标题。 */
  label: string;
  /** 该分组下包含的语言项列表。 */
  items: LanguageItem[];
}

/**
 * 常用语言列表。
 * 
 * 包含使用频率较高的主要语言。
 */
export const COMMON_LANGUAGES: LanguageItem[] = [
  { code: "de", name: "Deutsch" },
  { code: "en", name: "English" },
  { code: "es", name: "Español" },
  { code: "fr", name: "Français" },
  { code: "it", name: "Italiano" },
  { code: "ja", name: "日本語" },
  { code: "nl", name: "Nederlands" },
  { code: "pl", name: "Polski" },
  { code: "pt", name: "Português" },
  { code: "ru", name: "Русский" },
  { code: "tr", name: "Türkçe" },
  { code: "zh", name: "汉语" },
] as const;

/**
 * 其他语言列表。
 * 
 * 包含除常用语言外的更多语言选项。
 */
export const OTHER_LANGUAGES: LanguageItem[] = [
  { code: "ar", name: "العربية" },
  { code: "bg", name: "Български" },
  { code: "bs", name: "Bosanski" },
  { code: "ca", name: "Català" },
  { code: "cs", name: "Čeština" },
  { code: "da", name: "Dansk" },
  { code: "el", name: "Ελληνικά" },
  { code: "eu", name: "Euskara" },
  { code: "fa", name: "پارسی" },
  { code: "fi", name: "Suomi" },
  { code: "hak", name: "客家语" },
  { code: "he", name: "עברית" },
  { code: "hi", name: "हिन्दी" },
  { code: "hr", name: "Hrvatski" },
  { code: "hu", name: "Magyar" },
  { code: "hy", name: "Հայերեն" },
  { code: "ind", name: "Bahasa Indonesia" },
  { code: "ko", name: "한국어" },
  { code: "ku", name: "Kurdî / كوردی" },
  { code: "lv", name: "Latviešu" },
  { code: "no", name: "Norsk bokmål" },
  { code: "pa", name: "ਪੰਜਾਬੀ" },
  { code: "ro", name: "Română" },
  { code: "sk", name: "Slovenčina" },
  { code: "sr", name: "Српски / Srpski" },
  { code: "sv", name: "Svenska" },
  { code: "th", name: "ไทย" },
  { code: "tt", name: "Татар теле" },
  { code: "uk", name: "Українська" },
  { code: "vi", name: "Tiếng Việt" },
  { code: "yue", name: "粵文" },
] as const;

/**
 * Forvo 支持的全部语言列表。
 * 
 * 通过合并常用语言和其他语言构成完整列表。
 */
export const ALL_LANGUAGES: readonly LanguageItem[] = [
  ...COMMON_LANGUAGES,
  ...OTHER_LANGUAGES,
];
