import { EXTENSION_SUPPORTED_LANG_CODES } from "@/constants/extension-langs";
import { ALL_LANGUAGES, LanguageItem } from "@/constants/language-items";

/**
 * 扩展界面语言服务。
 *
 * 提供扩展界面相关语言数据的操作方法。
 */
export class ExtensionLanguageService {
  /**
   * 获取插件界面下拉菜单可选的语言列表。
   *
   * 仅包含插件 UI 本身支持的语言。
   *
   * @returns 插件支持的语言项数组。
   * 每项包含语言代码 `code` 和语言名称 `name`。
   * 如果某个 `code` 在 `ALL_LANGUAGES` 中找不到对应的 `name`，
   * 则会以 `code` 作为 `name` 返回。
   */
  static getSupportedLanguages(): LanguageItem[] {
    // 遍历插件支持的语言列表
    // map((element, index, array) => {}):
    // 对数组中每个元素执行一个函数，把函数返回值组成一个新的数组返回
    return EXTENSION_SUPPORTED_LANG_CODES.map((code) => {
      // 在 ALL_LANGUAGES 中查找对应 LanguageItem
      // find((element, index, array) => {}):
      // 用于查找第一个匹配元素，回调函数返回 true 表示匹配，如果遍历完都没找到则返回 undefined
      const found = ALL_LANGUAGES.find((item) => item.code === code);
      return found ?? { code, name: code }; // 如果没找到名称就用 code
    });
  }
}
