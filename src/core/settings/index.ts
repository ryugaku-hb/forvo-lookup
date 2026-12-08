/**
 * 设置出口。只暴露读写工具与类型，UI 细节留在 `popup/` 里。
 */
export { mergeSettingsChange } from "./merge";
export { settingsStorage } from "./storage";
export type { ExtensionOptions } from "./types";
