/**
 * `_locales` 与 manifest 的本地化一致性：目录清单、键集合与占位符。
 */
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { EXTENSION_SUPPORTED_LANG_CODES } from "@/core/constants";

const publicDir = new URL("../src/public/", import.meta.url);
const manifest = JSON.parse(
  readFileSync(new URL("manifest.json", publicDir), "utf8"),
) as Record<string, unknown>;

/** 扩展内部语言代码 → `_locales` 目录名（Chrome 用 zh_CN 而不是 zh）。 */
function toChromeLocale(langCode: string): string {
  return langCode === "zh" ? "zh_CN" : langCode;
}

/**
 * 目录清单直接从支持的界面语言推导。
 *
 * 这样新增一门语言只改 `constants/languages.ts`，`_locales` 没跟上时测试就会报错，
 * 不用再回来维护第二份语言列表。
 */
const EXPECTED_LOCALES = EXTENSION_SUPPORTED_LANG_CODES.map(toChromeLocale);

type Messages = Record<string, { message: string }>;

function readMessages(locale: string): Messages {
  return JSON.parse(
    readFileSync(
      new URL(`_locales/${locale}/messages.json`, publicDir),
      "utf8",
    ),
  ) as Messages;
}

function placeholdersIn(value: string): string[] {
  return [...value.matchAll(/__MSG_(\w+)__/g)].map((match) => match[1] ?? "");
}

describe("manifest 的本地化占位", () => {
  it("名称、描述与按钮标题都走 __MSG__，不再硬编码中文", () => {
    expect(manifest.name).toBe("__MSG_extensionName__");
    expect(manifest.description).toBe("__MSG_extensionDescription__");
    expect((manifest.action as Record<string, unknown>).default_title).toBe(
      "__MSG_actionTitle__",
    );
  });

  it("使用 __MSG__ 时声明了 default_locale", () => {
    expect(manifest.default_locale).toBe("zh_CN");
  });

  it("manifest 里的每个占位键都能在默认语言里取到", () => {
    const defaultLocale = manifest.default_locale as string;
    const messages = readMessages(defaultLocale);
    const used = [
      manifest.name,
      manifest.description,
      (manifest.action as Record<string, unknown>).default_title,
    ]
      .filter((value): value is string => typeof value === "string")
      .flatMap(placeholdersIn);

    expect(used.length).toBe(3);
    for (const key of used) {
      expect(messages[key]?.message).toBeTruthy();
    }
  });
});

describe("_locales 目录内容", () => {
  it("恰好覆盖插件界面支持的六种语言", () => {
    const dirs = readdirSync(new URL("_locales/", publicDir)).sort();
    expect(dirs).toEqual([...EXPECTED_LOCALES].sort());
  });

  it("六个语言文件的键集合一致且文案非空", () => {
    const reference = Object.keys(readMessages("zh_CN")).sort();

    for (const locale of EXPECTED_LOCALES) {
      const messages = readMessages(locale);
      expect(Object.keys(messages).sort(), `${locale} 的键集合`).toEqual(
        reference,
      );

      for (const [key, entry] of Object.entries(messages)) {
        expect(entry.message.trim(), `${locale}.${key} 不能为空`).not.toBe("");
      }
    }
  });

  it("默认语言不是中文环境时也能取到名称与描述", () => {
    for (const locale of EXPECTED_LOCALES) {
      const messages = readMessages(locale);
      expect(messages.extensionName?.message).toBeTruthy();
      expect(messages.extensionDescription?.message).toBeTruthy();
    }
  });
});
