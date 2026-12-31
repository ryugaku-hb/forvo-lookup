/**
 * 下拉框数据源。
 *
 * 这里只负责把常量里的语言清单组装成 UI 需要的样子，
 * 分组标题由调用方按当前界面语言传进来，避免文案层反向依赖 UI 层。
 */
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
 * @returns 按 `EXTENSION_SUPPORTED_LANG_CODES` 顺序排列的平铺选项。
 * @example
 * getExtensionLanguageItems().map((item) => item.code); // ["en", "ja", ...]
 */
export function getExtensionLanguageItems(): LanguageItem[] {
  return EXTENSION_SUPPORTED_LANG_CODES.map((langCode) => ({
    code: langCode,
    name: getLanguageName(langCode),
  }));
}

/**
 * Forvo 页面语言下拉框的分组，分组标题由调用方按当前界面语言传入。
 *
 * @param groupLabels - 已经翻译好的两个分组标题，避免这里反向依赖文案层。
 * @returns 「常用语言」与「其他语言」两组，顺序即下拉框里的顺序。
 * @example
 * getForvoLanguageGroups({ common: "常用语言", other: "其他语言" });
 */
export function getForvoLanguageGroups(groupLabels: {
  common: string;
  other: string;
}): LanguageGroup[] {
  return [
    { label: groupLabels.common, items: COMMON_LANGUAGES },
    { label: groupLabels.other, items: OTHER_LANGUAGES },
  ];
}

export { getLanguageName };
