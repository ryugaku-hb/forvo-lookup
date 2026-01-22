import { SupportedLangCode } from "@/constants";
import { CONTEXT_MENU_IDS } from "./menuConfig";
import { resolveContextMenuTitle, ContextMenuAction } from "@/i18n";

/**
 * 创建右键菜单
 * @param lang 当前插件语言
 */
export async function createContextMenus(lang: SupportedLangCode) {
  await chrome.contextMenus.removeAll(); // 先清空已有菜单

  Object.keys(CONTEXT_MENU_IDS).forEach((action) => {
    const title = resolveContextMenuTitle(lang, action as ContextMenuAction);

    chrome.contextMenus.create({
      id: action, // 固定 ID
      title, // 多语言文案
      contexts: ["selection"], // 仅选中文字时显示
    });
  });
}
