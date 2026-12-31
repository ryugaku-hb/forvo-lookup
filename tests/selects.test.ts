// @vitest-environment happy-dom

/**
 * 语言下拉框渲染：平铺与分组、选中态与整体重建。
 */
import { beforeEach, describe, expect, it } from "vitest";

import type { LanguageGroup, LanguageItem } from "@/core/constants";
import {
  renderGroupedLanguageOptions,
  renderLanguageOptions,
} from "@/popup/selects";

const LANGUAGES: LanguageItem[] = [
  { code: "en", name: "English" },
  { code: "ja", name: "日本語" },
];

function createSelect(): HTMLSelectElement {
  const select = document.createElement("select");
  document.body.append(select);
  return select;
}

beforeEach(() => {
  document.body.innerHTML = "";
});

describe("renderLanguageOptions", () => {
  it("按顺序生成 option 并选中指定语言", () => {
    const select = createSelect();

    renderLanguageOptions(select, LANGUAGES, "ja");

    expect(Array.from(select.options, (option) => option.value)).toEqual([
      "en",
      "ja",
    ]);
    expect(select.value).toBe("ja");
    expect(select.options[1]?.textContent).toBe("日本語");
  });

  it("传入已不支持的语言代码时退回第一个选项", () => {
    const select = createSelect();

    renderLanguageOptions(select, LANGUAGES, "de");

    expect(select.value).toBe("en");
  });

  it("重建时不会残留上一次的选项", () => {
    const select = createSelect();

    renderLanguageOptions(
      select,
      [...LANGUAGES, { code: "ko", name: "한국어" }],
      "ko",
    );
    renderLanguageOptions(select, LANGUAGES, "en");

    expect(select.options).toHaveLength(2);
    expect(select.value).toBe("en");
  });
});

describe("renderGroupedLanguageOptions", () => {
  const groups: LanguageGroup[] = [
    { label: "常用语言", items: LANGUAGES },
    { label: "其他语言", items: [{ code: "ko", name: "한국어" }] },
  ];

  it("按分组生成 optgroup，并选中跨组的语言", () => {
    const select = createSelect();

    renderGroupedLanguageOptions(select, groups, "ko");

    const optgroups = Array.from(select.querySelectorAll("optgroup"));
    expect(optgroups.map((group) => group.label)).toEqual([
      "常用语言",
      "其他语言",
    ]);
    expect(optgroups[0]?.querySelectorAll("option")).toHaveLength(2);
    expect(select.value).toBe("ko");
  });

  it("分组标题变化后整体重建，不保留旧分组", () => {
    const select = createSelect();

    renderGroupedLanguageOptions(select, groups, "en");
    renderGroupedLanguageOptions(
      select,
      [{ label: "Languages", items: LANGUAGES }],
      "ja",
    );

    expect(select.querySelectorAll("optgroup")).toHaveLength(1);
    expect(select.querySelector("optgroup")?.label).toBe("Languages");
    expect(select.value).toBe("ja");
  });
});
