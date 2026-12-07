/**
 * 弹窗页逻辑：它就是设置页。
 *
 * 页面状态只有一个来源——`chrome.storage.local`：
 * 打开时读一次，保存时写一次，外部改动时再读一次；
 * 只有「切换界面语言」这一种情况会先改文字做预览，但仍要按「保存」才落盘。
 */
import {
  DEFAULT_EXTENSION_LANG_CODE,
  DEFAULT_FORVO_LANG_CODE,
  type ExtensionLangCode,
  isExtensionLangCode,
  isForvoLangCode,
  STORAGE_KEYS,
} from "@/core/constants";
import {
  getExtensionLanguageItems,
  getForvoLanguageGroups,
  getOptionsStrings,
} from "@/core/i18n";
import { type ExtensionOptions, settingsStorage } from "@/core/settings";
import { translateDom } from "@/shared/dom-i18n";
import { onLocalStorageChange } from "@/shared/storage-watch";

import { dom } from "./dom";
import { renderGroupedLanguageOptions, renderLanguageOptions } from "./selects";

/** 写状态行；空字符串即清空。 */
function setStatus(
  message: string,
  tone: "success" | "error" | "none" = "none",
): void {
  dom.statusMessage.textContent = message;
  dom.statusMessage.classList.toggle("is-success", tone === "success");
  dom.statusMessage.classList.toggle("is-error", tone === "error");
}

/** 按界面语言刷新页面文案，并同步 `<html lang>`（影响字体与断行）。 */
function renderTranslations(langCode: ExtensionLangCode): void {
  document.documentElement.lang = langCode;
  translateDom(getOptionsStrings(langCode));
}

/** 重建两个下拉框，选中值取自传入设置。 */
function renderLanguageSelects(options: ExtensionOptions): void {
  const translations = getOptionsStrings(options.extensionLangCode);

  renderLanguageOptions(
    dom.extensionLangSelect,
    getExtensionLanguageItems(),
    options.extensionLangCode,
  );

  renderGroupedLanguageOptions(
    dom.forvoPageLangSelect,
    getForvoLanguageGroups({
      common: translations.commonLanguagesLabel,
      other: translations.otherLanguagesLabel,
    }),
    options.forvoPageLangCode,
  );
}

/** 把两个选中行为开关刷成传入设置的状态。 */
function renderToggles(options: ExtensionOptions): void {
  dom.showSelectionButtonCheckbox.checked = options.showSelectionButton;
  dom.jumpOnDoubleClickCheckbox.checked = options.jumpOnDoubleClick;
}

/**
 * 读取表单当前值。
 *
 * 值来自 DOM，可能是扩展更新后已不支持的旧代码，所以照样过一遍守卫、非法就退回默认值。
 * 开关只可能来自 checkbox，读出来天然是布尔值。
 */
function readOptionsFromForm(): ExtensionOptions {
  const extensionLangCode = dom.extensionLangSelect.value;
  const forvoPageLangCode = dom.forvoPageLangSelect.value;

  return {
    extensionLangCode: isExtensionLangCode(extensionLangCode)
      ? extensionLangCode
      : DEFAULT_EXTENSION_LANG_CODE,
    forvoPageLangCode: isForvoLangCode(forvoPageLangCode)
      ? forvoPageLangCode
      : DEFAULT_FORVO_LANG_CODE,
    showSelectionButton: dom.showSelectionButtonCheckbox.checked,
    jumpOnDoubleClick: dom.jumpOnDoubleClickCheckbox.checked,
  };
}

/** 从存储重读设置并刷新界面。 */
async function refreshFromStorage(): Promise<void> {
  const options = await settingsStorage.loadOptions();
  renderTranslations(options.extensionLangCode);
  renderLanguageSelects(options);
  renderToggles(options);
}

/** 保存设置，成功 / 失败都写在状态行里，不弹阻塞式 alert。 */
async function saveSettings(): Promise<void> {
  const options = readOptionsFromForm();
  // 先按「即将生效」的语言取文案，成功提示才不会还是旧语言
  const translations = getOptionsStrings(options.extensionLangCode);

  try {
    await settingsStorage.saveOptions(options);
    renderTranslations(options.extensionLangCode);
    renderLanguageSelects(options);
    setStatus(translations.saveSuccessMessage, "success");
  } catch (error: unknown) {
    console.error("[popup] 保存设置失败", error);
    setStatus(translations.saveErrorMessage, "error");
  }
}

/**
 * 初始化弹窗：加载设置、渲染文案与下拉框、绑定切换与保存。
 *
 * @example
 * // src/popup/popup.ts
 * initPopupPage().catch((error) => console.error(error));
 */
export async function initPopupPage(): Promise<void> {
  await refreshFromStorage();

  // 切界面语言时即时预览：只改文案与分组标题，落盘仍靠「保存」
  dom.extensionLangSelect.addEventListener("change", () => {
    const nextOptions = readOptionsFromForm();
    renderTranslations(nextOptions.extensionLangCode);
    renderLanguageSelects(nextOptions);
    setStatus("");
  });

  dom.saveSettingsButton.addEventListener("click", () => {
    // 事件回调不接 Promise，把失败留在 saveSettings 内部处理
    void saveSettings();
  });

  // 别的上下文改了界面语言（例如后台重建菜单）时，弹窗文案跟着刷新
  onLocalStorageChange(STORAGE_KEYS.EXTENSION_LANG_CODE, (nextValue) => {
    if (!isExtensionLangCode(nextValue)) return;
    void refreshFromStorage();
  });
}
