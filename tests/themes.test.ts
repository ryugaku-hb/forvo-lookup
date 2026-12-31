/**
 * 主题数据与生成样式：变量块、色点、对比度（WCAG AA）与文案键。
 */
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  DEFAULT_POPUP_THEME,
  EXTENSION_SUPPORTED_LANG_CODES,
  POPUP_THEMES,
  POPUP_THEME_ACCENTS,
  buildThemeCss,
  getThemeAccent,
  getThemeLabelKey,
  getThemeTokens,
  isPopupTheme,
} from "@/core/constants";
import { getOptionsStrings } from "@/core/i18n";

import { MIN_CONTRAST, contrastRatio } from "./color-contrast";

/** 从生成的 CSS 里截出某个选择器对应的声明块。 */
function readBlock(css: string, selector: string): string {
  const start = css.indexOf(`${selector} {`);
  if (start === -1) return "";

  return css.slice(start, css.indexOf("}", start));
}

/** 生成一次，后面各条用例都对着这份文本校验。 */
const GENERATED_CSS = buildThemeCss();

describe("主题数据", () => {
  it("每套主题都有合法的悬浮按钮取色", () => {
    for (const theme of POPUP_THEMES) {
      const accent = getThemeAccent(theme);

      expect(accent.primary, theme).toMatch(/^#[0-9a-f]{6}$/);
      expect(accent.primaryHover, theme).toMatch(/^#[0-9a-f]{6}$/);
      expect(accent.text, theme).toMatch(/^#[0-9a-f]{6}$/);
      expect(accent.ring, theme).toMatch(/^rgb\(/);
    }
  });

  it("悬浮按钮取色就是弹窗变量的同一份值，不用另抄一遍", () => {
    for (const theme of POPUP_THEMES) {
      const tokens = getThemeTokens(theme);

      expect(POPUP_THEME_ACCENTS[theme]).toEqual({
        primary: tokens.primary,
        primaryHover: tokens.primaryHover,
        text: tokens.buttonText,
        ring: tokens.primaryRing,
      });
    }
  });

  it("非法主题回退到默认取色", () => {
    expect(isPopupTheme("midnight")).toBe(true);
    expect(isPopupTheme("nope")).toBe(false);
    expect(isPopupTheme(undefined)).toBe(false);
    expect(getThemeAccent("nope")).toEqual(getThemeAccent(DEFAULT_POPUP_THEME));
    expect(getThemeAccent(undefined)).toEqual(
      getThemeAccent(DEFAULT_POPUP_THEME),
    );
  });
});

describe("生成的弹窗主题 CSS", () => {
  it("默认主题写成 :root，其余每套各有一个 data-theme 块", () => {
    const defaultAccent = getThemeAccent(DEFAULT_POPUP_THEME);
    expect(readBlock(GENERATED_CSS, ":root")).toContain(
      `--primary: ${defaultAccent.primary};`,
    );

    for (const theme of POPUP_THEMES) {
      if (theme === DEFAULT_POPUP_THEME) continue;

      const block = readBlock(GENERATED_CSS, `:root[data-theme="${theme}"]`);
      const accent = getThemeAccent(theme);

      expect(block, theme).toContain(`--primary: ${accent.primary};`);
      expect(block, theme).toContain(
        `--primary-hover: ${accent.primaryHover};`,
      );
      expect(block, theme).toContain(`--primary-ring: ${accent.ring};`);
    }
  });

  it("每套主题都有色点，深色主题额外给一圈描边", () => {
    for (const theme of POPUP_THEMES) {
      expect(
        readBlock(GENERATED_CSS, `.swatch[data-theme="${theme}"]`),
        theme,
      ).toContain("--swatch:");
    }

    expect(readBlock(GENERATED_CSS, '.swatch[data-theme="dark"]')).toContain(
      "border-color: #8b9099;",
    );
    expect(
      readBlock(GENERATED_CSS, '.swatch[data-theme="midnight"]'),
    ).toContain("border-color: #38bdf8;");
  });

  it("深色主题重画下拉箭头，浅色主题沿用默认描边", () => {
    expect(GENERATED_CSS).toContain(':root[data-theme="dark"] .select {');
    expect(GENERATED_CSS).toContain(':root[data-theme="midnight"] .select {');
    expect(GENERATED_CSS).not.toContain(':root[data-theme="teal"] .select {');
  });

  it("popup.css 里不再手写配色，避免出现第二份数据源", () => {
    const popupCss = readFileSync(
      new URL("../src/popup/popup.css", import.meta.url),
      "utf8",
    );

    expect(popupCss).not.toContain("[data-theme=");
    expect(popupCss).not.toContain("--primary:");
    expect(popupCss).not.toContain("--swatch: ");
  });
});

describe("主题对比度（WCAG AA）", () => {
  it.each(POPUP_THEMES)("%s 的正文与标签在卡片上足够清楚", (theme) => {
    const tokens = getThemeTokens(theme);

    // 卡片里同时有正文、标签与分组标题三类文字，都要过 AA 的普通字号门槛
    for (const [name, color] of [
      ["正文", tokens.text],
      ["标签", tokens.label],
      ["弱化文字", tokens.muted],
    ] as const) {
      expect(
        contrastRatio(color, tokens.surface),
        `${theme} ${name} 对卡片底色`,
      ).toBeGreaterThanOrEqual(MIN_CONTRAST);
    }

    expect(
      contrastRatio(tokens.text, tokens.bg),
      `${theme} 正文对页面底色`,
    ).toBeGreaterThanOrEqual(MIN_CONTRAST);
  });

  it.each(POPUP_THEMES)("%s 的按钮文字在主色上足够清楚", (theme) => {
    const tokens = getThemeTokens(theme);

    expect(
      contrastRatio(tokens.buttonText, tokens.primary),
      `${theme} 按钮文字`,
    ).toBeGreaterThanOrEqual(MIN_CONTRAST);
  });

  it.each(POPUP_THEMES)("%s 的成功与失败提示在卡片上足够清楚", (theme) => {
    const tokens = getThemeTokens(theme);

    expect(
      contrastRatio(tokens.success, tokens.surface),
      `${theme} 成功提示`,
    ).toBeGreaterThanOrEqual(MIN_CONTRAST);
    expect(
      contrastRatio(tokens.danger, tokens.surface),
      `${theme} 失败提示`,
    ).toBeGreaterThanOrEqual(MIN_CONTRAST);
  });
});

describe("主题文案", () => {
  it("六种界面语言都按同一规则准备了主题文案", () => {
    for (const locale of EXTENSION_SUPPORTED_LANG_CODES) {
      const strings = getOptionsStrings(locale);

      for (const theme of POPUP_THEMES) {
        const key = getThemeLabelKey(theme);
        expect(strings[key], `${locale}/${key}`).toBeTruthy();
      }
    }
  });

  it("文案键由主题 id 推导，首字母大写", () => {
    expect(getThemeLabelKey("teal")).toBe("themeTeal");
    expect(getThemeLabelKey("midnight")).toBe("themeMidnight");
  });
});
