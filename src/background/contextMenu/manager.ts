import { SupportedLangCode } from "@/constants";
import { storage } from "@/shared";

import { createContextMenus } from "./create";
import { handleContextMenuClick } from "./handler";
import { registerStorageListeners } from "./listener";

/**
 * ContextMenuManager 对象
 *
 * 封装插件右键菜单的初始化、刷新逻辑。
 */
export const ContextMenuManager = {
  /**
   * 初始化右键菜单
   */
  async init() {
    const { extensionLang } = await storage.loadOptions();
    await this.refresh(extensionLang);

    // 注册点击事件
    chrome.contextMenus.onClicked.addListener(handleContextMenuClick);

    // 注册 Storage 监听器，语言变化时刷新菜单
    registerStorageListeners((newLang) => {
      this.refresh(newLang);
    });
  },

  /**
   * 刷新右键菜单
   * @param lang 当前插件语言（SupportedLangCode）
   */
  async refresh(lang: SupportedLangCode) {
    await chrome.contextMenus.removeAll();
    createContextMenus(lang);
  },
};
