import {
  CONTEXT_MENU_ACTIONS,
  ExtensionLangCode,
  getContextMenuId,
} from "@/constants";
import { getContextMenuTitle } from "@/features/i18n";

/**
 * 创建国际化右键菜单。
 *
 * @param langCode - 扩展界面语言代码，决定菜单项的显示语言。
 * @returns 一个 Promise，表示菜单创建操作已完成。
 *
 * @example
 * // 创建英文界面的右键菜单
 * await createContextMenus("en");
 *
 * // 创建中文界面的右键菜单
 * await createContextMenus("zh");
 */
export async function createContextMenus(
  langCode: ExtensionLangCode,
): Promise<void> {
  // 遍历预定义的菜单动作，逐个创建右键菜单项
  CONTEXT_MENU_ACTIONS.forEach((action) => {
    const id = getContextMenuId(action);
    chrome.contextMenus.create(
      {
        id, // 菜单项 ID
        title: getContextMenuTitle(langCode, action), // 根据当前语言和动作类型，获取对应的显示文案
        contexts: ["selection"], // 仅在页面有文本选中时显示此菜单项
        type: "normal", // 标准菜单项类型
      },
      () => {
        // create 的失败不会抛异常，只会写进 runtime.lastError，必须在回调里检查，
        // 否则重复 ID、菜单数量超限等问题会被静默吞掉。
        const lastError = chrome.runtime.lastError;
        if (lastError) {
          console.error(
            `❌ [ContextMenu] 创建菜单项失败 (${id}): ${lastError.message}`,
          );
        }
      },
    );
  });
}
