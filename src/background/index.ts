/**
 * 后台入口（Manifest V3 Service Worker）。
 *
 * 这里做三件事，顺序不能调换：
 * 1. 同步注册右键菜单的监听；
 * 2. 同步注册内容脚本的消息监听；
 * 3. 异步按当前设置把右键菜单建出来。
 *
 * 前两件必须同步：Service Worker 随时会被浏览器回收，监听器一旦排在
 * `await` 之后注册，就可能错过唤醒它的那一次事件。
 */
import {
  initContextMenus,
  registerContextMenuListeners,
} from "./context-menu/lifecycle";
import { registerMessageListeners } from "./messages";

// 右键菜单的点击与语言变化监听
registerContextMenuListeners();

// 内容脚本请求打开 Forvo 的消息监听
registerMessageListeners();

// 顶层没有地方接住异步失败，必须自己兜住，否则 Service Worker 只会留下未处理的 rejection。
initContextMenus().catch((error: unknown) => {
  console.error("[background] 右键菜单初始化失败", error);
});
