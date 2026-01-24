import { ForvoLangCode, SupportedLangCode } from "@/constants";
import { resolveOptionsUIStrings } from "@/i18n";
import type { ExtensionOptions } from "@/shared";
import { storage } from "@/shared";

import { dom } from "./dom";
import { localizeOptionsUI } from "./ui/localize";

/**
 * 绑定 Options 页交互事件
 */
export function bindEvents() {
  dom.extensionLangSelect.addEventListener("change", handleExtensionLangChange);
  dom.saveSettingsButton.addEventListener("click", handleSaveSettings);
}

/**
 * 处理 UI 语言改变。
 *
 * 当插件 UI 语言选择改变时，立即更新页面文案。
 */
function handleExtensionLangChange() {
  const selectedLang = dom.extensionLangSelect.value as SupportedLangCode;
  localizeOptionsUI(selectedLang);
}

/**
 * 处理点击保存按钮。
 *
 * 点击保存按钮时，将用户设置保存到 Chrome Storage。
 */
async function handleSaveSettings() {
  const options: ExtensionOptions = {
    extensionLang: dom.extensionLangSelect.value as SupportedLangCode,
    forvoPageLang: dom.forvoPageLangSelect.value as ForvoLangCode,
  };

  // 保存到 Chrome Storage
  await storage.saveOptions(options);

  // 显示保存成功提示
  alert(getSaveSuccessMessage(options.extensionLang));
}

/**
 * 根据指定语言获取“设置已保存”提示文本。
 *
 * @param lang 插件 UI 语言代码
 */
function getSaveSuccessMessage(lang: SupportedLangCode): string {
  const { saveSuccessMessage } = resolveOptionsUIStrings(lang);
  return saveSuccessMessage;
}
