/**
 * 语言清单。
 *
 * 这里同时维护两套代码：Forvo 官网支持的 43 种（决定跳转链接的子域名），
 * 以及插件自己翻译了界面的 6 种（必须是前者的子集）。两者互不影响，
 * 不要为了界面语言去动 Forvo 清单。
 */

/**
 * Forvo 站点支持的全部语言代码，同时用于拼语言子域名。
 */
export const FORVO_AVAILABLE_LANG_CODES = [
  "ar",
  "bg",
  "bs",
  "ca",
  "cs",
  "da",
  "de",
  "el",
  "en",
  "es",
  "eu",
  "fa",
  "fi",
  "fr",
  "hak",
  "he",
  "hi",
  "hr",
  "hu",
  "hy",
  "ind",
  "it",
  "ja",
  "ko",
  "ku",
  "lv",
  "nl",
  "no",
  "pa",
  "pl",
  "pt",
  "ro",
  "ru",
  "sk",
  "sr",
  "sv",
  "th",
  "tt",
  "tr",
  "uk",
  "vi",
  "yue",
  "zh",
] as const;

/** Forvo 支持的语言代码，用来拼站点子域名与查询参数。 */
export type ForvoLangCode = (typeof FORVO_AVAILABLE_LANG_CODES)[number];

/** 默认打开的 Forvo 页面语言。 */
export const DEFAULT_FORVO_LANG_CODE: ForvoLangCode = "zh";

/** 插件界面自身支持的语言代码，必须是 Forvo 支持语言的子集。 */
export const EXTENSION_SUPPORTED_LANG_CODES = [
  "en",
  "ja",
  "zh",
  "ko",
  "th",
  "vi",
] as const satisfies readonly ForvoLangCode[];

/** 插件界面支持的语言代码，是 `ForvoLangCode` 的子集。 */
export type ExtensionLangCode = (typeof EXTENSION_SUPPORTED_LANG_CODES)[number];

/**
 * 插件界面默认语言。
 *
 * 产品默认简体中文；用户改过之后会写入 `chrome.storage.local`，不再回到默认值。
 */
export const DEFAULT_EXTENSION_LANG_CODE: ExtensionLangCode = "zh";

/**
 * 判断任意值是否为 Forvo 支持的语言代码。
 *
 * @param value - 任意值，可能来自存储里的脏数据。
 * @returns 为 true 时把类型收窄为 `ForvoLangCode`。
 * @example
 * isForvoLangCode("zh"); // true
 * isForvoLangCode("xx"); // false
 */
export function isForvoLangCode(value: unknown): value is ForvoLangCode {
  return (
    typeof value === "string" &&
    FORVO_AVAILABLE_LANG_CODES.includes(value as ForvoLangCode)
  );
}

/**
 * 判断任意值是否为插件界面支持的语言代码。
 *
 * @param value - 任意值，界面语言设置落盘后可能被外部改脏。
 * @returns 为 true 时把类型收窄为 `ExtensionLangCode`。
 * @example
 * isExtensionLangCode("en"); // true
 * isExtensionLangCode("de"); // false：Forvo 支持，但插件没有德语界面
 */
export function isExtensionLangCode(
  value: unknown,
): value is ExtensionLangCode {
  return (
    typeof value === "string" &&
    EXTENSION_SUPPORTED_LANG_CODES.includes(value as ExtensionLangCode)
  );
}

/**
 * 下拉框里的一门语言。
 *
 * `code` 用于存储与拼 URL；`name` 始终用该语言自称（English、日本語……），
 * 不随界面语言翻译，方便用户在陌生界面里认出母语。
 */
export interface LanguageItem {
  code: ForvoLangCode;
  name: string;
}

/** 下拉框的一组语言，`label` 是随界面语言变化的分组标题。 */
export interface LanguageGroup {
  label: string;
  items: readonly LanguageItem[];
}

/** 常用语言，用于下拉框分组的第一组。 */
export const COMMON_LANGUAGES: readonly LanguageItem[] = [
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

/** 其余 Forvo 支持的语言。 */
export const OTHER_LANGUAGES: readonly LanguageItem[] = [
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

/** Forvo 全部支持语言。 */
export const ALL_LANGUAGES: readonly LanguageItem[] = [
  ...COMMON_LANGUAGES,
  ...OTHER_LANGUAGES,
];

const LANGUAGE_NAME_BY_CODE = new Map(
  ALL_LANGUAGES.map(({ code, name }) => [code, name]),
);

/**
 * 取语言代码对应的本地化名称，未收录时退回语言代码本身。
 *
 * @param langCode - Forvo 语言代码。
 * @returns 该语言的自称，例如 `ja` 返回 `日本語`。
 * @example
 * getLanguageName("ja"); // "日本語"
 */
export function getLanguageName(langCode: ForvoLangCode): string {
  return LANGUAGE_NAME_BY_CODE.get(langCode) ?? langCode;
}
