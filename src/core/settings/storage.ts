/**
 * 插件设置的持久化。
 *
 * 存储层只认 `STORAGE_KEYS` 里的键，页面与后台都不该自己拼字符串；
 * 读取时对每个值做一次守卫，脏数据（旧版本遗留、手动改过）自动退回默认值，
 * 这样调用方拿到的永远是完整的 `ExtensionOptions`。
 */
import {
  DEFAULT_EXTENSION_LANG_CODE,
  DEFAULT_FORVO_LANG_CODE,
  DEFAULT_JUMP_ON_DOUBLE_CLICK,
  DEFAULT_POPUP_THEME,
  DEFAULT_SHOW_SELECTION_BUTTON,
  STORAGE_KEYS,
  isExtensionLangCode,
  isForvoLangCode,
  isPopupTheme,
  type PopupTheme,
} from "@/core/constants";

import type { ExtensionOptions } from "./types";

/** 需要读写的全部配置键，一次性传给 `storage.local.get`，避免多次往返。 */
const OPTIONS_STORAGE_KEYS = [
  STORAGE_KEYS.EXTENSION_LANG_CODE,
  STORAGE_KEYS.FORVO_PAGE_LANG_CODE,
  STORAGE_KEYS.SHOW_SELECTION_BUTTON,
  STORAGE_KEYS.JUMP_ON_DOUBLE_CLICK,
  STORAGE_KEYS.POPUP_THEME,
] as const;

/**
 * 读取插件设置，缺失或非法的项回退到默认值。
 *
 * 返回值总是完整的 `ExtensionOptions`，调用方不必处理 `undefined`。
 *
 * @example
 * const { forvoPageLangCode } = await settingsStorage.loadOptions();
 */
async function loadOptions(): Promise<ExtensionOptions> {
  const storedValues = await chrome.storage.local.get(OPTIONS_STORAGE_KEYS);
  const storedExtensionLang = storedValues[STORAGE_KEYS.EXTENSION_LANG_CODE];
  const storedForvoPageLang = storedValues[STORAGE_KEYS.FORVO_PAGE_LANG_CODE];
  const storedShowSelectionButton =
    storedValues[STORAGE_KEYS.SHOW_SELECTION_BUTTON];
  const storedJumpOnDoubleClick =
    storedValues[STORAGE_KEYS.JUMP_ON_DOUBLE_CLICK];
  const storedPopupTheme = storedValues[STORAGE_KEYS.POPUP_THEME];

  return {
    extensionLangCode: isExtensionLangCode(storedExtensionLang)
      ? storedExtensionLang
      : DEFAULT_EXTENSION_LANG_CODE,
    forvoPageLangCode: isForvoLangCode(storedForvoPageLang)
      ? storedForvoPageLang
      : DEFAULT_FORVO_LANG_CODE,
    // 布尔值只认真正的 boolean，历史脏数据一律退回默认
    showSelectionButton:
      typeof storedShowSelectionButton === "boolean"
        ? storedShowSelectionButton
        : DEFAULT_SHOW_SELECTION_BUTTON,
    jumpOnDoubleClick:
      typeof storedJumpOnDoubleClick === "boolean"
        ? storedJumpOnDoubleClick
        : DEFAULT_JUMP_ON_DOUBLE_CLICK,
    // 主题可能来自已删除的旧版本，认不出来就回到默认 teal
    popupTheme: isPopupTheme(storedPopupTheme)
      ? storedPopupTheme
      : DEFAULT_POPUP_THEME,
  };
}

/**
 * 覆盖写入插件设置。
 *
 * 只写这五个键，不会碰 `storage.local` 里的其它数据。
 *
 * @example
 * await settingsStorage.saveOptions({ ... });
 */
async function saveOptions(options: ExtensionOptions): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEYS.EXTENSION_LANG_CODE]: options.extensionLangCode,
    [STORAGE_KEYS.FORVO_PAGE_LANG_CODE]: options.forvoPageLangCode,
    [STORAGE_KEYS.SHOW_SELECTION_BUTTON]: options.showSelectionButton,
    [STORAGE_KEYS.JUMP_ON_DOUBLE_CLICK]: options.jumpOnDoubleClick,
    [STORAGE_KEYS.POPUP_THEME]: options.popupTheme,
  });
}

/**
 * 只写弹窗主题这一个键。
 *
 * 主题是纯外观偏好，点色板就该立刻生效——页面上那个 Forvo 悬浮按钮不在弹窗里，
 * 只能靠存储变化通知它。走 `saveOptions` 会把表单里还没按保存的语言与开关一起写掉，
 * 所以这里单独开一个只碰主题的入口。
 *
 * @example
 * await settingsStorage.savePopupTheme("rose");
 */
async function savePopupTheme(theme: PopupTheme): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.POPUP_THEME]: theme });
}

/** 设置读写工具。 */
export const settingsStorage = { loadOptions, saveOptions, savePopupTheme };
