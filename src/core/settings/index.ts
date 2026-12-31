/**
 * 设置出口。只暴露读写工具与类型，UI 细节留在 `popup/` 里。
 */
export { mergeSettingsChange } from "./merge";
export { settingsStorage } from "./storage";
/** 设置项的结构，弹窗、内容脚本与后台共用同一份类型。 */
export type { ExtensionOptions } from "./types";
