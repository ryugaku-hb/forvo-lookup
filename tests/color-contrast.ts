/**
 * WCAG 对比度计算，只给主题配色的测试用。
 *
 * 放在 `tests/` 而不是 `src/`：运行期不需要算对比度，没必要把这段代码带进扩展包。
 * 公式取自 WCAG 2.2：先算相对亮度，再按 (L1 + 0.05) / (L2 + 0.05) 求比值。
 */

/** WCAG AA 对普通字号正文的最低对比度。 */
export const MIN_CONTRAST = 4.5;

/** 把 `#rrggbb` 拆成 0–255 的三个通道。 */
function parseHexColor(color: string): [number, number, number] {
  if (!/^#[0-9a-f]{6}$/i.test(color)) {
    // 主题数据里这些字段都该是六位十六进制；换成 rgb() 之类时给出明确提示
    throw new Error(`无法解析的颜色：${color}`);
  }

  return [
    Number.parseInt(color.slice(1, 3), 16),
    Number.parseInt(color.slice(3, 5), 16),
    Number.parseInt(color.slice(5, 7), 16),
  ];
}

/** 单个 sRGB 通道的线性化取值。 */
function linearize(channel: number): number {
  const ratio = channel / 255;
  return ratio <= 0.03928 ? ratio / 12.92 : ((ratio + 0.055) / 1.055) ** 2.4;
}

/** WCAG 相对亮度。 */
function relativeLuminance(color: string): number {
  const [red, green, blue] = parseHexColor(color).map(linearize);

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/**
 * 两个颜色的对比度，范围 1–21。
 *
 * @example
 * contrastRatio("#ffffff", "#0f766e"); // ≈ 5.47
 */
export function contrastRatio(foreground: string, background: string): number {
  const first = relativeLuminance(foreground);
  const second = relativeLuminance(background);

  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}
