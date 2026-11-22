/**
 * 监听 `chrome.storage.local` 中单个键的变化。
 *
 * 只关心 `local` 区，忽略 `sync` / `managed`；其它键的变化不会触发回调。
 *
 * @returns 取消监听的函数
 *
 * @example
 * const off = onLocalStorageChange("extensionLang", (next) => {
 *   if (isExtensionLangCode(next)) render(next);
 * });
 * off();
 */
export function onLocalStorageChange(
  key: string,
  handler: (newValue: unknown, oldValue: unknown) => void,
): () => void {
  const listener: Parameters<typeof chrome.storage.onChanged.addListener>[0] = (
    changes,
    areaName,
  ) => {
    if (areaName !== "local") return;

    const change = changes[key];
    if (!change) return;

    handler(change.newValue, change.oldValue);
  };

  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}
