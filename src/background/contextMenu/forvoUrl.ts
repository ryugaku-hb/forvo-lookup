import { ForvoLangCode } from "@/constants";
import { DEFAULT_FORVO_LANG } from "@/constants";
import { ContextMenuAction } from "@/i18n";

export type ForvoUrlType = "search" | "word_page";

export interface ForvoUrlParams {
  lang: ForvoLangCode;
  word: string;
  type: ForvoUrlType;
}

/**
 * 根据语言和类型生成 Forvo URL
 * - 英文特殊处理：不使用子域名
 */
function resolveForvoUrl({ lang, word, type }: ForvoUrlParams): string {
  const encodedWord = encodeURIComponent(word);
  const domain = lang === "en" ? "forvo.com" : `${lang}.forvo.com`; // 英文站点没有子域名

  switch (type) {
    case "search":
      return `https://${domain}/search/${encodedWord}`;
    case "word_page":
      return `https://${domain}/word/${encodedWord}`;
    default:
      return `https://${domain}/search/${encodedWord}`;
  }
}

/**
 * 根据菜单动作生成 Forvo 跳转 URL
 * @param action - 菜单动作类型，例如 "SEARCH" 或 "WORD_PAGE"
 * @param query - 用户选中的文本
 * @param lang - Forvo 页面语言，可选，如果未传则使用默认语言
 * @returns 拼接好的 Forvo 页面 URL
 */
export function resolveContextMenuForvoUrl(
  action: ContextMenuAction,
  query: string,
  lang?: ForvoLangCode,
) {
  const code = lang ?? DEFAULT_FORVO_LANG;

  switch (action) {
    case "SEARCH":
      return resolveForvoUrl({ lang: code, word: query, type: "search" });
    case "WORD_PAGE":
      return resolveForvoUrl({ lang: code, word: query, type: "word_page" });
    default:
      return resolveForvoUrl({ lang: code, word: query, type: "search" });
  }
}
