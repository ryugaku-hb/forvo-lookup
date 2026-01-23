import { DEFAULT_EXTENSION_LANG, SupportedLangCode } from "@/constants";
import en from "./en.json";
import ja from "./ja.json";
import ko from "./ko.json";
import th from "./th.json";
import vi from "./vi.json";
import zh from "./zh.json";

/** 右键菜单动作键 */
export type ContextMenuAction = "SEARCH" | "WORD_PAGE";

/** 单语言的菜单文案映射 */
type ContextMenuMap = Record<ContextMenuAction, string>;

/**
 * 插件支持的语言 JSON 映射表
 * - 只包含插件支持的语言（EXTENSION_SUPPORTED_LANG_CODES）
 * - Partial 是因为可能有语言暂未提供 JSON
 */
const CONTEXT_MENU_MAP: Partial<Record<SupportedLangCode, ContextMenuMap>> = {
  en,
  ja,
  zh,
  ko,
  th,
  vi,
};

/**
 * 根据语言和动作解析右键菜单标题
 * @param lang 菜单语言
 * @param action 动作键，可为 "SEARCH" 或 "WORD_PAGE"
 * @returns 对应语言的菜单标题，如果未找到则使用默认语言
 */
export function resolveContextMenuTitle(
  lang: SupportedLangCode,
  action: ContextMenuAction,
): string {
  return (
    CONTEXT_MENU_MAP[lang]?.[action] ??
    CONTEXT_MENU_MAP[DEFAULT_EXTENSION_LANG]?.[action] ??
    ""
  );
}
