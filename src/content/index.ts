/**
 * 内容脚本入口。
 *
 * 提供右键菜单之外的第二条路径：选中单词后，在选区旁冒出一个小按钮；
 * 也可以在设置里打开「双击直跳」，双击即开。
 *
 * 内容脚本本身没有 `chrome.tabs` 权限，正常路径是发消息请后台开标签页；
 * 但后台可能没响应（Service Worker 未唤醒、注册失败、`tabs.create` 报错），
 * 所以这里带一条兜底：后台说没开成，就自己 `window.open` 开。
 */
import {
  DEFAULT_EXTENSION_LANG_CODE,
  DEFAULT_FORVO_LANG_CODE,
  DEFAULT_JUMP_ON_DOUBLE_CLICK,
  DEFAULT_POPUP_THEME,
  DEFAULT_SHOW_SELECTION_BUTTON,
  STORAGE_KEYS,
} from "@/core/constants";
import { type ExtensionOptions, settingsStorage } from "@/core/settings";
import { onLocalStorageChange } from "@/shared/storage-watch";

import { createOpenForvo } from "./open-forvo";
import { SelectionToolbar } from "./selection-toolbar";

/** 最近一次读到的设置，兜底开页时要用其中的 Forvo 页面语言。 */
let currentOptions: ExtensionOptions | null = null;

/** 先请后台开页，后台没开成再自己开（细节见 `./open-forvo`）。 */
const openForvo = createOpenForvo({
  sendMessage: (message) => chrome.runtime.sendMessage(message),
  openTab: (url) => {
    window.open(url, "_blank", "noopener");
  },
  getForvoLangCode: () =>
    currentOptions?.forvoPageLangCode ?? DEFAULT_FORVO_LANG_CODE,
});

/** 按钮/双击的回调入口，不关心内部走哪条路径。 */
function requestOpenForvo(query: string): void {
  void openForvo(query);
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
      popupTheme: DEFAULT_POPUP_THEME,
    };
  }
}

/**
 * 设置改动后刷新按钮开关与配色，用户不必刷新页面。
 */
function watchSettings(toolbar: SelectionToolbar): void {
  const storageKeys = [
    STORAGE_KEYS.EXTENSION_LANG_CODE,
    STORAGE_KEYS.FORVO_PAGE_LANG_CODE,
    STORAGE_KEYS.SHOW_SELECTION_BUTTON,
    STORAGE_KEYS.JUMP_ON_DOUBLE_CLICK,
    STORAGE_KEYS.POPUP_THEME,
  ];

  try {
    for (const storageKey of storageKeys) {
      onLocalStorageChange(storageKey, () => {
        void loadOptionsSafely().then((options) => {
          currentOptions = options;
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
  currentOptions = await loadOptionsSafely();
  toolbar.setOptions(currentOptions);
  watchSettings(toolbar);
}

void bootstrap().catch((error: unknown) => {
  console.error("[content] 初始化失败", error);
});
