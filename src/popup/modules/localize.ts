import { SupportedLangCode } from "@/constants";
import { resolvePopupUIStrings } from "@/i18n";

/**
 * 本地化 Popup 页面文本
 *
 * 遍历页面中所有带 `data-i18n` 属性的元素，
 * 将其文本内容替换为指定语言的文案。
 *
 * @param lang - (SupportedLangCode) 插件界面语言代码
 */
export function localizePopupUI(lang: SupportedLangCode) {
  // 根据语言代码获取对应的 Popup 页面文案对象
  const strings = resolvePopupUIStrings(lang);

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

// 关于 const key = el.dataset.i18n as keyof typeof strings;
//
// dataset 是浏览器提供的 API，用来获取 所有 data-* 自定义属性
// el.dataset.i18n 就是读取 HTML 中的 data-i18n 属性值
// <p data-i18n="popupTitle"></p>
// el.dataset.i18n 的值就是 "popupTitle"（类型是 string | undefined）
//
// strings 是当前语言的文案对象，例如：
// const strings = {
//   popupTitle: "Forvo Lookup",
//   settingsButton: "⚙️ Settings",
//   hintText: "Open plugin settings",
// };
//
// typeof strings 表示获取这个对象的 **类型**，即：
// {
//   popupTitle: string;
//   settingsButton: string;
//   hintText: string;
// }
//
// keyof 是 TypeScript 的操作符，表示 **对象所有属性的联合类型**
// 对上面的 strings 来说，keyof typeof strings 等价于：
// "popupTitle" | "settingsButton" | "hintText"
// 也就是说，这个类型就是文案对象中允许的 key
//
// as keyof typeof strings
// 这里使用 as 断言，把 el.dataset.i18n（原本是 string | undefined）告诉 TypeScript
// 它一定是 strings 对象的 key 类型之一
// 这样后面访问 strings[key] 时，TypeScript 不会报错
