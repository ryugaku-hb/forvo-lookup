/**
 * 弹窗入口。
 *
 * 页面逻辑都在 `popup.page.ts`，这里只负责启动并兜住初始化阶段的异常，
 * 免得弹窗打开后一片空白却没有任何提示。
 */
import { initPopupPage } from "./popup.page";

initPopupPage().catch((error: unknown) => {
  console.error("[popup] 初始化失败", error);
});
