/**
 * 「打开 Forvo」的客户端策略。
 *
 * 内容脚本没有 `chrome.tabs` 权限，正常走后台消息；但后台可能没响应
 * （Service Worker 未唤醒、注册失败、`tabs.create` 抛错），此时就地兜底开页。
 *
 * 依赖以参数注入，方便单测覆盖「后台应答 ok / 应答失败 / 消息抛错」三条分支。
 */
import { MESSAGE_TYPES, type ForvoLangCode } from "@/core/constants";
import { buildForvoUrl } from "@/core/forvo-url";

/** 兜底策略依赖的外部能力。 */
export interface OpenForvoDeps {
  /** 向后台发消息，对应 `chrome.runtime.sendMessage`。 */
  sendMessage: (message: unknown) => Promise<unknown>;
  /** 自己开新标签页，对应包装后的 `window.open`。 */
  openTab: (url: string) => void;
  /** 取当前设置的 Forvo 页面语言，兜底开页时用。 */
  getForvoLangCode: () => ForvoLangCode;
}

/** 最终由谁开的页：后台，还是内容脚本自己。 */
export type OpenForvoSource = "background" | "self";

/**
 * 生成「打开 Forvo」函数。
 *
 * @param deps - 外部能力，测试里换成假实现即可覆盖三条分支。
 * @returns 接收查询词、resolve 出「最终由谁开的页」的异步函数。
 * @example
 * const openForvo = createOpenForvo({
 *   sendMessage: (message) => chrome.runtime.sendMessage(message),
 *   openTab: (url) => window.open(url, "_blank", "noopener"),
 *   getForvoLangCode: () => currentOptions?.forvoPageLangCode ?? DEFAULT_FORVO_LANG_CODE,
 * });
 */
export function createOpenForvo(deps: OpenForvoDeps) {
  return async function openForvo(query: string): Promise<OpenForvoSource> {
    let openedByBackground = false;

    try {
      const response = (await deps.sendMessage({
        type: MESSAGE_TYPES.OPEN_FORVO,
        query,
      })) as { ok?: boolean } | undefined;

      // 后台明确回执 ok 才算成功；老版本后台不回包也会落到下面的兜底
      openedByBackground = response?.ok === true;
    } catch (error: unknown) {
      console.warn("[content] 后台没有响应，改为直接开页", error);
    }

    if (openedByBackground) return "background";

    deps.openTab(buildForvoUrl(query, "SEARCH", deps.getForvoLangCode()));
    return "self";
  };
}
