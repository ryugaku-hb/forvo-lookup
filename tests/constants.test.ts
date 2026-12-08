import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  CONTEXT_MENU_ACTIONS,
  DEFAULT_EXTENSION_LANG_CODE,
  DEFAULT_FORVO_LANG_CODE,
  DEFAULT_POPUP_THEME,
  FORVO_AVAILABLE_LANG_CODES,
  getContextMenuAction,
  getContextMenuId,
  getThemeAccent,
  isContextMenuAction,
  isExtensionLangCode,
  isForvoLangCode,
  isStorageKey,
  POPUP_THEMES,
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

describe("主题取色", () => {
  /** 读 popup.css，按主题截出变量块，用于比对悬浮按钮的色值没有跑偏。 */
  function readThemeBlock(theme: string): string {
    const css = readFileSync(
      new URL("../src/popup/popup.css", import.meta.url),
      "utf8",
    );
    const start = css.indexOf(`:root[data-theme="${theme}"] {`);
    if (start === -1) return "";
    return css.slice(start, css.indexOf("}", start));
  }

  function readDefaultBlock(): string {
    const css = readFileSync(
      new URL("../src/popup/popup.css", import.meta.url),
      "utf8",
    );
    const start = css.indexOf(":root {");
    return css.slice(start, css.indexOf("}", start));
  }

  it("每套配色都有悬浮按钮的取色", () => {
    for (const theme of POPUP_THEMES) {
      const accent = getThemeAccent(theme);
      expect(accent.primary).toMatch(/^#[0-9a-f]{6}$/);
      expect(accent.primaryHover).toMatch(/^#[0-9a-f]{6}$/);
      expect(accent.text).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it("按钮主色与 popup.css 的 --primary 一致（teal 取 :root 默认块）", () => {
    for (const theme of POPUP_THEMES) {
      const block =
        theme === DEFAULT_POPUP_THEME
          ? readDefaultBlock()
          : readThemeBlock(theme);
      const accent = getThemeAccent(theme);

      expect(block).toContain(`--primary: ${accent.primary}`);
      expect(block).toContain(`--primary-hover: ${accent.primaryHover}`);
      expect(block).toContain(`--primary-ring: ${accent.ring}`);
    }
  });

  it("非法主题回退到默认取色", () => {
    expect(getThemeAccent("nope")).toEqual(getThemeAccent(DEFAULT_POPUP_THEME));
    expect(getThemeAccent(undefined)).toEqual(
      getThemeAccent(DEFAULT_POPUP_THEME),
    );
  });
});
