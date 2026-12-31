/**
 * `storage.onChanged` 单键订阅：过滤范围、新旧值传递与注销。
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { onLocalStorageChange } from "@/shared/storage-watch";

/** `chrome.storage.onChanged` 的监听器形状，与 @types/chrome 保持一致。 */
type StorageListener = (
  changes: Record<string, chrome.storage.StorageChange>,
  areaName: string,
) => void;

/** 打桩 `chrome.storage.onChanged`，并暴露手动触发与已注册的监听器。 */
function stubChrome() {
  const listeners: StorageListener[] = [];
  const addListener = vi.fn((listener: StorageListener) => {
    listeners.push(listener);
  });
  const removeListener = vi.fn((listener: StorageListener) => {
    const index = listeners.indexOf(listener);
    if (index >= 0) listeners.splice(index, 1);
  });

  vi.stubGlobal("chrome", {
    storage: { onChanged: { addListener, removeListener } },
  });

  return {
    listeners,
    addListener,
    removeListener,
    /** 模拟一次 storage 变化事件。 */
    emit(
      changes: Record<string, chrome.storage.StorageChange>,
      areaName = "local",
    ) {
      for (const listener of [...listeners]) listener(changes, areaName);
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("onLocalStorageChange", () => {
  it("目标键变化时把新旧值交给回调", () => {
    const chrome = stubChrome();
    const onChange = vi.fn();

    onLocalStorageChange("popupTheme", onChange);
    chrome.emit({ popupTheme: { newValue: "rose", oldValue: "teal" } });

    expect(onChange).toHaveBeenCalledWith("rose", "teal");
  });

  it("其它键的变化不触发回调", () => {
    const chrome = stubChrome();
    const onChange = vi.fn();

    onLocalStorageChange("popupTheme", onChange);
    chrome.emit({ extensionLang: { newValue: "ja", oldValue: "zh" } });

    expect(onChange).not.toHaveBeenCalled();
  });

  it("sync 区的同名键不触发回调", () => {
    const chrome = stubChrome();
    const onChange = vi.fn();

    onLocalStorageChange("popupTheme", onChange);
    chrome.emit({ popupTheme: { newValue: "rose" } }, "sync");

    expect(onChange).not.toHaveBeenCalled();
  });

  it("返回的函数会注销监听，之后的变化不再回调", () => {
    const chrome = stubChrome();
    const onChange = vi.fn();

    const stopWatching = onLocalStorageChange("popupTheme", onChange);
    expect(chrome.listeners).toHaveLength(1);

    stopWatching();
    chrome.emit({ popupTheme: { newValue: "rose" } });

    expect(chrome.removeListener).toHaveBeenCalledOnce();
    expect(chrome.listeners).toHaveLength(0);
    expect(onChange).not.toHaveBeenCalled();
  });
});
