/**
 * 内容脚本入口。
 *
 * 提供右键菜单之外的第二条路径：选中单词后，在选区旁冒出一个小按钮；
 * 也可以在设置里打开「双击直跳」，双击即开。
 *
 * 内容脚本本身没有 `chrome.tabs` 权限，开标签页只能发消息交给后台，
 * 这里只负责识别意图。
 */
import {
  DEFAULT_EXTENSION_LANG_CODE,
  DEFAULT_FORVO_LANG_CODE,
  DEFAULT_JUMP_ON_DOUBLE_CLICK,
  DEFAULT_SHOW_SELECTION_BUTTON,
  MESSAGE_TYPES,
  STORAGE_KEYS,
} from "@/core/constants";
import { type ExtensionOptions, settingsStorage } from "@/core/settings";
import { onLocalStorageChange } from "@/shared/storage-watch";

import { SelectionToolbar } from "./selection-toolbar";

/**
 * 请求后台打开 Forvo。
 *
 * 发不出去也不能影响页面本身，所以只留一条警告日志。
 */
function requestOpenForvo(query: string): void {
  chrome.runtime
    .sendMessage({ type: MESSAGE_TYPES.OPEN_FORVO, query })
    .catch((error: unknown) => {
      console.warn("[content] 请求后台打开 Forvo 失败", error);
    });
}

/**
 * 读取设置，读不到就用默认值。
 *
 * 设置读取依赖 `chrome.storage`，扩展刚被重新加载、或个别环境下 API 不可用时
 * 会直接失败；此时宁可让按钮按默认值工作，也不要整个内容脚本停摆——
 * 否则用户看到的就是「什么都不弹」。
 */
async function loadOptionsSafely(): Promise<ExtensionOptions> {
  try {
    return await settingsStorage.loadOptions();
  } catch (error: unknown) {
    console.warn("[content] 读取设置失败，使用默认值", error);

    return {
      extensionLangCode: DEFAULT_EXTENSION_LANG_CODE,
      forvoPageLangCode: DEFAULT_FORVO_LANG_CODE,
      showSelectionButton: DEFAULT_SHOW_SELECTION_BUTTON,
      jumpOnDoubleClick: DEFAULT_JUMP_ON_DOUBLE_CLICK,
    };
  }
}

/**
 * 设置改动后刷新按钮开关，用户不必刷新页面。
 */
function watchSettings(toolbar: SelectionToolbar): void {
  const storageKeys = [
    STORAGE_KEYS.EXTENSION_LANG_CODE,
    STORAGE_KEYS.FORVO_PAGE_LANG_CODE,
    STORAGE_KEYS.SHOW_SELECTION_BUTTON,
    STORAGE_KEYS.JUMP_ON_DOUBLE_CLICK,
  ];

  try {
    for (const storageKey of storageKeys) {
      onLocalStorageChange(storageKey, () => {
        void loadOptionsSafely().then((options) => {
          toolbar.setOptions(options);
        });
      });
    }
  } catch (error: unknown) {
    // 监听不上只影响「改设置不刷新页面」，按钮本身照常工作
    console.warn("[content] 监听设置变化失败", error);
  }
}

/**
 * 启动：先挂监听，再读设置。
 *
 * 顺序有意为之——读设置是异步的，先 `start()` 才不会漏掉用户在这段时间里的操作；
 * 读完后 `setOptions` 把开关补上。
 */
async function bootstrap(): Promise<void> {
  const toolbar = new SelectionToolbar(requestOpenForvo);

  toolbar.start();
  toolbar.setOptions(await loadOptionsSafely());
  watchSettings(toolbar);
}

void bootstrap().catch((error: unknown) => {
  console.error("[content] 初始化失败", error);
});
