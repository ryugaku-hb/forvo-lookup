import { ForvoLangCode } from "./forvo-langs";

/**
 * 插件支持的语言类型。
 * 
 * 基于 `EXTENSION_SUPPORTED_LANG_CODES` 数组自动生成的联合类型，
 * 包含所有插件 UI 支持的语言代码作为字面量类型。
 * 
 * @example
 * const uiLang: ExtensionLangCode = "en"; // ✅ 正确
 * const invalidUiLang: ExtensionLangCode = "de"; // ❌ TS 错误，德语不在插件支持范围内
 */
export type ExtensionLangCode = (typeof EXTENSION_SUPPORTED_LANG_CODES)[number];

/**
 * 插件支持的语言列表。
 * 
 * 定义了本插件 UI 界面支持的国际化语言，这些语言必须同时存在于 Forvo 支持的语言列表中。
 * 
 * @example
 * // 遍历所有支持的语言
 * for (const lang of EXTENSION_SUPPORTED_LANG_CODES) {
 *   console.log(`插件支持语言: ${lang}`);
 * }
 */
export const EXTENSION_SUPPORTED_LANG_CODES = [
  "en",
  "ja",
  "zh",
  "ko",
  "th",
  "vi",
] as const satisfies readonly ForvoLangCode[];

/**
 * 插件默认语言。
 * 
 * 用于菜单、Options 页面等 UI 文案。
 */
export const DEFAULT_EXTENSION_LANG_CODE: ExtensionLangCode = "en";

/**
 * 检查给定值是否为插件支持的语言代码。
 * 
 * 使用类型守卫 (Type Guard) 确保类型安全，在运行时验证语言代码的有效性。
 * 
 * @param value - 要验证的值，可以是任意类型。
 * @returns 如果是有效的插件支持语言代码则返回 true，否则返回 false。
 * 
 * @example
 * console.log(isExtensionLangCode("en")); // true
 * console.log(isExtensionLangCode("de")); // false，虽然 de 是 Forvo 支持的语言，但不在插件支持范围内
 * console.log(isExtensionLangCode(null)); // false
 *
 * @example
 * // 在条件分支中使用类型守卫
 * if (isExtensionLangCode(userLang)) {
 *   // TypeScript 知道 userLang 在这里一定是 SupportedLangCode 类型
 *   renderLocalizedUI(userLang);
 * }
 */
export function isExtensionLangCode(
  value: unknown,
): value is ExtensionLangCode {
  return (
    typeof value === "string" &&
    EXTENSION_SUPPORTED_LANG_CODES.includes(value as ExtensionLangCode)
  );
}
