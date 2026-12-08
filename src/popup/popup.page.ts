/**
 * 弹窗页逻辑：它就是设置页。
 *
 * 页面状态只有一个来源——`chrome.storage.local`：
 * 打开时读一次，保存时写一次，外部改动时再读一次。
 * 两个例外都源于「所见即所得」：切换界面语言只做即时预览，仍要按「保存」才落盘；
 * 主题则点了就写，因为页面里的悬浮按钮要靠存储变化才能同步换色。
 */
import {
  DEFAULT_EXTENSION_LANG_CODE,
  DEFAULT_FORVO_LANG_CODE,
  DEFAULT_POPUP_THEME,
  POPUP_THEMES,
  STORAGE_KEYS,
  isExtensionLangCode,
  isForvoLangCode,
  type ExtensionLangCode,
  type PopupTheme,
} from "@/core/constants";
import {
  getExtensionLanguageItems,
  getForvoLanguageGroups,
  getOptionsStrings,
  type OptionsStrings,
} from "@/core/i18n";
import { settingsStorage, type ExtensionOptions } from "@/core/settings";
import { translateDom } from "@/shared/dom-i18n";
import { onLocalStorageChange } from "@/shared/storage-watch";

import { dom } from "./dom";
import { renderGroupedLanguageOptions, renderLanguageOptions } from "./selects";

/**
 * 主题 id → 文案键。
 *
 * 新增主题要同步三处：`POPUP_THEMES`、本映射、`popup.css` 的 `[data-theme]` 变量块，
 * 以及六份 `locales/options/*.json` 的对应键，漏一处 i18n 测试就会报错。
 */
const THEME_LABEL_KEYS = {
  teal: "themeTeal",
  indigo: "themeIndigo",
  violet: "themeViolet",
  rose: "themeRose",
  amber: "themeAmber",
  pink: "themePink",
  forest: "themeForest",
  slate: "themeSlate",
  sky: "themeSky",
  lime: "themeLime",
  fuchsia: "themeFuchsia",
  navy: "themeNavy",
  dark: "themeDark",
  midnight: "themeMidnight",
} as const satisfies Record<PopupTheme, keyof OptionsStrings>;

/** 当前选中的主题。点色板即写盘，这里与存储保持一致。 */
let selectedPopupTheme: PopupTheme = DEFAULT_POPUP_THEME;

/** 换色过渡与涟漪的收尾定时器：连点色板时只保留最后一个。 */
let themeTransitionTimer: number | undefined;
let themeRippleTimer: number | undefined;

/** 保存按钮的按压波纹与完成扫光定时器。 */
let savePressTimer: number | undefined;
let buttonSheenTimer: number | undefined;

/** 状态提示的退场定时器。 */
let statusTimer: number | undefined;

/** 成功提示停留时长：够看清，又不至于一直挡着页脚的版本号。 */
const SUCCESS_MESSAGE_DURATION = 2400;

/** 涟漪起点：相对卡片宽高的百分比，正好喂给 CSS 的 radial-gradient。 */
interface RippleOrigin {
  x: number;
  y: number;
}

/**
 * 写状态行；空字符串即清空。
 *
 * 文本直接替换不会重播动画，所以先摘掉动画类、强制回流一次再挂回去，
 * 连续两次保存（成功→失败）也能各播一遍。
 */
function setStatus(
  message: string,
  tone: "success" | "error" | "none" = "none",
): void {
  const { statusMessage } = dom;

  statusMessage.textContent = message;
  statusMessage.classList.toggle("is-success", tone === "success");
  statusMessage.classList.toggle("is-error", tone === "error");
  statusMessage.classList.toggle("is-shaking", tone === "error");
  statusMessage.classList.remove("is-entering");

  window.clearTimeout(statusTimer);

  if (!message) return;

  void statusMessage.offsetWidth;
  statusMessage.classList.add("is-entering");

  // 成功提示自己退场，版本号才能回到页脚；失败提示留在屏幕上等用户处理
  if (tone === "success") {
    statusTimer = window.setTimeout(() => {
      setStatus("");
    }, SUCCESS_MESSAGE_DURATION);
  }
}

/**
 * 把主题写到 `<html data-theme="...">`，由 CSS 接管配色。
 *
 * 用属性而不是 class，是为了在开发者工具里一眼看出当前主题。
 */
function applyTheme(theme: PopupTheme): void {
  document.documentElement.dataset.theme = theme;
}

/** 从下拉框读界面语言，非法值退回默认，供预览时取文案。 */
function resolveFormExtensionLang(): ExtensionLangCode {
  const langCode = dom.extensionLangSelect.value;

  return isExtensionLangCode(langCode) ? langCode : DEFAULT_EXTENSION_LANG_CODE;
}

/**
 * 重建主题色板：每个主题一个圆点，选中态用 aria-pressed 标记。
 *
 * 文案随界面语言走，因此换语言后要重新渲染一遍（`renderTranslations` 里调用）。
 */
function renderThemeSwatches(
  theme: PopupTheme,
  translations: OptionsStrings,
): void {
  dom.themeSwatches.replaceChildren(
    ...POPUP_THEMES.map((themeId) => {
      const swatch = document.createElement("button");
      const label = translations[THEME_LABEL_KEYS[themeId]];

      swatch.type = "button";
      swatch.className = "swatch";
      swatch.dataset.theme = themeId;
      swatch.setAttribute("aria-pressed", String(themeId === theme));
      swatch.title = label;
      swatch.setAttribute("aria-label", label);
      swatch.addEventListener("click", () => selectTheme(themeId));

      return swatch;
    }),
  );
}

/**
 * 给整页换色临时打开 0.18s 过渡。
 *
 * 只在这一刻挂 `is-theme-transition`，播完就摘：首屏渲染与保存都不走过渡，
 * 否则一进弹窗就看着颜色慢慢爬上来。
 */
function beginThemeTransition(): void {
  const root = document.documentElement;

  root.classList.add("is-theme-transition");
  window.clearTimeout(themeTransitionTimer);
  themeTransitionTimer = window.setTimeout(() => {
    root.classList.remove("is-theme-transition");
  }, 360);
}

/** 卡片本身：涟漪与落定动画都挂在它身上。 */
function getCard(): HTMLElement | null {
  return dom.themeSwatches.closest<HTMLElement>(".card");
}

/**
 * 量出被点色点相对卡片的中心坐标。
 *
 * 必须在重建色板之前调用：节点一旦被替换，`getBoundingClientRect` 会归零。
 */
function measureRippleOrigin(swatch: HTMLElement | null): RippleOrigin | null {
  const card = getCard();
  if (!swatch || !card) return null;

  const cardRect = card.getBoundingClientRect();
  const swatchRect = swatch.getBoundingClientRect();
  if (cardRect.width === 0 || cardRect.height === 0) return null;

  return {
    x:
      ((swatchRect.left + swatchRect.width / 2 - cardRect.left) /
        cardRect.width) *
      100,
    y:
      ((swatchRect.top + swatchRect.height / 2 - cardRect.top) /
        cardRect.height) *
      100,
  };
}

/** 从色点位置向外扩散一层新主色光，配合卡片 0.985 → 1 的落定。 */
function playThemeRipple(origin: RippleOrigin | null): void {
  const card = getCard();
  if (!card || !origin) return;

  card.style.setProperty("--ripple-x", `${origin.x}%`);
  card.style.setProperty("--ripple-y", `${origin.y}%`);
  card.classList.remove("is-rippling");
  void card.offsetWidth;
  card.classList.add("is-rippling");

  window.clearTimeout(themeRippleTimer);
  themeRippleTimer = window.setTimeout(() => {
    card.classList.remove("is-rippling");
  }, 560);
}

/**
 * 让刚选中的色点弹一下。
 *
 * 色板按钮是每次重新渲染的，所以必须在新节点上加类；
 * `prefers-reduced-motion` 下 CSS 已把动画关掉，这里照常加类也无害。
 */
function popThemeSwatch(theme: PopupTheme): void {
  const swatch = dom.themeSwatches.querySelector<HTMLButtonElement>(
    `[data-theme="${theme}"]`,
  );

  if (!swatch) return;
  swatch.classList.add("is-popping");
  window.setTimeout(() => swatch.classList.remove("is-popping"), 160);
}

/**
 * 点色板：立即套用配色并更新选中态，同时把主题落盘。
 *
 * 配色是全插件共用的外观——弹窗自己换色了，页面里的 Forvo 悬浮按钮也得跟着变，
 * 而它只能通过存储变化知道这件事。所以主题不走「按保存才生效」，
 * 点了就写；保存按钮仍负责语言与两个开关。
 */
function selectTheme(theme: PopupTheme): void {
  // 先量坐标：下面重建色板会把旧节点换掉
  const rippleOrigin = measureRippleOrigin(
    dom.themeSwatches.querySelector<HTMLElement>(`[data-theme="${theme}"]`),
  );

  selectedPopupTheme = theme;
  beginThemeTransition();
  applyTheme(theme);
  renderThemeSwatches(theme, getOptionsStrings(resolveFormExtensionLang()));
  playThemeRipple(rippleOrigin);
  popThemeSwatch(theme);
  setStatus("");

  void settingsStorage.savePopupTheme(theme).catch((error: unknown) => {
    // 存不进去只影响「下次打开还是旧色」，当前预览仍然有效
    console.warn("[popup] 保存主题失败", error);
  });
}

/** 按界面语言刷新页面文案，并同步 `<html lang>`（影响字体与断行）。 */
function renderTranslations(langCode: ExtensionLangCode): void {
  const translations = getOptionsStrings(langCode);

  document.documentElement.lang = langCode;
  translateDom(translations);
  renderThemeSwatches(selectedPopupTheme, translations);
}

/** 重建两个下拉框，选中值取自传入设置。 */
function renderLanguageSelects(options: ExtensionOptions): void {
  const translations = getOptionsStrings(options.extensionLangCode);

  renderLanguageOptions(
    dom.extensionLangSelect,
    getExtensionLanguageItems(),
    options.extensionLangCode,
  );

  renderGroupedLanguageOptions(
    dom.forvoPageLangSelect,
    getForvoLanguageGroups({
      common: translations.commonLanguagesLabel,
      other: translations.otherLanguagesLabel,
    }),
    options.forvoPageLangCode,
  );
}

/** 把两个选中行为开关刷成传入设置的状态。 */
function renderToggles(options: ExtensionOptions): void {
  dom.showSelectionButtonCheckbox.checked = options.showSelectionButton;
  dom.jumpOnDoubleClickCheckbox.checked = options.jumpOnDoubleClick;
}

/**
 * 读取表单当前值。
 *
 * 值来自 DOM 与模块状态，可能是扩展更新后已不支持的旧代码，所以照样过一遍守卫、
 * 非法就退回默认值。开关只可能来自 checkbox，读出来天然是布尔值。
 */
function readOptionsFromForm(): ExtensionOptions {
  const extensionLangCode = dom.extensionLangSelect.value;
  const forvoPageLangCode = dom.forvoPageLangSelect.value;

  return {
    extensionLangCode: isExtensionLangCode(extensionLangCode)
      ? extensionLangCode
      : DEFAULT_EXTENSION_LANG_CODE,
    forvoPageLangCode: isForvoLangCode(forvoPageLangCode)
      ? forvoPageLangCode
      : DEFAULT_FORVO_LANG_CODE,
    showSelectionButton: dom.showSelectionButtonCheckbox.checked,
    jumpOnDoubleClick: dom.jumpOnDoubleClickCheckbox.checked,
    popupTheme: selectedPopupTheme,
  };
}

/** 从存储重读设置并刷新界面。 */
async function refreshFromStorage(): Promise<void> {
  const options = await settingsStorage.loadOptions();

  selectedPopupTheme = options.popupTheme;
  applyTheme(selectedPopupTheme);
  renderTranslations(options.extensionLangCode);
  renderLanguageSelects(options);
  renderToggles(options);
}

/**
 * 保存按钮的按压波纹：从鼠标落点铺开一层白光。
 *
 * 键盘回车触发的 click 没有真实坐标（`detail` 为 0），退回按钮中心。
 */
function playButtonPress(event: MouseEvent): void {
  const button = dom.saveSettingsButton;
  const rect = button.getBoundingClientRect();
  const hasPointer = event.detail > 0 && rect.width > 0 && rect.height > 0;

  button.style.setProperty(
    "--press-x",
    `${hasPointer ? ((event.clientX - rect.left) / rect.width) * 100 : 50}%`,
  );
  button.style.setProperty(
    "--press-y",
    `${hasPointer ? ((event.clientY - rect.top) / rect.height) * 100 : 50}%`,
  );
  button.classList.remove("is-pressing");
  void button.offsetWidth;
  button.classList.add("is-pressing");

  window.clearTimeout(savePressTimer);
  savePressTimer = window.setTimeout(() => {
    button.classList.remove("is-pressing");
  }, 400);
}

/**
 * 保存成功后让一道白光从按钮左侧扫到右侧。
 *
 * 不换底色也不换文案：结果提示交给状态行，按钮只负责「动作完成」的手感。
 */
function playButtonDoneSheen(): void {
  const button = dom.saveSettingsButton;

  button.classList.remove("is-done");
  void button.offsetWidth;
  button.classList.add("is-done");

  window.clearTimeout(buttonSheenTimer);
  buttonSheenTimer = window.setTimeout(() => {
    button.classList.remove("is-done");
  }, 480);
}

/** 保存设置，成功 / 失败都写在状态行里，不弹阻塞式 alert。 */
async function saveSettings(): Promise<void> {
  const options = readOptionsFromForm();
  // 先按「即将生效」的语言取文案，成功提示才不会还是旧语言
  const translations = getOptionsStrings(options.extensionLangCode);

  try {
    await settingsStorage.saveOptions(options);
    renderTranslations(options.extensionLangCode);
    renderLanguageSelects(options);
    playButtonDoneSheen();
    setStatus(translations.saveSuccessMessage, "success");
  } catch (error: unknown) {
    console.error("[popup] 保存设置失败", error);
    setStatus(translations.saveErrorMessage, "error");
  }
}

/**
 * 初始化弹窗：加载设置、渲染文案与下拉框、绑定切换与保存。
 *
 * @example
 * // src/popup/popup.ts
 * initPopupPage().catch((error) => console.error(error));
 */
/**
 * 把扩展版本号填进页脚。
 *
 * 直接问 manifest，不写死常量：版本号只在 package.json / dist 里维护一份，
 * 这里跟着走，发版后弹窗里看到的立刻就是新号。
 */
function renderVersion(): void {
  const version = chrome.runtime?.getManifest?.().version;
  dom.versionLabel.textContent = version ? `v${version}` : "";
}

export async function initPopupPage(): Promise<void> {
  renderVersion();
  await refreshFromStorage();

  // 切界面语言时即时预览：只改文案与分组标题，落盘仍靠「保存」
  dom.extensionLangSelect.addEventListener("change", () => {
    const nextOptions = readOptionsFromForm();
    renderTranslations(nextOptions.extensionLangCode);
    renderLanguageSelects(nextOptions);
    setStatus("");
  });

  dom.saveSettingsButton.addEventListener("click", (event) => {
    playButtonPress(event);
    // 事件回调不接 Promise，把失败留在 saveSettings 内部处理
    void saveSettings();
  });

  // 别的上下文改了界面语言（例如后台重建菜单）时，弹窗文案跟着刷新
  onLocalStorageChange(STORAGE_KEYS.EXTENSION_LANG_CODE, (nextValue) => {
    if (!isExtensionLangCode(nextValue)) return;
    void refreshFromStorage();
  });
}
