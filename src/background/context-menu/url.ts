import {
  ContextMenuAction,
  DEFAULT_FORVO_LANG_CODE,
  ForvoLangCode,
} from "@/constants";

/**
 * 右键菜单动作到 URL 路径的映射表。
 *
 * 定义了不同菜单动作对应的 Forvo 网站路径。
 */
const actionToPath: Record<ContextMenuAction, string> = {
  SEARCH: "search", // 搜索页面路径
  WORD_PAGE: "word", // 单词页面路径
};

/**
 * 根据右键菜单动作和选中的文本生成 Forvo 页面 URL。
 *
 * 构建符合 Forvo 网站规则的完整 URL 地址。
 *
 * ### URL 规则说明
 *
 * #### 语言子域名规则
 *
 * - 英文（en）站点不使用子域名：`forvo.com`。
 * - 其他语言使用子域名：`{lang}.forvo.com`。
 *
 * #### 动作路径规则
 *
 * - "SEARCH" → `/search/{word}` - 搜索指定单词。
 * - "WORD_PAGE" → `/word/{word}` - 访问单词详情页。
 *
 * @param word - 用户选中的文本。
 * @param action - 右键菜单动作，默认使用 `"SEARCH"`。
 * @param langCode - Forvo 页面语言代码，默认使用 `DEFAULT_FORVO_LANG_CODE`。
 * @returns 拼接好的 Forvo 页面 URL。
 *
 * @example
 * buildForvoUrl("SEARCH", "hello", "en")
 * // => "https://forvo.com/search/hello"
 *
 * buildForvoUrl("WORD_PAGE", "hello", "ja")
 * // => "https://ja.forvo.com/word/hello"
 */
export function buildForvoUrl(
  word: string,
  action: ContextMenuAction = "SEARCH",
  langCode: ForvoLangCode = DEFAULT_FORVO_LANG_CODE,
) {
  // 验证输入参数的有效性
  if (!word || typeof word !== "string") {
    throw new Error(`❌ [ContextMenu] 无效的单词参数: ${word}`);
  }

  if (!Object.values(actionToPath).includes(actionToPath[action])) {
    throw new Error(`❌ [ContextMenu] 不支持的菜单动作: ${action}`);
  }

  // 对单词进行 URL 编码，确保特殊字符能正确传输
  const encodedWord = encodeURIComponent(word);

  // 获取对应的动作路径
  const path = actionToPath[action];

  // 根据语言代码决定域名格式
  // 英文版使用主域名，其他语言使用子域名
  const domain = langCode === "en" ? "forvo.com" : `${langCode}.forvo.com`;

  // 构建并返回完整的 URL
  return `https://${domain}/${path}/${encodedWord}`;
}
