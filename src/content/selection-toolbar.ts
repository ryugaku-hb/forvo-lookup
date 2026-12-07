/**
 * 选区旁的悬浮按钮。
 *
 * 用 Shadow DOM 包住按钮：页面的 CSS 再激进也盖不到里面，我们也不用担心
 * 自己的样式污染页面。宿主元素铺在 `position: fixed` 上且 `pointer-events: none`，
 * 只有按钮本身接收点击，页面其余部分照常可交互。
 *
 * 这里只负责「什么时候显示、显示在哪、点了通知谁」，跳转逻辑由入口注入。
 */
import type { ExtensionOptions } from "@/core/settings";

import {
  computeFloatingButtonPosition,
  isEditableTarget,
  normalizeSelection,
  type RectLike,
} from "./selection";

/** 宿主元素固定 ID，避免一页被注入多次时叠出两个按钮。 */
const HOST_ELEMENT_ID = "forvo-lookup-selection-host";

/** 按钮尺寸，与样式表里的高度/内边距保持一致。 */
const BUTTON_SIZE = { width: 64, height: 32 };

/** 按钮样式，写死在这个组件里，不依赖页面或扩展自身的 CSS 文件。 */
const BUTTON_STYLE = `
  button {
    pointer-events: auto;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 32px;
    padding: 0 14px;
    border: 0;
    border-radius: 999px;
    background: #0f766e;
    color: #ffffff;
    font: 600 13px/1 -apple-system, "Segoe UI", "PingFang SC", sans-serif;
    letter-spacing: 0.02em;
    box-shadow: 0 4px 12px rgba(15, 118, 110, 0.35), 0 1px 2px rgba(0, 0, 0, 0.2);
    cursor: pointer;
    animation: forvo-lookup-pop 0.16s ease-out;
  }
  button:hover { background: #115e59; }
  button:active { transform: scale(0.96); }
  @keyframes forvo-lookup-pop {
    from { opacity: 0; transform: translateY(-2px) scale(0.94); }
    to { opacity: 1; transform: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    button { animation: none; }
  }
`;

/** 悬浮按钮控制器。 */
export class SelectionToolbar {
  /** 宿主元素，懒创建——没选过词就不该往页面里塞节点。 */
  private hostElement: HTMLDivElement | null = null;

  /** 真正的按钮，点击后触发 `onActivate`。 */
  private buttonElement: HTMLButtonElement | null = null;

  /** 当前按钮代表的查询词。 */
  private pendingQuery = "";

  /** 来自设置的开关，默认都不开，等 `setOptions` 注入真实值。 */
  private options: Pick<
    ExtensionOptions,
    "showSelectionButton" | "jumpOnDoubleClick"
  > = {
    showSelectionButton: false,
    jumpOnDoubleClick: false,
  };

  /** 是否已挂上页面级监听，防止重复 `start`。 */
  private isStarted = false;

  /**
   * @param onActivate 用户点按钮或触发双击时调用的回调，参数为归一化后的查询词
   */
  constructor(private readonly onActivate: (query: string) => void) {}

  /** 更新开关。设置页改动后无需刷新页面就能生效。 */
  setOptions(
    options: Pick<
      ExtensionOptions,
      "showSelectionButton" | "jumpOnDoubleClick"
    >,
  ): void {
    this.options = options;

    // 关掉按钮开关时顺手收起已经显示的那个
    if (!options.showSelectionButton) this.hide();
  }

  /** 挂上监听并开始工作。 */
  start(): void {
    if (this.isStarted) return;
    this.isStarted = true;

    // 全部用捕获阶段：不少站点会在冒泡阶段 stopPropagation
    document.addEventListener("mouseup", this.handleMouseUp, true);
    document.addEventListener("dblclick", this.handleDoubleClick, true);
    document.addEventListener("mousedown", this.handleMouseDown, true);
    document.addEventListener("keydown", this.handleKeyDown, true);
    document.addEventListener("selectionchange", this.handleSelectionChange);
    window.addEventListener("scroll", this.handleDismiss, true);
    window.addEventListener("resize", this.handleDismiss);
  }

  /** 卸掉监听与宿主节点，主要给测试和极端情况下收尾用。 */
  stop(): void {
    if (!this.isStarted) return;
    this.isStarted = false;

    document.removeEventListener("mouseup", this.handleMouseUp, true);
    document.removeEventListener("dblclick", this.handleDoubleClick, true);
    document.removeEventListener("mousedown", this.handleMouseDown, true);
    document.removeEventListener("keydown", this.handleKeyDown, true);
    document.removeEventListener("selectionchange", this.handleSelectionChange);
    window.removeEventListener("scroll", this.handleDismiss, true);
    window.removeEventListener("resize", this.handleDismiss);

    this.hostElement?.remove();
    this.hostElement = null;
    this.buttonElement = null;
    this.pendingQuery = "";
  }

  /** 鼠标松开：等浏览器把选区定下来，再决定显不显示。 */
  private handleMouseUp = (event: MouseEvent): void => {
    if (!this.options.showSelectionButton) return;
    if (this.isInsideToolbar(event)) return;

    const target = event.target;

    // 浏览器在 mouseup 之后才更新选区，同步读会拿到上一轮的旧值
    window.setTimeout(() => this.syncWithSelection(target), 0);
  };

  /** 双击：按设置决定是否直接跳转。 */
  private handleDoubleClick = (event: MouseEvent): void => {
    if (!this.options.jumpOnDoubleClick) return;
    if (this.isInsideToolbar(event)) return;

    const target = event.target;

    // 双击结束后浏览器才把单词选上，同样要等一拍
    window.setTimeout(() => {
      const query = this.readSelectionQuery(target);
      if (!query) return;

      this.hide();
      this.onActivate(query);
    }, 0);
  };

  /** 点在按钮以外的地方就收起，避免按钮留在页面上碍事。 */
  private handleMouseDown = (event: MouseEvent): void => {
    if (this.isInsideToolbar(event)) return;
    this.hide();
  };

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Escape") this.hide();
  };

  /** 选区被清空（点了别处、按了方向键）时收起。 */
  private handleSelectionChange = (): void => {
    if (!this.hostElement) return;

    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) this.hide();
  };

  /** 滚动和窗口尺寸变化都会让固定定位失准，直接收起最省事。 */
  private handleDismiss = (): void => {
    this.hide();
  };

  /** 按当前选区同步按钮：有合法选词就定位显示，否则收起。 */
  private syncWithSelection(target: EventTarget | null): void {
    const query = this.readSelectionQuery(target);
    if (!query) {
      this.hide();
      return;
    }

    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) {
      this.hide();
      return;
    }

    const anchorRect = this.getAnchorRect(selection);
    if (!anchorRect) {
      this.hide();
      return;
    }

    this.show(query, anchorRect);
  }

  /**
   * 读当前选区并归一化。
   *
   * 可编辑区域内的选中不算查词，直接返回空串。
   */
  private readSelectionQuery(target: EventTarget | null): string {
    if (isEditableTarget(target)) return "";

    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return "";

    return normalizeSelection(selection.toString());
  }

  /** 取选区矩形；个别场景（如选中隐藏文字）拿不到尺寸时返回 `null`。 */
  private getAnchorRect(selection: Selection): RectLike | null {
    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();

    if (rect.width === 0 && rect.height === 0) return null;

    return {
      top: rect.top,
      left: rect.left,
      right: rect.right,
      bottom: rect.bottom,
    };
  }

  /** 定位并显示按钮。 */
  private show(query: string, anchorRect: RectLike): void {
    const button = this.ensureMounted();
    const host = this.hostElement;
    if (!button || !host) return;

    const position = computeFloatingButtonPosition(
      anchorRect,
      { width: window.innerWidth, height: window.innerHeight },
      BUTTON_SIZE,
    );

    this.pendingQuery = query;
    host.style.transform = `translate(${position.left}px, ${position.top}px)`;
    host.style.display = "block";

    // 每次重新显示都重放一次入场动画，让它跟着选区一起出现
    button.style.animation = "none";
    void button.offsetWidth;
    button.style.animation = "";
  }

  /** 收起并清空待查询词。 */
  private hide(): void {
    this.pendingQuery = "";
    if (this.hostElement) this.hostElement.style.display = "none";
  }

  /** 按钮被点：把待查询词交给入口，然后收起。 */
  private activate(): void {
    const query = this.pendingQuery;
    this.hide();
    if (query) this.onActivate(query);
  }

  /** 懒创建宿主与 Shadow DOM，返回按钮元素。 */
  private ensureMounted(): HTMLButtonElement | null {
    if (this.buttonElement) return this.buttonElement;

    // 页面里已经有同 ID 的节点（比如 SPA 重渲染），说明之前注入过，直接接管
    const existingHost = document.getElementById(HOST_ELEMENT_ID);
    const host =
      existingHost instanceof HTMLDivElement
        ? existingHost
        : document.createElement("div");

    if (!existingHost) {
      host.id = HOST_ELEMENT_ID;
      host.style.cssText = [
        "position: fixed",
        "top: 0",
        "left: 0",
        "display: none",
        "z-index: 2147483647",
        "pointer-events: none",
      ].join(";");
    }

    // 已经有 shadow root 就复用，否则创建一次
    const shadowRoot = host.shadowRoot ?? host.attachShadow({ mode: "open" });
    let button = shadowRoot.querySelector("button");

    if (!button) {
      const styleElement = document.createElement("style");
      styleElement.textContent = BUTTON_STYLE;

      button = document.createElement("button");
      button.type = "button";
      button.textContent = "Forvo";
      button.setAttribute("aria-label", "Forvo");

      // 阻止默认行为，避免按下按钮时页面选区被清空，连带按钮消失
      button.addEventListener("mousedown", (event) => event.preventDefault());
      button.addEventListener("click", () => this.activate());

      shadowRoot.append(styleElement, button);
    }

    if (!existingHost) document.documentElement.append(host);

    this.hostElement = host;
    this.buttonElement = button;
    return button;
  }

  /** 事件是否发生在自己的按钮上（Shadow DOM 会被 `composedPath` 展开）。 */
  private isInsideToolbar(event: Event): boolean {
    if (!this.hostElement) return false;
    return event.composedPath().includes(this.hostElement);
  }
}
