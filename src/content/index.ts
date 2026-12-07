/**
 * 内容脚本入口。
 *
 * 提供右键菜单之外的第二条路径：选中单词后，在选区旁冒出一个小按钮；
 * 也可以在设置里打开「双击直跳」，双击即开。
 *
 * 内容脚本本身没有 `chrome.tabs` 权限，开标签页只能发消息交给后台，
 * 这里只负责识别意图。
 */
import { MESSAGE_TYPES, STORAGE_KEYS } from "@/core/constants";
import { settingsStorage } from "@/core/settings";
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
 * 设置改动后刷新按钮开关，用户不必刷新页面。
 */
function watchSettings(toolbar: SelectionToolbar): void {
  const storageKeys = [
    STORAGE_KEYS.EXTENSION_LANG_CODE,
    STORAGE_KEYS.FORVO_PAGE_LANG_CODE,
    STORAGE_KEYS.SHOW_SELECTION_BUTTON,
    STORAGE_KEYS.JUMP_ON_DOUBLE_CLICK,
  ];

  for (const storageKey of storageKeys) {
    onLocalStorageChange(storageKey, () => {
      void settingsStorage.loadOptions().then((options) => {
        toolbar.setOptions(options);
      });
    });
  }
}

/** 启动：读一次设置，挂上按钮，再开始监听设置变化。 */
async function bootstrap(): Promise<void> {
  const toolbar = new SelectionToolbar(requestOpenForvo);

  toolbar.setOptions(await settingsStorage.loadOptions());
  toolbar.start();
  watchSettings(toolbar);
}

void bootstrap().catch((error: unknown) => {
  console.error("[content] 初始化失败", error);
});
