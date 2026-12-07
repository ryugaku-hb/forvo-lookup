import {
  CONTEXT_MENU_ACTIONS,
  DEFAULT_FORVO_LANG_CODE,
  isContextMenuAction,
  type ContextMenuAction,
  type ForvoLangCode,
} from "@/core/constants";

/** 菜单动作到 Forvo 路径的映射。 */
const ACTION_PATHS: Record<ContextMenuAction, string> = {
  SEARCH: "search",
  WORD_PAGE: "word",
};

/**
 * 生成 Forvo 页面链接。
 *
 * 英文站不使用子域名，走 `forvo.com`；其它语言走 `{lang}.forvo.com`。
 * 选中文本会做 URL 编码，动作与文本非法时直接抛错。
 *
 * @example
 * buildForvoUrl("hello", "SEARCH", "en"); // "https://forvo.com/search/hello"
 * buildForvoUrl("hello", "WORD_PAGE", "ja"); // "https://ja.forvo.com/word/hello"
 */
export function buildForvoUrl(
  word: string,
  action: ContextMenuAction = CONTEXT_MENU_ACTIONS[0],
  langCode: ForvoLangCode = DEFAULT_FORVO_LANG_CODE,
): string {
  if (typeof word !== "string" || !word.trim()) {
    throw new Error(`无效的单词参数: ${String(word)}`);
  }

  if (!isContextMenuAction(action)) {
    throw new Error(`不支持的菜单动作: ${String(action)}`);
  }

  const domain = langCode === "en" ? "forvo.com" : `${langCode}.forvo.com`;
  return `https://${domain}/${ACTION_PATHS[action]}/${encodeURIComponent(word)}`;
}
