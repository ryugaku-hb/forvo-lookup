/**
 * 内容脚本设置合并：现场变化压过启动快照、非法字段单独回退、读取失败用默认值。
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  DEFAULT_OPTIONS,
  composeOptions,
  loadOptionsSafely,
} from "@/content/options";
import { STORAGE_KEYS } from "@/core/constants";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("DEFAULT_OPTIONS", () => {
  it("与存储层的默认口径一致", () => {
    expect(DEFAULT_OPTIONS).toEqual({
      extensionLangCode: "zh",
      forvoPageLangCode: "zh",
      showSelectionButton: true,
      jumpOnDoubleClick: false,
      popupTheme: "teal",
    });
  });
});

describe("composeOptions", () => {
  it("没有现场变化时原样返回基准设置", () => {
    expect(composeOptions(DEFAULT_OPTIONS, new Map())).toEqual(DEFAULT_OPTIONS);
  });

  it("按收到的变化逐项叠到快照上", () => {
    const merged = composeOptions(
      DEFAULT_OPTIONS,
      new Map<string, unknown>([
        [STORAGE_KEYS.POPUP_THEME, "rose"],
        [STORAGE_KEYS.JUMP_ON_DOUBLE_CLICK, true],
        [STORAGE_KEYS.FORVO_PAGE_LANG_CODE, "ja"],
      ]),
    );

    expect(merged).toEqual({
      ...DEFAULT_OPTIONS,
      popupTheme: "rose",
      jumpOnDoubleClick: true,
      forvoPageLangCode: "ja",
    });
  });

  it("后到的同名变化覆盖先到的", () => {
    const changes = new Map<string, unknown>([
      [STORAGE_KEYS.POPUP_THEME, "rose"],
      [STORAGE_KEYS.POPUP_THEME, "dark"],
    ]);

    expect(composeOptions(DEFAULT_OPTIONS, changes).popupTheme).toBe("dark");
  });

  it("非法值按字段退回默认，而不是把整份设置打回默认", () => {
    const merged = composeOptions(
      { ...DEFAULT_OPTIONS, popupTheme: "dark", jumpOnDoubleClick: true },
      new Map<string, unknown>([[STORAGE_KEYS.POPUP_THEME, "neon-pink"]]),
    );

    expect(merged.popupTheme).toBe("teal");
    expect(merged.jumpOnDoubleClick).toBe(true);
  });

  it("不认识的存储键不影响结果", () => {
    const merged = composeOptions(
      DEFAULT_OPTIONS,
      new Map<string, unknown>([["someFutureKey", 42]]),
    );

    expect(merged).toEqual(DEFAULT_OPTIONS);
  });

  it("不修改传入的基准设置", () => {
    const snapshot = { ...DEFAULT_OPTIONS };

    composeOptions(
      DEFAULT_OPTIONS,
      new Map<string, unknown>([[STORAGE_KEYS.POPUP_THEME, "rose"]]),
    );

    expect(DEFAULT_OPTIONS).toEqual(snapshot);
  });
});

describe("loadOptionsSafely", () => {
  it("读取成功时原样返回存储里的设置", async () => {
    const loaded = { ...DEFAULT_OPTIONS, popupTheme: "dark" as const };

    await expect(loadOptionsSafely(async () => loaded)).resolves.toBe(loaded);
  });

  it("读取失败时退回默认值并记一条警告", async () => {
    const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});

    await expect(
      loadOptionsSafely(async () => {
        throw new Error("storage gone");
      }),
    ).resolves.toEqual(DEFAULT_OPTIONS);
    expect(consoleWarn).toHaveBeenCalled();
  });
});
