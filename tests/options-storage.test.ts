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
  it("存储为空时回退到默认值（简体中文、显示按钮、双击不跳转）", async () => {
    stubChromeStorage();

    await expect(settingsStorage.loadOptions()).resolves.toEqual({
      extensionLangCode: "zh",
      forvoPageLangCode: "zh",
      showSelectionButton: true,
      jumpOnDoubleClick: false,
    });
  });

  it("读取已保存的配置", async () => {
    stubChromeStorage({
      [STORAGE_KEYS.EXTENSION_LANG_CODE]: "ja",
      [STORAGE_KEYS.FORVO_PAGE_LANG_CODE]: "ko",
      [STORAGE_KEYS.SHOW_SELECTION_BUTTON]: false,
      [STORAGE_KEYS.JUMP_ON_DOUBLE_CLICK]: true,
    });

    await expect(settingsStorage.loadOptions()).resolves.toEqual({
      extensionLangCode: "ja",
      forvoPageLangCode: "ko",
      showSelectionButton: false,
      jumpOnDoubleClick: true,
    });
  });

  it("请求全部四个配置键", async () => {
    const { get } = stubChromeStorage();

    await settingsStorage.loadOptions();

    expect(get).toHaveBeenCalledWith([
      STORAGE_KEYS.EXTENSION_LANG_CODE,
      STORAGE_KEYS.FORVO_PAGE_LANG_CODE,
      STORAGE_KEYS.SHOW_SELECTION_BUTTON,
      STORAGE_KEYS.JUMP_ON_DOUBLE_CLICK,
    ]);
  });

  it("布尔项遇到非布尔脏数据时回退默认值", async () => {
    stubChromeStorage({
      [STORAGE_KEYS.SHOW_SELECTION_BUTTON]: "false",
      [STORAGE_KEYS.JUMP_ON_DOUBLE_CLICK]: 1,
    });

    const options = await settingsStorage.loadOptions();

    expect(options.showSelectionButton).toBe(true);
    expect(options.jumpOnDoubleClick).toBe(false);
  });
});

describe("settingsStorage.saveOptions", () => {
  it("按常量定义的键名写入四项配置", async () => {
    const { set } = stubChromeStorage();

    await settingsStorage.saveOptions({
      extensionLangCode: "th",
      forvoPageLangCode: "vi",
      showSelectionButton: false,
      jumpOnDoubleClick: true,
    });

    expect(set).toHaveBeenCalledWith({
      [STORAGE_KEYS.EXTENSION_LANG_CODE]: "th",
      [STORAGE_KEYS.FORVO_PAGE_LANG_CODE]: "vi",
      [STORAGE_KEYS.SHOW_SELECTION_BUTTON]: false,
      [STORAGE_KEYS.JUMP_ON_DOUBLE_CLICK]: true,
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
        showSelectionButton: true,
        jumpOnDoubleClick: false,
      }),
    ).rejects.toThrow("quota exceeded");
  });
});
