import {
  CONTEXT_MENU_ACTIONS,
  ExtensionLangCode,
  getContextMenuId,
} from "@/constants";
import { getContextMenuTitle } from "@/features/i18n";

/**
 * 创建国际化右键菜单项。
 * @param langCode 扩展界面语言代码，用于确定菜单项的显示语言
 * @returns Promise<void> 异步操作完成的 Promise
 * @throws {Error} 当菜单创建失败时抛出错误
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
        id: getContextMenuId(action), // 根据动作类型获取对应的菜单项 ID
        title: getContextMenuTitle(langCode, action), // 根据当前语言获取对应标题
        contexts: ["selection"], // 仅在页面有文本选中时显示此菜单项
        type: "normal", // 菜单项类型为普通项
      });
    });
  } catch (error: unknown) {
    console.error("创建右键菜单失败:", error);
    // 抛出更具体的错误信息
    if (error instanceof Error) {
      throw new Error(`右键菜单创建失败: ${error.message}`);
    } else {
      throw new Error("右键菜单创建失败: 未知错误");
    }
  }
}
