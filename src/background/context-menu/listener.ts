import {
  ExtensionLangCode,
  STORAGE_KEYS,
  isExtensionLangCode,
} from "@/constants";

/**
 * 扩展语言变更监听器类型定义。
 *
 * @param newLang - 变更后的新语言代码。
 * @param prevLang - 变更前的旧语言代码（如果是首次设置可能不存在）。
 */
type ExtensionLangChangeListener = (
  newLang: ExtensionLangCode,
  prevLang?: ExtensionLangCode,
) => void;

/**
 * 注册 Chrome Storage 监听器，以响应插件界面语言设置的变化。
 *
 * 此函数会监听 `chrome.storage.local` 中 `extensionLang` 项的变更。
 *
 * @param onLangChange - 当语言设置发生有效变更时调用的回调函数。
 * @returns 一个用于取消注册此监听器的清理函数。
 *
 * @example
 * const unregister = registerExtensionLangChangeListener((newLang, prevLang) => {
 *   console.log(`界面语言从 ${prevLang} 切换到了 ${newLang}`);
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
   * 内部存储变更处理函数。
   *
   * 使用 `Parameters` 工具类型提取 `chrome.storage.onChanged.addListener` 的参数类型。
   */
  const storageHandler: Parameters<
    typeof chrome.storage.onChanged.addListener
  >[0] = (changes, areaName) => {
    // 过滤作用域：只处理本地存储 (local) 的变化，忽略 sync 或 managed
    if (areaName !== "local") return;

    // 提取特定键的变更对象
    // 如果 changes 中不包含目标键，直接跳过
    const langChange = changes[STORAGE_KEYS.EXTENSION_LANG_CODE];
    if (!langChange) return;

    // 解构新旧值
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
        `⚠️ [ContextMenu] 检测到无效的扩展语言代码变更: ${String(newLang)}。已忽略。`,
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
