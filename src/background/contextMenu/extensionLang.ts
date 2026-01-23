import {
  DEFAULT_EXTENSION_LANG,
  STORAGE_KEYS,
  SupportedLangCode,
} from "@/constants";

/**
 * 获取插件当前语言
 * @returns 插件语言代码（`SupportedLangCode`）
 */
export async function getExtensionLang(): Promise<SupportedLangCode> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.EXTENSION_LANG);
  return (
    (result[STORAGE_KEYS.EXTENSION_LANG] as SupportedLangCode) ??
    DEFAULT_EXTENSION_LANG
  );
}
