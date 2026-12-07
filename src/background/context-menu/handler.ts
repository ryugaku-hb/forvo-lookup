import { getContextMenuAction } from "@/core/constants";
import { settingsStorage } from "@/core/settings";

import { buildForvoUrl } from "./url";

/**
 * 处理右键菜单点击：校验选择文本与菜单项，然后新开标签页打开 Forvo。
 *
 * 该函数由 `chrome.contextMenus.onClicked` 直接调用，因此内部不能向外抛错，
 * 否则只会成为无人接收的 Promise rejection。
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

    if (!tabId || !selectedText) {
      console.warn("[context-menu] 忽略无效点击：缺少标签页或选中文本");
      return;
    }

    const action = getContextMenuAction(String(info.menuItemId));
    if (!action) {
      console.error(`[context-menu] 无法识别的菜单 ID：${info.menuItemId}`);
      return;
    }

    const { forvoPageLangCode } = await settingsStorage.loadOptions();

    await chrome.tabs.create({
      url: buildForvoUrl(selectedText, action, forvoPageLangCode),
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
