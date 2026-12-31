/**
 * Forvo URL 构造与站点判定：语言子域、查询词编码与详情页路径。
 */
import { describe, expect, it } from "vitest";

import { buildForvoUrl, isForvoHost } from "@/core/forvo-url";

describe("buildForvoUrl", () => {
  it("英文使用主域名，路径为 search", () => {
    expect(buildForvoUrl("hello", "SEARCH", "en")).toBe(
      "https://forvo.com/search/hello",
    );
  });

  it("非英文语言使用语言子域名", () => {
    expect(buildForvoUrl("hello", "SEARCH", "ja")).toBe(
      "https://ja.forvo.com/search/hello",
    );
  });

  it("单词详情页走 /word 路径", () => {
    expect(buildForvoUrl("hello", "WORD_PAGE", "ja")).toBe(
      "https://ja.forvo.com/word/hello",
    );
  });

  it("未传语言时使用默认语言（zh）", () => {
    expect(buildForvoUrl("你好")).toBe(
      "https://zh.forvo.com/search/%E4%BD%A0%E5%A5%BD",
    );
  });

  it("对包含空格与特殊符号的文本做 URL 编码", () => {
    expect(buildForvoUrl("a b&c#d", "SEARCH", "en")).toBe(
      "https://forvo.com/search/a%20b%26c%23d",
    );
  });

  it("查询文本为空时抛错", () => {
    expect(() => buildForvoUrl("", "SEARCH", "en")).toThrow(/无效的查询文本/);
  });

  it("查询文本不是字符串时抛错", () => {
    expect(() =>
      buildForvoUrl(123 as unknown as string, "SEARCH", "en"),
    ).toThrow(/无效的查询文本/);
  });

  it("不支持的菜单动作抛错", () => {
    expect(() =>
      buildForvoUrl("hello", "UNKNOWN" as unknown as "SEARCH", "en"),
    ).toThrow(/不支持的菜单动作/);
  });
});

describe("isForvoHost", () => {
  it("认主域与语言子域", () => {
    expect(isForvoHost("forvo.com")).toBe(true);
    expect(isForvoHost("ja.forvo.com")).toBe(true);
    expect(isForvoHost("ZH.Forvo.com")).toBe(true);
  });

  it("不误伤名字里带 forvo 的非 Forvo 站点", () => {
    expect(isForvoHost("notforvo.com")).toBe(false);
    expect(isForvoHost("forvo.com.evil.io")).toBe(false);
    expect(isForvoHost("localhost")).toBe(false);
  });
});
