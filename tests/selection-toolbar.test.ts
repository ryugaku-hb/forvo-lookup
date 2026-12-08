// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SelectionToolbar } from "@/content/selection-toolbar";

/** happy-dom 不做布局，`Range` 的矩形固定为 0；这里给个有尺寸的假矩形。 */
function stubRangeRect() {
  return vi.spyOn(Range.prototype, "getBoundingClientRect").mockReturnValue({
    top: 100,
    left: 40,
    right: 160,
    bottom: 120,
    width: 120,
    height: 20,
    x: 40,
    y: 100,
    toJSON: () => ({}),
  } as DOMRect);
}

/** 在 `#sentence` 里选中 "Pronunciation"，返回段落元素。 */
function selectWord(): HTMLParagraphElement {
  const paragraph = document.createElement("p");
  paragraph.id = "sentence";
  paragraph.textContent = "Pronunciation matters more than vocabulary.";
  document.body.append(paragraph);

  const textNode = paragraph.firstChild;
  if (!textNode) throw new Error("缺少文本节点");

  const range = document.createRange();
  range.setStart(textNode, 0);
  range.setEnd(textNode, 13);

  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);

  return paragraph;
}

function hostElement(): HTMLElement | null {
  return document.getElementById("forvo-lookup-selection-host");
}

let toolbar: SelectionToolbar | null = null;

beforeEach(() => {
  vi.useFakeTimers();
  stubRangeRect();
});

afterEach(() => {
  toolbar?.stop();
  toolbar = null;
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("SelectionToolbar", () => {
  it("只靠选区变化也能弹出按钮（鼠标事件被吞时的兜底）", () => {
    const onActivate = vi.fn();
    toolbar = new SelectionToolbar(onActivate);
    toolbar.setOptions({
      showSelectionButton: true,
      jumpOnDoubleClick: false,
      popupTheme: "teal",
    });
    toolbar.start();

    selectWord();
    document.dispatchEvent(new Event("selectionchange"));
    vi.advanceTimersByTime(300);

    expect(hostElement()?.style.display).toBe("block");
  });

  it("点按钮把归一化后的查询词交给入口，并收起", () => {
    const onActivate = vi.fn();
    toolbar = new SelectionToolbar(onActivate);
    toolbar.setOptions({
      showSelectionButton: true,
      jumpOnDoubleClick: false,
      popupTheme: "teal",
    });
    toolbar.start();

    selectWord();
    document.dispatchEvent(new Event("selectionchange"));
    vi.advanceTimersByTime(300);

    const button = hostElement()?.shadowRoot?.querySelector("button");
    button?.click();

    expect(onActivate).toHaveBeenCalledWith("Pronunciation");
    expect(hostElement()?.style.display).toBe("none");
  });

  it("按钮默认用深青，与弹窗的默认主题一致", () => {
    toolbar = new SelectionToolbar(vi.fn());
    toolbar.setOptions({
      showSelectionButton: true,
      jumpOnDoubleClick: false,
      popupTheme: "teal",
    });
    toolbar.start();

    selectWord();
    document.dispatchEvent(new Event("selectionchange"));
    vi.advanceTimersByTime(300);

    const button = hostElement()?.shadowRoot?.querySelector("button");
    const style = button?.getAttribute("style") ?? "";
    expect(style).toContain("--forvo-primary: #0f766e");
    expect(style).toContain("--forvo-text: #ffffff");
  });

  it("换主题后已弹出的按钮当场换色，不用重新选词", () => {
    toolbar = new SelectionToolbar(vi.fn());
    toolbar.setOptions({
      showSelectionButton: true,
      jumpOnDoubleClick: false,
      popupTheme: "teal",
    });
    toolbar.start();

    selectWord();
    document.dispatchEvent(new Event("selectionchange"));
    vi.advanceTimersByTime(300);

    toolbar.setOptions({
      showSelectionButton: true,
      jumpOnDoubleClick: false,
      popupTheme: "rose",
    });

    const button = hostElement()?.shadowRoot?.querySelector("button");
    const style = button?.getAttribute("style") ?? "";
    expect(style).toContain("--forvo-primary: #be123c");
    expect(style).toContain("--forvo-primary-hover: #9f1239");
    // 换色不该把按钮收起来
    expect(hostElement()?.style.display).toBe("block");
  });

  it("深色主题用浅主色配深字，保证对比度", () => {
    toolbar = new SelectionToolbar(vi.fn());
    toolbar.setOptions({
      showSelectionButton: true,
      jumpOnDoubleClick: false,
      popupTheme: "dark",
    });
    toolbar.start();

    selectWord();
    document.dispatchEvent(new Event("selectionchange"));
    vi.advanceTimersByTime(300);

    const button = hostElement()?.shadowRoot?.querySelector("button");
    const style = button?.getAttribute("style") ?? "";
    expect(style).toContain("--forvo-primary: #14b8a6");
    expect(style).toContain("--forvo-text: #06231f");
  });

  it("下方压着文字时翻到选区上方", () => {
    toolbar = new SelectionToolbar(vi.fn());
    toolbar.setOptions({
      showSelectionButton: true,
      jumpOnDoubleClick: false,
      popupTheme: "teal",
    });
    toolbar.start();

    selectWord();

    // 伪造一行字：y 128–148 有字，正好盖住「下方」候选（选区 100–120，按钮 128–160）
    const paragraph = document.createElement("p");
    paragraph.textContent = "Pronunciation matters";
    document.body.append(paragraph);

    Object.defineProperty(document, "elementsFromPoint", {
      configurable: true,
      value: () => [paragraph],
    });
    Object.defineProperty(Range.prototype, "getClientRects", {
      configurable: true,
      value: () => [{ top: 128, bottom: 148, left: 0, right: 1000 }],
    });

    document.dispatchEvent(new Event("selectionchange"));
    vi.advanceTimersByTime(300);

    // 上空候选落在上方：纵向 100 − 8 − 32 = 60；横向按选区居中 100 − 32 = 68
    expect(hostElement()?.style.transform).toBe("translate(68px, 60px)");
  });

  it("最上层是透明遮罩时，仍能看见底下那层文字", () => {
    toolbar = new SelectionToolbar(vi.fn());
    toolbar.setOptions({
      showSelectionButton: true,
      jumpOnDoubleClick: false,
      popupTheme: "teal",
    });
    toolbar.start();

    selectWord();

    const veil = document.createElement("div");
    veil.className = "veil";
    const paragraph = document.createElement("p");
    paragraph.textContent = "Pronunciation matters";
    document.body.append(veil, paragraph);

    // 图层链：遮罩在上（没字），正文在下
    Object.defineProperty(document, "elementsFromPoint", {
      configurable: true,
      value: () => [veil, paragraph],
    });
    Object.defineProperty(Range.prototype, "getClientRects", {
      configurable: true,
      value: () => [{ top: 128, bottom: 148, left: 0, right: 1000 }],
    });

    document.dispatchEvent(new Event("selectionchange"));
    vi.advanceTimersByTime(300);

    expect(hostElement()?.style.transform).toBe("translate(68px, 60px)");
  });

  it("关掉开关后不再出现", () => {
    toolbar = new SelectionToolbar(vi.fn());
    toolbar.setOptions({
      showSelectionButton: false,
      jumpOnDoubleClick: false,
      popupTheme: "teal",
    });
    toolbar.start();

    selectWord();
    document.dispatchEvent(new Event("selectionchange"));
    vi.advanceTimersByTime(300);

    expect(hostElement()).toBeNull();
  });
});
