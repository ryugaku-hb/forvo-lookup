/**
 * 用文案表替换页面中所有 `[data-i18n]` 元素的文本。
 *
 * HTML 里写 `data-i18n="saveButton"`，这里按同名 key 取文案；取不到就保留原样。
 *
 * @example
 * translateDom(getOptionsStrings("zh"));
 */
export function translateDom(
  strings: Record<string, string>,
  root: ParentNode = document,
): void {
  root.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n;
    const text = key ? strings[key] : undefined;
    if (text) el.textContent = text;
  });
}
