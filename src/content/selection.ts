/**
 * 选中文本相关的纯计算。
 *
 * 这些函数不碰 DOM 事件、不碰 `chrome.*`，只做「字符串怎么裁」「坐标放哪里」
 * 这类可计算的判断，方便直接单测——内容脚本本身很难在测试里跑起来。
 */
import { MAX_SELECTION_LENGTH } from "@/core/constants";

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

/** 定位参数：按钮与选区、与视口边缘各留多少空隙。 */
export interface FloatingButtonOptions {
  /** 按钮与选区之间的间距。 */
  gap?: number;
  /** 按钮与视口边缘之间至少保留的距离。 */
  margin?: number;
}

/** 默认定距：8px 既不贴字，也不飘太远。 */
const DEFAULT_GAP = 8;

/** 默认边距：贴边会被圆角或滚动条吃掉。 */
const DEFAULT_MARGIN = 8;

/**
 * 把选区原文归一化成可查询的关键词。
 *
 * 折叠所有连续空白、去掉首尾空格，并按 `MAX_SELECTION_LENGTH` 截断：
 * 用户常常连着标点或整句一起选中，Forvo 只认单词，长文本没有意义。
 *
 * @example
 * normalizeSelection("  Hello,\n  world  "); // "Hello, world"
 */
export function normalizeSelection(rawText: string | null | undefined): string {
  if (!rawText) return "";

  const collapsed = rawText.replace(/\s+/g, " ").trim();
  return collapsed.slice(0, MAX_SELECTION_LENGTH);
}

/**
 * 判断事件目标是否位于可编辑区域。
 *
 * 在输入框、文本域里选中文字通常是在编辑而不是查词，
 * 悬浮按钮弹出来只会挡住光标，所以这些位置一律跳过。
 *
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
 * 规则：默认贴在选区下方居中；下方空间不够就翻到上方；
 * 水平方向夹在视口内，垂直方向也不允许溢出——页面被缩得很小时按钮仍然点得到。
 *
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

  const anchorCenterX = (anchorRect.left + anchorRect.right) / 2;
  const centeredLeft = anchorCenterX - buttonSize.width / 2;

  const maxLeft = Math.max(
    margin,
    viewportSize.width - margin - buttonSize.width,
  );
  const left = Math.min(Math.max(centeredLeft, margin), maxLeft);

  const belowTop = anchorRect.bottom + gap;
  const aboveTop = anchorRect.top - gap - buttonSize.height;
  const hasRoomBelow =
    belowTop + buttonSize.height <= viewportSize.height - margin;
  const maxTop = Math.max(
    margin,
    viewportSize.height - margin - buttonSize.height,
  );
  const top = Math.min(
    Math.max(hasRoomBelow ? belowTop : aboveTop, margin),
    maxTop,
  );

  return { left, top };
}
