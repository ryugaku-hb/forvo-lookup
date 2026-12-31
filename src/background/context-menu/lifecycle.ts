/**
 * 右键菜单的生命周期：建菜单、响应界面语言变化、注销监听。
 *
 * 菜单项由浏览器持久化，但标题取决于插件界面语言，所以语言一变就要整组重建；
 * `removeAll` + 重新创建也能顺带纠正上一次留下的脏菜单。
 */
import { settingsStorage } from "@/core/settings";

import {
  isExtensionLangCode,
  STORAGE_KEYS,
  type ExtensionLangCode,
} from "@/core/constants";
import { onLocalStorageChange } from "@/shared/storage-watch";
import { createContextMenus } from "./create";
import { handleContextMenuClick } from "./handler";

/** 取消「界面语言变化」监听的函数，同时充当「是否已注册」的标记。 */
let unsubscribeLanguageChange: (() => void) | undefined;

/**
 * 清空并重建全部右键菜单。
 *
 * @param langCode - 插件界面语言，菜单标题按它重新取文案。
 * @throws `chrome.contextMenus` 不可用时 `removeAll` 的 rejection 会原样抛出，菜单保持原样。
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
 * 重复调用是安全的，模块级变量会记住是否已经注册过。
 *
 * @example
 * // src/background/index.ts
 * registerContextMenuListeners();
 */
export function registerContextMenuListeners(): void {
  if (unsubscribeLanguageChange) return;

  chrome.contextMenus.onClicked.addListener(handleContextMenuClick);

  unsubscribeLanguageChange = onLocalStorageChange(
    STORAGE_KEYS.EXTENSION_LANG_CODE,
    (nextValue) => {
      // 存储可能被外部写脏，非法值直接忽略，菜单保持原样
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
 * @throws 读取设置失败（`chrome.storage` 不可用）或建菜单失败时 reject，入口需自行兜底。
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
  unsubscribeLanguageChange?.();
  unsubscribeLanguageChange = undefined;
}
