/** 安全获取页面元素，缺失时直接抛错，避免后续静默失败。 */
function getEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`缺少 DOM 元素：#${id}`);
  return el as T;
}

/** 弹窗（设置页）用到的元素集中管理。 */
export const dom = {
  extensionLangSelect: getEl<HTMLSelectElement>("extensionLangSelect"),
  forvoPageLangSelect: getEl<HTMLSelectElement>("forvoPageLangSelect"),
  saveSettingsButton: getEl<HTMLButtonElement>("saveSettingsButton"),
  statusMessage: getEl<HTMLParagraphElement>("statusMessage"),
} as const;
