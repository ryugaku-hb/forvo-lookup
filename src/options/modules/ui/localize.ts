import { SupportedLangCode } from "@/constants";
import { resolveOptionsUIStrings } from "@/i18n";

/**
 * 根据指定语言，将 Options 页或插件 UI 的文本内容更新为对应语言。
 *
 * ### 使用说明
 *
 * 1. HTML 中所有需要本地化的元素使用 `data-i18n` 属性标记 \
 *    属性值对应 UI 文案 JSON 对象中的 key。
 * 2. 调用该函数后，会遍历页面中所有 `data-i18n` 元素，并将其 `textContent` 替换为对应语言的文本。
 *
 * @param lang - 插件界面语言代码（SupportedLangCode）
 */
export function localizeOptionsUI(lang: SupportedLangCode) {
  // 获取指定语言对应的 UI 文案对象
  const strings = resolveOptionsUIStrings(lang);

  // 遍历页面中所有带 data-i18n 属性的元素
  // .forEach((element, index, array) => {}, thisArg)
  // 对数组的每个元素执行一次指定的回调函数
  // 与 .map() 返回一个新数组不同，.forEach() 没有返回值
  document.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => {
    // 取出元素的 data-i18n 值，用作文案对象的 key
    const key = el.dataset.i18n as keyof typeof strings;

    // 如果 key 存在且对应的文案不为空，则更新元素文本
    if (key && strings[key]) {
      el.textContent = strings[key];
    }
  });
}
