import {
  DEFAULT_EXTENSION_LANG_CODE,
  DEFAULT_FORVO_LANG_CODE,
  isExtensionLangCode,
  isForvoLangCode,
} from "@/core/constants";
import {
  getExtensionLanguageItems,
  getForvoLanguageGroups,
  getOptionsStrings,
} from "@/core/i18n";
import { type ExtensionOptions, settingsStorage } from "@/core/settings";
import { translateDom } from "@/shared/dom-i18n";

import { dom } from "./dom";
import { renderOptionGroups, renderOptions } from "./selects";

/** 按给定设置重渲染文案与两个下拉框，已选值保持在该设置上。 */
function renderPage(options: ExtensionOptions): void {
  const strings = getOptionsStrings(options.extensionLangCode);
  document.documentElement.lang = options.extensionLangCode;

  translateDom(strings);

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

/** 保存设置并给出成功或失败反馈。 */
async function save(): Promise<void> {
  const options = readFormOptions();
  const { saveSuccessMessage, saveErrorMessage } = getOptionsStrings(
    options.extensionLangCode,
  );

  try {
    await settingsStorage.saveOptions(options);
    alert(saveSuccessMessage);
  } catch (error: unknown) {
    console.error("[options] 保存设置失败", error);
    alert(saveErrorMessage);
  }
}

/**
 * 初始化设置页：加载设置、渲染界面、绑定交互。
 *
 * @example
 * // src/options/options.ts
 * initOptionsPage().catch((error) => console.error(error));
 */
export async function initOptionsPage(): Promise<void> {
  renderPage(await settingsStorage.loadOptions());

  dom.extensionLangSelect.addEventListener("change", () => {
    renderPage(readFormOptions());
  });

  dom.saveSettingsButton.addEventListener("click", () => {
    void save();
  });
}
