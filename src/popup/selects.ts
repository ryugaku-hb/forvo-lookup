/**
 * 两个语言下拉框的渲染。
 *
 * 下拉框每次都是整体重建（`replaceChildren`）而不是增量更新：
 * 分组标题随界面语言变化，增量改反而更容易漏掉某一段。
 */
import type { LanguageGroup, LanguageItem } from "@/core/constants";

/** 把一组语言追加成 `<option>`，挂到传入的容器上（`select` 或 `optgroup`）。 */
function appendLanguageOptions(
  container: HTMLElement,
  languages: readonly LanguageItem[],
): void {
  // 先攒进 fragment 再一次性插入，避免多次触发重排
  const fragment = document.createDocumentFragment();

  for (const language of languages) {
    const optionElement = document.createElement("option");
    optionElement.value = language.code;
    optionElement.textContent = language.name;
    fragment.append(optionElement);
  }

  container.append(fragment);
}

/**
 * 让下拉框选中指定语言。
 *
 * 不用 `option.selected = true`：在游离节点上设置选中态、插入后再读取，
 * 各浏览器与 happy-dom 的表现不一致，实测会把 `zh` 落到 `ja`。
 * 插入完成后直接赋 `select.value` 才确定。
 */
function selectLanguageByCode(
  select: HTMLSelectElement,
  langCode: string,
): void {
  const hasMatchingOption = Array.from(select.options).some(
    (optionElement) => optionElement.value === langCode,
  );
  if (hasMatchingOption) select.value = langCode;
}

/**
 * 用平铺列表重建下拉框。
 *
 * @param select - 目标下拉框，内容会被整体替换。
 * @param languages - 要渲染的语言，顺序即显示顺序。
 * @param selectedCode - 需要选中的语言代码；没有对应选项时保持浏览器默认选中项。
 */
export function renderLanguageOptions(
  select: HTMLSelectElement,
  languages: readonly LanguageItem[],
  selectedCode: string,
): void {
  select.replaceChildren();
  appendLanguageOptions(select, languages);
  selectLanguageByCode(select, selectedCode);
}

/**
 * 用分组列表重建下拉框（`<optgroup>` + `<option>`）。
 *
 * @param select - 目标下拉框，内容会被整体替换。
 * @param languageGroups - 分组标题与组内语言，标题已按当前界面语言翻译好。
 * @param selectedCode - 需要选中的语言代码；没有对应选项时保持浏览器默认选中项。
 */
export function renderGroupedLanguageOptions(
  select: HTMLSelectElement,
  languageGroups: readonly LanguageGroup[],
  selectedCode: string,
): void {
  const fragment = document.createDocumentFragment();

  for (const languageGroup of languageGroups) {
    const optgroup = document.createElement("optgroup");
    optgroup.label = languageGroup.label;
    appendLanguageOptions(optgroup, languageGroup.items);
    fragment.append(optgroup);
  }

  select.replaceChildren(fragment);
  selectLanguageByCode(select, selectedCode);
}
