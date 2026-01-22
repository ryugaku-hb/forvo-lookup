import { SupportedLangCode, ForvoLangCode } from "@/constants/lang";
import {
  getExtensionLanguages,
  getForvoPageLanguages,
  resolveLanguageName,
  LanguageItem,
} from "@/i18n";

import { dom } from "../dom";

/**
 * 填充插件 UI 语言选择下拉框
 * @param selected 当前选中的插件语言代码
 */
export function populateExtensionLangSelect(selected: SupportedLangCode) {
  dom.extensionLangSelect.innerHTML = ""; // 清空已有选项
  const options = createOptions(getExtensionLanguages(), selected); // 生成 option 列表
  options.forEach((opt) => dom.extensionLangSelect.appendChild(opt)); // 插入 DOM
}

/**
 * 填充 Forvo 页面语言选择下拉框
 * @param selected 当前选中的 Forvo 页面语言代码
 */
export function populateForvoPageLangSelect(selected: ForvoLangCode) {
  dom.forvoPageLangSelect.innerHTML = ""; // 清空已有选项
  const options = createOptions(
    getForvoPageLanguages(), // 获取 Forvo 支持的所有语言
    selected,
    (item) => resolveLanguageName(item.code) ?? item.code, // 获取显示文本
  );
  options.forEach((opt) => dom.forvoPageLangSelect.appendChild(opt)); // 插入 DOM
}

/**
 * 通用函数：根据语言列表生成 <option> 元素数组
 *
 * @template T - LanguageItem 或其子类型
 * @param items 语言列表，每项必须包含 code 和 name
 * @param selected 当前选中的语言代码
 * @param getDisplayName 可选函数，用于返回每个 <option> 的显示文本，默认使用 item.name
 * @returns HTMLOptionElement 数组，可直接 appendChild 到 <select>
 */
function createOptions<T extends LanguageItem>(
  items: T[],
  selected: string,
  getDisplayName: (item: T) => string = (item) => item.name ?? item.code,
): HTMLOptionElement[] {
  return items.map((item) => {
    const option = document.createElement("option");
    option.value = item.code;
    option.textContent = getDisplayName(item);
    option.selected = item.code === selected;
    return option;
  });
}
