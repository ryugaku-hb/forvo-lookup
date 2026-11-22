import { initOptionsPage } from "./options.page";

initOptionsPage().catch((error: unknown) => {
  console.error("[options] 初始化失败", error);
});
