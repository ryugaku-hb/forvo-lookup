import { DEFAULT_EXTENSION_LANG, SupportedLangCode } from "@/constants";

// Options JSON
import optionsEn from "./options/en.json";
import optionsJa from "./options/ja.json";
import optionsKo from "./options/ko.json";
import optionsTh from "./options/th.json";
import optionsVi from "./options/vi.json";
import optionsZh from "./options/zh.json";

// Popup JSON
import popupEn from "./popup/en.json";
import popupJa from "./popup/ja.json";
import popupKo from "./popup/ko.json";
import popupTh from "./popup/th.json";
import popupVi from "./popup/vi.json";
import popupZh from "./popup/zh.json";

/** Options 页 UI 文案类型 */
export type UIStringsOptions = typeof optionsEn;

/** Popup 页 UI 文案类型 */
export type UIStringsPopup = typeof popupEn;

/** Options 页语言映射 */
const OPTIONS_UI_MAP: Partial<Record<SupportedLangCode, UIStringsOptions>> = {
  en: optionsEn,
  ja: optionsJa,
  zh: optionsZh,
  ko: optionsKo,
  th: optionsTh,
  vi: optionsVi,
};

/** Popup 页语言映射 */
const POPUP_UI_MAP: Partial<Record<SupportedLangCode, UIStringsPopup>> = {
  en: popupEn,
  ja: popupJa,
  zh: popupZh,
  ko: popupKo,
  th: popupTh,
  vi: popupVi,
};

/**
 * 获取 Options 页文案。
 * 
 * @param lang 插件 UI 语言（SupportedLangCode）
 * @returns 对应语言的 UI 文案，如果未找到，则返回默认语言
 */
export function resolveOptionsUIStrings(
  lang: SupportedLangCode,
): UIStringsOptions {
  return OPTIONS_UI_MAP[lang] ?? OPTIONS_UI_MAP[DEFAULT_EXTENSION_LANG]!;
}

/** 获取 Popup 页文案 */
export function resolvePopupUIStrings(lang: SupportedLangCode): UIStringsPopup {
  return POPUP_UI_MAP[lang] ?? POPUP_UI_MAP[DEFAULT_EXTENSION_LANG]!;
}
