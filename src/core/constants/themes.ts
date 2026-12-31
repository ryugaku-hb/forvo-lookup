/**
 * 弹窗（设置页）的主题数据，也是配色唯一的数据源。
 *
 * 一套配色同时决定三处外观：
 * - 弹窗自身：`bg` / `label` / `primary` 等变量，由 `buildThemeCss()` 生成 CSS；
 * - 网页里的悬浮按钮：拿不到弹窗样式表，由 `getThemeAccent()` 转成几个色值；
 * - 设置页的色点：`swatch` / `swatchBorder`。
 *
 * 改色只改这里的 `BASE_THEME_TOKENS` 与 `POPUP_THEME_DEFINITIONS`：
 * 生成出来的 CSS 会进构建产物，测试只校验生成结果，不再和手写的第二份配色对齐。
 * 新增主题还需要补六份 `locales/options/*.json` 的 `theme<Id>` 文案，`getThemeLabelKey`
 * 按 id 推出键名，漏翻会被测试拦下。
 */
export const POPUP_THEMES = [
  // 第一行：冷色，从青绿一路走到樱粉
  "teal",
  "sky",
  "navy",
  "indigo",
  "violet",
  "fuchsia",
  "pink",
  // 第二行：暖色 → 中性 → 深色
  "rose",
  "amber",
  "lime",
  "forest",
  "slate",
  "dark",
  "midnight",
] as const;

/** 主题标识，作为 `data-theme` 属性值写进 `<html>`。 */
export type PopupTheme = (typeof POPUP_THEMES)[number];

/** 默认主题：teal 与图标徽章同色，最稳定。 */
export const DEFAULT_POPUP_THEME: PopupTheme = "teal";

/**
 * 判断某个值是否为支持的主题，用于读取存储时的脏数据守卫。
 *
 * @param value - 任意值，主题可能来自已删除主题的旧版本。
 * @returns 为 true 时把类型收窄为 `PopupTheme`。
 */
export function isPopupTheme(value: unknown): value is PopupTheme {
  return (
    typeof value === "string" &&
    (POPUP_THEMES as readonly string[]).includes(value)
  );
}

/** 一套主题解析后的全部取色，与 `popup.css` 的 CSS 变量一一对应。 */
export interface PopupThemeTokens {
  /** 弹窗底色。 */
  bg: string;
  /** 卡片表面色。 */
  surface: string;
  /** 正文色。 */
  text: string;
  /** 标签文字色。 */
  label: string;
  /** 分组标题这类弱化文字。 */
  muted: string;
  /** 描边色。 */
  border: string;
  /** 开关关闭态轨道。 */
  switchOff: string;
  /** 主色，也是悬浮按钮底色。 */
  primary: string;
  /** 主色悬停档，也是悬浮按钮悬停色。 */
  primaryHover: string;
  /** 主色的焦点环 / 按钮投影色。 */
  primaryRing: string;
  /** 主色按钮上的文字色。 */
  buttonText: string;
  /** 成功提示色。 */
  success: string;
  /** 失败提示色。 */
  danger: string;
  /** 卡片投影。 */
  shadow: string;
}

/**
 * 默认主题（teal）的全部变量，生成成 `:root` 块。
 *
 * 其余主题只写与这里不同的项：CSS 变量会自然继承 `:root` 的值，
 * 不必每套配色都抄一遍白色表面、成功绿、失败红。
 */
const BASE_THEME_TOKENS = {
  bg: "#f3f4f6", // gray-100
  surface: "#ffffff",
  text: "#111827", // gray-900
  label: "#374151", // gray-700
  muted: "#6b7280", // gray-500
  border: "#d1d5db", // gray-300
  switchOff: "#d1d5db",
  primary: "#0f766e", // teal-700：比通用蓝更稳重，也不与成功绿/报错红撞色
  primaryHover: "#115e59", // teal-800
  primaryRing: "rgb(15 118 110 / 0.35)",
  buttonText: "#ffffff",
  success: "#15803d", // green-700：白底上对比度 5.0，green-600 只有 3.3 达不到 AA
  danger: "#dc2626", // red-600
  shadow: "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",
} as const satisfies PopupThemeTokens;

/** 深色主题共用的投影：底色变深后，原来那层淡灰影几乎看不见。 */
const DARK_SHADOW =
  "0 10px 15px -3px rgb(0 0 0 / 0.5), 0 4px 6px -4px rgb(0 0 0 / 0.4)";

/** 单套主题相对默认值的差异，以及只在色板上用到的展示色。 */
interface PopupThemeDefinition {
  /** 弹窗 CSS 变量的覆盖，未列出的沿用 `:root`。 */
  tokens?: Partial<PopupThemeTokens>;
  /** 色点填充色，默认取主色。 */
  swatch?: string;
  /** 色点描边色，深色主题在深底上需要一圈亮边才分得清。 */
  swatchBorder?: string;
  /** 深色主题下自绘下拉箭头的描边色，否则箭头会消失在深色背景里。 */
  chevron?: string;
}

/**
 * 十四套配色的具体取色。
 *
 * `Record<PopupTheme, ...>` 会强制每套主题都在这里有一条记录，
 * 往 `POPUP_THEMES` 里加 id 却忘了补色值，类型检查就会报错。
 */
const POPUP_THEME_DEFINITIONS: Record<PopupTheme, PopupThemeDefinition> = {
  // 与 `BASE_THEME_TOKENS` 同色，无需覆盖
  teal: {},
  // 天蓝：最通用的「链接蓝」，配长词表也不刺眼
  sky: {
    tokens: {
      bg: "#f2f8fc",
      label: "#1f3a4d",
      muted: "#5b7284",
      border: "#d6e4ee",
      switchOff: "#d3e0ea",
      primary: "#0369a1", // sky-700
      primaryHover: "#075985",
      primaryRing: "rgb(3 105 161 / 0.3)",
    },
  },
  // 藏青：比靛蓝更暗更沉，偏正式
  navy: {
    tokens: {
      bg: "#f2f4fa",
      label: "#2a3350",
      muted: "#5f6a86",
      border: "#d8ddec",
      switchOff: "#d5dbeb",
      primary: "#1e3a8a", // blue-900
      primaryHover: "#172554",
      primaryRing: "rgb(30 58 138 / 0.3)",
    },
  },
  // 靛蓝：偏工具感，冷色里最清醒的一档
  indigo: {
    tokens: {
      bg: "#f4f4f8",
      label: "#3f3f46",
      border: "#d9d9e3",
      switchOff: "#d4d4e0",
      primary: "#4338ca", // indigo-700
      primaryHover: "#3730a3",
      primaryRing: "rgb(67 56 202 / 0.32)",
    },
  },
  // 紫罗兰：和金色角色反差最大，观感更年轻
  violet: {
    tokens: {
      bg: "#f7f4fb",
      label: "#40384f",
      border: "#ded6ea",
      switchOff: "#ddd4ea",
      primary: "#6d28d9", // violet-700
      primaryHover: "#5b21b6",
      primaryRing: "rgb(109 40 217 / 0.32)",
    },
  },
  // 洋红：比玫瑰更亮更跳，适合想一眼找到按钮的人
  fuchsia: {
    tokens: {
      bg: "#fbf3fc",
      label: "#45264a",
      muted: "#7a5b7f",
      border: "#ead6ec",
      switchOff: "#e8d2ea",
      primary: "#a21caf", // fuchsia-700
      primaryHover: "#86198f",
      primaryRing: "rgb(162 28 175 / 0.3)",
    },
  },
  // 樱粉：比玫瑰更甜、比洋红更暖，落在两者之间
  pink: {
    tokens: {
      bg: "#fdf4f8",
      label: "#4a2436",
      muted: "#82606f",
      border: "#eed6e2",
      switchOff: "#ecd3df",
      primary: "#db2777", // pink-600
      primaryHover: "#be185d",
      primaryRing: "rgb(219 39 119 / 0.3)",
    },
  },
  // 玫瑰：柔和但辨识度高，适合常驻在工具栏的小面板
  rose: {
    tokens: {
      bg: "#fdf4f5",
      label: "#4b3237",
      border: "#ecd6da",
      switchOff: "#ecd7db",
      primary: "#be123c", // rose-700
      primaryHover: "#9f1239",
      primaryRing: "rgb(190 18 60 / 0.28)",
    },
  },
  // 暖琥珀：暖底 + 棕橙，和角色的金发最贴
  amber: {
    tokens: {
      bg: "#f7f2ea",
      text: "#1f1a13",
      label: "#3f3a33",
      // 原来的 #8a8073 在白底上只有 3.88，压深一档保证分组标题也过 AA
      muted: "#7a7163",
      border: "#dcd3c6",
      switchOff: "#ddd4c6",
      primary: "#b45309", // amber-700
      primaryHover: "#92400e",
      primaryRing: "rgb(180 83 9 / 0.28)",
    },
  },
  // 青柠：偏苔绿的橄榄色，和满屏的蓝词表反差最大
  lime: {
    tokens: {
      bg: "#f6f8ee",
      label: "#3a4028",
      muted: "#6b7355",
      border: "#e2e6d2",
      switchOff: "#dfe4cd",
      primary: "#3f6212", // lime-800：白字才够对比度
      primaryHover: "#365314",
      primaryRing: "rgb(63 98 18 / 0.3)",
    },
  },
  // 森林：纯正的草绿，比深青更「亮一档」
  forest: {
    tokens: {
      bg: "#f2f8f4",
      label: "#1e3a2a",
      muted: "#5b7264",
      border: "#d6e6dc",
      switchOff: "#d3e3d8",
      primary: "#15803d", // green-700
      primaryHover: "#166534",
      primaryRing: "rgb(21 128 61 / 0.3)",
    },
  },
  // 石墨：几乎无色相，靠层级与字重区分，不想让设置页抢注意力时用
  slate: {
    tokens: {
      bg: "#f6f7f9",
      label: "#334155",
      muted: "#64748b",
      border: "#dbe1e8",
      switchOff: "#d7dee6",
      primary: "#334155", // slate-700
      primaryHover: "#1e293b",
      primaryRing: "rgb(51 65 85 / 0.28)",
    },
  },
  // 深色：仍走 teal，但把底色与文字整体反转；主色提亮，按钮改用深色文字
  dark: {
    tokens: {
      bg: "#0f1115",
      surface: "#1a1d23",
      text: "#e8eaed",
      label: "#c9cdd3",
      muted: "#8b9099",
      border: "#333842",
      switchOff: "#3a404b",
      primary: "#14b8a6", // teal-500：深底上更亮
      primaryHover: "#2dd4bf",
      primaryRing: "rgb(20 184 166 / 0.35)",
      buttonText: "#06231f",
      success: "#4ade80",
      danger: "#f87171",
      shadow: DARK_SHADOW,
    },
    // 比深色卡片略亮一档，否则在深色主题里只剩一圈描边
    swatch: "#2a2f38",
    swatchBorder: "#8b9099",
    chevron: "#c9cdd3",
  },
  // 午夜：深色 + 冷蓝主色，与上方的青绿深色区分开
  midnight: {
    tokens: {
      bg: "#0b1220",
      surface: "#151b28",
      text: "#e6eaf2",
      label: "#c3c9d6",
      muted: "#868fa0",
      border: "#2b3242",
      switchOff: "#333a4a",
      primary: "#38bdf8", // sky-400：深底上用亮蓝
      primaryHover: "#7dd3fc",
      primaryRing: "rgb(56 189 248 / 0.35)",
      buttonText: "#062a3a",
      success: "#4ade80",
      danger: "#f87171",
      shadow: DARK_SHADOW,
    },
    // 深色底 + 亮蓝描边，与上一个深色点区分
    swatch: "#1b2434",
    swatchBorder: "#38bdf8",
    chevron: "#c3c9d6",
  },
};

/**
 * 取某套主题解析后的完整变量：默认值 + 该主题的覆盖。
 *
 * @param theme - 主题标识；调用方需先用 `isPopupTheme` 把脏值挡在外面。
 * @returns 十四个 CSS 变量都已填满的取色表。
 */
export function getThemeTokens(theme: PopupTheme): PopupThemeTokens {
  return { ...BASE_THEME_TOKENS, ...POPUP_THEME_DEFINITIONS[theme].tokens };
}

/**
 * 每套主题在网页悬浮按钮上的取色。
 *
 * 悬浮按钮活在页面里，拿不到弹窗的样式表，所以要把同一套数据换算成几个具体色值：
 * 底色、悬停色取主色档位，文字色取 `buttonText`（深色主题用深字才看得清），
 * 投影色跟着主色走，避免十四套配色都拖一条灰影。
 */
export interface ThemeAccent {
  /** 按钮底色，对应弹窗的主色。 */
  primary: string;
  /** 悬停底色，对应弹窗的主色加深档。 */
  primaryHover: string;
  /** 按钮文字色，深色主题要用深字才看得清。 */
  text: string;
  /** 投影颜色，跟着主色走，避免十四套配色都拖一条灰影。 */
  ring: string;
}

/** 十四套配色在悬浮按钮上的实际色值。 */
export const POPUP_THEME_ACCENTS: Record<PopupTheme, ThemeAccent> =
  Object.fromEntries(
    POPUP_THEMES.map((theme) => [theme, getThemeAccent(theme)]),
  ) as Record<PopupTheme, ThemeAccent>;

/**
 * 取某个主题的悬浮按钮配色，非法值回退到默认主题。
 *
 * @param theme - 任意值，直接来自设置，因此这里不要求调用方先做类型收窄。
 * @returns 悬浮按钮要用的四个色值。
 */
export function getThemeAccent(theme: unknown): ThemeAccent {
  const tokens = getThemeTokens(
    isPopupTheme(theme) ? theme : DEFAULT_POPUP_THEME,
  );

  return {
    primary: tokens.primary,
    primaryHover: tokens.primaryHover,
    text: tokens.buttonText,
    ring: tokens.primaryRing,
  };
}

/**
 * 主题 id → 文案键。
 *
 * 键名按 `theme` + 首字母大写推导，不再手写一份 id 到键的映射；
 * 六份文案里少了哪个键，`tests/themes.test.ts` 会按同一规则逐个检查。
 */
export type ThemeLabelKey = `theme${Capitalize<PopupTheme>}`;

/**
 * 由主题 id 推出文案键。
 *
 * @param theme - 主题标识。
 * @returns 形如 `themeMidnight` 的文案键。
 * @example getThemeLabelKey("midnight"); // "themeMidnight"
 */
export function getThemeLabelKey(theme: PopupTheme): ThemeLabelKey {
  return `theme${theme[0].toUpperCase()}${theme.slice(1)}` as ThemeLabelKey;
}

/** CSS 变量名与数据字段的对应关系，生成时按这个顺序输出。 */
const CSS_VARIABLES: ReadonlyArray<readonly [keyof PopupThemeTokens, string]> =
  [
    ["bg", "--bg"],
    ["surface", "--surface"],
    ["text", "--text"],
    ["label", "--label"],
    ["muted", "--muted"],
    ["border", "--border"],
    ["switchOff", "--switch-off"],
    ["primary", "--primary"],
    ["primaryHover", "--primary-hover"],
    ["primaryRing", "--primary-ring"],
    ["buttonText", "--button-text"],
    ["success", "--success"],
    ["danger", "--danger"],
    ["shadow", "--shadow"],
  ];

/** 自绘下拉箭头的 data URI；各主题只差一个描边色。 */
function buildSelectChevron(stroke: string): string {
  return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 20 20' fill='none' stroke='%23${stroke.replace(
    "#",
    "",
  )}' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 8l5 5 5-5'/%3E%3C/svg%3E")`;
}

/** 生成一个 CSS 变量块，只写出传入的字段。 */
function renderVariableBlock(
  selector: string,
  tokens: Partial<PopupThemeTokens>,
): string {
  const declarations: string[] = [];

  for (const [token, variable] of CSS_VARIABLES) {
    const value = tokens[token];
    if (value === undefined) continue;
    declarations.push(`  ${variable}: ${value};`);
  }

  return [`${selector} {`, ...declarations, "}"].join("\n");
}

/**
 * 由主题数据生成弹窗的主题样式。
 *
 * 输出送进 `popup.css` 之外的虚拟样式模块，构建时并进弹窗的 CSS；
 * 测试直接对着这段文本校验，不再维护一份手写配色做对照。
 *
 * @returns 从 `:root` 到各主题覆盖块、色点与下拉箭头的完整 CSS 文本，结尾带一个换行。
 * @example
 * buildThemeCss().includes(':root[data-theme="midnight"] {');
 */
export function buildThemeCss(): string {
  const blocks: string[] = [
    "/* 由 src/core/constants/themes.ts 生成，改配色请改那份数据 */",
    renderVariableBlock(":root", BASE_THEME_TOKENS),
  ];

  // 默认主题就是 :root，其余主题各出一个变量覆盖块
  for (const theme of POPUP_THEMES) {
    if (theme === DEFAULT_POPUP_THEME) continue;
    blocks.push(
      renderVariableBlock(
        `:root[data-theme="${theme}"]`,
        POPUP_THEME_DEFINITIONS[theme].tokens ?? {},
      ),
    );
  }

  // 色板：每个色点用主色或指定的深色填充，深色主题再补一圈描边
  for (const theme of POPUP_THEMES) {
    const definition = POPUP_THEME_DEFINITIONS[theme];
    const declarations = [
      `  --swatch: ${definition.swatch ?? getThemeTokens(theme).primary};`,
    ];

    if (definition.swatchBorder) {
      declarations.push(`  border-color: ${definition.swatchBorder};`);
    }

    blocks.push(
      [`.swatch[data-theme="${theme}"] {`, ...declarations, "}"].join("\n"),
    );
  }

  // 深色主题要把自绘箭头换成浅色描边
  for (const theme of POPUP_THEMES) {
    const { chevron } = POPUP_THEME_DEFINITIONS[theme];
    if (!chevron) continue;

    blocks.push(
      [
        `:root[data-theme="${theme}"] .select {`,
        `  background-image: ${buildSelectChevron(chevron)};`,
        "}",
      ].join("\n"),
    );
  }

  return `${blocks.join("\n\n")}\n`;
}
