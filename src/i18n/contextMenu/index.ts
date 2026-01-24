import { DEFAULT_EXTENSION_LANG, SupportedLangCode } from "@/constants";

import en from "./en.json";
import ja from "./ja.json";
import ko from "./ko.json";
import th from "./th.json";
import vi from "./vi.json";
import zh from "./zh.json";

/** 插件支持的右键菜单动作列表 */
export const CONTEXT_MENU_ACTIONS = ["SEARCH", "WORD_PAGE"] as const;
/** 右键菜单动作类型（由 `CONTEXT_MENU_ACTIONS` 自动推导） */
export type ContextMenuAction = (typeof CONTEXT_MENU_ACTIONS)[number];

/** 单语言的菜单文案映射 */
type ContextMenuMap = Record<ContextMenuAction, string>;

/**
 * 插件支持的右键菜单文案映射表。
 *
 * 结构说明：
 * - Key: 插件界面语言代码（SupportedLangCode）
 * - Value: 该语言下的菜单文案映射（ContextMenuMap）
 *
 * 注意：
 * - 使用 `Partial` 是因为可能有些支持的语言暂未提供对应的 JSON 文件，
 *   这样即使某些语言缺失，也不会报类型错误。
 */
const CONTEXT_MENU_MAP: Partial<Record<SupportedLangCode, ContextMenuMap>> = {
  en,
  ja,
  ko,
  th,
  vi,
  zh,
};

/**
 * 根据语言和动作解析右键菜单标题。
 * @param lang 菜单语言（SupportedLangCode），默认使用 `DEFAULT_EXTENSION_LANG`
 * @param action 动作键（ContextMenuAction），可为 "SEARCH" 或 "WORD_PAGE"
 * @returns 对应语言的菜单标题，如果未找到则使用默认语言
 */
export function resolveContextMenuTitle(
  lang: SupportedLangCode = DEFAULT_EXTENSION_LANG,
  action: ContextMenuAction,
): string {
  return CONTEXT_MENU_MAP[lang]?.[action] ?? "UNKNOWN";
}
