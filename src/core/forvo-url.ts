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
 * @param hostname - 小写化的主机名，例如 `ja.forvo.com`。
 * @returns 命中 Forvo 主域或其任意子域时为 true。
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
 * 它只负责拼地址：`WORD_PAGE` 是否适合当前查询（详情页不认短语）由调用方判断。
 *
 * @param query - 已归一化的查询词；这里不区分单词与短语，空格会被编码进路径。
 * @param menuAction - 要打开的页面类型，默认搜索页。
 * @param forvoLangCode - Forvo 页面语言，决定子域名，默认跟随产品默认语言。
 * @returns 可直接交给 `chrome.tabs.create` 的完整 URL。
 * @throws `query` 不是非空字符串，或 `menuAction` 不在已知动作里时抛出，避免拼出必然 404 的链接。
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
