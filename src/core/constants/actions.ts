/**
 * 右键菜单动作，以及「动作 ↔ 菜单 ID」的双向映射。
 *
 * 菜单 ID 是 Chrome 回调里唯一能拿到的身份信息，所以格式固定为
 * `forvo_` + 动作小写，任何一端改动都要让另一端的测试跟着变。
 */

/** 插件支持的右键菜单动作。 */
export const CONTEXT_MENU_ACTIONS = ["SEARCH", "WORD_PAGE"] as const;

/** 菜单动作的联合类型，唯一来源是上面的 `CONTEXT_MENU_ACTIONS`。 */
export type ContextMenuAction = (typeof CONTEXT_MENU_ACTIONS)[number];

/** 菜单项 ID 统一前缀，便于从 ID 反解动作。 */
const CONTEXT_MENU_ID_PREFIX = "forvo_";

/** 菜单项 ID 的模板字面量类型，必须与 `getContextMenuId` 的拼接规则一致。 */
export type ContextMenuId = `forvo_${Lowercase<ContextMenuAction>}`;

/**
 * 判断任意值是否为合法的菜单动作。
 *
 * @param value - 任意值，可能来自存储或 Chrome 回调，不能假定已经是字符串。
 * @returns 为 true 时把类型收窄为 `ContextMenuAction`。
 * @example
 * isContextMenuAction("SEARCH"); // true
 * isContextMenuAction("search"); // false
 */
export function isContextMenuAction(
  value: unknown,
): value is ContextMenuAction {
  return (
    typeof value === "string" &&
    CONTEXT_MENU_ACTIONS.includes(value as ContextMenuAction)
  );
}

/**
 * 由动作生成菜单项 ID。
 *
 * @param action - 右键菜单动作。
 * @returns 形如 `forvo_word_page` 的菜单项 ID。
 * @example
 * getContextMenuId("WORD_PAGE"); // "forvo_word_page"
 */
export function getContextMenuId(action: ContextMenuAction): ContextMenuId {
  return `${CONTEXT_MENU_ID_PREFIX}${action.toLowerCase()}` as ContextMenuId;
}

/**
 * 由菜单项 ID 反解动作，非法 ID 返回 `undefined`。
 *
 * @param menuId - 菜单项 ID，来自 `chrome.contextMenus.onClicked` 回调。
 * @returns 对应的动作；前缀不匹配或动作未知时为 `undefined`。
 * @example
 * getContextMenuAction("forvo_search"); // "SEARCH"
 * getContextMenuAction("forvo_unknown"); // undefined
 */
export function getContextMenuAction(
  menuId: string,
): ContextMenuAction | undefined {
  if (!menuId.startsWith(CONTEXT_MENU_ID_PREFIX)) return undefined;

  const action = menuId.slice(CONTEXT_MENU_ID_PREFIX.length).toUpperCase();
  return isContextMenuAction(action) ? action : undefined;
}
