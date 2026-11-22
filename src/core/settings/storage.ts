import {
  DEFAULT_EXTENSION_LANG_CODE,
  DEFAULT_FORVO_LANG_CODE,
  STORAGE_KEYS,
  isExtensionLangCode,
  isForvoLangCode,
} from "@/core/constants";

import type { ExtensionOptions } from "./types";

/** 需要读写的全部配置键。 */
const OPTION_KEYS = [
  STORAGE_KEYS.EXTENSION_LANG_CODE,
  STORAGE_KEYS.FORVO_PAGE_LANG_CODE,
] as const;

/**
 * 读取插件设置，缺失或非法的项回退到默认值。
 *
 * 返回值总是完整的 `ExtensionOptions`，调用方不必处理 `undefined`。
 *
 * @example
 * const { extensionLangCode } = await settingsStorage.loadOptions();
 */
async function loadOptions(): Promise<ExtensionOptions> {
  const stored = await chrome.storage.local.get(OPTION_KEYS);
  const extensionLang = stored[STORAGE_KEYS.EXTENSION_LANG_CODE];
  const forvoPageLang = stored[STORAGE_KEYS.FORVO_PAGE_LANG_CODE];

  return {
    extensionLangCode: isExtensionLangCode(extensionLang)
      ? extensionLang
      : DEFAULT_EXTENSION_LANG_CODE,
    forvoPageLangCode: isForvoLangCode(forvoPageLang)
      ? forvoPageLang
      : DEFAULT_FORVO_LANG_CODE,
  };
}

/**
 * 覆盖写入插件设置。
 *
 * @example
 * await settingsStorage.saveOptions({ extensionLangCode: "ja", forvoPageLangCode: "en" });
 */
async function saveOptions(options: ExtensionOptions): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEYS.EXTENSION_LANG_CODE]: options.extensionLangCode,
    [STORAGE_KEYS.FORVO_PAGE_LANG_CODE]: options.forvoPageLangCode,
  });
}

/** 设置读写工具。 */
export const settingsStorage = { loadOptions, saveOptions };
