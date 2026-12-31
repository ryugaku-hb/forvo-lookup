/**
 * 内容脚本与后台之间的消息协议。
 *
 * 内容脚本没有 `chrome.tabs` 权限，开标签页、读设置都得交给后台，
 * 所以这里定义唯一的消息类型，并配一个守卫，后台不信任任何未校验的消息。
 */

/** 消息类型常量，避免两端各写一遍字符串。 */
export const MESSAGE_TYPES = {
  /** 内容脚本请求打开 Forvo。 */
  OPEN_FORVO: "forvo-lookup:open-forvo",
} as const;

/** 内容脚本发来的「打开 Forvo」消息。 */
export interface OpenForvoMessage {
  type: typeof MESSAGE_TYPES.OPEN_FORVO;
  /** 要查询的文本，已由内容脚本裁剪空白。 */
  query: string;
}

/**
 * 判断任意值是否为「打开 Forvo」消息。
 *
 * @param value - 任意值，消息来自任意网页环境，不能信任其结构。
 * @returns 为 true 时把类型收窄为 `OpenForvoMessage`，后台才敢取 `query`。
 * @example
 * isOpenForvoMessage({ type: MESSAGE_TYPES.OPEN_FORVO, query: "hello" }); // true
 */
export function isOpenForvoMessage(value: unknown): value is OpenForvoMessage {
  if (typeof value !== "object" || value === null) return false;

  const candidate = value as { type?: unknown; query?: unknown };
  return (
    candidate.type === MESSAGE_TYPES.OPEN_FORVO &&
    typeof candidate.query === "string" &&
    candidate.query.trim() !== ""
  );
}
