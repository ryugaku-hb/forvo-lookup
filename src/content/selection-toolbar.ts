/**
 * 选区旁的悬浮按钮。
 *
 * 用 Shadow DOM 包住按钮：页面的 CSS 再激进也盖不到里面，我们也不用担心
 * 自己的样式污染页面。宿主元素铺在 `position: fixed` 上且 `pointer-events: none`，
 * 只有按钮本身接收点击，页面其余部分照常可交互。
 *
 * 触发有三条路，互为兜底：鼠标松开（`window` 捕获，比 document 更早拿到事件）、
 * 指针抬起（`pointerup`，防止某些页面或扩展吞掉 mouseup）、以及选区稳定后的
 * `selectionchange`（覆盖键盘 Shift + 方向键选区，也兜住被拦截的鼠标事件）。
 *
 * 这里只负责「什么时候显示、显示在哪、点了通知谁」，跳转逻辑由入口注入。
 */
import { getThemeAccent, type PopupTheme } from "@/core/constants/themes";
import type { ExtensionOptions } from "@/core/settings";

import {
  BUTTON_PLACEMENTS,
  computeFloatingButtonPosition,
  isEditableTarget,
  normalizeSelection,
  type ButtonPosition,
  type RectLike,
} from "./selection";

/** 宿主元素固定 ID，避免一页被注入多次时叠出两个按钮。 */
const HOST_ELEMENT_ID = "forvo-lookup-selection-host";

/** 按钮尺寸，与样式表里的高度/内边距保持一致。 */
const BUTTON_SIZE = { width: 64, height: 32 };

/** 选区停止变化多久后视为「选完了」，用于 selectionchange 兜底。 */
const SELECTION_SETTLE_DELAY = 220;

/**
 * 按钮最多能离选区多远。
 *
 * 「躲到段落下方的空白处」是个好落点，但段落很长时按钮会被甩到几十行开外，
 * 所以超过这个距离就不再往远处找，宁可贴着选区压一点字。
 */
const MAX_AVOID_DISTANCE = 96;

/**
 * 按钮样式，写死在这个组件里，不依赖页面或扩展自身的 CSS 文件。
 *
 * 配色不写死：底色、悬停色、文字色、投影都由 `applyAccent` 按用户选的弹窗主题
 * 写成 `--forvo-*` 变量，这里只给一个默认值兜底。
 */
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
    background: var(--forvo-primary, #0f766e);
    color: var(--forvo-text, #ffffff);
    font: 600 13px/1 -apple-system, "Segoe UI", "PingFang SC", sans-serif;
    letter-spacing: 0.02em;
    box-shadow:
      0 4px 12px var(--forvo-ring, rgb(15 118 110 / 0.35)),
      0 1px 2px rgba(0, 0, 0, 0.2);
    transition: background-color 0.18s ease;
    cursor: pointer;
    animation: forvo-lookup-pop 0.16s ease-out;
  }
  button:hover { background: var(--forvo-primary-hover, #115e59); }
  button:active { transform: scale(0.96); }
  @keyframes forvo-lookup-pop {
    from { opacity: 0; transform: translateY(-2px) scale(0.94); }
    to { opacity: 1; transform: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    button {
      animation: none;
      transition: none;
    }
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
    "showSelectionButton" | "jumpOnDoubleClick" | "popupTheme"
  > = {
    showSelectionButton: false,
    jumpOnDoubleClick: false,
    popupTheme: "teal",
  };

  /** 是否已挂上页面级监听，防止重复 `start`。 */
  private isStarted = false;

  /** selectionchange 的防抖句柄。 */
  private selectionTimer: number | undefined;

  /**
   * @param onActivate 用户点按钮或触发双击时调用的回调，参数为归一化后的查询词
   */
  constructor(private readonly onActivate: (query: string) => void) {}

  /** 更新开关。设置页改动后无需刷新页面就能生效。 */
  setOptions(
    options: Pick<
      ExtensionOptions,
      "showSelectionButton" | "jumpOnDoubleClick" | "popupTheme"
    >,
  ): void {
    this.options = options;

    // 主题只管颜色，已经挂着的按钮当场换色，不用重新选词
    this.applyAccent(options.popupTheme);

    // 关掉按钮开关时顺手收起已经显示的那个
    if (!options.showSelectionButton) this.hide();
  }

  /**
   * 把主题色写到按钮的 CSS 变量上。
   *
   * 按钮可能还没创建（用户没选过词），那就先记在 options 里，`ensureMounted`
   * 时再补一次，避免多存一份状态。
   */
  private applyAccent(theme: PopupTheme): void {
    const button = this.buttonElement;
    if (!button) return;

    const accent = getThemeAccent(theme);
    button.style.setProperty("--forvo-primary", accent.primary);
    button.style.setProperty("--forvo-primary-hover", accent.primaryHover);
    button.style.setProperty("--forvo-text", accent.text);
    button.style.setProperty("--forvo-ring", accent.ring);
  }

  /** 挂上监听并开始工作。 */
  start(): void {
    if (this.isStarted) return;
    this.isStarted = true;

    // 全部挂在 window 的捕获阶段：比 document 更早，且不受页面/其他扩展在冒泡阶段
    // stopPropagation 的影响
    window.addEventListener("mousedown", this.handleMouseDown, true);
    window.addEventListener("mouseup", this.handleMouseUp, true);
    window.addEventListener("pointerup", this.handlePointerUp, true);
    window.addEventListener("pointercancel", this.handlePointerUp, true);
    window.addEventListener("dblclick", this.handleDoubleClick, true);
    window.addEventListener("keydown", this.handleKeyDown, true);

    // 兜底：鼠标事件被吞掉、或用户用键盘选区时，靠选区变化收尾
    document.addEventListener("selectionchange", this.handleSelectionChange);

    window.addEventListener("scroll", this.handleDismiss, true);
    window.addEventListener("resize", this.handleDismiss);
  }

  /** 卸掉监听与宿主节点，主要给测试和极端情况下收尾用。 */
  stop(): void {
    if (!this.isStarted) return;
    this.isStarted = false;

    window.removeEventListener("mousedown", this.handleMouseDown, true);
    window.removeEventListener("mouseup", this.handleMouseUp, true);
    window.removeEventListener("pointerup", this.handlePointerUp, true);
    window.removeEventListener("pointercancel", this.handlePointerUp, true);
    window.removeEventListener("dblclick", this.handleDoubleClick, true);
    window.removeEventListener("keydown", this.handleKeyDown, true);
    document.removeEventListener("selectionchange", this.handleSelectionChange);
    window.removeEventListener("scroll", this.handleDismiss, true);
    window.removeEventListener("resize", this.handleDismiss);

    window.clearTimeout(this.selectionTimer);

    this.hostElement?.remove();
    this.hostElement = null;
    this.buttonElement = null;
    this.pendingQuery = "";
  }

  /** 按下鼠标：点到按钮以外就收起。 */
  private handleMouseDown = (event: MouseEvent): void => {
    if (this.isInsideToolbar(event)) return;
    this.hide();
  };

  /**
   * 指针抬起：补一次同步。
   *
   * 有的页面或扩展会把 `mouseup` 拦截掉，但通常拦不住 `pointerup`，
   * 所以多挂一条路，让按钮能更早出现。
   */
  private handlePointerUp = (event: Event): void => {
    if (!this.options.showSelectionButton) return;
    if (this.isInsideToolbar(event)) return;

    window.setTimeout(() => this.syncFromSelection(), 0);
  };

  /** 鼠标松开：等浏览器把选区定下来，再决定显不显示。 */
  private handleMouseUp = (event: MouseEvent): void => {
    if (!this.options.showSelectionButton) return;
    if (this.isInsideToolbar(event)) return;

    // 输入框、文本域里的选中通常是编辑而不是查词
    if (isEditableTarget(event.target)) {
      this.hide();
      return;
    }

    // 浏览器在 mouseup 之后才更新选区，同步读会拿到上一轮的旧值
    window.setTimeout(() => this.syncFromSelection(), 0);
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

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Escape") this.hide();
  };

  /** 选区变化：防抖后同步一次，覆盖键盘选区与被拦截的鼠标事件。 */
  private handleSelectionChange = (): void => {
    window.clearTimeout(this.selectionTimer);
    this.selectionTimer = window.setTimeout(() => {
      if (!this.options.showSelectionButton) return;
      this.syncFromSelection();
    }, SELECTION_SETTLE_DELAY);
  };

  /** 滚动和窗口尺寸变化都会让固定定位失准，直接收起最省事。 */
  private handleDismiss = (): void => {
    this.hide();
  };

  /** 按当前选区同步按钮：有合法选词就定位显示，否则收起。 */
  private syncFromSelection(): void {
    const selection = window.getSelection();
    const query = this.readSelectionQuery(null, selection);

    if (!query) {
      this.hide();
      return;
    }

    if (!selection) return;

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
   * @param target 事件目标；传入时优先用它判断可编辑区域（比 anchorNode 更准）
   * @param selection 选区，不传则读取当前选区
   */
  private readSelectionQuery(
    target: EventTarget | null,
    selection: Selection | null = window.getSelection(),
  ): string {
    if (!selection || selection.isCollapsed) return "";

    const editableTarget = target ?? this.getAnchorElement(selection);
    if (isEditableTarget(editableTarget)) return "";

    return normalizeSelection(selection.toString());
  }

  /** 取选区起点所在的元素，用于判断是否处在可编辑区域。 */
  private getAnchorElement(selection: Selection): Element | null {
    const anchorNode = selection.anchorNode;
    if (!anchorNode) return null;

    return anchorNode.nodeType === Node.ELEMENT_NODE
      ? (anchorNode as Element)
      : anchorNode.parentElement;
  }

  /** 取选区矩形；个别场景（如选中隐藏文字）拿不到尺寸时返回 `null`。 */
  private getAnchorRect(selection: Selection): RectLike | null {
    if (selection.rangeCount === 0) return null;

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

    const position = this.pickShowPosition(anchorRect);

    this.pendingQuery = query;
    host.style.transform = `translate(${position.left}px, ${position.top}px)`;
    host.style.display = "block";

    // 每次重新显示都重放一次入场动画，让它跟着选区一起出现
    button.style.animation = "none";
    void button.offsetWidth;
    button.style.animation = "";
  }

  /**
   * 在几个候选落位里挑一个最不挡字的。
   *
   * 「下方 → 上方 → 右侧」逐个算位置，每个位置在按钮左中右三点采样：落在文字上记一笔。
   * 取压字最少的那个，同分则按上面的顺序取靠前的——于是密集排版的页面上，
   * 按钮会翻到上方那行文字较少的空白处，而不是横躺在下一行正文上。
   */
  private pickShowPosition(anchorRect: RectLike): ButtonPosition {
    const viewport = { width: window.innerWidth, height: window.innerHeight };

    let best: ButtonPosition | null = null;
    let bestScore = Number.POSITIVE_INFINITY;

    for (const placement of BUTTON_PLACEMENTS) {
      const position = computeFloatingButtonPosition(
        anchorRect,
        viewport,
        BUTTON_SIZE,
        { placement },
      );
      const score = this.countTextAt(position);

      // 严格小于才替换，保证同分时保留排在前面的落位
      if (score < bestScore) {
        best = position;
        bestScore = score;
      }
      if (score === 0) break;
    }

    return (
      best ?? computeFloatingButtonPosition(anchorRect, viewport, BUTTON_SIZE)
    );
  }

  /** 按钮覆盖区域里命中几个采样点（按钮左中右三点，取垂直中线）。 */
  private countTextAt(position: ButtonPosition): number {
    const y = position.top + BUTTON_SIZE.height / 2;
    const xs = [0.2, 0.5, 0.8].map(
      (ratio) => position.left + BUTTON_SIZE.width * ratio,
    );

    return xs.filter((x) => this.hasTextAt(x, y)).length;
  }

  /**
   * 视口坐标上是否压着文字。
   *
   * 不能用插入点 API 直接判断：`caretRangeFromPoint` 在紧贴文字下方的空白处
   * 也会返回那一行文字（光标能落在那儿），于是全部候选都被判成「有字」。
   * 这里改成量真实字形区域——取该点最上层的元素，逐个文本节点算行盒矩形，
   * 点落在某个矩形里才算压字。
   */
  private hasTextAt(x: number, y: number): boolean {
    const element = document.elementFromPoint(x, y);
    if (!element) return false;

    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    let checked = 0;

    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      // 一屏之内的按钮最多压到几个段落，超过这个量说明结构异常，直接放弃
      if (checked > 400) break;
      if (!node.textContent?.trim()) continue;

      checked += 1;

      const range = document.createRange();
      range.selectNodeContents(node);

      // `DOMRectList` 在部分 lib 配置里不可迭代，只能按索引取
      const rects = range.getClientRects();
      for (let index = 0; index < rects.length; index += 1) {
        const rect = rects[index];
        if (
          x >= rect.left &&
          x <= rect.right &&
          y >= rect.top &&
          y <= rect.bottom
        ) {
          return true;
        }
      }
    }

    return false;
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
      // 主题色先写上，否则第一次弹出会闪一下默认的深青
      this.buttonElement = button;
      this.applyAccent(this.options.popupTheme);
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
