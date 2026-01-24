import { ForvoLangCode, SupportedLangCode } from "@/constants";
import {
  getExtensionLanguages,
  getForvoPageLanguageGroups,
  LanguageGroup,
  LanguageItem,
  resolveLanguageName,
} from "@/i18n";

import { dom } from "../dom";

/**
 * 填充【插件 UI】语言选择下拉框。
 *
 * @param selected 当前选中的插件语言代码（SupportedLangCode）
 */
export function populateExtensionLangSelect(selected: SupportedLangCode) {
  dom.extensionLangSelect.innerHTML = ""; // 清空已有选项

  const options = createOptions(getExtensionLanguages(), selected); // 根据语言列表生成 <option> 元素

  options.forEach((opt) => dom.extensionLangSelect.appendChild(opt)); // 插入 DOM
}

/**
 * 填充【Forvo 页面】语言选择下拉框。
 *
 * @param selected 当前选中的 Forvo 页面语言代码（ForvoLangCode）
 */
export function populateForvoPageLangSelect(selected: ForvoLangCode) {
  dom.forvoPageLangSelect.innerHTML = ""; // 清空已有选项

  // 根据语言分组生成 <optgroup>
  const groups = createOptionGroups(
    getForvoPageLanguageGroups(),
    selected,
    (item) => resolveLanguageName(item.code) ?? item.code, // Forvo 页面显示语言名，优先使用解析后的名称
  );

  groups.forEach((group) => dom.forvoPageLangSelect.appendChild(group)); // 插入到 <select>
}

/**
 * 根据语言列表生成 <option> 元素数组。
 *
 * @template T - LanguageItem 或其子类型
 * @param items 语言列表（LanguageItem），每项必须包含 code 和 name
 * @param selected 当前选中的语言代码（SupportedLangCode | ForvoLangCode）
 * @param getDisplayName 可选函数，用于返回每个 `<option>` 的显示文本
 * @returns HTMLOptionElement 数组
 */
function createOptions<T extends LanguageItem>(
  items: T[],
  selected: SupportedLangCode | ForvoLangCode,
  getDisplayName: (item: T) => string = (item) => item.name ?? item.code,
): HTMLOptionElement[] {
  return items.map((item) => {
    const option = document.createElement("option");
    option.value = item.code; // 语言代码作为 value
    option.textContent = getDisplayName(item); // 下拉框中显示的文本
    option.selected = item.code === selected; // 设置选中状态
    return option;
  });
}

/**
 * 根据语言分组生成 <optgroup> 元素数组。
 *
 * @template T - LanguageItem 或其子类型
 * @param groups 语言分组数据
 * @param selected 当前选中的语言代码（ForvoLangCode）
 * @param getDisplayName 可选函数，用于返回每个 `<option>` 的显示文本
 * @returns HTMLOptGroupElement 数组
 */
function createOptionGroups<T extends LanguageItem>(
  groups: LanguageGroup[],
  selected: ForvoLangCode,
  getDisplayName: (item: T) => string = (item) => item.name ?? item.code,
): HTMLOptGroupElement[] {
  return groups.map((group) => {
    const optgroup = document.createElement("optgroup");
    optgroup.label = group.label; // 分组标题

    // 生成该分组下的 option
    const options = createOptions(group.items as T[], selected, getDisplayName);

    options.forEach((opt) => optgroup.appendChild(opt));
    return optgroup;
  });
}
