/* prettier-ignore */
/* ──────────────────────────────────────────────
 * Forvo 平台能力（网站支持语言）
 * ────────────────────────────────────────────── */

/** Forvo 网站支持的全部语言代码（用于子域名访问） */
export const FORVO_AVAILABLE_LANG_CODES = [
  "ar", "bg", "bs", "ca", "cs", "da", "de", "el", "en", "es",
  "eu", "fa", "fi", "fr", "hak", "he", "hi", "hr", "hu", "hy",
  "ind", "it", "ja", "ko", "ku", "lv", "nl", "no", "pa", "pl", "pt",
  "ro", "ru", "sk", "sr", "sv", "th", "tt", "tr", "uk", "vi", "yue", "zh"
] as const;

/** Forvo 网站语言代码类型（字面量联合类型） */
export type ForvoLangCode = (typeof FORVO_AVAILABLE_LANG_CODES)[number];

/** 默认打开 Forvo 网站时使用的语言（子域名） */
export const DEFAULT_FORVO_LANG: ForvoLangCode = "zh";

/* ──────────────────────────────────────────────
 * 插件能力（UI 支持语言）
 * ────────────────────────────────────────────── */

/** 插件支持的语言列表（从 Forvo 支持语言中挑选的子集，用于 UI 显示和菜单文案） */
export const EXTENSION_SUPPORTED_LANG_CODES = [
  "en",
  "ja",
  "zh",
  "ko",
  "th",
  "vi",
] as const satisfies readonly ForvoLangCode[];

/** 插件支持的语言类型 */
export type SupportedLangCode = (typeof EXTENSION_SUPPORTED_LANG_CODES)[number];

/** 插件默认语言（用于菜单、Options 页面等 UI 文案） */
export const DEFAULT_EXTENSION_LANG: SupportedLangCode = "en";
