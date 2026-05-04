import {
  DEFAULT_EXTENSION_LANG_CODE,
  DEFAULT_FORVO_LANG_CODE,
  STORAGE_KEYS,
} from "@/constants";

import type { ExtensionOptions } from "./types";

/**
 * 插件设置存储工具。
 *
 * 专门负责 `ExtensionOptions` 的持久化操作。
 * 封装了 `chrome.storage.local` 的读写逻辑，提供类型安全的配置管理。
 */
export const optionsStorage = {
  /**
   * 从 Chrome Storage 加载插件设置。
   *
   * 读取存储中的配置项，若某项不存在则回退到默认值。
   * 这确保了调用方始终获得一个完整的 `ExtensionOptions` 对象，无需处理 `undefined`。
   *
   * @returns 包含完整配置项的 Promise
   *
   * @example
   * // 获取完整配置对象
   * const options = await optionsStorage.loadOptions();
   * console.log(options.extensionLangCode);
   *
   * @example
   * // 解构获取单个字段
   * const { forvoPageLangCode } = await optionsStorage.loadOptions();
   */
  async loadOptions(): Promise<ExtensionOptions> {
    // 定义需要读取的键数组
    // 这样做的好处是：如果未来增加了新配置，只需在这里添加键，下面的解构会自动处理
    const keysToGet = [
      STORAGE_KEYS.EXTENSION_LANG_CODE,
      STORAGE_KEYS.FORVO_PAGE_LANG_CODE,
    ] as const;

    // 仅读取需要的键，避免不必要的 IO
    const result = await chrome.storage.local.get(keysToGet);

    return {
      // 使用空值合并运算符（??）
      // 当 Storage 中不存在对应值（undefined 或 null）时，使用预定义的默认值
      extensionLangCode:
        result[STORAGE_KEYS.EXTENSION_LANG_CODE] ?? DEFAULT_EXTENSION_LANG_CODE,
      forvoPageLangCode:
        result[STORAGE_KEYS.FORVO_PAGE_LANG_CODE] ?? DEFAULT_FORVO_LANG_CODE,
    };
  },

  /**
   * 保存插件设置到 Chrome Storage。
   *
   * 将用户的偏好设置持久化。此方法会覆盖现有的配置值。
   *
   * @param options - 待保存的设置对象。
   * @returns 一个空的 Promise，表示操作完成。
   * 
   * @example
   * await optionsStorage.saveOptions({
   *   extensionLangCode: "ja",
   *   forvoPageLangCode: "en",
   * });
   */
  async saveOptions(options: ExtensionOptions): Promise<void> {
    // 构建存储对象
    // 使用计算属性名确保键名与常量定义严格一致
    const dataToSave = {
      [STORAGE_KEYS.EXTENSION_LANG_CODE]: options.extensionLangCode,
      [STORAGE_KEYS.FORVO_PAGE_LANG_CODE]: options.forvoPageLangCode,
    };
    await chrome.storage.local.set(dataToSave);
  },
};
