/**
 * Forvo 链接拼接。
 *
 * 链接规则集中在这里，改域名或路径只需要动这一个文件，测试也对着它写。
 * 放在 `core/` 是因为有两个调用方：后台（右键菜单）与内容脚本（按钮兜底直接开页）。
 */
import {
  CONTEXT_MENU_ACTIONS,
  DEFAULT_FORVO_LANG_CODE,
  isContextMenuAction,
  type ContextMenuAction,
  type ForvoLangCode,
} from "@/core/constants";

/**
 * 判断某个主机名是不是 Forvo 自己的站点（含各语言子域名）。
 *
 * 用来把内容脚本从 Forvo 页面里摘出去：在 Forvo 上选中一个词，
 * 再弹一个「Forvo」按钮或两个右键菜单项，全是废动作。
 *
 * @example
 * isForvoHost("ja.forvo.com"); // true
 * isForvoHost("notforvo.com"); // false
 */
export function isForvoHost(hostname: string): boolean {
  return /(^|\.)forvo\.com$/i.test(hostname);
}

/** 菜单动作到 Forvo 路径段的映射。 */
const FORVO_PATH_BY_ACTION: Record<ContextMenuAction, string> = {
  SEARCH: "search",
  WORD_PAGE: "word",
};

/**
 * 生成 Forvo 页面链接。
 *
 * 英文站不使用子域名，走 `forvo.com`；其它语言走 `{lang}.forvo.com`。
 * 选中文本会做 URL 编码（空格、`&`、`#` 都不会破坏路径），动作与文本非法时直接抛错。
 *
 * @example
 * buildForvoUrl("hello", "SEARCH", "en"); // "https://forvo.com/search/hello"
 * buildForvoUrl("hello", "WORD_PAGE", "ja"); // "https://ja.forvo.com/word/hello"
 */
export function buildForvoUrl(
  query: string,
  menuAction: ContextMenuAction = CONTEXT_MENU_ACTIONS[0],
  forvoLangCode: ForvoLangCode = DEFAULT_FORVO_LANG_CODE,
): string {
  if (typeof query !== "string" || !query.trim()) {
    throw new Error(`无效的查询文本: ${String(query)}`);
  }

  if (!isContextMenuAction(menuAction)) {
    throw new Error(`不支持的菜单动作: ${String(menuAction)}`);
  }

  const host =
    forvoLangCode === "en" ? "forvo.com" : `${forvoLangCode}.forvo.com`;
  return `https://${host}/${FORVO_PATH_BY_ACTION[menuAction]}/${encodeURIComponent(query)}`;
}
