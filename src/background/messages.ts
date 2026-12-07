/**
 * 处理内容脚本发来的消息。
 *
 * 内容脚本只能读页面、不能开标签页，所以「打开 Forvo」这件事要回到后台做；
 * 消息来自任意网页环境，必须先用守卫确认是本扩展定义的那一种，再执行动作。
 */
import { isOpenForvoMessage } from "@/core/constants";

import { openForvoPage } from "./open-forvo";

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
  chrome.runtime.onMessage.addListener((message, sender) => {
    // 不是本扩展的消息格式就静默忽略，不做任何副作用
    if (!isOpenForvoMessage(message)) return false;

    // 打开动作是异步的，失败只记日志：内容脚本不等待返回值
    void openForvoPage(message.query, { tab: sender.tab }).catch(
      (error: unknown) => {
        console.error("[message] 打开 Forvo 失败", error);
      },
    );

    // 不需要回传结果，同步返回 false 即可
    return false;
  });
}
