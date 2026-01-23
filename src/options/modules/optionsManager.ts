import { bindEvents } from "./events";
import { storage } from "./storage";
import { ExtensionOptions } from "./types";
import { localizeOptionsUI } from "./ui/localize";
import {
  populateExtensionLangSelect,
  populateForvoPageLangSelect,
} from "./ui/populateSelects";

/**
 * Options 页管理对象
 *
 * 封装了插件设置页的初始化、UI 更新和保存逻辑
 */
export const OptionsPage = {
  /** 当前插件设置状态 */
  options: {} as ExtensionOptions, // 内部状态，保存当前插件设置，避免每次都从 Storage 读取

  /**
   * 初始化 Options 页
   * 1. 从 Chrome Storage 加载已保存的插件设置（如果没有则使用默认值）
   * 2. 更新页面 UI（下拉框和文本）
   * 3. 绑定用户操作事件（下拉框变化、保存按钮点击等）
   */
  async init() {
    this.options = await storage.loadOptions(); // 加载已保存设置
    console.log("1111");

    console.log(this.options);

    this.refreshUI(); // 更新页面 UI
    bindEvents(); // 绑定事件
  },

  /**
   * 刷新 Options 页 UI
   * - 填充插件语言下拉框
   * - 填充 Forvo 页面语言下拉框
   * - 根据插件语言更新页面文案
   */
  refreshUI() {
    populateExtensionLangSelect(this.options.extensionLang); // 填充插件 UI 语言下拉框
    populateForvoPageLangSelect(this.options.forvoPageLang); // 填充 Forvo 页面语言下拉框

    localizeOptionsUI(this.options.extensionLang); // 根据插件语言应用页面文案
  },

  /**
   * 保存插件设置
   * @param options - 用户选择的新设置
   * 1. 更新内部状态
   * 2. 保存到 Chrome Storage
   * 3. 刷新页面 UI，使页面与最新设置保持一致
   */
  async save(options: ExtensionOptions) {
    this.options = options; // 更新状态
    await storage.saveOptions(options); // 保存到 Storage
    this.refreshUI(); // 刷新 UI
  },
};
