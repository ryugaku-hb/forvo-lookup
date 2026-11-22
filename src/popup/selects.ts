import type { LanguageGroup, LanguageItem } from "@/core/constants";

/** 往容器里追加一组 `<option>`。 */
function appendOptions(
  parent: HTMLElement,
  items: readonly LanguageItem[],
  selectedCode: string,
): void {
  const fragment = document.createDocumentFragment();

  for (const item of items) {
    const option = document.createElement("option");
    option.value = item.code;
    option.textContent = item.name;
    option.selected = item.code === selectedCode;
    fragment.append(option);
  }

  parent.append(fragment);
}

/** 用平铺列表重建下拉框。 */
export function renderOptions(
  select: HTMLSelectElement,
  items: readonly LanguageItem[],
  selectedCode: string,
): void {
  select.replaceChildren();
  appendOptions(select, items, selectedCode);
}

/** 用分组列表重建下拉框（`<optgroup>` + `<option>`）。 */
export function renderOptionGroups(
  select: HTMLSelectElement,
  groups: readonly LanguageGroup[],
  selectedCode: string,
): void {
  const fragment = document.createDocumentFragment();

  for (const group of groups) {
    const optgroup = document.createElement("optgroup");
    optgroup.label = group.label;
    appendOptions(optgroup, group.items, selectedCode);
    fragment.append(optgroup);
  }

  select.replaceChildren(fragment);
}
