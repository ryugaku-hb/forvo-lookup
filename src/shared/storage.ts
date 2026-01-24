import {
  DEFAULT_EXTENSION_LANG,
  DEFAULT_FORVO_LANG,
  STORAGE_KEYS,
} from "@/constants";

import type { ExtensionOptions } from "./types";

/**
 * Chrome Storage 封装工具
 */
export const storage = {
  /**
   * 从 Chrome Storage 加载插件设置。
   *
   * 如果 Chrome Storage 中没有对应值，会使用默认值。
   *
   * @returns 当前插件设置对象（ExtensionOptions）
   *
   * @example
   * const options = await storage.loadOptions();
   * console.log(options.extensionLang, options.forvoPageLang);
   *
   * @example
   * // 快速获取单个字段
   * const { extensionLang } = await storage.loadOptions();
   * const { forvoPageLang } = await storage.loadOptions();
   */
  async loadOptions(): Promise<ExtensionOptions> {
    // chrome.storage.local.get(keys): Promise<{[key: string]: any;}>
    const result = await chrome.storage.local.get([
      STORAGE_KEYS.EXTENSION_LANG,
      STORAGE_KEYS.FORVO_PAGE_LANG,
    ]);

    return {
      // ?? 运算符
      // 如果存储中不存在对应值（undefined 或 null），就使用默认值
      extensionLang:
        result[STORAGE_KEYS.EXTENSION_LANG] ?? DEFAULT_EXTENSION_LANG,
      forvoPageLang: result[STORAGE_KEYS.FORVO_PAGE_LANG] ?? DEFAULT_FORVO_LANG,
    };
  },

  /**
   * 保存插件设置到 Chrome Storage
   *
   * @param options 待保存的插件设置对象（ExtensionOptions）
   *
   * @example
   * await storage.saveOptions({ extensionLang: "en", forvoPageLang: "en" });
   */
  async saveOptions(options: ExtensionOptions): Promise<void> {
    await chrome.storage.local.set(options);
  },
};
