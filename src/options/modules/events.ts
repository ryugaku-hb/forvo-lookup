import { ExtensionLangCode, ForvoLangCode } from "@/constants";
import { getOptionsStrings } from "@/features/i18n";
import type { ExtensionOptions } from "@/features/options";
import { optionsStorage } from "@/features/options";

import { applyOptionsUILocalization } from "../ui/localize";
import { dom } from "./dom";

/**
 * 绑定 Options 页交互事件。
 */
export function bindEvents() {
  dom.extensionLangSelect.addEventListener("change", handleExtensionLangChange);
  dom.saveSettingsButton.addEventListener("click", handleSaveSettings);
}

/**
 * 处理 UI 语言改变事件。
 *
 * 当插件 UI 语言选择改变时，立即更新页面文案。
 */
function handleExtensionLangChange() {
  const selectedLang = dom.extensionLangSelect.value as ExtensionLangCode;
  applyOptionsUILocalization(selectedLang);
}

/**
 * 处理保存设置按钮点击事件。
 *
 * 点击保存按钮时，将用户设置保存到 Chrome Storage 并显示成功提示。
 */
async function handleSaveSettings() {
  const options: ExtensionOptions = {
    extensionLangCode: dom.extensionLangSelect.value as ExtensionLangCode,
    forvoPageLangCode: dom.forvoPageLangSelect.value as ForvoLangCode,
  };

  // 保存到 Chrome Storage
  await optionsStorage.saveOptions(options);

  // 提示文本
  const { saveSuccessMessage } = getOptionsStrings(options.extensionLangCode);
  alert(saveSuccessMessage ?? "设置已保存");
}
