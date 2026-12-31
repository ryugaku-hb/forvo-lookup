/**
 * 把文案表写进页面。
 *
 * 界面文案走自建 JSON 文案表而不是 `chrome.i18n`：`_locales` 只负责扩展名称、
 * 描述这类浏览器 UI 元数据，无法随插件内的「界面语言」设置切换。
 *
 * HTML 里只需要写占位属性（`data-i18n="saveButton"`），这里按同名 key 填内容；
 * 取不到 key 就保留原样，避免把已写好的静态文字清空。
 */

/**
 * 用文案表替换页面中所有 `[data-i18n]` 元素的文本。
 *
 * @param translations - 文案表，键名与 HTML 里的 `data-i18n` 值一一对应。
 * @param rootNode - 查找范围，默认整份文档；测试或局部刷新时可以只传一个子树。
 * @example
 * translateDom(getOptionsStrings("zh"));
 */
export function translateDom(
  translations: Record<string, string>,
  rootNode: ParentNode = document,
): void {
  rootNode.querySelectorAll<HTMLElement>("[data-i18n]").forEach((element) => {
    const translationKey = element.dataset.i18n;
    const translatedText = translationKey
      ? translations[translationKey]
      : undefined;
    if (translatedText) element.textContent = translatedText;
  });
}
