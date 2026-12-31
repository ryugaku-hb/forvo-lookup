/**
 * 打开 Forvo 的统一入口。
 *
 * 右键菜单与内容脚本都走这里，避免两处各写一遍「读设置 → 拼链接 → 开标签页」。
 */
import { type ContextMenuAction } from "@/core/constants";
import { settingsStorage } from "@/core/settings";

import { buildForvoUrl } from "@/core/forvo-url";

import { clearOpenFailure } from "./action-feedback";

/** 打开页面的上下文：用哪种菜单动作、从哪个标签页发起。 */
export interface ForvoOpenContext {
  /** 搜索页还是单词详情页，默认搜索页。 */
  action?: ContextMenuAction;

  /** 发起操作的标签页，用来把新标签页放在它右边、留在同一窗口。 */
  tab?: chrome.tabs.Tab;
}

/**
 * 按当前设置打开 Forvo。
 *
 * @param query - 待查询文本，首尾空白在这里统一裁掉，空串直接返回。
 * @param context - 打开方式与来源标签页；不传则按搜索页、不带窗口位置打开。
 * @throws 读设置失败、`buildForvoUrl` 判定参数非法、或 `chrome.tabs.create` 失败时 reject。
 * @example
 * await openForvoPage("hello", { tab });
 */
export async function openForvoPage(
  query: string,
  context: ForvoOpenContext = {},
): Promise<void> {
  // 两条入口都可能有首尾空白（右键菜单的选区、内容脚本的消息），在这里统一裁掉
  const normalizedQuery = query.trim();
  if (!normalizedQuery) return;

  // Forvo 的详情页只认单个词：`/word/hello%20world` 这样的地址并不存在，
  // 选中短语还走详情页只会落到 404。搜索页对单词与短语都有效，所以内部含空白时退回搜索。
  const requestedAction = context.action ?? "SEARCH";
  const action: ContextMenuAction =
    requestedAction === "WORD_PAGE" && /\s/u.test(normalizedQuery)
      ? "SEARCH"
      : requestedAction;

  // Forvo 页面语言只影响子域名，与界面语言无关
  const { forvoPageLangCode } = await settingsStorage.loadOptions();

  const createProperties: chrome.tabs.CreateProperties = {
    url: buildForvoUrl(normalizedQuery, action, forvoPageLangCode),
    active: true,
  };

  // 拿得到来源标签页时就贴着它开，多窗口下也不会跑错窗口
  if (context.tab?.windowId !== undefined) {
    createProperties.windowId = context.tab.windowId;
  }
  if (context.tab?.index !== undefined) {
    createProperties.index = context.tab.index + 1;
  }

  await chrome.tabs.create(createProperties);

  // 成功开页说明上一次的失败已经过去，顺手清掉图标上的感叹号
  void clearOpenFailure();
}
