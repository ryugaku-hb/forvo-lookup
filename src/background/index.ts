import {
  initContextMenus,
  registerContextMenuListeners,
} from "./context-menu/lifecycle";

// 监听器必须在这里同步注册：Service Worker 冷启动被右键点击唤醒时，
// 异步注册会赶不上 Chrome 派发事件；菜单本身可以之后再建。
registerContextMenuListeners();

// 顶层没有地方接住异步失败，必须自己兜住，否则 Service Worker 只会留下未处理的 rejection。
initContextMenus().catch((error: unknown) => {
  console.error("[background] 右键菜单初始化失败", error);
});
