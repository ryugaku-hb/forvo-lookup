import { initPopupPage } from "./popup.page";

initPopupPage().catch((error: unknown) => {
  console.error("[popup] 初始化失败", error);
});
