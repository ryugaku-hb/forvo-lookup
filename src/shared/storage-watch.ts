/**
 * `chrome.storage` 变化的薄封装。
 *
 * 后台与弹窗都需要「某个键变了就做点什么」，直接把 onChanged 的原始事件
 * 摊在每个调用方会重复三件事：过滤 `local` 区、找到目标键、解包 newValue。
 * 这里统一收口，调用方只拿到自己要的那个值。
 */

/**
 * 监听 `chrome.storage.local` 中单个键的变化。
 *
 * 只关心 `local` 区，忽略 `sync` / `managed`；其它键的变化不会触发回调。
 *
 * @param storageKey - 要盯的键，通常取自 `STORAGE_KEYS`。
 * @param onChange - 该键变化时的回调，拿到未校验的新值与旧值。
 * @returns 取消监听的函数
 *
 * @example
 * const stopWatching = onLocalStorageChange("extensionLang", (nextValue) => {
 *   if (isExtensionLangCode(nextValue)) renderTranslations(nextValue);
 * });
 * stopWatching();
 */
export function onLocalStorageChange(
  storageKey: string,
  onChange: (newValue: unknown, oldValue: unknown) => void,
): () => void {
  const storageListener: Parameters<
    typeof chrome.storage.onChanged.addListener
  >[0] = (changes, areaName) => {
    if (areaName !== "local") return;

    const storageChange = changes[storageKey];
    if (!storageChange) return;

    onChange(storageChange.newValue, storageChange.oldValue);
  };

  chrome.storage.onChanged.addListener(storageListener);
  return () => chrome.storage.onChanged.removeListener(storageListener);
}
