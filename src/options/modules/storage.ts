import {
  DEFAULT_EXTENSION_LANG,
  DEFAULT_FORVO_LANG,
  STORAGE_KEYS,
} from "@/constants";

import type { ExtensionOptions } from "./types";

/**
 * 封装 Chrome Storage API，支持 async/await
 *
 * 目的：
 * - 简化 chrome.storage 的使用
 * - 提供默认值处理
 * - 让调用方可以直接使用 await，而不需要回调
 */
export const storage = {
  /**
   * 加载插件设置
   * @returns 当前插件设置（ExtensionOptions），如果未设置则使用默认值
   */
  async loadOptions(): Promise<ExtensionOptions> {
    // chrome.storage.local.get(keys)
    // 返回值是一个对象 { [key: string]: any }，包含你指定的 key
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
   * 保存插件设置
   * @param options 待保存的插件设置对象
   */
  async saveOptions(options: ExtensionOptions): Promise<void> {
    // 使用 chrome.storage.sync.set 保存数据
    // await 确保保存完成再继续执行
    await chrome.storage.local.set(options);
  },
};
