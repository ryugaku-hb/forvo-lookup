/**
 * 弹窗（设置页）的主题。
 *
 * 主题只影响弹窗本身的配色，不影响网页里的悬浮按钮、右键菜单与 Forvo 页面；
 * 每个 id 都对应 `popup.css` 里的一段 `[data-theme="..."]` 变量覆盖，
 * 改 id 或增删主题时必须同步 CSS 与六份 `locales/options/*.json` 的文案键。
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
