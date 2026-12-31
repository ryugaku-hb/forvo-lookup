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

import { normalizeSelection } from "@/core/selection-text";

import {
  BUTTON_PLACEMENTS,
  computeFloatingButtonPosition,
  isEditableTarget,
  type ButtonPlacement,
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
 * 判定「位置没变」的容差（像素）。
 *
 * 同一个选区在不同事件里量出来的矩形会有零点几像素的抖动，卡得太死就等于没去重，
 * 按钮会为了那一像素重新定位、重播动画。
 */
const POSITION_JITTER = 4;

/** 单个元素最多检查多少个文本节点，防止在超长列表页里量到手软。 */
const TEXT_NODE_BUDGET = 800;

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

  /** 上一次真正显示出去的「词 + 落位 + 位置」，用来吞掉重复的同步请求。 */
  private shownKey = "";

  /** 双击直跳刚处理过的词：紧接着那次 selectionchange 不要再把按钮弹出来。 */
  private suppressedQuery = "";

  /** 上一次显示用的词与落位：同一个词重复同步时沿用，不重新打分。 */
  private shownQuery = "";
  private shownPlacement: ButtonPlacement = "below";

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
   * 创建控制器；这里不碰 DOM，宿主节点等第一次显示时才惰性建出来。
   *
   * @param onActivate - 用户点按钮或触发双击时调用的回调，参数为归一化后的查询词。
   */
  constructor(private readonly onActivate: (query: string) => void) {}

  /**
   * 更新开关。设置页改动后无需刷新页面就能生效。
   *
   * @param options - 新的开关与主题；按钮只关心这三个字段，其余设置与它无关。
   */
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
   *
   * @param theme - 弹窗主题，取色交给 `getThemeAccent` 换算成按钮色值。
   */
  private applyAccent(theme: PopupTheme): void {
    const button = this.buttonElement;
    if (!button) return;

    const accent = getThemeAccent(theme);

    // 一次写完整段，而不是分四次 setProperty：改单条自定义属性时，
    // 浏览器偶尔不会重算依赖它的 `background: var(--forvo-primary)`，
    // 表现就是换过配色后按钮还留着上一套颜色。整体替换能确保重新计算。
    button.style.cssText = [
      `--forvo-primary: ${accent.primary}`,
      `--forvo-primary-hover: ${accent.primaryHover}`,
      `--forvo-text: ${accent.text}`,
      `--forvo-ring: ${accent.ring}`,
    ].join("; ");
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

  /**
   * 按下鼠标：点到按钮以外就收起，并解除上一次双击留下的抑制。
   *
   * @param event - 鼠标按下事件，用 `composedPath` 判断是否落在按钮自身。
   */
  private handleMouseDown = (event: MouseEvent): void => {
    this.suppressedQuery = "";
    if (this.isInsideToolbar(event)) return;
    this.hide();
  };

  /**
   * 指针抬起：补一次同步。
   *
   * 有的页面或扩展会把 `mouseup` 拦截掉，但通常拦不住 `pointerup`，
   * 所以多挂一条路，让按钮能更早出现。
   *
   * @param event - 指针抬起或取消事件，不读坐标，只用来排除按钮自身。
   */
  private handlePointerUp = (event: Event): void => {
    if (!this.options.showSelectionButton) return;
    if (this.isInsideToolbar(event)) return;

    window.setTimeout(() => this.syncFromSelection(), 0);
  };

  /**
   * 鼠标松开：等浏览器把选区定下来，再决定显不显示。
   *
   * @param event - 鼠标松开事件，用事件目标判断是不是在可编辑区域里选择。
   */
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

  /**
   * 双击：按设置决定是否直接跳转。
   *
   * @param event - 双击事件，事件目标用于读出被选中的那个词。
   */
  private handleDoubleClick = (event: MouseEvent): void => {
    if (!this.options.jumpOnDoubleClick) return;
    if (this.isInsideToolbar(event)) return;

    const target = event.target;

    // 双击结束后浏览器才把单词选上，同样要等一拍
    window.setTimeout(() => {
      const query = this.readSelectionQuery(target);
      if (!query) return;

      // 双击本身也会触发一次 selectionchange，220ms 后按钮会重新冒出来。
      // 记下这个词让那一轮同步跳过；下一次真实的按下或按键会清掉它。
      this.suppressedQuery = query;
      this.hide();
      this.onActivate(query);
    }, 0);
  };

  private handleKeyDown = (event: KeyboardEvent): void => {
    // 键盘选词（Shift + 方向键）同样是一次新的交互，解除双击留下的抑制
    this.suppressedQuery = "";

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

    // 刚被双击直跳处理过的词，别在跳转之后又把按钮挂回原页面
    if (query && query === this.suppressedQuery) {
      this.hide();
      return;
    }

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
   * @param target - 事件目标；传入时优先用它判断可编辑区域（比 anchorNode 更准）。
   * @param selection - 选区，不传则读取当前选区。
   * @returns 归一化后的查询词；无选区、选区已折叠或落在可编辑区域内时返回空串。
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

  /**
   * 取选区起点所在的元素，用于判断是否处在可编辑区域。
   *
   * @param selection - 当前选区。
   * @returns 起点所在元素；起点缺失时为 `null`。
   */
  private getAnchorElement(selection: Selection): Element | null {
    const anchorNode = selection.anchorNode;
    if (!anchorNode) return null;

    return anchorNode.nodeType === Node.ELEMENT_NODE
      ? (anchorNode as Element)
      : anchorNode.parentElement;
  }

  /**
   * 取选区矩形；个别场景（如选中隐藏文字）拿不到尺寸时返回 `null`。
   *
   * @param selection - 当前选区，调用前需确认 `rangeCount` 可能为 0。
   * @returns 与 `DOMRect` 对齐的矩形；无 range 或宽高皆为 0 时为 `null`。
   */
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

  /**
   * 定位并显示按钮。
   *
   * @param query - 归一化后的查询词，用于判断能否沿上次的落位平移。
   * @param anchorRect - 选区矩形，按钮以它为锚点。
   */
  private show(query: string, anchorRect: RectLike): void {
    const button = this.ensureMounted();
    const host = this.hostElement;
    if (!button || !host) return;

    const wasHidden = host.style.display !== "block";

    // 一次鼠标选区会连着触发三条路（mouseup、pointerup、220ms 后的 selectionchange）。
    // 同一个词已经在显示了，就沿用上次挑好的落位、只跟着选区平移，不再重新打分——
    // 重新打分时页面可能刚发生一点位移（字体加载、图片撑开），分数变了就会翻到另一侧，
    // 看上去就是按钮先上一后下地跳一下。
    const reusePlacement = !wasHidden && this.shownQuery === query;
    const picked = reusePlacement
      ? {
          placement: this.shownPlacement,
          position: computeFloatingButtonPosition(
            anchorRect,
            { width: window.innerWidth, height: window.innerHeight },
            BUTTON_SIZE,
            { placement: this.shownPlacement },
          ),
        }
      : this.pickShowPosition(anchorRect);

    const key = `${query}|${picked.placement}|${Math.round(
      picked.position.top / POSITION_JITTER,
    )}|${Math.round(picked.position.left / POSITION_JITTER)}`;
    if (this.shownKey === key) return;

    const position = picked.position;

    this.pendingQuery = query;
    this.shownKey = key;
    this.shownQuery = query;
    this.shownPlacement = picked.placement;
    host.style.transform = `translate(${position.left}px, ${position.top}px)`;
    host.style.display = "block";

    // 只在「从无到有」时播一次入场动画。已经在显示、只是换了个位置时不重播，
    // 否则每次同步都要淡入一次，看上去就是不停地闪。
    if (wasHidden) {
      button.style.animation = "none";
      void button.offsetWidth;
      button.style.animation = "";
    }
  }

  /**
   * 在几个候选落位里挑一个最不挡字的。
   *
   * 「下方 → 上方 → 右侧」逐个算位置，每个位置在按钮左中右三点采样：落在文字上记一笔。
   * 取压字最少的那个，同分则按上面的顺序取靠前的——于是密集排版的页面上，
   * 按钮会翻到上方那行文字较少的空白处，而不是横躺在下一行正文上。
   *
   * @param anchorRect - 选区矩形。
   * @returns 选中的落位与对应坐标；一个都测不到时退回默认的「下方」。
   */
  private pickShowPosition(anchorRect: RectLike): {
    placement: ButtonPlacement;
    position: ButtonPosition;
  } {
    const viewport = { width: window.innerWidth, height: window.innerHeight };

    let best: ButtonPlacement | null = null;
    let bestPosition: ButtonPosition | null = null;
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
        best = placement;
        bestPosition = position;
        bestScore = score;
      }
      if (score === 0) break;
    }

    return {
      placement: best ?? "below",
      position:
        bestPosition ??
        computeFloatingButtonPosition(anchorRect, viewport, BUTTON_SIZE),
    };
  }

  /**
   * 按钮覆盖区域里命中几个采样点。
   *
   * 3×3 九个点：只打中线的话，按钮正好压住半行字（文字在按钮上沿）时测不出来。
   *
   * @param position - 按钮左上角的视口坐标。
   * @returns 压到文字的采样点数，0 表示这个位置完全没挡字。
   */
  private countTextAt(position: ButtonPosition): number {
    const xs = [0.2, 0.5, 0.8].map(
      (ratio) => position.left + BUTTON_SIZE.width * ratio,
    );
    const ys = [0.25, 0.5, 0.75].map(
      (ratio) => position.top + BUTTON_SIZE.height * ratio,
    );

    let hits = 0;
    for (const x of xs) {
      for (const y of ys) {
        if (this.hasTextAt(x, y)) hits += 1;
      }
    }

    return hits;
  }

  /**
   * 视口坐标上是否压着文字。
   *
   * 两个坑都踩过，所以这里不用单点 `elementFromPoint` 直判：
   *
   * 1. 透明遮罩。页面上一层层盖着 `pointer-events` 正常的装饰层时，
   *    `elementFromPoint` 只回最上面那层（它没有文字），下面的正文就被当成「没有字」。
   *    改用 `elementsFromPoint` 拿到整条图层链，逐层往下找。
   * 2. 自定义元素。正文在 Shadow DOM 里时，命中到的是宿主元素，
   *    宿主自己的 light DOM 是空的，于是也判成「没有字」。遇到带 `shadowRoot`
   *    的元素就在影子树里再查一遍。
   *
   * 判断方式是把该元素的文本节点逐个算出行盒矩形，点落进某个矩形才算压字——
   * 插入点 API 不能用：紧贴文字的空白处它也会返回那一行文字。
   *
   * @param x - 视口横坐标。
   * @param y - 视口纵坐标。
   * @returns 该点确实盖在文字上时为 true。
   */
  private hasTextAt(x: number, y: number): boolean {
    return this.rootHasTextAt(document, x, y, 0);
  }

  /**
   * 在文档或某棵影子树里查该点是否有字，最多下钻四层影子树。
   *
   * @param root - 文档或影子树，递归时传入被命中的 `shadowRoot`。
   * @param x - 视口横坐标。
   * @param y - 视口纵坐标。
   * @param depth - 当前下钻层数，超过四层就当作没有字，避免在异常页面上无限递归。
   * @returns 图层链里任意一层盖着文字时为 true。
   */
  private rootHasTextAt(
    root: Document | ShadowRoot,
    x: number,
    y: number,
    depth: number,
  ): boolean {
    if (depth > 4) return false;

    const stack =
      typeof root.elementsFromPoint === "function"
        ? root.elementsFromPoint(x, y)
        : [];

    for (const element of stack) {
      // 按钮已经显示时，它自己也在图层链里。宿主上的「Forvo」会被当成页面文字，
      // 于是每个候选都多记一笔，同分后一律退回「下方」——按钮就先上后下地跳一下。
      if (this.isOwnElement(element)) continue;

      if (
        element.shadowRoot &&
        this.rootHasTextAt(element.shadowRoot, x, y, depth + 1)
      ) {
        return true;
      }
      if (this.elementHasTextAt(element, x, y)) return true;
    }

    return false;
  }

  /**
   * 是不是自己注入的节点（宿主元素，或按钮所在的影子树）。
   *
   * @param element - 图层链上的一个元素。
   * @returns 属于本组件时为 true，统计压字时要跳过。
   */
  private isOwnElement(element: Element): boolean {
    if (!this.hostElement) return false;
    return (
      element === this.hostElement ||
      element.getRootNode() === this.hostElement.shadowRoot
    );
  }

  /**
   * 单个元素的文字是否盖住该点（限流，避免在超大页面上逐个节点量下去）。
   *
   * @param element - 待检查的元素。
   * @param x - 视口横坐标。
   * @param y - 视口纵坐标。
   * @returns 有文本行盒包含该点时为 true。
   */
  private elementHasTextAt(element: Element, x: number, y: number): boolean {
    if (!element.textContent?.trim()) return false;

    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    let checked = 0;

    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (checked > TEXT_NODE_BUDGET) break;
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
    this.shownKey = "";
    this.shownQuery = "";
    if (this.hostElement) this.hostElement.style.display = "none";
  }

  /** 按钮被点：把待查询词交给入口，然后收起。 */
  private activate(): void {
    const query = this.pendingQuery;
    this.hide();
    if (query) this.onActivate(query);
  }

  /**
   * 懒创建宿主与 Shadow DOM，返回按钮元素。
   *
   * @returns 可用的按钮元素；宿主或按钮创建失败时为 `null`。
   */
  private ensureMounted(): HTMLButtonElement | null {
    // 宿主可能已经被页面移除（SPA 重渲染、整页替换）：缓存里还握着引用，
    // 但节点不在文档里，往上写位置和 display 都不会显示出来，按钮就此永久失效。
    // 丢掉缓存重建；同步重置「已显示」标记，否则同一个词会因 key 相同被直接跳过。
    if (this.hostElement && !this.hostElement.isConnected) {
      this.hostElement = null;
      this.buttonElement = null;
      this.shownKey = "";
      this.shownQuery = "";
    }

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

  /**
   * 事件是否发生在自己的按钮上（Shadow DOM 会被 `composedPath` 展开）。
   *
   * @param event - 任意一条页面级事件。
   * @returns 冒泡路径经过宿主元素时为 true。
   */
  private isInsideToolbar(event: Event): boolean {
    if (!this.hostElement) return false;
    return event.composedPath().includes(this.hostElement);
  }
}
