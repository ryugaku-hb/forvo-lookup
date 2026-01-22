export const dom = {
  extensionLangSelect: getEl<HTMLSelectElement>("extensionLangSelect"),
  forvoPageLangSelect: getEl<HTMLSelectElement>("forvoPageLangSelect"),
  saveSettingsButton: getEl<HTMLButtonElement>("saveSettingsButton"),
};

/** 安全获取 DOM 元素 */
function getEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing DOM element: #${id}`);
  return el as T;
}
