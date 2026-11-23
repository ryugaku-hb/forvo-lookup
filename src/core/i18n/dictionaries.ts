import {
  DEFAULT_EXTENSION_LANG_CODE,
  type ContextMenuAction,
  type ExtensionLangCode,
} from "@/core/constants";

import contextMenuEn from "./locales/context-menu/en.json";
import contextMenuJa from "./locales/context-menu/ja.json";
import contextMenuKo from "./locales/context-menu/ko.json";
import contextMenuTh from "./locales/context-menu/th.json";
import contextMenuVi from "./locales/context-menu/vi.json";
import contextMenuZh from "./locales/context-menu/zh.json";
import optionsEn from "./locales/options/en.json";
import optionsJa from "./locales/options/ja.json";
import optionsKo from "./locales/options/ko.json";
import optionsTh from "./locales/options/th.json";
import optionsVi from "./locales/options/vi.json";
import optionsZh from "./locales/options/zh.json";

/** 设置页（弹窗）文案，键集合取自默认语言文件。 */
export type OptionsStrings = typeof optionsEn;

/** 六种界面语言的菜单标题。 */
const CONTEXT_MENU_TITLES: Record<
  ExtensionLangCode,
  Record<ContextMenuAction, string>
> = {
  en: contextMenuEn,
  ja: contextMenuJa,
  ko: contextMenuKo,
  th: contextMenuTh,
  vi: contextMenuVi,
  zh: contextMenuZh,
};

const OPTIONS_STRINGS: Record<ExtensionLangCode, OptionsStrings> = {
  en: optionsEn,
  ja: optionsJa,
  ko: optionsKo,
  th: optionsTh,
  vi: optionsVi,
  zh: optionsZh,
};

/**
 * 取设置页文案。
 *
 * @example
 * getOptionsStrings("en").optionsTitle;
 */
/**
 * 用基准语言补全缺失或空白的文案，避免某个语言漏翻时界面出现空串。
 *
 * @example
 * mergeWithFallback({ title: "Title" }, { title: "" }).title; // "Title"
 */
export function mergeWithFallback<T extends Record<string, string>>(
  base: T,
  override: Partial<Record<keyof T, string>>,
): T {
  const merged = { ...base };
  for (const key of Object.keys(base) as (keyof T)[]) {
    const value = override[key];
    if (typeof value === "string" && value.trim() !== "") {
      merged[key] = value as T[keyof T];
    }
  }
  return merged;
}

/** 以英文为兜底，预先合并出六种语言的完整文案表。 */
const RESOLVED_OPTIONS: Record<ExtensionLangCode, OptionsStrings> = {
  en: OPTIONS_STRINGS.en,
  ja: mergeWithFallback(OPTIONS_STRINGS.en, OPTIONS_STRINGS.ja),
  ko: mergeWithFallback(OPTIONS_STRINGS.en, OPTIONS_STRINGS.ko),
  th: mergeWithFallback(OPTIONS_STRINGS.en, OPTIONS_STRINGS.th),
  vi: mergeWithFallback(OPTIONS_STRINGS.en, OPTIONS_STRINGS.vi),
  zh: mergeWithFallback(OPTIONS_STRINGS.en, OPTIONS_STRINGS.zh),
};

/**
 * 取设置页文案。缺失键自动回退英文，返回值始终完整。
 *
 * @example
 * getOptionsStrings("en").optionsTitle;
 */
export function getOptionsStrings(
  lang: ExtensionLangCode = DEFAULT_EXTENSION_LANG_CODE,
): OptionsStrings {
  return RESOLVED_OPTIONS[lang];
}

/**
 * 取右键菜单标题，缺失时回退英文菜单标题。
 *
 * @example
 * getContextMenuTitle("zh", "SEARCH"); // "使用 Forvo 搜索「%s」"
 */
export function getContextMenuTitle(
  lang: ExtensionLangCode,
  action: ContextMenuAction,
): string {
  return CONTEXT_MENU_TITLES[lang]?.[action] || CONTEXT_MENU_TITLES.en[action];
}
