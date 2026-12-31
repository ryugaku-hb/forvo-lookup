/**
 * 内容脚本兜底开页：后台成功、后台报错、后台无响应时应自行 `window.open`。
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { createOpenForvo } from "@/content/open-forvo";
import type { ForvoLangCode } from "@/core/constants";

/** 构造一个只关心「谁最后开了页」的被测对象。 */
function setup(
  overrides: {
    sendMessage?: (message: unknown) => Promise<unknown>;
    forvoLangCode?: ForvoLangCode;
  } = {},
) {
  const sendMessage = vi.fn(
    overrides.sendMessage ?? (async () => ({ ok: true })),
  );
  const openTab = vi.fn();
  const openForvo = createOpenForvo({
    sendMessage,
    openTab,
    getForvoLangCode: () => overrides.forvoLangCode ?? "ja",
  });

  return { openForvo, openTab, sendMessage };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("createOpenForvo", () => {
  it("后台回执 ok 时只让后台开页，不再自己开", async () => {
    const { openForvo, openTab, sendMessage } = setup();

    await expect(openForvo("hello")).resolves.toBe("background");
    expect(sendMessage).toHaveBeenCalledWith({
      type: "forvo-lookup:open-forvo",
      query: "hello",
    });
    // 关键：不能出现「后台开一个 + 自己再开一个」的双开
    expect(openTab).not.toHaveBeenCalled();
  });

  it("后台回执 ok:false 时兜底开页，且用当前设置的页面语言", async () => {
    const { openForvo, openTab } = setup({
      sendMessage: vi.fn(async () => ({ ok: false })),
      forvoLangCode: "ja",
    });

    await expect(openForvo("hello")).resolves.toBe("self");
    expect(openTab).toHaveBeenCalledWith("https://ja.forvo.com/search/hello");
  });

  it("后台消息抛错（Service Worker 没起来）时也兜底开页", async () => {
    const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { openForvo, openTab } = setup({
      sendMessage: vi.fn(async () => {
        throw new Error("Could not establish connection");
      }),
    });

    await expect(openForvo("hello")).resolves.toBe("self");
    expect(openTab).toHaveBeenCalledWith("https://ja.forvo.com/search/hello");
    expect(consoleWarn).toHaveBeenCalled();
  });

  it("后台不回包（老版本后台）时也兜底开页", async () => {
    const { openForvo, openTab } = setup({
      sendMessage: vi.fn(async () => undefined),
    });

    await expect(openForvo("hello")).resolves.toBe("self");
    expect(openTab).toHaveBeenCalledOnce();
  });
});
