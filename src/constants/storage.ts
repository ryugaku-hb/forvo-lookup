/**
 * 插件在 Chrome Storage 中使用的键。
 *
 * 这里定义了存储插件设置的字段名，保证全局一致。
 */
export const STORAGE_KEYS = {
  /** 插件界面语言的存储键。 */
  EXTENSION_LANG_CODE: "extensionLang",

  /** 点击右键后跳转的 Forvo 页面语言的存储键。 */
  FORVO_PAGE_LANG_CODE: "forvoPageLang",
} as const;

/**
 * `STORAGE_KEYS` 中所有可能的键所对应的值类型。
 *
 * 由 `STORAGE_KEYS` 对象自动推导得出，确保类型安全。
 */
export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

/**
 * 检查给定的字符串是否为有效的存储键。
 *
 * @param key - 要验证的键
 * @returns 如果是有效的存储键则返回 true，否则返回 false。
 */
export function isStorageKey(key: string): key is StorageKey {
  // 必须比对对象的值（"extensionLang"），而不是属性名（"EXTENSION_LANG_CODE"），
  // 否则任何真实存储键都会被判为非法。
  return Object.values(STORAGE_KEYS).includes(key as StorageKey);
}
