import {
  ExtensionLangCode,
  ForvoLangCode,
  LanguageGroup,
  LanguageItem,
} from "@/constants";
import {
  ExtensionLanguageService,
  ForvoLanguageService,
} from "@/features/i18n";

import { dom } from "../modules/dom";

/**
 * 填充【插件界面语言】的下拉框。
 *
 * 根据当前选中的插件语言代码，生成并注入 `<option>` 元素。
 * 每次调用都会重新构建下拉框内容。
 *
 * @param selectedCode - 当前选中的插件语言代码
 */
export function renderExtensionLangSelect(
  selectedCode: ExtensionLangCode,
): void {
  try {
    // 清空已有选项，避免重复渲染
    dom.extensionLangSelect.innerHTML = "";

    // 根据插件支持的语言列表生成 option 元素
    const options = createOptions(
      ExtensionLanguageService.getSupportedLanguages(),
      selectedCode,
    );

    // 将生成的 option 插入到 select 中
    options.forEach((opt) => dom.extensionLangSelect.appendChild(opt));
  } catch (error) {
    console.error("插件语言下拉框填充失败:", error);
    throw new Error("插件语言下拉框填充失败");
  }
}

/**
 * 填充【Forvo 打开页面语言】的下拉框。
 *
 * 使用语言分组数据生成 `<optgroup>` + `<option>` 结构，
 * 并根据当前选中的语言设置选中状态。
 *
 * @param selectedCode - 当前选中的 Forvo 页面语言代码
 */
export function renderForvoPageLangSelect(selectedCode: ForvoLangCode): void {
  try {
    // 清空已有选项
    dom.forvoPageLangSelect.innerHTML = "";

    // 生成带分组的 option，Forvo 页面显示解析后的语言名称
    const groups = createOptionGroups(
      ForvoLanguageService.getLanguageGroups(),
      selectedCode,
      (item: LanguageItem) =>
        ForvoLanguageService.getLanguageName(item.code) ?? item.code,
    );

    // 将生成的 optgroup 插入到 select 中
    groups.forEach((group) => dom.forvoPageLangSelect.appendChild(group));
  } catch (error) {
    console.error("Forvo 页面语言下拉框填充失败:", error);
    throw new Error("Forvo 页面语言下拉框填充失败");
  }
}

/**
 * 根据语言列表生成 `<option>` 元素数组。
 *
 * @template T - `LanguageItem` 或其子类型。
 * @param items - 语言列表，每项必须包含 `code` 和 `name`。
 * @param selectedCode - 当前选中的语言代码。
 * @param getOptionText - 自定义显示文本的函数，用于返回每个 `<option>` 的显示文本。
 * @returns HTMLOptionElement 数组。
 */
function createOptions<T extends LanguageItem>(
  items: T[],
  selectedCode: ExtensionLangCode | ForvoLangCode,
  getOptionText: (item: T) => string = (item) => item.name ?? item.code,
): HTMLOptionElement[] {
  return items.map((item) => {
    const option = document.createElement("option");

    option.value = item.code; // 语言代码作为 value
    option.textContent = getOptionText(item); // 下拉框中显示的文本
    option.selected = item.code === selectedCode; // 设置选中状态
    return option;
  });
}

/**
 * 根据语言分组生成 <optgroup> 元素数组。
 *
 * @template T - LanguageItem 或其子类型。
 * @param groups - 语言分组数据。
 * @param selectedCode - 当前选中的语言代码。
 * @param getOptionText - 自定义显示文本的函数，用于返回每个 `<option>` 的显示文本。
 * @returns HTMLOptGroupElement 数组。
 */
function createOptionGroups<T extends LanguageItem>(
  groups: LanguageGroup[],
  selectedCode: ForvoLangCode,
  getOptionText: (item: T) => string = (item) => item.name ?? item.code,
): HTMLOptGroupElement[] {
  return groups.map((group) => {
    const optgroup = document.createElement("optgroup");
    optgroup.label = group.label; // 分组标题

    // 生成该分组下的 option
    const options = createOptions(
      group.items as T[],
      selectedCode,
      getOptionText,
    );

    options.forEach((opt) => optgroup.appendChild(opt));
    return optgroup;
  });
}
