import {
  isExtensionLangCode,
  STORAGE_KEYS,
  type ExtensionLangCode,
} from "@/core/constants";
import { getPopupStrings } from "@/core/i18n";
import { settingsStorage } from "@/core/settings";
import { translateDom } from "@/shared/dom-i18n";
import { onLocalStorageChange } from "@/shared/storage-watch";

/** 按界面语言刷新弹窗文案。 */
function render(langCode: ExtensionLangCode): void {
  document.documentElement.lang = langCode;
  translateDom(getPopupStrings(langCode));
}

/**
 * 初始化弹窗：加载设置、渲染文案、绑定设置按钮，并跟随界面语言变化实时更新。
 *
 * @example
 * // src/popup/popup.ts
 * initPopupPage().catch((error) => console.error(error));
 */
export async function initPopupPage(): Promise<void> {
  const { extensionLangCode } = await settingsStorage.loadOptions();
  render(extensionLangCode);

  document.getElementById("openOptions")?.addEventListener("click", () => {
    chrome.runtime.openOptionsPage();
  });

  onLocalStorageChange(STORAGE_KEYS.EXTENSION_LANG_CODE, (nextValue) => {
    if (isExtensionLangCode(nextValue)) render(nextValue);
  });
}
