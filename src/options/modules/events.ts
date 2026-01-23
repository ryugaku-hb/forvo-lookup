import { ForvoLangCode, SupportedLangCode } from "@/constants/lang";
import { resolveOptionsUIStrings } from "@/i18n";
import { dom } from "./dom";
import { storage } from "./storage";
import type { ExtensionOptions } from "./types";
import { localizeOptionsUI } from "./ui/localize";

/**
 * 绑定 Options 页交互事件
 */
export function bindEvents() {
  // 当插件 UI 语言选择改变时，立即更新页面文案
  dom.extensionLangSelect.addEventListener("change", () => {
    const selectedLang = dom.extensionLangSelect.value as SupportedLangCode;
    localizeOptionsUI(selectedLang);
  });

  // 点击保存按钮时，将用户设置保存到 storage
  dom.saveSettingsButton.addEventListener("click", async () => {
    const options: ExtensionOptions = {
      extensionLang: dom.extensionLangSelect.value as SupportedLangCode,
      forvoPageLang: dom.forvoPageLangSelect.value as ForvoLangCode,
    };

    // 保存到 Chrome Storage
    await storage.saveOptions(options);

    // 显示保存成功提示
    alert(getSaveSuccessMessage(options.extensionLang));
  });
}

/**
 * 根据指定语言获取“设置已保存”提示文本
 * @param lang 插件 UI 语言代码
 */
function getSaveSuccessMessage(lang: SupportedLangCode): string {
  const { saveSuccessMessage } = resolveOptionsUIStrings(lang);
  return saveSuccessMessage;
}
