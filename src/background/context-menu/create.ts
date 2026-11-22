import {
  CONTEXT_MENU_ACTIONS,
  getContextMenuId,
  type ExtensionLangCode,
} from "@/core/constants";
import { getContextMenuTitle } from "@/core/i18n";

/**
 * 按当前界面语言创建全部右键菜单项。
 *
 * `chrome.contextMenus.create` 失败只写 `runtime.lastError`，因此必须在回调里检查，
 * 否则重复 ID、数量超限等问题会被静默吞掉。
 *
 * @example
 * createContextMenus("ja");
 */
export function createContextMenus(langCode: ExtensionLangCode): void {
  for (const action of CONTEXT_MENU_ACTIONS) {
    const id = getContextMenuId(action);

    chrome.contextMenus.create(
      {
        id,
        title: getContextMenuTitle(langCode, action),
        contexts: ["selection"],
        type: "normal",
      },
      () => {
        const lastError = chrome.runtime.lastError;
        if (lastError) {
          console.error(
            `[context-menu] 创建菜单项失败 (${id})`,
            lastError.message,
          );
        }
      },
    );
  }
}
