import {
  COMMON_LANGUAGES,
  EXTENSION_SUPPORTED_LANG_CODES,
  getLanguageName,
  OTHER_LANGUAGES,
  type LanguageGroup,
  type LanguageItem,
} from "@/core/constants";

/**
 * 插件界面语言下拉框选项，名称取自语言表。
 *
 * @example
 * getExtensionLanguageItems().map((item) => item.code); // ["en", "ja", ...]
 */
export function getExtensionLanguageItems(): LanguageItem[] {
  return EXTENSION_SUPPORTED_LANG_CODES.map((code) => ({
    code,
    name: getLanguageName(code),
  }));
}

/**
 * Forvo 页面语言下拉框的分组，分组标题由调用方按当前界面语言传入。
 *
 * @example
 * getForvoLanguageGroups({ common: "常用语言", other: "其他语言" });
 */
export function getForvoLanguageGroups(labels: {
  common: string;
  other: string;
}): LanguageGroup[] {
  return [
    { label: labels.common, items: COMMON_LANGUAGES },
    { label: labels.other, items: OTHER_LANGUAGES },
  ];
}

export { getLanguageName };
