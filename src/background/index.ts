import { contextMenuManager } from "./context-menu/manager";

// 顶层没有 await 的地方，失败必须自己兜住，否则 Service Worker 只会留下一条未处理的 rejection。
contextMenuManager.init().catch((error: unknown) => {
  console.error("❌ [Background] 右键菜单管理器初始化失败:", error);
});
