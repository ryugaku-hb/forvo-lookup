import {
  ContextMenuAction,
  DEFAULT_EXTENSION_LANG_CODE,
  ExtensionLangCode,
} from "@/constants";

// 导入各语言的 JSON 文件
import en from "./locales/context-menu/en.json";
import ja from "./locales/context-menu/ja.json";
import ko from "./locales/context-menu/ko.json";
import th from "./locales/context-menu/th.json";
import vi from "./locales/context-menu/vi.json";
import zh from "./locales/context-menu/zh.json";

/** 单语言的菜单文案映射。 */
type ContextMenuMap = Record<ContextMenuAction, string>;

/**
 * 插件支持的右键菜单文案映射表。
 *
 * 结构说明：
 * - Key: 插件界面语言代码
 * - Value: 该语言下的菜单文案映射
 *
 * ⚠️ 使用 `Partial` 是因为可能有些支持的语言暂未提供对应的 JSON 文件，这样即使某些语言缺失，也不会报类型错误。
 */
const CONTEXT_MENU_MAP: Partial<Record<ExtensionLangCode, ContextMenuMap>> = {
  en,
  ja,
  ko,
  th,
  vi,
  zh,
};

/**
 * 根据语言和动作解析右键菜单标题。
 * 
 * @param langCode - 菜单语言，默认使用 `DEFAULT_EXTENSION_LANG_CODE`。
 * @param action - 动作键，类型为 `ContextMenuAction`。
 * @returns 对应语言的菜单标题，如果未找到则返回 `"UNKNOWN"`。
 */
export function getContextMenuTitle(
  langCode: ExtensionLangCode = DEFAULT_EXTENSION_LANG_CODE,
  action: ContextMenuAction,
): string {
  return CONTEXT_MENU_MAP[langCode]?.[action] ?? "UNKNOWN";
}
