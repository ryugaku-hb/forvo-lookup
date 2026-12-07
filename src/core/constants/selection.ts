/**
 * 选中文本相关行为的默认值与上限。
 *
 * 默认值决定了首次安装后的体验：悬浮按钮默认开、双击直跳默认关——
 * 双击直接开新标签页侵略性太强，让用户自己打开。
 */

/** 选中文本后默认显示悬浮按钮。 */
export const DEFAULT_SHOW_SELECTION_BUTTON = true;

/** 默认双击不直接跳转，避免误触。 */
export const DEFAULT_JUMP_ON_DOUBLE_CLICK = false;

/** 参与查询的文本上限：再长就不是查发音，而是整段文章了。 */
export const MAX_SELECTION_LENGTH = 100;
