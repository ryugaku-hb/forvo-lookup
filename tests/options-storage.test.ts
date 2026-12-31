/**
 * 设置存储：默认值、脏数据修复、保存与读取。
 */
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
      popupTheme: "teal",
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
      popupTheme: "teal",
    });
  });

  it("请求全部五个配置键", async () => {
    const { get } = stubChromeStorage();

    await settingsStorage.loadOptions();

    expect(get).toHaveBeenCalledWith([
      STORAGE_KEYS.EXTENSION_LANG_CODE,
      STORAGE_KEYS.FORVO_PAGE_LANG_CODE,
      STORAGE_KEYS.SHOW_SELECTION_BUTTON,
      STORAGE_KEYS.JUMP_ON_DOUBLE_CLICK,
      STORAGE_KEYS.POPUP_THEME,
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

  it("主题遇到未知值时回退默认的 teal", async () => {
    stubChromeStorage({ [STORAGE_KEYS.POPUP_THEME]: "neon-pink" });

    await expect(settingsStorage.loadOptions()).resolves.toMatchObject({
      popupTheme: "teal",
    });
  });

  it("读取已保存的主题", async () => {
    stubChromeStorage({ [STORAGE_KEYS.POPUP_THEME]: "dark" });

    await expect(settingsStorage.loadOptions()).resolves.toMatchObject({
      popupTheme: "dark",
    });
  });
});

describe("settingsStorage.saveOptions", () => {
  it("按常量定义的键名写入五项配置", async () => {
    const { set } = stubChromeStorage();

    await settingsStorage.saveOptions({
      extensionLangCode: "th",
      forvoPageLangCode: "vi",
      showSelectionButton: false,
      jumpOnDoubleClick: true,
      popupTheme: "teal",
    });

    expect(set).toHaveBeenCalledWith({
      [STORAGE_KEYS.EXTENSION_LANG_CODE]: "th",
      [STORAGE_KEYS.FORVO_PAGE_LANG_CODE]: "vi",
      [STORAGE_KEYS.SHOW_SELECTION_BUTTON]: false,
      [STORAGE_KEYS.JUMP_ON_DOUBLE_CLICK]: true,
      [STORAGE_KEYS.POPUP_THEME]: "teal",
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
        popupTheme: "teal",
      }),
    ).rejects.toThrow("quota exceeded");
  });
});

describe("settingsStorage.savePopupTheme", () => {
  it("只写主题一个键，不动其它配置", async () => {
    const { set } = stubChromeStorage();

    await settingsStorage.savePopupTheme("violet");

    expect(set).toHaveBeenCalledOnce();
    expect(set).toHaveBeenCalledWith({ [STORAGE_KEYS.POPUP_THEME]: "violet" });
  });

  it("写入失败时把错误抛给调用方", async () => {
    const set = vi.fn(async () => {
      throw new Error("quota exceeded");
    });
    vi.stubGlobal("chrome", { storage: { local: { get: vi.fn(), set } } });

    await expect(settingsStorage.savePopupTheme("dark")).rejects.toThrow(
      "quota exceeded",
    );
  });
});
