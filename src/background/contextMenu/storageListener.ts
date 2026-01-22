import { STORAGE_KEYS } from "@/constants";
import { ContextMenuManager } from "./ContextMenuManager";

/**
 * 监听 Chrome Storage 变化
 * - 当插件语言发生变化时，刷新右键菜单
 */
export function registerStorageListeners() {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;

    const newLang = changes[STORAGE_KEYS.EXTENSION_LANG]?.newValue;
    if (newLang) {
      ContextMenuManager.refresh(newLang);
    }
  });
}
