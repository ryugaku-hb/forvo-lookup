import { STORAGE_KEYS, SupportedLangCode } from "@/constants";

/**
 * 注册 Chrome Storage 变化监听。
 * 
 * 当插件界面语言（extensionLang）发生变化时触发回调。
 *
 * @param onLangChange 插件语言变化后的回调函数
 */
export function registerStorageListeners(
  onLangChange: (lang: SupportedLangCode) => void,
) {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;

    const newLang = changes[STORAGE_KEYS.EXTENSION_LANG]?.newValue;
    if (newLang) {
      onLangChange(newLang);
    }
  });
}
