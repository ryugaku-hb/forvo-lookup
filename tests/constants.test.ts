/**
 * 常量与守卫：右键菜单 ID 的双向映射、语言代码收窄与存储键判断。
 */
import { describe, expect, it } from "vitest";

import {
  CONTEXT_MENU_ACTIONS,
  DEFAULT_EXTENSION_LANG_CODE,
  DEFAULT_FORVO_LANG_CODE,
  FORVO_AVAILABLE_LANG_CODES,
  getContextMenuAction,
  getContextMenuId,
  isContextMenuAction,
  isExtensionLangCode,
  isForvoLangCode,
  isStorageKey,
  STORAGE_KEYS,
} from "@/core/constants";

describe("菜单动作与 ID 映射", () => {
  it("每个动作都能映射到 ID 并反向解析回来", () => {
    for (const action of CONTEXT_MENU_ACTIONS) {
      expect(getContextMenuAction(getContextMenuId(action))).toBe(action);
    }
  });

  it("isContextMenuAction 只接受已知动作", () => {
    expect(isContextMenuAction("SEARCH")).toBe(true);
    expect(isContextMenuAction("search")).toBe(false);
    expect(isContextMenuAction(undefined)).toBe(false);
  });

  it("未知菜单 ID 解析为 undefined", () => {
    expect(getContextMenuAction("forvo_unknown")).toBeUndefined();
  });
});

describe("语言代码守卫", () => {
  it("扩展支持的语言都是 Forvo 支持的语言", () => {
    for (const code of ["en", "ja", "zh", "ko", "th", "vi"]) {
      expect(isForvoLangCode(code)).toBe(true);
    }
  });

  it("isExtensionLangCode 拒绝未支持的界面语言", () => {
    expect(isExtensionLangCode("en")).toBe(true);
    expect(isExtensionLangCode("de")).toBe(false);
    expect(isExtensionLangCode(42)).toBe(false);
  });

  it("Forvo 语言列表与默认值匹配", () => {
    expect(FORVO_AVAILABLE_LANG_CODES).toContain(DEFAULT_FORVO_LANG_CODE);
    expect(isExtensionLangCode(DEFAULT_EXTENSION_LANG_CODE)).toBe(true);
  });
});

describe("存储键守卫", () => {
  it("isStorageKey 只接受常量里定义的键", () => {
    expect(isStorageKey(STORAGE_KEYS.EXTENSION_LANG_CODE)).toBe(true);
    expect(isStorageKey(STORAGE_KEYS.FORVO_PAGE_LANG_CODE)).toBe(true);
    expect(isStorageKey("unknownKey")).toBe(false);
  });
});
