import type { LanguageGroup, LanguageItem } from "@/core/constants";

/** 往容器里追加一组 `<option>`。 */
function appendOptions(
  parent: HTMLElement,
  items: readonly LanguageItem[],
): void {
  const fragment = document.createDocumentFragment();

  for (const item of items) {
    const option = document.createElement("option");
    option.value = item.code;
    option.textContent = item.name;
    fragment.append(option);
  }

  parent.append(fragment);
}

/**
 * 让下拉框选中指定语言。
 *
 * 不用 `option.selected = true`：在游离节点上设置选中态、插入后再读取，
 * 各浏览器与 happy-dom 的表现不一致，实测会把 `zh` 落到 `ja`。
 * 插入完成后直接赋 `select.value` 才确定。
 */
function selectByValue(select: HTMLSelectElement, code: string): void {
  const hasOption = Array.from(select.options).some(
    (option) => option.value === code,
  );
  if (hasOption) select.value = code;
}

/** 用平铺列表重建下拉框。 */
export function renderOptions(
  select: HTMLSelectElement,
  items: readonly LanguageItem[],
  selectedCode: string,
): void {
  select.replaceChildren();
  appendOptions(select, items);
  selectByValue(select, selectedCode);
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
    appendOptions(optgroup, group.items);
    fragment.append(optgroup);
  }

  select.replaceChildren(fragment);
  selectByValue(select, selectedCode);
}
