// @vitest-environment happy-dom

/**
 * 悬浮按钮：显示条件、定位、主题取色、点击/双击回调与宿主被移除后的重建。
 */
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

  it("同一个词重复同步时沿用落位，不会翻到另一侧", () => {
    toolbar = new SelectionToolbar(vi.fn());
    toolbar.setOptions({
      showSelectionButton: true,
      jumpOnDoubleClick: false,
      popupTheme: "teal",
    });
    toolbar.start();

    selectWord();

    // 下方压着一行字，正常判断会翻到上方
    const other = document.createElement("p");
    other.textContent = "another line";
    document.body.append(other);

    Object.defineProperty(document, "elementsFromPoint", {
      configurable: true,
      value: () => [other],
    });
    Object.defineProperty(Range.prototype, "getClientRects", {
      configurable: true,
      value: () => [{ top: 128, bottom: 148, left: 0, right: 1000 }],
    });

    document.dispatchEvent(new Event("selectionchange"));
    vi.advanceTimersByTime(300);
    expect(hostElement()?.style.transform).toBe("translate(68px, 60px)");

    // 页面内容变了（下方那行字消失）：重新打分的话会退回「下方」，
    // 但同一个词应该守住已经挑好的落位，否则按钮就会先上一后下地跳。
    Object.defineProperty(document, "elementsFromPoint", {
      configurable: true,
      value: () => [],
    });

    document.dispatchEvent(new Event("selectionchange"));
    vi.advanceTimersByTime(300);

    expect(hostElement()?.style.transform).toBe("translate(68px, 60px)");
  });

  it("按钮已经显示时，它自己不会被当成页面文字", () => {
    toolbar = new SelectionToolbar(vi.fn());
    toolbar.setOptions({
      showSelectionButton: true,
      jumpOnDoubleClick: false,
      popupTheme: "teal",
    });
    toolbar.start();

    const paragraph = selectWord();

    // 下方 y 128–148 压着一行字，正确落位应该翻到上方
    const other = document.createElement("p");
    other.textContent = "another line";
    document.body.append(other);

    // 关键：按钮显示后它自己也在图层链最上面，和真实浏览器的行为一致
    Object.defineProperty(document, "elementsFromPoint", {
      configurable: true,
      value: () => {
        const host = hostElement();
        const button = host?.shadowRoot?.querySelector("button");
        const visible = host ? host.style.display !== "none" : false;
        return visible && button ? [button, other] : [other];
      },
    });
    Object.defineProperty(Range.prototype, "getClientRects", {
      configurable: true,
      value: () => [{ top: 128, bottom: 148, left: 0, right: 1000 }],
    });

    document.dispatchEvent(new Event("selectionchange"));
    vi.advanceTimersByTime(300);
    expect(hostElement()?.style.transform).toBe("translate(68px, 60px)");

    // 换一个词（矩形没变）：重新同步时也不能因为按钮自己退回下方
    const textNode = paragraph.firstChild;
    if (!textNode) throw new Error("缺少文本节点");
    const range = document.createRange();
    range.setStart(textNode, 14);
    range.setEnd(textNode, 23);

    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);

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

  it("宿主被页面移除后，下一次同步能重新挂载并正常点击", () => {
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

    const firstHost = hostElement();
    expect(firstHost).not.toBeNull();

    // 页面整段重渲染，把注入的宿主节点一起清掉了
    firstHost?.remove();
    expect(firstHost?.isConnected).toBe(false);

    // 同一个词、同一个位置：如果沿用缓存就会写进离屏节点，按钮再也看不见
    document.dispatchEvent(new Event("selectionchange"));
    vi.advanceTimersByTime(300);

    const remountedHost = hostElement();
    expect(remountedHost).not.toBeNull();
    expect(remountedHost).not.toBe(firstHost);
    expect(remountedHost?.isConnected).toBe(true);
    expect(remountedHost?.style.display).toBe("block");

    // 重建出来的按钮仍然能点，并交出正确的查询词
    remountedHost?.shadowRoot?.querySelector("button")?.click();
    expect(onActivate).toHaveBeenCalledWith("Pronunciation");
  });

  it("双击直跳之后，同一选区不会再把按钮弹回原页面", () => {
    const onActivate = vi.fn();
    toolbar = new SelectionToolbar(onActivate);
    toolbar.setOptions({
      showSelectionButton: true,
      jumpOnDoubleClick: true,
      popupTheme: "teal",
    });
    toolbar.start();

    const paragraph = selectWord();

    // 双击：浏览器先丢掉 dblclick，再把词选上
    paragraph.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    vi.advanceTimersByTime(0);
    expect(onActivate).toHaveBeenCalledWith("Pronunciation");

    // 双击本身也会触发 selectionchange，这一轮不该让按钮复活
    document.dispatchEvent(new Event("selectionchange"));
    vi.advanceTimersByTime(300);
    expect(hostElement()).toBeNull();

    // 重新按下鼠标算新的交互，同一个词再选一次可以正常弹按钮
    document.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    document.dispatchEvent(new Event("selectionchange"));
    vi.advanceTimersByTime(300);
    expect(hostElement()?.style.display).toBe("block");
  });
});
