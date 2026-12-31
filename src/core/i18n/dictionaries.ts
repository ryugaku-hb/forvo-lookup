/**
 * 文案索引：把 12 份 JSON（options / context-menu × 六语言）聚合成类型安全的查表。
 *
 * 两层结构是有意为之：
 * - `RAW_*` 是原样导入的 JSON，漏翻时会缺键或为空串；
 * - `RESOLVED_*` 是启动时用英文补齐后的结果，运行期直接取，不必每次兜底。
 */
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

/** 原样导入的设置页文案，可能缺键或含空串。 */
const RAW_OPTIONS_STRINGS: Record<ExtensionLangCode, OptionsStrings> = {
  en: optionsEn,
  ja: optionsJa,
  ko: optionsKo,
  th: optionsTh,
  vi: optionsVi,
  zh: optionsZh,
};

/**
 * 用基准语言补全缺失或空白的文案，避免某个语言漏翻时界面出现空串。
 *
 * @typeParam T - 文案表的形状，由基准语言的 JSON 推出来。
 * @param base - 基准语言文案，键集合与类型都以它为准。
 * @param override - 待补全的译文，可以只给一部分键。
 * @returns 键集合完整的文案表，空串一律回退成基准语言的值。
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
    // 只有非空译文才覆盖基准语言，空串等同于没翻
    if (typeof value === "string" && value.trim() !== "") {
      merged[key] = value as T[keyof T];
    }
  }
  return merged;
}

/** 以英文为兜底，预先合并出六种语言的完整文案表。 */
const RESOLVED_OPTIONS_STRINGS: Record<ExtensionLangCode, OptionsStrings> = {
  en: RAW_OPTIONS_STRINGS.en,
  ja: mergeWithFallback(RAW_OPTIONS_STRINGS.en, RAW_OPTIONS_STRINGS.ja),
  ko: mergeWithFallback(RAW_OPTIONS_STRINGS.en, RAW_OPTIONS_STRINGS.ko),
  th: mergeWithFallback(RAW_OPTIONS_STRINGS.en, RAW_OPTIONS_STRINGS.th),
  vi: mergeWithFallback(RAW_OPTIONS_STRINGS.en, RAW_OPTIONS_STRINGS.vi),
  zh: mergeWithFallback(RAW_OPTIONS_STRINGS.en, RAW_OPTIONS_STRINGS.zh),
};

/**
 * 取设置页文案。缺失键自动回退英文，返回值始终完整。
 *
 * @param lang - 插件界面语言，默认取产品默认语言。
 * @returns 该语言的完整文案表，可以直接交给 `translateDom`。
 * @example
 * getOptionsStrings("en").optionsTitle;
 */
export function getOptionsStrings(
  lang: ExtensionLangCode = DEFAULT_EXTENSION_LANG_CODE,
): OptionsStrings {
  return RESOLVED_OPTIONS_STRINGS[lang];
}

/**
 * 取右键菜单标题，缺失时回退英文菜单标题。
 *
 * 标题里的 `%s` 留给 Chrome 替换成选中文本，不要在这里拼词。
 *
 * @param lang - 插件界面语言，决定用哪份菜单文案。
 * @param action - 菜单动作，对应一个菜单项。
 * @returns 带 `%s` 占位符的菜单标题；该语言缺这条时回退英文。
 * @example
 * getContextMenuTitle("zh", "SEARCH"); // "使用 Forvo 搜索「%s」"
 */
export function getContextMenuTitle(
  lang: ExtensionLangCode,
  action: ContextMenuAction,
): string {
  return CONTEXT_MENU_TITLES[lang]?.[action] || CONTEXT_MENU_TITLES.en[action];
}
