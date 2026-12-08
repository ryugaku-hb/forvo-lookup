/**
 * 弹窗页的元素引用。
 *
 * 集中在一处取元素，任何一个 `id` 写错都会在模块加载阶段直接抛错，
 * 而不是等到用户点下按钮才发现没有反应。
 */

/** 按 `id` 取元素；缺失时抛错，把问题暴露在初始化阶段。 */
function requireElementById<T extends HTMLElement>(elementId: string): T {
  const element = document.getElementById(elementId);
  if (!element) throw new Error(`缺少 DOM 元素：#${elementId}`);
  return element as T;
}

/** 弹窗（设置页）用到的元素集中管理，类型一次写对，调用方不用再断言。 */
export const dom = {
  extensionLangSelect: requireElementById<HTMLSelectElement>(
    "extensionLangSelect",
  ),
  forvoPageLangSelect: requireElementById<HTMLSelectElement>(
    "forvoPageLangSelect",
  ),
  showSelectionButtonCheckbox: requireElementById<HTMLInputElement>(
    "showSelectionButtonCheckbox",
  ),
  jumpOnDoubleClickCheckbox: requireElementById<HTMLInputElement>(
    "jumpOnDoubleClickCheckbox",
  ),
  themeSwatches: requireElementById<HTMLDivElement>("themeSwatches"),
  saveSettingsButton:
    requireElementById<HTMLButtonElement>("saveSettingsButton"),
  statusMessage: requireElementById<HTMLParagraphElement>("statusMessage"),
  versionLabel: requireElementById<HTMLParagraphElement>("versionLabel"),
} as const;
