/**
 * 扩展图标失败角标的写入与清理。
 *
 * 覆盖：红色感叹号与本地化标题、缺文案时的兜底、无 action API 时静默跳过、
 * 写入失败不外抛，以及成功开页后复原。
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  clearOpenFailure,
  showOpenFailure,
} from "@/background/action-feedback";

/**
 * 打桩 `chrome.action` 与 `chrome.i18n`。
 *
 * @param messages - `_locales` 里的文案表，缺失时 `getMessage` 返回空串。
 */
function stubChrome(messages: Record<string, string> = {}) {
  const setBadgeText = vi.fn<
    (details: chrome.action.BadgeTextDetails) => Promise<void>
  >(async () => {});
  const setBadgeBackgroundColor = vi.fn<
    (details: chrome.action.BadgeColorDetails) => Promise<void>
  >(async () => {});
  const setTitle = vi.fn<
    (details: chrome.action.TitleDetails) => Promise<void>
  >(async () => {});

  vi.stubGlobal("chrome", {
    action: { setBadgeText, setBadgeBackgroundColor, setTitle },
    i18n: { getMessage: (key: string) => messages[key] ?? "" },
  });

  return { setBadgeText, setBadgeBackgroundColor, setTitle };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("showOpenFailure", () => {
  it("打上红色感叹号，并把悬停标题换成失败文案", async () => {
    const chrome = stubChrome({
      openFailedTitle: "打开 Forvo 失败，请重试",
    });

    await showOpenFailure();

    expect(chrome.setBadgeBackgroundColor).toHaveBeenCalledWith({
      color: "#dc2626",
    });
    expect(chrome.setBadgeText).toHaveBeenCalledWith({ text: "!" });
    expect(chrome.setTitle).toHaveBeenCalledWith({
      title: "打开 Forvo 失败，请重试",
    });
  });

  it("缺少对应语言的文案时退回兜底标题", async () => {
    const chrome = stubChrome();

    await showOpenFailure();

    expect(chrome.setTitle).toHaveBeenCalledWith({ title: "Forvo Lookup" });
  });

  it("没有 action API 时静默跳过", async () => {
    vi.stubGlobal("chrome", {});

    await expect(showOpenFailure()).resolves.toBeUndefined();
  });

  it("写入角标失败时只记日志，不抛给调用方", async () => {
    const chrome = stubChrome();
    chrome.setBadgeText.mockRejectedValueOnce(new Error("no action api"));
    const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});

    await expect(showOpenFailure()).resolves.toBeUndefined();
    expect(consoleWarn).toHaveBeenCalled();
  });
});

describe("clearOpenFailure", () => {
  it("清空角标并把标题恢复成 manifest 的默认文案", async () => {
    const chrome = stubChrome({ actionTitle: "Forvo 搜索" });

    await clearOpenFailure();

    expect(chrome.setBadgeText).toHaveBeenCalledWith({ text: "" });
    expect(chrome.setTitle).toHaveBeenCalledWith({ title: "Forvo 搜索" });
  });

  it("没有 action API 时静默跳过", async () => {
    vi.stubGlobal("chrome", {});

    await expect(clearOpenFailure()).resolves.toBeUndefined();
  });
});
