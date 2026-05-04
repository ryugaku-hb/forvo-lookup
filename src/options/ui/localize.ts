import { ExtensionLangCode } from "@/constants";
import { getOptionsStrings } from "@/features/i18n";

/**
 * 根据指定的语言代码，本地化 Options 页面的 UI 文本。
 *
 * ### 使用说明
 *
 * 1. 在 HTML 中，为所有需要本地化的元素添加 `data-i18n` 属性，
 *    属性值为 UI 文案 JSON 对象中对应的 key。
 * 2. 调用该函数后，会遍历页面中所有带有 `data-i18n` 属性的元素，
 *    并将它们的 `textContent` 更新为指定语言的文本。
 * 
 * @param langCode - 插件界面使用的语言代码
 */
export function applyOptionsUILocalization(langCode: ExtensionLangCode) {
  try {
    // 获取指定语言对应的 UI 文案对象
    const strings = getOptionsStrings(langCode);

    // 遍历页面中所有带 data-i18n 属性的元素
    document.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => {
      // 取出元素的 data-i18n 值，用作文案对象的 key
      const key = el.dataset.i18n as keyof typeof strings;

      // 如果 key 存在且对应的文案不为空，则更新元素文本
      if (key && strings[key]) {
        el.textContent = strings[key];
      }
    });
    // forEach((element, index, array) => {}, thisArg) 对数组的每个元素执行一次指定的回调函数
    // 与 map() 返回一个新数组不同，forEach() 没有返回值
  } catch (error: unknown) {
    console.error("UI 本地化失败:", error);
    throw new Error("UI 本地化失败");
  }
}
