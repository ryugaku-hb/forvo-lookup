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
import { renderOptionGroups, renderOptions } from "./selects";

/** 写状态行；空字符串即清空。 */
function setStatus(
  message: string,
  tone: "success" | "error" | "none" = "none",
): void {
  dom.statusMessage.textContent = message;
  dom.statusMessage.classList.toggle("text-green-600", tone === "success");
  dom.statusMessage.classList.toggle("text-red-600", tone === "error");
}

/** 按界面语言刷新文案。 */
function renderText(langCode: ExtensionLangCode): void {
  document.documentElement.lang = langCode;
  translateDom(getOptionsStrings(langCode));
}

/** 重建两个下拉框，选中值取自传入设置。 */
function renderSelects(options: ExtensionOptions): void {
  const strings = getOptionsStrings(options.extensionLangCode);

  renderOptions(
    dom.extensionLangSelect,
    getExtensionLanguageItems(),
    options.extensionLangCode,
  );

  renderOptionGroups(
    dom.forvoPageLangSelect,
    getForvoLanguageGroups({
      common: strings.commonLanguagesLabel,
      other: strings.otherLanguagesLabel,
    }),
    options.forvoPageLangCode,
  );
}

/** 读取下拉框当前值，非法时退回默认值。 */
function readFormOptions(): ExtensionOptions {
  const extensionLangCode = dom.extensionLangSelect.value;
  const forvoPageLangCode = dom.forvoPageLangSelect.value;

  return {
    extensionLangCode: isExtensionLangCode(extensionLangCode)
      ? extensionLangCode
      : DEFAULT_EXTENSION_LANG_CODE,
    forvoPageLangCode: isForvoLangCode(forvoPageLangCode)
      ? forvoPageLangCode
      : DEFAULT_FORVO_LANG_CODE,
  };
}

/** 从存储重读设置并刷新界面。 */
async function refreshFromStorage(): Promise<void> {
  const options = await settingsStorage.loadOptions();
  renderText(options.extensionLangCode);
  renderSelects(options);
}

/** 保存设置，成功 / 失败都写在状态行里，不弹阻塞式 alert。 */
async function saveSettings(): Promise<void> {
  const options = readFormOptions();
  const strings = getOptionsStrings(options.extensionLangCode);

  try {
    await settingsStorage.saveOptions(options);
    renderText(options.extensionLangCode);
    renderSelects(options);
    setStatus(strings.saveSuccessMessage, "success");
  } catch (error: unknown) {
    console.error("[popup] 保存设置失败", error);
    setStatus(strings.saveErrorMessage, "error");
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
    const next = readFormOptions();
    renderText(next.extensionLangCode);
    renderSelects(next);
    setStatus("");
  });

  dom.saveSettingsButton.addEventListener("click", () => {
    void saveSettings();
  });

  // 语言设置被外部改动时（例如菜单被重建），弹窗文案跟着刷新
  onLocalStorageChange(STORAGE_KEYS.EXTENSION_LANG_CODE, (nextValue) => {
    if (!isExtensionLangCode(nextValue)) return;
    void refreshFromStorage();
  });
}
