import { EXTENSION_SUPPORTED_LANG_CODES, ForvoLangCode } from "@/constants";

/**
 * 单个语言项的数据结构
 * @property {ForvoLangCode} code 语言代码，例如：`en`、`ja`、`fr`
 * @property {string} name 语言显示名称，例如：`English`、`日本語`
 */
export interface LanguageItem {
  code: ForvoLangCode;
  name: string;
}

/**
 * 语言分组的数据结构
 * @property {string} label 分组标题
 * @property {LanguageItem[]} items 该分组下包含的语言项列表
 */
export interface LanguageGroup {
  label: string;
  items: LanguageItem[];
}

/** 常用语言 */
const COMMON_LANGUAGES: LanguageItem[] = [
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
];

/** 其他语言 */
const OTHER_LANGUAGES: LanguageItem[] = [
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
];

/** Forvo 全部语言 */
const ALL_LANGUAGES: LanguageItem[] = [...COMMON_LANGUAGES, ...OTHER_LANGUAGES];

/** Forvo 页面下拉菜单用：分组选项 */
export function getForvoPageLanguageGroups(): LanguageGroup[] {
  return [
    {
      label: "常用语言",
      items: COMMON_LANGUAGES,
    },
    {
      label: "其他语言",
      items: OTHER_LANGUAGES,
    },
  ];
}

/** Forvo 页面下拉菜单用：支持全部 Forvo 语言 */
export function getForvoPageLanguages(): LanguageItem[] {
  return [...ALL_LANGUAGES]; // ALL_LANGUAGES 是 Forvo 全部语言
}

/** 插件 UI 下拉菜单用：只包含插件支持语言（Forvo 子集） */
export function getExtensionLanguages(): LanguageItem[] {
  return EXTENSION_SUPPORTED_LANG_CODES.map((code) => {
    const item = ALL_LANGUAGES.find((i) => i.code === code);
    return item ?? { code, name: code }; // 如果没找到名称就用 code
  });
}

/**
 * 根据语言代码解析语言名称
 * @param code 语言代码
 * @returns 语言名称，如果找不到返回 null
 */
export function resolveLanguageName(code: ForvoLangCode): string | null {
  const found = ALL_LANGUAGES.find((item) => item.code === code);
  return found?.name ?? null;
}
