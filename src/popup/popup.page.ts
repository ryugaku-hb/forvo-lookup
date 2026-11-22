import {
  isExtensionLangCode,
  STORAGE_KEYS,
  type ExtensionLangCode,
} from "@/constants";
import { getPopupStrings } from "@/features/i18n";
import { optionsStorage } from "@/features/options";
import { onLocalStorageChange } from "@/shared/chrome/storage-watch";
import { translateDom } from "@/shared/ui/i18n";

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
  const { extensionLangCode } = await optionsStorage.loadOptions();
  render(extensionLangCode);

  document.getElementById("openOptions")?.addEventListener("click", () => {
    chrome.runtime.openOptionsPage();
  });

  onLocalStorageChange(STORAGE_KEYS.EXTENSION_LANG_CODE, (nextValue) => {
    if (isExtensionLangCode(nextValue)) render(nextValue);
  });
}
