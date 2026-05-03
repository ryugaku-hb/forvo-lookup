import {
  ExtensionLangCode,
  STORAGE_KEYS,
  isExtensionLangCode,
} from "@/constants";

/**
 * 扩展语言变更监听器类型定义
 * @param newLang 新的语言代码
 * @param prevLang 之前的语言代码
 */
type ExtensionLangChangeListener = (
  newLang: ExtensionLangCode,
  prevLang?: ExtensionLangCode,
) => void;

/**
 * 注册 Chrome Storage 监听器，以响应插件界面语言设置的变化。 \
 * 此函数会监听 `chrome.storage.local` 中 `extensionLang` 项的变更。
 * @param onLangChange 当语言设置发生有效变更时调用的回调函数。
 * 它接收新的语言代码和可选的旧语言代码作为参数。
 * @returns 一个用于取消注册此监听器的函数。
 * @example
 * const unregister = registerExtensionLangChangeListener((newLang, prevLang) => {
 *   console.log(`Language changed from ${prevLang} to ${newLang}`);
 *   // 更新 UI 或执行其他操作...
 * });
 *
 * // 在适当的时候取消订阅
 * // unregister();
 */
export function registerExtensionLangChangeListener(
  onLangChange: ExtensionLangChangeListener,
): () => void {
  /**
   * 处理存储变更事件的函数
   */
  const storageHandler: Parameters<
    typeof chrome.storage.onChanged.addListener
  >[0] = (changes, areaName) => {
    // 只处理本地存储的变化
    if (areaName !== "local") return;

    // 从变更对象中提取语言设置的变更信息
    const langChange = changes[STORAGE_KEYS.EXTENSION_LANG_CODE];

    // 如果语言设置没有变化，直接返回
    if (!langChange) return;

    const { newValue: newLang, oldValue: prevLang } = langChange;

    // 验证新值是否为有效的扩展语言代码
    if (isExtensionLangCode(newLang)) {
      // 将旧值也进行验证，确保传递给回调的类型安全
      const validatedPrevLang = isExtensionLangCode(prevLang)
        ? prevLang
        : undefined;

      // 调用外部传入的回调函数
      onLangChange(newLang, validatedPrevLang);
    } else {
      // 如果新值无效，记录警告
      console.warn(
        `[Background] 检测到无效的扩展语言代码变更: ${String(newLang)}。已忽略。`,
      );
    }
  };

  // 向 Chrome API 注册监听器
  chrome.storage.onChanged.addListener(storageHandler);

  // 返回一个闭包函数，用于在将来移除该监听器
  return () => {
    chrome.storage.onChanged.removeListener(storageHandler);
  };
}
