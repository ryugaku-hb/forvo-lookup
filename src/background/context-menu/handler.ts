import { getContextMenuAction } from "@/constants";
import { optionsStorage } from "@/features/options";

import { buildForvoUrl } from "./url";

/**
 * 处理右键菜单点击事件的核心逻辑。
 *
 * 当用户在页面选中文字并点击右键菜单时触发此处理器。
 *
 * @param info - 点击信息，包含选中的文本 `selectionText` 和菜单 ID `menuItemId`。
 * @param tab - 触发事件的标签页信息，用于获取 `tab.id` 以创建新标签页。
 * @returns 一个 Promise，表示异步操作已完成。
 * @throws {Error} 当关键步骤（如创建标签页）失败时抛出错误。
 *
 * @example
 * chrome.contextMenus.onClicked.addListener(handleContextMenuClick);
 */
export async function handleContextMenuClick(
  info: chrome.contextMenus.OnClickData,
  tab?: chrome.tabs.Tab,
) {
  try {
    // 验证标签页 ID
    if (!tab?.id) {
      console.warn("⚠️ [ContextMenu] 拦截无效点击: 未获取到有效的标签页 ID");
      return;
    }

    // 验证选中文本
    const selectedText = info.selectionText?.trim();
    if (!selectedText) {
      console.warn("⚠️ [ContextMenu] 拦截无效点击: 未检测到选中有效文本");
      return;
    }

    // 解析菜单动作
    const menuAction = getContextMenuAction(info.menuItemId as string);
    if (!menuAction) {
      console.error(`❌ [ContextMenu] 无法识别的菜单 ID: "${info.menuItemId}"`);
      return;
    }

    // 获取配置并构建 URL
    const { forvoPageLangCode } = await optionsStorage.loadOptions();
    const url = buildForvoUrl(selectedText, menuAction, forvoPageLangCode);

    // 创建新标签页并跳转
    await chrome.tabs.create({
      url,
      index: tab.index + 1, // 将新标签页插入到当前标签页的右侧 (index + 1)
      active: true, // 自动聚焦到新标签页
    });
  } catch (error: unknown) {
    // 监听器是 Chrome 直接调用的，这里不能再抛出：
    // 抛出去会成为未处理的 Promise rejection，且调用方拿不到任何反馈。
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`❌ [ContextMenu] 处理右键菜单点击事件失败: ${errorMessage}`);
  }
}
