import { ExtensionLangCode } from "@/constants";
import { getPopupStrings } from "@/features/i18n";

/**
 * 本地化 Popup 页面文本。
 *
 * 遍历页面中所有带 `data-i18n` 属性的元素，
 * 将其文本内容替换为指定语言的文案。
 *
 * @param lang 插件界面语言代码（SupportedLangCode）
 */
export function localizePopupUI(lang: ExtensionLangCode) {
  // 根据语言代码获取对应的 Popup 页面文案对象
  const strings = getPopupStrings(lang);

  // 遍历所有带 data-i18n 属性的元素
  document.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => {
    // 获取当前元素的 data-i18n 属性值，用作文案 key
    const key = el.dataset.i18n as keyof typeof strings;

    // 如果 key 存在且对应文案不为空，则更新元素文本
    if (key && strings[key]) {
      el.textContent = strings[key];
    }
  });
}
