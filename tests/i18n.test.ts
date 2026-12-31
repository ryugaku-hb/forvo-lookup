/**
 * 文案字典：各语言的键集合、占位符数量与非法语言回退。
 */
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import {
  DEFAULT_EXTENSION_LANG_CODE,
  EXTENSION_SUPPORTED_LANG_CODES,
  type ExtensionLangCode,
} from "@/core/constants";
import {
  getContextMenuTitle,
  getOptionsStrings,
  mergeWithFallback,
} from "@/core/i18n";

/** 现在只剩两处文案：弹窗（即设置页）与右键菜单。 */
const SCOPES = ["options", "context-menu"] as const;

/** 读取某个页面某个语言的文案表。 */
function readLocale(scope: string, locale: string): Record<string, string> {
  const file = resolve(
    __dirname,
    `../src/core/i18n/locales/${scope}/${locale}.json`,
  );
  return JSON.parse(readFileSync(file, "utf-8")) as Record<string, string>;
}

describe("文案资源完整性", () => {
  it.each(SCOPES)("%s 下六种语言文件齐全", (scope) => {
    const dir = resolve(__dirname, `../src/core/i18n/locales/${scope}`);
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
        expect(title.trim()).not.toBe("");
      }
    }
  });

  it("设置页文案在六种语言下都包含必要字段", () => {
    for (const locale of EXTENSION_SUPPORTED_LANG_CODES) {
      const strings = getOptionsStrings(locale as ExtensionLangCode);
      expect(strings.optionsTitle).toBeTruthy();
      expect(strings.extensionLanguageLabel).toBeTruthy();
      expect(strings.forvoPageLanguageLabel).toBeTruthy();
      expect(strings.commonLanguagesLabel).toBeTruthy();
      expect(strings.otherLanguagesLabel).toBeTruthy();
      expect(strings.saveButton).toBeTruthy();
      expect(strings.saveSuccessMessage).toBeTruthy();
      expect(strings.saveErrorMessage).toBeTruthy();
    }
  });
});

describe("占位符与默认语言", () => {
  it.each(EXTENSION_SUPPORTED_LANG_CODES)(
    "%s 的右键菜单标题各自保留一个 %s 占位符",
    (locale) => {
      for (const action of ["SEARCH", "WORD_PAGE"] as const) {
        const title = getContextMenuTitle(locale, action);
        // Chrome 用 %s 替换选中的文本，漏掉或重复都会让菜单显示异常
        expect(title.match(/%s/g), `${locale}/${action}`).toHaveLength(1);
      }
    },
  );

  it("默认界面语言是简体中文", () => {
    expect(DEFAULT_EXTENSION_LANG_CODE).toBe("zh");
  });

  it("不传参数时取到的是简体中文文案", () => {
    expect(getOptionsStrings().optionsTitle).toContain("插件设置");
    expect(
      getContextMenuTitle(DEFAULT_EXTENSION_LANG_CODE, "SEARCH"),
    ).toContain("「%s」");
  });
});

describe("缺失文案的兜底", () => {
  it("缺失键用基准语言补齐", () => {
    expect(
      mergeWithFallback({ title: "Title", button: "Save" }, { title: "标题" }),
    ).toEqual({ title: "标题", button: "Save" });
  });

  it("空白值同样回退到基准语言", () => {
    expect(mergeWithFallback({ title: "Title" }, { title: "   " })).toEqual({
      title: "Title",
    });
  });

  it("完整覆盖时保留全部译文", () => {
    expect(
      mergeWithFallback(
        { title: "Title", button: "Save" },
        {
          title: "标题",
          button: "保存",
        },
      ),
    ).toEqual({ title: "标题", button: "保存" });
  });
});
