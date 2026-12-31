/**
 * 选区归一化：首尾标点、空白压缩与按码点截断（含 emoji 边界）。
 */
import { describe, expect, it } from "vitest";

import { MAX_SELECTION_LENGTH } from "@/core/constants";
import { normalizeSelection } from "@/core/selection-text";

/** 文本里是否存在落单的代理项（`encodeURIComponent` 会因此抛 URIError）。 */
const LONE_SURROGATE =
  /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;

describe("normalizeSelection", () => {
  it("折叠连续空白并裁掉首尾空白", () => {
    expect(normalizeSelection("  Hello,\n  world  ")).toBe("Hello, world");
  });

  it("剥掉首尾的中英文标点", () => {
    expect(normalizeSelection("“Pronunciation”。")).toBe("Pronunciation");
  });

  it("整段都是标点时返回空串", () => {
    expect(normalizeSelection("。！？")).toBe("");
  });

  it("空值与非字符串输入返回空串", () => {
    expect(normalizeSelection("")).toBe("");
    expect(normalizeSelection(null)).toBe("");
    expect(normalizeSelection(undefined)).toBe("");
  });

  it("超过上限时按码点截断", () => {
    const result = normalizeSelection("a".repeat(MAX_SELECTION_LENGTH + 20));

    expect(Array.from(result)).toHaveLength(MAX_SELECTION_LENGTH);
  });

  it("截断落在 emoji 上时不留下孤立代理项", () => {
    // 99 个字母 + 一个 emoji + 一个字母：按码点算第 101 个字符才是字母，
    // 按 UTF-16 码元截断则会把 emoji 的代理对劈开，留下一个孤立的高位代理
    const result = normalizeSelection(
      `${"a".repeat(MAX_SELECTION_LENGTH - 1)}😀b`,
    );

    expect(result).toBe(`${"a".repeat(MAX_SELECTION_LENGTH - 1)}😀`);
    expect(result).not.toMatch(LONE_SURROGATE);
    expect(() => encodeURIComponent(result)).not.toThrow();
  });

  it("emoji 正好落在上限之后时整个丢掉", () => {
    const result = normalizeSelection("a".repeat(MAX_SELECTION_LENGTH) + "😀");

    expect(result).toBe("a".repeat(MAX_SELECTION_LENGTH));
    expect(result).not.toMatch(LONE_SURROGATE);
    expect(() => encodeURIComponent(result)).not.toThrow();
  });

  it("整段都是 emoji 时也按码点计数", () => {
    const result = normalizeSelection("😀".repeat(MAX_SELECTION_LENGTH + 5));

    expect(Array.from(result)).toHaveLength(MAX_SELECTION_LENGTH);
    expect(result).not.toMatch(LONE_SURROGATE);
  });
});
