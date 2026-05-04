/**
 * 插件支持的右键菜单动作列表。
 */
export const CONTEXT_MENU_ACTIONS = ["SEARCH", "WORD_PAGE"] as const;

/**
 * 右键菜单动作类型。
 *
 * 由 `CONTEXT_MENU_ACTIONS` 自动推导生成的联合类型，表示所有合法的菜单动作字符串。
 */
export type ContextMenuAction = (typeof CONTEXT_MENU_ACTIONS)[number];

/**
 * 右键菜单项的唯一标识符类型。
 */
export type ContextMenuId = `forvo_${Lowercase<ContextMenuAction>}`;

/**
 * 菜单项 ID 到动作的映射。
 */
export const MENU_ID_TO_ACTION: Record<ContextMenuId, ContextMenuAction> = {
  forvo_search: "SEARCH",
  forvo_word_page: "WORD_PAGE",
} as const;

/**
 * 动作到菜单项 ID 的映射。
 */
export const ACTION_TO_MENU_ID: Record<ContextMenuAction, ContextMenuId> = {
  SEARCH: "forvo_search",
  WORD_PAGE: "forvo_word_page",
} as const;

/**
 * 检查给定值是否为插件支持的右键菜单动作。
 *
 * @param value - 要验证的值
 * @returns 如果是有效的动作则返回 true，否则返回 false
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
 * 根据动作类型获取对应的菜单项 ID。
 *
 * @param action - 菜单动作
 * @returns 对应的菜单项 ID
 */
export function getContextMenuId(action: ContextMenuAction): ContextMenuId {
  return ACTION_TO_MENU_ID[action];
}

/**
 * 从菜单项 ID 解析出对应的动作。
 *
 * @param id - 菜单项 ID
 * @returns 对应的菜单动作，如果 ID 无效则返回 undefined
 */
export function getContextMenuAction(
  id: string,
): ContextMenuAction | undefined {
  return (MENU_ID_TO_ACTION as Record<string, ContextMenuAction>)[id];
}
