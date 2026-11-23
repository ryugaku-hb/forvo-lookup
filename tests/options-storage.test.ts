import { afterEach, describe, expect, it, vi } from "vitest";

import { STORAGE_KEYS } from "@/core/constants";
import { settingsStorage } from "@/core/settings";

/**
 * 构造一个最小可用的 `chrome.storage.local` 桩。
 *
 * @param store - 初始存储内容。
 * @returns 记录调用参数的 get/set 桩与底层 store。
 */
function stubChromeStorage(store: Record<string, unknown> = {}) {
  const get = vi.fn(async (keys: readonly string[]) => {
    const result: Record<string, unknown> = {};
    for (const key of keys) {
      if (key in store) result[key] = store[key];
    }
    return result;
  });
  const set = vi.fn(async (data: Record<string, unknown>) => {
    Object.assign(store, data);
  });

  vi.stubGlobal("chrome", {
    storage: { local: { get, set } },
  });

  return { get, set, store };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("settingsStorage.loadOptions", () => {
  it("存储为空时回退到默认值（简体中文）", async () => {
    stubChromeStorage();

    await expect(settingsStorage.loadOptions()).resolves.toEqual({
      extensionLangCode: "zh",
      forvoPageLangCode: "zh",
    });
  });

  it("读取已保存的配置", async () => {
    stubChromeStorage({
      [STORAGE_KEYS.EXTENSION_LANG_CODE]: "ja",
      [STORAGE_KEYS.FORVO_PAGE_LANG_CODE]: "ko",
    });

    await expect(settingsStorage.loadOptions()).resolves.toEqual({
      extensionLangCode: "ja",
      forvoPageLangCode: "ko",
    });
  });

  it("只请求两个配置键", async () => {
    const { get } = stubChromeStorage();

    await settingsStorage.loadOptions();

    expect(get).toHaveBeenCalledWith([
      STORAGE_KEYS.EXTENSION_LANG_CODE,
      STORAGE_KEYS.FORVO_PAGE_LANG_CODE,
    ]);
  });
});

describe("settingsStorage.saveOptions", () => {
  it("按常量定义的键名写入两项配置", async () => {
    const { set } = stubChromeStorage();

    await settingsStorage.saveOptions({
      extensionLangCode: "th",
      forvoPageLangCode: "vi",
    });

    expect(set).toHaveBeenCalledWith({
      [STORAGE_KEYS.EXTENSION_LANG_CODE]: "th",
      [STORAGE_KEYS.FORVO_PAGE_LANG_CODE]: "vi",
    });
  });

  it("写入失败时把错误抛给调用方", async () => {
    stubChromeStorage();
    const set = vi.fn(async () => {
      throw new Error("quota exceeded");
    });
    vi.stubGlobal("chrome", { storage: { local: { get: vi.fn(), set } } });

    await expect(
      settingsStorage.saveOptions({
        extensionLangCode: "en",
        forvoPageLangCode: "zh",
      }),
    ).rejects.toThrow("quota exceeded");
  });
});
