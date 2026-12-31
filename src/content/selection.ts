/**
 * 选中文本相关的纯计算。
 *
 * 这些函数不碰 DOM 事件、不碰 `chrome.*`，只做「字符串怎么裁」「坐标放哪里」
 * 这类可计算的判断，方便直接单测——内容脚本本身很难在测试里跑起来。
 */
/** 视口内的矩形，字段与 `DOMRect` 对齐，测试里可以手写。 */
export interface RectLike {
  top: number;
  left: number;
  right: number;
  bottom: number;
}

/** 宽高，用来描述按钮尺寸或视口尺寸。 */
export interface SizeLike {
  width: number;
  height: number;
}

/** 按钮最终落到的位置（视口坐标）。 */
export interface ButtonPosition {
  left: number;
  top: number;
}

/**
 * 按钮相对选区的位置。
 *
 * - `below`：贴选区下沿居中，最顺手
 * - `above`：翻到选区上方，下方被文字占满时用
 * - `right`：贴选区右端，上下都挤时用
 */
export type ButtonPlacement = "below" | "above" | "right";

/** 依次尝试的落位顺序，越靠前越优先。 */
export const BUTTON_PLACEMENTS: readonly ButtonPlacement[] = [
  "below",
  "above",
  "right",
];

/** 定位参数：按钮与选区、与视口边缘各留多少空隙。 */
export interface FloatingButtonOptions {
  /** 按钮与选区之间的间距。 */
  gap?: number;
  /** 按钮与视口边缘之间至少保留的距离。 */
  margin?: number;
  /** 相对选区的落位方式，默认贴在下沿。 */
  placement?: ButtonPlacement;
}

/** 默认定距：8px 既不贴字，也不飘太远。 */
const DEFAULT_GAP = 8;

/** 默认边距：贴边会被圆角或滚动条吃掉。 */
const DEFAULT_MARGIN = 8;

/**
 * 判断事件目标是否位于可编辑区域。
 *
 * 在输入框、文本域里选中文字通常是在编辑而不是查词，
 * 悬浮按钮弹出来只会挡住光标，所以这些位置一律跳过。
 *
 * @param target - 事件目标；不是元素（例如 `window` 或 `null`）时按「不可编辑」处理。
 * @returns 目标是富文本编辑区、`input`、`textarea` 或 `select` 时为 true。
 * @example
 * isEditableTarget(document.querySelector("textarea")); // true
 */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;

  if (target.isContentEditable) return true;

  switch (target.tagName) {
    case "INPUT":
    case "TEXTAREA":
    case "SELECT":
      return true;
    default:
      return false;
  }
}

/**
 * 计算悬浮按钮的位置。
 *
 * 规则：按 `placement` 贴到选区下沿、上沿或右端；水平方向夹在视口内，
 * 垂直方向也不允许溢出——页面被缩得很小时按钮仍然点得到。
 *
 * 这里只管几何，不知道「那个位置有没有字」；避让文字由内容脚本用
 * `caretRangeFromPoint` 逐个候选位置试探。
 *
 * @param anchorRect - 选区在视口里的矩形。
 * @param viewportSize - 视口宽高，用来夹住按钮不越界。
 * @param buttonSize - 按钮宽高，定位时需要把它自己算进去。
 * @param options - 间距、边距与期望落位，缺省值适用于绝大多数页面。
 * @returns 按钮左上角的视口坐标，水平与垂直方向都已夹在视口内。
 * @example
 * computeFloatingButtonPosition(
 *   { top: 100, left: 40, right: 80, bottom: 120 },
 *   { width: 1280, height: 800 },
 *   { width: 64, height: 32 },
 * ); // { left: 28, top: 128 }
 */
export function computeFloatingButtonPosition(
  anchorRect: RectLike,
  viewportSize: SizeLike,
  buttonSize: SizeLike,
  options: FloatingButtonOptions = {},
): ButtonPosition {
  const gap = options.gap ?? DEFAULT_GAP;
  const margin = options.margin ?? DEFAULT_MARGIN;

  const placement = options.placement ?? "below";

  const anchorCenterX = (anchorRect.left + anchorRect.right) / 2;
  const desiredLeft =
    placement === "right"
      ? anchorRect.right + gap
      : anchorCenterX - buttonSize.width / 2;

  const maxLeft = Math.max(
    margin,
    viewportSize.width - margin - buttonSize.width,
  );
  const left = Math.min(Math.max(desiredLeft, margin), maxLeft);

  const belowTop = anchorRect.bottom + gap;
  const aboveTop = anchorRect.top - gap - buttonSize.height;
  const sideTop =
    (anchorRect.top + anchorRect.bottom) / 2 - buttonSize.height / 2;

  // 默认落位保留老行为：视口下方确实没地方时翻到上方，免得按钮被压进底边
  const hasRoomBelow =
    belowTop + buttonSize.height <= viewportSize.height - margin;
  const belowOrAbove = hasRoomBelow ? belowTop : aboveTop;

  const desiredTop =
    placement === "above"
      ? aboveTop
      : placement === "right"
        ? sideTop
        : belowOrAbove;
  const maxTop = Math.max(
    margin,
    viewportSize.height - margin - buttonSize.height,
  );
  const top = Math.min(Math.max(desiredTop, margin), maxTop);

  return { left, top };
}
