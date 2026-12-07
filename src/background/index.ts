/**
 * 后台入口（Manifest V3 Service Worker）。
 *
 * 这里只有两件事，顺序不能调换：
 * 1. 同步注册事件监听——Service Worker 随时会被浏览器回收，
 *    监听器一旦排在 `await` 之后注册，就可能错过唤醒它的那一次事件；
 * 2. 异步按当前设置把右键菜单建出来。
 */
import {
  initContextMenus,
  registerContextMenuListeners,
} from "./context-menu/lifecycle";

// 必须在顶层同步执行，晚于任何 await 都可能漏掉冷启动时的第一次点击。
registerContextMenuListeners();

// 顶层没有地方接住异步失败，必须自己兜住，否则 Service Worker 只会留下未处理的 rejection。
initContextMenus().catch((error: unknown) => {
  console.error("[background] 右键菜单初始化失败", error);
});
