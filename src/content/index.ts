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
import {
  type ExtensionOptions,
  mergeSettingsChange,
  settingsStorage,
} from "@/core/settings";
import { onLocalStorageChange } from "@/shared/storage-watch";

import { isForvoHost } from "@/core/forvo-url";

import { createOpenForvo } from "./open-forvo";
import { SelectionToolbar } from "./selection-toolbar";

/** 最近一次生效的设置，兜底开页时要用其中的 Forvo 页面语言。 */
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

/** 读不到设置时的兜底值，与存储层的默认口径保持一致。 */
const DEFAULT_OPTIONS: ExtensionOptions = {
  extensionLangCode: DEFAULT_EXTENSION_LANG_CODE,
  forvoPageLangCode: DEFAULT_FORVO_LANG_CODE,
  showSelectionButton: DEFAULT_SHOW_SELECTION_BUTTON,
  jumpOnDoubleClick: DEFAULT_JUMP_ON_DOUBLE_CLICK,
  popupTheme: DEFAULT_POPUP_THEME,
};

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

    return DEFAULT_OPTIONS;
  }
}

/**
 * 事件里收到的最新值，按存储键记录。
 *
 * 启动时那次「读全部设置」是异步的，可能在用户已经改了配色之后才返回；
 * 记下这些「现场收到的值」，让它们永远压过快照，就不会出现
 * 「刚换的配色被启动时的旧值盖回去」。
 */
const liveChanges = new Map<string, unknown>();

/** 把现场收到的变化依次叠到一份基准设置上。 */
function composeOptions(base: ExtensionOptions): ExtensionOptions {
  let merged = base;
  for (const [storageKey, value] of liveChanges) {
    merged = mergeSettingsChange(merged, storageKey, value);
  }

  return merged;
}

/**
 * 套用一份设置：先记下来（兜底开页要用），再推给悬浮按钮。
 */
function applyOptions(
  toolbar: SelectionToolbar,
  options: ExtensionOptions,
): void {
  currentOptions = options;
  toolbar.setOptions(options);
}

/**
 * 设置改动后刷新按钮开关与配色，用户不必刷新页面。
 *
 * 直接用变化事件里的新值，不再回读存储：少一次往返，也不会因为两次读取
 * 返回的先后顺序不同而把新配色写成旧配色。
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
      onLocalStorageChange(storageKey, (newValue) => {
        liveChanges.set(storageKey, newValue);
        applyOptions(
          toolbar,
          composeOptions(currentOptions ?? DEFAULT_OPTIONS),
        );
      });
    }
  } catch (error: unknown) {
    // 监听不上只影响「改设置不刷新页面」，按钮本身照常工作
    console.warn("[content] 监听设置变化失败", error);
  }
}

/**
 * 页面重新回到前台时重读一次设置。
 *
 * 两条路都会漏：用户可能在别的窗口改了配色，变化通知也可能在被冻结的后台页里
 * 丢掉。回到前台时补读一次，按钮配色就跟存档一致了。
 *
 * 读不到时保持现状——这里不能用默认值兜底，否则遇到扩展刚被重新加载、
 * 旧内容脚本接口失效的页面，按钮会被刷回默认的深青。
 */
async function refreshOptionsOnWake(toolbar: SelectionToolbar): Promise<void> {
  // 扩展被重新加载后，旧内容脚本的 `chrome` 接口已经失效，再读只会抛异常
  if (!chrome.runtime?.id) return;

  try {
    liveChanges.clear();
    applyOptions(toolbar, await settingsStorage.loadOptions());
  } catch (error: unknown) {
    console.warn("[content] 回到前台时重读设置失败，保持现状", error);
  }
}

/**
 * 启动：先挂监听，再读设置。
 *
 * 顺序有意为之——读设置是异步的，先 `start()` 才不会漏掉用户在这段时间里的操作；
 * `watchSettings` 也放在读之前，读的过程中改的设置会记进 `liveChanges`，
 * 等快照回来时叠上去，不会丢。
 */
async function bootstrap(): Promise<void> {
  // 已经在 Forvo 上了，再弹一个「Forvo」按钮没有意义，直接不启动
  if (isForvoHost(location.hostname)) return;

  const toolbar = new SelectionToolbar(requestOpenForvo);

  toolbar.start();
  watchSettings(toolbar);
  applyOptions(toolbar, await loadOptionsSafely());

  // 从往返缓存（bfcache）恢复的页面，冻结期间的变化通知可能没送到，重读一次
  window.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;

    void refreshOptionsOnWake(toolbar);
  });

  // 切回这个标签页时也补一次：用户可能刚在设置页换过配色
  window.addEventListener("focus", () => void refreshOptionsOnWake(toolbar));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      void refreshOptionsOnWake(toolbar);
    }
  });
}

void bootstrap().catch((error: unknown) => {
  console.error("[content] 初始化失败", error);
});
