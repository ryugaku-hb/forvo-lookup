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
 * @throws {Error} 当菜单创建失败时抛出错误。
 *
 * @example
 * // 创建英文界面的右键菜单
 * await createContextMenus("en");
 *
 * // 创建中文界面的右键菜单
 * await createContextMenus("zh");
 */
export async function createContextMenus(langCode: ExtensionLangCode) {
  try {
    // 遍历预定义的菜单动作，逐个创建右键菜单项
    CONTEXT_MENU_ACTIONS.forEach((action) => {
      chrome.contextMenus.create({
        id: getContextMenuId(action), // 菜单项 ID
        title: getContextMenuTitle(langCode, action), // 根据当前语言和动作类型，获取对应的显示文案
        contexts: ["selection"], // 仅在页面有文本选中时显示此菜单项
        type: "normal", // 标准菜单项类型
      });
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    throw new Error(`❌ [ContextMenu] 创建右键菜单失败: ${errorMessage}`);
  }
}
