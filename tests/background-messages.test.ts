/**
 * 后台消息协议：内容脚本请后台开页时的类型/查询词校验、成功与失败的响应，
 * 以及无关消息不占用监听器。
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { registerMessageListeners } from "@/background/messages";
import { MESSAGE_TYPES, STORAGE_KEYS } from "@/core/constants";

type RuntimeListener = (
  message: unknown,
  sender: chrome.runtime.MessageSender,
  sendResponse: (response?: unknown) => void,
) => boolean | undefined;

/**
 * 打桩 `chrome.runtime` 与 `chrome.tabs`，并返回被注册的消息监听器。
 *
 * @param options - 存储里的 Forvo 页面语言、是否让 `tabs.create` 抛错。
 */
function stubBackgroundChrome({
  forvoPageLangCode = "zh",
  tabCreateError,
}: { forvoPageLangCode?: string; tabCreateError?: Error } = {}) {
  const listeners: RuntimeListener[] = [];
  const createTab = vi.fn(async () => {
    if (tabCreateError) throw tabCreateError;
    return {} as chrome.tabs.Tab;
  });

  vi.stubGlobal("chrome", {
    runtime: {
      onMessage: {
        addListener: (listener: RuntimeListener) => listeners.push(listener),
        removeListener: vi.fn(),
      },
    },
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

  registerMessageListeners();

  return { listener: listeners[0], createTab };
}

/**
 * 模拟内容脚本发消息，`sender` 默认带一个位于窗口 7、第 3 个位置的标签页。
 *
 * 返回监听器的同步返回值与应答回调，用来验证「是否占用响应通道」和「回了什么」。
 */
function sendMessage(
  listener: RuntimeListener,
  message: unknown,
  sender: chrome.runtime.MessageSender = {
    tab: { id: 1, index: 3, windowId: 7 } as chrome.tabs.Tab,
  },
) {
  const sendResponse = vi.fn();

  return { result: listener(message, sender, sendResponse), sendResponse };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("registerMessageListeners", () => {
  it("注册一个监听器：合法消息占用响应通道，非法消息直接放行", () => {
    const { listener } = stubBackgroundChrome();

    expect(listener).toBeTypeOf("function");
    expect(
      sendMessage(listener, { type: MESSAGE_TYPES.OPEN_FORVO, query: "hello" })
        .result,
    ).toBe(true);

    // 不认识的格式必须立刻返回 false，否则会一直占着响应通道
    expect(sendMessage(listener, { type: "something-else" }).result).toBe(
      false,
    );
  });

  it("收到合法消息后按设置开搜索页，贴在新标签页右边，并回执 ok", async () => {
    const { listener, createTab } = stubBackgroundChrome();

    const { sendResponse } = sendMessage(listener, {
      type: MESSAGE_TYPES.OPEN_FORVO,
      query: " hello ",
    });

    await vi.waitFor(() => expect(createTab).toHaveBeenCalledOnce());
    expect(createTab).toHaveBeenCalledWith({
      url: "https://zh.forvo.com/search/hello",
      active: true,
      windowId: 7,
      index: 4,
    });
    expect(sendResponse).toHaveBeenCalledWith({ ok: true });
  });

  it("非法消息一律忽略，不打开标签页也不应答", async () => {
    const { listener, createTab } = stubBackgroundChrome();

    sendMessage(listener, { type: "something-else", query: "hello" });
    sendMessage(listener, { type: MESSAGE_TYPES.OPEN_FORVO, query: "   " });
    sendMessage(listener, null);

    // 给潜在的异步动作留出一拍，再确认确实没有调用
    await Promise.resolve();
    expect(createTab).not.toHaveBeenCalled();
  });

  it("打开失败只记日志并回执 ok:false，不抛出未处理的 rejection", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    const { listener } = stubBackgroundChrome({
      tabCreateError: new Error("no chrome.tabs here"),
    });

    const { sendResponse } = sendMessage(listener, {
      type: MESSAGE_TYPES.OPEN_FORVO,
      query: "hello",
    });

    await vi.waitFor(() =>
      expect(consoleError).toHaveBeenCalledWith(
        "[message] 打开 Forvo 失败",
        expect.any(Error),
      ),
    );
    // ok:false 是内容脚本自己兜底开页的信号
    expect(sendResponse).toHaveBeenCalledWith({ ok: false });
    consoleError.mockRestore();
  });
});
