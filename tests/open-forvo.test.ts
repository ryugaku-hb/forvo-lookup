/**
 * 后台开页：语言设置读取、短语退回搜索页与开标签参数。
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { openForvoPage } from "@/background/open-forvo";
import { STORAGE_KEYS } from "@/core/constants";

/**
 * 打桩 `chrome.storage.local` 与 `chrome.tabs.create`。
 *
 * @param forvoPageLangCode - 存储里的 Forvo 页面语言，决定子域名。
 */
function stubChrome(forvoPageLangCode = "ja") {
  // 参数类型写在泛型上，桩函数本体不必声明用不到的入参
  const createTab = vi.fn<
    (properties: chrome.tabs.CreateProperties) => Promise<chrome.tabs.Tab>
  >(async () => ({}) as chrome.tabs.Tab);

  vi.stubGlobal("chrome", {
    storage: {
      local: {
        get: vi.fn(async (keys: readonly string[]) =>
          keys.includes(STORAGE_KEYS.FORVO_PAGE_LANG_CODE)
            ? { [STORAGE_KEYS.FORVO_PAGE_LANG_CODE]: forvoPageLangCode }
            : {},
        ),
      },
    },
    tabs: { create: createTab },
  });

  return { createTab };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("openForvoPage", () => {
  it("详情页只对单个词生效", async () => {
    const { createTab } = stubChrome("ja");

    await openForvoPage("hello", { action: "WORD_PAGE" });

    expect(createTab).toHaveBeenCalledWith({
      url: "https://ja.forvo.com/word/hello",
      active: true,
    });
  });

  it("详情页遇到含空格的短语时退回搜索页", async () => {
    const { createTab } = stubChrome("en");

    await openForvoPage("hello world", { action: "WORD_PAGE" });

    expect(createTab).toHaveBeenCalledWith({
      url: "https://forvo.com/search/hello%20world",
      active: true,
    });
  });

  it("换行、制表符与全角空格同样视为多词", async () => {
    const { createTab } = stubChrome("ja");

    await openForvoPage("hello\nworld", { action: "WORD_PAGE" });
    await openForvoPage("hello\tworld", { action: "WORD_PAGE" });
    await openForvoPage("hello　world", { action: "WORD_PAGE" });

    for (const call of createTab.mock.calls) {
      expect(call[0]?.url).toMatch(/\/search\//);
    }
  });

  it("搜索页不受影响，短语照旧按搜索处理", async () => {
    const { createTab } = stubChrome("ja");

    await openForvoPage(" hello world ", { action: "SEARCH" });

    expect(createTab).toHaveBeenCalledWith({
      url: "https://ja.forvo.com/search/hello%20world",
      active: true,
    });
  });

  it("首尾空白裁掉后为空时不打开任何标签页", async () => {
    const { createTab } = stubChrome();

    await openForvoPage("   ", { action: "WORD_PAGE" });

    expect(createTab).not.toHaveBeenCalled();
  });
});
