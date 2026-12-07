/**
 * 插件设置的持久化。
 *
 * 存储层只认 `STORAGE_KEYS` 里的键，页面与后台都不该自己拼字符串；
 * 读取时对每个值做一次守卫，脏数据（旧版本遗留、手动改过）自动退回默认值，
 * 这样调用方拿到的永远是完整的 `ExtensionOptions`。
 */
import {
  DEFAULT_EXTENSION_LANG_CODE,
  DEFAULT_FORVO_LANG_CODE,
  STORAGE_KEYS,
  isExtensionLangCode,
  isForvoLangCode,
} from "@/core/constants";

import type { ExtensionOptions } from "./types";

/** 需要读写的全部配置键，一次性传给 `storage.local.get`，避免多次往返。 */
const OPTIONS_STORAGE_KEYS = [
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
  const storedValues = await chrome.storage.local.get(OPTIONS_STORAGE_KEYS);
  const storedExtensionLang = storedValues[STORAGE_KEYS.EXTENSION_LANG_CODE];
  const storedForvoPageLang = storedValues[STORAGE_KEYS.FORVO_PAGE_LANG_CODE];

  return {
    extensionLangCode: isExtensionLangCode(storedExtensionLang)
      ? storedExtensionLang
      : DEFAULT_EXTENSION_LANG_CODE,
    forvoPageLangCode: isForvoLangCode(storedForvoPageLang)
      ? storedForvoPageLang
      : DEFAULT_FORVO_LANG_CODE,
  };
}

/**
 * 覆盖写入插件设置。
 *
 * 只写这两个键，不会碰 `storage.local` 里的其它数据。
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
