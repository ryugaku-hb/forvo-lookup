/**
 * 处理右键菜单点击：校验选中文本与菜单项，然后新开标签页打开 Forvo。
 *
 * 任何校验失败都只是返回，不向外抛错——这个函数直接挂在 Chrome 事件上，
 * 抛出的东西没有人接，只会变成控制台里一条未处理的 rejection。
 */
import { getContextMenuAction } from "@/core/constants";
import { normalizeSelection } from "@/core/selection-text";

import { showOpenFailure } from "../action-feedback";
import { openForvoPage } from "../open-forvo";

/**
 * 右键菜单点击的处理函数。
 *
 * @param info - Chrome 传入的点击信息，选中的文本在 `selectionText` 里。
 * @param tab - 发起点击的标签页；部分上下文里没有，缺失时直接忽略这次点击。
 * @example
 * chrome.contextMenus.onClicked.addListener(handleContextMenuClick);
 */
export async function handleContextMenuClick(
  info: chrome.contextMenus.OnClickData,
  tab?: chrome.tabs.Tab,
): Promise<void> {
  try {
    const tabId = tab?.id;
    // 与悬浮按钮共用同一套归一化：折叠空白、剥掉首尾标点、截断到 100 字。
    // 只 trim 的话，选中「Hello,」会在 URL 里带上逗号，Forvo 查不到任何发音。
    const selectedText = normalizeSelection(info.selectionText);

    // 选中空白、纯标点，或在没有标签页的上下文（例如部分扩展页面）里点击，都直接忽略
    if (!tabId || !selectedText) {
      console.warn("[context-menu] 忽略无效点击：缺少标签页或选中文本");
      return;
    }

    const menuAction = getContextMenuAction(String(info.menuItemId));
    if (!menuAction) {
      console.error(`[context-menu] 无法识别的菜单 ID：${info.menuItemId}`);
      return;
    }

    // 统一入口负责读设置、拼链接、开标签页
    await openForvoPage(selectedText, { action: menuAction, tab });
  } catch (error: unknown) {
    console.error("[context-menu] 处理右键菜单点击失败", error);

    // 这条路径没有内容脚本那种 window.open 兜底，失败必须让用户看得见
    await showOpenFailure();
  }
}
