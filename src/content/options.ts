/**
 * 内容脚本的设置合并逻辑。
 *
 * 从 `index.ts` 抽出来单独成模块：这里只做纯计算，不碰 DOM 与页面事件，
 * 测试不必为了验证「现场变化压过启动快照」「读设置失败用默认值」
 * 去启动整个内容脚本。
 */
import {
  DEFAULT_EXTENSION_LANG_CODE,
  DEFAULT_FORVO_LANG_CODE,
  DEFAULT_JUMP_ON_DOUBLE_CLICK,
  DEFAULT_POPUP_THEME,
  DEFAULT_SHOW_SELECTION_BUTTON,
} from "@/core/constants";
import { type ExtensionOptions, mergeSettingsChange } from "@/core/settings";

/** 读不到设置时的兜底值，与存储层的默认口径保持一致。 */
export const DEFAULT_OPTIONS: ExtensionOptions = {
  extensionLangCode: DEFAULT_EXTENSION_LANG_CODE,
  forvoPageLangCode: DEFAULT_FORVO_LANG_CODE,
  showSelectionButton: DEFAULT_SHOW_SELECTION_BUTTON,
  jumpOnDoubleClick: DEFAULT_JUMP_ON_DOUBLE_CLICK,
  popupTheme: DEFAULT_POPUP_THEME,
};

/**
 * 把现场收到的变化依次叠到一份基准设置上。
 *
 * 启动时那次「读全部设置」是异步的，可能在用户已经改了配色之后才返回；
 * 把事件里收到的值按顺序叠在快照上，就能保证新值永远压过旧快照。
 *
 * @param base - 基准设置，通常是启动时读到的那份快照（或默认值）。
 * @param liveChanges - 事件期间收到的变化，按 `Map` 的迭代顺序依次叠加。
 * @returns 叠加后的完整设置；空 `Map` 时原样返回 `base`。
 * @example
 * composeOptions(DEFAULT_OPTIONS, new Map([["popupTheme", "rose"]]));
 */
export function composeOptions(
  base: ExtensionOptions,
  liveChanges: ReadonlyMap<string, unknown>,
): ExtensionOptions {
  let merged = base;
  for (const [storageKey, value] of liveChanges) {
    merged = mergeSettingsChange(merged, storageKey, value);
  }

  return merged;
}

/**
 * 读取设置，读不到就用默认值。
 *
 * 设置读取依赖 `chrome.storage`，扩展刚被重新加载、或个别环境下 API 不可用时
 * 会直接失败；此时宁可让按钮按默认值工作，也不要整个内容脚本停摆——
 * 否则用户看到的就是「什么都不弹」。
 *
 * @param loadOptions - 真正读设置的函数，注入进来是为了测试里能模拟失败。
 * @returns 读取到的设置；读取抛错时为 `DEFAULT_OPTIONS`，异常只记日志。
 */
export async function loadOptionsSafely(
  loadOptions: () => Promise<ExtensionOptions>,
): Promise<ExtensionOptions> {
  try {
    return await loadOptions();
  } catch (error: unknown) {
    console.warn("[content] 读取设置失败，使用默认值", error);

    return DEFAULT_OPTIONS;
  }
}
