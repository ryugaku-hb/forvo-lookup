import { ForvoLangCode } from "@/constants/forvo-langs";
import {
  ALL_LANGUAGES,
  COMMON_LANGUAGES,
  LanguageGroup,
  LanguageItem,
  OTHER_LANGUAGES,
} from "@/constants/language-items";

/**
 * Forvo 页面语言服务。
 *
 * 提供 Forvo 页面相关语言数据的操作方法。
 */
export class ForvoLanguageService {
  /**
   * 获取 Forvo 页面下拉菜单可选的语言分组列表。
   *
   * 将所有语言分为 "常用语言" 和 "其他语言" 两组，便于 UI 组件渲染。
   *
   * @returns 语言分组数组。
   * 每个分组包含分组标签 `label` 和语言项列表 `items` (类型为 `LanguageItem[]`)
   *
   * @example
   * const groups = ForvoLanguageService.getLanguageGroups();
   * // =>
   * // [
   * //   {
   * //     label: "常用语言", items: [{ code: "en", name: "English" }, { code: "ja", name: "日本語" }, ...]
   * //   },
   * //   {
   * //     label: "其他语言", items: [{ code: "ko", name: "한국어" }, ...]
   * //   }
   * // ]
   */
  static getLanguageGroups(): LanguageGroup[] {
    return [
      {
        label: "常用语言",
        items: COMMON_LANGUAGES,
      },
      {
        label: "其他语言",
        items: OTHER_LANGUAGES,
      },
    ];
  }

  /**
   * 获取 Forvo 页面下拉菜单可选的全部语言列表。
   *
   * 包含 Forvo 网站支持的所有语言。
   *
   * @returns Forvo 全部支持语言的只读数组。
   * 每项包含语言代码 `code` 和语言名称 `name`。
   */
  static getAllLanguages(): readonly LanguageItem[] {
    return ALL_LANGUAGES;
  }

  /**
   * 根据语言代码解析其对应的本地化名称。
   *
   * @param code - 语言代码
   * @returns 语言的本地化名称，未找到则返回 null
   */
  static getLanguageName(code: ForvoLangCode): string | null {
    const found = ALL_LANGUAGES.find((item) => item.code === code);
    return found?.name ?? null;
  }
}
