/**
 * `chrome.storage.local` 的键名与守卫。
 *
 * 键名是持久化契约：一旦发布就不能改，否则老用户存的设置会读不到。
 * 需要换名字时只能加迁移逻辑，不能直接重命名这里的字符串。
 */

/** `chrome.storage.local` 中使用的键，保证全局一致。 */
export const STORAGE_KEYS = {
  /** 插件界面语言。 */
  EXTENSION_LANG_CODE: "extensionLang",

  /** 右键跳转的 Forvo 页面语言。 */
  FORVO_PAGE_LANG_CODE: "forvoPageLang",

  /** 选中文本后是否显示悬浮按钮。 */
  SHOW_SELECTION_BUTTON: "showSelectionButton",

  /** 双击单词时是否直接跳转 Forvo。 */
  JUMP_ON_DOUBLE_CLICK: "jumpOnDoubleClick",

  /** 弹窗（设置页）的配色主题。 */
  POPUP_THEME: "popupTheme",
} as const;

/** 所有已定义存储键的联合类型；`isStorageKey` 收窄之后拿到的是它。 */
export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

/**
 * 判断字符串是否为已定义的存储键。
 *
 * 注意要比较对象的值（`"extensionLang"`）而不是属性名（`"EXTENSION_LANG_CODE"`）。
 *
 * @param storageKey - 待校验的键，通常来自 `chrome.storage.onChanged`。
 * @returns 为 true 时把类型收窄为 `StorageKey`。
 */
export function isStorageKey(storageKey: string): storageKey is StorageKey {
  return Object.values(STORAGE_KEYS).includes(storageKey as StorageKey);
}
