/**
 * 处理右键菜单点击：校验选中文本与菜单项，然后新开标签页打开 Forvo。
 *
 * 所有校验都失败即返回，不向外抛错——这个函数直接挂在 Chrome 事件上，
 * 抛出的东西没有人接，只会变成控制台里一条未处理的 rejection。
 */
import { getContextMenuAction } from "@/core/constants";
import { settingsStorage } from "@/core/settings";

import { buildForvoUrl } from "./url";

/**
 * 右键菜单点击的处理函数。
 *
 * @example
 * chrome.contextMenus.onClicked.addListener(handleContextMenuClick);
 */
export async function handleContextMenuClick(
  info: chrome.contextMenus.OnClickData,
  tab?: chrome.tabs.Tab,
): Promise<void> {
  try {
    const tabId = tab?.id;
    const selectedText = info.selectionText?.trim();

    // 选中空白、或在没有标签页的上下文（例如部分扩展页面）里点击，都直接忽略
    if (!tabId || !selectedText) {
      console.warn("[context-menu] 忽略无效点击：缺少标签页或选中文本");
      return;
    }

    const menuAction = getContextMenuAction(String(info.menuItemId));
    if (!menuAction) {
      console.error(`[context-menu] 无法识别的菜单 ID：${info.menuItemId}`);
      return;
    }

    // Forvo 页面语言只影响链接里的子域名，与插件界面语言互不影响
    const { forvoPageLangCode } = await settingsStorage.loadOptions();

    await chrome.tabs.create({
      url: buildForvoUrl(selectedText, menuAction, forvoPageLangCode),
      // 紧跟当前标签页，读完词条回到原来的页面只隔一次切换
      index: (tab.index ?? 0) + 1,
      // 显式带上窗口：多窗口时新标签页要开在右键的那个窗口，
      // 否则会落到当前聚焦窗口里
      windowId: tab.windowId,
      active: true,
    });
  } catch (error: unknown) {
    console.error("[context-menu] 处理右键菜单点击失败", error);
  }
}
