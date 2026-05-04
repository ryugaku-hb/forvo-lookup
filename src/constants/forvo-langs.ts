/**
 * Forvo 网站语言代码类型。
 * 
 * 基于 `FORVO_AVAILABLE_LANG_CODES` 数组自动生成的联合类型，
 * 包含所有 Forvo 支持的语言代码作为字面量类型。
 * 
 * @example
 * const lang: ForvoLangCode = "zh"; // ✅ 正确
 * const invalidLang: ForvoLangCode = "xx"; // ❌ TS 错误
 */
export type ForvoLangCode = (typeof FORVO_AVAILABLE_LANG_CODES)[number];
// [number] 表示数组中任意数字索引对应的元素类型，也就是数组所有元素的联合类型

/* prettier-ignore */
/**
 * Forvo 网站支持的全部语言代码（用于子域名访问）。
 * 
 * 定义了 Forvo 网站支持的所有语言代码，这些代码用于构建特定语言的子域名访问地址。
 */
export const FORVO_AVAILABLE_LANG_CODES = [
  "ar", "bg", "bs", "ca", "cs", "da", "de", "el", "en", "es",
  "eu", "fa", "fi", "fr", "hak", "he", "hi", "hr", "hu", "hy",
  "ind", "it", "ja", "ko", "ku", "lv", "nl", "no", "pa", "pl", "pt",
  "ro", "ru", "sk", "sr", "sv", "th", "tt", "tr", "uk", "vi", "yue", "zh"
] as const;

/**
 * 默认打开 Forvo 网站时使用的语言。
 */
export const DEFAULT_FORVO_LANG_CODE: ForvoLangCode = "zh";

/**
 * 检查给定值是否为 Forvo 网站支持的语言代码。
 * 
 * 使用类型守卫 (Type Guard) 确保类型安全。
 * 
 * @param value - 要验证的值。
 * @returns 如果是有效的 Forvo 语言代码则返回 true，否则返回 false。
 * 
 * @example
 * console.log(isForvoLangCode("zh")); // true
 * console.log(isForvoLangCode("xx")); // false
 * console.log(isForvoLangCode(123)); // false
 *
 * @example
 * // 在条件分支中使用类型守卫
 * if (isForvoLangCode(userInput)) {
 *   // TypeScript 知道 userInput 在这里一定是 ForvoLangCode 类型
 *   const validLang: ForvoLangCode = userInput;
 * }
 */
export function isForvoLangCode(value: unknown): value is ForvoLangCode {
  return (
    typeof value === "string" &&
    FORVO_AVAILABLE_LANG_CODES.includes(value as ForvoLangCode)
  );
}