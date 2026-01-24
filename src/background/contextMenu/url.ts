import { DEFAULT_FORVO_LANG, ForvoLangCode } from "@/constants";
import { ContextMenuAction } from "@/i18n";

const actionToPath: Record<ContextMenuAction, string> = {
  SEARCH: "search",
  WORD_PAGE: "word",
};

/**
 * 根据右键菜单动作和选中的文本生成 Forvo 页面 URL
 *
 * ### URL 规则
 *
 * #### lang 参数
 *
 * - 英文（en）站点不使用子域名：`forvo.com`
 * - 其他语言使用子域名：`{lang}.forvo.com`
 *
 * #### action 参数
 *
 * - "SEARCH" → `/search/{word}`
 * - "WORD_PAGE" → `/word/{word}`
 *
 * @param word - 用户选中的文本
 * @param action - 右键菜单动作（ContextMenuAction），如 "SEARCH" 或 "WORD_PAGE"，默认使用 "SEARCH"
 * @param lang - Forvo 页面语言（ForvoLangCode），默认使用 `DEFAULT_FORVO_LANG`
 * @returns 拼接好的 Forvo 页面 URL
 *
 * @example
 * resolveForvoUrl("SEARCH", "hello", "en")
 * // => "https://forvo.com/search/hello"
 *
 * @example
 * resolveForvoUrl("WORD_PAGE", "hello", "ja")
 * // => "https://ja.forvo.com/word/hello"
 */
export function resolveContextMenuForvoUrl(
  word: string,
  action: ContextMenuAction = "SEARCH",
  lang: ForvoLangCode = DEFAULT_FORVO_LANG,
) {
  const encodedWord = encodeURIComponent(word);
  const path = actionToPath[action];
  const domain = lang === "en" ? "forvo.com" : `${lang}.forvo.com`;
  return `https://${domain}/${path}/${encodedWord}`;
}
