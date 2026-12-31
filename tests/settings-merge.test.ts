/**
 * 设置合并：单个字段变化不影响其它字段，非法值逐字段回退默认。
 */
import { describe, expect, it } from "vitest";

import { STORAGE_KEYS } from "@/core/constants";
import type { ExtensionOptions } from "@/core/settings";
import { mergeSettingsChange } from "@/core/settings";

/** 一份非默认的设置，用来验证「只改一个字段」不会连累其它字段。 */
const CURRENT: ExtensionOptions = {
  extensionLangCode: "ja",
  forvoPageLangCode: "fr",
  showSelectionButton: false,
  jumpOnDoubleClick: true,
  popupTheme: "indigo",
};

describe("mergeSettingsChange", () => {
  it("主题变化只替换主题，其它字段原样保留", () => {
    expect(
      mergeSettingsChange(CURRENT, STORAGE_KEYS.POPUP_THEME, "rose"),
    ).toEqual({ ...CURRENT, popupTheme: "rose" });
  });

  it("两个开关按布尔值合并", () => {
    expect(
      mergeSettingsChange(CURRENT, STORAGE_KEYS.SHOW_SELECTION_BUTTON, true),
    ).toMatchObject({ showSelectionButton: true, jumpOnDoubleClick: true });

    expect(
      mergeSettingsChange(CURRENT, STORAGE_KEYS.JUMP_ON_DOUBLE_CLICK, false),
    ).toMatchObject({ jumpOnDoubleClick: false, showSelectionButton: false });
  });

  it("语言代码合法时直接采用", () => {
    expect(
      mergeSettingsChange(CURRENT, STORAGE_KEYS.EXTENSION_LANG_CODE, "ko"),
    ).toMatchObject({ extensionLangCode: "ko" });
  });

  it("值被删除（undefined）时该字段退回默认值", () => {
    expect(
      mergeSettingsChange(CURRENT, STORAGE_KEYS.POPUP_THEME, undefined),
    ).toMatchObject({ popupTheme: "teal" });

    expect(
      mergeSettingsChange(
        CURRENT,
        STORAGE_KEYS.SHOW_SELECTION_BUTTON,
        undefined,
      ),
    ).toMatchObject({ showSelectionButton: true });
  });

  it("脏数据退回默认值，不会把字符串当成开关值", () => {
    // 存储被手动改过、或旧版本遗留
    expect(
      mergeSettingsChange(CURRENT, STORAGE_KEYS.POPUP_THEME, "neon"),
    ).toMatchObject({ popupTheme: "teal" });

    expect(
      mergeSettingsChange(CURRENT, STORAGE_KEYS.JUMP_ON_DOUBLE_CLICK, "false"),
    ).toMatchObject({ jumpOnDoubleClick: false });
  });

  it("不认识的键原样返回当前设置", () => {
    expect(mergeSettingsChange(CURRENT, "unknownKey", "x")).toBe(CURRENT);
  });
});
