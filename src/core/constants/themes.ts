/**
 * 弹窗（设置页）的主题。
 *
 * 主题决定弹窗配色，也决定网页里悬浮按钮的底色（见下方 `POPUP_THEME_ACCENTS`）；
 * 右键菜单与 Forvo 页面仍是浏览器与官网自己的样式，不受影响。
 * 每个 id 都对应 `popup.css` 里的一段 `[data-theme="..."]` 变量覆盖，
 * 改 id 或增删主题时必须同步 CSS、`POPUP_THEME_ACCENTS` 与六份 `locales/options/*.json` 的文案键。
 */
export const POPUP_THEMES = [
  "teal",
  "indigo",
  "violet",
  "rose",
  "amber",
  "slate",
  "dark",
] as const;

/** 主题标识，作为 `data-theme` 属性值写进 `<html>`。 */
export type PopupTheme = (typeof POPUP_THEMES)[number];

/** 默认主题：teal 与图标徽章同色，最稳定。 */
export const DEFAULT_POPUP_THEME: PopupTheme = "teal";

/** 判断某个值是否为支持的主题，用于 reading 存储时的脏数据守卫。 */
export function isPopupTheme(value: unknown): value is PopupTheme {
  return (
    typeof value === "string" &&
    (POPUP_THEMES as readonly string[]).includes(value)
  );
}

/**
 * 每个主题在网页悬浮按钮上的取色。
 *
 * 悬浮按钮活在页面里，拿不到弹窗的样式表，所以这几个值必须在这里写死一份，
 * 与 `popup.css` 里对应的 `--primary` / `--primary-hover` / `--button-text`
 * 保持一致（`tests/constants.test.ts` 会比对，改一边忘了另一边会报错）。
 */
export interface ThemeAccent {
  /** 按钮底色，对应弹窗的主色。 */
  primary: string;
  /** 悬停底色，对应弹窗的主色加深档。 */
  primaryHover: string;
  /** 按钮文字色，深色主题要用深字才看得清。 */
  text: string;
  /** 投影颜色，跟着主色走，避免七种配色都拖一条灰影。 */
  ring: string;
}

/** 七套配色在悬浮按钮上的实际色值。 */
export const POPUP_THEME_ACCENTS: Record<PopupTheme, ThemeAccent> = {
  teal: {
    primary: "#0f766e",
    primaryHover: "#115e59",
    text: "#ffffff",
    ring: "rgb(15 118 110 / 0.35)",
  },
  indigo: {
    primary: "#4338ca",
    primaryHover: "#3730a3",
    text: "#ffffff",
    ring: "rgb(67 56 202 / 0.32)",
  },
  violet: {
    primary: "#6d28d9",
    primaryHover: "#5b21b6",
    text: "#ffffff",
    ring: "rgb(109 40 217 / 0.32)",
  },
  rose: {
    primary: "#be123c",
    primaryHover: "#9f1239",
    text: "#ffffff",
    ring: "rgb(190 18 60 / 0.28)",
  },
  amber: {
    primary: "#b45309",
    primaryHover: "#92400e",
    text: "#ffffff",
    ring: "rgb(180 83 9 / 0.28)",
  },
  slate: {
    primary: "#334155",
    primaryHover: "#1e293b",
    text: "#ffffff",
    ring: "rgb(51 65 85 / 0.28)",
  },
  dark: {
    primary: "#14b8a6",
    primaryHover: "#2dd4bf",
    text: "#06231f",
    ring: "rgb(20 184 166 / 0.35)",
  },
};

/** 取某个主题的悬浮按钮配色，非法值回退到默认主题。 */
export function getThemeAccent(theme: unknown): ThemeAccent {
  return POPUP_THEME_ACCENTS[isPopupTheme(theme) ? theme : DEFAULT_POPUP_THEME];
}
