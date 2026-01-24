import { SupportedLangCode } from "@/constants";
import {
  CONTEXT_MENU_ACTIONS,
  ContextMenuAction,
  resolveContextMenuTitle,
} from "@/i18n";

/**
 * 创建右键菜单
 * @param lang 当前插件语言
 */
export async function createContextMenus(lang: SupportedLangCode) {
  await chrome.contextMenus.removeAll(); // 先清空已有菜单

  CONTEXT_MENU_ACTIONS.forEach((action) => {
    chrome.contextMenus.create({
      id: action as ContextMenuAction, // 固定 ID
      title: resolveContextMenuTitle(lang, action), // 多语言文案
      contexts: ["selection"], // 仅选中文字时显示
    });
  });
}
