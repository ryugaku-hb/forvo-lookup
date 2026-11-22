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
import popupEn from "./locales/popup/en.json";
import popupJa from "./locales/popup/ja.json";
import popupKo from "./locales/popup/ko.json";
import popupTh from "./locales/popup/th.json";
import popupVi from "./locales/popup/vi.json";
import popupZh from "./locales/popup/zh.json";

/** 弹窗文案，键集合取自默认语言文件。 */
export type PopupStrings = typeof popupEn;

/** 设置页文案，键集合取自默认语言文件。 */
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

const POPUP_STRINGS: Record<ExtensionLangCode, PopupStrings> = {
  en: popupEn,
  ja: popupJa,
  ko: popupKo,
  th: popupTh,
  vi: popupVi,
  zh: popupZh,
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
 * 取弹窗文案。
 *
 * @example
 * getPopupStrings("ja").settingsButton;
 */
export function getPopupStrings(
  lang: ExtensionLangCode = DEFAULT_EXTENSION_LANG_CODE,
): PopupStrings {
  return POPUP_STRINGS[lang];
}

/**
 * 取设置页文案。
 *
 * @example
 * getOptionsStrings("en").optionsTitle;
 */
export function getOptionsStrings(
  lang: ExtensionLangCode = DEFAULT_EXTENSION_LANG_CODE,
): OptionsStrings {
  return OPTIONS_STRINGS[lang];
}

/**
 * 取右键菜单标题。
 *
 * @example
 * getContextMenuTitle("zh", "SEARCH"); // "使用 Forvo 搜索「%s」"
 */
export function getContextMenuTitle(
  lang: ExtensionLangCode,
  action: ContextMenuAction,
): string {
  return CONTEXT_MENU_TITLES[lang][action];
}
