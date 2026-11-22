import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import {
  EXTENSION_SUPPORTED_LANG_CODES,
  type ExtensionLangCode,
} from "@/constants";
import {
  getContextMenuTitle,
  getOptionsStrings,
  getPopupStrings,
} from "@/features/i18n";

/** 三个页面的文案目录。 */
const SCOPES = ["popup", "options", "context-menu"] as const;

/** 读取某个页面某个语言的文案表。 */
function readLocale(scope: string, locale: string): Record<string, string> {
  const file = resolve(
    __dirname,
    `../src/features/i18n/locales/${scope}/${locale}.json`,
  );
  return JSON.parse(readFileSync(file, "utf-8")) as Record<string, string>;
}

describe("文案资源完整性", () => {
  it.each(SCOPES)("%s 下六种语言文件齐全", (scope) => {
    const dir = resolve(__dirname, `../src/features/i18n/locales/${scope}`);
    const files = readdirSync(dir).filter((name) => name.endsWith(".json"));

    expect(files.sort()).toEqual(
      EXTENSION_SUPPORTED_LANG_CODES.map((code) => `${code}.json`).sort(),
    );
  });

  it.each(SCOPES)("%s 下各语言键集合与默认语言一致", (scope) => {
    const baseKeys = Object.keys(readLocale(scope, "en")).sort();

    for (const locale of EXTENSION_SUPPORTED_LANG_CODES) {
      expect(Object.keys(readLocale(scope, locale)).sort()).toEqual(baseKeys);
    }
  });

  it.each(SCOPES)("%s 下所有文案值都非空", (scope) => {
    for (const locale of EXTENSION_SUPPORTED_LANG_CODES) {
      for (const [key, value] of Object.entries(readLocale(scope, locale))) {
        expect(value.trim(), `${scope}/${locale}/${key}`).not.toBe("");
      }
    }
  });
});

describe("文案查询服务", () => {
  it("右键菜单标题在六种语言下都取得到值", () => {
    for (const locale of EXTENSION_SUPPORTED_LANG_CODES) {
      for (const action of ["SEARCH", "WORD_PAGE"] as const) {
        const title = getContextMenuTitle(locale, action);
        expect(title).not.toBe("UNKNOWN");
        expect(title.trim()).not.toBe("");
      }
    }
  });

  it("弹窗文案在六种语言下都包含必要字段", () => {
    for (const locale of EXTENSION_SUPPORTED_LANG_CODES) {
      const strings = getPopupStrings(locale);
      expect(strings.popupTitle).toBeTruthy();
      expect(strings.settingsButton).toBeTruthy();
      expect(strings.hintText).toBeTruthy();
    }
  });

  it("设置页文案在六种语言下都包含必要字段", () => {
    for (const locale of EXTENSION_SUPPORTED_LANG_CODES) {
      const strings = getOptionsStrings(locale as ExtensionLangCode);
      expect(strings.optionsTitle).toBeTruthy();
      expect(strings.extensionLanguageLabel).toBeTruthy();
      expect(strings.forvoPageLanguageLabel).toBeTruthy();
      expect(strings.saveButton).toBeTruthy();
      expect(strings.saveSuccessMessage).toBeTruthy();
    }
  });
});
