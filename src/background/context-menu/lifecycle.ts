import { optionsStorage } from "@/features/options";

import {
  isExtensionLangCode,
  STORAGE_KEYS,
  type ExtensionLangCode,
} from "@/constants";
import { onLocalStorageChange } from "@/shared/chrome/storage-watch";
import { createContextMenus } from "./create";
import { handleContextMenuClick } from "./handler";

let stopWatchingLang: (() => void) | undefined;

/**
 * 清空并重建全部右键菜单。
 *
 * @example
 * await refreshContextMenus("zh");
 */
export async function refreshContextMenus(
  langCode: ExtensionLangCode,
): Promise<void> {
  await chrome.contextMenus.removeAll();
  createContextMenus(langCode);
}

/**
 * 初始化右键菜单：按当前设置建菜单、注册点击与语言变更监听。
 *
 * 重复调用是安全的，Service Worker 重启后由入口再调一次即可。
 *
 * @example
 * // src/background/index.ts
 * initContextMenus().catch((error) => console.error(error));
 */
export async function initContextMenus(): Promise<void> {
  if (stopWatchingLang) return;

  const { extensionLangCode } = await optionsStorage.loadOptions();
  await refreshContextMenus(extensionLangCode);

  chrome.contextMenus.onClicked.addListener(handleContextMenuClick);

  stopWatchingLang = onLocalStorageChange(
    STORAGE_KEYS.EXTENSION_LANG_CODE,
    (nextValue) => {
      if (!isExtensionLangCode(nextValue)) return;
      refreshContextMenus(nextValue).catch((error: unknown) => {
        console.error("[context-menu] 语言变更后刷新菜单失败", error);
      });
    },
  );
}

/** 注销监听并清空菜单，仅测试或卸载场景需要。 */
export async function disposeContextMenus(): Promise<void> {
  await chrome.contextMenus.removeAll();
  chrome.contextMenus.onClicked.removeListener(handleContextMenuClick);
  stopWatchingLang?.();
  stopWatchingLang = undefined;
}
