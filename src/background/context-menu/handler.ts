import { getContextMenuAction } from "@/constants";
import { optionsStorage } from "@/features/options";

import { buildForvoUrl } from "./url";

/**
 * 处理右键菜单点击事件。 \
 * 当用户在页面选中文字并点击右键菜单时触发此处理器。
 * @param info `chrome.contextMenus.OnClickData` 对象，包含选中的文本、菜单 ID 等信息
 * @param tab 当前标签页信息，包含 `tab.id` 等属性
 * @returns Promise<void> 异步操作完成的 Promise
 * @throws {Error} 当无法获取存储选项或创建新标签页失败时抛出错误
 * @example
 * // 这个函数通常通过 chrome.contextMenus.onClicked.addListener 注册
 * chrome.contextMenus.onClicked.addListener(handleContextMenuClick);
 */
export async function handleContextMenuClick(
  info: chrome.contextMenus.OnClickData,
  tab?: chrome.tabs.Tab,
) {
  try {
    // 验证必要参数是否存在
    if (!tab?.id) {
      console.warn("无法处理右键菜单点击事件: 未提供有效的标签页 ID");
      return;
    }

    if (!info.selectionText) {
      console.warn("无法处理右键菜单点击事件: 未选中任何文本");
      return;
    }

    // 获取并清理选中的文本内容
    const selectedText = info.selectionText.trim(); // 去掉首尾空白字符

    // 验证选中文本是否有效
    if (!selectedText) {
      console.warn("无法处理右键菜单点击事件: 选中文本在去除空白后为空");
      return;
    }
    // 从存储中获取 Forvo 页面语言设置
    const { forvoPageLangCode } = await optionsStorage.loadOptions();

    // 将菜单项 ID 转换为菜单动作
    const menuAction = getContextMenuAction(info.menuItemId as string);
    if (!menuAction) {
      console.warn(
        `无法处理右键菜单点击事件: 未知的菜单项 ID "${info.menuItemId}"`,
      );
      return;
    }

    // 根据点击的菜单动作、选中的文本和 Forvo 页面语言生成跳转 URL
    const url = buildForvoUrl(selectedText, menuAction, forvoPageLangCode);

    // 在新标签页中打开生成的 URL
    await chrome.tabs.create({
      url,
      openerTabId: tab.id, // 新标签页的父标签页为当前标签页
      active: true, // 新标签页处于激活状态
    });
  } catch (error: unknown) {
    console.error("处理右键菜单点击事件失败:", error);
    // 抛出更详细的错误信息
    if (error instanceof Error) {
      throw new Error(`右键菜单点击处理失败: ${error.message}`);
    } else {
      throw new Error("右键菜单点击处理失败: 未知错误");
    }
  }
}
