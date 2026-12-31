/**
 * 创建右键菜单项。
 *
 * 菜单只挂在 `selection` 上下文：没有选中文本时不出现，避免给出无效入口。
 */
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
 * 菜单标题里的 `%s` 是 Chrome 的占位符，点击时会被替换成选中文本，不要手动拼接。
 *
 * @param langCode - 插件界面语言，决定菜单标题用哪份文案。
 * @example
 * createContextMenus("ja");
 */
export function createContextMenus(langCode: ExtensionLangCode): void {
  for (const menuAction of CONTEXT_MENU_ACTIONS) {
    const menuId = getContextMenuId(menuAction);

    chrome.contextMenus.create(
      {
        id: menuId,
        title: getContextMenuTitle(langCode, menuAction),
        contexts: ["selection"],
        type: "normal",
      },
      () => {
        const lastError = chrome.runtime.lastError;
        if (lastError) {
          console.error(
            `[context-menu] 创建菜单项失败 (${menuId})`,
            lastError.message,
          );
        }
      },
    );
  }
}
