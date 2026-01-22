import { createContextMenus } from "./menuFactory";
import { handleContextMenuClick } from "./menuHandler";
import { getExtensionLang } from "./extensionLang";
import { SupportedLangCode } from "@/constants";
import { registerStorageListeners } from "./storageListener";

/**
 * ContextMenuManager 对象
 *
 * 封装插件右键菜单的初始化、刷新逻辑
 */
export const ContextMenuManager = {
  /**
   * 初始化右键菜单
   */
  async init() {
    const lang = await getExtensionLang();
    await this.refresh(lang);
    // 注册点击事件
    chrome.contextMenus.onClicked.addListener(handleContextMenuClick);
    // 注册 Storage 监听器，语言变化时刷新菜单
    registerStorageListeners();
  },
  /**
   * 刷新右键菜单
   * @param lang 当前插件语言
   */
  async refresh(lang: SupportedLangCode) {
    await chrome.contextMenus.removeAll();
    createContextMenus(lang);
  },
};
