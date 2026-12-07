import { settingsStorage } from "@/core/settings";

import {
  isExtensionLangCode,
  STORAGE_KEYS,
  type ExtensionLangCode,
} from "@/core/constants";
import { onLocalStorageChange } from "@/shared/storage-watch";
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
 * 同步注册右键菜单相关的事件监听。
 *
 * 必须在 Service Worker 顶层同步调用：监听器若排在 `await` 之后再注册，
 * Chrome 可能已经派发完唤醒该 worker 的事件，这一次点击就丢了。
 * 重复调用是安全的。
 *
 * @example
 * // src/background/index.ts
 * registerContextMenuListeners();
 */
export function registerContextMenuListeners(): void {
  if (stopWatchingLang) return;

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

/**
 * 按当前设置创建右键菜单。
 *
 * 只负责建菜单，事件监听由 `registerContextMenuListeners` 在顶层完成；
 * Service Worker 每次重启后由入口再调一次即可。
 *
 * @example
 * initContextMenus().catch((error) => console.error(error));
 */
export async function initContextMenus(): Promise<void> {
  const { extensionLangCode } = await settingsStorage.loadOptions();
  await refreshContextMenus(extensionLangCode);
}

/** 注销监听并清空菜单，仅测试或卸载场景需要。 */
export async function disposeContextMenus(): Promise<void> {
  await chrome.contextMenus.removeAll();
  chrome.contextMenus.onClicked.removeListener(handleContextMenuClick);
  stopWatchingLang?.();
  stopWatchingLang = undefined;
}
