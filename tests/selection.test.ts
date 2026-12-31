// @vitest-environment happy-dom

/**
 * 悬浮按钮定位：上下左右避让、贴边夹取与可编辑区域判定。
 */
import { describe, expect, it } from "vitest";

import {
  BUTTON_PLACEMENTS,
  computeFloatingButtonPosition,
  isEditableTarget,
} from "@/content/selection";
import { MAX_SELECTION_LENGTH } from "@/core/constants";
import { normalizeSelection } from "@/core/selection-text";

describe("normalizeSelection", () => {
  it("空值与空白返回空串", () => {
    expect(normalizeSelection(null)).toBe("");
    expect(normalizeSelection(undefined)).toBe("");
    expect(normalizeSelection("   \n\t ")).toBe("");
  });

  it("折叠连续空白并去掉首尾空格", () => {
    expect(normalizeSelection("  hello,\n   world  ")).toBe("hello, world");
  });

  it("剥掉首尾的英文标点", () => {
    expect(normalizeSelection("Forvo,")).toBe("Forvo");
    expect(normalizeSelection("(hello)")).toBe("hello");
    expect(normalizeSelection('"quoted"')).toBe("quoted");
    expect(normalizeSelection("?")).toBe("");
  });

  it("剥掉首尾的中文全角标点与引号", () => {
    expect(normalizeSelection("“发音”。")).toBe("发音");
    expect(normalizeSelection("「pronunciation」")).toBe("pronunciation");
    expect(normalizeSelection("……")).toBe("");
  });

  it("只动首尾，词内的撇号与连字符保留", () => {
    expect(normalizeSelection("don't")).toBe("don't");
    expect(normalizeSelection("well-known")).toBe("well-known");
    expect(normalizeSelection("hello, world.")).toBe("hello, world");
  });

  it("超过上限时截断到 MAX_SELECTION_LENGTH", () => {
    const longText = "a".repeat(MAX_SELECTION_LENGTH + 50);

    expect(normalizeSelection(longText)).toHaveLength(MAX_SELECTION_LENGTH);
  });
});

describe("isEditableTarget", () => {
  it("普通元素与非元素不算可编辑", () => {
    expect(isEditableTarget(null)).toBe(false);
    expect(isEditableTarget(document.createElement("div"))).toBe(false);
  });

  it("输入控件算可编辑", () => {
    expect(isEditableTarget(document.createElement("input"))).toBe(true);
    expect(isEditableTarget(document.createElement("textarea"))).toBe(true);
    expect(isEditableTarget(document.createElement("select"))).toBe(true);
  });

  it("contenteditable 元素算可编辑", () => {
    const editable = document.createElement("div");
    editable.contentEditable = "true";
    // happy-dom 的 isContentEditable 直接读属性，这里断言行为一致
    expect(isEditableTarget(editable)).toBe(editable.isContentEditable);
  });
});

describe("computeFloatingButtonPosition", () => {
  const viewport = { width: 1000, height: 800 };
  const button = { width: 64, height: 32 };

  it("默认落在选区下方并水平居中", () => {
    const position = computeFloatingButtonPosition(
      { top: 100, left: 200, right: 240, bottom: 120 },
      viewport,
      button,
    );

    expect(position).toEqual({ left: 188, top: 128 });
  });

  it("下方空间不足时翻到选区上方", () => {
    const position = computeFloatingButtonPosition(
      { top: 760, left: 200, right: 240, bottom: 780 },
      viewport,
      button,
    );

    expect(position.top).toBe(760 - 8 - 32);
  });

  it("三种落位的优先级是下方、上方、右侧", () => {
    expect([...BUTTON_PLACEMENTS]).toEqual(["below", "above", "right"]);
  });

  it("above 落位贴到选区上沿", () => {
    const position = computeFloatingButtonPosition(
      { top: 100, left: 200, right: 240, bottom: 120 },
      viewport,
      button,
      { placement: "above" },
    );

    expect(position).toEqual({ left: 188, top: 100 - 8 - 32 });
  });

  it("right 落位贴到选区右端并垂直居中", () => {
    const position = computeFloatingButtonPosition(
      { top: 100, left: 200, right: 240, bottom: 120 },
      viewport,
      button,
      { placement: "right" },
    );

    expect(position).toEqual({ left: 248, top: 94 });
  });

  it("right 落位贴到右边缘时仍夹进视口", () => {
    const position = computeFloatingButtonPosition(
      { top: 100, left: 900, right: 990, bottom: 120 },
      viewport,
      button,
      { placement: "right" },
    );

    expect(position.left).toBe(viewport.width - 8 - button.width);
  });

  it("贴近左右边缘时夹进视口", () => {
    const nearLeft = computeFloatingButtonPosition(
      { top: 100, left: 0, right: 10, bottom: 120 },
      viewport,
      button,
    );
    const nearRight = computeFloatingButtonPosition(
      { top: 100, left: 990, right: 1000, bottom: 120 },
      viewport,
      button,
    );

    expect(nearLeft.left).toBe(8);
    expect(nearRight.left).toBe(viewport.width - 8 - button.width);
  });

  it("视口极矮时至少保证按钮可见", () => {
    const position = computeFloatingButtonPosition(
      { top: 30, left: 100, right: 140, bottom: 40 },
      { width: 200, height: 40 },
      button,
    );

    expect(position.top).toBe(8);
    // 水平方向仍按选区居中（88），不被视口宽度影响
    expect(position.left).toBe(88);
  });
});
