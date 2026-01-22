import { ContextMenuAction } from "@/i18n";
import { storage } from "@/options/modules/storage";

import { resolveContextMenuForvoUrl } from "./forvoUrl";

/**
 * 处理右键菜单点击事件
 * - 当用户在页面选中文字并点击右键菜单时触发
 *
 * @param info - chrome.contextMenus.OnClickData 对象，包含选中的文本、菜单 ID 等信息
 * @param tab - 当前标签页信息，可选，包含 tab.id 等
 */
export async function handleContextMenuClick(
  info: chrome.contextMenus.OnClickData,
  tab?: chrome.tabs.Tab,
) {
  if (!tab?.id || !info.selectionText) return; // 如果当前 tab 不存在或没有选中文字，直接返回

  const selectedText = info.selectionText.trim(); // 去掉首尾空白字符

  const { forvoPageLang } = await storage.loadOptions(); // 从 Chrome Storage 中加载用户设置的 Forvo 页面语言

  // 根据点击的菜单动作、选中的文本和 Forvo 页面语言生成跳转 URL
  const url = resolveContextMenuForvoUrl(
    info.menuItemId as ContextMenuAction, // 将菜单 ID 强制转换为 ContextMenuAction 类型
    selectedText,
    forvoPageLang,
  );
  chrome.tabs.create({ url }); // 在新标签页中打开生成的 URL
}
