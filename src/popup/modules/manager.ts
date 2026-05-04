import { optionsStorage } from "@/features/options";

import { localizePopupUI } from "./localize";

/**
 * Popup 页管理对象。
 */
export const PopupPage = {
  /**
   * 初始化 Popup 页。
   */
  async init() {
    // 获取插件设置（包括 extensionLang 和 forvoPageLang）
    const options = await optionsStorage.loadOptions(); // 复用 Options 的封装
    // 使用当前插件语言本地化 Popup 页面
    localizePopupUI(options.extensionLangCode);

    // 绑定按钮点击事件：打开插件 Options 页面
    const btn = document.getElementById("openOptions");
    btn?.addEventListener("click", () => chrome.runtime.openOptionsPage());

    // 监听 storage 中 extensionLang 变化
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes.extensionLang) {
        const currentLang = changes.extensionLang.newValue; // 获取新语言
        localizePopupUI(currentLang); // 更新页面文案
      }
    });
  },
};
