/**
 * 把「某个存储键变了」合并成一份新的设置。
 *
 * 内容脚本原先的做法是：收到变化通知 → 重新读一次全部设置 → 套用。
 * 这条路有两个坑：一是多读一次存储，二是启动时那次读取如果晚于变化通知返回，
 * 就会用旧快照把刚套上的新值盖回去（用户看到的就是「换了配色，悬浮按钮还是上一套」）。
 *
 * 改成直接从事件里取新值，只走同步计算，没有先后顺序问题。
 * 值被删除或非法时按字段退回默认值，与 `settingsStorage.loadOptions` 的守卫口径一致。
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
} from "@/core/constants";

import type { ExtensionOptions } from "./types";

/**
 * 合并单个键的变化，返回新的完整设置。
 *
 * @param current - 当前生效的设置，未受影响的字段原样保留。
 * @param storageKey - 变化的键，不认识的键原样返回。
 * @param value - 事件里的新值（`undefined` 表示该键被删除）。
 * @returns 合并后的完整设置，非法值已按字段换成默认值。
 *
 * @example
 * const next = mergeSettingsChange(options, "popupTheme", "rose");
 */
export function mergeSettingsChange(
  current: ExtensionOptions,
  storageKey: string,
  value: unknown,
): ExtensionOptions {
  switch (storageKey) {
    case STORAGE_KEYS.EXTENSION_LANG_CODE:
      return {
        ...current,
        extensionLangCode: isExtensionLangCode(value)
          ? value
          : DEFAULT_EXTENSION_LANG_CODE,
      };

    case STORAGE_KEYS.FORVO_PAGE_LANG_CODE:
      return {
        ...current,
        forvoPageLangCode: isForvoLangCode(value)
          ? value
          : DEFAULT_FORVO_LANG_CODE,
      };

    case STORAGE_KEYS.SHOW_SELECTION_BUTTON:
      return {
        ...current,
        // 开关只认真正的 boolean，别让字符串 "false" 把按钮打开
        showSelectionButton:
          typeof value === "boolean" ? value : DEFAULT_SHOW_SELECTION_BUTTON,
      };

    case STORAGE_KEYS.JUMP_ON_DOUBLE_CLICK:
      return {
        ...current,
        jumpOnDoubleClick:
          typeof value === "boolean" ? value : DEFAULT_JUMP_ON_DOUBLE_CLICK,
      };

    case STORAGE_KEYS.POPUP_THEME:
      return {
        ...current,
        popupTheme: isPopupTheme(value) ? value : DEFAULT_POPUP_THEME,
      };

    default:
      return current;
  }
}
