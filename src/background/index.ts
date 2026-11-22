import { initContextMenus } from "./context-menu/lifecycle";

// 顶层没有地方接住异步失败，必须自己兜住，否则 Service Worker 只会留下未处理的 rejection。
initContextMenus().catch((error: unknown) => {
  console.error("[background] 右键菜单初始化失败", error);
});
