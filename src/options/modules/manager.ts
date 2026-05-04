import { ExtensionOptions } from "@/features/options";
import { optionsStorage } from "@/features/options";

import { applyOptionsUILocalization } from "../ui/localize";
import {
  renderExtensionLangSelect,
  renderForvoPageLangSelect,
} from "../ui/populate";
import { bindEvents } from "./events";

/**
 * Options 页面管理对象。
 */
class OptionsPageManager {
  /**
   * 初始化 Options 页面。
   *
   * 执行以下流程：
   * 1. 从 Chrome Storage 加载已保存的配置（若无则使用默认值）
   * 2. 根据配置刷新页面 UI（下拉框、文案等）
   * 3. 绑定用户交互事件（下拉框变化、保存按钮点击等）
   */
  async init(): Promise<void> {
    try {
      // 加载配置
      const options = await optionsStorage.loadOptions();
      // 刷新 UI
      this.refreshUI(options);
      // 绑定事件
      bindEvents();
    } catch (error) {
      console.error("Options 页面初始化失败:", error);
      throw new Error("加载设置失败，请刷新页面重试。");
    }
  }

  /**
   * 刷新 Options 页面 UI。
   *
   * 根据当前配置更新：
   * - 插件界面语言下拉框
   * - Forvo 页面语言下拉框
   * - 页面文案本地化
   */
  refreshUI(options: ExtensionOptions): void {
    renderForvoPageLangSelect(options.forvoPageLangCode);
    renderExtensionLangSelect(options.extensionLangCode);
    applyOptionsUILocalization(options.extensionLangCode);
  }
}

/**
 * Options 页面管理器实例。
 *
 * 作为页面级别的入口对象，
 * 在 Options 页面生命周期内共享同一实例。
 */
export const optionsPageManager = new OptionsPageManager();
