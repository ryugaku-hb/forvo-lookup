/**
 * 处理内容脚本发来的消息。
 *
 * 内容脚本只能读页面、不能开标签页，所以「打开 Forvo」这件事要回到后台做；
 * 消息来自任意网页环境，必须先用守卫确认是本扩展定义的那一种，再执行动作。
 *
 * 后台处理完必须回一个 `{ ok }`：内容脚本靠它判断要不要自己兜底开页。
 * Service Worker 没被唤醒、注册失败或 `tabs.create` 报错时，内容脚本仍然能开页。
 */
import { isOpenForvoMessage } from "@/core/constants";

import { openForvoPage } from "./open-forvo";

/** 后台对「打开 Forvo」的应答。 */
export interface OpenForvoResponse {
  /** 标签页是否已成功创建。 */
  ok: boolean;
}

/**
 * 注册消息监听。
 *
 * 与右键菜单一样必须在顶层同步注册，否则 Service Worker 冷启动时
 * 可能收不到唤醒它的那条消息。
 *
 * @example
 * // src/background/index.ts
 * registerMessageListeners();
 */
export function registerMessageListeners(): void {
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    // 不是本扩展的消息格式就静默忽略，不做任何副作用
    if (!isOpenForvoMessage(message)) return false;

    openForvoPage(message.query, { tab: sender.tab }).then(
      () => sendResponse({ ok: true } satisfies OpenForvoResponse),
      (error: unknown) => {
        console.error("[message] 打开 Forvo 失败", error);
        sendResponse({ ok: false } satisfies OpenForvoResponse);
      },
    );

    // 异步应答：返回 true 保持消息通道打开，等 Promise 落定后再回
    return true;
  });
}
