/**
 * DOM 元素集中管理对象。
 *
 * 统一存放 Options 页面中用到的 DOM 元素，提供类型安全的访问方式。
 */
export const dom = {
  extensionLangSelect: getEl<HTMLSelectElement>("extensionLangSelect"),
  forvoPageLangSelect: getEl<HTMLSelectElement>("forvoPageLangSelect"),
  saveSettingsButton: getEl<HTMLButtonElement>("saveSettingsButton"),
} as const;

/**
 * 安全获取 DOM 元素。
 *
 * @template T - 期望返回的 DOM 元素类型。
 *
 * @param id - 元素 ID。
 * @returns 指定类型的 DOM 元素。
 * @throws {Error} 当元素不存在时抛出错误。
 */
function getEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Missing DOM element: #${id}`);
  }
  return el as T;
}
