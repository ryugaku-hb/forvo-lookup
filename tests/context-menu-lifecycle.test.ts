/**
 * 右键菜单生命周期：按语言创建、语言变化后重建、点击分派与失败角标。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { STORAGE_KEYS } from "@/core/constants";

type AnyListener = (...args: unknown[]) => void;

/**
 * 构造最小可用的 `chrome` 桩：右键菜单、storage、tabs 与 runtime.lastError。
 *
 * `removeAll` 会清空已记录菜单，方便断言「先清空再重建」的调用顺序。
 */
function stubChrome({
  store = {},
  failCreate = false,
}: {
  store?: Record<string, unknown>;
  failCreate?: boolean;
} = {}) {
  const created: Array<Record<string, unknown>> = [];
  const calls: string[] = [];
  const clickListeners: AnyListener[] = [];
  const changeListeners: AnyListener[] = [];
  const runtime: { lastError?: { message: string } } = {};

  const create = vi.fn(
    (props: Record<string, unknown>, callback?: () => void) => {
      calls.push(`create:${String(props.id)}`);
      if (failCreate) runtime.lastError = { message: "duplicate id" };
      created.push(props);
      callback?.();
      runtime.lastError = undefined;
    },
  );

  const removeAll = vi.fn(async () => {
    calls.push("removeAll");
    created.length = 0;
  });

  // 记下传给 chrome.tabs.create 的参数，后面几个用例要取 URL 里的查询词
  const tabsCreate = vi.fn(
    async (props: chrome.tabs.CreateProperties) => props,
  );

  // 打开失败时会在图标角标上留一个感叹号，断言这里有没有被调用
  const setBadgeText = vi.fn<
    (details: chrome.action.BadgeTextDetails) => Promise<void>
  >(async () => {});
  const setBadgeBackgroundColor = vi.fn<
    (details: chrome.action.BadgeColorDetails) => Promise<void>
  >(async () => {});
  const setTitle = vi.fn<
    (details: chrome.action.TitleDetails) => Promise<void>
  >(async () => {});

  const get = vi.fn(async (keys: readonly string[]) => {
    const result: Record<string, unknown> = {};
    for (const key of keys) if (key in store) result[key] = store[key];
    return result;
  });
  const set = vi.fn(async (data: Record<string, unknown>) => {
    Object.assign(store, data);
  });

  vi.stubGlobal("chrome", {
    contextMenus: {
      create,
      removeAll,
      onClicked: {
        addListener: (listener: AnyListener) => {
          clickListeners.push(listener);
        },
        removeListener: (listener: AnyListener) => {
          const index = clickListeners.indexOf(listener);
          if (index >= 0) clickListeners.splice(index, 1);
        },
      },
    },
    storage: {
      local: { get, set },
      onChanged: {
        addListener: (listener: AnyListener) => {
          changeListeners.push(listener);
        },
        removeListener: (listener: AnyListener) => {
          const index = changeListeners.indexOf(listener);
          if (index >= 0) changeListeners.splice(index, 1);
        },
      },
    },
    tabs: { create: tabsCreate },
    action: { setBadgeText, setBadgeBackgroundColor, setTitle },
    runtime,
  });

  return {
    created,
    calls,
    create,
    removeAll,
    tabsCreate,
    setBadgeText,
    setBadgeBackgroundColor,
    setTitle,
    store,
    clickListeners,
    changeListeners,
    /** 模拟 storage.onChanged 在 `local` 区触发。 */
    emitChange(next: Record<string, unknown>) {
      const changes = Object.fromEntries(
        Object.entries(next).map(([key, value]) => [key, { newValue: value }]),
      );
      for (const listener of [...changeListeners]) listener(changes, "local");
    },
  };
}

/** 每次用例都重新加载模块，避免 lifecycle 里的模块级监听状态串场。 */
async function loadLifecycle() {
  return import("@/background/context-menu/lifecycle");
}

beforeEach(() => {
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("createContextMenus", () => {
  it("为每个动作建一个仅在选择文本时出现的菜单项，标题按语言取值", async () => {
    const chrome = stubChrome();
    const { createContextMenus } =
      await import("@/background/context-menu/create");

    createContextMenus("ja");

    expect(chrome.created).toHaveLength(2);
    expect(chrome.created.map((item) => item.id)).toEqual([
      "forvo_search",
      "forvo_word_page",
    ]);
    expect(chrome.created[0]).toMatchObject({
      title: "Forvo で「%s」を検索",
      contexts: ["selection"],
      type: "normal",
    });
  });

  it("创建失败时只打印错误，不向外抛", async () => {
    const chrome = stubChrome({ failCreate: true });
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    const { createContextMenus } =
      await import("@/background/context-menu/create");

    expect(() => createContextMenus("zh")).not.toThrow();
    expect(consoleError).toHaveBeenCalled();
    expect(chrome.created).toHaveLength(2);
  });
});

describe("监听注册时序", () => {
  it("同步注册点击与存储监听，重复调用不会重复注册", async () => {
    const chrome = stubChrome();
    const { registerContextMenuListeners } = await loadLifecycle();

    registerContextMenuListeners();
    registerContextMenuListeners();

    expect(chrome.clickListeners).toHaveLength(1);
    expect(chrome.changeListeners).toHaveLength(1);
  });

  it("读取设置的异步初始化不再负责注册监听", async () => {
    const chrome = stubChrome();
    const { initContextMenus } = await loadLifecycle();

    await initContextMenus();

    expect(chrome.clickListeners).toHaveLength(0);
    expect(chrome.changeListeners).toHaveLength(0);
  });

  it("dispose 时清空菜单并注销监听", async () => {
    const chrome = stubChrome();
    const { registerContextMenuListeners, disposeContextMenus } =
      await loadLifecycle();

    registerContextMenuListeners();
    await disposeContextMenus();

    expect(chrome.removeAll).toHaveBeenCalled();
    expect(chrome.clickListeners).toHaveLength(0);
    expect(chrome.changeListeners).toHaveLength(0);
  });
});

describe("initContextMenus", () => {
  it("先清空旧菜单，再按存储里的界面语言建新菜单", async () => {
    const chrome = stubChrome({
      store: { [STORAGE_KEYS.EXTENSION_LANG_CODE]: "ko" },
    });
    const { initContextMenus } = await loadLifecycle();

    await initContextMenus();

    expect(chrome.calls).toEqual([
      "removeAll",
      "create:forvo_search",
      "create:forvo_word_page",
    ]);
    expect(chrome.created[0]?.title).toBe('Forvo에서 "%s" 검색');
  });
});

describe("界面语言变更", () => {
  it("存储里的界面语言变化后按新语言重建菜单", async () => {
    const chrome = stubChrome({
      store: { [STORAGE_KEYS.EXTENSION_LANG_CODE]: "zh" },
    });
    const { initContextMenus, registerContextMenuListeners } =
      await loadLifecycle();

    registerContextMenuListeners();
    await initContextMenus();

    chrome.emitChange({ [STORAGE_KEYS.EXTENSION_LANG_CODE]: "ja" });

    await vi.waitFor(() => expect(chrome.create).toHaveBeenCalledTimes(4));
    expect(chrome.created[0]?.title).toBe("Forvo で「%s」を検索");
  });

  it("变更值不是受支持的界面语言时忽略", async () => {
    const chrome = stubChrome({
      store: { [STORAGE_KEYS.EXTENSION_LANG_CODE]: "zh" },
    });
    const { initContextMenus, registerContextMenuListeners } =
      await loadLifecycle();

    registerContextMenuListeners();
    await initContextMenus();

    chrome.emitChange({ [STORAGE_KEYS.EXTENSION_LANG_CODE]: "de" });
    await Promise.resolve();

    expect(chrome.create).toHaveBeenCalledTimes(2);
    expect(chrome.created[0]?.title).toBe("使用 Forvo 搜索「%s」");
  });
});

describe("handleContextMenuClick", () => {
  const tab = { id: 5, index: 2, windowId: 7 };

  it("按设置的语言新开标签页，并跟在当前标签页之后、留在同一窗口", async () => {
    const chrome = stubChrome({
      store: { [STORAGE_KEYS.FORVO_PAGE_LANG_CODE]: "ja" },
    });
    const { handleContextMenuClick } =
      await import("@/background/context-menu/handler");

    await handleContextMenuClick(
      { menuItemId: "forvo_search", selectionText: "  hello  " } as never,
      tab as never,
    );

    expect(chrome.tabsCreate).toHaveBeenCalledWith({
      url: "https://ja.forvo.com/search/hello",
      index: 3,
      windowId: 7,
      active: true,
    });
  });

  it("选区带首尾标点时先剥标点，和悬浮按钮查的是同一个词", async () => {
    const chrome = stubChrome();
    const { handleContextMenuClick } =
      await import("@/background/context-menu/handler");

    // 中文引号加英文逗号，拖选时最容易顺手框进去的组合
    await handleContextMenuClick(
      { menuItemId: "forvo_search", selectionText: "  “Hello,”  " } as never,
      tab as never,
    );

    expect(chrome.tabsCreate).toHaveBeenCalledWith(
      expect.objectContaining({ url: "https://zh.forvo.com/search/Hello" }),
    );
  });

  it("选中整段文字时按上限截断，不把长文塞进 URL", async () => {
    const chrome = stubChrome();
    const { handleContextMenuClick } =
      await import("@/background/context-menu/handler");

    await handleContextMenuClick(
      {
        menuItemId: "forvo_search",
        selectionText: "word ".repeat(60),
      } as never,
      tab as never,
    );

    const url = chrome.tabsCreate.mock.calls[0]?.[0]?.url ?? "";
    const query = decodeURIComponent(url.split("/search/")[1] ?? "");
    expect(query.length).toBeLessThanOrEqual(100);
    // 截断点正好落在空格上时，末尾不能留下 %20
    expect(query.endsWith(" ")).toBe(false);
  });

  it("没有选中文本或标签页时不动手，只留一条警告", async () => {
    const chrome = stubChrome();
    const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { handleContextMenuClick } =
      await import("@/background/context-menu/handler");

    await handleContextMenuClick(
      { menuItemId: "forvo_search", selectionText: "   " } as never,
      tab as never,
    );
    await handleContextMenuClick(
      { menuItemId: "forvo_search", selectionText: "hello" } as never,
      undefined,
    );

    expect(chrome.tabsCreate).not.toHaveBeenCalled();
    expect(consoleWarn).toHaveBeenCalledTimes(2);
  });

  it("菜单 ID 无法识别时记录错误并放弃", async () => {
    const chrome = stubChrome();
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    const { handleContextMenuClick } =
      await import("@/background/context-menu/handler");

    await handleContextMenuClick(
      { menuItemId: "forvo_unknown", selectionText: "hello" } as never,
      tab as never,
    );

    expect(chrome.tabsCreate).not.toHaveBeenCalled();
    expect(consoleError).toHaveBeenCalledWith(
      expect.stringContaining("无法识别的菜单 ID"),
    );
  });

  it("开标签页失败时在图标上留下失败角标，不把异常抛给监听器", async () => {
    const chrome = stubChrome();
    chrome.tabsCreate.mockRejectedValueOnce(new Error("no tab"));
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { handleContextMenuClick } =
      await import("@/background/context-menu/handler");

    await expect(
      handleContextMenuClick(
        { menuItemId: "forvo_word_page", selectionText: "hello" } as never,
        tab as never,
      ),
    ).resolves.toBeUndefined();
    expect(consoleError).toHaveBeenCalled();
    // 这条路径没有 window.open 兜底，用户只能靠图标上的感叹号知道出了事
    expect(chrome.setBadgeText).toHaveBeenCalledWith({ text: "!" });
  });

  it("成功开页后清掉可能残留的失败角标", async () => {
    const chrome = stubChrome();
    const { handleContextMenuClick } =
      await import("@/background/context-menu/handler");

    await handleContextMenuClick(
      { menuItemId: "forvo_search", selectionText: "hello" } as never,
      tab as never,
    );

    expect(chrome.setBadgeText).toHaveBeenCalledWith({ text: "" });
  });
});
